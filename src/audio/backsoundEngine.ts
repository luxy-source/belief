import type { AmbientPresetId, BacksoundConfig } from '../types/site';
import { isSafeMediaUrl } from '../utils/validators';

interface AmbientCleanup {
  stop: () => void;
}

class BacksoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientCleanup: AmbientCleanup | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private playing = false;
  private currentConfig: BacksoundConfig | null = null;
  private onErrorCb: ((message: string | null) => void) | null = null;

  public setErrorListener(cb: (message: string | null) => void): void {
    this.onErrorCb = cb;
  }

  private ensureContext(): { ctx: AudioContext; gain: GainNode } | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.masterGain ? { ctx: this.ctx, gain: this.masterGain } : null;
  }

  private resolveExternalAudioUrl(config: BacksoundConfig): string | null {
    if (config.sourceType === 'uploaded' && config.uploadedFilename) {
      return `/api/media/audio/${encodeURIComponent(config.uploadedFilename)}`;
    }
    if (config.sourceType === 'custom-url' && config.customUrl && isSafeMediaUrl(config.customUrl)) {
      return config.customUrl.trim();
    }
    return null;
  }

  public syncConfig(config: BacksoundConfig): void {
    const prev = this.currentConfig;
    this.currentConfig = config;

    const sourceChanged =
      !prev ||
      prev.sourceType !== config.sourceType ||
      prev.ambientPreset !== config.ambientPreset ||
      prev.customUrl !== config.customUrl ||
      prev.uploadedFilename !== config.uploadedFilename;

    if (this.audioEl) {
      this.audioEl.volume = Math.max(0, Math.min(1, config.volume));
      this.audioEl.loop = config.loop;
    }

    if (this.masterGain && this.ctx && this.playing && config.sourceType === 'ambient') {
      const target = Math.max(0.0001, config.volume * 0.65);
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.18);
    }

    if (this.playing && sourceChanged) {
      void this.start(config);
    }
  }

  public async start(config: BacksoundConfig): Promise<boolean> {
    this.currentConfig = config;
    this.stopInternal(false);
    this.onErrorCb?.(null);

    const externalUrl = this.resolveExternalAudioUrl(config);
    if (externalUrl) {
      try {
        const el = new Audio(externalUrl);
        el.crossOrigin = 'anonymous';
        el.loop = config.loop;
        el.volume = Math.max(0, Math.min(1, config.volume));
        el.addEventListener('error', () => {
          this.onErrorCb?.('Tautan audio gagal dimuat. Beralih ke ambient bawaan.');
          if (this.playing && this.currentConfig) {
            this.startAmbientPreset(this.currentConfig.ambientPreset, this.currentConfig.volume);
          }
        });
        el.addEventListener('ended', () => {
          if (!el.loop) {
            this.playing = false;
          }
        });
        this.audioEl = el;
        await el.play();
        this.playing = true;
        return true;
      } catch {
        this.onErrorCb?.('Tidak dapat memutar tautan audio eksternal; memutar ambient bawaan.');
        return this.startAmbientPreset(config.ambientPreset, config.volume);
      }
    }

    return this.startAmbientPreset(config.ambientPreset, config.volume);
  }

  public stop(): void {
    this.stopInternal(true);
    this.playing = false;
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  private stopInternal(fadeOut: boolean): void {
    if (this.audioEl) {
      try {
        this.audioEl.pause();
        this.audioEl.src = '';
      } catch {
        // ignore cleanup error
      }
      this.audioEl = null;
    }

    if (this.ambientCleanup) {
      const cleanup = this.ambientCleanup;
      this.ambientCleanup = null;
      if (fadeOut && this.masterGain && this.ctx) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.0001, now, 0.14);
        window.setTimeout(() => cleanup.stop(), 450);
      } else {
        cleanup.stop();
      }
    }
  }

  private startAmbientPreset(preset: AmbientPresetId, volume: number): boolean {
    const audio = this.ensureContext();
    if (!audio) return false;
    const { ctx, gain } = audio;

    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(Math.max(0.0001, volume * 0.65), now + 0.9);

    const nodes: AudioNode[] = [];
    const timers: number[] = [];
    const sources: AudioScheduledSourceNode[] = [];

    const createNoiseBuffer = (pink: boolean): AudioBuffer => {
      const length = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        if (pink) {
          b0 = 0.997 * b0 + white * 0.029;
          b1 = 0.985 * b1 + white * 0.032;
          b2 = 0.95 * b2 + white * 0.048;
          data[i] = (b0 + b1 + b2 + white * 0.08) * 0.9;
        } else {
          data[i] = white * 0.35;
        }
      }
      return buffer;
    };

    const scheduleSoftNote = (freq: number, dur: number, amp: number, wave: OscillatorType = 'sine') => {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const env = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, t);
      filt.type = 'lowpass';
      filt.frequency.value = freq * 2.8;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(amp, t + 0.45);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(filt);
      filt.connect(env);
      env.connect(gain);
      osc.start(t);
      osc.stop(t + dur + 0.1);
    };

    if (preset === 'rain-glass') {
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer(true);
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1150;

      const nGain = ctx.createGain();
      nGain.gain.value = 0.24;

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(gain);
      noise.start();
      sources.push(noise);
      nodes.push(filter, nGain);

      const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
      let step = 0;
      const playDrop = () => {
        const f = scale[(step * 2 + (step % 3)) % scale.length];
        scheduleSoftNote(f, 3.8, 0.085, 'sine');
        if (step % 2 === 0) scheduleSoftNote(f / 2, 4.6, 0.055, 'triangle');
        step++;
      };
      playDrop();
      timers.push(window.setInterval(playDrop, 2600));
    } else if (preset === 'midnight-drift') {
      const chords = [
        [130.81, 196.0, 246.94, 293.66], // Cmaj9
        [110.0, 164.81, 220.0, 246.94], // Am9
        [87.31, 130.81, 174.61, 220.0], // Fmaj7
        [98.0, 146.83, 196.0, 246.94], // G6
      ];
      let idx = 0;
      const playChord = () => {
        chords[idx % chords.length].forEach((freq, i) => {
          window.setTimeout(() => {
            if (!this.playing) return;
            scheduleSoftNote(freq, 5.4, 0.045, i === 0 ? 'triangle' : 'sine');
          }, i * 180);
        });
        idx++;
      };
      playChord();
      timers.push(window.setInterval(playChord, 5200));
    } else if (preset === 'coastal-tide') {
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer(true);
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.11;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 260;

      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      const nGain = ctx.createGain();
      nGain.gain.value = 0.34;

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(gain);

      noise.start();
      lfo.start();
      sources.push(noise, lfo);
      nodes.push(filter, lfoGain, nGain);

      const tones = [220, 261.63, 329.63, 392];
      let k = 0;
      const swell = () => {
        scheduleSoftNote(tones[k % tones.length], 4.8, 0.05, 'sine');
        k++;
      };
      swell();
      timers.push(window.setInterval(swell, 4200));
    } else {
      // morning-study
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer(false);
      noise.loop = true;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2600;
      const vinylGain = ctx.createGain();
      vinylGain.gain.value = 0.02;
      noise.connect(hp);
      hp.connect(vinylGain);
      vinylGain.connect(gain);
      noise.start();
      sources.push(noise);
      nodes.push(hp, vinylGain);

      const progression = [
        [261.63, 329.63, 392.0, 493.88],
        [220.0, 261.63, 329.63, 392.0],
        [174.61, 220.0, 261.63, 329.63],
        [196.0, 246.94, 293.66, 392.0],
      ];
      let step = 0;
      const tick = () => {
        const chord = progression[Math.floor(step / 2) % progression.length];
        chord.forEach((f, i) => {
          scheduleSoftNote(f, 2.2, i === 0 ? 0.04 : 0.032, 'sine');
        });
        step++;
      };
      tick();
      timers.push(window.setInterval(tick, 2400));
    }

    this.ambientCleanup = {
      stop: () => {
        timers.forEach((id) => window.clearInterval(id));
        sources.forEach((s) => {
          try {
            s.stop();
          } catch {
            // already stopped
          }
          s.disconnect();
        });
        nodes.forEach((n) => n.disconnect());
      },
    };
    this.playing = true;
    return true;
  }
}

export const backsoundEngine = new BacksoundEngine();
