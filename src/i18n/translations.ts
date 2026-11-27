import type { FormulaMode, FourierPreset } from '../types';

export type Language = 'en' | 'ko';

export interface FormulaText {
  tabLabel: string;
  title: string;
  meaning: string;
}

export interface UIStrings {
  navAria: string;
  controls: string;
  close: string;
  panelAria: string;
  dragRotateZoom: string;
  dragPanZoom: string;
  play: string;
  pause: string;
  playPauseTitle: string;
  resetCameraTitle: string;
  soundOn: string;
  soundOff: string;
  scaleAria: string;
  masterVolume: string;
  simSpeed: string;
  // Zeta
  zetaScrubT: string;
  zetaDepth3D: string;
  zetaJumpZero: string;
  reset: string;
  zetaWaiting: string;
  // Euler
  eulerOrderN: string;
  eulerAngleX: string;
  eulerHeight3D: string;
  eulerPiPreset: string;
  replay: string;
  eulerAutoAnim: string;
  // Lorenz
  lorenzSigma: string;
  lorenzRho: string;
  lorenzBeta: string;
  autoOrbit: string;
  lorenzRestore: string;
  lorenzSlow: string;
  lorenzFast: string;
  // Fourier
  fourierTerms: string;
  fourierCirclesUnit: (n: number) => string;
  fourierDepth3D: string;
  fourierClear: string;
  fourierPresets: Record<FourierPreset, string>;
  // Phyllotaxis
  phylloAngle: string;
  phylloCount: string;
  phylloDome: string;
  phylloLockGolden: string;
  phylloAutoSweep: string;
  // Fractal
  fractalJulia: string;
  fractalMandelbrot: string;
  fractalAutoMorph: string;
  fractalBaseZoom: string;
  fractalIterations: string;
  juliaPresetNames: [string, string, string, string];
  // Hopf
  hopfDensity: string;
  hopfFibersUnit: (n: number) => string;
  hopfLayers: string;
  hopfRot4D: string;
  hopfAutoOrbit: string;
  // Chladni
  chladniModeN: string;
  chladniModeM: string;
  chladniWave3D: string;
  chladniAutoCycle: string;
  chladniReseed: string;
  chladniPresetLabels: [string, string, string, string];
  // Formula Card
  formulaCardAria: string;
  collapse: string;
  expand: string;
  // Language switch
  langToggleTitle: string;
}

