import * as THREE from 'three';
import { MissionEnvironmentSpec } from '../types';

export const ENVIRONMENT_SPEC: MissionEnvironmentSpec = {
  id: 9,
  archetypeName: 'Fortified Military Headquarters',
  description: 'Grand tiered enemy HQ compound featuring a checkpoint gatehouse arch, imposing colonnaded command hall, dual flanking barracks wings, and perimeter barricades.',
  groundHeightAt: (_x, z, bounds) => {
    const dist = Math.max(Math.abs(_x), Math.abs(z));
    if (dist > bounds - 4) {
      const t = Math.min(1, (dist - (bounds - 4)) / 36);
      return t * t * (16 + Math.sin(_x * 0.08) * 3.8 + Math.cos(z * 0.08) * 3.5);
    }
    return 0;
  },
  buildLandmarks: ({ group, physics, tex, castShadows, trackGeo, trackMat }) => {
    const stoneMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex.concrete,
        color: 0x4f5452,
        roughness: 0.84,
        metalness: 0.1,
      })
    );
    const steelMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex.steelPanel,
        color: 0x2c3336,
        roughness: 0.45,
        metalness: 0.65,
      })
    );
    const accentMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xe2a442 }));

    // Grand Checkpoint Gatehouse Arch at south entry approach
    const gateZ = 34;
    [-7.5, 7.5].forEach((gx) => {
      const pillar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 7.2, 4.4)), stoneMat);
      pillar.position.set(gx, 3.6, gateZ);
      pillar.castShadow = castShadows;
      pillar.receiveShadow = true;
      group.add(pillar);
      physics.addStaticBox(`m9_gate_${gx}`, gx, 3.6, gateZ, 3.4, 7.2, 4.4, 0, 'concrete', pillar);
    });
    const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(19.2, 2.2, 4.6)), steelMat);
    lintel.position.set(0, 7.6, gateZ);
    const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14.0, 0.25, 0.2)), accentMat);
    stripe.position.set(0, 6.8, gateZ + 2.35);
    group.add(lintel, stripe);

    // Imposing Colonnaded HQ Command Facade crowning the northern courtyard
    const hqZ = -48;
    const facade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(40, 13.5, 10)), stoneMat);
    facade.position.set(0, 6.75, hqZ);
    facade.castShadow = castShadows;
    facade.receiveShadow = true;
    group.add(facade);
    const parapet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(42, 1.4, 11.2)), steelMat);
    parapet.position.set(0, 14.0, hqZ);
    group.add(parapet);
    for (let c = -3; c <= 3; c++) {
      const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.65, 0.78, 11.5, 10)), stoneMat);
      col.position.set(c * 4.8, 5.75, hqZ + 5.8);
      col.castShadow = castShadows;
      group.add(col);
      physics.addStaticBox(`m9_col_${c}`, c * 4.8, 5.75, hqZ + 5.8, 1.4, 11.5, 1.4, 0, 'concrete', col);
    }
    physics.addStaticBox('m9_hq_facade', 0, 6.75, hqZ, 40, 13.5, 10, 0, 'concrete', facade);

    // Flanking Defensive Wing Walls & Courtyard Perimeter
    [-46, 46].forEach((wx, i) => {
      const wall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 6.2, 64)), stoneMat);
      wall.position.set(wx, 3.1, -8);
      wall.receiveShadow = true;
      group.add(wall);
      physics.addStaticBox(`m9_wing_${i}`, wx, 3.1, -8, 2.4, 6.2, 64, 0, 'concrete', wall);
    });
  },
};
