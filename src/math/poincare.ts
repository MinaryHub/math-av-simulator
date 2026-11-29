// =========================================================================
// HENRI POINCARÉ — TWO WORLDS
//   18. Poincaré disk model of the hyperbolic plane, tiled by regular {p,q}
//   19. Poincaré first-return map (surface of section) of Hénon–Heiles
// =========================================================================

// -------------------------------------------------------------------------
// 18. HYPERBOLIC {p,q} TILING GEOMETRY
// -------------------------------------------------------------------------

/** Regular p-gons, q meeting at each vertex, tile H² exactly when 1/p + 1/q < 1/2. */
export function isHyperbolicPQ(p: number, q: number): boolean {
  return (p - 2) * (q - 2) > 4;
}

/** Nudges q upward until {p,q} is hyperbolic (p, q ∈ [3, 12]). */
export function clampHyperbolicPQ(p: number, q: number): [number, number] {
  let pp = Math.max(3, Math.min(12, Math.round(p)));
  let qq = Math.max(3, Math.min(12, Math.round(q)));
  while (!isHyperbolicPQ(pp, qq)) {
    if (qq < 12) qq++;
    else pp++;
  }
  return [pp, qq];
}

export interface PQGeometry {
  /** Euclidean distance from origin to the centre of the edge-geodesic circle */
  d: number;
  /** Euclidean radius of the edge-geodesic circle (orthogonal to ∂𝔻: d² = 1 + r²) */
  r: number;
  /** Interior angle of each p-gon (2π/q) in degrees */
  interiorDeg: number;
  /** Hyperbolic area of one tile, Gauss–Bonnet: (p − 2)π − 2πp/q  (in units of π) */
  areaOverPi: number;
  /** Hyperbolic distance from a tile centre to the centre of its neighbour */
  centreSpacing: number;
}

/**
 * Fundamental Schwarz triangle (π/p, π/q, π/2) with its π/p vertex at the origin.
 * Its third side is the geodesic circle |z − d| = r, which meets the real axis at a
 * right angle and the ray arg z = π/p at angle π/q:  d·sin(π/p) = r·cos(π/q).
 */
export function pqGeometry(p: number, q: number): PQGeometry {
  const sp = Math.sin(Math.PI / p);
  const cq = Math.cos(Math.PI / q);
  const denom = Math.max(1e-6, cq * cq - sp * sp);
  const d = Math.sqrt((cq * cq) / denom);
  const r = Math.sqrt((sp * sp) / denom);
  // Neighbouring tile centre = inversion of 0 in the edge circle = 1/d
  const nb = 1 / d;
  return {
    d,
    r,
    interiorDeg: 360 / q,
    areaOverPi: p - 2 - (2 * p) / q,
    centreSpacing: 2 * Math.atanh(nb),
  };
}

export const POINCARE_PRESETS: Array<{ p: number; q: number }> = [
  { p: 7, q: 3 },
  { p: 5, q: 4 },
  { p: 4, q: 5 },
  { p: 6, q: 4 },
  { p: 3, q: 8 },
  { p: 8, q: 3 },
];

// -------------------------------------------------------------------------
// 19. HÉNON–HEILES HAMILTONIAN & POINCARÉ SURFACE OF SECTION
//     H = ½(pₓ² + p_y²) + ½(x² + y²) + x²y − y³/3,   Σ = {x = 0, pₓ > 0}
// -------------------------------------------------------------------------

export interface HHState {
  x: number;
  y: number;
  px: number;
  py: number;
}

/** Bounded motion is guaranteed below the saddle energy E = 1/6. */
export const HH_ESCAPE_ENERGY = 1 / 6;

export function hhEnergy(s: HHState): number {
  return (
    0.5 * (s.px * s.px + s.py * s.py) +
    0.5 * (s.x * s.x + s.y * s.y) +
    s.x * s.x * s.y -
    (s.y * s.y * s.y) / 3
  );
}

