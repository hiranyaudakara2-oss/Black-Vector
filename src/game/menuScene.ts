import * as THREE from 'three';
import { HelicopterRig, createHelicopterModel } from './models';
import { ProceduralTextureSet } from './textures';

interface SmokePuff {
  sprite: THREE.Sprite;
  origin: THREE.Vector3;
  age: number;
  maxAge: number;
  driftX: number;
  driftZ: number;
  riseSpeed: number;
  baseScale: number;
  maxScale: number;
  baseOpacity: number;
}

interface MenuHeli {
  rig: HelicopterRig;
  angle: number;
  speed: number;
  radiusX: number;
  radiusZ: number;
  centerX: number;
  centerZ: number;
  altitude: number;
  bobPhase: number;
  scale: number;
}

export class MenuBattlefieldScene {
  public readonly scene = new THREE.Scene();
  public readonly camera: THREE.PerspectiveCamera;

  private soldier!: THREE.Group;
  private soldierTorso!: THREE.Group;
  private soldierHead!: THREE.Group;
  private soldierRifle!: THREE.Group;
  private radarDish!: THREE.Group;
  private searchlights: { pivot: THREE.Group; baseYaw: number; speed: number; phase: number }[] = [];
  private fireLights: { light: THREE.PointLight; base: number; phase: number }[] = [];
  private helis: MenuHeli[] = [];
  private smokePuffs: SmokePuff[] = [];
  private emberPoints!: THREE.Points;
  private emberSpeeds: Float32Array = new Float32Array(0);
  private ownedTextures: THREE.Texture[] = [];
  private ownedGeos: THREE.BufferGeometry[] = [];
  private ownedMats: THREE.Material[] = [];

  private mouseX = 0;
  private mouseY = 0;
  private smoothMouseX = 0;
  private smoothMouseY = 0;
  private elapsed = 0;
  private heliAudioTimer = 1.6;
  private loadingMode = false;
  private loadingBlend = 0;

  private readonly camBasePos = new THREE.Vector3(-1.35, 2.05, 8.2);
  private readonly camBaseTarget = new THREE.Vector3(2.85, 1.75, -12.0);
  private readonly _tmpTarget = new THREE.Vector3();

  constructor(
    aspect: number,
    tex: ProceduralTextureSet,
    envTexture: THREE.Texture | null,
    shadowsEnabled: boolean
  ) {
    this.camera = new THREE.PerspectiveCamera(42, Math.max(0.4, aspect), 0.1, 260);
    this.camera.position.copy(this.camBasePos);
    this.camera.lookAt(this.camBaseTarget);

    this.scene.background = new THREE.Color(0x161c20);
    this.scene.fog = new THREE.FogExp2(0x1b2023, 0.0175);
    if (envTexture) {
      this.scene.environment = envTexture;
    }

    this.buildSkyDome();
    this.buildLighting(shadowsEnabled);
    this.buildTerrain(tex);
    this.buildForegroundProps(tex, shadowsEnabled);
    this.buildHeroSoldier(tex, shadowsEnabled);
    this.buildMilitarySkyline(tex);
    this.buildHelicopters();
    this.buildSmokePlumes();
    this.buildEmbers();
  }

  public setAspect(aspect: number): void {
    this.camera.aspect = Math.max(0.4, aspect);
    this.camera.updateProjectionMatrix();
  }

  public setPointerParallax(normX: number, normY: number): void {
    this.mouseX = THREE.MathUtils.clamp(normX, -1, 1);
    this.mouseY = THREE.MathUtils.clamp(normY, -1, 1);
  }

  public setLoadingMode(active: boolean): void {
    this.loadingMode = active;
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.ownedGeos.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.ownedMats.push(m);
    return m;
  }

  private trackTex<T extends THREE.Texture>(t: T): T {
    this.ownedTextures.push(t);
    return t;
  }

  private createSmokeTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    grad.addColorStop(0, 'rgba(130, 126, 122, 0.55)');
    grad.addColorStop(0.42, 'rgba(72, 74, 76, 0.32)');
    grad.addColorStop(0.75, 'rgba(32, 36, 38, 0.12)');
    grad.addColorStop(1, 'rgba(20, 22, 24, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return this.trackTex(t);
  }

