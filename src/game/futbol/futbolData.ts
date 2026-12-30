import { applyRealPhysicalProfile } from './playerPhysicalProfiles';
import {
  cloneTeam,
  createDefaultMissionState,
  createDefaultSeasonRanking,
  createEmptyMetricMap,
  CupTournamentState,
  getTodayKey,
  MissionProgressState,
  NATIONAL_TEAMS_LIST,
  SeasonRankingState,
  StadiumId,
  StoryProgressState,
} from './futbolExtensions';

export * from './futbolExtensions';

export type PlayerPosition = 'POR' | 'DEF' | 'MED' | 'DEL';
export type FormationId = '4-3-3' | '4-4-2' | '3-5-2' | '4-2-3-1';
export type TacticStyle = 'equilibrado' | 'ofensivo' | 'contraataque' | 'presion';
export type KitPattern = 'stripes' | 'solid' | 'sash' | 'halves' | 'hoops' | 'diamond';
export type MatchDifficulty = 'aficionado' | 'profesional' | 'leyenda';

export interface PlayerAttributes {
  pac: number; // Ritmo
  sho: number; // Tiro
  pas: number; // Pase
  dri: number; // Regate
  def: number; // Defensa
  phy: number; // Físico
}

export type PreferredFoot = 'Der' | 'Izq' | 'Amb';
export type HairStyleType =
  | 'buzz'
  | 'fade'
  | 'parted'
  | 'curly'
  | 'afro'
  | 'mohawk'
  | 'ponytail'
  | 'headband'
  | 'braids'
  | 'bald';
export type BeardStyleType = 'none' | 'stubble' | 'beard' | 'goatee';
export type BodyBuildType = 'lean' | 'athletic' | 'muscular' | 'broad';

export interface PlayerSeasonStats {
  matchesPlayed: number;
  minutesPlayed: number;
  goals: number;
  assists: number;
  shots: number;
  shotsOnTarget: number;
  passesAttempted: number;
  passesCompleted: number;
  tackles: number;
  interceptions: number;
  saves: number;
  cleanSheets: number;
  yellowCards: number;
  redCards: number;
  mvpCount: number;
  ratingSum: number;
  ratingCount: number;
}

export interface FootballPlayer {
  id: string;
  name: string;
  pos: PlayerPosition;
  number: number;
  ovr: number;
  stats: PlayerAttributes;
  age: number;
  valueM: number; // Millions EUR
  stamina: number; // 0..100
  goals: number;
  assists: number;
  hairColor: string;
  skinColor: string;
  preferredFoot?: PreferredFoot;
  heightCm?: number;
  weightKg?: number;
  hairStyle?: HairStyleType;
  beardStyle?: BeardStyleType;
  bodyBuild?: BodyBuildType;
  longSleeves?: boolean;
  lowSocks?: boolean;
  wristTape?: boolean;
  trait?: string;
  isCustomCareer?: boolean;
  seasonStats?: PlayerSeasonStats;
}

export function createEmptyPlayerSeasonStats(): PlayerSeasonStats {
  return {
    matchesPlayed: 0,
    minutesPlayed: 0,
    goals: 0,
    assists: 0,
    shots: 0,
    shotsOnTarget: 0,
    passesAttempted: 0,
    passesCompleted: 0,
    tackles: 0,
    interceptions: 0,
    saves: 0,
    cleanSheets: 0,
    yellowCards: 0,
    redCards: 0,
    mvpCount: 0,
    ratingSum: 0,
    ratingCount: 0,
  };
}

export function ensurePlayerSeasonStats(player: FootballPlayer): FootballPlayer {
  if (player.seasonStats) {
    return {
      ...player,
      seasonStats: {
        ...createEmptyPlayerSeasonStats(),
        ...player.seasonStats,
        goals: Math.max(player.goals ?? 0, player.seasonStats.goals ?? 0),
        assists: Math.max(player.assists ?? 0, player.seasonStats.assists ?? 0),
      },
    };
  }
  return {
    ...player,
    seasonStats: {
      ...createEmptyPlayerSeasonStats(),
      goals: player.goals ?? 0,
      assists: player.assists ?? 0,
    },
  };
}

export function getPlayerSeasonStats(player: FootballPlayer): PlayerSeasonStats {
  if (player.seasonStats) {
    return {
      ...createEmptyPlayerSeasonStats(),
      ...player.seasonStats,
      goals: Math.max(player.goals ?? 0, player.seasonStats.goals ?? 0),
      assists: Math.max(player.assists ?? 0, player.seasonStats.assists ?? 0),
    };
  }
  return {
    ...createEmptyPlayerSeasonStats(),
    goals: player.goals ?? 0,
    assists: player.assists ?? 0,
  };
}

export function getPlayerAvgRating(player: FootballPlayer): number {
  const s = getPlayerSeasonStats(player);
  if (s.ratingCount <= 0) return 0;
  return Number((s.ratingSum / s.ratingCount).toFixed(1));
}

export function getPlayerPassAccuracy(player: FootballPlayer): number {
  const s = getPlayerSeasonStats(player);
  if (s.passesAttempted <= 0) return 0;
  return Math.round((s.passesCompleted / s.passesAttempted) * 100);
}

export interface Club {
  id: string;
  shortName: string;
  name: string;
  city: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  shortsColor: string;
  socksColor: string;
  gkColor: string;
  kitPattern: KitPattern;
  crestStyle: 'shield' | 'crown' | 'circle' | 'diamond';
  prestige: number; // 1-5 stars
  budgetM: number;
  formation: FormationId;
  tactic: TacticStyle;
  roster: FootballPlayer[]; // First 11 are starters, rest bench
  teamType?: 'club' | 'national';
}

export interface LeagueStanding {
  clubId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  points: number;
}

export interface LeagueFixture {
  id: string;
  round: number;
  homeClubId: string;
  awayClubId: string;
  played: boolean;
  homeGoals: number;
  awayGoals: number;
  scorers?: Array<{ clubId: string; playerName: string; minute: number }>;
}

export interface ManagerSaveState {
  clubId: string;
  season: number;
  currentRound: number;
  morale: number; // 0..100
  boardConfidence: number; // 0..100
  trainingUsedThisRound: boolean;
  clubs: Record<string, Club>;
  standings: LeagueStanding[];
  fixtures: LeagueFixture[];
  transferMarket: FootballPlayer[];
  trophies: number;
}

export interface CareerTransferOffer {
  id: string;
  clubId: string;
  wageK: number;
  role: string;
  expiresRound: number;
}

export interface CareerSaveState {
  player: FootballPlayer;
  clubId: string;
  season: number;
  currentRound: number;
  level: number;
  xp: number;
  xpNext: number;
  skillPoints: number;
  reputation: number;
  matchesPlayed: number;
  matchRatingAvg: number;
  trainingUsedThisRound: boolean;
  clubs: Record<string, Club>;
  standings: LeagueStanding[];
  fixtures: LeagueFixture[];
  offers: CareerTransferOffer[];
  trophies: number;
}

export interface FutbolSaveRoot {
  manager: ManagerSaveState | null;
  career: CareerSaveState | null;
  quickMatchStats: {
    played: number;
    wins: number;
    goalsScored: number;
  };
  cup?: CupTournamentState | null;
  story?: StoryProgressState;
  customTeams?: Record<string, Club>;
  missions?: MissionProgressState;
  seasonRanking?: SeasonRankingState;
  selectedStadiumId?: StadiumId;
  preferredWeather?: 'soleado' | 'atardecer' | 'noche' | 'lluvia';
}

export interface FormationSlot {
  roleLabel: string;
  pos: PlayerPosition;
  xNorm: number; // 0.05 (own goal) .. 0.92 (attacking half)
  yNorm: number; // 0.12 (top wing) .. 0.88 (bottom wing)
}

