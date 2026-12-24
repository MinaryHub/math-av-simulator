import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { AfterimagePass } from 'three/examples/jsm/postprocessing/AfterimagePass.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type { GenerativeAudioEngine } from '../audio/GenerativeAudioEngine';
import type { Language } from '../i18n/translations';
import { compileMathExpression, type CompiledExpr } from '../math/expressionParser';
import {
  CHLADNI_PRESETS,
  computeZetaCritical,
  getFourierCoeffs,
  hopfFiberPoint,
  kleinBottlePoint,
  KNOWN_RIEMANN_ZEROS,
  setCustomDrawnFourierCoeffs,
  stepDoublePendulumRK4,
  SUPERFORMULA_PRESETS,
  superformulaRadius,
  type PendulumState,
} from '../math/formulas';
import {
  computeCustomFourierCoeffs,
  getPolytopeData,
  rotateAndProject4D,
} from '../math/polytopesAndBeauty';
import {
  createThreeBodyPreset,
  sampleHydrogenOrbitalCloud,
  stepThreeBodyVerlet,
  type BodyState,
} from '../math/quantumAndPhysics';
import { clampMaskitTrace, limitSetBreath, LimitSetWalk } from '../math/kleinian';
import {
  clampHyperbolicPQ,
  HH_ESCAPE_ENERGY,
  hhSectionBoundary,
  hhSectionYRange,
  pqGeometry,
  seedHenonHeilesOrbits,
  stepHenonHeiles,
  type HHState,
  type PQGeometry,
} from '../math/poincare';
import type {
  CameraAnglePreset,
  ColorTheme,
  FormulaMode,
  SimulatorParams,
  TelemetrySnapshot,
  ZeroEvent,
} from '../types';
import { drawHudMath, preloadHudMathFonts } from './hudMath';
import { LimitSetRenderer, type LimitSetView } from './LimitSetRenderer';
import {
  BLACKHOLE_FRAG,
  DOMAIN_COLORING_FRAG,
  FRACTAL_FRAG,
  FULLSCREEN_VERT,
  GRADE_SHADER,
  MANDELBULB_FRAG,
  PARTICLE_FRAG,
  PARTICLE_VERT,
  POINCARE_FRAG,
  THEME_BG_HEX,
  THEME_INDEX,
  TURING_RENDER_FRAG,
  TURING_SIM_FRAG,
  themeRampRGB,
} from './shaders';

interface ZetaPoint {
  t: number;
  re: number;
  im: number;
  mag: number;
}

interface RippleWave {
  x: number;
  y: number;
  z: number;
  r: number;
  maxR: number;
  alpha: number;
  speed: number;
  color: [number, number, number];
  heat: number;
  plane: 'xy' | 'xz';
  label?: string;
}

const ACTIVE_PARTICLE_MATS = new Set<THREE.ShaderMaterial>();

function createParticleMaterial(pointScale: number, alpha: number, colorMode = 0): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    vertexShader: PARTICLE_VERT,
    fragmentShader: PARTICLE_FRAG,
    uniforms: {
      uPointScale: { value: pointScale },
      uAlpha: { value: alpha },
      uColorMode: { value: colorMode },
      uTheme: { value: 0 },
      uPulse: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ACTIVE_PARTICLE_MATS.add(mat);
  return mat;
}

