import * as THREE from 'three';
import { OpticId, TacticalGadgetId } from '../systems/loadout';
import { BuildingArchetype, EnemyArchetype, PickupKind, WeaponId } from '../systems/types';
import { ProceduralTextureSet } from './textures';

export interface EnemyRig {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  head: THREE.Group;
  bodyMesh: THREE.Mesh;
  visorMat: THREE.MeshStandardMaterial;
  muzzleFlash: THREE.Mesh;
  hitFlashMaterials: THREE.MeshStandardMaterial[];
  height: number;
  headY: number;
  headRadius: number;
}

export interface WeaponViewModel {
  group: THREE.Group;
  pivot: THREE.Group;
  muzzleTip: THREE.Object3D;
  flashMesh: THREE.Mesh;
  flashLight: THREE.PointLight;
  setAttachments: (suppressor: boolean, optic: OpticId) => void;
}

export function createEnemyRig(
  archetype: EnemyArchetype,
  tex: ProceduralTextureSet
): EnemyRig {
  const group = new THREE.Group();
  const isBoss = archetype === 'boss';
  const isHeavy = archetype === 'heavy' || isBoss;
  const isSniper = archetype === 'sniper';
  const isScout = archetype === 'scout';

  const scale = isBoss ? 1.38 : isHeavy ? 1.15 : isScout ? 0.96 : 1.0;

  const uniformColor = isBoss
    ? 0x1d1c20
    : isHeavy
      ? 0x2c3035
      : isSniper
        ? 0x2b362b
        : isScout
          ? 0x3b352c
          : 0x343b30;

  const armorColor = isBoss
    ? 0x3b2a29
    : isHeavy
      ? 0x4b5156
      : isSniper
        ? 0x3e4d3a
        : 0x272b28;

  const visorColor = isBoss
    ? 0xff3b2f
    : isSniper
      ? 0xff9a2e
      : isHeavy
        ? 0xff5533
        : 0xe64c3c;

  const uniformMat = new THREE.MeshStandardMaterial({
    color: uniformColor,
    roughness: 0.85,
    metalness: 0.08,
    map: isSniper ? tex.camo : undefined,
  });

  const armorMat = new THREE.MeshStandardMaterial({
    color: armorColor,
    roughness: 0.42,
    metalness: 0.52,
  });

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x1f2224,
    roughness: 0.28,
    metalness: 0.82,
  });

  const visorMat = new THREE.MeshStandardMaterial({
    color: visorColor,
    emissive: visorColor,
    emissiveIntensity: isBoss ? 2.4 : 1.4,
    roughness: 0.2,
    metalness: 0.3,
  });

  const hitFlashMaterials = [uniformMat, armorMat];

  // Legs (pivoted at hip y = 0.88)
  const legGeo = new THREE.BoxGeometry(0.18, 0.72, 0.2);
  const bootGeo = new THREE.BoxGeometry(0.19, 0.16, 0.28);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.14, 0.86, 0);
  const lThigh = new THREE.Mesh(legGeo, uniformMat);
  lThigh.position.y = -0.36;
  lThigh.castShadow = true;
  const lBoot = new THREE.Mesh(bootGeo, metalMat);
  lBoot.position.set(0, -0.78, 0.04);
  leftLeg.add(lThigh, lBoot);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.14, 0.86, 0);
  const rThigh = new THREE.Mesh(legGeo, uniformMat);
  rThigh.position.y = -0.36;
  rThigh.castShadow = true;
  const rBoot = new THREE.Mesh(bootGeo, metalMat);
  rBoot.position.set(0, -0.78, 0.04);
  rightLeg.add(rThigh, rBoot);

  // Torso & tactical plate carrier
  const torsoW = isHeavy ? 0.54 : 0.44;
  const bodyMesh = new THREE.Mesh(
    new THREE.BoxGeometry(torsoW, 0.62, 0.28),
    uniformMat
  );
  bodyMesh.position.y = 1.18;
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;

  const vestMesh = new THREE.Mesh(
    new THREE.BoxGeometry(torsoW + 0.04, 0.46, 0.32),
    armorMat
  );
  vestMesh.position.y = 1.2;
  vestMesh.castShadow = true;

  const packMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.34, 0.14),
    uniformMat
  );
  packMesh.position.set(0, 1.24, -0.2);

  // Boss glowing chest core & armored pauldrons
  if (isBoss) {
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.06), visorMat);
    core.position.set(0, 1.26, 0.17);
    group.add(core);
  }
  if (isHeavy) {
    const pGeo = new THREE.BoxGeometry(0.22, 0.18, 0.3);
    const pl = new THREE.Mesh(pGeo, armorMat);
    pl.position.set(-torsoW * 0.5 - 0.06, 1.4, 0);
    const pr = new THREE.Mesh(pGeo, armorMat);
    pr.position.set(torsoW * 0.5 + 0.06, 1.4, 0);
    group.add(pl, pr);
  }

  // Head + tactical helmet + visor
  const head = new THREE.Group();
  head.position.set(0, 1.56, 0);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.25, 0.25), uniformMat);
  skull.position.y = 0.12;
  skull.castShadow = true;
  const helmet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.17, 0.14, 10),
    armorMat
  );
  helmet.position.y = 0.22;
  helmet.castShadow = true;
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.06), visorMat);
  visor.position.set(0, 0.14, 0.12);
  head.add(skull, helmet, visor);

  // Arms & weapon
  const leftArm = new THREE.Group();
  leftArm.position.set(-torsoW * 0.5 - 0.08, 1.4, 0);
  const lArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.54, 0.14), uniformMat);
  lArmMesh.position.set(0.02, -0.2, 0.16);
  lArmMesh.rotation.x = -Math.PI * 0.35;
  leftArm.add(lArmMesh);

  const rightArm = new THREE.Group();
  rightArm.position.set(torsoW * 0.5 + 0.08, 1.4, 0);
  const rArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.54, 0.14), uniformMat);
  rArmMesh.position.set(-0.04, -0.18, 0.18);
  rArmMesh.rotation.x = -Math.PI * 0.42;
  rightArm.add(rArmMesh);

  // Rifle attached to right arm
  const gunLen = isSniper ? 1.05 : isBoss ? 0.92 : 0.72;
  const gun = new THREE.Group();
  gun.position.set(-0.1, -0.14, 0.42);
  const gunBody = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, gunLen * 0.6), metalMat);
  const gunBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.022, gunLen * 0.55, 8),
    metalMat
  );
  gunBarrel.rotation.x = Math.PI / 2;
  gunBarrel.position.set(0, 0.02, gunLen * 0.42);
  const gunMag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.08), armorMat);
  gunMag.position.set(0, -0.1, 0.05);
  const muzzleFlash = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 0.32),
    new THREE.MeshBasicMaterial({
      map: tex.muzzleGlow,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
  );
  muzzleFlash.position.set(0, 0.02, gunLen * 0.72);
  muzzleFlash.visible = false;
  gun.add(gunBody, gunBarrel, gunMag, muzzleFlash);
  rightArm.add(gun);

  // Ground contact shadow
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 1.1),
    new THREE.MeshBasicMaterial({
      map: tex.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.025;

  group.add(shadowPlane, leftLeg, rightLeg, bodyMesh, vestMesh, packMesh, head, leftArm, rightArm);
  group.scale.setScalar(scale);

  return {
    group,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    head,
    bodyMesh,
    visorMat,
    muzzleFlash,
    hitFlashMaterials,
    height: 1.88 * scale,
    headY: 1.66 * scale,
    headRadius: 0.24 * scale,
  };
}

export function createWeaponViewModel(
  id: WeaponId,
  tex: ProceduralTextureSet
): WeaponViewModel {
  const group = new THREE.Group();
  const pivotCenterZ = id === 'pistol' ? -0.14 : -0.26;
  const pivot = new THREE.Group();
  pivot.position.set(0, 0, pivotCenterZ);
  group.add(pivot);

  const body = new THREE.Group();
  body.position.set(0, 0, -pivotCenterZ);
  pivot.add(body);

  const receiverColor =
    id === 'battle' ? 0x4b4639 : id === 'sniper' ? 0x353f34 : id === 'shotgun' ? 0x26292c : 0x212426;
  const barrelColor = 0x16181a;
  const accentColor =
    id === 'smg' ? 0x5c6659 : id === 'pistol' ? 0x43484c : 0x363b3e;

  const recvMat = new THREE.MeshStandardMaterial({
    color: receiverColor,
    roughness: 0.42,
    metalness: 0.58,
  });
  const barrelMat = new THREE.MeshStandardMaterial({
    color: barrelColor,
    roughness: 0.24,
    metalness: 0.9,
  });
  const steelDetailMat = new THREE.MeshStandardMaterial({
    color: 0x626a70,
    roughness: 0.25,
    metalness: 0.88,
  });
  const gripMat = new THREE.MeshStandardMaterial({
    color: 0x1b1c1d,
    roughness: 0.92,
    metalness: 0.06,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.5,
    metalness: 0.35,
  });
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0x7fb069,
    emissive: 0x4b8f44,
    emissiveIntensity: 0.9,
    roughness: 0.12,
    metalness: 0.2,
    transparent: true,
    opacity: 0.72,
  });
  const redLensMat = new THREE.MeshStandardMaterial({
    color: 0xd9534f,
    emissive: 0x8f2424,
    emissiveIntensity: 0.75,
    roughness: 0.1,
    metalness: 0.25,
    transparent: true,
    opacity: 0.72,
  });

  // Dimensions tuned per weapon archetype
  const len =
    id === 'sniper' ? 0.92 : id === 'battle' ? 0.72 : id === 'shotgun' ? 0.7 : id === 'assault' ? 0.62 : id === 'smg' ? 0.42 : 0.26;
  const h = id === 'pistol' ? 0.065 : 0.085;
  const w = id === 'pistol' ? 0.044 : 0.062;

  // Main receiver
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(w, h, len * 0.58), recvMat);
  receiver.position.set(0, 0, -0.18);
  body.add(receiver);

  // Ejection port, bolt carrier & fire-selector details for 3D inspection depth
  const boltCarrier = new THREE.Mesh(new THREE.BoxGeometry(0.008, h * 0.34, len * 0.16), steelDetailMat);
  boltCarrier.position.set(w * 0.505, h * 0.14, -0.17);
  const selector = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.014, 0.028), steelDetailMat);
  selector.position.set(-w * 0.52, -h * 0.08, -0.06);
  selector.rotation.x = -0.35;
  const chargingHandle = new THREE.Mesh(new THREE.BoxGeometry(w * 0.65, 0.015, 0.022), barrelMat);
  chargingHandle.position.set(0, h * 0.44, -0.02);
  body.add(boltCarrier, selector, chargingHandle);

  // Upper picatinny rail & recoil notches
  if (id !== 'pistol') {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.52, 0.018, len * 0.56), barrelMat);
    rail.position.set(0, h * 0.56, -0.18);
    body.add(rail);
  }

  // Barrel + muzzle brake
  const barrelLen = len * (id === 'sniper' ? 0.75 : id === 'shotgun' ? 0.64 : 0.55);
  const barrelR = id === 'shotgun' ? 0.022 : id === 'sniper' ? 0.016 : 0.013;
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(barrelR, barrelR * 1.1, barrelLen, 12),
    barrelMat
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, h * 0.12, -0.18 - len * 0.25 - barrelLen * 0.3);
  body.add(barrel);

  // Handguard / shroud + side M-LOK detail strips
  if (id !== 'pistol') {
    const shroud = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.88, h * 0.76, barrelLen * 0.62),
      accentMat
    );
    shroud.position.set(0, h * 0.06, -0.34);
    const underRail = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.42, 0.012, barrelLen * 0.48),
      barrelMat
    );
    underRail.position.set(0, -h * 0.38, -0.34);
    body.add(shroud, underRail);
  }

  // Muzzle tip & brake
  const muzzleZ = -0.18 - len * 0.25 - barrelLen * 0.82;
  const brake = new THREE.Mesh(
    new THREE.CylinderGeometry(barrelR * 1.45, barrelR * 1.45, 0.05, 10),
    barrelMat
  );
  brake.rotation.x = Math.PI / 2;
  brake.position.set(0, h * 0.12, muzzleZ + 0.02);
  body.add(brake);

  // Suppressor attachment group (toggled via loadout.suppressor)
  const suppLen = id === 'pistol' ? 0.14 : 0.19;
  const suppR = id === 'shotgun' ? barrelR * 1.6 : barrelR * 1.85;
  const suppressorGroup = new THREE.Group();
  const suppTube = new THREE.Mesh(new THREE.CylinderGeometry(suppR, suppR, suppLen, 14), barrelMat);
  suppTube.rotation.x = Math.PI / 2;
  suppTube.position.set(0, h * 0.12, muzzleZ - suppLen * 0.5 + 0.01);
  const suppRingRear = new THREE.Mesh(new THREE.CylinderGeometry(suppR * 1.07, suppR * 1.07, 0.022, 14), steelDetailMat);
  suppRingRear.rotation.x = Math.PI / 2;
  suppRingRear.position.set(0, h * 0.12, muzzleZ - 0.01);
  const suppRingFront = new THREE.Mesh(new THREE.CylinderGeometry(suppR * 1.05, suppR * 1.05, 0.018, 14), steelDetailMat);
  suppRingFront.rotation.x = Math.PI / 2;
  suppRingFront.position.set(0, h * 0.12, muzzleZ - suppLen + 0.025);
  suppressorGroup.add(suppTube, suppRingRear, suppRingFront);
  suppressorGroup.visible = false;
  body.add(suppressorGroup);

  // Magazine
  if (id !== 'shotgun') {
    const magH = id === 'smg' ? 0.19 : id === 'pistol' ? 0.11 : id === 'battle' ? 0.15 : 0.16;
    const mag = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, magH, 0.058), gripMat);
    mag.position.set(0, -magH * 0.55 - 0.02, id === 'pistol' ? -0.09 : -0.2);
    mag.rotation.x = id === 'pistol' ? 0.16 : 0.12;
    const magPlate = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 0.016, 0.064), steelDetailMat);
    magPlate.position.set(0, -magH * 1.05 - 0.02, (id === 'pistol' ? -0.09 : -0.2) - 0.01);
    magPlate.rotation.x = mag.rotation.x;
    body.add(mag, magPlate);
  } else {
    // Under-barrel tube magazine & pump forend
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.38, 10), barrelMat);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, -0.028, -0.44);
    const pump = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.055, 0.17), gripMat);
    pump.position.set(0, -0.032, -0.42);
    body.add(tube, pump);
  }

  // Pistol grip & trigger guard
  const grip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 0.13, 0.055), gripMat);
  grip.position.set(0, -0.075, -0.02);
  grip.rotation.x = 0.24;
  const triggerGuard = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.032, 0.058), barrelMat);
  triggerGuard.position.set(0, -0.048, -0.09);
  body.add(grip, triggerGuard);

  // Stock
  if (id !== 'pistol') {
    const stock = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.088, 0.22), accentMat);
    stock.position.set(0, -0.008, 0.12);
    const buttPad = new THREE.Mesh(new THREE.BoxGeometry(w * 0.76, 0.096, 0.025), gripMat);
    buttPad.position.set(0, -0.008, 0.228);
    body.add(stock, buttPad);
  }

  // Modular Optics (Iron / Red Dot / Holo / 2x Tactical ACOG + Sniper Scope)
  const opticGroups: Record<OpticId, THREE.Group> = {
    iron: new THREE.Group(),
    red_dot: new THREE.Group(),
    holo: new THREE.Group(),
    acog: new THREE.Group(),
  };

  if (id === 'sniper') {
    // Dedicated precision rifle scope stays standard, plus windage dials
    const scopeGroup = new THREE.Group();
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.26, 14), barrelMat);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, h * 0.98, -0.18);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.022, 12), lensMat);
    lens.position.set(0, h * 0.98, -0.048);
    const turretTop = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.022, 10), steelDetailMat);
    turretTop.position.set(0, h * 1.24, -0.18);
    const mountF = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.032, 0.026), steelDetailMat);
    mountF.position.set(0, h * 0.72, -0.25);
    const mountR = mountF.clone();
    mountR.position.z = -0.11;
    scopeGroup.add(scope, lens, turretTop, mountF, mountR);
    body.add(scopeGroup);
  } else {
    // Iron sights
    const front = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.024, 0.012), barrelMat);
    front.position.set(0, h * 0.7, muzzleZ + 0.06);
    const rear = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.02, 0.016), barrelMat);
    rear.position.set(0, h * 0.68, -0.05);
    opticGroups.iron.add(front, rear);

    // Red dot sight
    const rdBase = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.036, 0.075), barrelMat);
    rdBase.position.set(0, h * 0.84, -0.14);
    const rdGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.032, 0.026), redLensMat);
    rdGlass.position.set(0, h * 0.84, -0.1);
    const rdDot = new THREE.Mesh(new THREE.CircleGeometry(0.003, 6), new THREE.MeshBasicMaterial({ color: 0xff4b4b }));
    rdDot.position.set(0, h * 0.84, -0.098);
    opticGroups.red_dot.add(rdBase, rdGlass, rdDot);

    // Holographic sight
    const holoHood = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.046, 0.09), accentMat);
    holoHood.position.set(0, h * 0.88, -0.14);
    const holoGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.042, 0.034), lensMat);
    holoGlass.position.set(0, h * 0.88, -0.092);
    const holoDot = new THREE.Mesh(new THREE.RingGeometry(0.004, 0.006, 12), new THREE.MeshBasicMaterial({ color: 0x99f06a }));
    holoDot.position.set(0, h * 0.88, -0.09);
    opticGroups.holo.add(holoHood, holoGlass, holoDot);

    // 2x Tactical ACOG prism scope
    const acogTube = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.145, 12), barrelMat);
    acogTube.rotation.x = Math.PI / 2;
    acogTube.position.set(0, h * 0.94, -0.14);
    const acogFiber = new THREE.Mesh(
      new THREE.CylinderGeometry(0.005, 0.005, 0.09, 8),
      new THREE.MeshBasicMaterial({ color: 0x6ee08d })
    );
    acogFiber.rotation.x = Math.PI / 2;
    acogFiber.position.set(0, h * 1.24, -0.14);
    const acogLens = new THREE.Mesh(new THREE.CircleGeometry(0.02, 12), lensMat);
    acogLens.position.set(0, h * 0.94, -0.066);
    opticGroups.acog.add(acogTube, acogFiber, acogLens);

    (Object.keys(opticGroups) as OpticId[]).forEach((k) => {
      opticGroups[k].visible = false;
      body.add(opticGroups[k]);
    });
    const defaultOptic: OpticId = id === 'assault' || id === 'battle' || id === 'smg' ? 'red_dot' : 'iron';
    opticGroups[defaultOptic].visible = true;
  }

  // Left support hand glove
  if (id !== 'pistol') {
    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.062, 0.095), gripMat);
    glove.position.set(-0.025, -0.038, -0.34);
    body.add(glove);
  }

  // Muzzle tip locator + dynamic flash billboard + point light
  const baseMuzzleZ = muzzleZ - 0.03;
  const suppMuzzleZ = muzzleZ - suppLen - 0.015;
  const muzzleTip = new THREE.Object3D();
  muzzleTip.position.set(0, h * 0.12, baseMuzzleZ);
  body.add(muzzleTip);

  const flashMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(id === 'shotgun' ? 0.36 : 0.24, id === 'shotgun' ? 0.36 : 0.24),
    new THREE.MeshBasicMaterial({
      map: tex.muzzleGlow,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
  );
  flashMesh.position.copy(muzzleTip.position);
  flashMesh.visible = false;
  body.add(flashMesh);

  const flashLight = new THREE.PointLight(0xffb44d, 0, 9, 2);
  flashLight.position.copy(muzzleTip.position);
  body.add(flashLight);

  const setAttachments = (suppressor: boolean, optic: OpticId) => {
    suppressorGroup.visible = suppressor;
    const mz = suppressor ? suppMuzzleZ : baseMuzzleZ;
    muzzleTip.position.z = mz;
    flashMesh.position.z = mz;
    flashMesh.scale.setScalar(suppressor ? 0.5 : 1.0);
    flashLight.position.z = mz;
    if (id !== 'sniper') {
      (Object.keys(opticGroups) as OpticId[]).forEach((k) => {
        opticGroups[k].visible = k === optic;
      });
    }
  };

  return { group, pivot, muzzleTip, flashMesh, flashLight, setAttachments };
}

