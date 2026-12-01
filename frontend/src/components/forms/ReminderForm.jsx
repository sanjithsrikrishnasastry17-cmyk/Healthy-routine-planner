import { useState } from 'react';
import { Save } from 'lucide-react';
import Button from '../ui/Button';
import { Input, Select, Field, Toggle } from '../ui/Form';
import { Segmented } from '../ui/Misc';
import { createReminder, updateReminder } from '../../services/reminderService';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { cx } from '../../utils/format';

const TYPES = [{ value: 'break', label: 'Break' }, { value: 'hydration', label: 'Hydration' }, { value: 'movement', label: 'Movement' }, { value: 'sleep', label: 'Sleep' }, { value: 'custom', label: 'Custom' }];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function ReminderForm({ reminder, preset, onSaved, onCancel }) {
  const src = reminder || preset || {};
  const [f, setF] = useState({
    title: src.title || '', type: src.type || 'break', mode: src.mode || 'interval',
    intervalMinutes: src.intervalMinutes ? String(src.intervalMinutes) : '', time: src.time || '09:00',
    days: src.days || [0, 1, 2, 3, 4, 5, 6], message: src.message || '', enabled: src.enabled ?? true,
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const { bump } = useData();
  const toast = useToast();
  const set = (k) => (e) => { setF((s) => ({ ...s, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined })); };

  const submit = async (ev) => {
    ev.preventDefault();
    const e = {};
    if (f.title.trim().length < 2) e.title = 'Give the reminder a name';
    if (f.mode === 'interval') {
      const n = Number(f.intervalMinutes);
      if (!f.intervalMinutes || !Number.isInteger(n) || n < 5 || n > 480) e.intervalMinutes = 'Enter a whole number between 5 and 480 minutes';
    } else {
      if (!f.time) e.time = 'Choose a time';
      if (!f.days.length) e.days = 'Select at least one day';
    }
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    const body = {
      title: f.title.trim(), type: f.type, mode: f.mode, message: f.message.trim(), enabled: f.enabled,
      intervalMinutes: f.mode === 'interval' ? Number(f.intervalMinutes) : null, time: f.mode === 'daily' ? f.time : null, days: f.days,
    };
    try {
      const saved = reminder ? await updateReminder(reminder.id, body) : await createReminder(body);
      bump(); toast.success(reminder ? 'Reminder updated' : 'Reminder created'); onSaved?.(saved);
    } catch (err) {
      if (err.info?.fieldErrors) setErrors(err.info.fieldErrors);
      toast.error(err.info?.message || 'Could not save the reminder.');
    } finally { setBusy(false); }
  };

  const toggleDay = (d) => setF((s) => ({ ...s, days: s.days.includes(d) ? s.days.filter((x) => x !== d) : [...s.days, d].sort() }));

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Input label="Reminder name" placeholder="e.g. Stand up and stretch" maxLength={80} value={f.title} onChange={set('title')} error={errors.title} />
      <Select label="Type" options={TYPES} value={f.type} onChange={set('type')} />
      <Field label="Repeat"><Segmented value={f.mode} onChange={(v) => setF((s) => ({ ...s, mode: v }))} options={[{ value: 'interval', label: 'Every few minutes' }, { value: 'daily', label: 'At a set time' }]} /></Field>
      {f.mode === 'interval' ? (
        <Input label="Remind me every" type="number" inputMode="numeric" min="5" max="480" suffix="min" placeholder="e.g. 50" value={f.intervalMinutes} onChange={set('intervalMinutes')} error={errors.intervalMinutes} hint="Counted while HealthyRoutine is open in your browser." />
      ) : (
        <>
          <Input label="Time" type="time" value={f.time} onChange={set('time')} error={errors.time} />
          <Field label="Days" error={errors.days}>
            <div className="flex flex-wrap gap-1.5">
              {DAYS.map((d, i) => (
                <button type="button" key={d} onClick={() => toggleDay(i)} aria-pressed={f.days.includes(i)}
                  className={cx('h-9 min-w-11 rounded-xl border px-2.5 text-[13px] font-semibold transition', f.days.includes(i) ? 'border-brand bg-brand text-on-brand' : 'border-line text-muted hover:bg-sunken')}>{d}</button>
              ))}
            </div>
          </Field>
        </>
      )}
      <Input label="Message (optional)" maxLength={140} placeholder="A gentle nudge in your own words" value={f.message} onChange={set('message')} />
      <Toggle checked={f.enabled} onChange={(v) => setF((s) => ({ ...s, enabled: v }))} label="Enabled" />
      <div className="flex justify-end gap-2 pt-1">
        {onCancel && <Button variant="secondary" onClick={onCancel} disabled={busy}>Cancel</Button>}
        <Button type="submit" icon={Save} loading={busy}>{reminder ? 'Save reminder' : 'Add reminder'}</Button>
      </div>
    </form>
  );
}
