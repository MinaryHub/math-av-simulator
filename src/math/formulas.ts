import type { FormulaMeta, FormulaMode, FourierPreset } from '../types';

// =========================================================================
// 1. RIEMANN ZETA CRITICAL LINE (Euler-Maclaurin Summation, ~1e-10 accuracy)
// =========================================================================
const BERNOULLI = [
  1 / 6,
  -1 / 30,
  1 / 42,
  -1 / 30,
  5 / 66,
  -691 / 2730,
  7 / 6,
  -3617 / 510,
];
const FACT2K = [
  2,
  24,
  720,
  40320,
  3628800,
  479001600,
  87178291200,
  20922789888000,
];
const ZETA_M = 34;

const LN_TABLE = new Float64Array(ZETA_M + 1);
const INV_SQRT_TABLE = new Float64Array(ZETA_M + 1);
for (let n = 1; n <= ZETA_M; n++) {
  LN_TABLE[n] = Math.log(n);
  INV_SQRT_TABLE[n] = 1 / Math.sqrt(n);
}

export const KNOWN_RIEMANN_ZEROS: readonly number[] = [
  14.134725142,
  21.022039639,
  25.010857580,
  30.424876126,
  32.935061588,
  37.586178159,
  40.918719012,
  43.327073281,
  48.005150881,
  49.773832478,
  52.970321478,
  56.446247697,
  59.347044003,
  60.831778525,
  65.112544048,
  67.079810529,
  69.546401711,
  72.067157674,
];

export function computeZetaCritical(t: number): [number, number] {
  const sr = 0.5;
  const si = t;
  let sumR = 0;
  let sumI = 0;

  for (let n = 1; n < ZETA_M; n++) {
    const mag = INV_SQRT_TABLE[n];
    const ang = -si * LN_TABLE[n];
    sumR += mag * Math.cos(ang);
    sumI += mag * Math.sin(ang);
  }

  const lnM = LN_TABLE[ZETA_M];
  const m1Mag = Math.sqrt(ZETA_M);
  const angM = -si * lnM;
  const cosM = Math.cos(angM);
  const sinM = Math.sin(angM);
  const m1r = m1Mag * cosM;
  const m1i = m1Mag * sinM;
  const dr = sr - 1;
  const di = si;
  const d2 = dr * dr + di * di;
  sumR += (m1r * dr + m1i * di) / d2;
  sumI += (m1i * dr - m1r * di) / d2;

  const m0Mag = INV_SQRT_TABLE[ZETA_M];
  const m0r = m0Mag * cosM;
  const m0i = m0Mag * sinM;
  sumR += 0.5 * m0r;
  sumI += 0.5 * m0i;

  let prodR = sr;
  let prodI = si;
  let mPowR = m0r / ZETA_M;
  let mPowI = m0i / ZETA_M;
  const invM2 = 1 / (ZETA_M * ZETA_M);

  for (let k = 1; k <= BERNOULLI.length; k++) {
    const coeff = BERNOULLI[k - 1] / FACT2K[k - 1];
    sumR += coeff * (prodR * mPowR - prodI * mPowI);
    sumI += coeff * (prodR * mPowI + prodI * mPowR);

    let a = sr + 2 * k - 1;
    const b = si;
    const nr = prodR * a - prodI * b;
    const ni = prodR * b + prodI * a;
    a = sr + 2 * k;
    prodR = nr * a - ni * b;
    prodI = nr * b + ni * a;
    mPowR *= invM2;
    mPowI *= invM2;
  }

  return [sumR, sumI];
}

// =========================================================================
// 2. FOURIER EPICYCLE DFT COEFFICIENTS FOR ICONIC CLOSED CURVES
// =========================================================================
export interface FourierTerm {
  freq: number;
  amp: number;
  phase: number;
}

const FOURIER_CACHE = new Map<FourierPreset, FourierTerm[]>();

