import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  EnemyArchetype,
  EnemyPersonality,
  EnemySquadRole,
  EnemyState,
  GameSettings,
  GrenadeWarningSnapshot,
  HudNotification,
  HudObjectiveSnapshot,
  HudSnapshot,
  MinimapBuilding,
  MinimapEnemy,
  MinimapPickup,
  MinimapRoad,
  MissionDef,
  ObjectiveDef,
  OperationStage,
  PickupKind,
  RadioMessageSnapshot,
  WeaponId,
} from '../systems/types';
import { TACTICAL_AI_CONFIG, getEnemyTacticalProfile } from '../systems/aiConfig';
import { formatKeyLabel, matchesBinding } from '../systems/controls';
import { detectDeviceProfile } from '../systems/device';
import {
  LoadingErrorInfo,
  LoadingProgressEvent,
  getMissionArtwork,
  preloadImageAsset,
} from '../systems/loading';
import { getMissionById } from '../systems/missions';
import { ENEMY_RADIO_LINES, RadioSpeaker, getMissionOperation } from '../systems/operations';
import {
  TRAINING_MISSION,
  TrainingProgressSnapshot,
  TrainingStepId,
  TrainingStepSnapshot,
} from '../systems/training';
import { WEAPONS, WEAPON_ORDER } from '../systems/weapons';
import { TacticalAudioEngine } from './audio';
import { BuiltEnvironment, buildMissionEnvironment } from './environments';
import {
  EnemyRig,
  GrenadeViewModel,
  WeaponViewModel,
  createEnemyRig,
  createGrenadeModel,
  createGrenadeViewModel,
  createObjectiveProp,
  createPickupModel,
  createSwitchPanelModel,
  createWeaponViewModel,
} from './models';
import { DynamicBody, PhysicsWorld } from './physics';
import { ProceduralTextureSet, createProceduralTextures } from './textures';
import { WildlifeSystem } from './wildlife';
import { EnemySpawnDirector } from './director';
import { MenuBattlefieldScene } from './menuScene';
import { HelicopterCinematicDirector } from './helicopterSystem';
import {
  ActiveAlarmSession,
  ActiveHackSession,
  AlarmPanelDef,
  AlarmState,
  HackTerminalDef,
  RopeClimbDef,
  TraversalSnapshot,
  ZiplineDef,
  getMissionSpecOps,
} from '../systems/specOps';
import {
  AlarmPanelRig,
  HackTerminalRig,
  RopeClimbRig,
  ZiplineRig,
  createAlarmPanelModel,
  createClimbingRopeModel,
  createHackTerminalModel,
  createZiplineModel,
} from './specOpsModels';
import { Mission10RecapData, Mission10Recorder, RecapHudSnapshot } from '../systems/recap';
import { Mission10RecapDirector } from './recapDirector';
import {
  DEFAULT_LOADOUT,
  DIFFICULTY_CONFIGS,
  DifficultyId,
  LoadoutConfig,
  OPTIC_CONFIGS,
} from '../systems/loadout';
import { FIRING_RANGE_MISSION, FIRING_RANGE_TARGETS, RangeTargetDef } from '../systems/firingRange';

interface EnemyEntity {
  id: number;
  archetype: EnemyArchetype;
  personality: EnemyPersonality;
  squadRole: EnemySquadRole;
  squadOrder: 'none' | 'flank_left' | 'flank_right' | 'suppress_cover' | 'hold_objective' | 'investigate';
  rig: EnemyRig;
  pos: THREE.Vector3;
  homePos: THREE.Vector3;
  homeYaw: number;
  vel: THREE.Vector3;
  yaw: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  fireCooldown: number;
  fireRate: number;
  mag: number;
  maxMag: number;
  reloadTimer: number;
  visualRange: number;
  hearingRange: number;
  engageRange: number;
  fovCos: number;
  radioRadius: number;
  searchDuration: number;
  suspicionRate: number;
  usesCoverAggressively: boolean;
  canChaseFar: boolean;
  suspicion: number; // 0..1 visual identification progress
  targetIdentified: boolean;
  timeSinceSeen: number;
  aimDelay: number;
  radioCooldown: number;
  scanPhase: number;
  state: EnemyState;
  stateTimer: number;
  patrol: THREE.Vector3[];
  patrolIndex: number;
  lastKnownPlayer: THREE.Vector3 | null;
  coverTarget: THREE.Vector3 | null;
  hitFlashTimer: number;
  walkPhase: number;
  alive: boolean;
  deathTimer: number;
  strafeDir: number;
  radioReportedTimer: number;
  grenadeAvoidTarget: THREE.Vector3 | null;
  grenadeAvoidTimer: number;
  lastHasLos: boolean;
}

interface ObjectiveEntity {
  def: ObjectiveDef;
  pos: THREE.Vector3;
  group: THREE.Group;
  glowMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  completed: boolean;
  progress: number; // 0..1 (for interact or defend)
  hp: number;
  maxHp: number;
  waveSpawned: boolean;
}

interface PickupEntity {
  type: PickupKind;
  pos: THREE.Vector3;
  mesh: THREE.Group;
  collected: boolean;
}

interface InteractiveSwitchEntity {
  pos: THREE.Vector3;
  group: THREE.Group;
  lever: THREE.Mesh;
  ledMat: THREE.MeshStandardMaterial;
  used: boolean;
  cooldown: number;
}

interface GrenadeEntity {
  mesh: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  angVel: THREE.Vector3;
  fuse: number;
  maxFuse: number;
  exploded: boolean;
  bounceCount: number;
  smokeTimer: number;
}

interface ParticleEntity {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  scaleStart: number;
  scaleEnd: number;
  active: boolean;
}

interface TracerEntity {
  line: THREE.Line;
  life: number;
  maxLife: number;
  active: boolean;
}

interface RangeTargetEntity {
  def: RangeTargetDef;
  group: THREE.Group;
  pivot: THREE.Group;
  pos: THREE.Vector3;
  baseX: number;
  baseZ: number;
  knockedDown: boolean;
  resetTimer: number;
  hitFlash: number;
  plateMat: THREE.MeshStandardMaterial;
  headMat: THREE.MeshStandardMaterial;
}

export interface EngineCallbacks {
  onLoadProgress: (pct: number, message: string, stageIndex?: number) => void;
  onLoadEvent?: (ev: LoadingProgressEvent) => void;
  onLoadError?: (err: LoadingErrorInfo) => void;
  onMenuSceneReady?: () => void;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onMissionComplete: (stats: {
    missionId: number;
    time: number;
    kills: number;
    headshots: number;
    shotsFired: number;
    shotsHit: number;
    score: number;
    intelCollected: number;
    intelTotal: number;
    recapData?: Mission10RecapData;
  }) => void;
  onPlayerDeath: () => void;
  onPauseRequest: () => void;
  onInsertionWatched?: (missionId: number) => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

export class TeamHirusaEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private weaponCameraGroup = new THREE.Group();
  private tex!: ProceduralTextureSet;
  private physics = new PhysicsWorld();
  public audio = new TacticalAudioEngine();
  private env: BuiltEnvironment | null = null;
  private wildlife: WildlifeSystem | null = null;
  private director: EnemySpawnDirector | null = null;
  private menuScene: MenuBattlefieldScene | null = null;
  private heliDirector: HelicopterCinematicDirector | null = null;
  private recapDirector: Mission10RecapDirector | null = null;
  private mission10Recorder = new Mission10Recorder();
  private activeRecapHud: RecapHudSnapshot | null = null;
  private heliGroup = new THREE.Group();
  private watchedInsertions = new Set<number>();
  private pendingInsertion = false;
  private isSoftwareGl = false;
  private settings: GameSettings;
  private difficulty: DifficultyId = 'operator';
  private loadout: LoadoutConfig = { ...DEFAULT_LOADOUT };
  private isFiringRange = false;
  private nvgActive = false;
  private nvgBattery = 100;
  private nvgBlend = 0;
  private nvgHemiLight: THREE.HemisphereLight | null = null;
  private nvgKeyLight: THREE.DirectionalLight | null = null;
  private nvgRimLight: THREE.DirectionalLight | null = null;
  private baseHemiIntensity = 0.9;
  private baseSunIntensity = 2.0;
  private baseRimIntensity = 0.55;
  private baseFogColor = new THREE.Color(0x202a30);
  private baseFogDensity = 0.008;
  private rangeTargets: RangeTargetEntity[] = [];

  // Mode
  private mode: 'loading' | 'menu' | 'briefing' | 'playing' | 'paused' | 'ended' | 'recap' = 'loading';
  private activeMission: MissionDef = getMissionById(1);
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsed = 0;
  private hudThrottle = 0;
  private hitstopTimer = 0;

  // Viewmodels
  private viewModels = new Map<WeaponId, WeaponViewModel>();
  private grenadeVM: GrenadeViewModel | null = null;
  private trajDots: THREE.Mesh[] = [];
  private currentWeaponId: WeaponId = 'assault';
  private weaponAmmo: Record<WeaponId, { mag: number; reserve: number }> = {
    assault: { mag: 30, reserve: 150 },
    battle: { mag: 20, reserve: 100 },
    smg: { mag: 36, reserve: 180 },
    shotgun: { mag: 8, reserve: 40 },
    sniper: { mag: 6, reserve: 30 },
    pistol: { mag: 12, reserve: 72 },
  };
  private grenades = 3;
  private maxGrenades = 5;
  private grenadeCharging = false;
  private grenadeCharge = 0; // 0..1
  private grenadeThrowAnim = 0; // 0..1
  private medkitsSmall = 1;
  private medkitsStandard = 0;
  private medkitsAdvanced = 0;
  private healing = false;
  private healTimer = 0;
  private healDuration = 1.8;
  private healCooldown = 0;
  private healAmount = 0;
  private healLabel: string | null = null;
  private healTierUsed: 'small' | 'standard' | 'advanced' | null = null;
  private fireCooldown = 0;
  private reloading = false;
  private reloadTimer = 0;
  private inspecting = false;
  private inspectTimer = 0;
  private muzzleFlashTimer = 0;
  private weaponRecoilZ = 0;
  private weaponRecoilPitch = 0;
  private weaponSwitchDip = 0;

  // Player state
  private playerPos = new THREE.Vector3(0, 0, 36);
  private playerVel = new THREE.Vector3();
  private playerYaw = 0;
  private playerPitch = 0;
  private camRecoilPitch = 0;
  private camRecoilYaw = 0;
  private cameraRoll = 0;
  private shakeIntensity = 0;
  private grounded = true;
  private coyoteTimer = 0;
  private headBobPhase = 0;
  private stepTimer = 0;
  private landDip = 0;
  private weaponSwayPhase = 0;
  private crouching = false;
  private sprinting = false;
  private ads = false;
  private health = 100;
  private maxHealth = 100;
  private armor = 50;
  private maxArmor = 100;
  private stamina = 100;
  private currentFov = 72;
  private pointerLocked = false;
  private dragLooking = false;
  private lastDragX = 0;
  private lastDragY = 0;

  // Mission stats & state
  private missionTimer = 0;
  private kills = 0;
  private headshots = 0;
  private shotsFired = 0;
  private shotsHit = 0;
  private score = 0;
  private intelCollected = 0;
  private intelTotal = 0;
  private checkpointActive = false;
  private checkpointPos = new THREE.Vector3();
  private hitMarker = 0;
  private hitMarkerKill = false;
  private hitMarkerHeadshot = false;
  private damageFlash = 0;
  private damageAngle = 0;
  private interactProgress = 0;
  private interactPrompt: string | null = null;
  private defendProgress: number | null = null;
  private notifications: HudNotification[] = [];
  private nextNotifId = 1;
  private nextEnemyId = 1;
  private radarScanLeft = 0;
  private radarScanDuration = 7.0;
  private radarScanCooldown = 0;
  private readonly radarScanCooldownMax = 20.0;
  private minimapZoomLevels = [45, 65, 95];
  private minimapZoomIdx = 1;
  private staticMinimapBuildings: MinimapBuilding[] = [];
  private staticMinimapRoads: MinimapRoad[] = [];

  // Interactive Training Ground (Operation Zero) state
  private isTraining = false;
  private trainingMoveDirs = new Set<'f' | 'b' | 'l' | 'r'>();
  private trainingLookAccum = 0;
  private trainingSprinted = false;
  private trainingJumped = false;
  private trainingCrouched = false;
  private trainingAimed = false;
  private trainingFired = false;
  private trainingReloaded = false;
  private trainingGrenadeThrown = false;
  private trainingHealed = false;
  private trainingInteracted = false;
  private trainingHealthDipped = false;
  private trainingNotifiedDone = false;
  private grenadeThrownCount = 0;

  // Military Operation Flow, Two-Way Walkie-Talkie Radio & Extraction state
  private operationStage: OperationStage = 'active';
  private deploymentPos = new THREE.Vector3();
  private deploymentBeacon: THREE.Group | null = null;
  private operationBanner: { title: string; subtitle: string; timer: number } | null = null;
  private activeRadio: (RadioMessageSnapshot & { timer: number }) | null = null;
  private nextRadioId = 1;
  private enemyRadioGlobalCooldown = 0;
  private lowHealthRadioSent = false;
  private pttTransmitting = false;
  private pttCooldown = 0;
  private extractionTimer = 0;
  private readonly extractionDuration = 14.5;
  private extractionPos = new THREE.Vector3();
  private distantGunfireTimer = 9;

