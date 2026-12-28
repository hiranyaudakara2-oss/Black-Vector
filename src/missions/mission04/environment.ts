import * as THREE from 'three';
import { MissionEnvironmentSpec } from '../types';

export const ENVIRONMENT_SPEC: MissionEnvironmentSpec = {
  id: 4,
  archetypeName: 'Arid Desert Fortified Compound',
  description: 'Rolling golden sand dunes encircling a thick-walled sandstone fortress with corner bastions, gatehouse arch, and shaded supply awnings.',
  groundHeightAt: (x, z, bounds) => {
    const dist = Math.max(Math.abs(x), Math.abs(z));
    // Rolling organic desert dunes outside flat central courtyard
    const courtyard = Math.max(Math.abs(x), Math.abs(z)) < 26;
    let h = courtyard ? 0 : Math.sin(x * 0.065) * Math.cos(z * 0.055) * 0.72 + Math.sin((x + z) * 0.04) * 0.3;
    if (dist > bounds - 4) {
      const t = Math.min(1, (dist - (bounds - 4)) / 38);
      h += t * t * (18 + Math.sin(x * 0.07) * 5.8 + Math.cos(z * 0.06) * 5.2);
    }
    return h;
  },
  buildLandmarks: ({ group, physics, tex, groundHeightAt, castShadows, trackGeo, trackMat }) => {
    const sandstoneMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex.sand,
        color: 0xa88a5d,
        roughness: 0.94,
        metalness: 0.02,
      })
    );
    const awningMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x6b5b41,
        roughness: 0.96,
        side: THREE.DoubleSide,
      })
    );
    const steelMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x453e34,
        roughness: 0.62,
        metalness: 0.48,
      })
    );

    // Fortified Desert Bastion Perimeter Curtain Walls & Corner Turrets (with wide front & side gates)
    const wallY = 3.2;
    const segments: [number, number, number, number, number][] = [
      [-18, -32, 22, 6.4, 2.2], [18, -32, 22, 6.4, 2.2],
      [-30, -10, 2.2, 5.8, 22], [30, -10, 2.2, 5.8, 22],
      [-30, 20, 2.2, 5.2, 16], [30, 20, 2.2, 5.2, 16],
    ];
    segments.forEach(([sx, sz, w, h, d], i) => {
      const gy = groundHeightAt(sx, sz);
      const wall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), sandstoneMat);
      wall.position.set(sx, gy + h * 0.5, sz);
      wall.castShadow = castShadows;
      wall.receiveShadow = true;
      group.add(wall);
      physics.addStaticBox(`m4_bastion_${i}`, sx, gy + h * 0.5, sz, w, h, d, 0, 'concrete', wall);
    });

    // Four Corner Octagonal Bastion Towers
    [[-30, -32], [30, -32], [-30, 30], [30, 30]].forEach(([tx, tz], i) => {
      const gy = groundHeightAt(tx, tz);
      const tower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.4, 4.0, 8.2, 8)), sandstoneMat);
      tower.position.set(tx, gy + 4.1, tz);
      tower.castShadow = castShadows;
      tower.receiveShadow = true;
      group.add(tower);
      const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.8, 3.6, 0.8, 8)), steelMat);
      cap.position.set(tx, gy + 8.3, tz);
      group.add(cap);
      physics.addStaticBox(`m4_corner_${i}`, tx, gy + 4.1, tz, 6.6, 8.2, 6.6, 0, 'concrete', tower);
    });

    // Shaded Desert Supply Depot Canopy Awnings inside courtyard
    [[-16, 4], [16, -4]].forEach(([ax, az], idx) => {
      const gy = groundHeightAt(ax, az);
      const canopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.5, 0.2, 6.5)), awningMat);
      canopy.position.set(ax, gy + wallY + 0.8, az);
      canopy.castShadow = castShadows;
      group.add(canopy);
      [[-4.4, -2.9], [4.4, -2.9], [-4.4, 2.9], [4.4, 2.9]].forEach(([px, pz]) => {
        const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.12, 4.0, 6)), steelMat);
        pole.position.set(ax + px, gy + 2.0, az + pz);
        group.add(pole);
      });
      physics.addStaticBox(`m4_awning_${idx}`, ax, gy + 4.0, az, 9.5, 0.24, 6.5, 0, 'metal', canopy);
    });
  },
};
