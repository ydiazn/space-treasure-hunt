import React, { useEffect, useState } from 'react';
import { Trophy, Lock, CheckCircle2, Clock, X, RotateCcw, Sparkles } from 'lucide-react';
import {
  AchievementGameId,
  AchievementManager,
  ERROR_FREE_TARGET_MS,
} from '../game/systems/AchievementManager';
import {
  WC_GENERALS,
  getGeneralUnlockLabel,
  getUnlockedGenerals,
  loadWcRecord,
  type WcGeneralId,
} from '../game/worldConqueror/worldConquerorData';
import { CommanderPortraitSvg } from './WorldConquerorUnitArt';
import { ConfettiBurstCanvas } from './GeneralUnlockCelebration';

interface AchievementsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const GAME_FILTERS: Array<{ id: 'ALL' | AchievementGameId; label: string }> = [
  { id: 'ALL', label: 'Todos' },
  { id: 'futbol_pro', label: 'Fútbol Pro' },
  { id: 'space_treasure', label: 'Space Treasure' },
  { id: 'x_galaga', label: 'X-Galaga' },
  { id: 'arkanoid', label: 'Arkanoid' },
  { id: 'cyber_pac', label: 'Cyber Pac' },
  { id: 'neon_dash', label: 'Neon Dash' },
  { id: 'road_fighter', label: 'Road Fighter' },
  { id: 'stickman_duelist', label: 'Stickman Duelist' },
  { id: 'neon_parkour', label: 'Neon Parkour' },
  { id: 'core_defense', label: 'Core Defense' },
  { id: 'bubble_shooter', label: 'Prism Pop' },
  { id: 'voxel_craft', label: 'Voxel Craft' },
  { id: 'world_conqueror', label: 'World Conqueror' },
];