export function createVehicleModel(tex: ProceduralTextureSet, bodyColor = 0x3b4437): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: 0.62,
    metalness: 0.28,
    map: tex.steelPanel,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d1f,
    roughness: 0.85,
    metalness: 0.2,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1d2c36,
    roughness: 0.12,
    metalness: 0.75,
  });
  const lightMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a8,
    emissive: 0xffc864,
    emissiveIntensity: 1.4,
  });

  // Lower hull
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.95, 4.9), bodyMat);
  hull.position.y = 1.02;
  hull.castShadow = true;
  hull.receiveShadow = true;
  g.add(hull);

  // Armored cab
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.88, 2.7), bodyMat);
  cab.position.set(0, 1.88, 0.1);
  cab.castShadow = true;
  g.add(cab);

  // Windshield
  const shield = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.52, 0.08), glassMat);
  shield.position.set(0, 1.88, 1.46);
  g.add(shield);

  // Bumper & headlights
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.34, 0.32), darkMat);
  bumper.position.set(0, 0.72, 2.52);
  const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), lightMat);
  hl.position.set(-0.82, 1.05, 2.48);
  const hr = hl.clone();
  hr.position.x = 0.82;
  g.add(bumper, hl, hr);

  // Roof turret ring
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.58, 0.22, 12), darkMat);
  ring.position.set(0, 2.42, 0);
  g.add(ring);

  // 4 Heavy wheels
  const wheelGeo = new THREE.CylinderGeometry(0.54, 0.54, 0.42, 12);
  const hubGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.45, 8);
  const wheelPositions: [number, number][] = [
    [-1.25, 1.48],
    [1.25, 1.48],
    [-1.25, -1.48],
    [1.25, -1.48],
  ];
  wheelPositions.forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wheelGeo, darkMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.54, wz);
    w.castShadow = true;
    const h = new THREE.Mesh(hubGeo, bodyMat);
    h.rotation.z = Math.PI / 2;
    h.position.set(wx, 0.54, wz);
    g.add(w, h);
  });

  return g;
}

