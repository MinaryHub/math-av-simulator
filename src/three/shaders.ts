import type { ColorTheme } from '../types';

export const THEME_INDEX: Record<ColorTheme, number> = {
  cyber: 0,
  solar: 1,
  aurora: 2,
  arctic: 3,
};

export const THEME_BG_HEX: Record<ColorTheme, number> = {
  cyber: 0x0b0f19,
  solar: 0x0c0907,
  aurora: 0x061012,
  arctic: 0x090d16,
};

export const THEME_META: Record<
  ColorTheme,
  { bg: string; primary: string; secondary: string; swatch: string; katex: [string, string, string] }
> = {
  cyber: { bg: '#0B0F19', primary: '#00F2FE', secondary: '#FF2A85', swatch: 'linear-gradient(135deg,#00F2FE,#FF2A85)', katex: ['#5EF6FF', '#FF6FAE', '#FDE68A'] },
  solar: { bg: '#0C0907', primary: '#FBBF24', secondary: '#F97316', swatch: 'linear-gradient(135deg,#FDE047,#EA580C)', katex: ['#FDE047', '#FB923C', '#7DD3FC'] },
  aurora: { bg: '#061012', primary: '#10B981', secondary: '#38BDF8', swatch: 'linear-gradient(135deg,#34D399,#38BDF8)', katex: ['#5EEAD4', '#7DD3FC', '#FDE68A'] },
  arctic: { bg: '#090D16', primary: '#E2E8F0', secondary: '#60A5FA', swatch: 'linear-gradient(135deg,#F8FAFC,#60A5FA)', katex: ['#93C5FD', '#C4B5FD', '#FDE68A'] },
};

// JS mirror of the GLSL themeRamp stops (for line colours & HUD accents)
const THEME_STOPS: Record<ColorTheme, { stops: number[][]; at: number[] }> = {
  cyber: {
    stops: [[0.23, 0.16, 0.8], [0.0, 0.72, 0.92], [0.0, 0.95, 1.0], [1.0, 0.16, 0.52], [1.0, 0.88, 0.96]],
    at: [0, 0.3, 0.6, 0.86, 1],
  },
  solar: {
    stops: [[0.32, 0.08, 0.04], [0.88, 0.34, 0.06], [0.99, 0.75, 0.14], [1.0, 0.92, 0.55], [1.0, 0.98, 0.92]],
    at: [0, 0.3, 0.62, 0.86, 1],
  },
  aurora: {
    stops: [[0.03, 0.24, 0.32], [0.06, 0.68, 0.48], [0.2, 0.92, 0.68], [0.22, 0.76, 0.98], [0.88, 0.99, 1.0]],
    at: [0, 0.3, 0.6, 0.86, 1],
  },
  arctic: {
    stops: [[0.18, 0.26, 0.44], [0.38, 0.65, 0.98], [0.76, 0.86, 0.96], [0.92, 0.96, 1.0], [1.0, 1.0, 1.0]],
    at: [0, 0.3, 0.62, 0.86, 1],
  },
};

export function themeRampRGB(t: number, theme: ColorTheme): [number, number, number] {
  const { stops, at } = THEME_STOPS[theme] ?? THEME_STOPS.cyber;
  const x = Math.max(0, Math.min(1, t));
  for (let i = 1; i < at.length; i++) {
    if (x <= at[i]) {
      const f = (x - at[i - 1]) / (at[i] - at[i - 1]);
      const a = stops[i - 1];
      const b = stops[i];
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
    }
  }
  const last = stops[stops.length - 1];
  return [last[0], last[1], last[2]];
}