function formatDurationMs(ms: number): string {
  const totalSec = Math.min(300, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({ isOpen, onClose }) => {
  const [filter, setFilter] = useState<'ALL' | AchievementGameId>('ALL');
  const [confettiActive, setConfettiActive] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [, setTick] = useState(0);

  useEffect(() => {
    const unsub = AchievementManager.subscribe(() => setTick((t) => t + 1));
    return unsub;
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setConfettiActive(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const all = AchievementManager.getAllAchievements();
  const filtered = filter === 'ALL' ? all : all.filter((a) => a.gameId === filter);
  const unlockedCount = AchievementManager.getUnlockedCount();
  const totalCount = AchievementManager.getTotalCount();
  const totalGamesCount = new Set(all.map((a) => a.gameId)).size;
  const pct = Math.round((unlockedCount / Math.max(1, totalCount)) * 100);
  const wcRecord = loadWcRecord();
  const wcUnlockedSet = getUnlockedGenerals(wcRecord);
  const allWcGeneralIds = Object.keys(WC_GENERALS) as WcGeneralId[];
  const showWcGeneralsSection = filter === 'ALL' || filter === 'world_conqueror';

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-2 sm:p-4">
      <ConfettiBurstCanvas
        active={confettiActive}
        burstKey={confettiKey}
        intensity={wcUnlockedSet.size >= 5 ? 'epic' : 'standard'}
      />
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-4xl w-full max-h-[90dvh] sm:max-h-[86vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-3.5 sm:p-5 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center space-x-2.5 sm:space-x-3 min-w-0">
            <div className="p-2 sm:p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-400 shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-bold text-slate-100 text-sm sm:text-lg leading-tight truncate">
                Logros de la Plataforma
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate tabular-nums">
                {unlockedCount}/{totalCount} completados ({pct}%) · {totalGamesCount} juegos
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <button
              type="button"
              onClick={() => AchievementManager.resetAll()}
              className="touch-btn min-h-[40px] px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-300 flex items-center space-x-1"
              title="Reiniciar progreso de logros"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reiniciar</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="touch-btn min-w-[40px] min-h-[40px] p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center"
              aria-label="Cerrar logros"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Game Filter Strip */}
        <div className="px-3 sm:px-4 py-2.5 border-b border-slate-800 bg-slate-900/90 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {GAME_FILTERS.map((g) => {
            const active = filter === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setFilter(g.id)}
                className={`touch-btn min-h-[36px] px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition ${
                  active
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'bg-slate-800/80 text-slate-300 hover:text-slate-100'
                }`}
              >
                {g.label}
              </button>
            );
          })}
        </div>

        {/* Achievements & World Conqueror Theater Generals Grid */}
        <div className="p-3.5 sm:p-5 overflow-y-auto space-y-4 flex-1 min-h-0">
          {showWcGeneralsSection && (
            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-amber-500/35 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs sm:text-sm font-black text-amber-300 flex items-center gap-1.5">
                    <Trophy className="w-4 h-4 text-amber-400" />
                    <span>
                      World Conqueror — Generales por Teatros ({wcUnlockedSet.size}/
                      {allWcGeneralIds.length})
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Desbloquea cada general completando su teatro histórico y los de 5★ al dominar toda una región.
                  </p>
                </div>
                {wcUnlockedSet.size > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setConfettiActive(true);
                      setConfettiKey((k) => k + 1);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-200 text-[11px] font-bold flex items-center gap-1 transition"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Celebrar Desbloqueos</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {allWcGeneralIds.map((gid) => {
                  const gen = WC_GENERALS[gid];
                  const unlocked = wcUnlockedSet.has(gid);
                  const unlockTip = getGeneralUnlockLabel(gid, wcRecord);
                  return (
                    <div
                      key={gid}
                      className={`p-2 rounded-lg border flex items-center gap-2.5 transition ${
                        unlocked
                          ? 'bg-gradient-to-r from-amber-950/40 to-slate-950 border-amber-400/50 wc-general-card-reveal'
                          : 'bg-slate-950/60 border-slate-800 opacity-70'
                      }`}
                    >
                      <CommanderPortraitSvg
                        generalId={gid}
                        accentHex={unlocked ? gen.accentHex : '#475569'}
                        className={`w-9 h-9 shrink-0 ${unlocked ? '' : 'grayscale opacity-60'}`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`text-[11px] font-bold truncate ${
                              unlocked ? 'text-amber-200' : 'text-slate-400'
                            }`}
                          >
                            {gen.name}
                          </span>
                          <span className="text-[9.5px] font-bold text-amber-400 shrink-0">
                            {'★'.repeat(gen.stars)}
                          </span>
                        </div>
                        <div className="text-[9.5px] truncate text-slate-400" title={unlockTip}>
                          {unlocked ? '✓ Desbloqueado' : `🔒 ${unlockTip}`}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filtered.map((ach) => {
            const unlocked = AchievementManager.isUnlocked(ach.id);
            const rawVal = ach.isTimeGoal
              ? unlocked
                ? ERROR_FREE_TARGET_MS
                : AchievementManager.getLiveCleanStreakMs(ach.gameId)
              : AchievementManager.getStatValue(ach.statKey);
            const progressRatio = unlocked ? 1 : Math.min(1, rawVal / Math.max(1, ach.target));
            const progressLabel = ach.isTimeGoal
              ? `${formatDurationMs(rawVal)} / 05:00`
              : `${Math.min(rawVal, ach.target)} / ${ach.target}`;

            return (
              <div
                key={ach.id}
                className={`p-3.5 rounded-xl border transition flex items-start gap-3 ${
                  unlocked
                    ? 'bg-slate-950/90 border-amber-500/40 shadow-md'
                    : 'bg-slate-950/45 border-slate-800/80 opacity-85'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl shrink-0 border ${
                    unlocked
                      ? 'bg-amber-500/15 border-amber-400/50'
                      : 'bg-slate-900 border-slate-800 grayscale opacity-60'
                  }`}
                >
                  {ach.icon}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {ach.gameTitle}
                    </span>
                    {unlocked ? (
                      <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Desbloqueado
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold text-slate-500 flex items-center gap-1">
                        {ach.isTimeGoal ? <Clock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                        {progressLabel}
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm font-bold text-slate-100 mt-0.5 truncate">
                    {ach.title}
                  </h3>
                  <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                    {ach.description}
                  </p>

                  <div className="mt-2 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        unlocked ? 'bg-emerald-400' : 'bg-amber-400/80'
                      }`}
                      style={{ width: `${Math.round(progressRatio * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
          </div>
        </div>
      </div>
    </div>
  );
};
