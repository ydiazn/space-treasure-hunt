// =========================================================================
// GUARDIANES DEL REINO — HERO BASE STATS, EXPERIENCE & LEVELING SYSTEM
// =========================================================================

import {
  ComputedHeroStats,
  EquipmentItem,
  HeroAttributeAllocation,
  HeroAttributeId,
  HeroClassDef,
  HeroSaveProfile,
  HeroStatBreakdown,
} from './guardianesTypes';

export const HERO_MAX_LEVEL = 20;
export const ATTRIBUTE_POINTS_PER_LEVEL = 2;
export const MAX_CRIT_CHANCE = 0.85;

export interface HeroAttributeMeta {
  id: HeroAttributeId;
  name: string;
  shortName: string;
  description: string;
  perPointLabel: string;
  accentColor: string;
  bonusesPerPoint: {
    maxHp: number;
    maxMana: number;
    attack: number;
    armor: number;
    speed: number;
    critChance: number;
    manaRegen: number;
  };
}

export const HERO_ATTRIBUTES_ORDER: HeroAttributeId[] = [
  'vitality',
  'might',
  'wisdom',
  'agility',
];

export const HERO_ATTRIBUTES_META: Record<HeroAttributeId, HeroAttributeMeta> = {
  vitality: {
    id: 'vitality',
    name: 'Vitalidad',
    shortName: 'VIT',
    description: 'Refuerza la resistencia física y salud máxima del héroe.',
    perPointLabel: '+18 HP · +1 ARM',
    accentColor: '#34d399',
    bonusesPerPoint: {
      maxHp: 18,
      maxMana: 0,
      attack: 0,
      armor: 1,
      speed: 0,
      critChance: 0,
      manaRegen: 0,
    },
  },
  might: {
    id: 'might',
    name: 'Poder',
    shortName: 'POD',
    description: 'Incrementa el daño de ataques básicos y habilidades.',
    perPointLabel: '+3 ATQ · +0.5% Crít',
    accentColor: '#f59e0b',
    bonusesPerPoint: {
      maxHp: 0,
      maxMana: 0,
      attack: 3,
      armor: 0,
      speed: 0,
      critChance: 0.005,
      manaRegen: 0,
    },
  },
  wisdom: {
    id: 'wisdom',
    name: 'Sabiduría',
    shortName: 'SAB',
    description: 'Expande la reserva de maná y acelera su regeneración.',
    perPointLabel: '+14 MP · +0.9 Regen',
    accentColor: '#38bdf8',
    bonusesPerPoint: {
      maxHp: 0,
      maxMana: 14,
      attack: 0,
      armor: 0,
      speed: 0,
      critChance: 0,
      manaRegen: 0.9,
    },
  },
  agility: {
    id: 'agility',
    name: 'Agilidad',
    shortName: 'AGI',
    description: 'Mejora la velocidad de desplazamiento y golpes críticos.',
    perPointLabel: '+5 VEL · +1.5% Crít',
    accentColor: '#fb7185',
    bonusesPerPoint: {
      maxHp: 0,
      maxMana: 0,
      attack: 0,
      armor: 0,
      speed: 5,
      critChance: 0.015,
      manaRegen: 0,
    },
  },
};

export interface TrainingTomeDef {
  id: string;
  name: string;
  xpAmount: number;
  goldCost: number;
  description: string;
}

export const HERO_TRAINING_TOMES: TrainingTomeDef[] = [
  {
    id: 'tome_squire',
    name: 'Manual de Combate',
    xpAmount: 100,
    goldCost: 80,
    description: 'Entrenamiento táctico básico en el patio de armas.',
  },
  {
    id: 'tome_veteran',
    name: 'Códice de Veterano',
    xpAmount: 280,
    goldCost: 200,
    description: 'Estrategias avanzadas de los campeones reales.',
  },
  {
    id: 'tome_ancient',
    name: 'Tomo Arcano Real',
    xpAmount: 650,
    goldCost: 420,
    description: 'Sabiduría ancestral que dispara el nivel del héroe.',
  },
];

