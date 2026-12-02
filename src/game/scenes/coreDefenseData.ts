export type TurretTypeId = 'laser' | 'cannon' | 'electric' | 'missile' | 'ice';

export type CoreDifficultyId = 'cadet' | 'commander' | 'master' | 'nightmare';

export type CoreLevelId =
  | 'orbital_alpha'
  | 'twin_spiral'
  | 'hex_corridor'
  | 'dual_breach'
  | 'omega_vortex';

export interface TurretDef {
  id: TurretTypeId;
  name: string;
  hotkey: string;
  cost: number;
  range: number;
  fireRateMs: number;
  damage: number;
  splashRadius: number;
  slowFactor: number;
  slowDurationMs: number;
  chainCount: number;
  color: number;
  colorHex: string;
  accentColor: number;
  description: string;
}

export interface EnemyArchetypeDef {
  id: 'scout' | 'striker' | 'armored' | 'interceptor' | 'phantom' | 'regen' | 'overlord';
  label: string;
  hp: number;
  speed: number; // world px per second along orbital track
  rewardEnergy: number;
  rewardScore: number;
  coreDamage: number;
  radius: number;
  bodyColor: number;
  glowColor: number;
  regenPerSec?: number;
  splashResist?: number;
}

export interface WaveDef {
  waveNumber: number;
  title: string;
  groups: Array<{
    type: EnemyArchetypeDef['id'];
    count: number;
    intervalMs: number;
  }>;
  clearBonusEnergy: number;
}

export interface TurretPadDef {
  id: number;
  x: number;
  y: number;
  ring: 'inner' | 'outer';
}

export interface PathSample {
  x: number;
  y: number;
  dist: number;
  heading: number;
}

export interface BuiltTrackPath {
  samples: PathSample[];
  totalLength: number;
}

export interface CoreLevelDef {
  id: CoreLevelId;
  index: number;
  name: string;
  shortName: string;
  subtitle: string;
  threatLabel: string;
  description: string;
  bgTint: number;
  trackColor: number;
  trackGlow: number;
  spokeColor: number;
  accentHex: string;
  enemyHpScale: number;
  enemySpeedScale: number;
  waveEnergyBonusScale: number;
  paths: BuiltTrackPath[];
  pads: TurretPadDef[];
  waves: WaveDef[];
}

export interface CoreDifficultyDef {
  id: CoreDifficultyId;
  name: string;
  shortName: string;
  description: string;
  startingCoreHp: number;
  startingEnergy: number;
  enemyHpMult: number;
  enemySpeedMult: number;
  rewardMult: number;
  scoreMult: number;
  bombCharges: number;
  empCharges: number;
  shieldCharges: number;
  accentColor: number;
  accentHex: string;
}

export interface CoreDefenseRecord {
  bestScore: number;
  bestWave: number;
  victories: number;
  completedLevels: CoreLevelId[];
  bossUnlocked?: boolean;
  bossDefeated?: boolean;
}

export const ARENA_CX = 602;
export const ARENA_CY = 362;
export const OUTER_TRACK_RX = 310;
export const OUTER_TRACK_RY = 228;

export const TURRET_DEFS: Record<TurretTypeId, TurretDef> = {
  laser: {
    id: 'laser',
    name: 'LÁSER',
    hotkey: '1',
    cost: 80,
    range: 195,
    fireRateMs: 420,
    damage: 18,
    splashRadius: 0,
    slowFactor: 1,
    slowDurationMs: 0,
    chainCount: 1,
    color: 0xd946ef,
    colorHex: '#e879f9',
    accentColor: 0xf472b6,
    description: 'Haz láser magenta continuo de disparo rápido.',
  },
  cannon: {
    id: 'cannon',
    name: 'CAÑÓN',
    hotkey: '2',
    cost: 100,
    range: 220,
    fireRateMs: 650,
    damage: 34,
    splashRadius: 0,
    slowFactor: 1,
    slowDurationMs: 0,
    chainCount: 1,
    color: 0x06b6d4,
    colorHex: '#22d3ee',
    accentColor: 0x38bdf8,
    description: 'Cañón de plasma cian de alto impacto y gran alcance.',
  },
  electric: {
    id: 'electric',
    name: 'ELÉCTRICA',
    hotkey: '3',
    cost: 120,
    range: 192,
    fireRateMs: 880,
    damage: 28,
    splashRadius: 0,
    slowFactor: 0.85,
    slowDurationMs: 650,
    chainCount: 3,
    color: 0x3b82f6,
    colorHex: '#60a5fa',
    accentColor: 0x93c5fd,
    description: 'Bobina Tesla que salta en cadena hasta a 3 drones.',
  },
  missile: {
    id: 'missile',
    name: 'MISIL',
    hotkey: '4',
    cost: 160,
    range: 268,
    fireRateMs: 1320,
    damage: 64,
    splashRadius: 72,
    slowFactor: 1,
    slowDurationMs: 0,
    chainCount: 1,
    color: 0xf59e0b,
    colorHex: '#fbbf24',
    accentColor: 0xfb923c,
    description: 'Lanzamisiles dorado con explosión expansiva en área.',
  },
  ice: {
    id: 'ice',
    name: 'HIELO',
    hotkey: '5',
    cost: 140,
    range: 185,
    fireRateMs: 820,
    damage: 16,
    splashRadius: 68,
    slowFactor: 0.48,
    slowDurationMs: 2200,
    chainCount: 1,
    color: 0x38bdf8,
    colorHex: '#7dd3fc',
    accentColor: 0xe0f2fe,
    description: 'Emisor criogénico que congela y ralentiza drones en área.',
  },
};

