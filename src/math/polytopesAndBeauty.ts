import type { FormulaMode, PolytopeType } from '../types';
import type { FourierTerm } from './formulas';

// =========================================================================
// 1. 4D REGULAR POLYTOPES (TESSERACT 8-CELL, 16-CELL, 24-CELL)
// =========================================================================
export type Vec4 = [number, number, number, number];

export interface PolytopeData {
  vertices: Vec4[];
  edges: Array<[number, number]>;
}

const POLYTOPE_CACHE: Partial<Record<PolytopeType, PolytopeData>> = {};

export function getPolytopeData(type: PolytopeType): PolytopeData {
  const cached = POLYTOPE_CACHE[type];
  if (cached) return cached;

  const vertices: Vec4[] = [];
  const edges: Array<[number, number]> = [];

  if (type === 'tesseract') {
    // 16 vertices {±1}^4, 32 edges (Hamming distance 1, Euclidean dist = 2)
    for (let i = 0; i < 16; i++) {
      vertices.push([
        i & 1 ? 1 : -1,
        i & 2 ? 1 : -1,
        i & 4 ? 1 : -1,
        i & 8 ? 1 : -1,
      ]);
    }
    for (let i = 0; i < 16; i++) {
      for (let bit = 0; bit < 4; bit++) {
        const j = i ^ (1 << bit);
        if (j > i) edges.push([i, j]);
      }
    }
  } else if (type === '16cell') {
    // 8 vertices ±e_k (scaled by 1.45), 24 edges (all non-opposite pairs)
    const s = 1.45;
    vertices.push(
      [s, 0, 0, 0],
      [-s, 0, 0, 0],
      [0, s, 0, 0],
      [0, -s, 0, 0],
      [0, 0, s, 0],
      [0, 0, -s, 0],
      [0, 0, 0, s],
      [0, 0, 0, -s]
    );
    for (let i = 0; i < 8; i++) {
      for (let j = i + 1; j < 8; j++) {
        if (Math.floor(i / 2) !== Math.floor(j / 2)) {
          edges.push([i, j]);
        }
      }
    }
  } else {
    // 24-Cell (Self-dual 4D jewel!): 24 vertices = permutations of (±1, ±1, 0, 0), 96 edges (dist = sqrt(2))
    const coords = [0, 1, 2, 3];
    for (let a = 0; a < 4; a++) {
      for (let b = a + 1; b < 4; b++) {
        for (const sa of [-1, 1]) {
          for (const sb of [-1, 1]) {
            const v: Vec4 = [0, 0, 0, 0];
            v[coords[a]] = sa;
            v[coords[b]] = sb;
            vertices.push(v);
          }
        }
      }
    }
    for (let i = 0; i < vertices.length; i++) {
      for (let j = i + 1; j < vertices.length; j++) {
        const dx = vertices[i][0] - vertices[j][0];
        const dy = vertices[i][1] - vertices[j][1];
        const dz = vertices[i][2] - vertices[j][2];
        const dw = vertices[i][3] - vertices[j][3];
        const d2 = dx * dx + dy * dy + dz * dz + dw * dw;
        if (Math.abs(d2 - 2.0) < 0.05) {
          edges.push([i, j]);
        }
      }
    }
  }

  const data = { vertices, edges };
  POLYTOPE_CACHE[type] = data;
  return data;
}

/**
 * Applies SO(4) Clifford double rotation in orthogonal planes (XW, YZ) + gentle ZW precession,
 * then stereographically projects R^4 -> R^3 returning [x3, y3, z3, wNorm].
 */
export function rotateAndProject4D(
  v: Vec4,
  aXW: number,
  aYZ: number,
  aZW: number,
  camW = 3.15,
  scale = 2.65
): [number, number, number, number] {
  let [x, y, z, w] = v;

  // XW plane rotation
  const cxw = Math.cos(aXW);
  const sxw = Math.sin(aXW);
  const x1 = x * cxw - w * sxw;
  const w1 = x * sxw + w * cxw;
  x = x1;
  w = w1;

  // YZ orthogonal plane rotation (Clifford isoclinic motion!)
  const cyz = Math.cos(aYZ);
  const syz = Math.sin(aYZ);
  const y1 = y * cyz - z * syz;
  const z1 = y * syz + z * cyz;
  y = y1;
  z = z1;

  // Subtle ZW precession for rich 3D parallax
  const czw = Math.cos(aZW);
  const szw = Math.sin(aZW);
  const z2 = z * czw - w * szw;
  const w2 = z * szw + w * czw;
  z = z2;
  w = w2;

  const denom = Math.max(0.55, camW - w);
  const persp = scale / denom;
  const wNorm = Math.max(0, Math.min(1, (w + 1.65) / 3.3));
  return [x * persp, y * persp, z * persp, wNorm];
}