export const FORMATIONS: Record<FormationId, FormationSlot[]> = {
  '4-3-3': [
    { roleLabel: 'POR', pos: 'POR', xNorm: 0.05, yNorm: 0.5 },
    { roleLabel: 'LI', pos: 'DEF', xNorm: 0.22, yNorm: 0.16 },
    { roleLabel: 'DFC', pos: 'DEF', xNorm: 0.19, yNorm: 0.38 },
    { roleLabel: 'DFC', pos: 'DEF', xNorm: 0.19, yNorm: 0.62 },
    { roleLabel: 'LD', pos: 'DEF', xNorm: 0.22, yNorm: 0.84 },
    { roleLabel: 'MC', pos: 'MED', xNorm: 0.42, yNorm: 0.27 },
    { roleLabel: 'MCD', pos: 'MED', xNorm: 0.36, yNorm: 0.5 },
    { roleLabel: 'MC', pos: 'MED', xNorm: 0.42, yNorm: 0.73 },
    { roleLabel: 'EI', pos: 'DEL', xNorm: 0.68, yNorm: 0.2 },
    { roleLabel: 'DC', pos: 'DEL', xNorm: 0.74, yNorm: 0.5 },
    { roleLabel: 'ED', pos: 'DEL', xNorm: 0.68, yNorm: 0.8 },
  ],
  '4-4-2': [
    { roleLabel: 'POR', pos: 'POR', xNorm: 0.05, yNorm: 0.5 },
    { roleLabel: 'LI', pos: 'DEF', xNorm: 0.21, yNorm: 0.16 },
    { roleLabel: 'DFC', pos: 'DEF', xNorm: 0.18, yNorm: 0.38 },
    { roleLabel: 'DFC', pos: 'DEF', xNorm: 0.18, yNorm: 0.62 },
    { roleLabel: 'LD', pos: 'DEF', xNorm: 0.21, yNorm: 0.84 },
    { roleLabel: 'MI', pos: 'MED', xNorm: 0.45, yNorm: 0.16 },
    { roleLabel: 'MC', pos: 'MED', xNorm: 0.41, yNorm: 0.39 },
    { roleLabel: 'MC', pos: 'MED', xNorm: 0.41, yNorm: 0.61 },
    { roleLabel: 'MD', pos: 'MED', xNorm: 0.45, yNorm: 0.84 },
    { roleLabel: 'DC', pos: 'DEL', xNorm: 0.71, yNorm: 0.36 },
    { roleLabel: 'DC', pos: 'DEL', xNorm: 0.71, yNorm: 0.64 },
  ],
  '3-5-2': [
    { roleLabel: 'POR', pos: 'POR', xNorm: 0.05, yNorm: 0.5 },
    { roleLabel: 'DFC', pos: 'DEF', xNorm: 0.2, yNorm: 0.25 },
    { roleLabel: 'DFC', pos: 'DEF', xNorm: 0.18, yNorm: 0.5 },
    { roleLabel: 'DFC', pos: 'DEF', xNorm: 0.2, yNorm: 0.75 },
    { roleLabel: 'CAI', pos: 'MED', xNorm: 0.44, yNorm: 0.14 },
    { roleLabel: 'MCD', pos: 'MED', xNorm: 0.36, yNorm: 0.36 },
    { roleLabel: 'MCO', pos: 'MED', xNorm: 0.52, yNorm: 0.5 },
    { roleLabel: 'MCD', pos: 'MED', xNorm: 0.36, yNorm: 0.64 },
    { roleLabel: 'CAD', pos: 'MED', xNorm: 0.44, yNorm: 0.86 },
    { roleLabel: 'DC', pos: 'DEL', xNorm: 0.72, yNorm: 0.36 },
    { roleLabel: 'DC', pos: 'DEL', xNorm: 0.72, yNorm: 0.64 },
  ],
  '4-2-3-1': [
    { roleLabel: 'POR', pos: 'POR', xNorm: 0.05, yNorm: 0.5 },
    { roleLabel: 'LI', pos: 'DEF', xNorm: 0.21, yNorm: 0.15 },
    { roleLabel: 'DFC', pos: 'DEF', xNorm: 0.18, yNorm: 0.38 },
    { roleLabel: 'DFC', pos: 'DEF', xNorm: 0.18, yNorm: 0.62 },
    { roleLabel: 'LD', pos: 'DEF', xNorm: 0.21, yNorm: 0.85 },
    { roleLabel: 'MCD', pos: 'MED', xNorm: 0.36, yNorm: 0.36 },
    { roleLabel: 'MCD', pos: 'MED', xNorm: 0.36, yNorm: 0.64 },
    { roleLabel: 'MI', pos: 'MED', xNorm: 0.56, yNorm: 0.2 },
    { roleLabel: 'MCO', pos: 'MED', xNorm: 0.55, yNorm: 0.5 },
    { roleLabel: 'MD', pos: 'MED', xNorm: 0.56, yNorm: 0.8 },
    { roleLabel: 'DC', pos: 'DEL', xNorm: 0.75, yNorm: 0.5 },
  ],
};

export const TACTIC_META: Record<
  TacticStyle,
  { label: string; desc: string; attackBias: number; pressBias: number }
> = {
  equilibrado: {
    label: 'Equilibrado',
    desc: 'Balance entre líneas y transiciones ordenadas.',
    attackBias: 1.0,
    pressBias: 1.0,
  },
  ofensivo: {
    label: 'Ofensivo Total',
    desc: 'Extremos adelantados y llegadas constantes al área.',
    attackBias: 1.24,
    pressBias: 1.15,
  },
  contraataque: {
    label: 'Contraataque',
    desc: 'Bloque sólido atrás y salidas veloces al espacio.',
    attackBias: 0.84,
    pressBias: 0.8,
  },
  presion: {
    label: 'Presión Alta',
    desc: 'Robo agresivo en campo rival para forzar errores.',
    attackBias: 1.1,
    pressBias: 1.32,
  },
};

const SKIN_TONES = ['#f2c5a0', '#e0a980', '#c48358', '#8c5333', '#f7d5ba'];
const HAIR_TONES = ['#1a1614', '#3d2817', '#6a4424', '#c99b44', '#111827'];

export function computeOvr(pos: PlayerPosition, s: PlayerAttributes): number {
  if (pos === 'POR') {
    return Math.round(s.def * 0.42 + s.phy * 0.28 + s.pas * 0.16 + s.pac * 0.14);
  }
  if (pos === 'DEF') {
    return Math.round(s.def * 0.36 + s.phy * 0.24 + s.pac * 0.18 + s.pas * 0.14 + s.dri * 0.08);
  }
  if (pos === 'MED') {
    return Math.round(s.pas * 0.3 + s.dri * 0.25 + s.pac * 0.15 + s.sho * 0.14 + s.def * 0.1 + s.phy * 0.06);
  }
  return Math.round(s.sho * 0.33 + s.pac * 0.24 + s.dri * 0.24 + s.pas * 0.12 + s.phy * 0.07);
}

function makePlayer(
  id: string,
  name: string,
  pos: PlayerPosition,
  number: number,
  targetOvr: number,
  age: number,
  seed: number
): FootballPlayer {
  const jitter = (offset: number) => ((seed * 17 + offset * 31) % 7) - 3;
  const clamp = (n: number) => Math.max(48, Math.min(97, Math.round(n)));

  let stats: PlayerAttributes;
  if (pos === 'POR') {
    stats = {
      pac: clamp(targetOvr - 16 + jitter(1)),
      sho: clamp(46 + jitter(2)),
      pas: clamp(targetOvr - 10 + jitter(3)),
      dri: clamp(targetOvr - 18 + jitter(4)),
      def: clamp(targetOvr + 3 + jitter(5)),
      phy: clamp(targetOvr + 1 + jitter(6)),
    };
  } else if (pos === 'DEF') {
    stats = {
      pac: clamp(targetOvr - 4 + jitter(1)),
      sho: clamp(targetOvr - 20 + jitter(2)),
      pas: clamp(targetOvr - 6 + jitter(3)),
      dri: clamp(targetOvr - 10 + jitter(4)),
      def: clamp(targetOvr + 4 + jitter(5)),
      phy: clamp(targetOvr + 2 + jitter(6)),
    };
  } else if (pos === 'MED') {
    stats = {
      pac: clamp(targetOvr - 2 + jitter(1)),
      sho: clamp(targetOvr - 5 + jitter(2)),
      pas: clamp(targetOvr + 4 + jitter(3)),
      dri: clamp(targetOvr + 3 + jitter(4)),
      def: clamp(targetOvr - 12 + jitter(5)),
      phy: clamp(targetOvr - 6 + jitter(6)),
    };
  } else {
    stats = {
      pac: clamp(targetOvr + 4 + jitter(1)),
      sho: clamp(targetOvr + 3 + jitter(2)),
      pas: clamp(targetOvr - 4 + jitter(3)),
      dri: clamp(targetOvr + 3 + jitter(4)),
      def: clamp(46 + jitter(5)),
      phy: clamp(targetOvr - 5 + jitter(6)),
    };
  }

  const ovr = Math.max(66, Math.min(94, targetOvr));
  const valueM = Math.max(4, Math.round(Math.pow(Math.max(1, ovr - 60) / 10, 2.2) * (age < 24 ? 2.4 : age > 31 ? 1.1 : 1.7)));
  const preferredFoot: PreferredFoot =
    seed % 7 === 0 ? 'Amb' : seed % 4 === 0 ? 'Izq' : 'Der';
  const heightCm =
    pos === 'POR'
      ? 186 + (seed % 11)
      : pos === 'DEF'
      ? 177 + (seed % 16)
      : pos === 'MED'
      ? 170 + (seed % 17)
      : 171 + (seed % 21);

  const trait =
    pos === 'POR'
      ? stats.def >= 87
        ? 'Felino'
        : 'Juego de Pies'
      : pos === 'DEF'
      ? stats.def >= 87
        ? 'Muralla'
        : stats.pac >= 82
        ? 'Carrilero'
        : 'Marcaje Férreo'
      : pos === 'MED'
      ? stats.pas >= 88
        ? 'Cerebro'
        : stats.dri >= 87
        ? 'Magia en Corto'
        : 'Motor'
      : stats.sho >= 88
      ? 'Cañonero'
      : stats.pac >= 88
      ? 'Velocista'
      : 'Regate Eléctrico';

  return ensurePlayerSeasonStats(
    applyRealPhysicalProfile({
      id,
      name,
      pos,
      number,
      ovr,
      stats,
      age,
      valueM,
      stamina: 100,
      goals: 0,
      assists: 0,
      hairColor: HAIR_TONES[seed % HAIR_TONES.length],
      skinColor: SKIN_TONES[(seed + 2) % SKIN_TONES.length],
      preferredFoot,
      heightCm,
      trait,
      seasonStats: createEmptyPlayerSeasonStats(),
    })
  );
}

