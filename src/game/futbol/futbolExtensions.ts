import {
  Club,
  computeOvr,
  createEmptyPlayerSeasonStats,
  ensurePlayerSeasonStats,
  FootballPlayer,
  PlayerPosition,
  simulateAiMatchResult,
} from './futbolData';
import { applyRealPhysicalProfile } from './playerPhysicalProfiles';

export type StadiumId =
  | 'estadio_pro'
  | 'coliseo_sur'
  | 'templo_norte'
  | 'arena_dorada'
  | 'parque_real';

export interface StadiumConfig {
  id: StadiumId;
  name: string;
  city: string;
  capacity: string;
  grassPattern: 'stripes' | 'checkerboard' | 'bold_stripes' | 'diagonal';
  ledPrimary: string;
  ledSecondary: string;
  ledAccent: string;
  turfTint: 'classic' | 'emerald' | 'deep' | 'warm';
  atmosphere: string;
}

export const STADIUMS: StadiumConfig[] = [
  {
    id: 'estadio_pro',
    name: 'Estadio Pro Arena',
    city: 'Madrid',
    capacity: '85,000',
    grassPattern: 'stripes',
    ledPrimary: '#071c4a',
    ledSecondary: '#1d4ed8',
    ledAccent: '#38bdf8',
    turfTint: 'classic',
    atmosphere: 'Noche europea eléctrica',
  },
  {
    id: 'coliseo_sur',
    name: 'Coliseo del Sur',
    city: 'Buenos Aires',
    capacity: '78,400',
    grassPattern: 'checkerboard',
    ledPrimary: '#082f49',
    ledSecondary: '#0284c7',
    ledAccent: '#facc15',
    turfTint: 'emerald',
    atmosphere: 'Hinchada ensordecedora',
  },
  {
    id: 'templo_norte',
    name: 'Templo del Norte',
    city: 'Múnich',
    capacity: '75,000',
    grassPattern: 'bold_stripes',
    ledPrimary: '#450a0a',
    ledSecondary: '#dc2626',
    ledAccent: '#fef08a',
    turfTint: 'deep',
    atmosphere: 'Fortaleza alpina',
  },
  {
    id: 'arena_dorada',
    name: 'Arena Dorada',
    city: 'Río de Janeiro',
    capacity: '82,200',
    grassPattern: 'stripes',
    ledPrimary: '#052e16',
    ledSecondary: '#15803d',
    ledAccent: '#facc15',
    turfTint: 'warm',
    atmosphere: 'Carnaval de fútbol',
  },
  {
    id: 'parque_real',
    name: 'Parque Real',
    city: 'París',
    capacity: '68,500',
    grassPattern: 'diagonal',
    ledPrimary: '#1e1b4b',
    ledSecondary: '#4338ca',
    ledAccent: '#f59e0b',
    turfTint: 'classic',
    atmosphere: 'Gala de campeones',
  },
];

export function getStadiumById(id?: StadiumId | string | null): StadiumConfig {
  return STADIUMS.find((s) => s.id === id) ?? STADIUMS[0];
}

function makeNatPlayer(
  id: string,
  name: string,
  pos: PlayerPosition,
  number: number,
  ovrTarget: number,
  age: number,
  hairColor: string,
  skinColor: string
): FootballPlayer {
  const clampStat = (v: number) => Math.max(40, Math.min(99, Math.round(v)));
  const stats =
    pos === 'POR'
      ? {
          pac: clampStat(ovrTarget - 14),
          sho: clampStat(ovrTarget - 22),
          pas: clampStat(ovrTarget - 6),
          dri: clampStat(ovrTarget - 12),
          def: clampStat(ovrTarget + 3),
          phy: clampStat(ovrTarget + 1),
        }
      : pos === 'DEF'
      ? {
          pac: clampStat(ovrTarget - 4),
          sho: clampStat(ovrTarget - 24),
          pas: clampStat(ovrTarget - 6),
          dri: clampStat(ovrTarget - 11),
          def: clampStat(ovrTarget + 3),
          phy: clampStat(ovrTarget + 2),
        }
      : pos === 'MED'
      ? {
          pac: clampStat(ovrTarget - 2),
          sho: clampStat(ovrTarget - 6),
          pas: clampStat(ovrTarget + 3),
          dri: clampStat(ovrTarget + 2),
          def: clampStat(ovrTarget - 10),
          phy: clampStat(ovrTarget - 4),
        }
      : {
          pac: clampStat(ovrTarget + 2),
          sho: clampStat(ovrTarget + 3),
          pas: clampStat(ovrTarget - 5),
          dri: clampStat(ovrTarget + 2),
          def: clampStat(ovrTarget - 36),
          phy: clampStat(ovrTarget - 4),
        };
  const ovr = computeOvr(pos, stats);
  return ensurePlayerSeasonStats(
    applyRealPhysicalProfile({
      id,
      name,
      pos,
      number,
      ovr,
      stats,
      age,
      valueM: Math.max(8, Math.round((ovr - 62) * 3.1)),
      stamina: 100,
      goals: 0,
      assists: 0,
      hairColor,
      skinColor,
      seasonStats: createEmptyPlayerSeasonStats(),
    })
  );
}

