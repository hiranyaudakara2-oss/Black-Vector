import * as THREE from 'three';

export interface ProceduralTextureSet {
  concrete: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  asphalt: THREE.CanvasTexture;
  jungleGround: THREE.CanvasTexture;
  sand: THREE.CanvasTexture;
  snow: THREE.CanvasTexture;
  steelPanel: THREE.CanvasTexture;
  corrugated: THREE.CanvasTexture;
  woodCrate: THREE.CanvasTexture;
  hazard: THREE.CanvasTexture;
  camo: THREE.CanvasTexture;
  foliage: THREE.CanvasTexture;
  bark: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  muzzleGlow: THREE.CanvasTexture;
  smokePuff: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function finishTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeat = 1,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(
  maxAnisotropy = 4,
  resolutionScale: 0.5 | 1 = 1
): ProceduralTextureSet {
  const created: THREE.CanvasTexture[] = [];
  const track = <T extends THREE.CanvasTexture>(t: T): T => {
    created.push(t);
    return t;
  };
  const makeCanvas = (baseSize = 256): [HTMLCanvasElement, CanvasRenderingContext2D] => {
    const px = Math.max(32, Math.round(baseSize * resolutionScale));
    const canvas = document.createElement('canvas');
    canvas.width = px;
    canvas.height = px;
    const ctx = canvas.getContext('2d')!;
    if (resolutionScale !== 1) {
      ctx.scale(resolutionScale, resolutionScale);
    }
    return [canvas, ctx];
  };

  // Concrete albedo + bump
  const [concC, concCtx] = makeCanvas(256);
  const randC = seededRand(101);
  concCtx.fillStyle = '#6c706b';
  concCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) {
    const v = 86 + Math.floor(randC() * 44);
    concCtx.fillStyle = `rgba(${v},${v + 2},${v - 1},0.35)`;
    const s = 1 + randC() * 3;
    concCtx.fillRect(randC() * 256, randC() * 256, s, s);
  }
  // Expansion seams
  concCtx.strokeStyle = 'rgba(28,32,29,0.55)';
  concCtx.lineWidth = 2;
  concCtx.strokeRect(1, 1, 126, 126);
  concCtx.strokeRect(129, 1, 126, 126);
  concCtx.strokeRect(1, 129, 126, 126);
  concCtx.strokeRect(129, 129, 126, 126);
  // Subtle grime stains
  for (let i = 0; i < 18; i++) {
    const x = randC() * 256;
    const y = randC() * 256;
    const r = 12 + randC() * 32;
    const g = concCtx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(30,33,29,0.22)');
    g.addColorStop(1, 'rgba(30,33,29,0)');
    concCtx.fillStyle = g;
    concCtx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const concrete = track(finishTexture(concC, true, 1, maxAnisotropy));

  const [bumpC, bumpCtx] = makeCanvas(256);
  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, 256, 256);
  const randB = seededRand(102);
  for (let i = 0; i < 7000; i++) {
    const v = 90 + Math.floor(randB() * 90);
    bumpCtx.fillStyle = `rgb(${v},${v},${v})`;
    bumpCtx.fillRect(randB() * 256, randB() * 256, 2, 2);
  }
  bumpCtx.strokeStyle = '#303030';
  bumpCtx.lineWidth = 3;
  bumpCtx.strokeRect(0, 0, 128, 128);
  bumpCtx.strokeRect(128, 128, 128, 128);
  const concreteBump = track(finishTexture(bumpC, false, 1, maxAnisotropy));

