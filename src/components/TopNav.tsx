import { Activity } from 'lucide-react';
import { FORMULA_CATALOG } from '../math/formulas';
import type { FormulaMode } from '../types';

interface TopNavProps {
  mode: FormulaMode;
  fps: number;
  statusText: string;
  onSelectMode: (mode: FormulaMode) => void;
}

const MODES: FormulaMode[] = ['zeta', 'euler', 'lorenz'];

export function TopNav({ mode, fps, statusText, onSelectMode }: TopNavProps) {
  return (
    <header className="fixed top-3 left-3 z-20 flex flex-col gap-2 max-w-[calc(100vw-88px)] sm:max-w-xl pointer-events-auto">
      <nav
        aria-label="수식 시뮬레이션 모드 선택"
        className="glass-panel rounded-2xl p-1.5 flex items-center gap-1 overflow-x-auto whitespace-nowrap"
      >
        {MODES.map((m) => {
          const meta = FORMULA_CATALOG[m];
          const active = mode === m;
          return (
            <button
              key={m}
              id={`tab-${m}`}
              type="button"
              onClick={() => onSelectMode(m)}
              className={`glass-btn px-3 py-1.5 rounded-xl text-xs font-medium tracking-wide flex items-center gap-1.5 cursor-pointer ${
                active ? 'tab-active' : 'text-slate-300'
              }`}
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: meta.accentHex }}
              />
              <span>{meta.tabLabel}</span>
            </button>
          );
        })}
      </nav>

      <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-slate-300/90 px-0.5">
        <span className="glass-panel px-2.5 py-1 rounded-lg flex items-center gap-1.5 shrink-0">
          <Activity className="w-3 h-3 text-emerald-400" />
          <span>{fps} FPS</span>
        </span>
        <span className="glass-panel px-2.5 py-1 rounded-lg text-[#00F2FE] truncate max-w-[230px] sm:max-w-sm">
          {statusText}
        </span>
      </div>
    </header>
  );
}
