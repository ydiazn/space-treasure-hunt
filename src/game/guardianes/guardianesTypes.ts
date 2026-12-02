// =========================================================================
// GUARDIANES DEL REINO: LA ÚLTIMA FORTALEZA — CORE TYPES
// =========================================================================

export type HeroClassId =
  | 'knight'
  | 'archer'
  | 'mage'
  | 'paladin'
  | 'assassin'
  | 'druid';

export type EnemyTypeId =
  | 'goblin'
  | 'orc'
  | 'skeleton'
  | 'troll'
  | 'dark_archer'
  | 'wizard'
  | 'dragon'
  | 'boss';

export type RegionId =
  | 'emerald_kingdom'
  | 'dark_forest'
  | 'frozen_mountains'
  | 'fire_desert'
  | 'dragon_lands'
  | 'dark_fortress';

export type SquadUnitType =
  | 'footman'
  | 'royal_archer'
  | 'templar'
  | 'spirit_wolf'
  | 'treant_golem';

export type SquadStance = 'follow' | 'attack' | 'defend';

export type EquipSlot = 'weapon' | 'armor' | 'relic';
export type EquipRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface AbilityDef {
  id: string;
  key: '1' | '2' | '3';
  name: string;
  description: string;
  manaCost: number;
  cooldown: number;
  unlockLevel: number;
  accentColor: string;
  icon: 'shield' | 'whirlwind' | 'bastion' | 'arrows' | 'pierce' | 'trap' | 'fireball' | 'frost' | 'meteor' | 'heal' | 'hammer' | 'divine' | 'blink' | 'daggers' | 'frenzy' | 'wolves' | 'roots' | 'golem';
}

export interface HeroClassDef {
  id: HeroClassId;
  name: string;
  heroName: string;
  role: string;
  description: string;
  unlockCost: number;
  unlockMissionIndex: number; // 0 = unlocked from start
  primaryColor: string;
  secondaryColor: string;
  attackType: 'melee' | 'ranged' | 'magic';
  attackRange: number;
  attackCooldown: number;
  baseStats: {
    maxHp: number;
    maxMana: number;
    attack: number;
    armor: number;
    speed: number;
    critChance: number;
    manaRegen: number;
  };
  perLevel: {
    maxHp: number;
    maxMana: number;
    attack: number;
    armor: number;
    speed: number;
    critChance: number;
    manaRegen: number;
  };
  abilities: [AbilityDef, AbilityDef, AbilityDef];
}

export interface EquipmentItem {
  id: string;
  name: string;
  slot: EquipSlot;
  rarity: EquipRarity;
  cost: number;
  description: string;
  bonuses: {
    maxHp?: number;
    maxMana?: number;
    attack?: number;
    armor?: number;
    speed?: number;
    critChance?: number;
  };
}

export type HeroAttributeId = 'vitality' | 'might' | 'wisdom' | 'agility';

export type HeroAttributeAllocation = Record<HeroAttributeId, number>;

export interface HeroSaveProfile {
  unlocked: boolean;
  level: number;
  xp: number;
  totalXp?: number;
  attributePoints?: number;
  attributes?: HeroAttributeAllocation;
  equipment: {
    weapon: string | null;
    armor: string | null;
    relic: string | null;
  };
}

export interface SquadUpgradeState {
  infantryLevel: number;
  archerLevel: number;
  knightLevel: number;
  barracksLevel: number;
}

export interface MissionCompletionRecord {
  completed: boolean;
  stars: number;
  bestTimeSec: number;
}

export interface GuardianesSaveData {
  gold: number;
  gems: number;
  selectedHeroId: HeroClassId;
  heroes: Record<HeroClassId, HeroSaveProfile>;
  inventory: string[];
  squadUpgrades: SquadUpgradeState;
  missions: Record<string, MissionCompletionRecord>;
  achievements: string[];
  stats: {
    enemiesDefeated: number;
    bossesDefeated: number;
    campsCaptured: number;
    villagersRescued: number;
    treasuresFound: number;
    soldiersRecruited: number;
    missionsWon: number;
  };
}

export interface EnemyDef {
  id: EnemyTypeId;
  name: string;
  maxHp: number;
  attack: number;
  armor: number;
  speed: number;
  range: number;
  attackCooldown: number;
  radius: number;
  xpReward: number;
  goldReward: number;
  flying?: boolean;
  ranged?: boolean;
  regenPerSec?: number;
  color: string;
  accentColor: string;
}

