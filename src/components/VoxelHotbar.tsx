import React from 'react';
import { VoxelBlockId, VoxelGameMode } from '../game/scenes/voxelCraftData';

export interface HotbarSlotDef {
  id: VoxelBlockId;
  label: string;
}

export const HOTBAR_SLOTS: HotbarSlotDef[] = [
  { id: 'dirt', label: 'Tierra' },
  { id: 'cobble', label: 'Piedra' },
  { id: 'wood', label: 'Madera' },
  { id: 'glass', label: 'Cristal' },
  { id: 'planks', label: 'Tablón' },
  { id: 'ladder', label: 'Escalera' },
  { id: 'lantern', label: 'Farol' },
  { id: 'torch', label: 'Antorcha' },
];

/**
 * Crisp isometric 3D voxel cube / item icon rendered as lightweight inline SVG.
 */
export const VoxelBlockSwatch: React.FC<{ blockId: VoxelBlockId; className?: string }> = ({
  blockId,
  className = 'w-7 h-7',
}) => {
  switch (blockId) {
    case 'dirt':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          {/* Top face */}
          <polygon points="16,3 28,9.5 16,16 4,9.5" fill="#a85b30" stroke="#421f0e" strokeWidth="1.2" />
          {/* Left face */}
          <polygon points="4,9.5 16,16 16,29 4,22.5" fill="#8a4826" stroke="#421f0e" strokeWidth="1.2" />
          {/* Right face */}
          <polygon points="28,9.5 16,16 16,29 28,22.5" fill="#633118" stroke="#421f0e" strokeWidth="1.2" />
          {/* Soil flecks */}
          <rect x="13" y="7" width="3" height="2" fill="#c77a4a" />
          <rect x="19" y="10" width="3" height="2" fill="#73391c" />
          <rect x="7" y="15" width="3" height="3" fill="#b36538" />
          <rect x="11" y="21" width="3" height="3" fill="#5e2d14" />
          <rect x="20" y="18" width="4" height="3" fill="#4f2612" />
        </svg>
      );

    case 'cobble':
    case 'stone':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          {/* Top face */}
          <polygon points="16,3 28,9.5 16,16 4,9.5" fill="#9a9a9a" stroke="#2c2c2c" strokeWidth="1.2" />
          {/* Left face */}
          <polygon points="4,9.5 16,16 16,29 4,22.5" fill="#7a7a7a" stroke="#2c2c2c" strokeWidth="1.2" />
          {/* Right face */}
          <polygon points="28,9.5 16,16 16,29 28,22.5" fill="#595959" stroke="#2c2c2c" strokeWidth="1.2" />
          {/* Masonry seams & stone highlights */}
          <line x1="4" y1="16" x2="16" y2="22.5" stroke="#424242" strokeWidth="1.2" />
          <line x1="16" y1="22.5" x2="28" y2="16" stroke="#363636" strokeWidth="1.2" />
          <line x1="10" y1="12.8" x2="10" y2="19.2" stroke="#424242" strokeWidth="1.1" />
          <line x1="22" y1="19.2" x2="22" y2="25.5" stroke="#363636" strokeWidth="1.1" />
          <polygon points="16,5.5 22.5,9 16,12.5 9.5,9" fill="#b3b3b3" opacity="0.55" />
        </svg>
      );

    case 'wood':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          {/* Top cut-log ring face */}
          <polygon points="16,3 28,9.5 16,16 4,9.5" fill="#d9a566" stroke="#45210c" strokeWidth="1.2" />
          <ellipse cx="16" cy="9.5" rx="6.2" ry="3.2" fill="none" stroke="#8a4b22" strokeWidth="1.3" />
          <ellipse cx="16" cy="9.5" rx="2.7" ry="1.4" fill="#9c5a2c" />
          {/* Left bark face */}
          <polygon points="4,9.5 16,16 16,29 4,22.5" fill="#82451e" stroke="#45210c" strokeWidth="1.2" />
          {/* Right bark face */}
          <polygon points="28,9.5 16,16 16,29 28,22.5" fill="#5c2e11" stroke="#45210c" strokeWidth="1.2" />
          {/* Vertical bark grain */}
          <line x1="8" y1="12" x2="8" y2="24" stroke="#592c10" strokeWidth="1.5" />
          <line x1="12" y1="14" x2="12" y2="26.5" stroke="#a35e2e" strokeWidth="1.4" />
          <line x1="20" y1="14" x2="20" y2="26.5" stroke="#421f0a" strokeWidth="1.5" />
          <line x1="24" y1="12" x2="24" y2="24" stroke="#753d19" strokeWidth="1.3" />
        </svg>
      );

    case 'glass':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          {/* Translucent icy crystal cube */}
          <polygon points="16,3 28,9.5 16,16 4,9.5" fill="#7dd3fc" fillOpacity="0.48" stroke="#bae6fd" strokeWidth="1.4" />
          <polygon points="4,9.5 16,16 16,29 4,22.5" fill="#38bdf8" fillOpacity="0.35" stroke="#7dd3fc" strokeWidth="1.4" />
          <polygon points="28,9.5 16,16 16,29 28,22.5" fill="#0284c7" fillOpacity="0.4" stroke="#7dd3fc" strokeWidth="1.4" />
          {/* Crisp inner glass reflection streaks */}
          <line x1="7" y1="14" x2="13" y2="18.5" stroke="#f0f9ff" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="8" y1="19" x2="11" y2="21.2" stroke="#e0f2fe" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="19" y1="18" x2="25" y2="14" stroke="#bae6fd" strokeWidth="1.6" strokeLinecap="round" />
          <polygon points="16,5.5 23,9.5 16,13.2 9,9.5" fill="#e0f2fe" fillOpacity="0.45" />
        </svg>
      );

    case 'planks':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <polygon points="16,3 28,9.5 16,16 4,9.5" fill="#e0a969" stroke="#5c3413" strokeWidth="1.2" />
          <polygon points="4,9.5 16,16 16,29 4,22.5" fill="#c28040" stroke="#5c3413" strokeWidth="1.2" />
          <polygon points="28,9.5 16,16 16,29 28,22.5" fill="#995d28" stroke="#5c3413" strokeWidth="1.2" />
          {/* Plank board seams */}
          <line x1="4" y1="14" x2="16" y2="20.5" stroke="#754319" strokeWidth="1.2" />
          <line x1="4" y1="18.5" x2="16" y2="25" stroke="#754319" strokeWidth="1.2" />
          <line x1="16" y1="20.5" x2="28" y2="14" stroke="#5c3413" strokeWidth="1.2" />
          <line x1="16" y1="25" x2="28" y2="18.5" stroke="#5c3413" strokeWidth="1.2" />
        </svg>
      );

    case 'ladder':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="7" y="3" width="3.5" height="26" rx="0.8" fill="#c77e3b" stroke="#542c0f" strokeWidth="1.1" />
          <rect x="21.5" y="3" width="3.5" height="26" rx="0.8" fill="#c77e3b" stroke="#542c0f" strokeWidth="1.1" />
          <rect x="9.5" y="7" width="13" height="3" rx="0.6" fill="#e2a562" stroke="#542c0f" strokeWidth="1" />
          <rect x="9.5" y="14.5" width="13" height="3" rx="0.6" fill="#e2a562" stroke="#542c0f" strokeWidth="1" />
          <rect x="9.5" y="22" width="13" height="3" rx="0.6" fill="#e2a562" stroke="#542c0f" strokeWidth="1" />
        </svg>
      );

    case 'lantern':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M13 5 H19 V8 H13 Z" fill="#475569" stroke="#1e293b" strokeWidth="1" />
          <rect x="9" y="8" width="14" height="3" rx="1" fill="#334155" stroke="#0f172a" strokeWidth="1" />
          <rect x="10" y="11" width="12" height="13" rx="1.2" fill="#f59e0b" stroke="#334155" strokeWidth="1.6" />
          <rect x="12.5" y="13.5" width="7" height="8" rx="0.8" fill="#fef08a" />
          <rect x="9" y="24" width="14" height="3.5" rx="1" fill="#334155" stroke="#0f172a" strokeWidth="1" />
        </svg>
      );

    case 'torch':
    default:
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="13.5" y="13" width="5" height="16" rx="1" fill="#9a5626" stroke="#45210c" strokeWidth="1.2" />
          <polygon points="16,3 21.5,11 19,15 13,15 10.5,11" fill="#f97316" stroke="#9a3412" strokeWidth="1" />
          <polygon points="16,6 19,11.5 16,14 13,11.5" fill="#fef08a" />
        </svg>
      );
  }
};

