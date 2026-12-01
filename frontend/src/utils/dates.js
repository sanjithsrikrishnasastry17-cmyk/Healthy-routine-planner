const pad = (n) => String(n).padStart(2, '0');
export const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayKey = () => toKey(new Date());
export const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return toKey(d); };
export const weekStart = (k) => { const d = parseKey(k); return addDays(k, -((d.getDay() + 6) % 7)); };
export const monthKey = (k) => k.slice(0, 7);
export const addMonths = (mk, n) => { const [y, m] = mk.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
export const fmtLong = (k) => parseKey(k).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
export const fmtShort = (k) => parseKey(k).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
export const fmtWeekday = (k) => parseKey(k).toLocaleDateString(undefined, { weekday: 'short' });
export const fmtMonth = (mk) => parseKey(`${mk}-01`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
export const fmtMonthShort = (mk) => parseKey(`${mk}-01`).toLocaleDateString(undefined, { month: 'short' });
export const fmtRelative = (k) => {
  const t = todayKey();
  if (k === t) return 'Today';
  if (k === addDays(t, -1)) return 'Yesterday';
  return fmtShort(k);
};
export const greeting = () => {
  const h = new Date().getHours();
  return h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};