// =========================================================================
// 2. DRAW-TO-FOURIER: ARC-LENGTH RESAMPLING & EXACT COMPLEX DFT
// =========================================================================
export function computeCustomFourierCoeffs(
  rawPoints: Array<[number, number]>,
  sampleCount = 128
): FourierTerm[] {
  if (rawPoints.length < 4) return [];

  // Close the loop smoothly back toward start so epicycles draw a seamless contour
  const pts = [...rawPoints, rawPoints[0]];
  const cumLen: number[] = [0];
  let totalLen = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    totalLen += d;
    cumLen.push(totalLen);
  }
  if (totalLen < 1e-4) return [];

  // Resample at uniform arc-length intervals
  const resampled: Array<[number, number]> = [];
  let seg = 0;
  for (let i = 0; i < sampleCount; i++) {
    const target = (i / sampleCount) * totalLen;
    while (seg < cumLen.length - 2 && cumLen[seg + 1] < target) seg++;
    const l0 = cumLen[seg];
    const l1 = cumLen[seg + 1];
    const t = l1 > l0 ? (target - l0) / (l1 - l0) : 0;
    const x = pts[seg][0] + (pts[seg + 1][0] - pts[seg][0]) * t;
    const y = pts[seg][1] + (pts[seg + 1][1] - pts[seg][1]) * t;
    resampled.push([x, y]);
  }

  // Center and normalize radius to ~2.1 world units
  let meanX = 0;
  let meanY = 0;
  for (const [x, y] of resampled) {
    meanX += x;
    meanY += y;
  }
  meanX /= sampleCount;
  meanY /= sampleCount;

  let maxR = 1e-4;
  for (const [x, y] of resampled) {
    maxR = Math.max(maxR, Math.hypot(x - meanX, y - meanY));
  }
  const normScale = 2.15 / maxR;

  const centered: Array<[number, number]> = resampled.map(([x, y]) => [
    (x - meanX) * normScale,
    (y - meanY) * normScale,
  ]);

  // Complex DFT: c_k = (1/N) * sum_{n=0}^{N-1} z_n * e^{-i 2π k n / N}
  const half = Math.floor(sampleCount / 2);
  const coeffs: FourierTerm[] = [];
  for (let k = -half + 1; k <= half; k++) {
    let re = 0;
    let im = 0;
    for (let n = 0; n < sampleCount; n++) {
      const phi = (-2 * Math.PI * k * n) / sampleCount;
      const c = Math.cos(phi);
      const s = Math.sin(phi);
      const [x, y] = centered[n];
      re += x * c - y * s;
      im += x * s + y * c;
    }
    re /= sampleCount;
    im /= sampleCount;
    const amp = Math.hypot(re, im);
    if (amp > 0.002) {
      coeffs.push({ freq: k, amp, phase: Math.atan2(im, re) });
    }
  }
  coeffs.sort((a, b) => b.amp - a.amp);
  return coeffs;
}

// =========================================================================
// 3. INTERACTIVE FORMULA SYMBOL <-> PARAMETER HIGHLIGHT HINTS
// =========================================================================
export interface TermHint {
  symbol: string;
  controlId: string;
  en: string;
  ko: string;
}

