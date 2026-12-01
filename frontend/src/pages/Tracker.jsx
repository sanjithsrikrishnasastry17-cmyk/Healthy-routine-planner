import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Target, BellRing, Trash2, ChevronLeft, ChevronRight, Droplet, History as HistoryIcon, TrendingUp } from 'lucide-react';
import Card, { CardHeader } from '../components/ui/Card';
import Button, { IconButton } from '../components/ui/Button';
import Modal, { ConfirmDialog } from '../components/ui/Modal';
import { ProgressBar, ProgressRing } from '../components/ui/Progress';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/Feedback';
import { PageHeader, Segmented, StatTile, Badge } from '../components/ui/Misc';
import { Toggle } from '../components/ui/Form';
import LogForm from '../components/forms/LogForm';
import GoalForm from '../components/forms/GoalForm';
import ReminderForm from '../components/forms/ReminderForm';
import NotificationButton from '../components/NotificationButton';
import { LogList } from '../components/LogRow';
import { TrendChart } from '../components/charts/Charts';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useData } from '../context/DataContext';
import { useLogActions } from '../hooks/useLogActions';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { getSummary } from '../services/analyticsService';
import { listLogs } from '../services/logService';
import { listGoals } from '../services/goalService';
import { listReminders, updateReminder, deleteReminder } from '../services/reminderService';
import { CATEGORIES } from '../utils/constants';
import { fmtValue, fmtPct, cx } from '../utils/format';
import { todayKey, fmtShort } from '../utils/dates';

const COPY = {
  sleep: { subtitle: 'Log when you went to bed and woke up. Duration is calculated for you and compared with the target you set.', logTitle: 'Log sleep' },
  hydration: { subtitle: 'Add water with one tap or a custom amount, and watch progress toward your own daily target.', logTitle: 'Add water' },
  movement: { subtitle: 'Record walking, running, stretching, cycling and more. Steps are optional and entered by you.', logTitle: 'Log movement' },
  break: { subtitle: 'Record work or study sessions and the breaks you take. Add a reminder that fits your rhythm.', logTitle: 'Log a break' },
};

function WaterQuickAdd() {
  const { user } = useAuth();
  const { save } = useLogActions();
  const toast = useToast();
  const [custom, setCustom] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(null);
  const [other, setOther] = useState(false);
  const amounts = user.preferences?.quickAddAmounts || [150, 250, 500];

  const add = async (amount, key) => {
    setBusy(key);
    try { await save(null, { category: 'hydration', date: todayKey(), amount }, { silent: true }); toast.success(`Added ${amount} ml`); if (key === 'custom') setCustom(''); }
    catch (e) { setErr(e.info?.fieldErrors?.amount || e.info?.message || 'Could not add water.'); }
    finally { setBusy(null); }
  };
  const submitCustom = (e) => {
    e.preventDefault();
    const n = Number(custom);
    if (custom === '' || !Number.isInteger(n) || n < 1) return setErr('Enter a whole number of ml (at least 1)');
    if (n > 5000) return setErr('Amount cannot exceed 5000 ml per entry');
    setErr(''); return add(n, 'custom');
  };

  return (
    <div>
      <p className="mb-2.5 text-[13px] font-semibold text-muted">Quick add</p>
      <div className="grid grid-cols-3 gap-2">
        {amounts.map((a) => (
          <button key={a} disabled={busy !== null} onClick={() => add(a, a)}
            className="group flex flex-col items-center gap-1 rounded-2xl border border-line bg-hydration/8 py-3.5 transition hover:-translate-y-0.5 hover:border-hydration/40 hover:shadow-card active:scale-95 disabled:opacity-50">
            <Droplet className="h-5 w-5 text-hydration transition group-hover:scale-110" fill="currentColor" fillOpacity={0.25} />
            <span className="tabular text-sm font-semibold">+{a} ml</span>
          </button>
        ))}
      </div>
      <form onSubmit={submitCustom} className="mt-4" noValidate>
        <label htmlFor="custom-water" className="mb-1.5 block text-[13px] font-semibold">Custom quantity</label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <input id="custom-water" type="number" inputMode="numeric" min="1" max="5000" placeholder="e.g. 330" value={custom} onChange={(e) => { setCustom(e.target.value); setErr(''); }} aria-invalid={!!err}
              className={cx('h-11 w-full rounded-xl border bg-surface px-3.5 pr-10 text-sm transition focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15', err ? 'border-danger' : 'border-line')} />
            <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-medium text-muted">ml</span>
          </div>
          <Button type="submit" icon={Plus} loading={busy === 'custom'}>Add</Button>
        </div>
        {err && <p role="alert" className="mt-1.5 text-[13px] font-medium text-danger">{err}</p>}
      </form>
      <button onClick={() => setOther(true)} className="mt-4 text-[13px] font-semibold text-brand hover:underline">Log for a different day…</button>
      <Modal open={other} onClose={() => setOther(false)} title="Add water for another day"><LogForm category="hydration" onCancel={() => setOther(false)} onSaved={() => setOther(false)} /></Modal>
    </div>
  );
}

