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
  | 'pendulum'
  | 'orbital'
  | 'turing'
  | 'threebody'
  | 'blackhole'
  | 'poincare'
  | 'poincaresection'
  | 'custom'
  | 'mandelbulb'
  | 'tesseract'
  | 'domain'
  | 'limitset';

export type MusicalScale = 'lydian' | 'pentatonic';
export type SynthTimbre = 'piano' | 'harp' | 'pad';
export type ColorTheme = 'cyber' | 'solar' | 'aurora' | 'arctic';
export type FourierPreset = 'heart' | 'star' | 'infinity' | 'square' | 'drawn';
export type FractalType = 'julia' | 'mandelbrot';
export type ThreeBodyPreset = 'figure8' | 'butterfly' | 'lagrange' | 'chaos';
export type PoincareModel = 'disk' | 'halfplane';
export type PolytopeType = 'tesseract' | '16cell' | '24cell';
export type DomainPreset = 'zerosPoles' | 'essential' | 'sineLattice' | 'vortex';
export type CameraAnglePreset = 'orbit' | 'top' | 'macro';

export interface ZeroEvent {
  idx: number;
  t: number;
}

export interface MicEnergy {
  bass: number;
  mid: number;
  treble: number;
  overall: number;
}

export interface SimulatorParams {
  speed: number;
  paused: boolean;
  theme: ColorTheme;
  bloomStrength: number;
  longExposure: number;
  bulletTime: boolean;
  splitCompare: boolean;
  splitRatio: number;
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
  fourierDrawMode: boolean;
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
  kleinMorph: number;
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
  // 13. Quantum Hydrogen Orbitals
  orbN: number;
  orbL: number;
  orbM: number;
  orbAutoOrbit: boolean;
  // 14. Gray-Scott Turing Reaction-Diffusion
  turingFeed: number;
  turingKill: number;
  turingBrush: number;
  // 15. Three-Body Problem
  tbPreset: ThreeBodyPreset;
  tbMass3: number;
  tbAutoOrbit: boolean;
  // 16. Black Hole Gravitational Lensing
  bhMass: number;
  bhDiskGlow: number;
  bhTilt: number;
  bhAutoOrbit: boolean;
  // 17. Poincaré Disk · Hyperbolic {p,q} Tiling
  poincareP: number;
  poincareQ: number;
  poincareModel: PoincareModel;
  poincareFlow: boolean;
  // 18. Poincaré Section · Hénon–Heiles
  hhEnergy: number;
  hhOrbits: number;
  hhTrails: boolean;
  hhAutoOrbit: boolean;
  // 19. Custom Parametric Formula Sandbox
  customX: string;
  customY: string;
  customZ: string;
  customA: number;
  customB: number;
  customAutoOrbit: boolean;
  // 20. 3D Mandelbulb Raymarching Fractal
  mandelbulbPower: number;
  mandelbulbZoom: number;
  mandelbulbAutoMorph: boolean;
  mandelbulbAutoOrbit: boolean;
  // 21. 4D Regular Polytopes (Tesseract / 16-Cell / 24-Cell)
  polytopeType: PolytopeType;
  polytopeSpeedXW: number;
  polytopeSpeedYZ: number;
  polytopeAutoOrbit: boolean;
  // 22. Complex Domain Coloring & Conformal Mapping
  domainPreset: DomainPreset;
  domainPoleX: number;
  domainPoleY: number;
  domainAutoOrbit: boolean;
  // 23. Limit Set of a Kleinian Group (Indra's Pearls)
  limitTraceRe: number;
  limitTraceIm: number;
  limitZoom: number;
  limitAutoMorph: boolean;
  limitAutoOrbit: boolean;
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
