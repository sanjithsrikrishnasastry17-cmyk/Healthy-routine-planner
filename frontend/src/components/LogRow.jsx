import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { CATEGORIES } from '../utils/constants';
import { fmtValue, fmtTime, fmtNum, cap, cx } from '../utils/format';
import { fmtRelative } from '../utils/dates';
import { IconButton } from './ui/Button';
import Modal, { ConfirmDialog } from './ui/Modal';
import LogForm from './forms/LogForm';
import { useLogActions } from '../hooks/useLogActions';
import { useToast } from '../context/ToastContext';

export function describeLog(l) {
  switch (l.category) {
    case 'sleep': return { title: `${fmtTime(l.bedtime)} → ${fmtTime(l.wakeTime)}`, amount: fmtValue('sleep', l.value), sub: 'Sleep' };
    case 'hydration': return { title: 'Water', amount: `+${fmtValue('hydration', l.value)}`, sub: 'Hydration' };
    case 'movement': return { title: cap(l.activity || 'Movement'), amount: fmtValue('movement', l.value), sub: l.steps != null ? `${fmtNum(l.steps)} steps` : 'Movement' };
    case 'break': return { title: `${cap(l.sessionType)} ${l.sessionMinutes ?? ''} min`, amount: `${fmtValue('break', l.value)} break`, sub: 'Break' };
    default: return { title: l.category, amount: String(l.value), sub: '' };
  }
}

export function LogRow({ log, onEdit, onDelete, showDate = true, compact }) {
  const meta = CATEGORIES[log.category];
  const d = describeLog(log);
  const Icon = meta.icon;
  return (
    <li className="group flex items-center gap-3 py-3">
      <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-xl', meta.soft, meta.text)}><Icon className="h-[18px] w-[18px]" /></span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{d.title}</p>
        <p className="truncate text-xs text-muted">
          {showDate && <>{fmtRelative(log.date)} · </>}{d.sub}{log.note ? ` · ${log.note}` : ''}
        </p>
      </div>
      <p className="tabular shrink-0 text-sm font-semibold" style={{ color: meta.color }}>{d.amount}</p>
      {!compact && (onEdit || onDelete) && (
        <div className="flex shrink-0 gap-0.5 sm:opacity-0 sm:transition sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
          {onEdit && <IconButton icon={Pencil} label="Edit entry" onClick={() => onEdit(log)} />}
          {onDelete && <IconButton icon={Trash2} label="Delete entry" onClick={() => onDelete(log)} className="hover:!text-danger" />}
        </div>
      )}
    </li>
  );
}

/** A list of log rows with built-in edit modal and delete confirmation. */
export function LogList({ logs, showDate = true, onChanged }) {
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const { remove } = useLogActions();
  const toast = useToast();

  const confirmDelete = async () => {
    setBusy(true);
    try { await remove(deleting.id); setDeleting(null); onChanged?.(); }
    catch (e) { toast.error(e.info?.message || 'Could not delete the entry.'); }
    finally { setBusy(false); }
  };

  return (
    <>
      <ul className="divide-y divide-line">
        {logs.map((l) => <LogRow key={l.id} log={l} showDate={showDate} onEdit={setEditing} onDelete={setDeleting} />)}
      </ul>
      <Modal open={!!editing} onClose={() => setEditing(null)} title={`Edit ${editing ? CATEGORIES[editing.category].label.toLowerCase() : ''} entry`}>
        {editing && <LogForm category={editing.category} log={editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); onChanged?.(); }} />}
      </Modal>
      <ConfirmDialog open={!!deleting} loading={busy} title="Delete this entry?" message="This will permanently remove the entry and update your progress and analytics. This can't be undone." onConfirm={confirmDelete} onCancel={() => setDeleting(null)} />
    </>
  );
}
