import * as THREE from 'three';
import { MissionEnvironmentSpec } from '../types';

export const ENVIRONMENT_SPEC: MissionEnvironmentSpec = {
  id: 6,
  archetypeName: 'Frozen Arctic Military Base',
  description: 'Snow-drifted basin featuring a carved specular frozen lake, frosted pine groves, perimeter thermal beacons, and insulated barracks.',
  waterLevel: -0.22,
  groundHeightAt: (x, z, bounds) => {
    const dist = Math.max(Math.abs(x), Math.abs(z));
    // Carved icy frozen lake basin on the west flank
    const dLake = Math.hypot((x + 28) / 14, (z - 4) / 18);
    const lakeCarve = dLake < 1 ? -(1 - dLake * dLake) * 0.55 : 0;

    let h = lakeCarve + Math.sin(x * 0.06) * Math.cos(z * 0.055) * 0.28;
    if (dist > bounds - 5) {
      const t = Math.min(1, (dist - (bounds - 5)) / 36);
      h += t * t * (22 + Math.sin(x * 0.08) * 5.2 + Math.cos(z * 0.07) * 4.8);
    }
    return h;
  },
  buildLandmarks: ({ group, physics, tex, groundHeightAt, castShadows, trackGeo, trackMat }) => {
    // Specular Frozen Lake sheet
    const iceMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x8cb8d6,
        roughness: 0.14,
        metalness: 0.58,
        transparent: true,
        opacity: 0.88,
      })
    );
    const lake = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(15, 28)), iceMat);
    lake.rotation.x = -Math.PI / 2;
    lake.scale.set(0.92, 1.2, 1);
    lake.position.set(-28, -0.18, 4);
    lake.receiveShadow = true;
    group.add(lake);

    // Arctic Thermal Fuel Tanks & Insulated Pipe Run
    const tankMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex.steelPanel,
        color: 0xbec9d1,
        roughness: 0.42,
        metalness: 0.55,
      })
    );
    [[-10, -28], [-10, -21]].forEach(([tx, tz], i) => {
      const gy = groundHeightAt(tx, tz);
      const tank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 2.6, 6.2, 14)), tankMat);
      tank.rotation.z = Math.PI / 2;
      tank.position.set(tx, gy + 2.7, tz);
      tank.castShadow = castShadows;
      group.add(tank);
      physics.addStaticBox(`m6_tank_${i}`, tx, gy + 2.6, tz, 6.4, 5.2, 5.2, 0, 'metal', tank);
    });

    // Glowing Amber Blizzard Navigation Beacons guiding visibility in snowstorm
    const beaconMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffa64d }));
    const poleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2c343b, metalness: 0.6, roughness: 0.45 }));
    [[-12, 22], [12, 22], [-14, 0], [16, -2], [0, -20]].forEach(([bx, bz]) => {
      const gy = groundHeightAt(bx, bz);
      const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.14, 3.8, 6)), poleMat);
      pole.position.set(bx, gy + 1.9, bz);
      const lamp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 8, 8)), beaconMat);
      lamp.position.set(bx, gy + 3.9, bz);
      const pl = new THREE.PointLight(0xff9b42, 14, 18, 1.8);
      pl.position.set(bx, gy + 3.8, bz);
      group.add(pole, lamp, pl);
    });

    // Frosted Pine Trees framing interior snowbanks
    const trunkMat = trackMat(new THREE.MeshStandardMaterial({ map: tex.bark, color: 0x453b34, roughness: 0.96 }));
    const pineMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6c8c89, roughness: 0.88 }));
    const capMat = trackMat(new THREE.MeshStandardMaterial({ map: tex.snow, color: 0xe6f0f7, roughness: 0.72 }));
    [[26, 20], [32, 8], [34, -14], [-34, -22], [28, -28], [-26, 30]].forEach(([tx, tz], i) => {
      const gy = groundHeightAt(tx, tz);
      const tGrp = new THREE.Group();
      tGrp.position.set(tx, gy, tz);
      const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.4, 3.4, 6)), trunkMat);
      trunk.position.y = 1.7;
      const cone1 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.6, 4.6, 7)), pineMat);
      cone1.position.y = 4.6;
      const cone2 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.9, 3.6, 7)), capMat);
      cone2.position.y = 6.8;
      tGrp.add(trunk, cone1, cone2);
      group.add(tGrp);
      physics.addStaticBox(`m6_pine_${i}`, tx, gy + 3.0, tz, 1.1, 6.0, 1.1, 0, 'wood', trunk);
    });
  },
};
