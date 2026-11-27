/**
 * Safe, zero-eval recursive-descent mathematical expression compiler.
 * Supports: +, -, *, /, ^, parentheses, constants (pi, e, tau),
 * variables (t, a, b, u), and functions (sin, cos, tan, abs, sqrt, exp, log, sinh, cosh, tanh).
 */

export type CompiledExpr = (t: number, a: number, b: number, u: number) => number;

type Token =
  | { type: 'num'; val: number }
  | { type: 'id'; val: string }
  | { type: 'op'; val: string }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' };

function tokenize(src: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < src.length && /[0-9.]/.test(src[i])) numStr += src[i++];
      const val = parseFloat(numStr);
      if (Number.isNaN(val)) throw new Error(`Invalid number: ${numStr}`);
      tokens.push({ type: 'num', val });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let id = '';
      while (i < src.length && /[a-zA-Z0-9_]/.test(src[i])) id += src[i++];
      tokens.push({ type: 'id', val: id.toLowerCase() });
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
    } else if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
    } else if (ch === ',') {
      tokens.push({ type: 'comma' });
      i++;
    } else if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'op', val: ch });
      i++;
    } else {
      throw new Error(`Unexpected character: ${ch}`);
    }
  }
  return tokens;
}

const UNARY_FNS: Record<string, (x: number) => number> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  abs: Math.abs,
  sqrt: (x) => Math.sqrt(Math.max(0, x)),
  exp: (x) => Math.exp(Math.max(-20, Math.min(20, x))),
  log: (x) => Math.log(Math.max(1e-6, Math.abs(x))),
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  sign: Math.sign,
};

export function compileMathExpression(src: string): { fn: CompiledExpr | null; error: string | null } {
  try {
    const tokens = tokenize(src.trim());
    if (tokens.length === 0) return { fn: () => 0, error: null };
    let pos = 0;

    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    function parseAddSub(): CompiledExpr {
      let left = parseMulDiv();
      while (peek()?.type === 'op' && (peek() as { val: string }).val.match(/[+-]/)) {
        const op = (consume() as { val: string }).val;
        const right = parseMulDiv();
        const prev = left;
        left = op === '+' ? (t, a, b, u) => prev(t, a, b, u) + right(t, a, b, u) : (t, a, b, u) => prev(t, a, b, u) - right(t, a, b, u);
      }
      return left;
    }

    function parseMulDiv(): CompiledExpr {
      let left = parsePow();
      while (peek()?.type === 'op' && (peek() as { val: string }).val.match(/[*/]/)) {
        const op = (consume() as { val: string }).val;
        const right = parsePow();
        const prev = left;
        left =
          op === '*'
            ? (t, a, b, u) => prev(t, a, b, u) * right(t, a, b, u)
            : (t, a, b, u) => {
                const d = right(t, a, b, u);
                return Math.abs(d) < 1e-6 ? 0 : prev(t, a, b, u) / d;
              };
      }
      return left;
    }

    function parsePow(): CompiledExpr {
      let base = parseUnary();
      if (peek()?.type === 'op' && (peek() as { val: string }).val === '^') {
        consume();
        const exp = parsePow();
        const prev = base;
        base = (t, a, b, u) => {
          const v = Math.pow(prev(t, a, b, u), exp(t, a, b, u));
          return Number.isFinite(v) ? v : 0;
        };
      }
      return base;
    }

    function parseUnary(): CompiledExpr {
      const tk = peek();
      if (tk?.type === 'op' && tk.val === '-') {
        consume();
        const inner = parseUnary();
        return (t, a, b, u) => -inner(t, a, b, u);
      }
      if (tk?.type === 'op' && tk.val === '+') {
        consume();
        return parseUnary();
      }
      return parsePrimary();
    }

    function parsePrimary(): CompiledExpr {
      const tk = consume();
      if (!tk) throw new Error('Unexpected end of expression');

      if (tk.type === 'num') {
        const val = tk.val;
        return () => val;
      }

      if (tk.type === 'lparen') {
        const expr = parseAddSub();
        if (consume()?.type !== 'rparen') throw new Error('Missing closing )');
        return expr;
      }

      if (tk.type === 'id') {
        const name = tk.val;
        if (peek()?.type === 'lparen') {
          consume();
          const args: CompiledExpr[] = [parseAddSub()];
          while (peek()?.type === 'comma') {
            consume();
            args.push(parseAddSub());
          }
          if (consume()?.type !== 'rparen') throw new Error(`Missing ) in ${name}()`);
          if (name === 'pow' && args.length >= 2) {
            const [a0, a1] = args;
            return (t, a, b, u) => Math.pow(a0(t, a, b, u), a1(t, a, b, u));
          }
          if (name === 'min' && args.length >= 2) {
            const [a0, a1] = args;
            return (t, a, b, u) => Math.min(a0(t, a, b, u), a1(t, a, b, u));
          }
          if (name === 'max' && args.length >= 2) {
            const [a0, a1] = args;
            return (t, a, b, u) => Math.max(a0(t, a, b, u), a1(t, a, b, u));
          }
          const fn = UNARY_FNS[name];
          if (!fn) throw new Error(`Unknown function: ${name}`);
          const arg = args[0];
          return (t, a, b, u) => fn(arg(t, a, b, u));
        }

        if (name === 't') return (t) => t;
        if (name === 'a') return (_t, a) => a;
        if (name === 'b') return (_t, _a, b) => b;
        if (name === 'u') return (_t, _a, _b, u) => u;
        if (name === 'pi') return () => Math.PI;
        if (name === 'tau') return () => Math.PI * 2;
        if (name === 'e') return () => Math.E;
        throw new Error(`Unknown symbol: ${name}`);
      }

      throw new Error('Unexpected token');
    }

    const fn = parseAddSub();
    if (pos < tokens.length) throw new Error('Trailing tokens in expression');
    // Quick smoke evaluation
    const testVal = fn(1.0, 2.0, 3.0, 0.5);
    if (!Number.isFinite(testVal)) return { fn: (t, a, b, u) => { const v = fn(t, a, b, u); return Number.isFinite(v) ? v : 0; }, error: null };
    return { fn, error: null };
  } catch (err) {
    return { fn: null, error: err instanceof Error ? err.message : 'Parse error' };
  }
}

export interface CustomFormulaPreset {
  id: string;
  x: string;
  y: string;
  z: string;
  a: number;
  b: number;
}

export const CUSTOM_FORMULA_PRESETS: CustomFormulaPreset[] = [
  {
    id: 'trefoil',
    x: 'sin(t) + a * sin(2*t)',
    y: 'cos(t) - a * cos(2*t)',
    z: '-b * sin(3*t)',
    a: 1.65,
    b: 1.25,
  },
  {
    id: 'torusKnot',
    x: '(2 + cos(a*t)) * cos(b*t)',
    y: '(2 + cos(a*t)) * sin(b*t)',
    z: '1.3 * sin(a*t)',
    a: 5.0,
    b: 2.0,
  },
  {
    id: 'roseHelix',
    x: '2.4 * cos(a*t) * cos(t)',
    y: '2.4 * cos(a*t) * sin(t)',
    z: '1.4 * sin(b*t)',
    a: 3.0,
    b: 4.0,
  },
  {
    id: 'butterfly3d',
    x: '0.8 * sin(t) * (exp(cos(t)) - 2*cos(a*t) - sin(t/12)^5)',
    y: '0.8 * cos(t) * (exp(cos(t)) - 2*cos(a*t) - sin(t/12)^5)',
    z: '0.9 * sin(b*t)',
    a: 4.0,
    b: 2.0,
  },
];
