import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Download, List, Plus, Search, X, CheckCircle2, Circle } from 'lucide-react';
import Card, { CardHeader } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { ProgressBar } from '../components/ui/Progress';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/Feedback';
import { Badge, PageHeader, Segmented } from '../components/ui/Misc';
import { Input, Select } from '../components/ui/Form';
import { LogList } from '../components/LogRow';
import QuickAddModal from '../components/QuickAddModal';
import { useApi } from '../hooks/useApi';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { getMonthly, getSummary } from '../services/analyticsService';
import { listLogs } from '../services/logService';
import { downloadCsv } from '../services/exportService';
import { CATEGORIES, CATEGORY_LIST } from '../utils/constants';
import { addDays, addMonths, fmtLong, fmtMonth, monthKey, parseKey, todayKey, weekStart } from '../utils/dates';
import { fmtValue, cx } from '../utils/format';

const CAT_OPTIONS = [{ value: '', label: 'All categories' }, ...CATEGORY_LIST.map((c) => ({ value: c, label: CATEGORIES[c].label }))];
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function DayDetail({ date, category }) {
  const summary = useApi(() => getSummary({ range: 'day', date }), [date]);
  const logs = useApi(() => listLogs({ from: date, to: date, limit: 100, sort: 'asc', ...(category && { category }) }), [date, category]);
  const [add, setAdd] = useState(false);
  const goals = (summary.data?.goals || []).filter((g) => !category || g.category === category);
  const done = goals.filter((g) => g.dayPct >= 100);
  const todo = goals.filter((g) => g.dayPct < 100);

  return (
    <Card className="animate-pop-in">
      <CardHeader icon={CalendarDays} title={fmtLong(date)} subtitle={summary.data?.day?.completion != null ? `${summary.data.day.completion}% of goals completed` : date > todayKey() ? 'Upcoming day' : 'No goals applied on this day'}
        action={date <= todayKey() && <Button size="sm" variant="soft" icon={Plus} onClick={() => setAdd(true)}>Add entry</Button>} />
      {summary.error ? <ErrorState message={summary.error} onRetry={summary.reload} /> : summary.loading && !summary.data ? <Skeleton className="h-24" /> : (
        <>
          {goals.length > 0 && (
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-brand"><CheckCircle2 className="h-3.5 w-3.5" />Completed ({done.length})</p>
                {done.length === 0 ? <p className="text-sm text-muted">None yet.</p> : <ul className="space-y-2">{done.map((g) => <li key={g.goalId} className="flex items-center justify-between gap-2 rounded-xl bg-brand-soft px-3 py-2 text-sm"><span className="truncate font-semibold">{g.title}</span><span className="tabular shrink-0 text-xs text-brand">{fmtValue(g.category, g.dayValue)}</span></li>)}</ul>}
              </div>
              <div>
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted"><Circle className="h-3.5 w-3.5" />Incomplete ({todo.length})</p>
                {todo.length === 0 ? <p className="text-sm text-muted">All done!</p> : <ul className="space-y-2">{todo.map((g) => <li key={g.goalId} className="rounded-xl bg-sunken px-3 py-2 text-sm"><div className="mb-1.5 flex items-center justify-between gap-2"><span className="truncate font-semibold">{g.title}</span><span className="tabular shrink-0 text-xs text-muted">{fmtValue(g.category, g.dayValue)} / {fmtValue(g.category, g.dailyTarget)}</span></div><ProgressBar value={g.dayPct} color={CATEGORIES[g.category].color} height="h-1.5" label={g.title} /></li>)}</ul>}
              </div>
            </div>
          )}
          <div className={cx(goals.length > 0 && 'mt-6 border-t border-line pt-4')}>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Entries</p>
            {logs.loading && !logs.data ? <Skeleton className="h-16" /> : logs.error ? <ErrorState message={logs.error} onRetry={logs.reload} />
              : logs.data.data.length === 0 ? <p className="py-4 text-sm text-muted">No entries recorded for this day.</p>
              : <LogList logs={logs.data.data} showDate={false} />}
          </div>
        </>
      )}
      <QuickAddModal key={date} open={add} onClose={() => setAdd(false)} defaultDate={date} />
    </Card>
  );
}

