import { PerformanceManager } from './PerformanceManager';

export interface PerformanceSnapshot {
  avgFps: number;
  low1PctFps: number;
  frameTimeMs: number;
  p95FrameTimeMs: number;
  simTimeMs: number;
  renderTimeMs: number;
  aiTimeMs: number;
  activeObjects: number;
  memoryMb: number | null;
  lastAssetLoadMs: number;
  lastAssetLabel: string;
  activeGameLabel: string;
  benchmarking: boolean;
  benchmarkElapsedSec: number;
  benchmarkDurationSec: number;
}

export interface BenchmarkReport {
  gameLabel: string;
  qualityTier: string;
  capturedAtIso: string;
  durationSec: number;
  sampleCount: number;
  avgFps: number;
  low1PctFps: number;
  avgFrameTimeMs: number;
  p95FrameTimeMs: number;
  avgSimTimeMs: number;
  avgAiTimeMs: number;
  avgRenderTimeMs: number;
  peakObjects: number;
  startMemoryMb: number | null;
  endMemoryMb: number | null;
  lastAssetLoadMs: number;
}

const SAMPLE_SIZE = 60;

class PerformanceMonitorImpl {
  private frameTimes = new Float64Array(SAMPLE_SIZE);
  private simTimes = new Float64Array(SAMPLE_SIZE);
  private renderTimes = new Float64Array(SAMPLE_SIZE);
  private aiTimes = new Float64Array(SAMPLE_SIZE);
  private sortScratch = new Float64Array(SAMPLE_SIZE);

  private writeIdx = 0;
  private sampleCount = 0;
  private lastFrameStart = 0;
  private currentFrameStart = 0;

  private activeObjects = 0;
  private lastAssetLoadMs = 0;
  private lastAssetLabel = '—';
  private activeGameLabel = 'Arcade Hub';

  private autoCheckAccumSec = 0;
  private lastPublishTs = 0;
  private listeners = new Set<(snap: PerformanceSnapshot) => void>();

  // Real benchmark capture state (dev-only instrumentation)
  private benchActive = false;
  private benchStartTs = 0;
  private benchDurationSec = 10;
  private benchFrameMs: number[] = [];
  private benchSimMs: number[] = [];
  private benchRenderMs: number[] = [];
  private benchAiMs: number[] = [];
  private benchPeakObjects = 0;
  private benchStartMemMb: number | null = null;
  private lastBenchmarkReport: BenchmarkReport | null = null;
  private currentSimMs = 0;
  private currentRenderMs = 0;
  private currentAiMs = 0;

  public setActiveGame(label: string): void {
    this.activeGameLabel = label;
    this.writeIdx = 0;
    this.sampleCount = 0;
    this.lastFrameStart = 0;
    this.simTimes.fill(0);
    this.renderTimes.fill(0);
    this.aiTimes.fill(0);
    this.publish(true);
  }

  public recordAssetLoad(label: string, durationMs: number): void {
    this.lastAssetLabel = label;
    this.lastAssetLoadMs = Math.max(0, durationMs);
    this.publish(true);
  }

  public startBenchmark(durationSec = 10): void {
    this.benchActive = true;
    this.benchStartTs = performance.now();
    this.benchDurationSec = Math.max(2, Math.min(60, durationSec));
    this.benchFrameMs = [];
    this.benchSimMs = [];
    this.benchRenderMs = [];
    this.benchAiMs = [];
    this.benchPeakObjects = this.activeObjects;
    this.benchStartMemMb = this.readMemoryMb();
    this.publish(true);
  }

