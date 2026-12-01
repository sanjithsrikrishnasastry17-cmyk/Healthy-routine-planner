// Integration tests: run against a real MongoDB (set MONGODB_URI; defaults to a throw-away test database).
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-test-secret-123456';
process.env.MONGODB_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/healthyroutine_test';
process.env.AUTH_RATE_LIMIT = '1000';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const { createApp } = require('../app');

let server; let base;
const TODAY = new Date().toISOString().slice(0, 10);

async function call(method, path, { token, body, headers } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-Client-Date': TODAY, ...(token && { Authorization: `Bearer ${token}` }), ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { json = text; }
  return { status: res.status, body: json, headers: res.headers };
}

before(async () => {
  await connectDB({ retries: 2 });
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  server = createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  server.close();
});

const alice = { name: 'Alice Test', email: 'Alice@Example.com', password: 'Passw0rdOK' };
const bob = { name: 'Bob Test', email: 'bob@example.com', password: 'Passw0rdOK' };
let at; let bt; let goalIds = {}; let aliceLogId;

test('registration validates input', async () => {
  let r = await call('POST', '/api/auth/register', { body: {} });
  assert.equal(r.status, 400);
  assert.ok(r.body.errors.some((e) => e.field === 'email'));
  r = await call('POST', '/api/auth/register', { body: { ...alice, email: 'not-an-email' } });
  assert.equal(r.status, 400);
  r = await call('POST', '/api/auth/register', { body: { ...alice, password: 'short1' } });
  assert.equal(r.status, 400);
  r = await call('POST', '/api/auth/register', { body: { ...alice, password: 'allletters' } });
  assert.equal(r.status, 400);
});

test('register, duplicate, login, me', async () => {
  let r = await call('POST', '/api/auth/register', { body: alice });
  assert.equal(r.status, 201);
  assert.equal(r.body.data.user.email, 'alice@example.com');
  assert.equal(r.body.data.user.password, undefined, 'password hash must never be returned');
  assert.match(r.headers.get('set-cookie') || '', /hr_token=.*HttpOnly/i);
  at = r.body.data.token;

  r = await call('POST', '/api/auth/register', { body: { ...alice, email: 'ALICE@example.com' } });
  assert.equal(r.status, 409);

  r = await call('POST', '/api/auth/login', { body: { email: alice.email, password: 'wrongpass1' } });
  assert.equal(r.status, 401);
  r = await call('POST', '/api/auth/login', { body: { email: 'nobody@example.com', password: 'wrongpass1' } });
  assert.equal(r.status, 401);
  r = await call('POST', '/api/auth/login', { body: { email: alice.email, password: alice.password } });
  assert.equal(r.status, 200);
  at = r.body.data.token;

  r = await call('GET', '/api/auth/me', { token: at });
  assert.equal(r.status, 200);
  assert.equal(r.body.data.user.name, 'Alice Test');

  r = await call('POST', '/api/auth/register', { body: bob });
  bt = r.body.data.token;
});

test('protected routes reject missing/invalid tokens', async () => {
  for (const p of ['/api/goals', '/api/logs', '/api/analytics/summary', '/api/reminders', '/api/export/csv', '/api/auth/me']) {
    assert.equal((await call('GET', p)).status, 401, p);
    assert.equal((await call('GET', p, { token: 'garbage' })).status, 401, p);
  }
});

test('goals CRUD + validation', async () => {
  let r = await call('POST', '/api/goals', { token: at, body: { title: 'x', category: 'sleep', dailyTarget: 8 } });
  assert.equal(r.status, 400);
  r = await call('POST', '/api/goals', { token: at, body: { title: 'Water', category: 'hydration', dailyTarget: -5 } });
  assert.equal(r.status, 400);
  r = await call('POST', '/api/goals', { token: at, body: { title: 'Sleep', category: 'sleep', dailyTarget: 30 } });
  assert.equal(r.status, 400);
  r = await call('POST', '/api/goals', { token: at, body: { title: 'Sleep', category: 'bogus', dailyTarget: 8 } });
  assert.equal(r.status, 400);

  const defs = [
    ['sleep', 'My sleep goal', 8, 56], ['hydration', 'My water goal', 2000, 14000],
    ['movement', 'Move a bit', 30, null], ['break', 'Screen breaks', 20, null],
  ];
  for (const [category, title, dailyTarget, weeklyTarget] of defs) {
    r = await call('POST', '/api/goals', { token: at, body: { title, category, dailyTarget, weeklyTarget } });
    assert.equal(r.status, 201, JSON.stringify(r.body));
    assert.equal(r.body.data.startDate, TODAY);
    goalIds[category] = r.body.data.id;
  }
  r = await call('GET', '/api/goals', { token: at });
  assert.equal(r.body.data.length, 4);

  r = await call('PUT', `/api/goals/${goalIds.movement}`, { token: at, body: { title: 'Move a bit more', category: 'movement', dailyTarget: 40 } });
  assert.equal(r.status, 200);
  assert.equal(r.body.data.dailyTarget, 40);
  await call('PUT', `/api/goals/${goalIds.movement}`, { token: at, body: { title: 'Move a bit', category: 'movement', dailyTarget: 30 } });

  assert.equal((await call('GET', '/api/goals/abc', { token: at })).status, 404);
  assert.equal((await call('PUT', '/api/goals/not-an-id', { token: at, body: { title: 'Valid title', category: 'sleep', dailyTarget: 8 } })).status, 400);
  assert.equal((await call('PUT', '/api/goals/64b7f0f0f0f0f0f0f0f0f0f0', { token: at, body: { title: 'Valid title', category: 'sleep', dailyTarget: 8 } })).status, 404);
});

