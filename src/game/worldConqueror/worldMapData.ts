import {
  WcCampaignDef,
  WcCity,
  WcFaction,
  WcFortification,
  WcFortificationType,
  WcGeneralId,
  WcOilBase,
  WcPort,
  WcUnitType,
  getHexNeighbors,
  hexDistance,
  hexKey,
} from './worldConquerorData';
import {
  WORLD_COLS,
  WORLD_ROWS,
  getNaturalEarthRaster,
  lonLatToGrid,
} from './worldAtlasGeo';

export { WORLD_COLS, WORLD_ROWS, lonLatToGrid };

export type WcContinent = 'América' | 'Europa' | 'África' | 'Asia' | 'Oceanía';

export type WcPoliticalBloc = 'allies' | 'pact' | 'non_aligned';

export type WcHistoricalYear = 1939 | 1942 | 1950 | 1960 | 1990 | 2026;

export const WC_HISTORICAL_YEARS: WcHistoricalYear[] = [1939, 1942, 1950, 1960, 1990, 2026];

export type WcFlagLayout =
  | 'horizontal'
  | 'vertical'
  | 'cross'
  | 'sun'
  | 'canton'
  | 'soviet'
  | 'reich_cross'
  | 'rising_sun'
  | 'china_stars'
  | 'british_ensign'
  | 'spain_eagle'
  | 'italy_kingdom'
  | 'iran_lion'
  | 'yugoslav_star'
  | 'crescent';

export interface WcBlocInfo {
  id: WcPoliticalBloc;
  name: string;
  shortName: string;
  description: string;
  colorHex: string;
  accentHex: string;
}

export const WC_BLOC_INFO: Record<WcPoliticalBloc, WcBlocInfo> = {
  allies: {
    id: 'allies',
    name: 'Alianza Occidental',
    shortName: 'Alianza Occ.',
    description: 'Bloque democrático euro-atlántico y aliados del Pacífico.',
    colorHex: '#38bdf8',
    accentHex: '#38bdf8',
  },
  pact: {
    id: 'pact',
    name: 'Pacto Euroasiático',
    shortName: 'Pacto Eur.',
    description: 'Coalición continental euroasiática y aliados estratégicos.',
    colorHex: '#ef4444',
    accentHex: '#ef4444',
  },
  non_aligned: {
    id: 'non_aligned',
    name: 'No Alineados',
    shortName: 'No Alineados',
    description: 'Países soberanos neutrales; eligen bando según diplomacia.',
    colorHex: '#f59e0b',
    accentHex: '#f59e0b',
  },
};

export interface WcHistoricalEraInfo {
  year: WcHistoricalYear;
  title: string;
  shortTitle: string;
  badge: string;
  description: string;
  blocs: Record<WcPoliticalBloc, WcBlocInfo>;
}

export const WC_HISTORICAL_ERA_INFO: Record<WcHistoricalYear, WcHistoricalEraInfo> = {
  1939: {
    year: 1939,
    title: '1939 — Estallido de la Segunda Guerra Mundial',
    shortTitle: 'II Guerra Mundial (Inicio)',
    badge: 'Imperios Coloniales • Eje vs Aliados',
    description:
      'El Tercer Reich anexiona Austria y Checoslovaquia e invade Polonia. El Imperio del Japón domina Corea y Manchuria, Italia controla Libia y Etiopía, la URSS abarca Eurasia y los grandes imperios coloniales británico, francés, neerlandés y belga gobiernan África y Asia.',
    blocs: {
      allies: {
        id: 'allies',
        name: 'Aliados y Comintern (1939)',
        shortName: 'Aliados 1939',
        description: 'Imperio Británico, Francia, URSS, EE. UU., Polonia, Raj Británico y China.',
        colorHex: '#38bdf8',
        accentHex: '#38bdf8',
      },
      pact: {
        id: 'pact',
        name: 'Potencias del Eje (1939)',
        shortName: 'Eje 1939',
        description: 'Tercer Reich, Imperio del Japón, Reino de Italia, Hungría, Rumanía y Bulgaria.',
        colorHex: '#ef4444',
        accentHex: '#ef4444',
      },
      non_aligned: {
        id: 'non_aligned',
        name: 'Naciones Neutrales (1939)',
        shortName: 'Neutral 1939',
        description: 'Estados soberanos neutrales en Europa, Oriente Medio y América Latina.',
        colorHex: '#f59e0b',
        accentHex: '#f59e0b',
      },
    },
  },
  1942: {
    year: 1942,
    title: '1942 — Apogeo del Eje y Guerra Total',
    shortTitle: 'Apogeo del Eje (WW2)',
    badge: 'Máxima Expansión Eje • Francia Libre',
    description:
      'Máxima expansión territorial del Eje: Alemania ocupa desde Francia y Noruega hasta Polonia, Ucrania, Bielorrusia y Grecia; el Imperio del Japón ocupa Filipinas, Indonesia, Malaya, Birmania e Indochina. Francia Libre resiste desde Argel y África Ecuatorial junto a EE. UU., la URSS y el Imperio Británico.',
    blocs: {
      allies: {
        id: 'allies',
        name: 'Naciones Unidas (Aliados y URSS)',
        shortName: 'Aliados 1942',
        description: 'EE. UU., URSS, Imperio Británico, Francia Libre, China, Canadá, Brasil y México.',
        colorHex: '#38bdf8',
        accentHex: '#38bdf8',
      },
      pact: {
        id: 'pact',
        name: 'Potencias del Eje (Berlín-Roma-Tokio)',
        shortName: 'Eje 1942',
        description: 'Tercer Reich, Imperio del Japón, Reino de Italia, Finlandia, Hungría y Rumanía.',
        colorHex: '#ef4444',
        accentHex: '#ef4444',
      },
      non_aligned: {
        id: 'non_aligned',
        name: 'Países Neutrales (1942)',
        shortName: 'Neutral 1942',
        description: 'España, Suecia, Suiza, Turquía, Portugal, Argentina y naciones neutrales.',
        colorHex: '#f59e0b',
        accentHex: '#f59e0b',
      },
    },
  },
  1950: {
    year: 1950,
    title: '1950 — Inicio de la Guerra Fría y Guerra de Corea',
    shortTitle: 'Guerra Fría y Corea',
    badge: 'Telón de Acero • Independencia de Asia',
    description:
      'Europa queda dividida por el Telón de Acero. India, Pakistán (con Pakistán Oriental), Indonesia, Birmania e Israel alcanzan la independencia, mientras África sigue bajo dominio colonial europeo. La República Popular China se alía con la URSS y estalla la Guerra de Corea.',
    blocs: {
      allies: {
        id: 'allies',
        name: 'Bloque Occidental (OTAN / ONU)',
        shortName: 'Bloque Occ.',
        description: 'EE. UU., Reino Unido, Francia, RFA, Canadá, Japón, Corea del Sur y aliados.',
        colorHex: '#38bdf8',
        accentHex: '#38bdf8',
      },
      pact: {
        id: 'pact',
        name: 'Bloque Soviético (Cominform)',
        shortName: 'Bloque Sov.',
        description: 'URSS, Rep. Popular China, Corea del Norte, Polonia, Checoslovaquia y Europa del Este.',
        colorHex: '#ef4444',
        accentHex: '#ef4444',
      },
      non_aligned: {
        id: 'non_aligned',
        name: 'Nuevas Naciones y Neutrales (1950)',
        shortName: 'Neutral 1950',
        description: 'India, Pakistán, Indonesia, Yugoslavia, Egipto, Irán Imperial y América Latina.',
        colorHex: '#f59e0b',
        accentHex: '#f59e0b',
      },
    },
  },
  1960: {
    year: 1960,
    title: '1960 — Apogeo de la Guerra Fría y El Año de África',
    shortTitle: 'Telón de Acero y África',
    badge: 'OTAN vs Pacto de Varsovia • Descolonización',
    description:
      'El "Año de África": Nigeria, Congo, Malí, Chad, Camerún, Somalia y Madagascar proclaman su independencia. Egipto y Siria forman la República Árabe Unida (RAU), Cuba se une al bloque socialista tras la revolución de 1959 y la OTAN se enfrenta al Pacto de Varsovia.',
    blocs: {
      allies: {
        id: 'allies',
        name: 'OTAN, SEATO y Aliados Occidentales',
        shortName: 'OTAN 1960',
        description: 'EE. UU., Europa Occidental, Canadá, Japón, Corea del Sur, Australia, Irán y Pakistán.',
        colorHex: '#38bdf8',
        accentHex: '#38bdf8',
      },
      pact: {
        id: 'pact',
        name: 'Pacto de Varsovia y Bloque Socialista',
        shortName: 'P. Varsovia',
        description: 'URSS, RP China, Pacto de Varsovia, Corea del Norte, Vietnam del Norte y Cuba.',
        colorHex: '#ef4444',
        accentHex: '#ef4444',
      },
      non_aligned: {
        id: 'non_aligned',
        name: 'Movimiento de Países No Alineados',
        shortName: 'No Alineados',
        description: 'India, Yugoslavia, R.A.U. (Egipto-Siria), Indonesia y las nuevas repúblicas africanas.',
        colorHex: '#f59e0b',
        accentHex: '#f59e0b',
      },
    },
  },
  1990: {
    year: 1990,
    title: '1990 — Caída del Muro y Ocaso de la URSS',
    shortTitle: 'Fin de la Guerra Fría',
    badge: 'Reunificación Alemana • URSS 1990',
    description:
      'Alemania se reunifica en 1990 y Polonia, Checoslovaquia, Hungría y Rumanía abandonan el Pacto de Varsovia. La Unión Soviética aún conserva sus 15 repúblicas (Ucrania, Bielorrusia, Kazajistán) en su último año antes de 1991, mientras existen Yugoslavia y Zaire y estalla la Crisis del Golfo.',
    blocs: {
      allies: {
        id: 'allies',
        name: 'Coalición Occidental (OTAN 1990)',
        shortName: 'OTAN 1990',
        description: 'EE. UU., Alemania Reunificada, Reino Unido, Francia, España, Japón y Coalición.',
        colorHex: '#38bdf8',
        accentHex: '#38bdf8',
      },
      pact: {
        id: 'pact',
        name: 'URSS y Regímenes Aliados (1990)',
        shortName: 'Bloque Oriental',
        description: 'Unión Soviética (URSS), RP China, Corea del Norte, Cuba, Irak, Libia y Siria.',
        colorHex: '#ef4444',
        accentHex: '#ef4444',
      },
      non_aligned: {
        id: 'non_aligned',
        name: 'Nuevas Democracias y No Alineados',
        shortName: 'No Alineados',
        description: 'Europa Central poscomunista, Yugoslavia, India, Zaire, Sudáfrica y América Latina.',
        colorHex: '#f59e0b',
        accentHex: '#f59e0b',
      },
    },
  },
  2026: {
    year: 2026,
    title: '2026 — Era Contemporánea Multipolar',
    shortTitle: 'Mundo Actual (2026)',
    badge: '95 Naciones Soberanas • Multipolar',
    description:
      'Mapa geopolítico contemporáneo con las 95 naciones soberanas actuales tras la disolución de la URSS, Yugoslavia y Checoslovaquia: Alianza Occidental (OTAN e Indo-Pacífico), Pacto Euroasiático y potencias emergentes No Alineadas.',
    blocs: WC_BLOC_INFO,
  },
};

let activeWorldEra: WcHistoricalYear = 2026;

export function getActiveWorldEra(): WcHistoricalYear {
  return activeWorldEra;
}

export function setActiveWorldEra(year: WcHistoricalYear): void {
  activeWorldEra = year;
}

export function getEraBlocInfo(
  eraYear: WcHistoricalYear = activeWorldEra
): Record<WcPoliticalBloc, WcBlocInfo> {
  return WC_HISTORICAL_ERA_INFO[eraYear]?.blocs ?? WC_BLOC_INFO;
}

/**
 * Modern 2026 geopolitical bloc alignment for all 95 sovereign nations on the 1:50m world map.
 */
export const COUNTRY_POLITICAL_BLOC: Record<string, WcPoliticalBloc> = {
  // ===== ALIANZA OCCIDENTAL =====
  usa: 'allies',
  canada: 'allies',
  greenland: 'allies',
  uk: 'allies',
  ireland: 'allies',
  france: 'allies',
  spain: 'allies',
  portugal: 'allies',
  belgium: 'allies',
  netherlands: 'allies',
  germany: 'allies',
  denmark: 'allies',
  italy: 'allies',
  poland: 'allies',
  czechia: 'allies',
  hungary: 'allies',
  romania: 'allies',
  bulgaria: 'allies',
  greece: 'allies',
  norway: 'allies',
  sweden: 'allies',
  finland: 'allies',
  iceland: 'allies',
  ukraine: 'allies',
  turkey: 'allies',
  israel: 'allies',
  japan: 'allies',
  south_korea: 'allies',
  taiwan: 'allies',
  philippines: 'allies',
  australia: 'allies',
  new_zealand: 'allies',
  colombia: 'allies',
  chile: 'allies',
  panama: 'allies',
  dominican_rep: 'allies',

  // ===== PACTO EUROASIÁTICO =====
  russia: 'pact',
  belarus: 'pact',
  china: 'pact',
  north_korea: 'pact',
  iran: 'pact',
  syria: 'pact',
  iraq: 'pact',
  yemen: 'pact',
  kazakhstan: 'pact',
  uzbekistan: 'pact',
  afghanistan: 'pact',
  mongolia: 'pact',
  pakistan: 'pact',
  myanmar: 'pact',
  vietnam: 'pact',
  cuba: 'pact',
  venezuela: 'pact',
  bolivia: 'pact',
  libya: 'pact',
  sudan: 'pact',
  mali: 'pact',
  chad: 'pact',
  somalia: 'pact',
  serbia: 'pact',

  // ===== NO ALINEADOS (Neutrales en paz inicial) =====
  mexico: 'non_aligned',
  guatemala: 'non_aligned',
  guyana: 'non_aligned',
  brazil: 'non_aligned',
  argentina: 'non_aligned',
  peru: 'non_aligned',
  ecuador: 'non_aligned',
  paraguay: 'non_aligned',
  uruguay: 'non_aligned',
  switzerland: 'non_aligned',
  austria: 'non_aligned',
  morocco: 'non_aligned',
  algeria: 'non_aligned',
  tunisia: 'non_aligned',
  egypt: 'non_aligned',
  nigeria: 'non_aligned',
  cameroon: 'non_aligned',
  ethiopia: 'non_aligned',
  congo: 'non_aligned',
  kenya: 'non_aligned',
  tanzania: 'non_aligned',
  angola: 'non_aligned',
  namibia: 'non_aligned',
  mozambique: 'non_aligned',
  south_africa: 'non_aligned',
  madagascar: 'non_aligned',
  saudi_arabia: 'non_aligned',
  oman: 'non_aligned',
  india: 'non_aligned',
  nepal: 'non_aligned',
  bangladesh: 'non_aligned',
  thailand: 'non_aligned',
  malaysia: 'non_aligned',
  indonesia: 'non_aligned',
  papua: 'non_aligned',
};

export interface WcCountryDef {
  id: string;
  name: string;
  shortLabel?: string;
  capital: string;
  continent: WcContinent;
  col: number;
  row: number;
  tier: 1 | 2 | 3;
  colorHex: string;
  borderGlowHex: string;
  flagColors: [string, string, string];
  flagLayout: WcFlagLayout;
  hasPort?: boolean;
  hasAirfield?: boolean;
  controlledTerritoryNames?: string[];
  extraCities?: Array<{
    id: string;
    name: string;
    col: number;
    row: number;
    level: 1 | 2 | 3;
    hasPort?: boolean;
    hasAirfield?: boolean;
  }>;
}

interface RawCountryDef extends Omit<WcCountryDef, 'col' | 'row' | 'extraCities'> {
  lon: number;
  lat: number;
  extraCities?: Array<{
    id: string;
    name: string;
    lon: number;
    lat: number;
    level: 1 | 2 | 3;
    hasPort?: boolean;
    hasAirfield?: boolean;
  }>;
}

/**
 * 95 Authentic Real-World Sovereign Countries spanning all inhabited continents on the
 * 168x92 Natural Earth 1:50m world map! Distinct 4-color-friendly political hues ensure
 * every bordering nation stands out clearly against its neighbors.
 */