function samplePresetCurve(preset: FourierPreset, samples: number): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < samples; i++) {
    const t = (i / samples) * Math.PI * 2;
    if (preset === 'heart') {
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      pts.push([x * 0.135, (y + 1.5) * 0.135]);
    } else if (preset === 'star') {
      const x = 1.65 * Math.cos(t) + 0.72 * Math.cos(-4 * t);
      const y = 1.65 * Math.sin(t) + 0.72 * Math.sin(-4 * t);
      pts.push([x, y]);
    } else if (preset === 'infinity') {
      const denom = 1 + Math.sin(t) * Math.sin(t);
      const x = (2.45 * Math.cos(t)) / denom;
      const y = (2.45 * Math.sin(t) * Math.cos(t)) / denom;
      pts.push([x, y * 1.28]);
    } else {
      const s = (i / samples) * 4;
      const side = Math.floor(s);
      const u = s - side;
      const L = 1.75;
      if (side === 0) pts.push([-L + 2 * L * u, L]);
      else if (side === 1) pts.push([L, L - 2 * L * u]);
      else if (side === 2) pts.push([L - 2 * L * u, -L]);
      else pts.push([-L, -L + 2 * L * u]);
    }
  }
  return pts;
}

export function setCustomDrawnFourierCoeffs(terms: FourierTerm[]): void {
  if (terms.length > 0) {
    FOURIER_CACHE.set('drawn', terms);
  }
}

export function getFourierCoeffs(preset: FourierPreset): FourierTerm[] {
  const cached = FOURIER_CACHE.get(preset);
  if (cached) return cached;
  if (preset === 'drawn') {
    return getFourierCoeffs('heart');
  }

  const N = 256;
  const pts = samplePresetCurve(preset, N);
  const terms: FourierTerm[] = [];

  for (let k = -20; k <= 20; k++) {
    let re = 0;
    let im = 0;
    for (let n = 0; n < N; n++) {
      const phi = (-2 * Math.PI * k * n) / N;
      const c = Math.cos(phi);
      const s = Math.sin(phi);
      const [px, py] = pts[n];
      re += px * c - py * s;
      im += px * s + py * c;
    }
    re /= N;
    im /= N;
    const amp = Math.hypot(re, im);
    if (amp > 0.0025) {
      terms.push({ freq: k, amp, phase: Math.atan2(im, re) });
    }
  }

  terms.sort((a, b) => b.amp - a.amp);
  FOURIER_CACHE.set(preset, terms);
  return terms;
}

// =========================================================================
// 3. HOPF FIBRATION (Stereographic Projection of 4D Hypersphere S^3 -> R^3)
// =========================================================================
export function hopfFiberPoint(
  eta: number,
  phi: number,
  xi: number,
  rot4D: number
): [number, number, number] {
  const xi1 = xi;
  const xi2 = xi + phi;
  const cEta = Math.cos(eta);
  const sEta = Math.sin(eta);

  let x1 = cEta * Math.cos(xi1);
  let x2 = cEta * Math.sin(xi1);
  let x3 = sEta * Math.cos(xi2);
  let x4 = sEta * Math.sin(xi2);

  if (rot4D !== 0) {
    const cr = Math.cos(rot4D);
    const sr = Math.sin(rot4D);
    const nx1 = x1 * cr - x4 * sr;
    const nx4 = x1 * sr + x4 * cr;
    const nx2 = x2 * cr - x3 * sr;
    const nx3 = x2 * sr + x3 * cr;
    x1 = nx1;
    x2 = nx2;
    x3 = nx3;
    x4 = nx4;
  }

  const denom = Math.max(0.28, 1.0 - x4);
  const scale = 1.45 / denom;
  return [x1 * scale, x3 * scale, x2 * scale];
}

// =========================================================================
// 4. FIGURE-8 KLEIN BOTTLE <-> TORUS CONTINUOUS MORPH
// =========================================================================
export function kleinBottlePoint(
  u: number,
  v: number,
  radius: number,
  morph: number
): [number, number, number] {
  // Torus (morph = 0)
  const tx = (radius + Math.cos(v)) * Math.cos(u);
  const ty = Math.sin(v);
  const tz = (radius + Math.cos(v)) * Math.sin(u);

  // Figure-8 immersion of Klein Bottle (morph = 1)
  const hu = u * 0.5;
  const cH = Math.cos(hu);
  const sH = Math.sin(hu);
  const sv = Math.sin(v);
  const s2v = Math.sin(2 * v);
  const rr = radius + cH * sv - sH * s2v;
  const kx = rr * Math.cos(u);
  const ky = sH * sv + cH * s2v;
  const kz = rr * Math.sin(u);

  const m = Math.max(0, Math.min(1, morph));
  const scale = 0.88;
  return [
    (tx + (kx - tx) * m) * scale,
    (ty + (ky - ty) * m) * scale,
    (tz + (kz - tz) * m) * scale,
  ];
}

