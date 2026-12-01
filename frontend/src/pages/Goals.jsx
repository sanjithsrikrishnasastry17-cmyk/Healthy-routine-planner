import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Target, Pause, Play, Wand2, CheckCircle2 } from 'lucide-react';
import Card from '../components/ui/Card';
import Button, { IconButton } from '../components/ui/Button';
import Modal, { ConfirmDialog } from '../components/ui/Modal';
import { ProgressBar } from '../components/ui/Progress';
import { CardSkeleton, EmptyState, ErrorState } from '../components/ui/Feedback';
import { Badge, PageHeader, StatTile } from '../components/ui/Misc';
import GoalForm from '../components/forms/GoalForm';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { listGoals, updateGoal, deleteGoal, createGoal } from '../services/goalService';
import { getSummary } from '../services/analyticsService';
import { CATEGORIES, CATEGORY_LIST } from '../utils/constants';
import { fmtValue, cx } from '../utils/format';
import { todayKey } from '../utils/dates';

function GoalCard({ goal, progress, onEdit, onDelete, onToggle }) {
  const meta = CATEGORIES[goal.category]; const Icon = meta.icon;
  const p = progress;
  return (
    <Card className={cx('transition duration-300 hover:shadow-pop', !goal.active && 'opacity-70')}>
      <div className="flex items-start gap-3">
        <span className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-2xl', meta.soft, meta.text)}><Icon className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><h3 className="truncate font-display text-lg font-semibold">{goal.title}</h3>{!goal.active && <Badge tone="muted">Paused</Badge>}{p && goal.active && p.dayPct >= 100 && <Badge><CheckCircle2 className="h-3.5 w-3.5" />Done today</Badge>}</div>
          <p className="text-[13px] text-muted">{meta.label} · {fmtValue(goal.category, goal.dailyTarget)} daily{goal.weeklyTarget ? ` · ${fmtValue(goal.category, goal.weeklyTarget)} weekly` : ''}</p>
        </div>
        <div className="flex shrink-0 gap-0.5">
          <IconButton icon={goal.active ? Pause : Play} label={goal.active ? 'Pause goal' : 'Resume goal'} onClick={() => onToggle(goal)} />
          <IconButton icon={Pencil} label="Edit goal" onClick={() => onEdit(goal)} />
          <IconButton icon={Trash2} label="Delete goal" onClick={() => onDelete(goal)} className="hover:!text-danger" />
        </div>
      </div>
      {goal.active && p ? (
        <div className="mt-5 space-y-4">
          <div>
            <div className="mb-1.5 flex justify-between text-xs"><span className="font-semibold text-muted">Today</span><span className="tabular font-semibold">{fmtValue(goal.category, p.dayValue)} / {fmtValue(goal.category, goal.dailyTarget)} · {p.dayPct}%</span></div>
            <ProgressBar value={p.dayPct} color={meta.color} label={`${goal.title} today`} />
          </div>
          {p.week && (
            <div>
              <div className="mb-1.5 flex justify-between text-xs"><span className="font-semibold text-muted">This week</span><span className="tabular font-semibold">{fmtValue(goal.category, p.week.value)} / {fmtValue(goal.category, p.week.target)} · {p.week.pct}%</span></div>
              <ProgressBar value={p.week.pct} color={meta.color} label={`${goal.title} this week`} />
            </div>
          )}
          <p className="text-xs text-muted">Daily target met on <strong className="font-semibold text-ink">{p.daysMet}</strong> of {p.applicableDays} day{p.applicableDays === 1 ? '' : 's'} this week so far.</p>
        </div>
      ) : null}
      {goal.note && <p className="mt-4 rounded-xl bg-sunken px-3.5 py-2.5 text-[13px] text-muted">{goal.note}</p>}
    </Card>
  );
}

