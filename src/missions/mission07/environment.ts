import * as THREE from 'three';
import { MissionEnvironmentSpec } from '../types';

export const ENVIRONMENT_SPEC: MissionEnvironmentSpec = {
  id: 7,
  archetypeName: 'Destroyed Urban Avenue District',
  description: 'Multi-storey ruined city corridor with raised sidewalks, collapsed rubble barricades, storefront awnings, streetlights, and underground garage portal.',
  groundHeightAt: () => 0,
  buildLandmarks: ({ group, physics, tex, castShadows, trackGeo, trackMat }) => {
    const concreteMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex.concrete,
        color: 0x4b4e52,
        roughness: 0.9,
        metalness: 0.08,
      })
    );
    const brickDarkMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex.concrete,
        color: 0x3b3634,
        roughness: 0.92,
      })
    );
    const glassMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x20303b,
        roughness: 0.25,
        metalness: 0.72,
      })
    );
    const awningMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3631, roughness: 0.85 }));

    // Raised urban sidewalks flanking central avenue (stopping clear of North Plaza and South LZ)
    [-10.5, 10.5].forEach((sx, i) => {
      const curb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.5, 0.22, 68)), concreteMat);
      curb.position.set(sx, 0.11, 4);
      curb.receiveShadow = true;
      group.add(curb);
      if (i === 0) {
        // Underground Parking Ramp Entrance Portal on west boulevard
        const rampRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.5, 4.2, 6.2)), concreteMat);
        rampRoof.position.set(-34, 2.1, -24);
        const mouth = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(6.4, 2.9, 6.4)),
          trackMat(new THREE.MeshBasicMaterial({ color: 0x07090a }))
        );
        mouth.position.set(-34, 1.45, -24);
        group.add(rampRoof, mouth);
        physics.addStaticBox('m7_parking_portal', -34, 2.1, -24, 8.5, 4.2, 6.2, 0, 'concrete', rampRoof);
      }
    });

    // Multi-storey Ruined Perimeter Skyscraper Facades enclosing the expanded urban block
    const skyline: [number, number, number, number, number][] = [
      [-52, -30, 14, 24, 14], [-52, 14, 14, 19, 16], [52, -26, 14, 26, 15],
      [52, 18, 14, 18, 14], [-26, -56, 18, 22, 12], [26, -56, 18, 28, 12],
    ];
    skyline.forEach(([x, z, w, h, d], idx) => {
      const tower = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w, h, d)),
        idx % 2 === 0 ? concreteMat : brickDarkMat
      );
      tower.position.set(x, h * 0.5, z);
      tower.castShadow = castShadows;
      tower.receiveShadow = true;
      group.add(tower);

      // Dark window grid bands
      for (let r = 1; r <= 3; r++) {
        const band = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.15, 1.1, d + 0.15)), glassMat);
        band.position.set(x, r * 4.8, z);
        group.add(band);
      }
      // Abandoned storefront awning
      const awning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w * 0.85, 0.25, 2.4)), awningMat);
      awning.position.set(x, 3.2, z + (z < 0 ? d * 0.5 + 1.1 : -d * 0.5 - 1.1));
      group.add(awning);
      physics.addStaticBox(`m7_facade_${idx}`, x, h * 0.5, z, w, h, d, 0, 'concrete', tower);
    });

    // Collapsed Rubble Piles & Damaged Urban Traffic Signals
    const rubbleCoords: [number, number, number][] = [[-8, -14, 2.2], [7, 8, 2.0], [-6, 22, 1.8]];
    rubbleCoords.forEach(([rx, rz, rad], i) => {
      const pile = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(rad, 0)), concreteMat);
      pile.scale.set(1.5, 0.65, 1.1);
      pile.position.set(rx, rad * 0.35, rz);
      pile.castShadow = castShadows;
      group.add(pile);
      physics.addStaticBox(`m7_rubble_${i}`, rx, rad * 0.35, rz, rad * 2.1, rad * 0.9, rad * 1.5, 0, 'concrete', pile);
    });
  },
};