export const TURRET_ORDER: TurretTypeId[] = [
  'laser',
  'cannon',
  'electric',
  'missile',
  'ice',
];

export const ENEMY_ARCHETYPES: Record<EnemyArchetypeDef['id'], EnemyArchetypeDef> = {
  scout: {
    id: 'scout',
    label: 'Dron Explorador',
    hp: 58,
    speed: 98,
    rewardEnergy: 12,
    rewardScore: 80,
    coreDamage: 6,
    radius: 13,
    bodyColor: 0xef4444,
    glowColor: 0xfca5a5,
  },
  striker: {
    id: 'striker',
    label: 'Dron Asalto',
    hp: 108,
    speed: 88,
    rewardEnergy: 16,
    rewardScore: 135,
    coreDamage: 10,
    radius: 15,
    bodyColor: 0xdc2626,
    glowColor: 0xfb7185,
  },
  interceptor: {
    id: 'interceptor',
    label: 'Interceptor Veloz',
    hp: 76,
    speed: 146,
    rewardEnergy: 15,
    rewardScore: 155,
    coreDamage: 9,
    radius: 12,
    bodyColor: 0xf43f5e,
    glowColor: 0xfda4af,
  },
  phantom: {
    id: 'phantom',
    label: 'Espectro Fásico',
    hp: 132,
    speed: 164,
    rewardEnergy: 20,
    rewardScore: 220,
    coreDamage: 13,
    radius: 13,
    bodyColor: 0xa855f7,
    glowColor: 0xf0abfc,
    splashResist: 0.35,
  },
  regen: {
    id: 'regen',
    label: 'Dron Bio-Núcleo',
    hp: 210,
    speed: 78,
    rewardEnergy: 24,
    rewardScore: 245,
    coreDamage: 15,
    radius: 17,
    bodyColor: 0x10b981,
    glowColor: 0x6ee7b7,
    regenPerSec: 12,
  },
  armored: {
    id: 'armored',
    label: 'Titán Blindado',
    hp: 295,
    speed: 62,
    rewardEnergy: 28,
    rewardScore: 280,
    coreDamage: 18,
    radius: 19,
    bodyColor: 0xb91c1c,
    glowColor: 0xfbbf24,
  },
  overlord: {
    id: 'overlord',
    label: 'Dron Comandante',
    hp: 860,
    speed: 52,
    rewardEnergy: 80,
    rewardScore: 1050,
    coreDamage: 35,
    radius: 25,
    bodyColor: 0x991b1b,
    glowColor: 0xe879f9,
  },
};

function finalizeTrack(raw: { x: number; y: number }[]): BuiltTrackPath {
  const samples: PathSample[] = [];
  let accum = 0;
  for (let i = 0; i < raw.length; i++) {
    if (i > 0) {
      const dx = raw[i].x - raw[i - 1].x;
      const dy = raw[i].y - raw[i - 1].y;
      accum += Math.hypot(dx, dy);
    }
    const next = raw[Math.min(raw.length - 1, i + 1)];
    const prev = raw[Math.max(0, i - 1)];
    const heading = Math.atan2(next.y - prev.y, next.x - prev.x);
    samples.push({ x: raw[i].x, y: raw[i].y, dist: accum, heading });
  }
  return { samples, totalLength: accum };
}

function subdividePolyline(vertices: { x: number; y: number }[], stepsPerSeg: number): BuiltTrackPath {
  const raw: { x: number; y: number }[] = [];
  for (let s = 0; s < vertices.length - 1; s++) {
    const a = vertices[s];
    const b = vertices[s + 1];
    const startIdx = s === 0 ? 0 : 1;
    for (let i = startIdx; i <= stepsPerSeg; i++) {
      const t = i / stepsPerSeg;
      raw.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
      });
    }
  }
  return finalizeTrack(raw);
}

// Level 1 Track: Classic outer orbital ring + spiral breach
function buildAlphaPath(): BuiltTrackPath {
  const raw: { x: number; y: number }[] = [];
  const startAngle = -Math.PI * 0.34;
  const orbitSpan = Math.PI * 1.88;
  const orbitSteps = 180;

  for (let i = 0; i <= orbitSteps; i++) {
    const t = i / orbitSteps;
    const a = startAngle + t * orbitSpan;
    raw.push({
      x: ARENA_CX + Math.cos(a) * OUTER_TRACK_RX,
      y: ARENA_CY + Math.sin(a) * OUTER_TRACK_RY,
    });
  }

  const breachSteps = 60;
  const endOrbitAngle = startAngle + orbitSpan;
  for (let i = 1; i <= breachSteps; i++) {
    const t = i / breachSteps;
    const ease = t * t * (3 - 2 * t);
    const rx = OUTER_TRACK_RX * (1 - ease * 0.85);
    const ry = OUTER_TRACK_RY * (1 - ease * 0.85);
    const a = endOrbitAngle + ease * 0.48;
    raw.push({
      x: ARENA_CX + Math.cos(a) * rx,
      y: ARENA_CY + Math.sin(a) * ry,
    });
  }
  return finalizeTrack(raw);
}