export default function Goals() {
  useDocumentTitle('Goals');
  const { user } = useAuth();
  const { bump } = useData();
  const toast = useToast();
  const goals = useApi(() => listGoals(), []);
  const summary = useApi(() => getSummary({ range: 'week' }), []);
  const [modal, setModal] = useState({ open: false, goal: null, category: 'hydration' });
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [applying, setApplying] = useState(false);

  const progress = useMemo(() => Object.fromEntries((summary.data?.goals || []).map((g) => [g.goalId, g])), [summary.data]);
  const list = goals.data || [];
  const defaultsToApply = useMemo(() => {
    const d = user.defaults || {};
    const map = { sleep: ['sleepHours', 'My sleep goal'], hydration: ['hydrationMl', 'My hydration goal'], movement: ['movementMinutes', 'My movement goal'], break: ['breakMinutes', 'My break goal'] };
    return CATEGORY_LIST.filter((c) => d[map[c][0]] && !list.some((g) => g.category === c)).map((c) => ({ category: c, title: map[c][1], dailyTarget: d[map[c][0]] }));
  }, [user.defaults, list]);

  const close = () => setModal((m) => ({ ...m, open: false }));
  const toggle = async (g) => {
    try { await updateGoal(g.id, { title: g.title, category: g.category, dailyTarget: g.dailyTarget, weeklyTarget: g.weeklyTarget, startDate: g.startDate, note: g.note, active: !g.active }); bump(); toast.success(g.active ? 'Goal paused' : 'Goal resumed'); }
    catch (e) { toast.error(e.info?.message || 'Could not update the goal.'); }
  };
  const confirmDelete = async () => {
    setBusy(true);
    try { await deleteGoal(del.id); bump(); toast.success('Goal deleted'); setDel(null); }
    catch (e) { toast.error(e.info?.message || 'Could not delete the goal.'); } finally { setBusy(false); }
  };
  const applyDefaults = async () => {
    setApplying(true);
    try { for (const d of defaultsToApply) await createGoal({ ...d, startDate: todayKey() }); bump(); toast.success(`Created ${defaultsToApply.length} goal${defaultsToApply.length > 1 ? 's' : ''} from your saved defaults`); }
    catch (e) { toast.error(e.info?.message || 'Could not create goals from defaults.'); } finally { setApplying(false); }
  };

  const active = list.filter((g) => g.active);
  const metToday = active.filter((g) => progress[g.id]?.dayPct >= 100).length;

  return (
    <div>
      <PageHeader eyebrow="Goals" title="Your personal goals" subtitle="Every target here is chosen by you. Create, adjust or pause goals any time — progress and analytics follow."
        actions={<>{defaultsToApply.length > 0 && <Button variant="secondary" icon={Wand2} loading={applying} onClick={applyDefaults}>Use my saved defaults</Button>}<Button icon={Plus} onClick={() => setModal({ open: true, goal: null, category: 'hydration' })}>New goal</Button></>} />

      {goals.error ? <ErrorState message={goals.error} onRetry={goals.reload} /> : goals.loading && !goals.data ? (
        <div className="grid gap-5 lg:grid-cols-2"><CardSkeleton lines={4} /><CardSkeleton lines={4} /></div>
      ) : list.length === 0 ? (
        <EmptyState icon={Target} title="No goals yet" message="Start with whichever category matters most to you today — you can add more later." className="py-16"
          action={<div className="flex flex-wrap justify-center gap-2">{CATEGORY_LIST.map((c) => { const m = CATEGORIES[c]; return <button key={c} onClick={() => setModal({ open: true, goal: null, category: c })} className={cx('inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition hover:brightness-95 active:scale-95', m.soft, m.text)}><m.icon className="h-4 w-4" />{m.label}</button>; })}</div>} />
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <StatTile label="Total goals" value={list.length} icon={Target} />
            <StatTile label="Active" value={active.length} sub={`${list.length - active.length} paused`} />
            <StatTile label="Done today" value={`${metToday}/${active.length}`} />
            <StatTile label="Streak" value={summary.data ? `${summary.data.streak.current}d` : '—'} sub={summary.data ? `Best ${summary.data.streak.longest}d` : ''} />
          </div>
          {CATEGORY_LIST.filter((c) => list.some((g) => g.category === c)).map((c) => (
            <section key={c} aria-label={`${CATEGORIES[c].label} goals`}>
              <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-semibold"><span className={cx('h-2.5 w-2.5 rounded-full')} style={{ background: CATEGORIES[c].color }} />{CATEGORIES[c].label}</h2>
              <div className="stagger grid gap-5 lg:grid-cols-2">
                {list.filter((g) => g.category === c).map((g) => <GoalCard key={g.id} goal={g} progress={progress[g.id]} onEdit={(goal) => setModal({ open: true, goal, category: goal.category })} onDelete={setDel} onToggle={toggle} />)}
              </div>
            </section>
          ))}
        </div>
      )}

      <Modal open={modal.open} onClose={close} title={modal.goal ? 'Edit goal' : 'Create a goal'} subtitle={modal.goal ? null : 'Choose a category and a target that feels right for you.'}>
        <GoalForm key={modal.goal?.id || `new-${modal.category}`} goal={modal.goal} initialCategory={modal.category} onCancel={close} onSaved={close} />
      </Modal>
      <ConfirmDialog open={!!del} loading={busy} title="Delete this goal?" message={`"${del?.title}" will be permanently deleted. Your logged entries are kept, but they will no longer be measured against this goal.`} onConfirm={confirmDelete} onCancel={() => setDel(null)} />
    </div>
  );
}
