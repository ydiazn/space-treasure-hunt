import type { WcTechBonuses } from './worldConquerorTech';

export type WcTerrainType = 'ocean' | 'plain' | 'forest' | 'mountain' | 'desert' | 'city';

export type WcFaction = 'player' | 'ally' | 'enemy' | 'neutral';

export function isFriendlyFaction(a: WcFaction, b: WcFaction): boolean {
  if (a === b) return true;
  return (a === 'player' && b === 'ally') || (a === 'ally' && b === 'player');
}

export function areHostileFactions(a: WcFaction, b: WcFaction): boolean {
  if (a === 'neutral' || b === 'neutral') return false;
  return !isFriendlyFaction(a, b);
}

export type WcUnitLevel = 1 | 2 | 3 | 4 | 5;

export type WcUnitType =
  // Infantería (Niveles 1–5)
  | 'militia'
  | 'infantry'
  | 'assault_infantry'
  | 'mech_infantry'
  | 'commando'
  // Tanques y Blindados (Niveles 1–5)
  | 'armored_car'
  | 'light_tank'
  | 'tank'
  | 'tank_destroyer'
  | 'heavy_tank'
  // Artillería y Cohetería (Niveles 1–5)
  | 'mortar_team'
  | 'artillery'
  | 'howitzer_155'
  | 'mobile_artillery'
  | 'rocket_artillery'
  // Naval / Marina de Guerra (Niveles 1–5)
  | 'gunboat'
  | 'destroyer'
  | 'submarine'
  | 'cruiser'
  | 'battleship';

export type WcUnitCategory = 'infantry' | 'armor' | 'artillery' | 'naval';

export type WcTacticalRole =
  | 'areaDamage'
  | 'longRange'
  | 'airStrike'
  | 'antiArmor'
  | 'antiInfantry'
  | 'support';

export type WcAirOpType =
  | 'fighter'
  | 'bomber'
  | 'precision_strike'
  | 'air_bomb'
  | 'cluster_bomb'
  | 'cruise_missile'
  | 'atomic_bomb'
  | 'air_supply'
  | 'paratrooper';

export type WcGeneralId =
  // 5★ (6)
  | 'patton'
  | 'zhukov'
  | 'nimitz'
  | 'manstein'
  | 'yamamoto'
  | 'marshall'
  // 4★ (15)
  | 'rommel'
  | 'macarthur'
  | 'konev'
  | 'eisenhower'
  | 'bradley'
  | 'de_gaulle'
  | 'vasilevsky'
  | 'yamashita'
  | 'model'
  | 'rundstedt'
  | 'halsey'
  | 'spruance'
  | 'alexander'
  | 'vatutin'
  | 'peng_dehuai'
  // 3★ (19)
  | 'montgomery'
  | 'guderian'
  | 'chuikov'
  | 'leclerc'
  | 'mannerheim'
  | 'govorov'
  | 'kesselring'
  | 'voronov'
  | 'kuznetsov'
  | 'clark'
  | 'ridgway'
  | 'king'
  | 'auckinleck'
  | 'mountbatten'
  | 'juin'
  | 'de_lattre'
  | 'kuribayashi'
  | 'nagumo'
  | 'lin_biao'
  // 2★ (18)
  | 'rokossovsky'
  | 'brooke'
  | 'cunningham'
  | 'badoglio'
  | 'messe'
  | 'raeder'
  | 'paulus'
  | 'student'
  | 'timoshenko'
  | 'chernyakhovsky'
  | 'stilwell'
  | 'wainwright'
  | 'wavell'
  | 'koenig'
  | 'tito'
  | 'anders'
  | 'giap'
  | 'sun_liren'
  // 1★ (12)
  | 'slim'
  | 'donitz'
  | 'graziani'
  | 'imamura'
  | 'koga'
  | 'xue_yue'
  | 'crerar'
  | 'blamey'
  | 'mascarenhas'
  | 'antonescu'
  | 'cariappa'
  | 'nasser';

export type WcGeneralSpecialty = 'infantry' | 'armor' | 'artillery' | 'naval' | 'all';

export type WcCampaignId =
  | 'europe_1939'
  | 'pacific_1942'
  | 'africa_1942'
  | 'eastern_1943'
  | 'italy_1943'
  | 'normandy_1944'
  | 'ardenas_1944'
  | 'berlin_1945'
  | 'korea_1950'
  | 'stalingrad_1942'
  | 'atlantic_storm_1943'
  | 'tobruk_drought_1941'
  | 'world_conquest';

export type WcWeatherType = 'clear' | 'blizzard' | 'storm' | 'drought';

export interface WcWeatherDef {
  id: WcWeatherType;
  name: string;
  shortName: string;
  badgeColorHex: string;
  bgTintHex: string;
  summary: string;
  moveDelta: Record<WcUnitCategory, number>;
  atkMult: Record<WcUnitCategory, number>;
  airStrikeMult: number;
  tacticalTip: string;
}

export const WC_WEATHER: Record<WcWeatherType, WcWeatherDef> = {
  clear: {
    id: 'clear',
    name: 'Cielo Despejado',
    shortName: 'Despejado',
    badgeColorHex: '#38bdf8',
    bgTintHex: 'rgba(56, 189, 248, 0)',
    summary:
      'Visibilidad óptima y terreno firme en tierra y mar. Todas las divisiones operan al 100% de su capacidad.',
    moveDelta: { infantry: 0, armor: 0, artillery: 0, naval: 0 },
    atkMult: { infantry: 1, armor: 1, artillery: 1, naval: 1 },
    airStrikeMult: 1,
    tacticalTip: 'Aprovecha para lanzar ataques aéreos y avances rápidos de blindados.',
  },
  blizzard: {
    id: 'blizzard',
    name: 'Tormenta de Nieve',
    shortName: 'Ventisca',
    badgeColorHex: '#7dd3fc',
    bgTintHex: 'rgba(186, 230, 253, 0.14)',
    summary:
      'Nieve profunda y frío extremo: ralentiza a la infantería y artillería (-1 MOV), reduce el ataque blindado (-15%) y nubla la aviación (-25%).',
    moveDelta: { infantry: -1, armor: 0, artillery: -1, naval: 0 },
    atkMult: { infantry: 0.9, armor: 0.85, artillery: 0.85, naval: 0.95 },
    airStrikeMult: 0.75,
    tacticalTip: 'Fortifica posiciones y emplea tanques con generales de invierno para romper líneas.',
  },
  storm: {
    id: 'storm',
    name: 'Tormenta y Lluvias',
    shortName: 'Tormenta',
    badgeColorHex: '#818cf8',
    bgTintHex: 'rgba(30, 58, 138, 0.18)',
    summary:
      'Barro denso y mar embravecido: frena tanques y buques (-1 MOV), reduce la puntería de artillería y flotas (-20% ATQ) y limita la aviación (-30%).',
    moveDelta: { infantry: 0, armor: -1, artillery: 0, naval: -1 },
    atkMult: { infantry: 1, armor: 0.9, artillery: 0.8, naval: 0.8 },
    airStrikeMult: 0.7,
    tacticalTip: 'La infantería mantiene su movilidad y combate al 100% para tomar ciudades bajo lluvia.',
  },
  drought: {
    id: 'drought',
    name: 'Sequía y Ola de Calor',
    shortName: 'Sequía',
    badgeColorHex: '#f59e0b',
    bgTintHex: 'rgba(245, 158, 11, 0.12)',
    summary:
      'Calor abrasador: agota a la infantería (-1 MOV, -15% ATQ), pero despeja el horizonte para la artillería (+15% ATQ) y la aviación (+15%).',
    moveDelta: { infantry: -1, armor: 0, artillery: 0, naval: 0 },
    atkMult: { infantry: 0.85, armor: 0.95, artillery: 1.15, naval: 1 },
    airStrikeMult: 1.15,
    tacticalTip: 'Machaca objetivos a distancia con artillería y bombardeos antes de avanzar.',
  },
};

export interface WcCampaignChallenge {
  title: string;
  description: string;
  bonusLabel: string;
}

export interface WcBriefingDialogueLine {
  speaker: string;
  role: string;
  generalId?: WcGeneralId;
  text: string;
}

export type WcTheaterRegion =
  | 'Europa Occidental'
  | 'Frente Oriental'
  | 'Mediterráneo y África'
  | 'Pacífico y Asia';

export type WcDifficulty = 'normal' | 'veteran';

export interface WcUnitDef {
  type: WcUnitType;
  category: WcUnitCategory;
  level: WcUnitLevel;
  stars: 2 | 3 | 4;
  roles: WcTacticalRole[];
  name: string;
  shortName: string;
  domain: 'land' | 'sea';
  maxHp: number;
  attack: number;
  defense: number;
  move: number;
  range: number;
  costGold: number;
  costInd: number;
  costOil: number;
  costTech: number;
  blitzkrieg?: boolean;
  noCounterattack?: boolean;
  cityBonus?: number;
  antiArmorBonus?: number;
  antiInfantryBonus?: number;
  splashRatio?: number;
  description: string;
}

export interface WcAirOpDef {
  type: WcAirOpType;
  group: 'aviation' | 'ordnance';
  stars: 2 | 3 | 4 | 5;
  roles: WcTacticalRole[];
  name: string;
  shortName: string;
  range: number;
  damage: number;
  cityDamage: number;
  antiArmorBonus?: number;
  antiInfantryBonus?: number;
  splashRatio?: number;
  healAmount?: number;
  costGold: number;
  costInd: number;
  costOil: number;
  costTech: number;
  description: string;
}

export interface WcGeneralDef {
  id: WcGeneralId;
  name: string;
  rank: string;
  nation?: string;
  specialty: WcGeneralSpecialty;
  atkBonus: number; // multiplier bonus e.g. 0.30
  hpBonus: number;
  moveBonus: number;
  rangeBonus?: number; // applies when unit matches specialty (e.g. +1 artillery or naval range)
  costGold: number;
  stars: 1 | 2 | 3 | 4 | 5;
  accentHex: string;
  bio: string;
  passiveName: string;
  passiveSummary: string;
  passiveTag: string;
  activeName: string;
  activeSummary: string;
  activeCooldown: number;
  /** Passive combat / turn-start mechanics */
  selfRegenPerTurn?: number;
  infantryAuraRegen?: number;
  dmgTakenMult?: number;
  allyAuraDmgTakenMult?: number;
  counterDmgMult?: number;
  suppressesCounterattack?: boolean;
  ignoreWoundedPenalty?: boolean;
  extraSplashRatio?: number;
  antiArmorBonus?: number;
  antiInfantryBonus?: number;
  cityBombardBonus?: number;
  healOnKill?: number;
  grantsBlitzkrieg?: boolean;
}

export type WcFortificationType =
  | 'landmine'
  | 'bunker'
  | 'coastal_gun'
  | 'aa_gun'
  | 'land_fort'
  | 'radar_station';

export interface WcFortificationDef {
  id: WcFortificationType;
  name: string;
  shortName: string;
  costGold: number;
  costInd: number;
  costOil: number;
  maxHp: number;
  attack: number;
  defense: number;
  range: number;
  /** Incoming combat damage multiplier applied to a friendly unit garrisoned on this hex */
  garrisonDmgTakenMult: number;
  /** Incoming air operation damage multiplier within airInterceptRange */
  airInterceptDmgMult?: number;
  airInterceptRange?: number;
  /** Bonus attack multiplier vs naval vessels or embarked sea units */
  antiNavalBonus?: number;
  /** Bonus attack multiplier vs armored tanks */
  antiArmorBonus?: number;
  /** Bonus attack multiplier vs infantry units */
  antiInfantryBonus?: number;
  /** True if this fortification can only be built on coastal land hexes adjacent to ocean */
  requiresCoastal?: boolean;
  /** True if this fortification can be placed on both land and coastal ocean hexes */
  allowsCoastalOcean?: boolean;
  /** True if this fortification detonates when an enemy steps onto it */
  isMine?: boolean;
  /** Command aura range in hexes (radar station) */
  auraRange?: number;
  /** Friendly HP repaired per turn on or adjacent to this fortification */
  turnRepairHp?: number;
  stars: 2 | 3 | 4;
  roles: WcTacticalRole[];
  description: string;
}

export interface WcFortification {
  id: string;
  type: WcFortificationType;
  name: string;
  col: number;
  row: number;
  owner: WcFaction;
  countryId?: string;
  hp: number;
  maxHp: number;
  hasAttacked?: boolean;
}

export const WC_FORTIFICATIONS: Record<WcFortificationType, WcFortificationDef> = {
  landmine: {
    id: 'landmine',
    name: 'Campo de Minas (Terrestre / Naval)',
    shortName: 'Minas',
    costGold: 35,
    costInd: 15,
    costOil: 0,
    maxHp: 60,
    attack: 68,
    defense: 10,
    range: 0,
    garrisonDmgTakenMult: 0.9,
    antiArmorBonus: 1.35,
    antiNavalBonus: 1.35,
    allowsCoastalOcean: true,
    isMine: true,
    stars: 2,
    roles: ['antiArmor', 'areaDamage'],
    description:
      'Explosivos antitanque y minas marinas de contacto. Detonan al paso enemigo causando 68-92 de daño directo, perforan blindaje (+35% vs Tanques/Flotas) y detienen en seco su avance.',
  },
  bunker: {
    id: 'bunker',
    name: 'Búnker de Hormigón Armado',
    shortName: 'Búnker',
    costGold: 75,
    costInd: 35,
    costOil: 0,
    maxHp: 190,
    attack: 36,
    defense: 32,
    range: 1,
    garrisonDmgTakenMult: 0.65,
    antiInfantryBonus: 1.4,
    stars: 3,
    roles: ['antiInfantry', 'support'],
    description:
      'Casamata fortificada con nidos de ametralladoras MG. Bloquea el paso enemigo, protege a la tropa acuartelada (-35% daño recibido) y dispara a unidades adyacentes (+40% vs Infantería).',
  },
  coastal_gun: {
    id: 'coastal_gun',
    name: 'Cañón Costero Naval 280mm',
    shortName: 'Cañón Costero',
    costGold: 115,
    costInd: 55,
    costOil: 15,
    maxHp: 250,
    attack: 58,
    defense: 36,
    range: 2,
    garrisonDmgTakenMult: 0.65,
    antiNavalBonus: 1.65,
    requiresCoastal: true,
    stars: 4,
    roles: ['longRange', 'antiArmor'],
    description:
      'Batería pesada de defensa litoral estilo Muro Atlántico. Bombardea a 2 hexágonos con +65% de daño devastador contra buques de guerra y desembarcos anfibios, además de fuego automático defensivo.',
  },
  aa_gun: {
    id: 'aa_gun',
    name: 'Batería Antiaérea Flak 88mm',
    shortName: 'Antiaéreo Flak',
    costGold: 95,
    costInd: 45,
    costOil: 10,
    maxHp: 200,
    attack: 40,
    defense: 28,
    range: 1,
    garrisonDmgTakenMult: 0.72,
    airInterceptDmgMult: 0.45,
    airInterceptRange: 2,
    antiArmorBonus: 1.25,
    stars: 3,
    roles: ['airStrike', 'antiArmor'],
    description:
      'Paraguas antiaéreo en un radio de 2 hexágonos: intercepta cazas, bombarderos, bombas de racimo, misiles y paracaidistas reduciendo un 55% su daño, y dispara fuego directo contra blindados.',
  },
  land_fort: {
    id: 'land_fort',
    name: 'Fortaleza Pesada de Artillería',
    shortName: 'Fortaleza',
    costGold: 150,
    costInd: 75,
    costOil: 20,
    maxHp: 330,
    attack: 54,
    defense: 48,
    range: 2,
    garrisonDmgTakenMult: 0.55,
    antiArmorBonus: 1.25,
    antiInfantryBonus: 1.25,
    turnRepairHp: 14,
    stars: 4,
    roles: ['longRange', 'areaDamage', 'support'],
    description:
      'Bastión acorazado de 360° estilo Línea Maginot / Siegfried. Cañonea a 2 hexágonos cada turno, otorga -45% de daño recibido a su guarnición y repara +14 HP por turno a tropas propias adyacentes.',
  },
  radar_station: {
    id: 'radar_station',
    name: 'Estación de Radar y Mando',
    shortName: 'Radar Táctico',
    costGold: 110,
    costInd: 50,
    costOil: 15,
    maxHp: 175,
    attack: 0,
    defense: 24,
    range: 0,
    garrisonDmgTakenMult: 0.75,
    airInterceptDmgMult: 0.7,
    airInterceptRange: 2,
    auraRange: 2,
    stars: 3,
    roles: ['support', 'longRange'],
    description:
      'Centro de alerta temprana y dirección de tiro: otorga +18% de Ataque a todas las unidades aliadas en un radio de 2 hexágonos, +1 de Alcance a artillería/flotas adyacentes y -30% de daño aéreo.',
  },
};

export interface WcTile {
  col: number;
  row: number;
  terrain: WcTerrainType;
  owner: WcFaction;
  countryId?: string;
  cityId?: string;
  oilBaseId?: string;
  portId?: string;
  fortificationId?: string;
}

export interface WcOilBase {
  id: string;
  name: string;
  col: number;
  row: number;
  owner: WcFaction;
  countryId?: string;
  level: 1 | 2 | 3;
  oilPerTurn: number;
}

export interface WcPort {
  id: string;
  name: string;
  col: number;
  row: number;
  owner: WcFaction;
  countryId?: string;
  level: 1 | 2;
}

export interface WcCity {
  id: string;
  name: string;
  col: number;
  row: number;
  owner: WcFaction;
  countryId?: string;
  countryName?: string;
  level: 1 | 2 | 3;
  hp: number;
  maxHp: number;
  isObjective?: boolean;
  hasFactory?: boolean;
  hasAirfield?: boolean;
  hasPort?: boolean;
  goldPerTurn: number;
  indPerTurn: number;
  techPerTurn: number;
}

export interface WcUnit {
  id: string;
  type: WcUnitType;
  owner: WcFaction;
  countryId?: string;
  col: number;
  row: number;
  hp: number;
  maxHp: number;
  hasMoved: boolean;
  hasAttacked: boolean;
  fortified?: boolean;
  generalId?: WcGeneralId;
  /** Turns remaining until commander active ability is ready (0 or undefined = ready) */
  commanderCooldown?: number;
  /** Temporary attack/tactical buff granted by a commander's active skill this turn */
  commanderBuffActive?: boolean;
  /** Animated render coordinates for smooth hex gliding */
  renderX?: number;
  renderY?: number;
  /** Transient combat attack recoil / lunge animation timer (seconds remaining) */
  attackAnimTimer?: number;
  attackAnimAngle?: number;
  attackAnimKind?: 'recoil' | 'lunge';
  /** Transient impact hit-flash & shake when struck by player forces */
  hitFlashTimer?: number;
  hitFlashDelay?: number;
}

export interface WcResources {
  gold: number;
  industry: number;
  oil: number;
  tech: number;
}

export interface WcCampaignDef {
  id: WcCampaignId;
  year: string;
  theaterRegion?: WcTheaterRegion;
  title: string;
  subtitle: string;
  playerNation: string;
  enemyNation: string;
  playerFlagHex: string;
  enemyFlagHex: string;
  maxTurns: number;
  cols: number;
  rows: number;
  difficultyLabel: string;
  briefing: string;
  startPlayerRes: WcResources;
  startEnemyRes: WcResources;
  /** Legend: ~=ocean, .=plain, f=forest, ^=mountain, d=desert, C=city */
  terrainRows: string[];
  cities: Array<Omit<WcCity, 'hp' | 'maxHp'>>;
  oilBases?: WcOilBase[];
  ports?: WcPort[];
  fortifications?: Array<Omit<WcFortification, 'hp' | 'maxHp'>>;
  units: Array<{
    type: WcUnitType;
    owner: WcFaction;
    countryId?: string;
    col: number;
    row: number;
    generalId?: WcGeneralId;
  }>;
  isWorldConquest?: boolean;
  worldEraYear?: number;
  playerCountryId?: string;
  tileCountryMap?: Record<string, string>;
  countryInitialOwner?: Record<string, WcFaction>;
  initialWeather?: WcWeatherType;
  weatherSchedule?: WcWeatherType[];
  tacticalChallenge?: WcCampaignChallenge;
  briefingDialog?: WcBriefingDialogueLine[];
}

export interface WcCampaignRecord {
  stars: Record<WcCampaignId, number>;
  bestTurns: Partial<Record<WcCampaignId, number>>;
  totalCitiesCaptured: number;
  totalUnitsDestroyed: number;
  worldConquestsWon?: number;
  medals?: number;
  purchasedGenerals?: WcGeneralId[];
}

export const WC_UNIT_BRANCH_LEVELS: Record<WcUnitCategory, readonly WcUnitType[]> = {
  infantry: [
    'militia',
    'infantry',
    'assault_infantry',
    'mech_infantry',
    'commando',
  ],
  armor: [
    'armored_car',
    'light_tank',
    'tank',
    'tank_destroyer',
    'heavy_tank',
  ],
  artillery: [
    'mortar_team',
    'artillery',
    'howitzer_155',
    'mobile_artillery',
    'rocket_artillery',
  ],
  naval: [
    'gunboat',
    'destroyer',
    'submarine',
    'cruiser',
    'battleship',
  ],
};

const LEGACY_UNIT_REMAP: Record<string, WcUnitType> = {
  anti_tank_infantry: 'commando',
  shock_troops: 'commando',
  exo_specops: 'commando',
  super_heavy_tank: 'heavy_tank',
  main_battle_tank: 'heavy_tank',
  titan_mammoth_tank: 'heavy_tank',
  siege_artillery: 'rocket_artillery',
  thermobaric_mlrs: 'rocket_artillery',
  ballistic_launcher: 'rocket_artillery',
  missile_cruiser: 'battleship',
  aircraft_carrier: 'battleship',
  super_dreadnought: 'battleship',
};

export function remapLegacyWcUnitType(rawType: string): WcUnitType {
  if (rawType in LEGACY_UNIT_REMAP) {
    return LEGACY_UNIT_REMAP[rawType];
  }
  if (rawType in WC_UNITS) {
    return rawType as WcUnitType;
  }
  return 'infantry';
}

export function getNextLevelUnitType(type: WcUnitType): WcUnitType | null {
  const def = WC_UNITS[type];
  if (!def) return null;
  const branch = WC_UNIT_BRANCH_LEVELS[def.category];
  const idx = branch.indexOf(type);
  if (idx < 0 || idx >= branch.length - 1) return null;
  return branch[idx + 1];
}

export function isInfantryUnit(type: WcUnitType): boolean {
  return (
    type === 'militia' ||
    type === 'infantry' ||
    type === 'assault_infantry' ||
    type === 'mech_infantry' ||
    type === 'commando'
  );
}

export function isArmorUnit(type: WcUnitType): boolean {
  return (
    type === 'armored_car' ||
    type === 'light_tank' ||
    type === 'tank' ||
    type === 'tank_destroyer' ||
    type === 'heavy_tank'
  );
}

export function isArtilleryUnit(type: WcUnitType): boolean {
  return (
    type === 'mortar_team' ||
    type === 'artillery' ||
    type === 'howitzer_155' ||
    type === 'mobile_artillery' ||
    type === 'rocket_artillery'
  );
}

export function isNavalUnit(type: WcUnitType): boolean {
  return (
    type === 'gunboat' ||
    type === 'destroyer' ||
    type === 'submarine' ||
    type === 'cruiser' ||
    type === 'battleship'
  );
}

export const WC_UNITS: Record<WcUnitType, WcUnitDef> = {
  // ===== INFANTERÍA (NIVELES 1 AL 5) =====
  militia: {
    type: 'militia',
    category: 'infantry',
    level: 1,
    stars: 2,
    roles: ['antiInfantry'],
    name: 'Milicia de Reserva',
    shortName: 'Milicia Nv.1',
    domain: 'land',
    maxHp: 95,
    attack: 22,
    defense: 9,
    move: 2,
    range: 1,
    costGold: 45,
    costInd: 5,
    costOil: 0,
    costTech: 0,
    antiInfantryBonus: 1.1,
    description:
      'Nivel 1 · Tropas de reserva de bajo coste. Ideales para defender fronteras y ocupar ciudades recién liberadas.',
  },
  infantry: {
    type: 'infantry',
    category: 'infantry',
    level: 2,
    stars: 2,
    roles: ['antiInfantry'],
    name: 'Infantería Ligera',
    shortName: 'Inf. Ligera Nv.2',
    domain: 'land',
    maxHp: 115,
    attack: 30,
    defense: 12,
    move: 2,
    range: 1,
    costGold: 60,
    costInd: 10,
    costOil: 0,
    costTech: 0,
    antiInfantryBonus: 1.15,
    description:
      'Nivel 2 · Económica y resistente en bosques y montañas. Ideal para capturar ciudades, bases petroleras y puertos.',
  },
  assault_infantry: {
    type: 'assault_infantry',
    category: 'infantry',
    level: 3,
    stars: 2,
    roles: ['antiInfantry'],
    name: 'Infantería de Asalto',
    shortName: 'Inf. Asalto Nv.3',
    domain: 'land',
    maxHp: 135,
    attack: 38,
    defense: 14,
    move: 2,
    range: 1,
    costGold: 80,
    costInd: 20,
    costOil: 5,
    costTech: 0,
    cityBonus: 1.15,
    antiInfantryBonus: 1.2,
    description:
      'Nivel 3 · Escuadra equipada con subfusiles y cargas de demolición (+20% vs infantería y +15% en asalto urbano).',
  },
  mech_infantry: {
    type: 'mech_infantry',
    category: 'infantry',
    level: 4,
    stars: 3,
    roles: ['antiInfantry', 'support'],
    name: 'Infantería Mecanizada',
    shortName: 'Inf. Mec. Nv.4',
    domain: 'land',
    maxHp: 155,
    attack: 46,
    defense: 17,
    move: 3,
    range: 1,
    costGold: 105,
    costInd: 30,
    costOil: 15,
    costTech: 0,
    antiInfantryBonus: 1.22,
    description:
      'Nivel 4 · Tropas en semioruga blindado con gran movilidad (3 mov.) y fuego sostenido antipersonal.',
  },
  commando: {
    type: 'commando',
    category: 'infantry',
    level: 5,
    stars: 4,
    roles: ['antiInfantry', 'antiArmor'],
    name: 'Comandos de Élite',
    shortName: 'Comandos Nv.5',
    domain: 'land',
    maxHp: 190,
    attack: 60,
    defense: 22,
    move: 3,
    range: 1,
    costGold: 150,
    costInd: 50,
    costOil: 18,
    costTech: 15,
    cityBonus: 1.25,
    antiInfantryBonus: 1.3,
    antiArmorBonus: 1.22,
    description:
      'Nivel 5 · Fuerzas especiales de asalto urbano: +30% contra infantería, +25% contra ciudades y letales en cobertura.',
  },

  // ===== TANQUES Y BLINDADOS (NIVELES 1 AL 5) =====
  armored_car: {
    type: 'armored_car',
    category: 'armor',
    level: 1,
    stars: 2,
    roles: ['antiInfantry'],
    name: 'Auto Blindado de Reconocimiento',
    shortName: 'Blindado Nv.1',
    domain: 'land',
    maxHp: 120,
    attack: 34,
    defense: 13,
    move: 4,
    range: 1,
    costGold: 75,
    costInd: 20,
    costOil: 10,
    costTech: 0,
    blitzkrieg: true,
    antiInfantryBonus: 1.22,
    description:
      'Nivel 1 · Vehículo 8x8 de exploración rápida con cañón ligero de 20mm, 4 de movimiento y capacidad Blitzkrieg.',
  },
  light_tank: {
    type: 'light_tank',
    category: 'armor',
    level: 2,
    stars: 2,
    roles: ['antiInfantry', 'antiArmor'],
    name: 'Tanque Ligero',
    shortName: 'T. Ligero Nv.2',
    domain: 'land',
    maxHp: 140,
    attack: 42,
    defense: 16,
    move: 4,
    range: 1,
    costGold: 95,
    costInd: 30,
    costOil: 15,
    costTech: 0,
    blitzkrieg: true,
    antiInfantryBonus: 1.2,
    description:
      'Nivel 2 · Blindado veloz (4 mov.) para flanqueos rápidos y Blitzkrieg. Ideal para barrer infantería y capturar objetivos.',
  },
  tank: {
    type: 'tank',
    category: 'armor',
    level: 3,
    stars: 3,
    roles: ['antiArmor'],
    name: 'Tanque Medio',
    shortName: 'T. Medio Nv.3',
    domain: 'land',
    maxHp: 175,
    attack: 54,
    defense: 22,
    move: 3,
    range: 1,
    costGold: 135,
    costInd: 45,
    costOil: 25,
    costTech: 0,
    blitzkrieg: true,
    antiArmorBonus: 1.15,
    description:
      'Nivel 3 · Equilibrio perfecto entre blindaje, potencia y Blitzkrieg. Al destruir un enemigo puede atacar de nuevo.',
  },
  tank_destroyer: {
    type: 'tank_destroyer',
    category: 'armor',
    level: 4,
    stars: 3,
    roles: ['antiArmor'],
    name: 'Cazacarros Pesado (Jagdpanzer)',
    shortName: 'Cazacarros Nv.4',
    domain: 'land',
    maxHp: 205,
    attack: 66,
    defense: 26,
    move: 3,
    range: 1,
    costGold: 170,
    costInd: 65,
    costOil: 32,
    costTech: 10,
    blitzkrieg: true,
    antiArmorBonus: 1.42,
    description:
      'Nivel 4 · Casamata acorazada de bajo perfil con cañón largo de alta velocidad: +42% de daño antiblindaje y Blitzkrieg.',
  },
  heavy_tank: {
    type: 'heavy_tank',
    category: 'armor',
    level: 5,
    stars: 4,
    roles: ['antiArmor'],
    name: 'Tanque Pesado (Tiger / IS-2)',
    shortName: 'T. Pesado Nv.5',
    domain: 'land',
    maxHp: 245,
    attack: 76,
    defense: 32,
    move: 2,
    range: 1,
    costGold: 215,
    costInd: 85,
    costOil: 45,
    costTech: 20,
    blitzkrieg: true,
    antiArmorBonus: 1.28,
    cityBonus: 1.15,
    description:
      'Nivel 5 · Punta de lanza acorazada antiblindaje (+28% vs tanques) con Blitzkrieg y blindaje pesado.',
  },
  // ===== ARTILLERÍA Y COHETERÍA (NIVELES 1 AL 5) =====
  mortar_team: {
    type: 'mortar_team',
    category: 'artillery',
    level: 1,
    stars: 2,
    roles: ['longRange', 'antiInfantry'],
    name: 'Mortero Pesado de Trinchera',
    shortName: 'Mortero Nv.1',
    domain: 'land',
    maxHp: 105,
    attack: 42,
    defense: 9,
    move: 2,
    range: 2,
    costGold: 85,
    costInd: 30,
    costOil: 0,
    costTech: 0,
    noCounterattack: true,
    antiInfantryBonus: 1.25,
    cityBonus: 1.2,
    description:
      'Nivel 1 · Batería de morteros de 120mm: bombardea a 2 hexágonos sin recibir contraataque (+25% contra infantería).',
  },
  artillery: {
    type: 'artillery',
    category: 'artillery',
    level: 2,
    stars: 2,
    roles: ['longRange'],
    name: 'Artillería Ligera',
    shortName: 'Art. Ligera Nv.2',
    domain: 'land',
    maxHp: 120,
    attack: 52,
    defense: 11,
    move: 2,
    range: 2,
    costGold: 110,
    costInd: 50,
    costOil: 10,
    costTech: 0,
    noCounterattack: true,
    cityBonus: 1.3,
    description:
      'Nivel 2 · Cañón de campaña remolcado: dispara a 2 hexágonos sin recibir contraataque (+30% vs ciudades).',
  },
  howitzer_155: {
    type: 'howitzer_155',
    category: 'artillery',
    level: 3,
    stars: 3,
    roles: ['longRange', 'areaDamage'],
    name: 'Obús Pesado 155mm',
    shortName: 'Obús 155 Nv.3',
    domain: 'land',
    maxHp: 138,
    attack: 60,
    defense: 14,
    move: 2,
    range: 2,
    costGold: 138,
    costInd: 60,
    costOil: 15,
    costTech: 5,
    noCounterattack: true,
    cityBonus: 1.38,
    splashRatio: 0.2,
    description:
      'Nivel 3 · Pieza artillera pesada de 155mm con proyectiles de alto explosivo (+38% vs ciudades y daño expansivo).',
  },
  mobile_artillery: {
    type: 'mobile_artillery',
    category: 'artillery',
    level: 4,
    stars: 3,
    roles: ['longRange', 'antiArmor'],
    name: 'Artillería Móvil',
    shortName: 'Art. Móvil Nv.4',
    domain: 'land',
    maxHp: 160,
    attack: 68,
    defense: 18,
    move: 3,
    range: 2,
    costGold: 165,
    costInd: 70,
    costOil: 25,
    costTech: 10,
    noCounterattack: true,
    cityBonus: 1.35,
    antiArmorBonus: 1.25,
    description:
      'Nivel 4 · Obús autopropulsado blindado: alta movilidad (3 mov.), sin contraataque y +25% antiblindaje contra tanques.',
  },
  rocket_artillery: {
    type: 'rocket_artillery',
    category: 'artillery',
    level: 5,
    stars: 4,
    roles: ['areaDamage', 'longRange'],
    name: 'Lanzacohetes (MLRS)',
    shortName: 'Lanzacohetes Nv.5',
    domain: 'land',
    maxHp: 155,
    attack: 76,
    defense: 15,
    move: 2,
    range: 3,
    costGold: 220,
    costInd: 95,
    costOil: 40,
    costTech: 25,
    noCounterattack: true,
    cityBonus: 1.4,
    antiInfantryBonus: 1.25,
    splashRatio: 0.45,
    description:
      'Nivel 5 · Salva de cohetes a 3 hexágonos sin contraataque. Alto Daño en Área (45% a enemigos adyacentes).',
  },
  // ===== NAVAL — MARINA DE GUERRA (NIVELES 1 AL 5, SOLO PUERTOS NAVALES) =====
  gunboat: {
    type: 'gunboat',
    category: 'naval',
    level: 1,
    stars: 2,
    roles: ['longRange'],
    name: 'Cañonera Patrullera Costera',
    shortName: 'Cañonera Nv.1',
    domain: 'sea',
    maxHp: 145,
    attack: 38,
    defense: 14,
    move: 4,
    range: 1,
    costGold: 105,
    costInd: 35,
    costOil: 15,
    costTech: 0,
    description:
      'Nivel 1 · Lancha torpedera y cañonera veloz (4 mov.) para asegurar litorales y escoltar desembarcos.',
  },
  destroyer: {
    type: 'destroyer',
    category: 'naval',
    level: 2,
    stars: 2,
    roles: ['longRange'],
    name: 'Destructor Naval',
    shortName: 'Destructor Nv.2',
    domain: 'sea',
    maxHp: 175,
    attack: 48,
    defense: 18,
    move: 3,
    range: 2,
    costGold: 140,
    costInd: 55,
    costOil: 25,
    costTech: 0,
    description:
      'Nivel 2 · Buque rápido para controlar el mar y capturar puertos costeros. Se construye en Puertos Navales.',
  },
  submarine: {
    type: 'submarine',
    category: 'naval',
    level: 3,
    stars: 3,
    roles: ['antiArmor'],
    name: 'Submarino de Ataque (U-Boot)',
    shortName: 'Submarino Nv.3',
    domain: 'sea',
    maxHp: 165,
    attack: 62,
    defense: 17,
    move: 3,
    range: 1,
    costGold: 165,
    costInd: 65,
    costOil: 30,
    costTech: 5,
    noCounterattack: true,
    antiArmorBonus: 1.35,
    description:
      'Nivel 3 · Cazador silencioso con torpedos pesados: ataca buques y transportes sin recibir contraataque.',
  },
  cruiser: {
    type: 'cruiser',
    category: 'naval',
    level: 4,
    stars: 3,
    roles: ['longRange', 'antiArmor'],
    name: 'Crucero de Batalla',
    shortName: 'Crucero Nv.4',
    domain: 'sea',
    maxHp: 220,
    attack: 66,
    defense: 23,
    move: 3,
    range: 2,
    costGold: 185,
    costInd: 75,
    costOil: 35,
    costTech: 10,
    cityBonus: 1.2,
    description:
      'Nivel 4 · Buque escolta blindado con cañones rápidos y excelente alcance costero.',
  },
  battleship: {
    type: 'battleship',
    category: 'naval',
    level: 5,
    stars: 4,
    roles: ['areaDamage', 'longRange'],
    name: 'Acorazado Pesado',
    shortName: 'Acorazado Nv.5',
    domain: 'sea',
    maxHp: 280,
    attack: 86,
    defense: 28,
    move: 2,
    range: 2,
    costGold: 245,
    costInd: 105,
    costOil: 50,
    costTech: 25,
    cityBonus: 1.35,
    splashRatio: 0.3,
    description:
      'Nivel 5 · Bombardeo naval devastador de 406mm con daño en área contra flotas y defensas costeras.',
  },
};

