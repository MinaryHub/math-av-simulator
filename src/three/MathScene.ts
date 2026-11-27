import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { GenerativeAudioEngine } from '../audio/GenerativeAudioEngine';
import {
  CHLADNI_PRESETS,
  computeZetaCritical,
  getFourierCoeffs,
  hopfFiberPoint,
  KNOWN_RIEMANN_ZEROS,
} from '../math/formulas';
import type { Language } from '../i18n/translations';
import type { FormulaMode, SimulatorParams, TelemetrySnapshot, ZeroEvent } from '../types';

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

const PARTICLE_VERT = /* glsl */ `
  attribute float aHeat;
  uniform float uPointScale;
  varying float vHeat;

  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;
    float dist = max(1.0, -mvPos.z);
    gl_PointSize = clamp(uPointScale / dist * (0.75 + 0.85 * aHeat), 1.4, 28.0);
    vHeat = aHeat;
  }
`;

const PARTICLE_FRAG = /* glsl */ `
  uniform float uAlpha;
  uniform int uColorMode;
  varying float vHeat;

  vec3 heatColor(float t) {
    if (uColorMode == 1) {
      return mix(vec3(0.28, 0.45, 0.72), vec3(0.0, 0.95, 1.0), t);
    }
    if (uColorMode == 2) {
      // Golden Angle Phyllotaxis: Deep Emerald-Cyan -> Cyber Cyan -> Warm Amber Gold -> Magenta Core
      vec3 g0 = vec3(0.04, 0.36, 0.62);
      vec3 g1 = vec3(0.00, 0.95, 1.00);
      vec3 g2 = vec3(0.98, 0.68, 0.14);
      vec3 g3 = vec3(1.00, 0.22, 0.56);
      if (t < 0.36) return mix(g0, g1, t / 0.36);
      if (t < 0.74) return mix(g1, g2, (t - 0.36) / 0.38);
      return mix(g2, g3, (t - 0.74) / 0.26);
    }
    vec3 c0 = vec3(0.23, 0.16, 0.80); // deep violet
    vec3 c1 = vec3(0.00, 0.72, 0.92); // ocean cyan
    vec3 c2 = vec3(0.00, 0.95, 1.00); // cyber cyan #00F2FE
    vec3 c3 = vec3(1.00, 0.16, 0.52); // neon magenta #FF2A85
    vec3 c4 = vec3(1.00, 0.88, 0.96); // incandescent core
    if (t < 0.30) return mix(c0, c1, t / 0.30);
    if (t < 0.60) return mix(c1, c2, (t - 0.30) / 0.30);
    if (t < 0.86) return mix(c2, c3, (t - 0.60) / 0.26);
    return mix(c3, c4, (t - 0.86) / 0.14);
  }

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float r2 = dot(uv, uv);
    if (r2 > 0.25) discard;
    float glow = exp(-r2 * 18.0);
    float core = exp(-r2 * 52.0);
    vec3 col = heatColor(clamp(vHeat, 0.0, 1.0));
    col += vec3(0.45, 0.55, 0.65) * core;
    gl_FragColor = vec4(col, glow * uAlpha);
  }
`;

