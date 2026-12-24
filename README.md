# Mathematical Cosmos — 3D Audio-Visual Simulator

An interactive 3D WebGL (Three.js `ShaderMaterial`, `BufferGeometry`, `AfterimagePass`, `UnrealBloomPass` & GPU FBO Ping-Pong) and Web Audio API generative sound studio visualizing **23 timeless mathematical & physics worlds** at 60fps+ — featuring **Semantic Equation Colouring**, **Typeset In-Scene KaTeX Labels**, **Cinema Mode Equation Plaques**, **Draw-to-Fourier**, **Mandelbrot ↔ Julia Linked Minimap**, **Guided Awe Moments**, **Split-Screen A | B Comparison Curtain**, **Long-Exposure Silk Trails**, **Museum Gallery Poster Export**, **Shift Bullet-Time**, **4 Color Themes**, **Mic VJ FFT Audio**, and instant **English / 한국어** switching (`EN / 한`, shortcut `L`).

<p align="center">
  <img src="./screenshots/demo-showcase.gif" alt="Mathematical Cosmos Demo Showcase" width="100%" />
</p>

---

## Animated Previews (GIFs)

| Schwarzschild Black Hole Lensing | Lorenz Attractor (50K GPU) | Fourier Epicycles | Chladni Resonance (36K) | Double Pendulum Swarm (48×) |
| :---: | :---: | :---: | :---: | :---: |
| ![Black Hole Lensing](./screenshots/blackhole-lensing.gif) | ![Lorenz 50K](./screenshots/lorenz-50k.gif) | ![Fourier Epicycles](./screenshots/fourier-epicycles.gif) | ![Chladni Resonance](./screenshots/chladni-resonance.gif) | ![Double Pendulum Chaos](./screenshots/pendulum-chaos.gif) |

---

## 23 Interactive Mathematical & Physics Worlds

| 23. Limit Set of a Kleinian Group · Indra's Pearls (`K`) | …with a twist: $t_a = 1.93 + 0.08i$ |
| :---: | :---: |
| ![Limit Set Crown](./screenshots/23-limit-set.png) | ![Limit Set Spiral](./screenshots/24-limit-set-spiral.png) |
| Two Möbius maps $a(z) = i\,t_a + \tfrac1z$ and $b(z) = z + 2$ composed forever: every pearl is the exact Möbius image of every other, and the gold dust between them is the limit set $\Lambda(G)$ | Leaving the real axis opens the rings, and chains of pearls curl into spirals. Pause and the picture **develops**: 96 jittered exposures averaged in linear light |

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

| 17. Poincaré Disk · Hyperbolic $\{p,q\}$ Tiling (`P`) | 18. Poincaré Section · Hénon–Heiles (`O`) |
| :---: | :---: |
| ![Poincaré Disk Hyperbolic Tiling](./screenshots/18-poincare-disk.png) | ![Poincaré Section Hénon–Heiles](./screenshots/19-poincare-section.png) |
| GPU reflection-group folding of $ds^2 = \frac{4\,\lvert dz\rvert^2}{(1-\lvert z\rvert^2)^2}$ with live Möbius isometries, disk ↔ upper half-plane, and an expanding circle whose length grows like $2\pi\sinh\rho$ | 4th-order Yoshida symplectic orbits pierce $\Sigma = \{x=0,\ p_x>0\}$, painting KAM islands that dissolve into chaos as $E \to \tfrac{1}{6}$ |

| 19. Custom 3D Parametric Formula Lab (`C`) | 20. 3D Mandelbulb SDF Raymarching (`V`) |
| :---: | :---: |
| ![Custom 3D Formula Sandbox](./screenshots/17-custom-sandbox.png) | ![3D Mandelbulb Fractal](./screenshots/18-mandelbulb-3d.png) |
| Zero-`eval` recursive-descent parser for live custom `x(t)`, `y(t)`, `z(t)` neon curves & particles | Infinite 3D spherical fractal cathedral rendered via real-time GLSL distance estimator |

| 21. 4D Regular Polytopes · SO(4) Projection (`T`) | 22. Complex Domain Coloring & Conformal Map (`D`) |
| :---: | :---: |
| ![4D Tesseract](./screenshots/20-tesseract-4d.png) | ![Complex Domain Coloring](./screenshots/21-domain-coloring.png) |
| Tesseract (8-Cell), 16-Cell & self-dual 24-Cell rotating in orthogonal 4D planes | Phase-colored complex functions $w = f(z)$ with draggable live poles & conformal contours |

| Live Split-Screen `A \| B` Comparison (`X`) |
| :---: |
| ![Split-Screen A|B Compare](./screenshots/22-split-compare-showcase.png) |
| Drag the curtain to compare Order (`m₃=1.00`) vs Chaos (`m₃=1.03`), Golden Angle vs `137.3°`, Mandelbrot vs Julia, `{7,3}` vs `{5,4}` hyperbolic tilings, and more |

