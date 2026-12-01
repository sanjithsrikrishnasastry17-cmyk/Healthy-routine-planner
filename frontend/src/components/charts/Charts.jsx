import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CATEGORIES, CATEGORY_LIST } from '../../utils/constants';
import { fmtShort, fmtWeekday, fmtMonthShort } from '../../utils/dates';
import { fmtValue } from '../../utils/format';

function Tip({ active, payload, label, render }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2 text-xs shadow-pop">
      <p className="mb-1 font-semibold text-ink">{label}</p>
      {render(payload)}
    </div>
  );
}

const axisProps = { tickLine: false, axisLine: false, tick: { fontSize: 12 } };

const dayLabel = (d, many) => (many ? String(Number(d.date.slice(8))) : fmtWeekday(d.date));

/** Daily actual values for one category, with the user's own target drawn as a line. */
export function TrendChart({ days, category, height = 260 }) {
  const meta = CATEGORIES[category];
  const many = days.length > 10;
  const data = days.map((d) => ({ date: d.date, label: dayLabel(d, many), full: fmtShort(d.date), value: d.future ? null : d.values[category], target: d.categories[category].target }));
  const hasTarget = data.some((d) => d.target);
  return (
    <div style={{ height }} role="img" aria-label={`${meta.label} per day against your target`}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} strokeDasharray="3 4" />
          <XAxis dataKey="label" {...axisProps} interval={many ? 'preserveStartEnd' : 0} />
          <YAxis {...axisProps} width={42} allowDecimals={false} />
          <Tooltip cursor={{ fill: 'color-mix(in oklab, var(--ink) 5%, transparent)' }} content={({ active, payload }) => (
            <Tip active={active} payload={payload} label={payload?.[0]?.payload.full} render={(p) => (
              <div className="space-y-0.5 text-muted">
                <p><span className="font-semibold" style={{ color: meta.color }}>{fmtValue(category, p[0].payload.value ?? 0)}</span> logged</p>
                {p[0].payload.target ? <p>Your target: {fmtValue(category, p[0].payload.target)}</p> : <p>No target set</p>}
              </div>
            )} />
          )} />
          <Bar dataKey="value" fill={meta.color} radius={[8, 8, 3, 3]} maxBarSize={many ? 18 : 40} isAnimationActive animationDuration={700} />
          {hasTarget && <Line dataKey="target" type="stepAfter" stroke="var(--ink)" strokeDasharray="5 4" strokeWidth={1.5} dot={false} connectNulls isAnimationActive={false} />}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Overall daily completion percentage for a run of days. */
export function CompletionChart({ days, threshold = 100, height = 240 }) {
  const many = days.length > 10;
  const data = days.map((d) => ({ date: d.date, label: dayLabel(d, many), full: fmtShort(d.date), completion: d.completion, complete: d.complete }));
  return (
    <div style={{ height }} role="img" aria-label="Daily completion percentage">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} strokeDasharray="3 4" />
          <XAxis dataKey="label" {...axisProps} interval={many ? 'preserveStartEnd' : 0} />
          <YAxis {...axisProps} domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} width={42} tickFormatter={(v) => `${v}%`} />
          <Tooltip cursor={{ fill: 'color-mix(in oklab, var(--ink) 5%, transparent)' }} content={({ active, payload }) => (
            <Tip active={active} payload={payload} label={payload?.[0]?.payload.full} render={(p) => (
              <p className="text-muted">{p[0].payload.completion === null ? 'No goals active / no data' : <><span className="font-semibold text-brand">{p[0].payload.completion}%</span> of your goals</>}</p>
            )} />
          )} />
          <ReferenceLine y={threshold} stroke="var(--brand)" strokeDasharray="4 4" strokeOpacity={0.5} />
          <Bar dataKey="completion" radius={[8, 8, 3, 3]} maxBarSize={many ? 18 : 40} animationDuration={700}>
            {data.map((d) => <Cell key={d.date} fill={d.complete ? 'var(--brand)' : 'var(--teal)'} fillOpacity={d.complete ? 1 : 0.55} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Per-category percent-of-target over weeks or months. */
export function HistoryChart({ history, xKey = 'weekStart', height = 280, showOverall = true }) {
  const data = history.map((h) => ({
    x: xKey === 'month' ? fmtMonthShort(h.month) : fmtShort(h.weekStart),
    overall: h.avgCompletion, ...h.byCategory,
  }));
  return (
    <div style={{ height }} role="img" aria-label="Progress against targets over time">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} strokeDasharray="3 4" />
          <XAxis dataKey="x" {...axisProps} />
          <YAxis {...axisProps} domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} width={42} tickFormatter={(v) => `${v}%`} />
          <Tooltip content={({ active, payload, label }) => (
            <Tip active={active} payload={payload} label={label} render={(p) => (
              <div className="space-y-0.5">{p.map((i) => <p key={i.dataKey} className="text-muted"><span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: i.stroke }} />{i.name}: <span className="font-semibold text-ink">{i.value === null || i.value === undefined ? '—' : `${i.value}%`}</span></p>)}</div>
            )} />
          )} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
          {showOverall && <Line name="Overall" dataKey="overall" stroke="var(--ink)" strokeWidth={2.5} dot={{ r: 3 }} connectNulls />}
          {CATEGORY_LIST.map((c) => <Line key={c} name={CATEGORIES[c].label} dataKey={c} stroke={CATEGORIES[c].color} strokeWidth={1.75} dot={false} connectNulls strokeOpacity={0.9} />)}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Horizontal comparison of current vs previous period average progress by category. */
export function CompareChart({ current, previous, height = 240 }) {
  const data = CATEGORY_LIST.map((c) => ({ name: CATEGORIES[c].label, current: current[c].avgPct, previous: previous[c].avgPct, color: CATEGORIES[c].color }));
  return (
    <div style={{ height }} role="img" aria-label="Current versus previous period progress by category">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={4}>
          <CartesianGrid vertical={false} strokeDasharray="3 4" />
          <XAxis dataKey="name" {...axisProps} />
          <YAxis {...axisProps} domain={[0, 100]} ticks={[0, 50, 100]} width={42} tickFormatter={(v) => `${v}%`} />
          <Tooltip cursor={{ fill: 'color-mix(in oklab, var(--ink) 5%, transparent)' }} content={({ active, payload, label }) => (
            <Tip active={active} payload={payload} label={label} render={(p) => (
              <div className="space-y-0.5 text-muted"><p>This period: <span className="font-semibold text-ink">{p[0].payload.current ?? '—'}{p[0].payload.current !== null && '%'}</span></p><p>Previous: <span className="font-semibold text-ink">{p[0].payload.previous ?? '—'}{p[0].payload.previous !== null && '%'}</span></p></div>
            )} />
          )} />
          <Bar name="Previous" dataKey="previous" fill="var(--muted)" fillOpacity={0.35} radius={[6, 6, 2, 2]} maxBarSize={26} />
          <Bar name="This period" dataKey="current" radius={[6, 6, 2, 2]} maxBarSize={26}>
            {data.map((d) => <Cell key={d.name} fill={d.color} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