function TargetCard({ category }) {
  const meta = CATEGORIES[category];
  const goals = useApi(() => listGoals({ category }), [category]);
  const [modal, setModal] = useState({ open: false, goal: null });
  return (
    <Card>
      <CardHeader icon={Target} title="Your target" subtitle="Chosen by you, never prescribed" />
      {goals.loading && !goals.data ? <Skeleton className="h-16" /> : goals.error ? <ErrorState message={goals.error} onRetry={goals.reload} /> : goals.data.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line p-4 text-center">
          <p className="text-sm text-muted">You haven't set a {meta.label.toLowerCase()} target yet.</p>
          <Button className="mt-3" size="sm" icon={Plus} onClick={() => setModal({ open: true, goal: null })}>Set personal target</Button>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {goals.data.map((g) => (
            <li key={g.id} className="flex items-center gap-3 rounded-2xl bg-sunken px-3.5 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{g.title} {!g.active && <Badge tone="muted" className="ml-1">Paused</Badge>}</p>
                <p className="text-xs text-muted">{fmtValue(category, g.dailyTarget)} per day{g.weeklyTarget ? ` · ${fmtValue(category, g.weeklyTarget)} per week` : ''}</p>
              </div>
              <IconButton icon={Pencil} label="Edit target" onClick={() => setModal({ open: true, goal: g })} />
            </li>
          ))}
          <button onClick={() => setModal({ open: true, goal: null })} className="text-[13px] font-semibold text-brand hover:underline">+ Add another target</button>
        </ul>
      )}
      <Modal open={modal.open} onClose={() => setModal({ open: false, goal: null })} title={modal.goal ? 'Edit target' : 'Set personal target'}>
        <GoalForm goal={modal.goal} initialCategory={category} onCancel={() => setModal({ open: false, goal: null })} onSaved={() => setModal({ open: false, goal: null })} />
      </Modal>
    </Card>
  );
}