export const WC_AIR_OPS: Record<WcAirOpType, WcAirOpDef> = {
  // ===== AVIACIÓN =====
  fighter: {
    type: 'fighter',
    group: 'aviation',
    stars: 2,
    roles: ['airStrike', 'antiInfantry'],
    name: 'Caza',
    shortName: 'Caza',
    range: 4,
    damage: 48,
    cityDamage: 22,
    antiInfantryBonus: 1.25,
    costGold: 65,
    costInd: 20,
    costOil: 20,
    costTech: 0,
    description: 'Incursión rápida de cazas contra tropas enemigas dentro de 4 hexágonos (+25% vs infantería).',
  },
  bomber: {
    type: 'bomber',
    group: 'aviation',
    stars: 3,
    roles: ['airStrike', 'areaDamage'],
    name: 'Bombardero',
    shortName: 'Bombardero',
    range: 5,
    damage: 72,
    cityDamage: 70,
    splashRatio: 0.3,
    costGold: 115,
    costInd: 45,
    costOil: 35,
    costTech: 15,
    description: 'Demuele fortificaciones urbanas y blindados pesados a 5 hexágonos con daño explosivo en área.',
  },
  precision_strike: {
    type: 'precision_strike',
    group: 'aviation',
    stars: 4,
    roles: ['airStrike', 'antiArmor', 'longRange'],
    name: 'Ataque de Precisión',
    shortName: 'Ataque Precisión',
    range: 6,
    damage: 96,
    cityDamage: 55,
    antiArmorBonus: 1.3,
    costGold: 155,
    costInd: 55,
    costOil: 45,
    costTech: 25,
    description: 'Caza táctico de precisión (alcance 6): +30% de daño antiblindaje contra tanques pesados y artillería.',
  },

  // ===== BOMBAS Y APOYO =====
  air_bomb: {
    type: 'air_bomb',
    group: 'ordnance',
    stars: 2,
    roles: ['airStrike'],
    name: 'Bomba Aérea',
    shortName: 'Bomba Aérea',
    range: 4,
    damage: 54,
    cityDamage: 48,
    costGold: 75,
    costInd: 30,
    costOil: 20,
    costTech: 0,
    description: 'Bombardeo táctico de alto explosivo para ablandar ciudades y posiciones defensivas (alcance 4).',
  },
  cluster_bomb: {
    type: 'cluster_bomb',
    group: 'ordnance',
    stars: 3,
    roles: ['areaDamage', 'antiInfantry', 'airStrike'],
    name: 'Bomba de Racimo',
    shortName: 'Bomba Racimo',
    range: 5,
    damage: 62,
    cityDamage: 45,
    antiInfantryBonus: 1.25,
    splashRatio: 0.6,
    costGold: 120,
    costInd: 45,
    costOil: 30,
    costTech: 15,
    description: 'Alto Daño en Área: golpea el objetivo e inflige 60% de daño a todos los enemigos en hexágonos adyacentes.',
  },
  cruise_missile: {
    type: 'cruise_missile',
    group: 'ordnance',
    stars: 4,
    roles: ['longRange', 'areaDamage', 'airStrike'],
    name: 'Misil de Crucero',
    shortName: 'Misil Crucero',
    range: 8,
    damage: 112,
    cityDamage: 95,
    splashRatio: 0.4,
    costGold: 180,
    costInd: 75,
    costOil: 45,
    costTech: 35,
    description: 'Misil guiado de largo alcance (8 hexágonos): impacto devastador en área sobre ciudades y blindados.',
  },
  atomic_bomb: {
    type: 'atomic_bomb',
    group: 'ordnance',
    stars: 5,
    roles: ['longRange', 'areaDamage', 'airStrike'],
    name: 'Bomba Atómica',
    shortName: 'Bomba Atómica',
    range: 10,
    damage: 240,
    cityDamage: 185,
    splashRatio: 0.72,
    costGold: 320,
    costInd: 140,
    costOil: 80,
    costTech: 95,
    description:
      '☢️ Arma Nuclear Estratégica (alcance 10): aniquila el objetivo y desata una onda expansiva atómica de 2 hexágonos que arrasa tropas, fortificaciones y ciudades. Inmune a antiaéreos.',
  },
  air_supply: {
    type: 'air_supply',
    group: 'ordnance',
    stars: 3,
    roles: ['support'],
    name: 'Suministros Aéreos',
    shortName: 'Suministros',
    range: 5,
    damage: 0,
    cityDamage: 0,
    healAmount: 85,
    costGold: 80,
    costInd: 20,
    costOil: 20,
    costTech: 0,
    description: 'Apoyo Estratégico: lanza suministros sobre una unidad propia o aliada (+85 HP y refuerzo de combate).',
  },
  paratrooper: {
    type: 'paratrooper',
    group: 'ordnance',
    stars: 3,
    roles: ['support', 'airStrike'],
    name: 'Paracaidistas',
    shortName: 'Paracaidistas',
    range: 4,
    damage: 0,
    cityDamage: 0,
    costGold: 95,
    costInd: 25,
    costOil: 30,
    costTech: 10,
    description: 'Apoyo Estratégico: despliega una división de Infantería tras líneas enemigas (alcance 4).',
  },
};

