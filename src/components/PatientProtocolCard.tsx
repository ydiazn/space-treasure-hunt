import React, { useState } from 'react';
import { User, Calendar, CheckSquare, Clock, ShieldCheck, Edit3, Save, Award } from 'lucide-react';
import { GameConfig } from '../game/config/GameConfig';

export const PatientProtocolCard: React.FC = () => {
  const [patientName, setPatientName] = useState('Lucas Morales');
  const [patientAge, setPatientAge] = useState('11 años');
  const [diagnosis, setDiagnosis] = useState('Ambliopía Estrábica OD (Ojo Derecho)');
  const [prescribedMinutes, setPrescribedMinutes] = useState('20 min/día (5 días/semana)');
  const [notes, setNotes] = useState('Buena adherencia. Se recomienda alternar entre Space Treasure Hunt (exploración) y X-Galaga 90s (sacádico).');
  const [isEditing, setIsEditing] = useState(false);

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fadeIn">
      {/* Patient Header */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-3">
            <div className="p-3 rounded-2xl bg-blue-600/20 border border-blue-500/30 text-blue-400">
              <User className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-lg font-bold text-slate-100">{patientName}</h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800">
                  Activo
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Ficha Clínica • ID Paciente: <span className="font-mono">NV-2026-088</span> • Edad: {patientAge}
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsEditing(!isEditing)}
            className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 border border-slate-700 transition flex items-center space-x-1.5"
          >
            {isEditing ? <Save className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
            <span>{isEditing ? 'Guardar Ficha' : 'Editar Ficha'}</span>
          </button>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Diagnóstico Clínico</span>
            {isEditing ? (
              <input
                type="text"
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200 mt-1"
              />
            ) : (
              <div className="font-bold text-slate-200">{diagnosis}</div>
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Posología / Tiempo Prescrito</span>
            {isEditing ? (
              <input
                type="text"
                value={prescribedMinutes}
                onChange={(e) => setPrescribedMinutes(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200 mt-1"
              />
            ) : (
              <div className="font-bold text-slate-200">{prescribedMinutes}</div>
            )}
          </div>
        </div>

        {/* Clinical Observations */}
        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1 text-xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase">Notas de Seguimiento & Plan</span>
          {isEditing ? (
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200 mt-1 h-20"
            />
          ) : (
            <p className="text-slate-300 leading-relaxed">{notes}</p>
          )}
        </div>
      </div>

      {/* Therapy Schedule Checklist */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
        <h3 className="font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
          <Calendar className="w-4 h-4 text-blue-400" />
          <span>Cumplimiento Semanal de Terapia (Semana en Curso)</span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
          {['Lunes (20 min)', 'Martes (20 min)', 'Miércoles (20 min)', 'Jueves (20 min)', 'Viernes (20 min)'].map((day, idx) => (
            <div
              key={idx}
              className={`p-3 rounded-xl border flex flex-col items-center justify-center text-center space-y-1.5 ${
                idx < 4
                  ? 'bg-emerald-950/30 border-emerald-800/50 text-emerald-300'
                  : 'bg-slate-950 border-slate-800 text-slate-400'
              }`}
            >
              <CheckSquare className={`w-4 h-4 ${idx < 4 ? 'text-emerald-400' : 'text-slate-600'}`} />
              <span className="text-[11px] font-bold">{day}</span>
              <span className="text-[10px] opacity-75">{idx < 4 ? 'Completado ✓' : 'Pendiente'}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
