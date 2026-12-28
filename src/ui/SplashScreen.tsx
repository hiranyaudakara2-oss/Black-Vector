import React, { useEffect, useState } from 'react';
import { TeamHirusaEmblem } from './components';

/**
 * STAGE 1 — Developer Intro shown on pure black background (~2.4s hold)
 * Smoothly hands off into the live 3D BLACK VECTOR startup loading screen.
 */
export function SplashScreen({ onComplete }: { onComplete: () => void }) {
  const [phase, setPhase] = useState<'in' | 'hold' | 'out'>('in');

  useEffect(() => {
    const t1 = window.setTimeout(() => setPhase('hold'), 90);
    const t2 = window.setTimeout(() => setPhase('out'), 2550);
    const t3 = window.setTimeout(() => onComplete(), 3200);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [onComplete]);

  return (
    <div
      className={`fixed inset-0 z-[70] bg-[#000000] flex items-center justify-center overflow-hidden select-none transition-opacity duration-700 ease-out ${
        phase === 'out' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle studio overhead spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 transition-opacity duration-1000"
        style={{
          opacity: phase === 'hold' ? 1 : 0,
          background:
            'radial-gradient(ellipse 52% 40% at 50% 48%, rgba(255, 255, 255, 0.085) 0%, rgba(141, 196, 106, 0.04) 44%, rgba(0, 0, 0, 1) 100%)',
        }}
      />

      <div
        className={`relative z-10 flex flex-col items-center justify-center px-6 text-center transition-all duration-700 ease-out ${
          phase === 'hold' ? 'opacity-100 scale-100 translate-y-0' : phase === 'out' ? 'opacity-0 scale-105 -translate-y-2' : 'opacity-0 scale-95 translate-y-2'
        }`}
      >
        <TeamHirusaEmblem size={72} />
        <h1 className="mt-6 font-display text-[clamp(3rem,9vw,6.2rem)] font-bold tracking-[0.28em] text-[#ffffff] leading-none uppercase animate-splash-glow">
          TEAM HIRUSA
        </h1>
        <div className="mt-5 flex items-center gap-4">
          <span className="h-[1px] w-10 sm:w-16 bg-gradient-to-r from-transparent to-[rgba(255,255,255,0.45)]" />
          <span className="text-[10px] sm:text-xs font-mono-num tracking-[0.36em] text-[#9aa59d] uppercase">
            Presents
          </span>
          <span className="h-[1px] w-10 sm:w-16 bg-gradient-to-l from-transparent to-[rgba(255,255,255,0.45)]" />
        </div>
      </div>
    </div>
  );
}
