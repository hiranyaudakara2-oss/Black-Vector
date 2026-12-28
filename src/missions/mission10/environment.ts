import * as THREE from 'three';
import { MissionEnvironmentSpec } from '../types';

export const ENVIRONMENT_SPEC: MissionEnvironmentSpec = {
  id: 10,
  archetypeName: 'Monumental Black Vector Final Fortress',
  description: 'Brutalist multi-tiered citadel rising over glowing ember trenches, colossal angled blast walls, dual gate monoliths, and the imposing Final Command Spire.',
  fogDensityOverride: 0.0082,
  groundHeightAt: (x, z, bounds) => {
    const dist = Math.max(Math.abs(x), Math.abs(z));
    // Dramatic terraced citadel ascent toward north final command spire
    const terrace = z < -18 ? Math.min(1.5, (-18 - z) * 0.045) : 0;
    let h = terrace;
    if (dist > bounds - 4) {
      const t = Math.min(1, (dist - (bounds - 4)) / 36);
      h += t * t * (26 + Math.sin(x * 0.075) * 6.0 + Math.cos(z * 0.07) * 5.4);
    }
    return h;
  },
  buildLandmarks: ({ group, physics, tex, groundHeightAt, castShadows, trackGeo, trackMat }) => {
    const obsidianMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex.concrete,
        color: 0x262122,
        roughness: 0.72,
        metalness: 0.28,
      })
    );
    const darkSteelMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex.steelPanel,
        color: 0x1c1e22,
        roughness: 0.38,
        metalness: 0.78,
      })
    );
    const emberMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xff6b35 }));

    // Glowing Industrial Ember Trenches framing the dramatic central causeway
    [-11, 11].forEach((tx) => {
      const trench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 0.08, 70)), emberMat);
      trench.position.set(tx, 0.05, 6);
      group.add(trench);
      const glow = new THREE.PointLight(0xff6b35, 18, 22, 1.8);
      glow.position.set(tx, 1.2, 6);
      group.add(glow);
    });

    // Dual Colossal Sloped Brutalist Fortress Gate Monoliths
    [-16, 16].forEach((mx, i) => {
      const gy = groundHeightAt(mx, 16);
      const mono = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.5, 16, 9.5)), obsidianMat);
      mono.position.set(mx, gy + 8, 16);
      mono.rotation.z = i === 0 ? -0.06 : 0.06;
      mono.castShadow = castShadows;
      mono.receiveShadow = true;
      group.add(mono);
      const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.8, 0.45, 9.8)), emberMat);
      trim.position.set(mx, gy + 14.2, 16);
      group.add(trim);
      physics.addStaticBox(`m10_monolith_${i}`, mx, gy + 8, 16, 7.6, 16, 9.6, 0, 'concrete', mono);
    });

    // Monumental Overhead Citadel Skybridge connecting upper fortress walls
    const bridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(44, 2.2, 4.4)), darkSteelMat);
    bridge.position.set(0, 14.5, -22);
    group.add(bridge);

    // Towering Final Command Spire crowning the far north ridge (clear of [0, 0, -42] extraction pad)
    const sz = -62;
    const sgy = groundHeightAt(0, sz);
    const spireBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(28, 18, 16)), obsidianMat);
    spireBase.position.set(0, sgy + 9, sz);
    const spireUpper = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.5, 9.2, 22, 6)), darkSteelMat);
    spireUpper.position.set(0, sgy + 28, sz);
    const crownRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(6.8, 0.35, 8, 24)), emberMat);
    crownRing.rotation.x = Math.PI / 2;
    crownRing.position.set(0, sgy + 34, sz);
    const spireBeacon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.1, 10, 10)), emberMat);
    spireBeacon.position.set(0, sgy + 40.5, sz);
    group.add(spireBase, spireUpper, crownRing, spireBeacon);
    physics.addStaticBox('m10_spire', 0, sgy + 9, sz, 28, 18, 16, 0, 'concrete', spireBase);

    // Warm apocalyptic rim glow from the north citadel core
    const coreLight = new THREE.PointLight(0xff5e29, 36, 65, 1.4);
    coreLight.position.set(0, sgy + 16, sz + 14);
    group.add(coreLight);
  },
};
