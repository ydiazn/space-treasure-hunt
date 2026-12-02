export type StickmanMode = 'VERSUS_AI' | 'VERSUS_2P' | 'SURVIVAL';
export type StickmanDifficulty = 'FACIL' | 'NORMAL' | 'MAESTRO';
export type StickmanWeaponId =
  | 'katana'
  | 'hammer'
  | 'axe'
  | 'spear'
  | 'scythe'
  | 'plasma_pistol'
  | 'twin_blades'
  | 'plasma_bow'
  | 'energy_shield';
export type StickmanArenaId =
  | 'floating_island'
  | 'saw_bridge'
  | 'lava_pit'
  | 'neon_dojo';

export interface StickmanWeaponDef {
  id: StickmanWeaponId;
  name: string;
  shortName: string;
  badge: string;
  description: string;
  reach: number;
  bladeRadius: number;
  damage: number;
  knockback: number;
  swingSpeed: number; // angular stiffness multiplier
  heavy: boolean;
  specialName: string;
  specialDesc: string;
  specialCooldownMs: number;
  accentColor: number;
}

export interface ArenaPlatformDef {
  x: number; // center x
  y: number; // center y
  w: number;
  h: number;
  moving?: {
    axis: 'x' | 'y';
    range: number;
    speed: number;
    phase?: number;
  };
}

export interface ArenaHazardDef {
  type: 'saw' | 'spikes';
  x: number;
  y: number;
  radius: number;
  w?: number;
  h?: number;
  damage: number;
  knockback: number;
  orbit?: {
    axis: 'x' | 'y';
    range: number;
    speed: number;
    phase?: number;
  };
}

export interface StickmanArenaDef {
  id: StickmanArenaId;
  name: string;
  subtitle: string;
  bgTop: number;
  bgBottom: number;
  accentColor: number;
  voidType: 'abyss' | 'lava' | 'laser_floor';
  deathY: number;
  sideWalls: boolean;
  platforms: ArenaPlatformDef[];
  hazards: ArenaHazardDef[];
  spawnP1: { x: number; y: number };
  spawnP2: { x: number; y: number };
}