// Level 2 Track: Counter-clockwise tight double-spiral vortex
function buildTwinSpiralPath(): BuiltTrackPath {
  const raw: { x: number; y: number }[] = [];
  const totalSteps = 220;
  const startAngle = Math.PI * 0.85;
  const endAngle = startAngle - Math.PI * 2.55;
  for (let i = 0; i <= totalSteps; i++) {
    const t = i / totalSteps;
    const a = startAngle + (endAngle - startAngle) * t;
    const radiusScale = 1.0 - t * 0.84;
    raw.push({
      x: ARENA_CX + Math.cos(a) * (OUTER_TRACK_RX * radiusScale),
      y: ARENA_CY + Math.sin(a) * (OUTER_TRACK_RY * radiusScale),
    });
  }
  return finalizeTrack(raw);
}

// Level 3 Track: Sharp 6-vertex hexagonal corridor spiraling inward
function buildHexCorridorPath(): BuiltTrackPath {
  const verts: { x: number; y: number }[] = [];
  const ring1Rx = 312;
  const ring1Ry = 224;
  for (let i = 0; i <= 6; i++) {
    const a = -Math.PI * 0.82 + (i * Math.PI) / 3;
    verts.push({
      x: ARENA_CX + Math.cos(a) * ring1Rx,
      y: ARENA_CY + Math.sin(a) * ring1Ry,
    });
  }
  // Step inward to inner hex ring and dive into core
  const ring2Rx = 188;
  const ring2Ry = 136;
  for (let i = 1; i <= 4; i++) {
    const a = -Math.PI * 0.82 + (i * Math.PI) / 3;
    verts.push({
      x: ARENA_CX + Math.cos(a) * ring2Rx,
      y: ARENA_CY + Math.sin(a) * ring2Ry,
    });
  }
  verts.push({ x: ARENA_CX, y: ARENA_CY });
  return subdividePolyline(verts, 22);
}

// Level 4 Tracks: Dual converging flanks (north clockwise + south counter-clockwise)
function buildDualBreachPaths(): BuiltTrackPath[] {
  const north: { x: number; y: number }[] = [];
  const south: { x: number; y: number }[] = [];
  const steps = 150;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    // North arc starts top-left, orbits across top -> right -> spirals inward from bottom-right
    const aNorth = -Math.PI * 0.88 + t * Math.PI * 1.48;
    const rScaleN = t < 0.72 ? 0.96 : 0.96 * (1 - ((t - 0.72) / 0.28) * 0.85);
    north.push({
      x: ARENA_CX + Math.cos(aNorth) * OUTER_TRACK_RX * rScaleN,
      y: ARENA_CY + Math.sin(aNorth) * OUTER_TRACK_RY * rScaleN,
    });

    // South arc starts bottom-left, sweeps under -> right -> spirals inward from top-right
    const aSouth = Math.PI * 0.88 - t * Math.PI * 1.48;
    const rScaleS = t < 0.72 ? 0.96 : 0.96 * (1 - ((t - 0.72) / 0.28) * 0.85);
    south.push({
      x: ARENA_CX + Math.cos(aSouth) * OUTER_TRACK_RX * rScaleS,
      y: ARENA_CY + Math.sin(aSouth) * OUTER_TRACK_RY * rScaleS,
    });
  }

  return [finalizeTrack(north), finalizeTrack(south)];
}

// Level 5 Tracks: Fast twin opposing vortex lanes straight into the core
function buildOmegaVortexPaths(): BuiltTrackPath[] {
  const laneA: { x: number; y: number }[] = [];
  const laneB: { x: number; y: number }[] = [];
  const steps = 140;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ease = t * t * (3 - 2 * t);
    const rScale = 0.98 * (1 - ease * 0.87);

    const a1 = -Math.PI * 0.2 + t * Math.PI * 1.65;
    laneA.push({
      x: ARENA_CX + Math.cos(a1) * OUTER_TRACK_RX * rScale,
      y: ARENA_CY + Math.sin(a1) * OUTER_TRACK_RY * rScale,
    });

    const a2 = Math.PI * 0.8 + t * Math.PI * 1.65;
    laneB.push({
      x: ARENA_CX + Math.cos(a2) * OUTER_TRACK_RX * rScale,
      y: ARENA_CY + Math.sin(a2) * OUTER_TRACK_RY * rScale,
    });
  }

  return [finalizeTrack(laneA), finalizeTrack(laneB)];
}

function makeOrbitPads(anglesDeg: number[], radiusX: number, radiusY: number, startId: number, ring: 'inner' | 'outer'): TurretPadDef[] {
  return anglesDeg.map((deg, idx) => ({
    id: startId + idx,
    x: Math.round(ARENA_CX + Math.cos((deg * Math.PI) / 180) * radiusX),
    y: Math.round(ARENA_CY + Math.sin((deg * Math.PI) / 180) * radiusY),
    ring,
  }));
}

