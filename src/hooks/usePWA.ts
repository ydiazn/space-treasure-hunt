import { useCallback, useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt: () => Promise<void>;
}

// Capture beforeinstallprompt as early as module load so late-mounted UI buttons never miss it
let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;
const installListeners = new Set<() => void>();

function notifyInstallListeners(): void {
  installListeners.forEach((listener) => listener());
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event: Event) => {
    event.preventDefault();
    deferredInstallPrompt = event as BeforeInstallPromptEvent;
    notifyInstallListeners();
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    notifyInstallListeners();
  });
}

function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches ||
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone)
  );
}

function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  const iOSMatch = /iPad|iPhone|iPod/.test(ua);
  const iPadOSMatch = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return iOSMatch || iPadOSMatch;
}

export type DevicePlatform =
  | 'android'
  | 'ios'
  | 'windows'
  | 'macos'
  | 'linux'
  | 'chromeos'
  | 'other';

function detectDevicePlatform(): DevicePlatform {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
    return 'ios';
  }
  if (/Android/i.test(ua)) return 'android';
  if (/CrOS/i.test(ua)) return 'chromeos';
  if (/Win/i.test(ua)) return 'windows';
  if (/Mac/i.test(ua)) return 'macos';
  if (/Linux|X11|FreeBSD|OpenBSD/i.test(ua)) return 'linux';
  return 'other';
}

function detectInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function usePWAInstall() {
  const [isInstallable, setIsInstallable] = useState<boolean>(() => deferredInstallPrompt !== null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => isStandaloneMode());
  const [platform] = useState<DevicePlatform>(() => detectDevicePlatform());
  const [isIOS] = useState<boolean>(() => isIOSDevice());
  const [isInIframe] = useState<boolean>(() => detectInIframe());

  useEffect(() => {
    const syncState = () => {
      setIsInstallable(deferredInstallPrompt !== null);
      if (isStandaloneMode()) {
        setIsInstalled(true);
      }
    };

    installListeners.add(syncState);
    syncState();

    const standaloneMql = window.matchMedia('(display-mode: standalone)');
    const handleDisplayModeChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setIsInstalled(true);
        setIsInstallable(false);
      }
    };
    standaloneMql.addEventListener?.('change', handleDisplayModeChange);

    const handleInstalled = () => {
      setIsInstalled(true);
      setIsInstallable(false);
    };
    window.addEventListener('appinstalled', handleInstalled);

    return () => {
      installListeners.delete(syncState);
      standaloneMql.removeEventListener?.('change', handleDisplayModeChange);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const install = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredInstallPrompt) return 'unavailable';
    const promptEvent = deferredInstallPrompt;
    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      deferredInstallPrompt = null;
      notifyInstallListeners();
      if (outcome === 'accepted') {
        setIsInstalled(true);
      }
      return outcome;
    } catch {
      deferredInstallPrompt = null;
      notifyInstallListeners();
      return 'unavailable';
    }
  }, []);

  return {
    isInstallable,
    isInstalled,
    isIOS,
    platform,
    isInIframe,
    install,
  };
}

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export function usePWAUpdate() {
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);

  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, swReg) {
      if (swReg) {
        setRegistration(swReg);
      }
    },
    onRegisterError(error) {
      console.warn('[PWA] Service worker registration skipped/failed:', error);
    },
  });

  // In dev mode (when VitePWA devOptions is disabled alongside DISABLE_HMR),
  // register our Express-served /sw.js directly so the app is genuinely installable live.
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    let cancelled = false;
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((swReg) => {
        if (!cancelled) {
          setRegistration(swReg);
        }
      })
      .catch((err) => {
        console.warn('[PWA] Live dev SW registration skipped:', err);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Check for new versions cleanly on focus, reconnect, and periodically
  useEffect(() => {
    if (!registration) return;

    const checkForUpdates = () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      registration.update().catch(() => {
        // Ignore transient offline or dev-server check errors
      });
    };

    const intervalId = window.setInterval(checkForUpdates, 30 * 60 * 1000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkForUpdates();
      }
    };

    window.addEventListener('online', checkForUpdates);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('online', checkForUpdates);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [registration]);

  // Auto-dismiss offlineReady toast after a few seconds
  useEffect(() => {
    if (!offlineReady) return;
    const timer = window.setTimeout(() => setOfflineReady(false), 5000);
    return () => window.clearTimeout(timer);
  }, [offlineReady, setOfflineReady]);

  const updateApp = useCallback(() => {
    // Only swaps the Service Worker & refreshes assets; localStorage / IndexedDB saves remain intact
    updateServiceWorker(true);
  }, [updateServiceWorker]);

  const dismissUpdate = useCallback(() => {
    setNeedRefresh(false);
  }, [setNeedRefresh]);

  const dismissOfflineReady = useCallback(() => {
    setOfflineReady(false);
  }, [setOfflineReady]);

  return {
    offlineReady,
    needRefresh,
    updateApp,
    dismissUpdate,
    dismissOfflineReady,
  };
}
