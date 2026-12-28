import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FarmAudio } from './audio';
import {
  AnimalRig,
  BarnRig,
  createBarnComplex,
  createChicken,
  createChickenCoop,
  createCropMesh,
  createSheep,
  createTractor,
  createWaterWell,
  createWindmill,
  CropRig,
  WindmillRig,
} from './farmModels';
import {
  createBarnWoodTexture,
  createContactShadowTexture,
  createMeadowTexture,
  createPathTexture,
  createSkyTexture,
  createSoilTexture,
  createTimberTexture,
} from './textures';
import {
  ActiveBuff,
  COOP_COST,
  createInitialSaveState,
  CROP_MAP,
  CropId,
  FarmSaveState,
  FloatingFeedback,
  getBarnSellMultiplier,
  getBarnUpgradeCost,
  getChickenCost,
  getPlotCost,
  getXpForLevel,
  GRID_SIZE,
  HudSnapshot,
  loadFarmSave,
  MAX_BARN_LEVEL,
  MAX_CHICKENS,
  MealId,
  PLOT_COUNT,
  PRODUCE_LABELS,
  ProduceId,
  RECIPE_MAP,
  saveFarmState,
  SPRINKLER_COST,
  TimePreset,
  ToolId,
  WeatherMode,
} from './types';

interface PlotRuntime {
  index: number;
  x: number;
  z: number;
  owned: boolean;
  cropId: CropId | null;
  progress: number;
  watered: boolean;
  ownedGroup: THREE.Group;
  unownedGroup: THREE.Group;
  soilMesh: THREE.Mesh;
  soilMat: THREE.MeshStandardMaterial;
  hitProxy: THREE.Mesh;
  cropRig: CropRig | null;
  phaseOffset: number;
}

interface EggRuntime {
  id: number;
  mesh: THREE.Mesh;
  hitProxy: THREE.Mesh;
  golden: boolean;
  bobOffset: number;
}

interface AnimalRuntime {
  rig: AnimalRig;
  homeX: number;
  homeZ: number;
  radius: number;
  targetX: number;
  targetZ: number;
  waitTimer: number;
  speed: number;
  phase: number;
  isChicken: boolean;
}

interface Particle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  size: number;
  color: THREE.Color;
  gravity: number;
}

interface TimeConfig {
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogColor: string;
  fogDensity: number;
  sunColor: string;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  stars: boolean;
  lanternIntensity: number;
  windowEmissive: number;
  fireflies: boolean;
}

const TIME_PRESETS: Record<TimePreset, TimeConfig> = {
  manha: {
    skyTop: '#2c7cc4',
    skyMid: '#7cb9e8',
    skyHorizon: '#e9f2f7',
    fogColor: '#c9dfed',
    fogDensity: 0.0082,
    sunColor: '#fff5df',
    sunIntensity: 2.55,
    sunPos: [34, 48, 28],
    hemiSky: '#a8d5ff',
    hemiGround: '#526b36',
    hemiIntensity: 1.12,
    stars: false,
    lanternIntensity: 0,
    windowEmissive: 0.0,
    fireflies: false,
  },
  tarde: {
    skyTop: '#2c4c78',
    skyMid: '#9a7180',
    skyHorizon: '#f5b06e',
    fogColor: '#dfa170',
    fogDensity: 0.009,
    sunColor: '#ffc882',
    sunIntensity: 2.7,
    sunPos: [-42, 24, 30],
    hemiSky: '#9ab7dc',
    hemiGround: '#61482c',
    hemiIntensity: 0.96,
    stars: false,
    lanternIntensity: 2.2,
    windowEmissive: 1.1,
    fireflies: true,
  },
  noite: {
    skyTop: '#070d1c',
    skyMid: '#13223e',
    skyHorizon: '#223659',
    fogColor: '#111d33',
    fogDensity: 0.011,
    sunColor: '#9ec5fe',
    sunIntensity: 0.85,
    sunPos: [26, 38, -28],
    hemiSky: '#37548a',
    hemiGround: '#141e18',
    hemiIntensity: 0.65,
    stars: true,
    lanternIntensity: 6.5,
    windowEmissive: 2.5,
    fireflies: true,
  },
};

const MAX_PARTICLES = 160;
const RAIN_COUNT = 260;
const FIREFLY_COUNT = 28;
const PLOT_SPACING = 3.05;
const FIELD_ORIGIN_X = -1.5;
const FIELD_ORIGIN_Z = 2.0;

// Reusable module-scope temporaries
const _dummy = new THREE.Object3D();
const _projVec = new THREE.Vector3();
const _colorTmp = new THREE.Color();

export interface FarmEngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onContextLost: (lost: boolean) => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class FarmEngine {
  private container: HTMLElement;
  private callbacks: FarmEngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private skyMesh: THREE.Mesh;
  private skyTextures: Record<TimePreset, THREE.CanvasTexture>;
  private envTexture: THREE.Texture | null = null;

  private soilDryEmptyTex: THREE.CanvasTexture;
  private soilDryTilledTex: THREE.CanvasTexture;
  private soilWetTilledTex: THREE.CanvasTexture;
  private contactShadowTex: THREE.CanvasTexture;

  private audio = new FarmAudio();
  private save: FarmSaveState;
  private saveDirty = false;
  private saveTimer = 0;

  private started = false;
  private activeTool: ToolId = 'trigo';
  private timePreset: TimePreset = 'manha';
  private weather: WeatherMode = 'sol';
  private rainAutoTimer = 0;
  private activeBuff: ActiveBuff | null = null;

  private barn!: BarnRig;
  private windmill!: WindmillRig;
  private coopBuiltGroup!: THREE.Group;
  private coopLotGroup!: THREE.Group;
  private coopHitProxy!: THREE.Mesh;
  private sprinklerGroup!: THREE.Group;
  private sprinklerHead!: THREE.Group;
  private hoverRing!: THREE.Mesh;
  private guideRing!: THREE.Mesh;
  private pondMesh!: THREE.Mesh;
  private clouds: THREE.Group[] = [];

  private plots: PlotRuntime[] = [];
  private plotProxies: THREE.Mesh[] = [];
  private chickens: AnimalRuntime[] = [];
  private sheep: AnimalRuntime[] = [];
  private eggs: EggRuntime[] = [];
  private eggProxies: THREE.Mesh[] = [];
  private eggSpawnTimer = 6;
  private nextEggId = 1;
  private coopOrigin = { x: 11.2, z: 3.4 };

  // Particles, rain & fireflies
  private particles: Particle[] = [];
  private particleMesh: THREE.InstancedMesh;
  private particleCursor = 0;
  private rainMesh: THREE.InstancedMesh;
  private rainPositions: Array<{ x: number; y: number; z: number; s: number }> = [];
  private fireflyMesh: THREE.InstancedMesh;
  private fireflySeeds: Array<{ x: number; y: number; z: number; ph: number }> = [];

  // Input / Raycasting
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private hoveredPlotIndex: number | null = null;
  private isPointerDown = false;
  private pointerDownPos = { x: 0, y: 0 };
  private dayClock = 0;
  private elapsed = 0;

  private noticeText: string | null = null;
  private noticeTimer = 0;
  private feedbacks: Array<FloatingFeedback & { ttl: number }> = [];
  private nextFeedbackId = 1;

  private rafId = 0;
  private lastFrameTime = 0;
  private hudEmitAccum = 0;
  private lastHoverCheck = 0;
  private disposed = false;

  private resizeObserver: ResizeObserver;
  private boundPointerDown: (e: PointerEvent) => void;
  private boundPointerMove: (e: PointerEvent) => void;
  private boundPointerUp: () => void;
  private boundContextLost: (e: Event) => void;
  private boundContextRestored: () => void;

  constructor(container: HTMLElement, callbacks: FarmEngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.save = loadFarmSave();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(46, width / height, 0.5, 420);
    this.camera.position.set(22, 19, 25);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0.5, 1.0, 0.0);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 11;
    this.controls.maxDistance = 48;
    this.controls.minPolarAngle = 0.35;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.14;
    this.controls.autoRotate = !this.isSoftwareGl;
    this.controls.autoRotateSpeed = 0.45;
    this.controls.update();

