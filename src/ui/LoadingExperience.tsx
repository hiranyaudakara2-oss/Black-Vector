import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Crosshair, RotateCcw, Shield, ArrowLeft } from 'lucide-react';
import { KeyBindings } from '../systems/controls';
import {
  DIFFICULTY_CONFIGS,
  DifficultyId,
  LoadoutConfig,
  OPTIC_CONFIGS,
  GADGET_CONFIGS,
} from '../systems/loadout';
import {
  LoadingErrorInfo,
  MISSION_SPECIFIC_TIPS,
  MissionArtworkMeta,
  getGameplayTips,
  getMissionArtwork,
  pickRandomTipIndex,
} from '../systems/loading';
import { MissionDef } from '../systems/types';
import { WEAPONS } from '../systems/weapons';
import { TeamHirusaEmblem } from './components';

/**
 * Lightweight CSS-only atmospheric weather particles scaled by device performance.
 * Strictly compositor-only (transform + opacity) and zero canvas overhead.
 */
function BiomeAtmosphere({
  kind,
  accentHex,
  lowPower = false,
}: {
  kind: MissionArtworkMeta['atmosphere'];
  accentHex: string;
  lowPower?: boolean;
}) {
  const count = lowPower ? 10 : kind === 'rain' ? 28 : kind === 'snow' ? 22 : 16;

  const particles = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: `${(i * 37 + 9) % 98}%`,
        top: `${(i * 23 + 5) % 92}%`,
        delay: `${-((i * 1.17) % 8)}s`,
        duration:
          kind === 'rain'
            ? `${0.68 + (i % 5) * 0.14}s`
            : kind === 'snow'
              ? `${6.5 + (i % 6) * 1.4}s`
              : kind === 'sand'
                ? `${3.8 + (i % 5) * 0.9}s`
                : `${9 + (i % 7) * 2.1}s`,
        size: kind === 'snow' ? (i % 3 === 0 ? 4 : 2.5) : i % 3 === 0 ? 3 : 2,
      })),
    [count, kind]
  );

  if (kind === 'bunker') {
    return (
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            background:
              'repeating-linear-gradient(180deg, rgba(222,86,75,0.08) 0px, rgba(222,86,75,0.08) 2px, transparent 2px, transparent 22px)',
          }}
        />
        <div
          className="absolute -top-24 left-1/4 w-[48vw] h-[48vh] rounded-full opacity-25"
          style={{
            background: 'radial-gradient(circle, rgba(222,86,75,0.45) 0%, transparent 68%)',
          }}
        />
      </div>
    );
  }

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      {kind === 'rain' &&
        particles.map((p) => (
          <span
            key={p.id}
            className="animate-rain absolute -top-12 w-[1px] h-10 bg-gradient-to-b from-transparent via-[rgba(175,212,240,0.45)] to-[rgba(175,212,240,0.12)]"
            style={{
              left: p.left,
              animationDuration: p.duration,
              animationDelay: p.delay,
            }}
          />
        ))}
      {kind === 'snow' &&
        particles.map((p) => (
          <span
            key={p.id}
            className="animate-snow absolute -top-6 rounded-full bg-[#e6f1fa]"
            style={{
              left: p.left,
              width: p.size,
              height: p.size,
              animationDuration: p.duration,
              animationDelay: p.delay,
            }}
          />
        ))}
      {kind === 'sand' &&
        particles.map((p) => (
          <span
            key={p.id}
            className="animate-sand absolute -left-24 h-[1px] w-28 bg-gradient-to-r from-transparent via-[rgba(232,178,96,0.52)] to-transparent"
            style={{
              top: p.top,
              animationDuration: p.duration,
              animationDelay: p.delay,
            }}
          />
        ))}
      {(kind === 'embers' || kind === 'mist') &&
        particles.map((p) => (
          <span
            key={p.id}
            className="animate-ember absolute bottom-0 rounded-full"
            style={{
              left: p.left,
              width: p.size,
              height: p.size,
              backgroundColor:
                kind === 'embers'
                  ? p.id % 2 === 0
                    ? 'rgba(246,142,68,0.82)'
                    : 'rgba(255,204,116,0.72)'
                  : `${accentHex}66`,
              animationDuration: p.duration,
              animationDelay: p.delay,
            }}
          />
        ))}
    </div>
  );
}