const RAW_WORLD_COUNTRIES: RawCountryDef[] = [
  // ======================== AMÉRICA (19 países) ========================
  {
    id: 'canada',
    name: 'Canadá',
    capital: 'Ottawa',
    continent: 'América',
    lon: -75.7,
    lat: 45.4,
    tier: 2,
    colorHex: '#e11d48',
    borderGlowHex: '#fb7185',
    flagColors: ['#dc2626', '#f8fafc', '#dc2626'],
    flagLayout: 'vertical',
    hasPort: true,
    hasAirfield: true,
    extraCities: [
      { id: 'vancouver', name: 'Vancouver', lon: -123.1, lat: 49.3, level: 2, hasPort: true, hasAirfield: true },
      { id: 'calgary', name: 'Calgary', lon: -114.1, lat: 51.0, level: 2 },
      { id: 'edmonton', name: 'Edmonton', lon: -113.5, lat: 55.5, level: 2, hasAirfield: true },
      { id: 'winnipeg', name: 'Winnipeg', lon: -97.1, lat: 49.9, level: 2 },
      { id: 'toronto', name: 'Toronto', lon: -83.5, lat: 47.0, level: 2, hasAirfield: true },
      { id: 'montreal', name: 'Montreal', lon: -71.2, lat: 48.2, level: 2, hasPort: true },
      { id: 'halifax', name: 'Halifax', lon: -63.6, lat: 45.2, level: 1, hasPort: true },
      { id: 'yellowknife', name: 'Yellowknife', lon: -114.4, lat: 62.5, level: 1 },
      { id: 'whitehorse', name: 'Whitehorse', lon: -135.0, lat: 61.5, level: 1 },
      { id: 'churchill', name: 'Churchill', lon: -94.2, lat: 58.8, level: 1, hasPort: true },
    ],
  },
  {
    id: 'greenland',
    name: 'Groenlandia',
    capital: 'Nuuk',
    continent: 'América',
    lon: -51.7,
    lat: 64.2,
    tier: 3,
    colorHex: '#06b6d4',
    borderGlowHex: '#67e8f9',
    flagColors: ['#f8fafc', '#dc2626', '#dc2626'],
    flagLayout: 'horizontal',
    hasPort: true,
    extraCities: [
      { id: 'tasiilaq', name: 'Tasiilaq', lon: -37.6, lat: 66.2, level: 1, hasPort: true },
      { id: 'qaanaaq', name: 'Thule', lon: -68.8, lat: 76.5, level: 1, hasPort: true, hasAirfield: true },
    ],
  },
  {
    id: 'usa',
    name: 'Estados Unidos',
    capital: 'Washington',
    continent: 'América',
    lon: -77.0,
    lat: 38.9,
    tier: 1,
    colorHex: '#2563eb',
    borderGlowHex: '#60a5fa',
    flagColors: ['#1d4ed8', '#f8fafc', '#dc2626'],
    flagLayout: 'horizontal',
    hasPort: true,
    hasAirfield: true,
    extraCities: [
      { id: 'new_york', name: 'Nueva York', lon: -73.5, lat: 41.5, level: 3, hasPort: true, hasAirfield: true },
      { id: 'boston', name: 'Boston', lon: -70.5, lat: 43.2, level: 2, hasPort: true },
      { id: 'chicago', name: 'Chicago', lon: -87.6, lat: 41.8, level: 2, hasAirfield: true },
      { id: 'minneapolis', name: 'Mineápolis', lon: -94.5, lat: 45.8, level: 1 },
      { id: 'atlanta', name: 'Atlanta', lon: -84.4, lat: 33.7, level: 2 },
      { id: 'miami', name: 'Miami', lon: -81.0, lat: 26.8, level: 2, hasPort: true, hasAirfield: true },
      { id: 'houston', name: 'Houston', lon: -95.4, lat: 29.8, level: 2, hasPort: true },
      { id: 'dallas', name: 'Dallas', lon: -98.5, lat: 34.5, level: 2 },
      { id: 'denver', name: 'Denver', lon: -105.0, lat: 39.7, level: 2, hasAirfield: true },
      { id: 'seattle', name: 'Seattle', lon: -122.3, lat: 47.4, level: 2, hasPort: true, hasAirfield: true },
      { id: 'san_francisco', name: 'San Francisco', lon: -122.0, lat: 38.5, level: 2, hasPort: true },
      { id: 'los_angeles', name: 'Los Ángeles', lon: -117.5, lat: 33.8, level: 3, hasPort: true, hasAirfield: true },
      { id: 'phoenix', name: 'Phoenix', lon: -111.5, lat: 33.5, level: 1 },
      { id: 'anchorage', name: 'Anchorage', lon: -149.9, lat: 62.5, level: 2, hasPort: true, hasAirfield: true },
    ],
  },
  {
    id: 'mexico',
    name: 'México',
    capital: 'Cd. de México',
    continent: 'América',
    lon: -99.1,
    lat: 19.4,
    tier: 2,
    colorHex: '#16a34a',
    borderGlowHex: '#4ade80',
    flagColors: ['#15803d', '#f8fafc', '#dc2626'],
    flagLayout: 'vertical',
    hasPort: true,
    hasAirfield: true,
    extraCities: [
      { id: 'monterrey', name: 'Monterrey', lon: -100.3, lat: 25.7, level: 2 },
      { id: 'guadalajara', name: 'Guadalajara', lon: -104.5, lat: 21.5, level: 2 },
      { id: 'merida', name: 'Mérida', lon: -89.6, lat: 20.8, level: 1, hasPort: true },
      { id: 'chihuahua', name: 'Chihuahua', lon: -106.8, lat: 28.8, level: 1 },
      { id: 'tijuana', name: 'Tijuana', lon: -115.5, lat: 31.0, level: 1, hasPort: true },
    ],
  },
  {
    id: 'cuba',
    name: 'Cuba',
    capital: 'La Habana',
    continent: 'América',
    lon: -82.4,
    lat: 23.1,
    tier: 3,
    colorHex: '#0284c7',
    borderGlowHex: '#38bdf8',
    flagColors: ['#1d4ed8', '#f8fafc', '#dc2626'],
    flagLayout: 'horizontal',
    hasPort: true,
    extraCities: [
      { id: 'santiago_cuba', name: 'Santiago de Cuba', lon: -75.8, lat: 20.1, level: 1, hasPort: true },
    ],
  },
  {
    id: 'dominican_rep',
    name: 'Rep. Dominicana',
    capital: 'Santo Domingo',
    continent: 'América',
    lon: -70.0,
    lat: 18.8,
    tier: 3,
    colorHex: '#d946ef',
    borderGlowHex: '#e879f9',
    flagColors: ['#1d4ed8', '#f8fafc', '#dc2626'],
    flagLayout: 'cross',
    hasPort: true,
  },
  {
    id: 'guatemala',
    name: 'Guatemala',
    capital: 'Cd. Guatemala',
    continent: 'América',
    lon: -90.5,
    lat: 14.6,
    tier: 3,
    colorHex: '#0ea5e9',
    borderGlowHex: '#38bdf8',
    flagColors: ['#38bdf8', '#f8fafc', '#38bdf8'],
    flagLayout: 'vertical',
    hasPort: true,
    extraCities: [
      { id: 'tegucigalpa', name: 'Tegucigalpa', lon: -86.2, lat: 14.2, level: 1 },
    ],
  },
  {
    id: 'panama',
    name: 'Panamá',
    capital: 'Cd. de Panamá',
    continent: 'América',
    lon: -79.5,
    lat: 9.0,
    tier: 3,
    colorHex: '#14b8a6',
    borderGlowHex: '#2dd4bf',
    flagColors: ['#0284c7', '#f8fafc', '#dc2626'],
    flagLayout: 'horizontal',
    hasPort: true,
    extraCities: [
      { id: 'san_jose_cr', name: 'San José', lon: -84.1, lat: 10.2, level: 1, hasPort: true },
    ],
  },
  {
    id: 'colombia',
    name: 'Colombia',
    capital: 'Bogotá',
    continent: 'América',
    lon: -74.1,
    lat: 4.6,
    tier: 2,
    colorHex: '#eab308',
    borderGlowHex: '#fde047',
    flagColors: ['#facc15', '#1d4ed8', '#dc2626'],
    flagLayout: 'horizontal',
    hasPort: true,
    hasAirfield: true,
    extraCities: [
      { id: 'cartagena', name: 'Cartagena', lon: -75.5, lat: 10.2, level: 2, hasPort: true },
      { id: 'cali', name: 'Cali', lon: -76.5, lat: 2.5, level: 1 },
    ],
  },
  {
    id: 'venezuela',
    name: 'Venezuela',
    capital: 'Caracas',
    continent: 'América',
    lon: -66.9,
    lat: 10.2,
    tier: 3,
    colorHex: '#f97316',
    borderGlowHex: '#fb923c',
    flagColors: ['#facc15', '#2563eb', '#b91c1c'],
    flagLayout: 'horizontal',
    hasPort: true,
    extraCities: [
      { id: 'maracaibo', name: 'Maracaibo', lon: -71.5, lat: 9.8, level: 1, hasPort: true },
      { id: 'ciudad_bolivar', name: 'Cd. Bolívar', lon: -63.5, lat: 6.0, level: 1 },
    ],
  },
  {
    id: 'guyana',
    name: 'Guyana',
    capital: 'Georgetown',
    continent: 'América',
    lon: -58.2,
    lat: 6.2,
    tier: 3,
    colorHex: '#a855f7',
    borderGlowHex: '#c084fc',
    flagColors: ['#16a34a', '#facc15', '#dc2626'],
    flagLayout: 'horizontal',
    hasPort: true,
    extraCities: [
      { id: 'cayena', name: 'Cayena', lon: -53.0, lat: 4.6, level: 1, hasPort: true },
    ],
  },
  {
    id: 'ecuador',
    name: 'Ecuador',
    capital: 'Quito',
    continent: 'América',
    lon: -78.5,
    lat: -0.5,
    tier: 3,
    colorHex: '#f59e0b',
    borderGlowHex: '#fcd34d',
    flagColors: ['#facc15', '#1d4ed8', '#b91c1c'],
    flagLayout: 'horizontal',
    hasPort: true,
    extraCities: [
      { id: 'guayaquil', name: 'Guayaquil', lon: -79.9, lat: -3.2, level: 1, hasPort: true },
    ],
  },
  {
    id: 'peru',
    name: 'Perú',
    capital: 'Lima',
    continent: 'América',
    lon: -77.0,
    lat: -12.0,
    tier: 2,
    colorHex: '#ef4444',
    borderGlowHex: '#f87171',
    flagColors: ['#dc2626', '#f8fafc', '#dc2626'],
    flagLayout: 'vertical',
    hasPort: true,
    extraCities: [
      { id: 'iquitos', name: 'Iquitos', lon: -73.5, lat: -4.5, level: 1 },
      { id: 'cusco', name: 'Cusco', lon: -71.5, lat: -14.8, level: 2 },
    ],
  },
  {
    id: 'brazil',
    name: 'Brasil',
    capital: 'Brasilia',
    continent: 'América',
    lon: -47.9,
    lat: -15.8,
    tier: 1,
    colorHex: '#22c55e',
    borderGlowHex: '#4ade80',
    flagColors: ['#15803d', '#facc15', '#1d4ed8'],
    flagLayout: 'sun',
    hasPort: true,
    hasAirfield: true,
    extraCities: [
      { id: 'sao_paulo', name: 'São Paulo', lon: -48.5, lat: -23.5, level: 3, hasAirfield: true },
      { id: 'rio', name: 'Río de Janeiro', lon: -42.5, lat: -22.5, level: 2, hasPort: true, hasAirfield: true },
      { id: 'salvador', name: 'Salvador', lon: -39.5, lat: -13.0, level: 2, hasPort: true },
      { id: 'recife', name: 'Recife', lon: -35.5, lat: -8.0, level: 2, hasPort: true },
      { id: 'belem', name: 'Belém', lon: -48.5, lat: -2.0, level: 2, hasPort: true },
      { id: 'manaus', name: 'Manaos', lon: -60.5, lat: -3.1, level: 2, hasAirfield: true },
      { id: 'cuiaba', name: 'Cuiabá', lon: -56.1, lat: -15.6, level: 1 },
      { id: 'porto_alegre', name: 'Porto Alegre', lon: -51.5, lat: -29.8, level: 2, hasPort: true },
      { id: 'rio_branco', name: 'Río Branco', lon: -68.0, lat: -9.5, level: 1 },
    ],
  },
  {
    id: 'bolivia',
    name: 'Bolivia',
    capital: 'La Paz',
    continent: 'América',
    lon: -68.1,
    lat: -16.5,
    tier: 3,
    colorHex: '#a3e635',
    borderGlowHex: '#bef264',
    flagColors: ['#dc2626', '#facc15', '#16a34a'],
    flagLayout: 'horizontal',
    extraCities: [
      { id: 'santa_cruz', name: 'Santa Cruz', lon: -62.5, lat: -17.8, level: 1 },
    ],
  },
  {
    id: 'paraguay',
    name: 'Paraguay',
    capital: 'Asunción',
    continent: 'América',
    lon: -58.0,
    lat: -24.5,
    tier: 3,
    colorHex: '#ec4899',
    borderGlowHex: '#f472b6',
    flagColors: ['#dc2626', '#f8fafc', '#1d4ed8'],
    flagLayout: 'horizontal',
  },
  {
    id: 'uruguay',
    name: 'Uruguay',
    capital: 'Montevideo',
    continent: 'América',
    lon: -56.0,
    lat: -33.0,
    tier: 3,
    colorHex: '#6366f1',
    borderGlowHex: '#818cf8',
    flagColors: ['#38bdf8', '#f8fafc', '#38bdf8'],
    flagLayout: 'horizontal',
    hasPort: true,
  },
  {
    id: 'chile',
    name: 'Chile',
    capital: 'Santiago',
    continent: 'América',
    lon: -70.7,
    lat: -33.4,
    tier: 3,
    colorHex: '#f43f5e',
    borderGlowHex: '#fb7185',
    flagColors: ['#1d4ed8', '#f8fafc', '#dc2626'],
    flagLayout: 'horizontal',
    hasPort: true,
    extraCities: [
      { id: 'antofagasta', name: 'Antofagasta', lon: -70.2, lat: -23.6, level: 1, hasPort: true },
      { id: 'punta_arenas', name: 'Punta Arenas', lon: -71.5, lat: -52.5, level: 1, hasPort: true },
    ],
  },
  {
    id: 'argentina',
    name: 'Argentina',
    capital: 'Buenos Aires',
    continent: 'América',
    lon: -59.5,
    lat: -35.0,
    tier: 2,
    colorHex: '#38bdf8',
    borderGlowHex: '#7dd3fc',
    flagColors: ['#38bdf8', '#f8fafc', '#38bdf8'],
    flagLayout: 'horizontal',
    hasPort: true,
    hasAirfield: true,
    extraCities: [
      { id: 'cordoba', name: 'Córdoba', lon: -64.5, lat: -30.5, level: 2 },
      { id: 'salta', name: 'Salta', lon: -65.2, lat: -25.0, level: 1 },
      { id: 'neuquen', name: 'Neuquén', lon: -68.0, lat: -39.0, level: 1 },
      { id: 'comodoro', name: 'Comodoro Rivadavia', lon: -67.5, lat: -45.8, level: 1, hasPort: true },
    ],
  },

  // ======================== EUROPA (26 países) ========================
  {
    id: 'iceland',
    name: 'Islandia',
    capital: 'Reikiavik',
    continent: 'Europa',
    lon: -21.5,
    lat: 64.2,
    tier: 3,
    colorHex: '#67e8f9',
    borderGlowHex: '#a5f3fc',
    flagColors: ['#1d4ed8', '#f8fafc', '#dc2626'],
    flagLayout: 'cross',
    hasPort: true,
    extraCities: [
      { id: 'akureyri', name: 'Akureyri', lon: -16.5, lat: 65.5, level: 1, hasPort: true },
    ],
  },
  {
    id: 'ireland',
    name: 'Irlanda',
    capital: 'Dublín',
    continent: 'Europa',
    lon: -8.0,
    lat: 53.3,
    tier: 3,
    colorHex: '#22c55e',
    borderGlowHex: '#4ade80',
    flagColors: ['#16a34a', '#f8fafc', '#f97316'],
    flagLayout: 'vertical',
    hasPort: true,
  },
  {
    id: 'uk',
    name: 'Reino Unido',
    capital: 'Londres',
    continent: 'Europa',
    lon: -0.5,
    lat: 51.6,
    tier: 1,
    colorHex: '#ef4444',
    borderGlowHex: '#f87171',
    flagColors: ['#1e3a8a', '#f8fafc', '#dc2626'],
    flagLayout: 'cross',
    hasPort: true,
    hasAirfield: true,
    extraCities: [
      { id: 'edinburgh', name: 'Edimburgo', lon: -3.2, lat: 56.5, level: 2, hasPort: true, hasAirfield: true },
      { id: 'manchester', name: 'Mánchester', lon: -3.0, lat: 53.5, level: 2 },
    ],
  },
  {
    id: 'portugal',
    name: 'Portugal',
    capital: 'Lisboa',
    continent: 'Europa',
    lon: -8.5,
    lat: 39.2,
    tier: 3,
    colorHex: '#10b981',
    borderGlowHex: '#34d399',
    flagColors: ['#15803d', '#facc15', '#dc2626'],
    flagLayout: 'vertical',
    hasPort: true,
  },
  {
    id: 'spain',
    name: 'España',
    capital: 'Madrid',
    continent: 'Europa',
    lon: -3.7,
    lat: 40.4,
    tier: 2,
    colorHex: '#f59e0b',
    borderGlowHex: '#fbbf24',
    flagColors: ['#dc2626', '#facc15', '#dc2626'],
    flagLayout: 'horizontal',
    hasPort: true,
    hasAirfield: true,
    extraCities: [
      { id: 'barcelona', name: 'Barcelona', lon: 1.5, lat: 41.5, level: 2, hasPort: true, hasAirfield: true },
      { id: 'sevilla', name: 'Sevilla', lon: -5.5, lat: 37.3, level: 2, hasPort: true },
      { id: 'la_coruna', name: 'La Coruña', lon: -7.5, lat: 43.0, level: 1, hasPort: true },
    ],
  },
  {
    id: 'france',
    name: 'Francia',
    capital: 'París',
    continent: 'Europa',
    lon: 2.3,
    lat: 48.8,
    tier: 1,
    colorHex: '#3b82f6',
    borderGlowHex: '#60a5fa',
    flagColors: ['#1d4ed8', '#f8fafc', '#dc2626'],
    flagLayout: 'vertical',
    hasPort: true,
    hasAirfield: true,
    extraCities: [
      { id: 'marsella', name: 'Marsella', lon: 5.0, lat: 43.6, level: 2, hasPort: true, hasAirfield: true },
      { id: 'burdeos', name: 'Burdeos', lon: -0.8, lat: 44.8, level: 2, hasPort: true },
      { id: 'lyon', name: 'Lyon', lon: 5.5, lat: 46.5, level: 2 },
    ],
  },
  {
    id: 'belgium',
    name: 'Bélgica',
    capital: 'Bruselas',
    continent: 'Europa',
    lon: 4.5,
    lat: 50.6,
    tier: 3,
    colorHex: '#eab308',
    borderGlowHex: '#fde047',
    flagColors: ['#0f172a', '#facc15', '#dc2626'],
    flagLayout: 'vertical',
  },
  {
    id: 'netherlands',
    name: 'Países Bajos',
    capital: 'Ámsterdam',
    continent: 'Europa',
    lon: 5.3,
    lat: 52.2,
    tier: 3,
    colorHex: '#f97316',
    borderGlowHex: '#fb923c',
    flagColors: ['#dc2626', '#f8fafc', '#1d4ed8'],
    flagLayout: 'horizontal',
    hasPort: true,
  },
  {
    id: 'switzerland',
    name: 'Suiza',
    capital: 'Berna',
    continent: 'Europa',
    lon: 8.2,
    lat: 46.8,
    tier: 3,
    colorHex: '#f43f5e',
    borderGlowHex: '#fb7185',
    flagColors: ['#dc2626', '#f8fafc', '#dc2626'],
    flagLayout: 'cross',
  },
  {
    id: 'germany',
    name: 'Alemania',
    capital: 'Berlín',
    continent: 'Europa',
    lon: 13.0,
    lat: 52.5,
    tier: 1,
    colorHex: '#64748b',
    borderGlowHex: '#94a3b8',
    flagColors: ['#111827', '#dc2626', '#facc15'],
    flagLayout: 'horizontal',
    hasAirfield: true,
    extraCities: [
      { id: 'munich', name: 'Múnich', lon: 11.5, lat: 48.2, level: 2, hasAirfield: true },
      { id: 'hamburg', name: 'Hamburgo', lon: 9.2, lat: 53.5, level: 2, hasPort: true },
      { id: 'cologne', name: 'Colonia', lon: 7.5, lat: 50.5, level: 2 },
    ],
  },
  {
    id: 'denmark',
    name: 'Dinamarca',
    capital: 'Copenhague',
    continent: 'Europa',
    lon: 9.5,
    lat: 56.0,
    tier: 3,
    colorHex: '#e11d48',
    borderGlowHex: '#fb7185',
    flagColors: ['#dc2626', '#f8fafc', '#dc2626'],
    flagLayout: 'cross',
    hasPort: true,
  },
  {
    id: 'italy',
    name: 'Italia',
    capital: 'Roma',
    continent: 'Europa',
    lon: 12.5,
    lat: 42.0,
    tier: 2,
    colorHex: '#84cc16',
    borderGlowHex: '#a3e635',
    flagColors: ['#15803d', '#f8fafc', '#dc2626'],
    flagLayout: 'vertical',
    hasPort: true,
    hasAirfield: true,
    extraCities: [
      { id: 'milan', name: 'Milán', lon: 9.5, lat: 45.4, level: 2, hasAirfield: true },
      { id: 'palermo', name: 'Palermo', lon: 14.5, lat: 37.8, level: 1, hasPort: true },
    ],
  },
  {
    id: 'austria',
    name: 'Austria',
    capital: 'Viena',
    continent: 'Europa',
    lon: 14.5,
    lat: 47.5,
    tier: 3,
    colorHex: '#ec4899',
    borderGlowHex: '#f472b6',
    flagColors: ['#dc2626', '#f8fafc', '#dc2626'],
    flagLayout: 'horizontal',
  },
  {
    id: 'czechia',
    name: 'Chequia',
    capital: 'Praga',
    continent: 'Europa',
    lon: 15.5,
    lat: 49.8,
    tier: 3,
    colorHex: '#0ea5e9',
    borderGlowHex: '#38bdf8',
    flagColors: ['#f8fafc', '#dc2626', '#1d4ed8'],
    flagLayout: 'horizontal',
  },
  {
    id: 'norway',
    name: 'Noruega',
    capital: 'Oslo',
    continent: 'Europa',
    lon: 10.5,
    lat: 60.0,
    tier: 3,
    colorHex: '#7c3aed',
    borderGlowHex: '#a78bfa',
    flagColors: ['#dc2626', '#1e3a8a', '#f8fafc'],
    flagLayout: 'cross',
    hasPort: true,
    extraCities: [
      { id: 'bergen', name: 'Bergen', lon: 6.0, lat: 60.8, level: 1, hasPort: true },
      { id: 'trondheim', name: 'Trondheim', lon: 11.0, lat: 64.2, level: 1, hasPort: true },
      { id: 'narvik', name: 'Narvik', lon: 17.5, lat: 68.5, level: 1, hasPort: true },
    ],
  },
  {
    id: 'sweden',
    name: 'Suecia',
    capital: 'Estocolmo',
    continent: 'Europa',
    lon: 17.8,
    lat: 59.3,
    tier: 2,
    colorHex: '#0284c7',
    borderGlowHex: '#38bdf8',
    flagColors: ['#0284c7', '#facc15', '#0284c7'],
    flagLayout: 'cross',
    hasPort: true,
    extraCities: [
      { id: 'gothenburg', name: 'Gotemburgo', lon: 13.0, lat: 57.5, level: 2, hasPort: true },
      { id: 'lulea', name: 'Luleå', lon: 20.5, lat: 65.8, level: 1, hasPort: true },
    ],
  },
  {
    id: 'finland',
    name: 'Finlandia',
    capital: 'Helsinki',
    continent: 'Europa',
    lon: 25.0,
    lat: 61.0,
    tier: 3,
    colorHex: '#a5b4fc',
    borderGlowHex: '#c7d2fe',
    flagColors: ['#f8fafc', '#1d4ed8', '#f8fafc'],
    flagLayout: 'cross',
    hasPort: true,
    extraCities: [
      { id: 'oulu', name: 'Oulu', lon: 26.5, lat: 65.5, level: 1, hasPort: true },
    ],
  },
  {
    id: 'poland',
    name: 'Polonia',
    capital: 'Varsovia',
    continent: 'Europa',
    lon: 21.0,
    lat: 52.2,
    tier: 2,
    colorHex: '#f43f5e',
    borderGlowHex: '#fb7185',
    flagColors: ['#f8fafc', '#dc2626', '#dc2626'],
    flagLayout: 'horizontal',
    extraCities: [
      { id: 'gdansk', name: 'Gdansk', lon: 18.0, lat: 54.2, level: 2, hasPort: true },
      { id: 'krakow', name: 'Cracovia', lon: 19.5, lat: 50.0, level: 2 },
    ],
  },
  {
    id: 'hungary',
    name: 'Hungría',
    capital: 'Budapest',
    continent: 'Europa',
    lon: 19.5,
    lat: 47.2,
    tier: 3,
    colorHex: '#14b8a6',
    borderGlowHex: '#2dd4bf',
    flagColors: ['#dc2626', '#f8fafc', '#16a34a'],
    flagLayout: 'horizontal',
  },
  {
    id: 'belarus',
    name: 'Bielorrusia',
    capital: 'Minsk',
    continent: 'Europa',
    lon: 27.6,
    lat: 53.9,
    tier: 3,
    colorHex: '#10b981',
    borderGlowHex: '#34d399',
    flagColors: ['#dc2626', '#dc2626', '#16a34a'],
    flagLayout: 'horizontal',
  },
  {
    id: 'ukraine',
    name: 'Ucrania',
    capital: 'Kiev',
    continent: 'Europa',
    lon: 30.5,
    lat: 50.4,
    tier: 2,
    colorHex: '#facc15',
    borderGlowHex: '#fde047',
    flagColors: ['#2563eb', '#2563eb', '#facc15'],
    flagLayout: 'horizontal',
    hasPort: true,
    hasAirfield: true,
    extraCities: [
      { id: 'kharkiv', name: 'Járkov', lon: 36.2, lat: 49.8, level: 2 },
      { id: 'odesa', name: 'Odesa', lon: 30.7, lat: 46.8, level: 2, hasPort: true },
      { id: 'lviv', name: 'Leópolis', lon: 24.5, lat: 49.8, level: 1 },
    ],
  },
  {
    id: 'romania',
    name: 'Rumanía',
    capital: 'Bucarest',
    continent: 'Europa',
    lon: 26.0,
    lat: 44.5,
    tier: 3,
    colorHex: '#c084fc',
    borderGlowHex: '#d8b4fe',
    flagColors: ['#1d4ed8', '#facc15', '#dc2626'],
    flagLayout: 'vertical',
    extraCities: [
      { id: 'cluj', name: 'Cluj-Napoca', lon: 23.6, lat: 47.0, level: 1 },
    ],
  },
  {
    id: 'serbia',
    name: 'Serbia',
    capital: 'Belgrado',
    continent: 'Europa',
    lon: 20.5,
    lat: 44.5,
    tier: 3,
    colorHex: '#fb923c',
    borderGlowHex: '#fdba74',
    flagColors: ['#dc2626', '#1d4ed8', '#f8fafc'],
    flagLayout: 'horizontal',
  },
  {
    id: 'bulgaria',
    name: 'Bulgaria',
    capital: 'Sofía',
    continent: 'Europa',
    lon: 25.4,
    lat: 42.7,
    tier: 3,
    colorHex: '#4ade80',
    borderGlowHex: '#86efac',
    flagColors: ['#f8fafc', '#16a34a', '#dc2626'],
    flagLayout: 'horizontal',
  },
  {
    id: 'greece',
    name: 'Grecia',
    capital: 'Atenas',
    continent: 'Europa',
    lon: 23.2,
    lat: 38.2,
    tier: 3,
    colorHex: '#38bdf8',
    borderGlowHex: '#7dd3fc',
    flagColors: ['#0284c7', '#f8fafc', '#0284c7'],
    flagLayout: 'cross',
    hasPort: true,
    extraCities: [
      { id: 'thessaloniki', name: 'Salónica', lon: 22.8, lat: 40.8, level: 1, hasPort: true },
    ],
  },
  {
    id: 'russia',
    name: 'Rusia',
    capital: 'Moscú',
    continent: 'Europa',
    lon: 37.6,
    lat: 55.8,
    tier: 1,
    colorHex: '#b91c1c',
    borderGlowHex: '#f87171',
    flagColors: ['#f8fafc', '#2563eb', '#dc2626'],
    flagLayout: 'horizontal',
    hasPort: true,
    hasAirfield: true,
    extraCities: [
      { id: 'st_petersburg', name: 'San Petersburgo', lon: 31.0, lat: 60.0, level: 3, hasPort: true, hasAirfield: true },
      { id: 'murmansk', name: 'Múrmansk', lon: 34.0, lat: 68.5, level: 2, hasPort: true },
      { id: 'arkhangelsk', name: 'Arcángel', lon: 42.0, lat: 64.5, level: 1, hasPort: true },
      { id: 'volgograd', name: 'Volgogrado', lon: 44.5, lat: 49.0, level: 2, hasAirfield: true },
      { id: 'rostov', name: 'Rostov', lon: 40.5, lat: 46.5, level: 2, hasPort: true },
      { id: 'kazan', name: 'Kazán', lon: 49.1, lat: 55.8, level: 2 },
      { id: 'yekaterinburg', name: 'Ekaterimburgo', lon: 60.6, lat: 56.8, level: 2, hasAirfield: true },
      { id: 'tyumen', name: 'Tiumén', lon: 67.5, lat: 61.5, level: 1 },
      { id: 'omsk', name: 'Omsk', lon: 73.4, lat: 55.0, level: 2 },
      { id: 'novosibirsk', name: 'Novosibirsk', lon: 83.0, lat: 55.0, level: 2, hasAirfield: true },
      { id: 'norilsk', name: 'Norilsk', lon: 88.2, lat: 69.0, level: 1 },
      { id: 'krasnoyarsk', name: 'Krasnoyarsk', lon: 93.0, lat: 56.5, level: 2 },
      { id: 'irkutsk', name: 'Irkutsk', lon: 104.3, lat: 53.0, level: 2, hasAirfield: true },
      { id: 'chita', name: 'Chitá', lon: 114.5, lat: 52.5, level: 1 },
      { id: 'yakutsk', name: 'Yakutsk', lon: 129.7, lat: 62.0, level: 2, hasAirfield: true },
      { id: 'khabarovsk', name: 'Jabárovsk', lon: 135.0, lat: 49.0, level: 2 },
      { id: 'vladivostok', name: 'Vladivostok', lon: 132.0, lat: 43.5, level: 2, hasPort: true, hasAirfield: true },
      { id: 'magadan', name: 'Magadán', lon: 150.8, lat: 60.0, level: 1, hasPort: true },
      { id: 'kamchatka', name: 'Petropávlovsk', lon: 158.6, lat: 53.5, level: 1, hasPort: true },
    ],
  },

  // ======================== ÁFRICA (20 países) ========================
  {
    id: 'morocco',
    name: 'Marruecos',
    capital: 'Rabat',
    continent: 'África',
    lon: -6.8,
    lat: 33.8,
    tier: 3,
    colorHex: '#dc2626',
    borderGlowHex: '#f87171',
    flagColors: ['#b91c1c', '#15803d', '#b91c1c'],
    flagLayout: 'sun',
    hasPort: true,
    extraCities: [
      { id: 'marrakech', name: 'Marrakech', lon: -8.5, lat: 30.2, level: 1 },
      { id: 'el_aaiun', name: 'El Aaiún', lon: -13.2, lat: 25.5, level: 1, hasPort: true },
    ],
  },
  {
    id: 'algeria',
    name: 'Argelia',
    capital: 'Argel',
    continent: 'África',
    lon: 3.0,
    lat: 35.8,
    tier: 2,
    colorHex: '#10b981',
    borderGlowHex: '#34d399',
    flagColors: ['#15803d', '#f8fafc', '#dc2626'],
    flagLayout: 'vertical',
    hasPort: true,
    extraCities: [
      { id: 'oran', name: 'Orán', lon: -1.5, lat: 34.5, level: 2, hasPort: true },
      { id: 'bechar', name: 'Béchar', lon: -2.2, lat: 28.5, level: 1 },
      { id: 'tamanrasset', name: 'Tamanrasset', lon: 5.5, lat: 23.0, level: 1 },
    ],
  },
  {
    id: 'tunisia',
    name: 'Túnez',
    capital: 'Túnez',
    continent: 'África',
    lon: 9.5,
    lat: 34.5,
    tier: 3,
    colorHex: '#f43f5e',
    borderGlowHex: '#fb7185',
    flagColors: ['#dc2626', '#f8fafc', '#dc2626'],
    flagLayout: 'sun',
    hasPort: true,
  },
  {
    id: 'libya',
    name: 'Libia',
    capital: 'Trípoli',
    continent: 'África',
    lon: 13.2,
    lat: 32.2,
    tier: 3,
    colorHex: '#8b5cf6',
    borderGlowHex: '#a78bfa',
    flagColors: ['#dc2626', '#0f172a', '#15803d'],
    flagLayout: 'horizontal',
    hasPort: true,
    extraCities: [
      { id: 'benghazi', name: 'Bengasi', lon: 21.0, lat: 31.5, level: 2, hasPort: true, hasAirfield: true },
      { id: 'sabha', name: 'Sabha', lon: 15.5, lat: 26.0, level: 1 },
    ],
  },
  {
    id: 'egypt',
    name: 'Egipto',
    capital: 'El Cairo',
    continent: 'África',
    lon: 31.2,
    lat: 30.0,
    tier: 2,
    colorHex: '#eab308',
    borderGlowHex: '#fde047',
    flagColors: ['#dc2626', '#f8fafc', '#0f172a'],
    flagLayout: 'horizontal',
    hasPort: true,
    hasAirfield: true,
    extraCities: [
      { id: 'alexandria', name: 'Alejandría', lon: 27.5, lat: 30.8, level: 2, hasPort: true },
      { id: 'luxor', name: 'Luxor', lon: 32.5, lat: 25.0, level: 1 },
    ],
  },
  {
    id: 'mali',
    name: 'Malí',
    capital: 'Bamako',
    continent: 'África',
    lon: -8.0,
    lat: 12.6,
    tier: 3,
    colorHex: '#f97316',
    borderGlowHex: '#fb923c',
    flagColors: ['#16a34a', '#facc15', '#dc2626'],
    flagLayout: 'vertical',
    extraCities: [
      { id: 'dakar', name: 'Dakar', lon: -16.0, lat: 14.5, level: 2, hasPort: true, hasAirfield: true },
      { id: 'nouakchott', name: 'Nuakchot', lon: -14.5, lat: 19.5, level: 1, hasPort: true },
      { id: 'timbuktu', name: 'Tombuctú', lon: -2.5, lat: 17.5, level: 1 },
      { id: 'abidjan', name: 'Abiyán', lon: -4.5, lat: 7.0, level: 1, hasPort: true },
    ],
  },
  {
    id: 'nigeria',
    name: 'Nigeria',
    capital: 'Abuya',
    continent: 'África',
    lon: 7.5,
    lat: 9.1,
    tier: 2,
    colorHex: '#16a34a',
    borderGlowHex: '#4ade80',
    flagColors: ['#15803d', '#f8fafc', '#15803d'],
    flagLayout: 'vertical',
    hasPort: true,
    extraCities: [
      { id: 'lagos', name: 'Lagos', lon: 3.4, lat: 6.8, level: 2, hasPort: true, hasAirfield: true },
      { id: 'kano', name: 'Kano', lon: 9.0, lat: 12.5, level: 1 },
    ],
  },
  {
    id: 'cameroon',
    name: 'Camerún',
    capital: 'Yaundé',
    continent: 'África',
    lon: 11.5,
    lat: 4.5,
    tier: 3,
    colorHex: '#06b6d4',
    borderGlowHex: '#67e8f9',
    flagColors: ['#16a34a', '#dc2626', '#facc15'],
    flagLayout: 'vertical',
    hasPort: true,
    extraCities: [
      { id: 'libreville', name: 'Libreville', lon: 11.5, lat: 0.2, level: 1, hasPort: true },
    ],
  },
  {
    id: 'chad',
    name: 'Chad',
    capital: 'Yamena',
    continent: 'África',
    lon: 15.5,
    lat: 12.2,
    tier: 3,
    colorHex: '#f59e0b',
    borderGlowHex: '#fbbf24',
    flagColors: ['#1d4ed8', '#facc15', '#dc2626'],
    flagLayout: 'vertical',
    extraCities: [
      { id: 'niamey', name: 'Niamey', lon: 4.5, lat: 15.0, level: 1 },
      { id: 'agadez', name: 'Agadez', lon: 11.0, lat: 18.5, level: 1 },
      { id: 'abeche', name: 'Abéché', lon: 20.8, lat: 15.0, level: 1 },
    ],
  },
  {
    id: 'sudan',
    name: 'Sudán',
    capital: 'Jartum',
    continent: 'África',
    lon: 32.5,
    lat: 15.6,
    tier: 3,
    colorHex: '#d97706',
    borderGlowHex: '#fbbf24',
    flagColors: ['#dc2626', '#f8fafc', '#0f172a'],
    flagLayout: 'horizontal',
    extraCities: [
      { id: 'port_sudan', name: 'Puerto Sudán', lon: 36.5, lat: 19.5, level: 1, hasPort: true },
      { id: 'juba', name: 'Yuba', lon: 31.5, lat: 6.5, level: 1 },
      { id: 'el_fasher', name: 'El Fasher', lon: 25.5, lat: 14.5, level: 1 },
    ],
  },
  {
    id: 'ethiopia',
    name: 'Etiopía',
    capital: 'Adís Abeba',
    continent: 'África',
    lon: 38.7,
    lat: 9.0,
    tier: 3,
    colorHex: '#84cc16',
    borderGlowHex: '#a3e635',
    flagColors: ['#15803d', '#facc15', '#dc2626'],
    flagLayout: 'horizontal',
    extraCities: [
      { id: 'asmara', name: 'Asmara', lon: 39.0, lat: 14.5, level: 1, hasPort: true },
      { id: 'dire_dawa', name: 'Dire Dawa', lon: 42.5, lat: 8.0, level: 1 },
    ],
  },
  {
    id: 'somalia',
    name: 'Somalia',
    capital: 'Mogadiscio',
    continent: 'África',
    lon: 45.3,
    lat: 2.5,
    tier: 3,
    colorHex: '#38bdf8',
    borderGlowHex: '#7dd3fc',
    flagColors: ['#38bdf8', '#f8fafc', '#38bdf8'],
    flagLayout: 'sun',
    hasPort: true,
    extraCities: [
      { id: 'hargeisa', name: 'Hargeisa', lon: 46.5, lat: 9.5, level: 1, hasPort: true },
    ],
  },
  {
    id: 'congo',
    name: 'R. D. del Congo',
    capital: 'Kinsasa',
    continent: 'África',
    lon: 16.5,
    lat: -4.3,
    tier: 2,
    colorHex: '#0284c7',
    borderGlowHex: '#38bdf8',
    flagColors: ['#0284c7', '#facc15', '#dc2626'],
    flagLayout: 'horizontal',
    extraCities: [
      { id: 'kisangani', name: 'Kisangani', lon: 24.5, lat: 1.0, level: 1 },
      { id: 'lubumbashi', name: 'Lubumbashi', lon: 27.5, lat: -10.5, level: 2 },
    ],
  },
  {
    id: 'kenya',
    name: 'Kenia',
    capital: 'Nairobi',
    continent: 'África',
    lon: 36.8,
    lat: -1.0,
    tier: 3,
    colorHex: '#ef4444',
    borderGlowHex: '#f87171',
    flagColors: ['#0f172a', '#dc2626', '#15803d'],
    flagLayout: 'horizontal',
    hasPort: true,
    extraCities: [
      { id: 'mombasa', name: 'Mombasa', lon: 39.5, lat: -3.5, level: 1, hasPort: true },
    ],
  },
  {
    id: 'tanzania',
    name: 'Tanzania',
    capital: 'Dodoma',
    continent: 'África',
    lon: 35.0,
    lat: -6.2,
    tier: 3,
    colorHex: '#14b8a6',
    borderGlowHex: '#2dd4bf',
    flagColors: ['#16a34a', '#0f172a', '#0284c7'],
    flagLayout: 'horizontal',
    hasPort: true,
    extraCities: [
      { id: 'dar_es_salaam', name: 'Dar es-Salam', lon: 39.0, lat: -7.5, level: 2, hasPort: true },
    ],
  },
  {
    id: 'angola',
    name: 'Angola',
    capital: 'Luanda',
    continent: 'África',
    lon: 14.0,
    lat: -9.5,
    tier: 3,
    colorHex: '#e11d48',
    borderGlowHex: '#fb7185',
    flagColors: ['#dc2626', '#facc15', '#0f172a'],
    flagLayout: 'horizontal',
    hasPort: true,
    extraCities: [
      { id: 'lusaka', name: 'Lusaka', lon: 26.5, lat: -14.5, level: 1 },
      { id: 'lubango', name: 'Lubango', lon: 15.0, lat: -15.5, level: 1 },
    ],
  },
  {
    id: 'namibia',
    name: 'Namibia',
    capital: 'Windhoek',
    continent: 'África',
    lon: 17.0,
    lat: -22.5,
    tier: 3,
    colorHex: '#a855f7',
    borderGlowHex: '#c084fc',
    flagColors: ['#1d4ed8', '#dc2626', '#16a34a'],
    flagLayout: 'horizontal',
    hasPort: true,
    extraCities: [
      { id: 'gaborone', name: 'Gaborone', lon: 24.5, lat: -23.0, level: 1 },
    ],
  },
  {
    id: 'mozambique',
    name: 'Mozambique',
    capital: 'Maputo',
    continent: 'África',
    lon: 33.5,
    lat: -24.5,
    tier: 3,
    colorHex: '#f59e0b',
    borderGlowHex: '#fcd34d',
    flagColors: ['#16a34a', '#0f172a', '#facc15'],
    flagLayout: 'horizontal',
    hasPort: true,
    extraCities: [
      { id: 'harare', name: 'Harare', lon: 30.5, lat: -18.0, level: 1 },
      { id: 'nampula', name: 'Nampula', lon: 38.5, lat: -14.5, level: 1, hasPort: true },
    ],
  },
  {
    id: 'south_africa',
    name: 'Sudáfrica',
    capital: 'Pretoria',
    continent: 'África',
    lon: 28.0,
    lat: -26.0,
    tier: 2,
    colorHex: '#22c55e',
    borderGlowHex: '#4ade80',
    flagColors: ['#15803d', '#facc15', '#1d4ed8'],
    flagLayout: 'horizontal',
    hasPort: true,
    hasAirfield: true,
    extraCities: [
      { id: 'cape_town', name: 'Ciudad del Cabo', lon: 19.0, lat: -33.2, level: 2, hasPort: true, hasAirfield: true },
      { id: 'durban', name: 'Durban', lon: 29.5, lat: -30.5, level: 2, hasPort: true },
    ],
  },
  {
    id: 'madagascar',
    name: 'Madagascar',
    capital: 'Antananarivo',
    continent: 'África',
    lon: 47.0,
    lat: -18.5,
    tier: 3,
    colorHex: '#ec4899',
    borderGlowHex: '#f472b6',
    flagColors: ['#f8fafc', '#dc2626', '#15803d'],
    flagLayout: 'vertical',
    hasPort: true,
    extraCities: [
      { id: 'toliara', name: 'Toliara', lon: 44.5, lat: -23.5, level: 1, hasPort: true },
    ],
  },

  // ======================== ASIA (27 países) ========================
  {
    id: 'turkey',
    name: 'Turquía',
    capital: 'Ankara',
    continent: 'Asia',
    lon: 33.5,
    lat: 39.5,
    tier: 2,
    colorHex: '#e11d48',
    borderGlowHex: '#fb7185',
    flagColors: ['#dc2626', '#f8fafc', '#dc2626'],
    flagLayout: 'sun',
    hasPort: true,
    hasAirfield: true,
    extraCities: [
      { id: 'istanbul', name: 'Estambul', lon: 28.5, lat: 40.5, level: 2, hasPort: true, hasAirfield: true },
      { id: 'erzurum', name: 'Erzurum', lon: 41.0, lat: 39.5, level: 1 },
    ],
  },
  {
    id: 'syria',
    name: 'Siria',
    capital: 'Damasco',
    continent: 'Asia',
    lon: 38.5,
    lat: 35.0,
    tier: 3,
    colorHex: '#a855f7',
    borderGlowHex: '#c084fc',
    flagColors: ['#dc2626', '#f8fafc', '#0f172a'],
    flagLayout: 'horizontal',
  },
  {
    id: 'israel',
    name: 'Israel',
    capital: 'Jerusalén',
    continent: 'Asia',
    lon: 35.5,
    lat: 31.5,
    tier: 3,
    colorHex: '#3b82f6',
    borderGlowHex: '#60a5fa',
    flagColors: ['#f8fafc', '#1d4ed8', '#f8fafc'],
    flagLayout: 'horizontal',
    hasPort: true,
  },
  {
    id: 'iraq',
    name: 'Irak',
    capital: 'Bagdad',
    continent: 'Asia',
    lon: 44.0,
    lat: 33.2,
    tier: 3,
    colorHex: '#f97316',
    borderGlowHex: '#fb923c',
    flagColors: ['#dc2626', '#f8fafc', '#0f172a'],
    flagLayout: 'horizontal',
    extraCities: [
      { id: 'basra', name: 'Basora', lon: 46.8, lat: 30.2, level: 1, hasPort: true },
    ],
  },
  {
    id: 'saudi_arabia',
    name: 'Arabia Saudí',
    capital: 'Riad',
    continent: 'Asia',
    lon: 46.5,
    lat: 24.5,
    tier: 2,
    colorHex: '#15803d',
    borderGlowHex: '#4ade80',
    flagColors: ['#15803d', '#f8fafc', '#15803d'],
    flagLayout: 'sun',
    hasPort: true,
    hasAirfield: true,
    extraCities: [
      { id: 'jeddah', name: 'Yeda', lon: 39.5, lat: 22.0, level: 2, hasPort: true },
      { id: 'dammam', name: 'Dammam', lon: 51.0, lat: 24.5, level: 2, hasPort: true },
      { id: 'tabuk', name: 'Tabuk', lon: 38.0, lat: 28.5, level: 1 },
    ],
  },
  {
    id: 'yemen',
    name: 'Yemen',
    capital: 'Saná',
    continent: 'Asia',
    lon: 44.5,
    lat: 15.0,
    tier: 3,
    colorHex: '#ef4444',
    borderGlowHex: '#f87171',
    flagColors: ['#dc2626', '#f8fafc', '#0f172a'],
    flagLayout: 'horizontal',
    hasPort: true,
    extraCities: [
      { id: 'mukalla', name: 'Mukalla', lon: 49.5, lat: 15.5, level: 1, hasPort: true },
    ],
  },
  {
    id: 'oman',
    name: 'Omán',
    capital: 'Mascate',
    continent: 'Asia',
    lon: 57.5,
    lat: 22.5,
    tier: 3,
    colorHex: '#06b6d4',
    borderGlowHex: '#67e8f9',
    flagColors: ['#f8fafc', '#dc2626', '#16a34a'],
    flagLayout: 'horizontal',
    hasPort: true,
    extraCities: [
      { id: 'salalah', name: 'Salalah', lon: 54.0, lat: 17.5, level: 1, hasPort: true },
    ],
  },
  {
    id: 'iran',
    name: 'Irán',
    capital: 'Teherán',
    continent: 'Asia',
    lon: 51.5,
    lat: 35.5,
    tier: 2,
    colorHex: '#9333ea',
    borderGlowHex: '#c084fc',
    flagColors: ['#15803d', '#f8fafc', '#dc2626'],
    flagLayout: 'horizontal',
    hasPort: true,
    hasAirfield: true,
    extraCities: [
      { id: 'mashhad', name: 'Mashhad', lon: 59.5, lat: 35.5, level: 2 },
      { id: 'isfahan', name: 'Isfahán', lon: 52.0, lat: 31.5, level: 2 },
      { id: 'bandar_abbas', name: 'Bandar Abás', lon: 57.0, lat: 27.5, level: 1, hasPort: true },
    ],
  },
  {
    id: 'afghanistan',
    name: 'Afganistán',
    capital: 'Kabul',
    continent: 'Asia',
    lon: 69.0,
    lat: 34.5,
    tier: 3,
    colorHex: '#d97706',
    borderGlowHex: '#fbbf24',
    flagColors: ['#0f172a', '#dc2626', '#16a34a'],
    flagLayout: 'vertical',
    extraCities: [
      { id: 'herat', name: 'Herat', lon: 62.5, lat: 34.0, level: 1 },
      { id: 'kandahar', name: 'Kandahar', lon: 65.5, lat: 31.2, level: 1 },
    ],
  },
  {
    id: 'kazakhstan',
    name: 'Kazajistán',
    capital: 'Astaná',
    continent: 'Asia',
    lon: 71.4,
    lat: 51.2,
    tier: 2,
    colorHex: '#06b6d4',
    borderGlowHex: '#67e8f9',
    flagColors: ['#06b6d4', '#facc15', '#06b6d4'],
    flagLayout: 'sun',
    extraCities: [
      { id: 'almaty', name: 'Almatý', lon: 78.0, lat: 44.0, level: 2, hasAirfield: true },
      { id: 'atyrau', name: 'Atyrau', lon: 52.5, lat: 47.0, level: 1, hasPort: true },
      { id: 'aktobe', name: 'Aktobe', lon: 59.0, lat: 49.5, level: 1 },
      { id: 'shymkent', name: 'Shymkent', lon: 68.5, lat: 44.5, level: 1 },
    ],
  },
  {
    id: 'uzbekistan',
    name: 'Uzbekistán',
    capital: 'Taskent',
    continent: 'Asia',
    lon: 69.0,
    lat: 41.2,
    tier: 3,
    colorHex: '#14b8a6',
    borderGlowHex: '#2dd4bf',
    flagColors: ['#0284c7', '#f8fafc', '#16a34a'],
    flagLayout: 'horizontal',
    extraCities: [
      { id: 'ashgabat', name: 'Asjabad', lon: 59.0, lat: 39.0, level: 1 },
      { id: 'samarkand', name: 'Samarcanda', lon: 64.5, lat: 40.5, level: 1 },
    ],
  },
  {
    id: 'pakistan',
    name: 'Pakistán',
    capital: 'Islamabad',
    continent: 'Asia',
    lon: 73.0,
    lat: 33.5,
    tier: 2,
    colorHex: '#10b981',
    borderGlowHex: '#34d399',
    flagColors: ['#f8fafc', '#15803d', '#15803d'],
    flagLayout: 'vertical',
    hasPort: true,
    extraCities: [
      { id: 'karachi', name: 'Karachi', lon: 67.0, lat: 25.5, level: 2, hasPort: true, hasAirfield: true },
      { id: 'quetta', name: 'Quetta', lon: 67.0, lat: 29.5, level: 1 },
    ],
  },
  {
    id: 'india',
    name: 'India',
    capital: 'Nueva Delhi',
    continent: 'Asia',
    lon: 77.2,
    lat: 28.6,
    tier: 1,
    colorHex: '#f97316',
    borderGlowHex: '#fb923c',
    flagColors: ['#f97316', '#f8fafc', '#15803d'],
    flagLayout: 'horizontal',
    hasPort: true,
    hasAirfield: true,
    extraCities: [
      { id: 'mumbai', name: 'Bombay', lon: 73.5, lat: 19.0, level: 3, hasPort: true, hasAirfield: true },
      { id: 'kolkata', name: 'Calcuta', lon: 87.5, lat: 23.0, level: 2, hasPort: true, hasAirfield: true },
      { id: 'hyderabad', name: 'Hyderabad', lon: 79.0, lat: 17.5, level: 2 },
      { id: 'chennai', name: 'Chennai', lon: 80.2, lat: 12.5, level: 2, hasPort: true },
      { id: 'ahmedabad', name: 'Ahmedabad', lon: 72.5, lat: 23.5, level: 2 },
      { id: 'bangalore', name: 'Bangalore', lon: 76.5, lat: 11.5, level: 2 },
    ],
  },
  {
    id: 'nepal',
    name: 'Nepal',
    capital: 'Katmandú',
    continent: 'Asia',
    lon: 84.5,
    lat: 28.2,
    tier: 3,
    colorHex: '#ec4899',
    borderGlowHex: '#f472b6',
    flagColors: ['#dc2626', '#1d4ed8', '#f8fafc'],
    flagLayout: 'horizontal',
  },
  {
    id: 'bangladesh',
    name: 'Bangladés',
    capital: 'Daca',
    continent: 'Asia',
    lon: 90.4,
    lat: 24.0,
    tier: 3,
    colorHex: '#22c55e',
    borderGlowHex: '#4ade80',
    flagColors: ['#15803d', '#dc2626', '#15803d'],
    flagLayout: 'sun',
    hasPort: true,
  },
  {
    id: 'myanmar',
    name: 'Myanmar',
    capital: 'Naipyidó',
    continent: 'Asia',
    lon: 96.2,
    lat: 20.5,
    tier: 3,
    colorHex: '#eab308',
    borderGlowHex: '#fde047',
    flagColors: ['#facc15', '#16a34a', '#dc2626'],
    flagLayout: 'horizontal',
    hasPort: true,
    extraCities: [
      { id: 'yangon', name: 'Rangún', lon: 96.5, lat: 16.5, level: 2, hasPort: true },
      { id: 'mandalay', name: 'Mandalay', lon: 96.5, lat: 24.0, level: 1 },
    ],
  },
  {
    id: 'mongolia',
    name: 'Mongolia',
    capital: 'Ulán Bator',
    continent: 'Asia',
    lon: 106.9,
    lat: 47.9,
    tier: 3,
    colorHex: '#84cc16',
    borderGlowHex: '#a3e635',
    flagColors: ['#dc2626', '#1d4ed8', '#dc2626'],
    flagLayout: 'vertical',
    extraCities: [
      { id: 'choibalsan', name: 'Choibalsan', lon: 114.5, lat: 47.5, level: 1 },
      { id: 'hovd', name: 'Hovd', lon: 93.0, lat: 47.5, level: 1 },
    ],
  },
  {
    id: 'china',
    name: 'China',
    capital: 'Pekín',
    continent: 'Asia',
    lon: 116.4,
    lat: 39.9,
    tier: 1,
    colorHex: '#dc2626',
    borderGlowHex: '#f87171',
    flagColors: ['#dc2626', '#facc15', '#dc2626'],
    flagLayout: 'sun',
    hasPort: true,
    hasAirfield: true,
    extraCities: [
      { id: 'shanghai', name: 'Shanghái', lon: 120.5, lat: 31.2, level: 3, hasPort: true, hasAirfield: true },
      { id: 'guangzhou', name: 'Cantón', lon: 114.0, lat: 23.5, level: 2, hasPort: true, hasAirfield: true },
      { id: 'wuhan', name: 'Wuhan', lon: 114.0, lat: 30.5, level: 2 },
      { id: 'chengdu', name: 'Chengdú', lon: 104.0, lat: 30.7, level: 2, hasAirfield: true },
      { id: 'xian', name: 'Xi\'an', lon: 108.9, lat: 35.0, level: 2 },
      { id: 'shenyang', name: 'Shenyang', lon: 123.4, lat: 42.0, level: 2 },
      { id: 'harbin', name: 'Harbin', lon: 126.6, lat: 46.5, level: 2, hasAirfield: true },
      { id: 'kunming', name: 'Kunming', lon: 102.7, lat: 25.0, level: 2 },
      { id: 'lanzhou', name: 'Lanzhou', lon: 102.5, lat: 37.0, level: 1 },
      { id: 'urumqi', name: 'Ürümqi', lon: 87.6, lat: 43.8, level: 2, hasAirfield: true },
      { id: 'kashgar', name: 'Kasgar', lon: 78.0, lat: 39.5, level: 1 },
      { id: 'lhasa', name: 'Lhasa', lon: 91.1, lat: 30.0, level: 1 },
    ],
  },
  {
    id: 'taiwan',
    name: 'Taiwán',
    capital: 'Taipéi',
    continent: 'Asia',
    lon: 121.0,
    lat: 23.8,
    tier: 3,
    colorHex: '#0ea5e9',
    borderGlowHex: '#38bdf8',
    flagColors: ['#1d4ed8', '#dc2626', '#f8fafc'],
    flagLayout: 'horizontal',
    hasPort: true,
  },
  {
    id: 'north_korea',
    name: 'Corea del Norte',
    capital: 'Pionyang',
    continent: 'Asia',
    lon: 126.5,
    lat: 40.0,
    tier: 3,
    colorHex: '#be123c',
    borderGlowHex: '#fb7185',
    flagColors: ['#1d4ed8', '#dc2626', '#1d4ed8'],
    flagLayout: 'horizontal',
    hasPort: true,
  },
  {
    id: 'south_korea',
    name: 'Corea del Sur',
    capital: 'Seúl',
    continent: 'Asia',
    lon: 127.8,
    lat: 36.5,
    tier: 2,
    colorHex: '#38bdf8',
    borderGlowHex: '#7dd3fc',
    flagColors: ['#f8fafc', '#dc2626', '#1d4ed8'],
    flagLayout: 'sun',
    hasPort: true,
    hasAirfield: true,
  },
  {
    id: 'japan',
    name: 'Japón',
    capital: 'Tokio',
    continent: 'Asia',
    lon: 139.7,
    lat: 36.0,
    tier: 1,
    colorHex: '#f43f5e',
    borderGlowHex: '#fb7185',
    flagColors: ['#f8fafc', '#dc2626', '#f8fafc'],
    flagLayout: 'sun',
    hasPort: true,
    hasAirfield: true,
    extraCities: [
      { id: 'osaka', name: 'Osaka', lon: 135.5, lat: 34.5, level: 2, hasPort: true, hasAirfield: true },
      { id: 'sapporo', name: 'Sapporo', lon: 142.0, lat: 43.2, level: 2, hasPort: true },
      { id: 'nagasaki', name: 'Nagasaki', lon: 130.5, lat: 32.8, level: 2, hasPort: true },
    ],
  },
  {
    id: 'thailand',
    name: 'Tailandia',
    capital: 'Bangkok',
    continent: 'Asia',
    lon: 100.5,
    lat: 14.0,
    tier: 3,
    colorHex: '#a855f7',
    borderGlowHex: '#c084fc',
    flagColors: ['#dc2626', '#1e3a8a', '#f8fafc'],
    flagLayout: 'horizontal',
    hasPort: true,
    extraCities: [
      { id: 'chiang_mai', name: 'Chiang Mai', lon: 99.5, lat: 18.8, level: 1 },
      { id: 'phnom_penh', name: 'Nom Pen', lon: 104.9, lat: 12.0, level: 1 },
    ],
  },
  {
    id: 'vietnam',
    name: 'Vietnam',
    capital: 'Hanói',
    continent: 'Asia',
    lon: 105.8,
    lat: 20.5,
    tier: 3,
    colorHex: '#f59e0b',
    borderGlowHex: '#fbbf24',
    flagColors: ['#dc2626', '#facc15', '#dc2626'],
    flagLayout: 'sun',
    hasPort: true,
    extraCities: [
      { id: 'ho_chi_minh', name: 'Ho Chi Minh', lon: 107.2, lat: 11.2, level: 2, hasPort: true, hasAirfield: true },
    ],
  },
  {
    id: 'malaysia',
    name: 'Malasia',
    capital: 'Kuala Lumpur',
    continent: 'Asia',
    lon: 102.0,
    lat: 3.5,
    tier: 3,
    colorHex: '#0284c7',
    borderGlowHex: '#38bdf8',
    flagColors: ['#1d4ed8', '#dc2626', '#facc15'],
    flagLayout: 'horizontal',
    hasPort: true,
    extraCities: [
      { id: 'kuching', name: 'Kuching', lon: 114.5, lat: 3.5, level: 1, hasPort: true },
    ],
  },
  {
    id: 'philippines',
    name: 'Filipinas',
    capital: 'Manila',
    continent: 'Asia',
    lon: 121.0,
    lat: 15.0,
    tier: 3,
    colorHex: '#6366f1',
    borderGlowHex: '#818cf8',
    flagColors: ['#1d4ed8', '#facc15', '#dc2626'],
    flagLayout: 'horizontal',
    hasPort: true,
    extraCities: [
      { id: 'davao', name: 'Dávao', lon: 125.5, lat: 7.5, level: 1, hasPort: true },
    ],
  },
  {
    id: 'indonesia',
    name: 'Indonesia',
    capital: 'Yakarta',
    continent: 'Asia',
    lon: 107.5,
    lat: -6.8,
    tier: 2,
    colorHex: '#ec4899',
    borderGlowHex: '#f472b6',
    flagColors: ['#dc2626', '#f8fafc', '#f8fafc'],
    flagLayout: 'horizontal',
    hasPort: true,
    hasAirfield: true,
    extraCities: [
      { id: 'medan', name: 'Medán', lon: 99.0, lat: 2.5, level: 2, hasPort: true },
      { id: 'surabaya', name: 'Surabaya', lon: 113.5, lat: -7.5, level: 2, hasPort: true },
      { id: 'balikpapan', name: 'Balikpapan', lon: 115.5, lat: -1.2, level: 1, hasPort: true },
      { id: 'makassar', name: 'Makassar', lon: 120.5, lat: -3.5, level: 1, hasPort: true },
      { id: 'jayapura', name: 'Jayapura', lon: 138.0, lat: -4.0, level: 1, hasPort: true },
    ],
  },

  // ======================== OCEANÍA (3 países) ========================
  {
    id: 'papua',
    name: 'Papúa N. Guinea',
    capital: 'Port Moresby',
    continent: 'Oceanía',
    lon: 147.0,
    lat: -9.0,
    tier: 3,
    colorHex: '#d97706',
    borderGlowHex: '#fbbf24',
    flagColors: ['#0f172a', '#dc2626', '#facc15'],
    flagLayout: 'horizontal',
    hasPort: true,
    extraCities: [
      { id: 'lae', name: 'Lae', lon: 143.5, lat: -5.5, level: 1, hasPort: true },
    ],
  },
  {
    id: 'australia',
    name: 'Australia',
    capital: 'Canberra',
    continent: 'Oceanía',
    lon: 149.1,
    lat: -35.3,
    tier: 1,
    colorHex: '#0d9488',
    borderGlowHex: '#2dd4bf',
    flagColors: ['#1e3a8a', '#f8fafc', '#dc2626'],
    flagLayout: 'cross',
    hasPort: true,
    hasAirfield: true,
    extraCities: [
      { id: 'melbourne', name: 'Melbourne', lon: 144.0, lat: -37.5, level: 2, hasPort: true },
      { id: 'brisbane', name: 'Brisbane', lon: 152.5, lat: -27.5, level: 2, hasPort: true, hasAirfield: true },
      { id: 'cairns', name: 'Cairns', lon: 145.5, lat: -18.0, level: 1, hasPort: true },
      { id: 'darwin', name: 'Darwin', lon: 131.0, lat: -13.5, level: 2, hasPort: true, hasAirfield: true },
      { id: 'perth', name: 'Perth', lon: 116.5, lat: -31.5, level: 2, hasPort: true, hasAirfield: true },
      { id: 'port_hedland', name: 'Broome', lon: 122.0, lat: -20.5, level: 1, hasPort: true },
      { id: 'adelaide', name: 'Adelaida', lon: 138.0, lat: -33.5, level: 2, hasPort: true },
      { id: 'alice_springs', name: 'Alice Springs', lon: 134.0, lat: -24.0, level: 1 },
    ],
  },
  {
    id: 'new_zealand',
    name: 'Nueva Zelanda',
    capital: 'Wellington',
    continent: 'Oceanía',
    lon: 175.0,
    lat: -41.0,
    tier: 3,
    colorHex: '#0284c7',
    borderGlowHex: '#38bdf8',
    flagColors: ['#1e3a8a', '#dc2626', '#f8fafc'],
    flagLayout: 'cross',
    hasPort: true,
    extraCities: [
      { id: 'auckland', name: 'Auckland', lon: 175.0, lat: -37.0, level: 2, hasPort: true, hasAirfield: true },
      { id: 'christchurch', name: 'Christchurch', lon: 170.5, lat: -44.5, level: 1, hasPort: true },
    ],
  },
];

