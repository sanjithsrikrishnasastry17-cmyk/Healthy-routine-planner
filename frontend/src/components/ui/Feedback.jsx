import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import Button from './Button';
import { cx } from '../../utils/format';

export const Skeleton = ({ className }) => <div className={cx('skeleton', className)} aria-hidden="true" />;

export function CardSkeleton({ lines = 3, className }) {
  return (
    <div className={cx('rounded-3xl border border-line bg-surface p-6 shadow-card', className)} aria-busy="true" aria-label="Loading">
      <div className="flex items-center gap-3"><Skeleton className="h-10 w-10 rounded-2xl" /><Skeleton className="h-5 w-32" /></div>
      <div className="mt-5 space-y-3">{Array.from({ length: lines }).map((_, i) => <Skeleton key={i} className={cx('h-4', i === lines - 1 ? 'w-2/3' : 'w-full')} />)}</div>
    </div>
  );
}

export const Spinner = ({ className }) => <Loader2 className={cx('h-5 w-5 animate-spin text-brand', className)} aria-label="Loading" />;

export function EmptyState({ icon: Icon, title, message, action, className }) {
  return (
    <div className={cx('flex flex-col items-center justify-center rounded-3xl border border-dashed border-line px-6 py-10 text-center', className)}>
      {Icon && <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft text-brand"><Icon className="h-7 w-7" /></span>}
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      {message && <p className="mt-1.5 max-w-sm text-sm text-muted">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center rounded-3xl border border-danger/30 bg-danger-soft px-6 py-8 text-center" role="alert">
      <AlertCircle className="mb-3 h-8 w-8 text-danger" />
      <p className="text-sm font-medium text-danger">{message || 'Something went wrong.'}</p>
      {onRetry && <Button variant="secondary" size="sm" icon={RefreshCw} className="mt-4" onClick={onRetry}>Try again</Button>}
    </div>
  );
}
