# Mathematical Cosmos — 3D Audio-Visual Simulator

An interactive 3D WebGL (Three.js `ShaderMaterial`, `BufferGeometry`, `AfterimagePass`, `UnrealBloomPass` & GPU FBO Ping-Pong) and Web Audio API generative sound studio visualizing **21 timeless mathematical & physics masterpieces** at 60fps+ — featuring **Draw-to-Fourier**, **Mandelbrot ↔ Julia Linked Minimap**, **Guided Awe Moments**, **Split-Screen A | B Comparison Curtain**, **Long-Exposure Silk Trails**, **Museum Gallery Poster Export**, **Shift Bullet-Time**, **4 Color Themes**, **Mic VJ FFT Audio**, and instant **English / 한국어** switching (`EN / 한`, shortcut `L`).

<p align="center">
  <img src="./screenshots/demo-showcase.gif" alt="Mathematical Cosmos Demo Showcase" width="100%" />
</p>

---

## Animated Previews (GIFs)

| Schwarzschild Black Hole Lensing | Lorenz Attractor (50K GPU) | Fourier Epicycles | Chladni Resonance (36K) | Double Pendulum Swarm (48×) |
| :---: | :---: | :---: | :---: | :---: |
| ![Black Hole Lensing](./screenshots/blackhole-lensing.gif) | ![Lorenz 50K](./screenshots/lorenz-50k.gif) | ![Fourier Epicycles](./screenshots/fourier-epicycles.gif) | ![Chladni Resonance](./screenshots/chladni-resonance.gif) | ![Double Pendulum Chaos](./screenshots/pendulum-chaos.gif) |

---

## 21 Interactive Mathematical & Physics Worlds

| 1. Riemann Zeta $\zeta(\tfrac{1}{2}+it)$ (`1`) | 2. Euler Identity Taylor Series $e^{ix}$ (`2`) |
| :---: | :---: |
| ![Riemann Zeta](./screenshots/01-riemann-zeta.png) | ![Euler Taylor](./screenshots/02-euler-taylor.png) |
| Non-trivial zero crossings trigger triple neon ripples & chords | $90^\circ$ rotating vectors spiraling onto $(-1, 0)$ |

| 3. Lorenz Attractor · 50K GPU (`3`) | 4. Fourier Epicycles · Draw-to-Fourier (`4`) |
| :---: | :---: |
| ![Lorenz Attractor](./screenshots/03-lorenz-attractor.png) | ![Fourier Epicycles](./screenshots/04-fourier-epicycles.png) |
| 50,000 velocity-colored particles with live $\sigma, \rho, \beta$ | Draw ANY freehand curve on canvas and watch rotating circles redraw it live via DFT |

| 5. Golden Angle Phyllotaxis · $137.508^\circ$ (`5`) | 6. Julia & Mandelbrot Linked Explorer (`6`) |
| :---: | :---: |
| ![Golden Phyllotaxis](./screenshots/05-golden-phyllotaxis.png) | ![Julia Fractal](./screenshots/06-julia-fractal.png) |
| 12,000 Fibonacci dome seeds & divergence phase transitions | Real-time GLSL shader with interactive Mandelbrot ↔ Julia linked minimap |

| 7. 4D Hopf Fibration · $S^3 \to S^2$ (`7`) | 8. Chladni Acoustic Standing Waves · 36K (`8`) |
| :---: | :---: |
| ![Hopf Fibration](./screenshots/07-hopf-fibration.png) | ![Chladni Resonance](./screenshots/08-chladni-resonance.png) |
| Stereographic 4D Villarceau tori & Clifford rotation | 36,000 luminous particles crystallizing onto nodal mandalas |

| 9. Figure-8 Klein Bottle · 20K (`9`) | 10. 3D Lissajous Harmonic Knots (`0`) |
| :---: | :---: |
| ![Klein Bottle](./screenshots/09-klein-bottle.png) | ![3D Lissajous Knots](./screenshots/10-lissajous-knots.png) |
| Non-orientable surface morphing smoothly from Torus to Klein Bottle | Coupled $(a:b:c)$ sine oscillators weaving 3D neon knots |

| 11. Gielis 3D Superformula · 20K (`-`) | 12. Double Pendulum Chaos Swarm · 48× (`=`) |
| :---: | :---: |
| ![3D Superformula](./screenshots/11-superformula-3d.png) | ![Double Pendulum](./screenshots/12-double-pendulum.png) |
| Unified natural-forms equation morphing starfish, lotus & crystals | 48 RK4 pendulums diverging via the Butterfly Effect |

| 13. Quantum Hydrogen Atom Orbitals · 32K (`Q`) | 14. Gray-Scott Turing Patterns · GPU FBO (`W`) |
| :---: | :---: |
| ![Quantum Hydrogen Orbitals](./screenshots/13-quantum-orbital.png) | ![Turing Reaction-Diffusion](./screenshots/14-turing-patterns.png) |
| 32,000 MCMC samples of $\vert\psi_{n,\ell,m}\vert^2$ electron probability clouds | 512×512 ping-pong GPU reaction-diffusion with interactive mouse paint brush |

