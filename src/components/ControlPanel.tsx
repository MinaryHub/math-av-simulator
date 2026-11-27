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
import { CHLADNI_PRESETS, GOLDEN_ANGLE_DEG, JULIA_PRESETS } from '../math/formulas';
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
  onWaveCanvasReady: (canvas: HTMLCanvasElement | null) => void;
}

const FOURIER_PRESETS: Array<{ id: FourierPreset; label: string }> = [
  { id: 'heart', label: '하트 ♥' },
  { id: 'star', label: '별 ★' },
  { id: 'infinity', label: '무한대 ∞' },
  { id: 'square', label: '사각파 □' },
];

export function ControlPanel({
  mode,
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
  onWaveCanvasReady,
}: ControlPanelProps) {
  const waveRef = useRef<HTMLCanvasElement | null>(null);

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
        <span>{mobileOpen ? '닫기' : '컨트롤'}</span>
      </button>

      <aside
        aria-label="시뮬레이션 제어 패널"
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
              {mode === 'fractal' ? '드래그 팬 · 스크롤 줌' : '드래그 회전 · 스크롤 줌'}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              id="btn-play-pause"
              type="button"
              onClick={() => onUpdateParams({ paused: !params.paused })}
              title="일시정지 / 재생 (Space)"
              className="glass-btn px-2.5 py-1.5 rounded-lg text-xs font-medium text-white flex items-center gap-1 cursor-pointer"
            >
              {params.paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
              <span>{params.paused ? '재생' : '일시정지'}</span>
            </button>
            <button
              id="btn-reset-camera"
              type="button"
              onClick={onResetCamera}
              title="카메라 초기화 (R)"
              className="glass-btn p-1.5 rounded-lg text-slate-200 cursor-pointer"
              aria-label="카메라 초기화"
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
              <span>{soundOn ? 'Sound ON' : 'Sound OFF'}</span>
            </button>
            <select
              id="select-scale"
              aria-label="음계 선택"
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
              <span className="text-slate-400">마스터 볼륨</span>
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
            <span className="text-slate-300">시뮬레이션 속도</span>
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
                <span className="text-slate-300">허수부 t 탐색</span>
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
                <span className="text-slate-300">3D 나선 깊이 (Z = t)</span>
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
                <span>다음 영점으로 점프</span>
                <SkipForward className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onResetZeta(0)}
                className="glass-btn py-1.5 px-2.5 rounded-lg text-xs text-slate-300 cursor-pointer"
              >
                초기화
              </button>
            </div>

            <div className="text-[11px] font-mono text-slate-400 bg-black/25 rounded-lg px-2.5 py-2 border border-white/5 flex flex-wrap gap-1.5 min-h-[34px] items-center">
              {detectedZeros.length === 0 ? (
                <span className="text-slate-500">비자명 영점 통과 대기 중...</span>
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
                <span className="text-slate-300">테일러 차수 (n)</span>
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
                <span className="text-slate-300">회전 각도 (x)</span>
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
                <span className="text-slate-300">3D 차수 계단 높이</span>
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
                x = π (오일러 항등식)
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateParams({ eulerAutoAnim: true });
                  onReplayEuler();
                }}
                className="glass-btn py-1.5 px-2.5 rounded-lg text-xs text-slate-200 cursor-pointer"
              >
                처음부터
              </button>
            </div>

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer pt-0.5">
              <span>차수 자동 순환 애니메이션</span>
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
                <span className="text-slate-300">σ (Prandtl 수)</span>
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
                <span className="text-slate-300">ρ (Rayleigh 수)</span>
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
                <span className="text-slate-300">β (기하학적 비율)</span>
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
                <span>자동 회전</span>
              </label>
              <button
                type="button"
                onClick={onResetLorenzDefaults}
                className="glass-btn py-1 px-2.5 rounded-lg text-xs text-slate-200 cursor-pointer"
              >
                고전 계수 복원
              </button>
            </div>

            <div className="flex flex-col gap-1 pt-0.5">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>저속 (바이올렛)</span>
                <span>고속 (네온 마젠타)</span>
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
              {FOURIER_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onUpdateParams({ fourierPreset: p.id })}
                  className={`glass-btn py-1.5 px-2 rounded-lg text-xs cursor-pointer ${
                    params.fourierPreset === p.id ? 'tab-active' : 'text-slate-300'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">주전원 차수 (N)</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">
                  {params.fourierTerms}개 원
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
                <span className="text-slate-300">3D 시간 나선 깊이</span>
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
              궤적 지우고 다시 그리기
            </button>
          </div>
        )}

        {/* 5. GOLDEN ANGLE PHYLLOTAXIS */}
        {mode === 'phyllotaxis' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">발산각 (θ)</span>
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
                <span className="text-slate-300">씨앗 개수 (N)</span>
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
                <span className="text-slate-300">3D 돔 곡률</span>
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

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateParams({ phylloAngleDeg: GOLDEN_ANGLE_DEG, phylloAutoSweep: false })
                }
                className="glass-btn flex-1 py-1.5 px-2 rounded-lg text-xs text-amber-300 flex items-center justify-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>137.508° 황금각 고정</span>
              </button>
            </div>

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>황금각 미세 흔들림 (상전이 관찰)</span>
              <input
                type="checkbox"
                checked={params.phylloAutoSweep}
                onChange={(e) => onUpdateParams({ phylloAutoSweep: e.target.checked })}
                className="accent-[#00F2FE] w-4 h-4 cursor-pointer"
              />
            </label>
          </div>
        )}

        {/* 6. GPU FRACTAL (JULIA & MANDELBROT) */}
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
                  {ft === 'julia' ? '줄리아 (Julia)' : '만델브로트'}
                </button>
              ))}
            </div>

            {params.fractalType === 'julia' && (
              <>
                <div className="grid grid-cols-2 gap-1.5">
                  {JULIA_PRESETS.map((jp) => (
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
                      {jp.name}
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
                  <span>실시간 복소 궤도 변형</span>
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
                <span className="text-slate-300">기본 줌 배율</span>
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
                <span className="text-slate-300">반복 정밀도 (Iterations)</span>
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
                <span className="text-slate-300">파이버 밀도 (빌라소 원)</span>
                <span className="font-mono tabular-nums text-[#A78BFA]">
                  {params.hopfFibers}개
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
                <span className="text-slate-300">중첩 토러스 층</span>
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
                <span className="text-slate-300">4D 초구 회전 속도</span>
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
              <span>카메라 자동 공전</span>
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
              {CHLADNI_PRESETS.map((cp) => (
                <button
                  key={cp.label}
                  type="button"
                  onClick={() =>
                    onUpdateParams({ chladniN: cp.n, chladniM: cp.m, chladniAutoCycle: false })
                  }
                  className="glass-btn py-1 px-2 rounded-lg text-[11px] text-slate-200 cursor-pointer"
                >
                  {cp.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">공명 차수 n</span>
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
                <span className="text-slate-300">공명 차수 m</span>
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
                <span className="text-slate-300">3D 정상파 진폭</span>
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
                <span>하모닉 자동 순환</span>
              </label>
              <button
                type="button"
                onClick={onBurstChladni}
                className="glass-btn py-1 px-2.5 rounded-lg text-xs text-[#2DD4BF] cursor-pointer"
              >
                입자 재분산
              </button>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
