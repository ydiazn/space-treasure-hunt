export type ParkourCourseId =
  | 'neon_rooftops'
  | 'wall_canyon'
  | 'laser_transit'
  | 'abyss_spire';

export type ParkourMedal = 'NONE' | 'BRONZE' | 'SILVER' | 'GOLD';

export interface ParkourPlatform {
  x: number;
  y: number;
  w: number;
  h: number;
  kind?: 'roof' | 'wall' | 'bridge' | 'moving';
  moveAxis?: 'x' | 'y';
  moveRange?: number;
  moveSpeed?: number;
  phase?: number;
}

export interface ParkourHazard {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'laser_gate' | 'floor_spikes' | 'ceiling_duct';
  pulsePeriod?: number; // seconds; if set, toggles on/off periodically (for laser_gate)
}

export interface ParkourPad {
  x: number;
  y: number;
  w: number;
  kind: 'spring' | 'turbo';
}

export interface ParkourRing {
  x: number;
  y: number;
  kind: 'dash_ring' | 'gem';
}

export interface ParkourCheckpoint {
  x: number;
  y: number;
}

export interface ParkourCourseDef {
  id: ParkourCourseId;
  index: number;
  name: string;
  shortName: string;
  difficulty: 'Fácil' | 'Intermedio' | 'Avanzado' | 'Experto';
  badgeColor: number;
  badgeHex: string;
  skyTop: number;
  skyBottom: number;
  accentColor: number;
  accentHex: string;
  description: string;
  worldWidth: number;
  worldHeight: number;
  deathY: number;
  spawn: { x: number; y: number };
  finish: { x: number; y: number };
  goldTimeMs: number;
  silverTimeMs: number;
  bronzeTimeMs: number;
  platforms: ParkourPlatform[];
  hazards: ParkourHazard[];
  pads: ParkourPad[];
  rings: ParkourRing[];
  checkpoints: ParkourCheckpoint[];
}

