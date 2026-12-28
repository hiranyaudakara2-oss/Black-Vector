import * as THREE from 'three';
import { AnimalSpecies, AnimalState, WildlifeGroupDef } from '../systems/types';
import { AnimalRig, createAnimalRig } from './animals';
import { PhysicsWorld } from './physics';

interface AnimalAgent {
  species: AnimalSpecies;
  rig: AnimalRig;
  pos: THREE.Vector3;
  yaw: number;
  target: THREE.Vector3;
  center: THREE.Vector3;
  radius: number;
  minAlt: number;
  maxAlt: number;
  targetAlt: number;
  state: AnimalState;
  stateTimer: number;
  animPhase: number;
  speed: number;
  aiAccum: number;
  fleeFrom: THREE.Vector3;
}

export class WildlifeSystem {
  private group = new THREE.Group();
  private agents: AnimalAgent[] = [];
  private scene: THREE.Scene;
  private physics: PhysicsWorld;
  private groundHeightAt: (x: number, z: number) => number;
  private arenaBounds = 58;
  private elapsed = 0;

  constructor(
    scene: THREE.Scene,
    physics: PhysicsWorld,
    groundHeightAt: (x: number, z: number) => number
  ) {
    this.scene = scene;
    this.physics = physics;
    this.groundHeightAt = groundHeightAt;
    this.scene.add(this.group);
  }

  public spawnGroups(groups: WildlifeGroupDef[], bounds: number): void {
    this.clear();
    this.arenaBounds = bounds;
    this.group.parent || this.scene.add(this.group);

    for (const gd of groups) {
      for (let i = 0; i < gd.count; i++) {
        const rig = createAnimalRig(gd.species);
        const ang = (i / Math.max(1, gd.count)) * Math.PI * 2 + Math.random() * 0.9;
        const dist = Math.random() * gd.radius * 0.85;
        const x = THREE.MathUtils.clamp(gd.center[0] + Math.cos(ang) * dist, -bounds + 4, bounds - 4);
        const z = THREE.MathUtils.clamp(gd.center[2] + Math.sin(ang) * dist, -bounds + 4, bounds - 4);
        const minAlt = gd.minAlt ?? (rig.isFlying ? 11 : 0);
        const maxAlt = gd.maxAlt ?? (rig.isFlying ? 24 : 0);
        const alt = rig.isFlying ? minAlt + Math.random() * (maxAlt - minAlt) : 0;
        const y = this.groundHeightAt(x, z) + alt;

        const center = new THREE.Vector3(gd.center[0], 0, gd.center[2]);
        rig.group.position.set(x, y, z);
        this.group.add(rig.group);

        const target = this.pickRandomTarget(center, gd.radius, rig.isFlying, minAlt, maxAlt);
        this.agents.push({
          species: gd.species,
          rig,
          pos: new THREE.Vector3(x, y, z),
          yaw: Math.random() * Math.PI * 2,
          target,
          center,
          radius: gd.radius,
          minAlt,
          maxAlt,
          targetAlt: alt,
          state: rig.isFlying ? 'WANDER' : Math.random() > 0.45 ? 'WANDER' : 'IDLE',
          stateTimer: 1.5 + Math.random() * 3.5,
          animPhase: Math.random() * Math.PI * 2,
          speed: rig.baseSpeed,
          aiAccum: Math.random() * 0.2,
          fleeFrom: new THREE.Vector3(),
        });
      }
    }
  }

  public getCount(): number {
    return this.agents.length;
  }

  public getFleeingOriginNear(pos: THREE.Vector3, radius: number): THREE.Vector3 | null {
    for (let i = 0; i < this.agents.length; i++) {
      const a = this.agents[i];
      if ((a.state === 'FLEE' || a.state === 'HIDE') && a.pos.distanceTo(pos) <= radius) {
        return a.fleeFrom;
      }
    }
    return null;
  }

  public alertSound(origin: THREE.Vector3, radius: number, loud = false): void {
    for (let i = 0; i < this.agents.length; i++) {
      const a = this.agents[i];
      const d = a.pos.distanceTo(origin);
      if (d < radius) {
        a.state = loud && (a.species === 'rabbit' || a.species === 'snow_rabbit' || a.species === 'snake' || a.species === 'cat') ? 'HIDE' : 'FLEE';
        a.fleeFrom.copy(origin);
        a.stateTimer = loud ? 5.5 + Math.random() * 3.5 : 3.2 + Math.random() * 2.5;
        // Pick flee destination away from sound, clamped inside roaming zone/bounds
        const away = a.pos.clone().sub(origin).setY(0);
        if (away.lengthSq() < 0.01) away.set(Math.random() - 0.5, 0, Math.random() - 0.5);
        away.normalize();
        const fleeDist = a.rig.isFlying ? 24 : 16;
        const limit = this.arenaBounds - 3.5;
        a.target.set(
          THREE.MathUtils.clamp(a.pos.x + away.x * fleeDist, -limit, limit),
          a.rig.isFlying ? Math.min(a.maxAlt + 8, a.pos.y + 7) : 0,
          THREE.MathUtils.clamp(a.pos.z + away.z * fleeDist, -limit, limit)
        );
        a.targetAlt = a.rig.isFlying ? Math.min(a.maxAlt + 8, a.pos.y + 7) : 0;
      }
    }
  }

