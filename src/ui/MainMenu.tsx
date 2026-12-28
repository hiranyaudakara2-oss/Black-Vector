import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Volume2, VolumeX, Play, AlertCircle } from 'lucide-react';
import { ApprovedMusicStatus } from '../game/audio';
import { formatKeyLabel } from '../systems/controls';
import { DIFFICULTY_CONFIGS } from '../systems/loadout';
import { getMissionArtwork } from '../systems/loading';
import { getMissionById } from '../systems/missions';
import { getCampaignProgressPct, getTotalStars } from '../systems/save';
import { SaveData } from '../systems/types';
import { TacticalButton, TeamHirusaEmblem } from './components';
import { PWAInstallButton } from './PWAInstallButton';

interface MenuEntry {
  id: 'campaign' | 'continue' | 'missions' | 'firingRange' | 'howToPlay' | 'settings' | 'credits' | 'exit';
  label: string;
  meta?: string;
  accent?: 'primary' | 'default' | 'danger';
  disabled?: boolean;
  action: () => void;
}

export function MainMenu({
  save,
  muted,
  musicStatus = 'idle',
  onToggleMute,
  onHover,
  onNewCampaign,
  onContinue,
  onMissionSelect,
  onFiringRange,
  onHowToPlay,
  onSettings,
  onCredits,
  onConfirmExit,
  isTouch = false,
}: {
  save: SaveData;
  muted: boolean;
  musicStatus?: ApprovedMusicStatus;
  onToggleMute: () => void;
  onHover: () => void;
  onNewCampaign: () => void;
  onContinue: () => void;
  onMissionSelect: () => void;
  onFiringRange: () => void;
  onHowToPlay: () => void;
  onSettings: () => void;
  onCredits: () => void;
  onConfirmExit: () => void;
  isTouch?: boolean;
}) {
  const [confirmNewCampaign, setConfirmNewCampaign] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [focusedIdx, setFocusedIdx] = useState(0);
  const [thumbFailed, setThumbFailed] = useState(false);
  const navLockRef = useRef(false);
  const lockTimerRef = useRef<number | null>(null);
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const safeCompleted = save?.missionsCompleted && typeof save.missionsCompleted === 'object' ? save.missionsCompleted : {};
  const safeLastMission = Math.min(10, Math.max(1, Number(save?.lastMission) || 1));
  const safeUnlocked = Math.min(10, Math.max(1, Number(save?.unlockedMission) || 1));
  const safeDifficulty = save?.difficulty && save.difficulty in DIFFICULTY_CONFIGS ? save.difficulty : 'operator';

  const progress = getCampaignProgressPct(save);
  const stars = getTotalStars(save);
  const nextMission = getMissionById(safeLastMission);
  const nextArtwork = getMissionArtwork(nextMission);
  const diffCfg = DIFFICULTY_CONFIGS[safeDifficulty];
  const hasProgress = Object.keys(safeCompleted).length > 0 || safeLastMission > 1;
  const b = save?.settings?.keyBindings;
  const k = (a: keyof NonNullable<typeof b>) => (b?.[a] ? formatKeyLabel(b[a]) : '?');

  useEffect(() => {
    setThumbFailed(false);
  }, [nextMission.id]);

  useEffect(() => {
    return () => {
      if (lockTimerRef.current !== null) {
        window.clearTimeout(lockTimerRef.current);
      }
    };
  }, []);

  const triggerSafe = useCallback((fn: () => void) => {
    if (navLockRef.current) return;
    navLockRef.current = true;
    if (lockTimerRef.current !== null) {
      window.clearTimeout(lockTimerRef.current);
    }
    lockTimerRef.current = window.setTimeout(() => {
      navLockRef.current = false;
      lockTimerRef.current = null;
    }, 320);
    fn();
  }, []);

  const handleCampaignPress = useCallback(() => {
    if (hasProgress) {
      setConfirmNewCampaign(true);
    } else {
      triggerSafe(onNewCampaign);
    }
  }, [hasProgress, onNewCampaign, triggerSafe]);

  const particles = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        left: `${6 + ((i * 53) % 88)}%`,
        size: i % 3 === 0 ? 3 : 2,
        duration: `${11 + (i % 7) * 2.4}s`,
        delay: `${-(i * 1.7)}s`,
        color: i % 2 === 0 ? 'rgba(232, 168, 92, 0.45)' : 'rgba(141, 196, 106, 0.34)',
      })),
    []
  );

  const entries: MenuEntry[] = useMemo(
    () => [
      {
        id: 'campaign',
        label: 'Campaign',
        meta: save?.tutorialCompleted ? 'OP-01' : 'OP-00',
        accent: hasProgress ? 'default' : 'primary',
        action: handleCampaignPress,
      },
      {
        id: 'continue',
        label: 'Continue',
        meta: nextMission.code,
        accent: hasProgress ? 'primary' : 'default',
        action: () => triggerSafe(onContinue),
      },
      {
        id: 'missions',
        label: 'Mission Select',
        meta: `${safeUnlocked}/10`,
        action: () => triggerSafe(onMissionSelect),
      },
      {
        id: 'firingRange',
        label: 'Firing Range',
        meta: 'Sandbox',
        action: () => triggerSafe(onFiringRange),
      },
      {
        id: 'howToPlay',
        label: 'How to Play',
        action: () => triggerSafe(onHowToPlay),
      },
      {
        id: 'settings',
        label: 'Settings',
        action: () => triggerSafe(onSettings),
      },
      {
        id: 'credits',
        label: 'Credits',
        action: () => triggerSafe(onCredits),
      },
      {
        id: 'exit',
        label: 'Exit',
        accent: 'danger',
        action: () => setConfirmExit(true),
      },
    ],
    [
      handleCampaignPress,
      hasProgress,
      nextMission.code,
      onContinue,
      onCredits,
      onFiringRange,
      onHowToPlay,
      onMissionSelect,
      onSettings,
      safeUnlocked,
      save?.tutorialCompleted,
      triggerSafe,
    ]
  );

  useEffect(() => {
    setFocusedIdx((prev) => Math.min(prev, Math.max(0, entries.length - 1)));
  }, [entries.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (confirmNewCampaign || confirmExit) {
        if (e.code === 'Escape') {
          e.preventDefault();
          setConfirmNewCampaign(false);
          setConfirmExit(false);
        }
        return;
      }

      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        onHover();
        setFocusedIdx((prev) => {
          const next = (prev + 1) % entries.length;
          btnRefs.current[next]?.focus({ preventScroll: true });
          return next;
        });
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        onHover();
        setFocusedIdx((prev) => {
          const next = (prev - 1 + entries.length) % entries.length;
          btnRefs.current[next]?.focus({ preventScroll: true });
          return next;
        });
      } else if (e.code === 'Enter') {
        if (document.activeElement?.tagName === 'BUTTON') return;
        e.preventDefault();
        entries[focusedIdx]?.action();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmExit, confirmNewCampaign, entries, focusedIdx, onHover]);

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col justify-between overflow-y-auto overflow-x-hidden px-5 py-4 sm:px-10 sm:py-7 lg:px-16 lg:py-8 animate-fade-in-fast"
      style={{
        background:
          'linear-gradient(96deg, rgba(6,8,9,0.94) 0%, rgba(7,9,10,0.74) 38%, rgba(7,9,10,0.24) 66%, rgba(6,8,9,0.14) 100%)',
      }}
    >
      {/* Subtle cinematic vignette framing the foreground 3D soldier & helicopters */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          boxShadow: 'inset 0 0 150px rgba(0, 0, 0, 0.74)',
          background:
            'linear-gradient(180deg, rgba(5,7,8,0.58) 0%, rgba(5,7,8,0) 20%, rgba(5,7,8,0) 76%, rgba(5,7,8,0.78) 100%)',
        }}
      />

      {/* Floating atmospheric battlefield dust & embers */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        {particles.map((p) => (
          <span
            key={p.id}
            className="animate-ember absolute bottom-0 rounded-full"
            style={{
              left: p.left,
              width: p.size,
              height: p.size,
              backgroundColor: p.color,
              animationDuration: p.duration,
              animationDelay: p.delay,
            }}
          />
        ))}
      </div>

      {/* Top quiet utility bar */}
      <header className="relative z-10 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <TeamHirusaEmblem size={28} />
          <span className="text-[11px] sm:text-xs font-mono-num tracking-[0.24em] text-[#d5dcd5] uppercase whitespace-nowrap truncate">
            Team Hirusa Presents
          </span>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-5 shrink-0">
          <div className="hidden sm:flex items-center gap-2 text-[11px] font-mono-num tracking-[0.12em] text-[#a9b3aa] whitespace-nowrap tabular-nums">
            <span>Campaign {progress}%</span>
            <span aria-hidden="true" className="text-[#566058]">·</span>
            <span>Stars {stars}/30</span>
            <span aria-hidden="true" className="text-[#566058]">·</span>
            <span className="text-[#c9d1ca]">{diffCfg.label}</span>
          </div>
          <PWAInstallButton />
          <button
            type="button"
            onClick={onToggleMute}
            onMouseEnter={onHover}
            aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
            title={muted ? 'Unmute Audio' : 'Mute Audio'}
            className="flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] text-[11px] font-mono-num tracking-[0.14em] uppercase text-[#c7cfc6] hover:text-[#eef2ed] border border-[rgba(154,168,152,0.28)] hover:border-[#8dc46a] bg-[rgba(12,15,16,0.74)] transition-colors rounded-sm cursor-pointer whitespace-nowrap"
          >
            {muted ? <VolumeX size={14} className="text-[#e2a442]" /> : <Volume2 size={14} className="text-[#8dc46a]" />}
            <span className="hidden md:inline">{muted ? 'Muted' : 'Audio'}</span>
          </button>
        </div>
      </header>

      {/* Main layout: Left masthead & navigation, Bottom-Right featured next operation preview */}
      <main className="relative z-10 flex-1 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 min-h-0 py-3 sm:py-4">
        <div className="max-w-xl w-full flex flex-col justify-center">
          <div className="flex items-center gap-3 text-[10px] sm:text-[11px] font-mono-num tracking-[0.28em] text-[#e2a442] uppercase">
            <span>Tactical FPS Campaign</span>
            <span aria-hidden="true" className="h-[1px] w-10 bg-[rgba(226,164,66,0.52)]" />
          </div>

          <h1 className="mt-1.5 font-display text-[clamp(2.65rem,7.2vw,6.4rem)] font-bold tracking-[0.09em] text-[#f3f6f2] leading-[0.86] black-vector-title uppercase">
            BLACK VECTOR
          </h1>
          <div className="mt-1.5 text-[10px] font-mono-num tracking-[0.24em] text-[#8dc46a] uppercase">
            A Team Hirusa Production
          </div>

          {musicStatus === 'missing' && (
            <button
              type="button"
              onClick={() => triggerSafe(onSettings)}
              className="mt-3 flex items-center gap-2 max-w-[330px] px-3 py-2 text-left text-[11px] text-[#f3c16c] bg-[rgba(28,20,10,0.88)] border border-[rgba(226,164,66,0.45)] rounded-sm cursor-pointer hover:border-[#e2a442]"
            >
              <AlertCircle size={14} className="shrink-0" />
              <span className="truncate">Approved soundtrack file missing — open Settings to configure</span>
            </button>
          )}

          <nav
            aria-label="Main Menu"
            className="mt-4 sm:mt-6 flex flex-col gap-1.5 w-full max-w-[318px]"
          >
            {entries.map((entry, idx) => {
              const isPrimary = entry.accent === 'primary';
              const isDanger = entry.accent === 'danger';
              const isFocused = focusedIdx === idx;
              return (
                <button
                  key={entry.id}
                  ref={(el) => {
                    btnRefs.current[idx] = el;
                  }}
                  type="button"
                  onMouseEnter={() => {
                    setFocusedIdx(idx);
                    onHover();
                  }}
                  onFocus={() => setFocusedIdx(idx)}
                  onClick={entry.action}
                  style={{ animationDelay: `${40 + idx * 32}ms` }}
                  className={`animate-menu-item group relative flex items-center justify-between w-full min-h-[42px] px-4 py-2 text-left text-[13px] sm:text-sm font-semibold tracking-[0.12em] uppercase overflow-hidden border rounded-sm cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#8dc46a] focus-visible:outline-offset-2 whitespace-nowrap ${
                    isPrimary
                      ? 'bg-[#8dc46a] text-[#090c0a] border-[#8dc46a] hover:bg-[#a2d87f]'
                      : isDanger
                        ? isFocused
                          ? 'bg-[rgba(120,34,28,0.38)] text-[#ffd6d1] border-[rgba(222,86,75,0.68)]'
                          : 'bg-[rgba(14,15,15,0.72)] text-[#d4b0ac] border-[rgba(222,86,75,0.28)] hover:text-[#ffd6d1] hover:border-[rgba(222,86,75,0.68)] hover:bg-[rgba(120,34,28,0.34)]'
                        : isFocused
                          ? 'bg-[rgba(26,35,30,0.92)] text-[#ffffff] border-[#8dc46a]'
                          : 'bg-[rgba(12,15,16,0.76)] text-[#e2e7e1] border-[rgba(154,168,152,0.26)] hover:text-[#ffffff] hover:border-[#8dc46a] hover:bg-[rgba(26,35,30,0.92)]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left transition-transform duration-200 ${
                      isFocused ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                    } ${isPrimary ? 'bg-[#0a0e0b]' : isDanger ? 'bg-[#de564b]' : 'bg-[#8dc46a]'}`}
                  />
                  <span className="flex items-center gap-2 transition-transform duration-150 group-hover:translate-x-1">
                    {isPrimary && <Play size={13} className="fill-current" />}
                    {entry.label}
                  </span>
                  <span className="flex items-center gap-1.5 font-mono-num text-[10px] tracking-[0.1em]">
                    {entry.meta && (
                      <span
                        className={
                          isPrimary
                            ? 'text-[#0a0e0b]/80 font-semibold'
                            : entry.id === 'continue'
                              ? 'text-[#8dc46a]'
                              : 'text-[#9aa39b]'
                        }
                      >
                        {entry.meta}
                      </span>
                    )}
                    <ChevronRight
                      size={14}
                      className={`transition-all duration-150 ${
                        isFocused
                          ? 'opacity-100 translate-x-0'
                          : 'opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0'
                      } ${isPrimary ? 'text-[#0a0e0b]' : isDanger ? 'text-[#f2a29b]' : 'text-[#8dc46a]'}`}
                    />
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Desktop bottom-right compact Featured Operation quick-deploy card */}
        <div className="hidden lg:flex flex-col self-end w-[300px] mb-2 shrink-0">
          <button
            type="button"
            onClick={() => triggerSafe(onContinue)}
            onMouseEnter={onHover}
            className="group text-left bg-[rgba(10,13,14,0.88)] border border-[rgba(154,168,152,0.28)] hover:border-[#8dc46a] rounded-sm overflow-hidden cursor-pointer transition-colors"
          >
            <div className="relative aspect-video w-full overflow-hidden bg-[#0c1011]">
              {nextArtwork.imageUrl && !thumbFailed ? (
                <img
                  src={nextArtwork.imageUrl}
                  alt={nextMission.title}
                  referrerPolicy="no-referrer"
                  onError={() => setThumbFailed(true)}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <div
                  className="w-full h-full flex items-center justify-center"
                  style={{ background: nextArtwork.bgGradient }}
                >
                  <span className="font-display text-2xl tracking-[0.14em] text-[#e7ebe6]/80 uppercase">
                    {nextMission.code}
                  </span>
                </div>
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[rgba(7,9,10,0.92)] via-transparent to-transparent"
              />
              <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-[10px] font-mono-num tracking-[0.18em] uppercase">
                <span className="text-[#8dc46a] font-semibold">
                  {hasProgress ? 'Next Operation' : 'Opening Operation'}
                </span>
                <span className="text-[#e7ebe6]">{nextMission.code}</span>
              </div>
            </div>
            <div className="px-3.5 py-2.5">
              <div className="font-display text-xl font-bold text-[#f1f4f0] tracking-[0.04em] truncate">
                {nextMission.title}
              </div>
              <div className="mt-0.5 text-[11px] text-[#9ea9a0] truncate">
                {nextMission.location}
              </div>
            </div>
          </button>
        </div>
      </main>

      {/* Bottom control summary & creator credit */}
      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-[10px] sm:text-[11px] font-mono-num tracking-[0.08em] text-[#9aa39b] shrink-0 pt-2">
        {isTouch ? (
          <span className="truncate">Touch Controls Ready · Landscape Recommended</span>
        ) : (
          <span className="truncate">
            ↑↓ Navigate · Enter Select · {k('forward')}
            {k('left')}
            {k('backward')}
            {k('right')} Move · {k('reload')} Reload · {k('grenade')} Grenade · {k('heal')} Heal
          </span>
        )}
        <span className="whitespace-nowrap text-[#b9c2ba] tabular-nums">
          Eliminations {save?.totalKills ?? 0} · Created by Hiranya Udakara
        </span>
      </footer>

      {/* New Campaign Confirmation Modal */}
      {confirmNewCampaign && (
        <div
          className="fixed inset-0 z-50 bg-[rgba(4,6,7,0.88)] flex items-center justify-center p-6 animate-fade-in-fast"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-campaign-title"
        >
          <div className="w-full max-w-md bg-[rgba(14,18,17,0.98)] border border-[rgba(154,168,152,0.3)] p-7 rounded-sm">
            <div className="text-[11px] font-mono-num tracking-[0.22em] text-[#e2a442] uppercase">
              Saved Campaign Detected
            </div>
            <h2 id="new-campaign-title" className="mt-1 font-display text-4xl font-bold text-[#eef2ed]">
              Start New Campaign?
            </h2>
            <p className="mt-3 text-sm text-[#b9c2b9] leading-relaxed">
              You currently have progress saved at{' '}
              <span className="text-[#eef2ed] font-semibold">
                {nextMission.code} — {nextMission.title}
              </span>
              . Starting from the beginning keeps your mission unlocks unless reset in Settings.
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <TacticalButton
                variant="primary"
                onClick={() => {
                  setConfirmNewCampaign(false);
                  triggerSafe(onNewCampaign);
                }}
                className="w-full"
              >
                Begin From Operation Start
              </TacticalButton>
              <TacticalButton
                variant="secondary"
                onClick={() => {
                  setConfirmNewCampaign(false);
                  triggerSafe(onContinue);
                }}
                className="w-full"
              >
                Continue {nextMission.code}
              </TacticalButton>
              <TacticalButton
                variant="ghost"
                onClick={() => setConfirmNewCampaign(false)}
                className="w-full"
              >
                Cancel
              </TacticalButton>
            </div>
          </div>
        </div>
      )}

      {/* Exit Game Confirmation Modal */}
      {confirmExit && (
        <div
          className="fixed inset-0 z-50 bg-[rgba(4,6,7,0.88)] flex items-center justify-center p-6 animate-fade-in-fast"
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-game-title"
        >
          <div className="w-full max-w-md bg-[rgba(16,13,13,0.98)] border border-[rgba(222,86,75,0.42)] p-7 rounded-sm">
            <div className="text-[11px] font-mono-num tracking-[0.22em] text-[#de564b] uppercase">
              Black Vector
            </div>
            <h2 id="exit-game-title" className="mt-1 font-display text-4xl font-bold text-[#eef2ed]">
              Exit Game?
            </h2>
            <p className="mt-3 text-sm text-[#b9c2b9] leading-relaxed">
              Your campaign progress, unlocked missions, and settings are saved locally in this browser.
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <TacticalButton
                variant="danger"
                onClick={() => {
                  setConfirmExit(false);
                  triggerSafe(onConfirmExit);
                }}
                className="w-full"
              >
                Confirm Exit
              </TacticalButton>
              <TacticalButton
                variant="secondary"
                onClick={() => setConfirmExit(false)}
                className="w-full"
              >
                Return to Menu
              </TacticalButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