interface VoxelHotbarProps {
  activeBlockId: VoxelBlockId;
  inventory: Record<VoxelBlockId, number>;
  mode: VoxelGameMode;
  onSelectSlot: (index: number) => void;
}

export const VoxelHotbar: React.FC<VoxelHotbarProps> = ({
  activeBlockId,
  inventory,
  mode,
  onSelectSlot,
}) => {
  const activeSlot = HOTBAR_SLOTS.find((s) => s.id === activeBlockId) ?? HOTBAR_SLOTS[0];
  const activeQty = inventory[activeSlot.id] ?? 0;

  return (
    <div className="flex flex-col items-center gap-1" role="toolbar" aria-label="Inventario rápido de bloques">
      {/* Classic Minecraft floating item caption */}
      <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-200 leading-none select-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
        <span className="font-bold text-white">{activeSlot.label}</span>
        <span className="text-zinc-500" aria-hidden="true">·</span>
        <span className="tabular-nums text-zinc-300">
          {mode === 'creative' ? '∞' : `${activeQty} disp.`}
        </span>
        <span className="hidden sm:inline text-zinc-500" aria-hidden="true">·</span>
        <span className="hidden sm:inline text-zinc-400">Clic Der colocar · [1–8] / Rueda</span>
      </div>

      {/* 8-Slot Minecraft Stone-Bevel Hotbar */}
      <div className="flex items-center gap-0.5 p-1 rounded-none bg-[#181818]/92 border-2 border-[#3f3f46] shadow-[inset_0_2px_0_rgba(0,0,0,0.65)]">
        {HOTBAR_SLOTS.map((slot, idx) => {
          const isSelected = slot.id === activeBlockId;
          const qty = inventory[slot.id] ?? 0;
          const isEmpty = mode === 'survival' && qty <= 0;

          return (
            <button
              key={slot.id}
              type="button"
              onClick={() => onSelectSlot(idx)}
              aria-pressed={isSelected}
              aria-label={`Seleccionar ${slot.label} (tecla ${idx + 1})`}
              title={`${slot.label} [${idx + 1}] — ${mode === 'creative' ? 'Infinito' : `${qty} en inventario`}`}
              className={`relative w-11 h-11 sm:w-12 sm:h-12 rounded-none flex flex-col items-center justify-center transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                isSelected
                  ? 'bg-[#6b6b6b] border-[3px] border-white shadow-[inset_0_0_0_2px_#27272a] z-10 scale-[1.03]'
                  : isEmpty
                  ? 'bg-[#2b2b2b] border-2 border-t-[#141414] border-l-[#141414] border-b-[#585858] border-r-[#585858] hover:bg-[#383838] opacity-65'
                  : 'bg-[#373737] border-2 border-t-[#1c1c1c] border-l-[#1c1c1c] border-b-[#666666] border-r-[#666666] hover:bg-[#474747]'
              }`}
            >
              {/* Slot hotkey number */}
              <span
                className={`absolute top-0.5 left-1 text-[9px] font-mono font-bold tabular-nums leading-none ${
                  isSelected ? 'text-white' : 'text-zinc-400'
                }`}
              >
                {idx + 1}
              </span>

              {/* Isometric 3D Block Icon */}
              <VoxelBlockSwatch
                blockId={slot.id}
                className={`w-6 h-6 sm:w-7 sm:h-7 ${isSelected ? 'scale-105' : ''}`}
              />

              {/* Stack count */}
              <span
                className={`absolute bottom-0.5 right-1 text-[10px] font-mono font-bold tabular-nums leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)] ${
                  isEmpty
                    ? 'text-rose-400'
                    : isSelected
                    ? 'text-white'
                    : 'text-zinc-100'
                }`}
              >
                {mode === 'creative' ? '∞' : qty}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