export const NATIONAL_TEAMS_LIST: Club[] = [
  {
    id: 'arg',
    shortName: 'ARG',
    name: 'Argentina',
    city: 'Buenos Aires',
    teamType: 'national',
    primaryColor: '#38bdf8',
    secondaryColor: '#ffffff',
    accentColor: '#facc15',
    shortsColor: '#0f172a',
    socksColor: '#ffffff',
    gkColor: '#16a34a',
    kitPattern: 'stripes',
    crestStyle: 'shield',
    prestige: 5,
    budgetM: 180,
    formation: '4-3-3',
    tactic: 'ofensivo',
    roster: [
      makeNatPlayer('arg-1', 'E. Martínez', 'POR', 23, 88, 32, '#1f2937', '#f1c27d'),
      makeNatPlayer('arg-2', 'N. Molina', 'DEF', 26, 82, 26, '#292524', '#f1c27d'),
      makeNatPlayer('arg-3', 'C. Romero', 'DEF', 13, 86, 26, '#1c1917', '#f1c27d'),
      makeNatPlayer('arg-4', 'L. Martínez', 'DEF', 25, 85, 26, '#292524', '#f1c27d'),
      makeNatPlayer('arg-5', 'N. Tagliafico', 'DEF', 3, 82, 32, '#1c1917', '#ffdbac'),
      makeNatPlayer('arg-6', 'R. De Paul', 'MED', 7, 85, 30, '#92400e', '#f1c27d'),
      makeNatPlayer('arg-7', 'E. Fernández', 'MED', 24, 84, 24, '#1c1917', '#f1c27d'),
      makeNatPlayer('arg-8', 'A. Mac Allister', 'MED', 20, 86, 26, '#b45309', '#ffdbac'),
      makeNatPlayer('arg-9', 'L. Messi', 'DEL', 10, 91, 37, '#292524', '#ffdbac'),
      makeNatPlayer('arg-10', 'L. Martínez', 'DEL', 22, 89, 27, '#1c1917', '#f1c27d'),
      makeNatPlayer('arg-11', 'J. Álvarez', 'DEL', 9, 86, 25, '#292524', '#ffdbac'),
      makeNatPlayer('arg-12', 'G. Rulli', 'POR', 12, 80, 32, '#292524', '#ffdbac'),
      makeNatPlayer('arg-13', 'N. Otamendi', 'DEF', 19, 81, 36, '#1c1917', '#e0ac69'),
      makeNatPlayer('arg-14', 'A. Garnacho', 'DEL', 17, 81, 20, '#d97706', '#ffdbac'),
    ],
  },
  {
    id: 'esp',
    shortName: 'ESP',
    name: 'España',
    city: 'Madrid',
    teamType: 'national',
    primaryColor: '#dc2626',
    secondaryColor: '#facc15',
    accentColor: '#1e3a8a',
    shortsColor: '#1e3a8a',
    socksColor: '#dc2626',
    gkColor: '#0ea5e9',
    kitPattern: 'solid',
    crestStyle: 'crown',
    prestige: 5,
    budgetM: 175,
    formation: '4-3-3',
    tactic: 'equilibrado',
    roster: [
      makeNatPlayer('esp-1', 'Unai Simón', 'POR', 23, 86, 27, '#292524', '#ffdbac'),
      makeNatPlayer('esp-2', 'D. Carvajal', 'DEF', 2, 86, 33, '#292524', '#f1c27d'),
      makeNatPlayer('esp-3', 'R. Le Normand', 'DEF', 3, 84, 28, '#451a03', '#ffdbac'),
      makeNatPlayer('esp-4', 'A. Laporte', 'DEF', 14, 84, 30, '#78350f', '#ffdbac'),
      makeNatPlayer('esp-5', 'M. Cucurella', 'DEF', 24, 84, 26, '#1c1917', '#ffdbac'),
      makeNatPlayer('esp-6', 'Rodri', 'MED', 16, 91, 28, '#292524', '#ffdbac'),
      makeNatPlayer('esp-7', 'Pedri', 'MED', 20, 87, 22, '#1c1917', '#ffdbac'),
      makeNatPlayer('esp-8', 'Fabián Ruiz', 'MED', 8, 86, 28, '#292524', '#ffdbac'),
      makeNatPlayer('esp-9', 'Lamine Yamal', 'DEL', 19, 87, 18, '#111827', '#c68642'),
      makeNatPlayer('esp-10', 'Á. Morata', 'DEL', 7, 84, 32, '#1c1917', '#ffdbac'),
      makeNatPlayer('esp-11', 'Nico Williams', 'DEL', 17, 86, 22, '#09090b', '#6f4224'),
      makeNatPlayer('esp-12', 'D. Raya', 'POR', 1, 84, 29, '#292524', '#ffdbac'),
      makeNatPlayer('esp-13', 'Dani Olmo', 'MED', 10, 86, 26, '#451a03', '#ffdbac'),
      makeNatPlayer('esp-14', 'M. Oyarzabal', 'DEL', 21, 83, 27, '#292524', '#ffdbac'),
    ],
  },
  {
    id: 'bra',
    shortName: 'BRA',
    name: 'Brasil',
    city: 'Río de Janeiro',
    teamType: 'national',
    primaryColor: '#facc15',
    secondaryColor: '#16a34a',
    accentColor: '#1d4ed8',
    shortsColor: '#1d4ed8',
    socksColor: '#ffffff',
    gkColor: '#0f172a',
    kitPattern: 'solid',
    crestStyle: 'shield',
    prestige: 5,
    budgetM: 175,
    formation: '4-2-3-1',
    tactic: 'ofensivo',
    roster: [
      makeNatPlayer('bra-1', 'Alisson', 'POR', 1, 89, 32, '#451a03', '#f1c27d'),
      makeNatPlayer('bra-2', 'Danilo', 'DEF', 2, 82, 33, '#111827', '#c68642'),
      makeNatPlayer('bra-3', 'Marquinhos', 'DEF', 4, 87, 30, '#111827', '#d8a675'),
      makeNatPlayer('bra-4', 'Éder Militão', 'DEF', 3, 86, 27, '#09090b', '#8d5524'),
      makeNatPlayer('bra-5', 'W. Arana', 'DEF', 6, 81, 27, '#111827', '#c68642'),
      makeNatPlayer('bra-6', 'B. Guimarães', 'MED', 5, 86, 27, '#1c1917', '#f1c27d'),
      makeNatPlayer('bra-7', 'L. Paquetá', 'MED', 8, 84, 27, '#111827', '#d8a675'),
      makeNatPlayer('bra-8', 'Raphinha', 'MED', 11, 87, 28, '#111827', '#c68642'),
      makeNatPlayer('bra-9', 'Vinícius Jr', 'DEL', 7, 91, 24, '#09090b', '#6f4224'),
      makeNatPlayer('bra-10', 'Rodrygo', 'DEL', 10, 87, 24, '#09090b', '#8d5524'),
      makeNatPlayer('bra-11', 'Endrick', 'DEL', 9, 82, 18, '#09090b', '#6f4224'),
      makeNatPlayer('bra-12', 'Ederson', 'POR', 23, 87, 31, '#1c1917', '#e0ac69'),
      makeNatPlayer('bra-13', 'Gabriel', 'DEF', 14, 86, 27, '#09090b', '#8d5524'),
      makeNatPlayer('bra-14', 'Savinho', 'DEL', 20, 82, 20, '#111827', '#c68642'),
    ],
  },
  {
    id: 'fra',
    shortName: 'FRA',
    name: 'Francia',
    city: 'París',
    teamType: 'national',
    primaryColor: '#1d4ed8',
    secondaryColor: '#ffffff',
    accentColor: '#ef4444',
    shortsColor: '#ffffff',
    socksColor: '#dc2626',
    gkColor: '#eab308',
    kitPattern: 'solid',
    crestStyle: 'circle',
    prestige: 5,
    budgetM: 185,
    formation: '4-3-3',
    tactic: 'contraataque',
    roster: [
      makeNatPlayer('fra-1', 'M. Maignan', 'POR', 16, 87, 29, '#09090b', '#6f4224'),
      makeNatPlayer('fra-2', 'J. Koundé', 'DEF', 5, 86, 26, '#09090b', '#7c4a26'),
      makeNatPlayer('fra-3', 'W. Saliba', 'DEF', 17, 88, 23, '#09090b', '#6f4224'),
      makeNatPlayer('fra-4', 'D. Upamecano', 'DEF', 4, 84, 26, '#09090b', '#6f4224'),
      makeNatPlayer('fra-5', 'T. Hernández', 'DEF', 22, 87, 27, '#eab308', '#ffdbac'),
      makeNatPlayer('fra-6', 'A. Tchouaméni', 'MED', 8, 86, 25, '#09090b', '#6f4224'),
      makeNatPlayer('fra-7', 'E. Camavinga', 'MED', 6, 85, 22, '#09090b', '#5c3317'),
      makeNatPlayer('fra-8', 'A. Griezmann', 'MED', 7, 87, 33, '#d97706', '#ffdbac'),
      makeNatPlayer('fra-9', 'O. Dembélé', 'DEL', 11, 87, 27, '#09090b', '#6f4224'),
      makeNatPlayer('fra-10', 'K. Mbappé', 'DEL', 10, 92, 26, '#09090b', '#8d5524'),
      makeNatPlayer('fra-11', 'M. Thuram', 'DEL', 15, 84, 27, '#09090b', '#6f4224'),
      makeNatPlayer('fra-12', 'B. Samba', 'POR', 1, 82, 30, '#09090b', '#5c3317'),
      makeNatPlayer('fra-13', 'I. Konaté', 'DEF', 24, 85, 25, '#09090b', '#5c3317'),
      makeNatPlayer('fra-14', 'B. Barcola', 'DEL', 25, 83, 22, '#09090b', '#8d5524'),
    ],
  },
  {
    id: 'ing',
    shortName: 'ING',
    name: 'Inglaterra',
    city: 'Londres',
    teamType: 'national',
    primaryColor: '#f8fafc',
    secondaryColor: '#1e3a8a',
    accentColor: '#dc2626',
    shortsColor: '#1e3a8a',
    socksColor: '#f8fafc',
    gkColor: '#22c55e',
    kitPattern: 'solid',
    crestStyle: 'shield',
    prestige: 5,
    budgetM: 175,
    formation: '4-2-3-1',
    tactic: 'equilibrado',
    roster: [
      makeNatPlayer('ing-1', 'J. Pickford', 'POR', 1, 84, 30, '#b45309', '#ffdbac'),
      makeNatPlayer('ing-2', 'T. Alexander-Arnold', 'DEF', 2, 87, 26, '#09090b', '#8d5524'),
      makeNatPlayer('ing-3', 'J. Stones', 'DEF', 5, 86, 30, '#451a03', '#ffdbac'),
      makeNatPlayer('ing-4', 'M. Guéhi', 'DEF', 6, 83, 24, '#09090b', '#5c3317'),
      makeNatPlayer('ing-5', 'L. Shaw', 'DEF', 3, 83, 29, '#78350f', '#ffdbac'),
      makeNatPlayer('ing-6', 'Declan Rice', 'MED', 4, 87, 26, '#451a03', '#ffdbac'),
      makeNatPlayer('ing-7', 'J. Bellingham', 'MED', 10, 90, 21, '#09090b', '#c68642'),
      makeNatPlayer('ing-8', 'Phil Foden', 'MED', 11, 88, 24, '#292524', '#ffdbac'),
      makeNatPlayer('ing-9', 'Bukayo Saka', 'DEL', 7, 88, 23, '#09090b', '#5c3317'),
      makeNatPlayer('ing-10', 'Harry Kane', 'DEL', 9, 90, 31, '#d97706', '#ffdbac'),
      makeNatPlayer('ing-11', 'Cole Palmer', 'DEL', 20, 87, 22, '#78350f', '#ffdbac'),
      makeNatPlayer('ing-12', 'A. Ramsdale', 'POR', 13, 81, 26, '#92400e', '#ffdbac'),
      makeNatPlayer('ing-13', 'K. Walker', 'DEF', 12, 84, 34, '#09090b', '#8d5524'),
      makeNatPlayer('ing-14', 'O. Watkins', 'DEL', 19, 85, 29, '#09090b', '#8d5524'),
    ],
  },
  {
    id: 'ale',
    shortName: 'ALE',
    name: 'Alemania',
    city: 'Berlín',
    teamType: 'national',
    primaryColor: '#ffffff',
    secondaryColor: '#0f172a',
    accentColor: '#eab308',
    shortsColor: '#0f172a',
    socksColor: '#ffffff',
    gkColor: '#a855f7',
    kitPattern: 'sash',
    crestStyle: 'circle',
    prestige: 5,
    budgetM: 170,
    formation: '4-2-3-1',
    tactic: 'presion',
    roster: [
      makeNatPlayer('ale-1', 'M. ter Stegen', 'POR', 1, 88, 32, '#d97706', '#ffdbac'),
      makeNatPlayer('ale-2', 'J. Kimmich', 'DEF', 6, 87, 29, '#92400e', '#ffdbac'),
      makeNatPlayer('ale-3', 'A. Rüdiger', 'DEF', 2, 88, 31, '#09090b', '#5c3317'),
      makeNatPlayer('ale-4', 'J. Tah', 'DEF', 4, 85, 28, '#09090b', '#8d5524'),
      makeNatPlayer('ale-5', 'D. Raum', 'DEF', 22, 82, 26, '#78350f', '#ffdbac'),
      makeNatPlayer('ale-6', 'R. Andrich', 'MED', 8, 83, 30, '#451a03', '#ffdbac'),
      makeNatPlayer('ale-7', 'A. Pavlović', 'MED', 5, 82, 20, '#292524', '#ffdbac'),
      makeNatPlayer('ale-8', 'J. Musiala', 'MED', 10, 89, 21, '#111827', '#c68642'),
      makeNatPlayer('ale-9', 'F. Wirtz', 'DEL', 17, 89, 21, '#b45309', '#ffdbac'),
      makeNatPlayer('ale-10', 'K. Havertz', 'DEL', 7, 85, 25, '#451a03', '#ffdbac'),
      makeNatPlayer('ale-11', 'L. Sané', 'DEL', 19, 85, 29, '#09090b', '#8d5524'),
      makeNatPlayer('ale-12', 'O. Baumann', 'POR', 12, 82, 34, '#78350f', '#ffdbac'),
      makeNatPlayer('ale-13', 'N. Schlotterbeck', 'DEF', 15, 84, 25, '#b45309', '#ffdbac'),
      makeNatPlayer('ale-14', 'N. Füllkrug', 'DEL', 9, 83, 31, '#451a03', '#ffdbac'),
    ],
  },
  {
    id: 'por',
    shortName: 'POR',
    name: 'Portugal',
    city: 'Lisboa',
    teamType: 'national',
    primaryColor: '#b91c1c',
    secondaryColor: '#15803d',
    accentColor: '#facc15',
    shortsColor: '#15803d',
    socksColor: '#b91c1c',
    gkColor: '#0284c7',
    kitPattern: 'halves',
    crestStyle: 'shield',
    prestige: 5,
    budgetM: 165,
    formation: '4-3-3',
    tactic: 'ofensivo',
    roster: [
      makeNatPlayer('por-1', 'Diogo Costa', 'POR', 22, 85, 25, '#1c1917', '#f1c27d'),
      makeNatPlayer('por-2', 'João Cancelo', 'DEF', 20, 86, 30, '#1c1917', '#f1c27d'),
      makeNatPlayer('por-3', 'Rúben Dias', 'DEF', 4, 88, 27, '#292524', '#ffdbac'),
      makeNatPlayer('por-4', 'G. Inácio', 'DEF', 14, 82, 23, '#292524', '#ffdbac'),
      makeNatPlayer('por-5', 'Nuno Mendes', 'DEF', 19, 85, 22, '#09090b', '#6f4224'),
      makeNatPlayer('por-6', 'Vitinha', 'MED', 23, 86, 24, '#1c1917', '#ffdbac'),
      makeNatPlayer('por-7', 'Bruno Fernandes', 'MED', 8, 88, 30, '#1c1917', '#ffdbac'),
      makeNatPlayer('por-8', 'Bernardo Silva', 'MED', 10, 88, 30, '#292524', '#ffdbac'),
      makeNatPlayer('por-9', 'Rafael Leão', 'DEL', 17, 87, 25, '#09090b', '#5c3317'),
      makeNatPlayer('por-10', 'C. Ronaldo', 'DEL', 7, 88, 39, '#1c1917', '#f1c27d'),
      makeNatPlayer('por-11', 'Diogo Jota', 'DEL', 21, 85, 28, '#292524', '#ffdbac'),
      makeNatPlayer('por-12', 'José Sá', 'POR', 12, 81, 32, '#292524', '#f1c27d'),
      makeNatPlayer('por-13', 'João Palhinha', 'MED', 6, 85, 29, '#1c1917', '#f1c27d'),
      makeNatPlayer('por-14', 'Pedro Neto', 'DEL', 25, 83, 24, '#292524', '#f1c27d'),
    ],
  },
  {
    id: 'col',
    shortName: 'COL',
    name: 'Colombia',
    city: 'Bogotá',
    teamType: 'national',
    primaryColor: '#eab308',
    secondaryColor: '#1d4ed8',
    accentColor: '#dc2626',
    shortsColor: '#1d4ed8',
    socksColor: '#dc2626',
    gkColor: '#111827',
    kitPattern: 'hoops',
    crestStyle: 'circle',
    prestige: 4,
    budgetM: 140,
    formation: '4-3-3',
    tactic: 'contraataque',
    roster: [
      makeNatPlayer('col-1', 'C. Vargas', 'POR', 12, 82, 35, '#1c1917', '#e0ac69'),
      makeNatPlayer('col-2', 'D. Muñoz', 'DEF', 21, 83, 28, '#1c1917', '#e0ac69'),
      makeNatPlayer('col-3', 'D. Sánchez', 'DEF', 23, 83, 28, '#09090b', '#5c3317'),
      makeNatPlayer('col-4', 'C. Cuesta', 'DEF', 2, 81, 25, '#09090b', '#5c3317'),
      makeNatPlayer('col-5', 'J. Mojica', 'DEF', 17, 81, 32, '#09090b', '#5c3317'),
      makeNatPlayer('col-6', 'J. Lerma', 'MED', 16, 82, 30, '#09090b', '#5c3317'),
      makeNatPlayer('col-7', 'R. Ríos', 'MED', 6, 82, 24, '#1c1917', '#e0ac69'),
      makeNatPlayer('col-8', 'James Rodríguez', 'MED', 10, 86, 33, '#1c1917', '#f1c27d'),
      makeNatPlayer('col-9', 'J. Arias', 'DEL', 11, 83, 27, '#09090b', '#6f4224'),
      makeNatPlayer('col-10', 'J. Córdoba', 'DEL', 24, 82, 31, '#09090b', '#5c3317'),
      makeNatPlayer('col-11', 'Luis Díaz', 'DEL', 7, 87, 28, '#111827', '#c68642'),
      makeNatPlayer('col-12', 'D. Ospina', 'POR', 1, 79, 36, '#1c1917', '#f1c27d'),
      makeNatPlayer('col-13', 'Y. Mina', 'DEF', 13, 80, 30, '#09090b', '#5c3317'),
      makeNatPlayer('col-14', 'J. Durán', 'DEL', 9, 82, 21, '#09090b', '#5c3317'),
    ],
  },
];

