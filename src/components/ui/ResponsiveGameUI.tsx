import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Info, X } from 'lucide-react';

/**
 * Reusable bottom-sheet (mobile portrait) / side-modal (landscape & tablet) container.
 * Never overflows viewport, respects safe areas, and closes cleanly on backdrop tap or Escape.
 */
export interface ExpandableSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  accentClass?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const ExpandableSheet: React.FC<ExpandableSheetProps> = ({
  open,
  onClose,
  title,
  subtitle,
  accentClass = 'border-slate-700/90 bg-slate-950/96',
  children,
  maxWidthClass = 'max-w-lg',
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-950/75 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${maxWidthClass} max-h-[86dvh] rounded-t-3xl sm:rounded-2xl border shadow-2xl flex flex-col overflow-hidden safe-pb ${accentClass}`}
      >
        {/* Drag affordance on phones */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-slate-600/80" />
        </div>

        <div className="px-4 py-3 border-b border-slate-800/90 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-extrabold text-slate-50 truncate leading-tight">
              {title}
            </h3>
            {subtitle && (
              <p className="text-[11px] text-slate-400 truncate mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 flex items-center justify-center shrink-0 active:scale-95 transition-transform cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3 text-xs text-slate-200">
          {children}
        </div>
      </div>
    </div>
  );
};

/**
 * Responsive horizontal tab strip with >=44px touch hitboxes and single-line labels.
 */
export interface ResponsiveTabItem<T extends string = string> {
  id: T;
  label: string;
  badge?: string | number;
  icon?: React.ReactNode;
}

export interface ResponsiveTabBarProps<T extends string = string> {
  tabs: ReadonlyArray<ResponsiveTabItem<T>>;
  activeId: T;
  onChange: (id: T) => void;
  activeClass?: string;
  inactiveClass?: string;
  className?: string;
}

export function ResponsiveTabBar<T extends string = string>({
  tabs,
  activeId,
  onChange,
  activeClass = 'bg-blue-600 text-white border-blue-400',
  inactiveClass = 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800',
  className = '',
}: ResponsiveTabBarProps<T>) {
  return (
    <div
      className={`flex items-center gap-1.5 overflow-x-auto no-scrollbar ${className}`}
      role="tablist"
    >
      {tabs.map((tab) => {
        const active = tab.id === activeId;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-95 transition-transform cursor-pointer ${
              active ? activeClass : inactiveClass
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.badge !== undefined && tab.badge !== '' && (
              <span className="px-1.5 py-0.5 rounded-md bg-slate-950/60 text-[10px] font-black tabular-nums">
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Touch-first action button with pointer capture, hold & release callbacks,
 * minimum 44px hitbox, and immediate pressed visual feedback.
 */
export interface TouchActionButtonProps {
  label: string;
  sublabel?: string;
  icon?: React.ReactNode;
  onPressStart?: () => void;
  onPressEnd?: () => void;
  onTap?: () => void;
  disabled?: boolean;
  active?: boolean;
  tone?: 'slate' | 'sky' | 'emerald' | 'amber' | 'rose' | 'violet';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  title?: string;
}

const TONE_MAP: Record<NonNullable<TouchActionButtonProps['tone']>, string> = {
  slate: 'bg-slate-900/92 border-slate-500/70 text-slate-100 active:bg-slate-700',
  sky: 'bg-sky-600/90 border-sky-300/80 text-white active:bg-sky-500',
  emerald: 'bg-emerald-600/90 border-emerald-300/80 text-white active:bg-emerald-500',
  amber: 'bg-amber-500/92 border-amber-200/85 text-slate-950 active:bg-amber-400',
  rose: 'bg-rose-600/90 border-rose-300/80 text-white active:bg-rose-500',
  violet: 'bg-violet-600/90 border-violet-300/80 text-white active:bg-violet-500',
};

const SIZE_MAP: Record<NonNullable<TouchActionButtonProps['size']>, string> = {
  sm: 'min-w-[44px] min-h-[44px] px-2.5 text-[11px]',
  md: 'min-w-[52px] min-h-[52px] px-3 text-xs',
  lg: 'min-w-[64px] min-h-[64px] px-3.5 text-xs',
};

export const TouchActionButton: React.FC<TouchActionButtonProps> = ({
  label,
  sublabel,
  icon,
  onPressStart,
  onPressEnd,
  onTap,
  disabled = false,
  active = false,
  tone = 'slate',
  size = 'md',
  className = '',
  title,
}) => {
  const [pressed, setPressed] = useState(false);
  const pointerIdRef = useRef<number | null>(null);

  const release = useCallback(() => {
    if (pointerIdRef.current !== null) {
      pointerIdRef.current = null;
      setPressed(false);
      onPressEnd?.();
    }
  }, [onPressEnd]);

  useEffect(() => {
    return () => {
      if (pointerIdRef.current !== null) {
        pointerIdRef.current = null;
        onPressEnd?.();
      }
    };
  }, [onPressEnd]);

  return (
    <button
      type="button"
      disabled={disabled}
      title={title ?? label}
      onPointerDown={(e) => {
        if (disabled) return;
        e.preventDefault();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore synthetic pointer errors
        }
        pointerIdRef.current = e.pointerId;
        setPressed(true);
        onPressStart?.();
        onTap?.();
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current === e.pointerId) {
          e.preventDefault();
          release();
        }
      }}
      onPointerCancel={() => release()}
      onLostPointerCapture={() => release()}
      className={`touch-btn rounded-2xl border-2 font-extrabold flex flex-col items-center justify-center gap-0.5 shadow-lg transition-transform duration-75 cursor-pointer whitespace-nowrap shrink-0 ${
        TONE_MAP[tone]
      } ${SIZE_MAP[size]} ${
        pressed || active ? 'scale-95 brightness-115 ring-2 ring-white/50' : ''
      } ${disabled ? 'opacity-45 grayscale cursor-not-allowed' : ''} ${className}`}
    >
      {icon}
      <span className="leading-none">{label}</span>
      {sublabel && <span className="text-[9.5px] opacity-85 leading-none tabular-nums">{sublabel}</span>}
    </button>
  );
};

/**
 * Reusable thumb-friendly virtual joystick (normalized x/y in [-1, 1]).
 * Supports multi-touch pointer capture and smooth zero-GC updates.
 */
export interface VirtualTouchJoystickProps {
  size?: number;
  onChange: (x: number, y: number, active: boolean) => void;
  accentBorderClass?: string;
  className?: string;
}

export const VirtualTouchJoystick: React.FC<VirtualTouchJoystickProps> = ({
  size = 112,
  onChange,
  accentBorderClass = 'border-amber-300/80',
  className = '',
}) => {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);
  const dragRef = useRef<{ pointerId: number | null; cx: number; cy: number }>({
    pointerId: null,
    cx: 0,
    cy: 0,
  });

  const maxR = Math.max(24, size * 0.34);

  const updateFromClient = useCallback(
    (clientX: number, clientY: number) => {
      const dx = clientX - dragRef.current.cx;
      const dy = clientY - dragRef.current.cy;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(dist, maxR);
      const angle = Math.atan2(dy, dx);
      const kx = dist > 2 ? Math.cos(angle) * clamped : 0;
      const ky = dist > 2 ? Math.sin(angle) * clamped : 0;
      setKnob({ x: kx, y: ky });
      const nx = dist > 5 ? kx / maxR : 0;
      const ny = dist > 5 ? ky / maxR : 0;
      onChange(nx, ny, true);
    },
    [maxR, onChange]
  );

  const reset = useCallback(() => {
    dragRef.current.pointerId = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    onChange(0, 0, false);
  }, [onChange]);

  useEffect(() => {
    return () => {
      onChange(0, 0, false);
    };
  }, [onChange]);

  const knobSize = Math.round(size * 0.42);

  return (
    <div
      style={{ width: size, height: size }}
      onPointerDown={(e) => {
        e.preventDefault();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
        const rect = e.currentTarget.getBoundingClientRect();
        dragRef.current = {
          pointerId: e.pointerId,
          cx: rect.left + rect.width / 2,
          cy: rect.top + rect.height / 2,
        };
        setActive(true);
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (dragRef.current.pointerId === e.pointerId) {
          updateFromClient(e.clientX, e.clientY);
        }
      }}
      onPointerUp={(e) => {
        if (dragRef.current.pointerId === e.pointerId) {
          reset();
        }
      }}
      onPointerCancel={() => reset()}
      onLostPointerCapture={() => reset()}
      className={`touch-btn relative rounded-full bg-slate-950/75 border-2 ring-2 ring-black/45 flex items-center justify-center shadow-xl ${
        active ? accentBorderClass : 'border-slate-300/60'
      } ${className}`}
      aria-label="Joystick táctil de movimiento"
    >
      <span className="absolute top-1.5 text-[9px] text-white/75 pointer-events-none">▲</span>
      <span className="absolute bottom-1.5 text-[9px] text-white/75 pointer-events-none">▼</span>
      <span className="absolute left-1.5 text-[9px] text-white/75 pointer-events-none">◄</span>
      <span className="absolute right-1.5 text-[9px] text-white/75 pointer-events-none">►</span>
      <div
        style={{
          width: knobSize,
          height: knobSize,
          transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
        }}
        className="rounded-full border-2 border-slate-500 bg-gradient-to-b from-slate-100 to-slate-400 shadow-md pointer-events-none"
      />
    </div>
  );
};

/**
 * Expandable description / mobile tooltip replacement (tap to reveal full text).
 */
export interface ExpandableInfoCardProps {
  label: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  className?: string;
}

export const ExpandableInfoCard: React.FC<ExpandableInfoCardProps> = ({
  label,
  children,
  defaultOpen = false,
  className = '',
}) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`rounded-xl border border-slate-800 bg-slate-950/80 overflow-hidden ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full min-h-[40px] px-3 py-2 flex items-center justify-between gap-2 text-xs font-bold text-slate-200 hover:bg-slate-900/80 cursor-pointer"
      >
        <span className="flex items-center gap-1.5 min-w-0 truncate">
          <Info className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span className="truncate">{label}</span>
        </span>
        {open ? (
          <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
        )}
      </button>
      {open && (
        <div className="px-3 pb-3 pt-1 border-t border-slate-800/80 text-xs text-slate-300 leading-relaxed space-y-1.5">
          {children}
        </div>
      )}
    </div>
  );
};
