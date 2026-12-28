import * as THREE from 'three';
import { EnemyArchetype, RestrictedZoneDef, SpawnEntryDef } from '../systems/types';
import { createVehicleModel } from './models';
import { PhysicsWorld } from './physics';
import { ProceduralTextureSet } from './textures';

interface ArrivingConvoy {
  mesh: THREE.Group;
  start: THREE.Vector3;
  end: THREE.Vector3;
  progress: number;
  duration: number;
  deployed: boolean;
  entry: SpawnEntryDef;
}

export class EnemySpawnDirector {
  private entries: SpawnEntryDef[] = [];
  private restrictedZones: RestrictedZoneDef[] = [];
  private triggeredZones = new Set<string>();
  private convoys: ArrivingConvoy[] = [];
  private scene: THREE.Scene;
  private tex: ProceduralTextureSet;
  private groundHeightAt: (x: number, z: number) => number;
  private cooldown = 0;
  private reinforcementsSpawned = 0;
  private maxReinforcements = 10;
  public alarmActive = false;

  constructor(
    scene: THREE.Scene,
    tex: ProceduralTextureSet,
    groundHeightAt: (x: number, z: number) => number
  ) {
    this.scene = scene;
    this.tex = tex;
    this.groundHeightAt = groundHeightAt;
  }

  public configure(entries: SpawnEntryDef[], zones: RestrictedZoneDef[], maxReinforcements = 10): void {
    this.clearConvoys();
    this.entries = entries;
    this.restrictedZones = zones;
    this.triggeredZones.clear();
    this.alarmActive = false;
    this.cooldown = 6;
    this.reinforcementsSpawned = 0;
    this.maxReinforcements = maxReinforcements;
  }

  /**
   * Selects a hidden, believable spawn entry that is NOT directly in front of the player's camera cone
   * and outside minimum safe distance so enemies never pop in directly on screen.
   */
  public pickHiddenEntry(
    playerPos: THREE.Vector3,
    playerForward: THREE.Vector3,
    physics: PhysicsWorld
  ): SpawnEntryDef | null {
    if (this.entries.length === 0) return null;
    const candidates: { entry: SpawnEntryDef; score: number }[] = [];

    for (const entry of this.entries) {
      const ep = new THREE.Vector3(entry.pos[0], this.groundHeightAt(entry.pos[0], entry.pos[2]) + 1.5, entry.pos[2]);
      const toEntry = ep.clone().sub(playerPos);
      const dist = toEntry.length();
      if (dist < 18) continue; // Never spawn close to player
      toEntry.normalize();
      const dot = toEntry.dot(playerForward);
      // Prefer behind player or occluded by buildings
      const occluded = !physics.hasLineOfSight(
        playerPos.clone().add(new THREE.Vector3(0, 1.6, 0)),
        ep
      );
      if (dot > 0.72 && !occluded && dist < 38) continue; // Never directly in front in plain view

      const score = (occluded ? 2.5 : 0) + (1 - dot) * 1.6 + Math.min(dist, 55) * 0.04;
      candidates.push({ entry, score });
    }

    if (candidates.length === 0) {
      // Fallback to farthest entry point from player
      return this.entries.reduce((best, cur) => {
        const db = Math.hypot(best.pos[0] - playerPos.x, best.pos[2] - playerPos.z);
        const dc = Math.hypot(cur.pos[0] - playerPos.x, cur.pos[2] - playerPos.z);
        return dc > db ? cur : best;
      });
    }

    candidates.sort((a, b) => b.score - a.score);
    return candidates[0].entry;
  }

  public triggerAlarm(
    reason: string,
    playerPos: THREE.Vector3,
    playerForward: THREE.Vector3,
    physics: PhysicsWorld,
    onSpawnEnemy: (archetype: EnemyArchetype, pos: [number, number, number], targetPos: [number, number, number]) => void,
    onNotify: (text: string, tone: 'warn' | 'danger') => void
  ): void {
    const first = !this.alarmActive;
    this.alarmActive = true;
    if (first) {
      onNotify(`ALARM ACTIVATED — ${reason}`, 'danger');
    }
    this.dispatchReinforcements(playerPos, playerForward, physics, onSpawnEnemy, onNotify);
  }

