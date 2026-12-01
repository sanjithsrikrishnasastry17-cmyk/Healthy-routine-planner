import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Download, KeyRound, LogOut, Moon, Pencil, Plus, Save, Sun, Target, Trash2, User } from 'lucide-react';
import Card, { CardHeader } from '../components/ui/Card';
import Button, { IconButton } from '../components/ui/Button';
import Modal, { ConfirmDialog } from '../components/ui/Modal';
import { Input, Select, Textarea, Toggle } from '../components/ui/Form';
import { Badge, PageHeader, Segmented } from '../components/ui/Misc';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/Feedback';
import ReminderForm from '../components/forms/ReminderForm';
import NotificationButton from '../components/NotificationButton';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { useData } from '../context/DataContext';
import { useApi } from '../hooks/useApi';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { listReminders, updateReminder, deleteReminder } from '../services/reminderService';
import { changePassword } from '../services/authService';
import { downloadCsv } from '../services/exportService';
import { DISCLAIMER } from '../utils/constants';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function ProfileCard() {
  const { user, saveProfile } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ name: user.name, email: user.email, bio: user.bio || '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { setF((s) => ({ ...s, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined })); };
  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (f.name.trim().length < 2) errs.name = 'Name must be at least 2 characters';
    if (!EMAIL_RE.test(f.email.trim())) errs.email = 'Please enter a valid email address';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try { await saveProfile({ name: f.name.trim(), email: f.email.trim(), bio: f.bio.trim() }); toast.success('Profile updated'); }
    catch (err) { if (err.info?.fieldErrors) setErrors(err.info.fieldErrors); toast.error(err.info?.message || 'Could not update your profile.'); }
    finally { setBusy(false); }
  };
  return (
    <Card>
      <CardHeader icon={User} title="Profile" subtitle="How you appear in the app" />
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Full name" value={f.name} onChange={set('name')} error={errors.name} maxLength={60} />
          <Input label="Email" type="email" value={f.email} onChange={set('email')} error={errors.email} />
        </div>
        <Textarea label="About you (optional)" maxLength={200} value={f.bio} onChange={set('bio')} error={errors.bio} placeholder="A line about what you're working toward" />
        <div className="flex justify-end"><Button type="submit" icon={Save} loading={busy}>Save profile</Button></div>
      </form>
    </Card>
  );
}

function AppearanceCard() {
  const { theme, setTheme } = useTheme();
  return (
    <Card>
      <CardHeader icon={theme === 'dark' ? Moon : Sun} title="Appearance" subtitle="Choose the theme that's easiest on your eyes" />
      <Segmented value={theme} onChange={setTheme} options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />
    </Card>
  );
}

const DEFAULT_FIELDS = [
  { key: 'sleepHours', label: 'Sleep', suffix: 'hours', step: '0.25', max: 24 },
  { key: 'hydrationMl', label: 'Hydration', suffix: 'ml', step: '50', max: 20000 },
  { key: 'movementMinutes', label: 'Movement', suffix: 'min', step: '5', max: 1440 },
  { key: 'breakMinutes', label: 'Breaks', suffix: 'min', step: '5', max: 1440 },
];

