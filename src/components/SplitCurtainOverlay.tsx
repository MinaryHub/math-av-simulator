import { useRef } from 'react';
import { GripVertical } from 'lucide-react';
import type { Language } from '../i18n/translations';
import { SPLIT_COMPARE_SPECS } from '../math/polytopesAndBeauty';
import type { FormulaMode } from '../types';

interface SplitCurtainOverlayProps {
  mode: FormulaMode;
  lang: Language;
  ratio: number;
  onChangeRatio: (ratio: number) => void;
}

/**
 * Draggable glassmorphic A | B split-screen comparison curtain synced with WebGL scissor rendering.
 */
export function SplitCurtainOverlay({ mode, lang, ratio, onChangeRatio }: SplitCurtainOverlayProps) {
  const draggingRef = useRef(false);
  const spec = SPLIT_COMPARE_SPECS[mode] ?? {
    leftEn: 'A · Original Theme',
    rightEn: 'B · Solar Gold',
    leftKo: 'A · 현재 테마',
    rightKo: 'B · 솔라 골드 비교',
  };

  const leftLabel = lang === 'ko' ? spec.leftKo : spec.leftEn;
  const rightLabel = lang === 'ko' ? spec.rightKo : spec.rightEn;
  const pct = Math.max(12, Math.min(88, ratio * 100));

  return (
    <div className="fixed inset-0 z-15 pointer-events-none select-none">
      {/* Glowing vertical neon divider line */}
      <div
        className="absolute top-0 bottom-0 w-[2px] bg-gradient-to-b from-[#00F2FE]/80 via-white/90 to-[#FF2A85]/80 shadow-[0_0_16px_rgba(0,242,254,0.75)]"
        style={{ left: `${pct}%` }}
      />

      {/* Draggable glass handle */}
      <div
        id="split-curtain-handle"
        role="slider"
        aria-label="Split comparison divider"
        aria-valuemin={12}
        aria-valuemax={88}
        aria-valuenow={Math.round(pct)}
        tabIndex={0}
        style={{ left: `${pct}%` }}
        onPointerDown={(e) => {
          draggingRef.current = true;
          (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          const next = Math.max(0.12, Math.min(0.88, e.clientX / Math.max(1, window.innerWidth)));
          onChangeRatio(next);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-14 rounded-full glass-panel border border-white/40 flex items-center justify-center cursor-ew-resize pointer-events-auto shadow-[0_0_20px_rgba(0,242,254,0.4)] hover:scale-105 transition"
      >
        <GripVertical className="w-4 h-4 text-[#00F2FE]" />
      </div>

      {/* Side A / B Floating Curatorial Labels */}
      <div
        className="absolute top-24 -translate-x-full pr-3"
        style={{ left: `${pct}%` }}
      >
        <span className="glass-panel px-2.5 py-1 rounded-lg text-[11px] font-medium text-[#00F2FE] border border-[#00F2FE]/40 whitespace-nowrap">
          {leftLabel}
        </span>
      </div>
      <div
        className="absolute top-24 pl-3"
        style={{ left: `${pct}%` }}
      >
        <span className="glass-panel px-2.5 py-1 rounded-lg text-[11px] font-medium text-[#FBBF24] border border-[#FBBF24]/40 whitespace-nowrap">
          {rightLabel}
        </span>
      </div>
    </div>
  );
}
