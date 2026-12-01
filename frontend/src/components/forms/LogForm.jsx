import { useState } from 'react';
import { Save } from 'lucide-react';
import Button from '../ui/Button';
import { Input, Select, Textarea, Field } from '../ui/Form';
import { Segmented } from '../ui/Misc';
import { ACTIVITIES } from '../../utils/constants';
import { todayKey } from '../../utils/dates';
import { useLogActions } from '../../hooks/useLogActions';
import { useToast } from '../../context/ToastContext';
import { fmtHours } from '../../utils/format';

const toMin = (t) => parseInt(t.slice(0, 2), 10) * 60 + parseInt(t.slice(3), 10);
export const sleepHours = (bed, wake) => (bed && wake ? ((toMin(wake) - toMin(bed) + 1440) % 1440) / 60 : null);

function initialState(category, log, date) {
  const base = { date: log?.date || date || todayKey(), note: log?.note || '' };
  switch (category) {
    case 'sleep': return { ...base, bedtime: log?.bedtime || '23:00', wakeTime: log?.wakeTime || '07:00' };
    case 'hydration': return { ...base, amount: log ? String(log.value) : '' };
    case 'movement': return { ...base, activity: log?.activity || 'walking', duration: log ? String(log.value) : '', steps: log?.steps != null ? String(log.steps) : '' };
    case 'break': return { ...base, sessionType: log?.sessionType || 'work', sessionMinutes: log ? String(log.sessionMinutes ?? '') : '', breakMinutes: log ? String(log.value) : '' };
    default: return base;
  }
}

const numOrNaN = (s) => (s === '' || s === null || s === undefined ? NaN : Number(s));

function validate(category, f) {
  const e = {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date)) e.date = 'Please choose a valid date';
  else if (f.date > todayKey()) e.date = 'Date cannot be in the future';
  if (f.note.length > 200) e.note = 'Note must be 200 characters or fewer';
  if (category === 'sleep') {
    if (!f.bedtime) e.bedtime = 'Bedtime is required';
    if (!f.wakeTime) e.wakeTime = 'Wake time is required';
    if (f.bedtime && f.wakeTime && f.bedtime === f.wakeTime) e.wakeTime = 'Wake time must differ from bedtime';
  }
  if (category === 'hydration') {
    const n = numOrNaN(f.amount);
    if (Number.isNaN(n)) e.amount = 'Enter an amount in ml';
    else if (!Number.isInteger(n) || n < 1) e.amount = 'Enter a whole number of ml (at least 1)';
    else if (n > 5000) e.amount = 'Amount cannot exceed 5000 ml per entry';
  }
  if (category === 'movement') {
    const d = numOrNaN(f.duration);
    if (Number.isNaN(d)) e.duration = 'Enter the duration in minutes';
    else if (d < 1 || d > 1440) e.duration = 'Duration must be between 1 and 1440 minutes';
    if (f.steps !== '') {
      const s = numOrNaN(f.steps);
      if (Number.isNaN(s) || !Number.isInteger(s) || s < 0 || s > 200000) e.steps = 'Steps must be a whole number between 0 and 200,000';
    }
  }
  if (category === 'break') {
    const s = numOrNaN(f.sessionMinutes); const b = numOrNaN(f.breakMinutes);
    if (Number.isNaN(s)) e.sessionMinutes = 'Enter the session length in minutes';
    else if (s < 1 || s > 1440) e.sessionMinutes = 'Must be between 1 and 1440 minutes';
    if (Number.isNaN(b)) e.breakMinutes = 'Enter the break length in minutes';
    else if (b < 1 || b > 1440) e.breakMinutes = 'Must be between 1 and 1440 minutes';
  }
  return e;
}

function toBody(category, f) {
  const base = { category, date: f.date, note: f.note.trim() };
  if (category === 'sleep') return { ...base, bedtime: f.bedtime, wakeTime: f.wakeTime };
  if (category === 'hydration') return { ...base, amount: Number(f.amount) };
  if (category === 'movement') return { ...base, activity: f.activity, duration: Number(f.duration), steps: f.steps === '' ? null : Number(f.steps) };
  return { ...base, sessionType: f.sessionType, sessionMinutes: Number(f.sessionMinutes), breakMinutes: Number(f.breakMinutes) };
}

