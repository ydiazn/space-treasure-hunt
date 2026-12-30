import React, { useState, useEffect } from 'react';
import { Eye as EyeIcon, Sliders, RotateCcw, X, Check, ShieldCheck, Sparkles, Activity, Glasses, Layers, Palette } from 'lucide-react';
import { GameConfig } from '../game/config/GameConfig';
import { ClinicalSettingsManager } from '../game/config/ClinicalSettingsManager';
import { Eye as EyeType, DichopticTechnology, AnaglyphVariant } from '../types';

interface ClinicalSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ClinicalSettingsModal: React.FC<ClinicalSettingsModalProps> = ({ isOpen, onClose }) => {
  const [amblyopicEye, setAmblyopicEyeState] = useState<EyeType>(GameConfig.clinical.amblyopicEye);
  const [contrast, setContrastState] = useState<number>(GameConfig.clinical.fellowEyeContrast ?? 70);
  const [technology, setTechnologyState] = useState<DichopticTechnology>(GameConfig.dichoptic.technology);
  const [anaglyphVariant, setAnaglyphVariantState] = useState<AnaglyphVariant>(GameConfig.dichoptic.anaglyphVariant ?? 'FULL_COLOR');
  const [stereo3D, setStereo3DState] = useState<boolean>(GameConfig.dichoptic.stereoDisparityEnabled ?? false);

  useEffect(() => {
    const unsubscribe = ClinicalSettingsManager.subscribe(() => {
      setAmblyopicEyeState(GameConfig.clinical.amblyopicEye);
      setContrastState(GameConfig.clinical.fellowEyeContrast ?? 70);
      setTechnologyState(GameConfig.dichoptic.technology);
      setAnaglyphVariantState(GameConfig.dichoptic.anaglyphVariant ?? 'FULL_COLOR');
      setStereo3DState(GameConfig.dichoptic.stereoDisparityEnabled ?? false);
    });
    return () => unsubscribe();
  }, []);

  if (!isOpen) return null;

  const handleEyeChange = (eye: EyeType) => {
    setAmblyopicEyeState(eye);
    ClinicalSettingsManager.setAmblyopicEye(eye);
  };

  const handleContrastChange = (val: number) => {
    setContrastState(val);
    ClinicalSettingsManager.setFellowEyeContrast(val);
  };

  const handleTechnologyChange = (tech: DichopticTechnology) => {
    setTechnologyState(tech);
    ClinicalSettingsManager.setDichopticTechnology(tech);
  };

  const handleVariantChange = (variant: AnaglyphVariant) => {
    setAnaglyphVariantState(variant);
    ClinicalSettingsManager.setAnaglyphVariant(variant);
  };

  const handleStereo3DChange = (enabled: boolean) => {
    setStereo3DState(enabled);
    ClinicalSettingsManager.setStereoDisparityEnabled(enabled);
  };

  const handleResetDefaults = () => {
    ClinicalSettingsManager.setAmblyopicEye('LEFT');
    ClinicalSettingsManager.setFellowEyeContrast(70);
    ClinicalSettingsManager.setDichopticTechnology('ANAGLYPH');
    ClinicalSettingsManager.setAnaglyphVariant('FULL_COLOR');
    ClinicalSettingsManager.setStereoDisparityEnabled(false);
  };

