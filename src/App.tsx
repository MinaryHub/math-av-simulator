import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye } from 'lucide-react';
import { GenerativeAudioEngine } from './audio/GenerativeAudioEngine';
import { CinemaCaption } from './components/CinemaCaption';
import { ControlPanel } from './components/ControlPanel';
import { FormulaCard } from './components/FormulaCard';
import { TopNav } from './components/TopNav';
import { UI_I18N, type Language } from './i18n/translations';
import { CUSTOM_FORMULA_PRESETS } from './math/expressionParser';
import { ALL_MODES, GOLDEN_ANGLE_DEG } from './math/formulas';
import { clampHyperbolicPQ } from './math/poincare';
import { MathScene } from './three/MathScene';
import { THEME_META } from './three/shaders';
import type {
  FormulaMode,
  MusicalScale,
  SimulatorParams,
  SynthTimbre,
  TelemetrySnapshot,
} from './types';
import { buildShareUrl, parseUrlState } from './utils/urlState';

const LANG_STORAGE_KEY = 'math-cosmos-lang';
const SOUND_STORAGE_KEY = 'math-cosmos-sound';

/** Sound is ON by default; an explicit OFF chosen by the user is remembered. */
function getInitialSoundOn(): boolean {
  try {
    return window.localStorage.getItem(SOUND_STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

function getInitialLanguage(urlLang?: Language): Language {
  if (urlLang) return urlLang;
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
  theme: 'cyber',
  bloomStrength: 0.35,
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
  // 13. Quantum Hydrogen Orbitals
  orbN: 3,
  orbL: 2,
  orbM: 0,
  orbAutoOrbit: true,
  // 14. Gray-Scott Turing Patterns
  turingFeed: 0.0545,
  turingKill: 0.062,
  turingBrush: 0.035,
  // 15. Three-Body Problem
  tbPreset: 'figure8',
  tbMass3: 1.0,
  tbAutoOrbit: true,
  // 16. Black Hole Lensing
  bhMass: 1.05,
  bhDiskGlow: 1.25,
  bhTilt: 0.22,
  bhAutoOrbit: true,
  // 18. Poincaré Disk · Hyperbolic {p,q} Tiling
  poincareP: 7,
  poincareQ: 3,
  poincareModel: 'disk',
  poincareFlow: true,
  // 19. Poincaré Section · Hénon–Heiles
  hhEnergy: 0.125,
  hhOrbits: 32,
  hhTrails: true,
  hhAutoOrbit: true,
  // 17. Custom Parametric Formula Sandbox
  customX: CUSTOM_FORMULA_PRESETS[0].x,
  customY: CUSTOM_FORMULA_PRESETS[0].y,
  customZ: CUSTOM_FORMULA_PRESETS[0].z,
  customA: CUSTOM_FORMULA_PRESETS[0].a,
  customB: CUSTOM_FORMULA_PRESETS[0].b,
  customAutoOrbit: true,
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
  q: 'orbital',
  w: 'turing',
  e: 'threebody',
  b: 'blackhole',
  p: 'poincare',
  o: 'poincaresection',
  c: 'custom',
};

export function App() {
  const initialBoot = useMemo(() => {
    const parsed = parseUrlState();
    const mergedParams: SimulatorParams = {
      ...DEFAULT_PARAMS,
      ...parsed.paramsPatch,
    };
    [mergedParams.poincareP, mergedParams.poincareQ] = clampHyperbolicPQ(
      mergedParams.poincareP,
      mergedParams.poincareQ
    );
    return {
      mode: (parsed.mode ?? 'zeta') as FormulaMode,
      lang: getInitialLanguage(parsed.lang),
      params: mergedParams,
    };
  }, []);

  const glContainerRef = useRef<HTMLDivElement | null>(null);
  const hudCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<MathScene | null>(null);
  const audioRef = useRef<GenerativeAudioEngine | null>(null);

  const [lang, setLang] = useState<Language>(initialBoot.lang);
  const [mode, setMode] = useState<FormulaMode>(initialBoot.mode);
  const [params, setParams] = useState<SimulatorParams>(initialBoot.params);
  const [soundOn, setSoundOn] = useState(getInitialSoundOn);
  const soundOnRef = useRef(soundOn);
  useEffect(() => {
    soundOnRef.current = soundOn;
  }, [soundOn]);
  const [micOn, setMicOn] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [volume, setVolume] = useState(0.65);
  const [scale, setScale] = useState<MusicalScale>('lydian');
  const [timbre, setTimbre] = useState<SynthTimbre>('piano');
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);

  // Creator & Cinema Exhibition state
  const [isRecording, setIsRecording] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [autoTour, setAutoTour] = useState(false);
  const [cinemaMode, setCinemaMode] = useState(false);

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

    const mathScene = new MathScene(container, hudCanvas, audio, initialBoot.params, (snap) => {
      setTelemetry(snap);
    });
    mathScene.setLanguage(initialBoot.lang);
    if (initialBoot.mode !== 'zeta') {
      mathScene.setMode(initialBoot.mode);
    }
    sceneRef.current = mathScene;

    return () => {
      mathScene.dispose();
      audio.dispose();
      sceneRef.current = null;
      audioRef.current = null;
    };
  }, [initialBoot]);

  useEffect(() => {
    document.documentElement.lang = lang;
    sceneRef.current?.setLanguage(lang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage write errors
    }
  }, [lang]);

  // Semantic formula colours follow the active theme (see .kc-a/.kc-b/.kc-c)
  useEffect(() => {
    const [a, b, c] = THEME_META[params.theme].katex;
    const root = document.documentElement.style;
    root.setProperty('--kc-a', a);
    root.setProperty('--kc-b', b);
    root.setProperty('--kc-c', c);
  }, [params.theme]);

  // Auto-Tour cycles through all 19 mathematical worlds every 14s
  useEffect(() => {
    if (!autoTour) return;
    const timer = window.setInterval(() => {
      setMode((prev) => {
        const idx = ALL_MODES.indexOf(prev);
        const next = ALL_MODES[(idx + 1) % ALL_MODES.length];
        sceneRef.current?.setMode(next);
        return next;
      });
    }, 14000);
    return () => window.clearInterval(timer);
  }, [autoTour]);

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

  // Browsers block audio until the first user gesture: when sound is ON (the
  // default) the engine starts on the first click, tap or key press anywhere.
  useEffect(() => {
    const unlock = () => {
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('keydown', unlock, true);
      if (soundOnRef.current) void audioRef.current?.setEnabled(true);
    };
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', unlock, true);
    return () => {
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    };
  }, []);

  const handleToggleSound = useCallback(async () => {
    if (!audioRef.current) return;
    // Act on the state the user sees (not the engine's), so the very first
    // click on "Sound ON" turns it off even though audio was never started.
    const next = !soundOnRef.current;
    soundOnRef.current = next;
    setSoundOn(next);
    try {
      window.localStorage.setItem(SOUND_STORAGE_KEY, next ? 'on' : 'off');
    } catch {
      // Ignore storage write errors
    }
    await audioRef.current.setEnabled(next);
  }, []);

  const handleToggleMic = useCallback(async () => {
    if (!audioRef.current) return;
    setMicError(null);
    const res = await audioRef.current.toggleMic();
    setMicOn(res.active);
    if (res.error) setMicError(res.error);
  }, []);

  const handleChangeVolume = useCallback((v: number) => {
    setVolume(v);
    audioRef.current?.setVolume(v);
  }, []);

  const handleChangeScale = useCallback((s: MusicalScale) => {
    setScale(s);
    audioRef.current?.setScale(s);
  }, []);

  const handleChangeTimbre = useCallback((t: SynthTimbre) => {
    setTimbre(t);
    audioRef.current?.setTimbre(t);
  }, []);

  const handleSnapshot = useCallback(() => {
    sceneRef.current?.captureSnapshot();
  }, []);

  const handleToggleRecord = useCallback(() => {
    if (!sceneRef.current) return;
    if (isRecording) {
      sceneRef.current.stopRecording();
      setIsRecording(false);
    } else {
      const ok = sceneRef.current.startRecording();
      setIsRecording(ok);
    }
  }, [isRecording]);

  const handleShareLink = useCallback(async () => {
    const url = buildShareUrl(mode, lang, params);
    try {
      window.history.replaceState(null, '', url);
      await navigator.clipboard.writeText(url);
    } catch {
      // Clipboard fallback silently handled via URL bar update
    }
    setShareCopied(true);
    window.setTimeout(() => setShareCopied(false), 2000);
  }, [lang, mode, params]);

  const handleResetCamera = useCallback(() => sceneRef.current?.resetCamera(), []);
  const handleJumpNextZero = useCallback(() => sceneRef.current?.jumpToNextZero(), []);
  const handleResetZeta = useCallback((t: number) => sceneRef.current?.resetZeta(t), []);
  const handleReplayEuler = useCallback(() => sceneRef.current?.replayEuler(), []);
  const handleClearFourierTrail = useCallback(() => sceneRef.current?.clearFourierTrail(), []);
  const handleBurstChladni = useCallback(() => sceneRef.current?.burstChladniParticles(0.65), []);
  const handleDropPendulumSwarm = useCallback(() => sceneRef.current?.dropPendulumSwarm(), []);
  const handleResampleOrbital = useCallback(() => sceneRef.current?.resampleOrbital(), []);
  const handleReseedTuring = useCallback(() => sceneRef.current?.reseedTuring(), []);
  const handleResetThreeBody = useCallback(() => sceneRef.current?.resetThreeBody(), []);
  const handleResetPoincareSection = useCallback(() => sceneRef.current?.resetPoincareSection(), []);
  const handleClearPoincareSection = useCallback(() => sceneRef.current?.clearPoincareSection(), []);

  const handleResetLorenzDefaults = useCallback(() => {
    handleUpdateParams({ sigma: 10.0, rho: 28.0, beta: 8 / 3 });
    sceneRef.current?.reseedLorenz();
  }, [handleUpdateParams]);

  const handleWaveCanvasReady = useCallback((canvas: HTMLCanvasElement | null) => {
    sceneRef.current?.setWaveCanvas(canvas);
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT')) return;
      const lower = e.key.toLowerCase();
      if (e.code === 'Space') {
        e.preventDefault();
        setParams((prev) => {
          const paused = !prev.paused;
          sceneRef.current?.updateParams({ paused });
          return { ...prev, paused };
        });
      } else if (KEY_TO_MODE[lower]) {
        handleSelectMode(KEY_TO_MODE[lower]);
      } else if (lower === 'r') {
        handleResetCamera();
      } else if (lower === 'm') {
        void handleToggleSound();
      } else if (lower === 'l') {
        handleToggleLanguage();
      } else if (lower === 'h' || e.key === 'Escape') {
        setCinemaMode((c) => (e.key === 'Escape' ? false : !c));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleResetCamera, handleSelectMode, handleToggleLanguage, handleToggleSound]);

  const ui = UI_I18N[lang];

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0B0F19]">
      <div
        ref={glContainerRef}
        className={`absolute inset-0 w-full h-full ${
          mode === 'turing' ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
        }`}
      />
      <canvas
        ref={hudCanvasRef}
        className="absolute inset-0 w-full h-full block pointer-events-none"
      />

      {/* Cinema Mode museum caption: the world's equation, set large, then dissolving */}
      {cinemaMode && <CinemaCaption mode={mode} lang={lang} />}

      {/* Cinema Mode Minimal Exit Pill */}
      {cinemaMode && (
        <button
          id="btn-exit-cinema"
          type="button"
          onClick={() => setCinemaMode(false)}
          className="fixed bottom-4 right-4 z-30 glass-panel glass-btn px-3 py-1.5 rounded-full text-xs text-slate-200 flex items-center gap-1.5 opacity-60 hover:opacity-100 transition cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5 text-[#00F2FE]" />
          <span>{ui.cinemaExit}</span>
        </button>
      )}

      {/* Full HUD Overlay (Smoothly hidden in Cinema Exhibition Mode) */}
      <div
        className={`transition-opacity duration-300 ${
          cinemaMode ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        <TopNav
          mode={mode}
          lang={lang}
          fps={telemetry.fps}
          statusText={telemetry.statusText}
          isRecording={isRecording}
          shareCopied={shareCopied}
          autoTour={autoTour}
          onSelectMode={handleSelectMode}
          onToggleLanguage={handleToggleLanguage}
          onSnapshot={handleSnapshot}
          onToggleRecord={handleToggleRecord}
          onShareLink={() => void handleShareLink()}
          onToggleAutoTour={() => setAutoTour((t) => !t)}
          onEnterCinema={() => setCinemaMode(true)}
        />

        <ControlPanel
          mode={mode}
          lang={lang}
          params={params}
          zetaT={telemetry.zetaT}
          detectedZeros={telemetry.detectedZeros}
          soundOn={soundOn}
          micOn={micOn}
          micError={micError}
          volume={volume}
          scale={scale}
          timbre={timbre}
          lpfHz={telemetry.lpfHz}
          reverbPct={telemetry.reverbPct}
          mobileOpen={mobilePanelOpen}
          onToggleMobile={() => setMobilePanelOpen((o) => !o)}
          onToggleSound={() => void handleToggleSound()}
          onToggleMic={() => void handleToggleMic()}
          onChangeVolume={handleChangeVolume}
          onChangeScale={handleChangeScale}
          onChangeTimbre={handleChangeTimbre}
          onUpdateParams={handleUpdateParams}
          onResetCamera={handleResetCamera}
          onJumpNextZero={handleJumpNextZero}
          onResetZeta={handleResetZeta}
          onReplayEuler={handleReplayEuler}
          onResetLorenzDefaults={handleResetLorenzDefaults}
          onClearFourierTrail={handleClearFourierTrail}
          onBurstChladni={handleBurstChladni}
          onDropPendulumSwarm={handleDropPendulumSwarm}
          onResampleOrbital={handleResampleOrbital}
          onReseedTuring={handleReseedTuring}
          onResetThreeBody={handleResetThreeBody}
          onResetPoincareSection={handleResetPoincareSection}
          onClearPoincareSection={handleClearPoincareSection}
          onWaveCanvasReady={handleWaveCanvasReady}
        />

        <FormulaCard mode={mode} lang={lang} liveFormula={telemetry.liveFormula} />
      </div>
    </main>
  );
}

export default App;