  public stopBenchmark(): BenchmarkReport | null {
    if (!this.benchActive) return this.lastBenchmarkReport;
    this.benchActive = false;
    const n = this.benchFrameMs.length;
    if (n === 0) {
      this.publish(true);
      return null;
    }
    const sorted = [...this.benchFrameMs].sort((a, b) => a - b);
    const avgFrame = this.benchFrameMs.reduce((a, b) => a + b, 0) / n;
    const p95Idx = Math.min(n - 1, Math.floor(n * 0.95));
    const p99Idx = Math.min(n - 1, Math.floor(n * 0.99));
    const p95 = sorted[p95Idx];
    const low1PctFps = sorted[p99Idx] > 0 ? Math.min(240, 1000 / sorted[p99Idx]) : 0;
    const avgSim =
      this.benchSimMs.length > 0
        ? this.benchSimMs.reduce((a, b) => a + b, 0) / this.benchSimMs.length
        : 0;
    const avgRender =
      this.benchRenderMs.length > 0
        ? this.benchRenderMs.reduce((a, b) => a + b, 0) / this.benchRenderMs.length
        : 0;
    const avgAi =
      this.benchAiMs.length > 0
        ? this.benchAiMs.reduce((a, b) => a + b, 0) / this.benchAiMs.length
        : 0;

    this.lastBenchmarkReport = {
      gameLabel: this.activeGameLabel,
      qualityTier: PerformanceManager.getProfile().tier,
      capturedAtIso: new Date().toISOString(),
      durationSec: Math.round(((performance.now() - this.benchStartTs) / 1000) * 10) / 10,
      sampleCount: n,
      avgFps: avgFrame > 0 ? Math.round(Math.min(240, 1000 / avgFrame)) : 0,
      low1PctFps: Math.round(low1PctFps),
      avgFrameTimeMs: Math.round(avgFrame * 10) / 10,
      p95FrameTimeMs: Math.round(p95 * 10) / 10,
      avgSimTimeMs: Math.round(avgSim * 100) / 100,
      avgAiTimeMs: Math.round(avgAi * 100) / 100,
      avgRenderTimeMs: Math.round(avgRender * 100) / 100,
      peakObjects: this.benchPeakObjects,
      startMemoryMb: this.benchStartMemMb,
      endMemoryMb: this.readMemoryMb(),
      lastAssetLoadMs: Math.round(this.lastAssetLoadMs * 10) / 10,
    };
    this.publish(true);
    return this.lastBenchmarkReport;
  }

  public getLastBenchmarkReport(): BenchmarkReport | null {
    return this.lastBenchmarkReport;
  }

  public beginFrame(now: number = performance.now()): void {
    this.currentSimMs = 0;
    this.currentRenderMs = 0;
    this.currentAiMs = 0;

    if (this.lastFrameStart > 0) {
      const delta = now - this.lastFrameStart;
      if (delta > 0 && delta < 500) {
        this.frameTimes[this.writeIdx] = delta;
        this.writeIdx = (this.writeIdx + 1) % SAMPLE_SIZE;
        if (this.sampleCount < SAMPLE_SIZE) this.sampleCount++;

        if (this.benchActive) {
          this.benchFrameMs.push(delta);
          if ((now - this.benchStartTs) * 0.001 >= this.benchDurationSec) {
            this.stopBenchmark();
          }
        }

        this.autoCheckAccumSec += delta * 0.001;
        if (this.autoCheckAccumSec >= 1.0) {
          const avgMs = this.computeAverage(this.frameTimes);
          const avgFps = avgMs > 0 ? 1000 / avgMs : 0;
          PerformanceManager.reportRollingFps(avgFps, this.autoCheckAccumSec);
          this.autoCheckAccumSec = 0;
        }
      }
    }
    this.lastFrameStart = now;
    this.currentFrameStart = now;
  }

  public recordSimTime(ms: number): void {
    const idx = (this.writeIdx + SAMPLE_SIZE - 1) % SAMPLE_SIZE;
    this.simTimes[idx] = ms;
    this.currentSimMs = ms;
  }

  public recordRenderTime(ms: number): void {
    const idx = (this.writeIdx + SAMPLE_SIZE - 1) % SAMPLE_SIZE;
    this.renderTimes[idx] = ms;
    this.currentRenderMs = ms;
  }

  public recordAiTime(ms: number): void {
    const idx = (this.writeIdx + SAMPLE_SIZE - 1) % SAMPLE_SIZE;
    this.aiTimes[idx] = ms;
    this.currentAiMs = ms;
  }