/**
 * Custom architectural silhouette artwork for missions that do not use one of the
 * 6 generated raster images, ensuring zero broken frames and distinct identity per mission.
 */
function ProceduralMissionBackdrop({ missionId, accentHex }: { missionId: number; accentHex: string }) {
  if (missionId === 5) {
    // Underground Sub-Level B4 bunker corridor
    return (
      <svg viewBox="0 0 1440 810" preserveAspectRatio="xMidYMid slice" className="w-full h-full opacity-55">
        <defs>
          <linearGradient id="m5_glow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accentHex} stopOpacity="0.28" />
            <stop offset="100%" stopColor="#090707" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="1440" height="810" fill="#0d090a" />
        <polygon points="0,0 440,260 440,540 0,810" fill="#181214" />
        <polygon points="1440,0 1000,260 1000,540 1440,810" fill="#181214" />
        <rect x="440" y="260" width="560" height="280" fill="#120d0e" stroke={accentHex} strokeOpacity="0.35" strokeWidth="2" />
        <line x1="720" y1="260" x2="720" y2="540" stroke="#2c2224" strokeWidth="6" />
        <rect x="520" y="280" width="400" height="12" fill={accentHex} fillOpacity="0.65" />
        <rect x="440" y="292" width="560" height="248" fill="url(#m5_glow)" />
        <polygon points="220,810 440,540 1000,540 1220,810" fill="#151011" />
        <line x1="720" y1="540" x2="720" y2="810" stroke={accentHex} strokeOpacity="0.3" strokeWidth="4" />
      </svg>
    );
  }
  if (missionId === 7) {
    // Rain-swept Old Town City skyline
    return (
      <svg viewBox="0 0 1440 810" preserveAspectRatio="xMidYMid slice" className="w-full h-full opacity-60">
        <rect x="0" y="0" width="1440" height="810" fill="#070a10" />
        <circle cx="960" cy="180" r="240" fill={accentHex} fillOpacity="0.12" />
        <path d="M0,810 L0,430 L120,430 L120,310 L210,310 L210,480 L300,480 L300,240 L430,240 L430,420 L540,420 L540,360 L690,360 L690,510 L790,510 L790,260 L940,260 L940,390 L1080,390 L1080,290 L1220,290 L1220,470 L1330,470 L1330,370 L1440,370 L1440,810 Z" fill="#0e1420" />
        <rect x="330" y="290" width="16" height="10" fill="#e2a442" fillOpacity="0.6" />
        <rect x="830" y="310" width="18" height="10" fill={accentHex} fillOpacity="0.65" />
        <rect x="870" y="310" width="18" height="10" fill={accentHex} fillOpacity="0.45" />
        <rect x="1120" y="340" width="16" height="10" fill="#e2a442" fillOpacity="0.55" />
        <rect x="0" y="640" width="1440" height="170" fill="#090d14" />
      </svg>
    );
  }
  if (missionId === 8) {
    // Foggy Naval Pier & Harbor Gantry Cranes
    return (
      <svg viewBox="0 0 1440 810" preserveAspectRatio="xMidYMid slice" className="w-full h-full opacity-58">
        <rect x="0" y="0" width="1440" height="810" fill="#060a0c" />
        <ellipse cx="900" cy="490" rx="540" ry="200" fill={accentHex} fillOpacity="0.14" />
        <line x1="360" y1="620" x2="360" y2="190" stroke="#182728" strokeWidth="18" />
        <line x1="250" y1="240" x2="660" y2="180" stroke="#1e3132" strokeWidth="14" />
        <line x1="1040" y1="620" x2="1040" y2="160" stroke="#182728" strokeWidth="22" />
        <line x1="860" y1="210" x2="1320" y2="150" stroke="#1e3132" strokeWidth="16" />
        <rect x="110" y="510" width="210" height="110" fill="#121e20" />
        <rect x="520" y="540" width="380" height="80" fill="#142324" />
        <rect x="0" y="620" width="1440" height="190" fill="#081012" />
        <line x1="0" y1="620" x2="1440" y2="620" stroke={accentHex} strokeOpacity="0.35" strokeWidth="2" />
      </svg>
    );
  }
  if (missionId === 9) {
    // Valengrad Citadel Storm HQ
    return (
      <svg viewBox="0 0 1440 810" preserveAspectRatio="xMidYMid slice" className="w-full h-full opacity-60">
        <rect x="0" y="0" width="1440" height="810" fill="#080a0d" />
        <polygon points="720,90 500,320 940,320" fill={accentHex} fillOpacity="0.09" />
        <rect x="460" y="290" width="520" height="360" fill="#12161b" />
        <rect x="330" y="380" width="150" height="270" fill="#0f1216" />
        <rect x="960" y="380" width="150" height="270" fill="#0f1216" />
        <rect x="650" y="180" width="140" height="120" fill="#14181e" />
        <rect x="665" y="450" width="110" height="200" fill="#090b0d" stroke={accentHex} strokeOpacity="0.45" strokeWidth="2" />
        <line x1="720" y1="180" x2="720" y2="95" stroke={accentHex} strokeWidth="3" strokeOpacity="0.65" />
        <rect x="0" y="650" width="1440" height="160" fill="#07090b" />
      </svg>
    );
  }
  // Firing range / fallback
  return (
    <svg viewBox="0 0 1440 810" preserveAspectRatio="xMidYMid slice" className="w-full h-full opacity-50">
      <rect x="0" y="0" width="1440" height="810" fill="#080b0b" />
      <line x1="0" y1="540" x2="1440" y2="540" stroke={accentHex} strokeOpacity="0.3" strokeWidth="2" />
      {[360, 560, 720, 880, 1080].map((cx, i) => (
        <g key={cx} opacity={0.35 + (i % 2) * 0.2}>
          <circle cx={cx} cy={470} r={18} fill="none" stroke={accentHex} strokeWidth="2" />
          <rect x={cx - 26} y={494} width={52} height={46} fill="none" stroke={accentHex} strokeWidth="2" />
        </g>
      ))}
    </svg>
  );
}

