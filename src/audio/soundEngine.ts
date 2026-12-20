export type SoundKind =
  | 'nav'
  | 'button'
  | 'card'
  | 'toggleOn'
  | 'toggleOff'
  | 'play'
  | 'pause'
  | 'admin'
  | 'copy'
  | 'success'
  | 'error'
  | 'hover';

const PENTATONIC_RATIOS = [1, 1.125, 1.25, 1.5, 1.667, 2];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private volume = 0.45;
  private lastHoverAt = 0;

  public configure(enabled: boolean, volume: number): void {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public play(kind: SoundKind, index = 0): void {
    if (!this.enabled || this.volume <= 0.01) return;
    if (kind === 'hover') {
      const nowMs = Date.now();
      if (nowMs - this.lastHoverAt < 90) return;
      this.lastHoverAt = nowMs;
    }

    this.unlock();
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const gainScale = this.volume * 0.24;

    switch (kind) {
      case 'nav':
        this.playDropletSlide(ctx, now, gainScale, index);
        break;
      case 'button':
        this.playPebbleClick(ctx, now, gainScale, index);
        break;
      case 'card':
        this.playWaterPluck(ctx, now, gainScale, index);
        break;
      case 'toggleOn':
        this.playLatch(ctx, now, gainScale, true);
        break;
      case 'toggleOff':
        this.playLatch(ctx, now, gainScale, false);
        break;
      case 'play':
        this.playSwell(ctx, now, gainScale, true);
        break;
      case 'pause':
        this.playSwell(ctx, now, gainScale, false);
        break;
      case 'admin':
        this.playMechanicalDetent(ctx, now, gainScale);
        break;
      case 'copy':
        this.playCrystalPing(ctx, now, gainScale);
        break;
      case 'success':
        this.playTriadChime(ctx, now, gainScale);
        break;
      case 'error':
        this.playDullTap(ctx, now, gainScale);
        break;
      case 'hover':
        this.playMicroTick(ctx, now, gainScale * 0.35, index);
        break;
    }
  }

  private playDropletSlide(ctx: AudioContext, t: number, g: number, index: number): void {
    const base = 360 + (Math.abs(index) % 5) * 48;
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(base * 0.78, t);
    osc.frequency.exponentialRampToValueAtTime(base * 1.38, t + 0.085);

    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(base * 1.56, t);
    harmonic.frequency.exponentialRampToValueAtTime(base * 2.1, t + 0.07);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(base * 2.2, t);
    filter.Q.value = 1.8;

    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(g * 0.9, t + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);

    const hGain = ctx.createGain();
    hGain.gain.value = 0.22;

    osc.connect(env);
    harmonic.connect(hGain);
    hGain.connect(filter);
    filter.connect(env);
    env.connect(ctx.destination);

    osc.start(t);
    harmonic.start(t);
    osc.stop(t + 0.18);
    harmonic.stop(t + 0.18);
  }

  private playPebbleClick(ctx: AudioContext, t: number, g: number, index: number): void {
    const pitchShift = 1 + ((Math.abs(index) % 3) - 1) * 0.06;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(520 * pitchShift, t);
    osc.frequency.exponentialRampToValueAtTime(160 * pitchShift, t + 0.055);

    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(g * 1.15, t + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);

    osc.connect(env);
    env.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.085);

    // Subtle glass rim transient
    const rim = ctx.createOscillator();
    const rimEnv = ctx.createGain();
    rim.type = 'triangle';
    rim.frequency.setValueAtTime(1680 * pitchShift, t);
    rim.frequency.exponentialRampToValueAtTime(980 * pitchShift, t + 0.028);
    rimEnv.gain.setValueAtTime(0.0001, t);
    rimEnv.gain.linearRampToValueAtTime(g * 0.3, t + 0.002);
    rimEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);
    rim.connect(rimEnv);
    rimEnv.connect(ctx.destination);
    rim.start(t);
    rim.stop(t + 0.04);
  }

  private playWaterPluck(ctx: AudioContext, t: number, g: number, index: number): void {
    const ratio = PENTATONIC_RATIOS[Math.abs(index) % PENTATONIC_RATIOS.length];
    const freq = 392 * ratio; // G4 pentatonic scale

    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const env = ctx.createGain();
    const overGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.015, t + 0.04);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2.0, t);
    overGain.gain.setValueAtTime(0.24, t);
    overGain.gain.exponentialRampToValueAtTime(0.01, t + 0.14);

    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(g * 0.78, t + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);

    osc.connect(env);
    overtone.connect(overGain);
    overGain.connect(env);
    env.connect(ctx.destination);

    osc.start(t);
    overtone.start(t);
    osc.stop(t + 0.3);
    overtone.stop(t + 0.3);
  }

  private playLatch(ctx: AudioContext, t: number, g: number, on: boolean): void {
    const freqs = on ? [440, 659.25] : [523.25, 349.23];
    freqs.forEach((f, i) => {
      const start = t + i * 0.045;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, start);
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(g * (i === 0 ? 0.65 : 0.75), start + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);
      osc.connect(env);
      env.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.13);
    });
  }

  private playSwell(ctx: AudioContext, t: number, g: number, up: boolean): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(up ? 261.63 : 392.0, t);
    osc.frequency.exponentialRampToValueAtTime(up ? 392.0 : 220.0, t + 0.18);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(up ? 480 : 1200, t);
    filter.frequency.exponentialRampToValueAtTime(up ? 1400 : 320, t + 0.18);

    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(g * 0.75, t + 0.03);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);

    osc.connect(filter);
    filter.connect(env);
    env.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.26);
  }

  private playMechanicalDetent(ctx: AudioContext, t: number, g: number): void {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, t);
    osc.frequency.exponentialRampToValueAtTime(280, t + 0.03);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(g * 0.9, t + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    osc.connect(env);
    env.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.055);
  }

  private playCrystalPing(ctx: AudioContext, t: number, g: number): void {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1046.5, t);
    osc.frequency.exponentialRampToValueAtTime(1318.5, t + 0.09);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(g * 0.6, t + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    osc.connect(env);
    env.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  private playTriadChime(ctx: AudioContext, t: number, g: number): void {
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const start = t + idx * 0.055;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(g * 0.58, start + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.36);
      osc.connect(env);
      env.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.4);
    });
  }

  private playDullTap(ctx: AudioContext, t: number, g: number): void {
    [0, 0.09].forEach((offset) => {
      const start = t + offset;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(185, start);
      osc.frequency.exponentialRampToValueAtTime(105, start + 0.06);
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(g * 0.85, start + 0.005);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.075);
      osc.connect(env);
      env.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.085);
    });
  }

  private playMicroTick(ctx: AudioContext, t: number, g: number, index: number): void {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180 + (Math.abs(index) % 4) * 90, t);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(g, t + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.02);
    osc.connect(env);
    env.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.024);
  }
}

export const soundEngine = new SoundEngine();
