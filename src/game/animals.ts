import * as THREE from 'three';
import { AnimalSpecies } from '../systems/types';

export interface AnimalRig {
  group: THREE.Group;
  legs: THREE.Object3D[];
  wings: THREE.Object3D[];
  head: THREE.Object3D | null;
  tail: THREE.Object3D | null;
  segments: THREE.Object3D[];
  isFlying: boolean;
  isHopper: boolean;
  isSnake: boolean;
  isMonkey: boolean;
  radius: number;
  baseSpeed: number;
  fleeSpeed: number;
}

function stdMat(color: number, roughness = 0.85, metalness = 0.04): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

export function createAnimalRig(species: AnimalSpecies): AnimalRig {
  const group = new THREE.Group();
  const legs: THREE.Object3D[] = [];
  const wings: THREE.Object3D[] = [];
  const segments: THREE.Object3D[] = [];
  let head: THREE.Object3D | null = null;
  let tail: THREE.Object3D | null = null;

  const isFlying =
    species === 'tropical_bird' ||
    species === 'eagle' ||
    species === 'pigeon' ||
    species === 'seagull';
  const isHopper = species === 'rabbit' || species === 'snow_rabbit';
  const isSnake = species === 'snake';
  const isMonkey = species === 'monkey';

  let radius = 0.55;
  let baseSpeed = 2.4;
  let fleeSpeed = 7.8;

  if (species === 'deer') {
    const coat = stdMat(0x8e6945, 0.9);
    const belly = stdMat(0xc7ae8b, 0.92);
    const dark = stdMat(0x3a2a1d, 0.85);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.48, 1.18), coat);
    body.position.set(0, 0.96, 0);
    body.castShadow = true;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.98), belly);
    chest.position.set(0, 0.72, 0);

    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 1.08, 0.48);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.52, 0.24), coat);
    neck.position.set(0, 0.22, 0.08);
    neck.rotation.x = 0.28;
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.36), coat);
    skull.position.set(0, 0.48, 0.22);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.12), dark);
    nose.position.set(0, 0.44, 0.42);
    // Ears
    const earGeo = new THREE.BoxGeometry(0.06, 0.16, 0.08);
    const earL = new THREE.Mesh(earGeo, coat);
    earL.position.set(-0.12, 0.62, 0.12);
    earL.rotation.z = 0.45;
    const earR = earL.clone();
    earR.position.x = 0.12;
    earR.rotation.z = -0.45;
    // Antlers
    const antL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.04), dark);
    antL.position.set(-0.08, 0.72, 0.16);
    antL.rotation.z = 0.4;
    const antR = antL.clone();
    antR.position.x = 0.08;
    antR.rotation.z = -0.4;
    const antTipL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.03), dark);
    antTipL.position.set(-0.19, 0.84, 0.18);
    const antTipR = antTipL.clone();
    antTipR.position.x = 0.19;
    neckGroup.add(neck, skull, nose, earL, earR, antL, antR, antTipL, antTipR);
    head = neckGroup;

    const legGeo = new THREE.BoxGeometry(0.11, 0.78, 0.11);
    const legCoords: [number, number][] = [
      [-0.19, 0.42],
      [0.19, 0.42],
      [-0.19, -0.44],
      [0.19, -0.44],
    ];
    legCoords.forEach(([lx, lz]) => {
      const pivot = new THREE.Group();
      pivot.position.set(lx, 0.78, lz);
      const m = new THREE.Mesh(legGeo, coat);
      m.position.y = -0.39;
      m.castShadow = true;
      pivot.add(m);
      group.add(pivot);
      legs.push(pivot);
    });

    tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.14), belly);
    tail.position.set(0, 1.0, -0.64);
    tail.rotation.x = -0.4;

    group.add(body, chest, neckGroup, tail);
    radius = 0.65;
    baseSpeed = 2.6;
    fleeSpeed = 9.5;
  } else if (species === 'boar') {
    const coat = stdMat(0x4a3b30, 0.94);
    const snoutMat = stdMat(0x6e5446, 0.88);
    const tuskMat = stdMat(0xe5dec9, 0.45);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.48, 1.04), coat);
    body.position.set(0, 0.56, 0);
    body.castShadow = true;
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.92), stdMat(0x2e231c, 0.95));
    ridge.position.set(0, 0.84, 0.02);

    const hGrp = new THREE.Group();
    hGrp.position.set(0, 0.62, 0.52);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.34, 0.42), coat);
    skull.position.set(0, 0, 0.12);
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.22, 8), snoutMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.04, 0.38);
    const tL = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.2, 6), tuskMat);
    tL.position.set(-0.14, -0.04, 0.35);
    tL.rotation.x = Math.PI * 0.32;
    tL.rotation.z = 0.3;
    const tR = tL.clone();
    tR.position.x = 0.14;
    tR.rotation.z = -0.3;
    hGrp.add(skull, snout, tL, tR);
    head = hGrp;

    const legGeo = new THREE.BoxGeometry(0.13, 0.38, 0.13);
    [
      [-0.2, 0.34],
      [0.2, 0.34],
      [-0.2, -0.34],
      [0.2, -0.34],
    ].forEach(([lx, lz]) => {
      const p = new THREE.Group();
      p.position.set(lx, 0.38, lz);
      const m = new THREE.Mesh(legGeo, coat);
      m.position.y = -0.19;
      m.castShadow = true;
      p.add(m);
      group.add(p);
      legs.push(p);
    });
    group.add(body, ridge, hGrp);
    radius = 0.58;
    baseSpeed = 2.4;
    fleeSpeed = 8.4;
  } else if (species === 'camel') {
    const tan = stdMat(0xc49f68, 0.9);
    const dark = stdMat(0x785a34, 0.88);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.86, 1.95), tan);
    body.position.set(0, 1.56, 0);
    body.castShadow = true;
    const hump = new THREE.Mesh(new THREE.SphereGeometry(0.56, 10, 8), tan);
    hump.scale.set(0.75, 1.0, 1.1);
    hump.position.set(0, 2.08, -0.05);
    hump.castShadow = true;

    const nGrp = new THREE.Group();
    nGrp.position.set(0, 1.65, 0.9);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.1, 0.36), tan);
    neck.position.set(0, 0.35, 0.35);
    neck.rotation.x = 0.52;
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.58), tan);
    skull.position.set(0, 0.82, 0.82);
    const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.2), dark);
    muzzle.position.set(0, 0.78, 1.14);
    nGrp.add(neck, skull, muzzle);
    head = nGrp;

    const legGeo = new THREE.BoxGeometry(0.2, 1.28, 0.2);
    [
      [-0.3, 0.68],
      [0.3, 0.68],
      [-0.3, -0.68],
      [0.3, -0.68],
    ].forEach(([lx, lz]) => {
      const p = new THREE.Group();
      p.position.set(lx, 1.28, lz);
      const m = new THREE.Mesh(legGeo, tan);
      m.position.y = -0.64;
      m.castShadow = true;
      p.add(m);
      group.add(p);
      legs.push(p);
    });
    tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.55, 0.1), dark);
    tail.position.set(0, 1.38, -1.04);
    group.add(body, hump, nGrp, tail);
    radius = 1.05;
    baseSpeed = 2.0;
    fleeSpeed = 6.2;
  } else if (species === 'wolf' || species === 'desert_fox' || species === 'dog' || species === 'cat') {
    const isWolf = species === 'wolf';
    const isFox = species === 'desert_fox';
    const isCat = species === 'cat';
    const sc = isWolf ? 1.05 : isFox ? 0.68 : isCat ? 0.52 : 0.8;
    const coatHex = isWolf ? 0x6f767c : isFox ? 0xc9965c : isCat ? 0x3b3532 : 0x7c5838;
    const accentHex = isWolf ? 0x3a3f44 : isFox ? 0xe8d7ba : isCat ? 0x24201f : 0x453120;
    const coat = stdMat(coatHex, 0.88);
    const accent = stdMat(accentHex, 0.9);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.88), coat);
    body.position.set(0, 0.56, 0);
    body.castShadow = true;

    const hGrp = new THREE.Group();
    hGrp.position.set(0, 0.68, 0.44);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.25, 0.3), coat);
    skull.position.set(0, 0.04, 0.1);
    const snout = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.12, isCat ? 0.12 : 0.24),
      accent
    );
    snout.position.set(0, 0, isCat ? 0.26 : 0.32);
    const earGeo = new THREE.ConeGeometry(isFox ? 0.08 : 0.05, isFox ? 0.22 : 0.14, 4);
    const eL = new THREE.Mesh(earGeo, coat);
    eL.position.set(-0.09, 0.22, 0.08);
    const eR = eL.clone();
    eR.position.x = 0.09;
    hGrp.add(skull, snout, eL, eR);
    head = hGrp;

    const legGeo = new THREE.BoxGeometry(0.1, 0.44, 0.1);
    [
      [-0.13, 0.3],
      [0.13, 0.3],
      [-0.13, -0.32],
      [0.13, -0.32],
    ].forEach(([lx, lz]) => {
      const p = new THREE.Group();
      p.position.set(lx, 0.44, lz);
      const m = new THREE.Mesh(legGeo, coat);
      m.position.y = -0.22;
      m.castShadow = true;
      p.add(m);
      group.add(p);
      legs.push(p);
    });

    tail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.44), accent);
    tail.position.set(0, 0.62, -0.6);
    tail.rotation.x = isCat ? 0.95 : -0.35;

    group.add(body, hGrp, tail);
    group.scale.setScalar(sc);
    radius = 0.55 * sc;
    baseSpeed = isWolf ? 3.2 : isFox ? 3.0 : isCat ? 2.1 : 2.8;
    fleeSpeed = isWolf ? 9.8 : isFox ? 9.2 : 8.0;
  } else if (species === 'monkey') {
    const fur = stdMat(0x6b472d, 0.9);
    const face = stdMat(0xb89171, 0.85);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.28), fur);
    torso.position.set(0, 0.46, 0);
    torso.castShadow = true;

    const hGrp = new THREE.Group();
    hGrp.position.set(0, 0.74, 0.08);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), fur);
    const mask = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), face);
    mask.position.set(0, -0.02, 0.09);
    hGrp.add(skull, mask);
    head = hGrp;

    const limbGeo = new THREE.BoxGeometry(0.09, 0.34, 0.09);
    [
      [-0.18, 0.06],
      [0.18, 0.06],
      [-0.11, -0.06],
      [0.11, -0.06],
    ].forEach(([lx, lz], i) => {
      const p = new THREE.Group();
      p.position.set(lx, i < 2 ? 0.58 : 0.3, lz);
      const m = new THREE.Mesh(limbGeo, fur);
      m.position.y = -0.17;
      p.add(m);
      group.add(p);
      legs.push(p);
    });

    tail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.62, 6), fur);
    tail.position.set(0, 0.58, -0.26);
    tail.rotation.x = -0.8;
    group.add(torso, hGrp, tail);
    radius = 0.42;
    baseSpeed = 3.2;
    fleeSpeed = 8.8;
  } else if (isHopper) {
    const coat = stdMat(species === 'snow_rabbit' ? 0xe7eef2 : 0x998670, 0.92);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.21, 8, 8), coat);
    body.scale.set(0.95, 0.85, 1.3);
    body.position.set(0, 0.22, 0);
    body.castShadow = true;

    const hGrp = new THREE.Group();
    hGrp.position.set(0, 0.34, 0.2);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), coat);
    const earGeo = new THREE.BoxGeometry(0.045, 0.22, 0.03);
    const eL = new THREE.Mesh(earGeo, coat);
    eL.position.set(-0.055, 0.16, -0.02);
    eL.rotation.x = -0.2;
    const eR = eL.clone();
    eR.position.x = 0.055;
    hGrp.add(skull, eL, eR);
    head = hGrp;

    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), stdMat(0xffffff, 0.95));
    puff.position.set(0, 0.18, -0.28);
    tail = puff;

    group.add(body, hGrp, puff);
    radius = 0.32;
    baseSpeed = 2.6;
    fleeSpeed = 8.6;
  } else if (isSnake) {
    const scales = stdMat(0x465c32, 0.52, 0.15);
    const eyeMat = stdMat(0xe8c448, 0.3);
    for (let i = 0; i < 6; i++) {
      const r = i === 0 ? 0.085 : Math.max(0.03, 0.078 - i * 0.008);
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r, 0.32, 6), scales);
      seg.rotation.x = Math.PI / 2;
      seg.position.set(0, i === 0 ? 0.1 : 0.06, 0.5 - i * 0.26);
      group.add(seg);
      segments.push(seg);
    }
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), eyeMat);
    eyeL.position.set(-0.05, 0.13, 0.58);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.05;
    group.add(eyeL, eyeR);
    radius = 0.4;
    baseSpeed = 1.9;
    fleeSpeed = 5.4;
  } else if (isFlying) {
    const isEagle = species === 'eagle';
    const isSeagull = species === 'seagull';
    const isTrop = species === 'tropical_bird';
    const bodyCol = isEagle ? 0x453223 : isSeagull ? 0xeff3f5 : isTrop ? 0x1e8f7e : 0x6f7680;
    const wingCol = isEagle ? 0x36261a : isSeagull ? 0xd9e2e8 : isTrop ? 0xe8b538 : 0x4e545c;
    const beakCol = isEagle ? 0xe8ba38 : isSeagull ? 0xde9a2e : isTrop ? 0xe05e3a : 0x2c2f32;
    const span = isEagle ? 1.85 : isSeagull ? 1.15 : isTrop ? 0.7 : 0.62;

    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.12, isEagle ? 0.75 : 0.45, 7),
      stdMat(bodyCol, 0.8)
    );
    body.rotation.x = Math.PI / 2;
    const hMesh = new THREE.Mesh(
      new THREE.SphereGeometry(isEagle ? 0.13 : 0.09, 7, 7),
      stdMat(isEagle ? 0xf0ede6 : bodyCol, 0.82)
    );
    hMesh.position.set(0, 0.04, isEagle ? 0.4 : 0.24);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 5), stdMat(beakCol, 0.5));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.02, isEagle ? 0.56 : 0.36);

    const fan = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.26), stdMat(wingCol, 0.85));
    fan.position.set(0, 0.02, isEagle ? -0.45 : -0.28);

    const wingGeo = new THREE.BoxGeometry(span, 0.035, isEagle ? 0.42 : 0.24);
    const leftPivot = new THREE.Group();
    leftPivot.position.set(-0.08, 0.05, 0.02);
    const lw = new THREE.Mesh(wingGeo, stdMat(wingCol, 0.82));
    lw.position.x = -span * 0.5;
    leftPivot.add(lw);

    const rightPivot = new THREE.Group();
    rightPivot.position.set(0.08, 0.05, 0.02);
    const rw = new THREE.Mesh(wingGeo, stdMat(wingCol, 0.82));
    rw.position.x = span * 0.5;
    rightPivot.add(rw);

    wings.push(leftPivot, rightPivot);
    group.add(body, hMesh, beak, fan, leftPivot, rightPivot);
    radius = 0.4;
    baseSpeed = isEagle ? 6.8 : isSeagull ? 5.6 : 5.0;
    fleeSpeed = isEagle ? 11.5 : 10.5;
  }

  return {
    group,
    legs,
    wings,
    head,
    tail,
    segments,
    isFlying,
    isHopper,
    isSnake,
    isMonkey,
    radius,
    baseSpeed,
    fleeSpeed,
  };
}