const BASE_CLUBS: Club[] = [
  {
    id: 'bar',
    shortName: 'BAR',
    name: 'FC Blaugrana',
    city: 'Barcelona',
    primaryColor: '#11428c',
    secondaryColor: '#a61731',
    accentColor: '#facc15',
    shortsColor: '#0e2f6b',
    socksColor: '#11428c',
    gkColor: '#16c94b',
    kitPattern: 'stripes',
    crestStyle: 'shield',
    prestige: 5,
    budgetM: 120,
    formation: '4-3-3',
    tactic: 'ofensivo',
    roster: [
      makePlayer('bar-1', 'Marc V. Ter', 'POR', 1, 86, 29, 11),
      makePlayer('bar-2', 'Alejandro Bal', 'DEF', 3, 83, 21, 12),
      makePlayer('bar-3', 'Ronald Arau', 'DEF', 4, 86, 25, 13),
      makePlayer('bar-4', 'Pau Cubar', 'DEF', 2, 82, 19, 14),
      makePlayer('bar-5', 'Jules Koun', 'DEF', 23, 85, 25, 15),
      makePlayer('bar-6', 'Pedri Gonz', 'MED', 8, 87, 22, 16),
      makePlayer('bar-7', 'Frenkie De J', 'MED', 21, 86, 27, 17),
      makePlayer('bar-8', 'Dani Olmo', 'MED', 20, 84, 26, 18),
      makePlayer('bar-9', 'Raphinha D', 'DEL', 11, 86, 27, 19),
      makePlayer('bar-10', 'Lamine Yam', 'DEL', 10, 88, 19, 20),
      makePlayer('bar-11', 'Robert Lew', 'DEL', 9, 88, 33, 21),
      makePlayer('bar-12', 'Gavi Paez', 'MED', 6, 84, 20, 22),
      makePlayer('bar-13', 'Ferran Tor', 'DEL', 7, 81, 24, 23),
      makePlayer('bar-14', 'Iñaki Peña', 'POR', 13, 78, 25, 24),
      makePlayer('bar-15', 'Marc Casadó', 'MED', 17, 81, 21, 25),
      makePlayer('bar-16', 'Fermín López', 'MED', 16, 81, 21, 26),
      makePlayer('bar-17', 'Andreas Chr', 'DEF', 15, 83, 28, 27),
      makePlayer('bar-18', 'Eric García', 'DEF', 24, 79, 23, 28),
    ],
  },
  {
    id: 'rma',
    shortName: 'RMA',
    name: 'Real Blanco',
    city: 'Madrid',
    primaryColor: '#f8fafc',
    secondaryColor: '#cbd5e1',
    accentColor: '#eab308',
    shortsColor: '#f1f5f9',
    socksColor: '#f8fafc',
    gkColor: '#18b954',
    kitPattern: 'solid',
    crestStyle: 'crown',
    prestige: 5,
    budgetM: 145,
    formation: '4-3-3',
    tactic: 'contraataque',
    roster: [
      makePlayer('rma-1', 'Thibaut Cour', 'POR', 1, 89, 31, 31),
      makePlayer('rma-2', 'Ferland Men', 'DEF', 23, 82, 28, 32),
      makePlayer('rma-3', 'Antonio Rüd', 'DEF', 22, 87, 30, 33),
      makePlayer('rma-4', 'Éder Milit', 'DEF', 3, 85, 26, 34),
      makePlayer('rma-5', 'Dani Carv', 'DEF', 2, 85, 31, 35),
      makePlayer('rma-6', 'Jude Bell', 'MED', 5, 90, 21, 36),
      makePlayer('rma-7', 'Fede Valv', 'MED', 8, 88, 26, 37),
      makePlayer('rma-8', 'Eduardo Cam', 'MED', 6, 84, 22, 38),
      makePlayer('rma-9', 'Vinícius Jr', 'DEL', 7, 90, 24, 39),
      makePlayer('rma-10', 'Kylian Mbap', 'DEL', 9, 91, 25, 40),
      makePlayer('rma-11', 'Rodrygo G', 'DEL', 11, 86, 23, 41),
      makePlayer('rma-12', 'Luka Modri', 'MED', 10, 85, 36, 42),
      makePlayer('rma-13', 'Brahim Díaz', 'DEL', 21, 82, 25, 43),
      makePlayer('rma-14', 'Andriy Lun', 'POR', 13, 81, 25, 44),
      makePlayer('rma-15', 'Aurélien Tch', 'MED', 14, 85, 24, 45),
      makePlayer('rma-16', 'Arda Güler', 'MED', 15, 82, 19, 46),
      makePlayer('rma-17', 'Raúl Asencio', 'DEF', 35, 79, 21, 47),
      makePlayer('rma-18', 'Fran García', 'DEF', 20, 79, 25, 48),
    ],
  },
  {
    id: 'mci',
    shortName: 'MCI',
    name: 'Manchester Celeste',
    city: 'Mánchester',
    primaryColor: '#56b4e9',
    secondaryColor: '#0f172a',
    accentColor: '#ffffff',
    shortsColor: '#ffffff',
    socksColor: '#56b4e9',
    gkColor: '#f59e0b',
    kitPattern: 'solid',
    crestStyle: 'circle',
    prestige: 5,
    budgetM: 150,
    formation: '4-2-3-1',
    tactic: 'presion',
    roster: [
      makePlayer('mci-1', 'Ederson Mor', 'POR', 31, 87, 30, 51),
      makePlayer('mci-2', 'Josko Gvar', 'DEF', 24, 85, 22, 52),
      makePlayer('mci-3', 'Rúben Dias', 'DEF', 3, 88, 27, 53),
      makePlayer('mci-4', 'John Stones', 'DEF', 5, 85, 29, 54),
      makePlayer('mci-5', 'Kyle Walker', 'DEF', 2, 83, 33, 55),
      makePlayer('mci-6', 'Rodri Hern', 'MED', 16, 91, 28, 56),
      makePlayer('mci-7', 'Mateo Kova', 'MED', 8, 83, 30, 57),
      makePlayer('mci-8', 'Phil Foden', 'MED', 47, 88, 24, 58),
      makePlayer('mci-9', 'Kevin De Br', 'MED', 17, 89, 32, 59),
      makePlayer('mci-10', 'Bernardo S', 'MED', 20, 87, 29, 60),
      makePlayer('mci-11', 'Erling Haa', 'DEL', 9, 91, 24, 61),
      makePlayer('mci-12', 'Savinho M', 'DEL', 26, 82, 20, 62),
      makePlayer('mci-13', 'Jack Greal', 'DEL', 10, 83, 28, 63),
      makePlayer('mci-14', 'Stefan Ort', 'POR', 18, 80, 31, 64),
      makePlayer('mci-15', 'Manuel Akan', 'DEF', 25, 84, 29, 65),
      makePlayer('mci-16', 'Nathan Aké', 'DEF', 6, 84, 29, 66),
      makePlayer('mci-17', 'Jérémy Doku', 'DEL', 11, 83, 22, 67),
      makePlayer('mci-18', 'Rico Lewis', 'DEF', 82, 80, 20, 68),
    ],
  },
  {
    id: 'bay',
    shortName: 'BAY',
    name: 'Bayern Múnich',
    city: 'Múnich',
    primaryColor: '#dc2626',
    secondaryColor: '#991b1b',
    accentColor: '#ffffff',
    shortsColor: '#b91c1c',
    socksColor: '#dc2626',
    gkColor: '#0ea5e9',
    kitPattern: 'diamond',
    crestStyle: 'circle',
    prestige: 5,
    budgetM: 110,
    formation: '4-2-3-1',
    tactic: 'ofensivo',
    roster: [
      makePlayer('bay-1', 'Manuel Neu', 'POR', 1, 86, 36, 71),
      makePlayer('bay-2', 'Alphonso D', 'DEF', 19, 85, 23, 72),
      makePlayer('bay-3', 'Dayot Upam', 'DEF', 2, 84, 25, 73),
      makePlayer('bay-4', 'Kim Min-Jae', 'DEF', 3, 84, 27, 74),
      makePlayer('bay-5', 'Joshua Kim', 'DEF', 6, 87, 29, 75),
      makePlayer('bay-6', 'Aleksandar P', 'MED', 45, 81, 20, 76),
      makePlayer('bay-7', 'Leon Goret', 'MED', 8, 83, 29, 77),
      makePlayer('bay-8', 'Kingsley C', 'MED', 11, 84, 28, 78),
      makePlayer('bay-9', 'Jamal Musi', 'MED', 42, 88, 21, 79),
      makePlayer('bay-10', 'Michael Ol', 'MED', 17, 85, 22, 80),
      makePlayer('bay-11', 'Harry Kane', 'DEL', 9, 90, 31, 81),
      makePlayer('bay-12', 'Leroy Sané', 'DEL', 10, 84, 28, 82),
      makePlayer('bay-13', 'Thomas Mül', 'DEL', 25, 82, 34, 83),
      makePlayer('bay-14', 'Daniel Per', 'POR', 18, 77, 24, 84),
      makePlayer('bay-15', 'João Palh', 'MED', 16, 84, 29, 85),
      makePlayer('bay-16', 'Serge Gnab', 'DEL', 7, 83, 29, 86),
      makePlayer('bay-17', 'Konrad Lai', 'MED', 27, 82, 27, 87),
      makePlayer('bay-18', 'Josip Stan', 'DEF', 44, 80, 24, 88),
    ],
  },
  {
    id: 'atm',
    shortName: 'ATM',
    name: 'Atlético Rojo',
    city: 'Madrid',
    primaryColor: '#e11d48',
    secondaryColor: '#f8fafc',
    accentColor: '#1e3a8a',
    shortsColor: '#1e3a8a',
    socksColor: '#e11d48',
    gkColor: '#22c55e',
    kitPattern: 'stripes',
    crestStyle: 'shield',
    prestige: 4,
    budgetM: 88,
    formation: '3-5-2',
    tactic: 'contraataque',
    roster: [
      makePlayer('atm-1', 'Jan Oblak', 'POR', 13, 88, 31, 91),
      makePlayer('atm-2', 'José Gimén', 'DEF', 2, 84, 29, 92),
      makePlayer('atm-3', 'Robin Le N', 'DEF', 24, 83, 27, 93),
      makePlayer('atm-4', 'Reinildo M', 'DEF', 23, 81, 30, 94),
      makePlayer('atm-5', 'Samuel Lino', 'MED', 12, 82, 24, 95),
      makePlayer('atm-6', 'Rodrigo De', 'MED', 5, 84, 30, 96),
      makePlayer('atm-7', 'Koke Resur', 'MED', 6, 83, 32, 97),
      makePlayer('atm-8', 'Conor Gall', 'MED', 4, 82, 24, 98),
      makePlayer('atm-9', 'Marcos Llo', 'MED', 14, 84, 29, 99),
      makePlayer('atm-10', 'Antoine Gr', 'DEL', 7, 87, 33, 100),
      makePlayer('atm-11', 'Julián Álv', 'DEL', 19, 86, 24, 101),
      makePlayer('atm-12', 'Alexander S', 'DEL', 9, 82, 28, 102),
      makePlayer('atm-13', 'Pablo Barr', 'MED', 8, 80, 21, 103),
      makePlayer('atm-14', 'Juan Musso', 'POR', 1, 79, 30, 104),
      makePlayer('atm-15', 'Nahuel Mol', 'DEF', 16, 82, 26, 105),
      makePlayer('atm-16', 'Axel Witsel', 'DEF', 20, 81, 35, 106),
      makePlayer('atm-17', 'Ángel Corr', 'DEL', 10, 82, 29, 107),
      makePlayer('atm-18', 'César Azpi', 'DEF', 3, 80, 35, 108),
    ],
  },
  {
    id: 'liv',
    shortName: 'LIV',
    name: 'Liverpool Rojo',
    city: 'Liverpool',
    primaryColor: '#b91c1c',
    secondaryColor: '#7f1d1d',
    accentColor: '#fde047',
    shortsColor: '#b91c1c',
    socksColor: '#b91c1c',
    gkColor: '#10b981',
    kitPattern: 'solid',
    crestStyle: 'shield',
    prestige: 5,
    budgetM: 105,
    formation: '4-3-3',
    tactic: 'presion',
    roster: [
      makePlayer('liv-1', 'Alisson Bec', 'POR', 1, 89, 31, 111),
      makePlayer('liv-2', 'Andy Rober', 'DEF', 26, 84, 30, 112),
      makePlayer('liv-3', 'Virgil Van', 'DEF', 4, 89, 33, 113),
      makePlayer('liv-4', 'Ibrahima K', 'DEF', 5, 84, 25, 114),
      makePlayer('liv-5', 'Trent Alex', 'DEF', 66, 86, 26, 115),
      makePlayer('liv-6', 'Alexis Mac', 'MED', 10, 86, 25, 116),
      makePlayer('liv-7', 'Ryan Grave', 'MED', 38, 83, 22, 117),
      makePlayer('liv-8', 'Dominik Sz', 'MED', 8, 84, 24, 118),
      makePlayer('liv-9', 'Luis Díaz', 'DEL', 7, 85, 27, 119),
      makePlayer('liv-10', 'Diogo Jota', 'DEL', 20, 85, 27, 120),
      makePlayer('liv-11', 'Mohamed Sa', 'DEL', 11, 89, 32, 121),
      makePlayer('liv-12', 'Cody Gakpo', 'DEL', 18, 83, 25, 122),
      makePlayer('liv-13', 'Curtis Jon', 'MED', 17, 80, 23, 123),
      makePlayer('liv-14', 'Caoimhín K', 'POR', 62, 79, 25, 124),
      makePlayer('liv-15', 'Darwin Núñ', 'DEL', 9, 83, 25, 125),
      makePlayer('liv-16', 'Wataru Endō', 'MED', 3, 81, 31, 126),
      makePlayer('liv-17', 'Harvey Ell', 'MED', 19, 81, 21, 127),
      makePlayer('liv-18', 'Kostas Tsi', 'DEF', 21, 80, 28, 128),
    ],
  },
  {
    id: 'psg',
    shortName: 'PSG',
    name: 'Paris Azul',
    city: 'París',
    primaryColor: '#0f2757',
    secondaryColor: '#dc2626',
    accentColor: '#ffffff',
    shortsColor: '#0f2757',
    socksColor: '#0f2757',
    gkColor: '#eab308',
    kitPattern: 'sash',
    crestStyle: 'circle',
    prestige: 5,
    budgetM: 135,
    formation: '4-3-3',
    tactic: 'ofensivo',
    roster: [
      makePlayer('psg-1', 'Gianluigi D', 'POR', 99, 88, 25, 131),
      makePlayer('psg-2', 'Nuno Mend', 'DEF', 25, 84, 22, 132),
      makePlayer('psg-3', 'Marquinhos', 'DEF', 5, 87, 30, 133),
      makePlayer('psg-4', 'Willian Pa', 'DEF', 51, 82, 23, 134),
      makePlayer('psg-5', 'Achraf Hak', 'DEF', 2, 86, 26, 135),
      makePlayer('psg-6', 'Vitinha F', 'MED', 17, 86, 24, 136),
      makePlayer('psg-7', 'João Neves', 'MED', 87, 83, 20, 137),
      makePlayer('psg-8', 'Fabián Ruiz', 'MED', 8, 83, 28, 138),
      makePlayer('psg-9', 'Bradley Ba', 'DEL', 29, 84, 22, 139),
      makePlayer('psg-10', 'Ousmane D', 'DEL', 10, 86, 27, 140),
      makePlayer('psg-11', 'Gonçalo R', 'DEL', 9, 82, 23, 141),
      makePlayer('psg-12', 'Warren Z-E', 'MED', 33, 82, 19, 142),
      makePlayer('psg-13', 'Lee Kang-In', 'DEL', 19, 81, 23, 143),
      makePlayer('psg-14', 'Matvey Saf', 'POR', 39, 79, 25, 144),
      makePlayer('psg-15', 'Lucas Hern', 'DEF', 21, 84, 28, 145),
      makePlayer('psg-16', 'Marco Asen', 'DEL', 11, 82, 28, 146),
      makePlayer('psg-17', 'Randal Kol', 'DEL', 23, 82, 25, 147),
      makePlayer('psg-18', 'Lucas Beral', 'DEF', 35, 80, 21, 148),
    ],
  },
  {
    id: 'int',
    shortName: 'INT',
    name: 'Inter Milán',
    city: 'Milán',
    primaryColor: '#1d4ed8',
    secondaryColor: '#09090b',
    accentColor: '#facc15',
    shortsColor: '#09090b',
    socksColor: '#09090b',
    gkColor: '#22c55e',
    kitPattern: 'stripes',
    crestStyle: 'diamond',
    prestige: 4,
    budgetM: 92,
    formation: '3-5-2',
    tactic: 'equilibrado',
    roster: [
      makePlayer('int-1', 'Yann Sommer', 'POR', 1, 86, 35, 151),
      makePlayer('int-2', 'Alessandro B', 'DEF', 95, 87, 25, 152),
      makePlayer('int-3', 'Francesco A', 'DEF', 15, 84, 35, 153),
      makePlayer('int-4', 'Benjamin P', 'DEF', 28, 84, 28, 154),
      makePlayer('int-5', 'Federico D', 'MED', 32, 85, 27, 155),
      makePlayer('int-6', 'Nicolò Bar', 'MED', 23, 87, 27, 156),
      makePlayer('int-7', 'Hakan Çalh', 'MED', 20, 86, 30, 157),
      makePlayer('int-8', 'Henrikh Mk', 'MED', 22, 83, 35, 158),
      makePlayer('int-9', 'Denzel Dum', 'MED', 2, 83, 28, 159),
      makePlayer('int-10', 'Lautaro M', 'DEL', 10, 89, 27, 160),
      makePlayer('int-11', 'Marcus Thu', 'DEL', 9, 85, 27, 161),
      makePlayer('int-12', 'Davide Fra', 'MED', 16, 82, 25, 162),
      makePlayer('int-13', 'Mehdi Tare', 'DEL', 99, 80, 32, 163),
      makePlayer('int-14', 'Josep Mart', 'POR', 13, 78, 26, 164),
      makePlayer('int-15', 'Stefan de V', 'DEF', 6, 83, 32, 165),
      makePlayer('int-16', 'Piotr Ziel', 'MED', 7, 83, 30, 166),
      makePlayer('int-17', 'Carlos Aug', 'DEF', 30, 81, 25, 167),
      makePlayer('int-18', 'Yann Bisse', 'DEF', 31, 80, 23, 168),
    ],
  },
  {
    id: 'ars',
    shortName: 'ARS',
    name: 'Arsenal Cañoneros',
    city: 'Londres',
    primaryColor: '#dc2626',
    secondaryColor: '#f8fafc',
    accentColor: '#facc15',
    shortsColor: '#f8fafc',
    socksColor: '#dc2626',
    gkColor: '#06b6d4',
    kitPattern: 'solid',
    crestStyle: 'shield',
    prestige: 5,
    budgetM: 118,
    formation: '4-3-3',
    tactic: 'presion',
    roster: [
      makePlayer('ars-1', 'David Raya', 'POR', 22, 86, 29, 171),
      makePlayer('ars-2', 'Riccardo Ca', 'DEF', 33, 82, 22, 172),
      makePlayer('ars-3', 'Gabriel Mag', 'DEF', 6, 87, 26, 173),
      makePlayer('ars-4', 'Ben White', 'DEF', 4, 85, 27, 174),
      makePlayer('ars-5', 'Jurriën Tim', 'DEF', 12, 83, 23, 175),
      makePlayer('ars-6', 'Declan Rice', 'MED', 41, 88, 25, 176),
      makePlayer('ars-7', 'Martin Øde', 'MED', 8, 89, 25, 177),
      makePlayer('ars-8', 'Mikel Meri', 'MED', 23, 84, 28, 178),
      makePlayer('ars-9', 'Gabriel Mar', 'DEL', 11, 84, 23, 179),
      makePlayer('ars-10', 'Kai Havertz', 'DEL', 29, 85, 25, 180),
      makePlayer('ars-11', 'Bukayo Saka', 'DEL', 7, 88, 23, 181),
      makePlayer('ars-12', 'Leandro Tro', 'DEL', 19, 83, 29, 182),
      makePlayer('ars-13', 'Gabriel Jes', 'DEL', 9, 82, 27, 183),
      makePlayer('ars-14', 'Thomas Par', 'MED', 5, 83, 31, 184),
      makePlayer('ars-15', 'Ethan Nwan', 'MED', 53, 78, 17, 185),
      makePlayer('ars-16', 'Myles Lewis', 'DEF', 49, 78, 18, 186),
      makePlayer('ars-17', 'Jorginho F', 'MED', 20, 81, 32, 187),
      makePlayer('ars-18', 'Neto Murar', 'POR', 32, 78, 35, 188),
    ],
  },
  {
    id: 'juv',
    shortName: 'JUV',
    name: 'Turín Blanquinegro',
    city: 'Turín',
    primaryColor: '#f8fafc',
    secondaryColor: '#09090b',
    accentColor: '#eab308',
    shortsColor: '#09090b',
    socksColor: '#f8fafc',
    gkColor: '#f97316',
    kitPattern: 'stripes',
    crestStyle: 'shield',
    prestige: 4,
    budgetM: 90,
    formation: '4-2-3-1',
    tactic: 'equilibrado',
    roster: [
      makePlayer('juv-1', 'Michele Di', 'POR', 29, 84, 27, 191),
      makePlayer('juv-2', 'Andrea Cam', 'DEF', 27, 83, 24, 192),
      makePlayer('juv-3', 'Gleison Bre', 'DEF', 3, 86, 27, 193),
      makePlayer('juv-4', 'Pierre Kal', 'DEF', 15, 82, 24, 194),
      makePlayer('juv-5', 'Federico Ga', 'DEF', 4, 81, 26, 195),
      makePlayer('juv-6', 'Manuel Loc', 'MED', 5, 83, 26, 196),
      makePlayer('juv-7', 'Khéphren Th', 'MED', 19, 83, 23, 197),
      makePlayer('juv-8', 'Kenan Yıld', 'MED', 10, 82, 19, 198),
      makePlayer('juv-9', 'Teun Koop', 'MED', 8, 85, 26, 199),
      makePlayer('juv-10', 'Nico Gonz', 'MED', 11, 82, 26, 200),
      makePlayer('juv-11', 'Dušan Vlah', 'DEL', 9, 86, 24, 201),
      makePlayer('juv-12', 'Francisco C', 'DEL', 7, 82, 21, 202),
      makePlayer('juv-13', 'Weston McK', 'MED', 16, 81, 26, 203),
      makePlayer('juv-14', 'Douglas Lu', 'MED', 26, 82, 26, 204),
      makePlayer('juv-15', 'Timothy We', 'DEL', 22, 80, 24, 205),
      makePlayer('juv-16', 'Juan Cabal', 'DEF', 32, 79, 23, 206),
      makePlayer('juv-17', 'Nicolò Fag', 'MED', 21, 80, 23, 207),
      makePlayer('juv-18', 'Mattia Per', 'POR', 1, 79, 32, 208),
    ],
  },
  {
    id: 'che',
    shortName: 'CHE',
    name: 'Chelsea Azul',
    city: 'Londres',
    primaryColor: '#1d4ed8',
    secondaryColor: '#0f172a',
    accentColor: '#f8fafc',
    shortsColor: '#1d4ed8',
    socksColor: '#f8fafc',
    gkColor: '#eab308',
    kitPattern: 'solid',
    crestStyle: 'circle',
    prestige: 4,
    budgetM: 132,
    formation: '4-2-3-1',
    tactic: 'ofensivo',
    roster: [
      makePlayer('che-1', 'Robert Sán', 'POR', 1, 82, 26, 211),
      makePlayer('che-2', 'Marc Cucur', 'DEF', 3, 83, 26, 212),
      makePlayer('che-3', 'Levi Colw', 'DEF', 6, 82, 21, 213),
      makePlayer('che-4', 'Wesley Fof', 'DEF', 29, 82, 23, 214),
      makePlayer('che-5', 'Malo Gusto', 'DEF', 27, 82, 21, 215),
      makePlayer('che-6', 'Moisés Cai', 'MED', 25, 86, 23, 216),
      makePlayer('che-7', 'Enzo Fern', 'MED', 8, 84, 23, 217),
      makePlayer('che-8', 'Pedro Neto', 'MED', 7, 83, 24, 218),
      makePlayer('che-9', 'João Félix', 'MED', 14, 83, 25, 219),
      makePlayer('che-10', 'Noni Madu', 'MED', 11, 81, 22, 220),
      makePlayer('che-11', 'Nicolas Jac', 'DEL', 15, 83, 23, 221),
      makePlayer('che-12', 'Christopher', 'DEL', 18, 84, 27, 222),
      makePlayer('che-13', 'Reece Jam', 'DEF', 24, 85, 24, 223),
      makePlayer('che-14', 'Roméo Lav', 'MED', 45, 80, 20, 224),
      makePlayer('che-15', 'Jadon San', 'DEL', 19, 82, 24, 225),
      makePlayer('che-16', 'Benoît Bad', 'DEF', 5, 80, 23, 226),
      makePlayer('che-17', 'Kiernan De', 'MED', 22, 79, 26, 227),
      makePlayer('che-18', 'Filip Jör', 'POR', 12, 78, 22, 228),
    ],
  },
  {
    id: 'bvb',
    shortName: 'BVB',
    name: 'Dortmund Amarillo',
    city: 'Dortmund',
    primaryColor: '#facc15',
    secondaryColor: '#09090b',
    accentColor: '#09090b',
    shortsColor: '#09090b',
    socksColor: '#facc15',
    gkColor: '#10b981',
    kitPattern: 'halves',
    crestStyle: 'circle',
    prestige: 4,
    budgetM: 86,
    formation: '4-2-3-1',
    tactic: 'contraataque',
    roster: [
      makePlayer('bvb-1', 'Alexander M', 'POR', 33, 79, 33, 231),
      makePlayer('bvb-2', 'Ramy Bense', 'DEF', 5, 80, 29, 232),
      makePlayer('bvb-3', 'Nico Schlot', 'DEF', 4, 85, 24, 233),
      makePlayer('bvb-4', 'Waldemar An', 'DEF', 3, 82, 28, 234),
      makePlayer('bvb-5', 'Julian Ry', 'DEF', 26, 81, 27, 235),
      makePlayer('bvb-6', 'Emre Can', 'MED', 23, 82, 30, 236),
      makePlayer('bvb-7', 'Pascal Gro', 'MED', 13, 83, 33, 237),
      makePlayer('bvb-8', 'Jamie Git', 'MED', 43, 82, 20, 238),
      makePlayer('bvb-9', 'Julian Bra', 'MED', 10, 85, 28, 239),
      makePlayer('bvb-10', 'Donyell Ma', 'MED', 21, 83, 25, 240),
      makePlayer('bvb-11', 'Maximilian', 'DEL', 14, 81, 22, 241),
      makePlayer('bvb-12', 'Marcel Sab', 'MED', 20, 83, 30, 242),
      makePlayer('bvb-13', 'Felix Nme', 'MED', 8, 81, 24, 243),
      makePlayer('bvb-14', 'Niklas Süle', 'DEF', 25, 82, 29, 244),
      makePlayer('bvb-15', 'Yan Couto', 'DEF', 2, 80, 22, 245),
      makePlayer('bvb-16', 'Giovanni R', 'MED', 7, 79, 22, 246),
      makePlayer('bvb-17', 'Julien Dur', 'DEL', 16, 77, 18, 247),
      makePlayer('bvb-18', 'Marcel Lot', 'POR', 35, 76, 23, 248),
    ],
  },
];