export const FORMULA_I18N: Record<Language, Record<FormulaMode, FormulaText>> = {
  en: {
    zeta: {
      tabLabel: 'Riemann Zeta ζ(s)',
      title: 'Riemann Zeta Critical Line',
      meaning:
        'As t increases along the critical line Re(s) = 1/2, ζ(s) traces an intricate spiral in the complex plane. Each exact crossing through the origin (0, 0) marks a non-trivial zero, emitting triple ripple waves and harmonic chimes.',
    },
    euler: {
      tabLabel: 'Euler Series eⁱᵖ',
      title: 'Euler Identity · Taylor Series',
      meaning:
        'Multiplying by the imaginary unit i rotates each consecutive vector by exactly 90° counter-clockwise. As n grows, k! shrinks each turn into an inward spiral that converges directly onto (−1, 0) on the unit circle.',
    },
    lorenz: {
      tabLabel: 'Lorenz Attractor',
      title: 'Lorenz Chaotic Attractor · 50K GPU',
      meaning:
        '50,000 GPU particles flow endlessly along the twin-lobed strange attractor without ever repeating a path. Velocity and curvature surges shift particle color temperature toward neon magenta while opening the LPF filter and reverb.',
    },
    fourier: {
      tabLabel: 'Fourier Epicycles',
      title: 'Fourier Epicycles · Harmonic Synthesis',
      meaning:
        'Any closed curve can be decomposed into a sum of pure rotating circles (epicycles) spinning at harmonic frequencies. Increasing N locks more harmonics together to trace hearts, stars, infinity loops, and square waves.',
    },
    phyllotaxis: {
      tabLabel: 'Golden Angle',
      title: 'Golden Angle Phyllotaxis · 137.508°',
      meaning:
        'Nature packs sunflower seeds and pinecones at the golden angle (360°/φ² ≈ 137.508°). Nudging the angle by even 0.2° shatters the interlocking Fibonacci spirals (21, 34, 55, 89) into rigid radial spokes.',
    },
    fractal: {
      tabLabel: 'Julia · Mandelbrot',
      title: 'Julia & Mandelbrot GPU Fractal',
      meaning:
        'Iterating z² + c hundreds of times per pixel on a real-time GLSL fragment shader reveals an infinite self-similar boundary. Drag to pan, scroll to zoom deeply, or morph the complex parameter c live.',
    },
    hopf: {
      tabLabel: '4D Hopf Fibration',
      title: 'Hopf Fibration · 4D Sphere S³ → S²',
      meaning:
        'Stereographically projecting the 4-dimensional hypersphere S³ into 3D space creates nested tori woven from interlocked Villarceau circles that never intersect. 4D Clifford rotation continuously turns the hypersphere inside-out.',
    },
    chladni: {
      tabLabel: 'Chladni Resonance',
      title: 'Chladni Acoustic Standing Waves · 36K',
      meaning:
        'When a plate resonates at eigenmodes (n, m), 36,000 luminous particles migrate away from vibrating antinodes and crystallize along zero-amplitude nodal lines—turning acoustic frequencies into geometric mandalas.',
    },
  },
  ko: {
    zeta: {
      tabLabel: '리만 제타 ζ(s)',
      title: 'Riemann Zeta Critical Line',
      meaning:
        '임계선 Re(s) = 1/2 위에서 t가 증가하면 복소평면에 거대한 나선 궤적이 그려집니다. 궤적이 정확히 원점 (0, 0)을 관통하는 순간(비자명 영점) 소수(Prime)의 공명 파동(Ripple)과 배음 화음이 울려 퍼집니다.',
    },
    euler: {
      tabLabel: '오일러 급수 eⁱᵖ',
      title: 'Euler Identity · Taylor Series',
      meaning:
        '허수 단위 i를 곱할 때마다 벡터가 반시계 방향으로 정확히 90°씩 회전합니다. 차수 n이 커질수록 분모 k!의 폭발적 성장으로 벡터가 소용돌이치며 줄어들어, 마침내 단위원 위의 (−1, 0)에 완벽히 수렴합니다.',
    },
    lorenz: {
      tabLabel: '로렌츠 끌개',
      title: 'Lorenz Chaotic Attractor · 50K GPU',
      meaning:
        '50,000개의 GPU 파티클이 나비 날개 형태의 이상한 끌개(Strange Attractor) 위를 영원히 겹치지 않고 흐릅니다. 속도와 곡률이 급변하는 중심 전이 구간에서 색온도가 마젠타로 달아오르며 필터와 리버브가 열립니다.',
    },
    fourier: {
      tabLabel: '푸리에 주전원',
      title: 'Fourier Epicycles · Harmonic Synthesis',
      meaning:
        '아무리 복잡한 닫힌 곡선이라도 서로 다른 속도로 회전하는 순수한 원(주전원)들의 합으로 분해할 수 있습니다. 차수 N을 늘릴수록 회전 벡터들이 정교하게 맞물려 하트·별·사각형을 완벽히 그려냅니다.',
    },
    phyllotaxis: {
      tabLabel: '황금각 나선',
      title: 'Golden Angle Phyllotaxis · 137.508°',
      meaning:
        '해바라기 씨앗과 솔방울이 공간을 가장 효율적으로 채우는 황금각(137.508°) 배열입니다. 각도를 단 0.2°만 어긋나게 조절해도 완벽했던 피보나치 나선(21, 34, 55, 89개)이 순식간에 직선 살로 무너집니다.',
    },
    fractal: {
      tabLabel: '줄리아·만델브로트',
      title: 'Julia & Mandelbrot GPU Fractal',
      meaning:
        '단 두 글자의 점화식 z² + c를 복소평면 픽셀마다 GPU 셰이더로 수백 번 반복하면, 무한히 확대해도 자기유사 구조가 끝없이 펼쳐지는 프랙탈 우주 경계가 탄생합니다. 드래그로 이동하고 스크롤로 줌인해 보세요.',
    },
    hopf: {
      tabLabel: '4D 호프 파이버',
      title: 'Hopf Fibration · 4D Sphere S³ → S²',
      meaning:
        '4차원 초구(S³)를 3차원 공간에 입체사영하면, 서로 단 한 번도 겹치지 않으면서 고리처럼 맞물린 수많은 원(빌라소 원)들이 중첩된 도넛(토러스) 껍질을 이룹니다. 4D 회전으로 초구가 뒤집히는 경이를 관찰하세요.',
    },
    chladni: {
      tabLabel: '클라드니 공명',
      title: 'Chladni Acoustic Standing Waves · 36K',
      meaning:
        '금속판이 특정 고유진동수 (n, m)로 공명할 때 36,000개의 빛 입자가 진동이 0인 마디선(Nodal Line)으로 스스로 모여 기하학적 만다라를 형성합니다. 소리가 눈에 보이는 결정 구조로 바뀌는 물리-수학의 정수입니다.',
    },
  },
};

