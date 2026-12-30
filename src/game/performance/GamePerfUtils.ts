import { PerformanceManager } from './PerformanceManager';
import { PerformanceMonitor } from './PerformanceMonitor';

/**
 * Clamps frame delta time (in milliseconds) to seconds to prevent physics
 * tunneling or runaway timers after tab switches or frame spikes.
 */
export function clampDeltaSec(rawDeltaMs: number, maxSec = 0.05): number {
  const sec = rawDeltaMs * 0.001;
  if (sec <= 0 || !Number.isFinite(sec)) return 0.016;
  return sec > maxSec ? maxSec : sec;
}

/**
 * O(1) swap-and-pop removal for unordered particle/projectile arrays.
 * Eliminates O(N) splice shifts and per-frame .filter() allocations.
 */
export function swapRemove<T>(arr: T[], index: number): void {
  const last = arr.length - 1;
  if (index < 0 || index > last) return;
  if (index !== last) {
    arr[index] = arr[last];
  }
  arr.pop();
}

/**
 * Dirty-checked Phaser HUD updater.
 * Prevents redundant Text.setText() / setColor() calls that otherwise force
 * Phaser to rasterize a canvas and re-upload a WebGL texture every single frame.
 */
export class DirtyHudTracker {
  private lastStrings = new Map<string, string>();
  private lastNumbers = new Map<string, number>();
  private lastValues = new Map<string, string | number | boolean>();

  public changed(key: string, value: string | number | boolean): boolean {
    if (this.lastValues.get(key) === value) return false;
    this.lastValues.set(key, value);
    return true;
  }

  public setText(
    key: string,
    target: { setText: (text: string) => unknown } | null | undefined,
    value: string
  ): boolean {
    if (!target) return false;
    if (this.lastStrings.get(key) === value) return false;
    this.lastStrings.set(key, value);
    target.setText(value);
    return true;
  }

  public setColor(
    key: string,
    target: { setColor: (color: string) => unknown } | null | undefined,
    color: string
  ): boolean {
    if (!target) return false;
    const ck = `${key}:c`;
    if (this.lastStrings.get(ck) === color) return false;
    this.lastStrings.set(ck, color);
    target.setColor(color);
    return true;
  }

  public setTextAndColor(
    key: string,
    target:
      | { setText: (text: string) => unknown; setColor: (color: string) => unknown }
      | null
      | undefined,
    value: string,
    color: string
  ): boolean {
    if (!target) return false;
    const tChanged = this.setText(key, target, value);
    const cChanged = this.setColor(key, target, color);
    return tChanged || cChanged;
  }

  public setNumber(key: string, value: number, onChange: (v: number) => void): boolean {
    if (this.lastNumbers.get(key) === value) return false;
    this.lastNumbers.set(key, value);
    onChange(value);
    return true;
  }

  public reset(): void {
    this.lastStrings.clear();
    this.lastNumbers.clear();
    this.lastValues.clear();
  }
}

/**
 * Adaptive AI tick scheduler & profiler hook.
 * Paces heavy tactical/target-acquisition AI evaluations according to the
 * active PerformanceManager quality profile while keeping frame-rate motion smooth,
 * and records real AI execution duration into PerformanceMonitor.
 */
export class AiTickScheduler {
  private accumMs = 0;
  private readonly minIntervalMs: number;
  private readonly scaleWithQuality: boolean;

  constructor(minIntervalMs = 33, scaleWithQuality = true) {
    this.minIntervalMs = Math.max(16, minIntervalMs);
    this.scaleWithQuality = scaleWithQuality;
  }

  public reset(): void {
    this.accumMs = 0;
  }

  public shouldRun(dtMs: number): boolean {
    const profileInterval = this.scaleWithQuality
      ? PerformanceManager.getProfile().aiUpdateIntervalMs
      : this.minIntervalMs;
    const threshold = Math.max(this.minIntervalMs, profileInterval);
    this.accumMs += dtMs;
    if (this.accumMs >= threshold) {
      this.accumMs = this.accumMs % threshold;
      return true;
    }
    return false;
  }

  public runTimed(fn: () => void): number {
    const start = performance.now();
    fn();
    const elapsed = performance.now() - start;
    PerformanceMonitor.recordAiTime(elapsed);
    return elapsed;
  }

  public maybeRunTimed(dtMs: number, fn: () => void): boolean {
    if (!this.shouldRun(dtMs)) return false;
    this.runTimed(fn);
    return true;
  }
}

/**
 * Lightweight per-context CanvasGradient cache.
 * Eliminates repeated createLinearGradient / createRadialGradient allocations
 * on hot Canvas 2D render paths while staying 100% visually identical.
 */
export class CanvasGradientCache {
  private ownerCtx: CanvasRenderingContext2D | null = null;
  private cache = new Map<string, CanvasGradient>();
  private readonly maxEntries: number;

  constructor(maxEntries = 192) {
    this.maxEntries = maxEntries;
  }

  public get(
    ctx: CanvasRenderingContext2D,
    key: string,
    build: (c: CanvasRenderingContext2D) => CanvasGradient
  ): CanvasGradient {
    if (this.ownerCtx !== ctx) {
      this.cache.clear();
      this.ownerCtx = ctx;
    }
    const existing = this.cache.get(key);
    if (existing) return existing;
    if (this.cache.size >= this.maxEntries) {
      // Evict oldest insertion
      const firstKey = this.cache.keys().next().value;
      if (firstKey !== undefined) this.cache.delete(firstKey);
    }
    const grad = build(ctx);
    this.cache.set(key, grad);
    return grad;
  }

  public clear(): void {
    this.cache.clear();
    this.ownerCtx = null;
  }
}
