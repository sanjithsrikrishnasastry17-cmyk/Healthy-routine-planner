import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Flame, Plus, Target, CalendarCheck, TrendingUp, History as HistoryIcon, Sparkles, Droplets } from 'lucide-react';
import Card, { CardHeader } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { ProgressBar, ProgressRing } from '../components/ui/Progress';
import { CardSkeleton, EmptyState, ErrorState, Skeleton } from '../components/ui/Feedback';
import { Badge } from '../components/ui/Misc';
import { LogRow } from '../components/LogRow';
import QuickAddModal from '../components/QuickAddModal';
import { CompletionChart } from '../components/charts/Charts';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../hooks/useApi';
import { useLogActions } from '../hooks/useLogActions';
import { useToast } from '../context/ToastContext';
import { getSummary } from '../services/analyticsService';
import { listLogs } from '../services/logService';
import { CATEGORIES, CATEGORY_LIST } from '../utils/constants';
import { fmtValue, fmtPct, motivation, cx } from '../utils/format';
import { fmtLong, greeting, todayKey } from '../utils/dates';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

function CategoryCard({ cat, data, onLog }) {
  const meta = CATEGORIES[cat]; const Icon = meta.icon;
  const { user } = useAuth();
  const { save } = useLogActions();
  const toast = useToast();
  const [busy, setBusy] = useState(null);
  const has = data.target !== null;

  const quickWater = async (amount) => {
    setBusy(amount);
    try { await save(null, { category: 'hydration', date: todayKey(), amount }, { silent: true }); toast.success(`Added ${amount} ml of water`); }
    catch (e) { toast.error(e.info?.message || 'Could not add water.'); }
    finally { setBusy(null); }
  };

  return (
    <Card className="group transition duration-300 hover:-translate-y-0.5 hover:shadow-pop">
      <div className="flex items-start justify-between">
        <span className={cx('grid h-11 w-11 place-items-center rounded-2xl', meta.soft, meta.text)}><Icon className="h-5 w-5" /></span>
        {has ? <Badge tone={data.met ? 'brand' : 'muted'}>{data.met ? 'Goal met' : fmtPct(data.pct)}</Badge> : <Badge tone="muted">No goal</Badge>}
      </div>
      <p className="mt-4 text-[13px] font-semibold text-muted">{meta.label} today</p>
      <p className="tabular mt-0.5 font-display text-2xl font-semibold">{fmtValue(cat, data.value)}</p>
      <p className="mb-3 mt-0.5 text-xs text-muted">{has ? <>of your {fmtValue(cat, data.target)} target</> : <Link to="/app/goals" className="font-semibold text-brand hover:underline">Set your own target</Link>}</p>
      <ProgressBar value={has ? data.pct : 0} color={meta.color} label={`${meta.label} progress`} />
      <div className="mt-4 flex flex-wrap gap-1.5">
        {cat === 'hydration' ? (
          <>
            {(user.preferences?.quickAddAmounts || [150, 250, 500]).slice(0, 3).map((a) => (
              <button key={a} disabled={busy !== null} onClick={() => quickWater(a)} className="h-8 rounded-lg bg-hydration/12 px-2.5 text-xs font-semibold text-hydration transition hover:bg-hydration/20 active:scale-95 disabled:opacity-50">+{a}</button>
            ))}
            <button onClick={() => onLog(cat)} className="h-8 rounded-lg border border-line px-2.5 text-xs font-semibold text-muted transition hover:bg-sunken">Custom</button>
          </>
        ) : (
          <button onClick={() => onLog(cat)} className={cx('inline-flex h-8 items-center gap-1 rounded-lg px-3 text-xs font-semibold transition active:scale-95', meta.soft, meta.text)}><Plus className="h-3.5 w-3.5" />Log {cat === 'break' ? 'break' : cat}</button>
        )}
        <Link to={meta.path} className="ml-auto inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-muted transition hover:text-ink">Details<ArrowRight className="h-3 w-3" /></Link>
      </div>
    </Card>
  );
}

