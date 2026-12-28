import { KeyBindings, formatKeyLabel } from './controls';
import { BiomeType, MissionDef } from './types';

export interface LoadingErrorInfo {
  resource: string;
  detail: string;
  recoverable: boolean;
}

export interface LoadingProgressEvent {
  progress: number;
  stageIndex: number;
  totalStages: number;
  stageLabel: string;
  statusText: string;
  warning?: string;
}

export interface MissionArtworkMeta {
  missionId: number;
  imageUrl?: string;
  accentHex: string;
  bgGradient: string;
  atmosphere: 'mist' | 'rain' | 'snow' | 'sand' | 'embers' | 'bunker';
  label: string;
}

/**
 * High-fidelity generated artwork for priority missions, plus bespoke atmospheric
 * SVG/CSS themes for remaining missions so every mission has a distinct loading backdrop.
 */
const BASE_PREFIX = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
const img = (file: string) => `${BASE_PREFIX}src/assets/images/${file}`;

export const MISSION_ARTWORK: Record<number, MissionArtworkMeta> = {
  [-1]: {
    missionId: -1,
    accentHex: '#8dc46a',
    bgGradient:
      'radial-gradient(ellipse 75% 55% at 62% 38%, rgba(74, 102, 72, 0.42) 0%, rgba(14, 19, 17, 0.96) 64%, #060809 100%)',
    atmosphere: 'mist',
    label: 'Tactical Proving Grounds',
  },
  0: {
    missionId: 0,
    imageUrl: img('mission_01_jungle_1798457540851.jpg'),
    accentHex: '#8dc46a',
    bgGradient:
      'radial-gradient(ellipse 80% 60% at 65% 40%, rgba(84, 118, 76, 0.36) 0%, rgba(12, 18, 15, 0.95) 68%, #060809 100%)',
    atmosphere: 'mist',
    label: 'Combat Readiness Course',
  },
  1: {
    missionId: 1,
    imageUrl: img('mission_01_jungle_1798457540851.jpg'),
    accentHex: '#9ac972',
    bgGradient:
      'radial-gradient(ellipse 80% 58% at 60% 35%, rgba(82, 112, 72, 0.42) 0%, rgba(12, 17, 13, 0.96) 70%, #050706 100%)',
    atmosphere: 'mist',
    label: 'Jungle Outpost · Humid Daylight',
  },
  2: {
    missionId: 2,
    imageUrl: img('mission_02_warehouse_1798457539369.jpg'),
    accentHex: '#6fa8d6',
    bgGradient:
      'radial-gradient(ellipse 75% 58% at 55% 32%, rgba(36, 68, 98, 0.45) 0%, rgba(10, 14, 20, 0.96) 70%, #050709 100%)',
    atmosphere: 'rain',
    label: 'Industrial Docklands · Night Ops',
  },
  3: {
    missionId: 3,
    imageUrl: img('mission_03_mountain_1798457541991.jpg'),
    accentHex: '#e2a442',
    bgGradient:
      'radial-gradient(ellipse 78% 55% at 52% 40%, rgba(122, 86, 52, 0.38) 0%, rgba(16, 20, 26, 0.96) 70%, #06080a 100%)',
    atmosphere: 'mist',
    label: 'Alpine Relay Station · Dusk',
  },
  4: {
    missionId: 4,
    imageUrl: img('mission_04_desert_1798457541166.jpg'),
    accentHex: '#e6a850',
    bgGradient:
      'radial-gradient(ellipse 80% 58% at 62% 38%, rgba(154, 108, 52, 0.45) 0%, rgba(28, 20, 12, 0.96) 70%, #0a0806 100%)',
    atmosphere: 'sand',
    label: 'Desert Supply Depot · Sand Haze',
  },
  5: {
    missionId: 5,
    accentHex: '#de564b',
    bgGradient:
      'radial-gradient(ellipse 70% 52% at 50% 42%, rgba(140, 44, 38, 0.38) 0%, rgba(18, 13, 14, 0.97) 68%, #070606 100%)',
    atmosphere: 'bunker',
    label: 'Sub-Level B4 · Lockdown Alert',
  },
  6: {
    missionId: 6,
    imageUrl: img('mission_06_snow_1798457541492.jpg'),
    accentHex: '#8ec4e6',
    bgGradient:
      'radial-gradient(ellipse 82% 58% at 54% 34%, rgba(78, 114, 146, 0.42) 0%, rgba(12, 18, 24, 0.96) 70%, #06090c 100%)',
    atmosphere: 'snow',
    label: 'Svalbard Pass · Whiteout Gale',
  },
  7: {
    missionId: 7,
    accentHex: '#7da8d8',
    bgGradient:
      'radial-gradient(ellipse 76% 56% at 48% 36%, rgba(44, 72, 108, 0.44) 0%, rgba(11, 14, 22, 0.97) 70%, #05060a 100%)',
    atmosphere: 'rain',
    label: 'Port Vespera · Heavy Rain',
  },
  8: {
    missionId: 8,
    accentHex: '#85b8b0',
    bgGradient:
      'radial-gradient(ellipse 78% 54% at 62% 40%, rgba(48, 86, 84, 0.42) 0%, rgba(10, 16, 17, 0.97) 70%, #050809 100%)',
    atmosphere: 'mist',
    label: 'Meridian Bay · Foggy Dawn',
  },
  9: {
    missionId: 9,
    accentHex: '#d99e4b',
    bgGradient:
      'radial-gradient(ellipse 76% 55% at 55% 32%, rgba(92, 74, 52, 0.42) 0%, rgba(14, 16, 20, 0.97) 70%, #060709 100%)',
    atmosphere: 'rain',
    label: 'Valengrad Citadel · Storm Overcast',
  },
  10: {
    missionId: 10,
    imageUrl: img('mission_10_fortress_1798457542494.jpg'),
    accentHex: '#eb7d3c',
    bgGradient:
      'radial-gradient(ellipse 84% 60% at 58% 40%, rgba(168, 68, 32, 0.45) 0%, rgba(22, 12, 10, 0.96) 70%, #080504 100%)',
    atmosphere: 'embers',
    label: 'Blackrock Citadel · Final Horizon',
  },
};