function createCircleLine(radius: number, hexColor: number, opacity: number, segments = 88): THREE.Line {
  const positions = new Float32Array((segments + 1) * 3);
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    positions[i * 3] = Math.cos(a) * radius;
    positions[i * 3 + 1] = Math.sin(a) * radius;
    positions[i * 3 + 2] = 0;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({
    color: hexColor,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  return new THREE.Line(geo, mat);
}

function createAxisLines(extent: number, includeZ: boolean): THREE.LineSegments {
  const verts = includeZ
    ? [-extent, 0, 0, extent, 0, 0, 0, -extent, 0, 0, extent, 0, 0, 0, -extent * 1.4, 0, 0, extent * 1.4]
    : [-extent, 0, 0, extent, 0, 0, 0, -extent, 0, 0, extent, 0];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  const mat = new THREE.LineBasicMaterial({
    color: 0x3f8cb8,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  return new THREE.LineSegments(geo, mat);
}

const MAX_ZETA_POINTS = 2600;
const LORENZ_COUNT = 50000;
const MAX_FOURIER_CIRCLES = 32;
const MAX_FOURIER_TRAIL = 900;
const MAX_PHYLLO_SEEDS = 12000;
const MAX_HOPF_FIBERS = 72;
const HOPF_RING_SEGS = 72;
const HOPF_BEADS_PER_FIBER = 18;
const CHLADNI_COUNT = 36000;
const KLEIN_U = 160;
const KLEIN_V = 125;
const KLEIN_COUNT = KLEIN_U * KLEIN_V;
const KLEIN_SEAMS = 12;
const LISS_SEGMENTS = 2400;
const SUPER_U = 160;
const SUPER_V = 125;
const SUPER_COUNT = SUPER_U * SUPER_V;
const MAX_PENDULUMS = 48;
const PEND_TRAIL_LEN = 110;
const ORBITAL_COUNT = 32000;
const TURING_RES = 512;
const TB_TRAIL_LEN = 720;
const CUSTOM_SEGMENTS = 1800;
const MAX_HH_ORBITS = 48;
const HH_TRAIL_LEN = 96;
const MAX_HH_POINTS = 90000;
const HH_SCALE = 4.4;
const HH_Y_CENTER = 0.18;
const MAX_RIPPLE_RINGS = 18;
const RIPPLE_SEGMENTS = 64;
const COMPOSER_MSAA = 4;
const LIMIT_BREATH_SECONDS = 64;

export class MathScene {
  private container: HTMLElement;
  private hudCanvas: HTMLCanvasElement;
  private hudCtx: CanvasRenderingContext2D;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private audio: GenerativeAudioEngine;

  // Post-processing Long-Exposure + HDR Bloom pipeline
  private composer!: EffectComposer;
  private renderPass!: RenderPass;
  private afterimagePass!: AfterimagePass;
  private bloomPass!: UnrealBloomPass;
  private gradePass!: ShaderPass;
  private clearAfterimageNextFrame = false;

  // Dedicated fullscreen orthographic passes (Fractals, Black Hole, Turing FBO, Mandelbulb, Poincaré, Domain)
  private orthoCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private fractalScene = new THREE.Scene();
  private fractalMat!: THREE.ShaderMaterial;
  private blackHoleScene = new THREE.Scene();
  private blackHoleMat!: THREE.ShaderMaterial;
  private poincareScene = new THREE.Scene();
  private poincareMat!: THREE.ShaderMaterial;
  private turingSimScene = new THREE.Scene();
  private turingDisplayScene = new THREE.Scene();
  private turingSimMat!: THREE.ShaderMaterial;
  private turingRenderMat!: THREE.ShaderMaterial;
  private turingRT_A!: THREE.WebGLRenderTarget;
  private turingRT_B!: THREE.WebGLRenderTarget;
  private mandelbulbScene = new THREE.Scene();
  private mandelbulbMat!: THREE.ShaderMaterial;
  private domainScene = new THREE.Scene();
  private domainMat!: THREE.ShaderMaterial;
  private limitSet!: LimitSetRenderer;

  // WebM Video Recorder state
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  private micPulse = 0;

  private mode: FormulaMode = 'zeta';
  private lang: Language = 'en';
  private params: SimulatorParams;
  private onTelemetry: (snap: TelemetrySnapshot) => void;
  private onDrawnCurveReady: (() => void) | null = null;
  private onDomainPoleDrag: ((re: number, im: number) => void) | null = null;
  private waveCanvas: HTMLCanvasElement | null = null;

  private rafId = 0;
  private disposed = false;
  private width = 1;
  private height = 1;
  private elapsed = 0;
  private lastFrame = performance.now();
  private fpsCount = 0;
  private fpsLast = performance.now();
  private currentFps = 60;
  private lastTelemetryEmit = 0;
  private isUserDragging = false;

  // Groups per 3D formula
  private zetaGroup = new THREE.Group();
  private eulerGroup = new THREE.Group();
  private lorenzGroup = new THREE.Group();
  private fourierGroup = new THREE.Group();
  private phylloGroup = new THREE.Group();
  private hopfGroup = new THREE.Group();
  private chladniGroup = new THREE.Group();
  private kleinGroup = new THREE.Group();
  private lissGroup = new THREE.Group();
  private superGroup = new THREE.Group();
  private pendulumGroup = new THREE.Group();
  private orbitalGroup = new THREE.Group();
  private threeBodyGroup = new THREE.Group();
  private tbChaosGroup = new THREE.Group();
  private customGroup = new THREE.Group();
  private tesseractGroup = new THREE.Group();
  private hhGroup = new THREE.Group();
  private rippleGroup = new THREE.Group();

  // 1. Zeta buffers
  private zetaPoints: ZetaPoint[] = [];
  private zetaT = 11.8;
  private zetaLastZeroIdx = -1;
  private zetaDetectedZeros: ZeroEvent[] = [];
  private zetaLineGeo!: THREE.BufferGeometry;
  private zetaGlowGeo!: THREE.BufferGeometry;
  private zetaBeaconGeo!: THREE.BufferGeometry;

  // 2. Euler buffers
  private eulerAnimProgress = 0;
  private eulerLastCompletedK = -1;
  private eulerLineGeo!: THREE.BufferGeometry;
  private eulerBeamGeo!: THREE.BufferGeometry;
  private eulerArcGeo!: THREE.BufferGeometry;
  private eulerGuideGeo!: THREE.BufferGeometry;
  private eulerBeaconGeo!: THREE.BufferGeometry;

  // 3. Lorenz 50,000-particle buffers
  private lorenzPos = new Float32Array(LORENZ_COUNT * 3);
  private lorenzRenderPos = new Float32Array(LORENZ_COUNT * 3);
  private lorenzHeat = new Float32Array(LORENZ_COUNT);
  private lorenzGeo!: THREE.BufferGeometry;
  private lorenzProbe = { x: 1.5, y: 2.1, z: 24.0, prevX: 1.5, trail: [] as Array<[number, number, number]> };
  private lorenzLobeSwitches = 0;
  private lorenzProbeLineGeo!: THREE.BufferGeometry;
  private lorenzProbeBeaconGeo!: THREE.BufferGeometry;

  // 4. Fourier Epicycles buffers
  private fourierTime = 0;
  private fourierLastCycle = 0;
  private fourierTrail: Array<[number, number, number]> = [];
  private fourierCircles: THREE.LineLoop[] = [];
  private fourierArmGeo!: THREE.BufferGeometry;
  private fourierPathGeo!: THREE.BufferGeometry;
  private fourierGlowGeo!: THREE.BufferGeometry;
  private fourierBeaconGeo!: THREE.BufferGeometry;

  // 5. Golden Angle Phyllotaxis buffers (12,000 seeds)
  private phylloGeo!: THREE.BufferGeometry;
  private phylloWaveRadius = 0;
  private phylloLastFibIdx = -1;

  // 6. GPU Fractal interactive state
  private fractalPanX = 0;
  private fractalPanY = 0;
  private fractalWheelMult = 1.0;
  private fractalOrbitAngle = 2.86;
  private fractalDragActive = false;
  private fractalLastPtrX = 0;
  private fractalLastPtrY = 0;
  private fractalLastNoteAngle = 0;

  // 7. 4D Hopf Fibration buffers
  private hopfRotAngle = 0;
  private hopfBeadPhase = 0;
  private hopfLines: THREE.LineLoop[] = [];
  private hopfBeadsGeo!: THREE.BufferGeometry;
  private hopfLastChimePhase = 0;

  // 8. Chladni Acoustic Standing Wave buffers (36,000 particles)
  private chladniXY = new Float32Array(CHLADNI_COUNT * 2);
  private chladniPos = new Float32Array(CHLADNI_COUNT * 3);
  private chladniHeat = new Float32Array(CHLADNI_COUNT);
  private chladniGeo!: THREE.BufferGeometry;
  private chladniCycleTimer = 0;
  private chladniPresetIdx = 0;
  private chladniActiveN = 3;
  private chladniActiveM = 5;

  // 9. Klein Bottle buffers
  private kleinGeo!: THREE.BufferGeometry;
  private kleinSeamLines: THREE.LineLoop[] = [];
  private kleinProbeGeo!: THREE.BufferGeometry;
  private kleinProbeU = 0;
  private kleinLastFlip = 0;

  // 10. 3D Lissajous Knot buffers
  private lissLineGeo!: THREE.BufferGeometry;
  private lissGlowGeo!: THREE.BufferGeometry;
  private lissCometGeo!: THREE.BufferGeometry;
  private lissPhase = 0.65;
  private lissCometT = 0;
  private lissLastChime = 0;

  // 11. 3D Gielis Superformula buffers
  private superGeo!: THREE.BufferGeometry;
  private superMorphClock = 0;
  private superLastPresetIdx = 0;

  // 12. Double Pendulum Chaos Swarm buffers
  private pendulums: PendulumState[] = [];
  private pendTrails: Array<Array<[number, number]>> = [];
  private pendTrailGeo!: THREE.BufferGeometry;
  private pendBobGeo!: THREE.BufferGeometry;
  private pendHeroArmGeo!: THREE.BufferGeometry;
  private pendHeroJointGeo!: THREE.BufferGeometry;
  private pendElapsed = 0;
  private pendLastFlipTime = 0;
  private pendHeroFlips = 0;

  // 13. Quantum Hydrogen Orbital buffers (32,000 MCMC samples)
  private orbitalGeo!: THREE.BufferGeometry;
  private orbitalPhaseClock = 0;

  // 14. Gray-Scott Turing brush state
  private turingBrushActive = false;
  private turingBrushUv = new THREE.Vector2(0.5, 0.5);
  private turingSteps = 0;

  // 15. Three-Body Gravitational Chaos buffers
  private tbBodies: BodyState[] = [];
  private tbTrails: Array<Array<[number, number, number]>> = [[], [], []];
  private tbTrailGeos: THREE.BufferGeometry[] = [];
  private tbStarGeo!: THREE.BufferGeometry;
  private tbLastFlybyTime = 0;
  private tbFlybys = 0;

  // 16. Black Hole interactive orbit angles
  private bhYaw = 0.25;
  private bhPitch = 0.16;
  private bhDragActive = false;
  private bhLastPtrX = 0;
  private bhLastPtrY = 0;

  // 18. Poincaré disk {p,q} tiling state
  private pcGeom: PQGeometry = pqGeometry(7, 3);
  private pcUserA = new THREE.Vector2(0, 0);
  private pcFlowT = 0;
  private pcRot = 0;
  private pcWaveR = 0;
  private pcWaveAmp = 0;
  private pcWaveClock = 0;
  private pcWaves = 0;
  private pcDragActive = false;
  private pcLastPtrX = 0;
  private pcLastPtrY = 0;

  // 19. Poincaré section (Hénon–Heiles) state
  private hhOrbits: HHState[] = [];
  private hhTrails: Float32Array[] = [];
  private hhTrailHead: number[] = [];
  private hhTrailCount: number[] = [];
  private hhTime = 0;
  private hhPointCount = 0;
  private hhPointCursor = 0;
  private hhLastNote = 0;
  private hhPointGeo!: THREE.BufferGeometry;
  private hhHeadGeo!: THREE.BufferGeometry;
  private hhTrailGeo!: THREE.BufferGeometry;
  private hhBoundaryGeo!: THREE.BufferGeometry;
  private hhWellGeo!: THREE.BufferGeometry;
  private hhSheetMesh: THREE.Mesh | null = null;
  private hhTrailLine!: THREE.LineSegments;
  private hhHeadPoints!: THREE.Points;

  // 17. Custom Parametric Sandbox buffers
  private customLineGeo!: THREE.BufferGeometry;
  private customGlowGeo!: THREE.BufferGeometry;
  private customCometGeo!: THREE.BufferGeometry;
  private customFnX: CompiledExpr = (t) => Math.sin(t);
  private customFnY: CompiledExpr = (t) => Math.cos(t);
  private customFnZ: CompiledExpr = (t) => Math.sin(2 * t);
  private customError: string | null = null;
  private customCometT = 0;

  // Draw-to-Fourier interactive stroke state
  private fourierDrawing = false;
  private fourierRawStroke: Array<[number, number]> = [];

  // Split-Screen Three-Body Chaos Twin (m3 = 1.03)
  private tbChaosBodies: BodyState[] = [];
  private tbChaosTrails: Array<Array<[number, number, number]>> = [[], [], []];
  private tbChaosTrailGeos: THREE.BufferGeometry[] = [];
  private tbChaosStarGeo!: THREE.BufferGeometry;

  // 23. Kleinian limit set interactive state
  private lsYaw = 0.5;
  private lsPitch = 0.35;
  private lsWheelMult = 1.0;
  private lsDragActive = false;
  private lsLastPtrX = 0;
  private lsLastPtrY = 0;
  private lsBreath = 0;
  private lsNoteClock = 0;
  private lsWalk = new LimitSetWalk();
  private lsView: LimitSetView = { yaw: 0, pitch: 0, zoom: 1, re: 0, im: 0, theme: 0 };
  private bufferSize = new THREE.Vector2(1, 1);
  private frameMs = 16;

  // 18. 3D Mandelbulb interactive state
  private bulbYaw = 0.55;
  private bulbPitch = 0.28;
  private bulbDragActive = false;
  private bulbLastPtrX = 0;
  private bulbLastPtrY = 0;
  private bulbWheelMult = 1.0;

  // 20. 4D Regular Polytopes (Tesseract / 16-Cell / 24-Cell) buffers
  private polyEdgeGeo!: THREE.BufferGeometry;
  private polyGlowGeo!: THREE.BufferGeometry;
  private polyVertGeo!: THREE.BufferGeometry;
  private polyAngleXW = 0.45;
  private polyAngleYZ = 0.25;
  private polyAngleZW = 0.0;

  // 21. Complex Domain Coloring drag state
  private domainDragActive = false;

  // Pooled 3D ripples
  private ripples: RippleWave[] = [];
  private rippleMeshes: Array<{ line: THREE.LineLoop; points: THREE.Points }> = [];

  private projVec = new THREE.Vector3();

  constructor(
    container: HTMLElement,
    hudCanvas: HTMLCanvasElement,
    audio: GenerativeAudioEngine,
    initialParams: SimulatorParams,
    onTelemetry: (snap: TelemetrySnapshot) => void
  ) {
    this.container = container;
    this.hudCanvas = hudCanvas;
    const ctx = hudCanvas.getContext('2d');
    if (!ctx) throw new Error('Could not acquire 2D context for HUD overlay');
    this.hudCtx = ctx;
    this.audio = audio;
    this.params = { ...initialParams };
    this.onTelemetry = onTelemetry;
    this.chladniActiveN = initialParams.chladniN;
    this.chladniActiveM = initialParams.chladniM;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(0x0b0f19, 1);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(46, 1, 0.1, 160);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.minDistance = 2.0;
    this.controls.maxDistance = 30.0;
    this.controls.addEventListener('start', () => {
      this.isUserDragging = true;
    });
    this.controls.addEventListener('end', () => {
      this.isUserDragging = false;
    });

    // Build all 23 mathematical worlds
    this.buildStarfield();
    this.buildZetaScene();
    this.buildEulerScene();
    this.buildLorenzScene();
    this.buildFourierScene();
    this.buildPhyllotaxisScene();
    this.buildFractalScene();
    this.buildHopfScene();
    this.buildChladniScene();
    this.buildKleinScene();
    this.buildLissajousScene();
    this.buildSuperformulaScene();
    this.buildPendulumScene();
    this.buildOrbitalScene();
    this.buildTuringScene();
    this.buildThreeBodyScene();
    this.buildBlackHoleScene();
    this.buildPoincareScene();
    this.buildHenonHeilesScene();
    this.buildCustomScene();
    this.buildMandelbulbScene();
    this.buildTesseractScene();
    this.buildDomainScene();
    this.limitSet = new LimitSetRenderer();
    this.buildRipplePool();

    this.tbChaosGroup.visible = false;
    this.scene.add(
      this.zetaGroup,
      this.eulerGroup,
      this.lorenzGroup,
      this.fourierGroup,
      this.phylloGroup,
      this.hopfGroup,
      this.chladniGroup,
      this.kleinGroup,
      this.lissGroup,
      this.superGroup,
      this.pendulumGroup,
      this.orbitalGroup,
      this.threeBodyGroup,
      this.tbChaosGroup,
      this.customGroup,
      this.tesseractGroup,
      this.hhGroup,
      this.rippleGroup
    );
    preloadHudMathFonts();

    // Postprocessing Pipeline: Render (MSAA) -> Long-Exposure Afterimage -> HDR UnrealBloom -> Highlight Roll-off + Dither
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.afterimagePass = new AfterimagePass(0.0);
    this.afterimagePass.enabled = initialParams.longExposure > 0.02;
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), initialParams.bloomStrength, 0.55, 0.25);
    this.gradePass = new ShaderPass(GRADE_SHADER);
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.afterimagePass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.gradePass);

    // Bind events (including fractal pan/zoom, Turing brush, Black Hole orbit)
    this.handleResize = this.handleResize.bind(this);
    this.handleDoubleClick = this.handleDoubleClick.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handleWheel = this.handleWheel.bind(this);

    window.addEventListener('resize', this.handleResize);
    const dom = this.renderer.domElement;
    dom.addEventListener('dblclick', this.handleDoubleClick);
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('pointercancel', this.handlePointerUp);
    dom.addEventListener('wheel', this.handleWheel, { passive: false });
    this.handleResize();

    this.applyTheme(initialParams.theme);
    this.recompileCustom();
    this.resetZeta(11.8);
    this.setMode('zeta');

    this.loop = this.loop.bind(this);
    this.rafId = requestAnimationFrame(this.loop);
  }

  public setWaveCanvas(canvas: HTMLCanvasElement | null): void {
    this.waveCanvas = canvas;
  }

  public setLanguage(lang: Language): void {
    this.lang = lang;
  }

  public getCustomError(): string | null {
    return this.customError;
  }

  public setInteractionCallbacks(
    onDrawnCurveReady: () => void,
    onDomainPoleDrag: (re: number, im: number) => void
  ): void {
    this.onDrawnCurveReady = onDrawnCurveReady;
    this.onDomainPoleDrag = onDomainPoleDrag;
  }

  public setCameraPreset(preset: CameraAnglePreset): void {
    if (preset === 'orbit') {
      this.resetCamera();
      return;
    }
    if (this.mode === 'blackhole') {
      if (preset === 'top') {
        this.bhPitch = 0.95;
      } else {
        this.bhPitch = 0.06;
        this.bhYaw = 0.08;
      }
      return;
    }
    if (this.mode === 'mandelbulb') {
      if (preset === 'top') {
        this.bulbPitch = 1.25;
        this.bulbWheelMult = 1.0;
      } else {
        this.bulbPitch = 0.18;
        this.bulbWheelMult = 1.72;
      }
      return;
    }
    if (this.mode === 'limitset') {
      this.lsPitch = preset === 'top' ? 1.2 : 0.22;
      this.lsWheelMult = preset === 'top' ? 1.0 : 2.4;
      return;
    }
    if (preset === 'top') {
      this.controls.target.set(0, 0, 0);
      this.camera.position.set(0, 9.8, 0.01);
      this.controls.update();
    } else if (preset === 'macro') {
      this.resetCamera();
      const offset = this.camera.position.clone().sub(this.controls.target).multiplyScalar(0.52);
      this.camera.position.copy(this.controls.target).add(offset);
      this.controls.update();
    }
  }

  public getGlCanvas(): HTMLCanvasElement {
    this.renderActiveFrame();
    return this.renderer.domElement;
  }

  public applyTheme(theme: ColorTheme): void {
    const idx = THEME_INDEX[theme] ?? 0;
    this.renderer.setClearColor(THEME_BG_HEX[theme] ?? 0x0b0f19, 1);
    for (const mat of ACTIVE_PARTICLE_MATS) {
      if (mat.uniforms.uTheme) mat.uniforms.uTheme.value = idx;
    }
    if (this.fractalMat) this.fractalMat.uniforms.uTheme.value = idx;
    if (this.blackHoleMat) this.blackHoleMat.uniforms.uTheme.value = idx;
    if (this.poincareMat) this.poincareMat.uniforms.uTheme.value = idx;
    if (this.turingRenderMat) this.turingRenderMat.uniforms.uTheme.value = idx;
    if (this.mandelbulbMat) this.mandelbulbMat.uniforms.uTheme.value = idx;
    if (this.domainMat) this.domainMat.uniforms.uTheme.value = idx;
  }

  /** Renders a crisp HUD-free PNG artwork snapshot and triggers immediate download */
  public captureSnapshot(): void {
    this.renderActiveFrame();
    const url = this.renderer.domElement.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `math-cosmos-${this.mode}-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  /** Starts 60fps WebM canvas video recording */
  public startRecording(): boolean {
    if (this.mediaRecorder || typeof MediaRecorder === 'undefined') return false;
    try {
      const stream = this.renderer.domElement.captureStream(60);
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      this.recordedChunks = [];
      const mr = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_500_000 });
      mr.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) this.recordedChunks.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(this.recordedChunks, { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `math-cosmos-${this.mode}-${Date.now()}.webm`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        this.recordedChunks = [];
      };
      mr.start();
      this.mediaRecorder = mr;
      return true;
    } catch {
      this.mediaRecorder = null;
      return false;
    }
  }

  public stopRecording(): void {
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
    }
    this.mediaRecorder = null;
  }

  public updateParams(next: Partial<SimulatorParams>): void {
    const prev = this.params;
    this.params = { ...this.params, ...next };

    if (next.theme !== undefined && next.theme !== prev.theme) {
      this.applyTheme(next.theme);
    }
    if (next.zetaDepth3D !== undefined && Math.abs(next.zetaDepth3D - prev.zetaDepth3D) > 0.001 && this.mode === 'zeta') {
      this.resetCamera();
    }
    if (next.eulerHeight3D !== undefined && Math.abs(next.eulerHeight3D - prev.eulerHeight3D) > 0.001 && this.mode === 'euler') {
      this.resetCamera();
    }
    if (next.eulerAutoAnim === false) {
      this.eulerAnimProgress = this.params.eulerN + 1;
    }
    if (next.fourierPreset !== undefined && next.fourierPreset !== prev.fourierPreset) {
      this.fourierTrail = [];
      this.fourierTime = 0;
    }
    if (next.fourierDepth3D !== undefined && Math.abs(next.fourierDepth3D - prev.fourierDepth3D) > 0.001 && this.mode === 'fourier') {
      this.resetCamera();
    }
    if (next.fractalType !== undefined && next.fractalType !== prev.fractalType) {
      this.fractalPanX = next.fractalType === 'mandelbrot' ? -0.55 : 0;
      this.fractalPanY = 0;
      this.fractalWheelMult = 1.0;
    }
    if (next.chladniN !== undefined || next.chladniM !== undefined) {
      this.chladniActiveN = this.params.chladniN;
      this.chladniActiveM = this.params.chladniM;
      this.burstChladniParticles(0.18);
      const pitch = Math.min(0.92, 0.15 + ((this.chladniActiveN + this.chladniActiveM) / 20) * 0.72);
      this.audio.triggerNote(pitch, 0.75, 0, true);
    }
    if (next.pendAngleDeg !== undefined || next.pendSwarmCount !== undefined) {
      this.dropPendulumSwarm();
    }
    if (next.orbN !== undefined || next.orbL !== undefined || next.orbM !== undefined) {
      // Clamp quantum constraints: 0 <= l <= n - 1, -l <= m <= l
      const n = Math.max(1, Math.min(5, this.params.orbN));
      const l = Math.max(0, Math.min(n - 1, this.params.orbL));
      const m = Math.max(-l, Math.min(l, this.params.orbM));
      this.params.orbN = n;
      this.params.orbL = l;
      this.params.orbM = m;
      this.resampleOrbital();
      this.audio.triggerNote(0.2 + (n + l) * 0.09, 0.72, 0, true);
    }
    if (next.tbPreset !== undefined || next.tbMass3 !== undefined) {
      this.resetThreeBody();
    }
    if (next.customX !== undefined || next.customY !== undefined || next.customZ !== undefined) {
      this.recompileCustom();
    }
    if (next.fourierDrawMode !== undefined && this.mode === 'fourier') {
      this.controls.enabled = !next.fourierDrawMode;
      if (next.fourierDrawMode) {
        this.fourierRawStroke = [];
        this.resetCamera();
      }
    }
    if (next.longExposure !== undefined) {
      this.afterimagePass.enabled = next.longExposure > 0.02;
      if (next.longExposure <= 0.02) {
        this.clearAfterimageNextFrame = true;
      }
    }
    if (next.limitTraceRe !== undefined || next.limitTraceIm !== undefined) {
      [this.params.limitTraceRe, this.params.limitTraceIm] = clampMaskitTrace(
        this.params.limitTraceRe,
        this.params.limitTraceIm
      );
    }
    if (next.poincareP !== undefined || next.poincareQ !== undefined) {
      const [pp, qq] = clampHyperbolicPQ(this.params.poincareP, this.params.poincareQ);
      this.params.poincareP = pp;
      this.params.poincareQ = qq;
      this.pcGeom = pqGeometry(pp, qq);
      this.pcWaveClock = 99; // launch a fresh hyperbolic circle immediately
      this.audio.triggerNote(Math.min(0.92, 0.18 + (pp + qq) * 0.04), 0.7, 0, true);
    }
    if (next.poincareModel !== undefined && next.poincareModel !== prev.poincareModel) {
      this.pcUserA.set(0, 0);
    }
    if (
      (next.hhEnergy !== undefined && next.hhEnergy !== prev.hhEnergy) ||
      (next.hhOrbits !== undefined && next.hhOrbits !== prev.hhOrbits)
    ) {
      this.resetPoincareSection();
    }
  }

  public setMode(mode: FormulaMode): void {
    this.mode = mode;
    this.clearAfterimageNextFrame = true;
    this.zetaGroup.visible = mode === 'zeta';
    this.eulerGroup.visible = mode === 'euler';
    this.lorenzGroup.visible = mode === 'lorenz';
    this.fourierGroup.visible = mode === 'fourier';
    this.phylloGroup.visible = mode === 'phyllotaxis';
    this.hopfGroup.visible = mode === 'hopf';
    this.chladniGroup.visible = mode === 'chladni';
    this.kleinGroup.visible = mode === 'klein';
    this.lissGroup.visible = mode === 'lissajous';
    this.superGroup.visible = mode === 'superformula';
    this.pendulumGroup.visible = mode === 'pendulum';
    this.orbitalGroup.visible = mode === 'orbital';
    this.threeBodyGroup.visible = mode === 'threebody';
    this.tbChaosGroup.visible = false;
    this.customGroup.visible = mode === 'custom';
    this.tesseractGroup.visible = mode === 'tesseract';
    this.hhGroup.visible = mode === 'poincaresection';

    // Disable 3D OrbitControls on fullscreen 2D/raymarching/paint/draw modes
    const isFullscreenShader =
      mode === 'fractal' ||
      mode === 'turing' ||
      mode === 'blackhole' ||
      mode === 'mandelbulb' ||
      mode === 'poincare' ||
      mode === 'domain' ||
      mode === 'limitset';
    // Lines and points need MSAA; full-screen shaders have no edges for it to smooth
    this.setComposerSamples(isFullscreenShader ? 0 : COMPOSER_MSAA);
    this.controls.enabled = !isFullscreenShader && !(mode === 'fourier' && this.params.fourierDrawMode);
    this.ripples = [];

    if (mode === 'euler') {
      this.eulerAnimProgress = 0;
      this.eulerLastCompletedK = -1;
    } else if (mode === 'fourier') {
      this.fourierTrail = [];
      this.fourierTime = 0;
    } else if (mode === 'chladni') {
      this.burstChladniParticles(0.32);
    } else if (mode === 'pendulum') {
      this.dropPendulumSwarm();
    } else if (mode === 'threebody') {
      this.resetThreeBody();
    } else if (mode === 'turing' && this.turingSteps === 0) {
      this.reseedTuring();
    }
    this.resetCamera();
  }

  private setComposerSamples(samples: number): void {
    const { renderTarget1, renderTarget2 } = this.composer;
    if (renderTarget1.samples === samples) return;
    for (const rt of [renderTarget1, renderTarget2]) {
      rt.samples = samples;
      rt.dispose(); // three.js re-allocates it with the new sample count on next use
    }
  }

  public resetCamera(): void {
    if (this.mode === 'fractal') {
      this.fractalPanX = this.params.fractalType === 'mandelbrot' ? -0.55 : 0;
      this.fractalPanY = 0;
      this.fractalWheelMult = 1.0;
      return;
    }
    if (this.mode === 'blackhole') {
      this.bhYaw = 0.25;
      this.bhPitch = 0.16;
      return;
    }
    if (this.mode === 'mandelbulb') {
      this.bulbYaw = 0.55;
      this.bulbPitch = 0.28;
      this.bulbWheelMult = 1.0;
      return;
    }
    if (this.mode === 'limitset') {
      this.lsYaw = 0.5;
      this.lsPitch = 0.35;
      this.lsWheelMult = 1.0;
      return;
    }
    if (this.mode === 'poincare') {
      this.pcUserA.set(0, 0);
      return;
    }
    if (this.mode === 'turing' || this.mode === 'domain') return;

    if (this.mode === 'zeta') {
      const has3D = this.params.zetaDepth3D > 0.04;
      this.controls.target.set(0.45, 0, 0);
      this.camera.position.set(has3D ? 3.2 : 0.45, has3D ? 1.85 : 0, has3D ? 6.6 : 7.4);
    } else if (this.mode === 'euler') {
      const has3D = this.params.eulerHeight3D > 0.04;
      this.controls.target.set(0.25, 0.55, 0);
      this.camera.position.set(has3D ? 2.9 : 0.25, has3D ? 2.6 : 0.55, has3D ? 5.9 : 6.8);
    } else if (this.mode === 'lorenz') {
      this.controls.target.set(0, 0, 0);
      this.camera.position.set(2.1, 2.0, 11.4);
    } else if (this.mode === 'fourier') {
      const has3D = this.params.fourierDepth3D > 0.05 && !this.params.fourierDrawMode;
      this.controls.target.set(0.2, 0, 0);
      this.camera.position.set(has3D ? 4.4 : 0.2, has3D ? 2.2 : 0, has3D ? 7.4 : 7.6);
    } else if (this.mode === 'phyllotaxis') {
      this.controls.target.set(0, 0, 0);
      this.camera.position.set(0, 3.4, 7.6);
    } else if (this.mode === 'hopf') {
      this.controls.target.set(0, 0, 0);
      this.camera.position.set(6.2, 3.6, 6.8);
    } else if (this.mode === 'chladni') {
      this.controls.target.set(0, 0, 0);
      this.camera.position.set(0.0, 5.2, 4.9);
    } else if (this.mode === 'klein') {
      this.controls.target.set(0, 0, 0);
      this.camera.position.set(4.9, 3.3, 6.2);
    } else if (this.mode === 'lissajous') {
      this.controls.target.set(0, 0, 0);
      this.camera.position.set(4.2, 2.8, 6.6);
    } else if (this.mode === 'superformula') {
      this.controls.target.set(0, 0, 0);
      this.camera.position.set(3.8, 2.4, 5.6);
    } else if (this.mode === 'pendulum') {
      this.controls.target.set(0.2, -0.35, 0);
      this.camera.position.set(0.2, -0.35, 7.6);
    } else if (this.mode === 'orbital') {
      this.controls.target.set(0, 0, 0);
      this.camera.position.set(4.8, 2.6, 5.6);
    } else if (this.mode === 'threebody') {
      this.controls.target.set(0, 0, 0);
      this.camera.position.set(0.4, 1.4, 7.2);
    } else if (this.mode === 'custom') {
      this.controls.target.set(0, 0, 0);
      this.camera.position.set(4.6, 3.1, 6.8);
    } else if (this.mode === 'tesseract') {
      this.controls.target.set(0, 0, 0);
      this.camera.position.set(3.8, 2.5, 6.2);
    } else if (this.mode === 'poincaresection') {
      this.controls.target.set(0, 0, 0);
      this.camera.position.set(1.3, 0.75, 7.1);
    }
    this.controls.update();
  }

  public resampleOrbital(): void {
    if (!this.orbitalGeo) return;
    const pos = this.orbitalGeo.attributes.position.array as Float32Array;
    const heat = this.orbitalGeo.attributes.aHeat.array as Float32Array;
    sampleHydrogenOrbitalCloud(
      this.params.orbN,
      this.params.orbL,
      this.params.orbM,
      ORBITAL_COUNT,
      pos,
      heat
    );
    this.orbitalGeo.attributes.position.needsUpdate = true;
    this.orbitalGeo.attributes.aHeat.needsUpdate = true;
  }

  public reseedTuring(): void {
    if (!this.turingRT_A || !this.turingRT_B) return;
    const data = new Float32Array(TURING_RES * TURING_RES * 4);
    // Organic Fibonacci-like nuclei distribution so lush coral/labyrinth branches bloom quickly
    const nuclei: Array<[number, number, number]> = [[0, 0, 0.032]];
    for (let k = 0; k < 15; k++) {
      const angle = k * 2.39996323; // Golden angle
      const rad = 0.075 + 0.022 * Math.sqrt(k + 1) * 2.1;
      nuclei.push([rad * Math.cos(angle), rad * Math.sin(angle), 0.014 + (k % 3) * 0.004]);
    }
    for (let y = 0; y < TURING_RES; y++) {
      for (let x = 0; x < TURING_RES; x++) {
        const idx = (y * TURING_RES + x) * 4;
        const nx = x / TURING_RES - 0.5;
        const ny = y / TURING_RES - 0.5;
        let seedB = 0;
        for (let k = 0; k < nuclei.length; k++) {
          const [cx, cy, rr] = nuclei[k];
          if (Math.hypot(nx - cx, ny - cy) < rr) {
            seedB = 1;
            break;
          }
        }
        if (seedB > 0) {
          data[idx] = 0.22 + Math.random() * 0.14;
          data[idx + 1] = 0.72 + Math.random() * 0.24;
        } else {
          data[idx] = 1.0;
          data[idx + 1] = 0.0;
        }
        data[idx + 3] = 1.0;
      }
    }
    const seedTex = new THREE.DataTexture(data, TURING_RES, TURING_RES, THREE.RGBAFormat, THREE.FloatType);
    seedTex.needsUpdate = true;

    const copyMat = new THREE.MeshBasicMaterial({ map: seedTex });
    const copyScene = new THREE.Scene();
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), copyMat);
    copyScene.add(quad);

    const prevTarget = this.renderer.getRenderTarget();
    this.renderer.setRenderTarget(this.turingRT_A);
    this.renderer.render(copyScene, this.orthoCamera);
    this.renderer.setRenderTarget(this.turingRT_B);
    this.renderer.render(copyScene, this.orthoCamera);
    this.renderer.setRenderTarget(prevTarget);

    seedTex.dispose();
    copyMat.dispose();
    quad.geometry.dispose();

    // Pre-warm 380 GPU PDE steps so lush coral/mitosis/labyrinth patterns bloom immediately on Frame 1
    this.turingSteps = 0;
    this.stepTuringGpuPasses(380, false);
  }

  public resetThreeBody(): void {
    this.tbBodies = createThreeBodyPreset(this.params.tbPreset, this.params.tbMass3);
    this.tbTrails = [[], [], []];
    this.tbFlybys = 0;

    // Shadow Chaos Twin for Split-Screen A|B Comparison (nudged by +0.03 mass!)
    this.tbChaosBodies = createThreeBodyPreset(this.params.tbPreset, this.params.tbMass3 + 0.03);
    this.tbChaosTrails = [[], [], []];

    const prewarmSystem = (bodies: BodyState[], trails: Array<Array<[number, number, number]>>, steps: number) => {
      const S = 1.85;
      for (let step = 0; step < steps; step++) {
        for (let s = 0; s < 5; s++) {
          stepThreeBodyVerlet(bodies, 0.0024);
        }
        let comX = 0;
        let comY = 0;
        let comZ = 0;
        let mSum = 0;
        for (let i = 0; i < 3; i++) {
          const b = bodies[i];
          comX += b.x * b.m;
          comY += b.y * b.m;
          comZ += b.z * b.m;
          mSum += b.m;
        }
        comX /= mSum;
        comY /= mSum;
        comZ /= mSum;
        for (let i = 0; i < 3; i++) {
          const b = bodies[i];
          trails[i].push([(b.x - comX) * S, (b.y - comY) * S, (b.z - comZ) * S]);
        }
      }
    };

    prewarmSystem(this.tbBodies, this.tbTrails, 280);
    // Give the chaos twin extra evolution time so orbital divergence is immediately dramatic!
    prewarmSystem(this.tbChaosBodies, this.tbChaosTrails, 620);
    for (let i = 0; i < 3; i++) {
      if (this.tbChaosTrails[i].length > TB_TRAIL_LEN) {
        this.tbChaosTrails[i] = this.tbChaosTrails[i].slice(-TB_TRAIL_LEN);
      }
    }
  }

  /** Re-seeds all Hénon–Heiles orbits on Σ and pre-integrates a first portrait. */
  public resetPoincareSection(): void {
    if (!this.hhPointGeo) return;
    const E = Math.max(0.01, Math.min(HH_ESCAPE_ENERGY - 0.0008, this.params.hhEnergy));
    const N = Math.max(4, Math.min(MAX_HH_ORBITS, Math.round(this.params.hhOrbits)));
    this.hhOrbits = seedHenonHeilesOrbits(E, N);
    this.hhTrails = [];
    this.hhTrailHead = [];
    this.hhTrailCount = [];
    for (let i = 0; i < N; i++) {
      this.hhTrails.push(new Float32Array(HH_TRAIL_LEN * 3));
      this.hhTrailHead.push(0);
      this.hhTrailCount.push(0);
    }
    this.hhPointCount = 0;
    this.hhPointCursor = 0;
    this.hhTime = 0;
    this.hhPointGeo.setDrawRange(0, 0);

    // Σ boundary: y² + p_y² − 2y³/3 = 2E  (pₓ = 0)
    const bnd = hhSectionBoundary(E, 180);
    const bArr = this.hhBoundaryGeo.attributes.position.array as Float32Array;
    bArr.fill(0);
    for (let i = 0; i < bnd.length && i < 2 * 181; i++) {
      bArr[i * 3] = (bnd[i][0] - HH_Y_CENTER) * HH_SCALE;
      bArr[i * 3 + 1] = bnd[i][1] * HH_SCALE;
      bArr[i * 3 + 2] = 0;
    }
    this.hhBoundaryGeo.setDrawRange(0, Math.min(bnd.length, 2 * 181));
    this.hhBoundaryGeo.attributes.position.needsUpdate = true;
    this.hhBoundaryGeo.computeBoundingSphere();

    // Translucent Σ sheet
    if (this.hhSheetMesh) {
      this.hhGroup.remove(this.hhSheetMesh);
      this.hhSheetMesh.geometry.dispose();
      (this.hhSheetMesh.material as THREE.Material).dispose();
    }
    const shape = new THREE.Shape(
      bnd.map(([y, py]) => new THREE.Vector2((y - HH_Y_CENTER) * HH_SCALE, py * HH_SCALE))
    );
    this.hhSheetMesh = new THREE.Mesh(
      new THREE.ShapeGeometry(shape, 1),
      new THREE.MeshBasicMaterial({
        color: 0x1d6f9a,
        transparent: true,
        opacity: 0.11,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.hhGroup.add(this.hhSheetMesh);

    // Equipotential V(x, y) = E, drawn in the p_y = 0 slice (scene XZ-plane)
    const wArr = this.hhWellGeo.attributes.position.array as Float32Array;
    const V = (x: number, y: number) => 0.5 * (x * x + y * y) + x * x * y - (y * y * y) / 3;
    for (let k = 0; k < 240; k++) {
      const phi = (k / 240) * Math.PI * 2;
      const cx = Math.cos(phi);
      const cy = Math.sin(phi);
      // march to the first crossing (the bounded component), then bisect
      let lo = 0;
      let hi = 0;
      while (hi < 1.25 && V(hi * cx, hi * cy) < E) {
        lo = hi;
        hi += 0.01;
      }
      for (let it = 0; it < 30; it++) {
        const mid = 0.5 * (lo + hi);
        if (V(mid * cx, mid * cy) < E) lo = mid;
        else hi = mid;
      }
      wArr[k * 3] = (lo * cy - HH_Y_CENTER) * HH_SCALE;
      wArr[k * 3 + 1] = 0;
      wArr[k * 3 + 2] = lo * cx * HH_SCALE;
    }
    this.hhWellGeo.attributes.position.needsUpdate = true;
    this.hhWellGeo.computeBoundingSphere();

    // Pre-integrate so islands and the chaotic sea are already visible on frame 1
    this.integrateHenonHeiles(700, false);
  }

  public clearPoincareSection(): void {
    this.hhPointCount = 0;
    this.hhPointCursor = 0;
    if (this.hhPointGeo) this.hhPointGeo.setDrawRange(0, 0);
  }

  public recompileCustom(): void {
    const rx = compileMathExpression(this.params.customX);
    const ry = compileMathExpression(this.params.customY);
    const rz = compileMathExpression(this.params.customZ);
    this.customError = rx.error || ry.error || rz.error;
    if (rx.fn) this.customFnX = rx.fn;
    if (ry.fn) this.customFnY = ry.fn;
    if (rz.fn) this.customFnZ = rz.fn;
  }

  public dropPendulumSwarm(): void {
    const baseRad = (this.params.pendAngleDeg * Math.PI) / 180;
    this.pendulums = [];
    this.pendTrails = [];
    for (let i = 0; i < MAX_PENDULUMS; i++) {
      // Microscopic 0.0005 rad separation demonstrates pure Butterfly Effect!
      const eps = (i - MAX_PENDULUMS * 0.5) * 0.0005;
      this.pendulums.push({
        th1: baseRad + eps,
        th2: baseRad * 0.92 - eps * 0.5,
        w1: 0,
        w2: 0,
      });
      this.pendTrails.push([]);
    }
    this.pendElapsed = 0;
    this.pendHeroFlips = 0;
  }

  public resetZeta(startT = 0): void {
    this.zetaT = startT;
    this.zetaPoints = [];
    this.ripples = [];
    this.zetaDetectedZeros = [];
    this.zetaLastZeroIdx = -1;

    if (startT > 0) {
      const from = Math.max(0, startT - 14.0);
      for (let tt = from; tt <= startT; tt += 0.025) {
        const [re, im] = computeZetaCritical(tt);
        this.zetaPoints.push({ t: tt, re, im, mag: Math.hypot(re, im) });
      }
      for (let i = 0; i < KNOWN_RIEMANN_ZEROS.length; i++) {
        if (KNOWN_RIEMANN_ZEROS[i] < startT - 0.15) this.zetaLastZeroIdx = i;
      }
    }
  }

  public jumpToNextZero(): void {
    const next = KNOWN_RIEMANN_ZEROS.find((z) => z > this.zetaT + 0.5) ?? KNOWN_RIEMANN_ZEROS[0];
    this.resetZeta(Math.max(0, next - 1.35));
  }

  public replayEuler(): void {
    this.eulerAnimProgress = 0;
    this.eulerLastCompletedK = -1;
    this.ripples = [];
  }

  public clearFourierTrail(): void {
    this.fourierTrail = [];
    this.fourierTime = 0;
  }

  public burstChladniParticles(amount = 0.45): void {
    for (let i = 0; i < CHLADNI_COUNT; i++) {
      const i2 = i * 2;
      if (Math.random() < amount) {
        this.chladniXY[i2] = Math.random() * 2 - 1;
        this.chladniXY[i2 + 1] = Math.random() * 2 - 1;
      } else {
        this.chladniXY[i2] = Math.max(-1, Math.min(1, this.chladniXY[i2] + (Math.random() - 0.5) * 0.25));
        this.chladniXY[i2 + 1] = Math.max(-1, Math.min(1, this.chladniXY[i2 + 1] + (Math.random() - 0.5) * 0.25));
      }
    }
  }

  public reseedLorenz(): void {
    let x = 0.1;
    let y = 0.0;
    let z = 0.0;
    const { sigma, rho, beta } = this.params;
    const dt = 0.0045;
    for (let i = 0; i < 600; i++) {
      const dx = sigma * (y - x);
      const dy = x * (rho - z) - y;
      const dz = x * y - beta * z;
      x += dx * dt;
      y += dy * dt;
      z += dz * dt;
    }

    for (let i = 0; i < LORENZ_COUNT; i++) {
      const dx = sigma * (y - x);
      const dy = x * (rho - z) - y;
      const dz = x * y - beta * z;
      x += dx * dt;
      y += dy * dt;
      z += dz * dt;

      const px = x + (Math.random() - 0.5) * 0.55;
      const py = y + (Math.random() - 0.5) * 0.55;
      const pz = z + (Math.random() - 0.5) * 0.55;
      const i3 = i * 3;
      this.lorenzPos[i3] = px;
      this.lorenzPos[i3 + 1] = py;
      this.lorenzPos[i3 + 2] = pz;

      this.lorenzRenderPos[i3] = px * 0.16;
      this.lorenzRenderPos[i3 + 1] = (pz - 25.0) * 0.16;
      this.lorenzRenderPos[i3 + 2] = py * 0.16;
      this.lorenzHeat[i] = Math.min(1, Math.hypot(dx, dy, dz) / 92.0);
    }

    this.lorenzProbe = { x: 1.5, y: 2.1, z: 24.0, prevX: 1.5, trail: [] };
    this.lorenzLobeSwitches = 0;
    if (this.lorenzGeo) {
      (this.lorenzGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (this.lorenzGeo.attributes.aHeat as THREE.BufferAttribute).needsUpdate = true;
    }
  }

  // =========================================================================
  // SCENE BUILDERS (ALL 8 FORMULAS)
  // =========================================================================
  private buildStarfield(): void {
    const count = 1400;
    const pos = new Float32Array(count * 3);
    const heat = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const r = 18 + Math.random() * 56;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      heat[i] = Math.random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aHeat', new THREE.BufferAttribute(heat, 1));
    this.scene.add(new THREE.Points(geo, createParticleMaterial(28.0, 0.24, 1)));
  }

  private buildZetaScene(): void {
    this.zetaGroup.add(createAxisLines(3.6, true));
    this.zetaGroup.add(createCircleLine(1.0, 0x00f2fe, 0.18));
    this.zetaGroup.add(createCircleLine(2.0, 0x7361d9, 0.1));

    this.zetaLineGeo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(new Float32Array(MAX_ZETA_POINTS * 3), 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    const colAttr = new THREE.BufferAttribute(new Float32Array(MAX_ZETA_POINTS * 3), 3);
    colAttr.setUsage(THREE.DynamicDrawUsage);
    this.zetaLineGeo.setAttribute('position', posAttr);
    this.zetaLineGeo.setAttribute('color', colAttr);
    this.zetaLineGeo.setDrawRange(0, 0);
    this.zetaGroup.add(
      new THREE.Line(
        this.zetaLineGeo,
        new THREE.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );

    this.zetaGlowGeo = new THREE.BufferGeometry();
    const gPos = new THREE.BufferAttribute(new Float32Array(MAX_ZETA_POINTS * 3), 3);
    gPos.setUsage(THREE.DynamicDrawUsage);
    const gHeat = new THREE.BufferAttribute(new Float32Array(MAX_ZETA_POINTS), 1);
    gHeat.setUsage(THREE.DynamicDrawUsage);
    this.zetaGlowGeo.setAttribute('position', gPos);
    this.zetaGlowGeo.setAttribute('aHeat', gHeat);
    this.zetaGlowGeo.setDrawRange(0, 0);
    this.zetaGroup.add(new THREE.Points(this.zetaGlowGeo, createParticleMaterial(56.0, 0.24, 0)));

    this.zetaBeaconGeo = new THREE.BufferGeometry();
    this.zetaBeaconGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    this.zetaBeaconGeo.setAttribute('aHeat', new THREE.BufferAttribute(new Float32Array([0.96, 0.78]), 1));
    this.zetaGroup.add(new THREE.Points(this.zetaBeaconGeo, createParticleMaterial(155.0, 0.95, 0)));
  }

  private buildEulerScene(): void {
    this.eulerGroup.add(createAxisLines(3.8, true));
    this.eulerGroup.add(createCircleLine(1.0, 0x00f2fe, 0.42, 96));

    this.eulerArcGeo = new THREE.BufferGeometry();
    this.eulerArcGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(65 * 3), 3));
    this.eulerGroup.add(
      new THREE.Line(
        this.eulerArcGeo,
        new THREE.LineBasicMaterial({
          color: 0xff2a85,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );

    this.eulerLineGeo = new THREE.BufferGeometry();
    this.eulerLineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(32 * 3), 3));
    this.eulerLineGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(32 * 3), 3));
    this.eulerGroup.add(
      new THREE.Line(
        this.eulerLineGeo,
        new THREE.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );

    this.eulerBeamGeo = new THREE.BufferGeometry();
    this.eulerBeamGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(1200 * 3), 3));
    this.eulerBeamGeo.setAttribute('aHeat', new THREE.BufferAttribute(new Float32Array(1200), 1));
    this.eulerBeamGeo.setDrawRange(0, 0);
    this.eulerGroup.add(new THREE.Points(this.eulerBeamGeo, createParticleMaterial(54.0, 0.3, 0)));

    this.eulerGuideGeo = new THREE.BufferGeometry();
    this.eulerGuideGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    this.eulerGroup.add(
      new THREE.Line(
        this.eulerGuideGeo,
        new THREE.LineBasicMaterial({
          color: 0xff7eb6,
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );

    this.eulerBeaconGeo = new THREE.BufferGeometry();
    this.eulerBeaconGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    this.eulerBeaconGeo.setAttribute('aHeat', new THREE.BufferAttribute(new Float32Array([0.92, 0.98]), 1));
    this.eulerGroup.add(new THREE.Points(this.eulerBeaconGeo, createParticleMaterial(150.0, 0.96, 0)));
  }

  private buildLorenzScene(): void {
    this.lorenzGeo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(this.lorenzRenderPos, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    const heatAttr = new THREE.BufferAttribute(this.lorenzHeat, 1);
    heatAttr.setUsage(THREE.DynamicDrawUsage);
    this.lorenzGeo.setAttribute('position', posAttr);
    this.lorenzGeo.setAttribute('aHeat', heatAttr);
    this.lorenzGroup.add(new THREE.Points(this.lorenzGeo, createParticleMaterial(24.0, 0.13, 0)));

    this.lorenzProbeLineGeo = new THREE.BufferGeometry();
    this.lorenzProbeLineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(96 * 3), 3));
    this.lorenzProbeLineGeo.setDrawRange(0, 0);
    this.lorenzGroup.add(
      new THREE.Line(
        this.lorenzProbeLineGeo,
        new THREE.LineBasicMaterial({
          color: 0xffd6ec,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );

    this.lorenzProbeBeaconGeo = new THREE.BufferGeometry();
    this.lorenzProbeBeaconGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3));
    this.lorenzProbeBeaconGeo.setAttribute('aHeat', new THREE.BufferAttribute(new Float32Array([1.0]), 1));
    this.lorenzGroup.add(new THREE.Points(this.lorenzProbeBeaconGeo, createParticleMaterial(165.0, 0.98, 0)));
    this.reseedLorenz();
  }

  private buildFourierScene(): void {
    this.fourierGroup.add(createAxisLines(3.6, true));

    const unitCircle = new Float32Array(64 * 3);
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      unitCircle[i * 3] = Math.cos(a);
      unitCircle[i * 3 + 1] = Math.sin(a);
      unitCircle[i * 3 + 2] = 0;
    }

    for (let i = 0; i < MAX_FOURIER_CIRCLES; i++) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(unitCircle.slice(), 3));
      const mat = new THREE.LineBasicMaterial({
        color: i === 0 ? 0x00f2fe : 0x38bdf8,
        transparent: true,
        opacity: Math.max(0.12, 0.36 - i * 0.01),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const loop = new THREE.LineLoop(geo, mat);
      loop.visible = false;
      this.fourierCircles.push(loop);
      this.fourierGroup.add(loop);
    }

    // Rotating epicycle arm chain
    this.fourierArmGeo = new THREE.BufferGeometry();
    this.fourierArmGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((MAX_FOURIER_CIRCLES + 2) * 3), 3));
    this.fourierGroup.add(
      new THREE.Line(
        this.fourierArmGeo,
        new THREE.LineBasicMaterial({
          color: 0x93e9ff,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );

    // Traced luminous curve
    this.fourierPathGeo = new THREE.BufferGeometry();
    this.fourierPathGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_FOURIER_TRAIL * 3), 3));
    this.fourierPathGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(MAX_FOURIER_TRAIL * 3), 3));
    this.fourierPathGeo.setDrawRange(0, 0);
    this.fourierGroup.add(
      new THREE.Line(
        this.fourierPathGeo,
        new THREE.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: 0.96,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );

    this.fourierGlowGeo = new THREE.BufferGeometry();
    this.fourierGlowGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_FOURIER_TRAIL * 3), 3));
    this.fourierGlowGeo.setAttribute('aHeat', new THREE.BufferAttribute(new Float32Array(MAX_FOURIER_TRAIL), 1));
    this.fourierGlowGeo.setDrawRange(0, 0);
    this.fourierGroup.add(new THREE.Points(this.fourierGlowGeo, createParticleMaterial(58.0, 0.28, 0)));

    this.fourierBeaconGeo = new THREE.BufferGeometry();
    this.fourierBeaconGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3));
    this.fourierBeaconGeo.setAttribute('aHeat', new THREE.BufferAttribute(new Float32Array([0.98]), 1));
    this.fourierGroup.add(new THREE.Points(this.fourierBeaconGeo, createParticleMaterial(160.0, 0.98, 0)));
  }

  private buildPhyllotaxisScene(): void {
    this.phylloGeo = new THREE.BufferGeometry();
    const pos = new THREE.BufferAttribute(new Float32Array(MAX_PHYLLO_SEEDS * 3), 3);
    pos.setUsage(THREE.DynamicDrawUsage);
    const heat = new THREE.BufferAttribute(new Float32Array(MAX_PHYLLO_SEEDS), 1);
    heat.setUsage(THREE.DynamicDrawUsage);
    this.phylloGeo.setAttribute('position', pos);
    this.phylloGeo.setAttribute('aHeat', heat);
    this.phylloGroup.add(new THREE.Points(this.phylloGeo, createParticleMaterial(58.0, 0.82, 2)));
  }

  private buildFractalScene(): void {
    this.fractalMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: FRACTAL_FRAG,
      uniforms: {
        uResolution: { value: new THREE.Vector2(1, 1) },
        uCenter: { value: new THREE.Vector2(0, 0) },
        uC: { value: new THREE.Vector2(-0.8, 0.156) },
        uZoom: { value: 1.0 },
        uTime: { value: 0 },
        uMode: { value: 0 },
        uMaxIter: { value: 140 },
        uTheme: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.fractalMat);
    this.fractalScene.add(quad);
  }

  private buildHopfScene(): void {
    for (let i = 0; i < MAX_HOPF_FIBERS; i++) {
      const geo = new THREE.BufferGeometry();
      const posAttr = new THREE.BufferAttribute(new Float32Array(HOPF_RING_SEGS * 3), 3);
      posAttr.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('position', posAttr);

      const mat = new THREE.LineBasicMaterial({
        color: 0x00f2fe,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const loop = new THREE.LineLoop(geo, mat);
      loop.visible = false;
      this.hopfLines.push(loop);
      this.hopfGroup.add(loop);
    }

    const totalBeads = MAX_HOPF_FIBERS * HOPF_BEADS_PER_FIBER;
    this.hopfBeadsGeo = new THREE.BufferGeometry();
    const bPos = new THREE.BufferAttribute(new Float32Array(totalBeads * 3), 3);
    bPos.setUsage(THREE.DynamicDrawUsage);
    const bHeat = new THREE.BufferAttribute(new Float32Array(totalBeads), 1);
    bHeat.setUsage(THREE.DynamicDrawUsage);
    this.hopfBeadsGeo.setAttribute('position', bPos);
    this.hopfBeadsGeo.setAttribute('aHeat', bHeat);
    this.hopfGroup.add(new THREE.Points(this.hopfBeadsGeo, createParticleMaterial(54.0, 0.85, 0)));
  }

  private buildChladniScene(): void {
    // Subtle resonant plate frame ([-3.2, 3.2] in XZ plane)
    const S = 3.2;
    const frameVerts = new Float32Array([
      -S, 0, -S, S, 0, -S,
      S, 0, -S, S, 0, S,
      S, 0, S, -S, 0, S,
      -S, 0, S, -S, 0, -S,
    ]);
    const frameGeo = new THREE.BufferGeometry();
    frameGeo.setAttribute('position', new THREE.BufferAttribute(frameVerts, 3));
    this.chladniGroup.add(
      new THREE.LineSegments(
        frameGeo,
        new THREE.LineBasicMaterial({
          color: 0x00f2fe,
          transparent: true,
          opacity: 0.25,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );

    // Seed 36,000 acoustic particles uniformly on [-1, 1]^2
    for (let i = 0; i < CHLADNI_COUNT; i++) {
      this.chladniXY[i * 2] = Math.random() * 2 - 1;
      this.chladniXY[i * 2 + 1] = Math.random() * 2 - 1;
    }
    this.chladniGeo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(this.chladniPos, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    const heatAttr = new THREE.BufferAttribute(this.chladniHeat, 1);
    heatAttr.setUsage(THREE.DynamicDrawUsage);
    this.chladniGeo.setAttribute('position', posAttr);
    this.chladniGeo.setAttribute('aHeat', heatAttr);
    this.chladniGroup.add(new THREE.Points(this.chladniGeo, createParticleMaterial(34.0, 0.56, 0)));
  }

  private buildKleinScene(): void {
    this.kleinGeo = new THREE.BufferGeometry();
    const pos = new THREE.BufferAttribute(new Float32Array(KLEIN_COUNT * 3), 3);
    pos.setUsage(THREE.DynamicDrawUsage);
    const heat = new THREE.BufferAttribute(new Float32Array(KLEIN_COUNT), 1);
    heat.setUsage(THREE.DynamicDrawUsage);
    this.kleinGeo.setAttribute('position', pos);
    this.kleinGeo.setAttribute('aHeat', heat);
    this.kleinGroup.add(new THREE.Points(this.kleinGeo, createParticleMaterial(22.0, 0.24, 0)));

    for (let s = 0; s < KLEIN_SEAMS; s++) {
      const geo = new THREE.BufferGeometry();
      const sPos = new THREE.BufferAttribute(new Float32Array(96 * 3), 3);
      sPos.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('position', sPos);
      const line = new THREE.LineLoop(
        geo,
        new THREE.LineBasicMaterial({
          color: s % 2 === 0 ? 0x00f2fe : 0xc084fc,
          transparent: true,
          opacity: 0.34,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.kleinSeamLines.push(line);
      this.kleinGroup.add(line);
    }

    // Geodesic traveler beacon traversing both sides of the single-sided surface
    this.kleinProbeGeo = new THREE.BufferGeometry();
    this.kleinProbeGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3));
    this.kleinProbeGeo.setAttribute('aHeat', new THREE.BufferAttribute(new Float32Array([0.98]), 1));
    this.kleinGroup.add(new THREE.Points(this.kleinProbeGeo, createParticleMaterial(165.0, 0.98, 0)));
  }

  private buildLissajousScene(): void {
    this.lissGroup.add(createAxisLines(3.2, true));

    this.lissLineGeo = new THREE.BufferGeometry();
    const pos = new THREE.BufferAttribute(new Float32Array(LISS_SEGMENTS * 3), 3);
    pos.setUsage(THREE.DynamicDrawUsage);
    const col = new THREE.BufferAttribute(new Float32Array(LISS_SEGMENTS * 3), 3);
    col.setUsage(THREE.DynamicDrawUsage);
    this.lissLineGeo.setAttribute('position', pos);
    this.lissLineGeo.setAttribute('color', col);
    this.lissGroup.add(
      new THREE.LineLoop(
        this.lissLineGeo,
        new THREE.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: 0.94,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );

    this.lissGlowGeo = new THREE.BufferGeometry();
    const gPos = new THREE.BufferAttribute(new Float32Array(LISS_SEGMENTS * 3), 3);
    gPos.setUsage(THREE.DynamicDrawUsage);
    const gHeat = new THREE.BufferAttribute(new Float32Array(LISS_SEGMENTS), 1);
    gHeat.setUsage(THREE.DynamicDrawUsage);
    this.lissGlowGeo.setAttribute('position', gPos);
    this.lissGlowGeo.setAttribute('aHeat', gHeat);
    this.lissGroup.add(new THREE.Points(this.lissGlowGeo, createParticleMaterial(44.0, 0.22, 0)));

    // 3 phase-locked comet beacons racing around the 3D harmonic knot
    this.lissCometGeo = new THREE.BufferGeometry();
    this.lissCometGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    this.lissCometGeo.setAttribute('aHeat', new THREE.BufferAttribute(new Float32Array([0.98, 0.84, 0.56]), 1));
    this.lissGroup.add(new THREE.Points(this.lissCometGeo, createParticleMaterial(175.0, 0.96, 0)));
  }

  private buildSuperformulaScene(): void {
    this.superGeo = new THREE.BufferGeometry();
    const pos = new THREE.BufferAttribute(new Float32Array(SUPER_COUNT * 3), 3);
    pos.setUsage(THREE.DynamicDrawUsage);
    const heat = new THREE.BufferAttribute(new Float32Array(SUPER_COUNT), 1);
    heat.setUsage(THREE.DynamicDrawUsage);
    this.superGeo.setAttribute('position', pos);
    this.superGeo.setAttribute('aHeat', heat);
    this.superGroup.add(new THREE.Points(this.superGeo, createParticleMaterial(24.0, 0.28, 0)));
  }

  private buildPendulumScene(): void {
    // Reference circle of max reach (L1 + L2 = 2.5 units)
    this.pendulumGroup.add(createCircleLine(2.5, 0x3f8cb8, 0.14, 96));

    // Pre-allocated line segments for up to 48 diverging chaos trails
    const maxSegs = MAX_PENDULUMS * (PEND_TRAIL_LEN - 1) * 2;
    this.pendTrailGeo = new THREE.BufferGeometry();
    const tPos = new THREE.BufferAttribute(new Float32Array(maxSegs * 3), 3);
    tPos.setUsage(THREE.DynamicDrawUsage);
    const tCol = new THREE.BufferAttribute(new Float32Array(maxSegs * 3), 3);
    tCol.setUsage(THREE.DynamicDrawUsage);
    this.pendTrailGeo.setAttribute('position', tPos);
    this.pendTrailGeo.setAttribute('color', tCol);
    this.pendTrailGeo.setDrawRange(0, 0);
    this.pendulumGroup.add(
      new THREE.LineSegments(
        this.pendTrailGeo,
        new THREE.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: 0.88,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );

    // 48 glowing bob tip beads
    this.pendBobGeo = new THREE.BufferGeometry();
    const bPos = new THREE.BufferAttribute(new Float32Array(MAX_PENDULUMS * 3), 3);
    bPos.setUsage(THREE.DynamicDrawUsage);
    const bHeat = new THREE.BufferAttribute(new Float32Array(MAX_PENDULUMS), 1);
    bHeat.setUsage(THREE.DynamicDrawUsage);
    this.pendBobGeo.setAttribute('position', bPos);
    this.pendBobGeo.setAttribute('aHeat', bHeat);
    this.pendulumGroup.add(new THREE.Points(this.pendBobGeo, createParticleMaterial(92.0, 0.92, 0)));

    // Hero double-pendulum mechanical arms (pivot -> bob1 -> bob2)
    this.pendHeroArmGeo = new THREE.BufferGeometry();
    this.pendHeroArmGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    this.pendulumGroup.add(
      new THREE.Line(
        this.pendHeroArmGeo,
        new THREE.LineBasicMaterial({
          color: 0xe6f9ff,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );

    this.pendHeroJointGeo = new THREE.BufferGeometry();
    this.pendHeroJointGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    this.pendHeroJointGeo.setAttribute('aHeat', new THREE.BufferAttribute(new Float32Array([0.55, 0.82, 0.98]), 1));
    this.pendulumGroup.add(new THREE.Points(this.pendHeroJointGeo, createParticleMaterial(145.0, 0.98, 0)));

    this.dropPendulumSwarm();
  }

  private buildOrbitalScene(): void {
    this.orbitalGroup.add(createAxisLines(3.4, true));
    this.orbitalGeo = new THREE.BufferGeometry();
    const pos = new THREE.BufferAttribute(new Float32Array(ORBITAL_COUNT * 3), 3);
    pos.setUsage(THREE.DynamicDrawUsage);
    const heat = new THREE.BufferAttribute(new Float32Array(ORBITAL_COUNT), 1);
    heat.setUsage(THREE.DynamicDrawUsage);
    this.orbitalGeo.setAttribute('position', pos);
    this.orbitalGeo.setAttribute('aHeat', heat);
    this.orbitalGroup.add(new THREE.Points(this.orbitalGeo, createParticleMaterial(24.0, 0.24, 0)));
    this.resampleOrbital();
  }

  private buildTuringScene(): void {
    const rtOpts: THREE.RenderTargetOptions = {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.RepeatWrapping,
      depthBuffer: false,
      stencilBuffer: false,
    };
    this.turingRT_A = new THREE.WebGLRenderTarget(TURING_RES, TURING_RES, rtOpts);
    this.turingRT_B = new THREE.WebGLRenderTarget(TURING_RES, TURING_RES, rtOpts);

    this.turingSimMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: TURING_SIM_FRAG,
      uniforms: {
        uPrev: { value: null },
        uTexel: { value: new THREE.Vector2(1 / TURING_RES, 1 / TURING_RES) },
        uFeed: { value: this.params.turingFeed },
        uKill: { value: this.params.turingKill },
        uBrushPos: { value: new THREE.Vector2(0.5, 0.5) },
        uBrushActive: { value: 0 },
        uBrushRadius: { value: this.params.turingBrush },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.turingSimScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.turingSimMat));

    this.turingRenderMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: TURING_RENDER_FRAG,
      uniforms: {
        uField: { value: this.turingRT_A.texture },
        uTexel: { value: new THREE.Vector2(1 / TURING_RES, 1 / TURING_RES) },
        uPulse: { value: 0 },
        uTheme: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.turingDisplayScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.turingRenderMat));
  }

  private buildThreeBodyScene(): void {
    this.threeBodyGroup.add(createAxisLines(3.6, true));
    this.tbChaosGroup.add(createAxisLines(3.6, true));
    const starColors = [0x00f2fe, 0xff2a85, 0xfacc15];
    const chaosColors = [0xfb923c, 0xf43f5e, 0xfde047];
    for (let i = 0; i < 3; i++) {
      const geo = new THREE.BufferGeometry();
      const pAttr = new THREE.BufferAttribute(new Float32Array(TB_TRAIL_LEN * 3), 3);
      pAttr.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('position', pAttr);
      geo.setDrawRange(0, 0);
      this.tbTrailGeos.push(geo);
      this.threeBodyGroup.add(
        new THREE.Line(
          geo,
          new THREE.LineBasicMaterial({
            color: starColors[i],
            transparent: true,
            opacity: 0.88,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        )
      );

      const cGeo = new THREE.BufferGeometry();
      const cpAttr = new THREE.BufferAttribute(new Float32Array(TB_TRAIL_LEN * 3), 3);
      cpAttr.setUsage(THREE.DynamicDrawUsage);
      cGeo.setAttribute('position', cpAttr);
      cGeo.setDrawRange(0, 0);
      this.tbChaosTrailGeos.push(cGeo);
      this.tbChaosGroup.add(
        new THREE.Line(
          cGeo,
          new THREE.LineBasicMaterial({
            color: chaosColors[i],
            transparent: true,
            opacity: 0.88,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        )
      );
    }

    this.tbStarGeo = new THREE.BufferGeometry();
    this.tbStarGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    this.tbStarGeo.setAttribute('aHeat', new THREE.BufferAttribute(new Float32Array([0.55, 0.86, 0.98]), 1));
    this.threeBodyGroup.add(new THREE.Points(this.tbStarGeo, createParticleMaterial(210.0, 0.98, 0)));

    this.tbChaosStarGeo = new THREE.BufferGeometry();
    this.tbChaosStarGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    this.tbChaosStarGeo.setAttribute('aHeat', new THREE.BufferAttribute(new Float32Array([0.75, 0.9, 0.98]), 1));
    this.tbChaosGroup.add(new THREE.Points(this.tbChaosStarGeo, createParticleMaterial(210.0, 0.98, 0)));

    this.resetThreeBody();
  }

  private buildBlackHoleScene(): void {
    this.blackHoleMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: BLACKHOLE_FRAG,
      uniforms: {
        uResolution: { value: new THREE.Vector2(1, 1) },
        uTime: { value: 0 },
        uYaw: { value: this.bhYaw },
        uPitch: { value: this.bhPitch },
        uMass: { value: this.params.bhMass },
        uDiskGlow: { value: this.params.bhDiskGlow },
        uTilt: { value: this.params.bhTilt },
        uPulse: { value: 0 },
        uTheme: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.blackHoleScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.blackHoleMat));
  }

  private buildPoincareScene(): void {
    this.poincareMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: POINCARE_FRAG,
      uniforms: {
        uResolution: { value: new THREE.Vector2(1, 1) },
        uTime: { value: 0 },
        uP: { value: 7 },
        uD: { value: this.pcGeom.d },
        uR: { value: this.pcGeom.r },
        uA: { value: new THREE.Vector2(0, 0) },
        uRot: { value: 0 },
        uModel: { value: 0 },
        uWaveR: { value: 0 },
        uWaveAmp: { value: 0 },
        uPulse: { value: 0 },
        uTheme: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.poincareScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.poincareMat));
    const [pp, qq] = clampHyperbolicPQ(this.params.poincareP, this.params.poincareQ);
    this.pcGeom = pqGeometry(pp, qq);
  }

  private buildHenonHeilesScene(): void {
    const axes = createAxisLines(2.4, true);
    (axes.material as THREE.LineBasicMaterial).opacity = 0.16;
    axes.position.x = -HH_Y_CENTER * HH_SCALE; // axes cross at (y, p_y, x) = (0, 0, 0)
    this.hhGroup.add(axes);

    // Accumulated first-return points on Σ (ring buffer)
    this.hhPointGeo = new THREE.BufferGeometry();
    const pPos = new THREE.BufferAttribute(new Float32Array(MAX_HH_POINTS * 3), 3);
    pPos.setUsage(THREE.DynamicDrawUsage);
    const pHeat = new THREE.BufferAttribute(new Float32Array(MAX_HH_POINTS), 1);
    pHeat.setUsage(THREE.DynamicDrawUsage);
    this.hhPointGeo.setAttribute('position', pPos);
    this.hhPointGeo.setAttribute('aHeat', pHeat);
    this.hhPointGeo.setDrawRange(0, 0);
    this.hhGroup.add(new THREE.Points(this.hhPointGeo, createParticleMaterial(19.0, 0.95, 0)));

    // Live phase-space trajectories (x, y, p_y) fading behind each orbit
    this.hhTrailGeo = new THREE.BufferGeometry();
    const segVerts = MAX_HH_ORBITS * (HH_TRAIL_LEN - 1) * 2;
    const tPos = new THREE.BufferAttribute(new Float32Array(segVerts * 3), 3);
    tPos.setUsage(THREE.DynamicDrawUsage);
    const tCol = new THREE.BufferAttribute(new Float32Array(segVerts * 3), 3);
    tCol.setUsage(THREE.DynamicDrawUsage);
    this.hhTrailGeo.setAttribute('position', tPos);
    this.hhTrailGeo.setAttribute('color', tCol);
    this.hhTrailGeo.setDrawRange(0, 0);
    this.hhTrailLine = new THREE.LineSegments(
      this.hhTrailGeo,
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.hhGroup.add(this.hhTrailLine);

    this.hhHeadGeo = new THREE.BufferGeometry();
    this.hhHeadGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_HH_ORBITS * 3), 3));
    this.hhHeadGeo.setAttribute('aHeat', new THREE.BufferAttribute(new Float32Array(MAX_HH_ORBITS), 1));
    this.hhHeadPoints = new THREE.Points(this.hhHeadGeo, createParticleMaterial(46.0, 0.8, 0));
    this.hhGroup.add(this.hhHeadPoints);

    // Zero-velocity boundary of Σ and the equipotential V(x, y) = E of the well
    const mkLoop = (n: number, color: number, opacity: number) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      this.hhGroup.add(
        new THREE.LineLoop(
          geo,
          new THREE.LineBasicMaterial({
            color,
            transparent: true,
            opacity,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        )
      );
      return geo;
    };
    this.hhBoundaryGeo = mkLoop(2 * 181, 0xe6f1ff, 0.75);
    this.hhWellGeo = mkLoop(240, 0x7c5cff, 0.32);

    this.resetPoincareSection();
  }

  private buildCustomScene(): void {
    this.customGroup.add(createAxisLines(3.6, true));
    this.customLineGeo = new THREE.BufferGeometry();
    const pos = new THREE.BufferAttribute(new Float32Array(CUSTOM_SEGMENTS * 3), 3);
    pos.setUsage(THREE.DynamicDrawUsage);
    const col = new THREE.BufferAttribute(new Float32Array(CUSTOM_SEGMENTS * 3), 3);
    col.setUsage(THREE.DynamicDrawUsage);
    this.customLineGeo.setAttribute('position', pos);
    this.customLineGeo.setAttribute('color', col);
    this.customGroup.add(
      new THREE.Line(
        this.customLineGeo,
        new THREE.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: 0.94,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );

    this.customGlowGeo = new THREE.BufferGeometry();
    const gPos = new THREE.BufferAttribute(new Float32Array(CUSTOM_SEGMENTS * 3), 3);
    gPos.setUsage(THREE.DynamicDrawUsage);
    const gHeat = new THREE.BufferAttribute(new Float32Array(CUSTOM_SEGMENTS), 1);
    gHeat.setUsage(THREE.DynamicDrawUsage);
    this.customGlowGeo.setAttribute('position', gPos);
    this.customGlowGeo.setAttribute('aHeat', gHeat);
    this.customGroup.add(new THREE.Points(this.customGlowGeo, createParticleMaterial(44.0, 0.24, 0)));

    this.customCometGeo = new THREE.BufferGeometry();
    this.customCometGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    this.customCometGeo.setAttribute('aHeat', new THREE.BufferAttribute(new Float32Array([0.98, 0.78, 0.55]), 1));
    this.customGroup.add(new THREE.Points(this.customCometGeo, createParticleMaterial(165.0, 0.96, 0)));
  }

  private buildMandelbulbScene(): void {
    this.mandelbulbMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: MANDELBULB_FRAG,
      uniforms: {
        uResolution: { value: new THREE.Vector2(1, 1) },
        uTime: { value: 0 },
        uYaw: { value: this.bulbYaw },
        uPitch: { value: this.bulbPitch },
        uPower: { value: this.params.mandelbulbPower },
        uZoom: { value: this.params.mandelbulbZoom },
        uPulse: { value: 0 },
        uTheme: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.mandelbulbScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mandelbulbMat));
  }

  private buildTesseractScene(): void {
    this.tesseractGroup.add(createAxisLines(3.6, true));
    // Allocate max capacity for 24-Cell (96 edges * 2 endpoints = 192 vertices, 18 glowing samples per edge = 1728 points)
    const MAX_POLY_EDGES = 96;
    const SAMPLES_PER_EDGE = 18;

    this.polyEdgeGeo = new THREE.BufferGeometry();
    const ePos = new THREE.BufferAttribute(new Float32Array(MAX_POLY_EDGES * 2 * 3), 3);
    ePos.setUsage(THREE.DynamicDrawUsage);
    const eCol = new THREE.BufferAttribute(new Float32Array(MAX_POLY_EDGES * 2 * 3), 3);
    eCol.setUsage(THREE.DynamicDrawUsage);
    this.polyEdgeGeo.setAttribute('position', ePos);
    this.polyEdgeGeo.setAttribute('color', eCol);
    this.tesseractGroup.add(
      new THREE.LineSegments(
        this.polyEdgeGeo,
        new THREE.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );

    this.polyGlowGeo = new THREE.BufferGeometry();
    const gPos = new THREE.BufferAttribute(new Float32Array(MAX_POLY_EDGES * SAMPLES_PER_EDGE * 3), 3);
    gPos.setUsage(THREE.DynamicDrawUsage);
    const gHeat = new THREE.BufferAttribute(new Float32Array(MAX_POLY_EDGES * SAMPLES_PER_EDGE), 1);
    gHeat.setUsage(THREE.DynamicDrawUsage);
    this.polyGlowGeo.setAttribute('position', gPos);
    this.polyGlowGeo.setAttribute('aHeat', gHeat);
    this.tesseractGroup.add(new THREE.Points(this.polyGlowGeo, createParticleMaterial(42.0, 0.28, 0)));

    this.polyVertGeo = new THREE.BufferGeometry();
    const vPos = new THREE.BufferAttribute(new Float32Array(24 * 3), 3);
    vPos.setUsage(THREE.DynamicDrawUsage);
    const vHeat = new THREE.BufferAttribute(new Float32Array(24), 1);
    vHeat.setUsage(THREE.DynamicDrawUsage);
    this.polyVertGeo.setAttribute('position', vPos);
    this.polyVertGeo.setAttribute('aHeat', vHeat);
    this.tesseractGroup.add(new THREE.Points(this.polyVertGeo, createParticleMaterial(155.0, 0.95, 0)));
  }

  private buildDomainScene(): void {
    this.domainMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: DOMAIN_COLORING_FRAG,
      uniforms: {
        uResolution: { value: new THREE.Vector2(1, 1) },
        uTime: { value: 0 },
        uPreset: { value: 0 },
        uPole: { value: new THREE.Vector2(this.params.domainPoleX, this.params.domainPoleY) },
        uPulse: { value: 0 },
        uTheme: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.domainScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.domainMat));
  }

  private buildRipplePool(): void {
    const unitCircle = new Float32Array(RIPPLE_SEGMENTS * 3);
    const haloHeat = new Float32Array(RIPPLE_SEGMENTS);
    for (let i = 0; i < RIPPLE_SEGMENTS; i++) {
      const a = (i / RIPPLE_SEGMENTS) * Math.PI * 2;
      unitCircle[i * 3] = Math.cos(a);
      unitCircle[i * 3 + 1] = Math.sin(a);
      unitCircle[i * 3 + 2] = 0;
      haloHeat[i] = 0.6;
    }

    for (let i = 0; i < MAX_RIPPLE_RINGS; i++) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(unitCircle.slice(), 3));
      const line = new THREE.LineLoop(
        geo,
        new THREE.LineBasicMaterial({
          color: 0x00f2fe,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      line.visible = false;

      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(unitCircle.slice(), 3));
      pGeo.setAttribute('aHeat', new THREE.BufferAttribute(haloHeat.slice(), 1));
      const points = new THREE.Points(pGeo, createParticleMaterial(64.0, 0.35, 0));
      points.visible = false;

      this.rippleGroup.add(line, points);
      this.rippleMeshes.push({ line, points });
    }
  }

  // =========================================================================
  // STEP FUNCTIONS FOR ALL 8 FORMULAS
  // =========================================================================
  private project(x: number, y: number, z: number): { x: number; y: number } | null {
    this.projVec.set(x, y, z).project(this.camera);
    if (this.projVec.z > 1 || this.projVec.z < -1) return null;
    return {
      x: (this.projVec.x * 0.5 + 0.5) * this.width,
      y: (0.5 - this.projVec.y * 0.5) * this.height,
    };
  }

  // --- 1. RIEMANN ZETA ---
  private stepZeta(dt: number): { status: string; formula: string } {
    const { paused, speed, zetaDepth3D } = this.params;
    if (!paused) {
      const steps = 4;
      const tStep = (dt * 1.45 * speed) / steps;
      for (let s = 0; s < steps; s++) {
        this.zetaT += tStep;
        if (this.zetaT > 64) {
          this.resetZeta(0);
          break;
        }
        const [re, im] = computeZetaCritical(this.zetaT);
        const mag = Math.hypot(re, im);
        this.zetaPoints.push({ t: this.zetaT, re, im, mag });
        if (this.zetaPoints.length > MAX_ZETA_POINTS) this.zetaPoints.shift();

        for (let k = this.zetaLastZeroIdx + 1; k < KNOWN_RIEMANN_ZEROS.length; k++) {
          if (this.zetaT >= KNOWN_RIEMANN_ZEROS[k]) {
            this.zetaLastZeroIdx = k;
            const zt = KNOWN_RIEMANN_ZEROS[k];
            const zPos = (zt - this.zetaT) * zetaDepth3D * 0.22;
            this.ripples.push(
              { x: 0, y: 0, z: zPos, r: 0.05, maxR: 3.4, alpha: 1, speed: 2.15, color: [0, 0.95, 1], heat: 0.58, plane: 'xy', label: `ζ(½ + ${zt.toFixed(3)}i) = 0` },
              { x: 0, y: 0, z: zPos, r: 0.02, maxR: 2.5, alpha: 0.95, speed: 1.42, color: [1, 0.16, 0.52], heat: 0.85, plane: 'xy' },
              { x: 0, y: 0, z: zPos, r: 0.01, maxR: 1.5, alpha: 0.9, speed: 0.9, color: [1, 0.92, 0.98], heat: 0.96, plane: 'xy' }
            );
            this.zetaDetectedZeros.push({ idx: k + 1, t: zt });
            const pitchNorm = ((k * 0.17 + 0.28) % 0.72) + 0.15;
            this.audio.triggerNote(pitchNorm, 0.95, 0, true);
            break;
          }
        }
      }
    }

    const pts = this.zetaPoints;
    const count = pts.length;
    const linePos = this.zetaLineGeo.attributes.position.array as Float32Array;
    const lineCol = this.zetaLineGeo.attributes.color.array as Float32Array;
    const glowPos = this.zetaGlowGeo.attributes.position.array as Float32Array;
    const glowHeat = this.zetaGlowGeo.attributes.aHeat.array as Float32Array;

    let curRe = 0;
    let curIm = 0;
    let curMag = 1;

    for (let i = 0; i < count; i++) {
      const p = pts[i];
      const age = count > 1 ? i / (count - 1) : 1;
      const zz = (p.t - this.zetaT) * zetaDepth3D * 0.24;
      const nearZero = Math.exp(-p.mag * 1.6);

      const i3 = i * 3;
      linePos[i3] = p.re;
      linePos[i3 + 1] = p.im;
      linePos[i3 + 2] = zz;

      lineCol[i3] = Math.min(1, (0.05 + 0.95 * nearZero + 0.22 * (1 - age)) * (0.25 + 0.75 * age));
      lineCol[i3 + 1] = Math.min(1, (0.3 + 0.65 * age * (1 - nearZero * 0.55)) * (0.25 + 0.75 * age));
      lineCol[i3 + 2] = Math.min(1, (0.75 + 0.25 * age) * (0.25 + 0.75 * age));

      glowPos[i3] = p.re;
      glowPos[i3 + 1] = p.im;
      glowPos[i3 + 2] = zz;
      glowHeat[i] = Math.min(1, 0.12 + 0.48 * age + 0.4 * nearZero);
    }

    this.zetaLineGeo.setDrawRange(0, count);
    this.zetaLineGeo.attributes.position.needsUpdate = true;
    this.zetaLineGeo.attributes.color.needsUpdate = true;
    this.zetaGlowGeo.setDrawRange(0, count);
    this.zetaGlowGeo.attributes.position.needsUpdate = true;
    this.zetaGlowGeo.attributes.aHeat.needsUpdate = true;

    if (count >= 3) {
      const p2 = pts[count - 1];
      const p1 = pts[count - 2];
      const p0 = pts[count - 3];
      curRe = p2.re;
      curIm = p2.im;
      curMag = p2.mag;

      const bPos = this.zetaBeaconGeo.attributes.position.array as Float32Array;
      bPos[0] = p2.re;
      bPos[1] = p2.im;
      bPos[2] = 0;
      bPos[3] = 0;
      bPos[4] = 0;
      bPos[5] = 0;
      this.zetaBeaconGeo.attributes.position.needsUpdate = true;
      (this.zetaBeaconGeo.attributes.aHeat.array as Float32Array)[1] = 0.72 + 0.24 * Math.sin(this.elapsed * 4);
      this.zetaBeaconGeo.attributes.aHeat.needsUpdate = true;

      const vx1 = p1.re - p0.re;
      const vy1 = p1.im - p0.im;
      const vx2 = p2.re - p1.re;
      const vy2 = p2.im - p1.im;
      const spd = Math.hypot(vx2, vy2) / Math.max(0.001, p2.t - p1.t);
      const cross = Math.abs(vx1 * vy2 - vy1 * vx2);
      const denom = Math.pow(Math.hypot(vx1, vy1) * Math.hypot(vx2, vy2), 1.5) + 1e-6;
      const curv = cross / denom;
      this.audio.modulate(Math.min(1, spd / 3.8), Math.min(1, curv * 0.025 + Math.max(0, 1 - curMag * 0.65) * 0.7));
    }

    const o2 = this.project(0, 0, 0);
    if (o2) {
      this.hudCtx.save();
      this.hudCtx.strokeStyle = 'rgba(0, 242, 254, 0.68)';
      this.hudCtx.lineWidth = 1.2;
      this.hudCtx.beginPath();
      this.hudCtx.arc(o2.x, o2.y, 7, 0, Math.PI * 2);
      this.hudCtx.stroke();
      this.hudCtx.restore();
      drawHudMath(this.hudCtx, 'ζ(ρ) = 0', o2.x + 12, o2.y - 9, { size: 13, color: 'rgba(226, 244, 255, 0.86)' });
    }
    const reP = this.project(3.3, 0, 0);
    const imP = this.project(0, 3.1, 0);
    const axisLbl = { size: 13, color: 'rgba(168, 210, 234, 0.72)' };
    if (reP) drawHudMath(this.hudCtx, 'Re ζ(s)', reP.x - 24, reP.y + 18, axisLbl);
    if (imP) drawHudMath(this.hudCtx, 'Im ζ(s)', imP.x + 8, imP.y + 4, axisLbl);

    const sign = curIm >= 0 ? '+' : '−';
    return {
      status: `t = ${this.zetaT.toFixed(3)} · |ζ| = ${curMag.toFixed(3)} · Zeros: ${this.zetaDetectedZeros.length}`,
      formula: `ζ(0.5 + ${this.zetaT.toFixed(3)}i) = ${curRe.toFixed(4)} ${sign} ${Math.abs(curIm).toFixed(4)}i  (|ζ| = ${curMag.toFixed(4)})`,
    };
  }

  // --- 2. EULER IDENTITY TAYLOR SERIES ---
  private stepEuler(dt: number): { status: string; formula: string } {
    const { paused, speed, eulerN, eulerX, eulerHeight3D, eulerAutoAnim } = this.params;
    const totalCycle = eulerN + 4.0;
    if (!paused && eulerAutoAnim) {
      this.eulerAnimProgress += dt * 1.85 * speed;
      if (this.eulerAnimProgress > totalCycle) {
        this.eulerAnimProgress = 0;
        this.eulerLastCompletedK = -1;
      }
    } else if (!eulerAutoAnim) {
      this.eulerAnimProgress = eulerN + 1.0;
    }

    const active = Math.min(eulerN + 1.0, this.eulerAnimProgress);
    const fullTerms = Math.floor(active);
    const frac = active - fullTerms;

    const vertices: Array<{ x: number; y: number; z: number; k: number }> = [{ x: 0, y: 0, z: 0, k: -1 }];
    let sumX = 0;
    let sumY = 0;
    let fact = 1;
    let powX = 1;

    for (let k = 0; k <= eulerN; k++) {
      if (k > 0) {
        fact *= k;
        powX *= eulerX;
      }
      const mag = powX / fact;
      const dir = k % 4;
      const dx = dir === 0 ? mag : dir === 2 ? -mag : 0;
      const dy = dir === 1 ? mag : dir === 3 ? -mag : 0;

      let tFrac = 0;
      if (k < fullTerms) tFrac = 1;
      else if (k === fullTerms) tFrac = 1 - Math.pow(1 - frac, 3);

      if (tFrac > 0) {
        sumX += dx * tFrac;
        sumY += dy * tFrac;
        vertices.push({ x: sumX, y: sumY, z: (k + 1) * eulerHeight3D * 0.24, k });
      }
    }

    const targetX = Math.cos(eulerX);
    const targetY = Math.sin(eulerX);
    const tip = vertices[vertices.length - 1];
    const distErr = Math.hypot(tip.x - targetX, tip.y - targetY);

    if (fullTerms > this.eulerLastCompletedK && fullTerms <= eulerN + 1 && fullTerms > 0) {
      this.eulerLastCompletedK = fullTerms;
      const converged = distErr < 0.015;
      this.ripples.push({
        x: tip.x,
        y: tip.y,
        z: tip.z,
        r: 0.03,
        maxR: converged ? 1.55 : 0.65,
        alpha: 1,
        speed: converged ? 1.5 : 1.15,
        color: converged ? [1, 0.16, 0.52] : [0, 0.95, 1],
        heat: converged ? 0.88 : 0.58,
        plane: 'xy',
      });
      const pitchNorm = Math.min(0.95, 0.18 + (fullTerms / Math.max(8, eulerN)) * 0.72);
      const pan = Math.max(-0.8, Math.min(0.8, tip.x * 0.35));
      this.audio.triggerNote(pitchNorm, converged ? 0.95 : 0.62, pan, converged);
    }

    this.audio.modulate(Math.min(1, distErr * 0.35 + 0.15), Math.max(0.15, 1 - Math.min(1, distErr * 0.5)));

    const arcArr = this.eulerArcGeo.attributes.position.array as Float32Array;
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * eulerX;
      arcArr[i * 3] = Math.cos(a);
      arcArr[i * 3 + 1] = Math.sin(a);
      arcArr[i * 3 + 2] = 0;
    }
    this.eulerArcGeo.attributes.position.needsUpdate = true;

    const linePos = this.eulerLineGeo.attributes.position.array as Float32Array;
    const lineCol = this.eulerLineGeo.attributes.color.array as Float32Array;
    const beamPos = this.eulerBeamGeo.attributes.position.array as Float32Array;
    const beamHeat = this.eulerBeamGeo.attributes.aHeat.array as Float32Array;
    let beamCount = 0;

    for (let i = 0; i < vertices.length; i++) {
      const v = vertices[i];
      const prog = i / Math.max(1, eulerN + 1);
      linePos[i * 3] = v.x;
      linePos[i * 3 + 1] = v.y;
      linePos[i * 3 + 2] = v.z;
      lineCol[i * 3] = prog;
      lineCol[i * 3 + 1] = 0.95 - 0.72 * prog;
      lineCol[i * 3 + 2] = 1.0 - 0.42 * prog;

      if (i > 0) {
        const prev = vertices[i - 1];
        const segLen = Math.hypot(v.x - prev.x, v.y - prev.y, v.z - prev.z);
        const steps = Math.min(34, Math.max(6, Math.ceil(segLen * 14)));
        const heat = 0.48 + 0.44 * prog;
        for (let s = 0; s <= steps && beamCount < 1190; s++) {
          const u = s / steps;
          beamPos[beamCount * 3] = prev.x + (v.x - prev.x) * u;
          beamPos[beamCount * 3 + 1] = prev.y + (v.y - prev.y) * u;
          beamPos[beamCount * 3 + 2] = prev.z + (v.z - prev.z) * u;
          beamHeat[beamCount] = heat;
          beamCount++;
        }
      }
    }
    this.eulerLineGeo.setDrawRange(0, vertices.length);
    this.eulerLineGeo.attributes.position.needsUpdate = true;
    this.eulerLineGeo.attributes.color.needsUpdate = true;
    this.eulerBeamGeo.setDrawRange(0, beamCount);
    this.eulerBeamGeo.attributes.position.needsUpdate = true;
    this.eulerBeamGeo.attributes.aHeat.needsUpdate = true;

    const guideArr = this.eulerGuideGeo.attributes.position.array as Float32Array;
    guideArr[0] = tip.x;
    guideArr[1] = tip.y;
    guideArr[2] = tip.z;
    guideArr[3] = targetX;
    guideArr[4] = targetY;
    guideArr[5] = 0;
    this.eulerGuideGeo.attributes.position.needsUpdate = true;

    const beaconArr = this.eulerBeaconGeo.attributes.position.array as Float32Array;
    beaconArr[0] = targetX;
    beaconArr[1] = targetY;
    beaconArr[2] = 0;
    beaconArr[3] = tip.x;
    beaconArr[4] = tip.y;
    beaconArr[5] = tip.z;
    this.eulerBeaconGeo.attributes.position.needsUpdate = true;

    this.hudCtx.save();
    for (let i = 1; i < vertices.length; i++) {
      const prev = vertices[i - 1];
      const cur = vertices[i];
      const p1 = this.project(prev.x, prev.y, prev.z);
      const p2 = this.project(cur.x, cur.y, cur.z);
      if (!p1 || !p2) continue;

      const sdx = p2.x - p1.x;
      const sdy = p2.y - p1.y;
      const segLen = Math.hypot(sdx, sdy);

      if (segLen > 18) {
        const ang = Math.atan2(sdy, sdx);
        const hs = Math.min(9, segLen * 0.25);
        this.hudCtx.fillStyle = i > 5 ? 'rgba(255, 42, 133, 0.92)' : 'rgba(0, 242, 254, 0.92)';
        this.hudCtx.beginPath();
        this.hudCtx.moveTo(p2.x, p2.y);
        this.hudCtx.lineTo(p2.x - hs * Math.cos(ang - 0.42), p2.y - hs * Math.sin(ang - 0.42));
        this.hudCtx.lineTo(p2.x - hs * Math.cos(ang + 0.42), p2.y - hs * Math.sin(ang + 0.42));
        this.hudCtx.closePath();
        this.hudCtx.fill();

        if (i >= 2 && segLen > 24) {
          const p0 = this.project(vertices[i - 2].x, vertices[i - 2].y, vertices[i - 2].z);
          if (p0) {
            const d0 = Math.hypot(p0.x - p1.x, p0.y - p1.y) || 1;
            const u1x = (p0.x - p1.x) / d0;
            const u1y = (p0.y - p1.y) / d0;
            const u2x = sdx / segLen;
            const u2y = sdy / segLen;
            const sq = 8;
            this.hudCtx.strokeStyle = 'rgba(0, 242, 254, 0.58)';
            this.hudCtx.lineWidth = 1;
            this.hudCtx.beginPath();
            this.hudCtx.moveTo(p1.x + u1x * sq, p1.y + u1y * sq);
            this.hudCtx.lineTo(p1.x + (u1x + u2x) * sq, p1.y + (u1y + u2y) * sq);
            this.hudCtx.lineTo(p1.x + u2x * sq, p1.y + u2y * sq);
            this.hudCtx.stroke();
          }
        }

        if (cur.k <= 6 && segLen > 34) {
          // k-th Taylor term (ix)^k/k!: each factor i turns the arm by 90°
          const lbl = cur.k === 0 ? '1' : cur.k === 1 ? 'ix' : `(ix)^{${cur.k}}/${cur.k}!`;
          drawHudMath(this.hudCtx, lbl, (p1.x + p2.x) * 0.5 + 8, (p1.y + p2.y) * 0.5 - 6, {
            size: 13,
            color: 'rgba(226, 244, 255, 0.88)',
          });
        }
      }
    }

    const tgt2D = this.project(targetX, targetY, 0);
    if (tgt2D) {
      this.hudCtx.strokeStyle = '#FF2A85';
      this.hudCtx.lineWidth = 1.5;
      this.hudCtx.beginPath();
      this.hudCtx.arc(tgt2D.x, tgt2D.y, 8, 0, Math.PI * 2);
      this.hudCtx.stroke();
      const isPi = Math.abs(eulerX - Math.PI) < 0.02;
      drawHudMath(
        this.hudCtx,
        isPi ? 'e^{iπ} = −1' : `e^{ix} = ${targetX.toFixed(2)} ${targetY >= 0 ? '+' : '−'} ${Math.abs(targetY).toFixed(2)}i`,
        tgt2D.x,
        tgt2D.y + 26,
        { size: 15, color: '#FF8FC0', align: 'center', glow: 'rgba(255, 42, 133, 0.55)' }
      );
    }
    this.hudCtx.restore();

    const curN = Math.min(eulerN, fullTerms);
    const sign = tip.y >= 0 ? '+' : '−';
    const ko = this.lang === 'ko';
    return {
      status: ko
        ? `차수 n = ${curN}/${eulerN} · 오차 |Δ| = ${distErr.toFixed(5)}`
        : `Order n = ${curN}/${eulerN} · Err |Δ| = ${distErr.toFixed(5)}`,
      formula: `S_${curN}(${eulerX.toFixed(3)}) = ${tip.x.toFixed(5)} ${sign} ${Math.abs(tip.y).toFixed(5)}i  (${ko ? '오차' : 'err'} ${distErr.toExponential(2)})`,
    };
  }

  // --- 3. LORENZ ATTRACTOR (50,000 GPU PARTICLES) ---
  private stepLorenz(dt: number): { status: string; formula: string } {
    const { paused, speed, sigma, rho, beta, lorenzAutoOrbit } = this.params;
    const pos = this.lorenzPos;
    const renderPos = this.lorenzRenderPos;
    const heat = this.lorenzHeat;

    if (!paused) {
      const h = Math.min(0.012, dt * 0.42 * speed);
      const halfH = h * 0.5;

      for (let i = 0; i < LORENZ_COUNT; i++) {
        const i3 = i * 3;
        let x = pos[i3];
        let y = pos[i3 + 1];
        let z = pos[i3 + 2];

        const dx1 = sigma * (y - x);
        const dy1 = x * (rho - z) - y;
        const dz1 = x * y - beta * z;

        const mx = x + dx1 * halfH;
        const my = y + dy1 * halfH;
        const mz = z + dz1 * halfH;

        const dx2 = sigma * (my - mx);
        const dy2 = mx * (rho - mz) - my;
        const dz2 = mx * my - beta * mz;

        x += dx2 * h;
        y += dy2 * h;
        z += dz2 * h;

        if (x * x + y * y + z * z > 22000 || !Number.isFinite(x)) {
          x = (Math.random() - 0.5) * 4;
          y = (Math.random() - 0.5) * 4;
          z = 22 + (Math.random() - 0.5) * 4;
        }

        pos[i3] = x;
        pos[i3 + 1] = y;
        pos[i3 + 2] = z;

        renderPos[i3] = x * 0.16;
        renderPos[i3 + 1] = (z - 25.0) * 0.16;
        renderPos[i3 + 2] = y * 0.16;
        heat[i] = Math.min(1.0, Math.sqrt(dx2 * dx2 + dy2 * dy2 + dz2 * dz2) / 92.0);
      }

      this.lorenzGeo.attributes.position.needsUpdate = true;
      this.lorenzGeo.attributes.aHeat.needsUpdate = true;

      const pr = this.lorenzProbe;
      pr.prevX = pr.x;
      const vx = sigma * (pr.y - pr.x);
      const vy = pr.x * (rho - pr.z) - pr.y;
      const vz = pr.x * pr.y - beta * pr.z;
      pr.x += vx * h * 1.4;
      pr.y += vy * h * 1.4;
      pr.z += vz * h * 1.4;
      if (pr.x * pr.x + pr.y * pr.y + pr.z * pr.z > 20000) {
        pr.x = 1.5;
        pr.y = 2.1;
        pr.z = 24;
      }

      const px = pr.x * 0.16;
      const py = (pr.z - 25.0) * 0.16;
      const pz = pr.y * 0.16;
      pr.trail.push([px, py, pz]);
      if (pr.trail.length > 92) pr.trail.shift();

      const pSpeed = Math.hypot(vx, vy, vz);
      const ax = sigma * (vy - vx);
      const ay = vx * (rho - pr.z) - pr.x * vz - vy;
      const az = vx * pr.y + pr.x * vy - beta * vz;
      const cx = vy * az - vz * ay;
      const cy = vz * ax - vx * az;
      const cz = vx * ay - vy * ax;
      const curv = Math.hypot(cx, cy, cz) / (Math.pow(pSpeed, 3) + 1e-3);
      this.audio.modulate(Math.min(1, pSpeed / 85.0), Math.min(1, curv * 18.0));

      if ((pr.prevX <= 0 && pr.x > 0) || (pr.prevX >= 0 && pr.x < 0)) {
        this.lorenzLobeSwitches++;
        this.ripples.push({
          x: px,
          y: py,
          z: pz,
          r: 0.08,
          maxR: 2.2,
          alpha: 1,
          speed: 2.35,
          color: pr.x > 0 ? [0, 0.95, 1] : [1, 0.16, 0.52],
          heat: pr.x > 0 ? 0.58 : 0.86,
          plane: 'xz',
        });
        const pitchNorm = Math.min(0.95, Math.max(0.1, (pr.z - 8) / 38));
        this.audio.triggerNote(pitchNorm, 0.78, pr.x > 0 ? 0.45 : -0.45, this.lorenzLobeSwitches % 3 === 0);
      }

      if (lorenzAutoOrbit && !this.isUserDragging) {
        const offset = this.camera.position.clone().sub(this.controls.target);
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.14 * speed);
        this.camera.position.copy(this.controls.target).add(offset);
      }
    }

    const pr = this.lorenzProbe;
    const tArr = this.lorenzProbeLineGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < pr.trail.length; i++) {
      tArr[i * 3] = pr.trail[i][0];
      tArr[i * 3 + 1] = pr.trail[i][1];
      tArr[i * 3 + 2] = pr.trail[i][2];
    }
    this.lorenzProbeLineGeo.setDrawRange(0, pr.trail.length);
    this.lorenzProbeLineGeo.attributes.position.needsUpdate = true;

    if (pr.trail.length > 0) {
      const last = pr.trail[pr.trail.length - 1];
      const bArr = this.lorenzProbeBeaconGeo.attributes.position.array as Float32Array;
      bArr[0] = last[0];
      bArr[1] = last[1];
      bArr[2] = last[2];
      this.lorenzProbeBeaconGeo.attributes.position.needsUpdate = true;

      const p2 = this.project(last[0], last[1], last[2]);
      if (p2) {
        this.hudCtx.save();
        this.hudCtx.strokeStyle = 'rgba(255, 42, 133, 0.78)';
        this.hudCtx.lineWidth = 1.2;
        this.hudCtx.beginPath();
        this.hudCtx.arc(p2.x, p2.y, 10, 0, Math.PI * 2);
        this.hudCtx.stroke();
        this.hudCtx.fillStyle = 'rgba(255, 224, 240, 0.88)';
        this.hudCtx.font = '10px ui-monospace, monospace';
        this.hudCtx.fillText('AUDIO PROBE', p2.x + 14, p2.y + 3);
        this.hudCtx.restore();
      }
    }

    const vx = sigma * (pr.y - pr.x);
    const vy = pr.x * (rho - pr.z) - pr.y;
    const vz = pr.x * pr.y - beta * pr.z;
    const pSpd = Math.hypot(vx, vy, vz);
    const ko = this.lang === 'ko';
    return {
      status: ko
        ? `50,000 GPU 파티클 · |v| = ${pSpd.toFixed(1)} · 전이: ${this.lorenzLobeSwitches}`
        : `50,000 GPU Particles · |v| = ${pSpd.toFixed(1)} · Flips: ${this.lorenzLobeSwitches}`,
      formula: `σ=${sigma.toFixed(1)}, ρ=${rho.toFixed(1)}, β=${beta.toFixed(2)}  |  Probe (${pr.x.toFixed(1)}, ${pr.y.toFixed(1)}, ${pr.z.toFixed(1)})`,
    };
  }

  // --- 4. FOURIER EPICYCLES ---
  private stepFourier(dt: number): { status: string; formula: string } {
    const { paused, speed, fourierPreset, fourierTerms, fourierDepth3D } = this.params;
    const coeffs = getFourierCoeffs(fourierPreset);
    const activeN = Math.min(coeffs.length, Math.min(MAX_FOURIER_CIRCLES, fourierTerms));

    if (!paused) {
      this.fourierTime += dt * 0.92 * speed;
      const cycle = Math.floor(this.fourierTime / (Math.PI * 2));
      if (cycle > this.fourierLastCycle) {
        this.fourierLastCycle = cycle;
        this.audio.triggerNote(0.55, 0.82, 0, true);
      }
    }

    // Evaluate rotating epicycle chain
    let cx = 0;
    let cy = 0;
    const armPos = this.fourierArmGeo.attributes.position.array as Float32Array;
    armPos[0] = 0;
    armPos[1] = 0;
    armPos[2] = 0;

    let velX = 0;
    let velY = 0;

    for (let i = 0; i < MAX_FOURIER_CIRCLES; i++) {
      const circle = this.fourierCircles[i];
      if (i < activeN) {
        const term = coeffs[i];
        circle.visible = true;
        circle.position.set(cx, cy, 0);
        circle.scale.setScalar(term.amp);

        const ang = term.freq * this.fourierTime + term.phase;
        cx += term.amp * Math.cos(ang);
        cy += term.amp * Math.sin(ang);
        velX += -term.amp * term.freq * Math.sin(ang);
        velY += term.amp * term.freq * Math.cos(ang);

        armPos[(i + 1) * 3] = cx;
        armPos[(i + 1) * 3 + 1] = cy;
        armPos[(i + 1) * 3 + 2] = 0;
      } else {
        circle.visible = false;
      }
    }

    this.fourierArmGeo.setDrawRange(0, activeN + 1);
    this.fourierArmGeo.attributes.position.needsUpdate = true;

    if (!paused) {
      this.fourierTrail.push([cx, cy, this.fourierTime]);
      if (this.fourierTrail.length > MAX_FOURIER_TRAIL) this.fourierTrail.shift();
    }

    // Update drawn glowing curve
    const count = this.fourierTrail.length;
    const pArr = this.fourierPathGeo.attributes.position.array as Float32Array;
    const cArr = this.fourierPathGeo.attributes.color.array as Float32Array;
    const gArr = this.fourierGlowGeo.attributes.position.array as Float32Array;
    const hArr = this.fourierGlowGeo.attributes.aHeat.array as Float32Array;

    for (let i = 0; i < count; i++) {
      const [px, py, pt] = this.fourierTrail[i];
      const age = count > 1 ? i / (count - 1) : 1;
      const zz = (pt - this.fourierTime) * fourierDepth3D * 0.45;
      const i3 = i * 3;
      pArr[i3] = px;
      pArr[i3 + 1] = py;
      pArr[i3 + 2] = zz;
      cArr[i3] = (0.1 + 0.9 * age) * age;
      cArr[i3 + 1] = (0.92 - 0.55 * age) * age;
      cArr[i3 + 2] = 1.0 * age;

      gArr[i3] = px;
      gArr[i3 + 1] = py;
      gArr[i3 + 2] = zz;
      hArr[i] = 0.25 + 0.7 * age;
    }

    this.fourierPathGeo.setDrawRange(0, count);
    this.fourierPathGeo.attributes.position.needsUpdate = true;
    this.fourierPathGeo.attributes.color.needsUpdate = true;
    this.fourierGlowGeo.setDrawRange(0, count);
    this.fourierGlowGeo.attributes.position.needsUpdate = true;
    this.fourierGlowGeo.attributes.aHeat.needsUpdate = true;

    const bArr = this.fourierBeaconGeo.attributes.position.array as Float32Array;
    bArr[0] = cx;
    bArr[1] = cy;
    bArr[2] = 0;
    this.fourierBeaconGeo.attributes.position.needsUpdate = true;

    // Audio modulation by orbital velocity + gentle harmonic pings on octants
    const spd = Math.hypot(velX, velY);
    this.audio.modulate(Math.min(1, spd / 11.0), Math.min(1, activeN / 24));
    const phaseOct = Math.floor((this.fourierTime / (Math.PI * 2)) * 8);
    if (!paused && phaseOct !== Math.floor(((this.fourierTime - dt * 0.92 * speed) / (Math.PI * 2)) * 8)) {
      this.audio.triggerNote(Math.min(0.95, 0.2 + ((Math.abs(cy) / 2.4) * 0.65)), 0.42, Math.max(-0.8, Math.min(0.8, cx * 0.35)), false);
    }

    const phaseDeg = (((this.fourierTime * 180) / Math.PI) % 360 + 360) % 360;
    const ko = this.lang === 'ko';
    return {
      status: ko
        ? `주전원 ${activeN}개 합성 · θ = ${phaseDeg.toFixed(1)}° · 프리셋: ${fourierPreset}`
        : `${activeN} Epicycles · θ = ${phaseDeg.toFixed(1)}° · Shape: ${fourierPreset}`,
      formula: `f(t) = (${cx.toFixed(3)}, ${cy.toFixed(3)})  |  N = ${activeN} harmonics`,
    };
  }

  // --- 5. GOLDEN ANGLE PHYLLOTAXIS (12,000 SEEDS) ---
  private stepPhyllotaxis(dt: number): { status: string; formula: string } {
    const { paused, speed, phylloCount, phylloAngleDeg, phylloDome, phylloAutoSweep } = this.params;

    const count = Math.min(MAX_PHYLLO_SEEDS, Math.max(200, phylloCount));
    const effectiveDeg = phylloAutoSweep
      ? phylloAngleDeg + Math.sin(this.elapsed * 0.42 * speed) * 0.32
      : phylloAngleDeg;
    const radStep = (effectiveDeg * Math.PI) / 180;

    if (!paused) {
      this.phylloWaveRadius = (this.phylloWaveRadius + dt * 1.45 * speed) % 4.6;
      const fibRings = [0.6, 1.1, 1.65, 2.3, 3.05, 3.85];
      const fIdx = fibRings.findIndex((r) => Math.abs(this.phylloWaveRadius - r) < 0.06);
      if (fIdx !== -1 && fIdx !== this.phylloLastFibIdx) {
        this.phylloLastFibIdx = fIdx;
        this.audio.triggerNote(0.2 + fIdx * 0.13, 0.58, (fIdx % 2 === 0 ? -0.35 : 0.35), fIdx === 5);
      }
      if (!this.isUserDragging) {
        this.phylloGroup.rotation.y += dt * 0.16 * speed;
      }
    }

    const pos = this.phylloGeo.attributes.position.array as Float32Array;
    const heat = this.phylloGeo.attributes.aHeat.array as Float32Array;
    const cScale = 3.85 / Math.sqrt(count);
    const waveR = this.phylloWaveRadius;

    for (let n = 0; n < count; n++) {
      const r = cScale * Math.sqrt(n);
      const theta = n * radStep;
      const yDome = (1.0 - (r / 3.9) * (r / 3.9)) * phylloDome * 1.85 - phylloDome * 0.65;
      const i3 = n * 3;
      pos[i3] = r * Math.cos(theta);
      pos[i3 + 1] = yDome;
      pos[i3 + 2] = r * Math.sin(theta);

      const pulse = Math.exp(-Math.pow((r - waveR) * 3.4, 2));
      const radialTone = r / 3.9;
      heat[n] = Math.min(1, 0.15 + radialTone * 0.52 + pulse * 0.55);
    }

    this.phylloGeo.setDrawRange(0, count);
    this.phylloGeo.attributes.position.needsUpdate = true;
    this.phylloGeo.attributes.aHeat.needsUpdate = true;

    const goldenErr = Math.abs(effectiveDeg - 137.507764);
    const harmony = Math.exp(-goldenErr * 4.5);
    this.audio.modulate(0.28 + harmony * 0.45, 0.3 + Math.sin(waveR) * 0.25);

    const ko = this.lang === 'ko';
    return {
      status: ko
        ? `${count.toLocaleString()} 씨앗 · θ = ${effectiveDeg.toFixed(4)}° · 황금조화 ${(harmony * 100).toFixed(0)}%`
        : `${count.toLocaleString()} Seeds · θ = ${effectiveDeg.toFixed(4)}° · Harmony ${(harmony * 100).toFixed(0)}%`,
      formula: `θ = ${effectiveDeg.toFixed(5)}° (Δφ = ${goldenErr.toFixed(4)}°)  |  r_n = c√n`,
    };
  }

  // --- 6. GPU FRAGMENT SHADER FRACTAL (JULIA & MANDELBROT) ---
  private stepFractal(dt: number): { status: string; formula: string } {
    const { paused, speed, fractalType, fractalCRe, fractalCIm, fractalZoom, fractalMaxIter, fractalAutoMorph } =
      this.params;

    let cRe = fractalCRe;
    let cIm = fractalCIm;

    if (fractalType === 'julia' && fractalAutoMorph && !paused) {
      this.fractalOrbitAngle += dt * 0.34 * speed;
      // Orbit smoothly near the resonant boundary of the Mandelbrot main cardioid
      cRe = 0.7885 * Math.cos(this.fractalOrbitAngle);
      cIm = 0.7885 * Math.sin(this.fractalOrbitAngle);
      if (Math.abs(this.fractalOrbitAngle - this.fractalLastNoteAngle) > Math.PI / 4) {
        this.fractalLastNoteAngle = this.fractalOrbitAngle;
        this.audio.triggerNote(0.22 + (0.5 + 0.5 * Math.sin(this.fractalOrbitAngle)) * 0.65, 0.55, Math.cos(this.fractalOrbitAngle) * 0.5, false);
      }
    }

    const totalZoom = Math.max(0.35, fractalZoom * this.fractalWheelMult);
    this.fractalMat.uniforms.uResolution.value.set(this.width, this.height);
    this.fractalMat.uniforms.uCenter.value.set(this.fractalPanX, this.fractalPanY);
    this.fractalMat.uniforms.uC.value.set(cRe, cIm);
    this.fractalMat.uniforms.uZoom.value = totalZoom;
    this.fractalMat.uniforms.uTime.value = this.elapsed;
    this.fractalMat.uniforms.uMode.value = fractalType === 'mandelbrot' ? 1 : 0;
    this.fractalMat.uniforms.uMaxIter.value = fractalMaxIter;

    this.audio.modulate(
      Math.min(1, Math.log10(totalZoom + 1) * 0.45 + 0.2),
      Math.min(1, Math.hypot(cRe, cIm) * 0.65)
    );

    // Subtle crosshair on HUD when zooming deep
    if (totalZoom > 1.5) {
      this.hudCtx.save();
      this.hudCtx.strokeStyle = 'rgba(0, 242, 254, 0.32)';
      this.hudCtx.lineWidth = 1;
      const cx = this.width * 0.5;
      const cy = this.height * 0.5;
      this.hudCtx.beginPath();
      this.hudCtx.moveTo(cx - 10, cy);
      this.hudCtx.lineTo(cx + 10, cy);
      this.hudCtx.moveTo(cx, cy - 10);
      this.hudCtx.lineTo(cx, cy + 10);
      this.hudCtx.stroke();
      this.hudCtx.restore();
    }

    const sign = cIm >= 0 ? '+' : '−';
    return {
      status: `${fractalType === 'julia' ? 'Julia Set' : 'Mandelbrot'} · Zoom ${totalZoom.toFixed(1)}× · ${fractalMaxIter} iter`,
      formula:
        fractalType === 'julia'
          ? `c = ${cRe.toFixed(4)} ${sign} ${Math.abs(cIm).toFixed(4)}i  |  Center (${this.fractalPanX.toFixed(3)}, ${this.fractalPanY.toFixed(3)})`
          : `Center = ${this.fractalPanX.toFixed(5)} ${this.fractalPanY >= 0 ? '+' : '−'} ${Math.abs(this.fractalPanY).toFixed(5)}i  |  Zoom ${totalZoom.toFixed(1)}×`,
    };
  }

  // --- 7. 4D HOPF FIBRATION (S^3 -> S^2) ---
  private stepHopf(dt: number): { status: string; formula: string } {
    const { paused, speed, hopfFibers, hopfLayers, hopfRot4D, hopfAutoOrbit } = this.params;

    if (!paused) {
      this.hopfRotAngle += dt * hopfRot4D * 0.45 * speed;
      this.hopfBeadPhase += dt * 1.15 * speed;

      if (this.hopfBeadPhase - this.hopfLastChimePhase > Math.PI * 0.5) {
        this.hopfLastChimePhase = this.hopfBeadPhase;
        const pitch = 0.25 + ((Math.sin(this.hopfRotAngle) * 0.5 + 0.5) * 0.62);
        this.audio.triggerNote(pitch, 0.56, Math.cos(this.hopfBeadPhase) * 0.45, Math.random() < 0.35);
      }

      if (hopfAutoOrbit && !this.isUserDragging) {
        const offset = this.camera.position.clone().sub(this.controls.target);
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.16 * speed);
        this.camera.position.copy(this.controls.target).add(offset);
      }
    }

    const totalFibers = Math.min(MAX_HOPF_FIBERS, Math.max(8, hopfFibers));
    const layers = Math.min(5, Math.max(1, hopfLayers));
    const perLayer = Math.max(4, Math.floor(totalFibers / layers));
    const activeFibers = Math.min(MAX_HOPF_FIBERS, perLayer * layers);

    const beadPos = this.hopfBeadsGeo.attributes.position.array as Float32Array;
    const beadHeat = this.hopfBeadsGeo.attributes.aHeat.array as Float32Array;
    let beadIdx = 0;

    const tmpColor = new THREE.Color();

    for (let f = 0; f < MAX_HOPF_FIBERS; f++) {
      const loop = this.hopfLines[f];
      if (f < activeFibers) {
        const layerIdx = Math.floor(f / perLayer);
        const inLayer = f % perLayer;
        // Torus latitudes distributed smoothly across S^2 (avoiding singular pole)
        const eta = layers === 1 ? 0.84 : 0.42 + (layerIdx / (layers - 1)) * 0.72;
        const phi = (inLayer / perLayer) * Math.PI * 2 + layerIdx * 0.35;

        loop.visible = true;
        const posArr = loop.geometry.attributes.position.array as Float32Array;
        for (let s = 0; s < HOPF_RING_SEGS; s++) {
          const xi = (s / HOPF_RING_SEGS) * Math.PI * 2;
          const [px, py, pz] = hopfFiberPoint(eta, phi, xi, this.hopfRotAngle);
          posArr[s * 3] = px;
          posArr[s * 3 + 1] = py;
          posArr[s * 3 + 2] = pz;
        }
        loop.geometry.attributes.position.needsUpdate = true;

        // Harmonic cyber-cyan -> violet -> neon magenta gradient across base sphere S^2
        const hue = 0.52 + (layerIdx / Math.max(1, layers)) * 0.24 + (inLayer / perLayer) * 0.14;
        tmpColor.setHSL(hue % 1, 0.92, 0.62);
        (loop.material as THREE.LineBasicMaterial).color.copy(tmpColor);

        // Energy beads streaming along each fiber
        for (let b = 0; b < HOPF_BEADS_PER_FIBER; b++) {
          const xi = this.hopfBeadPhase + (b / HOPF_BEADS_PER_FIBER) * Math.PI * 2 + layerIdx * 0.5;
          const [bx, by, bz] = hopfFiberPoint(eta, phi, xi, this.hopfRotAngle);
          beadPos[beadIdx * 3] = bx;
          beadPos[beadIdx * 3 + 1] = by;
          beadPos[beadIdx * 3 + 2] = bz;
          beadHeat[beadIdx] = 0.35 + (layerIdx / Math.max(1, layers)) * 0.55;
          beadIdx++;
        }
      } else {
        loop.visible = false;
      }
    }

    this.hopfBeadsGeo.setDrawRange(0, beadIdx);
    this.hopfBeadsGeo.attributes.position.needsUpdate = true;
    this.hopfBeadsGeo.attributes.aHeat.needsUpdate = true;

    this.audio.modulate(
      0.35 + 0.35 * Math.abs(Math.sin(this.hopfRotAngle)),
      0.35 + (layers / 5) * 0.45
    );

    const deg4D = (((this.hopfRotAngle * 180) / Math.PI) % 360 + 360) % 360;
    const ko = this.lang === 'ko';
    return {
      status: ko
        ? `${activeFibers} 빌라소 파이버 · ${layers} 중첩 토러스 · 4D θ=${deg4D.toFixed(0)}°`
        : `${activeFibers} Villarceau Fibers · ${layers} Nested Tori · 4D θ=${deg4D.toFixed(0)}°`,
      formula: `S³ → S²  |  Fibers = ${activeFibers}, Layers = ${layers}, 4D Rot = ${deg4D.toFixed(1)}°`,
    };
  }

  // --- 8. CHLADNI ACOUSTIC RESONANCE (36,000 PARTICLES) ---
  private stepChladni(dt: number): { status: string; formula: string } {
    const { paused, speed, chladniVib, chladniWave3D, chladniAutoCycle } = this.params;

    if (!paused && chladniAutoCycle) {
      this.chladniCycleTimer += dt * speed;
      if (this.chladniCycleTimer > 6.5) {
        this.chladniCycleTimer = 0;
        this.chladniPresetIdx = (this.chladniPresetIdx + 1) % CHLADNI_PRESETS.length;
        const preset = CHLADNI_PRESETS[this.chladniPresetIdx];
        this.chladniActiveN = preset.n;
        this.chladniActiveM = preset.m;
        this.burstChladniParticles(0.42);
        const pitch = Math.min(0.92, 0.18 + ((preset.n + preset.m) / 18) * 0.68);
        this.audio.triggerNote(pitch, 0.85, 0, true);
      }
    }

    const n = this.chladniActiveN;
    const m = this.chladniActiveM;
    const xy = this.chladniXY;
    const pos = this.chladniPos;
    const heat = this.chladniHeat;
    const S = 3.2;
    const vibStep = Math.min(0.06, dt * 1.75 * chladniVib * speed);
    const waveOsc = Math.sin(this.elapsed * 5.2 * speed);
    let settledCount = 0;

    for (let i = 0; i < CHLADNI_COUNT; i++) {
      const i2 = i * 2;
      let x = xy[i2];
      let y = xy[i2 + 1];

      // Chladni standing-wave eigenfunction on square plate [-1, 1]^2
      const val =
        Math.cos(n * Math.PI * x) * Math.cos(m * Math.PI * y) -
        Math.cos(m * Math.PI * x) * Math.cos(n * Math.PI * y);
      const amp = Math.abs(val);

      if (!paused) {
        // Particles vibrate randomly proportional to local wave amplitude -> settle on nodal lines (val = 0)!
        const kick = (amp * 0.55 + 0.008) * vibStep;
        x += (Math.random() - 0.5) * 2.0 * kick;
        y += (Math.random() - 0.5) * 2.0 * kick;
        if (x < -1 || x > 1 || y < -1 || y > 1) {
          x = Math.random() * 2 - 1;
          y = Math.random() * 2 - 1;
        }
        xy[i2] = x;
        xy[i2 + 1] = y;
      }

      if (amp < 0.14) settledCount++;

      const i3 = i * 3;
      pos[i3] = x * S;
      pos[i3 + 1] = val * chladniWave3D * 0.55 * waveOsc;
      pos[i3 + 2] = y * S;
      // Nodal particles glow brilliant cyber-cyan -> magenta; excited particles stay deep indigo
      heat[i] = Math.max(0.08, Math.min(1.0, 0.94 - amp * 0.52));
    }

    this.chladniGeo.attributes.position.needsUpdate = true;
    this.chladniGeo.attributes.aHeat.needsUpdate = true;

    const crystalPct = (settledCount / CHLADNI_COUNT) * 100;
    this.audio.modulate(Math.max(0.15, 1 - crystalPct / 100), 0.35 + (crystalPct / 100) * 0.5);

    const ko = this.lang === 'ko';
    return {
      status: ko
        ? `36,000 입자 · 공명 모드 (${n}, ${m}) · 마디선 결정화 ${crystalPct.toFixed(0)}%`
        : `36,000 Particles · Mode (${n}, ${m}) · Crystallized ${crystalPct.toFixed(0)}%`,
      formula: `cos(${n}πx)cos(${m}πy) − cos(${m}πx)cos(${n}πy) = 0  |  ${ko ? '결정화' : 'Nodal Lock'} ${crystalPct.toFixed(1)}%`,
    };
  }

  // --- 9. FIGURE-8 KLEIN BOTTLE <-> TORUS TOPOLOGY ---
  private stepKlein(dt: number): { status: string; formula: string } {
    const { paused, speed, kleinMorph, kleinRadius, kleinAutoOrbit } = this.params;
    const pos = this.kleinGeo.attributes.position.array as Float32Array;
    const heat = this.kleinGeo.attributes.aHeat.array as Float32Array;

    if (!paused) {
      this.kleinProbeU += dt * 1.15 * speed;
      const flips = Math.floor(this.kleinProbeU / (Math.PI * 2));
      if (flips > this.kleinLastFlip) {
        this.kleinLastFlip = flips;
        this.audio.triggerNote(0.32 + (flips % 5) * 0.13, 0.72, (flips % 2 === 0 ? -0.4 : 0.4), true);
      }
      if (kleinAutoOrbit && !this.isUserDragging) {
        const offset = this.camera.position.clone().sub(this.controls.target);
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.2 * speed);
        this.camera.position.copy(this.controls.target).add(offset);
      }
    }

    let idx = 0;
    const wavePhase = this.elapsed * 1.8 * speed;
    for (let iu = 0; iu < KLEIN_U; iu++) {
      const u = (iu / KLEIN_U) * Math.PI * 2;
      for (let iv = 0; iv < KLEIN_V; iv++) {
        const v = (iv / KLEIN_V) * Math.PI * 2;
        const [x, y, z] = kleinBottlePoint(u, v, kleinRadius, kleinMorph);
        pos[idx * 3] = x;
        pos[idx * 3 + 1] = y;
        pos[idx * 3 + 2] = z;
        const shimmer = 0.5 + 0.5 * Math.sin(u * 2 + v - wavePhase);
        heat[idx] = Math.min(1, 0.16 + 0.45 * (iv / KLEIN_V) + 0.34 * shimmer * kleinMorph);
        idx++;
      }
    }
    this.kleinGeo.attributes.position.needsUpdate = true;
    this.kleinGeo.attributes.aHeat.needsUpdate = true;

    // Update 12 glowing meridian seams
    for (let s = 0; s < KLEIN_SEAMS; s++) {
      const uFixed = (s / KLEIN_SEAMS) * Math.PI * 2;
      const sArr = this.kleinSeamLines[s].geometry.attributes.position.array as Float32Array;
      for (let k = 0; k < 96; k++) {
        const v = (k / 96) * Math.PI * 2;
        const [x, y, z] = kleinBottlePoint(uFixed, v, kleinRadius, kleinMorph);
        sArr[k * 3] = x;
        sArr[k * 3 + 1] = y;
        sArr[k * 3 + 2] = z;
      }
      this.kleinSeamLines[s].geometry.attributes.position.needsUpdate = true;
    }

    // Geodesic traveler reversing orientation across the Klein surface
    const [px, py, pz] = kleinBottlePoint(this.kleinProbeU, this.kleinProbeU * 0.5, kleinRadius, kleinMorph);
    const pArr = this.kleinProbeGeo.attributes.position.array as Float32Array;
    pArr[0] = px;
    pArr[1] = py;
    pArr[2] = pz;
    this.kleinProbeGeo.attributes.position.needsUpdate = true;

    this.audio.modulate(0.3 + 0.4 * kleinMorph, 0.28 + 0.42 * Math.abs(Math.sin(this.kleinProbeU * 0.5)));

    const ko = this.lang === 'ko';
    const morphPct = Math.round(kleinMorph * 100);
    return {
      status: ko
        ? `20,000 위상 입자 · 변형 ${morphPct}% · 방향 반전: ${this.kleinLastFlip}`
        : `20,000 Surface Particles · Morph ${morphPct}% · Flips: ${this.kleinLastFlip}`,
      formula: `r = ${kleinRadius.toFixed(2)}, morph = ${kleinMorph.toFixed(2)}  |  χ(K) = 0 (${ko ? '비가향 다양체' : 'Non-orientable'})`,
    };
  }

  // --- 10. 3D LISSAJOUS HARMONIC KNOTS ---
  private stepLissajous(dt: number): { status: string; formula: string } {
    const { paused, speed, lissA, lissB, lissC, lissPhaseSpeed, lissAutoOrbit } = this.params;
    if (!paused) {
      this.lissPhase += dt * lissPhaseSpeed * 0.65 * speed;
      this.lissCometT += dt * 0.55 * speed;
      const chimeIdx = Math.floor((this.lissCometT * lissA) / Math.PI);
      if (chimeIdx > this.lissLastChime) {
        this.lissLastChime = chimeIdx;
        const pitch = 0.18 + ((chimeIdx * (lissB + lissC)) % 12) / 14;
        this.audio.triggerNote(Math.min(0.95, pitch), 0.55, Math.sin(this.lissCometT * lissA) * 0.55, chimeIdx % 4 === 0);
      }
      if (lissAutoOrbit && !this.isUserDragging) {
        const offset = this.camera.position.clone().sub(this.controls.target);
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.16 * speed);
        this.camera.position.copy(this.controls.target).add(offset);
      }
    }

    const pos = this.lissLineGeo.attributes.position.array as Float32Array;
    const col = this.lissLineGeo.attributes.color.array as Float32Array;
    const gPos = this.lissGlowGeo.attributes.position.array as Float32Array;
    const gHeat = this.lissGlowGeo.attributes.aHeat.array as Float32Array;
    const S = 2.35;
    const dx = this.lissPhase;
    const dy = this.lissPhase * 0.62 + 0.9;
    const tmpCol = new THREE.Color();

    for (let i = 0; i < LISS_SEGMENTS; i++) {
      const t = (i / LISS_SEGMENTS) * Math.PI * 2;
      const x = Math.sin(lissA * t + dx) * S;
      const y = Math.sin(lissB * t + dy) * S;
      const z = Math.sin(lissC * t) * S;
      const i3 = i * 3;
      pos[i3] = x;
      pos[i3 + 1] = y;
      pos[i3 + 2] = z;

      gPos[i3] = x;
      gPos[i3 + 1] = y;
      gPos[i3 + 2] = z;

      const u = i / LISS_SEGMENTS;
      const hue = (0.52 + u * 0.42) % 1;
      tmpCol.setHSL(hue, 0.95, 0.62);
      col[i3] = tmpCol.r;
      col[i3 + 1] = tmpCol.g;
      col[i3 + 2] = tmpCol.b;
      gHeat[i] = 0.25 + 0.68 * (0.5 + 0.5 * Math.sin(t * lissC + this.elapsed * 2.2));
    }

    this.lissLineGeo.attributes.position.needsUpdate = true;
    this.lissLineGeo.attributes.color.needsUpdate = true;
    this.lissGlowGeo.attributes.position.needsUpdate = true;
    this.lissGlowGeo.attributes.aHeat.needsUpdate = true;

    // 3 phase-locked comets
    const cArr = this.lissCometGeo.attributes.position.array as Float32Array;
    for (let k = 0; k < 3; k++) {
      const ct = this.lissCometT + (k * Math.PI * 2) / 3;
      cArr[k * 3] = Math.sin(lissA * ct + dx) * S;
      cArr[k * 3 + 1] = Math.sin(lissB * ct + dy) * S;
      cArr[k * 3 + 2] = Math.sin(lissC * ct) * S;
    }
    this.lissCometGeo.attributes.position.needsUpdate = true;

    const vx = lissA * Math.cos(lissA * this.lissCometT + dx);
    const vy = lissB * Math.cos(lissB * this.lissCometT + dy);
    const vz = lissC * Math.cos(lissC * this.lissCometT);
    this.audio.modulate(Math.min(1, Math.hypot(vx, vy, vz) / 14), 0.32 + 0.35 * Math.abs(Math.sin(dx)));

    const ko = this.lang === 'ko';
    const deg = (((dx * 180) / Math.PI) % 360 + 360) % 360;
    return {
      status: ko
        ? `조화 매듭 (${lissA} : ${lissB} : ${lissC}) · 위상 δ = ${deg.toFixed(0)}°`
        : `Harmonic Knot (${lissA} : ${lissB} : ${lissC}) · Phase δ = ${deg.toFixed(0)}°`,
      formula: `r(t) = (sin(${lissA}t + ${dx.toFixed(2)}), sin(${lissB}t + ${dy.toFixed(2)}), sin(${lissC}t))`,
    };
  }

  // --- 11. 3D GIELIS SUPERFORMULA (20,000 PARTICLES) ---
  private stepSuperformula(dt: number): { status: string; formula: string } {
    const { paused, speed, superM, superN1, superN23, superAutoMorph } = this.params;

    let m = superM;
    let n1 = superN1;
    let n23 = superN23;

    if (!paused) {
      if (superAutoMorph) {
        this.superMorphClock += dt * 0.24 * speed;
        const count = SUPERFORMULA_PRESETS.length;
        const posF = this.superMorphClock % count;
        const i0 = Math.floor(posF);
        const i1 = (i0 + 1) % count;
        const frac = posF - i0;
        // Smoothstep ease between organic presets
        const s = frac * frac * (3 - 2 * frac);
        const p0 = SUPERFORMULA_PRESETS[i0];
        const p1 = SUPERFORMULA_PRESETS[i1];
        m = p0.m + (p1.m - p0.m) * s;
        n1 = p0.n1 + (p1.n1 - p0.n1) * s;
        n23 = p0.n23 + (p1.n23 - p0.n23) * s;

        if (i0 !== this.superLastPresetIdx) {
          this.superLastPresetIdx = i0;
          this.audio.triggerNote(0.24 + i0 * 0.17, 0.72, 0, true);
        }
      }
      if (!this.isUserDragging) {
        this.superGroup.rotation.y += dt * 0.22 * speed;
        this.superGroup.rotation.x = Math.sin(this.elapsed * 0.3) * 0.25;
      }
    }

    const pos = this.superGeo.attributes.position.array as Float32Array;
    const heat = this.superGeo.attributes.aHeat.array as Float32Array;

    // Precompute r1(theta) and r2(phi) lookup arrays (160 + 125 calls instead of 20,000!)
    const r1Arr = new Float32Array(SUPER_U);
    const cosTh = new Float32Array(SUPER_U);
    const sinTh = new Float32Array(SUPER_U);
    for (let iu = 0; iu < SUPER_U; iu++) {
      const th = (iu / SUPER_U) * Math.PI * 2 - Math.PI;
      r1Arr[iu] = Math.min(2.4, superformulaRadius(th, m, n1, n23, n23));
      cosTh[iu] = Math.cos(th);
      sinTh[iu] = Math.sin(th);
    }

    const r2Arr = new Float32Array(SUPER_V);
    const cosPh = new Float32Array(SUPER_V);
    const sinPh = new Float32Array(SUPER_V);
    for (let iv = 0; iv < SUPER_V; iv++) {
      const ph = ((iv + 0.5) / SUPER_V) * Math.PI - Math.PI * 0.5;
      r2Arr[iv] = Math.min(2.4, superformulaRadius(ph, m, n1, n23, n23));
      cosPh[iv] = Math.cos(ph);
      sinPh[iv] = Math.sin(ph);
    }

    let idx = 0;
    const S = 1.65;
    for (let iu = 0; iu < SUPER_U; iu++) {
      const r1 = r1Arr[iu];
      const ct = cosTh[iu];
      const st = sinTh[iu];
      for (let iv = 0; iv < SUPER_V; iv++) {
        const r2 = r2Arr[iv];
        const cp = cosPh[iv];
        const sp = sinPh[iv];
        const x = r1 * ct * r2 * cp * S;
        const y = r2 * sp * S;
        const z = r1 * st * r2 * cp * S;
        pos[idx * 3] = x;
        pos[idx * 3 + 1] = y;
        pos[idx * 3 + 2] = z;
        const radNorm = Math.min(1, Math.hypot(x, y, z) / 2.75);
        heat[idx] = Math.min(1, 0.14 + radNorm * 0.82);
        idx++;
      }
    }
    this.superGeo.attributes.position.needsUpdate = true;
    this.superGeo.attributes.aHeat.needsUpdate = true;

    this.audio.modulate(0.28 + Math.min(0.6, m / 20), Math.min(1, 0.3 + Math.abs(Math.sin(this.elapsed * 0.7)) * 0.45));

    const ko = this.lang === 'ko';
    return {
      status: ko
        ? `20,000 유기 입자 · 대칭 m = ${m.toFixed(1)} · n₁ = ${n1.toFixed(2)}`
        : `20,000 Organic Particles · m = ${m.toFixed(1)} · n₁ = ${n1.toFixed(2)}`,
      formula: `m = ${m.toFixed(2)}, n₁ = ${n1.toFixed(2)}, n₂ = n₃ = ${n23.toFixed(2)}`,
    };
  }

  // --- 12. DOUBLE PENDULUM CHAOS SWARM (48 RK4 PENDULUMS) ---
  private stepPendulum(dt: number): { status: string; formula: string } {
    const { paused, speed, pendGravity, pendMassRatio, pendSwarmCount } = this.params;
    const activeN = Math.min(MAX_PENDULUMS, Math.max(1, pendSwarmCount));
    const L = 1.25;
    const pivotY = 0.85;

    if (!paused) {
      const substeps = 4;
      const h = (Math.min(0.032, dt) * speed) / substeps;
      this.pendElapsed += dt * speed;

      const heroIdx = Math.floor(activeN * 0.5);
      const prevW2 = this.pendulums[heroIdx]?.w2 ?? 0;

      for (let i = 0; i < activeN; i++) {
        const p = this.pendulums[i];
        for (let s = 0; s < substeps; s++) {
          stepDoublePendulumRK4(p, h, pendGravity, pendMassRatio);
        }
        const x1 = L * Math.sin(p.th1);
        const y1 = pivotY - L * Math.cos(p.th1);
        const x2 = x1 + L * Math.sin(p.th2);
        const y2 = y1 - L * Math.cos(p.th2);

        const trail = this.pendTrails[i];
        trail.push([x2, y2]);
        if (trail.length > PEND_TRAIL_LEN) trail.shift();
      }

      // Detect chaotic whip / flip on hero pendulum for harmonic chime
      const hero = this.pendulums[heroIdx];
      if (hero) {
        const angEnergy = Math.hypot(hero.w1, hero.w2);
        this.audio.modulate(Math.min(1, angEnergy / 12.0), Math.min(1, Math.abs(hero.w2) / 10.0));
        if (Math.abs(hero.w2) > 7.5 && Math.abs(prevW2) <= 7.5 && this.elapsed - this.pendLastFlipTime > 0.25) {
          this.pendLastFlipTime = this.elapsed;
          this.pendHeroFlips++;
          const x2 = L * (Math.sin(hero.th1) + Math.sin(hero.th2));
          const y2 = pivotY - L * (Math.cos(hero.th1) + Math.cos(hero.th2));
          this.ripples.push({
            x: x2,
            y: y2,
            z: 0,
            r: 0.04,
            maxR: 1.35,
            alpha: 1,
            speed: 2.1,
            color: [0.2, 0.95, 0.72],
            heat: 0.72,
            plane: 'xy',
          });
          this.audio.triggerNote(
            Math.min(0.95, 0.2 + (Math.abs(hero.w2) / 14) * 0.7),
            0.78,
            Math.max(-0.75, Math.min(0.75, x2 * 0.35)),
            this.pendHeroFlips % 3 === 0
          );
        }
      }
    }

    // Write all 48 glowing rainbow trails + bob tips
    const tPos = this.pendTrailGeo.attributes.position.array as Float32Array;
    const tCol = this.pendTrailGeo.attributes.color.array as Float32Array;
    const bPos = this.pendBobGeo.attributes.position.array as Float32Array;
    const bHeat = this.pendBobGeo.attributes.aHeat.array as Float32Array;
    const tmpCol = new THREE.Color();
    let segVerts = 0;

    // Measure butterfly-effect divergence across the swarm
    let spreadSum = 0;
    const refP = this.pendulums[0];
    const refX = L * (Math.sin(refP.th1) + Math.sin(refP.th2));
    const refY = pivotY - L * (Math.cos(refP.th1) + Math.cos(refP.th2));

    for (let i = 0; i < activeN; i++) {
      const frac = activeN > 1 ? i / (activeN - 1) : 0.5;
      // Cyber Cyan (0.52) -> Violet (0.76) -> Neon Magenta (0.94)
      tmpCol.setHSL(0.52 + frac * 0.42, 0.95, 0.58);

      const p = this.pendulums[i];
      const x1 = L * Math.sin(p.th1);
      const y1 = pivotY - L * Math.cos(p.th1);
      const x2 = x1 + L * Math.sin(p.th2);
      const y2 = y1 - L * Math.cos(p.th2);
      const zOff = (frac - 0.5) * 0.35;

      spreadSum += Math.hypot(x2 - refX, y2 - refY);

      bPos[i * 3] = x2;
      bPos[i * 3 + 1] = y2;
      bPos[i * 3 + 2] = zOff;
      bHeat[i] = 0.25 + frac * 0.7;

      const trail = this.pendTrails[i];
      for (let k = 1; k < trail.length; k++) {
        const age = k / trail.length;
        const fade = age * age * 0.72;
        const p0 = trail[k - 1];
        const p1 = trail[k];

        tPos[segVerts * 3] = p0[0];
        tPos[segVerts * 3 + 1] = p0[1];
        tPos[segVerts * 3 + 2] = zOff;
        tCol[segVerts * 3] = tmpCol.r * fade;
        tCol[segVerts * 3 + 1] = tmpCol.g * fade;
        tCol[segVerts * 3 + 2] = tmpCol.b * fade;
        segVerts++;

        tPos[segVerts * 3] = p1[0];
        tPos[segVerts * 3 + 1] = p1[1];
        tPos[segVerts * 3 + 2] = zOff;
        tCol[segVerts * 3] = tmpCol.r * fade;
        tCol[segVerts * 3 + 1] = tmpCol.g * fade;
        tCol[segVerts * 3 + 2] = tmpCol.b * fade;
        segVerts++;
      }
    }

    this.pendTrailGeo.setDrawRange(0, segVerts);
    this.pendTrailGeo.attributes.position.needsUpdate = true;
    this.pendTrailGeo.attributes.color.needsUpdate = true;
    this.pendBobGeo.setDrawRange(0, activeN);
    this.pendBobGeo.attributes.position.needsUpdate = true;
    this.pendBobGeo.attributes.aHeat.needsUpdate = true;

    // Hero mechanical arms (middle pendulum)
    const hero = this.pendulums[Math.floor(activeN * 0.5)];
    const hx1 = L * Math.sin(hero.th1);
    const hy1 = pivotY - L * Math.cos(hero.th1);
    const hx2 = hx1 + L * Math.sin(hero.th2);
    const hy2 = hy1 - L * Math.cos(hero.th2);
    const armArr = this.pendHeroArmGeo.attributes.position.array as Float32Array;
    armArr[0] = 0; armArr[1] = pivotY; armArr[2] = 0.25;
    armArr[3] = hx1; armArr[4] = hy1; armArr[5] = 0.25;
    armArr[6] = hx2; armArr[7] = hy2; armArr[8] = 0.25;
    this.pendHeroArmGeo.attributes.position.needsUpdate = true;

    const jArr = this.pendHeroJointGeo.attributes.position.array as Float32Array;
    jArr.set(armArr);
    this.pendHeroJointGeo.attributes.position.needsUpdate = true;

    const avgSpread = spreadSum / Math.max(1, activeN);
    const ko = this.lang === 'ko';
    return {
      status: ko
        ? `${activeN}개 이중 진자 · 발산도 Δ = ${avgSpread.toFixed(2)} · t = ${this.pendElapsed.toFixed(1)}s`
        : `${activeN} Double Pendulums · Divergence Δ = ${avgSpread.toFixed(2)} · t = ${this.pendElapsed.toFixed(1)}s`,
      formula: `θ₁=${((hero.th1 * 180) / Math.PI).toFixed(1)}°, θ₂=${((hero.th2 * 180) / Math.PI).toFixed(1)}°  |  g=${pendGravity.toFixed(1)}, m₂/m₁=${pendMassRatio.toFixed(1)}`,
    };
  }

  // --- 13. QUANTUM HYDROGEN ATOM ORBITALS (32,000 MCMC SAMPLES) ---
  private stepOrbital(dt: number): { status: string; formula: string } {
    const { paused, speed, orbN, orbL, orbM, orbAutoOrbit } = this.params;
    if (!paused) {
      this.orbitalPhaseClock += dt * speed;
      if (orbAutoOrbit && !this.isUserDragging) {
        this.orbitalGroup.rotation.y += dt * 0.22 * speed;
        this.orbitalGroup.rotation.x = Math.sin(this.orbitalPhaseClock * 0.28) * 0.22;
      }
    }

    const subshells = ['s', 'p', 'd', 'f', 'g'];
    const sub = subshells[orbL] ?? 'g';
    this.audio.modulate(0.28 + orbN * 0.1 + this.micPulse * 0.3, 0.35 + orbL * 0.14);

    const ko = this.lang === 'ko';
    return {
      status: ko
        ? `32,000 전자 확률 구름 · ${orbN}${sub} 오비탈 (n=${orbN}, l=${orbL}, m=${orbM})`
        : `32,000 Electron Cloud · ${orbN}${sub} Orbital (n=${orbN}, l=${orbL}, m=${orbM})`,
      formula: `ψ(${orbN}, ${orbL}, ${orbM})  |  ${ko ? '에너지 준위' : 'Energy'} E(${orbN}) = −${(13.6 / (orbN * orbN)).toFixed(2)} eV`,
    };
  }

  // --- 14. GRAY-SCOTT TURING REACTION-DIFFUSION (GPU PING-PONG FBO) ---
  private stepTuringGpuPasses(passes: number, allowBrush: boolean): void {
    const prevTarget = this.renderer.getRenderTarget();
    this.turingSimMat.uniforms.uFeed.value = this.params.turingFeed;
    this.turingSimMat.uniforms.uKill.value = this.params.turingKill;
    this.turingSimMat.uniforms.uBrushRadius.value = this.params.turingBrush;
    this.turingSimMat.uniforms.uBrushPos.value.copy(this.turingBrushUv);

    for (let i = 0; i < passes; i++) {
      this.turingSimMat.uniforms.uPrev.value = this.turingRT_A.texture;
      this.turingSimMat.uniforms.uBrushActive.value = allowBrush && this.turingBrushActive && i === 0 ? 1.0 : 0.0;
      this.renderer.setRenderTarget(this.turingRT_B);
      this.renderer.render(this.turingSimScene, this.orthoCamera);
      // Swap ping-pong buffers
      const tmp = this.turingRT_A;
      this.turingRT_A = this.turingRT_B;
      this.turingRT_B = tmp;
      this.turingSteps++;
    }

    this.renderer.setRenderTarget(prevTarget);
    this.turingRenderMat.uniforms.uField.value = this.turingRT_A.texture;
    this.turingRenderMat.uniforms.uPulse.value = this.micPulse;
  }

  private stepTuring(): { status: string; formula: string } {
    const { paused, speed, turingFeed, turingKill } = this.params;
    if (!paused) {
      const passes = Math.max(2, Math.min(14, Math.round(7 * speed)));
      this.stepTuringGpuPasses(passes, true);
    }
    this.audio.modulate(0.25 + turingFeed * 7.0, 0.3 + turingKill * 5.0);

    const ko = this.lang === 'ko';
    return {
      status: ko
        ? `GPU FBO 512² · F=${turingFeed.toFixed(4)} · k=${turingKill.toFixed(4)} · Step ${this.turingSteps}`
        : `GPU FBO 512² · F=${turingFeed.toFixed(4)} · k=${turingKill.toFixed(4)} · Step ${this.turingSteps}`,
      formula: `D_u = 1.0, D_v = 0.5, F = ${turingFeed.toFixed(4)}, k = ${turingKill.toFixed(4)}  (${ko ? '드래그하여 그리기' : 'Drag to paint'})`,
    };
  }

  // --- 15. THREE-BODY GRAVITATIONAL CHAOS ---
  private stepThreeBody(dt: number): { status: string; formula: string } {
    const { paused, speed, tbPreset, tbMass3, tbAutoOrbit } = this.params;
    const S = 1.85;

    if (!paused) {
      const substeps = 10;
      const h = (Math.min(0.032, dt) * 1.15 * speed) / substeps;
      for (let s = 0; s < substeps; s++) {
        stepThreeBodyVerlet(this.tbBodies, h);
      }

      // Compute center-of-mass to keep orbiting stars gracefully framed
      let comX = 0;
      let comY = 0;
      let comZ = 0;
      let mSum = 0;
      for (let i = 0; i < 3; i++) {
        const b = this.tbBodies[i];
        comX += b.x * b.m;
        comY += b.y * b.m;
        comZ += b.z * b.m;
        mSum += b.m;
      }
      comX /= mSum;
      comY /= mSum;
      comZ /= mSum;

      let minDist = 1e6;
      let maxSpeed = 0;
      for (let i = 0; i < 3; i++) {
        const b = this.tbBodies[i];
        const px = (b.x - comX) * S;
        const py = (b.y - comY) * S;
        const pz = (b.z - comZ) * S;
        this.tbTrails[i].push([px, py, pz]);
        if (this.tbTrails[i].length > TB_TRAIL_LEN) this.tbTrails[i].shift();
        maxSpeed = Math.max(maxSpeed, Math.hypot(b.vx, b.vy, b.vz));
        for (let j = i + 1; j < 3; j++) {
          const d = Math.hypot(b.x - this.tbBodies[j].x, b.y - this.tbBodies[j].y, b.z - this.tbBodies[j].z);
          if (d < minDist) minDist = d;
        }
      }

      // Trigger gravitational flyby ripple + harmonic chime!
      if (minDist < 0.38 && this.elapsed - this.tbLastFlybyTime > 0.35) {
        this.tbLastFlybyTime = this.elapsed;
        this.tbFlybys++;
        this.audio.triggerNote(Math.min(0.95, 0.22 + (1 - minDist) * 0.65), 0.78, 0, this.tbFlybys % 2 === 0);
      }
      this.audio.modulate(Math.min(1, maxSpeed / 2.8), Math.min(1, 0.45 / Math.max(0.25, minDist)));

      if (tbAutoOrbit && !this.isUserDragging) {
        const offset = this.camera.position.clone().sub(this.controls.target);
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.14 * speed);
        this.camera.position.copy(this.controls.target).add(offset);
      }
    }

    if (!paused && this.params.splitCompare && this.tbChaosBodies.length === 3) {
      const substeps = 10;
      const h = (Math.min(0.032, dt) * 1.15 * speed) / substeps;
      for (let s = 0; s < substeps; s++) {
        stepThreeBodyVerlet(this.tbChaosBodies, h);
      }
      let cX = 0;
      let cY = 0;
      let cZ = 0;
      let mS = 0;
      for (let i = 0; i < 3; i++) {
        const b = this.tbChaosBodies[i];
        cX += b.x * b.m;
        cY += b.y * b.m;
        cZ += b.z * b.m;
        mS += b.m;
      }
      cX /= mS;
      cY /= mS;
      cZ /= mS;
      for (let i = 0; i < 3; i++) {
        const b = this.tbChaosBodies[i];
        this.tbChaosTrails[i].push([(b.x - cX) * S, (b.y - cY) * S, (b.z - cZ) * S]);
        if (this.tbChaosTrails[i].length > TB_TRAIL_LEN) this.tbChaosTrails[i].shift();
      }
    }

    const uploadSystem = (
      trails: Array<Array<[number, number, number]>>,
      trailGeos: THREE.BufferGeometry[],
      starGeo: THREE.BufferGeometry
    ) => {
      const starPos = starGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < 3; i++) {
        const tr = trails[i];
        const arr = trailGeos[i].attributes.position.array as Float32Array;
        for (let k = 0; k < tr.length; k++) {
          arr[k * 3] = tr[k][0];
          arr[k * 3 + 1] = tr[k][1];
          arr[k * 3 + 2] = tr[k][2];
        }
        trailGeos[i].setDrawRange(0, tr.length);
        trailGeos[i].attributes.position.needsUpdate = true;
        if (tr.length > 0) {
          const last = tr[tr.length - 1];
          starPos[i * 3] = last[0];
          starPos[i * 3 + 1] = last[1];
          starPos[i * 3 + 2] = last[2];
        }
      }
      starGeo.attributes.position.needsUpdate = true;
    };

    uploadSystem(this.tbTrails, this.tbTrailGeos, this.tbStarGeo);
    if (this.params.splitCompare) {
      uploadSystem(this.tbChaosTrails, this.tbChaosTrailGeos, this.tbChaosStarGeo);
    }

    const ko = this.lang === 'ko';
    return {
      status: ko
        ? `3체 중력 궤도 (${tbPreset}) · m₃ = ${tbMass3.toFixed(2)} · 근접 통과: ${this.tbFlybys}`
        : `Three-Body (${tbPreset}) · m₃ = ${tbMass3.toFixed(2)} · Flybys: ${this.tbFlybys}`,
      formula: `m₁ = 1.00, m₂ = 1.00, m₃ = ${tbMass3.toFixed(2)}  |  Symplectic Velocity-Verlet`,
    };
  }

  // --- 16. SCHWARZSCHILD BLACK HOLE GRAVITATIONAL LENSING ---
  private stepBlackHole(dt: number): { status: string; formula: string } {
    const { paused, speed, bhMass, bhDiskGlow, bhTilt, bhAutoOrbit } = this.params;
    if (!paused && bhAutoOrbit && !this.bhDragActive) {
      this.bhYaw += dt * 0.18 * speed;
    }

    this.blackHoleMat.uniforms.uResolution.value.set(this.width, this.height);
    this.blackHoleMat.uniforms.uTime.value = this.elapsed * (paused ? 0 : speed);
    this.blackHoleMat.uniforms.uYaw.value = this.bhYaw;
    this.blackHoleMat.uniforms.uPitch.value = this.bhPitch;
    this.blackHoleMat.uniforms.uMass.value = bhMass;
    this.blackHoleMat.uniforms.uDiskGlow.value = bhDiskGlow + this.micPulse * 0.55;
    this.blackHoleMat.uniforms.uTilt.value = bhTilt;
    this.blackHoleMat.uniforms.uPulse.value = this.micPulse;

    this.audio.modulate(0.32 + bhMass * 0.25 + this.micPulse * 0.35, 0.45 + Math.abs(bhTilt) * 0.35);

    const ko = this.lang === 'ko';
    return {
      status: ko
        ? `슈바르츠실트 레이마칭 · r_s = ${bhMass.toFixed(2)} · 광자구 = ${(bhMass * 1.5).toFixed(2)}`
        : `Schwarzschild Raymarch · r_s = ${bhMass.toFixed(2)} · Photon Sphere = ${(bhMass * 1.5).toFixed(2)}`,
      formula: `r_s = 2GM/c² = ${bhMass.toFixed(2)}  |  r_photon = 1.5 r_s = ${(bhMass * 1.5).toFixed(2)}`,
    };
  }

  // --- 18. POINCARÉ DISK · HYPERBOLIC {p,q} TILING ---
  private stepPoincare(dt: number): { status: string; formula: string } {
    const { paused, speed, poincareP, poincareQ, poincareModel, poincareFlow } = this.params;
    const g = this.pcGeom;

    if (!paused) {
      if (poincareFlow && !this.pcDragActive) this.pcFlowT += dt * speed;
      this.pcWaveClock += dt * speed;
      if (this.pcWaveClock > 4.6) {
        // Emit a new hyperbolic circle from the viewer's centre
        this.pcWaveClock = 0;
        this.pcWaveR = 0;
        this.pcWaveAmp = 1;
        this.pcWaves++;
        const pitch = Math.min(0.9, 0.16 + ((this.pcWaves * poincareP) % 7) * 0.1);
        this.audio.triggerNote(pitch, 0.62, 0, this.pcWaves % 3 === 0);
      }
      // Constant hyperbolic speed: the ring appears to stall as it nears ∂𝔻
      this.pcWaveR += dt * speed * 1.3;
      this.pcWaveAmp = Math.max(0, this.pcWaveAmp - dt * speed * 0.17);
    }

    // Möbius flow: a Lissajous drift of the translation parameter + slow elliptic rotation
    const t = this.pcFlowT;
    let ax = this.pcUserA.x + 0.36 * Math.sin(0.23 * t);
    let ay = this.pcUserA.y + 0.28 * Math.sin(0.17 * t + 1.1);
    const am = Math.hypot(ax, ay);
    if (am > 0.9) {
      ax *= 0.9 / am;
      ay *= 0.9 / am;
    }
    this.pcRot = 0.05 * t;

    const u = this.poincareMat.uniforms;
    u.uResolution.value.set(this.width, this.height);
    u.uTime.value = this.elapsed;
    u.uP.value = poincareP;
    u.uD.value = g.d;
    u.uR.value = g.r;
    u.uA.value.set(ax, ay);
    u.uRot.value = this.pcRot;
    u.uModel.value = poincareModel === 'halfplane' ? 1 : 0;
    u.uWaveR.value = this.pcWaveR;
    u.uWaveAmp.value = this.pcWaveAmp;
    u.uPulse.value = this.micPulse;

    this.audio.modulate(Math.min(1, 0.25 + Math.hypot(ax, ay) * 0.7), Math.min(1, g.areaOverPi * 0.6 + 0.2));

    // ---- Typeset HUD annotations ----
    const ctx = this.hudCtx;
    const W = this.width;
    const H = this.height;
    const aspect = W / Math.max(1, H);
    const toScreen = (px: number, py: number) => ({
      x: (px / (2 * aspect) + 0.5) * W,
      y: (1 - (py * 0.5 + 0.5)) * H,
    });
    const rho = this.pcWaveR;
    const circ = 2 * Math.PI * Math.sinh(rho);
    if (poincareModel === 'disk') {
      const rimPt = toScreen(0.93 * Math.cos(-0.95), 0.93 * Math.sin(-0.95));
      drawHudMath(ctx, '∂𝔻 : ρ → ∞', rimPt.x + 14, rimPt.y + 14, {
        size: 15,
        color: 'rgba(226, 244, 255, 0.8)',
      });
      if (this.pcWaveAmp > 0.12) {
        const rr = Math.tanh(rho / 2) * 0.93;
        const pt = toScreen(rr * Math.cos(0.6), rr * Math.sin(0.6));
        drawHudMath(ctx, `L = 2π sinh ρ = ${circ.toFixed(1)}`, pt.x + 10, pt.y - 6, {
          size: 13,
          color: '#FDE68A',
          alpha: Math.min(1, this.pcWaveAmp * 1.6),
          glow: 'rgba(250, 204, 21, 0.55)',
        });
      }
    } else {
      const k = 1.35;
      const base = toScreen(-aspect * 0.92, -0.9);
      drawHudMath(ctx, '∂ℍ = ℝ ∪ {∞}', base.x + 8, base.y - 10, {
        size: 14,
        color: 'rgba(226, 244, 255, 0.78)',
      });
      if (this.pcWaveAmp > 0.12) {
        // Hyperbolic circle about i: Euclidean centre i·cosh ρ, radius sinh ρ
        const wx = Math.sinh(rho);
        const wy = Math.cosh(rho);
        const pt = toScreen(wx / k, wy / k - 0.9);
        drawHudMath(ctx, `L = 2π sinh ρ = ${circ.toFixed(1)}`, pt.x + 10, pt.y, {
          size: 13,
          color: '#FDE68A',
          alpha: Math.min(1, this.pcWaveAmp * 1.6),
          glow: 'rgba(250, 204, 21, 0.55)',
        });
      }
    }

    const ko = this.lang === 'ko';
    const sym = `{${poincareP},${poincareQ}}`;
    const modelName = poincareModel === 'disk' ? (ko ? '푸앵카레 원판' : 'Poincaré Disk') : ko ? '상반평면' : 'Half-Plane';
    return {
      status: ko
        ? `${sym} ${modelName} · 타일 넓이 ${g.areaOverPi.toFixed(3)}π · 원 둘레 ${circ.toFixed(1)}`
        : `${sym} ${modelName} · Tile area ${g.areaOverPi.toFixed(3)}π · Circle L = ${circ.toFixed(1)}`,
      formula: `∠ = 2π/q = ${g.interiorDeg.toFixed(1)}°  |  A = (p−2)π − 2πp/q = ${g.areaOverPi.toFixed(3)}π  |  d(c₀,c₁) = ${g.centreSpacing.toFixed(4)}`,
    };
  }

  private hhToScene(y: number, py: number, x: number, out: Float32Array, o: number): void {
    out[o] = (y - HH_Y_CENTER) * HH_SCALE;
    out[o + 1] = py * HH_SCALE;
    out[o + 2] = x * HH_SCALE;
  }

  /** Advances every Hénon–Heiles orbit by `timeUnits`, depositing Σ-crossings. */
  private integrateHenonHeiles(timeUnits: number, live: boolean): number {
    const h = 0.02;
    const steps = Math.max(1, Math.round(timeUnits / h));
    const N = this.hhOrbits.length;
    const posAttr = this.hhPointGeo.attributes.position as THREE.BufferAttribute;
    const heatAttr = this.hhPointGeo.attributes.aHeat as THREE.BufferAttribute;
    const pos = posAttr.array as Float32Array;
    const heat = heatAttr.array as Float32Array;
    const E = this.params.hhEnergy;
    let deposited = 0;
    let firstIdx = this.hhPointCursor;
    let wrapped = false;

    for (let i = 0; i < N; i++) {
      const s = this.hhOrbits[i];
      const orbitHeat = 0.1 + (0.86 * i) / Math.max(1, N - 1);
      const trail = this.hhTrails[i];
      for (let k = 0; k < steps; k++) {
        const x0 = s.x;
        const y0 = s.y;
        const py0 = s.py;
        stepHenonHeiles(s, h);

        if (!Number.isFinite(s.x) || Math.abs(s.x) > 3 || Math.abs(s.y) > 3) {
          // Numerical escape guard: relaunch from a fresh point on Σ
          const fresh = seedHenonHeilesOrbits(E, 1 + ((i * 7 + k) % 23))[0];
          Object.assign(s, fresh);
          this.hhTrailCount[i] = 0;
          continue;
        }

        if (x0 < 0 && s.x >= 0) {
          // Linear interpolation onto x = 0 (crossing with pₓ > 0)
          const f = -x0 / (s.x - x0);
          const yc = y0 + (s.y - y0) * f;
          const pyc = py0 + (s.py - py0) * f;
          const idx = this.hhPointCursor;
          this.hhToScene(yc, pyc, 0, pos, idx * 3);
          heat[idx] = orbitHeat;
          this.hhPointCursor = (idx + 1) % MAX_HH_POINTS;
          if (this.hhPointCursor === 0) wrapped = true;
          this.hhPointCount = Math.min(MAX_HH_POINTS, this.hhPointCount + 1);
          deposited++;

          if (live && this.elapsed - this.hhLastNote > 0.11) {
            this.hhLastNote = this.elapsed;
            const [ylo, yhi] = hhSectionYRange(E);
            const pan = ((yc - ylo) / Math.max(1e-6, yhi - ylo)) * 2 - 1;
            this.audio.triggerNote(Math.min(0.95, Math.max(0.05, 0.5 + pyc * 0.9)), 0.42, pan * 0.7, false);
          }
        }

        if (k % 2 === 0) {
          const head = this.hhTrailHead[i];
          this.hhToScene(s.y, s.py, s.x, trail, head * 3);
          this.hhTrailHead[i] = (head + 1) % HH_TRAIL_LEN;
          this.hhTrailCount[i] = Math.min(HH_TRAIL_LEN, this.hhTrailCount[i] + 1);
        }
      }
    }

    if (deposited > 0) {
      posAttr.clearUpdateRanges();
      heatAttr.clearUpdateRanges();
      if (wrapped || deposited >= MAX_HH_POINTS || this.hhPointCursor < firstIdx) {
        firstIdx = 0;
        posAttr.addUpdateRange(0, MAX_HH_POINTS * 3);
        heatAttr.addUpdateRange(0, MAX_HH_POINTS);
      } else {
        posAttr.addUpdateRange(firstIdx * 3, (this.hhPointCursor - firstIdx) * 3);
        heatAttr.addUpdateRange(firstIdx, this.hhPointCursor - firstIdx);
      }
      posAttr.needsUpdate = true;
      heatAttr.needsUpdate = true;
      this.hhPointGeo.setDrawRange(0, this.hhPointCount);
    }
    this.hhTime += steps * h;
    return deposited;
  }

  // --- 19. POINCARÉ SECTION · HÉNON–HEILES ---
  private stepPoincareSection(dt: number): { status: string; formula: string } {
    const { paused, speed, hhEnergy, hhTrails, hhAutoOrbit, theme } = this.params;
    const N = this.hhOrbits.length;

    let deposited = 0;
    if (!paused) {
      deposited = this.integrateHenonHeiles(Math.min(0.05, dt) * 20 * speed, true);
      if (hhAutoOrbit && !this.isUserDragging) {
        // gentle pendulum sway keeps Σ readable while revealing the 3D flow
        const offset = this.camera.position.clone().sub(this.controls.target);
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.16 * speed * Math.cos(this.elapsed * 0.12));
        this.camera.position.copy(this.controls.target).add(offset);
      }
    }
    this.audio.modulate(Math.min(1, deposited / 8 + 0.15), Math.min(1, hhEnergy / HH_ESCAPE_ENERGY));

    // Fading trajectory ribbons
    this.hhTrailLine.visible = hhTrails;
    this.hhHeadPoints.visible = hhTrails;
    if (hhTrails) {
      const tPos = this.hhTrailGeo.attributes.position.array as Float32Array;
      const tCol = this.hhTrailGeo.attributes.color.array as Float32Array;
      const hPos = this.hhHeadGeo.attributes.position.array as Float32Array;
      const hHeat = this.hhHeadGeo.attributes.aHeat.array as Float32Array;
      let v = 0;
      for (let i = 0; i < N; i++) {
        const tr = this.hhTrails[i];
        const cnt = this.hhTrailCount[i];
        const head = this.hhTrailHead[i];
        const heatI = 0.1 + (0.86 * i) / Math.max(1, N - 1);
        const [cr, cg, cb] = themeRampRGB(heatI, theme);
        const start = (head - cnt + HH_TRAIL_LEN) % HH_TRAIL_LEN;
        for (let k = 0; k < cnt - 1; k++) {
          const a = (start + k) % HH_TRAIL_LEN;
          const b = (start + k + 1) % HH_TRAIL_LEN;
          const fa = Math.pow(k / cnt, 1.6) * 0.85;
          const fb = Math.pow((k + 1) / cnt, 1.6) * 0.85;
          tPos[v * 3] = tr[a * 3];
          tPos[v * 3 + 1] = tr[a * 3 + 1];
          tPos[v * 3 + 2] = tr[a * 3 + 2];
          tCol[v * 3] = cr * fa;
          tCol[v * 3 + 1] = cg * fa;
          tCol[v * 3 + 2] = cb * fa;
          v++;
          tPos[v * 3] = tr[b * 3];
          tPos[v * 3 + 1] = tr[b * 3 + 1];
          tPos[v * 3 + 2] = tr[b * 3 + 2];
          tCol[v * 3] = cr * fb;
          tCol[v * 3 + 1] = cg * fb;
          tCol[v * 3 + 2] = cb * fb;
          v++;
        }
        const last = (head - 1 + HH_TRAIL_LEN) % HH_TRAIL_LEN;
        hPos[i * 3] = tr[last * 3];
        hPos[i * 3 + 1] = tr[last * 3 + 1];
        hPos[i * 3 + 2] = tr[last * 3 + 2];
        hHeat[i] = heatI;
      }
      this.hhTrailGeo.setDrawRange(0, v);
      this.hhTrailGeo.attributes.position.needsUpdate = true;
      this.hhTrailGeo.attributes.color.needsUpdate = true;
      this.hhHeadGeo.setDrawRange(0, N);
      this.hhHeadGeo.attributes.position.needsUpdate = true;
      this.hhHeadGeo.attributes.aHeat.needsUpdate = true;
    }

    // Typeset axis & section labels
    const ctx = this.hudCtx;
    const lbl = { size: 14, color: 'rgba(214, 232, 255, 0.82)' };
    const py = this.project(0 - HH_Y_CENTER * HH_SCALE, 2.45, 0);
    const yy = this.project(2.75, 0, 0);
    const xx = this.project(-HH_Y_CENTER * HH_SCALE, 0, 2.6);
    if (yy) drawHudMath(ctx, 'y', yy.x + 6, yy.y + 4, lbl);
    if (py) drawHudMath(ctx, 'p_y', py.x + 6, py.y, lbl);
    if (xx) drawHudMath(ctx, 'x', xx.x + 6, xx.y + 4, lbl);
    const sig = this.project(0.7, -2.8, 0);
    if (sig) {
      drawHudMath(ctx, 'Σ = {x = 0, p_x > 0}', sig.x, sig.y, {
        size: 14,
        color: '#7DF9FF',
        glow: 'rgba(0, 242, 254, 0.45)',
      });
    }

    const ko = this.lang === 'ko';
    const ratio = hhEnergy / HH_ESCAPE_ENERGY;
    return {
      status: ko
        ? `헤논–하일레스 · E = ${hhEnergy.toFixed(4)} · 궤도 ${N}개 · 단면 점 ${this.hhPointCount.toLocaleString()}`
        : `Hénon–Heiles · E = ${hhEnergy.toFixed(4)} · ${N} orbits · ${this.hhPointCount.toLocaleString()} section pts`,
      formula: `E/E_esc = ${ratio.toFixed(3)}  |  t = ${this.hhTime.toFixed(0)}  |  P: Σ → Σ,  (y, p_y) ↦ first return`,
    };
  }

  // --- 17. CUSTOM PARAMETRIC FORMULA SANDBOX ---
  private stepCustom(dt: number): { status: string; formula: string } {
    const { paused, speed, customA, customB, customAutoOrbit } = this.params;
    if (!paused) {
      this.customCometT += dt * 0.85 * speed;
      if (customAutoOrbit && !this.isUserDragging) {
        const offset = this.camera.position.clone().sub(this.controls.target);
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.18 * speed);
        this.camera.position.copy(this.controls.target).add(offset);
      }
    }

    const pos = this.customLineGeo.attributes.position.array as Float32Array;
    const col = this.customLineGeo.attributes.color.array as Float32Array;
    const gPos = this.customGlowGeo.attributes.position.array as Float32Array;
    const gHeat = this.customGlowGeo.attributes.aHeat.array as Float32Array;
    const tmpCol = new THREE.Color();
    const uTime = this.elapsed * 0.6;

    for (let i = 0; i < CUSTOM_SEGMENTS; i++) {
      const frac = i / (CUSTOM_SEGMENTS - 1);
      const t = frac * Math.PI * 2;
      const x = Math.max(-8, Math.min(8, this.customFnX(t, customA, customB, uTime) || 0));
      const y = Math.max(-8, Math.min(8, this.customFnY(t, customA, customB, uTime) || 0));
      const z = Math.max(-8, Math.min(8, this.customFnZ(t, customA, customB, uTime) || 0));
      const i3 = i * 3;
      pos[i3] = x;
      pos[i3 + 1] = y;
      pos[i3 + 2] = z;
      gPos[i3] = x;
      gPos[i3 + 1] = y;
      gPos[i3 + 2] = z;

      tmpCol.setHSL((0.52 + frac * 0.44) % 1, 0.95, 0.62);
      col[i3] = tmpCol.r;
      col[i3 + 1] = tmpCol.g;
      col[i3 + 2] = tmpCol.b;
      gHeat[i] = 0.25 + 0.7 * frac;
    }
    this.customLineGeo.attributes.position.needsUpdate = true;
    this.customLineGeo.attributes.color.needsUpdate = true;
    this.customGlowGeo.attributes.position.needsUpdate = true;
    this.customGlowGeo.attributes.aHeat.needsUpdate = true;

    const cArr = this.customCometGeo.attributes.position.array as Float32Array;
    for (let k = 0; k < 3; k++) {
      const ct = this.customCometT + (k * Math.PI * 2) / 3;
      cArr[k * 3] = Math.max(-8, Math.min(8, this.customFnX(ct, customA, customB, uTime) || 0));
      cArr[k * 3 + 1] = Math.max(-8, Math.min(8, this.customFnY(ct, customA, customB, uTime) || 0));
      cArr[k * 3 + 2] = Math.max(-8, Math.min(8, this.customFnZ(ct, customA, customB, uTime) || 0));
    }
    this.customCometGeo.attributes.position.needsUpdate = true;

    this.audio.modulate(0.32 + this.micPulse * 0.4, 0.42);
    const ko = this.lang === 'ko';
    return {
      status: this.customError
        ? `Syntax: ${this.customError}`
        : ko
          ? `커스텀 3D 수식 · a=${customA.toFixed(2)}, b=${customB.toFixed(2)}`
          : `Custom 3D Curve · a=${customA.toFixed(2)}, b=${customB.toFixed(2)}`,
      formula: `x=${this.params.customX}  |  y=${this.params.customY}  |  z=${this.params.customZ}`,
    };
  }

  // --- 18. 3D MANDELBULB FRACTAL (GLSL SDF RAYMARCHING) ---
  private stepMandelbulb(dt: number): { status: string; formula: string } {
    const { paused, speed, mandelbulbPower, mandelbulbZoom, mandelbulbAutoMorph, mandelbulbAutoOrbit } =
      this.params;
    if (!paused && mandelbulbAutoOrbit && !this.bulbDragActive) {
      this.bulbYaw += dt * 0.22 * speed;
    }

    const activePower = mandelbulbAutoMorph
      ? 6.0 + 3.2 * Math.sin(this.elapsed * 0.42)
      : mandelbulbPower;
    const totalZoom = Math.max(0.45, Math.min(3.5, mandelbulbZoom * this.bulbWheelMult));

    // gl_FragCoord counts device pixels, so the resolution must too
    this.renderer.getDrawingBufferSize(this.mandelbulbMat.uniforms.uResolution.value);
    this.mandelbulbMat.uniforms.uTime.value = this.elapsed;
    this.mandelbulbMat.uniforms.uYaw.value = this.bulbYaw;
    this.mandelbulbMat.uniforms.uPitch.value = this.bulbPitch;
    this.mandelbulbMat.uniforms.uPower.value = activePower;
    this.mandelbulbMat.uniforms.uZoom.value = totalZoom;
    this.mandelbulbMat.uniforms.uPulse.value = this.micPulse;

    this.audio.modulate(0.28 + ((activePower - 2) / 10) * 0.55 + this.micPulse * 0.3, 0.42 + (totalZoom - 0.5) * 0.2);
    const ko = this.lang === 'ko';
    return {
      status: ko
        ? `3D 만델벌브 SDF 레이마칭 · n = ${activePower.toFixed(2)} · Zoom ${totalZoom.toFixed(2)}×`
        : `3D Mandelbulb SDF Raymarch · n = ${activePower.toFixed(2)} · Zoom ${totalZoom.toFixed(2)}×`,
      formula: `z_{k+1} = z_k^(${activePower.toFixed(2)}) + c  |  Spherical 3D Triplex Algebra`,
    };
  }

  // --- 20. 4D REGULAR POLYTOPES (TESSERACT / 16-CELL / 24-CELL) ---
  private stepTesseract(dt: number): { status: string; formula: string } {
    const { paused, speed, polytopeType, polytopeSpeedXW, polytopeSpeedYZ, polytopeAutoOrbit } = this.params;
    if (!paused) {
      this.polyAngleXW += dt * 0.65 * polytopeSpeedXW * speed;
      this.polyAngleYZ += dt * 0.52 * polytopeSpeedYZ * speed;
      this.polyAngleZW += dt * 0.22 * speed;
      if (polytopeAutoOrbit && !this.isUserDragging) {
        const offset = this.camera.position.clone().sub(this.controls.target);
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.14 * speed);
        this.camera.position.copy(this.controls.target).add(offset);
      }
    }

    const poly = getPolytopeData(polytopeType);
    const projected: Array<[number, number, number, number]> = poly.vertices.map((v) =>
      rotateAndProject4D(v, this.polyAngleXW, this.polyAngleYZ, this.polyAngleZW, 3.1, 2.75)
    );

    const ePos = this.polyEdgeGeo.attributes.position.array as Float32Array;
    const eCol = this.polyEdgeGeo.attributes.color.array as Float32Array;
    const gPos = this.polyGlowGeo.attributes.position.array as Float32Array;
    const gHeat = this.polyGlowGeo.attributes.aHeat.array as Float32Array;
    const vPos = this.polyVertGeo.attributes.position.array as Float32Array;
    const vHeat = this.polyVertGeo.attributes.aHeat.array as Float32Array;

    const SAMPLES_PER_EDGE = 18;
    const tmpCol = new THREE.Color();

    for (let i = 0; i < poly.vertices.length; i++) {
      const [x, y, z, wn] = projected[i];
      vPos[i * 3] = x;
      vPos[i * 3 + 1] = y;
      vPos[i * 3 + 2] = z;
      vHeat[i] = 0.25 + 0.72 * wn;
    }
    this.polyVertGeo.setDrawRange(0, poly.vertices.length);
    this.polyVertGeo.attributes.position.needsUpdate = true;
    this.polyVertGeo.attributes.aHeat.needsUpdate = true;

    for (let e = 0; e < poly.edges.length; e++) {
      const [ia, ib] = poly.edges[e];
      const a = projected[ia];
      const b = projected[ib];
      const base = e * 6;
      ePos[base] = a[0];
      ePos[base + 1] = a[1];
      ePos[base + 2] = a[2];
      ePos[base + 3] = b[0];
      ePos[base + 4] = b[1];
      ePos[base + 5] = b[2];

      tmpCol.setHSL((0.52 + a[3] * 0.36) % 1, 0.95, 0.62);
      eCol[base] = tmpCol.r;
      eCol[base + 1] = tmpCol.g;
      eCol[base + 2] = tmpCol.b;
      tmpCol.setHSL((0.52 + b[3] * 0.36) % 1, 0.95, 0.62);
      eCol[base + 3] = tmpCol.r;
      eCol[base + 4] = tmpCol.g;
      eCol[base + 5] = tmpCol.b;

      for (let s = 0; s < SAMPLES_PER_EDGE; s++) {
        const u = s / (SAMPLES_PER_EDGE - 1);
        const idx = e * SAMPLES_PER_EDGE + s;
        gPos[idx * 3] = a[0] + (b[0] - a[0]) * u;
        gPos[idx * 3 + 1] = a[1] + (b[1] - a[1]) * u;
        gPos[idx * 3 + 2] = a[2] + (b[2] - a[2]) * u;
        gHeat[idx] = a[3] + (b[3] - a[3]) * u;
      }
    }
    this.polyEdgeGeo.setDrawRange(0, poly.edges.length * 2);
    this.polyEdgeGeo.attributes.position.needsUpdate = true;
    this.polyEdgeGeo.attributes.color.needsUpdate = true;
    this.polyGlowGeo.setDrawRange(0, poly.edges.length * SAMPLES_PER_EDGE);
    this.polyGlowGeo.attributes.position.needsUpdate = true;
    this.polyGlowGeo.attributes.aHeat.needsUpdate = true;

    this.audio.modulate(0.3 + Math.abs(Math.sin(this.polyAngleXW)) * 0.5 + this.micPulse * 0.3, 0.45);
    const ko = this.lang === 'ko';
    const label = polytopeType === 'tesseract' ? '8-Cell' : polytopeType === '16cell' ? '16-Cell' : '24-Cell';
    return {
      status: ko
        ? `4D 정다포체 (${label}) · 꼭짓점 ${poly.vertices.length} · 모서리 ${poly.edges.length}`
        : `4D Polytope (${label}) · ${poly.vertices.length} Vertices · ${poly.edges.length} Edges`,
      formula: `θ_XW = ${((this.polyAngleXW * 180) / Math.PI % 360).toFixed(0)}°  |  θ_YZ = ${((this.polyAngleYZ * 180) / Math.PI % 360).toFixed(0)}°  |  SO(4) Clifford Rotation`,
    };
  }

  // --- 21. COMPLEX ANALYSIS DOMAIN COLORING & CONFORMAL MAPPING ---
  private stepDomain(dt: number): { status: string; formula: string } {
    const { paused, speed, domainPreset, domainPoleX, domainPoleY, domainAutoOrbit } = this.params;
    const presetMap = { zerosPoles: 0, essential: 1, sineLattice: 2, vortex: 3 } as const;
    const pIdx = presetMap[domainPreset] ?? 0;

    let px = domainPoleX;
    let py = domainPoleY;
    if (!paused && domainAutoOrbit && !this.domainDragActive) {
      const a = this.elapsed * 0.35 * speed;
      px = domainPoleX * Math.cos(a * 0.35) - domainPoleY * Math.sin(a * 0.35);
      py = domainPoleX * Math.sin(a * 0.35) + domainPoleY * Math.cos(a * 0.35);
    }

    this.renderer.getDrawingBufferSize(this.domainMat.uniforms.uResolution.value);
    if (!paused) this.domainMat.uniforms.uTime.value += dt * speed;
    this.domainMat.uniforms.uPreset.value = pIdx;
    this.domainMat.uniforms.uPole.value.set(px, py);
    this.domainMat.uniforms.uPulse.value = this.micPulse;

    this.audio.modulate(0.3 + Math.min(0.65, Math.hypot(px, py) * 0.45) + this.micPulse * 0.3, 0.5);
    const ko = this.lang === 'ko';
    const eqLabels = [
      'f(z) = (z − z₁)(z − z₂) / ((z − p₁)(z − p₀))',
      'f(z) = exp(1.35 / (z − 0.35 p₀))',
      'f(z) = sin(1.15 z² + 0.6 p₀) / (z² − 1)',
      'f(z) = (z⁵ − e^{iωt}) / (z³ − p₀)',
    ];
    return {
      status: ko
        ? `복소 도메인 컬러링 · 극점 p₀ = ${px.toFixed(2)} ${py >= 0 ? '+' : '−'} ${Math.abs(py).toFixed(2)}i`
        : `Complex Domain Coloring · Pole p₀ = ${px.toFixed(2)} ${py >= 0 ? '+' : '−'} ${Math.abs(py).toFixed(2)}i`,
      formula: eqLabels[pIdx],
    };
  }

  // --- 23. LIMIT SET OF A KLEINIAN GROUP (INDRA'S PEARLS) ---
  private stepLimitSet(dt: number): { status: string; formula: string } {
    const { paused, speed, limitZoom, limitAutoMorph, limitAutoOrbit, theme } = this.params;
    if (!paused) {
      if (limitAutoOrbit && !this.lsDragActive) this.lsYaw += dt * 0.12 * speed;
      if (limitAutoMorph) this.lsBreath += (dt * speed) / LIMIT_BREATH_SECONDS;
    }
    const [re, im] = limitAutoMorph
      ? limitSetBreath(this.lsBreath)
      : clampMaskitTrace(this.params.limitTraceRe, this.params.limitTraceIm);

    const v = this.lsView;
    v.yaw = this.lsYaw;
    v.pitch = this.lsPitch;
    v.zoom = Math.max(0.6, Math.min(12, limitZoom * this.lsWheelMult));
    v.re = re;
    v.im = im;
    v.theme = THEME_INDEX[theme] ?? 0;
    this.renderer.getDrawingBufferSize(this.bufferSize);
    this.limitSet.pulse = this.micPulse;
    this.limitSet.update(this.renderer, this.bufferSize, v, this.frameMs);

    // A random walk through the group itself is the melody: height sets pitch, position sets pan
    this.audio.modulate(0.22 + (2 - re) * 0.5 + im * 1.2 + this.micPulse * 0.3, 0.72);
    if (!paused) {
      this.lsNoteClock += dt * speed;
      if (this.lsNoteClock > 0.62) {
        this.lsNoteClock = 0;
        const w = this.lsWalk.step(re, im);
        const pitch = 0.16 + 0.7 * Math.max(0, Math.min(1, w.y / re));
        this.audio.triggerNote(pitch, 0.42, Math.max(-0.8, Math.min(0.8, w.x * 0.4)));
      }
    }

    const ko = this.lang === 'ko';
    const n = this.limitSet.exposures;
    const total = LimitSetRenderer.EXPOSURES;
    const trace = `${re.toFixed(3)}${im >= 0.0005 ? ` + ${im.toFixed(3)}i` : ''}`;
    let status = ko ? `극한집합 · t = ${trace}` : `Limit Set · t = ${trace}`;
    if (n >= total) status = ko ? '현상 완료 · 빛 96겹' : `Developed · ${total} exposures`;
    else if (n > 1) status = ko ? `현상 중 ${n}/${total}` : `Developing ${n}/${total}`;
    return { status, formula: `t_a = ${trace}  |  tr[a,b] = −2  |  g = …${this.lsWalk.word || 'a'}` };
  }

  private drawFourierFreehandStroke(): void {
    if (this.mode !== 'fourier' || this.fourierRawStroke.length < 2) return;
    const ctx = this.hudCtx;
    ctx.save();
    ctx.strokeStyle = '#00F2FE';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = '#00F2FE';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(this.fourierRawStroke[0][0], this.fourierRawStroke[0][1]);
    for (let i = 1; i < this.fourierRawStroke.length; i++) {
      ctx.lineTo(this.fourierRawStroke[i][0], this.fourierRawStroke[i][1]);
    }
    ctx.stroke();
    ctx.restore();
  }

  private updateRipples(dt: number): void {
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.r += dt * rp.speed;
      rp.alpha = Math.max(0, 1 - rp.r / rp.maxR);
      if (rp.alpha <= 0.01) this.ripples.splice(i, 1);
    }

    for (let i = 0; i < MAX_RIPPLE_RINGS; i++) {
      const slot = this.rippleMeshes[i];
      if (i < this.ripples.length) {
        const rp = this.ripples[i];
        slot.line.visible = true;
        slot.points.visible = true;

        slot.line.position.set(rp.x, rp.y, rp.z);
        slot.points.position.set(rp.x, rp.y, rp.z);
        slot.line.scale.setScalar(rp.r);
        slot.points.scale.setScalar(rp.r);

        const rx = rp.plane === 'xz' ? Math.PI / 2 : 0;
        slot.line.rotation.x = rx;
        slot.points.rotation.x = rx;

        const lMat = slot.line.material as THREE.LineBasicMaterial;
        lMat.color.setRGB(rp.color[0], rp.color[1], rp.color[2]);
        lMat.opacity = rp.alpha * 0.95;

        const pMat = slot.points.material as THREE.ShaderMaterial;
        pMat.uniforms.uAlpha.value = rp.alpha * 0.38;
        const hAttr = slot.points.geometry.attributes.aHeat as THREE.BufferAttribute;
        (hAttr.array as Float32Array).fill(rp.heat);
        hAttr.needsUpdate = true;

        if (rp.label) {
          const pos = this.project(rp.x, rp.y + rp.r * 0.55 + 0.25, rp.z);
          if (pos) {
            drawHudMath(this.hudCtx, rp.label, pos.x, pos.y, {
              size: 14,
              color: '#7DF9FF',
              align: 'center',
              alpha: Math.min(1, rp.alpha * 1.45),
              glow: 'rgba(0, 242, 254, 0.5)',
            });
          }
        }
      } else {
        slot.line.visible = false;
        slot.points.visible = false;
      }
    }
  }

  // =========================================================================
  // POINTER INTERACTION (DRAW-TO-FOURIER, FRACTAL, TURING, BLACK HOLE, BULB, POINCARÉ, DOMAIN)
  // =========================================================================
  private updateTuringUv(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const u = (e.clientX - rect.left) / Math.max(1, rect.width);
    const v = 1.0 - (e.clientY - rect.top) / Math.max(1, rect.height);
    this.turingBrushUv.set(Math.max(0, Math.min(1, u)), Math.max(0, Math.min(1, v)));
  }

  private updateDomainPoleFromPointer(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const minDim = Math.max(1, Math.min(rect.width, rect.height));
    const re = ((e.clientX - rect.left - rect.width * 0.5) / minDim) * 3.4;
    const im = -((e.clientY - rect.top - rect.height * 0.5) / minDim) * 3.4;
    const clampedRe = Math.max(-2.2, Math.min(2.2, re));
    const clampedIm = Math.max(-2.2, Math.min(2.2, im));
    this.params.domainPoleX = clampedRe;
    this.params.domainPoleY = clampedIm;
    this.onDomainPoleDrag?.(clampedRe, clampedIm);
  }

  private handlePointerDown(e: PointerEvent): void {
    if (this.mode === 'fourier' && this.params.fourierDrawMode) {
      this.fourierDrawing = true;
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.fourierRawStroke = [[e.clientX - rect.left, e.clientY - rect.top]];
      return;
    }
    if (this.mode === 'fractal') {
      this.fractalDragActive = true;
      this.fractalLastPtrX = e.clientX;
      this.fractalLastPtrY = e.clientY;
    } else if (this.mode === 'turing') {
      this.turingBrushActive = true;
      this.updateTuringUv(e);
    } else if (this.mode === 'blackhole') {
      this.bhDragActive = true;
      this.bhLastPtrX = e.clientX;
      this.bhLastPtrY = e.clientY;
    } else if (this.mode === 'mandelbulb') {
      this.bulbDragActive = true;
      this.bulbLastPtrX = e.clientX;
      this.bulbLastPtrY = e.clientY;
    } else if (this.mode === 'limitset') {
      this.lsDragActive = true;
      this.lsLastPtrX = e.clientX;
      this.lsLastPtrY = e.clientY;
    } else if (this.mode === 'poincare') {
      this.pcDragActive = true;
      this.pcLastPtrX = e.clientX;
      this.pcLastPtrY = e.clientY;
    } else if (this.mode === 'domain') {
      this.domainDragActive = true;
      this.updateDomainPoleFromPointer(e);
    }
  }

  private handlePointerMove(e: PointerEvent): void {
    if (this.mode === 'fourier' && this.fourierDrawing) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const last = this.fourierRawStroke[this.fourierRawStroke.length - 1];
      if (!last || Math.hypot(x - last[0], y - last[1]) > 4) {
        this.fourierRawStroke.push([x, y]);
      }
      return;
    }
    if (this.mode === 'fractal' && this.fractalDragActive) {
      const dx = e.clientX - this.fractalLastPtrX;
      const dy = e.clientY - this.fractalLastPtrY;
      this.fractalLastPtrX = e.clientX;
      this.fractalLastPtrY = e.clientY;
      const totalZoom = Math.max(0.35, this.params.fractalZoom * this.fractalWheelMult);
      const scale = (3.1 / totalZoom) / Math.max(1, this.height);
      this.fractalPanX -= dx * scale;
      this.fractalPanY += dy * scale;
    } else if (this.mode === 'turing' && this.turingBrushActive) {
      this.updateTuringUv(e);
    } else if (this.mode === 'blackhole' && this.bhDragActive) {
      const dx = e.clientX - this.bhLastPtrX;
      const dy = e.clientY - this.bhLastPtrY;
      this.bhLastPtrX = e.clientX;
      this.bhLastPtrY = e.clientY;
      this.bhYaw -= dx * 0.006;
      this.bhPitch = Math.max(-1.1, Math.min(1.1, this.bhPitch + dy * 0.006));
    } else if (this.mode === 'mandelbulb' && this.bulbDragActive) {
      const dx = e.clientX - this.bulbLastPtrX;
      const dy = e.clientY - this.bulbLastPtrY;
      this.bulbLastPtrX = e.clientX;
      this.bulbLastPtrY = e.clientY;
      this.bulbYaw -= dx * 0.0065;
      this.bulbPitch = Math.max(-1.35, Math.min(1.35, this.bulbPitch + dy * 0.0065));
    } else if (this.mode === 'limitset' && this.lsDragActive) {
      const k = 0.0058 / Math.max(1, Math.sqrt(this.lsView.zoom));
      this.lsYaw -= (e.clientX - this.lsLastPtrX) * k;
      this.lsPitch = Math.max(-1.35, Math.min(1.35, this.lsPitch + (e.clientY - this.lsLastPtrY) * k));
      this.lsLastPtrX = e.clientX;
      this.lsLastPtrY = e.clientY;
    } else if (this.mode === 'poincare' && this.pcDragActive) {
      // Drag = hyperbolic translation: a' = a − δ(1 − |a|²)  (first-order Möbius composition)
      const dx = e.clientX - this.pcLastPtrX;
      const dy = e.clientY - this.pcLastPtrY;
      this.pcLastPtrX = e.clientX;
      this.pcLastPtrY = e.clientY;
      const k = 2 / Math.max(1, this.height) / 0.93;
      const a = this.poincareMat.uniforms.uA.value as THREE.Vector2;
      const conf = Math.max(0.05, 1 - a.lengthSq());
      this.pcUserA.x -= dx * k * conf;
      this.pcUserA.y += dy * k * conf;
      const m = this.pcUserA.length();
      if (m > 0.62) this.pcUserA.multiplyScalar(0.62 / m);
    } else if (this.mode === 'domain' && this.domainDragActive) {
      this.updateDomainPoleFromPointer(e);
    }
  }

  private handlePointerUp(): void {
    if (this.fourierDrawing) {
      this.fourierDrawing = false;
      if (this.fourierRawStroke.length >= 6) {
        // Flip Y for mathematical Cartesian plane before DFT
        const cartesian: Array<[number, number]> = this.fourierRawStroke.map(([x, y]) => [x, -y]);
        const terms = computeCustomFourierCoeffs(cartesian, 128);
        if (terms.length > 0) {
          setCustomDrawnFourierCoeffs(terms);
          this.params.fourierPreset = 'drawn';
          this.params.fourierDrawMode = false;
          this.fourierTrail = [];
          this.fourierTime = 0;
          this.controls.enabled = true;
          this.audio.triggerNote(0.68, 0.85, 0, true);
          this.onDrawnCurveReady?.();
        }
      }
      this.fourierRawStroke = [];
    }
    this.fractalDragActive = false;
    this.turingBrushActive = false;
    this.bhDragActive = false;
    this.bulbDragActive = false;
    this.lsDragActive = false;
    this.pcDragActive = false;
    this.domainDragActive = false;
  }

  private handleWheel(e: WheelEvent): void {
    if (this.mode === 'fractal') {
      e.preventDefault();
      const factor = Math.exp(-e.deltaY * 0.0014);
      this.fractalWheelMult = Math.max(0.25, Math.min(4000, this.fractalWheelMult * factor));
    } else if (this.mode === 'mandelbulb') {
      e.preventDefault();
      const factor = Math.exp(-e.deltaY * 0.0011);
      this.bulbWheelMult = Math.max(0.45, Math.min(2.8, this.bulbWheelMult * factor));
    } else if (this.mode === 'limitset') {
      e.preventDefault();
      const factor = Math.exp(-e.deltaY * 0.0011);
      this.lsWheelMult = Math.max(0.5, Math.min(12, this.lsWheelMult * factor));
    }
  }

  // =========================================================================
  // RENDER PASS (SPLIT-SCREEN A|B SCISSOR, LONG-EXPOSURE SILK TRAILS, HDR BLOOM)
  // =========================================================================
  private getActiveSceneAndCam(): { activeScene: THREE.Scene; activeCam: THREE.Camera } {
    if (this.mode === 'fractal') return { activeScene: this.fractalScene, activeCam: this.orthoCamera };
    if (this.mode === 'blackhole') return { activeScene: this.blackHoleScene, activeCam: this.orthoCamera };
    if (this.mode === 'turing') return { activeScene: this.turingDisplayScene, activeCam: this.orthoCamera };
    if (this.mode === 'mandelbulb') return { activeScene: this.mandelbulbScene, activeCam: this.orthoCamera };
    if (this.mode === 'poincare') return { activeScene: this.poincareScene, activeCam: this.orthoCamera };
    if (this.mode === 'domain') return { activeScene: this.domainScene, activeCam: this.orthoCamera };
    if (this.mode === 'limitset') return { activeScene: this.limitSet.scene, activeCam: this.orthoCamera };
    return { activeScene: this.scene, activeCam: this.camera };
  }

  private renderSplitComparison(activeScene: THREE.Scene, activeCam: THREE.Camera): void {
    const splitX = Math.max(1, Math.min(this.width - 1, Math.round(this.width * this.params.splitRatio)));
    const prevThemeIdx = THEME_INDEX[this.params.theme] ?? 0;
    const altThemeIdx = prevThemeIdx === 1 ? 0 : 1; // Solar Gold vs Cyber Neon contrast!

    this.renderer.setScissorTest(true);

    // --- SIDE A (LEFT HALF) ---
    this.renderer.setScissor(0, 0, splitX, this.height);
    if (this.mode === 'fractal') {
      const prevM = this.fractalMat.uniforms.uIsMandelbrot.value;
      const prevCenter = this.fractalMat.uniforms.uCenter.value.clone();
      this.fractalMat.uniforms.uIsMandelbrot.value = 1;
      this.fractalMat.uniforms.uCenter.value.set(-0.55, 0);
      this.renderer.render(activeScene, activeCam);
      this.fractalMat.uniforms.uIsMandelbrot.value = prevM;
      this.fractalMat.uniforms.uCenter.value.copy(prevCenter);
    } else {
      this.renderer.render(activeScene, activeCam);
    }

    // --- SIDE B (RIGHT HALF) ---
    this.renderer.setScissor(splitX, 0, this.width - splitX, this.height);
    if (this.mode === 'threebody') {
      this.threeBodyGroup.visible = false;
      this.tbChaosGroup.visible = true;
      this.renderer.render(activeScene, activeCam);
      this.tbChaosGroup.visible = false;
      this.threeBodyGroup.visible = true;
    } else if (this.mode === 'phyllotaxis') {
      // Compare Golden Angle (Left) vs 0.2° off-angle 137.30° (Right)!
      const posAttr = this.phylloGeo.attributes.position as THREE.BufferAttribute;
      const saved = (posAttr.array as Float32Array).slice();
      const count = this.params.phylloCount;
      const dome = this.params.phylloDome;
      const rad = (137.3 * Math.PI) / 180;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < count; i++) {
        const frac = (i + 0.5) / count;
        const r = Math.sqrt(frac) * 3.85;
        const theta = i * rad;
        arr[i * 3] = r * Math.cos(theta);
        arr[i * 3 + 1] = dome * 1.45 * Math.cos((Math.PI * 0.5) * Math.sqrt(frac));
        arr[i * 3 + 2] = r * Math.sin(theta);
      }
      posAttr.needsUpdate = true;
      this.renderer.render(activeScene, activeCam);
      arr.set(saved);
      posAttr.needsUpdate = true;
    } else if (this.mode === 'fractal') {
      const prevM = this.fractalMat.uniforms.uIsMandelbrot.value;
      this.fractalMat.uniforms.uIsMandelbrot.value = 0;
      this.renderer.render(activeScene, activeCam);
      this.fractalMat.uniforms.uIsMandelbrot.value = prevM;
    } else if (this.mode === 'blackhole') {
      this.blackHoleMat.uniforms.uTheme.value = altThemeIdx;
      this.renderer.render(activeScene, activeCam);
      this.blackHoleMat.uniforms.uTheme.value = prevThemeIdx;
    } else if (this.mode === 'mandelbulb') {
      const prevPow = this.mandelbulbMat.uniforms.uPower.value;
      this.mandelbulbMat.uniforms.uPower.value = 5.0;
      this.mandelbulbMat.uniforms.uTheme.value = altThemeIdx;
      this.renderer.render(activeScene, activeCam);
      this.mandelbulbMat.uniforms.uPower.value = prevPow;
      this.mandelbulbMat.uniforms.uTheme.value = prevThemeIdx;
    } else if (this.mode === 'poincare') {
      const prevP = this.poincareMat.uniforms.uP.value as number;
      const prevD = this.poincareMat.uniforms.uD.value as number;
      const prevR = this.poincareMat.uniforms.uR.value as number;
      const altP = prevP === 5 && this.params.poincareQ === 4 ? 7 : 5;
      const altQ = altP === 7 ? 3 : 4;
      const altG = pqGeometry(altP, altQ);
      this.poincareMat.uniforms.uP.value = altP;
      this.poincareMat.uniforms.uD.value = altG.d;
      this.poincareMat.uniforms.uR.value = altG.r;
      this.poincareMat.uniforms.uTheme.value = altThemeIdx;
      this.renderer.render(activeScene, activeCam);
      this.poincareMat.uniforms.uP.value = prevP;
      this.poincareMat.uniforms.uD.value = prevD;
      this.poincareMat.uniforms.uR.value = prevR;
      this.poincareMat.uniforms.uTheme.value = prevThemeIdx;
    } else if (this.mode === 'domain') {
      const prevP = this.domainMat.uniforms.uPreset.value;
      this.domainMat.uniforms.uPreset.value = prevP === 1 ? 3 : 1;
      this.renderer.render(activeScene, activeCam);
      this.domainMat.uniforms.uPreset.value = prevP;
    } else if (this.mode === 'limitset') {
      // Elliptic crown on the left, loxodromic spirals on the right (or the reverse)
      const spiral = this.lsView.im > 0.02;
      this.limitSet.renderSide(this.renderer, {
        ...this.lsView,
        re: spiral ? Math.sqrt(3) : 1.93,
        im: spiral ? 0 : 0.08,
        theme: altThemeIdx,
      });
      this.limitSet.showSide(true);
      this.renderer.render(activeScene, activeCam);
      this.limitSet.showSide(false);
    } else {
      // Complementary theme side-by-side for any other 3D/FBO world!
      for (const mat of ACTIVE_PARTICLE_MATS) {
        if (mat.uniforms.uTheme) mat.uniforms.uTheme.value = altThemeIdx;
      }
      if (this.turingRenderMat) this.turingRenderMat.uniforms.uTheme.value = altThemeIdx;
      this.renderer.render(activeScene, activeCam);
      for (const mat of ACTIVE_PARTICLE_MATS) {
        if (mat.uniforms.uTheme) mat.uniforms.uTheme.value = prevThemeIdx;
      }
      if (this.turingRenderMat) this.turingRenderMat.uniforms.uTheme.value = prevThemeIdx;
    }

    this.renderer.setScissorTest(false);
  }

  private renderActiveFrame(): void {
    const { activeScene, activeCam } = this.getActiveSceneAndCam();

    if (this.params.splitCompare) {
      this.renderSplitComparison(activeScene, activeCam);
      return;
    }

    const effectiveBloom = this.params.bloomStrength + this.micPulse * 0.42;
    const useLongExposure = this.params.longExposure > 0.02;

    this.renderPass.scene = activeScene;
    this.renderPass.camera = activeCam;
    this.afterimagePass.enabled = useLongExposure;
    if (useLongExposure) {
      this.afterimagePass.uniforms['damp'].value = this.clearAfterimageNextFrame ? 0.0 : this.params.longExposure;
      this.clearAfterimageNextFrame = false;
    }
    this.bloomPass.enabled = effectiveBloom > 0.02;
    // The pearls are a lit photograph, not neon lines: only true highlights should bloom
    const lit = this.mode === 'limitset';
    this.bloomPass.threshold = lit ? 0.8 : 0.25;
    this.bloomPass.strength = Math.min(1.8, effectiveBloom) * (lit ? 0.6 : 1);
    this.gradePass.uniforms['uSeed'].value = (this.elapsed * 137.3) % 97;
    this.composer.render();
  }

  // =========================================================================
  // MAIN 60FPS ANIMATION LOOP & CLEANUP
  // =========================================================================
  private loop(now: number): void {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    this.frameMs = now - this.lastFrame;
    const rawDt = Math.min(0.05, this.frameMs / 1000);
    this.lastFrame = now;
    // Shift Bullet-Time smoothly dilates time to 0.18x!
    const dt = rawDt * (this.params.bulletTime ? 0.18 : 1.0);
    this.elapsed += dt;

    this.fpsCount++;
    if (now - this.fpsLast >= 450) {
      this.currentFps = Math.round((this.fpsCount * 1000) / (now - this.fpsLast));
      this.fpsCount = 0;
      this.fpsLast = now;
    }

    // Read real-time Mic VJ energy and broadcast pulse to all GPU shaders
    const mic = this.audio.getMicEnergy();
    this.micPulse = this.micPulse * 0.8 + mic.overall * 0.2;
    for (const mat of ACTIVE_PARTICLE_MATS) {
      if (mat.uniforms.uPulse) mat.uniforms.uPulse.value = this.micPulse;
    }

    this.hudCtx.clearRect(0, 0, this.width, this.height);

    let readout: { status: string; formula: string };
    if (this.mode === 'fractal') {
      readout = this.stepFractal(dt);
    } else if (this.mode === 'blackhole') {
      readout = this.stepBlackHole(dt);
    } else if (this.mode === 'poincare') {
      readout = this.stepPoincare(dt);
    } else if (this.mode === 'turing') {
      readout = this.stepTuring();
    } else if (this.mode === 'mandelbulb') {
      readout = this.stepMandelbulb(dt);
    } else if (this.mode === 'domain') {
      readout = this.stepDomain(dt);
    } else if (this.mode === 'limitset') {
      readout = this.stepLimitSet(dt);
    } else {
      this.controls.update();
      if (this.mode === 'zeta') readout = this.stepZeta(dt);
      else if (this.mode === 'euler') readout = this.stepEuler(dt);
      else if (this.mode === 'lorenz') readout = this.stepLorenz(dt);
      else if (this.mode === 'fourier') readout = this.stepFourier(dt);
      else if (this.mode === 'phyllotaxis') readout = this.stepPhyllotaxis(dt);
      else if (this.mode === 'hopf') readout = this.stepHopf(dt);
      else if (this.mode === 'chladni') readout = this.stepChladni(dt);
      else if (this.mode === 'klein') readout = this.stepKlein(dt);
      else if (this.mode === 'lissajous') readout = this.stepLissajous(dt);
      else if (this.mode === 'superformula') readout = this.stepSuperformula(dt);
      else if (this.mode === 'pendulum') readout = this.stepPendulum(dt);
      else if (this.mode === 'orbital') readout = this.stepOrbital(dt);
      else if (this.mode === 'threebody') readout = this.stepThreeBody(dt);
      else if (this.mode === 'tesseract') readout = this.stepTesseract(dt);
      else if (this.mode === 'poincaresection') readout = this.stepPoincareSection(dt);
      else readout = this.stepCustom(dt);

      this.drawFourierFreehandStroke();
      this.updateRipples(dt);
    }

    if (this.params.bulletTime) {
      this.audio.modulate(0.08, 0.85);
    }

    this.renderActiveFrame();

    if (this.waveCanvas) {
      this.audio.drawWaveform(this.waveCanvas);
    }

    if (now - this.lastTelemetryEmit >= 65) {
      this.lastTelemetryEmit = now;
      this.onTelemetry({
        fps: this.currentFps,
        statusText: readout.status,
        liveFormula: readout.formula,
        zetaT: this.zetaT,
        detectedZeros: this.zetaDetectedZeros.slice(-6),
        lpfHz: Math.round(this.audio.currentCutoff),
        reverbPct: Math.round(this.audio.currentReverbWet * 100),
      });
    }
  }

  private handleResize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = this.container.clientWidth || window.innerWidth;
    this.height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = this.width / Math.max(1, this.height);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.width, this.height, false);
    this.composer.setSize(this.width, this.height);
    this.bloomPass.setSize(this.width, this.height);
    this.hudCanvas.width = Math.floor(this.width * dpr);
    this.hudCanvas.height = Math.floor(this.height * dpr);
    this.hudCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private handleDoubleClick(): void {
    this.resetCamera();
  }

  public dispose(): void {
    this.disposed = true;
    this.stopRecording();
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    const dom = this.renderer.domElement;
    dom.removeEventListener('dblclick', this.handleDoubleClick);
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('pointercancel', this.handlePointerUp);
    dom.removeEventListener('wheel', this.handleWheel);
    this.controls.dispose();

    const disposeScene = (s: THREE.Scene) => {
      s.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) mat.forEach((m) => { ACTIVE_PARTICLE_MATS.delete(m as THREE.ShaderMaterial); m.dispose(); });
        else if (mat) { ACTIVE_PARTICLE_MATS.delete(mat as THREE.ShaderMaterial); mat.dispose(); }
      });
    };
    disposeScene(this.scene);
    disposeScene(this.fractalScene);
    disposeScene(this.blackHoleScene);
    disposeScene(this.poincareScene);
    disposeScene(this.turingSimScene);
    disposeScene(this.turingDisplayScene);
    disposeScene(this.mandelbulbScene);
    disposeScene(this.domainScene);
    this.limitSet?.dispose();
    this.turingRT_A?.dispose();
    this.turingRT_B?.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