function createGableRoofMesh(
  width: number,
  depth: number,
  peakHeight: number,
  mat: THREE.Material
): THREE.Mesh {
  const shape = new THREE.Shape();
  const hw = width * 0.5;
  shape.moveTo(-hw, 0);
  shape.lineTo(0, peakHeight);
  shape.lineTo(hw, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    steps: 1,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = true;
  return mesh;
}

export function createBuildingModel(
  w: number,
  h: number,
  d: number,
  color: string,
  tex: ProceduralTextureSet,
  variant: BuildingArchetype = 'generic'
): THREE.LOD {
  const lod = new THREE.LOD();
  lod.frustumCulled = true;
  lod.userData.isExteriorOnly = true;
  lod.userData.buildingVariant = variant;

  const isHouse = variant === 'house';
  const isWarehouse = variant === 'warehouse';
  const isGarage = variant === 'garage';
  const isBarracks = variant === 'barracks';
  const isCheckpoint = variant === 'checkpoint';
  const isCommand = variant === 'command' || variant === 'bunker';

  const wallMat = new THREE.MeshStandardMaterial({
    color,
    map: isWarehouse || isBarracks ? tex.corrugated : tex.concrete,
    bumpMap: tex.concreteBump,
    bumpScale: isHouse ? 0.1 : 0.06,
    roughness: isWarehouse ? 0.56 : 0.88,
    metalness: isWarehouse ? 0.36 : 0.08,
  });
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x2c3033,
    map: tex.concrete,
    roughness: 0.92,
    metalness: 0.06,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: isHouse ? 0x3b2f26 : 0x24292e,
    roughness: isHouse ? 0.86 : 0.52,
    metalness: isHouse ? 0.08 : 0.48,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: isHouse ? 0x452f28 : isWarehouse ? 0x333c45 : 0x282d30,
    map: isWarehouse || isBarracks ? tex.corrugated : tex.steelPanel,
    roughness: isHouse ? 0.84 : 0.54,
    metalness: isHouse ? 0.12 : 0.45,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x131d24,
    roughness: 0.16,
    metalness: 0.82,
  });
  const shutterMat = new THREE.MeshStandardMaterial({
    color: 0x47525c,
    map: tex.corrugated,
    roughness: 0.45,
    metalness: 0.62,
  });
  const doorMat = new THREE.MeshStandardMaterial({
    color: isHouse ? 0x4d3929 : 0x343d44,
    map: isHouse ? tex.woodCrate : tex.steelPanel,
    roughness: isHouse ? 0.82 : 0.42,
    metalness: isHouse ? 0.08 : 0.58,
  });

  // --- LOD 0: Detailed Exterior Structure (no interior rooms/furniture) ---
  const hi = new THREE.Group();

  // Concrete foundation plinth
  const plinthH = 0.28;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, plinthH, d + 0.24), plinthMat);
  plinth.position.y = plinthH * 0.5;
  plinth.receiveShadow = true;
  hi.add(plinth);

  // Main exterior solid mass
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  hi.add(body);

  // Roof architecture per building type
  if (isHouse) {
    const peak = Math.min(2.4, Math.max(1.2, Math.min(w, d) * 0.24));
    const gable = createGableRoofMesh(w + 0.7, d + 0.7, peak, roofMat);
    gable.position.y = h;
    gable.castShadow = true;
    gable.receiveShadow = true;
    hi.add(gable);

    // Brick/concrete chimney stack
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.75, peak + 0.9, 0.75), plinthMat);
    chim.position.set(w * 0.26, h + peak * 0.55, -d * 0.22);
    hi.add(chim);
  } else if (isWarehouse) {
    const peak = Math.min(1.6, Math.max(0.8, w * 0.12));
    const gable = createGableRoofMesh(w + 0.55, d + 0.55, peak, roofMat);
    gable.position.y = h;
    gable.castShadow = true;
    gable.receiveShadow = true;
    hi.add(gable);

    // Roof ridge vents
    [-d * 0.22, d * 0.22].forEach((vz) => {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 1.4), trimMat);
      vent.position.set(0, h + peak + 0.12, vz);
      hi.add(vent);
    });
  } else {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.55, 0.38, d + 0.55), roofMat);
    roof.position.y = h + 0.18;
    roof.castShadow = true;
    roof.receiveShadow = true;
    hi.add(roof);

    if (isCommand) {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(w * 0.76, 0.48, d * 0.76), plinthMat);
      parapet.position.y = h + 0.58;
      const dishBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 0.9, 8), trimMat);
      dishBase.position.set(-w * 0.22, h + 1.0, -d * 0.16);
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.25, 0.38, 12), shutterMat);
      dish.position.set(-w * 0.22, h + 1.55, -d * 0.16);
      dish.rotation.x = Math.PI * 0.34;
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 2.4, 6), trimMat);
      ant.position.set(w * 0.28, h + 1.5, -d * 0.24);
      hi.add(parapet, dishBase, dish, ant);
    } else if (isCheckpoint) {
      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xf2a63a })
      );
      beacon.position.set(0, h + 0.56, d * 0.25);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.8, 6), trimMat);
      mast.position.set(-w * 0.3, h + 1.15, -d * 0.25);
      hi.add(beacon, mast);
    } else {
      const hvac = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(2.2, w * 0.28), 0.68, Math.min(1.6, d * 0.26)),
        trimMat
      );
      hvac.position.set(w * 0.18, h + 0.68, -d * 0.12);
      hi.add(hvac);
      if (isBarracks || isGarage) {
        const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.85, 8), trimMat);
        vent.position.set(-w * 0.24, h + 0.72, d * 0.15);
        hi.add(vent);
      }
    }
  }

  // Facade architectural details (sealed exterior doors, rolling shutters, recessed windows)
  if (isGarage || isWarehouse) {
    const bayCount = w >= 12 ? 2 : 1;
    const bayW = Math.min(isWarehouse ? 4.4 : 3.6, (w - 1.6) / bayCount - 0.5);
    const bayH = Math.min(h * 0.74, isWarehouse ? 3.8 : 3.1);
    const hazardFrameMat = new THREE.MeshStandardMaterial({
      map: tex.hazard,
      color: 0xd1a134,
      roughness: 0.55,
      metalness: 0.35,
    });
    for (let b = 0; b < bayCount; b++) {
      const bx = bayCount === 1 ? 0 : (b - 0.5) * (bayW + 1.1);
      const shutter = new THREE.Mesh(new THREE.BoxGeometry(bayW, bayH, 0.14), shutterMat);
      shutter.position.set(bx, plinthH + bayH * 0.5, d * 0.5 + 0.04);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(bayW + 0.45, 0.26, 0.24), hazardFrameMat);
      lintel.position.set(bx, plinthH + bayH + 0.12, d * 0.5 + 0.08);
      hi.add(shutter, lintel);
      if (isWarehouse) {
        const backShutter = shutter.clone();
        backShutter.position.z = -d * 0.5 - 0.04;
        hi.add(backShutter);
      }
    }
  } else {
    // Sealed exterior door + protective awning on front face
    const doorW = isCommand ? 2.0 : 1.45;
    const doorH = Math.min(2.45, h * 0.68);
    const doorX = isCheckpoint ? 0 : -w * 0.22;
    const door = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.14), doorMat);
    door.position.set(doorX, plinthH + doorH * 0.5, d * 0.5 + 0.04);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.28, doorH + 0.16, 0.18), trimMat);
    frame.position.set(doorX, plinthH + doorH * 0.5 + 0.04, d * 0.5 + 0.01);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.7, 0.16, 0.75), trimMat);
    awning.position.set(doorX, plinthH + doorH + 0.22, d * 0.5 + 0.35);
    hi.add(frame, door, awning);
  }

  // Command corner pilasters
  if (isCommand) {
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.55, h + 0.15, 0.55), plinthMat);
      pilaster.position.set(sx * (w * 0.5 - 0.12), h * 0.5, sz * (d * 0.5 - 0.12));
      hi.add(pilaster);
    });
  }

  // Recessed armored or shuttered exterior window bands
  const rows = isWarehouse ? 1 : Math.max(1, Math.floor(h / 4));
  for (let r = 0; r < rows; r++) {
    const wy = isWarehouse ? h - 1.15 : 1.9 + r * 3.4;
    if (wy > h - 0.75) continue;
    const winW = isCheckpoint ? w * 0.76 : isBarracks ? w * 0.72 : w * 0.54;
    const winH = isCheckpoint ? 0.95 : isWarehouse ? 0.65 : 0.92;
    const winX = !isGarage && !isWarehouse && !isCheckpoint && r === 0 ? w * 0.16 : 0;

    const winF = new THREE.Mesh(new THREE.BoxGeometry(winW, winH, 0.12), windowMat);
    winF.position.set(winX, wy, d * 0.5 + 0.03);
    const sillF = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.22, 0.12, 0.2), trimMat);
    sillF.position.set(winX, wy - winH * 0.5 - 0.04, d * 0.5 + 0.05);
    hi.add(winF, sillF);

    if (!isGarage) {
      const winB = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, winH, 0.12), windowMat);
      winB.position.set(0, wy, -d * 0.5 - 0.03);
      hi.add(winB);
    }

    if (d >= 6 && (isBarracks || isHouse || isCommand || isCheckpoint)) {
      const sideW = d * 0.52;
      const winL = new THREE.Mesh(new THREE.BoxGeometry(0.12, winH, sideW), windowMat);
      winL.position.set(-w * 0.5 - 0.03, wy, 0);
      const winR = winL.clone();
      winR.position.x = w * 0.5 + 0.03;
      hi.add(winL, winR);
    }
  }

  // Boarded timber planks on abandoned houses for weathered detail
  if (isHouse) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, 0.18, 0.16), doorMat);
    plank.position.set(w * 0.16, 1.9, d * 0.5 + 0.07);
    plank.rotation.z = 0.22;
    hi.add(plank);
  }

  hi.traverse((obj) => {
    obj.frustumCulled = true;
  });

  // --- LOD 1: Low-poly Distant Exterior Silhouette (58m+) ---
  const lo = new THREE.Group();
  const loBody = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  loBody.position.y = h * 0.5;
  loBody.receiveShadow = true;
  lo.add(loBody);
  const loRoof = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.45, isHouse ? 0.9 : 0.36, d + 0.45),
    roofMat
  );
  loRoof.position.y = h + (isHouse ? 0.45 : 0.18);
  lo.add(loRoof);
  lo.traverse((obj) => {
    obj.frustumCulled = true;
  });

  lod.addLevel(hi, 0);
  lod.addLevel(lo, 58);
  return lod;
}