// Normalize kitPattern fallback type safety
function cloneClub(c: Club): Club {
  return {
    ...c,
    roster: c.roster.map((p) => ({ ...p, stats: { ...p.stats } })),
  };
}

export function getInitialClubsMap(): Record<string, Club> {
  const map: Record<string, Club> = {};
  BASE_CLUBS.forEach((c) => {
    map[c.id] = cloneClub(c);
  });
  return map;
}

export const BASE_CLUBS_LIST = BASE_CLUBS;

export function createTransferMarketPool(): FootballPlayer[] {
  return [
    makePlayer('mkt-1', 'Florian Wirtz', 'MED', 10, 88, 21, 301),
    makePlayer('mkt-2', 'Viktor Gyökeres', 'DEL', 9, 86, 26, 302),
    makePlayer('mkt-3', 'William Saliba', 'DEF', 2, 87, 23, 303),
    makePlayer('mkt-4', 'Diogo Costa', 'POR', 99, 85, 25, 304),
    makePlayer('mkt-5', 'Rafael Leão', 'DEL', 10, 86, 25, 305),
    makePlayer('mkt-6', 'Nico Williams', 'DEL', 11, 85, 22, 306),
    makePlayer('mkt-7', 'Martín Zubimendi', 'MED', 4, 84, 25, 307),
    makePlayer('mkt-8', 'Theo Hernández', 'DEF', 19, 86, 27, 308),
    makePlayer('mkt-9', 'Cole Palmer', 'MED', 20, 86, 22, 309),
    makePlayer('mkt-10', 'Jeremie Frimpong', 'DEF', 30, 84, 24, 310),
    makePlayer('mkt-11', 'Omar Marmoush', 'DEL', 7, 83, 25, 311),
    makePlayer('mkt-12', 'Mike Maignan', 'POR', 16, 87, 29, 312),
    makePlayer('mkt-13', 'Bruno Guimarães', 'MED', 39, 85, 27, 313),
    makePlayer('mkt-14', 'Jonathan Tah', 'DEF', 4, 84, 28, 314),
    makePlayer('mkt-15', 'Xavi Simons', 'MED', 10, 84, 21, 315),
    makePlayer('mkt-16', 'Endrick Felipe', 'DEL', 16, 80, 18, 316),
    makePlayer('mkt-17', 'Khvicha Kvaratskhelia', 'DEL', 77, 87, 23, 317),
    makePlayer('mkt-18', 'Victor Osimhen', 'DEL', 9, 87, 25, 318),
    makePlayer('mkt-19', 'Alexander Isak', 'DEL', 14, 86, 25, 319),
    makePlayer('mkt-20', 'Emiliano Martínez', 'POR', 23, 87, 32, 320),
    makePlayer('mkt-21', 'Ollie Watkins', 'DEL', 11, 84, 28, 321),
    makePlayer('mkt-22', 'Serhou Guirassy', 'DEL', 9, 84, 28, 322),
    makePlayer('mkt-23', 'Ademola Lookman', 'DEL', 11, 84, 27, 323),
    makePlayer('mkt-24', 'Karim Adeyemi', 'DEL', 27, 81, 22, 324),
    makePlayer('mkt-25', 'Kobbie Mainoo', 'MED', 37, 81, 19, 325),
    makePlayer('mkt-26', 'Bruno Fernandes', 'MED', 8, 87, 30, 326),
    makePlayer('mkt-27', 'Tijjani Reijnders', 'MED', 14, 84, 26, 327),
    makePlayer('mkt-28', 'Pedro Porro', 'DEF', 23, 83, 25, 328),
    makePlayer('mkt-29', 'Piero Hincapié', 'DEF', 3, 83, 22, 329),
    makePlayer('mkt-30', 'Murillo Santos', 'DEF', 5, 82, 22, 330),
    makePlayer('mkt-31', 'Leny Yoro', 'DEF', 15, 81, 19, 331),
    makePlayer('mkt-32', 'Giorgi Mamardashvili', 'POR', 25, 84, 24, 332),
    makePlayer('mkt-33', 'Matheus Cunha', 'DEL', 10, 82, 25, 333),
    makePlayer('mkt-34', 'Castello Lukeba', 'DEF', 23, 82, 21, 334),
    makePlayer('mkt-35', 'Benjamin Šeško', 'DEL', 30, 82, 21, 335),
    makePlayer('mkt-36', 'Morgan Rogers', 'MED', 27, 80, 22, 336),
    makePlayer('mkt-37', 'Estêvão Willian', 'DEL', 41, 79, 17, 337),
    makePlayer('mkt-38', 'Franco Mastantuono', 'MED', 30, 78, 17, 338),
    makePlayer('mkt-39', 'Pau Torres', 'DEF', 14, 83, 27, 339),
    makePlayer('mkt-40', 'Gregor Kobel', 'POR', 1, 87, 26, 340),
  ];
}

