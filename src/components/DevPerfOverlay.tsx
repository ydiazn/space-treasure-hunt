import React, { useEffect, useState } from 'react';
import { PerformanceManager, QualityProfile } from '../game/performance/PerformanceManager';
import {
  BenchmarkReport,
  PerformanceMonitor,
  PerformanceSnapshot,
} from '../game/performance/PerformanceMonitor';
import { TextureCache } from '../game/performance/TextureCache';

/**
 * Development-only internal performance diagnostics & benchmark overlay.
 * Strictly inert in production builds; in development, toggle with Shift+Alt+P.
 */
export const DevPerfOverlay: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [snap, setSnap] = useState<PerformanceSnapshot>(() => PerformanceMonitor.getSnapshot());
  const [profile, setProfile] = useState<QualityProfile>(() => PerformanceManager.getProfile());
  const [lastReport, setLastReport] = useState<BenchmarkReport | null>(() =>
    PerformanceMonitor.getLastBenchmarkReport()
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.shiftKey && ev.altKey && ev.code === 'KeyP') {
        ev.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!import.meta.env.DEV || !open) return;
    const unsubMon = PerformanceMonitor.subscribe((nextSnap) => {
      setSnap(nextSnap);
      setLastReport(PerformanceMonitor.getLastBenchmarkReport());
    });
    const unsubPerf = PerformanceManager.subscribe(setProfile);
    return () => {
      unsubMon();
      unsubPerf();
    };
  }, [open]);

  if (!import.meta.env.DEV || !open) return null;

  const caps = PerformanceManager.getCapabilities();

  const handleToggleBench = () => {
    if (snap.benchmarking) {
      const rep = PerformanceMonitor.stopBenchmark();
      setLastReport(rep);
    } else {
      setCopied(false);
      PerformanceMonitor.startBenchmark(10);
    }
  };

  const handleCopyReport = () => {
    if (!lastReport || typeof navigator === 'undefined' || !navigator.clipboard) return;
    navigator.clipboard.writeText(JSON.stringify(lastReport, null, 2)).then(
      () => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      },
      () => {}
    );
  };

  return (
    <div className="fixed bottom-3 right-3 z-[90] w-80 rounded-xl bg-slate-950/95 border border-cyan-500/40 p-3 text-[11px] font-mono text-slate-200 shadow-2xl">
      <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 mb-2">
        <span className="font-bold text-cyan-300 truncate pr-2">
          DEV PERF · {snap.activeGameLabel}
        </span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
        >
          ✕
        </button>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 tabular-nums">
        <span className="text-slate-400">FPS Prom / 1% Bajo:</span>
        <span className="text-right font-bold text-emerald-400">
          {snap.avgFps} / {snap.low1PctFps} ({profile.targetFps})
        </span>
        <span className="text-slate-400">Frame Prom / p95:</span>
        <span className="text-right">
          {snap.frameTimeMs} / {snap.p95FrameTimeMs} ms
        </span>
        <span className="text-slate-400">Sim / AI:</span>
        <span className="text-right">
          {snap.simTimeMs} / {snap.aiTimeMs} ms
        </span>
        <span className="text-slate-400">Render Time:</span>
        <span className="text-right">{snap.renderTimeMs} ms</span>
        <span className="text-slate-400">Objetos Activos:</span>
        <span className="text-right">{snap.activeObjects}</span>
        <span className="text-slate-400">JS Heap:</span>
        <span className="text-right">{snap.memoryMb !== null ? `${snap.memoryMb} MB` : 'N/A'}</span>
        <span className="text-slate-400">Última Carga:</span>
        <span className="text-right">{snap.lastAssetLoadMs} ms</span>
        <span className="text-slate-400">Calidad / DPR:</span>
        <span className="text-right text-amber-300">
          {profile.tier} ({profile.maxDpr}x)
        </span>
        <span className="text-slate-400">Caches / Cores:</span>
        <span className="text-right">
          {TextureCache.size} surf · {caps.hardwareConcurrency}c
        </span>
      </div>

      {/* Real 10s Benchmark Capture Controls */}
      <div className="mt-2.5 pt-2 border-t border-slate-800 space-y-1.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleBench}
            className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
              snap.benchmarking
                ? 'bg-rose-600/25 border-rose-500/60 text-rose-200'
                : 'bg-cyan-600/20 border-cyan-500/50 text-cyan-200 hover:bg-cyan-600/30'
            }`}
          >
            {snap.benchmarking
              ? `Detener (${snap.benchmarkElapsedSec}s / ${snap.benchmarkDurationSec}s)`
              : 'Capturar Benchmark 10s'}
          </button>
          {lastReport && (
            <button
              type="button"
              onClick={handleCopyReport}
              className="py-1.5 px-2 rounded-lg text-[10px] font-bold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer"
            >
              {copied ? 'Copiado' : 'JSON'}
            </button>
          )}
        </div>
        {lastReport && (
          <div className="text-[10px] text-slate-400 bg-slate-900/80 border border-slate-800 rounded-lg px-2 py-1.5 tabular-nums">
            <div className="text-slate-200 font-semibold truncate">
              Último: {lastReport.gameLabel} ({lastReport.qualityTier})
            </div>
            <div>
              {lastReport.avgFps} FPS (1% {lastReport.low1PctFps}) · p95 {lastReport.p95FrameTimeMs}ms · AI {lastReport.avgAiTimeMs}ms
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
