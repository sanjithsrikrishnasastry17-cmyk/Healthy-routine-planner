import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, UserPlus, Check } from 'lucide-react';
import AuthLayout from './AuthLayout';
import Button from '../components/ui/Button';
import { Input } from '../components/ui/Form';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { cx } from '../utils/format';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const rules = (p) => [
  { ok: p.length >= 8, label: 'At least 8 characters' },
  { ok: /[A-Za-z]/.test(p), label: 'One letter' },
  { ok: /\d/.test(p), label: 'One number' },
];

export default function Register() {
  useDocumentTitle('Create account');
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { setF((s) => ({ ...s, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined })); setFormError(''); };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (f.name.trim().length < 2) errs.name = 'Please enter your name (at least 2 characters)';
    if (!EMAIL_RE.test(f.email.trim())) errs.email = 'Please enter a valid email address';
    if (!rules(f.password).every((r) => r.ok)) errs.password = 'Password must be 8+ characters with a letter and a number';
    if (f.confirm !== f.password) errs.confirm = 'Passwords do not match';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const u = await register({ name: f.name.trim(), email: f.email.trim(), password: f.password });
      toast.success(`Welcome, ${u.name.split(' ')[0]}! Let's set up your first goals.`);
      navigate('/app', { replace: true });
    } catch (err) {
      const info = err.info || {};
      if (info.fieldErrors && Object.keys(info.fieldErrors).length) setErrors(info.fieldErrors);
      else setFormError(info.message || 'Could not create your account.');
    } finally { setBusy(false); }
  };

  return (
    <AuthLayout title="Create your account" subtitle="Free to use. Your records stay private to you." footer={<>Already have an account? <Link to="/login" className="font-semibold text-brand hover:underline">Sign in</Link></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {formError && <div role="alert" className="rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm font-medium text-danger">{formError}</div>}
        <Input label="Full name" autoComplete="name" placeholder="Your name" value={f.name} onChange={set('name')} error={errors.name} maxLength={60} />
        <Input label="Email" type="email" autoComplete="email" placeholder="you@example.com" value={f.email} onChange={set('email')} error={errors.email} />
        <div>
          <div className="relative">
            <Input label="Password" type={show ? 'text' : 'password'} autoComplete="new-password" placeholder="Create a password" value={f.password} onChange={set('password')} error={errors.password} className="pr-11" />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-3 top-[34px] text-muted transition hover:text-ink">{show ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}</button>
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            {rules(f.password).map((r) => <li key={r.label} className={cx('flex items-center gap-1 text-xs transition', r.ok ? 'font-semibold text-brand' : 'text-muted')}><Check className={cx('h-3.5 w-3.5', !r.ok && 'opacity-30')} />{r.label}</li>)}
          </ul>
        </div>
        <Input label="Confirm password" type={show ? 'text' : 'password'} autoComplete="new-password" placeholder="Repeat your password" value={f.confirm} onChange={set('confirm')} error={errors.confirm} />
        <Button type="submit" size="lg" className="w-full" loading={busy} icon={UserPlus}>Create account</Button>
      </form>
    </AuthLayout>
  );
}
