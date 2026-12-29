import { KeyBindings } from './controls';
import { DifficultyId, LoadoutConfig } from './loadout';
import { RadioSpeaker } from './operations';
import { Mission10RecapData, RecapHudSnapshot } from './recap';
import { ActiveAlarmSession, ActiveHackSession, AlarmState, TraversalSnapshot } from './specOps';
import { TrainingProgressSnapshot } from './training';

export type OperationStage = 'deploying' | 'active' | 'extracting';

export interface RadioMessageSnapshot {
  id: number;
  speaker: RadioSpeaker;
  callsign: string;
  text: string;
  active: boolean;
}

export type AppScreen =
  | 'splash'
  | 'loading'
  | 'missionLoading'
  | 'menu'
  | 'missionSelect'
  | 'howToPlay'
  | 'settings'
  | 'credits'
  | 'briefing'
  | 'playing'
  | 'paused'
  | 'missionComplete'
  | 'campaignComplete'
  | 'campaignRecap'
  | 'partTwo'
  | 'gameOver'
  | 'exited';

export type GraphicsQuality = 'LOW' | 'MEDIUM' | 'HIGH' | 'ULTRA';

export type BiomeType =
  | 'jungle'
  | 'warehouse'
  | 'mountain'
  | 'desert'
  | 'underground'
  | 'snow'
  | 'city'
  | 'port'
  | 'hq'
  | 'fortress';

export type WeatherType = 'none' | 'mist' | 'rain' | 'snow' | 'sand' | 'embers';

export type WeaponId =
  | 'assault'
  | 'battle'
  | 'smg'
  | 'shotgun'
  | 'sniper'
  | 'pistol';

export interface WeaponDef {
  id: WeaponId;
  slot: number;
  name: string;
  code: string;
  damage: number;
  headshotMult: number;
  fireRate: number; // shots per second
  automatic: boolean;
  magSize: number;
  reserveMax: number;
  reloadTime: number; // seconds
  spreadHip: number; // radians
  spreadAds: number;
  recoilPitch: number;
  recoilYaw: number;
  pellets: number;
  range: number;
  adsFov: number;
  adsZoomLabel: string;
  moveSpeedMult: number;
  tracers: string;
  soundFreq: number;
  description: string;
}

export type EnemyArchetype = 'rifleman' | 'scout' | 'heavy' | 'sniper' | 'boss';

export type EnemyPersonality = 'guard' | 'patrol' | 'sniper' | 'heavy' | 'commander';

export type EnemySquadRole =
  | 'guard'
  | 'patrol'
  | 'assault'
  | 'recon'
  | 'sniper'
  | 'heavy'
  | 'squad_leader'
  | 'commander';

export type EnemyState =
  | 'IDLE'
  | 'PATROL'
  | 'SUSPICIOUS'
  | 'ALERT'
  | 'DETECTED'
  | 'COMBAT'
  | 'TAKE_COVER'
  | 'SEARCH'
  | 'REPOSITION'
  | 'RETURN_TO_PATROL';

export type ObjectiveType =
  | 'intel'
  | 'disable'
  | 'activate'
  | 'destroy'
  | 'rescue'
  | 'defend'
  | 'boss'
  | 'extract';

export interface ObjectiveDef {
  id: string;
  type: ObjectiveType;
  label: string;
  detail: string;
  pos: [number, number, number];
  radius?: number;
  duration?: number; // for defend objectives
  hp?: number; // for destroy objectives
  requiredBeforeExtract?: boolean;
}

export interface EnemySpawnDef {
  archetype: EnemyArchetype;
  pos: [number, number, number];
  patrol?: [number, number, number][];
  wave?: number; // 0 = initial, 1+ = spawned during defend/trigger
}

export type BuildingArchetype =
  | 'barracks'
  | 'house'
  | 'warehouse'
  | 'garage'
  | 'checkpoint'
  | 'command'
  | 'bunker'
  | 'generic';

export interface PropDef {
  type:
    | 'building'
    | 'bunker'
    | 'tower'
    | 'container'
    | 'wall'
    | 'barrier'
    | 'crate'
    | 'barrel'
    | 'vehicle'
    | 'radar'
    | 'rack'
    | 'generator'
    | 'pillar'
    | 'sandbag'
    | 'lamp'
    | 'crane'
    | 'helipad';
  variant?: BuildingArchetype;
  pos: [number, number, number];
  size?: [number, number, number];
  rotY?: number;
  color?: string;
  dynamic?: boolean;
  breakable?: boolean;
  hp?: number;
}

export type PickupKind =
  | 'health'
  | 'medkit_small'
  | 'medkit_standard'
  | 'medkit_advanced'
  | 'armor'
  | 'ammo'
  | 'grenade'
  | 'intel_collectible';

export interface PickupDef {
  type: PickupKind;
  pos: [number, number, number];
}

export type AnimalSpecies =
  | 'deer'
  | 'boar'
  | 'monkey'
  | 'rabbit'
  | 'snake'
  | 'tropical_bird'
  | 'eagle'
  | 'camel'
  | 'desert_fox'
  | 'wolf'
  | 'snow_rabbit'
  | 'dog'
  | 'cat'
  | 'pigeon'
  | 'seagull';