export function createEmptyAttributes(): HeroAttributeAllocation {
  return {
    vitality: 0,
    might: 0,
    wisdom: 0,
    agility: 0,
  };
}

/**
 * XP required to advance from `level` to `level + 1`.
 * Returns 0 once the hero reaches HERO_MAX_LEVEL.
 */
export function xpNeededForLevel(level: number): number {
  const clamped = Math.max(1, Math.floor(level));
  if (clamped >= HERO_MAX_LEVEL) return 0;
  return Math.round(110 + (clamped - 1) * 75 + Math.pow(clamped - 1, 1.55) * 28);
}

/**
 * Total cumulative XP required to reach a given level from Level 1.
 */
export function totalXpForLevel(level: number): number {
  let sum = 0;
  const target = Math.min(HERO_MAX_LEVEL, Math.max(1, Math.floor(level)));
  for (let lv = 1; lv < target; lv++) {
    sum += xpNeededForLevel(lv);
  }
  return sum;
}

/**
 * Fantasy progression title corresponding to the hero's current level.
 */
export function getHeroRankTitle(level: number): string {
  if (level >= HERO_MAX_LEVEL) return 'Leyenda Inmortal';
  if (level >= 15) return 'Señor de la Fortaleza';
  if (level >= 11) return 'Campeón del Reino';
  if (level >= 7) return 'Veterano Real';
  if (level >= 4) return 'Guardián del Reino';
  return 'Iniciado de la Corona';
}

/**
 * Ability power scaling multiplier: +6% ability potency per level beyond Level 1.
 */
export function getAbilityPowerMultiplier(level: number): number {
  const lv = Math.max(1, Math.min(HERO_MAX_LEVEL, Math.floor(level)));
  return Number((1 + (lv - 1) * 0.06).toFixed(2));
}

/**
 * Backfills attribute allocation and total XP safely for older LocalStorage saves.
 */
export function normalizeHeroProfile(raw: HeroSaveProfile): Required<HeroSaveProfile> {
  const level = Math.max(1, Math.min(HERO_MAX_LEVEL, Math.floor(raw.level || 1)));
  const maxForCur = xpNeededForLevel(level);
  const xp = level >= HERO_MAX_LEVEL ? 0 : Math.max(0, Math.min(Math.max(0, maxForCur - 1), Math.floor(raw.xp || 0)));

  const attributes: HeroAttributeAllocation = {
    vitality: Math.max(0, Math.floor(raw.attributes?.vitality ?? 0)),
    might: Math.max(0, Math.floor(raw.attributes?.might ?? 0)),
    wisdom: Math.max(0, Math.floor(raw.attributes?.wisdom ?? 0)),
    agility: Math.max(0, Math.floor(raw.attributes?.agility ?? 0)),
  };

  const spent = attributes.vitality + attributes.might + attributes.wisdom + attributes.agility;
  const totalEarnedPoints = (level - 1) * ATTRIBUTE_POINTS_PER_LEVEL;
  const attributePoints =
    typeof raw.attributePoints === 'number'
      ? Math.max(0, Math.floor(raw.attributePoints))
      : Math.max(0, totalEarnedPoints - spent);

  const computedTotalXp = totalXpForLevel(level) + xp;
  const totalXp =
    typeof raw.totalXp === 'number'
      ? Math.max(computedTotalXp, Math.floor(raw.totalXp))
      : computedTotalXp;

  return {
    unlocked: Boolean(raw.unlocked),
    level,
    xp,
    totalXp,
    attributePoints,
    attributes,
    equipment: {
      weapon: raw.equipment?.weapon ?? null,
      armor: raw.equipment?.armor ?? null,
      relic: raw.equipment?.relic ?? null,
    },
  };
}

export interface XpGainResult {
  nextProfile: Required<HeroSaveProfile>;
  previousLevel: number;
  newLevel: number;
  levelsGained: number;
  xpToNext: number;
  reachedMaxLevel: boolean;
}

/**
 * Pure XP & Level-Up processor shared by combat and camp training.
 */
