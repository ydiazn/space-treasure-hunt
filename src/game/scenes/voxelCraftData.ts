export type VoxelBlockId =
  | 'air'
  | 'grass'
  | 'dirt'
  | 'stone'
  | 'wood'
  | 'leaves'
  | 'planks'
  | 'cobble'
  | 'brick'
  | 'glass'
  | 'torch'
  | 'ladder'
  | 'lantern'
  | 'crystal_cyan'
  | 'crystal_amethyst'
  | 'coal_ore'
  | 'iron_ore'
  | 'gold_ore'
  | 'diamond_ore'
  | 'snow'
  | 'obsidian'
  | 'bedrock';

export type VoxelToolTier = 'wood' | 'stone' | 'iron' | 'diamond';

export type VoxelGameMode = 'survival' | 'creative';

export type VoxelBiomeId = 'emerald_meadow' | 'arctic_peaks' | 'volcanic_crater';

export interface VoxelBlockDef {
  id: VoxelBlockId;
  name: string;
  shortName: string;
  solid: boolean;
  climbable?: boolean;
  breakable: boolean;
  hardness: number; // base seconds to mine at NV.1
  primaryColor: number;
  secondaryColor: number;
  accentColor: number;
  dropId: VoxelBlockId;
  placeable: boolean;
  emitsLight?: boolean;
  lightColor?: number;
  lightRadius?: number;
  isRareOre?: boolean;
  points: number;
  xp: number;
}

export interface VoxelBiomeConfig {
  id: VoxelBiomeId;
  index: number;
  name: string;
  subtitle: string;
  accentColor: number;
  accentHex: string;
  skyDayTop: number;
  skyDayBottom: number;
  surfaceBlock: VoxelBlockId;
  subSurfaceBlock: VoxelBlockId;
  deepBlock: VoxelBlockId;
  treeDensity: number;
  oreRichness: number;
  mobAggression: number;
  difficultyLabel: string;
}

export interface VoxelCraftRecipe {
  id: string;
  name: string;
  description: string;
  category: 'blocks' | 'tools' | 'survival';
  cost: Partial<Record<VoxelBlockId, number>>;
  outputBlock?: { id: VoxelBlockId; count: number };
  outputTool?: VoxelToolTier;
  healHp?: number;
  accentColor: number;
  accentHex: string;
}

export interface VoxelCraftRecord {
  bestScore: number;
  totalBlocksMined: number;
  totalBlocksPlaced: number;
  diamondsFound: number;
  nightsSurvived: number;
}

export const VC_TILE_SIZE = 36;
export const VC_WORLD_COLS = 84;
export const VC_WORLD_ROWS = 40;