  public endFrame(activeObjects?: number): void {
    if (activeObjects !== undefined) {
      this.activeObjects = activeObjects;
      if (this.benchActive && activeObjects > this.benchPeakObjects) {
        this.benchPeakObjects = activeObjects;
      }
    }
    if (this.benchActive) {
      this.benchSimMs.push(this.currentSimMs);
      this.benchRenderMs.push(this.currentRenderMs);
      this.benchAiMs.push(this.currentAiMs);
    }
    if (this.listeners.size > 0) {
      const now = performance.now();
      if (now - this.lastPublishTs >= 250) {
        this.lastPublishTs = now;
        this.publish(false);
      }
    }
    void this.currentFrameStart;
  }

  private computeAverage(buf: Float64Array): number {
    if (this.sampleCount === 0) return 0;
    let sum = 0;
    for (let i = 0; i < this.sampleCount; i++) {
      sum += buf[i];
    }
    return sum / this.sampleCount;
  }

  private computePercentiles(): { p95Ms: number; low1PctFps: number } {
    const n = this.sampleCount;
    if (n === 0) return { p95Ms: 0, low1PctFps: 0 };
    for (let i = 0; i < n; i++) {
      this.sortScratch[i] = this.frameTimes[i];
    }
    // Simple insertion sort on <=60 elements (zero heap allocation)
    for (let i = 1; i < n; i++) {
      const key = this.sortScratch[i];
      let j = i - 1;
      while (j >= 0 && this.sortScratch[j] > key) {
        this.sortScratch[j + 1] = this.sortScratch[j];
        j--;
      }
      this.sortScratch[j + 1] = key;
    }
    const p95Ms = this.sortScratch[Math.min(n - 1, Math.floor(n * 0.95))];
    const worstMs = this.sortScratch[n - 1];
    const low1PctFps = worstMs > 0 ? Math.min(240, 1000 / worstMs) : 0;
    return { p95Ms, low1PctFps };
  }

  private readMemoryMb(): number | null {
    if (typeof performance !== 'undefined') {
      const perfMem = (
        performance as Performance & {
          memory?: { usedJSHeapSize: number };
        }
      ).memory;
      if (perfMem && typeof perfMem.usedJSHeapSize === 'number') {
        return Math.round((perfMem.usedJSHeapSize / (1024 * 1024)) * 10) / 10;
      }
    }
    return null;
  }

  public getSnapshot(): PerformanceSnapshot {
    const avgFrameMs = this.computeAverage(this.frameTimes);
    const avgFps = avgFrameMs > 0 ? Math.min(240, 1000 / avgFrameMs) : 0;
    const { p95Ms, low1PctFps } = this.computePercentiles();
    const benchElapsed = this.benchActive
      ? Math.min(this.benchDurationSec, (performance.now() - this.benchStartTs) * 0.001)
      : 0;

    return {
      avgFps: Math.round(avgFps),
      low1PctFps: Math.round(low1PctFps),
      frameTimeMs: Math.round(avgFrameMs * 10) / 10,
      p95FrameTimeMs: Math.round(p95Ms * 10) / 10,
      simTimeMs: Math.round(this.computeAverage(this.simTimes) * 100) / 100,
      renderTimeMs: Math.round(this.computeAverage(this.renderTimes) * 100) / 100,
      aiTimeMs: Math.round(this.computeAverage(this.aiTimes) * 100) / 100,
      activeObjects: this.activeObjects,
      memoryMb: this.readMemoryMb(),
      lastAssetLoadMs: Math.round(this.lastAssetLoadMs * 10) / 10,
      lastAssetLabel: this.lastAssetLabel,
      activeGameLabel: this.activeGameLabel,
      benchmarking: this.benchActive,
      benchmarkElapsedSec: Math.round(benchElapsed * 10) / 10,
      benchmarkDurationSec: this.benchDurationSec,
    };
  }

  public subscribe(listener: (snap: PerformanceSnapshot) => void): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private publish(force: boolean): void {
    if (!force && this.listeners.size === 0) return;
    const snap = this.getSnapshot();
    this.listeners.forEach((cb) => cb(snap));
  }
}

export const PerformanceMonitor = new PerformanceMonitorImpl();