export function generateLeagueSchedule(clubIds: string[]): LeagueFixture[] {
  const ids = [...clubIds];
  if (ids.length % 2 !== 0) ids.push('BYE');
  const n = ids.length;
  const half = n / 2;
  const fixtures: LeagueFixture[] = [];
  const rot = [...ids];

  // First leg (n - 1 rounds)
  for (let round = 1; round <= n - 1; round++) {
    for (let i = 0; i < half; i++) {
      const a = rot[i];
      const b = rot[n - 1 - i];
      if (a !== 'BYE' && b !== 'BYE') {
        const home = round % 2 === 0 && i === 0 ? b : a;
        const away = home === a ? b : a;
        fixtures.push({
          id: `r${round}-${home}-${away}`,
          round,
          homeClubId: home,
          awayClubId: away,
          played: false,
          homeGoals: 0,
          awayGoals: 0,
        });
      }
    }
    const fixed = rot[0];
    const last = rot.pop()!;
    rot.splice(1, 0, last);
    rot[0] = fixed;
  }

  // Second leg (reversed home/away)
  const firstLegCount = fixtures.length;
  for (let i = 0; i < firstLegCount; i++) {
    const f = fixtures[i];
    fixtures.push({
      id: `r${f.round + (n - 1)}-${f.awayClubId}-${f.homeClubId}`,
      round: f.round + (n - 1),
      homeClubId: f.awayClubId,
      awayClubId: f.homeClubId,
      played: false,
      homeGoals: 0,
      awayGoals: 0,
    });
  }

  return fixtures;
}

