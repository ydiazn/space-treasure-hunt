import React, { useEffect, useState } from 'react';
import { PlatformAchievement } from '../game/systems/AchievementManager';

export const AchievementToastOverlay: React.FC = () => {
  const [activeToast, setActiveToast] = useState<PlatformAchievement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let hideTimer: number | undefined;
    let clearTimer: number | undefined;

    const handleToast = (ev: Event) => {
      const ach = (ev as CustomEvent<PlatformAchievement>).detail;
      if (!ach) return;

      window.clearTimeout(hideTimer);
      window.clearTimeout(clearTimer);

      setActiveToast(ach);
      setVisible(true);

      hideTimer = window.setTimeout(() => {
        setVisible(false);
        clearTimer = window.setTimeout(() => {
          setActiveToast(null);
        }, 280);
      }, 3200);
    };

    window.addEventListener('platform-achievement-toast', handleToast);
    return () => {
      window.removeEventListener('platform-achievement-toast', handleToast);
      window.clearTimeout(hideTimer);
      window.clearTimeout(clearTimer);
    };
  }, []);

  if (!activeToast) return null;

  return (
    <div
      aria-live="polite"
      className={`pointer-events-none fixed top-[max(0.75rem,env(safe-area-inset-top))] right-[max(0.75rem,env(safe-area-inset-right))] z-[85] max-w-[320px] w-[calc(100vw-1.5rem)] transition-all duration-300 ${
        visible ? 'translate-x-0 opacity-100' : 'translate-x-8 opacity-0'
      }`}
    >
      <div
        className="relative overflow-hidden rounded-xl bg-slate-950/95 border shadow-2xl px-3.5 py-2.5 flex items-center gap-3 backdrop-blur-md"
        style={{ borderColor: activeToast.accentHex }}
      >
        <div
          className="absolute left-0 top-1 bottom-1 w-1 rounded-r"
          style={{ backgroundColor: activeToast.accentHex }}
        />
        <div
          className="w-9 h-9 rounded-full bg-slate-900 border flex items-center justify-center text-lg shrink-0 ml-1"
          style={{ borderColor: activeToast.accentHex }}
        >
          {activeToast.icon}
        </div>
        <div className="min-w-0 flex-1">
          <div
            className="text-[9.5px] font-black uppercase tracking-wider truncate"
            style={{ color: activeToast.accentHex }}
          >
            Logro desbloqueado · {activeToast.gameTitle}
          </div>
          <div className="text-xs font-extrabold text-slate-50 truncate">
            {activeToast.title}
          </div>
          <div className="text-[10.5px] text-slate-400 truncate">
            {activeToast.description}
          </div>
        </div>
      </div>
    </div>
  );
};
