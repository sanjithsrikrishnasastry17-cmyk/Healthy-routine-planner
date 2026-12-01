import { Loader2 } from 'lucide-react';
import { cx } from '../../utils/format';

const VARIANTS = {
  primary: 'bg-brand text-on-brand hover:bg-brand-strong shadow-sm shadow-brand/20',
  secondary: 'bg-surface text-ink border border-line hover:bg-sunken',
  soft: 'bg-brand-soft text-brand hover:brightness-95',
  ghost: 'text-muted hover:bg-sunken hover:text-ink',
  danger: 'bg-danger text-white hover:brightness-110',
  dangerSoft: 'bg-danger-soft text-danger hover:brightness-95',
};
const SIZES = { sm: 'h-8 px-3 text-[13px] gap-1.5', md: 'h-10 px-4 text-sm gap-2', lg: 'h-12 px-6 text-[15px] gap-2' };

export default function Button({ variant = 'primary', size = 'md', loading = false, icon: Icon, className, children, disabled, type = 'button', ...rest }) {
  return (
    <button type={type} disabled={disabled || loading} {...rest}
      className={cx('inline-flex shrink-0 select-none items-center justify-center rounded-xl font-semibold transition-all duration-200 active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100', VARIANTS[variant], SIZES[size], className)}>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : Icon ? <Icon className="h-4 w-4" /> : null}
      {children}
    </button>
  );
}

export function IconButton({ icon: Icon, label, className, variant = 'ghost', ...rest }) {
  return (
    <button type="button" aria-label={label} title={label} {...rest}
      className={cx('inline-flex h-9 w-9 items-center justify-center rounded-xl transition-all duration-200 active:scale-95', VARIANTS[variant], className)}>
      <Icon className="h-[18px] w-[18px]" />
    </button>
  );
}