  private createSkyTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#080c10');
    grad.addColorStop(0.28, '#101820');
    grad.addColorStop(0.47, '#222d34');
    grad.addColorStop(0.56, '#4d3a2c'); // dusty amber horizon band
    grad.addColorStop(0.62, '#6d4b31'); // sunset battlefield glow
    grad.addColorStop(0.7, '#242423');
    grad.addColorStop(1.0, '#0d0f10');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 256);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return this.trackTex(t);
  }

  private createEmberTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
    grad.addColorStop(0, 'rgba(255, 220, 150, 1)');
    grad.addColorStop(0.45, 'rgba(235, 140, 58, 0.7)');
    grad.addColorStop(1, 'rgba(200, 90, 20, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 32);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return this.trackTex(t);
  }

  private buildSkyDome(): void {
    const skyGeo = this.trackGeo(new THREE.SphereGeometry(185, 24, 16));
    const skyMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        map: this.createSkyTexture(),
        side: THREE.BackSide,
        fog: false,
        depthWrite: false,
      })
    );
    const dome = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(dome);

    // Subtle low sunset disc behind the distant compound
    const sunDisc = new THREE.Mesh(
      this.trackGeo(new THREE.CircleGeometry(14, 24)),
      this.trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xe69f5c,
          transparent: true,
          opacity: 0.22,
          fog: false,
          depthWrite: false,
        })
      )
    );
    sunDisc.position.set(22, 16, -120);
    sunDisc.lookAt(0, 2, 8);
    this.scene.add(sunDisc);
  }

  private buildLighting(shadowsEnabled: boolean): void {
    // Cool twilight sky vs dusty earth hemisphere fill
    const hemi = new THREE.HemisphereLight(0x6d8aa6, 0x2f261e, 1.05);
    hemi.position.set(0, 40, 0);
    this.scene.add(hemi);

    // Warm golden-amber horizon rim/key light framing the soldier silhouette
    const rimKey = new THREE.DirectionalLight(0xffb56e, 2.35);
    rimKey.position.set(16, 13, -24);
    rimKey.castShadow = shadowsEnabled;
    rimKey.shadow.mapSize.set(1024, 1024);
    rimKey.shadow.camera.near = 2;
    rimKey.shadow.camera.far = 70;
    rimKey.shadow.camera.left = -16;
    rimKey.shadow.camera.right = 16;
    rimKey.shadow.camera.top = 14;
    rimKey.shadow.camera.bottom = -10;
    rimKey.shadow.bias = -0.0006;
    rimKey.shadow.normalBias = 0.025;
    this.scene.add(rimKey);

    // Cool subtle front-left fill so soldier's armor, pouches, and rifle read cleanly
    const fill = new THREE.DirectionalLight(0x88adc4, 0.72);
    fill.position.set(-10, 6, 12);
    this.scene.add(fill);

    // Subtle olive-slate accent rim on right shoulder
    const shoulderRim = new THREE.PointLight(0x9ac47d, 1.2, 14, 2);
    shoulderRim.position.set(5.4, 2.6, 3.2);
    this.scene.add(shoulderRim);
  }

  private buildTerrain(tex: ProceduralTextureSet): void {
    const groundMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: tex.asphalt,
        color: 0x3b3d3a,
        roughness: 0.94,
        metalness: 0.05,
      })
    );
    const ground = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(240, 240, 24, 24)), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    const pos = ground.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const dist = Math.hypot(x - 2, y);
      // Slight gentle ridges in the distance, flat in the foreground pad
      const h =
        dist < 14
          ? 0
          : Math.sin(x * 0.08) * Math.cos(y * 0.07) * 1.4 +
            Math.max(0, (dist - 48) * 0.11);
      pos.setZ(i, h);
    }
    ground.geometry.computeVertexNormals();
    this.scene.add(ground);

    // Distant mountain silhouettes enclosing the horizon naturally
    const ridgeMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e2224,
        roughness: 0.96,
        metalness: 0.02,
      })
    );
    for (let i = 0; i < 14; i++) {
      const a = -Math.PI * 0.85 + (i / 13) * Math.PI * 0.95;
      const r = 98 + (i % 3) * 18;
      const h = 16 + (i % 4) * 7 + Math.sin(i * 2.1) * 5;
      const w = 22 + (i % 3) * 10;
      const ridge = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(w, h, 5)), ridgeMat);
      ridge.position.set(Math.sin(a) * r + 8, h * 0.42 - 1, -Math.abs(Math.cos(a) * r) - 34);
      ridge.rotation.y = i * 0.9;
      ridge.scale.set(1.5, 1, 0.7);
      this.scene.add(ridge);
    }
  }

  private buildForegroundProps(tex: ProceduralTextureSet, shadowsEnabled: boolean): void {
    const concreteMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: tex.concrete,
        color: 0x565955,
        roughness: 0.88,
        metalness: 0.08,
      })
    );
    const bagMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x625a46,
        roughness: 0.95,
        metalness: 0.04,
      })
    );
    const crateMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: tex.woodCrate,
        color: 0x4b4636,
        roughness: 0.85,
        metalness: 0.1,
      })
    );
    const metalMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2a2f31,
        roughness: 0.48,
        metalness: 0.68,
      })
    );

    // Subtle elevated tactical ridge/slab the soldier stands on
    const slab = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(5.6, 0.34, 4.4)), concreteMat);
    slab.position.set(2.55, 0.14, 1.5);
    slab.rotation.y = -0.22;
    slab.receiveShadow = true;
    this.scene.add(slab);

    // Sandbag wall beside foreground
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 4; i++) {
        const bag = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(0.68, 0.24, 0.38)),
          bagMat
        );
        bag.position.set(
          4.15 + i * 0.62 + (row % 2) * 0.22,
          0.16 + row * 0.22,
          -0.25 + i * 0.18
        );
        bag.rotation.y = -0.3 + (i % 2) * 0.08;
        bag.castShadow = shadowsEnabled;
        bag.receiveShadow = true;
        this.scene.add(bag);
      }
    }

    // Broken concrete barrier on the far right foreground
    const barrier = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.6, 0.9, 0.45)), concreteMat);
    barrier.position.set(5.8, 0.42, 0.8);
    barrier.rotation.y = -0.68;
    barrier.receiveShadow = true;
    this.scene.add(barrier);

    // Ammo crate next to soldier
    const crate = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.86, 0.48, 0.56)), crateMat);
    crate.position.set(1.05, 0.54, 0.85);
    crate.rotation.y = 0.28;
    crate.castShadow = shadowsEnabled;
    crate.receiveShadow = true;
    this.scene.add(crate);

    // Burning tactical oil drums casting warm amber bounce light
    const drumPositions: [number, number, number][] = [
      [5.4, 0.48, -3.2],
      [-5.2, 0.48, -9.5],
      [13.5, 0.48, -16.0],
    ];
    drumPositions.forEach(([x, y, z], idx) => {
      const drum = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.34, 0.34, 0.96, 12)),
        metalMat
      );
      drum.position.set(x, y, z);
      this.scene.add(drum);

      const flameCore = new THREE.Mesh(
        this.trackGeo(new THREE.ConeGeometry(0.28, 0.72, 7)),
        this.trackMat(
          new THREE.MeshBasicMaterial({
            color: idx === 0 ? 0xff9a3c : 0xff7b29,
            transparent: true,
            opacity: 0.82,
          })
        )
      );
      flameCore.position.set(x, y + 0.72, z);
      this.scene.add(flameCore);

      const light = new THREE.PointLight(0xff8a36, idx === 0 ? 11 : 14, idx === 0 ? 14 : 20, 2);
      light.position.set(x, y + 1.05, z);
      this.scene.add(light);
      this.fireLights.push({ light, base: light.intensity, phase: idx * 2.1 });
    });
  }

  private buildHeroSoldier(tex: ProceduralTextureSet, shadowsEnabled: boolean): void {
    const soldier = new THREE.Group();
    // Placed in the right-center foreground third so left menu copy never covers him
    soldier.position.set(2.55, 0.31, 1.85);
    soldier.rotation.y = Math.PI * 0.78; // 3/4 view gazing toward the battlefield skyline

    const uniformMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: tex.camo,
        color: 0x3b4338,
        roughness: 0.86,
        metalness: 0.06,
      })
    );
    const vestMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x262b26,
        roughness: 0.56,
        metalness: 0.28,
      })
    );
    const leatherMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1a1c1a,
        roughness: 0.72,
        metalness: 0.14,
      })
    );
    const metalMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1c2023,
        roughness: 0.26,
        metalness: 0.86,
      })
    );
    const helmetMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2e352d,
        roughness: 0.42,
        metalness: 0.45,
      })
    );
    const visorMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x8dc46a,
        emissive: 0x7cb85a,
        emissiveIntensity: 1.55,
        roughness: 0.18,
        metalness: 0.7,
      })
    );
    const scarfMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x5c5342,
        roughness: 0.96,
        metalness: 0.02,
      })
    );

    // Contact shadow grounding plane
    const shadowPlane = new THREE.Mesh(
      this.trackGeo(new THREE.PlaneGeometry(1.4, 1.4)),
      this.trackMat(
        new THREE.MeshBasicMaterial({
          map: tex.contactShadow,
          transparent: true,
          depthWrite: false,
          opacity: 0.65,
        })
      )
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.015;
    soldier.add(shadowPlane);

    // Grounded wide heroic stance legs
    const buildLeg = (side: number) => {
      const leg = new THREE.Group();
      leg.position.set(side * 0.17, 0.92, side * 0.04);
      leg.rotation.z = side * -0.05;
      leg.rotation.x = side > 0 ? -0.08 : 0.06;

      const thigh = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.21, 0.46, 0.22)), uniformMat);
      thigh.position.y = -0.22;
      thigh.castShadow = shadowsEnabled;
      const knee = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.18, 0.15, 0.1)), vestMat);
      knee.position.set(0, -0.45, 0.09);
      const shin = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.18, 0.42, 0.19)), uniformMat);
      shin.position.y = -0.64;
      shin.castShadow = shadowsEnabled;
      const boot = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.2, 0.15, 0.31)), leatherMat);
      boot.position.set(0, -0.84, 0.05);
      boot.castShadow = shadowsEnabled;
      leg.add(thigh, knee, shin, boot);
      return leg;
    };
    soldier.add(buildLeg(-1), buildLeg(1));

    // Upper torso group (animated with subtle breathing)
    const torsoGroup = new THREE.Group();
    torsoGroup.position.y = 0.92;
    soldier.add(torsoGroup);
    this.soldierTorso = torsoGroup;

    const belt = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.49, 0.11, 0.32)), leatherMat);
    belt.position.y = 0.04;
    torsoGroup.add(belt);

    const torso = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.48, 0.58, 0.29)), uniformMat);
    torso.position.y = 0.34;
    torso.castShadow = shadowsEnabled;
    torsoGroup.add(torso);

    // Armored plate carrier + magazine pouches
    const vest = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.52, 0.44, 0.34)), vestMat);
    vest.position.y = 0.36;
    vest.castShadow = shadowsEnabled;
    torsoGroup.add(vest);

    for (let i = -1; i <= 1; i++) {
      const pouch = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.11, 0.14, 0.08)), leatherMat);
      pouch.position.set(i * 0.14, 0.24, 0.19);
      torsoGroup.add(pouch);
    }

    // Tactical pauldrons
    [-1, 1].forEach((side) => {
      const pauldron = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.18, 0.16, 0.28)), vestMat);
      pauldron.position.set(side * 0.31, 0.56, 0);
      pauldron.rotation.z = side * -0.18;
      pauldron.castShadow = shadowsEnabled;
      torsoGroup.add(pauldron);
    });

    // Combat backpack + radio antenna
    const pack = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.34, 0.42, 0.18)), vestMat);
    pack.position.set(0, 0.37, -0.23);
    pack.castShadow = shadowsEnabled;
    torsoGroup.add(pack);

    const radioBox = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.1, 0.18, 0.09)), metalMat);
    radioBox.position.set(0.16, 0.46, -0.29);
    torsoGroup.add(radioBox);

    const antenna = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.008, 0.012, 0.58, 6)), metalMat);
    antenna.position.set(0.16, 0.82, -0.29);
    antenna.rotation.z = -0.06;
    torsoGroup.add(antenna);

    // Shemagh scarf
    const scarf = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.19, 0.24, 0.14, 10)), scarfMat);
    scarf.position.y = 0.64;
    torsoGroup.add(scarf);

    // Articulated Head + Ops-Core Helmet + NVG Mount
    const head = new THREE.Group();
    head.position.set(0, 0.72, 0);
    torsoGroup.add(head);
    this.soldierHead = head;

    const skull = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.24, 0.25, 0.25)), leatherMat);
    skull.position.y = 0.11;
    skull.castShadow = shadowsEnabled;
    head.add(skull);

    const helmet = new THREE.Mesh(
      this.trackGeo(new THREE.SphereGeometry(0.185, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62)),
      helmetMat
    );
    helmet.position.set(0, 0.14, -0.01);
    helmet.castShadow = shadowsEnabled;
    head.add(helmet);

    const headsetL = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.05, 0.1, 0.1)), metalMat);
    headsetL.position.set(-0.15, 0.1, 0);
    const headsetR = headsetL.clone();
    headsetR.position.x = 0.15;
    head.add(headsetL, headsetR);

    const visor = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.19, 0.062, 0.06)), visorMat);
    visor.position.set(0, 0.125, 0.12);
    head.add(visor);

    const nvgMount = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.09, 0.07, 0.08)), metalMat);
    nvgMount.position.set(0, 0.22, 0.15);
    head.add(nvgMount);

    // Dual flipped-up NVG tubes
    [-0.045, 0.045].forEach((nx) => {
      const tube = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.1, 8)), metalMat);
      tube.rotation.x = Math.PI * 0.36;
      tube.position.set(nx, 0.27, 0.17);
      head.add(tube);
    });

    // Arms holding rifle at low-ready
    const leftArm = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.15, 0.56, 0.15)), uniformMat);
    leftArm.position.set(-0.27, 0.34, 0.14);
    leftArm.rotation.set(-0.62, 0.28, -0.18);
    leftArm.castShadow = shadowsEnabled;
    torsoGroup.add(leftArm);

    const rightArm = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.15, 0.56, 0.15)), uniformMat);
    rightArm.position.set(0.28, 0.35, 0.12);
    rightArm.rotation.set(-0.68, -0.22, 0.16);
    rightArm.castShadow = shadowsEnabled;
    torsoGroup.add(rightArm);

    // Detailed Tactical Carbine (ready position)
    const rifle = new THREE.Group();
    rifle.position.set(0.06, 0.26, 0.29);
    rifle.rotation.set(0.26, -0.52, -0.14);
    const recv = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.07, 0.13, 0.44)), metalMat);
    const rail = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.055, 0.07, 0.34)), vestMat);
    rail.position.set(0, 0.02, 0.32);
    const barrel = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.015, 0.018, 0.38, 8)), metalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, 0.52);
    const suppressor = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.2, 10)), metalMat);
    suppressor.rotation.x = Math.PI / 2;
    suppressor.position.set(0, 0.02, 0.72);
    const mag = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.045, 0.2, 0.085)), vestMat);
    mag.position.set(0, -0.13, 0.06);
    mag.rotation.x = 0.18;
    const stock = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.055, 0.12, 0.22)), vestMat);
    stock.position.set(0, -0.01, -0.28);
    const optic = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.05, 0.075, 0.14)), metalMat);
    optic.position.set(0, 0.1, 0.04);
    rifle.add(recv, rail, barrel, suppressor, mag, stock, optic);
    torsoGroup.add(rifle);
    this.soldierRifle = rifle;

    soldier.scale.setScalar(1.16);
    this.scene.add(soldier);
    this.soldier = soldier;
  }

  private buildMilitarySkyline(tex: ProceduralTextureSet): void {
    const concreteMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: tex.concrete,
        color: 0x3b403e,
        roughness: 0.9,
        metalness: 0.1,
      })
    );
    const darkMetalMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x202527,
        roughness: 0.52,
        metalness: 0.64,
      })
    );
    const warmWindowMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xe69f50,
      })
    );

    // Distant fortified command structures
    const buildings: [number, number, number, number, number, number, boolean][] = [
      [-10, 0, -34, 14, 7.5, 9, true],
      [8, 0, -40, 18, 10.5, 11, true],
      [25, 0, -36, 12, 6.2, 8.5, false],
      [-26, 0, -44, 16, 8.2, 10, false],
      [39, 0, -48, 15, 12.2, 10, true],
      [1, 0, -56, 26, 14.5, 14, true],
    ];

    buildings.forEach(([x, y, z, w, h, d, hasLights]) => {
      const b = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(w, h, d)), concreteMat);
      b.position.set(x, y + h * 0.5, z);
      this.scene.add(b);

      const roofTrim = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(w + 0.6, 0.45, d + 0.6)),
        darkMetalMat
      );
      roofTrim.position.set(x, y + h + 0.2, z);
      this.scene.add(roofTrim);

      if (hasLights) {
        const rows = h > 10 ? 2 : 1;
        for (let r = 0; r < rows; r++) {
          const cols = Math.max(2, Math.floor(w / 4.2));
          for (let c = 0; c < cols; c++) {
            const win = new THREE.Mesh(
              this.trackGeo(new THREE.PlaneGeometry(1.4, 0.62)),
              warmWindowMat
            );
            win.position.set(
              x - w * 0.34 + (c / Math.max(1, cols - 1)) * (w * 0.68),
              y + h * 0.42 + r * 2.9,
              z + d * 0.5 + 0.04
            );
            this.scene.add(win);
          }
        }
      }
    });

    // Military Watchtowers with sweeping volumetric searchlight beams
    const towerCoords: [number, number, number][] = [
      [-1.5, -24, 0.3],
      [19.5, -27, -0.4],
    ];
    towerCoords.forEach(([x, z, baseYaw], idx) => {
      const base = new THREE.Group();
      base.position.set(x, 0, z);
      this.scene.add(base);

      // Four steel legs
      [
        [-1.1, -1.1],
        [1.1, -1.1],
        [-1.1, 1.1],
        [1.1, 1.1],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.28, 12.5, 0.28)), darkMetalMat);
        leg.position.set(lx, 6.25, lz);
        base.add(leg);
      });

      // Cab housing
      const cab = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(3.2, 2.4, 3.2)), concreteMat);
      cab.position.y = 13.0;
      base.add(cab);

      const roof = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(3.7, 0.35, 3.7)), darkMetalMat);
      roof.position.y = 14.35;
      base.add(roof);

      // Red aviation warning strobe
      const strobe = new THREE.Mesh(
        this.trackGeo(new THREE.SphereGeometry(0.18, 8, 8)),
        this.trackMat(new THREE.MeshBasicMaterial({ color: 0xde564b }))
      );
      strobe.position.y = 14.9;
      base.add(strobe);

      // Sweeping searchlight beam
      const pivot = new THREE.Group();
      pivot.position.set(0, 12.7, 1.4);
      base.add(pivot);

      const lamp = new THREE.Mesh(
        this.trackGeo(new THREE.SphereGeometry(0.24, 8, 8)),
        this.trackMat(new THREE.MeshBasicMaterial({ color: 0xfff0c2 }))
      );
      pivot.add(lamp);

      const coneGeo = this.trackGeo(new THREE.ConeGeometry(4.4, 34, 16, 1, true));
      coneGeo.translate(0, -17, 0);
      coneGeo.rotateX(-Math.PI / 2);
      const coneMat = this.trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xffd79e,
          transparent: true,
          opacity: 0.055,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      const beam = new THREE.Mesh(coneGeo, coneMat);
      beam.rotation.x = 0.25;
      pivot.add(beam);

      this.searchlights.push({ pivot, baseYaw, speed: idx === 0 ? 0.32 : 0.24, phase: idx * 2.4 });
    });

    // Tactical rotating radar dish on central bunker
    const radarMast = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.22, 0.32, 6.2, 8)),
      darkMetalMat
    );
    radarMast.position.set(8, 13.5, -40);
    this.scene.add(radarMast);

    const dishGroup = new THREE.Group();
    dishGroup.position.set(8, 16.9, -40);
    const dish = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(2.5, 0.6, 0.65, 16, 1, true)),
      darkMetalMat
    );
    dish.rotation.x = Math.PI * 0.38;
    dishGroup.add(dish);
    const arm = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.14, 0.14, 1.8)), darkMetalMat);
    arm.position.set(0, 0.5, 0.8);
    dishGroup.add(arm);
    this.scene.add(dishGroup);
    this.radarDish = dishGroup;
  }

  private buildHelicopters(): void {
    const configs: Omit<MenuHeli, 'rig'>[] = [
      {
        angle: 0.2,
        speed: 0.18,
        radiusX: 34,
        radiusZ: 18,
        centerX: 12,
        centerZ: -38,
        altitude: 19.5,
        bobPhase: 0.0,
        scale: 0.72,
      },
      {
        angle: 3.1,
        speed: 0.14,
        radiusX: 46,
        radiusZ: 22,
        centerX: 4,
        centerZ: -54,
        altitude: 25.5,
        bobPhase: 2.1,
        scale: 0.56,
      },
      {
        angle: 1.4,
        speed: 0.22,
        radiusX: 28,
        radiusZ: 14,
        centerX: 22,
        centerZ: -28,
        altitude: 14.8,
        bobPhase: 4.0,
        scale: 0.62,
      },
    ];

    configs.forEach((cfg) => {
      const rig = createHelicopterModel();
      rig.group.scale.setScalar(cfg.scale);
      this.scene.add(rig.group);
      this.helis.push({ rig, ...cfg });
    });
  }

  private buildSmokePlumes(): void {
    const smokeTex = this.createSmokeTexture();
    const sources: [number, number, number, number][] = [
      [5.4, 1.1, -3.2, 0.45],
      [-5.2, 1.2, -9.5, 0.55],
      [13.5, 1.3, -16.0, 0.6],
      [-14.0, 2.5, -28.0, 0.9],
      [28.0, 3.0, -32.0, 0.85],
    ];

    sources.forEach(([sx, sy, sz, scaleMult], sIdx) => {
      const count = 6;
      for (let i = 0; i < count; i++) {
        const mat = this.trackMat(
          new THREE.SpriteMaterial({
            map: smokeTex,
            transparent: true,
            depthWrite: false,
            opacity: 0.28,
            color: sIdx < 3 ? 0x625e59 : 0x3b4043,
          })
        );
        const sprite = new THREE.Sprite(mat);
        const maxAge = 6.5 + Math.random() * 3.5;
        const puff: SmokePuff = {
          sprite,
          origin: new THREE.Vector3(sx + (Math.random() - 0.5) * 1.2, sy, sz + (Math.random() - 0.5) * 1.2),
          age: (i / count) * maxAge,
          maxAge,
          driftX: 1.0 + Math.random() * 0.9,
          driftZ: -0.35 + (Math.random() - 0.5) * 0.5,
          riseSpeed: 1.25 + Math.random() * 0.6,
          baseScale: 2.2 * scaleMult,
          maxScale: 10.5 * scaleMult,
          baseOpacity: sIdx < 3 ? 0.24 : 0.32,
        };
        this.positionSmokePuff(puff);
        this.scene.add(sprite);
        this.smokePuffs.push(puff);
      }
    });
  }

  private positionSmokePuff(p: SmokePuff): void {
    const t = p.age / p.maxAge;
    p.sprite.position.set(
      p.origin.x + p.driftX * p.age,
      p.origin.y + p.riseSpeed * p.age,
      p.origin.z + p.driftZ * p.age
    );
    const s = THREE.MathUtils.lerp(p.baseScale, p.maxScale, t);
    p.sprite.scale.set(s, s, 1);
    const fadeIn = Math.min(1, t / 0.18);
    const fadeOut = 1 - Math.max(0, (t - 0.35) / 0.65);
    (p.sprite.material as THREE.SpriteMaterial).opacity = p.baseOpacity * fadeIn * fadeOut;
  }

  private buildEmbers(): void {
    const count = 95;
    const positions = new Float32Array(count * 3);
    this.emberSpeeds = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.35) * 32;
      positions[i * 3 + 1] = Math.random() * 14;
      positions[i * 3 + 2] = -24 + Math.random() * 32;
      this.emberSpeeds[i * 3] = 0.35 + Math.random() * 0.55;
      this.emberSpeeds[i * 3 + 1] = 0.3 + Math.random() * 0.65;
      this.emberSpeeds[i * 3 + 2] = (Math.random() - 0.5) * 0.25;
    }
    const geo = this.trackGeo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = this.trackMat(
      new THREE.PointsMaterial({
        map: this.createEmberTexture(),
        size: 0.22,
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        color: 0xffba6b,
      })
    );
    this.emberPoints = new THREE.Points(geo, mat);
    this.scene.add(this.emberPoints);
  }

  public update(dt: number, onHeliPulse?: (intensity: number) => void): void {
    this.elapsed += dt;

    // Subtle heroic idle breathing & horizon scan on foreground soldier
    const breath = Math.sin(this.elapsed * 1.45);
    this.soldierTorso.position.y = 0.92 + breath * 0.012;
    this.soldierTorso.rotation.x = breath * 0.012;
    this.soldierHead.rotation.y = Math.sin(this.elapsed * 0.42) * 0.14;
    this.soldierHead.rotation.x = -0.05 + Math.sin(this.elapsed * 0.65) * 0.025;
    this.soldierRifle.rotation.z = -0.14 + Math.sin(this.elapsed * 1.45) * 0.015;
    this.soldier.rotation.y = Math.PI * 0.78 + Math.sin(this.elapsed * 0.22) * 0.025;

    // Rotate central radar dish
    this.radarDish.rotation.y += dt * 0.55;

    // Sweep searchlights across twilight sky
    for (const s of this.searchlights) {
      s.pivot.rotation.y = s.baseYaw + Math.sin(this.elapsed * s.speed + s.phase) * 0.68;
      s.pivot.rotation.x = 0.12 + Math.cos(this.elapsed * s.speed * 0.7 + s.phase) * 0.16;
    }

    // Flicker burning oil drum lights
    for (const f of this.fireLights) {
      f.light.intensity =
        f.base * (0.86 + Math.sin(this.elapsed * 9.5 + f.phase) * 0.12 + Math.sin(this.elapsed * 19.2 + f.phase) * 0.08);
    }

    // Fly helicopters smoothly along elliptical patrol arcs with gentle banking
    let closestHeliDist = 999;
    for (const h of this.helis) {
      h.angle += dt * h.speed;
      const x = h.centerX + Math.cos(h.angle) * h.radiusX;
      const z = h.centerZ + Math.sin(h.angle) * h.radiusZ;
      const y = h.altitude + Math.sin(this.elapsed * 0.85 + h.bobPhase) * 0.7;
      const nx = h.centerX + Math.cos(h.angle + 0.04) * h.radiusX;
      const nz = h.centerZ + Math.sin(h.angle + 0.04) * h.radiusZ;

      h.rig.group.position.set(x, y, z);
      h.rig.group.lookAt(nx, y, nz);
      h.rig.group.rotation.z += 0.14; // natural forward turn bank
      h.rig.group.rotation.x += 0.06; // subtle forward nose-down cruise pitch
      h.rig.mainRotor.rotation.y += dt * 26;
      h.rig.tailRotor.rotation.x += dt * 34;

      const d = Math.hypot(x - this.camera.position.x, z - this.camera.position.z);
      if (d < closestHeliDist) closestHeliDist = d;
    }

    // Gentle distant rotor thump audio when a helicopter passes near the foreground
    if (onHeliPulse) {
      this.heliAudioTimer -= dt;
      if (this.heliAudioTimer <= 0) {
        this.heliAudioTimer = 0.16;
        const intensity = THREE.MathUtils.clamp((68 - closestHeliDist) / 48, 0.06, 0.28);
        if (intensity > 0.09) onHeliPulse(intensity);
      }
    }

    // Drift smoke plumes smoothly
    for (const p of this.smokePuffs) {
      p.age += dt;
      if (p.age >= p.maxAge) p.age -= p.maxAge;
      this.positionSmokePuff(p);
    }

    // Drift ambient embers / ash particles
    const attr = this.emberPoints.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < attr.count; i++) {
      let ex = attr.getX(i) + this.emberSpeeds[i * 3] * dt;
      let ey = attr.getY(i) + this.emberSpeeds[i * 3 + 1] * dt;
      let ez = attr.getZ(i) + this.emberSpeeds[i * 3 + 2] * dt;
      if (ey > 14.5) ey = 0.2;
      if (ex > 22) ex = -12;
      if (ez > 9 || ez < -28) ez = -24 + Math.random() * 28;
      attr.setXYZ(i, ex, ey, ez);
    }
    attr.needsUpdate = true;

    // Silky damped cinematic breathing dolly + mouse parallax + startup sweep blend
    this.smoothMouseX = THREE.MathUtils.damp(this.smoothMouseX, this.mouseX, 2.8, dt);
    this.smoothMouseY = THREE.MathUtils.damp(this.smoothMouseY, this.mouseY, 2.8, dt);
    this.loadingBlend = THREE.MathUtils.damp(this.loadingBlend, this.loadingMode ? 1 : 0, 1.6, dt);

    const swayX = Math.sin(this.elapsed * 0.16) * 0.72 + this.smoothMouseX * 0.85;
    const swayY = Math.sin(this.elapsed * 0.11) * 0.16 - this.smoothMouseY * 0.38;
    const dollyZ = Math.sin(this.elapsed * 0.09) * 0.55;

    const menuPosX = this.camBasePos.x + swayX;
    const menuPosY = this.camBasePos.y + swayY;
    const menuPosZ = this.camBasePos.z + dollyZ;

    // Wider elevated establishing sweep while BLACK VECTOR initializes behind the loading bar
    const loadPosX = 0.8 + Math.sin(this.elapsed * 0.22) * 3.8;
    const loadPosY = 3.1 + Math.sin(this.elapsed * 0.14) * 0.35;
    const loadPosZ = 10.6 + Math.cos(this.elapsed * 0.18) * 1.4;

    this.camera.position.set(
      THREE.MathUtils.lerp(menuPosX, loadPosX, this.loadingBlend),
      THREE.MathUtils.lerp(menuPosY, loadPosY, this.loadingBlend),
      THREE.MathUtils.lerp(menuPosZ, loadPosZ, this.loadingBlend)
    );
    this._tmpTarget.set(
      THREE.MathUtils.lerp(this.camBaseTarget.x + this.smoothMouseX * 0.6, 0.2, this.loadingBlend),
      THREE.MathUtils.lerp(this.camBaseTarget.y - this.smoothMouseY * 0.28, 2.1, this.loadingBlend),
      THREE.MathUtils.lerp(this.camBaseTarget.z, -14.0, this.loadingBlend)
    );
    this.camera.lookAt(this._tmpTarget);
  }

  public dispose(): void {
    this.ownedGeos.forEach((g) => g.dispose());
    this.ownedMats.forEach((m) => m.dispose());
    this.ownedTextures.forEach((t) => t.dispose());
    this.ownedGeos = [];
    this.ownedMats = [];
    this.ownedTextures = [];
  }
}