export const PARKOUR_COURSES: ParkourCourseDef[] = [
  {
    id: 'neon_rooftops',
    index: 1,
    name: '1. AZOTEA NEÓN',
    shortName: 'Azotea Neón',
    difficulty: 'Fácil',
    badgeColor: 0x10b981,
    badgeHex: '#34d399',
    skyTop: 0x061024,
    skyBottom: 0x0f2547,
    accentColor: 0x38bdf8,
    accentHex: '#38bdf8',
    description:
      'Domina saltos de azotea, deslizamientos bajo ductos, tus primeros wall-jumps y franjas turbo.',
    worldWidth: 4300,
    worldHeight: 740,
    deathY: 710,
    spawn: { x: 110, y: 490 },
    finish: { x: 4070, y: 310 },
    goldTimeMs: 24000,
    silverTimeMs: 34000,
    bronzeTimeMs: 48000,
    platforms: [
      // Start building
      { x: 40, y: 510, w: 540, h: 220, kind: 'roof' },
      // Second roof (easy gap 140px)
      { x: 720, y: 480, w: 560, h: 250, kind: 'roof' },
      // Slide tunnel roof (duct sits above x=900..1120)
      // Third roof after slide + jump
      { x: 1440, y: 450, w: 460, h: 280, kind: 'roof' },
      // Wall-jump chimney shaft (90px entry doorway under left wall, flush exit at y=280)
      { x: 2040, y: 150, w: 60, h: 300, kind: 'wall' },
      { x: 2250, y: 280, w: 60, h: 260, kind: 'wall' },
      { x: 1920, y: 540, w: 440, h: 190, kind: 'roof' },
      // Upper balcony after wall-jump
      { x: 2310, y: 280, w: 520, h: 450, kind: 'roof' },
      // Turbo runway & spring launch
      { x: 2990, y: 430, w: 560, h: 300, kind: 'roof' },
      // Elevated finish roof
      { x: 3730, y: 310, w: 470, h: 420, kind: 'roof' },
    ],
    hazards: [
      // Overhead duct: bottom at 480 - 32 = 448 -> must slide!
      { x: 930, y: 348, w: 180, h: 100, kind: 'ceiling_duct' },
      // Floor spikes between safe zones
      { x: 1640, y: 434, w: 68, h: 16, kind: 'floor_spikes' },
      // Overhead laser duct on upper balcony
      { x: 2520, y: 148, w: 150, h: 100, kind: 'ceiling_duct' },
      // Floor spikes near turbo strip
      { x: 3260, y: 414, w: 72, h: 16, kind: 'floor_spikes' },
    ],
    pads: [
      { x: 1490, y: 438, w: 80, kind: 'turbo' },
      { x: 2370, y: 268, w: 84, kind: 'turbo' },
      { x: 3450, y: 416, w: 66, kind: 'spring' },
    ],
    rings: [
      { x: 645, y: 420, kind: 'gem' },
      { x: 1020, y: 462, kind: 'gem' },
      { x: 1360, y: 385, kind: 'gem' },
      { x: 2170, y: 390, kind: 'gem' },
      { x: 2170, y: 270, kind: 'gem' },
      { x: 2595, y: 262, kind: 'gem' },
      { x: 2905, y: 250, kind: 'dash_ring' },
      { x: 3635, y: 220, kind: 'gem' },
      { x: 3880, y: 270, kind: 'gem' },
    ],
    checkpoints: [
      { x: 1465, y: 450 },
      { x: 2345, y: 280 },
      { x: 3040, y: 430 },
    ],
  },
  {
    id: 'wall_canyon',
    index: 2,
    name: '2. CAÑÓN DE MUROS',
    shortName: 'Cañón Muros',
    difficulty: 'Intermedio',
    badgeColor: 0x38bdf8,
    badgeHex: '#38bdf8',
    skyTop: 0x0a0e29,
    skyBottom: 0x1e1b4b,
    accentColor: 0xa855f7,
    accentHex: '#c084fc',
    description:
      'Escalada parkour vertical entre rascacielos, rebotes encadenados y anillos de dash aéreo.',
    worldWidth: 4650,
    worldHeight: 780,
    deathY: 750,
    spawn: { x: 110, y: 540 },
    finish: { x: 4410, y: 230 },
    goldTimeMs: 28000,
    silverTimeMs: 39000,
    bronzeTimeMs: 54000,
    platforms: [
      { x: 40, y: 560, w: 420, h: 210, kind: 'roof' },
      // First canyon chimney
      { x: 610, y: 160, w: 64, h: 350, kind: 'wall' },
      { x: 825, y: 250, w: 64, h: 350, kind: 'wall' },
      { x: 520, y: 600, w: 410, h: 170, kind: 'roof' },
      // Mid-high skywalk
      { x: 889, y: 250, w: 480, h: 520, kind: 'roof' },
      // Moving crane bridge
      { x: 1520, y: 310, w: 180, h: 26, kind: 'moving', moveAxis: 'x', moveRange: 110, moveSpeed: 1.5 },
      // Next tower
      { x: 1930, y: 350, w: 480, h: 420, kind: 'roof' },
      // Twin wall drop & climb
      { x: 2560, y: 150, w: 64, h: 350, kind: 'wall' },
      { x: 2790, y: 240, w: 64, h: 350, kind: 'wall' },
      { x: 2490, y: 590, w: 430, h: 180, kind: 'roof' },
      { x: 2854, y: 240, w: 460, h: 530, kind: 'roof' },
      // Long aerial gap with dash rings
      { x: 3560, y: 390, w: 320, h: 380, kind: 'roof' },
      { x: 4070, y: 230, w: 480, h: 540, kind: 'roof' },
    ],
    hazards: [
      // Slide duct on first skywalk
      { x: 1080, y: 118, w: 165, h: 100, kind: 'ceiling_duct' },
      // Spikes on mid tower
      { x: 2110, y: 334, w: 72, h: 16, kind: 'floor_spikes' },
      // Slide duct after second wall climb
      { x: 3040, y: 108, w: 160, h: 100, kind: 'ceiling_duct' },
      // Timed vertical laser gate
      { x: 3710, y: 250, w: 22, h: 140, kind: 'laser_gate', pulsePeriod: 2.2 },
    ],
    pads: [
      { x: 1990, y: 338, w: 80, kind: 'turbo' },
      { x: 3800, y: 376, w: 66, kind: 'spring' },
    ],
    rings: [
      { x: 745, y: 460, kind: 'gem' },
      { x: 745, y: 330, kind: 'gem' },
      { x: 1160, y: 232, kind: 'gem' },
      { x: 1445, y: 235, kind: 'dash_ring' },
      { x: 1800, y: 260, kind: 'gem' },
      { x: 2705, y: 450, kind: 'gem' },
      { x: 2705, y: 305, kind: 'gem' },
      { x: 3435, y: 255, kind: 'dash_ring' },
      { x: 3435, y: 215, kind: 'gem' },
      { x: 3975, y: 195, kind: 'dash_ring' },
      { x: 4230, y: 190, kind: 'gem' },
    ],
    checkpoints: [
      { x: 940, y: 250 },
      { x: 1960, y: 350 },
      { x: 2905, y: 240 },
      { x: 3600, y: 390 },
    ],
  },
  {
    id: 'laser_transit',
    index: 3,
    name: '3. TRÁNSITO LÁSER',
    shortName: 'Tránsito Láser',
    difficulty: 'Avanzado',
    badgeColor: 0xf59e0b,
    badgeHex: '#fbbf24',
    skyTop: 0x160a1f,
    skyBottom: 0x3b0764,
    accentColor: 0xf97316,
    accentHex: '#fb923c',
    description:
      'Alta velocidad sobre corredores con compuertas láser pulsantes, plataformas móviles y saltos de precisión.',
    worldWidth: 5000,
    worldHeight: 760,
    deathY: 730,
    spawn: { x: 110, y: 480 },
    finish: { x: 4770, y: 270 },
    goldTimeMs: 31000,
    silverTimeMs: 43000,
    bronzeTimeMs: 58000,
    platforms: [
      { x: 40, y: 500, w: 560, h: 250, kind: 'roof' },
      { x: 750, y: 440, w: 460, h: 310, kind: 'roof' },
      // Vertical elevator platform
      { x: 1360, y: 390, w: 150, h: 26, kind: 'moving', moveAxis: 'y', moveRange: 105, moveSpeed: 1.75 },
      // High fast corridor
      { x: 1650, y: 300, w: 720, h: 450, kind: 'roof' },
      // Wall pillar over chasm (dash over top or wall-slide down right face)
      { x: 2560, y: 210, w: 58, h: 250, kind: 'wall' },
      { x: 2780, y: 440, w: 520, h: 310, kind: 'roof' },
      // Twin moving skybridges
      { x: 3440, y: 400, w: 150, h: 24, kind: 'moving', moveAxis: 'x', moveRange: 85, moveSpeed: 1.85 },
      { x: 3770, y: 350, w: 150, h: 24, kind: 'moving', moveAxis: 'y', moveRange: 80, moveSpeed: 2.0, phase: 1.4 },
      // Final sprint spire
      { x: 4070, y: 270, w: 830, h: 480, kind: 'roof' },
    ],
    hazards: [
      { x: 360, y: 368, w: 175, h: 100, kind: 'ceiling_duct' },
      { x: 930, y: 300, w: 22, h: 140, kind: 'laser_gate', pulsePeriod: 2.0 },
      { x: 1860, y: 168, w: 180, h: 100, kind: 'ceiling_duct' },
      { x: 2150, y: 160, w: 22, h: 140, kind: 'laser_gate', pulsePeriod: 1.9 },
      { x: 2990, y: 424, w: 80, h: 16, kind: 'floor_spikes' },
      { x: 4290, y: 138, w: 185, h: 100, kind: 'ceiling_duct' },
      { x: 4580, y: 130, w: 22, h: 140, kind: 'laser_gate', pulsePeriod: 1.8 },
    ],
    pads: [
      { x: 140, y: 488, w: 88, kind: 'turbo' },
      { x: 1700, y: 288, w: 92, kind: 'turbo' },
      { x: 3200, y: 426, w: 66, kind: 'spring' },
      { x: 4130, y: 258, w: 92, kind: 'turbo' },
    ],
    rings: [
      { x: 450, y: 482, kind: 'gem' },
      { x: 675, y: 390, kind: 'dash_ring' },
      { x: 1275, y: 335, kind: 'gem' },
      { x: 1950, y: 282, kind: 'gem' },
      { x: 2475, y: 240, kind: 'dash_ring' },
      { x: 2690, y: 260, kind: 'gem' },
      { x: 3030, y: 335, kind: 'gem' },
      { x: 3675, y: 290, kind: 'dash_ring' },
      { x: 4380, y: 252, kind: 'gem' },
      { x: 4655, y: 225, kind: 'gem' },
    ],
    checkpoints: [
      { x: 785, y: 440 },
      { x: 1690, y: 300 },
      { x: 2825, y: 440 },
      { x: 4110, y: 270 },
    ],
  },
  {
    id: 'abyss_spire',
    index: 4,
    name: '4. TORRE DEL ABISMO',
    shortName: 'Torre Abismo',
    difficulty: 'Experto',
    badgeColor: 0xf43f5e,
    badgeHex: '#fb7185',
    skyTop: 0x050314,
    skyBottom: 0x1e1033,
    accentColor: 0xec4899,
    accentHex: '#f472b6',
    description:
      'El desafío definitivo: encadena dash aéreo, wall-kicks en serie, saltos en trampolín y láseres en la cima.',
    worldWidth: 5400,
    worldHeight: 800,
    deathY: 770,
    spawn: { x: 110, y: 540 },
    finish: { x: 5160, y: 190 },
    goldTimeMs: 36000,
    silverTimeMs: 49000,
    bronzeTimeMs: 68000,
    platforms: [
      { x: 40, y: 560, w: 380, h: 230, kind: 'roof' },
      // Dash gap into wall chimney #1
      { x: 740, y: 160, w: 58, h: 360, kind: 'wall' },
      { x: 960, y: 260, w: 58, h: 350, kind: 'wall' },
      { x: 660, y: 610, w: 400, h: 180, kind: 'roof' },
      // Upper ridge
      { x: 1018, y: 260, w: 470, h: 530, kind: 'roof' },
      // Double dash ring canyon
      { x: 1880, y: 390, w: 340, h: 400, kind: 'roof' },
      // Moving bridge
      { x: 2380, y: 360, w: 165, h: 24, kind: 'moving', moveAxis: 'x', moveRange: 105, moveSpeed: 2.0 },
      // Mid-stage fortress
      { x: 2770, y: 370, w: 540, h: 420, kind: 'roof' },
      // Mega spring into high wall tower
      { x: 3560, y: 120, w: 58, h: 330, kind: 'wall' },
      { x: 3780, y: 220, w: 58, h: 320, kind: 'wall' },
      { x: 3490, y: 540, w: 390, h: 250, kind: 'roof' },
      // Summit runway
      { x: 3838, y: 220, w: 540, h: 570, kind: 'roof' },
      { x: 4540, y: 260, w: 160, h: 24, kind: 'moving', moveAxis: 'y', moveRange: 75, moveSpeed: 2.1 },
      { x: 4840, y: 190, w: 470, h: 600, kind: 'roof' },
    ],
    hazards: [
      { x: 1185, y: 128, w: 170, h: 100, kind: 'ceiling_duct' },
      { x: 2040, y: 250, w: 22, h: 140, kind: 'laser_gate', pulsePeriod: 1.85 },
      { x: 2950, y: 238, w: 175, h: 100, kind: 'ceiling_duct' },
      { x: 3175, y: 354, w: 80, h: 16, kind: 'floor_spikes' },
      { x: 4020, y: 80, w: 22, h: 140, kind: 'laser_gate', pulsePeriod: 1.75 },
      { x: 4190, y: 88, w: 165, h: 100, kind: 'ceiling_duct' },
      { x: 4990, y: 50, w: 22, h: 140, kind: 'laser_gate', pulsePeriod: 1.7 },
    ],
    pads: [
      { x: 340, y: 546, w: 66, kind: 'spring' },
      { x: 1940, y: 378, w: 80, kind: 'turbo' },
      { x: 3230, y: 356, w: 66, kind: 'spring' },
      { x: 3890, y: 208, w: 88, kind: 'turbo' },
    ],
    rings: [
      { x: 560, y: 405, kind: 'dash_ring' },
      { x: 875, y: 460, kind: 'gem' },
      { x: 875, y: 315, kind: 'gem' },
      { x: 1585, y: 220, kind: 'dash_ring' },
      { x: 1735, y: 265, kind: 'dash_ring' },
      { x: 1660, y: 190, kind: 'gem' },
      { x: 2295, y: 280, kind: 'gem' },
      { x: 3035, y: 222, kind: 'gem' },
      { x: 3390, y: 200, kind: 'dash_ring' },
      { x: 3695, y: 350, kind: 'gem' },
      { x: 3695, y: 210, kind: 'gem' },
      { x: 4455, y: 175, kind: 'dash_ring' },
      { x: 4755, y: 165, kind: 'gem' },
    ],
    checkpoints: [
      { x: 1060, y: 260 },
      { x: 1910, y: 390 },
      { x: 2810, y: 370 },
      { x: 3875, y: 220 },
    ],
  },
];

