import { MissionDef } from '../systems/types';
import { MissionMapModule } from './types';
import { MISSION_01_MODULE } from './mission01';
import { MISSION_02_MODULE } from './mission02';
import { MISSION_03_MODULE } from './mission03';
import { MISSION_04_MODULE } from './mission04';
import { MISSION_05_MODULE } from './mission05';
import { MISSION_06_MODULE } from './mission06';
import { MISSION_07_MODULE } from './mission07';
import { MISSION_08_MODULE } from './mission08';
import { MISSION_09_MODULE } from './mission09';
import { MISSION_10_MODULE } from './mission10';

export const MISSION_MODULES: MissionMapModule[] = [
  MISSION_01_MODULE,
  MISSION_02_MODULE,
  MISSION_03_MODULE,
  MISSION_04_MODULE,
  MISSION_05_MODULE,
  MISSION_06_MODULE,
  MISSION_07_MODULE,
  MISSION_08_MODULE,
  MISSION_09_MODULE,
  MISSION_10_MODULE,
];

export const MISSIONS: MissionDef[] = MISSION_MODULES.map((m) => m.toMissionDef());

export function getMissionModuleById(id: number): MissionMapModule | undefined {
  return MISSION_MODULES.find((m) => m.id === id);
}

export function getMissionById(id: number): MissionDef {
  return MISSIONS.find((m) => m.id === id) ?? MISSIONS[0];
}
