import { useState } from 'react';
import { Save } from 'lucide-react';
import Button from '../ui/Button';
import { Input, Select, Textarea } from '../ui/Form';
import { Toggle } from '../ui/Form';
import { CATEGORIES, CATEGORY_LIST, MAX_DAILY } from '../../utils/constants';
import { createGoal, updateGoal } from '../../services/goalService';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { todayKey } from '../../utils/dates';

const catOptions = CATEGORY_LIST.map((c) => ({ value: c, label: CATEGORIES[c].label }));
const EXAMPLE = { sleep: 'Sleep goal', hydration: 'Water goal', movement: 'Movement goal', break: 'Screen-break goal' };

export default function GoalForm({ goal, initialCategory = 'hydration', initialTarget, onSaved, onCancel }) {
  const [f, setF] = useState({
    title: goal?.title || '',
    category: goal?.category || initialCategory,
    dailyTarget: goal ? String(goal.dailyTarget) : initialTarget ? String(initialTarget) : '',
    weeklyTarget: goal?.weeklyTarget ? String(goal.weeklyTarget) : '',
    startDate: goal?.startDate || todayKey(),
    note: goal?.note || '',
    active: goal?.active ?? true,
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const { bump } = useData();
  const toast = useToast();
  const meta = CATEGORIES[f.category];
  const set = (k) => (e) => { setF((s) => ({ ...s, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined })); };

  const validate = () => {
    const e = {};
    if (f.title.trim().length < 2) e.title = 'Give your goal a name (at least 2 characters)';
    const d = Number(f.dailyTarget);
    if (f.dailyTarget === '' || Number.isNaN(d) || d <= 0) e.dailyTarget = 'Enter a daily target greater than 0';
    else if (d > MAX_DAILY[f.category]) e.dailyTarget = `Cannot exceed ${MAX_DAILY[f.category]} ${meta.unit}`;
    if (f.weeklyTarget !== '') {
      const w = Number(f.weeklyTarget);
      if (Number.isNaN(w) || w <= 0) e.weeklyTarget = 'Weekly target must be greater than 0, or leave it empty';
      else if (w > MAX_DAILY[f.category] * 7) e.weeklyTarget = 'This weekly target is unrealistically high';
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.startDate)) e.startDate = 'Choose a valid start date';
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    const body = {
      title: f.title.trim(), category: f.category, dailyTarget: Number(f.dailyTarget),
      weeklyTarget: f.weeklyTarget === '' ? null : Number(f.weeklyTarget), startDate: f.startDate, note: f.note.trim(), active: f.active,
    };
    try {
      const saved = goal ? await updateGoal(goal.id, body) : await createGoal(body);
      bump();
      toast.success(goal ? 'Goal updated' : 'Goal created');
      onSaved?.(saved);
    } catch (err) {
      if (err.info?.fieldErrors) setErrors(err.info.fieldErrors);
      toast.error(err.info?.message || 'Could not save the goal.');
    } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Select label="Category" options={catOptions} value={f.category} onChange={set('category')} error={errors.category} />
      <Input label="Goal name" placeholder={EXAMPLE[f.category]} maxLength={80} value={f.title} onChange={set('title')} error={errors.title} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Daily target" type="number" inputMode="decimal" min="0" step={meta.step} suffix={meta.unit} placeholder="Your choice" value={f.dailyTarget} onChange={set('dailyTarget')} error={errors.dailyTarget} hint={meta.goalHint} />
        <Input label="Weekly target (optional)" type="number" inputMode="decimal" min="0" step={meta.step} suffix={meta.unit} placeholder="Optional" value={f.weeklyTarget} onChange={set('weeklyTarget')} error={errors.weeklyTarget} hint="Total across Mon–Sun." />
      </div>
      <Input label="Start date" type="date" value={f.startDate} onChange={set('startDate')} error={errors.startDate} hint="Days before this are not counted against the goal." />
      <Textarea label="Note (optional)" maxLength={200} value={f.note} onChange={set('note')} placeholder="Why this goal matters to you" />
      {goal && <Toggle checked={f.active} onChange={(v) => setF((s) => ({ ...s, active: v }))} label="Goal is active" description="Paused goals are left out of progress and analytics." />}
      <p className="rounded-xl bg-sunken px-3.5 py-2.5 text-xs leading-relaxed text-muted">Targets are entirely yours to choose. HealthyRoutine does not suggest or judge them — it only shows how your records compare with what you set.</p>
      <div className="flex justify-end gap-2 pt-1">
        {onCancel && <Button variant="secondary" onClick={onCancel} disabled={busy}>Cancel</Button>}
        <Button type="submit" icon={Save} loading={busy}>{goal ? 'Save goal' : 'Create goal'}</Button>
      </div>
    </form>
  );
}
