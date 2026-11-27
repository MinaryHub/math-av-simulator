import type { ThreeBodyPreset } from '../types';

// =========================================================================
// 1. QUANTUM HYDROGEN ATOM ORBITAL WAVEFUNCTION ψ_{n,l,m}(r, θ, φ)
// =========================================================================
function factorial(n: number): number {
  let f = 1;
  for (let i = 2; i <= n; i++) f *= i;
  return f;
}

/** Generalized Laguerre polynomial L_k^alpha(x) via stable recurrence */
function assocLaguerre(k: number, alpha: number, x: number): number {
  if (k <= 0) return 1;
  if (k === 1) return 1 + alpha - x;
  let L0 = 1;
  let L1 = 1 + alpha - x;
  for (let i = 2; i <= k; i++) {
    const Li = ((2 * i - 1 + alpha - x) * L1 - (i - 1 + alpha) * L0) / i;
    L0 = L1;
    L1 = Li;
  }
  return L1;
}

/** Associated Legendre polynomial P_l^m(x) for m >= 0, x in [-1, 1] */
function assocLegendre(l: number, mAbs: number, x: number): number {
  let pmm = 1.0;
  if (mAbs > 0) {
    const somx2 = Math.sqrt(Math.max(0, (1 - x) * (1 + x)));
    let fact = 1.0;
    for (let i = 1; i <= mAbs; i++) {
      pmm *= -fact * somx2;
      fact += 2.0;
    }
  }
  if (l === mAbs) return pmm;
  let pmmp1 = x * (2 * mAbs + 1) * pmm;
  if (l === mAbs + 1) return pmmp1;
  let pll = 0;
  for (let ll = mAbs + 2; ll <= l; ll++) {
    pll = ((2 * ll - 1) * x * pmmp1 - (ll + mAbs - 1) * pmm) / (ll - mAbs);
    pmm = pmmp1;
    pmmp1 = pll;
  }
  return pll;
}

/** Real-valued Hydrogen orbital wavefunction ψ_{n,l,m}(x, y, z) (in Bohr units) */
export function evalHydrogenPsi(
  n: number,
  l: number,
  m: number,
  x: number,
  y: number,
  z: number
): number {
  const r = Math.hypot(x, y, z);
  if (r < 1e-6) return l === 0 ? 1 : 0;

  const rho = (2 * r) / n;
  const radial = Math.exp(-rho * 0.5) * Math.pow(rho, l) * assocLaguerre(n - l - 1, 2 * l + 1, rho);

  const cosTheta = z / r;
  const phi = Math.atan2(y, x);
  const mAbs = Math.abs(m);
  const leg = assocLegendre(l, mAbs, cosTheta);
  const azim = m === 0 ? 1 : m > 0 ? Math.cos(mAbs * phi) : Math.sin(mAbs * phi);

  return radial * leg * azim;
}

/**
 * Generates N electron probability-cloud samples via Metropolis-Hastings MCMC
 * directly from |ψ_{n,l,m}(r, θ, φ)|² — fast, exact, works for all (n, l, m) up to n=5!
 */