export type AnimalState = 'IDLE' | 'GRAZE' | 'WANDER' | 'LOOK_AROUND' | 'FLEE' | 'HIDE';

export interface WildlifeGroupDef {
  id: string;
  species: AnimalSpecies;
  count: number;
  center: [number, number, number];
  radius: number;
  minAlt?: number;
  maxAlt?: number;
}

export interface EnterableBuildingDef {
  id: string;
  kind: 'house' | 'outpost' | 'garage' | 'checkpoint' | 'guardpost' | 'warehouse_bay' | 'hq_hall';
  pos: [number, number, number];
  size: [number, number, number]; // width (x), height (y), depth (z)
  rotY?: number;
  color: string;
  doorSide: 'south' | 'north' | 'east' | 'west';
  hasStairs?: boolean; // exterior stairs leading to accessible rooftop
  hasInteriorDivider?: boolean;
  hasDoor?: boolean;
  label?: string;
}

export interface RoadDef {
  pos: [number, number, number];
  length: number;
  width: number;
  rotY?: number;
  kind?: 'asphalt' | 'dirt' | 'bridge' | 'dock';
}

export interface SpawnEntryDef {
  id: string;
  kind: 'road' | 'forest' | 'building' | 'underground' | 'watchtower' | 'camp' | 'vehicle';
  pos: [number, number, number];
  exitDir?: [number, number, number];
  vehicleApproachFrom?: [number, number, number]; // triggers arriving armored truck visual
  archetypes: EnemyArchetype[];
}

export interface RestrictedZoneDef {
  id: string;
  center: [number, number, number];
  radius: number;
  label: string;
}

export interface MissionDef {
  id: number; // 1..10
  code: string;
  operation: string;
  title: string;
  location: string;
  timeOfDay: string;
  biome: BiomeType;
  weather: WeatherType;
  difficulty: 'STANDARD' | 'VETERAN' | 'ELITE' | 'APEX';
  briefing: string;
  intelNote: string;
  parTime: number; // seconds for 3-star rating
  rewardXP: number;
  bounds: number; // half-extent of playable arena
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
  objectives: ObjectiveDef[];
  enemies: EnemySpawnDef[];
  props: PropDef[];
  pickups: PickupDef[];
  coverPoints: [number, number, number][];
  wildlife?: WildlifeGroupDef[];
  enterableBuildings?: EnterableBuildingDef[];
  roads?: RoadDef[];
  spawnEntries?: SpawnEntryDef[];
  restrictedZones?: RestrictedZoneDef[];
  indoor?: boolean;
  hasWater?: boolean;
  enemyHpScale: number;
  enemyDamageScale: number;
}

export interface GameSettings {
  quality: GraphicsQuality;
  resolutionScale: number; // 0.5 - 1.0
  mouseSensitivity: number; // 0.2 - 3.0
  invertMouse: boolean;
  mouseAimEnabled: boolean;
  mouseWheelSwitch: boolean;
  showControlHints: boolean;
  mobileTouchSensitivity?: number; // 0.4 - 2.4
  mobileButtonScale?: number; // 0.75 - 1.35
  mobileControlLayout?: 'standard' | 'compact' | 'elevated';
  autoQualityApplied?: boolean;
  keyBindings: KeyBindings;
  masterVolume: number; // 0 - 1
  musicVolume: number;
  musicEnabled?: boolean;
  musicUrl?: string;
  sfxVolume: number;
  ambienceVolume: number;
}

export interface MissionRecord {
  completed: boolean;
  stars: number; // 0..3
  bestTime: number;
  kills: number;
  headshots: number;
  accuracy: number;
  score: number;
  rating: 'C' | 'B' | 'A' | 'S';
  intelCollected?: number;
}

export interface SaveData {
  unlockedMission: number; // 1..10
  lastMission: number;
  tutorialCompleted: boolean;
  totalXP: number;
  totalKills: number;
  totalHeadshots: number;
  totalShotsFired: number;
  totalShotsHit: number;
  totalPlayTime: number;
  missionsCompleted: Record<number, MissionRecord>;
  watchedInsertions?: number[];
  campaignCompleted?: boolean;
  lastMission10Recap?: Mission10RecapData;
  difficulty?: DifficultyId;
  loadout?: LoadoutConfig;
  settings: GameSettings;
}

export interface HudNotification {
  id: number;
  text: string;
  tone: 'neutral' | 'good' | 'warn' | 'danger';
}

export interface HudObjectiveSnapshot {
  id: string;
  label: string;
  type: ObjectiveType;
  completed: boolean;
  active: boolean;
  progress: number; // 0..1
  distance: number;
}

export interface GrenadeWarningSnapshot {
  distance: number;
  angle: number; // radians relative to player forward
  fusePct: number; // 0..1 (1 = just thrown, 0 = exploding)
}

export interface MinimapBuilding {
  x: number;
  z: number;
  w: number;
  d: number;
  rotY: number;
  kind: 'building' | 'enterable' | 'cover' | 'vehicle';
}