export const WC_GENERALS: Record<WcGeneralId, WcGeneralDef> = {
  // ===== 5 ESTRELLAS (3 Generales de Élite) =====
  patton: {
    id: 'patton',
    name: 'Gral. Patton',
    rank: 'Comandante Blindado',
    specialty: 'armor',
    atkBonus: 0.34,
    hpBonus: 55,
    moveBonus: 1,
    costGold: 100,
    stars: 5,
    accentHex: '#f59e0b',
    bio: 'Asalto blindado imparable: +34% ATQ en tanques, +1 MOV y +55 HP.',
    passiveName: 'Punta de Lanza',
    passiveSummary: '-45% daño de contraataque, otorga Blitzkrieg y recupera +15 HP al eliminar enemigos.',
    passiveTag: '⚡ Blitz +15 HP/baja',
    activeName: 'Avance Relámpago',
    activeSummary: 'Restablece de inmediato el movimiento y ataque de esta unidad.',
    activeCooldown: 3,
    counterDmgMult: 0.55,
    healOnKill: 15,
    grantsBlitzkrieg: true,
  },
  zhukov: {
    id: 'zhukov',
    name: 'Mcal. Zhukov',
    rank: 'Mariscal de Artillería',
    specialty: 'artillery',
    atkBonus: 0.34,
    hpBonus: 55,
    moveBonus: 0,
    rangeBonus: 1,
    costGold: 105,
    stars: 5,
    accentHex: '#ef4444',
    bio: 'Supremacía de fuego pesado: +34% ATQ y +1 Alcance en artillería, +55 HP.',
    passiveName: 'Alcance de Artillería +1',
    passiveSummary: '+1 hexágono de alcance en artillería, +25% daño a ciudades y anula contraataques.',
    passiveTag: '🎯 +1 Alcance Art.',
    activeName: 'Barrera de Artillería',
    activeSummary: 'Impacta con -38 HP a todos los enemigos dentro de su alcance sin gastar el ataque.',
    activeCooldown: 3,
    suppressesCounterattack: true,
    cityBombardBonus: 1.25,
  },
  nimitz: {
    id: 'nimitz',
    name: 'Alm. Nimitz',
    rank: 'Almirante de Flota',
    specialty: 'naval',
    atkBonus: 0.35,
    hpBonus: 60,
    moveBonus: 1,
    rangeBonus: 1,
    costGold: 98,
    stars: 5,
    accentHex: '#22d3ee',
    bio: 'Dominio total de los mares: +35% ATQ, +1 Alcance y +1 MOV naval, +60 HP.',
    passiveName: 'Supremacía Naval',
    passiveSummary: '+1 Alcance en barcos, regenera +20 HP/turno y recibe -20% menos daño.',
    passiveTag: '⚓ +1 Alcance +20 HP',
    activeName: 'Bombardeo de Flota',
    activeSummary: 'Repara +35 HP al buque e impacta con -35 HP a enemigos a distancia ≤ 3.',
    activeCooldown: 3,
    selfRegenPerTurn: 20,
    dmgTakenMult: 0.8,
  },

  // ===== 4 ESTRELLAS (4 Generales de Alto Mando) =====
  rommel: {
    id: 'rommel',
    name: 'Gral. Rommel',
    rank: 'Zorro del Desierto',
    specialty: 'armor',
    atkBonus: 0.28,
    hpBonus: 46,
    moveBonus: 2,
    costGold: 86,
    stars: 4,
    accentHex: '#eab308',
    bio: 'Maniobra relámpago: +28% ATQ blindado, +2 MOV en tanques y +46 HP.',
    passiveName: 'Cazador de Blindados',
    passiveSummary: '+22% daño antiblindaje contra tanques enemigos y -25% daño de contraataque.',
    passiveTag: '🛡 +22% Antitanque',
    activeName: 'Maniobra Envolvente',
    activeSummary: 'Recarga el movimiento y otorga +30% ATQ en el próximo ataque de este turno.',
    activeCooldown: 3,
    antiArmorBonus: 1.22,
    counterDmgMult: 0.75,
  },
  macarthur: {
    id: 'macarthur',
    name: 'Gral. MacArthur',
    rank: 'Comandante de Infantería',
    specialty: 'infantry',
    atkBonus: 0.29,
    hpBonus: 54,
    moveBonus: 1,
    costGold: 82,
    stars: 4,
    accentHex: '#10b981',
    bio: 'Liderazgo en primera línea: +29% ATQ en infantería, +1 MOV y +54 HP.',
    passiveName: 'Regeneración de Infantería',
    passiveSummary: 'Regenera +26 HP/turno en su unidad y +18 HP/turno a la infantería aliada adyacente.',
    passiveTag: '💚 +26/+18 HP Inf.',
    activeName: 'Reagrupación de Asalto',
    activeSummary: 'Cura +45 HP a su unidad y +25 HP a toda la infantería aliada a 2 hexágonos.',
    activeCooldown: 3,
    selfRegenPerTurn: 26,
    infantryAuraRegen: 18,
    antiInfantryBonus: 1.2,
  },
  konev: {
    id: 'konev',
    name: 'Mcal. Konev',
    rank: 'Maestro de Cohetería',
    specialty: 'artillery',
    atkBonus: 0.28,
    hpBonus: 44,
    moveBonus: 1,
    rangeBonus: 1,
    costGold: 85,
    stars: 4,
    accentHex: '#f97316',
    bio: 'Artillería móvil destructiva: +28% ATQ, +1 Alcance, +1 MOV en artillería y +44 HP.',
    passiveName: 'Batería Explosiva',
    passiveSummary: '+1 Alcance en artillería y añade +25% de daño en área (splash) a cada disparo.',
    passiveTag: '💥 +1 Alcance + Área',
    activeName: 'Salva de Cohetes',
    activeSummary: 'Otorga +35% ATQ explosivo este turno y recarga el ataque de la unidad.',
    activeCooldown: 3,
    extraSplashRatio: 0.25,
    suppressesCounterattack: true,
  },
  eisenhower: {
    id: 'eisenhower',
    name: 'Gral. Eisenhower',
    rank: 'Comandante Supremo Aliado',
    specialty: 'all',
    atkBonus: 0.26,
    hpBonus: 58,
    moveBonus: 1,
    costGold: 88,
    stars: 4,
    accentHex: '#fbbf24',
    bio: 'Mando supremo interarmas: +26% ATQ en cualquier unidad, +1 MOV y +58 HP.',
    passiveName: 'Mando Supremo SHAEF',
    passiveSummary: 'Otorga Blitzkrieg a cualquier unidad, regenera +20 HP/turno y protege aliados (-15% daño).',
    passiveTag: '★ Blitz Universal + Aura',
    activeName: 'Operación Overlord',
    activeSummary: 'Restablece movimiento y ataque de su unidad y cura +30 HP a aliados a 2 hexágonos.',
    activeCooldown: 3,
    grantsBlitzkrieg: true,
    selfRegenPerTurn: 20,
    allyAuraDmgTakenMult: 0.85,
  },

  // ===== 3 ESTRELLAS (3 Generales Veteranos) =====
  montgomery: {
    id: 'montgomery',
    name: 'Gral. Montgomery',
    rank: 'Estratega Defensivo',
    specialty: 'all',
    atkBonus: 0.22,
    hpBonus: 50,
    moveBonus: 0,
    costGold: 70,
    stars: 3,
    accentHex: '#38bdf8',
    bio: 'Mando táctico universal: +22% ATQ en cualquier unidad y +50 HP.',
    passiveName: 'Bastión Inquebrantable',
    passiveSummary: 'Reduce -22% el daño recibido y protege a aliados adyacentes (-12% daño).',
    passiveTag: '🏰 -22% Daño / Aura',
    activeName: 'Línea Fortificada',
    activeSummary: 'Fortifica sin gastar turno y repara +25 HP instantáneamente.',
    activeCooldown: 3,
    dmgTakenMult: 0.78,
    allyAuraDmgTakenMult: 0.88,
  },
  guderian: {
    id: 'guderian',
    name: 'Gral. Guderian',
    rank: 'Líder de Asalto',
    specialty: 'infantry',
    atkBonus: 0.24,
    hpBonus: 42,
    moveBonus: 1,
    costGold: 66,
    stars: 3,
    accentHex: '#a855f7',
    bio: 'Disciplina férrea: +24% ATQ en infantería, +1 MOV y +42 HP.',
    passiveName: 'Moral de Acero',
    passiveSummary: 'Nunca pierde potencia de ataque al estar herido y regenera +15 HP/turno en infantería.',
    passiveTag: '🔥 100% ATQ +15 HP',
    activeName: 'Grito de Carga',
    activeSummary: 'Inspira (+30% ATQ) a su unidad y a los aliados adyacentes durante este turno.',
    activeCooldown: 3,
    selfRegenPerTurn: 15,
    ignoreWoundedPenalty: true,
  },
  chuikov: {
    id: 'chuikov',
    name: 'Gral. Chuikov',
    rank: 'Defensor de Stalingrado',
    specialty: 'infantry',
    atkBonus: 0.24,
    hpBonus: 48,
    moveBonus: 1,
    costGold: 68,
    stars: 3,
    accentHex: '#fb7185',
    bio: 'Maestro del combate urbano: +24% ATQ en infantería, +1 MOV y +48 HP.',
    passiveName: 'Fortaleza Urbana',
    passiveSummary: 'Mantiene 100% ATQ herido, reduce -24% el daño recibido y +25% daño a ciudades.',
    passiveTag: '🏰 -24% Daño +25% Ciudad',
    activeName: '¡Ni un Paso Atrás!',
    activeSummary: 'Fortifica la posición, cura +40 HP y otorga +30% ATQ este turno.',
    activeCooldown: 3,
    ignoreWoundedPenalty: true,
    dmgTakenMult: 0.76,
    cityBombardBonus: 1.25,
    selfRegenPerTurn: 14,
  },

  // ===== 2 ESTRELLAS (3 Generales de Campaña) =====
  rokossovsky: {
    id: 'rokossovsky',
    name: 'Mcal. Rokossovsky',
    rank: 'Comandante Acorazado',
    specialty: 'armor',
    atkBonus: 0.2,
    hpBonus: 38,
    moveBonus: 1,
    costGold: 54,
    stars: 2,
    accentHex: '#f43f5e',
    bio: 'Tenaza blindada soviética: +20% ATQ en tanques, +1 MOV y +38 HP.',
    passiveName: 'Operación Bagratión',
    passiveSummary: 'Otorga Blitzkrieg, regenera +14 HP/turno y recupera +12 HP al eliminar enemigos.',
    passiveTag: '⚡ +14 HP/t +12 HP/baja',
    activeName: 'Doble Tenaza',
    activeSummary: 'Impacta con -28 HP a los enemigos adyacentes y recarga el ataque de la unidad.',
    activeCooldown: 3,
    selfRegenPerTurn: 14,
    healOnKill: 12,
    grantsBlitzkrieg: true,
  },
  brooke: {
    id: 'brooke',
    name: 'Mcal. Alan Brooke',
    rank: 'Oficial de Artillería Real',
    specialty: 'artillery',
    atkBonus: 0.19,
    hpBonus: 36,
    moveBonus: 1,
    rangeBonus: 1,
    costGold: 56,
    stars: 2,
    accentHex: '#c084fc',
    bio: 'Coordinación de fuego real: +19% ATQ, +1 Alcance y +1 MOV en artillería, +36 HP.',
    passiveName: 'Barrera Coordinada',
    passiveSummary: '+1 Alcance en artillería, anula contraataques y protege aliados adyacentes (-12% daño).',
    passiveTag: '🎯 +1 Alcance + Aura -12%',
    activeName: 'Fuego Reglado',
    activeSummary: 'Recarga el ataque de la unidad y otorga +30% ATQ durante este turno.',
    activeCooldown: 3,
    suppressesCounterattack: true,
    allyAuraDmgTakenMult: 0.88,
  },
  cunningham: {
    id: 'cunningham',
    name: 'Alm. Cunningham',
    rank: 'Almirante del Mediterráneo',
    specialty: 'naval',
    atkBonus: 0.2,
    hpBonus: 42,
    moveBonus: 1,
    rangeBonus: 1,
    costGold: 52,
    stars: 2,
    accentHex: '#22d3ee',
    bio: 'Dominio acorazado del mar: +20% ATQ, +1 Alcance y +1 MOV naval, +42 HP.',
    passiveName: 'Escuadra Real',
    passiveSummary: '+1 Alcance naval, reduce -18% el daño recibido y regenera +16 HP/turno.',
    passiveTag: '⚓ -18% Daño +16 HP/t',
    activeName: 'Andanada de Acorazado',
    activeSummary: 'Repara +32 HP al buque e impacta con -28 HP a enemigos a distancia ≤ 3.',
    activeCooldown: 3,
    dmgTakenMult: 0.82,
    selfRegenPerTurn: 16,
  },

  // ===== 1 ESTRELLA (2 Generales de Vanguardia) =====
  slim: {
    id: 'slim',
    name: 'Mcal. Slim',
    rank: 'Oficial de Infantería',
    specialty: 'infantry',
    atkBonus: 0.15,
    hpBonus: 30,
    moveBonus: 1,
    costGold: 38,
    stars: 1,
    accentHex: '#2dd4bf',
    bio: 'Resiliencia táctica en campaña: +15% ATQ en infantería, +1 MOV y +30 HP.',
    passiveName: 'Logística de Jungla',
    passiveSummary: 'Regenera +16 HP/turno, +12 HP a infantería adyacente y nunca pierde ATQ herido.',
    passiveTag: '💚 +16 HP/t + 100% ATQ',
    activeName: 'Columna de Suministros',
    activeSummary: 'Cura +32 HP a su unidad y recarga su movimiento para reposicionarse.',
    activeCooldown: 3,
    selfRegenPerTurn: 16,
    infantryAuraRegen: 12,
    ignoreWoundedPenalty: true,
  },
  donitz: {
    id: 'donitz',
    name: 'Alm. Dönitz',
    rank: 'Comandante de Submarinos',
    nation: 'Alemania',
    specialty: 'naval',
    atkBonus: 0.16,
    hpBonus: 32,
    moveBonus: 1,
    rangeBonus: 1,
    costGold: 40,
    stars: 1,
    accentHex: '#38bdf8',
    bio: 'Acecho submarino ágil: +16% ATQ, +1 Alcance y +1 MOV naval, +32 HP.',
    passiveName: 'Manada de Lobos',
    passiveSummary: '+1 Alcance naval, anula contraataques y recupera +14 HP al hundir enemigos.',
    passiveTag: '🐺 +1 Alcance +14 HP/baja',
    activeName: 'Salva de Torpedos',
    activeSummary: 'Restablece movimiento y ataque del buque con +25% ATQ letal.',
    activeCooldown: 3,
    suppressesCounterattack: true,
    healOnKill: 14,
  },

  // ===== NUEVOS 5★ (3) =====
  manstein: {
    id: 'manstein',
    name: 'Mcal. von Manstein',
    rank: 'Estratega del Golpe de Hoz',
    nation: 'Alemania',
    specialty: 'armor',
    atkBonus: 0.35,
    hpBonus: 58,
    moveBonus: 1,
    costGold: 104,
    stars: 5,
    accentHex: '#f59e0b',
    bio: 'Genio de la guerra móvil: +35% ATQ blindado, +1 MOV y +58 HP.',
    passiveName: 'Golpe de Hoz',
    passiveSummary: 'Otorga Blitzkrieg, +25% daño antiblindaje y -40% daño de contraataque.',
    passiveTag: '⚡ Blitz +25% Antitanque',
    activeName: 'Ruptura de Kursk',
    activeSummary: 'Reactiva movimiento y ataque blindado con impacto a enemigos adyacentes.',
    activeCooldown: 3,
    grantsBlitzkrieg: true,
    antiArmorBonus: 1.25,
    counterDmgMult: 0.6,
  },
  yamamoto: {
    id: 'yamamoto',
    name: 'Alm. Yamamoto',
    rank: 'Almirante de la Flota Combinada',
    nation: 'Japón',
    specialty: 'naval',
    atkBonus: 0.34,
    hpBonus: 56,
    moveBonus: 1,
    rangeBonus: 1,
    costGold: 102,
    stars: 5,
    accentHex: '#e11d48',
    bio: 'Arquitecto de la Flota Combinada: +34% ATQ, +1 Alcance y +1 MOV naval, +56 HP.',
    passiveName: 'Decisive Battle',
    passiveSummary: '+1 Alcance naval, anula contraataques y regenera +18 HP/turno.',
    passiveTag: '⚓ +1 Alcance +18 HP/t',
    activeName: 'Golpe Aeronaval',
    activeSummary: 'Repara el buque y desata una andanada de largo alcance sobre la flota rival.',
    activeCooldown: 3,
    suppressesCounterattack: true,
    selfRegenPerTurn: 18,
  },
  marshall: {
    id: 'marshall',
    name: 'Gral. Marshall',
    rank: 'Arquitecto de la Victoria',
    nation: 'EE. UU.',
    specialty: 'all',
    atkBonus: 0.32,
    hpBonus: 62,
    moveBonus: 1,
    costGold: 100,
    stars: 5,
    accentHex: '#fbbf24',
    bio: 'Coordinación global total: +32% ATQ en cualquier unidad, +1 MOV y +62 HP.',
    passiveName: 'Logística Mundial',
    passiveSummary: 'Regenera +22 HP/turno, protege aliados (-18% daño) y otorga Blitzkrieg.',
    passiveTag: '★ Blitz + Aura -18% Daño',
    activeName: 'Movilización Total',
    activeSummary: 'Inspira +30% ATQ a aliados cercanos, cura y recarga la marcha.',
    activeCooldown: 3,
    grantsBlitzkrieg: true,
    selfRegenPerTurn: 22,
    allyAuraDmgTakenMult: 0.82,
  },

  // ===== NUEVOS 4★ (11) =====
  bradley: {
    id: 'bradley',
    name: 'Gral. Bradley',
    rank: 'General del Soldado',
    nation: 'EE. UU.',
    specialty: 'infantry',
    atkBonus: 0.28,
    hpBonus: 52,
    moveBonus: 1,
    costGold: 82,
    stars: 4,
    accentHex: '#22c55e',
    bio: 'Maestro de la ruptura de Cobra: +28% ATQ en infantería, +1 MOV y +52 HP.',
    passiveName: 'Operación Cobra',
    passiveSummary: '+22% antipersonal, regenera +18 HP/turno y apoya a la infantería vecina.',
    passiveTag: '💚 +18/+14 HP Inf.',
    activeName: 'Asalto Coordinado',
    activeSummary: 'Cura +40 HP a su división e inspira a la infantería aliada cercana.',
    activeCooldown: 3,
    selfRegenPerTurn: 18,
    infantryAuraRegen: 14,
    antiInfantryBonus: 1.22,
  },
  de_gaulle: {
    id: 'de_gaulle',
    name: 'Gral. De Gaulle',
    rank: 'Líder de la Francia Libre',
    nation: 'Francia',
    specialty: 'armor',
    atkBonus: 0.27,
    hpBonus: 48,
    moveBonus: 1,
    costGold: 80,
    stars: 4,
    accentHex: '#3b82f6',
    bio: 'Pionero de la guerra acorazada francesa: +27% ATQ en tanques, +1 MOV y +48 HP.',
    passiveName: 'Llama de la Resistencia',
    passiveSummary: 'Nunca pierde ATQ al estar herido y +20% contra ciudades enemigas.',
    passiveTag: '🔥 100% ATQ +20% Ciudad',
    activeName: 'Contraataque de Montcornet',
    activeSummary: 'Reactiva el asalto blindado con +30% ATQ y choque cercano.',
    activeCooldown: 3,
    ignoreWoundedPenalty: true,
    cityBombardBonus: 1.2,
    grantsBlitzkrieg: true,
  },
  vasilevsky: {
    id: 'vasilevsky',
    name: 'Mcal. Vasilevsky',
    rank: 'Jefe de Estado Mayor',
    nation: 'URSS',
    specialty: 'all',
    atkBonus: 0.27,
    hpBonus: 54,
    moveBonus: 1,
    costGold: 84,
    stars: 4,
    accentHex: '#dc2626',
    bio: 'Planificador de Stalingrado y Manchuria: +27% ATQ universal, +1 MOV y +54 HP.',
    passiveName: 'Tenaza Estratégica',
    passiveSummary: 'Reduce -18% daño recibido y protege a todas las tropas vecinas (-14%).',
    passiveTag: '🛡 -18% Daño + Aura',
    activeName: 'Ofensiva de Manchuria',
    activeSummary: 'Recarga la unidad e inspira +30% ATQ a fuerzas cercanas.',
    activeCooldown: 3,
    dmgTakenMult: 0.82,
    allyAuraDmgTakenMult: 0.86,
  },
  yamashita: {
    id: 'yamashita',
    name: 'Gral. Yamashita',
    rank: 'Tigre de Malasia',
    nation: 'Japón',
    specialty: 'infantry',
    atkBonus: 0.29,
    hpBonus: 46,
    moveBonus: 2,
    costGold: 80,
    stars: 4,
    accentHex: '#f43f5e',
    bio: 'Incursión relámpago en jungla: +29% ATQ en infantería, +2 MOV y +46 HP.',
    passiveName: 'Asalto en Bicicleta',
    passiveSummary: '+25% daño antipersonal y +16 HP al eliminar unidades.',
    passiveTag: '⚡ +25% Anti-Inf +16 HP',
    activeName: 'Caída de Singapur',
    activeSummary: 'Cura +38 HP, reposiciona al escuadrón y potencia el asalto.',
    activeCooldown: 3,
    antiInfantryBonus: 1.25,
    healOnKill: 16,
  },
  model: {
    id: 'model',
    name: 'Mcal. Model',
    rank: 'El Bombero del Frente',
    nation: 'Alemania',
    specialty: 'all',
    atkBonus: 0.25,
    hpBonus: 56,
    moveBonus: 1,
    costGold: 82,
    stars: 4,
    accentHex: '#64748b',
    bio: 'Maestro de la defensa elástica: +25% ATQ universal, +1 MOV y +56 HP.',
    passiveName: 'Escudo de Acero',
    passiveSummary: 'Recibe -25% menos daño, regenera +18 HP/turno y anula penalti por heridas.',
    passiveTag: '🏰 -25% Daño +18 HP/t',
    activeName: 'Contención Inmediata',
    activeSummary: 'Fortifica la posición, cura +35 HP y protege el sector.',
    activeCooldown: 3,
    dmgTakenMult: 0.75,
    selfRegenPerTurn: 18,
    ignoreWoundedPenalty: true,
  },
  rundstedt: {
    id: 'rundstedt',
    name: 'Mcal. von Rundstedt',
    rank: 'Comandante del Oeste',
    nation: 'Alemania',
    specialty: 'infantry',
    atkBonus: 0.26,
    hpBonus: 50,
    moveBonus: 1,
    costGold: 78,
    stars: 4,
    accentHex: '#94a3b8',
    bio: 'Veterano comandante prusiano: +26% ATQ en infantería, +1 MOV y +50 HP.',
    passiveName: 'Disciplina Prusiana',
    passiveSummary: 'Protege aliados adyacentes (-15% daño) y resiste -18% daño enemigo.',
    passiveTag: '🛡 Aura -15% / -18% Daño',
    activeName: 'Frente Compacto',
    activeSummary: 'Refuerza la línea con curación y bonificación táctica de combate.',
    activeCooldown: 3,
    dmgTakenMult: 0.82,
    allyAuraDmgTakenMult: 0.85,
  },
  halsey: {
    id: 'halsey',
    name: 'Alm. Halsey',
    rank: 'Toro del Pacífico',
    nation: 'EE. UU.',
    specialty: 'naval',
    atkBonus: 0.3,
    hpBonus: 50,
    moveBonus: 2,
    rangeBonus: 1,
    costGold: 86,
    stars: 4,
    accentHex: '#06b6d4',
    bio: 'Ataque naval agresivo: +30% ATQ, +1 Alcance, +2 MOV naval y +50 HP.',
    passiveName: 'Fuerza de Tareas 38',
    passiveSummary: '+1 Alcance naval, +18 HP al hundir buques y -25% contraataque.',
    passiveTag: '⚓ +1 Alcance +18 HP/baja',
    activeName: '¡Atacad sin Piedad!',
    activeSummary: 'Repara el buque y bombardea enemigos navales y costeros a distancia.',
    activeCooldown: 3,
    healOnKill: 18,
    counterDmgMult: 0.75,
  },
  spruance: {
    id: 'spruance',
    name: 'Alm. Spruance',
    rank: 'Vencedor de Midway',
    nation: 'EE. UU.',
    specialty: 'naval',
    atkBonus: 0.28,
    hpBonus: 52,
    moveBonus: 1,
    rangeBonus: 1,
    costGold: 84,
    stars: 4,
    accentHex: '#0ea5e9',
    bio: 'Precisión táctica en Midway: +28% ATQ, +1 Alcance y +1 MOV naval, +52 HP.',
    passiveName: 'Emboscada en Midway',
    passiveSummary: '+1 Alcance naval, -20% daño recibido y anula contraataques.',
    passiveTag: '🎯 +1 Alcance -20% Daño',
    activeName: 'Ola de Portaaviones',
    activeSummary: 'Repara la flota y descarga fuego preciso sobre escuadras rivales.',
    activeCooldown: 3,
    dmgTakenMult: 0.8,
    suppressesCounterattack: true,
  },
  alexander: {
    id: 'alexander',
    name: 'Mcal. Alexander',
    rank: 'Comandante del Mediterráneo',
    nation: 'Reino Unido',
    specialty: 'all',
    atkBonus: 0.25,
    hpBonus: 52,
    moveBonus: 1,
    costGold: 80,
    stars: 4,
    accentHex: '#38bdf8',
    bio: 'Coordinación aliada de Túnez a Italia: +25% ATQ universal, +1 MOV y +52 HP.',
    passiveName: 'Coalición Mediterránea',
    passiveSummary: 'Protege a los aliados cercanos (-14% daño) y regenera +16 HP/turno.',
    passiveTag: '✚ Aura -14% +16 HP/t',
    activeName: 'Avance de Salerno',
    activeSummary: 'Reactiva la moral aliada y cura a las tropas en el sector.',
    activeCooldown: 3,
    allyAuraDmgTakenMult: 0.86,
    selfRegenPerTurn: 16,
  },
  vatutin: {
    id: 'vatutin',
    name: 'Gral. Vatutin',
    rank: 'Vencedor de Kursk',
    nation: 'URSS',
    specialty: 'armor',
    atkBonus: 0.28,
    hpBonus: 48,
    moveBonus: 1,
    costGold: 82,
    stars: 4,
    accentHex: '#ef4444',
    bio: 'Ruptura acorazada de Vorónezh a Kiev: +28% ATQ en tanques, +1 MOV y +48 HP.',
    passiveName: 'Ariete de Kiev',
    passiveSummary: '+22% antiblindaje, Blitzkrieg y +12 HP por unidad destruida.',
    passiveTag: '⚡ Blitz +22% Antitanque',
    activeName: 'Carga de T-34',
    activeSummary: 'Reactiva el disparo blindado y golpea a carros cercanos.',
    activeCooldown: 3,
    grantsBlitzkrieg: true,
    antiArmorBonus: 1.22,
    healOnKill: 12,
  },
  peng_dehuai: {
    id: 'peng_dehuai',
    name: 'Mcal. Peng Dehuai',
    rank: 'Comandante de los Cien Regimientos',
    nation: 'China',
    specialty: 'infantry',
    atkBonus: 0.27,
    hpBonus: 50,
    moveBonus: 1,
    costGold: 78,
    stars: 4,
    accentHex: '#f97316',
    bio: 'Guerra de maniobra incansable: +27% ATQ en infantería, +1 MOV y +50 HP.',
    passiveName: 'Cien Regimientos',
    passiveSummary: '100% ATQ aun herido, regenera +16 HP/turno y +18% daño a ciudades.',
    passiveTag: '🔥 100% ATQ +16 HP/t',
    activeName: 'Cerco Nocturno',
    activeSummary: 'Cura a su regimiento e impulsa el asalto de infantería.',
    activeCooldown: 3,
    ignoreWoundedPenalty: true,
    selfRegenPerTurn: 16,
    cityBombardBonus: 1.18,
  },

  // ===== NUEVOS 3★ (16) =====
  leclerc: {
    id: 'leclerc',
    name: 'Gral. Leclerc',
    rank: 'Liberador de París',
    nation: 'Francia',
    specialty: 'armor',
    atkBonus: 0.24,
    hpBonus: 44,
    moveBonus: 2,
    costGold: 68,
    stars: 3,
    accentHex: '#2563eb',
    bio: '2ª División Blindada: +24% ATQ en tanques, +2 MOV y +44 HP.',
    passiveName: 'Carrera hacia París',
    passiveSummary: 'Otorga Blitzkrieg y recupera +12 HP al destruir enemigos.',
    passiveTag: '⚡ Blitz +12 HP/baja',
    activeName: 'Liberación Relámpago',
    activeSummary: 'Recarga el ataque blindado con golpe de flanqueo.',
    activeCooldown: 3,
    grantsBlitzkrieg: true,
    healOnKill: 12,
  },
  mannerheim: {
    id: 'mannerheim',
    name: 'Mcal. Mannerheim',
    rank: 'Mariscal de Finlandia',
    nation: 'Finlandia',
    specialty: 'infantry',
    atkBonus: 0.23,
    hpBonus: 46,
    moveBonus: 1,
    costGold: 66,
    stars: 3,
    accentHex: '#60a5fa',
    bio: 'Defensa invernal legendaria: +23% ATQ en infantería, +1 MOV y +46 HP.',
    passiveName: 'Línea Mannerheim',
    passiveSummary: 'Reduce -22% daño recibido y regenera +16 HP/turno.',
    passiveTag: '❄ -22% Daño +16 HP/t',
    activeName: 'Emboscada Ártica',
    activeSummary: 'Cura la unidad, refuerza la defensa y aumenta la letalidad.',
    activeCooldown: 3,
    dmgTakenMult: 0.78,
    selfRegenPerTurn: 16,
    ignoreWoundedPenalty: true,
  },
  govorov: {
    id: 'govorov',
    name: 'Mcal. Govorov',
    rank: 'Defensor de Leningrado',
    nation: 'URSS',
    specialty: 'artillery',
    atkBonus: 0.24,
    hpBonus: 40,
    moveBonus: 0,
    rangeBonus: 1,
    costGold: 68,
    stars: 3,
    accentHex: '#f87171',
    bio: 'Rompedor del sitio de Leningrado: +24% ATQ, +1 Alcance en artillería y +40 HP.',
    passiveName: 'Fuego de Contrabatería',
    passiveSummary: '+1 Alcance en artillería, anula contraataques y +20% a ciudades.',
    passiveTag: '🎯 +1 Alcance +20% Ciudad',
    activeName: 'Tormenta de Leningrado',
    activeSummary: 'Bombardea todas las baterías enemigas al alcance.',
    activeCooldown: 3,
    suppressesCounterattack: true,
    cityBombardBonus: 1.2,
  },
  kesselring: {
    id: 'kesselring',
    name: 'Mcal. Kesselring',
    rank: 'Comandante del Sur',
    nation: 'Alemania',
    specialty: 'all',
    atkBonus: 0.22,
    hpBonus: 46,
    moveBonus: 1,
    costGold: 68,
    stars: 3,
    accentHex: '#94a3b8',
    bio: 'Defensa maestra en Italia: +22% ATQ universal, +1 MOV y +46 HP.',
    passiveName: 'Línea Gótica',
    passiveSummary: 'Reduce -20% el daño recibido y protege aliados vecinos (-12%).',
    passiveTag: '🏰 -20% Daño / Aura',
    activeName: 'Apoyo Táctico Sur',
    activeSummary: 'Repara la división y refuerza el frente adyacente.',
    activeCooldown: 3,
    dmgTakenMult: 0.8,
    allyAuraDmgTakenMult: 0.88,
  },
  voronov: {
    id: 'voronov',
    name: 'Mcal. Voronov',
    rank: 'Mariscal Jefe de Artillería',
    nation: 'URSS',
    specialty: 'artillery',
    atkBonus: 0.24,
    hpBonus: 42,
    moveBonus: 0,
    rangeBonus: 1,
    costGold: 66,
    stars: 3,
    accentHex: '#fb923c',
    bio: 'Concentración masiva de obuses: +24% ATQ, +1 Alcance artillero y +42 HP.',
    passiveName: 'Anillo de Fuego',
    passiveSummary: '+1 Alcance en artillería y +20% daño de área (splash).',
    passiveTag: '💥 +1 Alcance +20% Área',
    activeName: 'Fuego Concentrado',
    activeSummary: 'Dispara una salva de artillería y recarga la batería.',
    activeCooldown: 3,
    extraSplashRatio: 0.2,
    suppressesCounterattack: true,
  },
  kuznetsov: {
    id: 'kuznetsov',
    name: 'Alm. Kuznetsov',
    rank: 'Almirante de la Flota Soviética',
    nation: 'URSS',
    specialty: 'naval',
    atkBonus: 0.23,
    hpBonus: 44,
    moveBonus: 1,
    rangeBonus: 1,
    costGold: 64,
    stars: 3,
    accentHex: '#ef4444',
    bio: 'Defensa del Báltico y Mar Negro: +23% ATQ, +1 Alcance naval y +44 HP.',
    passiveName: 'Escolta del Ártico',
    passiveSummary: '+1 Alcance naval, -16% daño recibido y +14 HP/turno.',
    passiveTag: '⚓ +1 Alcance +14 HP/t',
    activeName: 'Fuego del Mar Negro',
    activeSummary: 'Repara el buque y bombardea objetivos hostiles cercanos.',
    activeCooldown: 3,
    dmgTakenMult: 0.84,
    selfRegenPerTurn: 14,
  },
  clark: {
    id: 'clark',
    name: 'Gral. Mark Clark',
    rank: 'Comandante del 5º Ejército',
    nation: 'EE. UU.',
    specialty: 'artillery',
    atkBonus: 0.22,
    hpBonus: 42,
    moveBonus: 1,
    rangeBonus: 1,
    costGold: 64,
    stars: 3,
    accentHex: '#38bdf8',
    bio: 'Campaña de Anzio a Roma: +22% ATQ, +1 Alcance, +1 MOV en artillería y +42 HP.',
    passiveName: 'Bombardeo de Anzio',
    passiveSummary: '+1 Alcance en artillería y +20% daño a fortificaciones y ciudades.',
    passiveTag: '🎯 +1 Alcance +20% Asedio',
    activeName: 'Fuego sobre Roma',
    activeSummary: 'Recarga el fuego artillero y castiga defensas al alcance.',
    activeCooldown: 3,
    cityBombardBonus: 1.2,
    suppressesCounterattack: true,
  },
  ridgway: {
    id: 'ridgway',
    name: 'Gral. Ridgway',
    rank: 'Líder Aerotransportado',
    nation: 'EE. UU.',
    specialty: 'infantry',
    atkBonus: 0.24,
    hpBonus: 44,
    moveBonus: 2,
    costGold: 66,
    stars: 3,
    accentHex: '#10b981',
    bio: '82ª Aerotransportada y Corea: +24% ATQ en infantería, +2 MOV y +44 HP.',
    passiveName: 'Asalto Aerotransportado',
    passiveSummary: '100% ATQ aun herido y regenera +15 HP/turno en campaña.',
    passiveTag: '🪂 +2 MOV +15 HP/t',
    activeName: 'Contraofensiva de Invierno',
    activeSummary: 'Cura la división y fortalece la ofensiva de infantería.',
    activeCooldown: 3,
    ignoreWoundedPenalty: true,
    selfRegenPerTurn: 15,
  },
  king: {
    id: 'king',
    name: 'Alm. Ernest King',
    rank: 'Jefe de Operaciones Navales',
    nation: 'EE. UU.',
    specialty: 'naval',
    atkBonus: 0.24,
    hpBonus: 46,
    moveBonus: 1,
    rangeBonus: 1,
    costGold: 66,
    stars: 3,
    accentHex: '#0284c7',
    bio: 'Estrategia naval en dos océanos: +24% ATQ, +1 Alcance naval y +46 HP.',
    passiveName: 'Doble Océano',
    passiveSummary: '+1 Alcance naval y -18% de daño recibido en alta mar.',
    passiveTag: '⚓ +1 Alcance -18% Daño',
    activeName: 'Bloqueo Naval Total',
    activeSummary: 'Repara el navío y ejecuta un cañoneo de área naval.',
    activeCooldown: 3,
    dmgTakenMult: 0.82,
    suppressesCounterattack: true,
  },
  auckinleck: {
    id: 'auckinleck',
    name: 'Mcal. Auchinleck',
    rank: 'Comandante del Desierto',
    nation: 'Reino Unido',
    specialty: 'armor',
    atkBonus: 0.22,
    hpBonus: 42,
    moveBonus: 1,
    costGold: 64,
    stars: 3,
    accentHex: '#eab308',
    bio: 'Primera defensa de El Alamein: +22% ATQ en tanques, +1 MOV y +42 HP.',
    passiveName: 'Muro de El Alamein',
    passiveSummary: '+20% antiblindaje y -16% daño sufrido en combate directo.',
    passiveTag: '🛡 +20% Antitanque',
    activeName: 'Ruptura de Tobruk',
    activeSummary: 'Reactiva los blindados y golpea carros enemigos adyacentes.',
    activeCooldown: 3,
    antiArmorBonus: 1.2,
    dmgTakenMult: 0.84,
  },
  mountbatten: {
    id: 'mountbatten',
    name: 'Alm. Mountbatten',
    rank: 'Comandante del Sudeste Asiático',
    nation: 'Reino Unido',
    specialty: 'naval',
    atkBonus: 0.22,
    hpBonus: 44,
    moveBonus: 1,
    rangeBonus: 1,
    costGold: 64,
    stars: 3,
    accentHex: '#22d3ee',
    bio: 'Operaciones combinadas y anfibias: +22% ATQ, +1 Alcance naval y +44 HP.',
    passiveName: 'Flota de Asalto',
    passiveSummary: '+1 Alcance naval y regenera +16 HP/turno.',
    passiveTag: '⚓ +1 Alcance +16 HP/t',
    activeName: 'Desembarco Combinado',
    activeSummary: 'Repara la flota y bombardea guarniciones costeras.',
    activeCooldown: 3,
    selfRegenPerTurn: 16,
  },
  juin: {
    id: 'juin',
    name: 'Mcal. Alphonse Juin',
    rank: 'Maestro de Monte Cassino',
    nation: 'Francia',
    specialty: 'artillery',
    atkBonus: 0.23,
    hpBonus: 40,
    moveBonus: 1,
    rangeBonus: 1,
    costGold: 64,
    stars: 3,
    accentHex: '#6366f1',
    bio: 'Ruptura de la Línea Gustav: +23% ATQ, +1 Alcance en artillería y +40 HP.',
    passiveName: 'Ruptura del Garigliano',
    passiveSummary: '+1 Alcance artillero y anula contraataques enemigos.',
    passiveTag: '🎯 +1 Alcance sin réplica',
    activeName: 'Salva de Cassino',
    activeSummary: 'Impacta con fuego de artillería a todas las tropas al alcance.',
    activeCooldown: 3,
    suppressesCounterattack: true,
  },
  de_lattre: {
    id: 'de_lattre',
    name: 'Mcal. de Lattre',
    rank: 'Comandante del 1er Ejército',
    nation: 'Francia',
    specialty: 'infantry',
    atkBonus: 0.22,
    hpBonus: 44,
    moveBonus: 1,
    costGold: 64,
    stars: 3,
    accentHex: '#3b82f6',
    bio: 'Desembarco de Provenza hasta el Rin: +22% ATQ en infantería, +1 MOV y +44 HP.',
    passiveName: 'Paso del Rin',
    passiveSummary: 'Regenera +14 HP/turno y +12 HP a la infantería vecina.',
    passiveTag: '💚 +14/+12 HP Inf.',
    activeName: 'Marcha sobre Alsacia',
    activeSummary: 'Cura la división e impulsa las unidades cercanas.',
    activeCooldown: 3,
    selfRegenPerTurn: 14,
    infantryAuraRegen: 12,
  },
  kuribayashi: {
    id: 'kuribayashi',
    name: 'Gral. Kuribayashi',
    rank: 'Defensor de Iwo Jima',
    nation: 'Japón',
    specialty: 'infantry',
    atkBonus: 0.23,
    hpBonus: 50,
    moveBonus: 0,
    costGold: 66,
    stars: 3,
    accentHex: '#fb7185',
    bio: 'Fortificación subterránea impenetrable: +23% ATQ en infantería y +50 HP.',
    passiveName: 'Bastión del Suribachi',
    passiveSummary: 'Reduce -25% el daño recibido y combate al 100% aun herido.',
    passiveTag: '🏰 -25% Daño + 100% ATQ',
    activeName: 'Defensa Hasta el Final',
    activeSummary: 'Fortifica y cura la guarnición para resistir el asalto.',
    activeCooldown: 3,
    dmgTakenMult: 0.75,
    ignoreWoundedPenalty: true,
  },
  nagumo: {
    id: 'nagumo',
    name: 'Alm. Nagumo',
    rank: 'Comandante de Portaaviones',
    nation: 'Japón',
    specialty: 'naval',
    atkBonus: 0.24,
    hpBonus: 42,
    moveBonus: 2,
    rangeBonus: 1,
    costGold: 66,
    stars: 3,
    accentHex: '#f43f5e',
    bio: 'Primera Flota Aérea Kido Butai: +24% ATQ, +1 Alcance, +2 MOV naval y +42 HP.',
    passiveName: 'Kido Butai',
    passiveSummary: '+1 Alcance naval y +14 HP recuperados por cada hundimiento.',
    passiveTag: '⚓ +1 Alcance +14 HP/baja',
    activeName: 'Ataque Sorpresa',
    activeSummary: 'Repara el buque y lanza una andanada naval rápida.',
    activeCooldown: 3,
    healOnKill: 14,
  },
  lin_biao: {
    id: 'lin_biao',
    name: 'Mcal. Lin Biao',
    rank: 'Estratega de Asalto',
    nation: 'China',
    specialty: 'armor',
    atkBonus: 0.23,
    hpBonus: 42,
    moveBonus: 2,
    costGold: 65,
    stars: 3,
    accentHex: '#ef4444',
    bio: 'Maniobra rápida de cerco: +23% ATQ en tanques, +2 MOV y +42 HP.',
    passiveName: 'Pinza de Flanqueo',
    passiveSummary: 'Otorga Blitzkrieg y reduce -25% el contraataque enemigo.',
    passiveTag: '⚡ Blitz -25% Contraataque',
    activeName: 'Envolvimiento Rápido',
    activeSummary: 'Reactiva el empuje blindado con golpe de flanqueo.',
    activeCooldown: 3,
    grantsBlitzkrieg: true,
    counterDmgMult: 0.75,
  },

  // ===== NUEVOS 2★ (15) =====
  badoglio: {
    id: 'badoglio',
    name: 'Mcal. Badoglio',
    rank: 'Jefe de Artillería Italiana',
    nation: 'Italia',
    specialty: 'artillery',
    atkBonus: 0.19,
    hpBonus: 36,
    moveBonus: 0,
    rangeBonus: 1,
    costGold: 52,
    stars: 2,
    accentHex: '#22c55e',
    bio: 'Veterano artillero de montaña: +19% ATQ, +1 Alcance en artillería y +36 HP.',
    passiveName: 'Barrera Alpina',
    passiveSummary: '+1 Alcance en artillería y suprime el contraataque enemigo.',
    passiveTag: '🎯 +1 Alcance sin réplica',
    activeName: 'Fuego Alpino',
    activeSummary: 'Descarga fuego de artillería sobre posiciones enemigas.',
    activeCooldown: 3,
    suppressesCounterattack: true,
  },
  messe: {
    id: 'messe',
    name: 'Mcal. Giovanni Messe',
    rank: 'Comandante Blindado Italiano',
    nation: 'Italia',
    specialty: 'armor',
    atkBonus: 0.2,
    hpBonus: 38,
    moveBonus: 1,
    costGold: 54,
    stars: 2,
    accentHex: '#10b981',
    bio: 'El mejor general acorazado italiano en Túnez: +20% ATQ, +1 MOV y +38 HP.',
    passiveName: 'Centauro Blindado',
    passiveSummary: '+18% daño antitanque y -14% daño recibido en combate.',
    passiveTag: '🛡 +18% Antitanque',
    activeName: 'Contraataque de Mareth',
    activeSummary: 'Reactiva el disparo blindado con golpe a adyacentes.',
    activeCooldown: 3,
    antiArmorBonus: 1.18,
    dmgTakenMult: 0.86,
  },
  raeder: {
    id: 'raeder',
    name: 'Gran Alm. Raeder',
    rank: 'Comandante de Flota de Superficie',
    nation: 'Alemania',
    specialty: 'naval',
    atkBonus: 0.2,
    hpBonus: 40,
    moveBonus: 1,
    rangeBonus: 1,
    costGold: 54,
    stars: 2,
    accentHex: '#38bdf8',
    bio: 'Incursiones atlánticas con acorazados de bolsillo: +20% ATQ, +1 Alcance y +40 HP.',
    passiveName: 'Corsario del Atlántico',
    passiveSummary: '+1 Alcance naval y regenera +14 HP/turno en alta mar.',
    passiveTag: '⚓ +1 Alcance +14 HP/t',
    activeName: 'Salida del Bismarck',
    activeSummary: 'Repara el buque y bombardea objetivos navales cercanos.',
    activeCooldown: 3,
    selfRegenPerTurn: 14,
  },
  paulus: {
    id: 'paulus',
    name: 'Mcal. Paulus',
    rank: 'Estratega de Asedio',
    nation: 'Alemania',
    specialty: 'artillery',
    atkBonus: 0.19,
    hpBonus: 38,
    moveBonus: 0,
    rangeBonus: 1,
    costGold: 52,
    stars: 2,
    accentHex: '#94a3b8',
    bio: 'Planificador metódico de asedio: +19% ATQ, +1 Alcance en artillería y +38 HP.',
    passiveName: 'Batería de Asedio',
    passiveSummary: '+1 Alcance en artillería y +20% daño contra ciudades.',
    passiveTag: '🏰 +1 Alcance +20% Ciudad',
    activeName: 'Bombardeo Metódico',
    activeSummary: 'Lanza una salva de artillería y recarga el disparo.',
    activeCooldown: 3,
    cityBombardBonus: 1.2,
  },
  student: {
    id: 'student',
    name: 'Gral. Kurt Student',
    rank: 'Pionero Fallschirmjäger',
    nation: 'Alemania',
    specialty: 'infantry',
    atkBonus: 0.2,
    hpBonus: 36,
    moveBonus: 2,
    costGold: 52,
    stars: 2,
    accentHex: '#60a5fa',
    bio: 'Asaltos paracaidistas de Ében-Émael a Creta: +20% ATQ, +2 MOV y +36 HP.',
    passiveName: 'Salto sobre Creta',
    passiveSummary: '+18% daño antipersonal y +10 HP tras cada baja enemiga.',
    passiveTag: '🪂 +2 MOV +10 HP/baja',
    activeName: 'Despliegue Fallschirmjäger',
    activeSummary: 'Cura la división y recupera el ímpetu de marcha.',
    activeCooldown: 3,
    antiInfantryBonus: 1.18,
    healOnKill: 10,
  },
  timoshenko: {
    id: 'timoshenko',
    name: 'Mcal. Timoshenko',
    rank: 'Comandante de Infantería Roja',
    nation: 'URSS',
    specialty: 'infantry',
    atkBonus: 0.19,
    hpBonus: 42,
    moveBonus: 1,
    costGold: 52,
    stars: 2,
    accentHex: '#ef4444',
    bio: 'Defensa tenaz de Moscú y Smolensk: +19% ATQ en infantería, +1 MOV y +42 HP.',
    passiveName: 'Batallón de Choque',
    passiveSummary: 'Mantiene 100% ATQ al estar herido y regenera +14 HP/turno.',
    passiveTag: '🔥 100% ATQ +14 HP/t',
    activeName: 'Firmeza del Frente',
    activeSummary: 'Refuerza la moral de infantería y cura heridas en campaña.',
    activeCooldown: 3,
    ignoreWoundedPenalty: true,
    selfRegenPerTurn: 14,
  },
  chernyakhovsky: {
    id: 'chernyakhovsky',
    name: 'Gral. Chernyakhovsky',
    rank: 'General Blindado Joven',
    nation: 'URSS',
    specialty: 'armor',
    atkBonus: 0.21,
    hpBonus: 38,
    moveBonus: 2,
    costGold: 56,
    stars: 2,
    accentHex: '#dc2626',
    bio: 'Ruptura acorazada de Bielorrusia: +21% ATQ en tanques, +2 MOV y +38 HP.',
    passiveName: 'Punta de Acero',
    passiveSummary: 'Otorga Blitzkrieg y +10 HP por enemigo abatido.',
    passiveTag: '⚡ Blitz +10 HP/baja',
    activeName: 'Asalto hacia Vilna',
    activeSummary: 'Recarga el ataque blindado e impacta en corto alcance.',
    activeCooldown: 3,
    grantsBlitzkrieg: true,
    healOnKill: 10,
  },
  stilwell: {
    id: 'stilwell',
    name: 'Gral. Stilwell',
    rank: 'Comandante de Birmania',
    nation: 'EE. UU.',
    specialty: 'infantry',
    atkBonus: 0.19,
    hpBonus: 38,
    moveBonus: 1,
    costGold: 50,
    stars: 2,
    accentHex: '#22c55e',
    bio: 'Combate tenaz en el Teatro China-Birmania: +19% ATQ en infantería y +38 HP.',
    passiveName: 'Marcha de la Jungla',
    passiveSummary: 'Regenera +14 HP/turno y apoya a la infantería aliada (+10 HP).',
    passiveTag: '💚 +14/+10 HP Inf.',
    activeName: 'Carretera de Ledo',
    activeSummary: 'Suministra refuerzos médicos al frente de infantería.',
    activeCooldown: 3,
    selfRegenPerTurn: 14,
    infantryAuraRegen: 10,
  },
  wainwright: {
    id: 'wainwright',
    name: 'Gral. Wainwright',
    rank: 'Defensor de Corregidor',
    nation: 'EE. UU.',
    specialty: 'infantry',
    atkBonus: 0.18,
    hpBonus: 44,
    moveBonus: 0,
    costGold: 50,
    stars: 2,
    accentHex: '#38bdf8',
    bio: 'Resistencia heroica en Bataán y Corregidor: +18% ATQ en infantería y +44 HP.',
    passiveName: 'Bastión de Bataán',
    passiveSummary: 'Reduce -20% daño recibido y protege aliados vecinos (-10%).',
    passiveTag: '🏰 -20% Daño / Aura',
    activeName: 'Resistencia de Corregidor',
    activeSummary: 'Cura la posición y refuerza las líneas defensivas.',
    activeCooldown: 3,
    dmgTakenMult: 0.8,
    allyAuraDmgTakenMult: 0.9,
  },
  wavell: {
    id: 'wavell',
    name: 'Mcal. Wavell',
    rank: 'Comandante de Oriente Medio',
    nation: 'Reino Unido',
    specialty: 'all',
    atkBonus: 0.18,
    hpBonus: 42,
    moveBonus: 1,
    costGold: 54,
    stars: 2,
    accentHex: '#0ea5e9',
    bio: 'Operación Compass en el desierto: +18% ATQ universal, +1 MOV y +42 HP.',
    passiveName: 'Operación Compass',
    passiveSummary: 'Protege a aliados cercanos (-12% daño) y reduce -14% daño propio.',
    passiveTag: '🛡 Aura -12% Daño',
    activeName: 'Maniobra del Nilo',
    activeSummary: 'Inspira al frente aliado y recupera fuerzas.',
    activeCooldown: 3,
    dmgTakenMult: 0.86,
    allyAuraDmgTakenMult: 0.88,
  },
  koenig: {
    id: 'koenig',
    name: 'Gral. Koenig',
    rank: 'Héroe de Bir Hakeim',
    nation: 'Francia',
    specialty: 'infantry',
    atkBonus: 0.19,
    hpBonus: 42,
    moveBonus: 1,
    costGold: 52,
    stars: 2,
    accentHex: '#3b82f6',
    bio: 'Defensa legendaria contra Rommel en Bir Hakeim: +19% ATQ y +42 HP.',
    passiveName: 'Reducto de Bir Hakeim',
    passiveSummary: 'Reduce -20% el daño recibido y nunca pierde ATQ herido.',
    passiveTag: '🏰 -20% Daño + 100% ATQ',
    activeName: 'Salida de Bir Hakeim',
    activeSummary: 'Cura la división e impulsa el contraataque.',
    activeCooldown: 3,
    dmgTakenMult: 0.8,
    ignoreWoundedPenalty: true,
  },
  tito: {
    id: 'tito',
    name: 'Mcal. Tito',
    rank: 'Comandante Partisano',
    nation: 'Yugoslavia',
    specialty: 'infantry',
    atkBonus: 0.2,
    hpBonus: 40,
    moveBonus: 2,
    costGold: 52,
    stars: 2,
    accentHex: '#ef4444',
    bio: 'Guerra de guerrillas en los Balcanes: +20% ATQ en infantería, +2 MOV y +40 HP.',
    passiveName: 'Brigada Partisana',
    passiveSummary: 'Regenera +15 HP/turno y +18% daño contra infantería rival.',
    passiveTag: '💚 +15 HP/t +18% Anti-Inf',
    activeName: 'Emboscada en los Balcanes',
    activeSummary: 'Cura la unidad y recupera la iniciativa táctica.',
    activeCooldown: 3,
    selfRegenPerTurn: 15,
    antiInfantryBonus: 1.18,
  },
  anders: {
    id: 'anders',
    name: 'Gral. Anders',
    rank: 'Comandante del 2º Cuerpo Polaco',
    nation: 'Polonia',
    specialty: 'armor',
    atkBonus: 0.2,
    hpBonus: 38,
    moveBonus: 1,
    costGold: 52,
    stars: 2,
    accentHex: '#f43f5e',
    bio: 'Conquistador de Monte Cassino: +20% ATQ en tanques, +1 MOV y +38 HP.',
    passiveName: 'Águila Blanca',
    passiveSummary: '+20% daño a ciudades y mantiene 100% ATQ al estar herido.',
    passiveTag: '🔥 +20% Ciudad + 100% ATQ',
    activeName: 'Asalto a la Abadía',
    activeSummary: 'Reactiva el disparo acorazado y presiona el sector.',
    activeCooldown: 3,
    cityBombardBonus: 1.2,
    ignoreWoundedPenalty: true,
  },
  giap: {
    id: 'giap',
    name: 'Gral. Võ Nguyên Giáp',
    rank: 'Estratega de Asedio de Selva',
    nation: 'Vietnam',
    specialty: 'artillery',
    atkBonus: 0.2,
    hpBonus: 38,
    moveBonus: 1,
    rangeBonus: 1,
    costGold: 54,
    stars: 2,
    accentHex: '#eab308',
    bio: 'Artillería oculta en colinas: +20% ATQ, +1 Alcance, +1 MOV artillero y +38 HP.',
    passiveName: 'Baterías de Montaña',
    passiveSummary: '+1 Alcance en artillería y +15% daño de área explosivo.',
    passiveTag: '💥 +1 Alcance +15% Área',
    activeName: 'Cerco de Artillería',
    activeSummary: 'Bombardea objetivos en rango y recarga el disparo.',
    activeCooldown: 3,
    extraSplashRatio: 0.15,
    suppressesCounterattack: true,
  },
  sun_liren: {
    id: 'sun_liren',
    name: 'Gral. Sun Li-jen',
    rank: 'Rommel de Oriente',
    nation: 'China',
    specialty: 'armor',
    atkBonus: 0.2,
    hpBonus: 38,
    moveBonus: 1,
    costGold: 54,
    stars: 2,
    accentHex: '#38bdf8',
    bio: 'Victorias acorazadas en Birmania: +20% ATQ en tanques, +1 MOV y +38 HP.',
    passiveName: '1ª Nueva División',
    passiveSummary: '+18% daño antiblindaje y -20% daño de contraataque.',
    passiveTag: '🛡 +18% Antitanque',
    activeName: 'Fuga de Yenangyaung',
    activeSummary: 'Reactiva la unidad blindada con bonificación ofensiva.',
    activeCooldown: 3,
    antiArmorBonus: 1.18,
    counterDmgMult: 0.8,
  },

  // ===== NUEVOS 1★ (10) =====
  graziani: {
    id: 'graziani',
    name: 'Mcal. Graziani',
    rank: 'Oficial Colonial Italiano',
    nation: 'Italia',
    specialty: 'infantry',
    atkBonus: 0.15,
    hpBonus: 30,
    moveBonus: 1,
    costGold: 36,
    stars: 1,
    accentHex: '#f59e0b',
    bio: 'Despliegue colonial en el Norte de África: +15% ATQ en infantería y +30 HP.',
    passiveName: 'Columna del Desierto',
    passiveSummary: 'Regenera +12 HP/turno y +12% daño contra infantería.',
    passiveTag: '💚 +12 HP/t',
    activeName: 'Avance de Sidi Barrani',
    activeSummary: 'Cura la columna e impulsa la marcha.',
    activeCooldown: 3,
    selfRegenPerTurn: 12,
    antiInfantryBonus: 1.12,
  },
  imamura: {
    id: 'imamura',
    name: 'Gral. Imamura',
    rank: 'Comandante Anfibio',
    nation: 'Japón',
    specialty: 'infantry',
    atkBonus: 0.15,
    hpBonus: 32,
    moveBonus: 1,
    costGold: 38,
    stars: 1,
    accentHex: '#fb7185',
    bio: 'Desembarcos disciplinados en el Pacífico Sur: +15% ATQ en infantería y +32 HP.',
    passiveName: 'Desembarco Rápido',
    passiveSummary: 'Mantiene 100% ATQ herido y +10 HP tras cada baja.',
    passiveTag: '🔥 100% ATQ +10 HP/baja',
    activeName: 'Asalto Anfibio',
    activeSummary: 'Cura el destacamento y recarga su avance.',
    activeCooldown: 3,
    ignoreWoundedPenalty: true,
    healOnKill: 10,
  },
  koga: {
    id: 'koga',
    name: 'Alm. Koga',
    rank: 'Oficial de Flota',
    nation: 'Japón',
    specialty: 'naval',
    atkBonus: 0.15,
    hpBonus: 32,
    moveBonus: 1,
    rangeBonus: 1,
    costGold: 38,
    stars: 1,
    accentHex: '#06b6d4',
    bio: 'Escolta naval de larga distancia: +15% ATQ, +1 Alcance naval y +32 HP.',
    passiveName: 'Patrulla del Pacífico',
    passiveSummary: '+1 Alcance naval y regenera +12 HP/turno.',
    passiveTag: '⚓ +1 Alcance +12 HP/t',
    activeName: 'Fuego de Escolta',
    activeSummary: 'Repara el buque y bombardea objetivos hostiles.',
    activeCooldown: 3,
    selfRegenPerTurn: 12,
  },
  xue_yue: {
    id: 'xue_yue',
    name: 'Gral. Xue Yue',
    rank: 'Tigre de Changsha',
    nation: 'China',
    specialty: 'infantry',
    atkBonus: 0.16,
    hpBonus: 32,
    moveBonus: 1,
    costGold: 38,
    stars: 1,
    accentHex: '#10b981',
    bio: 'Tres veces defensor victorioso de Changsha: +16% ATQ en infantería y +32 HP.',
    passiveName: 'Defensa de Changsha',
    passiveSummary: 'Reduce -16% daño recibido y regenera +12 HP/turno.',
    passiveTag: '🏰 -16% Daño +12 HP/t',
    activeName: 'Trampa de Changsha',
    activeSummary: 'Fortifica y cura la unidad en primera línea.',
    activeCooldown: 3,
    dmgTakenMult: 0.84,
    selfRegenPerTurn: 12,
  },
  crerar: {
    id: 'crerar',
    name: 'Gral. Crerar',
    rank: 'Comandante del 1er Ejército Canadiense',
    nation: 'Canadá',
    specialty: 'artillery',
    atkBonus: 0.16,
    hpBonus: 30,
    moveBonus: 0,
    rangeBonus: 1,
    costGold: 40,
    stars: 1,
    accentHex: '#f87171',
    bio: 'Artillería precisa de Juno al Escalda: +16% ATQ, +1 Alcance y +30 HP.',
    passiveName: 'Batería del Escalda',
    passiveSummary: '+1 Alcance en artillería y suprime contraataques.',
    passiveTag: '🎯 +1 Alcance sin réplica',
    activeName: 'Barrera de Juno',
    activeSummary: 'Dispara sobre blancos en rango y recarga el obús.',
    activeCooldown: 3,
    suppressesCounterattack: true,
  },
  blamey: {
    id: 'blamey',
    name: 'Mcal. Blamey',
    rank: 'Mariscal de Australia',
    nation: 'Australia',
    specialty: 'infantry',
    atkBonus: 0.15,
    hpBonus: 32,
    moveBonus: 1,
    costGold: 36,
    stars: 1,
    accentHex: '#14b8a6',
    bio: 'Campaña del sendero de Kokoda: +15% ATQ en infantería, +1 MOV y +32 HP.',
    passiveName: 'Sendero de Kokoda',
    passiveSummary: 'Regenera +14 HP/turno y +10 HP a la infantería vecina.',
    passiveTag: '💚 +14/+10 HP Inf.',
    activeName: 'Relevo ANZAC',
    activeSummary: 'Cura la unidad y recupera movilidad táctica.',
    activeCooldown: 3,
    selfRegenPerTurn: 14,
    infantryAuraRegen: 10,
  },
  mascarenhas: {
    id: 'mascarenhas',
    name: 'Mcal. Mascarenhas',
    rank: 'Comandante de la FEB',
    nation: 'Brasil',
    specialty: 'infantry',
    atkBonus: 0.15,
    hpBonus: 32,
    moveBonus: 1,
    costGold: 36,
    stars: 1,
    accentHex: '#22c55e',
    bio: 'Victoria en Monte Castello (Italia): +15% ATQ en infantería, +1 MOV y +32 HP.',
    passiveName: '¡La Cobra Fuma!',
    passiveSummary: '100% ATQ aun herido y +15% daño contra ciudades.',
    passiveTag: '🔥 100% ATQ +15% Ciudad',
    activeName: 'Asalto a Monte Castello',
    activeSummary: 'Cura al batallón y refuerza el empuje.',
    activeCooldown: 3,
    ignoreWoundedPenalty: true,
    cityBombardBonus: 1.15,
  },
  antonescu: {
    id: 'antonescu',
    name: 'Mcal. Antonescu',
    rank: 'Comandante del Frente Sur',
    nation: 'Rumanía',
    specialty: 'armor',
    atkBonus: 0.15,
    hpBonus: 30,
    moveBonus: 1,
    costGold: 38,
    stars: 1,
    accentHex: '#eab308',
    bio: 'Vanguardia acorazada en Besarabia: +15% ATQ en tanques, +1 MOV y +30 HP.',
    passiveName: 'Punta de Besarabia',
    passiveSummary: '+15% antiblindaje y -15% daño de contraataque.',
    passiveTag: '🛡 +15% Antitanque',
    activeName: 'Carga de Vanguardia',
    activeSummary: 'Reactiva el disparo del carro con ímpetu adicional.',
    activeCooldown: 3,
    antiArmorBonus: 1.15,
    counterDmgMult: 0.85,
  },
  cariappa: {
    id: 'cariappa',
    name: 'Mcal. Cariappa',
    rank: 'Oficial de Infantería India',
    nation: 'India',
    specialty: 'infantry',
    atkBonus: 0.15,
    hpBonus: 30,
    moveBonus: 1,
    costGold: 36,
    stars: 1,
    accentHex: '#f97316',
    bio: 'Tenacidad en las colinas de Birmania: +15% ATQ en infantería y +30 HP.',
    passiveName: 'Guardia del Decán',
    passiveSummary: 'Reduce -15% daño recibido y regenera +12 HP/turno.',
    passiveTag: '🛡 -15% Daño +12 HP/t',
    activeName: 'Firmeza de Imphal',
    activeSummary: 'Cura y fortifica el batallón.',
    activeCooldown: 3,
    dmgTakenMult: 0.85,
    selfRegenPerTurn: 12,
  },
  nasser: {
    id: 'nasser',
    name: 'Gral. Nasser',
    rank: 'Comandante de Suez',
    nation: 'Egipto',
    specialty: 'all',
    atkBonus: 0.15,
    hpBonus: 32,
    moveBonus: 1,
    costGold: 40,
    stars: 1,
    accentHex: '#38bdf8',
    bio: 'Mando táctico versátil en Oriente Próximo: +15% ATQ universal, +1 MOV y +32 HP.',
    passiveName: 'Control del Canal',
    passiveSummary: 'Protege aliados adyacentes (-10% daño) y regenera +12 HP/turno.',
    passiveTag: '✚ Aura -10% +12 HP/t',
    activeName: 'Ofensiva del Sinaí',
    activeSummary: 'Inspira al frente y recarga el movimiento.',
    activeCooldown: 3,
    allyAuraDmgTakenMult: 0.9,
    selfRegenPerTurn: 12,
  },
};

