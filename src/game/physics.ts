import * as THREE from 'three';

export interface StaticBoxCollider {
  id: string;
  min: THREE.Vector3;
  max: THREE.Vector3;
  center: THREE.Vector3;
  half: THREE.Vector3;
  mesh?: THREE.Object3D;
  materialKind: 'concrete' | 'metal' | 'wood';
}

export interface DynamicBody {
  id: string;
  mesh: THREE.Object3D;
  half: THREE.Vector3;
  pos: THREE.Vector3;
  prevPos: THREE.Vector3;
  prevQuat: THREE.Quaternion;
  currQuat: THREE.Quaternion;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  mass: number;
  isBarrel: boolean;
  breakable: boolean;
  hp: number;
  maxHp: number;
  exploded: boolean;
  // Optional Rapier rigid body handle
  rapierBody?: {
    translation: () => { x: number; y: number; z: number };
    rotation: () => { x: number; y: number; z: number; w: number };
    applyImpulse: (v: { x: number; y: number; z: number }, wake: boolean) => void;
    setLinvel: (v: { x: number; y: number; z: number }, wake: boolean) => void;
  };
}

export interface RayHit {
  distance: number;
  point: THREE.Vector3;
  normal: THREE.Vector3;
  colliderId?: string;
  body?: DynamicBody;
  materialKind: 'concrete' | 'metal' | 'wood' | 'ground';
}

// Type-safe lightweight interface to Rapier compat when WASM initializes
interface RapierApi {
  init: () => Promise<void>;
  World: new (gravity: { x: number; y: number; z: number }) => {
    timestep: number;
    step: () => void;
    createRigidBody: (desc: unknown) => DynamicBody['rapierBody'];
    createCollider: (desc: unknown, parent?: unknown) => unknown;
    free: () => void;
  };
  RigidBodyDesc: {
    fixed: () => { setTranslation: (x: number, y: number, z: number) => unknown };
    dynamic: () => {
      setTranslation: (x: number, y: number, z: number) => {
        setLinearDamping: (d: number) => {
          setAngularDamping: (d: number) => unknown;
        };
      };
    };
  };
  ColliderDesc: {
    cuboid: (hx: number, hy: number, hz: number) => {
      setFriction: (f: number) => {
        setRestitution: (r: number) => unknown;
      };
    };
    cylinder: (hh: number, r: number) => {
      setFriction: (f: number) => {
        setRestitution: (r: number) => unknown;
      };
    };
  };
}

export class PhysicsWorld {
  private rapier: RapierApi | null = null;
  private world: InstanceType<RapierApi['World']> | null = null;
  private useRapier = false;

  public statics: StaticBoxCollider[] = [];
  public dynamics: DynamicBody[] = [];
  public groundHeightAt: (x: number, z: number) => number = () => 0;

  private arenaHalf = 60;
  private accumulator = 0;
  private readonly fixedDt = 1 / 60;
  private readonly maxSubsteps = 4;
  private _box = new THREE.Box3();
  private _ray = new THREE.Ray();
  private _hitPt = new THREE.Vector3();

  public async init(): Promise<boolean> {
    if (this.rapier) return this.useRapier;
    try {
      const mod = (await import('@dimforge/rapier3d-compat')) as unknown as {
        default?: RapierApi;
      } & RapierApi;
      const api = mod.default ?? mod;
      await api.init();
      this.rapier = api;
      this.useRapier = true;
    } catch {
      // Deterministic analytical physics fallback ensures 100% playability if WASM is blocked
      this.useRapier = false;
    }
    return this.useRapier;
  }

  public isRapierActive(): boolean {
    return this.useRapier;
  }

  public reset(arenaHalf: number, groundHeightAt: (x: number, z: number) => number): void {
    if (this.world) {
      try {
        this.world.free();
      } catch {
        // ignore
      }
      this.world = null;
    }
    this.statics = [];
    this.dynamics = [];
    this.accumulator = 0;
    this.arenaHalf = arenaHalf;
    this.groundHeightAt = groundHeightAt;

    if (this.useRapier && this.rapier) {
      try {
        this.world = new this.rapier.World({ x: 0, y: -22, z: 0 });
        this.world.timestep = 1 / 60;
        // Ground slab
        const floorDesc = this.rapier.RigidBodyDesc.fixed().setTranslation(0, -1, 0);
        const floorBody = this.world.createRigidBody(floorDesc);
        const floorCol = this.rapier.ColliderDesc.cuboid(arenaHalf + 40, 1, arenaHalf + 40)
          .setFriction(0.8)
          .setRestitution(0.05);
        this.world.createCollider(floorCol, floorBody);
      } catch {
        this.world = null;
      }
    }
  }