export const VOXEL_BLOCKS: Record<VoxelBlockId, VoxelBlockDef> = {
  air: {
    id: 'air',
    name: 'Aire',
    shortName: 'Aire',
    solid: false,
    breakable: false,
    hardness: 0,
    primaryColor: 0x000000,
    secondaryColor: 0x000000,
    accentColor: 0x000000,
    dropId: 'air',
    placeable: false,
    points: 0,
    xp: 0,
  },
  grass: {
    id: 'grass',
    name: 'Césped',
    shortName: 'Césped',
    solid: true,
    breakable: true,
    hardness: 0.32,
    primaryColor: 0x8b4a2b,
    secondaryColor: 0x34c724,
    accentColor: 0x74eb4b,
    dropId: 'dirt',
    placeable: true,
    points: 10,
    xp: 4,
  },
  dirt: {
    id: 'dirt',
    name: 'Tierra',
    shortName: 'Tierra',
    solid: true,
    breakable: true,
    hardness: 0.3,
    primaryColor: 0x8b4a2b,
    secondaryColor: 0x5c2e16,
    accentColor: 0xb06338,
    dropId: 'dirt',
    placeable: true,
    points: 8,
    xp: 3,
  },
  snow: {
    id: 'snow',
    name: 'Nieve Compacta',
    shortName: 'Nieve',
    solid: true,
    breakable: true,
    hardness: 0.28,
    primaryColor: 0xe2e8f0,
    secondaryColor: 0x94a3b8,
    accentColor: 0xffffff,
    dropId: 'snow',
    placeable: true,
    points: 10,
    xp: 4,
  },
  stone: {
    id: 'stone',
    name: 'Piedra de Caverna',
    shortName: 'Piedra',
    solid: true,
    breakable: true,
    hardness: 0.56,
    primaryColor: 0x4b5572,
    secondaryColor: 0x2d354c,
    accentColor: 0x7280a4,
    dropId: 'cobble',
    placeable: true,
    points: 15,
    xp: 6,
  },
  cobble: {
    id: 'cobble',
    name: 'Roca Labrada',
    shortName: 'Roca',
    solid: true,
    breakable: true,
    hardness: 0.52,
    primaryColor: 0x566180,
    secondaryColor: 0x313a54,
    accentColor: 0x8493b8,
    dropId: 'cobble',
    placeable: true,
    points: 15,
    xp: 5,
  },
  wood: {
    id: 'wood',
    name: 'Viga de Roble',
    shortName: 'Madera',
    solid: true,
    breakable: true,
    hardness: 0.4,
    primaryColor: 0x8a4b22,
    secondaryColor: 0x592d11,
    accentColor: 0xb86e37,
    dropId: 'wood',
    placeable: true,
    points: 14,
    xp: 6,
  },
  leaves: {
    id: 'leaves',
    name: 'Hojas',
    shortName: 'Hojas',
    solid: false,
    breakable: true,
    hardness: 0.16,
    primaryColor: 0x22a82e,
    secondaryColor: 0x147021,
    accentColor: 0x67e858,
    dropId: 'leaves',
    placeable: true,
    points: 5,
    xp: 2,
  },
  planks: {
    id: 'planks',
    name: 'Tablones',
    shortName: 'Tablón',
    solid: true,
    breakable: true,
    hardness: 0.34,
    primaryColor: 0xb87338,
    secondaryColor: 0x7d481d,
    accentColor: 0xdca064,
    dropId: 'planks',
    placeable: true,
    points: 12,
    xp: 4,
  },
  brick: {
    id: 'brick',
    name: 'Ladrillo Rojo',
    shortName: 'Ladrillo',
    solid: true,
    breakable: true,
    hardness: 0.5,
    primaryColor: 0xb92b27,
    secondaryColor: 0x7a1c1a,
    accentColor: 0xe2e8f0,
    dropId: 'brick',
    placeable: true,
    points: 20,
    xp: 6,
  },
  glass: {
    id: 'glass',
    name: 'Cristal Cuántico',
    shortName: 'Cristal',
    solid: true,
    breakable: true,
    hardness: 0.2,
    primaryColor: 0x38bdf8,
    secondaryColor: 0x0284c7,
    accentColor: 0xe0f2fe,
    dropId: 'glass',
    placeable: true,
    points: 18,
    xp: 5,
  },
  torch: {
    id: 'torch',
    name: 'Antorcha',
    shortName: 'Antorcha',
    solid: false,
    breakable: true,
    hardness: 0.12,
    primaryColor: 0x92400e,
    secondaryColor: 0xf97316,
    accentColor: 0xfef08a,
    dropId: 'torch',
    placeable: true,
    emitsLight: true,
    lightColor: 0xffb020,
    lightRadius: 145,
    isRareOre: true,
    points: 15,
    xp: 3,
  },
  ladder: {
    id: 'ladder',
    name: 'Escalera de Mina',
    shortName: 'Escalera',
    solid: false,
    climbable: true,
    breakable: true,
    hardness: 0.2,
    primaryColor: 0xb4692c,
    secondaryColor: 0x6e3b14,
    accentColor: 0xe29b58,
    dropId: 'ladder',
    placeable: true,
    points: 12,
    xp: 4,
  },
  lantern: {
    id: 'lantern',
    name: 'Farol de Mina',
    shortName: 'Farol',
    solid: false,
    breakable: true,
    hardness: 0.22,
    primaryColor: 0x7c431b,
    secondaryColor: 0xffa81c,
    accentColor: 0xfff3a1,
    dropId: 'lantern',
    placeable: true,
    emitsLight: true,
    lightColor: 0xffb732,
    lightRadius: 175,
    isRareOre: true,
    points: 25,
    xp: 8,
  },
  crystal_cyan: {
    id: 'crystal_cyan',
    name: 'Cristal Cian Luminoso',
    shortName: 'C. Cian',
    solid: false,
    breakable: true,
    hardness: 0.75,
    primaryColor: 0x06b6d4,
    secondaryColor: 0x38f2ff,
    accentColor: 0xe0ffff,
    dropId: 'diamond_ore',
    placeable: false,
    emitsLight: true,
    lightColor: 0x22d3ee,
    lightRadius: 150,
    isRareOre: true,
    points: 220,
    xp: 45,
  },
  crystal_amethyst: {
    id: 'crystal_amethyst',
    name: 'Geoda Amatista',
    shortName: 'Amatista',
    solid: false,
    breakable: true,
    hardness: 0.72,
    primaryColor: 0x9333ea,
    secondaryColor: 0xd946ef,
    accentColor: 0xf5d0fe,
    dropId: 'gold_ore',
    placeable: false,
    emitsLight: true,
    lightColor: 0xc026d3,
    lightRadius: 145,
    isRareOre: true,
    points: 160,
    xp: 35,
  },
  coal_ore: {
    id: 'coal_ore',
    name: 'Mena de Carbón',
    shortName: 'Carbón',
    solid: true,
    breakable: true,
    hardness: 0.62,
    primaryColor: 0x4b5572,
    secondaryColor: 0x111521,
    accentColor: 0x334155,
    dropId: 'coal_ore',
    placeable: true,
    isRareOre: true,
    points: 30,
    xp: 12,
  },
  iron_ore: {
    id: 'iron_ore',
    name: 'Mena de Hierro',
    shortName: 'Hierro',
    solid: true,
    breakable: true,
    hardness: 0.78,
    primaryColor: 0x4b5572,
    secondaryColor: 0xf97316,
    accentColor: 0xfed7aa,
    dropId: 'iron_ore',
    placeable: true,
    emitsLight: true,
    lightColor: 0xf97316,
    lightRadius: 68,
    isRareOre: true,
    points: 55,
    xp: 20,
  },
  gold_ore: {
    id: 'gold_ore',
    name: 'Mena de Oro',
    shortName: 'Oro',
    solid: true,
    breakable: true,
    hardness: 0.92,
    primaryColor: 0x4b5572,
    secondaryColor: 0xfacc15,
    accentColor: 0xfef9c3,
    dropId: 'gold_ore',
    placeable: true,
    emitsLight: true,
    lightColor: 0xfacc15,
    lightRadius: 82,
    isRareOre: true,
    points: 95,
    xp: 32,
  },
  diamond_ore: {
    id: 'diamond_ore',
    name: 'Mena de Diamante',
    shortName: 'Diamante',
    solid: true,
    breakable: true,
    hardness: 1.15,
    primaryColor: 0x434d69,
    secondaryColor: 0x22d3ee,
    accentColor: 0xcffafe,
    dropId: 'diamond_ore',
    placeable: true,
    emitsLight: true,
    lightColor: 0x22d3ee,
    lightRadius: 96,
    isRareOre: true,
    points: 185,
    xp: 55,
  },
  obsidian: {
    id: 'obsidian',
    name: 'Obsidiana',
    shortName: 'Obsidiana',
    solid: true,
    breakable: true,
    hardness: 1.35,
    primaryColor: 0x231b46,
    secondaryColor: 0x4c1d95,
    accentColor: 0xa855f7,
    dropId: 'obsidian',
    placeable: true,
    points: 60,
    xp: 24,
  },
  bedrock: {
    id: 'bedrock',
    name: 'Roca Madre',
    shortName: 'Bedrock',
    solid: true,
    breakable: false,
    hardness: 999,
    primaryColor: 0x0f172a,
    secondaryColor: 0x1e293b,
    accentColor: 0x334155,
    dropId: 'bedrock',
    placeable: false,
    points: 0,
    xp: 0,
  },
};

