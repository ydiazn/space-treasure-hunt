export type BubbleColorId = 'red' | 'cyan' | 'emerald' | 'amber' | 'violet' | 'pink';

export type BubbleSpecialType = 'normal' | 'rainbow' | 'bomb' | 'ice' | 'armored';

export type BubbleGameMode = 'campaign' | 'endless';

export interface BubbleColorDef {
  id: BubbleColorId;
  label: string;
  fill: number;
  highlight: number;
  rim: number;
  hexText: string;
}

export interface BubbleCell {
  row: number;
  col: number;
  color: BubbleColorId;
  special: BubbleSpecialType;
  armorHp: number;
}

export interface BubbleLevelDef {
  index: number;
  id: string;
  name: string;
  shortName: string;
  subtitle: string;
  colorsCount: number;
  shotsPerDrop: number;
  initialRows: number;
  accentColor: number;
  accentHex: string;
  bgTint: number;
  railColor: number;
  pattern: 'classic' | 'diamond' | 'arch' | 'spiral' | 'fortress';
}

export interface BubbleShooterRecord {
  bestScore: number;
  highestLevel: number;
  victories: number;
  totalPopped: number;
  completedLevels: number[];
}

// Arena & Hex Geometry Constants (Centered inside 1100x660 canvas)
export const BS_ARENA_LEFT = 264;
export const BS_ARENA_RIGHT = 836;
export const BS_ARENA_TOP = 64;
export const BS_DANGER_Y = 538;
export const BS_CANNON_X = (BS_ARENA_LEFT + BS_ARENA_RIGHT) / 2; // 550
export const BS_CANNON_Y = 594;

export const BS_RADIUS = 20.5;
export const BS_DIAM = BS_RADIUS * 2; // 41
export const BS_ROW_DY = 35.5;
export const BS_COLS_EVEN = 13;
export const BS_COLS_ODD = 12;
export const BS_GRID_LEFT = BS_CANNON_X - ((BS_COLS_EVEN - 1) * BS_DIAM) / 2; // 304

export const BUBBLE_COLORS: Record<BubbleColorId, BubbleColorDef> = {
  red: {
    id: 'red',
    label: 'Rubí',
    fill: 0xf43f5e,
    highlight: 0xfda4af,
    rim: 0x9f1239,
    hexText: '#fb7185',
  },
  cyan: {
    id: 'cyan',
    label: 'Cian',
    fill: 0x06b6d4,
    highlight: 0xa5f3fc,
    rim: 0x155e75,
    hexText: '#22d3ee',
  },
  emerald: {
    id: 'emerald',
    label: 'Esmeralda',
    fill: 0x10b981,
    highlight: 0x6ee7b7,
    rim: 0x065f46,
    hexText: '#34d399',
  },
  amber: {
    id: 'amber',
    label: 'Ámbar',
    fill: 0xf59e0b,
    highlight: 0xfde68a,
    rim: 0x92400e,
    hexText: '#fbbf24',
  },
  violet: {
    id: 'violet',
    label: 'Amatista',
    fill: 0x8b5cf6,
    highlight: 0xddd6fe,
    rim: 0x5b21b6,
    hexText: '#a78bfa',
  },
  pink: {
    id: 'pink',
    label: 'Magenta',
    fill: 0xec4899,
    highlight: 0xfbcfe8,
    rim: 0x9d174d,
    hexText: '#f472b6',
  },
};

export const BUBBLE_COLOR_ORDER: BubbleColorId[] = [
  'red',
  'cyan',
  'emerald',
  'amber',
  'violet',
  'pink',
];

