import { useCallback, useEffect, useRef, useState } from 'react';
import { GenerativeAudioEngine } from './audio/GenerativeAudioEngine';
import { ControlPanel } from './components/ControlPanel';
import { FormulaCard } from './components/FormulaCard';
import { TopNav } from './components/TopNav';
import { MathScene } from './three/MathScene';
import type { FormulaMode, MusicalScale, SimulatorParams, TelemetrySnapshot } from './types';

const DEFAULT_PARAMS: SimulatorParams = {
  speed: 1.0,
  paused: false,
  zetaT: 11.8,
  zetaDepth3D: 0.35,
  eulerN: 14,
  eulerX: Math.PI,
  eulerHeight3D: 0.0,
  eulerAutoAnim: true,
  sigma: 10.0,
  rho: 28.0,
  beta: 8 / 3,
  lorenzAutoOrbit: true,
};

export function App() {
  const glContainerRef = useRef<HTMLDivElement | null>(null);
  const hudCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<MathScene | null>(null);
  const audioRef = useRef<GenerativeAudioEngine | null>(null);

  const [mode, setMode] = useState<FormulaMode>('zeta');
  const [params, setParams] = useState<SimulatorParams>(DEFAULT_PARAMS);
  const [soundOn, setSoundOn] = useState(false);
  const [volume, setVolume] = useState(0.65);
  const [scale, setScale] = useState<MusicalScale>('lydian');
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);

  const [telemetry, setTelemetry] = useState<TelemetrySnapshot>({
    fps: 60,
    statusText: 't = 11.800 · |ζ| = 1.120 · Zeros: 0',
    liveFormula: 'ζ(0.5 + 11.800i)',
    zetaT: 11.8,
    detectedZeros: [],
    lpfHz: 920,
    reverbPct: 34,
  });

  // Mount Three.js GPU Engine & Web Audio Engine once
  useEffect(() => {
    const container = glContainerRef.current;
    const hudCanvas = hudCanvasRef.current;
    if (!container || !hudCanvas) return;

    const audio = new GenerativeAudioEngine();
    audioRef.current = audio;

    const mathScene = new MathScene(container, hudCanvas, audio, DEFAULT_PARAMS, (snap) => {
      setTelemetry(snap);
    });
    sceneRef.current = mathScene;

    return () => {
      mathScene.dispose();
      audio.dispose();
      sceneRef.current = null;
      audioRef.current = null;
    };
  }, []);

  const handleSelectMode = useCallback((nextMode: FormulaMode) => {
    setMode(nextMode);
    sceneRef.current?.setMode(nextMode);
  }, []);

  const handleUpdateParams = useCallback((patch: Partial<SimulatorParams>) => {
    setParams((prev) => {
      const merged = { ...prev, ...patch };
      sceneRef.current?.updateParams(patch);
      return merged;
    });
  }, []);

  const handleToggleSound = useCallback(async () => {
    if (!audioRef.current) return;
    const active = await audioRef.current.toggle();
    setSoundOn(active);
  }, []);

  const handleChangeVolume = useCallback((v: number) => {
    setVolume(v);
    audioRef.current?.setVolume(v);
  }, []);

  const handleChangeScale = useCallback((s: MusicalScale) => {
    setScale(s);
    audioRef.current?.setScale(s);
  }, []);

  const handleResetCamera = useCallback(() => {
    sceneRef.current?.resetCamera();
  }, []);

  const handleJumpNextZero = useCallback(() => {
    sceneRef.current?.jumpToNextZero();
  }, []);

  const handleResetZeta = useCallback((t: number) => {
    sceneRef.current?.resetZeta(t);
  }, []);

  const handleReplayEuler = useCallback(() => {
    sceneRef.current?.replayEuler();
  }, []);

  const handleResetLorenzDefaults = useCallback(() => {
    const defaults = { sigma: 10.0, rho: 28.0, beta: 8 / 3 };
    handleUpdateParams(defaults);
    sceneRef.current?.reseedLorenz();
  }, [handleUpdateParams]);

  const handleWaveCanvasReady = useCallback((canvas: HTMLCanvasElement | null) => {
    sceneRef.current?.setWaveCanvas(canvas);
  }, []);

  // Global keyboard shortcuts (Space, 1/2/3, R, M)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setParams((prev) => {
          const paused = !prev.paused;
          sceneRef.current?.updateParams({ paused });
          return { ...prev, paused };
        });
      } else if (e.key === '1') {
        handleSelectMode('zeta');
      } else if (e.key === '2') {
        handleSelectMode('euler');
      } else if (e.key === '3') {
        handleSelectMode('lorenz');
      } else if (e.key === 'r' || e.key === 'R') {
        handleResetCamera();
      } else if (e.key === 'm' || e.key === 'M') {
        void handleToggleSound();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleResetCamera, handleSelectMode, handleToggleSound]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0B0F19]">
      {/* Three.js WebGL Stage */}
      <div
        ref={glContainerRef}
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
      />
      {/* Synchronized 2D Vector Annotation HUD */}
      <canvas
        ref={hudCanvasRef}
        className="absolute inset-0 w-full h-full block pointer-events-none"
      />

      <TopNav
        mode={mode}
        fps={telemetry.fps}
        statusText={telemetry.statusText}
        onSelectMode={handleSelectMode}
      />

      <ControlPanel
        mode={mode}
        params={params}
        zetaT={telemetry.zetaT}
        detectedZeros={telemetry.detectedZeros}
        soundOn={soundOn}
        volume={volume}
        scale={scale}
        lpfHz={telemetry.lpfHz}
        reverbPct={telemetry.reverbPct}
        mobileOpen={mobilePanelOpen}
        onToggleMobile={() => setMobilePanelOpen((o) => !o)}
        onToggleSound={() => void handleToggleSound()}
        onChangeVolume={handleChangeVolume}
        onChangeScale={handleChangeScale}
        onUpdateParams={handleUpdateParams}
        onResetCamera={handleResetCamera}
        onJumpNextZero={handleJumpNextZero}
        onResetZeta={handleResetZeta}
        onReplayEuler={handleReplayEuler}
        onResetLorenzDefaults={handleResetLorenzDefaults}
        onWaveCanvasReady={handleWaveCanvasReady}
      />

      <FormulaCard mode={mode} liveFormula={telemetry.liveFormula} />
    </main>
  );
}

export default App;
