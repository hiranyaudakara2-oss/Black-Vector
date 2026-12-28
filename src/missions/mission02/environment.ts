import * as THREE from 'three';
import { MissionEnvironmentSpec } from '../types';

export const ENVIRONMENT_SPEC: MissionEnvironmentSpec = {
  id: 2,
  archetypeName: 'Nocturnal Outdoor Logistics Warehouse Compound',
  description: 'Open-sky night docklands freight yard ringed by earthen coastal berms, giant overhead outdoor gantry crane bridge, raised loading curbs, and floodlit tarmac lanes.',
  fogDensityOverride: 0.0095,
  groundHeightAt: (x, z, bounds) => {
    const dist = Math.max(Math.abs(x), Math.abs(z));
    if (dist > bounds - 5) {
      const t = Math.min(1, (dist - (bounds - 5)) / 36);
      return t * t * (14 + Math.sin(x * 0.08) * 3.2 + Math.cos(z * 0.08) * 2.8);
    }
    return 0;
  },
  buildLandmarks: ({ group, physics, tex, castShadows, trackGeo, trackMat }) => {
    const steelMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex.steelPanel,
        color: 0x36414b,
        roughness: 0.46,
        metalness: 0.68,
      })
    );
    const hazardMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex.hazard,
        color: 0xd9a82b,
        roughness: 0.55,
        metalness: 0.35,
      })
    );
    const concreteMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex.concrete,
        color: 0x454a50,
        roughness: 0.85,
        metalness: 0.12,
      })
    );

    // Giant Yellow Outdoor Gantry Crane Bridge spanning the central container yard
    const craneZ = -8;
    const girder = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(58, 1.35, 1.8)), hazardMat);
    girder.position.set(0, 10.6, craneZ);
    girder.castShadow = castShadows;
    group.add(girder);
    [-28, 28].forEach((cx) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, 10.6, 1.2)), steelMat);
      leg.position.set(cx, 5.3, craneZ);
      leg.castShadow = castShadows;
      group.add(leg);
      physics.addStaticBox(`m2_gantry_leg_${cx}`, cx, 5.3, craneZ, 1.3, 10.6, 1.3, 0, 'metal', leg);
    });
    const trolley = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 1.1, 2.2)), steelMat);
    trolley.position.set(-4, 9.6, craneZ);
    group.add(trolley);

    // Raised outdoor truck loading platforms flanking the main warehouses
    [
      [-28.5, -12, 3.8, 18],
      [28.5, -10, 3.8, 16],
    ].forEach(([bx, bz, bw, bl], i) => {
      const bay = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bw, 0.52, bl)), concreteMat);
      bay.position.set(bx, 0.26, bz);
      bay.receiveShadow = true;
      group.add(bay);
      physics.addStaticBox(`m2_bay_${i}`, bx, 0.26, bz, bw, 0.52, bl, 0, 'concrete', bay);
    });

    // Tall outdoor yard floodlight poles illuminating cargo lanes
    const poleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2a3138, metalness: 0.7, roughness: 0.4 }));
    const lampMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffe4b3 }));
    const towerCoords: [number, number][] = [
      [-18, 22],
      [18, 12],
      [-20, -28],
      [22, -26],
    ];
    towerCoords.forEach(([lx, lz]) => {
      const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.26, 9.5, 6)), poleMat);
      pole.position.set(lx, 4.75, lz);
      const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.35, 0.6)), lampMat);
      head.position.set(lx, 9.6, lz);
      const pl = new THREE.PointLight(0xbad4f5, 22, 36, 1.5);
      pl.position.set(lx, 9.1, lz);
      group.add(pole, head, pl);
    });
  },
};
