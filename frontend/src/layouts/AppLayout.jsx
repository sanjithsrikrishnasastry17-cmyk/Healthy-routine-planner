import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Moon, Droplets, Footprints, Coffee, Target, BarChart3, CalendarDays, Settings, Sun, Menu, X, Plus, LogOut } from 'lucide-react';
import { Logo } from '../components/ui/Misc';
import { IconButton } from '../components/ui/Button';
import QuickAddModal from '../components/QuickAddModal';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { useReminderNotifier } from '../hooks/useReminderNotifier';
import { cx } from '../utils/format';
import { DISCLAIMER } from '../utils/constants';

const NAV = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/sleep', label: 'Sleep', icon: Moon },
  { to: '/app/hydration', label: 'Hydration', icon: Droplets },
  { to: '/app/movement', label: 'Movement', icon: Footprints },
  { to: '/app/breaks', label: 'Breaks', icon: Coffee },
  { to: '/app/goals', label: 'Goals', icon: Target },
  { to: '/app/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/app/history', label: 'History', icon: CalendarDays },
  { to: '/app/settings', label: 'Settings', icon: Settings },
];
const MOBILE_TABS = [NAV[0], NAV[5], NAV[6], NAV[7]];

function NavItem({ item, onClick }) {
  return (
    <NavLink to={item.to} end={item.end} onClick={onClick}
      className={({ isActive }) => cx('group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-200', isActive ? 'bg-brand-soft text-brand' : 'text-muted hover:bg-sunken hover:text-ink')}>
      <item.icon className="h-[18px] w-[18px] transition-transform group-hover:scale-110" />
      {item.label}
    </NavLink>
  );
}

function UserChip({ onLogout }) {
  const { user } = useAuth();
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-sunken p-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand font-display text-sm font-semibold text-on-brand">{user.name.trim()[0]?.toUpperCase()}</span>
      <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{user.name}</p><p className="truncate text-xs text-muted">{user.email}</p></div>
      <IconButton icon={LogOut} label="Sign out" onClick={onLogout} />
    </div>
  );
}

export default function AppLayout() {
  const [drawer, setDrawer] = useState(false);
  const [quick, setQuick] = useState(false);
  const { logout } = useAuth();
  const { theme, toggle } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  useReminderNotifier();

  useEffect(() => { setDrawer(false); window.scrollTo({ top: 0 }); }, [location.pathname]);

  const signOut = async () => {
    try { await logout(); toast.success('You have been signed out.'); navigate('/', { replace: true }); }
    catch { navigate('/', { replace: true }); }
  };

  return (
    <div className="min-h-screen bg-bg bg-grain">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-surface/80 p-4 backdrop-blur lg:flex">
        <div className="px-2 pb-6 pt-2"><Logo to="/app" /></div>
        <nav className="flex-1 space-y-1 overflow-y-auto" aria-label="Main">{NAV.map((n) => <NavItem key={n.to} item={n} />)}</nav>
        <UserChip onLogout={signOut} />
      </aside>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px] animate-fade-in" onClick={() => setDrawer(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-surface p-4 shadow-pop" style={{ animation: 'slide-in-left .28s cubic-bezier(.2,.8,.3,1) both' }}>
            <div className="mb-4 flex items-center justify-between px-1"><Logo to="/app" /><IconButton icon={X} label="Close menu" onClick={() => setDrawer(false)} /></div>
            <nav className="flex-1 space-y-1 overflow-y-auto" aria-label="Mobile">{NAV.map((n) => <NavItem key={n.to} item={n} onClick={() => setDrawer(false)} />)}</nav>
            <UserChip onLogout={signOut} />
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-line bg-bg/80 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 lg:hidden">
            <IconButton icon={Menu} label="Open menu" onClick={() => setDrawer(true)} />
            <Logo to="/app" className="text-base" />
          </div>
          <p className="hidden text-sm text-muted lg:block">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
          <div className="flex items-center gap-2">
            <IconButton icon={theme === 'dark' ? Sun : Moon} label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} onClick={toggle} variant="secondary" />
            <button onClick={() => setQuick(true)} className="hidden h-10 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-on-brand shadow-sm shadow-brand/20 transition hover:bg-brand-strong active:scale-[.97] sm:inline-flex"><Plus className="h-4 w-4" />Quick add</button>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 pb-32 pt-6 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8"><Outlet /><p className="mt-12 text-center text-xs leading-relaxed text-muted">{DISCLAIMER}</p></main>
      </div>

      <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5 items-center px-2 py-1.5">
          {MOBILE_TABS.slice(0, 2).map((n) => <MobileTab key={n.to} item={n} />)}
          <button onClick={() => setQuick(true)} aria-label="Quick add" className="mx-auto -mt-6 grid h-14 w-14 place-items-center rounded-2xl bg-brand text-on-brand shadow-lg shadow-brand/30 transition active:scale-95"><Plus className="h-6 w-6" /></button>
          {MOBILE_TABS.slice(2).map((n) => <MobileTab key={n.to} item={n} />)}
        </div>
      </nav>

      <QuickAddModal open={quick} onClose={() => setQuick(false)} />
    </div>
  );
}

function MobileTab({ item }) {
  return (
    <NavLink to={item.to} end={item.end} className={({ isActive }) => cx('flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition', isActive ? 'text-brand' : 'text-muted')}>
      <item.icon className="h-5 w-5" />{item.label}
    </NavLink>
  );
}
