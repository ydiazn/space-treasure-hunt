import React, { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { createPhaserGame } from './game/PhaserGame';
import { GameConfig } from './game/config/GameConfig';
import { GameplayScene } from './game/scenes/GameplayScene';
import { SoundSystem } from './game/systems/SoundSystem';
import { TelemetryService } from './game/telemetry/TelemetryService';
import { TestResult, TestSuite } from './game/diagnostics/TestSuite';
import { CompositorViewMode } from './game/rendering/AnaglyphCompositor';
import { TelemetryEvent } from './types';
import { Eye, Volume2, VolumeX, ShieldAlert, Activity, CheckCircle2, XCircle, RefreshCw, Maximize, Minimize } from 'lucide-react';

export default function App() {
  const gameRef = useRef<Phaser.Game | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [muted, setMuted] = useState(false);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [currentViewMode, setCurrentViewMode] = useState<CompositorViewMode>('ANAGLYPH');
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [telemetryEvents, setTelemetryEvents] = useState<TelemetryEvent[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (containerRef.current && !gameRef.current) {
      gameRef.current = createPhaserGame(containerRef.current.id);
    }

    const onFSChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', onFSChange);

    // Subscribe to Telemetry
    const unsubscribe = TelemetryService.getInstance().subscribe(() => {
      setTelemetryEvents([...TelemetryService.getInstance().getEvents()]);
    });

    return () => {
      document.removeEventListener('fullscreenchange', onFSChange);
      unsubscribe();
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, []);

  const handleToggleFullscreen = () => {
    const wrapper = containerRef.current?.parentElement;
    if (!document.fullscreenElement && wrapper) {
      wrapper.requestFullscreen?.().catch(() => {});
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  };

  const handleToggleMute = () => {
    const newMuted = !muted;
    setMuted(newMuted);
    SoundSystem.getInstance().setMuted(newMuted);
  };

  const handleRunTests = () => {
    if (gameRef.current) {
      const activeScene = gameRef.current.scene.getScenes(true)[0];
      if (activeScene) {
        const results = TestSuite.runAllTests(activeScene);
        setTestResults(results);
      }
    }
  };

  const handleChangeViewMode = (mode: CompositorViewMode) => {
    setCurrentViewMode(mode);
    if (gameRef.current) {
      const gameplayScene = gameRef.current.scene.getScene('GameplayScene') as GameplayScene;
      if (gameplayScene && gameplayScene.scene.isActive()) {
        gameplayScene.setViewMode(mode);
      }
    }
  };

  const handleTriggerAnaglyphCheck = () => {
    if (gameRef.current) {
      const activeScenes = gameRef.current.scene.getScenes(true);
      if (activeScenes.length > 0) {
        activeScenes[0].scene.start('AnaglyphCheckScene');
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Header Bar */}
      <header className="bg-slate-900/90 border-b border-slate-800 px-6 py-3 flex items-center justify-between sticky top-0 z-40 backdrop-blur">
        <div className="flex items-center space-x-3">
          <div className="bg-blue-600/20 p-2 rounded-lg border border-blue-500/30 text-blue-400">
            <Eye className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-lg text-slate-100 tracking-wide flex items-center gap-2">
              Space Treasure Hunt
              <span className="text-xs font-mono font-medium bg-blue-950 text-blue-400 border border-blue-800 px-2 py-0.5 rounded-full">
                TGS-002 v1.0
              </span>
            </h1>
            <p className="text-xs text-slate-400">
              Amblyopic Eye: <span className="text-red-400 font-semibold">{GameConfig.clinical.amblyopicEye} (Red Channel)</span> | Fellow Eye: <span className="text-cyan-400 font-semibold">{GameConfig.clinical.fellowEye} (Cyan Channel)</span>
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center space-x-3">
          <button
            onClick={handleToggleFullscreen}
            className="px-3 py-1.5 rounded-lg bg-blue-600/30 hover:bg-blue-600/50 text-xs font-semibold text-blue-200 border border-blue-500/40 transition flex items-center space-x-1.5 shadow-sm"
            title="Pantalla Completa"
          >
            {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
            <span>{isFullscreen ? 'Salir Fullscreen' : 'Pantalla Completa'}</span>
          </button>

          <button
            onClick={handleTriggerAnaglyphCheck}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 transition flex items-center space-x-1.5"
          >
            <span>Glasses Check</span>
          </button>

          <button
            onClick={() => {
              setShowDiagnostics(!showDiagnostics);
              if (!showDiagnostics && testResults.length === 0) {
                handleRunTests();
              }
            }}
            className="px-3 py-1.5 rounded-lg bg-indigo-900/40 hover:bg-indigo-900/60 text-xs font-medium text-indigo-300 border border-indigo-700/50 transition flex items-center space-x-1.5"
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Dev Diagnostics</span>
          </button>

          <button
            onClick={handleToggleMute}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition border border-slate-700"
            title={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>
        </div>
      </header>

      {/* Main Game Container Area */}
      <main className="flex-1 flex flex-col items-center justify-center p-2 sm:p-4">
        <div className="w-full max-w-6xl bg-slate-900 rounded-xl border border-slate-800 shadow-2xl p-2 relative overflow-hidden flex items-center justify-center min-h-[640px]">
          <div
            id="phaser-game-container"
            ref={containerRef}
            className="rounded-lg overflow-hidden w-full h-full min-h-[600px] bg-slate-950 flex items-center justify-center"
          />
        </div>
      </main>

      {/* Optical Disclaimer Footer Banner */}
      <footer className="bg-slate-900/80 border-t border-slate-800/80 px-6 py-3 text-xs text-slate-400 flex items-start space-x-3">
        <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-slate-300">Optical & Clinical Disclaimer:</strong> This prototype implements logical dichoptic separation using red/cyan anaglyph rendering. The quality of physical interocular separation depends on the display, red/cyan glasses, ambient conditions, color characteristics, and optical crosstalk. This prototype does not constitute a clinically calibrated optical system.
        </p>
      </footer>

      {/* Dev Diagnostics Modal */}
      {showDiagnostics && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-3xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
              <div className="flex items-center space-x-2">
                <Activity className="w-5 h-5 text-indigo-400" />
                <h2 className="font-bold text-slate-100 text-base">Development Diagnostics & Test Suite</h2>
              </div>
              <button
                onClick={() => setShowDiagnostics(false)}
                className="text-slate-400 hover:text-slate-200 text-sm px-2 py-1 rounded bg-slate-800"
              >
                ✕ Close
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-sm">
              {/* Compositor View Mode Selector */}
              <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-3">
                <h3 className="font-semibold text-slate-200 text-xs uppercase tracking-wider text-slate-400">
                  Compositor Visual Channel Preview Mode (AC-32)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['ANAGLYPH', 'LEFT_ONLY', 'RIGHT_ONLY', 'DIAGNOSTIC_SPLIT'] as CompositorViewMode[]).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => handleChangeViewMode(mode)}
                      className={`px-3 py-2 rounded-lg text-xs font-semibold border transition ${
                        currentViewMode === mode
                          ? 'bg-indigo-600 text-white border-indigo-500 shadow-md'
                          : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              {/* Automated Tests */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-slate-200 text-xs uppercase tracking-wider text-slate-400">
                    Automated Verification Test Suite
                  </h3>
                  <button
                    onClick={handleRunTests}
                    className="px-3 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium flex items-center space-x-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Run Tests</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {testResults.length === 0 ? (
                    <p className="text-slate-500 text-xs italic">Click 'Run Tests' to execute automated test assertions.</p>
                  ) : (
                    testResults.map((res, i) => (
                      <div
                        key={i}
                        className={`p-3 rounded-lg border flex items-start space-x-3 text-xs ${
                          res.passed
                            ? 'bg-emerald-950/30 border-emerald-800/50 text-emerald-300'
                            : 'bg-rose-950/30 border-rose-800/50 text-rose-300'
                        }`}
                      >
                        {res.passed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <p className="font-semibold">{res.name}</p>
                          <p className="mt-0.5 opacity-90">{res.message}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Telemetry Event Stream */}
              <div className="space-y-2">
                <h3 className="font-semibold text-slate-200 text-xs uppercase tracking-wider text-slate-400">
                  Telemetry Event Stream ({telemetryEvents.length} events logged)
                </h3>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 max-h-48 overflow-y-auto font-mono text-[11px] text-slate-300 space-y-1">
                  {telemetryEvents.length === 0 ? (
                    <p className="text-slate-600 italic">No events logged yet.</p>
                  ) : (
                    telemetryEvents.map((evt, idx) => (
                      <div key={idx} className="flex space-x-2 py-0.5 border-b border-slate-900/50">
                        <span className="text-slate-500">[{new Date(evt.timestamp).toLocaleTimeString()}]</span>
                        <span className="text-blue-400 font-bold">{evt.eventType}</span>
                        <span className="text-slate-400 truncate">{JSON.stringify(evt.payload || {})}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