function PersonalDefaultsCard() {
  const { user, saveProfile } = useAuth();
  const toast = useToast();
  const [f, setF] = useState(() => Object.fromEntries(DEFAULT_FIELDS.map((d) => [d.key, user.defaults?.[d.key] != null ? String(user.defaults[d.key]) : ''])));
  const [amounts, setAmounts] = useState((user.preferences?.quickAddAmounts || [150, 250, 500]).join(', '));
  const [threshold, setThreshold] = useState(String(user.preferences?.streakThreshold || 100));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const errs = {}; const defaults = {};
    DEFAULT_FIELDS.forEach((d) => {
      if (f[d.key] === '') { defaults[d.key] = null; return; }
      const n = Number(f[d.key]);
      if (Number.isNaN(n) || n <= 0) errs[d.key] = 'Enter a number greater than 0, or leave empty';
      else if (n > d.max) errs[d.key] = `Cannot exceed ${d.max}`;
      else defaults[d.key] = n;
    });
    const parsed = amounts.split(',').map((s) => s.trim()).filter(Boolean).map(Number);
    if (!parsed.length || parsed.length > 5 || parsed.some((n) => !Number.isInteger(n) || n < 1 || n > 5000)) errs.amounts = 'Enter 1–5 whole numbers between 1 and 5000, separated by commas';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try { await saveProfile({ defaults, preferences: { quickAddAmounts: parsed, streakThreshold: Number(threshold) } }); toast.success('Preferences saved'); }
    catch (err) { toast.error(err.info?.message || 'Could not save your preferences.'); } finally { setBusy(false); }
  };

  return (
    <Card>
      <CardHeader icon={Target} title="Default personal goals" subtitle="Optional starting points you can turn into goals later. Leave blank if you'd rather not set any." />
      <form onSubmit={submit} className="space-y-5" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          {DEFAULT_FIELDS.map((d) => <Input key={d.key} label={`${d.label} per day`} type="number" inputMode="decimal" min="0" step={d.step} suffix={d.suffix} placeholder="Your choice" value={f[d.key]} onChange={(e) => { setF((s) => ({ ...s, [d.key]: e.target.value })); setErrors((x) => ({ ...x, [d.key]: undefined })); }} error={errors[d.key]} />)}
        </div>
        <Input label="Quick-add water amounts (ml)" value={amounts} onChange={(e) => { setAmounts(e.target.value); setErrors((x) => ({ ...x, amounts: undefined })); }} error={errors.amounts} hint="Up to 5 buttons, e.g. 150, 250, 500" />
        <Select label="A day counts toward my streak when completion reaches" value={threshold} onChange={(e) => setThreshold(e.target.value)} options={[{ value: '100', label: '100% of my goals' }, { value: '75', label: '75% of my goals' }, { value: '50', label: '50% of my goals' }]} hint="Applies to streaks and consistency percentages." />
        <div className="flex justify-end"><Button type="submit" icon={Save} loading={busy}>Save preferences</Button></div>
      </form>
    </Card>
  );
}

function RemindersCard() {
  const rem = useApi(() => listReminders(), []);
  const { bump } = useData();
  const toast = useToast();
  const [modal, setModal] = useState({ open: false, reminder: null });
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);

  const toggle = async (r) => {
    try { await updateReminder(r.id, { title: r.title, type: r.type, mode: r.mode, intervalMinutes: r.intervalMinutes, time: r.time, days: r.days, message: r.message, enabled: !r.enabled }); bump(); }
    catch (e) { toast.error(e.info?.message || 'Could not update the reminder.'); }
  };
  const confirmDel = async () => {
    setBusy(true);
    try { await deleteReminder(del.id); bump(); toast.success('Reminder deleted'); setDel(null); }
    catch (e) { toast.error(e.info?.message || 'Could not delete the reminder.'); } finally { setBusy(false); }
  };
  const close = () => setModal({ open: false, reminder: null });

  return (
    <Card>
      <CardHeader icon={Bell} title="Reminders" subtitle="Gentle nudges while HealthyRoutine is open in your browser" action={<Button size="sm" icon={Plus} onClick={() => setModal({ open: true, reminder: null })}>Add</Button>} />
      <div className="mb-4 rounded-2xl bg-sunken p-4"><NotificationButton /></div>
      {rem.error ? <ErrorState message={rem.error} onRetry={rem.reload} /> : rem.loading && !rem.data ? <Skeleton className="h-20" /> : rem.data.length === 0 ? (
        <EmptyState icon={Bell} title="No reminders yet" message="Add a break, hydration or wind-down reminder in your own words." className="py-8" />
      ) : (
        <ul className="divide-y divide-line">
          {rem.data.map((r) => (
            <li key={r.id} className="flex items-center gap-3 py-3.5">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 truncate text-sm font-semibold">{r.title}<Badge tone="muted">{r.type}</Badge></p>
                <p className="text-xs text-muted">{r.mode === 'interval' ? `Every ${r.intervalMinutes} minutes` : `${r.time} · ${r.days.length === 7 ? 'every day' : r.days.map((d) => DAY_NAMES[d]).join(', ')}`}</p>
              </div>
              <Toggle checked={r.enabled} onChange={() => toggle(r)} label="" />
              <IconButton icon={Pencil} label="Edit reminder" onClick={() => setModal({ open: true, reminder: r })} />
              <IconButton icon={Trash2} label="Delete reminder" onClick={() => setDel(r)} className="hover:!text-danger" />
            </li>
          ))}
        </ul>
      )}
      <Modal open={modal.open} onClose={close} title={modal.reminder ? 'Edit reminder' : 'New reminder'}><ReminderForm key={modal.reminder?.id || 'new'} reminder={modal.reminder} onCancel={close} onSaved={close} /></Modal>
      <ConfirmDialog open={!!del} loading={busy} title="Delete reminder?" message={`"${del?.title}" will be removed.`} onConfirm={confirmDel} onCancel={() => setDel(null)} />
    </Card>
  );
}