export function createWatchtowerModel(w: number, h: number, tex: ProceduralTextureSet): THREE.LOD {
  const lod = new THREE.LOD();
  lod.frustumCulled = true;

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x3b4042,
    roughness: 0.55,
    metalness: 0.55,
    map: tex.steelPanel,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x624d34,
    roughness: 0.9,
    metalness: 0.05,
    map: tex.woodCrate,
  });

  const deckY = h - 2.4;
  const legOff = w * 0.42;

  // LOD 0: Full steel scaffold, braces, deck, guardrails, roof & searchlight box
  const hi = new THREE.Group();
  [
    [-legOff, -legOff],
    [legOff, -legOff],
    [-legOff, legOff],
    [legOff, legOff],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.28, deckY, 0.28), metalMat);
    leg.position.set(lx, deckY * 0.5, lz);
    leg.castShadow = true;
    hi.add(leg);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.3, 0.18), metalMat);
    post.position.set(lx, deckY + 1.2, lz);
    hi.add(post);
  });

  const brace = new THREE.Mesh(new THREE.BoxGeometry(w * 0.95, 0.18, 0.18), metalMat);
  brace.position.set(0, deckY * 0.5, legOff);
  const brace2 = brace.clone();
  brace2.position.z = -legOff;
  hi.add(brace, brace2);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.3, w + 0.5), woodMat);
  deck.position.y = deckY;
  deck.castShadow = true;
  deck.receiveShadow = true;
  const rail = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 1.0, w + 0.5), woodMat);
  rail.position.y = deckY + 0.6;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.85, 0.26, w + 0.85), metalMat);
  roof.position.y = h;
  roof.castShadow = true;
  const lamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.28, 0.35),
    new THREE.MeshBasicMaterial({ color: 0xffdf9e })
  );
  lamp.position.set(0, h - 0.32, w * 0.45);
  hi.add(deck, rail, roof, lamp);
  hi.traverse((obj) => {
    obj.frustumCulled = true;
  });

  // LOD 1: Distant silhouette (56m+)
  const lo = new THREE.Group();
  const loTower = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, deckY, w * 0.72), metalMat);
  loTower.position.y = deckY * 0.5;
  const loCabin = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 2.4, w + 0.5), woodMat);
  loCabin.position.y = deckY + 1.2;
  const loRoof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.85, 0.28, w + 0.85), metalMat);
  loRoof.position.y = h;
  lo.add(loTower, loCabin, loRoof);
  lo.traverse((obj) => {
    obj.frustumCulled = true;
  });

  lod.addLevel(hi, 0);
  lod.addLevel(lo, 56);
  return lod;
}

export function createContainerModel(color: string, tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color,
    map: tex.corrugated,
    roughness: 0.6,
    metalness: 0.45,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x222629,
    roughness: 0.4,
    metalness: 0.72,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.65, 6.4), mat);
  body.position.y = 1.325;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Corner vertical frames
  [-1.26, 1.26].forEach((x) => {
    [-3.16, 3.16].forEach((z) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.7, 0.16), trimMat);
      bar.position.set(x, 1.35, z);
      g.add(bar);
    });
  });

  return g;
}

export function createBarrelModel(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xb3362b,
    roughness: 0.42,
    metalness: 0.45,
  });
  const bandMat = new THREE.MeshStandardMaterial({
    color: 0x202224,
    map: tex.hazard,
    roughness: 0.6,
    metalness: 0.35,
  });
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.25, 14), redMat);
  cyl.position.y = 0.625;
  cyl.castShadow = true;
  cyl.receiveShadow = true;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.435, 0.435, 0.22, 14), bandMat);
  band.position.y = 0.78;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 8), bandMat);
  cap.position.set(0.18, 1.26, 0);
  g.add(cyl, band, cap);
  return g;
}

export function createCrateModel(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    map: tex.woodCrate,
    roughness: 0.85,
    metalness: 0.05,
  });
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.18, 1.18), mat);
  box.position.y = 0.59;
  box.castShadow = true;
  box.receiveShadow = true;
  g.add(box);
  return g;
}

export function createRadarDishModel(h: number, tex: ProceduralTextureSet): { group: THREE.Group; dish: THREE.Group } {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x586066,
    map: tex.steelPanel,
    roughness: 0.48,
    metalness: 0.65,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xc97b32,
    roughness: 0.4,
    metalness: 0.35,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, h * 0.65, 8), steelMat);
  base.position.y = h * 0.325;
  base.castShadow = true;
  group.add(base);

  const dish = new THREE.Group();
  dish.position.y = h * 0.78;
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 0.55, 0.7, 14), steelMat);
  bowl.rotation.x = Math.PI * 0.38;
  bowl.castShadow = true;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.6, 8), accentMat);
  mast.position.set(0, 0.6, 0.7);
  mast.rotation.x = Math.PI * 0.38;
  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff4c3b })
  );
  beacon.position.set(0, 1.2, 1.15);
  dish.add(bowl, mast, beacon);
  group.add(dish);
  return { group, dish };
}