export const BUBBLE_LEVELS: BubbleLevelDef[] = [
  {
    index: 1,
    id: 'prism_entry',
    name: 'Sector 1: Prisma Inicial',
    shortName: 'NV.1 PRISMA',
    subtitle: '4 Colores • Descenso Suave',
    colorsCount: 4,
    shotsPerDrop: 6,
    initialRows: 6,
    accentColor: 0x38bdf8,
    accentHex: '#38bdf8',
    bgTint: 0x050b1c,
    railColor: 0x0284c7,
    pattern: 'classic',
  },
  {
    index: 2,
    id: 'twin_diamond',
    name: 'Sector 2: Diamante Dual',
    shortName: 'NV.2 DIAMANTE',
    subtitle: '5 Colores • Arcoíris Activo',
    colorsCount: 5,
    shotsPerDrop: 6,
    initialRows: 7,
    accentColor: 0x34d399,
    accentHex: '#34d399',
    bgTint: 0x041219,
    railColor: 0x059669,
    pattern: 'diamond',
  },
  {
    index: 3,
    id: 'crystal_arch',
    name: 'Sector 3: Arco de Cristal',
    shortName: 'NV.3 ARCO',
    subtitle: '5 Colores • Escudos + Bombas',
    colorsCount: 5,
    shotsPerDrop: 5,
    initialRows: 7,
    accentColor: 0xa78bfa,
    accentHex: '#a78bfa',
    bgTint: 0x0c071c,
    railColor: 0x7c3aed,
    pattern: 'arch',
  },
  {
    index: 4,
    id: 'dichoptic_spiral',
    name: 'Sector 4: Espiral Óptica',
    shortName: 'NV.4 ESPIRAL',
    subtitle: '6 Colores • Cascadas Rápidas',
    colorsCount: 6,
    shotsPerDrop: 5,
    initialRows: 8,
    accentColor: 0xf472b6,
    accentHex: '#f472b6',
    bgTint: 0x160617,
    railColor: 0xdb2777,
    pattern: 'spiral',
  },
  {
    index: 5,
    id: 'supernova_fortress',
    name: 'Sector 5: Fortaleza Nova',
    shortName: 'NV.5 FORTALEZA',
    subtitle: '6 Colores • Núcleo Blindado',
    colorsCount: 6,
    shotsPerDrop: 4,
    initialRows: 8,
    accentColor: 0xfbbf24,
    accentHex: '#fbbf24',
    bgTint: 0x150c04,
    railColor: 0xd97706,
    pattern: 'fortress',
  },
];

export function getColsForRow(row: number, rowParityBase = 0): number {
  return (row + rowParityBase) % 2 === 0 ? BS_COLS_EVEN : BS_COLS_ODD;
}

export function hexCellToWorld(
  row: number,
  col: number,
  ceilingOffsetPx: number,
  rowParityBase = 0
): { x: number; y: number } {
  const isOdd = (row + rowParityBase) % 2 !== 0;
  const x = BS_GRID_LEFT + col * BS_DIAM + (isOdd ? BS_RADIUS : 0);
  const y = BS_ARENA_TOP + BS_RADIUS + 10 + ceilingOffsetPx + row * BS_ROW_DY;
  return { x, y };
}

export function getHexNeighbors(
  row: number,
  col: number,
  rowParityBase = 0
): Array<{ row: number; col: number }> {
  const isOdd = (row + rowParityBase) % 2 !== 0;
  const dirs = isOdd
    ? [
        [0, -1],
        [0, 1],
        [-1, 0],
        [-1, 1],
        [1, 0],
        [1, 1],
      ]
    : [
        [0, -1],
        [0, 1],
        [-1, -1],
        [-1, 0],
        [1, -1],
        [1, 0],
      ];

  return dirs
    .map(([dr, dc]) => ({ row: row + dr, col: col + dc }))
    .filter(({ row: r, col: c }) => {
      if (r < 0 || r >= 16) return false;
      const maxCols = getColsForRow(r, rowParityBase);
      return c >= 0 && c < maxCols;
    });
}

