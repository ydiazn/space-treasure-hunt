/**
 * Web Audio API Sound Synthesizer for TGS-001
 * Provides gentle, pleasant audio cues without needing external sound assets.
 */
export type WcWeaponSoundKind =
  | 'rifle'
  | 'smg'
  | 'autocannon'
  | 'tank'
  | 'artillery'
  | 'rocket'
  | 'naval'
  | 'torpedo'
  | 'airstrike'
  | 'missile'
  | 'nuke';

type WcSampleKey =
  | 'rifle'
  | 'smg'
  | 'autocannon'
  | 'tank'
  | 'artillery'
  | 'rocket'
  | 'naval'
  | 'torpedo'
  | 'airstrike'
  | 'missile'
  | 'nuke_drop'
  | 'impact_bullet'
  | 'impact_shell'
  | 'impact_water'
  | 'impact_kill'
  | 'impact_nuke';

const WC_REAL_SAMPLE_URLS: Record<WcSampleKey, string> = {
  rifle: '/sounds/wc/rifle.mp3',
  smg: '/sounds/wc/smg.mp3',
  autocannon: '/sounds/wc/autocannon.mp3',
  tank: '/sounds/wc/tank.mp3',
  artillery: '/sounds/wc/artillery.mp3',
  rocket: '/sounds/wc/rocket.mp3',
  naval: '/sounds/wc/naval.mp3',
  torpedo: '/sounds/wc/torpedo.mp3',
  airstrike: '/sounds/wc/airstrike.mp3',
  missile: '/sounds/wc/missile.mp3',
  nuke_drop: '/sounds/wc/nuke_drop.mp3',
  impact_bullet: '/sounds/wc/impact_bullet.mp3',
  impact_shell: '/sounds/wc/impact_shell.mp3',
  impact_water: '/sounds/wc/impact_water.mp3',
  impact_kill: '/sounds/wc/impact_kill.mp3',
  impact_nuke: '/sounds/wc/impact_nuke.mp3',
};

export class SoundSystem {
  private static instance: SoundSystem;
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private wcRawCache: Map<WcSampleKey, ArrayBuffer> = new Map();
  private wcBufferCache: Map<WcSampleKey, AudioBuffer> = new Map();
  private wcPreloadStarted: boolean = false;
  private wcDecodingKeys: Set<WcSampleKey> = new Set();
  private muted: boolean = false;
  private bgmPlaying: boolean = false;
  private bgmInterval: number | null = null;
  private currentStep: number = 0;
  private bgmVolume: number = 0.15;

  private constructor() {}

  public static getInstance(): SoundSystem {
    if (!SoundSystem.instance) {
      SoundSystem.instance = new SoundSystem();
    }
    return SoundSystem.instance;
  }