// Real-time GPU Fragment Shader for Smooth Bioluminescent Julia & Mandelbrot Fractals
const FRACTAL_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRACTAL_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform vec2 uResolution;
  uniform vec2 uCenter;
  uniform vec2 uC;
  uniform float uZoom;
  uniform float uTime;
  uniform int uMode; // 0 = Julia, 1 = Mandelbrot
  uniform int uMaxIter;

  vec3 neonPalette(float t) {
    vec3 obsidian = vec3(0.043, 0.059, 0.098);
    vec3 indigo   = vec3(0.16, 0.11, 0.56);
    vec3 cyan     = vec3(0.00, 0.95, 1.00);
    vec3 magenta  = vec3(1.00, 0.16, 0.52);
    vec3 white    = vec3(0.95, 0.98, 1.00);

    float p = fract(t);
    if (p < 0.25) return mix(obsidian, indigo, p / 0.25);
    if (p < 0.55) return mix(indigo, cyan, (p - 0.25) / 0.30);
    if (p < 0.82) return mix(cyan, magenta, (p - 0.55) / 0.27);
    return mix(magenta, white, (p - 0.82) / 0.18);
  }

  void main() {
    vec2 aspect = vec2(uResolution.x / max(1.0, uResolution.y), 1.0);
    vec2 p = (vUv - 0.5) * 2.0 * aspect;
    vec2 coord = uCenter + p * (1.55 / max(0.25, uZoom));

    vec2 z = (uMode == 0) ? coord : vec2(0.0);
    vec2 c = (uMode == 0) ? uC : coord;

    float iter = 0.0;
    float maxIt = float(uMaxIter);
    float trap = 1e6;
    bool escaped = false;

    for (int i = 0; i < 320; i++) {
      if (i >= uMaxIter) break;
      float x = z.x * z.x - z.y * z.y + c.x;
      float y = 2.0 * z.x * z.y + c.y;
      z = vec2(x, y);
      float m2 = dot(z, z);
      trap = min(trap, abs(z.x * z.y) + 0.08 * m2);
      if (m2 > 256.0) {
        // Smooth normalized iteration count (eliminates banding!)
        float logZn = log(m2) * 0.5;
        float nu = log(logZn / log(2.0)) / log(2.0);
        iter = float(i) + 1.0 - nu;
        escaped = true;
        break;
      }
    }

    vec3 col;
    if (!escaped) {
      // Interior deep obsidian with subtle bioluminescent orbit-trap glow
      float glow = exp(-trap * 7.5);
      col = vec3(0.043, 0.059, 0.098) + vec3(0.0, 0.42, 0.58) * glow * 0.65;
    } else {
      float norm = iter / maxIt;
      float wave = pow(norm, 0.55) * 2.4 + 0.06;
      vec3 pal = neonPalette(wave);
      // Smoothly blend far exterior into deep obsidian #0B0F19 while blazing at fractal filaments
      float fadeIn = smoothstep(0.015, 0.14, norm);
      vec3 obsidian = vec3(0.043, 0.059, 0.098);
      col = mix(obsidian, pal * (0.68 + 0.72 * smoothstep(0.05, 0.45, norm)), fadeIn);
      col += vec3(0.0, 0.95, 1.0) * exp(-trap * 8.5) * 0.24 * fadeIn;
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

function createParticleMaterial(pointScale: number, alpha: number, colorMode = 0): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: PARTICLE_VERT,
    fragmentShader: PARTICLE_FRAG,
    uniforms: {
      uPointScale: { value: pointScale },
      uAlpha: { value: alpha },
      uColorMode: { value: colorMode },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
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
const MAX_RIPPLE_RINGS = 18;
const RIPPLE_SEGMENTS = 64;

export class MathScene {
  private container: HTMLElement;
  private hudCanvas: HTMLCanvasElement;
  private hudCtx: CanvasRenderingContext2D;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private audio: GenerativeAudioEngine;

  // Dedicated fullscreen orthographic pass for GPU Fractal Fragment Shader
  private fractalScene = new THREE.Scene();
  private fractalCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private fractalMat!: THREE.ShaderMaterial;

  private mode: FormulaMode = 'zeta';
  private lang: Language = 'en';
  private params: SimulatorParams;
  private onTelemetry: (snap: TelemetrySnapshot) => void;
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

    // Build all 8 mathematical worlds
    this.buildStarfield();
    this.buildZetaScene();
    this.buildEulerScene();
    this.buildLorenzScene();
    this.buildFourierScene();
    this.buildPhyllotaxisScene();
    this.buildFractalScene();
    this.buildHopfScene();
    this.buildChladniScene();
    this.buildRipplePool();

    this.scene.add(
      this.zetaGroup,
      this.eulerGroup,
      this.lorenzGroup,
      this.fourierGroup,
      this.phylloGroup,
      this.hopfGroup,
      this.chladniGroup,
      this.rippleGroup
    );

    // Bind events (including fractal pan/zoom)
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

  public updateParams(next: Partial<SimulatorParams>): void {
    const prev = this.params;
    this.params = { ...this.params, ...next };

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
  }

  public setMode(mode: FormulaMode): void {
    this.mode = mode;
    this.zetaGroup.visible = mode === 'zeta';
    this.eulerGroup.visible = mode === 'euler';
    this.lorenzGroup.visible = mode === 'lorenz';
    this.fourierGroup.visible = mode === 'fourier';
    this.phylloGroup.visible = mode === 'phyllotaxis';
    this.hopfGroup.visible = mode === 'hopf';
    this.chladniGroup.visible = mode === 'chladni';
    this.controls.enabled = mode !== 'fractal';
    this.ripples = [];

    if (mode === 'euler') {
      this.eulerAnimProgress = 0;
      this.eulerLastCompletedK = -1;
    } else if (mode === 'fourier') {
      this.fourierTrail = [];
      this.fourierTime = 0;
    } else if (mode === 'chladni') {
      this.burstChladniParticles(0.32);
    }
    this.resetCamera();
  }

  public resetCamera(): void {
    if (this.mode === 'fractal') {
      this.fractalPanX = this.params.fractalType === 'mandelbrot' ? -0.55 : 0;
      this.fractalPanY = 0;
      this.fractalWheelMult = 1.0;
      return;
    }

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
      const has3D = this.params.fourierDepth3D > 0.05;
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
    }
    this.controls.update();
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
      vertexShader: FRACTAL_VERT,
      fragmentShader: FRACTAL_FRAG,
      uniforms: {
        uResolution: { value: new THREE.Vector2(1, 1) },
        uCenter: { value: new THREE.Vector2(0, 0) },
        uC: { value: new THREE.Vector2(-0.8, 0.156) },
        uZoom: { value: 1.0 },
        uTime: { value: 0 },
        uMode: { value: 0 },
        uMaxIter: { value: 140 },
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
              { x: 0, y: 0, z: zPos, r: 0.05, maxR: 3.4, alpha: 1, speed: 2.15, color: [0, 0.95, 1], heat: 0.58, plane: 'xy', label: `Zero #${k + 1} · t=${zt.toFixed(3)}` },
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
      this.hudCtx.fillStyle = 'rgba(226, 244, 255, 0.82)';
      this.hudCtx.font = '11px ui-monospace, SFMono-Regular, monospace';
      this.hudCtx.fillText('(0, 0) Zero', o2.x + 12, o2.y - 8);
      this.hudCtx.restore();
    }
    const reP = this.project(3.3, 0, 0);
    const imP = this.project(0, 3.1, 0);
    this.hudCtx.fillStyle = 'rgba(148, 198, 224, 0.65)';
    this.hudCtx.font = '11px ui-monospace, monospace';
    if (reP) this.hudCtx.fillText('Re ζ(s)', reP.x - 24, reP.y + 16);
    if (imP) this.hudCtx.fillText('Im ζ(s)', imP.x + 8, imP.y + 4);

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
          this.hudCtx.fillStyle = 'rgba(226, 244, 255, 0.85)';
          this.hudCtx.font = '11px ui-monospace, monospace';
          const lbl = cur.k === 0 ? '+1' : `n=${cur.k} (90°×${cur.k})`;
          this.hudCtx.fillText(lbl, (p1.x + p2.x) * 0.5 + 8, (p1.y + p2.y) * 0.5 - 6);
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
      this.hudCtx.fillStyle = '#FF7EB6';
      this.hudCtx.font = '600 12px ui-monospace, monospace';
      const isPi = Math.abs(eulerX - Math.PI) < 0.02;
      this.hudCtx.fillText(
        isPi ? '(-1, 0) = e^{iπ}' : `e^{ix} (${targetX.toFixed(2)}, ${targetY.toFixed(2)})`,
        tgt2D.x - 108,
        tgt2D.y + 22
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
            this.hudCtx.save();
            this.hudCtx.globalAlpha = Math.min(1, rp.alpha * 1.45);
            this.hudCtx.font = '600 12px ui-monospace, monospace';
            this.hudCtx.fillStyle = '#00F2FE';
            this.hudCtx.textAlign = 'center';
            this.hudCtx.fillText(rp.label, pos.x, pos.y);
            this.hudCtx.restore();
          }
        }
      } else {
        slot.line.visible = false;
        slot.points.visible = false;
      }
    }
  }

  // =========================================================================
  // FRACTAL POINTER PAN & ZOOM HANDLERS
  // =========================================================================
  private handlePointerDown(e: PointerEvent): void {
    if (this.mode !== 'fractal') return;
    this.fractalDragActive = true;
    this.fractalLastPtrX = e.clientX;
    this.fractalLastPtrY = e.clientY;
  }

  private handlePointerMove(e: PointerEvent): void {
    if (this.mode !== 'fractal' || !this.fractalDragActive) return;
    const dx = e.clientX - this.fractalLastPtrX;
    const dy = e.clientY - this.fractalLastPtrY;
    this.fractalLastPtrX = e.clientX;
    this.fractalLastPtrY = e.clientY;
    const totalZoom = Math.max(0.35, this.params.fractalZoom * this.fractalWheelMult);
    const scale = (3.1 / totalZoom) / Math.max(1, this.height);
    this.fractalPanX -= dx * scale;
    this.fractalPanY += dy * scale;
  }

  private handlePointerUp(): void {
    this.fractalDragActive = false;
  }

  private handleWheel(e: WheelEvent): void {
    if (this.mode !== 'fractal') return;
    e.preventDefault();
    const factor = Math.exp(-e.deltaY * 0.0014);
    this.fractalWheelMult = Math.max(0.25, Math.min(4000, this.fractalWheelMult * factor));
  }

  // =========================================================================
  // MAIN 60FPS ANIMATION LOOP & CLEANUP
  // =========================================================================
  private loop(now: number): void {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.elapsed += dt;

    this.fpsCount++;
    if (now - this.fpsLast >= 450) {
      this.currentFps = Math.round((this.fpsCount * 1000) / (now - this.fpsLast));
      this.fpsCount = 0;
      this.fpsLast = now;
    }

    this.hudCtx.clearRect(0, 0, this.width, this.height);

    let readout: { status: string; formula: string };
    if (this.mode === 'fractal') {
      readout = this.stepFractal(dt);
      this.renderer.render(this.fractalScene, this.fractalCamera);
    } else {
      this.controls.update();
      if (this.mode === 'zeta') readout = this.stepZeta(dt);
      else if (this.mode === 'euler') readout = this.stepEuler(dt);
      else if (this.mode === 'lorenz') readout = this.stepLorenz(dt);
      else if (this.mode === 'fourier') readout = this.stepFourier(dt);
      else if (this.mode === 'phyllotaxis') readout = this.stepPhyllotaxis(dt);
      else if (this.mode === 'hopf') readout = this.stepHopf(dt);
      else readout = this.stepChladni(dt);

      this.updateRipples(dt);
      this.renderer.render(this.scene, this.camera);
    }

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
    this.hudCanvas.width = Math.floor(this.width * dpr);
    this.hudCanvas.height = Math.floor(this.height * dpr);
    this.hudCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private handleDoubleClick(): void {
    this.resetCamera();
  }

  public dispose(): void {
    this.disposed = true;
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
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
    };
    disposeScene(this.scene);
    disposeScene(this.fractalScene);
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
