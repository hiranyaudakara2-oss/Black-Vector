import * as THREE from 'three';
import { BiomeType, CinematicSnapshot } from '../systems/types';
import { TacticalAudioEngine } from './audio';
import {
  HelicopterRig,
  HelicopterRopeKind,
  OperatorAvatarRig,
  createHelicopterModel,
  createOperatorAvatarModel,
} from './models';
import { ProceduralTextureSet } from './textures';

export type HelicopterMode = 'landing';

export interface MissionHelicopterProfile {
  missionId: number;
  callsign: string;
  mode: HelicopterMode;
  ropeKind: HelicopterRopeKind;
  methodLabel: string;
  insertionDuration: number;
  extractionDuration: number;
  approachOffset: [number, number, number];
  departOffset: [number, number, number];
  extractApproachOffset: [number, number, number];
  extractDepartOffset: [number, number, number];
  nightSearchlight: boolean;
  dustScale: number;
  smokeFlareColor: number;
  cameraStyle:
    | 'jungle_clearing'
    | 'night_compound'
    | 'mountain_ridge'
    | 'desert_storm'
    | 'industrial_gate'
    | 'arctic_squall'
    | 'urban_night'
    | 'coastal_port'
    | 'hq_assault'
    | 'final_horizon';
  hasInMissionSupport: boolean;
  insertionRadio: string;
  disembarkRadio: string;
  pilotRadio: string;
  extractionInboundRadio: string;
  extractionDepartRadio: string;
}