// =========================================================================
// 5. GIELIS 3D SUPERFORMULA RADIUS
// =========================================================================
export function superformulaRadius(
  angle: number,
  m: number,
  n1: number,
  n2: number,
  n3: number
): number {
  const t1 = Math.pow(Math.abs(Math.cos((m * angle) * 0.25)), n2);
  const t2 = Math.pow(Math.abs(Math.sin((m * angle) * 0.25)), n3);
  const sum = t1 + t2;
  if (sum < 1e-9) return 0;
  return Math.pow(sum, -1 / Math.max(0.12, n1));
}

// =========================================================================
// 6. DOUBLE PENDULUM EULER-LAGRANGE RK4 INTEGRATOR
// =========================================================================
export interface PendulumState {
  th1: number;
  th2: number;
  w1: number;
  w2: number;
}

function pendulumDerivs(
  th1: number,
  th2: number,
  w1: number,
  w2: number,
  g: number,
  m1: number,
  m2: number
): [number, number, number, number] {
  const L1 = 1.0;
  const L2 = 1.0;
  const d = th1 - th2;
  const sinD = Math.sin(d);
  const cosD = Math.cos(d);
  const denom = 2 * m1 + m2 - m2 * Math.cos(2 * d);

  const num1 =
    -g * (2 * m1 + m2) * Math.sin(th1) -
    m2 * g * Math.sin(th1 - 2 * th2) -
    2 * sinD * m2 * (w2 * w2 * L2 + w1 * w1 * L1 * cosD);
  const a1 = num1 / (L1 * denom);

  const num2 =
    2 *
    sinD *
    (w1 * w1 * L1 * (m1 + m2) + g * (m1 + m2) * Math.cos(th1) + w2 * w2 * L2 * m2 * cosD);
  const a2 = num2 / (L2 * denom);

  return [w1, w2, a1, a2];
}

export function stepDoublePendulumRK4(
  s: PendulumState,
  dt: number,
  g: number,
  massRatio: number
): void {
  const m1 = 1.0;
  const m2 = Math.max(0.2, massRatio);

  const [k1t1, k1t2, k1w1, k1w2] = pendulumDerivs(s.th1, s.th2, s.w1, s.w2, g, m1, m2);
  const [k2t1, k2t2, k2w1, k2w2] = pendulumDerivs(
    s.th1 + 0.5 * dt * k1t1,
    s.th2 + 0.5 * dt * k1t2,
    s.w1 + 0.5 * dt * k1w1,
    s.w2 + 0.5 * dt * k1w2,
    g,
    m1,
    m2
  );
  const [k3t1, k3t2, k3w1, k3w2] = pendulumDerivs(
    s.th1 + 0.5 * dt * k2t1,
    s.th2 + 0.5 * dt * k2t2,
    s.w1 + 0.5 * dt * k2w1,
    s.w2 + 0.5 * dt * k2w2,
    g,
    m1,
    m2
  );
  const [k4t1, k4t2, k4w1, k4w2] = pendulumDerivs(
    s.th1 + dt * k3t1,
    s.th2 + dt * k3t2,
    s.w1 + dt * k3w1,
    s.w2 + dt * k3w2,
    g,
    m1,
    m2
  );

  s.th1 += (dt / 6) * (k1t1 + 2 * k2t1 + 2 * k3t1 + k4t1);
  s.th2 += (dt / 6) * (k1t2 + 2 * k2t2 + 2 * k3t2 + k4t2);
  s.w1 += (dt / 6) * (k1w1 + 2 * k2w1 + 2 * k3w1 + k4w1);
  s.w2 += (dt / 6) * (k1w2 + 2 * k2w2 + 2 * k3w2 + k4w2);
}