export function cloneTeam(team: Club): Club {
  return {
    ...team,
    roster: team.roster.map((p) =>
      ensurePlayerSeasonStats({
        ...p,
        stats: { ...p.stats },
        seasonStats: p.seasonStats ? { ...p.seasonStats } : undefined,
      })
    ),
  };
}

// ---------- COPA / TORNEO (8-Team Knockout Bracket) ----------

export type CupType = 'clubs' | 'nations';
export type CupRound = 'QF' | 'SF' | 'FINAL' | 'FINISHED';

export interface CupBracketMatch {
  id: string;
  round: 'QF' | 'SF' | 'FINAL';
  slot: number;
  homeTeamId: string;
  awayTeamId: string;
  played: boolean;
  homeGoals: number;
  awayGoals: number;
  winnerId: string | null;
  decidedByPenalties?: boolean;
}

export interface CupTournamentState {
  id: string;
  name: string;
  cupType: CupType;
  userTeamId: string;
  stadiumId: StadiumId;
  currentRound: CupRound;
  matches: CupBracketMatch[];
  championId: string | null;
  userEliminated: boolean;
}

export function createCupTournament(
  cupType: CupType,
  userTeamId: string,
  allTeams: Record<string, Club>,
  stadiumId: StadiumId = 'estadio_pro'
): CupTournamentState {
  const pool = Object.values(allTeams).filter((t) =>
    cupType === 'nations' ? t.teamType === 'national' : t.teamType !== 'national'
  );
  const others = pool.filter((t) => t.id !== userTeamId);
  // Shuffle deterministically-random
  const shuffled = [...others].sort(() => Math.random() - 0.5).slice(0, 7);
  const participants = [userTeamId, ...shuffled.map((t) => t.id)];
  while (participants.length < 8 && pool.length > 0) {
    participants.push(pool[participants.length % pool.length].id);
  }

  const qfMatches: CupBracketMatch[] = [
    {
      id: 'qf-0',
      round: 'QF',
      slot: 0,
      homeTeamId: participants[0],
      awayTeamId: participants[1],
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      winnerId: null,
    },
    {
      id: 'qf-1',
      round: 'QF',
      slot: 1,
      homeTeamId: participants[2],
      awayTeamId: participants[3],
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      winnerId: null,
    },
    {
      id: 'qf-2',
      round: 'QF',
      slot: 2,
      homeTeamId: participants[4],
      awayTeamId: participants[5],
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      winnerId: null,
    },
    {
      id: 'qf-3',
      round: 'QF',
      slot: 3,
      homeTeamId: participants[6],
      awayTeamId: participants[7],
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      winnerId: null,
    },
  ];

  return {
    id: `cup-${Date.now()}`,
    name: cupType === 'nations' ? 'Copa Mundial 2026' : 'Copa de Campeones Pro',
    cupType,
    userTeamId,
    stadiumId,
    currentRound: 'QF',
    matches: qfMatches,
    championId: null,
    userEliminated: false,
  };
}