/**
 * STAGE 2 — Initial Startup Loading Screen rendered over the live 3D battlefield
 * (soldier, rotating helicopters, drifting smoke, embers, wide establishing sweep).
 */
export function StartupLoadingScreen({
  progress,
  stageIndex,
  totalStages,
  stageLabel,
  statusText,
  bindings,
  isTouch = false,
  sceneReady = false,
  lowPower = false,
  warnings = [],
  error = null,
  onRetry,
  onContinueFallback,
}: {
  progress: number;
  stageIndex: number;
  totalStages: number;
  stageLabel: string;
  statusText: string;
  bindings: KeyBindings;
  isTouch?: boolean;
  sceneReady?: boolean;
  lowPower?: boolean;
  warnings?: string[];
  error?: LoadingErrorInfo | null;
  onRetry?: () => void;
  onContinueFallback?: () => void;
}) {
  const tips = useMemo(() => getGameplayTips(bindings, isTouch), [bindings, isTouch]);
  const [tipIdx, setTipIdx] = useState(() => pickRandomTipIndex(tips.length));

  useEffect(() => {
    const id = window.setInterval(() => {
      setTipIdx((prev) => (prev + 1) % tips.length);
    }, 3400);
    return () => window.clearInterval(id);
  }, [tips.length]);

  const activeTip = tips[tipIdx % tips.length];
  const pct = Math.round(Math.min(100, Math.max(0, progress)));

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden px-6 py-6 sm:px-12 sm:py-9 lg:px-16 lg:py-11 select-none"
      style={{
        background: sceneReady
          ? 'linear-gradient(180deg, rgba(4,6,7,0.72) 0%, rgba(5,7,8,0.18) 38%, rgba(5,7,8,0.34) 64%, rgba(4,6,7,0.92) 100%)'
          : 'radial-gradient(ellipse 76% 58% at 60% 42%, rgba(52, 72, 54, 0.34) 0%, rgba(10, 14, 15, 0.96) 62%, #040607 100%)',
      }}
    >
      {/* Subtle atmospheric particles while the 3D scene warms up */}
      {!sceneReady && <BiomeAtmosphere kind="embers" accentHex="#8dc46a" lowPower={lowPower} />}

      {/* Top identity row */}
      <header className="relative z-10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <TeamHirusaEmblem size={30} />
          <span className="text-[11px] font-mono-num tracking-[0.28em] text-[#c7cfc6] uppercase whitespace-nowrap">
            Team Hirusa
          </span>
        </div>
        <span className="text-[11px] font-mono-num tracking-[0.2em] text-[#9aa59d] uppercase whitespace-nowrap">
          Stage {Math.min(Math.max(1, stageIndex), totalStages)} / {totalStages}
        </span>
      </header>

      {/* Center / Left masthead letting the live 3D soldier & helicopters shine */}
      <div className="relative z-10 my-auto max-w-2xl">
        <div className="text-[11px] font-mono-num tracking-[0.34em] text-[#e2a442] uppercase">
          Tactical FPS Campaign
        </div>
        <h1 className="mt-2 font-display text-[clamp(3.2rem,8.4vw,6.8rem)] font-bold tracking-[0.1em] text-[#f3f6f2] leading-[0.88] black-vector-title uppercase">
          BLACK VECTOR
        </h1>
        <p className="mt-3 text-xs sm:text-sm text-[#bcc5bc] max-w-md leading-relaxed">
          Preparing battlefield environments, weapons, tactical AI, physics, and audio systems.
        </p>
      </div>

      {/* Bottom AAA console-style progress bar + rotating gameplay tip */}
      <footer className="relative z-10 flex flex-col gap-4">
        {/* Rotating Tip */}
        {!error && activeTip && (
          <div className="flex flex-col sm:flex-row sm:items-baseline gap-1.5 sm:gap-3 text-xs sm:text-[13px] max-w-2xl">
            <span className="font-mono-num tracking-[0.2em] text-[#e2a442] font-semibold shrink-0">
              {activeTip.code}
            </span>
            <span className="text-[#dce2dc] leading-snug">{activeTip.text}</span>
          </div>
        )}

        {/* Progress Track */}
        <div className="w-full">
          <div className="flex items-end justify-between gap-4 mb-2">
            <div className="min-w-0">
              <div className="font-display text-lg sm:text-xl tracking-[0.12em] text-[#f1f4f0] uppercase truncate">
                {error ? 'Initialization Error' : stageLabel}
              </div>
              <div className="text-[11px] font-mono-num text-[#98a49a] truncate">
                {error ? error.resource : statusText}
              </div>
            </div>
            <div className="font-display text-3xl sm:text-4xl font-bold tabular-nums text-[#eef2ed] leading-none shrink-0">
              {pct}%
            </div>
          </div>

          <div className="relative h-[4px] w-full bg-[rgba(154,168,152,0.22)] overflow-hidden">
            <div
              className="h-full transition-[width] duration-200 ease-out relative overflow-hidden"
              style={{
                width: `${pct}%`,
                backgroundColor: error ? '#de564b' : '#8dc46a',
              }}
            >
              {!error && pct < 100 && (
                <div
                  aria-hidden="true"
                  className="animate-progress-sheen absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/55 to-transparent"
                />
              )}
            </div>
          </div>

          {/* Segmented stage markers */}
          <div className="mt-2 grid gap-1" style={{ gridTemplateColumns: `repeat(${totalStages}, minmax(0, 1fr))` }}>
            {Array.from({ length: totalStages }, (_, idx) => {
              const stepNum = idx + 1;
              const filled = stepNum < stageIndex || pct === 100;
              const current = stepNum === stageIndex && pct < 100;
              return (
                <div
                  key={stepNum}
                  className="h-[2px] transition-colors duration-200"
                  style={{
                    backgroundColor: error && current
                      ? '#de564b'
                      : filled
                        ? '#8dc46a'
                        : current
                          ? '#e2a442'
                          : 'rgba(154,168,152,0.18)',
                  }}
                />
              );
            })}
          </div>

          {warnings.length > 0 && !error && (
            <div className="mt-2 text-[11px] font-mono-num text-[#d8b068]">
              Fallback active: {warnings[warnings.length - 1]}
            </div>
          )}
        </div>
      </footer>

      {/* Error Recovery Modal */}
      {error && (
        <div
          className="fixed inset-0 z-[75] bg-[rgba(5,7,8,0.92)] flex items-center justify-center p-6"
          role="alertdialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-[#101314] border border-[rgba(222,86,75,0.5)] p-7 rounded-sm">
            <div className="flex items-center gap-2 text-[#de564b] text-xs font-mono-num tracking-[0.2em] uppercase">
              <AlertTriangle size={15} />
              <span>Startup Loading Failed</span>
            </div>
            <h2 className="mt-2 font-display text-3xl font-bold text-[#f1f4f0] uppercase">
              {error.resource}
            </h2>
            <p className="mt-2 text-sm text-[#bcc5bc] leading-relaxed">{error.detail}</p>
            <div className="mt-6 flex flex-col gap-2.5">
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="w-full py-2.5 bg-[#8dc46a] hover:bg-[#9fd47d] text-[#090c0a] font-display text-sm font-bold tracking-[0.14em] uppercase rounded-sm cursor-pointer flex items-center justify-center gap-2"
                >
                  <RotateCcw size={15} /> Retry Initialization
                </button>
              )}
              {error.recoverable && onContinueFallback && (
                <button
                  type="button"
                  onClick={onContinueFallback}
                  className="w-full py-2.5 bg-[rgba(24,30,29,0.9)] border border-[rgba(154,168,152,0.3)] hover:border-[#8dc46a] text-[#eef2ed] font-display text-sm tracking-[0.14em] uppercase rounded-sm cursor-pointer"
                >
                  Continue with Safe Fallback
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Mission-Specific Full-Screen AAA Loading Screen with unique artwork/atmosphere,
 * loadout & objective dossier, mission-specific tip, real progress, and error recovery.
 */
export function MissionLoadingScreen({
  mission,
  difficulty,
  loadout,
  bindings,
  progress,
  stageIndex,
  totalStages,
  stageLabel,
  statusText,
  isTouch = false,
  lowPower = false,
  error = null,
  onRetry,
  onReturnMenu,
}: {
  mission: MissionDef;
  difficulty: DifficultyId;
  loadout: LoadoutConfig;
  bindings: KeyBindings;
  progress: number;
  stageIndex: number;
  totalStages: number;
  stageLabel: string;
  statusText: string;
  isTouch?: boolean;
  lowPower?: boolean;
  error?: LoadingErrorInfo | null;
  onRetry?: () => void;
  onReturnMenu?: () => void;
}) {
  const artwork = getMissionArtwork(mission);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [mission.id]);

  const tips = useMemo(() => getGameplayTips(bindings, isTouch), [bindings, isTouch]);
  const [tipIdx, setTipIdx] = useState(() => pickRandomTipIndex(tips.length, mission.id + Date.now()));
  useEffect(() => {
    const id = window.setInterval(() => {
      setTipIdx((prev) => (prev + 1) % tips.length);
    }, 3800);
    return () => window.clearInterval(id);
  }, [tips.length]);

  const pct = Math.round(Math.min(100, Math.max(0, progress)));
  const primaryWeapon = WEAPONS[loadout.primary];
  const diffCfg = DIFFICULTY_CONFIGS[difficulty];
  const suppressorLabel = loadout.suppressor ? 'Suppressed' : 'Standard Barrel';
  const optic = OPTIC_CONFIGS[loadout.optic];
  const gadget = GADGET_CONFIGS[loadout.gadget];
  const missionTip = MISSION_SPECIFIC_TIPS[mission.id] ?? tips[tipIdx % tips.length].text;
  const mainObjective = mission.objectives[0];
  const missionLabel =
    mission.id === -1
      ? 'SANDBOX RANGE'
      : mission.id === 0
        ? 'TRAINING COURSE'
        : `MISSION ${String(mission.id).padStart(2, '0')}`;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden select-none bg-[#050708]"
      style={{ background: artwork.bgGradient }}
    >
      {/* Full-bleed mission artwork with subtle Ken Burns drift (or bespoke architectural SVG) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        {artwork.imageUrl && !imgFailed ? (
          <img
            src={artwork.imageUrl}
            alt={mission.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`w-full h-full object-cover ${lowPower ? '' : 'animate-ken-burns'}`}
          />
        ) : (
          <ProceduralMissionBackdrop missionId={mission.id} accentHex={artwork.accentHex} />
        )}
      </div>

      {/* Measured contrast scrim ensuring crisp legibility across all lighting frames */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'linear-gradient(100deg, rgba(5,7,8,0.88) 0%, rgba(5,7,8,0.56) 46%, rgba(5,7,8,0.28) 100%), linear-gradient(180deg, rgba(5,7,8,0.72) 0%, rgba(5,7,8,0.12) 34%, rgba(5,7,8,0.28) 62%, rgba(5,7,8,0.95) 100%)',
        }}
      />

      {/* Biome-specific atmospheric particles */}
      <BiomeAtmosphere kind={artwork.atmosphere} accentHex={artwork.accentHex} lowPower={lowPower} />

      {/* Top row: Mission classification & difficulty */}
      <header className="relative z-10 flex items-center justify-between gap-4 px-6 pt-6 sm:px-12 sm:pt-9 lg:px-16">
        <div className="flex items-center gap-3 text-[11px] font-mono-num tracking-[0.22em] text-[#dce2dc] uppercase min-w-0">
          <span style={{ color: artwork.accentHex }} className="font-semibold shrink-0">
            {missionLabel}
          </span>
          <span aria-hidden="true" className="text-[#69746b]">·</span>
          <span className="truncate">{mission.operation}</span>
        </div>
        <div className="hidden sm:flex items-center gap-2 text-[11px] font-mono-num tracking-[0.18em] text-[#c7cfc6] uppercase shrink-0">
          <Shield size={13} style={{ color: artwork.accentHex }} />
          <span>{diffCfg.label}</span>
          <span aria-hidden="true" className="text-[#69746b]">·</span>
          <span>{mission.difficulty}</span>
        </div>
      </header>

      {/* Middle: Mission Title, Location, Objective & Loadout Dossier */}
      <main className="relative z-10 my-auto px-6 sm:px-12 lg:px-16 max-w-5xl">
        <div className="text-[11px] sm:text-xs font-mono-num tracking-[0.22em] text-[#d5dcd5] uppercase">
          Location: {mission.location}
        </div>
        <h1 className="mt-1.5 font-display text-[clamp(2.8rem,7.2vw,5.8rem)] font-bold tracking-[0.08em] text-[#f5f7f4] leading-[0.9] uppercase">
          {mission.title}
        </h1>
        <div className="mt-2 text-xs font-mono-num tracking-[0.14em] text-[#b4beb5]">
          {mission.timeOfDay}
        </div>

        {/* Clean hairline dossier grid: Main Objective & Selected Equipment */}
        <div className="mt-7 grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-[rgba(220,230,220,0.18)] max-w-3xl">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-mono-num tracking-[0.22em] uppercase" style={{ color: artwork.accentHex }}>
              <Crosshair size={12} />
              <span>Primary Objective</span>
            </div>
            <div className="mt-1.5 font-display text-xl sm:text-2xl font-semibold text-[#f1f4f0] tracking-[0.04em]">
              {mainObjective?.label ?? 'Complete Mission Objectives'}
            </div>
            {mainObjective?.detail && (
              <p className="mt-1 text-xs text-[#c2cbc2] leading-relaxed">{mainObjective.detail}</p>
            )}
          </div>

          <div>
            <div className="text-[10px] font-mono-num tracking-[0.22em] text-[#e2a442] uppercase">
              Deployed Equipment
            </div>
            <div className="mt-1.5 font-display text-xl sm:text-2xl font-semibold text-[#f1f4f0] tracking-[0.04em]">
              {primaryWeapon?.name ?? 'M4 Tactical'}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono-num text-[#b9c2b9]">
              <span>{suppressorLabel}</span>
              <span aria-hidden="true" className="text-[#69746b]">·</span>
              <span>{optic.label}</span>
              <span aria-hidden="true" className="text-[#69746b]">·</span>
              <span>{gadget.label}</span>
            </div>
          </div>
        </div>
      </main>

      {/* Bottom: Mission-Specific Tip + Real Asynchronous Loading Progress Bar */}
      <footer className="relative z-10 px-6 pb-6 sm:px-12 sm:pb-9 lg:px-16 lg:pb-11 flex flex-col gap-4">
        {!error && (
          <div className="flex flex-col sm:flex-row sm:items-baseline gap-1.5 sm:gap-3 text-xs sm:text-[13px] max-w-3xl">
            <span className="font-mono-num tracking-[0.18em] font-semibold shrink-0 uppercase" style={{ color: artwork.accentHex }}>
              Field Note
            </span>
            <span className="text-[#e1e6e1] leading-snug">{missionTip}</span>
          </div>
        )}

        <div className="w-full">
          <div className="flex items-end justify-between gap-4 mb-2">
            <div className="min-w-0">
              <div className="font-display text-lg sm:text-xl tracking-[0.12em] text-[#f1f4f0] uppercase truncate">
                {error ? 'Mission Load Failed' : stageLabel}
              </div>
              <div className="text-[11px] font-mono-num text-[#aeb8af] truncate">
                {error ? error.resource : statusText}
                {!error && ` · Step ${Math.min(Math.max(1, stageIndex), totalStages)}/${totalStages}`}
              </div>
            </div>
            <div className="font-display text-3xl sm:text-4xl font-bold tabular-nums text-[#eef2ed] leading-none shrink-0">
              {pct}%
            </div>
          </div>

          <div className="relative h-[4px] w-full bg-[rgba(220,230,220,0.2)] overflow-hidden">
            <div
              className="h-full transition-[width] duration-200 ease-out relative overflow-hidden"
              style={{
                width: `${pct}%`,
                backgroundColor: error ? '#de564b' : artwork.accentHex,
              }}
            >
              {!error && pct < 100 && (
                <div
                  aria-hidden="true"
                  className="animate-progress-sheen absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/55 to-transparent"
                />
              )}
            </div>
          </div>
        </div>
      </footer>

      {/* Mission Load Error & Safe Recovery */}
      {error && (
        <div
          className="fixed inset-0 z-[75] bg-[rgba(5,7,8,0.92)] flex items-center justify-center p-6"
          role="alertdialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-[#101314] border border-[rgba(222,86,75,0.5)] p-7 rounded-sm">
            <div className="flex items-center gap-2 text-[#de564b] text-xs font-mono-num tracking-[0.2em] uppercase">
              <AlertTriangle size={15} />
              <span>Mission Resource Error</span>
            </div>
            <h2 className="mt-2 font-display text-3xl font-bold text-[#f1f4f0] uppercase">
              {error.resource}
            </h2>
            <p className="mt-2 text-sm text-[#bcc5bc] leading-relaxed">{error.detail}</p>
            <div className="mt-6 flex flex-col gap-2.5">
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="w-full py-2.5 bg-[#8dc46a] hover:bg-[#9fd47d] text-[#090c0a] font-display text-sm font-bold tracking-[0.14em] uppercase rounded-sm cursor-pointer flex items-center justify-center gap-2"
                >
                  <RotateCcw size={15} /> Retry Mission Load
                </button>
              )}
              {onReturnMenu && (
                <button
                  type="button"
                  onClick={onReturnMenu}
                  className="w-full py-2.5 bg-[rgba(24,30,29,0.9)] border border-[rgba(154,168,152,0.3)] hover:border-[#8dc46a] text-[#eef2ed] font-display text-sm tracking-[0.14em] uppercase rounded-sm cursor-pointer flex items-center justify-center gap-2"
                >
                  <ArrowLeft size={15} /> Return to Main Menu
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