export const TOOL_STATS: Record<
  VoxelToolTier,
  { name: string; speedMult: number; damage: number; color: number; hex: string }
> = {
  wood: { name: 'Pico de Madera', speedMult: 1.0, damage: 20, color: 0xd99b52, hex: '#e2a965' },
  stone: { name: 'Pico de Piedra', speedMult: 1.7, damage: 30, color: 0x94a3b8, hex: '#cbd5e1' },
  iron: { name: 'Pico de Hierro', speedMult: 2.5, damage: 44, color: 0xfdba74, hex: '#fed7aa' },
  diamond: { name: 'Pico de Diamante', speedMult: 3.8, damage: 68, color: 0x38f2ff, hex: '#67e8f9' },
};

export const VOXEL_BIOMES: VoxelBiomeConfig[] = [
  {
    id: 'emerald_meadow',
    index: 1,
    name: 'Mina Esmeralda',
    subtitle: 'Pradera con pozo minero, faroles y grutas de cristal',
    accentColor: 0x22c55e,
    accentHex: '#4ade80',
    skyDayTop: 0x78a7ff,
    skyDayBottom: 0xa8cbff,
    surfaceBlock: 'grass',
    subSurfaceBlock: 'dirt',
    deepBlock: 'stone',
    treeDensity: 0.12,
    oreRichness: 1.15,
    mobAggression: 0.85,
    difficultyLabel: 'Clásico',
  },
  {
    id: 'arctic_peaks',
    index: 2,
    name: 'Grutas Árticas',
    subtitle: 'Picos nevados y cavernas ricas en diamantes cian',
    accentColor: 0x38bdf8,
    accentHex: '#38bdf8',
    skyDayTop: 0x1d4ed8,
    skyDayBottom: 0x60a5fa,
    surfaceBlock: 'snow',
    subSurfaceBlock: 'stone',
    deepBlock: 'stone',
    treeDensity: 0.08,
    oreRichness: 1.45,
    mobAggression: 1.05,
    difficultyLabel: 'Explorador',
  },
  {
    id: 'volcanic_crater',
    index: 3,
    name: 'Abismo Obsidiana',
    subtitle: 'Estratos profundos con geodas, oro y diamantes',
    accentColor: 0xf97316,
    accentHex: '#fb923c',
    skyDayTop: 0x451a03,
    skyDayBottom: 0x9a3412,
    surfaceBlock: 'obsidian',
    subSurfaceBlock: 'stone',
    deepBlock: 'obsidian',
    treeDensity: 0.05,
    oreRichness: 1.75,
    mobAggression: 1.25,
    difficultyLabel: 'Desafío',
  },
];

