import type { Language } from '../i18n/translations';
import type { ColorTheme, FormulaMode, SimulatorParams } from '../types';

const VALID_MODES = new Set<string>([
  'zeta', 'euler', 'lorenz', 'fourier', 'phyllotaxis', 'fractal', 'hopf',
  'chladni', 'klein', 'lissajous', 'superformula', 'pendulum',
  'orbital', 'turing', 'threebody', 'blackhole',
  'poincare', 'poincaresection', 'custom', 'mandelbulb', 'tesseract', 'domain', 'limitset',
]);

const VALID_THEMES = new Set<string>(['cyber', 'solar', 'aurora', 'arctic']);

export interface ParsedUrlState {
  mode?: FormulaMode;
  lang?: Language;
  paramsPatch: Partial<SimulatorParams>;
}

export function parseUrlState(): ParsedUrlState {
  const result: ParsedUrlState = { paramsPatch: {} };
  try {
    const sp = new URLSearchParams(window.location.search);
    const m = sp.get('mode');
    if (m && VALID_MODES.has(m)) result.mode = m as FormulaMode;

    const l = sp.get('lang');
    if (l === 'en' || l === 'ko') result.lang = l;

    const th = sp.get('theme');
    if (th && VALID_THEMES.has(th)) result.paramsPatch.theme = th as ColorTheme;

    const numKeys: Array<[string, keyof SimulatorParams]> = [
      ['speed', 'speed'],
      ['bloom', 'bloomStrength'],
      ['trail', 'longExposure'],
      ['sigma', 'sigma'],
      ['rho', 'rho'],
      ['beta', 'beta'],
      ['cRe', 'fractalCRe'],
      ['cIm', 'fractalCIm'],
      ['zoom', 'fractalZoom'],
      ['n', 'chladniN'],
      ['m', 'chladniM'],
      ['orbN', 'orbN'],
      ['orbL', 'orbL'],
      ['orbM', 'orbM'],
      ['feed', 'turingFeed'],
      ['kill', 'turingKill'],
      ['p', 'poincareP'],
      ['q', 'poincareQ'],
      ['E', 'hhEnergy'],
      ['power', 'mandelbulbPower'],
      ['tRe', 'limitTraceRe'],
      ['tIm', 'limitTraceIm'],
    ];

    for (const [qKey, pKey] of numKeys) {
      const raw = sp.get(qKey);
      if (raw !== null) {
        const num = parseFloat(raw);
        if (Number.isFinite(num)) {
          (result.paramsPatch as Record<string, unknown>)[pKey] = num;
        }
      }
    }

    if (sp.get('split') === '1') result.paramsPatch.splitCompare = true;

    const model = sp.get('model');
    if (model === 'disk' || model === 'halfplane') result.paramsPatch.poincareModel = model;

    const cx = sp.get('cx');
    const cy = sp.get('cy');
    const cz = sp.get('cz');
    if (cx) result.paramsPatch.customX = cx;
    if (cy) result.paramsPatch.customY = cy;
    if (cz) result.paramsPatch.customZ = cz;
  } catch {
    // Ignore malformed query strings
  }
  return result;
}

export function buildShareUrl(mode: FormulaMode, lang: Language, params: SimulatorParams): string {
  const url = new URL(window.location.href);
  const sp = new URLSearchParams();
  sp.set('mode', mode);
  sp.set('lang', lang);
  sp.set('theme', params.theme);
  if (params.bloomStrength > 0.02) sp.set('bloom', params.bloomStrength.toFixed(2));
  if (params.longExposure > 0.05) sp.set('trail', params.longExposure.toFixed(2));
  if (params.splitCompare) sp.set('split', '1');
  if (mode === 'lorenz') {
    sp.set('sigma', params.sigma.toFixed(1));
    sp.set('rho', params.rho.toFixed(1));
    sp.set('beta', params.beta.toFixed(2));
  } else if (mode === 'fractal') {
    sp.set('cRe', params.fractalCRe.toFixed(3));
    sp.set('cIm', params.fractalCIm.toFixed(3));
    sp.set('zoom', params.fractalZoom.toFixed(1));
  } else if (mode === 'chladni') {
    sp.set('n', String(params.chladniN));
    sp.set('m', String(params.chladniM));
  } else if (mode === 'orbital') {
    sp.set('orbN', String(params.orbN));
    sp.set('orbL', String(params.orbL));
    sp.set('orbM', String(params.orbM));
  } else if (mode === 'turing') {
    sp.set('feed', params.turingFeed.toFixed(4));
    sp.set('kill', params.turingKill.toFixed(4));
  } else if (mode === 'poincare') {
    sp.set('p', String(params.poincareP));
    sp.set('q', String(params.poincareQ));
    sp.set('model', params.poincareModel);
  } else if (mode === 'poincaresection') {
    sp.set('E', params.hhEnergy.toFixed(4));
  } else if (mode === 'custom') {
    sp.set('cx', params.customX);
    sp.set('cy', params.customY);
    sp.set('cz', params.customZ);
  } else if (mode === 'mandelbulb') {
    sp.set('power', params.mandelbulbPower.toFixed(2));
  } else if (mode === 'limitset') {
    sp.set('tRe', params.limitTraceRe.toFixed(4));
    sp.set('tIm', params.limitTraceIm.toFixed(4));
  }
  url.search = sp.toString();
  return url.toString();
}
