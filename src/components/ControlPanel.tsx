import { useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { UI_I18N, type Language } from '../i18n/translations';
import { CUSTOM_FORMULA_PRESETS } from '../math/expressionParser';
import {
  CHLADNI_PRESETS,
  GOLDEN_ANGLE_DEG,
  JULIA_PRESETS,
  LISSAJOUS_PRESETS,
  SUPERFORMULA_PRESETS,
} from '../math/formulas';
import { clampMaskitTrace, LIMIT_SET_PRESETS, LIMIT_TRACE_IM_RANGE, LIMIT_TRACE_RE_RANGE } from '../math/kleinian';
import { HH_ENERGY_PRESETS, isHyperbolicPQ, pqGeometry, POINCARE_PRESETS } from '../math/poincare';
import { ORBITAL_PRESETS, TURING_PRESETS } from '../math/quantumAndPhysics';
import { THEME_META } from '../three/shaders';
import type {
  CameraAnglePreset,
  ColorTheme,
  DomainPreset,
  FormulaMode,
  FourierPreset,
  FractalType,
  MusicalScale,
  PolytopeType,
  SimulatorParams,
  SynthTimbre,
  ThreeBodyPreset,
  ZeroEvent,
} from '../types';

interface ControlPanelProps {
  mode: FormulaMode;
  lang: Language;
  params: SimulatorParams;
  zetaT: number;
  detectedZeros: ZeroEvent[];
  soundOn: boolean;
  micOn: boolean;
  micError: string | null;
  volume: number;
  scale: MusicalScale;
  timbre: SynthTimbre;
  lpfHz: number;
  reverbPct: number;
  mobileOpen: boolean;
  onToggleMobile: () => void;
  onToggleSound: () => void;
  onToggleMic: () => void;
  onChangeVolume: (v: number) => void;
  onChangeScale: (s: MusicalScale) => void;
  onChangeTimbre: (t: SynthTimbre) => void;
  onUpdateParams: (next: Partial<SimulatorParams>) => void;
  onResetCamera: () => void;
  onSetCameraPreset: (preset: CameraAnglePreset) => void;
  onJumpNextZero: () => void;
  onResetZeta: (t: number) => void;
  onReplayEuler: () => void;
  onResetLorenzDefaults: () => void;
  onClearFourierTrail: () => void;
  onBurstChladni: () => void;
  onDropPendulumSwarm: () => void;
  onResampleOrbital: () => void;
  onReseedTuring: () => void;
  onResetThreeBody: () => void;
  onResetPoincareSection: () => void;
  onClearPoincareSection: () => void;
  onWaveCanvasReady: (canvas: HTMLCanvasElement | null) => void;
}

const FOURIER_PRESET_IDS: FourierPreset[] = ['heart', 'star', 'infinity', 'square'];
const THEME_IDS: ColorTheme[] = ['cyber', 'solar', 'aurora', 'arctic'];
const THREEBODY_PRESET_IDS: ThreeBodyPreset[] = ['figure8', 'butterfly', 'lagrange', 'chaos'];
const POLYTOPE_IDS: PolytopeType[] = ['tesseract', '16cell', '24cell'];
const DOMAIN_PRESET_IDS: DomainPreset[] = ['zerosPoles', 'essential', 'sineLattice', 'vortex'];
const CAMERA_PRESET_IDS: CameraAnglePreset[] = ['orbit', 'top', 'macro'];

export function ControlPanel({
  mode,
  lang,
  params,
  zetaT,
  detectedZeros,
  soundOn,
  micOn,
  micError,
  volume,
  scale,
  timbre,
  lpfHz,
  reverbPct,
  mobileOpen,
  onToggleMobile,
  onToggleSound,
  onToggleMic,
  onChangeVolume,
  onChangeScale,
  onChangeTimbre,
  onUpdateParams,
  onResetCamera,
  onSetCameraPreset,
  onJumpNextZero,
  onResetZeta,
  onReplayEuler,
  onResetLorenzDefaults,
  onClearFourierTrail,
  onBurstChladni,
  onDropPendulumSwarm,
  onResampleOrbital,
  onReseedTuring,
  onResetThreeBody,
  onResetPoincareSection,
  onClearPoincareSection,
  onWaveCanvasReady,
}: ControlPanelProps) {
  const waveRef = useRef<HTMLCanvasElement | null>(null);
  const ui = UI_I18N[lang];

  useEffect(() => {
    onWaveCanvasReady(waveRef.current);
    return () => onWaveCanvasReady(null);
  }, [onWaveCanvasReady]);

  const xRatio = params.eulerX / Math.PI;
  const eulerXLabel =
    Math.abs(xRatio - 1) < 0.008
      ? `π (${params.eulerX.toFixed(3)})`
      : `${xRatio.toFixed(2)}π (${params.eulerX.toFixed(2)})`;

  const setLimitTrace = (re: number, im: number) => {
    const [limitTraceRe, limitTraceIm] = clampMaskitTrace(re, im);
    onUpdateParams({ limitTraceRe, limitTraceIm, limitAutoMorph: false });
  };

  const navHint =
    mode === 'fourier' && params.fourierDrawMode
      ? ui.dragDrawHint
      : mode === 'turing'
        ? ui.dragPaintHint
        : mode === 'poincare'
          ? ui.dragMobiusHint
          : mode === 'domain'
            ? ui.dragPoleHint
            : mode === 'fractal'
              ? ui.dragPanZoom
              : ui.dragRotateZoom;

  const pcGeom = pqGeometry(params.poincareP, params.poincareQ);

  return (
    <>
      <button
        id="mobile-controls-toggle"
        type="button"
        onClick={onToggleMobile}
        className="sm:hidden fixed top-3 right-3 z-30 glass-panel px-3 py-2 rounded-xl text-xs font-medium text-[#00F2FE] flex items-center gap-1.5 pointer-events-auto cursor-pointer"
      >
        {mobileOpen ? <X className="w-3.5 h-3.5" /> : <SlidersHorizontal className="w-3.5 h-3.5" />}
        <span>{mobileOpen ? ui.close : ui.controls}</span>
      </button>

      <aside
        aria-label={ui.panelAria}
        className={`${
          mobileOpen ? 'flex' : 'hidden sm:flex'
        } fixed top-14 sm:top-3 right-3 z-20 w-[296px] sm:w-[314px] max-h-[calc(100vh-80px)] sm:max-h-[calc(100vh-24px)] glass-panel rounded-2xl p-4 flex-col gap-3.5 overflow-y-auto thin-scroll pointer-events-auto`}
      >
        {/* Header & Playback */}
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
          <div>
            <h1 className="text-xs font-semibold uppercase tracking-widest text-[#00F2FE]">
              Control Matrix
            </h1>
            <p className="text-[11px] text-slate-400 mt-0.5">{navHint}</p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              id="btn-play-pause"
              type="button"
              onClick={() => onUpdateParams({ paused: !params.paused })}
              title={ui.playPauseTitle}
              className="glass-btn px-2.5 py-1.5 rounded-lg text-xs font-medium text-white flex items-center gap-1 cursor-pointer"
            >
              {params.paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
              <span>{params.paused ? ui.play : ui.pause}</span>
            </button>
            <button
              id="btn-reset-camera"
              type="button"
              onClick={onResetCamera}
              title={ui.resetCameraTitle}
              className="glass-btn p-1.5 rounded-lg text-slate-200 cursor-pointer"
              aria-label={ui.resetCameraTitle}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Visual Style: 4 Color Themes + HDR Bloom */}
        <div className="rounded-xl bg-white/[0.025] border border-white/10 p-2.5 flex flex-col gap-2">
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] text-slate-400">{ui.themeLabel}</span>
            <div className="grid grid-cols-4 gap-1">
              {THEME_IDS.map((tid) => (
                <button
                  key={tid}
                  id={`theme-${tid}`}
                  type="button"
                  title={ui.themeNames[tid]}
                  onClick={() => onUpdateParams({ theme: tid })}
                  className={`px-1.5 py-1 rounded-md text-[10px] font-medium flex items-center justify-center gap-1 cursor-pointer border transition ${
                    params.theme === tid
                      ? 'border-white/60 bg-white/15 text-white'
                      : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ background: THEME_META[tid].swatch }}
                  />
                  <span className="truncate">{ui.themeNames[tid]}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">{ui.bloomLabel}</span>
              <span className="font-mono tabular-nums text-[#00F2FE]">
                {params.bloomStrength <= 0.02 ? 'OFF' : params.bloomStrength.toFixed(2)}
              </span>
            </div>
            <input
              id="slider-bloom"
              type="range"
              min={0}
              max={1.4}
              step={0.05}
              value={params.bloomStrength}
              onChange={(e) => onUpdateParams({ bloomStrength: parseFloat(e.target.value) })}
              className="cyber-slider"
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">{ui.longExposureLabel}</span>
              <span className="font-mono tabular-nums text-[#FF2A85]">
                {params.longExposure <= 0.02 ? 'OFF' : `${Math.round(params.longExposure * 100)}%`}
              </span>
            </div>
            <input
              id="slider-long-exposure"
              type="range"
              min={0}
              max={0.93}
              step={0.03}
              value={params.longExposure}
              onChange={(e) => onUpdateParams({ longExposure: parseFloat(e.target.value) })}
              className="cyber-slider magenta"
            />
          </div>

          {mode !== 'fractal' && mode !== 'turing' && mode !== 'poincare' && mode !== 'domain' && (
            <div className="grid grid-cols-3 gap-1 pt-0.5">
              {CAMERA_PRESET_IDS.map((cp) => (
                <button
                  key={cp}
                  id={`btn-cam-${cp}`}
                  type="button"
                  onClick={() => onSetCameraPreset(cp)}
                  className="glass-btn py-1 px-1.5 rounded-md text-[10px] text-slate-300 hover:text-[#00F2FE] cursor-pointer"
                >
                  {ui.cameraAngles[cp]}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Web Audio Generative Engine + Mic VJ Controls */}
        <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3 flex flex-col gap-2.5">
          <div className="flex items-center gap-1.5">
            <button
              id="btn-sound-toggle"
              type="button"
              onClick={onToggleSound}
              className={`glass-btn flex-1 py-1.5 px-2.5 rounded-xl text-xs font-semibold tracking-wide flex items-center justify-center gap-1.5 cursor-pointer ${
                soundOn ? 'sound-active' : 'text-slate-200'
              }`}
            >
              {soundOn ? (
                <Volume2 className="w-3.5 h-3.5 text-[#FF2A85]" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-400" />
              )}
              <span>{soundOn ? ui.soundOn : ui.soundOff}</span>
            </button>
            <button
              id="btn-mic-toggle"
              type="button"
              onClick={onToggleMic}
              className={`glass-btn py-1.5 px-2.5 rounded-xl text-xs font-medium flex items-center gap-1 cursor-pointer ${
                micOn ? 'sound-active' : 'text-slate-300'
              }`}
            >
              {micOn ? (
                <Mic className="w-3.5 h-3.5 text-[#FF2A85] animate-pulse" />
              ) : (
                <MicOff className="w-3.5 h-3.5 text-slate-400" />
              )}
              <span>{micOn ? ui.micOn : ui.micOff}</span>
            </button>
          </div>
          {micError && <p className="text-[10px] text-rose-400 -mt-1">{micError}</p>}

          <div className="grid grid-cols-2 gap-1.5">
            <select
              id="select-scale"
              aria-label={ui.scaleAria}
              value={scale}
              onChange={(e) => onChangeScale(e.target.value as MusicalScale)}
              className="glass-btn rounded-lg px-2 py-1.5 text-[11px] text-slate-200 bg-[#0B0F19] outline-none cursor-pointer"
            >
              <option value="lydian">Lydian</option>
              <option value="pentatonic">Pentatonic</option>
            </select>
            <select
              id="select-timbre"
              aria-label="Synth timbre"
              value={timbre}
              onChange={(e) => onChangeTimbre(e.target.value as SynthTimbre)}
              className="glass-btn rounded-lg px-2 py-1.5 text-[11px] text-slate-200 bg-[#0B0F19] outline-none cursor-pointer"
            >
              <option value="piano">{ui.timbreLabels.piano}</option>
              <option value="harp">{ui.timbreLabels.harp}</option>
              <option value="pad">{ui.timbreLabels.pad}</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-400">{ui.masterVolume}</span>
              <span className="font-mono tabular-nums text-[#FF2A85]">
                {Math.round(volume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={volume}
              onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
              className="cyber-slider magenta"
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/5 text-[11px] font-mono tabular-nums text-slate-400">
            <span>
              LPF <strong className="text-[#00F2FE]">{lpfHz} Hz</strong>
            </span>
            <span>
              Rev <strong className="text-[#FF2A85]">{reverbPct}%</strong>
            </span>
            <canvas
              ref={waveRef}
              width={76}
              height={20}
              className="rounded bg-black/30 border border-white/5"
            />
          </div>
        </div>

        {/* Common Speed Control */}
        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-xs">
            <span className="text-slate-300">{ui.simSpeed}</span>
            <span className="font-mono tabular-nums text-[#00F2FE]">
              {params.speed.toFixed(2)}×
            </span>
          </div>
          <input
            type="range"
            min={0.1}
            max={3.0}
            step={0.05}
            value={params.speed}
            onChange={(e) => onUpdateParams({ speed: parseFloat(e.target.value) })}
            className="cyber-slider"
          />
        </div>

        {/* 1. ZETA */}
        {mode === 'zeta' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.zetaScrubT}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">{zetaT.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={64}
                step={0.05}
                value={zetaT}
                onChange={(e) => onResetZeta(parseFloat(e.target.value))}
                className="cyber-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.zetaDepth3D}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">
                  {params.zetaDepth3D.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1.2}
                step={0.02}
                value={params.zetaDepth3D}
                onChange={(e) => onUpdateParams({ zetaDepth3D: parseFloat(e.target.value) })}
                className="cyber-slider"
              />
            </div>

            <div className="flex items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={onJumpNextZero}
                className="glass-btn flex-1 py-1.5 px-2.5 rounded-lg text-xs text-[#00F2FE] flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>{ui.zetaJumpZero}</span>
                <SkipForward className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onResetZeta(0)}
                className="glass-btn py-1.5 px-2.5 rounded-lg text-xs text-slate-300 cursor-pointer"
              >
                {ui.reset}
              </button>
            </div>

            <div className="text-[11px] font-mono text-slate-400 bg-black/25 rounded-lg px-2.5 py-2 border border-white/5 flex flex-wrap gap-1.5 min-h-[34px] items-center">
              {detectedZeros.length === 0 ? (
                <span className="text-slate-500">{ui.zetaWaiting}</span>
              ) : (
                detectedZeros.map((z) => (
                  <span
                    key={`${z.idx}-${z.t}`}
                    className="px-1.5 py-0.5 rounded bg-[#00F2FE]/15 text-[#00F2FE] border border-[#00F2FE]/30"
                  >
                    #{z.idx} t={z.t.toFixed(2)}
                  </span>
                ))
              )}
            </div>
          </div>
        )}

        {/* 2. EULER */}
        {mode === 'euler' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.eulerOrderN}</span>
                <span className="font-mono tabular-nums text-[#FF2A85]">{params.eulerN}</span>
              </div>
              <input
                type="range"
                min={1}
                max={24}
                step={1}
                value={params.eulerN}
                onChange={(e) => onUpdateParams({ eulerN: parseInt(e.target.value, 10) })}
                className="cyber-slider magenta"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.eulerAngleX}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">{eulerXLabel}</span>
              </div>
              <input
                type="range"
                min={0.2}
                max={Math.PI * 2}
                step={0.01}
                value={params.eulerX}
                onChange={(e) => onUpdateParams({ eulerX: parseFloat(e.target.value) })}
                className="cyber-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.eulerHeight3D}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">
                  {params.eulerHeight3D.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={params.eulerHeight3D}
                onChange={(e) => onUpdateParams({ eulerHeight3D: parseFloat(e.target.value) })}
                className="cyber-slider"
              />
            </div>

            <div className="flex items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  onUpdateParams({ eulerX: Math.PI, eulerAutoAnim: true });
                  onReplayEuler();
                }}
                className="glass-btn flex-1 py-1.5 px-2.5 rounded-lg text-xs text-[#FF2A85] cursor-pointer"
              >
                {ui.eulerPiPreset}
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateParams({ eulerAutoAnim: true });
                  onReplayEuler();
                }}
                className="glass-btn py-1.5 px-2.5 rounded-lg text-xs text-slate-200 cursor-pointer"
              >
                {ui.replay}
              </button>
            </div>

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer pt-0.5">
              <span>{ui.eulerAutoAnim}</span>
              <input
                type="checkbox"
                checked={params.eulerAutoAnim}
                onChange={(e) => onUpdateParams({ eulerAutoAnim: e.target.checked })}
                className="accent-[#00F2FE] w-4 h-4 cursor-pointer"
              />
            </label>
          </div>
        )}

        {/* 3. LORENZ */}
        {mode === 'lorenz' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.lorenzSigma}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">
                  {params.sigma.toFixed(1)}
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={25}
                step={0.2}
                value={params.sigma}
                onChange={(e) => onUpdateParams({ sigma: parseFloat(e.target.value) })}
                className="cyber-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.lorenzRho}</span>
                <span className="font-mono tabular-nums text-[#FF2A85]">
                  {params.rho.toFixed(1)}
                </span>
              </div>
              <input
                type="range"
                min={8}
                max={48}
                step={0.2}
                value={params.rho}
                onChange={(e) => onUpdateParams({ rho: parseFloat(e.target.value) })}
                className="cyber-slider magenta"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.lorenzBeta}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">
                  {params.beta.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={6.0}
                step={0.05}
                value={params.beta}
                onChange={(e) => onUpdateParams({ beta: parseFloat(e.target.value) })}
                className="cyber-slider"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={params.lorenzAutoOrbit}
                  onChange={(e) => onUpdateParams({ lorenzAutoOrbit: e.target.checked })}
                  className="accent-[#00F2FE] w-3.5 h-3.5 cursor-pointer"
                />
                <span>{ui.autoOrbit}</span>
              </label>
              <button
                type="button"
                onClick={onResetLorenzDefaults}
                className="glass-btn py-1 px-2.5 rounded-lg text-xs text-slate-200 cursor-pointer"
              >
                {ui.lorenzRestore}
              </button>
            </div>
          </div>
        )}

        {/* 4. FOURIER */}
        {mode === 'fourier' && (
          <div className="flex flex-col gap-3">
            <button
              id="btn-fourier-draw"
              type="button"
              onClick={() => onUpdateParams({ fourierDrawMode: !params.fourierDrawMode })}
              className={`glass-btn py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer border transition ${
                params.fourierDrawMode
                  ? 'border-[#00F2FE] bg-[#00F2FE]/20 text-white shadow-[0_0_14px_rgba(0,242,254,0.35)]'
                  : 'border-[#00F2FE]/35 text-[#00F2FE] hover:bg-[#00F2FE]/10'
              }`}
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>{params.fourierDrawMode ? ui.fourierDrawActive : ui.fourierDrawBtn}</span>
            </button>

            <div className="grid grid-cols-2 gap-1.5">
              {FOURIER_PRESET_IDS.map((pid) => (
                <button
                  key={pid}
                  type="button"
                  onClick={() => onUpdateParams({ fourierPreset: pid, fourierDrawMode: false })}
                  className={`glass-btn py-1.5 px-2 rounded-lg text-xs cursor-pointer ${
                    params.fourierPreset === pid ? 'tab-active' : 'text-slate-300'
                  }`}
                >
                  {ui.fourierPresets[pid]}
                </button>
              ))}
              {params.fourierPreset === 'drawn' && (
                <button
                  type="button"
                  onClick={() => onUpdateParams({ fourierPreset: 'drawn', fourierDrawMode: false })}
                  className="col-span-2 glass-btn py-1.5 px-2 rounded-lg text-xs cursor-pointer tab-active"
                >
                  {ui.fourierPresets.drawn}
                </button>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.fourierTerms}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">
                  {ui.fourierCirclesUnit(params.fourierTerms)}
                </span>
              </div>
              <input
                id="slider-fourier-terms"
                type="range"
                min={1}
                max={32}
                step={1}
                value={params.fourierTerms}
                onChange={(e) => onUpdateParams({ fourierTerms: parseInt(e.target.value, 10) })}
                className="cyber-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.fourierDepth3D}</span>
                <span className="font-mono tabular-nums text-[#FF2A85]">
                  {params.fourierDepth3D.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1.2}
                step={0.02}
                value={params.fourierDepth3D}
                onChange={(e) => onUpdateParams({ fourierDepth3D: parseFloat(e.target.value) })}
                className="cyber-slider magenta"
              />
            </div>

            <button
              type="button"
              onClick={onClearFourierTrail}
              className="glass-btn py-1.5 px-2.5 rounded-lg text-xs text-slate-200 cursor-pointer"
            >
              {ui.fourierClear}
            </button>
          </div>
        )}

        {/* 5. PHYLLOTAXIS */}
        {mode === 'phyllotaxis' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.phylloAngle}</span>
                <span className="font-mono tabular-nums text-amber-400">
                  {params.phylloAngleDeg.toFixed(3)}°
                </span>
              </div>
              <input
                type="range"
                min={136.8}
                max={138.2}
                step={0.002}
                value={params.phylloAngleDeg}
                onChange={(e) =>
                  onUpdateParams({
                    phylloAngleDeg: parseFloat(e.target.value),
                    phylloAutoSweep: false,
                  })
                }
                className="cyber-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.phylloCount}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">
                  {params.phylloCount.toLocaleString()}
                </span>
              </div>
              <input
                type="range"
                min={500}
                max={12000}
                step={250}
                value={params.phylloCount}
                onChange={(e) => onUpdateParams({ phylloCount: parseInt(e.target.value, 10) })}
                className="cyber-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.phylloDome}</span>
                <span className="font-mono tabular-nums text-[#FF2A85]">
                  {params.phylloDome.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1.5}
                step={0.05}
                value={params.phylloDome}
                onChange={(e) => onUpdateParams({ phylloDome: parseFloat(e.target.value) })}
                className="cyber-slider magenta"
              />
            </div>

            <button
              type="button"
              onClick={() =>
                onUpdateParams({ phylloAngleDeg: GOLDEN_ANGLE_DEG, phylloAutoSweep: false })
              }
              className="glass-btn py-1.5 px-2 rounded-lg text-xs text-amber-300 flex items-center justify-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              <span>{ui.phylloLockGolden}</span>
            </button>

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>{ui.phylloAutoSweep}</span>
              <input
                type="checkbox"
                checked={params.phylloAutoSweep}
                onChange={(e) => onUpdateParams({ phylloAutoSweep: e.target.checked })}
                className="accent-[#00F2FE] w-4 h-4 cursor-pointer"
              />
            </label>
          </div>
        )}

        {/* 6. GPU FRACTAL */}
        {mode === 'fractal' && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-1.5">
              {(['julia', 'mandelbrot'] as FractalType[]).map((ft) => (
                <button
                  key={ft}
                  type="button"
                  onClick={() => onUpdateParams({ fractalType: ft })}
                  className={`glass-btn py-1.5 px-2 rounded-lg text-xs cursor-pointer ${
                    params.fractalType === ft ? 'tab-active' : 'text-slate-300'
                  }`}
                >
                  {ft === 'julia' ? ui.fractalJulia : ui.fractalMandelbrot}
                </button>
              ))}
            </div>

            {params.fractalType === 'julia' && (
              <>
                <div className="grid grid-cols-2 gap-1.5">
                  {JULIA_PRESETS.map((jp, idx) => (
                    <button
                      key={jp.name}
                      type="button"
                      onClick={() =>
                        onUpdateParams({
                          fractalCRe: jp.re,
                          fractalCIm: jp.im,
                          fractalAutoMorph: false,
                        })
                      }
                      className="glass-btn py-1 px-2 rounded-lg text-[11px] text-slate-200 cursor-pointer"
                    >
                      {ui.juliaPresetNames[idx] ?? jp.name}
                    </button>
                  ))}
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">Re(c)</span>
                    <span className="font-mono tabular-nums text-[#00F2FE]">
                      {params.fractalCRe.toFixed(3)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-1.2}
                    max={0.6}
                    step={0.005}
                    value={params.fractalCRe}
                    onChange={(e) =>
                      onUpdateParams({
                        fractalCRe: parseFloat(e.target.value),
                        fractalAutoMorph: false,
                      })
                    }
                    className="cyber-slider"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">Im(c)</span>
                    <span className="font-mono tabular-nums text-[#FF2A85]">
                      {params.fractalCIm.toFixed(3)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-1.0}
                    max={1.0}
                    step={0.005}
                    value={params.fractalCIm}
                    onChange={(e) =>
                      onUpdateParams({
                        fractalCIm: parseFloat(e.target.value),
                        fractalAutoMorph: false,
                      })
                    }
                    className="cyber-slider magenta"
                  />
                </div>

                <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                  <span>{ui.fractalAutoMorph}</span>
                  <input
                    type="checkbox"
                    checked={params.fractalAutoMorph}
                    onChange={(e) => onUpdateParams({ fractalAutoMorph: e.target.checked })}
                    className="accent-[#FF2A85] w-4 h-4 cursor-pointer"
                  />
                </label>
              </>
            )}

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.fractalBaseZoom}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">
                  {params.fractalZoom.toFixed(1)}×
                </span>
              </div>
              <input
                type="range"
                min={0.6}
                max={24}
                step={0.2}
                value={params.fractalZoom}
                onChange={(e) => onUpdateParams({ fractalZoom: parseFloat(e.target.value) })}
                className="cyber-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.fractalIterations}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">
                  {params.fractalMaxIter}
                </span>
              </div>
              <input
                type="range"
                min={48}
                max={280}
                step={8}
                value={params.fractalMaxIter}
                onChange={(e) => onUpdateParams({ fractalMaxIter: parseInt(e.target.value, 10) })}
                className="cyber-slider"
              />
            </div>
          </div>
        )}

        {/* 7. HOPF */}
        {mode === 'hopf' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.hopfDensity}</span>
                <span className="font-mono tabular-nums text-[#A78BFA]">
                  {ui.hopfFibersUnit(params.hopfFibers)}
                </span>
              </div>
              <input
                type="range"
                min={12}
                max={72}
                step={4}
                value={params.hopfFibers}
                onChange={(e) => onUpdateParams({ hopfFibers: parseInt(e.target.value, 10) })}
                className="cyber-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.hopfLayers}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">
                  {params.hopfLayers} Layers
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                step={1}
                value={params.hopfLayers}
                onChange={(e) => onUpdateParams({ hopfLayers: parseInt(e.target.value, 10) })}
                className="cyber-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.hopfRot4D}</span>
                <span className="font-mono tabular-nums text-[#FF2A85]">
                  {params.hopfRot4D.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={2.0}
                step={0.05}
                value={params.hopfRot4D}
                onChange={(e) => onUpdateParams({ hopfRot4D: parseFloat(e.target.value) })}
                className="cyber-slider magenta"
              />
            </div>

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>{ui.hopfAutoOrbit}</span>
              <input
                type="checkbox"
                checked={params.hopfAutoOrbit}
                onChange={(e) => onUpdateParams({ hopfAutoOrbit: e.target.checked })}
                className="accent-[#00F2FE] w-4 h-4 cursor-pointer"
              />
            </label>
          </div>
        )}

        {/* 8. CHLADNI */}
        {mode === 'chladni' && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-1.5">
              {CHLADNI_PRESETS.map((cp, idx) => (
                <button
                  key={cp.label}
                  type="button"
                  onClick={() =>
                    onUpdateParams({ chladniN: cp.n, chladniM: cp.m, chladniAutoCycle: false })
                  }
                  className="glass-btn py-1 px-2 rounded-lg text-[11px] text-slate-200 cursor-pointer"
                >
                  {ui.chladniPresetLabels[idx] ?? cp.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.chladniModeN}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">{params.chladniN}</span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                step={1}
                value={params.chladniN}
                onChange={(e) =>
                  onUpdateParams({
                    chladniN: parseInt(e.target.value, 10),
                    chladniAutoCycle: false,
                  })
                }
                className="cyber-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.chladniModeM}</span>
                <span className="font-mono tabular-nums text-[#FF2A85]">{params.chladniM}</span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                step={1}
                value={params.chladniM}
                onChange={(e) =>
                  onUpdateParams({
                    chladniM: parseInt(e.target.value, 10),
                    chladniAutoCycle: false,
                  })
                }
                className="cyber-slider magenta"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.chladniWave3D}</span>
                <span className="font-mono tabular-nums text-[#2DD4BF]">
                  {params.chladniWave3D.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1.2}
                step={0.05}
                value={params.chladniWave3D}
                onChange={(e) => onUpdateParams({ chladniWave3D: parseFloat(e.target.value) })}
                className="cyber-slider"
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={params.chladniAutoCycle}
                  onChange={(e) => onUpdateParams({ chladniAutoCycle: e.target.checked })}
                  className="accent-[#2DD4BF] w-3.5 h-3.5 cursor-pointer"
                />
                <span>{ui.chladniAutoCycle}</span>
              </label>
              <button
                type="button"
                onClick={onBurstChladni}
                className="glass-btn py-1 px-2.5 rounded-lg text-xs text-[#2DD4BF] cursor-pointer"
              >
                {ui.chladniReseed}
              </button>
            </div>
          </div>
        )}

        {/* 9. KLEIN BOTTLE */}
        {mode === 'klein' && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onUpdateParams({ kleinMorph: 0 })}
                className={`glass-btn py-1.5 px-2 rounded-lg text-xs cursor-pointer ${
                  params.kleinMorph < 0.2 ? 'tab-active' : 'text-slate-300'
                }`}
              >
                {ui.kleinTorusBtn}
              </button>
              <button
                type="button"
                onClick={() => onUpdateParams({ kleinMorph: 1 })}
                className={`glass-btn py-1.5 px-2 rounded-lg text-xs cursor-pointer ${
                  params.kleinMorph > 0.8 ? 'tab-active' : 'text-slate-300'
                }`}
              >
                {ui.kleinBottleBtn}
              </button>
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.kleinMorph}</span>
                <span className="font-mono tabular-nums text-[#C084FC]">
                  {Math.round(params.kleinMorph * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={params.kleinMorph}
                onChange={(e) => onUpdateParams({ kleinMorph: parseFloat(e.target.value) })}
                className="cyber-slider magenta"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.kleinRadius}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">
                  {params.kleinRadius.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={1.4}
                max={3.4}
                step={0.05}
                value={params.kleinRadius}
                onChange={(e) => onUpdateParams({ kleinRadius: parseFloat(e.target.value) })}
                className="cyber-slider"
              />
            </div>

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>{ui.autoOrbit}</span>
              <input
                type="checkbox"
                checked={params.kleinAutoOrbit}
                onChange={(e) => onUpdateParams({ kleinAutoOrbit: e.target.checked })}
                className="accent-[#C084FC] w-4 h-4 cursor-pointer"
              />
            </label>
          </div>
        )}

        {/* 10. LISSAJOUS */}
        {mode === 'lissajous' && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-1.5">
              {LISSAJOUS_PRESETS.map((lp, idx) => (
                <button
                  key={`${lp.a}-${lp.b}-${lp.c}`}
                  type="button"
                  onClick={() => onUpdateParams({ lissA: lp.a, lissB: lp.b, lissC: lp.c })}
                  className="glass-btn py-1 px-2 rounded-lg text-[11px] text-slate-200 cursor-pointer"
                >
                  {ui.lissPresetLabels[idx]}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.lissFreqA}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">{params.lissA}</span>
              </div>
              <input
                type="range"
                min={1}
                max={9}
                step={1}
                value={params.lissA}
                onChange={(e) => onUpdateParams({ lissA: parseInt(e.target.value, 10) })}
                className="cyber-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.lissFreqB}</span>
                <span className="font-mono tabular-nums text-[#FF2A85]">{params.lissB}</span>
              </div>
              <input
                type="range"
                min={1}
                max={9}
                step={1}
                value={params.lissB}
                onChange={(e) => onUpdateParams({ lissB: parseInt(e.target.value, 10) })}
                className="cyber-slider magenta"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.lissFreqC}</span>
                <span className="font-mono tabular-nums text-[#22D3EE]">{params.lissC}</span>
              </div>
              <input
                type="range"
                min={1}
                max={9}
                step={1}
                value={params.lissC}
                onChange={(e) => onUpdateParams({ lissC: parseInt(e.target.value, 10) })}
                className="cyber-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.lissPhaseSpeed}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">
                  {params.lissPhaseSpeed.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={2.0}
                step={0.05}
                value={params.lissPhaseSpeed}
                onChange={(e) => onUpdateParams({ lissPhaseSpeed: parseFloat(e.target.value) })}
                className="cyber-slider"
              />
            </div>

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>{ui.autoOrbit}</span>
              <input
                type="checkbox"
                checked={params.lissAutoOrbit}
                onChange={(e) => onUpdateParams({ lissAutoOrbit: e.target.checked })}
                className="accent-[#22D3EE] w-4 h-4 cursor-pointer"
              />
            </label>
          </div>
        )}

        {/* 11. SUPERFORMULA */}
        {mode === 'superformula' && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-1.5">
              {SUPERFORMULA_PRESETS.map((sp, idx) => (
                <button
                  key={`${sp.m}-${sp.n1}`}
                  type="button"
                  onClick={() =>
                    onUpdateParams({
                      superM: sp.m,
                      superN1: sp.n1,
                      superN23: sp.n23,
                      superAutoMorph: false,
                    })
                  }
                  className="glass-btn py-1 px-2 rounded-lg text-[11px] text-slate-200 cursor-pointer"
                >
                  {ui.superPresetLabels[idx]}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.superM}</span>
                <span className="font-mono tabular-nums text-[#FB7185]">{params.superM}</span>
              </div>
              <input
                type="range"
                min={1}
                max={16}
                step={1}
                value={params.superM}
                onChange={(e) =>
                  onUpdateParams({ superM: parseInt(e.target.value, 10), superAutoMorph: false })
                }
                className="cyber-slider magenta"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.superN1}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">
                  {params.superN1.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0.2}
                max={2.2}
                step={0.05}
                value={params.superN1}
                onChange={(e) =>
                  onUpdateParams({ superN1: parseFloat(e.target.value), superAutoMorph: false })
                }
                className="cyber-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.superN23}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">
                  {params.superN23.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0.25}
                max={3.5}
                step={0.05}
                value={params.superN23}
                onChange={(e) =>
                  onUpdateParams({ superN23: parseFloat(e.target.value), superAutoMorph: false })
                }
                className="cyber-slider"
              />
            </div>

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>{ui.superAutoMorph}</span>
              <input
                type="checkbox"
                checked={params.superAutoMorph}
                onChange={(e) => onUpdateParams({ superAutoMorph: e.target.checked })}
                className="accent-[#FB7185] w-4 h-4 cursor-pointer"
              />
            </label>
          </div>
        )}

        {/* 12. DOUBLE PENDULUM */}
        {mode === 'pendulum' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.pendAngle}</span>
                <span className="font-mono tabular-nums text-emerald-400">
                  {params.pendAngleDeg}°
                </span>
              </div>
              <input
                type="range"
                min={60}
                max={178}
                step={2}
                value={params.pendAngleDeg}
                onChange={(e) => onUpdateParams({ pendAngleDeg: parseInt(e.target.value, 10) })}
                className="cyber-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.pendGravity}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">
                  {params.pendGravity.toFixed(1)}
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={20}
                step={0.5}
                value={params.pendGravity}
                onChange={(e) => onUpdateParams({ pendGravity: parseFloat(e.target.value) })}
                className="cyber-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.pendMassRatio}</span>
                <span className="font-mono tabular-nums text-[#FF2A85]">
                  {params.pendMassRatio.toFixed(1)}×
                </span>
              </div>
              <input
                type="range"
                min={0.3}
                max={3.0}
                step={0.1}
                value={params.pendMassRatio}
                onChange={(e) => onUpdateParams({ pendMassRatio: parseFloat(e.target.value) })}
                className="cyber-slider magenta"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.pendSwarm}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">
                  {params.pendSwarmCount}×
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={48}
                step={1}
                value={params.pendSwarmCount}
                onChange={(e) => onUpdateParams({ pendSwarmCount: parseInt(e.target.value, 10) })}
                className="cyber-slider"
              />
            </div>

            <button
              type="button"
              onClick={onDropPendulumSwarm}
              className="glass-btn py-1.5 px-2.5 rounded-lg text-xs text-emerald-300 cursor-pointer"
            >
              {ui.pendDropAgain}
            </button>
          </div>
        )}

        {/* 13. QUANTUM HYDROGEN ORBITALS */}
        {mode === 'orbital' && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-1.5">
              {ORBITAL_PRESETS.map((op) => (
                <button
                  key={op.tag}
                  type="button"
                  onClick={() => onUpdateParams({ orbN: op.n, orbL: op.l, orbM: op.m })}
                  className={`glass-btn py-1.5 px-2 rounded-lg text-xs font-mono cursor-pointer ${
                    params.orbN === op.n && params.orbL === op.l && params.orbM === op.m
                      ? 'tab-active'
                      : 'text-slate-200'
                  }`}
                >
                  {op.tag} ({op.n},{op.l},{op.m})
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.orbN}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">{params.orbN}</span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                step={1}
                value={params.orbN}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  const l = Math.min(n - 1, params.orbL);
                  const m = Math.max(-l, Math.min(l, params.orbM));
                  onUpdateParams({ orbN: n, orbL: l, orbM: m });
                }}
                className="cyber-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.orbL}</span>
                <span className="font-mono tabular-nums text-[#FF2A85]">{params.orbL}</span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(0, params.orbN - 1)}
                step={1}
                value={params.orbL}
                onChange={(e) => {
                  const l = parseInt(e.target.value, 10);
                  const m = Math.max(-l, Math.min(l, params.orbM));
                  onUpdateParams({ orbL: l, orbM: m });
                }}
                className="cyber-slider magenta"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.orbM}</span>
                <span className="font-mono tabular-nums text-[#38BDF8]">{params.orbM}</span>
              </div>
              <input
                type="range"
                min={-params.orbL}
                max={params.orbL}
                step={1}
                value={params.orbM}
                onChange={(e) => onUpdateParams({ orbM: parseInt(e.target.value, 10) })}
                className="cyber-slider"
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={params.orbAutoOrbit}
                  onChange={(e) => onUpdateParams({ orbAutoOrbit: e.target.checked })}
                  className="accent-[#38BDF8] w-3.5 h-3.5 cursor-pointer"
                />
                <span>{ui.autoOrbit}</span>
              </label>
              <button
                type="button"
                onClick={onResampleOrbital}
                className="glass-btn py-1 px-2.5 rounded-lg text-xs text-[#38BDF8] cursor-pointer"
              >
                {ui.orbResample}
              </button>
            </div>
          </div>
        )}

        {/* 14. GRAY-SCOTT TURING REACTION-DIFFUSION */}
        {mode === 'turing' && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-1.5">
              {TURING_PRESETS.map((tp, idx) => (
                <button
                  key={tp.id}
                  type="button"
                  onClick={() => onUpdateParams({ turingFeed: tp.feed, turingKill: tp.kill })}
                  className="glass-btn py-1 px-2 rounded-lg text-[11px] text-slate-200 cursor-pointer"
                >
                  {ui.turingPresetLabels[idx]}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.turingFeed}</span>
                <span className="font-mono tabular-nums text-[#4ADE80]">
                  {params.turingFeed.toFixed(4)}
                </span>
              </div>
              <input
                type="range"
                min={0.014}
                max={0.075}
                step={0.0005}
                value={params.turingFeed}
                onChange={(e) => onUpdateParams({ turingFeed: parseFloat(e.target.value) })}
                className="cyber-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.turingKill}</span>
                <span className="font-mono tabular-nums text-[#FF2A85]">
                  {params.turingKill.toFixed(4)}
                </span>
              </div>
              <input
                type="range"
                min={0.045}
                max={0.072}
                step={0.0005}
                value={params.turingKill}
                onChange={(e) => onUpdateParams({ turingKill: parseFloat(e.target.value) })}
                className="cyber-slider magenta"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.turingBrush}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">
                  {(params.turingBrush * 100).toFixed(1)}%
                </span>
              </div>
              <input
                type="range"
                min={0.015}
                max={0.08}
                step={0.005}
                value={params.turingBrush}
                onChange={(e) => onUpdateParams({ turingBrush: parseFloat(e.target.value) })}
                className="cyber-slider"
              />
            </div>

            <button
              type="button"
              onClick={onReseedTuring}
              className="glass-btn py-1.5 px-2.5 rounded-lg text-xs text-emerald-300 cursor-pointer"
            >
              {ui.turingReseed}
            </button>
          </div>
        )}

        {/* 15. THREE-BODY PROBLEM */}
        {mode === 'threebody' && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-1.5">
              {THREEBODY_PRESET_IDS.map((pid) => (
                <button
                  key={pid}
                  type="button"
                  onClick={() => onUpdateParams({ tbPreset: pid, tbMass3: 1.0 })}
                  className={`glass-btn py-1.5 px-2 rounded-lg text-xs cursor-pointer ${
                    params.tbPreset === pid ? 'tab-active' : 'text-slate-300'
                  }`}
                >
                  {ui.tbPresets[pid]}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.tbMass3}</span>
                <span className="font-mono tabular-nums text-amber-300">
                  {params.tbMass3.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1.6}
                step={0.01}
                value={params.tbMass3}
                onChange={(e) => onUpdateParams({ tbMass3: parseFloat(e.target.value) })}
                className="cyber-slider magenta"
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={params.tbAutoOrbit}
                  onChange={(e) => onUpdateParams({ tbAutoOrbit: e.target.checked })}
                  className="accent-amber-400 w-3.5 h-3.5 cursor-pointer"
                />
                <span>{ui.autoOrbit}</span>
              </label>
              <button
                type="button"
                onClick={onResetThreeBody}
                className="glass-btn py-1 px-2.5 rounded-lg text-xs text-amber-300 cursor-pointer"
              >
                {ui.tbResetOrbit}
              </button>
            </div>
          </div>
        )}

        {/* 16. BLACK HOLE GRAVITATIONAL LENSING */}
        {mode === 'blackhole' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.bhMass}</span>
                <span className="font-mono tabular-nums text-orange-400">
                  {params.bhMass.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0.55}
                max={1.75}
                step={0.05}
                value={params.bhMass}
                onChange={(e) => onUpdateParams({ bhMass: parseFloat(e.target.value) })}
                className="cyber-slider magenta"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.bhDiskGlow}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">
                  {params.bhDiskGlow.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0.4}
                max={2.2}
                step={0.05}
                value={params.bhDiskGlow}
                onChange={(e) => onUpdateParams({ bhDiskGlow: parseFloat(e.target.value) })}
                className="cyber-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.bhTilt}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">
                  {Math.round((params.bhTilt * 180) / Math.PI)}°
                </span>
              </div>
              <input
                type="range"
                min={-0.65}
                max={0.65}
                step={0.02}
                value={params.bhTilt}
                onChange={(e) => onUpdateParams({ bhTilt: parseFloat(e.target.value) })}
                className="cyber-slider"
              />
            </div>

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>{ui.autoOrbit}</span>
              <input
                type="checkbox"
                checked={params.bhAutoOrbit}
                onChange={(e) => onUpdateParams({ bhAutoOrbit: e.target.checked })}
                className="accent-orange-400 w-4 h-4 cursor-pointer"
              />
            </label>
          </div>
        )}

        {/* 18. POINCARÉ DISK · HYPERBOLIC {p,q} TILING */}
        {mode === 'poincare' && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-3 gap-1.5">
              {POINCARE_PRESETS.map((pr) => {
                const active = params.poincareP === pr.p && params.poincareQ === pr.q;
                return (
                  <button
                    key={`${pr.p}-${pr.q}`}
                    type="button"
                    onClick={() => onUpdateParams({ poincareP: pr.p, poincareQ: pr.q })}
                    className={`glass-btn py-1.5 px-2 rounded-lg text-xs font-serif italic cursor-pointer ${
                      active ? 'tab-active' : 'text-slate-300'
                    }`}
                  >
                    {`{${pr.p}, ${pr.q}}`}
                  </button>
                );
              })}
            </div>

            {(
              [
                ['poincareP', ui.pcP, params.poincareP, 'text-indigo-300', 'cyber-slider'],
                ['poincareQ', ui.pcQ, params.poincareQ, 'text-[#FF2A85]', 'cyber-slider magenta'],
              ] as const
            ).map(([key, label, value, color, cls]) => (
              <div key={key} className="flex flex-col gap-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">{label}</span>
                  <span className={`font-mono tabular-nums ${color}`}>{value}</span>
                </div>
                <input
                  id={key === 'poincareP' ? 'slider-poincare-p' : undefined}
                  type="range"
                  min={3}
                  max={12}
                  step={1}
                  value={value}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    const p = key === 'poincareP' ? v : params.poincareP;
                    const q = key === 'poincareQ' ? v : params.poincareQ;
                    // Keep the tiling hyperbolic: nudge the other index if needed
                    if (isHyperbolicPQ(p, q)) onUpdateParams({ [key]: v });
                    else if (key === 'poincareP') {
                      let qq = q;
                      while (!isHyperbolicPQ(p, qq) && qq < 12) qq++;
                      onUpdateParams({ poincareP: p, poincareQ: qq });
                    } else {
                      let pp = p;
                      while (!isHyperbolicPQ(pp, q) && pp < 12) pp++;
                      onUpdateParams({ poincareP: pp, poincareQ: q });
                    }
                  }}
                  className={cls}
                />
              </div>
            ))}
            <p className="text-[10px] text-slate-400 -mt-1.5">{ui.pcRule}</p>

            <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono tabular-nums text-slate-400">
              <span className="rounded-lg bg-black/25 border border-white/5 px-2 py-1">
                ∠ <strong className="text-indigo-200">{pcGeom.interiorDeg.toFixed(1)}°</strong>
              </span>
              <span className="rounded-lg bg-black/25 border border-white/5 px-2 py-1">
                A <strong className="text-amber-200">{pcGeom.areaOverPi.toFixed(3)}π</strong>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {(['disk', 'halfplane'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onUpdateParams({ poincareModel: m })}
                  className={`glass-btn py-1.5 px-2 rounded-lg text-xs cursor-pointer ${
                    params.poincareModel === m ? 'tab-active' : 'text-slate-300'
                  }`}
                >
                  {m === 'disk' ? ui.pcModelDisk : ui.pcModelHalf}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={params.poincareFlow}
                  onChange={(e) => onUpdateParams({ poincareFlow: e.target.checked })}
                  className="accent-indigo-400 w-3.5 h-3.5 cursor-pointer"
                />
                <span>{ui.pcFlow}</span>
              </label>
              <button
                type="button"
                onClick={onResetCamera}
                className="glass-btn py-1 px-2.5 rounded-lg text-xs text-indigo-300 cursor-pointer"
              >
                {ui.pcRecentre}
              </button>
            </div>
          </div>
        )}

        {/* 19. POINCARÉ SECTION · HÉNON–HEILES */}
        {mode === 'poincaresection' && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-3 gap-1.5">
              {HH_ENERGY_PRESETS.map((pr) => (
                <button
                  key={pr.key}
                  type="button"
                  onClick={() => onUpdateParams({ hhEnergy: pr.e })}
                  className={`glass-btn py-1.5 px-1.5 rounded-lg text-[11px] cursor-pointer ${
                    Math.abs(params.hhEnergy - pr.e) < 0.0006 ? 'tab-active' : 'text-slate-300'
                  }`}
                >
                  {ui.hhPresets[pr.key]}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.hhEnergy}</span>
                <span className="font-mono tabular-nums text-lime-300">
                  {params.hhEnergy.toFixed(4)}{' '}
                  <span className="text-slate-500">({(params.hhEnergy * 6).toFixed(2)}·⅙)</span>
                </span>
              </div>
              <input
                type="range"
                min={0.02}
                max={0.1655}
                step={0.0005}
                value={params.hhEnergy}
                onChange={(e) => onUpdateParams({ hhEnergy: parseFloat(e.target.value) })}
                className="cyber-slider magenta"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.hhOrbits}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">{params.hhOrbits}</span>
              </div>
              <input
                type="range"
                min={8}
                max={48}
                step={4}
                value={params.hhOrbits}
                onChange={(e) => onUpdateParams({ hhOrbits: parseInt(e.target.value, 10) })}
                className="cyber-slider"
              />
            </div>

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>{ui.hhTrails}</span>
              <input
                type="checkbox"
                checked={params.hhTrails}
                onChange={(e) => onUpdateParams({ hhTrails: e.target.checked })}
                className="accent-lime-400 w-4 h-4 cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>{ui.autoOrbit}</span>
              <input
                type="checkbox"
                checked={params.hhAutoOrbit}
                onChange={(e) => onUpdateParams({ hhAutoOrbit: e.target.checked })}
                className="accent-lime-400 w-4 h-4 cursor-pointer"
              />
            </label>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={onClearPoincareSection}
                className="glass-btn py-1 px-2.5 rounded-lg text-xs text-slate-200 cursor-pointer"
              >
                {ui.hhClear}
              </button>
              <button
                type="button"
                onClick={onResetPoincareSection}
                className="glass-btn py-1 px-2.5 rounded-lg text-xs text-lime-300 cursor-pointer"
              >
                {ui.hhReseed}
              </button>
            </div>
          </div>
        )}

        {/* 17. CUSTOM PARAMETRIC FORMULA SANDBOX */}
        {mode === 'custom' && (
          <div className="flex flex-col gap-2.5">
            <div className="grid grid-cols-2 gap-1.5">
              {CUSTOM_FORMULA_PRESETS.map((cp, idx) => (
                <button
                  key={cp.id}
                  type="button"
                  onClick={() =>
                    onUpdateParams({
                      customX: cp.x,
                      customY: cp.y,
                      customZ: cp.z,
                      customA: cp.a,
                      customB: cp.b,
                    })
                  }
                  className="glass-btn py-1 px-2 rounded-lg text-[11px] text-slate-200 cursor-pointer"
                >
                  {ui.customPresetLabels[idx]}
                </button>
              ))}
            </div>

            {(['customX', 'customY', 'customZ'] as const).map((field, idx) => (
              <label key={field} className="flex items-center gap-2 text-xs">
                <span className="font-mono text-[#00F2FE] w-7 shrink-0">
                  {['x(t)', 'y(t)', 'z(t)'][idx]}
                </span>
                <input
                  type="text"
                  value={params[field]}
                  onChange={(e) => onUpdateParams({ [field]: e.target.value })}
                  spellCheck={false}
                  className="flex-1 bg-black/40 border border-white/15 rounded-lg px-2 py-1 font-mono text-[11px] text-white outline-none focus:border-[#00F2FE]/70 select-text"
                />
              </label>
            ))}

            <p className="text-[10px] text-slate-400">{ui.customHint}</p>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.customParamA}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">
                  {params.customA.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0.2}
                max={6.0}
                step={0.05}
                value={params.customA}
                onChange={(e) => onUpdateParams({ customA: parseFloat(e.target.value) })}
                className="cyber-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.customParamB}</span>
                <span className="font-mono tabular-nums text-[#FF2A85]">
                  {params.customB.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0.2}
                max={6.0}
                step={0.05}
                value={params.customB}
                onChange={(e) => onUpdateParams({ customB: parseFloat(e.target.value) })}
                className="cyber-slider magenta"
              />
            </div>

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>{ui.autoOrbit}</span>
              <input
                type="checkbox"
                checked={params.customAutoOrbit}
                onChange={(e) => onUpdateParams({ customAutoOrbit: e.target.checked })}
                className="accent-pink-400 w-4 h-4 cursor-pointer"
              />
            </label>
          </div>
        )}

        {/* 18. 3D MANDELBULB FRACTAL */}
        {mode === 'mandelbulb' && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-1.5">
              {[8, 5, 11, 3].map((pow, idx) => (
                <button
                  key={pow}
                  type="button"
                  onClick={() => onUpdateParams({ mandelbulbPower: pow, mandelbulbAutoMorph: false })}
                  className={`glass-btn py-1 px-2 rounded-lg text-[11px] cursor-pointer ${
                    Math.abs(params.mandelbulbPower - pow) < 0.25 && !params.mandelbulbAutoMorph
                      ? 'tab-active'
                      : 'text-slate-200'
                  }`}
                >
                  {ui.bulbPresetLabels[idx]}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.bulbPower}</span>
                <span className="font-mono tabular-nums text-[#FB7185]">
                  {params.mandelbulbPower.toFixed(2)}
                </span>
              </div>
              <input
                id="slider-bulb-power"
                type="range"
                min={2.0}
                max={12.0}
                step={0.1}
                value={params.mandelbulbPower}
                onChange={(e) =>
                  onUpdateParams({ mandelbulbPower: parseFloat(e.target.value), mandelbulbAutoMorph: false })
                }
                className="cyber-slider magenta"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.bulbZoom}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">
                  {params.mandelbulbZoom.toFixed(2)}×
                </span>
              </div>
              <input
                type="range"
                min={0.65}
                max={2.4}
                step={0.05}
                value={params.mandelbulbZoom}
                onChange={(e) => onUpdateParams({ mandelbulbZoom: parseFloat(e.target.value) })}
                className="cyber-slider"
              />
            </div>

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>{ui.bulbAutoMorph}</span>
              <input
                type="checkbox"
                checked={params.mandelbulbAutoMorph}
                onChange={(e) => onUpdateParams({ mandelbulbAutoMorph: e.target.checked })}
                className="accent-rose-400 w-4 h-4 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>{ui.autoOrbit}</span>
              <input
                type="checkbox"
                checked={params.mandelbulbAutoOrbit}
                onChange={(e) => onUpdateParams({ mandelbulbAutoOrbit: e.target.checked })}
                className="accent-[#00F2FE] w-4 h-4 cursor-pointer"
              />
            </label>
          </div>
        )}

        {/* 23. LIMIT SET OF A KLEINIAN GROUP */}
        {mode === 'limitset' && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-1.5">
              {LIMIT_SET_PRESETS.map(({ id, re, im }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onUpdateParams({ limitTraceRe: re, limitTraceIm: im, limitAutoMorph: false })}
                  className={`glass-btn py-1 px-2 rounded-lg text-[11px] cursor-pointer ${
                    !params.limitAutoMorph &&
                    Math.abs(params.limitTraceRe - re) < 0.003 &&
                    Math.abs(params.limitTraceIm - im) < 0.003
                      ? 'tab-active'
                      : 'text-slate-200'
                  }`}
                >
                  {ui.limitPresets[id]}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.limitTraceRe}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">{params.limitTraceRe.toFixed(3)}</span>
              </div>
              <input
                id="slider-limit-re"
                type="range"
                min={LIMIT_TRACE_RE_RANGE[0]}
                max={LIMIT_TRACE_RE_RANGE[1]}
                step={0.002}
                value={params.limitTraceRe}
                onChange={(e) => setLimitTrace(parseFloat(e.target.value), params.limitTraceIm)}
                className="cyber-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.limitTraceIm}</span>
                <span className="font-mono tabular-nums text-[#FF2A85]">{params.limitTraceIm.toFixed(3)}</span>
              </div>
              <input
                id="slider-limit-im"
                type="range"
                min={LIMIT_TRACE_IM_RANGE[0]}
                max={LIMIT_TRACE_IM_RANGE[1]}
                step={0.005}
                value={params.limitTraceIm}
                onChange={(e) => setLimitTrace(params.limitTraceRe, parseFloat(e.target.value))}
                className="cyber-slider magenta"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.limitZoom}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">{params.limitZoom.toFixed(2)}×</span>
              </div>
              <input
                id="slider-limit-zoom"
                type="range"
                min={0.6}
                max={6}
                step={0.05}
                value={params.limitZoom}
                onChange={(e) => onUpdateParams({ limitZoom: parseFloat(e.target.value) })}
                className="cyber-slider"
              />
            </div>

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>{ui.limitAutoMorph}</span>
              <input
                type="checkbox"
                checked={params.limitAutoMorph}
                onChange={(e) => onUpdateParams({ limitAutoMorph: e.target.checked })}
                className="accent-amber-300 w-4 h-4 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>{ui.autoOrbit}</span>
              <input
                type="checkbox"
                checked={params.limitAutoOrbit}
                onChange={(e) => onUpdateParams({ limitAutoOrbit: e.target.checked })}
                className="accent-[#00F2FE] w-4 h-4 cursor-pointer"
              />
            </label>

            <p className="text-[10px] text-slate-400">{ui.limitDevelopHint}</p>
          </div>
        )}

        {/* 20. 4D REGULAR POLYTOPES (TESSERACT / 16-CELL / 24-CELL) */}
        {mode === 'tesseract' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              {POLYTOPE_IDS.map((pid) => (
                <button
                  key={pid}
                  type="button"
                  onClick={() => onUpdateParams({ polytopeType: pid })}
                  className={`glass-btn py-1.5 px-2.5 rounded-lg text-xs cursor-pointer ${
                    params.polytopeType === pid ? 'tab-active' : 'text-slate-200'
                  }`}
                >
                  {ui.polytopeTypes[pid]}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.polytopeSpeedXW}</span>
                <span className="font-mono tabular-nums text-violet-300">
                  {params.polytopeSpeedXW.toFixed(2)}×
                </span>
              </div>
              <input
                id="slider-poly-xw"
                type="range"
                min={0}
                max={2.4}
                step={0.05}
                value={params.polytopeSpeedXW}
                onChange={(e) => onUpdateParams({ polytopeSpeedXW: parseFloat(e.target.value) })}
                className="cyber-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.polytopeSpeedYZ}</span>
                <span className="font-mono tabular-nums text-[#FF2A85]">
                  {params.polytopeSpeedYZ.toFixed(2)}×
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={2.4}
                step={0.05}
                value={params.polytopeSpeedYZ}
                onChange={(e) => onUpdateParams({ polytopeSpeedYZ: parseFloat(e.target.value) })}
                className="cyber-slider magenta"
              />
            </div>

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>{ui.autoOrbit}</span>
              <input
                type="checkbox"
                checked={params.polytopeAutoOrbit}
                onChange={(e) => onUpdateParams({ polytopeAutoOrbit: e.target.checked })}
                className="accent-violet-400 w-4 h-4 cursor-pointer"
              />
            </label>
          </div>
        )}

        {/* 21. COMPLEX ANALYSIS DOMAIN COLORING */}
        {mode === 'domain' && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-1.5">
              {DOMAIN_PRESET_IDS.map((pid) => (
                <button
                  key={pid}
                  type="button"
                  onClick={() => onUpdateParams({ domainPreset: pid })}
                  className={`glass-btn py-1.5 px-2 rounded-lg text-[11px] cursor-pointer ${
                    params.domainPreset === pid ? 'tab-active' : 'text-slate-200'
                  }`}
                >
                  {ui.domainPresets[pid]}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.domainPoleRe}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">
                  {params.domainPoleX.toFixed(2)}
                </span>
              </div>
              <input
                id="slider-domain-px"
                type="range"
                min={-2.0}
                max={2.0}
                step={0.04}
                value={params.domainPoleX}
                onChange={(e) =>
                  onUpdateParams({ domainPoleX: parseFloat(e.target.value), domainAutoOrbit: false })
                }
                className="cyber-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.domainPoleIm}</span>
                <span className="font-mono tabular-nums text-[#FF2A85]">
                  {params.domainPoleY.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={-2.0}
                max={2.0}
                step={0.04}
                value={params.domainPoleY}
                onChange={(e) =>
                  onUpdateParams({ domainPoleY: parseFloat(e.target.value), domainAutoOrbit: false })
                }
                className="cyber-slider magenta"
              />
            </div>

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>{ui.autoOrbit}</span>
              <input
                type="checkbox"
                checked={params.domainAutoOrbit}
                onChange={(e) => onUpdateParams({ domainAutoOrbit: e.target.checked })}
                className="accent-rose-400 w-4 h-4 cursor-pointer"
              />
            </label>
          </div>
        )}
      </aside>
    </>
  );
}
