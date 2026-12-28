import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bomb,
  Crosshair,
  Footprints,
  HeartPulse,
  Keyboard,
  Mouse,
  ShieldAlert,
  Target,
  Wrench,
  Play,
} from 'lucide-react';
import { ControlAction, KeyBindings, formatKeyLabel, normalizeKeyCode } from '../systems/controls';
import { TacticalButton } from './components';

type TutorialSectionId =
  | 'movement'
  | 'mouse'
  | 'combat'
  | 'weapons'
  | 'grenades'
  | 'health'
  | 'interaction'
  | 'objectives'
  | 'tips';

interface KeyDef {
  code: string;
  label?: string;
  width?: string;
}

const KEYBOARD_ROWS: KeyDef[][] = [
  [
    { code: 'Escape', label: 'ESC', width: 'w-12' },
    { code: 'Digit1', label: '1' },
    { code: 'Digit2', label: '2' },
    { code: 'Digit3', label: '3' },
    { code: 'Digit4', label: '4' },
    { code: 'Digit5', label: '5' },
    { code: 'Digit6', label: '6' },
    { code: 'Digit7', label: '7' },
    { code: 'Digit8', label: '8' },
    { code: 'Digit9', label: '9' },
    { code: 'Digit0', label: '0' },
  ],
  [
    { code: 'Tab', label: 'TAB', width: 'w-14' },
    { code: 'KeyQ', label: 'Q' },
    { code: 'KeyW', label: 'W' },
    { code: 'KeyE', label: 'E' },
    { code: 'KeyR', label: 'R' },
    { code: 'KeyT', label: 'T' },
    { code: 'KeyY', label: 'Y' },
    { code: 'KeyU', label: 'U' },
    { code: 'KeyI', label: 'I' },
    { code: 'KeyO', label: 'O' },
    { code: 'KeyP', label: 'P' },
  ],
  [
    { code: 'CapsLock', label: 'CAPS', width: 'w-16' },
    { code: 'KeyA', label: 'A' },
    { code: 'KeyS', label: 'S' },
    { code: 'KeyD', label: 'D' },
    { code: 'KeyF', label: 'F' },
    { code: 'KeyG', label: 'G' },
    { code: 'KeyH', label: 'H' },
    { code: 'KeyJ', label: 'J' },
    { code: 'KeyK', label: 'K' },
    { code: 'KeyL', label: 'L' },
  ],
  [
    { code: 'ShiftLeft', label: 'SHIFT', width: 'w-20' },
    { code: 'KeyZ', label: 'Z' },
    { code: 'KeyX', label: 'X' },
    { code: 'KeyC', label: 'C' },
    { code: 'KeyV', label: 'V' },
    { code: 'KeyB', label: 'B' },
    { code: 'KeyN', label: 'N' },
    { code: 'KeyM', label: 'M' },
  ],
  [
    { code: 'ControlLeft', label: 'CTRL', width: 'w-16' },
    { code: 'AltLeft', label: 'ALT', width: 'w-14' },
    { code: 'Space', label: 'SPACE', width: 'w-52' },
    { code: 'ArrowLeft', label: '←' },
    { code: 'ArrowUp', label: '↑' },
    { code: 'ArrowDown', label: '↓' },
    { code: 'ArrowRight', label: '→' },
  ],
];

