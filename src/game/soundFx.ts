import { ShotType } from '../shared/gamePhysics';

export type WhistleKind = 'start' | 'point' | 'out' | 'match_over';

class SoundEngine {
  private ctx: AudioContext | null = null;
  public volume = 0.75;
  public enabled = true;
  public ambienceEnabled = true;

  private ensureContext(fromGesture = false): AudioContext | null {
    if (!this.enabled || this.volume <= 0.01) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      if (!fromGesture) return null;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      if (!fromGesture) return null;
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): boolean {
    const ctx = this.ensureContext(true);
    return Boolean(ctx);
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    gainLevel: number,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), now + duration);
    const v = Math.max(0.001, Math.min(0.65, gainLevel * this.volume));
    gain.gain.setValueAtTime(v, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoiseBurst(
    duration: number,
    filterFreq: number,
    q: number,
    gainLevel: number,
    delay = 0,
    filterType: BiquadFilterType = 'bandpass'
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const sampleCount = Math.max(256, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    const v = Math.max(0.001, Math.min(0.55, gainLevel * this.volume));
    gain.gain.setValueAtTime(v, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  private playWhistleBurst(
    baseFreq: number,
    endFreq: number,
    duration: number,
    delay = 0,
    trillRate = 40
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;

    // Dual referee pea-whistle carriers + trill LFO
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const masterGain = ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(baseFreq, now);
    osc1.frequency.exponentialRampToValueAtTime(Math.max(900, endFreq), now + duration);
    osc2.frequency.setValueAtTime(baseFreq * 1.045, now);
    osc2.frequency.exponentialRampToValueAtTime(Math.max(940, endFreq * 1.045), now + duration);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(trillRate, now);
    lfoGain.gain.setValueAtTime(115, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);
    lfoGain.connect(osc2.frequency);

    const v = Math.max(0.001, Math.min(0.32, 0.2 * this.volume));
    masterGain.gain.setValueAtTime(0.001, now);
    masterGain.gain.linearRampToValueAtTime(v, now + 0.018);
    masterGain.gain.setValueAtTime(v * 0.9, now + Math.max(0.02, duration - 0.04));
    masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc1.connect(masterGain);
    osc2.connect(masterGain);
    masterGain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    lfo.start(now);
    osc1.stop(now + duration + 0.03);
    osc2.stop(now + duration + 0.03);
    lfo.stop(now + duration + 0.03);

    // Subtle breath air rush
    this.playNoiseBurst(duration, baseFreq * 0.95, 4.5, 0.09, delay, 'bandpass');
  }

  public playWhistle(kind: WhistleKind): void {
    if (kind === 'start') {
      this.playWhistleBurst(2720, 2860, 0.09, 0, 38);
      this.playWhistleBurst(2820, 2940, 0.22, 0.13, 44);
    } else if (kind === 'point') {
      this.playWhistleBurst(2760, 2960, 0.14, 0, 42);
    } else if (kind === 'out') {
      this.playWhistleBurst(2840, 2320, 0.19, 0, 32);
    } else if (kind === 'match_over') {
      this.playWhistleBurst(2760, 2880, 0.1, 0, 40);
      this.playWhistleBurst(2780, 2900, 0.1, 0.14, 40);
      this.playWhistleBurst(2860, 2980, 0.34, 0.28, 46);
    }
  }

  public playHit(shot: ShotType, perfect = false): void {
    const jitter = 0.94 + Math.random() * 0.12;
    if (shot === 'power_smash') {
      // Heavy bass impact + sonic crack + string ring + wind whoosh
      this.playTone(210 * jitter, 46, 0.26, 'sawtooth', 0.42, 0);
      this.playTone(960 * jitter, 220, 0.17, 'triangle', 0.3, 0);
      this.playNoiseBurst(0.16, 1750, 1.4, 0.26, 0, 'bandpass');
      this.playTone(1320 * jitter, 1760, 0.12, 'sine', 0.14, 0.03);
      if (this.ambienceEnabled) {
        this.playNoiseBurst(0.32, 920, 0.9, 0.1, 0.06, 'lowpass');
      }
    } else if (shot === 'smash') {
      this.playTone(460 * jitter, 105, 0.18, 'sawtooth', 0.3, 0);
      this.playTone(780 * jitter, 220, 0.12, 'triangle', 0.24, 0);
      this.playNoiseBurst(0.09, 1450, 1.8, 0.18, 0, 'bandpass');
    } else if (shot === 'drop') {
      this.playTone(430 * jitter, 290, 0.08, 'sine', 0.18, 0);
      this.playNoiseBurst(0.04, 2100, 2.5, 0.08, 0, 'bandpass');
    } else if (shot === 'drive') {
      this.playTone(640 * jitter, 250, 0.11, 'square', 0.17, 0);
      this.playNoiseBurst(0.06, 1800, 2.0, 0.12, 0, 'bandpass');
    } else {
      this.playTone(510 * jitter, 240, 0.12, 'triangle', 0.22, 0);
      this.playNoiseBurst(0.055, 1600, 2.0, 0.11, 0, 'bandpass');
    }
    if (perfect) {
      this.playTone(1046.5, 1567.98, 0.11, 'sine', 0.15, 0.02);
    }
  }

  public playEmote(emote: string): void {
    const lower = emote.toLowerCase();
    if (lower.includes('nice')) {
      // Bright ascending triad sparkle
      this.playTone(587.33, 587.33, 0.08, 'triangle', 0.2, 0);
      this.playTone(739.99, 739.99, 0.08, 'triangle', 0.22, 0.07);
      this.playTone(880, 1174.66, 0.16, 'sine', 0.24, 0.14);
    } else if (lower.includes('power') || lower.includes('smash')) {
      // High-energy power-up synth + boom
      this.playTone(220, 660, 0.16, 'sawtooth', 0.2, 0);
      this.playTone(440, 880, 0.14, 'triangle', 0.2, 0.08);
      this.playTone(180, 65, 0.16, 'triangle', 0.24, 0.18);
    } else if (lower.includes('gg')) {
      // Warm victory salute chime
      this.playTone(523.25, 523.25, 0.09, 'sine', 0.2, 0);
      this.playTone(659.25, 659.25, 0.09, 'sine', 0.22, 0.08);
      this.playTone(783.99, 1046.5, 0.2, 'triangle', 0.24, 0.16);
    } else if (lower.includes('luck') || lower.includes('good')) {
      // Playful friendly pop-chirp
      this.playTone(493.88, 659.25, 0.09, 'sine', 0.19, 0);
      this.playTone(659.25, 987.77, 0.14, 'triangle', 0.2, 0.09);
    } else if (lower.includes('oops') || lower.includes('sorry')) {
      // Playful cartoon wah-wah dip
      this.playTone(440, 349.23, 0.12, 'triangle', 0.2, 0);
      this.playTone(349.23, 246.94, 0.2, 'sawtooth', 0.15, 0.12);
    } else if (lower.includes('go') || lower.includes('fire')) {
      // Stadium charge fanfare
      this.playTone(523.25, 523.25, 0.08, 'triangle', 0.2, 0);
      this.playTone(659.25, 659.25, 0.08, 'triangle', 0.2, 0.09);
      this.playTone(783.99, 783.99, 0.08, 'triangle', 0.2, 0.18);
      this.playTone(1046.5, 1046.5, 0.22, 'triangle', 0.24, 0.27);
    } else {
      this.playTone(660, 880, 0.12, 'triangle', 0.2, 0);
    }
  }

  public playJump(): void {
    this.playTone(195, 420, 0.11, 'sine', 0.15);
  }

  public playDash(): void {
    this.playTone(280, 105, 0.12, 'sawtooth', 0.14);
    this.playNoiseBurst(0.1, 1100, 1.5, 0.1, 0, 'bandpass');
  }

  public playNetCord(): void {
    this.playTone(160, 88, 0.12, 'square', 0.15);
    this.playNoiseBurst(0.08, 950, 2.2, 0.12, 0, 'bandpass');
  }

  public playScore(wonPoint: boolean): void {
    if (wonPoint) {
      this.playTone(523.25, 523.25, 0.1, 'triangle', 0.18, 0.06);
      this.playTone(659.25, 659.25, 0.12, 'triangle', 0.2, 0.14);
      this.playTone(783.99, 783.99, 0.2, 'triangle', 0.22, 0.22);
      if (this.ambienceEnabled) {
        this.playNoiseBurst(0.4, 880, 0.7, 0.12, 0.14, 'lowpass');
      }
    } else {
      this.playTone(329.63, 246.94, 0.18, 'sine', 0.15, 0.08);
    }
  }

  public playCrateTick(step: number): void {
    this.playTone(340 + step * 55, 420 + step * 60, 0.06, 'triangle', 0.15);
  }

  public playCrateOpen(isHighRarity: boolean): void {
    this.playTone(440, 880, 0.18, 'triangle', 0.24, 0);
    this.playTone(659, 987, 0.22, 'sine', 0.22, 0.12);
    if (isHighRarity) {
      this.playTone(1046, 1567, 0.34, 'triangle', 0.25, 0.24);
    }
  }

  public playVictory(won: boolean): void {
    if (won) {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        this.playTone(f, f, 0.24, 'triangle', 0.22, 0.18 + idx * 0.11);
      });
      if (this.ambienceEnabled) {
        this.playNoiseBurst(0.75, 960, 0.6, 0.16, 0.22, 'lowpass');
      }
    } else {
      [392, 349.23, 311.13].forEach((f, idx) => {
        this.playTone(f, f * 0.92, 0.24, 'sine', 0.18, 0.18 + idx * 0.14);
      });
    }
  }
}

export const soundFx = new SoundEngine();