  public dispatchReinforcements(
    playerPos: THREE.Vector3,
    playerForward: THREE.Vector3,
    physics: PhysicsWorld,
    onSpawnEnemy: (archetype: EnemyArchetype, pos: [number, number, number], targetPos: [number, number, number]) => void,
    onNotify: (text: string, tone: 'warn' | 'danger') => void
  ): void {
    if (this.reinforcementsSpawned >= this.maxReinforcements) return;
    const entry = this.pickHiddenEntry(playerPos, playerForward, physics);
    if (!entry) return;

    // Vehicle convoy arrival animation when configured
    if (entry.vehicleApproachFrom) {
      const mesh = createVehicleModel(this.tex, 0x303632);
      const startY = this.groundHeightAt(entry.vehicleApproachFrom[0], entry.vehicleApproachFrom[2]);
      const endY = this.groundHeightAt(entry.pos[0], entry.pos[2]);
      const start = new THREE.Vector3(entry.vehicleApproachFrom[0], startY, entry.vehicleApproachFrom[2]);
      const end = new THREE.Vector3(entry.pos[0], endY, entry.pos[2]);
      mesh.position.copy(start);
      mesh.lookAt(end);
      this.scene.add(mesh);
      this.convoys.push({
        mesh,
        start,
        end,
        progress: 0,
        duration: 3.4,
        deployed: false,
        entry,
      });
      onNotify('ENEMY CONVOY INBOUND', 'warn');
      return;
    }

    // Direct squad insertion from hidden entry point
    const target: [number, number, number] = [playerPos.x, 0, playerPos.z];
    entry.archetypes.forEach((arch, idx) => {
      if (this.reinforcementsSpawned >= this.maxReinforcements) return;
      const offset: [number, number, number] = [
        entry.pos[0] + (idx - 0.5) * 2.2,
        entry.pos[1],
        entry.pos[2] + (idx % 2) * 1.8,
      ];
      onSpawnEnemy(arch, offset, target);
      this.reinforcementsSpawned++;
    });
    const label =
      entry.kind === 'forest'
        ? 'HOSTILES EMERGING FROM FOREST'
        : entry.kind === 'underground'
          ? 'SECURITY TEAM DEPLOYING FROM BUNKER'
          : entry.kind === 'building'
            ? 'GUARDS MOVING FROM COMPOUND'
            : 'ENEMY REINFORCEMENTS INBOUND';
    onNotify(label, 'warn');
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    playerForward: THREE.Vector3,
    physics: PhysicsWorld,
    onSpawnEnemy: (archetype: EnemyArchetype, pos: [number, number, number], targetPos: [number, number, number]) => void,
    onNotify: (text: string, tone: 'warn' | 'danger') => void
  ): void {
    // Check restricted zones
    for (const z of this.restrictedZones) {
      if (this.triggeredZones.has(z.id)) continue;
      const d = Math.hypot(playerPos.x - z.center[0], playerPos.z - z.center[2]);
      if (d <= z.radius) {
        this.triggeredZones.add(z.id);
        this.triggerAlarm(z.label, playerPos, playerForward, physics, onSpawnEnemy, onNotify);
      }
    }

    // Periodic reinforcement trickle when alarm is active
    if (this.alarmActive && this.reinforcementsSpawned < this.maxReinforcements) {
      this.cooldown -= dt;
      if (this.cooldown <= 0) {
        this.cooldown = 18 + Math.random() * 8;
        this.dispatchReinforcements(playerPos, playerForward, physics, onSpawnEnemy, onNotify);
      }
    }

    // Advance arriving convoy vehicles
    for (let i = this.convoys.length - 1; i >= 0; i--) {
      const c = this.convoys[i];
      if (!c.deployed) {
        c.progress = Math.min(1, c.progress + dt / c.duration);
        const eased = 1 - Math.pow(1 - c.progress, 2);
        c.mesh.position.lerpVectors(c.start, c.end, eased);
        c.mesh.position.y = this.groundHeightAt(c.mesh.position.x, c.mesh.position.z);
        if (c.progress >= 1) {
          c.deployed = true;
          c.entry.archetypes.forEach((arch, idx) => {
            if (this.reinforcementsSpawned >= this.maxReinforcements) return;
            onSpawnEnemy(
              arch,
              [c.end.x + (idx - 0.5) * 2.6, 0, c.end.z + 2.5],
              [playerPos.x, 0, playerPos.z]
            );
            this.reinforcementsSpawned++;
          });
          onNotify('CONVOY TROOPS DEPLOYED', 'warn');
        }
      }
    }
  }

  public clearConvoys(): void {
    for (const c of this.convoys) {
      this.scene.remove(c.mesh);
    }
    this.convoys = [];
  }

  public dispose(): void {
    this.clearConvoys();
  }
}
