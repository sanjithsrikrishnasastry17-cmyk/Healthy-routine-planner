import { useState } from 'react';
import { Bell, BellOff, BellRing } from 'lucide-react';
import Button from './ui/Button';
import { useToast } from '../context/ToastContext';

/** Asks for browser-notification permission (only on click) and can send a test notification. */
export default function NotificationButton() {
  const toast = useToast();
  const supported = typeof window !== 'undefined' && 'Notification' in window;
  const [perm, setPerm] = useState(supported ? Notification.permission : 'unsupported');

  if (!supported) return <p className="text-[13px] text-muted">Your browser doesn't support notifications — reminders will appear inside the app instead.</p>;

  const ask = async () => {
    const p = await Notification.requestPermission();
    setPerm(p);
    if (p === 'granted') toast.success('Browser notifications enabled.');
    else if (p === 'denied') toast.error('Notifications are blocked. You can allow them in your browser’s site settings.');
  };
  const test = () => {
    try { new Notification('HealthyRoutine reminder', { body: 'This is how your reminders will look.', icon: '/favicon.svg' }); }
    catch { toast.info('This is how your reminders will look.'); }
  };

  if (perm === 'granted') return <div className="flex flex-wrap items-center gap-3"><span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand"><BellRing className="h-4 w-4" />Browser notifications are on</span><Button size="sm" variant="secondary" onClick={test}>Send test</Button></div>;
  if (perm === 'denied') return <p className="inline-flex items-center gap-2 text-[13px] text-muted"><BellOff className="h-4 w-4" />Notifications are blocked in this browser. Reminders will show inside the app instead.</p>;
  return <Button size="sm" variant="soft" icon={Bell} onClick={ask}>Enable browser notifications</Button>;
}