function GamingMouseDiagram({
  highlight,
}: {
  highlight: 'move' | 'lmb' | 'rmb' | 'wheel' | 'all' | 'none';
}) {
  const lmbActive = highlight === 'lmb' || highlight === 'all';
  const rmbActive = highlight === 'rmb' || highlight === 'all';
  const wheelActive = highlight === 'wheel' || highlight === 'all';
  const moveActive = highlight === 'move' || highlight === 'all';

  return (
    <div className="flex flex-col items-center gap-2 p-3 bg-[rgba(10,13,14,0.88)] border border-[rgba(154,168,152,0.2)] rounded-sm">
      <div className="text-[10px] font-mono-num tracking-[0.16em] text-[#9aa39b] uppercase">
        Tactical Mouse
      </div>
      <div className={`relative ${moveActive ? 'animate-mouse-move' : ''}`}>
        <svg viewBox="0 0 120 156" className="w-[104px] h-[136px]">
          {/* Outer shell */}
          <path
            d="M60 12 C28 12 18 34 18 68 L18 104 C18 134 36 146 60 146 C84 146 102 134 102 104 L102 68 C102 34 92 12 60 12 Z"
            fill="#151b1a"
            stroke={moveActive ? '#8dc46a' : 'rgba(154,168,152,0.4)'}
            strokeWidth={moveActive ? '2.5' : '1.6'}
          />
          {/* Left button */}
          <path
            d="M58 14 C30 15 20 35 20 66 L58 66 Z"
            fill={lmbActive ? 'rgba(141,196,106,0.48)' : 'rgba(255,255,255,0.03)'}
            stroke={lmbActive ? '#8dc46a' : 'rgba(154,168,152,0.25)'}
            strokeWidth="1.4"
          />
          {/* Right button */}
          <path
            d="M62 14 C90 15 100 35 100 66 L62 66 Z"
            fill={rmbActive ? 'rgba(226,164,66,0.48)' : 'rgba(255,255,255,0.03)'}
            stroke={rmbActive ? '#e2a442' : 'rgba(154,168,152,0.25)'}
            strokeWidth="1.4"
          />
          {/* Scroll wheel */}
          <rect
            x="54"
            y="30"
            width="12"
            height="26"
            rx="5"
            fill={wheelActive ? '#45c4f9' : '#262e2c'}
            stroke={wheelActive ? '#b5ecff' : 'rgba(154,168,152,0.4)'}
            strokeWidth="1.3"
          />
          {/* Palm accent line */}
          <line x1="60" y1="74" x2="60" y2="96" stroke="rgba(141,196,106,0.35)" strokeWidth="2" />
          {/* LMB / RMB labels */}
          <text x="38" y="47" textAnchor="middle" fill={lmbActive ? '#eef2ed' : '#7c857e'} fontSize="9" fontWeight="700">
            LMB
          </text>
          <text x="82" y="47" textAnchor="middle" fill={rmbActive ? '#eef2ed' : '#7c857e'} fontSize="9" fontWeight="700">
            RMB
          </text>
        </svg>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10px] font-mono-num text-[#b2bab2] w-full">
        <span className={lmbActive ? 'text-[#8dc46a]' : ''}>LMB: Fire</span>
        <span className={rmbActive ? 'text-[#e2a442]' : ''}>RMB: Aim</span>
        <span className={wheelActive ? 'text-[#45c4f9]' : ''}>Wheel: Switch</span>
        <span className={moveActive ? 'text-[#8dc46a]' : ''}>Move: Look</span>
      </div>
    </div>
  );
}

function KeyCap({ label, wide = false, accent = 'green' }: { label: string; wide?: boolean; accent?: 'green' | 'amber' | 'blue' }) {
  const colorCls =
    accent === 'amber'
      ? 'border-[#e2a442] text-[#f0be65] bg-[rgba(226,164,66,0.12)]'
      : accent === 'blue'
        ? 'border-[#45c4f9] text-[#9ae2ff] bg-[rgba(69,196,249,0.12)]'
        : 'border-[#8dc46a] text-[#a9e087] bg-[rgba(141,196,106,0.12)]';
  return (
    <span
      className={`inline-flex items-center justify-center ${
        wide ? 'px-3 min-w-[64px]' : 'px-2 min-w-[30px]'
      } h-7 text-[11px] font-mono-num font-semibold rounded-[3px] border shadow-[0_2px_0_#1a201d] ${colorCls}`}
    >
      {label}
    </span>
  );
}

