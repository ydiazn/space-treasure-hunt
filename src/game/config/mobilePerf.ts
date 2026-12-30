let cachedIsMobile: boolean | null = null;

/**
 * Cached mobile / touch / small-viewport detection used across Phaser,
 * 2D Canvas, and Three.js games to avoid per-frame DOM/media queries.
 */
export function isMobilePerfDevice(): boolean {
  if (cachedIsMobile !== null) return cachedIsMobile;
  if (typeof window === 'undefined') return false;
  const coarse =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const uaMobile =
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    );
  const lowCores =
    typeof navigator !== 'undefined' &&
    typeof navigator.hardwareConcurrency === 'number' &&
    navigator.hardwareConcurrency <= 4 &&
    window.innerWidth <= 1024;
  cachedIsMobile = coarse || uaMobile || lowCores || window.innerWidth <= 920;
  return cachedIsMobile;
}

/**
 * Caps device pixel ratio aggressively on phones so fill-rate stays at 1x
 * while keeping crisp rendering on desktop screens.
 */
export function getMobileCappedDpr(desktopMax = 1.75): number {
  if (typeof window === 'undefined') return 1;
  if (isMobilePerfDevice()) return 1;
  return Math.min(window.devicePixelRatio || 1, desktopMax);
}

/**
 * Zero-allocation AABB overlap test (no Phaser.Geom.Rectangle allocation).
 */
export function aabbOverlap(
  ax1: number,
  ay1: number,
  ax2: number,
  ay2: number,
  bx1: number,
  by1: number,
  bx2: number,
  by2: number
): boolean {
  return ax1 < bx2 && ax2 > bx1 && ay1 < by2 && ay2 > by1;
}

/**
 * Fast center-based box overlap test (zero allocation).
 */
export function centerBoxOverlap(
  ax: number,
  ay: number,
  ahw: number,
  ahh: number,
  bx: number,
  by: number,
  bhw: number,
  bhh: number
): boolean {
  return Math.abs(ax - bx) < ahw + bhw && Math.abs(ay - by) < ahh + bhh;
}

/**
 * Allocation-free squared Euclidean distance (avoids Math.hypot / Math.sqrt).
 */
export function distSq(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x1 - x2;
  const dy = y1 - y2;
  return dx * dx + dy * dy;
}
