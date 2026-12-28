import React from 'react';
import { Volume2, VolumeX, Shield, Crosshair, Heart, Bomb, BriefcaseMedical, HelpCircle, CheckCircle2, Pause } from 'lucide-react';
import { KeyBindings, formatKeyLabel } from '../systems/controls';
import { HudSnapshot } from '../systems/types';
import { WEAPON_ORDER, WEAPONS } from '../systems/weapons';
import { formatTime } from './components';
import { CinematicOverlay } from './CinematicOverlay';
import { RadioHud } from './RadioHud';
import { TacticalMinimap } from './TacticalMinimap';
import { HackingModal } from './HackingModal';
import { AlarmShutdownModal } from './AlarmShutdownModal';

export function Hud({
  hud,
  bindings,
  onToggleMute,
  onOpenControlHelp,
  onPause,
  onRequestLock,
  onZoomIn,
  onZoomOut,
  onRadarScan,
  onStartCampaignFromTraining,
  onSkipTraining,
  onSkipCinematic,
  onHackKey,
  onHackSuccess,
  onHackFail,
  onAlarmBreaker,
  onAlarmDisable,
  onAbortSpecOps,
  isTouch = false,
}: {
  hud: HudSnapshot;
  bindings: KeyBindings;
  onToggleMute: () => void;
  onOpenControlHelp: () => void;
  onPause?: () => void;
  onRequestLock: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onRadarScan: () => void;
  onStartCampaignFromTraining?: () => void;
  onSkipTraining?: () => void;
  onSkipCinematic?: () => void;
  onHackKey?: (pitch?: number) => void;
  onHackSuccess?: () => void;
  onHackFail?: () => void;
  onAlarmBreaker?: () => void;
  onAlarmDisable?: () => void;
  onAbortSpecOps?: () => void;
  isTouch?: boolean;
}) {
  if (hud.cinematic?.active) {
    return (
      <CinematicOverlay
        cinematic={hud.cinematic}
        onSkip={() => onSkipCinematic?.()}
      />
    );
  }
  const k = (a: keyof KeyBindings) => formatKeyLabel(bindings[a]);
  const hpPct = Math.max(0, Math.min(100, (hud.health / hud.maxHealth) * 100));
  const arPct = Math.max(0, Math.min(100, (hud.armor / hud.maxArmor) * 100));
  const stamPct = Math.max(0, Math.min(100, hud.stamina));
  const totalMedkits = hud.medkitsSmall + hud.medkitsStandard + hud.medkitsAdvanced;
  const cardinal =
    hud.compassDeg >= 337 || hud.compassDeg < 23
      ? 'N'
      : hud.compassDeg < 68
        ? 'NE'
        : hud.compassDeg < 113
          ? 'E'
          : hud.compassDeg < 158
            ? 'SE'
            : hud.compassDeg < 203
              ? 'S'
              : hud.compassDeg < 248
                ? 'SW'
                : hud.compassDeg < 293
                  ? 'W'
                  : 'NW';

  const lowHealth = hud.health <= 30;
  const spread = Math.max(4, Math.min(28, hud.spreadPx));

  return (
    <div className="fixed inset-0 pointer-events-none z-20 overflow-hidden select-none">
      {/* Night Vision Goggles (NVG) Phosphor-Green Optic Overlay */}
      {hud.nvgActive && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at center, rgba(46, 224, 98, 0.14) 0%, rgba(16, 118, 48, 0.24) 58%, rgba(2, 14, 6, 0.86) 100%)',
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(110, 255, 148, 0.04) 0px, rgba(110, 255, 148, 0.04) 1px, transparent 1px, transparent 3px), radial-gradient(circle at center, rgba(46, 224, 98, 0.12) 0%, rgba(16, 118, 48, 0.24) 58%, rgba(2, 14, 6, 0.86) 100%)',
          }}
        >
          <div className="absolute top-20 left-1/2 -translate-x-1/2 px-3 py-0.5 bg-[rgba(4,22,10,0.86)] border border-[rgba(110,255,148,0.48)] text-[10px] font-mono-num tracking-[0.2em] text-[#7dff9e] uppercase rounded-sm">
            NVG ACTIVE · {hud.nvgBattery ?? 100}%
          </div>
        </div>
      )}

      {/* Damage edge vignette */}
      {(hud.damageFlash > 0.02 || lowHealth) && (
        <div
          className="fixed inset-0 transition-opacity duration-100"
          style={{
            background: `radial-gradient(circle, transparent 52%, rgba(190, 38, 28, ${Math.min(0.65, hud.damageFlash * 0.55 + (lowHealth ? 0.18 : 0))}) 100%)`,
          }}
        />
      )}

      {/* Damage direction arc */}
      {hud.damageFlash > 0.1 && (
        <div
          className="fixed left-1/2 top-1/2 w-44 h-44 -translate-x-1/2 -translate-y-1/2"
          style={{
            transform: `translate(-50%, -50%) rotate(${hud.damageAngle}rad)`,
            opacity: hud.damageFlash,
          }}
        >
          <div className="w-16 h-1.5 mx-auto bg-[#de564b] rounded-full shadow-[0_0_12px_rgba(222,86,75,0.8)]" />
        </div>
      )}

      {/* Live nearby grenade directional warning indicator */}
      {hud.grenadeWarning && (
        <div
          className="fixed left-1/2 top-1/2 w-56 h-56 -translate-x-1/2 -translate-y-1/2"
          style={{
            transform: `translate(-50%, -50%) rotate(${hud.grenadeWarning.angle}rad)`,
          }}
        >
          <div className="mx-auto flex flex-col items-center -mt-3">
            <div className="flex items-center gap-1 px-2 py-0.5 bg-[rgba(18,10,8,0.92)] border border-[#ff6b3d] rounded-sm text-[10px] font-mono-num text-[#ffd166]">
              <Bomb size={11} className="text-[#ff6b3d]" />
              <span>{hud.grenadeWarning.distance}m</span>
            </div>
            <div
              className="w-10 h-1 mt-0.5 bg-[#ff6b3d]"
              style={{ opacity: 0.4 + (1 - hud.grenadeWarning.fusePct) * 0.6 }}
            />
          </div>
        </div>
      )}

      {/* Sniper Scope Overlay */}
      {hud.sniperScope && (
        <div
          className="fixed inset-0"
          style={{
            background:
              'radial-gradient(circle at center, transparent 22%, rgba(5,7,8,0.98) 29%)',
          }}
        >
          <div className="absolute left-1/2 top-1/2 w-[56vmin] h-[56vmin] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[rgba(141,196,106,0.4)]">
            <div className="absolute left-0 right-0 top-1/2 h-px bg-[rgba(220,235,215,0.6)]" />
            <div className="absolute top-0 bottom-0 left-1/2 w-px bg-[rgba(220,235,215,0.6)]" />
            <div className="absolute left-1/2 top-1/2 w-1.5 h-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#de564b]" />
          </div>
          <div className="absolute bottom-[18vh] left-1/2 -translate-x-1/2 font-mono-num text-[11px] tracking-[0.2em] text-[#8dc46a]">
            6.0× OPTIC · RANGE READY
          </div>
        </div>
      )}

      {/* Top Center Compass + Boss Bar + Defend Progress */}
      <div className="fixed top-2 sm:top-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
        <div className="flex items-center gap-2 sm:gap-4 px-2.5 sm:px-5 py-1 sm:py-1.5 bg-[rgba(10,14,14,0.82)] border border-[rgba(154,168,152,0.22)] rounded-sm">
          <span className="font-mono-num text-[10px] sm:text-xs text-[#9aa39b]">{formatTime(hud.timer)}</span>
          <span className="text-[#4c544e]">|</span>
          <span className="font-mono-num text-xs sm:text-sm font-semibold text-[#e7ebe6] w-12 sm:w-14 text-center">
            {cardinal} {String(hud.compassDeg).padStart(3, '0')}°
          </span>
          <span className="text-[#4c544e]">|</span>
          <span className="font-mono-num text-xs text-[#e2a442]">
            {hud.isFiringRange ? 'SANDBOX RANGE' : `${hud.enemiesRemaining} HOSTILES`}
          </span>
          {!hud.isFiringRange && hud.difficultyLabel && hud.difficultyLabel !== 'OPERATOR' && (
            <>
              <span className="text-[#4c544e]">|</span>
              <span className="font-display text-xs tracking-[0.12em] text-[#e2a442]">
                {hud.difficultyLabel}
              </span>
            </>
          )}
          {hud.stealthStatus && (
            <>
              <span className="text-[#4c544e]">|</span>
              <span
                className={`font-display text-xs tracking-[0.14em] font-semibold ${
                  hud.stealthStatus === 'COMBAT'
                    ? 'text-[#de564b]'
                    : hud.stealthStatus === 'ALERT'
                      ? 'text-[#f0be65]'
                      : hud.stealthStatus === 'SUSPICIOUS'
                        ? 'text-[#e2c26e]'
                        : 'text-[#8dc46a]'
                }`}
              >
                {hud.stealthStatus === 'COMBAT'
                  ? 'DETECTED'
                  : hud.stealthStatus === 'CLEAR'
                    ? 'HIDDEN'
                    : hud.stealthStatus}
              </span>
            </>
          )}
          {(hud.alarmActive || hud.alarmState === 'ACTIVE') && (
            <>
              <span className="text-[#4c544e]">|</span>
              <span className="font-display text-xs tracking-[0.14em] text-[#de564b] font-semibold">
                ALARM ACTIVE
              </span>
            </>
          )}
          {hud.alarmState === 'DISABLED' && !hud.alarmActive && (
            <>
              <span className="text-[#4c544e]">|</span>
              <span className="font-display text-xs tracking-[0.14em] text-[#6ee08d] font-semibold">
                SEC DISABLED
              </span>
            </>
          )}
        </div>

        {/* Boss Health Bar (Mission 10) */}
        {hud.bossName && (
          <div className="w-[340px] bg-[rgba(12,14,15,0.88)] border border-[rgba(222,86,75,0.5)] px-3 py-2 rounded-sm">
            <div className="flex justify-between items-center text-[11px] font-display tracking-[0.14em] text-[#f2a29b] mb-1">
              <span>{hud.bossName}</span>
              <span className="font-mono-num">
                {hud.bossHp} / {hud.bossMaxHp}
              </span>
            </div>
            <div className="h-2 bg-[rgba(255,255,255,0.1)] overflow-hidden">
              <div
                className="h-full bg-[#de564b] transition-all duration-100"
                style={{ width: `${(hud.bossHp / hud.bossMaxHp) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Defend Transmission Progress */}
        {hud.defendProgress !== null && (
          <div className="w-[280px] bg-[rgba(12,14,15,0.86)] border border-[rgba(226,164,66,0.45)] px-3 py-1.5 rounded-sm">
            <div className="flex justify-between text-[11px] tracking-[0.1em] text-[#e2a442] mb-1">
              <span>PERIMETER DEFENSE</span>
              <span className="font-mono-num">{Math.round(hud.defendProgress * 100)}%</span>
            </div>
            <div className="h-1.5 bg-[rgba(255,255,255,0.1)] overflow-hidden">
              <div
                className="h-full bg-[#e2a442]"
                style={{ width: `${hud.defendProgress * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Top Left: Mission Name, Active Objective, Objective Checklist & Intel */}
      <div className="fixed top-11 sm:top-4 left-2 sm:left-4 max-w-[168px] sm:max-w-[276px] bg-[rgba(10,14,14,0.82)] border border-[rgba(154,168,152,0.22)] px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-sm">
        <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] tracking-[0.12em] text-[#8dc46a] font-display uppercase mb-1">
          <span className="truncate">
            {hud.isFiringRange
              ? hud.missionTitle
              : `M${String(hud.missionId).padStart(2, '0')} · ${hud.missionTitle}`}
          </span>
          <span className="font-mono-num text-[9px] sm:text-[10px] text-[#45c4f9] shrink-0">
            {hud.isFiringRange ? '[N] NVG READY' : `INTEL ${hud.intelCollected}/${hud.intelTotal}`}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 sm:gap-3 text-[11px] sm:text-[13px] font-medium text-[#e7ebe6]">
          <span className="truncate">{hud.activeObjectiveText}</span>
          {!hud.isFiringRange && (
            <span className="font-mono-num text-[10px] sm:text-xs text-[#e2a442] shrink-0">
              {hud.activeObjectiveDist}m
            </span>
          )}
        </div>
        <div className="mt-1 sm:mt-1.5 hidden sm:flex flex-col gap-0.5 text-[11px] text-[#9aa39b]">
          {hud.objectives.map((o) => (
            <div
              key={o.id}
              className={`flex items-center gap-1.5 ${o.completed ? 'line-through opacity-50' : o.active ? 'text-[#e7ebe6]' : 'opacity-70'}`}
            >
              <span className={o.completed ? 'text-[#8dc46a]' : 'text-[#e2a442]'}>
                {o.completed ? '✓' : '▪'}
              </span>
              <span className="truncate">{o.label}</span>
            </div>
          ))}
        </div>
        <div className="mt-1.5 sm:mt-2 pt-1 sm:pt-1.5 border-t border-[rgba(255,255,255,0.07)] flex items-center justify-between text-[9px] sm:text-[10px] font-mono-num text-[#9aa39b]">
          <span>SCORE {hud.score}</span>
          <span>K {hud.kills} · HS {hud.headshots}</span>
        </div>
      </div>

      {/* Top Right: Real-Time Circular Tactical Minimap + Pause, Audio & Control Help */}
      <div className="fixed top-11 sm:top-4 right-2 sm:right-4 flex flex-col items-end gap-1.5 sm:gap-2">
        <TacticalMinimap
          data={hud.minimap}
          zoomMeters={hud.minimapZoom}
          radarScanActive={hud.radarScanActive}
          radarScanLeft={hud.radarScanLeft}
          radarScanCooldown={hud.radarScanCooldown}
          onZoomIn={onZoomIn}
          onZoomOut={onZoomOut}
          onRadarScan={onRadarScan}
        />
        <div className="flex flex-wrap justify-end items-center gap-1.5">
          {onPause && (
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause Mission"
              title="Pause Mission (ESC)"
              className="pointer-events-auto flex items-center gap-1 px-2 sm:px-2.5 py-1 bg-[rgba(10,14,14,0.88)] border border-[rgba(226,164,66,0.45)] hover:border-[#e2a442] text-[10px] font-mono-num text-[#f0be65] rounded-sm cursor-pointer"
            >
              <Pause size={12} />
              <span>PAUSE</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenControlHelp}
            title="Open Control Help / How to Play"
            className="pointer-events-auto flex items-center gap-1.5 px-2 sm:px-2.5 py-1 bg-[rgba(10,14,14,0.86)] border border-[rgba(141,196,106,0.35)] hover:border-[#8dc46a] text-[10px] font-mono-num text-[#a9e087] rounded-sm cursor-pointer"
          >
            <HelpCircle size={12} />
            <span className="hidden sm:inline">CONTROL HELP</span>
            <span className="sm:hidden">HELP</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            title={hud.muted ? 'Unmute Audio' : 'Mute Audio'}
            className="pointer-events-auto flex items-center gap-1.5 px-2 sm:px-2.5 py-1 bg-[rgba(10,14,14,0.82)] border border-[rgba(154,168,152,0.22)] hover:border-[#8dc46a] text-[10px] font-mono-num text-[#c4cbc3] rounded-sm cursor-pointer"
          >
            {hud.muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
            <span className="hidden sm:inline">{hud.muted ? 'MUTED' : 'AUDIO'}</span>
          </button>
        </div>
      </div>

      {/* Live Operation Zero Training Checklist */}
      {hud.training && !hud.training.allCompleted && (
        <div className="fixed top-[224px] right-4 w-[258px] bg-[rgba(10,14,14,0.88)] border border-[rgba(226,164,66,0.42)] px-3 py-2.5 rounded-sm">
          <div className="flex items-center justify-between text-[10px] font-mono-num tracking-[0.14em] text-[#e2a442] uppercase mb-1.5">
            <span>Training Checklist</span>
            <span>
              {hud.training.completedCount}/{hud.training.totalSteps}
            </span>
          </div>
          <div className="flex flex-col gap-1 text-[11px]">
            {hud.training.steps.map((s) => (
              <div
                key={s.id}
                className={`flex items-start justify-between gap-2 ${
                  s.completed
                    ? 'text-[#8dc46a] opacity-80'
                    : s.active
                      ? 'text-[#eef2ed] font-medium'
                      : 'text-[#8d968f]'
                }`}
              >
                <span className="truncate">
                  {s.completed ? '✓ ' : s.active ? '▸ ' : '· '}
                  {s.title}
                </span>
                <span className="font-mono-num text-[9px] shrink-0 uppercase">
                  {s.completed ? 'DONE' : s.active ? 'ACTIVE' : ''}
                </span>
              </div>
            ))}
          </div>
          {onSkipTraining && (
            <button
              type="button"
              onClick={onSkipTraining}
              className="pointer-events-auto mt-2 w-full py-1 text-[10px] font-mono-num tracking-[0.12em] uppercase border border-[rgba(154,168,152,0.28)] hover:border-[#e2a442] text-[#c4cbc3] hover:text-[#f0be65] bg-[rgba(20,24,24,0.9)] rounded-sm cursor-pointer"
            >
              Skip Training → Campaign
            </button>
          )}
        </div>
      )}

      {/* Training Completed Banner */}
      {hud.training && hud.training.allCompleted && (
        <div className="fixed top-[20vh] left-1/2 -translate-x-1/2 pointer-events-auto w-[340px] max-w-[92vw] bg-[rgba(10,16,13,0.96)] border border-[#8dc46a] px-5 py-4 rounded-sm text-center">
          <div className="flex items-center justify-center gap-2 text-[#8dc46a] font-display text-2xl font-bold tracking-[0.12em]">
            <CheckCircle2 size={22} />
            <span>TRAINING COMPLETED</span>
          </div>
          <div className="mt-1 text-xs font-mono-num tracking-[0.12em] text-[#dce3db] uppercase">
            You are ready for the campaign.
          </div>
          {onStartCampaignFromTraining && (
            <button
              type="button"
              onClick={onStartCampaignFromTraining}
              className="mt-3.5 w-full py-2 bg-[#8dc46a] hover:bg-[#9fd47d] text-[#080a09] font-display text-sm font-bold tracking-[0.14em] uppercase rounded-sm cursor-pointer"
            >
              Start Campaign
            </button>
          )}
        </div>
      )}

      {/* Cinematic Operation Banner (Deployment / Activated / Extraction) */}
      {hud.operationBanner && (
        <div className="fixed top-[14vh] left-1/2 -translate-x-1/2 flex flex-col items-center text-center animate-fade-in-fast">
          <div className="px-6 py-2 bg-[rgba(9,13,14,0.92)] border-y-2 border-[#8dc46a] rounded-sm">
            <div className="font-display text-2xl md:text-3xl font-bold tracking-[0.18em] text-[#eef2ed] leading-none">
              {hud.operationBanner.title}
            </div>
            <div className="mt-1 text-[10px] font-mono-num tracking-[0.2em] text-[#e2a442] uppercase">
              {hud.operationBanner.subtitle}
            </div>
          </div>
          {hud.operationStage === 'extracting' && (
            <div className="mt-2 w-60 h-1.5 bg-[rgba(10,14,14,0.88)] border border-[rgba(141,196,106,0.45)] overflow-hidden">
              <div
                className="h-full bg-[#8dc46a]"
                style={{ width: `${Math.round(hud.extractionProgress * 100)}%` }}
              />
            </div>
          )}
        </div>
      )}

      {/* Notifications stack */}
      <div className="fixed top-[24vh] left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5">
        {hud.notifications.map((n) => (
          <div
            key={n.id}
            className={`px-4 py-1 text-xs font-display tracking-[0.16em] uppercase bg-[rgba(10,13,14,0.88)] border rounded-sm animate-fade-in-fast ${
              n.tone === 'good'
                ? 'border-[rgba(141,196,106,0.55)] text-[#9fd47d]'
                : n.tone === 'warn'
                  ? 'border-[rgba(226,164,66,0.55)] text-[#f0be65]'
                  : n.tone === 'danger'
                    ? 'border-[rgba(222,86,75,0.55)] text-[#f2a29b]'
                    : 'border-[rgba(154,168,152,0.3)] text-[#e7ebe6]'
            }`}
          >
            {n.text}
          </div>
        ))}
      </div>

      {/* Dynamic Center Crosshair & Hit Confirmation */}
      {!hud.sniperScope && (
        <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className="relative w-12 h-12">
            {/* 4 ticks */}
            <div
              className="absolute left-1/2 -translate-x-1/2 w-[2px] h-2 bg-[#e7ebe6]/90"
              style={{ top: `calc(50% - ${spread + 8}px)` }}
            />
            <div
              className="absolute left-1/2 -translate-x-1/2 w-[2px] h-2 bg-[#e7ebe6]/90"
              style={{ top: `calc(50% + ${spread}px)` }}
            />
            <div
              className="absolute top-1/2 -translate-y-1/2 h-[2px] w-2 bg-[#e7ebe6]/90"
              style={{ left: `calc(50% - ${spread + 8}px)` }}
            />
            <div
              className="absolute top-1/2 -translate-y-1/2 h-[2px] w-2 bg-[#e7ebe6]/90"
              style={{ left: `calc(50% + ${spread}px)` }}
            />
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[3px] h-[3px] bg-[#8dc46a]" />

            {/* Hit Marker X */}
            {hud.hitMarker > 0.05 && (
              <svg
                viewBox="0 0 48 48"
                className="absolute inset-0 w-12 h-12"
                style={{ opacity: hud.hitMarker }}
              >
                <g
                  stroke={
                    hud.hitMarkerHeadshot
                      ? '#ffd166'
                      : hud.hitMarkerKill
                        ? '#de564b'
                        : '#ffffff'
                  }
                  strokeWidth={hud.hitMarkerHeadshot ? '2.8' : '2.4'}
                  strokeLinecap="square"
                >
                  <line x1="14" y1="14" x2="20" y2="20" />
                  <line x1="34" y1="14" x2="28" y2="20" />
                  <line x1="14" y1="34" x2="20" y2="28" />
                  <line x1="34" y1="34" x2="28" y2="28" />
                </g>
              </svg>
            )}
          </div>
        </div>
      )}

      {/* Grenade Throw Strength Indicator while holding G */}
      {hud.grenadeCharging && (
        <div className="fixed left-1/2 top-[57%] -translate-x-1/2 flex flex-col items-center gap-1">
          <div className="flex items-center gap-1.5 text-[10px] font-mono-num tracking-[0.14em] text-[#ffd166]">
            <Bomb size={12} className="text-[#ff9c42]" />
            <span>THROW POWER {Math.round(hud.grenadeCharge * 100)}%</span>
          </div>
          <div className="w-40 h-1.5 bg-[rgba(10,13,14,0.85)] border border-[rgba(240,190,101,0.45)] overflow-hidden">
            <div
              className="h-full bg-[#f0be65]"
              style={{ width: `${hud.grenadeCharge * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Medical Kit Healing Progress Ring & Bar */}
      {hud.healing && (
        <div className="fixed left-1/2 top-[57%] -translate-x-1/2 flex flex-col items-center gap-1">
          <div className="flex items-center gap-1.5 text-[11px] font-display tracking-[0.14em] text-[#6ee08d]">
            <BriefcaseMedical size={13} />
            <span>{hud.healLabel ?? 'APPLYING MEDKIT'}</span>
            <span className="font-mono-num">{Math.round(hud.healProgress * 100)}%</span>
          </div>
          <div className="w-44 h-2 bg-[rgba(10,13,14,0.88)] border border-[rgba(98,217,123,0.5)] overflow-hidden">
            <div
              className="h-full bg-[#62d97b]"
              style={{ width: `${hud.healProgress * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Active Rope Climbing / Rappelling / Zipline Progress Bar */}
      {hud.traversal?.active && (
        <div className="fixed left-1/2 top-[60%] -translate-x-1/2 flex flex-col items-center gap-1">
          <div className="flex items-center gap-2 text-[11px] font-display tracking-[0.14em] text-[#a9e087] uppercase">
            <span>{hud.traversal.label}</span>
            <span className="font-mono-num text-[#eef2ed]">
              {Math.round(hud.traversal.progress * 100)}%
            </span>
          </div>
          <div className="w-52 h-1.5 bg-[rgba(10,13,14,0.88)] border border-[rgba(141,196,106,0.45)] overflow-hidden">
            <div
              className="h-full bg-[#8dc46a]"
              style={{ width: `${Math.max(0, Math.min(100, hud.traversal.progress * 100))}%` }}
            />
          </div>
          <div className="text-[10px] font-mono-num tracking-[0.1em] text-[#cfd6d1]">
            [W/S] Move · [SPACE] Detach
          </div>
        </div>
      )}

      {/* Interact prompt */}
      {hud.interactPrompt && !hud.healing && !hud.grenadeCharging && !hud.traversal?.active && (
        <div className="fixed left-1/2 top-[62%] -translate-x-1/2 flex flex-col items-center gap-1.5">
          <div className="px-4 py-1.5 bg-[rgba(10,14,14,0.92)] border border-[#e2a442] text-[#f0be65] font-display text-sm tracking-[0.12em] rounded-sm">
            {hud.interactPrompt}
          </div>
          {hud.interactProgress > 0.01 && (
            <div className="w-48 h-1.5 bg-[rgba(0,0,0,0.65)] overflow-hidden">
              <div
                className="h-full bg-[#8dc46a]"
                style={{ width: `${hud.interactProgress * 100}%` }}
              />
            </div>
          )}
        </div>
      )}

      {/* Automatic Contextual Control Hint */}
      {hud.contextHint && !hud.interactPrompt && !hud.healing && !hud.grenadeCharging && (
        <div className="fixed bottom-14 left-1/2 -translate-x-1/2">
          <div className="px-3.5 py-1 bg-[rgba(10,14,14,0.86)] border border-[rgba(141,196,106,0.38)] text-[11px] font-mono-num tracking-[0.06em] text-[#cde8bc] rounded-sm whitespace-nowrap">
            {hud.contextHint}
          </div>
        </div>
      )}

      {/* Pointer Lock notice if mouse isn't locked (desktop only) */}
      {!isTouch && !hud.pointerLocked && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 pointer-events-auto">
          <button
            type="button"
            onClick={onRequestLock}
            className="flex items-center gap-2 px-4 py-1.5 bg-[rgba(10,14,14,0.9)] border border-[rgba(141,196,106,0.5)] text-xs font-display tracking-[0.14em] text-[#e7ebe6] hover:border-[#8dc46a] cursor-pointer rounded-sm"
          >
            <Crosshair size={14} className="text-[#8dc46a]" />
            CLICK VIEWPORT TO LOCK AIM (OR DRAG MOUSE)
          </button>
        </div>
      )}

      {/* Military Walkie-Talkie Radio HUD */}
      <RadioHud
        activeRadio={hud.activeRadio}
        pttTransmitting={hud.pttTransmitting}
        bindings={bindings}
      />

      {/* Bottom Left: Health %, Armor, Stamina & Medical Kit Inventory */}
      <div className="fixed bottom-2 sm:bottom-4 left-2 sm:left-4 w-[166px] sm:w-[258px] bg-[rgba(10,14,14,0.86)] border border-[rgba(154,168,152,0.22)] px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-sm">
        <div className="flex items-end justify-between mb-1">
          <span className="flex items-center gap-1.5 text-[10px] sm:text-[11px] tracking-[0.14em] text-[#9aa39b]">
            <Heart size={12} className={lowHealth ? 'text-[#de564b]' : 'text-[#8dc46a]'} />
            HEALTH
          </span>
          <span
            className={`font-mono-num text-base sm:text-xl font-bold leading-none ${
              lowHealth ? 'text-[#de564b]' : 'text-[#e7ebe6]'
            }`}
          >
            {Math.round(hpPct)}%
          </span>
        </div>
        <div className="h-1.5 sm:h-2 bg-[rgba(255,255,255,0.1)] mb-1.5 sm:mb-2 overflow-hidden">
          <div
            className={`h-full transition-all duration-100 ${lowHealth ? 'bg-[#de564b]' : 'bg-[#8dc46a]'}`}
            style={{ width: `${hpPct}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-[#9aa39b] mb-0.5 sm:mb-1">
          <span className="flex items-center gap-1">
            <Shield size={11} className="text-[#5ab2e8]" /> ARMOR
          </span>
          <span className="font-mono-num text-[#c7dff0]">{hud.armor}</span>
        </div>
        <div className="h-1 sm:h-1.5 bg-[rgba(255,255,255,0.08)] overflow-hidden mb-1.5 sm:mb-2">
          <div
            className="h-full bg-[#5ab2e8] transition-all duration-100"
            style={{ width: `${arPct}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-[9px] sm:text-[10px] text-[#7c857e] mb-0.5 sm:mb-1">
          <span>{hud.crouching ? 'CROUCH' : hud.sprinting ? 'SPRINT' : 'STAND'}</span>
          <span className="font-mono-num">STAMINA {hud.stamina}%</span>
        </div>
        <div className="h-1 bg-[rgba(255,255,255,0.08)] overflow-hidden mb-1.5 sm:mb-2">
          <div className="h-full bg-[#e2a442]" style={{ width: `${stamPct}%` }} />
        </div>

        <div className="pt-1 sm:pt-1.5 border-t border-[rgba(255,255,255,0.07)] flex items-center justify-between text-[9px] sm:text-[10px] font-mono-num">
          <span className="flex items-center gap-1 text-[#c4cbc3]">
            <BriefcaseMedical size={11} className="text-[#62d97b]" />
            <span>{isTouch ? `MED: ${totalMedkits}` : `[${k('heal')}] MEDKITS: ${totalMedkits}`}</span>
          </span>
          <span className="hidden sm:inline text-[#7c857e]">
            S{hud.medkitsSmall} · M{hud.medkitsStandard} · L{hud.medkitsAdvanced}
          </span>
        </div>
      </div>

      {/* Bottom Right: Weapon, Ammo, Grenades & Slot Strip */}
      <div className="fixed bottom-2 sm:bottom-4 right-2 sm:right-4 min-w-[166px] sm:min-w-[248px] bg-[rgba(10,14,14,0.86)] border border-[rgba(154,168,152,0.22)] px-2.5 sm:px-4 py-2 sm:py-2.5 rounded-sm">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <div className="font-display text-lg tracking-[0.06em] text-[#e7ebe6] leading-tight">
              {hud.weaponName}
            </div>
            <div className="text-[10px] font-mono-num text-[#9aa39b] flex items-center gap-1.5">
              <span>{hud.weaponCode} · {k('inspect')} INSPECT</span>
              {hud.suppressed && (
                <span className="px-1 py-px bg-[rgba(110,224,141,0.16)] border border-[rgba(110,224,141,0.45)] text-[#7dff9e] text-[9px] rounded-sm">
                  SUPP
                </span>
              )}
            </div>
          </div>
          <div className="text-right">
            <span className="font-mono-num text-2xl font-bold text-[#e7ebe6] leading-none">
              {hud.ammoInMag}
            </span>
            <span className="font-mono-num text-sm text-[#7c857e]"> / {hud.ammoReserve}</span>
          </div>
        </div>

        {hud.reloading && (
          <div className="mt-1.5 h-1 bg-[rgba(255,255,255,0.1)] overflow-hidden">
            <div
              className="h-full bg-[#e2a442]"
              style={{ width: `${hud.reloadProgress * 100}%` }}
            />
          </div>
        )}

        <div className="mt-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1">
            {WEAPON_ORDER.map((wid) => {
              const w = WEAPONS[wid];
              const active = wid === hud.weaponId;
              return (
                <div
                  key={wid}
                  className={`px-1.5 py-0.5 text-[10px] font-mono-num border ${
                    active
                      ? 'border-[#8dc46a] text-[#8dc46a] bg-[rgba(141,196,106,0.12)]'
                      : 'border-[rgba(255,255,255,0.08)] text-[#6a736c]'
                  }`}
                >
                  {w.slot}
                </div>
              );
            })}
          </div>
          <div
            className={`flex items-center gap-1.5 font-mono-num text-xs ${
              hud.grenades > 0 ? 'text-[#f0be65]' : 'text-[#6a736c]'
            }`}
          >
            <Bomb size={13} className={hud.grenades > 0 ? 'text-[#ff8f45]' : 'text-[#555c57]'} />
            <span>[{k('grenade')}] {hud.grenades}/{hud.maxGrenades}</span>
          </div>
        </div>

        {/* NVG toggle & battery gauge */}
        <div className="mt-2 pt-1.5 border-t border-[rgba(255,255,255,0.07)] flex items-center justify-between gap-2 text-[10px] font-mono-num">
          <span className={hud.nvgActive ? 'text-[#7dff9e]' : 'text-[#8e9890]'}>
            [{k('nvg')}] NVG {hud.nvgActive ? 'ON' : 'OFF'}
          </span>
          <div className="flex items-center gap-1.5 flex-1 max-w-[110px]">
            <div className="flex-1 h-1.5 bg-[rgba(255,255,255,0.08)] overflow-hidden">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${Math.max(0, Math.min(100, hud.nvgBattery ?? 100))}%`,
                  backgroundColor: hud.nvgActive ? '#6ee08d' : '#588a68',
                }}
              />
            </div>
            <span className="text-[#9aa39b] w-7 text-right">{hud.nvgBattery ?? 100}%</span>
          </div>
        </div>
      </div>

      {/* Interactive Hacking Terminal Modal */}
      {hud.activeHack && (
        <HackingModal
          session={hud.activeHack}
          onPlayKey={(p) => onHackKey?.(p)}
          onSuccess={() => onHackSuccess?.()}
          onFail={() => onHackFail?.()}
          onAbort={() => onAbortSpecOps?.()}
        />
      )}

      {/* Interactive Alarm Shutdown Panel Modal */}
      {hud.activeAlarmPanel && (
        <AlarmShutdownModal
          session={hud.activeAlarmPanel}
          onFlipBreaker={() => onAlarmBreaker?.()}
          onComplete={() => onAlarmDisable?.()}
          onAbort={() => onAbortSpecOps?.()}
        />
      )}
    </div>
  );
}
