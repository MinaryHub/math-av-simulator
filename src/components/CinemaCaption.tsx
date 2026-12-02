import { useMemo } from 'react';
import { FORMULA_I18N, type Language } from '../i18n/translations';
import { FORMULA_CATALOG } from '../math/formulas';
import type { FormulaMode } from '../types';
import { renderFormula } from '../utils/katexRender';

interface CinemaCaptionProps {
  mode: FormulaMode;
  lang: Language;
}

/**
 * Exhibition caption for Cinema Mode: each time a world appears, its governing
 * equation is set large and centred like a museum plaque, breathes in, holds,
 * then dissolves so the visual has the stage to itself. Remounting on `mode`
 * replays the CSS animation; no timers are needed.
 */
export function CinemaCaption({ mode, lang }: CinemaCaptionProps) {
  const meta = FORMULA_CATALOG[mode];
  const title = FORMULA_I18N[lang][mode].title;
  const html = useMemo(() => renderFormula(meta.latex), [meta.latex]);

  return (
    <div
      key={mode}
      className="cinema-caption fixed inset-x-0 bottom-[9vh] z-20 flex flex-col items-center gap-3 px-6 pointer-events-none"
      aria-live="polite"
    >
      <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.42em] text-slate-300/80">
        <span className="h-px w-10 bg-gradient-to-r from-transparent to-white/40" />
        <span>{title}</span>
        <span className="h-px w-10 bg-gradient-to-l from-transparent to-white/40" />
      </div>
      <div
        className="cinema-formula katex-formula max-w-[92vw] overflow-hidden"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}