// Lazy resolution of city coordinates on the authentic 168x92 Natural Earth raster
let cachedCountries: WcCountryDef[] | null = null;
let cachedCountryMap: Record<string, WcCountryDef> | null = null;

function buildResolvedCountries(): WcCountryDef[] {
  if (cachedCountries) return cachedCountries;

  const raster = getNaturalEarthRaster();
  const usedCityHexes = new Set<string>();
  const placedCoords: Array<{ col: number; row: number }> = [];

  // Pre-index all land hexes per country for fast O(|countryTiles|) lookup
  const tilesByCountry = new Map<string, Array<{ col: number; row: number }>>();
  for (let r = 1; r < WORLD_ROWS - 1; r++) {
    for (let c = 1; c < WORLD_COLS - 1; c++) {
      const cid = raster.tileCountryMap[hexKey(c, r)];
      if (!cid) continue;
      let list = tilesByCountry.get(cid);
      if (!list) {
        list = [];
        tilesByCountry.set(cid, list);
      }
      list.push({ col: c, row: r });
    }
  }

  const hasMinSeparation = (col: number, row: number, minDist: number): boolean => {
    for (let i = 0; i < placedCoords.length; i++) {
      if (hexDistance(col, row, placedCoords[i].col, placedCoords[i].row) < minDist) {
        return false;
      }
    }
    return true;
  };

  const resolveUniqueCityCoord = (
    countryId: string,
    lon: number,
    lat: number,
    preferMinDist: number,
    allowFallbackAdjacent: boolean
  ): { col: number; row: number } | null => {
    const ideal = lonLatToGrid(lon, lat);
    const idealKey = hexKey(ideal.col, ideal.row);
    if (
      raster.tileCountryMap[idealKey] === countryId &&
      !usedCityHexes.has(idealKey) &&
      hasMinSeparation(ideal.col, ideal.row, preferMinDist)
    ) {
      usedCityHexes.add(idealKey);
      placedCoords.push(ideal);
      return ideal;
    }

    const candidates = tilesByCountry.get(countryId) ?? [];

    // First pass: find closest hex inside country respecting preferMinDist
    let best: { col: number; row: number } | null = null;
    let bestD2 = Number.POSITIVE_INFINITY;
    for (let i = 0; i < candidates.length; i++) {
      const pt = candidates[i];
      const k = hexKey(pt.col, pt.row);
      if (usedCityHexes.has(k)) continue;
      if (!hasMinSeparation(pt.col, pt.row, preferMinDist)) continue;
      const d2 = (pt.col - ideal.col) ** 2 + (pt.row - ideal.row) ** 2;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = pt;
      }
    }

    // Second pass (for capitals or when allowed): closest unused hex in country
    if (!best && allowFallbackAdjacent) {
      for (let i = 0; i < candidates.length; i++) {
        const pt = candidates[i];
        const k = hexKey(pt.col, pt.row);
        if (usedCityHexes.has(k)) continue;
        const d2 = (pt.col - ideal.col) ** 2 + (pt.row - ideal.row) ** 2;
        if (d2 < bestD2) {
          bestD2 = d2;
          best = pt;
        }
      }
    }

    if (!best && allowFallbackAdjacent) {
      best = ideal;
    }

    if (best) {
      usedCityHexes.add(hexKey(best.col, best.row));
      placedCoords.push(best);
    }
    return best;
  };

  // Pass 1: Place all 95 sovereign capitals first so capitals always get prime coordinates
  const resolvedCapitals = new Map<string, { col: number; row: number }>();
  for (const raw of RAW_WORLD_COUNTRIES) {
    const cap = resolveUniqueCityCoord(raw.id, raw.lon, raw.lat, 2, true)!;
    resolvedCapitals.set(raw.id, cap);
  }

  // Pass 2: Place all WC3-style extra cities with clean min-distance >= 2 breathing room
  cachedCountries = RAW_WORLD_COUNTRIES.map((raw) => {
    const cap = resolvedCapitals.get(raw.id)!;
    const extraCities: NonNullable<WcCountryDef['extraCities']> = [];
    if (raw.extraCities) {
      for (const ec of raw.extraCities) {
        const pos = resolveUniqueCityCoord(raw.id, ec.lon, ec.lat, 2, false);
        if (pos) {
          extraCities.push({
            id: ec.id,
            name: ec.name,
            col: pos.col,
            row: pos.row,
            level: ec.level,
            hasPort: ec.hasPort,
            hasAirfield: ec.hasAirfield,
          });
        }
      }
    }
    return {
      id: raw.id,
      name: raw.name,
      capital: raw.capital,
      continent: raw.continent,
      col: cap.col,
      row: cap.row,
      tier: raw.tier,
      colorHex: raw.colorHex,
      borderGlowHex: raw.borderGlowHex,
      flagColors: raw.flagColors,
      flagLayout: raw.flagLayout,
      hasPort: raw.hasPort,
      hasAirfield: raw.hasAirfield,
      extraCities: extraCities.length > 0 ? extraCities : undefined,
    };
  });

  return cachedCountries;
}