export function applyXpToHeroProfile(profile: HeroSaveProfile, gainedXp: number): XpGainResult {
  const norm = normalizeHeroProfile(profile);
  const gain = Math.max(0, Math.round(gainedXp));

  let level = norm.level;
  let xp = norm.xp + gain;
  let levelsGained = 0;

  while (level < HERO_MAX_LEVEL) {
    const needed = xpNeededForLevel(level);
    if (xp < needed) break;
    xp -= needed;
    level += 1;
    levelsGained += 1;
  }

  const reachedMaxLevel = level >= HERO_MAX_LEVEL;
  if (reachedMaxLevel) {
    xp = 0;
  }

  const nextProfile: Required<HeroSaveProfile> = {
    ...norm,
    level,
    xp,
    totalXp: norm.totalXp + gain,
    attributePoints: norm.attributePoints + levelsGained * ATTRIBUTE_POINTS_PER_LEVEL,
  };

  return {
    nextProfile,
    previousLevel: norm.level,
    newLevel: level,
    levelsGained,
    xpToNext: xpNeededForLevel(level),
    reachedMaxLevel,
  };
}

/**
 * Spends 1 available attribute point on the specified attribute.
 */
export function allocateHeroAttribute(
  profile: HeroSaveProfile,
  attr: HeroAttributeId
): Required<HeroSaveProfile> {
  const norm = normalizeHeroProfile(profile);
  if (norm.attributePoints <= 0) return norm;
  return {
    ...norm,
    attributePoints: norm.attributePoints - 1,
    attributes: {
      ...norm.attributes,
      [attr]: norm.attributes[attr] + 1,
    },
  };
}

/**
 * Refunds all spent attribute points for free respec.
 */
export function resetHeroAttributes(profile: HeroSaveProfile): Required<HeroSaveProfile> {
  const norm = normalizeHeroProfile(profile);
  const totalEarnedPoints = (norm.level - 1) * ATTRIBUTE_POINTS_PER_LEVEL;
  return {
    ...norm,
    attributePoints: totalEarnedPoints,
    attributes: createEmptyAttributes(),
  };
}