  const fellowEye: EyeType = amblyopicEye === 'LEFT' ? 'RIGHT' : 'LEFT';
  const amblyopicColor = amblyopicEye === 'LEFT' ? 'text-red-400 border-red-500/40 bg-red-950/30' : 'text-cyan-400 border-cyan-500/40 bg-cyan-950/30';
  const fellowColor = fellowEye === 'RIGHT' ? 'text-cyan-400 border-cyan-500/40 bg-cyan-950/30' : 'text-red-400 border-red-500/40 bg-red-950/30';

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-end sm:items-center justify-center p-2 sm:p-4 animate-fadeIn">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full max-h-[92dvh] shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-3.5 sm:p-5 border-b border-slate-800 flex items-center justify-between gap-2 bg-slate-950/60 shrink-0">
          <div className="flex items-center space-x-2.5 sm:space-x-3 min-w-0">
            <div className="p-2 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400 shrink-0">
              <Sliders className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-bold text-slate-100 text-sm sm:text-lg leading-tight truncate">
                Rebalanceo de Contraste y Configuración
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                Ajuste en tiempo real para tratamiento dicóptico binocular
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="touch-btn min-w-[40px] min-h-[40px] p-2 rounded-xl text-slate-300 hover:text-slate-100 bg-slate-800 hover:bg-slate-700 flex items-center justify-center shrink-0 transition"
            title="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 space-y-5 sm:space-y-6 overflow-y-auto text-sm flex-1 min-h-0">
          {/* Binocular Mode Callout */}
          <div className="p-3 sm:p-3.5 rounded-xl bg-indigo-950/40 border border-indigo-800/40 flex items-start space-x-3 text-indigo-200 text-xs">
            <Sparkles className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Modo Binocular Activo:</strong> Todos los cambios de tecnología, variante de color, ojo ambliope, contraste o visión 3D surten efecto inmediatamente en la partida iniciada.
            </p>
          </div>