export const FORMULA_TERM_HINTS: Partial<Record<FormulaMode, TermHint[]>> = {
  zeta: [
    { symbol: 't', controlId: 'slider-zeta-t', en: 'Imaginary height along critical line — zeros strike at 14.13, 21.02, 25.01…', ko: '임계선 위 허수 높이 — 14.13, 21.02, 25.01…에서 영점 관통' },
    { symbol: 'z-depth', controlId: 'slider-zeta-depth', en: 'Extrudes t-time into the 3rd dimension as a luminous helix', ko: '시간 t를 3차원 깊이로 펼쳐 빛의 나선 터널로 시각화' },
  ],
  euler: [
    { symbol: 'n', controlId: 'slider-euler-n', en: 'Taylor polynomial order — each term rotates 90° and shrinks by k!', ko: '테일러 급수 차수 — 항이 늘 때마다 90° 회전하며 k!로 수렴' },
    { symbol: 'x', controlId: 'slider-euler-x', en: 'Target angle on the unit circle (π lands exactly on −1)', ko: '단위원 위의 목표 각도 (π에서 정확히 −1에 도달)' },
  ],
  lorenz: [
    { symbol: 'σ', controlId: 'slider-sigma', en: 'Prandtl number — fluid viscosity vs thermal diffusivity', ko: '프란틀 수 — 유체 점성과 열확산의 비율' },
    { symbol: 'ρ', controlId: 'slider-rho', en: 'Rayleigh number — controls chaos onset (classic chaos at 28)', ko: '레일리 수 — 카오스 발생 임계 제어 (28에서 대표적 나비 끌개)' },
    { symbol: 'β', controlId: 'slider-beta', en: 'Geometric aspect ratio of the convection roll', ko: '대류 셀의 기하학적 종횡비' },
  ],
  fourier: [
    { symbol: 'N', controlId: 'slider-fourier-terms', en: 'Number of rotating epicycles — more circles = sharper detail', ko: '회전 주전원 개수 — 많을수록 원본 윤곽을 정교하게 복원' },
  ],
  phyllotaxis: [
    { symbol: '137.508°', controlId: 'slider-phyllo-angle', en: 'Golden Angle (360°/φ²) — the most irrational angle for gapless packing', ko: '황금각 (360°/φ²) — 빈틈없는 자연 배열을 만드는 가장 무리수적인 각도' },
  ],
  fractal: [
    { symbol: 'Re(c)', controlId: 'slider-fractal-cre', en: 'Real part of Julia seed c — sweeps across Mandelbrot bays', ko: '줄리아 상수 c의 실수부 — 만델브로 경계를 따라 형태 변이' },
    { symbol: 'Im(c)', controlId: 'slider-fractal-cim', en: 'Imaginary part of c — twists spirals into Cantor dust', ko: '줄리아 상수 c의 허수부 — 나선을 칸토어 먼지로 분해·결합' },
  ],
  chladni: [
    { symbol: 'n', controlId: 'slider-chladni-n', en: 'Horizontal standing-wave mode count across the vibrating plate', ko: '진동판 가로 방향 정상파 마디 차수' },
    { symbol: 'm', controlId: 'slider-chladni-m', en: 'Vertical standing-wave mode count creating mandala interference', ko: '진동판 세로 방향 정상파 마디 차수' },
  ],
  orbital: [
    { symbol: 'n', controlId: 'slider-orb-n', en: 'Principal quantum number — sets energy shell E_n = −13.6/n² eV', ko: '주양자수 — 전자 껍질 크기와 에너지 준위 결정' },
    { symbol: 'ℓ', controlId: 'slider-orb-l', en: 'Angular momentum — shapes s (sphere), p (dumbbell), d (clover), f', ko: '방위양자수 — s(구)·p(아령)·d(네잎)·f 오비탈 모양 결정' },
    { symbol: 'm', controlId: 'slider-orb-m', en: 'Magnetic quantum number — spatial orientation & phase nodes', ko: '자기양자수 — 3차원 공간 배향과 파동 위상 노드 결정' },
  ],
  turing: [
    { symbol: 'F', controlId: 'slider-turing-feed', en: 'Chemical feed rate — replenishes substrate u across the canvas', ko: '화학 물질 공급률 — 기질 u의 보충 속도' },
    { symbol: 'k', controlId: 'slider-turing-kill', en: 'Chemical kill rate — shifts patterns from coral to mitosis & spots', ko: '화학 물질 소멸률 — 산호·세포분열·미로·점무늬로 상전이' },
  ],
  threebody: [
    { symbol: 'm₃', controlId: 'slider-tb-mass3', en: 'Star 3 mass — nudging by just +0.02 shatters eternity into chaos', ko: '3번 별 질량 — 단 0.02만 바꿔도 영원한 8자 궤도가 카오스로 붕괴' },
  ],
  blackhole: [
    { symbol: 'r_s', controlId: 'slider-bh-mass', en: 'Schwarzschild event horizon radius — photon sphere sits at 1.5 r_s', ko: '슈바르츠실트 사건의 지평선 반지름 (광자구는 1.5 r_s)' },
  ],
  mandelbulb: [
    { symbol: 'n', controlId: 'slider-bulb-power', en: 'Spherical fractal exponent — n=8 produces the iconic cosmic cathedral', ko: '3D 구면 프랙탈 차수 — n=8에서 대표적 우주 대성당 조각 출현' },
  ],
  poincare: [
    { symbol: '{p, q}', controlId: 'slider-poincare-p', en: 'Schläfli symbol — p-gons meeting q at every vertex (1/p + 1/q < 1/2)', ko: '슐레플리 기호 — 꼭짓점마다 q개의 정p각형이 만나는 쌍곡 타일링' },
  ],
  tesseract: [
    { symbol: 'SO(4)', controlId: 'slider-poly-xw', en: '4D XW-plane rotation turns inner and outer cells seamlessly inside-out', ko: '4차원 XW 평면 회전 — 안쪽과 바깥쪽 정육면체가 끊임없이 뒤집힘' },
  ],
  domain: [
    { symbol: 'p₀', controlId: 'slider-domain-px', en: 'Mobile complex pole — drag canvas to sculpt rainbow conformal vortices', ko: '이동 가능한 복소 극점 — 캔버스를 드래그해 무지개 소용돌이 조형' },
  ],
  limitset: [
    { symbol: 'Re t_a', controlId: 'slider-limit-re', en: '2cos(π/n) closes the pearls into rings of n: φ gives 5, √3 gives 6; at 2 the ends meet only in the limit', ko: '2cos(π/n)일 때 진주가 n개씩 고리로 닫힘 — φ는 5, √3은 6, 2에서는 극한에서만 만남' },
    { symbol: 'Im t_a', controlId: 'slider-limit-im', en: 'Adds a twist to a(z): rings open and chains of pearls curl into spirals', ko: 'a(z)에 비틀림을 더함 — 고리가 풀리고 진주 사슬이 나선으로 말림' },
  ],
};

