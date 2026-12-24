import * as THREE from 'three';
import { LIMIT_BOX_Z } from '../math/kleinian';
import { LIMITSET_DEVELOP_FRAG, LIMITSET_FRAG } from './limitSetShader';
import { FULLSCREEN_VERT } from './shaders';

export interface LimitSetView {
  yaw: number;
  pitch: number;
  zoom: number;
  re: number;
  im: number;
  theme: number;
}

const DISTANCE = 4.8;
const FOCAL = 1.85;
const MIN_SCALE = 0.4;
const MAX_STILL_MS = 150;

function halton(i: number, base: number): number {
  let f = 1;
  let r = 0;
  for (let n = i; n > 0; n = Math.floor(n / base)) {
    f /= base;
    r += f * (n % base);
  }
  return r;
}

/**
 * Progressive renderer for the limit-set world.
 *
 * While anything moves it draws one exposure per frame at a resolution tuned
 * to the GPU. Once the view holds still it behaves like a darkroom: full
 * resolution, one freshly jittered pixel + area-light sample per frame,
 * averaged in linear light, until the image is fully developed. After that it
 * costs nothing.
 */
export class LimitSetRenderer {
  public static readonly EXPOSURES = 96;
  /** Exposures gathered so far for the current still view (1 while moving). */
  public exposures = 0;
  public readonly scene = new THREE.Scene();

  private readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly traceScene = new THREE.Scene();
  private readonly traceMat: THREE.ShaderMaterial;
  private readonly developMat: THREE.ShaderMaterial;
  private readonly quad = new THREE.PlaneGeometry(2, 2);
  private front: THREE.WebGLRenderTarget;
  private back: THREE.WebGLRenderTarget;
  private side: THREE.WebGLRenderTarget | null = null;
  private lastKey = '';
  private scale = 0.7; // start modestly: the first frame on an unknown GPU must not stall
  private stillScale = 0.7;
  private frameMs = 16;
  private sinceChange = 0;
  private ceiling = 1;

  constructor() {
    this.front = this.createTarget();
    this.back = this.createTarget();
    this.traceMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: LIMITSET_FRAG,
      uniforms: {
        uResolution: { value: new THREE.Vector2(1, 1) },
        uJitter: { value: new THREE.Vector2(0, 0) },
        uSeed: { value: 0 },
        uSoft: { value: 0 },
        uBlend: { value: 1 },
        uPrev: { value: null },
        uCamera: { value: new THREE.Vector3(0, 0, DISTANCE) },
        uFocal: { value: FOCAL },
        uTrace: { value: new THREE.Vector2(1.732, 0) },
        uBoxZ: { value: LIMIT_BOX_Z },
        uCenter: { value: new THREE.Vector3(1, 0.866, 0) },
        uTheme: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.developMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: LIMITSET_DEVELOP_FRAG,
      uniforms: { uExposure: { value: null }, uPulse: { value: 0 } },
      depthTest: false,
      depthWrite: false,
    });
    this.traceScene.add(new THREE.Mesh(this.quad, this.traceMat));
    this.scene.add(new THREE.Mesh(this.quad, this.developMat));
  }

  public set pulse(v: number) {
    this.developMat.uniforms.uPulse.value = v;
  }

  /** Renders the next exposure. `bufferSize` is the drawing buffer in device pixels. */
  public update(renderer: THREE.WebGLRenderer, bufferSize: THREE.Vector2, view: LimitSetView, dtMs: number): void {
    const key = [view.yaw, view.pitch, view.zoom, view.re, view.im, view.theme, bufferSize.x, bufferSize.y].join('|');
    const still = key === this.lastKey;
    this.lastKey = key;

    if (still && this.exposures >= LimitSetRenderer.EXPOSURES) return;
    if (!still) {
      this.adaptScale(dtMs);
      // Full resolution when still, unless one exposure would then stall the page.
      const fullMs = this.frameMs / (this.scale * this.scale);
      this.stillScale = Math.max(this.scale, Math.min(1, Math.sqrt(MAX_STILL_MS / fullMs)));
    }

    // The first still frame restarts the mean, because it may change resolution.
    const scale = still ? this.stillScale : this.scale;
    const w = Math.max(2, Math.round(bufferSize.x * scale));
    const h = Math.max(2, Math.round(bufferSize.y * scale));
    const resized = this.front.width !== w || this.front.height !== h;
    if (resized) {
      this.front.setSize(w, h);
      this.back.setSize(w, h);
    }
    this.exposures = still && !resized ? this.exposures + 1 : 1;

    const u = this.traceMat.uniforms;
    const n = this.exposures;
    this.applyView(view);
    u.uResolution.value.set(w, h);
    u.uSoft.value = n > 1 ? 1 : 0;
    u.uSeed.value = n;
    u.uJitter.value.set(n > 1 ? halton(n, 2) - 0.5 : 0, n > 1 ? halton(n, 3) - 0.5 : 0);
    // The hard-shadowed preview exposure is discarded as soon as the first real one exists.
    u.uBlend.value = n <= 2 ? 1 : 1 / (n - 1);
    u.uPrev.value = this.front.texture;
    this.draw(renderer, this.back);
    [this.front, this.back] = [this.back, this.front];
    this.developMat.uniforms.uExposure.value = this.front.texture;
  }

  /** One-off exposure of a different view, used for side B of the split curtain. */
  public renderSide(renderer: THREE.WebGLRenderer, view: LimitSetView): void {
    if (!this.side) this.side = this.createTarget();
    this.side.setSize(this.front.width, this.front.height);
    const u = this.traceMat.uniforms;
    this.applyView(view);
    u.uResolution.value.set(this.side.width, this.side.height);
    u.uSoft.value = 0;
    u.uJitter.value.set(0, 0);
    u.uBlend.value = 1;
    u.uPrev.value = null;
    this.draw(renderer, this.side);
  }

  public showSide(on: boolean): void {
    this.developMat.uniforms.uExposure.value = on && this.side ? this.side.texture : this.front.texture;
  }

  public dispose(): void {
    this.front.dispose();
    this.back.dispose();
    this.side?.dispose();
    this.traceMat.dispose();
    this.developMat.dispose();
    this.quad.dispose();
  }

  private applyView(view: LimitSetView): void {
    const u = this.traceMat.uniforms;
    u.uCamera.value.set(view.yaw, view.pitch, DISTANCE);
    u.uFocal.value = FOCAL * view.zoom;
    u.uTrace.value.set(view.re, view.im);
    u.uCenter.value.set(1 - view.im / 2, view.re / 2, 0);
    u.uTheme.value = view.theme;
  }

  private draw(renderer: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget): void {
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.render(this.traceScene, this.camera);
    renderer.setRenderTarget(prev);
  }

  /** Trades pixels for smoothness while moving; never climbs back above a scale that proved too slow. */
  private adaptScale(dtMs: number): void {
    this.frameMs += (Math.min(dtMs, 250) - this.frameMs) * 0.12;
    this.sinceChange++;
    if (this.sinceChange < 20) return;
    if (this.frameMs > 24 && this.scale > MIN_SCALE) {
      this.ceiling = this.scale * 0.95;
      this.scale = Math.max(MIN_SCALE, this.scale * 0.8);
      this.sinceChange = 0;
    } else if (this.frameMs < 17.5 && this.scale < this.ceiling && this.sinceChange > 45) {
      this.scale = Math.min(this.ceiling, this.scale * 1.12);
      this.sinceChange = 0;
    }
  }

  private createTarget(): THREE.WebGLRenderTarget {
    return new THREE.WebGLRenderTarget(2, 2, {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });
  }
}