  private initCtx(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    if (this.ctx && this.wcRawCache.size > this.wcBufferCache.size) {
      this.decodePendingWcSamples();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted && this.bgmPlaying) {
      this.pauseBGM();
    } else if (!muted && !this.bgmPlaying && this.bgmInterval !== null) {
      this.resumeBGM();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  // --- BACKGROUND MUSIC DISABLED ---
  public startJumperBGM(): void {
    // Background music removed per user request
    return;
  }

  public stopJumperBGM(): void {
    this.bgmPlaying = false;
    if (this.bgmInterval !== null) {
      clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
    this.currentStep = 0;
  }

  // Aliases for compatibility
  public startSupernovaBGM(): void { this.startJumperBGM(); }
  public stopSupernovaBGM(): void { this.stopJumperBGM(); }
  public toggleSupernovaBGM(): boolean { return this.toggleJumperBGM(); }

  public pauseBGM(): void {
    if (this.bgmInterval !== null) {
      clearInterval(this.bgmInterval);
    }
  }

  public resumeBGM(): void {
    if (this.muted) return;
    this.bgmPlaying = true;
    const stepDurationMs = 100;
    if (this.bgmInterval) clearInterval(this.bgmInterval);
    this.bgmInterval = window.setInterval(() => {
      this.playJumperStep();
    }, stepDurationMs);
  }

  public toggleJumperBGM(): boolean {
    if (this.bgmPlaying) {
      this.stopJumperBGM();
      return false;
    } else {
      this.startJumperBGM();
      return true;
    }
  }

  public isBGMPlaying(): boolean {
    return this.bgmPlaying;
  }

  private playJumperStep(): void {
    if (this.muted || !this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const step = this.currentStep % 64;
    const now = this.ctx.currentTime;
    const dur = 0.088; // 16th note gate

    // 1. FAST BASS & CHORD ARPEGGIOS (Triangle wave bouncy Waterflame Arp)
    // D Major -> A Major -> B Minor -> G Major
    const jumperArp = [
      // D Major
      587.33, 739.99, 880.0, 1174.66, 880.0, 739.99, 587.33, 440.0,
      587.33, 739.99, 880.0, 1174.66, 880.0, 739.99, 587.33, 440.0,
      // A Major
      554.37, 659.25, 880.0, 1108.73, 880.0, 659.25, 554.37, 440.0,
      554.37, 659.25, 880.0, 1108.73, 880.0, 659.25, 554.37, 440.0,
      // B Minor
      493.88, 587.33, 739.99, 987.77, 739.99, 587.33, 493.88, 369.99,
      493.88, 587.33, 739.99, 987.77, 739.99, 587.33, 493.88, 369.99,
      // G Major
      392.00, 493.88, 587.33, 783.99, 587.33, 493.88, 392.00, 293.66,
      392.00, 493.88, 587.33, 783.99, 880.0, 987.77, 1108.73, 1174.66
    ];

    const arpFreq = jumperArp[step];
    if (arpFreq) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(arpFreq, now);

      gain.gain.setValueAtTime(this.bgmVolume * 0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur);
    }

    // 2. MAIN ICONIC JUMPER LEAD MELODY (Square wave Synth Lead)
    const jumperLead = [
      // Phrase 1: Intro Hook
      587.33, 0, 739.99, 880.0, 1174.66, 1108.73, 987.77, 880.0,
      739.99, 587.33, 739.99, 880.0, 1174.66, 1108.73, 987.77, 880.0,
      // Phrase 2: The Bouncy Jumper Melody
      587.33, 587.33, 659.25, 739.99, 880.0, 880.0, 739.99, 587.33,
      493.88, 493.88, 587.33, 659.25, 739.99, 739.99, 659.25, 587.33,
      // Phrase 3: High Climax Jump
      739.99, 739.99, 880.0, 1174.66, 1108.73, 1108.73, 880.0, 659.25,
      1174.66, 1174.66, 1479.98, 1318.51, 1174.66, 1108.73, 987.77, 880.0,
      // Phrase 4: Signature Descending Waterflame Run
      1174.66, 1108.73, 987.77, 880.0, 783.99, 739.99, 659.25, 587.33,
      659.25, 739.99, 880.0, 1174.66, 1479.98, 1318.51, 1174.66, 880.0
    ];

    const leadFreq = jumperLead[step];
    if (leadFreq && leadFreq > 0) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(leadFreq, now);

      gain.gain.setValueAtTime(this.bgmVolume * 0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur * 1.15);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur * 1.15);
    }

    // 3. LOW BASS (Sawtooth Sub Bass)
    const subBassFreqs = [
      146.83, 146.83, 146.83, 146.83, // D
      110.00, 110.00, 110.00, 110.00, // A
      123.47, 123.47, 123.47, 123.47, // B
      98.00,  98.00,  98.00,  110.00  // G -> A
    ];
    const subBass = subBassFreqs[Math.floor(step / 4)];
    if (subBass && step % 2 === 0) {
      const bassOsc = this.ctx.createOscillator();
      const bassGain = this.ctx.createGain();
      bassOsc.type = 'sawtooth';
      bassOsc.frequency.setValueAtTime(subBass / 2, now); // Low Octave

      bassGain.gain.setValueAtTime(this.bgmVolume * 0.4, now);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + dur * 1.8);

      bassOsc.connect(bassGain);
      bassGain.connect(this.ctx.destination);
      bassOsc.start(now);
      bassOsc.stop(now + dur * 1.8);
    }

    // 4. CHIPTUNE BEAT (Kick, Snare, Open/Closed Hats)
    const isKick = step % 4 === 0;
    const isSnare = step % 8 === 4;
    const isHat = step % 2 === 1;

    if (isKick) {
      const kickOsc = this.ctx.createOscillator();
      const kickGain = this.ctx.createGain();
      kickOsc.type = 'sine';
      kickOsc.frequency.setValueAtTime(160, now);
      kickOsc.frequency.exponentialRampToValueAtTime(38, now + 0.08);

      kickGain.gain.setValueAtTime(this.bgmVolume * 0.85, now);
      kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      kickOsc.connect(kickGain);
      kickGain.connect(this.ctx.destination);
      kickOsc.start(now);
      kickOsc.stop(now + 0.08);
    }

    if (isSnare) {
      const bufferSize = this.ctx.sampleRate * 0.06;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const snareGain = this.ctx.createGain();
      snareGain.gain.setValueAtTime(this.bgmVolume * 0.45, now);
      snareGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

      noise.connect(snareGain);
      snareGain.connect(this.ctx.destination);
      noise.start(now);
    } else if (isHat) {
      const hatOsc = this.ctx.createOscillator();
      const hatGain = this.ctx.createGain();
      hatOsc.type = 'triangle';
      hatOsc.frequency.setValueAtTime(7000, now);

      hatGain.gain.setValueAtTime(this.bgmVolume * 0.18, now);
      hatGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

      hatOsc.connect(hatGain);
      hatGain.connect(this.ctx.destination);
      hatOsc.start(now);
      hatOsc.stop(now + 0.03);
    }

    this.currentStep++;
  }

