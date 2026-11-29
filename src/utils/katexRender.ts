import katex from 'katex';
import { FORMULA_KATEX_MACROS } from '../math/formulas';

const cache = new Map<string, string>();

/**
 * Renders catalog LaTeX with the semantic colour macros (\ca, \cb, \cc).
 * Only \htmlClass is trusted, so the macros can attach theme-aware CSS
 * classes without opening KaTeX up to arbitrary HTML.
 */
export function renderFormula(latex: string, displayMode = true): string {
  const key = `${displayMode ? 'D' : 'I'}${latex}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const html = katex.renderToString(latex, {
    displayMode,
    throwOnError: false,
    strict: 'ignore',
    macros: { ...FORMULA_KATEX_MACROS },
    trust: (ctx) => ctx.command === '\\htmlClass',
  });
  cache.set(key, html);
  return html;
}

/** Which semantic colour roles a formula actually uses (for the legend). */
export function formulaRoles(latex: string): { a: boolean; b: boolean; c: boolean } {
  return { a: latex.includes('\\ca{'), b: latex.includes('\\cb{'), c: latex.includes('\\cc{') };
}