export const VOXEL_CRAFT_RECIPES: VoxelCraftRecipe[] = [
  {
    id: 'craft_torch',
    name: '5× Antorchas de Mina',
    description: 'Iluminan túneles oscuros y ahuyentan mobs cercanos.',
    category: 'blocks',
    cost: { coal_ore: 1 },
    outputBlock: { id: 'torch', count: 5 },
    accentColor: 0xf97316,
    accentHex: '#fb923c',
  },
  {
    id: 'craft_ladder',
    name: '6× Escaleras de Mina',
    description: 'Sube y baja pozos verticales pulsando [W/S].',
    category: 'blocks',
    cost: { wood: 1 },
    outputBlock: { id: 'ladder', count: 6 },
    accentColor: 0xd97706,
    accentHex: '#fbbf24',
  },
  {
    id: 'craft_lantern',
    name: '2× Faroles Colgantes',
    description: 'Luz cálida intensa de largo alcance para cavernas.',
    category: 'blocks',
    cost: { coal_ore: 1, iron_ore: 1 },
    outputBlock: { id: 'lantern', count: 2 },
    accentColor: 0xfacc15,
    accentHex: '#fde047',
  },
  {
    id: 'craft_planks',
    name: '4× Tablones / Puentes',
    description: 'Construye plataformas y refugios sobre abismos.',
    category: 'blocks',
    cost: { wood: 1 },
    outputBlock: { id: 'planks', count: 4 },
    accentColor: 0xc28345,
    accentHex: '#deb078',
  },
  {
    id: 'craft_glass',
    name: '6× Cristal Cuántico',
    description: 'Bloques transparentes luminosos para ventanas y domos.',
    category: 'blocks',
    cost: { cobble: 2, coal_ore: 1 },
    outputBlock: { id: 'glass', count: 6 },
    accentColor: 0x38bdf8,
    accentHex: '#7dd3fc',
  },
  {
    id: 'craft_stone_pick',
    name: 'Pico de Piedra (x1.7)',
    description: 'Excava piedra y menas mucho más rápido (+30 daño).',
    category: 'tools',
    cost: { cobble: 4, coal_ore: 1 },
    outputTool: 'stone',
    accentColor: 0x94a3b8,
    accentHex: '#cbd5e1',
  },
  {
    id: 'craft_iron_pick',
    name: 'Pico de Hierro (x2.5)',
    description: 'Perfora oro y diamantes con rapidez (+44 daño).',
    category: 'tools',
    cost: { iron_ore: 3, coal_ore: 2 },
    outputTool: 'iron',
    accentColor: 0xfdba74,
    accentHex: '#fed7aa',
  },
  {
    id: 'craft_diamond_pick',
    name: 'Pico de Diamante (x3.8)',
    description: 'Herramienta maestra azul brillante (+68 daño).',
    category: 'tools',
    cost: { diamond_ore: 3, gold_ore: 1 },
    outputTool: 'diamond',
    accentColor: 0x22d3ee,
    accentHex: '#67e8f9',
  },
  {
    id: 'craft_golden_apple',
    name: 'Elixir Dorado (+100% HP)',
    description: 'Restaura los 3 corazones de salud al instante.',
    category: 'survival',
    cost: { gold_ore: 1 },
    healHp: 100,
    accentColor: 0xf43f5e,
    accentHex: '#fb7185',
  },
];

