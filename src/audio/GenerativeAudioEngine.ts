import type { MicEnergy, MusicalScale, SynthTimbre } from '../types';

const SCALES: Record<MusicalScale, readonly number[]> = {
  lydian: [0, 2, 4, 6, 7, 9, 11, 12, 14, 16, 18, 19, 21, 23, 24, 26, 28, 30, 31],
  pentatonic: [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33, 36],
};

const BASE_MIDI = 48; // C3

/**
 * Pure Web Audio API generative sound engine + Mic/Audio-In VJ FFT analyzer:
 * - Procedural 3.4s stereo cosmic hall ConvolverNode reverb
 * - Dynamic low-pass filter (cutoff & Q) + reverb wet mapped to curvature & velocity
 * - 3 harmonic synth timbres: Piano Bell, Crystal Harp, Deep Space Pad
 * - Optional real-time Microphone FFT reactive energy extraction (Bass / Mid / Treble)
 */
export class GenerativeAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private analyser: AnalyserNode | null = null;
  private lpf: BiquadFilterNode | null = null;
  private dryGain: GainNode | null = null;
  private wetGain: GainNode | null = null;
  private reverb: ConvolverNode | null = null;
  private droneGain: GainNode | null = null;
  private waveData = new Uint8Array(64);

  // Mic VJ FFT input chain
  private micStream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private micAnalyser: AnalyserNode | null = null;
  private micFreqData = new Uint8Array(128);
  public micEnabled = false;

  public enabled = false;
  /** Latest requested state; guards against an older async resume() winning */
  private desired = false;
  public volume = 0.65;
  public scale: MusicalScale = 'lydian';
  public timbre: SynthTimbre = 'piano';
  public currentCutoff = 920;
  public currentReverbWet = 0.34;
  private lastTriggerTime = 0;

  private init(): void {
    if (this.ctx) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    this.ctx = ctx;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0.0001;

    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -14;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 4;

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 128;
    this.waveData = new Uint8Array(this.analyser.frequencyBinCount);

    this.lpf = ctx.createBiquadFilter();
    this.lpf.type = 'lowpass';
    this.lpf.frequency.value = 1200;
    this.lpf.Q.value = 1.6;

    this.dryGain = ctx.createGain();
    this.dryGain.gain.value = 0.72;

    this.wetGain = ctx.createGain();
    this.wetGain.gain.value = 0.38;

    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this.createReverbImpulse(ctx, 3.4, 2.8);

    this.lpf.connect(this.dryGain);
    this.lpf.connect(this.reverb);
    this.reverb.connect(this.wetGain);

    this.dryGain.connect(this.compressor);
    this.wetGain.connect(this.compressor);
    this.compressor.connect(this.masterGain);
    this.masterGain.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    // Subtle open-fifth ambient synth pad drone (C3, G3, C4)
    this.droneGain = ctx.createGain();
    this.droneGain.gain.value = 0.06;
    this.droneGain.connect(this.lpf);

    const droneFreqs = [130.81, 196.0, 261.63];
    droneFreqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 1 ? 'triangle' : 'sine';
      osc.frequency.value = f;
      osc.detune.value = (idx - 1) * 4.5;
      const g = ctx.createGain();
      g.gain.value = idx === 0 ? 0.5 : 0.25;
      osc.connect(g);
      g.connect(this.droneGain!);
      osc.start();
    });
  }

  private createReverbImpulse(ctx: AudioContext, duration: number, decay: number): AudioBuffer {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const impulse = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, decay);
        const white = Math.random() * 2 - 1;
        lp = lp * 0.65 + white * 0.35;
        data[i] = lp * env;
      }
    }
    return impulse;
  }

  public async toggle(): Promise<boolean> {
    return this.setEnabled(!this.enabled);
  }

  /**
   * Explicitly turns sound on or off. Browsers only let an AudioContext start
   * inside a user gesture, so call this from a click / key / touch handler.
   */
  public async setEnabled(on: boolean): Promise<boolean> {
    this.desired = on;
    if (!on && !this.ctx) {
      this.enabled = false;
      return false;
    }
    this.init();
    if (!this.ctx || !this.masterGain) return false;
    if (on && this.ctx.state === 'suspended') {
      await this.ctx.resume();
      if (this.desired !== on) return this.enabled; // superseded while resuming
    }
    if (this.enabled === on) return this.enabled;
    this.enabled = on;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.enabled ? this.volume * 0.72 : 0.0001, now, 0.08);
    if (this.enabled) {
      this.triggerNote(0.45, 0.55, 0, true);
    }
    return this.enabled;
  }

  public async toggleMic(): Promise<{ active: boolean; error?: string }> {
    if (this.micEnabled) {
      this.stopMic();
      return { active: false };
    }
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      return { active: false, error: 'Mic API unavailable' };
    }
    try {
      this.init();
      if (this.ctx && this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.micStream = stream;
      if (this.ctx) {
        this.micSource = this.ctx.createMediaStreamSource(stream);
        this.micAnalyser = this.ctx.createAnalyser();
        this.micAnalyser.fftSize = 256;
        this.micAnalyser.smoothingTimeConstant = 0.78;
        this.micFreqData = new Uint8Array(this.micAnalyser.frequencyBinCount);
        this.micSource.connect(this.micAnalyser);
        this.micEnabled = true;
      }
      return { active: true };
    } catch {
      this.stopMic();
      return { active: false, error: 'Mic permission denied' };
    }
  }

  public stopMic(): void {
    this.micEnabled = false;
    if (this.micSource) {
      this.micSource.disconnect();
      this.micSource = null;
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    this.micAnalyser = null;
  }

  public getMicEnergy(): MicEnergy {
    if (!this.micEnabled || !this.micAnalyser) {
      return { bass: 0, mid: 0, treble: 0, overall: 0 };
    }
    this.micAnalyser.getByteFrequencyData(this.micFreqData);
    const n = this.micFreqData.length;
    let bass = 0;
    let mid = 0;
    let treble = 0;
    const bEnd = Math.floor(n * 0.14);
    const mEnd = Math.floor(n * 0.48);
    for (let i = 0; i < bEnd; i++) bass += this.micFreqData[i];
    for (let i = bEnd; i < mEnd; i++) mid += this.micFreqData[i];
    for (let i = mEnd; i < n; i++) treble += this.micFreqData[i];

    bass /= Math.max(1, bEnd) * 255;
    mid /= Math.max(1, mEnd - bEnd) * 255;
    treble /= Math.max(1, n - mEnd) * 255;
    const overall = Math.min(1, bass * 0.55 + mid * 0.32 + treble * 0.25);
    return { bass, mid, treble, overall };
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.ctx && this.masterGain && this.enabled) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.72, this.ctx.currentTime, 0.05);
    }
  }

  public setScale(scale: MusicalScale): void {
    this.scale = scale;
  }

  public setTimbre(timbre: SynthTimbre): void {
    this.timbre = timbre;
  }

  public modulate(velocityNorm: number, curvatureNorm: number): void {
    const v = Math.max(0, Math.min(1, velocityNorm));
    const c = Math.max(0, Math.min(1, curvatureNorm));

    const targetCutoff = 280 * Math.pow(17.0, 0.55 * v + 0.45 * c);
    const targetWet = 0.22 + 0.56 * Math.min(1, c * 0.7 + v * 0.3);

    this.currentCutoff = this.currentCutoff * 0.88 + targetCutoff * 0.12;
    this.currentReverbWet = this.currentReverbWet * 0.90 + targetWet * 0.10;

    if (this.ctx && this.enabled && this.lpf && this.wetGain && this.dryGain && this.droneGain) {
      const now = this.ctx.currentTime;
      this.lpf.frequency.setTargetAtTime(this.currentCutoff, now, 0.08);
      this.lpf.Q.setTargetAtTime(1.1 + c * 3.8, now, 0.1);
      this.wetGain.gain.setTargetAtTime(this.currentReverbWet, now, 0.12);
      this.dryGain.gain.setTargetAtTime(1.0 - this.currentReverbWet * 0.45, now, 0.12);
      this.droneGain.gain.setTargetAtTime(0.045 + v * 0.05, now, 0.15);
    }
  }

  public triggerNote(normPitch: number, intensity = 0.7, pan = 0, chord = false): void {
    if (!this.ctx || !this.enabled || !this.lpf) return;
    const now = this.ctx.currentTime;
    if (now - this.lastTriggerTime < 0.065) return;
    this.lastTriggerTime = now;

    const scale = SCALES[this.scale];
    const idx = Math.max(0, Math.min(scale.length - 1, Math.floor(normPitch * scale.length)));
    const midi = BASE_MIDI + scale[idx];
    const dur = this.timbre === 'pad' ? 4.4 : this.timbre === 'harp' ? 2.2 : 2.8;
    this.playVoice(midi, intensity, pan, dur);

    if (chord) {
      const fifthIdx = Math.min(scale.length - 1, idx + 2);
      const octIdx = Math.min(scale.length - 1, idx + 4);
      this.playVoice(BASE_MIDI + scale[fifthIdx], intensity * 0.52, -pan * 0.5, dur * 1.15);
      this.playVoice(BASE_MIDI + scale[octIdx], intensity * 0.32, pan * 0.6, dur * 1.25);
    }
  }

  private playVoice(midi: number, intensity: number, pan: number, duration: number): void {
    if (!this.ctx || !this.lpf) return;
    const now = this.ctx.currentTime;
    const freq = 440 * Math.pow(2, (midi - 69) / 12);

    const voiceGain = this.ctx.createGain();
    const peak = Math.min(0.24, 0.09 + intensity * 0.14);
    const attack = this.timbre === 'pad' ? 0.38 : this.timbre === 'harp' ? 0.006 : 0.014;
    voiceGain.gain.setValueAtTime(0.0001, now);
    voiceGain.gain.linearRampToValueAtTime(peak, now + attack);
    voiceGain.gain.exponentialRampToValueAtTime(peak * 0.38, now + attack + 0.35);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    if (typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      voiceGain.connect(panner);
      panner.connect(this.lpf);
    } else {
      voiceGain.connect(this.lpf);
    }

    const partials: Array<{ mult: number; amp: number; type: OscillatorType; decay: number }> =
      this.timbre === 'harp'
        ? [
            { mult: 1.0, amp: 1.0, type: 'triangle', decay: duration },
            { mult: 2.0, amp: 0.45, type: 'sine', decay: duration * 0.5 },
            { mult: 4.0, amp: 0.22, type: 'sine', decay: duration * 0.28 },
          ]
        : this.timbre === 'pad'
          ? [
              { mult: 0.5, amp: 0.55, type: 'sine', decay: duration },
              { mult: 1.0, amp: 0.9, type: 'sine', decay: duration },
              { mult: 1.003, amp: 0.7, type: 'triangle', decay: duration },
              { mult: 2.0, amp: 0.25, type: 'sine', decay: duration * 0.85 },
            ]
          : [
              { mult: 1.0, amp: 1.0, type: 'sine', decay: duration },
              { mult: 2.0, amp: 0.36, type: 'sine', decay: duration * 0.65 },
              { mult: 3.0, amp: 0.14, type: 'triangle', decay: duration * 0.42 },
              { mult: 5.01, amp: 0.05, type: 'sine', decay: duration * 0.25 },
            ];

    for (const p of partials) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = p.type;
      osc.frequency.setValueAtTime(freq * p.mult, now);
      g.gain.setValueAtTime(p.amp, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
      osc.connect(g);
      g.connect(voiceGain);
      osc.start(now);
      osc.stop(now + p.decay + 0.05);
    }
  }

  public drawWaveform(canvas: HTMLCanvasElement): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.beginPath();
    ctx.lineWidth = 1.4;

    if (this.micEnabled && this.micAnalyser) {
      ctx.strokeStyle = '#FF2A85';
      this.micAnalyser.getByteTimeDomainData(this.waveData);
      const step = w / (this.waveData.length - 1);
      for (let i = 0; i < this.waveData.length; i++) {
        const y = (this.waveData[i] / 255) * h;
        if (i === 0) ctx.moveTo(0, y);
        else ctx.lineTo(i * step, y);
      }
    } else if (this.ctx && this.enabled && this.analyser) {
      ctx.strokeStyle = '#00F2FE';
      this.analyser.getByteTimeDomainData(this.waveData);
      const step = w / (this.waveData.length - 1);
      for (let i = 0; i < this.waveData.length; i++) {
        const y = (this.waveData[i] / 255) * h;
        if (i === 0) ctx.moveTo(0, y);
        else ctx.lineTo(i * step, y);
      }
    } else {
      ctx.strokeStyle = 'rgba(148,163,184,0.35)';
      ctx.moveTo(0, h * 0.5);
      ctx.lineTo(w, h * 0.5);
    }
    ctx.stroke();
  }

  public dispose(): void {
    this.stopMic();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
