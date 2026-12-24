import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Pencil, Sparkles, X } from 'lucide-react';
import { GenerativeAudioEngine } from './audio/GenerativeAudioEngine';
import { CinemaCaption } from './components/CinemaCaption';
import { ControlPanel } from './components/ControlPanel';
import { FormulaCard } from './components/FormulaCard';
import { MandelbrotMinimap } from './components/MandelbrotMinimap';
import { SplitCurtainOverlay } from './components/SplitCurtainOverlay';
import { TopNav } from './components/TopNav';
import { FORMULA_I18N, UI_I18N, type Language } from './i18n/translations';
import { CUSTOM_FORMULA_PRESETS } from './math/expressionParser';
import { ALL_MODES, FORMULA_CATALOG, GOLDEN_ANGLE_DEG } from './math/formulas';
import { clampMaskitTrace } from './math/kleinian';
import { clampHyperbolicPQ } from './math/poincare';
import { MathScene } from './three/MathScene';
import { THEME_META } from './three/shaders';
import type {
  CameraAnglePreset,
  FormulaMode,
  MusicalScale,
  SimulatorParams,
  SynthTimbre,
  TelemetrySnapshot,
} from './types';
import { exportGalleryPoster } from './utils/posterExport';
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
  longExposure: 0.0,
  bulletTime: false,
  splitCompare: false,
  splitRatio: 0.5,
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
  fourierDrawMode: false,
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
  // 20. 3D Mandelbulb Raymarching Fractal
  mandelbulbPower: 8.0,
  mandelbulbZoom: 1.05,
  mandelbulbAutoMorph: false,
  mandelbulbAutoOrbit: true,
  // 21. 4D Regular Polytopes
  polytopeType: 'tesseract',
  polytopeSpeedXW: 1.0,
  polytopeSpeedYZ: 0.75,
  polytopeAutoOrbit: true,
  // 22. Complex Domain Coloring
  domainPreset: 'zerosPoles',
  domainPoleX: 0.78,
  domainPoleY: 0.42,
  domainAutoOrbit: true,
  // 23. Limit Set of a Kleinian Group
  limitTraceRe: Math.sqrt(3),
  limitTraceIm: 0,
  limitZoom: 1.0,
  limitAutoMorph: false,
  limitAutoOrbit: true,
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
  v: 'mandelbulb',
  t: 'tesseract',
  d: 'domain',
  k: 'limitset',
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
    [mergedParams.limitTraceRe, mergedParams.limitTraceIm] = clampMaskitTrace(
      mergedParams.limitTraceRe,
      mergedParams.limitTraceIm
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
  const aweTimersRef = useRef<number[]>([]);
  const aweRafRef = useRef<number>(0);
  const awePausedRef = useRef(false); // an Awe Moment froze time and must release it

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

  // Creator, Exhibition & Guided Awe Story state
  const [isRecording, setIsRecording] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [autoTour, setAutoTour] = useState(false);
  const [cinemaMode, setCinemaMode] = useState(false);
  const [aweCaption, setAweCaption] = useState<string | null>(null);
  const [highlightedControlId, setHighlightedControlId] = useState<string | null>(null);

  const [telemetry, setTelemetry] = useState<TelemetrySnapshot>({
    fps: 60,
    statusText: 't = 11.800 · |ζ| = 1.120 · Zeros: 0',
    liveFormula: 'ζ(0.5 + 11.800i)',
    zetaT: 11.8,
    detectedZeros: [],
    lpfHz: 920,
    reverbPct: 34,
  });

  const stopAweMoment = useCallback(() => {
    for (const tid of aweTimersRef.current) window.clearTimeout(tid);
    aweTimersRef.current = [];
    if (aweRafRef.current) {
      cancelAnimationFrame(aweRafRef.current);
      aweRafRef.current = 0;
    }
    if (awePausedRef.current) {
      awePausedRef.current = false;
      sceneRef.current?.updateParams({ paused: false });
      setParams((prev) => ({ ...prev, paused: false }));
    }
    setAweCaption(null);
  }, []);

  const handleUpdateParams = useCallback((patch: Partial<SimulatorParams>) => {
    setParams((prev) => {
      const merged = { ...prev, ...patch };
      sceneRef.current?.updateParams(patch);
      return merged;
    });
  }, []);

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
    mathScene.setInteractionCallbacks(
      () => {
        setParams((prev) => ({ ...prev, fourierPreset: 'drawn', fourierDrawMode: false }));
      },
      (re, im) => {
        setParams((prev) => ({ ...prev, domainPoleX: re, domainPoleY: im, domainAutoOrbit: false }));
      }
    );
    if (initialBoot.mode !== 'zeta') {
      mathScene.setMode(initialBoot.mode);
    }
    sceneRef.current = mathScene;

    return () => {
      stopAweMoment();
      mathScene.dispose();
      audio.dispose();
      sceneRef.current = null;
      audioRef.current = null;
    };
  }, [initialBoot, stopAweMoment]);

  useEffect(() => {
    document.documentElement.lang = lang;
    sceneRef.current?.setLanguage(lang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage write errors
    }
  }, [lang]);

  // Interactive Formula Symbol <-> Control Highlight visual effect
  useEffect(() => {
    if (!highlightedControlId) return;
    const el = document.getElementById(highlightedControlId);
    if (!el) return;
    el.setAttribute('data-symbol-highlight', 'true');
    return () => {
      el.removeAttribute('data-symbol-highlight');
    };
  }, [highlightedControlId]);

  // Semantic formula colours follow the active theme (see .kc-a/.kc-b/.kc-c)
  useEffect(() => {
    const [a, b, c] = THEME_META[params.theme].katex;
    const root = document.documentElement.style;
    root.setProperty('--kc-a', a);
    root.setProperty('--kc-b', b);
    root.setProperty('--kc-c', c);
  }, [params.theme]);

  // Auto-Tour cycles through all 23 mathematical worlds every 14s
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

  const handleSelectMode = useCallback(
    (nextMode: FormulaMode) => {
      stopAweMoment();
      setMode(nextMode);
      setParams((prev) => {
        if (!prev.fourierDrawMode) return prev;
        return { ...prev, fourierDrawMode: false };
      });
      sceneRef.current?.setMode(nextMode);
    },
    [stopAweMoment]
  );

  // Curated Guided "Awe Moments" — choreographed mathematical stories per world!
  const handleToggleAweMoment = useCallback(() => {
    if (aweCaption) {
      stopAweMoment();
      handleUpdateParams({ bulletTime: false, longExposure: 0 });
      return;
    }

    const ko = lang === 'ko';
    const schedule = (ms: number, fn: () => void) => {
      const id = window.setTimeout(fn, ms);
      aweTimersRef.current.push(id);
    };

    if (mode === 'zeta') {
      setAweCaption(
        ko
          ? '✨ 제1 비자명 영점 (t = 14.1347) 접근 중 — 원점 관통 순간 불릿 타임 진입!'
          : '✨ Approaching 1st Non-Trivial Zero (t = 14.1347) — entering Bullet-Time at the origin!'
      );
      sceneRef.current?.resetZeta(13.25);
      handleUpdateParams({ paused: false, speed: 1.0, bulletTime: false, zetaDepth3D: 0.45 });
      schedule(1900, () => {
        handleUpdateParams({ bulletTime: true, longExposure: 0.72 });
        setAweCaption(
          ko
            ? '🌌 원점 (0, 0) 관통 — 소수(Prime)의 분포를 지배하는 공명 파동!'
            : '🌌 Piercing (0, 0) — the harmonic resonance governing every prime number!'
        );
      });
      schedule(6800, () => {
        handleUpdateParams({ bulletTime: false, longExposure: 0.0 });
        stopAweMoment();
      });
    } else if (mode === 'phyllotaxis') {
      setAweCaption(
        ko
          ? '🌻 137.25° → 137.508°(황금각) 스위프 — 단 0.25° 차이로 빈틈이 사라지는 자연의 기적'
          : '🌻 Sweeping 137.25° → 137.508° (Golden Angle) — watch gaps vanish at nature’s irrational optimum'
      );
      handleUpdateParams({ phylloAutoSweep: false, paused: false, phylloCount: 8500 });
      const startTs = performance.now();
      const tick = (now: number) => {
        const u = Math.min(1, (now - startTs) / 6500);
        const angle = u < 0.7 ? 137.25 + (GOLDEN_ANGLE_DEG - 137.25) * (u / 0.7) : GOLDEN_ANGLE_DEG;
        handleUpdateParams({ phylloAngleDeg: angle });
        if (u >= 0.7) {
          setAweCaption(
            ko
              ? '✨ 정확히 137.507764° (360°/φ²) — 피보나치 나선이 빈틈없이 완성되었습니다!'
              : '✨ Exact 137.507764° (360°/φ²) — perfect gapless Fibonacci spirals locked!'
          );
        }
        if (u < 1) {
          aweRafRef.current = requestAnimationFrame(tick);
        } else {
          schedule(2200, stopAweMoment);
        }
      };
      aweRafRef.current = requestAnimationFrame(tick);
    } else if (mode === 'threebody') {
      setAweCaption(
        ko
          ? '∞ 단계 1/2: m₃ = 1.00 — 세 별이 영원히 춤추는 완벽한 8자 주기 궤도'
          : '∞ Act 1/2: m₃ = 1.00 — eternal periodic Figure-8 gravitational choreography'
      );
      handleUpdateParams({ tbPreset: 'figure8', tbMass3: 1.0, paused: false, longExposure: 0.75 });
      schedule(3600, () => {
        handleUpdateParams({ tbMass3: 1.03 });
        setAweCaption(
          ko
            ? '💥 단계 2/2: 질량을 단 +0.03만 변경 — 영원하던 질서가 중력 카오스로 붕괴!'
            : '💥 Act 2/2: Mass nudged by just +0.03 — mathematical eternity shatters into chaos!'
        );
      });
      schedule(9500, () => {
        handleUpdateParams({ longExposure: 0 });
        stopAweMoment();
      });
    } else if (mode === 'mandelbulb') {
      setAweCaption(
        ko
          ? '🏛️ 차수 n = 2 → 8 실시간 변형 — 단일 수식에서 피어나는 3D 프랙탈 대성당'
          : '🏛️ Morphing Power n = 2 → 8 — watching a 3D fractal cathedral crystallize live'
      );
      handleUpdateParams({ mandelbulbAutoMorph: false, mandelbulbAutoOrbit: true, paused: false });
      const startTs = performance.now();
      const tick = (now: number) => {
        const u = Math.min(1, (now - startTs) / 7000);
        const eased = u * u * (3 - 2 * u);
        handleUpdateParams({ mandelbulbPower: 2.2 + 5.8 * eased });
        if (u < 1) aweRafRef.current = requestAnimationFrame(tick);
        else schedule(1800, stopAweMoment);
      };
      aweRafRef.current = requestAnimationFrame(tick);
    } else if (mode === 'blackhole') {
      setAweCaption(
        ko
          ? '🕳️ 솔라 가르강튀아 시네마틱 틸트 — 중력 렌즈로 휘어지는 광자구 & 강착원반'
          : '🕳️ Solar Gargantua Cinematic Flyby — photons bending around the Schwarzschild photon sphere'
      );
      handleUpdateParams({ theme: 'solar', bhAutoOrbit: true, bhDiskGlow: 1.5, paused: false });
      sceneRef.current?.setCameraPreset('macro');
      schedule(7500, stopAweMoment);
    } else if (mode === 'limitset') {
      setAweCaption(
        ko
          ? '📿 t = √3 — 진주가 여섯 개씩 닫힌 고리를 이루는 왕관'
          : '📿 t = √3 — a crown whose pearls close into rings of six'
      );
      handleUpdateParams({ limitAutoMorph: false, limitAutoOrbit: true, limitZoom: 1, paused: false });
      const startTs = performance.now();
      let act = 0;
      const tick = (now: number) => {
        const s = (now - startTs) / 1000;
        const open = Math.min(1, Math.max(0, (s - 1.2) / 5));
        const curl = Math.min(1, Math.max(0, (s - 6.4) / 5));
        const ease = (u: number) => u * u * (3 - 2 * u);
        const [limitTraceRe, limitTraceIm] = clampMaskitTrace(
          Math.sqrt(3) + (2 - Math.sqrt(3)) * ease(open) - 0.07 * ease(curl),
          0.08 * ease(curl)
        );
        handleUpdateParams({ limitTraceRe, limitTraceIm });
        if (act === 0 && open >= 1) {
          act = 1;
          setAweCaption(
            ko
              ? '✨ t = 2 — 고리의 두 끝이 끝없이 다가가지만, 오직 극한에서만 만납니다'
              : '✨ t = 2 — the two ends of each ring approach forever and meet only in the limit'
          );
        }
        if (curl < 1) {
          aweRafRef.current = requestAnimationFrame(tick);
        } else {
          setAweCaption(
            ko
              ? '🌙 멈춤 — 빛이 한 겹씩 쌓이며 극한집합이 현상됩니다'
              : '🌙 Stillness — light gathers, layer by layer, and the limit set develops'
          );
          awePausedRef.current = true;
          handleUpdateParams({ paused: true });
          schedule(9000, stopAweMoment);
        }
      };
      aweRafRef.current = requestAnimationFrame(tick);
    } else {
      setAweCaption(
        ko
          ? '✨ 장노출 라이트 페인팅 + 시네마틱 감상 시퀀스 진행 중…'
          : '✨ Cinematic Long-Exposure Light Painting showcase active…'
      );
      handleUpdateParams({ paused: false, longExposure: 0.84, bloomStrength: 0.65 });
      schedule(7500, () => {
        handleUpdateParams({ longExposure: 0.0, bloomStrength: 0.35 });
        stopAweMoment();
      });
    }
  }, [aweCaption, handleUpdateParams, lang, mode, stopAweMoment]);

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

  const handleExportPoster = useCallback(() => {
    const glCanvas = sceneRef.current?.getGlCanvas();
    if (!glCanvas) return;
    const meta = FORMULA_CATALOG[mode];
    const text = FORMULA_I18N[lang][mode];
    exportGalleryPoster({
      glCanvas,
      modeId: mode,
      title: text.title,
      liveFormula: telemetry.liveFormula,
      meaning: text.meaning,
      accentHex: meta.accentHex,
      theme: params.theme,
    });
  }, [lang, mode, params.theme, telemetry.liveFormula]);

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
  const handleSetCameraPreset = useCallback(
    (preset: CameraAnglePreset) => sceneRef.current?.setCameraPreset(preset),
    []
  );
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

  // Global keyboard shortcuts (including Shift hold-down Bullet-Time & X Split Compare)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT')) return;
      if (e.key === 'Shift' && !e.repeat) {
        handleUpdateParams({ bulletTime: true });
        return;
      }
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
      } else if (lower === 'x') {
        setParams((prev) => {
          const splitCompare = !prev.splitCompare;
          sceneRef.current?.updateParams({ splitCompare });
          return { ...prev, splitCompare };
        });
      } else if (lower === 'h' || e.key === 'Escape') {
        setCinemaMode((c) => (e.key === 'Escape' ? false : !c));
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') {
        handleUpdateParams({ bulletTime: false });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleResetCamera, handleSelectMode, handleToggleLanguage, handleToggleSound, handleUpdateParams]);

  const ui = UI_I18N[lang];
  const cursorClass =
    mode === 'turing' || (mode === 'fourier' && params.fourierDrawMode) || mode === 'domain'
      ? 'cursor-crosshair'
      : 'cursor-grab active:cursor-grabbing';

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0B0F19]">
      <div ref={glContainerRef} className={`absolute inset-0 w-full h-full ${cursorClass}`} />
      <canvas
        ref={hudCanvasRef}
        className="absolute inset-0 w-full h-full block pointer-events-none"
      />

      {/* Split-Screen A | B Draggable Curtain Overlay */}
      {params.splitCompare && (
        <SplitCurtainOverlay
          mode={mode}
          lang={lang}
          ratio={params.splitRatio}
          onChangeRatio={(r) => handleUpdateParams({ splitRatio: r })}
        />
      )}

      {/* Draw-to-Fourier Floating Canvas Banner */}
      {mode === 'fourier' && params.fourierDrawMode && !cinemaMode && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-30 glass-panel border border-[#00F2FE]/60 rounded-full px-4 py-2 text-xs text-white flex items-center gap-2 shadow-[0_0_24px_rgba(0,242,254,0.3)] pointer-events-auto">
          <Pencil className="w-3.5 h-3.5 text-[#00F2FE]" />
          <span>{ui.fourierDrawBanner}</span>
          <button
            type="button"
            onClick={() => handleUpdateParams({ fourierDrawMode: false })}
            className="text-slate-400 hover:text-white ml-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Guided Awe Moment Story Caption Pill */}
      {aweCaption && (
        <div
          id="awe-story-banner"
          className="fixed top-24 left-1/2 -translate-x-1/2 z-30 glass-panel border border-[#FF2A85]/50 rounded-full px-4 py-2 text-xs text-white flex items-center gap-2 shadow-[0_0_24px_rgba(255,42,133,0.3)] pointer-events-auto max-w-[90vw]"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#FF2A85] shrink-0 animate-pulse" />
          <span className="truncate">{aweCaption}</span>
          <button
            type="button"
            onClick={handleToggleAweMoment}
            className="text-slate-400 hover:text-white ml-1 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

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
          splitCompare={params.splitCompare}
          bulletTime={params.bulletTime}
          onSelectMode={handleSelectMode}
          onToggleLanguage={handleToggleLanguage}
          onSnapshot={handleSnapshot}
          onExportPoster={handleExportPoster}
          onToggleRecord={handleToggleRecord}
          onShareLink={() => void handleShareLink()}
          onToggleAutoTour={() => setAutoTour((t) => !t)}
          onToggleSplitCompare={() => handleUpdateParams({ splitCompare: !params.splitCompare })}
          onToggleBulletTime={() => handleUpdateParams({ bulletTime: !params.bulletTime })}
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
          onSetCameraPreset={handleSetCameraPreset}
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

        {/* Interactive Mandelbrot <-> Julia Explorer Minimap */}
        {mode === 'fractal' && params.fractalType === 'julia' && !params.splitCompare && (
          <MandelbrotMinimap
            cRe={params.fractalCRe}
            cIm={params.fractalCIm}
            lang={lang}
            onSelectC={(re, im) =>
              handleUpdateParams({
                fractalCRe: re,
                fractalCIm: im,
                fractalAutoMorph: false,
              })
            }
          />
        )}

        <FormulaCard
          mode={mode}
          lang={lang}
          liveFormula={telemetry.liveFormula}
          aweActive={Boolean(aweCaption)}
          onToggleAwe={handleToggleAweMoment}
          onHighlightControl={setHighlightedControlId}
        />
      </div>
    </main>
  );
}

export default App;
