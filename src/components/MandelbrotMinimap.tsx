import { useEffect, useRef } from 'react';
import { UI_I18N, type Language } from '../i18n/translations';

interface MandelbrotMinimapProps {
  cRe: number;
  cIm: number;
  lang: Language;
  onSelectC: (re: number, im: number) => void;
}

const MAP_W = 196;
const MAP_H = 144;
const RE_MIN = -2.15;
const RE_MAX = 0.85;
const IM_MIN = -1.15;
const IM_MAX = 1.15;

/**
 * Interactive Mandelbrot Set minimap for live Mandelbrot <-> Julia exploration.
 * Dragging the crosshair across the Mandelbrot cardioid & boundary morphs the fullscreen Julia set in real time.
 */
export function MandelbrotMinimap({ cRe, cIm, lang, onSelectC }: MandelbrotMinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingRef = useRef(false);
  const ui = UI_I18N[lang];

  // Pre-render the glowing Mandelbrot boundary texture once on mount
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = ctx.createImageData(MAP_W, MAP_H);
    const data = img.data;
    const maxIter = 56;

    for (let py = 0; py < MAP_H; py++) {
      const ci = IM_MAX - (py / (MAP_H - 1)) * (IM_MAX - IM_MIN);
      for (let px = 0; px < MAP_W; px++) {
        const cr = RE_MIN + (px / (MAP_W - 1)) * (RE_MAX - RE_MIN);
        let zr = 0;
        let zi = 0;
        let iter = 0;
        while (zr * zr + zi * zi <= 4 && iter < maxIter) {
          const nextR = zr * zr - zi * zi + cr;
          zi = 2 * zr * zi + ci;
          zr = nextR;
          iter++;
        }
        const idx = (py * MAP_W + px) * 4;
        if (iter === maxIter) {
          data[idx] = 8;
          data[idx + 1] = 12;
          data[idx + 2] = 22;
          data[idx + 3] = 255;
        } else {
          const t = Math.pow(iter / maxIter, 0.58);
          // Deep obsidian exterior -> luminous cyan -> neon magenta right on the Mandelbrot boundary!
          const r = Math.min(255, Math.round(11 + 244 * Math.pow(t, 1.9)));
          const g = Math.min(255, Math.round(15 + 228 * Math.sin(t * Math.PI * 0.9)));
          const b = Math.min(255, Math.round(25 + 230 * Math.pow(t, 0.65)));
          data[idx] = r;
          data[idx + 1] = g;
          data[idx + 2] = b;
          data[idx + 3] = 255;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }, []);

  const updateFromEvent = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const fx = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const fy = Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)));
    const re = RE_MIN + fx * (RE_MAX - RE_MIN);
    const im = IM_MAX - fy * (IM_MAX - IM_MIN);
    onSelectC(re, im);
  };

  const crossX = ((cRe - RE_MIN) / (RE_MAX - RE_MIN)) * 100;
  const crossY = ((IM_MAX - cIm) / (IM_MAX - IM_MIN)) * 100;

  return (
    <div
      id="mandelbrot-minimap"
      className="fixed bottom-3 left-[480px] hidden xl:flex flex-col gap-1.5 z-20 glass-panel rounded-2xl p-2.5 pointer-events-auto select-none"
    >
      <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-300">
        <span className="text-[#00F2FE] font-semibold uppercase tracking-wider">Mandelbrot Map</span>
        <span>
          c = {cRe.toFixed(2)} {cIm >= 0 ? '+' : '−'} {Math.abs(cIm).toFixed(2)}i
        </span>
      </div>
      <div
        className="relative rounded-xl overflow-hidden border border-white/15 cursor-crosshair"
        style={{ width: MAP_W, height: MAP_H }}
        onPointerDown={(e) => {
          draggingRef.current = true;
          (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
          updateFromEvent(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (draggingRef.current) updateFromEvent(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
      >
        <canvas ref={canvasRef} width={MAP_W} height={MAP_H} className="block w-full h-full" />
        {/* Live glowing crosshair */}
        <div
          className="absolute pointer-events-none"
          style={{
            left: `${Math.max(2, Math.min(98, crossX))}%`,
            top: `${Math.max(2, Math.min(98, crossY))}%`,
            transform: 'translate(-50%, -50%)',
          }}
        >
          <div className="w-3.5 h-3.5 rounded-full border-2 border-[#00F2FE] shadow-[0_0_10px_#00F2FE]" />
        </div>
      </div>
      <p className="text-[10px] text-slate-400 leading-snug max-w-[196px]">{ui.fractalMapHint}</p>
    </div>
  );
}