export const UI_I18N: Record<Language, UIStrings> = {
  en: {
    navAria: 'Select mathematical simulation mode',
    controls: 'Controls',
    close: 'Close',
    panelAria: 'Simulation control panel',
    dragRotateZoom: 'Drag to orbit · Scroll to zoom',
    dragPanZoom: 'Drag to pan · Scroll to zoom',
    play: 'Play',
    pause: 'Pause',
    playPauseTitle: 'Play / Pause (Space)',
    resetCameraTitle: 'Reset Camera (R)',
    soundOn: 'Sound ON',
    soundOff: 'Sound OFF',
    scaleAria: 'Musical scale',
    masterVolume: 'Master Volume',
    simSpeed: 'Simulation Speed',
    zetaScrubT: 'Imaginary Part t',
    zetaDepth3D: '3D Helix Depth (Z = t)',
    zetaJumpZero: 'Jump to Next Zero',
    reset: 'Reset',
    zetaWaiting: 'Awaiting non-trivial zero crossing...',
    eulerOrderN: 'Taylor Order (n)',
    eulerAngleX: 'Rotation Angle (x)',
    eulerHeight3D: '3D Term Staircase',
    eulerPiPreset: 'x = π (Euler Identity)',
    replay: 'Replay',
    eulerAutoAnim: 'Auto-cycle order animation',
    lorenzSigma: 'σ (Prandtl)',
    lorenzRho: 'ρ (Rayleigh)',
    lorenzBeta: 'β (Geometry)',
    autoOrbit: 'Auto-orbit',
    lorenzRestore: 'Classic Preset',
    lorenzSlow: 'Slow (Violet)',
    lorenzFast: 'Fast (Magenta)',
    fourierTerms: 'Epicycle Harmonics (N)',
    fourierCirclesUnit: (n) => `${n} circles`,
    fourierDepth3D: '3D Time Helix Depth',
    fourierClear: 'Clear & Redraw Curve',
    fourierPresets: {
      heart: 'Heart ♥',
      star: 'Star ★',
      infinity: 'Infinity ∞',
      square: 'Square □',
    },
    phylloAngle: 'Divergence Angle (θ)',
    phylloCount: 'Seed Count (N)',
    phylloDome: '3D Dome Curvature',
    phylloLockGolden: 'Lock 137.508° Golden Angle',
    phylloAutoSweep: 'Micro-sweep angle (phase shift)',
    fractalJulia: 'Julia Set',
    fractalMandelbrot: 'Mandelbrot',
    fractalAutoMorph: 'Live complex orbit morph',
    fractalBaseZoom: 'Base Zoom',
    fractalIterations: 'Max Iterations',
    juliaPresetNames: ['Dragon Spiral', 'Douady Rabbit', 'Coral Galaxy', 'Golden Dendrite'],
    hopfDensity: 'Fiber Density (Villarceau)',
    hopfFibersUnit: (n) => `${n} fibers`,
    hopfLayers: 'Nested Torus Layers',
    hopfRot4D: '4D Clifford Rotation',
    hopfAutoOrbit: 'Camera Auto-orbit',
    chladniModeN: 'Resonance Mode n',
    chladniModeM: 'Resonance Mode m',
    chladniWave3D: '3D Standing Wave Height',
    chladniAutoCycle: 'Auto-cycle harmonics',
    chladniReseed: 'Scatter',
    chladniPresetLabels: ['(3, 5) Petals', '(2, 7) Star', '(4, 9) Mandala', '(5, 8) Lattice'],
    formulaCardAria: 'Active formula and geometric intuition',
    collapse: 'Hide',
    expand: 'Show',
    langToggleTitle: 'Switch Language (EN / 한국어) — Key: L',
  },
  ko: {
    navAria: '수식 시뮬레이션 모드 선택',
    controls: '컨트롤',
    close: '닫기',
    panelAria: '시뮬레이션 제어 패널',
    dragRotateZoom: '드래그 회전 · 스크롤 줌',
    dragPanZoom: '드래그 팬 · 스크롤 줌',
    play: '재생',
    pause: '일시정지',
    playPauseTitle: '일시정지 / 재생 (Space)',
    resetCameraTitle: '카메라 초기화 (R)',
    soundOn: 'Sound ON',
    soundOff: 'Sound OFF',
    scaleAria: '음계 선택',
    masterVolume: '마스터 볼륨',
    simSpeed: '시뮬레이션 속도',
    zetaScrubT: '허수부 t 탐색',
    zetaDepth3D: '3D 나선 깊이 (Z = t)',
    zetaJumpZero: '다음 영점으로 점프',
    reset: '초기화',
    zetaWaiting: '비자명 영점 통과 대기 중...',
    eulerOrderN: '테일러 차수 (n)',
    eulerAngleX: '회전 각도 (x)',
    eulerHeight3D: '3D 차수 계단 높이',
    eulerPiPreset: 'x = π (오일러 항등식)',
    replay: '처음부터',
    eulerAutoAnim: '차수 자동 순환 애니메이션',
    lorenzSigma: 'σ (Prandtl 수)',
    lorenzRho: 'ρ (Rayleigh 수)',
    lorenzBeta: 'β (기하학적 비율)',
    autoOrbit: '자동 회전',
    lorenzRestore: '고전 계수 복원',
    lorenzSlow: '저속 (바이올렛)',
    lorenzFast: '고속 (네온 마젠타)',
    fourierTerms: '주전원 차수 (N)',
    fourierCirclesUnit: (n) => `${n}개 원`,
    fourierDepth3D: '3D 시간 나선 깊이',
    fourierClear: '궤적 지우고 다시 그리기',
    fourierPresets: {
      heart: '하트 ♥',
      star: '별 ★',
      infinity: '무한대 ∞',
      square: '사각파 □',
    },
    phylloAngle: '발산각 (θ)',
    phylloCount: '씨앗 개수 (N)',
    phylloDome: '3D 돔 곡률',
    phylloLockGolden: '137.508° 황금각 고정',
    phylloAutoSweep: '황금각 미세 흔들림 (상전이 관찰)',
    fractalJulia: '줄리아 (Julia)',
    fractalMandelbrot: '만델브로트',
    fractalAutoMorph: '실시간 복소 궤도 변형',
    fractalBaseZoom: '기본 줌 배율',
    fractalIterations: '반복 정밀도 (Iterations)',
    juliaPresetNames: ['용의 나선', '두아디 토끼', '산호 은하', '황금 덴드라이트'],
    hopfDensity: '파이버 밀도 (빌라소 원)',
    hopfFibersUnit: (n) => `${n}개`,
    hopfLayers: '중첩 토러스 층',
    hopfRot4D: '4D 초구 회전 속도',
    hopfAutoOrbit: '카메라 자동 공전',
    chladniModeN: '공명 차수 n',
    chladniModeM: '공명 차수 m',
    chladniWave3D: '3D 정상파 진폭',
    chladniAutoCycle: '하모닉 자동 순환',
    chladniReseed: '입자 재분산',
    chladniPresetLabels: ['(3, 5) 꽃잎', '(2, 7) 별자리', '(4, 9) 만다라', '(5, 8) 격자'],
    formulaCardAria: '현재 수식 및 기하학적 의미',
    collapse: '접기',
    expand: '펼치기',
    langToggleTitle: '언어 전환 (EN / 한국어) — 단축키: L',
  },
};