function CalendarView({ category }) {
  const [month, setMonth] = useState(monthKey(todayKey()));
  const [selected, setSelected] = useState(todayKey());
  const cal = useApi(() => getMonthly({ month, months: 2 }), [month]);
  const today = todayKey();

  const cells = useMemo(() => {
    if (!cal.data) return [];
    const days = cal.data.days;
    const pad = (parseKey(days[0].date).getDay() + 6) % 7;
    return [...Array(pad).fill(null), ...days];
  }, [cal.data]);

  return (
    <div className="grid gap-6 xl:grid-cols-[1.1fr_1fr]">
      <Card>
        <div className="mb-4 flex items-center justify-between">
          <Button variant="ghost" size="sm" icon={ChevronLeft} onClick={() => setMonth(addMonths(month, -1))} aria-label="Previous month" />
          <div className="text-center"><h2 className="font-display text-xl font-semibold">{fmtMonth(month)}</h2>{month !== monthKey(today) && <button onClick={() => { setMonth(monthKey(today)); setSelected(today); }} className="text-xs font-semibold text-brand hover:underline">Back to this month</button>}</div>
          <Button variant="ghost" size="sm" icon={ChevronRight} disabled={month >= monthKey(today)} onClick={() => setMonth(addMonths(month, 1))} aria-label="Next month" />
        </div>
        {cal.error ? <ErrorState message={cal.error} onRetry={cal.reload} /> : cal.loading && !cal.data ? <Skeleton className="h-96" /> : (
          <>
            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold uppercase tracking-wider text-muted">{WEEKDAYS.map((w) => <div key={w} className="pb-1">{w}</div>)}</div>
            <div className="grid grid-cols-7 gap-1.5" role="grid" aria-label={`Calendar for ${fmtMonth(month)}`}>
              {cells.map((d, i) => {
                if (!d) return <div key={`p${i}`} />;
                const c = category ? d.categories[category] : null;
                const pct = category ? c.pct : d.completion;
                const hasLogs = category ? d.values[category] > 0 : d.logCount > 0;
                const isSel = d.date === selected; const isToday = d.date === today;
                return (
                  <button key={d.date} role="gridcell" disabled={d.future} onClick={() => setSelected(d.date)} aria-label={`${fmtLong(d.date)}${pct != null ? `, ${pct}% complete` : ''}`} aria-pressed={isSel}
                    className={cx('relative flex aspect-square flex-col items-center justify-between rounded-xl border p-1 text-sm transition sm:p-1.5', isSel ? 'border-brand ring-2 ring-brand/30' : 'border-transparent hover:border-line', d.future && 'cursor-not-allowed opacity-35', isToday && !isSel && 'border-brand/50')}
                    style={{ background: pct != null && !d.future ? `color-mix(in oklab, var(--brand) ${Math.round(pct * 0.34)}%, var(--sunken))` : 'var(--sunken)' }}>
                    <span className={cx('tabular text-[13px] font-semibold', isToday && 'text-brand')}>{Number(d.date.slice(8))}</span>
                    {!d.future && (
                      <span className="flex gap-0.5" aria-hidden="true">
                        {(category ? [category] : CATEGORY_LIST).map((k) => {
                          const cc = d.categories[k];
                          return <span key={k} className="h-1.5 w-1.5 rounded-full" style={{ background: cc.met ? CATEGORIES[k].color : d.values[k] > 0 ? 'transparent' : 'color-mix(in oklab, var(--muted) 30%, transparent)', boxShadow: !cc.met && d.values[k] > 0 ? `inset 0 0 0 1.5px ${CATEGORIES[k].color}` : 'none' }} />;
                        })}
                      </span>
                    )}
                    {hasLogs && d.complete && <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-brand" />}
                  </button>
                );
              })}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-brand" />Goal met</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ boxShadow: 'inset 0 0 0 1.5px var(--brand)' }} />Logged, not met</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-muted/30" />Nothing logged</span>
              <span className="ml-auto">Cell shade = daily completion</span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge tone="brand">{cal.data.overall.completeDays} complete days</Badge>
              <Badge tone="muted">{cal.data.overall.daysTracked} days logged</Badge>
              {cal.data.overall.avgCompletion !== null && <Badge tone="muted">{cal.data.overall.avgCompletion}% average</Badge>}
            </div>
          </>
        )}
      </Card>
      <DayDetail key={selected} date={selected} category={category} />
    </div>
  );
}

function RecordsView({ category: topCategory }) {
  const toast = useToast();
  const [f, setF] = useState({ q: '', category: topCategory || '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);
  const q = useDebounce(f.q);
  const category = topCategory || f.category;
  const params = { ...(q && { q }), ...(category && { category }), ...(f.from && { from: f.from }), ...(f.to && { to: f.to }) };
  const logs = useApi(() => listLogs({ ...params, page, limit: 15 }), [q, category, f.from, f.to, page]);
  const set = (k) => (e) => { setF((s) => ({ ...s, [k]: e.target.value })); setPage(1); };
  const rangeErr = f.from && f.to && f.from > f.to ? 'Start date must be before end date' : '';
  const active = f.q || f.from || f.to || (!topCategory && f.category);

  const exportCsv = async () => {
    setExporting(true);
    try { await downloadCsv({ ...(category && { category }), ...(f.from && { from: f.from }), ...(f.to && { to: f.to }) }); toast.success('Your records were exported to CSV'); }
    catch (e) { toast.error(e.info?.message || 'Export failed.'); } finally { setExporting(false); }
  };

  return (
    <Card>
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto] lg:items-end">
        <div className="relative"><Input label="Search" placeholder="Notes, activities…" value={f.q} onChange={set('q')} className="pl-10" /><Search className="pointer-events-none absolute bottom-3 left-3.5 h-[18px] w-[18px] text-muted" /></div>
        {!topCategory && <Select label="Category" options={CAT_OPTIONS} value={f.category} onChange={set('category')} />}
        <Input label="From" type="date" max={todayKey()} value={f.from} onChange={set('from')} error={rangeErr} />
        <Input label="To" type="date" max={todayKey()} value={f.to} onChange={set('to')} />
        <div className="flex gap-2">
          {active && <Button variant="ghost" icon={X} onClick={() => { setF({ q: '', category: topCategory || '', from: '', to: '' }); setPage(1); }}>Clear</Button>}
          <Button variant="secondary" icon={Download} loading={exporting} onClick={exportCsv} disabled={!!rangeErr}>CSV</Button>
        </div>
      </div>
      {rangeErr ? null : logs.error ? <ErrorState message={logs.error} onRetry={logs.reload} /> : logs.loading && !logs.data ? <div className="space-y-3">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-14" />)}</div>
        : logs.data.data.length === 0 ? <EmptyState icon={List} title={active ? 'No records match your filters' : 'No records yet'} message={active ? 'Try widening the date range or clearing the search.' : 'Entries you log will be listed here.'} className="py-12" />
        : (
          <>
            <p className="mb-1 text-xs font-semibold text-muted">{logs.data.pagination.total} record{logs.data.pagination.total === 1 ? '' : 's'}</p>
            <LogList logs={logs.data.data} onChanged={() => { if (logs.data.data.length === 1 && page > 1) setPage((p) => p - 1); }} />
            {logs.data.pagination.pages > 1 && (
              <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
                <Button size="sm" variant="secondary" icon={ChevronLeft} disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Newer</Button>
                <span className="text-xs text-muted">Page {page} of {logs.data.pagination.pages}</span>
                <Button size="sm" variant="secondary" disabled={page >= logs.data.pagination.pages} onClick={() => setPage((p) => p + 1)}>Older<ChevronRight className="h-4 w-4" /></Button>
              </div>
            )}
          </>
        )}
    </Card>
  );
}

export default function History() {
  useDocumentTitle('History & calendar');
  const [view, setView] = useState('calendar');
  const [category, setCategory] = useState('');
  return (
    <div>
      <PageHeader eyebrow="History" title="History & calendar" subtitle="Browse every day, see which goals you completed, and revisit or correct earlier records."
        actions={<Segmented value={view} onChange={setView} options={[{ value: 'calendar', label: 'Calendar' }, { value: 'records', label: 'Records' }]} />} />
      {view === 'calendar' && (
        <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          <button onClick={() => setCategory('')} aria-pressed={!category} className={cx('h-9 rounded-xl border px-3.5 text-[13px] font-semibold transition', !category ? 'border-brand bg-brand text-on-brand' : 'border-line bg-surface text-muted hover:bg-sunken')}>All</button>
          {CATEGORY_LIST.map((c) => { const m = CATEGORIES[c]; return <button key={c} onClick={() => setCategory(c)} aria-pressed={category === c} className={cx('inline-flex h-9 items-center gap-1.5 rounded-xl border px-3.5 text-[13px] font-semibold transition', category === c ? 'border-transparent text-white' : 'border-line bg-surface text-muted hover:bg-sunken')} style={category === c ? { background: m.color } : undefined}><m.icon className="h-3.5 w-3.5" />{m.label}</button>; })}
        </div>
      )}
      {view === 'calendar' ? <CalendarView category={category} /> : <RecordsView />}
    </div>
  );
}