export function getMissionArtwork(mission: MissionDef): MissionArtworkMeta {
  return (
    MISSION_ARTWORK[mission.id] ?? {
      missionId: mission.id,
      accentHex: '#8dc46a',
      bgGradient: biomeFallbackGradient(mission.biome),
      atmosphere: 'mist',
      label: mission.location,
    }
  );
}

function biomeFallbackGradient(biome: BiomeType): string {
  switch (biome) {
    case 'desert':
      return 'radial-gradient(ellipse 80% 58% at 60% 38%, rgba(154, 108, 52, 0.42) 0%, #0a0806 100%)';
    case 'snow':
      return 'radial-gradient(ellipse 80% 58% at 54% 34%, rgba(78, 114, 146, 0.42) 0%, #06090c 100%)';
    case 'fortress':
      return 'radial-gradient(ellipse 80% 58% at 58% 40%, rgba(168, 68, 32, 0.42) 0%, #080504 100%)';
    case 'warehouse':
    case 'city':
      return 'radial-gradient(ellipse 76% 58% at 55% 32%, rgba(36, 68, 98, 0.42) 0%, #050709 100%)';
    default:
      return 'radial-gradient(ellipse 80% 58% at 60% 35%, rgba(82, 112, 72, 0.42) 0%, #050706 100%)';
  }
}

export interface GameplayTip {
  id: string;
  code: string;
  text: string;
}

