const Goal = require('../models/Goal');
const DailyLog = require('../models/DailyLog');
const { CATEGORIES } = require('../models/constants');
const { addDays, weekStart, monthBounds, addMonths, eachDay, diffDays } = require('../utils/dates');

const r1 = (n) => Math.round(n * 10) / 10;
const r2 = (n) => Math.round(n * 100) / 100;
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);

/** Load the user's active goals and logs for a window and index them by day. */
async function createContext(user, from, to) {
  const [goals, logs] = await Promise.all([
    Goal.find({ user: user._id, active: true }).lean(),
    DailyLog.find({ user: user._id, date: { $gte: from, $lte: to } }).lean(),
  ]);
  const byDay = new Map();
  for (const l of logs) {
    const e = byDay.get(l.date) || { sleep: 0, hydration: 0, movement: 0, break: 0, count: 0 };
    e[l.category] += l.value;
    e.count += 1;
    byDay.set(l.date, e);
  }
  return { goals, byDay, threshold: user.preferences?.streakThreshold ?? 100 };
}

function buildDay(ctx, date, today) {
  const vals = ctx.byDay.get(date);
  const day = {
    date,
    future: date > today,
    values: {}, categories: {},
    logCount: vals ? vals.count : 0,
    goalsApplicable: 0, goalsMet: 0, completion: null, complete: false,
  };
  const allPcts = [];
  for (const cat of CATEGORIES) {
    const value = r2(vals ? vals[cat] : 0);
    day.values[cat] = value;
    const cg = ctx.goals.filter((g) => g.category === cat && g.startDate <= date);
    if (!cg.length) {
      day.categories[cat] = { value, target: null, pct: null, met: null };
      continue;
    }
    const pcts = cg.map((g) => Math.min(1, value / g.dailyTarget));
    const target = Math.max(...cg.map((g) => g.dailyTarget));
    allPcts.push(...pcts);
    day.goalsApplicable += cg.length;
    day.goalsMet += cg.filter((g) => value >= g.dailyTarget).length;
    day.categories[cat] = { value, target, pct: Math.round(mean(pcts) * 100), met: cg.every((g) => value >= g.dailyTarget) };
  }
  if (!day.future && allPcts.length) {
    day.completion = Math.round(mean(allPcts) * 100);
    day.complete = day.completion >= ctx.threshold;
  }
  return day;
}

function periodStats(ctx, from, to, today) {
  const days = eachDay(from, to).map((d) => buildDay(ctx, d, today));
  const elapsed = days.filter((d) => !d.future);
  const withGoals = elapsed.filter((d) => d.completion !== null);
  const totals = {};
  for (const cat of CATEGORIES) {
    const catDays = elapsed.filter((d) => d.categories[cat].pct !== null);
    const total = elapsed.reduce((s, d) => s + d.values[cat], 0);
    totals[cat] = {
      total: r2(total),
      average: elapsed.length ? r2(total / elapsed.length) : 0,
      daysLogged: elapsed.filter((d) => d.values[cat] > 0).length,
      daysWithGoal: catDays.length,
      daysMet: catDays.filter((d) => d.categories[cat].met).length,
      avgPct: catDays.length ? Math.round(mean(catDays.map((d) => d.categories[cat].pct))) : null,
    };
  }
  const best = withGoals.reduce((b, d) => (!b || d.completion > b.completion ? d : b), null);
  const overall = {
    avgCompletion: withGoals.length ? Math.round(mean(withGoals.map((d) => d.completion))) : null,
    consistency: withGoals.length ? r1((withGoals.filter((d) => d.complete).length / withGoals.length) * 100) : null,
    completeDays: withGoals.filter((d) => d.complete).length,
    daysWithGoals: withGoals.length,
    daysTracked: elapsed.filter((d) => d.logCount > 0).length,
    elapsedDays: elapsed.length,
    bestDay: best ? { date: best.date, completion: best.completion } : null,
  };
  return { from, to, days, totals, overall };
}

function computeStreak(ctx, today) {
  const isComplete = (d) => buildDay(ctx, d, today).complete;
  let current = 0;
  let d = isComplete(today) ? today : addDays(today, -1);
  for (let i = 0; i < 365 && isComplete(d); i += 1) { current += 1; d = addDays(d, -1); }
  let longest = 0; let run = 0;
  for (let i = 364; i >= 0; i -= 1) {
    if (isComplete(addDays(today, -i))) { run += 1; longest = Math.max(longest, run); } else run = 0;
  }
  return { current, longest: Math.max(longest, current), threshold: ctx.threshold };
}