export const STICKMAN_WEAPONS: Record<StickmanWeaponId, StickmanWeaponDef> = {
  katana: {
    id: 'katana',
    name: 'Katana Japonesa',
    shortName: 'Katana',
    badge: 'SAMURÁI',
    description: 'Sable japonés curvo de acero afilado con cortes rápidos y letales.',
    reach: 100,
    bladeRadius: 10,
    damage: 19,
    knockback: 420,
    swingSpeed: 1.32,
    heavy: false,
    specialName: 'Corte Iaijutsu',
    specialDesc: 'Despliegue veloz que lanza una onda de acero cortante a distancia.',
    specialCooldownMs: 3400,
    accentColor: 0x38bdf8,
  },
  hammer: {
    id: 'hammer',
    name: 'Martillo Titán',
    shortName: 'Martillo',
    badge: 'IMPACTO',
    description: 'Pesado pero devastador: manda volando al rival fuera del mapa.',
    reach: 98,
    bladeRadius: 18,
    damage: 27,
    knockback: 690,
    swingSpeed: 0.78,
    heavy: true,
    specialName: 'Onda Sísmica',
    specialDesc: 'Aplasta el suelo y libera un choque expansivo aéreo.',
    specialCooldownMs: 4400,
    accentColor: 0x38bdf8,
  },
  axe: {
    id: 'axe',
    name: 'Hacha Doble',
    shortName: 'Hacha',
    badge: 'BRUTAL',
    description: 'Filo doble letal en giros de 360° con gran daño crítico.',
    reach: 92,
    bladeRadius: 16,
    damage: 23,
    knockback: 560,
    swingSpeed: 0.95,
    heavy: true,
    specialName: 'Torbellino 720°',
    specialDesc: 'Giro imparable de alta velocidad con empuje masivo.',
    specialCooldownMs: 4200,
    accentColor: 0xf43f5e,
  },
  spear: {
    id: 'spear',
    name: 'Lanza Sónica',
    shortName: 'Lanza',
    badge: 'ALCANCE',
    description: 'Alcance superior para mantener distancia y punzar con precisión.',
    reach: 126,
    bladeRadius: 10,
    damage: 19,
    knockback: 480,
    swingSpeed: 1.15,
    heavy: false,
    specialName: 'Estocada Relámpago',
    specialDesc: 'Impulso veloz perforante que atraviesa al oponente.',
    specialCooldownMs: 3400,
    accentColor: 0x22d3ee,
  },
  scythe: {
    id: 'scythe',
    name: 'Guadaña Neón',
    shortName: 'Guadaña',
    badge: 'TÉCNICA',
    description: 'Hoja curva que engancha rivales hacia tus ataques o trampas.',
    reach: 110,
    bladeRadius: 14,
    damage: 21,
    knockback: 460,
    swingSpeed: 1.08,
    heavy: false,
    specialName: 'Guadaña Espectral',
    specialDesc: 'Proyectil giratorio que atrae al enemigo hacia ti.',
    specialCooldownMs: 4000,
    accentColor: 0xc084fc,
  },
  plasma_pistol: {
    id: 'plasma_pistol',
    name: 'Pistola de Plasma',
    shortName: 'Pistola',
    badge: 'DISTANCIA',
    description:
      'Pistola futurista con cargador de 3 balas de plasma (recarga de 1s al agotarse).',
    reach: 74,
    bladeRadius: 12,
    damage: 15,
    knockback: 380,
    swingSpeed: 1.44,
    heavy: false,
    specialName: 'Ráfaga de Plasma',
    specialDesc: 'Dispara tres rayos de plasma consecutivos en abanico de alta energía.',
    specialCooldownMs: 3100,
    accentColor: 0xf97316,
  },
  twin_blades: {
    id: 'twin_blades',
    name: 'Espadas Gemelas',
    shortName: 'Gemelas',
    badge: 'VELOZ',
    description: 'Doble filo cibernético ultrarrápido ideal para encadenar combos.',
    reach: 86,
    bladeRadius: 13,
    damage: 15,
    knockback: 380,
    swingSpeed: 1.56,
    heavy: false,
    specialName: 'Danza Doble',
    specialDesc: 'Ráfaga cruzada que libera dos ondas cortantes de energía.',
    specialCooldownMs: 3300,
    accentColor: 0xec4899,
  },
  plasma_bow: {
    id: 'plasma_bow',
    name: 'Arco de Plasma',
    shortName: 'Arco',
    badge: 'PRECISIÓN',
    description: 'Arco energético que dispara flechas de plasma en cada ataque.',
    reach: 84,
    bladeRadius: 12,
    damage: 17,
    knockback: 440,
    swingSpeed: 1.18,
    heavy: false,
    specialName: 'Lluvia Sónica',
    specialDesc: 'Dispara tres flechas de plasma perforantes en abanico.',
    specialCooldownMs: 3100,
    accentColor: 0x22d3ee,
  },
  energy_shield: {
    id: 'energy_shield',
    name: 'Escudo de Energía',
    shortName: 'Escudo',
    badge: 'DEFENSA',
    description: 'Escudo hexagonal que reduce daño recibido (-20%) y empuja fuerte.',
    reach: 78,
    bladeRadius: 22,
    damage: 20,
    knockback: 640,
    swingSpeed: 0.92,
    heavy: true,
    specialName: 'Pulso Égida',
    specialDesc: 'Embestida blindada con onda expansiva que repele al rival.',
    specialCooldownMs: 4000,
    accentColor: 0x10b981,
  },
};

export const STICKMAN_WEAPON_LIST: StickmanWeaponDef[] = Object.values(STICKMAN_WEAPONS);