export const VOXEL_CRAFT_SESSION: {
  biomeId: VoxelBiomeId;
  mode: VoxelGameMode;
} = {
  biomeId: 'emerald_meadow',
  mode: 'survival',
};

const STORAGE_KEY = 'vision_therapy_voxel_craft_v1';

export function loadVoxelCraftRecord(): VoxelCraftRecord {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<VoxelCraftRecord>;
      return {
        bestScore: Number(p.bestScore ?? 0),
        totalBlocksMined: Number(p.totalBlocksMined ?? 0),
        totalBlocksPlaced: Number(p.totalBlocksPlaced ?? 0),
        diamondsFound: Number(p.diamondsFound ?? 0),
        nightsSurvived: Number(p.nightsSurvived ?? 0),
      };
    }
  } catch {
    // Ignore storage issues
  }
  return {
    bestScore: 0,
    totalBlocksMined: 0,
    totalBlocksPlaced: 0,
    diamondsFound: 0,
    nightsSurvived: 0,
  };
}

export function saveVoxelCraftRecord(patch: Partial<VoxelCraftRecord>): VoxelCraftRecord {
  const cur = loadVoxelCraftRecord();
  const next: VoxelCraftRecord = {
    bestScore: Math.max(cur.bestScore, patch.bestScore ?? 0),
    totalBlocksMined: Math.max(cur.totalBlocksMined, patch.totalBlocksMined ?? cur.totalBlocksMined),
    totalBlocksPlaced: Math.max(cur.totalBlocksPlaced, patch.totalBlocksPlaced ?? cur.totalBlocksPlaced),
    diamondsFound: Math.max(cur.diamondsFound, patch.diamondsFound ?? cur.diamondsFound),
    nightsSurvived: Math.max(cur.nightsSurvived, patch.nightsSurvived ?? cur.nightsSurvived),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage issues
  }
  return next;
}