  private pickRandomTarget(
    center: THREE.Vector3,
    radius: number,
    isFlying: boolean,
    minAlt: number,
    maxAlt: number
  ): THREE.Vector3 {
    const ang = Math.random() * Math.PI * 2;
    const dist = Math.sqrt(Math.random()) * radius;
    const limit = this.arenaBounds - 4;
    const tx = THREE.MathUtils.clamp(center.x + Math.cos(ang) * dist, -limit, limit);
    const tz = THREE.MathUtils.clamp(center.z + Math.sin(ang) * dist, -limit, limit);
    const ty = isFlying ? minAlt + Math.random() * (maxAlt - minAlt) : this.groundHeightAt(tx, tz);
    return new THREE.Vector3(tx, ty, tz);
  }

  public update(dt: number, playerPos: THREE.Vector3): void {
    this.elapsed += dt;

    for (let i = 0; i < this.agents.length; i++) {
      const a = this.agents[i];
      const distToPlayer = a.pos.distanceTo(playerPos);

      // Distance-based AI tick throttling for steady FPS
      a.aiAccum += dt;
      const aiStep = distToPlayer > 48 ? 0.25 : 0.08;
      if (a.aiAccum >= aiStep) {
        a.aiAccum = 0;
        a.stateTimer -= aiStep;

        // Player proximity spook check for ground wildlife
        if (!a.rig.isFlying && distToPlayer < (a.species === 'dog' ? 5.5 : 8.5) && a.state !== 'FLEE' && a.state !== 'HIDE') {
          this.alertSound(playerPos, 10, false);
        }

        if (a.stateTimer <= 0) {
          if (a.state === 'FLEE' || a.state === 'HIDE') {
            a.state = 'LOOK_AROUND';
            a.stateTimer = 2.0 + Math.random() * 1.5;
          } else if (a.rig.isFlying) {
            a.state = 'WANDER';
            a.stateTimer = 3.5 + Math.random() * 4;
            a.target = this.pickRandomTarget(a.center, a.radius, true, a.minAlt, a.maxAlt);
            a.targetAlt = a.target.y;
          } else {
            const r = Math.random();
            if (r < 0.28) {
              a.state = 'IDLE';
              a.stateTimer = 2 + Math.random() * 2.5;
            } else if (r < 0.5) {
              a.state = 'GRAZE';
              a.stateTimer = 2.4 + Math.random() * 2.6;
            } else if (r < 0.65) {
              a.state = 'LOOK_AROUND';
              a.stateTimer = 1.6 + Math.random() * 1.8;
            } else {
              a.state = 'WANDER';
              a.stateTimer = 4 + Math.random() * 4;
              a.target = this.pickRandomTarget(a.center, a.radius, false, 0, 0);
            }
          }
        }
      }

      // Locomotion & obstacle avoidance
      const moving = a.state === 'WANDER' || a.state === 'FLEE' || a.state === 'HIDE';
      const targetSpeed =
        a.state === 'FLEE' || a.state === 'HIDE'
          ? a.rig.fleeSpeed
          : a.state === 'WANDER'
            ? a.rig.baseSpeed
            : 0;
      a.speed = THREE.MathUtils.lerp(a.speed, targetSpeed, Math.min(1, dt * 6));

      if (moving && a.speed > 0.1) {
        const dx = a.target.x - a.pos.x;
        const dz = a.target.z - a.pos.z;
        const d = Math.hypot(dx, dz);

        if (d < 1.2) {
          if (a.state === 'WANDER') {
            a.target = this.pickRandomTarget(a.center, a.radius, a.rig.isFlying, a.minAlt, a.maxAlt);
            a.targetAlt = a.target.y;
          }
        } else {
          let dirX = dx / d;
          let dirZ = dz / d;

          // Simple building/obstacle push-away steering for ground wildlife
          if (!a.rig.isFlying) {
            const nextX = a.pos.x + dirX * a.speed * dt;
            const nextZ = a.pos.z + dirZ * a.speed * dt;
            for (let s = 0; s < this.physics.statics.length; s++) {
              const box = this.physics.statics[s];
              if (
                nextX + a.rig.radius > box.min.x &&
                nextX - a.rig.radius < box.max.x &&
                nextZ + a.rig.radius > box.min.z &&
                nextZ - a.rig.radius < box.max.z
              ) {
                const awayX = a.pos.x - box.center.x;
                const awayZ = a.pos.z - box.center.z;
                const len = Math.max(0.01, Math.hypot(awayX, awayZ));
                dirX = awayX / len;
                dirZ = awayZ / len;
                break;
              }
            }
          }

          a.pos.x += dirX * a.speed * dt;
          a.pos.z += dirZ * a.speed * dt;

          const limit = this.arenaBounds - 2.5;
          a.pos.x = THREE.MathUtils.clamp(a.pos.x, -limit, limit);
          a.pos.z = THREE.MathUtils.clamp(a.pos.z, -limit, limit);

          const targetYaw = Math.atan2(dirX, dirZ);
          let diff = ((targetYaw - a.yaw + Math.PI) % (Math.PI * 2)) - Math.PI;
          if (diff < -Math.PI) diff += Math.PI * 2;
          a.yaw += diff * Math.min(1, dt * (a.rig.isFlying ? 3.5 : 7.0));
        }
      }

      // Vertical altitude / terrain grounding
      const gh = this.groundHeightAt(a.pos.x, a.pos.z);
      if (a.rig.isFlying) {
        a.pos.y = THREE.MathUtils.lerp(a.pos.y, Math.max(gh + 5, a.targetAlt), Math.min(1, dt * 1.8));
      } else {
        a.pos.y = gh;
      }

      // Procedural skeletal animations
      a.animPhase += dt * (moving ? (a.rig.isFlying ? 9.5 : a.speed * 3.1) : 2.2);

      if (a.rig.isFlying) {
        const flap = Math.sin(a.animPhase) * (a.state === 'FLEE' ? 0.78 : 0.48);
        if (a.rig.wings[0]) a.rig.wings[0].rotation.z = flap;
        if (a.rig.wings[1]) a.rig.wings[1].rotation.z = -flap;
        a.rig.group.position.set(a.pos.x, a.pos.y + Math.sin(a.animPhase * 0.5) * 0.18, a.pos.z);
      } else if (a.rig.isSnake) {
        a.rig.segments.forEach((seg, idx) => {
          seg.position.x = Math.sin(a.animPhase * 1.8 - idx * 0.75) * (moving ? 0.16 : 0.04);
        });
        a.rig.group.position.copy(a.pos);
      } else if (a.rig.isHopper) {
        const hop = moving ? Math.abs(Math.sin(a.animPhase * 1.4)) * 0.42 : 0;
        a.rig.group.position.set(a.pos.x, a.pos.y + hop, a.pos.z);
      } else {
        // Quadruped / monkey limb gait
        const swing = moving ? 0.55 : 0;
        for (let l = 0; l < a.rig.legs.length; l++) {
          const sign = l === 0 || l === 3 ? 1 : -1;
          a.rig.legs[l].rotation.x = Math.sin(a.animPhase) * swing * sign;
        }
        const jumpOff = a.rig.isMonkey && moving ? Math.abs(Math.sin(a.animPhase * 0.9)) * 0.25 : 0;
        a.rig.group.position.set(a.pos.x, a.pos.y + jumpOff, a.pos.z);
      }

      // Head graze / look around animation
      if (a.rig.head) {
        if (a.state === 'GRAZE') {
          a.rig.head.rotation.x = THREE.MathUtils.lerp(a.rig.head.rotation.x, 0.55, Math.min(1, dt * 4));
          a.rig.head.rotation.y = Math.sin(this.elapsed * 2 + i) * 0.12;
        } else if (a.state === 'LOOK_AROUND') {
          a.rig.head.rotation.x = THREE.MathUtils.lerp(a.rig.head.rotation.x, 0, Math.min(1, dt * 4));
          a.rig.head.rotation.y = Math.sin(this.elapsed * 2.4 + i) * 0.6;
        } else {
          a.rig.head.rotation.x = THREE.MathUtils.lerp(a.rig.head.rotation.x, 0, Math.min(1, dt * 5));
          a.rig.head.rotation.y = THREE.MathUtils.lerp(a.rig.head.rotation.y, 0, Math.min(1, dt * 5));
        }
      }

      // Tail wag
      if (a.rig.tail) {
        a.rig.tail.rotation.y = Math.sin(this.elapsed * 5 + i) * (a.species === 'dog' ? 0.5 : 0.18);
      }

      a.rig.group.rotation.y = a.yaw;
    }
  }

  public clear(): void {
    while (this.group.children.length > 0) {
      this.group.remove(this.group.children[0]);
    }
    this.agents = [];
  }

  public dispose(): void {
    this.clear();
    this.scene.remove(this.group);
  }
}
