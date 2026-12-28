import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { TeamHirusaEmblem } from './components';

type CreditsPhase = 'scrolling' | 'endingLogo' | 'fadeToBlack';

interface CreditBlock {
  kind: 'hero' | 'section' | 'spotlight' | 'thanks' | 'final';
  label?: string;
  primary: string;
  secondary?: string;
}

const CREDIT_BLOCKS: CreditBlock[] = [
  {
    kind: 'hero',
    primary: 'BLACK VECTOR',
    secondary: 'Tactical FPS Campaign',
  },
  {
    kind: 'spotlight',
    label: 'A Game By',
    primary: 'HIRANYA UDAKARA',
  },
  {
    kind: 'section',
    label: 'Created By',
    primary: 'TEAM HIRUSA',
  },
  {
    kind: 'spotlight',
    label: 'Game Design',
    primary: 'HIRANYA UDAKARA',
  },
  {
    kind: 'section',
    label: 'Development',
    primary: 'TEAM HIRUSA',
  },
  {
    kind: 'section',
    label: '3D World Architecture & Physics',
    primary: 'Three.js WebGL · Rapier 3D',
    secondary: 'Procedural PBR Environments & Dynamic Weather',
  },
  {
    kind: 'section',
    label: 'Tactical AI & Combat Engineering',
    primary: 'Hiranya Udakara',
    secondary: '8-Role Squad Intelligence, Stealth & Ballistics',
  },
  {
    kind: 'section',
    label: 'Audio Design & Radio Communications',
    primary: 'Team Hirusa Audio Lab',
    secondary: 'Web Audio Spatial Foley & Original Score',
  },
  {
    kind: 'thanks',
    label: 'Special Thanks',
    primary: 'To Everyone Who Supported This Project',
  },
  {
    kind: 'final',
    primary: 'Thank You For Playing',
    secondary: 'The Campaign Is Complete',
  },
  {
    kind: 'spotlight',
    label: 'But The Story Is Not Over...',
    primary: 'BLACK VECTOR PART II',
    secondary: 'COMING SOON',
  },
];