export const WORLD_COUNTRIES: WcCountryDef[] = buildResolvedCountries();

export const WORLD_COUNTRY_MAP: Record<string, WcCountryDef> = (() => {
  if (cachedCountryMap) return cachedCountryMap;
  cachedCountryMap = Object.fromEntries(WORLD_COUNTRIES.map((c) => [c.id, c]));
  return cachedCountryMap;
})();

export const WORLD_TERRAIN_BASE: string[] = getNaturalEarthRaster().terrainRows;

interface WcEraCountryOverride {
  name?: string;
  shortLabel?: string;
  capital?: string;
  tier?: 1 | 2 | 3;
  colorHex?: string;
  borderGlowHex?: string;
  flagColors?: [string, string, string];
  flagLayout?: WcFlagLayout;
}

interface WcHistoricalEraDefinition {
  /** Maps annexed, colonial, or occupied country ID -> its ruling sovereign country ID in this year */
  annexedBy: Record<string, string>;
  /** Custom historical territory label for annexed/colonial regions */
  territoryLabels?: Record<string, string>;
  /** Sovereign country name, capital, flag, and map color overrides for this year */
  overrides: Record<string, WcEraCountryOverride>;
  /** Political bloc alignment for sovereign nations in this year */
  blocs: Record<string, WcPoliticalBloc>;
}

