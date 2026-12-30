import React from 'react';
import { Gamepad2, Building2, Car, BarChart3, Sparkles, Fuel, Users } from 'lucide-react';

interface RoadFighterProposalSidebarProps {
  onSelectSector?: (sectorIndex: number) => void;
  currentSector?: number;
  embedded?: boolean;
}

export const RoadFighterProposalSidebar: React.FC<RoadFighterProposalSidebarProps> = ({
  onSelectSector,
  currentSector = 1,
  embedded = false,
}) => {
  const proposalItems = [
    {
      id: 1,
      title: 'Ambiente cubano',
      description: 'Escenario inspirado en el Malecón de La Habana, con edificios, faroles y la bandera.',
      icon: <Building2 className="w-5 h-5 text-sky-400 shrink-0" />,
      color: 'border-sky-500/40 bg-sky-950/20 hover:bg-sky-950/40',
      sectorIndex: 1,
    },
    {
      id: 2,
      title: 'Autos más realistas y claros',
      description: 'Diseños con color, luces y sombras que mejoran la lectura y la emoción.',
      icon: <Car className="w-5 h-5 text-blue-400 shrink-0" />,
      color: 'border-blue-500/40 bg-blue-950/20 hover:bg-blue-950/40',
      sectorIndex: 2,
    },
    {
      id: 3,
      title: 'Interfaz educativa y amigable',
      description: 'Información clara: sector, progreso, puntaje y controles con iconos y texto grande.',
      icon: <BarChart3 className="w-5 h-5 text-cyan-400 shrink-0" />,
      color: 'border-cyan-500/40 bg-cyan-950/20 hover:bg-cyan-950/40',
      sectorIndex: 3,
    },
    {
      id: 4,
      title: 'Efectos visuales',
      description: 'Iluminación, reflejos en el asfalto y neón para un estilo moderno y atractivo.',
      icon: <Sparkles className="w-5 h-5 text-purple-400 shrink-0" />,
      color: 'border-purple-500/40 bg-purple-950/20 hover:bg-purple-950/40',
      sectorIndex: 4,
    },
    {
      id: 5,
      title: 'Elementos de juego',
      description: 'Combustible, turbo y progreso de sector para mantener la motivación.',
      icon: <Fuel className="w-5 h-5 text-amber-400 shrink-0" />,
      color: 'border-amber-500/40 bg-amber-950/20 hover:bg-amber-950/40',
      sectorIndex: 5,
    },
    {
      id: 6,
      title: 'Diseño inclusivo',
      description: 'Colores de alto contraste, texto legible y controles simples, ideal para estudiantes.',
      icon: <Users className="w-5 h-5 text-emerald-400 shrink-0" />,
      color: 'border-emerald-500/40 bg-emerald-950/20 hover:bg-emerald-950/40',
      sectorIndex: 1,
    },
  ];

  return (
    <div
      className={
        embedded
          ? 'w-full flex flex-col gap-2.5'
          : 'w-full lg:w-80 shrink-0 bg-slate-900/95 border border-blue-500/30 rounded-2xl p-4 flex flex-col gap-3 shadow-2xl backdrop-blur'
      }
    >
      {!embedded && (
        <div className="flex items-center space-x-2.5 px-3 py-2 rounded-xl bg-blue-950/80 border border-blue-500/40 text-blue-300">
          <Gamepad2 className="w-5 h-5 text-blue-400 shrink-0" />
          <h2 className="font-bold text-sm text-slate-100 tracking-tight">
            Propuesta de Mejora
          </h2>
        </div>
      )}

      {/* 6 Proposal Cards */}
      <div
        className={`flex flex-col gap-2.5 ${
          embedded ? '' : 'overflow-y-auto max-h-[580px] pr-1'
        }`}
      >
        {proposalItems.map((item) => (
          <button
            type="button"
            key={item.id}
            onClick={() => onSelectSector && onSelectSector(item.sectorIndex)}
            className={`touch-btn w-full text-left p-3 rounded-xl border transition-all duration-200 cursor-pointer flex items-start space-x-3 group ${item.color} ${
              currentSector === item.sectorIndex ? 'ring-2 ring-blue-400 shadow-lg scale-[1.01]' : ''
            }`}
          >
            <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 shrink-0 group-hover:scale-110 transition-transform">
              {item.icon}
            </div>
            <div className="space-y-0.5 min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-xs text-slate-100 group-hover:text-blue-300 transition-colors">
                  {item.title}
                </h3>
                <span className="text-[10px] font-black text-blue-300/90 tabular-nums shrink-0">
                  S{item.sectorIndex}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">
                {item.description}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
