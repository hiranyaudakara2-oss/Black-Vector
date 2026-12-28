import * as THREE from 'three';
import { MissionEnvironmentSpec } from '../types';

export const ENVIRONMENT_SPEC: MissionEnvironmentSpec = {
  id: 5,
  archetypeName: 'Mountain Black-Site Bunker Exterior',
  description: 'High-altitude fortified surface compound guarding subterranean blast doors carved into the northern mountain ridge, with outdoor cryo containment silos and turbine substations.',
  fogDensityOverride: 0.0088,
  groundHeightAt: (x, z, bounds) => {
    const dist = Math.max(Math.abs(x), Math.abs(z));
    if (dist > bounds - 6) {
      const t = Math.min(1, (dist - (bounds - 6)) / 36);
      return t * t * (26 + Math.sin(x * 0.085) * 5.2 + Math.cos(z * 0.075) * 4.8);
    }
    return 0;
  },
  buildLandmarks: ({ group, physics, tex, castShadows, trackGeo, trackMat }) => {
    const steelMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex.steelPanel,
        color: 0x36434a,
        roughness: 0.42,
        metalness: 0.68,
      })
    );
    const concreteMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex.concrete,
        color: 0x41484d,
        roughness: 0.86,
        metalness: 0.1,
      })
    );
    const glassMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x45c4f9,
        emissive: 0x16536b,
        emissiveIntensity: 0.65,
        transparent: true,
        opacity: 0.36,
        roughness: 0.12,
        metalness: 0.4,
      })
    );
    const ledGreenMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x6ee08d }));
    const ledRedMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xde564b }));

    // Reinforced Subterranean Bunker Blast Gate carved into the northern ridge
    const gateZ = -48;
    const bunkerWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(24, 11.5, 8.5)), concreteMat);
    bunkerWall.position.set(0, 5.75, gateZ);
    bunkerWall.castShadow = castShadows;
    bunkerWall.receiveShadow = true;
    const blastDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.5, 5.6, 0.45)), steelMat);
    blastDoor.position.set(0, 2.8, gateZ + 4.35);
    const doorTrim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(9.4, 0.55, 0.6)),
      trackMat(new THREE.MeshStandardMaterial({ map: tex.hazard, roughness: 0.55 }))
    );
    doorTrim.position.set(0, 5.9, gateZ + 4.4);
    const beacon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.36, 8, 8)), ledRedMat);
    beacon.position.set(0, 11.9, gateZ + 3.2);
    group.add(bunkerWall, blastDoor, doorTrim, beacon);
    physics.addStaticBox('m5_bunker_gate', 0, 5.75, gateZ, 24, 11.5, 8.5, 0, 'concrete', bunkerWall);

    // Outdoor Armored Substation Server Housings along west yard
    [-36, -30].forEach((sx, col) => {
      [-12, -2].forEach((sz, row) => {
        const cab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 3.2, 3.6)), steelMat);
        cab.position.set(sx, 1.6, sz);
        cab.castShadow = castShadows;
        group.add(cab);
        const led = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.08, 0.45, 2.8)),
          (col + row) % 3 === 0 ? ledRedMat : ledGreenMat
        );
        led.position.set(sx + 0.92, 2.1, sz);
        group.add(led);
        physics.addStaticBox(`m5_server_${col}_${row}`, sx, 1.6, sz, 1.9, 3.2, 3.7, 0, 'metal', cab);
      });
    });

    // Cylindrical Outdoor Cryo Containment Silos flanking northern compound courtyard
    [[-16, -16], [16, -16]].forEach(([cx, cz], i) => {
      const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.4, 2.6, 0.6, 14)), steelMat);
      base.position.set(cx, 0.3, cz);
      const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.4, 2.4, 0.7, 14)), steelMat);
      cap.position.set(cx, 4.9, cz);
      const tube = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.9, 1.9, 4.2, 14)), glassMat);
      tube.position.set(cx, 2.6, cz);
      const core = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 3.6, 10)),
        trackMat(new THREE.MeshBasicMaterial({ color: 0x45c4f9 }))
      );
      core.position.set(cx, 2.5, cz);
      group.add(base, cap, tube, core);
      physics.addStaticBox(`m5_pod_${i}`, cx, 2.5, cz, 4.4, 5.0, 4.4, 0, 'metal', base);
    });

    // Outdoor tactical security floodlight standards
    const poleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x262f36, metalness: 0.7, roughness: 0.4 }));
    const lampMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xbde6f5 }));
    [[-14, 26], [14, 26], [-18, -32], [18, -32]].forEach(([lx, lz]) => {
      const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.22, 8.8, 6)), poleMat);
      pole.position.set(lx, 4.4, lz);
      const lamp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 0.32, 0.5)), lampMat);
      lamp.position.set(lx, 8.9, lz);
      const pl = new THREE.PointLight(0x88d4f0, 18, 30, 1.5);
      pl.position.set(lx, 8.4, lz);
      group.add(pole, lamp, pl);
    });
  },
};