  public addStaticBox(
    id: string,
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    rotY = 0,
    materialKind: 'concrete' | 'metal' | 'wood' = 'concrete',
    mesh?: THREE.Object3D
  ): StaticBoxCollider {
    // Expand AABB slightly if rotated around Y so rotated containers/walls never let player clip
    const cos = Math.abs(Math.cos(rotY));
    const sin = Math.abs(Math.sin(rotY));
    const hx = (sx * cos + sz * sin) * 0.5;
    const hz = (sx * sin + sz * cos) * 0.5;
    const hy = sy * 0.5;

    const col: StaticBoxCollider = {
      id,
      center: new THREE.Vector3(cx, cy, cz),
      half: new THREE.Vector3(hx, hy, hz),
      min: new THREE.Vector3(cx - hx, cy - hy, cz - hz),
      max: new THREE.Vector3(cx + hx, cy + hy, cz + hz),
      mesh,
      materialKind,
    };
    this.statics.push(col);

    if (this.world && this.rapier) {
      try {
        const b = this.world.createRigidBody(
          this.rapier.RigidBodyDesc.fixed().setTranslation(cx, cy, cz)
        );
        const c = this.rapier.ColliderDesc.cuboid(hx, hy, hz)
          .setFriction(0.6)
          .setRestitution(0.1);
        this.world.createCollider(c, b);
      } catch {
        // ignore
      }
    }
    return col;
  }

  public addDynamicBody(
    id: string,
    mesh: THREE.Object3D,
    pos: THREE.Vector3,
    half: THREE.Vector3,
    opts: {
      mass?: number;
      isBarrel?: boolean;
      breakable?: boolean;
      hp?: number;
    } = {}
  ): DynamicBody {
    const body: DynamicBody = {
      id,
      mesh,
      half: half.clone(),
      pos: pos.clone(),
      prevPos: pos.clone(),
      prevQuat: mesh.quaternion.clone(),
      currQuat: mesh.quaternion.clone(),
      vel: new THREE.Vector3(),
      rotVel: new THREE.Vector3(),
      mass: opts.mass ?? 18,
      isBarrel: Boolean(opts.isBarrel),
      breakable: Boolean(opts.breakable),
      hp: opts.hp ?? (opts.isBarrel ? 42 : 60),
      maxHp: opts.hp ?? (opts.isBarrel ? 42 : 60),
      exploded: false,
    };

    if (this.world && this.rapier) {
      try {
        const rDesc = this.rapier.RigidBodyDesc.dynamic()
          .setTranslation(pos.x, pos.y + half.y, pos.z)
          .setLinearDamping(0.45)
          .setAngularDamping(0.8);
        const rBody = this.world.createRigidBody(rDesc);
        const cDesc = opts.isBarrel
          ? this.rapier.ColliderDesc.cylinder(half.y, half.x).setFriction(0.65).setRestitution(0.18)
          : this.rapier.ColliderDesc.cuboid(half.x, half.y, half.z)
              .setFriction(0.75)
              .setRestitution(0.12);
        this.world.createCollider(cDesc, rBody);
        body.rapierBody = rBody;
      } catch {
        body.rapierBody = undefined;
      }
    }

    this.dynamics.push(body);
    return body;
  }

  public applyImpulse(body: DynamicBody, impulse: THREE.Vector3): void {
    if (body.exploded) return;
    if (body.rapierBody) {
      try {
        body.rapierBody.applyImpulse({ x: impulse.x, y: impulse.y, z: impulse.z }, true);
        return;
      } catch {
        // fall through
      }
    }
    const invMass = 1 / Math.max(1, body.mass);
    body.vel.addScaledVector(impulse, invMass * 2.2);
    body.rotVel.set(
      (Math.random() - 0.5) * 4,
      (Math.random() - 0.5) * 3,
      (Math.random() - 0.5) * 4
    );
  }

