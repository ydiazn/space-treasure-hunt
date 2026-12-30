export type QualityTier = 'HIGH' | 'MEDIUM' | 'LOW';
export type QualityPreference = 'AUTO' | QualityTier;

export interface DeviceCapabilities {
  isMobile: boolean;
  isTablet: boolean;
  isTouch: boolean;
  hardwareConcurrency: number;
  deviceMemoryGb: number | null;
  devicePixelRatio: number;
  supportsOffscreenCanvas: boolean;
  recommendedTier: QualityTier;
}

export interface QualityProfile {
  tier: QualityTier;
  preference: QualityPreference;
  targetFps: 60 | 30;
  minFrameIntervalMs: number;
  maxDpr: number;
  webglPixelRatio: number;
  particleScale: number;
  maxParticles: number;
  enableShadows: boolean;
  enableVolumetricLights: boolean;
  enableWeatherSplashes: boolean;
  enableOffscreenCache: boolean;
  aiUpdateIntervalMs: number;
  hudSyncIntervalSec: number;
  minimapEveryNFrames: number;
}

const STORAGE_KEY = 'arcade_hub_quality_pref_v1';

function detectDeviceCapabilities(): DeviceCapabilities {
  if (typeof window === 'undefined') {
    return {
      isMobile: false,
      isTablet: false,
      isTouch: false,
      hardwareConcurrency: 8,
      deviceMemoryGb: 8,
      devicePixelRatio: 1,
      supportsOffscreenCanvas: false,
      recommendedTier: 'HIGH',
    };
  }

  const w = window.innerWidth;
  const isTouch =
    (typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches) ||
    'ontouchstart' in window;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const uaPhone = /Android.*Mobile|iPhone|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const uaTablet = /iPad|Android(?!.*Mobile)|Tablet/i.test(ua);
  const isMobile = uaPhone || (isTouch && w <= 860) || w <= 760;
  const isTablet = !isMobile && (uaTablet || (isTouch && w <= 1180));
  const hardwareConcurrency =
    typeof navigator !== 'undefined' && typeof navigator.hardwareConcurrency === 'number'
      ? navigator.hardwareConcurrency
      : 4;
  const rawMem =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory
      : undefined;
  const deviceMemoryGb = typeof rawMem === 'number' ? rawMem : null;
  const devicePixelRatio = window.devicePixelRatio || 1;
  const supportsOffscreenCanvas = typeof OffscreenCanvas !== 'undefined';

  let recommendedTier: QualityTier = 'HIGH';
  if (
    (isMobile && (hardwareConcurrency <= 4 || (deviceMemoryGb !== null && deviceMemoryGb <= 3))) ||
    hardwareConcurrency <= 2 ||
    (deviceMemoryGb !== null && deviceMemoryGb <= 2)
  ) {
    recommendedTier = 'LOW';
  } else if (
    isMobile ||
    isTablet ||
    hardwareConcurrency <= 4 ||
    (deviceMemoryGb !== null && deviceMemoryGb <= 4)
  ) {
    recommendedTier = 'MEDIUM';
  }

  return {
    isMobile,
    isTablet,
    isTouch,
    hardwareConcurrency,
    deviceMemoryGb,
    devicePixelRatio,
    supportsOffscreenCanvas,
    recommendedTier,
  };
}

