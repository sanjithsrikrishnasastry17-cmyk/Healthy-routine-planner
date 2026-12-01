import { useId } from 'react';
import { cx } from '../../utils/format';

const base = 'w-full rounded-xl border bg-surface px-3.5 text-sm text-ink placeholder:text-muted/70 transition focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15 disabled:opacity-60';

export function Field({ label, error, hint, children, className, htmlFor }) {
  return (
    <div className={className}>
      {label && <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] font-semibold text-ink">{label}</label>}
      {children}
      {error ? <p role="alert" className="mt-1.5 text-[13px] font-medium text-danger">{error}</p> : hint ? <p className="mt-1.5 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function Input({ label, error, hint, className, wrapperClass, suffix, ...rest }) {
  const id = useId();
  return (
    <Field label={label} error={error} hint={hint} htmlFor={id} className={wrapperClass}>
      <div className="relative">
        <input id={id} aria-invalid={!!error} {...rest} className={cx(base, 'h-11', error ? 'border-danger' : 'border-line', suffix && 'pr-14', className)} />
        {suffix && <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-medium text-muted">{suffix}</span>}
      </div>
    </Field>
  );
}

export function Select({ label, error, hint, options, className, wrapperClass, ...rest }) {
  const id = useId();
  return (
    <Field label={label} error={error} hint={hint} htmlFor={id} className={wrapperClass}>
      <select id={id} aria-invalid={!!error} {...rest} className={cx(base, 'h-11 appearance-none bg-[length:16px] bg-[right_0.75rem_center] bg-no-repeat pr-9', error ? 'border-danger' : 'border-line', className)}
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2394a99d' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Field>
  );
}

export function Textarea({ label, error, hint, className, wrapperClass, ...rest }) {
  const id = useId();
  return (
    <Field label={label} error={error} hint={hint} htmlFor={id} className={wrapperClass}>
      <textarea id={id} rows={2} aria-invalid={!!error} {...rest} className={cx(base, 'py-2.5', error ? 'border-danger' : 'border-line', className)} />
    </Field>
  );
}

export function Toggle({ checked, onChange, label, description, disabled }) {
  return (
    <label className={cx('flex items-center justify-between gap-4', disabled ? 'opacity-60' : 'cursor-pointer')}>
      <span className="min-w-0">
        <span className="block text-sm font-semibold">{label}</span>
        {description && <span className="mt-0.5 block text-[13px] text-muted">{description}</span>}
      </span>
      <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)}
        className={cx('relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200', checked ? 'bg-brand' : 'bg-line')}>
        <span className={cx('absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200', checked && 'translate-x-5')} />
      </button>
    </label>
  );
}