export const STICKMAN_ARENAS: Record<StickmanArenaId, StickmanArenaDef> = {
  floating_island: {
    id: 'floating_island',
    name: 'Isla Flotante',
    subtitle: 'Duelo nocturno en la bahía neón',
    bgTop: 0x081038,
    bgBottom: 0x2d1b69,
    accentColor: 0xa855f7,
    voidType: 'abyss',
    deathY: 690,
    sideWalls: false,
    platforms: [
      { x: 550, y: 530, w: 920, h: 30 },
      { x: 270, y: 375, w: 220, h: 22 },
      { x: 830, y: 375, w: 220, h: 22 },
      {
        x: 550,
        y: 220,
        w: 250,
        h: 22,
        moving: { axis: 'x', range: 70, speed: 0.9 },
      },
    ],
    hazards: [],
    spawnP1: { x: 270, y: 320 },
    spawnP2: { x: 830, y: 320 },
  },
  saw_bridge: {
    id: 'saw_bridge',
    name: 'Puente de Sierras',
    subtitle: 'Sierras mecánicas móviles y plataformas partidas',
    bgTop: 0x0f172a,
    bgBottom: 0x1e293b,
    accentColor: 0xf59e0b,
    voidType: 'abyss',
    deathY: 690,
    sideWalls: false,
    platforms: [
      { x: 255, y: 495, w: 290, h: 26 },
      { x: 845, y: 495, w: 290, h: 26 },
      {
        x: 550,
        y: 445,
        w: 180,
        h: 20,
        moving: { axis: 'y', range: 55, speed: 1.8 },
      },
      { x: 340, y: 315, w: 160, h: 16 },
      { x: 760, y: 315, w: 160, h: 16 },
    ],
    hazards: [
      {
        type: 'saw',
        x: 550,
        y: 535,
        radius: 26,
        damage: 18,
        knockback: 560,
        orbit: { axis: 'x', range: 150, speed: 2.1 },
      },
      {
        type: 'saw',
        x: 550,
        y: 230,
        radius: 22,
        damage: 15,
        knockback: 480,
        orbit: { axis: 'x', range: 210, speed: 1.7, phase: Math.PI },
      },
    ],
    spawnP1: { x: 220, y: 425 },
    spawnP2: { x: 880, y: 425 },
  },
  lava_pit: {
    id: 'lava_pit',
    name: 'Fosa de Lava',
    subtitle: 'Magma hirviente inferior • ¡Cuidado con el K.O. térmico!',
    bgTop: 0x1a0808,
    bgBottom: 0x450a0a,
    accentColor: 0xf97316,
    voidType: 'lava',
    deathY: 615,
    sideWalls: true,
    platforms: [
      { x: 240, y: 470, w: 220, h: 24 },
      { x: 550, y: 430, w: 230, h: 24 },
      { x: 860, y: 470, w: 220, h: 24 },
      {
        x: 395,
        y: 300,
        w: 150,
        h: 16,
        moving: { axis: 'y', range: 45, speed: 1.5, phase: 0 },
      },
      {
        x: 705,
        y: 300,
        w: 150,
        h: 16,
        moving: { axis: 'y', range: 45, speed: 1.5, phase: Math.PI },
      },
    ],
    hazards: [
      {
        type: 'saw',
        x: 550,
        y: 555,
        radius: 24,
        damage: 20,
        knockback: 600,
        orbit: { axis: 'x', range: 280, speed: 2.4 },
      },
    ],
    spawnP1: { x: 220, y: 400 },
    spawnP2: { x: 880, y: 400 },
  },
  neon_dojo: {
    id: 'neon_dojo',
    name: 'Dojo Neón',
    subtitle: 'Arena cerrada con paredes de pinchos y rebotes rápidos',
    bgTop: 0x04131d,
    bgBottom: 0x0f172a,
    accentColor: 0x10b981,
    voidType: 'laser_floor',
    deathY: 675,
    sideWalls: true,
    platforms: [
      { x: 550, y: 530, w: 820, h: 28 },
      { x: 260, y: 385, w: 190, h: 18 },
      { x: 840, y: 385, w: 190, h: 18 },
      { x: 550, y: 270, w: 240, h: 18 },
    ],
    hazards: [
      {
        type: 'spikes',
        x: 42,
        y: 350,
        radius: 20,
        w: 24,
        h: 360,
        damage: 14,
        knockback: 540,
      },
      {
        type: 'spikes',
        x: 1058,
        y: 350,
        radius: 20,
        w: 24,
        h: 360,
        damage: 14,
        knockback: 540,
      },
    ],
    spawnP1: { x: 300, y: 460 },
    spawnP2: { x: 800, y: 460 },
  },
};

export const STICKMAN_ARENA_LIST: StickmanArenaDef[] = Object.values(STICKMAN_ARENAS);

export const STICKMAN_SESSION_SETTINGS: {
  mode: StickmanMode;
  difficulty: StickmanDifficulty;
  p1Weapon: StickmanWeaponId;
  p2Weapon: StickmanWeaponId;
  arenaId: StickmanArenaId;
} = {
  mode: 'VERSUS_AI',
  difficulty: 'NORMAL',
  p1Weapon: 'katana',
  p2Weapon: 'hammer',
  arenaId: 'floating_island',
};

export const STICKMAN_MAX_WEAPON_LEVEL = 5;
export const STICKMAN_UPGRADE_COSTS: Record<number, number> = {
  1: 60,  // Lv 1 -> Lv 2
  2: 120, // Lv 2 -> Lv 3
  3: 200, // Lv 3 -> Lv 4
  4: 320, // Lv 4 -> Lv 5
};