function BreakReminderCard() {
  const rem = useApi(() => listReminders(), []);
  const { bump } = useData();
  const toast = useToast();
  const [modal, setModal] = useState({ open: false, reminder: null });
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);
  const list = (rem.data || []).filter((r) => r.type === 'break');

  const toggle = async (r, enabled) => {
    try { await updateReminder(r.id, { title: r.title, type: r.type, mode: r.mode, intervalMinutes: r.intervalMinutes, time: r.time, days: r.days, message: r.message, enabled }); bump(); }
    catch (e) { toast.error(e.info?.message || 'Could not update the reminder.'); }
  };
  const confirmDel = async () => {
    setBusy(true);
    try { await deleteReminder(del.id); bump(); toast.success('Reminder deleted'); setDel(null); }
    catch (e) { toast.error(e.info?.message || 'Could not delete the reminder.'); } finally { setBusy(false); }
  };

  return (
    <Card>
      <CardHeader icon={BellRing} iconClass="bg-break/15 text-break" title="Break reminder" subtitle="A gentle nudge while the app is open" />
      {rem.loading && !rem.data ? <Skeleton className="h-14" /> : list.length === 0 ? (
        <p className="mb-3 text-sm text-muted">No break reminder yet. Add one that fits how you work or study.</p>
      ) : (
        <ul className="mb-3 space-y-2.5">
          {list.map((r) => (
            <li key={r.id} className="rounded-2xl bg-sunken px-3.5 py-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0"><p className="truncate text-sm font-semibold">{r.title}</p><p className="text-xs text-muted">{r.mode === 'interval' ? `Every ${r.intervalMinutes} min` : `Daily at ${r.time}`}</p></div>
                <div className="flex shrink-0 gap-0.5"><IconButton icon={Pencil} label="Edit reminder" onClick={() => setModal({ open: true, reminder: r })} /><IconButton icon={Trash2} label="Delete reminder" onClick={() => setDel(r)} className="hover:!text-danger" /></div>
              </div>
              <div className="mt-2"><Toggle checked={r.enabled} onChange={(v) => toggle(r, v)} label={r.enabled ? 'On' : 'Off'} /></div>
            </li>
          ))}
        </ul>
      )}
      <Button size="sm" variant="soft" icon={Plus} onClick={() => setModal({ open: true, reminder: null })}>Add break reminder</Button>
      <div className="mt-4 border-t border-line pt-4"><NotificationButton /></div>
      <Modal open={modal.open} onClose={() => setModal({ open: false, reminder: null })} title={modal.reminder ? 'Edit break reminder' : 'New break reminder'}>
        <ReminderForm key={modal.reminder?.id || 'new'} reminder={modal.reminder} preset={{ type: 'break', title: 'Take a short break', mode: 'interval', intervalMinutes: '', message: 'Time to pause and step away for a moment.' }} onCancel={() => setModal({ open: false, reminder: null })} onSaved={() => setModal({ open: false, reminder: null })} />
      </Modal>
      <ConfirmDialog open={!!del} loading={busy} title="Delete reminder?" message={`"${del?.title}" will be removed.`} onConfirm={confirmDel} onCancel={() => setDel(null)} />
    </Card>
  );
}

