import * as THREE from 'three';
import {
  Mission10RecapData,
  RecapBeat,
  RecapHudSnapshot,
  buildRecapBeats,
} from '../systems/recap';
import { TacticalAudioEngine } from './audio';
import {
  HelicopterRig,
  OperatorAvatarRig,
  createHelicopterModel,
  createOperatorAvatarModel,
} from './models';
import { ProceduralTextureSet } from './textures';

/**
 * In-engine 3D cinematic recap director for Mission 10 ("YOUR FINAL OPERATION").
 * Reuses the real loaded Blackrock Fortress environment, lighting, weather, and
 * particle effects while sweeping smooth cameras across the player's actual recorded
 * insertion, combat encounters, hacks, grenades, objectives, boss kill, and extraction.
 */
export class Mission10RecapDirector {
  private containerGroup: THREE.Group;
  private tex: ProceduralTextureSet;
  private audio: TacticalAudioEngine;
  private groundHeightFn: (x: number, z: number) => number;
  private spawnBurstFn: (pos: THREE.Vector3, colorHex: number, count: number, speed: number) => void;

  private active = false;
  private beats: RecapBeat[] = [];
  private totalDuration = 1;
  private beatIndex = 0;
  private beatElapsed = 0;
  private totalElapsed = 0;
  private fade = 1;
  private fxFired = false;

  private avatar: OperatorAvatarRig | null = null;
  private heli: HelicopterRig | null = null;
  private onHudCb: ((snap: RecapHudSnapshot) => void) | null = null;
  private onCompleteCb: (() => void) | null = null;
  private hudThrottle = 0;

  private readonly _camPos = new THREE.Vector3();
  private readonly _camTarget = new THREE.Vector3();
  private readonly _focus = new THREE.Vector3();
  private readonly _avPos = new THREE.Vector3();

  constructor(
    containerGroup: THREE.Group,
    tex: ProceduralTextureSet,
    audio: TacticalAudioEngine,
    groundHeightFn: (x: number, z: number) => number,
    spawnBurstFn: (pos: THREE.Vector3, colorHex: number, count: number, speed: number) => void
  ) {
    this.containerGroup = containerGroup;
    this.tex = tex;
    this.audio = audio;
    this.groundHeightFn = groundHeightFn;
    this.spawnBurstFn = spawnBurstFn;
  }

  public isActive(): boolean {
    return this.active;
  }

  public start(
    recap: Mission10RecapData,
    fallbackSpawn: [number, number, number],
    fallbackExtract: [number, number, number],
    onHud: (snap: RecapHudSnapshot) => void,
    onComplete: () => void
  ): void {
    this.stop();
    this.beats = buildRecapBeats(recap, fallbackSpawn, fallbackExtract);
    this.totalDuration = Math.max(
      1,
      this.beats.reduce((sum, b) => sum + b.duration, 0)
    );
    this.beatIndex = 0;
    this.beatElapsed = 0;
    this.totalElapsed = 0;
    this.fxFired = false;
    this.fade = 0.85;
    this.active = true;
    this.onHudCb = onHud;
    this.onCompleteCb = onComplete;

    this.avatar = createOperatorAvatarModel(this.tex);
    this.containerGroup.add(this.avatar.group);

    this.heli = createHelicopterModel({
      ropeKind: 'ladder',
      enableSearchlight: true,
      detailedCabin: true,
    });
    this.heli.group.visible = false;
    this.heli.groundShadow.visible = false;
    this.containerGroup.add(this.heli.group);
    this.containerGroup.add(this.heli.groundShadow);

    this.audio.playRecapCutSfx();
    this.emitHud();
  }

  public skip(): void {
    if (!this.active) return;
    const cb = this.onCompleteCb;
    this.stop();
    cb?.();
  }

  public stop(): void {
    this.active = false;
    this.beats = [];
    this.onHudCb = null;
    this.onCompleteCb = null;
    if (this.avatar) {
      this.containerGroup.remove(this.avatar.group);
      this.avatar.dispose();
      this.avatar = null;
    }
    if (this.heli) {
      this.containerGroup.remove(this.heli.group);
      this.containerGroup.remove(this.heli.groundShadow);
      this.heli.dispose();
      this.heli = null;
    }
  }

