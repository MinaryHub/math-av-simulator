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
  { bg: string; primary: string; secondary: string; swatch: string }
> = {
  cyber: { bg: '#0B0F19', primary: '#00F2FE', secondary: '#FF2A85', swatch: 'linear-gradient(135deg,#00F2FE,#FF2A85)' },
  solar: { bg: '#0C0907', primary: '#FBBF24', secondary: '#F97316', swatch: 'linear-gradient(135deg,#FDE047,#EA580C)' },
  aurora: { bg: '#061012', primary: '#10B981', secondary: '#38BDF8', swatch: 'linear-gradient(135deg,#34D399,#38BDF8)' },
  arctic: { bg: '#090D16', primary: '#E2E8F0', secondary: '#60A5FA', swatch: 'linear-gradient(135deg,#F8FAFC,#60A5FA)' },
};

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
