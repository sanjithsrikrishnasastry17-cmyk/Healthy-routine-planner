import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, BellRing, CalendarDays, Coffee, Droplets, Flame, Footprints, Menu, Moon, ShieldCheck, SlidersHorizontal, Sparkles, Target, X, LineChart, Lock, Download } from 'lucide-react';
import { Logo } from '../components/ui/Misc';
import { IconButton } from '../components/ui/Button';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { DISCLAIMER } from '../utils/constants';
import { cx } from '../utils/format';
import { Sun } from 'lucide-react';

const LINKS = [['Features', '#features'], ['How it works', '#how'], ['Benefits', '#benefits']];

const FEATURES = [
  { icon: Moon, title: 'Sleep, on your schedule', text: 'Log bedtime and wake-up time, see the duration calculated for you, and compare each night with the sleep target you chose.', c: 'text-sleep bg-sleep/12' },
  { icon: Droplets, title: 'Hydration, effortlessly', text: 'One-tap quick-add buttons or a custom amount. A live progress bar shows how you are tracking against your own daily goal.', c: 'text-hydration bg-hydration/12' },
  { icon: Footprints, title: 'Movement of every kind', text: 'Walking, running, stretching, cycling and more — with optional manually entered steps and personal movement targets.', c: 'text-movement bg-movement/12' },
  { icon: Coffee, title: 'Breaks that actually happen', text: 'Record work and study sessions, log break lengths, and set a configurable reminder so pauses do not slip by.', c: 'text-break bg-break/12' },
  { icon: Target, title: 'Goals you define', text: 'Create custom daily and weekly targets in any category. Nothing is prescribed — every number is yours.', c: 'text-brand bg-brand-soft' },
  { icon: BarChart3, title: 'Trends, not judgements', text: 'Daily, weekly and monthly charts, streaks and consistency percentages — built from your real records only.', c: 'text-blue bg-blue/12' },
];

const STEPS = [
  { n: '01', title: 'Choose your goals', text: 'Pick the categories that matter and set your own daily or weekly targets.' },
  { n: '02', title: 'Log as you go', text: 'Add entries in seconds from the dashboard, with quick-add actions on every screen.' },
  { n: '03', title: 'See your consistency', text: 'Watch daily scores, streaks and trends update instantly as your records grow.' },
];

const BENEFITS = [
  { icon: SlidersHorizontal, title: 'Flexible by design', text: 'Your routine is not everyone’s. Targets, reminders and thresholds are all configurable.' },
  { icon: ShieldCheck, title: 'No medical claims', text: 'We measure consistency against goals you picked — we never diagnose, prescribe or judge.' },
  { icon: Lock, title: 'Private to you', text: 'Records are stored per account and are never visible to other users.' },
  { icon: Download, title: 'Your data, portable', text: 'Export all of your records to CSV whenever you like.' },
];