export type StickmanAchievementId =
  | 'combo_3'
  | 'combo_5'
  | 'combo_8'
  | 'wins_1'
  | 'wins_3'
  | 'wins_7';

export type StickmanAchievementIconId =
  | 'lightning_crest'
  | 'crimson_phoenix'
  | 'cyber_dragon'
  | 'champion_swords'
  | 'titan_star'
  | 'supreme_crown';

export interface StickmanAchievementDef {
  id: StickmanAchievementId;
  title: string;
  description: string;
  category: 'COMBO' | 'VICTORY';
  target: number;
  rewardCoins: number;
  iconId: StickmanAchievementIconId;
  iconName: string;
  accentColor: number;
  accentHex: string;
}

export const STICKMAN_ACHIEVEMENTS: StickmanAchievementDef[] = [
  {
    id: 'combo_3',
    title: 'Chispa de Combo',
    description: 'Realiza un combo de 3 golpes consecutivos sin fallar.',
    category: 'COMBO',
    target: 3,
    rewardCoins: 35,
    iconId: 'lightning_crest',
    iconName: 'Relámpago Neón',
    accentColor: 0x38bdf8,
    accentHex: '#38bdf8',
  },
  {
    id: 'combo_5',
    title: 'Furia Encadenada',
    description: 'Alcanza un combo de 5 golpes consecutivos en combate.',
    category: 'COMBO',
    target: 5,
    rewardCoins: 65,
    iconId: 'crimson_phoenix',
    iconName: 'Fénix Carmesí',
    accentColor: 0xf43f5e,
    accentHex: '#fb7185',
  },
  {
    id: 'combo_8',
    title: 'Dragón Imparable',
    description: 'Domina el ritmo y consigue un combo maestro de 8 golpes.',
    category: 'COMBO',
    target: 8,
    rewardCoins: 110,
    iconId: 'cyber_dragon',
    iconName: 'Dragón Cibernético',
    accentColor: 0xc084fc,
    accentHex: '#c084fc',
  },
  {
    id: 'wins_1',
    title: 'Primer Campeón',
    description: 'Logra tu primera victoria en un duelo o supera una oleada.',
    category: 'VICTORY',
    target: 1,
    rewardCoins: 40,
    iconId: 'champion_swords',
    iconName: 'Espadas Reales',
    accentColor: 0xfbbf24,
    accentHex: '#fde047',
  },
  {
    id: 'wins_3',
    title: 'Gladiador de Élite',
    description: 'Acumula 3 victorias en duelos o oleadas completadas.',
    category: 'VICTORY',
    target: 3,
    rewardCoins: 80,
    iconId: 'titan_star',
    iconName: 'Estrella Titán',
    accentColor: 0x10b981,
    accentHex: '#34d399',
  },
  {
    id: 'wins_7',
    title: 'Leyenda Neón',
    description: 'Consigue 7 victorias totales y conquista la arena.',
    category: 'VICTORY',
    target: 7,
    rewardCoins: 150,
    iconId: 'supreme_crown',
    iconName: 'Corona Suprema',
    accentColor: 0xf59e0b,
    accentHex: '#fbbf24',
  },
];

const STORAGE_KEY = 'stickman_duelist_progression_v1';

interface StickmanProgressionState {
  coins: number;
  totalEarned: number;
  weaponLevels: Record<StickmanWeaponId, number>;
  bestCombo: number;
  totalCombos: number;
  totalWins: number;
  unlockedAchievements: StickmanAchievementId[];
  equippedArmoryIcon: StickmanAchievementIconId | null;
}

function createDefaultProgression(): StickmanProgressionState {
  return {
    coins: 60,
    totalEarned: 60,
    weaponLevels: {
      katana: 1,
      hammer: 1,
      axe: 1,
      spear: 1,
      scythe: 1,
      plasma_pistol: 1,
      twin_blades: 1,
      plasma_bow: 1,
      energy_shield: 1,
    },
    bestCombo: 0,
    totalCombos: 0,
    totalWins: 0,
    unlockedAchievements: [],
    equippedArmoryIcon: null,
  };
}

