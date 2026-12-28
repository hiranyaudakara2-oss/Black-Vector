import { MissionDef } from './types';

export type TrainingStepId =
  | 'movement'
  | 'camera'
  | 'sprint'
  | 'jump_crouch'
  | 'weapon'
  | 'grenade'
  | 'health'
  | 'interaction';

export interface TrainingStepSnapshot {
  id: TrainingStepId;
  title: string;
  instruction: string;
  completed: boolean;
  active: boolean;
  detail?: string;
}

export interface TrainingProgressSnapshot {
  steps: TrainingStepSnapshot[];
  completedCount: number;
  totalSteps: number;
  allCompleted: boolean;
}

export const TRAINING_MISSION: MissionDef = {
  id: 0,
  code: 'OP-00',
  operation: 'OPERATION ZERO',
  title: 'Training Ground',
  location: 'Black Vector Proving Facility',
  timeOfDay: '08:30 Clear Daylight',
  biome: 'mountain',
  weather: 'none',
  difficulty: 'STANDARD',
  briefing:
    'Complete live drills across movement, optics, weapon handling, frag grenades, field medicine, and tactical interaction. No live enemy fire is active inside the proving ground.',
  intelNote: 'Use the firing bay targets straight ahead, then clear the field house door and radar panel.',
  parTime: 240,
  rewardXP: 0,
  bounds: 44,
  fogColor: '#98a6aa',
  skyTop: '#3e6282',
  skyBottom: '#b8c5c7',
  sunColor: '#fff2d6',
  sunIntensity: 2.3,
  sunPos: [36, 52, 24],
  hemiSky: '#a8cbe0',
  hemiGround: '#595f50',
  hemiIntensity: 1.05,
  playerSpawn: [0, 0, 26],
  playerYaw: 0,
  cameraPath: [
    [-22, 11, 30],
    [0, 14, 18],
    [24, 10, 6],
    [8, 12, -18],
  ],
  cameraTarget: [0, 2, -2],
  objectives: [
    {
      id: 'tr-t1',
      type: 'destroy',
      label: 'Destroy Range Target Alpha',
      detail: 'Aim and fire at the left range target',
      pos: [-6, 1.4, 2],
      hp: 35,
      requiredBeforeExtract: true,
    },
    {
      id: 'tr-t2',
      type: 'destroy',
      label: 'Destroy Range Target Bravo',
      detail: 'Engage the center steel target',
      pos: [0, 1.4, -2],
      hp: 35,
      requiredBeforeExtract: true,
    },
    {
      id: 'tr-t3',
      type: 'destroy',
      label: 'Destroy Range Target Charlie',
      detail: 'Engage the right range target',
      pos: [6, 1.4, 2],
      hp: 35,
      requiredBeforeExtract: true,
    },
    {
      id: 'tr-intel',
      type: 'intel',
      label: 'Field House Briefing',
      detail: 'Open the field house door and inspect the terminal',
      pos: [16, 0, 12],
      requiredBeforeExtract: true,
    },
  ],
  enemies: [],
  enterableBuildings: [
    {
      id: 'tr-house',
      kind: 'outpost',
      pos: [16, 0, 12],
      size: [8, 4.2, 8],
      doorSide: 'west',
      color: '#5c635e',
      hasDoor: true,
      hasStairs: false,
      label: 'FIELD HOUSE',
    },
  ],
  roads: [
    { pos: [0, 0, 12], width: 6, length: 34, kind: 'asphalt' },
    { pos: [10, 0, 12], width: 12, length: 5, kind: 'asphalt' },
  ],
  props: [
    // Perimeter berms / walls
    { type: 'wall', pos: [0, 2, -26], size: [52, 4, 2], color: '#565d58' },
    { type: 'wall', pos: [-26, 2, 0], size: [2, 4, 52], color: '#565d58' },
    { type: 'wall', pos: [26, 2, 0], size: [2, 4, 52], color: '#565d58' },
    { type: 'wall', pos: [0, 2, 34], size: [52, 4, 2], color: '#565d58' },

    // Firing bay low cover & dividers
    { type: 'sandbag', pos: [-6, 0, 14], size: [3.2, 1.1, 1.0], color: '#9c8f73' },
    { type: 'sandbag', pos: [0, 0, 14], size: [3.2, 1.1, 1.0], color: '#9c8f73' },
    { type: 'sandbag', pos: [6, 0, 14], size: [3.2, 1.1, 1.0], color: '#9c8f73' },
    { type: 'barrier', pos: [-11, 0, 18], size: [2.8, 1.2, 0.9], rotY: 0.4, color: '#6b706a' },
    { type: 'barrier', pos: [11, 0, 22], size: [2.8, 1.2, 0.9], rotY: -0.35, color: '#6b706a' },

    // Grenade throwing pit markers
    { type: 'wall', pos: [-16, 0.9, 6], size: [6, 1.8, 0.7], color: '#685e4e' },
    { type: 'crate', pos: [-16, 0, 0], size: [1.5, 1.2, 1.5], color: '#5c664a' },
    { type: 'barrel', pos: [-14, 0, 0], size: [0.8, 1.2, 0.8], color: '#a34435', breakable: true, hp: 30 },
    { type: 'barrel', pos: [-18, 0, -1], size: [0.8, 1.2, 0.8], color: '#a34435', breakable: true, hp: 30 },

    // Backstop behind shooting targets
    { type: 'sandbag', pos: [-6, 0, -4], size: [4.2, 2.2, 1.6], color: '#7a725e' },
    { type: 'sandbag', pos: [0, 0, -6], size: [4.8, 2.4, 1.6], color: '#7a725e' },
    { type: 'sandbag', pos: [6, 0, -4], size: [4.2, 2.2, 1.6], color: '#7a725e' },

    // Visual camp props
    { type: 'tower', pos: [-20, 0, -16], size: [4, 9, 4], color: '#505652' },
    { type: 'radar', pos: [16, 0, -10], size: [3, 5, 3], color: '#5b666b' },
    { type: 'container', pos: [-18, 0, 22], size: [2.8, 2.8, 6.2], rotY: 0.15, color: '#45594c' },
    { type: 'vehicle', pos: [16, 0, -2], size: [2.4, 1.9, 4.8], rotY: 1.57, color: '#575e4d' },
    { type: 'helipad', pos: [0, 0, -18], size: [9, 0.2, 9] },
    { type: 'lamp', pos: [-9, 0, 20] },
    { type: 'lamp', pos: [9, 0, 20] },
    { type: 'lamp', pos: [11, 0, 12] },
    { type: 'crate', pos: [3, 0, 22], size: [1.3, 1.0, 1.3], color: '#6b6550' },
  ],
  pickups: [
    { type: 'ammo', pos: [-2.4, 0, 21] },
    { type: 'grenade', pos: [-10, 0, 16] },
    { type: 'grenade', pos: [-12, 0, 11] },
    { type: 'medkit_small', pos: [3.2, 0, 21] },
    { type: 'medkit_standard', pos: [12, 0, 16] },
    { type: 'armor', pos: [0, 0, 21] },
    { type: 'intel_collectible', pos: [16, 0.9, 10] },
  ],
  coverPoints: [],
  wildlife: [
    { id: 'tr-birds', species: 'pigeon', count: 4, center: [4, 0, -14], radius: 10 },
    { id: 'tr-eagle', species: 'eagle', count: 1, center: [0, 18, -8], radius: 18, minAlt: 15, maxAlt: 24 },
  ],
  enemyHpScale: 1,
  enemyDamageScale: 0,
};
