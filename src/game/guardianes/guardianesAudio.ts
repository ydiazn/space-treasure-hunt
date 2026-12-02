// =========================================================================
// GUARDIANES DEL REINO — FANTASY WEB AUDIO SYNTHESIS ENGINE
// Crisp, responsive sound effects with zero external asset dependency.
// =========================================================================

class GuardianesAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastPlayed: Record<string, number> = {};

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public setMuted(m: boolean): void {
    this.muted = m;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private canPlay(key: string, minGapMs: number): boolean {
    const now = performance.now();
    if (now - (this.lastPlayed[key] ?? 0) < minGapMs) return false;
    this.lastPlayed[key] = now;
    return true;
  }

  private playNoise(duration: number, filterFreq: number, gainPeak: number, filterType: BiquadFilterType = 'bandpass'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    const t = ctx.currentTime;
    gain.gain.setValueAtTime(gainPeak, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t);
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + duration);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(gainPeak, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  public playSwordSlash(): void {
    if (!this.canPlay('slash', 85)) return;
    this.playNoise(0.11, 1400, 0.16, 'highpass');
    this.playTone(340, 110, 0.1, 'triangle', 0.12);
  }

  public playBowShot(): void {
    if (!this.canPlay('bow', 85)) return;
    this.playTone(580, 220, 0.09, 'triangle', 0.13);
    this.playNoise(0.06, 2600, 0.08, 'bandpass');
  }

  public playMagicCast(): void {
    if (!this.canPlay('magic', 95)) return;
    this.playTone(420, 880, 0.16, 'sine', 0.11);
    this.playTone(630, 1240, 0.14, 'triangle', 0.07, 0.03);
  }

  public playFireballBoom(): void {
    if (!this.canPlay('boom', 110)) return;
    this.playNoise(0.32, 260, 0.28, 'lowpass');
    this.playTone(135, 36, 0.28, 'sawtooth', 0.16);
  }

  public playFrostNova(): void {
    if (!this.canPlay('frost', 140)) return;
    this.playTone(1280, 640, 0.22, 'sine', 0.12);
    this.playTone(1760, 960, 0.18, 'triangle', 0.09, 0.04);
    this.playNoise(0.18, 3400, 0.1, 'highpass');
  }

  public playHeal(): void {
    if (!this.canPlay('heal', 160)) return;
    this.playTone(523.25, 659.25, 0.18, 'sine', 0.11, 0);
    this.playTone(659.25, 783.99, 0.2, 'sine', 0.11, 0.07);
    this.playTone(783.99, 1046.5, 0.24, 'triangle', 0.09, 0.14);
  }

  public playHit(isCrit = false): void {
    if (!this.canPlay('hit', 55)) return;
    if (isCrit) {
      this.playTone(460, 160, 0.13, 'sawtooth', 0.16);
      this.playNoise(0.09, 1800, 0.18, 'bandpass');
    } else {
      this.playTone(220, 95, 0.08, 'square', 0.08);
    }
  }

  public playCoin(): void {
    if (!this.canPlay('coin', 50)) return;
    this.playTone(987.77, 1318.5, 0.11, 'sine', 0.1);
  }

  public playRecruit(): void {
    if (!this.canPlay('recruit', 150)) return;
    this.playTone(392, 523.25, 0.14, 'triangle', 0.12, 0);
    this.playTone(523.25, 659.25, 0.18, 'triangle', 0.12, 0.09);
  }

  public playCampCapture(): void {
    if (!this.canPlay('camp', 300)) return;
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.01, 0.22, 'triangle', 0.14, idx * 0.08);
    });
  }

  public playLevelUp(): void {
    if (!this.canPlay('lvl', 300)) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.02, 0.24, 'sine', 0.13, idx * 0.075);
    });
  }

  public playBossRoar(): void {
    if (!this.canPlay('roar', 400)) return;
    this.playTone(140, 52, 0.55, 'sawtooth', 0.2);
    this.playNoise(0.45, 320, 0.22, 'lowpass');
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.28, 'triangle', 0.15, idx * 0.1);
    });
  }

  public playDefeat(): void {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 0.96, 0.3, 'sawtooth', 0.1, idx * 0.14);
    });
  }
}

export const guardianesAudio = new GuardianesAudioEngine();