test('logging for all four categories computes values and validates', async () => {
  let r = await call('POST', '/api/logs', { token: at, body: { category: 'sleep', date: TODAY, bedtime: '23:00', wakeTime: '07:00' } });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  assert.equal(r.body.data.value, 8);
  assert.equal(r.body.data.unit, 'hours');
  assert.deepEqual(r.body.progress.newlyCompleted.map((g) => g.category), ['sleep']);
  aliceLogId = r.body.data.id;

  r = await call('POST', '/api/logs', { token: at, body: { category: 'sleep', date: TODAY, bedtime: '22:00', wakeTime: '22:00' } });
  assert.equal(r.status, 400);
  r = await call('POST', '/api/logs', { token: at, body: { category: 'sleep', date: TODAY, bedtime: '25:00', wakeTime: '07:00' } });
  assert.equal(r.status, 400);

  r = await call('POST', '/api/logs', { token: at, body: { category: 'hydration', date: TODAY, amount: 500 } });
  assert.equal(r.status, 201);
  r = await call('POST', '/api/logs', { token: at, body: { category: 'hydration', date: TODAY, amount: 500 } });
  assert.equal(r.status, 201);
  for (const bad of [0, -10, 99999, 'abc', 12.5]) {
    r = await call('POST', '/api/logs', { token: at, body: { category: 'hydration', date: TODAY, amount: bad } });
    assert.equal(r.status, 400, `amount ${bad}`);
  }

  r = await call('POST', '/api/logs', { token: at, body: { category: 'movement', date: TODAY, activity: 'walking', duration: 15, steps: 1800 } });
  assert.equal(r.status, 201);
  assert.equal(r.body.data.steps, 1800);
  r = await call('POST', '/api/logs', { token: at, body: { category: 'movement', date: TODAY, activity: 'flying', duration: 15 } });
  assert.equal(r.status, 400);
  r = await call('POST', '/api/logs', { token: at, body: { category: 'movement', date: TODAY, activity: 'running', duration: 0 } });
  assert.equal(r.status, 400);

  r = await call('POST', '/api/logs', { token: at, body: { category: 'break', date: TODAY, sessionType: 'work', sessionMinutes: 50, breakMinutes: 20 } });
  assert.equal(r.status, 201);
  assert.equal(r.body.data.value, 20);

  r = await call('POST', '/api/logs', { token: at, body: { category: 'break', date: '2024-02-30', sessionType: 'work', sessionMinutes: 50, breakMinutes: 5 } });
  assert.equal(r.status, 400);
  r = await call('POST', '/api/logs', { token: at, body: { category: 'hydration', date: '2099-01-01', amount: 100 } });
  assert.equal(r.status, 400);
  r = await call('POST', '/api/logs', { token: at, body: { category: 'nonsense', date: TODAY } });
  assert.equal(r.status, 400);
});

test('log read/update/delete with filters and pagination', async () => {
  let r = await call('GET', '/api/logs', { token: at });
  assert.equal(r.body.pagination.total, 5);
  r = await call('GET', '/api/logs?category=hydration', { token: at });
  assert.equal(r.body.data.length, 2);
  r = await call('GET', '/api/logs?q=walking', { token: at });
  assert.equal(r.body.data.length, 1);
  r = await call('GET', '/api/logs?limit=2&page=2', { token: at });
  assert.equal(r.body.data.length, 2);
  r = await call('GET', `/api/logs?from=${TODAY}&to=2000-01-01`, { token: at });
  assert.equal(r.status, 400);
  r = await call('GET', '/api/logs?from=bad', { token: at });
  assert.equal(r.status, 400);

  r = await call('GET', `/api/logs/${aliceLogId}`, { token: at });
  assert.equal(r.status, 200);
  r = await call('PUT', `/api/logs/${aliceLogId}`, { token: at, body: { category: 'sleep', date: TODAY, bedtime: '23:30', wakeTime: '06:30', note: 'edited' } });
  assert.equal(r.status, 200);
  assert.equal(r.body.data.value, 7);
  assert.equal(r.body.data.note, 'edited');
  r = await call('PUT', `/api/logs/${aliceLogId}`, { token: at, body: { category: 'hydration', date: TODAY, amount: 100 } });
  assert.equal(r.status, 400, 'category cannot change');
  // restore to 8h
  await call('PUT', `/api/logs/${aliceLogId}`, { token: at, body: { category: 'sleep', date: TODAY, bedtime: '23:00', wakeTime: '07:00' } });
});