export default function Dashboard() {
  useDocumentTitle('Dashboard');
  const { user } = useAuth();
  const today = useApi(() => getSummary({ range: 'day' }), []);
  const week = useApi(() => getSummary({ range: 'week' }), []);
  const recent = useApi(() => listLogs({ limit: 6 }), []);
  const [quick, setQuick] = useState({ open: false, category: null });

  const first = user.name.split(' ')[0];
  const s = today.data;
  const hasGoals = !!s && s.goals.length > 0;
  const completion = s?.day?.completion;
  const msg = s ? motivation({
    completion: completion ?? 0, streak: s.streak.current, hasGoals,
    goalsMet: s.day.goalsMet, goalsTotal: s.day.goalsApplicable, logCount: s.day.logCount, prevCompletion: s.previous.overall.avgCompletion,
  }) : null;

  return (
    <div>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4 animate-fade-up">
        <div>
          <p className="text-sm font-semibold text-brand">{fmtLong(todayKey())}</p>
          <h1 className="mt-1 font-display text-3xl font-semibold sm:text-4xl">{greeting()}, {first}</h1>
        </div>
        <Button icon={Plus} onClick={() => setQuick({ open: true, category: null })} className="sm:hidden">Quick add</Button>
      </div>

      {today.error ? <ErrorState message={today.error} onRetry={today.reload} /> : (
        <div className="space-y-6">
          {/* Hero: daily score + motivation */}
          {today.loading && !s ? <CardSkeleton lines={4} className="h-56" /> : (
            <Card className="relative overflow-hidden">
              <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand/10 blur-3xl" />
              <div className="relative flex flex-col items-center gap-6 sm:flex-row sm:gap-8">
                <ProgressRing value={completion ?? 0} size={148} stroke={13} color={completion === 100 ? 'var(--brand)' : 'var(--teal)'}>
                  <span className="tabular font-display text-4xl font-semibold leading-none">{hasGoals ? completion : '—'}{hasGoals && <span className="text-xl">%</span>}</span>
                  <span className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-muted">Daily score</span>
                </ProgressRing>
                <div className="min-w-0 flex-1 text-center sm:text-left">
                  <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                    <Badge tone={s.streak.current > 0 ? 'brand' : 'muted'}><Flame className="h-3.5 w-3.5" />{s.streak.current}-day streak</Badge>
                    {hasGoals && <Badge tone="muted"><CalendarCheck className="h-3.5 w-3.5" />{s.day.goalsMet}/{s.day.goalsApplicable} goals met today</Badge>}
                    {s.streak.longest > 0 && <Badge tone="muted">Best: {s.streak.longest} days</Badge>}
                  </div>
                  <p className="mt-4 font-display text-xl font-medium leading-snug sm:text-2xl">{msg.text}</p>
                  <div className="mt-5 flex flex-wrap justify-center gap-2 sm:justify-start">
                    {!hasGoals ? (
                      <Link to="/app/goals" className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-on-brand transition hover:bg-brand-strong"><Target className="h-4 w-4" />Set your goals</Link>
                    ) : (
                      <Button icon={Plus} onClick={() => setQuick({ open: true, category: null })}>Quick add</Button>
                    )}
                    <Link to="/app/analytics" className="inline-flex h-10 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold transition hover:bg-sunken"><TrendingUp className="h-4 w-4" />View trends</Link>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {!today.loading && s && !hasGoals && (
            <Card className="border-brand/30 bg-brand-soft/60">
              <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand text-on-brand"><Sparkles className="h-6 w-6" /></span>
                <div className="flex-1"><h3 className="font-display text-lg font-semibold">Start with a few goals of your own</h3><p className="mt-1 text-sm text-muted">Your daily score, streak and trends are measured against the targets you pick. Add one goal per category, or just the ones you care about.</p></div>
                <Link to="/app/goals" className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-on-brand transition hover:bg-brand-strong">Create goals<ArrowRight className="h-4 w-4" /></Link>
              </div>
            </Card>
          )}

          {/* Four trackers */}
          <div className="stagger grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {today.loading && !s
              ? CATEGORY_LIST.map((c) => <CardSkeleton key={c} lines={3} />)
              : CATEGORY_LIST.map((c) => <CategoryCard key={c} cat={c} data={s.day.categories[c]} onLog={(cat) => setQuick({ open: true, category: cat })} />)}
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
            <Card>
              <CardHeader icon={TrendingUp} title="Weekly performance" subtitle={week.data ? `${week.data.overall.avgCompletion !== null ? `${week.data.overall.avgCompletion}% average` : 'No goal data yet'} · ${week.data.overall.completeDays} complete day${week.data.overall.completeDays === 1 ? '' : 's'} this week` : 'Mon – Sun'}
                action={<Link to="/app/analytics" className="text-[13px] font-semibold text-brand hover:underline">Analytics</Link>} />
              {week.loading && !week.data ? <Skeleton className="h-60" /> : week.error ? <ErrorState message={week.error} onRetry={week.reload} /> : (
                hasGoals ? <CompletionChart days={week.data.days} threshold={user.preferences?.streakThreshold || 100} />
                  : <EmptyState icon={Target} title="No goals yet" message="Your weekly chart appears once you've chosen at least one goal and logged an entry." className="py-8" />
              )}
            </Card>

            <Card>
              <CardHeader icon={HistoryIcon} title="Recent activity" action={<Link to="/app/history" className="text-[13px] font-semibold text-brand hover:underline">View all</Link>} />
              {recent.loading && !recent.data ? <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-12" />)}</div>
                : recent.error ? <ErrorState message={recent.error} onRetry={recent.reload} />
                : recent.data.data.length === 0 ? <EmptyState icon={Droplets} title="Nothing logged yet" message="Use quick add to record your first entry." className="py-8" />
                : <ul className="divide-y divide-line">{recent.data.data.map((l) => <LogRow key={l.id} log={l} compact />)}</ul>}
            </Card>
          </div>

          {s && s.goals.some((g) => g.weeklyTarget) && (
            <Card>
              <CardHeader icon={Target} title="Weekly targets" subtitle="Progress toward the weekly totals you chose" />
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {s.goals.filter((g) => g.week).map((g) => (
                  <div key={g.goalId}>
                    <div className="mb-1.5 flex items-baseline justify-between gap-2"><p className="truncate text-sm font-semibold">{g.title}</p><p className="tabular shrink-0 text-xs text-muted">{fmtValue(g.category, g.week.value)} / {fmtValue(g.category, g.week.target)}</p></div>
                    <ProgressBar value={g.week.pct} color={CATEGORIES[g.category].color} label={g.title} />
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}
      <QuickAddModal key={String(quick.category)} open={quick.open} initialCategory={quick.category} onClose={() => setQuick((q) => ({ ...q, open: false }))} />
    </div>
  );
}