// =========================================================================
// 7. CONSTANTS & PRESETS
// =========================================================================
export const GOLDEN_ANGLE_DEG = 137.50776405003785;

export const JULIA_PRESETS: Array<{ name: string; re: number; im: number }> = [
  { name: 'Dragon Spiral', re: -0.8, im: 0.156 },
  { name: 'Douady Rabbit', re: -0.123, im: 0.745 },
  { name: 'Coral Galaxy', re: -0.4, im: 0.6 },
  { name: 'Golden Dendrite', re: 0.285, im: 0.01 },
];

export const CHLADNI_PRESETS: Array<{ label: string; n: number; m: number }> = [
  { label: '(3, 5)', n: 3, m: 5 },
  { label: '(2, 7)', n: 2, m: 7 },
  { label: '(4, 9)', n: 4, m: 9 },
  { label: '(5, 8)', n: 5, m: 8 },
];

export const LISSAJOUS_PRESETS: Array<{ a: number; b: number; c: number }> = [
  { a: 3, b: 4, c: 5 },
  { a: 2, b: 3, c: 5 },
  { a: 3, b: 5, c: 7 },
  { a: 5, b: 6, c: 7 },
];

export const SUPERFORMULA_PRESETS: Array<{ m: number; n1: number; n23: number }> = [
  { m: 7, n1: 0.35, n23: 1.7 },  // Starfish Bloom
  { m: 6, n1: 0.85, n23: 1.1 },  // Cosmic Lotus
  { m: 4, n1: 0.5, n23: 0.5 },   // Crystal Octahedron
  { m: 12, n1: 0.45, n23: 2.4 }, // Sea Urchin Crown
];

// =========================================================================
// 8. FORMULA CATALOG (19 FORMULAS — KaTeX LaTeX + Accent Colors)
// Semantic colour macros (see FORMULA_KATEX_MACROS): \ca{…} the live
// variable you watch move, \cb{…} the parameter you can tune with a slider,
// \cc{…} the invariant / result the picture converges to. The hues follow
// the active colour theme (CSS variables --kc-a/b/c), and a small legend under
// the equation names each role, so the eye can link a symbol to what it does.
// =========================================================================
export const FORMULA_KATEX_MACROS: Record<string, string> = {
  '\\ca': '\\htmlClass{kc-a}{#1}',
  '\\cb': '\\htmlClass{kc-b}{#1}',
  '\\cc': '\\htmlClass{kc-c}{#1}',
};