export const CORE_WAVES_ALPHA: WaveDef[] = [
  {
    waveNumber: 1,
    title: 'Perímetro Orbital',
    groups: [{ type: 'scout', count: 9, intervalMs: 1020 }],
    clearBonusEnergy: 45,
  },
  {
    waveNumber: 2,
    title: 'Escuadrón Doble',
    groups: [
      { type: 'scout', count: 9, intervalMs: 880 },
      { type: 'striker', count: 5, intervalMs: 980 },
    ],
    clearBonusEnergy: 55,
  },
  {
    waveNumber: 3,
    title: 'Incursión Veloz',
    groups: [
      { type: 'interceptor', count: 8, intervalMs: 700 },
      { type: 'striker', count: 6, intervalMs: 900 },
    ],
    clearBonusEnergy: 65,
  },
  {
    waveNumber: 4,
    title: 'Vanguardia Blindada',
    groups: [
      { type: 'scout', count: 8, intervalMs: 700 },
      { type: 'armored', count: 4, intervalMs: 1350 },
    ],
    clearBonusEnergy: 75,
  },
  {
    waveNumber: 5,
    title: 'Asedio del Núcleo',
    groups: [
      { type: 'striker', count: 10, intervalMs: 700 },
      { type: 'interceptor', count: 8, intervalMs: 600 },
      { type: 'armored', count: 3, intervalMs: 1300 },
    ],
    clearBonusEnergy: 95,
  },
  {
    waveNumber: 6,
    title: 'Marea Carmesí',
    groups: [
      { type: 'interceptor', count: 14, intervalMs: 540 },
      { type: 'armored', count: 4, intervalMs: 1200 },
    ],
    clearBonusEnergy: 105,
  },
  {
    waveNumber: 7,
    title: 'Columna Pesada',
    groups: [
      { type: 'striker', count: 11, intervalMs: 620 },
      { type: 'armored', count: 5, intervalMs: 1080 },
      { type: 'overlord', count: 1, intervalMs: 1500 },
    ],
    clearBonusEnergy: 120,
  },
  {
    waveNumber: 8,
    title: 'Tormenta Orbital',
    groups: [
      { type: 'interceptor', count: 16, intervalMs: 480 },
      { type: 'striker', count: 10, intervalMs: 580 },
      { type: 'armored', count: 5, intervalMs: 1020 },
    ],
    clearBonusEnergy: 135,
  },
  {
    waveNumber: 9,
    title: 'Brigada de Élite',
    groups: [
      { type: 'armored', count: 7, intervalMs: 900 },
      { type: 'interceptor', count: 16, intervalMs: 440 },
      { type: 'overlord', count: 2, intervalMs: 1700 },
    ],
    clearBonusEnergy: 155,
  },
  {
    waveNumber: 10,
    title: 'Asalto Final',
    groups: [
      { type: 'striker', count: 14, intervalMs: 480 },
      { type: 'armored', count: 7, intervalMs: 860 },
      { type: 'overlord', count: 3, intervalMs: 1650 },
    ],
    clearBonusEnergy: 200,
  },
];

const CORE_WAVES_SPIRAL: WaveDef[] = [
  {
    waveNumber: 1,
    title: 'Espiral de Vanguardia',
    groups: [
      { type: 'scout', count: 10, intervalMs: 850 },
      { type: 'interceptor', count: 4, intervalMs: 740 },
    ],
    clearBonusEnergy: 50,
  },
  {
    waveNumber: 2,
    title: 'Ráfaga Sombra',
    groups: [
      { type: 'interceptor', count: 10, intervalMs: 650 },
      { type: 'striker', count: 6, intervalMs: 850 },
    ],
    clearBonusEnergy: 60,
  },
  {
    waveNumber: 3,
    title: 'Escolta Blindada',
    groups: [
      { type: 'striker', count: 8, intervalMs: 760 },
      { type: 'armored', count: 4, intervalMs: 1200 },
    ],
    clearBonusEnergy: 70,
  },
  {
    waveNumber: 4,
    title: 'Enjambre Fásico',
    groups: [
      { type: 'interceptor', count: 12, intervalMs: 560 },
      { type: 'phantom', count: 4, intervalMs: 780 },
    ],
    clearBonusEnergy: 80,
  },
  {
    waveNumber: 5,
    title: 'Pulso de Hierro',
    groups: [
      { type: 'armored', count: 5, intervalMs: 1050 },
      { type: 'striker', count: 10, intervalMs: 620 },
      { type: 'overlord', count: 1, intervalMs: 1500 },
    ],
    clearBonusEnergy: 100,
  },
  {
    waveNumber: 6,
    title: 'Ciclón Interceptor',
    groups: [
      { type: 'phantom', count: 8, intervalMs: 600 },
      { type: 'interceptor', count: 14, intervalMs: 470 },
    ],
    clearBonusEnergy: 110,
  },
  {
    waveNumber: 7,
    title: 'Muralla Móvil',
    groups: [
      { type: 'armored', count: 7, intervalMs: 920 },
      { type: 'regen', count: 3, intervalMs: 1100 },
    ],
    clearBonusEnergy: 125,
  },
  {
    waveNumber: 8,
    title: 'Marea Espiral',
    groups: [
      { type: 'phantom', count: 10, intervalMs: 520 },
      { type: 'armored', count: 6, intervalMs: 920 },
      { type: 'overlord', count: 2, intervalMs: 1650 },
    ],
    clearBonusEnergy: 140,
  },
  {
    waveNumber: 9,
    title: 'Asedio Sombra',
    groups: [
      { type: 'regen', count: 6, intervalMs: 960 },
      { type: 'interceptor', count: 16, intervalMs: 420 },
      { type: 'overlord', count: 2, intervalMs: 1550 },
    ],
    clearBonusEnergy: 165,
  },
  {
    waveNumber: 10,
    title: 'Núcleo en Peligro',
    groups: [
      { type: 'armored', count: 8, intervalMs: 820 },
      { type: 'phantom', count: 12, intervalMs: 480 },
      { type: 'overlord', count: 3, intervalMs: 1450 },
    ],
    clearBonusEnergy: 220,
  },
];

