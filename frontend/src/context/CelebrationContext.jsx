import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Check } from 'lucide-react';

const CelebrationContext = createContext(null);
const COLORS = ['var(--c-sleep)', 'var(--c-hydration)', 'var(--c-movement)', 'var(--c-break)', 'var(--brand)'];

export function CelebrationProvider({ children }) {
  const [state, setState] = useState(null);

  const celebrate = useCallback((titles) => {
    if (!titles?.length) return;
    const key = Date.now();
    const particles = Array.from({ length: 28 }, (_, i) => {
      const angle = (i / 28) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 90 + Math.random() * 150;
      return { i, dx: Math.cos(angle) * dist, dy: Math.sin(angle) * dist - 30, rot: `${Math.round(Math.random() * 540 - 270)}deg`, color: COLORS[i % COLORS.length], size: 6 + Math.random() * 7, round: i % 3 === 0 };
    });
    setState({ key, titles, particles });
    setTimeout(() => setState((s) => (s && s.key === key ? null : s)), 2800);
  }, []);

  const value = useMemo(() => ({ celebrate }), [celebrate]);

  return (
    <CelebrationContext.Provider value={value}>
      {children}
      {state && (
        <div key={state.key} className="pointer-events-none fixed inset-0 z-[90] flex items-center justify-center" role="status" aria-live="polite">
          <div className="relative flex flex-col items-center rounded-3xl border border-line bg-surface/95 px-8 py-6 text-center shadow-pop backdrop-blur animate-pop-in">
            <div className="relative">
              <span className="grid h-16 w-16 place-items-center rounded-full bg-brand text-on-brand" style={{ animation: 'check-pop .5s cubic-bezier(.2,.8,.3,1) both, ring-glow 1.4s ease-out 2' }}><Check className="h-8 w-8" strokeWidth={3} /></span>
              {state.particles.map((p) => (
                <span key={p.i} className="absolute left-1/2 top-1/2" style={{ width: p.size, height: p.size, marginLeft: -p.size / 2, marginTop: -p.size / 2, background: p.color, borderRadius: p.round ? '50%' : 2, '--dx': `${p.dx}px`, '--dy': `${p.dy}px`, '--rot': p.rot, animation: 'burst 1.3s cubic-bezier(.15,.7,.3,1) forwards' }} />
              ))}
            </div>
            <p className="mt-4 font-display text-xl font-semibold">Goal complete!</p>
            <p className="mt-1 max-w-[16rem] text-sm text-muted">{state.titles.join(' · ')}</p>
          </div>
        </div>
      )}
    </CelebrationContext.Provider>
  );
}
export const useCelebration = () => useContext(CelebrationContext);