export const FORMULA_CATALOG: Record<FormulaMode, FormulaMeta> = {
  zeta: {
    id: 'zeta',
    shortKey: '1',
    tabLabel: 'Riemann Zeta ζ(s)',
    title: 'Riemann Zeta Critical Line',
    accentHex: '#00F2FE',
    latex: String.raw`\zeta\!\left(\tfrac{1}{2} + i\ca{t}\right) = \sum_{n=1}^{\infty} \frac{1}{n^{1/2 + i\ca{t}}}, \quad \zeta(\cc{\rho_k}) = \cc{0}`,
    meaning: '',
  },
  euler: {
    id: 'euler',
    shortKey: '2',
    tabLabel: 'Euler Series eⁱᵖ',
    title: 'Euler Identity · Taylor Series',
    accentHex: '#FF2A85',
    latex: String.raw`e^{i\ca{x}} = \sum_{k=0}^{\cb{n}} \frac{(i\ca{x})^k}{k!} \;\xrightarrow{\;\ca{x} = \pi\;}\; \cc{-1}`,
    meaning: '',
  },
  lorenz: {
    id: 'lorenz',
    shortKey: '3',
    tabLabel: 'Lorenz Attractor',
    title: 'Lorenz Chaotic Attractor · 50K GPU',
    accentHex: '#7C5CFF',
    latex: String.raw`\dot{\ca{x}} = \cb{\sigma}(y - x), \quad \dot{\ca{y}} = x(\cb{\rho} - z) - y, \quad \dot{\ca{z}} = xy - \cb{\beta} z`,
    meaning: '',
  },
  fourier: {
    id: 'fourier',
    shortKey: '4',
    tabLabel: 'Fourier Epicycles',
    title: 'Fourier Epicycles · Harmonic Synthesis',
    accentHex: '#38BDF8',
    latex: String.raw`\ca{f(t)} = \sum_{k=-\cb{N}}^{\cb{N}} \cc{c_k} \, e^{i k t}, \quad \cc{c_k} = \frac{1}{2\pi}\int_{0}^{2\pi} f(t)e^{-ikt}\,dt`,
    meaning: '',
  },
  phyllotaxis: {
    id: 'phyllotaxis',
    shortKey: '5',
    tabLabel: 'Golden Angle',
    title: 'Golden Angle Phyllotaxis · 137.508°',
    accentHex: '#F59E0B',
    latex: String.raw`r_{\ca{n}} = c\sqrt{\ca{n}}, \quad \theta_{\ca{n}} = \ca{n} \cdot \frac{2\pi}{\cc{\varphi}^2} \approx \ca{n} \cdot \cb{137.5078^\circ}`,
    meaning: '',
  },
  fractal: {
    id: 'fractal',
    shortKey: '6',
    tabLabel: 'Julia · Mandelbrot',
    title: 'Julia & Mandelbrot GPU Fractal',
    accentHex: '#EC4899',
    latex: String.raw`\ca{z}_{n+1} = \ca{z}_n^2 + \cb{c}, \quad \cc{\mathcal{M}} = \left\{\cb{c} \in \mathbb{C} : \sup_n |\ca{z}_n| < \infty\right\}`,
    meaning: '',
  },
  hopf: {
    id: 'hopf',
    shortKey: '7',
    tabLabel: '4D Hopf Fibration',
    title: 'Hopf Fibration · 4D Sphere S³ → S²',
    accentHex: '#A78BFA',
    latex: String.raw`\pi(\ca{z_1}, \ca{z_2}) = \left(2 \ca{z_1} \bar{\ca{z}}_{\ca{2}},\; |\ca{z_1}|^2 - |\ca{z_2}|^2\right) \in \cc{S^2}`,
    meaning: '',
  },
  chladni: {
    id: 'chladni',
    shortKey: '8',
    tabLabel: 'Chladni Resonance',
    title: 'Chladni Acoustic Standing Waves · 36K',
    accentHex: '#2DD4BF',
    latex: String.raw`\cos(\cb{n}\pi x)\cos(\cb{m}\pi y) - \cos(\cb{m}\pi x)\cos(\cb{n}\pi y) = \cc{0}`,
    meaning: '',
  },
  klein: {
    id: 'klein',
    shortKey: '9',
    tabLabel: 'Klein Bottle',
    title: 'Figure-8 Klein Bottle · Non-Orientable Manifold',
    accentHex: '#C084FC',
    latex: String.raw`\begin{aligned} r(\ca{u},\ca{v}) &= \cb{R} + \cos\tfrac{\ca{u}}{2}\sin \ca{v} - \sin\tfrac{\ca{u}}{2}\sin 2\ca{v} \\ z(\ca{u},\ca{v}) &= \sin\tfrac{\ca{u}}{2}\sin \ca{v} + \cos\tfrac{\ca{u}}{2}\sin 2\ca{v} \end{aligned}`,
    meaning: '',
  },
  lissajous: {
    id: 'lissajous',
    shortKey: '0',
    tabLabel: '3D Lissajous Knot',
    title: '3D Lissajous Harmonic Knot',
    accentHex: '#22D3EE',
    latex: String.raw`\vec{r}(\ca{t}) = \bigl(\sin(\cb{a}\ca{t} + \delta_x),\; \sin(\cb{b}\ca{t} + \delta_y),\; \sin(\cb{c}\ca{t})\bigr)`,
    meaning: '',
  },
  superformula: {
    id: 'superformula',
    shortKey: '-',
    tabLabel: '3D Superformula',
    title: 'Gielis 3D Superformula · Organic Geometry',
    accentHex: '#FB7185',
    latex: String.raw`r(\ca{\theta}) = \left(\left|\cos\frac{\cb{m}\ca{\theta}}{4}\right|^{\cb{n_2}} + \left|\sin\frac{\cb{m}\ca{\theta}}{4}\right|^{\cb{n_3}}\right)^{-1/\cb{n_1}}`,
    meaning: '',
  },
  pendulum: {
    id: 'pendulum',
    shortKey: '=',
    tabLabel: 'Double Pendulum',
    title: 'Double Pendulum · Chaotic Swarm (48×)',
    accentHex: '#34D399',
    latex: String.raw`\frac{d}{dt}\!\left(\frac{\partial \mathcal{L}}{\partial \dot{\ca{\theta}}_i}\right) - \frac{\partial \mathcal{L}}{\partial \ca{\theta}_i} = \cc{0}, \quad \mathcal{L} = T(\ca{\theta},\dot{\ca{\theta}}) - V(\ca{\theta})`,
    meaning: '',
  },
  orbital: {
    id: 'orbital',
    shortKey: 'Q',
    tabLabel: 'Quantum Orbitals',
    title: 'Hydrogen Atom Wavefunction · ψ(n,ℓ,m)',
    accentHex: '#38BDF8',
    latex: String.raw`\psi_{\cb{n},\cb{\ell},\cb{m}}(r,\theta,\phi) = R_{\cb{n}\cb{\ell}}(r)\,Y_{\cb{\ell}}^{\cb{m}}(\theta,\phi), \quad \cc{P} = |\psi|^2`,
    meaning: '',
  },
  turing: {
    id: 'turing',
    shortKey: 'W',
    tabLabel: 'Turing Patterns',
    title: 'Gray-Scott Reaction-Diffusion · GPU FBO',
    accentHex: '#4ADE80',
    latex: String.raw`\begin{aligned} \partial_t \ca{u} &= D_u \nabla^2 \ca{u} - \ca{u}\ca{v}^2 + \cb{F}(1-\ca{u}) \\ \partial_t \ca{v} &= D_v \nabla^2 \ca{v} + \ca{u}\ca{v}^2 - (\cb{F}+\cb{k})\ca{v} \end{aligned}`,
    meaning: '',
  },
  threebody: {
    id: 'threebody',
    shortKey: 'E',
    tabLabel: 'Three-Body Chaos',
    title: 'Newtonian Three-Body Gravitational Orbits',
    accentHex: '#FACC15',
    latex: String.raw`\ddot{\ca{\vec{r}}}_i = G \sum_{j \neq i} \cb{m_j} \frac{\ca{\vec{r}}_j - \ca{\vec{r}}_i}{\left|\ca{\vec{r}}_j - \ca{\vec{r}}_i\right|^3}, \quad i \in \{1,2,3\}`,
    meaning: '',
  },
  blackhole: {
    id: 'blackhole',
    shortKey: 'B',
    tabLabel: 'Black Hole Lensing',
    title: 'Schwarzschild Gravitational Lensing · GLSL',
    accentHex: '#FB923C',
    latex: String.raw`ds^2 = -\!\left(1 - \frac{\cb{r_s}}{\ca{r}}\right)c^2 dt^2 + \left(1 - \frac{\cb{r_s}}{\ca{r}}\right)^{-1}\!d\ca{r}^2 + \ca{r}^2 d\Omega^2`,
    meaning: '',
  },
  poincare: {
    id: 'poincare',
    shortKey: 'P',
    tabLabel: 'Poincaré Disk {p,q}',
    title: 'Poincaré Disk · Hyperbolic {p,q} Tiling',
    accentHex: '#818CF8',
    latex: String.raw`\begin{aligned} ds^2 &= \frac{4\,|d\ca{z}|^2}{\left(1-|\ca{z}|^2\right)^2}, \qquad \ca{z} \;\mapsto\; e^{i\theta}\,\frac{\ca{z}+a}{1+\bar{a}\,\ca{z}} \\ \{\cb{p},\cb{q}\} &: \ \tfrac{1}{\cb{p}}+\tfrac{1}{\cb{q}}<\tfrac{1}{2}, \qquad \cc{A} = (\cb{p}-2)\pi - \tfrac{2\pi\cb{p}}{\cb{q}} \end{aligned}`,
    meaning: '',
  },
  poincaresection: {
    id: 'poincaresection',
    shortKey: 'O',
    tabLabel: 'Poincaré Section',
    title: 'Poincaré Section · Hénon–Heiles Chaos',
    accentHex: '#A3E635',
    latex: String.raw`\begin{aligned} H &= \tfrac{1}{2}\left(p_x^2+p_y^2\right) + \tfrac{1}{2}\left(x^2+y^2\right) + x^2y - \tfrac{1}{3}y^3 = \cb{E} \\ \mathcal{P} &: (\ca{y}, \ca{p_y}) \in \cc{\Sigma} \;\mapsto\; \text{next return to } \cc{\Sigma} = \{x = 0,\ p_x > 0\} \end{aligned}`,
    meaning: '',
  },
  custom: {
    id: 'custom',
    shortKey: 'C',
    tabLabel: 'Custom Formula Lab',
    title: 'Custom 3D Parametric Sandbox',
    accentHex: '#F472B6',
    latex: String.raw`\vec{r}(\ca{t}) = \bigl(x(\ca{t}),\; y(\ca{t}),\; z(\ca{t})\bigr), \quad \ca{t} \in [0, 2\pi]`,
    meaning: '',
  },
  mandelbulb: {
    id: 'mandelbulb',
    shortKey: 'V',
    tabLabel: '3D Mandelbulb',
    title: '3D Mandelbulb Fractal · SDF Raymarch',
    accentHex: '#FB7185',
    latex: String.raw`\ca{\vec{z}}_{k+1} = \ca{r}^{\cb{n}} \begin{pmatrix} \sin(\cb{n}\theta)\cos(\cb{n}\phi) \\ \sin(\cb{n}\theta)\sin(\cb{n}\phi) \\ \cos(\cb{n}\theta) \end{pmatrix} + \cc{\vec{c}}`,
    meaning: '',
  },
  tesseract: {
    id: 'tesseract',
    shortKey: 'T',
    tabLabel: '4D Tesseract',
    title: '4D Regular Polytopes · SO(4) Projection',
    accentHex: '#A78BFA',
    latex: String.raw`\ca{\vec{p}}_{3D} = \frac{s}{d - \ca{w}}\,(\ca{x}, \ca{y}, \ca{z}), \qquad R_{XW}(\cb{\alpha})\,R_{YZ}(\cb{\beta}) \in \cc{SO(4)}`,
    meaning: '',
  },
  domain: {
    id: 'domain',
    shortKey: 'D',
    tabLabel: 'Domain Coloring',
    title: 'Complex Analysis · Conformal Domain Coloring',
    accentHex: '#F43F5E',
    latex: String.raw`\cc{w} = f(\ca{z}) = |f(\ca{z})|\,e^{i\arg f(\ca{z})}, \qquad \text{Hue} = \cb{\arg f(\ca{z})}`,
    meaning: '',
  },
  limitset: {
    id: 'limitset',
    shortKey: 'K',
    tabLabel: 'Limit Set',
    title: 'Limit Set · Indra’s Pearls',
    accentHex: '#F5C26B',
    latex: String.raw`\begin{aligned} \cc{\Lambda(G)} &= \Bigl\{ \lim_{k\to\infty} g_k(\ca{z}) \;:\; g_k \in G = \langle a, b\rangle \ \text{distinct} \Bigr\} \\ a(\ca{z}) &= i\,\cb{t_a} + \frac{1}{\ca{z}}, \qquad b(\ca{z}) = \ca{z} + 2, \qquad \operatorname{tr}[a,b] = \cc{-2} \end{aligned}`,
    meaning: '',
  },
};

export const ALL_MODES: FormulaMode[] = [
  'zeta',
  'euler',
  'lorenz',
  'fourier',
  'phyllotaxis',
  'fractal',
  'hopf',
  'chladni',
  'klein',
  'lissajous',
  'superformula',
  'pendulum',
  'orbital',
  'turing',
  'threebody',
  'blackhole',
  'poincare',
  'poincaresection',
  'custom',
  'mandelbulb',
  'tesseract',
  'domain',
  'limitset',
];