export function HowToPlayModal({
  bindings,
  onBack,
  onLaunchTraining,
  onOpenSettings,
  compact = false,
}: {
  bindings: KeyBindings;
  onBack: () => void;
  onLaunchTraining?: () => void;
  onOpenSettings?: () => void;
  compact?: boolean;
}) {
  const [section, setSection] = useState<TutorialSectionId>('movement');

  const k = (action: ControlAction) => formatKeyLabel(bindings[action]);
  const codeOf = (action: ControlAction) => normalizeKeyCode(bindings[action]);

  const sections = useMemo(
    () => [
      { id: 'movement' as const, label: 'Basic Movement', icon: Footprints },
      { id: 'mouse' as const, label: 'Mouse Controls', icon: Mouse },
      { id: 'combat' as const, label: 'Combat Controls', icon: Crosshair },
      { id: 'weapons' as const, label: 'Weapon Controls', icon: Target },
      { id: 'grenades' as const, label: 'Grenade Controls', icon: Bomb },
      { id: 'health' as const, label: 'Health & Healing', icon: HeartPulse },
      { id: 'interaction' as const, label: 'Interaction', icon: Wrench },
      { id: 'objectives' as const, label: 'Mission Objectives', icon: ShieldAlert },
      { id: 'tips' as const, label: 'Advanced Tips', icon: Keyboard },
    ],
    []
  );

  // Highlighted keyboard codes & mouse action for the current section
  const { activeCodes, mouseHighlight, rows, note } = useMemo(() => {
    switch (section) {
      case 'movement':
        return {
          activeCodes: new Set([
            codeOf('forward'),
            codeOf('left'),
            codeOf('backward'),
            codeOf('right'),
            codeOf('jump'),
            codeOf('sprint'),
            codeOf('crouch'),
          ]),
          mouseHighlight: 'none' as const,
          note: `Hold ${k('sprint')} to sprint across open ground. Hold ${k('crouch')} to steady aim behind low cover.`,
          rows: [
            { keys: [k('forward')], title: 'Move Forward', desc: 'Advance toward your aim direction.' },
            { keys: [k('left'), k('backward'), k('right')], title: 'Strafe & Retreat', desc: 'Sidestep fire or fall back behind cover.' },
            { keys: [k('sprint')], title: 'Sprint', desc: `Hold ${k('sprint')} while moving forward to sprint faster (uses stamina).` },
            { keys: [k('jump')], title: 'Jump', desc: 'Clear barriers, climb onto crates, or hop gaps.' },
            { keys: [k('crouch')], title: 'Crouch', desc: 'Lower your silhouette and reduce weapon recoil.' },
          ],
        };
      case 'mouse':
        return {
          activeCodes: new Set(['Escape']),
          mouseHighlight: 'all' as const,
          note: 'Click inside the game viewport during a mission to lock the cursor for crisp 360° aiming.',
          rows: [
            { keys: ['MOVE'], title: 'Camera Look', desc: 'Look left, right, up, and down smoothly.' },
            { keys: ['LMB'], title: 'Fire Weapon', desc: 'Click for single shots or hold for automatic rifles/SMGs.' },
            { keys: ['RMB'], title: 'Aim Down Sights', desc: 'Tighten reticle spread and engage sniper 6× scope.' },
            { keys: ['WHEEL'], title: 'Switch Weapons', desc: 'Scroll up/down to cycle your 6-weapon loadout.' },
          ],
        };
      case 'combat':
        return {
          activeCodes: new Set([codeOf('reload'), codeOf('crouch'), codeOf('radar'), 'Escape']),
          mouseHighlight: 'all' as const,
          note: 'Enemies have realistic vision cones and hearing ranges. Use cover and crouch before opening fire.',
          rows: [
            { keys: ['LMB'], title: 'Primary Fire', desc: 'Aim for headshots (gold hit marker) to drop armored enemies fast.' },
            { keys: ['RMB'], title: 'Precision Aim', desc: 'Reduces recoil and hip-fire spread dramatically.' },
            { keys: [k('reload')], title: 'Reload', desc: 'Swap magazines during breaks in fire.' },
            { keys: [k('radar')], title: 'Tactical Radar Ping', desc: 'Pulse the minimap to reveal nearby enemies through walls.' },
            { keys: ['ESC'], title: 'Pause Mission', desc: 'Freeze the battlefield to review objectives or adjust settings.' },
          ],
        };
      case 'weapons':
        return {
          activeCodes: new Set(['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', codeOf('reload'), codeOf('inspect')]),
          mouseHighlight: 'wheel' as const,
          note: 'All 6 tactical weapons remain available in every mission — pick the right tool for range and cover.',
          rows: [
            { keys: ['1'], title: 'Assault Rifle (M4A1)', desc: 'Balanced automatic rifle for mid-range firefights.' },
            { keys: ['2'], title: 'Battle Rifle (SCAR-H)', desc: 'High-impact precision rifle for heavy armor.' },
            { keys: ['3'], title: 'SMG (MP7)', desc: 'Rapid close-quarters clearing inside buildings.' },
            { keys: ['4'], title: 'Shotgun (M870)', desc: 'Devastating spread at doorways and corners.' },
            { keys: ['5'], title: 'Sniper Rifle (M24)', desc: '6× scope for long-range overwatch and watchtowers.' },
            { keys: ['6'], title: 'Sidearm (P226)', desc: 'Fast backup pistol when primaries run dry.' },
            { keys: [k('inspect')], title: 'Inspect Weapon', desc: 'Raise and examine your currently equipped firearm.' },
          ],
        };
      case 'grenades':
        return {
          activeCodes: new Set([codeOf('grenade')]),
          mouseHighlight: 'move' as const,
          note: `Hold ${k('grenade')} to view the live 3D throwing arc and charge power. Release ${k('grenade')} to throw.`,
          rows: [
            { keys: [k('grenade')], title: 'Prepare Frag Grenade', desc: 'Hold to pull pin and display the glowing trajectory arc.' },
            { keys: ['RELEASE'], title: 'Throw Grenade', desc: 'Longer hold increases throw velocity and bounce distance.' },
            { keys: ['PHYSICS'], title: 'Ricochet & Blast Radius', desc: 'Grenades bounce off walls/floors and force enemies into cover.' },
            { keys: ['HUD'], title: 'Proximity Warning', desc: 'A red directional indicator warns when a live grenade is nearby.' },
          ],
        };
      case 'health':
        return {
          activeCodes: new Set([codeOf('heal'), codeOf('interact')]),
          mouseHighlight: 'none' as const,
          note: 'Medical kits come in three tiers (Small +25, Standard +50, Advanced +100). Healing stops automatically if your HP is already 100%.',
          rows: [
            { keys: [k('heal')], title: 'Use Medical Kit', desc: 'Starts a timed healing animation to restore HP safely behind cover.' },
            { keys: [k('interact')], title: 'Collect Medkits', desc: `Walk near dropped medkit cases and press ${k('interact')} to pack them.` },
            { keys: ['TIERS'], title: 'Smart Selection', desc: 'Automatically uses the smallest kit that best fits your missing health.' },
          ],
        };
      case 'interaction':
        return {
          activeCodes: new Set([codeOf('interact'), codeOf('pickup'), codeOf('radar'), codeOf('radio'), codeOf('nvg')]),
          mouseHighlight: 'none' as const,
          note: `Press ${k('interact')} near doors, terminals, and intel. Press ${k('nvg')} for Night Vision Goggles. Hold ${k('radio')} for radio PTT.`,
          rows: [
            { keys: [k('interact')], title: 'Doors, Terminals & Ropes', desc: 'Breach doors, hack consoles, disable alarms, and mount ropes.' },
            { keys: [k('nvg')], title: 'Night Vision Goggles', desc: 'Toggle phosphor-green low-light optics with rechargeable battery.' },
            { keys: [k('radar')], title: 'Radar Scan', desc: 'Ping nearby threats, supplies, and intel onto the minimap.' },
            { keys: [k('radio')], title: 'Walkie-Talkie PTT', desc: 'Hold to transmit — press 1 (Sitrep), 2 (Ping), or 3 (Extract).' },
          ],
        };
      case 'objectives':
        return {
          activeCodes: new Set([codeOf('interact'), codeOf('radar'), 'Escape']),
          mouseHighlight: 'move' as const,
          note: 'Check your top-left checklist and rotating circular minimap for objective markers and extraction zones.',
          rows: [
            { keys: ['MINIMAP'], title: 'Real-Time Navigation', desc: 'Shows roads, buildings, objectives, extraction, and spotted hostiles.' },
            { keys: ['INTEL'], title: 'Objective Types', desc: 'Destroy targets, hack terminals, rescue assets, defend perimeters, and extract.' },
            { keys: ['STEALTH'], title: 'Strict Visibility', desc: 'Unseen enemies stay hidden until spotted, radio-reported, or scanned.' },
          ],
        };
      case 'tips':
        return {
          activeCodes: new Set([codeOf('crouch'), codeOf('sprint'), codeOf('grenade'), codeOf('radar'), codeOf('heal')]),
          mouseHighlight: 'rmb' as const,
          note: 'Stay mobile, break line of sight when engaged, and save frag grenades for enemies entrenched behind cover.',
          rows: [
            { keys: ['COVER'], title: 'Break Sightlines', desc: 'If enemies go ALERT or ENGAGED, reposition behind buildings so they lose track.' },
            { keys: ['ROOFTOPS'], title: 'High Ground Advantage', desc: 'Use exterior stairs on marked outposts to flank squads from above.' },
            { keys: ['HEADSHOT'], title: 'Gold Hit Markers', desc: 'Aim high on heavy troopers and bosses to bypass armor faster.' },
            { keys: ['FALL DMG'], title: 'Watch High Drops', desc: 'High rooftop falls deal damage — use stairs or lower ledges.' },
          ],
        };
    }
  }, [section, bindings]);

  const activeLabels = useMemo(() => {
    const map = new Map<string, string>();
    // Map bound code -> short action tag
    const add = (a: ControlAction, tag: string) => {
      const code = normalizeKeyCode(bindings[a]);
      if (activeCodes.has(code)) map.set(code, tag);
    };
    add('forward', 'FWD');
    add('backward', 'BACK');
    add('left', 'LEFT');
    add('right', 'RIGHT');
    add('jump', 'JUMP');
    add('sprint', 'RUN');
    add('crouch', 'DUCK');
    add('reload', 'RLD');
    add('grenade', 'FRAG');
    add('heal', 'HEAL');
    add('interact', 'USE');
    add('pickup', 'PICK');
    add('radar', 'SCAN');
    add('radio', 'PTT');
    add('nvg', 'NVG');
    add('inspect', 'LOOK');
    return map;
  }, [activeCodes, bindings]);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6 ${
        compact ? 'bg-[rgba(7,9,10,0.9)]' : 'bg-[rgba(7,9,10,0.95)]'
      }`}
    >
      <div className="w-full max-w-6xl max-h-[92vh] flex flex-col bg-[rgba(14,18,19,0.98)] border border-[rgba(154,168,152,0.26)] rounded-sm overflow-hidden animate-fade-in">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-[rgba(154,168,152,0.16)] bg-[rgba(9,12,13,0.9)]">
          <div>
            <div className="text-[11px] font-mono-num tracking-[0.22em] text-[#8dc46a] uppercase">
              Black Vector · Field Manual
            </div>
            <h2 className="font-display text-3xl font-bold text-[#eef2ed] leading-none mt-0.5">
              How to Play
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            {onOpenSettings && (
              <TacticalButton variant="secondary" onClick={onOpenSettings} className="px-3.5 py-2 text-xs">
                Customize Keys
              </TacticalButton>
            )}
            {onLaunchTraining && (
              <TacticalButton
                variant="primary"
                onClick={onLaunchTraining}
                className="px-4 py-2 text-xs flex items-center gap-1.5"
              >
                <Play size={13} /> Training Ground
              </TacticalButton>
            )}
            <TacticalButton variant="ghost" onClick={onBack} className="px-3 py-2 text-xs flex items-center gap-1.5">
              <ArrowLeft size={14} /> Back
            </TacticalButton>
          </div>
        </div>

        {/* Main Body */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* Section Navigation */}
          <aside className="lg:w-56 shrink-0 border-b lg:border-b-0 lg:border-r border-[rgba(154,168,152,0.14)] bg-[rgba(10,13,14,0.65)] p-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-y-auto th-scroll">
            {sections.map((s) => {
              const Icon = s.icon;
              const active = section === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSection(s.id)}
                  className={`flex items-center gap-2.5 px-3 py-2 text-left text-xs font-medium tracking-[0.04em] rounded-sm whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[rgba(141,196,106,0.16)] text-[#a9e087] border border-[rgba(141,196,106,0.45)]'
                      : 'text-[#9aa39b] hover:text-[#e7ebe6] border border-transparent hover:bg-[rgba(255,255,255,0.04)]'
                  }`}
                >
                  <Icon size={14} className={active ? 'text-[#8dc46a]' : 'text-[#6a736c]'} />
                  <span>{s.label}</span>
                </button>
              );
            })}
          </aside>

          {/* Content + Visual Keyboard & Mouse */}
          <div className="flex-1 min-h-0 overflow-y-auto th-scroll p-5 md:p-6 flex flex-col gap-5">
            {/* Highlight Banner */}
            <div className="px-4 py-3 bg-[rgba(141,196,106,0.08)] border-l-2 border-[#8dc46a] text-sm text-[#dbe3da]">
              {note}
            </div>

            {/* Keycap Explanation Rows */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {rows.map((r) => (
                <div
                  key={r.title}
                  className="p-3 bg-[rgba(20,25,25,0.85)] border border-[rgba(154,168,152,0.16)] rounded-sm flex items-start gap-3"
                >
                  <div className="flex items-center gap-1 shrink-0 pt-0.5">
                    {r.keys.map((keyLabel) => (
                      <KeyCap
                        key={keyLabel}
                        label={keyLabel}
                        wide={keyLabel.length > 2}
                        accent={
                          keyLabel === 'RMB'
                            ? 'amber'
                            : keyLabel === 'WHEEL' || keyLabel === 'MINIMAP'
                              ? 'blue'
                              : 'green'
                        }
                      />
                    ))}
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-base tracking-[0.04em] text-[#eef2ed] leading-tight">
                      {r.title}
                    </div>
                    <div className="text-xs text-[#9aa39b] mt-0.5 leading-snug">{r.desc}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Visual Keyboard + Gaming Mouse Diagrams */}
            <div className="pt-2 border-t border-[rgba(154,168,152,0.12)] flex flex-col xl:flex-row gap-4 items-stretch">
              <div className="flex-1 p-3.5 bg-[rgba(10,13,14,0.88)] border border-[rgba(154,168,152,0.2)] rounded-sm overflow-x-auto">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-[10px] font-mono-num tracking-[0.16em] text-[#9aa39b] uppercase">
                    Live Keyboard Layout (Custom Bindings)
                  </span>
                  <span className="text-[10px] font-mono-num text-[#8dc46a]">
                    Highlighted = Active Section
                  </span>
                </div>
                <div className="flex flex-col gap-1.5 min-w-[540px]">
                  {KEYBOARD_ROWS.map((row, rIdx) => (
                    <div key={rIdx} className="flex items-center gap-1.5">
                      {row.map((keyDef) => {
                        const isActive = activeCodes.has(keyDef.code);
                        const actionTag = activeLabels.get(keyDef.code);
                        return (
                          <div
                            key={keyDef.code}
                            className={`${keyDef.width ?? 'w-10'} h-10 rounded-[3px] border flex flex-col items-center justify-center font-mono-num transition-colors ${
                              isActive
                                ? 'bg-[rgba(141,196,106,0.22)] border-[#8dc46a] text-[#eef2ed] animate-keycap-active'
                                : 'bg-[#171d1c] border-[rgba(154,168,152,0.18)] text-[#7c857e] shadow-[0_3px_0_#0d1110]'
                            }`}
                          >
                            <span className="text-[11px] font-semibold leading-none">
                              {keyDef.label}
                            </span>
                            {actionTag && (
                              <span className="text-[8px] tracking-[0.04em] text-[#a9e087] mt-0.5 leading-none">
                                {actionTag}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>

              <GamingMouseDiagram highlight={mouseHighlight} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