function resolvePeriod(range, date, monthParam) {
  switch (range) {
    case 'day': return { from: date, to: date };
    case 'week': { const f = weekStart(date); return { from: f, to: addDays(f, 6) }; }
    case 'month': return monthBounds(monthParam || date.slice(0, 7));
    case 'last7': return { from: addDays(date, -6), to: date };
    case 'last30': return { from: addDays(date, -29), to: date };
    default: return { from: weekStart(date), to: addDays(weekStart(date), 6) };
  }
}

function previousPeriod(range, from, to) {
  if (range === 'month') return monthBounds(addMonths(from.slice(0, 7), -1));
  const len = diffDays(to, from) + 1;
  return { from: addDays(from, -len), to: addDays(from, -1) };
}

function goalProgress(ctx, goal, stats, date, today) {
  const elapsed = stats.days.filter((d) => !d.future && goal.startDate <= d.date);
  const value = r2(elapsed.reduce((s, d) => s + d.values[goal.category], 0));
  const dayVal = stats.days.find((d) => d.date === date);
  const todayValue = dayVal ? dayVal.values[goal.category] : 0;
  const daysMet = elapsed.filter((d) => d.values[goal.category] >= goal.dailyTarget).length;
  const target = r2(goal.dailyTarget * elapsed.length);

  // week containing `date` (Mon–Sun), compared against the weekly target when one was chosen
  const wf = weekStart(date); const wt = addDays(wf, 6);
  let week = null;
  if (goal.weeklyTarget) {
    let sum = 0;
    for (const d of eachDay(wf, wt)) {
      if (d > today || d < goal.startDate) continue;
      const v = ctx.byDay.get(d); sum += v ? v[goal.category] : 0;
    }
    week = { from: wf, to: wt, value: r2(sum), target: goal.weeklyTarget, pct: Math.min(100, Math.round((sum / goal.weeklyTarget) * 100)) };
  }
  return {
    goalId: String(goal._id), title: goal.title, category: goal.category, unit: goal.unit,
    dailyTarget: goal.dailyTarget, weeklyTarget: goal.weeklyTarget || null,
    dayValue: r2(todayValue), dayPct: Math.min(100, Math.round((todayValue / goal.dailyTarget) * 100)),
    periodValue: value, periodTarget: target,
    periodPct: target ? Math.min(100, Math.round((value / target) * 100)) : null,
    daysMet, applicableDays: elapsed.length, week,
  };
}

function buildInsights(stats, prev, hasGoals) {
  if (!hasGoals) return ['Choose a few personal goals to start seeing how your routine compares with the targets you set.'];
  const out = [];
  const ranked = CATEGORIES.filter((c) => stats.totals[c].avgPct !== null).sort((a, b) => stats.totals[b].avgPct - stats.totals[a].avgPct);
  if (ranked.length) {
    const top = ranked[0];
    out.push(`${label(top)} had the highest average progress against your own target (${stats.totals[top].avgPct}%).`);
    if (ranked.length > 1) {
      const low = ranked[ranked.length - 1];
      out.push(`${label(low)} averaged ${stats.totals[low].avgPct}% of its target — the most room to adjust, if you want to.`);
    }
  }
  if (prev && prev.overall.avgCompletion !== null && stats.overall.avgCompletion !== null) {
    const diff = stats.overall.avgCompletion - prev.overall.avgCompletion;
    out.push(diff === 0 ? 'Your overall completion matched the previous period.'
      : `Your overall completion is ${Math.abs(diff)} percentage points ${diff > 0 ? 'higher' : 'lower'} than the previous period.`);
  }
  return out;
}
const label = (c) => ({ sleep: 'Sleep', hydration: 'Hydration', movement: 'Movement', break: 'Breaks' }[c]);

