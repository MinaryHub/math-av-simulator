import {
  Activity,
  Camera,
  Check,
  Columns2,
  Compass,
  EyeOff,
  Frame,
  Globe,
  Hourglass,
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
  splitCompare: boolean;
  bulletTime: boolean;
  onSelectMode: (mode: FormulaMode) => void;
  onToggleLanguage: () => void;
  onSnapshot: () => void;
  onExportPoster: () => void;
  onToggleRecord: () => void;
  onShareLink: () => void;
  onToggleAutoTour: () => void;
  onToggleSplitCompare: () => void;
  onToggleBulletTime: () => void;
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
  splitCompare,
  bulletTime,
  onSelectMode,
  onToggleLanguage,
  onSnapshot,
  onExportPoster,
  onToggleRecord,
  onShareLink,
  onToggleAutoTour,
  onToggleSplitCompare,
  onToggleBulletTime,
  onEnterCinema,
}: TopNavProps) {
  const ui = UI_I18N[lang];
  const formulaLabels = FORMULA_I18N[lang];

  return (
    <header className="fixed top-3 left-3 right-3 sm:right-[336px] z-20 flex flex-col gap-1.5 pointer-events-none">
      {/* Formula Selector Pills (Scrollable Single Row across all 21 Worlds) */}
      <nav
        aria-label={ui.navAria}
        className="glass-panel rounded-2xl p-1.5 flex items-center gap-1 overflow-x-auto thin-scroll pointer-events-auto"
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

      {/* Creator Tools + Visual Beauty Toolbar + Live Telemetry */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono tabular-nums text-slate-300/90 px-0.5 pointer-events-auto">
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
          id="btn-compare"
          type="button"
          onClick={onToggleSplitCompare}
          title={ui.compareTitle}
          className={`glass-panel glass-btn px-2 py-1 rounded-lg flex items-center gap-1 shrink-0 cursor-pointer font-sans ${
            splitCompare ? 'tab-active' : 'text-slate-200'
          }`}
        >
          <Columns2 className={`w-3 h-3 ${splitCompare ? 'text-[#00F2FE]' : 'text-amber-400'}`} />
          <span>{ui.compareLabel}</span>
        </button>

        <button
          id="btn-bullettime"
          type="button"
          onClick={onToggleBulletTime}
          title={ui.bulletTimeLabel}
          className={`glass-panel glass-btn px-2 py-1 rounded-lg flex items-center gap-1 shrink-0 cursor-pointer font-sans ${
            bulletTime ? 'border-purple-400/80 bg-purple-500/20 text-purple-200' : 'text-slate-200'
          }`}
        >
          <Hourglass className={`w-3 h-3 ${bulletTime ? 'text-purple-300 animate-pulse' : 'text-slate-300'}`} />
          <span className="hidden xl:inline">{bulletTime ? '0.18×' : 'Shift'}</span>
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
          id="btn-poster"
          type="button"
          onClick={onExportPoster}
          title={ui.posterTitle}
          className="glass-panel glass-btn px-2 py-1 rounded-lg flex items-center gap-1 shrink-0 cursor-pointer font-sans text-slate-200"
        >
          <Frame className="w-3 h-3 text-amber-300" />
          <span className="hidden lg:inline">{ui.posterBtn}</span>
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
          <span className="hidden lg:inline">{shareCopied ? ui.shareCopied : 'Share'}</span>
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
          <span className="hidden 2xl:inline">{autoTour ? ui.tourStop : ui.tourStart}</span>
        </button>

        <button
          id="btn-cinema"
          type="button"
          onClick={onEnterCinema}
          title={ui.cinemaHide}
          className="glass-panel glass-btn px-2 py-1 rounded-lg flex items-center gap-1 shrink-0 cursor-pointer font-sans text-slate-200"
        >
          <EyeOff className="w-3 h-3 text-slate-300" />
          <span className="hidden 2xl:inline">{ui.cinemaHide}</span>
        </button>

        <span className="glass-panel px-2 py-1 rounded-lg flex items-center gap-1 shrink-0">
          <Activity className="w-3 h-3 text-emerald-400" />
          <span>{fps} FPS</span>
        </span>
        <span className="glass-panel px-2.5 py-1 rounded-lg text-[#00F2FE] truncate max-w-[160px] sm:max-w-[230px]">
          {statusText}
        </span>
      </div>
    </header>
  );
}