  public playTargetFound(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    
    // Major triad chime (C5 -> E5 -> G5)
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);

      gain.gain.setValueAtTime(0.2, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.3);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.3);
    });
  }

  public playIncorrectClick(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.15);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playTrialComplete(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    
    // Arpeggio fanfare (C5 -> G5 -> C6)
    [523.25, 783.99, 1046.5].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.1);

      gain.gain.setValueAtTime(0.25, now + idx * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.4);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now + idx * 0.1);
      osc.stop(now + idx * 0.1 + 0.4);
    });
  }

  public playButtonClick(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.05);

    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playRocketLaunch(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;

    // Deep low frequency rumble + rising pitch WHOOSH
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(50, now);
    osc.frequency.exponentialRampToValueAtTime(350, now + 2.0);

    gain.gain.setValueAtTime(0.25, now);
    gain.gain.linearRampToValueAtTime(0.35, now + 1.2);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 2.2);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 2.2);

    // Arpeggio fanfare
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      if (!this.ctx) return;
      const chimeOsc = this.ctx.createOscillator();
      const chimeGain = this.ctx.createGain();

      chimeOsc.type = 'sine';
      chimeOsc.frequency.setValueAtTime(freq, now + 0.3 + idx * 0.12);

      chimeGain.gain.setValueAtTime(0.2, now + 0.3 + idx * 0.12);
      chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3 + idx * 0.12 + 0.5);

      chimeOsc.connect(chimeGain);
      chimeGain.connect(this.ctx.destination);

      chimeOsc.start(now + 0.3 + idx * 0.12);
      chimeOsc.stop(now + 0.3 + idx * 0.12 + 0.5);
    });
  }

  public playLaserShot(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.15);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playDisintegrateSound(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;

    // Descending frequency rustle/whoosh as monster turns to ash
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.6);

    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.6);
  }

  // --- RETRO 90S GALAGA / XGALAGA SYNTHESIZERS ---
  public playGalagaLaser(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1760, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.08);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playGalagaExplosion(large: boolean = false): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = large ? 0.35 : 0.18;

    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(large ? 400 : 800, now);
    filter.frequency.linearRampToValueAtTime(60, now + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(large ? 0.4 : 0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    noise.start(now);
  }

  public playGalagaDive(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(650, now);
    osc.frequency.linearRampToValueAtTime(320, now + 0.25);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playGalagaTractorBeam(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.linearRampToValueAtTime(900, now + 0.1);
    osc.frequency.linearRampToValueAtTime(300, now + 0.2);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playGalagaPowerup(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    [440, 554.37, 659.25, 880, 1108.73].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + i * 0.05);

      gain.gain.setValueAtTime(0.15, now + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.1);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.1);
    });
  }

  public playGalagaBossAlarm(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(800, now);
    osc.frequency.linearRampToValueAtTime(300, now + 0.15);
    osc.frequency.linearRampToValueAtTime(800, now + 0.3);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  // --- RETRO 90S ARKANOID / DX-BALL SYNTHESIZERS ---
  public playArkanoidPaddleHit(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.09);

    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playArkanoidBrickHit(pitchMultiplier: number = 1.0): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    const baseFreq = 520 * Math.max(0.6, Math.min(2.5, pitchMultiplier));
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, now + 0.06);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playArkanoidLaser(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.07);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playArkanoidPowerUp(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.04);

      gain.gain.setValueAtTime(0.18, now + i * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.09);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.04);
      osc.stop(now + i * 0.04 + 0.09);
    });
  }

  public playArkanoidStageClear(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    [523.25, 659.25, 783.99, 1046.50, 1318.51].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);

      gain.gain.setValueAtTime(0.18, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.18);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.18);
    });
  }

  public playArkanoidGameOver(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    [440, 392, 349.23, 329.63, 261.63].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + i * 0.12);

      gain.gain.setValueAtTime(0.2, now + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.22);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.22);
    });
  }

  public playArkanoidVictory(): void {
    this.playArkanoidStageClear();
  }

  // Neon Cyber Pac-Man 90s Audio Synthesizers
  public playPacDot(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(330, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.05);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playPacPowerPellet(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    [440, 554.37, 659.25, 880].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);

      gain.gain.setValueAtTime(0.12, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.1);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.1);
    });
  }

  public playPacEatGhost(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(200, now);
    osc.frequency.linearRampToValueAtTime(800, now + 0.15);
    osc.frequency.linearRampToValueAtTime(1200, now + 0.3);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.35);
  }

  public playPacFruit(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    [587.33, 880, 1174.66].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);

      gain.gain.setValueAtTime(0.18, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.15);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.15);
    });
  }

  public playPacDeath(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const notes = [600, 560, 520, 480, 440, 400, 360, 320, 280, 240, 200, 150];
    notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.05);

      gain.gain.setValueAtTime(0.18, now + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.07);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.07);
    });
  }

  public playPacIntro(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const melody = [
      { f: 493.88, d: 0.12 }, // B4
      { f: 987.77, d: 0.12 }, // B5
      { f: 739.99, d: 0.12 }, // F#5
      { f: 622.25, d: 0.12 }, // D#5
      { f: 987.77, d: 0.12 }, // B5
      { f: 739.99, d: 0.18 }, // F#5
      { f: 622.25, d: 0.24 }, // D#5
    ];

    let t = now;
    melody.forEach((note) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(note.f, t);

      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + note.d);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + note.d);
      t += note.d + 0.02;
    });
  }

  // Neon Dash 90s Audio Synthesizers (Enhanced Layered Arcade Synths)
  public playDashJump(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(820, now + 0.11);

    sub.type = 'sine';
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(360, now + 0.09);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    sub.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    sub.start(now);
    osc.stop(now + 0.14);
    sub.stop(now + 0.14);
  }

  public playDashLand(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.065);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playDashPad(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    [280, 420, 560].forEach((baseFreq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(baseFreq, now + i * 0.015);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 3.0, now + 0.23);

      gain.gain.setValueAtTime(0.13, now + i * 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.015);
      osc.stop(now + 0.25);
    });
  }

  public playDashBounce(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.14);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(330, now);
    osc2.frequency.exponentialRampToValueAtTime(1020, now + 0.16);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.18);
    osc2.stop(now + 0.18);
  }

  public playDashPortal(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    [320, 480, 640].forEach((startFreq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx === 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(startFreq, now + idx * 0.02);
      osc.frequency.exponentialRampToValueAtTime(startFreq * 2.35, now + 0.28);

      gain.gain.setValueAtTime(0.13, now + idx * 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.02);
      osc.stop(now + 0.3);
    });
  }

  public playDashOrb(highPower: boolean = false): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const freqs = highPower ? [659.25, 987.77, 1318.51] : [587.33, 880];
    freqs.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.025);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.55, now + 0.17);

      gain.gain.setValueAtTime(0.14, now + idx * 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.025);
      osc.stop(now + 0.2);
    });
  }

  public playDashShatter(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    [1200, 1680, 2100].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.02);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + 0.16);
      gain.gain.setValueAtTime(0.13, now + idx * 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.02);
      osc.stop(now + 0.18);
    });
  }

  public playDashStar(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const notes = [659.25, 830.61, 987.77, 1318.51, 1661.22];
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.042);

      gain.gain.setValueAtTime(0.15, now + idx * 0.042);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.042 + 0.2);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.042);
      osc.stop(now + idx * 0.042 + 0.2);
    });
  }

  public playDashSpeedBoost(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.22);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(380, now);
    osc2.frequency.exponentialRampToValueAtTime(1560, now + 0.22);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.26);
    osc2.stop(now + 0.26);
  }

  public playDashSlow(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.26);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playDashGravity(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    [440, 293.66].forEach((startFreq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, now + idx * 0.04);
      osc.frequency.exponentialRampToValueAtTime(startFreq * 1.65, now + idx * 0.04 + 0.14);

      gain.gain.setValueAtTime(0.15, now + idx * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.16);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.04);
      osc.stop(now + idx * 0.04 + 0.16);
    });
  }

  public playDashUfo(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.09);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playDashMilestone(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    [523.25, 783.99, 1046.5].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.05);
      gain.gain.setValueAtTime(0.1, now + idx * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.15);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.05);
      osc.stop(now + idx * 0.05 + 0.15);
    });
  }

  public playDashDeath(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.36);

    sub.type = 'triangle';
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(30, now + 0.34);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

    osc.connect(gain);
    sub.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    sub.start(now);
    osc.stop(now + 0.4);
    sub.stop(now + 0.4);

    const bufferSize = Math.floor(this.ctx.sampleRate * 0.22);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.065));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.2, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    noise.connect(nGain);
    nGain.connect(this.ctx.destination);
    noise.start(now);
  }

  public playDashWin(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const harmony = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.085);

      harmony.type = 'sine';
      harmony.frequency.setValueAtTime(freq * 0.5, now + idx * 0.085);

      gain.gain.setValueAtTime(0.18, now + idx * 0.085);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.085 + 0.34);

      osc.connect(gain);
      harmony.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.085);
      harmony.start(now + idx * 0.085);
      osc.stop(now + idx * 0.085 + 0.34);
      harmony.stop(now + idx * 0.085 + 0.34);
    });
  }

  // Road Fighter 90s Audio Synthesizers
  public playRoadEngine(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.linearRampToValueAtTime(160, now + 0.1);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playRoadCrash(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const bufferSize = this.ctx.sampleRate * 0.3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.1));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    noise.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
  }

  public playRoadFuel(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.15);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playRoadBoost(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(200, now);
    osc.frequency.exponentialRampToValueAtTime(900, now + 0.3);

    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playRoadWin(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + i * 0.12);

      gain.gain.setValueAtTime(0.2, now + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.25);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.25);
    });
  }

  public playAchievementUnlock(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const fanfare = [523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((freq, i) => {
      if (!this.ctx) return;
      const start = now + i * 0.085;
      const dur = i === fanfare.length - 1 ? 0.55 : 0.24;

      const osc = this.ctx.createOscillator();
      const harm = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      harm.type = 'sine';
      harm.frequency.setValueAtTime(freq * 2, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);

      osc.connect(gain);
      harm.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      harm.start(start);
      osc.stop(start + dur);
      harm.stop(start + dur);
    });
  }

  // ==================== STICKMAN DUELIST SFX ====================

  public playStickSwing(heavy: boolean = false): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = heavy ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(heavy ? 220 : 420, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 85 : 150, now + (heavy ? 0.16 : 0.1));

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.17 : 0.11));

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + (heavy ? 0.18 : 0.12));
  }

  public playStickClash(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const freqs = [1180, 1740, 2420];
    freqs.forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.85, now + 0.18);

      gain.gain.setValueAtTime(0.13 / (idx + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
    });
  }

  public playStickHit(heavy: boolean = false): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(heavy ? 160 : 240, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + (heavy ? 0.18 : 0.11));

    gain.gain.setValueAtTime(heavy ? 0.28 : 0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.19 : 0.12));

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + (heavy ? 0.2 : 0.13));
  }

  public playStickSpecial(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.18);
    osc2.frequency.setValueAtTime(640, now);
    osc2.frequency.exponentialRampToValueAtTime(1420, now + 0.18);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.25);
    osc2.stop(now + 0.25);
  }

  public playStickKO(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.45);

    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  public playStickWin(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const start = now + i * 0.08;
      const dur = i === notes.length - 1 ? 0.45 : 0.18;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.18, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + dur);
    });
  }

  public playStickCoin(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [987.77, 1318.51];
    notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const start = now + i * 0.055;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.11, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.15);
    });
  }

  public playStickUpgrade(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const start = now + i * 0.065;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.16, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.23);
    });
  }

  // ==================== CORE DEFENSE STRATEGY SFX ====================

  public playCoreBuild(upgrade: boolean = false): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = upgrade ? [440, 587.33, 880] : [330, 493.88, 659.25];
    notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const start = now + i * 0.045;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.14, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.15);
    });
  }

  public playCoreLaser(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1120, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playCoreCannon(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.09);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playCoreElectric(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.linearRampToValueAtTime(1480, now + 0.04);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.11);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.115);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playCoreIce(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1480, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.12);
    gain.gain.setValueAtTime(0.085, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.135);
  }

  public playCoreMissile(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.14);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playCoreEmp(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1100, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.42);
    sub.type = 'sine';
    sub.frequency.setValueAtTime(220, now);
    sub.frequency.exponentialRampToValueAtTime(45, now + 0.42);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    osc.connect(gain);
    sub.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    sub.start(now);
    osc.stop(now + 0.45);
    sub.stop(now + 0.45);
  }

  public playCoreShield(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [392, 523.25, 783.99].forEach((freq, i) => {
      if (!this.ctx) return;
      const start = now + i * 0.05;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.15, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  public playCoreWaveStart(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [330, 440, 659.25].forEach((freq, i) => {
      if (!this.ctx) return;
      const start = now + i * 0.075;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.14, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  }

  // --- WORLD CONQUEROR MILITARY GUNFIRE, CANNON & COMBAT AUDIO SYNTHESIZERS ---
  private getNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === this.ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(this.ctx.sampleRate * 1.6);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  private triggerNoiseBurst(
    startTime: number,
    duration: number,
    volume: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    q = 1.0
  ): void {
    if (!this.ctx) return;
    const buf = this.getNoiseBuffer();
    if (!buf) return;

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, startTime);
    filter.frequency.setValueAtTime(Math.max(20, freqStart), startTime);
    if (freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + duration);
    }

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + Math.min(0.008, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    const maxOffset = Math.max(0, buf.duration - duration - 0.02);
    const offset = maxOffset > 0 ? Math.random() * maxOffset : 0;
    src.start(startTime, offset, duration + 0.01);
  }

  private triggerPunchOsc(
    startTime: number,
    duration: number,
    volume: number,
    type: OscillatorType,
    freqStart: number,
    freqEnd: number
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(18, freqStart), startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(18, freqEnd), startTime + duration);

    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }

  public preloadWcSamples(): void {
    if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
    if (this.wcPreloadStarted) {
      if (this.ctx) this.decodePendingWcSamples();
      return;
    }
    this.wcPreloadStarted = true;
    const keys = Object.keys(WC_REAL_SAMPLE_URLS) as WcSampleKey[];
    for (const key of keys) {
      fetch(WC_REAL_SAMPLE_URLS[key])
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((raw) => {
          if (!raw) return;
          this.wcRawCache.set(key, raw);
          if (this.ctx) {
            this.decodeWcSample(key, raw);
          }
        })
        .catch(() => {
          // Graceful fallback to synth if offline/blocked
        });
    }
  }

  private decodePendingWcSamples(): void {
    if (!this.ctx) return;
    this.wcRawCache.forEach((raw, key) => {
      if (!this.wcBufferCache.has(key) && !this.wcDecodingKeys.has(key)) {
        this.decodeWcSample(key, raw);
      }
    });
  }

  private decodeWcSample(key: WcSampleKey, raw: ArrayBuffer): void {
    if (!this.ctx || this.wcBufferCache.has(key) || this.wcDecodingKeys.has(key)) return;
    this.wcDecodingKeys.add(key);
    // Slice a copy because decodeAudioData detaches the ArrayBuffer
    const copy = raw.slice(0);
    this.ctx
      .decodeAudioData(copy)
      .then((decoded) => {
        this.wcBufferCache.set(key, decoded);
      })
      .catch(() => {
        // Ignore decode failure; synth fallback remains active
      })
      .finally(() => {
        this.wcDecodingKeys.delete(key);
      });
  }

  private playRealWcSample(
    key: WcSampleKey,
    startTime: number,
    volume: number,
    playbackRate = 1.0,
    maxDurSec?: number
  ): boolean {
    if (!this.ctx) return false;
    const buf = this.wcBufferCache.get(key);
    if (!buf) {
      if (!this.wcPreloadStarted) {
        this.preloadWcSamples();
      } else {
        const raw = this.wcRawCache.get(key);
        if (raw) this.decodeWcSample(key, raw);
      }
      return false;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const jitter = 0.96 + Math.random() * 0.08;
    src.playbackRate.setValueAtTime(playbackRate * jitter, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);

    src.connect(gain);
    gain.connect(this.ctx.destination);

    if (maxDurSec && maxDurSec < buf.duration) {
      gain.gain.setValueAtTime(volume, startTime + Math.max(0.02, maxDurSec - 0.12));
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + maxDurSec);
      src.start(startTime, 0, maxDurSec + 0.02);
    } else {
      src.start(startTime);
    }
    return true;
  }

  public playWcWeaponFire(kind: WcWeaponSoundKind, delaySec = 0): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;
    if (!this.wcPreloadStarted) this.preloadWcSamples();

    const t0 = this.ctx.currentTime + Math.max(0, delaySec);

    // 1. Primary path: authentic real recorded military gunfire & weapon audio samples!
    if (kind === 'rifle') {
      if (this.playRealWcSample('rifle', t0, 0.56, 1.04, 0.42)) {
        this.playRealWcSample('rifle', t0 + 0.1, 0.48, 0.98, 0.48);
        return;
      }
    } else if (kind === 'smg') {
      if (this.playRealWcSample('smg', t0, 0.62, 1.02)) return;
    } else if (kind === 'autocannon') {
      if (this.playRealWcSample('autocannon', t0, 0.52, 1.05, 0.48)) {
        this.playRealWcSample('autocannon', t0 + 0.12, 0.44, 0.96, 0.52);
        return;
      }
    } else if (kind === 'tank') {
      if (this.playRealWcSample('tank', t0, 0.68, 0.96)) return;
    } else if (kind === 'artillery') {
      if (this.playRealWcSample('artillery', t0, 0.72, 0.98)) return;
    } else if (kind === 'rocket') {
      if (this.playRealWcSample('rocket', t0, 0.52, 1.04, 0.72)) {
        this.playRealWcSample('rocket', t0 + 0.09, 0.44, 1.12, 0.72);
        this.playRealWcSample('rocket', t0 + 0.18, 0.4, 0.96, 0.8);
        return;
      }
    } else if (kind === 'naval') {
      if (this.playRealWcSample('naval', t0, 0.66, 0.92)) {
        this.playRealWcSample('naval', t0 + 0.12, 0.54, 0.86);
        return;
      }
    } else if (kind === 'torpedo') {
      if (this.playRealWcSample('torpedo', t0, 0.58, 1.0)) return;
    } else if (kind === 'airstrike') {
      if (this.playRealWcSample('airstrike', t0, 0.68, 1.04)) return;
    } else if (kind === 'missile') {
      if (this.playRealWcSample('missile', t0, 0.62, 1.05)) return;
    } else if (kind === 'nuke') {
      const playedDrop = this.playRealWcSample('nuke_drop', t0, 0.62, 1.0, 0.85);
      const playedBoom = this.playRealWcSample('impact_nuke', t0 + 0.62, 0.88, 0.92);
      if (playedDrop || playedBoom) {
        if (!playedBoom) this.playWcImpact('nuke', delaySec + 0.62);
        return;
      }
    }

    // 2. Fallback synth only if real MP3 samples are still decoding on the first click
    if (kind === 'rifle') {
      for (let i = 0; i < 3; i++) {
        const st = t0 + i * 0.072;
        this.triggerNoiseBurst(st, 0.068, 0.24, 'bandpass', 2200, 620, 0.9);
        this.triggerNoiseBurst(st, 0.032, 0.16, 'highpass', 2800, 1400, 0.7);
        this.triggerPunchOsc(st, 0.055, 0.18, 'triangle', 220, 62);
      }
    } else if (kind === 'smg') {
      for (let i = 0; i < 5; i++) {
        const st = t0 + i * 0.048;
        this.triggerNoiseBurst(st, 0.048, 0.21, 'bandpass', 2600, 820, 1.1);
        this.triggerPunchOsc(st, 0.038, 0.14, 'triangle', 260, 78);
      }
    } else if (kind === 'autocannon') {
      for (let i = 0; i < 2; i++) {
        const st = t0 + i * 0.088;
        this.triggerNoiseBurst(st, 0.11, 0.29, 'bandpass', 1150, 260, 0.8);
        this.triggerPunchOsc(st, 0.095, 0.24, 'sawtooth', 240, 56);
      }
    } else if (kind === 'tank') {
      this.triggerNoiseBurst(t0, 0.045, 0.26, 'highpass', 1800, 700, 0.7);
      this.triggerNoiseBurst(t0, 0.34, 0.42, 'lowpass', 780, 75, 0.9);
      this.triggerPunchOsc(t0, 0.24, 0.36, 'sine', 148, 32);
      this.triggerPunchOsc(t0, 0.11, 0.16, 'triangle', 310, 68);
    } else if (kind === 'artillery') {
      this.triggerNoiseBurst(t0, 0.42, 0.44, 'lowpass', 540, 55, 0.8);
      this.triggerPunchOsc(t0, 0.28, 0.38, 'sine', 118, 26);
      this.triggerPunchOsc(t0 + 0.08, 0.26, 0.045, 'sine', 960, 420);
    } else if (kind === 'rocket') {
      for (let i = 0; i < 4; i++) {
        const st = t0 + i * 0.068;
        this.triggerNoiseBurst(st, 0.24, 0.24, 'bandpass', 580 + i * 90, 1850, 1.3);
        this.triggerPunchOsc(st, 0.08, 0.13, 'sawtooth', 190, 88);
      }
    } else if (kind === 'naval') {
      for (let i = 0; i < 2; i++) {
        const st = t0 + i * 0.095;
        this.triggerNoiseBurst(st, 0.46, 0.38, 'lowpass', 620, 62, 0.75);
        this.triggerPunchOsc(st, 0.3, 0.32, 'sine', 112 - i * 10, 28);
      }
    } else if (kind === 'torpedo') {
      this.triggerNoiseBurst(t0, 0.28, 0.24, 'bandpass', 420, 180, 1.4);
      this.triggerPunchOsc(t0, 0.14, 0.18, 'sine', 165, 58);
      this.triggerPunchOsc(t0 + 0.04, 0.18, 0.09, 'sine', 1180, 1140);
    } else if (kind === 'airstrike') {
      this.triggerNoiseBurst(t0, 0.36, 0.22, 'bandpass', 920, 260, 1.2);
      for (let i = 0; i < 3; i++) {
        const st = t0 + 0.05 + i * 0.055;
        this.triggerNoiseBurst(st, 0.05, 0.18, 'bandpass', 2100, 750, 1.0);
      }
    } else if (kind === 'missile') {
      this.triggerNoiseBurst(t0, 0.44, 0.34, 'bandpass', 420, 1650, 1.0);
      this.triggerPunchOsc(t0, 0.36, 0.22, 'sawtooth', 150, 340);
    } else if (kind === 'nuke') {
      this.triggerNoiseBurst(t0, 0.6, 0.18, 'lowpass', 360, 180, 0.8);
      this.triggerPunchOsc(t0 + 0.16, 0.46, 0.08, 'sine', 1050, 260);
      this.playWcImpact('nuke', delaySec + 0.62);
    }
  }

  public playWcImpact(kind: 'bullet' | 'shell' | 'water' | 'kill' | 'nuke', delaySec = 0): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;

    const t0 = this.ctx.currentTime + Math.max(0, delaySec);

    // 1. Primary path: authentic real recorded impact & explosion audio samples!
    if (kind === 'bullet') {
      if (this.playRealWcSample('impact_bullet', t0, 0.34, 1.08)) return;
    } else if (kind === 'shell') {
      if (this.playRealWcSample('impact_shell', t0, 0.56, 1.0)) return;
    } else if (kind === 'water') {
      if (this.playRealWcSample('impact_water', t0, 0.62, 1.0)) return;
    } else if (kind === 'kill') {
      if (this.playRealWcSample('impact_kill', t0, 0.7, 0.96)) return;
    } else if (kind === 'nuke') {
      if (this.playRealWcSample('impact_nuke', t0, 0.88, 0.92)) return;
    }

    // 2. Fallback synth only if sample is still loading
    if (kind === 'bullet') {
      this.triggerNoiseBurst(t0, 0.075, 0.16, 'bandpass', 1450, 380, 0.9);
      this.triggerPunchOsc(t0, 0.06, 0.12, 'triangle', 175, 65);
    } else if (kind === 'shell') {
      this.triggerNoiseBurst(t0, 0.28, 0.32, 'lowpass', 720, 68, 0.85);
      this.triggerPunchOsc(t0, 0.2, 0.26, 'sine', 120, 34);
    } else if (kind === 'water') {
      this.triggerNoiseBurst(t0, 0.34, 0.26, 'bandpass', 1200, 340, 0.7);
      this.triggerPunchOsc(t0, 0.22, 0.22, 'sine', 105, 36);
    } else if (kind === 'kill') {
      this.triggerNoiseBurst(t0, 0.48, 0.44, 'lowpass', 920, 52, 0.8);
      this.triggerPunchOsc(t0, 0.32, 0.36, 'sine', 130, 26);
      this.triggerNoiseBurst(t0 + 0.09, 0.24, 0.24, 'bandpass', 1500, 320, 0.9);
    } else if (kind === 'nuke') {
      this.triggerNoiseBurst(t0, 0.14, 0.52, 'highpass', 900, 180, 0.6);
      this.triggerNoiseBurst(t0, 1.5, 0.55, 'lowpass', 520, 40, 0.75);
      this.triggerPunchOsc(t0, 0.85, 0.5, 'sine', 92, 20);
      this.triggerPunchOsc(t0 + 0.04, 0.55, 0.28, 'sawtooth', 68, 22);
    }
  }

  public playWeatherThunder(): void {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;

    const t0 = this.ctx.currentTime + 0.08;
    // Sharp distant crack followed by deep rolling thunder
    this.triggerNoiseBurst(t0, 0.18, 0.22, 'bandpass', 950, 260, 0.75);
    this.triggerNoiseBurst(t0 + 0.06, 1.35, 0.34, 'lowpass', 360, 48, 0.8);
    this.triggerPunchOsc(t0 + 0.05, 0.65, 0.24, 'sine', 82, 24);
    this.triggerNoiseBurst(t0 + 0.42, 1.1, 0.18, 'lowpass', 240, 42, 0.9);
  }
}