export function generateBubbleLevelLayout(level: BubbleLevelDef): BubbleCell[] {
  const palette = BUBBLE_COLOR_ORDER.slice(0, level.colorsCount);
  const cells: BubbleCell[] = [];

  for (let r = 0; r < level.initialRows; r++) {
    const cols = getColsForRow(r, 0);
    for (let c = 0; c < cols; c++) {
      let place = true;
      let colorIdx = (r + c) % palette.length;
      let special: BubbleSpecialType = 'normal';
      let armorHp = 1;

      if (level.pattern === 'classic') {
        // Grouped horizontal ribbons for satisfying chain clears
        colorIdx = (Math.floor(c / 2) + r * 2) % palette.length;
        if (r === level.initialRows - 1 && (c === 0 || c === cols - 1)) place = false;
      } else if (level.pattern === 'diamond') {
        const distCenter = Math.abs(c - cols / 2 + 0.5) + Math.abs(r - 3);
        if (r >= 5 && distCenter > 5.5) place = false;
        colorIdx = Math.floor(distCenter) % palette.length;
        if (r === 2 && c === Math.floor(cols / 2)) {
          special = 'bomb';
        }
      } else if (level.pattern === 'arch') {
        if (r >= 4 && c >= 4 && c <= cols - 5) place = false;
        colorIdx = (Math.abs(c - Math.floor(cols / 2)) + r) % palette.length;
        if (r === 3 && (c === 3 || c === cols - 4)) {
          special = 'armored';
          armorHp = 2;
        }
      } else if (level.pattern === 'spiral') {
        const angleWave = Math.floor(Math.sin(c * 0.65 + r * 0.85) * 2.5 + 3);
        colorIdx = Math.abs(angleWave + r) % palette.length;
        if (r === 4 && c === 6) special = 'ice';
        if (r === 2 && (c === 2 || c === cols - 3)) special = 'bomb';
      } else if (level.pattern === 'fortress') {
        const centerDist = Math.abs(c - Math.floor(cols / 2));
        if (r === 6 && centerDist <= 2) place = false;
        colorIdx = (centerDist + Math.floor(r / 2)) % palette.length;
        if ((r === 4 || r === 5) && (centerDist === 3 || centerDist === 0)) {
          special = 'armored';
          armorHp = 2;
        }
        if (r === 2 && c === Math.floor(cols / 2)) {
          special = 'bomb';
        }
      }

      if (place) {
        cells.push({
          row: r,
          col: c,
          color: palette[colorIdx],
          special,
          armorHp,
        });
      }
    }
  }

  return cells;
}

export const BUBBLE_SHOOTER_SESSION: {
  levelIndex: number;
  mode: BubbleGameMode;
} = {
  levelIndex: 1,
  mode: 'campaign',
};

const RECORDS_STORAGE_KEY = 'vision_therapy_bubble_shooter_records_v1';

export function loadBubbleShooterRecord(): BubbleShooterRecord {
  try {
    const raw = localStorage.getItem(RECORDS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        bestScore: Number(parsed?.bestScore) || 0,
        highestLevel: Number(parsed?.highestLevel) || 1,
        victories: Number(parsed?.victories) || 0,
        totalPopped: Number(parsed?.totalPopped) || 0,
        completedLevels: Array.isArray(parsed?.completedLevels) ? parsed.completedLevels : [],
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    bestScore: 0,
    highestLevel: 1,
    victories: 0,
    totalPopped: 0,
    completedLevels: [],
  };
}

export function saveBubbleShooterRecord(
  score: number,
  levelIndex: number,
  victory: boolean,
  poppedInMatch: number
): BubbleShooterRecord {
  const prev = loadBubbleShooterRecord();
  const completedSet = new Set<number>(prev.completedLevels);
  if (victory) {
    completedSet.add(levelIndex);
  }
  const next: BubbleShooterRecord = {
    bestScore: Math.max(prev.bestScore, score),
    highestLevel: Math.max(prev.highestLevel, victory ? Math.min(5, levelIndex + 1) : levelIndex),
    victories: prev.victories + (victory ? 1 : 0),
    totalPopped: prev.totalPopped + poppedInMatch,
    completedLevels: Array.from(completedSet),
  };
  try {
    localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}