export function getBiomeConfig(id: VoxelBiomeId): VoxelBiomeConfig {
  return VOXEL_BIOMES.find((b) => b.id === id) ?? VOXEL_BIOMES[0];
}

export interface GeneratedVoxelWorld {
  grid: VoxelBlockId[][];
  surfaceHeights: number[];
  flowers: Set<string>;
  spawnCol: number;
  spawnRow: number;
}

/**
 * Generates an atmospheric procedural 2D cave-mining world featuring a scenic
 * starter cavern complex (grassy surface + wooden ladder shaft + hanging lanterns
 * + glowing cyan/amethyst crystal grottoes + rich ore veins) surrounded by expansive
 * procedural hills, trees, deep caverns, and tiered ores.
 */
export function generateVoxelWorld(biome: VoxelBiomeConfig): GeneratedVoxelWorld {
  const grid: VoxelBlockId[][] = Array.from({ length: VC_WORLD_ROWS }, () =>
    Array.from({ length: VC_WORLD_COLS }, () => 'air' as VoxelBlockId)
  );
  const surfaceHeights: number[] = [];
  const flowers = new Set<string>();

  const centerCol = Math.floor(VC_WORLD_COLS / 2);
  const phase1 = Math.random() * Math.PI * 2;
  const phase2 = Math.random() * Math.PI * 2;

  for (let c = 0; c < VC_WORLD_COLS; c++) {
    const distFromHub = Math.abs(c - centerCol);
    const wave =
      Math.sin(c * 0.13 + phase1) * 2.5 +
      Math.cos(c * 0.28 + phase2) * 1.1;
    const flatten = Math.min(1, Math.max(0, (distFromHub - 10) / 8));
    const surf = Math.round(7 + wave * flatten);
    const clampedSurf = Math.max(5, Math.min(12, surf));
    surfaceHeights.push(clampedSurf);

    if (biome.surfaceBlock === 'grass' && Math.random() < 0.24) {
      flowers.add(`${c},${clampedSurf}`);
    }

    for (let r = clampedSurf; r < VC_WORLD_ROWS; r++) {
      if (r >= VC_WORLD_ROWS - 2) {
        grid[r][c] = 'bedrock';
      } else if (r === clampedSurf) {
        grid[r][c] = biome.surfaceBlock;
      } else if (r <= clampedSurf + 2) {
        grid[r][c] = biome.subSurfaceBlock;
      } else {
        const depth = r - clampedSurf;
        const roll = Math.random();
        const rich = biome.oreRichness;

        if (depth >= 9 && roll < 0.042 * rich) {
          grid[r][c] = 'diamond_ore';
        } else if (depth >= 6 && roll < 0.085 * rich) {
          grid[r][c] = 'gold_ore';
        } else if (depth >= 4 && roll < 0.155 * rich) {
          grid[r][c] = 'iron_ore';
        } else if (depth >= 2 && roll < 0.24 * rich) {
          grid[r][c] = 'coal_ore';
        } else {
          grid[r][c] = depth > 17 ? biome.deepBlock : 'stone';
        }
      }
    }
  }

  // Carve organic underground caves across the map
  for (let i = 0; i < 14; i++) {
    let cx = 5 + Math.floor(Math.random() * (VC_WORLD_COLS - 10));
    if (Math.abs(cx - centerCol) < 11) continue;
    let cy = 14 + Math.floor(Math.random() * 17);
    const steps = 10 + Math.floor(Math.random() * 12);
    for (let s = 0; s < steps; s++) {
      const radius = 1 + (Math.random() < 0.45 ? 1 : 0);
      for (let dr = -radius; dr <= radius; dr++) {
        for (let dc = -radius; dc <= radius; dc++) {
          if (dr * dr + dc * dc <= radius * radius + 0.35) {
            const rr = cy + dr;
            const cc = cx + dc;
            if (
              cc >= 2 &&
              cc < VC_WORLD_COLS - 2 &&
              rr > surfaceHeights[cc] + 3 &&
              rr < VC_WORLD_ROWS - 3
            ) {
              grid[rr][cc] = 'air';
            }
          }
        }
      }
      cx = Math.max(4, Math.min(VC_WORLD_COLS - 5, cx + Math.floor(Math.random() * 3) - 1));
      cy = Math.max(13, Math.min(VC_WORLD_ROWS - 5, cy + Math.floor(Math.random() * 3) - 1));
    }
  }

  // --- Handcrafted Scenic Starter Mineshaft & Crystal Grotto (matching reference composition) ---
  const baseRow = surfaceHeights[centerCol]; // ~7
  // Guarantee grassy flower terrace right above the mineshaft
  for (let dc = -2; dc <= 12; dc++) {
    const c = centerCol + dc;
    surfaceHeights[c] = baseRow;
    grid[baseRow][c] = biome.surfaceBlock;
    grid[baseRow + 1][c] = biome.subSurfaceBlock;
    grid[baseRow + 2][c] = biome.subSurfaceBlock;
    for (let r = 0; r < baseRow; r++) grid[r][c] = 'air';
  }
  flowers.add(`${centerCol + 3},${baseRow}`);

  // Left Crystal Grotto (cyan crystal chamber + hanging lantern)
  for (let r = baseRow + 1; r <= baseRow + 6; r++) {
    for (let c = centerCol - 9; c <= centerCol - 4; c++) {
      if (r === baseRow + 1 && (c < centerCol - 8 || c > centerCol - 5)) continue;
      grid[r][c] = 'air';
    }
  }
  grid[baseRow + 6][centerCol - 7] = 'crystal_cyan';
  grid[baseRow + 4][centerCol - 8] = 'lantern';

  // Main Central Cavern Gallery where the Miner spawns with volumetric headlamp!
  for (let r = baseRow + 4; r <= baseRow + 9; r++) {
    for (let c = centerCol - 3; c <= centerCol + 8; c++) {
      if (r === baseRow + 4 && c < centerCol + 2) continue;
      if (r === baseRow + 9 && c > centerCol + 2) continue;
      grid[r][c] = 'air';
    }
  }
  // Stepped cave floor inside main gallery
  grid[baseRow + 9][centerCol - 2] = 'stone';
  grid[baseRow + 9][centerCol - 1] = 'stone';
  grid[baseRow + 9][centerCol] = 'stone';
  grid[baseRow + 9][centerCol + 1] = 'stone';
  grid[baseRow + 9][centerCol + 2] = 'stone';
  grid[baseRow + 8][centerCol + 3] = 'stone';
  grid[baseRow + 8][centerCol + 4] = 'stone';
  grid[baseRow + 7][centerCol + 5] = 'stone';
  grid[baseRow + 7][centerCol + 6] = 'stone';
  grid[baseRow + 7][centerCol + 7] = 'stone';

  // Right Amethyst Crystal Chamber + Hanging Lantern
  for (let r = baseRow + 4; r <= baseRow + 7; r++) {
    for (let c = centerCol + 8; c <= centerCol + 12; c++) {
      grid[r][c] = 'air';
    }
  }
  grid[baseRow + 8][centerCol + 8] = 'stone';
  grid[baseRow + 8][centerCol + 9] = 'stone';
  grid[baseRow + 8][centerCol + 10] = 'stone';
  grid[baseRow + 8][centerCol + 11] = 'stone';
  grid[baseRow + 7][centerCol + 10] = 'crystal_amethyst';
  grid[baseRow + 6][centerCol + 6] = 'lantern';

  // Wooden Ladder Shaft descending from surface into the cavern + Surface Torch
  const ladderCol = centerCol + 7;
  for (let r = baseRow; r <= baseRow + 6; r++) {
    grid[r][ladderCol] = 'ladder';
  }
  grid[baseRow + 1][ladderCol + 2] = 'torch';

  // Scenic Glowing Ore Veins framing the starter cavern (rich immediate visual payoff)
  const scenicOres: Array<[number, number, VoxelBlockId]> = [
    [centerCol - 10, baseRow + 2, 'gold_ore'],
    [centerCol - 11, baseRow + 5, 'coal_ore'],
    [centerCol - 10, baseRow + 8, 'iron_ore'],
    [centerCol - 10, baseRow + 10, 'diamond_ore'],
    [centerCol - 7, baseRow + 8, 'diamond_ore'],
    [centerCol - 6, baseRow + 10, 'diamond_ore'],
    [centerCol - 5, baseRow + 10, 'gold_ore'],
    [centerCol - 8, baseRow + 10, 'iron_ore'],
    [centerCol - 2, baseRow + 4, 'iron_ore'],
    [centerCol - 1, baseRow + 4, 'gold_ore'],
    [centerCol - 2, baseRow + 5, 'gold_ore'],
    [centerCol - 1, baseRow + 6, 'iron_ore'],
    [centerCol + 4, baseRow + 10, 'gold_ore'],
    [centerCol + 5, baseRow + 9, 'gold_ore'],
    [centerCol + 6, baseRow + 8, 'gold_ore'],
    [centerCol + 6, baseRow + 9, 'iron_ore'],
    [centerCol + 9, baseRow + 4, 'iron_ore'],
    [centerCol + 9, baseRow + 5, 'gold_ore'],
    [centerCol - 4, baseRow + 6, 'coal_ore'],
    [centerCol - 3, baseRow + 9, 'coal_ore'],
  ];
  for (const [oc, or, otype] of scenicOres) {
    if (oc >= 2 && oc < VC_WORLD_COLS - 2 && or >= 2 && or < VC_WORLD_ROWS - 3) {
      if (grid[or][oc] !== 'air') {
        grid[or][oc] = otype;
      }
    }
  }

  // Scatter additional luminous crystal clusters in deep procedural caves
  for (let r = 14; r < VC_WORLD_ROWS - 4; r++) {
    for (let c = 4; c < VC_WORLD_COLS - 4; c++) {
      if (Math.abs(c - centerCol) <= 13) continue;
      if (grid[r][c] === 'air' && grid[r + 1][c] === 'stone' && Math.random() < 0.022) {
        grid[r][c] = Math.random() < 0.55 ? 'crystal_cyan' : 'crystal_amethyst';
      }
    }
  }

  // Plant Voxel Trees on surface outside the starter terrace
  let lastTreeCol = -10;
  for (let c = 4; c < VC_WORLD_COLS - 4; c++) {
    if (Math.abs(c - centerCol) <= 12) continue;
    if (c - lastTreeCol < 5) continue;
    if (Math.random() < biome.treeDensity) {
      const sy = surfaceHeights[c];
      const trunkH = 3 + (Math.random() < 0.5 ? 1 : 0);
      for (let t = 1; t <= trunkH; t++) {
        if (sy - t >= 2) grid[sy - t][c] = 'wood';
      }
      const crownY = sy - trunkH;
      for (let dr = -2; dr <= 0; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          if (dr === -2 && Math.abs(dc) === 2) continue;
          const rr = crownY + dr;
          const cc = c + dc;
          if (rr >= 1 && rr < VC_WORLD_ROWS && cc >= 1 && cc < VC_WORLD_COLS - 1) {
            if (grid[rr][cc] === 'air') {
              grid[rr][cc] = 'leaves';
            }
          }
        }
      }
      lastTreeCol = c;
    }
  }

  return {
    grid,
    surfaceHeights,
    flowers,
    spawnCol: centerCol + 1,
    spawnRow: baseRow + 8,
  };
}