export function createObjectiveProp(
  type: 'intel' | 'disable' | 'activate' | 'destroy' | 'rescue' | 'defend' | 'boss' | 'extract',
  tex: ProceduralTextureSet
): { group: THREE.Group; glowMesh: THREE.Mesh; ringMesh: THREE.Mesh } {
  const group = new THREE.Group();
  const color =
    type === 'extract'
      ? 0x8dc46a
      : type === 'destroy'
        ? 0xe85a47
        : type === 'rescue'
          ? 0x5ab8e8
          : 0xf2b544;

  const baseMat = new THREE.MeshStandardMaterial({
    color: type === 'destroy' ? 0x6b2f28 : 0x262d2f,
    map: type === 'destroy' ? tex.hazard : tex.steelPanel,
    roughness: 0.45,
    metalness: 0.58,
  });

  const glowMat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 1.9,
    roughness: 0.2,
    metalness: 0.1,
  });

  let glowMesh: THREE.Mesh;
  if (type === 'destroy') {
    const tank = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 2.6), baseMat);
    tank.position.y = 1.1;
    tank.castShadow = true;
    glowMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.45, 12), glowMat);
    glowMesh.position.y = 2.55;
    group.add(tank, glowMesh);
  } else if (type === 'extract') {
    glowMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 3.6, 10), glowMat);
    glowMesh.position.y = 1.8;
    glowMesh.material = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    group.add(glowMesh);
  } else if (type === 'rescue') {
    const torso = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.72, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x3b6380, roughness: 0.8 })
    );
    torso.position.y = 0.65;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xc29e84, roughness: 0.75 })
    );
    head.position.y = 1.18;
    glowMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), glowMat);
    glowMesh.position.y = 1.85;
    group.add(torso, head, glowMesh);
  } else {
    // Tactical terminal / intel pedestal
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.35, 0.72), baseMat);
    stand.position.y = 0.675;
    stand.castShadow = true;
    glowMesh = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.14), glowMat);
    glowMesh.position.set(0, 1.48, 0.18);
    glowMesh.rotation.x = -0.35;
    group.add(stand, glowMesh);
  }

  // Ground tactical ring
  const ringMesh = new THREE.Mesh(
    new THREE.RingGeometry(type === 'extract' ? 2.6 : 1.05, type === 'extract' ? 3.1 : 1.35, 24),
    new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.06;
  group.add(ringMesh);

  return { group, glowMesh, ringMesh };
}

export function createGrenadeModel(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x45523b,
    roughness: 0.68,
    metalness: 0.25,
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0x26292b,
    roughness: 0.35,
    metalness: 0.78,
  });
  const bandMat = new THREE.MeshStandardMaterial({
    color: 0xe6b83f,
    roughness: 0.45,
    metalness: 0.3,
  });
  const pinMat = new THREE.MeshStandardMaterial({
    color: 0xc2c8cc,
    roughness: 0.2,
    metalness: 0.92,
  });

  // Main M67-style ovoid fragmentation shell
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), bodyMat);
  shell.scale.set(1, 1.18, 1);
  shell.castShadow = true;
  g.add(shell);

  // Frag band around waist
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.107, 0.107, 0.026, 14), bandMat);
  band.position.y = 0.015;
  g.add(band);

  // Fuse neck collar
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, 0.055, 10), collarMat);
  neck.position.y = 0.135;
  g.add(neck);

  // Top striker housing
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.038, 0.055), collarMat);
  cap.position.y = 0.17;
  g.add(cap);

  // Safety spoon lever curving down side
  const spoon = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.14, 0.016), pinMat);
  spoon.position.set(0.062, 0.1, 0);
  spoon.rotation.z = -0.35;
  g.add(spoon);

  // Pull ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0045, 6, 14), pinMat);
  ring.position.set(-0.042, 0.165, 0.012);
  ring.rotation.y = Math.PI * 0.25;
  ring.name = 'pinRing';
  g.add(ring);

  return g;
}

export interface GrenadeViewModel {
  group: THREE.Group;
  grenade: THREE.Group;
  pinRing: THREE.Object3D | null;
}

export function createGrenadeViewModel(): GrenadeViewModel {
  const group = new THREE.Group();
  const gloveMat = new THREE.MeshStandardMaterial({
    color: 0x1d2022,
    roughness: 0.9,
    metalness: 0.08,
  });
  const cuffMat = new THREE.MeshStandardMaterial({
    color: 0x353b31,
    roughness: 0.85,
    metalness: 0.05,
  });

  // Forearm + tactical glove
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.085, 0.34), cuffMat);
  arm.position.set(0.05, -0.1, 0.14);
  arm.rotation.x = 0.32;
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.12), gloveMat);
  hand.position.set(0, -0.04, -0.01);

  const grenade = createGrenadeModel();
  grenade.scale.setScalar(0.92);
  grenade.position.set(-0.01, 0.045, -0.03);
  grenade.rotation.y = 0.4;

  const pinRing = grenade.getObjectByName('pinRing') ?? null;

  group.add(arm, hand, grenade);
  group.visible = false;
  return { group, grenade, pinRing };
}

export function createGrenadeInspectModel(): THREE.Group {
  const g = new THREE.Group();
  const model = createGrenadeModel();
  model.scale.setScalar(0.85);
  model.position.set(0, -0.03, 0);
  g.add(model);
  g.visible = false;
  return g;
}

export function createMedkitInspectModel(): THREE.Group {
  const g = new THREE.Group();
  const caseMat = new THREE.MeshStandardMaterial({
    color: 0xd9e0db,
    roughness: 0.4,
    metalness: 0.22,
  });
  const oliveMat = new THREE.MeshStandardMaterial({
    color: 0x354035,
    roughness: 0.72,
    metalness: 0.14,
  });
  const crossMat = new THREE.MeshStandardMaterial({
    color: 0xde564b,
    emissive: 0x992820,
    emissiveIntensity: 0.45,
    roughness: 0.32,
    metalness: 0.1,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x262b2d,
    roughness: 0.28,
    metalness: 0.85,
  });

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.11, 0.14), caseMat);
  const lidSeam = new THREE.Mesh(new THREE.BoxGeometry(0.194, 0.012, 0.144), oliveMat);
  lidSeam.position.y = 0.015;
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.012, 0.026), crossMat);
  crossH.position.set(0, 0.058, 0);
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.012, 0.08), crossMat);
  crossV.position.set(0, 0.058, 0);
  const fCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.018, 0.01), crossMat);
  fCrossH.position.set(0, -0.006, 0.072);
  const fCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.05, 0.01), crossMat);
  fCrossV.position.set(0, -0.006, 0.072);
  const latchL = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.036, 0.014), metalMat);
  latchL.position.set(-0.056, 0.018, 0.072);
  const latchR = latchL.clone();
  latchR.position.x = 0.056;
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.016, 0.018), metalMat);
  handle.position.set(0, 0.008, -0.078);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.116, 0.148), oliveMat);
  strap.position.set(0.055, 0, 0);

  g.add(box, lidSeam, crossH, crossV, fCrossH, fCrossV, latchL, latchR, handle, strap);
  g.visible = false;
  return g;
}

export function createGadgetInspectModel(gadget: TacticalGadgetId): THREE.Group {
  const g = new THREE.Group();
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x202528,
    roughness: 0.3,
    metalness: 0.82,
  });
  const olivePolymer = new THREE.MeshStandardMaterial({
    color: 0x3b4536,
    roughness: 0.65,
    metalness: 0.18,
  });

  if (gadget === 'nvg_pro') {
    const phosMat = new THREE.MeshStandardMaterial({
      color: 0x6ee08d,
      emissive: 0x4fd976,
      emissiveIntensity: 1.5,
      roughness: 0.15,
      metalness: 0.25,
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.022, 0.045), darkMetal);
    bridge.position.set(0, 0.028, 0.02);
    const mount = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 0.05), olivePolymer);
    mount.position.set(0, 0.045, 0.04);
    for (const side of [-1, 1]) {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.024, 0.13, 14), darkMetal);
      tube.rotation.x = Math.PI / 2;
      tube.position.set(side * 0.048, -0.004, -0.015);
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.026, 0.028, 14), olivePolymer);
      bell.rotation.x = Math.PI / 2;
      bell.position.set(side * 0.048, -0.004, -0.075);
      const lensF = new THREE.Mesh(new THREE.CircleGeometry(0.023, 12), phosMat);
      lensF.rotation.y = Math.PI;
      lensF.position.set(side * 0.048, -0.004, -0.09);
      const lensB = new THREE.Mesh(new THREE.CircleGeometry(0.02, 12), phosMat);
      lensB.position.set(side * 0.048, -0.004, 0.051);
      g.add(tube, bell, lensF, lensB);
    }
    g.add(bridge, mount);
  } else if (gadget === 'ballistic_plate') {
    const kevlar = new THREE.MeshStandardMaterial({
      color: 0x262a2d,
      roughness: 0.72,
      metalness: 0.25,
    });
    const strikeTrim = new THREE.MeshStandardMaterial({
      color: 0x45c4f9,
      emissive: 0x1d688a,
      emissiveIntensity: 0.55,
      roughness: 0.4,
    });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.21, 0.026), kevlar);
    const bevelTop = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 0.028), olivePolymer);
    bevelTop.position.set(0, 0.1, 0);
    const strikeStripe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.014, 0.03), strikeTrim);
    strikeStripe.position.set(0, 0.04, 0);
    const molle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.032), darkMetal);
    molle.position.set(0, -0.04, 0);
    g.add(plate, bevelTop, strikeStripe, molle);
  } else if (gadget === 'extra_frags') {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.08), olivePolymer);
    pouch.position.set(0, -0.03, 0);
    const fragL = createGrenadeModel();
    fragL.scale.setScalar(0.55);
    fragL.position.set(-0.058, 0.02, 0);
    const fragR = createGrenadeModel();
    fragR.scale.setScalar(0.55);
    fragR.position.set(0.058, 0.02, 0);
    g.add(pouch, fragL, fragR);
  } else {
    // extra_medkits: Advanced Field Trauma Pack
    const pack = createMedkitInspectModel();
    pack.visible = true;
    const vialMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x168058,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    });
    const vial = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 10), vialMat);
    vial.rotation.z = Math.PI / 2;
    vial.position.set(0, 0.072, 0.03);
    g.add(pack, vial);
  }

  g.visible = false;
  return g;
}