export function resolveCupUserMatchAndAdvance(
  cup: CupTournamentState,
  matchId: string,
  userGoals: number,
  oppGoals: number,
  userWonShootout: boolean | null,
  allTeams: Record<string, Club>
): CupTournamentState {
  const updatedMatches = cup.matches.map((m) => ({ ...m }));
  const target = updatedMatches.find((m) => m.id === matchId);
  if (!target) return cup;

  const userIsHome = target.homeTeamId === cup.userTeamId;
  target.homeGoals = userIsHome ? userGoals : oppGoals;
  target.awayGoals = userIsHome ? oppGoals : userGoals;
  target.played = true;

  if (target.homeGoals > target.awayGoals) {
    target.winnerId = target.homeTeamId;
  } else if (target.awayGoals > target.homeGoals) {
    target.winnerId = target.awayTeamId;
  } else {
    target.decidedByPenalties = true;
    const userWon = userWonShootout !== null ? userWonShootout : Math.random() > 0.45;
    target.winnerId = userWon
      ? cup.userTeamId
      : userIsHome
      ? target.awayTeamId
      : target.homeTeamId;
  }

  // Simulate any remaining unplayed matches in the current round
  const currentRound = target.round;
  for (const m of updatedMatches) {
    if (m.round !== currentRound || m.played) continue;
    const hClub = allTeams[m.homeTeamId];
    const aClub = allTeams[m.awayTeamId];
    if (hClub && aClub) {
      const sim = simulateAiMatchResult(cloneTeam(hClub), cloneTeam(aClub));
      m.homeGoals = sim.homeGoals;
      m.awayGoals = sim.awayGoals;
      m.played = true;
      if (m.homeGoals > m.awayGoals) m.winnerId = m.homeTeamId;
      else if (m.awayGoals > m.homeGoals) m.winnerId = m.awayTeamId;
      else {
        m.decidedByPenalties = true;
        m.winnerId = Math.random() < 0.52 ? m.homeTeamId : m.awayTeamId;
      }
    } else {
      m.played = true;
      m.homeGoals = 2;
      m.awayGoals = 1;
      m.winnerId = m.homeTeamId;
    }
  }

  const userEliminated = target.winnerId !== cup.userTeamId;
  let nextRound: CupRound = cup.currentRound;
  let championId = cup.championId;

  if (currentRound === 'QF') {
    const qfs = updatedMatches
      .filter((m) => m.round === 'QF')
      .sort((a, b) => a.slot - b.slot);
    updatedMatches.push(
      {
        id: 'sf-0',
        round: 'SF',
        slot: 0,
        homeTeamId: qfs[0].winnerId ?? qfs[0].homeTeamId,
        awayTeamId: qfs[1].winnerId ?? qfs[1].homeTeamId,
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        winnerId: null,
      },
      {
        id: 'sf-1',
        round: 'SF',
        slot: 1,
        homeTeamId: qfs[2].winnerId ?? qfs[2].homeTeamId,
        awayTeamId: qfs[3].winnerId ?? qfs[3].homeTeamId,
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        winnerId: null,
      }
    );
    nextRound = 'SF';
  } else if (currentRound === 'SF') {
    const sfs = updatedMatches
      .filter((m) => m.round === 'SF')
      .sort((a, b) => a.slot - b.slot);
    updatedMatches.push({
      id: 'final-0',
      round: 'FINAL',
      slot: 0,
      homeTeamId: sfs[0].winnerId ?? sfs[0].homeTeamId,
      awayTeamId: sfs[1].winnerId ?? sfs[1].homeTeamId,
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      winnerId: null,
    });
    nextRound = 'FINAL';
  } else if (currentRound === 'FINAL') {
    nextRound = 'FINISHED';
    championId = target.winnerId;
  }

  return {
    ...cup,
    currentRound: nextRound,
    matches: updatedMatches,
    championId,
    userEliminated,
  };
}