export interface BossDef {
  id: string;
  name: string;
  title: string;
  regionId: RegionId;
  maxHp: number;
  attack: number;
  armor: number;
  speed: number;
  range: number;
  radius: number;
  xpReward: number;
  goldReward: number;
  gemReward: number;
  primaryColor: string;
  accentColor: string;
  specialCooldown: number;
  specialType: 'orc_slam' | 'necro_nova' | 'frost_quake' | 'flame_pillars' | 'dragon_inferno' | 'void_cataclysm';
  flying?: boolean;
}

export interface RegionPalette {
  grassBase: string;
  grassLight: string;
  grassDark: string;
  roadBase: string;
  roadEdge: string;
  waterDeep: string;
  waterShallow: string;
  waterFoam: string;
  treePrimary: string;
  treeHighlight: string;
  treeTrunk: string;
  rockBase: string;
  rockHighlight: string;
  ambientParticle: 'leaves' | 'fireflies' | 'snow' | 'embers' | 'ash' | 'void_sparks';
  ambientTint: string;
}

export interface RegionDef {
  id: RegionId;
  order: number;
  name: string;
  subtitle: string;
  description: string;
  mapX: number; // Percentage 0..100 on the campaign world map
  mapY: number; // Percentage 0..100
  badgeColor: string;
  palette: RegionPalette;
}

export interface MissionDef {
  id: string;
  index: number;
  regionId: RegionId;
  name: string;
  subtitle: string;
  description: string;
  mapX: number; // 0..100 on campaign map
  mapY: number; // 0..100
  difficulty: 'Normal' | 'Difícil' | 'Épico' | 'Leyenda';
  enemyTypes: Exclude<EnemyTypeId, 'boss'>[];
  campCount: number;
  villagerCount: number;
  treasureCount: number;
  waveCount: number;
  bossId: string;
  rewardGold: number;
  rewardGems: number;
  rewardXp: number;
  startingGold: number;
  seed: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardGold: number;
  rewardGems: number;
  check: (save: GuardianesSaveData) => boolean;
  progressText: (save: GuardianesSaveData) => string;
}

// =========================================================================
// LIVE BATTLEFIELD SIMULATION ENTITIES
// =========================================================================

export interface ComputedHeroStats {
  maxHp: number;
  maxMana: number;
  attack: number;
  armor: number;
  speed: number;
  critChance: number;
  manaRegen: number;
}

export interface HeroStatBreakdown {
  base: ComputedHeroStats;
  fromLevel: ComputedHeroStats;
  fromAttributes: ComputedHeroStats;
  fromEquipment: ComputedHeroStats;
  total: ComputedHeroStats;
  nextLevelDelta: ComputedHeroStats;
  abilityPowerMultiplier: number;
  rankTitle: string;
  xpToNext: number;
  xpProgressPct: number;
  isMaxLevel: boolean;
}

export interface HeroEntity {
  classId: HeroClassId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingX: number;
  facingY: number;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  attack: number;
  armor: number;
  speed: number;
  critChance: number;
  manaRegen: number;
  abilityPowerMultiplier: number;
  level: number;
  startLevel: number;
  levelsGainedThisMission: number;
  xp: number;
  xpToNext: number;
  radius: number;
  attackCd: number;
  attackAnim: number;
  walkCycle: number;
  hitFlash: number;
  abilityCooldowns: [number, number, number];
  shieldTimer: number;
  shieldReduction: number;
  frenzyTimer: number;
  invulnTimer: number;
  dashTimer: number;
  dashVx: number;
  dashVy: number;
  respawnTimer: number;
}

export interface AllyUnit {
  id: string;
  type: SquadUnitType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingX: number;
  hp: number;
  maxHp: number;
  attack: number;
  armor: number;
  speed: number;
  range: number;
  attackCd: number;
  attackCooldownBase: number;
  attackAnim: number;
  walkCycle: number;
  hitFlash: number;
  radius: number;
  ranged: boolean;
  lifeTimer?: number; // For summoned spirit wolves / treant golem
  shieldTimer: number;
}