const LEGACY_WC_GENERAL_REMAP: Record<string, WcGeneralId> = {};

export function remapLegacyWcGeneralId(rawId?: string | null): WcGeneralId | undefined {
  if (!rawId) return undefined;
  if (rawId in WC_GENERALS) return rawId as WcGeneralId;
  return LEGACY_WC_GENERAL_REMAP[rawId];
}

export function doesGeneralMatchUnit(gen: WcGeneralDef, unitType: WcUnitType): boolean {
  if (gen.specialty === 'all') return true;
  if (gen.specialty === 'infantry') return isInfantryUnit(unitType);
  if (gen.specialty === 'armor') return isArmorUnit(unitType);
  if (gen.specialty === 'artillery') return isArtilleryUnit(unitType);
  if (gen.specialty === 'naval') return isNavalUnit(unitType);
  return false;
}

export function getUnitEffectiveRange(unit: WcUnit, fortifications?: WcFortification[]): number {
  const def = WC_UNITS[unit.type];
  let range = def.range;
  if (unit.generalId) {
    const gen = WC_GENERALS[unit.generalId];
    if (gen.rangeBonus && doesGeneralMatchUnit(gen, unit.type)) {
      range += gen.rangeBonus;
    }
  }
  if (fortifications && (isArtilleryUnit(unit.type) || def.domain === 'sea')) {
    const hasRadarBoost = fortifications.some(
      (f) =>
        f.hp > 0 &&
        f.type === 'radar_station' &&
        isFriendlyFaction(unit.owner, f.owner) &&
        hexDistance(unit.col, unit.row, f.col, f.row) <= 1
    );
    if (hasRadarBoost) {
      range += 1;
    }
  }
  return range;
}

export function getCommanderTurnRegen(unit: WcUnit, allUnits: WcUnit[]): number {
  if (unit.hp <= 0 || unit.hp >= unit.maxHp) return 0;
  let total = 0;

  // 1. Own commander self-regeneration
  if (unit.generalId) {
    const gen = WC_GENERALS[unit.generalId];
    if (gen.selfRegenPerTurn) {
      total += doesGeneralMatchUnit(gen, unit.type)
        ? gen.selfRegenPerTurn
        : Math.round(gen.selfRegenPerTurn * 0.5);
    }
  }

  // 2. Adjacent friendly commander infantry regeneration aura (e.g. MacArthur)
  if (isInfantryUnit(unit.type)) {
    let bestAura = 0;
    for (const ally of allUnits) {
      if (
        ally.hp <= 0 ||
        ally.id === unit.id ||
        !ally.generalId ||
        !isFriendlyFaction(unit.owner, ally.owner)
      ) {
        continue;
      }
      const allyGen = WC_GENERALS[ally.generalId];
      if (!allyGen.infantryAuraRegen) continue;
      if (hexDistance(unit.col, unit.row, ally.col, ally.row) <= 1) {
        bestAura = Math.max(bestAura, allyGen.infantryAuraRegen);
      }
    }
    total += bestAura;
  }

  return Math.min(total, unit.maxHp - unit.hp);
}