const ERA_DEFINITIONS: Record<WcHistoricalYear, WcHistoricalEraDefinition> = {
  // =========================================================================
  // 1939 — ESTALLIDO DE LA SEGUNDA GUERRA MUNDIAL (Septiembre 1939)
  // =========================================================================
  1939: {
    annexedBy: {
      // Unión Soviética (URSS)
      ukraine: 'russia',
      belarus: 'russia',
      kazakhstan: 'russia',
      uzbekistan: 'russia',
      // Tercer Reich (Anschluss 1938 + Bohemia-Moravia 1939)
      austria: 'germany',
      czechia: 'germany',
      // Imperio del Japón (Corea y Formosa)
      north_korea: 'japan',
      south_korea: 'japan',
      taiwan: 'japan',
      // Reino de Italia (Libia y África Oriental Italiana)
      libya: 'italy',
      ethiopia: 'italy',
      somalia: 'italy',
      // Raj Británico (Imperio de la India + Birmania)
      pakistan: 'india',
      bangladesh: 'india',
      myanmar: 'india',
      // Imperio Colonial Británico
      nigeria: 'uk',
      kenya: 'uk',
      tanzania: 'uk',
      sudan: 'uk',
      malaysia: 'uk',
      guyana: 'uk',
      oman: 'uk',
      yemen: 'uk',
      israel: 'uk',
      // Imperio Colonial Francés
      algeria: 'france',
      morocco: 'france',
      tunisia: 'france',
      mali: 'france',
      chad: 'france',
      cameroon: 'france',
      madagascar: 'france',
      vietnam: 'france',
      syria: 'france',
      // Congo Belga, Indias Neerlandesas, África Portuguesa, etc.
      congo: 'belgium',
      indonesia: 'netherlands',
      angola: 'portugal',
      mozambique: 'portugal',
      namibia: 'south_africa',
      philippines: 'usa',
      papua: 'australia',
      greenland: 'denmark',
      iceland: 'denmark',
    },
    territoryLabels: {
      ukraine: 'RSS de Ucrania',
      belarus: 'RSS de Bielorrusia',
      kazakhstan: 'RSS de Kazajistán',
      uzbekistan: 'RSS de Uzbekistán',
      austria: 'Ostmark (Austria)',
      czechia: 'Bohemia y Moravia',
      north_korea: 'Corea del Norte (Chōsen)',
      south_korea: 'Corea del Sur (Chōsen)',
      taiwan: 'Formosa (Taiwán)',
      libya: 'Libia Italiana',
      ethiopia: 'África Oriental Italiana',
      somalia: 'Somalia Italiana',
      pakistan: 'Sind y Punyab',
      bangladesh: 'Bengala Oriental',
      myanmar: 'Birmania Británica',
      nigeria: 'Nigeria Británica',
      kenya: 'África Oriental Británica',
      tanzania: 'Tanganica',
      sudan: 'Sudán Anglo-Egipcio',
      malaysia: 'Malaya y Singapur',
      israel: 'Mandato de Palestina',
      algeria: 'Argelia Francesa',
      morocco: 'Marruecos Francés',
      tunisia: 'Túnez Francés',
      mali: 'África Occ. Francesa',
      chad: 'África Ecuat. Francesa',
      vietnam: 'Indochina Francesa',
      syria: 'Mandato de Siria',
      congo: 'Congo Belga',
      indonesia: 'Indias Neerlandesas',
      angola: 'Angola Portuguesa',
      mozambique: 'Mozambique Portugués',
      philippines: 'Mancomunidad de Filipinas',
    },
    overrides: {
      germany: {
        name: 'Tercer Reich (Alemania)',
        shortLabel: 'TERCER REICH',
        capital: 'Berlín',
        tier: 1,
        colorHex: '#475569',
        borderGlowHex: '#94a3b8',
        flagColors: ['#dc2626', '#f8fafc', '#0f172a'],
        flagLayout: 'reich_cross',
      },
      russia: {
        name: 'Unión Soviética (URSS)',
        shortLabel: 'URSS',
        capital: 'Moscú',
        tier: 1,
        colorHex: '#dc2626',
        borderGlowHex: '#f87171',
        flagColors: ['#b91c1c', '#facc15', '#b91c1c'],
        flagLayout: 'soviet',
      },
      japan: {
        name: 'Imperio del Japón',
        shortLabel: 'IMP. JAPÓN',
        capital: 'Tokio',
        tier: 1,
        colorHex: '#e11d48',
        borderGlowHex: '#fb7185',
        flagColors: ['#f8fafc', '#dc2626', '#dc2626'],
        flagLayout: 'rising_sun',
      },
      italy: {
        name: 'Reino de Italia',
        shortLabel: 'REINO ITALIA',
        capital: 'Roma',
        tier: 1,
        colorHex: '#15803d',
        borderGlowHex: '#4ade80',
        flagColors: ['#16a34a', '#f8fafc', '#dc2626'],
        flagLayout: 'italy_kingdom',
      },
      uk: {
        name: 'Imperio Británico (R. Unido)',
        shortLabel: 'IMP. BRITÁNICO',
        capital: 'Londres',
        tier: 1,
      },
      france: {
        name: 'Imperio Francés (III Rep.)',
        shortLabel: 'IMP. FRANCÉS',
        capital: 'París',
        tier: 1,
      },
      india: {
        name: 'Raj Británico (India)',
        shortLabel: 'RAJ BRITÁNICO',
        capital: 'Nueva Delhi',
        tier: 1,
        colorHex: '#d97706',
        borderGlowHex: '#fbbf24',
        flagColors: ['#b91c1c', '#1e3a8a', '#facc15'],
        flagLayout: 'british_ensign',
      },
      china: {
        name: 'República de China',
        shortLabel: 'REP. CHINA',
        capital: 'Chongqing',
        tier: 1,
        colorHex: '#2563eb',
        borderGlowHex: '#60a5fa',
        flagColors: ['#dc2626', '#1d4ed8', '#f8fafc'],
        flagLayout: 'canton',
      },
      canada: {
        name: 'Dominio de Canadá',
        shortLabel: 'CANADÁ',
        flagColors: ['#dc2626', '#1e3a8a', '#f8fafc'],
        flagLayout: 'british_ensign',
      },
      spain: {
        name: 'España (Estado Español)',
        shortLabel: 'ESPAÑA',
        flagColors: ['#dc2626', '#facc15', '#dc2626'],
        flagLayout: 'spain_eagle',
      },
      egypt: {
        name: 'Reino de Egipto',
        shortLabel: 'EGIPTO',
        flagColors: ['#15803d', '#f8fafc', '#15803d'],
        flagLayout: 'crescent',
      },
      south_africa: {
        name: 'Unión Sudafricana',
        shortLabel: 'SUDÁFRICA',
        flagColors: ['#f97316', '#f8fafc', '#1d4ed8'],
        flagLayout: 'horizontal',
      },
      iran: {
        name: 'Irán Imperial (Persia)',
        shortLabel: 'PERSIA / IRÁN',
        flagColors: ['#16a34a', '#f8fafc', '#dc2626'],
        flagLayout: 'iran_lion',
      },
      iraq: {
        name: 'Reino de Irak',
        shortLabel: 'IRAK',
        flagColors: ['#0f172a', '#f8fafc', '#16a34a'],
        flagLayout: 'horizontal',
      },
      serbia: {
        name: 'Reino de Yugoslavia',
        shortLabel: 'YUGOSLAVIA',
        capital: 'Belgrado',
        flagColors: ['#1d4ed8', '#f8fafc', '#dc2626'],
        flagLayout: 'horizontal',
      },
      poland: {
        name: 'Segunda Rep. Polaca',
        shortLabel: 'POLONIA',
      },
      hungary: { name: 'Reino de Hungría', shortLabel: 'HUNGRÍA' },
      romania: { name: 'Reino de Rumanía', shortLabel: 'RUMANÍA' },
      bulgaria: { name: 'Reino de Bulgaria', shortLabel: 'BULGARIA' },
      thailand: { name: 'Reino de Siam (Tailandia)', shortLabel: 'SIAM' },
    },
    blocs: {
      // Aliados + Comintern contra el Eje
      uk: 'allies',
      france: 'allies',
      russia: 'allies',
      usa: 'allies',
      china: 'allies',
      poland: 'allies',
      india: 'allies',
      canada: 'allies',
      australia: 'allies',
      new_zealand: 'allies',
      south_africa: 'allies',
      egypt: 'allies',
      belgium: 'allies',
      netherlands: 'allies',
      norway: 'allies',
      denmark: 'allies',
      greece: 'allies',
      serbia: 'allies',
      mongolia: 'allies',
      // Potencias del Eje
      germany: 'pact',
      japan: 'pact',
      italy: 'pact',
      hungary: 'pact',
      romania: 'pact',
      bulgaria: 'pact',
      thailand: 'pact',
    },
  },

  // =========================================================================
  // 1942 — APOGEO DEL EJE Y GUERRA TOTAL (Máxima expansión 1942)
  // =========================================================================
  1942: {
    annexedBy: {
      // Europa ocupada por el Tercer Reich en 1942
      france: 'germany',
      poland: 'germany',
      belgium: 'germany',
      netherlands: 'germany',
      denmark: 'germany',
      norway: 'germany',
      austria: 'germany',
      czechia: 'germany',
      ukraine: 'germany',
      belarus: 'germany',
      serbia: 'germany',
      greece: 'germany',
      // Asia y Pacífico ocupados por el Imperio del Japón en 1942
      north_korea: 'japan',
      south_korea: 'japan',
      taiwan: 'japan',
      philippines: 'japan',
      indonesia: 'japan',
      malaysia: 'japan',
      myanmar: 'japan',
      vietnam: 'japan',
      papua: 'japan',
      // Norte de África bajo el Reino de Italia
      libya: 'italy',
      tunisia: 'italy',
      // Unión Soviética (URSS)
      kazakhstan: 'russia',
      uzbekistan: 'russia',
      // Francia Libre (con capital en Argel y África Ecuatorial Francesa)
      morocco: 'algeria',
      mali: 'algeria',
      chad: 'algeria',
      cameroon: 'algeria',
      madagascar: 'algeria',
      syria: 'algeria',
      // Raj Británico
      pakistan: 'india',
      bangladesh: 'india',
      // Imperio Británico
      nigeria: 'uk',
      kenya: 'uk',
      tanzania: 'uk',
      sudan: 'uk',
      somalia: 'uk',
      israel: 'uk',
      oman: 'uk',
      yemen: 'uk',
      guyana: 'uk',
      iceland: 'uk',
      // Portugal, Sudáfrica y EE. UU.
      angola: 'portugal',
      mozambique: 'portugal',
      namibia: 'south_africa',
      greenland: 'usa',
    },
    territoryLabels: {
      france: 'Francia Ocupada',
      poland: 'Gobierno General (Polonia)',
      ukraine: 'RK Ukraine (Ocupada)',
      belarus: 'RK Ostland (Bielorrusia)',
      norway: 'RK Norwegen',
      netherlands: 'RK Niederlande',
      belgium: 'Bélgica Ocupada',
      serbia: 'Yugoslavia Ocupada',
      greece: 'Grecia Ocupada',
      philippines: 'Filipinas (Ocup. Japonesa)',
      indonesia: 'Indias Or. (Ocup. Japonesa)',
      malaysia: 'Malaya y Singapur (Ocup.)',
      myanmar: 'Birmania (Ocup. Japonesa)',
      vietnam: 'Indochina (Ocup. Japonesa)',
      libya: 'Libia Italiana',
      tunisia: 'Túnez (Eje)',
      morocco: 'Marruecos (Francia Libre)',
      mali: 'África Occ. (Francia Libre)',
      chad: 'África Ecuat. (Francia Libre)',
    },
    overrides: {
      germany: {
        name: 'Tercer Reich (Gran Alemania)',
        shortLabel: 'TERCER REICH',
        capital: 'Berlín',
        tier: 1,
        colorHex: '#475569',
        borderGlowHex: '#94a3b8',
        flagColors: ['#dc2626', '#f8fafc', '#0f172a'],
        flagLayout: 'reich_cross',
      },
      japan: {
        name: 'Imperio del Japón (Gran Asia)',
        shortLabel: 'IMP. JAPÓN',
        capital: 'Tokio',
        tier: 1,
        colorHex: '#e11d48',
        borderGlowHex: '#fb7185',
        flagColors: ['#f8fafc', '#dc2626', '#dc2626'],
        flagLayout: 'rising_sun',
      },
      italy: {
        name: 'Reino de Italia',
        shortLabel: 'REINO ITALIA',
        capital: 'Roma',
        tier: 1,
        colorHex: '#15803d',
        borderGlowHex: '#4ade80',
        flagColors: ['#16a34a', '#f8fafc', '#dc2626'],
        flagLayout: 'italy_kingdom',
      },
      russia: {
        name: 'Unión Soviética (URSS)',
        shortLabel: 'URSS',
        capital: 'Moscú',
        tier: 1,
        colorHex: '#dc2626',
        borderGlowHex: '#f87171',
        flagColors: ['#b91c1c', '#facc15', '#b91c1c'],
        flagLayout: 'soviet',
      },
      algeria: {
        name: 'Francia Libre (De Gaulle)',
        shortLabel: 'FRANCIA LIBRE',
        capital: 'Argel',
        tier: 2,
        colorHex: '#2563eb',
        borderGlowHex: '#60a5fa',
        flagColors: ['#1d4ed8', '#f8fafc', '#dc2626'],
        flagLayout: 'vertical',
      },
      congo: {
        name: 'Congo Belga (Bélgica Libre)',
        shortLabel: 'CONGO BELGA',
        capital: 'Léopoldville',
        tier: 3,
        flagColors: ['#0f172a', '#facc15', '#dc2626'],
        flagLayout: 'vertical',
      },
      uk: {
        name: 'Imperio Británico (R. Unido)',
        shortLabel: 'IMP. BRITÁNICO',
        capital: 'Londres',
        tier: 1,
      },
      india: {
        name: 'Raj Británico (India)',
        shortLabel: 'RAJ BRITÁNICO',
        capital: 'Nueva Delhi',
        tier: 1,
        colorHex: '#d97706',
        borderGlowHex: '#fbbf24',
        flagColors: ['#b91c1c', '#1e3a8a', '#facc15'],
        flagLayout: 'british_ensign',
      },
      china: {
        name: 'República de China',
        shortLabel: 'REP. CHINA',
        capital: 'Chongqing',
        tier: 1,
        colorHex: '#2563eb',
        borderGlowHex: '#60a5fa',
        flagColors: ['#dc2626', '#1d4ed8', '#f8fafc'],
        flagLayout: 'canton',
      },
      canada: {
        name: 'Dominio de Canadá',
        shortLabel: 'CANADÁ',
        flagColors: ['#dc2626', '#1e3a8a', '#f8fafc'],
        flagLayout: 'british_ensign',
      },
      spain: {
        name: 'España (Estado Español)',
        shortLabel: 'ESPAÑA',
        flagColors: ['#dc2626', '#facc15', '#dc2626'],
        flagLayout: 'spain_eagle',
      },
      egypt: {
        name: 'Reino de Egipto',
        shortLabel: 'EGIPTO',
        flagColors: ['#15803d', '#f8fafc', '#15803d'],
        flagLayout: 'crescent',
      },
      south_africa: {
        name: 'Unión Sudafricana',
        shortLabel: 'SUDÁFRICA',
        flagColors: ['#f97316', '#f8fafc', '#1d4ed8'],
        flagLayout: 'horizontal',
      },
      iran: {
        name: 'Irán Imperial',
        shortLabel: 'IRÁN',
        flagColors: ['#16a34a', '#f8fafc', '#dc2626'],
        flagLayout: 'iran_lion',
      },
      iraq: {
        name: 'Reino de Irak',
        shortLabel: 'IRAK',
        flagColors: ['#0f172a', '#f8fafc', '#16a34a'],
        flagLayout: 'horizontal',
      },
      ethiopia: {
        name: 'Imperio de Etiopía',
        shortLabel: 'ETIOPÍA',
      },
      hungary: { name: 'Reino de Hungría', shortLabel: 'HUNGRÍA' },
      romania: { name: 'Reino de Rumanía', shortLabel: 'RUMANÍA' },
      bulgaria: { name: 'Reino de Bulgaria', shortLabel: 'BULGARIA' },
      thailand: { name: 'Reino de Siam (Tailandia)', shortLabel: 'SIAM' },
    },
    blocs: {
      // Naciones Unidas / Aliados en 1942
      usa: 'allies',
      russia: 'allies',
      uk: 'allies',
      algeria: 'allies', // Francia Libre
      congo: 'allies', // Bélgica Libre
      china: 'allies',
      india: 'allies',
      canada: 'allies',
      australia: 'allies',
      new_zealand: 'allies',
      south_africa: 'allies',
      brazil: 'allies',
      mexico: 'allies',
      cuba: 'allies',
      panama: 'allies',
      dominican_rep: 'allies',
      guatemala: 'allies',
      egypt: 'allies',
      iraq: 'allies',
      iran: 'allies',
      ethiopia: 'allies',
      mongolia: 'allies',
      // Potencias del Eje en su máxima expansión (1942)
      germany: 'pact',
      japan: 'pact',
      italy: 'pact',
      finland: 'pact',
      hungary: 'pact',
      romania: 'pact',
      bulgaria: 'pact',
      thailand: 'pact',
    },
  },

  // =========================================================================
  // 1950 — INICIO DE LA GUERRA FRÍA Y GUERRA DE COREA (1950)
  // =========================================================================
  1950: {
    annexedBy: {
      // Unión Soviética (URSS)
      ukraine: 'russia',
      belarus: 'russia',
      kazakhstan: 'russia',
      uzbekistan: 'russia',
      // Pakistán Oriental forma parte de Pakistán (1947-1971)
      bangladesh: 'pakistan',
      // Imperio Británico en África, Malaya y Guayana (1950)
      nigeria: 'uk',
      kenya: 'uk',
      tanzania: 'uk',
      sudan: 'uk',
      malaysia: 'uk',
      guyana: 'uk',
      oman: 'uk',
      yemen: 'uk',
      // Unión Francesa en África (1950)
      algeria: 'france',
      morocco: 'france',
      tunisia: 'france',
      mali: 'france',
      chad: 'france',
      cameroon: 'france',
      madagascar: 'france',
      // Congo Belga y África Portuguesa
      congo: 'belgium',
      angola: 'portugal',
      mozambique: 'portugal',
      namibia: 'south_africa',
      papua: 'australia',
      greenland: 'denmark',
    },
    territoryLabels: {
      ukraine: 'RSS de Ucrania',
      belarus: 'RSS de Bielorrusia',
      kazakhstan: 'RSS de Kazajistán',
      uzbekistan: 'RSS de Uzbekistán',
      bangladesh: 'Pakistán Oriental',
      algeria: 'Argelia Francesa',
      morocco: 'Protectorado de Marruecos',
      mali: 'África Occ. Francesa',
      chad: 'África Ecuat. Francesa',
      nigeria: 'Nigeria Británica',
      kenya: 'Kenia Británica',
      malaysia: 'Malaya Británica',
      congo: 'Congo Belga',
      angola: 'Angola Portuguesa',
      mozambique: 'Mozambique Portugués',
    },
    overrides: {
      russia: {
        name: 'Unión Soviética (URSS)',
        shortLabel: 'URSS',
        capital: 'Moscú',
        tier: 1,
        colorHex: '#dc2626',
        borderGlowHex: '#f87171',
        flagColors: ['#b91c1c', '#facc15', '#b91c1c'],
        flagLayout: 'soviet',
      },
      china: {
        name: 'Rep. Popular China',
        shortLabel: 'RP CHINA',
        capital: 'Pekín',
        tier: 1,
        colorHex: '#e11d48',
        borderGlowHex: '#fb7185',
        flagColors: ['#dc2626', '#facc15', '#dc2626'],
        flagLayout: 'china_stars',
      },
      taiwan: {
        name: 'Rep. de China (Taiwán)',
        shortLabel: 'ROC TAIWÁN',
        capital: 'Taipéi',
        tier: 2,
        flagColors: ['#dc2626', '#1d4ed8', '#f8fafc'],
        flagLayout: 'canton',
      },
      germany: {
        name: 'Alemania Occidental (RFA)',
        shortLabel: 'ALEMANIA (RFA)',
        capital: 'Bonn',
        tier: 2,
        flagColors: ['#0f172a', '#dc2626', '#facc15'],
        flagLayout: 'horizontal',
      },
      canada: {
        name: 'Dominio de Canadá',
        shortLabel: 'CANADÁ',
        flagColors: ['#dc2626', '#1e3a8a', '#f8fafc'],
        flagLayout: 'british_ensign',
      },
      spain: {
        name: 'España (Estado Español)',
        shortLabel: 'ESPAÑA',
        flagColors: ['#dc2626', '#facc15', '#dc2626'],
        flagLayout: 'spain_eagle',
      },
      egypt: {
        name: 'Reino de Egipto',
        shortLabel: 'EGIPTO',
        flagColors: ['#15803d', '#f8fafc', '#15803d'],
        flagLayout: 'crescent',
      },
      south_africa: {
        name: 'Unión Sudafricana',
        shortLabel: 'SUDÁFRICA',
        flagColors: ['#f97316', '#f8fafc', '#1d4ed8'],
        flagLayout: 'horizontal',
      },
      iran: {
        name: 'Irán Imperial (Pahlaví)',
        shortLabel: 'IRÁN IMPERIAL',
        flagColors: ['#16a34a', '#f8fafc', '#dc2626'],
        flagLayout: 'iran_lion',
      },
      iraq: {
        name: 'Reino de Irak',
        shortLabel: 'IRAK',
        flagColors: ['#0f172a', '#f8fafc', '#16a34a'],
        flagLayout: 'horizontal',
      },
      libya: {
        name: 'Reino de Libia',
        shortLabel: 'LIBIA',
        flagColors: ['#dc2626', '#0f172a', '#16a34a'],
        flagLayout: 'crescent',
      },
      serbia: {
        name: 'RFS de Yugoslavia',
        shortLabel: 'YUGOSLAVIA',
        capital: 'Belgrado',
        flagColors: ['#1d4ed8', '#f8fafc', '#dc2626'],
        flagLayout: 'yugoslav_star',
      },
      czechia: {
        name: 'Checoslovaquia',
        shortLabel: 'CHECOSLOVAQUIA',
        capital: 'Praga',
      },
      myanmar: {
        name: 'Unión de Birmania',
        shortLabel: 'BIRMANIA',
        capital: 'Rangún',
        flagColors: ['#dc2626', '#1d4ed8', '#f8fafc'],
        flagLayout: 'canton',
      },
      vietnam: {
        name: 'Vietnam del Norte (RDV)',
        shortLabel: 'VIETNAM',
        capital: 'Hanói',
      },
      poland: { name: 'RP de Polonia', shortLabel: 'POLONIA' },
      hungary: { name: 'RP de Hungría', shortLabel: 'HUNGRÍA' },
      romania: { name: 'RP de Rumanía', shortLabel: 'RUMANÍA' },
      bulgaria: { name: 'RP de Bulgaria', shortLabel: 'BULGARIA' },
    },
    blocs: {
      // Bloque Occidental (OTAN y Comando de la ONU en 1950)
      usa: 'allies',
      uk: 'allies',
      france: 'allies',
      canada: 'allies',
      germany: 'allies',
      italy: 'allies',
      belgium: 'allies',
      netherlands: 'allies',
      denmark: 'allies',
      norway: 'allies',
      portugal: 'allies',
      iceland: 'allies',
      greece: 'allies',
      turkey: 'allies',
      japan: 'allies',
      south_korea: 'allies',
      taiwan: 'allies',
      philippines: 'allies',
      australia: 'allies',
      new_zealand: 'allies',
      south_africa: 'allies',
      israel: 'allies',
      colombia: 'allies',
      thailand: 'allies',
      brazil: 'allies',
      cuba: 'allies',
      panama: 'allies',
      dominican_rep: 'allies',
      // Bloque Soviético (Cominform 1950)
      russia: 'pact',
      china: 'pact',
      north_korea: 'pact',
      poland: 'pact',
      czechia: 'pact',
      hungary: 'pact',
      romania: 'pact',
      bulgaria: 'pact',
      mongolia: 'pact',
      vietnam: 'pact',
    },
  },

  // =========================================================================
  // 1960 — APOGEO DE LA GUERRA FRÍA Y EL AÑO DE ÁFRICA (1960)
  // =========================================================================
  1960: {
    annexedBy: {
      // Unión Soviética (URSS)
      ukraine: 'russia',
      belarus: 'russia',
      kazakhstan: 'russia',
      uzbekistan: 'russia',
      // República Árabe Unida (Egipto + Siria 1958-1961)
      syria: 'egypt',
      // Pakistán Oriental (Bangladés hasta 1971)
      bangladesh: 'pakistan',
      // Argelia Francesa (hasta 1962)
      algeria: 'france',
      // Colonias británicas remanentes en 1960 (Kenia, Tanganica, Guayana, Golfo)
      kenya: 'uk',
      tanzania: 'uk',
      guyana: 'uk',
      oman: 'uk',
      yemen: 'uk',
      // África Portuguesa y África del Sudoeste
      angola: 'portugal',
      mozambique: 'portugal',
      namibia: 'south_africa',
      papua: 'australia',
      greenland: 'denmark',
    },
    territoryLabels: {
      ukraine: 'RSS de Ucrania',
      belarus: 'RSS de Bielorrusia',
      kazakhstan: 'RSS de Kazajistán',
      uzbekistan: 'RSS de Uzbekistán',
      syria: 'Región Norte (Siria - RAU)',
      bangladesh: 'Pakistán Oriental',
      algeria: 'Argelia Francesa',
      kenya: 'Kenia Británica',
      tanzania: 'Tanganica Británica',
      angola: 'Angola Portuguesa',
      mozambique: 'Mozambique Portugués',
      namibia: 'África del Sudoeste',
    },
    overrides: {
      russia: {
        name: 'Unión Soviética (URSS)',
        shortLabel: 'URSS',
        capital: 'Moscú',
        tier: 1,
        colorHex: '#dc2626',
        borderGlowHex: '#f87171',
        flagColors: ['#b91c1c', '#facc15', '#b91c1c'],
        flagLayout: 'soviet',
      },
      china: {
        name: 'Rep. Popular China',
        shortLabel: 'RP CHINA',
        capital: 'Pekín',
        tier: 1,
        flagColors: ['#dc2626', '#facc15', '#dc2626'],
        flagLayout: 'china_stars',
      },
      taiwan: {
        name: 'Rep. de China (Taiwán)',
        shortLabel: 'ROC TAIWÁN',
        capital: 'Taipéi',
        flagColors: ['#dc2626', '#1d4ed8', '#f8fafc'],
        flagLayout: 'canton',
      },
      germany: {
        name: 'Alemania Occidental (RFA)',
        shortLabel: 'ALEMANIA (RFA)',
        capital: 'Bonn',
        flagColors: ['#0f172a', '#dc2626', '#facc15'],
        flagLayout: 'horizontal',
      },
      canada: {
        name: 'Dominio de Canadá',
        shortLabel: 'CANADÁ',
        flagColors: ['#dc2626', '#1e3a8a', '#f8fafc'],
        flagLayout: 'british_ensign',
      },
      spain: {
        name: 'España (Estado Español)',
        shortLabel: 'ESPAÑA',
        flagColors: ['#dc2626', '#facc15', '#dc2626'],
        flagLayout: 'spain_eagle',
      },
      egypt: {
        name: 'Rep. Árabe Unida (Egipto-Siria)',
        shortLabel: 'R.A.U. (EGIPTO)',
        capital: 'El Cairo',
        tier: 2,
        flagColors: ['#dc2626', '#f8fafc', '#0f172a'],
        flagLayout: 'horizontal',
      },
      congo: {
        name: 'Rep. del Congo (Léopoldville)',
        shortLabel: 'CONGO (1960)',
        capital: 'Léopoldville',
        flagColors: ['#0284c7', '#facc15', '#0284c7'],
        flagLayout: 'sun',
      },
      south_africa: {
        name: 'Unión Sudafricana',
        shortLabel: 'SUDÁFRICA',
        flagColors: ['#f97316', '#f8fafc', '#1d4ed8'],
        flagLayout: 'horizontal',
      },
      iran: {
        name: 'Irán Imperial (Pahlaví)',
        shortLabel: 'IRÁN IMPERIAL',
        flagColors: ['#16a34a', '#f8fafc', '#dc2626'],
        flagLayout: 'iran_lion',
      },
      iraq: {
        name: 'República de Irak',
        shortLabel: 'IRAK',
        flagColors: ['#dc2626', '#f8fafc', '#0f172a'],
        flagLayout: 'horizontal',
      },
      libya: {
        name: 'Reino de Libia',
        shortLabel: 'LIBIA',
        flagColors: ['#dc2626', '#0f172a', '#16a34a'],
        flagLayout: 'crescent',
      },
      serbia: {
        name: 'RFS de Yugoslavia',
        shortLabel: 'YUGOSLAVIA',
        capital: 'Belgrado',
        flagColors: ['#1d4ed8', '#f8fafc', '#dc2626'],
        flagLayout: 'yugoslav_star',
      },
      czechia: {
        name: 'Checoslovaquia (RSSC)',
        shortLabel: 'CHECOSLOVAQUIA',
        capital: 'Praga',
      },
      myanmar: {
        name: 'Unión de Birmania',
        shortLabel: 'BIRMANIA',
        capital: 'Rangún',
        flagColors: ['#dc2626', '#1d4ed8', '#f8fafc'],
        flagLayout: 'canton',
      },
      vietnam: {
        name: 'Vietnam del Norte (RDV)',
        shortLabel: 'VIETNAM',
        capital: 'Hanói',
      },
      poland: { name: 'RP de Polonia', shortLabel: 'POLONIA' },
      hungary: { name: 'RP de Hungría', shortLabel: 'HUNGRÍA' },
      romania: { name: 'RP de Rumanía', shortLabel: 'RUMANÍA' },
      bulgaria: { name: 'RP de Bulgaria', shortLabel: 'BULGARIA' },
    },
    blocs: {
      // OTAN, SEATO, CENTO y Aliados Occidentales (1960)
      usa: 'allies',
      uk: 'allies',
      france: 'allies',
      germany: 'allies',
      italy: 'allies',
      canada: 'allies',
      belgium: 'allies',
      netherlands: 'allies',
      denmark: 'allies',
      norway: 'allies',
      portugal: 'allies',
      iceland: 'allies',
      greece: 'allies',
      turkey: 'allies',
      japan: 'allies',
      south_korea: 'allies',
      taiwan: 'allies',
      philippines: 'allies',
      thailand: 'allies',
      malaysia: 'allies',
      australia: 'allies',
      new_zealand: 'allies',
      pakistan: 'allies',
      iran: 'allies',
      israel: 'allies',
      south_africa: 'allies',
      colombia: 'allies',
      chile: 'allies',
      panama: 'allies',
      dominican_rep: 'allies',
      // Pacto de Varsovia y Bloque Socialista (1960, incluye Cuba revolucionaria)
      russia: 'pact',
      china: 'pact',
      poland: 'pact',
      czechia: 'pact',
      hungary: 'pact',
      romania: 'pact',
      bulgaria: 'pact',
      north_korea: 'pact',
      vietnam: 'pact',
      mongolia: 'pact',
      cuba: 'pact',
    },
  },

  // =========================================================================
  // 1990 — FIN DE LA GUERRA FRÍA, REUNIFICACIÓN ALEMANA Y URSS (1990)
  // =========================================================================
  1990: {
    annexedBy: {
      // En 1990 la Unión Soviética aún integra a Ucrania, Bielorrusia, Kazajistán y Uzbekistán (hasta dic. 1991)
      ukraine: 'russia',
      belarus: 'russia',
      kazakhstan: 'russia',
      uzbekistan: 'russia',
    },
    territoryLabels: {
      ukraine: 'RSS de Ucrania (URSS)',
      belarus: 'RSS de Bielorrusia (URSS)',
      kazakhstan: 'RSS de Kazajistán (URSS)',
      uzbekistan: 'RSS de Uzbekistán (URSS)',
    },
    overrides: {
      russia: {
        name: 'Unión Soviética (URSS 1990)',
        shortLabel: 'URSS',
        capital: 'Moscú',
        tier: 1,
        colorHex: '#dc2626',
        borderGlowHex: '#f87171',
        flagColors: ['#b91c1c', '#facc15', '#b91c1c'],
        flagLayout: 'soviet',
      },
      china: {
        name: 'Rep. Popular China',
        shortLabel: 'CHINA',
        capital: 'Pekín',
        flagColors: ['#dc2626', '#facc15', '#dc2626'],
        flagLayout: 'china_stars',
      },
      germany: {
        name: 'Alemania (Reunificada 1990)',
        shortLabel: 'ALEMANIA',
        capital: 'Berlín',
        tier: 1,
      },
      czechia: {
        name: 'Rep. Fed. Checa y Eslovaca',
        shortLabel: 'CHECOSLOVAQUIA',
        capital: 'Praga',
      },
      serbia: {
        name: 'RFS de Yugoslavia',
        shortLabel: 'YUGOSLAVIA',
        capital: 'Belgrado',
        flagColors: ['#1d4ed8', '#f8fafc', '#dc2626'],
        flagLayout: 'yugoslav_star',
      },
      congo: {
        name: 'República del Zaire',
        shortLabel: 'ZAIRE',
        capital: 'Kinsasa',
        colorHex: '#16a34a',
        borderGlowHex: '#4ade80',
        flagColors: ['#16a34a', '#facc15', '#dc2626'],
        flagLayout: 'sun',
      },
      libya: {
        name: 'Gran Yamahiriya Árabe Libia',
        shortLabel: 'LIBIA',
        capital: 'Trípoli',
        flagColors: ['#16a34a', '#15803d', '#16a34a'],
        flagLayout: 'horizontal',
      },
      iraq: {
        name: 'Irak Baazista (1990)',
        shortLabel: 'IRAK',
        capital: 'Bagdad',
        flagColors: ['#dc2626', '#f8fafc', '#0f172a'],
        flagLayout: 'horizontal',
      },
      south_africa: {
        name: 'Sudáfrica (1990)',
        shortLabel: 'SUDÁFRICA',
        capital: 'Pretoria',
        flagColors: ['#f97316', '#f8fafc', '#1d4ed8'],
        flagLayout: 'horizontal',
      },
      myanmar: {
        name: 'Birmania (Myanmar)',
        shortLabel: 'BIRMANIA',
        capital: 'Rangún',
        flagColors: ['#dc2626', '#1d4ed8', '#f8fafc'],
        flagLayout: 'canton',
      },
    },
    blocs: {
      // Coalición Occidental / OTAN (1990)
      usa: 'allies',
      uk: 'allies',
      france: 'allies',
      germany: 'allies',
      italy: 'allies',
      spain: 'allies',
      canada: 'allies',
      greenland: 'allies',
      belgium: 'allies',
      netherlands: 'allies',
      denmark: 'allies',
      norway: 'allies',
      portugal: 'allies',
      iceland: 'allies',
      greece: 'allies',
      turkey: 'allies',
      japan: 'allies',
      south_korea: 'allies',
      taiwan: 'allies',
      philippines: 'allies',
      thailand: 'allies',
      australia: 'allies',
      new_zealand: 'allies',
      israel: 'allies',
      saudi_arabia: 'allies',
      egypt: 'allies',
      morocco: 'allies',
      pakistan: 'allies',
      colombia: 'allies',
      chile: 'allies',
      panama: 'allies',
      // URSS y Regímenes Aliados (1990)
      russia: 'pact',
      china: 'pact',
      north_korea: 'pact',
      vietnam: 'pact',
      cuba: 'pact',
      iraq: 'pact',
      libya: 'pact',
      syria: 'pact',
      mongolia: 'pact',
      afghanistan: 'pact',
      angola: 'pact',
      ethiopia: 'pact',
      yemen: 'pact',
    },
  },

  // =========================================================================
  // 2026 — ERA CONTEMPORÁNEA MULTIPOLAR (95 Naciones Soberanas)
  // =========================================================================
  2026: {
    annexedBy: {},
    overrides: {
      china: {
        flagColors: ['#dc2626', '#facc15', '#dc2626'],
        flagLayout: 'china_stars',
      },
    },
    blocs: COUNTRY_POLITICAL_BLOC,
  },
};