// 4th-order Yoshida symplectic coefficients (energy error stays bounded forever)
const CBRT2 = Math.cbrt(2);
const Y_W1 = 1 / (2 - CBRT2);
const Y_W0 = -CBRT2 / (2 - CBRT2);
const Y_C = [Y_W1 / 2, (Y_W0 + Y_W1) / 2, (Y_W0 + Y_W1) / 2, Y_W1 / 2];
const Y_D = [Y_W1, Y_W0, Y_W1];

export function stepHenonHeiles(s: HHState, h: number): void {
  for (let k = 0; k < 4; k++) {
    s.x += Y_C[k] * h * s.px;
    s.y += Y_C[k] * h * s.py;
    if (k < 3) {
      const ax = -s.x - 2 * s.x * s.y;
      const ay = -s.y - s.x * s.x + s.y * s.y;
      s.px += Y_D[k] * h * ax;
      s.py += Y_D[k] * h * ay;
    }
  }
}

/** p_y half-width of the zero-velocity (pₓ = 0) boundary on Σ at height y, or NaN. */
export function hhSectionHalfWidth(E: number, y: number): number {
  const v = 2 * E - y * y + (2 * y * y * y) / 3;
  return v >= 0 ? Math.sqrt(v) : NaN;
}

/** Real roots of y² − 2y³/3 = 2E bracketing the accessible y-interval on Σ. */
export function hhSectionYRange(E: number): [number, number] {
  const f = (y: number) => y * y - (2 * y * y * y) / 3 - 2 * E;
  const bisect = (lo: number, hi: number) => {
    for (let i = 0; i < 60; i++) {
      const mid = 0.5 * (lo + hi);
      if (f(lo) * f(mid) <= 0) hi = mid;
      else lo = mid;
    }
    return 0.5 * (lo + hi);
  };
  return [bisect(-1.0, 0), bisect(0, 1.0)];
}

/** Closed zero-velocity curve on Σ as [y, p_y] pairs (counter-clockwise). */
export function hhSectionBoundary(E: number, samples: number): Array<[number, number]> {
  const [y0, y1] = hhSectionYRange(E);
  const upper: Array<[number, number]> = [];
  const lower: Array<[number, number]> = [];
  for (let i = 0; i <= samples; i++) {
    // cosine spacing packs samples near the turning points for a smooth outline
    const u = 0.5 - 0.5 * Math.cos((i / samples) * Math.PI);
    const y = y0 + (y1 - y0) * u;
    const w = hhSectionHalfWidth(E, y);
    const pw = Number.isFinite(w) ? w : 0;
    upper.push([y, pw]);
    lower.push([y, -pw]);
  }
  return [...lower, ...upper.reverse()];
}

/**
 * Deterministic low-discrepancy (R₂ sequence) seeds spread over the accessible
 * region of Σ, each launched with pₓ > 0 so every orbit begins on the section.
 */
export function seedHenonHeilesOrbits(E: number, count: number): HHState[] {
  const [y0, y1] = hhSectionYRange(E);
  const g = 1.324717957244746; // plastic number
  const a1 = 1 / g;
  const a2 = 1 / (g * g);
  const out: HHState[] = [];
  for (let i = 0; i < count; i++) {
    const u = (0.5 + a1 * (i + 1)) % 1;
    const v = (0.5 + a2 * (i + 1)) % 1;
    const y = y0 + (y1 - y0) * (0.05 + 0.9 * u);
    const w = hhSectionHalfWidth(E, y);
    const py = (2 * v - 1) * 0.9 * (Number.isFinite(w) ? w : 0);
    const px2 = 2 * E - py * py - y * y + (2 * y * y * y) / 3;
    out.push({ x: 0, y, px: Math.sqrt(Math.max(0, px2)), py });
  }
  return out;
}

export const HH_ENERGY_PRESETS: Array<{ e: number; key: 'regular' | 'mixed' | 'chaos' }> = [
  { e: 1 / 12, key: 'regular' },
  { e: 1 / 8, key: 'mixed' },
  { e: 0.1655, key: 'chaos' },
];
