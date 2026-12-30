/**
 * Reusable zero-GC ObjectPool for particles, projectiles, sparks, and transient effects.
 */
export class ObjectPool<T> {
  private freeList: T[] = [];
  private readonly factory: () => T;
  private readonly reset: (item: T) => void;
  private readonly maxSize: number;

  constructor(factory: () => T, reset: (item: T) => void, initialCapacity = 0, maxSize = 512) {
    this.factory = factory;
    this.reset = reset;
    this.maxSize = maxSize;
    for (let i = 0; i < initialCapacity; i++) {
      this.freeList.push(factory());
    }
  }

  public acquire(): T {
    if (this.freeList.length > 0) {
      return this.freeList.pop()!;
    }
    return this.factory();
  }

  public release(item: T): void {
    if (this.freeList.length >= this.maxSize) return;
    this.reset(item);
    this.freeList.push(item);
  }

  public clear(): void {
    this.freeList.length = 0;
  }

  public get pooledCount(): number {
    return this.freeList.length;
  }
}

/**
 * Lightweight 2D Spatial Hash Grid for fast neighbor queries without O(N^2) scans.
 * Reuses buckets and query output array to avoid per-frame allocations.
 */
export class SpatialHashGrid<T extends { x: number; y: number }> {
  private readonly invCellSize: number;
  private buckets = new Map<number, T[]>();
  private activeBuckets: T[][] = [];
  private queryResult: T[] = [];

  constructor(cellSize: number) {
    this.invCellSize = 1 / Math.max(8, cellSize);
  }

  private hash(cx: number, cy: number): number {
    return ((cx + 32768) << 16) ^ (cy + 32768);
  }

  public clear(): void {
    for (let i = 0; i < this.activeBuckets.length; i++) {
      this.activeBuckets[i].length = 0;
    }
    this.activeBuckets.length = 0;
  }

  public insert(item: T): void {
    const cx = Math.floor(item.x * this.invCellSize);
    const cy = Math.floor(item.y * this.invCellSize);
    const key = this.hash(cx, cy);
    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = [];
      this.buckets.set(key, bucket);
    }
    if (bucket.length === 0) {
      this.activeBuckets.push(bucket);
    }
    bucket.push(item);
  }

  public queryRadius(x: number, y: number, radius: number): readonly T[] {
    this.queryResult.length = 0;
    const minCx = Math.floor((x - radius) * this.invCellSize);
    const maxCx = Math.floor((x + radius) * this.invCellSize);
    const minCy = Math.floor((y - radius) * this.invCellSize);
    const maxCy = Math.floor((y + radius) * this.invCellSize);

    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const bucket = this.buckets.get(this.hash(cx, cy));
        if (!bucket || bucket.length === 0) continue;
        for (let i = 0; i < bucket.length; i++) {
          this.queryResult.push(bucket[i]);
        }
      }
    }
    return this.queryResult;
  }
}

/**
 * Fixed-timestep physics accumulator so gameplay speed stays deterministic
 * across 30Hz, 60Hz, and 120Hz displays without spiral-of-death lag spikes.
 */
export class FixedTimestepStepper {
  private accumulator = 0;
  private readonly fixedDt: number;
  private readonly maxSubSteps: number;

  constructor(fixedDt = 1 / 60, maxSubSteps = 3) {
    this.fixedDt = fixedDt;
    this.maxSubSteps = maxSubSteps;
  }

  public reset(): void {
    this.accumulator = 0;
  }

  public step(rawDt: number, onStep: (dt: number, stepIndex: number) => void): number {
    const clamped = Math.min(rawDt, this.fixedDt * this.maxSubSteps);
    this.accumulator += clamped;
    let steps = 0;
    while (this.accumulator >= this.fixedDt && steps < this.maxSubSteps) {
      onStep(this.fixedDt, steps);
      this.accumulator -= this.fixedDt;
      steps++;
    }
    return this.accumulator / this.fixedDt;
  }
}
