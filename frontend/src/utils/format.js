export function fmtHours(h) {
  if (h === null || h === undefined) return '—';
  const total = Math.round(h * 60);
  const hh = Math.floor(total / 60); const mm = total % 60;
  if (!hh) return `${mm}m`;
  return mm ? `${hh}h ${mm}m` : `${hh}h`;
}
export function fmtMl(ml) {
  if (ml === null || ml === undefined) return '—';
  return ml >= 1000 ? `${(ml / 1000).toFixed(ml % 100 === 0 ? 1 : 2).replace(/\.?0+$/, '')} L` : `${Math.round(ml)} ml`;
}
export function fmtMin(m) {
  if (m === null || m === undefined) return '—';
  const t = Math.round(m);
  if (t < 60) return `${t} min`;
  const h = Math.floor(t / 60); const r = t % 60;
  return r ? `${h}h ${r}m` : `${h}h`;
}
export function fmtValue(category, v) {
  if (category === 'sleep') return fmtHours(v);
  if (category === 'hydration') return fmtMl(v);
  return fmtMin(v);
}
export const fmtNum = (n) => (n === null || n === undefined ? '—' : Number(n).toLocaleString());
export const fmtPct = (n) => (n === null || n === undefined ? '—' : `${Math.round(n)}%`);
export function fmtTime(t) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  const d = new Date(); d.setHours(h, m, 0, 0);
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}
export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
export const cx = (...a) => a.filter(Boolean).join(' ');

/** Encouraging, non-medical messages derived from the user's real numbers. */
export function motivation({ completion, streak, hasGoals, goalsMet, goalsTotal, logCount, prevCompletion }) {
  if (!hasGoals) return { tone: 'start', text: 'Start by choosing a few goals that feel right for you — you set the targets, we track the consistency.' };
  if (completion === 100) return { tone: 'win', text: `Every goal for today is complete${streak > 1 ? ` — that's ${streak} days in a row.` : '.'} Nicely done.` };
  if (logCount === 0) return { tone: 'start', text: streak > 0 ? `You have a ${streak}-day streak going. A first log today keeps it alive.` : 'A fresh day. Log your first entry to get today started.' };
  if (completion >= 75) return { tone: 'good', text: `${goalsMet} of ${goalsTotal} goals done — you're close to wrapping up today.` };
  if (completion >= 40) return { tone: 'good', text: `Good momentum: ${completion}% of today's goals so far.${prevCompletion !== null && prevCompletion !== undefined && completion > prevCompletion ? ' That already beats yesterday.' : ''}` };
  return { tone: 'gentle', text: `You've started — ${completion}% so far. Small steps still count toward your consistency.` };
}