export const MISSION_HELI_PROFILES: Record<number, MissionHelicopterProfile> = {
  1: {
    missionId: 1,
    callsign: 'RAVEN-2',
    mode: 'landing',
    ropeKind: 'ladder',
    methodLabel: 'Jungle Clearing Touchdown',
    insertionDuration: 16.5,
    extractionDuration: 16.0,
    approachOffset: [-62, 24, 48],
    departOffset: [68, 30, -54],
    extractApproachOffset: [58, 22, 46],
    extractDepartOffset: [-72, 34, -56],
    nightSearchlight: false,
    dustScale: 1.0,
    smokeFlareColor: 0x56c76b,
    cameraStyle: 'jungle_clearing',
    hasInMissionSupport: true,
    insertionRadio: 'Viper One, Raven-2 descending to the jungle clearing. Stand by to disembark.',
    disembarkRadio: 'Boots on the ground, Viper One. Raven-2 lifting off — good hunting.',
    pilotRadio: 'Raven-2 overhead on station. Keep your heads down, Viper One.',
    extractionInboundRadio: 'Raven-2 inbound to north ridge clearing. Watch the downwash — landing now.',
    extractionDepartRadio: 'Viper One aboard Raven-2! Wheels up, returning to Command.',
  },
  2: {
    missionId: 2,
    callsign: 'NOMAD-AIR',
    mode: 'landing',
    ropeKind: 'ladder',
    methodLabel: 'Night Compound Landing Pad',
    insertionDuration: 16.5,
    extractionDuration: 16.0,
    approachOffset: [58, 22, 52],
    departOffset: [-64, 28, -48],
    extractApproachOffset: [-56, 20, -48],
    extractDepartOffset: [68, 30, 52],
    nightSearchlight: true,
    dustScale: 0.85,
    smokeFlareColor: 0x4da8e8,
    cameraStyle: 'night_compound',
    hasInMissionSupport: false,
    insertionRadio: 'Nomad-Air on night approach over Black Harbor. Searchlight locked on compound pad.',
    disembarkRadio: 'Compound perimeter clear. Stay in the shadows — Nomad-Air departing.',
    pilotRadio: 'Nomad-Air clearing harbor airspace.',
    extractionInboundRadio: 'Nomad-Air descending outside warehouse district. Doors opening on touchdown.',
    extractionDepartRadio: 'Viper One inside Nomad-Air. Evacuating night compound now.',
  },
  3: {
    missionId: 3,
    callsign: 'EAGLE-6',
    mode: 'landing',
    ropeKind: 'hoist',
    methodLabel: 'Mountain Station Touchdown',
    insertionDuration: 17.0,
    extractionDuration: 16.5,
    approachOffset: [-68, 28, -36],
    departOffset: [66, 36, 52],
    extractApproachOffset: [64, 28, -42],
    extractDepartOffset: [-74, 38, 48],
    nightSearchlight: false,
    dustScale: 1.15,
    smokeFlareColor: 0xe2a442,
    cameraStyle: 'mountain_ridge',
    hasInMissionSupport: true,
    insertionRadio: 'Eagle-6 crossing the alpine ridge. High winds — setting down by the relay station.',
    disembarkRadio: 'Watch elevated ridgelines for snipers. Eagle-6 climbing clear.',
    pilotRadio: 'Eagle-6 flying overwatch above the relay switchbacks.',
    extractionInboundRadio: 'Eagle-6 holding steady into summit wind. Skids touching down now!',
    extractionDepartRadio: 'Viper One strapped inside Eagle-6. Banking off the mountain peak.',
  },
  4: {
    missionId: 4,
    callsign: 'DUNE-4',
    mode: 'landing',
    ropeKind: 'ladder',
    methodLabel: 'Desert Dust-Off Touchdown',
    insertionDuration: 16.5,
    extractionDuration: 16.0,
    approachOffset: [66, 20, -46],
    departOffset: [-64, 28, 56],
    extractApproachOffset: [-62, 20, 48],
    extractDepartOffset: [74, 32, -52],
    nightSearchlight: false,
    dustScale: 1.55,
    smokeFlareColor: 0xe8893c,
    cameraStyle: 'desert_storm',
    hasInMissionSupport: true,
    insertionRadio: 'Dune-4 sweeping low across the desert LZ. Heavy sand wash — brace for disembark.',
    disembarkRadio: 'Move out of the rotor dust cloud. Dune-4 lifting off.',
    pilotRadio: 'Dune-4 tracking convoy dust plumes east of your position.',
    extractionInboundRadio: 'Dune-4 on dust-off final over East Dunes. Hold position at the flare!',
    extractionDepartRadio: 'Door sealed, Viper One aboard! Clearing the desert sector.',
  },
  5: {
    missionId: 5,
    callsign: 'SPECTER-AIR',
    mode: 'landing',
    ropeKind: 'ladder',
    methodLabel: 'Underground Gate Exterior LZ',
    insertionDuration: 16.5,
    extractionDuration: 16.0,
    approachOffset: [-54, 22, 46],
    departOffset: [58, 28, -50],
    extractApproachOffset: [54, 22, -46],
    extractDepartOffset: [-62, 30, 52],
    nightSearchlight: true,
    dustScale: 0.9,
    smokeFlareColor: 0x4da8e8,
    cameraStyle: 'industrial_gate',
    hasInMissionSupport: false,
    insertionRadio: 'Specter-Air descending to the underground facility exterior gate. Searchlights active.',
    disembarkRadio: 'You are clear of the aircraft. Watch acoustic echo inside the facility.',
    pilotRadio: 'Specter-Air clearing subterranean exit zone.',
    extractionInboundRadio: 'Specter-Air landing at surface extraction pad. Board quickly, Viper One.',
    extractionDepartRadio: 'Extraction complete — Viper One aboard Specter-Air.',
  },
  6: {
    missionId: 6,
    callsign: 'FROST-1',
    mode: 'landing',
    ropeKind: 'ladder',
    methodLabel: 'Arctic Snowfield Touchdown',
    insertionDuration: 17.0,
    extractionDuration: 16.5,
    approachOffset: [60, 22, 54],
    departOffset: [-68, 30, -56],
    extractApproachOffset: [-60, 22, 50],
    extractDepartOffset: [70, 34, -58],
    nightSearchlight: true,
    dustScale: 1.45,
    smokeFlareColor: 0x7fd4ff,
    cameraStyle: 'arctic_squall',
    hasInMissionSupport: true,
    insertionRadio: 'Frost-1 pushing through the blizzard. Touching down on the southern snowfield.',
    disembarkRadio: 'Visibility is tight — use the squall to your advantage. Frost-1 out.',
    pilotRadio: 'Frost-1 circling outside radar range above the snowline.',
    extractionInboundRadio: 'Frost-1 descending through heavy snow wash. Door coming open!',
    extractionDepartRadio: 'Viper One warm inside Frost-1. Lifting out of the frozen front!',
  },
  7: {
    missionId: 7,
    callsign: 'KNIGHT-5',
    mode: 'landing',
    ropeKind: 'ladder',
    methodLabel: 'Urban Nightfall Touchdown',
    insertionDuration: 17.0,
    extractionDuration: 16.5,
    approachOffset: [-64, 28, -42],
    departOffset: [66, 34, 48],
    extractApproachOffset: [60, 26, 44],
    extractDepartOffset: [-72, 36, -50],
    nightSearchlight: true,
    dustScale: 1.1,
    smokeFlareColor: 0xe2a442,
    cameraStyle: 'urban_night',
    hasInMissionSupport: true,
    insertionRadio: 'Knight-5 gliding between city towers. Searchlight scanning the abandoned plaza LZ.',
    disembarkRadio: 'Watch rooftops and alleys. Knight-5 pulling off the plaza.',
    pilotRadio: 'Knight-5 tracking hostile movement on the downtown rooftops.',
    extractionInboundRadio: 'Knight-5 descending through urban smoke to the plaza pad. Get aboard!',
    extractionDepartRadio: 'Knight-5 lifting clear of the city skyline. Outstanding work, Viper One.',
  },
  8: {
    missionId: 8,
    callsign: 'TRIDENT-2',
    mode: 'landing',
    ropeKind: 'ladder',
    methodLabel: 'Coastal Port Pier Touchdown',
    insertionDuration: 16.5,
    extractionDuration: 16.0,
    approachOffset: [64, 20, -48],
    departOffset: [-66, 28, 44],
    extractApproachOffset: [-58, 20, -46],
    extractDepartOffset: [74, 30, 52],
    nightSearchlight: false,
    dustScale: 1.15,
    smokeFlareColor: 0x56c76b,
    cameraStyle: 'coastal_port',
    hasInMissionSupport: true,
    insertionRadio: 'Trident-2 crossing the harbor fog line. Touching down near Pier 04.',
    disembarkRadio: 'Coastal wind masking your approach. Trident-2 clearing port airspace.',
    pilotRadio: 'Trident-2 standing by offshore on coastal patrol.',
    extractionInboundRadio: 'Trident-2 descending over the northern dock. Stand clear of spray and wash.',
    extractionDepartRadio: 'Viper One onboard Trident-2. Climbing away over the open sea.',
  },
  9: {
    missionId: 9,
    callsign: 'ATLAS-7',
    mode: 'landing',
    ropeKind: 'ladder',
    methodLabel: 'HQ Tactical Pad Touchdown',
    insertionDuration: 17.0,
    extractionDuration: 16.5,
    approachOffset: [-62, 26, 52],
    departOffset: [68, 32, -52],
    extractApproachOffset: [62, 26, -50],
    extractDepartOffset: [-74, 34, 54],
    nightSearchlight: true,
    dustScale: 1.2,
    smokeFlareColor: 0xe86b52,
    cameraStyle: 'hq_assault',
    hasInMissionSupport: true,
    insertionRadio: 'Atlas-7 entering HQ airspace. Heavily secured landing zone — move out fast.',
    disembarkRadio: 'Clear the pad — Atlas-7 climbing out over the outer wall.',
    pilotRadio: 'Atlas-7 overhead monitoring enemy headquarters radio traffic.',
    extractionInboundRadio: 'Atlas-7 descending into HQ courtyard under cover. Boarding step deploying!',
    extractionDepartRadio: 'Viper One extracted from enemy HQ! Preparing final operation.',
  },
  10: {
    missionId: 10,
    callsign: 'VALKYRIE-1',
    mode: 'landing',
    ropeKind: 'ladder',
    methodLabel: 'Final Horizon Assault Landing',
    insertionDuration: 18.0,
    extractionDuration: 19.0,
    approachOffset: [-74, 32, 60],
    departOffset: [78, 42, -66],
    extractApproachOffset: [72, 32, 58],
    extractDepartOffset: [-92, 52, -74],
    nightSearchlight: true,
    dustScale: 1.5,
    smokeFlareColor: 0xf2aa44,
    cameraStyle: 'final_horizon',
    hasInMissionSupport: true,
    insertionRadio: 'Viper One, Valkyrie-1 crossing the burning horizon into Blackrock Fortress.',
    disembarkRadio: 'This is the final push. Take down Commander Vex. Valkyrie-1 out.',
    pilotRadio: 'Valkyrie-1 maintaining high overwatch above Blackrock Fortress.',
    extractionInboundRadio: 'Viper One, Valkyrie-1 is here to bring you home! Landing at summit helipad.',
    extractionDepartRadio: 'Operation successful! Viper One is airborne — campaign complete!',
  },
};

export function getMissionHeliProfile(missionId: number): MissionHelicopterProfile {
  return MISSION_HELI_PROFILES[missionId] ?? MISSION_HELI_PROFILES[1];
}

interface BuildingFootprint {
  x: number;
  z: number;
  w: number;
  d: number;
  topY: number;
}