test('users cannot access each other\'s data', async () => {
  assert.equal((await call('GET', `/api/logs/${aliceLogId}`, { token: bt })).status, 404);
  assert.equal((await call('DELETE', `/api/logs/${aliceLogId}`, { token: bt })).status, 404);
  assert.equal((await call('PUT', `/api/logs/${aliceLogId}`, { token: bt, body: { category: 'sleep', date: TODAY, bedtime: '23:00', wakeTime: '07:00' } })).status, 404);
  assert.equal((await call('PUT', `/api/goals/${goalIds.sleep}`, { token: bt, body: { title: 'Hijack', category: 'sleep', dailyTarget: 1 } })).status, 404);
  assert.equal((await call('DELETE', `/api/goals/${goalIds.sleep}`, { token: bt })).status, 404);
  assert.equal((await call('GET', '/api/logs', { token: bt })).body.pagination.total, 0);
  assert.equal((await call('GET', '/api/goals', { token: bt })).body.data.length, 0);
  const s = await call('GET', '/api/analytics/summary?range=week', { token: bt });
  assert.equal(s.body.data.overall.avgCompletion, null);
  const csv = await call('GET', '/api/export/csv', { token: bt });
  assert.equal(csv.body.trim().split(/\r?\n/).length, 1, 'bob export only has a header');
});

test('analytics calculations match logged data', async () => {
  let r = await call('GET', '/api/analytics/summary?range=day', { token: at });
  assert.equal(r.status, 200);
  const d = r.body.data;
  assert.equal(d.day.categories.sleep.pct, 100);
  assert.equal(d.day.categories.hydration.value, 1000);
  assert.equal(d.day.categories.hydration.pct, 50);
  assert.equal(d.day.categories.movement.pct, 50);
  assert.equal(d.day.categories.break.pct, 100);
  assert.equal(d.overall.avgCompletion, 75);
  assert.equal(d.overall.consistency, 0);
  assert.equal(d.streak.current, 0);
  const hyd = d.goals.find((g) => g.category === 'hydration');
  assert.equal(hyd.dayPct, 50);
  assert.equal(hyd.week.value, 1000);
  assert.equal(hyd.week.pct, Math.round((1000 / 14000) * 100));

  // complete everything -> streak 1, 100%
  r = await call('POST', '/api/logs', { token: at, body: { category: 'hydration', date: TODAY, amount: 1000 } });
  assert.deepEqual(r.body.progress.newlyCompleted.map((g) => g.category), ['hydration']);
  r = await call('POST', '/api/logs', { token: at, body: { category: 'movement', date: TODAY, activity: 'cycling', duration: 15 } });
  assert.deepEqual(r.body.progress.newlyCompleted.map((g) => g.category), ['movement']);
  r = await call('GET', '/api/analytics/summary?range=day', { token: at });
  assert.equal(r.body.data.overall.avgCompletion, 100);
  assert.equal(r.body.data.streak.current, 1);

  r = await call('GET', '/api/analytics/weekly', { token: at });
  assert.equal(r.status, 200);
  assert.equal(r.body.data.days.length, 7);
  assert.equal(r.body.data.history.length, 8);
  assert.equal(r.body.data.history.at(-1).avgCompletion, 100);

  r = await call('GET', '/api/analytics/monthly', { token: at });
  assert.equal(r.status, 200);
  assert.ok(r.body.data.days.length >= 28);
  assert.equal(r.body.data.history.length, 6);
  assert.equal((await call('GET', '/api/analytics/monthly?month=2025-13', { token: at })).status, 400);
  assert.equal((await call('GET', '/api/analytics/summary?range=year', { token: at })).status, 400);
});

test('goal start date prevents counting history before the goal existed', async () => {
  await call('POST', '/api/logs', { token: at, body: { category: 'hydration', date: '2025-01-10', amount: 300 } });
  const r = await call('GET', '/api/analytics/summary?range=day&date=2025-01-10', { token: at });
  assert.equal(r.body.data.day.completion, null);
  assert.equal(r.body.data.day.categories.hydration.value, 300);
});