export function CreditsSequence({
  initialVolume,
  muted,
  onToggleMute,
  onVolumeChange,
  onStartMusic,
  onStopMusic,
  onFadeOutMusic,
  onPlayFinalCue,
  onComplete,
}: {
  initialVolume: number;
  muted: boolean;
  onToggleMute: () => void;
  onVolumeChange: (vol: number) => void;
  onStartMusic: () => void;
  onStopMusic: () => void;
  onFadeOutMusic?: (durSec: number) => void;
  onPlayFinalCue: () => void;
  onComplete: () => void;
}) {
  const [phase, setPhase] = useState<CreditsPhase>('scrolling');
  const [paused, setPaused] = useState(false);
  const [volume, setVolume] = useState(initialVolume);
  const [entered, setEntered] = useState(false);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const scrollYRef = useRef(0);
  const pausedRef = useRef(false);
  const phaseRef = useRef<CreditsPhase>('scrolling');
  const timersRef = useRef<number[]>([]);

  const onStartMusicRef = useRef(onStartMusic);
  const onStopMusicRef = useRef(onStopMusic);
  const onFadeOutMusicRef = useRef(onFadeOutMusic);
  const onPlayFinalCueRef = useRef(onPlayFinalCue);
  const onCompleteRef = useRef(onComplete);
  onStartMusicRef.current = onStartMusic;
  onStopMusicRef.current = onStopMusic;
  onFadeOutMusicRef.current = onFadeOutMusic;
  onPlayFinalCueRef.current = onPlayFinalCue;
  onCompleteRef.current = onComplete;

  pausedRef.current = paused;
  phaseRef.current = phase;

  const dust = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        id: i,
        left: `${4 + ((i * 47) % 92)}%`,
        size: i % 4 === 0 ? 3 : 2,
        duration: `${16 + (i % 6) * 3}s`,
        delay: `${-(i * 2.1)}s`,
        opacity: 0.2 + (i % 3) * 0.14,
      })),
    []
  );

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }, []);

  const triggerEndingSequence = useCallback(() => {
    if (phaseRef.current !== 'scrolling') return;
    setPhase('endingLogo');
    onPlayFinalCueRef.current();

    const t1 = window.setTimeout(() => {
      onFadeOutMusicRef.current?.(1.4);
      setPhase('fadeToBlack');
    }, 4600);
    const t2 = window.setTimeout(() => {
      onStopMusicRef.current();
      onCompleteRef.current();
    }, 6100);
    timersRef.current.push(t1, t2);
  }, []);

  const handleSkip = useCallback(() => {
    if (phaseRef.current === 'fadeToBlack') return;
    clearTimers();
    onFadeOutMusicRef.current?.(0.65);
    setPhase('fadeToBlack');
    const t = window.setTimeout(() => {
      onStopMusicRef.current();
      onCompleteRef.current();
    }, 700);
    timersRef.current.push(t);
  }, [clearTimers]);

  useEffect(() => {
    onStartMusicRef.current();
    const enterTimer = window.setTimeout(() => setEntered(true), 40);

    // Initialize track just below visible viewport
    const startOffset = window.innerHeight * 0.96;
    scrollYRef.current = startOffset;
    if (trackRef.current) {
      trackRef.current.style.transform = `translate3d(0, ${startOffset}px, 0)`;
    }

    let rafId = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      if (phaseRef.current === 'scrolling' && !pausedRef.current) {
        // Resolution-independent steady movie scroll speed (~54px/s on 1080p)
        const pxPerSec = Math.max(42, Math.min(68, window.innerHeight * 0.058));
        scrollYRef.current -= pxPerSec * dt;
        const trackHeight = trackRef.current?.offsetHeight ?? 2000;
        if (trackRef.current) {
          trackRef.current.style.transform = `translate3d(0, ${scrollYRef.current}px, 0)`;
        }
        // Finish slightly after final block glides through top
        if (scrollYRef.current < -(trackHeight + window.innerHeight * 0.08)) {
          triggerEndingSequence();
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (phaseRef.current === 'scrolling') {
          setPaused((prev) => !prev);
        }
      } else if (e.code === 'Escape') {
        e.preventDefault();
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(enterTimer);
      clearTimers();
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      onStopMusicRef.current();
    };
  }, [clearTimers, handleSkip, triggerEndingSequence]);

  const handleVolume = (next: number) => {
    setVolume(next);
    onVolumeChange(next);
  };

  return (
    <div
      className={`fixed inset-0 z-50 overflow-hidden bg-[#040506] transition-opacity duration-700 ${
        entered ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* Subtle cinematic dark atmosphere & warm horizon haze */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse 70% 45% at 50% 85%, rgba(78, 56, 36, 0.22) 0%, rgba(16, 22, 20, 0.14) 45%, rgba(4, 5, 6, 1) 100%)',
        }}
      />

      {/* Quiet floating dust motes */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        {dust.map((d) => (
          <span
            key={d.id}
            className="animate-ember absolute bottom-0 rounded-full bg-[#e6c38c]"
            style={{
              left: d.left,
              width: d.size,
              height: d.size,
              opacity: d.opacity,
              animationDuration: d.duration,
              animationDelay: d.delay,
            }}
          />
        ))}
      </div>

      {/* Movie-style scrolling credits viewport with top/bottom feathered fade masks */}
      <div
        ref={viewportRef}
        className={`relative h-full w-full flex justify-center overflow-hidden transition-opacity duration-1000 ${
          phase === 'scrolling' ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          maskImage:
            'linear-gradient(to bottom, transparent 0%, black 14%, black 84%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, transparent 0%, black 14%, black 84%, transparent 100%)',
        }}
      >
        <div
          ref={trackRef}
          className="w-full max-w-3xl px-6 text-center will-change-transform flex flex-col items-center gap-24 sm:gap-32"
        >
          {CREDIT_BLOCKS.map((block, idx) => {
            if (block.kind === 'hero') {
              return (
                <section key={idx} className="flex flex-col items-center pt-10">
                  <TeamHirusaEmblem size={68} />
                  <h1 className="mt-6 font-display text-[clamp(3.6rem,9vw,7rem)] font-bold tracking-[0.16em] text-[#f3f5f2] leading-none black-vector-title">
                    {block.primary}
                  </h1>
                  <div className="mt-4 flex items-center gap-4">
                    <span className="h-[1px] w-12 bg-[rgba(226,164,66,0.55)]" />
                    <span className="text-xs sm:text-sm font-mono-num tracking-[0.32em] text-[#e2a442] uppercase">
                      {block.secondary}
                    </span>
                    <span className="h-[1px] w-12 bg-[rgba(226,164,66,0.55)]" />
                  </div>
                </section>
              );
            }

            if (block.kind === 'spotlight') {
              return (
                <section key={idx} className="flex flex-col items-center py-6">
                  <div className="text-[11px] sm:text-xs font-mono-num tracking-[0.32em] text-[#8dc46a] uppercase">
                    {block.label}
                  </div>
                  <div className="mt-4 mb-3 h-[1px] w-24 bg-[rgba(226,164,66,0.5)]" />
                  <h2 className="font-display text-[clamp(2.5rem,6vw,4.5rem)] font-bold tracking-[0.14em] text-[#f8f5ee] leading-tight creator-spotlight">
                    {block.primary}
                  </h2>
                  {block.secondary && (
                    <div className="mt-3 text-sm sm:text-base font-mono-num tracking-[0.42em] text-[#f0be65] uppercase">
                      {block.secondary}
                    </div>
                  )}
                  <div className="mt-3 h-[1px] w-40 bg-gradient-to-r from-transparent via-[#e2a442] to-transparent" />
                </section>
              );
            }

            if (block.kind === 'thanks') {
              return (
                <section key={idx} className="flex flex-col items-center py-4">
                  <div className="text-[11px] sm:text-xs font-mono-num tracking-[0.32em] text-[#e2a442] uppercase">
                    {block.label}
                  </div>
                  <p className="mt-4 font-display text-[clamp(1.7rem,3.6vw,2.6rem)] font-semibold tracking-[0.12em] text-[#e5eae4] max-w-xl uppercase leading-snug">
                    {block.primary}
                  </p>
                </section>
              );
            }

            if (block.kind === 'final') {
              return (
                <section key={idx} className="flex flex-col items-center py-12">
                  <h2 className="font-display text-[clamp(2.4rem,5.5vw,4.1rem)] font-bold tracking-[0.18em] text-[#f3f5f2] uppercase">
                    {block.primary}
                  </h2>
                  <div className="mt-4 text-xs font-mono-num tracking-[0.38em] text-[#8dc46a] uppercase">
                    {block.secondary}
                  </div>
                </section>
              );
            }

            return (
              <section key={idx} className="flex flex-col items-center">
                {block.label && (
                  <div className="text-[10px] sm:text-[11px] font-mono-num tracking-[0.3em] text-[#8f9990] uppercase">
                    {block.label}
                  </div>
                )}
                <h2 className="mt-2.5 font-display text-[clamp(2rem,4.4vw,3.1rem)] font-semibold tracking-[0.12em] text-[#eef2ed] uppercase">
                  {block.primary}
                </h2>
                {block.secondary && (
                  <p className="mt-1.5 text-xs sm:text-sm tracking-[0.06em] text-[#a7b1a8]">
                    {block.secondary}
                  </p>
                )}
              </section>
            );
          })}
        </div>
      </div>

      {/* Ending logo presentation sequence */}
      {phase === 'endingLogo' && (
        <div className="fixed inset-0 z-20 flex flex-col items-center justify-center px-6 text-center animate-cinematic-in">
          <TeamHirusaEmblem size={76} />
          <h1 className="mt-6 font-display text-[clamp(3.6rem,9vw,7.2rem)] font-bold tracking-[0.18em] text-[#f3f5f2] leading-none black-vector-title">
            BLACK VECTOR
          </h1>
          <div className="mt-6 h-[1px] w-36 bg-gradient-to-r from-transparent via-[#e2a442] to-transparent" />
          <p className="mt-5 font-display text-2xl sm:text-3xl tracking-[0.22em] text-[#e7ebe6] uppercase">
            Thank You For Playing
          </p>
          <p className="mt-2 text-xs font-mono-num tracking-[0.34em] text-[#8dc46a] uppercase">
            A Team Hirusa Production
          </p>
        </div>
      )}

      {/* Smooth final fade to black */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-30 bg-[#000000] transition-opacity duration-[1200ms] ${
          phase === 'fadeToBlack' ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Minimal bottom playback controls bar */}
      <div className="fixed bottom-5 inset-x-0 z-40 flex items-center justify-center px-4">
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5 px-4 py-2 bg-[rgba(10,13,14,0.86)] border border-[rgba(154,168,152,0.22)] rounded-sm text-xs">
          {phase === 'scrolling' && (
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="flex items-center gap-1.5 font-mono-num tracking-[0.12em] uppercase text-[#e7ebe6] hover:text-[#8dc46a] transition-colors cursor-pointer whitespace-nowrap"
            >
              {paused ? <Play size={14} /> : <Pause size={14} />}
              <span>{paused ? 'Resume' : 'Pause'}</span>
            </button>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute Credits Music' : 'Mute Credits Music'}
              className="text-[#c7cfc6] hover:text-[#eef2ed] transition-colors cursor-pointer"
            >
              {muted ? <VolumeX size={14} className="text-[#e2a442]" /> : <Volume2 size={14} className="text-[#8dc46a]" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={muted ? 0 : volume}
              aria-label="Credits music volume"
              onChange={(e) => handleVolume(parseFloat(e.target.value))}
              className="th-slider w-24 sm:w-28"
            />
          </div>

          <button
            type="button"
            onClick={handleSkip}
            className="flex items-center gap-1.5 font-mono-num tracking-[0.12em] uppercase text-[#c7cfc6] hover:text-[#eef2ed] transition-colors cursor-pointer whitespace-nowrap"
          >
            <SkipForward size={14} />
            <span>Skip</span>
          </button>
        </div>
      </div>
    </div>
  );
}
