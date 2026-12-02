import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Sparkles, Square } from 'lucide-react';
import { FORMULA_I18N, UI_I18N, type Language } from '../i18n/translations';
import { FORMULA_CATALOG } from '../math/formulas';
import { FORMULA_TERM_HINTS } from '../math/polytopesAndBeauty';
import type { FormulaMode } from '../types';
import { formulaRoles, renderFormula } from '../utils/katexRender';

interface FormulaCardProps {
  mode: FormulaMode;
  lang: Language;
  liveFormula: string;
  aweActive: boolean;
  onToggleAwe: () => void;
  onHighlightControl: (controlId: string | null) => void;
}

export function FormulaCard({
  mode,
  lang,
  liveFormula,
  aweActive,
  onToggleAwe,
  onHighlightControl,
}: FormulaCardProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [hoveredSymbol, setHoveredSymbol] = useState<string | null>(null);
  const meta = FORMULA_CATALOG[mode];
  const text = FORMULA_I18N[lang][mode];
  const ui = UI_I18N[lang];
  const termHints = FORMULA_TERM_HINTS[mode] ?? [];

  const renderedHtml = useMemo(() => renderFormula(meta.latex), [meta.latex]);
  const roles = useMemo(() => formulaRoles(meta.latex), [meta.latex]);
  const activeHint = termHints.find((h) => h.symbol === hoveredSymbol);

  return (
    <section
      aria-label={ui.formulaCardAria}
      className="fixed bottom-3 left-3 z-20 max-w-[calc(100vw-24px)] sm:max-w-[476px] glass-panel rounded-2xl p-4 pointer-events-auto"
      style={{ ['--card-accent' as string]: meta.accentHex }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{
              backgroundColor: meta.accentHex,
              boxShadow: `0 0 10px ${meta.accentHex}`,
            }}
          />
          <h2 className="text-xs font-semibold uppercase tracking-widest text-[#00F2FE] truncate">
            {text.title}
          </h2>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            id="btn-awe-moment"
            type="button"
            onClick={onToggleAwe}
            className={`px-2 py-0.5 rounded-lg text-[11px] font-medium flex items-center gap-1 cursor-pointer border transition ${
              aweActive
                ? 'border-[#FF2A85]/70 bg-[#FF2A85]/20 text-[#FF2A85]'
                : 'border-[#00F2FE]/40 bg-[#00F2FE]/10 text-[#00F2FE] hover:bg-[#00F2FE]/20'
            }`}
          >
            {aweActive ? <Square className="w-2.5 h-2.5 fill-current" /> : <Sparkles className="w-3 h-3" />}
            <span>{aweActive ? ui.aweStopBtn : ui.aweMomentBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="text-[11px] text-slate-400 hover:text-white px-1.5 py-0.5 rounded flex items-center gap-0.5 cursor-pointer shrink-0"
          >
            <span>{collapsed ? ui.expand : ui.collapse}</span>
            {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div key={mode} className="mt-2.5 formula-enter">
          <div className="katex-formula formula-plate thin-scroll py-2.5 px-3 rounded-xl overflow-x-auto mb-1.5">
            <div dangerouslySetInnerHTML={{ __html: renderedHtml }} />
          </div>

          {(roles.a || roles.b || roles.c) && (
            <div className="flex items-center gap-3 mb-2 px-1 text-[10px] tracking-wide text-slate-400">
              {roles.a && (
                <span className="flex items-center gap-1">
                  <span className="legend-dot kc-dot-a" />
                  {ui.legendVar}
                </span>
              )}
              {roles.b && (
                <span className="flex items-center gap-1">
                  <span className="legend-dot kc-dot-b" />
                  {ui.legendParam}
                </span>
              )}
              {roles.c && (
                <span className="flex items-center gap-1">
                  <span className="legend-dot kc-dot-c" />
                  {ui.legendInvariant}
                </span>
              )}
            </div>
          )}

          {/* Interactive Formula Symbol <-> Control Highlight Pills */}
          {termHints.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 mb-2">
              {termHints.map((hint) => {
                const isHover = hoveredSymbol === hint.symbol;
                return (
                  <button
                    key={hint.symbol}
                    type="button"
                    onMouseEnter={() => {
                      setHoveredSymbol(hint.symbol);
                      onHighlightControl(hint.controlId);
                    }}
                    onMouseLeave={() => {
                      setHoveredSymbol(null);
                      onHighlightControl(null);
                    }}
                    onClick={() => {
                      const el = document.getElementById(hint.controlId);
                      if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        el.focus();
                      }
                      onHighlightControl(hint.controlId);
                      setHoveredSymbol((prev) => (prev === hint.symbol ? null : hint.symbol));
                    }}
                    className={`px-2 py-0.5 rounded-md font-mono text-[10px] border transition cursor-pointer ${
                      isHover
                        ? 'border-[#00F2FE] bg-[#00F2FE]/20 text-white shadow-[0_0_10px_rgba(0,242,254,0.4)]'
                        : 'border-white/12 bg-white/[0.04] text-slate-300 hover:text-[#00F2FE]'
                    }`}
                  >
                    {hint.symbol}
                  </button>
                );
              })}
              {activeHint && (
                <span className="text-[11px] text-[#00F2FE] leading-snug">
                  → {lang === 'ko' ? activeHint.ko : activeHint.en}
                </span>
              )}
            </div>
          )}

          <div className="font-mono text-xs tabular-nums text-[#00F2FE] mb-2 truncate">
            {liveFormula}
          </div>
          <p className="text-xs leading-relaxed text-slate-300/90">{text.meaning}</p>
        </div>
      )}
    </section>
  );
}
