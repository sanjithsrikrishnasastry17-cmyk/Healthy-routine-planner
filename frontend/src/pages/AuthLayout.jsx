import { Link } from 'react-router-dom';
import { Droplet, Moon, Footprints, Coffee, Droplets, ShieldCheck } from 'lucide-react';
import { Logo } from '../components/ui/Misc';

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen bg-bg lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-[#143d2f] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-teal/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-[28rem] w-[28rem] rounded-full bg-[#2f8f6a]/30 blur-3xl" />
        <Logo light className="relative text-white" />
        <div className="relative max-w-md">
          <h2 className="font-display text-4xl font-semibold leading-tight">Small, steady habits.<br />Measured on your terms.</h2>
          <p className="mt-4 text-[15px] leading-relaxed text-white/75">Set your own targets for sleep, hydration, movement and breaks — then watch your consistency grow, one day at a time.</p>
          <div className="mt-8 flex gap-3">
            {[Moon, Droplets, Footprints, Coffee].map((I, i) => <span key={i} className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10 backdrop-blur animate-float" style={{ animationDelay: `${i * 0.6}s` }}><I className="h-5 w-5" /></span>)}
          </div>
        </div>
        <p className="relative flex items-center gap-2 text-xs text-white/60"><ShieldCheck className="h-4 w-4" />Not a medical tool — your goals, your data, your pace.</p>
      </aside>
      <main className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md animate-fade-up">
          <div className="mb-8 lg:hidden"><Logo /></div>
          <h1 className="font-display text-3xl font-semibold">{title}</h1>
          <p className="mt-2 text-sm text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <div className="mt-6 text-center text-sm text-muted">{footer}</div>
          <p className="mt-8 text-center"><Link to="/" className="text-xs font-semibold text-muted transition hover:text-brand">← Back to home</Link></p>
        </div>
      </main>
    </div>
  );
}