// ---------- DESAFÍOS (Skill & Scenario Challenges) ----------

export type ChallengeMode =
  | 'free_kick'
  | 'penalty_shootout'
  | 'comeback'
  | 'clean_sheet';

export interface ChallengeDefinition {
  id: string;
  mode: ChallengeMode;
  title: string;
  subtitle: string;
  objectiveText: string;
  homeTeamId: string;
  awayTeamId: string;
  weather: 'soleado' | 'atardecer' | 'noche' | 'lluvia';
  stadiumId: StadiumId;
  difficulty: 'aficionado' | 'profesional' | 'leyenda';
  durationRealSec: number;
  initialHomeScore: number;
  initialAwayScore: number;
  startMinute: number;
  rewardCoins: number;
  rewardRp: number;
  targetGoals?: number;
}

export const CHALLENGES_CATALOG: ChallengeDefinition[] = [
  {
    id: 'ch-freekick',
    mode: 'free_kick',
    title: 'Maestro del Tiro Libre',
    subtitle: '5 lanzamientos con barrera y efecto curva',
    objectiveText: 'Anota al menos 2 tiros libres directos en 5 intentos.',
    homeTeamId: 'bar',
    awayTeamId: 'rma',
    weather: 'atardecer',
    stadiumId: 'estadio_pro',
    difficulty: 'profesional',
    durationRealSec: 120,
    initialHomeScore: 0,
    initialAwayScore: 0,
    startMinute: 1,
    rewardCoins: 180,
    rewardRp: 35,
    targetGoals: 2,
  },
  {
    id: 'ch-penalties',
    mode: 'penalty_shootout',
    title: 'Tanda de Penaltis Instantánea',
    subtitle: 'Duelo directo desde los 11 metros',
    objectiveText: 'Gana la tanda de 5 penaltis tirando y atajando como portero.',
    homeTeamId: 'arg',
    awayTeamId: 'fra',
    weather: 'noche',
    stadiumId: 'arena_dorada',
    difficulty: 'profesional',
    durationRealSec: 90,
    initialHomeScore: 0,
    initialAwayScore: 0,
    startMinute: 120,
    rewardCoins: 200,
    rewardRp: 40,
  },
  {
    id: 'ch-comeback',
    mode: 'comeback',
    title: 'Remontada Épica (0-2)',
    subtitle: 'Minuto 70 • Todo o nada',
    objectiveText: 'Remonta un 0-2 en contra en los últimos 20 minutos y gana.',
    homeTeamId: 'rma',
    awayTeamId: 'mci',
    weather: 'noche',
    stadiumId: 'estadio_pro',
    difficulty: 'profesional',
    durationRealSec: 85,
    initialHomeScore: 0,
    initialAwayScore: 2,
    startMinute: 70,
    rewardCoins: 260,
    rewardRp: 55,
  },
  {
    id: 'ch-wall',
    mode: 'clean_sheet',
    title: 'Muro Defensivo (1-0)',
    subtitle: 'Minuto 72 • Resiste el asedio rival',
    objectiveText: 'Defiende la ventaja 1-0 sin recibir goles ante presión total.',
    homeTeamId: 'esp',
    awayTeamId: 'bra',
    weather: 'lluvia',
    stadiumId: 'templo_norte',
    difficulty: 'leyenda',
    durationRealSec: 80,
    initialHomeScore: 1,
    initialAwayScore: 0,
    startMinute: 72,
    rewardCoins: 240,
    rewardRp: 50,
  },
];

