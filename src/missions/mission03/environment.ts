import * as THREE from 'three';
import { MissionEnvironmentSpec } from '../types';

export const ENVIRONMENT_SPEC: MissionEnvironmentSpec = {
  id: 3,
  archetypeName: 'Alpine Mountain Relay Facility',
  description: 'High-altitude sloping ridge terrain climbing toward a northern communication plateau with lattice masts, sheer cliff outcrops, and bunker portal.',
  groundHeightAt: (x, z, bounds) => {
    const dist = Math.max(Math.abs(x), Math.abs(z));
    // Gentle playable upward slope from south (spawn) toward north plateau (relay base)
    const slope = THREE.MathUtils.clamp((-z + 28) / 72, 0, 1) * 1.4;
    const flankRidge = Math.abs(x) > 34 ? Math.min(2.6, (Math.abs(x) - 34) * 0.08) : 0;
    let h = slope + flankRidge;
    if (dist > bounds - 5) {
      const t = Math.min(1, (dist - (bounds - 5)) / 36);
      h += t * t * (28 + Math.sin(x * 0.085) * 6.5 + Math.cos(z * 0.075) * 5.2);
    }
    return h;
  },
  buildLandmarks: ({ group, physics, tex, groundHeightAt, castShadows, trackGeo, trackMat }) => {
    const steelMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex.steelPanel,
        color: 0x4b545c,
        roughness: 0.45,
        metalness: 0.72,
      })
    );
    const rockMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x5c5b57,
        roughness: 0.96,
        metalness: 0.04,
      })
    );
    const redBeaconMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xde564b }));

    // Towering twin lattice Communication Masts crowning the north cliffside
    const masts: [number, number, number][] = [
      [-32, -42, 26],
      [30, -40, 22],
    ];
    masts.forEach(([mx, mz, mh], idx) => {
      const gy = groundHeightAt(mx, mz);
      const grp = new THREE.Group();
      grp.position.set(mx, gy, mz);
      const core = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 1.35, mh, 4)), steelMat);
      core.position.y = mh * 0.5;
      core.castShadow = castShadows;
      grp.add(core);
      for (let tier = 6; tier < mh; tier += 6) {
        const ring = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8 - tier * 0.05, 0.25, 2.8 - tier * 0.05)), steelMat);
        ring.position.y = tier;
        grp.add(ring);
      }
      const beacon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 8, 8)), redBeaconMat);
      beacon.position.y = mh + 0.35;
      grp.add(beacon);
      group.add(grp);
      physics.addStaticBox(`m3_mast_${idx}`, mx, gy + mh * 0.5, mz, 2.1, mh, 2.1, 0, 'metal', core);
    });

    // Alpine cliff spires & narrow pass boulders framing flank routes
    const boulders: [number, number, number, number][] = [
      [-24, 18, 3.8, 5.2], [22, 12, 4.0, 5.6], [-40, -6, 5.0, 9.2],
      [40, -10, 4.8, 8.6], [-20, -16, 2.6, 3.4], [18, -18, 2.8, 3.6],
    ];
    boulders.forEach(([bx, bz, rad, h], i) => {
      const gy = groundHeightAt(bx, bz);
      const rock = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(rad, 0)), rockMat);
      rock.scale.set(1.2, h / (rad * 1.6), 1.0);
      rock.position.set(bx, gy + h * 0.42, bz);
      rock.rotation.set(i * 0.3, i * 1.1, 0);
      rock.castShadow = castShadows;
      rock.receiveShadow = true;
      group.add(rock);
      physics.addStaticBox(`m3_boulder_${i}`, bx, gy + h * 0.4, bz, rad * 1.65, h * 0.85, rad * 1.45, 0, 'concrete', rock);
    });

    // Concrete Underground Passage Portal recessed into north mountain face
    const pz = -54;
    const pgy = groundHeightAt(0, pz);
    const frameMat = trackMat(new THREE.MeshStandardMaterial({ map: tex.concrete, color: 0x45494a, roughness: 0.86 }));
    const tunnelFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14, 7.5, 5)), frameMat);
    tunnelFrame.position.set(0, pgy + 3.75, pz);
    const portalDark = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(8.2, 4.8, 5.2)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0x0a0d0f }))
    );
    portalDark.position.set(0, pgy + 2.4, pz + 0.05);
    group.add(tunnelFrame, portalDark);
    physics.addStaticBox('m3_tunnel_portal', 0, pgy + 3.75, pz, 14, 7.5, 5, 0, 'concrete', tunnelFrame);
  },
};
