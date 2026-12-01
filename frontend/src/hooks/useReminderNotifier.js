import { useEffect, useRef } from 'react';
import { listReminders } from '../services/reminderService';
import { useToast } from '../context/ToastContext';
import { useData } from '../context/DataContext';

/** Fires browser notifications (when permitted) or in-app toasts for the user's saved reminders while the app is open. */
export function useReminderNotifier() {
  const toast = useToast();
  const { version } = useData();
  const reminders = useRef([]);
  const lastFired = useRef(new Map()); // id -> timestamp / minute key
  const started = useRef(Date.now());

  useEffect(() => {
    let alive = true;
    listReminders().then((r) => { if (alive) reminders.current = r; }).catch(() => {});
    return () => { alive = false; };
  }, [version]);

  useEffect(() => {
    const fire = (r) => {
      const body = r.message || r.title;
      if ('Notification' in window && Notification.permission === 'granted') {
        try { new Notification(r.title, { body, icon: '/favicon.svg', tag: `hr-${r.id}` }); return; } catch { /* fall through */ }
      }
      toast.info(`${r.title}${r.message ? ` — ${r.message}` : ''}`);
    };
    const tick = () => {
      const now = new Date();
      const minuteKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${now.getHours()}:${now.getMinutes()}`;
      for (const r of reminders.current) {
        if (!r.enabled) continue;
        if (r.mode === 'interval') {
          const last = lastFired.current.get(r.id) || started.current;
          if (now.getTime() - last >= r.intervalMinutes * 60000) { lastFired.current.set(r.id, now.getTime()); fire(r); }
        } else if (r.mode === 'daily' && r.days.includes(now.getDay())) {
          const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
          if (hhmm === r.time && lastFired.current.get(r.id) !== minuteKey) { lastFired.current.set(r.id, minuteKey); fire(r); }
        }
      }
    };
    const t = setInterval(tick, 15000);
    return () => clearInterval(t);
  }, [toast]);
}