  // Entities & pools
  private entityGroup = new THREE.Group();
  private enemies: EnemyEntity[] = [];
  private objectives: ObjectiveEntity[] = [];
  private pickups: PickupEntity[] = [];
  private switches: InteractiveSwitchEntity[] = [];
  private hackTerminals: { def: HackTerminalDef; rig: HackTerminalRig; pos: THREE.Vector3; hacked: boolean; attempts: number }[] = [];
  private alarmPanels: { def: AlarmPanelDef; rig: AlarmPanelRig; pos: THREE.Vector3; state: AlarmState }[] = [];
  private ropeClimbs: { def: RopeClimbDef; rig: RopeClimbRig; bottom: THREE.Vector3; top: THREE.Vector3 }[] = [];
  private ziplines: { def: ZiplineDef; rig: ZiplineRig; start: THREE.Vector3; end: THREE.Vector3 }[] = [];
  private activeHack: ActiveHackSession | null = null;
  private activeAlarmPanel: ActiveAlarmSession | null = null;
  private facilityAlarmState: AlarmState = 'NONE';
  private alarmSirenTimer = 0;
  private activeTraversal: {
    kind: 'climb' | 'rappel' | 'zipline';
    label: string;
    progress: number;
    bottom?: THREE.Vector3;
    top?: THREE.Vector3;
    start?: THREE.Vector3;
    end?: THREE.Vector3;
    trolley?: THREE.Group;
    ropeLine?: THREE.Object3D;
    swayOffset: number;
    soundTimer: number;
  } | null = null;
  private activeGrenades: GrenadeEntity[] = [];
  private particles: ParticleEntity[] = [];
  private tracers: TracerEntity[] = [];
  private particleGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);

  // Inputs
  private keys = new Set<string>();
  private mouseDownLeft = false;
  private mouseDownRight = false;
  private justPressed = new Set<string>();
  // Multi-touch mobile inputs
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchSprint = false;
  private touchFiring = false;
  private touchAiming = false;
  private touchCrouchToggle = false;
  private touchJumpQueued = false;

  // Pre-allocated math helpers
  private _forward = new THREE.Vector3();
  private _right = new THREE.Vector3();
  private _moveDir = new THREE.Vector3();
  private _rayOrigin = new THREE.Vector3();
  private _rayDir = new THREE.Vector3();
  private _tmpA = new THREE.Vector3();
  private _tmpB = new THREE.Vector3();
  private _tmpC = new THREE.Vector3();
  private _euler = new THREE.Euler(0, 0, 0, 'YXZ');

  private orientationTimer: number | null = null;
  private aiTickCount = 0;

  // Event handler refs for cleanup
  private boundResize = () => this.onResize();
  private boundOrientationChange = () => this.onOrientationChange();
  private boundKeyDown = (e: KeyboardEvent) => this.onKeyDown(e);
  private boundKeyUp = (e: KeyboardEvent) => this.onKeyUp(e);
  private boundMouseMove = (e: MouseEvent) => this.onMouseMove(e);
  private boundMouseDown = (e: MouseEvent) => this.onMouseDown(e);
  private boundMouseUp = (e: MouseEvent) => this.onMouseUp(e);
  private boundWheel = (e: WheelEvent) => this.onWheel(e);
  private boundContextMenu = (e: MouseEvent) => e.preventDefault();
  private boundPointerLockChange = () => this.onPointerLockChange();
  private boundBlur = () => this.onWindowBlur();
  private boundVisibilityChange = () => this.onVisibilityChange();

  constructor(container: HTMLElement, settings: GameSettings, callbacks: EngineCallbacks) {
    this.container = container;
    this.settings = { ...settings };
    this.callbacks = callbacks;
  }

  private emitLoadStage(
    progress: number,
    stageIndex: number,
    totalStages: number,
    stageLabel: string,
    statusText: string,
    warning?: string
  ): void {
    this.callbacks.onLoadProgress(progress, stageLabel, stageIndex);
    this.callbacks.onLoadEvent?.({
      progress,
      stageIndex,
      totalStages,
      stageLabel,
      statusText,
      warning,
    });
  }

  public setLoadingBackdrop(active: boolean): void {
    this.menuScene?.setLoadingMode(active);
  }

  public async initialize(initialMissionId: number): Promise<void> {
    const TOTAL = 14;
    let loopStarted = false;

    try {
      // Stage 1: Core game engine & WebGL2 capability probe
      this.emitLoadStage(4, 1, TOTAL, 'Initializing Game Engine', 'Checking WebGL graphics capabilities...');
      await this.yieldFrame();

      this.isSoftwareGl = (() => {
        try {
          const probe = document.createElement('canvas');
          const gl = (probe.getContext('webgl2') ||
            probe.getContext('webgl') ||
            probe.getContext('experimental-webgl')) as WebGLRenderingContext | WebGL2RenderingContext | null;
          if (!gl) return true;
          const ext = gl.getExtension('WEBGL_debug_renderer_info');
          const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
          const gpu = String(gl.getParameter(param) || '');
          gl.getExtension('WEBGL_lose_context')?.loseContext();
          return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
        } catch {
          return true;
        }
      })();

      // Stage 2: Renderer & context loss handlers
      this.emitLoadStage(10, 2, TOTAL, 'Initializing Renderer', 'Creating hardware-accelerated 3D canvas...');
      await this.yieldFrame();

      try {
        this.renderer = new THREE.WebGLRenderer({
          antialias: !this.isSoftwareGl,
          powerPreference: 'high-performance',
        });
      } catch (e) {
        this.callbacks.onLoadError?.({
          resource: 'WebGL 3D Graphics Renderer',
          detail:
            e instanceof Error
              ? e.message
              : 'Your browser could not create a WebGL rendering context. Close unused tabs or enable hardware acceleration.',
          recoverable: false,
        });
        return;
      }

      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.12;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.applySettings();
      const width = this.container.clientWidth || window.innerWidth;
      const height = Math.max(1, this.container.clientHeight || window.innerHeight);
      this.renderer.setSize(width, height);

      this.renderer.domElement.style.display = 'block';
      this.renderer.domElement.style.width = '100%';
      this.renderer.domElement.style.height = '100%';
      this.renderer.domElement.style.touchAction = 'none';
      this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        this.callbacks.onContextLost?.();
      });
      this.renderer.domElement.addEventListener('webglcontextrestored', () => {
        this.restoreAfterContextLoss();
        this.callbacks.onContextRestored?.();
      });
      this.container.innerHTML = '';
      this.container.appendChild(this.renderer.domElement);

      // Stage 3: Core scene graph & camera
      this.emitLoadStage(18, 3, TOTAL, 'Configuring Scene Graph', 'Building camera rigs and PBR reflection map...');
      await this.yieldFrame();

      this.scene = new THREE.Scene();
      const aspect = width / height;
      this.camera = new THREE.PerspectiveCamera(72, aspect, 0.08, 360);
      this.camera.rotation.order = 'YXZ';
      this.camera.add(this.weaponCameraGroup);
      this.scene.add(this.camera);
      this.scene.add(this.entityGroup);
      this.scene.add(this.heliGroup);

      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();

      // Stage 4: Environment & surface textures
      this.emitLoadStage(28, 4, TOTAL, 'Loading Environment Textures', 'Synthesizing terrain, concrete, metal, and foliage maps...');
      await this.yieldFrame();
      const deviceProfile = detectDeviceProfile();
      const texScale: 0.5 | 1 =
        deviceProfile.isMobile || this.settings.quality === 'LOW' ? 0.5 : 1;
      this.tex = createProceduralTextures(
        this.renderer.capabilities.getMaxAnisotropy(),
        texScale
      );

      // Stage 5: Launch live animated 3D loading battlefield immediately so the user sees a living world!
      this.emitLoadStage(38, 5, TOTAL, 'Loading 3D Battlefield Backdrop', 'Assembling soldier, helicopters, smoke plumes, and lighting...');
      await this.yieldFrame();
      this.menuScene = new MenuBattlefieldScene(
        aspect,
        this.tex,
        this.scene.environment,
        !this.isSoftwareGl && this.settings.quality !== 'LOW'
      );
      this.menuScene.setLoadingMode(true);
      this.mode = 'menu';
      this.attachEvents();
      this.lastTime = performance.now();
      this.startLoop();
      loopStarted = true;
      this.callbacks.onMenuSceneReady?.();

      // Stage 6: Audio system initialization (optional graceful fallback)
      let audioWarning: string | undefined;
      try {
        this.audio.applySettings(this.settings);
      } catch {
        audioWarning = 'Audio engine initialized in silent fallback mode';
      }
      this.emitLoadStage(46, 6, TOTAL, 'Initializing Audio Systems', 'Preparing weapons, footsteps, radio, and ambience synth...', audioWarning);
      await this.yieldFrame();

      // Stage 7: Character & FX pools
      this.emitLoadStage(54, 7, TOTAL, 'Loading Character Models', 'Preparing soldier rigs, particle pools, and tracers...');
      await this.yieldFrame();
      this.buildPools();

      // Stage 8: Player & helicopter animation directors
      this.emitLoadStage(62, 8, TOTAL, 'Loading Player Animations', 'Initializing helicopter insertion and cinematic camera rigs...');
      await this.yieldFrame();
      this.heliDirector = new HelicopterCinematicDirector(this.heliGroup, this.tex, this.audio);
      this.recapDirector = new Mission10RecapDirector(
        this.heliGroup,
        this.tex,
        this.audio,
        (x, z) => (this.env ? this.env.groundHeightAt(x, z) : 0),
        (pos, colorHex, count, speed) => this.spawnParticles(pos, colorHex, count, speed)
      );

      // Stage 9: Weapon viewmodels & ballistic FX
      this.emitLoadStage(70, 9, TOTAL, 'Loading Weapon Models', 'Building assault rifles, SMG, shotgun, sniper, pistol, and grenades...');
      await this.yieldFrame();
      WEAPON_ORDER.forEach((wid) => {
        const vm = createWeaponViewModel(wid, this.tex);
        vm.group.visible = wid === this.currentWeaponId;
        this.weaponCameraGroup.add(vm.group);
        this.viewModels.set(wid, vm);
      });
      this.grenadeVM = createGrenadeViewModel();
      this.weaponCameraGroup.add(this.grenadeVM.group);

      const dotGeo = new THREE.SphereGeometry(0.065, 6, 6);
      const dotMat = new THREE.MeshBasicMaterial({
        color: 0xf0be65,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      });
      for (let i = 0; i < 20; i++) {
        const dot = new THREE.Mesh(dotGeo, dotMat);
        dot.visible = false;
        this.scene.add(dot);
        this.trajDots.push(dot);
      }

      // Stage 10: Enemy AI resources
      this.emitLoadStage(78, 10, TOTAL, 'Preparing Enemy AI', 'Loading tactical squad roles, patrol logic, and radio chatter...');
      await this.yieldFrame();

      // Stage 11: Wildlife & UI artwork preload (optional fallback)
      this.emitLoadStage(84, 11, TOTAL, 'Loading Wildlife & UI Assets', 'Preloading mission dossier artwork...');
      const nextArt = getMissionArtwork(getMissionById(initialMissionId));
      const artOk = await preloadImageAsset(nextArt.imageUrl, 2500);
      if (!artOk && nextArt.imageUrl) {
        this.emitLoadStage(84, 11, TOTAL, 'Loading Wildlife & UI Assets', 'Using procedural atmospheric backdrop fallback...', 'Mission preview artwork fallback active');
      }
      await this.yieldFrame();

      // Stage 12: Physics engine (Rapier WASM with seamless analytical fallback)
      this.emitLoadStage(90, 12, TOTAL, 'Initializing Physics', 'Booting fixed-timestep Rapier 3D collision world...');
      const rapierReady = await this.physics.init();
      if (!rapierReady) {
        this.emitLoadStage(90, 12, TOTAL, 'Initializing Physics', 'Rapier WASM unavailable — analytical physics fallback active.', 'Analytical physics fallback active');
      }
      await this.yieldFrame();

      // Stage 13: Campaign resources for initial mission (non-blocking if deferred)
      this.emitLoadStage(95, 13, TOTAL, 'Loading Campaign Resources', 'Preparing operation geometry and mission objectives...');
      await this.yieldFrame();
      // Keep main menu lightweight — preload initial mission metadata and defer full heavy scene swap or build safely
      try {
        this.loadMission(initialMissionId, 'menu');
      } catch {
        this.emitLoadStage(95, 13, TOTAL, 'Loading Campaign Resources', 'Fallback to Mission 01 sector...', 'Defaulted startup sector to Mission 01');
        this.loadMission(1, 'menu');
      }

      // Stage 14: Shader warmup & ready handoff
      this.emitLoadStage(99, 14, TOTAL, 'Preparing Game World', 'Precompiling shaders for smooth frame pacing...');
      await this.yieldFrame();
      if (!this.isSoftwareGl && this.menuScene) {
        this.renderer.compile(this.scene, this.camera);
        this.renderer.compile(this.menuScene.scene, this.menuScene.camera);
      }

      if (!loopStarted) {
        this.attachEvents();
        this.lastTime = performance.now();
        this.startLoop();
      }

      // Only emit 100% once every required startup resource is confirmed ready
      this.emitLoadStage(100, 14, TOTAL, 'Ready for Deployment', 'All systems initialized.');
    } catch (err) {
      this.callbacks.onLoadError?.({
        resource: 'Core Game Engine',
        detail:
          err instanceof Error ? err.message : 'An unexpected initialization error prevented startup.',
        recoverable: loopStarted,
      });
    }
  }

  public restoreAfterContextLoss(): void {
    try {
      if (!this.renderer || !this.scene) return;
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
      this.applySettings();
      this.onResize();
      if (!this.isSoftwareGl && this.menuScene) {
        this.renderer.compile(this.scene, this.camera);
        this.renderer.compile(this.menuScene.scene, this.menuScene.camera);
      }
    } catch {
      // Safe guard if GPU context cannot be re-initialized
    }
  }

  private yieldFrame(): Promise<void> {
    return new Promise((resolve) => window.setTimeout(resolve, 45));
  }

  private buildPools(): void {
    // Particle pool (120 boxes reused for sparks, dust, debris, blood, explosions)
    for (let i = 0; i < 120; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffaa44 });
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.5,
        gravity: -18,
        scaleStart: 1,
        scaleEnd: 0,
        active: false,
      });
    }

    // Tracer line pool (28 lines)
    for (let i = 0; i < 28; i++) {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(),
        new THREE.Vector3(),
      ]);
      const mat = new THREE.LineBasicMaterial({
        color: 0xffd98a,
        transparent: true,
        opacity: 0.85,
      });
      const line = new THREE.Line(geo, mat);
      line.visible = false;
      line.frustumCulled = false;
      this.scene.add(line);
      this.tracers.push({
        line,
        life: 0,
        maxLife: 0.09,
        active: false,
      });
    }
  }

  public applySettings(next?: GameSettings): void {
    if (next) this.settings = { ...next };
    this.audio.applySettings(this.settings);
    if (!this.renderer) return;

    const qualityMap = {
      LOW: { dpr: 0.75, shadows: false, far: 175 },
      MEDIUM: { dpr: 0.9, shadows: !this.isSoftwareGl, far: 235 },
      HIGH: { dpr: 1.0, shadows: !this.isSoftwareGl, far: 310 },
      ULTRA: { dpr: Math.min(window.devicePixelRatio, 2), shadows: !this.isSoftwareGl, far: 380 },
    }[this.settings.quality];

    const baseDpr = this.isSoftwareGl ? 1 : qualityMap.dpr;
    this.renderer.setPixelRatio(Math.max(0.5, baseDpr * this.settings.resolutionScale));
    this.renderer.shadowMap.enabled = qualityMap.shadows;
    this.renderer.shadowMap.needsUpdate = true;
    if (this.camera && Math.abs(this.camera.far - qualityMap.far) > 1) {
      this.camera.far = qualityMap.far;
      this.camera.updateProjectionMatrix();
    }
  }

  public setWatchedInsertions(ids: number[]): void {
    this.watchedInsertions = new Set(ids);
  }

  public skipCinematic(): void {
    this.heliDirector?.skip();
  }

  public startMission10Recap(
    recapData: Mission10RecapData,
    onHud: (snap: RecapHudSnapshot) => void,
    onComplete: () => void
  ): void {
    if (!this.recapDirector || !this.env) {
      onComplete();
      return;
    }
    this.heliDirector?.clearAll();
    this.activeHack = null;
    this.activeAlarmPanel = null;
    this.activeTraversal = null;
    this.weaponCameraGroup.visible = false;
    this.keys.clear();
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.exitLock();
    this.mode = 'recap';
    this.audio.setMusicMode('credits');
    const extractObj = this.activeMission.objectives.find((o) => o.type === 'extract');
    const fallbackExtract: [number, number, number] = extractObj
      ? extractObj.pos
      : this.activeMission.playerSpawn;
    this.recapDirector.start(
      recapData,
      this.activeMission.playerSpawn,
      fallbackExtract,
      (snap) => {
        this.activeRecapHud = snap;
        onHud(snap);
      },
      () => {
        this.activeRecapHud = null;
        this.mode = 'ended';
        onComplete();
      }
    );
  }

  public skipMission10Recap(): void {
    this.recapDirector?.skip();
  }

  public setMode(mode: 'menu' | 'briefing' | 'playing' | 'paused' | 'ended'): void {
    const prevMode = this.mode;
    if (prevMode === 'recap' && mode !== 'ended') {
      this.recapDirector?.stop();
      this.activeRecapHud = null;
    }
    this.mode = mode;
    if (mode === 'playing') {
      this.audio.unlock();
      this.audio.setMusicMode(this.isFiringRange ? 'menu' : 'combat');
      if (prevMode === 'briefing' && this.pendingInsertion && !this.isTraining && !this.isFiringRange) {
        this.pendingInsertion = false;
        this.beginInsertionSequence();
        return;
      }
      if (this.heliDirector?.isActive()) {
        this.weaponCameraGroup.visible = false;
        this.exitLock();
        return;
      }
      this.weaponCameraGroup.visible = true;
      this.requestLock();
    } else {
      if (mode === 'menu' || mode === 'briefing') {
        this.heliDirector?.clearAll();
      }
      this.weaponCameraGroup.visible = false;
      this.keys.clear();
      this.mouseDownLeft = false;
      this.mouseDownRight = false;
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      this.touchSprint = false;
      this.touchFiring = false;
      this.touchAiming = false;
      this.touchJumpQueued = false;
      this.exitLock();
      this.audio.setMusicMode(mode === 'paused' ? 'calm' : 'menu');
    }
  }

  private beginInsertionSequence(): void {
    const mission = this.activeMission;
    const opProfile = getMissionOperation(mission.id);
    if (!this.heliDirector || !this.env || this.isTraining) {
      this.operationStage = 'active';
      this.weaponCameraGroup.visible = true;
      this.requestLock();
      this.emitHud();
      return;
    }

    const sx = mission.playerSpawn[0];
    const sz = mission.playerSpawn[2];
    const lzPos = new THREE.Vector3(sx, this.env.groundHeightAt(sx, sz), sz);
    const canSkip = this.watchedInsertions.has(mission.id);

    this.operationStage = 'deploying';
    this.weaponCameraGroup.visible = false;
    this.keys.clear();
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.exitLock();

    this.wildlife?.alertSound(lzPos, 34, true);

    this.heliDirector.startInsertion(
      mission.id,
      lzPos,
      mission.playerYaw,
      canSkip,
      (callsign, text) => this.sendRadio('SQUAD', callsign, text, 5.2),
      (exitPos) => {
        this.watchedInsertions.add(mission.id);
        this.callbacks.onInsertionWatched?.(mission.id);
        this.operationStage = 'active';
        const lim = Math.max(8, mission.bounds - 3.5);
        const fx = THREE.MathUtils.clamp(exitPos.x, -lim, lim);
        const fz = THREE.MathUtils.clamp(exitPos.z, -lim, lim);
        this.playerPos.set(fx, this.env ? this.env.groundHeightAt(fx, fz) : exitPos.y, fz);
        this.physics.resolvePlayerCollisions(this.playerPos, 0.46, 1.9);
        this.playerYaw = mission.playerYaw;
        this.playerPitch = 0;
        const eyeH = this.crouching ? 1.12 : 1.72;
        this.camera.position.set(this.playerPos.x, this.playerPos.y + eyeH, this.playerPos.z);
        this.camera.rotation.set(this.playerPitch, this.playerYaw, 0, 'YXZ');
        this.weaponCameraGroup.visible = true;
        this.audio.playObjectiveComplete();
        this.setBanner('OPERATION ACTIVATED', `${mission.operation} · LIVE`, 3.6);
        this.sendRadio('COMMAND', 'COMMAND', opProfile.activationLine, 4.8);
        this.pushNotification('MISSION OBJECTIVE UPDATED', 'good');
        if (mission.id === 10) {
          this.mission10Recorder.record(
            'insertion',
            this.missionTimer,
            lzPos,
            this.playerPos,
            this.playerYaw,
            'VALKYRIE-1 Touchdown',
            mission.location
          );
        }
        if (this.mode === 'playing') {
          this.requestLock();
        }
        this.emitHud();
      },
      mission.code,
      mission.title
    );
    this.emitHud();
  }

  public setLoadoutAndDifficulty(loadout: LoadoutConfig, difficulty: DifficultyId): void {
    this.loadout = { ...loadout };
    this.difficulty = difficulty;
    this.emitHud();
  }

  public loadTrainingMission(targetMode: 'menu' | 'briefing' | 'playing'): void {
    this.loadMissionDef(TRAINING_MISSION, targetMode);
  }

  public loadFiringRangeMission(targetMode: 'playing' | 'briefing' = 'playing'): void {
    this.loadMissionDef(FIRING_RANGE_MISSION, targetMode);
  }

  public loadMission(missionId: number, targetMode: 'menu' | 'briefing' | 'playing'): void {
    const mission =
      missionId === -1
        ? FIRING_RANGE_MISSION
        : missionId === 0
          ? TRAINING_MISSION
          : getMissionById(missionId);
    this.loadMissionDef(mission, targetMode);
  }

  /**
   * Real asynchronous mission asset loader:
   * - Safely unloads previous mission resources so all 10 environments never stay in RAM simultaneously
   * - Preloads mission artwork with timeout fallback
   * - Yields frames between genuine build stages and reports exact progress
   * - Throws clean errors on failure so the UI can show Retry / Return to Menu
   */
  public async loadMissionAsync(
    missionId: number,
    targetMode: 'menu' | 'briefing' | 'playing',
    onProgress?: (ev: LoadingProgressEvent) => void
  ): Promise<void> {
    const TOTAL = 8;
    const mission =
      missionId === -1
        ? FIRING_RANGE_MISSION
        : missionId === 0
          ? TRAINING_MISSION
          : getMissionById(missionId);

    const report = (
      progress: number,
      stageIndex: number,
      stageLabel: string,
      statusText: string,
      warning?: string
    ) => {
      onProgress?.({ progress, stageIndex, totalStages: TOTAL, stageLabel, statusText, warning });
    };

    // 1. Unload previous mission resources safely
    report(10, 1, 'Unloading Previous Sector', 'Releasing previous terrain, enemies, wildlife, and physics bodies...');
    await this.yieldFrame();
    if (this.wildlife) {
      this.wildlife.dispose();
      this.wildlife = null;
    }
    if (this.director) {
      this.director.dispose();
      this.director = null;
    }
    this.heliDirector?.clearAll();
    if (this.env) {
      this.env.dispose();
      this.env = null;
    }
    this.clearRangeTargets();
    while (this.entityGroup.children.length > 0) {
      this.entityGroup.remove(this.entityGroup.children[0]);
    }

    // 2. Preload mission artwork with timeout guard (never hangs loading)
    report(24, 2, 'Loading Mission Artwork', `Streaming briefing visuals for ${mission.title}...`);
    const art = getMissionArtwork(mission);
    const artOk = await preloadImageAsset(art.imageUrl, 2800);
    if (!artOk && art.imageUrl) {
      report(24, 2, 'Loading Mission Artwork', 'Using atmospheric fallback visual...', 'Artwork fallback active');
    }
    await this.yieldFrame();

    // 3. Configure mission audio & ambience biome
    report(38, 3, 'Preparing Mission Audio', `Tuning ${mission.biome} ambience and tactical radio channels...`);
    try {
      this.audio.setAmbienceBiome(mission.biome);
    } catch {
      // Optional audio fallback
    }
    await this.yieldFrame();

    // 4. Check physics readiness
    report(52, 4, 'Preparing Physics Geometry', 'Resetting fixed-timestep collision world...');
    await this.physics.init();
    await this.yieldFrame();

    // 5. Build terrain, buildings, props, textures, enemy AI, wildlife, objectives
    report(68, 5, 'Loading Terrain & Architecture', `Building ${mission.location} environment and cover...`);
    await this.yieldFrame();

    // Build scene synchronously inside safe guard (if targetMode is 'playing', defer switching audio/lock until complete)
    this.loadMissionDef(mission, targetMode === 'playing' ? 'briefing' : targetMode);

    // 6. Verify AI & wildlife entities
    report(80, 6, 'Initializing Enemy AI & Wildlife', `Deploying ${this.enemies.length} hostile units and sector fauna...`);
    await this.yieldFrame();

    // 7. Shader precompile for smooth first frame in gameplay
    report(92, 7, 'Compiling Mission Shaders', 'Warming up WebGL materials and lighting...');
    await this.yieldFrame();
    if (!this.isSoftwareGl && this.renderer && this.scene && this.camera) {
      this.renderer.compile(this.scene, this.camera);
    }

    // 8. Activate target mode cleanly after all assets succeed
    report(99, 8, 'Finalizing Deployment', 'Syncing objectives and equipment...');
    await this.yieldFrame();
    if (targetMode === 'playing') {
      if (!this.isTraining && !this.isFiringRange) {
        this.pendingInsertion = false;
        this.setMode('playing');
        this.beginInsertionSequence();
      } else {
        this.operationStage = 'active';
        this.setMode('playing');
        this.pushNotification(
          this.isFiringRange ? 'FIRING RANGE LIVE · [N] NVG' : 'NEW OBJECTIVE',
          this.isFiringRange ? 'good' : 'neutral'
        );
      }
      this.emitHud();
    }

    report(100, 8, 'Ready for Deployment', `${mission.code} loaded successfully.`);
  }

  private clearRangeTargets(): void {
    const disposedGeos = new Set<THREE.BufferGeometry>();
    const disposedMats = new Set<THREE.Material>();
    for (const rt of this.rangeTargets) {
      this.entityGroup.remove(rt.group);
      rt.group.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          if (!disposedGeos.has(child.geometry)) {
            disposedGeos.add(child.geometry);
            child.geometry.dispose();
          }
          const mat = child.material;
          if (mat instanceof THREE.Material && !disposedMats.has(mat)) {
            disposedMats.add(mat);
            mat.dispose();
          }
        }
      });
    }
    this.rangeTargets = [];
  }

  private spawnRangeTargets(): void {
    if (!this.env) return;
    const baseGeo = new THREE.BoxGeometry(1.1, 0.14, 0.5);
    const postGeo = new THREE.BoxGeometry(0.1, 0.55, 0.1);
    const torsoGeo = new THREE.BoxGeometry(0.72, 1.02, 0.08);
    const headGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.09, 14);
    headGeo.rotateX(Math.PI / 2);
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x363d3c, roughness: 0.85, metalness: 0.35 });

    for (const def of FIRING_RANGE_TARGETS) {
      const gy = this.env.groundHeightAt(def.pos[0], def.pos[2]) + def.pos[1];
      const group = new THREE.Group();
      group.position.set(def.pos[0], gy, def.pos[2]);

      const base = new THREE.Mesh(baseGeo, baseMat);
      base.position.y = 0.07;
      group.add(base);

      const pivot = new THREE.Group();
      pivot.position.y = 0.12;
      group.add(pivot);

      const post = new THREE.Mesh(postGeo, baseMat);
      post.position.y = 0.27;
      pivot.add(post);

      const plateMat = new THREE.MeshStandardMaterial({
        color: 0xc2ccd0,
        roughness: 0.42,
        metalness: 0.65,
        emissive: 0x000000,
        emissiveIntensity: 0,
      });
      const torso = new THREE.Mesh(torsoGeo, plateMat);
      torso.position.y = 1.02;
      pivot.add(torso);

      const headMat = new THREE.MeshStandardMaterial({
        color: 0xe2a442,
        roughness: 0.38,
        metalness: 0.62,
        emissive: 0x000000,
        emissiveIntensity: 0,
      });
      const head = new THREE.Mesh(headGeo, headMat);
      head.position.y = 1.76;
      pivot.add(head);

      this.entityGroup.add(group);
      this.rangeTargets.push({
        def,
        group,
        pivot,
        pos: new THREE.Vector3(def.pos[0], gy, def.pos[2]),
        baseX: def.pos[0],
        baseZ: def.pos[2],
        knockedDown: false,
        resetTimer: 0,
        hitFlash: 0,
        plateMat,
        headMat,
      });
    }
  }

  private loadMissionDef(mission: MissionDef, targetMode: 'menu' | 'briefing' | 'playing'): void {
    this.activeMission = mission;
    this.isTraining = mission.id === 0;
    this.isFiringRange = mission.id === -1;
    this.resetTrainingTracking();
    this.grenadeThrownCount = 0;
    this.audio.setAmbienceBiome(mission.biome);

    // Clear previous environment & dynamic entities
    if (this.wildlife) {
      this.wildlife.clear();
    }
    if (this.director) {
      this.director.clearConvoys();
    }
    this.heliDirector?.clearAll();
    if (this.env) {
      this.env.dispose();
      this.env = null;
    }
    this.clearRangeTargets();
    while (this.entityGroup.children.length > 0) {
      this.entityGroup.remove(this.entityGroup.children[0]);
    }
    this.enemies = [];
    this.objectives = [];
    this.pickups = [];
    this.switches = [];
    this.clearSpecOps();
    this.activeGrenades = [];
    this.notifications = [];
    this.trajDots.forEach((d) => (d.visible = false));

    const shadowsOn = !this.isSoftwareGl && this.settings.quality !== 'LOW';
    this.env = buildMissionEnvironment(
      mission,
      this.scene,
      this.physics,
      this.tex,
      shadowsOn,
      this.settings.quality
    );

    // Capture baseline lights & fog for real-time Night Vision Goggles (NVG) boost
    this.nvgHemiLight = null;
    this.nvgKeyLight = null;
    this.nvgRimLight = null;
    for (const child of this.env.group.children) {
      if (child instanceof THREE.HemisphereLight) {
        this.nvgHemiLight = child;
        this.baseHemiIntensity = child.intensity;
      } else if (child instanceof THREE.DirectionalLight) {
        if (!this.nvgKeyLight) {
          this.nvgKeyLight = child;
          this.baseSunIntensity = child.intensity;
        } else {
          this.nvgRimLight = child;
          this.baseRimIntensity = child.intensity;
        }
      }
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.baseFogColor.copy(this.scene.fog.color);
      this.baseFogDensity = this.scene.fog.density;
    }
    this.nvgActive = false;
    this.nvgBlend = 0;
    this.nvgBattery = 100;

    // Configure obstacle-aware helicopter flight corridors and biome rotor-wash tint
    const heliObstacles: { x: number; z: number; w: number; d: number; topY: number }[] = [];
    (mission.enterableBuildings ?? []).forEach((b) => {
      const baseH = this.env ? this.env.groundHeightAt(b.pos[0], b.pos[2]) : b.pos[1];
      heliObstacles.push({
        x: b.pos[0],
        z: b.pos[2],
        w: b.size[0],
        d: b.size[2],
        topY: baseH + b.size[1],
      });
    });
    mission.props.forEach((p) => {
      if (
        p.type === 'building' ||
        p.type === 'bunker' ||
        p.type === 'tower' ||
        p.type === 'crane' ||
        p.type === 'radar'
      ) {
        const [w, h, d] =
          p.size ??
          (p.type === 'tower'
            ? [3.2, 7.2, 3.2]
            : p.type === 'crane'
              ? [6, 16, 6]
              : p.type === 'radar'
                ? [4, 7.5, 4]
                : [10, 4.5, 8]);
        const baseH = this.env ? this.env.groundHeightAt(p.pos[0], p.pos[2]) : p.pos[1];
        heliObstacles.push({
          x: p.pos[0],
          z: p.pos[2],
          w,
          d,
          topY: baseH + h,
        });
      }
    });
    this.heliDirector?.configureEnvironment(
      (x, z) => this.env?.groundHeightAt(x, z) ?? 0,
      heliObstacles,
      mission.biome
    );

    // Cache real 3D geometry bounds for the tactical minimap
    this.staticMinimapBuildings = [];
    (mission.enterableBuildings ?? []).forEach((b) => {
      this.staticMinimapBuildings.push({
        x: b.pos[0],
        z: b.pos[2],
        w: b.size[0],
        d: b.size[2],
        rotY: b.rotY ?? 0,
        kind: 'enterable',
      });
    });
    mission.props.forEach((p) => {
      if (p.type === 'building' || p.type === 'bunker' || p.type === 'tower') {
        const [w, , d] = p.size ?? (p.type === 'tower' ? [3.2, 7.2, 3.2] : [10, 4.5, 8]);
        this.staticMinimapBuildings.push({
          x: p.pos[0],
          z: p.pos[2],
          w,
          d,
          rotY: p.rotY ?? 0,
          kind: 'building',
        });
      } else if (p.type === 'container') {
        this.staticMinimapBuildings.push({
          x: p.pos[0],
          z: p.pos[2],
          w: 2.6,
          d: 6.4,
          rotY: p.rotY ?? 0,
          kind: 'cover',
        });
      } else if (p.type === 'vehicle') {
        this.staticMinimapBuildings.push({
          x: p.pos[0],
          z: p.pos[2],
          w: 2.5,
          d: 4.9,
          rotY: p.rotY ?? 0,
          kind: 'vehicle',
        });
      }
    });
    this.staticMinimapRoads = (mission.roads ?? []).map((rd) => ({
      x: rd.pos[0],
      z: rd.pos[2],
      w: rd.width,
      l: rd.length,
      rotY: rd.rotY ?? 0,
      kind: rd.kind ?? 'asphalt',
    }));

    // Living wildlife ecosystem (roaming zones, animations, audio reactions)
    if (!this.wildlife) {
      this.wildlife = new WildlifeSystem(this.scene, this.physics, this.env.groundHeightAt);
    } else {
      this.wildlife.dispose();
      this.wildlife = new WildlifeSystem(this.scene, this.physics, this.env.groundHeightAt);
    }
    this.wildlife.spawnGroups(mission.wildlife ?? [], mission.bounds);

    // Dynamic enemy spawn director (hidden entries, restricted zones, arriving convoys)
    if (!this.director) {
      this.director = new EnemySpawnDirector(this.scene, this.tex, this.env.groundHeightAt);
    } else {
      this.director.dispose();
      this.director = new EnemySpawnDirector(this.scene, this.tex, this.env.groundHeightAt);
    }
    this.director.configure(mission.spawnEntries ?? [], mission.restrictedZones ?? [], 8 + mission.id);

    // Reset player
    const sx = mission.playerSpawn[0];
    const sz = mission.playerSpawn[2];
    const sy = this.env.groundHeightAt(sx, sz);
    this.playerPos.set(sx, sy, sz);
    this.checkpointPos.copy(this.playerPos);
    this.checkpointActive = false;
    this.playerVel.set(0, 0, 0);
    this.playerYaw = mission.playerYaw;
    this.playerPitch = 0;
    const diffCfg = DIFFICULTY_CONFIGS[this.difficulty];
    const gadget = this.loadout.gadget;
    this.health = 100;
    this.maxArmor = gadget === 'ballistic_plate' ? 135 : 100;
    this.armor = this.isFiringRange
      ? this.maxArmor
      : Math.min(this.maxArmor, diffCfg.startingArmor + (gadget === 'ballistic_plate' ? 35 : 0));
    this.stamina = 100;
    this.crouching = false;
    this.sprinting = false;
    this.ads = false;
    this.reloading = false;
    this.reloadTimer = 0;
    this.inspecting = false;
    this.inspectTimer = 0;
    this.grenadeCharging = false;
    this.grenadeCharge = 0;
    this.grenadeThrowAnim = 0;
    this.healing = false;
    this.healTimer = 0;
    this.healCooldown = 0;
    this.healLabel = null;
    this.healTierUsed = null;
    this.medkitsSmall = this.isFiringRange ? 2 : diffCfg.startingMedkitsSmall + (gadget === 'extra_medkits' ? 1 : 0);
    this.medkitsStandard = this.isFiringRange ? 2 : diffCfg.startingMedkitsStandard + (gadget === 'extra_medkits' ? 1 : 0);
    this.medkitsAdvanced = this.isFiringRange ? 1 : 0;
    this.radarScanLeft = 0;
    this.radarScanCooldown = 0;
    const startWeapon: WeaponId = this.isTraining ? 'assault' : this.loadout.primary;
    this.currentWeaponId = startWeapon;
    this.maxGrenades = gadget === 'extra_frags' ? 7 : 5;
    this.grenades = this.isFiringRange
      ? this.maxGrenades
      : Math.min(this.maxGrenades, diffCfg.startingGrenades + (gadget === 'extra_frags' ? 2 : 0));
    WEAPON_ORDER.forEach((wid) => {
      const def = WEAPONS[wid];
      this.weaponAmmo[wid] = {
        mag: def.magSize,
        reserve: def.reserveMax - def.magSize,
      };
      const vm = this.viewModels.get(wid);
      if (vm) vm.group.visible = wid === startWeapon;
    });
    if (this.grenadeVM) this.grenadeVM.group.visible = false;

    // Reset mission stats
    this.missionTimer = 0;
    this.kills = 0;
    this.headshots = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.score = 0;
    this.intelCollected = 0;
    this.defendProgress = null;
    this.interactProgress = 0;
    this.hitMarker = 0;
    this.hitMarkerHeadshot = false;
    this.damageFlash = 0;
    this.cameraRoll = 0;
    this.playerVel.set(0, 0, 0);
    this.mission10Recorder.reset(mission.id === 10);
    this.activeRecapHud = null;
    this.recapDirector?.stop();

    // Build objectives
    mission.objectives.forEach((objDef) => {
      const oy = this.env!.groundHeightAt(objDef.pos[0], objDef.pos[2]) + objDef.pos[1];
      const prop = createObjectiveProp(objDef.type, this.tex);
      prop.group.position.set(objDef.pos[0], oy, objDef.pos[2]);
      if (objDef.type === 'boss') {
        prop.group.visible = false;
      }
      this.entityGroup.add(prop.group);
      this.objectives.push({
        def: objDef,
        pos: new THREE.Vector3(objDef.pos[0], oy, objDef.pos[2]),
        group: prop.group,
        glowMesh: prop.glowMesh,
        ringMesh: prop.ringMesh,
        completed: false,
        progress: 0,
        hp: objDef.hp ?? 150,
        maxHp: objDef.hp ?? 150,
        waveSpawned: false,
      });
    });

    // Spawn wave 0 enemies
    mission.enemies
      .filter((e) => !e.wave || e.wave === 0)
      .forEach((e) => this.spawnEnemy(e.archetype, e.pos, e.patrol));

    // Spawn mission pickups (upgrade legacy 'health' to tiered medkits for variety)
    let medIdx = 0;
    mission.pickups.forEach((pk) => {
      const kind: PickupKind =
        pk.type === 'health'
          ? medIdx++ === 0
            ? 'medkit_small'
            : medIdx === 2
              ? 'medkit_standard'
              : 'medkit_advanced'
          : pk.type;
      this.spawnPickup(kind, pk.pos);
    });

    // Guarantee extra tiered medkits, grenade resupply, and 2 hidden intel briefcases in every campaign mission
    if (!this.isFiringRange) {
      const coverPts = mission.coverPoints ?? [];
      const enterables = mission.enterableBuildings ?? [];
      const placeExtra = (kind: PickupKind, rawX: number, rawZ: number) => {
        const lim = mission.bounds - 5;
        let cx = THREE.MathUtils.clamp(rawX, -lim, lim);
        let cz = THREE.MathUtils.clamp(rawZ, -lim, lim);
        // Push clear of any solid exterior building or large static obstacle collider
        for (let attempt = 0; attempt < 8; attempt++) {
          const hit = this.physics.statics.find(
            (s) =>
              s.half.y > 0.8 &&
              cx >= s.min.x - 1.1 &&
              cx <= s.max.x + 1.1 &&
              cz >= s.min.z - 1.1 &&
              cz <= s.max.z + 1.1
          );
          if (!hit) break;
          const dx = cx >= hit.center.x ? 1 : -1;
          const dz = cz >= hit.center.z ? 1 : -1;
          if (attempt % 2 === 0) {
            cz = THREE.MathUtils.clamp(hit.center.z + dz * (hit.half.z + 1.8), -lim, lim);
          } else {
            cx = THREE.MathUtils.clamp(hit.center.x + dx * (hit.half.x + 1.8), -lim, lim);
          }
        }
        this.spawnPickup(kind, [cx, 0, cz]);
      };

      if (mission.id <= 0 && enterables.length > 0) {
        placeExtra('medkit_standard', enterables[0].pos[0] + 1.2, enterables[0].pos[2] + 0.6);
        placeExtra('intel_collectible', enterables[0].pos[0] - 1.4, enterables[0].pos[2] - 0.8);
      } else if (coverPts.length >= 2) {
        placeExtra('medkit_standard', coverPts[0][0] + 1.6, coverPts[0][2] + 1.2);
        placeExtra('intel_collectible', coverPts[coverPts.length - 1][0] + 1.4, coverPts[coverPts.length - 1][2] + 1.8);
        placeExtra('intel_collectible', -coverPts[0][0] * 0.78, -coverPts[0][2] * 0.78);
        placeExtra('medkit_advanced', mission.bounds * 0.36, -mission.bounds * 0.22);
      } else {
        placeExtra('intel_collectible', -mission.bounds * 0.45, -mission.bounds * 0.3);
        placeExtra('intel_collectible', mission.bounds * 0.42, -mission.bounds * 0.25);
        placeExtra('medkit_standard', -mission.bounds * 0.35, mission.bounds * 0.2);
        placeExtra('medkit_advanced', mission.bounds * 0.38, mission.bounds * 0.15);
      }
      // Always place one bonus small medkit + grenade box near spawn route for immediate tactical play
      placeExtra('medkit_small', sx + 4.2, sz - 4.5);
      placeExtra('grenade', sx - 4.5, sz - 6.0);

      // Interactive tactical radar switch panel near central area
      const swX = coverPts.length > 1 ? coverPts[Math.floor(coverPts.length / 2)][0] + 1.6 : sx + 7;
      const swZ = coverPts.length > 1 ? coverPts[Math.floor(coverPts.length / 2)][2] + 1.6 : sz - 12;
      const swY = this.env.groundHeightAt(swX, swZ);
      const swModel = createSwitchPanelModel();
      swModel.group.position.set(swX, swY, swZ);
      this.entityGroup.add(swModel.group);
      this.switches.push({
        pos: new THREE.Vector3(swX, swY, swZ),
        group: swModel.group,
        lever: swModel.lever,
        ledMat: swModel.ledMat,
        used: false,
        cooldown: 0,
      });
    } else {
      // Enemy-free Firing Range pop-up steel target gallery
      this.spawnRangeTargets();
    }

    // Spawn mission-specific Special Forces infrastructure (hacking, alarms, ropes, ziplines)
    this.spawnMissionSpecOps(mission);

    this.intelTotal = this.pickups.filter((p) => p.type === 'intel_collectible').length;

    // Reset operation stage & radio state for the newly loaded mission
    this.deploymentBeacon = null;
    this.extractionTimer = 0;
    this.operationBanner = null;
    this.activeRadio = null;
    this.enemyRadioGlobalCooldown = 3;
    this.lowHealthRadioSent = false;
    this.pttTransmitting = false;
    this.pendingInsertion = false;

    if (!this.isTraining && !this.isFiringRange && targetMode === 'briefing') {
      // Queue full 3D helicopter insertion for when the player deploys from Command Center
      this.operationStage = 'deploying';
      this.pendingInsertion = true;
      this.setMode(targetMode);
      this.emitHud();
      return;
    }

    if (!this.isTraining && !this.isFiringRange && targetMode === 'playing') {
      this.setMode('playing');
      this.beginInsertionSequence();
      return;
    }

    this.operationStage = 'active';
    this.setMode(targetMode);
    if (targetMode === 'playing') {
      this.pushNotification(
        this.isFiringRange ? 'FIRING RANGE LIVE · [N] NVG' : 'NEW OBJECTIVE',
        this.isFiringRange ? 'good' : 'neutral'
      );
    }
    this.emitHud();
  }

  private spawnPickup(kind: PickupKind, pos: [number, number, number]): void {
    if (!this.env) return;
    const py = this.env.groundHeightAt(pos[0], pos[2]) + pos[1];
    const mesh = createPickupModel(kind);
    mesh.position.set(pos[0], py, pos[2]);
    this.entityGroup.add(mesh);
    this.pickups.push({
      type: kind,
      pos: new THREE.Vector3(pos[0], py, pos[2]),
      mesh,
      collected: false,
    });
  }

  public respawnAtCheckpoint(): void {
    this.playerPos.copy(this.checkpointPos);
    this.playerVel.set(0, 0, 0);
    this.health = 100;
    this.armor = 50;
    this.stamina = 100;
    this.damageFlash = 0;
    this.setMode('playing');
    this.pushNotification('CHECKPOINT RESTORED', 'good');
  }

  private spawnEnemy(
    archetype: EnemyArchetype,
    pos: [number, number, number],
    patrol?: [number, number, number][]
  ): void {
    if (!this.env) return;
    const rig = createEnemyRig(archetype, this.tex);
    const y = this.env.groundHeightAt(pos[0], pos[2]) + pos[1];
    rig.group.position.set(pos[0], y, pos[2]);
    this.entityGroup.add(rig.group);

    const diffCfg = DIFFICULTY_CONFIGS[this.difficulty];
    const hpScale = this.activeMission.enemyHpScale * diffCfg.enemyHpMult;
    const dmgScale = this.activeMission.enemyDamageScale * diffCfg.enemyDamageMult;

    const baseHp =
      archetype === 'boss'
        ? 850
        : archetype === 'heavy'
          ? 185
          : archetype === 'sniper'
            ? 90
            : archetype === 'scout'
              ? 78
              : 105;
    const speed =
      archetype === 'scout'
        ? 5.6
        : archetype === 'boss'
          ? 3.8
          : archetype === 'heavy'
            ? 3.1
            : archetype === 'sniper'
              ? 2.8
              : 4.1;
    const damage =
      archetype === 'boss'
        ? 16
        : archetype === 'sniper'
          ? 24
          : archetype === 'heavy'
            ? 12
            : 9;
    const fireRate =
      archetype === 'boss'
        ? 3.5
        : archetype === 'heavy'
          ? 2.6
          : archetype === 'sniper'
            ? 0.55
            : archetype === 'scout'
              ? 2.2
              : 1.75;

    const patrolPts = (patrol ?? []).map(
      (pt) => new THREE.Vector3(pt[0], this.env!.groundHeightAt(pt[0], pt[2]), pt[2])
    );

    const profile = getEnemyTacticalProfile(
      archetype,
      patrolPts.length > 0,
      this.activeMission.weather,
      this.activeMission.indoor,
      TACTICAL_AI_CONFIG,
      this.enemies.length
    );

    // Orient enemy naturally along patrol route or compound facing (never randomly locked on spawn)
    let homeYaw = Math.PI * 0.25;
    if (patrolPts.length > 1) {
      homeYaw = Math.atan2(patrolPts[1].x - pos[0], patrolPts[1].z - pos[2]);
    } else if (archetype === 'sniper' || archetype === 'boss') {
      // Snipers and commanders watch forward toward center/approach lane
      homeYaw = Math.atan2(-pos[0], -pos[2]);
    } else {
      homeYaw = Math.atan2(pos[0] * 0.5, pos[2] * 0.5 + 1);
    }

    const homePos = new THREE.Vector3(pos[0], y, pos[2]);

    this.enemies.push({
      id: this.nextEnemyId++,
      archetype,
      personality: profile.personality,
      squadRole: profile.squadRole,
      squadOrder: 'none',
      rig,
      pos: homePos.clone(),
      homePos,
      homeYaw,
      vel: new THREE.Vector3(),
      yaw: homeYaw,
      hp: Math.round(baseHp * hpScale),
      maxHp: Math.round(baseHp * hpScale),
      speed,
      damage: damage * dmgScale,
      fireCooldown: 0.65 + Math.random() * 0.85,
      fireRate,
      mag: archetype === 'heavy' || archetype === 'boss' ? 24 : archetype === 'sniper' ? 5 : 14,
      maxMag: archetype === 'heavy' || archetype === 'boss' ? 24 : archetype === 'sniper' ? 5 : 14,
      reloadTimer: 0,
      visualRange: profile.visualRange * diffCfg.enemyVisualMult,
      hearingRange: profile.hearingRange,
      engageRange: profile.engageRange,
      fovCos: profile.fovCos,
      radioRadius: profile.radioRadius,
      searchDuration: profile.searchDuration,
      suspicionRate: profile.suspicionRate * diffCfg.enemyReactionMult,
      usesCoverAggressively: profile.usesCoverAggressively,
      canChaseFar: profile.canChaseFar,
      suspicion: 0,
      targetIdentified: false,
      timeSinceSeen: 99,
      aimDelay: TACTICAL_AI_CONFIG.firstShotReactionDelay / diffCfg.enemyReactionMult,
      radioCooldown: 0,
      scanPhase: Math.random() * Math.PI * 2,
      state: patrolPts.length > 0 ? 'PATROL' : 'IDLE',
      stateTimer: 1.5 + Math.random() * 2.5,
      patrol: patrolPts,
      patrolIndex: 0,
      lastKnownPlayer: null,
      coverTarget: null,
      hitFlashTimer: 0,
      walkPhase: Math.random() * Math.PI * 2,
      alive: true,
      deathTimer: 0,
      strafeDir: Math.random() > 0.5 ? 1 : -1,
      radioReportedTimer: 0,
      grenadeAvoidTarget: null,
      grenadeAvoidTimer: 0,
      lastHasLos: false,
    });
  }

  private notifyEnemiesOfSound(origin: THREE.Vector3, soundRadius: number, loudness: number): void {
    for (let i = 0; i < this.enemies.length; i++) {
      const en = this.enemies[i];
      if (!en.alive) continue;
      if (en.state === 'COMBAT' || en.state === 'TAKE_COVER' || en.state === 'DETECTED') continue;
      const effectiveRange = Math.min(en.hearingRange, soundRadius * loudness);
      const dist = en.pos.distanceTo(origin);
      if (dist > effectiveRange) continue;

      // Only update approximate sound location; still requires LOS before shooting!
      en.lastKnownPlayer = origin.clone();
      en.suspicion = Math.max(en.suspicion, loudness >= 0.9 ? 0.5 : 0.3);
      if (dist < effectiveRange * 0.45 && loudness >= 0.9) {
        en.state = 'ALERT';
        en.stateTimer = Math.max(en.stateTimer, en.searchDuration * 0.75);
      } else if (en.state === 'IDLE' || en.state === 'PATROL' || en.state === 'RETURN_TO_PATROL') {
        en.state = 'SUSPICIOUS';
        en.stateTimer = 3.2 + Math.random() * 1.4;
      }
    }
  }

  private broadcastRadioAlert(caller: EnemyEntity, alertPos: THREE.Vector3): void {
    caller.radioCooldown = TACTICAL_AI_CONFIG.radioCooldown;
    caller.radioReportedTimer = Math.max(caller.radioReportedTimer, 7.0);
    const isOfficer = caller.squadRole === 'commander' || caller.squadRole === 'squad_leader';
    let orderIdx = 0;
    for (let i = 0; i < this.enemies.length; i++) {
      const mate = this.enemies[i];
      if (!mate.alive || mate.id === caller.id) continue;
      if (mate.pos.distanceTo(caller.pos) > caller.radioRadius) continue;
      if (mate.state === 'COMBAT' || mate.state === 'TAKE_COVER' || mate.state === 'DETECTED') continue;

      // Differentiate tactical squad assignments by role instead of converging identically
      const flankPos = alertPos.clone();
      const baseAng = Math.atan2(mate.pos.z - alertPos.z, mate.pos.x - alertPos.x);
      if (mate.squadRole === 'sniper' || mate.squadRole === 'guard') {
        mate.squadOrder = 'hold_objective';
        mate.state = 'SUSPICIOUS';
        mate.stateTimer = isOfficer ? 7.5 : 5.0;
      } else if (mate.squadRole === 'heavy') {
        mate.squadOrder = 'suppress_cover';
        const cover = this.findNearestCover(mate.pos);
        mate.coverTarget = cover;
        mate.state = cover ? 'TAKE_COVER' : 'ALERT';
        mate.stateTimer = isOfficer ? mate.searchDuration : 5.5;
      } else if (mate.squadRole === 'recon' || mate.squadRole === 'assault' || orderIdx % 3 !== 2) {
        const isLeft = orderIdx % 2 === 0;
        mate.squadOrder = isLeft ? 'flank_left' : 'flank_right';
        const ang = (isLeft ? 1 : -1) * (Math.PI * 0.34 + Math.floor(orderIdx / 2) * 0.22);
        const rad = isOfficer ? 7.2 : 4.8;
        flankPos.x += Math.cos(baseAng + ang) * rad;
        flankPos.z += Math.sin(baseAng + ang) * rad;
        mate.state = isOfficer ? 'ALERT' : 'SUSPICIOUS';
        mate.stateTimer = isOfficer ? mate.searchDuration : 5.2;
      } else {
        mate.squadOrder = 'investigate';
        mate.state = 'ALERT';
        mate.stateTimer = mate.searchDuration * 0.85;
      }
      orderIdx++;
      mate.lastKnownPlayer = flankPos;
      mate.radioReportedTimer = Math.max(mate.radioReportedTimer, isOfficer ? 9.0 : 6.2);
      mate.suspicion = Math.max(mate.suspicion, isOfficer ? 0.72 : 0.52);
    }
    this.triggerEnemyRadio('contact', isOfficer ? 'ENEMY COMMAND' : 'HOSTILE RADIO');
  }

  private sendRadio(speaker: RadioSpeaker, callsign: string, text: string, durationSec = 4.6): void {
    this.activeRadio = {
      id: this.nextRadioId++,
      speaker,
      callsign,
      text,
      active: true,
      timer: durationSec,
    };
    this.audio.playRadioVoice(text, speaker);
    this.emitHud();
  }

  private triggerEnemyRadio(kind: keyof typeof ENEMY_RADIO_LINES, callsign = 'HOSTILE RADIO'): void {
    if (this.isTraining || this.enemyRadioGlobalCooldown > 0) return;
    const pool = ENEMY_RADIO_LINES[kind];
    const line = pool[Math.floor(Math.random() * pool.length)];
    this.enemyRadioGlobalCooldown = kind === 'contact' ? 8.5 : 11.0;
    this.sendRadio('ENEMY', callsign, line, 4.0);
  }

  private setBanner(title: string, subtitle: string, durationSec = 3.2): void {
    this.operationBanner = { title, subtitle, timer: durationSec };
  }

  public sendPlayerRadioCommand(cmd: 'sitrep' | 'intel' | 'extract'): void {
    if (this.mode !== 'playing' || this.pttCooldown > 0) return;
    const op = getMissionOperation(this.activeMission.id);
    this.pttCooldown = 2.8;
    this.audio.playRadioSquelch(true);
    if (cmd === 'intel') {
      const aliveCount = this.enemies.filter((e) => e.alive).length;
      if (this.radarScanCooldown <= 0) {
        this.triggerRadarScan(true);
        this.radarScanCooldown = 14;
      }
      this.sendRadio(
        'COMMAND',
        'COMMAND',
        `Copy Viper One. Tactical sweep transmitted — ${aliveCount} hostiles remain in sector.`,
        4.4
      );
    } else if (cmd === 'extract') {
      const ready = this.allRequiredBeforeExtractDone();
      this.sendRadio(
        'COMMAND',
        'COMMAND',
        ready
          ? op.extractionReadyLine
          : `Extraction held until primary objectives are completed, Viper One.`,
        4.6
      );
    } else {
      const activeObj = this.objectives.find((o) => !o.completed);
      this.sendRadio(
        'COMMAND',
        'COMMAND',
        activeObj
          ? `Viper One, current priority: ${activeObj.def.label}. ${op.statusReportLine}`
          : op.statusReportLine,
        4.8
      );
    }
  }

  private pushNotification(text: string, tone: HudNotification['tone']): void {
    const id = this.nextNotifId++;
    this.notifications.push({ id, text, tone });
    if (this.notifications.length > 3) this.notifications.shift();
    window.setTimeout(() => {
      this.notifications = this.notifications.filter((n) => n.id !== id);
    }, 2800);
  }

  public requestLock(): void {
    try {
      const el = this.renderer?.domElement;
      if (el && el.requestPointerLock) {
        const res = el.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') res.catch(() => {});
      }
    } catch {
      // Fallback drag-look works if Pointer Lock unavailable
    }
  }

  public exitLock(): void {
    try {
      if (document.pointerLockElement && document.exitPointerLock) {
        document.exitPointerLock();
      }
    } catch {
      // ignore
    }
  }

  // ---- Multi-touch Mobile Controls API ----
  public setTouchMove(x: number, y: number, sprint: boolean): void {
    this.touchMoveX = Math.max(-1, Math.min(1, x));
    this.touchMoveY = Math.max(-1, Math.min(1, y));
    this.touchSprint = sprint;
  }

  public applyTouchLook(dx: number, dy: number): void {
    if (this.mode !== 'playing') return;
    const mobileSens = this.settings.mobileTouchSensitivity ?? 1.0;
    const adsScale = this.ads ? (this.currentWeaponId === 'sniper' ? 0.32 : 0.62) : 1.0;
    const sens = 0.0042 * mobileSens * adsScale;
    const inv = this.settings.invertMouse ? -1 : 1;
    this.playerYaw -= dx * sens;
    this.playerPitch = THREE.MathUtils.clamp(this.playerPitch - dy * sens * inv, -1.38, 1.38);
  }

  public setTouchFire(firing: boolean): void {
    this.audio.unlock();
    this.touchFiring = firing;
    if (firing && this.mode === 'playing' && !this.grenadeCharging && !this.healing) {
      this.tryFireWeapon();
    }
  }

  public setTouchAim(aiming: boolean): void {
    this.touchAiming = aiming;
  }

  public triggerTouchJump(): void {
    this.audio.unlock();
    this.touchJumpQueued = true;
  }

  public toggleTouchCrouch(): void {
    this.touchCrouchToggle = !this.touchCrouchToggle;
  }

  public triggerTouchReload(): void {
    this.audio.unlock();
    this.startReload();
  }

  public triggerTouchGrenade(): void {
    this.audio.unlock();
    if (this.grenades <= 0) {
      this.pushNotification('NO FRAG GRENADES LEFT', 'warn');
      return;
    }
    this.beginGrenadeCharge();
    this.grenadeCharge = 0.55;
    this.releaseGrenadeThrow();
  }

  public triggerTouchHeal(): void {
    this.audio.unlock();
    this.startHeal();
  }

  public triggerTouchInteract(): void {
    this.audio.unlock();
    this.tryInteractNearest();
  }

  public toggleNvg(): void {
    this.audio.unlock();
    if (this.nvgActive) {
      this.nvgActive = false;
      this.audio.playNvgToggle(false);
    } else if (this.nvgBattery > 5) {
      this.nvgActive = true;
      this.audio.playNvgToggle(true);
    } else {
      this.pushNotification('NVG BATTERY DEPLETED', 'warn');
    }
    this.emitHud();
  }

  public cycleWeapon(dir = 1): void {
    this.audio.unlock();
    const idx = WEAPON_ORDER.indexOf(this.currentWeaponId);
    const nextIdx = (idx + dir + WEAPON_ORDER.length) % WEAPON_ORDER.length;
    this.switchWeapon(WEAPON_ORDER[nextIdx]);
  }

  private attachEvents(): void {
    window.addEventListener('resize', this.boundResize);
    window.addEventListener('orientationchange', this.boundOrientationChange);
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('mousemove', this.boundMouseMove);
    window.addEventListener('mousedown', this.boundMouseDown);
    window.addEventListener('mouseup', this.boundMouseUp);
    window.addEventListener('wheel', this.boundWheel, { passive: true });
    window.addEventListener('blur', this.boundBlur);
    document.addEventListener('visibilitychange', this.boundVisibilityChange);
    document.addEventListener('pointerlockchange', this.boundPointerLockChange);
    this.renderer.domElement.addEventListener('contextmenu', this.boundContextMenu);
  }

  private onOrientationChange(): void {
    this.onResize();
    if (this.orientationTimer !== null) {
      window.clearTimeout(this.orientationTimer);
    }
    this.orientationTimer = window.setTimeout(() => {
      this.orientationTimer = null;
      if (!this.disposed) this.onResize();
    }, 180);
  }

  private onVisibilityChange(): void {
    if (document.hidden) {
      this.onWindowBlur();
      if (this.mode === 'playing' && !this.heliDirector?.isActive()) {
        this.callbacks.onPauseRequest();
      }
    } else {
      this.lastTime = performance.now();
      this.onResize();
    }
  }

  private onResize(): void {
    if (!this.renderer || !this.camera) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.menuScene?.setAspect(w / h);
    this.renderer.setSize(w, h);
  }

  private onPointerLockChange(): void {
    this.pointerLocked = document.pointerLockElement === this.renderer?.domElement;
    this.emitHud();
  }

  private onWindowBlur(): void {
    this.keys.clear();
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.dragLooking = false;
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchSprint = false;
    this.touchFiring = false;
  }

  private resetTrainingTracking(): void {
    this.trainingMoveDirs.clear();
    this.trainingLookAccum = 0;
    this.trainingSprinted = false;
    this.trainingJumped = false;
    this.trainingCrouched = false;
    this.trainingAimed = false;
    this.trainingFired = false;
    this.trainingReloaded = false;
    this.trainingGrenadeThrown = false;
    this.trainingHealed = false;
    this.trainingInteracted = false;
    this.trainingHealthDipped = false;
    this.trainingNotifiedDone = false;
  }

  private onKeyDown(e: KeyboardEvent): void {
    const bindings = this.settings.keyBindings;
    if (
      matchesBinding(bindings, 'jump', e.code) ||
      e.code === 'Space' ||
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown'
    ) {
      if (this.mode === 'playing') e.preventDefault();
    }
    if (e.code === 'Escape') {
      if (this.activeHack || this.activeAlarmPanel) {
        this.abortSpecOpsModal();
        return;
      }
      if (this.mode === 'playing') {
        this.callbacks.onPauseRequest();
      }
      return;
    }
    if (!this.keys.has(e.code)) {
      this.justPressed.add(e.code);
    }
    this.keys.add(e.code);

    if (this.mode !== 'playing') return;
    if (this.activeHack || this.activeAlarmPanel) return;
    if (this.heliDirector?.isActive()) {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        this.skipCinematic();
      }
      return;
    }
    this.audio.unlock();

    if (matchesBinding(bindings, 'reload', e.code)) this.startReload();
    if (matchesBinding(bindings, 'grenade', e.code) && !e.repeat) this.beginGrenadeCharge();
    if (matchesBinding(bindings, 'heal', e.code)) this.startHeal();
    if (matchesBinding(bindings, 'radar', e.code) || e.code === 'Tab') {
      e.preventDefault();
      this.triggerRadarScan();
    }
    if (matchesBinding(bindings, 'inspect', e.code)) this.startInspect();
    if (matchesBinding(bindings, 'nvg', e.code) && !e.repeat) {
      this.toggleNvg();
    }
    if (matchesBinding(bindings, 'radio', e.code) && !e.repeat) {
      this.pttTransmitting = true;
      this.audio.playRadioSquelch(true);
      this.emitHud();
    }
    if (e.code === 'KeyM' || e.code === 'Equal') this.cycleMinimapZoom(1);
    if (e.code === 'Minus') this.cycleMinimapZoom(-1);
    if (matchesBinding(bindings, 'interact', e.code) || matchesBinding(bindings, 'pickup', e.code)) {
      this.tryInteractNearest();
    }
    if (e.code === 'Digit1') {
      if (this.pttTransmitting) this.sendPlayerRadioCommand('sitrep');
      else this.switchWeapon('assault');
    }
    if (e.code === 'Digit2') {
      if (this.pttTransmitting) this.sendPlayerRadioCommand('intel');
      else this.switchWeapon('battle');
    }
    if (e.code === 'Digit3') {
      if (this.pttTransmitting) this.sendPlayerRadioCommand('extract');
      else this.switchWeapon('smg');
    }
    if (e.code === 'Digit4') this.switchWeapon('shotgun');
    if (e.code === 'Digit5') this.switchWeapon('sniper');
    if (e.code === 'Digit6') this.switchWeapon('pistol');
  }

  public cycleMinimapZoom(dir = 1): void {
    this.minimapZoomIdx =
      (this.minimapZoomIdx + dir + this.minimapZoomLevels.length) % this.minimapZoomLevels.length;
    this.audio.playUiClick(false);
    this.emitHud();
  }

  public triggerRadarScan(freeFromSwitch = false): void {
    if (this.mode !== 'playing') return;
    if (!freeFromSwitch && this.radarScanCooldown > 0) {
      this.pushNotification(`RADAR RECHARGING (${Math.ceil(this.radarScanCooldown)}s)`, 'warn');
      return;
    }
    this.radarScanLeft = this.radarScanDuration;
    if (!freeFromSwitch) {
      this.radarScanCooldown = this.radarScanCooldownMax;
    }
    this.audio.playRadarPing();
    this.pushNotification('TACTICAL RADAR SCAN ACTIVE', 'good');
    this.emitHud();
  }

  private startInspect(): void {
    if (this.reloading || this.grenadeCharging || this.healing || this.ads) return;
    this.inspecting = true;
    this.inspectTimer = 2.1;
    this.audio.playWeaponInspect();
  }

  private startHeal(): void {
    if (this.mode !== 'playing' || this.health <= 0) return;
    if (this.healing || this.healCooldown > 0) return;
    if (this.health >= this.maxHealth) {
      this.pushNotification('HEALTH ALREADY AT 100%', 'neutral');
      return;
    }
    const missing = this.maxHealth - this.health;
    let tier: 'small' | 'standard' | 'advanced' | null = null;
    if (missing <= 30 && this.medkitsSmall > 0) tier = 'small';
    else if (missing <= 60 && this.medkitsStandard > 0) tier = 'standard';
    else if (this.medkitsAdvanced > 0 && missing >= 45) tier = 'advanced';
    else if (this.medkitsSmall > 0) tier = 'small';
    else if (this.medkitsStandard > 0) tier = 'standard';
    else if (this.medkitsAdvanced > 0) tier = 'advanced';

    if (!tier) {
      this.pushNotification('NO MEDICAL KITS AVAILABLE', 'warn');
      return;
    }

    this.reloading = false;
    this.inspecting = false;
    this.grenadeCharging = false;
    this.trajDots.forEach((d) => (d.visible = false));
    this.healing = true;
    this.healTierUsed = tier;
    this.healAmount = tier === 'advanced' ? 100 : tier === 'standard' ? 50 : 25;
    this.healDuration = tier === 'advanced' ? 2.1 : tier === 'standard' ? 1.7 : 1.3;
    this.healTimer = this.healDuration;
    this.healLabel =
      tier === 'advanced' ? 'ADVANCED MEDKIT' : tier === 'standard' ? 'STANDARD MEDKIT' : 'SMALL MEDKIT';
    this.audio.playHealStart();
    this.emitHud();
  }

  private tryInteractNearest(): void {
    // 0. If currently traversing rope/zipline, E detaches safely
    if (this.activeTraversal) {
      this.detachTraversal();
      return;
    }

    // 0a. Check nearby hacking terminals
    for (const ht of this.hackTerminals) {
      if (ht.hacked) continue;
      if (this.playerPos.distanceTo(ht.pos) < 3.2) {
        this.activeHack = {
          terminalId: ht.def.id,
          label: ht.def.label,
          difficulty: ht.def.difficulty,
          rewardText: ht.def.rewardText,
          attemptsUsed: ht.attempts,
        };
        this.keys.clear();
        this.mouseDownLeft = false;
        this.mouseDownRight = false;
        this.exitLock();
        this.audio.playTerminalKey(1.0);
        this.emitHud();
        return;
      }
    }

    // 0b. Check nearby alarm control panels
    for (const ap of this.alarmPanels) {
      if (ap.state === 'DISABLED') continue;
      if (this.playerPos.distanceTo(ap.pos) < 3.2) {
        this.activeAlarmPanel = {
          panelId: ap.def.id,
          label: ap.def.label,
          state: ap.state,
        };
        this.keys.clear();
        this.mouseDownLeft = false;
        this.mouseDownRight = false;
        this.exitLock();
        this.audio.playSwitchToggle();
        this.emitHud();
        return;
      }
    }

    // 0c. Check nearby fixed climbing ropes / ladders / rappel anchors
    for (const rc of this.ropeClimbs) {
      const distBottom = this.playerPos.distanceTo(rc.bottom);
      const distTop = this.playerPos.distanceTo(rc.top);
      if (distBottom < 2.8) {
        this.activeTraversal = {
          kind: 'climb',
          label: rc.def.label,
          progress: 0.04,
          bottom: rc.bottom.clone(),
          top: rc.top.clone(),
          ropeLine: rc.rig.ropeLine,
          swayOffset: 0,
          soundTimer: 0,
        };
        this.playerVel.set(0, 0, 0);
        this.audio.playRopeSlide(true);
        this.emitHud();
        return;
      } else if (distTop < 3.0) {
        this.activeTraversal = {
          kind: 'rappel',
          label: rc.def.label,
          progress: 0.96,
          bottom: rc.bottom.clone(),
          top: rc.top.clone(),
          ropeLine: rc.rig.ropeLine,
          swayOffset: 0,
          soundTimer: 0,
        };
        this.playerVel.set(0, 0, 0);
        this.audio.playRopeSlide(false);
        this.emitHud();
        return;
      }
    }

    // 0d. Check nearby zipline launch posts
    for (const zl of this.ziplines) {
      if (this.playerPos.distanceTo(zl.start) < 3.2) {
        this.activeTraversal = {
          kind: 'zipline',
          label: zl.def.label,
          progress: 0.0,
          start: zl.start.clone(),
          end: zl.end.clone(),
          trolley: zl.rig.trolley,
          swayOffset: 0,
          soundTimer: 0,
        };
        this.playerVel.set(0, 0, 0);
        this.audio.playZiplineWhoosh(0.8);
        if (this.activeMission.id === 10) {
          this.mission10Recorder.record(
            'traversal',
            this.missionTimer,
            zl.start,
            this.playerPos,
            this.playerYaw,
            zl.def.label
          );
        }
        this.emitHud();
        return;
      }
    }

    // 1. Check nearby medkits or intel briefcases requiring explicit [E] collection
    for (const pk of this.pickups) {
      if (pk.collected) continue;
      if (
        pk.type === 'medkit_small' ||
        pk.type === 'medkit_standard' ||
        pk.type === 'medkit_advanced' ||
        pk.type === 'intel_collectible'
      ) {
        if (this.playerPos.distanceTo(pk.pos) < 3.1) {
          this.collectPickupExplicit(pk);
          return;
        }
      }
    }

    // 2. Check nearby interactive tactical switch panel
    for (const sw of this.switches) {
      if (sw.cooldown > 0) continue;
      if (this.playerPos.distanceTo(sw.pos) < 3.1) {
        sw.used = !sw.used;
        sw.cooldown = 16;
        sw.lever.rotation.x = sw.used ? -0.45 : 0.45;
        sw.ledMat.color.setHex(0x8dc46a);
        sw.ledMat.emissive.setHex(0x8dc46a);
        this.audio.playSwitchToggle();
        this.triggerRadarScan(true);
        if (this.isTraining) this.trainingInteracted = true;
        this.pushNotification('COMMS ARRAY OVERRIDDEN — HOSTILES PINGED', 'good');
        return;
      }
    }

    // 3. Otherwise toggle nearest hinged door
    this.tryToggleNearestDoor();
  }

  private clearSpecOps(): void {
    this.hackTerminals.forEach((h) => {
      this.entityGroup.remove(h.rig.group);
      h.rig.dispose();
    });
    this.alarmPanels.forEach((a) => {
      this.entityGroup.remove(a.rig.group);
      a.rig.dispose();
    });
    this.ropeClimbs.forEach((r) => {
      this.entityGroup.remove(r.rig.group);
      r.rig.dispose();
    });
    this.ziplines.forEach((z) => {
      this.entityGroup.remove(z.rig.group);
      z.rig.dispose();
    });
    this.hackTerminals = [];
    this.alarmPanels = [];
    this.ropeClimbs = [];
    this.ziplines = [];
    this.activeHack = null;
    this.activeAlarmPanel = null;
    this.activeTraversal = null;
    this.facilityAlarmState = 'NONE';
    this.alarmSirenTimer = 0;
  }

  private spawnMissionSpecOps(mission: MissionDef): void {
    const so = getMissionSpecOps(mission.id);
    if (!this.env) return;

    // Hacking terminals
    so.terminals.forEach((tDef) => {
      const gy = this.env!.groundHeightAt(tDef.pos[0], tDef.pos[2]) + tDef.pos[1];
      const rig = createHackTerminalModel();
      rig.group.position.set(tDef.pos[0], gy, tDef.pos[2]);
      rig.group.rotation.y = tDef.rotY ?? 0;
      this.entityGroup.add(rig.group);
      this.hackTerminals.push({
        def: tDef,
        rig,
        pos: new THREE.Vector3(tDef.pos[0], gy, tDef.pos[2]),
        hacked: false,
        attempts: 0,
      });
    });

    // Facility alarm control panels + rotating warning beacons
    so.alarms.forEach((aDef) => {
      const gy = this.env!.groundHeightAt(aDef.pos[0], aDef.pos[2]) + aDef.pos[1];
      const rig = createAlarmPanelModel(aDef.pos, aDef.beaconPositions ?? []);
      rig.group.position.set(aDef.pos[0], gy, aDef.pos[2]);
      rig.group.rotation.y = aDef.rotY ?? 0;
      this.entityGroup.add(rig.group);
      this.alarmPanels.push({
        def: aDef,
        rig,
        pos: new THREE.Vector3(aDef.pos[0], gy, aDef.pos[2]),
        state: 'INVESTIGATING',
      });
      if (this.facilityAlarmState === 'NONE') {
        this.facilityAlarmState = 'INVESTIGATING';
      }
    });

    // Fixed climbing ropes, ladders, and rappel anchors
    so.ropes.forEach((rDef) => {
      const bGy = this.env!.groundHeightAt(rDef.bottomPos[0], rDef.bottomPos[2]);
      const height = Math.max(3.6, rDef.topPos[1] - rDef.bottomPos[1]);
      const rig = createClimbingRopeModel(height, rDef.kind);
      rig.group.position.set(rDef.bottomPos[0], bGy, rDef.bottomPos[2]);
      rig.group.rotation.y = rDef.rotY ?? 0;
      this.entityGroup.add(rig.group);
      this.ropeClimbs.push({
        def: rDef,
        rig,
        bottom: new THREE.Vector3(rDef.bottomPos[0], bGy, rDef.bottomPos[2]),
        top: new THREE.Vector3(rDef.bottomPos[0], bGy + height + 0.14, rDef.bottomPos[2]),
      });
    });

    // Tactical zipline cables
    so.ziplines.forEach((zDef) => {
      const sGy = this.env!.groundHeightAt(zDef.startPos[0], zDef.startPos[2]);
      const eGy = this.env!.groundHeightAt(zDef.endPos[0], zDef.endPos[2]);
      const start = new THREE.Vector3(zDef.startPos[0], sGy + zDef.startPos[1], zDef.startPos[2]);
      const end = new THREE.Vector3(zDef.endPos[0], eGy + zDef.endPos[1], zDef.endPos[2]);
      const rig = createZiplineModel(start, end);
      this.entityGroup.add(rig.group);
      this.ziplines.push({ def: zDef, rig, start, end });
    });
  }

  public abortSpecOpsModal(): void {
    this.activeHack = null;
    this.activeAlarmPanel = null;
    if (this.mode === 'playing') {
      this.requestLock();
    }
    this.emitHud();
  }

  public completeHackResult(success: boolean): void {
    const sess = this.activeHack;
    if (!sess) return;
    const entry = this.hackTerminals.find((h) => h.def.id === sess.terminalId);
    if (!entry) {
      this.abortSpecOpsModal();
      return;
    }
    this.audio.playHackResult(success);

    if (success) {
      entry.hacked = true;
      entry.rig.screenMat.emissive.setHex(0x6ee08d);
      entry.rig.ledMat.color.setHex(0x6ee08d);
      entry.rig.ledMat.emissive.setHex(0x6ee08d);
      (entry.rig.beaconRing.material as THREE.MeshBasicMaterial).color.setHex(0x6ee08d);
      this.score += 300;

      if (entry.def.reward === 'radar_reveal' || entry.def.reward === 'disable_cameras') {
        this.triggerRadarScan(true);
      }
      if (entry.def.reward === 'unlock_intel') {
        this.intelCollected++;
        this.score += 200;
      }
      if (entry.def.reward === 'security_override') {
        // Weakens enemy coordination & disables active facility alarm alert
        this.facilityAlarmState = 'DISABLED';
        this.alarmPanels.forEach((ap) => {
          ap.state = 'DISABLED';
          ap.rig.strobeMat.emissiveIntensity = 0;
          ap.rig.beacons.forEach((b) => (b.visible = false));
        });
      }

      this.pushNotification('TERMINAL HACKED — +300 PTS', 'good');
      this.sendRadio('COMMAND', 'COMMAND', `Access granted. ${entry.def.rewardText}`, 4.8);
      if (this.activeMission.id === 10) {
        this.mission10Recorder.record(
          'hack',
          this.missionTimer,
          entry.pos,
          this.playerPos,
          this.playerYaw,
          entry.def.label,
          entry.def.rewardText
        );
      }
      this.activeHack = null;
      if (this.mode === 'playing') this.requestLock();
      this.emitHud();
    } else {
      entry.attempts++;
      this.facilityAlarmState = 'ACTIVE';
      this.alarmPanels.forEach((ap) => {
        if (ap.state !== 'DISABLED') ap.state = 'ACTIVE';
      });
      this.notifyEnemiesOfSound(entry.pos, 48, 0.95);
      this.pushNotification('HACK FAILED — SECURITY ALERT RAISED', 'danger');
    }
  }

  public completeAlarmShutdown(): void {
    const sess = this.activeAlarmPanel;
    if (!sess) return;
    const ap = this.alarmPanels.find((a) => a.def.id === sess.panelId);
    if (ap) {
      ap.state = 'DISABLED';
      ap.rig.lever.rotation.x = 0.6;
      ap.rig.strobeMat.emissiveIntensity = 0;
      ap.rig.strobeMat.color.setHex(0x4f5a54);
      ap.rig.beacons.forEach((b) => (b.visible = false));
    }
    const anyLeft = this.alarmPanels.some((a) => a.state !== 'DISABLED');
    this.facilityAlarmState = anyLeft ? 'INVESTIGATING' : 'DISABLED';
    this.audio.playAlarmDisable();
    this.score += 250;

    // Calm searching enemies slightly once sirens are silenced
    for (const en of this.enemies) {
      if (en.alive && en.state === 'ALERT' && !en.lastHasLos) {
        en.state = 'SEARCH';
        en.stateTimer = Math.min(en.stateTimer, 4.0);
      }
    }

    this.pushNotification('SECURITY ALARM DISABLED — +250 PTS', 'good');
    this.sendRadio('COMMAND', 'COMMAND', 'Security sirens disabled. Facility alerts cleared, Viper One.', 4.6);
    if (this.activeMission.id === 10) {
      this.mission10Recorder.record(
        'alarm_disable',
        this.missionTimer,
        ap ? ap.pos : this.playerPos,
        this.playerPos,
        this.playerYaw,
        ap ? ap.def.label : 'Alarm Control Panel'
      );
    }
    this.activeAlarmPanel = null;
    if (this.mode === 'playing') this.requestLock();
    this.emitHud();
  }

  private detachTraversal(): void {
    if (!this.activeTraversal) return;
    if (this.activeTraversal.ropeLine) {
      this.activeTraversal.ropeLine.rotation.z = 0;
    }
    this.activeTraversal = null;
    this.playerVel.set(0, 0, 0);
    this.emitHud();
  }

  private updateTraversal(dt: number): boolean {
    const tr = this.activeTraversal;
    if (!tr) return false;
    const bindings = this.settings.keyBindings;
    const up = this.keys.has(bindings.forward) || this.keys.has('ArrowUp');
    const down = this.keys.has(bindings.backward) || this.keys.has('ArrowDown');
    const left = this.keys.has(bindings.left) || this.keys.has('ArrowLeft');
    const right = this.keys.has(bindings.right) || this.keys.has('ArrowRight');

    if (this.justPressed.has('Space')) {
      this.detachTraversal();
      return true;
    }

    if ((tr.kind === 'climb' || tr.kind === 'rappel') && tr.bottom && tr.top) {
      const climbSpeed = tr.kind === 'rappel' ? 0.42 : 0.34;
      if (up) tr.progress += dt * climbSpeed;
      if (down) tr.progress -= dt * climbSpeed * 1.15;
      tr.progress = Math.max(0, Math.min(1, tr.progress));
      tr.swayOffset = THREE.MathUtils.damp(tr.swayOffset, ((right ? 1 : 0) - (left ? 1 : 0)) * 0.25, 6, dt);

      if (tr.ropeLine) {
        tr.ropeLine.rotation.z = Math.sin(this.elapsed * 2.6) * 0.045 + tr.swayOffset * 0.2;
      }

      if (up || down) {
        tr.soundTimer -= dt;
        if (tr.soundTimer <= 0) {
          tr.soundTimer = 0.28;
          this.audio.playRopeSlide(up);
        }
      }

      this.playerPos.lerpVectors(tr.bottom, tr.top, tr.progress);
      this.playerPos.x += tr.swayOffset;

      const eyeH = 1.65;
      const climbBob = up || down ? Math.sin(this.elapsed * 11) * 0.05 : 0;
      const targetCamY = this.playerPos.y + eyeH + climbBob;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.playerPos.x, 18, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetCamY, 18, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.playerPos.z, 18, dt);
      this.cameraRoll = THREE.MathUtils.damp(this.cameraRoll, tr.swayOffset * 0.09, 10, dt);
      this._euler.set(THREE.MathUtils.clamp(this.playerPitch, -1.4, 1.4), this.playerYaw, this.cameraRoll, 'YXZ');
      this.camera.quaternion.setFromEuler(this._euler);

      if (up && tr.progress >= 1) {
        const safeY = this.env ? this.env.surfaceHeightAt(tr.top.x, tr.top.z, tr.top.y + 0.5) : tr.top.y;
        this.playerPos.set(tr.top.x, Math.max(tr.top.y, safeY), tr.top.z);
        this.grounded = true;
        this.detachTraversal();
      } else if (down && tr.progress <= 0) {
        const safeY = this.env ? this.env.groundHeightAt(tr.bottom.x, tr.bottom.z) : tr.bottom.y;
        this.playerPos.set(tr.bottom.x, safeY, tr.bottom.z);
        this.grounded = true;
        this.detachTraversal();
      }
      return true;
    }

    if (tr.kind === 'zipline' && tr.start && tr.end) {
      const speedMult = up ? 1.35 : down ? 0.48 : 0.92;
      tr.progress = Math.min(1, tr.progress + dt * 0.36 * speedMult);
      this.playerPos.lerpVectors(tr.start, tr.end, tr.progress);
      if (tr.trolley) tr.trolley.position.copy(this.playerPos);

      tr.soundTimer -= dt;
      if (tr.soundTimer <= 0) {
        tr.soundTimer = 0.16;
        this.audio.playZiplineWhoosh(speedMult);
      }

      const eyeH = 0.95;
      const windTilt = Math.sin(this.elapsed * 7) * 0.025;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.playerPos.x, 18, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.playerPos.y - 0.55 + eyeH * 0.4, 18, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.playerPos.z, 18, dt);
      this.cameraRoll = THREE.MathUtils.damp(this.cameraRoll, windTilt, 10, dt);
      this._euler.set(THREE.MathUtils.clamp(this.playerPitch, -1.35, 1.35), this.playerYaw, this.cameraRoll, 'YXZ');
      this.camera.quaternion.setFromEuler(this._euler);
      const targetZipFov = 72 + speedMult * 6.5;
      this.currentFov = THREE.MathUtils.damp(this.currentFov, targetZipFov, 7, dt);
      if (Math.abs(this.camera.fov - this.currentFov) > 0.05) {
        this.camera.fov = this.currentFov;
        this.camera.updateProjectionMatrix();
      }

      if (tr.progress >= 1) {
        const gY = this.env ? this.env.groundHeightAt(tr.end.x, tr.end.z) : tr.end.y;
        this.playerPos.set(tr.end.x, gY, tr.end.z);
        this.grounded = true;
        this.audio.playFallThud(0.45);
        this.detachTraversal();
      }
      return true;
    }
    return false;
  }

  private collectPickupExplicit(pk: PickupEntity): void {
    if (pk.collected) return;
    if (pk.type === 'medkit_small') {
      if (this.medkitsSmall >= 4) {
        this.pushNotification('SMALL MEDKIT POUCH FULL (4/4)', 'warn');
        return;
      }
      this.medkitsSmall++;
      this.pushNotification('+1 SMALL MEDKIT (+25 HP)', 'good');
      this.audio.playPickup();
    } else if (pk.type === 'medkit_standard') {
      if (this.medkitsStandard >= 3) {
        this.pushNotification('STANDARD MEDKIT POUCH FULL (3/3)', 'warn');
        return;
      }
      this.medkitsStandard++;
      this.pushNotification('+1 STANDARD MEDKIT (+50 HP)', 'good');
      this.audio.playPickup();
    } else if (pk.type === 'medkit_advanced') {
      if (this.medkitsAdvanced >= 2) {
        this.pushNotification('ADVANCED MEDKIT POUCH FULL (2/2)', 'warn');
        return;
      }
      this.medkitsAdvanced++;
      this.pushNotification('+1 ADVANCED MEDKIT (+100 HP)', 'good');
      this.audio.playPickup();
    } else if (pk.type === 'intel_collectible') {
      this.intelCollected++;
      this.score += 250;
      this.pushNotification(`MISSION INTEL RECOVERED (${this.intelCollected}/${this.intelTotal})`, 'good');
      this.audio.playIntelPickup();
    }
    pk.collected = true;
    pk.mesh.visible = false;
    if (this.isTraining) this.trainingInteracted = true;
    this.emitHud();
  }

  private tryToggleNearestDoor(): void {
    if (!this.env || this.env.doors.length === 0) return;
    // Do not interrupt interactive mission objectives
    const nearObjective = this.objectives.some(
      (o) =>
        !o.completed &&
        (o.def.type === 'intel' ||
          o.def.type === 'disable' ||
          o.def.type === 'activate' ||
          o.def.type === 'rescue') &&
        this.playerPos.distanceTo(o.pos) <= (o.def.radius ?? 3.8) + 1.2
    );
    if (nearObjective) return;

    let bestDoor = null;
    let bestDist = 3.2;
    for (const d of this.env.doors) {
      const dist = this.playerPos.distanceTo(d.worldPos);
      if (dist < bestDist) {
        bestDist = dist;
        bestDoor = d;
      }
    }
    if (!bestDoor) return;

    bestDoor.open = !bestDoor.open;
    bestDoor.targetAngle = bestDoor.open ? Math.PI * 0.56 : 0;
    if (this.isTraining) this.trainingInteracted = true;
    if (bestDoor.open) {
      bestDoor.collider.min.set(0, -100, 0);
      bestDoor.collider.max.set(0, -99, 0);
      bestDoor.collider.center.set(0, -99.5, 0);
      this.audio.playReload('done');
      this.pushNotification('DOOR OPENED', 'neutral');
    } else {
      bestDoor.collider.min.copy(bestDoor.origMin);
      bestDoor.collider.max.copy(bestDoor.origMax);
      bestDoor.collider.center.copy(bestDoor.origMin).add(bestDoor.origMax).multiplyScalar(0.5);
      this.audio.playReload('start');
      this.pushNotification('DOOR CLOSED', 'neutral');
    }
  }

  private onKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
    if (
      matchesBinding(this.settings.keyBindings, 'grenade', e.code) &&
      this.grenadeCharging &&
      this.mode === 'playing'
    ) {
      this.releaseGrenadeThrow();
    }
    if (matchesBinding(this.settings.keyBindings, 'radio', e.code) && this.pttTransmitting) {
      this.pttTransmitting = false;
      this.audio.playRadioSquelch(false);
      this.emitHud();
    }
  }

  private onMouseDown(e: MouseEvent): void {
    if (this.mode !== 'playing') return;
    if ((e.target as HTMLElement)?.closest('button')) return;
    this.audio.unlock();

    if (!this.pointerLocked && e.button === 0) {
      this.requestLock();
      this.dragLooking = true;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
    }
    if (e.button === 0) {
      this.mouseDownLeft = true;
      this.tryFireWeapon();
    } else if (e.button === 2) {
      this.mouseDownRight = true;
    }
  }

  private onMouseUp(e: MouseEvent): void {
    if (e.button === 0) {
      this.mouseDownLeft = false;
      this.dragLooking = false;
    } else if (e.button === 2) {
      this.mouseDownRight = false;
    }
  }

  private onMouseMove(e: MouseEvent): void {
    if (this.mode === 'menu') {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      this.menuScene?.setPointerParallax((e.clientX / w) * 2 - 1, (e.clientY / h) * 2 - 1);
      return;
    }
    if (this.mode !== 'playing' || !this.settings.mouseAimEnabled) return;
    const sens = 0.0021 * this.settings.mouseSensitivity * (this.ads ? (this.currentWeaponId === 'sniper' ? 0.32 : 0.62) : 1.0);
    const inv = this.settings.invertMouse ? -1 : 1;

    if (this.pointerLocked) {
      this.playerYaw -= e.movementX * sens;
      this.playerPitch = THREE.MathUtils.clamp(
        this.playerPitch - e.movementY * sens * inv,
        -1.38,
        1.38
      );
      if (this.isTraining) {
        this.trainingLookAccum += Math.abs(e.movementX) + Math.abs(e.movementY);
      }
    } else if (this.dragLooking) {
      const dx = e.clientX - this.lastDragX;
      const dy = e.clientY - this.lastDragY;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.playerYaw -= dx * sens * 1.4;
      this.playerPitch = THREE.MathUtils.clamp(
        this.playerPitch - dy * sens * 1.4 * inv,
        -1.38,
        1.38
      );
      if (this.isTraining) {
        this.trainingLookAccum += Math.abs(dx) + Math.abs(dy);
      }
    }
  }

  private onWheel(e: WheelEvent): void {
    if (this.mode !== 'playing' || !this.settings.mouseWheelSwitch) return;
    const idx = WEAPON_ORDER.indexOf(this.currentWeaponId);
    const dir = e.deltaY > 0 ? 1 : -1;
    const nextIdx = (idx + dir + WEAPON_ORDER.length) % WEAPON_ORDER.length;
    this.switchWeapon(WEAPON_ORDER[nextIdx]);
  }

  private switchWeapon(id: WeaponId): void {
    if (id === this.currentWeaponId) return;
    this.currentWeaponId = id;
    this.reloading = false;
    this.reloadTimer = 0;
    this.inspecting = false;
    this.grenadeCharging = false;
    this.trajDots.forEach((d) => (d.visible = false));
    this.weaponSwitchDip = 0.22;
    WEAPON_ORDER.forEach((wid) => {
      const vm = this.viewModels.get(wid);
      if (vm) vm.group.visible = wid === id;
    });
    if (this.grenadeVM) this.grenadeVM.group.visible = false;
    this.audio.playReload('start');
    this.emitHud();
  }

  private startReload(): void {
    const def = WEAPONS[this.currentWeaponId];
    const ammo = this.weaponAmmo[this.currentWeaponId];
    if (this.reloading || this.grenadeCharging || this.healing || ammo.mag >= def.magSize || ammo.reserve <= 0) return;
    this.inspecting = false;
    this.reloading = true;
    this.reloadTimer = def.reloadTime;
    if (this.isTraining) this.trainingReloaded = true;
    this.audio.playReload('start');
    this.pushNotification('RELOADING', 'neutral');
  }

  private beginGrenadeCharge(): void {
    if (this.grenades <= 0) {
      this.pushNotification('NO FRAG GRENADES LEFT', 'warn');
      return;
    }
    if (this.grenadeCharging || this.grenadeThrowAnim > 0.1 || this.healing) return;
    this.reloading = false;
    this.inspecting = false;
    this.ads = false;
    this.grenadeCharging = true;
    this.grenadeCharge = 0;
    this.audio.playGrenadePin();
    this.emitHud();
  }

  private releaseGrenadeThrow(): void {
    if (!this.grenadeCharging || this.grenades <= 0) {
      this.grenadeCharging = false;
      this.trajDots.forEach((d) => (d.visible = false));
      return;
    }
    const power = 11.5 + this.grenadeCharge * 16.5;
    this.grenadeCharging = false;
    this.grenadeCharge = 0;
    this.grenadeThrowAnim = 1.0;
    this.trajDots.forEach((d) => (d.visible = false));

    this.grenades--;
    const mesh = createGrenadeModel();
    this.camera.getWorldDirection(this._tmpA);
    const right = new THREE.Vector3().crossVectors(this._tmpA, THREE.Object3D.DEFAULT_UP).normalize();
    const start = this.camera.position
      .clone()
      .addScaledVector(this._tmpA, 0.72)
      .addScaledVector(right, 0.22)
      .add(new THREE.Vector3(0, -0.1, 0));
    mesh.position.copy(start);
    this.entityGroup.add(mesh);

    const launchVel = this._tmpA
      .clone()
      .multiplyScalar(power)
      .add(new THREE.Vector3(0, 3.8 + power * 0.14, 0));

    this.activeGrenades.push({
      mesh,
      pos: start,
      vel: launchVel,
      angVel: new THREE.Vector3(8 + Math.random() * 5, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6),
      fuse: 2.65,
      maxFuse: 2.65,
      exploded: false,
      bounceCount: 0,
      smokeTimer: 0,
    });
    this.audio.playGrenadeThrow();
    this.weaponSwitchDip = 0.2;
    this.grenadeThrownCount++;
    if (this.activeMission.id === 10) {
      this.mission10Recorder.record(
        'grenade',
        this.missionTimer,
        start,
        this.playerPos,
        this.playerYaw,
        'Frag Grenade Deployed'
      );
    }
    if (this.isTraining) this.trainingGrenadeThrown = true;
    this.emitHud();
  }

  private tryFireWeapon(): void {
    if (this.reloading || this.grenadeCharging || this.healing || this.fireCooldown > 0) return;
    this.inspecting = false;
    const def = WEAPONS[this.currentWeaponId];
    const ammo = this.weaponAmmo[this.currentWeaponId];
    if (ammo.mag <= 0) {
      this.startReload();
      return;
    }

    ammo.mag--;
    this.shotsFired++;
    if (this.isTraining) this.trainingFired = true;
    this.fireCooldown = 1 / def.fireRate;
    this.muzzleFlashTimer = 0.055;
    this.weaponRecoilZ = def.id === 'shotgun' || def.id === 'sniper' ? 0.14 : 0.065;
    this.weaponRecoilPitch = def.id === 'shotgun' || def.id === 'sniper' ? 0.18 : 0.07;
    this.camRecoilPitch += def.recoilPitch * (this.ads ? 0.62 : 1);
    this.camRecoilYaw += (Math.random() - 0.5) * def.recoilYaw * (this.ads ? 0.55 : 1);
    this.shakeIntensity = Math.min(0.14, this.shakeIntensity + (def.id === 'shotgun' || def.id === 'sniper' ? 0.065 : 0.02));

    const suppressed = !this.isTraining && this.loadout.suppressor;
    const opticCfg = OPTIC_CONFIGS[this.loadout.optic];
    const effectiveDamage = def.damage * (suppressed ? 0.92 : 1.0);

    this.audio.playGunshot(def.id, undefined, 1, suppressed);

    // Alert enemies within their independent weather-adjusted hearing range & startle wildlife
    this.wildlife?.alertSound(this.playerPos, suppressed ? 24 : 56, false);
    this.notifyEnemiesOfSound(
      this.playerPos,
      TACTICAL_AI_CONFIG.baseHearingRange * (suppressed ? 0.42 : 1.0),
      suppressed ? 0.45 : 1.0
    );

    const spread =
      (this.ads ? def.spreadAds : def.spreadHip * (this.sprinting ? 1.5 : 1)) * opticCfg.spreadMult;
    const vm = this.viewModels.get(this.currentWeaponId);
    const muzzleWorld = new THREE.Vector3();
    if (vm) vm.muzzleTip.getWorldPosition(muzzleWorld);
    else muzzleWorld.copy(this.camera.position);

    let hitAnyEnemy = false;
    let killedAny = false;
    let headshotAny = false;

    for (let p = 0; p < def.pellets; p++) {
      this._rayOrigin.copy(this.camera.position);
      this.camera.getWorldDirection(this._rayDir);
      this._rayDir.x += (Math.random() - 0.5) * spread * 2;
      this._rayDir.y += (Math.random() - 0.5) * spread * 2;
      this._rayDir.z += (Math.random() - 0.5) * spread * 2;
      this._rayDir.normalize();

      const worldHit = this.physics.raycastWorld(this._rayOrigin, this._rayDir, def.range);
      let maxDist = worldHit ? worldHit.distance : def.range;

      // Test Firing Range steel pop-up targets
      let hitTarget: RangeTargetEntity | null = null;
      let hitTargetHead = false;
      let hitTargetDist = maxDist;
      if (this.isFiringRange) {
        for (const rt of this.rangeTargets) {
          if (rt.knockedDown) continue;
          const headCenter = this._tmpB.set(rt.pos.x, rt.pos.y + 1.88, rt.pos.z);
          const hd = this.raySphereDist(this._rayOrigin, this._rayDir, headCenter, 0.28);
          if (hd !== null && hd < hitTargetDist) {
            hitTargetDist = hd;
            hitTarget = rt;
            hitTargetHead = true;
            continue;
          }
          const torsoCenter = this._tmpC.set(rt.pos.x, rt.pos.y + 1.14, rt.pos.z);
          const bd = this.raySphereDist(this._rayOrigin, this._rayDir, torsoCenter, 0.54);
          if (bd !== null && bd < hitTargetDist) {
            hitTargetDist = bd;
            hitTarget = rt;
            hitTargetHead = false;
          }
        }
      }

      // Test destructible objectives
      let hitObj: ObjectiveEntity | null = null;
      let hitObjDist = hitTarget ? hitTargetDist : maxDist;
      for (const obj of this.objectives) {
        if (obj.completed || obj.def.type !== 'destroy') continue;
        this._tmpB.set(obj.pos.x, obj.pos.y + 1.2, obj.pos.z);
        const d = this.raySphereDist(this._rayOrigin, this._rayDir, this._tmpB, 1.85);
        if (d !== null && d < hitObjDist) {
          hitObjDist = d;
          hitObj = obj;
        }
      }

      // Test enemies (headshot sphere + torso cylinder approximation)
      let hitEnemy: EnemyEntity | null = null;
      let hitHead = false;
      let hitEnemyDist = hitObj ? hitObjDist : hitTarget ? hitTargetDist : maxDist;
      for (const en of this.enemies) {
        if (!en.alive) continue;
        const headCenter = this._tmpB.set(en.pos.x, en.pos.y + en.rig.headY, en.pos.z);
        const hd = this.raySphereDist(this._rayOrigin, this._rayDir, headCenter, en.rig.headRadius * 1.25);
        if (hd !== null && hd < hitEnemyDist) {
          hitEnemyDist = hd;
          hitEnemy = en;
          hitHead = true;
          continue;
        }
        const torsoCenter = this._tmpC.set(en.pos.x, en.pos.y + en.rig.height * 0.52, en.pos.z);
        const bd = this.raySphereDist(this._rayOrigin, this._rayDir, torsoCenter, en.archetype === 'boss' ? 0.85 : 0.62);
        if (bd !== null && bd < hitEnemyDist) {
          hitEnemyDist = bd;
          hitEnemy = en;
          hitHead = false;
        }
      }

      const endPoint = this._rayOrigin
        .clone()
        .addScaledVector(
          this._rayDir,
          hitEnemy ? hitEnemyDist : hitObj ? hitObjDist : hitTarget ? hitTargetDist : maxDist
        );
      this.spawnTracer(muzzleWorld, endPoint, def.tracers);

      if (hitEnemy) {
        hitAnyEnemy = true;
        if (hitHead) headshotAny = true;
        const dmg = effectiveDamage * (hitHead ? def.headshotMult : 1);
        const killed = this.damageEnemy(hitEnemy, dmg, hitHead, endPoint);
        if (killed) killedAny = true;
        this.spawnParticles(endPoint, hitHead ? 0xffd26b : 0xc9382e, 5, 6);
      } else if (hitObj) {
        hitAnyEnemy = true;
        hitObj.hp -= effectiveDamage;
        this.spawnParticles(endPoint, 0xffaa44, 6, 7);
        this.audio.playImpact(endPoint, true);
        if (hitObj.hp <= 0) {
          this.triggerExplosion(hitObj.pos.clone().add(new THREE.Vector3(0, 1, 0)), 9, 95);
          this.completeObjective(hitObj);
          killedAny = true;
        }
      } else if (hitTarget) {
        hitAnyEnemy = true;
        if (hitTargetHead) headshotAny = true;
        const dmg = Math.round(effectiveDamage * (hitTargetHead ? def.headshotMult : 1));
        hitTarget.knockedDown = true;
        hitTarget.resetTimer = 2.5;
        hitTarget.hitFlash = 1.0;
        this.audio.playTargetDing(hitTargetHead);
        this.spawnParticles(endPoint, hitTargetHead ? 0xffd26b : 0xa5e8ff, 5, 6);
        this.pushNotification(
          `${hitTargetHead ? 'HEADSHOT' : 'TARGET HIT'} ${Math.round(hitTargetDist)}m · -${dmg}`,
          hitTargetHead ? 'good' : 'neutral'
        );
      } else if (worldHit) {
        this.audio.playImpact(worldHit.point, worldHit.materialKind === 'metal');
        this.spawnParticles(
          worldHit.point,
          worldHit.materialKind === 'metal' ? 0xffd480 : worldHit.materialKind === 'wood' ? 0x8f6b41 : 0xa6a9a2,
          4,
          5.5
        );
        if (worldHit.body) {
          this.physics.applyImpulse(worldHit.body, this._rayDir.clone().multiplyScalar(18));
          this.damageDynamicBody(worldHit.body, effectiveDamage);
        }
      }
    }

    if (hitAnyEnemy) {
      this.shotsHit++;
      this.hitMarker = 1.0;
      this.hitMarkerKill = killedAny;
      this.hitMarkerHeadshot = headshotAny;
      this.audio.playHitMarker(killedAny, headshotAny);
    }

    if (ammo.mag === 0 && ammo.reserve > 0) {
      this.startReload();
    }
  }

  private raySphereDist(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    center: THREE.Vector3,
    radius: number
  ): number | null {
    const ocx = origin.x - center.x;
    const ocy = origin.y - center.y;
    const ocz = origin.z - center.z;
    const b = ocx * dir.x + ocy * dir.y + ocz * dir.z;
    const c = ocx * ocx + ocy * ocy + ocz * ocz - radius * radius;
    const disc = b * b - c;
    if (disc < 0) return null;
    const t = -b - Math.sqrt(disc);
    return t > 0.05 ? t : null;
  }

  private damageDynamicBody(body: DynamicBody, dmg: number): void {
    if (body.exploded) return;
    if (!body.isBarrel && !body.breakable) return;
    body.hp -= dmg;
    if (body.hp <= 0) {
      body.exploded = true;
      body.mesh.visible = false;
      if (body.isBarrel) {
        this.triggerExplosion(body.pos.clone().add(new THREE.Vector3(0, 0.7, 0)), 10.5, 130);
      } else {
        this.spawnParticles(body.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 0x8a643d, 14, 9);
        this.audio.playImpact(body.pos, false);
      }
    }
  }

  private triggerExplosion(center: THREE.Vector3, radius: number, maxDmg: number): void {
    this.audio.playExplosion(center);
    this.wildlife?.alertSound(center, 72, true);
    this.notifyEnemiesOfSound(
      center,
      TACTICAL_AI_CONFIG.baseHearingRange * TACTICAL_AI_CONFIG.explosionHearingMult,
      1.25
    );
    if (this.director && this.activeMission.spawnEntries?.length && this.mode === 'playing') {
      this.camera.getWorldDirection(this._forward);
      if (!this.director.alarmActive) {
        this.director.triggerAlarm(
          'EXPLOSION DETECTED',
          this.playerPos,
          this._forward,
          this.physics,
          (arch, pos, target) => this.spawnDirectedEnemy(arch, pos, target),
          (text, tone) => this.pushNotification(text, tone)
        );
      }
    }
    this.spawnParticles(center, 0xff8b2e, 22, 13);
    this.spawnParticles(center, 0xffd56e, 10, 8);
    this.spawnParticles(center, 0x3b3d3e, 14, 6);
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.045);

    const distToPlayer = this.playerPos.distanceTo(center);
    if (distToPlayer < radius * 2.2) {
      this.shakeIntensity = Math.min(0.28, this.shakeIntensity + (1 - distToPlayer / (radius * 2.2)) * 0.22);
    }
    if (distToPlayer < radius) {
      const f = 1 - distToPlayer / radius;
      this.applyPlayerDamage(maxDmg * 0.45 * f, center);
    }

    // Damage enemies + chain barrel blasts
    for (const en of this.enemies) {
      if (!en.alive) continue;
      const d = en.pos.distanceTo(center);
      if (d < radius) {
        this.damageEnemy(en, maxDmg * (1 - d / radius * 0.75), false, en.pos);
      }
    }

    // Impulse on dynamic crates & barrels
    for (const b of this.physics.dynamics) {
      if (b.exploded) continue;
      const d = b.pos.distanceTo(center);
      if (d < radius * 1.4 && d > 0.2) {
        const push = b.pos.clone().sub(center).normalize();
        push.y = Math.max(0.45, push.y);
        const strength = (1 - d / (radius * 1.4)) * 95;
        this.physics.applyImpulse(b, push.multiplyScalar(strength));
        if (b.isBarrel && d < radius * 0.85) {
          this.damageDynamicBody(b, 60);
        }
      }
    }

    // Check destructible objectives in blast radius
    for (const obj of this.objectives) {
      if (obj.completed || obj.def.type !== 'destroy') continue;
      const d = obj.pos.distanceTo(center);
      if (d < radius) {
        obj.hp -= maxDmg * (1 - d / radius * 0.65);
        if (obj.hp <= 0) {
          this.completeObjective(obj);
        }
      }
    }
  }

  private damageEnemy(en: EnemyEntity, dmg: number, headshot: boolean, hitPt: THREE.Vector3): boolean {
    if (!en.alive) return false;
    en.hp -= dmg;
    en.hitFlashTimer = 0.12;
    en.suspicion = 1;
    en.targetIdentified = true;
    en.timeSinceSeen = 0;
    en.aimDelay = Math.min(en.aimDelay, 0.25);
    en.state = 'COMBAT';
    en.lastKnownPlayer = this.playerPos.clone();
    if (en.radioCooldown <= 0) {
      this.broadcastRadioAlert(en, this.playerPos);
    }

    if (en.hp <= 0) {
      en.alive = false;
      en.deathTimer = 0;
      this.kills++;
      if (headshot) this.headshots++;
      this.score += en.archetype === 'boss' ? 1500 : headshot ? 200 : 120;
      this.hitstopTimer = Math.max(this.hitstopTimer, en.archetype === 'boss' ? 0.08 : 0.035);
      this.pushNotification(
        en.archetype === 'boss' ? 'COMMANDER VEX ELIMINATED' : headshot ? 'HEADSHOT ELIMINATION' : 'ENEMY ELIMINATED',
        'good'
      );
      this.spawnParticles(hitPt, 0x9c2c24, 9, 6);
      this.triggerEnemyRadio('allyDown', 'HOSTILE SQUAD');
      if (this.activeMission.id === 10) {
        const wName = WEAPONS[this.currentWeaponId].name;
        this.mission10Recorder.record(
          en.archetype === 'boss' ? 'boss_kill' : headshot ? 'headshot' : 'kill',
          this.missionTimer,
          en.pos,
          this.playerPos,
          this.playerYaw,
          en.archetype === 'boss' ? 'Commander Vex Eliminated' : headshot ? 'Headshot Elimination' : 'Hostile Eliminated',
          `${headshot ? 'Headshot' : 'Eliminated'} · ${wName}`
        );
      }

      if (en.archetype === 'boss') {
        const bossObj = this.objectives.find((o) => o.def.type === 'boss' && !o.completed);
        if (bossObj) this.completeObjective(bossObj);
      }
      return true;
    }
    return false;
  }

  private applyPlayerDamage(rawDmg: number, sourcePos: THREE.Vector3): void {
    if (this.mode !== 'playing' || this.isFiringRange) return;
    let remaining = rawDmg * DIFFICULTY_CONFIGS[this.difficulty].playerDamageTakenMult;
    if (this.armor > 0) {
      const absorbed = Math.min(this.armor, remaining * 0.58);
      this.armor -= absorbed;
      remaining -= absorbed;
    }
    this.health = Math.max(0, this.health - remaining);
    this.damageFlash = 1.0;
    this.shakeIntensity = Math.min(0.22, this.shakeIntensity + 0.055);

    const dx = sourcePos.x - this.playerPos.x;
    const dz = sourcePos.z - this.playerPos.z;
    const worldAng = Math.atan2(-dx, -dz);
    this.damageAngle = worldAng - this.playerYaw;

    if (this.health <= 0) {
      this.setMode('ended');
      this.callbacks.onPlayerDeath();
    }
  }

  private spawnParticles(origin: THREE.Vector3, colorHex: number, count: number, speed: number): void {
    const qScale = this.settings.quality === 'LOW' ? 0.35 : this.settings.quality === 'MEDIUM' ? 0.7 : 1;
    const targetCount = Math.max(1, Math.round(count * qScale));
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < targetCount; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.life = 0;
      p.maxLife = 0.28 + Math.random() * 0.45;
      p.mesh.visible = true;
      p.mesh.position.copy(origin);
      (p.mesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
      p.vel.set(
        (Math.random() - 0.5) * speed * 1.4,
        Math.random() * speed + 1.5,
        (Math.random() - 0.5) * speed * 1.4
      );
      p.gravity = -16;
      p.scaleStart = 0.65 + Math.random() * 1.1;
      p.scaleEnd = 0.05;
      p.mesh.scale.setScalar(p.scaleStart);
      spawned++;
    }
  }

  private spawnTracer(from: THREE.Vector3, to: THREE.Vector3, colorHex: string): void {
    for (let i = 0; i < this.tracers.length; i++) {
      const t = this.tracers[i];
      if (t.active) continue;
      t.active = true;
      t.life = 0;
      t.maxLife = 0.075;
      const attr = t.line.geometry.attributes.position as THREE.BufferAttribute;
      attr.setXYZ(0, from.x, from.y, from.z);
      attr.setXYZ(1, to.x, to.y, to.z);
      attr.needsUpdate = true;
      (t.line.material as THREE.LineBasicMaterial).color.set(colorHex);
      t.line.visible = true;
      return;
    }
  }

  private completeObjective(obj: ObjectiveEntity): void {
    if (obj.completed) return;
    obj.completed = true;
    obj.progress = 1;
    obj.group.visible = false;
    this.score += 400;
    this.checkpointPos.copy(this.playerPos);
    this.checkpointActive = true;
    this.audio.playObjectiveComplete();

    const op = getMissionOperation(this.activeMission.id);
    if (obj.def.type === 'extract') {
      if (this.operationStage === 'extracting') return;
      this.operationStage = 'extracting';
      this.extractionTimer = 0;
      this.extractionPos.copy(obj.pos);
      this.weaponCameraGroup.visible = false;
      this.keys.clear();
      this.mouseDownLeft = false;
      this.mouseDownRight = false;
      this.exitLock();
      this.setBanner('EXTRACTION IN PROGRESS', op.extractionLabel.toUpperCase(), 3.2);

      const finishMission = () => {
        if (this.activeMission.id === 10) {
          this.mission10Recorder.record(
            'extract',
            this.missionTimer,
            obj.pos,
            this.playerPos,
            this.playerYaw,
            'VALKYRIE-1 Extraction',
            'Operation: Final Horizon Complete'
          );
          this.audio.playMission10Fanfare();
        } else {
          this.audio.playMissionComplete();
        }
        const accuracy =
          this.shotsFired > 0 ? Math.min(100, Math.round((this.shotsHit / this.shotsFired) * 100)) : 100;
        const stars =
          this.missionTimer <= this.activeMission.parTime && accuracy >= 35
            ? 3
            : this.missionTimer <= this.activeMission.parTime * 1.35 || accuracy >= 40
              ? 2
              : 1;
        const rating: 'C' | 'B' | 'A' | 'S' =
          stars === 3 && accuracy >= 55 ? 'S' : stars === 3 ? 'A' : stars === 2 ? 'B' : 'C';
        const recapData =
          this.activeMission.id === 10
            ? this.mission10Recorder.buildRecapData({
                missionTime: this.missionTimer,
                kills: this.kills,
                headshots: this.headshots,
                shotsFired: this.shotsFired,
                shotsHit: this.shotsHit,
                score: this.score,
                rating,
                stars,
                intelCollected: this.intelCollected,
                intelTotal: this.intelTotal,
              })
            : undefined;
        this.setMode('ended');
        this.callbacks.onMissionComplete({
          missionId: this.activeMission.id,
          time: this.missionTimer,
          kills: this.kills,
          headshots: this.headshots,
          shotsFired: this.shotsFired,
          shotsHit: this.shotsHit,
          score: this.score,
          intelCollected: this.intelCollected,
          intelTotal: this.intelTotal,
          recapData,
        });
      };

      if (this.heliDirector) {
        this.wildlife?.alertSound(obj.pos, 34, true);
        this.heliDirector.startExtraction(
          this.activeMission.id,
          obj.pos,
          this.playerYaw,
          (callsign, text) => this.sendRadio('SQUAD', callsign, text, 5.2),
          () => finishMission(),
          this.activeMission.code,
          this.activeMission.title
        );
      } else {
        this.sendRadio('COMMAND', 'COMMAND', op.extractionCompleteLine, 4.8);
        finishMission();
      }
      this.emitHud();
      return;
    }

    this.pushNotification('OBJECTIVE COMPLETED', 'good');
    if (this.activeMission.id === 10) {
      this.mission10Recorder.record(
        'objective',
        this.missionTimer,
        obj.pos,
        this.playerPos,
        this.playerYaw,
        obj.def.label
      );
    }
    if (!this.isTraining && !this.isFiringRange) {
      if (this.allRequiredBeforeExtractDone()) {
        this.setBanner('EXTRACTION AVAILABLE', op.extractionLabel.toUpperCase(), 4.2);
        this.sendRadio(
          'COMMAND',
          'COMMAND',
          'Viper One, this is Command. Your extraction is approved. Proceed to the designated extraction zone. Transport is inbound.',
          6.0
        );
      } else {
        this.setBanner('MISSION OBJECTIVE UPDATED', obj.def.label.toUpperCase(), 2.8);
        this.sendRadio('COMMAND', 'COMMAND', op.objectiveUpdatedLine, 4.4);
      }
    }

    // Trigger reinforcement wave via spawn director (or mission wave fallback)
    const hasWave1 = this.activeMission.enemies.some((e) => e.wave === 1);
    const hasSpawnEntries = Boolean(this.activeMission.spawnEntries?.length);
    if ((hasWave1 || hasSpawnEntries) && !obj.waveSpawned && (obj.def.type === 'intel' || obj.def.type === 'activate' || obj.def.type === 'disable')) {
      const anySpawned = this.objectives.some((o) => o.waveSpawned);
      if (!anySpawned && (obj.def.type === 'intel' || this.allNonDefendPrimaryDone())) {
        obj.waveSpawned = true;
        if (this.director && hasSpawnEntries) {
          this.camera.getWorldDirection(this._forward);
          this.director.triggerAlarm(
            'OBJECTIVE BREACHED',
            this.playerPos,
            this._forward,
            this.physics,
            (arch, pos, target) => this.spawnDirectedEnemy(arch, pos, target),
            (text, tone) => this.pushNotification(text, tone)
          );
        } else {
          this.activeMission.enemies
            .filter((e) => e.wave === 1)
            .forEach((e) => {
              this.spawnEnemy(e.archetype, e.pos, e.patrol);
              const last = this.enemies[this.enemies.length - 1];
              last.state = 'ALERT';
              last.stateTimer = last.searchDuration;
              last.suspicion = 0.55;
              last.targetIdentified = false;
              last.lastKnownPlayer = this.playerPos.clone();
            });
          this.pushNotification('ENEMY REINFORCEMENTS INBOUND', 'warn');
        }
      }
    }
  }

  private spawnDirectedEnemy(
    archetype: EnemyArchetype,
    pos: [number, number, number],
    targetPos: [number, number, number]
  ): void {
    this.spawnEnemy(archetype, pos);
    const last = this.enemies[this.enemies.length - 1];
    if (last) {
      last.state = 'ALERT';
      last.stateTimer = last.searchDuration;
      last.suspicion = 0.55;
      last.targetIdentified = false; // Must visually acquire player before opening fire!
      last.lastKnownPlayer = new THREE.Vector3(
        targetPos[0],
        this.env ? this.env.groundHeightAt(targetPos[0], targetPos[2]) : 0,
        targetPos[2]
      );
    }
  }

  private allNonDefendPrimaryDone(): boolean {
    return this.objectives
      .filter((o) => o.def.requiredBeforeExtract && o.def.type !== 'defend')
      .every((o) => o.completed);
  }

  private allRequiredBeforeExtractDone(): boolean {
    return this.objectives
      .filter((o) => o.def.requiredBeforeExtract)
      .every((o) => o.completed);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      this.elapsed += dt;

      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        this.update(dt);
      }

      if (this.mode === 'menu' && this.menuScene) {
        this.renderer.render(this.menuScene.scene, this.menuScene.camera);
      } else {
        this.renderer.render(this.scene, this.camera);
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private update(dt: number): void {
    // Animate radar dishes & weather in all visible modes
    if (this.env) {
      for (const dish of this.env.radarDishes) {
        dish.rotation.y += dt * 0.65;
      }
      if (this.env.weatherPoints) {
        const attr = this.env.weatherPoints.geometry.attributes.position as THREE.BufferAttribute;
        const speed = this.env.weatherSpeed;
        const spread = this.env.weatherSpread;
        for (let i = 0; i < attr.count; i++) {
          let x = attr.getX(i);
          let y = attr.getY(i) - speed * dt;
          let z = attr.getZ(i);
          if (this.env.weatherType === 'sand') x += dt * 11;
          else if (this.env.weatherType === 'snow') x += Math.sin(this.elapsed + i) * dt * 1.4;
          if (y < 0) y = 24;
          if (y > 24) y = 0;
          if (x > spread) x = -spread;
          if (x < -spread) x = spread;
          attr.setXYZ(i, x, y, z);
        }
        attr.needsUpdate = true;
      }
    }

    // Living wildlife animates on menu, briefing, and during gameplay
    if (this.mode === 'menu' || this.mode === 'briefing' || this.mode === 'playing') {
      this.wildlife?.update(dt, this.mode === 'playing' ? this.playerPos : this.camera.position);
    }

    // Dedicated live 3D battlefield diorama on Main Menu
    if (this.mode === 'menu' && this.menuScene) {
      this.menuScene.update(dt, (intensity) => {
        if (!this.audio.isMuted()) {
          this.audio.playHelicopterPulse(intensity);
        }
      });
      return;
    }

    // Cinematic camera pan on briefing
    if (this.mode === 'briefing') {
      const m = this.activeMission;
      const pts = m.cameraPath;
      const t = (Math.sin(this.elapsed * 0.16) * 0.5 + 0.5) * (pts.length - 1);
      const idx = Math.floor(t);
      const frac = t - idx;
      const a = pts[Math.min(idx, pts.length - 1)];
      const b = pts[Math.min(idx + 1, pts.length - 1)];
      this.camera.position.set(
        THREE.MathUtils.lerp(a[0], b[0], frac),
        THREE.MathUtils.lerp(a[1], b[1], frac),
        THREE.MathUtils.lerp(a[2], b[2], frac)
      );
      this.camera.lookAt(m.cameraTarget[0], m.cameraTarget[1], m.cameraTarget[2]);
      return;
    }

    if (this.mode === 'recap') {
      this.recapDirector?.update(dt, this.camera);
      this.updateParticlesAndTracers(dt);
      this.camera.getWorldDirection(this._forward);
      this.audio.updateListener(this.camera.position, this._forward);
      return;
    }

    if (this.mode !== 'playing') return;

    // Timers for radio, banners, PTT cooldown & ambient battlefield audio
    if (this.enemyRadioGlobalCooldown > 0) this.enemyRadioGlobalCooldown -= dt;
    if (this.pttCooldown > 0) this.pttCooldown -= dt;
    if (this.activeRadio) {
      this.activeRadio.timer -= dt;
      if (this.activeRadio.timer <= 0) this.activeRadio = null;
    }
    if (this.operationBanner) {
      this.operationBanner.timer -= dt;
      if (this.operationBanner.timer <= 0) this.operationBanner = null;
    }

    // Commander low-health radio alert
    if (!this.isTraining && !this.isFiringRange && !this.lowHealthRadioSent && this.health > 0 && this.health <= 38) {
      this.lowHealthRadioSent = true;
      const op = getMissionOperation(this.activeMission.id);
      this.sendRadio('COMMAND', 'COMMAND', op.lowHealthLine, 4.2);
    } else if (this.health >= 70) {
      this.lowHealthRadioSent = false;
    }

    // Drive 3D Helicopter Insertion / Extraction Cinematic & In-Mission Support Flyovers
    this.heliDirector?.update(
      dt,
      this.camera,
      this.operationStage === 'active' && !this.isTraining && !this.isFiringRange,
      this.playerPos
    );

    if (this.heliDirector?.isActive()) {
      if (this.operationStage === 'extracting') {
        this.extractionTimer += dt;
      }
      this.updateParticlesAndTracers(dt);
      this.camera.getWorldDirection(this._forward);
      this.audio.updateListener(this.camera.position, this._forward);
      this.justPressed.clear();
      this.hudThrottle += dt;
      if (this.hudThrottle >= 0.05) {
        this.hudThrottle = 0;
        this.emitHud();
      }
      return;
    }

    // Pause combat/movement while interactive hacking or alarm shutdown panel is open
    if (this.activeHack || this.activeAlarmPanel) {
      this.hudThrottle += dt;
      if (this.hudThrottle >= 0.08) {
        this.hudThrottle = 0;
        this.emitHud();
      }
      return;
    }

    // Animate facility alarm beacons & sirens when active
    if (this.alarmPanels.length > 0) {
      let anyActive = false;
      for (const ap of this.alarmPanels) {
        if (ap.state === 'DISABLED') continue;
        const speed = ap.state === 'ACTIVE' ? 5.5 : 2.1;
        ap.rig.strobeMat.emissiveIntensity =
          ap.state === 'ACTIVE' ? 1.4 + Math.sin(this.elapsed * 12) * 0.9 : 0.55;
        ap.rig.beacons.forEach((b) => {
          b.visible = true;
          b.rotation.y += dt * speed;
        });
        if (ap.state === 'ACTIVE') anyActive = true;
      }
      if (anyActive) {
        this.alarmSirenTimer -= dt;
        if (this.alarmSirenTimer <= 0) {
          this.alarmSirenTimer = 1.4;
          this.audio.playAlarmSirenTick();
        }
      }
    }

    // Subtle distant gunfire ambience inside active combat operations
    if (!this.isTraining && !this.isFiringRange && this.operationStage === 'active') {
      this.distantGunfireTimer -= dt;
      if (this.distantGunfireTimer <= 0) {
        this.distantGunfireTimer = 14 + Math.random() * 14;
        this.audio.playDistantGunfire();
      }
    }

    // Stage 3 -> Stage 4 fallback Deployment Zone check (if beacon exists)
    if (this.operationStage === 'deploying' && this.deploymentBeacon) {
      this.deploymentBeacon.children[0].rotation.z += dt * 0.9;
      const dist = Math.hypot(
        this.playerPos.x - this.deploymentPos.x,
        this.playerPos.z - this.deploymentPos.z
      );
      if (dist <= 5.5) {
        this.operationStage = 'active';
        this.entityGroup.remove(this.deploymentBeacon);
        this.deploymentBeacon = null;
        const op = getMissionOperation(this.activeMission.id);
        this.audio.playObjectiveComplete();
        this.setBanner('OPERATION ACTIVATED', `${this.activeMission.operation} · LIVE`, 3.6);
        this.sendRadio('COMMAND', 'COMMAND', op.activationLine, 4.8);
        this.pushNotification('MISSION OBJECTIVE UPDATED', 'good');
      }
    }

    if (this.operationStage === 'active') {
      this.missionTimer += dt;
    }
    this.updatePlayer(dt);
    this.updateWeapons(dt);
    this.physics.step(dt);
    this.updateGrenades(dt);
    this.updateEnemies(dt);
    this.updateObjectivesAndPickups(dt);
    this.updateParticlesAndTracers(dt);

    // Night Vision Goggles (NVG) battery drain/recharge & live Three.js low-light boost
    const nvgPro = this.loadout.gadget === 'nvg_pro';
    if (this.nvgActive) {
      this.nvgBattery = Math.max(0, this.nvgBattery - (nvgPro ? 2.8 : 5.8) * dt);
      if (this.nvgBattery <= 0) {
        this.nvgActive = false;
        this.audio.playNvgToggle(false);
        this.pushNotification('NVG BATTERY DEPLETED', 'warn');
      }
    } else {
      this.nvgBattery = Math.min(100, this.nvgBattery + (nvgPro ? 24 : 16) * dt);
    }
    this.nvgBlend = THREE.MathUtils.damp(this.nvgBlend, this.nvgActive ? 1 : 0, 10, dt);
    if (this.nvgHemiLight) {
      this.nvgHemiLight.intensity = THREE.MathUtils.lerp(
        this.baseHemiIntensity,
        Math.max(this.baseHemiIntensity * 1.8, 2.35),
        this.nvgBlend
      );
    }
    if (this.nvgKeyLight) {
      this.nvgKeyLight.intensity = THREE.MathUtils.lerp(
        this.baseSunIntensity,
        Math.max(this.baseSunIntensity * 1.6, 2.6),
        this.nvgBlend
      );
    }
    if (this.nvgRimLight) {
      this.nvgRimLight.intensity = THREE.MathUtils.lerp(
        this.baseRimIntensity,
        Math.max(this.baseRimIntensity * 2.0, 1.35),
        this.nvgBlend
      );
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = THREE.MathUtils.lerp(
        this.baseFogDensity,
        this.baseFogDensity * 0.52,
        this.nvgBlend
      );
      this.scene.fog.color.copy(this.baseFogColor).lerp(new THREE.Color(0x285432), this.nvgBlend * 0.65);
    }

    // Firing Range sandbox: auto-refill reserve ammo & animate moving/knocked-down targets
    if (this.isFiringRange) {
      const wDef = WEAPONS[this.currentWeaponId];
      const ammo = this.weaponAmmo[this.currentWeaponId];
      if (ammo.reserve < wDef.magSize * 2) {
        ammo.reserve = wDef.reserveMax - wDef.magSize;
      }
      if (this.grenades < 2) {
        this.grenades = this.maxGrenades;
      }
      for (const rt of this.rangeTargets) {
        if (rt.def.moveAmpX && rt.def.moveSpeed && !rt.knockedDown) {
          const newX = rt.baseX + Math.sin(this.elapsed * rt.def.moveSpeed) * rt.def.moveAmpX;
          rt.group.position.x = newX;
          rt.pos.x = newX;
        }
        if (rt.knockedDown) {
          rt.resetTimer -= dt;
          if (rt.resetTimer <= 0) {
            rt.knockedDown = false;
          }
        }
        const targetRotX = rt.knockedDown ? -Math.PI * 0.48 : 0;
        rt.pivot.rotation.x = THREE.MathUtils.damp(rt.pivot.rotation.x, targetRotX, 12, dt);
        if (rt.hitFlash > 0) {
          rt.hitFlash = Math.max(0, rt.hitFlash - dt * 4);
          rt.plateMat.emissive.setHex(0xffffff);
          rt.plateMat.emissiveIntensity = rt.hitFlash * 0.9;
          rt.headMat.emissive.setHex(0xffd166);
          rt.headMat.emissiveIntensity = rt.hitFlash * 1.1;
        } else {
          rt.plateMat.emissiveIntensity = 0;
          rt.headMat.emissiveIntensity = 0;
        }
      }
    }

    // Smooth hinged interactive doors
    if (this.env && this.env.doors.length > 0) {
      for (const door of this.env.doors) {
        if (Math.abs(door.angle - door.targetAngle) > 0.002) {
          door.angle = THREE.MathUtils.damp(door.angle, door.targetAngle, 9, dt);
          door.pivot.rotation.y = door.angle;
        }
      }
    }

    // Dynamic enemy spawn director (restricted zones, arriving armored convoys, reinforcements)
    if (this.operationStage === 'active') {
      this.camera.getWorldDirection(this._forward);
      this.director?.update(
        dt,
        this.playerPos,
        this._forward,
        this.physics,
        (arch, pos, target) => this.spawnDirectedEnemy(arch, pos, target),
        (text, tone) => {
          this.pushNotification(text, tone);
          if (tone === 'warn' || tone === 'danger') {
            this.triggerEnemyRadio('reinforcements', 'ENEMY COMMAND');
          }
        }
      );
    }

    // Update Web Audio 3D listener
    this.audio.updateListener(this.camera.position, this._forward);

    // Clear edge triggers
    this.justPressed.clear();

    // Throttled HUD updates (~20Hz) keep React totally off the hot frame path
    this.hudThrottle += dt;
    if (this.hudThrottle >= 0.05) {
      this.hudThrottle = 0;
      this.emitHud();
    }
  }

  private updatePlayer(dt: number): void {
    // Rope climbing, rappelling, or zipline traversal takes precedence cleanly
    if (this.updateTraversal(dt)) return;

    const bindings = this.settings.keyBindings;
    const hasKey = (action: keyof typeof bindings) => this.keys.has(bindings[action]);
    const justKey = (action: keyof typeof bindings) => this.justPressed.has(bindings[action]);

    const wantsCrouch =
      this.touchCrouchToggle ||
      hasKey('crouch') ||
      (bindings.crouch === 'ControlLeft' && (this.keys.has('ControlRight') || this.keys.has('KeyC')));
    if (wantsCrouch) {
      this.crouching = true;
    } else if (this.crouching) {
      // Prevent standing up inside low overhead cover/ceilings
      if (this.physics.canStandUp(this.playerPos, 0.46, 1.9)) {
        this.crouching = false;
      }
    }

    const wantsSprint =
      this.touchSprint ||
      hasKey('sprint') ||
      (bindings.sprint === 'ShiftLeft' && this.keys.has('ShiftRight'));
    const fDown = hasKey('forward');
    const bDown = hasKey('backward');
    const rDown = hasKey('right');
    const lDown = hasKey('left');
    const keyFwd = (fDown ? 1 : 0) - (bDown ? 1 : 0);
    const keyRight = (rDown ? 1 : 0) - (lDown ? 1 : 0);
    const moveFwd = Math.abs(this.touchMoveY) > 0.06 ? this.touchMoveY : keyFwd;
    const moveRight = Math.abs(this.touchMoveX) > 0.06 ? this.touchMoveX : keyRight;
    const moving = Math.abs(moveFwd) > 0.05 || Math.abs(moveRight) > 0.05;

    this.ads = (this.mouseDownRight || this.touchAiming) && !this.reloading;
    this.sprinting = wantsSprint && moveFwd > 0.25 && !this.crouching && !this.ads && this.stamina > 8;

    if (this.isTraining) {
      if (fDown) this.trainingMoveDirs.add('f');
      if (bDown) this.trainingMoveDirs.add('b');
      if (lDown) this.trainingMoveDirs.add('l');
      if (rDown) this.trainingMoveDirs.add('r');
      if (this.sprinting) this.trainingSprinted = true;
      if (this.crouching) this.trainingCrouched = true;
      if (this.ads) this.trainingAimed = true;
    }

    if (this.sprinting) {
      this.stamina = Math.max(0, this.stamina - 22 * dt);
    } else {
      this.stamina = Math.min(100, this.stamina + 18 * dt);
    }

    const wDef = WEAPONS[this.currentWeaponId];
    const baseSpeed = this.crouching ? 4.2 : this.sprinting ? 10.6 : this.ads ? 4.8 : 6.9;
    const speed = baseSpeed * wDef.moveSpeedMult;

    this._forward.set(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw));
    this._right.set(Math.cos(this.playerYaw), 0, -Math.sin(this.playerYaw));
    this._moveDir.set(0, 0, 0);
    this._moveDir.addScaledVector(this._forward, moveFwd);
    this._moveDir.addScaledVector(this._right, moveRight);
    if (this._moveDir.lengthSq() > 1) this._moveDir.normalize();

    const accel = this.grounded ? 14 : 4.2;
    this.playerVel.x = THREE.MathUtils.lerp(this.playerVel.x, this._moveDir.x * speed, Math.min(1, accel * dt));
    this.playerVel.z = THREE.MathUtils.lerp(this.playerVel.z, this._moveDir.z * speed, Math.min(1, accel * dt));

    // Jump with coyote time
    if (this.grounded) this.coyoteTimer = 0.12;
    else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);

    const wantsJump = justKey('jump') || this.touchJumpQueued;
    this.touchJumpQueued = false;
    if (wantsJump && this.coyoteTimer > 0) {
      this.playerVel.y = 8.4;
      this.grounded = false;
      this.coyoteTimer = 0;
      if (this.isTraining) this.trainingJumped = true;
    }

    const wasGrounded = this.grounded;
    this.playerVel.y -= 22.5 * dt;
    this.playerPos.addScaledVector(this.playerVel, dt);

    const eyeH = this.crouching ? 1.12 : 1.72;
    const { groundedOnProp, hitCeiling } = this.physics.resolvePlayerCollisions(this.playerPos, 0.46, eyeH + 0.18);
    if (hitCeiling && this.playerVel.y > 0) {
      this.playerVel.y = 0;
    }
    const rampY = this.env
      ? this.env.surfaceHeightAt(this.playerPos.x, this.playerPos.z, this.playerPos.y)
      : 0;
    const floorSupport = Math.max(groundedOnProp, rampY);

    if (this.playerPos.y <= floorSupport) {
      if (!wasGrounded && this.playerVel.y < -5) {
        const impactSpeed = Math.abs(this.playerVel.y);
        this.landDip = Math.min(0.32, impactSpeed * 0.02);
        this.audio.playFootstep(true, this.activeMission.biome);
        if (impactSpeed > 15.5) {
          const fallDmg = Math.min(60, (impactSpeed - 15.5) * 3.8);
          this.health = Math.max(0, this.health - fallDmg);
          this.damageFlash = Math.min(1, this.damageFlash + 0.75);
          this.shakeIntensity = Math.min(0.24, this.shakeIntensity + 0.1);
          this.audio.playFallThud((impactSpeed - 15.5) / 10);
          this.pushNotification(`FALL DAMAGE -${Math.round(fallDmg)}`, 'danger');
          if (this.health <= 0) {
            this.setMode('ended');
            this.callbacks.onPlayerDeath();
            return;
          }
        }
      }
      this.playerPos.y = floorSupport;
      this.playerVel.y = 0;
      this.grounded = true;
    } else {
      this.grounded = false;
    }

    // Update tactical radar scan & switch cooldowns
    if (this.radarScanLeft > 0) {
      this.radarScanLeft = Math.max(0, this.radarScanLeft - dt);
    }
    if (this.radarScanCooldown > 0) {
      this.radarScanCooldown = Math.max(0, this.radarScanCooldown - dt);
    }
    for (const sw of this.switches) {
      if (sw.cooldown > 0) {
        sw.cooldown = Math.max(0, sw.cooldown - dt);
        if (sw.cooldown === 0) {
          sw.ledMat.color.setHex(0xf0ba46);
          sw.ledMat.emissive.setHex(0xf0ba46);
        }
      }
    }

    // Head bob & footsteps
    const hSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    let bobY = 0;
    let bobX = 0;
    if (this.grounded && hSpeed > 0.6) {
      this.headBobPhase += dt * (this.sprinting ? 14 : 9.5);
      bobY = Math.sin(this.headBobPhase) * (this.ads ? 0.012 : this.sprinting ? 0.068 : 0.036);
      bobX = Math.cos(this.headBobPhase * 0.5) * (this.ads ? 0.008 : 0.025);
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.audio.playFootstep(this.sprinting, this.activeMission.biome);
        this.stepTimer = this.sprinting ? 0.29 : 0.44;
        // Emit subtle footstep sound to enemies & wildlife (crouching is silent)
        if (!this.crouching) {
          const stepRadius = this.sprinting
            ? TACTICAL_AI_CONFIG.sprintFootstepRadius
            : TACTICAL_AI_CONFIG.walkFootstepRadius;
          this.notifyEnemiesOfSound(this.playerPos, stepRadius, this.sprinting ? 0.5 : 0.25);
          if (this.sprinting) {
            this.wildlife?.alertSound(this.playerPos, 11, false);
          }
        }
      }
    }

    // Sample Mission 10 movement breadcrumbs for personalized 3D recap
    if (this.activeMission.id === 10 && moving && this.operationStage === 'active') {
      this.mission10Recorder.record(
        'movement',
        this.missionTimer,
        this.playerPos,
        this.playerPos,
        this.playerYaw,
        this.sprinting ? 'Rapid Fortress Advance' : 'Tactical Sweep'
      );
    }

    // Damped recoil recovery, subtle strafe roll tilt & 3D camera shake
    this.camRecoilPitch = THREE.MathUtils.damp(this.camRecoilPitch, 0, 9.5, dt);
    this.camRecoilYaw = THREE.MathUtils.damp(this.camRecoilYaw, 0, 10, dt);
    this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 11, dt);
    this.landDip = THREE.MathUtils.damp(this.landDip, 0, 12, dt);
    const targetRoll = this.ads ? 0 : -moveRight * (this.sprinting ? 0.022 : 0.014);
    this.cameraRoll = THREE.MathUtils.damp(this.cameraRoll, targetRoll, 9.5, dt);
    this.hitMarker = Math.max(0, this.hitMarker - dt * 4.5);
    this.damageFlash = Math.max(0, this.damageFlash - dt * 2.2);

    const sx = (Math.random() - 0.5) * this.shakeIntensity;
    const sy = (Math.random() - 0.5) * this.shakeIntensity;
    const sz = (Math.random() - 0.5) * this.shakeIntensity * 0.6;

    this.camera.position.set(
      this.playerPos.x + this._right.x * bobX + sx,
      this.playerPos.y + eyeH + bobY - this.landDip + sy,
      this.playerPos.z + this._right.z * bobX + sz
    );
    this._euler.set(
      THREE.MathUtils.clamp(this.playerPitch + this.camRecoilPitch, -1.42, 1.42),
      this.playerYaw + this.camRecoilYaw,
      this.cameraRoll,
      'YXZ'
    );
    this.camera.quaternion.setFromEuler(this._euler);

    // Dynamic FOV (ADS zoom tuned by selected optic & sprint widening)
    const opticFovOffset =
      this.currentWeaponId === 'sniper' || this.isTraining ? 0 : OPTIC_CONFIGS[this.loadout.optic].adsFovOffset;
    const targetFov = this.ads
      ? Math.max(16, wDef.adsFov + opticFovOffset)
      : this.sprinting
        ? 80
        : 72;
    this.currentFov = THREE.MathUtils.damp(this.currentFov, targetFov, 11, dt);
    if (Math.abs(this.camera.fov - this.currentFov) > 0.05) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }
  }

  private updateWeapons(dt: number): void {
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    this.healCooldown = Math.max(0, this.healCooldown - dt);
    this.weaponRecoilZ = THREE.MathUtils.damp(this.weaponRecoilZ, 0, 14, dt);
    this.weaponRecoilPitch = THREE.MathUtils.damp(this.weaponRecoilPitch, 0, 14, dt);
    this.weaponSwitchDip = THREE.MathUtils.damp(this.weaponSwitchDip, 0, 12, dt);

    // Healing timer & completion
    if (this.healing) {
      this.healTimer -= dt;
      if (this.healTimer <= 0) {
        this.healing = false;
        this.healCooldown = 0.6;
        if (this.health > 0) {
          if (this.healTierUsed === 'small' && this.medkitsSmall > 0) this.medkitsSmall--;
          else if (this.healTierUsed === 'standard' && this.medkitsStandard > 0) this.medkitsStandard--;
          else if (this.healTierUsed === 'advanced' && this.medkitsAdvanced > 0) this.medkitsAdvanced--;
          const healed = Math.min(this.maxHealth - this.health, this.healAmount);
          this.health = Math.min(this.maxHealth, this.health + this.healAmount);
          if (this.isTraining) this.trainingHealed = true;
          this.audio.playHealComplete();
          this.pushNotification(`+${Math.round(healed)} HP RESTORED`, 'good');
        }
        this.healTierUsed = null;
        this.healLabel = null;
        this.emitHud();
      }
    }

    // Grenade charging & live 3D trajectory preview
    if (this.grenadeCharging) {
      this.grenadeCharge = Math.min(1, this.grenadeCharge + dt * 0.95);
      const power = 11.5 + this.grenadeCharge * 16.5;
      this.camera.getWorldDirection(this._tmpA);
      const right = new THREE.Vector3().crossVectors(this._tmpA, THREE.Object3D.DEFAULT_UP).normalize();
      const p0 = this.camera.position
        .clone()
        .addScaledVector(this._tmpA, 0.72)
        .addScaledVector(right, 0.22)
        .add(new THREE.Vector3(0, -0.1, 0));
      const v0 = this._tmpA
        .clone()
        .multiplyScalar(power)
        .add(new THREE.Vector3(0, 3.8 + power * 0.14, 0));
      for (let i = 0; i < this.trajDots.length; i++) {
        const t = (i + 1) * 0.085;
        const x = p0.x + v0.x * t;
        const y = p0.y + v0.y * t - 10.5 * t * t;
        const z = p0.z + v0.z * t;
        const gh = this.env ? this.env.groundHeightAt(x, z) : 0;
        if (y < gh + 0.05) {
          this.trajDots[i].visible = false;
        } else {
          this.trajDots[i].position.set(x, y, z);
          this.trajDots[i].visible = true;
        }
      }
    } else {
      for (let i = 0; i < this.trajDots.length; i++) {
        if (this.trajDots[i].visible) this.trajDots[i].visible = false;
      }
    }

    if (this.grenadeThrowAnim > 0) {
      this.grenadeThrowAnim = Math.max(0, this.grenadeThrowAnim - dt * 2.8);
    }

    // Weapon inspection animation timer
    if (this.inspecting) {
      this.inspectTimer -= dt;
      if (this.inspectTimer <= 0) {
        this.inspecting = false;
      }
    }

    const def = WEAPONS[this.currentWeaponId];
    if ((this.mouseDownLeft || this.touchFiring) && def.automatic && !this.grenadeCharging && !this.healing) {
      this.tryFireWeapon();
    }

    if (this.reloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.reloading = false;
        const ammo = this.weaponAmmo[this.currentWeaponId];
        const needed = def.magSize - ammo.mag;
        const take = Math.min(needed, ammo.reserve);
        ammo.mag += take;
        ammo.reserve -= take;
        this.audio.playReload('done');
      }
    }

    // First-person grenade viewmodel animation
    if (this.grenadeVM) {
      const showGrenade = this.grenadeCharging || this.grenadeThrowAnim > 0.25;
      this.grenadeVM.group.visible = showGrenade;
      if (showGrenade) {
        if (this.grenadeCharging) {
          this.grenadeVM.group.position.set(
            0.22 - this.grenadeCharge * 0.05,
            -0.18 + this.grenadeCharge * 0.07,
            -0.36 + this.grenadeCharge * 0.1
          );
          this.grenadeVM.group.rotation.set(0.28 + this.grenadeCharge * 0.45, -0.25, -0.15);
          if (this.grenadeVM.pinRing) {
            this.grenadeVM.pinRing.position.x = -0.042 - this.grenadeCharge * 0.045;
          }
        } else {
          // Throw forward follow-through
          const t = 1 - this.grenadeThrowAnim;
          this.grenadeVM.group.position.set(0.16, -0.12 - t * 0.28, -0.45 - t * 0.2);
          this.grenadeVM.group.rotation.set(-0.9 * t, -0.15, -0.1);
        }
      }
    }

    // Muzzle flash fade & active weapon positioning
    const vm = this.viewModels.get(this.currentWeaponId);
    if (vm) {
      if (this.muzzleFlashTimer > 0) {
        this.muzzleFlashTimer -= dt;
        vm.flashMesh.visible = true;
        vm.flashMesh.rotation.z = Math.random() * Math.PI * 2;
        vm.flashLight.intensity = 10;
      } else {
        vm.flashMesh.visible = false;
        vm.flashLight.intensity = 0;
      }

      const hideForGrenade = this.grenadeCharging || this.grenadeThrowAnim > 0.3;
      const sniperScoped = this.ads && this.currentWeaponId === 'sniper';
      vm.group.visible = !sniperScoped && !hideForGrenade;

      const inspectPhase = this.inspecting ? Math.sin(((2.1 - this.inspectTimer) / 2.1) * Math.PI) : 0;
      const healDip = this.healing ? 0.24 : 0;
      this.weaponSwayPhase += dt * (this.sprinting ? 9.5 : 1.8);
      const idleSwayX = this.ads ? 0 : Math.sin(this.weaponSwayPhase) * (this.sprinting ? 0.012 : 0.003);
      const idleSwayY = this.ads ? 0 : Math.cos(this.weaponSwayPhase * 2) * (this.sprinting ? 0.01 : 0.0025);
      const reloadArc = this.reloading
        ? Math.sin(Math.min(1, Math.max(0, 1 - this.reloadTimer / def.reloadTime)) * Math.PI)
        : 0;

      const targetX = this.ads ? 0 : 0.24 - inspectPhase * 0.12 + idleSwayX;
      const targetY = this.ads
        ? -0.115
        : -0.22 - reloadArc * 0.16 - this.weaponSwitchDip - healDip + inspectPhase * 0.06 + idleSwayY;
      const targetZ = this.ads
        ? -0.24 + this.weaponRecoilZ
        : -0.34 + this.weaponRecoilZ - inspectPhase * 0.04;
      const targetRotX =
        this.weaponRecoilPitch + reloadArc * -0.44 + inspectPhase * 0.18 - (this.sprinting && !this.ads ? 0.12 : 0);
      vm.group.position.x = THREE.MathUtils.damp(vm.group.position.x, targetX, 16, dt);
      vm.group.position.y = THREE.MathUtils.damp(vm.group.position.y, targetY, 16, dt);
      vm.group.position.z = THREE.MathUtils.damp(vm.group.position.z, targetZ, 18, dt);
      vm.group.rotation.x = THREE.MathUtils.damp(vm.group.rotation.x, targetRotX, 16, dt);
      vm.group.rotation.y = THREE.MathUtils.damp(vm.group.rotation.y, inspectPhase * 0.85, 10, dt);
      vm.group.rotation.z = THREE.MathUtils.damp(
        vm.group.rotation.z,
        inspectPhase * 0.55 - this.weaponSwitchDip * 0.65 + reloadArc * 0.32 + this.cameraRoll * 2.2,
        10,
        dt
      );
    }
  }

  private updateGrenades(dt: number): void {
    const stepDir = this._tmpC;
    for (let i = this.activeGrenades.length - 1; i >= 0; i--) {
      const g = this.activeGrenades[i];
      g.fuse -= dt;
      g.smokeTimer -= dt;
      if (g.smokeTimer <= 0) {
        g.smokeTimer = 0.08;
        this.spawnParticles(g.pos, g.fuse < 0.7 ? 0xffa64d : 0x9aa09a, 1, 1.5);
      }

      // 2-substep swept collision prevents fast throws from tunneling through thin walls
      const substeps = 2;
      const subDt = dt / substeps;
      const arenaBound = this.activeMission.bounds - 0.5;
      for (let s = 0; s < substeps; s++) {
        g.vel.y -= 21 * subDt;
        g.vel.x *= Math.max(0, 1 - 0.15 * subDt);
        g.vel.z *= Math.max(0, 1 - 0.15 * subDt);

        const moveDist = g.vel.length() * subDt;
        if (moveDist > 0.001) {
          stepDir.copy(g.vel).divideScalar(moveDist);
          const hit = this.physics.raycastWorld(g.pos, stepDir, moveDist + 0.14);
          if (hit && hit.materialKind !== 'ground') {
            g.pos.copy(hit.point).addScaledVector(hit.normal, 0.15);
            const vn = g.vel.dot(hit.normal);
            if (vn < 0) {
              g.vel.addScaledVector(hit.normal, -1.48 * vn);
              g.vel.multiplyScalar(0.72);
              g.angVel.multiplyScalar(0.75);
              if (g.bounceCount < 4) {
                this.audio.playGrenadeBounce(g.pos, Math.min(1, Math.abs(vn) / 10));
              }
              g.bounceCount++;
            }
          } else {
            g.pos.addScaledVector(g.vel, subDt);
          }
        }

        // Clamp horizontally inside playable arena bounds
        if (Math.abs(g.pos.x) > arenaBound) {
          g.pos.x = Math.sign(g.pos.x) * arenaBound;
          g.vel.x *= -0.45;
        }
        if (Math.abs(g.pos.z) > arenaBound) {
          g.pos.z = Math.sign(g.pos.z) * arenaBound;
          g.vel.z *= -0.45;
        }

        // Ground heightfield bounce & rolling friction
        const gh = this.env ? this.env.groundHeightAt(g.pos.x, g.pos.z) : 0;
        if (g.pos.y < gh + 0.13) {
          g.pos.y = gh + 0.13;
          if (Math.abs(g.vel.y) > 1.8) {
            this.audio.playGrenadeBounce(g.pos, Math.min(1, Math.abs(g.vel.y) / 11));
            g.bounceCount++;
            g.vel.y = -g.vel.y * 0.42;
          } else {
            g.vel.y = 0;
          }
          g.vel.x *= Math.max(0, 1 - 3.6 * subDt);
          g.vel.z *= Math.max(0, 1 - 3.6 * subDt);
          g.angVel.multiplyScalar(Math.max(0, 1 - 3.5 * subDt));
        }
      }

      g.mesh.position.copy(g.pos);
      g.mesh.rotation.x += g.angVel.x * dt;
      g.mesh.rotation.y += g.angVel.y * dt;
      g.mesh.rotation.z += g.angVel.z * dt;

      // Alert nearby enemies to evade incoming/landed grenade
      for (const en of this.enemies) {
        if (!en.alive) continue;
        const d = en.pos.distanceTo(g.pos);
        if (d < 11.5 && en.grenadeAvoidTimer <= 0.1) {
          const away = new THREE.Vector3().subVectors(en.pos, g.pos).setY(0);
          if (away.lengthSq() < 0.01) away.set(Math.random() - 0.5, 0, Math.random() - 0.5);
          away.normalize();
          en.grenadeAvoidTarget = en.pos.clone().addScaledVector(away, 12);
          en.grenadeAvoidTimer = 2.0;
          en.state = 'TAKE_COVER';
          en.stateTimer = 2.2;
        }
      }

      if (g.fuse <= 0 && !g.exploded) {
        g.exploded = true;
        this.entityGroup.remove(g.mesh);
        this.triggerExplosion(g.pos, 12.0, 175);
        this.activeGrenades.splice(i, 1);
      }
    }
  }

  private updateEnemies(dt: number): void {
    this.aiTickCount++;
    const lowCostAi = this.settings.quality === 'LOW' || this.isSoftwareGl;
    const playerEye = this._tmpA.set(this.playerPos.x, this.playerPos.y + 1.45, this.playerPos.z);

    for (let i = 0; i < this.enemies.length; i++) {
      const en = this.enemies[i];
      if (!en.alive) {
        en.deathTimer += dt;
        if (en.deathTimer < 0.45) {
          en.rig.group.rotation.x = THREE.MathUtils.lerp(0, -Math.PI * 0.48, en.deathTimer / 0.45);
        } else if (en.deathTimer > 6.5) {
          en.rig.group.visible = false;
        }
        continue;
      }

      if (en.hitFlashTimer > 0) {
        en.hitFlashTimer -= dt;
        en.rig.hitFlashMaterials.forEach((m) => m.emissive.setHex(en.hitFlashTimer > 0 ? 0x6b2820 : 0x000000));
      }

      if (en.radioCooldown > 0) en.radioCooldown -= dt;
      if (en.aimDelay > 0) en.aimDelay -= dt;
      if (en.radioReportedTimer > 0) en.radioReportedTimer = Math.max(0, en.radioReportedTimer - dt);
      if (en.grenadeAvoidTimer > 0) {
        en.grenadeAvoidTimer = Math.max(0, en.grenadeAvoidTimer - dt);
        if (en.grenadeAvoidTimer === 0) en.grenadeAvoidTarget = null;
      }

      const enemyEye = this._tmpB.set(en.pos.x, en.pos.y + 1.55, en.pos.z);
      const toPx = this.playerPos.x - en.pos.x;
      const toPz = this.playerPos.z - en.pos.z;
      const dist = Math.hypot(toPx, toPz);

      // Throttle far-away idle/patrol LOS probes on LOW quality / software WebGL
      const skipFarLos =
        lowCostAi &&
        dist > 28 &&
        !en.targetIdentified &&
        en.state !== 'COMBAT' &&
        (i + this.aiTickCount) % 2 !== 0;

      // Horizontal 120° FOV check aligned with enemy facing vector (sin(yaw), cos(yaw))
      const fx = Math.sin(en.yaw);
      const fz = Math.cos(en.yaw);
      const dirX = dist > 0.001 ? toPx / dist : 0;
      const dirZ = dist > 0.001 ? toPz / dist : 1;
      const dot = fx * dirX + fz * dirZ;
      const inFov = dot >= en.fovCos;
      const closeBump = (!this.crouching && dist < 3.6) || (this.crouching && dist < 1.9);

      // Visual identification requires range + FOV (unless already identified/bumped) + unobstructed LOS
      const hasLos = skipFarLos
        ? en.lastHasLos
        : dist <= en.visualRange &&
          (inFov || en.targetIdentified || closeBump) &&
          this.physics.hasLineOfSight(enemyEye, playerEye);
      en.lastHasLos = hasLos;

      if (hasLos) {
        en.timeSinceSeen = 0;
        const postureMult = this.crouching ? 0.65 : this.sprinting ? 1.4 : 1.0;
        const distMult = THREE.MathUtils.clamp(1.65 - dist / Math.max(1, en.visualRange), 0.45, 1.85);
        en.suspicion = Math.min(1, en.suspicion + en.suspicionRate * postureMult * distMult * dt);
        en.lastKnownPlayer = this.playerPos.clone();

        if (!en.targetIdentified) {
          if (en.suspicion >= 1) {
            // Visually identified hostile target!
            en.targetIdentified = true;
            en.state = 'DETECTED';
            en.stateTimer = 0.42;
            en.aimDelay = TACTICAL_AI_CONFIG.firstShotReactionDelay;
            this.audio.playEnemyAlert(en.pos);
            if (en.radioCooldown <= 0) {
              this.broadcastRadioAlert(en, this.playerPos);
            }
          } else if (en.state === 'IDLE' || en.state === 'PATROL' || en.state === 'RETURN_TO_PATROL') {
            en.state = 'SUSPICIOUS';
            en.stateTimer = 2.6;
          }
        } else if (en.state === 'SUSPICIOUS' || en.state === 'ALERT' || en.state === 'SEARCH' || en.state === 'RETURN_TO_PATROL') {
          en.state = 'COMBAT';
          en.stateTimer = 2.2;
        }
      } else {
        en.timeSinceSeen += dt;
        if (!en.targetIdentified) {
          en.suspicion = Math.max(0, en.suspicion - 0.24 * dt);
          // React realistically if nearby wildlife suddenly flees in panic
          if (
            (en.state === 'IDLE' || en.state === 'PATROL') &&
            (en.squadRole === 'recon' || en.squadRole === 'patrol' || en.squadRole === 'guard')
          ) {
            const fleeOrigin = this.wildlife?.getFleeingOriginNear(en.pos, 18);
            if (fleeOrigin) {
              en.lastKnownPlayer = fleeOrigin.clone();
              en.suspicion = Math.max(en.suspicion, 0.32);
              en.state = 'SUSPICIOUS';
              en.stateTimer = 3.0;
            }
          }
        } else if (en.timeSinceSeen > en.searchDuration + 5.5) {
          en.targetIdentified = false;
          en.suspicion = 0;
          en.squadOrder = 'none';
        }
      }

      let moveTarget: THREE.Vector3 | null = null;
      let moveSpeed = en.speed;
      en.stateTimer -= dt;
      en.scanPhase += dt;

      switch (en.state) {
        case 'IDLE':
          if (en.personality === 'patrol' && en.patrol.length > 0 && en.stateTimer <= 0) {
            en.state = 'PATROL';
          } else {
            // Guards & snipers subtly scan their watch sector
            const scanYaw = en.homeYaw + Math.sin(en.scanPhase * 0.55) * (en.personality === 'sniper' ? 0.35 : 0.48);
            en.yaw = this.lerpAngle(en.yaw, scanYaw, dt * 1.8);
          }
          break;
        case 'PATROL':
          if (en.patrol.length > 0) {
            moveTarget = en.patrol[en.patrolIndex];
            moveSpeed = en.speed * 0.48;
            if (en.pos.distanceTo(moveTarget) < 1.5) {
              en.patrolIndex = (en.patrolIndex + 1) % en.patrol.length;
              en.state = 'IDLE';
              en.stateTimer = 1.8 + Math.random() * 1.6;
            }
          } else {
            en.state = 'IDLE';
          }
          break;
        case 'SUSPICIOUS':
          if (en.lastKnownPlayer) {
            const lookYaw = Math.atan2(en.lastKnownPlayer.x - en.pos.x, en.lastKnownPlayer.z - en.pos.z);
            en.yaw = this.lerpAngle(en.yaw, lookYaw, dt * 4.0);
          }
          if (en.suspicion >= 1 && hasLos) {
            en.targetIdentified = true;
            en.state = 'DETECTED';
            en.stateTimer = 0.42;
            en.aimDelay = TACTICAL_AI_CONFIG.firstShotReactionDelay;
          } else if (en.stateTimer <= 0) {
            if (en.suspicion >= 0.45 && en.lastKnownPlayer && en.canChaseFar) {
              en.state = 'ALERT';
              en.stateTimer = en.searchDuration;
            } else {
              en.state = 'RETURN_TO_PATROL';
              en.stateTimer = 3.0;
            }
          }
          break;
        case 'ALERT':
          if (hasLos && en.targetIdentified) {
            en.state = 'COMBAT';
            en.stateTimer = 2.0;
          } else if (en.lastKnownPlayer && en.personality !== 'sniper') {
            moveTarget = en.lastKnownPlayer;
            moveSpeed = en.speed * 0.72;
            if (en.pos.distanceTo(moveTarget) < 3.0 || en.stateTimer <= 0) {
              en.state = 'SEARCH';
              en.stateTimer = en.searchDuration * 0.75;
            }
          } else if (en.stateTimer <= 0) {
            en.state = 'RETURN_TO_PATROL';
          }
          break;
        case 'DETECTED':
          if (en.lastKnownPlayer) {
            const lookYaw = Math.atan2(en.lastKnownPlayer.x - en.pos.x, en.lastKnownPlayer.z - en.pos.z);
            en.yaw = this.lerpAngle(en.yaw, lookYaw, dt * 8.0);
          }
          if (en.stateTimer <= 0) {
            en.state = hasLos ? 'COMBAT' : 'SEARCH';
            en.stateTimer = hasLos ? 2.2 : en.searchDuration;
          }
          break;
        case 'SEARCH':
          if (en.lastKnownPlayer && en.canChaseFar) {
            moveTarget = en.lastKnownPlayer;
            moveSpeed = en.speed * 0.68;
            if (en.pos.distanceTo(moveTarget) < 2.5) {
              // Pause and sweep around last known position
              moveTarget = null;
              en.yaw = this.lerpAngle(en.yaw, en.yaw + Math.sin(en.scanPhase * 2.2) * 1.1, dt * 3);
            }
          } else {
            // Guards & snipers hold watch sector and scan carefully
            en.yaw = this.lerpAngle(en.yaw, en.homeYaw + Math.sin(en.scanPhase * 1.8) * 0.85, dt * 2.5);
          }
          if (en.stateTimer <= 0) {
            en.state = 'RETURN_TO_PATROL';
            en.targetIdentified = false;
            en.suspicion = 0;
          }
          break;
        case 'RETURN_TO_PATROL': {
          const returnTarget = en.patrol.length > 0 ? en.patrol[en.patrolIndex] : en.homePos;
          moveTarget = returnTarget;
          moveSpeed = en.speed * 0.52;
          if (en.pos.distanceTo(returnTarget) < 1.8) {
            en.lastKnownPlayer = null;
            en.targetIdentified = false;
            en.suspicion = 0;
            en.state = en.patrol.length > 0 ? 'PATROL' : 'IDLE';
            en.stateTimer = 2.0;
          }
          break;
        }
        case 'COMBAT': {
          if (!hasLos && en.timeSinceSeen >= TACTICAL_AI_CONFIG.lostSightSearchDelay) {
            en.state = 'SEARCH';
            en.stateTimer = en.searchDuration;
            this.triggerEnemyRadio('lostVisual', 'HOSTILE RADIO');
            break;
          }
          const desiredDist =
            en.personality === 'sniper'
              ? 36
              : en.personality === 'commander'
                ? 16
                : en.archetype === 'scout'
                  ? 11
                  : 18;
          if (en.stateTimer <= 0) {
            en.strafeDir = -en.strafeDir;
            en.stateTimer = 1.8 + Math.random() * 1.6;
            const lowHpCover = en.hp < en.maxHp * (en.usesCoverAggressively ? 0.65 : 0.42);
            if (lowHpCover && en.personality !== 'commander' && Math.random() < 0.55) {
              en.coverTarget = this.findNearestCover(en.pos);
              if (en.coverTarget) {
                en.state = 'TAKE_COVER';
                en.stateTimer = 3.2;
              }
            } else if (!hasLos && en.lastKnownPlayer && en.canChaseFar) {
              en.state = 'REPOSITION';
              en.stateTimer = 2.6;
            }
          }
          if (hasLos) {
            if (en.personality === 'sniper') {
              // Snipers hold elevated/long-range watch angles
              if (dist < 14) {
                const back = this._tmpC.subVectors(en.pos, this.playerPos).setY(0).normalize();
                moveTarget = en.pos.clone().addScaledVector(back, 5);
              }
            } else if (en.personality === 'guard' && dist > en.engageRange * 0.9) {
              // Guards step toward their perimeter edge without abandoning post completely
              if (en.pos.distanceTo(en.homePos) < 12) {
                const toP = this._tmpC.subVectors(this.playerPos, en.pos).setY(0).normalize();
                moveTarget = en.pos.clone().addScaledVector(toP, 3);
              }
            } else {
              const toP = this._tmpC.subVectors(this.playerPos, en.pos).setY(0).normalize();
              const perp = new THREE.Vector3(-toP.z * en.strafeDir, 0, toP.x * en.strafeDir);
              if (dist > desiredDist + 4) {
                moveTarget = en.pos.clone().addScaledVector(toP, 4).addScaledVector(perp, 2);
              } else if (dist < desiredDist - 4 && en.personality !== 'commander') {
                moveTarget = en.pos.clone().addScaledVector(toP, -3).addScaledVector(perp, 2);
              } else {
                moveTarget = en.pos.clone().addScaledVector(perp, 3);
              }
            }
          } else if (en.lastKnownPlayer && en.canChaseFar) {
            moveTarget = en.lastKnownPlayer;
          }
          break;
        }
        case 'TAKE_COVER':
          if (en.grenadeAvoidTarget && en.grenadeAvoidTimer > 0) {
            moveTarget = en.grenadeAvoidTarget;
            moveSpeed = en.speed * 1.32;
          } else if (en.coverTarget) {
            moveTarget = en.coverTarget;
            moveSpeed = en.speed * 1.05;
            if (en.pos.distanceTo(en.coverTarget) < 1.4 || en.stateTimer <= 0) {
              en.state = 'COMBAT';
              en.stateTimer = 2.4;
            }
          } else {
            en.state = 'COMBAT';
          }
          break;
        case 'REPOSITION':
          if (en.lastKnownPlayer && en.canChaseFar) {
            moveTarget = en.lastKnownPlayer;
            if (hasLos || en.stateTimer <= 0) {
              en.state = hasLos ? 'COMBAT' : 'SEARCH';
              en.stateTimer = hasLos ? 2.0 : en.searchDuration;
            }
          } else {
            en.state = 'SEARCH';
            en.stateTimer = en.searchDuration;
          }
          break;
      }

      // Move enemy & resolve collision
      let isMoving = false;
      if (moveTarget) {
        const dx = moveTarget.x - en.pos.x;
        const dz = moveTarget.z - en.pos.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.35) {
          isMoving = true;
          en.pos.x += (dx / d) * moveSpeed * dt;
          en.pos.z += (dz / d) * moveSpeed * dt;
          this.physics.resolveEnemyCollisions(en.pos, en.archetype === 'boss' ? 0.85 : 0.55);
          en.pos.y = this.env ? this.env.groundHeightAt(en.pos.x, en.pos.z) : 0;
          if (!hasLos) {
            const targetYaw = Math.atan2(dx, dz);
            en.yaw = this.lerpAngle(en.yaw, targetYaw, dt * 6);
          }
        }
      }

      // Face player only when visually spotted (not through walls!)
      if (hasLos && en.targetIdentified) {
        const targetYaw = Math.atan2(this.playerPos.x - en.pos.x, this.playerPos.z - en.pos.z);
        en.yaw = this.lerpAngle(en.yaw, targetYaw, dt * 8);
      }

      // STRICT SHOOTING RULES:
      // Must be identified hostile, clear LOS, inside equipped weapon engageRange,
      // past aimDelay reaction beat, ammo > 0, not reloading, and in COMBAT / TAKE_COVER.
      const allowedToFire =
        en.targetIdentified &&
        hasLos &&
        dist <= en.engageRange &&
        en.aimDelay <= 0 &&
        en.mag > 0 &&
        (en.state === 'COMBAT' || en.state === 'TAKE_COVER');

      if (en.reloadTimer > 0) {
        en.reloadTimer -= dt;
        en.rig.muzzleFlash.visible = false;
        if (en.reloadTimer <= 0) en.mag = en.maxMag;
      } else if (allowedToFire) {
        en.fireCooldown -= dt;
        if (en.fireCooldown <= 0) {
          en.mag--;
          if (en.mag <= 0) {
            en.reloadTimer = 1.9;
          }
          en.fireCooldown = 1 / en.fireRate + Math.random() * 0.28;
          en.rig.muzzleFlash.visible = true;
          const mPos = enemyEye.clone();
          this.audio.playGunshot(
            en.archetype === 'sniper' ? 'sniper' : en.archetype === 'heavy' || en.archetype === 'boss' ? 'battle' : 'assault',
            mPos,
            0.55
          );
          // Slight inaccuracy scaled by distance & player movement
          const hitChance = Math.max(0.16, 0.7 - dist * 0.01 - (this.sprinting ? 0.18 : 0) - (this.crouching ? 0.08 : 0));
          const aimPt = playerEye.clone();
          if (Math.random() > hitChance) {
            aimPt.x += (Math.random() - 0.5) * 2.8;
            aimPt.y += (Math.random() - 0.5) * 1.4;
            aimPt.z += (Math.random() - 0.5) * 2.8;
          } else {
            this.applyPlayerDamage(en.damage, en.pos);
          }
          this.spawnTracer(mPos, aimPt, '#ff8e5c');
        } else if (en.fireCooldown < (1 / en.fireRate) * 0.72) {
          en.rig.muzzleFlash.visible = false;
        }
      } else {
        en.rig.muzzleFlash.visible = false;
      }

      // Limb walk animation
      if (isMoving) {
        en.walkPhase += dt * (moveSpeed * 2.4);
        en.rig.leftLeg.rotation.x = Math.sin(en.walkPhase) * 0.55;
        en.rig.rightLeg.rotation.x = -Math.sin(en.walkPhase) * 0.55;
      } else {
        en.rig.leftLeg.rotation.x = THREE.MathUtils.damp(en.rig.leftLeg.rotation.x, 0, 10, dt);
        en.rig.rightLeg.rotation.x = THREE.MathUtils.damp(en.rig.rightLeg.rotation.x, 0, 10, dt);
      }

      en.rig.group.position.copy(en.pos);
      en.rig.group.rotation.y = en.yaw;
    }
  }

  private findNearestCover(from: THREE.Vector3): THREE.Vector3 | null {
    let best: THREE.Vector3 | null = null;
    let bestDist = 28;
    for (const cp of this.activeMission.coverPoints) {
      const v = new THREE.Vector3(cp[0], this.env?.groundHeightAt(cp[0], cp[2]) ?? 0, cp[2]);
      const d = v.distanceTo(from);
      if (d < bestDist && v.distanceTo(this.playerPos) > 6) {
        bestDist = d;
        best = v;
      }
    }
    return best;
  }

  private lerpAngle(a: number, b: number, t: number): number {
    let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * Math.min(1, t);
  }

  private updateObjectivesAndPickups(dt: number): void {
    this.interactPrompt = null;
    this.defendProgress = null;
    const bindings = this.settings.keyBindings;
    const interactKeyLabel = formatKeyLabel(bindings.interact);
    const interacting = this.keys.has(bindings.interact) || this.keys.has(bindings.pickup);
    const canExtract = this.allRequiredBeforeExtractDone();

    for (const obj of this.objectives) {
      if (obj.completed) continue;
      obj.glowMesh.rotation.y += dt * 1.8;
      obj.ringMesh.rotation.z += dt * 0.45;

      const d = this.playerPos.distanceTo(obj.pos);
      const radius = obj.def.radius ?? 3.8;

      if (obj.def.type === 'extract') {
        obj.ringMesh.visible = canExtract;
        obj.glowMesh.visible = canExtract;
        if (canExtract && d <= radius) {
          this.completeObjective(obj);
          return;
        }
      } else if (obj.def.type === 'defend') {
        // Start defend automatically once non-defend prerequisite objectives are done or player enters zone
        const prereqReady = this.objectives
          .filter((o) => o.def.requiredBeforeExtract && o.def.type !== 'defend' && o.def.type !== 'boss')
          .every((o) => o.completed);
        if (prereqReady) {
          if (!obj.waveSpawned) {
            obj.waveSpawned = true;
            if (this.director && this.activeMission.spawnEntries?.length) {
              this.camera.getWorldDirection(this._forward);
              this.director.triggerAlarm(
                'PERIMETER BREACHED',
                this.playerPos,
                this._forward,
                this.physics,
                (arch, pos, target) => this.spawnDirectedEnemy(arch, pos, target),
                (text, tone) => this.pushNotification(text, tone)
              );
            } else {
              this.activeMission.enemies
                .filter((e) => e.wave === 1)
                .forEach((e) => {
                  this.spawnEnemy(e.archetype, e.pos, e.patrol);
                  const last = this.enemies[this.enemies.length - 1];
                  last.state = 'ALERT';
                  last.stateTimer = last.searchDuration;
                  last.suspicion = 0.55;
                  last.targetIdentified = false;
                  last.lastKnownPlayer = this.playerPos.clone();
                });
              this.pushNotification('HOLD PERIMETER — HOSTILES INBOUND', 'warn');
            }
          }
          if (d <= radius) {
            const dur = obj.def.duration ?? 25;
            obj.progress = Math.min(1, obj.progress + dt / dur);
            if (obj.progress >= 1) this.completeObjective(obj);
          }
          this.defendProgress = obj.progress;
        }
      } else if (obj.def.type === 'intel' || obj.def.type === 'disable' || obj.def.type === 'activate' || obj.def.type === 'rescue') {
        if (d <= radius + 1.2) {
          this.interactPrompt = `HOLD [${interactKeyLabel}] — ${obj.def.label.toUpperCase()}`;
          if (interacting) {
            obj.progress = Math.min(1, obj.progress + dt * 0.95);
            this.interactProgress = obj.progress;
            if (obj.progress >= 1) {
              this.interactProgress = 0;
              if (this.isTraining) this.trainingInteracted = true;
              this.completeObjective(obj);
            }
          } else {
            obj.progress = Math.max(0, obj.progress - dt * 1.2);
            this.interactProgress = obj.progress;
          }
        }
      }
    }

    // Interactive prompts for terminals, alarm panels, ropes, ziplines, medkits, intel, switches, doors
    if (!this.interactPrompt && this.activeTraversal) {
      this.interactPrompt =
        this.activeTraversal.kind === 'zipline'
          ? `[W/S] SPEED · [SPACE] DETACH`
          : `[W] CLIMB UP · [S] DESCEND · [SPACE] DETACH`;
    }
    if (!this.interactPrompt) {
      for (const ht of this.hackTerminals) {
        if (!ht.hacked && this.playerPos.distanceTo(ht.pos) < 3.2) {
          this.interactPrompt = `PRESS [${interactKeyLabel}] TO ACCESS TERMINAL`;
          break;
        }
      }
    }
    if (!this.interactPrompt) {
      for (const ap of this.alarmPanels) {
        if (ap.state !== 'DISABLED' && this.playerPos.distanceTo(ap.pos) < 3.2) {
          this.interactPrompt =
            ap.state === 'ACTIVE'
              ? `PRESS [${interactKeyLabel}] — DISABLE ACTIVE ALARM`
              : `PRESS [${interactKeyLabel}] — SECURITY ALARM PANEL`;
          break;
        }
      }
    }
    if (!this.interactPrompt) {
      for (const rc of this.ropeClimbs) {
        if (this.playerPos.distanceTo(rc.bottom) < 2.8) {
          this.interactPrompt = `PRESS [${interactKeyLabel}] TO CLIMB ${rc.def.kind.toUpperCase()}`;
          break;
        }
        if (this.playerPos.distanceTo(rc.top) < 3.0) {
          this.interactPrompt = `PRESS [${interactKeyLabel}] TO ATTACH ROPE (RAPPEL)`;
          break;
        }
      }
    }
    if (!this.interactPrompt) {
      for (const zl of this.ziplines) {
        if (this.playerPos.distanceTo(zl.start) < 3.2) {
          this.interactPrompt = `PRESS [${interactKeyLabel}] TO ATTACH ZIPLINE`;
          break;
        }
      }
    }
    if (!this.interactPrompt) {
      for (const pk of this.pickups) {
        if (pk.collected) continue;
        if (this.playerPos.distanceTo(pk.pos) < 3.1) {
          if (pk.type === 'medkit_small') {
            this.interactPrompt = `PRESS [${interactKeyLabel}] — SMALL MEDKIT (+25 HP)`;
            break;
          } else if (pk.type === 'medkit_standard') {
            this.interactPrompt = `PRESS [${interactKeyLabel}] — STANDARD MEDKIT (+50 HP)`;
            break;
          } else if (pk.type === 'medkit_advanced') {
            this.interactPrompt = `PRESS [${interactKeyLabel}] — ADVANCED MEDKIT (+100 HP)`;
            break;
          } else if (pk.type === 'intel_collectible') {
            this.interactPrompt = `PRESS [${interactKeyLabel}] — RECOVER MISSION INTEL`;
            break;
          }
        }
      }
    }
    if (!this.interactPrompt) {
      for (const sw of this.switches) {
        if (sw.cooldown <= 0 && this.playerPos.distanceTo(sw.pos) < 3.1) {
          this.interactPrompt = `PRESS [${interactKeyLabel}] — ACTIVATE RADAR SWITCH`;
          break;
        }
      }
    }
    if (!this.interactPrompt && this.env && this.env.doors.length > 0) {
      for (const door of this.env.doors) {
        if (this.playerPos.distanceTo(door.worldPos) < 3.2) {
          this.interactPrompt = door.open
            ? `PRESS [${interactKeyLabel}] — CLOSE DOOR`
            : `PRESS [${interactKeyLabel}] — OPEN DOOR`;
          break;
        }
      }
    }

    // Pickups (medkits & intel require explicit [E]; ammo/armor/grenades auto-collect on contact)
    for (const pk of this.pickups) {
      if (pk.collected) continue;
      pk.mesh.rotation.y += dt * 2.1;
      pk.mesh.children[0].position.y = 0.36 + Math.sin(this.elapsed * 3.2 + pk.pos.x) * 0.08;
      if (
        pk.type === 'medkit_small' ||
        pk.type === 'medkit_standard' ||
        pk.type === 'medkit_advanced' ||
        pk.type === 'intel_collectible'
      ) {
        continue;
      }
      if (this.playerPos.distanceTo(pk.pos) < 2.2) {
        let used = false;
        if (pk.type === 'health' && this.health < this.maxHealth) {
          this.health = Math.min(this.maxHealth, this.health + 45);
          this.pushNotification('+45 HEALTH RESTORED', 'good');
          used = true;
        } else if (pk.type === 'armor' && this.armor < this.maxArmor) {
          this.armor = Math.min(this.maxArmor, this.armor + 50);
          this.pushNotification('+50 ARMOR EQUIPPED', 'good');
          used = true;
        } else if (pk.type === 'ammo') {
          WEAPON_ORDER.forEach((wid) => {
            const def = WEAPONS[wid];
            this.weaponAmmo[wid].reserve = Math.min(
              def.reserveMax,
              this.weaponAmmo[wid].reserve + Math.round(def.magSize * 1.5)
            );
          });
          this.pushNotification('AMMO RESUPPLIED', 'good');
          used = true;
        } else if (pk.type === 'grenade' && this.grenades < this.maxGrenades) {
          this.grenades = Math.min(this.maxGrenades, this.grenades + 2);
          this.pushNotification('+2 FRAG GRENADES', 'good');
          used = true;
        }
        if (used) {
          pk.collected = true;
          pk.mesh.visible = false;
          this.audio.playPickup();
        }
      }
    }
  }

  private updateParticlesAndTracers(dt: number): void {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vel.y += p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const t = p.life / p.maxLife;
      p.mesh.scale.setScalar(THREE.MathUtils.lerp(p.scaleStart, p.scaleEnd, t));
    }

    for (let i = 0; i < this.tracers.length; i++) {
      const tr = this.tracers[i];
      if (!tr.active) continue;
      tr.life += dt;
      if (tr.life >= tr.maxLife) {
        tr.active = false;
        tr.line.visible = false;
        continue;
      }
      (tr.line.material as THREE.LineBasicMaterial).opacity = 1 - tr.life / tr.maxLife;
    }
  }

  public emitHud(): void {
    const def = WEAPONS[this.currentWeaponId];
    const ammo = this.weaponAmmo[this.currentWeaponId];
    const boss = this.enemies.find((e) => e.archetype === 'boss' && e.alive) ?? null;

    const objSnaps: HudObjectiveSnapshot[] = this.objectives.map((o) => ({
      id: o.def.id,
      label: o.def.label,
      type: o.def.type,
      completed: o.completed,
      active: !o.completed && (o.def.type !== 'extract' || this.allRequiredBeforeExtractDone()),
      progress: o.progress,
      distance: Math.round(this.playerPos.distanceTo(o.pos)),
    }));

    const activeObj = objSnaps.find((o) => o.active) ?? objSnaps.find((o) => !o.completed);
    const compassDeg = (((-this.playerYaw * 180) / Math.PI) % 360 + 360) % 360;

    // Nearest live grenade proximity warning
    let grenadeWarning: GrenadeWarningSnapshot | null = null;
    for (const g of this.activeGrenades) {
      const dist = g.pos.distanceTo(this.playerPos);
      if (dist < 14 && (!grenadeWarning || dist < grenadeWarning.distance)) {
        const dx = g.pos.x - this.playerPos.x;
        const dz = g.pos.z - this.playerPos.z;
        const worldAng = Math.atan2(-dx, -dz);
        grenadeWarning = {
          distance: Math.round(dist * 10) / 10,
          angle: worldAng - this.playerYaw,
          fusePct: Math.max(0, Math.min(1, g.fuse / g.maxFuse)),
        };
      }
    }

    // STRICT MINIMAP ENEMY VISIBILITY RULE:
    // Only display enemies if visually spotted, reported via radio, or detected by active radar scan.
    const minimapEnemies: MinimapEnemy[] = [];
    for (const en of this.enemies) {
      if (!en.alive) continue;
      const dist = Math.hypot(en.pos.x - this.playerPos.x, en.pos.z - this.playerPos.z);
      if (en.targetIdentified && (en.lastHasLos || en.timeSinceSeen < 2.2)) {
        minimapEnemies.push({
          x: en.pos.x,
          z: en.pos.z,
          yaw: en.yaw,
          state: 'spotted',
          isBoss: en.archetype === 'boss',
        });
      } else if (en.radioReportedTimer > 0) {
        minimapEnemies.push({
          x: en.pos.x,
          z: en.pos.z,
          yaw: en.yaw,
          state: 'reported',
          isBoss: en.archetype === 'boss',
        });
      } else if (this.radarScanLeft > 0 && dist <= 52) {
        minimapEnemies.push({
          x: en.pos.x,
          z: en.pos.z,
          yaw: en.yaw,
          state: 'scan',
          isBoss: en.archetype === 'boss',
        });
      }
    }

    // Show uncollected supplies/intel only when reasonably close (or scanned)
    const minimapPickups: MinimapPickup[] = [];
    const pickupRevealDist = this.radarScanLeft > 0 ? 52 : 24;
    for (const pk of this.pickups) {
      if (pk.collected) continue;
      if (this.playerPos.distanceTo(pk.pos) <= pickupRevealDist) {
        const kind: MinimapPickup['kind'] =
          pk.type === 'intel_collectible'
            ? 'intel'
            : pk.type === 'grenade'
              ? 'grenade'
              : pk.type === 'ammo'
                ? 'ammo'
                : pk.type === 'armor'
                  ? 'armor'
                  : 'medkit';
        minimapPickups.push({ x: pk.pos.x, z: pk.pos.z, kind });
      }
    }

    this.callbacks.onHudUpdate({
      missionId: this.activeMission.id,
      missionTitle: this.activeMission.title,
      health: Math.round(this.health),
      maxHealth: this.maxHealth,
      armor: Math.round(this.armor),
      maxArmor: this.maxArmor,
      stamina: Math.round(this.stamina),
      weaponId: this.currentWeaponId,
      weaponName: def.name,
      weaponCode: def.code,
      ammoInMag: ammo.mag,
      magSize: def.magSize,
      ammoReserve: ammo.reserve,
      grenades: this.grenades,
      maxGrenades: this.maxGrenades,
      grenadeCharging: this.grenadeCharging,
      grenadeCharge: this.grenadeCharge,
      grenadeWarning,
      medkitsSmall: this.medkitsSmall,
      medkitsStandard: this.medkitsStandard,
      medkitsAdvanced: this.medkitsAdvanced,
      healing: this.healing,
      healProgress: this.healing ? 1 - Math.max(0, this.healTimer / this.healDuration) : 0,
      healLabel: this.healLabel,
      inspecting: this.inspecting,
      reloading: this.reloading,
      reloadProgress: this.reloading ? 1 - Math.max(0, this.reloadTimer / def.reloadTime) : 0,
      ads: this.ads,
      sniperScope: this.ads && this.currentWeaponId === 'sniper',
      crouching: this.crouching,
      sprinting: this.sprinting,
      pointerLocked: this.pointerLocked,
      timer: this.missionTimer,
      kills: this.kills,
      headshots: this.headshots,
      enemiesRemaining: this.enemies.filter((e) => e.alive).length,
      score: this.score,
      intelCollected: this.intelCollected,
      intelTotal: this.intelTotal,
      radarScanActive: this.radarScanLeft > 0,
      radarScanLeft: Math.ceil(this.radarScanLeft),
      radarScanCooldown: Math.ceil(this.radarScanCooldown),
      minimapZoom: this.minimapZoomLevels[this.minimapZoomIdx],
      minimap: {
        bounds: this.activeMission.bounds,
        playerX: this.playerPos.x,
        playerZ: this.playerPos.z,
        playerYaw: this.playerYaw,
        buildings: this.staticMinimapBuildings,
        roads: this.staticMinimapRoads,
        objectives: this.objectives.map((o) => ({
          x: o.pos.x,
          z: o.pos.z,
          type: o.def.type,
          completed: o.completed,
          active: !o.completed && (o.def.type !== 'extract' || this.allRequiredBeforeExtractDone()),
        })),
        enemies: minimapEnemies,
        pickups: minimapPickups,
        grenades: this.activeGrenades.map((g) => ({ x: g.pos.x, z: g.pos.z })),
        radarScanProgress:
          this.radarScanLeft > 0 ? 1 - (this.radarScanLeft % 2.3) / 2.3 : 0,
        deployment:
          !this.isTraining && !this.isFiringRange
            ? {
                x: this.deploymentPos.x,
                z: this.deploymentPos.z,
                reached: this.operationStage !== 'deploying',
              }
            : undefined,
      },
      compassDeg: Math.round(compassDeg),
      spreadPx: this.ads ? 4 : Math.round(def.spreadHip * 420 + (this.sprinting ? 14 : 0)),
      hitMarker: this.hitMarker,
      hitMarkerKill: this.hitMarkerKill,
      hitMarkerHeadshot: this.hitMarkerHeadshot,
      damageFlash: this.damageFlash,
      damageAngle: this.damageAngle,
      interactPrompt: this.interactPrompt,
      interactProgress: this.interactProgress,
      objectives: objSnaps,
      activeObjectiveText: this.isFiringRange
        ? 'Test weapons, optics, NVG & gadgets'
        : this.operationStage === 'deploying'
          ? 'Reach the Operation Zone'
          : activeObj
            ? activeObj.label
            : 'Proceed to extraction',
      activeObjectiveDist: this.isFiringRange
        ? 0
        : this.operationStage === 'deploying'
          ? Math.round(Math.hypot(this.playerPos.x - this.deploymentPos.x, this.playerPos.z - this.deploymentPos.z))
          : activeObj
            ? activeObj.distance
            : 0,
      bossName: boss ? 'COMMANDER VEX' : null,
      bossHp: boss ? Math.max(0, Math.round(boss.hp)) : 0,
      bossMaxHp: boss ? boss.maxHp : 1,
      notifications: [...this.notifications],
      defendProgress: this.defendProgress,
      checkpointActive: this.checkpointActive,
      alarmActive: Boolean(this.director?.alarmActive) || this.facilityAlarmState === 'ACTIVE',
      alarmState: this.facilityAlarmState,
      ...this.computeStealthStatus(),
      activeHack: this.activeHack,
      activeAlarmPanel: this.activeAlarmPanel,
      traversal: this.activeTraversal
        ? {
            active: true,
            kind: this.activeTraversal.kind,
            label: this.activeTraversal.label,
            progress: this.activeTraversal.progress,
          }
        : null,
      contextHint: this.computeContextHint(),
      training: this.isTraining ? this.computeTrainingSnapshot() : null,
      operationStage: this.operationStage,
      operationBanner: this.operationBanner
        ? { title: this.operationBanner.title, subtitle: this.operationBanner.subtitle }
        : null,
      activeRadio: this.activeRadio
        ? {
            id: this.activeRadio.id,
            speaker: this.activeRadio.speaker,
            callsign: this.activeRadio.callsign,
            text: this.activeRadio.text,
            active: this.activeRadio.active,
          }
        : null,
      pttTransmitting: this.pttTransmitting,
      extractionProgress:
        this.operationStage === 'extracting'
          ? Math.min(1, this.extractionTimer / this.extractionDuration)
          : 0,
      cinematic: this.heliDirector?.getSnapshot() ?? null,
      recap: this.activeRecapHud,
      nvgActive: this.nvgActive,
      nvgBattery: Math.round(this.nvgBattery),
      suppressed: !this.isTraining && this.loadout.suppressor,
      difficultyLabel: DIFFICULTY_CONFIGS[this.difficulty].label,
      isFiringRange: this.isFiringRange,
      muted: this.audio.isMuted(),
    });
  }

  private computeContextHint(): string | null {
    if (!this.settings.showControlHints || this.mode !== 'playing') return null;
    const b = this.settings.keyBindings;
    const k = (a: keyof typeof b) => formatKeyLabel(b[a]);

    if (this.interactPrompt) return null; // Avoid duplicating active prompt

    const def = WEAPONS[this.currentWeaponId];
    const ammo = this.weaponAmmo[this.currentWeaponId];
    const totalMedkits = this.medkitsSmall + this.medkitsStandard + this.medkitsAdvanced;

    if (this.health <= 65 && totalMedkits > 0 && !this.healing) {
      return `Press [${k('heal')}] to Use Medical Kit`;
    }
    if (!this.reloading && ammo.reserve > 0 && ammo.mag <= Math.max(2, Math.floor(def.magSize * 0.25))) {
      return `Press [${k('reload')}] to Reload Weapon`;
    }
    if (this.isTraining) {
      const tr = this.computeTrainingSnapshot();
      const active = tr.steps.find((s) => s.active);
      if (active) return active.instruction;
      return null;
    }
    const inCombat = this.enemies.some((e) => e.alive && (e.state === 'COMBAT' || e.state === 'ALERT'));
    if (inCombat && this.grenades > 0 && this.grenadeThrownCount === 0 && !this.grenadeCharging) {
      return `Hold [${k('grenade')}] and Release to Throw Grenade`;
    }
    return null;
  }

  private computeTrainingSnapshot(): TrainingProgressSnapshot {
    const b = this.settings.keyBindings;
    const k = (a: keyof typeof b) => formatKeyLabel(b[a]);

    const moveDone = this.trainingMoveDirs.size >= 4;
    const lookDone = this.trainingLookAccum >= 180;
    const sprintDone = this.trainingSprinted;
    const jumpCrouchDone = this.trainingJumped && this.trainingCrouched;
    const weaponDone = this.trainingAimed && this.trainingFired && this.trainingReloaded;
    const grenadeDone = this.trainingGrenadeThrown;

    // Safely dip player HP to 70% once they reach the Health drill so medkit healing works
    if (
      moveDone &&
      lookDone &&
      sprintDone &&
      jumpCrouchDone &&
      weaponDone &&
      grenadeDone &&
      !this.trainingHealed &&
      !this.trainingHealthDipped &&
      this.health > 85
    ) {
      this.trainingHealthDipped = true;
      this.health = 70;
      if (this.medkitsSmall === 0 && this.medkitsStandard === 0 && this.medkitsAdvanced === 0) {
        this.medkitsSmall = 1;
      }
      this.pushNotification(`HEALTH DRILL: PRESS [${k('heal')}] TO HEAL`, 'warn');
    }

    const healthDone = this.trainingHealed;
    const interactDone = this.trainingInteracted;

    const raw: { id: TrainingStepId; title: string; instruction: string; completed: boolean; detail?: string }[] = [
      {
        id: 'movement',
        title: 'Movement Training',
        instruction: `Use ${k('forward')}, ${k('left')}, ${k('backward')}, ${k('right')} to move in all directions`,
        completed: moveDone,
        detail: `${this.trainingMoveDirs.size}/4 directions`,
      },
      {
        id: 'camera',
        title: 'Camera Training',
        instruction: 'Click viewport and move mouse to look around',
        completed: lookDone,
      },
      {
        id: 'sprint',
        title: 'Sprint Training',
        instruction: `Hold ${k('sprint')} while moving forward (${k('forward')})`,
        completed: sprintDone,
      },
      {
        id: 'jump_crouch',
        title: 'Jump & Crouch',
        instruction: `Press ${k('jump')} to jump and hold ${k('crouch')} to crouch`,
        completed: jumpCrouchDone,
        detail: `${this.trainingJumped ? 'Jump ✓' : 'Jump'} · ${this.trainingCrouched ? 'Crouch ✓' : 'Crouch'}`,
      },
      {
        id: 'weapon',
        title: 'Weapon Control',
        instruction: `Aim (RMB), shoot range targets (LMB), then reload (${k('reload')})`,
        completed: weaponDone,
        detail: `${this.trainingAimed ? 'Aim ✓' : 'Aim'} · ${this.trainingFired ? 'Fire ✓' : 'Fire'} · ${this.trainingReloaded ? 'Reload ✓' : 'Reload'}`,
      },
      {
        id: 'grenade',
        title: 'Grenade Training',
        instruction: `Hold ${k('grenade')} to aim arc and release to throw grenade`,
        completed: grenadeDone,
      },
      {
        id: 'health',
        title: 'Medical Training',
        instruction: `Press ${k('heal')} to apply a medical kit and restore HP`,
        completed: healthDone,
      },
      {
        id: 'interaction',
        title: 'Interaction Training',
        instruction: `Press ${k('interact')} to open the field house door, collect intel, or flip a switch`,
        completed: interactDone,
      },
    ];

    const firstIncompleteIdx = raw.findIndex((s) => !s.completed);
    const steps: TrainingStepSnapshot[] = raw.map((s, idx) => ({
      ...s,
      active: idx === firstIncompleteIdx,
    }));
    const completedCount = steps.filter((s) => s.completed).length;
    const allCompleted = completedCount === steps.length;

    if (allCompleted && !this.trainingNotifiedDone) {
      this.trainingNotifiedDone = true;
      this.audio.playMissionComplete();
      this.pushNotification('TRAINING COMPLETED — READY FOR CAMPAIGN', 'good');
    }

    return {
      steps,
      completedCount,
      totalSteps: steps.length,
      allCompleted,
    };
  }

  private computeStealthStatus(): {
    stealthStatus: 'CLEAR' | 'SUSPICIOUS' | 'ALERT' | 'COMBAT';
    alertedCount: number;
  } {
    let hasCombat = false;
    let hasAlert = false;
    let hasSuspicious = false;
    let alertedCount = 0;

    for (const en of this.enemies) {
      if (!en.alive) continue;
      if (
        en.state === 'COMBAT' ||
        en.state === 'TAKE_COVER' ||
        en.state === 'REPOSITION' ||
        en.state === 'DETECTED'
      ) {
        hasCombat = true;
        alertedCount++;
      } else if (en.state === 'ALERT' || en.state === 'SEARCH') {
        hasAlert = true;
        alertedCount++;
      } else if (en.state === 'SUSPICIOUS') {
        hasSuspicious = true;
      }
    }

    const stealthStatus = hasCombat
      ? 'COMBAT'
      : hasAlert
        ? 'ALERT'
        : hasSuspicious
          ? 'SUSPICIOUS'
          : 'CLEAR';
    return { stealthStatus, alertedCount };
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    if (this.orientationTimer !== null) {
      window.clearTimeout(this.orientationTimer);
      this.orientationTimer = null;
    }
    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('orientationchange', this.boundOrientationChange);
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('mousemove', this.boundMouseMove);
    window.removeEventListener('mousedown', this.boundMouseDown);
    window.removeEventListener('mouseup', this.boundMouseUp);
    window.removeEventListener('wheel', this.boundWheel);
    window.removeEventListener('blur', this.boundBlur);
    document.removeEventListener('visibilitychange', this.boundVisibilityChange);
    document.removeEventListener('pointerlockchange', this.boundPointerLockChange);
    this.exitLock();
    this.clearRangeTargets();
    this.clearSpecOps();
    if (this.menuScene) this.menuScene.dispose();
    if (this.heliDirector) this.heliDirector.dispose();
    if (this.recapDirector) this.recapDirector.stop();
    if (this.wildlife) this.wildlife.dispose();
    if (this.director) this.director.dispose();
    if (this.env) this.env.dispose();
    this.tex?.dispose();
    this.physics.dispose();
    this.audio.dispose();
    this.trajDots.forEach((d) => {
      this.scene.remove(d);
    });
    if (this.trajDots[0]) {
      this.trajDots[0].geometry.dispose();
      (this.trajDots[0].material as THREE.Material).dispose();
    }
    this.particleGeo.dispose();
    this.renderer?.dispose();
  }
}