function loadProgression(): StickmanProgressionState {
  const def = createDefaultProgression();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<StickmanProgressionState> & {
      weaponLevels?: Record<string, number>;
    };
    const coins = typeof parsed.coins === 'number' && parsed.coins >= 0 ? Math.floor(parsed.coins) : def.coins;
    const totalEarned =
      typeof parsed.totalEarned === 'number' && parsed.totalEarned >= 0
        ? Math.floor(parsed.totalEarned)
        : coins;
    const levels = { ...def.weaponLevels };
    if (parsed.weaponLevels && typeof parsed.weaponLevels === 'object') {
      const legacyMap: Record<string, StickmanWeaponId> = {
        lightsaber: 'katana',
        boomerang: 'plasma_pistol',
      };
      (Object.keys(levels) as StickmanWeaponId[]).forEach((k) => {
        const lv = parsed.weaponLevels?.[k];
        if (typeof lv === 'number' && lv >= 1 && lv <= STICKMAN_MAX_WEAPON_LEVEL) {
          levels[k] = Math.floor(lv);
        }
      });
      Object.entries(legacyMap).forEach(([oldKey, newKey]) => {
        const legacyLv = parsed.weaponLevels?.[oldKey];
        if (typeof legacyLv === 'number' && legacyLv >= 1 && legacyLv <= STICKMAN_MAX_WEAPON_LEVEL) {
          levels[newKey] = Math.max(levels[newKey], Math.floor(legacyLv));
        }
      });
    }
    const validAchIds = new Set(STICKMAN_ACHIEVEMENTS.map((a) => a.id));
    const validIconIds = new Set(STICKMAN_ACHIEVEMENTS.map((a) => a.iconId));
    const unlockedAchievements = Array.isArray(parsed.unlockedAchievements)
      ? parsed.unlockedAchievements.filter((id): id is StickmanAchievementId => validAchIds.has(id))
      : [];
    const equippedArmoryIcon =
      parsed.equippedArmoryIcon && validIconIds.has(parsed.equippedArmoryIcon)
        ? parsed.equippedArmoryIcon
        : null;

    return {
      coins,
      totalEarned,
      weaponLevels: levels,
      bestCombo: typeof parsed.bestCombo === 'number' && parsed.bestCombo >= 0 ? Math.floor(parsed.bestCombo) : 0,
      totalCombos: typeof parsed.totalCombos === 'number' && parsed.totalCombos >= 0 ? Math.floor(parsed.totalCombos) : 0,
      totalWins: typeof parsed.totalWins === 'number' && parsed.totalWins >= 0 ? Math.floor(parsed.totalWins) : 0,
      unlockedAchievements,
      equippedArmoryIcon,
    };
  } catch {
    return def;
  }
}

function saveProgression(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(STICKMAN_PROGRESSION));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export const STICKMAN_PROGRESSION: StickmanProgressionState = loadProgression();

export function getWeaponLevel(id: StickmanWeaponId): number {
  return STICKMAN_PROGRESSION.weaponLevels[id] ?? 1;
}

export function getWeaponUpgradeCost(id: StickmanWeaponId): number | null {
  const lv = getWeaponLevel(id);
  if (lv >= STICKMAN_MAX_WEAPON_LEVEL) return null;
  return STICKMAN_UPGRADE_COSTS[lv] ?? 320;
}

export function getUpgradedWeaponDef(
  id: StickmanWeaponId,
  levelOverride?: number
): StickmanWeaponDef {
  const base = STICKMAN_WEAPONS[id];
  const lv = Math.max(1, Math.min(STICKMAN_MAX_WEAPON_LEVEL, levelOverride ?? getWeaponLevel(id)));
  if (lv === 1) return { ...base };

  const tier = lv - 1; // 1..4
  const dmgMult = 1 + tier * 0.135; // up to +54%
  const kbMult = 1 + tier * 0.08;   // up to +32%
  const spdMult = 1 + tier * 0.055; // up to +22%
  const cdMult = 1 - tier * 0.062;  // up to -25% cooldown
  const reachBonus = tier >= 2 ? (tier - 1) * 5 : 0; // +5, +10, +15

  return {
    ...base,
    damage: Math.round(base.damage * dmgMult),
    knockback: Math.round(base.knockback * kbMult),
    swingSpeed: Number((base.swingSpeed * spdMult).toFixed(2)),
    reach: base.reach + reachBonus,
    specialCooldownMs: Math.max(1800, Math.round(base.specialCooldownMs * cdMult)),
  };
}

export function earnStickmanCoins(amount: number): number {
  if (amount <= 0) return STICKMAN_PROGRESSION.coins;
  const gain = Math.floor(amount);
  STICKMAN_PROGRESSION.coins += gain;
  STICKMAN_PROGRESSION.totalEarned += gain;
  saveProgression();
  return STICKMAN_PROGRESSION.coins;
}

