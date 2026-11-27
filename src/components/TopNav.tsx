import {
  Activity,
  Camera,
  Check,
  Compass,
  EyeOff,
  Globe,
  Share2,
  Square,
  Video,
} from 'lucide-react';
import { FORMULA_I18N, UI_I18N, type Language } from '../i18n/translations';
import { ALL_MODES, FORMULA_CATALOG } from '../math/formulas';
import type { FormulaMode } from '../types';

interface TopNavProps {
  mode: FormulaMode;
  lang: Language;
  fps: number;
  statusText: string;
  isRecording: boolean;
  shareCopied: boolean;
  autoTour: boolean;
  onSelectMode: (mode: FormulaMode) => void;
  onToggleLanguage: () => void;
  onSnapshot: () => void;
  onToggleRecord: () => void;
  onShareLink: () => void;
  onToggleAutoTour: () => void;
  onEnterCinema: () => void;
}

export function TopNav({
  mode,
  lang,
  fps,
  statusText,
  isRecording,
  shareCopied,
  autoTour,
  onSelectMode,
  onToggleLanguage,
  onSnapshot,
  onToggleRecord,
  onShareLink,
  onToggleAutoTour,
  onEnterCinema,
}: TopNavProps) {
  const ui = UI_I18N[lang];
  const formulaLabels = FORMULA_I18N[lang];

  return (
    <header className="fixed top-3 left-3 z-20 flex flex-col gap-2 max-w-[calc(100vw-88px)] sm:max-w-[calc(100vw-344px)] pointer-events-auto">
      {/* 17-World Horizontal Tab Bar */}
      <nav
        aria-label={ui.navAria}
        className="glass-panel rounded-2xl p-1.5 flex items-center gap-1 overflow-x-auto thin-scroll whitespace-nowrap"
      >
        {ALL_MODES.map((m) => {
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

      {/* Creator Tools + Live Telemetry Strip */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono tabular-nums text-slate-300/90 px-0.5">
        <button
          id="btn-lang-toggle"
          type="button"
          onClick={onToggleLanguage}
          title={ui.langToggleTitle}
          className="glass-panel glass-btn px-2 py-1 rounded-lg flex items-center gap-1 shrink-0 cursor-pointer font-sans"
        >
          <Globe className="w-3 h-3 text-[#00F2FE]" />
          <span className={lang === 'en' ? 'text-[#00F2FE] font-semibold' : 'text-slate-400'}>EN</span>
          <span className="text-slate-600">/</span>
          <span className={lang === 'ko' ? 'text-[#FF2A85] font-semibold' : 'text-slate-400'}>한</span>
        </button>

        <button
          id="btn-snapshot"
          type="button"
          onClick={onSnapshot}
          title={ui.snapshotTitle}
          className="glass-panel glass-btn px-2 py-1 rounded-lg flex items-center gap-1 shrink-0 cursor-pointer font-sans text-slate-200"
        >
          <Camera className="w-3 h-3 text-[#00F2FE]" />
          <span className="hidden md:inline">PNG</span>
        </button>

        <button
          id="btn-record"
          type="button"
          onClick={onToggleRecord}
          title="WebM 60fps Video Recorder"
          className={`glass-panel glass-btn px-2 py-1 rounded-lg flex items-center gap-1 shrink-0 cursor-pointer font-sans ${
            isRecording ? 'border-rose-500/80 bg-rose-500/20 text-rose-200' : 'text-slate-200'
          }`}
        >
          {isRecording ? (
            <Square className="w-2.5 h-2.5 fill-rose-500 text-rose-500 animate-pulse" />
          ) : (
            <Video className="w-3 h-3 text-[#FF2A85]" />
          )}
          <span>{isRecording ? ui.recordStop : ui.recordStart}</span>
        </button>

        <button
          id="btn-share"
          type="button"
          onClick={onShareLink}
          title={ui.shareTitle}
          className="glass-panel glass-btn px-2 py-1 rounded-lg flex items-center gap-1 shrink-0 cursor-pointer font-sans text-slate-200"
        >
          {shareCopied ? (
            <Check className="w-3 h-3 text-emerald-400" />
          ) : (
            <Share2 className="w-3 h-3 text-[#00F2FE]" />
          )}
          <span className="hidden md:inline">{shareCopied ? ui.shareCopied : 'Share'}</span>
        </button>

        <button
          id="btn-tour"
          type="button"
          onClick={onToggleAutoTour}
          title={autoTour ? ui.tourStop : ui.tourStart}
          className={`glass-panel glass-btn px-2 py-1 rounded-lg flex items-center gap-1 shrink-0 cursor-pointer font-sans ${
            autoTour ? 'tab-active' : 'text-slate-200'
          }`}
        >
          <Compass className={`w-3 h-3 ${autoTour ? 'text-[#00F2FE] animate-spin' : 'text-slate-300'}`} />
          <span className="hidden lg:inline">{autoTour ? ui.tourStop : ui.tourStart}</span>
        </button>

        <button
          id="btn-cinema"
          type="button"
          onClick={onEnterCinema}
          title={ui.cinemaHide}
          className="glass-panel glass-btn px-2 py-1 rounded-lg flex items-center gap-1 shrink-0 cursor-pointer font-sans text-slate-200"
        >
          <EyeOff className="w-3 h-3 text-slate-300" />
          <span className="hidden xl:inline">{ui.cinemaHide}</span>
        </button>

        <span className="glass-panel px-2 py-1 rounded-lg flex items-center gap-1 shrink-0">
          <Activity className="w-3 h-3 text-emerald-400" />
          <span>{fps} FPS</span>
        </span>
        <span className="glass-panel px-2.5 py-1 rounded-lg text-[#00F2FE] truncate max-w-[180px] sm:max-w-xs">
          {statusText}
        </span>
      </div>
    </header>
  );
}