export default function Landing() {
  useDocumentTitle('');
  const [open, setOpen] = useState(false);
  const { theme, toggle } = useTheme();
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-bg">
      <header className="sticky top-0 z-40 border-b border-line/70 bg-bg/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Logo />
          <nav className="hidden items-center gap-8 md:flex" aria-label="Site">
            {LINKS.map(([l, h]) => <a key={h} href={h} className="text-sm font-semibold text-muted transition hover:text-ink">{l}</a>)}
          </nav>
          <div className="flex items-center gap-2">
            <IconButton icon={theme === 'dark' ? Sun : Moon} label="Toggle theme" onClick={toggle} />
            {user ? (
              <Link to="/app" className="hidden h-10 items-center rounded-xl bg-brand px-4 text-sm font-semibold text-on-brand transition hover:bg-brand-strong sm:inline-flex">Open dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="hidden h-10 items-center rounded-xl px-4 text-sm font-semibold text-ink transition hover:bg-sunken sm:inline-flex">Sign in</Link>
                <Link to="/register" className="hidden h-10 items-center rounded-xl bg-brand px-4 text-sm font-semibold text-on-brand transition hover:bg-brand-strong sm:inline-flex">Get started</Link>
              </>
            )}
            <IconButton icon={open ? X : Menu} label="Toggle menu" onClick={() => setOpen((o) => !o)} className="md:hidden" />
          </div>
        </div>
        {open && (
          <div className="border-t border-line bg-bg px-5 pb-5 pt-3 md:hidden animate-fade-in">
            {LINKS.map(([l, h]) => <a key={h} href={h} onClick={() => setOpen(false)} className="block rounded-xl px-3 py-3 text-sm font-semibold hover:bg-sunken">{l}</a>)}
            <div className="mt-3 grid grid-cols-2 gap-2">
              {user ? <Link to="/app" className="col-span-2 grid h-11 place-items-center rounded-xl bg-brand text-sm font-semibold text-on-brand">Open dashboard</Link> : (
                <><Link to="/login" className="grid h-11 place-items-center rounded-xl border border-line text-sm font-semibold">Sign in</Link>
                  <Link to="/register" className="grid h-11 place-items-center rounded-xl bg-brand text-sm font-semibold text-on-brand">Get started</Link></>
              )}
            </div>
          </div>
        )}
      </header>

      <section className="relative overflow-hidden bg-grain">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-20 pt-14 md:pt-20 lg:grid-cols-[1.1fr_1fr] lg:pb-28">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-brand shadow-card"><Sparkles className="h-3.5 w-3.5" />Daily routine consistency planner</span>
            <h1 className="mt-6 font-display text-[2.6rem] font-semibold leading-[1.05] sm:text-6xl">Build a routine that <em className="font-medium italic text-brand">holds together</em> — on your terms.</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">Coordinate sleep, hydration, breaks and movement in one calm dashboard. Set your own targets, log in seconds, and see how your consistency trends over time.</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to={user ? '/app' : '/register'} className="inline-flex h-12 items-center gap-2 rounded-xl bg-brand px-6 text-[15px] font-semibold text-on-brand shadow-lg shadow-brand/25 transition hover:-translate-y-0.5 hover:bg-brand-strong active:scale-[.97]">{user ? 'Open dashboard' : 'Start free'}<ArrowRight className="h-4 w-4" /></Link>
              <a href="#how" className="inline-flex h-12 items-center rounded-xl border border-line bg-surface px-6 text-[15px] font-semibold transition hover:bg-sunken">See how it works</a>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[13px] font-medium text-muted">
              {['Your own targets', 'No medical claims', 'Export anytime'].map((t) => <li key={t} className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-brand" />{t}</li>)}
            </ul>
          </div>

          <div className="relative animate-fade-up [animation-delay:.15s]" aria-hidden="true">
            <div className="absolute -inset-6 rounded-[3rem] bg-gradient-to-br from-brand/15 via-teal/10 to-blue/15 blur-2xl" />
            <div className="relative rounded-[2rem] border border-line bg-surface p-6 shadow-pop">
              <div className="flex items-center justify-between">
                <div><p className="text-xs font-semibold uppercase tracking-wider text-muted">Today</p><p className="font-display text-xl font-semibold">Your daily score</p></div>
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand"><Flame className="h-3.5 w-3.5" />Streak</span>
              </div>
              <div className="mt-5 flex items-center gap-6">
                <svg width="124" height="124" viewBox="0 0 124 124" className="-rotate-90 shrink-0">
                  <circle cx="62" cy="62" r="52" fill="none" stroke="var(--sunken)" strokeWidth="12" />
                  <circle cx="62" cy="62" r="52" fill="none" stroke="var(--brand)" strokeWidth="12" strokeLinecap="round" strokeDasharray="327" strokeDashoffset="90" />
                </svg>
                <div className="flex-1 space-y-3">
                  {[['Sleep', Moon, 'var(--c-sleep)', '92%'], ['Hydration', Droplets, 'var(--c-hydration)', '64%'], ['Movement', Footprints, 'var(--c-movement)', '48%'], ['Breaks', Coffee, 'var(--c-break)', '80%']].map(([l, I, c, w]) => (
                    <div key={l}><div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-muted"><I className="h-3.5 w-3.5" style={{ color: c }} />{l}</div><div className="h-2 rounded-full bg-sunken"><div className="h-full rounded-full" style={{ width: w, background: c }} /></div></div>
                  ))}
                </div>
              </div>
              <div className="mt-6 flex h-24 items-end gap-2">
                {[40, 65, 55, 80, 70, 92, 60].map((h, i) => <div key={i} className="flex-1 rounded-t-lg" style={{ height: `${h}%`, background: i === 5 ? 'var(--brand)' : 'color-mix(in oklab, var(--teal) 45%, transparent)' }} />)}
              </div>
              <p className="mt-4 text-center text-[11px] text-muted">Illustrative preview — your dashboard shows your own records.</p>
            </div>
            <div className="absolute -bottom-5 -left-4 hidden rounded-2xl border border-line bg-surface px-4 py-3 shadow-pop animate-float sm:flex sm:items-center sm:gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-hydration/15 text-hydration"><Droplets className="h-[18px] w-[18px]" /></span>
              <div><p className="text-xs text-muted">Quick add</p><p className="text-sm font-semibold">+250 ml</p></div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-surface">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 md:grid-cols-[1fr_1.4fr] md:items-center">
          <div>
            <p className="text-[13px] font-semibold uppercase tracking-wider text-brand">About the project</p>
            <h2 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">Healthy habits are hard to coordinate.</h2>
          </div>
          <div className="space-y-4 text-[15px] leading-relaxed text-muted">
            <p>Sleep, hydration, breaks and movement all compete for attention in a busy day, and most trackers handle only one of them — or push the same targets on everyone.</p>
            <p><strong className="font-semibold text-ink">HealthyRoutine Planner</strong> brings the four together in a single, flexible tracker. You decide what a good day looks like, and the app shows how your real records compare with the goals you set — as personal historical trends and consistency measurements, never as medical advice.</p>
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[13px] font-semibold uppercase tracking-wider text-brand">Features</p>
          <h2 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">Everything for a steadier day</h2>
          <p className="mt-4 text-muted">Four trackers, one goal system and honest analytics.</p>
        </div>
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <article key={f.title} className="group rounded-3xl border border-line bg-surface p-6 shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-pop">
              <span className={cx('grid h-12 w-12 place-items-center rounded-2xl transition group-hover:scale-110', f.c)}><f.icon className="h-6 w-6" /></span>
              <h3 className="mt-5 font-display text-xl font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{f.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="how" className="scroll-mt-20 bg-[#143d2f] py-24 text-white">
        <div className="mx-auto max-w-6xl px-5">
          <div className="max-w-2xl"><p className="text-[13px] font-semibold uppercase tracking-wider text-[#7fd1b4]">How it works</p><h2 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">Three steps. Two minutes a day.</h2></div>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.n} className="rounded-3xl border border-white/10 bg-white/[.06] p-7 backdrop-blur transition hover:bg-white/10">
                <span className="font-display text-5xl font-semibold text-[#7fd1b4]/80">{s.n}</span>
                <h3 className="mt-5 font-display text-xl font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/70">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="benefits" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.3fr]">
          <div>
            <p className="text-[13px] font-semibold uppercase tracking-wider text-brand">Benefits</p>
            <h2 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">Designed to support you, not to score you.</h2>
            <p className="mt-4 text-muted">The comparison is always between you and the goals you wrote yourself.</p>
            <div className="mt-8 flex flex-wrap gap-4 text-sm text-muted">
              {[[LineChart, 'Real trends'], [BellRing, 'Gentle reminders'], [CalendarDays, 'Calendar view']].map(([I, l]) => <span key={l} className="inline-flex items-center gap-2 font-semibold text-ink"><I className="h-4 w-4 text-brand" />{l}</span>)}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {BENEFITS.map((b) => (
              <div key={b.title} className="rounded-3xl border border-line bg-surface p-6 shadow-card">
                <b.icon className="h-6 w-6 text-brand" /><h3 className="mt-4 font-display text-lg font-semibold">{b.title}</h3><p className="mt-1.5 text-sm leading-relaxed text-muted">{b.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 pb-24">
        <div className="relative mx-auto max-w-4xl overflow-hidden rounded-[2rem] bg-brand px-8 py-14 text-center text-on-brand">
          <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
          <h2 className="relative font-display text-3xl font-semibold sm:text-4xl">Ready to build a steadier routine?</h2>
          <p className="relative mx-auto mt-3 max-w-lg opacity-85">Create a free account, set the goals that feel right, and start your first streak today.</p>
          <Link to={user ? '/app' : '/register'} className="relative mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-white px-7 text-[15px] font-semibold text-[#143d2f] transition hover:-translate-y-0.5 active:scale-[.97]">{user ? 'Open dashboard' : 'Create your account'}<ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto max-w-6xl px-5 py-12">
          <div className="flex flex-col justify-between gap-8 md:flex-row">
            <div className="max-w-sm"><Logo /><p className="mt-4 text-sm leading-relaxed text-muted">A personal routine consistency planner for sleep, hydration, movement and breaks.</p></div>
            <div className="flex gap-12 text-sm">
              <div className="space-y-2.5"><p className="font-semibold">Product</p>{LINKS.map(([l, h]) => <a key={h} href={h} className="block text-muted hover:text-ink">{l}</a>)}</div>
              <div className="space-y-2.5"><p className="font-semibold">Account</p><Link to="/login" className="block text-muted hover:text-ink">Sign in</Link><Link to="/register" className="block text-muted hover:text-ink">Register</Link></div>
            </div>
          </div>
          <p className="mt-10 border-t border-line pt-6 text-xs leading-relaxed text-muted">{DISCLAIMER}</p>
          <p className="mt-2 text-xs text-muted">© {new Date().getFullYear()} HealthyRoutine Planner · Academic project by Sanjith Sastry (ID 2102508644)</p>
        </div>
      </footer>
    </div>
  );
}