const CORE_WAVES_HEX: WaveDef[] = [
  {
    waveNumber: 1,
    title: 'Infiltración Hexagonal',
    groups: [
      { type: 'striker', count: 8, intervalMs: 820 },
      { type: 'phantom', count: 4, intervalMs: 740 },
    ],
    clearBonusEnergy: 55,
  },
  {
    waveNumber: 2,
    title: 'Regeneración Hostil',
    groups: [
      { type: 'interceptor', count: 10, intervalMs: 600 },
      { type: 'regen', count: 4, intervalMs: 1150 },
    ],
    clearBonusEnergy: 65,
  },
  {
    waveNumber: 3,
    title: 'Vórtice Espectral',
    groups: [
      { type: 'phantom', count: 8, intervalMs: 580 },
      { type: 'armored', count: 4, intervalMs: 1150 },
    ],
    clearBonusEnergy: 75,
  },
  {
    waveNumber: 4,
    title: 'Frente Bio-Blindado',
    groups: [
      { type: 'regen', count: 6, intervalMs: 980 },
      { type: 'striker', count: 10, intervalMs: 620 },
    ],
    clearBonusEnergy: 85,
  },
  {
    waveNumber: 5,
    title: 'Comandante Hex',
    groups: [
      { type: 'armored', count: 5, intervalMs: 960 },
      { type: 'phantom', count: 8, intervalMs: 520 },
      { type: 'overlord', count: 1, intervalMs: 1400 },
    ],
    clearBonusEnergy: 110,
  },
  {
    waveNumber: 6,
    title: 'Relámpago Carmesí',
    groups: [
      { type: 'phantom', count: 12, intervalMs: 460 },
      { type: 'regen', count: 6, intervalMs: 900 },
    ],
    clearBonusEnergy: 120,
  },
  {
    waveNumber: 7,
    title: 'Acero Viviente',
    groups: [
      { type: 'armored', count: 8, intervalMs: 850 },
      { type: 'regen', count: 6, intervalMs: 880 },
      { type: 'overlord', count: 2, intervalMs: 1600 },
    ],
    clearBonusEnergy: 135,
  },
  {
    waveNumber: 8,
    title: 'Enjambre Sónico',
    groups: [
      { type: 'interceptor', count: 16, intervalMs: 410 },
      { type: 'phantom', count: 12, intervalMs: 450 },
      { type: 'armored', count: 5, intervalMs: 880 },
    ],
    clearBonusEnergy: 150,
  },
  {
    waveNumber: 9,
    title: 'Escuadra Titán',
    groups: [
      { type: 'regen', count: 8, intervalMs: 820 },
      { type: 'armored', count: 8, intervalMs: 820 },
      { type: 'overlord', count: 3, intervalMs: 1450 },
    ],
    clearBonusEnergy: 175,
  },
  {
    waveNumber: 10,
    title: 'Colapso del Corredor',
    groups: [
      { type: 'phantom', count: 14, intervalMs: 420 },
      { type: 'regen', count: 8, intervalMs: 780 },
      { type: 'overlord', count: 4, intervalMs: 1350 },
    ],
    clearBonusEnergy: 240,
  },
];

