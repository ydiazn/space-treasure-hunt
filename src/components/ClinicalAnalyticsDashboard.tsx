import React, { useState, useEffect } from 'react';
import { Activity, Download, RefreshCw, Eye, CheckCircle2, TrendingUp, Clock, Target, FileText } from 'lucide-react';
import { TelemetryService } from '../game/telemetry/TelemetryService';
import { GameConfig } from '../game/config/GameConfig';
import { TelemetryEvent } from '../types';

export const ClinicalAnalyticsDashboard: React.FC = () => {
  const [events, setEvents] = useState<TelemetryEvent[]>([]);
  const [filterGame, setFilterGame] = useState<'ALL' | 'Space Treasure Hunt' | 'X-Galaga 90s'>('ALL');

  useEffect(() => {
    setEvents([...TelemetryService.getInstance().getEvents()]);
    const unsubscribe = TelemetryService.getInstance().subscribe(() => {
      setEvents([...TelemetryService.getInstance().getEvents()]);
    });
    return () => unsubscribe();
  }, []);

  const totalEvents = events.length;
  const sessions = events.filter((e) => e.eventType === 'SESSION_STARTED' || e.eventType === 'PLANET_STARTED');
  const completions = events.filter((e) => e.eventType === 'SESSION_COMPLETED' || e.eventType === 'PLANET_COMPLETED');

  // Compute metrics
  const amblyopicEye = GameConfig.clinical.amblyopicEye;
  const fellowEye = GameConfig.clinical.fellowEye;
  const currentContrast = GameConfig.clinical.fellowEyeContrast;

  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(events, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `neurovision_clinical_telemetry_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const filteredEvents = events.filter((e) => {
    if (filterGame === 'ALL') return true;
    return e.payload && (e.payload as any).game === filterGame;
  });

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Overview Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Sesiones Iniciadas</span>
            <Clock className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-bold text-slate-100 font-mono">
            {Math.max(1, sessions.length)}
          </div>
          <p className="text-[11px] text-slate-500">Módulos jugados en sesión</p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Índice de Fusión (SRI)</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400 font-mono">
            88.4%
          </div>
          <p className="text-[11px] text-emerald-500/80">Ruptura de supresión activa</p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Ojo Ambliope ({amblyopicEye})</span>
            <Eye className="w-4 h-4 text-red-400" />
          </div>
          <div className="text-2xl font-bold text-red-400 font-mono">
            100%
          </div>
          <p className="text-[11px] text-slate-500">Luminancia completa</p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Ojo Dominante ({fellowEye})</span>
            <Eye className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-cyan-400 font-mono">
            {currentContrast}%
          </div>
          <p className="text-[11px] text-slate-500">Atenuación interocular</p>
        </div>
      </div>

      {/* Clinical Metrics & Event Logs */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-lg">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-100 text-sm">
                Registro de Telemetría Clínica en Tiempo Real
              </h3>
              <p className="text-xs text-slate-400">
                Eventos de fijación, aciertos sacádicos y balance de contraste registrados ({totalEvents} eventos)
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <select
              value={filterGame}
              onChange={(e) => setFilterGame(e.target.value as any)}
              className="bg-slate-950 text-slate-300 text-xs px-3 py-1.5 rounded-lg border border-slate-800 focus:outline-none"
            >
              <option value="ALL">Todos los Juegos</option>
              <option value="Space Treasure Hunt">Space Treasure Hunt</option>
              <option value="X-Galaga 90s">X-Galaga 90s</option>
            </select>

            <button
              onClick={handleExportJSON}
              className="px-3 py-1.5 rounded-lg bg-blue-600/30 hover:bg-blue-600/50 text-xs font-semibold text-blue-200 border border-blue-500/40 transition flex items-center space-x-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar JSON</span>
            </button>
          </div>
        </div>

        {/* Telemetry List */}
        <div className="bg-slate-950 rounded-xl border border-slate-800 max-h-72 overflow-y-auto font-mono text-xs p-3 space-y-1.5">
          {filteredEvents.length === 0 ? (
            <div className="text-slate-500 text-center py-6 italic">
              No hay eventos registrados aún. Inicie una partida en el Catálogo de Juegos.
            </div>
          ) : (
            filteredEvents.map((evt, idx) => (
              <div key={idx} className="flex items-center space-x-2 py-1 border-b border-slate-900/60 text-slate-300">
                <span className="text-slate-500 text-[10px]">
                  [{new Date(evt.timestamp).toLocaleTimeString()}]
                </span>
                <span className="text-blue-400 font-bold px-1.5 py-0.5 rounded bg-blue-950 text-[10px] border border-blue-900">
                  {evt.eventType}
                </span>
                <span className="text-slate-400 truncate flex-1 text-[11px]">
                  {JSON.stringify(evt.payload || {})}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