export function createInitialStandings(clubIds: string[]): LeagueStanding[] {
  return clubIds.map((clubId) => ({
    clubId,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    gf: 0,
    ga: 0,
    points: 0,
  }));
}

export function sortStandings(standings: LeagueStanding[]): LeagueStanding[] {
  return [...standings].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const dgA = a.gf - a.ga;
    const dgB = b.gf - b.ga;
    if (dgB !== dgA) return dgB - dgA;
    return b.gf - a.gf;
  });
}

export function getClubAverageOvr(club: Club): number {
  const starters = club.roster.slice(0, 11);
  if (starters.length === 0) return 75;
  const total = starters.reduce((acc, p) => acc + p.ovr, 0);
  return Math.round(total / starters.length);
}

export function simulateAiMatchResult(
  homeClub: Club,
  awayClub: Club
): { homeGoals: number; awayGoals: number; scorers: Array<{ clubId: string; playerName: string; minute: number }> } {
  const homeStrength =
    getClubAverageOvr(homeClub) +
    2.2 +
    (homeClub.tactic === 'ofensivo' ? 1.2 : homeClub.tactic === 'contraataque' ? 0.5 : 0);
  const awayStrength =
    getClubAverageOvr(awayClub) +
    (awayClub.tactic === 'ofensivo' ? 1.2 : awayClub.tactic === 'contraataque' ? 0.5 : 0);

  const diff = (homeStrength - awayStrength) * 0.08;
  const lambdaHome = Math.max(0.45, Math.min(3.6, 1.45 + diff));
  const lambdaAway = Math.max(0.35, Math.min(3.3, 1.2 - diff * 0.8));

  const samplePoisson = (lambda: number): number => {
    const L = Math.exp(-lambda);
    let k = 0;
    let p = 1;
    do {
      k++;
      p *= Math.random();
    } while (p > L && k < 7);
    return Math.min(6, k - 1);
  };

  const homeGoals = samplePoisson(lambdaHome);
  const awayGoals = samplePoisson(lambdaAway);
  const scorers: Array<{ clubId: string; playerName: string; minute: number }> = [];

  const matchRatings = new Map<string, number>();
  const ensureClubStats = (club: Club, goalsFor: number, goalsAgainst: number) => {
    club.roster.slice(0, 11).forEach((p, idx) => {
      const s = p.seasonStats ? { ...p.seasonStats } : createEmptyPlayerSeasonStats();
      s.matchesPlayed += 1;
      s.minutesPlayed += idx === 0 ? 90 : 72 + Math.floor(Math.random() * 19);
      if (p.pos === 'POR') {
        s.saves += Math.max(0, Math.round(goalsAgainst * 1.4 + Math.random() * 4));
        if (goalsAgainst === 0) s.cleanSheets += 1;
        s.passesAttempted += 14 + Math.floor(Math.random() * 12);
        s.passesCompleted += 10 + Math.floor(Math.random() * 10);
      } else {
        const passBase = p.pos === 'MED' ? 38 : p.pos === 'DEF' ? 30 : 20;
        const att = passBase + Math.floor(Math.random() * 18);
        const compPct = 0.72 + (p.stats.pas - 65) * 0.005;
        s.passesAttempted += att;
        s.passesCompleted += Math.min(att, Math.round(att * Math.min(0.95, Math.max(0.65, compPct))));
        if (p.pos === 'DEL' || p.pos === 'MED') {
          const sh = (p.pos === 'DEL' ? 2 : 1) + Math.floor(Math.random() * 3);
          s.shots += sh;
          s.shotsOnTarget += Math.min(sh, Math.floor(sh * (0.4 + Math.random() * 0.3)));
        }
        if (p.pos === 'DEF' || p.pos === 'MED') {
          s.tackles += (p.pos === 'DEF' ? 2 : 1) + Math.floor(Math.random() * 3);
          s.interceptions += Math.floor(Math.random() * 3);
        }
        if (Math.random() < (p.pos === 'DEF' ? 0.16 : 0.09)) {
          s.yellowCards += 1;
        }
      }
      const baseRat =
        6.4 +
        (goalsFor > goalsAgainst ? 0.45 : goalsFor === goalsAgainst ? 0.1 : -0.2) +
        (p.pos === 'POR' && goalsAgainst === 0 ? 0.6 : 0) +
        Math.random() * 0.9;
      matchRatings.set(p.id, baseRat);
      p.seasonStats = s;
    });
  };

  ensureClubStats(homeClub, homeGoals, awayGoals);
  ensureClubStats(awayClub, awayGoals, homeGoals);

  const pickScorer = (club: Club) => {
    const attackers = club.roster.slice(0, 11).filter((p) => p.pos === 'DEL' || p.pos === 'MED');
    const pool = attackers.length > 0 ? attackers : club.roster.slice(1, 11);
    const chosen = pool[Math.floor(Math.random() * pool.length)] ?? club.roster[0];
    chosen.goals += 1;
    if (chosen.seasonStats) {
      chosen.seasonStats.goals += 1;
      chosen.seasonStats.shots += 1;
      chosen.seasonStats.shotsOnTarget += 1;
    }
    matchRatings.set(chosen.id, (matchRatings.get(chosen.id) ?? 6.8) + 1.05);
    if (Math.random() < 0.72 && pool.length > 1) {
      const assister = pool.find((p) => p.id !== chosen.id) ?? pool[0];
      assister.assists += 1;
      if (assister.seasonStats) assister.seasonStats.assists += 1;
      matchRatings.set(assister.id, (matchRatings.get(assister.id) ?? 6.8) + 0.55);
    }
    return chosen.name;
  };

  for (let i = 0; i < homeGoals; i++) {
    scorers.push({
      clubId: homeClub.id,
      playerName: pickScorer(homeClub),
      minute: 4 + Math.floor(Math.random() * 85),
    });
  }
  for (let i = 0; i < awayGoals; i++) {
    scorers.push({
      clubId: awayClub.id,
      playerName: pickScorer(awayClub),
      minute: 4 + Math.floor(Math.random() * 85),
    });
  }
  scorers.sort((a, b) => a.minute - b.minute);

  let topMvp: FootballPlayer | null = null;
  let topScore = -1;
  [...homeClub.roster.slice(0, 11), ...awayClub.roster.slice(0, 11)].forEach((p) => {
    const finalRat = Math.min(9.9, Math.max(5.5, Number((matchRatings.get(p.id) ?? 6.5).toFixed(1))));
    if (p.seasonStats) {
      p.seasonStats.ratingSum = Number((p.seasonStats.ratingSum + finalRat).toFixed(2));
      p.seasonStats.ratingCount += 1;
    }
    if (finalRat > topScore) {
      topScore = finalRat;
      topMvp = p;
    }
  });
  if (topMvp && (topMvp as FootballPlayer).seasonStats) {
    (topMvp as FootballPlayer).seasonStats!.mvpCount += 1;
  }

  return { homeGoals, awayGoals, scorers };
}

