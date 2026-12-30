import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  BarChart3,
  BookOpen,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Coins,
  Crosshair,
  Dumbbell,
  Eye,
  FastForward,
  Flame,
  Gamepad2,
  Globe,
  HeartPulse,
  Lock,
  MapPin,
  Maximize,
  Medal,
  Mic,
  Minimize,
  Moon,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Shield,
  ShoppingBag,
  Sparkles,
  Sun,
  Sunset,
  Target,
  Trophy,
  User,
  Users,
  Video,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { futbolAudio } from '../game/futbol/futbolAudio';
import { deriveSubSeed } from '../game/multiplayer/gameRules';
import { multiplayerClient } from '../services/multiplayerClient';
import {
  applyMatchToStandings,
  BASE_CLUBS_LIST,
  CareerSaveState,
  CHALLENGES_CATALOG,
  ChallengeDefinition,
  ChallengeMode,
  Club,
  computeOvr,
  createCupTournament,
  createDefaultMissionState,
  createDefaultSeasonRanking,
  createNewCareerSave,
  createNewManagerSave,
  CupBracketMatch,
  CupType,
  FootballPlayer,
  FormationId,
  FORMATIONS,
  FutbolSaveRoot,
  getAllTeamsMap,
  getClubAverageOvr,
  getInitialClubsMap,
  getPlayerAvgRating,
  getPlayerPassAccuracy,
  getPlayerSeasonStats,
  getSeasonDivision,
  getStadiumById,
  LeagueFixture,
  loadFutbolSave,
  ManagerSaveState,
  MatchDifficulty,
  MISSIONS_CATALOG,
  NATIONAL_TEAMS_LIST,
  PlayerAttributes,
  PlayerPosition,
  resolveCupUserMatchAndAdvance,
  sanitizeManagerSave,
  saveFutbolRoot,
  simulateAiMatchResult,
  sortStandings,
  STADIUMS,
  StadiumId,
  StoryChapter,
  TACTIC_META,
  TacticStyle,
} from '../game/futbol/futbolData';
import {
  CinematicEventType,
  confirmForcedHomeSub,
  createMatchState,
  cycleFreeKickPassTarget,
  MatchCinematicState,
  MatchInput,
  MatchRuntimeState,
  MatchWeather,
  MedicalAttentionAlert,
  PenaltyShootoutState,
  PendingForcedSub,
  PITCH_H,
  PITCH_W,
  PlayerLiveMatchStats,
  refreshLivePlayerRatings,
  resumeFromHalftime,
  SetPieceKind,
  skipMatchCinematic,
  startExtraTime,
  stepMatchSimulation,
  substituteHomePlayer,
  togglePlayCamera,
  triggerInstantReplay,
} from '../game/futbol/futbolEngine';
import {
  clearFutbolRenderCache,
  renderFootballMatch,
  renderFootballMinimap,
} from '../game/futbol/futbolRenderer';
import { PerformanceManager } from '../game/performance/PerformanceManager';
import { PerformanceMonitor } from '../game/performance/PerformanceMonitor';
import { FutbolProScene } from '../game/futbol/FutbolProScene';
import { FutbolNarratorOverlay } from './FutbolNarratorOverlay';
import { FutbolCupScreen } from './futbol/FutbolCupScreen';
import { FutbolChallengesAndStoryScreen } from './futbol/FutbolChallengesAndStoryScreen';
import { FutbolCustomizationScreen } from './futbol/FutbolCustomizationScreen';
import { FutbolMissionsAndRankingScreen } from './futbol/FutbolMissionsAndRankingScreen';
import {
  AchievementManager,
  PlatformAchievement,
} from '../game/systems/AchievementManager';
import { SoundSystem } from '../game/systems/SoundSystem';
import { TelemetryService } from '../game/telemetry/TelemetryService';
import { DeviceType } from '../hooks/useResponsiveDevice';
import { ExpandableSheet } from './ui/ResponsiveGameUI';

interface FutbolProGameProps {
  deviceType?: DeviceType;
  isLandscape?: boolean;
  isShortLandscape?: boolean;
  hasTouch?: boolean;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onExitToCatalog: () => void;
}

type ScreenView =
  | 'HUB'
  | 'QUICK_SETUP'
  | 'CUP'
  | 'CHALLENGES'
  | 'STORY'
  | 'CUSTOMIZE'
  | 'PROGRESSION'
  | 'CAREER_CREATE'
  | 'CAREER_HUB'
  | 'MANAGER_PICK'
  | 'MANAGER_HUB'
  | 'MATCH';

type MatchContextMode = 'quick' | 'career' | 'manager' | 'cup' | 'challenge' | 'story';

type ManagerTab = 'resumen' | 'tactica' | 'mercado' | 'entrenamiento' | 'liga';
type CareerTab = 'perfil' | 'entrenamiento' | 'ofertas' | 'liga';

const ClubCrestSvg: React.FC<{ club: Club; size?: number }> = ({ club, size = 28 }) => {
  const uid = `${club.id}-${size}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 44"
      className="shrink-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]"
      aria-label={club.shortName}
    >
      <defs>
        <clipPath id={`crest-clip-${uid}`}>
          {club.crestStyle === 'circle' ? (
            <circle cx="20" cy="22" r="18" />
          ) : club.crestStyle === 'diamond' ? (
            <polygon points="20,2 38,22 20,42 2,22" />
          ) : (
            <path d="M4,4 L36,4 L36,22 Q36,36 20,42 Q4,36 4,22 Z" />
          )}
        </clipPath>
        <linearGradient id={`crest-sheen-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
          <stop offset="48%" stopColor="#ffffff" stopOpacity="0.02" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.3" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#crest-clip-${uid})`}>
        <rect x="0" y="0" width="40" height="44" fill={club.primaryColor} />
        {club.kitPattern === 'stripes' && (
          <>
            <rect x="6" y="0" width="7" height="44" fill={club.secondaryColor} />
            <rect x="17" y="0" width="6" height="44" fill={club.secondaryColor} />
            <rect x="27" y="0" width="7" height="44" fill={club.secondaryColor} />
          </>
        )}
        {club.kitPattern === 'sash' && (
          <polygon points="0,8 12,0 40,32 28,44" fill={club.secondaryColor} />
        )}
        {club.kitPattern === 'diamond' && (
          <rect x="0" y="16" width="40" height="12" fill={club.secondaryColor} />
        )}
        <rect x="0" y="0" width="40" height="44" fill={`url(#crest-sheen-${uid})`} />
        <rect x="0" y="15" width="40" height="12.5" fill="rgba(2,6,23,0.86)" />
      </g>
      {club.crestStyle === 'circle' ? (
        <circle
          cx="20"
          cy="22"
          r="17.5"
          fill="none"
          stroke={club.accentColor}
          strokeWidth="2.5"
        />
      ) : club.crestStyle === 'diamond' ? (
        <polygon
          points="20,2.5 37.5,22 20,41.5 2.5,22"
          fill="none"
          stroke={club.accentColor}
          strokeWidth="2.5"
        />
      ) : (
        <path
          d="M4,4 L36,4 L36,22 Q36,36 20,42 Q4,36 4,22 Z"
          fill="none"
          stroke={club.accentColor}
          strokeWidth="2.5"
        />
      )}
      <text
        x="20"
        y="22.5"
        textAnchor="middle"
        dominantBaseline="middle"
        fill="#ffffff"
        fontSize="9.5"
        fontWeight="900"
        fontFamily="sans-serif"
      >
        {club.shortName}
      </text>
    </svg>
  );
};

const JerseyPreviewSvg: React.FC<{
  club: Club;
  number?: number;
  size?: number;
}> = ({ club, number = 10, size = 76 }) => {
  const uid = `kit-${club.id}-${number}-${size}`;
  const numFill = club.id === 'rma' ? '#0f172a' : '#facc15';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 84"
      className="shrink-0 drop-shadow-[0_6px_12px_rgba(0,0,0,0.6)]"
      aria-label={`Equipación ${club.shortName}`}
    >
      <defs>
        <clipPath id={`shirt-clip-${uid}`}>
          <path d="M24,10 L32,8 Q40,14 48,8 L56,10 L72,22 L64,34 L57,28 L57,54 L23,54 L23,28 L16,34 L8,22 Z" />
        </clipPath>
        <linearGradient id={`shirt-shade-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.32" />
        </linearGradient>
      </defs>
      {/* Jersey Body */}
      <g clipPath={`url(#shirt-clip-${uid})`}>
        <rect x="8" y="8" width="64" height="48" fill={club.primaryColor} />
        {club.kitPattern === 'stripes' && (
          <>
            <rect x="24" y="8" width="7" height="48" fill={club.secondaryColor} />
            <rect x="36.5" y="8" width="7" height="48" fill={club.secondaryColor} />
            <rect x="49" y="8" width="7" height="48" fill={club.secondaryColor} />
          </>
        )}
        {club.kitPattern === 'sash' && (
          <polygon points="18,10 30,8 62,54 50,56" fill={club.secondaryColor} />
        )}
        {club.kitPattern === 'diamond' && (
          <rect x="18" y="27" width="44" height="10" fill={club.secondaryColor} />
        )}
        <rect x="8" y="8" width="64" height="48" fill={`url(#shirt-shade-${uid})`} />
      </g>
      <path
        d="M24,10 L32,8 Q40,14 48,8 L56,10 L72,22 L64,34 L57,28 L57,54 L23,54 L23,28 L16,34 L8,22 Z"
        fill="none"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="1.3"
      />
      {/* Collar */}
      <path
        d="M32,8 Q40,16 48,8"
        fill="none"
        stroke={club.accentColor}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      {/* Dorsal Number */}
      <text
        x="40"
        y="35"
        textAnchor="middle"
        dominantBaseline="middle"
        fill={numFill}
        stroke={club.id === 'rma' ? '#ffffff' : '#020617'}
        strokeWidth="1.2"
        paintOrder="stroke"
        fontSize="16"
        fontWeight="900"
        fontFamily="sans-serif"
      >
        {number}
      </text>
      {/* Shorts */}
      <path
        d="M24,56 L56,56 L60,76 L43,76 L40,65 L37,76 L20,76 Z"
        fill={club.shortsColor}
        stroke="rgba(255,255,255,0.2)"
        strokeWidth="1.1"
      />
    </svg>
  );
};

/* Crisp white athlete silhouette icons matching broadcast touch buttons */
const PassActionSvg: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <circle cx="19" cy="6" r="2.6" fill="#ffffff" />
    <path
      d="M17.5 9.5L13 15.5L8.5 18.5M17.5 9.5L22.5 13.5L25.5 12M13 15.5L10.5 23.5M15 16L20 22.5L24.5 23.5"
      stroke="#ffffff"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="26.5" cy="24.5" r="2.2" fill="#ffffff" />
  </svg>
);

const ShootActionSvg: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <circle cx="20" cy="6.5" r="2.6" fill="#ffffff" />
    <path
      d="M18 10L12.5 15L7 12.5M18 10L23.5 13.5L26 16.5M12.5 15L9.5 24.5M15 16.5L21 20.5L16.5 25"
      stroke="#ffffff"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M5 17H10.5" stroke="#bae6fd" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const TackleActionSvg: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <circle cx="17" cy="11" r="2.5" fill="#ffffff" />
    <path
      d="M15.5 14L11 20.5L22.5 23.5M15.5 14L21 15.5M11 20.5L6.5 23.5"
      stroke="#ffffff"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="26" cy="23.5" r="2.2" fill="#ffffff" />
  </svg>
);

const SprintActionSvg: React.FC = () => (
  <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <circle cx="20.5" cy="5.5" r="2.7" fill="#ffffff" />
    <path
      d="M18.5 9L13 14.5L7.5 13M18.5 9L24 12.5L26 9.5M13 14.5L8.5 21.5L4.5 21M15.5 15.5L20 20L18.5 26.5"
      stroke="#ffffff"
      strokeWidth="2.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const PlayerRadarChartSvg: React.FC<{
  stats: PlayerAttributes;
  accentColor?: string;
  size?: number;
}> = ({ stats, accentColor = '#10b981', size = 188 }) => {
  const cx = 100;
  const cy = 100;
  const maxR = 68;
  const axes: Array<{ key: keyof PlayerAttributes; label: string }> = [
    { key: 'pac', label: 'RIT' },
    { key: 'sho', label: 'TIR' },
    { key: 'pas', label: 'PAS' },
    { key: 'dri', label: 'REG' },
    { key: 'def', label: 'DEF' },
    { key: 'phy', label: 'FÍS' },
  ];

  const getPoint = (idx: number, val: number) => {
    const angle = -Math.PI / 2 + (idx * Math.PI * 2) / axes.length;
    const r = (Math.max(15, Math.min(99, val)) / 100) * maxR;
    return {
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    };
  };

  const dataPts = axes.map((a, i) => getPoint(i, stats[a.key]));
  const dataPath = dataPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      className="shrink-0 mx-auto select-none"
      aria-label="Gráfico radar de atributos"
    >
      {[40, 60, 80, 100].map((lvl) => {
        const ringPts = axes
          .map((_, i) => getPoint(i, lvl))
          .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
          .join(' ');
        return (
          <polygon
            key={lvl}
            points={ringPts}
            fill={lvl === 100 ? 'rgba(15, 23, 42, 0.55)' : 'none'}
            stroke="rgba(148, 163, 184, 0.24)"
            strokeWidth={lvl === 100 ? 1.2 : 0.8}
          />
        );
      })}
      {axes.map((a, i) => {
        const edge = getPoint(i, 100);
        const labelPt = getPoint(i, 122);
        return (
          <g key={a.key}>
            <line
              x1={cx}
              y1={cy}
              x2={edge.x}
              y2={edge.y}
              stroke="rgba(148, 163, 184, 0.22)"
              strokeWidth="0.9"
            />
            <text
              x={labelPt.x}
              y={labelPt.y - 4}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#94a3b8"
              fontSize="9.5"
              fontWeight="800"
              fontFamily="sans-serif"
            >
              {a.label}
            </text>
            <text
              x={labelPt.x}
              y={labelPt.y + 7}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#f8fafc"
              fontSize="10"
              fontWeight="900"
              fontFamily="sans-serif"
            >
              {stats[a.key]}
            </text>
          </g>
        );
      })}
      <polygon
        points={dataPath}
        fill={accentColor}
        fillOpacity="0.28"
        stroke={accentColor}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {dataPts.map((pt, i) => (
        <circle
          key={i}
          cx={pt.x}
          cy={pt.y}
          r="3.2"
          fill="#f8fafc"
          stroke={accentColor}
          strokeWidth="1.8"
        />
      ))}
    </svg>
  );
};

function getRatingBadgeClass(rating: number): string {
  if (rating >= 8.2) return 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40';
  if (rating >= 7.1) return 'bg-sky-500/20 text-sky-300 border-sky-400/40';
  if (rating >= 6.2) return 'bg-amber-500/20 text-amber-300 border-amber-400/40';
  return 'bg-rose-500/20 text-rose-300 border-rose-400/40';
}

