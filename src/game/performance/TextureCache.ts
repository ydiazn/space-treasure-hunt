export type CachedSurface = HTMLCanvasElement | OffscreenCanvas;
export type Cached2DContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

interface CacheEntry {
  key: string;
  surface: CachedSurface;
  width: number;
  height: number;
  lastUsed: number;
}

/**
 * Shared static backdrop & procedural texture cache.
 * Uses OffscreenCanvas where supported (with HTMLCanvasElement fallback)
 * and supports LRU eviction + explicit cleanup on game switch to prevent leaks.
 */
class TextureCacheImpl {
  private entries = new Map<string, CacheEntry>();
  private readonly maxEntries = 18;

  public createSurface(width: number, height: number): {
    surface: CachedSurface;
    ctx: Cached2DContext | null;
  } {
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));

    if (typeof OffscreenCanvas !== 'undefined') {
      try {
        const off = new OffscreenCanvas(w, h);
        const ctx = off.getContext('2d');
        if (ctx) return { surface: off, ctx };
      } catch {
        // fallback to HTMLCanvasElement
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return { surface: canvas, ctx: canvas.getContext('2d') };
  }

  public getOrBake(
    key: string,
    width: number,
    height: number,
    bakeFn: (ctx: Cached2DContext, w: number, h: number) => void
  ): CachedSurface | null {
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));
    const existing = this.entries.get(key);
    if (existing && existing.width === w && existing.height === h) {
      existing.lastUsed = performance.now();
      return existing.surface;
    }

    if (this.entries.size >= this.maxEntries) {
      this.evictOldest();
    }

    const { surface, ctx } = this.createSurface(w, h);
    if (!ctx) return null;

    bakeFn(ctx, w, h);
    this.entries.set(key, {
      key,
      surface,
      width: w,
      height: h,
      lastUsed: performance.now(),
    });
    return surface;
  }

  public clearByPrefix(prefix: string): void {
    for (const key of Array.from(this.entries.keys())) {
      if (key.startsWith(prefix)) {
        const entry = this.entries.get(key);
        if (entry && 'width' in entry.surface) {
          entry.surface.width = 0;
          entry.surface.height = 0;
        }
        this.entries.delete(key);
      }
    }
  }

  public clearAll(): void {
    this.entries.forEach((entry) => {
      if ('width' in entry.surface) {
        entry.surface.width = 0;
        entry.surface.height = 0;
      }
    });
    this.entries.clear();
  }

  public get size(): number {
    return this.entries.size;
  }

  private evictOldest(): void {
    let oldestKey: string | null = null;
    let oldestTs = Infinity;
    this.entries.forEach((entry, key) => {
      if (entry.lastUsed < oldestTs) {
        oldestTs = entry.lastUsed;
        oldestKey = key;
      }
    });
    if (oldestKey) {
      const entry = this.entries.get(oldestKey);
      if (entry && 'width' in entry.surface) {
        entry.surface.width = 0;
        entry.surface.height = 0;
      }
      this.entries.delete(oldestKey);
    }
  }
}

export const TextureCache = new TextureCacheImpl();
