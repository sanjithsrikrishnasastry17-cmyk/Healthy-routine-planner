import { useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import Modal from './ui/Modal';
import LogForm from './forms/LogForm';
import { CATEGORIES, CATEGORY_LIST } from '../utils/constants';
import { cx } from '../utils/format';

export default function QuickAddModal({ open, onClose, initialCategory = null, defaultDate }) {
  const [category, setCategory] = useState(initialCategory);
  const close = () => { onClose(); setTimeout(() => setCategory(initialCategory), 200); };
  return (
    <Modal open={open} onClose={close} title={category ? `Log ${CATEGORIES[category].label.toLowerCase()}` : 'Quick add'} subtitle={category ? null : 'What would you like to record?'}>
      {!category ? (
        <div className="grid grid-cols-2 gap-3">
          {CATEGORY_LIST.map((c) => {
            const m = CATEGORIES[c]; const Icon = m.icon;
            return (
              <button key={c} onClick={() => setCategory(c)} className="group flex flex-col items-start gap-3 rounded-2xl border border-line p-4 text-left transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-card">
                <span className={cx('grid h-11 w-11 place-items-center rounded-xl transition group-hover:scale-110', m.soft, m.text)}><Icon className="h-5 w-5" /></span>
                <span className="font-display text-base font-semibold">{m.label}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <>
          {!initialCategory && <button onClick={() => setCategory(null)} className="mb-4 inline-flex items-center gap-1 text-[13px] font-semibold text-muted transition hover:text-ink"><ChevronLeft className="h-4 w-4" />All categories</button>}
          <LogForm category={category} defaultDate={defaultDate} onCancel={close} onSaved={close} />
        </>
      )}
    </Modal>
  );
}
