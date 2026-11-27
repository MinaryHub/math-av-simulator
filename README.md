# Mathematical Cosmos — 3D Audio-Visual Simulator

실시간 GPU WebGL(Three.js ShaderMaterial & BufferGeometry)과 Web Audio API 제너레이티브 사운드 엔진으로 구현한 인터랙티브 수학 시각화 웹 애플리케이션입니다.

## 주요 기능

- **리만 제타 함수 임계선** ($\zeta(\tfrac{1}{2} + it)$): 오일러-매클로린 합 공식으로 비자명 영점을 정밀 계산하고, 원점 $(0, 0)$ 통과 시 3중 파동(Ripple) 효과 및 배음 화음을 트리거합니다.
- **오일러 항등식 테일러 급수** ($e^{ix} = \sum_{k=0}^{n} (ix)^k/k!$): 차수 $n$ 증가에 따라 벡터가 $90^\circ$씩 회전하며 $(-1, 0)$으로 수렴하는 기하학적 과정을 애니메이션으로 표현합니다.
- **로렌츠 끌개 (Lorenz Attractor)**: 50,000개의 GPU 발광 파티클 흐름과 속도 벡터 기반 색온도 변화, $\sigma, \rho, \beta$ 실시간 제어.
- **Web Audio API 제너레이티브 사운드**: Lydian / Pentatonic 스케일 기반 피아노 배음·앰비언트 패드, 궤적의 속도·곡률에 실시간 연동되는 로우패스 필터(LPF) & 3.4초 프로시저럴 리버브.

## 로컬 실행

```bash
npm install
npm run dev
```

## Vercel 배포 방법

### 방법 1: GitHub 연동 (추천)
1. 이 저장소를 GitHub에 푸시합니다.
2. [Vercel Dashboard](https://vercel.com/new)에서 해당 저장소를 Import합니다.
3. Framework Preset은 자동으로 **Vite**로 인식됩니다. **Deploy**를 클릭하면 즉시 배포됩니다.

### 방법 2: Vercel CLI
```bash
npm i -g vercel
vercel --prod
```
