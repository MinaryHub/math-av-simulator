import type { LimitSetPresetId } from '../math/kleinian';
import type {
  CameraAnglePreset,
  ColorTheme,
  DomainPreset,
  FormulaMode,
  FourierPreset,
  PolytopeType,
  SynthTimbre,
  ThreeBodyPreset,
} from '../types';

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
  dragPaintHint: string;
  dragDrawHint: string;
  dragHyperbolicHint: string;
  dragMobiusHint: string;
  dragPoleHint: string;
  play: string;
  pause: string;
  playPauseTitle: string;
  resetCameraTitle: string;
  soundOn: string;
  soundOff: string;
  micOn: string;
  micOff: string;
  scaleAria: string;
  timbreLabels: Record<SynthTimbre, string>;
  masterVolume: string;
  simSpeed: string;
  // Creator tools & Visuals
  snapshotTitle: string;
  posterBtn: string;
  posterTitle: string;
  recordStart: string;
  recordStop: string;
  shareTitle: string;
  shareCopied: string;
  tourStart: string;
  tourStop: string;
  cinemaHide: string;
  cinemaExit: string;
  compareLabel: string;
  compareTitle: string;
  aweMomentBtn: string;
  aweStopBtn: string;
  bulletTimeLabel: string;
  longExposureLabel: string;
  cameraAngles: Record<CameraAnglePreset, string>;
  themeLabel: string;
  themeNames: Record<ColorTheme, string>;
  bloomLabel: string;
  // 1. Zeta
  zetaScrubT: string;
  zetaDepth3D: string;
  zetaJumpZero: string;
  reset: string;
  zetaWaiting: string;
  // 2. Euler
  eulerOrderN: string;
  eulerAngleX: string;
  eulerHeight3D: string;
  eulerPiPreset: string;
  replay: string;
  eulerAutoAnim: string;
  // 3. Lorenz
  lorenzSigma: string;
  lorenzRho: string;
  lorenzBeta: string;
  autoOrbit: string;
  lorenzRestore: string;
  lorenzSlow: string;
  lorenzFast: string;
  // 4. Fourier
  fourierTerms: string;
  fourierCirclesUnit: (n: number) => string;
  fourierDepth3D: string;
  fourierClear: string;
  fourierDrawBtn: string;
  fourierDrawActive: string;
  fourierDrawBanner: string;
  fourierPresets: Record<FourierPreset, string>;
  // 5. Phyllotaxis
  phylloAngle: string;
  phylloCount: string;
  phylloDome: string;
  phylloLockGolden: string;
  phylloAutoSweep: string;
  // 6. Fractal
  fractalJulia: string;
  fractalMandelbrot: string;
  fractalAutoMorph: string;
  fractalBaseZoom: string;
  fractalIterations: string;
  fractalMapHint: string;
  juliaPresetNames: [string, string, string, string];
  // 7. Hopf
  hopfDensity: string;
  hopfFibersUnit: (n: number) => string;
  hopfLayers: string;
  hopfRot4D: string;
  hopfAutoOrbit: string;
  // 8. Chladni
  chladniModeN: string;
  chladniModeM: string;
  chladniWave3D: string;
  chladniAutoCycle: string;
  chladniReseed: string;
  chladniPresetLabels: [string, string, string, string];
  // 9. Klein Bottle
  kleinMorph: string;
  kleinRadius: string;
  kleinTorusBtn: string;
  kleinBottleBtn: string;
  // 10. 3D Lissajous Knots
  lissFreqA: string;
  lissFreqB: string;
  lissFreqC: string;
  lissPhaseSpeed: string;
  lissPresetLabels: [string, string, string, string];
  // 11. 3D Superformula
  superM: string;
  superN1: string;
  superN23: string;
  superAutoMorph: string;
  superPresetLabels: [string, string, string, string];
  // 12. Double Pendulum
  pendAngle: string;
  pendGravity: string;
  pendMassRatio: string;
  pendSwarm: string;
  pendDropAgain: string;
  // 13. Quantum Orbitals
  orbN: string;
  orbL: string;
  orbM: string;
  orbResample: string;
  // 14. Gray-Scott Turing
  turingFeed: string;
  turingKill: string;
  turingBrush: string;
  turingReseed: string;
  turingPresetLabels: [string, string, string, string];
  // 15. Three-Body Problem
  tbMass3: string;
  tbResetOrbit: string;
  tbPresets: Record<ThreeBodyPreset, string>;
  // 16. Black Hole Lensing
  bhMass: string;
  bhDiskGlow: string;
  bhTilt: string;
  // 18. Poincaré Disk
  pcP: string;
  pcQ: string;
  pcModelDisk: string;
  pcModelHalf: string;
  pcFlow: string;
  pcRule: string;
  pcRecentre: string;
  // 19. Poincaré Section
  hhEnergy: string;
  hhOrbits: string;
  hhTrails: string;
  hhClear: string;
  hhReseed: string;
  hhPresets: Record<'regular' | 'mixed' | 'chaos', string>;
  // Formula colour legend
  legendVar: string;
  legendParam: string;
  legendInvariant: string;
  // 17. Custom Formula Lab
  customParamA: string;
  customParamB: string;
  customHint: string;
  customPresetLabels: [string, string, string, string];
  // 18. 3D Mandelbulb
  bulbPower: string;
  bulbZoom: string;
  bulbAutoMorph: string;
  bulbPresetLabels: [string, string, string, string];
  // 19. Poincaré Hyperbolic Disk
  poincareP: string;
  poincareQ: string;
  poincareAutoDrift: string;
  poincareCenterBtn: string;
  // 20. 4D Regular Polytopes
  polytopeSpeedXW: string;
  polytopeSpeedYZ: string;
  polytopeTypes: Record<PolytopeType, string>;
  // 21. Complex Domain Coloring
  domainPoleRe: string;
  domainPoleIm: string;
  domainPresets: Record<DomainPreset, string>;
  // 23. Kleinian Limit Set
  limitTraceRe: string;
  limitTraceIm: string;
  limitZoom: string;
  limitAutoMorph: string;
  limitDevelopHint: string;
  limitPresets: Record<LimitSetPresetId, string>;
  // Formula Card
  formulaCardAria: string;
  collapse: string;
  expand: string;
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
        '50,000 GPU particles flow endlessly along the twin-lobed strange attractor without ever repeating a path. Velocity and curvature surges shift particle color temperature while opening the LPF filter and reverb.',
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
    klein: {
      tabLabel: 'Klein Bottle',
      title: 'Figure-8 Klein Bottle · Non-Orientable Manifold',
      meaning:
        'A closed 3D surface with only ONE side and NO inside or outside. Slide the morph parameter to twist a standard Torus into a self-intersecting Figure-8 Klein Bottle while a glowing geodesic traveler reverses orientation.',
    },
    lissajous: {
      tabLabel: '3D Lissajous Knot',
      title: '3D Lissajous Harmonic Knot',
      meaning:
        'Three coupled sine oscillators vibrating along X, Y, and Z at integer frequency ratios (a : b : c) weave luminous 3D topological knots. Smooth phase drift continuously braids the knot through resonant symmetries.',
    },
    superformula: {
      tabLabel: '3D Superformula',
      title: 'Gielis 3D Superformula · Organic Geometry',
      meaning:
        'Johan Gielis’s single unified equation generates starfish, sea urchins, crystal polyhedra, and floral blooms in 3D space. Watch 20,000 bioluminescent particles morph seamlessly across nature’s symmetries.',
    },
    pendulum: {
      tabLabel: 'Double Pendulum',
      title: 'Double Pendulum · Butterfly Effect Swarm (48×)',
      meaning:
        '48 double pendulums drop from angles differing by just 0.0005 rad. For a few seconds they swing in uncanny unison—then explode into a luminous chaotic spectrum, proving sensitive dependence on initial conditions.',
    },
    orbital: {
      tabLabel: 'Quantum Orbitals',
      title: 'Hydrogen Atom Wavefunction · ψ(n,ℓ,m)',
      meaning:
        '32,000 electron samples drawn directly from |ψ(n,ℓ,m)|² via Metropolis-Hastings MCMC. Adjust quantum numbers (n, ℓ, m) to watch s, p, d, and f probability clouds and positive/negative wave-phase lobes materialize in 3D.',
    },
    turing: {
      tabLabel: 'Turing Patterns',
      title: 'Gray-Scott Reaction-Diffusion · GPU FBO',
      meaning:
        'Alan Turing’s morphogenesis mechanism solved live on a ping-pong GPU framebuffer. Paint directly on the canvas with your mouse to seed living corals, dividing cells, labyrinths, and leopard spots.',
    },
    threebody: {
      tabLabel: 'Three-Body Chaos',
      title: 'Newtonian Three-Body Gravitational Orbits',
      meaning:
        'Three luminous stars dance under exact symplectic gravity—beginning in the famous periodic Figure-8 choreography. Nudge Star 3’s mass by just 0.02 and watch mathematical eternity collapse into gravitational chaos.',
    },
    blackhole: {
      tabLabel: 'Black Hole Lensing',
      title: 'Schwarzschild Gravitational Lensing · GLSL',
      meaning:
        'Real-time general-relativistic raymarching bends photons around a Schwarzschild photon sphere, warping the glowing relativistic accretion disk into a luminous upper and lower Einstein Ring halo.',
    },
    poincare: {
      tabLabel: 'Poincaré Disk {p,q}',
      title: 'Poincaré Disk · Hyperbolic {p,q} Tiling',
      meaning:
        'Henri Poincaré’s disk squeezes the entire infinite hyperbolic plane inside a circle. Every p-gon here is exactly congruent—they only look smaller because distance blows up as 1/(1−|z|²) toward the rim. Drag to apply a Möbius isometry and watch the golden circle’s circumference grow like sinh ρ, exponentially faster than any Euclidean circle.',
    },
    poincaresection: {
      tabLabel: 'Poincaré Section',
      title: 'Poincaré Section · Hénon–Heiles Chaos',
      meaning:
        'Poincaré’s great idea from the three-body problem: slice the flow with a surface Σ and record only where orbits pierce it. Regular motion leaves closed KAM curves and island chains; chaos sprays a dust-like sea. Raise the energy E toward the escape value 1/6 and watch the invariant tori dissolve.',
    },
    custom: {
      tabLabel: 'Custom Formula Lab',
      title: 'Custom 3D Parametric Sandbox',
      meaning:
        'Type any mathematical equations for x(t), y(t), and z(t) using sin, cos, exp, pow, a, b, and pi. Our zero-eval compiler transforms your formula live into a glowing 3D neon sculpture with racing comets.',
    },
    mandelbulb: {
      tabLabel: '3D Mandelbulb',
      title: '3D Mandelbulb Fractal · SDF Raymarch',
      meaning:
        'Extending the 2D Mandelbrot set into spherical 3D coordinates births an alien cosmic cathedral of infinite fractal spires. Drag to orbit or morph the power exponent n to watch entire worlds crystallize from a single equation.',
    },
    tesseract: {
      tabLabel: '4D Tesseract',
      title: '4D Regular Polytopes · SO(4) Projection',
      meaning:
        'A 4D hypercube (Tesseract) and self-dual 24-Cell undergoing true Clifford double rotation in orthogonal 4D planes. As cells rotate through the 4th dimension w, inner and outer volumes invert smoothly inside-out.',
    },
    domain: {
      tabLabel: 'Domain Coloring',
      title: 'Complex Analysis · Conformal Domain Coloring',
      meaning:
        'Every point z in the complex plane is painted by the phase angle arg f(z) and contoured by log|f(z)|. Watch rainbow petals and logarithmic spirals bloom around zeros and poles—drag directly on the canvas to sculpt the field.',
    },
    limitset: {
      tabLabel: 'Limit Set',
      title: 'Limit Set · Indra’s Pearls',
      meaning:
        'Two Möbius maps, composed forever. Every pearl is the exact Möbius image of every other, and the gold dust between them is the limit set: the points where infinitely many pearls accumulate. Pause, and light gathers exposure by exposure until the image develops.',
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
        '50,000개의 GPU 파티클이 나비 날개 형태의 이상한 끌개(Strange Attractor) 위를 영원히 겹치지 않고 흐릅니다. 속도와 곡률이 급변하는 중심 전이 구간에서 색온도가 변화하며 필터와 리버브가 열립니다.',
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
    klein: {
      tabLabel: '클라인 병',
      title: 'Figure-8 Klein Bottle · Non-Orientable Manifold',
      meaning:
        '안과 밖의 구분이 없는 단 하나의 면으로 이루어진 비가향 3차원 위상 다양체입니다. 슬라이더로 일반 토러스가 8자형 클라인 병으로 뒤틀리는 과정과, 경계 없이 양면을 순회하는 빛 입자를 관찰해 보세요.',
    },
    lissajous: {
      tabLabel: '3D 리사주 매듭',
      title: '3D Lissajous Harmonic Knot',
      meaning:
        'X, Y, Z 축의 세 조화 진동자가 정수 주파수 비(a : b : c)로 진동하며 3차원 공간에 빛나는 위상 매듭을 엮어냅니다. 위상차가 흐르면서 매듭이 부드럽게 회전하며 화음 대칭을 그려냅니다.',
    },
    superformula: {
      tabLabel: '3D 슈퍼포뮬러',
      title: 'Gielis 3D Superformula · Organic Geometry',
      meaning:
        '요한 길리스의 단 하나의 통합 방정식으로 불가사리, 연꽃, 성게 껍질, 크리스탈 다면체까지 자연계의 모든 유기적 형태를 20,000개 발광 입자로 실시간 변형·생성합니다.',
    },
    pendulum: {
      tabLabel: '이중 진자 카오스',
      title: 'Double Pendulum · Butterfly Effect Swarm (48×)',
      meaning:
        '초기 각도가 불과 0.0005 rad씩만 다른 48개의 이중 진자를 동시에 낙하시킵니다. 처음 몇 초간 완벽히 일치해 움직이다가 순식간에 무지개빛 카오스로 폭발하는 나비 효과를 실시간으로 목격하세요.',
    },
    orbital: {
      tabLabel: '양자 오비탈',
      title: 'Hydrogen Atom Wavefunction · ψ(n,ℓ,m)',
      meaning:
        '수소 원자의 슈뢰딩거 방정식 해 |ψ(n,ℓ,m)|²에서 32,000개의 전자 확률 구름을 MCMC로 샘플링합니다. 양자수 (n, ℓ, m)를 조절해 s·p·d·f 오비탈의 대칭 엽과 파동 위상을 3D로 탐험하세요.',
    },
    turing: {
      tabLabel: '튜링 패턴',
      title: 'Gray-Scott Reaction-Diffusion · GPU FBO',
      meaning:
        '앨런 튜링의 생물 형태형성 방정식을 GPU 핑퐁 프레임버퍼로 실시간 연산합니다. 마우스로 화면을 문지르면 산호·세포 분열·미로·표범 무늬가 살아 움직이듯 자라납니다.',
    },
    threebody: {
      tabLabel: '3체 문제',
      title: 'Newtonian Three-Body Gravitational Orbits',
      meaning:
        '세 천체가 중력으로 얽혀 그리는 유명한 8자형(Figure-8) 주기 궤도를 심플렉틱 적분기로 계산합니다. 3번 별의 질량을 단 0.02만 바꿔도 영원하던 궤도가 예측 불가능한 중력 카오스로 붕괴합니다.',
    },
    blackhole: {
      tabLabel: '블랙홀 중력렌즈',
      title: 'Schwarzschild Gravitational Lensing · GLSL',
      meaning:
        '일반상대성이론의 슈바르츠실트 광자구 주위로 빛이 휘어지는 측지선을 실시간 GLSL 레이마칭으로 렌더링합니다. 강착원반의 빛이 사건의 지평선 위아래로 휘어져 아인슈타인 링을 이룹니다.',
    },
    poincare: {
      tabLabel: '푸앵카레 원판 {p,q}',
      title: 'Poincaré Disk · Hyperbolic {p,q} Tiling',
      meaning:
        '앙리 푸앵카레의 원판 모형은 무한히 넓은 쌍곡평면 전체를 하나의 원 안에 담습니다. 모든 p각형은 정확히 합동이며, 가장자리로 갈수록 거리가 1/(1−|z|²)로 폭증하기 때문에 작아 보일 뿐입니다. 드래그로 뫼비우스 등거리변환을 적용하고, 금빛 원의 둘레가 sinh ρ로—유클리드 원보다 지수적으로 빠르게—커지는 모습을 확인하세요.',
    },
    poincaresection: {
      tabLabel: '푸앵카레 단면',
      title: 'Poincaré Section · Hénon–Heiles Chaos',
      meaning:
        '3체 문제에서 탄생한 푸앵카레의 아이디어: 흐름을 단면 Σ로 자르고 궤도가 그 면을 관통하는 점만 기록합니다. 규칙적인 운동은 닫힌 KAM 곡선과 섬 사슬을, 카오스는 흩뿌려진 점의 바다를 남깁니다. 에너지 E를 탈출 에너지 1/6에 가깝게 올리면 불변 토러스가 녹아내립니다.',
    },
    custom: {
      tabLabel: '커스텀 수식 랩',
      title: 'Custom 3D Parametric Sandbox',
      meaning:
        'x(t), y(t), z(t) 수식을 직접 입력하면 안전한 수식 파서가 즉시 3D 발광 네온 조형물로 변환합니다. sin, cos, exp, pow, a, b, pi를 조합해 나만의 수학 우주를 만들어 보세요.',
    },
    mandelbulb: {
      tabLabel: '3D 만델벌브',
      title: '3D Mandelbulb Fractal · SDF Raymarch',
      meaning:
        '2D 만델브로트 집합을 3차원 구면좌표계로 승화시킨 무한 디테일의 우주 대성당 조각입니다. 드래그로 궤도를 회전하거나 차수 n을 변형하며 하나의 수식에서 탄생하는 외계 건축미를 감상하세요.',
    },
    tesseract: {
      tabLabel: '4D 초입방체',
      title: '4D Regular Polytopes · SO(4) Projection',
      meaning:
        '4차원 정팔포체(테서랙트)와 자기쌍대 24포체가 직교하는 4D 평면(XW, YZ)에서 클리포드 이중 회전을 수행합니다. 4번째 차원 w를 통과하며 안쪽과 바깥쪽 정육면체가 끝없이 뒤집히는 대칭미를 체험하세요.',
    },
    domain: {
      tabLabel: '복소 도메인 컬러링',
      title: 'Complex Analysis · Conformal Domain Coloring',
      meaning:
        '복소평면의 모든 점 z를 함수값 f(z)의 편각(색상)과 로그 크기(등고선)로 채색합니다. 영점과 극점 주변에서 무지개 꽃잎과 등각 소용돌이가 피어나며, 화면을 드래그해 극점을 직접 움직일 수 있습니다.',
    },
    limitset: {
      tabLabel: '극한집합',
      title: '극한집합 · 인드라의 진주',
      meaning:
        '두 개의 뫼비우스 변환을 끝없이 합성합니다. 모든 진주는 서로를 뫼비우스 변환한 정확한 상이고, 그 사이의 금빛 가루가 무한히 많은 진주가 모여드는 자리, 곧 극한집합입니다. 일시정지하면 빛이 한 겹씩 쌓이며 사진처럼 현상됩니다.',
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
    dragPaintHint: 'Drag on canvas to paint chemicals',
    dragDrawHint: 'Draw any closed curve on canvas!',
    dragHyperbolicHint: 'Drag to swim across hyperbolic space',
    dragMobiusHint: 'Drag = Möbius translation',
    dragPoleHint: 'Drag on canvas to move complex pole',
    play: 'Play',
    pause: 'Pause',
    playPauseTitle: 'Play / Pause (Space)',
    resetCameraTitle: 'Reset Camera (R)',
    soundOn: 'Sound ON',
    soundOff: 'Sound OFF',
    micOn: 'Mic VJ ON',
    micOff: 'Mic VJ',
    scaleAria: 'Musical scale',
    timbreLabels: { piano: 'Piano Bell', harp: 'Crystal Harp', pad: 'Space Pad' },
    masterVolume: 'Master Volume',
    simSpeed: 'Simulation Speed',
    snapshotTitle: 'Save HD PNG Snapshot (HUD-free)',
    posterBtn: 'Poster',
    posterTitle: 'Export Framed Museum Gallery Art Poster (PNG)',
    recordStart: 'REC',
    recordStop: 'STOP',
    shareTitle: 'Copy shareable URL with current parameters',
    shareCopied: 'Copied!',
    tourStart: 'Auto Tour',
    tourStop: 'Stop Tour',
    cinemaHide: 'Cinema (H)',
    cinemaExit: 'Exit Cinema (H)',
    compareLabel: 'A | B',
    compareTitle: 'Toggle Split-Screen A | B Comparison (Key: X)',
    aweMomentBtn: 'Play Awe Moment',
    aweStopBtn: 'Stop Story',
    bulletTimeLabel: 'Slow-Mo (Shift)',
    longExposureLabel: 'Long-Exposure Silk Trails',
    cameraAngles: { orbit: 'Orbit', top: 'Top Mandala', macro: 'Macro' },
    themeLabel: 'Palette',
    themeNames: { cyber: 'Cyber', solar: 'Solar', aurora: 'Aurora', arctic: 'Arctic' },
    bloomLabel: 'HDR Bloom Glow',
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
    lorenzSlow: 'Slow (Low)',
    lorenzFast: 'Fast (Peak)',
    fourierTerms: 'Epicycle Harmonics (N)',
    fourierCirclesUnit: (n) => `${n} circles`,
    fourierDepth3D: '3D Time Helix Depth',
    fourierClear: 'Clear & Redraw Curve',
    fourierDrawBtn: 'Draw Your Own Curve',
    fourierDrawActive: 'Drawing Mode ON (Drag Canvas)',
    fourierDrawBanner: 'Draw any shape on the canvas — release to decompose into glowing Fourier epicycles!',
    fourierPresets: {
      heart: 'Heart ♥',
      star: 'Star ★',
      infinity: 'Infinity ∞',
      square: 'Square □',
      drawn: 'My Drawing ✎',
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
    fractalMapHint: 'Drag across Mandelbrot boundary to morph Julia set',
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
    kleinMorph: 'Topology Morph (Torus → Klein)',
    kleinRadius: 'Tube Radius (r)',
    kleinTorusBtn: 'Torus (0%)',
    kleinBottleBtn: 'Klein Bottle (100%)',
    lissFreqA: 'X Frequency (a)',
    lissFreqB: 'Y Frequency (b)',
    lissFreqC: 'Z Frequency (c)',
    lissPhaseSpeed: 'Phase Drift Speed (δ)',
    lissPresetLabels: ['3:4:5 Knot', '2:3:5 Braid', '3:5:7 Crown', '5:6:7 Chord'],
    superM: 'Symmetry Petals (m)',
    superN1: 'Curvature Exp (n₁)',
    superN23: 'Pinch Exp (n₂, n₃)',
    superAutoMorph: 'Auto-morph organic forms',
    superPresetLabels: ['Starfish', 'Cosmic Lotus', 'Crystal', 'Sea Urchin'],
    pendAngle: 'Drop Angle (θ₁)',
    pendGravity: 'Gravity (g)',
    pendMassRatio: 'Mass Ratio (m₂/m₁)',
    pendSwarm: 'Swarm Count',
    pendDropAgain: 'Drop Swarm Again',
    orbN: 'Principal Quantum n',
    orbL: 'Azimuthal Quantum ℓ',
    orbM: 'Magnetic Quantum m',
    orbResample: 'Resample 32K Cloud',
    turingFeed: 'Feed Rate (F)',
    turingKill: 'Kill Rate (k)',
    turingBrush: 'Brush Radius',
    turingReseed: 'Seed Fresh Colonies',
    turingPresetLabels: ['Coral', 'Mitosis', 'Maze', 'Spots'],
    tbMass3: 'Star 3 Mass (m₃)',
    tbResetOrbit: 'Reset Orbit',
    tbPresets: {
      figure8: 'Figure-8 ∞',
      butterfly: 'Butterfly',
      lagrange: 'Lagrange Δ',
      chaos: '3D Slingshot',
    },
    bhMass: 'Black Hole Mass (r_s)',
    bhDiskGlow: 'Accretion Disk Glow',
    bhTilt: 'Disk Tilt Angle',
    pcP: 'Polygon Sides (p)',
    pcQ: 'Tiles per Vertex (q)',
    pcModelDisk: 'Poincaré Disk 𝔻',
    pcModelHalf: 'Upper Half-Plane ℍ',
    pcFlow: 'Möbius flow',
    pcRule: 'Hyperbolic only when 1/p + 1/q < 1/2',
    pcRecentre: 'Recentre',
    hhEnergy: 'Energy (E)',
    hhOrbits: 'Orbits',
    hhTrails: 'Phase-space trails',
    hhClear: 'Clear Σ',
    hhReseed: 'Reseed Orbits',
    hhPresets: { regular: 'E = 1/12 Regular', mixed: 'E = 1/8 Mixed', chaos: 'E → 1/6 Chaos' },
    legendVar: 'variable',
    legendParam: 'parameter',
    legendInvariant: 'invariant',
    customParamA: 'Parameter a',
    customParamB: 'Parameter b',
    customHint: 'Vars: t, a, b, pi · Fns: sin, cos, exp, pow, abs',
    customPresetLabels: ['Trefoil Knot', 'Torus Knot', 'Rose Helix', '3D Butterfly'],
    bulbPower: 'Fractal Power (n)',
    bulbZoom: 'Camera Zoom',
    bulbAutoMorph: 'Smoothly morph power n',
    bulbPresetLabels: ['n=8 Cathedral', 'n=5 Coral', 'n=11 Lotus', 'n=3 Spire'],
    limitTraceRe: 'Trace Re(t)',
    limitTraceIm: 'Twist Im(t)',
    limitZoom: 'Lens Zoom',
    limitAutoMorph: 'Breathe through trace space',
    limitDevelopHint: 'Pause to develop: 96 exposures of light',
    limitPresets: { golden: 'φ · Golden', crown: '√3 · Crown', apollonian: '2 · At the limit', spiral: 'Spiral' },
    poincareP: 'Polygon Sides (p)',
    poincareQ: 'Vertex Degree (q)',
    poincareAutoDrift: 'Gentle hyperbolic drift',
    poincareCenterBtn: 'Recenter Origin',
    polytopeSpeedXW: '4D XW Rotation Speed',
    polytopeSpeedYZ: '4D YZ Clifford Speed',
    polytopeTypes: {
      tesseract: 'Tesseract (8-Cell)',
      '16cell': '16-Cell Orthoplex',
      '24cell': '24-Cell Jewel',
    },
    domainPoleRe: 'Mobile Pole Re(p)',
    domainPoleIm: 'Mobile Pole Im(p)',
    domainPresets: {
      zerosPoles: 'Zeros & Poles',
      essential: 'Essential e^(1/z)',
      sineLattice: 'Complex Sine',
      vortex: '5-Fold Vortex',
    },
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
    dragPaintHint: '화면을 드래그해 화학 씨앗 그리기',
    dragDrawHint: '화면에 원하는 도형을 자유롭게 그리세요!',
    dragHyperbolicHint: '드래그해 쌍곡 평면을 자유롭게 유영',
    dragMobiusHint: '드래그 = 뫼비우스 이동',
    dragPoleHint: '화면을 드래그해 복소 극점 이동',
    play: '재생',
    pause: '일시정지',
    playPauseTitle: '일시정지 / 재생 (Space)',
    resetCameraTitle: '카메라 초기화 (R)',
    soundOn: 'Sound ON',
    soundOff: 'Sound OFF',
    micOn: '마이크 VJ ON',
    micOff: '마이크 VJ',
    scaleAria: '음계 선택',
    timbreLabels: { piano: '피아노 벨', harp: '크리스탈 하프', pad: '우주 패드' },
    masterVolume: '마스터 볼륨',
    simSpeed: '시뮬레이션 속도',
    snapshotTitle: '고화질 PNG 배경화면 저장 (UI 제외)',
    posterBtn: '포스터',
    posterTitle: '수식·제목이 담긴 미술관 아트 포스터 저장 (PNG)',
    recordStart: '녹화',
    recordStop: '중지',
    shareTitle: '현재 수식·계수 상태 공유 링크 복사',
    shareCopied: '복사됨!',
    tourStart: '자동 투어',
    tourStop: '투어 중지',
    cinemaHide: '전시모드 (H)',
    cinemaExit: '전시모드 종료 (H)',
    compareLabel: 'A | B',
    compareTitle: '좌우 분할 A | B 비교 커튼 전환 (단축키: X)',
    aweMomentBtn: '경이의 순간 재생',
    aweStopBtn: '스토리 중지',
    bulletTimeLabel: '슬로우 모션 (Shift)',
    longExposureLabel: '장노출 빛의 잔상',
    cameraAngles: { orbit: '궤도', top: '탑 만다라', macro: '매크로' },
    themeLabel: '컬러 테마',
    themeNames: { cyber: '사이버', solar: '솔라골드', aurora: '오로라', arctic: '아틱' },
    bloomLabel: 'HDR 블룸 글로우',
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
    lorenzSlow: '저속',
    lorenzFast: '고속 피크',
    fourierTerms: '주전원 차수 (N)',
    fourierCirclesUnit: (n) => `${n}개 원`,
    fourierDepth3D: '3D 시간 나선 깊이',
    fourierClear: '궤적 지우고 다시 그리기',
    fourierDrawBtn: '직접 그림 그리기 ✎',
    fourierDrawActive: '그리기 모드 ON (캔버스 드래그)',
    fourierDrawBanner: '화면에 원하는 모양을 한 번에 그려 보세요 — 손을 떼면 빛나는 푸리에 주전원으로 변환됩니다!',
    fourierPresets: {
      heart: '하트 ♥',
      star: '별 ★',
      infinity: '무한대 ∞',
      square: '사각파 □',
      drawn: '내 그림 ✎',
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
    fractalMapHint: '만델브로 경계를 드래그해 줄리아 집합 실시간 변형',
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
    kleinMorph: '위상 변형 (토러스 → 클라인 병)',
    kleinRadius: '튜브 반경 (r)',
    kleinTorusBtn: '토러스 (0%)',
    kleinBottleBtn: '클라인 병 (100%)',
    lissFreqA: 'X 주파수 (a)',
    lissFreqB: 'Y 주파수 (b)',
    lissFreqC: 'Z 주파수 (c)',
    lissPhaseSpeed: '위상차 회전 속도 (δ)',
    lissPresetLabels: ['3:4:5 매듭', '2:3:5 브레이드', '3:5:7 왕관', '5:6:7 화음'],
    superM: '대칭 차수 (m)',
    superN1: '곡률 지수 (n₁)',
    superN23: '형상 지수 (n₂, n₃)',
    superAutoMorph: '유기적 형태 자동 순환',
    superPresetLabels: ['불가사리', '우주 연꽃', '크리스탈', '성게 왕관'],
    pendAngle: '초기 낙하각 (θ₁)',
    pendGravity: '중력 가속도 (g)',
    pendMassRatio: '질량비 (m₂/m₁)',
    pendSwarm: '진자 군집 수',
    pendDropAgain: '군집 다시 낙하시키기',
    orbN: '주양자수 (n)',
    orbL: '방위양자수 (ℓ)',
    orbM: '자기양자수 (m)',
    orbResample: '32K 구름 재샘플링',
    turingFeed: '공급률 (F)',
    turingKill: '소멸률 (k)',
    turingBrush: '브러시 크기',
    turingReseed: '새 군집 초기화',
    turingPresetLabels: ['산호초', '세포분열', '미로', '표범무늬'],
    tbMass3: '3번 별 질량 (m₃)',
    tbResetOrbit: '궤도 초기화',
    tbPresets: {
      figure8: '8자 궤도 ∞',
      butterfly: '나비 궤도',
      lagrange: '라그랑주 Δ',
      chaos: '3D 스윙바이',
    },
    bhMass: '블랙홀 질량 (r_s)',
    bhDiskGlow: '강착원반 광도',
    bhTilt: '원반 기울기',
    pcP: '다각형 변의 수 (p)',
    pcQ: '꼭짓점당 타일 수 (q)',
    pcModelDisk: '푸앵카레 원판 𝔻',
    pcModelHalf: '상반평면 ℍ',
    pcFlow: '뫼비우스 흐름',
    pcRule: '1/p + 1/q < 1/2 일 때만 쌍곡 타일링',
    pcRecentre: '중심 복귀',
    hhEnergy: '에너지 (E)',
    hhOrbits: '궤도 수',
    hhTrails: '위상공간 궤적 표시',
    hhClear: 'Σ 지우기',
    hhReseed: '궤도 재배치',
    hhPresets: { regular: 'E = 1/12 규칙', mixed: 'E = 1/8 혼합', chaos: 'E → 1/6 카오스' },
    legendVar: '변수',
    legendParam: '매개변수',
    legendInvariant: '불변량',
    customParamA: '매개변수 a',
    customParamB: '매개변수 b',
    customHint: '변수: t, a, b, pi · 함수: sin, cos, exp, pow, abs',
    customPresetLabels: ['트레포일 매듭', '토러스 매듭', '장미 나선', '3D 나비곡선'],
    bulbPower: '프랙탈 차수 (n)',
    bulbZoom: '카메라 줌',
    bulbAutoMorph: '차수 n 부드럽게 변형',
    bulbPresetLabels: ['n=8 대성당', 'n=5 산호', 'n=11 연꽃', 'n=3 첨탑'],
    limitTraceRe: '대각합 Re(t)',
    limitTraceIm: '비틀림 Im(t)',
    limitZoom: '렌즈 줌',
    limitAutoMorph: '매개변수 공간 자동 순환',
    limitDevelopHint: '일시정지하면 빛 96겹으로 현상',
    limitPresets: { golden: 'φ · 황금비', crown: '√3 · 왕관', apollonian: '2 · 극한', spiral: '나선' },
    poincareP: '다각형 변 수 (p)',
    poincareQ: '꼭짓점 차수 (q)',
    poincareAutoDrift: '부드러운 쌍곡 유영',
    poincareCenterBtn: '원점으로 복귀',
    polytopeSpeedXW: '4D XW 회전 속도',
    polytopeSpeedYZ: '4D YZ 클리포드 속도',
    polytopeTypes: {
      tesseract: '테서랙트 (8포체)',
      '16cell': '정십육포체',
      '24cell': '정이십사포체',
    },
    domainPoleRe: '극점 실수부 Re(p)',
    domainPoleIm: '극점 허수부 Im(p)',
    domainPresets: {
      zerosPoles: '영점과 극점',
      essential: '본질적 특이점 e^(1/z)',
      sineLattice: '복소 사인 격자',
      vortex: '5중 등각 소용돌이',
    },
    formulaCardAria: '현재 수식 및 기하학적 의미',
    collapse: '접기',
    expand: '펼치기',
    langToggleTitle: '언어 전환 (EN / 한국어) — 단축키: L',
  },
};

