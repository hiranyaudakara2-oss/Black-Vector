import * as THREE from 'three';
import { getMissionModuleById } from '../missions';
import { EnterableBuildingDef, GraphicsQuality, MissionDef, WeatherType } from '../systems/types';
import {
  createBarrelModel,
  createBuildingModel,
  createContainerModel,
  createCrateModel,
  createRadarDishModel,
  createVehicleModel,
  createWatchtowerModel,
} from './models';
import { PhysicsWorld, StaticBoxCollider } from './physics';
import { ProceduralTextureSet } from './textures';

export interface InteractiveDoor {
  id: string;
  pivot: THREE.Group;
  worldPos: THREE.Vector3;
  collider: StaticBoxCollider;
  open: boolean;
  angle: number;
  targetAngle: number;
  origMin: THREE.Vector3;
  origMax: THREE.Vector3;
}

export interface WalkableRamp {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  axis: 'x' | 'z';
  startVal: number;
  endVal: number;
  yStart: number;
  yEnd: number;
}

export interface BuiltEnvironment {
  group: THREE.Group;
  groundHeightAt: (x: number, z: number) => number;
  surfaceHeightAt: (x: number, z: number, currentY: number) => number;
  radarDishes: THREE.Group[];
  doors: InteractiveDoor[];
  ramps: WalkableRamp[];
  weatherPoints: THREE.Points | null;
  weatherType: WeatherType;
  weatherSpeed: number;
  weatherSpread: number;
  dispose: () => void;
}

