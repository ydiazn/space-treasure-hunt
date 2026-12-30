import React, { useState } from 'react';
import {
  ArrowLeft,
  Award,
  Globe,
  Play,
  RotateCcw,
  Shield,
  Trophy,
} from 'lucide-react';
import {
  Club,
  CupBracketMatch,
  CupTournamentState,
  CupType,
  getClubAverageOvr,
  getStadiumById,
  STADIUMS,
  StadiumId,
} from '../../game/futbol/futbolData';

interface FutbolCupScreenProps {
  cup: CupTournamentState | null;
  allTeams: Record<string, Club>;
  selectedStadiumId: StadiumId;
  onCreateCup: (cupType: CupType, teamId: string, stadiumId: StadiumId) => void;
  onPlayCupMatch: (match: CupBracketMatch) => void;
  onResetCup: () => void;
  onBack: () => void;
}

const MiniCrest: React.FC<{ club?: Club; size?: number }> = ({ club, size = 28 }) => {
  if (!club) return null;
  return (
    <div
      className="shrink-0 flex items-center justify-center font-black text-white shadow border border-white/25"
      style={{
        width: size,
        height: size,
        borderRadius: club.crestStyle === 'circle' ? '9999px' : '8px',
        background: `linear-gradient(135deg, ${club.primaryColor} 55%, ${club.secondaryColor} 55%)`,
        fontSize: Math.max(9, Math.round(size * 0.34)),
      }}
    >
      <span className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">{club.shortName}</span>
    </div>
  );
};

