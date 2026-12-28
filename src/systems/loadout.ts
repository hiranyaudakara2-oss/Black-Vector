import { WeaponId } from './types';

export type DifficultyId = 'recruit' | 'operator' | 'veteran' | 'black_vector';

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  tagline: string;
  enemyHpMult: number;
  enemyDamageMult: number;
  enemyVisualMult: number;
  enemyReactionMult: number; // higher = faster aim/alert
  playerDamageTakenMult: number;
  xpMult: number;
  startingArmor: number;
  startingGrenades: number;
  startingMedkitsSmall: number;
  startingMedkitsStandard: number;
  accentHex: string;
}

export const DIFFICULTY_ORDER: DifficultyId[] = ['recruit', 'operator', 'veteran', 'black_vector'];

export const DIFFICULTY_CONFIGS: Record<DifficultyId, DifficultyConfig> = {
  recruit: {
    id: 'recruit',
    label: 'RECRUIT',
    tagline: 'Balanced introduction with forgiving enemy accuracy.',
    enemyHpMult: 0.78,
    enemyDamageMult: 0.7,
    enemyVisualMult: 0.85,
    enemyReactionMult: 0.8,
    playerDamageTakenMult: 0.72,
    xpMult: 0.85,
    startingArmor: 75,
    startingGrenades: 4,
    startingMedkitsSmall: 2,
    startingMedkitsStandard: 1,
    accentHex: '#6ee08d',
  },
  operator: {
    id: 'operator',
    label: 'OPERATOR',
    tagline: 'Standard tactical combat balance across all operations.',
    enemyHpMult: 1.0,
    enemyDamageMult: 1.0,
    enemyVisualMult: 1.0,
    enemyReactionMult: 1.0,
    playerDamageTakenMult: 1.0,
    xpMult: 1.0,
    startingArmor: 50,
    startingGrenades: 3,
    startingMedkitsSmall: 1,
    startingMedkitsStandard: 0,
    accentHex: '#8dc46a',
  },
  veteran: {
    id: 'veteran',
    label: 'VETERAN',
    tagline: 'Sharp hostile patrols, faster reactions, tougher firefights.',
    enemyHpMult: 1.24,
    enemyDamageMult: 1.28,
    enemyVisualMult: 1.18,
    enemyReactionMult: 1.25,
    playerDamageTakenMult: 1.22,
    xpMult: 1.35,
    startingArmor: 40,
    startingGrenades: 3,
    startingMedkitsSmall: 1,
    startingMedkitsStandard: 0,
    accentHex: '#e2a442',
  },
  black_vector: {
    id: 'black_vector',
    label: 'BLACK VECTOR',
    tagline: 'Unforgiving elite squads, lethal damage, maximum reward.',
    enemyHpMult: 1.48,
    enemyDamageMult: 1.55,
    enemyVisualMult: 1.32,
    enemyReactionMult: 1.45,
    playerDamageTakenMult: 1.48,
    xpMult: 1.75,
    startingArmor: 25,
    startingGrenades: 2,
    startingMedkitsSmall: 1,
    startingMedkitsStandard: 0,
    accentHex: '#de564b',
  },
};

export type OpticId = 'iron' | 'red_dot' | 'holo' | 'acog';
export type TacticalGadgetId = 'nvg_pro' | 'extra_frags' | 'extra_medkits' | 'ballistic_plate';

export interface LoadoutConfig {
  primary: WeaponId;
  suppressor: boolean;
  optic: OpticId;
  gadget: TacticalGadgetId;
}

export const DEFAULT_LOADOUT: LoadoutConfig = {
  primary: 'assault',
  suppressor: false,
  optic: 'red_dot',
  gadget: 'nvg_pro',
};

export const PRIMARY_WEAPON_CHOICES: WeaponId[] = ['assault', 'battle', 'smg', 'shotgun', 'sniper'];

export const OPTIC_CONFIGS: Record<
  OpticId,
  { label: string; desc: string; adsFovOffset: number; spreadMult: number }
> = {
  iron: { label: 'Iron Sights', desc: 'Fast snap, stock zoom', adsFovOffset: 2, spreadMult: 1.0 },
  red_dot: { label: 'Red Dot', desc: 'Crisp sight picture, -12% spread', adsFovOffset: -2, spreadMult: 0.88 },
  holo: { label: 'Holo Sight', desc: 'Balanced medium optic, -16% spread', adsFovOffset: -5, spreadMult: 0.84 },
  acog: { label: '2× Tactical', desc: 'Long-range magnification, -22% spread', adsFovOffset: -11, spreadMult: 0.78 },
};

export const GADGET_CONFIGS: Record<
  TacticalGadgetId,
  { label: string; shortDesc: string }
> = {
  nvg_pro: { label: 'NVG Pro Cell', shortDesc: '2× Night Vision endurance & fast recharge' },
  extra_frags: { label: 'Frag Bandolier', shortDesc: '+2 Starting Frag Grenades' },
  extra_medkits: { label: 'Trauma Pack', shortDesc: '+1 Standard & +1 Small Medkit' },
  ballistic_plate: { label: 'Ballistic Plate', shortDesc: '+35 Starting Armor' },
};

export function mergeLoadout(partial?: Partial<LoadoutConfig> | null): LoadoutConfig {
  if (!partial || typeof partial !== 'object') return { ...DEFAULT_LOADOUT };
  const primary: WeaponId = PRIMARY_WEAPON_CHOICES.includes(partial.primary as WeaponId)
    ? (partial.primary as WeaponId)
    : DEFAULT_LOADOUT.primary;
  const optic: OpticId = partial.optic && partial.optic in OPTIC_CONFIGS
    ? (partial.optic as OpticId)
    : DEFAULT_LOADOUT.optic;
  const gadget: TacticalGadgetId = partial.gadget && partial.gadget in GADGET_CONFIGS
    ? (partial.gadget as TacticalGadgetId)
    : DEFAULT_LOADOUT.gadget;
  return {
    primary,
    suppressor: Boolean(partial.suppressor),
    optic,
    gadget,
  };
}

export function mergeDifficulty(val?: unknown): DifficultyId {
  if (val === 'iron_veil') return 'black_vector';
  if (typeof val === 'string' && val in DIFFICULTY_CONFIGS) {
    return val as DifficultyId;
  }
  return 'operator';
}