const eraCountriesCache = new Map<WcHistoricalYear, WcCountryDef[]>();
const eraCountryMapCache = new Map<WcHistoricalYear, Record<string, WcCountryDef>>();

export function getEraRawToSovereignMap(
  eraYear: WcHistoricalYear = activeWorldEra
): Record<string, string> {
  return ERA_DEFINITIONS[eraYear]?.annexedBy ?? {};
}

export function resolveEraSovereign(
  countryId: string,
  eraYear: WcHistoricalYear = activeWorldEra
): string {
  const annexedBy = ERA_DEFINITIONS[eraYear]?.annexedBy;
  return annexedBy?.[countryId] ?? countryId;
}

export function getEraTerritoryLabel(
  rawCountryId: string,
  eraYear: WcHistoricalYear = activeWorldEra
): string | undefined {
  return ERA_DEFINITIONS[eraYear]?.territoryLabels?.[rawCountryId];
}

export function getEraCountries(eraYear: WcHistoricalYear = activeWorldEra): WcCountryDef[] {
  const cached = eraCountriesCache.get(eraYear);
  if (cached) return cached;

  const eraDef = ERA_DEFINITIONS[eraYear] ?? ERA_DEFINITIONS[2026];
  const baseList = buildResolvedCountries();

  // Group annexed territories by their ruling sovereign country in this era
  const annexedBySov = new Map<string, WcCountryDef[]>();
  for (const base of baseList) {
    const sovId = eraDef.annexedBy[base.id];
    if (sovId) {
      let arr = annexedBySov.get(sovId);
      if (!arr) {
        arr = [];
        annexedBySov.set(sovId, arr);
      }
      arr.push(base);
    }
  }

  const result: WcCountryDef[] = [];
  for (const base of baseList) {
    if (eraDef.annexedBy[base.id]) continue; // Annexed/occupied/colonial territory in this year

    const ov = eraDef.overrides[base.id];
    const subordinates = annexedBySov.get(base.id) ?? [];
    const mergedExtraCities: NonNullable<WcCountryDef['extraCities']> = base.extraCities
      ? [...base.extraCities]
      : [];
    const controlledTerritoryNames: string[] = [];

    for (const sub of subordinates) {
      const label = eraDef.territoryLabels?.[sub.id] ?? sub.name;
      controlledTerritoryNames.push(label);
      mergedExtraCities.push({
        id: `era_${eraYear}_cap_${sub.id}`,
        name: sub.capital,
        col: sub.col,
        row: sub.row,
        level: sub.tier === 1 ? 2 : 1,
        hasPort: sub.hasPort,
        hasAirfield: sub.hasAirfield,
      });
      if (sub.extraCities) {
        for (const sec of sub.extraCities) {
          mergedExtraCities.push({ ...sec });
        }
      }
    }

    result.push({
      ...base,
      name: ov?.name ?? base.name,
      shortLabel: ov?.shortLabel ?? base.shortLabel,
      capital: ov?.capital ?? base.capital,
      tier: ov?.tier ?? base.tier,
      colorHex: ov?.colorHex ?? base.colorHex,
      borderGlowHex: ov?.borderGlowHex ?? base.borderGlowHex,
      flagColors: ov?.flagColors ?? base.flagColors,
      flagLayout: ov?.flagLayout ?? base.flagLayout,
      controlledTerritoryNames:
        controlledTerritoryNames.length > 0 ? controlledTerritoryNames : undefined,
      extraCities: mergedExtraCities.length > 0 ? mergedExtraCities : undefined,
    });
  }

  eraCountriesCache.set(eraYear, result);
  return result;
}

export function getEraCountryMap(
  eraYear: WcHistoricalYear = activeWorldEra
): Record<string, WcCountryDef> {
  const cached = eraCountryMapCache.get(eraYear);
  if (cached) return cached;

  const list = getEraCountries(eraYear);
  const map: Record<string, WcCountryDef> = Object.fromEntries(list.map((c) => [c.id, c]));
  const annexedBy = getEraRawToSovereignMap(eraYear);
  for (const [subId, sovId] of Object.entries(annexedBy)) {
    if (map[sovId]) {
      map[subId] = map[sovId];
    }
  }
  eraCountryMapCache.set(eraYear, map);
  return map;
}

export function getActiveWorldCountryMap(): Record<string, WcCountryDef> {
  return getEraCountryMap(activeWorldEra);
}

export function getCountryBloc(
  countryId: string,
  eraYear: WcHistoricalYear = activeWorldEra
): WcPoliticalBloc {
  const sovId = resolveEraSovereign(countryId, eraYear);
  const eraDef = ERA_DEFINITIONS[eraYear] ?? ERA_DEFINITIONS[2026];
  return eraDef.blocs[sovId] ?? 'non_aligned';
}

export function getInitialCountryFaction(
  countryId: string,
  playerCountryId: string,
  eraYear: WcHistoricalYear = activeWorldEra
): WcFaction {
  const sovTarget = resolveEraSovereign(countryId, eraYear);
  const sovPlayer = resolveEraSovereign(playerCountryId, eraYear);
  if (sovTarget === sovPlayer) return 'player';
  const playerBloc = getCountryBloc(sovPlayer, eraYear);
  const targetBloc = getCountryBloc(sovTarget, eraYear);

  if (playerBloc === 'allies') {
    if (targetBloc === 'allies') return 'ally';
    if (targetBloc === 'pact') return 'enemy';
    return 'neutral';
  }
  if (playerBloc === 'pact') {
    if (targetBloc === 'pact') return 'ally';
    if (targetBloc === 'allies') return 'enemy';
    return 'neutral';
  }
  if (targetBloc === 'pact') return 'enemy';
  if (targetBloc === 'non_aligned') return 'ally';
  return 'neutral';
}

export interface WcWorldDiplomacySummary {
  bloc: WcPoliticalBloc;
  allies: number;
  enemies: number;
  neutrals: number;
  allyNames: string[];
  enemyNames: string[];
}

export function getWorldDiplomacySummary(
  playerCountryId: string,
  eraYear: WcHistoricalYear = activeWorldEra
): WcWorldDiplomacySummary {
  const sovPlayer = resolveEraSovereign(playerCountryId, eraYear);
  const bloc = getCountryBloc(sovPlayer, eraYear);
  const countries = getEraCountries(eraYear);
  let allies = 0;
  let enemies = 0;
  let neutrals = 0;
  const allyNames: string[] = [];
  const enemyNames: string[] = [];

  for (const c of countries) {
    if (c.id === sovPlayer) continue;
    const f = getInitialCountryFaction(c.id, sovPlayer, eraYear);
    if (f === 'ally') {
      allies++;
      if (allyNames.length < 6) allyNames.push(c.name);
    } else if (f === 'enemy') {
      enemies++;
      if (enemyNames.length < 6) enemyNames.push(c.name);
    } else {
      neutrals++;
    }
  }
  return { bloc, allies, enemies, neutrals, allyNames, enemyNames };
}

const COUNTRY_GENERALS: Partial<Record<string, WcGeneralId>> = {
  usa: 'patton',
  uk: 'montgomery',
  france: 'de_gaulle',
  algeria: 'juin',
  germany: 'manstein',
  austria: 'model',
  russia: 'zhukov',
  china: 'xue_yue',
  taiwan: 'sun_liren',
  japan: 'yamashita',
  spain: 'guderian',
  portugal: 'alexander',
  italy: 'messe',
  brazil: 'mascarenhas',
  india: 'cariappa',
  australia: 'blamey',
  new_zealand: 'blamey',
  finland: 'mannerheim',
  poland: 'anders',
  ukraine: 'vatutin',
  belarus: 'rokossovsky',
  canada: 'crerar',
  egypt: 'nasser',
  libya: 'rommel',
  tunisia: 'kesselring',
  morocco: 'de_lattre',
  philippines: 'macarthur',
  malaysia: 'slim',
  myanmar: 'stilwell',
  vietnam: 'giap',
  indonesia: 'imamura',
  norway: 'student',
  sweden: 'mannerheim',
  denmark: 'donitz',
  netherlands: 'bradley',
  belgium: 'eisenhower',
  czechia: 'konev',
  hungary: 'paulus',
  romania: 'antonescu',
  bulgaria: 'voronov',
  serbia: 'tito',
  greece: 'alexander',
  turkey: 'wavell',
  iran: 'auckinleck',
  iraq: 'auckinleck',
  saudi_arabia: 'wavell',
  israel: 'nasser',
  south_africa: 'auckinleck',
  ethiopia: 'graziani',
  somalia: 'graziani',
  south_korea: 'ridgway',
  north_korea: 'peng_dehuai',
  mongolia: 'timoshenko',
  kazakhstan: 'govorov',
  mexico: 'marshall',
  argentina: 'clark',
  chile: 'brooke',
  colombia: 'clark',
  peru: 'mascarenhas',
};

const COUNTRY_NAVAL_GENERALS: Partial<Record<string, WcGeneralId>> = {
  usa: 'nimitz',
  uk: 'cunningham',
  japan: 'yamamoto',
  germany: 'donitz',
  russia: 'kuznetsov',
  france: 'mountbatten',
  italy: 'raeder',
  australia: 'koga',
  china: 'spruance',
  canada: 'king',
  brazil: 'halsey',
};

/**
 * Generates a full playable World Conquest campaign on the 168x92 Natural Earth 1:50m
 * world map for ANY chosen sovereign country and ANY historical year (1939, 1942, 1950, 1960, 1990, 2026)!
 */