export function applyMatchToStandings(
  standings: LeagueStanding[],
  homeClubId: string,
  awayClubId: string,
  homeGoals: number,
  awayGoals: number
): LeagueStanding[] {
  return standings.map((row) => {
    if (row.clubId !== homeClubId && row.clubId !== awayClubId) return row;
    const isHome = row.clubId === homeClubId;
    const gf = isHome ? homeGoals : awayGoals;
    const ga = isHome ? awayGoals : homeGoals;
    const won = gf > ga ? 1 : 0;
    const drawn = gf === ga ? 1 : 0;
    const lost = gf < ga ? 1 : 0;
    return {
      ...row,
      played: row.played + 1,
      won: row.won + won,
      drawn: row.drawn + drawn,
      lost: row.lost + lost,
      gf: row.gf + gf,
      ga: row.ga + ga,
      points: row.points + won * 3 + drawn,
    };
  });
}

export function createNewManagerSave(clubId: string): ManagerSaveState {
  const clubs = getInitialClubsMap();
  const ids = Object.keys(clubs);
  return {
    clubId,
    season: 1,
    currentRound: 1,
    morale: 82,
    boardConfidence: 78,
    trainingUsedThisRound: false,
    clubs,
    standings: createInitialStandings(ids),
    fixtures: generateLeagueSchedule(ids),
    transferMarket: createTransferMarketPool(),
    trophies: 0,
  };
}

export function createNewCareerSave(params: {
  name: string;
  number: number;
  pos: Exclude<PlayerPosition, 'POR'>;
  clubId: string;
  hairColor: string;
  skinColor: string;
}): CareerSaveState {
  const clubs = getInitialClubsMap();
  const baseStats: PlayerAttributes =
    params.pos === 'DEL'
      ? { pac: 78, sho: 77, pas: 71, dri: 77, def: 46, phy: 69 }
      : params.pos === 'MED'
      ? { pac: 74, sho: 71, pas: 79, dri: 78, def: 62, phy: 70 }
      : { pac: 75, sho: 58, pas: 72, dri: 68, def: 78, phy: 77 };

  const customPlayer: FootballPlayer = ensurePlayerSeasonStats({
    id: 'career-star',
    name: params.name.trim() || 'Mateo Silva',
    pos: params.pos,
    number: params.number,
    ovr: computeOvr(params.pos, baseStats),
    stats: baseStats,
    age: 19,
    valueM: 18,
    stamina: 100,
    goals: 0,
    assists: 0,
    hairColor: params.hairColor,
    skinColor: params.skinColor,
    isCustomCareer: true,
    seasonStats: createEmptyPlayerSeasonStats(),
  });

  // Put custom star into starting lineup (replace weakest player of same position)
  const club = clubs[params.clubId];
  const replaceIdx = club.roster.findIndex((p, idx) => idx > 0 && idx < 11 && p.pos === params.pos);
  if (replaceIdx >= 0) {
    club.roster[replaceIdx] = customPlayer;
  } else {
    club.roster[10] = customPlayer;
  }

  const ids = Object.keys(clubs);
  return {
    player: customPlayer,
    clubId: params.clubId,
    season: 1,
    currentRound: 1,
    level: 1,
    xp: 0,
    xpNext: 120,
    skillPoints: 2,
    reputation: 25,
    matchesPlayed: 0,
    matchRatingAvg: 7.1,
    trainingUsedThisRound: false,
    clubs,
    standings: createInitialStandings(ids),
    fixtures: generateLeagueSchedule(ids),
    offers: [],
    trophies: 0,
  };
}