const CORE_WAVES_DUAL: WaveDef[] = [
  {
    waveNumber: 1,
    title: 'Pinza Norte-Sur',
    groups: [
      { type: 'striker', count: 10, intervalMs: 720 },
      { type: 'interceptor', count: 6, intervalMs: 600 },
    ],
    clearBonusEnergy: 60,
  },
  {
    waveNumber: 2,
    title: 'Asalto Convergente',
    groups: [
      { type: 'phantom', count: 8, intervalMs: 560 },
      { type: 'armored', count: 4, intervalMs: 1050 },
    ],
    clearBonusEnergy: 70,
  },
  {
    waveNumber: 3,
    title: 'Bio-Enjambre Doble',
    groups: [
      { type: 'regen', count: 6, intervalMs: 880 },
      { type: 'interceptor', count: 12, intervalMs: 480 },
    ],
    clearBonusEnergy: 80,
  },
  {
    waveNumber: 4,
    title: 'Martillo Orbital',
    groups: [
      { type: 'armored', count: 7, intervalMs: 880 },
      { type: 'phantom', count: 10, intervalMs: 500 },
    ],
    clearBonusEnergy: 95,
  },
  {
    waveNumber: 5,
    title: 'Doble Comandante',
    groups: [
      { type: 'striker', count: 12, intervalMs: 540 },
      { type: 'overlord', count: 2, intervalMs: 1450 },
    ],
    clearBonusEnergy: 120,
  },
  {
    waveNumber: 6,
    title: 'Avalancha Espectral',
    groups: [
      { type: 'phantom', count: 14, intervalMs: 420 },
      { type: 'regen', count: 8, intervalMs: 780 },
    ],
    clearBonusEnergy: 135,
  },
  {
    waveNumber: 7,
    title: 'Ruptura Simultánea',
    groups: [
      { type: 'armored', count: 9, intervalMs: 780 },
      { type: 'interceptor', count: 16, intervalMs: 390 },
      { type: 'overlord', count: 2, intervalMs: 1380 },
    ],
    clearBonusEnergy: 150,
  },
  {
    waveNumber: 8,
    title: 'Legión Inmortal',
    groups: [
      { type: 'regen', count: 10, intervalMs: 720 },
      { type: 'phantom', count: 14, intervalMs: 410 },
      { type: 'armored', count: 6, intervalMs: 800 },
    ],
    clearBonusEnergy: 170,
  },
  {
    waveNumber: 9,
    title: 'Choque de Titanes',
    groups: [
      { type: 'armored', count: 10, intervalMs: 720 },
      { type: 'overlord', count: 4, intervalMs: 1300 },
    ],
    clearBonusEnergy: 195,
  },
  {
    waveNumber: 10,
    title: 'Tormenta de Dos Frentes',
    groups: [
      { type: 'phantom', count: 16, intervalMs: 380 },
      { type: 'regen', count: 10, intervalMs: 680 },
      { type: 'overlord', count: 5, intervalMs: 1250 },
    ],
    clearBonusEnergy: 260,
  },
];

const CORE_WAVES_OMEGA: WaveDef[] = [
  {
    waveNumber: 1,
    title: 'Apertura Omega',
    groups: [
      { type: 'interceptor', count: 12, intervalMs: 520 },
      { type: 'phantom', count: 6, intervalMs: 560 },
    ],
    clearBonusEnergy: 65,
  },
  {
    waveNumber: 2,
    title: 'Vanguardia Bio-Acero',
    groups: [
      { type: 'armored', count: 6, intervalMs: 880 },
      { type: 'regen', count: 6, intervalMs: 850 },
    ],
    clearBonusEnergy: 80,
  },
  {
    waveNumber: 3,
    title: 'Vórtice Letal',
    groups: [
      { type: 'phantom', count: 14, intervalMs: 420 },
      { type: 'striker', count: 12, intervalMs: 500 },
    ],
    clearBonusEnergy: 95,
  },
  {
    waveNumber: 4,
    title: 'Horda Inquebrantable',
    groups: [
      { type: 'regen', count: 8, intervalMs: 740 },
      { type: 'armored', count: 8, intervalMs: 780 },
      { type: 'overlord', count: 2, intervalMs: 1350 },
    ],
    clearBonusEnergy: 115,
  },
  {
    waveNumber: 5,
    title: 'Asedio Singularidad',
    groups: [
      { type: 'phantom', count: 16, intervalMs: 380 },
      { type: 'armored', count: 8, intervalMs: 740 },
      { type: 'overlord', count: 3, intervalMs: 1300 },
    ],
    clearBonusEnergy: 135,
  },
  {
    waveNumber: 6,
    title: 'Furia Regenerativa',
    groups: [
      { type: 'regen', count: 12, intervalMs: 660 },
      { type: 'interceptor', count: 18, intervalMs: 360 },
    ],
    clearBonusEnergy: 150,
  },
  {
    waveNumber: 7,
    title: 'Muro de Comandantes',
    groups: [
      { type: 'armored', count: 10, intervalMs: 700 },
      { type: 'overlord', count: 4, intervalMs: 1220 },
    ],
    clearBonusEnergy: 170,
  },
  {
    waveNumber: 8,
    title: 'Pulso de Extinción',
    groups: [
      { type: 'phantom', count: 18, intervalMs: 350 },
      { type: 'regen', count: 10, intervalMs: 640 },
      { type: 'overlord', count: 4, intervalMs: 1180 },
    ],
    clearBonusEnergy: 190,
  },
  {
    waveNumber: 9,
    title: 'Élite del Abismo',
    groups: [
      { type: 'armored', count: 12, intervalMs: 640 },
      { type: 'regen', count: 10, intervalMs: 620 },
      { type: 'overlord', count: 5, intervalMs: 1150 },
    ],
    clearBonusEnergy: 220,
  },
  {
    waveNumber: 10,
    title: 'Juicio Final Omega',
    groups: [
      { type: 'phantom', count: 20, intervalMs: 330 },
      { type: 'armored', count: 12, intervalMs: 600 },
      { type: 'overlord', count: 6, intervalMs: 1100 },
    ],
    clearBonusEnergy: 300,
  },
];