export interface MinimapRoad {
  x: number;
  z: number;
  w: number;
  l: number;
  rotY: number;
  kind: 'asphalt' | 'dirt' | 'bridge' | 'dock';
}

export interface MinimapEnemy {
  x: number;
  z: number;
  yaw: number;
  state: 'spotted' | 'reported' | 'scan';
  isBoss: boolean;
}

export interface MinimapObjective {
  x: number;
  z: number;
  type: ObjectiveType;
  completed: boolean;
  active: boolean;
}

export interface MinimapPickup {
  x: number;
  z: number;
  kind: 'medkit' | 'grenade' | 'ammo' | 'armor' | 'intel';
}

export interface MinimapSnapshot {
  bounds: number;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  buildings: MinimapBuilding[];
  roads: MinimapRoad[];
  objectives: MinimapObjective[];
  enemies: MinimapEnemy[];
  pickups: MinimapPickup[];
  grenades: { x: number; z: number }[];
  radarScanProgress: number; // 0 = inactive, >0 expanding wave 0..1
  deployment?: { x: number; z: number; reached: boolean };
}

export type InspectItemKind = 'weapon' | 'grenade' | 'medkit' | 'gadget';

export interface InspectSnapshot {
  active: boolean;
  interactive: boolean;
  itemKind: InspectItemKind;
  itemName: string;
  itemCode: string;
  itemCategory: string;
  attachments: string[];
  stats: { label: string; value: string }[];
  zoom: number;
}

export interface HudSnapshot {
  missionId: number;
  missionTitle: string;
  health: number;
  maxHealth: number;
  armor: number;
  maxArmor: number;
  stamina: number;
  weaponId: WeaponId;
  weaponName: string;
  weaponCode: string;
  ammoInMag: number;
  magSize: number;
  ammoReserve: number;
  grenades: number;
  maxGrenades: number;
  grenadeCharging: boolean;
  grenadeCharge: number; // 0..1
  grenadeWarning: GrenadeWarningSnapshot | null;
  medkitsSmall: number;
  medkitsStandard: number;
  medkitsAdvanced: number;
  healing: boolean;
  healProgress: number; // 0..1
  healLabel: string | null;
  inspecting: boolean;
  inspectState?: InspectSnapshot | null;
  reloading: boolean;
  reloadProgress: number;
  ads: boolean;
  sniperScope: boolean;
  crouching: boolean;
  sprinting: boolean;
  pointerLocked: boolean;
  timer: number;
  kills: number;
  headshots: number;
  enemiesRemaining: number;
  score: number;
  intelCollected: number;
  intelTotal: number;
  radarScanActive: boolean;
  radarScanLeft: number;
  radarScanCooldown: number;
  minimapZoom: number; // meters radius
  minimap: MinimapSnapshot;
  compassDeg: number;
  spreadPx: number;
  hitMarker: number; // 0..1
  hitMarkerKill: boolean;
  hitMarkerHeadshot: boolean;
  damageFlash: number; // 0..1
  damageAngle: number; // radians relative to player forward
  interactPrompt: string | null;
  interactProgress: number;
  objectives: HudObjectiveSnapshot[];
  activeObjectiveText: string;
  activeObjectiveDist: number;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  notifications: HudNotification[];
  defendProgress: number | null; // 0..1 during defend
  checkpointActive: boolean;
  alarmActive?: boolean;
  alarmState?: AlarmState;
  stealthStatus?: 'CLEAR' | 'SUSPICIOUS' | 'ALERT' | 'COMBAT';
  alertedCount?: number;
  activeHack?: ActiveHackSession | null;
  activeAlarmPanel?: ActiveAlarmSession | null;
  traversal?: TraversalSnapshot | null;
  contextHint: string | null;
  training: TrainingProgressSnapshot | null;
  operationStage: OperationStage;
  operationBanner: { title: string; subtitle: string } | null;
  activeRadio: RadioMessageSnapshot | null;
  pttTransmitting: boolean;
  extractionProgress: number;
  cinematic: CinematicSnapshot | null;
  recap?: RecapHudSnapshot | null;
  nvgActive?: boolean;
  nvgBattery?: number; // 0..100
  suppressed?: boolean;
  difficultyLabel?: string;
  isFiringRange?: boolean;
  muted: boolean;
}

export interface CinematicSnapshot {
  active: boolean;
  kind: 'insertion' | 'extraction';
  callsign: string;
  missionCode?: string;
  missionTitle?: string;
  phaseLabel: string;
  methodLabel: string;
  progress: number; // 0..1
  canSkip: boolean;
  subtitle: string | null;
  fadeToBlack: number; // 0..1
}

export interface MissionResultSummary {
  missionId: number;
  missionTitle: string;
  operation: string;
  time: number;
  parTime: number;
  kills: number;
  headshots: number;
  accuracy: number;
  score: number;
  xpEarned: number;
  stars: number;
  rating: 'C' | 'B' | 'A' | 'S';
  unlockedNext: boolean;
  isFinalMission: boolean;
  intelCollected?: number;
  intelTotal?: number;
}