// Shared 4-Theme GLSL Color Ramp helper
const GLSL_THEME_PALETTE = /* glsl */ `
  vec3 themeRamp(float t, int theme) {
    t = clamp(t, 0.0, 1.0);
    if (theme == 1) {
      // Solar Gold: Deep Ember -> Amber -> Radiant Gold -> White Solar Core
      vec3 c0 = vec3(0.32, 0.08, 0.04);
      vec3 c1 = vec3(0.88, 0.34, 0.06);
      vec3 c2 = vec3(0.99, 0.75, 0.14);
      vec3 c3 = vec3(1.00, 0.92, 0.55);
      vec3 c4 = vec3(1.00, 0.98, 0.92);
      if (t < 0.30) return mix(c0, c1, t / 0.30);
      if (t < 0.62) return mix(c1, c2, (t - 0.30) / 0.32);
      if (t < 0.86) return mix(c2, c3, (t - 0.62) / 0.24);
      return mix(c3, c4, (t - 0.86) / 0.14);
    }
    if (theme == 2) {
      // Aurora Emerald: Deep Teal -> Emerald -> Electric Mint -> Sky Cyan -> Ice
      vec3 c0 = vec3(0.03, 0.24, 0.32);
      vec3 c1 = vec3(0.06, 0.68, 0.48);
      vec3 c2 = vec3(0.20, 0.92, 0.68);
      vec3 c3 = vec3(0.22, 0.76, 0.98);
      vec3 c4 = vec3(0.88, 0.99, 1.00);
      if (t < 0.30) return mix(c0, c1, t / 0.30);
      if (t < 0.60) return mix(c1, c2, (t - 0.30) / 0.30);
      if (t < 0.86) return mix(c2, c3, (t - 0.60) / 0.26);
      return mix(c3, c4, (t - 0.86) / 0.14);
    }
    if (theme == 3) {
      // Arctic Minimal: Slate Steel -> Glacier Blue -> Frost Silver -> Pure White
      vec3 c0 = vec3(0.18, 0.26, 0.44);
      vec3 c1 = vec3(0.38, 0.65, 0.98);
      vec3 c2 = vec3(0.76, 0.86, 0.96);
      vec3 c3 = vec3(0.92, 0.96, 1.00);
      vec3 c4 = vec3(1.00, 1.00, 1.00);
      if (t < 0.30) return mix(c0, c1, t / 0.30);
      if (t < 0.62) return mix(c1, c2, (t - 0.30) / 0.32);
      if (t < 0.86) return mix(c2, c3, (t - 0.62) / 0.24);
      return mix(c3, c4, (t - 0.86) / 0.14);
    }
    // Cyber Obsidian (default)
    vec3 c0 = vec3(0.23, 0.16, 0.80);
    vec3 c1 = vec3(0.00, 0.72, 0.92);
    vec3 c2 = vec3(0.00, 0.95, 1.00);
    vec3 c3 = vec3(1.00, 0.16, 0.52);
    vec3 c4 = vec3(1.00, 0.88, 0.96);
    if (t < 0.30) return mix(c0, c1, t / 0.30);
    if (t < 0.60) return mix(c1, c2, (t - 0.30) / 0.30);
    if (t < 0.86) return mix(c2, c3, (t - 0.60) / 0.26);
    return mix(c3, c4, (t - 0.86) / 0.14);
  }
`;

export const PARTICLE_VERT = /* glsl */ `
  attribute float aHeat;
  uniform float uPointScale;
  uniform float uPulse;
  varying float vHeat;

  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;
    float dist = max(1.0, -mvPos.z);
    gl_PointSize = clamp((uPointScale * (1.0 + uPulse * 0.45)) / dist * (0.75 + 0.85 * aHeat), 1.4, 30.0);
    vHeat = aHeat;
  }
`;

export const PARTICLE_FRAG = /* glsl */ `
  uniform float uAlpha;
  uniform int uColorMode;
  uniform int uTheme;
  varying float vHeat;
  ${GLSL_THEME_PALETTE}

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float r2 = dot(uv, uv);
    if (r2 > 0.25) discard;
    float glow = exp(-r2 * 18.0);
    float core = exp(-r2 * 52.0);
    vec3 col;
    if (uColorMode == 1) {
      col = mix(vec3(0.28, 0.45, 0.72), themeRamp(0.55, uTheme), vHeat);
    } else if (uColorMode == 2 && uTheme == 0) {
      vec3 g0 = vec3(0.04, 0.36, 0.62);
      vec3 g1 = vec3(0.00, 0.95, 1.00);
      vec3 g2 = vec3(0.98, 0.68, 0.14);
      vec3 g3 = vec3(1.00, 0.22, 0.56);
      float t = clamp(vHeat, 0.0, 1.0);
      col = t < 0.36 ? mix(g0, g1, t / 0.36) : (t < 0.74 ? mix(g1, g2, (t - 0.36) / 0.38) : mix(g2, g3, (t - 0.74) / 0.26));
    } else {
      col = themeRamp(vHeat, uTheme);
    }
    col += vec3(0.42, 0.52, 0.62) * core;
    gl_FragColor = vec4(col, glow * uAlpha);
  }
`;