export function createMedkitModel(tier: 'small' | 'standard' | 'advanced'): THREE.Group {
  const g = new THREE.Group();
  const caseColor = tier === 'advanced' ? 0x1f2d36 : tier === 'standard' ? 0xdde4e0 : 0xf0f2ef;
  const accentColor = tier === 'advanced' ? 0x34d399 : tier === 'standard' ? 0xd93832 : 0xe05246;
  const scale = tier === 'advanced' ? 1.25 : tier === 'standard' ? 1.08 : 0.88;

  const caseMat = new THREE.MeshStandardMaterial({
    color: caseColor,
    roughness: 0.42,
    metalness: tier === 'advanced' ? 0.55 : 0.18,
  });
  const crossMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.75,
    roughness: 0.3,
    metalness: 0.1,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x2a2e30,
    roughness: 0.35,
    metalness: 0.8,
  });

  const body = new THREE.Group();
  body.position.y = 0.32;

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.54 * scale, 0.28 * scale, 0.38 * scale), caseMat);
  box.castShadow = true;
  box.receiveShadow = true;
  body.add(box);

  // Top medical cross emblem
  const crossH = new THREE.Mesh(
    new THREE.BoxGeometry(0.22 * scale, 0.035, 0.075 * scale),
    crossMat
  );
  crossH.position.set(0, 0.145 * scale, 0);
  const crossV = new THREE.Mesh(
    new THREE.BoxGeometry(0.075 * scale, 0.035, 0.22 * scale),
    crossMat
  );
  crossV.position.set(0, 0.145 * scale, 0);
  body.add(crossH, crossV);

  // Front cross badge
  const fCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.14 * scale, 0.045 * scale, 0.025), crossMat);
  fCrossH.position.set(0, 0, 0.195 * scale);
  const fCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.045 * scale, 0.14 * scale, 0.025), crossMat);
  fCrossV.position.set(0, 0, 0.195 * scale);
  body.add(fCrossH, fCrossV);

  // Handle & metallic latches
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.22 * scale, 0.04, 0.04), metalMat);
  handle.position.set(0, 0.04, -0.21 * scale);
  const latchL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.03), metalMat);
  latchL.position.set(-0.16 * scale, 0.07 * scale, 0.195 * scale);
  const latchR = latchL.clone();
  latchR.position.x = 0.16 * scale;
  body.add(handle, latchL, latchR);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.42 * scale, 0.54 * scale, 20),
    new THREE.MeshBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;

  g.add(body, ring);
  return g;
}

export function createIntelBriefcaseModel(): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.42;

  const caseMat = new THREE.MeshStandardMaterial({
    color: 0x1d2329,
    roughness: 0.35,
    metalness: 0.72,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x45c4f9,
    emissive: 0x2ba4e8,
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.2,
  });

  const shell = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.38), caseMat);
  shell.castShadow = true;
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.22), glowMat);
  screen.position.y = 0.078;
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.04), caseMat);
  handle.position.set(0, 0.01, 0.21);
  const trimL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.15, 0.39), glowMat);
  trimL.position.x = -0.22;
  const trimR = trimL.clone();
  trimR.position.x = 0.22;

  body.add(shell, screen, handle, trimL, trimR);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.6, 20),
    new THREE.MeshBasicMaterial({
      color: 0x45c4f9,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;

  g.add(body, ring);
  return g;
}

export function createSwitchPanelModel(): { group: THREE.Group; lever: THREE.Mesh; ledMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x2a3034,
    roughness: 0.48,
    metalness: 0.65,
  });
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xf0ba46,
    emissive: 0xf0ba46,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.35, 0.24), frameMat);
  post.position.y = 0.675;
  post.castShadow = true;
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 0.28), frameMat);
  panel.position.set(0, 1.25, 0.1);
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.04), ledMat);
  led.position.set(0, 1.4, 0.25);
  const lever = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.26, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xc93b2e, roughness: 0.35, metalness: 0.45 })
  );
  lever.position.set(0, 1.22, 0.28);
  lever.rotation.x = 0.45;
  group.add(post, panel, led, lever);
  return { group, lever, ledMat };
}

