import * as THREE from 'three';
import { MissionEnvironmentSpec } from '../types';

export const ENVIRONMENT_SPEC: MissionEnvironmentSpec = {
  id: 8,
  archetypeName: 'Coastal Military Harbor & Cargo Ship',
  description: 'Industrial waterfront harbor seawall dropping into dark ocean, massive docked cargo vessel with bridge superstructure, wooden piers, and gantry cranes.',
  waterLevel: -1.15,
  groundHeightAt: (_x, z) => (z < -42 ? -1.2 : 0),
  buildLandmarks: ({ group, physics, tex, castShadows, trackGeo, trackMat }) => {
    const hullMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex.steelPanel,
        color: 0x2f3b44,
        roughness: 0.48,
        metalness: 0.68,
      })
    );
    const rustMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x733228,
        roughness: 0.72,
        metalness: 0.38,
      })
    );
    const yellowMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex.hazard,
        color: 0xc9932c,
        roughness: 0.48,
        metalness: 0.45,
      })
    );
    const concreteMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex.concrete,
        color: 0x4b5154,
        roughness: 0.88,
      })
    );

    // Harbor Seawall Quay Edge separating concrete port from ocean, with clean pier openings at x = -22 and x = +22
    const seawallSegments: [number, number][] = [
      [-48.5, 45],
      [0, 36],
      [48.5, 45],
    ];
    seawallSegments.forEach(([sxCenter, sxWidth], i) => {
      const seg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sxWidth, 2.4, 2.2)), concreteMat);
      seg.position.set(sxCenter, -0.35, -41.5);
      seg.receiveShadow = true;
      group.add(seg);
      physics.addStaticBox(`m8_seawall_${i}`, sxCenter, 0.2, -41.5, sxWidth, 1.8, 2.2, 0, 'concrete', seg);
    });

    // Concrete Pier Finger Docks extending out over ocean
    [-22, 22].forEach((px, i) => {
      const pier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.8, 22)), concreteMat);
      pier.position.set(px, 0.1, -52);
      pier.receiveShadow = true;
      group.add(pier);
      physics.addStaticBox(`m8_pier_${i}`, px, 0.1, -52, 7.2, 0.8, 22, 0, 'concrete', pier);
    });

    // Massive Composite Docked Cargo Ship moored beyond north quay
    const ship = new THREE.Group();
    ship.position.set(0, -0.6, -62);

    const lowerHull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(62, 4.4, 14)), rustMat);
    lowerHull.position.y = 1.6;
    const upperHull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(64, 5.0, 14.8)), hullMat);
    upperHull.position.y = 6.2;
    const bridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11, 10.5, 12.2)), trackMat(new THREE.MeshStandardMaterial({ color: 0xc2c8c9, roughness: 0.65 })));
    bridge.position.set(-20, 13.8, 0);
    const bridgeWin = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(11.3, 1.4, 11.4)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0x162229 }))
    );
    bridgeWin.position.set(-20, 16.5, 0);
    const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.48, 8.5, 8)), hullMat);
    mast.position.set(-20, 22.8, 0);
    const funnel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 5.6, 4.2)), yellowMat);
    funnel.position.set(-26, 13.5, 0);
    ship.add(lowerHull, upperHull, bridge, bridgeWin, mast, funnel);

    // Deck shipping containers stacked on cargo vessel
    const contColors = [0x3b6073, 0x874137, 0x456348, 0x997434];
    for (let row = 0; row < 5; row++) {
      for (let tier = 0; tier < 2; tier++) {
        const box = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(6.8, 2.6, 9.2)),
          trackMat(new THREE.MeshStandardMaterial({ color: contColors[(row + tier) % contColors.length], roughness: 0.7 }))
        );
        box.position.set(-4 + row * 7.6, 10.0 + tier * 2.7, 0);
        ship.add(box);
      }
    }
    group.add(ship);

    // Twin Giant Coastal Yellow Gantry Cranes aligned over pier openings, well clear of central LZ
    [-22, 22].forEach((cx, i) => {
      const crane = new THREE.Group();
      crane.position.set(cx, 0, -34);
      [-3.5, 3.5].forEach((lx) => {
        const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 18, 1.1)), yellowMat);
        leg.position.set(lx, 9, 0);
        leg.castShadow = castShadows;
        crane.add(leg);
      });
      const boom = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.2, 1.8, 24)), yellowMat);
      boom.position.set(0, 18, -4);
      crane.add(boom);
      group.add(crane);
      physics.addStaticBox(`m8_crane_${i}`, cx, 9, -34, 8.6, 18, 2.2, 0, 'metal', crane);
    });
  },
};