export default function Tracker({ category }) {
  const meta = CATEGORIES[category]; const Icon = meta.icon;
  useDocumentTitle(`${meta.label} tracker`);
  const [range, setRange] = useState('last7');
  const [page, setPage] = useState(1);
  const [formKey, setFormKey] = useState(0);
  const today = useApi(() => getSummary({ range: 'day' }), [category]);
  const trend = useApi(() => getSummary({ range }), [range]);
  const logs = useApi(() => listLogs({ category, page, limit: 8 }), [category, page]);

  const d = today.data?.day?.categories?.[category];
  const t = trend.data?.totals?.[category];
  const hasTarget = d && d.target !== null;
  const entriesToday = (logs.data?.data || []).filter((l) => l.date === todayKey()).length;

  return (
    <div>
      <PageHeader eyebrow="Tracker" title={`${meta.label} tracker`} subtitle={COPY[category].subtitle} />
      <div className="grid gap-6 lg:grid-cols-[1.65fr_1fr]">
        <div className="space-y-6">
          <Card className="animate-fade-up">
            {today.loading && !d ? <Skeleton className="h-44" /> : today.error ? <ErrorState message={today.error} onRetry={today.reload} /> : (
              <div className="flex flex-col items-center gap-6 sm:flex-row">
                <ProgressRing value={hasTarget ? d.pct : 0} size={140} stroke={12} color={meta.color}>
                  <Icon className={cx('mb-1 h-5 w-5', meta.text)} />
                  <span className="tabular font-display text-3xl font-semibold leading-none">{hasTarget ? `${d.pct}%` : '—'}</span>
                </ProgressRing>
                <div className="w-full flex-1">
                  <p className="text-[13px] font-semibold uppercase tracking-wider text-muted">Today</p>
                  <p className="tabular font-display text-4xl font-semibold" style={{ color: meta.color }}>{fmtValue(category, d.value)}</p>
                  {hasTarget ? (
                    <>
                      <p className="mb-3 mt-1 text-sm text-muted">{d.met ? 'Your target is complete 🎉' : `${fmtValue(category, Math.max(0, Math.round((d.target - d.value) * 100) / 100))} to reach your ${fmtValue(category, d.target)} target`}</p>
                      <ProgressBar value={d.pct} color={meta.color} height="h-3" label={`${meta.label} progress today`} />
                    </>
                  ) : <p className="mt-1 text-sm text-muted">No target set for {meta.label.toLowerCase()} yet — pick one on the right to see progress.</p>}
                </div>
              </div>
            )}
          </Card>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <StatTile label="Average / day" value={t ? fmtValue(category, t.average) : '—'} sub={range === 'last7' ? 'Last 7 days' : 'Last 30 days'} />
            <StatTile label="Days target met" value={t ? (t.daysWithGoal ? `${t.daysMet}/${t.daysWithGoal}` : '—') : '—'} sub="Against your goal" />
            <StatTile label="Avg progress" value={t ? fmtPct(t.avgPct) : '—'} sub="Of your target" />
            <StatTile label="Days logged" value={t ? t.daysLogged : '—'} sub={`Entries today: ${entriesToday}`} />
          </div>

          <Card>
            <CardHeader icon={TrendingUp} title={`${meta.label} trend`} subtitle="Actual values with your target as a dashed line" action={<Segmented size="sm" value={range} onChange={setRange} options={[{ value: 'last7', label: '7 days' }, { value: 'last30', label: '30 days' }]} />} />
            {trend.loading && !trend.data ? <Skeleton className="h-64" /> : trend.error ? <ErrorState message={trend.error} onRetry={trend.reload} />
              : t.daysLogged === 0 ? <EmptyState icon={Icon} title="No entries in this period" message="Log an entry and your trend will appear here." className="py-10" />
              : <TrendChart days={trend.data.days} category={category} />}
          </Card>

          <Card>
            <CardHeader icon={HistoryIcon} title="History" subtitle="Your previous entries" />
            {logs.loading && !logs.data ? <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-12" />)}</div>
              : logs.error ? <ErrorState message={logs.error} onRetry={logs.reload} />
              : logs.data.data.length === 0 ? <EmptyState icon={Icon} title="No entries yet" message={`Your ${meta.label.toLowerCase()} history will show up here.`} className="py-8" />
              : (
                <>
                  <LogList logs={logs.data.data} onChanged={() => { if (logs.data.data.length === 1 && page > 1) setPage((p) => p - 1); }} />
                  {logs.data.pagination.pages > 1 && (
                    <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
                      <Button size="sm" variant="secondary" icon={ChevronLeft} disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Newer</Button>
                      <span className="text-xs text-muted">Page {page} of {logs.data.pagination.pages}</span>
                      <Button size="sm" variant="secondary" disabled={page >= logs.data.pagination.pages} onClick={() => setPage((p) => p + 1)}>Older<ChevronRight className="h-4 w-4" /></Button>
                    </div>
                  )}
                </>
              )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="animate-fade-up">
            <CardHeader icon={Plus} title={COPY[category].logTitle} iconClass={cx(meta.soft, meta.text)} />
            {category === 'hydration' ? <WaterQuickAdd /> : <LogForm key={formKey} category={category} onSaved={() => setFormKey((k) => k + 1)} />}
          </Card>
          <TargetCard category={category} />
          {category === 'break' && <BreakReminderCard />}
          <p className="px-1 text-xs leading-relaxed text-muted">Showing data since {trend.data ? fmtShort(trend.data.period.from) : '…'}. Targets and trends are personal measurements, not medical guidance.</p>
        </div>
      </div>
    </div>
  );
}