function buildProfile(
  tier: QualityTier,
  preference: QualityPreference,
  caps: DeviceCapabilities
): QualityProfile {
  const nativeDpr = caps.devicePixelRatio || 1;

  if (tier === 'LOW') {
    return {
      tier,
      preference,
      targetFps: 30,
      minFrameIntervalMs: 32,
      maxDpr: caps.isMobile ? 0.9 : 1.0,
      webglPixelRatio: caps.isMobile ? 0.72 : 0.85,
      particleScale: 0.35,
      maxParticles: 36,
      enableShadows: false,
      enableVolumetricLights: false,
      enableWeatherSplashes: false,
      enableOffscreenCache: true,
      aiUpdateIntervalMs: 110,
      hudSyncIntervalSec: 0.18,
      minimapEveryNFrames: 4,
    };
  }

  if (tier === 'MEDIUM') {
    return {
      tier,
      preference,
      targetFps: 60,
      minFrameIntervalMs: 0,
      maxDpr: caps.isMobile ? 1.0 : Math.min(nativeDpr, 1.35),
      webglPixelRatio: caps.isMobile ? 0.85 : Math.min(nativeDpr, 1.25),
      particleScale: 0.65,
      maxParticles: 84,
      enableShadows: !caps.isMobile,
      enableVolumetricLights: !caps.isMobile,
      enableWeatherSplashes: true,
      enableOffscreenCache: true,
      aiUpdateIntervalMs: 66,
      hudSyncIntervalSec: 0.12,
      minimapEveryNFrames: caps.isMobile ? 3 : 2,
    };
  }

  return {
    tier: 'HIGH',
    preference,
    targetFps: 60,
    minFrameIntervalMs: 0,
    maxDpr: caps.isMobile ? 1.25 : Math.min(nativeDpr, 1.75),
    webglPixelRatio: caps.isMobile ? 1.0 : Math.min(nativeDpr, 1.75),
    particleScale: 1.0,
    maxParticles: 160,
    enableShadows: true,
    enableVolumetricLights: true,
    enableWeatherSplashes: true,
    enableOffscreenCache: true,
    aiUpdateIntervalMs: 33,
    hudSyncIntervalSec: 0.08,
    minimapEveryNFrames: 1,
  };
}

class PerformanceManagerImpl {
  private caps: DeviceCapabilities;
  private preference: QualityPreference = 'AUTO';
  private activeTier: QualityTier;
  private profile: QualityProfile;
  private listeners = new Set<(profile: QualityProfile) => void>();
  private lowFpsStreakSec = 0;

  constructor() {
    this.caps = detectDeviceCapabilities();
    this.preference = this.loadPreference();
    this.activeTier =
      this.preference === 'AUTO' ? this.caps.recommendedTier : this.preference;
    this.profile = buildProfile(this.activeTier, this.preference, this.caps);
  }

  private loadPreference(): QualityPreference {
    if (typeof window === 'undefined') return 'AUTO';
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'AUTO' || saved === 'HIGH' || saved === 'MEDIUM' || saved === 'LOW') {
        return saved;
      }
    } catch {
      // ignore storage failure
    }
    return 'AUTO';
  }

  public getCapabilities(): DeviceCapabilities {
    return this.caps;
  }

  public getProfile(): QualityProfile {
    return this.profile;
  }

  public getPreference(): QualityPreference {
    return this.preference;
  }

  public setPreference(pref: QualityPreference): void {
    this.preference = pref;
    this.lowFpsStreakSec = 0;
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(STORAGE_KEY, pref);
      }
    } catch {
      // ignore
    }
    const nextTier = pref === 'AUTO' ? this.caps.recommendedTier : pref;
    this.activeTier = nextTier;
    this.profile = buildProfile(this.activeTier, this.preference, this.caps);
    this.notify();
  }

  /**
   * Gentle AUTO-mode safeguard: if sustained rolling FPS falls below 26 FPS
   * for >4.5 seconds on AUTO, step down one quality tier smoothly without
   * ever overriding a manual user choice.
   */
  public reportRollingFps(avgFps: number, elapsedSec: number): void {
    if (this.preference !== 'AUTO' || this.activeTier === 'LOW') return;
    if (avgFps > 0 && avgFps < 26) {
      this.lowFpsStreakSec += elapsedSec;
      if (this.lowFpsStreakSec >= 4.5) {
        this.lowFpsStreakSec = 0;
        this.activeTier = this.activeTier === 'HIGH' ? 'MEDIUM' : 'LOW';
        this.profile = buildProfile(this.activeTier, this.preference, this.caps);
        this.notify();
      }
    } else {
      this.lowFpsStreakSec = Math.max(0, this.lowFpsStreakSec - elapsedSec * 0.5);
    }
  }

  public getEffectiveDpr(desktopCap?: number): number {
    const nativeDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const cap = desktopCap !== undefined ? Math.min(this.profile.maxDpr, desktopCap) : this.profile.maxDpr;
    return Math.min(nativeDpr, cap);
  }

  public subscribe(listener: (profile: QualityProfile) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((cb) => cb(this.profile));
  }
}

export const PerformanceManager = new PerformanceManagerImpl();