export function createPickupModel(type: PickupKind): THREE.Group {
  if (type === 'medkit_small') return createMedkitModel('small');
  if (type === 'medkit_standard' || type === 'health') return createMedkitModel('standard');
  if (type === 'medkit_advanced') return createMedkitModel('advanced');
  if (type === 'intel_collectible') return createIntelBriefcaseModel();

  const g = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.36;

  if (type === 'grenade') {
    const boxMat = new THREE.MeshStandardMaterial({ color: 0x3b4832, roughness: 0.72, metalness: 0.25 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xe6823a, roughness: 0.4, metalness: 0.35 });
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.24, 0.36), boxMat);
    crate.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 0.38), trimMat);
    stripe.position.y = 0.04;
    const n1 = createGrenadeModel();
    n1.scale.setScalar(0.7);
    n1.position.set(-0.12, 0.2, 0);
    const n2 = createGrenadeModel();
    n2.scale.setScalar(0.7);
    n2.position.set(0.12, 0.2, 0);
    body.add(crate, stripe, n1, n2);
  } else if (type === 'ammo') {
    const boxMat = new THREE.MeshStandardMaterial({ color: 0x454d38, roughness: 0.7, metalness: 0.3 });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0xf0ba46,
      emissive: 0xc28a1d,
      emissiveIntensity: 0.4,
      roughness: 0.35,
      metalness: 0.4,
    });
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.3, 0.38), boxMat);
    crate.castShadow = true;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.06, 0.41), boxMat);
    lid.position.y = 0.16;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.05, 0.4), stripeMat);
    band.position.y = 0.05;
    body.add(crate, lid, band);
  } else {
    // Tactical armor plate carrier
    const vestMat = new THREE.MeshStandardMaterial({
      color: 0x2c4b62,
      emissive: 0x215b85,
      emissiveIntensity: 0.45,
      roughness: 0.5,
      metalness: 0.45,
    });
    const plateMat = new THREE.MeshStandardMaterial({ color: 0x5ab2e8, roughness: 0.3, metalness: 0.65 });
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.2), vestMat);
    vest.castShadow = true;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.24), plateMat);
    plate.position.y = 0.02;
    body.add(vest, plate);
  }

  const ringColor = type === 'armor' ? 0x5ab2e8 : type === 'ammo' ? 0xf0ba46 : 0xe86e46;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.56, 18),
    new THREE.MeshBasicMaterial({
      color: ringColor,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  g.add(body, ring);

  return g;
}

export type HelicopterRopeKind = 'ladder' | 'hoist';

export interface HelicopterOptions {
  ropeKind?: HelicopterRopeKind;
  enableSearchlight?: boolean;
  detailedCabin?: boolean;
  ropeMaxLength?: number;
}

export interface HelicopterRig {
  group: THREE.Group;
  mainRotor: THREE.Group;
  tailRotor: THREE.Group;
  rotorDisc: THREE.Mesh;
  doorLeft: THREE.Mesh;
  doorRight: THREE.Mesh;
  cabinLight: THREE.PointLight | null;
  searchlightBeam: THREE.Mesh | null;
  searchlightTarget: THREE.Object3D | null;
  navStrobe: THREE.Mesh;
  ropeGroup: THREE.Group;
  ropeSegments: THREE.Group[];
  ropeKind: HelicopterRopeKind;
  ropeMaxLength: number;
  groundShadow: THREE.Mesh;
  setDoorOpen: (openPct: number) => void;
  setRopeState: (deployPct: number, time: number, windAmp: number) => void;
  dispose: () => void;
}

export function createHelicopterModel(options?: HelicopterOptions): HelicopterRig {
  const ropeKind: HelicopterRopeKind = options?.ropeKind ?? 'ladder';
  const detailedCabin = options?.detailedCabin ?? true;
  const ropeMaxLength = options?.ropeMaxLength ?? 9.5;
  const enableSearchlight = options?.enableSearchlight ?? false;

  const group = new THREE.Group();
  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMats.push(m);
    return m;
  };

  const hullMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x313a34,
      roughness: 0.64,
      metalness: 0.34,
    })
  );
  const hullLightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x424d45,
      roughness: 0.72,
      metalness: 0.22,
    })
  );
  const darkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a1e1d,
      roughness: 0.42,
      metalness: 0.72,
    })
  );
  const interiorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x222624,
      roughness: 0.88,
      metalness: 0.15,
    })
  );
  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a303a,
      roughness: 0.12,
      metalness: 0.88,
      transparent: true,
      opacity: 0.82,
    })
  );
  const beaconMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8dc46a,
      emissive: 0x8dc46a,
      emissiveIntensity: 1.9,
    })
  );
  const redNavMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xff3b30 })
  );
  const greenNavMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x38d66b })
  );
  const ropeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7c6f52,
      roughness: 0.96,
      metalness: 0.04,
    })
  );
  const rungMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c625e,
      roughness: 0.5,
      metalness: 0.68,
    })
  );

  // Hollowed cabin chassis so interior & sliding side doors look genuinely 3D
  const floorDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.65, 0.24, 6.2)), darkMat);
  floorDeck.position.set(0, 0.86, 0.1);
  floorDeck.castShadow = true;
  floorDeck.receiveShadow = true;
  group.add(floorDeck);

  const roofDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.26, 6.0)), hullMat);
  roofDeck.position.set(0, 2.6, 0.05);
  roofDeck.castShadow = true;
  group.add(roofDeck);

  // Forward cockpit bulkhead & rear cargo bulkhead
  const frontWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.58, 1.72, 1.25)), hullMat);
  frontWall.position.set(0, 1.72, 2.55);
  frontWall.castShadow = true;
  group.add(frontWall);

  const rearWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.58, 1.72, 1.3)), hullMat);
  rearWall.position.set(0, 1.72, -2.35);
  rearWall.castShadow = true;
  group.add(rearWall);

  // Rear tapered fuselage cone joining tail boom
  const rearCone = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 1.2, 2.1)), hullLightMat);
  rearCone.position.set(0, 1.98, -3.55);
  rearCone.rotation.x = 0.12;
  group.add(rearCone);

  // Corner structural pillars framing the sliding door openings
  const pillarCoords: [number, number][] = [
    [-1.24, 1.78],
    [1.24, 1.78],
    [-1.24, -1.58],
    [1.24, -1.58],
  ];
  pillarCoords.forEach(([px, pz]) => {
    const pillar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 1.7, 0.28)), hullLightMat);
    pillar.position.set(px, 1.72, pz);
    group.add(pillar);
  });

  // Interior bench seats + tactical red/amber cabin light
  let cabinLight: THREE.PointLight | null = null;
  if (detailedCabin) {
    const backBench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.16, 0.56)), interiorMat);
    backBench.position.set(0, 1.28, -1.35);
    const frontBench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.16, 0.52)), interiorMat);
    frontBench.position.set(0, 1.28, 1.48);
    const interiorPanel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.8, 0.42, 0.12)), darkMat);
    interiorPanel.position.set(0, 2.15, 1.88);
    group.add(backBench, frontBench, interiorPanel);

    // Warm amber-red interior tactical light illuminating seated operator clearly through open doorway
    cabinLight = new THREE.PointLight(0xff9248, 4.4, 7.5, 1.8);
    cabinLight.position.set(0, 2.34, 0.05);
    group.add(cabinLight);
  }

  // Fold-out metal boarding step directly beneath the port sliding doorway (deployed when door opens)
  const stepGroup = new THREE.Group();
  stepGroup.position.set(-1.34, 0.72, 0.1);
  const stepPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.06, 1.25)), rungMat);
  stepPlate.position.set(-0.22, -0.22, 0);
  const stepRailL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.34, 0.06)), darkMat);
  stepRailL.position.set(-0.36, -0.06, -0.52);
  stepRailL.rotation.z = 0.55;
  const stepRailR = stepRailL.clone();
  stepRailR.position.z = 0.52;
  const lowerStep = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.05, 1.05)), darkMat);
  lowerStep.position.set(-0.42, -0.46, 0);
  stepGroup.add(stepPlate, stepRailL, stepRailR, lowerStep);
  stepGroup.rotation.z = 1.45; // folded flush upward until door opens
  stepGroup.visible = false;
  group.add(stepGroup);

  // Sliding side cabin doors (left = port, right = starboard)
  const doorGeo = trackGeo(new THREE.BoxGeometry(0.14, 1.56, 3.05));
  const doorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b463e,
      roughness: 0.62,
      metalness: 0.36,
    })
  );
  const doorLeft = new THREE.Mesh(doorGeo, doorMat);
  doorLeft.position.set(-1.3, 1.72, 0.1);
  doorLeft.castShadow = true;
  const doorRight = new THREE.Mesh(doorGeo, doorMat);
  doorRight.position.set(1.3, 1.72, 0.1);
  doorRight.castShadow = true;

  // Small door viewport windows
  const winGeo = trackGeo(new THREE.BoxGeometry(0.17, 0.44, 0.72));
  const winL = new THREE.Mesh(winGeo, glassMat);
  winL.position.set(0, 0.28, 0.45);
  doorLeft.add(winL);
  const winR = winL.clone();
  doorRight.add(winR);
  group.add(doorLeft, doorRight);

  // Sloped nose & glass cockpit canopy
  const noseBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.38, 0.85, 2.1)), hullMat);
  noseBase.position.set(0, 1.24, 3.85);
  noseBase.rotation.x = 0.08;
  group.add(noseBase);

  const noseTip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.7, 0.56, 1.0)), darkMat);
  noseTip.position.set(0, 1.12, 4.9);
  noseTip.rotation.x = 0.2;
  group.add(noseTip);

  const canopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.24, 1.05, 1.95)), glassMat);
  canopy.position.set(0, 1.92, 3.65);
  canopy.rotation.x = 0.34;
  group.add(canopy);

  // Engine cowling, twin turbine intakes & exhausts
  const cowling = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.78, 0.78, 3.1)), darkMat);
  cowling.position.set(0, 3.0, 0.35);
  group.add(cowling);

  [-0.95, 0.95].forEach((side) => {
    const intake = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.32, 0.95, 10)), hullLightMat);
    intake.rotation.x = Math.PI / 2;
    intake.position.set(side, 2.9, 1.45);
    group.add(intake);

    const exhaust = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.26, 0.75, 10)), darkMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(side, 2.92, -1.25);
    group.add(exhaust);

    // Side tactical stub pylons
    const pylon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 0.16, 0.65)), darkMat);
    pylon.position.set(side * 1.55, 1.45, -1.15);
    group.add(pylon);
  });

  // Tail boom
  const tail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.78, 5.8)), hullMat);
  tail.position.set(0, 2.08, -6.2);
  tail.castShadow = true;
  group.add(tail);

  // Vertical stabilizer fin
  const fin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 2.35, 1.35)), darkMat);
  fin.position.set(0, 2.95, -9.0);
  fin.rotation.x = -0.34;
  group.add(fin);

  // Horizontal stabilizers
  const hStab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.16, 0.7)), hullLightMat);
  hStab.position.set(0, 2.15, -8.5);
  group.add(hStab);

  // Heavy landing skids & diagonal struts
  const skidL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 5.6, 8)), darkMat);
  skidL.rotation.x = Math.PI / 2;
  skidL.position.set(-1.42, 0.12, 0.35);
  const skidR = skidL.clone();
  skidR.position.x = 1.42;
  group.add(skidL, skidR);

  const skidToeL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.11, 0.75, 8)), darkMat);
  skidToeL.rotation.x = Math.PI / 3;
  skidToeL.position.set(-1.42, 0.28, 3.35);
  const skidToeR = skidToeL.clone();
  skidToeR.position.x = 1.42;
  group.add(skidToeL, skidToeR);

  const strutOffsets: [number, number][] = [
    [-1.22, 1.75],
    [-1.22, -1.25],
    [1.22, 1.75],
    [1.22, -1.25],
  ];
  strutOffsets.forEach(([sx, sz]) => {
    const strut = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.15, 1.02, 0.15)), darkMat);
    strut.position.set(sx, 0.56, sz);
    strut.rotation.z = sx < 0 ? -0.28 : 0.28;
    group.add(strut);
  });

  // Aviation navigation lights & tail strobe
  const navStrobe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.17, 10, 10)), beaconMat);
  navStrobe.position.set(0, 4.05, -9.2);
  group.add(navStrobe);

  const portLight = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 8)), redNavMat);
  portLight.position.set(-1.68, 1.46, -1.15);
  const stbdLight = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 8)), greenNavMat);
  stbdLight.position.set(1.68, 1.46, -1.15);
  group.add(portLight, stbdLight);

  // Night / low-visibility searchlight volumetric cone
  let searchlightBeam: THREE.Mesh | null = null;
  let searchlightTarget: THREE.Object3D | null = null;
  if (enableSearchlight) {
    const housing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.26, 0.42)), darkMat);
    housing.position.set(0, 0.72, 3.6);
    group.add(housing);

    const coneGeo = trackGeo(new THREE.ConeGeometry(4.2, 26, 16, 1, true));
    coneGeo.translate(0, -13, 0);
    const coneMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfff0c8,
        transparent: true,
        opacity: 0.11,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    searchlightBeam = new THREE.Mesh(coneGeo, coneMat);
    searchlightBeam.position.set(0, 0.65, 3.6);
    searchlightBeam.rotation.x = 0.28;
    group.add(searchlightBeam);

    searchlightTarget = new THREE.Object3D();
    searchlightTarget.position.set(0, -22, 10);
    group.add(searchlightTarget);
  }

  // Main rotor mast, 4 tapered blades & subtle spinning motion-blur disc
  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 3.62, 0.4);
  const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.3, 0.55, 10)), darkMat);
  mainRotor.add(hub);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.06, 6.8)), darkMat);
    const tip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.35, 0.065, 0.55)), hullLightMat);
    tip.position.set(0, 0, 3.12);
    blade.add(tip);
    const arm = new THREE.Group();
    arm.rotation.y = (Math.PI / 2) * i;
    blade.position.set(0, 0.18, 3.4);
    arm.add(blade);
    mainRotor.add(arm);
  }
  const rotorDisc = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.7, 6.75, 28)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x1a1e1c,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    )
  );
  rotorDisc.rotation.x = -Math.PI / 2;
  rotorDisc.position.y = 0.17;
  mainRotor.add(rotorDisc);
  group.add(mainRotor);

  // Tail rotor
  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.48, 3.18, -9.2);
  const trBladeA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 2.2, 0.2)), darkMat);
  const trBladeB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.2, 2.2)), darkMat);
  tailRotor.add(trBladeA, trBladeB);
  group.add(tailRotor);

  // Ground downwash shadow plane (positioned dynamically by helicopter system)
  const groundShadow = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(6.6, 24)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x050607,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      })
    )
  );
  groundShadow.rotation.x = -Math.PI / 2;

  // Animated 3D rope ladder / rescue hoist anchored at the port sliding doorway
  const ropeGroup = new THREE.Group();
  ropeGroup.position.set(-1.38, 1.05, 0.1);
  ropeGroup.visible = false;
  group.add(ropeGroup);

  const segmentCount = 10;
  const segLen = ropeMaxLength / segmentCount;
  const ropeSegments: THREE.Group[] = [];
  let parentNode: THREE.Object3D = ropeGroup;

  for (let i = 0; i < segmentCount; i++) {
    const seg = new THREE.Group();
    if (i > 0) seg.position.y = -segLen;

    if (ropeKind === 'ladder') {
      const railGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.024, segLen, 6));
      const railL = new THREE.Mesh(railGeo, ropeMat);
      railL.position.set(0, -segLen * 0.5, -0.26);
      const railR = new THREE.Mesh(railGeo, ropeMat);
      railR.position.set(0, -segLen * 0.5, 0.26);
      const rung = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.58, 6)), rungMat);
      rung.rotation.x = Math.PI / 2;
      rung.position.set(0, -segLen * 0.5, 0);
      seg.add(railL, railR, rung);
    } else {
      const cable = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.022, 0.022, segLen, 6)),
        rungMat
      );
      cable.position.set(0, -segLen * 0.5, 0);
      seg.add(cable);
      if (i === segmentCount - 1) {
        // Rescue hoist weighted harness hook & ring
        const collar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.1, 0.24, 8)), darkMat);
        collar.position.set(0, -segLen + 0.06, 0);
        const strapL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.42, 0.06)), ropeMat);
        strapL.position.set(-0.08, -segLen - 0.14, 0);
        strapL.rotation.z = -0.25;
        const strapR = strapL.clone();
        strapR.position.x = 0.08;
        strapR.rotation.z = 0.25;
        seg.add(collar, strapL, strapR);
      }
    }

    parentNode.add(seg);
    ropeSegments.push(seg);
    parentNode = seg;
  }

  const setDoorOpen = (openPct: number) => {
    const p = THREE.MathUtils.clamp(openPct, 0, 1);
    doorLeft.position.z = 0.1 - p * 2.55;
    doorRight.position.z = 0.1 - p * 2.55;
    doorLeft.position.x = -1.3 - p * 0.12;
    doorRight.position.x = 1.3 + p * 0.12;
    stepGroup.visible = p > 0.08;
    stepGroup.rotation.z = THREE.MathUtils.lerp(1.45, 0, Math.min(1, p * 1.2));
  };

  const setRopeState = (deployPct: number, time: number, windAmp: number) => {
    const p = THREE.MathUtils.clamp(deployPct, 0, 1);
    ropeGroup.visible = p > 0.02;
    if (!ropeGroup.visible) return;
    ropeGroup.scale.set(1, Math.max(0.05, p), 1);
    for (let i = 0; i < ropeSegments.length; i++) {
      const seg = ropeSegments[i];
      const weight = (i + 1) / ropeSegments.length;
      seg.rotation.z = Math.sin(time * 2.7 + i * 0.55) * 0.055 * windAmp * weight;
      seg.rotation.x = Math.cos(time * 2.1 + i * 0.45) * 0.04 * windAmp * weight;
    }
  };

  const dispose = () => {
    ownedGeos.forEach((g) => g.dispose());
    ownedMats.forEach((m) => m.dispose());
    ownedGeos.length = 0;
    ownedMats.length = 0;
  };

  return {
    group,
    mainRotor,
    tailRotor,
    rotorDisc,
    doorLeft,
    doorRight,
    cabinLight,
    searchlightBeam,
    searchlightTarget,
    navStrobe,
    ropeGroup,
    ropeSegments,
    ropeKind,
    ropeMaxLength,
    groundShadow,
    setDoorOpen,
    setRopeState,
    dispose,
  };
}