async function getSummary(user, { range, date, month }, today) {
  const anchor = date || today;
  const { from, to } = resolvePeriod(range, anchor, month);
  const prevP = previousPeriod(range, from, to);
  const winFrom = [prevP.from, addDays(today, -364), weekStart(anchor)].sort()[0];
  const winTo = [to, today, addDays(weekStart(anchor), 6)].sort().pop();
  const ctx = await createContext(user, winFrom, winTo);

  const stats = periodStats(ctx, from, to, today);
  const prevStats = periodStats(ctx, prevP.from, prevP.to, today);
  const dayStats = range === 'day' ? stats : periodStats(ctx, anchor, anchor, today);
  const goals = ctx.goals.map((g) => goalProgress(ctx, g, stats, anchor, today));

  const delta = (a, b) => (a === null || b === null ? null : a - b);
  return {
    range, period: { from, to }, date: anchor, today,
    days: stats.days, totals: stats.totals, overall: stats.overall,
    day: dayStats.days[0],
    goals,
    streak: computeStreak(ctx, today),
    previous: {
      period: { from: prevP.from, to: prevP.to }, overall: prevStats.overall, totals: prevStats.totals,
      delta: {
        avgCompletion: delta(stats.overall.avgCompletion, prevStats.overall.avgCompletion),
        consistency: delta(stats.overall.consistency, prevStats.overall.consistency),
        byCategory: Object.fromEntries(CATEGORIES.map((c) => [c, delta(stats.totals[c].avgPct, prevStats.totals[c].avgPct)])),
      },
    },
    insights: buildInsights(stats, prevStats, ctx.goals.length > 0),
  };
}

async function getWeekly(user, { date, weeks }, today) {
  const anchor = date || today;
  const summary = await getSummary(user, { range: 'week', date: anchor }, today);
  const firstWeek = addDays(weekStart(anchor), -7 * (weeks - 1));
  const ctx = await createContext(user, firstWeek, addDays(weekStart(anchor), 6));
  const history = [];
  for (let i = weeks - 1; i >= 0; i -= 1) {
    const f = addDays(weekStart(anchor), -7 * i);
    const s = periodStats(ctx, f, addDays(f, 6), today);
    history.push({
      weekStart: f, avgCompletion: s.overall.avgCompletion, consistency: s.overall.consistency,
      completeDays: s.overall.completeDays, daysTracked: s.overall.daysTracked,
      byCategory: Object.fromEntries(CATEGORIES.map((c) => [c, s.totals[c].avgPct])),
    });
  }
  return { ...summary, history };
}

async function getMonthly(user, { month, months }, today) {
  const m = month || today.slice(0, 7);
  const summary = await getSummary(user, { range: 'month', date: `${m}-01`, month: m }, today);
  const first = monthBounds(addMonths(m, -(months - 1))).from;
  const ctx = await createContext(user, first, monthBounds(m).to);
  const history = [];
  for (let i = months - 1; i >= 0; i -= 1) {
    const mk = addMonths(m, -i);
    const b = monthBounds(mk);
    const s = periodStats(ctx, b.from, b.to, today);
    history.push({
      month: mk, avgCompletion: s.overall.avgCompletion, consistency: s.overall.consistency,
      completeDays: s.overall.completeDays, daysTracked: s.overall.daysTracked,
      byCategory: Object.fromEntries(CATEGORIES.map((c) => [c, s.totals[c].avgPct])),
    });
  }
  // weekly breakdown inside the month (Mon–Sun weeks clipped to the month)
  const { from, to } = monthBounds(m);
  const weeks = [];
  for (let ws = weekStart(from); ws <= to; ws = addDays(ws, 7)) {
    const f = ws < from ? from : ws; const t = addDays(ws, 6) > to ? to : addDays(ws, 6);
    const s = periodStats(ctx, f, t, today);
    weeks.push({ from: f, to: t, avgCompletion: s.overall.avgCompletion, consistency: s.overall.consistency, completeDays: s.overall.completeDays, daysTracked: s.overall.daysTracked });
  }
  return { ...summary, month: m, weeks, history };
}

/** Per-goal completion for one day — used to detect newly completed goals after a log change. */
async function dayGoalStatus(user, date) {
  const ctx = await createContext(user, date, date);
  const day = buildDay(ctx, date, date); // treat the day as elapsed
  const goals = ctx.goals
    .filter((g) => g.startDate <= date)
    .map((g) => ({
      goalId: String(g._id), title: g.title, category: g.category,
      met: day.values[g.category] >= g.dailyTarget,
      pct: Math.min(100, Math.round((day.values[g.category] / g.dailyTarget) * 100)),
    }));
  return { goals, completion: day.completion };
}

module.exports = { getSummary, getWeekly, getMonthly, dayGoalStatus };