export interface EnemyEntity {
  id: string;
  type: EnemyTypeId;
  bossDef?: BossDef;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingX: number;
  hp: number;
  maxHp: number;
  attack: number;
  armor: number;
  speed: number;
  range: number;
  attackCd: number;
  attackCooldownBase: number;
  attackAnim: number;
  walkCycle: number;
  hitFlash: number;
  radius: number;
  flying: boolean;
  ranged: boolean;
  regenPerSec: number;
  xpReward: number;
  goldReward: number;
  homeX: number;
  homeY: number;
  campId?: string;
  isWaveUnit?: boolean;
  slowTimer: number;
  stunTimer: number;
  rootTimer: number;
  burnTimer: number;
  burnDps: number;
  specialCd: number;
  telegraphTimer: number;
  telegraphX: number;
  telegraphY: number;
  telegraphRadius: number;
  awakened: boolean;
}

export interface EnemyCamp {
  id: string;
  name: string;
  x: number;
  y: number;
  radius: number;
  captured: boolean;
  captureProgress: number; // 0..100
  spawnTimer: number;
  bannerWave: number;
  hp: number;
  maxHp: number;
}

export interface VillagerCage {
  id: string;
  name: string;
  x: number;
  y: number;
  rescued: boolean;
  rescueProgress: number; // 0..100
  cheerTimer: number;
}

export interface TreasureChest {
  id: string;
  x: number;
  y: number;
  opened: boolean;
  goldAmount: number;
  hasEquipment: boolean;
  openAnim: number;
}

export interface LootDrop {
  id: string;
  kind: 'gold' | 'potion_hp' | 'potion_mana' | 'equip';
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  itemId?: string;
  life: number;
  bobPhase: number;
}

export interface Projectile {
  id: string;
  team: 'ally' | 'enemy';
  kind: 'arrow' | 'pierce_arrow' | 'arcane_bolt' | 'nature_orb' | 'fireball' | 'dagger' | 'dark_arrow' | 'dark_orb' | 'dragon_fire' | 'frost_boulder';
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  radius: number;
  aoeRadius?: number;
  pierceLeft?: number;
  hitIds?: Set<string>;
  slowSec?: number;
  burnDps?: number;
  life: number;
  color: string;
  trailColor: string;
}

export interface SpellEffect {
  id: string;
  kind: 'slash_arc' | 'whirlwind' | 'shield_bash' | 'arrow_rain' | 'frost_nova' | 'meteor' | 'holy_light' | 'divine_shield' | 'roots' | 'boss_slam' | 'fire_ring' | 'capture_burst' | 'level_up' | 'trap';
  x: number;
  y: number;
  radius: number;
  angle?: number;
  life: number;
  maxLife: number;
  color: string;
  team: 'ally' | 'enemy';
  tickTimer?: number;
  damagePerTick?: number;
  slowSec?: number;
  triggered?: boolean;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
  isCrit?: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity?: number;
}

export interface SceneryProp {
  kind: 'tree' | 'pine' | 'rock' | 'house' | 'bush' | 'flower' | 'ruin' | 'banner' | 'crystal' | 'cactus';
  x: number;
  y: number;
  scale: number;
  solidRadius: number; // >0 blocks walking
  seed: number;
}

export interface BridgeRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RoadNode {
  x: number;
  y: number;
}

export interface MissionRuntimeState {
  mission: MissionDef;
  region: RegionDef;
  worldW: number;
  worldH: number;
  timeSec: number;
  gold: number;
  goldEarned: number;
  xpEarned: number;
  enemiesKilled: number;
  soldiersRecruited: number;
  lootEquipmentIds: string[];
  fortress: {
    x: number;
    y: number;
    hp: number;
    maxHp: number;
  };
  bossArena: {
    x: number;
    y: number;
  };
  riverX: number; // Base x of winding vertical river
  riverWidth: number;
  bridges: BridgeRect[];
  roads: RoadNode[][];
  props: SceneryProp[];
  heroProfileSnapshot: HeroSaveProfile;
  hero: HeroEntity;
  allies: AllyUnit[];
  enemies: EnemyEntity[];
  camps: EnemyCamp[];
  villagers: VillagerCage[];
  chests: TreasureChest[];
  loots: LootDrop[];
  projectiles: Projectile[];
  effects: SpellEffect[];
  floatingTexts: FloatingText[];
  particles: Particle[];
  squadStance: SquadStance;
  rallyPoint: { x: number; y: number };
  waveNumber: number;
  totalWaves: number;
  nextWaveTimer: number;
  bannerAlert: { text: string; color: string; timer: number } | null;
  screenShake: number;
  status: 'playing' | 'victory' | 'defeat';
  starsEarned: number;
  camera: {
    x: number;
    y: number;
  };
}