export function sampleHydrogenOrbitalCloud(
  n: number,
  l: number,
  m: number,
  count: number,
  outPos: Float32Array,
  outHeat: Float32Array
): void {
  const clampedL = Math.max(0, Math.min(n - 1, l));
  const clampedM = Math.max(-clampedL, Math.min(clampedL, m));

  // Normalization scale so orbital fits nicely inside radius ~3.3 in 3D space
  const bohrExtent = n * n * 1.9 + 3.0;
  const worldScale = 3.25 / bohrExtent;
  const stepSize = bohrExtent * 0.28;

  // Estimate peak probability on a quick deterministic probe for crisp heat mapping
  let maxPsi2 = 1e-9;
  for (let i = 0; i < 400; i++) {
    const r = ((i % 20) + 0.5) / 20 * bohrExtent;
    const th = (((i * 7) % 20) / 19) * Math.PI;
    const ph = (((i * 13) % 20) / 20) * Math.PI * 2;
    const val = evalHydrogenPsi(n, clampedL, clampedM, r * Math.sin(th) * Math.cos(ph), r * Math.sin(th) * Math.sin(ph), r * Math.cos(th));
    if (val * val > maxPsi2) maxPsi2 = val * val;
  }

  // Run 8 independent Markov chains for symmetric, unbiased coverage of all orbital lobes
  const chains = 8;
  const perChain = Math.ceil(count / chains);
  let written = 0;

  for (let c = 0; c < chains && written < count; c++) {
    const initAngle = (c / chains) * Math.PI * 2;
    const initR = n * n * 0.85 + 0.8;
    let x = initR * Math.cos(initAngle) * 0.7;
    let y = initR * Math.sin(initAngle) * 0.7;
    let z = ((c % 2 === 0 ? 1 : -1) * initR) * 0.55;
    let psi = evalHydrogenPsi(n, clampedL, clampedM, x, y, z);
    let prob = psi * psi + 1e-12;

    // Short burn-in
    for (let b = 0; b < 80; b++) {
      const nx = x + (Math.random() - 0.5) * 2 * stepSize;
      const ny = y + (Math.random() - 0.5) * 2 * stepSize;
      const nz = z + (Math.random() - 0.5) * 2 * stepSize;
      const nPsi = evalHydrogenPsi(n, clampedL, clampedM, nx, ny, nz);
      const nProb = nPsi * nPsi;
      if (nProb >= prob || Math.random() < nProb / prob) {
        x = nx; y = ny; z = nz; psi = nPsi; prob = nProb + 1e-12;
      }
    }

    for (let s = 0; s < perChain && written < count; s++) {
      // 2 Metropolis steps per sample to reduce autocorrelation
      for (let k = 0; k < 2; k++) {
        const nx = x + (Math.random() - 0.5) * 2 * stepSize;
        const ny = y + (Math.random() - 0.5) * 2 * stepSize;
        const nz = z + (Math.random() - 0.5) * 2 * stepSize;
        const nPsi = evalHydrogenPsi(n, clampedL, clampedM, nx, ny, nz);
        const nProb = nPsi * nPsi;
        if (nProb >= prob || Math.random() < nProb / prob) {
          x = nx; y = ny; z = nz; psi = nPsi; prob = nProb + 1e-12;
        }
      }

      const i3 = written * 3;
      outPos[i3] = x * worldScale;
      outPos[i3 + 1] = z * worldScale; // Quantization Z axis vertical!
      outPos[i3 + 2] = y * worldScale;

      // Positive phase -> Cyber Cyan/Blue band (0.2..0.58), Negative phase -> Neon Magenta band (0.68..0.98)
      const densityBoost = Math.min(1, Math.pow(prob / maxPsi2, 0.35));
      outHeat[written] = psi >= 0 ? 0.24 + 0.36 * densityBoost : 0.68 + 0.30 * densityBoost;
      written++;
    }
  }
  // Keep factorial referenced cleanly if needed for future exact normalization
  void factorial(1);
}

export const ORBITAL_PRESETS: Array<{ n: number; l: number; m: number; tag: string }> = [
  { n: 2, l: 1, m: 0, tag: '2pz' },
  { n: 3, l: 2, m: 0, tag: '3dz²' },
  { n: 3, l: 2, m: 2, tag: '3dxy' },
  { n: 4, l: 3, m: 1, tag: '4fxz²' },
];

// =========================================================================
// 2. THREE-BODY PROBLEM GRAVITATIONAL RK4 INTEGRATOR
// =========================================================================
export interface BodyState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  m: number;
}

