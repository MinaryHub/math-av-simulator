import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { FORMULA_I18N, UI_I18N, type Language } from '../i18n/translations';
import { FORMULA_CATALOG } from '../math/formulas';
import type { FormulaMode } from '../types';
import { formulaRoles, renderFormula } from '../utils/katexRender';

interface FormulaCardProps {
  mode: FormulaMode;
  lang: Language;
  liveFormula: string;
}

export function FormulaCard({ mode, lang, liveFormula }: FormulaCardProps) {
  const [collapsed, setCollapsed] = useState(false);
  const meta = FORMULA_CATALOG[mode];
  const text = FORMULA_I18N[lang][mode];
  const ui = UI_I18N[lang];

  const renderedHtml = useMemo(() => renderFormula(meta.latex), [meta.latex]);
  const roles = useMemo(() => formulaRoles(meta.latex), [meta.latex]);

  return (
    <section
      aria-label={ui.formulaCardAria}
      className="fixed bottom-3 left-3 z-20 max-w-[calc(100vw-24px)] sm:max-w-[480px] glass-panel rounded-2xl p-4 pointer-events-auto"
      style={{ ['--card-accent' as string]: meta.accentHex }}
    >
      <div className="flex items-center justify-between gap-3">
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
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="text-[11px] text-slate-400 hover:text-white px-1.5 py-0.5 rounded flex items-center gap-0.5 cursor-pointer shrink-0"
        >
          <span>{collapsed ? ui.expand : ui.collapse}</span>
          {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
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
          <div className="font-mono text-xs tabular-nums text-[#00F2FE] mb-2 truncate">
            {liveFormula}
          </div>
          <p className="text-xs leading-relaxed text-slate-300/90">{text.meaning}</p>
        </div>
      )}
    </section>
  );
}
