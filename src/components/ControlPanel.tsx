import { useEffect, useRef } from 'react';
import {
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { FormulaMode, MusicalScale, SimulatorParams, ZeroEvent } from '../types';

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
  onWaveCanvasReady: (canvas: HTMLCanvasElement | null) => void;
}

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
        } fixed top-14 sm:top-3 right-3 z-20 w-[292px] sm:w-[308px] max-h-[calc(100vh-80px)] sm:max-h-[calc(100vh-24px)] glass-panel rounded-2xl p-4 flex-col gap-3.5 overflow-y-auto thin-scroll pointer-events-auto`}
      >
        {/* Header & Primary Playback */}
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
          <div>
            <h1 className="text-xs font-semibold uppercase tracking-widest text-[#00F2FE]">
              Control Matrix
            </h1>
            <p className="text-[11px] text-slate-400 mt-0.5">드래그 회전 · 스크롤 줌</p>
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
              id="slider-volume"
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
            id="slider-speed"
            type="range"
            min={0.1}
            max={3.0}
            step={0.05}
            value={params.speed}
            onChange={(e) => onUpdateParams({ speed: parseFloat(e.target.value) })}
            className="cyber-slider"
          />
        </div>

        {/* Mode-Specific Parameter Controls */}
        {mode === 'zeta' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">허수부 t 탐색</span>
                <span className="font-mono tabular-nums text-[#00F2FE]">{zetaT.toFixed(2)}</span>
              </div>
              <input
                id="slider-zeta-t"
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
                id="slider-zeta-depth"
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
                id="btn-next-zero"
                type="button"
                onClick={onJumpNextZero}
                className="glass-btn flex-1 py-1.5 px-2.5 rounded-lg text-xs text-[#00F2FE] flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>다음 영점으로 점프</span>
                <SkipForward className="w-3 h-3" />
              </button>
              <button
                id="btn-zeta-reset"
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

        {mode === 'euler' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">테일러 차수 (n)</span>
                <span className="font-mono tabular-nums text-[#FF2A85]">{params.eulerN}</span>
              </div>
              <input
                id="slider-euler-n"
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
                id="slider-euler-x"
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
                id="slider-euler-3d"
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
                id="btn-euler-pi"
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
                id="btn-euler-replay"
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
                id="slider-sigma"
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
                id="slider-rho"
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
                id="slider-beta"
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
                id="btn-lorenz-default"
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
      </aside>
    </>
  );
}