const MatchPlayerStatsTable: React.FC<{
  statsList: PlayerLiveMatchStats[];
  mvpPlayerId: string | null;
  club: Club;
}> = ({ statsList, mvpPlayerId, club }) => {
  const sorted = useMemo(
    () =>
      [...statsList].sort((a, b) => {
        if (b.rating !== a.rating) return b.rating - a.rating;
        return b.goals - a.goals;
      }),
    [statsList]
  );

  return (
    <div className="rounded-xl bg-slate-950 border border-slate-800 overflow-hidden">
      <div className="px-3 py-2 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ClubCrestSvg club={club} size={20} />
          <span className="text-xs font-black text-white">{club.name}</span>
        </div>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
          Rendimiento Individual
        </span>
      </div>
      <div className="overflow-x-auto max-h-56 overflow-y-auto">
        <table className="w-full text-[11px] text-left tabular-nums">
          <thead className="bg-slate-900/90 text-slate-400 sticky top-0">
            <tr>
              <th className="py-1.5 px-2.5">Jugador</th>
              <th className="py-1.5 px-1.5 text-center">Min</th>
              <th className="py-1.5 px-1.5 text-center">G</th>
              <th className="py-1.5 px-1.5 text-center">A</th>
              <th className="py-1.5 px-1.5 text-center">Rem</th>
              <th className="py-1.5 px-1.5 text-center">Pas%</th>
              <th className="py-1.5 px-1.5 text-center">Rob</th>
              <th className="py-1.5 px-1.5 text-center">Par</th>
              <th className="py-1.5 px-1.5 text-center">Tarj</th>
              <th className="py-1.5 px-2.5 text-right">Nota</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((p) => {
              const passPct =
                p.passesAttempted > 0
                  ? Math.round((p.passesCompleted / p.passesAttempted) * 100)
                  : 0;
              const isMvp = p.playerId === mvpPlayerId;
              return (
                <tr
                  key={p.playerId}
                  className={`border-t border-slate-800/70 ${
                    isMvp ? 'bg-amber-950/25' : ''
                  }`}
                >
                  <td className="py-1.5 px-2.5">
                    <div className="flex items-center gap-1.5 min-w-[120px]">
                      <span className="text-[10px] font-black text-slate-500 w-5">
                        #{p.number}
                      </span>
                      <span className="font-bold text-white truncate max-w-[105px]">
                        {p.name}
                      </span>
                      <span className="text-[10px] text-sky-400 font-bold">{p.pos}</span>
                      {isMvp && (
                        <span className="text-[9.5px] font-black text-amber-400">★MVP</span>
                      )}
                    </div>
                  </td>
                  <td className="py-1.5 px-1.5 text-center text-slate-300">
                    {Math.max(1, Math.round(p.minutesPlayed))}&apos;
                  </td>
                  <td className="py-1.5 px-1.5 text-center font-black text-emerald-400">
                    {p.goals > 0 ? p.goals : '-'}
                  </td>
                  <td className="py-1.5 px-1.5 text-center font-bold text-sky-400">
                    {p.assists > 0 ? p.assists : '-'}
                  </td>
                  <td className="py-1.5 px-1.5 text-center text-slate-300">
                    {p.shots > 0 ? `${p.shots}` : '-'}
                  </td>
                  <td className="py-1.5 px-1.5 text-center text-slate-300">
                    {p.passesAttempted > 0 ? `${passPct}%` : '-'}
                  </td>
                  <td className="py-1.5 px-1.5 text-center text-slate-300">
                    {p.tackles + p.interceptions > 0 ? p.tackles + p.interceptions : '-'}
                  </td>
                  <td className="py-1.5 px-1.5 text-center text-amber-300">
                    {p.saves > 0 ? p.saves : '-'}
                  </td>
                  <td className="py-1.5 px-1.5 text-center">
                    {p.redCards > 0 ? '🟥' : p.yellowCards > 0 ? '🟨' : '-'}
                  </td>
                  <td className="py-1.5 px-2.5 text-right">
                    <span
                      className={`inline-block px-1.5 py-0.5 rounded border text-[10px] font-black ${getRatingBadgeClass(
                        p.rating
                      )}`}
                    >
                      {p.rating.toFixed(1)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

function commitLivePlayerStatsToClubs(
  clubsMap: Record<string, Club>,
  state: MatchRuntimeState
): Record<string, Club> {
  refreshLivePlayerRatings(state);
  const nextClubs = { ...clubsMap };
  const commitClub = (clubId: string, oppGoals: number) => {
    const club = nextClubs[clubId];
    if (!club) return;
    const nextRoster = club.roster.map((p) => {
      const live = state.playerStats[p.id];
      if (!live) return p;
      const prev = getPlayerSeasonStats(p);
      const mins = Math.max(1, Math.round(live.minutesPlayed));
      const cleanSheetInc =
        (p.pos === 'POR' || p.pos === 'DEF') && oppGoals === 0 && mins >= 20 ? 1 : 0;
      const isMvp = state.mvpPlayerId === p.id ? 1 : 0;
      return {
        ...p,
        goals: p.goals + live.goals,
        assists: p.assists + live.assists,
        seasonStats: {
          matchesPlayed: prev.matchesPlayed + 1,
          minutesPlayed: prev.minutesPlayed + mins,
          goals: prev.goals + live.goals,
          assists: prev.assists + live.assists,
          shots: prev.shots + live.shots,
          shotsOnTarget: prev.shotsOnTarget + live.shotsOnTarget,
          passesAttempted: prev.passesAttempted + live.passesAttempted,
          passesCompleted: prev.passesCompleted + live.passesCompleted,
          tackles: prev.tackles + live.tackles,
          interceptions: prev.interceptions + live.interceptions,
          saves: prev.saves + live.saves,
          cleanSheets: prev.cleanSheets + cleanSheetInc,
          yellowCards: prev.yellowCards + live.yellowCards,
          redCards: prev.redCards + live.redCards,
          mvpCount: prev.mvpCount + isMvp,
          ratingSum: Number((prev.ratingSum + live.rating).toFixed(2)),
          ratingCount: prev.ratingCount + 1,
        },
      };
    });
    nextClubs[clubId] = { ...club, roster: nextRoster };
  };
  commitClub(state.homeClub.id, state.awayScore);
  commitClub(state.awayClub.id, state.homeScore);
  return nextClubs;
}

export const FutbolProGame: React.FC<FutbolProGameProps> = ({
  deviceType = 'desktop',
  isLandscape = true,
  isShortLandscape = false,
  hasTouch = false,
  isFullscreen = false,
  onToggleFullscreen,
  onExitToCatalog,
}) => {
  const isPhone = deviceType === 'phone';
  const isTablet = deviceType === 'tablet';
  const isDesktop = deviceType === 'desktop';

  const [saveRoot, setSaveRoot] = useState<FutbolSaveRoot>(() => loadFutbolSave());
  const [screen, setScreen] = useState<ScreenView>('HUB');
  const [muted, setMuted] = useState(() => SoundSystem.getInstance().isMuted());
  const [showDesktopTouchPad, setShowDesktopTouchPad] = useState(() => Boolean(hasTouch));
  const [mobilePerfMode, setMobilePerfMode] = useState<boolean>(() => isPhone);
  const mobilePerfRef = useRef<boolean>(isPhone);
  const isPhoneRef = useRef<boolean>(isPhone);
  useEffect(() => {
    isPhoneRef.current = isPhone;
    if (isPhone) {
      setMobilePerfMode(true);
    }
  }, [isPhone]);
  useEffect(() => {
    mobilePerfRef.current = mobilePerfMode;
  }, [mobilePerfMode]);

  const triggerTouchHaptic = useCallback((ms = 12) => {
    if (
      isPhoneRef.current &&
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
      try {
        navigator.vibrate(ms);
      } catch {
        // Ignore if browser blocks vibration
      }
    }
  }, []);

  // Quick Match Setup State
  const [quickTeamCategory, setQuickTeamCategory] = useState<'club' | 'national'>('club');
  const [quickHomeId, setQuickHomeId] = useState('bar');
  const [quickAwayId, setQuickAwayId] = useState('rma');
  const [quickDifficulty, setQuickDifficulty] = useState<MatchDifficulty>('profesional');
  const [quickDuration, setQuickDuration] = useState<number>(120);
  const [quickKnockout, setQuickKnockout] = useState<boolean>(false);
  const [selectedWeather, setSelectedWeather] = useState<MatchWeather>(
    () => saveRoot.preferredWeather ?? 'soleado'
  );
  const [selectedStadiumId, setSelectedStadiumId] = useState<StadiumId>(
    () => saveRoot.selectedStadiumId ?? 'estadio_pro'
  );
  const [activeCupMatchId, setActiveCupMatchId] = useState<string | null>(null);
  const [activeChallenge, setActiveChallenge] = useState<ChallengeDefinition | null>(null);
  const [activeStoryChapter, setActiveStoryChapter] = useState<StoryChapter | null>(null);
  const [showRulesModal, setShowRulesModal] = useState<boolean>(false);
  const [showAchievementsModal, setShowAchievementsModal] = useState<boolean>(false);
  const [achFilter, setAchFilter] = useState<'ALL' | 'UNLOCKED' | 'LOCKED'>('ALL');
  const [, setAchTick] = useState<number>(0);
  const [matchUnlockedAchievements, setMatchUnlockedAchievements] = useState<PlatformAchievement[]>([]);

  // Career Creation State
  const [careerName, setCareerName] = useState('Leo Márquez');
  const [careerNumber, setCareerNumber] = useState(10);
  const [careerPos, setCareerPos] = useState<Exclude<PlayerPosition, 'POR'>>('DEL');
  const [careerClubId, setCareerClubId] = useState('bar');
  const [careerHair, setCareerHair] = useState('#1a1614');
  const [careerSkin, setCareerSkin] = useState('#e0a980');
  const [careerLockPlayer, setCareerLockPlayer] = useState(false);

  // Hub Tabs
  const [managerTab, setManagerTab] = useState<ManagerTab>('resumen');
  const [careerTab, setCareerTab] = useState<CareerTab>('perfil');
  const [swapStarterIdx, setSwapStarterIdx] = useState<number | null>(null);
  const [marketFilter, setMarketFilter] = useState<'ALL' | PlayerPosition>('ALL');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [inspectedPlayer, setInspectedPlayer] = useState<{
    player: FootballPlayer;
    club?: Club;
  } | null>(null);
  const [showQuickRostersModal, setShowQuickRostersModal] = useState(false);
  const [quickRosterClubTab, setQuickRosterClubTab] = useState<'home' | 'away'>('home');
  const [managerSquadView, setManagerSquadView] = useState<'campo' | 'tabla'>('campo');
  const [summaryModalTab, setSummaryModalTab] = useState<'resumen' | 'jugadores'>('resumen');
  const [summaryTeamTab, setSummaryTeamTab] = useState<'home' | 'away'>('home');
  const [halftimeStatsOpen, setHalftimeStatsOpen] = useState(false);

  // Live Match Refs & HUD State
  const matchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const matchStateRef = useRef<MatchRuntimeState | null>(null);
  const futbolSceneRef = useRef<FutbolProScene | null>(null);
  const prevHomeScoreRef = useRef<number>(0);
  const prevAwayScoreRef = useRef<number>(0);
  const hatTrickCheckedRef = useRef<boolean>(false);
  const fulltimeAchCheckedRef = useRef<boolean>(false);
  const onlineFinishSentRef = useRef<boolean>(false);
  const lastFutbolRelayAtRef = useRef<number>(0);
  const lastGuestInputSentAtRef = useRef<number>(0);
  const lastOnlineSeedLaunchedRef = useRef<number | null>(null);
  const remoteAwayInputRef = useRef<MatchInput>({
    moveX: 0,
    moveY: 0,
    sprint: false,
    passPressed: false,
    shootHeld: false,
    shootReleased: false,
    tacklePressed: false,
  });
  const setPieceSeqRef = useRef<number>(0);
  const lastSetPieceRef = useRef<MatchRuntimeState['setPiece']>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const virtualInputRef = useRef({
    joyX: 0,
    joyY: 0,
    sprint: false,
    passQueued: false,
    shootHeld: false,
    shootReleased: false,
    tackleQueued: false,
    curveDir: 0,
    cameraLateralDir: 0,
    diveChoiceQueued: null as -1 | 0 | 1 | null,
  });

  const [matchContext, setMatchContext] = useState<MatchContextMode>('quick');
  const [matchPaused, setMatchPaused] = useState(false);
  const [matchSpeed, setMatchSpeed] = useState<1 | 2>(1);
  const [showMatchSettings, setShowMatchSettings] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [mobileMinimapVisible, setMobileMinimapVisible] = useState(true);
  const [mobileSetPiecePanelOpen, setMobileSetPiecePanelOpen] = useState(false);
  const [coachAutoUi, setCoachAutoUi] = useState(false);
  const [homeTacticUi, setHomeTacticUi] = useState<TacticStyle>('ofensivo');
  const [liveWeatherUi, setLiveWeatherUi] = useState<MatchWeather>('soleado');
  const [liveSubStarterIdx, setLiveSubStarterIdx] = useState<number | null>(null);
  const [, setSubUiTick] = useState(0);
  const [hudSnapshot, setHudSnapshot] = useState<{
    homeScore: number;
    awayScore: number;
    minute: number;
    second: number;
    period: 1 | 2 | 3 | 4 | 5;
    inAddedTime: boolean;
    addedTimeMin: number;
    homeRedCards: number;
    awayRedCards: number;
    phase: MatchRuntimeState['phase'];
    hasBall: boolean;
    stamina: number;
    controlledName: string;
    controlledNum: number;
    controlledBooked: boolean;
    lastCommentary: string;
    lastCommentaryMin: number;
    setPiecePrompt: string;
    setPieceKind: SetPieceKind | null;
    setPieceTeam: 'home' | 'away' | null;
    setPieceSeq: number;
    setPieceTakerName: string;
    setPieceGkName: string;
    setPieceDistM: number;
    setPieceKickingClub: string;
    setPieceDefendingClub: string;
    passTargetName: string;
    passTargetNum: number | null;
    cameraMode: MatchRuntimeState['cameraMode'];
    cameraCurve: number;
    showTrajectory: boolean;
    gkDiveChoice: -1 | 0 | 1 | null;
    shootout: PenaltyShootoutState | null;
    shootCharge: number;
    homePossPct: number;
    homeShots: number;
    awayShots: number;
    medicalAlert: MedicalAttentionAlert | null;
    pendingForcedSub: PendingForcedSub | null;
    cinematicActive: boolean;
    cinematicType: CinematicEventType | null;
    cinematicSkippable: boolean;
    fulltimeCinematicDone: boolean;
  }>({
    homeScore: 0,
    awayScore: 0,
    minute: 0,
    second: 0,
    period: 1,
    inAddedTime: false,
    addedTimeMin: 1,
    homeRedCards: 0,
    awayRedCards: 0,
    phase: 'kickoff',
    hasBall: false,
    stamina: 100,
    controlledName: '',
    controlledNum: 10,
    controlledBooked: false,
    lastCommentary: '',
    lastCommentaryMin: 1,
    setPiecePrompt: '',
    setPieceKind: null,
    setPieceTeam: null,
    setPieceSeq: 0,
    setPieceTakerName: '',
    setPieceGkName: '',
    setPieceDistM: 22,
    setPieceKickingClub: '',
    setPieceDefendingClub: '',
    passTargetName: '',
    passTargetNum: null,
    cameraMode: 'pro_3d',
    cameraCurve: 0,
    showTrajectory: true,
    gkDiveChoice: null,
    shootout: null,
    shootCharge: 0,
    homePossPct: 50,
    homeShots: 0,
    awayShots: 0,
    medicalAlert: null,
    pendingForcedSub: null,
    cinematicActive: false,
    cinematicType: null,
    cinematicSkippable: false,
    fulltimeCinematicDone: false,
  });
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState(false);
  const joyDragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    centerX: number;
    centerY: number;
  }>({
    active: false,
    pointerId: null,
    centerX: 0,
    centerY: 0,
  });

  const persistRoot = useCallback((next: FutbolSaveRoot) => {
    const cleanNext: FutbolSaveRoot = next.manager
      ? { ...next, manager: sanitizeManagerSave(next.manager) }
      : next;
    setSaveRoot(cleanNext);
    saveFutbolRoot(cleanNext);
  }, []);

  useEffect(() => {
    const unsub = AchievementManager.subscribe(() => setAchTick((t) => t + 1));
    return unsub;
  }, []);

  const futbolAchievements = useMemo(
    () => AchievementManager.getAllAchievements().filter((a) => a.gameId === 'futbol_pro'),
    []
  );
  const futbolAchUnlockedCount = futbolAchievements.filter((a) =>
    AchievementManager.isUnlocked(a.id)
  ).length;

  const showToast = useCallback((msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => {
      setStatusNotice((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    SoundSystem.getInstance().setMuted(next);
  };

  // Start Live Match
  const launchLiveMatch = useCallback(
    (opts: {
      context: MatchContextMode;
      homeClub: Club;
      awayClub: Club;
      difficulty: MatchDifficulty;
      durationSec: number;
      weather?: MatchWeather;
      stadiumId?: StadiumId;
      lockToPlayerId?: string | null;
      coachAutoMode?: boolean;
      knockoutTiebreaker?: boolean;
      initialHomeScore?: number;
      initialAwayScore?: number;
      startMinute?: number;
      challengeMode?: ChallengeMode | null;
      challengeTargetGoals?: number;
    }) => {
      const chosenWeather = opts.weather ?? selectedWeather;
      const chosenStadium = opts.stadiumId ?? selectedStadiumId;
      const mState = createMatchState({
        homeClub: opts.homeClub,
        awayClub: opts.awayClub,
        difficulty: opts.difficulty,
        durationRealSec: opts.durationSec,
        weather: chosenWeather,
        stadiumId: chosenStadium,
        lockToPlayerId: opts.lockToPlayerId ?? null,
        coachAutoMode: opts.coachAutoMode ?? false,
        knockoutTiebreaker: opts.knockoutTiebreaker ?? false,
        initialHomeScore: opts.initialHomeScore,
        initialAwayScore: opts.initialAwayScore,
        startMinute: opts.startMinute,
        challengeMode: opts.challengeMode ?? null,
        challengeTargetGoals: opts.challengeTargetGoals,
      });
      matchStateRef.current = mState;
      futbolSceneRef.current = new FutbolProScene(mState);
      prevHomeScoreRef.current = mState.homeScore;
      prevAwayScoreRef.current = mState.awayScore;
      hatTrickCheckedRef.current = false;
      fulltimeAchCheckedRef.current = false;
      onlineFinishSentRef.current = false;
      remoteAwayInputRef.current = {
        moveX: 0,
        moveY: 0,
        sprint: false,
        passPressed: false,
        shootHeld: false,
        shootReleased: false,
        tacklePressed: false,
      };
      setPieceSeqRef.current = 0;
      lastSetPieceRef.current = null;
      setMatchUnlockedAchievements([]);
      setMatchContext(opts.context);
      setMatchPaused(false);
      setMatchSpeed(opts.coachAutoMode ? 2 : 1);
      setCoachAutoUi(Boolean(opts.coachAutoMode));
      setHomeTacticUi(opts.homeClub.tactic);
      setLiveWeatherUi(chosenWeather);
      setLiveSubStarterIdx(null);
      setShowMatchSettings(false);
      setSummaryModalTab('resumen');
      setSummaryTeamTab('home');
      setHalftimeStatsOpen(false);
      setHudSnapshot({
        homeScore: mState.homeScore,
        awayScore: mState.awayScore,
        minute: mState.matchMinute,
        second: 0,
        period: mState.period,
        inAddedTime: false,
        addedTimeMin: 1,
        homeRedCards: 0,
        awayRedCards: 0,
        phase: mState.phase,
        hasBall: false,
        stamina: 100,
        controlledName: opts.homeClub.roster[9]?.name ?? '',
        controlledNum: opts.homeClub.roster[9]?.number ?? 10,
        controlledBooked: false,
        lastCommentary: mState.commentaryLog[0]?.text ?? '',
        lastCommentaryMin: 1,
        setPiecePrompt: '',
        setPieceKind: null,
        setPieceTeam: null,
        setPieceSeq: 0,
        setPieceTakerName: '',
        setPieceGkName: '',
        setPieceDistM: 22,
        setPieceKickingClub: opts.homeClub.shortName,
        setPieceDefendingClub: opts.awayClub.shortName,
        passTargetName: '',
        passTargetNum: null,
        cameraMode: mState.cameraMode,
        cameraCurve: 0,
        showTrajectory: mState.showTrajectory,
        gkDiveChoice: null,
        shootout: null,
        shootCharge: 0,
        homePossPct: 50,
        homeShots: 0,
        awayShots: 0,
        medicalAlert: null,
        pendingForcedSub: null,
        cinematicActive: false,
        cinematicType: null,
        cinematicSkippable: false,
        fulltimeCinematicDone: false,
      });
      setScreen('MATCH');
      futbolAudio.playUiClick();

      TelemetryService.getInstance().logEvent('TRIAL_STARTED', {
        scene: 'FutbolProScene',
        detail: `${opts.context.toUpperCase()}: ${opts.homeClub.shortName} vs ${opts.awayClub.shortName}`,
      });
    },
    [selectedWeather]
  );

  // Online 1v1 Multiplayer Launch & Realtime Sync Listeners
  useEffect(() => {
    const startOnlineMatchForRoom = (roomSeed: number) => {
      if (lastOnlineSeedLaunchedRef.current === roomSeed && matchStateRef.current?.isOnlineMatch) {
        return;
      }
      lastOnlineSeedLaunchedRef.current = roomSeed;
      const clubs = BASE_CLUBS_LIST;
      const homeIdx = deriveSubSeed(roomSeed, 3) % clubs.length;
      let awayIdx = deriveSubSeed(roomSeed, 11) % clubs.length;
      if (awayIdx === homeIdx) awayIdx = (homeIdx + 1) % clubs.length;
      const weathers: MatchWeather[] = ['soleado', 'noche', 'lluvia'];
      const weather = weathers[deriveSubSeed(roomSeed, 19) % weathers.length];

      launchLiveMatch({
        context: 'quick',
        homeClub: clubs[homeIdx],
        awayClub: clubs[awayIdx],
        difficulty: 'profesional',
        durationSec: 180,
        weather,
        knockoutTiebreaker: false,
      });
      if (matchStateRef.current) {
        matchStateRef.current.isOnlineMatch = true;
      }
    };

    if (multiplayerClient.isInActiveMatch('futbol_pro')) {
      startOnlineMatchForRoom(multiplayerClient.getRoomSeed());
    }

    const unsubStart = multiplayerClient.onMatchStart((room) => {
      if (room.gameId === 'futbol-pro' || room.sceneKey === 'FutbolProScene') {
        startOnlineMatchForRoom(room.matchSeed);
      }
    });

    const unsubRelay = multiplayerClient.onActionRelay((msg) => {
      const mState = matchStateRef.current;
      if (!mState || !multiplayerClient.isInActiveMatch('futbol_pro')) return;

      if (msg.kind === 'futbol_input' && multiplayerClient.isHost()) {
        const p = msg.payload as Partial<MatchInput>;
        const cur = remoteAwayInputRef.current;
        remoteAwayInputRef.current = {
          moveX: typeof p.moveX === 'number' ? p.moveX : 0,
          moveY: typeof p.moveY === 'number' ? p.moveY : 0,
          sprint: Boolean(p.sprint),
          passPressed: cur.passPressed || Boolean(p.passPressed),
          shootHeld: Boolean(p.shootHeld),
          shootReleased: cur.shootReleased || Boolean(p.shootReleased),
          tacklePressed: cur.tacklePressed || Boolean(p.tacklePressed),
        };
      } else if (msg.kind === 'futbol_state' && !multiplayerClient.isHost()) {
        const p = msg.payload as {
          elapsedRealSec?: number;
          matchMinute?: number;
          matchSecond?: number;
          period?: 1 | 2 | 3 | 4 | 5;
          phase?: MatchRuntimeState['phase'];
          homeScore?: number;
          awayScore?: number;
          controlledId?: string;
          awayControlledId?: string | null;
          shootCharge?: number;
          ball?: { x: number; y: number; z: number; vx: number; vy: number; ownerId: string | null };
          actors?: Array<[string, number, number, number, number, number, number, number, number]>;
          commentary?: string;
          eventCallout?: string;
          homePossFrames?: number;
          awayPossFrames?: number;
          homeShots?: number;
          awayShots?: number;
        };
        if (typeof p.elapsedRealSec === 'number') mState.elapsedRealSec = p.elapsedRealSec;
        if (typeof p.matchMinute === 'number') mState.matchMinute = p.matchMinute;
        if (typeof p.matchSecond === 'number') mState.matchSecond = p.matchSecond;
        if (p.period) mState.period = p.period;
        if (p.phase) mState.phase = p.phase;
        if (typeof p.homeScore === 'number') mState.homeScore = p.homeScore;
        if (typeof p.awayScore === 'number') mState.awayScore = p.awayScore;
        if (typeof p.awayControlledId === 'string') {
          mState.awayControlledId = p.awayControlledId;
          mState.controlledId = p.awayControlledId;
        } else if (typeof p.controlledId === 'string') {
          mState.controlledId = p.controlledId;
        }
        if (typeof p.shootCharge === 'number') mState.shootCharge = p.shootCharge;
        if (typeof p.homePossFrames === 'number') mState.stats.homePossessionFrames = p.homePossFrames;
        if (typeof p.awayPossFrames === 'number') mState.stats.awayPossessionFrames = p.awayPossFrames;
        if (typeof p.homeShots === 'number') mState.stats.homeShots = p.homeShots;
        if (typeof p.awayShots === 'number') mState.stats.awayShots = p.awayShots;
        if (p.ball) {
          mState.ball.x = p.ball.x;
          mState.ball.y = p.ball.y;
          mState.ball.z = p.ball.z;
          mState.ball.vx = p.ball.vx;
          mState.ball.vy = p.ball.vy;
          mState.ball.ownerId = p.ball.ownerId;
        }
        if (Array.isArray(p.actors)) {
          for (const row of p.actors) {
            const actor = mState.actors.find((a) => a.id === row[0]);
            if (!actor) continue;
            actor.x = row[1];
            actor.y = row[2];
            actor.vx = row[3];
            actor.vy = row[4];
            actor.facing = row[5];
            actor.stamina = row[6];
            actor.slideTimer = row[7] ? 0.15 : 0;
            actor.kickTimer = row[8] ? 0.15 : 0;
          }
        }
        if (p.commentary && mState.commentaryLog[0]?.text !== p.commentary) {
          mState.commentaryLog.unshift({
            minute: Math.max(1, mState.matchMinute),
            text: p.commentary,
            type: 'info',
          });
          if (mState.commentaryLog.length > 20) mState.commentaryLog.length = 20;
        }
        if (p.eventCallout) {
          mState.eventCalloutText = p.eventCallout;
          mState.eventCalloutTimer = 1.2;
        }
        const pRef = (
          p as {
            referee?: {
              x: number;
              y: number;
              facing: number;
              gesture: MatchRuntimeState['referee']['gesture'];
              cardTimer: number;
              cardColor: MatchRuntimeState['referee']['cardColor'];
            };
          }
        ).referee;
        if (pRef) {
          mState.referee.x = pRef.x;
          mState.referee.y = pRef.y;
          mState.referee.facing = pRef.facing;
          mState.referee.gesture = pRef.gesture;
          mState.referee.cardTimer = pRef.cardTimer;
          mState.referee.cardColor = pRef.cardColor;
        }
        const pCin = (
          p as {
            cinematic?: {
              id: string;
              type: CinematicEventType;
              elapsed: number;
              duration: number;
              focusX: number;
              focusY: number;
              goalX: number;
              lookY: number;
              camBack: number;
              camHeight: number;
              letterboxWeight: number;
              card: MatchCinematicState['card'];
              offsideX?: number;
              offsideSide?: 'top' | 'bottom';
            } | null;
          }
        ).cinematic;
        if (pCin) {
          mState.cameraMode = 'cinematic';
          mState.cameraSpotX = pCin.focusX;
          mState.cameraSpotY = pCin.focusY;
          mState.cameraGoalX = pCin.goalX;
          mState.cameraLookY = pCin.lookY;
          mState.cameraCinematicBack = pCin.camBack;
          mState.cameraCinematicHeight = pCin.camHeight;
          mState.cameraTransition = 1;
          mState.cinematic = {
            id: pCin.id,
            type: pCin.type,
            elapsed: pCin.elapsed,
            duration: pCin.duration,
            skippableAfter: 99,
            focusX: pCin.focusX,
            focusY: pCin.focusY,
            startFocusX: pCin.focusX,
            startFocusY: pCin.focusY,
            endFocusX: pCin.focusX,
            endFocusY: pCin.focusY,
            startLookAngle: 0,
            endLookAngle: 0,
            startCamBack: pCin.camBack,
            endCamBack: pCin.camBack,
            startCamHeight: pCin.camHeight,
            endCamHeight: pCin.camHeight,
            letterboxWeight: pCin.letterboxWeight,
            team: pCin.card.team,
            offsideX: pCin.offsideX,
            offsideSide: pCin.offsideSide,
            extraActors: [],
            card: pCin.card,
            savedPositions: [],
            blocksSimulation: false,
            audioBeatFired: true,
            secondaryBeatFired: true,
            restoreSetPieceCamera: false,
          };
        } else if (mState.cinematic) {
          mState.cinematic = null;
          mState.cameraMode = 'broadcast';
        }
      }
    });

    return () => {
      unsubStart();
      unsubRelay();
    };
  }, [launchLiveMatch]);

  // Keyboard Listeners for Match
  useEffect(() => {
    if (screen !== 'MATCH') return;

    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)
      ) {
        e.preventDefault();
      }
      if (!keysRef.current.has(code)) {
        if (
          (code === 'Enter' || code === 'Space') &&
          matchStateRef.current?.cinematic &&
          !multiplayerClient.isInActiveMatch('futbol_pro')
        ) {
          if (skipMatchCinematic(matchStateRef.current)) {
            keysRef.current.add(code);
            return;
          }
        }
        if (code === 'KeyJ' || code === 'Space' || code === 'KeyZ') {
          virtualInputRef.current.passQueued = true;
        }
        if (code === 'KeyK' || code === 'KeyX') {
          virtualInputRef.current.shootHeld = true;
        }
        if (code === 'KeyL' || code === 'KeyC' || code === 'KeyE') {
          virtualInputRef.current.tackleQueued = true;
        }
        if (code === 'KeyT' && matchStateRef.current) {
          matchStateRef.current.showTrajectory = !matchStateRef.current.showTrajectory;
        }
        if (code === 'KeyV' && matchStateRef.current) {
          const nextCam = togglePlayCamera(matchStateRef.current);
          showToast(
            nextCam === 'pro_3d'
              ? '🎥 Cámara Pro 3D activada'
              : '📺 Cámara TV Clásica activada'
          );
        }
        if (matchStateRef.current?.cameraMode === 'goalkeeper') {
          if (code === 'KeyQ' || code === 'Digit1') {
            virtualInputRef.current.diveChoiceQueued = -1;
          } else if (code === 'Digit2') {
            virtualInputRef.current.diveChoiceQueued = 0;
          } else if (code === 'KeyR' || code === 'Digit3') {
            virtualInputRef.current.diveChoiceQueued = 1;
          }
        }
        if ((code === 'KeyP' || code === 'Escape') && !multiplayerClient.isInActiveMatch('futbol_pro')) {
          setMatchPaused((p) => !p);
        }
      }
      keysRef.current.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      keysRef.current.delete(code);
      if (code === 'KeyK' || code === 'KeyX') {
        if (virtualInputRef.current.shootHeld) {
          virtualInputRef.current.shootHeld = false;
          virtualInputRef.current.shootReleased = true;
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      keysRef.current.clear();
    };
  }, [screen, showToast]);

  // Main Match Animation Loop
  useEffect(() => {
    if (screen !== 'MATCH') return;

    let rafId = 0;
    let lastTime = performance.now();
    let lastRenderTs = 0;
    let hudTick = 0;
    let minimapFrameCount = 0;
    let cachedCssW = 0;
    let cachedCssH = 0;
    let cachedCtxEl: HTMLCanvasElement | null = null;
    let cachedCtx: CanvasRenderingContext2D | null = null;
    let qProfile = PerformanceManager.getProfile();
    const unsubQuality = PerformanceManager.subscribe((p) => {
      qProfile = p;
    });

    const measureCanvas = () => {
      const c = matchCanvasRef.current;
      if (!c) return;
      const rect = c.getBoundingClientRect();
      if (rect.width > 10 && rect.height > 10) {
        cachedCssW = rect.width;
        cachedCssH = rect.height;
      }
    };
    measureCanvas();
    const ro =
      typeof ResizeObserver !== 'undefined' && matchCanvasRef.current
        ? new ResizeObserver(() => measureCanvas())
        : null;
    if (ro && matchCanvasRef.current) ro.observe(matchCanvasRef.current);
    window.addEventListener('resize', measureCanvas);

    const frame = (now: number) => {
      if (qProfile.minFrameIntervalMs > 0 && now - lastRenderTs < qProfile.minFrameIntervalMs) {
        rafId = requestAnimationFrame(frame);
        return;
      }
      lastRenderTs = now;
      PerformanceMonitor.beginFrame(now);
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const scene = futbolSceneRef.current;
      const state = scene?.state ?? matchStateRef.current;
      const canvas = matchCanvasRef.current;
      if (state && canvas) {
        const useMobilePerf =
          mobilePerfRef.current || isPhoneRef.current || qProfile.tier === 'LOW';
        const dpr = Math.min(window.devicePixelRatio || 1, qProfile.maxDpr);
        if (cachedCssW <= 10 || cachedCssH <= 10) {
          measureCanvas();
        }
        if (cachedCssW > 10 && cachedCssH > 10) {
          const targetW = Math.round(cachedCssW * dpr);
          const targetH = Math.round(cachedCssH * dpr);
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }
        }
        if (cachedCtxEl !== canvas) {
          cachedCtxEl = canvas;
          cachedCtx = canvas.getContext('2d', { alpha: false });
        }
        const simStart = performance.now();

        const isOnlineMatch = multiplayerClient.isInActiveMatch('futbol_pro');
        const isOnlineHost = isOnlineMatch && multiplayerClient.isHost();

        if (!matchPaused || isOnlineMatch) {
          const keys = keysRef.current;
          let kx = 0;
          let ky = 0;
          if (keys.has('KeyA') || keys.has('ArrowLeft')) kx -= 1;
          if (keys.has('KeyD') || keys.has('ArrowRight')) kx += 1;
          if (keys.has('KeyW') || keys.has('ArrowUp')) ky -= 1;
          if (keys.has('KeyS') || keys.has('ArrowDown')) ky += 1;

          const vIn = virtualInputRef.current;
          const joyMag = Math.hypot(vIn.joyX, vIn.joyY);
          const moveX = joyMag > 0.08 ? vIn.joyX : kx;
          const moveY = joyMag > 0.08 ? vIn.joyY : ky;
          const sprint =
            vIn.sprint || keys.has('ShiftLeft') || keys.has('ShiftRight');

          let kCurve = 0;
          if (keys.has('KeyQ')) kCurve -= 1;
          if (keys.has('KeyR')) kCurve += 1;
          const curveInput = vIn.curveDir !== 0 ? vIn.curveDir : kCurve;

          let kCamLat = 0;
          if (keys.has('BracketLeft')) kCamLat -= 1;
          if (keys.has('BracketRight')) kCamLat += 1;
          const cameraLateralInput = vIn.cameraLateralDir !== 0 ? vIn.cameraLateralDir : kCamLat;
          const diveInput = vIn.diveChoiceQueued;

          const input: MatchInput = {
            moveX,
            moveY,
            sprint,
            passPressed: vIn.passQueued,
            shootHeld: vIn.shootHeld,
            shootReleased: vIn.shootReleased,
            tacklePressed: vIn.tackleQueued,
            curveInput,
            cameraLateralInput,
            diveInput,
          };

          vIn.passQueued = false;
          vIn.shootReleased = false;
          vIn.tackleQueued = false;
          vIn.diveChoiceQueued = null;

          if (isOnlineMatch && !isOnlineHost) {
            // Guest sends inputs to authoritative Host and smoothly interpolates camera & actors
            const hasEdge = input.passPressed || input.shootReleased || input.tacklePressed;
            if (hasEdge || now - lastGuestInputSentAtRef.current >= 54) {
              lastGuestInputSentAtRef.current = now;
              multiplayerClient.sendAction('futbol_input', {
                moveX: Math.round(input.moveX * 100) / 100,
                moveY: Math.round(input.moveY * 100) / 100,
                sprint: input.sprint,
                passPressed: input.passPressed,
                shootHeld: input.shootHeld,
                shootReleased: input.shootReleased,
                tacklePressed: input.tacklePressed,
              });
            }
            if (state.phase !== 'fulltime') {
              state.ball.x = Math.max(0, Math.min(PITCH_W, state.ball.x + state.ball.vx * rawDt * 0.45));
              state.ball.y = Math.max(0, Math.min(PITCH_H, state.ball.y + state.ball.vy * rawDt * 0.45));
              for (const act of state.actors) {
                if (act.sentOff) continue;
                act.x = Math.max(1, Math.min(PITCH_W - 1, act.x + act.vx * rawDt * 0.45));
                act.y = Math.max(1, Math.min(PITCH_H - 1, act.y + act.vy * rawDt * 0.45));
                const spd = Math.hypot(act.vx, act.vy);
                if (spd > 0.3) act.animPhase += rawDt * spd * 1.4;
              }
            }
            state.cameraX += (state.ball.x - state.cameraX) * Math.min(1, rawDt * 6);
            state.cameraY += (state.ball.y - state.cameraY) * Math.min(1, rawDt * 6);
            if (state.eventCalloutTimer > 0) state.eventCalloutTimer = Math.max(0, state.eventCalloutTimer - rawDt);
          } else {
            if (isOnlineHost) {
              state.isOnlineMatch = true;
              state.remoteAwayInput = remoteAwayInputRef.current;
              if (state.pendingForcedSub) {
                confirmForcedHomeSub(state, state.pendingForcedSub.recommendedBenchIdx);
              }
              if (state.phase === 'halftime') {
                resumeFromHalftime(state, 'control');
              } else if (state.phase === 'extratime_break') {
                startExtraTime(state);
              }
            }
            const steps = !isOnlineMatch && matchSpeed === 2 ? 2 : 1;
            for (let s = 0; s < steps; s++) {
              const stepInput =
                s === 0
                  ? input
                  : {
                      ...input,
                      passPressed: false,
                      shootReleased: false,
                      tacklePressed: false,
                      diveInput: null,
                    };
              if (scene) {
                scene.step(stepInput, rawDt, stepMatchSimulation);
              } else {
                stepMatchSimulation(state, stepInput, rawDt);
              }
            }

            if (isOnlineHost && now - lastFutbolRelayAtRef.current >= 55) {
              lastFutbolRelayAtRef.current = now;
              const actorPackets: (string | number)[][] = [];
              for (let i = 0; i < state.actors.length; i++) {
                const a = state.actors[i];
                if (a.sentOff) continue;
                actorPackets.push([
                  a.id,
                  Math.round(a.x * 20) / 20,
                  Math.round(a.y * 20) / 20,
                  Math.round(a.vx * 10) / 10,
                  Math.round(a.vy * 10) / 10,
                  Math.round(a.facing * 100) / 100,
                  Math.round(a.stamina),
                  a.slideTimer > 0 ? 1 : 0,
                  a.kickTimer > 0 ? 1 : 0,
                ]);
              }
              multiplayerClient.sendAction('futbol_state', {
                elapsedRealSec: Math.round(state.elapsedRealSec * 10) / 10,
                matchMinute: state.matchMinute,
                matchSecond: state.matchSecond,
                period: state.period,
                phase: state.phase,
                homeScore: state.homeScore,
                awayScore: state.awayScore,
                controlledId: state.controlledId,
                awayControlledId: state.awayControlledId,
                shootCharge: Math.round(state.shootCharge * 100) / 100,
                homePossFrames: state.stats.homePossessionFrames,
                awayPossFrames: state.stats.awayPossessionFrames,
                homeShots: state.stats.homeShots,
                awayShots: state.stats.awayShots,
                commentary: state.commentaryLog[0]?.text ?? '',
                eventCallout: state.eventCalloutTimer > 0 ? state.eventCalloutText : '',
                ball: {
                  x: Math.round(state.ball.x * 20) / 20,
                  y: Math.round(state.ball.y * 20) / 20,
                  z: Math.round(state.ball.z * 20) / 20,
                  vx: Math.round(state.ball.vx * 10) / 10,
                  vy: Math.round(state.ball.vy * 10) / 10,
                  ownerId: state.ball.ownerId,
                },
                actors: actorPackets,
                referee: {
                  x: Math.round(state.referee.x * 20) / 20,
                  y: Math.round(state.referee.y * 20) / 20,
                  facing: Math.round(state.referee.facing * 100) / 100,
                  gesture: state.referee.gesture,
                  cardTimer: Math.round(state.referee.cardTimer * 10) / 10,
                  cardColor: state.referee.cardColor,
                },
                cinematic: state.cinematic
                  ? {
                      id: state.cinematic.id,
                      type: state.cinematic.type,
                      elapsed: Math.round(state.cinematic.elapsed * 20) / 20,
                      duration: state.cinematic.duration,
                      focusX: Math.round(state.cameraSpotX * 20) / 20,
                      focusY: Math.round(state.cameraSpotY * 20) / 20,
                      goalX: Math.round(state.cameraGoalX * 20) / 20,
                      lookY: Math.round((state.cameraLookY ?? PITCH_H * 0.5) * 20) / 20,
                      camBack: Math.round((state.cameraCinematicBack ?? 6.2) * 20) / 20,
                      camHeight: Math.round((state.cameraCinematicHeight ?? 2.2) * 20) / 20,
                      letterboxWeight: Math.round(state.cinematic.letterboxWeight * 20) / 20,
                      card: state.cinematic.card,
                      offsideX: state.cinematic.offsideX,
                      offsideSide: state.cinematic.offsideSide,
                    }
                  : null,
              });
            }
          }
        }

        PerformanceMonitor.recordSimTime(performance.now() - simStart);

        const renderStart = performance.now();
        const ctx = cachedCtx;
        if (ctx) {
          const cssW = canvas.width / dpr;
          const cssH = canvas.height / dpr;
          ctx.save();
          ctx.scale(dpr, dpr);
          if (scene) {
            scene.render(ctx, cssW, cssH, now / 1000, renderFootballMatch, useMobilePerf);
          } else {
            renderFootballMatch(ctx, state, cssW, cssH, now / 1000, useMobilePerf);
          }
          ctx.restore();
        }

        minimapFrameCount += 1;
        const mini = minimapCanvasRef.current;
        if (mini && minimapFrameCount % qProfile.minimapEveryNFrames === 0) {
          const mCtx = mini.getContext('2d');
          if (mCtx) {
            if (scene) {
              scene.renderMinimap(mCtx, mini.width, mini.height, renderFootballMinimap);
            } else {
              renderFootballMinimap(mCtx, state, mini.width, mini.height);
            }
          }
        }
        PerformanceMonitor.recordRenderTime(performance.now() - renderStart);
        PerformanceMonitor.endFrame(state.actors.length + state.particles.length + 1);

        hudTick += rawDt;
        const hudInterval = qProfile.hudSyncIntervalSec;
        if (
          hudTick > hudInterval ||
          state.shootCharge > 0.04 ||
          state.pendingForcedSub !== null ||
          state.cinematic !== null ||
          state.phase === 'fulltime' ||
          state.phase === 'halftime' ||
          state.phase === 'extratime_break' ||
          state.phase === 'penalty_shootout'
        ) {
          hudTick = 0;
          const ctrl = state.actors.find((a) => a.id === state.controlledId);
          const totalPossFrames =
            state.stats.homePossessionFrames + state.stats.awayPossessionFrames;
          const homePossPct =
            totalPossFrames > 0
              ? Math.round((state.stats.homePossessionFrames / totalPossFrames) * 100)
              : 50;
          if (state.setPiece && state.setPiece !== lastSetPieceRef.current) {
            setPieceSeqRef.current += 1;
          }
          lastSetPieceRef.current = state.setPiece;

          const sp = state.setPiece;
          const so = state.shootout;
          const activeKickTeam = sp?.team ?? so?.turnTeam ?? 'home';
          const kickingClubShort =
            activeKickTeam === 'home' ? state.homeClub.shortName : state.awayClub.shortName;
          const defendingClubShort =
            activeKickTeam === 'home' ? state.awayClub.shortName : state.homeClub.shortName;
          const spTaker = sp ? state.actors.find((a) => a.id === sp.takerId) : null;
          const defTeam = activeKickTeam === 'home' ? 'away' : 'home';
          const spDefGk = sp
            ? state.actors.find((a) => !a.sentOff && a.team === defTeam && a.isGk)
            : null;
          const spGoalX = activeKickTeam === 'home' ? PITCH_W : 0;
          const spDistM = sp
            ? Math.round(Math.hypot(spGoalX - sp.x, PITCH_H * 0.5 - sp.y))
            : 11;
          const passTargetActor = state.passTargetId
            ? state.actors.find((a) => a.id === state.passTargetId && !a.sentOff) ?? null
            : null;

          setHudSnapshot({
            homeScore: state.homeScore,
            awayScore: state.awayScore,
            minute: state.matchMinute,
            second: state.matchSecond,
            period: state.period,
            inAddedTime: state.inAddedTime,
            addedTimeMin: state.addedTimeMin,
            homeRedCards: state.stats.homeRedCards,
            awayRedCards: state.stats.awayRedCards,
            phase: state.phase,
            hasBall: state.ball.ownerId === state.controlledId,
            stamina: ctrl ? Math.round(ctrl.stamina) : 100,
            controlledName: ctrl?.player.name ?? '',
            controlledNum: ctrl?.player.number ?? 10,
            controlledBooked: Boolean(ctrl && ctrl.yellowCards > 0),
            lastCommentary: state.commentaryLog[0]?.text ?? '',
            lastCommentaryMin: state.commentaryLog[0]?.minute ?? 1,
            setPiecePrompt: sp?.promptText ?? '',
            setPieceKind: sp?.kind ?? null,
            setPieceTeam: sp?.team ?? null,
            setPieceSeq: setPieceSeqRef.current,
            setPieceTakerName: so?.shooterName ?? spTaker?.player.name ?? '',
            setPieceGkName: so?.gkName ?? spDefGk?.player.name ?? '',
            setPieceDistM: spDistM,
            setPieceKickingClub: kickingClubShort,
            setPieceDefendingClub: defendingClubShort,
            passTargetName: passTargetActor?.player.name ?? '',
            passTargetNum: passTargetActor?.player.number ?? null,
            cameraMode: state.cameraMode,
            cameraCurve: state.cameraCurve,
            showTrajectory: state.showTrajectory,
            gkDiveChoice: state.gkDiveChoice,
            shootout: state.shootout
              ? {
                  ...state.shootout,
                  homeKicks: [...state.shootout.homeKicks],
                  awayKicks: [...state.shootout.awayKicks],
                }
              : null,
            shootCharge: state.shootCharge,
            homePossPct,
            homeShots: state.stats.homeShots,
            awayShots: state.stats.awayShots,
            medicalAlert: state.medicalAlert ? { ...state.medicalAlert } : null,
            pendingForcedSub: state.pendingForcedSub ? { ...state.pendingForcedSub } : null,
            cinematicActive: Boolean(state.cinematic),
            cinematicType: state.cinematic?.type ?? null,
            cinematicSkippable: Boolean(
              state.cinematic &&
                (state.cinematic.type === 'fulltime' ||
                  state.cinematic.elapsed >= state.cinematic.skippableAfter)
            ),
            fulltimeCinematicDone: state.fulltimeCinematicDone,
          });

          const myGoals = isOnlineMatch && !isOnlineHost ? state.awayScore : state.homeScore;
          const myShots = isOnlineMatch && !isOnlineHost ? state.stats.awayShots : state.stats.homeShots;
          multiplayerClient.sendTelemetry({
            score: myGoals * 500 + myShots * 25,
            goals: myGoals,
            level: state.period === 'fulltime' ? 2 : 1,
            hpPct: ctrl ? Math.round(ctrl.stamina) : 100,
            statusLabel: `${state.homeClub.shortName} ${state.homeScore}-${state.awayScore} ${state.awayClub.shortName} (${state.matchMinute}')`,
            finished: state.phase === 'fulltime',
          });

          if (isOnlineHost) {
            if (state.homeScore > prevHomeScoreRef.current) {
              prevHomeScoreRef.current = state.homeScore;
              multiplayerClient.sendAction(
                'futbol_score',
                { team: 'home', homeScore: state.homeScore, awayScore: state.awayScore },
                `⚽ ¡Gol de ${state.homeClub.shortName}! (${state.homeScore}-${state.awayScore})`,
                `fg_h_${state.homeScore}`
              );
            }
            if (state.awayScore > prevAwayScoreRef.current) {
              prevAwayScoreRef.current = state.awayScore;
              multiplayerClient.sendAction(
                'futbol_score',
                { team: 'away', homeScore: state.homeScore, awayScore: state.awayScore },
                `⚽ ¡Gol de ${state.awayClub.shortName}! (${state.homeScore}-${state.awayScore})`,
                `fg_a_${state.awayScore}`
              );
            }
          }

          if (isOnlineMatch && state.phase === 'fulltime' && !onlineFinishSentRef.current) {
            onlineFinishSentRef.current = true;
            multiplayerClient.finishRun({
              score: myGoals * 500 + myShots * 25,
              goals: myGoals,
              level: 2,
              hpPct: 100,
              statusLabel: `${state.homeClub.shortName} ${state.homeScore}-${state.awayScore} ${state.awayClub.shortName} • FINAL`,
            });
          }

          // Track live match achievements (Single-player / Host home goals)
          const newlyEarnedThisFrame: PlatformAchievement[] = [];
          if (!isOnlineMatch && state.homeScore > prevHomeScoreRef.current) {
            const goalDelta = state.homeScore - prevHomeScoreRef.current;
            prevHomeScoreRef.current = state.homeScore;
            newlyEarnedThisFrame.push(
              ...AchievementManager.recordStat('futbol_pro', 'fp_goals', goalDelta)
            );
            if (!hatTrickCheckedRef.current) {
              const homeGoalCounts = new Map<string, number>();
              state.goals.forEach((g) => {
                if (g.team !== 'home') return;
                const nextCount = (homeGoalCounts.get(g.scorerId) ?? 0) + 1;
                homeGoalCounts.set(g.scorerId, nextCount);
              });
              if (Array.from(homeGoalCounts.values()).some((c) => c >= 3)) {
                hatTrickCheckedRef.current = true;
                newlyEarnedThisFrame.push(
                  ...AchievementManager.recordStat('futbol_pro', 'fp_hat_tricks', 1)
                );
              }
            }
          }

          if (state.phase === 'fulltime' && !fulltimeAchCheckedRef.current) {
            fulltimeAchCheckedRef.current = true;
            const won =
              state.shootout?.winner === 'home' ||
              (!state.shootout?.winner && state.homeScore > state.awayScore);
            if (won) {
              newlyEarnedThisFrame.push(
                ...AchievementManager.recordStat('futbol_pro', 'fp_wins', 1)
              );
            }
            if (state.awayScore === 0) {
              newlyEarnedThisFrame.push(
                ...AchievementManager.recordStat('futbol_pro', 'fp_clean_sheets', 1)
              );
            }
            if (state.homeScore - state.awayScore >= 3) {
              newlyEarnedThisFrame.push(
                ...AchievementManager.recordStat('futbol_pro', 'fp_big_wins', 1)
              );
            }
            if (won && state.difficulty === 'leyenda') {
              newlyEarnedThisFrame.push(
                ...AchievementManager.recordStat('futbol_pro', 'fp_legend_wins', 1)
              );
            }
            if (state.shootout?.winner === 'home') {
              newlyEarnedThisFrame.push(
                ...AchievementManager.recordStat('futbol_pro', 'fp_shootout_wins', 1)
              );
            }
            if (won && homePossPct >= 55 && state.stats.homeRedCards === 0) {
              newlyEarnedThisFrame.push(
                ...AchievementManager.recordStat('futbol_pro', 'fp_clean_wins', 1)
              );
            }
            if (matchContext === 'career') {
              newlyEarnedThisFrame.push(
                ...AchievementManager.recordStat('futbol_pro', 'fp_career_matches', 1)
              );
            }
          }

          if (newlyEarnedThisFrame.length > 0) {
            setMatchUnlockedAchievements((prev) => {
              const seen = new Set(prev.map((a) => a.id));
              const merged = [...prev];
              for (const item of newlyEarnedThisFrame) {
                if (!seen.has(item.id)) {
                  seen.add(item.id);
                  merged.push(item);
                }
              }
              return merged;
            });
          }
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      unsubQuality();
      ro?.disconnect();
      window.removeEventListener('resize', measureCanvas);
      clearFutbolRenderCache();
    };
  }, [screen, matchPaused, matchSpeed, matchContext]);

  // Helper: update Daily/Weekly Missions & AI Season Ranking after every match
  const applyPostMatchProgression = (
    root: FutbolSaveRoot,
    state: MatchRuntimeState,
    won: boolean,
    drew: boolean,
    extra: {
      bonusCoins?: number;
      bonusRp?: number;
      completedChallengeOrStory?: boolean;
      wonCupTrophy?: boolean;
    } = {}
  ): FutbolSaveRoot => {
    const baseMissions = root.missions ?? createDefaultMissionState();
    const baseRanking = root.seasonRanking ?? createDefaultSeasonRanking();
    const cleanSheet = state.awayScore === 0 ? 1 : 0;
    const delta = {
      goals: Math.max(0, state.homeScore),
      wins: won ? 1 : 0,
      matches: 1,
      passes: state.stats.homePassesCompleted,
      tackles: state.stats.homeTackles,
      cleanSheets: cleanSheet,
      saves: state.stats.homeSaves,
      challengesOrStory: extra.completedChallengeOrStory ? 1 : 0,
    };
    const nextCounters = { ...baseMissions.counters };
    const nextDaily = { ...baseMissions.dailyCounters };
    (Object.keys(delta) as Array<keyof typeof delta>).forEach((k) => {
      nextCounters[k] = (nextCounters[k] ?? 0) + delta[k];
      nextDaily[k] = (nextDaily[k] ?? 0) + delta[k];
    });
    const earnedRp =
      (won ? 30 : drew ? 12 : 4) +
      Math.min(20, state.homeScore * 4) +
      (cleanSheet ? 10 : 0) +
      (extra.bonusRp ?? 0);
    const earnedCoins = (won ? 45 : drew ? 20 : 10) + (extra.bonusCoins ?? 0);
    return {
      ...root,
      missions: {
        ...baseMissions,
        counters: nextCounters,
        dailyCounters: nextDaily,
        coins: baseMissions.coins + earnedCoins,
        xp: baseMissions.xp + earnedRp * 2,
      },
      seasonRanking: {
        ...baseRanking,
        points: baseRanking.points + earnedRp,
        wins: baseRanking.wins + (won ? 1 : 0),
        draws: baseRanking.draws + (drew ? 1 : 0),
        losses: baseRanking.losses + (!won && !drew ? 1 : 0),
        goalsFor: baseRanking.goalsFor + state.homeScore,
        goalsAgainst: baseRanking.goalsAgainst + state.awayScore,
        cupsWon: baseRanking.cupsWon + (extra.wonCupTrophy ? 1 : 0),
      },
    };
  };

  // Complete Fulltime Match & Update Career / Manager / Cup / Story / Challenge State
  const handleFinishMatchAndContinue = () => {
    const state = matchStateRef.current;
    if (!state) {
      setScreen('HUB');
      return;
    }

    const won =
      state.shootout?.winner === 'home' ||
      (!state.shootout?.winner && state.homeScore > state.awayScore);
    const drew = !state.shootout?.winner && state.homeScore === state.awayScore;

    TelemetryService.getInstance().logEvent(
      won ? 'OBJECTIVE_COMPLETED' : 'TRIAL_COMPLETED',
      {
        scene: 'FutbolProScene',
        detail: `Final: ${state.homeClub.shortName} ${state.homeScore}-${state.awayScore} ${state.awayClub.shortName}`,
      }
    );

    if (matchContext === 'cup' && saveRoot.cup && activeCupMatchId) {
      const userWonShootout = state.shootout?.winner
        ? state.shootout.winner === 'home'
        : null;
      const updatedCup = resolveCupUserMatchAndAdvance(
        saveRoot.cup,
        activeCupMatchId,
        state.homeScore,
        state.awayScore,
        userWonShootout,
        getAllTeamsMap(saveRoot.customTeams)
      );
      const isChampion = updatedCup.championId === updatedCup.userTeamId;
      const next = applyPostMatchProgression(
        { ...saveRoot, cup: updatedCup },
        state,
        won,
        drew,
        {
          bonusCoins: isChampion ? 350 : won ? 80 : 15,
          bonusRp: isChampion ? 90 : won ? 25 : 0,
          wonCupTrophy: isChampion,
        }
      );
      persistRoot(next);
      setActiveCupMatchId(null);
      showToast(
        isChampion
          ? `🏆 ¡CAMPEÓN DE ${updatedCup.name.toUpperCase()}! (+350 Monedas)`
          : updatedCup.userEliminated
          ? 'Has quedado eliminado de la Copa.'
          : '¡Clasificado a la siguiente ronda!'
      );
      setScreen('CUP');
      return;
    }

    if (matchContext === 'challenge' && activeChallenge) {
      const ch = activeChallenge;
      const passed =
        ch.mode === 'free_kick'
          ? state.homeScore >= (ch.targetGoals ?? 2)
          : ch.mode === 'clean_sheet'
          ? won && state.awayScore === 0
          : won;
      const stars = !passed
        ? 0
        : ch.mode === 'free_kick'
        ? state.homeScore >= 4
          ? 3
          : state.homeScore >= 3
          ? 2
          : 1
        : state.homeScore - state.awayScore >= 2
        ? 3
        : 2;
      const prevStory = saveRoot.story ?? { completedChapters: {}, completedChallenges: {} };
      const nextStory = passed
        ? {
            ...prevStory,
            completedChallenges: {
              ...prevStory.completedChallenges,
              [ch.id]: {
                stars: Math.max(stars, prevStory.completedChallenges[ch.id]?.stars ?? 0),
                completedAt: Date.now(),
              },
            },
          }
        : prevStory;
      const next = applyPostMatchProgression(
        { ...saveRoot, story: nextStory },
        state,
        passed,
        false,
        {
          bonusCoins: passed ? ch.rewardCoins : 15,
          bonusRp: passed ? ch.rewardRp : 5,
          completedChallengeOrStory: passed,
        }
      );
      persistRoot(next);
      setActiveChallenge(null);
      showToast(
        passed
          ? `🎯 ¡Desafío superado! +${ch.rewardCoins} Monedas y +${ch.rewardRp} RP`
          : 'Desafío no superado. ¡Vuelve a intentarlo!'
      );
      setScreen('CHALLENGES');
      return;
    }

    if (matchContext === 'story' && activeStoryChapter) {
      const chap = activeStoryChapter;
      const passed = won;
      const stars = !passed ? 0 : state.awayScore === 0 ? 3 : state.homeScore - state.awayScore >= 2 ? 3 : 2;
      const prevStory = saveRoot.story ?? { completedChapters: {}, completedChallenges: {} };
      const nextStory = passed
        ? {
            ...prevStory,
            completedChapters: {
              ...prevStory.completedChapters,
              [chap.id]: {
                stars: Math.max(stars, prevStory.completedChapters[chap.id]?.stars ?? 0),
                bestScore: `${state.homeScore}-${state.awayScore}`,
              },
            },
          }
        : prevStory;
      const next = applyPostMatchProgression(
        { ...saveRoot, story: nextStory },
        state,
        passed,
        drew,
        {
          bonusCoins: passed ? chap.rewardCoins : 20,
          bonusRp: passed ? chap.rewardRp : 5,
          completedChallengeOrStory: passed,
        }
      );
      persistRoot(next);
      setActiveStoryChapter(null);
      showToast(
        passed
          ? `⭐ Capítulo ${chap.chapterNumber} completado (+${chap.rewardCoins} Monedas)`
          : `Capítulo ${chap.chapterNumber}: necesitas ganar para avanzar.`
      );
      setScreen('STORY');
      return;
    }

    if (matchContext === 'quick') {
      const next = applyPostMatchProgression(
        {
          ...saveRoot,
          quickMatchStats: {
            played: saveRoot.quickMatchStats.played + 1,
            wins: saveRoot.quickMatchStats.wins + (won ? 1 : 0),
            goalsScored: saveRoot.quickMatchStats.goalsScored + state.homeScore,
          },
        },
        state,
        won,
        drew
      );
      persistRoot(next);
      setScreen('QUICK_SETUP');
      return;
    }

    if (matchContext === 'manager' && saveRoot.manager) {
      const mgr = { ...saveRoot.manager };
      let clubs = commitLivePlayerStatsToClubs({ ...mgr.clubs }, state);
      const round = mgr.currentRound;
      let nextStandings = applyMatchToStandings(
        mgr.standings,
        state.homeClub.id,
        state.awayClub.id,
        state.homeScore,
        state.awayScore
      );

      // Update fixture & simulate other round matches
      const nextFixtures = mgr.fixtures.map((f) => {
        if (f.round !== round || f.played) return f;
        if (
          (f.homeClubId === state.homeClub.id && f.awayClubId === state.awayClub.id) ||
          (f.homeClubId === state.awayClub.id && f.awayClubId === state.homeClub.id)
        ) {
          const userWasHome = f.homeClubId === state.homeClub.id;
          return {
            ...f,
            played: true,
            homeGoals: userWasHome ? state.homeScore : state.awayScore,
            awayGoals: userWasHome ? state.awayScore : state.homeScore,
            scorers: state.goals.map((g) => ({
              clubId: g.team === 'home' ? state.homeClub.id : state.awayClub.id,
              playerName: g.scorerName,
              minute: g.minute,
            })),
          };
        }
        const hClub = clubs[f.homeClubId];
        const aClub = clubs[f.awayClubId];
        const sim = simulateAiMatchResult(hClub, aClub);
        nextStandings = applyMatchToStandings(
          nextStandings,
          f.homeClubId,
          f.awayClubId,
          sim.homeGoals,
          sim.awayGoals
        );
        return {
          ...f,
          played: true,
          homeGoals: sim.homeGoals,
          awayGoals: sim.awayGoals,
          scorers: sim.scorers,
        };
      });

      // Reward budget & morale
      const rewardM = won ? 8 : drew ? 4 : 2;
      const myClub = { ...clubs[mgr.clubId] };
      myClub.budgetM += rewardM;
      clubs = { ...clubs, [mgr.clubId]: myClub };

      const maxRound = Math.max(...nextFixtures.map((f) => f.round));
      const seasonComplete = round >= maxRound;
      const sorted = sortStandings(nextStandings);
      const finishedFirst = seasonComplete && sorted[0]?.clubId === mgr.clubId;

      const updatedManager: ManagerSaveState = {
        ...mgr,
        clubs,
        standings: nextStandings,
        fixtures: nextFixtures,
        currentRound: seasonComplete ? round : round + 1,
        trainingUsedThisRound: false,
        morale: Math.max(30, Math.min(100, mgr.morale + (won ? 8 : drew ? 1 : -6))),
        boardConfidence: Math.max(
          25,
          Math.min(100, mgr.boardConfidence + (won ? 5 : drew ? 0 : -5))
        ),
        trophies: mgr.trophies + (finishedFirst ? 1 : 0),
      };

      persistRoot(
        applyPostMatchProgression({ ...saveRoot, manager: updatedManager }, state, won, drew)
      );
      if (finishedFirst) {
        AchievementManager.recordStat('futbol_pro', 'fp_league_titles', 1);
      }
      showToast(
        seasonComplete
          ? finishedFirst
            ? '🏆 ¡Campeón de la Liga Mundial!'
            : `Temporada finalizada en puesto #${sorted.findIndex((s) => s.clubId === mgr.clubId) + 1}`
          : `Jornada ${round} completada (+€${rewardM}M presupuesto)`
      );
      setScreen('MANAGER_HUB');
      return;
    }

    if (matchContext === 'career' && saveRoot.career) {
      const car = { ...saveRoot.career };
      const clubs = commitLivePlayerStatsToClubs({ ...car.clubs }, state);
      const round = car.currentRound;
      let nextStandings = applyMatchToStandings(
        car.standings,
        state.homeClub.id,
        state.awayClub.id,
        state.homeScore,
        state.awayScore
      );

      const nextFixtures = car.fixtures.map((f) => {
        if (f.round !== round || f.played) return f;
        if (
          (f.homeClubId === state.homeClub.id && f.awayClubId === state.awayClub.id) ||
          (f.homeClubId === state.awayClub.id && f.awayClubId === state.homeClub.id)
        ) {
          const userWasHome = f.homeClubId === state.homeClub.id;
          return {
            ...f,
            played: true,
            homeGoals: userWasHome ? state.homeScore : state.awayScore,
            awayGoals: userWasHome ? state.awayScore : state.homeScore,
            scorers: state.goals.map((g) => ({
              clubId: g.team === 'home' ? state.homeClub.id : state.awayClub.id,
              playerName: g.scorerName,
              minute: g.minute,
            })),
          };
        }
        const sim = simulateAiMatchResult(clubs[f.homeClubId], clubs[f.awayClubId]);
        nextStandings = applyMatchToStandings(
          nextStandings,
          f.homeClubId,
          f.awayClubId,
          sim.homeGoals,
          sim.awayGoals
        );
        return {
          ...f,
          played: true,
          homeGoals: sim.homeGoals,
          awayGoals: sim.awayGoals,
          scorers: sim.scorers,
        };
      });

      const liveCarStat = state.playerStats[car.player.id];
      const liveGoals = liveCarStat?.goals ?? state.careerPlayerGoals;
      const liveAssists = liveCarStat?.assists ?? state.careerPlayerAssists;
      const livePasses = liveCarStat?.passesCompleted ?? state.careerPlayerPasses;

      // Compute Career XP & Objectives
      const xpEarned =
        45 +
        (won ? 40 : drew ? 20 : 10) +
        liveGoals * 45 +
        liveAssists * 25 +
        Math.min(30, livePasses * 4);

      let xp = car.xp + xpEarned;
      let level = car.level;
      let xpNext = car.xpNext;
      let skillPoints = car.skillPoints;
      while (xp >= xpNext) {
        xp -= xpNext;
        level += 1;
        skillPoints += 2;
        xpNext = Math.round(xpNext * 1.25);
      }

      const matchRating =
        liveCarStat?.rating ??
        Math.min(
          10,
          Number(
            (
              6.3 +
              (won ? 0.8 : 0.2) +
              liveGoals * 1.1 +
              liveAssists * 0.6 +
              Math.min(0.6, livePasses * 0.1)
            ).toFixed(1)
          )
        );

      const syncedRosterPlayer = clubs[car.clubId]?.roster.find((p) => p.id === car.player.id);
      const updatedPlayer: FootballPlayer = syncedRosterPlayer
        ? {
            ...syncedRosterPlayer,
            valueM: Math.round(car.player.valueM + liveGoals * 2 + (won ? 1 : 0)),
          }
        : {
            ...car.player,
            goals: car.player.goals + liveGoals,
            assists: car.player.assists + liveAssists,
            valueM: Math.round(car.player.valueM + liveGoals * 2 + (won ? 1 : 0)),
          };

      const clubCopy = { ...clubs[car.clubId] };
      clubCopy.roster = clubCopy.roster.map((p) =>
        p.id === updatedPlayer.id ? updatedPlayer : p
      );
      clubs[car.clubId] = clubCopy;

      const nextRep = Math.min(
        100,
        car.reputation + (won ? 4 : 1) + liveGoals * 3
      );

      // Generate transfer offer if high reputation or every few rounds
      let offers = car.offers.filter((o) => o.expiresRound > round);
      if (nextRep >= 35 && Math.random() < 0.55 && offers.length < 3) {
        const candidates = BASE_CLUBS_LIST.filter((c) => c.id !== car.clubId);
        const targetClub = candidates[Math.floor(Math.random() * candidates.length)];
        if (targetClub && !offers.some((o) => o.clubId === targetClub.id)) {
          offers = [
            ...offers,
            {
              id: `offer-${round}-${targetClub.id}`,
              clubId: targetClub.id,
              wageK: 45 + updatedPlayer.ovr * 2,
              role: updatedPlayer.ovr >= 83 ? 'Estrella Titular' : 'Jugador de Rotación',
              expiresRound: round + 3,
            },
          ];
        }
      }

      const maxRound = Math.max(...nextFixtures.map((f) => f.round));
      const seasonComplete = round >= maxRound;
      const sorted = sortStandings(nextStandings);
      const finishedFirst = seasonComplete && sorted[0]?.clubId === car.clubId;

      const updatedCareer: CareerSaveState = {
        ...car,
        player: updatedPlayer,
        clubs,
        standings: nextStandings,
        fixtures: nextFixtures,
        currentRound: seasonComplete ? round : round + 1,
        level,
        xp,
        xpNext,
        skillPoints,
        reputation: nextRep,
        matchesPlayed: car.matchesPlayed + 1,
        matchRatingAvg: Number(
          (
            (car.matchRatingAvg * car.matchesPlayed + matchRating) /
            (car.matchesPlayed + 1)
          ).toFixed(1)
        ),
        trainingUsedThisRound: false,
        offers,
        trophies: car.trophies + (finishedFirst ? 1 : 0),
      };

      persistRoot(
        applyPostMatchProgression({ ...saveRoot, career: updatedCareer }, state, won, drew)
      );
      if (finishedFirst) {
        AchievementManager.recordStat('futbol_pro', 'fp_league_titles', 1);
      }
      showToast(`+${xpEarned} XP ganados • Nota del partido: ${matchRating.toFixed(1)}`);
      setScreen('CAREER_HUB');
    }
  };

  // Manager: Simulate entire current round quickly
  const handleManagerSimulateRound = () => {
    const mgr = saveRoot.manager;
    if (!mgr) return;
    const round = mgr.currentRound;
    const clubs = { ...mgr.clubs };
    let nextStandings = [...mgr.standings];
    let myResultMsg = '';

    const nextFixtures = mgr.fixtures.map((f) => {
      if (f.round !== round || f.played) return f;
      const sim = simulateAiMatchResult(clubs[f.homeClubId], clubs[f.awayClubId]);
      nextStandings = applyMatchToStandings(
        nextStandings,
        f.homeClubId,
        f.awayClubId,
        sim.homeGoals,
        sim.awayGoals
      );
      if (f.homeClubId === mgr.clubId || f.awayClubId === mgr.clubId) {
        myResultMsg = `${clubs[f.homeClubId].shortName} ${sim.homeGoals} - ${sim.awayGoals} ${clubs[f.awayClubId].shortName}`;
      }
      return {
        ...f,
        played: true,
        homeGoals: sim.homeGoals,
        awayGoals: sim.awayGoals,
        scorers: sim.scorers,
      };
    });

    const maxRound = Math.max(...nextFixtures.map((f) => f.round));
    const seasonDone = round >= maxRound;
    const sorted = sortStandings(nextStandings);
    const champ = seasonDone && sorted[0]?.clubId === mgr.clubId;

    const myClub = { ...clubs[mgr.clubId] };
    myClub.budgetM += 4;
    clubs[mgr.clubId] = myClub;

    persistRoot({
      ...saveRoot,
      manager: {
        ...mgr,
        clubs,
        standings: nextStandings,
        fixtures: nextFixtures,
        currentRound: seasonDone ? round : round + 1,
        trainingUsedThisRound: false,
        trophies: mgr.trophies + (champ ? 1 : 0),
      },
    });
    if (champ) {
      AchievementManager.recordStat('futbol_pro', 'fp_league_titles', 1);
    }
    futbolAudio.playWhistle('kickoff');
    showToast(`Jornada ${round} simulada: ${myResultMsg}`);
  };

  // Manager: Start New Season after round 14
  const handleManagerNewSeason = () => {
    const mgr = saveRoot.manager;
    if (!mgr) return;
    const fresh = createNewManagerSave(mgr.clubId);
    fresh.season = mgr.season + 1;
    fresh.trophies = mgr.trophies;
    fresh.clubs[mgr.clubId] = {
      ...mgr.clubs[mgr.clubId],
      budgetM: mgr.clubs[mgr.clubId].budgetM + 25,
    };
    const ownedIds = new Set<string>();
    Object.values(fresh.clubs).forEach((club) => {
      club.roster.forEach((p) => ownedIds.add(p.id));
    });
    fresh.transferMarket = fresh.transferMarket.filter((p) => !ownedIds.has(p.id));
    persistRoot({ ...saveRoot, manager: fresh });
    showToast(`¡Temporada ${fresh.season} iniciada (+€25M de derechos TV)!`);
  };

  // Career: Upgrade attribute
  const handleCareerUpgradeAttr = (attr: keyof PlayerAttributes) => {
    const car = saveRoot.career;
    if (!car || car.skillPoints <= 0) return;
    if (car.player.stats[attr] >= 99) return;
    const nextStats = { ...car.player.stats, [attr]: car.player.stats[attr] + 1 };
    const nextPlayer: FootballPlayer = {
      ...car.player,
      stats: nextStats,
      ovr: computeOvr(car.player.pos, nextStats),
    };
    const nextClubs = { ...car.clubs };
    nextClubs[car.clubId] = {
      ...nextClubs[car.clubId],
      roster: nextClubs[car.clubId].roster.map((p) =>
        p.id === nextPlayer.id ? nextPlayer : p
      ),
    };
    persistRoot({
      ...saveRoot,
      career: {
        ...car,
        player: nextPlayer,
        clubs: nextClubs,
        skillPoints: car.skillPoints - 1,
      },
    });
    futbolAudio.playUiClick();
  };

  // Career: Weekly training drill
  const handleCareerTrainDrill = (attr: keyof PlayerAttributes, label: string) => {
    const car = saveRoot.career;
    if (!car || car.trainingUsedThisRound) return;
    const nextStats = {
      ...car.player.stats,
      [attr]: Math.min(99, car.player.stats[attr] + 1),
    };
    let xp = car.xp + 55;
    let level = car.level;
    let xpNext = car.xpNext;
    let skillPoints = car.skillPoints;
    while (xp >= xpNext) {
      xp -= xpNext;
      level += 1;
      skillPoints += 2;
      xpNext = Math.round(xpNext * 1.25);
    }
    const nextPlayer: FootballPlayer = {
      ...car.player,
      stats: nextStats,
      ovr: computeOvr(car.player.pos, nextStats),
    };
    const nextClubs = { ...car.clubs };
    nextClubs[car.clubId] = {
      ...nextClubs[car.clubId],
      roster: nextClubs[car.clubId].roster.map((p) =>
        p.id === nextPlayer.id ? nextPlayer : p
      ),
    };
    persistRoot({
      ...saveRoot,
      career: {
        ...car,
        player: nextPlayer,
        clubs: nextClubs,
        xp,
        level,
        xpNext,
        skillPoints,
        trainingUsedThisRound: true,
      },
    });
    futbolAudio.playUiClick();
    showToast(`Entrenamiento "${label}" completado (+1 atributo, +55 XP)`);
  };

  // Career: Accept Transfer Offer
  const handleAcceptCareerOffer = (clubId: string) => {
    const car = saveRoot.career;
    if (!car) return;
    const nextClubs = { ...car.clubs };
    // Remove from old club
    const oldClub = { ...nextClubs[car.clubId] };
    oldClub.roster = oldClub.roster.filter((p) => p.id !== car.player.id);
    if (oldClub.roster.length < 11) {
      oldClub.roster.push({
        ...car.player,
        id: `regen-${Date.now()}`,
        name: 'Canterano Juvenil',
        ovr: 74,
        isCustomCareer: false,
      });
    }
    nextClubs[car.clubId] = oldClub;

    // Add to new club as starter
    const newClub = { ...nextClubs[clubId] };
    const idx = newClub.roster.findIndex(
      (p, i) => i > 0 && i < 11 && p.pos === car.player.pos
    );
    const nextRoster = [...newClub.roster];
    if (idx >= 0) nextRoster.splice(idx, 1, car.player);
    else nextRoster.splice(10, 1, car.player);
    newClub.roster = nextRoster;
    nextClubs[clubId] = newClub;

    persistRoot({
      ...saveRoot,
      career: {
        ...car,
        clubId,
        clubs: nextClubs,
        offers: [],
      },
    });
    futbolAudio.playGoalCheer();
    showToast(`¡Fichaje cerrado por ${newClub.name}!`);
    setCareerTab('perfil');
  };

  // Virtual Joystick Touch/Mouse Handlers
  const updateJoystickFromPointer = (clientX: number, clientY: number) => {
    const d = joyDragRef.current;
    if (!d.active) return;
    const maxR = isShortLandscape ? 32 : isPhone ? 44 : 36;
    const dx = clientX - d.centerX;
    const dy = clientY - d.centerY;
    const distVal = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, distVal);
    const ang = Math.atan2(dy, dx);
    const normMag = distVal > 3 ? clamped / maxR : 0;
    const kx = normMag > 0 ? Math.cos(ang) * normMag : 0;
    const ky = normMag > 0 ? Math.sin(ang) * normMag : 0;
    virtualInputRef.current.joyX = kx;
    virtualInputRef.current.joyY = ky;
    setJoyKnob({ x: kx * maxR, y: ky * maxR });
  };

  // Helper: Next fixture for a club
  const getNextFixtureForClub = (fixtures: ManagerSaveState['fixtures'], round: number, clubId: string) =>
    fixtures.find(
      (f) => f.round === round && (f.homeClubId === clubId || f.awayClubId === clubId)
    );

  // Derived manager/career helpers
  const managerClub = saveRoot.manager
    ? saveRoot.manager.clubs[saveRoot.manager.clubId]
    : null;
  const careerClub = saveRoot.career
    ? saveRoot.career.clubs[saveRoot.career.clubId]
    : null;

  const previewClubs = useMemo(
    () => getAllTeamsMap(saveRoot.customTeams),
    [saveRoot.customTeams]
  );
  const missionState = saveRoot.missions ?? createDefaultMissionState();
  const rankingState = saveRoot.seasonRanking ?? createDefaultSeasonRanking();
  const currentDivision = getSeasonDivision(rankingState.points);
  const storyProgressState = saveRoot.story ?? {
    completedChapters: {},
    completedChallenges: {},
  };

  const handleClaimMissionReward = (missionId: string) => {
    const def = MISSIONS_CATALOG.find((m) => m.id === missionId);
    if (!def || missionState.claimedIds.includes(missionId)) return;
    const next: FutbolSaveRoot = {
      ...saveRoot,
      missions: {
        ...missionState,
        claimedIds: [...missionState.claimedIds, missionId],
        coins: missionState.coins + def.rewardCoins,
        xp: missionState.xp + def.rewardRp * 2,
      },
      seasonRanking: {
        ...rankingState,
        points: rankingState.points + def.rewardRp,
      },
    };
    persistRoot(next);
    showToast(`🎁 +${def.rewardCoins} Monedas y +${def.rewardRp} RP reclamados`);
  };

  const handleSaveCustomTeam = (team: Club) => {
    persistRoot({
      ...saveRoot,
      customTeams: { ...(saveRoot.customTeams ?? {}), [team.id]: team },
    });
  };

  const handleResetCustomTeam = (teamId: string) => {
    const nextCustom = { ...(saveRoot.customTeams ?? {}) };
    delete nextCustom[teamId];
    persistRoot({ ...saveRoot, customTeams: nextCustom });
  };

  const handleChangeStadiumAndWeather = (stadiumId: StadiumId, weather: MatchWeather) => {
    setSelectedStadiumId(stadiumId);
    setSelectedWeather(weather);
    persistRoot({ ...saveRoot, selectedStadiumId: stadiumId, preferredWeather: weather });
  };

  const handleStartCupMatch = (match: CupBracketMatch) => {
    if (!saveRoot.cup) return;
    const teams = previewClubs;
    const userIsHome = match.homeTeamId === saveRoot.cup.userTeamId;
    const homeTeam = userIsHome ? teams[match.homeTeamId] : teams[match.awayTeamId];
    const awayTeam = userIsHome ? teams[match.awayTeamId] : teams[match.homeTeamId];
    if (!homeTeam || !awayTeam) return;
    setActiveCupMatchId(match.id);
    launchLiveMatch({
      context: 'cup',
      homeClub: homeTeam,
      awayClub: awayTeam,
      difficulty: match.round === 'FINAL' ? 'leyenda' : 'profesional',
      durationSec: 120,
      weather: match.round === 'FINAL' ? 'noche' : selectedWeather,
      stadiumId: saveRoot.cup.stadiumId,
      knockoutTiebreaker: true,
    });
  };

  const handleStartChallenge = (ch: ChallengeDefinition) => {
    const home = previewClubs[ch.homeTeamId] ?? previewClubs.bar;
    const away = previewClubs[ch.awayTeamId] ?? previewClubs.rma;
    setActiveChallenge(ch);
    launchLiveMatch({
      context: 'challenge',
      homeClub: home,
      awayClub: away,
      difficulty: ch.difficulty,
      durationSec: ch.durationRealSec,
      weather: ch.weather,
      stadiumId: ch.stadiumId,
      initialHomeScore: ch.initialHomeScore,
      initialAwayScore: ch.initialAwayScore,
      startMinute: ch.startMinute,
      challengeMode: ch.mode,
      challengeTargetGoals: ch.targetGoals,
    });
  };

  const handleStartStoryChapter = (chap: StoryChapter) => {
    const home = previewClubs[chap.homeTeamId] ?? previewClubs.bar;
    const away = previewClubs[chap.awayTeamId] ?? previewClubs.rma;
    setActiveStoryChapter(chap);
    launchLiveMatch({
      context: 'story',
      homeClub: home,
      awayClub: away,
      difficulty: chap.difficulty,
      durationSec: chap.durationRealSec,
      weather: chap.weather,
      stadiumId: chap.stadiumId,
      initialHomeScore: chap.initialHomeScore,
      initialAwayScore: chap.initialAwayScore,
      startMinute: chap.startMinute,
      knockoutTiebreaker: Boolean(chap.knockoutTiebreaker),
    });
  };

  return (
    <div
      className={`w-full h-full bg-slate-950 text-slate-100 rounded-xl overflow-hidden flex flex-col select-none relative ${
        isShortLandscape
          ? 'min-h-[290px]'
          : isPhone
          ? 'min-h-[380px]'
          : isTablet
          ? 'min-h-[500px]'
          : 'min-h-[640px]'
      }`}
    >
      {/* Toast Notification */}
      {statusNotice && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-xl bg-emerald-950/95 border border-emerald-500/60 text-emerald-100 text-xs font-bold shadow-2xl flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <span>{statusNotice}</span>
        </div>
      )}

      {/* ==================== SCREEN: MAIN HUB ==================== */}
      {screen === 'HUB' && (
        <div
          className={`flex-1 flex flex-col justify-between bg-[radial-gradient(ellipse_at_top,#155e28_0%,#082214_48%,#050b14_100%)] overflow-y-auto ${
            isPhone ? 'p-3' : isTablet ? 'p-4 sm:p-6' : 'p-5 sm:p-8'
          }`}
        >
          {/* Top Bar */}
          {isPhone ? (
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/50 flex items-center justify-center shadow-lg shrink-0">
                    <Trophy className="w-5 h-5 text-amber-400" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base font-black tracking-tight text-white uppercase truncate leading-tight">
                      Fútbol Pro <span className="text-amber-400">2026</span>
                    </h2>
                    <p className="text-[11px] text-emerald-200/80 truncate">
                      Clubes · Selecciones · Copa · Desafíos
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={handleToggleMute}
                    className="touch-btn w-10 h-10 rounded-xl bg-slate-900/85 border border-slate-700 hover:bg-slate-800 text-slate-200 flex items-center justify-center"
                    title={muted ? 'Activar sonido' : 'Silenciar'}
                  >
                    {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
                  </button>
                  <button
                    onClick={onExitToCatalog}
                    className="touch-btn min-h-[40px] px-2.5 py-2 rounded-xl bg-slate-900/85 border border-slate-700 hover:bg-slate-800 text-xs font-bold text-slate-200 flex items-center gap-1"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Catálogo</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => setScreen('PROGRESSION')}
                  className="touch-btn min-h-[42px] px-2 py-2 rounded-xl bg-amber-500/15 border border-amber-400/50 hover:bg-amber-500/25 text-[11px] font-black text-amber-300 flex items-center justify-center gap-1 cursor-pointer tabular-nums truncate"
                  title="Monedas y Ranking de Temporada"
                >
                  <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="truncate">{missionState.coins}</span>
                </button>
                <button
                  onClick={() => setShowAchievementsModal(true)}
                  className="touch-btn min-h-[42px] px-2 py-2 rounded-xl bg-amber-500/15 border border-amber-400/50 hover:bg-amber-500/25 text-[11px] font-bold text-amber-300 flex items-center justify-center gap-1 cursor-pointer tabular-nums truncate"
                  title="Logros de Fútbol Pro"
                >
                  <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="truncate">
                    {futbolAchUnlockedCount}/{futbolAchievements.length}
                  </span>
                </button>
                <button
                  onClick={() => setShowRulesModal(true)}
                  className="touch-btn min-h-[42px] px-2 py-2 rounded-xl bg-slate-900/85 border border-amber-500/45 hover:bg-slate-800 text-[11px] font-bold text-amber-300 flex items-center justify-center gap-1 cursor-pointer truncate"
                  title="Reglamento Oficial FIFA (17 Reglas)"
                >
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Reglas</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-amber-400/20 border border-amber-400/50 flex items-center justify-center shadow-lg">
                  <Trophy className="w-6 h-6 text-amber-400" />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white uppercase">
                    Fútbol Pro <span className="text-amber-400">2026</span>
                  </h2>
                  <p className="text-xs text-emerald-200/85">
                    Fútbol Real, Diversión Total • Clubes, Selecciones, Copa, Historia y Desafíos
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setScreen('PROGRESSION')}
                  className="px-2.5 py-2 rounded-lg bg-amber-500/15 border border-amber-400/50 hover:bg-amber-500/25 text-xs font-black text-amber-300 flex items-center gap-1.5 cursor-pointer tabular-nums"
                  title="Monedas y Ranking de Temporada"
                >
                  <Coins className="w-3.5 h-3.5 text-amber-400" />
                  <span>{missionState.coins}</span>
                  <span className="text-sky-300">• {currentDivision.badge} {rankingState.points} RP</span>
                </button>
                <button
                  onClick={() => setShowAchievementsModal(true)}
                  className="px-3 py-2 rounded-lg bg-amber-500/15 border border-amber-400/50 hover:bg-amber-500/25 text-xs font-bold text-amber-300 flex items-center gap-1.5 cursor-pointer tabular-nums"
                  title="Logros de Fútbol Pro"
                >
                  <Trophy className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    Logros ({futbolAchUnlockedCount}/{futbolAchievements.length})
                  </span>
                </button>
                <button
                  onClick={() => setShowRulesModal(true)}
                  className="px-3 py-2 rounded-lg bg-slate-900/80 border border-amber-500/45 hover:bg-slate-800 text-xs font-bold text-amber-300 flex items-center gap-1.5 cursor-pointer"
                  title="Reglamento Oficial FIFA (17 Reglas)"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Reglamento</span>
                </button>
                <button
                  onClick={handleToggleMute}
                  className="p-2 rounded-lg bg-slate-900/80 border border-slate-700 hover:bg-slate-800 text-slate-200"
                  title={muted ? 'Activar sonido' : 'Silenciar'}
                >
                  {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
                </button>
                {onToggleFullscreen && (
                  <button
                    onClick={onToggleFullscreen}
                    className="p-2 rounded-lg bg-slate-900/80 border border-slate-700 hover:bg-slate-800 text-slate-200"
                    title="Pantalla completa"
                  >
                    {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                  </button>
                )}
                <button
                  onClick={onExitToCatalog}
                  className="px-3 py-2 rounded-lg bg-slate-900/80 border border-slate-700 hover:bg-slate-800 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Catálogo</span>
                </button>
              </div>
            </div>
          )}

          {/* Broadcast Matchday Featured Hero Strip + Instant Skill Shortcuts */}
          <div className="relative my-3 sm:my-4 rounded-2xl border border-emerald-400/35 bg-slate-950 overflow-hidden p-3.5 sm:p-6 flex flex-col lg:flex-row items-center justify-between gap-4 sm:gap-5 shadow-2xl">
            <img
              src="/assets/aistudio/image_c5385bc4.png"
              alt="Estadio Fútbol Pro"
              className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/82 to-emerald-950/70 pointer-events-none" />

            <div className="relative z-10 space-y-2.5 max-w-xl w-full">
              <div className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
                Clásico de Exhibición • {getStadiumById(selectedStadiumId).name}
              </div>
              <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                <div className="flex items-center gap-2 sm:gap-2.5">
                  <JerseyPreviewSvg club={previewClubs.bar} number={10} size={isPhone ? 40 : 48} />
                  <ClubCrestSvg club={previewClubs.bar} size={isPhone ? 30 : 36} />
                  <div>
                    <div className="font-black text-white text-sm sm:text-base">{previewClubs.bar.shortName}</div>
                    <div className="text-[11px] text-slate-300">{previewClubs.bar.name}</div>
                  </div>
                </div>
                <div className="text-lg sm:text-xl font-black text-amber-400 px-1">VS</div>
                <div className="flex items-center gap-2 sm:gap-2.5">
                  <ClubCrestSvg club={previewClubs.rma} size={isPhone ? 30 : 36} />
                  <JerseyPreviewSvg club={previewClubs.rma} number={9} size={isPhone ? 40 : 48} />
                  <div>
                    <div className="font-black text-white text-sm sm:text-base">{previewClubs.rma.shortName}</div>
                    <div className="text-[11px] text-slate-300">{previewClubs.rma.name}</div>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  onClick={() => handleStartChallenge(CHALLENGES_CATALOG[0])}
                  className="touch-btn min-h-[38px] sm:min-h-0 px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-[11px] font-black text-sky-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <Target className="w-3.5 h-3.5 text-sky-400" /> Tiro Libre Directo
                </button>
                <button
                  onClick={() => handleStartChallenge(CHALLENGES_CATALOG[1])}
                  className="touch-btn min-h-[38px] sm:min-h-0 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-[11px] font-black text-amber-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <Crosshair className="w-3.5 h-3.5 text-amber-400" /> Tanda de Penaltis
                </button>
                <button
                  onClick={() => setScreen('CUSTOMIZE')}
                  className="touch-btn min-h-[38px] sm:min-h-0 px-3 py-1.5 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/50 text-[11px] font-black text-purple-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <Palette className="w-3.5 h-3.5 text-purple-300" /> Personalizar Kits y Jugadores
                </button>
              </div>
            </div>

            <div className="relative z-10 flex flex-wrap items-center gap-3 shrink-0">
              <button
                onClick={() =>
                  launchLiveMatch({
                    context: 'quick',
                    homeClub: previewClubs.bar,
                    awayClub: previewClubs.rma,
                    difficulty: 'profesional',
                    durationSec: 120,
                    weather: selectedWeather,
                    stadiumId: selectedStadiumId,
                  })
                }
                className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-400 hover:to-green-400 text-slate-950 font-black text-sm shadow-lg shadow-emerald-950/70 flex items-center gap-2 whitespace-nowrap cursor-pointer transition"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Jugar Clásico Ahora</span>
              </button>
              <button
                onClick={() => setScreen('QUICK_SETUP')}
                className="px-4 py-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-600 text-slate-100 font-bold text-xs flex items-center gap-2 whitespace-nowrap cursor-pointer transition"
              >
                <Settings className="w-4 h-4 text-sky-400" />
                <span>Clubes y Selecciones</span>
              </button>
            </div>
          </div>

          {/* 6 Game Modes + Personalización + Progresión Grid (Fútbol Pro 2026 Blueprint) */}
          <div
            className={`grid gap-3.5 ${
              isPhone
                ? 'grid-cols-1'
                : isTablet
                ? 'grid-cols-2'
                : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4'
            }`}
          >
            {/* 1. Partido Rápido */}
            <div className="rounded-2xl bg-slate-900/90 border border-emerald-500/30 p-4 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Zap className="w-5 h-5 text-emerald-400" />
                  <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                    {saveRoot.quickMatchStats.played} PJ · {saveRoot.quickMatchStats.wins} V
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-white">Partido Rápido</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Clubes europeos y 8 Selecciones Nacionales con 5 estadios, clima y atardecer.
                </p>
              </div>
              <button
                onClick={() => setScreen('QUICK_SETUP')}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black transition cursor-pointer"
              >
                Configurar Partido
              </button>
            </div>

            {/* 2. Copa / Torneo */}
            <div className="rounded-2xl bg-slate-900/90 border border-amber-400/40 p-4 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Trophy className="w-5 h-5 text-amber-400" />
                  <span className="text-[11px] font-bold text-amber-300">
                    {saveRoot.cup ? saveRoot.cup.currentRound : '8 Equipos'}
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-white">Copa / Torneo</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Copa Mundial 2026 o Copa de Campeones en llave eliminatoria con prórroga y penaltis.
                </p>
              </div>
              <button
                onClick={() => setScreen('CUP')}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 text-xs font-black transition cursor-pointer"
              >
                {saveRoot.cup ? 'Continuar Copa' : 'Iniciar Torneo'}
              </button>
            </div>

            {/* 3. Liga / Carrera de Entrenador (Manager) */}
            <div className="rounded-2xl bg-slate-900/90 border border-sky-500/35 p-4 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Briefcase className="w-5 h-5 text-sky-400" />
                  {saveRoot.manager && managerClub && (
                    <span className="text-[11px] font-bold text-sky-300 tabular-nums">
                      {managerClub.shortName} · J{saveRoot.manager.currentRound}
                    </span>
                  )}
                </div>
                <h3 className="text-base font-extrabold text-white">Liga y Entrenador (DT)</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Temporada completa, fichajes, tácticas, entrenamiento y dirección técnica en vivo.
                </p>
              </div>
              <div className="flex gap-2">
                {saveRoot.manager ? (
                  <>
                    <button
                      onClick={() => setScreen('MANAGER_HUB')}
                      className="flex-1 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black transition cursor-pointer"
                    >
                      Continuar ({managerClub?.shortName})
                    </button>
                    <button
                      onClick={() => setScreen('MANAGER_PICK')}
                      className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
                    >
                      Nuevo
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => setScreen('MANAGER_PICK')}
                    className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black transition cursor-pointer"
                  >
                    Dirigir Club
                  </button>
                )}
              </div>
            </div>

            {/* 4. Carrera Jugador */}
            <div className="rounded-2xl bg-slate-900/90 border border-yellow-500/35 p-4 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <User className="w-5 h-5 text-yellow-400" />
                  {saveRoot.career && (
                    <span className="text-[11px] font-bold text-yellow-300 tabular-nums">
                      Nv.{saveRoot.career.level} · OVR {saveRoot.career.player.ovr}
                    </span>
                  )}
                </div>
                <h3 className="text-base font-extrabold text-white">Carrera de Jugador</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Crea tu estrella, mejora 6 atributos en entrenamiento y ficha por grandes clubes.
                </p>
              </div>
              <div className="flex gap-2">
                {saveRoot.career ? (
                  <>
                    <button
                      onClick={() => setScreen('CAREER_HUB')}
                      className="flex-1 py-2.5 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-slate-950 text-xs font-black transition cursor-pointer"
                    >
                      Continuar ({saveRoot.career.player.name.split(' ')[0]})
                    </button>
                    <button
                      onClick={() => setScreen('CAREER_CREATE')}
                      className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
                    >
                      Nueva
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => setScreen('CAREER_CREATE')}
                    className="w-full py-2.5 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-slate-950 text-xs font-black transition cursor-pointer"
                  >
                    Crear Estrella
                  </button>
                )}
              </div>
            </div>

            {/* 5. Desafíos */}
            <div className="rounded-2xl bg-slate-900/90 border border-cyan-500/35 p-4 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Target className="w-5 h-5 text-cyan-400" />
                  <span className="text-[11px] font-bold text-cyan-300">
                    {Object.keys(storyProgressState.completedChallenges).length}/{CHALLENGES_CATALOG.length}
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-white">Desafíos</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Maestro del Tiro Libre, Tanda de Penaltis Instantánea, Remontada 0-2 y Muro Defensivo.
                </p>
              </div>
              <button
                onClick={() => setScreen('CHALLENGES')}
                className="w-full py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-black transition cursor-pointer"
              >
                Abrir Desafíos
              </button>
            </div>

            {/* 6. Modo Historia */}
            <div className="rounded-2xl bg-slate-900/90 border border-orange-500/35 p-4 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Flame className="w-5 h-5 text-orange-400" />
                  <span className="text-[11px] font-bold text-orange-300">
                    {Object.keys(storyProgressState.completedChapters).length}/5 Capítulos
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-white">Modo Historia</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  “Camino a la Gloria”: 5 capítulos narrativos desde tu debut hasta la Final del Mundo.
                </p>
              </div>
              <button
                onClick={() => setScreen('STORY')}
                className="w-full py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-slate-950 text-xs font-black transition cursor-pointer"
              >
                Jugar Historia
              </button>
            </div>

            {/* 7. Personalización */}
            <div className="rounded-2xl bg-slate-900/90 border border-purple-500/35 p-4 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Palette className="w-5 h-5 text-purple-400" />
                  <span className="text-[11px] font-bold text-purple-300">Editor Total</span>
                </div>
                <h3 className="text-base font-extrabold text-white">Personalización</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Edita clubes y selecciones, uniformes, escudos, jugadores (nombre, dorsal, atributos) y estadios.
                </p>
              </div>
              <button
                onClick={() => setScreen('CUSTOMIZE')}
                className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-black transition cursor-pointer"
              >
                Abrir Editor
              </button>
            </div>

            {/* 8. Progresión, Misiones y Ranking IA */}
            <div className="rounded-2xl bg-slate-900/90 border border-lime-500/35 p-4 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Medal className="w-5 h-5 text-lime-400" />
                  <span className="text-[11px] font-bold text-lime-300">
                    {currentDivision.badge} {rankingState.points} RP
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-white">Misiones y Ranking IA</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Desafíos diarios y semanales, objetivos con monedas y clasificación de temporada contra la IA.
                </p>
              </div>
              <button
                onClick={() => setScreen('PROGRESSION')}
                className="w-full py-2.5 rounded-xl bg-lime-500 hover:bg-lime-400 text-slate-950 text-xs font-black transition cursor-pointer"
              >
                Ver Misiones y Ranking
              </button>
            </div>
          </div>

          {/* Controls Legend Footer */}
          <div className="mt-4 pt-3 border-t border-emerald-900/50 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
            {isPhone ? (
              <div>
                <strong>Controles Táctiles:</strong> Joystick izquierdo · <strong className="text-amber-300">Pase</strong>, <strong className="text-sky-300">Tiro</strong>, <strong className="text-rose-300">Entrada</strong>, <strong className="text-emerald-300">Sprint</strong> y botón <strong className="text-sky-300">Repetición</strong> arriba
              </div>
            ) : isTablet ? (
              <div>
                <strong>Tablet Táctil:</strong> Joystick izquierdo + botones de acción grandes · Repetición instantánea en HUD
              </div>
            ) : (
              <div>
                <strong>Teclado:</strong> WASD / Flechas Mover · <strong className="text-emerald-400">[J / Espacio]</strong> Pase · <strong className="text-sky-400">[K]</strong> Tiro · <strong className="text-slate-200">[L]</strong> Entrada · <strong className="text-amber-300">[Shift]</strong> Sprint
              </div>
            )}
            <div className="text-slate-400">
              {getStadiumById(selectedStadiumId).name} • {selectedWeather.toUpperCase()}
            </div>
          </div>
        </div>
      )}

      {/* ==================== NEW MODULAR SCREENS ==================== */}
      {screen === 'CUP' && (
        <FutbolCupScreen
          cup={saveRoot.cup ?? null}
          allTeams={previewClubs}
          selectedStadiumId={selectedStadiumId}
          onCreateCup={(cupType: CupType, teamId: string, stadiumId: StadiumId) => {
            const newCup = createCupTournament(cupType, teamId, previewClubs, stadiumId);
            persistRoot({ ...saveRoot, cup: newCup });
            showToast(`🏆 ¡${newCup.name} iniciada!`);
          }}
          onPlayCupMatch={handleStartCupMatch}
          onResetCup={() => {
            persistRoot({ ...saveRoot, cup: null });
          }}
          onBack={() => setScreen('HUB')}
        />
      )}

      {(screen === 'CHALLENGES' || screen === 'STORY') && (
        <FutbolChallengesAndStoryScreen
          mode={screen}
          allTeams={previewClubs}
          storyProgress={storyProgressState}
          onStartChallenge={handleStartChallenge}
          onStartStoryChapter={handleStartStoryChapter}
          onSwitchMode={(m) => setScreen(m)}
          onBack={() => setScreen('HUB')}
        />
      )}

      {screen === 'CUSTOMIZE' && (
        <FutbolCustomizationScreen
          allTeams={previewClubs}
          selectedStadiumId={selectedStadiumId}
          preferredWeather={selectedWeather}
          onSaveCustomTeam={handleSaveCustomTeam}
          onResetCustomTeam={handleResetCustomTeam}
          onChangeStadiumAndWeather={handleChangeStadiumAndWeather}
          onBack={() => setScreen('HUB')}
        />
      )}

      {screen === 'PROGRESSION' && (
        <FutbolMissionsAndRankingScreen
          missions={missionState}
          seasonRanking={rankingState}
          userClubShortName={managerClub?.shortName ?? careerClub?.shortName ?? 'PRO'}
          onClaimMission={handleClaimMissionReward}
          onBack={() => setScreen('HUB')}
        />
      )}

      {/* ==================== SCREEN: QUICK MATCH SETUP ==================== */}
      {screen === 'QUICK_SETUP' && (
        <div
          className={`flex-1 bg-slate-950 overflow-y-auto flex flex-col justify-between gap-5 ${
            isPhone ? 'p-3' : isTablet ? 'p-4 sm:p-5' : 'p-5 sm:p-7'
          }`}
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setScreen('HUB')}
                className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div>
                <h2 className="text-lg font-black text-white">Partido Rápido • Selección de Equipos</h2>
                <p className="text-xs text-slate-400">Escoge local, visitante, nivel de la IA y duración</p>
              </div>
            </div>
          </div>

          {/* Live Matchup Kit Comparison Banner */}
          <div className="rounded-2xl bg-gradient-to-r from-emerald-950/60 via-slate-900 to-rose-950/50 border border-slate-700/80 p-4 flex flex-wrap items-center justify-around gap-4">
            <div className="flex items-center gap-3">
              <JerseyPreviewSvg club={previewClubs[quickHomeId]} number={10} size={56} />
              <ClubCrestSvg club={previewClubs[quickHomeId]} size={40} />
              <div>
                <div className="text-sm font-black text-white">{previewClubs[quickHomeId].name}</div>
                <div className="text-[11px] text-emerald-400 font-bold tabular-nums">
                  Local · OVR {getClubAverageOvr(previewClubs[quickHomeId])} · {previewClubs[quickHomeId].formation}
                </div>
              </div>
            </div>
            <div className="flex flex-col items-center gap-2">
              <div className="text-xl font-black text-amber-400">VS</div>
              <button
                type="button"
                onClick={() => {
                  setQuickRosterClubTab('home');
                  setShowQuickRostersModal(true);
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-sky-300 flex items-center gap-1.5 cursor-pointer"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Ver Plantillas y Estadísticas</span>
              </button>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-sm font-black text-white">{previewClubs[quickAwayId].name}</div>
                <div className="text-[11px] text-rose-400 font-bold tabular-nums">
                  Visitante · OVR {getClubAverageOvr(previewClubs[quickAwayId])} · {previewClubs[quickAwayId].formation}
                </div>
              </div>
              <ClubCrestSvg club={previewClubs[quickAwayId]} size={40} />
              <JerseyPreviewSvg club={previewClubs[quickAwayId]} number={9} size={56} />
            </div>
          </div>

          {/* Clubes / Selecciones Category Filter */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl bg-slate-900 border border-slate-800 p-1">
              <button
                onClick={() => {
                  setQuickTeamCategory('club');
                  if (previewClubs[quickHomeId]?.teamType === 'national') setQuickHomeId('bar');
                  if (previewClubs[quickAwayId]?.teamType === 'national') setQuickAwayId('rma');
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                  quickTeamCategory === 'club'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Shield className="w-3.5 h-3.5" /> Clubes
              </button>
              <button
                onClick={() => {
                  setQuickTeamCategory('national');
                  if (previewClubs[quickHomeId]?.teamType !== 'national') setQuickHomeId('arg');
                  if (previewClubs[quickAwayId]?.teamType !== 'national') setQuickAwayId('fra');
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                  quickTeamCategory === 'national'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Globe className="w-3.5 h-3.5" /> Selecciones Nacionales
              </button>
            </div>

            <button
              onClick={() => setScreen('CUSTOMIZE')}
              className="px-3 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/40 text-xs font-bold text-purple-200 flex items-center gap-1.5 cursor-pointer"
            >
              <Palette className="w-3.5 h-3.5" /> Editar Uniformes / Jugadores
            </button>
          </div>

          <div className={`grid gap-5 ${isPhone || isTablet ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2'}`}>
            {/* Home Club / Selection */}
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Tu Equipo (Local)
              </div>
              <div className={`grid gap-2 ${isPhone ? 'grid-cols-2' : isTablet ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'}`}>
                {(quickTeamCategory === 'national'
                  ? NATIONAL_TEAMS_LIST.map((t) => previewClubs[t.id] ?? t)
                  : BASE_CLUBS_LIST.map((t) => previewClubs[t.id] ?? t)
                ).map((club) => {
                  const active = quickHomeId === club.id;
                  return (
                    <button
                      key={club.id}
                      onClick={() => setQuickHomeId(club.id)}
                      className={`p-2.5 rounded-xl border text-left flex flex-col items-center gap-1.5 transition cursor-pointer ${
                        active
                          ? 'bg-emerald-950/60 border-emerald-400 ring-1 ring-emerald-400'
                          : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <ClubCrestSvg club={club} size={32} />
                      <div className="text-xs font-bold text-white">{club.shortName}</div>
                      <div className="text-[10px] text-slate-400 tabular-nums">
                        OVR {getClubAverageOvr(club)} · {club.formation}
                      </div>
                      <div className="text-[9px] text-amber-400 tracking-tighter">
                        {'★'.repeat(club.prestige)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Away Club / Selection */}
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-rose-400">
                Rival (Visitante)
              </div>
              <div className={`grid gap-2 ${isPhone ? 'grid-cols-2' : isTablet ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'}`}>
                {(quickTeamCategory === 'national'
                  ? NATIONAL_TEAMS_LIST.map((t) => previewClubs[t.id] ?? t)
                  : BASE_CLUBS_LIST.map((t) => previewClubs[t.id] ?? t)
                ).map((club) => {
                  const active = quickAwayId === club.id;
                  return (
                    <button
                      key={club.id}
                      onClick={() => setQuickAwayId(club.id)}
                      className={`p-2.5 rounded-xl border text-left flex flex-col items-center gap-1.5 transition cursor-pointer ${
                        active
                          ? 'bg-rose-950/60 border-rose-400 ring-1 ring-rose-400'
                          : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <ClubCrestSvg club={club} size={32} />
                      <div className="text-xs font-bold text-white">{club.shortName}</div>
                      <div className="text-[10px] text-slate-400 tabular-nums">
                        OVR {getClubAverageOvr(club)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <div className="text-[11px] font-bold text-slate-400 mb-1">Dificultad IA</div>
                <div className="flex gap-1.5">
                  {(['aficionado', 'profesional', 'leyenda'] as MatchDifficulty[]).map((d) => (
                    <button
                      key={d}
                      onClick={() => setQuickDifficulty(d)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                        quickDifficulty === d
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-950 text-slate-400 border border-slate-800'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-bold text-slate-400 mb-1">Duración Real</div>
                <div className="flex gap-1.5">
                  {[
                    { sec: 90, label: '1.5 min' },
                    { sec: 120, label: '2 min' },
                    { sec: 180, label: '3 min' },
                  ].map((opt) => (
                    <button
                      key={opt.sec}
                      onClick={() => setQuickDuration(opt.sec)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        quickDuration === opt.sec
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-950 text-slate-400 border border-slate-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-bold text-slate-400 mb-1">Clima y Horario</div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'soleado', label: 'Día', icon: Sun },
                      { id: 'atardecer', label: 'Atardecer', icon: Sunset },
                      { id: 'noche', label: 'Noche', icon: Moon },
                      { id: 'lluvia', label: 'Lluvia', icon: CloudRain },
                    ] as const
                  ).map((w) => (
                    <button
                      key={w.id}
                      onClick={() => setSelectedWeather(w.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                        selectedWeather === w.id
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-950 text-slate-400 border border-slate-800'
                      }`}
                    >
                      <w.icon className="w-3.5 h-3.5" />
                      <span>{w.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-bold text-slate-400 mb-1">Estadio</div>
                <div className="flex flex-wrap gap-1.5">
                  {STADIUMS.map((st) => (
                    <button
                      key={st.id}
                      onClick={() => setSelectedStadiumId(st.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                        selectedStadiumId === st.id
                          ? 'bg-sky-500 text-slate-950'
                          : 'bg-slate-950 text-slate-400 border border-slate-800'
                      }`}
                    >
                      <MapPin className="w-3 h-3" />
                      <span>{st.name.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-bold text-slate-400 mb-1">Regla de Desempate</div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setQuickKnockout(false)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      !quickKnockout
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-950 text-slate-400 border border-slate-800'
                    }`}
                  >
                    Liga (Empate)
                  </button>
                  <button
                    onClick={() => setQuickKnockout(true)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      quickKnockout
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-950 text-slate-400 border border-slate-800'
                    }`}
                  >
                    Copa (Prórroga + Penaltis)
                  </button>
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                launchLiveMatch({
                  context: 'quick',
                  homeClub: previewClubs[quickHomeId] ?? previewClubs.bar,
                  awayClub: previewClubs[quickAwayId] ?? previewClubs.rma,
                  difficulty: quickDifficulty,
                  durationSec: quickDuration,
                  weather: selectedWeather,
                  stadiumId: selectedStadiumId,
                  knockoutTiebreaker: quickKnockout,
                });
              }}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-400 hover:to-green-400 text-slate-950 font-black text-sm flex items-center gap-2 cursor-pointer shadow-lg"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Iniciar Partido</span>
            </button>
          </div>
        </div>
      )}

      {/* ==================== SCREEN: CAREER CREATE ==================== */}
      {screen === 'CAREER_CREATE' && (
        <div className="flex-1 p-5 sm:p-7 bg-slate-950 overflow-y-auto space-y-5">
          <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
            <button
              onClick={() => setScreen('HUB')}
              className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div>
              <h2 className="text-lg font-black text-white">Nuevo Modo Carrera • Jugador Estrella</h2>
              <p className="text-xs text-slate-400">Personaliza tu futbolista y debuta en la Liga Mundial</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Nombre del Jugador
                </label>
                <input
                  type="text"
                  maxLength={22}
                  value={careerName}
                  onChange={(e) => setCareerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    Dorsal
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={careerNumber}
                    onChange={(e) =>
                      setCareerNumber(Math.max(1, Math.min(99, Number(e.target.value) || 10)))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    Posición
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['DEL', 'MED', 'DEF'] as const).map((pos) => (
                      <button
                        key={pos}
                        onClick={() => setCareerPos(pos)}
                        className={`py-2.5 rounded-xl text-xs font-black cursor-pointer ${
                          careerPos === pos
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-slate-950 text-slate-400 border border-slate-800'
                        }`}
                      >
                        {pos}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    Cabello
                  </label>
                  <div className="flex gap-2">
                    {['#1a1614', '#4a2e16', '#c99b44', '#111827'].map((col) => (
                      <button
                        key={col}
                        onClick={() => setCareerHair(col)}
                        style={{ backgroundColor: col }}
                        className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                          careerHair === col ? 'border-amber-400 scale-110' : 'border-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    Tono de Piel
                  </label>
                  <div className="flex gap-2">
                    {['#f2c5a0', '#e0a980', '#c48358', '#8c5333'].map((col) => (
                      <button
                        key={col}
                        onClick={() => setCareerSkin(col)}
                        style={{ backgroundColor: col }}
                        className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                          careerSkin === col ? 'border-amber-400 scale-110' : 'border-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
              {/* Live Custom Player Preview Card */}
              <div className="rounded-xl bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950/30 border border-amber-500/35 p-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <JerseyPreviewSvg
                    club={previewClubs[careerClubId]}
                    number={careerNumber}
                    size={58}
                  />
                  <div>
                    <div className="text-sm font-black text-white">
                      {careerName || 'Estrella'} #{careerNumber}
                    </div>
                    <div className="text-xs text-amber-400 font-bold">
                      {careerPos} · {previewClubs[careerClubId].name}
                    </div>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span
                        className="w-4 h-4 rounded-full border border-white/40 inline-block"
                        style={{ backgroundColor: careerSkin }}
                        title="Piel"
                      />
                      <span
                        className="w-4 h-4 rounded-full border border-white/40 inline-block"
                        style={{ backgroundColor: careerHair }}
                        title="Cabello"
                      />
                    </div>
                  </div>
                </div>
                <ClubCrestSvg club={previewClubs[careerClubId]} size={40} />
              </div>

              <div className="text-xs font-bold uppercase tracking-wider text-amber-400">
                Club de Debut
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {BASE_CLUBS_LIST.map((club) => (
                  <button
                    key={club.id}
                    onClick={() => setCareerClubId(club.id)}
                    className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 cursor-pointer ${
                      careerClubId === club.id
                        ? 'bg-amber-950/50 border-amber-400'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <ClubCrestSvg club={club} size={30} />
                    <span className="text-xs font-bold text-white">{club.shortName}</span>
                  </button>
                ))}
              </div>

              <button
                onClick={() => {
                  const newCareer = createNewCareerSave({
                    name: careerName,
                    number: careerNumber,
                    pos: careerPos,
                    clubId: careerClubId,
                    hairColor: careerHair,
                    skinColor: careerSkin,
                  });
                  persistRoot({ ...saveRoot, career: newCareer });
                  futbolAudio.playGoalCheer();
                  setCareerTab('perfil');
                  setScreen('CAREER_HUB');
                }}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm cursor-pointer shadow-lg"
              >
                Firmar Contrato Profesional
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== SCREEN: CAREER HUB ==================== */}
      {screen === 'CAREER_HUB' && saveRoot.career && careerClub && (
        <div className="flex-1 p-4 sm:p-6 bg-slate-950 overflow-y-auto space-y-5">
          {/* Career Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-900 border border-slate-800 p-4">
            <div className="flex items-center gap-3.5">
              <button
                onClick={() => setScreen('HUB')}
                className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <ClubCrestSvg club={careerClub} size={44} />
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-black text-white">
                    {saveRoot.career.player.name} #{saveRoot.career.player.number}
                  </h2>
                  <span className="text-xs font-bold text-amber-400 tabular-nums">
                    OVR {saveRoot.career.player.ovr} · {saveRoot.career.player.pos}
                  </span>
                </div>
                <p className="text-xs text-slate-400 tabular-nums">
                  {careerClub.name} · Nivel {saveRoot.career.level} ({saveRoot.career.xp}/{saveRoot.career.xpNext} XP) · Jornada {saveRoot.career.currentRound}/{Math.max(14, ...saveRoot.career.fixtures.map((f) => f.round))}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'perfil', label: 'Perfil y Partido', icon: User },
                  { id: 'entrenamiento', label: 'Entrenar', icon: Dumbbell },
                  {
                    id: 'ofertas',
                    label: `Ofertas (${saveRoot.career.offers.length})`,
                    icon: ShoppingBag,
                  },
                  { id: 'liga', label: 'Liga Mundial', icon: Trophy },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setCareerTab(tab.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    careerTab === tab.id
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-950 text-slate-300 border border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  <tab.icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              ))}
              <button
                onClick={() => setShowAchievementsModal(true)}
                className="px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer bg-amber-500/15 border border-amber-400/45 text-amber-300 hover:bg-amber-500/25 tabular-nums"
              >
                <Award className="w-3.5 h-3.5" />
                <span>Logros ({futbolAchUnlockedCount}/{futbolAchievements.length})</span>
              </button>
            </div>
          </div>

          {careerTab === 'perfil' && (() => {
            const car = saveRoot.career!;
            const nextFix = getNextFixtureForClub(car.fixtures, car.currentRound, car.clubId);
            const seasonOver = !nextFix || nextFix.played;
            const oppId = nextFix
              ? nextFix.homeClubId === car.clubId
                ? nextFix.awayClubId
                : nextFix.homeClubId
              : 'rma';
            const oppClub = car.clubs[oppId];
            const statList: Array<{ key: keyof PlayerAttributes; label: string }> = [
              { key: 'pac', label: 'Ritmo' },
              { key: 'sho', label: 'Tiro' },
              { key: 'pas', label: 'Pase' },
              { key: 'dri', label: 'Regate' },
              { key: 'def', label: 'Defensa' },
              { key: 'phy', label: 'Físico' },
            ];

            return (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Player Attributes, Radar & Season Stats */}
                <div className="lg:col-span-2 rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black text-white uppercase tracking-wide">
                      Atributos y Radar Técnico
                    </h3>
                    <span className="text-xs font-bold text-amber-400 tabular-nums">
                      Puntos disponibles: {car.skillPoints}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-center">
                    <div className="md:col-span-2 rounded-xl bg-slate-950 border border-slate-800 p-3 flex flex-col items-center">
                      <PlayerRadarChartSvg
                        stats={car.player.stats}
                        accentColor={careerClub.accentColor || '#f59e0b'}
                        size={176}
                      />
                      <div className="text-[11px] text-slate-400 font-semibold mt-1 tabular-nums">
                        {car.player.heightCm ?? 180} cm · {car.player.weightKg ?? 75} kg · Pie {car.player.preferredFoot ?? 'Der'}
                      </div>
                    </div>
                    <div className="md:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {statList.map(({ key, label }) => {
                        const val = car.player.stats[key];
                        return (
                          <div
                            key={key}
                            className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2.5"
                          >
                            <div className="flex-1 space-y-1">
                              <div className="flex justify-between text-xs font-bold">
                                <span className="text-slate-300">{label}</span>
                                <span className="text-amber-400 tabular-nums">{val}</span>
                              </div>
                              <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                                <div
                                  className="h-full bg-amber-400"
                                  style={{ width: `${val}%` }}
                                />
                              </div>
                            </div>
                            <button
                              disabled={car.skillPoints <= 0 || val >= 99}
                              onClick={() => handleCareerUpgradeAttr(key)}
                              className="px-2.5 py-1.5 rounded-lg bg-amber-500 disabled:bg-slate-800 disabled:text-slate-600 text-slate-950 text-xs font-black cursor-pointer"
                            >
                              +1
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {(() => {
                    const cs = getPlayerSeasonStats(car.player);
                    const passAcc = getPlayerPassAccuracy(car.player);
                    return (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-slate-800 text-center">
                        <div className="p-2.5 rounded-xl bg-slate-950">
                          <div className="text-[10px] text-slate-400">Partidos · Min</div>
                          <div className="text-sm font-black text-white tabular-nums">
                            {Math.max(car.matchesPlayed, cs.matchesPlayed)} · {cs.minutesPlayed}&apos;
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-950">
                          <div className="text-[10px] text-slate-400">Goles · Asist.</div>
                          <div className="text-sm font-black text-emerald-400 tabular-nums">
                            {cs.goals}G · {cs.assists}A
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-950">
                          <div className="text-[10px] text-slate-400">Remates · % Pases</div>
                          <div className="text-sm font-black text-sky-400 tabular-nums">
                            {cs.shots} ({cs.shotsOnTarget}) · {passAcc}%
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-950">
                          <div className="text-[10px] text-slate-400">Nota Media · MVP</div>
                          <div className="text-sm font-black text-amber-400 tabular-nums">
                            {car.matchRatingAvg.toFixed(1)} · ★{cs.mvpCount}
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Next Match Card */}
                <div className="rounded-2xl bg-slate-900 border border-emerald-500/35 p-5 flex flex-col justify-between gap-4">
                  {seasonOver ? (
                    <div className="space-y-4">
                      <div className="text-xs font-bold uppercase text-amber-400">Fin de Temporada</div>
                      <p className="text-xs text-slate-300">
                        Has completado las 14 jornadas de la Liga Mundial. Inicia la siguiente temporada conservando tu nivel, atributos y trofeos.
                      </p>
                      <button
                        onClick={() => {
                          const fresh = createNewCareerSave({
                            name: car.player.name,
                            number: car.player.number,
                            pos: car.player.pos as Exclude<PlayerPosition, 'POR'>,
                            clubId: car.clubId,
                            hairColor: car.player.hairColor,
                            skinColor: car.player.skinColor,
                          });
                          fresh.player = { ...car.player };
                          fresh.level = car.level;
                          fresh.xp = car.xp;
                          fresh.xpNext = car.xpNext;
                          fresh.skillPoints = car.skillPoints;
                          fresh.reputation = car.reputation;
                          fresh.season = car.season + 1;
                          fresh.trophies = car.trophies;
                          fresh.clubs[car.clubId].roster = car.clubs[car.clubId].roster;
                          persistRoot({ ...saveRoot, career: fresh });
                          showToast(`¡Temporada ${fresh.season} comenzada!`);
                        }}
                        className="w-full py-3 rounded-xl bg-amber-500 text-slate-950 font-black text-xs cursor-pointer"
                      >
                        Comenzar Temporada {car.season + 1}
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-3">
                        <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                          Próximo Partido · Jornada {car.currentRound}
                        </div>
                        <div className="flex items-center justify-between bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                          <div className="flex items-center gap-2">
                            <ClubCrestSvg club={careerClub} size={34} />
                            <span className="text-sm font-black text-white">{careerClub.shortName}</span>
                          </div>
                          <span className="text-xs font-bold text-slate-500">VS</span>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-black text-white">{oppClub.shortName}</span>
                            <ClubCrestSvg club={oppClub} size={34} />
                          </div>
                        </div>
                        <div className="text-xs text-slate-300 space-y-1">
                          <div className="font-bold text-amber-300">Objetivos del Mánager:</div>
                          <div>• Marca un gol o asiste (+45 XP)</div>
                          <div>• Completa 5+ pases precisos (+20 XP)</div>
                          <div>• Consigue la victoria (+40 XP)</div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={careerLockPlayer}
                              onChange={(e) => setCareerLockPlayer(e.target.checked)}
                              className="accent-amber-500"
                            />
                            <span>Controlar solo a {car.player.name.split(' ')[0]}</span>
                          </label>
                          <div className="flex gap-1">
                            {(
                              [
                                { id: 'soleado', icon: Sun, title: 'Día' },
                                { id: 'noche', icon: Moon, title: 'Noche' },
                                { id: 'lluvia', icon: CloudRain, title: 'Lluvia' },
                              ] as const
                            ).map((w) => (
                              <button
                                key={w.id}
                                type="button"
                                title={w.title}
                                onClick={() => setSelectedWeather(w.id)}
                                className={`p-1.5 rounded-lg border cursor-pointer ${
                                  selectedWeather === w.id
                                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                                }`}
                              >
                                <w.icon className="w-3.5 h-3.5" />
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() =>
                          launchLiveMatch({
                            context: 'career',
                            homeClub: careerClub,
                            awayClub: oppClub,
                            difficulty: 'profesional',
                            durationSec: 120,
                            weather: selectedWeather,
                            lockToPlayerId: careerLockPlayer ? car.player.id : null,
                          })
                        }
                        className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-400 hover:to-green-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        <span>Saltar al Campo</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })()}

          {careerTab === 'entrenamiento' && (
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-black text-white">Centro de Alto Rendimiento</h3>
                  <p className="text-xs text-slate-400">
                    Realiza 1 sesión por jornada antes de tu partido para ganar atributos y XP.
                  </p>
                </div>
                <span className="text-xs font-bold text-emerald-400">
                  {saveRoot.career.trainingUsedThisRound
                    ? 'Sesión completada esta jornada'
                    : '1 sesión disponible'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  { attr: 'sho' as const, title: 'Definición al Ángulo', desc: '+1 Tiro · +55 XP' },
                  { attr: 'pas' as const, title: 'Rondo de Pases', desc: '+1 Pase · +55 XP' },
                  { attr: 'pac' as const, title: 'Esprint con Vallas', desc: '+1 Ritmo · +55 XP' },
                  { attr: 'dri' as const, title: 'Eslalon de Regate', desc: '+1 Regate · +55 XP' },
                ].map((drill) => (
                  <button
                    key={drill.attr}
                    disabled={saveRoot.career!.trainingUsedThisRound}
                    onClick={() => handleCareerTrainDrill(drill.attr, drill.title)}
                    className="p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-amber-400 disabled:opacity-50 text-left space-y-1.5 cursor-pointer transition"
                  >
                    <Dumbbell className="w-5 h-5 text-amber-400" />
                    <div className="text-sm font-bold text-white">{drill.title}</div>
                    <div className="text-xs text-emerald-400 font-semibold">{drill.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {careerTab === 'ofertas' && (
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
              <h3 className="text-base font-black text-white">Ofertas de Fichaje Activas</h3>
              {saveRoot.career.offers.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Aún no hay ofertas nuevas. Marca goles y sube tu reputación (actual: {saveRoot.career.reputation}/100) para atraer a los gigantes europeos.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {saveRoot.career.offers.map((offer) => {
                    const target = saveRoot.career!.clubs[offer.clubId];
                    if (!target) return null;
                    return (
                      <div
                        key={offer.id}
                        className="p-4 rounded-xl bg-slate-950 border border-amber-500/40 space-y-3"
                      >
                        <div className="flex items-center gap-3">
                          <ClubCrestSvg club={target} size={36} />
                          <div>
                            <div className="text-sm font-black text-white">{target.name}</div>
                            <div className="text-xs text-amber-300">{offer.role}</div>
                          </div>
                        </div>
                        <div className="text-xs text-slate-400 tabular-nums">
                          Salario ofrecido: €{offer.wageK}K/sem · Expira J{offer.expiresRound}
                        </div>
                        <button
                          onClick={() => handleAcceptCareerOffer(offer.clubId)}
                          className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
                        >
                          Aceptar Traspaso
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {careerTab === 'liga' && (
            <StandingsTable
              standings={saveRoot.career.standings}
              clubs={saveRoot.career.clubs}
              highlightClubId={saveRoot.career.clubId}
              fixtures={saveRoot.career.fixtures}
              currentRound={saveRoot.career.currentRound}
            />
          )}
        </div>
      )}

      {/* ==================== SCREEN: MANAGER PICK CLUB ==================== */}
      {screen === 'MANAGER_PICK' && (
        <div
          className={`flex-1 bg-slate-950 overflow-y-auto space-y-5 ${
            isPhone ? 'p-3' : isTablet ? 'p-4 sm:p-5' : 'p-5 sm:p-7'
          }`}
        >
          <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
            <button
              onClick={() => setScreen('HUB')}
              className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div>
              <h2 className="text-lg font-black text-white">Nuevo Modo Manager • Elige tu Club</h2>
              <p className="text-xs text-slate-400">Asume el banquillo de un club de la Liga Mundial</p>
            </div>
          </div>

          <div
            className={`grid gap-3.5 ${
              isPhone
                ? 'grid-cols-1'
                : isTablet
                ? 'grid-cols-2'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
            }`}
          >
            {BASE_CLUBS_LIST.map((club) => (
              <button
                key={club.id}
                onClick={() => {
                  const mgr = createNewManagerSave(club.id);
                  persistRoot({ ...saveRoot, manager: mgr });
                  futbolAudio.playWhistle('kickoff');
                  setManagerTab('resumen');
                  setScreen('MANAGER_HUB');
                }}
                className="p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-sky-400 text-left space-y-3 transition cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <ClubCrestSvg club={club} size={40} />
                  <div>
                    <div className="text-sm font-black text-white">{club.name}</div>
                    <div className="text-xs text-slate-400">{club.city}</div>
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-800 tabular-nums">
                  <span className="text-slate-300 font-bold">OVR {getClubAverageOvr(club)}</span>
                  <span className="text-emerald-400 font-bold">€{club.budgetM}M</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ==================== SCREEN: MANAGER HUB ==================== */}
      {screen === 'MANAGER_HUB' && saveRoot.manager && managerClub && (
        <div className="flex-1 p-4 sm:p-6 bg-slate-950 overflow-y-auto space-y-5">
          {/* Top Manager Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-900 border border-slate-800 p-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setScreen('HUB')}
                className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <ClubCrestSvg club={managerClub} size={44} />
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-black text-white">{managerClub.name}</h2>
                  <span className="text-xs font-bold text-emerald-400 tabular-nums">
                    €{managerClub.budgetM}M Presupuesto
                  </span>
                </div>
                <p className="text-xs text-slate-400 tabular-nums">
                  Temporada {saveRoot.manager.season} · Jornada {saveRoot.manager.currentRound}/{Math.max(14, ...saveRoot.manager.fixtures.map((f) => f.round))} · Moral {saveRoot.manager.morale}% · Confianza {saveRoot.manager.boardConfidence}%
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'resumen', label: 'Próximo Partido', icon: Play },
                  { id: 'tactica', label: 'Táctica y XI', icon: Users },
                  { id: 'mercado', label: 'Fichajes', icon: ShoppingBag },
                  { id: 'entrenamiento', label: 'Entrenar', icon: Dumbbell },
                  { id: 'liga', label: 'Clasificación', icon: Trophy },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setManagerTab(tab.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    managerTab === tab.id
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-950 text-slate-300 border border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  <tab.icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              ))}
              <button
                onClick={() => setShowAchievementsModal(true)}
                className="px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer bg-amber-500/15 border border-amber-400/45 text-amber-300 hover:bg-amber-500/25 tabular-nums"
              >
                <Award className="w-3.5 h-3.5" />
                <span>Logros ({futbolAchUnlockedCount}/{futbolAchievements.length})</span>
              </button>
            </div>
          </div>

          {/* TAB 1: RESUMEN & NEXT FIXTURE */}
          {managerTab === 'resumen' && (() => {
            const mgr = saveRoot.manager!;
            const nextFix = getNextFixtureForClub(mgr.fixtures, mgr.currentRound, mgr.clubId);
            const seasonDone = !nextFix || nextFix.played;
            const oppId = nextFix
              ? nextFix.homeClubId === mgr.clubId
                ? nextFix.awayClubId
                : nextFix.homeClubId
              : 'rma';
            const oppClub = mgr.clubs[oppId];
            const sorted = sortStandings(mgr.standings);
            const myRank = sorted.findIndex((s) => s.clubId === mgr.clubId) + 1;

            return (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 rounded-2xl bg-slate-900 border border-sky-500/35 p-5 flex flex-col justify-between gap-5">
                  {seasonDone ? (
                    <div className="space-y-4">
                      <div className="text-sm font-black text-amber-400 uppercase">
                        Temporada {mgr.season} Finalizada — Posición #{myRank}
                      </div>
                      <p className="text-xs text-slate-300">
                        {myRank === 1
                          ? '¡Enhorabuena, míster! Tu club ha levantado el título de la Liga Mundial.'
                          : 'La directiva valora tu trabajo y prepara una inyección de €25M para la nueva temporada.'}
                      </p>
                      <button
                        onClick={handleManagerNewSeason}
                        className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm cursor-pointer"
                      >
                        Iniciar Temporada {mgr.season + 1}
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
                          Jornada {mgr.currentRound} · {nextFix!.homeClubId === mgr.clubId ? 'En Casa' : 'Visitante'}
                        </span>
                        <span className="text-xs font-bold text-slate-400">
                          Formación: {managerClub.formation} · {TACTIC_META[managerClub.tactic].label}
                        </span>
                      </div>

                      <div className="flex items-center justify-around bg-slate-950 p-5 rounded-2xl border border-slate-800">
                        <div className="flex flex-col items-center gap-2">
                          <ClubCrestSvg club={managerClub} size={52} />
                          <div className="font-black text-white text-sm">{managerClub.name}</div>
                          <div className="text-xs text-emerald-400 font-bold tabular-nums">
                            OVR {getClubAverageOvr(managerClub)}
                          </div>
                        </div>
                        <div className="text-2xl font-black text-slate-600">VS</div>
                        <div className="flex flex-col items-center gap-2">
                          <ClubCrestSvg club={oppClub} size={52} />
                          <div className="font-black text-white text-sm">{oppClub.name}</div>
                          <div className="text-xs text-rose-400 font-bold tabular-nums">
                            OVR {getClubAverageOvr(oppClub)}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                        <span>Clima del encuentro:</span>
                        <div className="flex gap-1.5">
                          {(
                            [
                              { id: 'soleado', label: 'Día', icon: Sun },
                              { id: 'noche', label: 'Noche', icon: Moon },
                              { id: 'lluvia', label: 'Lluvia', icon: CloudRain },
                            ] as const
                          ).map((w) => (
                            <button
                              key={w.id}
                              type="button"
                              onClick={() => setSelectedWeather(w.id)}
                              className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                                selectedWeather === w.id
                                  ? 'bg-sky-600 text-white border-sky-400'
                                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                              }`}
                            >
                              <w.icon className="w-3 h-3" />
                              <span>{w.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-3">
                        <button
                          onClick={() =>
                            launchLiveMatch({
                              context: 'manager',
                              homeClub: managerClub,
                              awayClub: oppClub,
                              difficulty: 'profesional',
                              durationSec: 120,
                              weather: selectedWeather,
                              coachAutoMode: false,
                            })
                          }
                          className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-400 hover:to-green-400 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Play className="w-4 h-4 fill-current" />
                          <span>Jugar Partido</span>
                        </button>

                        <button
                          onClick={() =>
                            launchLiveMatch({
                              context: 'manager',
                              homeClub: managerClub,
                              awayClub: oppClub,
                              difficulty: 'profesional',
                              durationSec: 100,
                              weather: selectedWeather,
                              coachAutoMode: true,
                            })
                          }
                          className="py-3 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs sm:text-sm flex items-center gap-2 cursor-pointer"
                        >
                          <FastForward className="w-4 h-4" />
                          <span>Modo Técnico (En Vivo)</span>
                        </button>

                        <button
                          onClick={handleManagerSimulateRound}
                          className="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs sm:text-sm cursor-pointer"
                        >
                          Simular Jornada
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {/* Club Status Summary */}
                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Situación del Club
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-center">
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-[10px] text-slate-400">Posición Liga</div>
                      <div className="text-xl font-black text-amber-400 tabular-nums">#{myRank}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-[10px] text-slate-400">Títulos</div>
                      <div className="text-xl font-black text-white tabular-nums">{mgr.trophies}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-[10px] text-slate-400">Media XI</div>
                      <div className="text-xl font-black text-emerald-400 tabular-nums">
                        {getClubAverageOvr(managerClub)}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-[10px] text-slate-400">Plantilla</div>
                      <div className="text-xl font-black text-sky-400 tabular-nums">
                        {managerClub.roster.length}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* TAB 2: TACTICA Y PLANTILLA */}
          {managerTab === 'tactica' && (() => {
            const mgr = saveRoot.manager!;
            const slots = FORMATIONS[managerClub.formation];
            const starters = managerClub.roster.slice(0, 11);
            const bench = managerClub.roster.slice(11);

            const updateClub = (updater: (c: Club) => Club) => {
              const nextClub = updater({ ...managerClub, roster: [...managerClub.roster] });
              persistRoot({
                ...saveRoot,
                manager: {
                  ...mgr,
                  clubs: { ...mgr.clubs, [mgr.clubId]: nextClub },
                },
              });
            };

            const handleSwapSlot = (targetRosterIdx: number) => {
              if (swapStarterIdx === null) {
                setSwapStarterIdx(targetRosterIdx);
                return;
              }
              if (swapStarterIdx === targetRosterIdx) {
                setSwapStarterIdx(null);
                return;
              }
              updateClub((c) => {
                const copy = [...c.roster];
                const temp = copy[swapStarterIdx];
                copy[swapStarterIdx] = copy[targetRosterIdx];
                copy[targetRosterIdx] = temp;
                return { ...c, roster: copy };
              });
              setSwapStarterIdx(null);
              futbolAudio.playUiClick();
            };

            return (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => setManagerSquadView('campo')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        managerSquadView === 'campo'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-900 text-slate-300 border border-slate-800'
                      }`}
                    >
                      Pizarra Táctica
                    </button>
                    <button
                      onClick={() => setManagerSquadView('tabla')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                        managerSquadView === 'tabla'
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-900 text-slate-300 border border-slate-800'
                      }`}
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      <span>Estadísticas de Plantilla (18)</span>
                    </button>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    Haz clic en cualquier jugador para inspeccionar su radar y estadísticas completas
                  </span>
                </div>

                {managerSquadView === 'tabla' ? (
                  <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 overflow-x-auto">
                    <table className="w-full text-xs text-left tabular-nums">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400">
                          <th className="py-2 pr-2">Rol</th>
                          <th className="py-2">Jugador</th>
                          <th className="py-2 text-center">OVR</th>
                          <th className="py-2 text-center">PJ</th>
                          <th className="py-2 text-center">Min</th>
                          <th className="py-2 text-center">G</th>
                          <th className="py-2 text-center">A</th>
                          <th className="py-2 text-center">Rem</th>
                          <th className="py-2 text-center">Pas%</th>
                          <th className="py-2 text-center">Rob</th>
                          <th className="py-2 text-center">Par</th>
                          <th className="py-2 text-center">Tarj</th>
                          <th className="py-2 text-right">Nota</th>
                        </tr>
                      </thead>
                      <tbody>
                        {managerClub.roster.map((p, idx) => {
                          const s = getPlayerSeasonStats(p);
                          const passAcc = getPlayerPassAccuracy(p);
                          const avgRat = getPlayerAvgRating(p);
                          return (
                            <tr
                              key={p.id}
                              onClick={() => setInspectedPlayer({ player: p, club: managerClub })}
                              className="border-b border-slate-800/60 hover:bg-slate-800/50 cursor-pointer"
                            >
                              <td className="py-2 pr-2">
                                <span
                                  className={`text-[10px] font-black ${
                                    idx < 11 ? 'text-emerald-400' : 'text-slate-500'
                                  }`}
                                >
                                  {idx < 11 ? 'TIT' : 'SUP'}
                                </span>
                              </td>
                              <td className="py-2">
                                <div className="flex items-center gap-2">
                                  <span className="text-amber-400 font-black w-5">#{p.number}</span>
                                  <span className="font-bold text-white">{p.name}</span>
                                  <span className="text-[10px] text-sky-400 font-bold">{p.pos}</span>
                                </div>
                              </td>
                              <td className="py-2 text-center font-black text-emerald-400">{p.ovr}</td>
                              <td className="py-2 text-center text-slate-300">{s.matchesPlayed}</td>
                              <td className="py-2 text-center text-slate-400">{s.minutesPlayed}&apos;</td>
                              <td className="py-2 text-center font-bold text-emerald-400">{s.goals}</td>
                              <td className="py-2 text-center font-bold text-sky-400">{s.assists}</td>
                              <td className="py-2 text-center text-slate-300">{s.shots}</td>
                              <td className="py-2 text-center text-slate-300">
                                {s.passesAttempted > 0 ? `${passAcc}%` : '-'}
                              </td>
                              <td className="py-2 text-center text-slate-300">
                                {s.tackles + s.interceptions}
                              </td>
                              <td className="py-2 text-center text-amber-300">{s.saves}</td>
                              <td className="py-2 text-center text-slate-300">
                                {s.yellowCards}🟨 {s.redCards > 0 ? `${s.redCards}🟥` : ''}
                              </td>
                              <td className="py-2 text-right font-black text-amber-400">
                                {avgRat > 0 ? avgRat.toFixed(1) : '-'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
                    {/* Tactical Pitch Visualizer */}
                    <div className="lg:col-span-3 rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex gap-1.5">
                          {(['4-3-3', '4-4-2', '3-5-2', '4-2-3-1'] as FormationId[]).map((f) => (
                            <button
                              key={f}
                              onClick={() => updateClub((c) => ({ ...c, formation: f }))}
                              className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer ${
                                managerClub.formation === f
                                  ? 'bg-emerald-500 text-slate-950'
                                  : 'bg-slate-950 text-slate-400 border border-slate-800'
                              }`}
                            >
                              {f}
                            </button>
                          ))}
                        </div>

                        <div className="flex gap-1.5">
                          {(Object.keys(TACTIC_META) as TacticStyle[]).map((tac) => (
                            <button
                              key={tac}
                              onClick={() => updateClub((c) => ({ ...c, tactic: tac }))}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                                managerClub.tactic === tac
                                  ? 'bg-sky-600 text-white'
                                  : 'bg-slate-950 text-slate-400 border border-slate-800'
                              }`}
                            >
                              {TACTIC_META[tac].label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Visual Green Pitch with mowed stripes, penalty boxes & 11 Starter Pins */}
                      <div className="relative w-full h-80 rounded-xl bg-[repeating-linear-gradient(90deg,#166534_0px,#166534_40px,#15803d_40px,#15803d_80px)] border-2 border-emerald-300/60 overflow-hidden shadow-inner">
                        <div className="absolute inset-x-0 top-1/2 h-px bg-white/40" />
                        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border border-white/40" />
                        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-14 h-36 border border-l-0 border-white/40" />
                        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-14 h-36 border border-r-0 border-white/40" />
                        {slots.map((slot, idx) => {
                          const p = starters[idx];
                          if (!p) return null;
                          const isSelected = swapStarterIdx === idx;
                          return (
                            <button
                              key={`${p.id}-${idx}`}
                              onClick={() => handleSwapSlot(idx)}
                              style={{
                                left: `${slot.xNorm * 100}%`,
                                top: `${slot.yNorm * 100}%`,
                              }}
                              className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer transition ${
                                isSelected ? 'scale-115 z-20' : 'hover:scale-110 z-10'
                              }`}
                            >
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-black border-2 shadow ${
                                  isSelected
                                    ? 'bg-amber-400 text-slate-950 border-white'
                                    : idx === 0
                                    ? 'bg-emerald-400 text-slate-950 border-slate-900'
                                    : 'bg-slate-950 text-white border-emerald-300'
                                }`}
                              >
                                {p.number}
                              </div>
                              <span className="mt-0.5 px-1.5 py-0.5 rounded bg-slate-950/85 text-[9.5px] font-bold text-white whitespace-nowrap">
                                {p.name.split(' ')[0]} · {p.ovr}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Haz clic en dos jugadores (titular o suplente) para intercambiar sus puestos en la alineación.
                      </p>

                      {swapStarterIdx !== null && managerClub.roster[swapStarterIdx] && (() => {
                        const sel = managerClub.roster[swapStarterIdx];
                        const ss = getPlayerSeasonStats(sel);
                        const avgR = getPlayerAvgRating(sel);
                        return (
                          <div className="rounded-xl bg-slate-950 border border-amber-500/40 p-3 flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <div className="text-xs font-black text-white">
                                #{sel.number} {sel.name}{' '}
                                <span className="text-amber-400">({sel.pos} · OVR {sel.ovr})</span>
                              </div>
                              <div className="text-[11px] text-slate-400 tabular-nums">
                                {sel.age} años · {sel.heightCm ?? 180} cm{sel.weightKg ? ` · ${sel.weightKg} kg` : ''} · Pie {sel.preferredFoot ?? 'Der'}
                                {sel.trait ? ` · ${sel.trait}` : ''} · {ss.matchesPlayed} PJ · {ss.goals}G {ss.assists}A
                                {avgR > 0 ? ` · Nota ${avgR.toFixed(1)}` : ''}
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-bold text-slate-300 tabular-nums">
                              <span>RIT {sel.stats.pac}</span>
                              <span>TIR {sel.stats.sho}</span>
                              <span>PAS {sel.stats.pas}</span>
                              <span>REG {sel.stats.dri}</span>
                              <span>DEF {sel.stats.def}</span>
                              <span>FÍS {sel.stats.phy}</span>
                              <button
                                type="button"
                                onClick={() => setInspectedPlayer({ player: sel, club: managerClub })}
                                className="ml-1 px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <Eye className="w-3 h-3" />
                                <span>Ficha y Radar</span>
                              </button>
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    {/* Bench & Roster List */}
                    <div className="lg:col-span-2 rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3 max-h-[470px] overflow-y-auto">
                      <div className="text-xs font-bold uppercase tracking-wider text-amber-400">
                        Suplentes y Reservas ({bench.length})
                      </div>
                      <div className="space-y-2">
                        {bench.map((p, bIdx) => {
                          const rosterIdx = 11 + bIdx;
                          const isSel = swapStarterIdx === rosterIdx;
                          const bs = getPlayerSeasonStats(p);
                          return (
                            <div
                              key={`${p.id}-${bIdx}`}
                              className={`w-full p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                                isSel
                                  ? 'bg-amber-950/50 border-amber-400'
                                  : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                              }`}
                            >
                              <button
                                onClick={() => handleSwapSlot(rosterIdx)}
                                className="flex-1 flex items-center gap-2.5 text-left cursor-pointer"
                              >
                                <span className="w-8 text-center text-[11px] font-black text-sky-400">
                                  {p.pos}
                                </span>
                                <div>
                                  <div className="text-xs font-bold text-white">
                                    #{p.number} {p.name}
                                  </div>
                                  <div className="text-[10px] text-slate-400 tabular-nums">
                                    {bs.matchesPlayed} PJ · {bs.goals}G {bs.assists}A · Rit {p.stats.pac} · Tir {p.stats.sho} · Energía {p.stamina}%
                                  </div>
                                </div>
                              </button>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="text-xs font-black text-emerald-400 tabular-nums">
                                  {p.ovr}
                                </span>
                                <button
                                  type="button"
                                  title="Ver estadísticas y radar"
                                  onClick={() => setInspectedPlayer({ player: p, club: managerClub })}
                                  className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sky-400 cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  title="Intercambiar puesto"
                                  onClick={() => handleSwapSlot(rosterIdx)}
                                  className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-400 cursor-pointer"
                                >
                                  <ArrowLeftRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* TAB 3: MERCADO DE FICHAJES */}
          {managerTab === 'mercado' && (() => {
            const mgr = saveRoot.manager!;
            const seenMarketIds = new Set<string>();
            const filtered = mgr.transferMarket.filter((p) => {
              if (seenMarketIds.has(p.id)) return false;
              seenMarketIds.add(p.id);
              return marketFilter === 'ALL' || p.pos === marketFilter;
            });

            const handleBuyPlayer = (player: FootballPlayer) => {
              if (managerClub.budgetM < player.valueM) {
                showToast('Presupuesto insuficiente para este fichaje.');
                return;
              }
              if (managerClub.roster.some((r) => r.id === player.id)) {
                persistRoot({
                  ...saveRoot,
                  manager: {
                    ...mgr,
                    transferMarket: mgr.transferMarket.filter((m) => m.id !== player.id),
                  },
                });
                return;
              }
              const nextClub: Club = {
                ...managerClub,
                budgetM: managerClub.budgetM - player.valueM,
                roster: [
                  ...managerClub.roster.slice(0, 10),
                  player,
                  ...managerClub.roster.slice(10),
                ],
              };
              persistRoot({
                ...saveRoot,
                manager: {
                  ...mgr,
                  clubs: { ...mgr.clubs, [mgr.clubId]: nextClub },
                  transferMarket: mgr.transferMarket.filter((m) => m.id !== player.id),
                },
              });
              futbolAudio.playGoalCheer();
              AchievementManager.recordStat('futbol_pro', 'fp_manager_signings', 1);
              showToast(`¡${player.name} fichado por €${player.valueM}M!`);
            };

            const handleSellPlayer = (player: FootballPlayer) => {
              if (managerClub.roster.length <= 12) {
                showToast('Necesitas al menos 12 jugadores en plantilla.');
                return;
              }
              const salePrice = Math.max(3, Math.round(player.valueM * 0.85));
              const nextClub: Club = {
                ...managerClub,
                budgetM: managerClub.budgetM + salePrice,
                roster: managerClub.roster.filter((r) => r.id !== player.id),
              };
              persistRoot({
                ...saveRoot,
                manager: {
                  ...mgr,
                  clubs: { ...mgr.clubs, [mgr.clubId]: nextClub },
                  transferMarket: [
                    player,
                    ...mgr.transferMarket.filter((m) => m.id !== player.id),
                  ],
                },
              });
              futbolAudio.playUiClick();
              showToast(`${player.name} vendido (+€${salePrice}M)`);
            };

            return (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-black text-white tabular-nums">
                      Jugadores Disponibles ({filtered.length})
                    </h3>
                    <div className="flex gap-1.5">
                      {(['ALL', 'POR', 'DEF', 'MED', 'DEL'] as const).map((pos) => (
                        <button
                          key={pos}
                          onClick={() => setMarketFilter(pos)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                            marketFilter === pos
                              ? 'bg-sky-600 text-white'
                              : 'bg-slate-950 text-slate-400 border border-slate-800'
                          }`}
                        >
                          {pos === 'ALL' ? 'Todos' : pos}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-96 overflow-y-auto">
                    {filtered.map((p, idx) => (
                      <div
                        key={`${p.id}-${idx}`}
                        className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">
                            <span className="text-sky-400 mr-1.5">{p.pos}</span>
                            {p.name}
                          </div>
                          <div className="text-[10px] text-slate-400 tabular-nums">
                            OVR {p.ovr} · {p.age} años · {p.heightCm ?? 180} cm{p.weightKg ? ` · ${p.weightKg} kg` : ''} · Pie {p.preferredFoot ?? 'Der'}
                            {p.trait ? ` · ${p.trait}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            title="Ver ficha y radar"
                            onClick={() => setInspectedPlayer({ player: p })}
                            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sky-400 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleBuyPlayer(p)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black tabular-nums cursor-pointer"
                          >
                            €{p.valueM}M
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Sell Surplus Players */}
                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3 max-h-[450px] overflow-y-auto">
                  <div className="text-xs font-bold uppercase tracking-wider text-rose-400">
                    Vender de tu Plantilla
                  </div>
                  {managerClub.roster.slice(11).map((p, idx) => (
                    <div
                      key={`${p.id}-${idx}`}
                      className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between"
                    >
                      <div>
                        <div className="text-xs font-bold text-white">{p.name}</div>
                        <div className="text-[10px] text-slate-400 tabular-nums">
                          {p.pos} · OVR {p.ovr}
                        </div>
                      </div>
                      <button
                        onClick={() => handleSellPlayer(p)}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-500 text-white text-[11px] font-bold tabular-nums cursor-pointer"
                      >
                        Vender €{Math.max(3, Math.round(p.valueM * 0.85))}M
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* TAB 4: ENTRENAMIENTO DEL CLUB */}
          {managerTab === 'entrenamiento' && (
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-black text-white">Entrenamiento Semanal del Equipo</h3>
                  <p className="text-xs text-slate-400">
                    Aplica una sesión táctica o física por jornada para potenciar a toda tu plantilla.
                  </p>
                </div>
                <span className="text-xs font-bold text-sky-400">
                  {saveRoot.manager.trainingUsedThisRound
                    ? 'Completado esta jornada'
                    : 'Disponible'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    id: 'ataque',
                    title: 'Definición y Ataque',
                    desc: '+1 Tiro y Regate a delanteros y medios',
                    apply: (p: FootballPlayer) =>
                      p.pos === 'DEL' || p.pos === 'MED'
                        ? { ...p, stats: { ...p.stats, sho: Math.min(97, p.stats.sho + 1), dri: Math.min(97, p.stats.dri + 1) }, ovr: Math.min(96, p.ovr + 1) }
                        : p,
                  },
                  {
                    id: 'defensa',
                    title: 'Bloque Defensivo',
                    desc: '+1 Defensa y Físico a defensas y portero',
                    apply: (p: FootballPlayer) =>
                      p.pos === 'DEF' || p.pos === 'POR'
                        ? { ...p, stats: { ...p.stats, def: Math.min(97, p.stats.def + 1), phy: Math.min(97, p.stats.phy + 1) }, ovr: Math.min(96, p.ovr + 1) }
                        : p,
                  },
                  {
                    id: 'recuperacion',
                    title: 'Recuperación y Moral',
                    desc: '100% Energía a toda la plantilla y +6% Moral',
                    apply: (p: FootballPlayer) => ({ ...p, stamina: 100 }),
                  },
                ].map((drill) => (
                  <button
                    key={drill.id}
                    disabled={saveRoot.manager!.trainingUsedThisRound}
                    onClick={() => {
                      const mgr = saveRoot.manager!;
                      const nextClub: Club = {
                        ...managerClub,
                        roster: managerClub.roster.map(drill.apply),
                      };
                      persistRoot({
                        ...saveRoot,
                        manager: {
                          ...mgr,
                          morale: Math.min(100, mgr.morale + 6),
                          trainingUsedThisRound: true,
                          clubs: { ...mgr.clubs, [mgr.clubId]: nextClub },
                        },
                      });
                      futbolAudio.playUiClick();
                      showToast(`Sesión "${drill.title}" aplicada al plantel.`);
                    }}
                    className="p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-sky-400 disabled:opacity-50 text-left space-y-1.5 cursor-pointer"
                  >
                    <Dumbbell className="w-5 h-5 text-sky-400" />
                    <div className="text-sm font-bold text-white">{drill.title}</div>
                    <div className="text-xs text-emerald-400">{drill.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: LIGA MUNDIAL CLASIFICACIÓN */}
          {managerTab === 'liga' && (
            <StandingsTable
              standings={saveRoot.manager.standings}
              clubs={saveRoot.manager.clubs}
              highlightClubId={saveRoot.manager.clubId}
              fixtures={saveRoot.manager.fixtures}
              currentRound={saveRoot.manager.currentRound}
            />
          )}
        </div>
      )}

      {/* ==================== SCREEN: LIVE MATCH VIEWPORT ==================== */}
      {screen === 'MATCH' && matchStateRef.current && (
        <div
          className={`relative flex-1 w-full h-full bg-black overflow-hidden select-none touch-none overscroll-none ${
            isShortLandscape
              ? 'min-h-[260px]'
              : isPhone
              ? 'min-h-[360px]'
              : isTablet
              ? 'min-h-[500px]'
              : 'min-h-[600px]'
          }`}
        >
          <canvas ref={matchCanvasRef} className="w-full h-full block touch-none" />

          {/* TOP-LEFT EA SPORTS FC-STYLE GLASSMORPHISM BROADCAST SCOREBOARD */}
          <div
            className={`absolute z-20 flex items-center bg-slate-950/65 border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_12px_32px_rgba(0,0,0,0.58)] backdrop-blur-xl overflow-hidden ${
              isPhone
                ? 'top-1.5 left-1.5 rounded-xl px-2.5 py-1 gap-1.5'
                : 'top-3 left-3 rounded-2xl px-3.5 py-1.5 gap-2.5'
            }`}
          >
            {/* Home Club Accent Pill + Crest + Name */}
            <div className="flex items-center gap-1.5">
              <span
                className={`${isPhone ? 'w-1 h-4' : 'w-1.5 h-6'} rounded-full shrink-0 shadow-sm`}
                style={{ backgroundColor: matchStateRef.current.homeClub.primaryColor }}
              />
              <ClubCrestSvg club={matchStateRef.current.homeClub} size={isPhone ? 20 : isTablet ? 25 : 28} />
              <div className="flex items-center gap-1">
                <span className={`${isPhone ? 'text-xs' : 'text-sm sm:text-base'} font-black text-white tracking-tight drop-shadow-sm`}>
                  {matchStateRef.current.homeClub.shortName}
                </span>
                {hudSnapshot.homeRedCards > 0 && (
                  <span className="flex gap-0.5" title="Tarjetas rojas">
                    {Array.from({ length: hudSnapshot.homeRedCards }).map((_, idx) => (
                      <span key={idx} className="w-2 h-3 rounded-[1px] bg-rose-500 border border-black inline-block" />
                    ))}
                  </span>
                )}
              </div>
            </div>

            {/* High-Contrast Tabular Score Pill */}
            <div
              className={`rounded-lg bg-gradient-to-b from-white via-slate-100 to-slate-200 text-slate-950 font-black tabular-nums shadow-[0_2px_10px_rgba(255,255,255,0.18)] ring-1 ring-white/60 ${
                isPhone ? 'px-2 py-0.5 text-xs' : 'px-3 py-0.5 text-sm sm:text-base'
              }`}
            >
              {hudSnapshot.homeScore} <span className="text-slate-400 mx-0.5">-</span> {hudSnapshot.awayScore}
            </div>

            {/* Away Club Name + Crest + Accent Pill */}
            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-1">
                {hudSnapshot.awayRedCards > 0 && (
                  <span className="flex gap-0.5" title="Tarjetas rojas">
                    {Array.from({ length: hudSnapshot.awayRedCards }).map((_, idx) => (
                      <span key={idx} className="w-2 h-3 rounded-[1px] bg-rose-500 border border-black inline-block" />
                    ))}
                  </span>
                )}
                <span className={`${isPhone ? 'text-xs' : 'text-sm sm:text-base'} font-black text-white tracking-tight drop-shadow-sm`}>
                  {matchStateRef.current.awayClub.shortName}
                </span>
              </div>
              <ClubCrestSvg club={matchStateRef.current.awayClub} size={isPhone ? 20 : isTablet ? 25 : 28} />
              <span
                className={`${isPhone ? 'w-1 h-4' : 'w-1.5 h-6'} rounded-full shrink-0 shadow-sm`}
                style={{ backgroundColor: matchStateRef.current.awayClub.primaryColor }}
              />
            </div>

            {/* Match Clock & Half Module */}
            <div
              className={`border-l border-white/15 flex items-center gap-1 font-black text-white tabular-nums ${
                isPhone ? 'pl-2 ml-0.5 text-xs' : 'pl-3 ml-0.5 text-sm sm:text-base gap-1.5'
              }`}
            >
              <span className="text-[10px] font-black text-emerald-400 uppercase tracking-wider">
                {hudSnapshot.period === 1
                  ? '1ª'
                  : hudSnapshot.period === 2
                  ? '2ª'
                  : hudSnapshot.period === 3
                  ? 'PR1'
                  : hudSnapshot.period === 4
                  ? 'PR2'
                  : 'PEN'}
              </span>
              <span className="tracking-tight">
                {String(hudSnapshot.minute).padStart(2, '0')}:
                {String(hudSnapshot.second).padStart(2, '0')}
              </span>
              {hudSnapshot.inAddedTime && (
                <span className="px-1.5 py-0.5 rounded-md bg-emerald-400 text-slate-950 text-[10px] font-black">
                  +{Math.max(1, Math.round(hudSnapshot.addedTimeMin))}&apos;
                </span>
              )}
              {!isPhone && (
                liveWeatherUi === 'noche' ? (
                  <Moon className="w-3.5 h-3.5 text-sky-300" />
                ) : liveWeatherUi === 'lluvia' ? (
                  <CloudRain className="w-3.5 h-3.5 text-cyan-300" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-amber-300" />
                )
              )}
            </div>
          </div>

          {/* ACTIVE PLAYER GLASSMORPHISM CARD & LIVE STATS STRIP */}
          {!coachAutoUi && hudSnapshot.phase !== 'penalty_shootout' && (
            <div
              className={`absolute z-20 flex items-center gap-1.5 bg-slate-950/60 border border-emerald-400/35 rounded-xl backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_8px_24px_rgba(0,0,0,0.48)] ${
                isPhone
                  ? 'top-11 left-1.5 px-2.5 py-1 text-[10px]'
                  : 'top-16 left-3 px-3 py-1.5 text-[11px] gap-2'
              }`}
            >
              <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/35 font-black text-emerald-300 tabular-nums leading-none">
                #{hudSnapshot.controlledNum}
              </span>
              <span className="font-extrabold text-white tracking-tight truncate max-w-[95px] sm:max-w-none">
                {isPhone ? hudSnapshot.controlledName.split(' ')[0] : hudSnapshot.controlledName}
              </span>
              {hudSnapshot.controlledBooked && (
                <span className="w-2.5 h-3.5 rounded-[2px] bg-amber-400 border border-slate-900 inline-block" title="Tarjeta amarilla" />
              )}
              <div
                className={`${isPhone ? 'w-11' : 'w-16'} h-1.5 rounded-full bg-white/10 overflow-hidden ring-1 ring-white/15`}
                title={`Resistencia ${hudSnapshot.stamina}%`}
              >
                <div
                  className={`h-full transition-all duration-150 ${
                    hudSnapshot.stamina < 30
                      ? 'bg-gradient-to-r from-rose-600 to-rose-400'
                      : hudSnapshot.stamina < 55
                        ? 'bg-gradient-to-r from-amber-500 to-yellow-300'
                        : 'bg-gradient-to-r from-emerald-500 to-emerald-300'
                  }`}
                  style={{ width: `${hudSnapshot.stamina}%` }}
                />
              </div>
              {hudSnapshot.phase === 'playing' && !isPhone && (
                <span className="hidden md:inline-block pl-2 border-l border-white/15 text-[10px] font-bold text-slate-200/90 tabular-nums">
                  Pos {hudSnapshot.homePossPct}% · Rem {hudSnapshot.homeShots}-{hudSnapshot.awayShots}
                </span>
              )}
              {matchStateRef.current.subsUsed > 0 && !isPhone && (
                <span className="pl-2 border-l border-white/15 text-[10px] font-bold text-sky-300 tabular-nums">
                  Cambios {matchStateRef.current.subsUsed}/{matchStateRef.current.maxSubs}
                </span>
              )}
            </div>
          )}

          {/* LIVE BROADCAST COMMENTARY TICKER */}
          {hudSnapshot.lastCommentary && hudSnapshot.phase === 'playing' && !isPhone && (
            <div className="flex absolute top-[6.5rem] left-3 z-20 max-w-xs items-center gap-1.5 bg-slate-950/55 border border-white/12 rounded-xl px-3 py-1 text-[10.5px] text-slate-100 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_8px_20px_rgba(0,0,0,0.4)]">
              <Mic className="w-3 h-3 text-amber-400 shrink-0" />
              <span className="font-black text-amber-300 tabular-nums shrink-0">
                {hudSnapshot.lastCommentaryMin}&apos;
              </span>
              <span className="truncate">{hudSnapshot.lastCommentary}</span>
            </div>
          )}

          {/* TV BROADCAST CAMERA BADGE (Hidden during normal Pro 3D on phones so it never overlaps the minimap) */}
          {hudSnapshot.cameraMode !== 'broadcast' &&
            (!isPhone || hudSnapshot.cameraMode !== 'pro_3d') && (
            <div
              className={`absolute z-20 flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-950/60 border text-[10px] sm:text-[10.5px] font-extrabold tracking-wider shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_8px_24px_rgba(0,0,0,0.45)] backdrop-blur-xl pointer-events-none ${
                hudSnapshot.cameraMode === 'replay'
                  ? 'border-rose-400/50 text-rose-200'
                  : hudSnapshot.cameraMode === 'goalkeeper'
                  ? 'border-sky-400/50 text-sky-200'
                  : hudSnapshot.cameraMode === 'pro_3d'
                  ? 'border-emerald-400/45 text-emerald-200'
                  : 'border-amber-400/50 text-amber-200'
              } ${
                isPhone ? 'top-12 right-1.5' : 'top-16 right-3'
              }`}
            >
              {hudSnapshot.cameraMode === 'replay' && (
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              )}
              <span>
                {hudSnapshot.cameraMode === 'pro_3d'
                  ? 'CÁMARA PRO 3D'
                  : hudSnapshot.cameraMode === 'penalty'
                  ? 'PENALTI'
                  : hudSnapshot.cameraMode === 'free_kick'
                  ? 'TIRO LIBRE'
                  : hudSnapshot.cameraMode === 'goalkeeper'
                  ? 'PORTERO'
                  : 'REPETICIÓN'}
              </span>
            </div>
          )}

          {/* BROADCAST NARRATOR AUDIO CLIPS & DYNAMIC TENSION SUBTITLES */}
          <FutbolNarratorOverlay
            phase={hudSnapshot.phase}
            cameraMode={hudSnapshot.cameraMode}
            setPieceKind={hudSnapshot.setPieceKind}
            setPieceTeam={hudSnapshot.setPieceTeam}
            setPieceSeq={hudSnapshot.setPieceSeq}
            takerName={hudSnapshot.setPieceTakerName}
            gkName={hudSnapshot.setPieceGkName}
            kickingClubShort={hudSnapshot.setPieceKickingClub}
            defendingClubShort={hudSnapshot.setPieceDefendingClub}
            distanceMeters={hudSnapshot.setPieceDistM}
            shootoutRound={hudSnapshot.shootout?.round ?? null}
            shootoutTurnTeam={hudSnapshot.shootout?.turnTeam ?? null}
            shootoutKickPhase={hudSnapshot.shootout?.kickPhase ?? null}
            muted={muted}
            paused={matchPaused}
            medicalAlertVisible={Boolean(hudSnapshot.medicalAlert && hudSnapshot.phase !== 'fulltime')}
            isPhone={isPhone}
            isShortLandscape={isShortLandscape}
          />

          {/* ATENCIÓN MÉDICA GLASSMORPHISM CARD */}
          {hudSnapshot.medicalAlert && hudSnapshot.phase !== 'fulltime' && (
            <div className="absolute top-16 right-3 z-25 max-w-xs w-full sm:w-80 bg-slate-950/72 border border-rose-400/50 rounded-2xl p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_14px_34px_rgba(0,0,0,0.68)] backdrop-blur-xl space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-rose-500/90 text-white flex items-center justify-center shrink-0 shadow-sm">
                    <HeartPulse className="w-4 h-4" />
                  </span>
                  <span className="text-xs font-black tracking-wide text-rose-300 uppercase">
                    Atención Médica
                  </span>
                </div>
                <span className="text-[10.5px] font-bold text-slate-300 tabular-nums">
                  {hudSnapshot.medicalAlert.clubShortName} ·{' '}
                  {hudSnapshot.medicalAlert.severity === 'grave' ? 'Lesión Grave' : 'Lesión Moderada'}
                </span>
              </div>
              <div className="text-xs font-bold text-white">
                #{hudSnapshot.medicalAlert.playerNumber} {hudSnapshot.medicalAlert.playerName}
              </div>
              <div className="text-[11px] text-slate-300 leading-snug">
                {hudSnapshot.medicalAlert.injuryReason}
              </div>
              <div className="pt-1.5 border-t border-white/10 text-[11px] font-bold">
                {hudSnapshot.medicalAlert.replacementName ? (
                  <span className="text-emerald-400">
                    Cambio forzado: Entra #{hudSnapshot.medicalAlert.replacementNumber}{' '}
                    {hudSnapshot.medicalAlert.replacementName}
                  </span>
                ) : hudSnapshot.medicalAlert.exhaustedSubs ? (
                  <span className="text-amber-300">
                    Cambios agotados · Jugador retirado del campo
                  </span>
                ) : (
                  <span className="text-rose-300">Cambio médico obligatorio requerido</span>
                )}
              </div>
            </div>
          )}

          {/* NON-BLOCKING SET PIECE PROMPT BANNER (Positioned over upper stands / above crossbar) */}
          {hudSnapshot.phase === 'set_piece' &&
            hudSnapshot.setPiecePrompt &&
            !hudSnapshot.cinematicActive && (
              <div
                className={`absolute left-1/2 -translate-x-1/2 z-20 px-3.5 py-1.5 rounded-xl bg-slate-950/65 border border-amber-400/45 text-amber-100 font-black tracking-wide shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_10px_28px_rgba(0,0,0,0.55)] backdrop-blur-xl max-w-[92vw] truncate pointer-events-none ${
                  isPhone
                    ? 'top-[5.25rem] text-[10px]'
                    : 'top-14 text-[11px]'
                }`}
              >
                {hudSnapshot.setPiecePrompt}
              </div>
            )}

          {/* CINEMATIC SKIP CONTROL (Discreet frosted glass pill, quick return to gameplay) */}
          {hudSnapshot.cinematicActive &&
            hudSnapshot.cinematicSkippable &&
            !matchStateRef.current?.isOnlineMatch && (
              <button
                type="button"
                onClick={() => {
                  if (matchStateRef.current) {
                    skipMatchCinematic(matchStateRef.current);
                    setHudSnapshot((prev) => ({
                      ...prev,
                      cinematicActive: Boolean(matchStateRef.current?.cinematic),
                      cinematicType: matchStateRef.current?.cinematic?.type ?? null,
                      fulltimeCinematicDone: Boolean(matchStateRef.current?.fulltimeCinematicDone),
                    }));
                  }
                }}
                className={`absolute z-30 right-3 flex items-center gap-1.5 rounded-xl bg-slate-950/65 hover:bg-slate-900/80 border border-white/20 text-slate-100 font-black tracking-wide shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_10px_24px_rgba(0,0,0,0.55)] backdrop-blur-xl cursor-pointer transition active:scale-95 ${
                  isPhone
                    ? 'top-14 px-2.5 py-1.5 text-[10px]'
                    : 'bottom-[8%] px-3.5 py-2 text-xs'
                }`}
              >
                <span>
                  {hudSnapshot.cinematicType === 'fulltime' ? 'Ver Resumen' : 'Saltar'}
                </span>
                <span className="text-amber-400">▸▸</span>
              </button>
            )}

          {/* FREE KICK & PENALTY SPECIALIZED GLASSMORPHISM CONTROLS (Collapsible on Phones so it never blocks the virtual joystick) */}
          {!coachAutoUi &&
            (hudSnapshot.cameraMode === 'free_kick' || hudSnapshot.cameraMode === 'penalty') &&
            ((hudSnapshot.phase === 'set_piece' &&
              hudSnapshot.setPieceTeam === 'home' &&
              (hudSnapshot.setPieceKind === 'free_kick_direct' ||
                hudSnapshot.setPieceKind === 'free_kick_indirect' ||
                hudSnapshot.setPieceKind === 'penalty')) ||
              (hudSnapshot.phase === 'penalty_shootout' &&
                hudSnapshot.shootout?.kickPhase === 'aim' &&
                hudSnapshot.shootout.turnTeam === 'home')) && (
              isPhone && !mobileSetPiecePanelOpen ? (
                <button
                  type="button"
                  onClick={() => setMobileSetPiecePanelOpen(true)}
                  className="absolute top-[5.2rem] left-1.5 z-25 min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-950/65 border border-amber-400/50 text-amber-200 text-[11px] font-black shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_22px_rgba(0,0,0,0.5)] backdrop-blur-xl flex items-center gap-1.5 cursor-pointer active:scale-95"
                >
                  <Crosshair className="w-3.5 h-3.5 text-amber-400" />
                  <span>Curva / Pase</span>
                </button>
              ) : (
              <div
                className={`absolute z-25 flex flex-col gap-2 bg-slate-950/62 border border-white/15 rounded-2xl p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_16px_40px_rgba(0,0,0,0.58)] backdrop-blur-xl ${
                  isPhone
                    ? 'top-[5.2rem] left-1.5 w-44'
                    : !isDesktop || showDesktopTouchPad
                    ? 'top-24 left-3 w-52'
                    : 'bottom-16 left-3 w-56'
                }`}
              >
                {isPhone && (
                  <div className="flex items-center justify-between pb-1.5 border-b border-white/10">
                    <span className="text-[10px] font-black text-amber-300 tracking-wide">BALÓN PARADO</span>
                    <button
                      type="button"
                      onClick={() => setMobileSetPiecePanelOpen(false)}
                      className="p-0.5 rounded-md bg-white/10 hover:bg-white/20 text-slate-200 transition"
                      aria-label="Ocultar panel de balón parado"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                {hudSnapshot.cameraMode === 'free_kick' && (
                  <div className="flex flex-col gap-1.5 pb-2 border-b border-white/10">
                    <div className="flex items-center justify-between text-[9.5px] font-black text-sky-300 tracking-wider">
                      <span>OPCIÓN DE PASE</span>
                      {hudSnapshot.passTargetNum !== null && (
                        <span className="text-amber-300 truncate max-w-[100px] tabular-nums">
                          #{hudSnapshot.passTargetNum}{' '}
                          {hudSnapshot.passTargetName.trim().split(/\s+/).slice(-1)[0]}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      <button
                        onClick={() => {
                          virtualInputRef.current.passQueued = true;
                        }}
                        className="col-span-3 py-1.5 rounded-xl bg-gradient-to-b from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 active:scale-95 text-slate-950 text-[10.5px] font-black shadow-[0_4px_14px_rgba(251,191,36,0.3)] cursor-pointer select-none transition"
                        title="Pasar el balón al compañero resaltado [J / Espacio]"
                      >
                        Pasar [J]
                      </button>
                      <button
                        onClick={() => {
                          if (matchStateRef.current) {
                            cycleFreeKickPassTarget(matchStateRef.current);
                          }
                        }}
                        className="col-span-2 py-1.5 rounded-xl bg-white/10 hover:bg-sky-500/30 border border-white/15 text-sky-200 hover:text-white text-[9.5px] font-black cursor-pointer select-none transition active:scale-95"
                        title="Cambiar de compañero receptor [L]"
                      >
                        ↻ Otro
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between text-[10px] font-black text-amber-300 tracking-wider">
                  <span>EFECTO / CURVA</span>
                  <span className="tabular-nums text-white">
                    {hudSnapshot.cameraCurve === 0
                      ? '0%'
                      : `${hudSnapshot.cameraCurve > 0 ? '+' : ''}${Math.round(hudSnapshot.cameraCurve * 100)}%`}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-white/10 ring-1 ring-white/10 relative overflow-hidden">
                  <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-white/35" />
                  <div
                    className="absolute top-0 bottom-0 bg-gradient-to-r from-sky-400 to-cyan-300 transition-all duration-75"
                    style={{
                      left: hudSnapshot.cameraCurve < 0 ? `${50 + hudSnapshot.cameraCurve * 50}%` : '50%',
                      width: `${Math.abs(hudSnapshot.cameraCurve) * 50}%`,
                    }}
                  />
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    onPointerDown={() => {
                      virtualInputRef.current.curveDir = -1;
                    }}
                    onPointerUp={() => {
                      virtualInputRef.current.curveDir = 0;
                    }}
                    onPointerLeave={() => {
                      virtualInputRef.current.curveDir = 0;
                    }}
                    className="py-1.5 rounded-xl bg-white/10 hover:bg-sky-500/35 active:bg-sky-500/50 border border-white/12 text-white text-[10px] font-black cursor-pointer select-none transition"
                    title="Efecto hacia la izquierda [Q]"
                  >
                    ↶ Izq
                  </button>
                  <button
                    onClick={() => {
                      if (matchStateRef.current) matchStateRef.current.cameraCurve = 0;
                    }}
                    className="py-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-slate-200 text-[10px] font-bold cursor-pointer select-none transition"
                    title="Sin efecto"
                  >
                    Recto
                  </button>
                  <button
                    onPointerDown={() => {
                      virtualInputRef.current.curveDir = 1;
                    }}
                    onPointerUp={() => {
                      virtualInputRef.current.curveDir = 0;
                    }}
                    onPointerLeave={() => {
                      virtualInputRef.current.curveDir = 0;
                    }}
                    className="py-1.5 rounded-xl bg-white/10 hover:bg-sky-500/35 active:bg-sky-500/50 border border-white/12 text-white text-[10px] font-black cursor-pointer select-none transition"
                    title="Efecto hacia la derecha [R]"
                  >
                    Der ↷
                  </button>
                </div>
                {hudSnapshot.cameraMode === 'free_kick' && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      onPointerDown={() => {
                        virtualInputRef.current.cameraLateralDir = -1;
                      }}
                      onPointerUp={() => {
                        virtualInputRef.current.cameraLateralDir = 0;
                      }}
                      onPointerLeave={() => {
                        virtualInputRef.current.cameraLateralDir = 0;
                      }}
                      className="py-1.5 rounded-xl bg-white/6 hover:bg-white/15 border border-white/10 text-slate-200 text-[9.5px] font-bold cursor-pointer select-none transition"
                      title="Desplazar cámara a la izquierda"
                    >
                      ◄ Ángulo
                    </button>
                    <button
                      onPointerDown={() => {
                        virtualInputRef.current.cameraLateralDir = 1;
                      }}
                      onPointerUp={() => {
                        virtualInputRef.current.cameraLateralDir = 0;
                      }}
                      onPointerLeave={() => {
                        virtualInputRef.current.cameraLateralDir = 0;
                      }}
                      className="py-1.5 rounded-xl bg-white/6 hover:bg-white/15 border border-white/10 text-slate-200 text-[9.5px] font-bold cursor-pointer select-none transition"
                      title="Desplazar cámara a la derecha"
                    >
                      Ángulo ►
                    </button>
                  </div>
                )}
                {hudSnapshot.setPieceKind !== 'free_kick_indirect' && (
                  <button
                    onClick={() => {
                      if (matchStateRef.current) {
                        matchStateRef.current.showTrajectory = !matchStateRef.current.showTrajectory;
                      }
                    }}
                    className={`w-full py-1.5 rounded-xl text-[10px] font-black border cursor-pointer transition ${
                      hudSnapshot.showTrajectory
                        ? 'bg-emerald-500/20 border-emerald-400/55 text-emerald-200 shadow-[inset_0_1px_0_rgba(167,243,208,0.2)]'
                        : 'bg-white/5 border-white/12 text-slate-300 hover:bg-white/10'
                    }`}
                    title="Mostrar u ocultar línea de trayectoria [T]"
                  >
                    Trayectoria: {hudSnapshot.showTrajectory ? 'ON' : 'OFF'}
                  </button>
                )}
              </div>
              )
            )}

          {/* GOALKEEPER POV PENALTY DIVE CONTROLS (Glassmorphism bottom strip clear of penalty spot & kicker) */}
          {!coachAutoUi &&
            hudSnapshot.cameraMode === 'goalkeeper' &&
            ((hudSnapshot.phase === 'set_piece' &&
              hudSnapshot.setPieceKind === 'penalty' &&
              hudSnapshot.setPieceTeam === 'away') ||
              (hudSnapshot.phase === 'penalty_shootout' &&
                hudSnapshot.shootout?.kickPhase === 'aim' &&
                hudSnapshot.shootout.turnTeam === 'away')) && (
              <div
                className={`absolute left-1/2 -translate-x-1/2 z-25 flex items-center gap-1.5 bg-slate-950/65 border border-sky-400/45 rounded-2xl p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_14px_34px_rgba(0,0,0,0.6)] backdrop-blur-xl ${
                  isShortLandscape ? 'bottom-2' : isPhone ? 'bottom-36' : 'bottom-4'
                }`}
              >
                <button
                  onClick={() => {
                    virtualInputRef.current.diveChoiceQueued = -1;
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-[11px] font-black cursor-pointer transition whitespace-nowrap ${
                    hudSnapshot.gkDiveChoice === -1
                      ? 'bg-emerald-400 text-slate-950 shadow-[0_4px_14px_rgba(52,211,153,0.35)]'
                      : 'bg-white/10 text-sky-200 hover:bg-sky-500/35 hover:text-white border border-white/10'
                  }`}
                  title="Lanzarse a la izquierda [Q / 1]"
                >
                  ◄ Izquierda
                </button>
                <button
                  onClick={() => {
                    virtualInputRef.current.diveChoiceQueued = 0;
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-[11px] font-black cursor-pointer transition whitespace-nowrap ${
                    hudSnapshot.gkDiveChoice === 0
                      ? 'bg-emerald-400 text-slate-950 shadow-[0_4px_14px_rgba(52,211,153,0.35)]'
                      : 'bg-white/10 text-slate-200 hover:bg-white/20 border border-white/10'
                  }`}
                  title="Permanecer en el centro [2]"
                >
                  ● Centro
                </button>
                <button
                  onClick={() => {
                    virtualInputRef.current.diveChoiceQueued = 1;
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-[11px] font-black cursor-pointer transition whitespace-nowrap ${
                    hudSnapshot.gkDiveChoice === 1
                      ? 'bg-emerald-400 text-slate-950 shadow-[0_4px_14px_rgba(52,211,153,0.35)]'
                      : 'bg-white/10 text-sky-200 hover:bg-sky-500/35 hover:text-white border border-white/10'
                  }`}
                  title="Lanzarse a la derecha [R / 3]"
                >
                  Derecha ►
                </button>
              </div>
            )}

          {/* PENALTY SHOOTOUT LIVE GLASSMORPHISM BROADCAST BOARD (Compact over stands so goal & ball stay clear) */}
          {hudSnapshot.phase === 'penalty_shootout' && hudSnapshot.shootout && (
            <div className="absolute top-12 sm:top-14 left-1/2 -translate-x-1/2 z-25 bg-slate-950/65 border border-amber-400/45 rounded-2xl px-3.5 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_14px_34px_rgba(0,0,0,0.6)] backdrop-blur-xl space-y-1.5 min-w-[260px] max-w-[92vw]">
              <div className="flex items-center justify-between text-[10.5px] font-black text-amber-300 uppercase tracking-wider gap-3">
                <span>
                  Tanda de Penaltis {hudSnapshot.shootout.suddenDeath ? '• Muerte Súbita' : `• Ronda ${hudSnapshot.shootout.round}/5`}
                </span>
                <span className="text-white tabular-nums">
                  {hudSnapshot.shootout.homeScore} - {hudSnapshot.shootout.awayScore}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="flex items-center justify-between bg-white/8 border border-white/10 rounded-lg px-2 py-0.5">
                  <span className="font-black text-white">{matchStateRef.current.homeClub.shortName}</span>
                  <div className="flex gap-1">
                    {Array.from({ length: Math.max(5, hudSnapshot.shootout.homeKicks.length) }).map((_, idx) => {
                      const res = hudSnapshot.shootout!.homeKicks[idx];
                      return (
                        <span
                          key={idx}
                          className={`w-2.5 h-2.5 rounded-full border border-white/25 ${
                            res === 'goal' ? 'bg-emerald-400' : res === 'miss' ? 'bg-rose-500' : 'bg-slate-800/80'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
                <div className="flex items-center justify-between bg-white/8 border border-white/10 rounded-lg px-2 py-0.5">
                  <span className="font-black text-white">{matchStateRef.current.awayClub.shortName}</span>
                  <div className="flex gap-1">
                    {Array.from({ length: Math.max(5, hudSnapshot.shootout.awayKicks.length) }).map((_, idx) => {
                      const res = hudSnapshot.shootout!.awayKicks[idx];
                      return (
                        <span
                          key={idx}
                          className={`w-2.5 h-2.5 rounded-full border border-white/25 ${
                            res === 'goal' ? 'bg-emerald-400' : res === 'miss' ? 'bg-rose-500' : 'bg-slate-800/80'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="text-center text-[10.5px] font-bold text-sky-200">
                {hudSnapshot.shootout.kickPhase === 'aim'
                  ? hudSnapshot.shootout.turnTeam === 'home' && !coachAutoUi
                    ? `Lanza ${hudSnapshot.shootout.shooterName.split(' ')[0]} · Apunta ◄/► ▲/▼ · [Q/R] Curva · [Tiro]`
                    : `Lanza ${hudSnapshot.shootout.shooterName.split(' ')[0]} (${matchStateRef.current.awayClub.shortName}) · Mueve ◄/► y elige estirada`
                  : hudSnapshot.shootout.lastOutcomeText || '¡Remate en camino!'}
              </div>
            </div>
          )}

          {/* MANAGER LIVE TACTICAL BAR (Desktop & Tablet top-center; on Phones moved inside Tools sheet to avoid overlapping the pitch) */}
          {matchContext === 'manager' && !isPhone && (
            <div className="absolute z-20 flex items-center top-3 left-1/2 -translate-x-1/2 px-2.5 py-1.5 gap-1.5 bg-slate-950/65 border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_10px_28px_rgba(0,0,0,0.5)] rounded-2xl backdrop-blur-xl">
              <button
                onClick={() => {
                  const next = !coachAutoUi;
                  setCoachAutoUi(next);
                  if (matchStateRef.current) matchStateRef.current.coachAutoMode = next;
                }}
                className={`rounded-xl font-bold cursor-pointer whitespace-nowrap px-2.5 py-1 text-[11px] transition ${
                  coachAutoUi
                    ? 'bg-sky-500 text-white shadow-sm'
                    : 'bg-white/10 text-slate-200 hover:bg-white/15 border border-white/10'
                }`}
              >
                {coachAutoUi ? 'DT: IA' : 'Directo'}
              </button>
              {(['contraataque', 'equilibrado', 'ofensivo', 'presion'] as TacticStyle[]).map(
                (tac) => (
                  <button
                    key={tac}
                    onClick={() => {
                      setHomeTacticUi(tac);
                      if (matchStateRef.current) matchStateRef.current.homeTactic = tac;
                    }}
                    className={`rounded-xl font-bold cursor-pointer whitespace-nowrap px-2.5 py-1 text-[10.5px] transition ${
                      homeTacticUi === tac
                        ? 'bg-emerald-400 text-slate-950 shadow-sm'
                        : 'bg-white/6 text-slate-300 hover:text-white hover:bg-white/12'
                    }`}
                  >
                    {TACTIC_META[tac].label}
                  </button>
                )
              )}
            </div>
          )}

          {/* TOP-RIGHT GLASSMORPHISM ACTION BUTTONS (Phones: only 2 clean non-overlapping buttons [Pause + Tools Sheet]; Tablet/Desktop: full bar) */}
          {isPhone ? (
            <div className="absolute top-1.5 right-1.5 z-20 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMatchPaused((p) => !p)}
                className="w-10 h-10 rounded-xl bg-slate-950/65 border border-white/20 text-white flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_20px_rgba(0,0,0,0.48)] backdrop-blur-xl cursor-pointer active:scale-95 transition"
                title="Pausar"
                aria-label="Pausar partido"
              >
                {matchPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setMobileToolsOpen(true)}
                className="h-10 px-2.5 rounded-xl bg-slate-950/65 border border-sky-400/40 text-sky-200 flex items-center gap-1 text-[11px] font-extrabold shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_20px_rgba(0,0,0,0.48)] backdrop-blur-xl cursor-pointer active:scale-95 transition"
                title="Cámara, Táctica, Repetición y Opciones"
              >
                <Settings className="w-4 h-4" />
                <span>Info</span>
              </button>
            </div>
          ) : (
            <div className="absolute z-20 flex items-center top-3 right-3 gap-2">
              {isDesktop && (
                <button
                  onClick={() => setShowDesktopTouchPad((v) => !v)}
                  className={`h-10 px-3 rounded-xl border flex items-center gap-1.5 text-[11px] font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_22px_rgba(0,0,0,0.45)] backdrop-blur-xl cursor-pointer transition ${
                    showDesktopTouchPad
                      ? 'bg-emerald-400/90 text-slate-950 border-emerald-200'
                      : 'bg-slate-950/60 text-slate-100 border-white/15 hover:bg-slate-900/75'
                  }`}
                  title="Mostrar u ocultar joystick y botones táctiles en pantalla"
                >
                  <Gamepad2 className="w-4 h-4" />
                  <span>{showDesktopTouchPad ? 'Pad ON' : 'Pad Táctil'}</span>
                </button>
              )}

              <button
                onClick={() => {
                  const st = matchStateRef.current;
                  if (!st) return;
                  const nextCam = togglePlayCamera(st);
                  showToast(
                    nextCam === 'pro_3d'
                      ? '🎥 Cámara Pro 3D activada'
                      : '📺 Cámara TV Clásica activada'
                  );
                }}
                className="h-10 px-3 rounded-xl border flex items-center gap-1.5 text-[10.5px] font-extrabold shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_22px_rgba(0,0,0,0.45)] backdrop-blur-xl cursor-pointer transition active:scale-95 bg-slate-950/60 text-slate-100 border-white/15 hover:bg-slate-900/75"
                title="Cambiar cámara: Pro 3D / TV Clásica [V]"
              >
                <Eye className="w-4 h-4" />
                <span>
                  {hudSnapshot.cameraMode === 'pro_3d' ||
                  matchStateRef.current?.preferredPlayCamera === 'pro_3d'
                    ? '3D'
                    : 'TV'}
                </span>
              </button>

              <button
                onClick={() => {
                  const st = matchStateRef.current;
                  if (!st) return;
                  const started = triggerInstantReplay(st);
                  if (started) {
                    showToast('🎬 Reproduciendo repetición instantánea...');
                  }
                }}
                className={`w-10 h-10 rounded-xl border flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_22px_rgba(0,0,0,0.45)] backdrop-blur-xl cursor-pointer transition active:scale-95 ${
                  hudSnapshot.cameraMode === 'replay'
                    ? 'bg-rose-600/90 text-white border-rose-300 animate-pulse'
                    : 'bg-slate-950/60 text-sky-300 border-sky-400/35 hover:bg-slate-900/75'
                }`}
                title="Repetición Instantánea"
              >
                <Video className="w-5 h-5" />
              </button>

              <button
                onClick={() => setMatchSpeed((s) => (s === 1 ? 2 : 1))}
                className={`w-10 h-10 rounded-xl border flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_22px_rgba(0,0,0,0.45)] backdrop-blur-xl cursor-pointer transition active:scale-95 ${
                  matchSpeed === 2
                    ? 'bg-amber-400/90 text-slate-950 border-amber-200'
                    : 'bg-slate-950/60 text-amber-200 border-amber-400/35 hover:bg-slate-900/75'
                }`}
                title="Velocidad 1x / 2x"
              >
                <FastForward className="w-5 h-5" />
              </button>

              <button
                onClick={() => setMatchPaused((p) => !p)}
                className="w-10 h-10 rounded-xl bg-slate-950/60 hover:bg-slate-900/75 border border-white/15 text-white flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_22px_rgba(0,0,0,0.45)] backdrop-blur-xl cursor-pointer active:scale-95 transition"
                title="Pausar"
              >
                {matchPaused ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
              </button>

              <button
                onClick={() => {
                  setMatchPaused(true);
                  setShowMatchSettings(true);
                }}
                className="w-10 h-10 rounded-xl bg-slate-950/60 hover:bg-slate-900/75 border border-white/15 text-white flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_22px_rgba(0,0,0,0.45)] backdrop-blur-xl cursor-pointer active:scale-95 transition"
                title="Opciones del Partido"
              >
                <Settings className="w-5 h-5" />
              </button>
            </div>
          )}

          {/* LIVE MINIMAP RADAR (Toggleable on phones; positioned cleanly away from scoreboard & controls) */}
          {(hudSnapshot.cameraMode === 'broadcast' || hudSnapshot.cameraMode === 'pro_3d') &&
            (!isPhone || mobileMinimapVisible) && (
            <div
              className={`absolute z-20 rounded-2xl border border-emerald-400/35 ring-1 ring-white/10 bg-slate-950/50 backdrop-blur-md overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.15),0_12px_28px_rgba(0,0,0,0.58)] ${
                isPhone && !isLandscape
                  ? 'top-[3.1rem] right-1.5'
                  : isShortLandscape
                  ? 'bottom-2 left-1/2 -translate-x-1/2'
                  : 'bottom-3 left-1/2 -translate-x-1/2'
              }`}
            >
              <canvas
                ref={minimapCanvasRef}
                width={isPhone ? 96 : isTablet ? 148 : 168}
                height={isPhone ? 62 : isTablet ? 96 : 108}
                className="block"
              />
            </div>
          )}

          {/* MOBILE EXPANDABLE MATCH TOOLS & LIVE INFO SHEET (Camera, Replay, Speed, Minimap, Tactics & Match Stats) */}
          <ExpandableSheet
            open={isPhone && mobileToolsOpen}
            onClose={() => setMobileToolsOpen(false)}
            title={`${matchStateRef.current.homeClub.shortName} ${hudSnapshot.homeScore} - ${hudSnapshot.awayScore} ${matchStateRef.current.awayClub.shortName}`}
            subtitle={`Min ${hudSnapshot.minute}' · Posesión ${hudSnapshot.homePossPct}% · Remates ${hudSnapshot.homeShots}-${hudSnapshot.awayShots}`}
          >
            <div className="space-y-3">
              {/* Match Live Stats Strip */}
              <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="text-[10px] text-slate-400 font-bold">Posesión</div>
                  <div className="text-sm font-black text-emerald-300">{hudSnapshot.homePossPct}%</div>
                </div>
                <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="text-[10px] text-slate-400 font-bold">Remates</div>
                  <div className="text-sm font-black text-sky-300">
                    {hudSnapshot.homeShots} - {hudSnapshot.awayShots}
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="text-[10px] text-slate-400 font-bold">Cambios</div>
                  <div className="text-sm font-black text-amber-300">
                    {matchStateRef.current.subsUsed}/{matchStateRef.current.maxSubs}
                  </div>
                </div>
              </div>

              {/* Quick Match Controls Grid */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const st = matchStateRef.current;
                    if (!st) return;
                    const nextCam = togglePlayCamera(st);
                    showToast(nextCam === 'pro_3d' ? '🎥 Cámara Pro 3D' : '📺 Cámara TV');
                    setMobileToolsOpen(false);
                  }}
                  className="min-h-[44px] px-3 rounded-xl bg-slate-900 border border-emerald-400/50 text-emerald-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                  <span>
                    Cámara:{' '}
                    {hudSnapshot.cameraMode === 'pro_3d' ||
                    matchStateRef.current?.preferredPlayCamera === 'pro_3d'
                      ? 'Pro 3D'
                      : 'TV'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const st = matchStateRef.current;
                    if (st && triggerInstantReplay(st)) {
                      showToast('🎬 Repetición instantánea');
                    }
                    setMobileToolsOpen(false);
                  }}
                  className="min-h-[44px] px-3 rounded-xl bg-slate-900 border border-sky-400/50 text-sky-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Video className="w-4 h-4" />
                  <span>Repetición</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMatchSpeed((s) => (s === 1 ? 2 : 1))}
                  className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
                    matchSpeed === 2
                      ? 'bg-amber-400 text-slate-950 border-amber-200'
                      : 'bg-slate-900 text-amber-200 border-amber-400/40'
                  }`}
                >
                  <FastForward className="w-4 h-4" />
                  <span>Velocidad {matchSpeed}x</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMobileMinimapVisible((v) => !v)}
                  className="min-h-[44px] px-3 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MapPin className="w-4 h-4 text-emerald-400" />
                  <span>Minimapa: {mobileMinimapVisible ? 'ON' : 'OFF'}</span>
                </button>

                {onToggleFullscreen && (
                  <button
                    type="button"
                    onClick={() => {
                      onToggleFullscreen();
                      setMobileToolsOpen(false);
                    }}
                    className="min-h-[44px] px-3 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                    <span>{isFullscreen ? 'Salir Pantalla' : 'Pantalla Completa'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setMobileToolsOpen(false);
                    setMatchPaused(true);
                    setShowMatchSettings(true);
                  }}
                  className="min-h-[44px] px-3 rounded-xl bg-blue-600/25 border border-blue-400/50 text-blue-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Settings className="w-4 h-4" />
                  <span>Cambios y Ajustes</span>
                </button>
              </div>

              {/* Manager Mode Tactics inside Sheet on Mobile */}
              {matchContext === 'manager' && (
                <div className="pt-2 border-t border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black text-amber-300 uppercase">Dirección Técnica</span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = !coachAutoUi;
                        setCoachAutoUi(next);
                        if (matchStateRef.current) matchStateRef.current.coachAutoMode = next;
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        coachAutoUi ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {coachAutoUi ? 'DT: IA Activa' : 'Control Directo'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['contraataque', 'equilibrado', 'ofensivo', 'presion'] as TacticStyle[]).map((tac) => (
                      <button
                        key={tac}
                        type="button"
                        onClick={() => {
                          setHomeTacticUi(tac);
                          if (matchStateRef.current) matchStateRef.current.homeTactic = tac;
                        }}
                        className={`min-h-[40px] px-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                          homeTacticUi === tac
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-slate-900 text-slate-300 border border-slate-800'
                        }`}
                      >
                        {TACTIC_META[tac].label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {hudSnapshot.lastCommentary && (
                <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-start gap-2 text-[11px] text-slate-300">
                  <Mic className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-amber-400">{hudSnapshot.lastCommentaryMin}&apos;</strong>{' '}
                    {hudSnapshot.lastCommentary}
                  </span>
                </div>
              )}
            </div>
          </ExpandableSheet>

          {/* DESKTOP GLASSMORPHISM KEYBOARD LEGEND & POWER METER (When Touch Pad is hidden on PC/Laptop) */}
          {isDesktop && !showDesktopTouchPad && (
            <>
              <div className="absolute bottom-3 left-3 z-20 px-3.5 py-2 rounded-2xl bg-slate-950/60 border border-white/15 text-[11px] text-slate-200 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_12px_28px_rgba(0,0,0,0.52)] flex items-center gap-2.5">
                {hudSnapshot.cameraMode === 'goalkeeper' ? (
                  <>
                    <span className="flex items-center gap-1.5">
                      <kbd className="px-1.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-[10px] font-black text-sky-300">A / D · ◄/►</kbd>
                      <span>Mover Portero</span>
                    </span>
                    <span className="text-white/20">·</span>
                    <span className="flex items-center gap-1.5">
                      <kbd className="px-1.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-[10px] font-black text-emerald-300">1 / Q</kbd>
                      <span>Izquierda</span>
                    </span>
                    <span className="text-white/20">·</span>
                    <span className="flex items-center gap-1.5">
                      <kbd className="px-1.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-[10px] font-black text-amber-300">2</kbd>
                      <span>Centro</span>
                    </span>
                    <span className="text-white/20">·</span>
                    <span className="flex items-center gap-1.5">
                      <kbd className="px-1.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-[10px] font-black text-emerald-300">3 / R</kbd>
                      <span>Derecha</span>
                    </span>
                  </>
                ) : hudSnapshot.cameraMode === 'free_kick' || hudSnapshot.cameraMode === 'penalty' ? (
                  <>
                    <span className="flex items-center gap-1.5">
                      <kbd className="px-1.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-[10px] font-black text-emerald-300">WASD / Flechas</kbd>
                      <span>Apuntar</span>
                    </span>
                    <span className="text-white/20">·</span>
                    <span className="flex items-center gap-1.5">
                      <kbd className="px-1.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-[10px] font-black text-sky-300">K</kbd>
                      <span>Cargar / Disparar</span>
                    </span>
                    <span className="text-white/20">·</span>
                    <span className="flex items-center gap-1.5">
                      <kbd className="px-1.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-[10px] font-black text-amber-300">Q / R</kbd>
                      <span>Curva</span>
                    </span>
                    <span className="text-white/20">·</span>
                    <span className="flex items-center gap-1.5">
                      <kbd className="px-1.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-[10px] font-black text-emerald-300">T</kbd>
                      <span>Trayectoria</span>
                    </span>
                    {hudSnapshot.cameraMode === 'free_kick' && (
                      <>
                        <span className="text-white/20">·</span>
                        <span className="flex items-center gap-1.5">
                          <kbd className="px-1.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-[10px] font-black text-amber-300">J / Espacio</kbd>
                          <span>Pasar</span>
                        </span>
                        <span className="text-white/20">·</span>
                        <span className="flex items-center gap-1.5">
                          <kbd className="px-1.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-[10px] font-black text-sky-300">L</kbd>
                          <span>Receptor</span>
                        </span>
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <span className="flex items-center gap-1.5">
                      <kbd className="px-1.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-[10px] font-black text-emerald-300">WASD / Flechas</kbd>
                      <span>Mover</span>
                    </span>
                    <span className="text-white/20">·</span>
                    <span className="flex items-center gap-1.5">
                      <kbd className="px-1.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-[10px] font-black text-amber-300">J / Espacio</kbd>
                      <span>{hudSnapshot.hasBall ? 'Pase' : 'Cambiar'}</span>
                    </span>
                    <span className="text-white/20">·</span>
                    <span className="flex items-center gap-1.5">
                      <kbd className="px-1.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-[10px] font-black text-sky-300">K</kbd>
                      <span>Tiro</span>
                    </span>
                    <span className="text-white/20">·</span>
                    <span className="flex items-center gap-1.5">
                      <kbd className="px-1.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-[10px] font-black text-rose-300">L</kbd>
                      <span>{hudSnapshot.hasBall ? 'Regate' : 'Entrada'}</span>
                    </span>
                    <span className="text-white/20">·</span>
                    <span className="flex items-center gap-1.5">
                      <kbd className="px-1.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-[10px] font-black text-emerald-300">Shift</kbd>
                      <span>Sprint</span>
                    </span>
                    <span className="text-white/20">·</span>
                    <span className="flex items-center gap-1.5">
                      <kbd className="px-1.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-[10px] font-black text-sky-300">V</kbd>
                      <span>Cámara</span>
                    </span>
                  </>
                )}
              </div>

              {hudSnapshot.shootCharge > 0.04 && (
                <div className="absolute bottom-4 right-4 z-20 w-36 bg-slate-950/65 border border-white/15 rounded-2xl px-3 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_12px_28px_rgba(0,0,0,0.55)] backdrop-blur-xl pointer-events-none">
                  <div className="flex items-center justify-between text-[10px] font-black tracking-wider text-slate-200 mb-1.5 tabular-nums">
                    <span>POTENCIA</span>
                    <span>{Math.round(hudSnapshot.shootCharge * 100)}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-white/10 ring-1 ring-white/10 overflow-hidden">
                    <div
                      className={`h-full transition-[width] duration-75 ${
                        hudSnapshot.shootCharge > 0.78
                          ? 'bg-gradient-to-r from-rose-500 to-red-400'
                          : hudSnapshot.shootCharge > 0.45
                            ? 'bg-gradient-to-r from-amber-500 to-yellow-300'
                            : 'bg-gradient-to-r from-emerald-500 to-emerald-300'
                      }`}
                      style={{ width: `${Math.min(100, Math.round(hudSnapshot.shootCharge * 100))}%` }}
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {/* TOUCH VIRTUAL JOYSTICK + 4 SPHERICAL ACTION BUTTONS (Multi-touch pointer capture, haptics) */}
          {(!isDesktop || showDesktopTouchPad) && (
            <>
              {/* BOTTOM-LEFT VIRTUAL JOYSTICK / D-PAD */}
              <div
                className={`absolute z-20 rounded-full bg-[radial-gradient(circle,rgba(15,23,42,0.52)_0%,rgba(2,6,23,0.78)_100%)] border-2 ring-2 ring-black/45 flex items-center justify-center touch-none select-none cursor-grab active:cursor-grabbing shadow-[0_10px_24px_rgba(0,0,0,0.65)] transition-colors ${
                  joyActive
                    ? 'border-sky-300'
                    : 'border-slate-200/80'
                } ${
                  isShortLandscape
                    ? 'bottom-2 left-[max(0.65rem,env(safe-area-inset-left))] w-26 h-26'
                    : isPhone
                    ? 'bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] w-34 h-34'
                    : 'bottom-4 left-4 w-28 h-28 backdrop-blur-xs'
                }`}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  const rect = e.currentTarget.getBoundingClientRect();
                  joyDragRef.current = {
                    active: true,
                    pointerId: e.pointerId,
                    centerX: rect.left + rect.width / 2,
                    centerY: rect.top + rect.height / 2,
                  };
                  setJoyActive(true);
                  updateJoystickFromPointer(e.clientX, e.clientY);
                }}
                onPointerMove={(e) => {
                  if (joyDragRef.current.pointerId === e.pointerId) {
                    updateJoystickFromPointer(e.clientX, e.clientY);
                  }
                }}
                onPointerUp={(e) => {
                  if (joyDragRef.current.pointerId === e.pointerId || joyDragRef.current.pointerId === null) {
                    joyDragRef.current.active = false;
                    joyDragRef.current.pointerId = null;
                    virtualInputRef.current.joyX = 0;
                    virtualInputRef.current.joyY = 0;
                    setJoyActive(false);
                    setJoyKnob({ x: 0, y: 0 });
                  }
                }}
                onPointerCancel={() => {
                  joyDragRef.current.active = false;
                  joyDragRef.current.pointerId = null;
                  virtualInputRef.current.joyX = 0;
                  virtualInputRef.current.joyY = 0;
                  setJoyActive(false);
                  setJoyKnob({ x: 0, y: 0 });
                }}
              >
                <span className="absolute top-2 text-[10px] text-white/90 drop-shadow pointer-events-none">▲</span>
                <span className="absolute bottom-2 text-[10px] text-white/90 drop-shadow pointer-events-none">▼</span>
                <span className="absolute left-2 text-[10px] text-white/90 drop-shadow pointer-events-none">◄</span>
                <span className="absolute right-2 text-[10px] text-white/90 drop-shadow pointer-events-none">►</span>

                <div
                  className={`${
                    isShortLandscape ? 'w-10 h-10' : isPhone ? 'w-13 h-13' : 'w-11 h-11'
                  } rounded-full border-2 shadow-[0_3px_10px_rgba(0,0,0,0.7)] pointer-events-none bg-[radial-gradient(circle_at_35%_30%,#f8fafc,#94a3b8_72%,#475569)] border-slate-600`}
                  style={{
                    transform: `translate3d(${joyKnob.x}px, ${joyKnob.y}px, 0)`,
                  }}
                />
              </div>

              {/* BOTTOM-RIGHT 4 GLOSSY SPHERICAL ACTION BUTTONS */}
              <div
                className={`absolute z-20 pointer-events-auto touch-none select-none ${
                  isShortLandscape
                    ? 'bottom-2 right-[max(0.65rem,env(safe-area-inset-right))] w-44 h-36 scale-90 origin-bottom-right'
                    : isPhone
                    ? 'bottom-[max(0.75rem,env(safe-area-inset-bottom))] right-[max(0.75rem,env(safe-area-inset-right))] w-48 h-44'
                    : 'bottom-4 right-4 w-52 h-44'
                }`}
              >
                {/* Pase / Cambiar — Golden Amber Sphere */}
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    virtualInputRef.current.passQueued = true;
                    triggerTouchHaptic(10);
                  }}
                  className="absolute left-2.5 top-2 w-16 h-16 sm:w-17 sm:h-17 rounded-full bg-[radial-gradient(circle_at_32%_28%,#fde047,#ca8a04_68%,#422006)] border-2 border-amber-200 ring-2 ring-black/50 shadow-[0_8px_18px_rgba(0,0,0,0.7)] flex flex-col items-center justify-center text-white active:scale-92 cursor-pointer transition-transform touch-none select-none"
                  title="Pase / Cambiar jugador [J]"
                >
                  <PassActionSvg />
                  <span className="text-[10.5px] font-black leading-none mt-0.5 drop-shadow">
                    {hudSnapshot.hasBall ||
                    (hudSnapshot.phase === 'set_piece' && hudSnapshot.setPieceTeam === 'home')
                      ? 'Pase'
                      : 'Cambiar'}
                  </span>
                </button>

                {/* LIVE SHOT POWER METER (Appears while charging a shot, free kick, or penalty) */}
                {hudSnapshot.shootCharge > 0.04 && (
                  <div className="absolute right-0 -top-9 w-24 bg-slate-950/90 border border-slate-600/80 rounded-lg px-2 py-1 shadow-lg pointer-events-none">
                    <div className="flex items-center justify-between text-[9.5px] font-black tracking-wide text-slate-200 mb-0.5 tabular-nums">
                      <span>POTENCIA</span>
                      <span>{Math.round(hudSnapshot.shootCharge * 100)}%</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full transition-[width] duration-75 ${
                          hudSnapshot.shootCharge > 0.78
                            ? 'bg-rose-500'
                            : hudSnapshot.shootCharge > 0.45
                              ? 'bg-amber-400'
                              : 'bg-emerald-400'
                        }`}
                        style={{ width: `${Math.min(100, Math.round(hudSnapshot.shootCharge * 100))}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Tiro — Royal Sky Blue Sphere */}
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    virtualInputRef.current.shootHeld = true;
                  }}
                  onPointerUp={(e) => {
                    e.preventDefault();
                    if (virtualInputRef.current.shootHeld) {
                      virtualInputRef.current.shootHeld = false;
                      virtualInputRef.current.shootReleased = true;
                      triggerTouchHaptic(18);
                    }
                  }}
                  onPointerCancel={() => {
                    if (virtualInputRef.current.shootHeld) {
                      virtualInputRef.current.shootHeld = false;
                      virtualInputRef.current.shootReleased = true;
                    }
                  }}
                  className="absolute right-1 top-0 w-16 h-16 sm:w-17 sm:h-17 rounded-full bg-[radial-gradient(circle_at_32%_28%,#60a5fa,#1d4ed8_68%,#172554)] border-2 border-sky-200 ring-2 ring-black/50 shadow-[0_8px_18px_rgba(0,0,0,0.7)] flex flex-col items-center justify-center text-white active:scale-92 cursor-pointer transition-transform touch-none select-none"
                  title="Tiro con potencia [K]"
                >
                  <ShootActionSvg />
                  <span className="text-[10.5px] font-black leading-none mt-0.5 drop-shadow">
                    Tiro
                  </span>
                </button>

                {/* Entrada — Crimson Red Sphere */}
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    virtualInputRef.current.tackleQueued = true;
                    triggerTouchHaptic(14);
                  }}
                  className="absolute left-0 bottom-1 w-16 h-16 sm:w-17 sm:h-17 rounded-full bg-[radial-gradient(circle_at_32%_28%,#f87171,#b91c1c_68%,#450a0a)] border-2 border-rose-200 ring-2 ring-black/50 shadow-[0_8px_18px_rgba(0,0,0,0.7)] flex flex-col items-center justify-center text-white active:scale-92 cursor-pointer transition-transform touch-none select-none"
                  title="Entrada / Regate [L]"
                >
                  <TackleActionSvg />
                  <span className="text-[10.5px] font-black leading-none mt-0.5 drop-shadow">
                    {hudSnapshot.hasBall ? 'Regate' : 'Entrada'}
                  </span>
                </button>

                {/* Sprint — Vivid Emerald Sphere */}
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    virtualInputRef.current.sprint = true;
                  }}
                  onPointerUp={(e) => {
                    e.preventDefault();
                    virtualInputRef.current.sprint = false;
                  }}
                  onPointerCancel={() => {
                    virtualInputRef.current.sprint = false;
                  }}
                  className="absolute right-0 bottom-0 w-20 h-20 sm:w-21 sm:h-21 rounded-full bg-[radial-gradient(circle_at_32%_28%,#4ade80,#15803d_68%,#052e16)] border-2 border-emerald-200 ring-2 ring-black/50 shadow-[0_10px_22px_rgba(0,0,0,0.75)] flex flex-col items-center justify-center text-white active:scale-92 cursor-pointer transition-transform touch-none select-none"
                  title="Sprint [Shift]"
                >
                  <SprintActionSvg />
                  <span className="text-xs font-black leading-none mt-0.5 drop-shadow">
                    Sprint
                  </span>
                </button>
              </div>
            </>
          )}

          {/* PAUSE / SETTINGS MODAL (Weather + Live Substitutions + Official Rules) */}
          {(matchPaused || showMatchSettings) &&
            hudSnapshot.phase !== 'fulltime' &&
            (hudSnapshot.phase !== 'halftime' || showMatchSettings) &&
            hudSnapshot.phase !== 'extratime_break' && (() => {
            const mState = matchStateRef.current!;
            const starters = mState.homeClub.roster.slice(1, 11);
            const bench = mState.homeClub.roster.slice(11);
            const canSub = !mState.lockToPlayerId && mState.subsUsed < mState.maxSubs && bench.length > 0;

            return (
              <div className="absolute inset-0 z-30 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-xl w-full p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div>
                      <h3 className="text-base font-black text-white">Pausa y Pizarra en Vivo</h3>
                      <p className="text-[11px] text-slate-400 tabular-nums">
                        Minuto {String(hudSnapshot.minute).padStart(2, '0')}:
                        {String(hudSnapshot.second).padStart(2, '0')} · Cambios {mState.subsUsed}/{mState.maxSubs}
                      </p>
                    </div>
                    <span className="text-sm font-black text-amber-400 tabular-nums">
                      {mState.homeClub.shortName} {hudSnapshot.homeScore} - {hudSnapshot.awayScore}{' '}
                      {mState.awayClub.shortName}
                    </span>
                  </div>

                  {/* Live Weather Switcher */}
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-xl p-3">
                    <span className="text-xs font-bold text-slate-300">Clima del Estadio</span>
                    <div className="flex gap-1.5">
                      {(
                        [
                          { id: 'soleado', label: 'Día', icon: Sun },
                          { id: 'atardecer', label: 'Atardecer', icon: Sunset },
                          { id: 'noche', label: 'Noche', icon: Moon },
                          { id: 'lluvia', label: 'Lluvia', icon: CloudRain },
                        ] as const
                      ).map((w) => (
                        <button
                          key={w.id}
                          onClick={() => {
                            mState.weather = w.id;
                            setLiveWeatherUi(w.id);
                            setSelectedWeather(w.id);
                          }}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${
                            liveWeatherUi === w.id
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-slate-900 text-slate-300 border border-slate-800'
                          }`}
                        >
                          <w.icon className="w-3.5 h-3.5" />
                          <span>{w.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Mobile / Graphics Performance Mode */}
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-xl p-3">
                    <div>
                      <span className="text-xs font-bold text-slate-300 block">Gráficos / Fluidez Móvil</span>
                      <span className="text-[10px] text-slate-500">
                        Optimiza público, efectos y resolución para 60 FPS en teléfono
                      </span>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => setMobilePerfMode(true)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                          mobilePerfMode
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-slate-900 text-slate-300 border border-slate-800'
                        }`}
                      >
                        Fluido (Móvil)
                      </button>
                      <button
                        onClick={() => setMobilePerfMode(false)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                          !mobilePerfMode
                            ? 'bg-sky-500 text-slate-950'
                            : 'bg-slate-900 text-slate-300 border border-slate-800'
                        }`}
                      >
                        Ultra HD
                      </button>
                    </div>
                  </div>

                  {/* In-Match Substitutions */}
                  {!mState.lockToPlayerId && (
                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-sky-400 uppercase tracking-wide">
                          Cambios Tácticos ({mState.maxSubs - mState.subsUsed} restantes · Sin reingreso)
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {liveSubStarterIdx === null
                            ? '1. Elige un titular saliente'
                            : '2. Elige un suplente para entrar'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                          <div className="text-[10px] font-bold text-slate-500 uppercase">En Campo</div>
                          {starters.map((p, idx) => {
                            const slotIdx = idx + 1;
                            const actor = mState.actors.find(
                              (a) => a.team === 'home' && a.slotIndex === slotIdx
                            );
                            const stamina = actor ? Math.round(actor.stamina) : p.stamina;
                            const isSentOff = Boolean(actor?.sentOff);
                            const selected = liveSubStarterIdx === slotIdx;
                            return (
                              <button
                                key={`${p.id}-${slotIdx}`}
                                disabled={!canSub || isSentOff}
                                onClick={() =>
                                  setLiveSubStarterIdx(selected ? null : slotIdx)
                                }
                                className={`w-full px-2.5 py-1.5 rounded-lg border text-left flex items-center justify-between text-[11px] cursor-pointer disabled:opacity-45 ${
                                  selected
                                    ? 'bg-amber-950/60 border-amber-400 text-white'
                                    : 'bg-slate-900 border-slate-800 text-slate-200 hover:border-slate-600'
                                }`}
                              >
                                <span className="truncate font-bold">
                                  #{p.number} {p.name.split(' ')[0]} ({p.pos})
                                </span>
                                {isSentOff ? (
                                  <span className="text-[10px] font-black text-rose-400">EXPULSADO 🟥</span>
                                ) : (
                                  <span
                                    className={`font-black tabular-nums ${
                                      stamina < 55 ? 'text-rose-400' : 'text-emerald-400'
                                    }`}
                                  >
                                    {stamina}%
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>

                        <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                          <div className="text-[10px] font-bold text-slate-500 uppercase">Banquillo</div>
                          {bench.map((p, bIdx) => {
                            const alreadyOut = mState.substitutedOutIds.includes(p.id);
                            return (
                              <button
                                key={`${p.id}-${bIdx}`}
                                disabled={!canSub || liveSubStarterIdx === null || alreadyOut}
                                onClick={() => {
                                  if (liveSubStarterIdx === null) return;
                                  if (substituteHomePlayer(mState, liveSubStarterIdx, bIdx)) {
                                    futbolAudio.playWhistle('kickoff');
                                    setLiveSubStarterIdx(null);
                                    setSubUiTick((t) => t + 1);
                                  }
                                }}
                                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-emerald-400 disabled:opacity-45 text-left flex items-center justify-between text-[11px] text-slate-200 cursor-pointer"
                              >
                                <span className="truncate font-bold">
                                  #{p.number} {p.name.split(' ')[0]} ({p.pos})
                                </span>
                                <span className="font-black text-sky-400 tabular-nums">
                                  {alreadyOut ? 'Sustituido' : `OVR ${p.ovr}`}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <button
                      onClick={() => {
                        setShowMatchSettings(false);
                        setMatchPaused(false);
                      }}
                      className="sm:col-span-2 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black cursor-pointer"
                    >
                      Reanudar Partido
                    </button>

                    <button
                      onClick={() => setShowRulesModal(true)}
                      className="sm:col-span-2 py-2 rounded-xl bg-amber-950/50 hover:bg-amber-900/60 border border-amber-500/40 text-amber-200 font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>Ver Reglamento Oficial FIFA (17 Reglas)</span>
                    </button>

                    <button
                      onClick={handleToggleMute}
                      className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer"
                    >
                      Sonido: {muted ? 'Silenciado' : 'Activado'}
                    </button>

                    {onToggleFullscreen ? (
                      <button
                        onClick={onToggleFullscreen}
                        className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer"
                      >
                        {isFullscreen ? 'Salir Pantalla Completa' : 'Pantalla Completa'}
                      </button>
                    ) : (
                      <div />
                    )}

                    <button
                      onClick={() => {
                        setShowMatchSettings(false);
                        setMatchPaused(false);
                        setScreen(
                          matchContext === 'career'
                            ? 'CAREER_HUB'
                            : matchContext === 'manager'
                            ? 'MANAGER_HUB'
                            : 'HUB'
                        );
                      }}
                      className="sm:col-span-2 py-2.5 rounded-xl bg-rose-950/70 hover:bg-rose-900 border border-rose-700/60 text-rose-200 font-bold cursor-pointer"
                    >
                      Abandonar Partido
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* HALFTIME LOCKER-ROOM MODAL */}
          {hudSnapshot.phase === 'halftime' && !showMatchSettings && !multiplayerClient.isInActiveMatch('futbol_pro') && (() => {
            const mState = matchStateRef.current!;
            const st = mState.stats;
            const totalPoss = Math.max(1, st.homePossessionFrames + st.awayPossessionFrames);
            const homePossPct = Math.round((st.homePossessionFrames / totalPoss) * 100);

            const handleHalfTalk = (opt: 'ataque' | 'control' | 'orden') => {
              resumeFromHalftime(mState, opt);
              setHomeTacticUi(mState.homeTactic);
              setHudSnapshot((prev) => ({
                ...prev,
                phase: 'kickoff',
                lastCommentary: mState.commentaryLog[0]?.text ?? prev.lastCommentary,
                lastCommentaryMin: mState.commentaryLog[0]?.minute ?? 45,
              }));
              setSubUiTick((t) => t + 1);
            };

            return (
              <div className="absolute inset-0 z-35 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-slate-900 border border-sky-500/50 rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
                  <div className="text-center space-y-1">
                    <div className="text-xs font-bold uppercase tracking-widest text-sky-400">
                      Descanso • 45:00
                    </div>
                    <div className="flex items-center justify-center gap-4 py-1.5">
                      <div className="flex items-center gap-2">
                        <ClubCrestSvg club={mState.homeClub} size={34} />
                        <span className="font-black text-white">{mState.homeClub.shortName}</span>
                      </div>
                      <div className="text-2xl font-black text-amber-400 tabular-nums">
                        {hudSnapshot.homeScore} - {hudSnapshot.awayScore}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-white">{mState.awayClub.shortName}</span>
                        <ClubCrestSvg club={mState.awayClub} size={34} />
                      </div>
                    </div>
                  </div>

                  {/* 1st Half Quick Stats + Toggleable Player Ratings */}
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Estadísticas del 1er Tiempo
                    </span>
                    <button
                      type="button"
                      onClick={() => setHalftimeStatsOpen((v) => !v)}
                      className="text-[11px] font-bold text-sky-400 hover:text-sky-300 flex items-center gap-1 cursor-pointer"
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      <span>{halftimeStatsOpen ? 'Ver Resumen' : 'Ver Notas por Jugador'}</span>
                    </button>
                  </div>

                  {halftimeStatsOpen ? (
                    <div className="space-y-2">
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSummaryTeamTab('home')}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                            summaryTeamTab === 'home'
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-slate-950 text-slate-300 border border-slate-800'
                          }`}
                        >
                          {mState.homeClub.shortName}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSummaryTeamTab('away')}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                            summaryTeamTab === 'away'
                              ? 'bg-rose-500 text-white'
                              : 'bg-slate-950 text-slate-300 border border-slate-800'
                          }`}
                        >
                          {mState.awayClub.shortName}
                        </button>
                      </div>
                      <MatchPlayerStatsTable
                        statsList={(Object.values(mState.playerStats) as PlayerLiveMatchStats[]).filter(
                          (s) => s.team === summaryTeamTab
                        )}
                        mvpPlayerId={mState.mvpPlayerId}
                        club={summaryTeamTab === 'home' ? mState.homeClub : mState.awayClub}
                      />
                    </div>
                  ) : (
                    <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 space-y-1.5 text-xs tabular-nums">
                      <div className="flex justify-between">
                        <span className="font-bold text-emerald-400">{homePossPct}%</span>
                        <span className="text-slate-400">Posesión (1ª Parte)</span>
                        <span className="font-bold text-rose-400">{100 - homePossPct}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-bold text-white">{st.homeShots} ({st.homeShotsOnTarget})</span>
                        <span className="text-slate-400">Remates (A Puerta)</span>
                        <span className="font-bold text-white">{st.awayShots} ({st.awayShotsOnTarget})</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-bold text-white">{st.homeCorners}</span>
                        <span className="text-slate-400">Córneres</span>
                        <span className="font-bold text-white">{st.awayCorners}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-bold text-white">{st.homeSaves}</span>
                        <span className="text-slate-400">Paradas del Portero</span>
                        <span className="font-bold text-white">{st.awaySaves}</span>
                      </div>
                    </div>
                  )}

                  {/* Locker Room Team Talk */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black uppercase tracking-wide text-amber-400">
                        Charla del Vestuario (+Energía al XI)
                      </span>
                      {!mState.lockToPlayerId && (
                        <button
                          onClick={() => setShowMatchSettings(true)}
                          className="text-[11px] font-bold text-sky-400 hover:text-sky-300 underline cursor-pointer"
                        >
                          Hacer Cambios ({mState.subsUsed}/5)
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <button
                        onClick={() => handleHalfTalk('ataque')}
                        className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-black text-xs flex flex-col items-center gap-1 cursor-pointer"
                      >
                        <Flame className="w-4 h-4" />
                        <span>¡Al Ataque!</span>
                      </button>
                      <button
                        onClick={() => handleHalfTalk('control')}
                        className="p-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-black text-xs flex flex-col items-center gap-1 cursor-pointer"
                      >
                        <Users className="w-4 h-4" />
                        <span>Controlar Ritmo</span>
                      </button>
                      <button
                        onClick={() => handleHalfTalk('orden')}
                        className="p-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex flex-col items-center gap-1 cursor-pointer"
                      >
                        <Shield className="w-4 h-4" />
                        <span>Contraataque</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* EXTRA TIME TRANSITION MODAL */}
          {hudSnapshot.phase === 'extratime_break' && !showMatchSettings && (() => {
            const mState = matchStateRef.current!;
            return (
              <div className="absolute inset-0 z-35 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-slate-900 border border-amber-500/60 rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl text-center">
                  <div className="text-xs font-black uppercase tracking-widest text-amber-400">
                    Empate a los 90 Minutos • Prórroga Oficial
                  </div>
                  <div className="flex items-center justify-center gap-4 py-1">
                    <ClubCrestSvg club={mState.homeClub} size={36} />
                    <span className="text-3xl font-black text-white tabular-nums">
                      {hudSnapshot.homeScore} - {hudSnapshot.awayScore}
                    </span>
                    <ClubCrestSvg club={mState.awayClub} size={36} />
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Se disputarán dos tiempos suplementarios de 15 minutos y se habilita 1 cambio adicional (6 en total). Si persiste el empate, habrá tanda de penaltis.
                  </p>
                  <button
                    onClick={() => {
                      startExtraTime(mState);
                      setHudSnapshot((prev) => ({ ...prev, phase: 'kickoff', period: 3, minute: 90 }));
                    }}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-105 text-slate-950 font-black text-sm cursor-pointer"
                  >
                    Comenzar Prórroga (90&apos;)
                  </button>
                </div>
              </div>
            );
          })()}

          {/* MANDATORY MEDICAL FORCED SUBSTITUTION MODAL (Appears cleanly after injury medical cinematic) */}
          {hudSnapshot.pendingForcedSub &&
            hudSnapshot.phase !== 'fulltime' &&
            !(hudSnapshot.cinematicActive && hudSnapshot.cinematicType === 'injury') && (() => {
            const mState = matchStateRef.current!;
            const pending = hudSnapshot.pendingForcedSub;
            const bench = mState.homeClub.roster.slice(11);
            const applyForcedSub = (bIdx: number) => {
              if (confirmForcedHomeSub(mState, bIdx)) {
                const ctrl = mState.actors.find((a) => a.id === mState.controlledId);
                setHudSnapshot((prev) => ({
                  ...prev,
                  pendingForcedSub: null,
                  medicalAlert: mState.medicalAlert ? { ...mState.medicalAlert } : null,
                  controlledName: ctrl?.player.name ?? prev.controlledName,
                  controlledNum: ctrl?.player.number ?? prev.controlledNum,
                }));
                setSubUiTick((t) => t + 1);
              }
            };

            return (
              <div className="absolute inset-0 z-40 bg-slate-950/88 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-slate-900 border border-rose-500/70 rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
                  <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                        <HeartPulse className="w-5 h-5" />
                      </span>
                      <div>
                        <h3 className="text-base font-black text-white">
                          Atención Médica · Cambio Obligatorio
                        </h3>
                        <p className="text-xs text-rose-300 font-semibold">
                          #{pending.playerNumber} {pending.playerName} ({pending.playerPos}) no puede continuar
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-slate-400 tabular-nums whitespace-nowrap">
                      Cambios {mState.subsUsed}/{mState.maxSubs}
                    </span>
                  </div>

                  <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 text-xs text-slate-300">
                    Diagnóstico en campo: <span className="font-bold text-white">{pending.injuryReason}</span>. Selecciona un suplente del banquillo para reanudar el encuentro.
                  </div>

                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                    {bench.map((p, bIdx) => {
                      const alreadyOut = mState.substitutedOutIds.includes(p.id);
                      const isGkBench = p.pos === 'POR';
                      const isRec = bIdx === pending.recommendedBenchIdx;
                      return (
                        <button
                          key={`${p.id}-${bIdx}`}
                          disabled={alreadyOut || isGkBench}
                          onClick={() => applyForcedSub(bIdx)}
                          className={`w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between text-xs transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            isRec
                              ? 'bg-emerald-950/50 border-emerald-400 text-white hover:bg-emerald-900/60'
                              : 'bg-slate-950 border-slate-800 text-slate-200 hover:border-sky-400'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-black text-amber-400 tabular-nums">#{p.number}</span>
                            <span className="font-bold truncate">{p.name}</span>
                            <span className="text-[11px] text-slate-400">{p.pos}</span>
                            {isRec && (
                              <span className="text-[10.5px] font-black text-emerald-400">· Recomendado</span>
                            )}
                          </div>
                          <span className="font-black text-sky-400 tabular-nums shrink-0">
                            {alreadyOut ? 'Sustituido' : isGkBench ? 'Portero' : `OVR ${p.ovr}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    onClick={() => applyForcedSub(pending.recommendedBenchIdx)}
                    className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm cursor-pointer transition"
                  >
                    Confirmar Cambio Recomendado y Reanudar
                  </button>
                </div>
              </div>
            );
          })()}

          {/* FULL-TIME MATCH SUMMARY MODAL (Opens automatically after the full-time celebration cinematic or when skipped) */}
          {hudSnapshot.phase === 'fulltime' &&
            hudSnapshot.fulltimeCinematicDone &&
            !matchStateRef.current?.isOnlineMatch && (() => {
            const mState = matchStateRef.current!;
            const st = mState.stats;
            const totalPoss = Math.max(1, st.homePossessionFrames + st.awayPossessionFrames);
            const homePossPct = Math.round((st.homePossessionFrames / totalPoss) * 100);

            const mvpStat = mState.mvpPlayerId ? mState.playerStats[mState.mvpPlayerId] : null;
            const fallbackMvp =
              mState.homeScore >= mState.awayScore
                ? mState.homeClub.roster[9]?.name ?? mState.homeClub.roster[0].name
                : mState.awayClub.roster[9]?.name ?? mState.awayClub.roster[0].name;
            const mvpName = mvpStat?.name ?? fallbackMvp;

            return (
              <div className="absolute inset-0 z-40 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-slate-900 border border-amber-500/50 rounded-2xl max-w-2xl w-full p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
                  <div className="text-center space-y-1">
                    <div className="text-xs font-bold uppercase tracking-widest text-amber-400">
                      {mState.forfeitedBy
                        ? 'Suspendido (Regla 3: <7 jugadores)'
                        : mState.shootout?.winner
                        ? 'Final tras Tanda de Penaltis'
                        : mState.period >= 3
                        ? 'Final de la Prórroga · 120:00'
                        : 'Final del Partido · 90:00'}
                    </div>
                    <div className="flex items-center justify-center gap-4 py-2">
                      <div className="flex items-center gap-2">
                        <ClubCrestSvg club={mState.homeClub} size={38} />
                        <span className="font-black text-white">
                          {mState.homeClub.shortName}
                        </span>
                      </div>
                      <div className="text-3xl font-black text-amber-400 tabular-nums">
                        {hudSnapshot.homeScore} - {hudSnapshot.awayScore}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-white">
                          {mState.awayClub.shortName}
                        </span>
                        <ClubCrestSvg club={mState.awayClub} size={38} />
                      </div>
                    </div>

                    {mState.shootout?.winner && (
                      <div className="text-xs font-black text-emerald-400 tabular-nums">
                        Penaltis: {mState.shootout.homeScore} - {mState.shootout.awayScore} (Gana{' '}
                        {mState.shootout.winner === 'home' ? mState.homeClub.shortName : mState.awayClub.shortName})
                      </div>
                    )}

                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-400/35 text-xs font-bold text-amber-300 tabular-nums">
                      <Award className="w-3.5 h-3.5" />
                      <span>
                        MVP del Partido: {mvpName}
                        {mvpStat ? ` (Nota ${mvpStat.rating.toFixed(1)})` : ''}
                      </span>
                    </div>
                  </div>

                  {/* Summary Tabs */}
                  <div className="flex gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setSummaryModalTab('resumen')}
                      className={`flex-1 py-2 rounded-lg text-xs font-black cursor-pointer transition ${
                        summaryModalTab === 'resumen'
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Resumen del Partido
                    </button>
                    <button
                      type="button"
                      onClick={() => setSummaryModalTab('jugadores')}
                      className={`flex-1 py-2 rounded-lg text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition ${
                        summaryModalTab === 'jugadores'
                          ? 'bg-sky-600 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      <span>Estadísticas por Jugador</span>
                    </button>
                  </div>

                  {summaryModalTab === 'jugadores' ? (
                    <div className="space-y-3">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setSummaryTeamTab('home')}
                          className={`flex-1 py-2 rounded-xl text-xs font-black flex items-center justify-center gap-2 cursor-pointer border ${
                            summaryTeamTab === 'home'
                              ? 'bg-emerald-950/60 border-emerald-400 text-emerald-200'
                              : 'bg-slate-950 border-slate-800 text-slate-400'
                          }`}
                        >
                          <ClubCrestSvg club={mState.homeClub} size={18} />
                          <span>{mState.homeClub.name}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSummaryTeamTab('away')}
                          className={`flex-1 py-2 rounded-xl text-xs font-black flex items-center justify-center gap-2 cursor-pointer border ${
                            summaryTeamTab === 'away'
                              ? 'bg-rose-950/60 border-rose-400 text-rose-200'
                              : 'bg-slate-950 border-slate-800 text-slate-400'
                          }`}
                        >
                          <ClubCrestSvg club={mState.awayClub} size={18} />
                          <span>{mState.awayClub.name}</span>
                        </button>
                      </div>
                      <MatchPlayerStatsTable
                        statsList={(Object.values(mState.playerStats) as PlayerLiveMatchStats[]).filter(
                          (s) => s.team === summaryTeamTab
                        )}
                        mvpPlayerId={mState.mvpPlayerId}
                        club={summaryTeamTab === 'home' ? mState.homeClub : mState.awayClub}
                      />
                    </div>
                  ) : (
                    <>
                      {/* Goal Timeline */}
                      <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-1.5">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Cronología de Goles
                        </div>
                        {mState.goals.length === 0 ? (
                          <div className="text-xs text-slate-500 text-center py-1">
                            Sin goles — Duelo táctico cerrado
                          </div>
                        ) : (
                          <div className="space-y-1 max-h-24 overflow-y-auto text-xs">
                            {mState.goals.map((g, i) => (
                              <div
                                key={`${g.minute}-${g.scorerId}-${i}`}
                                className={`flex items-center justify-between gap-2 ${
                                  g.team === 'home' ? 'text-emerald-300' : 'text-rose-300'
                                }`}
                              >
                                <span className="font-bold">
                                  ⚽ {g.minute}&apos; {g.scorerName}
                                  {g.isPenalty ? ' (P)' : ''}
                                  {g.assisterName ? (
                                    <span className="text-slate-400 font-normal">
                                      {' '}
                                      (Asist. {g.assisterName.split(' ')[0]})
                                    </span>
                                  ) : null}
                                </span>
                                <span className="text-[10px] font-black text-slate-400">
                                  {g.team === 'home'
                                    ? mState.homeClub.shortName
                                    : mState.awayClub.shortName}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Stats Summary */}
                      <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-1.5 text-xs tabular-nums">
                        <div className="flex justify-between">
                          <span className="font-bold text-emerald-400">{homePossPct}%</span>
                          <span className="text-slate-400">Posesión</span>
                          <span className="font-bold text-rose-400">{100 - homePossPct}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="font-bold text-white">{st.homeShots} ({st.homeShotsOnTarget})</span>
                          <span className="text-slate-400">Remates (A Puerta)</span>
                          <span className="font-bold text-white">{st.awayShots} ({st.awayShotsOnTarget})</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="font-bold text-white">{st.homeCorners}</span>
                          <span className="text-slate-400">Córneres</span>
                          <span className="font-bold text-white">{st.awayCorners}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="font-bold text-white">{st.homeOffsides}</span>
                          <span className="text-slate-400">Fueras de Juego</span>
                          <span className="font-bold text-white">{st.awayOffsides}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="font-bold text-white">{st.homeFreeKicks} / {st.homePenalties}</span>
                          <span className="text-slate-400">Tiros Libres / Penaltis</span>
                          <span className="font-bold text-white">{st.awayFreeKicks} / {st.awayPenalties}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="font-bold text-white">{st.homeSaves}</span>
                          <span className="text-slate-400">Paradas del Portero</span>
                          <span className="font-bold text-white">{st.awaySaves}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="font-bold text-white">{st.homeFouls} / {st.homeYellowCards}🟨 {st.homeRedCards}🟥</span>
                          <span className="text-slate-400">Faltas / Tarjetas</span>
                          <span className="font-bold text-white">{st.awayFouls} / {st.awayYellowCards}🟨 {st.awayRedCards}🟥</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="font-bold text-rose-300">{st.homeInjuries}</span>
                          <span className="text-slate-400">Lesiones</span>
                          <span className="font-bold text-rose-300">{st.awayInjuries}</span>
                        </div>
                      </div>
                    </>
                  )}

                  {matchUnlockedAchievements.length > 0 && (
                    <div className="rounded-xl bg-amber-950/35 border border-amber-400/50 p-3 space-y-2">
                      <div className="text-[11px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                        <Trophy className="w-3.5 h-3.5 text-amber-400" />
                        <span>
                          Logros Desbloqueados en el Partido ({matchUnlockedAchievements.length})
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {matchUnlockedAchievements.map((ach) => (
                          <div
                            key={ach.id}
                            className="flex items-center gap-2.5 bg-slate-950/80 border border-amber-500/30 rounded-lg px-2.5 py-1.5"
                          >
                            <span className="text-base">{ach.icon}</span>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold text-white truncate">{ach.title}</div>
                              <div className="text-[10px] text-slate-400 truncate">{ach.description}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <button
                    onClick={handleFinishMatchAndContinue}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-sm cursor-pointer"
                  >
                    Continuar
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* OFFICIAL 17 FIFA/IFAB RULES MODAL */}
      {showRulesModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/88 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-amber-500/50 rounded-2xl max-w-2xl w-full p-5 space-y-4 shadow-2xl max-h-[88vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="text-base font-black text-white">Reglamento Oficial del Fútbol (17 Reglas)</h3>
                  <p className="text-[11px] text-slate-400">Todas las reglas IFAB/FIFA aplicadas en tiempo real durante cada partido</p>
                </div>
              </div>
              <button
                onClick={() => setShowRulesModal(false)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 overflow-y-auto pr-1 text-xs">
              {[
                ['1. Terreno de Juego', 'Campo reglamentario con áreas grande y chica, punto de penalti, círculo central de 9.15m y arcos de córner.'],
                ['2. El Balón', 'Física de bote, curva/efecto y colisión con postes y larguero.'],
                ['3. Número de Jugadores', '11 vs 11, hasta 5 cambios (+1 en prórroga), sin reingreso de sustituidos y suspensión si un club queda con <7 jugadores.'],
                ['4. Equipamiento', 'Uniformes completos diferenciados, dorsales únicos, brazalete de capitán y guantes de portero.'],
                ['5. El Árbitro', 'Autoridad en campo que señala faltas, ley de la ventaja, tiempo añadido y muestra tarjetas.'],
                ['6. Árbitros Asistentes', 'Dos jueces de línea en ambas bandas que levantan el banderín ante fueras de juego.'],
                ['7. Duración y Descuento', 'Dos mitades con tiempo añadido (+1\' a +5\'), descanso y opción de prórroga 2x15\' + penaltis.'],
                ['8. Saque de Inicio', 'Los rivales respetan el círculo central de 9.15m hasta que el balón se pone en movimiento.'],
                ['9. Balón en Juego', 'El juego se detiene únicamente cuando el balón cruza por completo banda, línea de meta o suena el silbato.'],
                ['10. Gol Válido', 'El balón debe cruzar íntegro bajo el larguero; no vale gol directo de saque de banda o libre indirecto.'],
                ['11. Fuera de Juego', 'Sancionado si un atacante adelantado al penúltimo defensor recibe pase en campo rival (exento en banda, córner y puerta).'],
                ['12. Faltas y Tarjetas', 'Amarilla, doble amarilla = roja, roja directa por ocasión manifiesta de gol, ley de ventaja, manos, cesión y regla 6s del portero.'],
                ['13. Tiros Libres', 'Directos e indirectos con barrera defensiva colocada a 9.15m del balón.'],
                ['14. El Penalti', 'Falta dentro del área rival: ejecución desde los 11m con todos los demás jugadores fuera del área y del arco.'],
                ['15. Saque de Banda', 'Se ejecuta desde la línea lateral por donde salió el balón, sin fuera de juego.'],
                ['16. Saque de Puerta', 'Reanudación del equipo defensor desde el área pequeña tras último toque atacante.'],
                ['17. Saque de Esquina', 'Córner desde la esquina correspondiente cuando el defensor envía el balón por su línea de fondo.'],
              ].map(([title, desc]) => (
                <div key={title} className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-1">
                  <div className="font-black text-amber-300">{title}</div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>

            <button
              onClick={() => setShowRulesModal(false)}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      {/* FÚTBOL PRO ACHIEVEMENTS MODAL */}
      {showAchievementsModal && (() => {
        const filteredAchs = futbolAchievements.filter((a) => {
          const unlocked = AchievementManager.isUnlocked(a.id);
          if (achFilter === 'UNLOCKED') return unlocked;
          if (achFilter === 'LOCKED') return !unlocked;
          return true;
        });
        const pct = Math.round(
          (futbolAchUnlockedCount / Math.max(1, futbolAchievements.length)) * 100
        );
        return (
          <div className="fixed inset-0 z-50 bg-slate-950/88 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
            <div className="bg-slate-900 border border-amber-500/50 rounded-2xl max-w-3xl w-full p-4 sm:p-5 space-y-4 shadow-2xl max-h-[88dvh] flex flex-col">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3 gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-400">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-white">
                      Logros de Fútbol Pro: Liga Mundial
                    </h3>
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      {futbolAchUnlockedCount} de {futbolAchievements.length} completados ({pct}%)
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowAchievementsModal(false)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2">
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-400 to-amber-400 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { id: 'ALL', label: `Todos (${futbolAchievements.length})` },
                      { id: 'UNLOCKED', label: `Desbloqueados (${futbolAchUnlockedCount})` },
                      {
                        id: 'LOCKED',
                        label: `Pendientes (${futbolAchievements.length - futbolAchUnlockedCount})`,
                      },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setAchFilter(f.id)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition ${
                        achFilter === f.id
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 overflow-y-auto pr-1">
                {filteredAchs.length === 0 ? (
                  <div className="sm:col-span-2 text-center py-8 text-xs text-slate-400">
                    No hay logros en esta categoría todavía.
                  </div>
                ) : (
                  filteredAchs.map((ach) => {
                    const unlocked = AchievementManager.isUnlocked(ach.id);
                    const rawVal = AchievementManager.getStatValue(ach.statKey);
                    const ratio = unlocked ? 1 : Math.min(1, rawVal / Math.max(1, ach.target));
                    return (
                      <div
                        key={ach.id}
                        className={`p-3 rounded-xl border flex items-start gap-3 transition ${
                          unlocked
                            ? 'bg-slate-950 border-amber-500/45 shadow-md'
                            : 'bg-slate-950/55 border-slate-800/80 opacity-85'
                        }`}
                      >
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 border ${
                            unlocked
                              ? 'bg-amber-500/15 border-amber-400/50'
                              : 'bg-slate-900 border-slate-800 grayscale opacity-60'
                          }`}
                        >
                          {ach.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <div className="text-xs font-extrabold text-white truncate">
                              {ach.title}
                            </div>
                            {unlocked ? (
                              <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1 shrink-0">
                                <CheckCircle2 className="w-3 h-3" />
                                Completado
                              </span>
                            ) : (
                              <span className="text-[10px] font-semibold text-slate-400 flex items-center gap-1 shrink-0 tabular-nums">
                                <Lock className="w-3 h-3" />
                                {Math.min(rawVal, ach.target)}/{ach.target}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                            {ach.description}
                          </p>
                          <div className="mt-2 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all ${
                                unlocked ? 'bg-emerald-400' : 'bg-amber-400/80'
                              }`}
                              style={{ width: `${Math.round(ratio * 100)}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <button
                onClick={() => setShowAchievementsModal(false)}
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        );
      })()}

      {/* QUICK MATCH ROSTER & PLAYER STATS INSPECTOR MODAL */}
      {showQuickRostersModal && (() => {
        const activeClub =
          quickRosterClubTab === 'home' ? previewClubs[quickHomeId] : previewClubs[quickAwayId];
        return (
          <div className="fixed inset-0 z-50 bg-slate-950/88 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-sky-500/50 rounded-2xl max-w-2xl w-full p-5 space-y-4 shadow-2xl max-h-[88dvh] flex flex-col">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <BarChart3 className="w-5 h-5 text-sky-400" />
                  <div>
                    <h3 className="text-base font-black text-white">Plantillas y Estadísticas</h3>
                    <p className="text-[11px] text-slate-400">
                      Selecciona cualquier jugador para ver su ficha física, atributos y gráfico radar
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowQuickRostersModal(false)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setQuickRosterClubTab('home')}
                  className={`flex-1 py-2 rounded-xl text-xs font-black flex items-center justify-center gap-2 cursor-pointer border ${
                    quickRosterClubTab === 'home'
                      ? 'bg-emerald-950/60 border-emerald-400 text-emerald-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <ClubCrestSvg club={previewClubs[quickHomeId]} size={20} />
                  <span>{previewClubs[quickHomeId].name} (Local)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setQuickRosterClubTab('away')}
                  className={`flex-1 py-2 rounded-xl text-xs font-black flex items-center justify-center gap-2 cursor-pointer border ${
                    quickRosterClubTab === 'away'
                      ? 'bg-rose-950/60 border-rose-400 text-rose-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <ClubCrestSvg club={previewClubs[quickAwayId]} size={20} />
                  <span>{previewClubs[quickAwayId].name} (Visitante)</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 overflow-y-auto pr-1">
                {activeClub.roster.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setInspectedPlayer({ player: p, club: activeClub })}
                    className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-sky-400 flex items-center justify-between gap-2 text-left cursor-pointer transition"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">
                        <span className="text-amber-400 mr-1.5 tabular-nums">#{p.number}</span>
                        {p.name}
                      </div>
                      <div className="text-[10px] text-slate-400 tabular-nums">
                        {idx < 11 ? 'Titular' : 'Suplente'} · {p.pos} · {p.heightCm ?? 180} cm · RIT {p.stats.pac} · TIR {p.stats.sho} · PAS {p.stats.pas}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-xs font-black text-emerald-400 tabular-nums">
                        {p.ovr}
                      </span>
                      <Eye className="w-3.5 h-3.5 text-sky-400" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
      })()}

      {/* PLAYER FULL STATS & HEXAGONAL RADAR MODAL */}
      {inspectedPlayer && (() => {
        const p = inspectedPlayer.player;
        const club = inspectedPlayer.club;
        const ps = getPlayerSeasonStats(p);
        const avgRat = getPlayerAvgRating(p);
        const passAcc = getPlayerPassAccuracy(p);
        const attrRows: Array<{ key: keyof PlayerAttributes; label: string; color: string }> = [
          { key: 'pac', label: 'Ritmo', color: 'bg-emerald-400' },
          { key: 'sho', label: 'Tiro', color: 'bg-amber-400' },
          { key: 'pas', label: 'Pase', color: 'bg-sky-400' },
          { key: 'dri', label: 'Regate', color: 'bg-violet-400' },
          { key: 'def', label: 'Defensa', color: 'bg-cyan-400' },
          { key: 'phy', label: 'Físico', color: 'bg-rose-400' },
        ];
        return (
          <div className="fixed inset-0 z-[60] bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-amber-500/50 rounded-2xl max-w-2xl w-full p-5 space-y-4 shadow-2xl max-h-[90dvh] overflow-y-auto">
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-3">
                  {club ? (
                    <JerseyPreviewSvg club={club} number={p.number} size={56} />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-slate-950 border border-slate-700 flex items-center justify-center font-black text-amber-400 text-lg tabular-nums">
                      #{p.number}
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      {club && <ClubCrestSvg club={club} size={22} />}
                      <h3 className="text-base sm:text-lg font-black text-white">
                        #{p.number} {p.name}
                      </h3>
                      <span className="text-xs font-black text-emerald-400 tabular-nums">
                        OVR {p.ovr}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 tabular-nums mt-0.5">
                      {p.pos} · {p.age} años · {p.heightCm ?? 180} cm
                      {p.weightKg ? ` · ${p.weightKg} kg` : ''} · Pie {p.preferredFoot ?? 'Der'}
                      {p.trait ? ` · ${p.trait}` : ''} · €{p.valueM}M
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setInspectedPlayer(null)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 flex flex-col items-center">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Radar Técnico
                  </div>
                  <PlayerRadarChartSvg
                    stats={p.stats}
                    accentColor={club?.accentColor && club.accentColor !== '#0f172a' ? club.accentColor : '#10b981'}
                    size={196}
                  />
                </div>

                <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-2.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Desglose de Atributos
                  </div>
                  {attrRows.map((ar) => (
                    <div key={ar.key} className="space-y-1">
                      <div className="flex justify-between text-xs font-bold tabular-nums">
                        <span className="text-slate-300">{ar.label}</span>
                        <span className="text-white">{p.stats[ar.key]}</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full ${ar.color}`}
                          style={{ width: `${p.stats[ar.key]}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-amber-400">
                    Estadísticas Acumuladas en Liga
                  </span>
                  <span className="text-xs font-black text-emerald-400 tabular-nums">
                    Nota Media: {avgRat > 0 ? avgRat.toFixed(1) : 'Sin datos'}
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center tabular-nums">
                  {[
                    ['Partidos', `${ps.matchesPlayed}`],
                    ['Minutos', `${ps.minutesPlayed}'`],
                    ['Goles', `${ps.goals}`],
                    ['Asistencias', `${ps.assists}`],
                    ['Remates', `${ps.shots} (${ps.shotsOnTarget})`],
                    ['% Pases', ps.passesAttempted > 0 ? `${passAcc}%` : '-'],
                    ['Robos', `${ps.tackles}`],
                    ['Intercep.', `${ps.interceptions}`],
                    ['Paradas', `${ps.saves}`],
                    ['Imbatido', `${ps.cleanSheets}`],
                    ['Tarjetas', `${ps.yellowCards}🟨 ${ps.redCards}🟥`],
                    ['Premios MVP', `★${ps.mvpCount}`],
                  ].map(([lbl, val]) => (
                    <div key={lbl} className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                      <div className="text-[10px] text-slate-400">{lbl}</div>
                      <div className="text-xs font-black text-white mt-0.5">{val}</div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={() => setInspectedPlayer(null)}
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
              >
                Cerrar Ficha
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

// Reusable Standings, Scorers & Fixtures Panel
const StandingsTable: React.FC<{
  standings: ManagerSaveState['standings'];
  clubs: Record<string, Club>;
  highlightClubId: string;
  fixtures?: LeagueFixture[];
  currentRound?: number;
}> = ({ standings, clubs, highlightClubId, fixtures = [], currentRound = 1 }) => {
  const sorted = sortStandings(standings);
  const maxRound = fixtures.length > 0 ? Math.max(...fixtures.map((f) => f.round)) : 14;
  const defaultRound = Math.max(1, Math.min(maxRound, currentRound > 1 ? currentRound - 1 : 1));
  const [viewRound, setViewRound] = useState(defaultRound);
  const [leaderCategory, setLeaderCategory] = useState<'goles' | 'asist' | 'nota' | 'porteros'>('goles');

  const leaguePlayers = useMemo(() => {
    const all: Array<{ player: FootballPlayer; club: Club }> = [];
    (Object.values(clubs) as Club[]).forEach((club) => {
      club.roster.forEach((player) => {
        all.push({ player, club });
      });
    });
    return all;
  }, [clubs]);

  const leaderboard = useMemo(() => {
    if (leaderCategory === 'goles') {
      const fromRoster = leaguePlayers
        .map((item) => ({
          ...item,
          val: getPlayerSeasonStats(item.player).goals,
        }))
        .filter((x) => x.val > 0)
        .sort((a, b) => b.val - a.val);
      if (fromRoster.length > 0) {
        return fromRoster.slice(0, 6).map((x) => ({
          name: x.player.name,
          club: x.club,
          label: `${x.val} ${x.val === 1 ? 'gol' : 'goles'}`,
        }));
      }
      const counts = new Map<string, { name: string; clubId: string; goals: number }>();
      fixtures.forEach((f) => {
        if (!f.played || !f.scorers) return;
        f.scorers.forEach((sc) => {
          const key = `${sc.clubId}-${sc.playerName}`;
          const prev = counts.get(key) ?? { name: sc.playerName, clubId: sc.clubId, goals: 0 };
          counts.set(key, { ...prev, goals: prev.goals + 1 });
        });
      });
      return Array.from(counts.values())
        .sort((a, b) => b.goals - a.goals)
        .slice(0, 6)
        .map((sc) => ({
          name: sc.name,
          club: clubs[sc.clubId],
          label: `${sc.goals} ${sc.goals === 1 ? 'gol' : 'goles'}`,
        }));
    }
    if (leaderCategory === 'asist') {
      return leaguePlayers
        .map((item) => ({ ...item, val: getPlayerSeasonStats(item.player).assists }))
        .filter((x) => x.val > 0)
        .sort((a, b) => b.val - a.val)
        .slice(0, 6)
        .map((x) => ({
          name: x.player.name,
          club: x.club,
          label: `${x.val} asist.`,
        }));
    }
    if (leaderCategory === 'porteros') {
      return leaguePlayers
        .filter((item) => item.player.pos === 'POR')
        .map((item) => {
          const st = getPlayerSeasonStats(item.player);
          return { ...item, saves: st.saves, cs: st.cleanSheets, played: st.matchesPlayed };
        })
        .filter((x) => x.played > 0)
        .sort((a, b) => b.saves + b.cs * 3 - (a.saves + a.cs * 3))
        .slice(0, 6)
        .map((x) => ({
          name: x.player.name,
          club: x.club,
          label: `${x.saves} par · ${x.cs} imbat.`,
        }));
    }
    return leaguePlayers
      .map((item) => ({
        ...item,
        avg: getPlayerAvgRating(item.player),
        mvp: getPlayerSeasonStats(item.player).mvpCount,
      }))
      .filter((x) => x.avg > 0)
      .sort((a, b) => b.avg - a.avg || b.mvp - a.mvp)
      .slice(0, 6)
      .map((x) => ({
        name: x.player.name,
        club: x.club,
        label: `Nota ${x.avg.toFixed(1)} · ★${x.mvp}`,
      }));
  }, [leaderCategory, leaguePlayers, fixtures, clubs]);

  const roundFixtures = useMemo(
    () => fixtures.filter((f) => f.round === viewRound),
    [fixtures, viewRound]
  );

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
      <div className="xl:col-span-2 rounded-2xl bg-slate-900 border border-slate-800 p-4 overflow-x-auto">
        <h3 className="text-sm font-black text-white mb-3 uppercase tracking-wide">
          Clasificación • Liga Mundial
        </h3>
        <table className="w-full text-xs text-left tabular-nums">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400">
              <th className="py-2 pr-2">#</th>
              <th className="py-2">Club</th>
              <th className="py-2 text-center">PJ</th>
              <th className="py-2 text-center">G</th>
              <th className="py-2 text-center">E</th>
              <th className="py-2 text-center">P</th>
              <th className="py-2 text-center">DG</th>
              <th className="py-2 text-center hidden sm:table-cell">Últ. 5</th>
              <th className="py-2 text-right font-black text-white">PTS</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((row, idx) => {
              const club = clubs[row.clubId];
              if (!club) return null;
              const isMe = row.clubId === highlightClubId;
              const dg = row.gf - row.ga;
              const recentForm = fixtures
                .filter(
                  (f) =>
                    f.played &&
                    (f.homeClubId === row.clubId || f.awayClubId === row.clubId)
                )
                .slice(-5)
                .map((f) => {
                  const isH = f.homeClubId === row.clubId;
                  const gf = isH ? f.homeGoals : f.awayGoals;
                  const ga = isH ? f.awayGoals : f.homeGoals;
                  return gf > ga ? 'V' : gf === ga ? 'E' : 'P';
                });

              return (
                <tr
                  key={row.clubId}
                  className={`border-b border-slate-800/60 ${
                    isMe ? 'bg-emerald-950/45 text-emerald-200 font-bold' : 'text-slate-300'
                  }`}
                >
                  <td className="py-2.5 pr-2 font-black text-amber-400">{idx + 1}</td>
                  <td className="py-2.5">
                    <div className="flex items-center gap-2">
                      <ClubCrestSvg club={club} size={22} />
                      <span>{club.name}</span>
                    </div>
                  </td>
                  <td className="py-2.5 text-center">{row.played}</td>
                  <td className="py-2.5 text-center">{row.won}</td>
                  <td className="py-2.5 text-center">{row.drawn}</td>
                  <td className="py-2.5 text-center">{row.lost}</td>
                  <td className="py-2.5 text-center">{dg > 0 ? `+${dg}` : dg}</td>
                  <td className="py-2.5 hidden sm:table-cell">
                    <div className="flex items-center justify-center gap-1">
                      {recentForm.length === 0 ? (
                        <span className="text-slate-600">-</span>
                      ) : (
                        recentForm.map((res, rIdx) => (
                          <span
                            key={rIdx}
                            className={`w-4 h-4 rounded text-[9px] font-black flex items-center justify-center ${
                              res === 'V'
                                ? 'bg-emerald-600 text-white'
                                : res === 'E'
                                ? 'bg-amber-500 text-slate-950'
                                : 'bg-rose-600 text-white'
                            }`}
                          >
                            {res}
                          </span>
                        ))
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 text-right font-black text-white">{row.points}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Right Column: League Player Leaders + Round Fixtures */}
      <div className="space-y-4">
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" />
              <h3 className="text-xs font-black text-white uppercase tracking-wide">
                Líderes Estadísticos
              </h3>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {(
              [
                ['goles', 'Goles'],
                ['asist', 'Asist.'],
                ['nota', 'Notas'],
                ['porteros', 'Porteros'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setLeaderCategory(id)}
                className={`py-1 rounded-lg text-[10.5px] font-bold cursor-pointer ${
                  leaderCategory === id
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-950 text-slate-400 border border-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {leaderboard.length === 0 ? (
            <p className="text-xs text-slate-400">
              Disputa una jornada para inaugurar las estadísticas individuales de la Liga Mundial.
            </p>
          ) : (
            <div className="space-y-2">
              {leaderboard.map((sc, idx) => (
                <div
                  key={`${sc.club?.id ?? 'x'}-${sc.name}-${idx}`}
                  className="flex items-center justify-between text-xs bg-slate-950 border border-slate-800 rounded-xl px-3 py-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-black text-amber-400 tabular-nums w-4">
                      {idx + 1}.
                    </span>
                    {sc.club && <ClubCrestSvg club={sc.club} size={18} />}
                    <span className="font-bold text-white truncate">{sc.name}</span>
                  </div>
                  <span className="font-black text-emerald-400 tabular-nums shrink-0">
                    {sc.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {fixtures.length > 0 && (
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-sky-400" />
                <h3 className="text-xs font-black text-white uppercase tracking-wide tabular-nums">
                  Jornada {viewRound} / {maxRound}
                </h3>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setViewRound((r) => Math.max(1, r - 1))}
                  disabled={viewRound <= 1}
                  className="p-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setViewRound((r) => Math.min(maxRound, r + 1))}
                  disabled={viewRound >= maxRound}
                  className="p-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {roundFixtures.map((f) => {
                const h = clubs[f.homeClubId];
                const a = clubs[f.awayClubId];
                if (!h || !a) return null;
                return (
                  <div
                    key={f.id}
                    className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs flex items-center justify-between"
                  >
                    <div className="flex items-center gap-1.5 w-24">
                      <ClubCrestSvg club={h} size={18} />
                      <span className="font-bold text-white">{h.shortName}</span>
                    </div>
                    <div className="font-black tabular-nums text-amber-400">
                      {f.played ? `${f.homeGoals} - ${f.awayGoals}` : 'vs'}
                    </div>
                    <div className="flex items-center justify-end gap-1.5 w-24">
                      <span className="font-bold text-white">{a.shortName}</span>
                      <ClubCrestSvg club={a} size={18} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
