import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Coins,
  Crown,
  Gift,
  Medal,
  Target,
  Trophy,
} from 'lucide-react';
import {
  buildSeasonLeaderboard,
  getSeasonDivision,
  MissionProgressState,
  MISSIONS_CATALOG,
  SEASON_DIVISIONS,
  SeasonRankingState,
} from '../../game/futbol/futbolData';

interface FutbolMissionsAndRankingScreenProps {
  missions: MissionProgressState;
  seasonRanking: SeasonRankingState;
  userClubShortName: string;
  onClaimMission: (missionId: string) => void;
  onBack: () => void;
}

export const FutbolMissionsAndRankingScreen: React.FC<FutbolMissionsAndRankingScreenProps> = ({
  missions,
  seasonRanking,
  userClubShortName,
  onClaimMission,
  onBack,
}) => {
  const [tab, setTab] = useState<'missions' | 'ranking'>('missions');
  const division = getSeasonDivision(seasonRanking.points);
  const leaderboard = buildSeasonLeaderboard(seasonRanking, userClubShortName);

  const getMissionCurrentValue = (m: (typeof MISSIONS_CATALOG)[number]) => {
    if (m.period === 'daily') {
      return missions.dailyCounters[m.metric] ?? 0;
    }
    return missions.counters[m.metric] ?? 0;
  };

  return (
    <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 max-w-6xl mx-auto w-full space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-white/15 text-xs font-bold text-white"
          >
            <ArrowLeft className="w-4 h-4" /> Menú
          </button>
          <div>
            <h2 className="text-lg sm:text-2xl font-black text-white flex items-center gap-2">
              <Medal className="w-6 h-6 text-amber-400" /> Progresión, Misiones y Ranking IA
            </h2>
            <p className="text-xs text-slate-300">
              Completa objetivos diarios y semanales, cobra recompensas y sube de división contra la IA.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-xs font-black text-amber-300 flex items-center gap-1.5">
            <Coins className="w-4 h-4" /> {missions.coins} Monedas
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-sky-500/20 border border-sky-400/50 text-xs font-black text-sky-300 flex items-center gap-1.5">
            <Crown className="w-4 h-4" /> {seasonRanking.points} RP
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => setTab('missions')}
          className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl border text-xs font-black flex items-center justify-center gap-2 ${
            tab === 'missions'
              ? 'border-amber-400 bg-amber-400/20 text-amber-200'
              : 'border-white/10 bg-slate-900/80 text-slate-300'
          }`}
        >
          <Target className="w-4 h-4" /> Desafíos Diarios y Semanales
        </button>
        <button
          onClick={() => setTab('ranking')}
          className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl border text-xs font-black flex items-center justify-center gap-2 ${
            tab === 'ranking'
              ? 'border-sky-400 bg-sky-500/20 text-sky-200'
              : 'border-white/10 bg-slate-900/80 text-slate-300'
          }`}
        >
          <Trophy className="w-4 h-4" /> Ranking de Temporada (IA)
        </button>
      </div>

      {tab === 'missions' ? (
        <div className="space-y-5">
          {(['daily', 'weekly', 'milestone'] as const).map((period) => {
            const list = MISSIONS_CATALOG.filter((m) => m.period === period);
            const heading =
              period === 'daily'
                ? 'Objetivos Diarios (Se reinician cada día)'
                : period === 'weekly'
                ? 'Desafíos Semanales'
                : 'Hitos y Logros de Carrera';
            return (
              <div key={period} className="space-y-2.5">
                <div className="text-xs font-black uppercase tracking-wider text-sky-300">
                  {heading}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {list.map((m) => {
                    const current = Math.min(m.target, getMissionCurrentValue(m));
                    const pct = Math.min(100, Math.round((current / m.target) * 100));
                    const completed = current >= m.target;
                    const claimed = missions.claimedIds.includes(m.id);

                    return (
                      <div
                        key={m.id}
                        className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                          claimed
                            ? 'border-emerald-500/30 bg-emerald-950/20 opacity-85'
                            : completed
                            ? 'border-amber-400 bg-amber-500/10 shadow-[0_0_20px_rgba(251,191,36,0.12)]'
                            : 'border-white/10 bg-slate-900/85'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="text-sm font-black text-white">{m.title}</div>
                              <div className="text-xs text-slate-300">{m.description}</div>
                            </div>
                            <span className="shrink-0 px-2 py-0.5 rounded-lg bg-slate-950 text-[11px] font-black text-amber-300">
                              +{m.rewardCoins} 💰 • +{m.rewardRp} RP
                            </span>
                          </div>
                          <div className="mt-3">
                            <div className="flex justify-between text-[11px] font-bold text-slate-300 mb-1">
                              <span>Progreso</span>
                              <span>
                                {current} / {m.target}
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  completed ? 'bg-amber-400' : 'bg-sky-500'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        {claimed ? (
                          <div className="text-xs font-black text-emerald-400 flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4" /> Recompensa Reclamada
                          </div>
                        ) : completed ? (
                          <button
                            onClick={() => onClaimMission(m.id)}
                            className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow"
                          >
                            <Gift className="w-4 h-4" /> Reclamar Recompensa
                          </button>
                        ) : (
                          <div className="text-[11px] font-semibold text-slate-400">
                            Juega partidos para avanzar en esta misión
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Division Banner */}
          <div className="rounded-2xl border border-amber-400/35 bg-gradient-to-r from-slate-900 via-blue-950/80 to-slate-900 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="text-4xl">{division.badge}</div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-sky-300">
                  Temporada {seasonRanking.seasonNumber} • Tu División Actual
                </div>
                <div className="text-xl font-black text-white">{division.name}</div>
                <div className="text-xs text-slate-300">
                  {seasonRanking.points} RP • {seasonRanking.wins}V - {seasonRanking.draws}E -{' '}
                  {seasonRanking.losses}D • Copas: {seasonRanking.cupsWon}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {SEASON_DIVISIONS.map((d) => (
                <div
                  key={d.name}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
                    d.name === division.name
                      ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                      : 'border-white/10 bg-slate-950/60 text-slate-400'
                  }`}
                >
                  {d.badge} {d.minRp}+
                </div>
              ))}
            </div>
          </div>

          {/* AI Leaderboard Table */}
          <div className="rounded-2xl border border-white/15 bg-slate-900/85 overflow-hidden">
            <div className="px-4 py-3 border-b border-white/10 text-xs font-black uppercase tracking-wider text-sky-300">
              Clasificación Mundial de Entrenadores (Contra la IA)
            </div>
            <div className="divide-y divide-white/5">
              {leaderboard.map((row, idx) => (
                <div
                  key={row.id}
                  className={`flex items-center justify-between px-4 py-2.5 text-xs sm:text-sm ${
                    row.isUser
                      ? 'bg-amber-500/15 text-amber-200 font-black'
                      : 'text-slate-200 font-semibold'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-6 text-center font-black ${
                        idx === 0
                          ? 'text-yellow-400'
                          : idx === 1
                          ? 'text-slate-300'
                          : idx === 2
                          ? 'text-amber-600'
                          : 'text-slate-400'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-black text-sky-300">
                      {row.clubTag}
                    </span>
                    <span className="truncate">{row.name}</span>
                  </div>
                  <div className="flex items-center gap-4 shrink-0 tabular-nums">
                    <span className="hidden sm:inline text-xs text-slate-400">
                      {row.wins}V • DG {row.goalDiff >= 0 ? `+${row.goalDiff}` : row.goalDiff}
                    </span>
                    <span className="font-black text-amber-300">{row.points} RP</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