export const WC_CAMPAIGNS: WcCampaignDef[] = [
  {
    id: 'europe_1939',
    year: '1939',
    theaterRegion: 'Europa Occidental',
    title: 'Frente de Europa Occidental',
    subtitle: 'Defiende Francia y lanza la contraofensiva hasta Berlín',
    playerNation: 'Fuerzas Aliadas',
    enemyNation: 'Eje Central',
    playerFlagHex: '#3b82f6',
    enemyFlagHex: '#ef4444',
    maxTurns: 22,
    cols: 14,
    rows: 9,
    difficultyLabel: 'Clásico',
    initialWeather: 'clear',
    weatherSchedule: ['clear', 'clear', 'storm', 'clear', 'blizzard', 'clear'],
    tacticalChallenge: {
      title: 'Reto Táctico: Ruptura Antes de las Lluvias',
      description: 'Toma Bruselas antes del turno 6 cuando lleguen las primeras tormentas otoñales.',
      bonusLabel: 'Ofensiva Relámpago',
    },
    briefingDialog: [
      {
        speaker: 'Gral. Patton',
        role: 'Comandante Blindado Aliado',
        generalId: 'patton',
        text: 'El cielo está despejado sobre Francia y el Rin. Debemos lanzar nuestros tanques sobre Bruselas antes de que las tormentas conviertan los campos en barro.',
      },
      {
        speaker: 'Alte. Nimitz',
        role: 'Flota del Canal',
        generalId: 'nimitz',
        text: 'Nuestros acorazados cubrirán el flanco norte contra la flota enemiga y bombardearán los puertos del Mar del Norte.',
      },
    ],
    briefing:
      'Captura todas las ciudades clave marcadas con estrella dorada (Bruselas, Berlín y Múnich) o elimina las fuerzas enemigas antes del turno 22.',
    startPlayerRes: { gold: 240, industry: 95, oil: 70, tech: 30 },
    startEnemyRes: { gold: 210, industry: 85, oil: 65, tech: 25 },
    terrainRows: [
      '~~~~~~~..ff...',
      '~~C..~~..C.f..',
      '~~~~~~~.C..f.C',
      '~~~..C..f..^..',
      '~~..f..f..^..C',
      '~..C..f..^^...',
      '~....^..^^^.C.',
      '~~..^^^..~~~..',
      '~~~~~~~..~~~~.',
    ],
    cities: [
      {
        id: 'london',
        name: 'Londres',
        col: 2,
        row: 1,
        owner: 'player',
        level: 3,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 65,
        indPerTurn: 28,
        techPerTurn: 10,
      },
      {
        id: 'paris',
        name: 'París',
        col: 5,
        row: 3,
        owner: 'player',
        level: 3,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 60,
        indPerTurn: 25,
        techPerTurn: 8,
      },
      {
        id: 'lyon',
        name: 'Lyon',
        col: 3,
        row: 5,
        owner: 'player',
        level: 1,
        hasFactory: true,
        goldPerTurn: 35,
        indPerTurn: 16,
        techPerTurn: 4,
      },
      {
        id: 'amsterdam',
        name: 'Ámsterdam',
        col: 9,
        row: 1,
        owner: 'enemy',
        level: 2,
        goldPerTurn: 45,
        indPerTurn: 18,
        techPerTurn: 6,
      },
      {
        id: 'brussels',
        name: 'Bruselas',
        col: 8,
        row: 2,
        owner: 'enemy',
        level: 2,
        isObjective: true,
        hasFactory: true,
        goldPerTurn: 48,
        indPerTurn: 20,
        techPerTurn: 6,
      },
      {
        id: 'berlin',
        name: 'Berlín',
        col: 13,
        row: 2,
        owner: 'enemy',
        level: 3,
        isObjective: true,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 70,
        indPerTurn: 30,
        techPerTurn: 12,
      },
      {
        id: 'munich',
        name: 'Múnich',
        col: 13,
        row: 4,
        owner: 'enemy',
        level: 2,
        isObjective: true,
        hasFactory: true,
        goldPerTurn: 50,
        indPerTurn: 22,
        techPerTurn: 8,
      },
      {
        id: 'milan',
        name: 'Milán',
        col: 12,
        row: 6,
        owner: 'enemy',
        level: 2,
        goldPerTurn: 42,
        indPerTurn: 16,
        techPerTurn: 5,
      },
    ],
    oilBases: [
      { id: 'oil_uk', name: 'Refinería Mar del Norte', col: 3, row: 1, owner: 'player', level: 2, oilPerTurn: 22 },
      { id: 'oil_alsace', name: 'Campo de Alsacia', col: 7, row: 4, owner: 'neutral', level: 2, oilPerTurn: 22 },
      { id: 'oil_ruhr', name: 'Refinería del Ruhr', col: 10, row: 3, owner: 'enemy', level: 2, oilPerTurn: 22 },
      { id: 'oil_po', name: 'Pozo del Po', col: 11, row: 5, owner: 'enemy', level: 1, oilPerTurn: 14 },
    ],
    ports: [
      { id: 'port_dover', name: 'Puerto de Dover', col: 4, row: 2, owner: 'player', level: 2 },
      { id: 'port_brest', name: 'Puerto de Brest', col: 2, row: 3, owner: 'player', level: 1 },
      { id: 'port_rotterdam', name: 'Puerto de Róterdam', col: 6, row: 1, owner: 'enemy', level: 2 },
      { id: 'port_genoa', name: 'Puerto de Génova', col: 10, row: 7, owner: 'enemy', level: 1 },
    ],
    units: [
      // Player starting army
      { type: 'tank', owner: 'player', col: 6, row: 3, generalId: 'patton' },
      { type: 'artillery', owner: 'player', col: 5, row: 4 },
      { type: 'infantry', owner: 'player', col: 5, row: 3 },
      { type: 'infantry', owner: 'player', col: 4, row: 5 },
      { type: 'destroyer', owner: 'player', col: 5, row: 1 },
      { type: 'battleship', owner: 'player', col: 6, row: 2, generalId: 'nimitz' },
      // Enemy starting army
      { type: 'tank', owner: 'enemy', col: 9, row: 3 },
      { type: 'infantry', owner: 'enemy', col: 8, row: 2 },
      { type: 'artillery', owner: 'enemy', col: 10, row: 2 },
      { type: 'heavy_tank', owner: 'enemy', col: 12, row: 3 },
      { type: 'infantry', owner: 'enemy', col: 13, row: 2 },
      { type: 'tank', owner: 'enemy', col: 12, row: 5 },
      { type: 'destroyer', owner: 'enemy', col: 6, row: 0 },
    ],
  },
  {
    id: 'pacific_1942',
    year: '1942',
    theaterRegion: 'Pacífico y Asia',
    title: 'Guerra del Pacífico: Midway y Guadalcanal',
    subtitle: 'Combate aeronaval de flotas e invasión anfibia de islas',
    playerNation: 'Flota Aliada del Pacífico',
    enemyNation: 'Armada Imperial',
    playerFlagHex: '#2563eb',
    enemyFlagHex: '#dc2626',
    maxTurns: 22,
    cols: 14,
    rows: 9,
    difficultyLabel: 'Aeronaval',
    initialWeather: 'clear',
    weatherSchedule: ['clear', 'storm', 'storm', 'clear', 'drought', 'clear'],
    tacticalChallenge: {
      title: 'Reto Táctico: Tifón del Pacífico',
      description: 'Coordina desembarcos anfibios durante los frentes de tormenta que frenan las flotas.',
      bonusLabel: 'Dominio Insular',
    },
    briefingDialog: [
      {
        speaker: 'Alte. Nimitz',
        role: 'Flota del Pacífico',
        generalId: 'nimitz',
        text: 'Se acercan tifones sobre las Islas Salomón. Cuando estalle la tormenta, nuestros barcos perderán velocidad y precisión; usa a la infantería para asegurar las playas.',
      },
      {
        speaker: 'Gral. MacArthur',
        role: 'Fuerzas Anfibias',
        generalId: 'macarthur',
        text: 'Mis comandos están listos para tomar Guadalcanal y avanzar isla por isla hacia Rabaul.',
      },
    ],
    briefing:
      'Domina el océano con tus acorazados y cruceros, desembarca comandos en los archipiélagos y captura Guadalcanal, Truk y Rabaul.',
    startPlayerRes: { gold: 265, industry: 110, oil: 95, tech: 40 },
    startEnemyRes: { gold: 245, industry: 100, oil: 90, tech: 35 },
    terrainRows: [
      '~~~~~~~~~~~~~~',
      '~C.~~~~C~~~~.C',
      '~~f~~~~~~~~~f~',
      '~~~~~~.C~~~~~~',
      '~~C.~~~~~~~~~~',
      '~~~~~~~fC.~~~~',
      '~~~.C~~~^~~~~~',
      '~~~f~~~~~~~C.~',
      '~~~~~~~~~~~~~~',
    ],
    cities: [
      {
        id: 'pearl_harbor',
        name: 'Pearl Harbor',
        col: 12,
        row: 1,
        owner: 'player',
        level: 3,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 70,
        indPerTurn: 30,
        techPerTurn: 12,
      },
      {
        id: 'midway',
        name: 'Midway',
        col: 7,
        row: 1,
        owner: 'player',
        level: 2,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 50,
        indPerTurn: 22,
        techPerTurn: 8,
      },
      {
        id: 'port_moresby',
        name: 'Port Moresby',
        col: 11,
        row: 7,
        owner: 'player',
        level: 2,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 48,
        indPerTurn: 20,
        techPerTurn: 6,
      },
      {
        id: 'guadalcanal',
        name: 'Guadalcanal',
        col: 8,
        row: 5,
        owner: 'enemy',
        level: 2,
        isObjective: true,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 52,
        indPerTurn: 22,
        techPerTurn: 8,
      },
      {
        id: 'truk',
        name: 'Atolón de Truk',
        col: 7,
        row: 3,
        owner: 'enemy',
        level: 3,
        isObjective: true,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 64,
        indPerTurn: 28,
        techPerTurn: 10,
      },
      {
        id: 'rabaul',
        name: 'Rabaul',
        col: 4,
        row: 6,
        owner: 'enemy',
        level: 3,
        isObjective: true,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 62,
        indPerTurn: 26,
        techPerTurn: 10,
      },
      {
        id: 'manila',
        name: 'Manila',
        col: 2,
        row: 4,
        owner: 'enemy',
        level: 2,
        hasFactory: true,
        goldPerTurn: 46,
        indPerTurn: 20,
        techPerTurn: 6,
      },
      {
        id: 'iwo_jima',
        name: 'Iwo Jima',
        col: 1,
        row: 1,
        owner: 'enemy',
        level: 2,
        hasAirfield: true,
        goldPerTurn: 45,
        indPerTurn: 18,
        techPerTurn: 6,
      },
    ],
    oilBases: [
      { id: 'oil_oahu', name: 'Refinería de Oahu', col: 12, row: 2, owner: 'player', level: 2, oilPerTurn: 22 },
      { id: 'oil_coral', name: 'Depósito del Coral', col: 12, row: 7, owner: 'player', level: 2, oilPerTurn: 22 },
      { id: 'oil_solomon', name: 'Campo de Salomón', col: 9, row: 5, owner: 'enemy', level: 2, oilPerTurn: 22 },
      { id: 'oil_borneo', name: 'Refinería de Luzón', col: 3, row: 4, owner: 'enemy', level: 3, oilPerTurn: 32 },
    ],
    ports: [
      { id: 'port_pearl', name: 'Base Naval de Pearl Harbor', col: 11, row: 1, owner: 'player', level: 2 },
      { id: 'port_midway', name: 'Astillero de Midway', col: 8, row: 1, owner: 'player', level: 2 },
      { id: 'port_truk', name: 'Base Naval de Truk', col: 8, row: 3, owner: 'enemy', level: 2 },
      { id: 'port_rabaul', name: 'Puerto de Rabaul', col: 5, row: 6, owner: 'enemy', level: 2 },
    ],
    units: [
      { type: 'battleship', owner: 'player', col: 10, row: 2, generalId: 'nimitz' },
      { type: 'cruiser', owner: 'player', col: 9, row: 2 },
      { type: 'destroyer', owner: 'player', col: 8, row: 2 },
      { type: 'commando', owner: 'player', col: 7, row: 1, generalId: 'macarthur' },
      { type: 'mech_infantry', owner: 'player', col: 11, row: 7 },
      { type: 'cruiser', owner: 'player', col: 10, row: 6 },
      // Enemy Pacific Fleet
      { type: 'battleship', owner: 'enemy', col: 6, row: 3 },
      { type: 'cruiser', owner: 'enemy', col: 7, row: 4 },
      { type: 'destroyer', owner: 'enemy', col: 9, row: 4 },
      { type: 'commando', owner: 'enemy', col: 8, row: 5 },
      { type: 'artillery', owner: 'enemy', col: 7, row: 5 },
      { type: 'battleship', owner: 'enemy', col: 4, row: 5 },
      { type: 'infantry', owner: 'enemy', col: 4, row: 6 },
    ],
  },
  {
    id: 'africa_1942',
    year: '1942',
    theaterRegion: 'Mediterráneo y África',
    title: 'Batalla de El Alamein',
    subtitle: 'Guerra acorazada en el desierto y dominio del Mediterráneo',
    playerNation: '8º Ejército Aliado',
    enemyNation: 'Afrika Korps',
    playerFlagHex: '#10b981',
    enemyFlagHex: '#f97316',
    maxTurns: 20,
    cols: 14,
    rows: 9,
    difficultyLabel: 'Táctico',
    initialWeather: 'drought',
    weatherSchedule: ['drought', 'drought', 'clear', 'drought', 'drought', 'storm'],
    tacticalChallenge: {
      title: 'Reto Táctico: Guerra Bajo Sequía',
      description: 'El calor del Sahara castiga a la infantería (-1 MOV, -15% ATQ); lidera el avance con tanques pesados y artillería.',
      bonusLabel: 'Puño Blindado del Desierto',
    },
    briefingDialog: [
      {
        speaker: 'Mariscal Montgomery',
        role: '8º Ejército Aliado',
        generalId: 'montgomery',
        text: 'El sol del desierto agota rápidamente a nuestra infantería a pie, pero ofrece visibilidad perfecta para la artillería. Abre brecha con fuego pesado antes de avanzar.',
      },
      {
        speaker: 'Mariscal Rommel',
        role: 'Afrika Korps (Inteligencia)',
        generalId: 'rommel',
        text: 'Aviso de reconocimiento: campos de minas protegen Tobruk. Despeja los accesos costeros con apoyo naval.',
      },
    ],
    briefing:
      'Rompe el cerco blindado en El Alamein y conquista Tobruk, Bengasi y Trípoli con tus divisiones acorazadas y apoyo naval.',
    startPlayerRes: { gold: 250, industry: 105, oil: 75, tech: 35 },
    startEnemyRes: { gold: 225, industry: 95, oil: 70, tech: 30 },
    terrainRows: [
      '~~~~~~~..~~~~~',
      '~~~~~~~~~~~~~~',
      '~C~~~~~~~~~~~.',
      '~d.~~~~~~.~~..',
      'ddC..d~~.C.ddC',
      'dddd.dCdd.dddd',
      'ddd^^dddd^^ddd',
      'dddddddddd^ddd',
      'dd^^^ddddddddd',
    ],
    cities: [
      {
        id: 'alexandria',
        name: 'Alejandría',
        col: 13,
        row: 4,
        owner: 'player',
        level: 3,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 68,
        indPerTurn: 28,
        techPerTurn: 10,
      },
      {
        id: 'el_alamein',
        name: 'El Alamein',
        col: 9,
        row: 4,
        owner: 'player',
        level: 2,
        hasFactory: true,
        goldPerTurn: 46,
        indPerTurn: 20,
        techPerTurn: 6,
      },
      {
        id: 'tobruk',
        name: 'Tobruk',
        col: 6,
        row: 5,
        owner: 'enemy',
        level: 2,
        isObjective: true,
        hasFactory: true,
        goldPerTurn: 50,
        indPerTurn: 22,
        techPerTurn: 7,
      },
      {
        id: 'benghazi',
        name: 'Bengasi',
        col: 2,
        row: 4,
        owner: 'enemy',
        level: 2,
        isObjective: true,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 52,
        indPerTurn: 22,
        techPerTurn: 8,
      },
      {
        id: 'tripoli',
        name: 'Trípoli',
        col: 1,
        row: 2,
        owner: 'enemy',
        level: 3,
        isObjective: true,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 66,
        indPerTurn: 28,
        techPerTurn: 10,
      },
    ],
    oilBases: [
      { id: 'oil_sinai', name: 'Refinería de Suez', col: 11, row: 4, owner: 'player', level: 2, oilPerTurn: 22 },
      { id: 'oil_qattara', name: 'Pozo de Qattara', col: 8, row: 6, owner: 'neutral', level: 2, oilPerTurn: 22 },
      { id: 'oil_sirte', name: 'Campo de Sirte', col: 5, row: 7, owner: 'enemy', level: 2, oilPerTurn: 22 },
      { id: 'oil_tripoli', name: 'Pozo de Trípoli', col: 2, row: 7, owner: 'enemy', level: 2, oilPerTurn: 22 },
    ],
    ports: [
      { id: 'port_alexandria', name: 'Puerto de Alejandría', col: 11, row: 3, owner: 'player', level: 2 },
      { id: 'port_tobruk', name: 'Puerto de Tobruk', col: 6, row: 4, owner: 'enemy', level: 2 },
      { id: 'port_benghazi', name: 'Puerto de Bengasi', col: 3, row: 3, owner: 'enemy', level: 1 },
      { id: 'port_tripoli', name: 'Puerto de Trípoli', col: 2, row: 2, owner: 'enemy', level: 2 },
    ],
    units: [
      { type: 'heavy_tank', owner: 'player', col: 9, row: 5, generalId: 'montgomery' },
      { type: 'tank', owner: 'player', col: 10, row: 5 },
      { type: 'artillery', owner: 'player', col: 10, row: 4 },
      { type: 'infantry', owner: 'player', col: 12, row: 5 },
      { type: 'battleship', owner: 'player', col: 10, row: 2, generalId: 'nimitz' },
      { type: 'destroyer', owner: 'player', col: 8, row: 2 },
      // Enemy Afrika Korps
      { type: 'heavy_tank', owner: 'enemy', col: 6, row: 5 },
      { type: 'tank', owner: 'enemy', col: 7, row: 6 },
      { type: 'artillery', owner: 'enemy', col: 5, row: 6 },
      { type: 'tank', owner: 'enemy', col: 3, row: 5 },
      { type: 'infantry', owner: 'enemy', col: 2, row: 4 },
      { type: 'infantry', owner: 'enemy', col: 1, row: 2 },
      { type: 'destroyer', owner: 'enemy', col: 5, row: 1 },
    ],
  },
  {
    id: 'eastern_1943',
    year: '1943',
    theaterRegion: 'Frente Oriental',
    title: 'Operación Ciudadela: Kursk',
    subtitle: 'El mayor choque de tanques pesados y artillería del Frente Oriental',
    playerNation: 'Ejército Rojo',
    enemyNation: 'Grupo de Ejércitos',
    playerFlagHex: '#06b6d4',
    enemyFlagHex: '#e11d48',
    maxTurns: 24,
    cols: 14,
    rows: 9,
    difficultyLabel: 'Desafío',
    initialWeather: 'clear',
    weatherSchedule: ['clear', 'drought', 'clear', 'storm', 'blizzard', 'blizzard'],
    tacticalChallenge: {
      title: 'Reto Táctico: Choque en las Estepas',
      description: 'Resiste la punta acorazada en Kursk y prepara tus lanzacohetes antes de las ventiscas tempranas.',
      bonusLabel: 'Muralla de Hierro',
    },
    briefingDialog: [
      {
        speaker: 'Mariscal Zhukov',
        role: 'Alto Mando Soviético',
        generalId: 'zhukov',
        text: 'El enemigo concentra sus tanques pesados frente a Kursk. Aprovecha nuestros campos de minas y la artillería para frenar su ofensiva antes de contraatacar.',
      },
      {
        speaker: 'Mariscal Konev',
        role: 'Frente de Estepa',
        generalId: 'konev',
        text: 'Nuestras baterías esperan la señal. Si llega el invierno antes de tiempo, protege la movilidad de la infantería.',
      },
    ],
    briefing:
      'Resiste el empuje acorazado sobre Kursk y Moscú, y contraataca hasta liberar Kiev, Minsk y Varsovia.',
    startPlayerRes: { gold: 280, industry: 120, oil: 85, tech: 45 },
    startEnemyRes: { gold: 265, industry: 115, oil: 80, tech: 40 },
    terrainRows: [
      'ff..f....f..ff',
      '.C.ff..f...C..',
      '...f...f..f...',
      'C...f..C....f.',
      '....^....f..C.',
      '.f.C..^..f....',
      '..f...^^...C..',
      '....f..^......',
      '~~~~~....~~~~~',
    ],
    cities: [
      {
        id: 'moscow',
        name: 'Moscú',
        col: 11,
        row: 1,
        owner: 'player',
        level: 3,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 72,
        indPerTurn: 32,
        techPerTurn: 12,
      },
      {
        id: 'kursk',
        name: 'Kursk',
        col: 7,
        row: 3,
        owner: 'player',
        level: 2,
        hasFactory: true,
        goldPerTurn: 50,
        indPerTurn: 24,
        techPerTurn: 8,
      },
      {
        id: 'voronezh',
        name: 'Vorónezh',
        col: 12,
        row: 4,
        owner: 'player',
        level: 2,
        hasAirfield: true,
        goldPerTurn: 46,
        indPerTurn: 20,
        techPerTurn: 6,
      },
      {
        id: 'stalingrad',
        name: 'Stalingrado',
        col: 11,
        row: 6,
        owner: 'player',
        level: 2,
        hasFactory: true,
        goldPerTurn: 52,
        indPerTurn: 24,
        techPerTurn: 8,
      },
      {
        id: 'minsk',
        name: 'Minsk',
        col: 1,
        row: 1,
        owner: 'enemy',
        level: 2,
        isObjective: true,
        hasFactory: true,
        goldPerTurn: 52,
        indPerTurn: 24,
        techPerTurn: 8,
      },
      {
        id: 'warsaw',
        name: 'Varsovia',
        col: 0,
        row: 3,
        owner: 'enemy',
        level: 3,
        isObjective: true,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 68,
        indPerTurn: 30,
        techPerTurn: 12,
      },
      {
        id: 'kiev',
        name: 'Kiev',
        col: 3,
        row: 5,
        owner: 'enemy',
        level: 3,
        isObjective: true,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 62,
        indPerTurn: 26,
        techPerTurn: 10,
      },
    ],
    oilBases: [
      { id: 'oil_baku', name: 'Refinería del Cáucaso', col: 12, row: 6, owner: 'player', level: 3, oilPerTurn: 32 },
      { id: 'oil_donbas', name: 'Campo del Donbás', col: 5, row: 4, owner: 'neutral', level: 2, oilPerTurn: 22 },
      { id: 'oil_ploiesti', name: 'Campos de Ploiești', col: 2, row: 7, owner: 'enemy', level: 3, oilPerTurn: 32 },
      { id: 'oil_galicia', name: 'Pozo de Galitzia', col: 2, row: 2, owner: 'enemy', level: 2, oilPerTurn: 22 },
    ],
    ports: [
      { id: 'port_sevastopol', name: 'Puerto de Sebastopol', col: 11, row: 8, owner: 'player', level: 1 },
      { id: 'port_odessa', name: 'Puerto de Odesa', col: 3, row: 8, owner: 'enemy', level: 1 },
    ],
    units: [
      { type: 'heavy_tank', owner: 'player', col: 8, row: 3, generalId: 'zhukov' },
      { type: 'artillery', owner: 'player', col: 8, row: 4 },
      { type: 'tank', owner: 'player', col: 7, row: 2 },
      { type: 'infantry', owner: 'player', col: 7, row: 3 },
      { type: 'tank', owner: 'player', col: 10, row: 5 },
      { type: 'artillery', owner: 'player', col: 11, row: 2 },
      // Enemy armored spearhead
      { type: 'heavy_tank', owner: 'enemy', col: 4, row: 3 },
      { type: 'heavy_tank', owner: 'enemy', col: 4, row: 5 },
      { type: 'tank', owner: 'enemy', col: 5, row: 2 },
      { type: 'artillery', owner: 'enemy', col: 3, row: 4 },
      { type: 'infantry', owner: 'enemy', col: 3, row: 5 },
      { type: 'infantry', owner: 'enemy', col: 1, row: 1 },
      { type: 'tank', owner: 'enemy', col: 1, row: 3 },
    ],
  },
  {
    id: 'italy_1943',
    year: '1943',
    theaterRegion: 'Mediterráneo y África',
    title: 'Campaña de Italia: Operación Husky',
    subtitle: 'Desembarco en Sicilia y ruptura de la Línea Gustav hacia Roma',
    playerNation: '15º Grupo Aliado',
    enemyNation: 'Defensa Línea Gustav',
    playerFlagHex: '#0ea5e9',
    enemyFlagHex: '#dc2626',
    maxTurns: 22,
    cols: 14,
    rows: 9,
    difficultyLabel: 'Táctico',
    initialWeather: 'clear',
    weatherSchedule: ['clear', 'drought', 'storm', 'clear', 'storm'],
    tacticalChallenge: {
      title: 'Reto Táctico: Cumbres de la Línea Gustav',
      description: 'Las lluvias de montaña penalizan el fuego de artillería; utiliza infantería de élite y comandos en las alturas.',
      bonusLabel: 'Asalto Alpino',
    },
    briefingDialog: [
      {
        speaker: 'Gral. Patton',
        role: '7º Ejército en Sicilia',
        generalId: 'patton',
        text: 'Desde Palermo saltaremos hacia Nápoles. Recuerda que los pasos de Monte Cassino ofrecen gran defensa natural y las tormentas mediterráneas están en camino.',
      },
      {
        speaker: 'Mariscal Montgomery',
        role: '8º Ejército en Tarento',
        generalId: 'montgomery',
        text: 'Coordinaremos fuego naval y artillería móvil para abrir el camino hacia Roma.',
      },
    ],
    briefing:
      'Avanza desde Sicilia y el norte de África, supera las fortificaciones de Monte Cassino y libera Nápoles, Roma y Florencia.',
    startPlayerRes: { gold: 255, industry: 105, oil: 80, tech: 35 },
    startEnemyRes: { gold: 235, industry: 95, oil: 75, tech: 30 },
    terrainRows: [
      '~~~~..C.^..~~~',
      '~~~~.f..^..C~~',
      '~~~~..C.^^..~~',
      '~~~~~..^^^.~~~',
      '~~~~~~..^C.~~~',
      '~~~~~~~..^..~~',
      '~~~~.C.~~.C.~~',
      '~~~~..~~~~~~.~',
      '~~dC..~~~~~~~~',
    ],
    cities: [
      {
        id: 'tunis',
        name: 'Túnez',
        col: 3,
        row: 8,
        owner: 'player',
        level: 2,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 50,
        indPerTurn: 22,
        techPerTurn: 8,
      },
      {
        id: 'palermo',
        name: 'Palermo',
        col: 5,
        row: 6,
        owner: 'player',
        level: 2,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 52,
        indPerTurn: 22,
        techPerTurn: 8,
      },
      {
        id: 'taranto',
        name: 'Tarento',
        col: 10,
        row: 6,
        owner: 'player',
        level: 2,
        hasFactory: true,
        goldPerTurn: 46,
        indPerTurn: 20,
        techPerTurn: 6,
      },
      {
        id: 'naples',
        name: 'Nápoles',
        col: 9,
        row: 4,
        owner: 'enemy',
        level: 2,
        isObjective: true,
        hasFactory: true,
        goldPerTurn: 52,
        indPerTurn: 22,
        techPerTurn: 7,
      },
      {
        id: 'rome',
        name: 'Roma',
        col: 6,
        row: 2,
        owner: 'enemy',
        level: 3,
        isObjective: true,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 68,
        indPerTurn: 28,
        techPerTurn: 12,
      },
      {
        id: 'ancona',
        name: 'Ancona',
        col: 11,
        row: 1,
        owner: 'enemy',
        level: 2,
        goldPerTurn: 46,
        indPerTurn: 20,
        techPerTurn: 6,
      },
      {
        id: 'florence',
        name: 'Florencia',
        col: 6,
        row: 0,
        owner: 'enemy',
        level: 3,
        isObjective: true,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 62,
        indPerTurn: 26,
        techPerTurn: 10,
      },
    ],
    oilBases: [
      { id: 'oil_carthage', name: 'Refinería de Cartago', col: 2, row: 8, owner: 'player', level: 2, oilPerTurn: 22 },
      { id: 'oil_sicily', name: 'Pozo de Sicilia', col: 5, row: 7, owner: 'player', level: 2, oilPerTurn: 22 },
      { id: 'oil_campania', name: 'Campo de Campania', col: 8, row: 5, owner: 'enemy', level: 2, oilPerTurn: 22 },
      { id: 'oil_tuscany', name: 'Refinería de Toscana', col: 5, row: 1, owner: 'enemy', level: 2, oilPerTurn: 22 },
    ],
    ports: [
      { id: 'port_palermo', name: 'Puerto de Palermo', col: 4, row: 6, owner: 'player', level: 2 },
      { id: 'port_taranto', name: 'Base Naval de Tarento', col: 9, row: 6, owner: 'player', level: 2 },
      { id: 'port_naples', name: 'Puerto de Nápoles', col: 6, row: 4, owner: 'enemy', level: 2 },
      { id: 'port_ostia', name: 'Puerto de Ostia', col: 4, row: 2, owner: 'enemy', level: 2 },
    ],
    units: [
      { type: 'heavy_tank', owner: 'player', col: 6, row: 6, generalId: 'patton' },
      { type: 'mobile_artillery', owner: 'player', col: 9, row: 5, generalId: 'montgomery' },
      { type: 'mech_infantry', owner: 'player', col: 8, row: 5 },
      { type: 'commando', owner: 'player', col: 5, row: 6 },
      { type: 'battleship', owner: 'player', col: 7, row: 6 },
      { type: 'cruiser', owner: 'player', col: 5, row: 5 },
      // Enemy Italian Peninsula Defense
      { type: 'heavy_tank', owner: 'enemy', col: 7, row: 3, generalId: 'rommel' },
      { type: 'mobile_artillery', owner: 'enemy', col: 8, row: 4 },
      { type: 'infantry', owner: 'enemy', col: 9, row: 4 },
      { type: 'tank', owner: 'enemy', col: 6, row: 2 },
      { type: 'artillery', owner: 'enemy', col: 7, row: 2 },
      { type: 'mech_infantry', owner: 'enemy', col: 6, row: 0 },
      { type: 'destroyer', owner: 'enemy', col: 4, row: 3 },
    ],
  },
  {
    id: 'normandy_1944',
    year: '1944',
    theaterRegion: 'Europa Occidental',
    title: 'Día D: Operación Overlord',
    subtitle: 'Asalto anfibio y aerotransportado sobre el Muro Atlántico en Normandía',
    playerNation: 'Fuerzas Aliadas SHAEF',
    enemyNation: 'Muro Atlántico',
    playerFlagHex: '#38bdf8',
    enemyFlagHex: '#ef4444',
    maxTurns: 22,
    cols: 14,
    rows: 9,
    difficultyLabel: 'Invasión',
    initialWeather: 'storm',
    weatherSchedule: ['storm', 'clear', 'clear', 'storm', 'clear'],
    tacticalChallenge: {
      title: 'Reto Táctico: Desembarco Tras el Temporal',
      description: 'El Canal amanece bajo tormenta (-1 MOV naval y -30% aviación en el turno 1). Consolida Caen antes de que despeje.',
      bonusLabel: 'Cabeza de Playa',
    },
    briefingDialog: [
      {
        speaker: 'Gral. Eisenhower',
        role: 'Comandante Supremo SHAEF',
        generalId: 'eisenhower',
        text: 'Las marejadas de la tormenta azotan el Canal de la Mancha, reduciendo la velocidad naval y el apoyo aéreo inicial. ¡Aun así, la invasión sigue adelante!',
      },
      {
        speaker: 'Gral. Montgomery',
        role: 'Fuerzas de Desembarco',
        generalId: 'montgomery',
        text: 'Cuando el cielo se despeje en el próximo turno, desataremos bombardeos sobre París y Cherburgo.',
      },
    ],
    briefing:
      'Asegura las playas de Normandía desde el Canal de la Mancha y libera Cherburgo, Ruan y París con blindados, paracaidistas y fuego naval.',
    startPlayerRes: { gold: 285, industry: 120, oil: 90, tech: 45 },
    startEnemyRes: { gold: 255, industry: 110, oil: 85, tech: 40 },
    terrainRows: [
      '~~~..C..C..~~~',
      '~~~~......~~~~',
      '~~~~~~~~~~~~~~',
      '~~~~~~~~~~~~~~',
      '~~C..~~..C..C~',
      '~..f....f....~',
      '~.C..f..C..f..',
      '~...f....^..C.',
      '~~....f...^...',
    ],
    cities: [
      {
        id: 'portsmouth',
        name: 'Portsmouth',
        col: 5,
        row: 0,
        owner: 'player',
        level: 3,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 70,
        indPerTurn: 30,
        techPerTurn: 12,
      },
      {
        id: 'dover_44',
        name: 'Dover',
        col: 8,
        row: 0,
        owner: 'player',
        level: 2,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 54,
        indPerTurn: 24,
        techPerTurn: 8,
      },
      {
        id: 'caen',
        name: 'Playa de Caen',
        col: 9,
        row: 4,
        owner: 'player',
        level: 2,
        hasFactory: true,
        goldPerTurn: 48,
        indPerTurn: 22,
        techPerTurn: 6,
      },
      {
        id: 'cherbourg',
        name: 'Cherburgo',
        col: 2,
        row: 4,
        owner: 'enemy',
        level: 2,
        isObjective: true,
        hasFactory: true,
        goldPerTurn: 52,
        indPerTurn: 22,
        techPerTurn: 8,
      },
      {
        id: 'rennes',
        name: 'Rennes',
        col: 2,
        row: 6,
        owner: 'enemy',
        level: 2,
        hasFactory: true,
        goldPerTurn: 46,
        indPerTurn: 20,
        techPerTurn: 6,
      },
      {
        id: 'rouen',
        name: 'Ruan',
        col: 8,
        row: 6,
        owner: 'enemy',
        level: 2,
        isObjective: true,
        hasFactory: true,
        goldPerTurn: 54,
        indPerTurn: 24,
        techPerTurn: 8,
      },
      {
        id: 'calais',
        name: 'Calais',
        col: 12,
        row: 4,
        owner: 'enemy',
        level: 2,
        hasAirfield: true,
        goldPerTurn: 48,
        indPerTurn: 20,
        techPerTurn: 6,
      },
      {
        id: 'paris_44',
        name: 'París',
        col: 12,
        row: 7,
        owner: 'enemy',
        level: 3,
        isObjective: true,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 74,
        indPerTurn: 32,
        techPerTurn: 12,
      },
    ],
    oilBases: [
      { id: 'oil_southampton', name: 'Depósito de Southampton', col: 4, row: 1, owner: 'player', level: 2, oilPerTurn: 22 },
      { id: 'oil_pluto', name: 'Oleoducto PLUTO', col: 8, row: 4, owner: 'player', level: 2, oilPerTurn: 22 },
      { id: 'oil_loire', name: 'Depósito del Loira', col: 4, row: 7, owner: 'enemy', level: 2, oilPerTurn: 22 },
      { id: 'oil_seine', name: 'Refinería del Sena', col: 10, row: 6, owner: 'enemy', level: 2, oilPerTurn: 22 },
    ],
    ports: [
      { id: 'port_portsmouth', name: 'Puerto de Portsmouth', col: 5, row: 2, owner: 'player', level: 2 },
      { id: 'port_mulberry', name: 'Puerto Mulberry', col: 9, row: 3, owner: 'player', level: 2 },
      { id: 'port_cherbourg', name: 'Puerto de Cherburgo', col: 2, row: 3, owner: 'enemy', level: 2 },
      { id: 'port_calais', name: 'Puerto de Calais', col: 12, row: 3, owner: 'enemy', level: 2 },
    ],
    units: [
      { type: 'heavy_tank', owner: 'player', col: 9, row: 5, generalId: 'patton' },
      { type: 'mech_infantry', owner: 'player', col: 8, row: 5, generalId: 'montgomery' },
      { type: 'commando', owner: 'player', col: 4, row: 4 },
      { type: 'mobile_artillery', owner: 'player', col: 9, row: 4 },
      { type: 'battleship', owner: 'player', col: 7, row: 3, generalId: 'nimitz' },
      { type: 'cruiser', owner: 'player', col: 4, row: 3 },
      // Enemy Atlantic Wall
      { type: 'heavy_tank', owner: 'enemy', col: 8, row: 6, generalId: 'guderian' },
      { type: 'tank', owner: 'enemy', col: 3, row: 5 },
      { type: 'infantry', owner: 'enemy', col: 2, row: 4 },
      { type: 'rocket_artillery', owner: 'enemy', col: 9, row: 6 },
      { type: 'heavy_tank', owner: 'enemy', col: 11, row: 7 },
      { type: 'mech_infantry', owner: 'enemy', col: 12, row: 7 },
      { type: 'artillery', owner: 'enemy', col: 11, row: 5 },
    ],
  },
  {
    id: 'ardenas_1944',
    year: '1944',
    theaterRegion: 'Europa Occidental',
    title: 'Batalla de las Ardenas: Bastogne',
    subtitle: 'Resistencia en los bosques nevados y contraofensiva acorazada hacia el Rin',
    playerNation: '3er Ejército Aliado',
    enemyNation: '5º Ejército Panzer',
    playerFlagHex: '#2563eb',
    enemyFlagHex: '#dc2626',
    maxTurns: 22,
    cols: 14,
    rows: 9,
    difficultyLabel: 'Élite',
    initialWeather: 'blizzard',
    weatherSchedule: ['blizzard', 'blizzard', 'blizzard', 'clear', 'blizzard'],
    tacticalChallenge: {
      title: 'Reto Táctico: Invierno en Bastogne',
      description: 'La ventisca frena tu infantería (-1 MOV) y bloquea la aviación (-25%). Resiste el cerco hasta la llegada de Patton.',
      bonusLabel: 'Nuez de Bastogne',
    },
    briefingDialog: [
      {
        speaker: 'Gral. Patton',
        role: '3er Ejército Aliado',
        generalId: 'patton',
        text: 'Una feroz tormenta de nieve cubre los bosques de las Ardenas. La infantería avanza más lento por la nieve, pero mis tanques abrirán corredor hacia Bastogne.',
      },
      {
        speaker: 'Gral. MacArthur',
        role: 'Guarnición de Bastogne',
        generalId: 'macarthur',
        text: 'Nuestros paracaidistas y búnkeres resistirán hasta que rompas el cerco acorazado.',
      },
    ],
    briefing:
      'Rompe el asedio sobre Bastogne, rechaza las columnas de tanques pesados en los bosques de las Ardenas y conquista Saint-Vith, Tréveris y Coblenza.',
    startPlayerRes: { gold: 275, industry: 115, oil: 85, tech: 45 },
    startEnemyRes: { gold: 265, industry: 115, oil: 85, tech: 40 },
    terrainRows: [
      '~~~..f..f..^..',
      '~~.C..ff..C.^.',
      '~...ff..ff....',
      '~..f..C..ff.C.',
      '..C.ff..f..^..',
      '...f..ff.C..^.',
      '.C..f..^...C..',
      '..f...^^..f...',
      '....f..^......',
    ],
    cities: [
      {
        id: 'bastogne',
        name: 'Bastogne',
        col: 6,
        row: 3,
        owner: 'player',
        level: 2,
        hasFactory: true,
        goldPerTurn: 52,
        indPerTurn: 24,
        techPerTurn: 8,
      },
      {
        id: 'liege',
        name: 'Lieja',
        col: 3,
        row: 1,
        owner: 'player',
        level: 3,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 66,
        indPerTurn: 28,
        techPerTurn: 10,
      },
      {
        id: 'namur',
        name: 'Namur',
        col: 2,
        row: 4,
        owner: 'player',
        level: 2,
        hasFactory: true,
        goldPerTurn: 46,
        indPerTurn: 20,
        techPerTurn: 6,
      },
      {
        id: 'verdun',
        name: 'Verdún',
        col: 1,
        row: 6,
        owner: 'player',
        level: 2,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 50,
        indPerTurn: 22,
        techPerTurn: 8,
      },
      {
        id: 'st_vith',
        name: 'Saint-Vith',
        col: 10,
        row: 1,
        owner: 'enemy',
        level: 2,
        isObjective: true,
        hasFactory: true,
        goldPerTurn: 52,
        indPerTurn: 24,
        techPerTurn: 8,
      },
      {
        id: 'trier',
        name: 'Tréveris',
        col: 9,
        row: 5,
        owner: 'enemy',
        level: 2,
        isObjective: true,
        hasFactory: true,
        goldPerTurn: 54,
        indPerTurn: 24,
        techPerTurn: 8,
      },
      {
        id: 'koblenz',
        name: 'Coblenza',
        col: 12,
        row: 3,
        owner: 'enemy',
        level: 3,
        isObjective: true,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 70,
        indPerTurn: 30,
        techPerTurn: 12,
      },
      {
        id: 'saarbrucken',
        name: 'Sarrebruck',
        col: 11,
        row: 6,
        owner: 'enemy',
        level: 2,
        hasFactory: true,
        goldPerTurn: 48,
        indPerTurn: 20,
        techPerTurn: 6,
      },
    ],
    oilBases: [
      { id: 'oil_meuse', name: 'Depósito del Mosa', col: 3, row: 2, owner: 'player', level: 2, oilPerTurn: 22 },
      { id: 'oil_ardennes', name: 'Reserva de las Ardenas', col: 4, row: 5, owner: 'player', level: 2, oilPerTurn: 22 },
      { id: 'oil_moselle', name: 'Refinería del Mosela', col: 10, row: 4, owner: 'enemy', level: 2, oilPerTurn: 22 },
      { id: 'oil_rhine', name: 'Sintética del Rin', col: 12, row: 5, owner: 'enemy', level: 3, oilPerTurn: 32 },
    ],
    ports: [
      { id: 'port_antwerp', name: 'Puerto de Amberes', col: 1, row: 1, owner: 'player', level: 2 },
      { id: 'port_scheldt', name: 'Estuario del Escalda', col: 2, row: 0, owner: 'enemy', level: 1 },
    ],
    units: [
      { type: 'heavy_tank', owner: 'player', col: 3, row: 5, generalId: 'patton' },
      { type: 'commando', owner: 'player', col: 6, row: 3, generalId: 'macarthur' },
      { type: 'mobile_artillery', owner: 'player', col: 4, row: 3 },
      { type: 'tank', owner: 'player', col: 4, row: 2 },
      { type: 'mech_infantry', owner: 'player', col: 5, row: 4 },
      { type: 'rocket_artillery', owner: 'player', col: 2, row: 5 },
      // Enemy Ardennes Panzer Spearhead
      { type: 'heavy_tank', owner: 'enemy', col: 7, row: 3, generalId: 'rommel' },
      { type: 'heavy_tank', owner: 'enemy', col: 8, row: 2 },
      { type: 'tank', owner: 'enemy', col: 8, row: 4 },
      { type: 'rocket_artillery', owner: 'enemy', col: 9, row: 3 },
      { type: 'mech_infantry', owner: 'enemy', col: 10, row: 1 },
      { type: 'mobile_artillery', owner: 'enemy', col: 10, row: 5 },
      { type: 'infantry', owner: 'enemy', col: 12, row: 3 },
    ],
  },
  {
    id: 'berlin_1945',
    year: '1945',
    theaterRegion: 'Frente Oriental',
    title: 'La Caída de Berlín: Cumbres de Seelow',
    subtitle: 'Fuego masivo de lanzacohetes MLRS y asalto final desde el río Óder',
    playerNation: '1er Frente Bielorruso',
    enemyNation: 'Defensa de Berlín',
    playerFlagHex: '#ef4444',
    enemyFlagHex: '#64748b',
    maxTurns: 22,
    cols: 14,
    rows: 9,
    difficultyLabel: 'Ofensiva Final',
    initialWeather: 'clear',
    weatherSchedule: ['clear', 'storm', 'clear', 'clear', 'storm'],
    tacticalChallenge: {
      title: 'Reto Táctico: Asalto a las Cumbres de Seelow',
      description: 'Destruye el cinturón de minas y búnkeres del Óder con fuego combinado de MLRS y bombarderos.',
      bonusLabel: 'Asalto al Reichstag',
    },
    briefingDialog: [
      {
        speaker: 'Mariscal Zhukov',
        role: '1er Frente Bielorruso',
        generalId: 'zhukov',
        text: 'Las Cumbres de Seelow están minadas y protegidas por torres Flak. Usa nuestros lanzacohetes para barrer los búnkeres antes de lanzar los tanques pesados.',
      },
      {
        speaker: 'Mariscal Konev',
        role: 'Artillería de Ruptura',
        generalId: 'konev',
        text: 'Cada salva abrirá camino hacia Potsdam y el corazón de Berlín.',
      },
    ],
    briefing:
      'Cruza el río Óder con la artillería pesada de Zhukov y Konev, destruye las fortificaciones de las Cumbres de Seelow y captura Potsdam, Dresde y Berlín.',
    startPlayerRes: { gold: 300, industry: 130, oil: 95, tech: 50 },
    startEnemyRes: { gold: 280, industry: 120, oil: 90, tech: 45 },
    terrainRows: [
      '~~~~~~..C...~~',
      '~~.C..f...f.C~',
      '....f..^^..f..',
      '..C..f.C^...C.',
      '.f..C...f..f..',
      '..f...^...f...',
      '...C..^^..C...',
      '....f..^...f..',
      '......f..f....',
    ],
    cities: [
      {
        id: 'poznan',
        name: 'Poznań',
        col: 12,
        row: 3,
        owner: 'player',
        level: 3,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 70,
        indPerTurn: 30,
        techPerTurn: 12,
      },
      {
        id: 'kustrin',
        name: 'Küstrin (Óder)',
        col: 12,
        row: 1,
        owner: 'player',
        level: 2,
        hasFactory: true,
        goldPerTurn: 52,
        indPerTurn: 24,
        techPerTurn: 8,
      },
      {
        id: 'breslau',
        name: 'Breslavia',
        col: 10,
        row: 6,
        owner: 'player',
        level: 2,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 54,
        indPerTurn: 24,
        techPerTurn: 8,
      },
      {
        id: 'stettin',
        name: 'Stettin',
        col: 8,
        row: 0,
        owner: 'enemy',
        level: 2,
        hasFactory: true,
        goldPerTurn: 48,
        indPerTurn: 20,
        techPerTurn: 6,
      },
      {
        id: 'seelow',
        name: 'Cumbres de Seelow',
        col: 7,
        row: 3,
        owner: 'enemy',
        level: 2,
        isObjective: true,
        hasFactory: true,
        goldPerTurn: 54,
        indPerTurn: 24,
        techPerTurn: 8,
      },
      {
        id: 'berlin_45',
        name: 'Berlín',
        col: 4,
        row: 4,
        owner: 'enemy',
        level: 3,
        isObjective: true,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 78,
        indPerTurn: 34,
        techPerTurn: 14,
      },
      {
        id: 'potsdam',
        name: 'Potsdam',
        col: 2,
        row: 3,
        owner: 'enemy',
        level: 2,
        isObjective: true,
        hasFactory: true,
        goldPerTurn: 52,
        indPerTurn: 22,
        techPerTurn: 8,
      },
      {
        id: 'dresden',
        name: 'Dresde',
        col: 3,
        row: 6,
        owner: 'enemy',
        level: 2,
        isObjective: true,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 54,
        indPerTurn: 24,
        techPerTurn: 8,
      },
      {
        id: 'rostock',
        name: 'Rostock',
        col: 3,
        row: 1,
        owner: 'enemy',
        level: 2,
        goldPerTurn: 46,
        indPerTurn: 20,
        techPerTurn: 6,
      },
    ],
    oilBases: [
      { id: 'oil_silesia', name: 'Refinería de Silesia', col: 11, row: 5, owner: 'player', level: 3, oilPerTurn: 32 },
      { id: 'oil_oder', name: 'Depósito del Óder', col: 10, row: 2, owner: 'player', level: 2, oilPerTurn: 22 },
      { id: 'oil_brandenburg', name: 'Sintética de Brandeburgo', col: 5, row: 3, owner: 'enemy', level: 2, oilPerTurn: 22 },
      { id: 'oil_saxony', name: 'Planta de Sajonia', col: 5, row: 6, owner: 'enemy', level: 3, oilPerTurn: 32 },
    ],
    ports: [
      { id: 'port_danzig', name: 'Puerto de Danzig', col: 12, row: 0, owner: 'player', level: 2 },
      { id: 'port_rostock', name: 'Puerto del Báltico', col: 4, row: 0, owner: 'enemy', level: 2 },
    ],
    units: [
      { type: 'heavy_tank', owner: 'player', col: 9, row: 3, generalId: 'zhukov' },
      { type: 'rocket_artillery', owner: 'player', col: 10, row: 3, generalId: 'konev' },
      { type: 'heavy_tank', owner: 'player', col: 9, row: 4 },
      { type: 'mobile_artillery', owner: 'player', col: 10, row: 4 },
      { type: 'commando', owner: 'player', col: 9, row: 2 },
      { type: 'tank', owner: 'player', col: 9, row: 6 },
      // Enemy Seelow & Berlin Garrison
      { type: 'heavy_tank', owner: 'enemy', col: 7, row: 3, generalId: 'guderian' },
      { type: 'rocket_artillery', owner: 'enemy', col: 6, row: 3 },
      { type: 'heavy_tank', owner: 'enemy', col: 4, row: 4 },
      { type: 'mobile_artillery', owner: 'enemy', col: 5, row: 4 },
      { type: 'tank', owner: 'enemy', col: 6, row: 5 },
      { type: 'commando', owner: 'enemy', col: 2, row: 3 },
      { type: 'mech_infantry', owner: 'enemy', col: 3, row: 6 },
    ],
  },
  {
    id: 'korea_1950',
    year: '1950',
    theaterRegion: 'Pacífico y Asia',
    title: 'Guerra de Corea: Desembarco de Incheon',
    subtitle: 'Resiste en el Perímetro de Pusan y lanza la maniobra anfibia en Incheon',
    playerNation: 'Comando ONU',
    enemyNation: 'Fuerzas del Norte',
    playerFlagHex: '#38bdf8',
    enemyFlagHex: '#e11d48',
    maxTurns: 24,
    cols: 14,
    rows: 9,
    difficultyLabel: 'Guerra Fría',
    initialWeather: 'storm',
    weatherSchedule: ['storm', 'clear', 'blizzard', 'blizzard', 'clear'],
    tacticalChallenge: {
      title: 'Reto Táctico: Del Tifón al Invierno Coreano',
      description: 'Desembarca en Incheon bajo temporal y toma Pionyang antes de que las ventiscas congelen las montañas.',
      bonusLabel: 'Maniobra Anfibia',
    },
    briefingDialog: [
      {
        speaker: 'Gral. MacArthur',
        role: 'Comandante ONU',
        generalId: 'macarthur',
        text: 'La tormenta en el Mar Amarillo dificulta la navegación, pero también ocultará nuestro desembarco en Incheon. ¡Corta la retaguardia enemiga cuanto antes!',
      },
      {
        speaker: 'Alte. Nimitz',
        role: 'Grupo Naval de Asalto',
        generalId: 'nimitz',
        text: 'Silenciaremos las baterías costeras de Wolmido para que tus comandos aseguren Seúl antes de que caiga la nieve del norte.',
      },
    ],
    briefing:
      'Sostén el Perímetro de Pusan en el sureste, ejecuta el desembarco de MacArthur en Incheon y libera Seúl, Pionyang y Wonsan.',
    startPlayerRes: { gold: 280, industry: 120, oil: 90, tech: 45 },
    startEnemyRes: { gold: 265, industry: 115, oil: 85, tech: 40 },
    terrainRows: [
      '~~~..C..^^..~~',
      '~~~...^..^C.~~',
      '~~~~.C.^^...~~',
      '~~~~....^..~~~',
      '~~~~.C.f..~~~~',
      '~~~~~..^..~~~~',
      '~~~~~...^.C~~~',
      '~~~~~.f..C.~~~',
      '~~~~~~~~~~~~~~',
    ],
    cities: [
      {
        id: 'pusan',
        name: 'Pusan',
        col: 9,
        row: 7,
        owner: 'player',
        level: 3,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 70,
        indPerTurn: 30,
        techPerTurn: 12,
      },
      {
        id: 'pohang',
        name: 'Pohang',
        col: 10,
        row: 6,
        owner: 'player',
        level: 2,
        hasFactory: true,
        goldPerTurn: 50,
        indPerTurn: 22,
        techPerTurn: 8,
      },
      {
        id: 'incheon',
        name: 'Incheon',
        col: 5,
        row: 4,
        owner: 'enemy',
        level: 2,
        isObjective: true,
        hasFactory: true,
        goldPerTurn: 52,
        indPerTurn: 22,
        techPerTurn: 8,
      },
      {
        id: 'seoul',
        name: 'Seúl',
        col: 5,
        row: 2,
        owner: 'enemy',
        level: 3,
        isObjective: true,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 68,
        indPerTurn: 28,
        techPerTurn: 12,
      },
      {
        id: 'wonsan',
        name: 'Wonsan',
        col: 10,
        row: 1,
        owner: 'enemy',
        level: 2,
        hasFactory: true,
        goldPerTurn: 50,
        indPerTurn: 22,
        techPerTurn: 8,
      },
      {
        id: 'pyongyang',
        name: 'Pionyang',
        col: 5,
        row: 0,
        owner: 'enemy',
        level: 3,
        isObjective: true,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 72,
        indPerTurn: 30,
        techPerTurn: 12,
      },
    ],
    oilBases: [
      { id: 'oil_tsushima', name: 'Refinería del Estrecho', col: 8, row: 7, owner: 'player', level: 2, oilPerTurn: 22 },
      { id: 'oil_taegu', name: 'Depósito de Daegu', col: 8, row: 6, owner: 'player', level: 2, oilPerTurn: 22 },
      { id: 'oil_gyeonggi', name: 'Depósito de Gyeonggi', col: 6, row: 3, owner: 'enemy', level: 2, oilPerTurn: 22 },
      { id: 'oil_yalu', name: 'Complejo del Yalu', col: 4, row: 1, owner: 'enemy', level: 3, oilPerTurn: 32 },
    ],
    ports: [
      { id: 'port_pusan', name: 'Puerto de Pusan', col: 10, row: 8, owner: 'player', level: 2 },
      { id: 'port_yellow_sea', name: 'Flota del Mar Amarillo', col: 3, row: 4, owner: 'player', level: 2 },
      { id: 'port_incheon', name: 'Puerto de Incheon', col: 3, row: 2, owner: 'enemy', level: 2 },
      { id: 'port_wonsan', name: 'Puerto de Wonsan', col: 12, row: 1, owner: 'enemy', level: 2 },
    ],
    units: [
      { type: 'commando', owner: 'player', col: 7, row: 6, generalId: 'macarthur' },
      { type: 'heavy_tank', owner: 'player', col: 8, row: 6, generalId: 'patton' },
      { type: 'mobile_artillery', owner: 'player', col: 9, row: 6 },
      { type: 'battleship', owner: 'player', col: 3, row: 5, generalId: 'nimitz' },
      { type: 'cruiser', owner: 'player', col: 4, row: 5 },
      { type: 'mech_infantry', owner: 'player', col: 9, row: 7 },
      // Enemy Northern Forces
      { type: 'heavy_tank', owner: 'enemy', col: 6, row: 5 },
      { type: 'tank', owner: 'enemy', col: 7, row: 5 },
      { type: 'rocket_artillery', owner: 'enemy', col: 6, row: 4 },
      { type: 'mech_infantry', owner: 'enemy', col: 5, row: 4 },
      { type: 'heavy_tank', owner: 'enemy', col: 5, row: 2 },
      { type: 'mobile_artillery', owner: 'enemy', col: 6, row: 2 },
      { type: 'infantry', owner: 'enemy', col: 5, row: 0 },
    ],
  },
  // ===== 3 CAMPAÑAS TEMÁTICAS DE CLIMA Y RETOS TÁCTICOS =====
  {
    id: 'stalingrad_1942',
    year: '1942',
    theaterRegion: 'Frente Oriental',
    title: 'Invierno en Stalingrado: Operación Urano',
    subtitle: 'Cerco bajo ventisca extrema sobre las ruinas del río Volga',
    playerNation: 'Frente del Volga',
    enemyNation: '6º Ejército del Eje',
    playerFlagHex: '#06b6d4',
    enemyFlagHex: '#e11d48',
    maxTurns: 20,
    cols: 14,
    rows: 9,
    difficultyLabel: 'Clima Ventisca',
    initialWeather: 'blizzard',
    weatherSchedule: ['blizzard', 'blizzard', 'blizzard', 'clear', 'blizzard'],
    tacticalChallenge: {
      title: 'Reto Táctico: Cerco Polar',
      description: 'La ventisca ralentiza a la infantería (-1 MOV) y debilita los blindados (-15% ATQ). Flanquea por los pasos del Don con Chuikov y Rokossovsky.',
      bonusLabel: 'Resistencia del Volga',
    },
    briefingDialog: [
      {
        speaker: 'Gral. Chuikov',
        role: 'Defensa Urbana de Stalingrado',
        generalId: 'chuikov',
        text: 'La ventisca del Volga congela los motores enemigos y ralentiza la marcha a pie (-1 MOV). Resiste en las fábricas de Stalingrado mientras nuestras pinzas cierran el cerco.',
      },
      {
        speaker: 'Mariscal Rokossovsky',
        role: 'Frente del Don',
        generalId: 'rokossovsky',
        text: 'Atacaremos desde el norte y el sur sobre Kalach para aislar por completo al 6º Ejército antes de que despeje el frente.',
      },
    ],
    briefing:
      'Defiende Stalingrado bajo tormenta de nieve persistente, rompe los flancos enemigos y captura Kalach, Rostov y Járkov.',
    startPlayerRes: { gold: 270, industry: 115, oil: 85, tech: 42 },
    startEnemyRes: { gold: 250, industry: 105, oil: 80, tech: 38 },
    terrainRows: [
      'ff..f...f..ff.',
      '.C...f...C..f.',
      '...f..^^...f..',
      '.f..C...f...C.',
      'f..^..C...f...',
      '.C..f...^..f..',
      '...f..f...C...',
      '..^..C..f.....',
      '~~~~...~~~~~~~',
    ],
    cities: [
      {
        id: 'stalingrad_42',
        name: 'Stalingrado',
        col: 12,
        row: 3,
        owner: 'player',
        level: 3,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 70,
        indPerTurn: 30,
        techPerTurn: 12,
      },
      {
        id: 'saransk',
        name: 'Sarátov',
        col: 9,
        row: 1,
        owner: 'player',
        level: 2,
        hasFactory: true,
        goldPerTurn: 50,
        indPerTurn: 22,
        techPerTurn: 8,
      },
      {
        id: 'astrakhan',
        name: 'Astracán',
        col: 10,
        row: 6,
        owner: 'player',
        level: 2,
        hasFactory: true,
        goldPerTurn: 48,
        indPerTurn: 20,
        techPerTurn: 6,
      },
      {
        id: 'kalach',
        name: 'Kalach',
        col: 6,
        row: 4,
        owner: 'enemy',
        level: 2,
        isObjective: true,
        hasFactory: true,
        goldPerTurn: 52,
        indPerTurn: 24,
        techPerTurn: 8,
      },
      {
        id: 'voroshilovgrad',
        name: 'Lugansk',
        col: 4,
        row: 3,
        owner: 'enemy',
        level: 2,
        hasFactory: true,
        goldPerTurn: 48,
        indPerTurn: 20,
        techPerTurn: 6,
      },
      {
        id: 'kharkov',
        name: 'Járkov',
        col: 1,
        row: 1,
        owner: 'enemy',
        level: 3,
        isObjective: true,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 66,
        indPerTurn: 28,
        techPerTurn: 10,
      },
      {
        id: 'rostov_42',
        name: 'Rostov del Don',
        col: 5,
        row: 7,
        owner: 'enemy',
        level: 3,
        isObjective: true,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 64,
        indPerTurn: 26,
        techPerTurn: 10,
      },
    ],
    oilBases: [
      { id: 'oil_volga', name: 'Refinería del Volga', col: 11, row: 4, owner: 'player', level: 2, oilPerTurn: 24 },
      { id: 'oil_don_bend', name: 'Depósito del Don', col: 7, row: 5, owner: 'neutral', level: 2, oilPerTurn: 22 },
      { id: 'oil_maikop', name: 'Campos de Maikop', col: 4, row: 6, owner: 'enemy', level: 3, oilPerTurn: 30 },
    ],
    ports: [
      { id: 'port_azov', name: 'Puerto de Azov', col: 3, row: 8, owner: 'enemy', level: 1 },
      { id: 'port_caspian', name: 'Muelle del Volga', col: 9, row: 8, owner: 'player', level: 1 },
    ],
    units: [
      { type: 'commando', owner: 'player', col: 11, row: 3, generalId: 'chuikov' },
      { type: 'heavy_tank', owner: 'player', col: 9, row: 2, generalId: 'rokossovsky' },
      { type: 'rocket_artillery', owner: 'player', col: 10, row: 3, generalId: 'konev' },
      { type: 'tank', owner: 'player', col: 10, row: 5 },
      { type: 'infantry', owner: 'player', col: 12, row: 4 },
      { type: 'heavy_tank', owner: 'enemy', col: 7, row: 3, generalId: 'rommel' },
      { type: 'tank', owner: 'enemy', col: 6, row: 4 },
      { type: 'artillery', owner: 'enemy', col: 5, row: 4 },
      { type: 'infantry', owner: 'enemy', col: 8, row: 3 },
      { type: 'mech_infantry', owner: 'enemy', col: 3, row: 2 },
      { type: 'heavy_tank', owner: 'enemy', col: 5, row: 7 },
    ],
  },
  {
    id: 'atlantic_storm_1943',
    year: '1943',
    theaterRegion: 'Europa Occidental',
    title: 'Galerna en el Atlántico Norte',
    subtitle: 'Batalla aeronaval por los convoyes entre Islandia, Brest y Bergen',
    playerNation: 'Flota del Atlántico',
    enemyNation: 'Kriegsmarine',
    playerFlagHex: '#3b82f6',
    enemyFlagHex: '#ef4444',
    maxTurns: 20,
    cols: 14,
    rows: 9,
    difficultyLabel: 'Clima Tormenta',
    initialWeather: 'storm',
    weatherSchedule: ['storm', 'storm', 'clear', 'storm', 'storm'],
    tacticalChallenge: {
      title: 'Reto Táctico: Escolta en Alta Mar',
      description: 'Las tormentas reducen la velocidad naval (-1 MOV) y el fuego de buques y artillería (-20% ATQ). Usa comandos e infantería para tomar bases costeras.',
      bonusLabel: 'Convoy Invicto',
    },
    briefingDialog: [
      {
        speaker: 'Alte. Cunningham',
        role: 'Escolta del Atlántico',
        generalId: 'cunningham',
        text: 'Las olas de diez metros frenan nuestros destructores y reducen la puntería de los cañones navales en un 20%. Mantén la formación cerrada.',
      },
      {
        speaker: 'Alte. Dönitz',
        role: 'Comandante Rival',
        generalId: 'donitz',
        text: 'Nuestros submarinos acechan entre la bruma del temporal. Captura los puertos de Bergen, Brest y Kiel para cortar su base de operaciones.',
      },
    ],
    briefing:
      'Navega bajo tormenta eléctrica en el Atlántico Norte, hunde la flota enemiga y conquista Brest, Bergen y Kiel.',
    startPlayerRes: { gold: 275, industry: 115, oil: 95, tech: 45 },
    startEnemyRes: { gold: 255, industry: 105, oil: 90, tech: 40 },
    terrainRows: [
      '~C..~~~~~~~~C~',
      '~~~~~~~..~~~~.',
      '~~C.~~~~~~..C.',
      '~~~~~~~~~~~~~~',
      '~~~~~~~C~~~~~~',
      '~..~~~~~~~..C.',
      '~C..~~~~..f...',
      '~~~~~~~.C..f..',
      '~~~~~~~~~~~~~~',
    ],
    cities: [
      {
        id: 'rejkavik',
        name: 'Reikiavik',
        col: 1,
        row: 0,
        owner: 'player',
        level: 2,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 56,
        indPerTurn: 24,
        techPerTurn: 10,
      },
      {
        id: 'scapa_flow',
        name: 'Scapa Flow',
        col: 2,
        row: 2,
        owner: 'player',
        level: 3,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 68,
        indPerTurn: 28,
        techPerTurn: 12,
      },
      {
        id: 'belfast',
        name: 'Belfast',
        col: 1,
        row: 6,
        owner: 'player',
        level: 2,
        hasFactory: true,
        goldPerTurn: 50,
        indPerTurn: 22,
        techPerTurn: 8,
      },
      {
        id: 'bergen',
        name: 'Bergen',
        col: 12,
        row: 0,
        owner: 'enemy',
        level: 2,
        isObjective: true,
        hasFactory: true,
        goldPerTurn: 54,
        indPerTurn: 24,
        techPerTurn: 8,
      },
      {
        id: 'helgoland',
        name: 'Helgoland',
        col: 7,
        row: 4,
        owner: 'enemy',
        level: 2,
        hasFactory: true,
        goldPerTurn: 46,
        indPerTurn: 20,
        techPerTurn: 6,
      },
      {
        id: 'kiel',
        name: 'Kiel',
        col: 12,
        row: 2,
        owner: 'enemy',
        level: 3,
        isObjective: true,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 70,
        indPerTurn: 30,
        techPerTurn: 12,
      },
      {
        id: 'brest_43',
        name: 'Brest',
        col: 8,
        row: 7,
        owner: 'enemy',
        level: 3,
        isObjective: true,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 66,
        indPerTurn: 28,
        techPerTurn: 10,
      },
    ],
    oilBases: [
      { id: 'oil_northsea_uk', name: 'Plataforma del Norte', col: 3, row: 2, owner: 'player', level: 2, oilPerTurn: 24 },
      { id: 'oil_stavanger', name: 'Refinería de Stavanger', col: 12, row: 5, owner: 'enemy', level: 2, oilPerTurn: 24 },
    ],
    ports: [
      { id: 'port_scapa', name: 'Base Scapa Flow', col: 4, row: 2, owner: 'player', level: 2 },
      { id: 'port_belfast', name: 'Astillero de Belfast', col: 3, row: 6, owner: 'player', level: 2 },
      { id: 'port_bergen', name: 'Puerto de Bergen', col: 11, row: 1, owner: 'enemy', level: 2 },
      { id: 'port_brest_43', name: 'Base U-Boot Brest', col: 7, row: 6, owner: 'enemy', level: 2 },
    ],
    units: [
      { type: 'battleship', owner: 'player', col: 5, row: 3, generalId: 'cunningham' },
      { type: 'battleship', owner: 'player', col: 4, row: 4, generalId: 'nimitz' },
      { type: 'cruiser', owner: 'player', col: 5, row: 5 },
      { type: 'commando', owner: 'player', col: 2, row: 2 },
      { type: 'assault_infantry', owner: 'player', col: 1, row: 6 },
      { type: 'submarine', owner: 'enemy', col: 7, row: 3, generalId: 'donitz' },
      { type: 'battleship', owner: 'enemy', col: 10, row: 2 },
      { type: 'cruiser', owner: 'enemy', col: 9, row: 5 },
      { type: 'destroyer', owner: 'enemy', col: 8, row: 4 },
      { type: 'infantry', owner: 'enemy', col: 12, row: 0 },
      { type: 'artillery', owner: 'enemy', col: 8, row: 7 },
    ],
  },
  {
    id: 'tobruk_drought_1941',
    year: '1941',
    theaterRegion: 'Mediterráneo y África',
    title: 'Sol del Sahara: Operación Crusader',
    subtitle: 'Duelo de blindados y artillería bajo sequía extrema en Cirenaica',
    playerNation: 'Fuerza del Desierto',
    enemyNation: 'Cuerpo Blindado Ítalo-Alemán',
    playerFlagHex: '#10b981',
    enemyFlagHex: '#f59e0b',
    maxTurns: 20,
    cols: 14,
    rows: 9,
    difficultyLabel: 'Clima Sequía',
    initialWeather: 'drought',
    weatherSchedule: ['drought', 'drought', 'drought', 'clear', 'drought'],
    tacticalChallenge: {
      title: 'Reto Táctico: Fuego en el Desierto',
      description: 'La sequía agota a la infantería (-1 MOV, -15% ATQ), pero potencia la artillería (+15% ATQ) y aviación (+15%). Domina las dunas con cañones y tanques.',
      bonusLabel: 'Tormenta de Arena y Fuego',
    },
    briefingDialog: [
      {
        speaker: 'Mariscal Montgomery',
        role: 'Comandante del Desierto',
        generalId: 'montgomery',
        text: 'El calor del Sahara supera los 48 grados. Nuestra infantería marchará más lento, pero el aire cristalino otorga +15% de puntería a nuestra artillería y aviación.',
      },
      {
        speaker: 'Gral. Slim',
        role: 'Brigada Motorizada',
        generalId: 'slim',
        text: 'Asegura los pozos petroleros del desierto para alimentar los blindados y romper el sitio sobre Tobruk y Bardia.',
      },
    ],
    briefing:
      'Libera el corredor de Cirenaica bajo sequía implacable aprovechando la superioridad de artillería, aviación y blindados hasta capturar Derna y Bengasi.',
    startPlayerRes: { gold: 255, industry: 105, oil: 85, tech: 38 },
    startEnemyRes: { gold: 235, industry: 95, oil: 80, tech: 34 },
    terrainRows: [
      '~~~~~~~..~~~~~',
      '~~~~~~~~~~~~~~',
      '~C~~..~~~~..~~',
      '~d..dC..~~.dC.',
      'dd.C.ddC.dd..d',
      'dddddddddddddd',
      'ddd^^dddddd^dd',
      'ddddd..ddddddd',
      'dd^^^ddddddddd',
    ],
    cities: [
      {
        id: 'mersa_matruh',
        name: 'Mersa Matruh',
        col: 12,
        row: 3,
        owner: 'player',
        level: 3,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 66,
        indPerTurn: 28,
        techPerTurn: 10,
      },
      {
        id: 'sidi_barrani',
        name: 'Sidi Barrani',
        col: 9,
        row: 4,
        owner: 'player',
        level: 2,
        hasFactory: true,
        goldPerTurn: 48,
        indPerTurn: 20,
        techPerTurn: 6,
      },
      {
        id: 'bardia',
        name: 'Bardia',
        col: 7,
        row: 4,
        owner: 'enemy',
        level: 2,
        isObjective: true,
        hasFactory: true,
        goldPerTurn: 50,
        indPerTurn: 22,
        techPerTurn: 7,
      },
      {
        id: 'derna',
        name: 'Derna',
        col: 5,
        row: 3,
        owner: 'enemy',
        level: 2,
        isObjective: true,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 54,
        indPerTurn: 24,
        techPerTurn: 8,
      },
      {
        id: 'benghazi_41',
        name: 'Bengasi',
        col: 1,
        row: 2,
        owner: 'enemy',
        level: 3,
        isObjective: true,
        hasAirfield: true,
        hasFactory: true,
        goldPerTurn: 68,
        indPerTurn: 28,
        techPerTurn: 10,
      },
      {
        id: 'agedabia',
        name: 'Agedabia',
        col: 3,
        row: 4,
        owner: 'enemy',
        level: 2,
        hasFactory: true,
        goldPerTurn: 46,
        indPerTurn: 20,
        techPerTurn: 6,
      },
    ],
    oilBases: [
      { id: 'oil_siwa', name: 'Oasis de Siwa', col: 11, row: 5, owner: 'player', level: 2, oilPerTurn: 24 },
      { id: 'oil_jalu', name: 'Pozos de Jalu', col: 6, row: 6, owner: 'neutral', level: 2, oilPerTurn: 24 },
      { id: 'oil_sirte_41', name: 'Refinería de Sirte', col: 2, row: 5, owner: 'enemy', level: 2, oilPerTurn: 24 },
    ],
    ports: [
      { id: 'port_matruh', name: 'Puerto de Matruh', col: 11, row: 2, owner: 'player', level: 1 },
      { id: 'port_derna', name: 'Puerto de Derna', col: 6, row: 2, owner: 'enemy', level: 1 },
    ],
    units: [
      { type: 'heavy_tank', owner: 'player', col: 10, row: 4, generalId: 'montgomery' },
      { type: 'howitzer_155', owner: 'player', col: 10, row: 5, generalId: 'brooke' },
      { type: 'mech_infantry', owner: 'player', col: 9, row: 5, generalId: 'slim' },
      { type: 'tank', owner: 'player', col: 11, row: 4 },
      { type: 'cruiser', owner: 'player', col: 9, row: 1 },
      { type: 'heavy_tank', owner: 'enemy', col: 6, row: 4, generalId: 'rommel' },
      { type: 'tank', owner: 'enemy', col: 7, row: 5 },
      { type: 'artillery', owner: 'enemy', col: 5, row: 4 },
      { type: 'infantry', owner: 'enemy', col: 7, row: 4 },
      { type: 'tank_destroyer', owner: 'enemy', col: 3, row: 4 },
      { type: 'infantry', owner: 'enemy', col: 1, row: 2 },
    ],
  },
];