export function upgradeStickmanWeapon(id: StickmanWeaponId): {
  success: boolean;
  newLevel: number;
  spent: number;
} {
  const currLv = getWeaponLevel(id);
  const cost = getWeaponUpgradeCost(id);
  if (cost === null || STICKMAN_PROGRESSION.coins < cost) {
    return { success: false, newLevel: currLv, spent: 0 };
  }
  STICKMAN_PROGRESSION.coins -= cost;
  const newLevel = currLv + 1;
  STICKMAN_PROGRESSION.weaponLevels[id] = newLevel;
  saveProgression();
  return { success: true, newLevel, spent: cost };
}

export function resetAllWeaponUpgrades(): number {
  let resetCount = 0;
  (Object.keys(STICKMAN_PROGRESSION.weaponLevels) as StickmanWeaponId[]).forEach((id) => {
    if ((STICKMAN_PROGRESSION.weaponLevels[id] ?? 1) > 1) {
      resetCount++;
    }
    STICKMAN_PROGRESSION.weaponLevels[id] = 1;
  });
  if (resetCount > 0) {
    saveProgression();
  }
  return resetCount;
}

export function isAchievementUnlocked(id: StickmanAchievementId): boolean {
  return STICKMAN_PROGRESSION.unlockedAchievements.includes(id);
}

export function getAchievementProgress(def: StickmanAchievementDef): number {
  const current =
    def.category === 'COMBO' ? STICKMAN_PROGRESSION.bestCombo : STICKMAN_PROGRESSION.totalWins;
  return Math.min(def.target, current);
}

export function getUnlockedArmoryIcons(): StickmanAchievementDef[] {
  return STICKMAN_ACHIEVEMENTS.filter((a) => isAchievementUnlocked(a.id));
}

export function getEquippedArmoryIconDef(): StickmanAchievementDef | null {
  if (!STICKMAN_PROGRESSION.equippedArmoryIcon) return null;
  const match = STICKMAN_ACHIEVEMENTS.find(
    (a) => a.iconId === STICKMAN_PROGRESSION.equippedArmoryIcon && isAchievementUnlocked(a.id)
  );
  return match ?? null;
}

export function equipArmoryIcon(iconId: StickmanAchievementIconId | null): boolean {
  if (iconId === null) {
    STICKMAN_PROGRESSION.equippedArmoryIcon = null;
    saveProgression();
    return true;
  }
  const def = STICKMAN_ACHIEVEMENTS.find((a) => a.iconId === iconId);
  if (!def || !isAchievementUnlocked(def.id)) return false;
  STICKMAN_PROGRESSION.equippedArmoryIcon = iconId;
  saveProgression();
  return true;
}

function evaluateAndUnlockAchievements(): StickmanAchievementDef[] {
  const newlyUnlocked: StickmanAchievementDef[] = [];
  for (const def of STICKMAN_ACHIEVEMENTS) {
    if (isAchievementUnlocked(def.id)) continue;
    const progress = getAchievementProgress(def);
    if (progress >= def.target) {
      STICKMAN_PROGRESSION.unlockedAchievements.push(def.id);
      STICKMAN_PROGRESSION.coins += def.rewardCoins;
      STICKMAN_PROGRESSION.totalEarned += def.rewardCoins;
      if (!STICKMAN_PROGRESSION.equippedArmoryIcon) {
        STICKMAN_PROGRESSION.equippedArmoryIcon = def.iconId;
      }
      newlyUnlocked.push(def);
    }
  }
  return newlyUnlocked;
}

export function recordStickmanCombo(comboCount: number): StickmanAchievementDef[] {
  let dirty = false;
  if (comboCount === 2) {
    STICKMAN_PROGRESSION.totalCombos += 1;
    dirty = true;
  }
  if (comboCount > STICKMAN_PROGRESSION.bestCombo) {
    STICKMAN_PROGRESSION.bestCombo = comboCount;
    dirty = true;
  }
  const newlyUnlocked = evaluateAndUnlockAchievements();
  if (dirty || newlyUnlocked.length > 0) {
    saveProgression();
  }
  return newlyUnlocked;
}

export function recordStickmanVictory(count: number = 1): StickmanAchievementDef[] {
  if (count <= 0) return [];
  STICKMAN_PROGRESSION.totalWins += Math.floor(count);
  const newlyUnlocked = evaluateAndUnlockAchievements();
  saveProgression();
  return newlyUnlocked;
}