// =========================================================================
// 4. SPLIT-SCREEN A | B COMPARISON SPECS
// =========================================================================
export interface SplitCompareSpec {
  leftEn: string;
  rightEn: string;
  leftKo: string;
  rightKo: string;
}

export const SPLIT_COMPARE_SPECS: Partial<Record<FormulaMode, SplitCompareSpec>> = {
  threebody: {
    leftEn: 'A · Order (m₃ = 1.00)',
    rightEn: 'B · Chaos (m₃ = 1.03)',
    leftKo: 'A · 영원한 질서 (m₃ = 1.00)',
    rightKo: 'B · 중력 카오스 (m₃ = 1.03)',
  },
  phyllotaxis: {
    leftEn: 'A · Golden Angle 137.508°',
    rightEn: 'B · Off by 0.2° (137.30°)',
    leftKo: 'A · 황금각 137.508° (완벽 배열)',
    rightKo: 'B · 0.2° 오차 137.30° (빈틈 발생)',
  },
  fractal: {
    leftEn: 'A · Mandelbrot Map',
    rightEn: 'B · Live Julia Set',
    leftKo: 'A · 만델브로 지도',
    rightKo: 'B · 실시간 줄리아 집합',
  },
  blackhole: {
    leftEn: 'A · Cyber Horizon',
    rightEn: 'B · Solar Gargantua',
    leftKo: 'A · 사이버 사건의 지평선',
    rightKo: 'B · 솔라 가르강튀아',
  },
  mandelbulb: {
    leftEn: 'A · Power n = 8',
    rightEn: 'B · Power n = 5 (Solar)',
    leftKo: 'A · 8차 대성당 (n = 8)',
    rightKo: 'B · 5차 산호 (n = 5 · Solar)',
  },
  poincare: {
    leftEn: 'A · {7, 3} Heptagons',
    rightEn: 'B · {5, 4} Pentagons',
    leftKo: 'A · {7, 3} 쌍곡 칠각형',
    rightKo: 'B · {5, 4} 쌍곡 오각형',
  },
  domain: {
    leftEn: 'A · Zeros & Poles',
    rightEn: 'B · Essential e^(1/z)',
    leftKo: 'A · 영점과 극점',
    rightKo: 'B · 본질적 특이점 e^(1/z)',
  },
  limitset: {
    leftEn: 'A · Current trace',
    rightEn: 'B · Crown ↔ Spiral',
    leftKo: 'A · 현재 대각합 t',
    rightKo: 'B · 왕관 ↔ 나선',
  },
  lorenz: {
    leftEn: 'A · Cyber Neon',
    rightEn: 'B · Solar Gold',
    leftKo: 'A · 사이버 네온',
    rightKo: 'B · 솔라 골드',
  },
};

export const POINCARE_PRESETS: Array<{ p: number; q: number; label: string }> = [
  { p: 7, q: 3, label: '{7, 3}' },
  { p: 5, q: 4, label: '{5, 4}' },
  { p: 8, q: 3, label: '{8, 3}' },
  { p: 6, q: 4, label: '{6, 4}' },
];