| 15. Three-Body Gravitational Chaos (`E`) | 16. Schwarzschild Black Hole Lensing (`B`) |
| :---: | :---: |
| ![Three-Body Chaos](./screenshots/15-three-body.png) | ![Black Hole Lensing](./screenshots/16-blackhole-lensing.png) |
| Symplectic Velocity-Verlet integrator (Figure-8, Butterfly, Lagrange, Slingshot) | Real-time GLSL geodesic raymarching with Doppler accretion disk & Einstein ring |

| 17. Custom 3D Parametric Formula Lab (`C`) | 18. 3D Mandelbulb SDF Raymarching (`V`) |
| :---: | :---: |
| ![Custom 3D Formula Sandbox](./screenshots/17-custom-sandbox.png) | ![3D Mandelbulb Fractal](./screenshots/18-mandelbulb-3d.png) |
| Zero-`eval` recursive-descent parser for live custom `x(t)`, `y(t)`, `z(t)` neon curves | Infinite 3D spherical fractal cathedral rendered via real-time GLSL distance estimator |

| 19. Hyperbolic Poincaré Disk · Escher `{p, q}` (`P`) | 20. 4D Regular Polytopes · SO(4) Projection (`T`) |
| :---: | :---: |
| ![Hyperbolic Poincaré Disk](./screenshots/19-poincare-disk.png) | ![4D Tesseract](./screenshots/20-tesseract-4d.png) |
| Exact Coxeter hyperbolic reflection tiling — drag to swim across curved infinity | Tesseract (8-Cell), 16-Cell & self-dual 24-Cell rotating in orthogonal 4D planes |

| 21. Complex Domain Coloring & Conformal Map (`D`) | Live Split-Screen `A \| B` Comparison (`X`) |
| :---: | :---: |
| ![Complex Domain Coloring](./screenshots/21-domain-coloring.png) | ![Split-Screen A|B Compare](./screenshots/22-split-compare-showcase.png) |
| Phase-colored complex functions $w = f(z)$ with draggable live poles & conformal contours | Drag the curtain to compare Order (`m₃=1.00`) vs Chaos (`m₃=1.03`), Golden Angle vs `137.3°`, Mandelbrot vs Julia, and more |

---

## Visual Beauty, Storytelling & Creator Suite

- **Touch the Math**:
  - **Draw-to-Fourier**: Freehand-draw any closed curve directly on the canvas and watch glowing Fourier epicycles reconstruct it via real-time DFT
  - **Linked Mandelbrot ↔ Julia Explorer**: Drag across the Mandelbrot cardioid & boundary minimap to morph the fullscreen Julia set live
  - **Interactive Formula Symbol Linking**: Hover or click mathematical symbol pills ($\sigma, \rho, \beta, m_3, r_s, \{p,q\}$) in the Formula Card to illuminate their matching parameter sliders with plain-language intuition
- **Curated Storytelling & Comparison**:
  - **Guided Awe Moments (`Play Awe Moment`)**: 1-click choreographed showcases (Zeta 1st-zero Bullet-Time, Phyllotaxis $137.25^\circ \to 137.508^\circ$ sweep, Three-Body Order → Chaos collapse, Mandelbulb $n: 2 \to 8$ crystallization)
  - **Split-Screen `A | B` Comparison (`X`)**: Native WebGL scissor curtain comparing Order vs Chaos, Golden vs Off-angle, Mandelbrot vs Julia, and Themes side by side
- **Museum Optics & Export**:
  - **Long-Exposure Silk Trails (`AfterimagePass`)** + **HDR Unreal Bloom** + **4 Color Themes** (`Cyber`, `Solar`, `Aurora`, `Arctic`)
  - **Shift Bullet-Time (`0.18×`)** & **3 Camera Angle Presets** (`Orbit`, `Top Mandala`, `Macro`)
  - **Museum Gallery Poster Export (`Poster`)**: 1600×2000 archival framed PNG print with artwork, title, live formula signature & curatorial notes — alongside **HD PNG Snapshot**, **60fps WebM Recorder**, **Shareable URL**, **Auto-Tour**, and **Cinema Mode (`H` / `Esc`)**
- **Generative Web Audio + Mic VJ**:
  - 3 polyphonic timbres (**Piano Bell**, **Crystal Harp**, **Space Pad**) constrained to **Lydian** / **Pentatonic** scales with 3.4s stereo hall reverb + real-time **Mic VJ FFT** pulse reactivity
- **Keyboard Shortcuts**: `1`–`9`, `0`, `-`, `=`, `Q`, `W`, `E`, `B`, `C`, `V`, `P`, `T`, `D` (21 worlds) · `Space` (play/pause) · `Shift` (hold for Bullet-Time) · `X` (Split `A | B`) · `R` (reset camera) · `M` (sound) · `L` (EN/한) · `H` / `Esc` (Cinema Mode)

---

## Physical Kinetic Art Hardware Spec

- **[Fibonacci Golden-Angle Stroboscopic Zoetrope Hardware Spec (`docs/HARDWARE_ZOETROPE_SPEC.md`)](./docs/HARDWARE_ZOETROPE_SPEC.md)** — Fusion 360 & Blender parametric equations, 0.4mm nozzle / 0.12mm layer tolerances, ESP32 + TMC2209 + Hall-sensor phase-locked microsecond strobe C++ firmware, BOM, and wiring diagram.

---

## Run Locally & Deploy on Vercel

```bash
npm install
npm run dev
```

Push to GitHub and import into Vercel — [vercel.json](./vercel.json) configures Vite production builds automatically.