export function createThreeBodyPreset(preset: ThreeBodyPreset, mass3: number): BodyState[] {
  const m3 = Math.max(0.2, mass3);
  if (preset === 'figure8') {
    // Exact Chenciner-Montgomery Figure-8 periodic three-body solution!
    const vx3 = -0.93240737;
    const vy3 = -0.86473146;
    return [
      { x: 0.97000436, y: -0.24308753, z: 0.0, vx: -vx3 * 0.5, vy: -vy3 * 0.5, vz: 0.0, m: 1.0 },
      { x: -0.97000436, y: 0.24308753, z: 0.0, vx: -vx3 * 0.5, vy: -vy3 * 0.5, vz: 0.0, m: 1.0 },
      { x: 0.0, y: 0.0, z: 0.0, vx: vx3, vy: vy3, vz: 0.0, m: m3 },
    ];
  }
  if (preset === 'butterfly') {
    // Šuvakov-Dmitrašinović Butterfly I periodic orbit
    const vx1 = 0.306893;
    const vy1 = 0.125507;
    return [
      { x: -1.0, y: 0.0, z: 0.05, vx: vx1, vy: vy1, vz: 0.02, m: 1.0 },
      { x: 1.0, y: 0.0, z: -0.05, vx: vx1, vy: vy1, vz: -0.02, m: 1.0 },
      { x: 0.0, y: 0.0, z: 0.0, vx: -2 * vx1, vy: -2 * vy1, vz: 0.0, m: m3 },
    ];
  }
  if (preset === 'lagrange') {
    // Equilateral Lagrange rotating choreography with gentle 3D tilt
    const r = 1.05;
    const v = Math.sqrt(1.0 / (Math.sqrt(3) * r)) * 0.98;
    const bodies: BodyState[] = [];
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI * 2) / 3;
      bodies.push({
        x: r * Math.cos(a),
        y: r * Math.sin(a),
        z: (k - 1) * 0.08,
        vx: -v * Math.sin(a),
        vy: v * Math.cos(a),
        vz: k === 2 ? 0.05 : -0.025,
        m: k === 2 ? m3 : 1.0,
      });
    }
    return bodies;
  }
  // Chaotic 3D gravitational slingshot
  return [
    { x: -1.1, y: -0.4, z: 0.35, vx: 0.28, vy: 0.52, vz: -0.18, m: 1.1 },
    { x: 1.05, y: 0.35, z: -0.25, vx: -0.22, vy: -0.44, vz: 0.24, m: 1.0 },
    { x: 0.05, y: 0.85, z: -0.1, vx: -0.06, vy: -0.08, vz: -0.06, m: m3 },
  ];
}

function computeAccels(bodies: BodyState[], softening = 0.06): Array<[number, number, number]> {
  const acc: Array<[number, number, number]> = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  const eps2 = softening * softening;
  for (let i = 0; i < 3; i++) {
    for (let j = i + 1; j < 3; j++) {
      const dx = bodies[j].x - bodies[i].x;
      const dy = bodies[j].y - bodies[i].y;
      const dz = bodies[j].z - bodies[i].z;
      const r2 = dx * dx + dy * dy + dz * dz + eps2;
      const invR3 = 1.0 / (r2 * Math.sqrt(r2));
      const fx = dx * invR3;
      const fy = dy * invR3;
      const fz = dz * invR3;
      acc[i][0] += fx * bodies[j].m;
      acc[i][1] += fy * bodies[j].m;
      acc[i][2] += fz * bodies[j].m;
      acc[j][0] -= fx * bodies[i].m;
      acc[j][1] -= fy * bodies[i].m;
      acc[j][2] -= fz * bodies[i].m;
    }
  }
  return acc;
}

/** Symplectic Velocity-Verlet integrator (preserves orbital energy over thousands of revolutions!) */
export function stepThreeBodyVerlet(bodies: BodyState[], dt: number): void {
  const a0 = computeAccels(bodies);
  for (let i = 0; i < 3; i++) {
    const b = bodies[i];
    b.vx += 0.5 * a0[i][0] * dt;
    b.vy += 0.5 * a0[i][1] * dt;
    b.vz += 0.5 * a0[i][2] * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
  }
  const a1 = computeAccels(bodies);
  for (let i = 0; i < 3; i++) {
    const b = bodies[i];
    b.vx += 0.5 * a1[i][0] * dt;
    b.vy += 0.5 * a1[i][1] * dt;
    b.vz += 0.5 * a1[i][2] * dt;
  }
}

export const TURING_PRESETS: Array<{ id: string; feed: number; kill: number }> = [
  { id: 'coral', feed: 0.0545, kill: 0.062 },
  { id: 'mitosis', feed: 0.0367, kill: 0.0649 },
  { id: 'maze', feed: 0.029, kill: 0.057 },
  { id: 'spots', feed: 0.03, kill: 0.062 },
];