    this.hemiLight = new THREE.HemisphereLight(0xa8d5ff, 0x526b36, 1.12);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff5df, 2.55);
    this.sunLight.position.set(34, 48, 28);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 120;
    const sd = 26;
    this.sunLight.shadow.camera.left = -sd;
    this.sunLight.shadow.camera.right = sd;
    this.sunLight.shadow.camera.top = sd;
    this.sunLight.shadow.camera.bottom = -sd;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0xcfe4ff, 0.45);
    this.rimLight.position.set(-28, 18, -32);
    this.scene.add(this.rimLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.soilDryEmptyTex = createSoilTexture(false, false, maxAniso);
    this.soilDryTilledTex = createSoilTexture(false, true, maxAniso);
    this.soilWetTilledTex = createSoilTexture(true, true, maxAniso);
    this.contactShadowTex = createContactShadowTexture();

    this.skyTextures = {
      manha: createSkyTexture(TIME_PRESETS.manha.skyTop, TIME_PRESETS.manha.skyMid, TIME_PRESETS.manha.skyHorizon, false),
      tarde: createSkyTexture(TIME_PRESETS.tarde.skyTop, TIME_PRESETS.tarde.skyMid, TIME_PRESETS.tarde.skyHorizon, false),
      noite: createSkyTexture(TIME_PRESETS.noite.skyTop, TIME_PRESETS.noite.skyMid, TIME_PRESETS.noite.skyHorizon, true),
    };
    this.skyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(210, 24, 16),
      new THREE.MeshBasicMaterial({
        map: this.skyTextures.manha,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      })
    );
    this.scene.add(this.skyMesh);

    this.buildWorld(maxAniso);

    // Particle pool
    const pGeo = new THREE.IcosahedronGeometry(0.18, 0);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, MAX_PARTICLES);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
        size: 1,
        color: new THREE.Color(0xffffff),
        gravity: 9,
      });
      _dummy.position.set(0, -100, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, _colorTmp.setHex(0xffffff));
    }
    this.scene.add(this.particleMesh);

    // Rain InstancedMesh
    const rainGeo = new THREE.BoxGeometry(0.04, 0.85, 0.04);
    const rainMat = new THREE.MeshBasicMaterial({ color: 0xcbe8ff, transparent: true, opacity: 0.52 });
    this.rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, RAIN_COUNT);
    this.rainMesh.frustumCulled = false;
    this.rainMesh.visible = false;
    for (let i = 0; i < RAIN_COUNT; i++) {
      this.rainPositions.push({
        x: (Math.random() - 0.5) * 44,
        y: Math.random() * 24,
        z: (Math.random() - 0.5) * 44,
        s: 0.8 + Math.random() * 0.45,
      });
    }
    this.scene.add(this.rainMesh);

    // Fireflies InstancedMesh
    const ffGeo = new THREE.SphereGeometry(0.09, 6, 6);
    const ffMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    this.fireflyMesh = new THREE.InstancedMesh(ffGeo, ffMat, FIREFLY_COUNT);
    this.fireflyMesh.frustumCulled = false;
    this.fireflyMesh.visible = false;
    for (let i = 0; i < FIREFLY_COUNT; i++) {
      this.fireflySeeds.push({
        x: (Math.random() - 0.5) * 30,
        y: 1.0 + Math.random() * 2.8,
        z: (Math.random() - 0.5) * 26,
        ph: Math.random() * Math.PI * 2,
      });
    }
    this.scene.add(this.fireflyMesh);

    this.applyTimePreset(this.timePreset);
    this.syncWorldToSave();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.boundPointerDown = (e: PointerEvent) => this.handlePointerDown(e);
    this.boundPointerMove = (e: PointerEvent) => this.handlePointerMove(e);
    this.boundPointerUp = () => this.handlePointerUp();
    this.boundContextLost = (e: Event) => {
      e.preventDefault();
      this.callbacks.onContextLost(true);
    };
    this.boundContextRestored = () => {
      this.callbacks.onContextLost(false);
    };

    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.boundPointerDown);
    canvas.addEventListener('pointermove', this.boundPointerMove);
    window.addEventListener('pointerup', this.boundPointerUp);
    canvas.addEventListener('webglcontextlost', this.boundContextLost);
    canvas.addEventListener('webglcontextrestored', this.boundContextRestored);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.lastFrameTime = performance.now();
    this.emitHud();
    this.scheduleNextFrame();
  }

  private buildWorld(maxAniso: number): void {
    const meadowTex = createMeadowTexture(maxAniso);
    const barnWoodTex = createBarnWoodTexture(maxAniso);
    const timberTex = createTimberTexture(maxAniso);
    const pathTex = createPathTexture(maxAniso);

    // 1. Undulating valley terrain
    const groundGeo = new THREE.PlaneGeometry(240, 240, 72, 72);
    groundGeo.rotateX(-Math.PI / 2);
    const pos = groundGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const dist = Math.hypot(x, z);
      let y = 0;
      if (dist > 22) {
        const blend = Math.min(1, (dist - 22) / 38);
        y =
          blend *
          (Math.sin(x * 0.05) * Math.cos(z * 0.048) * 5.2 +
            Math.max(0, (dist - 36) * 0.12));
      }
      const pondDist = Math.hypot(x + 15, z - 7);
      if (pondDist < 7.5) {
        const d = Math.cos((pondDist / 7.5) * (Math.PI / 2));
        y = -d * 0.75;
      }
      pos.setY(i, y);
    }
    groundGeo.computeVertexNormals();
    const ground = new THREE.Mesh(
      groundGeo,
      new THREE.MeshStandardMaterial({ map: meadowTex, roughness: 0.94, metalness: 0.02 })
    );
    ground.receiveShadow = true;
    this.scene.add(ground);

    // 2. Cobblestone walkways
    const pathMat = new THREE.MeshStandardMaterial({
      map: pathTex,
      roughness: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const mainPath = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 16.5), pathMat);
    mainPath.rotation.x = -Math.PI / 2;
    mainPath.position.set(FIELD_ORIGIN_X, 0.03, -4.8);
    mainPath.receiveShadow = true;
    this.scene.add(mainPath);

    const crossPath = new THREE.Mesh(new THREE.PlaneGeometry(20, 2.5), pathMat);
    crossPath.rotation.x = -Math.PI / 2;
    crossPath.position.set(2.0, 0.025, -5.2);
    crossPath.receiveShadow = true;
    this.scene.add(crossPath);

    // 3. Shimmering Pond + lily pads + dock
    const pondGeo = new THREE.CircleGeometry(6.6, 28);
    pondGeo.rotateX(-Math.PI / 2);
    this.pondMesh = new THREE.Mesh(
      pondGeo,
      new THREE.MeshPhysicalMaterial({
        color: 0x257da3,
        roughness: 0.14,
        metalness: 0.25,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        transparent: true,
        opacity: 0.9,
      })
    );
    this.pondMesh.position.set(-15, -0.14, 7);
    this.scene.add(this.pondMesh);

    const lilyMat = new THREE.MeshStandardMaterial({ color: 0x3f8f3d, roughness: 0.72 });
    const lilyGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.05, 10, 1, false, 0.2, Math.PI * 1.85);
    for (const [lx, lz, sc] of [
      [-13.5, 6.2, 1.0],
      [-16.4, 8.1, 0.85],
      [-14.8, 9.2, 1.15],
      [-12.6, 8.4, 0.75],
    ]) {
      const pad = new THREE.Mesh(lilyGeo, lilyMat);
      pad.position.set(lx, -0.1, lz);
      pad.scale.setScalar(sc);
      pad.rotation.y = lx * 2;
      this.scene.add(pad);
    }

    const dockMat = new THREE.MeshStandardMaterial({ map: timberTex, roughness: 0.82 });
    const dock = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.22, 1.65), dockMat);
    dock.position.set(-9.4, 0.16, 6.8);
    dock.castShadow = true;
    dock.receiveShadow = true;
    this.scene.add(dock);

    // 4. Static scenic landmarks (Barn/Silo, Windmill, Tractor, Well)
    this.barn = createBarnComplex(barnWoodTex, this.contactShadowTex);
    this.barn.group.position.set(-1.5, 0, -11.5);
    this.scene.add(this.barn.group);

    this.windmill = createWindmill(timberTex, this.contactShadowTex);
    this.windmill.group.position.set(-15.5, 0, -8.5);
    this.windmill.group.rotation.y = 0.45;
    this.scene.add(this.windmill.group);

    const tractor = createTractor(this.contactShadowTex);
    tractor.position.set(-10.2, 0, -3.5);
    tractor.rotation.y = 1.15;
    this.scene.add(tractor);

    const well = createWaterWell(timberTex);
    well.position.set(8.6, 0, -5.2);
    this.scene.add(well);

    // Golden Hay Bales beside barn
    const hayMat = new THREE.MeshStandardMaterial({ color: 0xd9b04c, roughness: 0.92 });
    const hayGeo = new THREE.CylinderGeometry(0.68, 0.68, 1.45, 14);
    hayGeo.rotateZ(Math.PI / 2);
    for (const [hx, hy, hz, rot] of [
      [-8.5, 0.68, -11.2, 0.15],
      [-9.9, 0.68, -10.8, 0.42],
      [-9.2, 1.82, -11.0, 0.28],
      [7.4, 0.68, -10.5, -0.3],
    ]) {
      const bale = new THREE.Mesh(hayGeo, hayMat);
      bale.position.set(hx, hy, hz);
      bale.rotation.y = rot;
      bale.castShadow = true;
      bale.receiveShadow = true;
      this.scene.add(bale);
    }

    // Back perimeter ranch fences
    this.addFenceToGroup(this.scene, timberTex, -21, -16, 21, -16);
    this.addFenceToGroup(this.scene, timberTex, -21, -16, -21, -4);
    this.addFenceToGroup(this.scene, timberTex, 21, -16, 21, 14);

    // 5. Buildable Chicken Coop (starts unbuilt: stake marker outline -> full fenced coop when bought!)
    this.coopBuiltGroup = new THREE.Group();
    const coop = createChickenCoop(timberTex);
    coop.position.set(this.coopOrigin.x + 1.4, 0, this.coopOrigin.z - 2.6);
    coop.rotation.y = -0.35;
    this.coopBuiltGroup.add(coop);
    this.addFenceToGroup(this.coopBuiltGroup, timberTex, 7.6, 0.5, 15.2, 0.5);
    this.addFenceToGroup(this.coopBuiltGroup, timberTex, 15.2, 0.5, 15.2, 7.2);
    this.addFenceToGroup(this.coopBuiltGroup, timberTex, 7.6, 7.2, 15.2, 7.2);
    this.addFenceToGroup(this.coopBuiltGroup, timberTex, 7.6, 0.5, 7.6, 7.2);
    this.coopBuiltGroup.visible = false;
    this.scene.add(this.coopBuiltGroup);

    // Unbuilt coop placeholder marker (corner stakes + subtle outline pad)
    this.coopLotGroup = new THREE.Group();
    const stakeMat = new THREE.MeshStandardMaterial({ color: 0x9c6e44, roughness: 0.9 });
    const stakeGeo = new THREE.CylinderGeometry(0.08, 0.1, 0.72, 6);
    for (const [sx, sz] of [
      [7.8, 0.7],
      [15.0, 0.7],
      [15.0, 7.0],
      [7.8, 7.0],
    ]) {
      const st = new THREE.Mesh(stakeGeo, stakeMat);
      st.position.set(sx, 0.36, sz);
      this.coopLotGroup.add(st);
    }
    const coopOutline = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 6.4),
      new THREE.MeshBasicMaterial({
        color: 0xfde68a,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    coopOutline.rotation.x = -Math.PI / 2;
    coopOutline.position.set(11.4, 0.04, 3.85);
    this.coopLotGroup.add(coopOutline);
    this.scene.add(this.coopLotGroup);

    this.coopHitProxy = new THREE.Mesh(
      new THREE.BoxGeometry(7.4, 1.5, 6.6),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.coopHitProxy.position.set(11.4, 0.75, 3.85);
    this.coopHitProxy.userData.isCoopLot = true;
    this.scene.add(this.coopHitProxy);

    // 6. 4x4 Interactive Plots (start unowned — corner stakes -> full wooden raised beds when bought!)
    const woodFrameMat = new THREE.MeshStandardMaterial({ map: timberTex, roughness: 0.84 });
    const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
    const plotStakeGeo = new THREE.CylinderGeometry(0.065, 0.08, 0.42, 6);
    const halfSpan = ((GRID_SIZE - 1) * PLOT_SPACING) / 2;

    for (let i = 0; i < PLOT_COUNT; i++) {
      const col = i % GRID_SIZE;
      const row = Math.floor(i / GRID_SIZE);
      const px = FIELD_ORIGIN_X + col * PLOT_SPACING - halfSpan;
      const pz = FIELD_ORIGIN_Z + row * PLOT_SPACING - halfSpan;

      // Owned wooden bed + soil mesh
      const ownedGroup = new THREE.Group();
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.24, 2.68), woodFrameMat);
      frame.position.set(px, 0.12, pz);
      frame.castShadow = true;
      frame.receiveShadow = true;
      ownedGroup.add(frame);

      const soilMat = new THREE.MeshStandardMaterial({
        map: this.soilDryEmptyTex,
        roughness: 0.92,
        metalness: 0.0,
      });
      const soilMesh = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.16, 2.38), soilMat);
      soilMesh.position.set(px, 0.21, pz);
      soilMesh.receiveShadow = true;
      ownedGroup.add(soilMesh);
      ownedGroup.visible = false;
      this.scene.add(ownedGroup);

      // Unowned corner-stake plot lot
      const unownedGroup = new THREE.Group();
      for (const ox of [-1.18, 1.18]) {
        for (const oz of [-1.18, 1.18]) {
          const s = new THREE.Mesh(plotStakeGeo, stakeMat);
          s.position.set(px + ox, 0.2, pz + oz);
          unownedGroup.add(s);
        }
      }
      const lotPad = new THREE.Mesh(
        new THREE.PlaneGeometry(2.42, 2.42),
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.09,
          depthWrite: false,
        })
      );
      lotPad.rotation.x = -Math.PI / 2;
      lotPad.position.set(px, 0.04, pz);
      unownedGroup.add(lotPad);
      this.scene.add(unownedGroup);

      const hitProxy = new THREE.Mesh(new THREE.BoxGeometry(2.68, 1.35, 2.68), proxyMat);
      hitProxy.position.set(px, 0.65, pz);
      hitProxy.userData.plotIndex = i;
      this.scene.add(hitProxy);
      this.plotProxies.push(hitProxy);

      this.plots.push({
        index: i,
        x: px,
        z: pz,
        owned: false,
        cropId: null,
        progress: 0,
        watered: false,
        ownedGroup,
        unownedGroup,
        soilMesh,
        soilMat,
        hitProxy,
        cropRig: null,
        phaseOffset: i * 0.72,
      });
    }

    // Sprinkler
    this.sprinklerGroup = new THREE.Group();
    this.sprinklerGroup.position.set(FIELD_ORIGIN_X, 0.02, FIELD_ORIGIN_Z);
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a02c, metalness: 0.92, roughness: 0.22 });
    const spBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.4, 12), brassMat);
    spBase.position.y = 0.2;
    const spStem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.15, 10), brassMat);
    spStem.position.y = 0.78;
    this.sprinklerHead = new THREE.Group();
    this.sprinklerHead.position.y = 1.35;
    this.sprinklerHead.add(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.09, 0.12), brassMat));
    this.sprinklerGroup.add(spBase, spStem, this.sprinklerHead);
    this.sprinklerGroup.visible = false;
    this.scene.add(this.sprinklerGroup);

    // Hover ring
    const ringGeo = new THREE.RingGeometry(1.32, 1.54, 4);
    ringGeo.rotateX(-Math.PI / 2);
    ringGeo.rotateY(Math.PI / 4);
    this.hoverRing = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    );
    this.hoverRing.position.set(0, 0.36, 0);
    this.hoverRing.visible = false;
    this.scene.add(this.hoverRing);

    // Tutorial target beacon ring
    const guideGeo = new THREE.RingGeometry(1.42, 1.72, 24);
    guideGeo.rotateX(-Math.PI / 2);
    this.guideRing = new THREE.Mesh(
      guideGeo,
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    );
    this.guideRing.visible = false;
    this.scene.add(this.guideRing);

    // 7. Instanced surrounding forest
    const trunkGeo = new THREE.CylinderGeometry(0.32, 0.48, 3.2, 7);
    const oakCrownGeo = new THREE.DodecahedronGeometry(2.2, 1);
    const pineCrownGeo = new THREE.ConeGeometry(1.85, 5.2, 8);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.92 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 });

    const treeCoords: Array<{ x: number; z: number; sc: number; isPine: boolean }> = [];
    let seed = 9182;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 62; i++) {
      const ang = (i / 62) * Math.PI * 2 + (rand() - 0.5) * 0.14;
      const dist = 24 + rand() * 34;
      const tx = Math.cos(ang) * dist;
      const tz = Math.sin(ang) * dist;
      if (tx > -10 && tx < 10 && tz > 16 && tz < 32) continue;
      if (Math.hypot(tx + 15, tz - 7) < 9.5) continue;
      treeCoords.push({ x: tx, z: tz, sc: 0.85 + rand() * 0.65, isPine: rand() < 0.42 });
    }

    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
    const oaks = treeCoords.filter((t) => !t.isPine);
    const pines = treeCoords.filter((t) => t.isPine);
    const oakInst = new THREE.InstancedMesh(oakCrownGeo, leafMat, Math.max(1, oaks.length));
    const pineInst = new THREE.InstancedMesh(pineCrownGeo, leafMat, Math.max(1, pines.length));

    let oi = 0;
    let pi = 0;
    treeCoords.forEach((t, idx) => {
      _dummy.position.set(t.x, 1.45 * t.sc, t.z);
      _dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      _dummy.scale.setScalar(t.sc);
      _dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, _dummy.matrix);

      if (t.isPine) {
        _dummy.position.set(t.x, 4.4 * t.sc, t.z);
        _dummy.scale.setScalar(t.sc);
        _dummy.updateMatrix();
        pineInst.setMatrixAt(pi, _dummy.matrix);
        _colorTmp.setHSL(0.32 + (rand() - 0.5) * 0.04, 0.44, 0.24 + rand() * 0.07);
        pineInst.setColorAt(pi, _colorTmp);
        pi++;
      } else {
        _dummy.position.set(t.x, 4.15 * t.sc, t.z);
        _dummy.scale.set(t.sc * 1.15, t.sc * 0.92, t.sc * 1.1);
        _dummy.updateMatrix();
        oakInst.setMatrixAt(oi, _dummy.matrix);
        _colorTmp.setHSL(0.28 + (rand() - 0.5) * 0.05, 0.48, 0.31 + rand() * 0.08);
        oakInst.setColorAt(oi, _colorTmp);
        oi++;
      }
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    oakInst.instanceMatrix.needsUpdate = true;
    pineInst.instanceMatrix.needsUpdate = true;
    if (oakInst.instanceColor) oakInst.instanceColor.needsUpdate = true;
    if (pineInst.instanceColor) pineInst.instanceColor.needsUpdate = true;
    trunkInst.castShadow = true;
    oakInst.castShadow = true;
    pineInst.castShadow = true;
    trunkInst.computeBoundingSphere();
    oakInst.computeBoundingSphere();
    pineInst.computeBoundingSphere();
    this.scene.add(trunkInst, oakInst, pineInst);

    // Scenic sheep wandering outside the crop yard
    for (const [hx, hz, idx] of [
      [-13.5, -1.2, 0],
      [-18.2, -2.0, 1],
      [14.5, -9.5, 2],
    ]) {
      const rig = createSheep();
      rig.group.position.set(hx, 0, hz);
      this.scene.add(rig.group);
      this.sheep.push({
        rig,
        homeX: hx,
        homeZ: hz,
        radius: 3.2,
        targetX: hx + 1,
        targetZ: hz,
        waitTimer: 1 + idx * 0.8,
        speed: 0.72,
        phase: idx * 1.7,
        isChicken: false,
      });
    }

    // Drifting clouds
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.98 });
    for (let i = 0; i < 8; i++) {
      const c = new THREE.Group();
      const puffs = 3 + (i % 3);
      for (let p = 0; p < puffs; p++) {
        const m = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6 + (p % 2) * 1.2, 1), cloudMat);
        m.position.set((p - puffs * 0.5) * 2.5, (p % 2) * 0.8, (p % 3) * 0.6);
        m.scale.set(1.3, 0.58, 1.0);
        c.add(m);
      }
      c.position.set((Math.random() - 0.5) * 90, 26 + (i % 3) * 4.5, -45 + i * 12);
      this.clouds.push(c);
      this.scene.add(c);
    }
  }

  private addFenceToGroup(
    target: THREE.Object3D,
    timberTex: THREE.Texture,
    x1: number,
    z1: number,
    x2: number,
    z2: number
  ): void {
    const woodMat = new THREE.MeshStandardMaterial({ map: timberTex, roughness: 0.88 });
    const dist = Math.hypot(x2 - x1, z2 - z1);
    const posts = Math.max(2, Math.round(dist / 2.6) + 1);
    const ang = Math.atan2(x2 - x1, z2 - z1);

    const postGeo = new THREE.BoxGeometry(0.18, 1.15, 0.18);
    for (let i = 0; i < posts; i++) {
      const t = i / (posts - 1);
      const p = new THREE.Mesh(postGeo, woodMat);
      p.position.set(THREE.MathUtils.lerp(x1, x2, t), 0.57, THREE.MathUtils.lerp(z1, z2, t));
      p.castShadow = true;
      target.add(p);
    }

    const railGeo = new THREE.BoxGeometry(0.09, 0.12, dist);
    for (const ry of [0.42, 0.84]) {
      const rail = new THREE.Mesh(railGeo, woodMat);
      rail.position.set((x1 + x2) * 0.5, ry, (z1 + z2) * 0.5);
      rail.rotation.y = ang;
      rail.castShadow = true;
      target.add(rail);
    }
  }

  private syncWorldToSave(): void {
    this.barn.setLevelVisuals(this.save.barnLevel);
    this.sprinklerGroup.visible = this.save.hasSprinkler;
    this.coopBuiltGroup.visible = this.save.hasCoop;
    this.coopLotGroup.visible = !this.save.hasCoop;

    // Sync plots
    for (let i = 0; i < PLOT_COUNT; i++) {
      const sp = this.save.plots[i];
      const p = this.plots[i];
      p.owned = sp.owned;
      p.cropId = sp.owned ? sp.cropId : null;
      p.progress = sp.owned ? sp.progress : 0;
      p.watered = sp.owned ? sp.watered : false;
      p.ownedGroup.visible = p.owned;
      p.unownedGroup.visible = !p.owned;

      if (p.cropRig) {
        this.scene.remove(p.cropRig.group);
        p.cropRig.dispose();
        p.cropRig = null;
      }
      if (p.owned && p.cropId) {
        p.cropRig = createCropMesh(p.cropId);
        p.cropRig.group.position.set(p.x, 0.26, p.z);
        p.cropRig.updateGrowth(p.progress, this.elapsed, p.phaseOffset, p.watered);
        this.scene.add(p.cropRig.group);
      }
      this.refreshPlotSoil(p);
    }

    // Clear and rebuild chickens
    for (const ch of this.chickens) {
      this.scene.remove(ch.rig.group);
    }
    this.chickens = [];
    this.syncChickenPopulation();

    // Clear eggs if no chickens
    if (this.save.chickenCount === 0) {
      for (const e of this.eggs) {
        this.scene.remove(e.mesh);
        this.scene.remove(e.hitProxy);
      }
      this.eggs = [];
      this.eggProxies = [];
    }
  }

  private syncChickenPopulation(): void {
    if (!this.save.hasCoop) return;
    while (this.chickens.length < this.save.chickenCount) {
      const idx = this.chickens.length;
      const rig = createChicken();
      const sx = this.coopOrigin.x + (Math.random() - 0.5) * 4.2;
      const sz = this.coopOrigin.z + (Math.random() - 0.5) * 3.8;
      rig.group.position.set(sx, 0, sz);
      this.scene.add(rig.group);
      this.chickens.push({
        rig,
        homeX: this.coopOrigin.x,
        homeZ: this.coopOrigin.z + 0.8,
        radius: 2.5,
        targetX: sx,
        targetZ: sz,
        waitTimer: 0.6 + idx * 0.5,
        speed: 1.05,
        phase: idx * 1.4,
        isChicken: true,
      });
    }
  }

  private spawnEgg(allowGolden = true): void {
    if (!this.save.hasCoop || this.save.chickenCount <= 0 || this.eggs.length >= 8) return;
    const golden = allowGolden && Math.random() < 0.22;
    const eggGeo = new THREE.SphereGeometry(0.24, 12, 10);
    eggGeo.scale(0.85, 1.18, 0.85);
    const eggMat = new THREE.MeshPhysicalMaterial({
      color: golden ? 0xfbbf24 : 0xfaf7ef,
      metalness: golden ? 0.82 : 0.0,
      roughness: golden ? 0.2 : 0.32,
      emissive: new THREE.Color(golden ? 0xd97706 : 0xffffff),
      emissiveIntensity: golden ? 0.45 : 0.12,
      clearcoat: 0.6,
    });
    const mesh = new THREE.Mesh(eggGeo, eggMat);
    const ex = this.coopOrigin.x + (Math.random() - 0.5) * 4.4;
    const ez = this.coopOrigin.z + 1.0 + (Math.random() - 0.5) * 3.0;
    mesh.position.set(ex, 0.26, ez);
    mesh.castShadow = true;
    this.scene.add(mesh);

    const id = this.nextEggId++;
    const hitProxy = new THREE.Mesh(
      new THREE.SphereGeometry(0.7, 8, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitProxy.position.set(ex, 0.35, ez);
    hitProxy.userData.eggId = id;
    this.scene.add(hitProxy);
    this.eggProxies.push(hitProxy);

    this.eggs.push({ id, mesh, hitProxy, golden, bobOffset: Math.random() * Math.PI * 2 });
  }

  private getOwnedPlotCount(): number {
    return this.plots.reduce((sum, p) => sum + (p.owned ? 1 : 0), 0);
  }

  private advanceTutorial(target: FarmSaveState['tutorialStep'], next: FarmSaveState['tutorialStep']): void {
    if (this.save.tutorialStep === target) {
      this.save.tutorialStep = next;
      if (next === 'done') {
        this.save.coins += 100;
        this.grantXp(40);
        this.audio.playLevelUp();
        this.showNotice('Tutorial concluído! +100 moedas de bônus!');
      }
      this.markDirty();
    }
  }

  private checkPassiveTutorialProgress(): void {
    const owned = this.getOwnedPlotCount();
    if (this.save.tutorialStep === 'buy_first_plot' && owned >= 1) {
      this.advanceTutorial('buy_first_plot', 'buy_wheat_seed');
    }
    if (this.save.tutorialStep === 'buy_wheat_seed' && this.save.seeds.trigo >= 1) {
      this.advanceTutorial('buy_wheat_seed', 'plant_wheat');
    }
    if (this.save.tutorialStep === 'plant_wheat' && this.plots.some((p) => p.cropId === 'trigo')) {
      this.advanceTutorial('plant_wheat', 'buy_more_plots');
    }
    if (this.save.tutorialStep === 'buy_more_plots' && owned >= 3) {
      this.advanceTutorial('buy_more_plots', 'plant_second_crop');
    }
    if (
      this.save.tutorialStep === 'plant_second_crop' &&
      this.plots.some((p) => p.cropId !== null && p.cropId !== 'trigo')
    ) {
      this.advanceTutorial('plant_second_crop', 'buy_coop');
    }
    if (this.save.tutorialStep === 'buy_coop' && this.save.hasCoop) {
      this.advanceTutorial('buy_coop', 'buy_chicken');
    }
    if (this.save.tutorialStep === 'buy_chicken' && this.save.chickenCount >= 1) {
      this.advanceTutorial('buy_chicken', 'collect_egg');
    }
    if (this.save.tutorialStep === 'collect_egg' && this.save.totalEggsCollected >= 1) {
      this.advanceTutorial('collect_egg', 'sell_or_cook');
    }
  }

  private updateTutorialGuideBeacon(): void {
    if (!this.started || this.save.tutorialStep === 'done') {
      this.guideRing.visible = false;
      return;
    }

    const pulse = 1 + Math.sin(this.elapsed * 5.2) * 0.08;
    const step = this.save.tutorialStep;

    if (step === 'buy_first_plot' || step === 'buy_more_plots') {
      const target = this.plots.find((p) => !p.owned);
      if (target) {
        this.guideRing.position.set(target.x, 0.08, target.z);
        this.guideRing.scale.set(pulse, pulse, 1);
        this.guideRing.visible = true;
        return;
      }
    } else if (step === 'plant_wheat' || step === 'plant_second_crop') {
      const target = this.plots.find((p) => p.owned && !p.cropId);
      if (target) {
        this.guideRing.position.set(target.x, 0.36, target.z);
        this.guideRing.scale.set(pulse, pulse, 1);
        this.guideRing.visible = true;
        return;
      }
    } else if (step === 'buy_coop' && !this.save.hasCoop) {
      this.guideRing.position.set(11.4, 0.1, 3.85);
      this.guideRing.scale.set(pulse * 2.55, pulse * 2.55, 1);
      this.guideRing.visible = true;
      return;
    } else if (step === 'collect_egg' && this.eggs.length > 0) {
      const e = this.eggs[0];
      this.guideRing.position.set(e.mesh.position.x, 0.08, e.mesh.position.z);
      this.guideRing.scale.set(pulse * 0.55, pulse * 0.55, 1);
      this.guideRing.visible = true;
      return;
    }

    this.guideRing.visible = false;
  }

  // ===== PUBLIC UI ACTIONS =====

  public startGame(): void {
    this.audio.unlock();
    this.started = true;
    this.controls.autoRotate = false;
    this.emitHud();
  }

  public skipTutorial(): void {
    this.save.tutorialStep = 'done';
    this.markDirty();
    this.emitHud();
  }

  public resetFarm(): void {
    this.audio.unlock();
    this.save = createInitialSaveState();
    this.activeBuff = null;
    this.activeTool = 'trigo';
    this.weather = 'sol';
    this.rainMesh.visible = false;
    this.audio.setRaining(false);
    this.eggSpawnTimer = 5;
    this.syncWorldToSave();
    this.applyTimePreset(this.timePreset);
    saveFarmState(this.save);
    this.showNotice('Nova fazenda criada! Siga o tutorial no topo.');
    this.emitHud();
  }

  public setTool(tool: ToolId): void {
    this.audio.unlock();
    this.activeTool = tool;
    this.emitHud();
  }

  public setTimePreset(preset: TimePreset): void {
    this.audio.unlock();
    this.timePreset = preset;
    this.applyTimePreset(preset);
    this.emitHud();
  }

  public toggleWeather(): void {
    this.audio.unlock();
    this.weather = this.weather === 'sol' ? 'chuva' : 'sol';
    this.rainMesh.visible = this.weather === 'chuva';
    this.audio.setRaining(this.weather === 'chuva');
    if (this.weather === 'chuva') {
      this.showNotice('Chuva chegou! Plantas regadas automaticamente.');
      this.plots.forEach((p) => {
        if (p.owned && p.cropId && !p.watered) {
          p.watered = true;
          this.refreshPlotSoil(p);
        }
      });
      this.markDirty();
    }
    this.emitHud();
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.audio.toggleMute();
    this.emitHud();
  }

  public resetCamera(): void {
    this.camera.position.set(22, 19, 25);
    this.controls.target.set(0.5, 1.0, 0.0);
    this.controls.update();
  }

  public buyPlotByIndex(index: number): boolean {
    const p = this.plots[index];
    if (!p || p.owned) return false;
    const cost = getPlotCost(this.getOwnedPlotCount());
    if (this.save.coins < cost) {
      this.audio.playError();
      this.showNotice(`Você precisa de ${cost} moedas para comprar este canteiro.`);
      this.emitHud();
      return false;
    }
    this.save.coins -= cost;
    p.owned = true;
    p.ownedGroup.visible = true;
    p.unownedGroup.visible = false;
    this.refreshPlotSoil(p);
    this.spawnBurst(p.x, 0.45, p.z, 0xd6b078, 12);
    this.addFloatingText(p.x, 1.2, p.z, `-${cost}m terra`, '#f8fafc');
    this.audio.playPlant();
    this.checkPassiveTutorialProgress();
    this.markDirty();
    this.emitHud();
    return true;
  }

  public buyNextPlot(): void {
    this.audio.unlock();
    const target = this.plots.find((p) => !p.owned);
    if (!target) {
      this.showNotice('Todos os canteiros já foram comprados!');
      this.emitHud();
      return;
    }
    this.buyPlotByIndex(target.index);
  }

  public buySeed(cropId: CropId, qty = 1): void {
    this.audio.unlock();
    const def = CROP_MAP[cropId];
    if (this.save.level < def.unlockLevel) {
      this.audio.playError();
      this.showNotice(`${def.name} libera no Nível ${def.unlockLevel}.`);
      this.emitHud();
      return;
    }
    const totalCost = def.cost * qty;
    if (this.save.coins < totalCost) {
      this.audio.playError();
      this.showNotice('Moedas insuficientes.');
      this.emitHud();
      return;
    }
    this.save.coins -= totalCost;
    this.save.seeds[cropId] += qty;
    this.activeTool = cropId;
    this.audio.playPlant();
    this.showNotice(`+${qty} semente de ${def.name} no estoque!`);
    this.checkPassiveTutorialProgress();
    this.markDirty();
    this.emitHud();
  }

  public buyCoop(): void {
    this.audio.unlock();
    if (this.save.hasCoop) return;
    if (this.save.coins < COOP_COST) {
      this.audio.playError();
      this.showNotice(`Precisa de ${COOP_COST} moedas para construir o galinheiro.`);
      this.emitHud();
      return;
    }
    this.save.coins -= COOP_COST;
    this.save.hasCoop = true;
    this.coopBuiltGroup.visible = true;
    this.coopLotGroup.visible = false;
    this.audio.playUpgrade();
    this.spawnBurst(11.4, 1.4, 3.85, 0xfde68a, 24);
    this.showNotice('Galinheiro construído! Agora compre uma galinha.');
    this.checkPassiveTutorialProgress();
    this.markDirty();
    this.emitHud();
  }

  public buyChicken(): void {
    this.audio.unlock();
    if (!this.save.hasCoop) {
      this.audio.playError();
      this.showNotice('Construa o galinheiro primeiro!');
      this.emitHud();
      return;
    }
    if (this.save.chickenCount >= MAX_CHICKENS) return;
    const cost = getChickenCost(this.save.chickenCount);
    if (this.save.coins < cost) {
      this.audio.playError();
      this.showNotice('Moedas insuficientes.');
      this.emitHud();
      return;
    }
    this.save.coins -= cost;
    this.save.chickenCount += 1;
    this.syncChickenPopulation();
    // Schedule quick first egg so player gets instant gratification!
    if (this.save.chickenCount === 1) {
      this.eggSpawnTimer = 3.5;
    }
    this.audio.playUpgrade();
    this.spawnBurst(this.coopOrigin.x, 0.9, this.coopOrigin.z, 0xfef08a, 14);
    this.showNotice('Nova galinha no galinheiro! Logo ela bota ovo.');
    this.checkPassiveTutorialProgress();
    this.markDirty();
    this.emitHud();
  }

  public upgradeBarn(): void {
    this.audio.unlock();
    if (this.save.barnLevel >= MAX_BARN_LEVEL) return;
    const cost = getBarnUpgradeCost(this.save.barnLevel);
    if (this.save.coins < cost) {
      this.audio.playError();
      this.showNotice('Moedas insuficientes.');
      this.emitHud();
      return;
    }
    this.save.coins -= cost;
    this.save.barnLevel += 1;
    this.barn.setLevelVisuals(this.save.barnLevel);
    this.audio.playUpgrade();
    this.spawnBurst(-1.5, 4.5, -8.5, 0xf59e0b, 20);
    const bonusPct = Math.round((getBarnSellMultiplier(this.save.barnLevel) - 1) * 100);
    this.showNotice(`Celeiro nível ${this.save.barnLevel}! +${bonusPct}% nas vendas do Mercado.`);
    this.markDirty();
    this.emitHud();
  }

  public buySprinkler(): void {
    this.audio.unlock();
    if (this.save.hasSprinkler) return;
    if (this.save.coins < SPRINKLER_COST) {
      this.audio.playError();
      this.showNotice('Moedas insuficientes.');
      this.emitHud();
      return;
    }
    this.save.coins -= SPRINKLER_COST;
    this.save.hasSprinkler = true;
    this.sprinklerGroup.visible = true;
    this.audio.playUpgrade();
    this.spawnBurst(FIELD_ORIGIN_X, 1.4, FIELD_ORIGIN_Z, 0x38bdf8, 22);
    this.showNotice('Irrigador automático instalado!');
    this.markDirty();
    this.emitHud();
  }

  public harvestAllReady(): void {
    this.audio.unlock();
    let harvested = 0;
    for (const p of this.plots) {
      if (p.owned && p.cropId && p.progress >= 1) {
        this.harvestPlot(p, true);
        harvested++;
      }
    }
    if (harvested > 0) {
      this.audio.playHarvest();
      this.showNotice(`${harvested} colhido(s)! Guardei no estoque para vender ou cozinhar.`);
    }
    this.emitHud();
  }

  public cookMeal(mealId: MealId): void {
    this.audio.unlock();
    const recipe = RECIPE_MAP[mealId];
    for (const [prodId, need] of Object.entries(recipe.ingredients)) {
      if ((this.save.produce[prodId as ProduceId] ?? 0) < (need ?? 0)) {
        this.audio.playError();
        this.showNotice('Faltam ingredientes no estoque.');
        this.emitHud();
        return;
      }
    }
    for (const [prodId, need] of Object.entries(recipe.ingredients)) {
      this.save.produce[prodId as ProduceId] -= need ?? 0;
    }
    this.save.meals[mealId] += 1;
    this.grantXp(recipe.xpReward);
    this.audio.playUpgrade();
    this.showNotice(`${recipe.name} pronto! Venda no Mercado ou use para ganhar bônus.`);
    this.advanceTutorial('sell_or_cook', 'done');
    this.markDirty();
    this.emitHud();
  }

  public eatMeal(mealId: MealId): void {
    this.audio.unlock();
    if (this.save.meals[mealId] <= 0) return;
    const recipe = RECIPE_MAP[mealId];
    this.save.meals[mealId] -= 1;
    this.activeBuff = {
      mealId,
      name: recipe.name,
      buffType: recipe.buffType,
      remainingSec: recipe.buffDurationSec,
      label: recipe.buffLabel,
    };
    this.audio.playLevelUp();
    this.showNotice(`Bônus ativo: ${recipe.buffLabel}`);
    this.markDirty();
    this.emitHud();
  }

  private getCurrentSellMultiplier(): number {
    let mult = getBarnSellMultiplier(this.save.barnLevel);
    if (this.activeBuff?.buffType === 'venda') {
      mult *= this.activeBuff.mealId === 'bolo' ? 1.65 : 1.4;
    }
    return mult;
  }

  public sellProduce(id: ProduceId, sellAllQty = false): void {
    this.audio.unlock();
    const have = this.save.produce[id] ?? 0;
    if (have <= 0) return;
    const qty = sellAllQty ? have : 1;
    const total = Math.round(PRODUCE_LABELS[id].sellPrice * qty * this.getCurrentSellMultiplier());
    this.save.produce[id] -= qty;
    this.save.coins += total;
    this.audio.playEggCollect();
    this.showNotice(`Vendeu ${qty}× ${PRODUCE_LABELS[id].name} por +${total} moedas!`);
    this.advanceTutorial('sell_or_cook', 'done');
    this.markDirty();
    this.emitHud();
  }

  public sellMeal(id: MealId): void {
    this.audio.unlock();
    const have = this.save.meals[id] ?? 0;
    if (have <= 0) return;
    const recipe = RECIPE_MAP[id];
    const total = Math.round(recipe.sellPrice * this.getCurrentSellMultiplier());
    this.save.meals[id] -= 1;
    this.save.coins += total;
    this.audio.playHarvest();
    this.showNotice(`Vendeu ${recipe.name} por +${total} moedas!`);
    this.advanceTutorial('sell_or_cook', 'done');
    this.markDirty();
    this.emitHud();
  }

  public sellAllInventory(): void {
    this.audio.unlock();
    let total = 0;
    const mult = this.getCurrentSellMultiplier();
    (Object.keys(this.save.produce) as ProduceId[]).forEach((pid) => {
      const q = this.save.produce[pid];
      if (q > 0) {
        total += Math.round(PRODUCE_LABELS[pid].sellPrice * q * mult);
        this.save.produce[pid] = 0;
      }
    });
    (Object.keys(this.save.meals) as MealId[]).forEach((mid) => {
      const q = this.save.meals[mid];
      if (q > 0) {
        total += Math.round(RECIPE_MAP[mid].sellPrice * q * mult);
        this.save.meals[mid] = 0;
      }
    });
    if (total === 0) return;
    this.save.coins += total;
    this.audio.playHarvest();
    this.showNotice(`Tudo vendido no Mercado! +${total} moedas!`);
    this.advanceTutorial('sell_or_cook', 'done');
    this.markDirty();
    this.emitHud();
  }

  // ===== INTERNALS =====

  private applyTimePreset(preset: TimePreset): void {
    const cfg = TIME_PRESETS[preset];
    (this.skyMesh.material as THREE.MeshBasicMaterial).map = this.skyTextures[preset];
    (this.skyMesh.material as THREE.MeshBasicMaterial).needsUpdate = true;

    this.scene.background = new THREE.Color(cfg.fogColor);
    this.scene.fog = new THREE.FogExp2(cfg.fogColor, cfg.fogDensity);
    this.sunLight.color.set(cfg.sunColor);
    this.sunLight.intensity = this.weather === 'chuva' ? cfg.sunIntensity * 0.58 : cfg.sunIntensity;
    this.sunLight.position.set(...cfg.sunPos);
    this.hemiLight.color.set(cfg.hemiSky);
    this.hemiLight.groundColor.set(cfg.hemiGround);
    this.hemiLight.intensity = cfg.hemiIntensity;

    this.barn.lanternLight.intensity = cfg.lanternIntensity;
    for (const m of this.barn.windowMaterials) {
      m.emissiveIntensity = cfg.windowEmissive;
    }
    this.fireflyMesh.visible = cfg.fireflies;
  }

  private showNotice(text: string): void {
    this.noticeText = text;
    this.noticeTimer = 3.0;
  }

  private markDirty(): void {
    this.saveDirty = true;
  }

  private addFloatingText(worldX: number, worldY: number, worldZ: number, text: string, color: string): void {
    _projVec.set(worldX, worldY, worldZ).project(this.camera);
    const sx = (_projVec.x * 0.5 + 0.5) * this.container.clientWidth;
    const sy = (-_projVec.y * 0.5 + 0.5) * this.container.clientHeight;
    this.feedbacks.push({
      id: this.nextFeedbackId++,
      text,
      x: sx,
      y: sy,
      color,
      ttl: 1.25,
    });
    if (this.feedbacks.length > 10) this.feedbacks.shift();
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
      p.active = true;
      p.pos.set(x + (Math.random() - 0.5) * 0.6, y, z + (Math.random() - 0.5) * 0.6);
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 2.8;
      p.vel.set(Math.cos(ang) * spd, 2.5 + Math.random() * 3.5, Math.sin(ang) * spd);
      p.life = 0;
      p.maxLife = 0.55 + Math.random() * 0.35;
      p.size = 0.8 + Math.random() * 0.7;
      p.color.setHex(colorHex);
      p.gravity = 9.5;
    }
  }

  private grantXp(amount: number): void {
    this.save.xp += amount;
    let needed = getXpForLevel(this.save.level);
    let leveled = false;
    while (this.save.xp >= needed) {
      this.save.xp -= needed;
      this.save.level += 1;
      leveled = true;
      needed = getXpForLevel(this.save.level);
    }
    if (leveled) {
      this.audio.playLevelUp();
      this.showNotice(`Subiu para o Nível ${this.save.level}!`);
    }
  }

  private refreshPlotSoil(p: PlotRuntime): void {
    const hasCrop = p.cropId !== null;
    p.soilMat.map = hasCrop
      ? p.watered
        ? this.soilWetTilledTex
        : this.soilDryTilledTex
      : this.soilDryEmptyTex;
    p.soilMat.roughness = hasCrop && p.watered ? 0.35 : 0.92;
    p.soilMat.metalness = hasCrop && p.watered ? 0.08 : 0;
    p.soilMat.needsUpdate = true;
  }

  private harvestPlot(p: PlotRuntime, silent = false): void {
    if (!p.owned || !p.cropId || p.progress < 1) return;
    const def = CROP_MAP[p.cropId];

    // Add to inventory instead of instant cash so player uses Market & Kitchen!
    this.save.produce[p.cropId] = (this.save.produce[p.cropId] ?? 0) + 1;
    this.save.totalHarvested += 1;
    this.grantXp(def.xpReward);

    this.spawnBurst(p.x, 0.85, p.z, new THREE.Color(def.color).getHex(), 12);
    this.addFloatingText(p.x, 1.4, p.z, `+1 ${def.name}`, def.accentColor);

    if (p.cropRig) {
      this.scene.remove(p.cropRig.group);
      p.cropRig.dispose();
      p.cropRig = null;
    }
    p.cropId = null;
    p.progress = 0;
    p.watered = false;
    this.refreshPlotSoil(p);
    this.markDirty();
    if (!silent) this.audio.playHarvest();
  }

  private interactWithPlot(index: number): void {
    const p = this.plots[index];
    if (!p) return;

    // 1. Unowned plot -> buy land!
    if (!p.owned) {
      this.buyPlotByIndex(index);
      return;
    }

    // 2. Smart harvest when ready
    if (p.cropId && p.progress >= 1) {
      this.harvestPlot(p);
      this.emitHud();
      return;
    }

    // 3. Watering tool
    if (this.activeTool === 'regar') {
      if (p.cropId && !p.watered) {
        p.watered = true;
        this.refreshPlotSoil(p);
        this.spawnBurst(p.x, 0.65, p.z, 0x38bdf8, 8);
        this.audio.playWater();
        this.markDirty();
        this.emitHud();
      }
      return;
    }

    // 4. Plant from seed inventory!
    const cropDef = CROP_MAP[this.activeTool];
    if (!p.cropId) {
      if ((this.save.seeds[cropDef.id] ?? 0) <= 0) {
        this.audio.playError();
        this.showNotice(`Sem semente de ${cropDef.name}! Compre na aba Loja.`);
        this.emitHud();
        return;
      }
      this.save.seeds[cropDef.id] -= 1;
      p.cropId = cropDef.id;
      p.progress = 0.05;
      p.watered =
        this.weather === 'chuva' ||
        this.save.hasSprinkler ||
        this.activeBuff?.buffType === 'completo';
      p.cropRig = createCropMesh(cropDef.id);
      p.cropRig.group.position.set(p.x, 0.26, p.z);
      p.cropRig.updateGrowth(p.progress, this.elapsed, p.phaseOffset, p.watered);
      this.scene.add(p.cropRig.group);
      this.refreshPlotSoil(p);
      this.spawnBurst(p.x, 0.45, p.z, 0x8b5e34, 7);
      this.audio.playPlant();
      this.checkPassiveTutorialProgress();
      this.markDirty();
      this.emitHud();
    } else if (!p.watered) {
      p.watered = true;
      this.refreshPlotSoil(p);
      this.spawnBurst(p.x, 0.65, p.z, 0x38bdf8, 8);
      this.audio.playWater();
      this.markDirty();
      this.emitHud();
    }
  }

  private collectEgg(eggId: number): void {
    const idx = this.eggs.findIndex((e) => e.id === eggId);
    if (idx === -1) return;
    const egg = this.eggs[idx];
    const prodKey: ProduceId = egg.golden ? 'ovoDourado' : 'ovo';
    this.save.produce[prodKey] = (this.save.produce[prodKey] ?? 0) + 1;
    this.save.totalEggsCollected += 1;
    this.grantXp(egg.golden ? 16 : 6);
    this.spawnBurst(egg.mesh.position.x, 0.45, egg.mesh.position.z, egg.golden ? 0xfbbf24 : 0xfef9c3, 10);
    this.addFloatingText(
      egg.mesh.position.x,
      0.95,
      egg.mesh.position.z,
      egg.golden ? '+1 Ovo Dourado' : '+1 Ovo',
      egg.golden ? '#fbbf24' : '#ffffff'
    );
    this.scene.remove(egg.mesh);
    this.scene.remove(egg.hitProxy);
    egg.mesh.geometry.dispose();
    (egg.mesh.material as THREE.Material).dispose();
    egg.hitProxy.geometry.dispose();
    (egg.hitProxy.material as THREE.Material).dispose();
    this.eggs.splice(idx, 1);
    const pIdx = this.eggProxies.indexOf(egg.hitProxy);
    if (pIdx !== -1) this.eggProxies.splice(pIdx, 1);
    this.audio.playEggCollect();
    this.checkPassiveTutorialProgress();
    this.markDirty();
    this.emitHud();
  }

  private updatePointerNDC(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private handlePointerDown(e: PointerEvent): void {
    if (!this.started || e.button !== 0) return;
    this.audio.unlock();
    this.isPointerDown = true;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };

    this.updatePointerNDC(e);
    this.raycaster.setFromCamera(this.pointer, this.camera);

    // 1. Eggs
    const eggHits = this.raycaster.intersectObjects(this.eggProxies, false);
    if (eggHits.length > 0) {
      this.collectEgg(eggHits[0].object.userData.eggId as number);
      return;
    }

    // 2. Unbuilt coop lot
    if (!this.save.hasCoop) {
      const coopHits = this.raycaster.intersectObject(this.coopHitProxy, false);
      if (coopHits.length > 0) {
        this.buyCoop();
        return;
      }
    }

    // 3. Plots (buy if unowned, else farm!)
    const plotHits = this.raycaster.intersectObjects(this.plotProxies, false);
    if (plotHits.length > 0) {
      const idx = plotHits[0].object.userData.plotIndex as number;
      this.interactWithPlot(idx);
    }
  }

  private handlePointerMove(e: PointerEvent): void {
    if (!this.started) return;
    const now = performance.now();
    if (now - this.lastHoverCheck < 35) return;
    this.lastHoverCheck = now;

    this.updatePointerNDC(e);
    this.raycaster.setFromCamera(this.pointer, this.camera);

    if (this.raycaster.intersectObjects(this.eggProxies, false).length > 0) {
      this.hoveredPlotIndex = null;
      this.hoverRing.visible = false;
      this.renderer.domElement.style.cursor = 'pointer';
      return;
    }

    if (!this.save.hasCoop && this.raycaster.intersectObject(this.coopHitProxy, false).length > 0) {
      this.hoveredPlotIndex = null;
      this.hoverRing.visible = false;
      this.renderer.domElement.style.cursor = 'pointer';
      return;
    }

    const plotHits = this.raycaster.intersectObjects(this.plotProxies, false);
    if (plotHits.length > 0) {
      const idx = plotHits[0].object.userData.plotIndex as number;
      this.hoveredPlotIndex = idx;
      const p = this.plots[idx];
      this.hoverRing.position.set(p.x, p.owned ? 0.34 : 0.1, p.z);
      this.hoverRing.visible = true;
      this.renderer.domElement.style.cursor = 'pointer';

      const moved = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (this.isPointerDown && moved > 14 && p.owned && (this.activeTool === 'regar' || !p.cropId || p.progress >= 1)) {
        this.interactWithPlot(idx);
      }
    } else {
      this.hoveredPlotIndex = null;
      this.hoverRing.visible = false;
      this.renderer.domElement.style.cursor = 'grab';
    }
  }

  private handlePointerUp(): void {
    this.isPointerDown = false;
  }

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private updateAnimals(list: AnimalRuntime[], dt: number): void {
    for (const a of list) {
      if (a.waitTimer > 0) {
        a.waitTimer -= dt;
        if (a.rig.head) {
          a.rig.head.rotation.x = a.isChicken
            ? Math.max(0, Math.sin(this.elapsed * 6 + a.phase)) * 0.45
            : 0.25 + Math.sin(this.elapsed * 1.8 + a.phase) * 0.14;
        }
        a.rig.legs.forEach((l) => (l.rotation.x = 0));
        if (a.waitTimer <= 0) {
          const ang = Math.random() * Math.PI * 2;
          const r = 0.6 + Math.random() * a.radius;
          a.targetX = a.homeX + Math.cos(ang) * r;
          a.targetZ = a.homeZ + Math.sin(ang) * r;
        }
      } else {
        const dx = a.targetX - a.rig.group.position.x;
        const dz = a.targetZ - a.rig.group.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.25) {
          a.waitTimer = 1.6 + Math.random() * 2.8;
        } else {
          const step = Math.min(dist, a.speed * dt);
          a.rig.group.position.x += (dx / dist) * step;
          a.rig.group.position.z += (dz / dist) * step;
          const desiredRot = Math.atan2(dx, dz);
          const diff = Math.atan2(
            Math.sin(desiredRot - a.rig.group.rotation.y),
            Math.cos(desiredRot - a.rig.group.rotation.y)
          );
          a.rig.group.rotation.y += diff * Math.min(1, dt * 6);
          const swing = Math.sin(this.elapsed * (a.isChicken ? 11 : 6) + a.phase) * 0.42;
          a.rig.legs.forEach((l, li) => (l.rotation.x = li % 2 === 0 ? swing : -swing));
          if (a.rig.head) a.rig.head.rotation.x = 0;
        }
      }
    }
  }

  private emitHud(): void {
    let readyCount = 0;
    let dryPlantedCount = 0;
    let ownedPlotCount = 0;
    for (const p of this.plots) {
      if (p.owned) {
        ownedPlotCount++;
        if (p.cropId) {
          if (p.progress >= 1) readyCount++;
          else if (!p.watered) dryPlantedCount++;
        }
      }
    }

    const totalProduce = (Object.values(this.save.produce) as number[]).reduce((a, b) => a + b, 0);
    const totalMeals = (Object.values(this.save.meals) as number[]).reduce((a, b) => a + b, 0);

    let hoveredPlotInfo: HudSnapshot['hoveredPlotInfo'] = null;
    if (this.started && this.hoveredPlotIndex !== null) {
      const p = this.plots[this.hoveredPlotIndex];
      _projVec.set(p.x, p.owned ? 1.35 : 0.75, p.z).project(this.camera);
      const sx = (_projVec.x * 0.5 + 0.5) * this.container.clientWidth;
      const sy = (-_projVec.y * 0.5 + 0.5) * this.container.clientHeight;
      if (!p.owned) {
        hoveredPlotInfo = {
          label: 'Lote livre',
          detail: `Comprar canteiro (${getPlotCost(ownedPlotCount)}m)`,
          screenX: sx,
          screenY: sy,
        };
      } else if (p.cropId) {
        const def = CROP_MAP[p.cropId];
        const pct = Math.min(100, Math.round(p.progress * 100));
        hoveredPlotInfo = {
          label: def.name,
          detail: p.progress >= 1 ? 'Pronto! Clique para colher' : `${pct}% · ${p.watered ? 'Regado' : 'Seco'}`,
          screenX: sx,
          screenY: sy,
        };
      } else {
        const seedQty = this.activeTool === 'regar' ? 0 : this.save.seeds[this.activeTool];
        hoveredPlotInfo = {
          label: 'Canteiro vazio',
          detail:
            this.activeTool === 'regar'
              ? 'Escolha uma semente'
              : seedQty > 0
                ? `Plantar ${CROP_MAP[this.activeTool].name}`
                : `Sem semente (compre na Loja)`,
          screenX: sx,
          screenY: sy,
        };
      }
    }

    this.callbacks.onHudUpdate({
      started: this.started,
      coins: this.save.coins,
      xp: this.save.xp,
      xpForNextLevel: getXpForLevel(this.save.level),
      level: this.save.level,
      day: this.save.day,
      timePreset: this.timePreset,
      weather: this.weather,
      activeTool: this.activeTool,
      tutorialStep: this.save.tutorialStep,
      ownedPlotCount,
      totalPlotCount: PLOT_COUNT,
      nextPlotCost: getPlotCost(ownedPlotCount),
      readyCount,
      dryPlantedCount,
      eggCount: this.eggs.length,
      hasCoop: this.save.hasCoop,
      coopCost: COOP_COST,
      chickenCount: this.save.chickenCount,
      maxChickens: MAX_CHICKENS,
      chickenCost: getChickenCost(this.save.chickenCount),
      barnLevel: this.save.barnLevel,
      maxBarnLevel: MAX_BARN_LEVEL,
      barnUpgradeCost: getBarnUpgradeCost(this.save.barnLevel),
      sellBonusPercent: Math.round((getBarnSellMultiplier(this.save.barnLevel) - 1) * 100),
      hasSprinkler: this.save.hasSprinkler,
      sprinklerCost: SPRINKLER_COST,
      seeds: { ...this.save.seeds },
      produce: { ...this.save.produce },
      meals: { ...this.save.meals },
      activeBuff: this.activeBuff ? { ...this.activeBuff } : null,
      totalInventoryItems: totalProduce + totalMeals,
      totalHarvested: this.save.totalHarvested,
      totalEggsCollected: this.save.totalEggsCollected,
      muted: this.audio.isMuted(),
      feedbacks: this.feedbacks.map(({ id, text, x, y, color }) => ({ id, text, x, y, color })),
      noticeText: this.noticeText,
      hoveredPlotInfo,
    });
  }

  private tick(now: number): void {
    if (this.disposed) return;
    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    this.elapsed += dt;

    if (this.started) {
      this.dayClock += dt;
      if (this.dayClock >= 90) {
        this.dayClock = 0;
        this.save.day += 1;
        this.markDirty();
      }
    }

    // Active food buff countdown
    if (this.activeBuff) {
      this.activeBuff.remainingSec -= dt;
      if (this.activeBuff.remainingSec <= 0) {
        this.activeBuff = null;
      }
    }

    this.windmill.sailsPivot.rotation.z -= dt * (this.weather === 'chuva' ? 0.95 : 0.45);
    for (const c of this.clouds) {
      c.position.x += dt * (this.weather === 'chuva' ? 2.1 : 0.85);
      if (c.position.x > 65) c.position.x = -65;
    }

    if (this.save.hasSprinkler) {
      this.sprinklerHead.rotation.y += dt * 4.5;
      if (Math.random() < 0.35) {
        const ang = this.sprinklerHead.rotation.y;
        const p = this.particles[this.particleCursor];
        this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
        p.active = true;
        p.pos.set(FIELD_ORIGIN_X + Math.cos(ang) * 0.5, 1.38, FIELD_ORIGIN_Z + Math.sin(ang) * 0.5);
        p.vel.set(Math.cos(ang) * 4.5, 2.2, Math.sin(ang) * 4.5);
        p.life = 0;
        p.maxLife = 0.65;
        p.size = 0.55;
        p.color.setHex(0x7dd3fc);
        p.gravity = 9.0;
      }
    }

    if (this.started && this.weather === 'chuva') {
      this.rainAutoTimer += dt;
      if (this.rainAutoTimer > 45) {
        this.rainAutoTimer = 0;
        this.weather = 'sol';
        this.rainMesh.visible = false;
        this.audio.setRaining(false);
        this.applyTimePreset(this.timePreset);
      }
    }

    // Grow crops (with watering + food buff bonuses!)
    const autoWater = this.weather === 'chuva' || this.save.hasSprinkler || this.activeBuff?.buffType === 'completo';
    const growthBuff =
      this.activeBuff?.buffType === 'completo'
        ? 2.0
        : this.activeBuff?.buffType === 'crescimento'
          ? 1.5
          : 1.0;

    for (const p of this.plots) {
      if (p.owned && p.cropId && p.cropRig) {
        if (autoWater && !p.watered) {
          p.watered = true;
          this.refreshPlotSoil(p);
        }
        if (p.progress < 1) {
          const def = CROP_MAP[p.cropId];
          const speedMult = (p.watered ? 2.0 : 0.78) * growthBuff;
          p.progress = Math.min(1, p.progress + (dt / def.growSeconds) * speedMult);
          if (p.progress >= 1) this.markDirty();
        }
        p.cropRig.updateGrowth(p.progress, this.elapsed, p.phaseOffset, p.watered);
      }
    }

    // Animals & eggs (only when coop exists & has chickens)
    this.updateAnimals(this.chickens, dt);
    this.updateAnimals(this.sheep, dt);
    if (this.save.hasCoop && this.save.chickenCount > 0) {
      this.eggSpawnTimer -= dt;
      if (this.eggSpawnTimer <= 0) {
        this.eggSpawnTimer = Math.max(5.5, 16 - this.save.chickenCount * 1.9);
        this.spawnEgg(this.save.tutorialStep === 'done');
      }
    }
    for (const e of this.eggs) {
      e.mesh.position.y = 0.25 + (e.golden ? Math.abs(Math.sin(this.elapsed * 3.0 + e.bobOffset)) * 0.14 : 0);
      e.mesh.rotation.y += dt * (e.golden ? 1.4 : 0.3);
    }

    this.updateTutorialGuideBeacon();

    // Particles
    let pDirty = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      pDirty = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _dummy.position.set(0, -100, 0);
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.pos.addScaledVector(p.vel, dt);
      const k = 1 - p.life / p.maxLife;
      _dummy.position.copy(p.pos);
      _dummy.scale.setScalar(p.size * k);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, p.color);
    }
    if (pDirty) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }

    if (this.rainMesh.visible) {
      for (let i = 0; i < RAIN_COUNT; i++) {
        const rp = this.rainPositions[i];
        rp.y -= dt * 24 * rp.s;
        if (rp.y < 0) rp.y = 22 + Math.random() * 4;
        _dummy.position.set(rp.x, rp.y, rp.z);
        _dummy.rotation.set(0, 0, 0.08);
        _dummy.scale.set(1, rp.s, 1);
        _dummy.updateMatrix();
        this.rainMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.rainMesh.instanceMatrix.needsUpdate = true;
    }

    if (this.fireflyMesh.visible) {
      for (let i = 0; i < FIREFLY_COUNT; i++) {
        const f = this.fireflySeeds[i];
        const glow = 0.4 + Math.max(0, Math.sin(this.elapsed * 2.8 + f.ph)) * 0.9;
        _dummy.position.set(
          f.x + Math.sin(this.elapsed * 0.7 + f.ph) * 1.4,
          f.y + Math.cos(this.elapsed * 1.1 + f.ph) * 0.45,
          f.z + Math.cos(this.elapsed * 0.65 + f.ph) * 1.4
        );
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.setScalar(glow);
        _dummy.updateMatrix();
        this.fireflyMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.fireflyMesh.instanceMatrix.needsUpdate = true;
    }

    if (this.noticeTimer > 0) {
      this.noticeTimer -= dt;
      if (this.noticeTimer <= 0) this.noticeText = null;
    }
    for (let i = this.feedbacks.length - 1; i >= 0; i--) {
      this.feedbacks[i].y -= dt * 36;
      this.feedbacks[i].ttl -= dt;
      if (this.feedbacks[i].ttl <= 0) this.feedbacks.splice(i, 1);
    }

    if (this.saveDirty) {
      this.saveTimer += dt;
      if (this.saveTimer >= 1.5) {
        this.saveTimer = 0;
        this.saveDirty = false;
        this.syncSavePlots();
        saveFarmState(this.save);
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }

    this.scheduleNextFrame();
  }

  private syncSavePlots(): void {
    this.save.plots = this.plots.map((p) => ({
      index: p.index,
      owned: p.owned,
      cropId: p.cropId,
      progress: p.progress,
      watered: p.watered,
    }));
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl.fenceSync) {
      this.rafId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.ALREADY_SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.rafId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.rafId = window.setTimeout(cb, 80);
      }
    };
    this.rafId = window.setTimeout(poll, 5);
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick(performance.now()));
    } else {
      this.rafId = window.requestAnimationFrame((t) => this.tick(t));
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.syncSavePlots();
    saveFarmState(this.save);
    window.cancelAnimationFrame(this.rafId);
    window.clearTimeout(this.rafId);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.boundPointerDown);
    canvas.removeEventListener('pointermove', this.boundPointerMove);
    window.removeEventListener('pointerup', this.boundPointerUp);
    canvas.removeEventListener('webglcontextlost', this.boundContextLost);
    canvas.removeEventListener('webglcontextrestored', this.boundContextRestored);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.audio.dispose();
    this.envTexture?.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
