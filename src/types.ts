export type FormulaMode =
  | 'zeta'
  | 'euler'
  | 'lorenz'
  | 'fourier'
  | 'phyllotaxis'
  | 'fractal'
  | 'hopf'
  | 'chladni'
  | 'klein'
  | 'lissajous'
  | 'superformula'
  | 'pendulum';

export type MusicalScale = 'lydian' | 'pentatonic';
export type FourierPreset = 'heart' | 'star' | 'infinity' | 'square';
export type FractalType = 'julia' | 'mandelbrot';

export interface ZeroEvent {
  idx: number;
  t: number;
}

export interface SimulatorParams {
  speed: number;
  paused: boolean;
  // 1. Riemann Zeta
  zetaT: number;
  zetaDepth3D: number;
  // 2. Euler Taylor Series
  eulerN: number;
  eulerX: number;
  eulerHeight3D: number;
  eulerAutoAnim: boolean;
  // 3. Lorenz Attractor
  sigma: number;
  rho: number;
  beta: number;
  lorenzAutoOrbit: boolean;
  // 4. Fourier Epicycles
  fourierTerms: number;
  fourierPreset: FourierPreset;
  fourierDepth3D: number;
  // 5. Golden Angle Phyllotaxis
  phylloCount: number;
  phylloAngleDeg: number;
  phylloDome: number;
  phylloAutoSweep: boolean;
  // 6. Julia / Mandelbrot GPU Fractal
  fractalType: FractalType;
  fractalCRe: number;
  fractalCIm: number;
  fractalZoom: number;
  fractalMaxIter: number;
  fractalAutoMorph: boolean;
  // 7. Hopf Fibration (4D Hypersphere S^3 -> S^2)
  hopfFibers: number;
  hopfLayers: number;
  hopfRot4D: number;
  hopfAutoOrbit: boolean;
  // 8. Chladni Acoustic Resonance (36K Particles)
  chladniN: number;
  chladniM: number;
  chladniVib: number;
  chladniWave3D: number;
  chladniAutoCycle: boolean;
  // 9. Klein Bottle / Möbius Topology
  kleinMorph: number; // 0 = Torus, 1 = Figure-8 Klein Bottle
  kleinRadius: number;
  kleinAutoOrbit: boolean;
  // 10. 3D Lissajous Knots
  lissA: number;
  lissB: number;
  lissC: number;
  lissPhaseSpeed: number;
  lissAutoOrbit: boolean;
  // 11. 3D Gielis Superformula
  superM: number;
  superN1: number;
  superN23: number;
  superAutoMorph: boolean;
  // 12. Double Pendulum Chaos Swarm
  pendAngleDeg: number;
  pendGravity: number;
  pendMassRatio: number;
  pendSwarmCount: number;
}

export interface TelemetrySnapshot {
  fps: number;
  statusText: string;
  liveFormula: string;
  zetaT: number;
  detectedZeros: ZeroEvent[];
  lpfHz: number;
  reverbPct: number;
}

export interface FormulaMeta {
  id: FormulaMode;
  shortKey: string;
  tabLabel: string;
  title: string;
  accentHex: string;
  latex: string;
  meaning: string;
}
