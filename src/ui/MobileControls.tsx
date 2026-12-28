import React, { useRef, useState } from 'react';
import {
  ArrowUp,
  Bomb,
  BriefcaseMedical,
  ChevronDown,
  Crosshair,
  Eye,
  Hand,
  Layers,
  RotateCw,
  Smartphone,
  Zap,
} from 'lucide-react';
import { HudSnapshot } from '../systems/types';

export interface MobileControlHandlers {
  onMove: (x: number, y: number, sprint: boolean) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onFireChange: (firing: boolean) => void;
  onAimToggle: (aiming: boolean) => void;
  onJump: () => void;
  onCrouchToggle: () => void;
  onReload: () => void;
  onGrenade: () => void;
  onHeal: () => void;
  onInteract: () => void;
  onNvgToggle: () => void;
  onCycleWeapon: () => void;
}

/**
 * Full multi-touch mobile FPS control overlay for phones and tablets.
 * Tracks individual pointerIds so simultaneous movement, camera drag, and firing work smoothly.
 * Left side: Virtual movement joystick + dedicated Sprint toggle.
 * Right side: Camera drag-look + Fire, Aim, Jump, Crouch, Reload, Grenade, Medkit, Interact, NVG, Weapon Switch.
 */
export function MobileControls({
  hud,
  isPortrait,
  sensitivity = 1.0,
  buttonScale = 1.0,
  controlLayout = 'standard',
  handlers,
}: {
  hud: HudSnapshot;
  isPortrait: boolean;
  sensitivity?: number;
  buttonScale?: number;
  controlLayout?: 'standard' | 'compact' | 'elevated';
  handlers: MobileControlHandlers;
}) {
  const [joyOffset, setJoyOffset] = useState({ x: 0, y: 0 });
  const [sprinting, setSprinting] = useState(false);
  const [sprintLocked, setSprintLocked] = useState(false);
  const [firing, setFiring] = useState(false);
  const [aiming, setAiming] = useState(false);

  const joyPointerId = useRef<number | null>(null);
  const joyOrigin = useRef({ x: 0, y: 0 });
  const lastMoveVec = useRef({ x: 0, y: 0 });
  const lookPointerId = useRef<number | null>(null);
  const lookLast = useRef({ x: 0, y: 0 });

  const scale = Math.max(0.75, Math.min(1.35, buttonScale));
  const MAX_JOY_RADIUS = Math.round((isPortrait ? 38 : 46) * scale);
  const joyDiameter = Math.round((isPortrait ? 98 : 120) * scale);
  const thumbDiameter = Math.round((isPortrait ? 42 : 50) * scale);

  const smBtn = Math.round(44 * scale);
  const mdBtn = Math.round(48 * scale);
  const aimBtn = Math.round(52 * scale);
  const fireBtn = Math.round(64 * scale);

  const bottomOffsetPx =
    controlLayout === 'compact'
      ? isPortrait
        ? 118
        : 68
      : controlLayout === 'elevated'
        ? isPortrait
          ? 168
          : 118
        : isPortrait
          ? 142
          : 90;

  const sideMarginPx = controlLayout === 'compact' ? 10 : controlLayout === 'elevated' ? 18 : 14;

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (joyPointerId.current !== null) return;
    joyPointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joyOrigin.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    updateJoy(e.clientX, e.clientY);
  };

  const updateJoy = (cx: number, cy: number) => {
    const dx = cx - joyOrigin.current.x;
    const dy = cy - joyOrigin.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(MAX_JOY_RADIUS, dist);
    const ang = Math.atan2(dy, dx);
    const ox = Math.cos(ang) * clamped;
    const oy = Math.sin(ang) * clamped;
    setJoyOffset({ x: ox, y: oy });
    const nx = ox / MAX_JOY_RADIUS;
    const ny = -oy / MAX_JOY_RADIUS; // +1 forward
    lastMoveVec.current = { x: nx, y: ny };
    const wantSprint = sprintLocked || (ny > 0.78 && dist >= MAX_JOY_RADIUS * 0.78);
    setSprinting(wantSprint);
    handlers.onMove(nx, ny, wantSprint);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== joyPointerId.current) return;
    e.stopPropagation();
    updateJoy(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== joyPointerId.current) return;
    e.stopPropagation();
    joyPointerId.current = null;
    lastMoveVec.current = { x: 0, y: 0 };
    setJoyOffset({ x: 0, y: 0 });
    setSprinting(false);
    handlers.onMove(0, 0, false);
  };

  const handleLookDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== null) return;
    lookPointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    lookLast.current = { x: e.clientX, y: e.clientY };
  };

  const handleLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== lookPointerId.current) return;
    const dx = (e.clientX - lookLast.current.x) * 1.45 * sensitivity;
    const dy = (e.clientY - lookLast.current.y) * 1.45 * sensitivity;
    lookLast.current = { x: e.clientX, y: e.clientY };
    handlers.onLookDelta(dx, dy);
  };

  const handleLookUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== lookPointerId.current) return;
    lookPointerId.current = null;
  };

  const toggleAim = () => {
    const next = !aiming;
    setAiming(next);
    handlers.onAimToggle(next);
  };

  const toggleSprint = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setSprintLocked((prev) => {
      const next = !prev;
      setSprinting(next);
      if (joyPointerId.current !== null) {
        handlers.onMove(lastMoveVec.current.x, lastMoveVec.current.y, next);
      }
      return next;
    });
  };

  const btnCls =
    'pointer-events-auto flex items-center justify-center rounded-full border bg-[rgba(9,13,14,0.68)] border-[rgba(154,168,152,0.4)] active:bg-[rgba(141,196,106,0.35)] text-[#eef2ed] touch-none select-none';

  return (
    <>
      {/* Subtle landscape suggestion on portrait phones */}
      {isPortrait && (
        <div className="fixed top-[202px] left-1/2 -translate-x-1/2 z-40 pointer-events-none px-2.5 py-1 bg-[rgba(10,14,14,0.86)] border border-[rgba(226,164,66,0.5)] rounded-sm flex items-center gap-1.5 text-[9px] font-mono-num text-[#f0be65] whitespace-nowrap">
          <Smartphone size={11} className="rotate-90" />
          <span>Landscape recommended</span>
        </div>
      )}

      {/* Right-half invisible touch-look area behind buttons */}
      <div
        className="fixed inset-y-0 right-0 w-1/2 z-20 pointer-events-auto touch-none"
        onPointerDown={handleLookDown}
        onPointerMove={handleLookMove}
        onPointerUp={handleLookUp}
        onPointerCancel={handleLookUp}
      />

      {/* LEFT SIDE: Sprint Toggle + Virtual Movement Joystick */}
      <div
        className="fixed z-30 pointer-events-none flex flex-col items-start gap-2.5"
        style={{
          left: `max(${sideMarginPx}px, env(safe-area-inset-left))`,
          bottom: `max(${bottomOffsetPx}px, calc(env(safe-area-inset-bottom) + ${bottomOffsetPx - 8}px))`,
        }}
      >
        <button
          type="button"
          aria-label="Toggle Sprint"
          onPointerDown={toggleSprint}
          style={{ width: smBtn, height: smBtn }}
          className={`${btnCls} ${
            sprintLocked ? 'border-[#e2a442] text-[#f0be65] bg-[rgba(86,58,18,0.72)]' : ''
          }`}
        >
          <Zap size={Math.round(17 * scale)} />
        </button>

        <div
          className="pointer-events-auto touch-none flex items-center justify-center rounded-full border border-[rgba(141,196,106,0.35)] bg-[rgba(8,12,13,0.48)]"
          style={{
            width: joyDiameter,
            height: joyDiameter,
          }}
          onPointerDown={handleJoyDown}
          onPointerMove={handleJoyMove}
          onPointerUp={handleJoyUp}
          onPointerCancel={handleJoyUp}
        >
          <div
            className="rounded-full border-2 flex items-center justify-center text-[9px] font-mono-num tracking-[0.08em]"
            style={{
              width: thumbDiameter,
              height: thumbDiameter,
              transform: `translate3d(${joyOffset.x}px, ${joyOffset.y}px, 0)`,
              backgroundColor: sprinting ? 'rgba(226,164,66,0.45)' : 'rgba(141,196,106,0.32)',
              borderColor: sprinting ? '#e2a442' : '#8dc46a',
              color: '#eef2ed',
            }}
          >
            {sprinting ? 'RUN' : 'MOVE'}
          </div>
        </div>
      </div>

      {/* RIGHT SIDE: Action Buttons Cluster */}
      <div
        className="fixed z-30 pointer-events-none flex flex-col items-end gap-2"
        style={{
          right: `max(${sideMarginPx}px, env(safe-area-inset-right))`,
          bottom: `max(${bottomOffsetPx}px, calc(env(safe-area-inset-bottom) + ${bottomOffsetPx - 8}px))`,
        }}
      >
        {/* Top utility row: Interact, NVG, Weapon Switch */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Interact"
            onPointerDown={(e) => {
              e.stopPropagation();
              handlers.onInteract();
            }}
            style={{ width: smBtn, height: smBtn }}
            className={`${btnCls} ${hud.interactPrompt ? 'border-[#e2a442] text-[#f0be65]' : ''}`}
          >
            <Hand size={Math.round(18 * scale)} />
          </button>
          <button
            type="button"
            aria-label="Night Vision"
            onPointerDown={(e) => {
              e.stopPropagation();
              handlers.onNvgToggle();
            }}
            style={{ width: smBtn, height: smBtn }}
            className={`${btnCls} ${hud.nvgActive ? 'border-[#6ee08d] text-[#7dff9e] bg-[rgba(24,84,42,0.72)]' : ''}`}
          >
            <Eye size={Math.round(18 * scale)} />
          </button>
          <button
            type="button"
            aria-label="Switch Weapon"
            onPointerDown={(e) => {
              e.stopPropagation();
              handlers.onCycleWeapon();
            }}
            style={{ width: smBtn, height: smBtn }}
            className={btnCls}
          >
            <Layers size={Math.round(18 * scale)} />
          </button>
        </div>

        {/* Middle tactical row: Medkit, Grenade, Reload */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Use Medkit"
            onPointerDown={(e) => {
              e.stopPropagation();
              handlers.onHeal();
            }}
            style={{ width: smBtn, height: smBtn }}
            className={`${btnCls} text-[#6ee08d]`}
          >
            <BriefcaseMedical size={Math.round(18 * scale)} />
          </button>
          <button
            type="button"
            aria-label="Throw Grenade"
            onPointerDown={(e) => {
              e.stopPropagation();
              handlers.onGrenade();
            }}
            style={{ width: smBtn, height: smBtn }}
            className={`${btnCls} text-[#f0be65]`}
          >
            <Bomb size={Math.round(18 * scale)} />
          </button>
          <button
            type="button"
            aria-label="Reload"
            onPointerDown={(e) => {
              e.stopPropagation();
              handlers.onReload();
            }}
            style={{ width: smBtn, height: smBtn }}
            className={btnCls}
          >
            <RotateCw size={Math.round(18 * scale)} />
          </button>
        </div>

        {/* Bottom primary combat row: Crouch, Jump, Aim, Fire */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            aria-label="Crouch"
            onPointerDown={(e) => {
              e.stopPropagation();
              handlers.onCrouchToggle();
            }}
            style={{ width: mdBtn, height: mdBtn }}
            className={`${btnCls} ${hud.crouching ? 'border-[#8dc46a] bg-[rgba(141,196,106,0.28)]' : ''}`}
          >
            <ChevronDown size={Math.round(20 * scale)} />
          </button>
          <button
            type="button"
            aria-label="Jump"
            onPointerDown={(e) => {
              e.stopPropagation();
              handlers.onJump();
            }}
            style={{ width: mdBtn, height: mdBtn }}
            className={btnCls}
          >
            <ArrowUp size={Math.round(20 * scale)} />
          </button>
          <button
            type="button"
            aria-label="Aim"
            onPointerDown={(e) => {
              e.stopPropagation();
              toggleAim();
            }}
            style={{ width: aimBtn, height: aimBtn }}
            className={`${btnCls} ${aiming ? 'border-[#45c4f9] text-[#45c4f9] bg-[rgba(24,68,94,0.65)]' : ''}`}
          >
            <Crosshair size={Math.round(21 * scale)} />
          </button>
          <button
            type="button"
            aria-label="Fire"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.currentTarget.setPointerCapture(e.pointerId);
              setFiring(true);
              handlers.onFireChange(true);
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              setFiring(false);
              handlers.onFireChange(false);
            }}
            onPointerCancel={() => {
              setFiring(false);
              handlers.onFireChange(false);
            }}
            style={{ width: fireBtn, height: fireBtn }}
            className={`pointer-events-auto touch-none select-none rounded-full border-2 font-display text-xs tracking-[0.14em] uppercase flex items-center justify-center ${
              firing
                ? 'bg-[rgba(222,86,75,0.82)] border-[#ffb5ad] text-[#ffffff]'
                : 'bg-[rgba(176,54,44,0.62)] border-[#de564b] text-[#fff0ee]'
            }`}
          >
            FIRE
          </button>
        </div>
      </div>
    </>
  );
}