export default function LogForm({ category, log, defaultDate, onSaved, onCancel }) {
  const [f, setF] = useState(() => initialState(category, log, defaultDate));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const { save } = useLogActions();
  const toast = useToast();
  const set = (k) => (e) => { setF((s) => ({ ...s, [k]: e.target.value })); if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined })); };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validate(category, f);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const res = await save(log?.id, toBody(category, f));
      onSaved?.(res);
    } catch (err) {
      const info = err.info || {};
      if (info.fieldErrors && Object.keys(info.fieldErrors).length) setErrors(info.fieldErrors);
      toast.error(info.message || 'Could not save the entry.');
    } finally { setBusy(false); }
  };

  const dur = category === 'sleep' ? sleepHours(f.bedtime, f.wakeTime) : null;

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {category === 'sleep' && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Bedtime" type="time" value={f.bedtime} onChange={set('bedtime')} error={errors.bedtime} />
            <Input label="Wake-up time" type="time" value={f.wakeTime} onChange={set('wakeTime')} error={errors.wakeTime} />
          </div>
          <div className="flex items-center justify-between rounded-2xl bg-sleep/10 px-4 py-3 text-sm">
            <span className="text-muted">Calculated sleep duration</span>
            <span className="tabular font-display text-lg font-semibold text-sleep">{dur ? fmtHours(dur) : '—'}</span>
          </div>
          <Input label="Date you woke up" type="date" max={todayKey()} value={f.date} onChange={set('date')} error={errors.date} />
        </>
      )}
      {category === 'hydration' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Amount" type="number" inputMode="numeric" min="1" max="5000" step="1" placeholder="e.g. 300" suffix="ml" value={f.amount} onChange={set('amount')} error={errors.amount} />
          <Input label="Date" type="date" max={todayKey()} value={f.date} onChange={set('date')} error={errors.date} />
        </div>
      )}
      {category === 'movement' && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Activity" options={ACTIVITIES} value={f.activity} onChange={set('activity')} error={errors.activity} />
            <Input label="Duration" type="number" inputMode="numeric" min="1" max="1440" placeholder="e.g. 25" suffix="min" value={f.duration} onChange={set('duration')} error={errors.duration} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Steps (optional)" type="number" inputMode="numeric" min="0" placeholder="Enter manually" value={f.steps} onChange={set('steps')} error={errors.steps} hint="Only if you want to note them." />
            <Input label="Date" type="date" max={todayKey()} value={f.date} onChange={set('date')} error={errors.date} />
          </div>
        </>
      )}
      {category === 'break' && (
        <>
          <Field label="Session type"><Segmented value={f.sessionType} onChange={(v) => setF((s) => ({ ...s, sessionType: v }))} options={[{ value: 'work', label: 'Work' }, { value: 'study', label: 'Study' }]} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Session length" type="number" inputMode="numeric" min="1" placeholder="e.g. 50" suffix="min" value={f.sessionMinutes} onChange={set('sessionMinutes')} error={errors.sessionMinutes} />
            <Input label="Break length" type="number" inputMode="numeric" min="1" placeholder="e.g. 10" suffix="min" value={f.breakMinutes} onChange={set('breakMinutes')} error={errors.breakMinutes} />
          </div>
          <Input label="Date" type="date" max={todayKey()} value={f.date} onChange={set('date')} error={errors.date} />
        </>
      )}
      <Textarea label="Note (optional)" maxLength={200} placeholder="Anything worth remembering?" value={f.note} onChange={set('note')} error={errors.note} />
      <div className="flex justify-end gap-2 pt-1">
        {onCancel && <Button variant="secondary" onClick={onCancel} disabled={busy}>Cancel</Button>}
        <Button type="submit" icon={Save} loading={busy}>{log ? 'Save changes' : 'Save entry'}</Button>
      </div>
    </form>
  );
}
