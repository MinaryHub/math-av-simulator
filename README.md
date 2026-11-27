# Mathematical Cosmos — 3D Audio-Visual Simulator

실시간 GPU WebGL(Three.js `ShaderMaterial` & `BufferGeometry`)과 Web Audio API 제너레이티브 사운드 엔진으로 **8가지 아름다운 수학 공식**을 인터랙티브하게 시각화하는 웹 애플리케이션입니다.

<p align="center">
  <img src="./screenshots/demo-showcase.gif" alt="Mathematical Cosmos Demo Showcase" width="100%" />
</p>

---

## 움직이는 시뮬레이션 미리보기 (Animated GIFs)

| 로렌츠 끌개 (50,000 GPU Particles) | 푸리에 주전원 (Harmonic Epicycles) | 클라드니 음향 공명 (36,000 Particles) |
| :---: | :---: | :---: |
| ![Lorenz Attractor 50K](./screenshots/lorenz-50k.gif) | ![Fourier Epicycles](./screenshots/fourier-epicycles.gif) | ![Chladni Resonance](./screenshots/chladni-resonance.gif) |

---

## 구현된 8가지 수학 세계 (단축키 `1`–`8`)

| 1. 리만 제타 함수 임계선 $\zeta(\tfrac{1}{2}+it)$ | 2. 오일러 항등식 테일러 급수 $e^{ix}$ |
| :---: | :---: |
| ![Riemann Zeta](./screenshots/01-riemann-zeta.png) | ![Euler Taylor Series](./screenshots/02-euler-taylor.png) |
| 비자명 영점 $(0, 0)$ 통과 시 3중 파동(Ripple)과 배음 화음 트리거 | 차수 $n$ 증가에 따라 $90^\circ$ 회전하며 $(-1, 0)$으로 수렴 |

| 3. 로렌츠 끌개 (50K GPU) | 4. 푸리에 주전원 (DFT Epicycles) |
| :---: | :---: |
| ![Lorenz Attractor](./screenshots/03-lorenz-attractor.png) | ![Fourier Epicycles](./screenshots/04-fourier-epicycles.png) |
| 50,000개 파티클의 속도 색온도 변화 & $\sigma, \rho, \beta$ 실시간 제어 | 회전하는 원들의 합으로 하트·별·무한대·사각파를 합성 |

| 5. 황금각 필로택시스 ($137.508^\circ$) | 6. 줄리아 · 만델브로트 GPU 프랙탈 |
| :---: | :---: |
| ![Golden Angle Phyllotaxis](./screenshots/05-golden-phyllotaxis.png) | ![Julia GPU Fractal](./screenshots/06-julia-fractal.png) |
| 12,000개 씨앗의 피보나치 나선 & 발산각 상전이 관찰 | 풀스크린 GLSL 프래그먼트 셰이더 실시간 팬/줌/변형 |

| 7. 4D 호프 파이버레이션 ($S^3 \to S^2$) | 8. 클라드니 음향 공명 (36K) |
| :---: | :---: |
| ![Hopf Fibration](./screenshots/07-hopf-fibration.png) | ![Chladni Resonance](./screenshots/08-chladni-resonance.png) |
| 4차원 초구 입체사영 중첩 토러스 & 빌라소 원 4D 회전 | 36,000개 입자가 정상파 마디선(Nodal Line)에 결정화 |

---

## Web Audio API 제너레이티브 사운드
- **Lydian / Pentatonic** 스케일 기반 피아노 배음·앰비언트 신스 패드
- 궤적의 속도·곡률에 실시간 연동되는 **로우패스 필터(LPF)** & 3.4초 프로시저럴 리버브

## 로컬 실행 & Vercel 배포

```bash
npm install
npm run dev
```

GitHub 저장소에 푸시하면 연동된 Vercel 프로젝트가 [vercel.json](./vercel.json) 설정으로 자동 빌드 및 배포됩니다.
