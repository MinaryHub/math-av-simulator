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
      // Classic parametric mathematical heart curve
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      pts.push([x * 0.135, (y + 1.5) * 0.135]);
    } else if (preset === 'star') {
      // 5-pointed hypocycloid / astroid-inspired star
      const x = 1.65 * Math.cos(t) + 0.72 * Math.cos(-4 * t);
      const y = 1.65 * Math.sin(t) + 0.72 * Math.sin(-4 * t);
      pts.push([x, y]);
    } else if (preset === 'infinity') {
      // Lemniscate of Bernoulli + subtle trefoil harmonic
      const denom = 1 + Math.sin(t) * Math.sin(t);
      const x = (2.45 * Math.cos(t)) / denom;
      const y = (2.45 * Math.sin(t) * Math.cos(t)) / denom;
      pts.push([x, y * 1.28]);
    } else {
      // Square contour (4 sides parameterized cleanly)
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

export function getFourierCoeffs(preset: FourierPreset): FourierTerm[] {
  const cached = FOURIER_CACHE.get(preset);
  if (cached) return cached;

  const N = 256;
  const pts = samplePresetCurve(preset, N);
  const terms: FourierTerm[] = [];

  // Compute DFT for frequencies -20 .. +20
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

  // Sort largest amplitude first so epicycles visually nest cleanly
  terms.sort((a, b) => b.amp - a.amp);
  FOURIER_CACHE.set(preset, terms);
  return terms;
}

// =========================================================================
// 3. HOPF FIBRATION (Stereographic Projection of 4D Hypersphere S^3 -> R^3)
// =========================================================================
export function hopfFiberPoint(
  eta: number, // torus latitude in (0, pi/2)
  phi: number, // base azimuth in [0, 2pi)
  xi: number,  // fiber angle in [0, 2pi)
  rot4D: number
): [number, number, number] {
  // Point on S^3 subset C^2: (z1, z2) = (cos(eta) e^{i xi1}, sin(eta) e^{i xi2})
  const xi1 = xi;
  const xi2 = xi + phi;
  const cEta = Math.cos(eta);
  const sEta = Math.sin(eta);

  let x1 = cEta * Math.cos(xi1);
  let x2 = cEta * Math.sin(xi1);
  let x3 = sEta * Math.cos(xi2);
  let x4 = sEta * Math.sin(xi2);

  // Smooth 4D Clifford rotation in (x1, x4) and (x2, x3) planes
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

  // Stereographic projection from north pole (0,0,0,1) onto R^3
  const denom = Math.max(0.28, 1.0 - x4);
  const scale = 1.45 / denom;
  return [x1 * scale, x3 * scale, x2 * scale];
}

// =========================================================================
// 4. GOLDEN ANGLE & JULIA PRESETS
// =========================================================================
export const GOLDEN_ANGLE_DEG = 137.50776405003785;

export const JULIA_PRESETS: Array<{ name: string; re: number; im: number }> = [
  { name: '용의 나선', re: -0.8, im: 0.156 },
  { name: '두아디 토끼', re: -0.123, im: 0.745 },
  { name: '산호 은하', re: -0.4, im: 0.6 },
  { name: '황금 덴드라이트', re: 0.285, im: 0.01 },
];

export const CHLADNI_PRESETS: Array<{ label: string; n: number; m: number }> = [
  { label: '(3, 5) 꽃잎', n: 3, m: 5 },
  { label: '(2, 7) 별자리', n: 2, m: 7 },
  { label: '(4, 9) 만다라', n: 4, m: 9 },
  { label: '(5, 8) 격자', n: 5, m: 8 },
];

// =========================================================================
// 5. FORMULA CATALOG (KaTeX LaTeX + Korean Geometric Meaning)
// =========================================================================
export const FORMULA_CATALOG: Record<FormulaMode, FormulaMeta> = {
  zeta: {
    id: 'zeta',
    shortKey: '1',
    tabLabel: '리만 제타 ζ(s)',
    title: 'Riemann Zeta Critical Line',
    accentHex: '#00F2FE',
    latex: String.raw`\zeta\!\left(\tfrac{1}{2} + it\right) = \sum_{n=1}^{\infty} \frac{1}{n^{1/2 + it}}, \quad \zeta(s_k) = 0`,
    meaning:
      '임계선 Re(s) = 1/2 위에서 t가 증가하면 복소평면에 거대한 나선 궤적이 그려집니다. 궤적이 정확히 원점 (0, 0)을 관통하는 순간(비자명 영점) 소수(Prime)의 공명 파동(Ripple)과 배음 화음이 울려 퍼집니다.',
  },
  euler: {
    id: 'euler',
    shortKey: '2',
    tabLabel: '오일러 급수 eⁱᵖ',
    title: 'Euler Identity · Taylor Series',
    accentHex: '#FF2A85',
    latex: String.raw`e^{ix} = \sum_{k=0}^{n} \frac{(ix)^k}{k!} \;\xrightarrow{\;x = \pi\;}\; -1`,
    meaning:
      '허수 단위 i를 곱할 때마다 벡터가 반시계 방향으로 정확히 90°씩 회전합니다. 차수 n이 커질수록 분모 k!의 폭발적 성장으로 벡터가 소용돌이치며 줄어들어, 마침내 단위원 위의 (−1, 0)에 완벽히 수렴합니다.',
  },
  lorenz: {
    id: 'lorenz',
    shortKey: '3',
    tabLabel: '로렌츠 끌개',
    title: 'Lorenz Chaotic Attractor · 50K GPU',
    accentHex: '#7C5CFF',
    latex: String.raw`\dot{x} = \sigma(y - x), \quad \dot{y} = x(\rho - z) - y, \quad \dot{z} = xy - \beta z`,
    meaning:
      '50,000개의 GPU 파티클이 나비 날개 형태의 이상한 끌개(Strange Attractor) 위를 영원히 겹치지 않고 흐릅니다. 속도와 곡률이 급변하는 중심 전이 구간에서 색온도가 마젠타로 달아오르며 필터와 리버브가 열립니다.',
  },
  fourier: {
    id: 'fourier',
    shortKey: '4',
    tabLabel: '푸리에 주전원',
    title: 'Fourier Epicycles · Harmonic Synthesis',
    accentHex: '#38BDF8',
    latex: String.raw`f(t) = \sum_{k=-N}^{N} c_k \, e^{i k t}, \quad c_k = \frac{1}{2\pi}\int_{0}^{2\pi} f(t)e^{-ikt}\,dt`,
    meaning:
      '아무리 복잡한 닫힌 곡선이라도 서로 다른 속도로 회전하는 순수한 원(주전원)들의 합으로 분해할 수 있습니다. 차수 N을 늘릴수록 회전 벡터들이 정교하게 맞물려 하트·별·사각형을 완벽히 그려냅니다.',
  },
  phyllotaxis: {
    id: 'phyllotaxis',
    shortKey: '5',
    tabLabel: '황금각 나선',
    title: 'Golden Angle Phyllotaxis · 137.508°',
    accentHex: '#F59E0B',
    latex: String.raw`r_n = c\sqrt{n}, \quad \theta_n = n \cdot \frac{2\pi}{\phi^2} \approx n \cdot 137.5078^\circ`,
    meaning:
      '해바라기 씨앗과 솔방울이 공간을 가장 효율적으로 채우는 황금각(137.508°) 배열입니다. 각도를 단 0.2°만 어긋나게 조절해도 완벽했던 피보나치 나선(21, 34, 55, 89개)이 순식간에 직선 살로 무너집니다.',
  },
  fractal: {
    id: 'fractal',
    shortKey: '6',
    tabLabel: '줄리아·만델브로트',
    title: 'Julia & Mandelbrot GPU Fractal',
    accentHex: '#EC4899',
    latex: String.raw`z_{n+1} = z_n^2 + c, \quad \mathcal{M} = \left\{c \in \mathbb{C} : \sup_n |z_n| < \infty\right\}`,
    meaning:
      '단 두 글자의 점화식 z² + c를 복소평면 픽셀마다 GPU 셰이더로 수백 번 반복하면, 무한히 확대해도 자기유사 구조가 끝없이 펼쳐지는 프랙탈 우주 경계가 탄생합니다. 드래그로 이동하고 스크롤로 줌인해 보세요.',
  },
  hopf: {
    id: 'hopf',
    shortKey: '7',
    tabLabel: '4D 호프 파이버',
    title: 'Hopf Fibration · 4D Sphere S³ → S²',
    accentHex: '#A78BFA',
    latex: String.raw`\pi(z_1, z_2) = \left(2 z_1 \bar{z}_2,\; |z_1|^2 - |z_2|^2\right) \in S^2`,
    meaning:
      '4차원 초구(S³)를 3차원 공간에 입체사영하면, 서로 단 한 번도 겹치지 않으면서 고리처럼 맞물린 수많은 원(빌라소 원)들이 중첩된 도넛(토러스) 껍질을 이룹니다. 4D 회전으로 초구가 뒤집히는 경이를 관찰하세요.',
  },
  chladni: {
    id: 'chladni',
    shortKey: '8',
    tabLabel: '클라드니 공명',
    title: 'Chladni Acoustic Standing Waves · 36K',
    accentHex: '#2DD4BF',
    latex: String.raw`\cos(n\pi x)\cos(m\pi y) - \cos(m\pi x)\cos(n\pi y) = 0`,
    meaning:
      '금속판이 특정 고유진동수 (n, m)로 공명할 때 36,000개의 빛 입자가 진동이 0인 마디선(Nodal Line)으로 스스로 모여 기하학적 만다라를 형성합니다. 소리가 눈에 보이는 결정 구조로 바뀌는 물리-수학의 정수입니다.',
  },
};