  private emitHud(): void {
    if (!this.active || !this.onHudCb || this.beats.length === 0) return;
    const beat = this.beats[Math.min(this.beatIndex, this.beats.length - 1)];
    this.onHudCb({
      active: true,
      beatIndex: this.beatIndex,
      totalBeats: this.beats.length,
      title: beat.title,
      subtitle: beat.subtitle,
      timestampSec: beat.timestamp,
      slowMo: beat.slowMo,
      progress: Math.min(1, Math.max(0, this.totalElapsed / this.totalDuration)),
      fade: this.fade,
    });
  }

  public update(dt: number, camera: THREE.PerspectiveCamera): void {
    if (!this.active || this.beats.length === 0) return;

    const beat = this.beats[this.beatIndex];
    const timeScale = beat.slowMo ? 0.85 : 1.0; // slight heroic pacing
    this.beatElapsed += dt * timeScale;
    this.totalElapsed += dt;

    if (this.beatElapsed >= beat.duration) {
      this.beatElapsed = 0;
      this.beatIndex++;
      this.fxFired = false;
      if (this.beatIndex >= this.beats.length) {
        const cb = this.onCompleteCb;
        this.stop();
        cb?.();
        return;
      }
      this.audio.playRecapCutSfx();
    }

    const cur = this.beats[this.beatIndex];
    const p = Math.min(1, this.beatElapsed / cur.duration);

    this._focus.set(
      cur.focusPos[0],
      Math.max(this.groundHeightFn(cur.focusPos[0], cur.focusPos[2]), cur.focusPos[1]),
      cur.focusPos[2]
    );
    this._avPos.set(
      cur.avatarPos[0],
      Math.max(this.groundHeightFn(cur.avatarPos[0], cur.avatarPos[2]), cur.avatarPos[1]),
      cur.avatarPos[2]
    );

    // One-shot atmospheric VFX replays aligned to recorded coordinates
    if (!this.fxFired && p > 0.28 && cur.fxBurst) {
      this.fxFired = true;
      if (cur.fxBurst === 'explosion') {
        this.spawnBurstFn(this._focus.clone().add(new THREE.Vector3(0, 1.1, 0)), 0xff8b2e, 24, 12);
        this.spawnBurstFn(this._focus.clone().add(new THREE.Vector3(0, 1.4, 0)), 0xffd56e, 10, 7);
        this.audio.playExplosion(this._focus);
      } else if (cur.fxBurst === 'muzzle') {
        this.spawnBurstFn(this._avPos.clone().add(new THREE.Vector3(0, 1.45, 0)), 0xffd56e, 8, 6);
        this.spawnBurstFn(this._focus.clone().add(new THREE.Vector3(0, 1.25, 0)), 0x9c2c24, 8, 5);
        this.audio.playGunshot('sniper', this._avPos, 0.7);
      } else if (cur.fxBurst === 'hack') {
        this.spawnBurstFn(this._focus.clone().add(new THREE.Vector3(0, 1.3, 0)), 0x45c4f9, 14, 5);
        this.audio.playTerminalKey(1.15);
      } else if (cur.fxBurst === 'spark') {
        this.spawnBurstFn(this._focus.clone().add(new THREE.Vector3(0, 1.5, 0)), 0x8dc46a, 16, 6);
        this.audio.playObjectiveComplete();
      }
    }

    // Pose operator avatar ghost smoothly at recorded spot
    if (this.avatar) {
      if (cur.showHeli === 'extract' && p > 0.45) {
        this.avatar.group.visible = false;
      } else {
        this.avatar.group.visible = true;
        const drift = cur.kind === 'movement' ? (p - 0.5) * 3.8 : (p - 0.5) * 0.6;
        const ax = this._avPos.x - Math.sin(cur.yaw) * drift;
        const az = this._avPos.z - Math.cos(cur.yaw) * drift;
        const ay = this.groundHeightFn(ax, az);
        this.avatar.group.position.set(ax, ay, az);
        this.avatar.group.rotation.set(0, cur.yaw, 0);
        if (cur.kind === 'movement') {
          this.avatar.setPose('walk', this.beatElapsed * 8);
        } else {
          this.avatar.setPose('idle', this.beatElapsed);
        }
      }
    }

    // Show Valkyrie-1 helicopter on insertion & final extraction beats
    if (this.heli) {
      if (cur.showHeli === 'insert') {
        this.heli.group.visible = true;
        this.heli.groundShadow.visible = true;
        const hy = this._focus.y + THREE.MathUtils.lerp(7.5, 0.04, THREE.MathUtils.smoothstep(p, 0, 0.72));
        this.heli.group.position.set(this._focus.x - (1 - p) * 18, hy, this._focus.z + (1 - p) * 14);
        this.heli.group.rotation.set(0.14 * (1 - p), cur.yaw + Math.PI * 0.5, 0.1 * (1 - p));
        this.heli.setDoorOpen(THREE.MathUtils.smoothstep(p, 0.5, 0.85));
        this.heli.mainRotor.rotation.y += dt * 28;
        this.heli.tailRotor.rotation.x += dt * 36;
        this.heli.groundShadow.position.set(this.heli.group.position.x, this._focus.y + 0.08, this.heli.group.position.z);
      } else if (cur.showHeli === 'extract') {
        this.heli.group.visible = true;
        this.heli.groundShadow.visible = true;
        const climb = THREE.MathUtils.smoothstep(p, 0.25, 1.0);
        const hx = this._focus.x - climb * 34;
        const hz = this._focus.z - climb * 26;
        const hy = this._focus.y + 0.04 + Math.pow(climb, 1.4) * 28;
        this.heli.group.position.set(hx, hy, hz);
        this.heli.group.rotation.set(climb * 0.22, cur.yaw + Math.PI * 0.5, -climb * 0.24);
        this.heli.setDoorOpen(1 - THREE.MathUtils.smoothstep(p, 0.1, 0.35));
        this.heli.mainRotor.rotation.y += dt * 32;
        this.heli.tailRotor.rotation.x += dt * 40;
        this.heli.groundShadow.position.set(hx, this.groundHeightFn(hx, hz) + 0.08, hz);
      } else {
        this.heli.group.visible = false;
        this.heli.groundShadow.visible = false;
      }
    }

    // Smooth cinematic orbiting/sweeping camera per beat
    const arc = (this.beatIndex % 2 === 0 ? 1 : -1) * (0.45 + p * 0.55);
    const radius = cur.showHeli ? 14 + (cur.showHeli === 'extract' ? p * 12 : 0) : cur.kind === 'boss_kill' ? 9.5 : 8.2;
    const height = cur.showHeli === 'extract' ? 5.2 + p * 10 : cur.showHeli ? 5.5 - p * 1.2 : 3.2 + Math.sin(p * Math.PI) * 1.1;

    this._camPos.set(
      this._focus.x + Math.sin(cur.yaw + arc) * radius,
      this._focus.y + height,
      this._focus.z + Math.cos(cur.yaw + arc) * radius
    );
    this._camTarget.set(
      cur.showHeli === 'extract' && this.heli ? this.heli.group.position.x : this._focus.x,
      cur.showHeli === 'extract' && this.heli ? this.heli.group.position.y + 1.2 : this._focus.y + 1.35,
      cur.showHeli === 'extract' && this.heli ? this.heli.group.position.z : this._focus.z
    );

    if (this.beatElapsed < 0.12) {
      camera.position.copy(this._camPos);
    } else {
      camera.position.lerp(this._camPos, Math.min(1, dt * 4.2));
    }
    camera.lookAt(this._camTarget);

    // Smooth black fade in/out across beat transitions
    const edgeIn = Math.max(0, 1 - this.beatElapsed / 0.38);
    const edgeOut = Math.max(0, 1 - (cur.duration - this.beatElapsed) / 0.38);
    this.fade = Math.max(edgeIn, edgeOut);

    this.hudThrottle += dt;
    if (this.hudThrottle >= 0.05) {
      this.hudThrottle = 0;
      this.emitHud();
    }
  }
}