// =========================================================================
// HEX GEOMETRY & TACTICAL COMBAT HELPERS (Odd-R Pointy-Top Hex Grid)
// =========================================================================

export function hexKey(col: number, row: number): string {
  return `${col},${row}`;
}

export function offsetToCube(col: number, row: number): { x: number; y: number; z: number } {
  const x = col - ((row - (row & 1)) >> 1);
  const z = row;
  const y = -x - z;
  return { x, y, z };
}

export function hexDistance(c1: number, r1: number, c2: number, r2: number): number {
  const a = offsetToCube(c1, r1);
  const b = offsetToCube(c2, r2);
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.z - b.z));
}

export function getHexNeighbors(
  col: number,
  row: number,
  cols: number,
  rows: number
): Array<{ col: number; row: number }> {
  const isOdd = (row & 1) === 1;
  const dirs = isOdd
    ? [
        [1, 0],
        [1, -1],
        [0, -1],
        [-1, 0],
        [0, 1],
        [1, 1],
      ]
    : [
        [1, 0],
        [0, -1],
        [-1, -1],
        [-1, 0],
        [-1, 1],
        [0, 1],
      ];
  const res: Array<{ col: number; row: number }> = [];
  for (const [dc, dr] of dirs) {
    const nc = col + dc;
    const nr = row + dr;
    if (nc >= 0 && nc < cols && nr >= 0 && nr < rows) {
      res.push({ col: nc, row: nr });
    }
  }
  return res;
}

export function getTerrainMoveCost(
  terrain: WcTerrainType,
  domain: 'land' | 'sea',
  allowAmphibiousEmbark = true
): number {
  if (domain === 'sea') {
    return terrain === 'ocean' ? 1 : 99;
  }
  switch (terrain) {
    case 'ocean':
      return allowAmphibiousEmbark ? 1 : 99;
    case 'plain':
    case 'city':
    case 'desert':
      return 1;
    case 'forest':
      return 1.5;
    case 'mountain':
      return 2;
    default:
      return 1;
  }
}

export function getTerrainDefenseBonus(terrain: WcTerrainType): number {
  switch (terrain) {
    case 'city':
      return 0.25;
    case 'mountain':
      return 0.28;
    case 'forest':
      return 0.18;
    default:
      return 0;
  }
}

export function getTerrainLabel(terrain: WcTerrainType): string {
  switch (terrain) {
    case 'ocean':
      return 'Océano';
    case 'plain':
      return 'Llanura';
    case 'forest':
      return 'Bosque (+18% Def)';
    case 'mountain':
      return 'Montaña (+28% Def)';
    case 'desert':
      return 'Desierto';
    case 'city':
      return 'Ciudad (+25% Def)';
  }
}

export function getWeatherMoveDelta(
  weather: WcWeatherType | undefined,
  unitType: WcUnitType
): number {
  if (!weather || weather === 'clear') return 0;
  const cat = WC_UNITS[unitType].category;
  return WC_WEATHER[weather].moveDelta[cat] ?? 0;
}

export function getWeatherAttackMult(
  weather: WcWeatherType | undefined,
  unitType: WcUnitType
): number {
  if (!weather || weather === 'clear') return 1;
  const cat = WC_UNITS[unitType].category;
  return WC_WEATHER[weather].atkMult[cat] ?? 1;
}

export function getWeatherAirStrikeMult(weather: WcWeatherType | undefined): number {
  if (!weather || weather === 'clear') return 1;
  return WC_WEATHER[weather].airStrikeMult;
}

export function pickNextDynamicWeather(
  campaign: WcCampaignDef,
  turn: number
): { current: WcWeatherType; next: WcWeatherType } {
  const schedule = campaign.weatherSchedule;
  if (schedule && schedule.length > 0) {
    const idx = Math.floor((Math.max(1, turn) - 1) / 2) % schedule.length;
    const nextIdx = Math.floor(Math.max(1, turn) / 2) % schedule.length;
    return {
      current: schedule[idx],
      next: schedule[nextIdx],
    };
  }
  const worldCycle: WcWeatherType[] = ['clear', 'clear', 'storm', 'clear', 'blizzard', 'drought', 'clear'];
  const idx = Math.floor((Math.max(1, turn) - 1) / 2) % worldCycle.length;
  const nextIdx = Math.floor(Math.max(1, turn) / 2) % worldCycle.length;
  return {
    current: worldCycle[idx],
    next: worldCycle[nextIdx],
  };
}