          {/* Section 1: Dichoptic Technology Selection */}
          <div className="space-y-3">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Glasses className="w-4 h-4 text-purple-400" />
              <span>1. Técnica / Dispositivo Dicóptico</span>
            </label>
            <p className="text-xs text-slate-400">
              Seleccione la técnica de visualización utilizada:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => handleTechnologyChange('ANAGLYPH')}
                className={`p-3.5 rounded-xl border text-left transition flex flex-col justify-between space-y-2 relative overflow-hidden ${
                  technology === 'ANAGLYPH'
                    ? 'bg-purple-950/40 border-purple-500 shadow-lg shadow-purple-950/50 text-purple-200'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm flex items-center gap-1.5">
                    🔴🔵 Anaglifo
                  </span>
                  {technology === 'ANAGLYPH' && (
                    <span className="p-1 rounded-full bg-purple-500 text-slate-950">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                </div>
                <div className="text-[11px] opacity-80">
                  Gafas Rojo / Cian (Superposición de Canales)
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleTechnologyChange('GOOGLE_CARDBOARD')}
                className={`p-3.5 rounded-xl border text-left transition flex flex-col justify-between space-y-2 relative overflow-hidden ${
                  technology === 'GOOGLE_CARDBOARD'
                    ? 'bg-blue-950/40 border-blue-500 shadow-lg shadow-blue-950/50 text-blue-200'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm flex items-center gap-1.5">
                    🥽 Google Cardboard
                  </span>
                  {technology === 'GOOGLE_CARDBOARD' && (
                    <span className="p-1 rounded-full bg-blue-500 text-slate-950">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                </div>
                <div className="text-[11px] opacity-80">
                  Gafas VR (Pantalla Dividida Lado a Lado / SBS)
                </div>
              </button>
            </div>
          </div>

          {/* Section 2: Anaglyph Variant Selector (Shown when Anaglyph active) */}
          {technology === 'ANAGLYPH' && (
            <div className="space-y-3 pt-2 border-t border-slate-800 animate-fadeIn">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-pink-400" />
                <span>2. Variante de Anaglifo (Control de Rivalidad Retiniana)</span>
              </label>
              <p className="text-xs text-slate-400">
                Seleccione el modo de procesamiento de color para optimizar el confort y la fusión binocular:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleVariantChange('FULL_COLOR')}
                  className={`p-3 rounded-xl border text-left transition flex flex-col justify-between space-y-1.5 relative overflow-hidden ${
                    anaglyphVariant === 'FULL_COLOR'
                      ? 'bg-pink-950/40 border-pink-500 shadow-md text-pink-200'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs flex items-center gap-1">
                      🎨 Full-Color
                    </span>
                    {anaglyphVariant === 'FULL_COLOR' && (
                      <span className="p-0.5 rounded-full bg-pink-500 text-slate-950">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] opacity-80 leading-snug">
                    Color RGB original completo en ambos ojos
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleVariantChange('HALF_COLOR')}
                  className={`p-3 rounded-xl border text-left transition flex flex-col justify-between space-y-1.5 relative overflow-hidden ${
                    anaglyphVariant === 'HALF_COLOR'
                      ? 'bg-amber-950/40 border-amber-400 shadow-md text-amber-200'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs flex items-center gap-1">
                      🌗 Half-Color <span className="text-[9px] text-amber-400 font-normal">★ Top</span>
                    </span>
                    {anaglyphVariant === 'HALF_COLOR' && (
                      <span className="p-0.5 rounded-full bg-amber-400 text-slate-950">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] opacity-80 leading-snug">
                    Ojo rojo monocromo (sin rivalidad), ojo cian a color
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleVariantChange('MONOCHROME')}
                  className={`p-3 rounded-xl border text-left transition flex flex-col justify-between space-y-1.5 relative overflow-hidden ${
                    anaglyphVariant === 'MONOCHROME'
                      ? 'bg-emerald-950/40 border-emerald-400 shadow-md text-emerald-200'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs flex items-center gap-1">
                      🏁 Monocromo
                    </span>
                    {anaglyphVariant === 'MONOCHROME' && (
                      <span className="p-0.5 rounded-full bg-emerald-400 text-slate-950">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] opacity-80 leading-snug">
                    Ambos ojos en escala de grises. Cero rivalidad o crosstalk
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* Section 3: 3D Stereoscopic Option */}
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-cyan-400" />
              <span>3. Modo 3D Estereoscópico (Profundidad Parallax)</span>
            </label>
            <p className="text-xs text-slate-400">
              Convierte el juego en 3D introduciendo disparidad de profundidad entre ambos ojos:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => handleStereo3DChange(false)}
                className={`p-3.5 rounded-xl border text-left transition flex flex-col justify-between space-y-2 relative overflow-hidden ${
                  !stereo3D
                    ? 'bg-slate-800/80 border-slate-500 shadow-lg text-slate-200'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm flex items-center gap-1.5">
                    📺 2D Plano (Desactivado)
                  </span>
                  {!stereo3D && (
                    <span className="p-1 rounded-full bg-slate-400 text-slate-950">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                </div>
                <div className="text-[11px] opacity-80">
                  Vista 2D plana tradicional sin desplazamiento
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleStereo3DChange(true)}
                className={`p-3.5 rounded-xl border text-left transition flex flex-col justify-between space-y-2 relative overflow-hidden ${
                  stereo3D
                    ? 'bg-cyan-950/40 border-cyan-400 shadow-lg shadow-cyan-950/50 text-cyan-200'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm flex items-center gap-1.5">
                    🕶️ 3D Estereoscópico
                  </span>
                  {stereo3D && (
                    <span className="p-1 rounded-full bg-cyan-400 text-slate-950">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                </div>
                <div className="text-[11px] opacity-80">
                  Profundidad 3D con disparidad binocular
                </div>
              </button>
            </div>
          </div>

          {/* Section 4: Amblyopic Eye Selection */}
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <EyeIcon className="w-4 h-4 text-blue-400" />
              <span>4. Selección del Ojo Ambliope (Ojo Vago)</span>
            </label>
            <p className="text-xs text-slate-400">
              Seleccione cuál de sus ojos requiere entrenamiento (recibirá el 100% de contraste visual):
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => handleEyeChange('LEFT')}
                className={`p-3.5 rounded-xl border text-left transition flex flex-col justify-between space-y-2 relative overflow-hidden ${
                  amblyopicEye === 'LEFT'
                    ? 'bg-red-950/40 border-red-500 shadow-lg shadow-red-950/50 text-red-200'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm">Ojo Izquierdo</span>
                  {amblyopicEye === 'LEFT' && (
                    <span className="p-1 rounded-full bg-red-500 text-slate-950">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                </div>
                <div className="text-[11px] opacity-80">
                  {technology === 'ANAGLYPH' ? 'Filtro Rojo • Contraste 100%' : 'Vista Izquierda • Contraste 100%'}
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleEyeChange('RIGHT')}
                className={`p-3.5 rounded-xl border text-left transition flex flex-col justify-between space-y-2 relative overflow-hidden ${
                  amblyopicEye === 'RIGHT'
                    ? 'bg-cyan-950/40 border-cyan-500 shadow-lg shadow-cyan-950/50 text-cyan-200'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm">Ojo Derecho</span>
                  {amblyopicEye === 'RIGHT' && (
                    <span className="p-1 rounded-full bg-cyan-400 text-slate-950">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                </div>
                <div className="text-[11px] opacity-80">
                  {technology === 'ANAGLYPH' ? 'Filtro Cian • Contraste 100%' : 'Vista Derecha • Contraste 100%'}
                </div>
              </button>
            </div>
          </div>

          {/* Section 5: Fellow Eye Relative Contrast Slider */}
          <div className="space-y-4 pt-2 border-t border-slate-800">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-emerald-400" />
                <span>5. Contraste Relativo del Ojo Sano ({fellowEye === 'LEFT' ? 'Izquierdo' : 'Derecho'})</span>
              </label>
              <span className="text-lg font-bold font-mono text-emerald-400 bg-slate-950 px-3 py-1 rounded-lg border border-slate-800 shadow-inner">
                {contrast}%
              </span>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Disminuya el contraste en el ojo dominante para equilibrar la supresión interocular.
              Rango disponible: <strong>5%</strong> (máxima atenuación) a <strong>100%</strong> (contraste completo).
            </p>

            {/* Slider */}
            <div className="space-y-2">
              <input
                type="range"
                min="5"
                max="100"
                step="1"
                value={contrast}
                onChange={(e) => handleContrastChange(Number(e.target.value))}
                className="w-full h-2.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-mono px-0.5">
                <span>5% (Mínimo)</span>
                <span className="text-emerald-400 font-semibold">70% (Predeterminado)</span>
                <span>100% (Igual)</span>
              </div>
            </div>

            {/* Presets Quick Buttons */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs text-slate-500 mr-1">Presets:</span>
              {[25, 50, 70, 100].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleContrastChange(preset)}
                  className={`touch-btn min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold border transition tabular-nums ${
                    contrast === preset
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-md'
                      : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  {preset}% {preset === 70 && '★'}
                </button>
              ))}
            </div>
          </div>

          {/* Realtime Summary Card */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <h4 className="text-xs font-semibold uppercase text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-blue-400" />
              <span>Resumen de Balance Visual en Vivo</span>
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="p-2 rounded-lg border border-purple-500/30 bg-purple-950/20">
                <div className="font-semibold text-[10px] text-purple-300">Técnica</div>
                <div className="text-xs font-bold mt-0.5 text-slate-200">
                  {technology === 'ANAGLYPH'
                    ? `🔴🔵 ${anaglyphVariant === 'HALF_COLOR' ? 'Half-Color' : anaglyphVariant === 'MONOCHROME' ? 'Monocromo' : 'Full-Color'}`
                    : '🥽 Cardboard'}
                </div>
              </div>
              <div className="p-2 rounded-lg border border-cyan-500/30 bg-cyan-950/20">
                <div className="font-semibold text-[10px] text-cyan-300">Modo 3D</div>
                <div className="text-xs font-bold mt-0.5 text-slate-200">
                  {stereo3D ? '🕶️ 3D Activado' : '📺 2D Plano'}
                </div>
              </div>
              <div className={`p-2 rounded-lg border ${amblyopicColor}`}>
                <div className="font-semibold text-[10px] opacity-80">Ambliope ({amblyopicEye})</div>
                <div className="text-xs font-bold mt-0.5">Contraste: 100%</div>
              </div>
              <div className={`p-2 rounded-lg border ${fellowColor}`}>
                <div className="font-semibold text-[10px] opacity-80">Sano ({fellowEye})</div>
                <div className="text-xs font-bold mt-0.5">Contraste: {contrast}%</div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Controls */}
        <div className="p-3.5 sm:p-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between gap-2 shrink-0 safe-pb">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="touch-btn min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-slate-100 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 transition flex items-center space-x-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restablecer</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="touch-btn min-h-[42px] px-5 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 border border-blue-400/50 transition shadow-lg shadow-blue-900/30"
          >
            Aplicar y Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
