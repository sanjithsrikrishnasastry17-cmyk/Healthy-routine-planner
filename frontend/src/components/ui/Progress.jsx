import { useEffect, useState } from 'react';
import { clamp, cx } from '../../utils/format';

export function ProgressBar({ value = 0, color = 'var(--brand)', height = 'h-2.5', className, label }) {
  const [w, setW] = useState(0);
  useEffect(() => { const t = requestAnimationFrame(() => setW(clamp(value, 0, 100))); return () => cancelAnimationFrame(t); }, [value]);
  return (
    <div className={cx('w-full overflow-hidden rounded-full bg-sunken', height, className)} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)} aria-label={label}>
      <div className="h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${w}%`, background: color }} />
    </div>
  );
}

export function ProgressRing({ value = 0, size = 120, stroke = 10, color = 'var(--brand)', children, track = 'var(--sunken)' }) {
  const [v, setV] = useState(0);
  useEffect(() => { const t = requestAnimationFrame(() => setV(clamp(value, 0, 100))); return () => cancelAnimationFrame(t); }, [value]);
  const r = (size - stroke) / 2; const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c - (v / 100) * c} style={{ transition: 'stroke-dashoffset .9s cubic-bezier(.2,.7,.2,1)' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}
