export type FormulaMode = 'zeta' | 'euler' | 'lorenz';
export type MusicalScale = 'lydian' | 'pentatonic';

export interface ZeroEvent {
  idx: number;
  t: number;
}

export interface SimulatorParams {
  speed: number;
  paused: boolean;
  // Zeta
  zetaT: number;
  zetaDepth3D: number;
  // Euler
  eulerN: number;
  eulerX: number;
  eulerHeight3D: number;
  eulerAutoAnim: boolean;
  // Lorenz
  sigma: number;
  rho: number;
  beta: number;
  lorenzAutoOrbit: boolean;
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
  tabLabel: string;
  title: string;
  accentHex: string;
  latex: string;
  meaning: string;
}
