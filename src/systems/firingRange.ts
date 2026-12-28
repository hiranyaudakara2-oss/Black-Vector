import { MissionDef } from './types';

export const FIRING_RANGE_MISSION: MissionDef = {
  id: -1,
  code: 'RANGE',
  operation: 'SANDBOX RANGE',
  title: 'Tactical Firing Range',
  location: 'Team Hirusa Weapons Test Yard',
  timeOfDay: '20:45 Dusk — NVG Ready',
  biome: 'mountain',
  weather: 'mist',
  difficulty: 'STANDARD',
  briefing:
    'Free-roam weapons and gadget sandbox with zero hostiles. Test rifles, optics, suppressors, grenades, night vision goggles, hacking terminals, alarm panels, climbing ropes, and ziplines at your own pace.',
  intelNote: 'Press [N] to test Night Vision Goggles. Targets pop back up automatically after being knocked down.',
  parTime: 999,
  rewardXP: 0,
  bounds: 48,
  fogColor: '#1f2b33',
  skyTop: '#0b141e',
  skyBottom: '#2d3f4a',
  sunColor: '#a8bed8',
  sunIntensity: 1.15,
  sunPos: [-32, 42, 26],
  hemiSky: '#58728a',
  hemiGround: '#2e342d',
  hemiIntensity: 0.72,
  playerSpawn: [0, 0, 26],
  playerYaw: 0,
  cameraPath: [
    [-24, 12, 28],
    [0, 14, 18],
    [22, 11, 4],
    [0, 12, -20],
  ],
  cameraTarget: [0, 2, -6],
  objectives: [],
  enemies: [],
  enterableBuildings: [
    {
      id: 'rg-armory',
      kind: 'outpost',
      pos: [-19, 0, 16],
      size: [8, 4.2, 7],
      doorSide: 'east',
      color: '#4f5753',
      hasDoor: true,
      hasStairs: true,
      label: 'ARMORY BAY',
    },
  ],
  roads: [
    { pos: [0, 0, 10], width: 6, length: 40, kind: 'asphalt' },
    { pos: [-10, 0, 16], width: 14, length: 4.5, kind: 'asphalt' },
  ],
  props: [
    // Perimeter walls
    { type: 'wall', pos: [0, 2, -32], size: [64, 4, 2], color: '#474f4c' },
    { type: 'wall', pos: [-32, 2, 0], size: [2, 4, 64], color: '#474f4c' },
    { type: 'wall', pos: [32, 2, 0], size: [2, 4, 64], color: '#474f4c' },
    { type: 'wall', pos: [0, 2, 36], size: [64, 4, 2], color: '#474f4c' },

    // Firing line sandbag stalls
    { type: 'sandbag', pos: [-8, 0, 17], size: [3.4, 1.05, 1.0], color: '#8f846b' },
    { type: 'sandbag', pos: [0, 0, 17], size: [3.4, 1.05, 1.0], color: '#8f846b' },
    { type: 'sandbag', pos: [8, 0, 17], size: [3.4, 1.05, 1.0], color: '#8f846b' },

    // Grenade testing pit & explosive barrels
    { type: 'wall', pos: [18, 1, 8], size: [6, 2, 0.8], color: '#5c5548' },
    { type: 'barrel', pos: [17, 0, -2], size: [0.8, 1.2, 0.8], color: '#a34435', breakable: true, hp: 30 },
    { type: 'barrel', pos: [20, 0, -4], size: [0.8, 1.2, 0.8], color: '#a34435', breakable: true, hp: 30 },
    { type: 'crate', pos: [22, 0, -1], size: [1.4, 1.2, 1.4], color: '#5a6349', breakable: true, hp: 40 },
    { type: 'crate', pos: [15, 0, -5], size: [1.4, 1.2, 1.4], color: '#5a6349', breakable: true, hp: 40 },

    // Range backstops behind 15m / 25m / 40m lanes
    { type: 'sandbag', pos: [-10, 0, -18], size: [5, 2.5, 1.8], color: '#6b6554' },
    { type: 'sandbag', pos: [0, 0, -28], size: [8, 2.8, 1.8], color: '#6b6554' },
    { type: 'sandbag', pos: [10, 0, -18], size: [5, 2.5, 1.8], color: '#6b6554' },

    // Tower & ambient props
    { type: 'tower', pos: [-22, 0, -20], size: [4.2, 9.2, 4.2], color: '#454c4a' },
    { type: 'radar', pos: [22, 0, -20], size: [3, 5, 3], color: '#4f5a60' },
    { type: 'container', pos: [22, 0, 20], size: [2.8, 2.8, 6.4], rotY: -0.2, color: '#3f5246' },
    { type: 'lamp', pos: [-10, 0, 20] },
    { type: 'lamp', pos: [10, 0, 20] },
    { type: 'lamp', pos: [-12, 0, 12] },
    { type: 'lamp', pos: [12, 0, 12] },
  ],
  pickups: [
    { type: 'ammo', pos: [-3.5, 0, 21] },
    { type: 'ammo', pos: [3.5, 0, 21] },
    { type: 'grenade', pos: [11, 0, 19] },
    { type: 'grenade', pos: [14, 0, 14] },
    { type: 'medkit_standard', pos: [-11, 0, 21] },
    { type: 'armor', pos: [0, 0, 21] },
  ],
  coverPoints: [],
  wildlife: [
    { id: 'rg-birds', species: 'pigeon', count: 3, center: [4, 0, -22], radius: 10 },
  ],
  enemyHpScale: 1,
  enemyDamageScale: 0,
};

export interface RangeTargetDef {
  id: string;
  pos: [number, number, number];
  moveAmpX?: number;
  moveSpeed?: number;
  label: string;
}

export const FIRING_RANGE_TARGETS: RangeTargetDef[] = [
  { id: 't1', pos: [-9, 0, 4], label: '15m Left' },
  { id: 't2', pos: [-3, 0, 2], label: '18m Center-L' },
  { id: 't3', pos: [3, 0, 2], label: '18m Center-R' },
  { id: 't4', pos: [9, 0, 4], label: '15m Right' },
  { id: 't5', pos: [-8, 0, -10], moveAmpX: 3.5, moveSpeed: 1.5, label: '30m Moving L' },
  { id: 't6', pos: [0, 0, -14], moveAmpX: 5.5, moveSpeed: 1.9, label: '34m Strafe' },
  { id: 't7', pos: [8, 0, -10], moveAmpX: 3.5, moveSpeed: 1.4, label: '30m Moving R' },
  { id: 't8', pos: [0, 0, -24], label: '45m Long Shot' },
];
