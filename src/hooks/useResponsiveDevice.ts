import { useEffect, useState } from 'react';

export type DeviceType = 'phone' | 'tablet' | 'desktop';

export interface ResponsiveDeviceState {
  deviceType: DeviceType;
  width: number;
  height: number;
  isLandscape: boolean;
  isShortLandscape: boolean;
  hasTouch: boolean;
}

function readResponsiveState(): ResponsiveDeviceState {
  if (typeof window === 'undefined') {
    return {
      deviceType: 'desktop',
      width: 1280,
      height: 800,
      isLandscape: true,
      isShortLandscape: false,
      hasTouch: false,
    };
  }

  const width = window.visualViewport?.width ?? window.innerWidth;
  const height = window.visualViewport?.height ?? window.innerHeight;
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const hasTouch =
    coarsePointer ||
    'ontouchstart' in window ||
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);

  const isLandscape = width > height;
  const minDim = Math.min(width, height);
  const isShortLandscape = isLandscape && height < 520;

  let deviceType: DeviceType = 'desktop';
  if (width < 640 || (coarsePointer && minDim < 520)) {
    deviceType = 'phone';
  } else if (width < 1024 || (coarsePointer && width < 1366)) {
    deviceType = 'tablet';
  }

  return {
    deviceType,
    width: Math.round(width),
    height: Math.round(height),
    isLandscape,
    isShortLandscape,
    hasTouch,
  };
}

export function useResponsiveDevice(): ResponsiveDeviceState {
  const [state, setState] = useState<ResponsiveDeviceState>(() => readResponsiveState());

  useEffect(() => {
    let rafId = 0;
    const sync = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setState(readResponsiveState());
      });
    };

    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    window.visualViewport?.addEventListener('resize', sync);

    const mediaQuery = window.matchMedia?.('(pointer: coarse)');
    mediaQuery?.addEventListener?.('change', sync);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
      window.visualViewport?.removeEventListener('resize', sync);
      mediaQuery?.removeEventListener?.('change', sync);
    };
  }, []);

  return state;
}