interface DustPuff {
  sprite: THREE.Sprite;
  active: boolean;
  age: number;
  maxAge: number;
  angle: number;
  speed: number;
  startR: number;
  rise: number;
  baseScale: number;
  maxScale: number;
  origin: THREE.Vector3;
}

interface FlarePuff {
  sprite: THREE.Sprite;
  age: number;
  maxAge: number;
  driftX: number;
  driftZ: number;
}

export class HelicopterCinematicDirector {
  private containerGroup: THREE.Group;
  private tex: ProceduralTextureSet;
  private audio: TacticalAudioEngine;

  private active = false;
  private kind: 'insertion' | 'extraction' = 'insertion';
  private profile: MissionHelicopterProfile = MISSION_HELI_PROFILES[1];
  private missionCode = 'OP-01';
  private missionTitle = 'First Contact';
  private heli: HelicopterRig | null = null;
  private avatar: OperatorAvatarRig | null = null;
  private dustPool: DustPuff[] = [];
  private dustGroup = new THREE.Group();
  private flareGroup = new THREE.Group();
  private flarePuffs: FlarePuff[] = [];
  private flareSpawnAccum = 0;

  private elapsed = 0;
  private duration = 16.5;
  private canSkip = false;
  private lzPos = new THREE.Vector3();
  private exitGroundPos = new THREE.Vector3();
  private targetYaw = 0;
  private groundHeightFn: (x: number, z: number) => number = () => 0;
  private obstacles: BuildingFootprint[] = [];
  private subtitle: string | null = null;
  private phaseLabel = '';
  private fadeToBlack = 0;

  private rotorPulseTimer = 0;
  private doorOpenedCue = false;
  private doorClosedCue = false;
  private disembarkRadioCue = false;
  private cabinCue = false;
  private takeoffCue = false;
  private touchdownCue = false;
  private dustSpawnAccum = 0;
  private rotorSpeedMult = 1;

  private onCompleteCb: ((exitPos: THREE.Vector3) => void) | null = null;
  private onRadioCb: ((callsign: string, text: string) => void) | null = null;

  // In-mission support flyover helicopter
  private supportHeli: HelicopterRig | null = null;
  private supportTimer = 0;
  private supportCooldown = 36;
  private supportStart = new THREE.Vector3();
  private supportEnd = new THREE.Vector3();
  private supportDuration = 16;
  private supportPulseTimer = 0;
  private supportRadioDone = false;

  // Pre-allocated math helpers (zero GC in render loop)
  private readonly _camPos = new THREE.Vector3();
  private readonly _camTarget = new THREE.Vector3();
  private readonly _tmpA = new THREE.Vector3();
  private readonly _tmpB = new THREE.Vector3();
  private readonly _doorWorld = new THREE.Vector3();
  private readonly _stepWorld = new THREE.Vector3();

  constructor(
    containerGroup: THREE.Group,
    tex: ProceduralTextureSet,
    audio: TacticalAudioEngine
  ) {
    this.containerGroup = containerGroup;
    this.tex = tex;
    this.audio = audio;
    this.containerGroup.add(this.dustGroup);
    this.containerGroup.add(this.flareGroup);
    this.buildDustPool();
    this.buildFlarePool();
  }

