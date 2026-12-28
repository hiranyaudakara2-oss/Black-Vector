import React from 'react';
import { KeyBindings, formatKeyLabel } from '../systems/controls';
import { MissionDef, MissionResultSummary, SaveData } from '../systems/types';
import { getTotalStars } from '../systems/save';
import { StarRating, TacticalButton, TeamHirusaEmblem, formatTime } from './components';

export function LoadingScreen({
  progress,
  message,
  stageIndex = 0,
  totalStages = 10,
}: {
  progress: number;
  message: string;
  stageIndex?: number;
  totalStages?: number;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-[#050607] flex flex-col items-center justify-center p-6 sm:p-8 tactical-grid-bg overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 48% at 50% 42%, rgba(141, 196, 106, 0.1) 0%, rgba(226, 164, 66, 0.05) 38%, rgba(5, 6, 7, 1) 100%)',
        }}
      />
      <div className="relative z-10 flex flex-col items-center max-w-lg w-full text-center">
        <TeamHirusaEmblem size={64} />
        <div className="mt-4 text-[10px] sm:text-[11px] font-mono-num tracking-[0.34em] text-[#a7b2a9] uppercase">
          A Team Hirusa Production
        </div>
        <h1 className="mt-2 font-display text-5xl sm:text-6xl md:text-7xl font-bold tracking-[0.14em] text-[#eef2ed] black-vector-title leading-none">
          BLACK VECTOR
        </h1>
        <div className="mt-2 text-[11px] font-mono-num tracking-[0.28em] text-[#e2a442] uppercase">
          Tactical FPS Campaign
        </div>

        <div className="mt-10 w-full">
          <div className="h-[3px] w-full bg-[rgba(154,168,152,0.2)] overflow-hidden">
            <div
              className="h-full bg-[#8dc46a] transition-all duration-200"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 text-xs font-mono-num text-[#9aa39b]">
            <span className="truncate">{message}</span>
            <span className="text-[#eef2ed] shrink-0">{Math.round(progress)}%</span>
          </div>
          {stageIndex > 0 && (
            <div className="mt-1.5 text-[10px] font-mono-num tracking-[0.16em] text-[#6d7870] uppercase">
              Stage {Math.min(stageIndex, totalStages)} / {totalStages}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function BriefingOverlay({
  mission,
  bindings,
  onStart,
  onBack,
  onSkipTraining,
}: {
  mission: MissionDef;
  bindings: KeyBindings;
  onStart: () => void;
  onBack: () => void;
  onSkipTraining?: () => void;
}) {
  const k = (a: keyof KeyBindings) => formatKeyLabel(bindings[a]);
  const isTraining = mission.id === 0;

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col justify-end p-8 md:p-14"
      style={{
        background:
          'linear-gradient(0deg, rgba(8,10,11,0.96) 0%, rgba(8,10,11,0.78) 46%, rgba(8,10,11,0.22) 100%)',
      }}
    >
      <div className="max-w-4xl animate-fade-in">
        <div className="text-xs font-mono-num tracking-[0.22em] text-[#e2a442] uppercase">
          {mission.operation} · {mission.location} · {mission.timeOfDay}
        </div>
        <h2 className="font-display text-5xl md:text-6xl font-bold text-[#eef2ed] mt-1">
          {mission.title}
        </h2>
        <p className="mt-3 text-sm md:text-base text-[#c7cfc6] leading-relaxed max-w-2xl">
          {mission.briefing}
        </p>

        {/* Briefing Details Grid */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3 bg-[rgba(14,18,19,0.9)] border border-[rgba(154,168,152,0.2)] rounded-sm">
            <div className="text-[10px] font-mono-num tracking-[0.16em] text-[#8dc46a] uppercase mb-1">
              Available Weapons
            </div>
            <div className="text-[#dce3db] leading-snug">
              M4A1 · SCAR-H · MP7 · M870 Shotgun · M24 Sniper · P226
            </div>
          </div>

          <div className="p-3 bg-[rgba(14,18,19,0.9)] border border-[rgba(154,168,152,0.2)] rounded-sm">
            <div className="text-[10px] font-mono-num tracking-[0.16em] text-[#e2a442] uppercase mb-1">
              Starting Equipment
            </div>
            <div className="text-[#dce3db] leading-snug">
              3× Frag Grenade · 1× Small Medkit · 50 Armor
            </div>
          </div>

          <div className="p-3 bg-[rgba(14,18,19,0.9)] border border-[rgba(154,168,152,0.2)] rounded-sm">
            <div className="text-[10px] font-mono-num tracking-[0.16em] text-[#45c4f9] uppercase mb-1">
              Special Instructions
            </div>
            <div className="text-[#dce3db] leading-snug">{mission.intelNote}</div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1.5 text-xs font-mono-num text-[#8dc46a]">
          {mission.objectives.map((o, i) => (
            <span key={o.id}>
              {String(i + 1).padStart(2, '0')} {o.label}
            </span>
          ))}
        </div>

        <div className="mt-3 text-[11px] font-mono-num text-[#9aa39b]">
          Controls: {k('forward')}{k('left')}{k('backward')}{k('right')} Move · {k('sprint')} Sprint · {k('jump')} Jump · {k('crouch')} Crouch · {k('reload')} Reload · {k('grenade')} Grenade · {k('heal')} Heal · {k('interact')} Interact · {k('radar')} Radar
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <TacticalButton variant="primary" onClick={onStart}>
            {isTraining ? 'Start Training' : 'Begin Mission'}
          </TacticalButton>
          {isTraining && onSkipTraining && (
            <TacticalButton variant="secondary" onClick={onSkipTraining}>
              Skip Training → OP-01
            </TacticalButton>
          )}
          <TacticalButton variant="ghost" onClick={onBack}>
            Cancel
          </TacticalButton>
        </div>
      </div>
    </div>
  );
}

export function PauseMenu({
  mission,
  onResume,
  onRestart,
  onHowToPlay,
  onSettings,
  onMainMenu,
}: {
  mission: MissionDef;
  onResume: () => void;
  onRestart: () => void;
  onHowToPlay: () => void;
  onSettings: () => void;
  onMainMenu: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 bg-[rgba(7,9,10,0.84)] flex items-center justify-center p-6">
      <div className="w-full max-w-lg bg-[rgba(15,18,19,0.98)] border border-[rgba(154,168,152,0.24)] p-8 rounded-sm animate-fade-in">
        <div className="text-[11px] font-mono-num tracking-[0.2em] text-[#e2a442] uppercase">
          Mission Paused · {mission.code}
        </div>
        <h2 className="font-display text-4xl font-bold text-[#eef2ed] mt-1">{mission.title}</h2>

        <div className="mt-5 py-4 border-y border-[rgba(154,168,152,0.14)]">
          <div className="text-[11px] tracking-[0.16em] text-[#8dc46a] uppercase font-display mb-2">
            Mission Objectives
          </div>
          <ul className="flex flex-col gap-1.5 text-sm text-[#c4ccc3]">
            {mission.objectives.map((o, i) => (
              <li key={o.id} className="flex gap-2.5">
                <span className="font-mono-num text-[#8dc46a]">0{i + 1}</span>
                <span>{o.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <TacticalButton variant="primary" onClick={onResume} className="w-full">
            Resume Game
          </TacticalButton>
          <TacticalButton variant="secondary" onClick={onHowToPlay} className="w-full">
            Control Help / How to Play
          </TacticalButton>
          <TacticalButton variant="secondary" onClick={onRestart} className="w-full">
            Restart {mission.id === 0 ? 'Training' : 'Mission'}
          </TacticalButton>
          <TacticalButton variant="secondary" onClick={onSettings} className="w-full">
            Settings & Controls
          </TacticalButton>
          <TacticalButton variant="danger" onClick={onMainMenu} className="w-full">
            Return to Main Menu
          </TacticalButton>
        </div>
      </div>
    </div>
  );
}

export function MissionCompleteOverlay({
  result,
  onNext,
  onReplay,
  onMenu,
}: {
  result: MissionResultSummary;
  onNext: () => void;
  onReplay: () => void;
  onMenu: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 bg-[rgba(7,9,10,0.9)] flex items-center justify-center p-6">
      <div className="w-full max-w-xl bg-[rgba(15,19,17,0.98)] border border-[rgba(141,196,106,0.4)] p-8 rounded-sm animate-fade-in text-center">
        <div className="text-xs font-mono-num tracking-[0.26em] text-[#8dc46a] uppercase">
          Mission Completed
        </div>
        <h2 className="font-display text-5xl font-bold text-[#eef2ed] mt-1">
          {result.missionTitle}
        </h2>
        <div className="mt-3 flex justify-center">
          <StarRating stars={result.stars} size={26} />
        </div>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          {[
            ['Time', formatTime(result.time)],
            ['Kills', String(result.kills)],
            ['Accuracy', `${result.accuracy}%`],
            ['Rating', result.rating],
          ].map(([label, val]) => (
            <div
              key={label}
              className="py-3 px-2 bg-[rgba(255,255,255,0.03)] border border-[rgba(154,168,152,0.14)]"
            >
              <div className="text-[10px] tracking-[0.14em] text-[#9aa39b] uppercase">{label}</div>
              <div className="font-mono-num text-xl font-bold text-[#eef2ed] mt-0.5">{val}</div>
            </div>
          ))}
        </div>

        <div className="mt-4 text-xs font-mono-num text-[#e2a442]">
          +{result.xpEarned} XP Earned · Headshots {result.headshots} · Score {result.score}
          {result.intelTotal ? ` · Intel ${result.intelCollected ?? 0}/${result.intelTotal}` : ''}
          {result.unlockedNext && ' · Next Operation Unlocked'}
        </div>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          {!result.isFinalMission && (
            <TacticalButton variant="primary" onClick={onNext}>
              Next Mission
            </TacticalButton>
          )}
          <TacticalButton variant="secondary" onClick={onReplay}>
            Replay Mission
          </TacticalButton>
          <TacticalButton variant="ghost" onClick={onMenu}>
            Main Menu
          </TacticalButton>
        </div>
      </div>
    </div>
  );
}

export function CampaignCompleteOverlay({
  save,
  onMenu,
}: {
  save: SaveData;
  onMenu: () => void;
}) {
  const acc =
    save.totalShotsFired > 0
      ? Math.round((save.totalShotsHit / save.totalShotsFired) * 100)
      : 100;
  return (
    <div className="fixed inset-0 z-50 bg-[#050708] tactical-grid-bg flex items-center justify-center p-8">
      <div className="max-w-2xl w-full text-center animate-fade-in">
        <div className="flex justify-center mb-5">
          <TeamHirusaEmblem size={68} />
        </div>
        <div className="text-xs font-mono-num tracking-[0.3em] text-[#e2a442] uppercase">
          Mission Completed
        </div>
        <h1 className="font-display text-6xl md:text-8xl font-bold tracking-[0.08em] text-[#eef2ed] black-vector-title mt-1">
          BLACK VECTOR
        </h1>
        <div className="text-lg font-display tracking-[0.26em] text-[#8dc46a] uppercase mt-1">
          Campaign Finished · A Team Hirusa Production
        </div>

        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            ['Total Kills', String(save.totalKills)],
            ['Headshots', String(save.totalHeadshots)],
            ['Accuracy', `${acc}%`],
            ['Stars', `${getTotalStars(save)}/30`],
          ].map(([k, v]) => (
            <div
              key={k}
              className="p-4 bg-[rgba(18,22,21,0.92)] border border-[rgba(141,196,106,0.28)]"
            >
              <div className="text-[10px] tracking-[0.14em] text-[#9aa39b] uppercase">{k}</div>
              <div className="font-mono-num text-2xl font-bold text-[#eef2ed] mt-1">{v}</div>
            </div>
          ))}
        </div>

        <div className="mt-4 text-xs font-mono-num text-[#9aa39b]">
          Total Experience: {save.totalXP} XP · Play Time: {formatTime(save.totalPlayTime)}
        </div>

        <div className="mt-8">
          <TacticalButton variant="primary" onClick={onMenu}>
            Return to Main Menu
          </TacticalButton>
        </div>
      </div>
    </div>
  );
}

export function GameOverOverlay({
  hasCheckpoint,
  onCheckpoint,
  onRestart,
  onMenu,
}: {
  hasCheckpoint: boolean;
  onCheckpoint: () => void;
  onRestart: () => void;
  onMenu: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 bg-[rgba(14,5,5,0.88)] flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-[rgba(16,12,12,0.98)] border border-[rgba(222,86,75,0.45)] p-8 text-center rounded-sm animate-fade-in">
        <div className="text-xs font-mono-num tracking-[0.26em] text-[#de564b] uppercase">
          Operator Down
        </div>
        <h2 className="font-display text-5xl font-bold text-[#eef2ed] mt-1">Mission Failed</h2>
        <p className="mt-3 text-sm text-[#b2bab2]">
          Regroup and re-enter the operation zone.
        </p>

        <div className="mt-7 flex flex-col gap-2.5">
          {hasCheckpoint && (
            <TacticalButton variant="primary" onClick={onCheckpoint} className="w-full">
              Resume from Checkpoint
            </TacticalButton>
          )}
          <TacticalButton variant={hasCheckpoint ? 'secondary' : 'primary'} onClick={onRestart} className="w-full">
            Restart Mission
          </TacticalButton>
          <TacticalButton variant="ghost" onClick={onMenu} className="w-full">
            Return to Main Menu
          </TacticalButton>
        </div>
      </div>
    </div>
  );
}

export function CreditsOverlay({ onBack }: { onBack: () => void }) {
  return (
    <div className="fixed inset-0 z-40 bg-[rgba(7,9,10,0.96)] flex items-center justify-center p-8">
      <div className="max-w-lg w-full text-center animate-fade-in">
        <div className="flex justify-center mb-4">
          <TeamHirusaEmblem size={54} />
        </div>
        <h2 className="font-display text-5xl font-bold tracking-[0.08em] text-[#eef2ed]">
          BLACK VECTOR
        </h2>
        <p className="text-xs font-mono-num tracking-[0.2em] text-[#8dc46a] uppercase mt-1">
          Tactical 3D FPS Campaign
        </p>

        <div className="mt-8 flex flex-col gap-4 text-sm text-[#b2bab2]">
          <div>
            <div className="text-[11px] uppercase tracking-[0.16em] text-[#7c857e]">
              Engine & Physics
            </div>
            <div>Three.js WebGL · Rapier 3D Physics · Procedural PBR Pipeline</div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-[0.16em] text-[#7c857e]">
              Audio Design
            </div>
            <div>Web Audio API 3D Positional Foley & Dynamic Soundscape</div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-[0.16em] text-[#7c857e]">
              Campaign
            </div>
            <div>10 Story-Driven Operations · Intelligent 7-State Tactical AI</div>
          </div>
        </div>

        <div className="mt-9">
          <TacticalButton variant="primary" onClick={onBack}>
            Back to Menu
          </TacticalButton>
        </div>
      </div>
    </div>
  );
}

export function ExitOverlay({ onReturn }: { onReturn: () => void }) {
  return (
    <div className="fixed inset-0 z-50 bg-[#050607] flex items-center justify-center p-8">
      <div className="text-center max-w-md animate-fade-in">
        <div className="flex justify-center mb-4">
          <TeamHirusaEmblem size={52} />
        </div>
        <div className="text-[11px] font-mono-num tracking-[0.26em] text-[#8dc46a] uppercase">
          Black Vector · Team Hirusa
        </div>
        <h2 className="mt-2 font-display text-4xl font-bold text-[#eef2ed]">Session Terminated</h2>
        <p className="mt-2 text-sm text-[#9aa39b]">
          Your campaign progress has been saved locally. You may close this browser tab or return
          to the main menu.
        </p>
        <div className="mt-6">
          <TacticalButton variant="primary" onClick={onReturn}>
            Return to Main Menu
          </TacticalButton>
        </div>
      </div>
    </div>
  );
}
