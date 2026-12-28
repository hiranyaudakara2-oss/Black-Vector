import * as THREE from 'three';
import {
  EnemySpawnDef,
  MissionDef,
  ObjectiveDef,
  PickupDef,
  PropDef,
  RoadDef,
  RestrictedZoneDef,
  SpawnEntryDef,
  WildlifeGroupDef,
  EnterableBuildingDef,
} from '../systems/types';
import { PhysicsWorld } from '../game/physics';
import { ProceduralTextureSet } from '../game/textures';

export interface MissionAssetManifest {
  id: number;
  biome: MissionDef['biome'];
  artworkPath: string | null;
  requiresWater: boolean;
  requiresSnow: boolean;
  requiresIndoorLighting: boolean;
  textureKeys: (keyof ProceduralTextureSet)[];
  recommendedDrawDistance: number;
  ambientProfile: string;
}

export interface LandmarkBuildContext {
  mission: MissionDef;
  group: THREE.Group;
  physics: PhysicsWorld;
  tex: ProceduralTextureSet;
  groundHeightAt: (x: number, z: number) => number;
  castShadows: boolean;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
}

export interface MissionEnvironmentSpec {
  id: number;
  archetypeName: string;
  description: string;
  groundHeightAt: (x: number, z: number, bounds: number) => number;
  fogDensityOverride?: number;
  waterLevel?: number;
  buildLandmarks: (ctx: LandmarkBuildContext) => void;
}

export interface MissionMapData {
  id: number;
  code: string;
  operation: string;
  title: string;
  location: string;
  timeOfDay: string;
  biome: MissionDef['biome'];
  weather: MissionDef['weather'];
  difficulty: MissionDef['difficulty'];
  briefing: string;
  intelNote: string;
  parTime: number;
  rewardXP: number;
  bounds: number;
  indoor?: boolean;
  hasWater?: boolean;
  fogColor: string;
  skyTop: string;
  skyBottom: string;
  sunColor: string;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  playerSpawn: [number, number, number];
  playerYaw: number;
  cameraPath: [number, number, number][];
  cameraTarget: [number, number, number];
  props: PropDef[];
  pickups: PickupDef[];
  coverPoints: [number, number, number][];
  wildlife?: WildlifeGroupDef[];
  enterableBuildings?: EnterableBuildingDef[];
  roads?: RoadDef[];
  spawnEntries?: SpawnEntryDef[];
  restrictedZones?: RestrictedZoneDef[];
}

export interface MissionEnemiesData {
  enemies: EnemySpawnDef[];
  enemyHpScale: number;
  enemyDamageScale: number;
  aiTacticsProfile: string;
}

export interface MissionObjectivesData {
  objectives: ObjectiveDef[];
}

export interface MissionMapModule {
  id: number;
  code: string;
  map: MissionMapData;
  objectives: MissionObjectivesData;
  enemies: MissionEnemiesData;
  environment: MissionEnvironmentSpec;
  assets: MissionAssetManifest;
  toMissionDef: () => MissionDef;
}

export function composeMissionDef(
  map: MissionMapData,
  objectives: MissionObjectivesData,
  enemies: MissionEnemiesData
): MissionDef {
  return {
    ...map,
    objectives: objectives.objectives,
    enemies: enemies.enemies,
    enemyHpScale: enemies.enemyHpScale,
    enemyDamageScale: enemies.enemyDamageScale,
  };
}