export const CORE_LEVELS: CoreLevelDef[] = [
  {
    id: 'orbital_alpha',
    index: 1,
    name: 'Nivel 1: Anillo Alfa',
    shortName: 'NV.1 ANILLO ALFA',
    subtitle: '1 Ruta Orbital',
    threatLabel: 'TÁCTICO',
    description: 'Órbita clásica de entrada única con 8 nodos equilibrados alrededor del Núcleo.',
    bgTint: 0x040714,
    trackColor: 0x22d3ee,
    trackGlow: 0x0284c7,
    spokeColor: 0x312e81,
    accentHex: '#22d3ee',
    enemyHpScale: 1.0,
    enemySpeedScale: 1.0,
    waveEnergyBonusScale: 1.0,
    paths: [buildAlphaPath()],
    pads: [
      ...makeOrbitPads([-135, -42, 42, 138], 144, 112, 0, 'inner'),
      ...makeOrbitPads([-98, -4, 86, 172], 234, 182, 4, 'outer'),
    ],
    waves: CORE_WAVES_ALPHA,
  },
  {
    id: 'twin_spiral',
    index: 2,
    name: 'Nivel 2: Espiral Sombra',
    shortName: 'NV.2 ESPIRAL SOMBRA',
    subtitle: 'Espiral Rápida (+22% HP)',
    threatLabel: 'AVANZADO',
    description: 'Trayectoria en espiral cerrada con aparición de Espectros Fásicos veloces.',
    bgTint: 0x07061a,
    trackColor: 0xa855f7,
    trackGlow: 0x6b21a8,
    spokeColor: 0x4c1d95,
    accentHex: '#c084fc',
    enemyHpScale: 1.22,
    enemySpeedScale: 1.12,
    waveEnergyBonusScale: 0.96,
    paths: [buildTwinSpiralPath()],
    pads: [
      ...makeOrbitPads([-160, -70, 20, 110], 132, 102, 0, 'inner'),
      ...makeOrbitPads([-122, -26, 66, 152], 236, 178, 4, 'outer'),
    ],
    waves: CORE_WAVES_SPIRAL,
  },
  {
    id: 'hex_corridor',
    index: 3,
    name: 'Nivel 3: Corredor Hexagonal',
    shortName: 'NV.3 CORREDOR HEX',
    subtitle: 'Bio-Drones (+45% HP)',
    threatLabel: 'DIFÍCIL',
    description: 'Fortaleza hexagonal con Drones Bio-Núcleo que regeneran vida en ruta.',
    bgTint: 0x031116,
    trackColor: 0x10b981,
    trackGlow: 0x047857,
    spokeColor: 0x064e3b,
    accentHex: '#34d399',
    enemyHpScale: 1.32,
    enemySpeedScale: 1.12,
    waveEnergyBonusScale: 0.95,
    paths: [buildHexCorridorPath()],
    pads: [
      ...makeOrbitPads([-148, -32, 32, 148], 130, 98, 0, 'inner'),
      ...makeOrbitPads([-90, 0, 90, 180], 246, 176, 4, 'outer'),
    ],
    waves: CORE_WAVES_HEX,
  },
  {
    id: 'dual_breach',
    index: 4,
    name: 'Nivel 4: Doble Brecha',
    shortName: 'NV.4 DOBLE BRECHA',
    subtitle: '2 Rutas Simultáneas (+55% HP)',
    threatLabel: 'MUY DIFÍCIL',
    description: 'Dos portales hostiles atacan por flancos opuestos a la vez hacia el Núcleo.',
    bgTint: 0x150611,
    trackColor: 0xf43f5e,
    trackGlow: 0x9f1239,
    spokeColor: 0x881337,
    accentHex: '#fb7185',
    enemyHpScale: 1.55,
    enemySpeedScale: 1.18,
    waveEnergyBonusScale: 0.92,
    paths: buildDualBreachPaths(),
    pads: [
      ...makeOrbitPads([-115, -65, 65, 115], 140, 108, 0, 'inner'),
      ...makeOrbitPads([-155, -25, 25, 155], 242, 174, 4, 'outer'),
    ],
    waves: CORE_WAVES_DUAL,
  },
  {
    id: 'omega_vortex',
    index: 5,
    name: 'Nivel 5: Bastión Omega',
    shortName: 'NV.5 BASTIÓN OMEGA',
    subtitle: 'Vórtice Doble (+78% HP)',
    threatLabel: 'EXTREMO',
    description: 'Solo 7 plataformas tácticas contra vórtices gemelos y 6 Comandantes finales.',
    bgTint: 0x140b03,
    trackColor: 0xf59e0b,
    trackGlow: 0xb45309,
    spokeColor: 0x78350f,
    accentHex: '#fbbf24',
    enemyHpScale: 1.78,
    enemySpeedScale: 1.22,
    waveEnergyBonusScale: 0.92,
    paths: buildOmegaVortexPaths(),
    pads: [
      ...makeOrbitPads([-130, -45, 55, 145], 128, 98, 0, 'inner'),
      ...makeOrbitPads([-92, 8, 178], 238, 176, 4, 'outer'),
    ],
    waves: CORE_WAVES_OMEGA,
  },
];