export function buildWorldConquestCampaign(
  playerCountryId: string,
  eraYear: WcHistoricalYear = activeWorldEra
): WcCampaignDef {
  setActiveWorldEra(eraYear);
  const eraCountries = getEraCountries(eraYear);
  const eraCountryMap = getEraCountryMap(eraYear);
  const rawToSov = getEraRawToSovereignMap(eraYear);
  const eraBlocInfo = getEraBlocInfo(eraYear);

  const sovPlayerId = resolveEraSovereign(playerCountryId, eraYear);
  const playerCountry = eraCountryMap[sovPlayerId] ?? eraCountries[0];
  const diplomacySummary = getWorldDiplomacySummary(playerCountry.id, eraYear);
  const playerBlocInfo = eraBlocInfo[diplomacySummary.bloc];

  const raster = getNaturalEarthRaster();
  const grid = raster.terrainRows.map((row) => row.split(''));
  const tileCountryMap: Record<string, string> = {};
  for (const [k, rawCid] of Object.entries(raster.tileCountryMap)) {
    tileCountryMap[k] = rawToSov[rawCid] ?? rawCid;
  }

  const ensureLand = (c: number, r: number, countryId: string) => {
    if (r >= 0 && r < WORLD_ROWS && c >= 0 && c < WORLD_COLS) {
      grid[r][c] = 'C';
      tileCountryMap[hexKey(c, r)] = countryId;
    }
  };

  for (const country of eraCountries) {
    ensureLand(country.col, country.row, country.id);
    if (country.extraCities) {
      for (const ec of country.extraCities) {
        ensureLand(ec.col, ec.row, country.id);
      }
    }
  }

  const terrainRows = grid.map((r) => r.join(''));
  const cities: Array<Omit<WcCity, 'hp' | 'maxHp'>> = [];
  const units: Array<{
    type: WcUnitType;
    owner: WcFaction;
    countryId: string;
    col: number;
    row: number;
    generalId?: WcGeneralId;
  }> = [];

  const occupiedHexes = new Set<string>();
  const countryInitialOwner: Record<string, WcFaction> = {};

  const findFreeNeighbor = (
    col: number,
    row: number,
    wantOcean: boolean,
    preferCountryId?: string
  ): { col: number; row: number } | null => {
    const dirsEven = [
      [1, 0],
      [0, 1],
      [-1, 1],
      [-1, 0],
      [-1, -1],
      [0, -1],
    ];
    const dirsOdd = [
      [1, 0],
      [1, 1],
      [0, 1],
      [-1, 0],
      [0, -1],
      [1, -1],
    ];
    const dirs = row & 1 ? dirsOdd : dirsEven;

    let fallback: { col: number; row: number } | null = null;
    for (const [dc, dr] of dirs) {
      const nc = col + dc;
      const nr = row + dr;
      if (nc < 0 || nc >= WORLD_COLS || nr < 0 || nr >= WORLD_ROWS) continue;
      const ch = grid[nr][nc];
      const isOcean = ch === '~';
      const nk = hexKey(nc, nr);
      if (isOcean === wantOcean && !occupiedHexes.has(nk)) {
        if (!wantOcean && preferCountryId && tileCountryMap[nk] === preferCountryId) {
          return { col: nc, row: nr };
        }
        if (!fallback) fallback = { col: nc, row: nr };
      }
    }
    if (fallback) return fallback;

    for (let rad = 2; rad <= 3; rad++) {
      for (let dr = -rad; dr <= rad; dr++) {
        for (let dc = -rad; dc <= rad; dc++) {
          const nc = col + dc;
          const nr = row + dr;
          if (nc < 0 || nc >= WORLD_COLS || nr < 0 || nr >= WORLD_ROWS) continue;
          const ch = grid[nr][nc];
          const isOcean = ch === '~';
          const nk = hexKey(nc, nr);
          if (isOcean === wantOcean && !occupiedHexes.has(nk)) {
            if (!wantOcean && preferCountryId && tileCountryMap[nk] === preferCountryId) {
              return { col: nc, row: nr };
            }
            if (!fallback) fallback = { col: nc, row: nr };
          }
        }
      }
    }
    return fallback;
  };

  for (const country of eraCountries) {
    const isPlayer = country.id === playerCountry.id;
    const owner: WcFaction = getInitialCountryFaction(country.id, playerCountry.id, eraYear);
    countryInitialOwner[country.id] = owner;

    const capLevel: 1 | 2 | 3 = country.tier === 1 ? 3 : country.tier === 2 ? 2 : 1;

    cities.push({
      id: `cap_${country.id}`,
      name: country.capital,
      col: country.col,
      row: country.row,
      owner,
      countryId: country.id,
      countryName: country.name,
      level: capLevel,
      isObjective: owner === 'enemy' && country.tier === 1,
      hasFactory: true,
      hasAirfield: Boolean(country.hasAirfield || country.tier === 1),
      goldPerTurn: country.tier === 1 ? 65 : country.tier === 2 ? 48 : 34,
      indPerTurn: country.tier === 1 ? 28 : country.tier === 2 ? 20 : 14,
      techPerTurn: country.tier === 1 ? 10 : country.tier === 2 ? 7 : 5,
    });

    const garrisonType: WcUnitType = isPlayer
      ? 'heavy_tank'
      : country.tier === 1
      ? 'heavy_tank'
      : country.tier === 2
      ? 'tank'
      : 'infantry';

    const assignedLandGeneral: WcGeneralId | undefined = isPlayer
      ? COUNTRY_GENERALS[country.id] ?? 'patton'
      : country.tier <= 2
      ? COUNTRY_GENERALS[country.id]
      : undefined;

    units.push({
      type: garrisonType,
      owner,
      countryId: country.id,
      col: country.col,
      row: country.row,
      generalId: assignedLandGeneral,
    });
    occupiedHexes.add(hexKey(country.col, country.row));

    if (isPlayer) {
      const landTypes: WcUnitType[] = ['tank', 'tank', 'artillery', 'infantry'];
      for (const lt of landTypes) {
        const slot = findFreeNeighbor(country.col, country.row, false, country.id);
        if (slot) {
          units.push({
            type: lt,
            owner: 'player',
            countryId: country.id,
            col: slot.col,
            row: slot.row,
          });
          occupiedHexes.add(hexKey(slot.col, slot.row));
        }
      }
      const seaSlot1 = findFreeNeighbor(country.col, country.row, true);
      if (seaSlot1) {
        units.push({
          type: 'battleship',
          owner: 'player',
          countryId: country.id,
          col: seaSlot1.col,
          row: seaSlot1.row,
          generalId: COUNTRY_NAVAL_GENERALS[country.id] ?? 'nimitz',
        });
        occupiedHexes.add(hexKey(seaSlot1.col, seaSlot1.row));
      }
      const seaSlot2 = findFreeNeighbor(country.col, country.row, true);
      if (seaSlot2) {
        units.push({
          type: 'destroyer',
          owner: 'player',
          countryId: country.id,
          col: seaSlot2.col,
          row: seaSlot2.row,
        });
        occupiedHexes.add(hexKey(seaSlot2.col, seaSlot2.row));
      }
    } else if (country.tier === 1) {
      const slot = findFreeNeighbor(country.col, country.row, false, country.id);
      if (slot) {
        units.push({
          type: 'artillery',
          owner,
          countryId: country.id,
          col: slot.col,
          row: slot.row,
        });
        occupiedHexes.add(hexKey(slot.col, slot.row));
      }
      const seaSlot = findFreeNeighbor(country.col, country.row, true);
      if (seaSlot) {
        units.push({
          type: 'destroyer',
          owner,
          countryId: country.id,
          col: seaSlot.col,
          row: seaSlot.row,
          generalId: COUNTRY_NAVAL_GENERALS[country.id],
        });
        occupiedHexes.add(hexKey(seaSlot.col, seaSlot.row));
      }
    }

    if (country.extraCities) {
      for (const ec of country.extraCities) {
        cities.push({
          id: ec.id,
          name: ec.name,
          col: ec.col,
          row: ec.row,
          owner,
          countryId: country.id,
          countryName: country.name,
          level: ec.level,
          isObjective: false,
          hasFactory: true,
          hasAirfield: Boolean(ec.hasAirfield),
          goldPerTurn: ec.level === 3 ? 56 : ec.level === 2 ? 40 : 26,
          indPerTurn: ec.level === 3 ? 24 : ec.level === 2 ? 16 : 10,
          techPerTurn: ec.level === 3 ? 8 : ec.level === 2 ? 5 : 3,
        });

        if ((isPlayer || ec.level >= 2) && !occupiedHexes.has(hexKey(ec.col, ec.row))) {
          units.push({
            type: isPlayer
              ? ec.level >= 2
                ? 'tank'
                : 'infantry'
              : ec.level === 3
              ? 'tank'
              : 'infantry',
            owner,
            countryId: country.id,
            col: ec.col,
            row: ec.row,
          });
          occupiedHexes.add(hexKey(ec.col, ec.row));
        }
      }
    }
  }

  // Also ensure any annexed countryId keys in countryInitialOwner resolve to their sovereign's owner
  for (const [subId, sovId] of Object.entries(rawToSov)) {
    countryInitialOwner[subId] = countryInitialOwner[sovId] ?? 'neutral';
  }

  // ===== AUTHENTIC GLOBAL BASES PETROLERAS (OILFIELDS & REFINERIES) =====
  const RAW_WORLD_OIL_BASES: Array<{
    id: string;
    name: string;
    countryId: string;
    lon: number;
    lat: number;
    level: 1 | 2 | 3;
  }> = [
    // América del Norte
    { id: 'oil_permian', name: 'Cuenca Pérmica (Texas)', countryId: 'usa', lon: -102.0, lat: 31.8, level: 3 },
    { id: 'oil_bakken', name: 'Campo de Bakken', countryId: 'usa', lon: -103.0, lat: 47.5, level: 2 },
    { id: 'oil_prudhoe', name: 'Bahía Prudhoe (Alaska)', countryId: 'usa', lon: -148.5, lat: 69.5, level: 3 },
    { id: 'oil_gulf_us', name: 'Refinería Luisiana', countryId: 'usa', lon: -91.5, lat: 30.2, level: 2 },
    { id: 'oil_alberta', name: 'Arenas de Alberta', countryId: 'canada', lon: -111.5, lat: 56.8, level: 3 },
    { id: 'oil_newfoundland', name: 'Plataforma Hibernia', countryId: 'canada', lon: -56.0, lat: 49.0, level: 2 },
    { id: 'oil_campeche', name: 'Sonda de Campeche', countryId: 'mexico', lon: -93.2, lat: 18.2, level: 2 },
    { id: 'oil_tampico', name: 'Refinería Tampico', countryId: 'mexico', lon: -98.0, lat: 22.8, level: 2 },
    // América del Sur
    { id: 'oil_orinoco', name: 'Faja del Orinoco', countryId: 'venezuela', lon: -65.0, lat: 8.5, level: 3 },
    { id: 'oil_zulia', name: 'Pozo del Zulia', countryId: 'venezuela', lon: -70.5, lat: 9.2, level: 2 },
    { id: 'oil_llanos', name: 'Campo Caño Limón', countryId: 'colombia', lon: -71.5, lat: 5.5, level: 2 },
    { id: 'oil_oriente_ec', name: 'Pozos Amazónicos', countryId: 'ecuador', lon: -76.5, lat: -1.5, level: 1 },
    { id: 'oil_presal', name: 'Cuenca de Campos', countryId: 'brazil', lon: -41.5, lat: -20.5, level: 3 },
    { id: 'oil_bahia', name: 'Refinería Bahía', countryId: 'brazil', lon: -40.5, lat: -10.5, level: 2 },
    { id: 'oil_vaca_muerta', name: 'Vaca Muerta', countryId: 'argentina', lon: -69.5, lat: -38.0, level: 2 },
    { id: 'oil_patagonia', name: 'Cuenca del Golfo', countryId: 'argentina', lon: -68.5, lat: -47.0, level: 2 },
    { id: 'oil_guyana', name: 'Bloque Stabroek', countryId: 'guyana', lon: -57.5, lat: 5.2, level: 2 },
    // Europa
    { id: 'oil_north_sea_uk', name: 'Mar del Norte (Escocia)', countryId: 'uk', lon: -2.0, lat: 57.6, level: 2 },
    { id: 'oil_stavanger', name: 'Plataforma Ekofisk', countryId: 'norway', lon: 6.5, lat: 59.0, level: 3 },
    { id: 'oil_lofoten', name: 'Base del Mar de Barents', countryId: 'norway', lon: 22.0, lat: 70.0, level: 2 },
    { id: 'oil_tarragona', name: 'Refinería del Ebro', countryId: 'spain', lon: 0.2, lat: 40.5, level: 1 },
    { id: 'oil_aquitaine', name: 'Refinería Aquitania', countryId: 'france', lon: 0.5, lat: 43.8, level: 1 },
    { id: 'oil_saxony', name: 'Refinería Baja Sajonia', countryId: 'germany', lon: 10.2, lat: 52.2, level: 1 },
    { id: 'oil_po_valley', name: 'Refinería del Po', countryId: 'italy', lon: 11.8, lat: 44.8, level: 1 },
    { id: 'oil_ploiesti', name: 'Campos de Ploiești', countryId: 'romania', lon: 26.2, lat: 45.2, level: 2 },
    { id: 'oil_poltava', name: 'Cuenca del Dniéper', countryId: 'ukraine', lon: 34.0, lat: 49.0, level: 1 },
    // Rusia y Eurasia
    { id: 'oil_caucasus', name: 'Refinería del Cáucaso', countryId: 'russia', lon: 46.5, lat: 44.5, level: 3 },
    { id: 'oil_volga_ural', name: 'Cuenca Volga-Ural', countryId: 'russia', lon: 53.5, lat: 54.0, level: 3 },
    { id: 'oil_samotlor', name: 'Campo de Samotlor', countryId: 'russia', lon: 76.5, lat: 61.5, level: 3 },
    { id: 'oil_yamal', name: 'Península de Yamal', countryId: 'russia', lon: 72.0, lat: 67.0, level: 2 },
    { id: 'oil_vankor', name: 'Campo de Vankor', countryId: 'russia', lon: 84.5, lat: 67.5, level: 2 },
    { id: 'oil_sakhalin', name: 'Base Sajalín', countryId: 'russia', lon: 142.5, lat: 51.5, level: 2 },
    { id: 'oil_tengiz', name: 'Campo de Tengiz', countryId: 'kazakhstan', lon: 54.0, lat: 46.0, level: 3 },
    { id: 'oil_kashagan', name: 'Cuenca del Caspio', countryId: 'kazakhstan', lon: 62.0, lat: 45.5, level: 2 },
    { id: 'oil_bukhara', name: 'Yacimiento de Bujará', countryId: 'uzbekistan', lon: 62.5, lat: 40.0, level: 2 },
    // Oriente Medio
    { id: 'oil_ghawar', name: 'Campo de Ghawar', countryId: 'saudi_arabia', lon: 49.5, lat: 25.0, level: 3 },
    { id: 'oil_shaybah', name: 'Campo de Shaybah', countryId: 'saudi_arabia', lon: 53.5, lat: 22.5, level: 3 },
    { id: 'oil_kirkuk', name: 'Campos de Kirkuk', countryId: 'iraq', lon: 44.5, lat: 35.5, level: 3 },
    { id: 'oil_rumaila', name: 'Campo de Rumaila', countryId: 'iraq', lon: 46.0, lat: 31.2, level: 2 },
    { id: 'oil_abadan', name: 'Refinería de Abadán', countryId: 'iran', lon: 49.5, lat: 30.8, level: 3 },
    { id: 'oil_ahvaz', name: 'Cuenca de Juzestán', countryId: 'iran', lon: 50.5, lat: 33.0, level: 2 },
    { id: 'oil_oman', name: 'Campo de Fahud', countryId: 'oman', lon: 56.0, lat: 21.5, level: 2 },
    { id: 'oil_marib', name: 'Campo de Marib', countryId: 'yemen', lon: 46.5, lat: 15.8, level: 1 },
    { id: 'oil_batman', name: 'Refinería Anatolia', countryId: 'turkey', lon: 39.0, lat: 38.0, level: 1 },
    // África
    { id: 'oil_hassi', name: 'Hassi Messaoud', countryId: 'algeria', lon: 6.2, lat: 31.5, level: 3 },
    { id: 'oil_in_amenas', name: 'Campo de Illizi', countryId: 'algeria', lon: 8.5, lat: 27.5, level: 2 },
    { id: 'oil_sirte_w', name: 'Cuenca de Sirte', countryId: 'libya', lon: 18.5, lat: 29.5, level: 3 },
    { id: 'oil_suez_w', name: 'Golfo de Suez', countryId: 'egypt', lon: 33.2, lat: 28.0, level: 2 },
    { id: 'oil_niger_delta', name: 'Delta del Níger', countryId: 'nigeria', lon: 6.5, lat: 5.8, level: 3 },
    { id: 'oil_cabinda', name: 'Plataforma Cabinda', countryId: 'angola', lon: 13.0, lat: -7.0, level: 2 },
    { id: 'oil_heglig', name: 'Campo de Heglig', countryId: 'sudan', lon: 29.0, lat: 10.5, level: 2 },
    { id: 'oil_doba', name: 'Cuenca de Doba', countryId: 'chad', lon: 17.5, lat: 9.0, level: 1 },
    { id: 'oil_mossel', name: 'Refinería del Cabo', countryId: 'south_africa', lon: 23.0, lat: -33.0, level: 1 },
    // Asia y Oceanía
    { id: 'oil_daqing', name: 'Campo de Daqing', countryId: 'china', lon: 124.8, lat: 46.5, level: 3 },
    { id: 'oil_tarim', name: 'Cuenca del Tarim', countryId: 'china', lon: 83.5, lat: 40.5, level: 2 },
    { id: 'oil_shengli', name: 'Campo de Shengli', countryId: 'china', lon: 118.5, lat: 37.5, level: 2 },
    { id: 'oil_assam', name: 'Pozos de Assam', countryId: 'india', lon: 93.5, lat: 26.8, level: 2 },
    { id: 'oil_gujarat', name: 'Refinería Gujarat', countryId: 'india', lon: 71.0, lat: 22.0, level: 2 },
    { id: 'oil_sumatra', name: 'Campo de Minas (Sumatra)', countryId: 'indonesia', lon: 101.5, lat: 0.5, level: 2 },
    { id: 'oil_kalimantan', name: 'Refinería Borneo', countryId: 'indonesia', lon: 117.0, lat: 1.0, level: 2 },
    { id: 'oil_sarawak', name: 'Plataforma Sarawak', countryId: 'malaysia', lon: 113.0, lat: 3.0, level: 2 },
    { id: 'oil_bach_ho', name: 'Campo Bach Ho', countryId: 'vietnam', lon: 108.5, lat: 12.8, level: 1 },
    { id: 'oil_nw_shelf', name: 'Plataforma Noroeste', countryId: 'australia', lon: 116.5, lat: -22.0, level: 2 },
    { id: 'oil_cooper', name: 'Cuenca Cooper', countryId: 'australia', lon: 140.5, lat: -27.5, level: 2 },
  ];

  const cityHexSet = new Set<string>(cities.map((c) => hexKey(c.col, c.row)));
  const oilBaseHexSet = new Set<string>();
  const oilBases: WcOilBase[] = [];
  const oilLevelToPerTurn = (lvl: 1 | 2 | 3) => (lvl === 3 ? 32 : lvl === 2 ? 22 : 14);

  const findOilHexInCountry = (
    countryId: string,
    targetCol: number,
    targetRow: number
  ): { col: number; row: number } | null => {
    let best: { col: number; row: number } | null = null;
    let bestD2 = Number.POSITIVE_INFINITY;
    for (let r = 1; r < WORLD_ROWS - 1; r++) {
      for (let c = 1; c < WORLD_COLS - 1; c++) {
        if (grid[r][c] === '~') continue;
        const k = hexKey(c, r);
        if (tileCountryMap[k] !== countryId) continue;
        if (cityHexSet.has(k) || oilBaseHexSet.has(k)) continue;
        const d2 = (c - targetCol) ** 2 + (r - targetRow) ** 2;
        if (d2 < bestD2) {
          bestD2 = d2;
          best = { col: c, row: r };
        }
      }
    }
    return best;
  };

  for (const rawOil of RAW_WORLD_OIL_BASES) {
    const effCountryId = rawToSov[rawOil.countryId] ?? rawOil.countryId;
    const ideal = lonLatToGrid(rawOil.lon, rawOil.lat);
    const pos = findOilHexInCountry(effCountryId, ideal.col, ideal.row);
    if (!pos) continue;
    const k = hexKey(pos.col, pos.row);
    oilBaseHexSet.add(k);
    const owner = countryInitialOwner[effCountryId] ?? 'neutral';
    oilBases.push({
      id: rawOil.id,
      name: rawOil.name,
      col: pos.col,
      row: pos.row,
      owner,
      countryId: effCountryId,
      level: rawOil.level,
      oilPerTurn: oilLevelToPerTurn(rawOil.level),
    });
  }

  const playerHasOilBase = oilBases.some((ob) => ob.owner === 'player');
  if (!playerHasOilBase) {
    let pos = findOilHexInCountry(playerCountry.id, playerCountry.col, playerCountry.row);
    if (!pos) {
      let best: { col: number; row: number } | null = null;
      let bestD2 = Number.POSITIVE_INFINITY;
      for (let r = 1; r < WORLD_ROWS - 1; r++) {
        for (let c = 1; c < WORLD_COLS - 1; c++) {
          if (grid[r][c] === '~') continue;
          const k = hexKey(c, r);
          if (cityHexSet.has(k) || oilBaseHexSet.has(k)) continue;
          const d2 = (c - playerCountry.col) ** 2 + (r - playerCountry.row) ** 2;
          if (d2 < bestD2) {
            bestD2 = d2;
            best = { col: c, row: r };
          }
        }
      }
      pos = best;
    }
    if (pos) {
      const oilKey = hexKey(pos.col, pos.row);
      oilBaseHexSet.add(oilKey);
      tileCountryMap[oilKey] = playerCountry.id;
      oilBases.push({
        id: `oil_home_${playerCountry.id}`,
        name: `Refinería de ${playerCountry.name}`,
        col: pos.col,
        row: pos.row,
        owner: 'player',
        countryId: playerCountry.id,
        level: 1,
        oilPerTurn: oilLevelToPerTurn(1),
      });
    }
  }

  // ===== AUTHENTIC GLOBAL NAVAL PORTS (PUERTOS NAVALES — SHIPYARDS ON COASTAL OCEAN HEXES) =====
  const RAW_WORLD_PORTS: Array<{
    id: string;
    name: string;
    countryId: string;
    lon: number;
    lat: number;
    level: 1 | 2;
  }> = [
    // América del Norte y Caribe
    { id: 'port_norfolk', name: 'Puerto de Norfolk', countryId: 'usa', lon: -75.2, lat: 36.8, level: 2 },
    { id: 'port_sandiego', name: 'Puerto de San Diego', countryId: 'usa', lon: -118.2, lat: 32.8, level: 2 },
    { id: 'port_miami', name: 'Puerto de Miami', countryId: 'usa', lon: -79.5, lat: 25.8, level: 1 },
    { id: 'port_seattle', name: 'Puerto de Seattle', countryId: 'usa', lon: -124.2, lat: 47.6, level: 1 },
    { id: 'port_halifax', name: 'Puerto de Halifax', countryId: 'canada', lon: -63.0, lat: 44.2, level: 2 },
    { id: 'port_vancouver', name: 'Puerto de Vancouver', countryId: 'canada', lon: -125.0, lat: 49.2, level: 1 },
    { id: 'port_veracruz', name: 'Puerto de Veracruz', countryId: 'mexico', lon: -95.2, lat: 19.2, level: 1 },
    { id: 'port_havana', name: 'Puerto de La Habana', countryId: 'cuba', lon: -82.5, lat: 23.6, level: 1 },
    { id: 'port_panama', name: 'Puerto de Panamá', countryId: 'panama', lon: -79.5, lat: 8.5, level: 1 },
    // América del Sur
    { id: 'port_cartagena', name: 'Puerto de Cartagena', countryId: 'colombia', lon: -75.8, lat: 10.8, level: 1 },
    { id: 'port_maracaibo', name: 'Puerto Cabello', countryId: 'venezuela', lon: -67.8, lat: 11.2, level: 1 },
    { id: 'port_rio', name: 'Puerto de Río', countryId: 'brazil', lon: -42.5, lat: -23.4, level: 2 },
    { id: 'port_recife', name: 'Puerto de Recife', countryId: 'brazil', lon: -34.2, lat: -8.2, level: 1 },
    { id: 'port_callao', name: 'Puerto del Callao', countryId: 'peru', lon: -77.8, lat: -12.2, level: 1 },
    { id: 'port_valparaiso', name: 'Puerto de Valparaíso', countryId: 'chile', lon: -72.2, lat: -33.0, level: 1 },
    { id: 'port_buenosaires', name: 'Puerto de Buenos Aires', countryId: 'argentina', lon: -57.2, lat: -35.4, level: 2 },
    // Europa
    { id: 'port_portsmouth', name: 'Base de Portsmouth', countryId: 'uk', lon: -1.2, lat: 50.2, level: 2 },
    { id: 'port_scapa', name: 'Scapa Flow', countryId: 'uk', lon: -2.8, lat: 59.2, level: 2 },
    { id: 'port_brest_w', name: 'Puerto de Brest', countryId: 'france', lon: -5.2, lat: 48.2, level: 2 },
    { id: 'port_toulon', name: 'Base de Tolón', countryId: 'france', lon: 5.8, lat: 42.6, level: 2 },
    { id: 'port_cadiz', name: 'Puerto de Cádiz', countryId: 'spain', lon: -6.8, lat: 36.2, level: 2 },
    { id: 'port_cartagena_es', name: 'Base de Cartagena', countryId: 'spain', lon: -0.5, lat: 37.6, level: 1 },
    { id: 'port_lisbon', name: 'Puerto de Lisboa', countryId: 'portugal', lon: -9.8, lat: 38.6, level: 1 },
    { id: 'port_kiel', name: 'Base de Kiel', countryId: 'germany', lon: 8.8, lat: 54.4, level: 2 },
    { id: 'port_taranto', name: 'Base de Tarento', countryId: 'italy', lon: 17.4, lat: 39.8, level: 2 },
    { id: 'port_narvik', name: 'Puerto de Narvik', countryId: 'norway', lon: 15.8, lat: 68.6, level: 1 },
    { id: 'port_gothenburg', name: 'Puerto de Gotemburgo', countryId: 'sweden', lon: 11.2, lat: 57.5, level: 1 },
    { id: 'port_gdansk', name: 'Puerto de Gdansk', countryId: 'poland', lon: 18.8, lat: 55.0, level: 1 },
    { id: 'port_piraeus', name: 'Puerto del Pireo', countryId: 'greece', lon: 23.8, lat: 37.4, level: 1 },
    { id: 'port_odessa_w', name: 'Puerto de Odesa', countryId: 'ukraine', lon: 31.2, lat: 45.8, level: 1 },
    { id: 'port_istanbul', name: 'Puerto de Estambul', countryId: 'turkey', lon: 29.0, lat: 41.6, level: 2 },
    // Rusia
    { id: 'port_murmansk', name: 'Base de Múrmansk', countryId: 'russia', lon: 34.0, lat: 69.8, level: 2 },
    { id: 'port_kronstadt', name: 'Base de Kronstadt', countryId: 'russia', lon: 28.5, lat: 60.0, level: 2 },
    { id: 'port_vladivostok', name: 'Base de Vladivostok', countryId: 'russia', lon: 132.5, lat: 42.6, level: 2 },
    // África y Oriente Medio
    { id: 'port_casablanca', name: 'Puerto de Casablanca', countryId: 'morocco', lon: -8.2, lat: 33.6, level: 1 },
    { id: 'port_algiers', name: 'Puerto de Argel', countryId: 'algeria', lon: 3.0, lat: 37.2, level: 1 },
    { id: 'port_alexandria_w', name: 'Base de Alejandría', countryId: 'egypt', lon: 29.8, lat: 31.8, level: 2 },
    { id: 'port_jeddah', name: 'Puerto de Yeda', countryId: 'saudi_arabia', lon: 38.4, lat: 21.5, level: 1 },
    { id: 'port_bandar', name: 'Puerto Bandar Abbas', countryId: 'iran', lon: 56.2, lat: 26.5, level: 2 },
    { id: 'port_dakar', name: 'Puerto de Dakar', countryId: 'senegal', lon: -17.8, lat: 14.6, level: 1 },
    { id: 'port_lagos', name: 'Puerto de Lagos', countryId: 'nigeria', lon: 3.2, lat: 5.8, level: 1 },
    { id: 'port_capetown', name: 'Base de Ciudad del Cabo', countryId: 'south_africa', lon: 17.8, lat: -34.2, level: 2 },
    { id: 'port_mombasa', name: 'Puerto de Mombasa', countryId: 'kenya', lon: 40.4, lat: -4.0, level: 1 },
    // Asia y Oceanía
    { id: 'port_karachi', name: 'Puerto de Karachi', countryId: 'pakistan', lon: 66.5, lat: 24.4, level: 1 },
    { id: 'port_mumbai', name: 'Base de Bombay', countryId: 'india', lon: 72.0, lat: 18.8, level: 2 },
    { id: 'port_chennai', name: 'Puerto de Madrás', countryId: 'india', lon: 81.2, lat: 13.0, level: 1 },
    { id: 'port_singapore', name: 'Base de Singapur', countryId: 'malaysia', lon: 103.8, lat: 1.0, level: 2 },
    { id: 'port_shanghai', name: 'Base de Shanghái', countryId: 'china', lon: 122.4, lat: 31.0, level: 2 },
    { id: 'port_guangzhou', name: 'Puerto de Cantón', countryId: 'china', lon: 114.2, lat: 21.8, level: 2 },
    { id: 'port_qingdao', name: 'Base de Qingdao', countryId: 'china', lon: 121.2, lat: 35.8, level: 2 },
    { id: 'port_busan', name: 'Puerto de Busán', countryId: 'south_korea', lon: 129.6, lat: 34.8, level: 2 },
    { id: 'port_yokosuka', name: 'Base de Yokosuka', countryId: 'japan', lon: 140.4, lat: 34.8, level: 2 },
    { id: 'port_kure', name: 'Base de Sasebo', countryId: 'japan', lon: 129.2, lat: 32.8, level: 2 },
    { id: 'port_manila', name: 'Base de Manila', countryId: 'philippines', lon: 119.6, lat: 14.6, level: 1 },
    { id: 'port_jakarta', name: 'Puerto de Yakarta', countryId: 'indonesia', lon: 106.8, lat: -5.4, level: 2 },
    { id: 'port_sydney', name: 'Base de Sídney', countryId: 'australia', lon: 152.0, lat: -33.8, level: 2 },
    { id: 'port_darwin', name: 'Puerto de Darwin', countryId: 'australia', lon: 130.8, lat: -11.6, level: 1 },
    { id: 'port_auckland', name: 'Puerto de Auckland', countryId: 'new_zealand', lon: 175.6, lat: -36.6, level: 1 },
  ];

  const portHexSet = new Set<string>();
  const ports: WcPort[] = [];

  const findCoastalOceanHexForCountry = (
    countryId: string,
    targetCol: number,
    targetRow: number
  ): { col: number; row: number } | null => {
    let bestFree: { col: number; row: number } | null = null;
    let bestFreeD2 = Number.POSITIVE_INFINITY;
    let bestAny: { col: number; row: number } | null = null;
    let bestAnyD2 = Number.POSITIVE_INFINITY;

    for (let r = 1; r < WORLD_ROWS - 1; r++) {
      for (let c = 1; c < WORLD_COLS - 1; c++) {
        if (grid[r][c] !== '~') continue;
        const k = hexKey(c, r);
        if (portHexSet.has(k)) continue;
        const nbs = getHexNeighbors(c, r, WORLD_COLS, WORLD_ROWS);
        const touchesCountry = nbs.some(
          (nb) => grid[nb.row][nb.col] !== '~' && tileCountryMap[hexKey(nb.col, nb.row)] === countryId
        );
        if (!touchesCountry) continue;
        const d2 = (c - targetCol) ** 2 + (r - targetRow) ** 2;
        if (!occupiedHexes.has(k) && d2 < bestFreeD2) {
          bestFreeD2 = d2;
          bestFree = { col: c, row: r };
        }
        if (d2 < bestAnyD2) {
          bestAnyD2 = d2;
          bestAny = { col: c, row: r };
        }
      }
    }
    return bestFree ?? bestAny;
  };

  const placeRawPort = (rawPort: (typeof RAW_WORLD_PORTS)[number]) => {
    const effCountryId = rawToSov[rawPort.countryId] ?? rawPort.countryId;
    const ideal = lonLatToGrid(rawPort.lon, rawPort.lat);
    const pos = findCoastalOceanHexForCountry(effCountryId, ideal.col, ideal.row);
    if (!pos) return;
    const k = hexKey(pos.col, pos.row);
    portHexSet.add(k);
    const owner = countryInitialOwner[effCountryId] ?? 'neutral';
    ports.push({
      id: rawPort.id,
      name: rawPort.name,
      col: pos.col,
      row: pos.row,
      owner,
      countryId: effCountryId,
      level: rawPort.level,
    });
  };

  // Place player country's predefined ports first
  for (const rawPort of RAW_WORLD_PORTS) {
    const effCountryId = rawToSov[rawPort.countryId] ?? rawPort.countryId;
    if (effCountryId === playerCountry.id) {
      placeRawPort(rawPort);
    }
  }

  // Guarantee any coastal player country gets at least 1 local Naval Port on its coastline
  const playerHasPort = ports.some((p) => p.owner === 'player');
  if (!playerHasPort) {
    const pos = findCoastalOceanHexForCountry(playerCountry.id, playerCountry.col, playerCountry.row);
    if (pos) {
      portHexSet.add(hexKey(pos.col, pos.row));
      ports.push({
        id: `port_home_${playerCountry.id}`,
        name: `Puerto de ${playerCountry.name}`,
        col: pos.col,
        row: pos.row,
        owner: 'player',
        countryId: playerCountry.id,
        level: 1,
      });
    }
  }

  // Place all remaining world ports
  for (const rawPort of RAW_WORLD_PORTS) {
    const effCountryId = rawToSov[rawPort.countryId] ?? rawPort.countryId;
    if (effCountryId !== playerCountry.id) {
      placeRawPort(rawPort);
    }
  }

  // ===== AUTHENTIC GLOBAL FORTIFICATIONS (BÚNKERES, CAÑONES COSTEROS, MINAS, FLAK AA, FORTALEZAS Y RADARES) =====
  const RAW_WORLD_FORTIFICATIONS: Array<{
    id: string;
    name: string;
    type: WcFortificationType;
    countryId: string;
    lon: number;
    lat: number;
  }> = [
    // Europa Occidental y Canal de la Mancha
    { id: 'wfort_maginot', name: 'Fortaleza Línea Maginot', type: 'land_fort', countryId: 'france', lon: 6.4, lat: 48.6 },
    { id: 'wfort_normandy', name: 'Cañón Costero de Normandía', type: 'coastal_gun', countryId: 'france', lon: -1.6, lat: 49.4 },
    { id: 'wfort_siegfried', name: 'Fortaleza Línea Sigfrido', type: 'land_fort', countryId: 'germany', lon: 7.4, lat: 49.8 },
    { id: 'wfort_berlin_flak', name: 'Torre Flak de Berlín', type: 'aa_gun', countryId: 'germany', lon: 13.0, lat: 52.8 },
    { id: 'wfort_kiel_coastal', name: 'Batería Costera del Báltico', type: 'coastal_gun', countryId: 'germany', lon: 9.8, lat: 54.0 },
    { id: 'wfort_dover_gun', name: 'Cañones Costeros de Dover', type: 'coastal_gun', countryId: 'uk', lon: 1.2, lat: 51.2 },
    { id: 'wfort_chain_home', name: 'Radar Chain Home', type: 'radar_station', countryId: 'uk', lon: -0.4, lat: 52.4 },
    { id: 'wfort_london_aa', name: 'Defensa AA de Londres', type: 'aa_gun', countryId: 'uk', lon: -1.4, lat: 51.8 },
    { id: 'wfort_gibraltar', name: 'Cañón del Estrecho de Gibraltar', type: 'coastal_gun', countryId: 'spain', lon: -5.4, lat: 36.4 },
    { id: 'wfort_pyrenees', name: 'Búnker de los Pirineos', type: 'bunker', countryId: 'spain', lon: -0.8, lat: 42.4 },
    { id: 'wfort_monte_cassino', name: 'Fortaleza Línea Gustav', type: 'land_fort', countryId: 'italy', lon: 13.8, lat: 41.6 },
    { id: 'wfort_taranto_coastal', name: 'Batería Naval de Tarento', type: 'coastal_gun', countryId: 'italy', lon: 16.8, lat: 40.4 },
    { id: 'wfort_narvik_coastal', name: 'Batería del Fiordo de Narvik', type: 'coastal_gun', countryId: 'norway', lon: 16.5, lat: 67.8 },
    // Europa Oriental y Rusia / URSS
    { id: 'wfort_moscow_aa', name: 'Anillo Antiaéreo de Moscú', type: 'aa_gun', countryId: 'russia', lon: 36.2, lat: 56.2 },
    { id: 'wfort_kursk_fort', name: 'Reducto Antitanque de Kursk', type: 'land_fort', countryId: 'russia', lon: 36.0, lat: 51.6 },
    { id: 'wfort_kursk_mine', name: 'Campo de Minas del Frente Oriental', type: 'landmine', countryId: 'russia', lon: 33.8, lat: 52.4 },
    { id: 'wfort_sevastopol', name: 'Cañón Costero de Sebastopol', type: 'coastal_gun', countryId: 'ukraine', lon: 33.5, lat: 44.8 },
    { id: 'wfort_leningrad', name: 'Bastión de Leningrado / Kronstadt', type: 'land_fort', countryId: 'russia', lon: 29.8, lat: 59.5 },
    { id: 'wfort_vladivostok_gun', name: 'Batería Costera de Vladivostok', type: 'coastal_gun', countryId: 'russia', lon: 131.8, lat: 43.2 },
    { id: 'wfort_warsaw_bunker', name: 'Búnker del Vístula', type: 'bunker', countryId: 'poland', lon: 20.4, lat: 52.0 },
    // Mediterráneo, África y Oriente Medio
    { id: 'wfort_bosporus', name: 'Cañón del Bósforo y Dardanelos', type: 'coastal_gun', countryId: 'turkey', lon: 27.6, lat: 40.6 },
    { id: 'wfort_suez_fort', name: 'Fortaleza del Canal de Suez', type: 'land_fort', countryId: 'egypt', lon: 32.5, lat: 30.2 },
    { id: 'wfort_alamein_mine', name: 'Campo de Minas de El Alamein', type: 'landmine', countryId: 'egypt', lon: 28.4, lat: 30.6 },
    { id: 'wfort_tobruk_bunker', name: 'Búnker de Tobruk', type: 'bunker', countryId: 'libya', lon: 23.6, lat: 32.0 },
    { id: 'wfort_hormuz', name: 'Batería del Estrecho de Ormuz', type: 'coastal_gun', countryId: 'iran', lon: 55.8, lat: 27.2 },
    { id: 'wfort_israel_aa', name: 'Cúpula Antiaérea de Levante', type: 'aa_gun', countryId: 'israel', lon: 35.0, lat: 31.8 },
    { id: 'wfort_cape_coastal', name: 'Batería del Cabo de Buena Esperanza', type: 'coastal_gun', countryId: 'south_africa', lon: 18.6, lat: -33.6 },
    // Asia y Pacífico
    { id: 'wfort_tokyo_aa', name: 'Defensa AA de Tokio', type: 'aa_gun', countryId: 'japan', lon: 139.2, lat: 35.6 },
    { id: 'wfort_tokyo_coastal', name: 'Batería de la Bahía de Tokio', type: 'coastal_gun', countryId: 'japan', lon: 139.8, lat: 34.8 },
    { id: 'wfort_dmz_fort', name: 'Fortaleza del Paralelo 38 (DMZ)', type: 'land_fort', countryId: 'north_korea', lon: 126.8, lat: 38.4 },
    { id: 'wfort_dmz_mine', name: 'Zona Desmilitarizada Minada', type: 'landmine', countryId: 'south_korea', lon: 127.4, lat: 37.6 },
    { id: 'wfort_beijing_aa', name: 'Defensa AA de Pekín', type: 'aa_gun', countryId: 'china', lon: 115.6, lat: 39.6 },
    { id: 'wfort_shanghai_coastal', name: 'Batería Costera del Yangtsé', type: 'coastal_gun', countryId: 'china', lon: 121.4, lat: 30.6 },
    { id: 'wfort_taiwan_coastal', name: 'Batería del Estrecho de Formosa', type: 'coastal_gun', countryId: 'taiwan', lon: 120.4, lat: 23.6 },
    { id: 'wfort_singapore_gun', name: 'Cañón Naval de Singapur (Malaca)', type: 'coastal_gun', countryId: 'malaysia', lon: 103.6, lat: 1.6 },
    { id: 'wfort_manila_corregidor', name: 'Fortaleza Isla de Corregidor', type: 'coastal_gun', countryId: 'philippines', lon: 120.6, lat: 14.4 },
    { id: 'wfort_kashmir_bunker', name: 'Búnker del Himalaya', type: 'bunker', countryId: 'india', lon: 76.4, lat: 32.0 },
    { id: 'wfort_darwin_radar', name: 'Radar Costero de Darwin', type: 'radar_station', countryId: 'australia', lon: 131.4, lat: -12.8 },
    // América
    { id: 'wfort_norad_radar', name: 'Radar Estratégico NORAD', type: 'radar_station', countryId: 'usa', lon: -104.8, lat: 38.8 },
    { id: 'wfort_dc_aa', name: 'Defensa AA del Atlántico', type: 'aa_gun', countryId: 'usa', lon: -77.6, lat: 38.4 },
    { id: 'wfort_california_coastal', name: 'Batería Costera del Pacífico', type: 'coastal_gun', countryId: 'usa', lon: -122.2, lat: 37.6 },
    { id: 'wfort_panama_canal', name: 'Batería del Canal de Panamá', type: 'coastal_gun', countryId: 'panama', lon: -79.6, lat: 9.0 },
    { id: 'wfort_havana_morro', name: 'Castillo del Morro (La Habana)', type: 'coastal_gun', countryId: 'cuba', lon: -82.2, lat: 23.0 },
    { id: 'wfort_rio_coastal', name: 'Fuerte de Copacabana', type: 'coastal_gun', countryId: 'brazil', lon: -43.4, lat: -22.8 },
  ];

  const fortHexSet = new Set<string>();
  const fortifications: Array<Omit<WcFortification, 'hp' | 'maxHp'>> = [];

  const isCoastalLandHex = (c: number, r: number): boolean => {
    if (grid[r][c] === '~') return false;
    const nbs = getHexNeighbors(c, r, WORLD_COLS, WORLD_ROWS);
    return nbs.some((nb) => grid[nb.row][nb.col] === '~');
  };

  const findFortHexForCountry = (
    countryId: string,
    targetCol: number,
    targetRow: number,
    requiresCoastal: boolean
  ): { col: number; row: number } | null => {
    let best: { col: number; row: number } | null = null;
    let bestD2 = Number.POSITIVE_INFINITY;
    for (let r = 1; r < WORLD_ROWS - 1; r++) {
      for (let c = 1; c < WORLD_COLS - 1; c++) {
        if (grid[r][c] === '~') continue;
        const k = hexKey(c, r);
        if (tileCountryMap[k] !== countryId) continue;
        if (
          cityHexSet.has(k) ||
          oilBaseHexSet.has(k) ||
          portHexSet.has(k) ||
          fortHexSet.has(k)
        ) {
          continue;
        }
        if (requiresCoastal && !isCoastalLandHex(c, r)) continue;
        const d2 = (c - targetCol) ** 2 + (r - targetRow) ** 2;
        if (d2 < bestD2) {
          bestD2 = d2;
          best = { col: c, row: r };
        }
      }
    }
    return best;
  };

  for (const rawFort of RAW_WORLD_FORTIFICATIONS) {
    const effCountryId = rawToSov[rawFort.countryId] ?? rawFort.countryId;
    const ideal = lonLatToGrid(rawFort.lon, rawFort.lat);
    const requiresCoastal = rawFort.type === 'coastal_gun';
    const pos =
      findFortHexForCountry(effCountryId, ideal.col, ideal.row, requiresCoastal) ??
      (requiresCoastal
        ? findFortHexForCountry(effCountryId, ideal.col, ideal.row, false)
        : null);
    if (!pos) continue;
    const k = hexKey(pos.col, pos.row);
    fortHexSet.add(k);
    const owner = countryInitialOwner[effCountryId] ?? 'neutral';
    fortifications.push({
      id: rawFort.id,
      type: rawFort.type,
      name: rawFort.name,
      col: pos.col,
      row: pos.row,
      owner,
      countryId: effCountryId,
    });
  }

  // Ensure the player's nation always starts with at least 1 homeland fortification (Bunker or Coastal Battery)
  const playerHasFort = fortifications.some((f) => f.owner === 'player');
  if (!playerHasFort) {
    const coastalPos = findFortHexForCountry(playerCountry.id, playerCountry.col, playerCountry.row, true);
    const inlandPos = coastalPos ?? findFortHexForCountry(playerCountry.id, playerCountry.col, playerCountry.row, false);
    if (inlandPos) {
      const k = hexKey(inlandPos.col, inlandPos.row);
      fortHexSet.add(k);
      fortifications.push({
        id: `wfort_home_${playerCountry.id}`,
        type: coastalPos ? 'coastal_gun' : 'bunker',
        name: coastalPos
          ? `Batería Costera de ${playerCountry.name}`
          : `Búnker Nacional de ${playerCountry.name}`,
        col: inlandPos.col,
        row: inlandPos.row,
        owner: 'player',
        countryId: playerCountry.id,
      });
    }
  }

  const enemyBlocName =
    diplomacySummary.bloc === 'pact'
      ? eraBlocInfo.allies.name
      : eraBlocInfo.pact.name;

  return {
    id: 'world_conquest',
    title: `Conquista Mundial ${eraYear} — ${playerCountry.name}`,
    subtitle: `Año ${eraYear} • ${playerBlocInfo.name} • ${diplomacySummary.allies} Aliados • ${diplomacySummary.enemies} Enemigos • ${diplomacySummary.neutrals} Neutrales`,
    year: String(eraYear),
    worldEraYear: eraYear,
    cols: WORLD_COLS,
    rows: WORLD_ROWS,
    maxTurns: 200,
    playerNation: playerCountry.name,
    enemyNation: enemyBlocName,
    playerFlagHex: playerCountry.colorHex,
    enemyFlagHex: '#ef4444',
    difficultyLabel: `Era ${eraYear}`,
    briefing: `Año ${eraYear}: Lideras a ${playerCountry.name} (${playerBlocInfo.name}). Combate junto a tus ${diplomacySummary.allies} países aliados contra ${diplomacySummary.enemies} naciones enemigas, construye fortificaciones tácticas (Búnkeres, Minas, Cañones Costeros, Antiaéreos) y domina tierra, mar y aire.`,
    startPlayerRes: {
      gold: playerCountry.tier === 1 ? 520 : playerCountry.tier === 2 ? 460 : 420,
      industry: playerCountry.tier === 1 ? 260 : 210,
      oil: playerCountry.tier === 1 ? 110 : 85,
      tech: 85,
    },
    startEnemyRes: { gold: 440, industry: 220, oil: 100, tech: 75 },
    terrainRows,
    cities,
    oilBases,
    ports,
    fortifications,
    units,
    isWorldConquest: true,
    playerCountryId: playerCountry.id,
    tileCountryMap,
    countryInitialOwner,
  };
}