export const PARKOUR_SESSION: {
  courseId: ParkourCourseId;
} = {
  courseId: 'neon_rooftops',
};

export interface ParkourCourseRecord {
  bestTimeMs: number | null;
  bestGems: number;
  medal: ParkourMedal;
  completions: number;
}

const PARKOUR_STORAGE_KEY = 'neon_parkour_records_v1';

function createDefaultRecords(): Record<ParkourCourseId, ParkourCourseRecord> {
  return {
    neon_rooftops: { bestTimeMs: null, bestGems: 0, medal: 'NONE', completions: 0 },
    wall_canyon: { bestTimeMs: null, bestGems: 0, medal: 'NONE', completions: 0 },
    laser_transit: { bestTimeMs: null, bestGems: 0, medal: 'NONE', completions: 0 },
    abyss_spire: { bestTimeMs: null, bestGems: 0, medal: 'NONE', completions: 0 },
  };
}

function loadRecords(): Record<ParkourCourseId, ParkourCourseRecord> {
  const def = createDefaultRecords();
  try {
    const raw = window.localStorage.getItem(PARKOUR_STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<Record<ParkourCourseId, Partial<ParkourCourseRecord>>>;
    (Object.keys(def) as ParkourCourseId[]).forEach((id) => {
      const rec = parsed?.[id];
      if (!rec) return;
      def[id] = {
        bestTimeMs: typeof rec.bestTimeMs === 'number' && rec.bestTimeMs > 0 ? rec.bestTimeMs : null,
        bestGems: typeof rec.bestGems === 'number' && rec.bestGems >= 0 ? Math.floor(rec.bestGems) : 0,
        medal:
          rec.medal === 'GOLD' || rec.medal === 'SILVER' || rec.medal === 'BRONZE'
            ? rec.medal
            : 'NONE',
        completions:
          typeof rec.completions === 'number' && rec.completions >= 0
            ? Math.floor(rec.completions)
            : 0,
      };
    });
    return def;
  } catch {
    return def;
  }
}

export const PARKOUR_RECORDS: Record<ParkourCourseId, ParkourCourseRecord> = loadRecords();

function saveRecords(): void {
  try {
    window.localStorage.setItem(PARKOUR_STORAGE_KEY, JSON.stringify(PARKOUR_RECORDS));
  } catch {
    // Ignore storage errors
  }
}

export function computeCourseMedal(course: ParkourCourseDef, timeMs: number): ParkourMedal {
  if (timeMs <= course.goldTimeMs) return 'GOLD';
  if (timeMs <= course.silverTimeMs) return 'SILVER';
  if (timeMs <= course.bronzeTimeMs) return 'BRONZE';
  return 'BRONZE';
}

function medalRank(medal: ParkourMedal): number {
  switch (medal) {
    case 'GOLD':
      return 3;
    case 'SILVER':
      return 2;
    case 'BRONZE':
      return 1;
    default:
      return 0;
  }
}

export function recordParkourRun(
  course: ParkourCourseDef,
  timeMs: number,
  gemsCollected: number
): { isNewBest: boolean; earnedMedal: ParkourMedal } {
  const curr = PARKOUR_RECORDS[course.id];
  const earnedMedal = computeCourseMedal(course, timeMs);
  const isNewBest = curr.bestTimeMs === null || timeMs < curr.bestTimeMs;
  if (isNewBest) {
    curr.bestTimeMs = Math.round(timeMs);
  }
  if (gemsCollected > curr.bestGems) {
    curr.bestGems = gemsCollected;
  }
  if (medalRank(earnedMedal) > medalRank(curr.medal)) {
    curr.medal = earnedMedal;
  }
  curr.completions += 1;
  saveRecords();
  return { isNewBest, earnedMedal };
}

export function formatParkourTime(ms: number): string {
  const clamped = Math.max(0, Math.round(ms));
  const totalSec = Math.floor(clamped / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const centis = Math.floor((clamped % 1000) / 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}