export const FutbolCupScreen: React.FC<FutbolCupScreenProps> = ({
  cup,
  allTeams,
  selectedStadiumId,
  onCreateCup,
  onPlayCupMatch,
  onResetCup,
  onBack,
}) => {
  const [cupType, setCupType] = useState<CupType>('nations');
  const [chosenStadium, setChosenStadium] = useState<StadiumId>(selectedStadiumId);

  const selectableTeams = Object.values<Club>(allTeams).filter((t) =>
    cupType === 'nations' ? t.teamType === 'national' : t.teamType !== 'national'
  );
  const [chosenTeamId, setChosenTeamId] = useState<string>(
    selectableTeams[0]?.id ?? 'arg'
  );

  const effectiveTeamId = selectableTeams.some((t) => t.id === chosenTeamId)
    ? chosenTeamId
    : selectableTeams[0]?.id ?? '';

  const userActiveMatch = cup
    ? cup.matches.find(
        (m) =>
          !m.played &&
          (m.homeTeamId === cup.userTeamId || m.awayTeamId === cup.userTeamId)
      ) ?? null
    : null;

  const qfMatches = cup ? cup.matches.filter((m) => m.round === 'QF') : [];
  const sfMatches = cup ? cup.matches.filter((m) => m.round === 'SF') : [];
  const finalMatch = cup ? cup.matches.find((m) => m.round === 'FINAL') ?? null : null;

  const renderMatchCard = (m: CupBracketMatch) => {
    const home = allTeams[m.homeTeamId];
    const away = allTeams[m.awayTeamId];
    const isUserMatch =
      cup && (m.homeTeamId === cup.userTeamId || m.awayTeamId === cup.userTeamId);
    return (
      <div
        key={m.id}
        className={`rounded-xl border p-2.5 transition-all ${
          isUserMatch
            ? 'border-amber-400/70 bg-amber-500/10 shadow-[0_0_20px_rgba(251,191,36,0.12)]'
            : 'border-white/10 bg-slate-900/75'
        }`}
      >
        <div className="space-y-1.5">
          {[
            { club: home, goals: m.homeGoals, id: m.homeTeamId },
            { club: away, goals: m.awayGoals, id: m.awayTeamId },
          ].map((row) => {
            const isWinner = m.played && m.winnerId === row.id;
            const isUser = cup?.userTeamId === row.id;
            return (
              <div
                key={row.id}
                className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1 ${
                  isWinner ? 'bg-emerald-500/20 text-white' : 'bg-slate-950/50 text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <MiniCrest club={row.club} size={22} />
                  <span className={`text-xs font-bold truncate ${isUser ? 'text-amber-300' : ''}`}>
                    {row.club?.name ?? row.id}
                  </span>
                </div>
                <span className="text-xs font-black tabular-nums">
                  {m.played ? row.goals : '–'}
                </span>
              </div>
            );
          })}
        </div>
        {m.played && m.decidedByPenalties && (
          <div className="mt-1.5 text-[10px] font-bold text-amber-300 text-center">
            Decidido en penaltis
          </div>
        )}
      </div>
    );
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
              <Trophy className="w-6 h-6 text-amber-400" />
              Copa / Torneo Eliminatorio
            </h2>
            <p className="text-xs text-slate-300">
              Eliminatorias directas a 8 equipos: Cuartos, Semifinales y Gran Final con prórroga y penaltis.
            </p>
          </div>
        </div>
        {cup && (
          <button
            onClick={onResetCup}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-xs font-bold text-rose-200"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Nuevo Torneo
          </button>
        )}
      </div>

      {!cup ? (
        <div className="rounded-2xl border border-white/15 bg-slate-900/85 p-4 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={() => setCupType('nations')}
              className={`p-4 rounded-2xl border text-left transition-all ${
                cupType === 'nations'
                  ? 'border-amber-400 bg-gradient-to-br from-amber-500/20 to-blue-900/40'
                  : 'border-white/10 bg-slate-950/60 hover:border-white/25'
              }`}
            >
              <div className="flex items-center gap-2 text-amber-300 font-black text-sm">
                <Globe className="w-5 h-5" /> Copa Mundial 2026 (Selecciones)
              </div>
              <p className="text-xs text-slate-300 mt-1">
                Argentina, España, Brasil, Francia, Inglaterra, Alemania, Portugal y Colombia.
              </p>
            </button>
            <button
              onClick={() => setCupType('clubs')}
              className={`p-4 rounded-2xl border text-left transition-all ${
                cupType === 'clubs'
                  ? 'border-sky-400 bg-gradient-to-br from-sky-500/20 to-indigo-900/40'
                  : 'border-white/10 bg-slate-950/60 hover:border-white/25'
              }`}
            >
              <div className="flex items-center gap-2 text-sky-300 font-black text-sm">
                <Shield className="w-5 h-5" /> Copa de Campeones (Clubes)
              </div>
              <p className="text-xs text-slate-300 mt-1">
                Los 8 clubes más poderosos de Europa en eliminación directa.
              </p>
            </button>
          </div>

          <div>
            <div className="text-xs font-black uppercase tracking-wider text-slate-300 mb-2">
              Elige tu {cupType === 'nations' ? 'Selección' : 'Club'}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {selectableTeams.map((team) => {
                const active = team.id === effectiveTeamId;
                return (
                  <button
                    key={team.id}
                    onClick={() => setChosenTeamId(team.id)}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all ${
                      active
                        ? 'border-amber-400 bg-amber-500/15 shadow-lg'
                        : 'border-white/10 bg-slate-950/60 hover:border-white/25'
                    }`}
                  >
                    <MiniCrest club={team} size={32} />
                    <div className="min-w-0">
                      <div className="text-xs font-black text-white truncate">{team.name}</div>
                      <div className="text-[11px] font-bold text-emerald-400">
                        OVR {getClubAverageOvr(team)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="text-xs font-black uppercase tracking-wider text-slate-300 mb-2">
              Estadio Sede de la Copa
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {STADIUMS.map((st) => (
                <button
                  key={st.id}
                  onClick={() => setChosenStadium(st.id)}
                  className={`p-2.5 rounded-xl border text-left ${
                    chosenStadium === st.id
                      ? 'border-sky-400 bg-sky-500/15 text-white'
                      : 'border-white/10 bg-slate-950/60 text-slate-300'
                  }`}
                >
                  <div className="text-xs font-black truncate">{st.name}</div>
                  <div className="text-[10px] text-slate-400">{st.city}</div>
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => onCreateCup(cupType, effectiveTeamId, chosenStadium)}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg"
          >
            <Trophy className="w-4 h-4" /> Iniciar {cupType === 'nations' ? 'Copa Mundial 2026' : 'Copa de Campeones'}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl border border-amber-400/30 bg-gradient-to-r from-slate-900 via-blue-950/80 to-slate-900 p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <MiniCrest club={allTeams[cup.userTeamId]} size={44} />
              <div>
                <div className="text-sm sm:text-lg font-black text-white">{cup.name}</div>
                <div className="text-xs text-sky-300 font-semibold">
                  Sede: {getStadiumById(cup.stadiumId).name} • Ronda:{' '}
                  {cup.currentRound === 'QF'
                    ? 'Cuartos de Final'
                    : cup.currentRound === 'SF'
                    ? 'Semifinales'
                    : cup.currentRound === 'FINAL'
                    ? 'Gran Final'
                    : 'Finalizada'}
                </div>
              </div>
            </div>

            {cup.championId ? (
              <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-400/20 border border-amber-400/60 text-amber-200 font-black text-sm">
                <Award className="w-5 h-5 text-amber-300" />
                {cup.championId === cup.userTeamId
                  ? '¡ERES CAMPEÓN DE LA COPA!'
                  : `Campeón: ${allTeams[cup.championId]?.name ?? cup.championId}`}
              </div>
            ) : cup.userEliminated ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-rose-300">
                  Eliminado del torneo. ¡Inténtalo de nuevo!
                </span>
                <button
                  onClick={onResetCup}
                  className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-black text-xs"
                >
                  Nueva Copa
                </button>
              </div>
            ) : (
              userActiveMatch && (
                <button
                  onClick={() => onPlayCupMatch(userActiveMatch)}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-green-400 hover:from-emerald-400 hover:to-green-300 text-slate-950 font-black text-sm flex items-center gap-2 shadow-lg"
                >
                  <Play className="w-4 h-4 fill-current" /> Jugar{' '}
                  {userActiveMatch.round === 'QF'
                    ? 'Cuartos'
                    : userActiveMatch.round === 'SF'
                    ? 'Semifinal'
                    : 'Gran Final'}
                </button>
              )
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2.5">
              <div className="text-xs font-black uppercase tracking-wider text-sky-300">
                Cuartos de Final
              </div>
              {qfMatches.map(renderMatchCard)}
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-black uppercase tracking-wider text-amber-300">
                Semifinales
              </div>
              {sfMatches.length > 0 ? (
                sfMatches.map(renderMatchCard)
              ) : (
                <div className="rounded-xl border border-dashed border-white/15 p-6 text-center text-xs text-slate-400">
                  Completa los Cuartos de Final para revelar las Semifinales.
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-black uppercase tracking-wider text-yellow-300">
                Gran Final
              </div>
              {finalMatch ? (
                renderMatchCard(finalMatch)
              ) : (
                <div className="rounded-xl border border-dashed border-amber-400/25 p-6 text-center text-xs text-slate-400">
                  Los ganadores de Semifinales disputarán el trofeo aquí.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