export const FULLSCREEN_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const FRACTAL_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform vec2 uResolution;
  uniform vec2 uCenter;
  uniform vec2 uC;
  uniform float uZoom;
  uniform float uTime;
  uniform int uMode;
  uniform int uMaxIter;
  uniform int uTheme;
  ${GLSL_THEME_PALETTE}

  void main() {
    vec2 aspect = vec2(uResolution.x / max(1.0, uResolution.y), 1.0);
    vec2 p = (vUv - 0.5) * 2.0 * aspect;
    vec2 coord = uCenter + p * (1.55 / max(0.25, uZoom));

    vec2 z = (uMode == 0) ? coord : vec2(0.0);
    vec2 c = (uMode == 0) ? uC : coord;

    float iter = 0.0;
    float maxIt = float(uMaxIter);
    float trap = 1e6;
    bool escaped = false;

    for (int i = 0; i < 320; i++) {
      if (i >= uMaxIter) break;
      float x = z.x * z.x - z.y * z.y + c.x;
      float y = 2.0 * z.x * z.y + c.y;
      z = vec2(x, y);
      float m2 = dot(z, z);
      trap = min(trap, abs(z.x * z.y) + 0.08 * m2);
      if (m2 > 256.0) {
        float logZn = log(m2) * 0.5;
        float nu = log(logZn / log(2.0)) / log(2.0);
        iter = float(i) + 1.0 - nu;
        escaped = true;
        break;
      }
    }

    vec3 obsidian = vec3(0.043, 0.059, 0.098);
    vec3 col;
    if (!escaped) {
      float glow = exp(-trap * 7.5);
      col = obsidian + themeRamp(0.55, uTheme) * glow * 0.45;
    } else {
      float norm = iter / maxIt;
      float wave = fract(pow(norm, 0.55) * 2.3 + 0.08);
      vec3 pal = themeRamp(wave, uTheme);
      float fadeIn = smoothstep(0.015, 0.14, norm);
      col = mix(obsidian, pal * (0.68 + 0.72 * smoothstep(0.05, 0.45, norm)), fadeIn);
      col += themeRamp(0.75, uTheme) * exp(-trap * 8.5) * 0.22 * fadeIn;
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

// =========================================================================
// REAL-TIME SCHWARZSCHILD BLACK HOLE GRAVITATIONAL LENSING RAYMARCHER
// =========================================================================
export const BLACKHOLE_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uYaw;
  uniform float uPitch;
  uniform float uMass;
  uniform float uDiskGlow;
  uniform float uTilt;
  uniform float uPulse;
  uniform int uTheme;
  ${GLSL_THEME_PALETTE}

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.07 + vec2(13.1, 7.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = (vUv - 0.5) * 2.0;
    uv.x *= uResolution.x / max(1.0, uResolution.y);

    // Orbit camera around black hole at radius 9.5
    float camR = 9.2;
    vec3 ro = vec3(
      camR * cos(uPitch) * sin(uYaw),
      camR * sin(uPitch),
      camR * cos(uPitch) * cos(uYaw)
    );
    vec3 fwd = normalize(-ro);
    vec3 right = normalize(cross(fwd, vec3(0.0, 1.0, 0.0)));
    vec3 up = cross(right, fwd);
    vec3 rd = normalize(fwd * 1.65 + right * uv.x + up * uv.y);

    // Tilt accretion disk plane
    float ct = cos(uTilt);
    float st = sin(uTilt);
    mat2 tiltMat = mat2(ct, -st, st, ct);

    float rs = 0.92 * uMass; // Schwarzschild event horizon radius
    float photonR = rs * 1.5;
    float diskInner = rs * 1.85;
    float diskOuter = rs * 5.8;

    vec3 p = ro;
    vec3 v = rd;
    vec3 accum = vec3(0.0);
    bool trapped = false;
    float minR = 1e6;

    // Geodesic light-bending raymarch (Schwarzschild Newtonian-GR effective potential ~ -1.5 * rs * h^2 / r^5)
    for (int i = 0; i < 110; i++) {
      float r = length(p);
      minR = min(minR, r);
      if (r < rs * 1.02) {
        trapped = true;
        break;
      }
      if (r > 22.0) break;

      // Adaptive step size (finer near photon sphere)
      float stepLen = clamp(r * 0.095, 0.045, 0.42);
      vec3 prevP = p;

      // General-relativistic null geodesic bending acceleration: a = -1.5 * rs * |p x v|^2 / r^5 * p
      vec3 L = cross(p, v);
      float h2 = dot(L, L);
      vec3 acc = -1.5 * rs * h2 * p / max(0.01, pow(r, 5.0));
      v = normalize(v + acc * stepLen);
      p += v * stepLen;

      // Check accretion disk plane crossing (tilted XZ plane)
      vec2 pPrevT = tiltMat * prevP.xy;
      vec2 pCurrT = tiltMat * p.xy;
      float y0 = pPrevT.y;
      float y1 = pCurrT.y;

      if (y0 * y1 <= 0.0) {
        float tHit = abs(y0) / max(1e-5, abs(y0) + abs(y1));
        vec3 hit = mix(prevP, p, tHit);
        vec2 hitXY = tiltMat * hit.xy;
        vec2 diskPos = vec2(hitXY.x, hit.z);
        float dr = length(diskPos);

        if (dr > diskInner && dr < diskOuter) {
          float normR = (dr - diskInner) / (diskOuter - diskInner);
          float angle = atan(diskPos.y, diskPos.x);
          // Keplerian differential orbital swirl (inner orbits spin faster!)
          float swirl = angle + uTime * (1.55 / (0.35 + normR)) - log(dr) * 3.8;
          float plasma = fbm(vec2(normR * 7.0, swirl * 2.2));
          float rings = 0.55 + 0.45 * sin(normR * 26.0 - uTime * 2.5 + plasma * 4.0);
          float radialEnv = smoothstep(0.0, 0.14, normR) * pow(1.0 - normR, 1.35);

          // Relativistic Doppler beaming (approaching side glows brighter & bluer!)
          vec3 tangent = normalize(vec3(-diskPos.y, 0.0, diskPos.x));
          float doppler = clamp(0.65 + 0.65 * dot(tangent, v), 0.25, 1.75);

          float heat = clamp((1.0 - normR) * 0.72 + plasma * 0.35 + uPulse * 0.18, 0.0, 1.0);
          vec3 diskCol = themeRamp(heat, uTheme);
          accum += diskCol * radialEnv * rings * doppler * uDiskGlow * (0.48 + 0.52 * plasma) * 1.45;
        }
      }
    }

    // Photon ring & Einstein Ring halo right at r = 1.5 * rs
    float ringDist = abs(minR - photonR);
    float photonRing = exp(-ringDist * 11.0) * (trapped ? 0.45 : 1.15);
    accum += themeRamp(0.72 + uPulse * 0.2, uTheme) * photonRing * 0.72 * uDiskGlow;

    // Gravitationally lensed cosmic starfield background for escaping rays
    if (!trapped) {
      vec2 skyUv = vec2(atan(v.z, v.x), asin(clamp(v.y, -1.0, 1.0))) * vec2(18.0, 18.0);
      vec2 cell = floor(skyUv);
      vec2 f = fract(skyUv) - 0.5;
      float rnd = hash21(cell);
      if (rnd > 0.965) {
        float star = smoothstep(0.18, 0.0, length(f)) * (0.4 + 0.6 * fract(rnd * 91.7));
        accum += mix(vec3(0.75, 0.88, 1.0), themeRamp(0.58, uTheme), 0.35) * star;
      }
      // Subtle galactic dust nebula
      float neb = fbm(skyUv * 0.14 + vec2(1.4, -2.1));
      accum += vec3(0.043, 0.059, 0.098) + themeRamp(0.18, uTheme) * pow(neb, 3.0) * 0.16;
    }

    // Filmic tone-mapping so bright plasma stays rich & saturated
    accum = accum / (1.0 + accum * 0.42);
    gl_FragColor = vec4(accum, 1.0);
  }
`;

// =========================================================================
// GRAY-SCOTT REACTION-DIFFUSION TURING PATTERNS (GPU PING-PONG FBO SHADERS)
// =========================================================================
export const TURING_SIM_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uPrev;
  uniform vec2 uTexel;
  uniform float uFeed;
  uniform float uKill;
  uniform vec2 uBrushPos;
  uniform float uBrushActive;
  uniform float uBrushRadius;

  void main() {
    vec2 ab = texture2D(uPrev, vUv).rg;
    float a = ab.x;
    float b = ab.y;

    // 9-point isotropic Laplacian stencil
    vec2 lap = -ab;
    lap += 0.2 * texture2D(uPrev, vUv + vec2(uTexel.x, 0.0)).rg;
    lap += 0.2 * texture2D(uPrev, vUv - vec2(uTexel.x, 0.0)).rg;
    lap += 0.2 * texture2D(uPrev, vUv + vec2(0.0, uTexel.y)).rg;
    lap += 0.2 * texture2D(uPrev, vUv - vec2(0.0, uTexel.y)).rg;
    lap += 0.05 * texture2D(uPrev, vUv + vec2(uTexel.x, uTexel.y)).rg;
    lap += 0.05 * texture2D(uPrev, vUv + vec2(-uTexel.x, uTexel.y)).rg;
    lap += 0.05 * texture2D(uPrev, vUv + vec2(uTexel.x, -uTexel.y)).rg;
    lap += 0.05 * texture2D(uPrev, vUv + vec2(-uTexel.x, -uTexel.y)).rg;

    float abb = a * b * b;
    float da = 1.0 * lap.x - abb + uFeed * (1.0 - a);
    float db = 0.5 * lap.y + abb - (uFeed + uKill) * b;

    float nextA = clamp(a + da * 1.0, 0.0, 1.0);
    float nextB = clamp(b + db * 1.0, 0.0, 1.0);

    // Interactive mouse/touch chemical brush
    if (uBrushActive > 0.5) {
      float d = distance(vUv, uBrushPos);
      if (d < uBrushRadius) {
        nextB = mix(nextB, 0.92, smoothstep(uBrushRadius, 0.0, d));
        nextA = mix(nextA, 0.15, smoothstep(uBrushRadius, 0.0, d));
      }
    }

    gl_FragColor = vec4(nextA, nextB, 0.0, 1.0);
  }
`;

export const TURING_RENDER_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uField;
  uniform vec2 uTexel;
  uniform float uPulse;
  uniform int uTheme;
  ${GLSL_THEME_PALETTE}

  void main() {
    vec2 ab = texture2D(uField, vUv).rg;
    float b = ab.y;

    // Compute subtle bump normal from concentration gradient for crystalline 3D depth!
    float bx = texture2D(uField, vUv + vec2(uTexel.x, 0.0)).g - texture2D(uField, vUv - vec2(uTexel.x, 0.0)).g;
    float by = texture2D(uField, vUv + vec2(0.0, uTexel.y)).g - texture2D(uField, vUv - vec2(0.0, uTexel.y)).g;
    vec3 normal = normalize(vec3(-bx * 18.0, -by * 18.0, 1.0));
    float spec = pow(max(0.0, dot(normal, normalize(vec3(0.4, 0.5, 1.0)))), 14.0);

    vec3 obsidian = vec3(0.043, 0.059, 0.098);
    float edge = smoothstep(0.04, 0.36, b);
    vec3 col = mix(obsidian, themeRamp(clamp(b * 2.35 + uPulse * 0.25, 0.0, 1.0), uTheme), edge);
    col += themeRamp(0.9, uTheme) * spec * 0.42 * edge;

    gl_FragColor = vec4(col, 1.0);
  }
`;

// =========================================================================
// 18. 3D MANDELBULB FRACTAL (REAL-TIME GLSL SDF RAYMARCHING)
// =========================================================================
export const MANDELBULB_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uYaw;
  uniform float uPitch;
  uniform float uPower;
  uniform float uZoom;
  uniform float uPulse;
  uniform int uTheme;
  ${GLSL_THEME_PALETTE}

  // Returns vec2(distanceEstimate, orbitTrap)
  vec2 mandelbulbDE(vec3 pos, float power) {
    vec3 z = pos;
    float dr = 1.0;
    float r = 0.0;
    float trap = 1e6;

    for (int i = 0; i < 8; i++) {
      r = length(z);
      if (r > 2.2) break;
      trap = min(trap, r);

      float theta = acos(clamp(z.z / max(r, 1e-6), -1.0, 1.0));
      float phi = atan(z.y, z.x);
      dr = pow(r, power - 1.0) * power * dr + 1.0;

      float zr = pow(r, power);
      theta *= power;
      phi *= power;

      z = zr * vec3(
        sin(theta) * cos(phi),
        sin(theta) * sin(phi),
        cos(theta)
      ) + pos;
    }
    return vec2(0.5 * log(max(r, 1e-6)) * r / max(dr, 1e-6), clamp(trap, 0.0, 1.4));
  }

  vec3 calcNormal(vec3 p, float power) {
    vec2 e = vec2(0.0018, -0.0018);
    return normalize(
      e.xyy * mandelbulbDE(p + e.xyy, power).x +
      e.yyx * mandelbulbDE(p + e.yyx, power).x +
      e.yxy * mandelbulbDE(p + e.yxy, power).x +
      e.xxx * mandelbulbDE(p + e.xxx, power).x
    );
  }

  void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / min(uResolution.x, uResolution.y);
    float camDist = clamp(3.45 / max(0.35, uZoom), 1.55, 5.6);
    vec3 ro = vec3(
      camDist * cos(uPitch) * sin(uYaw),
      camDist * sin(uPitch),
      camDist * cos(uPitch) * cos(uYaw)
    );
    vec3 fwd = normalize(-ro);
    vec3 right = normalize(cross(fwd, vec3(0.0, 1.0, 0.0)));
    vec3 up = cross(right, fwd);
    vec3 rd = normalize(fwd * 1.65 + right * uv.x + up * uv.y);

    vec3 bg = vec3(0.043, 0.059, 0.098);
    float glow = 0.0;
    float t = 0.0;
    float hitTrap = 0.0;
    bool hit = false;
    int steps = 0;

    // Bounding sphere intersection (radius 1.55) for blazing fast empty-space skip
    float b = dot(ro, rd);
    float c = dot(ro, ro) - 1.55 * 1.55;
    float disc = b * b - c;

    if (disc > 0.0) {
      float tMin = max(0.0, -b - sqrt(disc));
      float tMax = -b + sqrt(disc);
      t = tMin;
      for (int i = 0; i < 68; i++) {
        steps = i;
        vec3 p = ro + rd * t;
        vec2 de = mandelbulbDE(p, uPower);
        glow += exp(-de.x * 20.0) * 0.012;
        if (de.x < 0.0012 * max(1.0, t * 0.5)) {
          hit = true;
          hitTrap = de.y;
          break;
        }
        t += de.x * 0.85;
        if (t > tMax) break;
      }
    }

    vec3 col = bg + themeRamp(0.32 + uPulse * 0.2, uTheme) * glow * 0.42;

    if (hit) {
      vec3 p = ro + rd * t;
      vec3 n = calcNormal(p, uPower);
      vec3 lightDir1 = normalize(vec3(0.7, 0.8, 0.5));
      vec3 lightDir2 = normalize(vec3(-0.7, -0.35, -0.6));

      float diff1 = max(0.0, dot(n, lightDir1));
      float diff2 = max(0.0, dot(n, lightDir2));
      float fres = pow(1.0 - max(0.0, dot(n, -rd)), 3.2);
      vec3 halfV = normalize(lightDir1 - rd);
      float spec = pow(max(0.0, dot(n, halfV)), 36.0);
      float ao = pow(clamp(1.0 - float(steps) / 52.0, 0.06, 1.0), 1.65);

      float colorIdx = clamp(hitTrap * 0.92 + 0.08 * sin(uTime * 0.35) + uPulse * 0.16, 0.0, 1.0);
      vec3 baseCol = themeRamp(colorIdx, uTheme);
      vec3 rimCol = themeRamp(clamp(colorIdx + 0.38, 0.0, 1.0), uTheme);

      col = baseCol * (0.10 + 0.58 * diff1 + 0.16 * diff2) * ao;
      col += rimCol * fres * 0.55 * ao;
      col += vec3(0.95, 0.97, 1.0) * spec * 0.42 * ao;
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

// =========================================================================
// POINCARÉ DISK / UPPER HALF-PLANE · REGULAR HYPERBOLIC {p,q} TILING
// Every pixel is folded into the Schwarz triangle (π/p, π/q, π/2) by
// reflections in its three geodesic sides; the reflection word is then
// replayed backwards on the origin to recover the tile's own centre, so each
// p-gon keeps one stable colour while the Möbius flow carries it across H².
// =========================================================================
export const POINCARE_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uP;
  uniform float uD;
  uniform float uR;
  uniform vec2 uA;
  uniform float uRot;
  uniform int uModel;
  uniform float uWaveR;
  uniform float uWaveAmp;
  uniform float uPulse;
  uniform int uTheme;
  ${GLSL_THEME_PALETTE}

  #define PI 3.14159265359
  #define MAX_FOLDS 64

  vec2 cmul(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
  vec2 cdiv(vec2 a, vec2 b) { return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / dot(b, b); }
  vec2 cexpi(float t) { return vec2(cos(t), sin(t)); }
  float atanh1(float x) { x = min(x, 0.999999); return 0.5 * log((1.0 + x) / (1.0 - x)); }

  void main() {
    vec3 obsidian = vec3(0.043, 0.059, 0.098);
    float aspect = uResolution.x / max(1.0, uResolution.y);
    vec2 p = (vUv - 0.5) * 2.0 * vec2(aspect, 1.0);
    float pixel = 2.0 / max(1.0, uResolution.y);

    // ---- Screen -> unit disk 𝔻 (directly, or via the Cayley map from H) ----
    vec2 z;
    float scale;
    if (uModel == 0) {
      float R = 0.93;
      z = p / R;
      scale = pixel / R;
    } else {
      float k = 1.35;
      vec2 w = vec2(p.x * k, (p.y + 0.9) * k);
      vec2 den = w + vec2(0.0, 1.0);
      z = cdiv(w - vec2(0.0, 1.0), den);       // z = (w − i)/(w + i)
      scale = pixel * k * 2.0 / dot(den, den);  // |dz/dw| = 2/|w + i|²
      if (w.y <= 0.0) z = vec2(2.0, 0.0);
    }

    float rz = length(z);
    float rimPx = abs(rz - 1.0) / max(scale, 1e-6);
    vec3 rimCol = themeRamp(0.62, uTheme);
    if (rz >= 1.0) {
      // The ideal boundary ∂H² glows: points at infinite hyperbolic distance
      float halo = exp(-rimPx / 10.0) * 0.28 + exp(-rimPx / 1.6) * 0.7;
      vec2 q = vUv - 0.5;
      vec3 bg = obsidian * (1.0 - 0.35 * dot(q, q));
      gl_FragColor = vec4(bg + rimCol * halo * (1.0 + uPulse * 0.6), 1.0);
      return;
    }

    // Hyperbolic distance from the viewer's centre (for the expanding circle wave)
    float rhoView = 2.0 * atanh1(rz);

    // ---- Möbius isometry of 𝔻:  z ↦ e^{iθ}(z + a)/(1 + āz) ----
    vec2 aBar = vec2(uA.x, -uA.y);
    vec2 den = vec2(1.0, 0.0) + cmul(aBar, z);
    z = cmul(cexpi(uRot), cdiv(z + uA, den));
    scale *= (1.0 - dot(uA, uA)) / dot(den, den);

    // ---- Fold into the fundamental Schwarz triangle ----
    float sector = 2.0 * PI / uP;
    float halfA = PI / uP;
    vec2 c = vec2(uD, 0.0);
    float r2 = uR * uR;
    float opAng[MAX_FOLDS];
    float opMir[MAX_FOLDS];
    float opInv[MAX_FOLDS];
    int nOps = 0;
    float parity = 0.0;
    float depth = 0.0;

    for (int i = 0; i < MAX_FOLDS; i++) {
      float ang = atan(z.y, z.x);
      float k = floor(ang / sector);
      float a2 = ang - k * sector;
      float mir = 0.0;
      if (a2 > halfA) { a2 = sector - a2; mir = 1.0; }
      z = length(z) * cexpi(a2);
      opAng[i] = mir > 0.5 ? (k + 1.0) * sector : k * sector;
      opMir[i] = mir;
      parity += mir;

      vec2 dz = z - c;
      float l2 = dot(dz, dz);
      nOps = i + 1;
      if (l2 < r2) {
        z = c + dz * (r2 / l2);
        scale *= r2 / l2;
        opInv[i] = 1.0;
        parity += 1.0;
        depth += 1.0;
      } else {
        opInv[i] = 0.0;
        break;
      }
    }

    // ---- Replay the word backwards on 0 → this tile's centre in tiling space ----
    vec2 ctr = vec2(0.0);
    for (int j = 0; j < MAX_FOLDS; j++) {
      int i = nOps - 1 - j;
      if (i < 0) break;
      if (opInv[i] > 0.5) {
        vec2 dz = ctr - c;
        ctr = c + dz * (r2 / max(dot(dz, dz), 1e-12));
      }
      vec2 base = opMir[i] > 0.5 ? vec2(ctr.x, -ctr.y) : ctr;
      ctr = cmul(base, cexpi(opAng[i]));
    }
    float rhoTile = 2.0 * atanh1(length(ctr));
    float angTile = atan(ctr.y, ctr.x);

    // ---- Distances inside the fundamental triangle (folded units) ----
    float dEdge = abs(length(z - c) - uR);                         // p-gon edge (geodesic)
    float dApothem = abs(z.y);                                     // centre → edge midpoint
    float dRadius = abs(dot(z, vec2(-sin(halfA), cos(halfA))));    // centre → vertex
    float cosH = cos(halfA);
    float tV = uD * cosH - sqrt(max(0.0, uD * uD * cosH * cosH - 1.0));
    vec2 vtx = tV * cexpi(halfA);                                  // q-valent vertex
    float dVertex = length(z - vtx);
    float rhoIn = 2.0 * atanh1(length(z));                         // distance to tile centre

    float px = max(scale, 1e-6);
    float edgePx = dEdge / px;

    // ---- Stained-glass tile colouring ----
    // Each tile's hue is a function of where its centre sits in H², so a
    // p-gon keeps its colour as the Möbius flow carries it toward the rim.
    float hue = fract(0.13 * rhoTile + angTile / (2.0 * PI) + uTime * 0.01);
    vec3 tileCol = themeRamp(0.04 + 0.92 * hue, uTheme);
    float tri = mod(parity, 2.0);
    float facet = mix(0.085, 0.16, tri);                           // kaleidoscopic Schwarz triangles
    float dome = 0.55 + 0.65 * exp(-rhoIn * 3.2);                  // softly lit tile centre
    vec3 col = obsidian + tileCol * facet * dome;
    col += tileCol * exp(-max(dEdge * 34.0, edgePx / 16.0)) * 0.16; // stained-glass inner rim

    // Faint barycentric mirror lines (the reflection group's other generators)
    float hairW = 0.0018 / px;
    float mirrorLine = (1.0 - smoothstep(hairW, hairW + 1.0, dApothem / px)) * 0.10
                     + (1.0 - smoothstep(hairW, hairW + 1.0, dRadius / px)) * 0.07;
    col += tileCol * mirrorLine;

    // Luminous geodesic edges — constant hyperbolic width, so they thin toward ∂𝔻
    float edgeW = min(0.0042 / px, 2.2);                           // capped where tiles are huge
    float core = 1.0 - smoothstep(edgeW, edgeW + 1.0, edgePx);
    float glow = exp(-max(dEdge * 90.0, edgePx / 6.0));
    vec3 edgeCol = mix(themeRamp(0.62, uTheme), vec3(1.0), 0.22);

    // Expanding hyperbolic circle: its circumference grows like sinh(ρ)
    float wave = exp(-pow((rhoView - uWaveR) * 2.6, 2.0)) * uWaveAmp;
    vec3 gold = vec3(1.0, 0.84, 0.42);
    col += edgeCol * (core * 0.72 + glow * 0.2) * (1.0 + uPulse * 0.5);
    col += gold * wave * (core * 0.9 + 0.07);

    // Vertices where q tiles meet, and tile centres
    col += themeRamp(0.9, uTheme) * exp(-max(dVertex * 90.0, dVertex / px / 5.0)) * 0.55;
    col += tileCol * exp(-max(rhoIn * 26.0, length(z) / px / 7.0)) * 0.45;

    // Anti-moiré: tiles smaller than a few pixels melt into their average glow
    float tiny = smoothstep(0.03, 0.2, px);
    vec3 avg = obsidian + tileCol * 0.12 + edgeCol * 0.1;
    col = mix(col, avg, tiny);

    // Ideal boundary rim inside the disk
    col += rimCol * exp(-rimPx / 1.6) * 0.6;

    gl_FragColor = vec4(col, 1.0);
  }
`;

// =========================================================================
// 21. COMPLEX ANALYSIS DOMAIN COLORING & CONFORMAL MAPPING (GLSL)
// =========================================================================
export const DOMAIN_COLORING_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform vec2 uResolution;
  uniform float uTime;
  uniform int uPreset;
  uniform vec2 uPole;
  uniform float uPulse;
  uniform int uTheme;
  ${GLSL_THEME_PALETTE}

  vec2 cmul(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
  vec2 cdiv(vec2 a, vec2 b) { return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / max(1e-7, dot(b, b)); }
  vec2 cexp(vec2 z) { return exp(clamp(z.x, -14.0, 14.0)) * vec2(cos(z.y), sin(z.y)); }
  vec2 csin(vec2 z) {
    float ey = exp(clamp(z.y, -10.0, 10.0));
    float emy = exp(clamp(-z.y, -10.0, 10.0));
    return vec2(sin(z.x) * 0.5 * (ey + emy), cos(z.x) * 0.5 * (ey - emy));
  }
  vec2 cpowN(vec2 z, int n) {
    vec2 r = vec2(1.0, 0.0);
    for (int i = 0; i < 6; i++) {
      if (i >= n) break;
      r = cmul(r, z);
    }
    return r;
  }

  vec3 hsv2rgb(vec3 c) {
    vec3 p = abs(fract(c.xxx + vec3(1.0, 2.0/3.0, 1.0/3.0)) * 6.0 - 3.0);
    return c.z * mix(vec3(1.0), clamp(p - 1.0, 0.0, 1.0), c.y);
  }

  void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / min(uResolution.x, uResolution.y);
    vec2 z = uv * 3.4;
    vec2 w = vec2(1.0, 0.0);

    if (uPreset == 0) {
      // Zeros & Poles Dance: f(z) = (z - z1)(z - z2) / ((z - p1)(z - uPole))
      vec2 z1 = vec2(cos(uTime * 0.55) * 0.95, sin(uTime * 0.55) * 0.72);
      vec2 z2 = -z1;
      vec2 p1 = vec2(-0.85 * sin(uTime * 0.38), 0.85 * cos(uTime * 0.38));
      vec2 p2 = uPole;
      vec2 num = cmul(z - z1, z - z2);
      vec2 den = cmul(z - p1, z - p2);
      w = cdiv(num, den);
    } else if (uPreset == 1) {
      // Picard's Essential Singularity: f(z) = exp(1.35 / (z - uPole * 0.4))
      vec2 d = z - uPole * 0.35;
      w = cexp(cdiv(vec2(1.35, 0.25 * sin(uTime * 0.6)), d));
    } else if (uPreset == 2) {
      // Complex Sine Lattice: f(z) = sin(z^2 + 0.3*uPole) / (z^2 - 1)
      vec2 z2 = cmul(z, z);
      w = cdiv(csin(z2 * 1.15 + uPole * 0.6 + vec2(0.0, uTime * 0.35)), z2 - vec2(1.0, 0.0));
    } else {
      // Rational 5-fold Conformal Vortex: f(z) = (z^5 - 1) / (z^3 - uPole)
      vec2 num = cpowN(z, 5) - vec2(cos(uTime * 0.4), sin(uTime * 0.4));
      vec2 den = cpowN(z, 3) - uPole;
      w = cdiv(num, den);
    }

    float mag = length(w);
    float arg = atan(w.y, w.x); // [-pi, pi]
    float hue = fract(arg / 6.2831853 + 0.5 + uTime * 0.03);

    // Logarithmic modulus rings (isopotential contours) & conformal phase rays
    float logMag = log2(max(1e-6, mag));
    float ringF = fract(logMag);
    float phaseF = fract((arg / 6.2831853 + 0.5) * 12.0);

    float ringLine = smoothstep(0.038, 0.0, min(ringF, 1.0 - ringF));
    float rayLine = smoothstep(0.032, 0.0, min(phaseF, 1.0 - phaseF));

    // Rich velvet stained-glass jewel tones: zeros dip dark, poles gleam softly, contours stay razor-sharp!
    float lightness = 0.5 + 0.46 * atan(logMag * 0.52) / 1.5708;
    vec3 spectrum = hsv2rgb(vec3(hue, 0.88, 0.78));
    vec3 themed = themeRamp(fract(hue + 0.15), uTheme);
    vec3 col = mix(spectrum, themed, 0.35) * (0.12 + 0.44 * lightness);

    // Crisp terraced shading + luminous conformal grid lines
    col *= 0.78 + 0.22 * ringF;
    col += mix(vec3(0.95, 0.98, 1.0), themeRamp(0.86, uTheme), 0.45) * (ringLine * 0.34 + rayLine * 0.14);
    col *= 1.0 + uPulse * 0.22;

    // Smooth obsidian framing vignette toward edges
    float vig = smoothstep(1.65, 0.42, length(uv));
    col = mix(vec3(0.043, 0.059, 0.098), col, 0.15 + 0.85 * vig);

    gl_FragColor = vec4(col, 1.0);
  }
`;

// =========================================================================
// FINAL GRADE · last pass of every world
// Bloom is additive, so highlights used to clip one channel at a time and
// shift hue. Values above the knee now roll off smoothly, drifting toward
// white like film. Triangular noise of one 8-bit step then hides the banding
// that dark gradients show on real displays.
// =========================================================================
export const GRADE_SHADER = {
  name: 'GradeShader',
  uniforms: {
    tDiffuse: { value: null },
    uSeed: { value: 0 },
  },
  vertexShader: FULLSCREEN_VERT,
  fragmentShader: /* glsl */ `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D tDiffuse;
    uniform float uSeed;

    float hash(vec2 p) {
      vec3 q = fract(vec3(p.xyx) * 0.1031);
      q += dot(q, q.yzx + 33.33);
      return fract((q.x + q.y) * q.z);
    }

    void main() {
      vec3 c = max(texture2D(tDiffuse, vUv).rgb, 0.0);

      const float KNEE = 0.85;
      float peak = max(c.r, max(c.g, c.b));
      if (peak > KNEE) {
        float rolled = 1.0 - (1.0 - KNEE) * exp((KNEE - peak) / (1.0 - KNEE));
        c = mix(c * (rolled / peak), vec3(rolled), 0.8 * smoothstep(1.05, 3.0, peak));
      }

      vec2 px = gl_FragCoord.xy + uSeed;
      c += (hash(px) + hash(px + 61.7) - 1.0) / 255.0;
      gl_FragColor = vec4(c, 1.0);
    }
  `,
};
