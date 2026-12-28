import * as THREE from 'three';
import { MissionEnvironmentSpec } from '../types';

export const ENVIRONMENT_SPEC: MissionEnvironmentSpec = {
  id: 1,
  archetypeName: 'Tropical River Jungle Outpost',
  description: 'Winding jungle river valley with twin timber footbridges, mossy hills, wooden stilt huts, and dense canopy clearings.',
  waterLevel: -0.45,
  groundHeightAt: (x, z, bounds) => {
    const dist = Math.max(Math.abs(x), Math.abs(z));
    // Winding riverbed cutting diagonally across the southern-central valley (safe below flat spawn & outpost)
    const riverCenterZ = 28 + Math.sin(x * 0.085) * 4.5;
    const dRiver = Math.abs(z - riverCenterZ);
    const riverCarve = dRiver < 5.5 && Math.abs(x) < 42 ? -Math.cos((dRiver / 5.5) * Math.PI * 0.5) * 0.65 : 0;

    // Gentle outer jungle embankments & rising valley walls
    let base = riverCarve;
    if (dist > bounds - 6) {
      const t = Math.min(1, (dist - (bounds - 6)) / 36);
      base += t * t * (19 + Math.sin(x * 0.09) * 4.2 + Math.cos(z * 0.08) * 3.8);
    } else if (Math.abs(x) > 30 && z < 16 && z > -26) {
      base += Math.sin(x * 0.08) * Math.cos(z * 0.09) * 0.35;
    }
    return base;
  },
  buildLandmarks: ({ group, physics, tex, groundHeightAt, castShadows, trackGeo, trackMat }) => {
    // Winding river water ribbon
    const riverMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e4d47,
        roughness: 0.16,
        metalness: 0.62,
        transparent: true,
        opacity: 0.88,
      })
    );
    const riverPts: THREE.Vector3[] = [];
    for (let x = -64; x <= 64; x += 4) {
      riverPts.push(new THREE.Vector3(x, -0.34, 28 + Math.sin(x * 0.085) * 4.5));
    }
    const curve = new THREE.CatmullRomCurve3(riverPts);
    const riverGeo = trackGeo(new THREE.TubeGeometry(curve, 40, 4.2, 6, false));
    riverGeo.scale(1, 0.06, 1);
    const river = new THREE.Mesh(riverGeo, riverMat);
    river.position.y = -0.34;
    group.add(river);

    // Twin timber rope-rail bridges spanning the jungle river
    const woodMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex.woodCrate,
        color: 0x6b5237,
        roughness: 0.88,
        metalness: 0.06,
      })
    );
    const ropeMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x9b8662, roughness: 0.94, metalness: 0.02 })
    );
    [-16, 0].forEach((bx, idx) => {
      const bz = 28 + Math.sin(bx * 0.085) * 4.5;
      const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.34, 10.5)), woodMat);
      deck.position.set(bx, -0.06, bz);
      deck.receiveShadow = true;
      deck.castShadow = castShadows;
      group.add(deck);
      physics.addStaticBox(`m1_bridge_deck_${idx}`, bx, -0.06, bz, 5.6, 0.34, 10.5, 0, 'wood', deck);
      [-2.6, 2.6].forEach((sx) => {
        for (let p = -1; p <= 1; p++) {
          const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 1.3, 0.24)), woodMat);
          post.position.set(bx + sx, 0.68, bz + p * 4.4);
          group.add(post);
        }
        const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.12, 9.2)), ropeMat);
        rail.position.set(bx + sx, 1.18, bz);
        group.add(rail);
        physics.addStaticBox(`m1_bridge_rail_${idx}_${sx}`, bx + sx, 0.66, bz, 0.26, 1.2, 9.6, 0, 'wood', rail);
      });
    });

    // Dense interior jungle palms framing forest flanks outside LZs and roads
    const trunkMat = trackMat(new THREE.MeshStandardMaterial({ map: tex.bark, color: 0x5c4a35, roughness: 0.95 }));
    const frondMat = trackMat(new THREE.MeshStandardMaterial({ map: tex.foliage, color: 0x3b6633, roughness: 0.85 }));
    const treeCoords: [number, number, number][] = [
      [-42, 6, 1.15], [-46, -10, 1.25], [-36, -34, 1.0], [-48, 22, 1.3],
      [42, -4, 1.2], [44, 16, 1.1], [44, -26, 1.25], [36, 36, 1.05],
      [-28, 44, 1.15], [22, 46, 1.0], [-48, -28, 1.35], [48, -42, 1.28],
    ];
    treeCoords.forEach(([tx, tz, sc], i) => {
      const gy = groundHeightAt(tx, tz);
      const tGrp = new THREE.Group();
      tGrp.position.set(tx, gy, tz);
      const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22 * sc, 0.36 * sc, 6.2 * sc, 6)), trunkMat);
      trunk.position.y = 3.1 * sc;
      trunk.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.08;
      trunk.castShadow = castShadows;
      tGrp.add(trunk);
      for (let f = 0; f < 5; f++) {
        const ang = (f / 5) * Math.PI * 2 + i;
        const frond = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.15 * sc, 3.8 * sc, 5)), frondMat);
        frond.position.set(Math.cos(ang) * 1.6 * sc, 6.0 * sc, Math.sin(ang) * 1.6 * sc);
        frond.rotation.z = Math.cos(ang) * -1.1;
        frond.rotation.x = Math.sin(ang) * 1.1;
        tGrp.add(frond);
      }
      group.add(tGrp);
      physics.addStaticBox(`m1_palm_${i}`, tx, gy + 2.8 * sc, tz, 0.72 * sc, 5.6 * sc, 0.72 * sc, 0, 'wood', trunk);
    });

    // Bamboo signal archway framing the northern outpost approach
    const archZ = 2;
    [-4.2, 4.2].forEach((ax) => {
      const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.3, 5.4, 8)), woodMat);
      post.position.set(ax, 2.7, archZ);
      post.castShadow = castShadows;
      group.add(post);
      physics.addStaticBox(`m1_arch_${ax}`, ax, 2.7, archZ, 0.56, 5.4, 0.56, 0, 'wood', post);
    });
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.6, 0.48, 0.48)), woodMat);
    beam.position.set(0, 5.3, archZ);
    group.add(beam);
  },
};