  // Asphalt
  const [aspC, aspCtx] = makeCanvas(256);
  const randA = seededRand(202);
  aspCtx.fillStyle = '#2c2f32';
  aspCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) {
    const v = 28 + Math.floor(randA() * 44);
    aspCtx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    aspCtx.fillRect(randA() * 256, randA() * 256, 1.8, 1.8);
  }
  const asphalt = track(finishTexture(aspC, true, 12, maxAnisotropy));

  // Jungle ground
  const [junC, junCtx] = makeCanvas(256);
  const randJ = seededRand(303);
  junCtx.fillStyle = '#3b4a2b';
  junCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5500; i++) {
    const r = 42 + Math.floor(randJ() * 48);
    const g = 55 + Math.floor(randJ() * 54);
    const b = 26 + Math.floor(randJ() * 26);
    junCtx.fillStyle = `rgba(${r},${g},${b},0.48)`;
    const s = 2 + randJ() * 5;
    junCtx.fillRect(randJ() * 256, randJ() * 256, s, s);
  }
  for (let i = 0; i < 650; i++) {
    junCtx.fillStyle = randJ() > 0.5 ? 'rgba(90,72,46,0.4)' : 'rgba(55,88,36,0.5)';
    junCtx.fillRect(randJ() * 256, randJ() * 256, 6, 2);
  }
  const jungleGround = track(finishTexture(junC, true, 18, maxAnisotropy));

  // Sand
  const [sndC, sndCtx] = makeCanvas(256);
  const randS = seededRand(404);
  sndCtx.fillStyle = '#b99c6e';
  sndCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    const wave = Math.sin((y / 256) * Math.PI * 10) * 14;
    sndCtx.fillStyle = `rgba(${180 + wave},${150 + wave},${102 + wave * 0.6},0.45)`;
    sndCtx.fillRect(0, y, 256, 3);
  }
  for (let i = 0; i < 5000; i++) {
    const v = 160 + Math.floor(randS() * 65);
    sndCtx.fillStyle = `rgba(${v},${v - 26},${v - 62},0.35)`;
    sndCtx.fillRect(randS() * 256, randS() * 256, 2, 2);
  }
  const sand = track(finishTexture(sndC, true, 16, maxAnisotropy));

  // Snow
  const [snwC, snwCtx] = makeCanvas(256);
  const randW = seededRand(505);
  snwCtx.fillStyle = '#d3dfe8';
  snwCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const v = 195 + Math.floor(randW() * 55);
    snwCtx.fillStyle = `rgba(${v - 6},${v},${v + 8},0.42)`;
    const s = 2 + randW() * 6;
    snwCtx.fillRect(randW() * 256, randW() * 256, s, s * 0.5);
  }
  const snow = track(finishTexture(snwC, true, 14, maxAnisotropy));

  // Steel panel
  const [stlC, stlCtx] = makeCanvas(256);
  const randT = seededRand(606);
  stlCtx.fillStyle = '#3a4247';
  stlCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const delta = Math.floor((randT() - 0.5) * 14);
    stlCtx.fillStyle = `rgba(${58 + delta},${66 + delta},${71 + delta},0.35)`;
    stlCtx.fillRect(0, y, 256, 1);
  }
  stlCtx.strokeStyle = 'rgba(18,22,25,0.75)';
  stlCtx.lineWidth = 3;
  stlCtx.strokeRect(4, 4, 248, 248);
  stlCtx.beginPath();
  stlCtx.moveTo(4, 128);
  stlCtx.lineTo(252, 128);
  stlCtx.stroke();
  // Rivets
  stlCtx.fillStyle = '#1f2528';
  for (let i = 18; i < 256; i += 28) {
    stlCtx.beginPath();
    stlCtx.arc(i, 16, 3, 0, Math.PI * 2);
    stlCtx.arc(i, 240, 3, 0, Math.PI * 2);
    stlCtx.fill();
  }
  const steelPanel = track(finishTexture(stlC, true, 1, maxAnisotropy));

  // Corrugated container metal
  const [corC, corCtx] = makeCanvas(256);
  corCtx.fillStyle = '#9aa39e';
  corCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    const g = corCtx.createLinearGradient(x, 0, x + 16, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.28)');
    g.addColorStop(0.25, 'rgba(255,255,255,0.12)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.2)');
    g.addColorStop(1, 'rgba(0,0,0,0.3)');
    corCtx.fillStyle = g;
    corCtx.fillRect(x, 0, 16, 256);
  }
  corCtx.strokeStyle = 'rgba(0,0,0,0.35)';
  corCtx.lineWidth = 8;
  corCtx.strokeRect(4, 4, 248, 248);
  const corrugated = track(finishTexture(corC, true, 1, maxAnisotropy));

  // Wood crate
  const [wdC, wdCtx] = makeCanvas(256);
  const randWd = seededRand(707);
  wdCtx.fillStyle = '#7c5d3a';
  wdCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    wdCtx.fillStyle = `rgba(${108 + randWd() * 28},${78 + randWd() * 20},${44 + randWd() * 14},0.9)`;
    wdCtx.fillRect(0, y, 256, 30);
    wdCtx.fillStyle = '#3d2a16';
    wdCtx.fillRect(0, y + 30, 256, 2);
  }
  wdCtx.strokeStyle = '#4f3720';
  wdCtx.lineWidth = 18;
  wdCtx.strokeRect(9, 9, 238, 238);
  wdCtx.beginPath();
  wdCtx.moveTo(18, 18);
  wdCtx.lineTo(238, 238);
  wdCtx.stroke();
  const woodCrate = track(finishTexture(wdC, true, 1, maxAnisotropy));

  // Hazard stripe
  const [hzC, hzCtx] = makeCanvas(128);
  hzCtx.fillStyle = '#d39c2b';
  hzCtx.fillRect(0, 0, 128, 128);
  hzCtx.fillStyle = '#191b1c';
  for (let i = -128; i < 256; i += 32) {
    hzCtx.beginPath();
    hzCtx.moveTo(i, 0);
    hzCtx.lineTo(i + 16, 0);
    hzCtx.lineTo(i + 144, 128);
    hzCtx.lineTo(i + 128, 128);
    hzCtx.closePath();
    hzCtx.fill();
  }
  const hazard = track(finishTexture(hzC, true, 2, maxAnisotropy));

  // Tactical camo
  const [cmC, cmCtx] = makeCanvas(128);
  const randCm = seededRand(808);
  cmCtx.fillStyle = '#3e4a38';
  cmCtx.fillRect(0, 0, 128, 128);
  const camoCols = ['#2a3326', '#56614a', '#21271f', '#4b4536'];
  for (let i = 0; i < 40; i++) {
    cmCtx.fillStyle = camoCols[i % camoCols.length];
    cmCtx.beginPath();
    cmCtx.ellipse(
      randCm() * 128,
      randCm() * 128,
      10 + randCm() * 20,
      6 + randCm() * 14,
      randCm() * Math.PI,
      0,
      Math.PI * 2
    );
    cmCtx.fill();
  }
  const camo = track(finishTexture(cmC, true, 1, maxAnisotropy));

  // Foliage
  const [flC, flCtx] = makeCanvas(128);
  const randF = seededRand(909);
  flCtx.fillStyle = '#2d4724';
  flCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 500; i++) {
    flCtx.fillStyle = `rgb(${28 + Math.floor(randF() * 44)},${58 + Math.floor(randF() * 58)},${24 + Math.floor(randF() * 26)})`;
    flCtx.beginPath();
    flCtx.ellipse(randF() * 128, randF() * 128, 4 + randF() * 8, 2 + randF() * 4, randF() * Math.PI, 0, Math.PI * 2);
    flCtx.fill();
  }
  const foliage = track(finishTexture(flC, true, 2, maxAnisotropy));

  // Bark
  const [bkC, bkCtx] = makeCanvas(128);
  const randBk = seededRand(1010);
  bkCtx.fillStyle = '#4a3a2a';
  bkCtx.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 3) {
    const v = 50 + Math.floor(randBk() * 40);
    bkCtx.fillStyle = `rgb(${v + 12},${v - 2},${v - 18})`;
    bkCtx.fillRect(x, 0, 2 + randBk() * 2, 128);
  }
  const bark = track(finishTexture(bkC, true, 2, maxAnisotropy));

  // Contact shadow radial
  const [csC, csCtx] = makeCanvas(128);
  const csG = csCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  csG.addColorStop(0, 'rgba(0,0,0,0.68)');
  csG.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  csG.addColorStop(1, 'rgba(0,0,0,0)');
  csCtx.fillStyle = csG;
  csCtx.fillRect(0, 0, 128, 128);
  const contactShadow = track(new THREE.CanvasTexture(csC));
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  // Muzzle glow
  const [mzC, mzCtx] = makeCanvas(128);
  const mzG = mzCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
  mzG.addColorStop(0, 'rgba(255,250,210,1)');
  mzG.addColorStop(0.28, 'rgba(255,190,72,0.88)');
  mzG.addColorStop(0.65, 'rgba(255,110,20,0.25)');
  mzG.addColorStop(1, 'rgba(255,80,0,0)');
  mzCtx.fillStyle = mzG;
  mzCtx.fillRect(0, 0, 128, 128);
  const muzzleGlow = track(new THREE.CanvasTexture(mzC));
  muzzleGlow.colorSpace = THREE.SRGBColorSpace;

  // Smoke puff
  const [smC, smCtx] = makeCanvas(128);
  const smG = smCtx.createRadialGradient(64, 64, 4, 64, 64, 58);
  smG.addColorStop(0, 'rgba(220,224,220,0.65)');
  smG.addColorStop(0.6, 'rgba(155,160,155,0.24)');
  smG.addColorStop(1, 'rgba(120,125,120,0)');
  smCtx.fillStyle = smG;
  smCtx.fillRect(0, 0, 128, 128);
  const smokePuff = track(new THREE.CanvasTexture(smC));
  smokePuff.colorSpace = THREE.SRGBColorSpace;

  return {
    concrete,
    concreteBump,
    asphalt,
    jungleGround,
    sand,
    snow,
    steelPanel,
    corrugated,
    woodCrate,
    hazard,
    camo,
    foliage,
    bark,
    contactShadow,
    muzzleGlow,
    smokePuff,
    dispose: () => {
      created.forEach((t) => t.dispose());
    },
  };
}
