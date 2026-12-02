import { SoundSystem } from '../systems/SoundSystem';

class FutbolAudioEngine {
  private ctx: AudioContext | null = null;

  private getCtx(): AudioContext | null {
    if (SoundSystem.getInstance().isMuted()) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playWhistle(kind: 'kickoff' | 'foul' | 'fulltime' = 'kickoff'): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const pulses =
      kind === 'fulltime'
        ? [
            { start: 0, dur: 0.16 },
            { start: 0.23, dur: 0.16 },
            { start: 0.46, dur: 0.52 },
          ]
        : kind === 'foul'
        ? [{ start: 0, dur: 0.34 }]
        : [{ start: 0, dur: 0.28 }];

    pulses.forEach((p) => {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(2840, now + p.start);
      osc2.frequency.setValueAtTime(3015, now + p.start);

      // Authentic pea-whistle warble modulation
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(38, now + p.start);
      lfoGain.gain.setValueAtTime(55, now + p.start);
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);
      lfoGain.connect(osc2.frequency);

      gain.gain.setValueAtTime(0.001, now + p.start);
      gain.gain.linearRampToValueAtTime(0.095, now + p.start + 0.02);
      gain.gain.setValueAtTime(0.095, now + p.start + p.dur - 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + p.start + p.dur);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      lfo.start(now + p.start);
      osc1.start(now + p.start);
      osc2.start(now + p.start);
      lfo.stop(now + p.start + p.dur + 0.02);
      osc1.stop(now + p.start + p.dur + 0.02);
      osc2.stop(now + p.start + p.dur + 0.02);
    });
  }

  public playKick(power = 0.5): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const clamped = Math.max(0.2, Math.min(1, power));

    // Low leather thump
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(152 + clamped * 68, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.095);
    gain.gain.setValueAtTime(0.18 + clamped * 0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);

    // Crisp boot-leather transient snap
    const snapLen = Math.floor(ctx.sampleRate * 0.045);
    const snapBuf = ctx.createBuffer(1, snapLen, ctx.sampleRate);
    const data = snapBuf.getChannelData(0);
    for (let i = 0; i < snapLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / snapLen, 2.4);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = snapBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1150 + clamped * 500, now);
    bp.Q.setValueAtTime(1.2, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.07 + clamped * 0.1, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
  }

  public playBounce(intensity = 0.4): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const amp = Math.max(0.05, Math.min(0.22, intensity * 0.18));

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(86, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.065);
    gain.gain.setValueAtTime(amp, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playSave(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const len = Math.floor(ctx.sampleRate * 0.11);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playNetSwish(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const len = Math.floor(ctx.sampleRate * 0.24);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1850, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    noise.connect(hp);
    hp.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playPostHit(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    [495, 765, 1180].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.14 / (idx + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.44);
    });
  }

  public playTackle(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(840, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playCrowdReaction(kind: 'ooh' | 'cheer' | 'boo'): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = kind === 'cheer' ? 0.95 : 0.72;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    if (kind === 'ooh') {
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.linearRampToValueAtTime(780, now + dur * 0.45);
      filter.frequency.linearRampToValueAtTime(460, now + dur);
      filter.Q.setValueAtTime(1.6, now);
    } else if (kind === 'boo') {
      filter.frequency.setValueAtTime(340, now);
      filter.frequency.linearRampToValueAtTime(240, now + dur);
      filter.Q.setValueAtTime(1.1, now);
    } else {
      filter.frequency.setValueAtTime(720, now);
      filter.Q.setValueAtTime(0.85, now);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.005, now);
    gain.gain.linearRampToValueAtTime(kind === 'cheer' ? 0.14 : 0.11, now + dur * 0.28);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playGoalCheer(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const len = Math.floor(ctx.sampleRate * 1.7);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(660, now);
    filter.Q.setValueAtTime(0.75, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.01, now);
    nGain.gain.linearRampToValueAtTime(0.24, now + 0.26);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.7);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);

    // Victory stadium horn triad
    [392.0, 493.88, 587.33, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      gain.gain.setValueAtTime(0.11, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.58);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.6);
    });
  }

  private narratorVoiceEnabled = true;

  public setNarratorVoiceEnabled(enabled: boolean): void {
    this.narratorVoiceEnabled = enabled;
    if (!enabled) {
      this.stopNarratorClip();
    }
  }

  public isNarratorVoiceEnabled(): boolean {
    return this.narratorVoiceEnabled;
  }

  public stopNarratorClip(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore speech synthesis cancellation errors
      }
    }
  }

  public playNarratorTensionSting(kind: 'free_kick' | 'penalty' | 'shootout'): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Stadium tension hush swell (filtered crowd breath)
    const dur = kind === 'free_kick' ? 1.35 : 1.85;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(kind === 'free_kick' ? 410 : 320, now);
    filter.frequency.linearRampToValueAtTime(kind === 'free_kick' ? 680 : 790, now + dur * 0.72);
    filter.Q.setValueAtTime(1.5, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.004, now);
    nGain.gain.linearRampToValueAtTime(kind === 'free_kick' ? 0.08 : 0.11, now + dur * 0.45);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);

    // 2. Heartbeat sub-bass tension pulses (stronger on penalty / shootout)
    const pulseTimes = kind === 'free_kick' ? [0.05, 0.55] : [0.04, 0.46, 0.9, 1.34];
    pulseTimes.forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx % 2 === 0 ? 64 : 52, now + offset);
      osc.frequency.exponentialRampToValueAtTime(34, now + offset + 0.19);

      gain.gain.setValueAtTime(kind === 'free_kick' ? 0.09 : 0.13, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.21);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.22);
    });

    // 3. TV Broadcast dramatic stinger chord
    const chord =
      kind === 'shootout'
        ? [293.66, 349.23, 440.0, 554.37]
        : kind === 'penalty'
        ? [261.63, 311.13, 392.0, 493.88]
        : [220.0, 293.66, 329.63];

    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.045);
      gain.gain.setValueAtTime(0.045, now + idx * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.58);
    });
  }

  public playNarratorClip(
    text: string,
    kind: 'free_kick' | 'penalty' | 'shootout'
  ): void {
    if (SoundSystem.getInstance().isMuted()) return;
    this.playNarratorTensionSting(kind);

    if (!this.narratorVoiceEnabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    try {
      const synth = window.speechSynthesis;
      synth.cancel();

      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'es-ES';
      utter.rate = kind === 'free_kick' ? 1.05 : 1.08;
      utter.pitch = kind === 'shootout' ? 1.06 : 1.02;
      utter.volume = 0.88;

      const voices = synth.getVoices();
      const esVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('es-es')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('es-mx')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('es'));
      if (esVoice) {
        utter.voice = esVoice;
      }

      synth.speak(utter);
    } catch {
      // ignore SpeechSynthesis errors on unsupported browsers
    }
  }

  public playUiClick(): void {
    SoundSystem.getInstance().playButtonClick();
  }
}

export const futbolAudio = new FutbolAudioEngine();