test('CSV export is scoped, escaped and filterable', async () => {
  await call('POST', '/api/logs', { token: at, body: { category: 'hydration', date: TODAY, amount: 100, note: '=HYPERLINK("x"),evil' } });
  const r = await call('GET', '/api/export/csv', { token: at });
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /text\/csv/);
  assert.match(r.headers.get('content-disposition'), /attachment/);
  const lines = r.body.trim().split(/\r?\n/);
  assert.ok(lines[0].includes('date,category,value,unit'));
  assert.ok(lines.length > 5);
  assert.ok(r.body.includes(`"'=HYPERLINK(""x""),evil"`), 'formula injection neutralised');
  const f = await call('GET', '/api/export/csv?category=sleep', { token: at });
  assert.equal(f.body.trim().split(/\r?\n/).length, 2);
});

test('reminders CRUD + validation', async () => {
  let r = await call('POST', '/api/reminders', { token: at, body: { title: 'Break', mode: 'interval' } });
  assert.equal(r.status, 400);
  r = await call('POST', '/api/reminders', { token: at, body: { title: 'Break', mode: 'interval', intervalMinutes: 2 } });
  assert.equal(r.status, 400);
  r = await call('POST', '/api/reminders', { token: at, body: { title: 'Stand up', type: 'break', mode: 'interval', intervalMinutes: 45 } });
  assert.equal(r.status, 201);
  const id = r.body.data.id;
  r = await call('POST', '/api/reminders', { token: at, body: { title: 'Wind down', type: 'sleep', mode: 'daily', time: '22:15', days: [1, 2, 3] } });
  assert.equal(r.status, 201);
  r = await call('PUT', `/api/reminders/${id}`, { token: at, body: { title: 'Stand up', type: 'break', mode: 'interval', intervalMinutes: 60, enabled: false } });
  assert.equal(r.body.data.intervalMinutes, 60);
  assert.equal(r.body.data.enabled, false);
  assert.equal((await call('PUT', `/api/reminders/${id}`, { token: bt, body: { title: 'Stand up', mode: 'interval', intervalMinutes: 60 } })).status, 404);
  assert.equal((await call('GET', '/api/reminders', { token: at })).body.data.length, 2);
  assert.equal((await call('DELETE', `/api/reminders/${id}`, { token: at })).status, 200);
  assert.equal((await call('GET', '/api/reminders', { token: at })).body.data.length, 1);
});

test('profile, preferences and password updates', async () => {
  let r = await call('PUT', '/api/auth/me', { token: at, body: { name: 'Alice B', bio: 'Hello', preferences: { theme: 'dark' }, defaults: { sleepHours: 7.5, hydrationMl: null } } });
  assert.equal(r.status, 200);
  assert.equal(r.body.data.user.preferences.theme, 'dark');
  assert.equal(r.body.data.user.defaults.sleepHours, 7.5);
  r = await call('PUT', '/api/auth/me', { token: at, body: { email: bob.email } });
  assert.equal(r.status, 409);
  r = await call('PUT', '/api/auth/me', { token: at, body: { preferences: { theme: 'neon' } } });
  assert.equal(r.status, 400);
  r = await call('PUT', '/api/auth/password', { token: at, body: { currentPassword: 'nope', newPassword: 'NewPassw0rd' } });
  assert.equal(r.status, 400);
  r = await call('PUT', '/api/auth/password', { token: at, body: { currentPassword: alice.password, newPassword: 'NewPassw0rd' } });
  assert.equal(r.status, 200);
  assert.equal((await call('POST', '/api/auth/login', { body: { email: alice.email, password: 'NewPassw0rd' } })).status, 200);
});

test('cookie auth requires CSRF header on writes; delete flows; misc errors', async () => {
  const login = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: alice.email, password: 'NewPassw0rd' }) });
  const cookie = login.headers.get('set-cookie').split(';')[0];
  let res = await fetch(base + '/api/goals', { headers: { Cookie: cookie } });
  assert.equal(res.status, 200);
  res = await fetch(base + `/api/goals/${goalIds.break}`, { method: 'DELETE', headers: { Cookie: cookie } });
  assert.equal(res.status, 403);
  res = await fetch(base + `/api/goals/${goalIds.break}`, { method: 'DELETE', headers: { Cookie: cookie, 'X-Requested-With': 'XMLHttpRequest' } });
  assert.equal(res.status, 200);
  assert.equal((await call('GET', '/api/nope', { token: at })).status, 404);
  const bad = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad json' });
  assert.equal(bad.status, 400);
  const lr = await call('DELETE', `/api/logs/${aliceLogId}`, { token: at });
  assert.equal(lr.status, 200);
  assert.equal((await call('GET', `/api/logs/${aliceLogId}`, { token: at })).status, 404);
});
