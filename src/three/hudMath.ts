// =========================================================================
// HUD MATH TYPESETTER
// A tiny TeX-flavoured typesetter for the 2D overlay canvas. It understands
// `^{…}` / `_{…}` (or a single following character), sets single Latin and
// lowercase Greek letters in math italic, and keeps words, digits and
// operators upright — all in the KaTeX fonts already loaded by the formula
// card, so in-scene labels match the typeset equations instead of showing
// raw source such as "e^{iπ}".
// =========================================================================

interface Run {
  text: string;
  level: 0 | 1 | -1;
  italic: boolean;
  /** blackboard bold, drawn from KaTeX_AMS at the plain ASCII code point */
  bb?: boolean;
}

// Unicode double-struck letters are missing from many system fonts; KaTeX_AMS
// carries them at the ASCII positions (exactly how \mathbb renders).
const DOUBLE_STRUCK: Record<string, string> = { '𝔻': 'D', 'ℍ': 'H', 'ℝ': 'R', 'ℂ': 'C', 'ℤ': 'Z', 'ℕ': 'N' };

const MATH_ITALIC = 'KaTeX_Math, "Latin Modern Math", "Cambria Math", "Times New Roman", serif';
const MATH_UPRIGHT = 'KaTeX_Main, "Latin Modern Roman", "Cambria", "Times New Roman", serif';
const MATH_BB = 'KaTeX_AMS, "Cambria Math", serif';

const UPRIGHT_WORDS = new Set(['Re', 'Im', 'ln', 'lg', 'Pr', 'or', 'of', 'to', 'is', 'in', 'on', 'at', 'by', 'if']);

let fontsRequested = false;

/** Asks the browser to load the KaTeX faces so the first canvas frames don't fall back. */
export function preloadHudMathFonts(): void {
  if (fontsRequested || typeof document === 'undefined' || !document.fonts) return;
  fontsRequested = true;
  void document.fonts.load(`italic 12px KaTeX_Math`).catch(() => undefined);
  void document.fonts.load(`12px KaTeX_Main`).catch(() => undefined);
  void document.fonts.load(`12px KaTeX_AMS`).catch(() => undefined);
}

function splitWords(text: string, level: 0 | 1 | -1, out: Run[]): void {
  // Peel off double-struck letters first (they are astral / letter-like symbols)
  const parts = Array.from(text);
  let plain = '';
  for (const ch of parts) {
    if (DOUBLE_STRUCK[ch]) {
      if (plain) splitPlain(plain, level, out);
      plain = '';
      out.push({ text: DOUBLE_STRUCK[ch], level, italic: false, bb: true });
    } else {
      plain += ch;
    }
  }
  if (plain) splitPlain(plain, level, out);
}

function splitPlain(text: string, level: 0 | 1 | -1, out: Run[]): void {
  const re = /([A-Za-z]+|[α-ωϑϕϵ]+|[^A-Za-zα-ωϑϕϵ]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const tok = m[0];
    const latin = /^[A-Za-z]+$/.test(tok);
    const greek = /^[α-ωϑϕϵ]+$/.test(tok);
    // TeX convention: variables (short Latin tokens such as "ix", "dz") in math
    // italic; operator names (Re, Im, sinh …) and prose words upright.
    const italic = (latin && tok.length <= 2 && !UPRIGHT_WORDS.has(tok)) || greek;
    out.push({ text: tok, level, italic });
  }
}

function parse(src: string): Run[] {
  const runs: Run[] = [];
  let buf = '';
  let i = 0;
  const flush = () => {
    if (buf) splitWords(buf, 0, runs);
    buf = '';
  };
  while (i < src.length) {
    const ch = src[i];
    if ((ch === '^' || ch === '_') && i + 1 < src.length) {
      flush();
      const level: 1 | -1 = ch === '^' ? 1 : -1;
      let body = '';
      if (src[i + 1] === '{') {
        const close = src.indexOf('}', i + 2);
        const end = close === -1 ? src.length : close;
        body = src.slice(i + 2, end);
        i = end + 1;
      } else {
        body = src[i + 1];
        i += 2;
      }
      splitWords(body, level, runs);
      continue;
    }
    buf += ch;
    i++;
  }
  flush();
  return runs;
}

export interface HudMathOptions {
  size?: number;
  color?: string;
  align?: 'left' | 'center' | 'right';
  glow?: string;
  alpha?: number;
}

function fontFor(run: Run, size: number): string {
  const s = run.level === 0 ? size : size * 0.72;
  if (run.bb) return `${s}px ${MATH_BB}`;
  return run.italic ? `italic ${s}px ${MATH_ITALIC}` : `${s}px ${MATH_UPRIGHT}`;
}

/** Draws a typeset label at (x, y) on the baseline; returns its advance width. */
export function drawHudMath(
  ctx: CanvasRenderingContext2D,
  src: string,
  x: number,
  y: number,
  opts: HudMathOptions = {}
): number {
  const size = opts.size ?? 13;
  const runs = parse(src);

  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  let width = 0;
  const widths: number[] = [];
  for (const run of runs) {
    ctx.font = fontFor(run, size);
    // a hair of italic correction keeps "e^{iπ}" from colliding
    const w = ctx.measureText(run.text).width + (run.italic && run.level === 0 ? size * 0.04 : 0);
    widths.push(w);
    width += w;
  }

  let cx = x;
  if (opts.align === 'center') cx -= width / 2;
  else if (opts.align === 'right') cx -= width;

  ctx.globalAlpha = opts.alpha ?? 1;
  ctx.fillStyle = opts.color ?? 'rgba(230, 241, 255, 0.92)';
  if (opts.glow) {
    ctx.shadowColor = opts.glow;
    ctx.shadowBlur = 8;
  }
  for (let k = 0; k < runs.length; k++) {
    const run = runs[k];
    ctx.font = fontFor(run, size);
    const dy = run.level === 1 ? -size * 0.4 : run.level === -1 ? size * 0.22 : 0;
    ctx.fillText(run.text, cx, y + dy);
    cx += widths[k];
  }
  ctx.restore();
  return width;
}
