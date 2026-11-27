import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { GenerativeAudioEngine } from '../audio/GenerativeAudioEngine';
import { computeZetaCritical, KNOWN_RIEMANN_ZEROS } from '../math/formulas';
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

  private mode: FormulaMode = 'zeta';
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

  // Groups per formula
  private zetaGroup = new THREE.Group();
  private eulerGroup = new THREE.Group();
  private lorenzGroup = new THREE.Group();
  private rippleGroup = new THREE.Group();

  // --- Zeta buffers ---
  private zetaPoints: ZetaPoint[] = [];
  private zetaT = 11.8;
  private zetaLastZeroIdx = -1;
  private zetaDetectedZeros: ZeroEvent[] = [];
  private zetaLineGeo!: THREE.BufferGeometry;
  private zetaGlowGeo!: THREE.BufferGeometry;
  private zetaBeaconGeo!: THREE.BufferGeometry;

  // --- Euler buffers ---
  private eulerAnimProgress = 0;
  private eulerLastCompletedK = -1;
  private eulerLineGeo!: THREE.BufferGeometry;
  private eulerBeamGeo!: THREE.BufferGeometry;
  private eulerArcGeo!: THREE.BufferGeometry;
  private eulerGuideGeo!: THREE.BufferGeometry;
  private eulerBeaconGeo!: THREE.BufferGeometry;

  // --- Lorenz 50,000-particle buffers ---
  private lorenzPos = new Float32Array(LORENZ_COUNT * 3);
  private lorenzRenderPos = new Float32Array(LORENZ_COUNT * 3);
  private lorenzHeat = new Float32Array(LORENZ_COUNT);
  private lorenzGeo!: THREE.BufferGeometry;
  private lorenzProbe = { x: 1.5, y: 2.1, z: 24.0, prevX: 1.5, trail: [] as Array<[number, number, number]> };
  private lorenzLobeSwitches = 0;
  private lorenzProbeLineGeo!: THREE.BufferGeometry;
  private lorenzProbeBeaconGeo!: THREE.BufferGeometry;

  // --- Pooled 3D shockwave ripples ---
  private ripples: RippleWave[] = [];
  private rippleMeshes: Array<{ line: THREE.LineLoop; points: THREE.Points }> = [];

  // Reusable projection vector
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

    // Three.js Renderer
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

    // Scene & Camera
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(46, 1, 0.1, 160);

    // OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.minDistance = 2.2;
    this.controls.maxDistance = 28.0;
    this.controls.addEventListener('start', () => {
      this.isUserDragging = true;
    });
    this.controls.addEventListener('end', () => {
      this.isUserDragging = false;
    });

    // Build GPU scenes
    this.buildStarfield();
    this.buildZetaScene();
    this.buildEulerScene();
    this.buildLorenzScene();
    this.buildRipplePool();

    this.scene.add(this.zetaGroup, this.eulerGroup, this.lorenzGroup, this.rippleGroup);

    // Resize handling
    this.handleResize = this.handleResize.bind(this);
    this.handleDoubleClick = this.handleDoubleClick.bind(this);
    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('dblclick', this.handleDoubleClick);
    this.handleResize();

    // Start in Zeta mode with a dramatic pre-drawn spiral about to pierce Zero #1
    this.resetZeta(11.8);
    this.setMode('zeta');

    // Kick off 60fps loop
    this.loop = this.loop.bind(this);
    this.rafId = requestAnimationFrame(this.loop);
  }

  public setWaveCanvas(canvas: HTMLCanvasElement | null): void {
    this.waveCanvas = canvas;
  }

  public updateParams(next: Partial<SimulatorParams>): void {
    const prevDepth = this.params.zetaDepth3D;
    const prevEuler3D = this.params.eulerHeight3D;
    this.params = { ...this.params, ...next };

    if (next.zetaDepth3D !== undefined && Math.abs(next.zetaDepth3D - prevDepth) > 0.001 && this.mode === 'zeta') {
      this.resetCamera();
    }
    if (next.eulerHeight3D !== undefined && Math.abs(next.eulerHeight3D - prevEuler3D) > 0.001 && this.mode === 'euler') {
      this.resetCamera();
    }
    if (next.eulerAutoAnim === false) {
      this.eulerAnimProgress = this.params.eulerN + 1;
    }
  }

  public setMode(mode: FormulaMode): void {
    this.mode = mode;
    this.zetaGroup.visible = mode === 'zeta';
    this.eulerGroup.visible = mode === 'euler';
    this.lorenzGroup.visible = mode === 'lorenz';
    this.ripples = [];
    if (mode === 'euler') {
      this.eulerAnimProgress = 0;
      this.eulerLastCompletedK = -1;
    }
    this.resetCamera();
  }

  public resetCamera(): void {
    if (this.mode === 'zeta') {
      const has3D = this.params.zetaDepth3D > 0.04;
      this.controls.target.set(0.45, 0, 0);
      this.camera.position.set(has3D ? 3.2 : 0.45, has3D ? 1.85 : 0, has3D ? 6.6 : 7.4);
    } else if (this.mode === 'euler') {
      const has3D = this.params.eulerHeight3D > 0.04;
      this.controls.target.set(0.25, 0.55, 0);
      this.camera.position.set(has3D ? 2.9 : 0.25, has3D ? 2.6 : 0.55, has3D ? 5.9 : 6.8);
    } else {
      this.controls.target.set(0, 0, 0);
      this.camera.position.set(6.4, 3.1, 8.8);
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
  // SCENE BUILDERS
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
    const stars = new THREE.Points(geo, createParticleMaterial(28.0, 0.24, 1));
    this.scene.add(stars);
  }

  private buildZetaScene(): void {
    this.zetaGroup.add(createAxisLines(3.6, true));
    this.zetaGroup.add(createCircleLine(1.0, 0x00f2fe, 0.18));
    this.zetaGroup.add(createCircleLine(2.0, 0x7361d9, 0.1));

    // Spiral trajectory line
    this.zetaLineGeo = new THREE.BufferGeometry();
    const pos = new Float32Array(MAX_ZETA_POINTS * 3);
    const col = new Float32Array(MAX_ZETA_POINTS * 3);
    const posAttr = new THREE.BufferAttribute(pos, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    const colAttr = new THREE.BufferAttribute(col, 3);
    colAttr.setUsage(THREE.DynamicDrawUsage);
    this.zetaLineGeo.setAttribute('position', posAttr);
    this.zetaLineGeo.setAttribute('color', colAttr);
    this.zetaLineGeo.setDrawRange(0, 0);

    const lineMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.zetaGroup.add(new THREE.Line(this.zetaLineGeo, lineMat));

    // Volumetric glow ribbon sprites
    this.zetaGlowGeo = new THREE.BufferGeometry();
    const gPos = new THREE.BufferAttribute(new Float32Array(MAX_ZETA_POINTS * 3), 3);
    gPos.setUsage(THREE.DynamicDrawUsage);
    const gHeat = new THREE.BufferAttribute(new Float32Array(MAX_ZETA_POINTS), 1);
    gHeat.setUsage(THREE.DynamicDrawUsage);
    this.zetaGlowGeo.setAttribute('position', gPos);
    this.zetaGlowGeo.setAttribute('aHeat', gHeat);
    this.zetaGlowGeo.setDrawRange(0, 0);
    this.zetaGroup.add(new THREE.Points(this.zetaGlowGeo, createParticleMaterial(56.0, 0.24, 0)));

    // Head comet + origin beacon
    this.zetaBeaconGeo = new THREE.BufferGeometry();
    this.zetaBeaconGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    this.zetaBeaconGeo.setAttribute('aHeat', new THREE.BufferAttribute(new Float32Array([0.96, 0.78]), 1));
    this.zetaGroup.add(new THREE.Points(this.zetaBeaconGeo, createParticleMaterial(155.0, 0.95, 0)));
  }

  private buildEulerScene(): void {
    this.eulerGroup.add(createAxisLines(3.8, true));
    this.eulerGroup.add(createCircleLine(1.0, 0x00f2fe, 0.42, 96));

    // Arc from 0 to x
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

    // Taylor vector polyline
    const maxVerts = 32;
    this.eulerLineGeo = new THREE.BufferGeometry();
    this.eulerLineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(maxVerts * 3), 3));
    this.eulerLineGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(maxVerts * 3), 3));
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

    // Volumetric laser beam bloom along vectors
    const maxBeam = 1200;
    this.eulerBeamGeo = new THREE.BufferGeometry();
    this.eulerBeamGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(maxBeam * 3), 3));
    this.eulerBeamGeo.setAttribute('aHeat', new THREE.BufferAttribute(new Float32Array(maxBeam), 1));
    this.eulerBeamGeo.setDrawRange(0, 0);
    this.eulerGroup.add(new THREE.Points(this.eulerBeamGeo, createParticleMaterial(54.0, 0.3, 0)));

    // Error convergence guide line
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

    // Target e^{ix} + Tip beacons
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

    const points = new THREE.Points(this.lorenzGeo, createParticleMaterial(38.0, 0.44, 0));
    this.lorenzGroup.add(points);

    // Hero Audio Probe comet trail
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
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x00f2fe,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const line = new THREE.LineLoop(geo, lineMat);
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
  // STEP & RENDER PER MODE
  // =========================================================================
  private project(x: number, y: number, z: number): { x: number; y: number } | null {
    this.projVec.set(x, y, z).project(this.camera);
    if (this.projVec.z > 1 || this.projVec.z < -1) return null;
    return {
      x: (this.projVec.x * 0.5 + 0.5) * this.width,
      y: (0.5 - this.projVec.y * 0.5) * this.height,
    };
  }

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

        // Detect crossing exact non-trivial zeros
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

    // 2D HUD overlays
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

    // Update Arc 0..x
    const arcArr = this.eulerArcGeo.attributes.position.array as Float32Array;
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * eulerX;
      arcArr[i * 3] = Math.cos(a);
      arcArr[i * 3 + 1] = Math.sin(a);
      arcArr[i * 3 + 2] = 0;
    }
    this.eulerArcGeo.attributes.position.needsUpdate = true;

    // Update Polyline + Laser Beam Bloom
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

    // Guide & Beacons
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

    // 2D HUD: 90° elbow right-angle markers, arrowheads & term labels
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
    const one2D = this.project(1, 0, 0);
    if (one2D) {
      this.hudCtx.fillStyle = 'rgba(148, 198, 224, 0.72)';
      this.hudCtx.font = '11px ui-monospace, monospace';
      this.hudCtx.fillText('(1, 0)', one2D.x + 8, one2D.y + 14);
    }
    this.hudCtx.restore();

    const curN = Math.min(eulerN, fullTerms);
    const sign = tip.y >= 0 ? '+' : '−';
    return {
      status: `차수 n = ${curN}/${eulerN} · 오차 |Δ| = ${distErr.toFixed(5)}`,
      formula: `S_${curN}(${eulerX.toFixed(3)}) = ${tip.x.toFixed(5)} ${sign} ${Math.abs(tip.y).toFixed(5)}i  (오차 ${distErr.toExponential(2)})`,
    };
  }

  private stepLorenz(dt: number): { status: string; formula: string } {
    const { paused, speed, sigma, rho, beta, lorenzAutoOrbit } = this.params;
    const pos = this.lorenzPos;
    const renderPos = this.lorenzRenderPos;
    const heat = this.lorenzHeat;

    if (!paused) {
      const h = Math.min(0.012, dt * 0.42 * speed);
      const halfH = h * 0.5;

      // RK2 integration for all 50,000 GPU particles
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

      // Hero Audio Probe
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

      // Gentle orbital drift around the attractor
      if (lorenzAutoOrbit && !this.isUserDragging) {
        const offset = this.camera.position.clone().sub(this.controls.target);
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.14 * speed);
        this.camera.position.copy(this.controls.target).add(offset);
      }
    }

    // Update Probe trail & beacon GPU buffers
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
    return {
      status: `50,000 GPU Particles · |v| = ${pSpd.toFixed(1)} · 전이: ${this.lorenzLobeSwitches}`,
      formula: `σ=${sigma.toFixed(1)}, ρ=${rho.toFixed(1)}, β=${beta.toFixed(2)}  |  Probe (${pr.x.toFixed(1)}, ${pr.y.toFixed(1)}, ${pr.z.toFixed(1)})`,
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
  // MAIN LOOP & LIFECYCLE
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

    this.controls.update();
    this.hudCtx.clearRect(0, 0, this.width, this.height);

    let readout: { status: string; formula: string };
    if (this.mode === 'zeta') readout = this.stepZeta(dt);
    else if (this.mode === 'euler') readout = this.stepEuler(dt);
    else readout = this.stepLorenz(dt);

    this.updateRipples(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.waveCanvas) {
      this.audio.drawWaveform(this.waveCanvas);
    }

    // Throttle React telemetry state updates to ~15Hz so React never slows down WebGL 60fps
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
    this.renderer.domElement.removeEventListener('dblclick', this.handleDoubleClick);
    this.controls.dispose();
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
      const mat = (obj as THREE.Mesh).material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else if (mat) mat.dispose();
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