export interface OperatorAvatarRig {
  group: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  setPose: (mode: 'idle' | 'walk' | 'climb' | 'enter' | 'sit' | 'step_down', phase: number) => void;
  dispose: () => void;
}

export function createOperatorAvatarModel(tex: ProceduralTextureSet): OperatorAvatarRig {
  const group = new THREE.Group();
  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMats.push(m);
    return m;
  };

  const uniformMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: tex.camo,
      color: 0x45503f,
      roughness: 0.86,
      metalness: 0.06,
    })
  );
  const armorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x262c27,
      roughness: 0.52,
      metalness: 0.36,
    })
  );
  const metalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a1e20,
      roughness: 0.3,
      metalness: 0.8,
    })
  );
  const visorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8dc46a,
      emissive: 0x7cb85a,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    })
  );

  // Legs pivoted at hip y = 0.88
  const buildLeg = (x: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, 0.88, 0);
    const thigh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.44, 0.19)), uniformMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    const shin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.36, 0.17)), uniformMat);
    shin.position.y = -0.6;
    const boot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.14, 0.28)), metalMat);
    boot.position.set(0, -0.81, 0.05);
    leg.add(thigh, shin, boot);
    return leg;
  };
  const leftLeg = buildLeg(-0.14);
  const rightLeg = buildLeg(0.14);
  group.add(leftLeg, rightLeg);

  // Torso group
  const torso = new THREE.Group();
  torso.position.y = 0.88;
  group.add(torso);

  const chest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.58, 0.27)), uniformMat);
  chest.position.y = 0.32;
  chest.castShadow = true;
  const vest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.49, 0.42, 0.32)), armorMat);
  vest.position.y = 0.34;
  const pack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.36, 0.16)), armorMat);
  pack.position.set(0, 0.36, -0.22);
  torso.add(chest, vest, pack);

  // Slung rifle on back during boarding climb
  const rifle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.11, 0.82)), metalMat);
  rifle.position.set(0.12, 0.36, -0.32);
  rifle.rotation.set(0.95, 0, -0.45);
  torso.add(rifle);

  // Head + Ops-Core helmet + olive visor
  const head = new THREE.Group();
  head.position.set(0, 0.68, 0);
  const skull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.24, 0.23)), armorMat);
  skull.position.y = 0.12;
  const helmet = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.17, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    armorMat
  );
  helmet.position.set(0, 0.15, 0);
  const visor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.055, 0.05)), visorMat);
  visor.position.set(0, 0.13, 0.11);
  head.add(skull, helmet, visor);
  torso.add(head);

  // Articulated arms pivoted at shoulder
  const buildArm = (x: number) => {
    const arm = new THREE.Group();
    arm.position.set(x, 0.54, 0);
    const sleeve = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.52, 0.13)), uniformMat);
    sleeve.position.y = -0.24;
    const glove = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.12, 0.12)), metalMat);
    glove.position.y = -0.52;
    arm.add(sleeve, glove);
    return arm;
  };
  const leftArm = buildArm(-0.3);
  const rightArm = buildArm(0.3);
  torso.add(leftArm, rightArm);

  const setPose = (
    mode: 'idle' | 'walk' | 'climb' | 'enter' | 'sit' | 'step_down',
    phase: number
  ) => {
    if (mode === 'walk') {
      const s = Math.sin(phase);
      leftLeg.rotation.x = s * 0.58;
      rightLeg.rotation.x = -s * 0.58;
      leftArm.rotation.x = -s * 0.42;
      rightArm.rotation.x = s * 0.42;
      torso.rotation.x = 0.1;
      torso.position.y = 0.88 + Math.abs(s) * 0.03;
      head.rotation.x = -0.06;
    } else if (mode === 'sit') {
      // Seated inside helicopter cabin bench with subtle rotor vibration
      const vib = Math.sin(phase * 14) * 0.008;
      leftLeg.rotation.x = -1.28;
      rightLeg.rotation.x = -1.28;
      leftArm.rotation.x = -0.58;
      rightArm.rotation.x = -0.58;
      torso.rotation.x = 0.06;
      torso.position.y = 0.62 + vib;
      head.rotation.x = 0.02 + Math.sin(phase * 1.4) * 0.04;
    } else if (mode === 'step_down') {
      // Realistic step-down disembarkation off cabin threshold onto boarding step & ground
      const c = Math.min(1, Math.max(0, phase));
      const stride = Math.sin(c * Math.PI);
      leftLeg.rotation.x = THREE.MathUtils.lerp(-0.45, 0.25, c);
      rightLeg.rotation.x = THREE.MathUtils.lerp(0.18, -0.52, c);
      leftArm.rotation.x = -0.35 - stride * 0.28;
      rightArm.rotation.x = -0.25 + stride * 0.18;
      torso.rotation.x = 0.24 * stride + 0.08;
      torso.position.y = 0.86 - stride * 0.05;
      head.rotation.x = 0.18;
    } else if (mode === 'climb') {
      const s = Math.sin(phase);
      // Alternating hand-over-hand reaching up onto rope/ladder rungs
      leftArm.rotation.x = -2.35 + s * 0.52;
      rightArm.rotation.x = -2.35 - s * 0.52;
      leftLeg.rotation.x = -0.45 - s * 0.48;
      rightLeg.rotation.x = -0.45 + s * 0.48;
      torso.rotation.x = 0.18;
      torso.position.y = 0.88 + Math.abs(s) * 0.04;
      head.rotation.x = -0.32;
    } else if (mode === 'enter') {
      // Ducking forward through cabin doorway onto the boarding step / floor
      const c = Math.min(1, Math.max(0, phase));
      leftArm.rotation.x = THREE.MathUtils.lerp(-0.95, -0.35, c);
      rightArm.rotation.x = THREE.MathUtils.lerp(-0.95, -0.35, c);
      leftLeg.rotation.x = THREE.MathUtils.lerp(-0.55, 0, c);
      rightLeg.rotation.x = THREE.MathUtils.lerp(-0.18, 0, c);
      torso.rotation.x = THREE.MathUtils.lerp(0.42, 0.08, c);
      torso.position.y = 0.82;
      head.rotation.x = 0.14;
    } else {
      leftLeg.rotation.x = 0;
      rightLeg.rotation.x = 0;
      leftArm.rotation.x = -0.1;
      rightArm.rotation.x = -0.1;
      torso.rotation.x = 0;
      torso.position.y = 0.88;
      head.rotation.x = 0;
    }
  };

  return {
    group,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    setPose,
    dispose: () => {
      ownedGeos.forEach((g) => g.dispose());
      ownedMats.forEach((m) => m.dispose());
      ownedGeos.length = 0;
      ownedMats.length = 0;
    },
  };
}

