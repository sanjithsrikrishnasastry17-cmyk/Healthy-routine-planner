import { Link } from 'react-router-dom';
import { Droplet } from 'lucide-react';
import { cx } from '../../utils/format';

export function Segmented({ options, value, onChange, className, size = 'md' }) {
  return (
    <div role="tablist" className={cx('inline-flex rounded-xl bg-sunken p-1', className)}>
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}
          className={cx('rounded-lg font-semibold transition-all duration-200', size === 'sm' ? 'px-3 py-1 text-xs' : 'px-3.5 py-1.5 text-[13px]', value === o.value ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Badge({ children, tone = 'brand', className }) {
  const tones = { brand: 'bg-brand-soft text-brand', muted: 'bg-sunken text-muted', danger: 'bg-danger-soft text-danger', warn: 'bg-break/15 text-warn' };
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold', tones[tone], className)}>{children}</span>;
}

export function PageHeader({ title, subtitle, actions, eyebrow }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 animate-fade-up">
      <div>
        {eyebrow && <p className="mb-1 text-[13px] font-semibold uppercase tracking-wider text-brand">{eyebrow}</p>}
        <h1 className="font-display text-3xl font-semibold sm:text-[2rem]">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatTile({ label, value, sub, icon: Icon, tone }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
      <div className="flex items-center justify-between text-muted">
        <span className="text-xs font-semibold uppercase tracking-wide">{label}</span>
        {Icon && <Icon className={cx('h-4 w-4', tone)} />}
      </div>
      <p className="tabular mt-2 font-display text-2xl font-semibold">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}
    </div>
  );
}

export function Logo({ to = '/', className, light }) {
  return (
    <Link to={to} className={cx('inline-flex items-center gap-2.5 font-display text-lg font-semibold tracking-tight', className)}>
      <span className={cx('grid h-9 w-9 place-items-center rounded-xl', light ? 'bg-white/15 text-white' : 'bg-brand text-on-brand')}><Droplet className="h-[18px] w-[18px]" fill="currentColor" /></span>
      <span>HealthyRoutine</span>
    </Link>
  );
}

export function Delta({ value, suffix = ' pts' }) {
  if (value === null || value === undefined) return <span className="text-xs text-muted">no earlier data</span>;
  if (value === 0) return <span className="text-xs font-medium text-muted">no change</span>;
  const up = value > 0;
  return <span className={cx('text-xs font-semibold', up ? 'text-brand' : 'text-warn')}>{up ? '▲' : '▼'} {Math.abs(Math.round(value))}{suffix}</span>;
}
