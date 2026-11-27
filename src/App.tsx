import { useCallback, useEffect, useRef, useState } from 'react';
import { GenerativeAudioEngine } from './audio/GenerativeAudioEngine';
import { ControlPanel } from './components/ControlPanel';
import { FormulaCard } from './components/FormulaCard';
import { TopNav } from './components/TopNav';
import type { Language } from './i18n/translations';
import { GOLDEN_ANGLE_DEG } from './math/formulas';
import { MathScene } from './three/MathScene';
import type { FormulaMode, MusicalScale, SimulatorParams, TelemetrySnapshot } from './types';

const LANG_STORAGE_KEY = 'math-cosmos-lang';

function getInitialLanguage(): Language {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'ko' || saved === 'en') return saved;
  } catch {
    // Ignore storage access restrictions
  }
  return 'en';
}

const DEFAULT_PARAMS: SimulatorParams = {
  speed: 1.0,
  paused: false,
  // 1. Riemann Zeta
  zetaT: 11.8,
  zetaDepth3D: 0.35,
  // 2. Euler Taylor Series
  eulerN: 14,
  eulerX: Math.PI,
  eulerHeight3D: 0.0,
  eulerAutoAnim: true,
  // 3. Lorenz Attractor
  sigma: 10.0,
  rho: 28.0,
  beta: 8 / 3,
  lorenzAutoOrbit: true,
  // 4. Fourier Epicycles
  fourierTerms: 16,
  fourierPreset: 'heart',
  fourierDepth3D: 0.0,
  // 5. Golden Angle Phyllotaxis
  phylloCount: 6000,
  phylloAngleDeg: GOLDEN_ANGLE_DEG,
  phylloDome: 0.55,
  phylloAutoSweep: false,
  // 6. Julia / Mandelbrot GPU Fractal
  fractalType: 'julia',
  fractalCRe: -0.8,
  fractalCIm: 0.156,
  fractalZoom: 1.1,
  fractalMaxIter: 144,
  fractalAutoMorph: true,
  // 7. Hopf Fibration
  hopfFibers: 48,
  hopfLayers: 3,
  hopfRot4D: 0.65,
  hopfAutoOrbit: true,
  // 8. Chladni Acoustic Resonance
  chladniN: 3,
  chladniM: 5,
  chladniVib: 1.0,
  chladniWave3D: 0.35,
  chladniAutoCycle: true,
  // 9. Klein Bottle
  kleinMorph: 1.0,
  kleinRadius: 2.35,
  kleinAutoOrbit: true,
  // 10. 3D Lissajous Knots
  lissA: 3,
  lissB: 4,
  lissC: 5,
  lissPhaseSpeed: 0.45,
  lissAutoOrbit: true,
  // 11. 3D Superformula
  superM: 7,
  superN1: 0.35,
  superN23: 1.7,
  superAutoMorph: true,
  // 12. Double Pendulum Chaos Swarm
  pendAngleDeg: 138,
  pendGravity: 9.8,
  pendMassRatio: 1.0,
  pendSwarmCount: 48,
};

const KEY_TO_MODE: Record<string, FormulaMode> = {
  '1': 'zeta',
  '2': 'euler',
  '3': 'lorenz',
  '4': 'fourier',
  '5': 'phyllotaxis',
  '6': 'fractal',
  '7': 'hopf',
  '8': 'chladni',
  '9': 'klein',
  '0': 'lissajous',
  '-': 'superformula',
  '=': 'pendulum',
};

export function App() {
  const glContainerRef = useRef<HTMLDivElement | null>(null);
  const hudCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<MathScene | null>(null);
  const audioRef = useRef<GenerativeAudioEngine | null>(null);

  const [lang, setLang] = useState<Language>(getInitialLanguage);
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

  useEffect(() => {
    const container = glContainerRef.current;
    const hudCanvas = hudCanvasRef.current;
    if (!container || !hudCanvas) return;

    const audio = new GenerativeAudioEngine();
    audioRef.current = audio;

    const mathScene = new MathScene(container, hudCanvas, audio, DEFAULT_PARAMS, (snap) => {
      setTelemetry(snap);
    });
    mathScene.setLanguage(getInitialLanguage());
    sceneRef.current = mathScene;

    return () => {
      mathScene.dispose();
      audio.dispose();
      sceneRef.current = null;
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    sceneRef.current?.setLanguage(lang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage write errors
    }
  }, [lang]);

  const handleToggleLanguage = useCallback(() => {
    setLang((prev) => (prev === 'en' ? 'ko' : 'en'));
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
    handleUpdateParams({ sigma: 10.0, rho: 28.0, beta: 8 / 3 });
    sceneRef.current?.reseedLorenz();
  }, [handleUpdateParams]);

  const handleClearFourierTrail = useCallback(() => {
    sceneRef.current?.clearFourierTrail();
  }, []);

  const handleBurstChladni = useCallback(() => {
    sceneRef.current?.burstChladniParticles(0.65);
  }, []);

  const handleDropPendulumSwarm = useCallback(() => {
    sceneRef.current?.dropPendulumSwarm();
  }, []);

  const handleWaveCanvasReady = useCallback((canvas: HTMLCanvasElement | null) => {
    sceneRef.current?.setWaveCanvas(canvas);
  }, []);

  // Keyboard shortcuts: 1-9, 0, -, = switch formulas, Space pause, R reset camera, M sound, L language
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
      } else if (KEY_TO_MODE[e.key]) {
        handleSelectMode(KEY_TO_MODE[e.key]);
      } else if (e.key === 'r' || e.key === 'R') {
        handleResetCamera();
      } else if (e.key === 'm' || e.key === 'M') {
        void handleToggleSound();
      } else if (e.key === 'l' || e.key === 'L') {
        handleToggleLanguage();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleResetCamera, handleSelectMode, handleToggleLanguage, handleToggleSound]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0B0F19]">
      <div
        ref={glContainerRef}
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
      />
      <canvas
        ref={hudCanvasRef}
        className="absolute inset-0 w-full h-full block pointer-events-none"
      />

      <TopNav
        mode={mode}
        lang={lang}
        fps={telemetry.fps}
        statusText={telemetry.statusText}
        onSelectMode={handleSelectMode}
        onToggleLanguage={handleToggleLanguage}
      />

      <ControlPanel
        mode={mode}
        lang={lang}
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
        onClearFourierTrail={handleClearFourierTrail}
        onBurstChladni={handleBurstChladni}
        onDropPendulumSwarm={handleDropPendulumSwarm}
        onWaveCanvasReady={handleWaveCanvasReady}
      />

      <FormulaCard mode={mode} lang={lang} liveFormula={telemetry.liveFormula} />
    </main>
  );
}

export default App;
