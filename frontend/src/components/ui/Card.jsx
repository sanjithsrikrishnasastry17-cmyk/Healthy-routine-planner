import { cx } from '../../utils/format';
export default function Card({ className, children, as: Tag = 'section', padded = true, ...rest }) {
  return <Tag {...rest} className={cx('min-w-0 rounded-3xl border border-line bg-surface shadow-card', padded && 'p-5 sm:p-6', className)}>{children}</Tag>;
}
export function CardHeader({ title, subtitle, action, icon: Icon, iconClass }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-x-3 gap-y-3">
      <div className="flex min-w-0 max-w-full items-center gap-3">
        {Icon && <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-2xl', iconClass || 'bg-brand-soft text-brand')}><Icon className="h-5 w-5" /></span>}
        <div className="min-w-0">
          <h3 className="truncate font-display text-lg font-semibold leading-tight">{title}</h3>
          {subtitle && <p className="mt-0.5 text-[13px] text-muted">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}
