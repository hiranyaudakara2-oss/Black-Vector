export type ControlAction =
  | 'forward'
  | 'backward'
  | 'left'
  | 'right'
  | 'jump'
  | 'sprint'
  | 'crouch'
  | 'interact'
  | 'pickup'
  | 'reload'
  | 'grenade'
  | 'heal'
  | 'radar'
  | 'radio'
  | 'inspect'
  | 'nvg';

export type KeyBindings = Record<ControlAction, string>;

export const DEFAULT_KEY_BINDINGS: KeyBindings = {
  forward: 'KeyW',
  backward: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  jump: 'Space',
  sprint: 'ShiftLeft',
  crouch: 'ControlLeft',
  interact: 'KeyE',
  pickup: 'KeyF',
  reload: 'KeyR',
  grenade: 'KeyG',
  heal: 'KeyH',
  radar: 'KeyQ',
  radio: 'KeyV',
  inspect: 'KeyI',
  nvg: 'KeyN',
};

export interface ControlMeta {
  action: ControlAction;
  label: string;
  shortDesc: string;
  group: 'Movement' | 'Combat' | 'Interaction';
}

export const CONTROL_ORDER: ControlAction[] = [
  'forward',
  'backward',
  'left',
  'right',
  'jump',
  'sprint',
  'crouch',
  'reload',
  'grenade',
  'heal',
  'inspect',
  'interact',
  'pickup',
  'radar',
  'radio',
  'nvg',
];

export const CONTROL_META: Record<ControlAction, ControlMeta> = {
  forward: { action: 'forward', label: 'Move Forward', shortDesc: 'Advance in aim direction', group: 'Movement' },
  backward: { action: 'backward', label: 'Move Backward', shortDesc: 'Step back from cover', group: 'Movement' },
  left: { action: 'left', label: 'Move Left', shortDesc: 'Strafe left', group: 'Movement' },
  right: { action: 'right', label: 'Move Right', shortDesc: 'Strafe right', group: 'Movement' },
  jump: { action: 'jump', label: 'Jump', shortDesc: 'Leap obstacles & ledges', group: 'Movement' },
  sprint: { action: 'sprint', label: 'Sprint', shortDesc: 'Hold to run faster (uses stamina)', group: 'Movement' },
  crouch: { action: 'crouch', label: 'Crouch', shortDesc: 'Lower profile & steady aim', group: 'Movement' },
  reload: { action: 'reload', label: 'Reload Weapon', shortDesc: 'Swap magazine', group: 'Combat' },
  grenade: { action: 'grenade', label: 'Throw Grenade', shortDesc: 'Hold to aim arc, release to throw', group: 'Combat' },
  heal: { action: 'heal', label: 'Use Medical Kit', shortDesc: 'Apply medkit to restore health', group: 'Combat' },
  inspect: { action: 'inspect', label: 'Inspect Weapon / Gear', shortDesc: 'Interactive 3D view of weapons & loadout items', group: 'Combat' },
  interact: { action: 'interact', label: 'Interact', shortDesc: 'Open doors, activate switches & collect', group: 'Interaction' },
  pickup: { action: 'pickup', label: 'Pick Up Items', shortDesc: 'Quick-collect nearby gear & intel', group: 'Interaction' },
  radar: { action: 'radar', label: 'Radar Scan', shortDesc: 'Pulse minimap to reveal hostiles', group: 'Interaction' },
  radio: { action: 'radio', label: 'Push-to-Talk Radio', shortDesc: 'Hold to communicate with Command', group: 'Interaction' },
  nvg: { action: 'nvg', label: 'Night Vision (NVG)', shortDesc: 'Toggle tactical night vision goggles', group: 'Interaction' },
};

const RESERVED_KEYS = new Set(['Escape', 'Tab', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6']);

export function formatKeyLabel(code: string): string {
  if (!code) return '?';
  if (code.startsWith('Key')) return code.slice(3).toUpperCase();
  if (code.startsWith('Digit')) return code.slice(5);
  switch (code) {
    case 'Space':
      return 'SPACE';
    case 'ShiftLeft':
    case 'ShiftRight':
      return 'SHIFT';
    case 'ControlLeft':
    case 'ControlRight':
      return 'CTRL';
    case 'AltLeft':
    case 'AltRight':
      return 'ALT';
    case 'Enter':
      return 'ENTER';
    case 'Backspace':
      return 'BKSP';
    case 'ArrowUp':
      return '↑';
    case 'ArrowDown':
      return '↓';
    case 'ArrowLeft':
      return '←';
    case 'ArrowRight':
      return '→';
    case 'Escape':
      return 'ESC';
    case 'Tab':
      return 'TAB';
    case 'CapsLock':
      return 'CAPS';
    case 'Backquote':
      return '`';
    case 'Minus':
      return '-';
    case 'Equal':
      return '=';
    case 'BracketLeft':
      return '[';
    case 'BracketRight':
      return ']';
    case 'Semicolon':
      return ';';
    case 'Quote':
      return "'";
    case 'Comma':
      return ',';
    case 'Period':
      return '.';
    case 'Slash':
      return '/';
    default:
      return code.toUpperCase().slice(0, 6);
  }
}

export function normalizeKeyCode(code: string): string {
  if (code === 'ShiftRight') return 'ShiftLeft';
  if (code === 'ControlRight') return 'ControlLeft';
  if (code === 'AltRight') return 'AltLeft';
  return code;
}

export function matchesBinding(bindings: KeyBindings, action: ControlAction, eventCode: string): boolean {
  const bound = bindings[action] || DEFAULT_KEY_BINDINGS[action];
  const ev = normalizeKeyCode(eventCode);
  return normalizeKeyCode(bound) === ev;
}

export function rebindKey(
  current: KeyBindings,
  action: ControlAction,
  rawCode: string
): { bindings: KeyBindings; swappedWith?: ControlAction; rejectedReason?: string } {
  const code = normalizeKeyCode(rawCode);
  if (RESERVED_KEYS.has(code)) {
    return {
      bindings: current,
      rejectedReason: `${formatKeyLabel(code)} is reserved for system navigation or weapon slots.`,
    };
  }

  const prevCode = current[action];
  if (normalizeKeyCode(prevCode) === code) {
    return { bindings: current };
  }

  let conflictAction: ControlAction | undefined;
  for (const key of CONTROL_ORDER) {
    if (key !== action && normalizeKeyCode(current[key]) === code) {
      conflictAction = key;
      break;
    }
  }

  const next: KeyBindings = { ...current, [action]: code };
  if (conflictAction) {
    next[conflictAction] = prevCode;
  }

  return {
    bindings: next,
    swappedWith: conflictAction,
  };
}

export function mergeKeyBindings(partial?: Partial<KeyBindings> | null): KeyBindings {
  const out: KeyBindings = { ...DEFAULT_KEY_BINDINGS };
  if (!partial || typeof partial !== 'object') return out;
  for (const action of CONTROL_ORDER) {
    const val = partial[action];
    if (typeof val === 'string' && val.length > 0 && !RESERVED_KEYS.has(val)) {
      out[action] = normalizeKeyCode(val);
    }
  }
  // Ensure legacy saves with inspect bound to V migrate cleanly for Push-to-Talk Radio on V
  if (!partial.radio && out.inspect === 'KeyV') {
    out.inspect = 'KeyI';
    out.radio = 'KeyV';
  }
  return out;
}