export function getUnitEffectiveMove(
  unit: WcUnit,
  techBonuses?: WcTechBonuses,
  onOceanTransport = false,
  weather?: WcWeatherType
): number {
  const def = WC_UNITS[unit.type];
  let bonus = 0;
  if (unit.generalId) {
    const gen = WC_GENERALS[unit.generalId];
    if (doesGeneralMatchUnit(gen, unit.type)) {
      bonus += gen.moveBonus;
    } else if (gen.moveBonus >= 2) {
      bonus += 1;
    }
  }
  if (techBonuses) {
    if (isArmorUnit(unit.type)) {
      bonus += techBonuses.armorMoveBonus;
    }
    if (def.domain === 'sea' || onOceanTransport) {
      bonus += techBonuses.navalMoveBonus;
    }
  }
  bonus += getWeatherMoveDelta(weather, unit.type);
  return Math.max(1, def.move + bonus);
}

export function getUnitEffectiveAttack(
  unit: WcUnit,
  techBonuses?: WcTechBonuses,
  allUnits?: WcUnit[],
  fortifications?: WcFortification[],
  weather?: WcWeatherType
): number {
  const def = WC_UNITS[unit.type];
  let mult = 1;
  let ignoreWounded = false;
  if (unit.generalId) {
    const gen = WC_GENERALS[unit.generalId];
    const matches = doesGeneralMatchUnit(gen, unit.type);
    mult += matches ? gen.atkBonus : gen.atkBonus * 0.45;
    if (gen.ignoreWoundedPenalty) ignoreWounded = true;
  }
  if (unit.commanderBuffActive) {
    mult *= unit.generalId === 'konev' ? 1.35 : 1.3;
  } else if (allUnits) {
    // Adjacent friendly Guderian active Charge aura (+30% ATK this turn)
    const inspiredByGuderian = allUnits.some(
      (ally) =>
        ally.hp > 0 &&
        ally.id !== unit.id &&
        ally.generalId === 'guderian' &&
        ally.commanderBuffActive &&
        isFriendlyFaction(unit.owner, ally.owner) &&
        hexDistance(unit.col, unit.row, ally.col, ally.row) <= 1
    );
    if (inspiredByGuderian) {
      mult *= 1.3;
    }
  }
  if (fortifications) {
    const hasRadarAura = fortifications.some(
      (f) =>
        f.hp > 0 &&
        f.type === 'radar_station' &&
        isFriendlyFaction(unit.owner, f.owner) &&
        hexDistance(unit.col, unit.row, f.col, f.row) <= (WC_FORTIFICATIONS.radar_station.auraRange ?? 2)
    );
    if (hasRadarAura) {
      mult *= 1.18;
    }
  }
  if (techBonuses) {
    if (isInfantryUnit(unit.type)) mult *= techBonuses.infantryAtkMult;
    else if (isArmorUnit(unit.type)) mult *= techBonuses.armorAtkMult;
    else if (isArtilleryUnit(unit.type)) mult *= techBonuses.artilleryAtkMult;
    else if (def.domain === 'sea') mult *= techBonuses.navalAtkMult;
  }
  mult *= getWeatherAttackMult(weather, unit.type);
  // Wounded units deal slightly less damage (authentic WC3 combat feel, min 55%), unless commander has Iron Morale
  const hpFactor = ignoreWounded ? 1 : 0.55 + 0.45 * (unit.hp / Math.max(1, unit.maxHp));
  return def.attack * mult * hpFactor;
}

const EVEN_ROW_NEIGHBORS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [-1, 0],
  [0, -1],
  [-1, -1],
  [0, 1],
  [-1, 1],
];

const ODD_ROW_NEIGHBORS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [-1, 0],
  [1, -1],
  [0, -1],
  [1, 1],
  [0, 1],
];

export function computeReachableHexes(
  unit: WcUnit,
  tiles: WcTile[][],
  units: WcUnit[],
  cities: WcCity[],
  allowAmphibiousEmbark = true,
  techBonuses?: WcTechBonuses,
  fortifications?: WcFortification[],
  weather?: WcWeatherType
): Set<string> {
  const rows = tiles.length;
  const cols = tiles[0]?.length ?? 0;
  const def = WC_UNITS[unit.type];
  const onOceanTransport = def.domain === 'land' && tiles[unit.row]?.[unit.col]?.terrain === 'ocean';
  const maxMove =
    getUnitEffectiveMove(unit, techBonuses, onOceanTransport, weather) + (onOceanTransport ? 1 : 0);

  // Build O(1) numeric-key spatial lookup maps once per call (eliminates hundreds of O(N) .find() scans!)
  const unitMap = new Map<number, WcUnit>();
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    if (u.hp > 0) unitMap.set((u.row << 10) | u.col, u);
  }
  const cityMap = new Map<number, WcCity>();
  for (let i = 0; i < cities.length; i++) {
    const ct = cities[i];
    cityMap.set((ct.row << 10) | ct.col, ct);
  }
  const fortMap = new Map<number, WcFortification>();
  if (fortifications && fortifications.length > 0) {
    for (let i = 0; i < fortifications.length; i++) {
      const f = fortifications[i];
      if (f.hp > 0) fortMap.set((f.row << 10) | f.col, f);
    }
  }

  const visited = new Map<number, number>();
  const reachable = new Set<string>();
  const qCol: number[] = [unit.col];
  const qRow: number[] = [unit.row];
  const qCost: number[] = [0];
  visited.set((unit.row << 10) | unit.col, 0);

  while (qCost.length > 0) {
    // O(Q) min-extract without full Array.sort() allocation
    let minIdx = 0;
    let minCost = qCost[0];
    for (let i = 1; i < qCost.length; i++) {
      if (qCost[i] < minCost) {
        minCost = qCost[i];
        minIdx = i;
      }
    }
    const lastIdx = qCost.length - 1;
    const curCol = qCol[minIdx];
    const curRow = qRow[minIdx];
    const curCost = qCost[minIdx];
    if (minIdx !== lastIdx) {
      qCol[minIdx] = qCol[lastIdx];
      qRow[minIdx] = qRow[lastIdx];
      qCost[minIdx] = qCost[lastIdx];
    }
    qCol.pop();
    qRow.pop();
    qCost.pop();

    const offsets = (curRow & 1) === 1 ? ODD_ROW_NEIGHBORS : EVEN_ROW_NEIGHBORS;
    for (let d = 0; d < 6; d++) {
      const nc = curCol + offsets[d][0];
      const nr = curRow + offsets[d][1];
      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;

      const tile = tiles[nr][nc];
      // Land units (infantry, armor, artillery) can embark onto ocean and coastal ports (cost 1)
      const stepCost =
        def.domain === 'land' && tile.terrain === 'ocean' && tile.portId
          ? 1
          : getTerrainMoveCost(tile.terrain, def.domain, allowAmphibiousEmbark);
      if (stepCost >= 99) continue;

      const nKey = (nr << 10) | nc;
      if (unitMap.has(nKey)) continue; // cannot enter occupied hex

      // Intact hostile non-mine fortifications (Bunkers, Coastal Guns, AA Flak, Land Forts, Radars) block movement until destroyed
      const fort = fortMap.get(nKey);
      if (fort && areHostileFactions(unit.owner, fort.owner) && !WC_FORTIFICATIONS[fort.type].isMine) {
        continue;
      }

      // Cannot enter an allied or neutral city, or an enemy city while its defenses still stand
      const ct = cityMap.get(nKey);
      if (ct && ct.owner !== unit.owner) {
        if (!areHostileFactions(unit.owner, ct.owner)) continue;
        if (ct.hp > 0) continue;
      }

      const nextCost = curCost + stepCost;
      if (nextCost > maxMove + 0.01) continue;

      const prev = visited.get(nKey);
      if (prev === undefined || nextCost < prev) {
        visited.set(nKey, nextCost);
        reachable.add(hexKey(nc, nr));

        const steppedOnEnemyMine =
          fort !== undefined &&
          areHostileFactions(unit.owner, fort.owner) &&
          WC_FORTIFICATIONS[fort.type].isMine;

        let adjEnemy = false;
        if (!steppedOnEnemyMine) {
          const adjOffsets = (nr & 1) === 1 ? ODD_ROW_NEIGHBORS : EVEN_ROW_NEIGHBORS;
          for (let ad = 0; ad < 6; ad++) {
            const ac = nc + adjOffsets[ad][0];
            const ar = nr + adjOffsets[ad][1];
            if (ac < 0 || ac >= cols || ar < 0 || ar >= rows) continue;
            const aKey = (ar << 10) | ac;
            const au = unitMap.get(aKey);
            if (au && areHostileFactions(unit.owner, au.owner)) {
              adjEnemy = true;
              break;
            }
            const af = fortMap.get(aKey);
            if (af && areHostileFactions(unit.owner, af.owner) && !WC_FORTIFICATIONS[af.type].isMine) {
              adjEnemy = true;
              break;
            }
          }
        }
        if (!adjEnemy && !steppedOnEnemyMine) {
          qCol.push(nc);
          qRow.push(nr);
          qCost.push(nextCost);
        }
      }
    }
  }

  return reachable;
}

export function computeMovementPath(
  unit: WcUnit,
  targetCol: number,
  targetRow: number,
  tiles: WcTile[][],
  units: WcUnit[],
  cities: WcCity[],
  allowAmphibiousEmbark = true,
  techBonuses?: WcTechBonuses,
  fortifications?: WcFortification[],
  weather?: WcWeatherType
): Array<{ col: number; row: number }> {
  const startNum = (unit.row << 10) | unit.col;
  const targetNum = (targetRow << 10) | targetCol;
  if (startNum === targetNum) {
    return [{ col: targetCol, row: targetRow }];
  }

  const rows = tiles.length;
  const cols = tiles[0]?.length ?? 0;
  const def = WC_UNITS[unit.type];
  const onOceanTransport = def.domain === 'land' && tiles[unit.row]?.[unit.col]?.terrain === 'ocean';
  const maxMove =
    getUnitEffectiveMove(unit, techBonuses, onOceanTransport, weather) + (onOceanTransport ? 1 : 0);

  const unitMap = new Map<number, WcUnit>();
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    if (u.hp > 0 && u.id !== unit.id) unitMap.set((u.row << 10) | u.col, u);
  }
  const cityMap = new Map<number, WcCity>();
  for (let i = 0; i < cities.length; i++) {
    const ct = cities[i];
    cityMap.set((ct.row << 10) | ct.col, ct);
  }
  const fortMap = new Map<number, WcFortification>();
  if (fortifications && fortifications.length > 0) {
    for (let i = 0; i < fortifications.length; i++) {
      const f = fortifications[i];
      if (f.hp > 0) fortMap.set((f.row << 10) | f.col, f);
    }
  }

  const visited = new Map<number, number>();
  const parent = new Map<number, number>();
  const qCol: number[] = [unit.col];
  const qRow: number[] = [unit.row];
  const qCost: number[] = [0];
  visited.set(startNum, 0);

  while (qCost.length > 0) {
    let minIdx = 0;
    let minCost = qCost[0];
    for (let i = 1; i < qCost.length; i++) {
      if (qCost[i] < minCost) {
        minCost = qCost[i];
        minIdx = i;
      }
    }
    const lastIdx = qCost.length - 1;
    const curCol = qCol[minIdx];
    const curRow = qRow[minIdx];
    const curCost = qCost[minIdx];
    if (minIdx !== lastIdx) {
      qCol[minIdx] = qCol[lastIdx];
      qRow[minIdx] = qRow[lastIdx];
      qCost[minIdx] = qCost[lastIdx];
    }
    qCol.pop();
    qRow.pop();
    qCost.pop();

    const curNum = (curRow << 10) | curCol;
    if (curNum === targetNum) break;

    const offsets = (curRow & 1) === 1 ? ODD_ROW_NEIGHBORS : EVEN_ROW_NEIGHBORS;
    for (let d = 0; d < 6; d++) {
      const nc = curCol + offsets[d][0];
      const nr = curRow + offsets[d][1];
      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;

      const tile = tiles[nr][nc];
      const stepCost =
        def.domain === 'land' && tile.terrain === 'ocean' && tile.portId
          ? 1
          : getTerrainMoveCost(tile.terrain, def.domain, allowAmphibiousEmbark);
      if (stepCost >= 99) continue;

      const nKey = (nr << 10) | nc;
      if (unitMap.has(nKey)) continue;

      const fort = fortMap.get(nKey);
      if (fort && areHostileFactions(unit.owner, fort.owner) && !WC_FORTIFICATIONS[fort.type].isMine) {
        continue;
      }

      const ct = cityMap.get(nKey);
      if (ct && ct.owner !== unit.owner) {
        if (!areHostileFactions(unit.owner, ct.owner)) continue;
        if (ct.hp > 0) continue;
      }

      const nextCost = curCost + stepCost;
      if (nextCost > maxMove + 0.01) continue;

      const prev = visited.get(nKey);
      if (prev === undefined || nextCost < prev) {
        visited.set(nKey, nextCost);
        parent.set(nKey, curNum);

        const steppedOnEnemyMine =
          fort !== undefined &&
          areHostileFactions(unit.owner, fort.owner) &&
          WC_FORTIFICATIONS[fort.type].isMine;

        let adjEnemy = false;
        if (!steppedOnEnemyMine) {
          const adjOffsets = (nr & 1) === 1 ? ODD_ROW_NEIGHBORS : EVEN_ROW_NEIGHBORS;
          for (let ad = 0; ad < 6; ad++) {
            const ac = nc + adjOffsets[ad][0];
            const ar = nr + adjOffsets[ad][1];
            if (ac < 0 || ac >= cols || ar < 0 || ar >= rows) continue;
            const aKey = (ar << 10) | ac;
            const au = unitMap.get(aKey);
            if (au && areHostileFactions(unit.owner, au.owner)) {
              adjEnemy = true;
              break;
            }
            const af = fortMap.get(aKey);
            if (af && areHostileFactions(unit.owner, af.owner) && !WC_FORTIFICATIONS[af.type].isMine) {
              adjEnemy = true;
              break;
            }
          }
        }
        if (!adjEnemy && !steppedOnEnemyMine) {
          qCol.push(nc);
          qRow.push(nr);
          qCost.push(nextCost);
        }
      }
    }
  }

  if (!parent.has(targetNum)) {
    return [{ col: targetCol, row: targetRow }];
  }

  const path: Array<{ col: number; row: number }> = [];
  let cur: number | undefined = targetNum;
  let guard = 0;
  while (cur !== undefined && guard < 32) {
    path.push({ col: cur & 1023, row: cur >> 10 });
    if (cur === startNum) break;
    cur = parent.get(cur);
    guard++;
  }
  path.reverse();
  return path;
}

export function estimateCombatDamage(
  attacker: WcUnit,
  defenderUnit: WcUnit | null,
  defenderCity: WcCity | null,
  defenderTerrain: WcTerrainType,
  flankingAllies = 0,
  attackerTerrain?: WcTerrainType,
  attackerTech?: WcTechBonuses,
  defenderTech?: WcTechBonuses,
  allUnits?: WcUnit[],
  defenderFort?: WcFortification | null,
  allFortifications?: WcFortification[],
  weather?: WcWeatherType
): { dmgToDefender: number; dmgToCity: number; dmgToFort: number; counterDamage: number } {
  const atkDef = WC_UNITS[attacker.type];
  const atkGen = attacker.generalId ? WC_GENERALS[attacker.generalId] : null;
  const atkGenMatches = atkGen ? doesGeneralMatchUnit(atkGen, attacker.type) : false;
  const atkEmbarkedPenalty =
    atkDef.domain === 'land' && attackerTerrain === 'ocean' ? 0.72 : 1;
  const rawAtk =
    getUnitEffectiveAttack(attacker, attackerTech, allUnits, allFortifications, weather) *
    atkEmbarkedPenalty;
  const flankBonus = 1 + Math.min(0.3, flankingAllies * 0.12);
  const terrainMit = 1 - getTerrainDefenseBonus(defenderTerrain);
  const cityBombardMult =
    (attackerTech?.cityBombardMult ?? 1) *
    (atkGen?.cityBombardBonus && atkGenMatches ? atkGen.cityBombardBonus : 1);

  let dmgToDefender = 0;
  let dmgToCity = 0;
  let dmgToFort = 0;
  let counterDamage = 0;

  const fortDef =
    defenderFort && defenderFort.hp > 0 ? WC_FORTIFICATIONS[defenderFort.type] : null;
  const garrisonMit =
    fortDef && !fortDef.isMine ? fortDef.garrisonDmgTakenMult : 1;

  if (defenderUnit) {
    const defStats = WC_UNITS[defenderUnit.type];
    const defGen = defenderUnit.generalId ? WC_GENERALS[defenderUnit.generalId] : null;
    const defGenMatches = defGen ? doesGeneralMatchUnit(defGen, defenderUnit.type) : false;
    const defEmbarkedVuln =
      defStats.domain === 'land' && defenderTerrain === 'ocean' ? 1.25 : 1;
    const armorMit = 1 - Math.min(0.4, defStats.defense / 120);
    const armorTechMit =
      defenderTech && isArmorUnit(defenderUnit.type)
        ? defenderTech.armorDmgTakenMult
        : 1;
    const roleMatchMult =
      (isArmorUnit(defenderUnit.type)
        ? (atkDef.antiArmorBonus ?? 1) * (atkGen?.antiArmorBonus ?? 1)
        : 1) *
      (isInfantryUnit(defenderUnit.type)
        ? (atkDef.antiInfantryBonus ?? 1) * (atkGen?.antiInfantryBonus ?? 1)
        : 1);
    const fortifyMit = defenderUnit.fortified ? defenderTech?.fortifyDmgTakenMult ?? 0.75 : 1;
    const defCommanderMit =
      defGen?.dmgTakenMult && (defGen.specialty === 'all' || defGenMatches)
        ? defGen.dmgTakenMult
        : 1;
    // Adjacent friendly Montgomery defensive bastion aura (-12% damage taken)
    let allyAuraMit = 1;
    if (allUnits) {
      for (const ally of allUnits) {
        if (
          ally.hp <= 0 ||
          ally.id === defenderUnit.id ||
          !ally.generalId ||
          !isFriendlyFaction(defenderUnit.owner, ally.owner)
        ) {
          continue;
        }
        const ag = WC_GENERALS[ally.generalId];
        if (
          ag.allyAuraDmgTakenMult &&
          hexDistance(defenderUnit.col, defenderUnit.row, ally.col, ally.row) <= 1
        ) {
          allyAuraMit = Math.min(allyAuraMit, ag.allyAuraDmgTakenMult);
        }
      }
    }

    dmgToDefender = Math.max(
      9,
      Math.round(
        rawAtk *
          roleMatchMult *
          flankBonus *
          terrainMit *
          armorMit *
          armorTechMit *
          fortifyMit *
          garrisonMit *
          defCommanderMit *
          allyAuraMit *
          defEmbarkedVuln
      )
    );
    if (defenderCity && areHostileFactions(attacker.owner, defenderCity.owner)) {
      dmgToCity = Math.round(dmgToDefender * 0.55 * (atkDef.cityBonus ?? 1) * cityBombardMult);
    }
    if (defenderFort && defenderFort.hp > 0 && areHostileFactions(attacker.owner, defenderFort.owner)) {
      dmgToFort = Math.max(
        10,
        Math.round(dmgToDefender * 0.65 * (atkDef.cityBonus ?? 1) * cityBombardMult)
      );
    }

    // Counterattack if defender survives, is within effective range, and attacker does not suppress counterfire
    const dist = hexDistance(attacker.col, attacker.row, defenderUnit.col, defenderUnit.row);
    const suppressesCounter =
      Boolean(atkDef.noCounterattack) || Boolean(atkGen?.suppressesCounterattack && atkGenMatches);
    if (
      !suppressesCounter &&
      defenderUnit.hp - dmgToDefender > 0 &&
      dist <= getUnitEffectiveRange(defenderUnit, allFortifications)
    ) {
      const defRaw = getUnitEffectiveAttack(
        {
          ...defenderUnit,
          hp: defenderUnit.hp - dmgToDefender,
        },
        defenderTech,
        allUnits,
        allFortifications,
        weather
      );
      const atkArmorMit = 1 - Math.min(0.38, atkDef.defense / 120);
      const atkArmorTechMit =
        attackerTech && isArmorUnit(attacker.type)
          ? attackerTech.armorDmgTakenMult
          : 1;
      const atkCommanderCounterMit =
        (atkGen?.counterDmgMult ?? 1) *
        (atkGen?.dmgTakenMult && (atkGen.specialty === 'all' || atkGenMatches)
          ? atkGen.dmgTakenMult
          : 1);
      counterDamage = Math.max(
        5,
        Math.round(defRaw * 0.52 * atkArmorMit * atkArmorTechMit * atkCommanderCounterMit)
      );
    }
  } else if (
    defenderFort &&
    defenderFort.hp > 0 &&
    areHostileFactions(attacker.owner, defenderFort.owner)
  ) {
    const fDef = WC_FORTIFICATIONS[defenderFort.type];
    const fortArmorMit = 1 - Math.min(0.35, fDef.defense / 130);
    dmgToFort = Math.max(
      16,
      Math.round(rawAtk * (atkDef.cityBonus ?? 1) * 1.15 * cityBombardMult * fortArmorMit)
    );
    if (defenderCity && areHostileFactions(attacker.owner, defenderCity.owner)) {
      dmgToCity = Math.round(dmgToFort * 0.5);
    }
    const dist = hexDistance(attacker.col, attacker.row, defenderFort.col, defenderFort.row);
    const suppressesCounter =
      Boolean(atkDef.noCounterattack) || Boolean(atkGen?.suppressesCounterattack && atkGenMatches);
    if (
      !suppressesCounter &&
      defenderFort.hp - dmgToFort > 0 &&
      fDef.attack > 0 &&
      dist <= fDef.range
    ) {
      const atkCommanderCounterMit = atkGen?.counterDmgMult ?? 1;
      const isSeaTarget = atkDef.domain === 'sea' || attackerTerrain === 'ocean';
      const roleMult =
        (isSeaTarget ? fDef.antiNavalBonus ?? 1 : 1) *
        (isArmorUnit(attacker.type) ? fDef.antiArmorBonus ?? 1 : 1) *
        (isInfantryUnit(attacker.type) ? fDef.antiInfantryBonus ?? 1 : 1);
      counterDamage = Math.max(
        6,
        Math.round(fDef.attack * 0.55 * roleMult * atkCommanderCounterMit)
      );
    }
  } else if (defenderCity && areHostileFactions(attacker.owner, defenderCity.owner)) {
    dmgToCity = Math.max(
      16,
      Math.round(rawAtk * (atkDef.cityBonus ?? 1) * 1.1 * cityBombardMult)
    );
    const suppressesCounter =
      Boolean(atkDef.noCounterattack) || Boolean(atkGen?.suppressesCounterattack && atkGenMatches);
    if (!suppressesCounter && defenderCity.hp - dmgToCity > 0) {
      const atkCommanderCounterMit = atkGen?.counterDmgMult ?? 1;
      counterDamage = Math.max(4, Math.round(defenderCity.level * 7 * atkCommanderCounterMit));
    }
  }

  return { dmgToDefender, dmgToCity, dmgToFort, counterDamage };
}

export function estimateFortificationFireDamage(
  fort: WcFortification,
  targetUnit: WcUnit | null,
  targetCity: WcCity | null,
  targetFort: WcFortification | null,
  targetTerrain: WcTerrainType
): { dmgToUnit: number; dmgToCity: number; dmgToFort: number } {
  const fDef = WC_FORTIFICATIONS[fort.type];
  if (fDef.attack <= 0 || fort.hp <= 0) {
    return { dmgToUnit: 0, dmgToCity: 0, dmgToFort: 0 };
  }
  const hpFactor = 0.65 + 0.35 * (fort.hp / Math.max(1, fort.maxHp));
  const rawAtk = fDef.attack * hpFactor;
  let dmgToUnit = 0;
  let dmgToCity = 0;
  let dmgToFort = 0;

  if (targetUnit) {
    const tStats = WC_UNITS[targetUnit.type];
    const isSeaTarget = tStats.domain === 'sea' || targetTerrain === 'ocean';
    const roleMult =
      (isSeaTarget ? fDef.antiNavalBonus ?? 1 : 1) *
      (isArmorUnit(targetUnit.type) ? fDef.antiArmorBonus ?? 1 : 1) *
      (isInfantryUnit(targetUnit.type) ? fDef.antiInfantryBonus ?? 1 : 1);
    const armorMit = 1 - Math.min(0.36, tStats.defense / 125);
    const terrainMit = 1 - getTerrainDefenseBonus(targetTerrain) * 0.7;
    dmgToUnit = Math.max(12, Math.round(rawAtk * roleMult * armorMit * terrainMit));
    if (targetCity && areHostileFactions(fort.owner, targetCity.owner)) {
      dmgToCity = Math.round(dmgToUnit * 0.45);
    }
  } else if (targetFort && areHostileFactions(fort.owner, targetFort.owner)) {
    dmgToFort = Math.max(14, Math.round(rawAtk * 0.9));
  } else if (targetCity && areHostileFactions(fort.owner, targetCity.owner)) {
    dmgToCity = Math.max(14, Math.round(rawAtk * 0.85));
  }

  return { dmgToUnit, dmgToCity, dmgToFort };
}