const SAVE_KEY = 'futbol_pro_liga_mundial_v1';

function dedupePlayersById(players: FootballPlayer[]): FootballPlayer[] {
  const seen = new Set<string>();
  const result: FootballPlayer[] = [];
  for (const p of players) {
    if (!p || !p.id || seen.has(p.id)) continue;
    seen.add(p.id);
    result.push(p);
  }
  return result;
}

export function sanitizeManagerSave(mgr: ManagerSaveState): ManagerSaveState {
  const ownedIds = new Set<string>();
  const baseMap = getInitialClubsMap();
  const sanitizedClubs: Record<string, Club> = {};
  for (const [cid, club] of Object.entries(mgr.clubs ?? {})) {
    const cleanRoster = dedupePlayersById(club.roster ?? []).map((p) =>
      ensurePlayerSeasonStats(applyRealPhysicalProfile(p))
    );
    const baseClub = baseMap[cid];
    if (baseClub) {
      const existingIds = new Set(cleanRoster.map((p) => p.id));
      for (const bp of baseClub.roster) {
        if (!existingIds.has(bp.id) && cleanRoster.length < 18) {
          cleanRoster.push(ensurePlayerSeasonStats({ ...bp, stats: { ...bp.stats } }));
          existingIds.add(bp.id);
        }
      }
    }
    for (const p of cleanRoster) ownedIds.add(p.id);
    sanitizedClubs[cid] = { ...club, roster: cleanRoster };
  }
  const existingMarket = dedupePlayersById(mgr.transferMarket ?? [])
    .filter((p) => !ownedIds.has(p.id))
    .map((p) => ensurePlayerSeasonStats(applyRealPhysicalProfile(p)));
  const existingMarketIds = new Set(existingMarket.map((p) => p.id));
  const extraPool = createTransferMarketPool().filter(
    (p) => !ownedIds.has(p.id) && !existingMarketIds.has(p.id)
  );
  return {
    ...mgr,
    clubs: sanitizedClubs,
    transferMarket: [...existingMarket, ...extraPool],
  };
}

export function getAllTeamsMap(
  customTeams?: Record<string, Club>
): Record<string, Club> {
  const base = getInitialClubsMap();
  const result: Record<string, Club> = {};
  for (const [id, club] of Object.entries(base)) {
    result[id] = { ...club, teamType: 'club' };
  }
  for (const nat of NATIONAL_TEAMS_LIST) {
    result[nat.id] = cloneTeam(nat);
  }
  if (customTeams) {
    for (const [id, custom] of Object.entries(customTeams)) {
      if (custom && custom.id) {
        result[id] = cloneTeam(custom);
      }
    }
  }
  return result;
}

export function loadFutbolSave(): FutbolSaveRoot {
  const defaultMissions = createDefaultMissionState();
  const defaultRanking = createDefaultSeasonRanking();
  const defaultStory: StoryProgressState = {
    completedChapters: {},
    completedChallenges: {},
  };
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FutbolSaveRoot;
      if (parsed && typeof parsed === 'object') {
        const manager = parsed.manager ? sanitizeManagerSave(parsed.manager) : null;
        let career = parsed.career ?? null;
        if (career && career.clubs) {
          const cleanClubs: Record<string, Club> = {};
          for (const [cid, club] of Object.entries(career.clubs)) {
            cleanClubs[cid] = {
              ...club,
              roster: dedupePlayersById(club.roster ?? []).map((p) =>
                ensurePlayerSeasonStats(applyRealPhysicalProfile(p))
              ),
            };
          }
          career = {
            ...career,
            player: ensurePlayerSeasonStats(applyRealPhysicalProfile(career.player)),
            clubs: cleanClubs,
          };
        }
        const todayKey = getTodayKey();
        const rawMissions = parsed.missions ?? defaultMissions;
        const isSameDay = rawMissions.dayKey === todayKey;
        const missions: MissionProgressState = {
          dayKey: todayKey,
          counters: { ...createEmptyMetricMap(), ...(rawMissions.counters ?? {}) },
          dailyCounters: isSameDay
            ? { ...createEmptyMetricMap(), ...(rawMissions.dailyCounters ?? {}) }
            : createEmptyMetricMap(),
          claimedIds: isSameDay
            ? rawMissions.claimedIds ?? []
            : (rawMissions.claimedIds ?? []).filter((id) => !id.startsWith('d-')),
          coins: typeof rawMissions.coins === 'number' ? rawMissions.coins : 250,
          xp: typeof rawMissions.xp === 'number' ? rawMissions.xp : 0,
        };
        return {
          manager,
          career,
          quickMatchStats: parsed.quickMatchStats ?? { played: 0, wins: 0, goalsScored: 0 },
          cup: parsed.cup ?? null,
          story: {
            completedChapters: parsed.story?.completedChapters ?? {},
            completedChallenges: parsed.story?.completedChallenges ?? {},
          },
          customTeams: parsed.customTeams ?? {},
          missions,
          seasonRanking: { ...defaultRanking, ...(parsed.seasonRanking ?? {}) },
          selectedStadiumId: parsed.selectedStadiumId ?? 'estadio_pro',
          preferredWeather: parsed.preferredWeather ?? 'soleado',
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    manager: null,
    career: null,
    quickMatchStats: { played: 0, wins: 0, goalsScored: 0 },
    cup: null,
    story: defaultStory,
    customTeams: {},
    missions: defaultMissions,
    seasonRanking: defaultRanking,
    selectedStadiumId: 'estadio_pro',
    preferredWeather: 'soleado',
  };
}

export function saveFutbolRoot(data: FutbolSaveRoot): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

// Official FIFA international stadium pitch dimensions (105 m × 68 m)
// Rendered at exact 2100 × 1360 px world pitch dimensions (20 px per meter)
export const PITCH_W = 105;
export const PITCH_H = 68;
export const PITCH_PIXEL_W = 2100;
export const PITCH_PIXEL_H = 1360;
export const PITCH_PX_PER_METER = PITCH_PIXEL_W / PITCH_W;

export type CameraMode =
  | 'broadcast'
  | 'pro_3d'
  | 'free_kick'
  | 'penalty'
  | 'goalkeeper'
  | 'replay'
  | 'cinematic';

export interface CameraConfig {
  camBack: number;
  camHeight: number;
  lateralOffset: number;
  focalHMult: number;
  focalVMult: number;
  pitchTopRatio: number;
  zoomPushBack?: number;
  zoomPushHeight?: number;
}

export const CAMERA_CONFIGS: Record<CameraMode, CameraConfig> = {
  broadcast: {
    camBack: 0,
    camHeight: 0,
    lateralOffset: 0,
    focalHMult: 1.0,
    focalVMult: 1.0,
    pitchTopRatio: 0.17,
  },
  pro_3d: {
    camBack: 9.6,
    camHeight: 3.75,
    lateralOffset: 0,
    focalHMult: 0.85,
    focalVMult: 1.28,
    pitchTopRatio: 0.19,
  },
  free_kick: {
    camBack: 7.4,
    camHeight: 2.75,
    lateralOffset: 1.25,
    focalHMult: 0.86,
    focalVMult: 1.32,
    pitchTopRatio: 0.19,
  },
  penalty: {
    camBack: 6.1,
    camHeight: 2.45,
    lateralOffset: 0.48,
    focalHMult: 0.92,
    focalVMult: 1.38,
    pitchTopRatio: 0.19,
    zoomPushBack: 1.15,
    zoomPushHeight: 0.3,
  },
  goalkeeper: {
    camBack: 3.6,
    camHeight: 2.0,
    lateralOffset: 0.65,
    focalHMult: 0.84,
    focalVMult: 1.24,
    pitchTopRatio: 0.18,
    zoomPushBack: 0.35,
    zoomPushHeight: 0.08,
  },
  replay: {
    camBack: 9.8,
    camHeight: 3.2,
    lateralOffset: 3.8,
    focalHMult: 0.88,
    focalVMult: 1.28,
    pitchTopRatio: 0.18,
  },
  cinematic: {
    camBack: 6.2,
    camHeight: 2.25,
    lateralOffset: 0,
    focalHMult: 1.04,
    focalVMult: 1.44,
    pitchTopRatio: 0.21,
    zoomPushBack: 1.35,
    zoomPushHeight: 0.28,
  },
};

