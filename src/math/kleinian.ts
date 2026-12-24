// =========================================================================
// KLEINIAN LIMIT SETS · MASKIT'S SLICE ("Indra's Pearls")
//
//   G = <a, b>,   a = [ t_a  -i ]     b = [ 1  2 ]      a(z) = i t_a + 1/z
//                     [ -i    0 ],        [ 0  1 ],     b(z) = z + 2
//
// tr a = t_a, tr b = 2 and tr[a, b] = -2 for every complex t_a, so the whole
// family is steered by one complex number. The limit set Λ(G) is the set of
// all points where orbits of G accumulate.
// =========================================================================

export const LIMIT_TRACE_RE_RANGE: readonly [number, number] = [1.6, 2.0];
export const LIMIT_TRACE_IM_RANGE: readonly [number, number] = [0, 0.25];

/** Half-period of the extra translation that lifts the group from C to R³ (√3/2 → 60° between neighbouring spheres). */
export const LIMIT_BOX_Z = Math.sqrt(3) / 2;

export type LimitSetPresetId = 'golden' | 'crown' | 'apollonian' | 'spiral';

export const LIMIT_SET_PRESETS: Array<{ id: LimitSetPresetId; re: number; im: number }> = [
  { id: 'golden', re: (1 + Math.sqrt(5)) / 2, im: 0 }, // 2cos(π/5) = φ
  { id: 'crown', re: Math.sqrt(3), im: 0 }, //            2cos(π/6)
  { id: 'apollonian', re: 2, im: 0 }, //                  parabolic: a ring's two ends meet only in the limit
  { id: 'spiral', re: 1.93, im: 0.08 }, //                loxodromic: chains of pearls curl into spirals
];

/**
 * Below Maskit's boundary curve the group stops being discrete and pearls
 * collide. `2 − 0.29·Im^0.45` is a fit to the renderer's own clean region
 * (not the exact cusp curve), good for 0 < Im(t_a) ≤ 0.25. On the real axis
 * the picture stays clean all the way down, so only Im > 0 is constrained.
 */
export function clampMaskitTrace(re: number, im: number): [number, number] {
  const i = Math.max(LIMIT_TRACE_IM_RANGE[0], Math.min(LIMIT_TRACE_IM_RANGE[1], im));
  const lo = i < 0.0025 ? LIMIT_TRACE_RE_RANGE[0] : 2 - 0.29 * Math.pow(i, 0.45);
  return [Math.max(lo, Math.min(LIMIT_TRACE_RE_RANGE[1], re)), i];
}

const BREATH: Array<[number, number]> = [
  [Math.sqrt(3), 0],
  [1.9, 0],
  [2.0, 0],
  [1.98, 0.04],
  [1.93, 0.08],
  [1.91, 0.11],
  [1.96, 0.06],
  [2.0, 0],
  [1.82, 0],
  [(1 + Math.sqrt(5)) / 2, 0],
];

/** A closed loop through trace space that never leaves the discrete region. `u` is in turns. */
export function limitSetBreath(u: number): [number, number] {
  const n = BREATH.length;
  const x = (((u % 1) + 1) % 1) * n;
  const i = Math.floor(x) % n;
  const f = x - Math.floor(x);
  const e = f * f * (3 - 2 * f);
  const p = BREATH[i];
  const q = BREATH[(i + 1) % n];
  return clampMaskitTrace(p[0] + (q[0] - p[0]) * e, p[1] + (q[1] - p[1]) * e);
}

const INVERSE = [1, 0, 3, 2]; // a ↔ a⁻¹, b ↔ b⁻¹
export const GENERATOR_NAMES = ['a', 'A', 'b', 'B'] as const;

/** A random reduced word in G acting on one point: its orbit lands on Λ(G) and is played as melody. */
export class LimitSetWalk {
  private x = 0.31;
  private y = 0.77;
  private last = 0;
  public word = '';

  public step(re: number, im: number): { x: number; y: number } {
    let g = Math.floor(Math.random() * 4);
    if (g === INVERSE[this.last]) g = this.last;
    this.last = g;
    this.word = (this.word + GENERATOR_NAMES[g]).slice(-7);

    if (g === 2) this.x += 2;
    else if (g === 3) this.x -= 2;
    else {
      // i·t_a = −Im + i·Re;  a(z) = i t_a + 1/z,  a⁻¹(z) = 1/(z − i t_a)
      const px = g === 0 ? this.x : this.x + im;
      const py = g === 0 ? this.y : this.y - re;
      const d = Math.max(px * px + py * py, 1e-9);
      this.x = px / d + (g === 0 ? -im : 0);
      this.y = -py / d + (g === 0 ? re : 0);
    }
    if (Math.abs(this.x) > 5) this.x -= Math.sign(this.x) * 4; // stay near the origin (4 = b²)
    return { x: this.x, y: this.y };
  }
}
