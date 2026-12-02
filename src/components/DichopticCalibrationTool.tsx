import React, { useState } from 'react';
import { Eye, Glasses, CheckCircle2, AlertCircle, RefreshCw, Sliders, Sparkles } from 'lucide-react';
import { GameConfig } from '../game/config/GameConfig';
import { ClinicalSettingsManager } from '../game/config/ClinicalSettingsManager';

export const DichopticCalibrationTool: React.FC = () => {
  const [testResult, setTestResult] = useState<'FUSION' | 'LEFT_SUPPRESSION' | 'RIGHT_SUPPRESSION' | 'DIPLOPPIA' | null>(null);
  const [contrast, setContrast] = useState(GameConfig.clinical.fellowEyeContrast);
  const amblyopicEye = GameConfig.clinical.amblyopicEye;

  const handleContrastChange = (val: number) => {
    setContrast(val);
    ClinicalSettingsManager.setFellowEyeContrast(val);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fadeIn">
      {/* Test Intro */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-purple-950/40 via-slate-900 to-slate-950 border border-purple-900/30">
        <div className="flex items-center space-x-2 text-purple-400 text-xs font-bold uppercase tracking-wider mb-1">
          <Glasses className="w-4 h-4" />
          <span>Protocolo de Calibración Dicóptica</span>
        </div>
        <h2 className="text-xl font-bold text-slate-100">
          Test de Supresión Interocular y Balance de Contraste
        </h2>
        <p className="text-xs text-slate-400 mt-1 max-w-2xl">
          Colóquese las gafas anaglifo (Rojo en ojo izquierdo, Cian en ojo derecho) o visor VR para comprobar si ambos ojos perciben simultáneamente sus canales sin que el ojo dominante suprima al ojo ambliope.
        </p>
      </div>

      {/* Visual Calibration Box */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-6 shadow-xl">
        <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
          <Eye className="w-4 h-4 text-blue-400" />
          <span>Diana de Verificación Óptica (Worth 4-Dot & Cross Simulator)</span>
        </h3>

        {/* Visual Target Area */}
        <div className="w-full h-64 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-center relative overflow-hidden">
          <div className="flex items-center space-x-12">
            {/* Red Channel Target (Left Eye) */}
            <div className="flex flex-col items-center space-y-2">
              <div
                className="w-20 h-20 rounded-full flex items-center justify-center shadow-lg"
                style={{
                  backgroundColor: '#ef4444',
                  boxShadow: '0 0 25px rgba(239, 68, 68, 0.4)',
                }}
              >
                <div className="w-8 h-2 bg-white rounded" />
                <div className="w-2 h-8 bg-white rounded -ml-5" />
              </div>
              <span className="text-[11px] font-mono font-bold text-red-400">Canal Rojo (OD/OS)</span>
            </div>

            {/* Fusion / Center Target */}
            <div className="flex flex-col items-center space-y-2">
              <div
                className="w-16 h-16 rounded-xl flex items-center justify-center border-2 border-white/80 shadow-lg"
                style={{
                  background: 'linear-gradient(135deg, rgba(239,68,68,0.7), rgba(6,182,212,0.7))',
                }}
              >
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <span className="text-[11px] font-mono font-bold text-slate-300">Fusión Binocular</span>
            </div>

            {/* Cyan Channel Target (Right Eye) */}
            <div className="flex flex-col items-center space-y-2">
              <div
                className="w-20 h-20 rounded-full flex items-center justify-center shadow-lg"
                style={{
                  backgroundColor: '#06b6d4',
                  opacity: contrast / 100,
                  boxShadow: '0 0 25px rgba(6, 182, 212, 0.4)',
                }}
              >
                <div className="w-6 h-6 rounded-full border-4 border-white" />
              </div>
              <span className="text-[11px] font-mono font-bold text-cyan-400">
                Canal Cian ({contrast}%)
              </span>
            </div>
          </div>
        </div>

        {/* Patient Feedback Prompt */}
        <div className="space-y-3">
          <label className="text-xs font-semibold text-slate-300 block">
            ¿Qué figuras visualiza el paciente con las gafas puestas?
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              onClick={() => setTestResult('FUSION')}
              className={`p-3.5 rounded-xl border text-left transition flex items-center space-x-3 ${
                testResult === 'FUSION'
                  ? 'bg-emerald-950/40 border-emerald-500 text-emerald-200'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800'
              }`}
            >
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <div className="font-bold text-xs">Ambas Figuras (Fusión)</div>
                <div className="text-[10px] opacity-80">Ve el círculo rojo y el cian a la vez</div>
              </div>
            </button>

            <button
              onClick={() => setTestResult('LEFT_SUPPRESSION')}
              className={`p-3.5 rounded-xl border text-left transition flex items-center space-x-3 ${
                testResult === 'LEFT_SUPPRESSION'
                  ? 'bg-amber-950/40 border-amber-500 text-amber-200'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800'
              }`}
            >
              <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <div className="font-bold text-xs">Solo Ve el Ojo Sano</div>
                <div className="text-[10px] opacity-80">Hay supresión del ojo ambliope</div>
              </div>
            </button>

            <button
              onClick={() => setTestResult('RIGHT_SUPPRESSION')}
              className={`p-3.5 rounded-xl border text-left transition flex items-center space-x-3 ${
                testResult === 'RIGHT_SUPPRESSION'
                  ? 'bg-rose-950/40 border-rose-500 text-rose-200'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800'
              }`}
            >
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
              <div>
                <div className="font-bold text-xs">Solo Ve el Ojo Ambliope</div>
                <div className="text-[10px] opacity-80">Contraste de ojo sano muy bajo</div>
              </div>
            </button>
          </div>
        </div>

        {/* Clinical Recommendation based on result */}
        {testResult && (
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-2">
            {testResult === 'FUSION' && (
              <div className="text-emerald-400 flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <p>
                  <strong>¡Calibración Óptima!</strong> El paciente experimenta fusión binocular estable. Puede comenzar su sesión con el nivel actual de contraste ({contrast}%).
                </p>
              </div>
            )}
            {testResult === 'LEFT_SUPPRESSION' && (
              <div className="text-amber-400 flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <p>
                  <strong>Recomendación:</strong> Reduzca el contraste del ojo dominante (deslice hacia 40-50%) hasta que el paciente perciba la cruz roja del ojo ambliope.
                </p>
              </div>
            )}
            {testResult === 'RIGHT_SUPPRESSION' && (
              <div className="text-rose-400 flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <p>
                  <strong>Recomendación:</strong> Aumente el contraste del ojo dominante (hacia 75-80%) para permitir estimulación binocular simultánea.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Fast Contrast Adjustment */}
        <div className="space-y-3 pt-2 border-t border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-emerald-400" />
              <span>Ajustar Contraste Relativo en Vivo</span>
            </span>
            <span className="text-sm font-bold font-mono text-emerald-400">
              {contrast}%
            </span>
          </div>

          <input
            type="range"
            min="5"
            max="100"
            step="1"
            value={contrast}
            onChange={(e) => handleContrastChange(Number(e.target.value))}
            className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
          />
        </div>
      </div>
    </div>
  );
};