function emptyStats(): ComputedHeroStats {
  return {
    maxHp: 0,
    maxMana: 0,
    attack: 0,
    armor: 0,
    speed: 0,
    critChance: 0,
    manaRegen: 0,
  };
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/**
 * Single source of truth for Hero Base Stats + Level Growth + Attributes + Equipment.
 * Guarantees 100% parity between Hero Sheet UI and live Battlefield combat.
 */
export function computeHeroStatBreakdown(
  def: HeroClassDef,
  profile: HeroSaveProfile,
  equipmentMap: Record<string, EquipmentItem>
): HeroStatBreakdown {
  const norm = normalizeHeroProfile(profile);
  const lvOffset = norm.level - 1;

  const base: ComputedHeroStats = {
    maxHp: def.baseStats.maxHp,
    maxMana: def.baseStats.maxMana,
    attack: def.baseStats.attack,
    armor: def.baseStats.armor,
    speed: def.baseStats.speed,
    critChance: def.baseStats.critChance,
    manaRegen: def.baseStats.manaRegen,
  };

  const fromLevel: ComputedHeroStats = {
    maxHp: Math.round(lvOffset * def.perLevel.maxHp),
    maxMana: Math.round(lvOffset * def.perLevel.maxMana),
    attack: Math.round(lvOffset * def.perLevel.attack),
    armor: Math.round(lvOffset * def.perLevel.armor),
    speed: Math.round(lvOffset * def.perLevel.speed),
    critChance: Number((lvOffset * def.perLevel.critChance).toFixed(3)),
    manaRegen: round1(lvOffset * def.perLevel.manaRegen),
  };

  const fromAttributes = emptyStats();
  for (const attrId of HERO_ATTRIBUTES_ORDER) {
    const pts = norm.attributes[attrId];
    if (pts <= 0) continue;
    const bonus = HERO_ATTRIBUTES_META[attrId].bonusesPerPoint;
    fromAttributes.maxHp += pts * bonus.maxHp;
    fromAttributes.maxMana += pts * bonus.maxMana;
    fromAttributes.attack += pts * bonus.attack;
    fromAttributes.armor += pts * bonus.armor;
    fromAttributes.speed += pts * bonus.speed;
    fromAttributes.critChance += pts * bonus.critChance;
    fromAttributes.manaRegen += pts * bonus.manaRegen;
  }
  fromAttributes.critChance = Number(fromAttributes.critChance.toFixed(3));
  fromAttributes.manaRegen = round1(fromAttributes.manaRegen);

  const fromEquipment = emptyStats();
  const slotIds = [norm.equipment.weapon, norm.equipment.armor, norm.equipment.relic];
  for (const itemId of slotIds) {
    if (!itemId) continue;
    const item = equipmentMap[itemId];
    if (!item) continue;
    fromEquipment.maxHp += item.bonuses.maxHp ?? 0;
    fromEquipment.maxMana += item.bonuses.maxMana ?? 0;
    fromEquipment.attack += item.bonuses.attack ?? 0;
    fromEquipment.armor += item.bonuses.armor ?? 0;
    fromEquipment.speed += item.bonuses.speed ?? 0;
    fromEquipment.critChance += item.bonuses.critChance ?? 0;
  }
  fromEquipment.critChance = Number(fromEquipment.critChance.toFixed(3));

  const total: ComputedHeroStats = {
    maxHp: Math.round(base.maxHp + fromLevel.maxHp + fromAttributes.maxHp + fromEquipment.maxHp),
    maxMana: Math.round(base.maxMana + fromLevel.maxMana + fromAttributes.maxMana + fromEquipment.maxMana),
    attack: Math.round(base.attack + fromLevel.attack + fromAttributes.attack + fromEquipment.attack),
    armor: Math.round(base.armor + fromLevel.armor + fromAttributes.armor + fromEquipment.armor),
    speed: Math.round(base.speed + fromLevel.speed + fromAttributes.speed + fromEquipment.speed),
    critChance: Math.min(
      MAX_CRIT_CHANCE,
      Number((base.critChance + fromLevel.critChance + fromAttributes.critChance + fromEquipment.critChance).toFixed(3))
    ),
    manaRegen: round1(base.manaRegen + fromLevel.manaRegen + fromAttributes.manaRegen + fromEquipment.manaRegen),
  };

  const isMaxLevel = norm.level >= HERO_MAX_LEVEL;
  const nextLvOffset = norm.level;
  const nextLevelDelta: ComputedHeroStats = isMaxLevel
    ? emptyStats()
    : {
        maxHp: Math.round(nextLvOffset * def.perLevel.maxHp) - fromLevel.maxHp,
        maxMana: Math.round(nextLvOffset * def.perLevel.maxMana) - fromLevel.maxMana,
        attack: Math.round(nextLvOffset * def.perLevel.attack) - fromLevel.attack,
        armor: Math.round(nextLvOffset * def.perLevel.armor) - fromLevel.armor,
        speed: Math.round(nextLvOffset * def.perLevel.speed) - fromLevel.speed,
        critChance: Number(
          (
            Math.min(
              MAX_CRIT_CHANCE,
              base.critChance + nextLvOffset * def.perLevel.critChance + fromAttributes.critChance + fromEquipment.critChance
            ) - total.critChance
          ).toFixed(3)
        ),
        manaRegen: round1(nextLvOffset * def.perLevel.manaRegen - fromLevel.manaRegen),
      };

  const xpToNext = xpNeededForLevel(norm.level);
  const xpProgressPct = isMaxLevel
    ? 100
    : Math.min(100, Math.round((norm.xp / Math.max(1, xpToNext)) * 100));

  return {
    base,
    fromLevel,
    fromAttributes,
    fromEquipment,
    total,
    nextLevelDelta,
    abilityPowerMultiplier: getAbilityPowerMultiplier(norm.level),
    rankTitle: getHeroRankTitle(norm.level),
    xpToNext,
    xpProgressPct,
    isMaxLevel,
  };
}