export function getGameplayTips(bindings: KeyBindings, isTouch = false): GameplayTip[] {
  const k = (action: keyof KeyBindings) => formatKeyLabel(bindings[action]);

  if (isTouch) {
    return [
      { id: 't1', code: 'TIP 01', text: 'Push the left movement stick forward into the outer zone to sprint.' },
      { id: 't2', code: 'TIP 02', text: 'Tap the grenade button to toss frag grenades into entrenched cover.' },
      { id: 't3', code: 'TIP 03', text: 'Tap the medical kit button anytime to restore health behind cover.' },
      { id: 't4', code: 'TIP 04', text: 'Check the tactical minimap to track objectives and alerted patrols.' },
      { id: 't5', code: 'TIP 05', text: 'Unsuppressed gunfire draws nearby enemy squads to your last position.' },
      { id: 't6', code: 'TIP 06', text: 'Toggle crouch to silence footsteps and stay concealed near terminals.' },
      { id: 't7', code: 'TIP 07', text: 'Use the Interact button near intel cases, terminals, ropes, and alarms.' },
      { id: 't8', code: 'TIP 08', text: 'Toggle Night Vision Goggles (NVG) during low-light or indoor operations.' },
    ];
  }

  return [
    { id: 'd1', code: 'TIP 01', text: `Hold ${k('sprint')} while moving forward to sprint between cover.` },
    { id: 'd2', code: 'TIP 02', text: `Press and hold ${k('grenade')} to cook and aim your frag grenade trajectory.` },
    { id: 'd3', code: 'TIP 03', text: `Press ${k('heal')} to apply a medical kit when your health runs low.` },
    { id: 'd4', code: 'TIP 04', text: 'Use the tactical minimap to locate mission objectives, cover, and extraction.' },
    { id: 'd5', code: 'TIP 05', text: 'Enemies can detect nearby gunfire and alert squadmates over radio.' },
    { id: 'd6', code: 'TIP 06', text: `Hold ${k('crouch')} to silence footsteps and avoid security detection.` },
    { id: 'd7', code: 'TIP 07', text: `Press ${k('interact')} to hack terminals, disable alarms, climb ropes, or recover intel.` },
    { id: 'd8', code: 'TIP 08', text: `Hold ${k('radio')} to contact Command for sitreps and extraction updates.` },
    { id: 'd9', code: 'TIP 09', text: `Press ${k('nvg')} to toggle Night Vision Goggles in dark sectors and bunkers.` },
    { id: 'd10', code: 'TIP 10', text: `Press ${k('radar')} to pulse your tactical radar sweep for nearby hostiles.` },
  ];
}

export const MISSION_SPECIFIC_TIPS: Record<number, string> = {
  [-1]: 'Test every weapon, suppressor, optic, and Night Vision mode against the steel pop-up gallery.',
  0: 'Complete movement, crouch, aiming, and grenade drills before deploying to Operation 01.',
  1: 'Bamboo huts and timber crates absorb light gunfire. Watch for explosive fuel barrels near patrol routes.',
  2: 'Overhead floodlights reveal central lanes. Stick to shipping containers and toggle NVG in dark bays.',
  3: 'The alpine dish perimeter sits above exposed ridgelines. Hold high ground during signal transmission.',
  4: 'Heavy sand haze cuts visibility at range. Detonate fuel caches cleanly from flanking cover.',
  5: 'Restore both generators in order and watch for patrolling heavies in narrow containment corridors.',
  6: 'Whiteout wind limits long sightlines. Follow amber beacon lights and watch the flanks after securing telemetry.',
  7: 'Rain masks footsteps inside Port Vespera. Clear street intersections methodically to protect both operatives.',
  8: 'Dawn harbor fog favors suppressed shots. Disable the missile control console before holding the pier.',
  9: 'Multiple entry doors surround the courtyard. Save medical kits and grenades for the final HQ defense wave.',
  10: 'Destroy both shield pylons before engaging Commander Vex. Keep moving when embers and artillery hit the core.',
};

export function pickRandomTipIndex(total: number, seed?: number): number {
  if (total <= 1) return 0;
  if (typeof seed === 'number') {
    return Math.abs(seed) % total;
  }
  return Math.floor(Math.random() * total);
}

/**
 * Safe image preloader with timeout so optional mission artwork can never hang loading.
 */
export function preloadImageAsset(url: string | undefined, timeoutMs = 3500): Promise<boolean> {
  if (!url || typeof window === 'undefined') return Promise.resolve(true);
  return new Promise((resolve) => {
    const img = new Image();
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(ok);
    };
    const timer = window.setTimeout(() => finish(false), timeoutMs);
    img.onload = () => finish(true);
    img.onerror = () => finish(false);
    img.src = url;
  });
}
