import { Activity, Globe } from 'lucide-react';
import { FORMULA_I18N, UI_I18N, type Language } from '../i18n/translations';
import { FORMULA_CATALOG } from '../math/formulas';
import type { FormulaMode } from '../types';

interface TopNavProps {
  mode: FormulaMode;
  lang: Language;
  fps: number;
  statusText: string;
  onSelectMode: (mode: FormulaMode) => void;
  onToggleLanguage: () => void;
}

const MODES: FormulaMode[] = [
  'zeta',
  'euler',
  'lorenz',
  'fourier',
  'phyllotaxis',
  'fractal',
  'hopf',
  'chladni',
  'klein',
  'lissajous',
  'superformula',
  'pendulum',
];

export function TopNav({
  mode,
  lang,
  fps,
  statusText,
  onSelectMode,
  onToggleLanguage,
}: TopNavProps) {
  const ui = UI_I18N[lang];
  const formulaLabels = FORMULA_I18N[lang];

  return (
    <header className="fixed top-3 left-3 z-20 flex flex-col gap-2 max-w-[calc(100vw-88px)] sm:max-w-[calc(100vw-340px)] pointer-events-auto">
      <nav
        aria-label={ui.navAria}
        className="glass-panel rounded-2xl p-1.5 flex items-center gap-1 overflow-x-auto thin-scroll whitespace-nowrap"
      >
        {MODES.map((m) => {
          const meta = FORMULA_CATALOG[m];
          const text = formulaLabels[m];
          const active = mode === m;
          return (
            <button
              key={m}
              id={`tab-${m}`}
              type="button"
              title={`${text.title} (${meta.shortKey})`}
              onClick={() => onSelectMode(m)}
              className={`glass-btn px-2.5 py-1.5 rounded-xl text-xs font-medium tracking-wide flex items-center gap-1.5 cursor-pointer shrink-0 ${
                active ? 'tab-active' : 'text-slate-300'
              }`}
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: meta.accentHex }}
              />
              <span>{text.tabLabel}</span>
            </button>
          );
        })}
      </nav>

      <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-slate-300/90 px-0.5">
        <button
          id="btn-lang-toggle"
          type="button"
          onClick={onToggleLanguage}
          title={ui.langToggleTitle}
          className="glass-panel glass-btn px-2.5 py-1 rounded-lg flex items-center gap-1.5 shrink-0 cursor-pointer font-sans"
        >
          <Globe className="w-3 h-3 text-[#00F2FE]" />
          <span className={lang === 'en' ? 'text-[#00F2FE] font-semibold' : 'text-slate-400'}>
            EN
          </span>
          <span className="text-slate-600">/</span>
          <span className={lang === 'ko' ? 'text-[#FF2A85] font-semibold' : 'text-slate-400'}>
            한
          </span>
        </button>
        <span className="glass-panel px-2.5 py-1 rounded-lg flex items-center gap-1.5 shrink-0">
          <Activity className="w-3 h-3 text-emerald-400" />
          <span>{fps} FPS</span>
        </span>
        <span className="glass-panel px-2.5 py-1 rounded-lg text-[#00F2FE] truncate max-w-[200px] sm:max-w-md">
          {statusText}
        </span>
      </div>
    </header>
  );
}
