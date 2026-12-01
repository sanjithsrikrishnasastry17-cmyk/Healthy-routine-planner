import { useState } from 'react';
import { ChevronLeft, ChevronRight, Flame, Gauge, CalendarCheck, PencilLine, Lightbulb, Target, BarChart3 } from 'lucide-react';
import Card, { CardHeader } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { ProgressBar } from '../components/ui/Progress';
import { CardSkeleton, EmptyState, ErrorState, Skeleton } from '../components/ui/Feedback';
import { Delta, PageHeader, Segmented, StatTile } from '../components/ui/Misc';
import { CompareChart, CompletionChart, HistoryChart, TrendChart } from '../components/charts/Charts';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../context/AuthContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { getSummary, getWeekly, getMonthly } from '../services/analyticsService';
import { CATEGORIES, CATEGORY_LIST } from '../utils/constants';
import { fmtValue, fmtPct, cx } from '../utils/format';
import { addDays, addMonths, fmtLong, fmtMonth, fmtShort, monthKey, todayKey, weekStart } from '../utils/dates';

const MODES = [{ value: 'day', label: 'Daily' }, { value: 'week', label: 'Weekly' }, { value: 'month', label: 'Monthly' }];

export default function Analytics() {
  useDocumentTitle('Analytics');
  const { user } = useAuth();
  const [mode, setMode] = useState('week');
  const [anchor, setAnchor] = useState(todayKey());
  const [cat, setCat] = useState('hydration');
  const today = todayKey();

  const q = useApi(async () => {
    if (mode === 'day') {
      const [s, w] = await Promise.all([getSummary({ range: 'day', date: anchor }), getSummary({ range: 'last7', date: anchor })]);
      return { ...s, chartDays: w.days, chartTotals: w.totals, _mode: 'day' };
    }
    if (mode === 'week') { const w = await getWeekly({ date: anchor, weeks: 8 }); return { ...w, chartDays: w.days, chartTotals: w.totals, _mode: 'week' }; }
    const m = await getMonthly({ month: monthKey(anchor), months: 6 });
    return { ...m, chartDays: m.days, chartTotals: m.totals, _mode: 'month' };
  }, [mode, anchor]);

  const shift = (dir) => {
    let next;
    if (mode === 'day') next = addDays(anchor, dir);
    else if (mode === 'week') next = addDays(weekStart(anchor), dir * 7);
    else next = `${addMonths(monthKey(anchor), dir)}-01`;
    setAnchor(next > today ? today : next);
  };
  const canNext = mode === 'day' ? anchor < today : mode === 'week' ? addDays(weekStart(anchor), 7) <= today : addMonths(monthKey(anchor), 1) <= monthKey(today);
  const label = mode === 'day' ? fmtLong(anchor) : mode === 'week' ? `${fmtShort(weekStart(anchor))} – ${fmtShort(addDays(weekStart(anchor), 6))}` : fmtMonth(monthKey(anchor));
  const prevLabel = mode === 'day' ? 'the previous day' : mode === 'week' ? 'the previous week' : 'the previous month';

  const d = q.data;
  const view = d?._mode ?? mode; // render by the mode the data belongs to (avoids stale-shape crashes while refetching)
  const hasGoals = !!d && d.goals.length > 0;
  const threshold = user.preferences?.streakThreshold || 100;
  const dayCats = d?.day?.categories;

  return (
    <div>
      <PageHeader eyebrow="Analytics" title="Your trends" subtitle="Personal historical trends and consistency measurements — always compared with the targets you chose, never with a universal standard."
        actions={<Segmented value={mode} onChange={(m) => { setMode(m); setAnchor(today); }} options={MODES} />} />

      <div className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-3 py-2 shadow-card">
        <Button variant="ghost" size="sm" icon={ChevronLeft} onClick={() => shift(-1)} aria-label="Previous period">Prev</Button>
        <div className="text-center"><p className="font-display text-lg font-semibold">{label}</p>{anchor !== today && <button onClick={() => setAnchor(today)} className="text-xs font-semibold text-brand hover:underline">Jump to today</button>}</div>
        <Button variant="ghost" size="sm" disabled={!canNext} onClick={() => shift(1)} aria-label="Next period">Next<ChevronRight className="h-4 w-4" /></Button>
      </div>

      {q.error ? <ErrorState message={q.error} onRetry={q.reload} /> : q.loading && !d ? (
        <div className="space-y-6"><div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}</div><CardSkeleton lines={6} /><CardSkeleton lines={6} /></div>
      ) : !hasGoals && d.overall.daysTracked === 0 ? (
        <EmptyState icon={BarChart3} title="No data for this period yet" message="Set a goal and log a few entries — your analytics are built only from your own records." className="py-16" />
      ) : (
        <div className={cx('space-y-6 transition-opacity', q.loading && 'opacity-60')}>
          {!hasGoals && <div className="rounded-2xl border border-warn/30 bg-break/10 px-4 py-3 text-sm text-warn">You have logged entries but no active goals, so completion percentages can't be calculated. Add a goal to compare your records with a target.</div>}

          <div className="stagger grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatTile label={view === 'day' ? 'Day completion' : 'Avg completion'} icon={Gauge} tone="text-brand" value={fmtPct(d.overall.avgCompletion)} sub={<Delta value={d.previous.delta.avgCompletion} />} />
            <StatTile label="Consistency" icon={CalendarCheck} tone="text-teal" value={d.overall.consistency === null ? '—' : `${Math.round(d.overall.consistency)}%`} sub={`${d.overall.completeDays} of ${d.overall.daysWithGoals} goal-days at ${threshold}%+`} />
            <StatTile label="Current streak" icon={Flame} tone="text-break" value={`${d.streak.current} day${d.streak.current === 1 ? '' : 's'}`} sub={`Best: ${d.streak.longest} days`} />
            <StatTile label="Days logged" icon={PencilLine} tone="text-blue" value={`${d.overall.daysTracked}/${d.overall.elapsedDays}`} sub={d.overall.bestDay ? `Best day: ${fmtShort(d.overall.bestDay.date)} (${d.overall.bestDay.completion}%)` : 'No best day yet'} />
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
            <Card>
              <CardHeader icon={BarChart3} title="Daily completion" subtitle={view === 'day' ? 'The 7 days ending on the selected date' : 'Share of your goals completed each day'} />
              <CompletionChart days={d.chartDays} threshold={threshold} />
            </Card>
            <Card>
              <CardHeader icon={Lightbulb} title="Takeaways" subtitle="Plain observations from your records" />
              <ul className="space-y-3">
                {d.insights.map((t, i) => <li key={i} className="flex gap-3 text-sm leading-relaxed"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />{t}</li>)}
              </ul>
              <p className="mt-5 rounded-xl bg-sunken px-3.5 py-2.5 text-xs leading-relaxed text-muted">These are descriptions of your own history, not recommendations.</p>
            </Card>
          </div>

          <Card>
            <CardHeader icon={Target} title="Category performance" subtitle={view === 'day' ? 'Actual values against your daily targets' : 'Average daily value against your daily targets'} />
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {CATEGORY_LIST.map((c) => {
                const m = CATEGORIES[c]; const t = d.totals[c]; const dc = dayCats?.[c];
                const pct = view === 'day' ? dc.pct : t.avgPct;
                const val = view === 'day' ? dc.value : t.average;
                const target = dc?.target;
                return (
                  <div key={c} className="rounded-2xl border border-line p-4">
                    <div className="flex items-center justify-between"><span className={cx('inline-flex items-center gap-2 text-sm font-semibold', m.text)}><m.icon className="h-4 w-4" />{m.label}</span><span className="tabular text-sm font-semibold">{fmtPct(pct)}</span></div>
                    <p className="tabular mt-3 font-display text-2xl font-semibold">{fmtValue(c, val)}</p>
                    <p className="mb-3 text-xs text-muted">{view === 'day' ? 'logged' : 'avg / day'}{target ? ` · target ${fmtValue(c, target)}` : ' · no target'}</p>
                    <ProgressBar value={pct ?? 0} color={m.color} label={`${m.label} performance`} />
                    <div className="mt-3 flex items-center justify-between text-xs text-muted"><span>{t.daysWithGoal ? `Met on ${t.daysMet}/${t.daysWithGoal} days` : 'No goal active'}</span>{view !== 'day' && <Delta value={d.previous.delta.byCategory[c]} />}</div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card>
            <CardHeader icon={BarChart3} title="Actual vs. your target" subtitle="Daily values with your target as a dashed line"
              action={<Segmented size="sm" value={cat} onChange={setCat} options={CATEGORY_LIST.map((c) => ({ value: c, label: CATEGORIES[c].label }))} />} />
            <TrendChart days={d.chartDays} category={cat} height={280} />
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader icon={Gauge} title={`Compared with ${prevLabel}`} subtitle="Average progress toward your targets, by category" />
              <CompareChart current={d.totals} previous={d.previous.totals} />
              <p className="mt-3 text-xs text-muted">Previous period: {fmtShort(d.previous.period.from)}{d.previous.period.from !== d.previous.period.to && ` – ${fmtShort(d.previous.period.to)}`}</p>
            </Card>
            {view !== 'day' ? (
              <Card>
                <CardHeader icon={BarChart3} title="Improvement over time" subtitle={view === 'week' ? 'Progress against targets, last 8 weeks' : 'Progress against targets, last 6 months'} />
                <HistoryChart history={d.history} xKey={view === 'week' ? 'weekStart' : 'month'} />
              </Card>
            ) : (
              <Card>
                <CardHeader icon={Target} title="Goal progress" subtitle="Each goal on this day" />
                <ul className="space-y-4">
                  {d.goals.length === 0 ? <li className="text-sm text-muted">No goals active.</li> : d.goals.map((g) => (
                    <li key={g.goalId}><div className="mb-1.5 flex justify-between gap-2 text-sm"><span className="truncate font-semibold">{g.title}</span><span className="tabular shrink-0 text-xs text-muted">{fmtValue(g.category, g.dayValue)} / {fmtValue(g.category, g.dailyTarget)}</span></div><ProgressBar value={g.dayPct} color={CATEGORIES[g.category].color} label={g.title} /></li>
                  ))}
                </ul>
              </Card>
            )}
          </div>

          {view !== 'day' && (
            <Card>
              <CardHeader icon={CalendarCheck} title={view === 'week' ? 'Weekly summaries' : 'Weeks in this month'} subtitle={view === 'week' ? 'Your last 8 weeks, side by side' : 'Each week within the month'} />
              <div className="overflow-x-auto">
                <table className="w-full min-w-[34rem] text-left text-sm">
                  <thead><tr className="border-b border-line text-xs uppercase tracking-wide text-muted"><th className="py-2.5 pr-4 font-semibold">Week</th><th className="py-2.5 pr-4 font-semibold">Avg completion</th><th className="py-2.5 pr-4 font-semibold">Consistency</th><th className="py-2.5 pr-4 font-semibold">Complete days</th><th className="py-2.5 font-semibold">Days logged</th></tr></thead>
                  <tbody className="divide-y divide-line">
                    {(view === 'week' ? [...d.history].reverse() : d.weeks).map((w) => {
                      const from = w.weekStart || w.from; const to = w.to || addDays(w.weekStart, 6);
                      return (
                        <tr key={from} className="transition hover:bg-sunken/60">
                          <td className="py-3 pr-4 font-semibold">{fmtShort(from)} – {fmtShort(to)}</td>
                          <td className="py-3 pr-4"><div className="flex items-center gap-3"><span className="tabular w-10 font-semibold">{fmtPct(w.avgCompletion)}</span><ProgressBar value={w.avgCompletion ?? 0} className="max-w-28" height="h-2" label="Average completion" /></div></td>
                          <td className="tabular py-3 pr-4">{w.consistency === null ? '—' : `${Math.round(w.consistency)}%`}</td>
                          <td className="tabular py-3 pr-4">{w.completeDays}</td>
                          <td className="tabular py-3">{w.daysTracked}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {view !== 'day' && d.goals.length > 0 && (
            <Card>
              <CardHeader icon={Target} title="Goal-by-goal totals" subtitle="Total logged in this period against your daily target × days elapsed" />
              <ul className="grid gap-5 md:grid-cols-2">
                {d.goals.map((g) => (
                  <li key={g.goalId}>
                    <div className="mb-1.5 flex justify-between gap-2 text-sm"><span className="truncate font-semibold">{g.title}</span><span className="tabular shrink-0 text-xs text-muted">{fmtValue(g.category, g.periodValue)} / {fmtValue(g.category, g.periodTarget)}</span></div>
                    <ProgressBar value={g.periodPct ?? 0} color={CATEGORIES[g.category].color} label={g.title} />
                    <p className="mt-1.5 text-xs text-muted">Daily target met on {g.daysMet} of {g.applicableDays} days</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
