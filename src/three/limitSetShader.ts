// =========================================================================
// LIMIT SET OF A KLEINIAN GROUP · "Indra's Pearls" lifted to R^3
//
// Each ray is sphere-traced against the pearls of G = <a, b> (see
// math/kleinian.ts). Points are carried home by the group itself: wrap by
// b(z) = z + 2, apply a(z) = i t_a + 1/z, repeat. The orbit's 2-cycle test and
// separation curve follow Jos Leys' algorithm for Maskit groups; the extra
// lattice direction is knighty's lift to three dimensions.
//
// Because every generator is conformal, the group word that brings a point
// home also carries its exact normal and exact curvature back, so pearls are
// perfectly round at any zoom and each one keeps a colour of its own.
// =========================================================================
export const LIMITSET_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform vec2 uResolution;
  uniform vec2 uJitter;      // sub-pixel offset of this exposure
  uniform float uSeed;
  uniform float uSoft;       // 0 = live preview, 1 = sample the area light
  uniform float uBlend;      // weight of this exposure in the running mean
  uniform sampler2D uPrev;
  uniform vec3 uCamera;      // yaw, pitch, distance
  uniform float uFocal;
  uniform vec2 uTrace;       // t_a
  uniform float uBoxZ;
  uniform vec3 uCenter;      // centre of the inversion that closes the hall into a jewel
  uniform int uTheme;

  #define PI 3.14159265359
  #define ORBIT 15

  float gTrap;   // closest approach of the orbit to the isometric sphere's centre
  float gScale;  // |derivative| of the group word that brought the point home

  vec2 wrapCell(vec2 x, vec2 size, vec2 origin) {
    x -= origin;
    return x - size * floor(x / size) + origin;
  }

  mat3 dyad(vec3 a, vec3 b) { return mat3(a * b.x, a * b.y, a * b.z); }

  // Generator a(z) = i t_a + 1/z of Maskit's group, lifted from C to R^3
  void generatorA(inout vec3 z, inout float dz, float a, float b) {
    float k = 1.0 / dot(z, z);
    z *= -k;
    z.x = -b - z.x;
    z.y += a;
    dz *= k;
  }

  // Distance to the pearls of the group <a, b> inside the invariant slab 0 < y < Re(t_a)
  float slabDE(vec3 z) {
    float a = uTrace.x;
    float b = uTrace.y;
    float f = b >= 0.0 ? 1.0 : -1.0;
    float dz = 1.0;
    float sepAmp = f * (2.0 * a - 1.95) * 0.25;
    float sepExp = 7.2 - (1.95 - a) * 15.0;
    vec3 z1 = z + 1.0;
    vec3 z2 = z - 1.0;
    gTrap = 1e9;
    for (int i = 0; i < ORBIT; i++) {
      z.x += b / a * z.y;
      z.xz = wrapCell(z.xz, vec2(2.0, 2.0 * uBoxZ), vec2(-1.0, -uBoxZ));   // b(z) = z + 2
      z.x -= b / a * z.y;
      float s = z.x + b * 0.5;
      if (z.y >= a * 0.5 + sepAmp * sign(s) * (1.0 - exp(-sepExp * abs(s)))) z = vec3(-b, a, 0.0) - z;
      generatorA(z, dz, a, b);
      gTrap = min(gTrap, dot(z, z));
      vec3 cyc = z - z2;
      if (dot(cyc, cyc) < 1e-5) break;
      z2 = z1;
      z1 = z;
    }
    gScale = dz;
    float de = min(min(z.y, a - z.y), 0.3) / max(dz, 2.0);
    generatorA(z, dz, a, b);
    de = min(de, min(min(z.y, a - z.y), 0.3) / max(dz, 2.0));
    generatorA(z, dz, a, b);
    return min(de, min(min(z.y, a - z.y), 0.3) / max(dz, 2.0));
  }

  // Inversion about a point of the slab folds the endless hall into one jewel
  float map(vec3 p) {
    float r2 = max(dot(p, p), 1e-9);
    float d = slabDE(p / r2 + uCenter);
    return r2 * d / (1.0 + sqrt(r2) * d);
  }

  // Every generator is conformal, so the exact normal is the wall normal +-y pulled
  // back through the orthogonal part of the group word that brought p home.
  // The same word also yields the pearl's exact curvature: kappa = |n . grad log|f'||.
  void pushFrame(vec3 z, float dz, inout mat3 m, inout vec3 g) {
    vec3 u = z / length(z);
    g -= 2.0 * dz / length(z) * (u * m);
    m = -(m - 2.0 * dyad(u, u * m));
    m[0].x = -m[0].x;
    m[1].x = -m[1].x;
    m[2].x = -m[2].x;
  }

  void wallNormal(vec3 z, mat3 m, vec3 g, inout float best, inout vec4 n) {
    float lo = z.y;
    float hi = uTrace.x - z.y;
    float d = abs(min(lo, hi));
    if (d < best * 0.9) {
      best = d;
      n.xyz = (lo < hi ? 1.0 : -1.0) * normalize(vec3(m[0].y, m[1].y, m[2].y));
      n.w = abs(dot(n.xyz, g));
    }
  }

  vec4 pearlAt(vec3 p) {
    float r2 = max(dot(p, p), 1e-9);
    vec3 u = p / sqrt(r2);
    mat3 m = mat3(1.0) - 2.0 * dyad(u, u);
    vec3 g = -2.0 * p / r2;
    vec3 z = p / r2 + uCenter;
    float a = uTrace.x;
    float b = uTrace.y;
    float f = b >= 0.0 ? 1.0 : -1.0;
    float dz = 1.0 / r2;
    float sepAmp = f * (2.0 * a - 1.95) * 0.25;
    float sepExp = 7.2 - (1.95 - a) * 15.0;
    vec3 z1 = z + 1.0;
    vec3 z2 = z - 1.0;
    for (int i = 0; i < ORBIT; i++) {
      z.x += b / a * z.y;
      z.xz = wrapCell(z.xz, vec2(2.0, 2.0 * uBoxZ), vec2(-1.0, -uBoxZ));
      z.x -= b / a * z.y;
      float s = z.x + b * 0.5;
      if (z.y >= a * 0.5 + sepAmp * sign(s) * (1.0 - exp(-sepExp * abs(s)))) { z = vec3(-b, a, 0.0) - z; m = -m; }
      pushFrame(z, dz, m, g);
      generatorA(z, dz, a, b);
      vec3 cyc = z - z2;
      if (dot(cyc, cyc) < 1e-5) break;
      z2 = z1;
      z1 = z;
    }
    float best = 1e9;
    vec4 n = vec4(0.0, 1.0, 0.0, 1.0);
    wallNormal(z, m, g, best, n);
    pushFrame(z, dz, m, g);
    generatorA(z, dz, a, b);
    wallNormal(z, m, g, best, n);
    pushFrame(z, dz, m, g);
    generatorA(z, dz, a, b);
    wallNormal(z, m, g, best, n);
    return n;
  }

  float hash13(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }

  // Linear-light material sets, one per colour theme
  struct Jewel { vec3 nacre; vec3 gemA; vec3 gemB; vec3 inlay; vec3 light; vec3 rim; vec3 sky; };
  Jewel jewelFor(int theme) {
    if (theme == 1) return Jewel(vec3(0.80, 0.56, 0.34), vec3(0.33, 0.022, 0.010), vec3(0.030, 0.013, 0.010), vec3(1.00, 0.58, 0.16), vec3(1.00, 0.84, 0.62), vec3(1.00, 0.30, 0.06), vec3(0.0065, 0.0036, 0.0022));
    if (theme == 2) return Jewel(vec3(0.62, 0.80, 0.70), vec3(0.004, 0.115, 0.078), vec3(0.006, 0.042, 0.100), vec3(0.86, 0.86, 0.42), vec3(0.94, 1.00, 0.95), vec3(0.06, 0.60, 0.95), vec3(0.0018, 0.0058, 0.0070));
    if (theme == 3) return Jewel(vec3(0.86, 0.90, 0.95), vec3(0.022, 0.072, 0.230), vec3(0.120, 0.215, 0.400), vec3(0.74, 0.86, 1.00), vec3(1.00, 0.985, 0.96), vec3(0.28, 0.52, 1.00), vec3(0.0036, 0.0056, 0.0110));
    return Jewel(vec3(0.86, 0.78, 0.80), vec3(0.014, 0.034, 0.200), vec3(0.330, 0.018, 0.110), vec3(1.00, 0.64, 0.26), vec3(1.00, 0.94, 0.89), vec3(0.03, 0.58, 1.00), vec3(0.0034, 0.0050, 0.0112));
  }

  // The jewel's own axis leans, so it is never seen as a stiff upright stack
  const mat3 TILT = mat3(0.8290, -0.5592, 0.0, 0.5592, 0.8290, 0.0, 0.0, 0.0, 1.0);
  const vec3 KEY = vec3(0.4851, 0.7276, 0.4851);

  const vec3 STRIP = vec3(-0.8517, 0.1202, -0.5010);

  // Studio: a softbox overhead, a coloured strip behind, darkness everywhere else
  vec3 studio(vec3 d, Jewel J) {
    float up = 0.5 + 0.5 * d.y;
    vec3 c = J.sky * (1.0 + 7.0 * up * up);
    vec3 bx = normalize(cross(vec3(0.0, 1.0, 0.0), KEY));
    vec3 by = cross(KEY, bx);
    float front = dot(d, KEY);
    vec2 q = vec2(dot(d, bx), dot(d, by)) / max(front, 1e-3);
    float box = step(0.0, front) * smoothstep(0.62, 0.34, abs(q.x)) * smoothstep(0.42, 0.20, abs(q.y));
    float strip = smoothstep(0.62, 0.98, dot(d, STRIP));
    float floorGlow = smoothstep(0.1, 1.0, -d.y);
    return c + J.light * box * (3.0 + 1.6 * q.y) + J.rim * strip * strip * 1.7 + mix(J.rim, J.inlay, 0.6) * floorGlow * 0.10;
  }

  void main() {
    Jewel J = jewelFor(uTheme);
    vec2 frag = gl_FragCoord.xy + uJitter;
    float minRes = min(uResolution.x, uResolution.y);
    vec2 uv = (frag - 0.5 * uResolution) / minRes;
    float cp = cos(uCamera.y);
    vec3 ro = uCamera.z * vec3(cp * sin(uCamera.x), sin(uCamera.y), cp * cos(uCamera.x));
    ro = TILT * ro;
    vec3 fwd = normalize(-ro);
    vec3 right = normalize(cross(fwd, TILT * vec3(0.0, 1.0, 0.0)));
    vec3 up = cross(right, fwd);
    float focal = uFocal;
    vec3 rd = normalize(fwd * focal + right * uv.x + up * uv.y);
    float px = 1.0 / (focal * minRes);
    // the studio is fixed to the viewer so highlights glide over the turning jewel
    mat3 toStudio = mat3(right, up, -fwd);

    float glow = 0.0;
    float t = 0.0;
    bool hit = false;
    float steps = 0.0;

    float B = 2.4;
    float hb = dot(ro, rd);
    float disc = hb * hb - dot(ro, ro) + B * B;
    if (disc > 0.0) {
      t = max(0.0, -hb - sqrt(disc));
      float tEnd = -hb + sqrt(disc);
      for (int i = 0; i < 130; i++) {
        steps = float(i);
        float d = map(ro + rd * t);
        if (d < px * t * 0.6) { hit = true; break; }
        glow += exp(-d * 46.0) * (0.35 + 0.65 * smoothstep(6.0, 60.0, gScale));
        t += d * 0.92;
        if (t > tEnd) break;
      }
    }

    // backdrop: darkness with one breath of light behind the jewel
    float halo = exp(-dot(uv, uv) * 3.6);
    vec3 col = J.sky * (0.55 + 1.5 * halo);

    if (hit) {
      for (int i = 0; i < 4; i++) t += map(ro + rd * t);   // settle exactly onto the pearl
      vec3 p = ro + rd * t;
      map(p);
      float trap = sqrt(max(gTrap - uTrace.x * uTrace.x, 0.0));   // in-wall radius of the orbit, 0..1
      vec4 pearl = pearlAt(p);
      vec3 n = pearl.xyz;
      if (dot(n, rd) > 0.0) n = normalize(n - 1.02 * dot(n, rd) * rd);
      float radius = 1.0 / max(pearl.w, 0.5);
      float pixels = radius / (px * t);              // this pearl's radius on screen
      float solid = smoothstep(0.8, 5.0, pixels);    // 0 = unresolved dust of the limit set
      float size = -log2(radius);                    // generation: how deep in the group it lives
      vec3 q = p + n * max(px * t, 2e-4) * 2.0;

      // occlusion: five taps along the normal
      float occ = 0.0;
      float w = 0.58;
      for (int i = 0; i < 5; i++) {
        float h = 0.018 * exp2(float(i));
        occ += w * clamp(1.0 - map(q + n * h) / h, 0.0, 1.0);
        w *= 0.6;
      }
      float ao = clamp(1.0 - occ * 0.9, 0.0, 1.0);

      // area shadow: the softbox is sampled anew on every accumulated frame
      vec3 bx = normalize(cross(vec3(0.0, 1.0, 0.0), KEY));
      vec2 lamp = fract(vec2(hash13(vec3(gl_FragCoord.xy, 1.0)), hash13(vec3(gl_FragCoord.yx, 7.0))) + uSeed * vec2(0.754878, 0.569840)) - 0.5;
      vec3 key = toStudio * normalize(KEY + uSoft * 0.62 * (bx * lamp.x + cross(KEY, bx) * lamp.y * 0.7));
      float ndl = dot(n, key);
      float sh = 0.0;
      if (ndl > 0.0) {
        sh = 1.0;
        float s = 0.004;
        for (int i = 0; i < 36; i++) {
          float d = map(q + key * s);
          sh = min(sh, 26.0 * d / s);
          if (sh < 0.01 || s > 2.0) break;
          s += clamp(d, 0.003, 0.2);
        }
        sh = clamp(sh, 0.0, 1.0);
      }

      // every pearl keeps one colour: its exact curvature picks nacre or gemstone
      float pick = 0.5 + 0.5 * cos(size * 2.15 + 0.35);
      float hue = 0.5 + 0.5 * cos(size * 3.7 + 1.1);
      vec3 gem = mix(J.gemA, J.gemB, smoothstep(0.35, 0.65, hue));
      float isNacre = smoothstep(0.38, 0.62, pick);
      vec3 body = mix(gem, J.nacre, isNacre);

      // walls of the group's fundamental domains, inlaid in metal: the ridge trap = 1
      float fw = clamp(2.2 / max(pixels, 1.0), 0.0, 0.2);
      float resolved = smoothstep(12.0, 60.0, pixels);
      float vein = smoothstep(0.986 - fw, 0.992, trap) * resolved;
      float hair = (1.0 - smoothstep(0.004, 0.012 + fw, abs(trap - 0.60))) + (1.0 - smoothstep(0.004, 0.010 + fw, abs(trap - 0.30)));
      float gild = max(max(vein * 0.95, hair * 0.42 * resolved), 1.0 - solid);
      vec3 albedo = mix(body, J.inlay * 0.78, gild);

      n = normalize(mix(normalize(key - rd), n, 0.35 + 0.65 * solid));   // dust reads as one soft metal
      float ndv = clamp(dot(n, -rd), 0.0, 1.0);
      float edge = 1.0 - ndv;
      float fres = 0.05 + 0.95 * edge * edge * edge * edge * edge;

      // nacre: thin-film interference, optical path 2 n d cos(theta)
      float film = 2.1 + 0.16 * size;
      float cosT = sqrt(1.0 - (1.0 - ndv * ndv) / 2.5);
      vec3 irid = 0.5 + 0.5 * cos(2.0 * PI * (film * (1.0 - cosT) + 0.22 * trap) * vec3(1.0, 1.20, 1.46) + vec3(0.15, 0.62, 0.45));

      // mirror direction: neighbours seen in the pearl, otherwise the studio
      vec3 r = reflect(rd, n);
      float open = 1.0;
      float s = 0.006;
      for (int i = 0; i < 22; i++) {
        float d = map(q + r * s);
        open = min(open, 14.0 * d / s);
        if (open < 0.02 || s > 1.8) break;
        s += clamp(d, 0.004, 0.3);
      }
      open = clamp(open, 0.0, 1.0);
      vec3 seen = mix(J.gemA, J.nacre, 0.5 + 0.5 * cos(log2(max(gScale, 1.0)) * 1.3)) * (0.05 + 0.10 * ao);
      vec3 env = mix(seen, studio(r * toStudio, J), open);

      vec3 nS = n * toStudio;
      vec3 light = J.light * max(ndl, 0.0) * sh * 1.15;
      light += J.light * pow(clamp(ndl * 0.5 + 0.5, 0.0, 1.0), 3.0) * 0.10 * isNacre * ao;        // glow inside nacre
      light += J.rim * pow(clamp(dot(nS, STRIP), 0.0, 1.0), 1.5) * 0.75 * ao;
      light += (J.sky * 9.0 * (0.6 + 0.4 * nS.y) + J.inlay * 0.018 * (0.5 - 0.5 * nS.y)) * ao;
      light += albedo * J.light * (1.0 - ao) * 0.05;                                              // interreflection

      col = albedo * light;
      float specAmt = mix(mix(0.13, 0.07, isNacre) + fres * 0.95, 0.46, gild);
      col += env * specAmt * mix(vec3(1.0), J.inlay, gild) * mix(0.25, 1.0, ao);
      col = mix(col, col * (0.55 + 0.9 * irid), isNacre * (1.0 - gild) * 0.6);
      col += irid * J.nacre * (0.02 + 0.30 * edge * edge) * isNacre * (1.0 - gild) * (0.3 + 0.7 * sh) * ao;

      // the limit set itself: light gathers where infinitely many pearls accumulate
      col += J.inlay * (1.0 - solid) * 0.055 * (0.3 + 0.7 * ao);
      col = mix(col, J.sky, 1.0 - exp(-max(0.0, t - uCamera.z + 0.9) * 0.30));
    }
    col += mix(J.rim, J.inlay, 0.55) * glow * 0.0016;

    // one bad pixel must never poison the running mean (comparison is false for NaN)
    if (!(dot(col, vec3(1.0)) < 1e4)) col = vec3(0.0);
    col = min(col, vec3(24.0));
    if (uBlend < 1.0) col = mix(texture2D(uPrev, vUv).rgb, col, uBlend);
    gl_FragColor = vec4(col, 1.0);
  }
`;

/** Turns the accumulated linear exposure into the display-referred image the bloom chain expects. */
export const LIMITSET_DEVELOP_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uExposure;
  uniform float uPulse;

  vec3 filmic(vec3 x) {
    x = max(vec3(0.0), x);
    x = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
    return pow(clamp(x, 0.0, 1.0), vec3(1.0 / 2.2));
  }

  void main() {
    gl_FragColor = vec4(filmic(texture2D(uExposure, vUv).rgb * (1.25 + 0.9 * uPulse)), 1.0);
  }
`;
