import * as THREE from 'three';

export interface HackTerminalRig {
  group: THREE.Group;
  screenMat: THREE.MeshStandardMaterial;
  ledMat: THREE.MeshStandardMaterial;
  beaconRing: THREE.Mesh;
  dispose: () => void;
}

export function createHackTerminalModel(): HackTerminalRig {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const tg = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const tm = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const metalMat = tm(new THREE.MeshStandardMaterial({ color: 0x262c2e, roughness: 0.48, metalness: 0.65 }));
  const darkMat = tm(new THREE.MeshStandardMaterial({ color: 0x15191b, roughness: 0.62, metalness: 0.5 }));
  const screenMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0x254d38,
      emissive: 0x45c4f9,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );
  const ledMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0x45c4f9,
      emissive: 0x45c4f9,
      emissiveIntensity: 2.0,
    })
  );

  // Heavy grounded base pedestal
  const base = new THREE.Mesh(tg(new THREE.BoxGeometry(1.15, 0.14, 0.85)), darkMat);
  base.position.y = 0.07;
  base.castShadow = true;
  base.receiveShadow = true;
  const stand = new THREE.Mesh(tg(new THREE.BoxGeometry(0.68, 0.92, 0.5)), metalMat);
  stand.position.y = 0.6;
  stand.castShadow = true;
  const desk = new THREE.Mesh(tg(new THREE.BoxGeometry(1.06, 0.1, 0.62)), darkMat);
  desk.position.set(0, 1.08, 0.08);
  desk.rotation.x = 0.16;

  // Armored monitor hood + emissive screen
  const hood = new THREE.Mesh(tg(new THREE.BoxGeometry(0.92, 0.56, 0.32)), metalMat);
  hood.position.set(0, 1.4, -0.06);
  hood.rotation.x = -0.18;
  hood.castShadow = true;
  const screen = new THREE.Mesh(tg(new THREE.PlaneGeometry(0.76, 0.42)), screenMat);
  screen.position.set(0, 1.41, 0.11);
  screen.rotation.x = -0.18;

  // Side encrypted antenna + status LED bar
  const ant = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.018, 0.028, 0.72, 6)), darkMat);
  ant.position.set(0.46, 1.72, -0.14);
  const tip = new THREE.Mesh(tg(new THREE.SphereGeometry(0.045, 8, 8)), ledMat);
  tip.position.set(0.46, 2.08, -0.14);

  // Floor tactical marker ring
  const beaconRing = new THREE.Mesh(
    tg(new THREE.RingGeometry(0.95, 1.12, 24)),
    tm(
      new THREE.MeshBasicMaterial({
        color: 0x45c4f9,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    )
  );
  beaconRing.rotation.x = -Math.PI / 2;
  beaconRing.position.y = 0.03;

  group.add(base, stand, desk, hood, screen, ant, tip, beaconRing);

  return {
    group,
    screenMat,
    ledMat,
    beaconRing,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

export interface AlarmPanelRig {
  group: THREE.Group;
  strobeMat: THREE.MeshStandardMaterial;
  beacons: THREE.Group[];
  lever: THREE.Mesh;
  dispose: () => void;
}

export function createAlarmPanelModel(
  panelPos: [number, number, number],
  beaconPositions: [number, number, number][] = []
): AlarmPanelRig {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const tg = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const tm = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const bodyMat = tm(new THREE.MeshStandardMaterial({ color: 0x3b2c2a, roughness: 0.54, metalness: 0.52 }));
  const darkMat = tm(new THREE.MeshStandardMaterial({ color: 0x16191b, roughness: 0.45, metalness: 0.72 }));
  const strobeMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0xe64a3b,
      emissive: 0xe64a3b,
      emissiveIntensity: 0.35,
      roughness: 0.25,
    })
  );

  // Industrial post-mounted siren control box
  const post = new THREE.Mesh(tg(new THREE.BoxGeometry(0.18, 1.85, 0.18)), darkMat);
  post.position.y = 0.92;
  post.castShadow = true;
  const box = new THREE.Mesh(tg(new THREE.BoxGeometry(0.76, 0.88, 0.32)), bodyMat);
  box.position.set(0, 1.38, 0.08);
  box.castShadow = true;
  const lever = new THREE.Mesh(tg(new THREE.BoxGeometry(0.08, 0.34, 0.08)), darkMat);
  lever.position.set(0.28, 1.42, 0.26);
  const horn = new THREE.Mesh(tg(new THREE.ConeGeometry(0.18, 0.32, 10)), darkMat);
  horn.rotation.x = Math.PI * 0.5;
  horn.position.set(-0.18, 1.98, 0.16);
  const strobe = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.11, 0.14, 0.22, 10)), strobeMat);
  strobe.position.set(0.18, 1.95, 0.08);

  group.add(post, box, lever, horn, strobe);

  // Additional rotating warning beacon poles distributed across the compound
  const beacons: THREE.Group[] = [];
  beaconPositions.forEach(([bx, by, bz]) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(bx - panelPos[0], by, bz - panelPos[2]);
    const cap = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.16, 0.2, 0.28, 10)), strobeMat);
    const beamGeo = tg(new THREE.ConeGeometry(1.4, 5.2, 10, 1, true));
    beamGeo.translate(0, -2.6, 0);
    const beam = new THREE.Mesh(
      beamGeo,
      tm(
        new THREE.MeshBasicMaterial({
          color: 0xff453a,
          transparent: true,
          opacity: 0.14,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    beam.rotation.z = Math.PI * 0.42;
    bGroup.add(cap, beam);
    group.add(bGroup);
    beacons.push(bGroup);
  });

  return {
    group,
    strobeMat,
    beacons,
    lever,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

export interface RopeClimbRig {
  group: THREE.Group;
  ropeLine: THREE.Object3D;
  dispose: () => void;
}

export function createClimbingRopeModel(
  height: number,
  kind: 'rope' | 'ladder' | 'rappel'
): RopeClimbRig {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const tg = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const tm = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const steelMat = tm(new THREE.MeshStandardMaterial({ color: 0x303638, roughness: 0.45, metalness: 0.72 }));
  const ropeMat = tm(
    new THREE.MeshStandardMaterial({
      color: kind === 'rappel' ? 0xd99b38 : 0x8f7e5b,
      roughness: 0.94,
      metalness: 0.05,
    })
  );
  const deckMat = tm(new THREE.MeshStandardMaterial({ color: 0x454a42, roughness: 0.85, metalness: 0.15 }));

  // Elevated landing deck supported by steel twin posts so climbing reaches a real physical platform
  const deck = new THREE.Mesh(tg(new THREE.BoxGeometry(2.8, 0.28, 2.8)), deckMat);
  deck.position.set(0, height, -1.2);
  deck.castShadow = true;
  deck.receiveShadow = true;

  [-1.15, 1.15].forEach((px) => {
    const leg = new THREE.Mesh(tg(new THREE.BoxGeometry(0.2, height, 0.2)), steelMat);
    leg.position.set(px, height * 0.5, -2.35);
    leg.castShadow = true;
    const frontPost = new THREE.Mesh(tg(new THREE.BoxGeometry(0.16, height, 0.16)), steelMat);
    frontPost.position.set(px, height * 0.5, -0.05);
    group.add(leg, frontPost);
  });

  // Top anchor crossbar
  const bar = new THREE.Mesh(tg(new THREE.BoxGeometry(2.6, 0.18, 0.22)), steelMat);
  bar.position.set(0, height + 0.85, 0.0);
  const postL = new THREE.Mesh(tg(new THREE.BoxGeometry(0.16, 0.9, 0.16)), steelMat);
  postL.position.set(-1.15, height + 0.45, 0.0);
  const postR = postL.clone();
  postR.position.x = 1.15;
  group.add(deck, bar, postL, postR);

  // Vertical climbable rope or steel-rung ladder
  const ropeLine = new THREE.Group();
  ropeLine.position.set(0, height + 0.8, 0.18);
  const ropeLen = height + 0.72;
  if (kind === 'ladder') {
    const railL = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.032, 0.032, ropeLen, 6)), steelMat);
    railL.position.set(-0.28, -ropeLen * 0.5, 0);
    const railR = railL.clone();
    railR.position.x = 0.28;
    ropeLine.add(railL, railR);
    const rungs = Math.max(4, Math.floor(ropeLen / 0.48));
    for (let i = 0; i < rungs; i++) {
      const rung = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.025, 0.025, 0.62, 6)), ropeMat);
      rung.rotation.z = Math.PI / 2;
      rung.position.set(0, -0.35 - i * 0.48, 0);
      ropeLine.add(rung);
    }
  } else {
    const cord = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.048, 0.048, ropeLen, 8)), ropeMat);
    cord.position.set(0, -ropeLen * 0.5, 0);
    cord.castShadow = true;
    ropeLine.add(cord);
    // Climbing grip knots along rope
    const knots = Math.max(4, Math.floor(ropeLen / 0.7));
    for (let i = 0; i < knots; i++) {
      const knot = new THREE.Mesh(tg(new THREE.SphereGeometry(0.078, 8, 8)), ropeMat);
      knot.position.set(0, -0.5 - i * 0.7, 0);
      ropeLine.add(knot);
    }
  }
  group.add(ropeLine);

  // Ground anchor marker ring
  const ring = new THREE.Mesh(
    tg(new THREE.RingGeometry(0.65, 0.82, 20)),
    tm(
      new THREE.MeshBasicMaterial({
        color: kind === 'rappel' ? 0xe2a442 : 0x8dc46a,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    )
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.04, 0.18);
  group.add(ring);

  return {
    group,
    ropeLine,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

export interface ZiplineRig {
  group: THREE.Group;
  trolley: THREE.Group;
  dispose: () => void;
}

export function createZiplineModel(
  startPos: THREE.Vector3,
  endPos: THREE.Vector3
): ZiplineRig {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const tg = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const tm = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const steelMat = tm(new THREE.MeshStandardMaterial({ color: 0x2f3538, roughness: 0.42, metalness: 0.78 }));
  const cableMat = tm(new THREE.MeshStandardMaterial({ color: 0x9aa4a6, roughness: 0.3, metalness: 0.9 }));
  const yellowMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0xe2a442,
      emissive: 0xe2a442,
      emissiveIntensity: 0.5,
      roughness: 0.45,
    })
  );

  // Launch tower post
  const sPost = new THREE.Mesh(tg(new THREE.BoxGeometry(0.28, startPos.y + 0.8, 0.28)), steelMat);
  sPost.position.set(startPos.x, (startPos.y + 0.8) * 0.5, startPos.z);
  sPost.castShadow = true;
  const sPlat = new THREE.Mesh(tg(new THREE.BoxGeometry(2.2, 0.24, 2.2)), steelMat);
  sPlat.position.set(startPos.x, Math.max(0.2, startPos.y - 0.9), startPos.z);
  const sMarker = new THREE.Mesh(tg(new THREE.BoxGeometry(0.45, 0.18, 0.45)), yellowMat);
  sMarker.position.set(startPos.x, startPos.y + 0.9, startPos.z);

  // Arrival post
  const ePost = new THREE.Mesh(tg(new THREE.BoxGeometry(0.26, endPos.y + 0.9, 0.26)), steelMat);
  ePost.position.set(endPos.x, (endPos.y + 0.9) * 0.5, endPos.z);
  ePost.castShadow = true;

  // Tensioned steel cable spanning start -> end
  const dir = new THREE.Vector3().subVectors(endPos, startPos);
  const len = dir.length();
  const cableGeo = tg(new THREE.CylinderGeometry(0.032, 0.032, len, 6));
  const cable = new THREE.Mesh(cableGeo, cableMat);
  cable.position.copy(startPos).addScaledVector(dir, 0.5);
  cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());

  // Sliding pulley trolley
  const trolley = new THREE.Group();
  const pulley = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 10)), yellowMat);
  pulley.rotation.z = Math.PI / 2;
  const handle = new THREE.Mesh(tg(new THREE.BoxGeometry(0.55, 0.06, 0.06)), steelMat);
  handle.position.y = -0.35;
  const bar = new THREE.Mesh(tg(new THREE.BoxGeometry(0.06, 0.35, 0.06)), steelMat);
  bar.position.y = -0.18;
  trolley.add(pulley, handle, bar);
  trolley.position.copy(startPos);

  group.add(sPost, sPlat, sMarker, ePost, cable, trolley);

  return {
    group,
    trolley,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