// ---------- MODO HISTORIA (5-Chapter Narrative Mode) ----------

export interface StoryChapter {
  id: string;
  chapterNumber: number;
  title: string;
  location: string;
  narrative: string;
  objectiveText: string;
  homeTeamId: string;
  awayTeamId: string;
  weather: 'soleado' | 'atardecer' | 'noche' | 'lluvia';
  stadiumId: StadiumId;
  difficulty: 'aficionado' | 'profesional' | 'leyenda';
  durationRealSec: number;
  initialHomeScore: number;
  initialAwayScore: number;
  startMinute: number;
  knockoutTiebreaker?: boolean;
  rewardCoins: number;
  rewardRp: number;
}

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 'story-1',
    chapterNumber: 1,
    title: 'El Debut Bajo los Focos',
    location: 'Estadio Pro Arena • Jornada Inaugural',
    narrative:
      'El entrenador confía en ti para los últimos 25 minutos con el marcador igualado 0-0. Demuestra que estás listo para la élite.',
    objectiveText: 'Gana el partido antes del pitido final.',
    homeTeamId: 'bar',
    awayTeamId: 'ars',
    weather: 'soleado',
    stadiumId: 'estadio_pro',
    difficulty: 'aficionado',
    durationRealSec: 90,
    initialHomeScore: 0,
    initialAwayScore: 0,
    startMinute: 65,
    rewardCoins: 150,
    rewardRp: 35,
  },
  {
    id: 'story-2',
    chapterNumber: 2,
    title: 'El Clásico del Atardecer',
    location: 'Madrid • Duelo de Eternos Rivales',
    narrative:
      'Empate 1-1 al minuto 62 bajo el cielo dorado. Toda la afición corea tu nombre esperando el gol decisivo.',
    objectiveText: 'Derrota al eterno rival y conquista el Clásico.',
    homeTeamId: 'bar',
    awayTeamId: 'rma',
    weather: 'atardecer',
    stadiumId: 'estadio_pro',
    difficulty: 'profesional',
    durationRealSec: 100,
    initialHomeScore: 1,
    initialAwayScore: 1,
    startMinute: 62,
    rewardCoins: 220,
    rewardRp: 45,
  },
  {
    id: 'story-3',
    chapterNumber: 3,
    title: 'Tormenta en Múnich',
    location: 'Templo del Norte • Semifinal Europea',
    narrative:
      'Llueve torrencialmente y vas perdiendo 0-1 en el minuto 68. Solo una remontada heroica te llevará a la gran cita.',
    objectiveText: 'Remonta el 0-1 bajo la lluvia y clasifica.',
    homeTeamId: 'liv',
    awayTeamId: 'bay',
    weather: 'lluvia',
    stadiumId: 'templo_norte',
    difficulty: 'profesional',
    durationRealSec: 95,
    initialHomeScore: 0,
    initialAwayScore: 1,
    startMinute: 68,
    knockoutTiebreaker: true,
    rewardCoins: 280,
    rewardRp: 55,
  },
  {
    id: 'story-4',
    chapterNumber: 4,
    title: 'La Convocatoria Nacional',
    location: 'Coliseo del Sur • Semifinal Mundial',
    narrative:
      'Te pones la camiseta de tu selección en una semifinal infartante. Empate 1-1 en el minuto 60 frente a la campeona.',
    objectiveText: 'Lidera a Argentina a la final del mundo.',
    homeTeamId: 'arg',
    awayTeamId: 'fra',
    weather: 'atardecer',
    stadiumId: 'coliseo_sur',
    difficulty: 'profesional',
    durationRealSec: 105,
    initialHomeScore: 1,
    initialAwayScore: 1,
    startMinute: 60,
    knockoutTiebreaker: true,
    rewardCoins: 340,
    rewardRp: 65,
  },
  {
    id: 'story-5',
    chapterNumber: 5,
    title: 'Final del Mundo 2026',
    location: 'Arena Dorada • La Gran Final',
    narrative:
      '82,000 almas, luces al máximo y el trofeo dorado al borde del campo. Noventa minutos, prórroga o penaltis para entrar en la historia.',
    objectiveText: 'Conquista la Final del Mundo 2026.',
    homeTeamId: 'esp',
    awayTeamId: 'bra',
    weather: 'noche',
    stadiumId: 'arena_dorada',
    difficulty: 'leyenda',
    durationRealSec: 130,
    initialHomeScore: 0,
    initialAwayScore: 0,
    startMinute: 45,
    knockoutTiebreaker: true,
    rewardCoins: 500,
    rewardRp: 100,
  },
];

