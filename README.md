# Mathematical Cosmos — 3D Audio-Visual Simulator

An interactive 3D WebGL (Three.js `ShaderMaterial` & `BufferGeometry`) and Web Audio API generative sound studio visualizing **12 timeless mathematical formulas** at 60fps+ — with instant **English / 한국어** switching (`EN / 한`, shortcut `L`).

<p align="center">
  <img src="./screenshots/demo-showcase.gif" alt="Mathematical Cosmos Demo Showcase" width="100%" />
</p>

---

## Animated Previews (GIFs)

| Lorenz Attractor (50K GPU) | Fourier Epicycles | Chladni Resonance (36K) | Double Pendulum Swarm (48×) |
| :---: | :---: | :---: | :---: |
| ![Lorenz 50K](./screenshots/lorenz-50k.gif) | ![Fourier Epicycles](./screenshots/fourier-epicycles.gif) | ![Chladni Resonance](./screenshots/chladni-resonance.gif) | ![Double Pendulum Chaos](./screenshots/pendulum-chaos.gif) |

---

## 12 Interactive Mathematical Worlds (Shortcuts `1`–`9`, `0`, `-`, `=`)

| 1. Riemann Zeta $\zeta(\tfrac{1}{2}+it)$ | 2. Euler Identity Taylor Series $e^{ix}$ |
| :---: | :---: |
| ![Riemann Zeta](./screenshots/01-riemann-zeta.png) | ![Euler Taylor](./screenshots/02-euler-taylor.png) |
| Non-trivial zero crossings trigger triple neon ripples & chords | $90^\circ$ rotating vectors spiraling onto $(-1, 0)$ |

| 3. Lorenz Attractor (50K GPU) | 4. Fourier Epicycles (DFT) |
| :---: | :---: |
| ![Lorenz Attractor](./screenshots/03-lorenz-attractor.png) | ![Fourier Epicycles](./screenshots/04-fourier-epicycles.png) |
| 50,000 velocity-colored particles with live $\sigma, \rho, \beta$ | Pure rotating circles synthesizing hearts, stars & square waves |

| 5. Golden Angle Phyllotaxis ($137.508^\circ$) | 6. Julia & Mandelbrot GPU Fractal |
| :---: | :---: |
| ![Golden Phyllotaxis](./screenshots/05-golden-phyllotaxis.png) | ![Julia Fractal](./screenshots/06-julia-fractal.png) |
| 12,000 Fibonacci dome seeds & divergence phase transitions | Real-time GLSL fragment shader with pan, zoom & live $c$ morph |

| 7. 4D Hopf Fibration ($S^3 \to S^2$) | 8. Chladni Acoustic Standing Waves (36K) |
| :---: | :---: |
| ![Hopf Fibration](./screenshots/07-hopf-fibration.png) | ![Chladni Resonance](./screenshots/08-chladni-resonance.png) |
| Stereographic 4D Villarceau tori & Clifford rotation | 36,000 luminous particles crystallizing onto nodal mandalas |

| 9. Figure-8 Klein Bottle (20K) | 10. 3D Lissajous Harmonic Knots |
| :---: | :---: |
| ![Klein Bottle](./screenshots/09-klein-bottle.png) | ![3D Lissajous Knots](./screenshots/10-lissajous-knots.png) |
| Non-orientable surface morphing smoothly from Torus to Klein Bottle | Coupled $(a:b:c)$ sine oscillators weaving 3D neon knots |

| 11. Gielis 3D Superformula (20K) | 12. Double Pendulum Chaos Swarm (48×) |
| :---: | :---: |
| ![3D Superformula](./screenshots/11-superformula-3d.png) | ![Double Pendulum](./screenshots/12-double-pendulum.png) |
| Unified natural-forms equation morphing starfish, lotus & crystals | 48 RK4 pendulums diverging via the Butterfly Effect |

---

## Generative Web Audio Engine & Shortcuts
- **Lydian / Pentatonic** multi-partial piano & crystal bell harmonics + 3.4s procedural stereo hall reverb
- Real-time **Low-Pass Filter (LPF)** cutoff & reverb wet modulated by trajectory velocity and curvature
- **Shortcuts**: `1`–`9`, `0`, `-`, `=` (switch formula) · `Space` (play/pause) · `R` (reset camera) · `M` (toggle sound) · `L` (toggle EN/한)

## Run Locally & Deploy on Vercel

```bash
npm install
npm run dev
```

Push to GitHub and import into Vercel — [vercel.json](./vercel.json) configures Vite production builds automatically.