---

## Visual Beauty, Mathematical Typography & Creator Suite

- **The Limit Set, up close**:
  - **Exact pearls**: every generator is conformal, so the group word that carries a point home also carries back the pearl's exact normal and curvature. Pearls stay perfectly round at any zoom, and curvature gives each one its own colour
  - **Gilded fundamental domains**: the gold inlay is the wall of the group's own fundamental domains, not a texture
  - **Darkroom rendering**: while the view moves, resolution adapts to the GPU; when it holds still, area light and sub-pixel position are resampled for up to 96 exposures, after which the raymarcher idles
  - **Melody from the group**: a random walk through the words of $\langle a, b\rangle$ picks every note
  - Trace space presets at $t_a = \varphi$ (rings of 5), $\sqrt3$ (rings of 6), $2$ (the two ends of a ring meet only in the limit) and a spiral, plus a slow automatic loop through them

- **Mathematical Typography & Storytelling**:
  - **Semantic Equation Colouring**: every KaTeX formula marks its roles — the live **variable** you watch move, the tunable **parameter**, and the **invariant / result** — in three theme-aware hues with a small legend
  - **Typeset In-Scene Labels**: a TeX-flavoured canvas typesetter renders HUD labels in KaTeX fonts with true superscripts, subscripts and math italics (e.g. $e^{i\pi} = -1$, $\zeta(\tfrac12 + 14.135i) = 0$, $p_y$)
  - **Cinema Mode Equation Plaques**: in Cinema / Auto-Tour exhibition mode each world's governing equation appears large and centred like a museum caption, then dissolves (respecting `prefers-reduced-motion`)
  - **Guided Awe Moments (`Play Awe Moment`)**: 1-click choreographed showcases (Zeta 1st-zero Bullet-Time, Phyllotaxis $137.25^\circ \to 137.508^\circ$ sweep, Three-Body Order → Chaos collapse, Mandelbulb $n: 2 \to 8$ crystallization)
- **Touch the Math**:
  - **Draw-to-Fourier**: Freehand-draw any closed curve directly on the canvas and watch glowing Fourier epicycles reconstruct it via real-time DFT
  - **Linked Mandelbrot ↔ Julia Explorer**: Drag across the Mandelbrot cardioid & boundary minimap to morph the fullscreen Julia set live
  - **Interactive Formula Symbol Linking**: Hover or click mathematical symbol pills ($\sigma, \rho, \beta, m_3, r_s, \{p,q\}$) in the Formula Card to illuminate their matching parameter sliders with plain-language intuition
  - **Split-Screen `A | B` Comparison (`X`)**: Native WebGL scissor curtain comparing Order vs Chaos, Golden vs Off-angle, Mandelbrot vs Julia, `{7,3}` vs `{5,4}`, and Themes side by side
- **Museum Optics & Export**:
  - **Film finish on every world**: 4× MSAA for lines and points, a hue-preserving highlight roll-off after the bloom, and one-step dithering that removes banding from dark gradients
  - **Long-Exposure Silk Trails (`AfterimagePass`)** + **HDR Unreal Bloom** + **4 Color Themes** (`Cyber`, `Solar`, `Aurora`, `Arctic`)
  - **Shift Bullet-Time (`0.18×`)** & **3 Camera Angle Presets** (`Orbit`, `Top Mandala`, `Macro`)
  - **Museum Gallery Poster Export (`Poster`)**: 1600×2000 archival framed PNG print with artwork, title, live formula signature & curatorial notes — alongside **HD PNG Snapshot**, **60fps WebM Recorder**, **Shareable URL**, **Auto-Tour**, and **Cinema Mode (`H` / `Esc`)**
- **Generative Web Audio (Sound ON by default) + Mic VJ**:
  - Arms automatically on first user gesture (with explicit OFF persisted in `localStorage`)
  - 3 polyphonic timbres (**Piano Bell**, **Crystal Harp**, **Space Pad**) constrained to **Lydian** / **Pentatonic** scales with 3.4s stereo hall reverb + live LPF cutoff & real-time **Mic VJ FFT** pulse reactivity
- **Keyboard Shortcuts**: `1`–`9`, `0`, `-`, `=`, `Q`, `W`, `E`, `B`, `P`, `O`, `C`, `V`, `T`, `D`, `K` (23 worlds) · `Space` (play/pause) · `Shift` (hold for Bullet-Time) · `X` (Split `A | B`) · `R` (reset camera) · `M` (sound) · `L` (EN/한) · `H` / `Esc` (Cinema Mode)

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