export interface StoryProgressState {
  completedChapters: Record<string, { stars: number; bestScore: string }>;
  completedChallenges: Record<string, { stars: number; completedAt: number }>;
}

// ---------- PROGRESIÓN: MISIONES DIARIAS/SEMANALES & RANKING DE TEMPORADA ----------

export type MissionPeriod = 'daily' | 'weekly' | 'milestone';
export type MissionMetric =
  | 'goals'
  | 'wins'
  | 'matches'
  | 'passes'
  | 'tackles'
  | 'cleanSheets'
  | 'saves'
  | 'challengesOrStory';

export interface MissionDefinition {
  id: string;
  period: MissionPeriod;
  title: string;
  description: string;
  metric: MissionMetric;
  target: number;
  rewardCoins: number;
  rewardRp: number;
}

export const MISSIONS_CATALOG: MissionDefinition[] = [
  {
    id: 'd-goals-3',
    period: 'daily',
    title: 'Goleador del Día',
    description: 'Marca 3 goles en cualquier modo de juego.',
    metric: 'goals',
    target: 3,
    rewardCoins: 120,
    rewardRp: 25,
  },
  {
    id: 'd-win-1',
    period: 'daily',
    title: 'Victoria Diaria',
    description: 'Consigue 1 victoria frente a la IA.',
    metric: 'wins',
    target: 1,
    rewardCoins: 100,
    rewardRp: 20,
  },
  {
    id: 'd-passes-18',
    period: 'daily',
    title: 'Maestro del Tiki-Taka',
    description: 'Completa 18 pases precisos acumulados.',
    metric: 'passes',
    target: 18,
    rewardCoins: 90,
    rewardRp: 20,
  },
  {
    id: 'd-tackles-4',
    period: 'daily',
    title: 'Recuperación Limpia',
    description: 'Realiza 4 entradas exitosas en partido.',
    metric: 'tackles',
    target: 4,
    rewardCoins: 95,
    rewardRp: 20,
  },
  {
    id: 'w-wins-5',
    period: 'weekly',
    title: 'Racha Semanal',
    description: 'Gana 5 partidos durante la temporada.',
    metric: 'wins',
    target: 5,
    rewardCoins: 350,
    rewardRp: 70,
  },
  {
    id: 'w-goals-12',
    period: 'weekly',
    title: 'Bota de Oro Semanal',
    description: 'Anota 12 goles en total esta semana.',
    metric: 'goals',
    target: 12,
    rewardCoins: 320,
    rewardRp: 65,
  },
  {
    id: 'w-cleansheet-2',
    period: 'weekly',
    title: 'Candado en Portería',
    description: 'Termina 2 partidos con la portería a cero.',
    metric: 'cleanSheets',
    target: 2,
    rewardCoins: 280,
    rewardRp: 55,
  },
  {
    id: 'w-story-2',
    period: 'weekly',
    title: 'Héroe de Retos',
    description: 'Completa 2 Desafíos o Capítulos de Historia.',
    metric: 'challengesOrStory',
    target: 2,
    rewardCoins: 300,
    rewardRp: 60,
  },
  {
    id: 'm-matches-15',
    period: 'milestone',
    title: 'Leyenda del Estadio',
    description: 'Disputa 15 partidos en Fútbol Pro 2026.',
    metric: 'matches',
    target: 15,
    rewardCoins: 500,
    rewardRp: 110,
  },
  {
    id: 'm-saves-10',
    period: 'milestone',
    title: 'Guante de Oro',
    description: 'Acumula 10 atajadas de tu portero.',
    metric: 'saves',
    target: 10,
    rewardCoins: 260,
    rewardRp: 50,
  },
];