function PasswordCard() {
  const toast = useToast();
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { setF((s) => ({ ...s, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined })); };
  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!f.currentPassword) errs.currentPassword = 'Enter your current password';
    if (f.newPassword.length < 8 || !/[A-Za-z]/.test(f.newPassword) || !/\d/.test(f.newPassword)) errs.newPassword = 'Use 8+ characters with at least one letter and one number';
    if (f.confirm !== f.newPassword) errs.confirm = 'Passwords do not match';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try { await changePassword({ currentPassword: f.currentPassword, newPassword: f.newPassword }); toast.success('Password changed'); setF({ currentPassword: '', newPassword: '', confirm: '' }); }
    catch (err) { if (err.info?.fieldErrors) setErrors(err.info.fieldErrors); toast.error(err.info?.message || 'Could not change your password.'); } finally { setBusy(false); }
  };
  return (
    <Card>
      <CardHeader icon={KeyRound} title="Password" subtitle="Use something unique you don't use elsewhere" />
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input label="Current password" type="password" autoComplete="current-password" value={f.currentPassword} onChange={set('currentPassword')} error={errors.currentPassword} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="New password" type="password" autoComplete="new-password" value={f.newPassword} onChange={set('newPassword')} error={errors.newPassword} />
          <Input label="Confirm new password" type="password" autoComplete="new-password" value={f.confirm} onChange={set('confirm')} error={errors.confirm} />
        </div>
        <div className="flex justify-end"><Button type="submit" variant="secondary" icon={KeyRound} loading={busy}>Change password</Button></div>
      </form>
    </Card>
  );
}

function DataCard() {
  const toast = useToast();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const exportAll = async () => {
    setBusy(true);
    try { await downloadCsv(); toast.success('Your records were exported to CSV'); } catch (e) { toast.error(e.info?.message || 'Export failed.'); } finally { setBusy(false); }
  };
  const signOut = async () => { await logout(); toast.success('You have been signed out.'); navigate('/', { replace: true }); };
  return (
    <Card>
      <CardHeader icon={Download} title="Your data & account" subtitle="Everything you've logged belongs to you" />
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" icon={Download} loading={busy} onClick={exportAll}>Export all records (CSV)</Button>
        <Button variant="dangerSoft" icon={LogOut} onClick={signOut}>Sign out</Button>
      </div>
      <p className="mt-5 text-xs leading-relaxed text-muted">{DISCLAIMER}</p>
    </Card>
  );
}

export default function SettingsPage() {
  useDocumentTitle('Profile & settings');
  return (
    <div>
      <PageHeader eyebrow="Settings" title="Profile & settings" subtitle="Update your details, choose how the app looks and set up reminders." />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <div className="space-y-6"><ProfileCard /><PersonalDefaultsCard /><PasswordCard /></div>
        <div className="space-y-6"><AppearanceCard /><RemindersCard /><DataCard /></div>
      </div>
    </div>
  );
}
