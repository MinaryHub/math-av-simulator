import { useEffect, useRef } from 'react';
import {
  Pause,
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
import {
  CHLADNI_PRESETS,
  GOLDEN_ANGLE_DEG,
  JULIA_PRESETS,
  LISSAJOUS_PRESETS,
  SUPERFORMULA_PRESETS,
} from '../math/formulas';
import type {
  FormulaMode,
  FourierPreset,
  FractalType,
  MusicalScale,
  SimulatorParams,
  ZeroEvent,
} from '../types';

interface ControlPanelProps {
  mode: FormulaMode;
  lang: Language;
  params: SimulatorParams;
  zetaT: number;
  detectedZeros: ZeroEvent[];
  soundOn: boolean;
  volume: number;
  scale: MusicalScale;
  lpfHz: number;
  reverbPct: number;
  mobileOpen: boolean;
  onToggleMobile: () => void;
  onToggleSound: () => void;
  onChangeVolume: (v: number) => void;
  onChangeScale: (s: MusicalScale) => void;
  onUpdateParams: (next: Partial<SimulatorParams>) => void;
  onResetCamera: () => void;
  onJumpNextZero: () => void;
  onResetZeta: (t: number) => void;
  onReplayEuler: () => void;
  onResetLorenzDefaults: () => void;
  onClearFourierTrail: () => void;
  onBurstChladni: () => void;
  onDropPendulumSwarm: () => void;
  onWaveCanvasReady: (canvas: HTMLCanvasElement | null) => void;
}

const FOURIER_PRESET_IDS: FourierPreset[] = ['heart', 'star', 'infinity', 'square'];

export function ControlPanel({
  mode,
  lang,
  params,
  zetaT,
  detectedZeros,
  soundOn,
  volume,
  scale,
  lpfHz,
  reverbPct,
  mobileOpen,
  onToggleMobile,
  onToggleSound,
  onChangeVolume,
  onChangeScale,
  onUpdateParams,
  onResetCamera,
  onJumpNextZero,
  onResetZeta,
  onReplayEuler,
  onResetLorenzDefaults,
  onClearFourierTrail,
  onBurstChladni,
  onDropPendulumSwarm,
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
        } fixed top-14 sm:top-3 right-3 z-20 w-[292px] sm:w-[310px] max-h-[calc(100vh-80px)] sm:max-h-[calc(100vh-24px)] glass-panel rounded-2xl p-4 flex-col gap-3.5 overflow-y-auto thin-scroll pointer-events-auto`}
      >
        {/* Header & Playback */}
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
          <div>
            <h1 className="text-xs font-semibold uppercase tracking-widest text-[#00F2FE]">
              Control Matrix
            </h1>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {mode === 'fractal' ? ui.dragPanZoom : ui.dragRotateZoom}
            </p>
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

        {/* Web Audio Generative Engine Controls */}
        <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <button
              id="btn-sound-toggle"
              type="button"
              onClick={onToggleSound}
              className={`glass-btn flex-1 py-2 px-3 rounded-xl text-xs font-semibold tracking-wide flex items-center justify-center gap-2 cursor-pointer ${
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
            <select
              id="select-scale"
              aria-label={ui.scaleAria}
              value={scale}
              onChange={(e) => onChangeScale(e.target.value as MusicalScale)}
              className="glass-btn rounded-xl px-2 py-2 text-xs text-slate-200 bg-[#0B0F19] outline-none cursor-pointer"
            >
              <option value="lydian">Lydian</option>
              <option value="pentatonic">Pentatonic</option>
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

            <div className="flex flex-col gap-1 pt-0.5">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>{ui.lorenzSlow}</span>
                <span>{ui.lorenzFast}</span>
              </div>
              <div
                className="h-1.5 rounded-full w-full"
                style={{
                  background:
                    'linear-gradient(90deg, #3B28CC 0%, #00B4D8 35%, #00F2FE 60%, #FF2A85 88%, #FFE5F1 100%)',
                }}
              />
            </div>
          </div>
        )}

        {/* 4. FOURIER EPICYCLES */}
        {mode === 'fourier' && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-1.5">
              {FOURIER_PRESET_IDS.map((pid) => (
                <button
                  key={pid}
                  type="button"
                  onClick={() => onUpdateParams({ fourierPreset: pid })}
                  className={`glass-btn py-1.5 px-2 rounded-lg text-xs cursor-pointer ${
                    params.fourierPreset === pid ? 'tab-active' : 'text-slate-300'
                  }`}
                >
                  {ui.fourierPresets[pid]}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ui.fourierTerms}</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">
                  {ui.fourierCirclesUnit(params.fourierTerms)}
                </span>
              </div>
              <input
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

        {/* 5. GOLDEN ANGLE PHYLLOTAXIS */}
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

        {/* 7. 4D HOPF FIBRATION */}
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

        {/* 8. CHLADNI ACOUSTIC RESONANCE */}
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

        {/* 9. FIGURE-8 KLEIN BOTTLE */}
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

        {/* 10. 3D LISSAJOUS KNOTS */}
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

        {/* 11. 3D GIELIS SUPERFORMULA */}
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
                  onUpdateParams({
                    superM: parseInt(e.target.value, 10),
                    superAutoMorph: false,
                  })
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
                  onUpdateParams({
                    superN1: parseFloat(e.target.value),
                    superAutoMorph: false,
                  })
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
                  onUpdateParams({
                    superN23: parseFloat(e.target.value),
                    superAutoMorph: false,
                  })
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

        {/* 12. DOUBLE PENDULUM CHAOS SWARM */}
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
      </aside>
    </>
  );
}
