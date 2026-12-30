/**
 * Shared Backend & Runtime Resolution for Arcade Hub (Web + PWA + Android Capacitor APK + Electron).
 *
 * Ensures that:
 * - On the Web browser, API & WebSocket calls use the current origin (same-origin).
 * - Inside the compiled Android APK (Capacitor serves from https://localhost) or Electron desktop app,
 *   all REST API, Account Sync, and Multiplayer WebSocket calls point to the shared production backend
 *   configured via VITE_BACKEND_URL (or an optional user override stored locally).
 */

const CUSTOM_BACKEND_STORAGE_KEY = 'arcade_hub_backend_url_v1';

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
}

interface ElectronBridgeGlobal {
  isDesktopApp?: boolean;
  platform?: string;
}

function normalizeOrigin(raw: string | undefined | null): string {
  if (!raw) return '';
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return `${parsed.protocol}//${parsed.host}`;
    }
  } catch {
    // ignore invalid URL
  }
  return '';
}

export function isNativeCapacitorApp(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as Window & { Capacitor?: CapacitorGlobal }).Capacitor;
  if (cap && typeof cap.isNativePlatform === 'function') {
    try {
      return Boolean(cap.isNativePlatform());
    } catch {
      return false;
    }
  }
  return window.location.protocol === 'capacitor:' || window.location.protocol === 'ionic:';
}

export function getCapacitorPlatform(): 'android' | 'ios' | 'web' {
  if (typeof window === 'undefined') return 'web';
  const cap = (window as Window & { Capacitor?: CapacitorGlobal }).Capacitor;
  const plat = cap?.getPlatform?.();
  if (plat === 'android') return 'android';
  if (plat === 'ios') return 'ios';
  return 'web';
}

export function isElectronDesktopApp(): boolean {
  if (typeof window === 'undefined') return false;
  const bridge = (window as Window & { arcadeHubNative?: ElectronBridgeGlobal }).arcadeHubNative;
  return Boolean(bridge?.isDesktopApp);
}

export function isInstalledNativeOrDesktopApp(): boolean {
  return isNativeCapacitorApp() || isElectronDesktopApp();
}

export type RuntimeEnvironmentMode = 'android_apk' | 'ios_app' | 'desktop_app' | 'pwa_installed' | 'web_browser';

export function getRuntimeEnvironmentMode(): RuntimeEnvironmentMode {
  if (isNativeCapacitorApp()) {
    return getCapacitorPlatform() === 'ios' ? 'ios_app' : 'android_apk';
  }
  if (isElectronDesktopApp()) {
    return 'desktop_app';
  }
  if (typeof window !== 'undefined') {
    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      window.matchMedia?.('(display-mode: window-controls-overlay)').matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
    if (standalone) return 'pwa_installed';
  }
  return 'web_browser';
}

/**
 * Returns the canonical backend HTTP(S) origin.
 * Empty string means same-origin relative path (standard web browser deployment).
 */
export function getBackendOrigin(): string {
  if (typeof window === 'undefined') return '';

  // Allow native apps (APK/Electron) to connect to the shared production backend
  if (isInstalledNativeOrDesktopApp()) {
    try {
      const saved = normalizeOrigin(window.localStorage.getItem(CUSTOM_BACKEND_STORAGE_KEY));
      if (saved) return saved;
    } catch {
      // ignore storage errors
    }

    const envBackend = normalizeOrigin(import.meta.env.VITE_BACKEND_URL as string | undefined);
    if (envBackend) return envBackend;
  }

  return '';
}

export function getPublicWebOrigin(): string {
  const configured = getBackendOrigin();
  if (configured) return configured;
  const envBackend = normalizeOrigin(import.meta.env.VITE_BACKEND_URL as string | undefined);
  if (isInstalledNativeOrDesktopApp() && envBackend) return envBackend;
  if (typeof window !== 'undefined' && window.location.origin.startsWith('http')) {
    return window.location.origin;
  }
  return '';
}

export function buildApiUrl(apiPath: string): string {
  const cleanPath = apiPath.startsWith('/') ? apiPath : `/${apiPath}`;
  const origin = getBackendOrigin();
  return origin ? `${origin}${cleanPath}` : cleanPath;
}

export function buildWsUrl(wsPath = '/ws'): string {
  const cleanPath = wsPath.startsWith('/') ? wsPath : `/${wsPath}`;
  const origin = getBackendOrigin();
  if (origin) {
    const parsed = new URL(origin);
    const proto = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${parsed.host}${cleanPath}`;
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}${cleanPath}`;
}

export function setCustomBackendOrigin(url: string): void {
  if (typeof window === 'undefined') return;
  try {
    const normalized = normalizeOrigin(url);
    if (normalized) {
      window.localStorage.setItem(CUSTOM_BACKEND_STORAGE_KEY, normalized);
    } else {
      window.localStorage.removeItem(CUSTOM_BACKEND_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}