  private buildDustPool(): void {
    const count = 48;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.tex.smokePuff,
        transparent: true,
        depthWrite: false,
        opacity: 0,
        color: 0xb9aa90,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.dustGroup.add(sprite);
      this.dustPool.push({
        sprite,
        active: false,
        age: 0,
        maxAge: 1.8,
        angle: 0,
        speed: 5,
        startR: 1.5,
        rise: 1.6,
        baseScale: 1.4,
        maxScale: 5.5,
        origin: new THREE.Vector3(),
      });
    }
  }

  private buildFlarePool(): void {
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.tex.smokePuff,
        transparent: true,
        depthWrite: false,
        opacity: 0,
        color: 0x56c76b,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.flareGroup.add(sprite);
      this.flarePuffs.push({
        sprite,
        age: 99,
        maxAge: 2.2,
        driftX: 0,
        driftZ: 0,
      });
    }
  }

  private getBiomeDustColor(biome: BiomeType): number {
    switch (biome) {
      case 'snow':
      case 'mountain':
        return 0xe6eff5;
      case 'desert':
        return 0xdcb880;
      case 'port':
        return 0xa8b8c2;
      case 'city':
      case 'warehouse':
        return 0x7c848c;
      case 'underground':
        return 0x6f7578;
      case 'fortress':
        return 0x9b7a62;
      default:
        return 0x9b8e72;
    }
  }

  public isActive(): boolean {
    return this.active;
  }

  public getSnapshot(): CinematicSnapshot | null {
    if (!this.active) return null;
    return {
      active: true,
      kind: this.kind,
      callsign: this.profile.callsign,
      missionCode: this.missionCode,
      missionTitle: this.missionTitle,
      phaseLabel: this.phaseLabel,
      methodLabel: this.profile.methodLabel,
      progress: Math.min(1, Math.max(0, this.elapsed / this.duration)),
      canSkip: this.canSkip,
      subtitle: this.subtitle,
      fadeToBlack: this.fadeToBlack,
    };
  }

  public getRotorWashWind(): number {
    if (!this.active || !this.heli) return 0;
    const alt = this.heli.group.position.y - this.lzPos.y;
    if (alt > 22) return 0;
    return THREE.MathUtils.clamp((22 - alt) / 18, 0, 1);
  }

  public configureEnvironment(
    groundHeightFn: (x: number, z: number) => number,
    obstacles: BuildingFootprint[],
    biome: BiomeType
  ): void {
    this.groundHeightFn = groundHeightFn;
    this.obstacles = obstacles;
    const tint = this.getBiomeDustColor(biome);
    this.dustPool.forEach((p) => {
      (p.sprite.material as THREE.SpriteMaterial).color.setHex(tint);
    });
    this.supportCooldown = 28 + Math.random() * 14;
  }

  private getSafeAltitude(x: number, z: number, desiredAlt: number): number {
    let minY = this.groundHeightFn(x, z) + desiredAlt;
    for (const b of this.obstacles) {
      if (
        Math.abs(x - b.x) < b.w * 0.5 + 8.5 &&
        Math.abs(z - b.z) < b.d * 0.5 + 8.5
      ) {
        minY = Math.max(minY, b.topY + 6.5);
      }
    }
    return minY;
  }

  private setFlareColor(hex: number): void {
    this.flarePuffs.forEach((f) => {
      (f.sprite.material as THREE.SpriteMaterial).color.setHex(hex);
    });
  }

  public startInsertion(
    missionId: number,
    lzPos: THREE.Vector3,
    facingYaw: number,
    canSkip: boolean,
    onRadio: (callsign: string, text: string) => void,
    onComplete: (exitPos: THREE.Vector3) => void,
    missionCode?: string,
    missionTitle?: string
  ): void {
    this.clearSequence();
    this.profile = getMissionHeliProfile(missionId);
    this.missionCode = missionCode ?? `OP-${String(missionId).padStart(2, '0')}`;
    this.missionTitle = missionTitle ?? 'Black Vector';
    this.kind = 'insertion';
    this.active = true;
    this.elapsed = 0;
    this.duration = this.profile.insertionDuration;
    this.canSkip = canSkip;
    this.lzPos.copy(lzPos);
    this.targetYaw = facingYaw;
    this.subtitle = this.profile.insertionRadio;
    this.phaseLabel = 'Approach · Helicopter Inbound';
    this.fadeToBlack = 0.72;
    this.onRadioCb = onRadio;
    this.onCompleteCb = onComplete;

    // Precompute exact disembarkation exit point clear of the rotor disc
    const yaw = this.targetYaw + Math.PI * 0.5;
    const portSideDirX = -Math.cos(yaw);
    const portSideDirZ = Math.sin(yaw);
    const ex = this.lzPos.x + portSideDirX * 5.6;
    const ez = this.lzPos.z + portSideDirZ * 5.6;
    this.exitGroundPos.set(ex, this.groundHeightFn(ex, ez), ez);

    this.setFlareColor(this.profile.smokeFlareColor);
    this.spawnSequenceActors();
    this.onRadioCb?.(this.profile.callsign, this.profile.insertionRadio);
    this.audio.playWindGust(0.7);
  }

  public startExtraction(
    missionId: number,
    lzPos: THREE.Vector3,
    facingYaw: number,
    onRadio: (callsign: string, text: string) => void,
    onComplete: (exitPos: THREE.Vector3) => void,
    missionCode?: string,
    missionTitle?: string
  ): void {
    this.clearSequence();
    this.profile = getMissionHeliProfile(missionId);
    this.missionCode = missionCode ?? `OP-${String(missionId).padStart(2, '0')}`;
    this.missionTitle = missionTitle ?? 'Black Vector';
    this.kind = 'extraction';
    this.active = true;
    this.elapsed = 0;
    this.duration = this.profile.extractionDuration;
    this.canSkip = false; // Full cinematic payoff for mission extraction completion
    this.lzPos.copy(lzPos);
    this.exitGroundPos.copy(lzPos);
    this.targetYaw = facingYaw;
    this.subtitle = this.profile.extractionInboundRadio;
    this.phaseLabel = 'Extraction Transport Inbound';
    this.fadeToBlack = 0;
    this.onRadioCb = onRadio;
    this.onCompleteCb = onComplete;

    this.setFlareColor(this.profile.smokeFlareColor);
    this.spawnSequenceActors();
    this.onRadioCb?.(this.profile.callsign, this.profile.extractionInboundRadio);
    this.audio.playWindGust(0.85);
  }

  private spawnSequenceActors(): void {
    this.doorOpenedCue = false;
    this.doorClosedCue = false;
    this.disembarkRadioCue = false;
    this.cabinCue = false;
    this.takeoffCue = false;
    this.touchdownCue = false;
    this.rotorPulseTimer = 0;
    this.rotorSpeedMult = 1.0;

    this.heli = createHelicopterModel({
      ropeKind: this.profile.ropeKind,
      enableSearchlight: this.profile.nightSearchlight,
      detailedCabin: true,
      ropeMaxLength: 3.4,
    });
    this.heli.setDoorOpen(0);
    this.heli.setRopeState(0, 0, 0);
    this.containerGroup.add(this.heli.group);
    this.containerGroup.add(this.heli.groundShadow);

    this.avatar = createOperatorAvatarModel(this.tex);
    this.containerGroup.add(this.avatar.group);
  }

  public skip(): void {
    if (!this.active || !this.canSkip) return;
    const cb = this.onCompleteCb;
    const exitPos = this.exitGroundPos.clone();
    this.clearSequence();
    cb?.(exitPos);
  }

  private spawnDustRing(centerX: number, centerZ: number, groundY: number, intensity: number): void {
    const scaleMult = this.profile.dustScale;
    let spawned = 0;
    for (let i = 0; i < this.dustPool.length && spawned < 3; i++) {
      const p = this.dustPool[i];
      if (p.active) continue;
      p.active = true;
      p.age = 0;
      p.maxAge = 1.05 + Math.random() * 0.95;
      p.angle = Math.random() * Math.PI * 2;
      p.startR = 1.9 + Math.random() * 2.2;
      p.speed = (5.4 + Math.random() * 4.8) * (0.55 + intensity * 0.65);
      p.rise = (1.1 + Math.random() * 1.9) * scaleMult;
      p.baseScale = (1.5 + Math.random() * 1.3) * Math.min(1.4, scaleMult);
      p.maxScale = (5.2 + Math.random() * 3.4) * scaleMult;
      p.origin.set(centerX, groundY + 0.42, centerZ);
      p.sprite.position.set(
        centerX + Math.cos(p.angle) * p.startR,
        groundY + 0.42,
        centerZ + Math.sin(p.angle) * p.startR
      );
      p.sprite.scale.setScalar(p.baseScale);
      p.sprite.visible = true;
      spawned++;
    }
  }

  private updateDustAndFlare(dt: number, flareActive: boolean, flareX: number, flareZ: number): void {
    for (const p of this.dustPool) {
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        p.sprite.visible = false;
        continue;
      }
      const t = p.age / p.maxAge;
      const dist = p.startR + p.speed * p.age;
      const swirl = p.angle + t * 0.85;
      p.sprite.position.set(
        p.origin.x + Math.cos(swirl) * dist,
        p.origin.y + Math.sin(t * Math.PI * 0.72) * p.rise,
        p.origin.z + Math.sin(swirl) * dist
      );
      const s = THREE.MathUtils.lerp(p.baseScale, p.maxScale, t);
      p.sprite.scale.set(s, s, 1);
      const fade = Math.sin(t * Math.PI);
      (p.sprite.material as THREE.SpriteMaterial).opacity = fade * 0.44;
    }

    // Tactical landing zone smoke flare plume
    if (flareActive) {
      this.flareSpawnAccum += dt * 7;
      if (this.flareSpawnAccum >= 1) {
        this.flareSpawnAccum -= 1;
        const puff = this.flarePuffs.find((f) => f.age >= f.maxAge);
        if (puff) {
          puff.age = 0;
          puff.maxAge = 1.9 + Math.random() * 0.8;
          puff.driftX = (Math.random() - 0.5) * 1.4;
          puff.driftZ = (Math.random() - 0.5) * 1.4;
          const fy = this.groundHeightFn(flareX, flareZ);
          puff.sprite.position.set(flareX, fy + 0.25, flareZ);
          puff.sprite.scale.setScalar(0.6);
          puff.sprite.visible = true;
        }
      }
    }
    for (const f of this.flarePuffs) {
      if (f.age >= f.maxAge) {
        f.sprite.visible = false;
        continue;
      }
      f.age += dt;
      const p = f.age / f.maxAge;
      f.sprite.position.y += dt * (2.2 + p * 1.1);
      f.sprite.position.x += dt * f.driftX;
      f.sprite.position.z += dt * f.driftZ;
      const s = THREE.MathUtils.lerp(0.6, 3.2, p);
      f.sprite.scale.set(s, s, 1);
      (f.sprite.material as THREE.SpriteMaterial).opacity = Math.sin(p * Math.PI) * 0.42;
    }
  }

  public update(dt: number, camera: THREE.PerspectiveCamera, missionActive: boolean, playerPos: THREE.Vector3): void {
    const flareX = this.lzPos.x + 4.8;
    const flareZ = this.lzPos.z + 3.2;
    this.updateDustAndFlare(dt, this.active && this.elapsed < this.duration * 0.72, flareX, flareZ);

    if (this.active && this.heli && this.avatar) {
      this.updateActiveCinematic(dt, camera);
      return;
    }

    if (missionActive && this.profile.hasInMissionSupport) {
      this.updateSupportFlyover(dt, playerPos);
    }
  }

  private updateActiveCinematic(dt: number, camera: THREE.PerspectiveCamera): void {
    const heli = this.heli!;
    const avatar = this.avatar!;
    this.elapsed += dt;
    const t = Math.min(1, this.elapsed / this.duration);

    const appOff = this.kind === 'insertion' ? this.profile.approachOffset : this.profile.extractApproachOffset;
    const depOff = this.kind === 'insertion' ? this.profile.departOffset : this.profile.extractDepartOffset;

    const ax = this.lzPos.x + appOff[0];
    const az = this.lzPos.z + appOff[2];
    const ay = this.getSafeAltitude(ax, az, appOff[1]);

    const dx = this.lzPos.x + depOff[0];
    const dz = this.lzPos.z + depOff[2];
    const dy = this.getSafeAltitude(dx, dz, depOff[1]);

    const groundY = this.groundHeightFn(this.lzPos.x, this.lzPos.z);
    const landedY = groundY + 0.02;

    const yaw = this.targetYaw + Math.PI * 0.5; // port doorway faces out toward LZ exit/approach
    const portSideDirX = -Math.cos(yaw);
    const portSideDirZ = Math.sin(yaw);

    // Animate helicopter position, touchdown bounce, banking, rotor RPM & door/step
    let doorOpen = 0;
    let pitch = 0;
    let roll = 0;

    if (t < 0.28) {
      // STEP 1: Approach from sky
      const p = THREE.MathUtils.smoothstep(t / 0.28, 0, 1);
      const eased = 1 - Math.pow(1 - p, 2.2);
      heli.group.position.set(
        THREE.MathUtils.lerp(ax, this.lzPos.x, eased),
        THREE.MathUtils.lerp(ay, landedY + 6.0, Math.pow(eased, 0.86)),
        THREE.MathUtils.lerp(az, this.lzPos.z, eased)
      );
      pitch = THREE.MathUtils.lerp(0.2, 0.06, eased);
      roll = THREE.MathUtils.lerp(0.22, 0.0, eased);
      this.rotorSpeedMult = 1.05;
      this.phaseLabel =
        this.kind === 'insertion' ? 'Helicopter Approaching LZ' : 'Extraction Transport Approaching';
    } else if (t < 0.37) {
      // STEP 2: Smooth final descent & touchdown onto flat ground
      const p = THREE.MathUtils.smoothstep((t - 0.28) / 0.09, 0, 1);
      const bounce =
        p > 0.85 ? Math.sin(((p - 0.85) / 0.15) * Math.PI) * 0.14 : 0;
      heli.group.position.set(
        this.lzPos.x,
        THREE.MathUtils.lerp(landedY + 6.0, landedY, p * p) + bounce,
        this.lzPos.z
      );
      pitch = THREE.MathUtils.lerp(0.06, 0.0, p);
      roll = Math.sin(p * Math.PI) * 0.04;
      this.rotorSpeedMult = THREE.MathUtils.lerp(1.05, 0.78, p);
      this.phaseLabel = 'Landing at Designated Zone';
      if (p > 0.92 && !this.touchdownCue) {
        this.touchdownCue = true;
        this.audio.playWindGust(1.0);
      }
    } else if (t < 0.74) {
      // Grounded & stable with subtle turbine vibration
      const vibY = Math.sin(this.elapsed * 18) * 0.008;
      heli.group.position.set(this.lzPos.x, landedY + vibY, this.lzPos.z);
      pitch = 0;
      roll = Math.sin(this.elapsed * 9) * 0.004;
      this.rotorSpeedMult = t > 0.67 ? THREE.MathUtils.lerp(0.72, 1.15, (t - 0.67) / 0.07) : 0.72;

      // Sliding side door opens (0.37 -> 0.43), stays open for disembark/boarding (0.43 -> 0.66), closes (0.66 -> 0.73)
      if (t >= 0.37 && t < 0.43) {
        if (!this.doorOpenedCue) {
          this.doorOpenedCue = true;
          this.audio.playHelicopterDoor(true);
        }
        doorOpen = THREE.MathUtils.smoothstep((t - 0.37) / 0.06, 0, 1);
      } else if (t >= 0.43 && t < 0.66) {
        doorOpen = 1;
      } else if (t >= 0.66 && t < 0.73) {
        if (!this.doorClosedCue) {
          this.doorClosedCue = true;
          this.audio.playHelicopterDoor(false);
        }
        doorOpen = 1 - THREE.MathUtils.smoothstep((t - 0.66) / 0.07, 0, 1);
        this.phaseLabel = 'Closing Doors · Preparing Takeoff';
      }
    } else {
      // STEP 4: Spool up, lift off, bank away toward horizon!
      if (!this.takeoffCue) {
        this.takeoffCue = true;
        this.audio.playTakeoffSwell();
        if (this.kind === 'extraction') {
          const closingLine =
            this.profile.missionId === 10
              ? 'All stations, Blackrock Fortress has fallen. Viper One is airborne — welcome home, soldier.'
              : this.profile.extractionDepartRadio;
          this.subtitle = closingLine;
          this.onRadioCb?.(
            this.profile.missionId === 10 ? 'COMMAND' : this.profile.callsign,
            closingLine
          );
        }
      }
      const p = (t - 0.74) / 0.26;
      const eased = Math.pow(p, 1.78);
      const liftBoost = this.profile.cameraStyle === 'final_horizon' ? 1.25 : 1.0;
      heli.group.position.set(
        THREE.MathUtils.lerp(this.lzPos.x, dx, eased),
        THREE.MathUtils.lerp(landedY, dy * liftBoost, Math.pow(p, 1.35)),
        THREE.MathUtils.lerp(this.lzPos.z, dz, eased)
      );
      pitch = THREE.MathUtils.lerp(0.0, 0.25, Math.min(1, p * 1.5));
      roll = THREE.MathUtils.lerp(0.0, -0.26, Math.min(1, p * 1.3));
      this.rotorSpeedMult = 1.2;
      this.phaseLabel =
        this.kind === 'insertion'
          ? 'Helicopter Departing LZ'
          : 'Airborne — Returning to Command';
    }

    // Rotate main & tail rotors + navigation beacon
    heli.mainRotor.rotation.y += dt * 28 * this.rotorSpeedMult;
    heli.tailRotor.rotation.x += dt * 36 * this.rotorSpeedMult;
    heli.navStrobe.visible = Math.sin(this.elapsed * 7.5) > -0.2;

    heli.group.rotation.order = 'YXZ';
    heli.group.rotation.set(pitch, yaw, roll);
    heli.setDoorOpen(doorOpen);
    heli.setRopeState(0, this.elapsed, 0);

    // Searchlight gently sweeps forward onto LZ on night missions
    if (heli.searchlightBeam) {
      heli.searchlightBeam.rotation.y = Math.sin(this.elapsed * 0.9) * 0.22;
      heli.searchlightBeam.rotation.x = t > 0.74 ? 0.42 : 0.26;
    }

    // Update contact shadow right beneath helicopter skids
    const shGroundY = this.groundHeightFn(heli.group.position.x, heli.group.position.z);
    const alt = Math.max(0, heli.group.position.y - shGroundY);
    heli.groundShadow.position.set(heli.group.position.x, shGroundY + 0.08, heli.group.position.z);
    const shScale = THREE.MathUtils.clamp(1 + alt * 0.04, 0.95, 2.3);
    heli.groundShadow.scale.setScalar(shScale);
    (heli.groundShadow.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.clamp(
      0.52 - alt * 0.015,
      0.08,
      0.52
    );

    // Swirling biome-tinted rotor wash dust whenever near ground
    if (alt < 18) {
      const wash = THREE.MathUtils.clamp((18 - alt) / 14, 0, 1);
      this.dustSpawnAccum += dt * (4 + wash * 15) * this.profile.dustScale;
      if (this.dustSpawnAccum >= 1) {
        this.dustSpawnAccum -= 1;
        this.spawnDustRing(heli.group.position.x, heli.group.position.z, shGroundY, wash);
      }
    }

    // Distance-mapped positional rotor pulse audio
    const camDist = camera.position.distanceTo(heli.group.position);
    const closeness = THREE.MathUtils.clamp((85 - camDist) / 68, 0.15, 1.0);
    this.rotorPulseTimer -= dt;
    if (this.rotorPulseTimer <= 0) {
      this.rotorPulseTimer = Math.max(0.095, 0.125 / this.rotorSpeedMult);
      this.audio.playHelicopterPulse(0.28 + closeness * 0.62, closeness);
    }

    // Key world anchors for Viper One inside cabin -> doorway -> boarding step -> ground clear spot
    const cabinSeatX = heli.group.position.x - portSideDirX * 0.25;
    const cabinSeatZ = heli.group.position.z - portSideDirZ * 0.25;
    const cabinFloorY = heli.group.position.y + 0.98;

    this._doorWorld.set(
      heli.group.position.x + portSideDirX * 1.15,
      cabinFloorY,
      heli.group.position.z + portSideDirZ * 1.15
    );
    this._stepWorld.set(
      heli.group.position.x + portSideDirX * 1.9,
      groundY + 0.42,
      heli.group.position.z + portSideDirZ * 1.9
    );
    const standClearX = this.exitGroundPos.x;
    const standClearZ = this.exitGroundPos.z;
    const standClearY = this.exitGroundPos.y;

    if (this.kind === 'insertion') {
      // REAL INSERTION: Viper One starts VISIBLY SEATED inside cabin -> stands -> steps down -> walks clear!
      if (t < 0.43) {
        avatar.group.visible = true;
        avatar.group.position.set(cabinSeatX, heli.group.position.y + 0.92, cabinSeatZ);
        avatar.group.rotation.order = 'YXZ';
        avatar.group.rotation.set(pitch, yaw - Math.PI * 0.5, roll);
        avatar.setPose('sit', this.elapsed);
      } else if (t < 0.50) {
        const p = THREE.MathUtils.smoothstep((t - 0.43) / 0.07, 0, 1);
        avatar.group.visible = true;
        avatar.group.position.set(
          THREE.MathUtils.lerp(cabinSeatX, this._doorWorld.x, p),
          THREE.MathUtils.lerp(heli.group.position.y + 0.92, cabinFloorY, p),
          THREE.MathUtils.lerp(cabinSeatZ, this._doorWorld.z, p)
        );
        avatar.group.lookAt(this._stepWorld.x, avatar.group.position.y, this._stepWorld.z);
        avatar.setPose('enter', 1 - p * 0.5);
        this.phaseLabel = 'Operator Moving to Cabin Door';
        if (!this.cabinCue) {
          this.cabinCue = true;
          this.audio.playCabinHum(1.8);
        }
      } else if (t < 0.58) {
        // Stepping down physically onto boarding step and ground!
        const p = THREE.MathUtils.smoothstep((t - 0.50) / 0.08, 0, 1);
        avatar.group.visible = true;
        avatar.group.position.set(
          THREE.MathUtils.lerp(this._doorWorld.x, this._stepWorld.x + portSideDirX * 0.45, p),
          THREE.MathUtils.lerp(cabinFloorY, groundY, p * p),
          THREE.MathUtils.lerp(this._doorWorld.z, this._stepWorld.z + portSideDirZ * 0.45, p)
        );
        avatar.group.lookAt(standClearX, avatar.group.position.y, standClearZ);
        avatar.setPose('step_down', p);
        this.phaseLabel = 'Disembarking Onto Ground';
      } else if (t < 0.68) {
        // Walking clear of the helicopter rotors toward tactical starting spot
        const p = THREE.MathUtils.smoothstep((t - 0.58) / 0.10, 0, 1);
        const startX = this._stepWorld.x + portSideDirX * 0.45;
        const startZ = this._stepWorld.z + portSideDirZ * 0.45;
        const axPos = THREE.MathUtils.lerp(startX, standClearX, p);
        const azPos = THREE.MathUtils.lerp(startZ, standClearZ, p);
        avatar.group.visible = true;
        avatar.group.position.set(axPos, this.groundHeightFn(axPos, azPos), azPos);
        avatar.group.lookAt(standClearX + Math.sin(this.targetYaw) * -3, avatar.group.position.y, standClearZ + Math.cos(this.targetYaw) * -3);
        avatar.setPose('walk', this.elapsed * 10.5);
        this.phaseLabel = 'Clearing Rotor Wash';
        if (!this.disembarkRadioCue && p > 0.45) {
          this.disembarkRadioCue = true;
          this.subtitle = this.profile.disembarkRadio;
          this.onRadioCb?.(this.profile.callsign, this.profile.disembarkRadio);
        }
      } else {
        // Standing ready watching helicopter lift off and depart
        avatar.group.visible = true;
        avatar.group.position.set(standClearX, standClearY, standClearZ);
        avatar.group.lookAt(heli.group.position.x, standClearY + 1.2, heli.group.position.z);
        avatar.setPose('idle', 0);
      }
    } else {
      // REAL EXTRACTION: Viper One waits at LZ -> walks to helicopter -> climbs step -> sits inside cabin -> flies away!
      if (t < 0.44) {
        avatar.group.visible = true;
        avatar.group.position.set(standClearX, standClearY, standClearZ);
        avatar.group.lookAt(heli.group.position.x, heli.group.position.y + 1.2, heli.group.position.z);
        avatar.setPose('idle', 0);
      } else if (t < 0.52) {
        const p = THREE.MathUtils.smoothstep((t - 0.44) / 0.08, 0, 1);
        const targetX = this._stepWorld.x + portSideDirX * 0.45;
        const targetZ = this._stepWorld.z + portSideDirZ * 0.45;
        const wx = THREE.MathUtils.lerp(standClearX, targetX, p);
        const wz = THREE.MathUtils.lerp(standClearZ, targetZ, p);
        avatar.group.visible = true;
        avatar.group.position.set(wx, this.groundHeightFn(wx, wz), wz);
        avatar.group.lookAt(this._doorWorld.x, avatar.group.position.y, this._doorWorld.z);
        avatar.setPose('walk', this.elapsed * 11);
        this.phaseLabel = 'Approaching Extraction Helicopter';
      } else if (t < 0.60) {
        // Climbing boarding step physically into the cabin!
        const p = THREE.MathUtils.smoothstep((t - 0.52) / 0.08, 0, 1);
        const startX = this._stepWorld.x + portSideDirX * 0.45;
        const startZ = this._stepWorld.z + portSideDirZ * 0.45;
        avatar.group.visible = true;
        avatar.group.position.set(
          THREE.MathUtils.lerp(startX, this._doorWorld.x, p),
          THREE.MathUtils.lerp(groundY, cabinFloorY, Math.pow(p, 0.85)),
          THREE.MathUtils.lerp(startZ, this._doorWorld.z, p)
        );
        avatar.group.lookAt(cabinSeatX, cabinFloorY, cabinSeatZ);
        avatar.setPose('enter', p);
        this.phaseLabel = 'Boarding Extraction Aircraft';
        if (!this.cabinCue) {
          this.cabinCue = true;
          this.audio.playCabinHum(2.0);
        }
      } else if (t < 0.72) {
        // Seated visibly inside warm-lit cabin while sliding door closes!
        const p = THREE.MathUtils.smoothstep((t - 0.60) / 0.06, 0, 1);
        avatar.group.visible = true;
        avatar.group.position.set(
          THREE.MathUtils.lerp(this._doorWorld.x, cabinSeatX, p),
          THREE.MathUtils.lerp(cabinFloorY, heli.group.position.y + 0.92, p),
          THREE.MathUtils.lerp(this._doorWorld.z, cabinSeatZ, p)
        );
        avatar.group.rotation.order = 'YXZ';
        avatar.group.rotation.set(pitch, yaw - Math.PI * 0.5, roll);
        avatar.setPose('sit', this.elapsed);
        if (t < 0.66) this.phaseLabel = 'Operator Inside Cabin';
      } else {
        // Riding safely inside helicopter as it departs skyward (hidden behind closed door)
        avatar.group.visible = false;
      }
    }

    // Distinct multi-angle camera choreography tailored to each mission's terrain & cameraStyle
    const altBias =
      this.profile.cameraStyle === 'mountain_ridge' || this.profile.cameraStyle === 'final_horizon'
        ? 3.8
        : this.profile.cameraStyle === 'desert_storm' || this.profile.cameraStyle === 'jungle_clearing'
          ? -0.8
          : 0.8;

    if (t < 0.22) {
      // Shot 1: Wide dramatic approach framing environment & approaching helicopter
      this._camPos.set(
        this.lzPos.x + portSideDirX * 16 + Math.sin(t * 7) * 3.0,
        groundY + 5.8 + Math.max(0, altBias),
        this.lzPos.z + portSideDirZ * 17 + 7.5
      );
      this._camTarget.copy(heli.group.position);
    } else if (t < 0.37) {
      // Shot 2: Low side angle watching landing skids settle into rotor wash dust
      const s = (t - 0.22) / 0.15;
      this._camPos.set(
        this.lzPos.x + portSideDirX * (11.5 - s * 2.5),
        groundY + 2.6 - s * 0.9,
        this.lzPos.z + portSideDirZ * (10.5 - s * 1.8) + 3.2
      );
      this._camTarget.set(heli.group.position.x, heli.group.position.y + 1.2, heli.group.position.z);
    } else if (t < 0.60) {
      // Shot 3: Intimate doorway close-up clearly showing Viper One inside cabin, stepping down OR climbing up!
      this._camPos.set(
        this._doorWorld.x + portSideDirX * 4.4 + 1.2,
        groundY + 1.85,
        this._doorWorld.z + portSideDirZ * 4.4 + 1.6
      );
      this._camTarget.set(
        THREE.MathUtils.lerp(heli.group.position.x, avatar.group.position.x, 0.55),
        Math.max(groundY + 1.15, avatar.group.position.y + 0.95),
        THREE.MathUtils.lerp(heli.group.position.z, avatar.group.position.z, 0.55)
      );
    } else if (t < 0.72) {
      // Shot 4: Mid tracking shot showing operator clear on ground (insertion) OR door shutting over seated operator (extraction)
      if (this.kind === 'insertion') {
        this._camPos.set(
          standClearX + portSideDirX * 4.8 + 2.4,
          groundY + 2.2,
          standClearZ + portSideDirZ * 4.8 + 2.2
        );
        this._camTarget.set(avatar.group.position.x, avatar.group.position.y + 1.1, avatar.group.position.z);
      } else {
        this._camPos.set(
          heli.group.position.x + portSideDirX * 4.6,
          groundY + 1.9,
          heli.group.position.z + portSideDirZ * 4.6 + 1.5
        );
        this._camTarget.set(heli.group.position.x, heli.group.position.y + 1.5, heli.group.position.z);
      }
    } else {
      // Shot 5: Sweeping aerial takeoff & departure shot following helicopter across battlefield
      const s = (t - 0.72) / 0.28;
      const grand = this.profile.cameraStyle === 'final_horizon' ? 1.45 : 1.0;
      this._camPos.set(
        this.lzPos.x + portSideDirX * (13 + s * 10 * grand),
        groundY + 6.5 + s * 14 * grand,
        this.lzPos.z + portSideDirZ * (13 + s * 9 * grand)
      );
      this._camTarget.copy(heli.group.position);
    }

    camera.position.lerp(this._camPos, Math.min(1, dt * 4.8));
    camera.lookAt(this._camTarget);

    // Quick clean opening fade (never obscuring landing/disembark/boarding!) & crisp ending fade
    if (t < 0.04) {
      this.fadeToBlack = (1 - t / 0.04) * 0.8;
    } else if (t > 0.93) {
      this.fadeToBlack = (t - 0.93) / 0.07;
    } else {
      this.fadeToBlack = 0;
    }

    if (t >= 1) {
      const cb = this.onCompleteCb;
      const exitPos = this.exitGroundPos.clone();
      this.clearSequence();
      cb?.(exitPos);
    }
  }

  private updateSupportFlyover(dt: number, playerPos: THREE.Vector3): void {
    if (!this.supportHeli) {
      this.supportCooldown -= dt;
      if (this.supportCooldown <= 0) {
        this.supportCooldown = 48 + Math.random() * 24;
        this.spawnSupportFlyover(playerPos);
      }
      return;
    }

    this.supportTimer += dt;
    const p = this.supportTimer / this.supportDuration;
    if (p >= 1) {
      this.containerGroup.remove(this.supportHeli.group);
      this.containerGroup.remove(this.supportHeli.groundShadow);
      this.supportHeli.dispose();
      this.supportHeli = null;
      return;
    }

    this._tmpA.lerpVectors(this.supportStart, this.supportEnd, p);
    const safeY = this.getSafeAltitude(this._tmpA.x, this._tmpA.z, 22);
    this._tmpA.y = Math.max(this._tmpA.y, safeY);
    this.supportHeli.group.position.copy(this._tmpA);
    this._tmpB.lerpVectors(this.supportStart, this.supportEnd, Math.min(1, p + 0.05));
    this.supportHeli.group.lookAt(this._tmpB.x, this._tmpA.y, this._tmpB.z);
    this.supportHeli.group.rotation.z += 0.14;
    this.supportHeli.mainRotor.rotation.y += dt * 28;
    this.supportHeli.tailRotor.rotation.x += dt * 36;
    this.supportHeli.navStrobe.visible = Math.sin(this.supportTimer * 7) > -0.2;

    const gY = this.groundHeightFn(this._tmpA.x, this._tmpA.z);
    this.supportHeli.groundShadow.position.set(this._tmpA.x, gY + 0.08, this._tmpA.z);

    if (!this.supportRadioDone && p > 0.35) {
      this.supportRadioDone = true;
      this.onRadioCb?.(this.profile.callsign, this.profile.pilotRadio);
    }

    const d = playerPos.distanceTo(this._tmpA);
    const closeness = THREE.MathUtils.clamp((95 - d) / 72, 0.08, 0.65);
    this.supportPulseTimer -= dt;
    if (this.supportPulseTimer <= 0) {
      this.supportPulseTimer = 0.14;
      this.audio.playHelicopterPulse(closeness * 0.65, closeness);
    }
  }

  private spawnSupportFlyover(playerPos: THREE.Vector3): void {
    const angle = Math.random() * Math.PI * 2;
    const dist = 85;
    this.supportStart.set(
      playerPos.x + Math.cos(angle) * dist,
      playerPos.y + 24,
      playerPos.z + Math.sin(angle) * dist
    );
    this.supportEnd.set(
      playerPos.x - Math.cos(angle) * dist,
      playerPos.y + 26,
      playerPos.z - Math.sin(angle) * dist
    );
    this.supportTimer = 0;
    this.supportDuration = 16;
    this.supportRadioDone = false;

    this.supportHeli = createHelicopterModel({
      ropeKind: 'ladder',
      enableSearchlight: this.profile.nightSearchlight,
      detailedCabin: false,
    });
    this.supportHeli.setDoorOpen(0);
    this.supportHeli.setRopeState(0, 0, 0);
    this.supportHeli.group.position.copy(this.supportStart);
    this.containerGroup.add(this.supportHeli.group);
    this.containerGroup.add(this.supportHeli.groundShadow);
  }

  public clearSequence(): void {
    this.active = false;
    this.fadeToBlack = 0;
    this.subtitle = null;
    this.phaseLabel = '';
    if (this.heli) {
      this.containerGroup.remove(this.heli.group);
      this.containerGroup.remove(this.heli.groundShadow);
      this.heli.dispose();
      this.heli = null;
    }
    if (this.avatar) {
      this.containerGroup.remove(this.avatar.group);
      this.avatar.dispose();
      this.avatar = null;
    }
  }

  public clearAll(): void {
    this.clearSequence();
    if (this.supportHeli) {
      this.containerGroup.remove(this.supportHeli.group);
      this.containerGroup.remove(this.supportHeli.groundShadow);
      this.supportHeli.dispose();
      this.supportHeli = null;
    }
    for (const p of this.dustPool) {
      p.active = false;
      p.sprite.visible = false;
    }
    for (const f of this.flarePuffs) {
      f.age = 99;
      f.sprite.visible = false;
    }
  }

  public dispose(): void {
    this.clearAll();
    this.dustPool.forEach((p) => {
      (p.sprite.material as THREE.SpriteMaterial).dispose();
    });
    this.flarePuffs.forEach((f) => {
      (f.sprite.material as THREE.SpriteMaterial).dispose();
    });
    this.dustPool = [];
    this.flarePuffs = [];
    this.containerGroup.remove(this.dustGroup);
    this.containerGroup.remove(this.flareGroup);
  }
}