  public step(dt: number): void {
    const clampedDt = Math.min(Math.max(dt, 0), 0.05);
    this.accumulator += clampedDt;

    let steps = 0;
    while (this.accumulator >= this.fixedDt && steps < this.maxSubsteps) {
      this.accumulator -= this.fixedDt;
      steps++;
      this.fixedStep(this.fixedDt);
    }
    if (steps === this.maxSubsteps && this.accumulator > this.fixedDt) {
      this.accumulator = 0;
    }

    const alpha = Math.max(0, Math.min(1, this.accumulator / this.fixedDt));
    for (let i = 0; i < this.dynamics.length; i++) {
      const b = this.dynamics[i];
      if (b.exploded) continue;
      if (b.rapierBody) {
        b.mesh.position.lerpVectors(b.prevPos, b.pos, alpha);
        b.mesh.position.y -= b.half.y;
        b.mesh.quaternion.slerpQuaternions(b.prevQuat, b.currQuat, alpha);
      } else {
        b.mesh.position.lerpVectors(b.prevPos, b.pos, alpha);
        b.mesh.quaternion.slerpQuaternions(b.prevQuat, b.currQuat, alpha);
      }
    }
  }

  private fixedStep(dt: number): void {
    if (this.world) {
      try {
        this.world.timestep = dt;
        this.world.step();
      } catch {
        // ignore
      }
    }

    const limit = this.arenaHalf - 1.5;
    for (let i = 0; i < this.dynamics.length; i++) {
      const b = this.dynamics[i];
      if (b.exploded) continue;

      b.prevPos.copy(b.pos);
      b.prevQuat.copy(b.currQuat);

      if (b.rapierBody) {
        const t = b.rapierBody.translation();
        const r = b.rapierBody.rotation();
        const gh = this.groundHeightAt(t.x, t.z);
        const cx = Math.max(-limit, Math.min(limit, t.x));
        const cz = Math.max(-limit, Math.min(limit, t.z));
        const y = Math.max(gh + b.half.y, t.y);
        b.pos.set(cx, y, cz);
        b.currQuat.set(r.x, r.y, r.z, r.w);
      } else {
        // Deterministic fallback gravity + damping + ground bounce
        b.vel.y -= 22 * dt;
        b.pos.addScaledVector(b.vel, dt);
        const gh = this.groundHeightAt(b.pos.x, b.pos.z);
        if (b.pos.y < gh) {
          b.pos.y = gh;
          if (b.vel.y < -1) b.vel.y = -b.vel.y * 0.22;
          else b.vel.y = 0;
          b.vel.x *= Math.max(0, 1 - 6.5 * dt);
          b.vel.z *= Math.max(0, 1 - 6.5 * dt);
          b.rotVel.multiplyScalar(Math.max(0, 1 - 5.5 * dt));
        }
        b.pos.x = Math.max(-limit, Math.min(limit, b.pos.x));
        b.pos.z = Math.max(-limit, Math.min(limit, b.pos.z));
        const qDelta = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(b.rotVel.x * dt, b.rotVel.y * dt, b.rotVel.z * dt)
        );
        b.currQuat.multiply(qDelta).normalize();
      }
    }
  }

  public canStandUp(pos: THREE.Vector3, radius: number, standHeight: number): boolean {
    const checkMinX = pos.x - radius * 0.85;
    const checkMaxX = pos.x + radius * 0.85;
    const checkMinZ = pos.z - radius * 0.85;
    const checkMaxZ = pos.z + radius * 0.85;
    const headTop = pos.y + standHeight;
    const headBase = pos.y + 0.9;

    for (let i = 0; i < this.statics.length; i++) {
      const s = this.statics[i];
      if (s.max.y <= headBase || s.min.y >= headTop) continue;
      if (checkMaxX > s.min.x && checkMinX < s.max.x && checkMaxZ > s.min.z && checkMinZ < s.max.z) {
        return false;
      }
    }
    return true;
  }

  public resolvePlayerCollisions(
    pos: THREE.Vector3,
    radius: number,
    height: number
  ): { groundedOnProp: number; hitCeiling: boolean } {
    let supportY = this.groundHeightAt(pos.x, pos.z);
    let hitCeiling = false;
    const limit = this.arenaHalf - radius - 0.6;
    pos.x = Math.max(-limit, Math.min(limit, pos.x));
    pos.z = Math.max(-limit, Math.min(limit, pos.z));

    const resolveStatic = () => {
      for (let i = 0; i < this.statics.length; i++) {
        const s = this.statics[i];
        const insideXZ =
          pos.x + radius * 0.92 > s.min.x &&
          pos.x - radius * 0.92 < s.max.x &&
          pos.z + radius * 0.92 > s.min.z &&
          pos.z - radius * 0.92 < s.max.z;

        // Smooth step-up onto low cover/platforms (<= 0.42m)
        if (pos.y >= s.max.y - 0.42 && pos.y <= s.max.y + 0.5 && insideXZ) {
          supportY = Math.max(supportY, s.max.y);
          continue;
        }

        // Ceiling / head-bonk collision when jumping underneath an overhang
        if (insideXZ && pos.y < s.min.y && pos.y + height > s.min.y && pos.y + height - s.min.y < 0.45) {
          pos.y = s.min.y - height;
          hitCeiling = true;
          continue;
        }

        if (pos.y + height <= s.min.y || pos.y >= s.max.y - 0.1) continue;

        const closestX = Math.max(s.min.x, Math.min(pos.x, s.max.x));
        const closestZ = Math.max(s.min.z, Math.min(pos.z, s.max.z));
        const dx = pos.x - closestX;
        const dz = pos.z - closestZ;
        const dSq = dx * dx + dz * dz;

        if (dSq < radius * radius) {
          if (dSq > 0.00001) {
            const d = Math.sqrt(dSq);
            const push = radius - d;
            pos.x += (dx / d) * push;
            pos.z += (dz / d) * push;
          } else {
            // Inside box: push along shallowest axis
            const px1 = Math.abs(pos.x - s.min.x);
            const px2 = Math.abs(s.max.x - pos.x);
            const pz1 = Math.abs(pos.z - s.min.z);
            const pz2 = Math.abs(s.max.z - pos.z);
            const m = Math.min(px1, px2, pz1, pz2);
            if (m === px1) pos.x = s.min.x - radius;
            else if (m === px2) pos.x = s.max.x + radius;
            else if (m === pz1) pos.z = s.min.z - radius;
            else pos.z = s.max.z + radius;
          }
        }
      }
    };

    resolveStatic();

    // Soft push against dynamic crates & barrels, then re-clamp against static walls
    let pushedByDynamic = false;
    for (let i = 0; i < this.dynamics.length; i++) {
      const b = this.dynamics[i];
      if (b.exploded) continue;
      if (pos.y > b.pos.y + b.half.y * 2) continue;
      const dx = pos.x - b.pos.x;
      const dz = pos.z - b.pos.z;
      const minD = radius + Math.max(b.half.x, b.half.z);
      const dSq = dx * dx + dz * dz;
      if (dSq > 0.0001 && dSq < minD * minD) {
        const d = Math.sqrt(dSq);
        const push = (minD - d) * 0.65;
        const nx = dx / d;
        const nz = dz / d;
        pos.x += nx * push;
        pos.z += nz * push;
        pushedByDynamic = true;
        this.applyImpulse(b, new THREE.Vector3(-nx * 16, 1.5, -nz * 16));
      }
    }

    if (pushedByDynamic) {
      resolveStatic();
      pos.x = Math.max(-limit, Math.min(limit, pos.x));
      pos.z = Math.max(-limit, Math.min(limit, pos.z));
    }

    return { groundedOnProp: supportY, hitCeiling };
  }

  public resolveEnemyCollisions(pos: THREE.Vector3, radius = 0.55): void {
    const limit = this.arenaHalf - radius - 0.8;
    pos.x = Math.max(-limit, Math.min(limit, pos.x));
    pos.z = Math.max(-limit, Math.min(limit, pos.z));
    for (let i = 0; i < this.statics.length; i++) {
      const s = this.statics[i];
      if (s.max.y < pos.y + 0.5 || s.min.y > pos.y + 1.9) continue;
      const cx = Math.max(s.min.x, Math.min(pos.x, s.max.x));
      const cz = Math.max(s.min.z, Math.min(pos.z, s.max.z));
      const dx = pos.x - cx;
      const dz = pos.z - cz;
      const dSq = dx * dx + dz * dz;
      if (dSq < radius * radius && dSq > 0.00001) {
        const d = Math.sqrt(dSq);
        const push = radius - d;
        pos.x += (dx / d) * push;
        pos.z += (dz / d) * push;
      }
    }
  }

  public raycastWorld(
    origin: THREE.Vector3,
    direction: THREE.Vector3,
    maxDist: number
  ): RayHit | null {
    this._ray.origin.copy(origin);
    this._ray.direction.copy(direction);
    let best: RayHit | null = null;
    let bestDist = maxDist;

    // Ray-march sloped terrain heightfield so hits on hills/ramps are accurate
    const marchStep = Math.max(0.65, maxDist / 56);
    let prevT = 0;
    let prevDiff = origin.y - this.groundHeightAt(origin.x, origin.z);
    for (let t = marchStep; t <= bestDist; t += marchStep) {
      const rx = origin.x + direction.x * t;
      const ry = origin.y + direction.y * t;
      const rz = origin.z + direction.z * t;
      const gy = this.groundHeightAt(rx, rz);
      const diff = ry - gy;
      if (diff <= 0) {
        // Refine intersection with binary search
        let lo = prevT;
        let hi = t;
        for (let k = 0; k < 5; k++) {
          const mid = (lo + hi) * 0.5;
          const mx = origin.x + direction.x * mid;
          const my = origin.y + direction.y * mid;
          const mz = origin.z + direction.z * mid;
          if (my - this.groundHeightAt(mx, mz) <= 0) hi = mid;
          else lo = mid;
        }
        const hitT = Math.max(0.01, hi);
        const hx = origin.x + direction.x * hitT;
        const hz = origin.z + direction.z * hitT;
        const hy = this.groundHeightAt(hx, hz);
        const eps = 0.45;
        const hL = this.groundHeightAt(hx - eps, hz);
        const hR = this.groundHeightAt(hx + eps, hz);
        const hD = this.groundHeightAt(hx, hz - eps);
        const hU = this.groundHeightAt(hx, hz + eps);
        const normal = new THREE.Vector3(hL - hR, 2 * eps, hD - hU).normalize();
        if (hitT < bestDist && prevDiff >= -0.05) {
          bestDist = hitT;
          best = {
            distance: hitT,
            point: new THREE.Vector3(hx, hy, hz),
            normal,
            materialKind: 'ground',
          };
        }
        break;
      }
      prevT = t;
      prevDiff = diff;
    }

    // Static boxes
    for (let i = 0; i < this.statics.length; i++) {
      const s = this.statics[i];
      this._box.min.copy(s.min);
      this._box.max.copy(s.max);
      const hit = this._ray.intersectBox(this._box, this._hitPt);
      if (hit) {
        const d = origin.distanceTo(hit);
        if (d < bestDist) {
          bestDist = d;
          const n = new THREE.Vector3(0, 1, 0);
          const eps = 0.03;
          if (Math.abs(hit.x - s.min.x) < eps) n.set(-1, 0, 0);
          else if (Math.abs(hit.x - s.max.x) < eps) n.set(1, 0, 0);
          else if (Math.abs(hit.z - s.min.z) < eps) n.set(0, 0, -1);
          else if (Math.abs(hit.z - s.max.z) < eps) n.set(0, 0, 1);
          else if (Math.abs(hit.y - s.min.y) < eps) n.set(0, -1, 0);
          best = {
            distance: d,
            point: hit.clone(),
            normal: n,
            colliderId: s.id,
            materialKind: s.materialKind,
          };
        }
      }
    }

    // Dynamic crates & barrels
    for (let i = 0; i < this.dynamics.length; i++) {
      const b = this.dynamics[i];
      if (b.exploded) continue;
      this._box.min.set(b.pos.x - b.half.x, b.pos.y, b.pos.z - b.half.z);
      this._box.max.set(b.pos.x + b.half.x, b.pos.y + b.half.y * 2, b.pos.z + b.half.z);
      const hit = this._ray.intersectBox(this._box, this._hitPt);
      if (hit) {
        const d = origin.distanceTo(hit);
        if (d < bestDist) {
          bestDist = d;
          best = {
            distance: d,
            point: hit.clone(),
            normal: direction.clone().negate(),
            colliderId: b.id,
            body: b,
            materialKind: b.isBarrel ? 'metal' : 'wood',
          };
        }
      }
    }

    return best;
  }

  public hasLineOfSight(from: THREE.Vector3, to: THREE.Vector3): boolean {
    const dir = new THREE.Vector3().subVectors(to, from);
    const dist = dir.length();
    if (dist < 0.2) return true;
    dir.divideScalar(dist);
    this._ray.origin.copy(from);
    this._ray.direction.copy(dir);

    for (let i = 0; i < this.statics.length; i++) {
      const s = this.statics[i];
      this._box.min.copy(s.min);
      this._box.max.copy(s.max);
      const hit = this._ray.intersectBox(this._box, this._hitPt);
      if (hit && from.distanceTo(hit) < dist - 0.35) {
        return false;
      }
    }
    return true;
  }

  public dispose(): void {
    if (this.world) {
      try {
        this.world.free();
      } catch {
        // ignore
      }
      this.world = null;
    }
    this.statics = [];
    this.dynamics = [];
  }
}