export interface MissionProgressState {
  dayKey: string;
  counters: Record<MissionMetric, number>;
  dailyCounters: Record<MissionMetric, number>;
  claimedIds: string[];
  coins: number;
  xp: number;
}

export function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function createEmptyMetricMap(): Record<MissionMetric, number> {
  return {
    goals: 0,
    wins: 0,
    matches: 0,
    passes: 0,
    tackles: 0,
    cleanSheets: 0,
    saves: 0,
    challengesOrStory: 0,
  };
}

export function createDefaultMissionState(): MissionProgressState {
  return {
    dayKey: getTodayKey(),
    counters: createEmptyMetricMap(),
    dailyCounters: createEmptyMetricMap(),
    claimedIds: [],
    coins: 250,
    xp: 0,
  };
}

export interface SeasonRankingState {
  seasonNumber: number;
  points: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  cupsWon: number;
}

export function createDefaultSeasonRanking(): SeasonRankingState {
  return {
    seasonNumber: 1,
    points: 45,
    wins: 0,
    draws: 0,
    losses: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    cupsWon: 0,
  };
}

export interface SeasonDivisionInfo {
  name: string;
  badge: string;
  color: string;
  minRp: number;
  nextRp: number | null;
}

export const SEASON_DIVISIONS: SeasonDivisionInfo[] = [
  { name: 'División Bronce', badge: '🥉', color: '#d97706', minRp: 0, nextRp: 120 },
  { name: 'División Plata', badge: '🥈', color: '#94a3b8', minRp: 120, nextRp: 280 },
  { name: 'División Oro', badge: '🥇', color: '#facc15', minRp: 280, nextRp: 500 },
  { name: 'División Élite', badge: '💎', color: '#38bdf8', minRp: 500, nextRp: 800 },
  { name: 'Leyenda Mundial', badge: '👑', color: '#f59e0b', minRp: 800, nextRp: null },
];

export function getSeasonDivision(points: number): SeasonDivisionInfo {
  let current = SEASON_DIVISIONS[0];
  for (const div of SEASON_DIVISIONS) {
    if (points >= div.minRp) current = div;
  }
  return current;
}

export interface AiRankingRow {
  id: string;
  name: string;
  clubTag: string;
  points: number;
  wins: number;
  goalDiff: number;
  isUser?: boolean;
}

const AI_RIVALS_TABLE: AiRankingRow[] = [
  { id: 'ai-1', name: 'DT Pep G. (IA)', clubTag: 'MCI', points: 860, wins: 24, goalDiff: 41 },
  { id: 'ai-2', name: 'DT Carlo A. (IA)', clubTag: 'RMA', points: 790, wins: 22, goalDiff: 36 },
  { id: 'ai-3', name: 'DT Lionel S. (IA)', clubTag: 'ARG', points: 685, wins: 19, goalDiff: 29 },
  { id: 'ai-4', name: 'DT Luis F. (IA)', clubTag: 'ESP', points: 560, wins: 16, goalDiff: 24 },
  { id: 'ai-5', name: 'DT Hansi F. (IA)', clubTag: 'BAR', points: 440, wins: 13, goalDiff: 18 },
  { id: 'ai-6', name: 'DT Didier D. (IA)', clubTag: 'FRA', points: 335, wins: 10, goalDiff: 14 },
  { id: 'ai-7', name: 'DT Arne S. (IA)', clubTag: 'LIV', points: 245, wins: 7, goalDiff: 9 },
  { id: 'ai-8', name: 'DT Mikel A. (IA)', clubTag: 'ARS', points: 170, wins: 5, goalDiff: 5 },
  { id: 'ai-9', name: 'DT Dorival J. (IA)', clubTag: 'BRA', points: 105, wins: 3, goalDiff: 2 },
  { id: 'ai-10', name: 'DT Julian N. (IA)', clubTag: 'ALE', points: 65, wins: 2, goalDiff: 0 },
];

export function buildSeasonLeaderboard(
  ranking: SeasonRankingState,
  userClubShortName: string
): AiRankingRow[] {
  const userRow: AiRankingRow = {
    id: 'user-player',
    name: 'Tú (Entrenador Pro)',
    clubTag: userClubShortName,
    points: ranking.points,
    wins: ranking.wins,
    goalDiff: ranking.goalsFor - ranking.goalsAgainst,
    isUser: true,
  };
  return [...AI_RIVALS_TABLE, userRow].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    return b.goalDiff - a.goalDiff;
  });
}