export const CORE_DIFFICULTIES: CoreDifficultyDef[] = [
  {
    id: 'cadet',
    name: 'Cadete',
    shortName: 'CADETE',
    description: 'Mayor energía inicial y ritmo accesible para planificar defensas.',
    startingCoreHp: 115,
    startingEnergy: 260,
    enemyHpMult: 0.85,
    enemySpeedMult: 0.92,
    rewardMult: 1.12,
    scoreMult: 0.85,
    bombCharges: 3,
    empCharges: 2,
    shieldCharges: 2,
    accentColor: 0x34d399,
    accentHex: '#34d399',
  },
  {
    id: 'commander',
    name: 'Comandante',
    shortName: 'COMANDANTE',
    description: 'Equilibrio táctico exigente con drones veloces y economía balanceada.',
    startingCoreHp: 100,
    startingEnergy: 230,
    enemyHpMult: 1.02,
    enemySpeedMult: 1.02,
    rewardMult: 1.0,
    scoreMult: 1.0,
    bombCharges: 3,
    empCharges: 2,
    shieldCharges: 2,
    accentColor: 0x22d3ee,
    accentHex: '#22d3ee',
  },
  {
    id: 'master',
    name: 'Maestro',
    shortName: 'MAESTRO',
    description: 'Oleadas blindadas (+32% HP), mayor velocidad y margen táctico exigente.',
    startingCoreHp: 90,
    startingEnergy: 205,
    enemyHpMult: 1.32,
    enemySpeedMult: 1.12,
    rewardMult: 0.92,
    scoreMult: 1.25,
    bombCharges: 2,
    empCharges: 2,
    shieldCharges: 1,
    accentColor: 0xf97316,
    accentHex: '#fb923c',
  },
  {
    id: 'nightmare',
    name: 'Pesadilla',
    shortName: 'PESADILLA',
    description: 'Desafío extremo: +65% HP, +22% velocidad hostil y núcleo frágil (x1.5 PTS).',
    startingCoreHp: 75,
    startingEnergy: 190,
    enemyHpMult: 1.65,
    enemySpeedMult: 1.22,
    rewardMult: 0.85,
    scoreMult: 1.5,
    bombCharges: 2,
    empCharges: 1,
    shieldCharges: 1,
    accentColor: 0xf43f5e,
    accentHex: '#fb7185',
  },
];

export function sampleLevelTrack(level: CoreLevelDef, pathIndex: number, distancePx: number): PathSample {
  const track = level.paths[pathIndex % level.paths.length];
  const { samples, totalLength } = track;
  const clamped = Math.max(0, Math.min(totalLength, distancePx));
  let lo = 0;
  let hi = samples.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].dist <= clamped) lo = mid;
    else hi = mid;
  }
  const a = samples[lo];
  const b = samples[hi];
  const span = Math.max(0.0001, b.dist - a.dist);
  const f = (clamped - a.dist) / span;
  return {
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    dist: clamped,
    heading: a.heading,
  };
}

export function getLevelTrackLength(level: CoreLevelDef, pathIndex: number): number {
  const track = level.paths[pathIndex % level.paths.length];
  return track.totalLength;
}

export const CORE_DEFENSE_SESSION: {
  difficultyId: CoreDifficultyId;
  levelId: CoreLevelId;
  carryScore: number;
} = {
  difficultyId: 'commander',
  levelId: 'orbital_alpha',
  carryScore: 0,
};

const RECORDS_STORAGE_KEY = 'vision_therapy_core_defense_records_v1';

export function loadCoreDefenseRecord(): CoreDefenseRecord {
  try {
    const raw = localStorage.getItem(RECORDS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const completedLevels: CoreLevelId[] = Array.isArray(parsed?.completedLevels)
        ? parsed.completedLevels
        : [];
      return {
        bestScore: Number(parsed?.bestScore) || 0,
        bestWave: Number(parsed?.bestWave) || 0,
        victories: Number(parsed?.victories) || 0,
        completedLevels,
        bossUnlocked: Boolean(parsed?.bossUnlocked) || completedLevels.includes('omega_vortex'),
        bossDefeated: Boolean(parsed?.bossDefeated),
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    bestScore: 0,
    bestWave: 0,
    victories: 0,
    completedLevels: [],
    bossUnlocked: false,
    bossDefeated: false,
  };
}

export function saveCoreDefenseRecord(
  score: number,
  waveReached: number,
  victory: boolean,
  levelId?: CoreLevelId
): CoreDefenseRecord {
  const prev = loadCoreDefenseRecord();
  const completedSet = new Set<CoreLevelId>(prev.completedLevels);
  if (victory && levelId) {
    completedSet.add(levelId);
  }
  const bossUnlocked =
    Boolean(prev.bossUnlocked) ||
    completedSet.has('omega_vortex') ||
    (victory && levelId === 'omega_vortex');
  const next: CoreDefenseRecord = {
    bestScore: Math.max(prev.bestScore, score),
    bestWave: Math.max(prev.bestWave, waveReached),
    victories: prev.victories + (victory ? 1 : 0),
    completedLevels: Array.from(completedSet),
    bossUnlocked,
    bossDefeated: Boolean(prev.bossDefeated),
  };
  try {
    localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function saveCoreDefenseBossRecord(
  score: number,
  defeated: boolean
): CoreDefenseRecord {
  const prev = loadCoreDefenseRecord();
  const next: CoreDefenseRecord = {
    bestScore: Math.max(prev.bestScore, score),
    bestWave: prev.bestWave,
    victories: prev.victories + (defeated ? 1 : 0),
    completedLevels: prev.completedLevels,
    bossUnlocked: true,
    bossDefeated: Boolean(prev.bossDefeated) || defeated,
  };
  try {
    localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}
