import React from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Crosshair,
  Flame,
  Play,
  ShieldAlert,
  Star,
  Target,
} from 'lucide-react';
import {
  CHALLENGES_CATALOG,
  ChallengeDefinition,
  Club,
  getStadiumById,
  STORY_CHAPTERS,
  StoryChapter,
  StoryProgressState,
} from '../../game/futbol/futbolData';

interface FutbolChallengesAndStoryScreenProps {
  mode: 'CHALLENGES' | 'STORY';
  allTeams: Record<string, Club>;
  storyProgress: StoryProgressState;
  onStartChallenge: (challenge: ChallengeDefinition) => void;
  onStartStoryChapter: (chapter: StoryChapter) => void;
  onSwitchMode: (mode: 'CHALLENGES' | 'STORY') => void;
  onBack: () => void;
}

export const FutbolChallengesAndStoryScreen: React.FC<FutbolChallengesAndStoryScreenProps> = ({
  mode,
  allTeams,
  storyProgress,
  onStartChallenge,
  onStartStoryChapter,
  onSwitchMode,
  onBack,
}) => {
  const getChallengeIcon = (m: ChallengeDefinition['mode']) => {
    if (m === 'free_kick') return <Target className="w-5 h-5 text-sky-400" />;
    if (m === 'penalty_shootout') return <Crosshair className="w-5 h-5 text-amber-400" />;
    if (m === 'comeback') return <Flame className="w-5 h-5 text-orange-400" />;
    return <ShieldAlert className="w-5 h-5 text-emerald-400" />;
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
              {mode === 'CHALLENGES' ? (
                <>
                  <Target className="w-6 h-6 text-sky-400" /> Desafíos de Habilidad
                </>
              ) : (
                <>
                  <BookOpen className="w-6 h-6 text-amber-400" /> Modo Historia: Camino a la Gloria
                </>
              )}
            </h2>
            <p className="text-xs text-slate-300">
              {mode === 'CHALLENGES'
                ? 'Supera pruebas directas de tiro libre, tanda de penaltis, remontadas épicas y defensa extrema.'
                : 'Vive 5 capítulos cinematográficos desde tu debut hasta la Gran Final del Mundo 2026.'}
            </p>
          </div>
        </div>

        <div className="flex rounded-xl bg-slate-900/90 border border-white/15 p-1">
          <button
            onClick={() => onSwitchMode('CHALLENGES')}
            className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all ${
              mode === 'CHALLENGES'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Desafíos
          </button>
          <button
            onClick={() => onSwitchMode('STORY')}
            className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all ${
              mode === 'STORY'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Modo Historia
          </button>
        </div>
      </div>

      {mode === 'CHALLENGES' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CHALLENGES_CATALOG.map((ch) => {
            const home = allTeams[ch.homeTeamId];
            const away = allTeams[ch.awayTeamId];
            const done = storyProgress.completedChallenges[ch.id];
            return (
              <div
                key={ch.id}
                className={`rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-4 transition-all ${
                  done
                    ? 'border-emerald-400/50 bg-gradient-to-br from-emerald-950/40 via-slate-900/90 to-slate-950'
                    : 'border-white/15 bg-gradient-to-br from-slate-900/90 to-blue-950/45 hover:border-sky-400/50'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-slate-800/90 border border-white/15 flex items-center justify-center">
                        {getChallengeIcon(ch.mode)}
                      </div>
                      <div>
                        <h3 className="text-sm sm:text-base font-black text-white">{ch.title}</h3>
                        <div className="text-xs text-sky-300 font-semibold">{ch.subtitle}</div>
                      </div>
                    </div>
                    {done && (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-[10px] font-black text-emerald-300">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Completado
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-200 bg-slate-950/60 border border-white/10 rounded-xl p-2.5">
                    <span className="font-black text-amber-300">Objetivo:</span> {ch.objectiveText}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-300">
                    <span className="px-2 py-0.5 rounded bg-slate-800">
                      {home?.shortName ?? ch.homeTeamId.toUpperCase()} vs{' '}
                      {away?.shortName ?? ch.awayTeamId.toUpperCase()}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-800">
                      {getStadiumById(ch.stadiumId).name}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300">
                      +{ch.rewardCoins} Monedas • +{ch.rewardRp} RP
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => onStartChallenge(ch)}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg"
                >
                  <Play className="w-4 h-4 fill-current" /> Jugar Desafío
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {STORY_CHAPTERS.map((chap) => {
            const done = storyProgress.completedChapters[chap.id];
            const home = allTeams[chap.homeTeamId];
            const away = allTeams[chap.awayTeamId];
            return (
              <div
                key={chap.id}
                className={`rounded-2xl border p-4 sm:p-5 transition-all ${
                  done
                    ? 'border-amber-400/50 bg-gradient-to-r from-amber-950/35 via-slate-900/90 to-slate-950'
                    : 'border-white/15 bg-gradient-to-r from-slate-900/90 via-blue-950/50 to-slate-900/90'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-black">
                        CAPÍTULO {chap.chapterNumber}
                      </span>
                      <h3 className="text-base sm:text-lg font-black text-white">{chap.title}</h3>
                      {done && (
                        <div className="flex items-center gap-0.5 text-amber-300">
                          {[1, 2, 3].map((s) => (
                            <Star
                              key={s}
                              className={`w-4 h-4 ${
                                s <= done.stars ? 'fill-amber-400 text-amber-400' : 'text-slate-600'
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="text-xs font-bold text-sky-300">{chap.location}</div>
                    <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                      “{chap.narrative}”
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-white">
                        {home?.name ?? chap.homeTeamId} ({chap.initialHomeScore}) vs{' '}
                        {away?.name ?? chap.awayTeamId} ({chap.initialAwayScore}) • Min {chap.startMinute}&apos;
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                        {chap.objectiveText}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300">
                        +{chap.rewardCoins} Monedas • +{chap.rewardRp} RP
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => onStartStoryChapter(chap)}
                    className="shrink-0 px-5 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    {done ? 'Rejugar Capítulo' : 'Jugar Capítulo'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
