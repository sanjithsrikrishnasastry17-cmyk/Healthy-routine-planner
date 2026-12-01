// All tracking dates are plain "YYYY-MM-DD" keys in the user's local calendar.
// Arithmetic is done in UTC so it is independent of the server timezone.
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_RE = /^\d{4}-\d{2}$/;

function isValidDateKey(s) {
  if (typeof s !== 'string' || !DATE_RE.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  if (y < 2000 || y > 2100) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

const toUTC = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const fromUTC = (dt) => dt.toISOString().slice(0, 10);

const addDays = (key, n) => {
  const dt = toUTC(key);
  dt.setUTCDate(dt.getUTCDate() + n);
  return fromUTC(dt);
};

const diffDays = (a, b) => Math.round((toUTC(a) - toUTC(b)) / 86400000);

// Monday-based week start
function weekStart(key) {
  const dow = toUTC(key).getUTCDay(); // 0 Sun..6 Sat
  const offset = (dow + 6) % 7;
  return addDays(key, -offset);
}

function monthBounds(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const last = new Date(Date.UTC(y, m, 0));
  return { from: fromUTC(first), to: fromUTC(last) };
}

function addMonths(monthKey, n) {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + n, 1));
  return dt.toISOString().slice(0, 7);
}

function eachDay(from, to) {
  const out = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

function utcToday() {
  return new Date().toISOString().slice(0, 10);
}

// "today" for a request: client-provided local date when valid, else UTC date
function requestToday(req) {
  const c = req.get('x-client-date');
  return c && isValidDateKey(c) ? c : utcToday();
}

module.exports = {
  DATE_RE, MONTH_RE, isValidDateKey, addDays, diffDays, weekStart, monthBounds,
  addMonths, eachDay, utcToday, requestToday,
};