function getHistoricalCampaignFortifications(
  campaignId: WcCampaignId
): Array<Omit<WcFortification, 'hp' | 'maxHp'>> {
  switch (campaignId) {
    case 'europe_1939':
      return [
        // Línea Maginot & Defensa del Canal (Aliados)
        { id: 'fort_eu_maginot_1', type: 'land_fort', name: 'Fuerte de la Línea Maginot', col: 6, row: 4, owner: 'player' },
        { id: 'fort_eu_maginot_2', type: 'bunker', name: 'Búnker de Alsacia', col: 6, row: 5, owner: 'player' },
        { id: 'fort_eu_dover', type: 'coastal_gun', name: 'Batería Costera de Dover', col: 3, row: 2, owner: 'player' },
        { id: 'fort_eu_london_aa', type: 'aa_gun', name: 'Defensa AA de Londres', col: 2, row: 2, owner: 'player' },
        { id: 'fort_eu_chain_home', type: 'radar_station', name: 'Radar Chain Home', col: 1, row: 1, owner: 'player' },
        // Línea Sigfrido & Muro Occidental (Eje)
        { id: 'fort_eu_siegfried_1', type: 'land_fort', name: 'Bastión Línea Sigfrido', col: 9, row: 4, owner: 'enemy' },
        { id: 'fort_eu_siegfried_2', type: 'bunker', name: 'Búnker del Rin', col: 8, row: 3, owner: 'enemy' },
        { id: 'fort_eu_mine_ardennes', type: 'landmine', name: 'Campo de Minas del Mosa', col: 7, row: 3, owner: 'enemy' },
        { id: 'fort_eu_flak_ruhr', type: 'aa_gun', name: 'Torre Flak del Ruhr', col: 11, row: 3, owner: 'enemy' },
        { id: 'fort_eu_coastal_nl', type: 'coastal_gun', name: 'Batería del Mar del Norte', col: 8, row: 1, owner: 'enemy' },
      ];
    case 'pacific_1942':
      return [
        // Defensas Aliadas en Midway y Pearl Harbor
        { id: 'fort_pac_midway_coastal', type: 'coastal_gun', name: 'Batería Costera de Midway', col: 6, row: 1, owner: 'player' },
        { id: 'fort_pac_pearl_radar', type: 'radar_station', name: 'Radar de Opana Point', col: 13, row: 1, owner: 'player' },
        { id: 'fort_pac_moresby_aa', type: 'aa_gun', name: 'Batería AA de Port Moresby', col: 11, row: 6, owner: 'player' },
        // Bastiones Insulares Imperiales (Truk, Rabaul, Iwo Jima, Guadalcanal)
        { id: 'fort_pac_truk_coastal', type: 'coastal_gun', name: 'Cañón Naval de Truk', col: 6, row: 4, owner: 'enemy' },
        { id: 'fort_pac_rabaul_fort', type: 'land_fort', name: 'Fortaleza de Rabaul', col: 3, row: 6, owner: 'enemy' },
        { id: 'fort_pac_guadal_bunker', type: 'bunker', name: 'Búnker de Guadalcanal', col: 7, row: 6, owner: 'enemy' },
        { id: 'fort_pac_iwo_coastal', type: 'coastal_gun', name: 'Casamata del Monte Suribachi', col: 2, row: 1, owner: 'enemy' },
        { id: 'fort_pac_mine_solomon', type: 'landmine', name: 'Minas Navales de Salomón', col: 8, row: 4, owner: 'enemy' },
      ];
    case 'africa_1942':
      return [
        // Línea Defensiva Británica en El Alamein
        { id: 'fort_af_alamein_bunker', type: 'bunker', name: 'Búnker de El Alamein', col: 9, row: 6, owner: 'player' },
        { id: 'fort_af_alex_aa', type: 'aa_gun', name: 'Defensa AA de Alejandría', col: 12, row: 4, owner: 'player' },
        { id: 'fort_af_mine_allied', type: 'landmine', name: 'Minas de Ruweisat', col: 8, row: 5, owner: 'player' },
        // "Jardines del Diablo" de Rommel y Fortaleza de Tobruk
        { id: 'fort_af_devil_mine_1', type: 'landmine', name: 'Jardines del Diablo (Norte)', col: 8, row: 4, owner: 'enemy' },
        { id: 'fort_af_devil_mine_2', type: 'landmine', name: 'Jardines del Diablo (Sur)', col: 7, row: 5, owner: 'enemy' },
        { id: 'fort_af_tobruk_fort', type: 'land_fort', name: 'Perímetro Fortificado de Tobruk', col: 5, row: 5, owner: 'enemy' },
        { id: 'fort_af_flak_88', type: 'aa_gun', name: 'Batería Flak 88mm del Afrika Korps', col: 4, row: 5, owner: 'enemy' },
        { id: 'fort_af_tripoli_coastal', type: 'coastal_gun', name: 'Cañón Costero de Trípoli', col: 1, row: 3, owner: 'enemy' },
      ];
    case 'eastern_1943':
      return [
        // Cinturones Defensivos Soviéticos del Saliente de Kursk
        { id: 'fort_east_kursk_fort', type: 'land_fort', name: 'Reducto Antitanque de Kursk', col: 6, row: 3, owner: 'player' },
        { id: 'fort_east_kursk_bunker', type: 'bunker', name: 'Búnker de Ponyri', col: 6, row: 2, owner: 'player' },
        { id: 'fort_east_kursk_mine_1', type: 'landmine', name: 'Campo de Minas de Prokhorovka', col: 5, row: 3, owner: 'player' },
        { id: 'fort_east_kursk_mine_2', type: 'landmine', name: 'Campo de Minas de Oboyan', col: 6, row: 4, owner: 'player' },
        { id: 'fort_east_moscow_aa', type: 'aa_gun', name: 'Anillo AA de Moscú', col: 10, row: 1, owner: 'player' },
        // Línea Panther-Wotan del Eje
        { id: 'fort_east_kiev_fort', type: 'land_fort', name: 'Bastión del Dniéper (Kiev)', col: 2, row: 5, owner: 'enemy' },
        { id: 'fort_east_minsk_bunker', type: 'bunker', name: 'Casamata de Minsk', col: 2, row: 1, owner: 'enemy' },
        { id: 'fort_east_warsaw_aa', type: 'aa_gun', name: 'Batería Flak de Varsovia', col: 1, row: 2, owner: 'enemy' },
      ];
    case 'italy_1943':
      return [
        // Cabeza de playa Aliada
        { id: 'fort_it_palermo_radar', type: 'radar_station', name: 'Radar Naval de Sicilia', col: 6, row: 7, owner: 'player' },
        // Línea Gustav y Monte Cassino
        { id: 'fort_it_cassino', type: 'land_fort', name: 'Fortaleza de Monte Cassino', col: 8, row: 3, owner: 'enemy' },
        { id: 'fort_it_gustav_bunker', type: 'bunker', name: 'Búnker de la Línea Gustav', col: 9, row: 3, owner: 'enemy' },
        { id: 'fort_it_anzio_coastal', type: 'coastal_gun', name: 'Cañón Costero de Anzio', col: 5, row: 2, owner: 'enemy' },
        { id: 'fort_it_naples_mine', type: 'landmine', name: 'Campo de Minas de Salerno', col: 8, row: 6, owner: 'enemy' },
        { id: 'fort_it_rome_aa', type: 'aa_gun', name: 'Defensa AA de Roma', col: 6, row: 1, owner: 'enemy' },
      ];
    case 'normandy_1944':
      return [
        // Radar y Apoyo Costero Aliado en Inglaterra
        { id: 'fort_norm_dover_gun', type: 'coastal_gun', name: 'Cañones de Dover', col: 7, row: 0, owner: 'player' },
        { id: 'fort_norm_uk_radar', type: 'radar_station', name: 'Radar SHAEF de Portsmouth', col: 6, row: 0, owner: 'player' },
        // El Muro Atlántico (Atlantikwall)
        { id: 'fort_norm_omaha_gun', type: 'coastal_gun', name: 'Batería de Pointe du Hoc', col: 5, row: 4, owner: 'enemy' },
        { id: 'fort_norm_cherbourg_gun', type: 'coastal_gun', name: 'Cañón Costero de Cherburgo', col: 1, row: 4, owner: 'enemy' },
        { id: 'fort_norm_calais_gun', type: 'coastal_gun', name: 'Batería Todt (Paso de Calais)', col: 11, row: 4, owner: 'enemy' },
        { id: 'fort_norm_bunker_caen', type: 'bunker', name: 'Casamata del Muro Atlántico', col: 7, row: 5, owner: 'enemy' },
        { id: 'fort_norm_mine_channel', type: 'landmine', name: 'Minas Navales del Canal', col: 6, row: 4, owner: 'enemy' },
        { id: 'fort_norm_mine_beach', type: 'landmine', name: 'Obstáculos Rommel de Playa', col: 3, row: 4, owner: 'enemy' },
        { id: 'fort_norm_flak_paris', type: 'aa_gun', name: 'Batería Flak del Sena', col: 11, row: 6, owner: 'enemy' },
        { id: 'fort_norm_paris_fort', type: 'land_fort', name: 'Fortaleza de Defensa de París', col: 10, row: 7, owner: 'enemy' },
      ];
    case 'ardenas_1944':
      return [
        // Perímetro Defensivo de Bastogne y el Mosa
        { id: 'fort_ard_bastogne_bunker', type: 'bunker', name: 'Perímetro 101ª Aerotransportada', col: 6, row: 4, owner: 'player' },
        { id: 'fort_ard_meuse_fort', type: 'land_fort', name: 'Fuerte de Lieja', col: 2, row: 2, owner: 'player' },
        { id: 'fort_ard_verdun_aa', type: 'aa_gun', name: 'Batería AA de Verdún', col: 2, row: 6, owner: 'player' },
        // Línea Sigfrido (Westwall) en la frontera alemana
        { id: 'fort_ard_westwall_1', type: 'land_fort', name: 'Fortaleza Westwall (Coblenza)', col: 11, row: 3, owner: 'enemy' },
        { id: 'fort_ard_westwall_2', type: 'bunker', name: 'Dientes de Dragón de Tréveris', col: 9, row: 4, owner: 'enemy' },
        { id: 'fort_ard_flak_rhine', type: 'aa_gun', name: 'Batería Flak 88 del Rin', col: 11, row: 2, owner: 'enemy' },
        { id: 'fort_ard_mine_eifel', type: 'landmine', name: 'Minas del Bosque de Eifel', col: 8, row: 5, owner: 'enemy' },
      ];
    case 'berlin_1945':
      return [
        // Puestos de mando y radar del Ejército Rojo en el Óder
        { id: 'fort_ber_oder_radar', type: 'radar_station', name: 'Puesto de Mando del Óder', col: 11, row: 3, owner: 'player' },
        // Fortificaciones de las Cumbres de Seelow y Torres Flak de Berlín
        { id: 'fort_ber_seelow_fort', type: 'land_fort', name: 'Bastión de Cumbres de Seelow', col: 8, row: 3, owner: 'enemy' },
        { id: 'fort_ber_seelow_bunker', type: 'bunker', name: 'Búnker del Río Óder', col: 8, row: 4, owner: 'enemy' },
        { id: 'fort_ber_mine_seelow_1', type: 'landmine', name: 'Campo de Minas del Óder (N)', col: 8, row: 2, owner: 'enemy' },
        { id: 'fort_ber_mine_seelow_2', type: 'landmine', name: 'Campo de Minas del Óder (S)', col: 8, row: 5, owner: 'enemy' },
        { id: 'fort_ber_zoo_flak', type: 'aa_gun', name: 'Torre Flak del Zoo de Berlín', col: 4, row: 3, owner: 'enemy' },
        { id: 'fort_ber_citadel', type: 'land_fort', name: 'Ciudadela del Reichstag', col: 3, row: 4, owner: 'enemy' },
        { id: 'fort_ber_coastal_baltic', type: 'coastal_gun', name: 'Batería Costera de Stettin', col: 7, row: 0, owner: 'enemy' },
      ];
    case 'korea_1950':
      return [
        // Perímetro de Pusan
        { id: 'fort_kor_pusan_bunker', type: 'bunker', name: 'Búnker del Río Nakdong', col: 8, row: 5, owner: 'player' },
        { id: 'fort_kor_pusan_aa', type: 'aa_gun', name: 'Batería AA de Pusan', col: 10, row: 7, owner: 'player' },
        { id: 'fort_kor_pusan_radar', type: 'radar_station', name: 'Radar del Comando ONU', col: 9, row: 8, owner: 'player' },
        // Defensas Costeras de Incheon, Paralelo 38 y Pionyang
        { id: 'fort_kor_incheon_coastal', type: 'coastal_gun', name: 'Batería de Isla Wolmido (Incheon)', col: 4, row: 4, owner: 'enemy' },
        { id: 'fort_kor_wonsan_coastal', type: 'coastal_gun', name: 'Batería Costera de Wonsan', col: 11, row: 1, owner: 'enemy' },
        { id: 'fort_kor_wonsan_mine', type: 'landmine', name: 'Minas Navales de Wonsan', col: 4, row: 3, owner: 'enemy' },
        { id: 'fort_kor_38_fort', type: 'land_fort', name: 'Bastión del Paralelo 38', col: 6, row: 3, owner: 'enemy' },
        { id: 'fort_kor_pyongyang_aa', type: 'aa_gun', name: 'Defensa AA de Pionyang', col: 6, row: 0, owner: 'enemy' },
      ];
    case 'stalingrad_1942':
      return [
        { id: 'fort_stal_mamayev', type: 'land_fort', name: 'Reducto de Mamáyev Kurgán', col: 11, row: 3, owner: 'player' },
        { id: 'fort_stal_pavlov', type: 'bunker', name: 'Casa de Pávlov', col: 11, row: 2, owner: 'player' },
        { id: 'fort_stal_mine_don', type: 'landmine', name: 'Minas del Don', col: 8, row: 4, owner: 'enemy' },
        { id: 'fort_stal_kalach_bunker', type: 'bunker', name: 'Búnker de Kalach', col: 5, row: 5, owner: 'enemy' },
        { id: 'fort_stal_kharkov_aa', type: 'aa_gun', name: 'Batería Flak de Járkov', col: 2, row: 1, owner: 'enemy' },
      ];
    case 'atlantic_storm_1943':
      return [
        { id: 'fort_atl_scapa_radar', type: 'radar_station', name: 'Radar Naval de Scapa', col: 2, row: 3, owner: 'player' },
        { id: 'fort_atl_bergen_coastal', type: 'coastal_gun', name: 'Batería Fiordo de Bergen', col: 11, row: 0, owner: 'enemy' },
        { id: 'fort_atl_kiel_aa', type: 'aa_gun', name: 'Torre Flak de Kiel', col: 12, row: 1, owner: 'enemy' },
        { id: 'fort_atl_brest_gun', type: 'coastal_gun', name: 'Batería Costera de Brest', col: 9, row: 7, owner: 'enemy' },
        { id: 'fort_atl_mine_north', type: 'landmine', name: 'Minas Marinas del Canal', col: 6, row: 3, owner: 'enemy' },
      ];
    case 'tobruk_drought_1941':
      return [
        { id: 'fort_tob_mine_1', type: 'landmine', name: 'Campo de Minas de Halfaya', col: 8, row: 4, owner: 'enemy' },
        { id: 'fort_tob_bardia', type: 'bunker', name: 'Búnker de Bardia', col: 6, row: 5, owner: 'enemy' },
        { id: 'fort_tob_derna', type: 'land_fort', name: 'Fortaleza de Derna', col: 4, row: 3, owner: 'enemy' },
        { id: 'fort_tob_aa', type: 'aa_gun', name: 'Flak 88 del Desierto', col: 3, row: 3, owner: 'enemy' },
      ];
    default:
      return [];
  }
}

export function buildCampaignState(
  campaign: WcCampaignDef,
  difficulty: WcDifficulty,
  unlockedGenerals?: ReadonlySet<WcGeneralId>
): {
  tiles: WcTile[][];
  cities: WcCity[];
  oilBases: WcOilBase[];
  ports: WcPort[];
  fortifications: WcFortification[];
  units: WcUnit[];
  playerRes: WcResources;
  enemyRes: WcResources;
} {
  const cities: WcCity[] = campaign.cities.map((c) => {
    const maxHp = c.level * 90 + (difficulty === 'veteran' && c.owner === 'enemy' ? 25 : 0);
    return {
      ...c,
      hp: maxHp,
      maxHp,
    };
  });

  const oilBases: WcOilBase[] = (campaign.oilBases ?? []).map((ob) => ({ ...ob }));
  const oilBaseByHex = new Map<string, WcOilBase>();
  for (const ob of oilBases) {
    oilBaseByHex.set(hexKey(ob.col, ob.row), ob);
  }

  const ports: WcPort[] = (campaign.ports ?? []).map((p) => ({ ...p }));
  const portByHex = new Map<string, WcPort>();
  for (const p of ports) {
    portByHex.set(hexKey(p.col, p.row), p);
  }

  const cityByHex = new Map<string, WcCity>();
  for (const ct of cities) {
    cityByHex.set(hexKey(ct.col, ct.row), ct);
  }

  const rawFortSpecs =
    campaign.fortifications && campaign.fortifications.length > 0
      ? campaign.fortifications
      : getHistoricalCampaignFortifications(campaign.id);
  const fortifications: WcFortification[] = [];
  const fortByHex = new Map<string, WcFortification>();
  for (const rf of rawFortSpecs) {
    const k = hexKey(rf.col, rf.row);
    if (fortByHex.has(k) || cityByHex.has(k) || oilBaseByHex.has(k) || portByHex.has(k)) {
      continue;
    }
    const fDef = WC_FORTIFICATIONS[rf.type];
    const vetBonus = difficulty === 'veteran' && rf.owner === 'enemy' && !fDef.isMine ? 25 : 0;
    const maxHp = fDef.maxHp + vetBonus;
    const fort: WcFortification = {
      ...rf,
      hp: maxHp,
      maxHp,
      hasAttacked: false,
    };
    fortifications.push(fort);
    fortByHex.set(k, fort);
  }

  const tiles: WcTile[][] = [];
  for (let r = 0; r < campaign.rows; r++) {
    const rowArr: WcTile[] = [];
    const str = campaign.terrainRows[r] ?? '';
    for (let c = 0; c < campaign.cols; c++) {
      const ch = str[c] ?? '.';
      let terrain: WcTerrainType = 'plain';
      if (ch === '~') terrain = 'ocean';
      else if (ch === 'f') terrain = 'forest';
      else if (ch === '^') terrain = 'mountain';
      else if (ch === 'd') terrain = 'desert';
      else if (ch === 'C') terrain = 'city';

      const k = hexKey(c, r);
      const city = cityByHex.get(k);
      const oilBase = oilBaseByHex.get(k);
      const port = portByHex.get(k);
      const fort = fortByHex.get(k);
      if (city) terrain = 'city';
      else if (oilBase && terrain === 'ocean') terrain = 'plain';
      else if (port) terrain = 'ocean';
      else if (fort && !WC_FORTIFICATIONS[fort.type].allowsCoastalOcean && terrain === 'ocean') {
        terrain = 'plain';
      }

      // Initial territorial ownership (explicit World Conquest country map or nearest city)
      let owner: WcFaction = 'neutral';
      let countryId: string | undefined;
      if (port) {
        owner = port.owner;
        countryId = port.countryId;
      } else if (campaign.tileCountryMap && terrain !== 'ocean') {
        countryId = city?.countryId ?? oilBase?.countryId ?? fort?.countryId ?? campaign.tileCountryMap[k];
        owner =
          city?.owner ??
          oilBase?.owner ??
          fort?.owner ??
          (countryId ? campaign.countryInitialOwner?.[countryId] : undefined) ??
          (countryId && countryId === campaign.playerCountryId ? 'player' : 'enemy');
      } else if (city) {
        owner = city.owner;
        countryId = city.countryId;
      } else if (oilBase) {
        owner = oilBase.owner;
        countryId = oilBase.countryId;
      } else if (fort && terrain !== 'ocean') {
        owner = fort.owner;
        countryId = fort.countryId;
      } else if (terrain !== 'ocean') {
        let bestDist = 999;
        let bestOwner: WcFaction = 'neutral';
        for (const ct of cities) {
          const d = hexDistance(c, r, ct.col, ct.row);
          if (d < bestDist) {
            bestDist = d;
            bestOwner = ct.owner;
          }
        }
        owner = bestOwner;
      }

      rowArr.push({
        col: c,
        row: r,
        terrain,
        owner,
        countryId,
        cityId: city?.id,
        oilBaseId: oilBase?.id,
        portId: port?.id,
        fortificationId: fort?.id,
      });
    }
    tiles.push(rowArr);
  }

  let uid = 1;
  const units: WcUnit[] = campaign.units.map((u) => {
    const def = WC_UNITS[u.type];
    const effectiveGeneralId =
      u.generalId && u.owner === 'player' && unlockedGenerals && !unlockedGenerals.has(u.generalId)
        ? undefined
        : u.generalId;
    const genBonusHp = effectiveGeneralId ? WC_GENERALS[effectiveGeneralId].hpBonus : 0;
    const vetBonus = difficulty === 'veteran' && u.owner === 'enemy' ? 20 : 0;
    const maxHp = def.maxHp + genBonusHp + vetBonus;
    return {
      id: `u_${uid++}`,
      type: u.type,
      owner: u.owner,
      countryId: u.countryId,
      col: u.col,
      row: u.row,
      hp: maxHp,
      maxHp,
      hasMoved: false,
      hasAttacked: false,
      generalId: effectiveGeneralId,
    };
  });

  return {
    tiles,
    cities,
    oilBases,
    ports,
    fortifications,
    units,
    playerRes: { ...campaign.startPlayerRes },
    enemyRes: {
      gold: campaign.startEnemyRes.gold + (difficulty === 'veteran' ? 60 : 0),
      industry: campaign.startEnemyRes.industry + (difficulty === 'veteran' ? 25 : 0),
      oil: campaign.startEnemyRes.oil + (difficulty === 'veteran' ? 25 : 0),
      tech: campaign.startEnemyRes.tech + (difficulty === 'veteran' ? 10 : 0),
    },
  };
}

const WC_STORAGE_KEY = 'neurovision_world_conqueror_v1';

const ALL_CAMPAIGN_IDS: WcCampaignId[] = [
  'europe_1939',
  'pacific_1942',
  'africa_1942',
  'eastern_1943',
  'italy_1943',
  'normandy_1944',
  'ardenas_1944',
  'berlin_1945',
  'korea_1950',
  'stalingrad_1942',
  'atlantic_storm_1943',
  'tobruk_drought_1941',
  'world_conquest',
];

function createEmptyStarsRecord(): Record<WcCampaignId, number> {
  return {
    europe_1939: 0,
    pacific_1942: 0,
    africa_1942: 0,
    eastern_1943: 0,
    italy_1943: 0,
    normandy_1944: 0,
    ardenas_1944: 0,
    berlin_1945: 0,
    korea_1950: 0,
    stalingrad_1942: 0,
    atlantic_storm_1943: 0,
    tobruk_drought_1941: 0,
    world_conquest: 0,
  };
}

export const WC_STARTING_MEDALS = 600;

export function loadWcRecord(): WcCampaignRecord {
  const baseStars = createEmptyStarsRecord();
  try {
    const raw = localStorage.getItem(WC_STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<WcCampaignRecord>;
      for (const id of ALL_CAMPAIGN_IDS) {
        baseStars[id] = p.stars?.[id] ?? 0;
      }
      const purchased = Array.isArray(p.purchasedGenerals)
        ? Array.from(new Set(p.purchasedGenerals.filter((gid): gid is WcGeneralId => gid in WC_GENERALS)))
        : [];
      return {
        stars: baseStars,
        bestTurns: p.bestTurns ?? {},
        totalCitiesCaptured: p.totalCitiesCaptured ?? 0,
        totalUnitsDestroyed: p.totalUnitsDestroyed ?? 0,
        worldConquestsWon: p.worldConquestsWon ?? 0,
        medals: typeof p.medals === 'number' && Number.isFinite(p.medals) ? Math.max(0, Math.round(p.medals)) : WC_STARTING_MEDALS,
        purchasedGenerals: purchased,
      };
    }
  } catch {
    // Ignore storage issues
  }
  return {
    stars: baseStars,
    bestTurns: {},
    totalCitiesCaptured: 0,
    totalUnitsDestroyed: 0,
    worldConquestsWon: 0,
    medals: WC_STARTING_MEDALS,
    purchasedGenerals: [],
  };
}

export function saveWcRecord(patch: Partial<WcCampaignRecord>): WcCampaignRecord {
  const cur = loadWcRecord();
  const nextStars = createEmptyStarsRecord();
  for (const id of ALL_CAMPAIGN_IDS) {
    nextStars[id] = Math.max(cur.stars[id] ?? 0, patch.stars?.[id] ?? 0);
  }
  const nextMedals =
    patch.medals !== undefined && Number.isFinite(patch.medals)
      ? Math.max(0, Math.round(patch.medals))
      : cur.medals ?? WC_STARTING_MEDALS;
  const nextPurchased =
    patch.purchasedGenerals !== undefined
      ? Array.from(new Set(patch.purchasedGenerals.filter((gid): gid is WcGeneralId => gid in WC_GENERALS)))
      : cur.purchasedGenerals ?? [];
  const next: WcCampaignRecord = {
    stars: nextStars,
    bestTurns: { ...cur.bestTurns, ...(patch.bestTurns ?? {}) },
    totalCitiesCaptured: Math.max(cur.totalCitiesCaptured, patch.totalCitiesCaptured ?? 0),
    totalUnitsDestroyed: Math.max(cur.totalUnitsDestroyed, patch.totalUnitsDestroyed ?? 0),
    worldConquestsWon: Math.max(cur.worldConquestsWon ?? 0, patch.worldConquestsWon ?? 0),
    medals: nextMedals,
    purchasedGenerals: nextPurchased,
  };
  try {
    localStorage.setItem(WC_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage issues
  }
  return next;
}

export function getGeneralPurchasePrice(generalId: WcGeneralId): number {
  const gen = WC_GENERALS[generalId];
  if (!gen) return 300;
  const tierBase: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 120,
    2: 240,
    3: 420,
    4: 720,
    5: 1250,
  };
  const goldMult: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 2,
    2: 3,
    3: 4,
    4: 5,
    5: 6,
  };
  const raw = tierBase[gen.stars] + gen.costGold * goldMult[gen.stars];
  return Math.round(raw / 10) * 10;
}

export function buyGeneralWithCurrency(generalId: WcGeneralId): {
  ok: boolean;
  record: WcCampaignRecord;
  price: number;
  reason?: 'already_unlocked' | 'insufficient_funds';
} {
  const cur = loadWcRecord();
  const price = getGeneralPurchasePrice(generalId);
  if (isGeneralUnlocked(generalId, cur)) {
    return { ok: false, record: cur, price, reason: 'already_unlocked' };
  }
  const balance = cur.medals ?? WC_STARTING_MEDALS;
  if (balance < price) {
    return { ok: false, record: cur, price, reason: 'insufficient_funds' };
  }
  const updated = saveWcRecord({
    medals: balance - price,
    purchasedGenerals: [...(cur.purchasedGenerals ?? []), generalId],
  });
  return { ok: true, record: updated, price };
}

export interface WcGeneralUnlockRule {
  kind: 'starter' | 'campaign' | 'theater_region' | 'milestone';
  campaignId?: WcCampaignId;
  theaterRegion?: WcTheaterRegion;
  minCities?: number;
  minKills?: number;
  minCampaigns?: number;
  minWorldConquests?: number;
}

/**
 * Unlock progression across all 70 commanders:
 * - 15 Starter generals (ready from Turn 1 across every branch and theater)
 * - 12 Campaign Theater generals + 3 Regional Mastery 5★ generals
 * - 40 Career Milestone generals unlocked via kills, city captures, campaign stars, or World Conquest victories
 */
export const WC_GENERAL_UNLOCK_RULES: Record<WcGeneralId, WcGeneralUnlockRule> = {
  // 5★ (6): 3 Maestría de región + 3 Hitos supremos
  patton: { kind: 'theater_region', theaterRegion: 'Europa Occidental' },
  zhukov: { kind: 'theater_region', theaterRegion: 'Frente Oriental' },
  nimitz: { kind: 'theater_region', theaterRegion: 'Pacífico y Asia' },
  manstein: { kind: 'milestone', minWorldConquests: 1 },
  yamamoto: { kind: 'milestone', minKills: 160 },
  marshall: { kind: 'milestone', minCities: 75 },

  // 4★ (15): 4 Teatros decisivos + 11 Hitos avanzados
  rommel: { kind: 'campaign', campaignId: 'africa_1942' },
  macarthur: { kind: 'campaign', campaignId: 'korea_1950' },
  konev: { kind: 'campaign', campaignId: 'berlin_1945' },
  eisenhower: { kind: 'campaign', campaignId: 'normandy_1944' },
  bradley: { kind: 'milestone', minCampaigns: 8 },
  de_gaulle: { kind: 'milestone', minCities: 42 },
  vasilevsky: { kind: 'milestone', minKills: 110 },
  yamashita: { kind: 'milestone', minKills: 95 },
  model: { kind: 'milestone', minCities: 48 },
  rundstedt: { kind: 'milestone', minCampaigns: 9 },
  halsey: { kind: 'milestone', minKills: 120 },
  spruance: { kind: 'milestone', minCampaigns: 10 },
  alexander: { kind: 'milestone', minCities: 54 },
  vatutin: { kind: 'milestone', minKills: 135 },
  peng_dehuai: { kind: 'milestone', minCities: 62 },

  // 3★ (19): 3 Teatros clave + 16 Hitos intermedios
  montgomery: { kind: 'campaign', campaignId: 'ardenas_1944' },
  guderian: { kind: 'campaign', campaignId: 'europe_1939' },
  chuikov: { kind: 'campaign', campaignId: 'stalingrad_1942' },
  leclerc: { kind: 'milestone', minCities: 18 },
  mannerheim: { kind: 'milestone', minKills: 35 },
  govorov: { kind: 'milestone', minCampaigns: 4 },
  kesselring: { kind: 'milestone', minCities: 22 },
  voronov: { kind: 'milestone', minKills: 45 },
  kuznetsov: { kind: 'milestone', minCampaigns: 5 },
  clark: { kind: 'milestone', minCities: 26 },
  ridgway: { kind: 'milestone', minKills: 55 },
  king: { kind: 'milestone', minCities: 30 },
  auckinleck: { kind: 'milestone', minKills: 65 },
  mountbatten: { kind: 'milestone', minCampaigns: 6 },
  juin: { kind: 'milestone', minCities: 34 },
  de_lattre: { kind: 'milestone', minKills: 75 },
  kuribayashi: { kind: 'milestone', minCampaigns: 7 },
  nagumo: { kind: 'milestone', minKills: 85 },
  lin_biao: { kind: 'milestone', minCities: 38 },

  // 2★ (18): 3 Teatros tácticos + 5 Iniciales + 10 Hitos tempranos
  rokossovsky: { kind: 'campaign', campaignId: 'eastern_1943' },
  brooke: { kind: 'campaign', campaignId: 'italy_1943' },
  cunningham: { kind: 'campaign', campaignId: 'pacific_1942' },
  badoglio: { kind: 'starter' },
  messe: { kind: 'starter' },
  raeder: { kind: 'starter' },
  paulus: { kind: 'starter' },
  student: { kind: 'starter' },
  timoshenko: { kind: 'milestone', minKills: 8 },
  chernyakhovsky: { kind: 'milestone', minCities: 4 },
  stilwell: { kind: 'milestone', minKills: 14 },
  wainwright: { kind: 'milestone', minCities: 6 },
  wavell: { kind: 'milestone', minCampaigns: 1 },
  koenig: { kind: 'milestone', minKills: 20 },
  tito: { kind: 'milestone', minCities: 9 },
  anders: { kind: 'milestone', minCampaigns: 2 },
  giap: { kind: 'milestone', minKills: 26 },
  sun_liren: { kind: 'milestone', minCities: 13 },

  // 1★ (12): 2 Teatros iniciales + 10 Comandantes Iniciales listos desde el turno 1
  slim: { kind: 'campaign', campaignId: 'tobruk_drought_1941' },
  donitz: { kind: 'campaign', campaignId: 'atlantic_storm_1943' },
  graziani: { kind: 'starter' },
  imamura: { kind: 'starter' },
  koga: { kind: 'starter' },
  xue_yue: { kind: 'starter' },
  crerar: { kind: 'starter' },
  blamey: { kind: 'starter' },
  mascarenhas: { kind: 'starter' },
  antonescu: { kind: 'starter' },
  cariappa: { kind: 'starter' },
  nasser: { kind: 'starter' },
};

export function getTheaterRegionProgress(
  region: WcTheaterRegion,
  record: WcCampaignRecord
): { completed: number; total: number } {
  const regionCampaigns = WC_CAMPAIGNS.filter((c) => c.theaterRegion === region);
  const completed = regionCampaigns.filter((c) => (record.stars[c.id] ?? 0) > 0).length;
  return { completed, total: regionCampaigns.length };
}

function getCompletedCampaignsCount(record: WcCampaignRecord): number {
  return WC_CAMPAIGNS.filter((c) => (record.stars[c.id] ?? 0) > 0).length;
}

export function isGeneralUnlocked(generalId: WcGeneralId, record: WcCampaignRecord): boolean {
  if (record.purchasedGenerals?.includes(generalId)) return true;
  const rule = WC_GENERAL_UNLOCK_RULES[generalId];
  if (!rule) return false;
  if (rule.kind === 'starter') return true;
  if (rule.kind === 'campaign' && rule.campaignId) {
    return (record.stars[rule.campaignId] ?? 0) > 0;
  }
  if (rule.kind === 'theater_region' && rule.theaterRegion) {
    const { completed, total } = getTheaterRegionProgress(rule.theaterRegion, record);
    return total > 0 && completed >= total;
  }
  if (rule.kind === 'milestone') {
    if (rule.minCities !== undefined && record.totalCitiesCaptured < rule.minCities) return false;
    if (rule.minKills !== undefined && record.totalUnitsDestroyed < rule.minKills) return false;
    if (
      rule.minCampaigns !== undefined &&
      getCompletedCampaignsCount(record) < rule.minCampaigns
    ) {
      return false;
    }
    if (
      rule.minWorldConquests !== undefined &&
      (record.worldConquestsWon ?? 0) < rule.minWorldConquests
    ) {
      return false;
    }
    return true;
  }
  return false;
}

export function getUnlockedGenerals(record: WcCampaignRecord): Set<WcGeneralId> {
  const unlocked = new Set<WcGeneralId>();
  for (const gid of Object.keys(WC_GENERALS) as WcGeneralId[]) {
    if (isGeneralUnlocked(gid, record)) {
      unlocked.add(gid);
    }
  }
  return unlocked;
}

export function getCampaignRewardGeneralId(campaignId: WcCampaignId): WcGeneralId | undefined {
  for (const gid of Object.keys(WC_GENERAL_UNLOCK_RULES) as WcGeneralId[]) {
    const rule = WC_GENERAL_UNLOCK_RULES[gid];
    if (rule.kind === 'campaign' && rule.campaignId === campaignId) {
      return gid;
    }
  }
  return undefined;
}

export function getTheaterRegionMasteryGeneralId(
  region: WcTheaterRegion
): WcGeneralId | undefined {
  for (const gid of Object.keys(WC_GENERAL_UNLOCK_RULES) as WcGeneralId[]) {
    const rule = WC_GENERAL_UNLOCK_RULES[gid];
    if (rule.kind === 'theater_region' && rule.theaterRegion === region) {
      return gid;
    }
  }
  return undefined;
}

export function getGeneralUnlockLabel(generalId: WcGeneralId, record: WcCampaignRecord): string {
  if (record.purchasedGenerals?.includes(generalId)) {
    return 'Reclutado en Cuartel de Generales';
  }
  const rule = WC_GENERAL_UNLOCK_RULES[generalId];
  if (!rule) return 'Completa teatros o compra en el Cuartel';
  if (rule.kind === 'starter') return 'Disponible desde el inicio';
  if (rule.kind === 'campaign' && rule.campaignId) {
    const camp = WC_CAMPAIGNS.find((c) => c.id === rule.campaignId);
    return camp
      ? `Termina el teatro: ${camp.title} (${camp.year})`
      : `Termina el teatro ${rule.campaignId}`;
  }
  if (rule.kind === 'theater_region' && rule.theaterRegion) {
    const { completed, total } = getTheaterRegionProgress(rule.theaterRegion, record);
    return `Completa todos los teatros de ${rule.theaterRegion} (${completed}/${total})`;
  }
  if (rule.kind === 'milestone') {
    if (rule.minWorldConquests !== undefined) {
      const cur = record.worldConquestsWon ?? 0;
      return `Gana ${rule.minWorldConquests} Conquista Mundial (${Math.min(cur, rule.minWorldConquests)}/${rule.minWorldConquests})`;
    }
    if (rule.minCities !== undefined) {
      return `Captura ${rule.minCities} ciudades (${Math.min(record.totalCitiesCaptured, rule.minCities)}/${rule.minCities})`;
    }
    if (rule.minKills !== undefined) {
      return `Destruye ${rule.minKills} enemigos (${Math.min(record.totalUnitsDestroyed, rule.minKills)}/${rule.minKills})`;
    }
    if (rule.minCampaigns !== undefined) {
      const done = getCompletedCampaignsCount(record);
      return `Completa ${rule.minCampaigns} teatros (${Math.min(done, rule.minCampaigns)}/${rule.minCampaigns})`;
    }
  }
  return 'Completa teatros para desbloquear';
}