export function buildMissionEnvironment(
  mission: MissionDef,
  scene: THREE.Scene,
  physics: PhysicsWorld,
  tex: ProceduralTextureSet,
  castShadows: boolean,
  quality: GraphicsQuality = 'HIGH'
): BuiltEnvironment {
  const group = new THREE.Group();
  const radarDishes: THREE.Group[] = [];
  const doors: InteractiveDoor[] = [];
  const ramps: WalkableRamp[] = [];
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  const missionModule = getMissionModuleById(mission.id);

  // Per-mission independent terrain heightfield (carved rivers, alpine slopes, dunes, frozen lake, terraced fortress)
  const groundHeightAt = (x: number, z: number): number => {
    if (missionModule?.environment?.groundHeightAt) {
      return missionModule.environment.groundHeightAt(x, z, mission.bounds);
    }
    if (mission.indoor || mission.biome === 'city' || mission.biome === 'port') return 0;
    const dist = Math.max(Math.abs(x), Math.abs(z));
    const ridgeStart = mission.bounds - 4;
    if (dist <= ridgeStart) {
      if (mission.biome === 'desert' || mission.biome === 'snow') {
        return Math.sin(x * 0.055) * Math.cos(z * 0.055) * 0.22;
      }
      return 0;
    }
    const t = Math.min(1, (dist - ridgeStart) / 36);
    const wave =
      Math.sin(x * 0.09 + mission.id) * 3.8 +
      Math.cos(z * 0.08 - mission.id) * 3.4 +
      Math.sin((x + z) * 0.04) * 5.2;
    return Math.max(0, t * t * (16 + wave));
  };

  // Supports climbing exterior staircases / ramps up to enterable building rooftops
  const surfaceHeightAt = (x: number, z: number, currentY: number): number => {
    let best = groundHeightAt(x, z);
    for (let i = 0; i < ramps.length; i++) {
      const r = ramps[i];
      if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
        const val = r.axis === 'z' ? z : x;
        const t = THREE.MathUtils.clamp((val - r.startVal) / (r.endVal - r.startVal), 0, 1);
        const ry = THREE.MathUtils.lerp(r.yStart, r.yEnd, t);
        if (currentY >= ry - 0.95 && ry > best) {
          best = ry;
        }
      }
    }
    return best;
  };

  // Reset physics with heightfield
  physics.reset(mission.bounds, groundHeightAt);

  // Sky gradient dome
  const skyGeo = trackGeo(new THREE.SphereGeometry(240, 24, 16));
  const skyMat = trackMat(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(mission.skyTop) },
        bottomColor: { value: new THREE.Color(mission.skyBottom) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          float t = clamp(h * 1.45 + 0.15, 0.0, 1.0);
          gl_FragColor = vec4(mix(bottomColor, topColor, pow(t, 0.72)), 1.0);
        }
      `,
    })
  );
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyDome);

  // Horizon-matched fog
  scene.background = new THREE.Color(mission.fogColor);
  scene.fog = new THREE.FogExp2(
    mission.fogColor,
    missionModule?.environment?.fogDensityOverride ??
      (mission.weather === 'snow'
        ? 0.0135
        : mission.weather === 'sand'
          ? 0.0125
          : mission.indoor
            ? 0.0155
            : 0.0076)
  );

  // Ground terrain mesh extending far beyond playable perimeter
  const groundSize = mission.bounds * 2 + 120;
  const segs = mission.indoor ? 4 : quality === 'LOW' ? 34 : quality === 'MEDIUM' ? 42 : 48;
  const groundGeo = trackGeo(new THREE.PlaneGeometry(groundSize, groundSize, segs, segs));
  groundGeo.rotateX(-Math.PI / 2);
  const posAttr = groundGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const gx = posAttr.getX(i);
    const gz = posAttr.getZ(i);
    posAttr.setY(i, groundHeightAt(gx, gz));
  }
  groundGeo.computeVertexNormals();
  groundGeo.computeBoundingSphere();

  const groundTex =
    mission.biome === 'jungle'
      ? tex.jungleGround
      : mission.biome === 'desert'
        ? tex.sand
        : mission.biome === 'snow'
          ? tex.snow
          : mission.biome === 'city' || mission.biome === 'port' || mission.biome === 'hq'
            ? tex.asphalt
            : tex.concrete;

  const groundMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: mission.biome === 'snow' ? 0.76 : mission.biome === 'city' ? 0.62 : 0.92,
      metalness: mission.biome === 'city' ? 0.14 : 0.04,
      color:
        mission.biome === 'fortress'
          ? 0x4b403c
          : mission.biome === 'underground'
            ? 0x3b4448
            : mission.biome === 'warehouse'
              ? 0x3a3e42
              : mission.biome === 'mountain'
                ? 0x6b6862
                : 0xffffff,
    })
  );
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  ground.frustumCulled = true;
  group.add(ground);

  // Roads, dirt tracks, docks, bridges
  if (mission.roads && mission.roads.length > 0) {
    mission.roads.forEach((rd) => {
      const [rx, ry, rz] = rd.pos;
      const gy = groundHeightAt(rx, rz) + ry + (rd.kind === 'bridge' ? 0.3 : 0.04);
      const isDirt = rd.kind === 'dirt';
      const isBridge = rd.kind === 'bridge';
      const mat = trackMat(
        new THREE.MeshStandardMaterial({
          map: isDirt ? tex.sand : tex.asphalt,
          color: isDirt ? 0x6b583d : isBridge ? 0x52575a : 0x34383b,
          roughness: isDirt ? 0.95 : 0.74,
          metalness: 0.08,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      );
      const roadMesh = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(rd.width, isBridge ? 0.45 : 0.06, rd.length)),
        mat
      );
      roadMesh.position.set(rx, gy, rz);
      roadMesh.rotation.y = rd.rotY ?? 0;
      roadMesh.receiveShadow = true;
      group.add(roadMesh);

      if (!isDirt) {
        const stripe = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(0.18, rd.length * 0.92)),
          trackMat(
            new THREE.MeshBasicMaterial({
              color: 0xd9c27e,
              polygonOffset: true,
              polygonOffsetFactor: -2,
            })
          )
        );
        stripe.rotation.x = -Math.PI / 2;
        stripe.rotation.z = -(rd.rotY ?? 0);
        stripe.position.set(rx, gy + (isBridge ? 0.25 : 0.05), rz);
        group.add(stripe);
      }

      if (isBridge) {
        const railMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x454a4e, metalness: 0.6, roughness: 0.45 }));
        [-rd.width * 0.48, rd.width * 0.48].forEach((sideX) => {
          const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 1.0, rd.length)), railMat);
          rail.position.set(rx + sideX, gy + 0.65, rz);
          rail.castShadow = true;
          group.add(rail);
        });
      }
    });
  }

  // Coastal water perimeter for Deep Strike
  if (mission.hasWater) {
    const waterGeo = trackGeo(new THREE.PlaneGeometry(340, 340));
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1a384a,
        roughness: 0.18,
        metalness: 0.72,
      })
    );
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.position.set(0, -1.2, -90);
    group.add(water);
  }

  // Lighting rig: warm directional key + cool hemisphere fill + subtle rim
  const keyLight = new THREE.DirectionalLight(mission.sunColor, mission.sunIntensity);
  keyLight.position.set(mission.sunPos[0], mission.sunPos[1], mission.sunPos[2]);
  if (castShadows) {
    keyLight.castShadow = true;
    const shadowSize = quality === 'MEDIUM' ? 1024 : quality === 'ULTRA' ? 2048 : 1536;
    keyLight.shadow.mapSize.set(shadowSize, shadowSize);
    const d = mission.bounds * 0.95;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 180;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.03;
  }
  const hemi = new THREE.HemisphereLight(
    mission.hemiSky,
    mission.hemiGround,
    mission.hemiIntensity
  );
  const rim = new THREE.DirectionalLight(
    mission.biome === 'fortress' ? 0xff7b42 : 0x7ea6c8,
    0.55
  );
  rim.position.set(-mission.sunPos[0], 24, -mission.sunPos[2]);
  group.add(keyLight, hemi, rim);

  // Indoor enclosure walls & overhead ceiling beams for Warehouse & Underground
  if (mission.indoor) {
    const b = mission.bounds;
    const h = 10.5;
    const wallMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: mission.biome === 'underground' ? tex.steelPanel : tex.concrete,
        color: mission.biome === 'underground' ? 0x3b484e : 0x32373d,
        roughness: 0.72,
        metalness: 0.3,
      })
    );
    const walls: [number, number, number, number, number, number][] = [
      [0, h * 0.5, -b, b * 2, h, 2],
      [0, h * 0.5, b, b * 2, h, 2],
      [-b, h * 0.5, 0, 2, h, b * 2],
      [b, h * 0.5, 0, 2, h, b * 2],
    ];
    walls.forEach(([wx, wy, wz, sx, sy, sz], i) => {
      const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sx, sy, sz)), wallMat);
      m.position.set(wx, wy, wz);
      m.receiveShadow = true;
      group.add(m);
      physics.addStaticBox(`indoor_wall_${i}`, wx, wy, wz, sx, sy, sz, 0, 'concrete', m);
    });
    const roofMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1a1e22,
        roughness: 0.65,
        metalness: 0.55,
      })
    );
    const roof = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(b * 2, b * 2)), roofMat);
    roof.rotation.x = Math.PI / 2;
    roof.position.y = h;
    group.add(roof);
  } else {
    // Natural outer boundary: rocky outcrops / instanced trees scaled by quality preset
    const envDensity = quality === 'LOW' ? 0.42 : quality === 'MEDIUM' ? 0.72 : 1.0;
    const baseTreeCount =
      mission.biome === 'jungle'
        ? 110
        : mission.biome === 'snow' || mission.biome === 'mountain'
          ? 70
          : 44;
    const treeCount = Math.max(16, Math.round(baseTreeCount * envDensity));
    const rockCount = Math.max(20, Math.round(64 * envDensity));

    const rockGeo = trackGeo(new THREE.DodecahedronGeometry(2.8, 0));
    const rockMat = trackMat(
      new THREE.MeshStandardMaterial({
        color:
          mission.biome === 'desert'
            ? 0x9c7b52
            : mission.biome === 'snow'
              ? 0x6f7f8c
              : mission.biome === 'fortress'
                ? 0x3b2f2e
                : 0x4b504a,
        roughness: 0.94,
        metalness: 0.04,
      })
    );
    const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    for (let i = 0; i < rockCount; i++) {
      const ang = (i / rockCount) * Math.PI * 2;
      const dist = mission.bounds + 3.5 + (i % 5) * 3.2;
      const rx = Math.cos(ang) * dist;
      const rz = Math.sin(ang) * dist;
      const ry = groundHeightAt(rx, rz);
      dummy.position.set(rx, ry + 1.2, rz);
      dummy.scale.set(1.3 + (i % 3) * 0.6, 0.9 + (i % 4) * 0.5, 1.3 + ((i + 1) % 3) * 0.5);
      dummy.rotation.set((i % 7) * 0.2, ang, 0);
      dummy.updateMatrix();
      rockInst.setMatrixAt(i, dummy.matrix);
      tint.setHSL(0.08, 0.06, 0.8 + (i % 5) * 0.05);
      rockInst.setColorAt(i, tint);
    }
    rockInst.computeBoundingSphere();
    group.add(rockInst);

    if (mission.biome === 'jungle' || mission.biome === 'snow' || mission.biome === 'mountain') {
      const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.45, 5.2, 6));
      const trunkMat = trackMat(
        new THREE.MeshStandardMaterial({ map: tex.bark, roughness: 0.94, metalness: 0.02 })
      );
      const canopyGeo = trackGeo(
        mission.biome === 'jungle'
          ? new THREE.DodecahedronGeometry(2.6, 0)
          : new THREE.ConeGeometry(2.3, 6.2, 7)
      );
      const canopyMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: tex.foliage,
          color: mission.biome === 'snow' ? 0x6e8c83 : 0x567844,
          roughness: 0.88,
          metalness: 0.02,
        })
      );
      const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
      const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount);
      for (let i = 0; i < treeCount; i++) {
        const ang = (i / treeCount) * Math.PI * 2 + (i % 3) * 0.08;
        const dist = mission.bounds + 2 + ((i * 17) % 30);
        const tx = Math.cos(ang) * dist;
        const tz = Math.sin(ang) * dist;
        const ty = groundHeightAt(tx, tz);
        const sc = 0.85 + ((i * 37) % 35) / 100;
        dummy.position.set(tx, ty + 2.4 * sc, tz);
        dummy.rotation.set(0, ang, 0);
        dummy.scale.setScalar(sc);
        dummy.updateMatrix();
        trunks.setMatrixAt(i, dummy.matrix);

        dummy.position.set(tx, ty + (mission.biome === 'jungle' ? 5.6 : 6.2) * sc, tz);
        dummy.scale.set(sc * 1.15, sc * 1.05, sc * 1.15);
        dummy.updateMatrix();
        canopies.setMatrixAt(i, dummy.matrix);

        tint.setHSL(0.28 + (i % 5) * 0.015, 0.22, 0.72 + (i % 4) * 0.08);
        canopies.setColorAt(i, tint);
      }
      trunks.computeBoundingSphere();
      canopies.computeBoundingSphere();
      trunks.frustumCulled = true;
      canopies.frustumCulled = true;
      group.add(trunks, canopies);
    }

    // Playable outer-midfield instanced vegetation & rock scatter (guarantees clear LZs, roads, buildings & objectives)
    if (mission.id > 0) {
      const isClearForScatter = (x: number, z: number, minEdgePad: number): boolean => {
        if (Math.abs(x) > mission.bounds - minEdgePad || Math.abs(z) > mission.bounds - minEdgePad) {
          return false;
        }
        const gy = groundHeightAt(x, z);
        if (gy < -0.22 || gy > 5.0) return false;
        if (mission.hasWater && z < -32) return false;

        // Clear Insertion LZ around playerSpawn
        if (Math.hypot(x - mission.playerSpawn[0], z - mission.playerSpawn[2]) < 13) return false;

        // Clear Extraction LZs & Objectives
        for (let oi = 0; oi < mission.objectives.length; oi++) {
          const o = mission.objectives[oi];
          const minR = o.type === 'extract' ? 13 : 7.5;
          if (Math.hypot(x - o.pos[0], z - o.pos[2]) < minR) return false;
        }

        // Clear road corridors
        if (mission.roads) {
          for (let ri = 0; ri < mission.roads.length; ri++) {
            const rd = mission.roads[ri];
            const rot = -(rd.rotY ?? 0);
            const dx = x - rd.pos[0];
            const dz = z - rd.pos[2];
            const lx = dx * Math.cos(rot) - dz * Math.sin(rot);
            const lz = dx * Math.sin(rot) + dz * Math.cos(rot);
            if (Math.abs(lx) < rd.width * 0.5 + 3.2 && Math.abs(lz) < rd.length * 0.5 + 3.2) {
              return false;
            }
          }
        }

        // Clear buildings, helipads, towers, vehicles, cranes & containers
        for (let pi = 0; pi < mission.props.length; pi++) {
          const p = mission.props[pi];
          const [pw, , pd] =
            p.size ??
            (p.type === 'helipad'
              ? [12, 0.2, 12]
              : p.type === 'container'
                ? [3, 3, 7]
                : p.type === 'vehicle'
                  ? [3, 3, 5.5]
                  : [8, 4, 8]);
          const clearR =
            p.type === 'helipad' ? Math.max(pw, pd) * 0.5 + 6.5 : Math.hypot(pw * 0.5, pd * 0.5) + 3.4;
          if (Math.hypot(x - p.pos[0], z - p.pos[2]) < clearR) return false;
        }
        return true;
      };

      const canScatterTrees =
        mission.biome === 'jungle' ||
        mission.biome === 'mountain' ||
        mission.biome === 'snow' ||
        mission.biome === 'underground' ||
        mission.biome === 'desert' ||
        mission.biome === 'hq';
      const targetInteriorTrees = canScatterTrees
        ? Math.round(
            (mission.biome === 'jungle'
              ? 24
              : mission.biome === 'mountain' || mission.biome === 'snow'
                ? 18
                : mission.biome === 'underground'
                  ? 14
                  : 10) * envDensity
          )
        : 0;

      if (targetInteriorTrees > 0) {
        const treeSpots: [number, number, number][] = [];
        for (let k = 0; k < targetInteriorTrees * 6 && treeSpots.length < targetInteriorTrees; k++) {
          // Deterministic golden-angle ring scatter biased outside central combat plaza
          const frac = (k + 0.5) / (targetInteriorTrees * 6);
          const ang = k * 2.39996 + mission.id * 1.17;
          const r = 22 + frac * (mission.bounds - 26);
          const tx = Math.cos(ang) * r;
          const tz = Math.sin(ang) * r;
          if (!isClearForScatter(tx, tz, 4.5)) continue;
          if (treeSpots.some(([ex, ez]) => Math.hypot(tx - ex, tz - ez) < 7.2)) continue;
          const sc = 0.85 + ((k * 19 + mission.id * 7) % 35) / 100;
          treeSpots.push([tx, tz, sc]);
        }

        if (treeSpots.length > 0) {
          const iTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.38, 4.8, 6));
          const iTrunkMat = trackMat(
            new THREE.MeshStandardMaterial({
              map: tex.bark,
              color: mission.biome === 'desert' ? 0x6e5942 : 0x4f3e2e,
              roughness: 0.94,
            })
          );
          const iCanopyGeo = trackGeo(
            mission.biome === 'jungle' || mission.biome === 'desert'
              ? new THREE.DodecahedronGeometry(2.2, 0)
              : new THREE.ConeGeometry(2.1, 5.4, 7)
          );
          const iCanopyMat = trackMat(
            new THREE.MeshStandardMaterial({
              map: tex.foliage,
              color:
                mission.biome === 'snow'
                  ? 0x779690
                  : mission.biome === 'desert'
                    ? 0x5c6e3b
                    : 0x466939,
              roughness: 0.88,
            })
          );
          const iTrunks = new THREE.InstancedMesh(iTrunkGeo, iTrunkMat, treeSpots.length);
          const iCanopies = new THREE.InstancedMesh(iCanopyGeo, iCanopyMat, treeSpots.length);
          treeSpots.forEach(([tx, tz, sc], idx) => {
            const ty = groundHeightAt(tx, tz);
            dummy.position.set(tx, ty + 2.3 * sc, tz);
            dummy.rotation.set(0, idx * 1.1, 0);
            dummy.scale.setScalar(sc);
            dummy.updateMatrix();
            iTrunks.setMatrixAt(idx, dummy.matrix);

            dummy.position.set(
              tx,
              ty + (mission.biome === 'jungle' || mission.biome === 'desert' ? 5.0 : 5.5) * sc,
              tz
            );
            dummy.scale.set(sc * 1.1, sc, sc * 1.1);
            dummy.updateMatrix();
            iCanopies.setMatrixAt(idx, dummy.matrix);
            physics.addStaticBox(`env_tree_${idx}`, tx, ty + 2.4 * sc, tz, 0.78 * sc, 4.8 * sc, 0.78 * sc, 0, 'wood');
          });
          iTrunks.computeBoundingSphere();
          iCanopies.computeBoundingSphere();
          iTrunks.frustumCulled = true;
          iCanopies.frustumCulled = true;
          group.add(iTrunks, iCanopies);
        }
      }

      // Field cover boulders & shrubs outside road/LZ zones
      const targetFieldRocks = Math.max(6, Math.round(14 * envDensity));
      const fieldRocks: [number, number, number][] = [];
      for (let k = 0; k < targetFieldRocks * 5 && fieldRocks.length < targetFieldRocks; k++) {
        const ang = k * 2.39996 + mission.id * 2.13 + 0.7;
        const r = 18 + ((k * 29) % Math.max(12, Math.floor(mission.bounds - 24)));
        const rx = Math.cos(ang) * r;
        const rz = Math.sin(ang) * r;
        if (!isClearForScatter(rx, rz, 4.0)) continue;
        if (fieldRocks.some(([ex, ez]) => Math.hypot(rx - ex, rz - ez) < 6.5)) continue;
        const sc = 0.65 + ((k * 13) % 45) / 100;
        fieldRocks.push([rx, rz, sc]);
      }
      if (fieldRocks.length > 0) {
        const fRockGeo = trackGeo(new THREE.DodecahedronGeometry(1.15, 0));
        const fRockInst = new THREE.InstancedMesh(fRockGeo, rockMat, fieldRocks.length);
        fieldRocks.forEach(([rx, rz, sc], idx) => {
          const ry = groundHeightAt(rx, rz);
          dummy.position.set(rx, ry + 0.55 * sc, rz);
          dummy.rotation.set(idx * 0.4, idx * 1.3, 0);
          dummy.scale.set(1.25 * sc, 0.8 * sc, 1.05 * sc);
          dummy.updateMatrix();
          fRockInst.setMatrixAt(idx, dummy.matrix);
          physics.addStaticBox(`env_rock_${idx}`, rx, ry + 0.55 * sc, rz, 1.9 * sc, 1.35 * sc, 1.65 * sc, 0, 'concrete');
        });
        fRockInst.computeBoundingSphere();
        fRockInst.frustumCulled = true;
        group.add(fRockInst);
      }
    }

    // Perimeter low security fence markers inside cliff ring
    const b = mission.bounds;
    const fenceMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b4042,
        roughness: 0.6,
        metalness: 0.55,
      })
    );
    const railH = 1.6;
    const rails: [number, number, number, number, number, number][] = [
      [0, railH * 0.5, -b, b * 2, railH, 0.4],
      [0, railH * 0.5, b, b * 2, railH, 0.4],
      [-b, railH * 0.5, 0, 0.4, railH, b * 2],
      [b, railH * 0.5, 0, 0.4, railH, b * 2],
    ];
    for (let i = 0; i < 4; i++) {
      const [rx, ry, rz, sx, sy, sz] = rails[i];
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sx, sy, sz)), fenceMat);
      rail.position.set(rx, ry, rz);
      rail.visible =
        mission.biome === 'port' ||
        mission.biome === 'hq' ||
        mission.biome === 'fortress' ||
        mission.biome === 'warehouse';
      group.add(rail);
    }
  }

  // Enterable buildings are strictly reserved for Training/Firing Range; all campaign buildings are exterior-only
  if (mission.enterableBuildings && mission.enterableBuildings.length > 0) {
    mission.enterableBuildings.forEach((b, idx) => {
      if (mission.id <= 0) {
        buildEnterableBuilding(b, groundHeightAt, group, physics, tex, doors, ramps, trackGeo, trackMat);
      } else {
        const [bx, py, bz] = b.pos;
        const [bw, bh, bd] = b.size;
        const gy = groundHeightAt(bx, bz) + py;
        const rotY = b.rotY ?? 0;
        const variant =
          b.kind === 'warehouse_bay'
            ? 'warehouse'
            : b.kind === 'garage'
              ? 'garage'
              : b.kind === 'checkpoint' || b.kind === 'guardpost'
                ? 'checkpoint'
                : b.kind === 'hq_hall'
                  ? 'command'
                  : b.kind === 'house'
                    ? 'house'
                    : 'barracks';
        const m = createBuildingModel(bw, bh, bd, b.color, tex, variant);
        m.position.set(bx, gy, bz);
        m.rotation.y = rotY;
        group.add(m);
        physics.addStaticBox(`ext_bldg_${idx}`, bx, gy + bh * 0.5, bz, bw, bh, bd, rotY, 'concrete', m);
      }
    });
  }

  // Bespoke per-mission 3D architectural landmarks, rivers, frozen lakes, cargo ships, server bays & citadel spires
  if (missionModule?.environment?.buildLandmarks) {
    missionModule.environment.buildLandmarks({
      mission,
      group,
      physics,
      tex,
      groundHeightAt,
      castShadows,
      trackGeo,
      trackMat,
    });
  }

  // Place static mission props & register physics colliders
  mission.props.forEach((p, idx) => {
    const [px, py, pz] = p.pos;
    const gy = groundHeightAt(px, pz) + py;
    const rotY = p.rotY ?? 0;

    if (p.type === 'building' || p.type === 'bunker') {
      const [w, h, d] = p.size ?? [10, 4.5, 8];
      const variant = p.variant ?? (p.type === 'bunker' ? 'bunker' : 'generic');
      const m = createBuildingModel(w, h, d, p.color ?? '#585e5a', tex, variant);
      m.position.set(px, gy, pz);
      m.rotation.y = rotY;
      group.add(m);
      physics.addStaticBox(`prop_${idx}`, px, gy + h * 0.5, pz, w, h, d, rotY, 'concrete', m);
    } else if (p.type === 'tower') {
      const [w, h] = p.size ?? [3.2, 7.2];
      const m = createWatchtowerModel(w, h, tex);
      m.position.set(px, gy, pz);
      m.rotation.y = rotY;
      group.add(m);
      physics.addStaticBox(`prop_${idx}`, px, gy + h * 0.5, pz, w, h, w, rotY, 'metal', m);
    } else if (p.type === 'container') {
      const m = createContainerModel(p.color ?? '#4a5d66', tex);
      m.position.set(px, gy, pz);
      m.rotation.y = rotY;
      group.add(m);
      physics.addStaticBox(`prop_${idx}`, px, gy + 1.32, pz, 2.6, 2.65, 6.4, rotY, 'metal', m);
    } else if (p.type === 'vehicle') {
      const m = createVehicleModel(
        tex,
        mission.biome === 'desert' ? 0x8f7a54 : mission.biome === 'snow' ? 0x8c9aa4 : 0x3b4437
      );
      m.position.set(px, gy, pz);
      m.rotation.y = rotY;
      group.add(m);
      physics.addStaticBox(`prop_${idx}`, px, gy + 1.15, pz, 2.5, 2.3, 4.9, rotY, 'metal', m);
    } else if (p.type === 'radar') {
      const [, h] = p.size ?? [4, 7];
      const r = createRadarDishModel(h, tex);
      r.group.position.set(px, gy, pz);
      group.add(r.group);
      radarDishes.push(r.dish);
      physics.addStaticBox(`prop_${idx}`, px, gy + h * 0.4, pz, 3.0, h * 0.8, 3.0, 0, 'metal', r.group);
    } else if (p.type === 'helipad') {
      const [w, , d] = p.size ?? [11, 0.2, 11];
      const pad = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w, 0.16, d)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x2c3032,
            map: tex.concrete,
            roughness: 0.82,
            metalness: 0.1,
            polygonOffset: true,
            polygonOffsetFactor: -1,
          })
        )
      );
      pad.position.set(px, gy + 0.08, pz);
      pad.receiveShadow = true;
      const ring = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(w * 0.34, w * 0.39, 28)),
        trackMat(new THREE.MeshBasicMaterial({ color: 0x8dc46a, side: THREE.DoubleSide }))
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(px, gy + 0.19, pz);
      group.add(pad, ring);
    } else if (p.type === 'crate') {
      const m = createCrateModel(tex);
      m.position.set(px, gy, pz);
      m.rotation.y = rotY;
      group.add(m);
      physics.addDynamicBody(`crate_${idx}`, m, new THREE.Vector3(px, gy, pz), new THREE.Vector3(0.59, 0.59, 0.59), {
        mass: 22,
        breakable: Boolean(p.breakable),
        hp: p.hp ?? 45,
      });
    } else if (p.type === 'barrel') {
      const m = createBarrelModel(tex);
      m.position.set(px, gy, pz);
      group.add(m);
      physics.addDynamicBody(`barrel_${idx}`, m, new THREE.Vector3(px, gy, pz), new THREE.Vector3(0.42, 0.625, 0.42), {
        mass: 16,
        isBarrel: true,
        hp: 38,
      });
    } else if (p.type === 'sandbag' || p.type === 'barrier' || p.type === 'wall' || p.type === 'pillar' || p.type === 'rack' || p.type === 'generator') {
      const [sx, sy, sz] = p.size ?? [4, 1.3, 1.1];
      const mat = trackMat(
        new THREE.MeshStandardMaterial({
          map:
            p.type === 'sandbag'
              ? tex.sand
              : p.type === 'generator'
                ? tex.hazard
                : p.type === 'rack'
                  ? tex.steelPanel
                  : tex.concrete,
          color:
            p.type === 'sandbag'
              ? 0x8c7b5d
              : p.type === 'barrier'
                ? 0x626764
                : p.type === 'rack'
                  ? 0x3b4852
                  : p.type === 'generator'
                    ? 0xc4a235
                    : 0x4b5054,
          roughness: p.type === 'rack' || p.type === 'generator' ? 0.48 : 0.88,
          metalness: p.type === 'rack' || p.type === 'generator' ? 0.55 : 0.1,
        })
      );
      const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sx, sy, sz)), mat);
      m.position.set(px, gy + sy * 0.5, pz);
      m.rotation.y = rotY;
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
      physics.addStaticBox(`prop_${idx}`, px, gy + sy * 0.5, pz, sx, sy, sz, rotY, p.type === 'rack' ? 'metal' : 'concrete', m);
    } else if (p.type === 'crane') {
      const cg = new THREE.Group();
      const steel = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xb8762a, roughness: 0.5, metalness: 0.55 })
      );
      const mast = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 15, 1.4)), steel);
      mast.position.y = 7.5;
      mast.castShadow = true;
      const boom = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14, 1.1, 1.2)), steel);
      boom.position.set(4.5, 14.5, 0);
      cg.add(mast, boom);
      cg.position.set(px, gy, pz);
      group.add(cg);
      physics.addStaticBox(`prop_${idx}`, px, gy + 7.5, pz, 1.8, 15, 1.8, 0, 'metal', cg);
    } else if (p.type === 'lamp') {
      const lg = new THREE.Group();
      const pole = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.1, 0.14, 5.5, 6)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x26292b, metalness: 0.7, roughness: 0.4 }))
      );
      pole.position.y = 2.75;
      const bulb = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.8, 0.2, 0.4)),
        trackMat(new THREE.MeshBasicMaterial({ color: 0xffe4ad }))
      );
      bulb.position.y = 5.5;
      lg.add(pole, bulb);
      lg.position.set(px, gy, pz);
      const pl = new THREE.PointLight(0xffd79a, 16, 22, 1.6);
      pl.position.set(px, gy + 5.1, pz);
      group.add(lg, pl);
    }
  });

  // Dynamic atmospheric weather particle system
  let weatherPoints: THREE.Points | null = null;
  let weatherSpeed = 0;
  let weatherSpread = 55;
  if (mission.weather !== 'none') {
    const weatherMult = quality === 'LOW' ? 0.35 : quality === 'MEDIUM' ? 0.68 : 1.0;
    const baseCount =
      mission.weather === 'rain'
        ? 950
        : mission.weather === 'snow'
          ? 700
          : mission.weather === 'sand'
            ? 500
            : mission.weather === 'embers'
              ? 380
              : 240;
    const count = Math.max(70, Math.round(baseCount * weatherMult));
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * weatherSpread * 2;
      positions[i * 3 + 1] = Math.random() * 24;
      positions[i * 3 + 2] = (Math.random() - 0.5) * weatherSpread * 2;
    }
    const wGeo = trackGeo(new THREE.BufferGeometry());
    wGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const wColor =
      mission.weather === 'rain'
        ? 0xaec8e0
        : mission.weather === 'snow'
          ? 0xf0f6fc
          : mission.weather === 'sand'
            ? 0xd9b885
            : mission.weather === 'embers'
              ? 0xff7b36
              : 0xd0d9cf;
    weatherSpeed =
      mission.weather === 'rain'
        ? 26
        : mission.weather === 'snow'
          ? 3.8
          : mission.weather === 'sand'
            ? 1.5
            : mission.weather === 'embers'
              ? -2.2
              : 0.6;
    const wMat = trackMat(
      new THREE.PointsMaterial({
        color: wColor,
        size:
          mission.weather === 'rain'
            ? 0.16
            : mission.weather === 'embers'
              ? 0.24
              : 0.3,
        transparent: true,
        opacity: mission.weather === 'mist' ? 0.28 : 0.68,
        depthWrite: false,
      })
    );
    weatherPoints = new THREE.Points(wGeo, wMat);
    group.add(weatherPoints);
  }

  scene.add(group);

  return {
    group,
    groundHeightAt,
    surfaceHeightAt,
    radarDishes,
    doors,
    ramps,
    weatherPoints,
    weatherType: mission.weather,
    weatherSpeed,
    weatherSpread,
    dispose: () => {
      const geos = new Set<THREE.BufferGeometry>(disposableGeos);
      const mats = new Set<THREE.Material>(disposableMats);
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh || obj instanceof THREE.Points) {
          geos.add(obj.geometry);
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => mats.add(m));
          } else if (obj.material) {
            mats.add(obj.material);
          }
        }
      });
      scene.remove(group);
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

function buildEnterableBuilding(
  b: EnterableBuildingDef,
  groundHeightAt: (x: number, z: number) => number,
  group: THREE.Group,
  physics: PhysicsWorld,
  tex: ProceduralTextureSet,
  doors: InteractiveDoor[],
  ramps: WalkableRamp[],
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): void {
  const [px, py, pz] = b.pos;
  const [w, h, d] = b.size;
  const gy = groundHeightAt(px, pz) + py;
  const t = 0.42; // wall thickness
  const doorW = 2.4;
  const doorH = 2.55;

  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: b.color,
      map: tex.concrete,
      bumpMap: tex.concreteBump,
      bumpScale: 0.06,
      roughness: 0.86,
      metalness: 0.08,
    })
  );
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b3f3c,
      map: tex.concrete,
      roughness: 0.85,
      metalness: 0.05,
    })
  );
  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x24282b,
      roughness: 0.55,
      metalness: 0.45,
    })
  );
  const doorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x455246,
      map: tex.steelPanel,
      roughness: 0.42,
      metalness: 0.58,
    })
  );

  // Floor slab
  const floor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.16, d)), floorMat);
  floor.position.set(px, gy + 0.04, pz);
  floor.receiveShadow = true;
  group.add(floor);

  // Roof slab (walkable!)
  const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.3, 0.32, d + 0.3)), trimMat);
  roof.position.set(px, gy + h, pz);
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);
  physics.addStaticBox(`${b.id}_roof`, px, gy + h, pz, w + 0.2, 0.32, d + 0.2, 0, 'concrete', roof);

  // Low rooftop parapet rail
  const pH = 0.65;
  const pWall = [
    [px, gy + h + pH * 0.5, pz - d * 0.5, w, pH, 0.25],
    [px, gy + h + pH * 0.5, pz + d * 0.5, w, pH, 0.25],
    [px - w * 0.5, gy + h + pH * 0.5, pz, 0.25, pH, d],
  ];
  pWall.forEach(([x, y, z, sx, sy, sz]) => {
    const pm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sx, sy, sz)), trimMat);
    pm.position.set(x, y, z);
    group.add(pm);
  });

  // Helper to place a solid wall segment with collider
  const addWall = (id: string, cx: number, cy: number, cz: number, sx: number, sy: number, sz: number) => {
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sx, sy, sz)), wallMat);
    m.position.set(cx, cy, cz);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    physics.addStaticBox(id, cx, cy, cz, sx, sy, sz, 0, 'concrete', m);
  };

  // Build 4 perimeter walls with a real walk-through doorway on `b.doorSide`
  const addDoorWall = (
    cx: number,
    cz: number,
    span: number,
    horizontal: boolean,
    sideName: string
  ) => {
    const segLen = Math.max(0.5, (span - doorW) * 0.5);
    const lintelH = Math.max(0.4, h - doorH);
    if (horizontal) {
      addWall(`${b.id}_${sideName}_l`, cx - (doorW * 0.5 + segLen * 0.5), gy + h * 0.5, cz, segLen, h, t);
      addWall(`${b.id}_${sideName}_r`, cx + (doorW * 0.5 + segLen * 0.5), gy + h * 0.5, cz, segLen, h, t);
      addWall(`${b.id}_${sideName}_t`, cx, gy + doorH + lintelH * 0.5, cz, doorW, lintelH, t);
    } else {
      addWall(`${b.id}_${sideName}_l`, cx, gy + h * 0.5, cz - (doorW * 0.5 + segLen * 0.5), t, h, segLen);
      addWall(`${b.id}_${sideName}_r`, cx, gy + h * 0.5, cz + (doorW * 0.5 + segLen * 0.5), t, h, segLen);
      addWall(`${b.id}_${sideName}_t`, cx, gy + doorH + lintelH * 0.5, cz, t, lintelH, doorW);
    }

    // Hinged interactive door panel!
    if (b.hasDoor !== false) {
      const pivot = new THREE.Group();
      const hingeX = horizontal ? cx - doorW * 0.5 : cx;
      const hingeZ = horizontal ? cz : cz - doorW * 0.5;
      pivot.position.set(hingeX, gy, hingeZ);
      const panel = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(horizontal ? doorW : 0.14, doorH, horizontal ? 0.14 : doorW)),
        doorMat
      );
      panel.position.set(
        horizontal ? doorW * 0.5 : 0,
        doorH * 0.5,
        horizontal ? 0 : doorW * 0.5
      );
      panel.castShadow = true;
      const handle = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.18, 0.12, 0.24)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xe2a442, metalness: 0.7, roughness: 0.28 }))
      );
      handle.position.set(
        horizontal ? doorW - 0.35 : 0,
        1.05,
        horizontal ? 0 : doorW - 0.35
      );
      pivot.add(panel, handle);
      group.add(pivot);

      const collider = physics.addStaticBox(
        `${b.id}_door`,
        cx,
        gy + doorH * 0.5,
        cz,
        horizontal ? doorW : 0.24,
        doorH,
        horizontal ? 0.24 : doorW,
        0,
        'metal',
        pivot
      );
      doors.push({
        id: `${b.id}_door`,
        pivot,
        worldPos: new THREE.Vector3(cx, gy + 1.2, cz),
        collider,
        open: false,
        angle: 0,
        targetAngle: 0,
        origMin: collider.min.clone(),
        origMax: collider.max.clone(),
      });
    }
  };

  if (b.doorSide === 'south') addDoorWall(px, pz + d * 0.5, w, true, 's');
  else addWall(`${b.id}_s`, px, gy + h * 0.5, pz + d * 0.5, w, h, t);

  if (b.doorSide === 'north') addDoorWall(px, pz - d * 0.5, w, true, 'n');
  else addWall(`${b.id}_n`, px, gy + h * 0.5, pz - d * 0.5, w, h, t);

  if (b.doorSide === 'east') addDoorWall(px + w * 0.5, pz, d, false, 'e');
  else addWall(`${b.id}_e`, px + w * 0.5, gy + h * 0.5, pz, t, h, d);

  if (b.doorSide === 'west') addDoorWall(px - w * 0.5, pz, d, false, 'w');
  else addWall(`${b.id}_w`, px - w * 0.5, gy + h * 0.5, pz, t, h, d);

  // Subtle interior tactical ceiling light & table/desk prop so entering feels real
  const intLight = new THREE.PointLight(0xffdfb0, 10, Math.max(w, d) * 1.4, 1.8);
  intLight.position.set(px, gy + h - 0.65, pz);
  group.add(intLight);

  // Interior desk/command table
  const desk = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.9, 0.82, 0.9)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x3b352f, map: tex.woodCrate, roughness: 0.86 }))
  );
  desk.position.set(px - w * 0.22, gy + 0.41, pz - d * 0.22);
  desk.castShadow = true;
  group.add(desk);

  // Optional interior room divider wall with pass-through doorway
  if (b.hasInteriorDivider && w >= 8) {
    const divH = h - 0.2;
    const partLen = d * 0.48;
    addWall(`${b.id}_div`, px + 0.6, gy + divH * 0.5, pz - d * 0.24, 0.3, divH, partLen);
  }

  // Optional exterior staircase leading smoothly up to rooftop!
  if (b.hasStairs) {
    const stairW = 2.0;
    const stairLen = d * 1.05;
    const sx = px + w * 0.5 + stairW * 0.5 + 0.12;
    const zStart = pz + stairLen * 0.5;
    const zEnd = pz - stairLen * 0.5;
    const steps = 12;
    for (let i = 0; i < steps; i++) {
      const f = (i + 1) / steps;
      const stepH = h * f;
      const sz = THREE.MathUtils.lerp(zStart, zEnd, i / steps);
      const step = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(stairW, 0.24, stairLen / steps + 0.08)),
        trimMat
      );
      step.position.set(sx, gy + stepH - 0.12, sz);
      step.castShadow = true;
      step.receiveShadow = true;
      group.add(step);
    }
    ramps.push({
      minX: sx - stairW * 0.6,
      maxX: sx + stairW * 0.6,
      minZ: zEnd - 0.6,
      maxZ: zStart + 0.6,
      axis: 'z',
      startVal: zStart,
      endVal: zEnd,
      yStart: gy,
      yEnd: gy + h + 0.16,
    });
  }
}
