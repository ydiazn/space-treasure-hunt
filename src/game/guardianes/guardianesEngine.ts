// =========================================================================
// GUARDIANES DEL REINO: LA ÚLTIMA FORTALEZA — REAL-TIME SIMULATION ENGINE
// =========================================================================

import { guardianesAudio } from './guardianesAudio';
import {
  BOSS_DEFS,
  computeHeroBreakdown,
  ENEMY_DEFS,
  EQUIPMENT_CATALOG,
  EQUIPMENT_MAP,
  getMaxSquadCap,
  HERO_CLASSES,
  REGION_MAP,
} from './guardianesData';
import {
  applyXpToHeroProfile,
  computeHeroStatBreakdown,
  normalizeHeroProfile,
} from './guardianesHeroProgression';
import {
  AllyUnit,
  BridgeRect,
  EnemyCamp,
  EnemyEntity,
  EnemyTypeId,
  GuardianesSaveData,
  HeroClassId,
  MissionDef,
  MissionRuntimeState,
  RoadNode,
  SceneryProp,
  SquadStance,
  SquadUnitType,
  TreasureChest,
  VillagerCage,
} from './guardianesTypes';
import { SpatialHashGrid } from '../performance/ObjectPool';
import { swapRemove } from '../performance/GamePerfUtils';
import { PerformanceManager } from '../performance/PerformanceManager';
import { PerformanceMonitor } from '../performance/PerformanceMonitor';

const guardianEnemyGrid = new SpatialHashGrid<EnemyEntity>(140);

let nextUid = 1;
const uid = (prefix: string) => `${prefix}_${nextUid++}`;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getRiverCenterX(baseRiverX: number, y: number): number {
  return baseRiverX + Math.sin(y * 0.0042) * 115 + Math.cos(y * 0.0019) * 45;
}

export function isPointOnBridge(x: number, y: number, bridges: BridgeRect[], pad = 0): boolean {
  for (let i = 0; i < bridges.length; i++) {
    const b = bridges[i];
    if (x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad) {
      return true;
    }
  }
  return false;
}

export function isPointInRiver(state: MissionRuntimeState, x: number, y: number, margin = 0): boolean {
  if (isPointOnBridge(x, y, state.bridges, 6)) return false;
  const rx = getRiverCenterX(state.riverX, y);
  return Math.abs(x - rx) < state.riverWidth * 0.5 + margin;
}

export interface SquadUnitSpec {
  type: 'footman' | 'royal_archer' | 'templar';
  name: string;
  key: 'R' | 'T' | 'Y';
  cost: number;
  hp: number;
  attack: number;
  armor: number;
  speed: number;
  range: number;
  attackCooldown: number;
  ranged: boolean;
}

export function getSquadSpecs(save: GuardianesSaveData): Record<'footman' | 'royal_archer' | 'templar', SquadUnitSpec> {
  const infLv = save.squadUpgrades.infantryLevel;
  const arcLv = save.squadUpgrades.archerLevel;
  const kntLv = save.squadUpgrades.knightLevel;
  return {
    footman: {
      type: 'footman',
      name: 'Infantería',
      key: 'R',
      cost: 45,
      hp: 115 + (infLv - 1) * 28,
      attack: 16 + (infLv - 1) * 4,
      armor: 5 + (infLv - 1) * 2,
      speed: 170,
      range: 36,
      attackCooldown: 0.82,
      ranged: false,
    },
    royal_archer: {
      type: 'royal_archer',
      name: 'Arquero Real',
      key: 'T',
      cost: 65,
      hp: 82 + (arcLv - 1) * 18,
      attack: 20 + (arcLv - 1) * 5,
      armor: 2 + (arcLv - 1),
      speed: 175,
      range: 265,
      attackCooldown: 0.92,
      ranged: true,
    },
    templar: {
      type: 'templar',
      name: 'Caballero',
      key: 'Y',
      cost: 95,
      hp: 210 + (kntLv - 1) * 45,
      attack: 25 + (kntLv - 1) * 6,
      armor: 11 + (kntLv - 1) * 3,
      speed: 160,
      range: 42,
      attackCooldown: 0.95,
      ranged: false,
    },
  };
}

// =========================================================================
// MISSION INITIALIZATION & EXPLORABLE MAP GENERATION
// =========================================================================

export function createMissionState(
  mission: MissionDef,
  heroClassId: HeroClassId,
  save: GuardianesSaveData,
  customSeed?: number
): MissionRuntimeState {
  const effectiveSeed =
    typeof customSeed === 'number' && Number.isFinite(customSeed)
      ? Math.abs(Math.round(customSeed))
      : mission.seed;
  const rng = mulberry32((effectiveSeed * 7919 + 31) >>> 0);
  const region = REGION_MAP[mission.regionId];
  const worldW = 2200;
  const worldH = 1400;

  const fortress = {
    x: 245,
    y: Math.round(worldH * 0.5),
    hp: 900 + (save.squadUpgrades.barracksLevel - 1) * 180,
    maxHp: 900 + (save.squadUpgrades.barracksLevel - 1) * 180,
  };

  const riverX = 960;
  const riverWidth = 104;

  // 2–3 sturdy wooden/stone bridges crossing the winding river
  const bridgeYs = [330, 700, 1080];
  const bridges: BridgeRect[] = bridgeYs.map((by) => {
    const rx = getRiverCenterX(riverX, by);
    return {
      x: Math.round(rx - riverWidth * 0.65),
      y: by - 48,
      w: Math.round(riverWidth * 1.3),
      h: 96,
    };
  });

  const bossArena = {
    x: worldW - 255,
    y: Math.round(worldH * 0.5),
  };

  // Multi-path branching dirt roads connecting Castle -> Bridges -> Camps -> Boss Citadel
  const roads: RoadNode[][] = [
    // Central main road
    [
      { x: fortress.x + 70, y: fortress.y },
      { x: 580, y: 700 },
      { x: bridges[1].x + bridges[1].w * 0.5, y: 700 },
      { x: 1450, y: 690 },
      { x: bossArena.x - 40, y: bossArena.y },
    ],
    // Northern exploration route
    [
      { x: 520, y: 680 },
      { x: 640, y: 350 },
      { x: bridges[0].x + bridges[0].w * 0.5, y: 330 },
      { x: 1460, y: 310 },
      { x: 1760, y: 520 },
      { x: bossArena.x - 60, y: bossArena.y - 30 },
    ],
    // Southern village route
    [
      { x: 520, y: 720 },
      { x: 660, y: 1060 },
      { x: bridges[2].x + bridges[2].w * 0.5, y: 1080 },
      { x: 1470, y: 1090 },
      { x: 1760, y: 880 },
      { x: bossArena.x - 60, y: bossArena.y + 30 },
    ],
  ];

  // Enemy camps along upper, lower & forward approaches
  const campCoords = [
    { x: 1360, y: 320, name: 'Campamento Norte' },
    { x: 1380, y: 1070, name: 'Campamento Sur' },
    { x: 1580, y: 690, name: 'Bastión Avanzado' },
    { x: 1220, y: 520, name: 'Puesto de Vigía' },
  ];
  const camps: EnemyCamp[] = campCoords.slice(0, mission.campCount).map((cc, i) => ({
    id: `camp_${i + 1}`,
    name: cc.name,
    x: cc.x + Math.round((rng() - 0.5) * 60),
    y: cc.y + Math.round((rng() - 0.5) * 50),
    radius: 74,
    captured: false,
    captureProgress: 0,
    spawnTimer: 10 + i * 4,
    bannerWave: rng() * Math.PI * 2,
    hp: 300,
    maxHp: 300,
  }));

  // Caged villagers to rescue (exploration points on both sides of the river!)
  const villagerCoords = [
    { x: 650, y: 300, name: 'Aldeano del Norte' },
    { x: 1290, y: 880, name: 'Aldeano del Valle' },
    { x: 1620, y: 360, name: 'Herrero Capturado' },
    { x: 1640, y: 1080, name: 'Explorador Real' },
  ];
  const villagers: VillagerCage[] = villagerCoords.slice(0, mission.villagerCount).map((vc, i) => ({
    id: `villager_${i + 1}`,
    name: vc.name,
    x: vc.x + Math.round((rng() - 0.5) * 55),
    y: vc.y + Math.round((rng() - 0.5) * 45),
    rescued: false,
    rescueProgress: 0,
    cheerTimer: 0,
  }));

  // Hidden treasure chests off the main roads
  const chestCoords = [
    { x: 500, y: 185 },
    { x: 560, y: 1235 },
    { x: 1240, y: 180 },
    { x: 1250, y: 1240 },
    { x: 1840, y: 240 },
  ];
  const chests: TreasureChest[] = chestCoords.slice(0, mission.treasureCount).map((ch, i) => ({
    id: `chest_${i + 1}`,
    x: ch.x + Math.round((rng() - 0.5) * 50),
    y: ch.y + Math.round((rng() - 0.5) * 40),
    opened: false,
    goldAmount: 55 + mission.index * 16 + Math.round(rng() * 30),
    hasEquipment: i === mission.treasureCount - 1 || rng() < 0.35,
    openAnim: 0,
  }));

  // Compute exact hero stats from persistent save (base + level + attributes + equipment)
  const heroProfileSnapshot = normalizeHeroProfile(save.heroes[heroClassId]);
  const heroBreakdown = computeHeroBreakdown(heroClassId, save);
  const heroStats = heroBreakdown.total;

  const hero = {
    classId: heroClassId,
    x: fortress.x + 125,
    y: fortress.y,
    vx: 0,
    vy: 0,
    facingX: 1,
    facingY: 0,
    hp: heroStats.maxHp,
    maxHp: heroStats.maxHp,
    mana: heroStats.maxMana,
    maxMana: heroStats.maxMana,
    attack: heroStats.attack,
    armor: heroStats.armor,
    speed: heroStats.speed,
    critChance: heroStats.critChance,
    manaRegen: heroStats.manaRegen,
    abilityPowerMultiplier: heroBreakdown.abilityPowerMultiplier,
    level: heroProfileSnapshot.level,
    startLevel: heroProfileSnapshot.level,
    levelsGainedThisMission: 0,
    xp: heroProfileSnapshot.xp,
    xpToNext: heroBreakdown.xpToNext,
    radius: 19,
    attackCd: 0,
    attackAnim: 0,
    walkCycle: 0,
    hitFlash: 0,
    abilityCooldowns: [0, 0, 0] as [number, number, number],
    shieldTimer: 0,
    shieldReduction: 0,
    frenzyTimer: 0,
    invulnTimer: 0,
    dashTimer: 0,
    dashVx: 0,
    dashVy: 0,
    respawnTimer: 0,
  };

  // Starter escort squad (2 footmen + 1 royal archer so squad command is immediately playable!)
  const specs = getSquadSpecs(save);
  const allies: AllyUnit[] = [
    createAllyUnit('footman', hero.x - 42, hero.y - 44, specs),
    createAllyUnit('footman', hero.x - 42, hero.y + 44, specs),
    createAllyUnit('royal_archer', hero.x - 74, hero.y, specs),
  ];

  const state: MissionRuntimeState = {
    mission,
    region,
    worldW,
    worldH,
    timeSec: 0,
    gold: mission.startingGold,
    goldEarned: 0,
    xpEarned: 0,
    enemiesKilled: 0,
    soldiersRecruited: 0,
    lootEquipmentIds: [],
    fortress,
    bossArena,
    riverX,
    riverWidth,
    bridges,
    roads,
    props: [],
    heroProfileSnapshot,
    hero,
    allies,
    enemies: [],
    camps,
    villagers,
    chests,
    loots: [],
    projectiles: [],
    effects: [],
    floatingTexts: [],
    particles: [],
    squadStance: 'follow',
    rallyPoint: { x: hero.x + 80, y: hero.y },
    waveNumber: 0,
    totalWaves: mission.waveCount,
    nextWaveTimer: 22,
    bannerAlert: {
      text: `${mission.name} — ¡Defiende el Reino!`,
      color: '#fde047',
      timer: 4.0,
    },
    screenShake: 0,
    status: 'playing',
    starsEarned: 0,
    camera: { x: 0, y: 0 },
  };

  // Populate rich scenery (village cottages near castle, trees, rocks, wildflowers) avoiding roads/bridges/objectives
  const props: SceneryProp[] = [];
  // Village cottages near western meadow
  props.push(
    { kind: 'house', x: 420, y: 505, scale: 1.0, solidRadius: 34, seed: 1 },
    { kind: 'house', x: 430, y: 905, scale: 0.96, solidRadius: 34, seed: 2 },
    { kind: 'house', x: 250, y: 1020, scale: 0.92, solidRadius: 32, seed: 3 }
  );

  const isNearImportant = (px: number, py: number, minD: number): boolean => {
    if (Math.hypot(px - fortress.x, py - fortress.y) < 210) return true;
    if (Math.hypot(px - bossArena.x, py - bossArena.y) < 220) return true;
    if (isPointInRiver(state, px, py, 44)) return true;
    if (isPointOnBridge(px, py, bridges, 46)) return true;
    for (const c of camps) if (Math.hypot(px - c.x, py - c.y) < 125) return true;
    for (const v of villagers) if (Math.hypot(px - v.x, py - v.y) < 95) return true;
    for (const ch of chests) if (Math.hypot(px - ch.x, py - ch.y) < 80) return true;
    for (const r of roads) {
      for (let i = 0; i < r.length - 1; i++) {
        if (distToSegment(px, py, r[i].x, r[i].y, r[i + 1].x, r[i + 1].y) < minD) return true;
      }
    }
    return false;
  };

  const treeKind: SceneryProp['kind'] =
    mission.regionId === 'frozen_mountains' || mission.regionId === 'dark_forest'
      ? 'pine'
      : mission.regionId === 'fire_desert'
      ? 'cactus'
      : mission.regionId === 'dark_fortress'
      ? 'crystal'
      : 'tree';

  for (let i = 0; i < 125; i++) {
    const px = 90 + rng() * (worldW - 180);
    const py = 85 + rng() * (worldH - 170);
    if (isNearImportant(px, py, 64)) continue;
    const roll = rng();
    if (roll < 0.62) {
      props.push({
        kind: roll < 0.25 ? 'pine' : treeKind,
        x: px,
        y: py,
        scale: 0.82 + rng() * 0.45,
        solidRadius: 16,
        seed: rng() * 100,
      });
    } else if (roll < 0.8) {
      props.push({
        kind: 'rock',
        x: px,
        y: py,
        scale: 0.78 + rng() * 0.5,
        solidRadius: 18,
        seed: rng() * 100,
      });
    } else {
      props.push({
        kind: roll < 0.9 ? 'bush' : 'flower',
        x: px,
        y: py,
        scale: 0.8 + rng() * 0.4,
        solidRadius: 0,
        seed: rng() * 100,
      });
    }
  }
  state.props = props;

  // Populate initial enemy garrisons around camps, cages, bridges, and boss citadel
  const scaleMul = 1 + mission.index * 0.14;
  const pickEnemy = (): Exclude<EnemyTypeId, 'boss'> =>
    mission.enemyTypes[Math.floor(rng() * mission.enemyTypes.length)];

  // Early scouting patrol near eastern side of central bridge (instant action!)
  for (let i = 0; i < 3; i++) {
    const et = i === 2 && mission.enemyTypes.includes('dark_archer') ? 'dark_archer' : mission.enemyTypes[0];
    state.enemies.push(
      createEnemyUnit(
        et,
        bridges[1].x + bridges[1].w + 70 + (rng() - 0.5) * 80,
        bridges[1].y + 45 + (rng() - 0.5) * 90,
        scaleMul
      )
    );
  }

  // Camp defenders
  for (const camp of camps) {
    const guards = 3 + Math.min(2, Math.floor(mission.index / 4));
    for (let g = 0; g < guards; g++) {
      const ang = (Math.PI * 2 * g) / guards;
      const dist = 58 + rng() * 35;
      const e = createEnemyUnit(
        pickEnemy(),
        camp.x + Math.cos(ang) * dist,
        camp.y + Math.sin(ang) * dist,
        scaleMul,
        camp.id
      );
      state.enemies.push(e);
    }
  }

  // Villager cage guards
  for (const cage of villagers) {
    for (let g = 0; g < 2; g++) {
      const e = createEnemyUnit(
        pickEnemy(),
        cage.x + (g === 0 ? 48 : -44),
        cage.y + (g === 0 ? 22 : -20),
        scaleMul
      );
      state.enemies.push(e);
    }
  }

  // Boss + royal honor guard at eastern citadel
  const bossDef = BOSS_DEFS[mission.bossId] ?? BOSS_DEFS.grommash;
  const bossScale = 1 + mission.index * 0.08;
  state.enemies.push({
    id: uid('boss'),
    type: 'boss',
    bossDef,
    x: bossArena.x,
    y: bossArena.y,
    vx: 0,
    vy: 0,
    facingX: -1,
    hp: Math.round(bossDef.maxHp * bossScale),
    maxHp: Math.round(bossDef.maxHp * bossScale),
    attack: Math.round(bossDef.attack * bossScale),
    armor: bossDef.armor,
    speed: bossDef.speed,
    range: bossDef.range,
    attackCd: 0.5,
    attackCooldownBase: 1.25,
    attackAnim: 0,
    walkCycle: 0,
    hitFlash: 0,
    radius: bossDef.radius,
    flying: Boolean(bossDef.flying),
    ranged: bossDef.range > 100,
    regenPerSec: 2,
    xpReward: bossDef.xpReward,
    goldReward: bossDef.goldReward,
    homeX: bossArena.x,
    homeY: bossArena.y,
    slowTimer: 0,
    stunTimer: 0,
    rootTimer: 0,
    burnTimer: 0,
    burnDps: 0,
    specialCd: 3.5,
    telegraphTimer: 0,
    telegraphX: bossArena.x,
    telegraphY: bossArena.y,
    telegraphRadius: 120,
    awakened: false,
  });

  // 2 Boss bodyguards
  for (let b = 0; b < 2; b++) {
    state.enemies.push(
      createEnemyUnit(
        mission.enemyTypes[Math.min(mission.enemyTypes.length - 1, 1)],
        bossArena.x - 90,
        bossArena.y + (b === 0 ? -75 : 75),
        scaleMul
      )
    );
  }

  return state;
}

function createAllyUnit(
  type: SquadUnitType,
  x: number,
  y: number,
  specs: Record<'footman' | 'royal_archer' | 'templar', SquadUnitSpec>,
  heroLevel = 1
): AllyUnit {
  if (type === 'spirit_wolf') {
    return {
      id: uid('wolf'),
      type,
      x,
      y,
      vx: 0,
      vy: 0,
      facingX: 1,
      hp: 110 + heroLevel * 18,
      maxHp: 110 + heroLevel * 18,
      attack: 22 + heroLevel * 4,
      armor: 4,
      speed: 235,
      range: 34,
      attackCd: 0,
      attackCooldownBase: 0.65,
      attackAnim: 0,
      walkCycle: 0,
      hitFlash: 0,
      radius: 15,
      ranged: false,
      lifeTimer: 22,
      shieldTimer: 0,
    };
  }
  if (type === 'treant_golem') {
    return {
      id: uid('golem'),
      type,
      x,
      y,
      vx: 0,
      vy: 0,
      facingX: 1,
      hp: 360 + heroLevel * 45,
      maxHp: 360 + heroLevel * 45,
      attack: 38 + heroLevel * 6,
      armor: 14,
      speed: 138,
      range: 46,
      attackCd: 0,
      attackCooldownBase: 1.05,
      attackAnim: 0,
      walkCycle: 0,
      hitFlash: 0,
      radius: 25,
      ranged: false,
      lifeTimer: 28,
      shieldTimer: 0,
    };
  }
  const sp = specs[type];
  return {
    id: uid(type),
    type,
    x,
    y,
    vx: 0,
    vy: 0,
    facingX: 1,
    hp: sp.hp,
    maxHp: sp.hp,
    attack: sp.attack,
    armor: sp.armor,
    speed: sp.speed,
    range: sp.range,
    attackCd: 0,
    attackCooldownBase: sp.attackCooldown,
    attackAnim: 0,
    walkCycle: 0,
    hitFlash: 0,
    radius: type === 'templar' ? 18 : 15,
    ranged: sp.ranged,
    shieldTimer: 0,
  };
}

function createEnemyUnit(
  type: Exclude<EnemyTypeId, 'boss'>,
  x: number,
  y: number,
  scaleMul: number,
  campId?: string,
  isWaveUnit = false
): EnemyEntity {
  const def = ENEMY_DEFS[type];
  return {
    id: uid('en'),
    type,
    x,
    y,
    vx: 0,
    vy: 0,
    facingX: -1,
    hp: Math.round(def.maxHp * scaleMul),
    maxHp: Math.round(def.maxHp * scaleMul),
    attack: Math.round(def.attack * scaleMul),
    armor: def.armor,
    speed: def.speed,
    range: def.range,
    attackCd: Math.random() * 0.4,
    attackCooldownBase: def.attackCooldown,
    attackAnim: 0,
    walkCycle: Math.random() * 6,
    hitFlash: 0,
    radius: def.radius,
    flying: Boolean(def.flying),
    ranged: Boolean(def.ranged),
    regenPerSec: def.regenPerSec ?? 0,
    xpReward: Math.round(def.xpReward * (0.9 + scaleMul * 0.12)),
    goldReward: Math.round(def.goldReward * (0.9 + scaleMul * 0.1)),
    homeX: x,
    homeY: y,
    campId,
    isWaveUnit,
    slowTimer: 0,
    stunTimer: 0,
    rootTimer: 0,
    burnTimer: 0,
    burnDps: 0,
    specialCd: 0,
    telegraphTimer: 0,
    telegraphX: x,
    telegraphY: y,
    telegraphRadius: 0,
    awakened: isWaveUnit,
  };
}

function distToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 <= 0.001) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

// =========================================================================
// PLAYER ACTIONS: RECRUIT, STANCE, ATTACK & 18 ABILITIES
// =========================================================================

export function recruitSquadMember(
  state: MissionRuntimeState,
  unitType: 'footman' | 'royal_archer' | 'templar',
  save: GuardianesSaveData
): boolean {
  if (state.status !== 'playing') return false;
  const specs = getSquadSpecs(save);
  const spec = specs[unitType];
  const regularSquadCount = state.allies.filter((a) => !a.lifeTimer).length;
  const cap = getMaxSquadCap(save);
  if (regularSquadCount >= cap) {
    pushFloatingText(state, state.hero.x, state.hero.y - 36, `Escuadrón lleno (${cap}/${cap})`, '#fca5a5', 1.0);
    return false;
  }
  if (state.gold < spec.cost) {
    pushFloatingText(state, state.hero.x, state.hero.y - 36, `Necesitas ${spec.cost} Oro`, '#fde047', 1.0);
    return false;
  }
  state.gold -= spec.cost;
  state.soldiersRecruited++;

  // Spawn near hero or nearest captured camp / fortress if hero is in river edge
  let sx = state.hero.x + (Math.random() - 0.5) * 60;
  let sy = state.hero.y + (Math.random() - 0.5) * 60;
  if (isPointInRiver(state, sx, sy, 14)) {
    sx = state.fortress.x + 115;
    sy = state.fortress.y + (Math.random() - 0.5) * 70;
  }
  const unit = createAllyUnit(unitType, clamp(sx, 60, state.worldW - 60), clamp(sy, 60, state.worldH - 60), specs, state.hero.level);
  state.allies.push(unit);
  spawnParticles(state, unit.x, unit.y, '#38bdf8', 10);
  pushFloatingText(state, unit.x, unit.y - 26, `+${spec.name}`, '#7dd3fc', 1.05);
  guardianesAudio.playRecruit();
  return true;
}

export function setSquadOrder(
  state: MissionRuntimeState,
  stance: SquadStance,
  rallyX?: number,
  rallyY?: number
): void {
  state.squadStance = stance;
  if (rallyX !== undefined && rallyY !== undefined) {
    state.rallyPoint = {
      x: clamp(rallyX, 60, state.worldW - 60),
      y: clamp(rallyY, 60, state.worldH - 60),
    };
  } else if (stance === 'defend') {
    state.rallyPoint = { x: state.hero.x, y: state.hero.y };
  }
  const label =
    stance === 'follow'
      ? '¡Escuadrón: Seguir!'
      : stance === 'attack'
      ? '¡Escuadrón: Al Ataque!'
      : '¡Posición Defensiva!';
  const col = stance === 'follow' ? '#38bdf8' : stance === 'attack' ? '#f97316' : '#4ade80';
  pushFloatingText(
    state,
    rallyX ?? state.hero.x,
    (rallyY ?? state.hero.y) - 34,
    label,
    col,
    1.1
  );
  guardianesAudio.playRecruit();
}

export function triggerHeroBasicAttack(
  state: MissionRuntimeState,
  aimX: number,
  aimY: number
): boolean {
  const hero = state.hero;
  if (state.status !== 'playing' || hero.respawnTimer > 0 || hero.attackCd > 0) return false;
  const def = HERO_CLASSES[hero.classId];
  const frenzyMul = hero.frenzyTimer > 0 ? 0.58 : 1;
  hero.attackCd = def.attackCooldown * frenzyMul;
  hero.attackAnim = 0.26;

  // Determine facing toward cursor or nearest enemy within generous assist radius
  let dx = aimX - hero.x;
  let dy = aimY - hero.y;
  let len = Math.hypot(dx, dy);
  if (len < 4) {
    const nearest = findNearestEnemy(state, hero.x, hero.y, def.attackRange + 160);
    if (nearest) {
      dx = nearest.x - hero.x;
      dy = nearest.y - hero.y;
      len = Math.hypot(dx, dy);
    } else {
      dx = hero.facingX || 1;
      dy = hero.facingY || 0;
      len = 1;
    }
  }
  const nx = dx / Math.max(0.001, len);
  const ny = dy / Math.max(0.001, len);
  const angle = Math.atan2(ny, nx);
  hero.facingX = nx;
  hero.facingY = ny;

  const effCrit = hero.critChance + (hero.frenzyTimer > 0 ? 0.35 : 0);

  if (def.attackType === 'melee') {
    guardianesAudio.playSwordSlash();
    state.effects.push({
      id: uid('fx'),
      kind: 'slash_arc',
      x: hero.x + nx * 16,
      y: hero.y + ny * 16,
      radius: def.attackRange,
      angle,
      life: 0.22,
      maxLife: 0.22,
      color: def.secondaryColor,
      team: 'ally',
    });

    for (const enemy of state.enemies) {
      if (enemy.hp <= 0) continue;
      const dist = Math.hypot(enemy.x - hero.x, enemy.y - hero.y);
      if (dist <= def.attackRange + enemy.radius + 14) {
        const angTo = Math.atan2(enemy.y - hero.y, enemy.x - hero.x);
        const diff = Math.abs(normalizeAngle(angTo - angle));
        if (diff <= 1.25 || dist < 34) {
          const isCrit = Math.random() < effCrit;
          const dmg = hero.attack * (isCrit ? 1.8 : 1);
          damageEnemy(state, enemy, dmg, isCrit, nx * 85, ny * 85);
        }
      }
    }
  } else if (def.attackType === 'ranged') {
    guardianesAudio.playBowShot();
    const speed = 560;
    const isCrit = Math.random() < effCrit;
    state.projectiles.push({
      id: uid('pr'),
      team: 'ally',
      kind: 'arrow',
      x: hero.x + nx * 18,
      y: hero.y + ny * 18 - 6,
      vx: nx * speed,
      vy: ny * speed,
      damage: hero.attack * (isCrit ? 1.75 : 1),
      radius: 8,
      life: def.attackRange / speed + 0.16,
      color: '#fef08a',
      trailColor: '#4ade80',
    });
  } else {
    guardianesAudio.playMagicCast();
    const speed = 440;
    const isCrit = Math.random() < effCrit;
    const isDruid = hero.classId === 'druid';
    state.projectiles.push({
      id: uid('pr'),
      team: 'ally',
      kind: isDruid ? 'nature_orb' : 'arcane_bolt',
      x: hero.x + nx * 18,
      y: hero.y + ny * 18 - 6,
      vx: nx * speed,
      vy: ny * speed,
      damage: hero.attack * (isCrit ? 1.65 : 1),
      radius: 10,
      aoeRadius: isDruid ? 38 : 44,
      life: def.attackRange / speed + 0.16,
      color: isDruid ? '#84cc16' : '#38bdf8',
      trailColor: isDruid ? '#34d399' : '#a855f7',
    });
  }

  return true;
}

export function triggerHeroAbility(
  state: MissionRuntimeState,
  slotIndex: 0 | 1 | 2,
  aimX: number,
  aimY: number,
  save: GuardianesSaveData
): boolean {
  const hero = state.hero;
  if (state.status !== 'playing' || hero.respawnTimer > 0) return false;
  const def = HERO_CLASSES[hero.classId];
  const ability = def.abilities[slotIndex];
  if (hero.abilityCooldowns[slotIndex] > 0) return false;
  if (hero.mana < ability.manaCost) {
    pushFloatingText(state, hero.x, hero.y - 34, '¡Sin Maná!', '#93c5fd', 0.95);
    return false;
  }

  hero.mana -= ability.manaCost;
  hero.abilityCooldowns[slotIndex] = ability.cooldown;
  hero.attackAnim = 0.34;

  const dx = aimX - hero.x;
  const dy = aimY - hero.y;
  const dist = Math.hypot(dx, dy);
  const nx = dist > 4 ? dx / dist : hero.facingX || 1;
  const ny = dist > 4 ? dy / dist : hero.facingY || 0;
  const angle = Math.atan2(ny, nx);
  hero.facingX = nx;
  hero.facingY = ny;

  const targetX = clamp(hero.x + nx * Math.min(dist, 280), 60, state.worldW - 60);
  const targetY = clamp(hero.y + ny * Math.min(dist, 280), 60, state.worldH - 60);
  const spAttack = hero.attack * hero.abilityPowerMultiplier;

  switch (ability.id) {
    // KNIGHT
    case 'shield_bash': {
      guardianesAudio.playFireballBoom();
      hero.dashTimer = 0.16;
      hero.dashVx = nx * 420;
      hero.dashVy = ny * 420;
      state.effects.push({
        id: uid('fx'),
        kind: 'shield_bash',
        x: hero.x + nx * 44,
        y: hero.y + ny * 44,
        radius: 84,
        angle,
        life: 0.35,
        maxLife: 0.35,
        color: '#38bdf8',
        team: 'ally',
      });
      for (const e of state.enemies) {
        if (e.hp <= 0) continue;
        if (Math.hypot(e.x - (hero.x + nx * 42), e.y - (hero.y + ny * 42)) <= 92 + e.radius) {
          damageEnemy(state, e, spAttack * 1.9, true, nx * 210, ny * 210);
          e.stunTimer = Math.max(e.stunTimer, 1.8);
        }
      }
      state.screenShake = Math.max(state.screenShake, 6);
      break;
    }
    case 'steel_whirlwind': {
      guardianesAudio.playSwordSlash();
      state.effects.push({
        id: uid('fx'),
        kind: 'whirlwind',
        x: hero.x,
        y: hero.y,
        radius: 122,
        life: 0.55,
        maxLife: 0.55,
        color: '#f59e0b',
        team: 'ally',
      });
      for (const e of state.enemies) {
        if (e.hp <= 0) continue;
        if (Math.hypot(e.x - hero.x, e.y - hero.y) <= 125 + e.radius) {
          const ex = e.x - hero.x;
          const ey = e.y - hero.y;
          const ed = Math.max(1, Math.hypot(ex, ey));
          damageEnemy(state, e, spAttack * 2.5, true, (ex / ed) * 160, (ey / ed) * 160);
        }
      }
      spawnParticles(state, hero.x, hero.y, '#fbbf24', 18);
      state.screenShake = Math.max(state.screenShake, 7);
      break;
    }
    case 'royal_bastion': {
      guardianesAudio.playHeal();
      hero.shieldTimer = 6.5;
      hero.shieldReduction = 0.6;
      const healAmt = Math.round(hero.maxHp * 0.25);
      hero.hp = Math.min(hero.maxHp, hero.hp + healAmt);
      pushFloatingText(state, hero.x, hero.y - 32, `+${healAmt} Bastión`, '#fde047', 1.15);
      state.effects.push({
        id: uid('fx'),
        kind: 'divine_shield',
        x: hero.x,
        y: hero.y,
        radius: 155,
        life: 0.75,
        maxLife: 0.75,
        color: '#fde047',
        team: 'ally',
      });
      for (const a of state.allies) {
        if (Math.hypot(a.x - hero.x, a.y - hero.y) <= 185) {
          a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * 0.45));
          a.shieldTimer = 6.5;
          spawnParticles(state, a.x, a.y, '#fde047', 6);
        }
      }
      break;
    }

    // ARCHER
    case 'arrow_rain': {
      guardianesAudio.playBowShot();
      state.effects.push({
        id: uid('fx'),
        kind: 'arrow_rain',
        x: targetX,
        y: targetY,
        radius: 118,
        life: 1.5,
        maxLife: 1.5,
        color: '#4ade80',
        team: 'ally',
        tickTimer: 0,
        damagePerTick: spAttack * 0.92,
      });
      break;
    }
    case 'piercing_shot': {
      guardianesAudio.playBowShot();
      const speed = 720;
      state.projectiles.push({
        id: uid('pr'),
        team: 'ally',
        kind: 'pierce_arrow',
        x: hero.x + nx * 18,
        y: hero.y + ny * 18,
        vx: nx * speed,
        vy: ny * speed,
        damage: spAttack * 2.65,
        radius: 13,
        pierceLeft: 6,
        hitIds: new Set(),
        life: 0.78,
        color: '#38bdf8',
        trailColor: '#e0f2fe',
      });
      break;
    }
    case 'evasive_trap': {
      guardianesAudio.playFrostNova();
      state.effects.push({
        id: uid('fx'),
        kind: 'trap',
        x: hero.x,
        y: hero.y,
        radius: 85,
        life: 8.0,
        maxLife: 8.0,
        color: '#67e8f9',
        team: 'ally',
        damagePerTick: spAttack * 1.45,
        slowSec: 3.5,
        triggered: false,
      });
      hero.dashTimer = 0.2;
      hero.dashVx = -nx * 460;
      hero.dashVy = -ny * 460;
      hero.invulnTimer = 0.35;
      break;
    }

    // MAGE
    case 'fireball': {
      guardianesAudio.playMagicCast();
      const speed = 430;
      state.projectiles.push({
        id: uid('pr'),
        team: 'ally',
        kind: 'fireball',
        x: hero.x + nx * 20,
        y: hero.y + ny * 20,
        vx: nx * speed,
        vy: ny * speed,
        damage: spAttack * 2.55,
        radius: 14,
        aoeRadius: 112,
        burnDps: spAttack * 0.45,
        life: 0.9,
        color: '#f97316',
        trailColor: '#fde047',
      });
      break;
    }
    case 'frost_nova': {
      guardianesAudio.playFrostNova();
      state.effects.push({
        id: uid('fx'),
        kind: 'frost_nova',
        x: hero.x,
        y: hero.y,
        radius: 155,
        life: 0.65,
        maxLife: 0.65,
        color: '#38bdf8',
        team: 'ally',
      });
      for (const e of state.enemies) {
        if (e.hp <= 0) continue;
        if (Math.hypot(e.x - hero.x, e.y - hero.y) <= 155 + e.radius) {
          damageEnemy(state, e, spAttack * 1.75, false, 0, 0);
          e.slowTimer = Math.max(e.slowTimer, 4.2);
          e.rootTimer = Math.max(e.rootTimer, 1.4);
        }
      }
      spawnParticles(state, hero.x, hero.y, '#bae6fd', 22);
      break;
    }
    case 'meteor_storm': {
      guardianesAudio.playFireballBoom();
      for (let m = 0; m < 4; m++) {
        const ang = (Math.PI * 2 * m) / 4 + Math.random() * 0.5;
        const rad = m === 0 ? 0 : 48 + Math.random() * 44;
        state.effects.push({
          id: uid('fx'),
          kind: 'meteor',
          x: clamp(targetX + Math.cos(ang) * rad, 60, state.worldW - 60),
          y: clamp(targetY + Math.sin(ang) * rad, 60, state.worldH - 60),
          radius: 92,
          life: 0.55 + m * 0.22,
          maxLife: 0.55 + m * 0.22,
          color: '#ef4444',
          team: 'ally',
          damagePerTick: spAttack * 2.4,
          triggered: false,
        });
      }
      break;
    }

    // PALADIN
    case 'holy_light': {
      guardianesAudio.playHeal();
      const healHero = Math.round(hero.maxHp * 0.42);
      hero.hp = Math.min(hero.maxHp, hero.hp + healHero);
      pushFloatingText(state, hero.x, hero.y - 34, `+${healHero} Luz Sagrada`, '#fef08a', 1.2);
      state.effects.push({
        id: uid('fx'),
        kind: 'holy_light',
        x: hero.x,
        y: hero.y,
        radius: 175,
        life: 0.75,
        maxLife: 0.75,
        color: '#fef08a',
        team: 'ally',
      });
      for (const a of state.allies) {
        if (Math.hypot(a.x - hero.x, a.y - hero.y) <= 210) {
          const ah = Math.round(a.maxHp * 0.65);
          a.hp = Math.min(a.maxHp, a.hp + ah);
          spawnParticles(state, a.x, a.y, '#fef08a', 8);
        }
      }
      for (const e of state.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - hero.x, e.y - hero.y) <= 170) {
          const undeadBonus = e.type === 'skeleton' ? 2.2 : 1.1;
          damageEnemy(state, e, spAttack * undeadBonus, e.type === 'skeleton', 0, 0);
        }
      }
      break;
    }
    case 'judgment_hammer': {
      guardianesAudio.playFireballBoom();
      state.effects.push({
        id: uid('fx'),
        kind: 'boss_slam',
        x: targetX,
        y: targetY,
        radius: 120,
        life: 0.5,
        maxLife: 0.5,
        color: '#f59e0b',
        team: 'ally',
      });
      for (const e of state.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - targetX, e.y - targetY) <= 125 + e.radius) {
          damageEnemy(state, e, spAttack * 2.4, true, 0, 0);
          e.stunTimer = Math.max(e.stunTimer, 2.0);
        }
      }
      state.screenShake = Math.max(state.screenShake, 7);
      break;
    }
    case 'divine_shield': {
      guardianesAudio.playHeal();
      hero.shieldTimer = 6.0;
      hero.shieldReduction = 0.85;
      hero.invulnTimer = 2.0;
      state.effects.push({
        id: uid('fx'),
        kind: 'divine_shield',
        x: hero.x,
        y: hero.y,
        radius: 190,
        life: 0.8,
        maxLife: 0.8,
        color: '#fde047',
        team: 'ally',
      });
      for (const a of state.allies) {
        a.shieldTimer = 6.5;
      }
      pushFloatingText(state, hero.x, hero.y - 36, '¡Escudo Divino!', '#fde047', 1.2);
      break;
    }

    // ASSASSIN
    case 'shadow_step': {
      guardianesAudio.playSwordSlash();
      spawnParticles(state, hero.x, hero.y, '#be123c', 14);
      const nearest = findNearestEnemy(state, targetX, targetY, 180);
      let bx = nearest ? nearest.x - nx * 28 : targetX;
      let by = nearest ? nearest.y - ny * 28 : targetY;
      if (isPointInRiver(state, bx, by, 10)) {
        bx = hero.x;
        by = hero.y;
      }
      hero.x = clamp(bx, 50, state.worldW - 50);
      hero.y = clamp(by, 50, state.worldH - 50);
      hero.invulnTimer = 0.45;
      spawnParticles(state, hero.x, hero.y, '#fb7185', 16);
      state.effects.push({
        id: uid('fx'),
        kind: 'whirlwind',
        x: hero.x,
        y: hero.y,
        radius: 76,
        life: 0.3,
        maxLife: 0.3,
        color: '#f43f5e',
        team: 'ally',
      });
      for (const e of state.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - hero.x, e.y - hero.y) <= 84 + e.radius) {
          damageEnemy(state, e, spAttack * 2.8, true, nx * 90, ny * 90);
        }
      }
      break;
    }
    case 'fan_of_daggers': {
      guardianesAudio.playBowShot();
      const count = 7;
      for (let i = 0; i < count; i++) {
        const spread = ((i - (count - 1) / 2) / (count - 1)) * 0.85;
        const a = angle + spread;
        state.projectiles.push({
          id: uid('pr'),
          team: 'ally',
          kind: 'dagger',
          x: hero.x + Math.cos(a) * 14,
          y: hero.y + Math.sin(a) * 14,
          vx: Math.cos(a) * 580,
          vy: Math.sin(a) * 580,
          damage: spAttack * 1.4,
          radius: 8,
          burnDps: spAttack * 0.35,
          life: 0.56,
          color: '#e879f9',
          trailColor: '#a855f7',
        });
      }
      break;
    }
    case 'lethal_frenzy': {
      guardianesAudio.playLevelUp();
      hero.frenzyTimer = 7.5;
      spawnParticles(state, hero.x, hero.y, '#fb7185', 18);
      pushFloatingText(state, hero.x, hero.y - 36, '¡Frenesí Letal!', '#fb7185', 1.2);
      break;
    }

    // DRUID
    case 'spirit_wolves': {
      guardianesAudio.playMagicCast();
      const specs = getSquadSpecs(save);
      for (let w = 0; w < 2; w++) {
        const wx = clamp(hero.x + (w === 0 ? 34 : -34), 60, state.worldW - 60);
        const wy = clamp(hero.y + (w === 0 ? -24 : 24), 60, state.worldH - 60);
        state.allies.push(createAllyUnit('spirit_wolf', wx, wy, specs, hero.level));
        spawnParticles(state, wx, wy, '#34d399', 12);
      }
      pushFloatingText(state, hero.x, hero.y - 34, '¡Lobos Invocados!', '#6ee7b7', 1.15);
      break;
    }
    case 'entangling_roots': {
      guardianesAudio.playMagicCast();
      state.effects.push({
        id: uid('fx'),
        kind: 'roots',
        x: targetX,
        y: targetY,
        radius: 122,
        life: 3.2,
        maxLife: 3.2,
        color: '#84cc16',
        team: 'ally',
        tickTimer: 0,
        damagePerTick: spAttack * 0.65,
      });
      for (const e of state.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - targetX, e.y - targetY) <= 125 + e.radius) {
          e.rootTimer = Math.max(e.rootTimer, 3.0);
        }
      }
      break;
    }
    case 'forest_golem': {
      guardianesAudio.playBossRoar();
      const specs = getSquadSpecs(save);
      const gx = clamp(hero.x + nx * 42, 60, state.worldW - 60);
      const gy = clamp(hero.y + ny * 42, 60, state.worldH - 60);
      state.allies.push(createAllyUnit('treant_golem', gx, gy, specs, hero.level));
      spawnParticles(state, gx, gy, '#10b981', 20);
      pushFloatingText(state, gx, gy - 36, '¡Golem del Bosque!', '#34d399', 1.2);
      state.screenShake = Math.max(state.screenShake, 5);
      break;
    }
  }

  return true;
}

// =========================================================================
// MAIN FIXED-TIMESTEP SIMULATION UPDATE
// =========================================================================

export interface MissionInputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  attackHeld: boolean;
  aimWorldX: number;
  aimWorldY: number;
}

export function updateMissionState(
  state: MissionRuntimeState,
  input: MissionInputState,
  dt: number,
  save: GuardianesSaveData,
  viewportW: number,
  viewportH: number
): void {
  if (state.status !== 'playing') return;

  state.timeSec += dt;
  if (state.screenShake > 0) state.screenShake = Math.max(0, state.screenShake - dt * 22);
  if (state.bannerAlert) {
    state.bannerAlert.timer -= dt;
    if (state.bannerAlert.timer <= 0) state.bannerAlert = null;
  }

  const hero = state.hero;

  // 1. Hero respawn or movement + combat
  if (hero.respawnTimer > 0) {
    hero.respawnTimer -= dt;
    if (hero.respawnTimer <= 0) {
      hero.hp = hero.maxHp;
      hero.mana = hero.maxMana;
      hero.x = state.fortress.x + 115;
      hero.y = state.fortress.y;
      hero.invulnTimer = 2.0;
      pushFloatingText(state, hero.x, hero.y - 34, '¡Héroe Recuperado!', '#4ade80', 1.2);
      guardianesAudio.playHeal();
    }
  } else {
    // Timers & mana regen
    hero.mana = Math.min(hero.maxMana, hero.mana + hero.manaRegen * dt);
    if (hero.attackCd > 0) hero.attackCd = Math.max(0, hero.attackCd - dt);
    if (hero.attackAnim > 0) hero.attackAnim = Math.max(0, hero.attackAnim - dt);
    if (hero.hitFlash > 0) hero.hitFlash = Math.max(0, hero.hitFlash - dt);
    if (hero.shieldTimer > 0) hero.shieldTimer = Math.max(0, hero.shieldTimer - dt);
    if (hero.frenzyTimer > 0) hero.frenzyTimer = Math.max(0, hero.frenzyTimer - dt);
    if (hero.invulnTimer > 0) hero.invulnTimer = Math.max(0, hero.invulnTimer - dt);
    for (let i = 0; i < 3; i++) {
      if (hero.abilityCooldowns[i] > 0) {
        hero.abilityCooldowns[i] = Math.max(0, hero.abilityCooldowns[i] - dt);
      }
    }

    // Castle sanctuary gentle HP regeneration
    if (Math.hypot(hero.x - state.fortress.x, hero.y - state.fortress.y) < 185) {
      hero.hp = Math.min(hero.maxHp, hero.hp + hero.maxHp * 0.08 * dt);
    }

    // Movement vector (dash or WASD/Arrows)
    if (hero.dashTimer > 0) {
      hero.dashTimer -= dt;
      moveEntityWithCollisions(state, hero, hero.dashVx * dt, hero.dashVy * dt, false);
    } else {
      let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
      if (mx !== 0 || my !== 0) {
        const mLen = Math.hypot(mx, my);
        mx /= mLen;
        my /= mLen;
        const spd = hero.speed * (hero.frenzyTimer > 0 ? 1.35 : 1);
        hero.vx = mx * spd;
        hero.vy = my * spd;
        moveEntityWithCollisions(state, hero, hero.vx * dt, hero.vy * dt, false);
        hero.walkCycle += dt * 11;
        if (hero.attackAnim <= 0) {
          hero.facingX = mx;
          hero.facingY = my;
        }
      } else {
        hero.vx = 0;
        hero.vy = 0;
      }
    }

    // Continuous basic attack when holding mouse/space
    if (input.attackHeld && hero.attackCd <= 0) {
      triggerHeroBasicAttack(state, input.aimWorldX, input.aimWorldY);
    }
  }

  // 2. Smooth Camera Follow clamped to world bounds
  const desiredCamX = clamp(hero.x - viewportW * 0.5, 0, Math.max(0, state.worldW - viewportW));
  const desiredCamY = clamp(hero.y - viewportH * 0.5, 0, Math.max(0, state.worldH - viewportH));
  const camLerp = Math.min(1, dt * 7.5);
  state.camera.x += (desiredCamX - state.camera.x) * camLerp;
  state.camera.y += (desiredCamY - state.camera.y) * camLerp;

  // Rebuild SpatialHashGrid once per tick for fast camp, cage, AI & projectile queries
  guardianEnemyGrid.clear();
  for (let i = 0; i < state.enemies.length; i++) {
    const e = state.enemies[i];
    if (e.hp > 0) guardianEnemyGrid.insert(e);
  }

  // 3. Camps Capture & Periodic Reinforcements
  let allCampsCaptured = true;
  for (const camp of state.camps) {
    camp.bannerWave += dt * 4;
    if (camp.captured) continue;
    allCampsCaptured = false;

    const defRange = camp.radius + 70;
    const defRangeSq = defRange * defRange;
    const nearEnemies = guardianEnemyGrid.queryRadius(camp.x, camp.y, defRange);
    let defendersAlive = 0;
    for (let k = 0; k < nearEnemies.length; k++) {
      const e = nearEnemies[k];
      if (e.hp > 0) {
        const dx = e.x - camp.x;
        const dy = e.y - camp.y;
        if (dx * dx + dy * dy < defRangeSq) defendersAlive++;
      }
    }

    const allyRange = camp.radius + 25;
    const allyRangeSq = allyRange * allyRange;
    const hdx = hero.x - camp.x;
    const hdy = hero.y - camp.y;
    const heroNear = hero.respawnTimer <= 0 && hdx * hdx + hdy * hdy <= allyRangeSq;
    let alliesNear = 0;
    for (let k = 0; k < state.allies.length; k++) {
      const a = state.allies[k];
      const adx = a.x - camp.x;
      const ady = a.y - camp.y;
      if (adx * adx + ady * ady <= allyRangeSq) alliesNear++;
    }

    if ((heroNear || alliesNear > 0) && defendersAlive === 0) {
      camp.captureProgress = Math.min(100, camp.captureProgress + (36 + alliesNear * 12) * dt);
      if (camp.captureProgress >= 100) {
        camp.captured = true;
        const bonusGold = 75 + state.mission.index * 15;
        state.gold += bonusGold;
        state.goldEarned += bonusGold;
        grantHeroXp(state, 55);
        spawnParticles(state, camp.x, camp.y, '#38bdf8', 24);
        state.effects.push({
          id: uid('fx'),
          kind: 'capture_burst',
          x: camp.x,
          y: camp.y,
          radius: camp.radius + 25,
          life: 0.85,
          maxLife: 0.85,
          color: '#38bdf8',
          team: 'ally',
        });
        pushFloatingText(state, camp.x, camp.y - 42, `¡${camp.name} Capturado! +${bonusGold} Oro`, '#7dd3fc', 1.25);
        state.bannerAlert = {
          text: `¡${camp.name} liberado! Refuerzos enemigos detenidos.`,
          color: '#38bdf8',
          timer: 3.4,
        };
        guardianesAudio.playCampCapture();
      }
    } else if (defendersAlive > 0 && camp.captureProgress > 0) {
      camp.captureProgress = Math.max(0, camp.captureProgress - 12 * dt);
    }

    // Spawn occasional reinforcement if enemy count isn't crowded
    camp.spawnTimer -= dt;
    if (camp.spawnTimer <= 0) {
      camp.spawnTimer = Math.max(14, 24 - state.mission.index * 0.7);
      if (state.enemies.length < 28 && defendersAlive < 4) {
        const et = state.mission.enemyTypes[Math.floor(Math.random() * state.mission.enemyTypes.length)];
        const e = createEnemyUnit(
          et,
          camp.x + (Math.random() - 0.5) * 60,
          camp.y + (Math.random() - 0.5) * 60,
          1 + state.mission.index * 0.14,
          camp.id
        );
        state.enemies.push(e);
      }
    }
  }

  // 4. Villager Cages Rescue
  for (const cage of state.villagers) {
    if (cage.rescued) {
      if (cage.cheerTimer > 0) cage.cheerTimer -= dt;
      continue;
    }
    const nearCageEnemies = guardianEnemyGrid.queryRadius(cage.x, cage.y, 95);
    let guards = 0;
    for (let k = 0; k < nearCageEnemies.length; k++) {
      const e = nearCageEnemies[k];
      if (e.hp > 0) {
        const dx = e.x - cage.x;
        const dy = e.y - cage.y;
        if (dx * dx + dy * dy < 9025) guards++;
      }
    }
    const cdx = hero.x - cage.x;
    const cdy = hero.y - cage.y;
    const heroNear = hero.respawnTimer <= 0 && cdx * cdx + cdy * cdy <= 5184;
    let allyNear = false;
    for (let k = 0; k < state.allies.length; k++) {
      const a = state.allies[k];
      const adx = a.x - cage.x;
      const ady = a.y - cage.y;
      if (adx * adx + ady * ady <= 5184) {
        allyNear = true;
        break;
      }
    }
    if ((heroNear || allyNear) && guards === 0) {
      cage.rescueProgress = Math.min(100, cage.rescueProgress + 62 * dt);
      if (cage.rescueProgress >= 100) {
        cage.rescued = true;
        cage.cheerTimer = 4.0;
        const goldBonus = 50 + state.mission.index * 10;
        state.gold += goldBonus;
        state.goldEarned += goldBonus;
        hero.hp = Math.min(hero.maxHp, hero.hp + Math.round(hero.maxHp * 0.25));
        grantHeroXp(state, 40);
        // Rescued villager rallies a free militia footman if room!
        const specs = getSquadSpecs(save);
        state.allies.push(createAllyUnit('footman', cage.x + 18, cage.y + 10, specs, hero.level));
        spawnParticles(state, cage.x, cage.y, '#4ade80', 18);
        pushFloatingText(state, cage.x, cage.y - 36, `¡Aldeano Rescatado! +${goldBonus} Oro`, '#4ade80', 1.2);
        guardianesAudio.playCampCapture();
      }
    }
  }

  // 5. Hidden Treasure Chests
  for (const chest of state.chests) {
    if (chest.opened) {
      chest.openAnim = Math.min(1, chest.openAnim + dt * 3);
      continue;
    }
    const heroNear = hero.respawnTimer <= 0 && Math.hypot(hero.x - chest.x, hero.y - chest.y) <= 58;
    if (heroNear) {
      chest.opened = true;
      state.gold += chest.goldAmount;
      state.goldEarned += chest.goldAmount;
      grantHeroXp(state, 35);
      spawnParticles(state, chest.x, chest.y, '#fde047', 22);
      pushFloatingText(state, chest.x, chest.y - 30, `+${chest.goldAmount} Oro`, '#fde047', 1.2);
      guardianesAudio.playCoin();

      if (chest.hasEquipment) {
        const pool = EQUIPMENT_CATALOG.filter((it) =>
          state.mission.index < 3
            ? it.rarity === 'common' || it.rarity === 'rare'
            : state.mission.index < 7
            ? it.rarity === 'rare' || it.rarity === 'epic'
            : it.rarity === 'epic' || it.rarity === 'legendary'
        );
        const drop = pool[Math.floor(Math.random() * pool.length)];
        if (drop) {
          state.lootEquipmentIds.push(drop.id);
          pushFloatingText(state, chest.x, chest.y - 52, `¡Botín: ${drop.name}!`, '#c084fc', 1.15);
        }
      }
    }
  }

  // 6. Enemy Assault Waves
  if (state.waveNumber < state.totalWaves && !allCampsCaptured) {
    state.nextWaveTimer -= dt;
    if (state.nextWaveTimer <= 0) {
      state.waveNumber++;
      state.nextWaveTimer = 34;
      const waveSize = 3 + state.waveNumber + Math.floor(state.mission.index * 0.4);
      const scaleMul = 1 + state.mission.index * 0.14;
      const activeCamps = state.camps.filter((c) => !c.captured);
      const origin = activeCamps.length > 0
        ? activeCamps[state.waveNumber % activeCamps.length]
        : state.bossArena;
      for (let i = 0; i < waveSize; i++) {
        const et = state.mission.enemyTypes[Math.floor(Math.random() * state.mission.enemyTypes.length)];
        state.enemies.push(
          createEnemyUnit(
            et,
            origin.x + (Math.random() - 0.5) * 90,
            origin.y + (Math.random() - 0.5) * 90,
            scaleMul,
            undefined,
            true
          )
        );
      }
      state.bannerAlert = {
        text: `¡Oleada Enemiga ${state.waveNumber}/${state.totalWaves} en camino hacia la Fortaleza!`,
        color: '#fb923c',
        timer: 3.8,
      };
      guardianesAudio.playBossRoar();
    }
  }

  // 7. Allied Squad AI (timed for real PerformanceMonitor AI telemetry)
  const aiStartMs = performance.now();
  for (let i = state.allies.length - 1; i >= 0; i--) {
    const a = state.allies[i];
    if (a.attackCd > 0) a.attackCd = Math.max(0, a.attackCd - dt);
    if (a.attackAnim > 0) a.attackAnim = Math.max(0, a.attackAnim - dt);
    if (a.hitFlash > 0) a.hitFlash = Math.max(0, a.hitFlash - dt);
    if (a.shieldTimer > 0) a.shieldTimer = Math.max(0, a.shieldTimer - dt);
    if (a.lifeTimer !== undefined) {
      a.lifeTimer -= dt;
      if (a.lifeTimer <= 0) {
        spawnParticles(state, a.x, a.y, '#34d399', 8);
        swapRemove(state.allies, i);
        continue;
      }
    }

    // Castle sanctuary heal
    if (Math.hypot(a.x - state.fortress.x, a.y - state.fortress.y) < 185) {
      a.hp = Math.min(a.maxHp, a.hp + a.maxHp * 0.06 * dt);
    }

    const searchRadius = state.squadStance === 'attack' ? 680 : state.squadStance === 'defend' ? 270 : 320;
    const anchorX =
      state.squadStance === 'defend'
        ? state.rallyPoint.x
        : state.squadStance === 'attack'
        ? state.bossArena.x
        : hero.x;
    const anchorY =
      state.squadStance === 'defend'
        ? state.rallyPoint.y
        : state.squadStance === 'attack'
        ? state.bossArena.y
        : hero.y;

    const target = findNearestEnemy(state, a.x, a.y, searchRadius);
    if (target) {
      const dx = target.x - a.x;
      const dy = target.y - a.y;
      const d = Math.hypot(dx, dy);
      a.facingX = dx >= 0 ? 1 : -1;
      if (d <= a.range + target.radius + 6) {
        if (a.attackCd <= 0) {
          a.attackCd = a.attackCooldownBase;
          a.attackAnim = 0.24;
          if (a.ranged) {
            const nx = dx / Math.max(1, d);
            const ny = dy / Math.max(1, d);
            state.projectiles.push({
              id: uid('pr'),
              team: 'ally',
              kind: 'arrow',
              x: a.x + nx * 12,
              y: a.y + ny * 12 - 5,
              vx: nx * 500,
              vy: ny * 500,
              damage: a.attack,
              radius: 6,
              life: 0.65,
              color: '#fef08a',
              trailColor: '#38bdf8',
            });
          } else {
            damageEnemy(state, target, a.attack, false, (dx / Math.max(1, d)) * 45, (dy / Math.max(1, d)) * 45);
          }
        }
      } else {
        steerToward(state, a, target.x, target.y, a.speed, dt, false);
      }
    } else {
      // Formation around anchor (hero / rally / advance toward uncaptured camp)
      let goalX = anchorX;
      let goalY = anchorY;
      if (state.squadStance === 'attack') {
        const nextCamp = state.camps.find((c) => !c.captured);
        if (nextCamp) {
          goalX = nextCamp.x;
          goalY = nextCamp.y;
        }
      } else {
        const formAng = (i * 2.39996) % (Math.PI * 2);
        const formRad = 44 + (i % 3) * 18;
        goalX = anchorX + Math.cos(formAng) * formRad;
        goalY = anchorY + Math.sin(formAng) * formRad;
      }
      if (Math.hypot(goalX - a.x, goalY - a.y) > 22) {
        steerToward(state, a, goalX, goalY, a.speed, dt, false);
      }
    }
  }

  // 8. Enemy & Boss AI
  let bossAlive = false;
  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const e = state.enemies[i];
    if (e.hp <= 0) {
      swapRemove(state.enemies, i);
      continue;
    }
    if (e.type === 'boss') bossAlive = true;

    if (e.attackCd > 0) e.attackCd = Math.max(0, e.attackCd - dt);
    if (e.attackAnim > 0) e.attackAnim = Math.max(0, e.attackAnim - dt);
    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
    if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);
    if (e.stunTimer > 0) e.stunTimer = Math.max(0, e.stunTimer - dt);
    if (e.rootTimer > 0) e.rootTimer = Math.max(0, e.rootTimer - dt);
    if (e.burnTimer > 0) {
      e.burnTimer -= dt;
      e.hp -= e.burnDps * dt;
      if (Math.random() < 0.18) spawnParticles(state, e.x, e.y - 8, '#f97316', 1);
      if (e.hp <= 0) {
        onEnemyKilled(state, e);
        swapRemove(state.enemies, i);
        continue;
      }
    }
    if (e.regenPerSec > 0 && e.hp < e.maxHp) {
      e.hp = Math.min(e.maxHp, e.hp + e.regenPerSec * dt);
    }

    if (e.stunTimer > 0) continue;

    // Boss special telegraphed ability handling
    if (e.type === 'boss' && e.bossDef) {
      if (!e.awakened && (allCampsCaptured || Math.hypot(hero.x - e.x, hero.y - e.y) < 420)) {
        e.awakened = true;
        state.bannerAlert = {
          text: `¡${e.bossDef.name} — ${e.bossDef.title} entra en combate!`,
          color: '#f87171',
          timer: 4.2,
        };
        guardianesAudio.playBossRoar();
      }
      if (e.awakened) {
        if (e.telegraphTimer > 0) {
          e.telegraphTimer -= dt;
          if (e.telegraphTimer <= 0) {
            executeBossSpecialImpact(state, e);
          }
          continue;
        }
        e.specialCd -= dt;
        if (e.specialCd <= 0 && hero.respawnTimer <= 0 && Math.hypot(hero.x - e.x, hero.y - e.y) < 360) {
          e.specialCd = e.bossDef.specialCooldown;
          e.telegraphTimer = 1.05;
          e.telegraphX = hero.x;
          e.telegraphY = hero.y;
          e.telegraphRadius = e.bossDef.specialType === 'void_cataclysm' ? 155 : 128;
          pushFloatingText(state, e.x, e.y - 48, '¡ATAQUE DE JEFE!', '#f87171', 1.25);
          guardianesAudio.playBossRoar();
          continue;
        }
      }
    }

    // Find best ally target (hero, squad unit, or fortress for wave attackers)
    const aggroR = e.isWaveUnit ? 420 : e.type === 'boss' && e.awakened ? 520 : 320;
    let targetX = e.homeX;
    let targetY = e.homeY;
    let targetKind: 'none' | 'hero' | 'ally' | 'fortress' = 'none';
    let targetAlly: AllyUnit | null = null;
    let targetRadius = 20;
    let bestD = aggroR;

    if (hero.respawnTimer <= 0) {
      const dh = Math.hypot(hero.x - e.x, hero.y - e.y);
      if (dh < bestD) {
        bestD = dh;
        targetX = hero.x;
        targetY = hero.y;
        targetKind = 'hero';
        targetRadius = hero.radius;
      }
    }
    for (const a of state.allies) {
      const da = Math.hypot(a.x - e.x, a.y - e.y);
      if (da < bestD) {
        bestD = da;
        targetX = a.x;
        targetY = a.y;
        targetKind = 'ally';
        targetAlly = a;
        targetRadius = a.radius;
      }
    }

    if (targetKind === 'none' && e.isWaveUnit) {
      targetKind = 'fortress';
      targetX = state.fortress.x + 50;
      targetY = state.fortress.y;
      targetRadius = 62;
      bestD = Math.hypot(targetX - e.x, targetY - e.y);
    }

    if (targetKind !== 'none') {
      const dx = targetX - e.x;
      const dy = targetY - e.y;
      e.facingX = dx >= 0 ? 1 : -1;
      if (bestD <= e.range + targetRadius + 6) {
        if (e.attackCd <= 0) {
          e.attackCd = e.attackCooldownBase * (e.slowTimer > 0 ? 1.45 : 1);
          e.attackAnim = 0.25;
          if (e.ranged) {
            const nx = dx / Math.max(1, bestD);
            const ny = dy / Math.max(1, bestD);
            const pKind =
              e.type === 'dragon' || e.bossDef?.specialType === 'dragon_inferno'
                ? 'dragon_fire'
                : e.type === 'wizard' || e.type === 'boss'
                ? 'dark_orb'
                : 'dark_arrow';
            state.projectiles.push({
              id: uid('epr'),
              team: 'enemy',
              kind: pKind,
              x: e.x + nx * 16,
              y: e.y + ny * 16 - 4,
              vx: nx * (pKind === 'dragon_fire' ? 350 : 390),
              vy: ny * (pKind === 'dragon_fire' ? 350 : 390),
              damage: e.attack,
              radius: pKind === 'dragon_fire' ? 12 : 7,
              aoeRadius: pKind === 'dragon_fire' ? 52 : undefined,
              life: 0.9,
              color: pKind === 'dragon_fire' ? '#f97316' : pKind === 'dark_orb' ? '#e879f9' : '#a855f7',
              trailColor: pKind === 'dragon_fire' ? '#fde047' : '#581c87',
            });
          } else {
            if (targetKind === 'hero') {
              damageHero(state, e.attack);
            } else if (targetKind === 'ally' && targetAlly) {
              damageAlly(state, targetAlly, e.attack);
            } else if (targetKind === 'fortress') {
              damageFortress(state, e.attack);
            }
          }
        }
      } else if (e.rootTimer <= 0) {
        const moveSpd = e.speed * (e.slowTimer > 0 ? 0.5 : 1);
        steerToward(state, e, targetX, targetY, moveSpd, dt, e.flying);
      }
    } else if (e.rootTimer <= 0 && Math.hypot(e.homeX - e.x, e.homeY - e.y) > 28) {
      steerToward(state, e, e.homeX, e.homeY, e.speed * 0.7, dt, e.flying);
    }
  }

  PerformanceMonitor.recordAiTime(performance.now() - aiStartMs);

  // 9. Projectiles Update & Collisions (SpatialHashGrid accelerated)
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0 || p.x < 0 || p.x > state.worldW || p.y < 0 || p.y > state.worldH) {
      swapRemove(state.projectiles, i);
      continue;
    }

    if (p.team === 'ally') {
      let remove = false;
      const nearby = guardianEnemyGrid.queryRadius(p.x, p.y, p.radius + 44);
      for (let k = 0; k < nearby.length; k++) {
        const e = nearby[k];
        if (e.hp <= 0) continue;
        if (p.hitIds?.has(e.id)) continue;
        const rSum = e.radius + p.radius;
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        if (dx * dx + dy * dy <= rSum * rSum) {
          if (p.aoeRadius) {
            guardianesAudio.playFireballBoom();
            state.effects.push({
              id: uid('fx'),
              kind: 'fire_ring',
              x: p.x,
              y: p.y,
              radius: p.aoeRadius,
              life: 0.42,
              maxLife: 0.42,
              color: p.color,
              team: 'ally',
            });
            const aoeTargets = guardianEnemyGrid.queryRadius(p.x, p.y, p.aoeRadius + 44);
            for (let m = 0; m < aoeTargets.length; m++) {
              const oe = aoeTargets[m];
              if (oe.hp > 0) {
                const ar = p.aoeRadius + oe.radius;
                const adx = oe.x - p.x;
                const ady = oe.y - p.y;
                if (adx * adx + ady * ady <= ar * ar) {
                  damageEnemy(state, oe, p.damage, p.kind === 'fireball', 0, 0);
                  if (p.burnDps) {
                    oe.burnTimer = Math.max(oe.burnTimer, 3.0);
                    oe.burnDps = Math.max(oe.burnDps, p.burnDps);
                  }
                }
              }
            }
            spawnParticles(state, p.x, p.y, p.color, 14);
            remove = true;
            break;
          } else {
            damageEnemy(state, e, p.damage, p.kind === 'pierce_arrow', p.vx * 0.08, p.vy * 0.08);
            if (p.burnDps) {
              e.burnTimer = Math.max(e.burnTimer, 2.5);
              e.burnDps = Math.max(e.burnDps, p.burnDps);
            }
            if (p.pierceLeft && p.pierceLeft > 0) {
              p.pierceLeft--;
              p.hitIds?.add(e.id);
            } else {
              remove = true;
              break;
            }
          }
        }
      }
      if (remove) swapRemove(state.projectiles, i);
    } else {
      // Enemy projectile hits hero, allies, or fortress
      let hit = false;
      const hSum = hero.radius + p.radius;
      const hdx = hero.x - p.x;
      const hdy = hero.y - p.y;
      if (hero.respawnTimer <= 0 && hdx * hdx + hdy * hdy <= hSum * hSum) {
        damageHero(state, p.damage);
        hit = true;
      }
      if (!hit) {
        for (let k = 0; k < state.allies.length; k++) {
          const a = state.allies[k];
          const aSum = a.radius + p.radius;
          const adx = a.x - p.x;
          const ady = a.y - p.y;
          if (adx * adx + ady * ady <= aSum * aSum) {
            damageAlly(state, a, p.damage);
            hit = true;
            break;
          }
        }
      }
      if (!hit) {
        const fSum = 68 + p.radius;
        const fdx = state.fortress.x - p.x;
        const fdy = state.fortress.y - p.y;
        if (fdx * fdx + fdy * fdy <= fSum * fSum) {
          damageFortress(state, p.damage);
          hit = true;
        }
      }
      if (hit) {
        spawnParticles(state, p.x, p.y, p.color, 7);
        swapRemove(state.projectiles, i);
      }
    }
  }

  // 10. Persistent Spell Effects (Arrow Rain, Meteor Drop, Traps, Roots)
  for (let i = state.effects.length - 1; i >= 0; i--) {
    const fx = state.effects[i];
    fx.life -= dt;

    if (fx.kind === 'arrow_rain' || fx.kind === 'roots') {
      fx.tickTimer = (fx.tickTimer ?? 0) - dt;
      if (fx.tickTimer <= 0) {
        fx.tickTimer = fx.kind === 'arrow_rain' ? 0.34 : 0.65;
        for (const e of state.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - fx.x, e.y - fx.y) <= fx.radius + e.radius) {
            damageEnemy(state, e, fx.damagePerTick ?? 20, false, 0, 0);
            if (fx.kind === 'roots') e.rootTimer = Math.max(e.rootTimer, 1.0);
          }
        }
      }
    } else if (fx.kind === 'meteor' && !fx.triggered && fx.life <= 0.24) {
      fx.triggered = true;
      guardianesAudio.playFireballBoom();
      state.screenShake = Math.max(state.screenShake, 8);
      spawnParticles(state, fx.x, fx.y, '#f97316', 22);
      for (const e of state.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - fx.x, e.y - fx.y) <= fx.radius + e.radius) {
          damageEnemy(state, e, fx.damagePerTick ?? 60, true, 0, 0);
          e.burnTimer = Math.max(e.burnTimer, 3.0);
          e.burnDps = Math.max(e.burnDps, 12);
        }
      }
    } else if (fx.kind === 'trap' && !fx.triggered) {
      const stepped = state.enemies.find((e) => e.hp > 0 && Math.hypot(e.x - fx.x, e.y - fx.y) <= 44 + e.radius);
      if (stepped) {
        fx.triggered = true;
        fx.life = 0.35;
        guardianesAudio.playFrostNova();
        spawnParticles(state, fx.x, fx.y, '#67e8f9', 18);
        for (const e of state.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - fx.x, e.y - fx.y) <= fx.radius + e.radius) {
            damageEnemy(state, e, fx.damagePerTick ?? 35, true, 0, 0);
            e.slowTimer = Math.max(e.slowTimer, fx.slowSec ?? 3.5);
          }
        }
      }
    }

    if (fx.life <= 0) swapRemove(state.effects, i);
  }

  // 11. Loot Drops Pickup & Physics
  for (let i = state.loots.length - 1; i >= 0; i--) {
    const l = state.loots[i];
    l.life -= dt;
    l.bobPhase += dt * 5;
    l.x += l.vx * dt;
    l.y += l.vy * dt;
    l.vx *= 0.88;
    l.vy *= 0.88;

    if (hero.respawnTimer <= 0) {
      const dx = hero.x - l.x;
      const dy = hero.y - l.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < 11025) {
        const d = Math.sqrt(dSq);
        // Magnetic pull toward hero
        l.x += (dx / Math.max(1, d)) * 280 * dt;
        l.y += (dy / Math.max(1, d)) * 280 * dt;
      }
      if (dSq < 900) {
        if (l.kind === 'gold') {
          state.gold += l.value;
          state.goldEarned += l.value;
          pushFloatingText(state, l.x, l.y - 16, `+${l.value} Oro`, '#fde047', 0.95);
          guardianesAudio.playCoin();
        } else if (l.kind === 'potion_hp') {
          const heal = Math.round(hero.maxHp * 0.28);
          hero.hp = Math.min(hero.maxHp, hero.hp + heal);
          pushFloatingText(state, l.x, l.y - 16, `+${heal} HP`, '#4ade80', 1.0);
          guardianesAudio.playHeal();
        } else if (l.kind === 'potion_mana') {
          const mp = Math.round(hero.maxMana * 0.35);
          hero.mana = Math.min(hero.maxMana, hero.mana + mp);
          pushFloatingText(state, l.x, l.y - 16, `+${mp} Maná`, '#60a5fa', 1.0);
          guardianesAudio.playMagicCast();
        }
        swapRemove(state.loots, i);
        continue;
      }
    }
    if (l.life <= 0) swapRemove(state.loots, i);
  }

  // 12. Floating Texts & Particles
  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const ft = state.floatingTexts[i];
    ft.life -= dt;
    ft.y += ft.vy * dt;
    if (ft.life <= 0) swapRemove(state.floatingTexts, i);
  }
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.gravity) pt.vy += pt.gravity * dt;
    if (pt.life <= 0) swapRemove(state.particles, i);
  }

  // 13. Clean up dead allies
  for (let i = state.allies.length - 1; i >= 0; i--) {
    if (state.allies[i].hp <= 0) {
      spawnParticles(state, state.allies[i].x, state.allies[i].y, '#94a3b8', 8);
      swapRemove(state.allies, i);
    }
  }

  // 14. Victory & Defeat Check
  if (state.fortress.hp <= 0) {
    state.status = 'defeat';
    guardianesAudio.playDefeat();
    return;
  }

  if (!bossAlive && allCampsCaptured) {
    state.status = 'victory';
    const rescuedAll = state.villagers.every((v) => v.rescued);
    const fortressRatio = state.fortress.hp / state.fortress.maxHp;
    state.starsEarned = 1 + (fortressRatio >= 0.7 ? 1 : 0) + (rescuedAll ? 1 : 0);
    guardianesAudio.playVictory();
  }
}

// =========================================================================
// INTERNAL COMBAT & MOVEMENT HELPERS
// =========================================================================

function executeBossSpecialImpact(state: MissionRuntimeState, boss: EnemyEntity): void {
  const bd = boss.bossDef;
  if (!bd) return;
  guardianesAudio.playFireballBoom();
  state.screenShake = Math.max(state.screenShake, 11);

  state.effects.push({
    id: uid('fx'),
    kind: 'boss_slam',
    x: boss.telegraphX,
    y: boss.telegraphY,
    radius: boss.telegraphRadius,
    life: 0.55,
    maxLife: 0.55,
    color: bd.accentColor,
    team: 'enemy',
  });
  spawnParticles(state, boss.telegraphX, boss.telegraphY, bd.accentColor, 26);

  const dmg = Math.round(boss.attack * 1.45);
  if (
    state.hero.respawnTimer <= 0 &&
    Math.hypot(state.hero.x - boss.telegraphX, state.hero.y - boss.telegraphY) <=
      boss.telegraphRadius + state.hero.radius
  ) {
    damageHero(state, dmg);
  }
  for (const a of state.allies) {
    if (Math.hypot(a.x - boss.telegraphX, a.y - boss.telegraphY) <= boss.telegraphRadius + a.radius) {
      damageAlly(state, a, dmg);
    }
  }

  // Boss summons 2 minions if room
  if (state.enemies.length < 20) {
    const minionType: Exclude<EnemyTypeId, 'boss'> =
      bd.specialType === 'necro_nova'
        ? 'skeleton'
        : bd.specialType === 'dragon_inferno'
        ? 'orc'
        : 'goblin';
    for (let m = 0; m < 2; m++) {
      state.enemies.push(
        createEnemyUnit(
          minionType,
          boss.x + (m === 0 ? -52 : 52),
          boss.y + (m === 0 ? -36 : 36),
          1 + state.mission.index * 0.1
        )
      );
    }
  }
}

function moveEntityWithCollisions(
  state: MissionRuntimeState,
  ent: { x: number; y: number; radius: number },
  dx: number,
  dy: number,
  flying: boolean
): void {
  const tryX = clamp(ent.x + dx, 45, state.worldW - 45);
  const tryY = clamp(ent.y + dy, 45, state.worldH - 45);

  if (flying) {
    ent.x = tryX;
    ent.y = tryY;
    return;
  }

  // Test X axis independently for smooth sliding along river banks & trees
  if (!collidesWorld(state, tryX, ent.y, ent.radius)) {
    ent.x = tryX;
  }
  if (!collidesWorld(state, ent.x, tryY, ent.radius)) {
    ent.y = tryY;
  }
}

function collidesWorld(state: MissionRuntimeState, x: number, y: number, radius: number): boolean {
  if (isPointInRiver(state, x, y, radius * 0.55)) return true;
  for (let i = 0; i < state.props.length; i++) {
    const pr = state.props[i];
    if (pr.solidRadius <= 0) continue;
    const minD = pr.solidRadius + radius * 0.72;
    const dx = x - pr.x;
    const dy = y - pr.y;
    if (dx * dx + dy * dy < minD * minD) return true;
  }
  return false;
}

function steerToward(
  state: MissionRuntimeState,
  ent: { x: number; y: number; radius: number; facingX: number; walkCycle: number },
  tx: number,
  ty: number,
  speed: number,
  dt: number,
  flying: boolean
): void {
  let goalX = tx;
  let goalY = ty;

  // Smart bridge routing when target is on the opposite bank of the river!
  if (!flying) {
    const entBank = ent.x - getRiverCenterX(state.riverX, ent.y);
    const tgtBank = tx - getRiverCenterX(state.riverX, ty);
    if ((entBank < -state.riverWidth * 0.4 && tgtBank > state.riverWidth * 0.4) ||
        (entBank > state.riverWidth * 0.4 && tgtBank < -state.riverWidth * 0.4)) {
      let bestBridge = state.bridges[0];
      let bestScore = Infinity;
      for (const b of state.bridges) {
        const bx = b.x + b.w * 0.5;
        const by = b.y + b.h * 0.5;
        const score = Math.hypot(ent.x - bx, ent.y - by) + Math.hypot(tx - bx, ty - by);
        if (score < bestScore) {
          bestScore = score;
          bestBridge = b;
        }
      }
      const bx = bestBridge.x + bestBridge.w * 0.5;
      const by = bestBridge.y + bestBridge.h * 0.5;
      if (!isPointOnBridge(ent.x, ent.y, state.bridges, 12)) {
        goalX = bx;
        goalY = by;
      }
    }
  }

  const dx = goalX - ent.x;
  const dy = goalY - ent.y;
  const d = Math.hypot(dx, dy);
  if (d < 1) return;
  const nx = dx / d;
  const ny = dy / d;
  ent.facingX = nx >= 0 ? 1 : -1;
  ent.walkCycle += dt * 9;
  moveEntityWithCollisions(state, ent, nx * speed * dt, ny * speed * dt, flying);
}

function findNearestEnemy(
  state: MissionRuntimeState,
  x: number,
  y: number,
  maxDist: number
): EnemyEntity | null {
  let best: EnemyEntity | null = null;
  let bestDSq = maxDist * maxDist;
  const candidates =
    maxDist <= 420 ? guardianEnemyGrid.queryRadius(x, y, maxDist) : state.enemies;
  for (let i = 0; i < candidates.length; i++) {
    const e = candidates[i];
    if (e.hp <= 0) continue;
    const dx = e.x - x;
    const dy = e.y - y;
    const dSq = dx * dx + dy * dy;
    if (dSq < bestDSq) {
      bestDSq = dSq;
      best = e;
    }
  }
  return best;
}

function damageEnemy(
  state: MissionRuntimeState,
  enemy: EnemyEntity,
  rawDamage: number,
  isCrit: boolean,
  kbX: number,
  kbY: number
): void {
  if (enemy.hp <= 0) return;
  const mitigated = Math.max(4, Math.round(rawDamage - enemy.armor * 0.45));
  enemy.hp -= mitigated;
  enemy.hitFlash = 0.16;
  if (enemy.type === 'boss') enemy.awakened = true;

  if (enemy.type !== 'boss' && (kbX !== 0 || kbY !== 0)) {
    moveEntityWithCollisions(state, enemy, kbX * 0.12, kbY * 0.12, enemy.flying);
  }

  pushFloatingText(
    state,
    enemy.x + (Math.random() - 0.5) * 18,
    enemy.y - enemy.radius - 8,
    isCrit ? `-${mitigated}!` : `-${mitigated}`,
    isCrit ? '#fde047' : '#ffffff',
    isCrit ? 1.28 : 0.98,
    isCrit
  );
  spawnParticles(state, enemy.x, enemy.y - 6, isCrit ? '#fde047' : '#ef4444', isCrit ? 9 : 4);
  guardianesAudio.playHit(isCrit);

  if (enemy.hp <= 0) {
    onEnemyKilled(state, enemy);
  }
}

function onEnemyKilled(state: MissionRuntimeState, enemy: EnemyEntity): void {
  state.enemiesKilled++;
  grantHeroXp(state, enemy.xpReward);
  spawnParticles(state, enemy.x, enemy.y, enemy.type === 'boss' ? '#fde047' : '#f97316', enemy.type === 'boss' ? 35 : 12);

  // Drop collectible gold coin + chance for health/mana potion
  state.loots.push({
    id: uid('loot'),
    kind: 'gold',
    x: enemy.x,
    y: enemy.y,
    vx: (Math.random() - 0.5) * 90,
    vy: (Math.random() - 0.5) * 90,
    value: enemy.goldReward,
    life: 24,
    bobPhase: Math.random() * 6,
  });

  if (Math.random() < 0.22 || enemy.type === 'boss') {
    state.loots.push({
      id: uid('loot'),
      kind: Math.random() < 0.65 ? 'potion_hp' : 'potion_mana',
      x: enemy.x + 12,
      y: enemy.y - 8,
      vx: (Math.random() - 0.5) * 80,
      vy: (Math.random() - 0.5) * 80,
      value: 1,
      life: 24,
      bobPhase: Math.random() * 6,
    });
  }

  if (enemy.type === 'boss' && enemy.bossDef) {
    state.screenShake = 14;
    state.bannerAlert = {
      text: `¡${enemy.bossDef.name} ha sido derrotado!`,
      color: '#fde047',
      timer: 4.5,
    };
  }
}

function damageHero(state: MissionRuntimeState, rawDamage: number): void {
  const hero = state.hero;
  if (hero.respawnTimer > 0 || hero.invulnTimer > 0) return;
  let dmg = Math.max(2, rawDamage - hero.armor * 0.55);
  if (hero.shieldTimer > 0) dmg *= 1 - hero.shieldReduction;
  const finalDmg = Math.max(1, Math.round(dmg));
  hero.hp -= finalDmg;
  hero.hitFlash = 0.18;
  pushFloatingText(state, hero.x, hero.y - 32, `-${finalDmg}`, '#fb7185', 1.0);
  if (hero.hp <= 0) {
    hero.hp = 0;
    hero.respawnTimer = 6.0;
    spawnParticles(state, hero.x, hero.y, '#ef4444', 18);
    state.bannerAlert = {
      text: '¡Héroe caído! Recuperándose en la Fortaleza (6s)...',
      color: '#f87171',
      timer: 4.0,
    };
  }
}

function damageAlly(state: MissionRuntimeState, ally: AllyUnit, rawDamage: number): void {
  let dmg = Math.max(2, rawDamage - ally.armor * 0.5);
  if (ally.shieldTimer > 0) dmg *= 0.35;
  ally.hp -= Math.round(dmg);
  ally.hitFlash = 0.15;
}

function damageFortress(state: MissionRuntimeState, rawDamage: number): void {
  const dmg = Math.max(4, Math.round(rawDamage * 0.65));
  state.fortress.hp = Math.max(0, state.fortress.hp - dmg);
  pushFloatingText(state, state.fortress.x, state.fortress.y - 68, `-${dmg} Fortaleza`, '#f87171', 1.15);
  state.screenShake = Math.max(state.screenShake, 4);
}

function grantHeroXp(state: MissionRuntimeState, amount: number): void {
  if (amount <= 0) return;
  const hero = state.hero;
  state.xpEarned += amount;

  const xpResult = applyXpToHeroProfile(state.heroProfileSnapshot, amount);
  state.heroProfileSnapshot = xpResult.nextProfile;

  hero.xp = xpResult.nextProfile.xp;
  hero.xpToNext = xpResult.xpToNext;

  if (xpResult.levelsGained > 0) {
    const prevMaxHp = hero.maxHp;
    const prevAttack = hero.attack;
    const prevArmor = hero.armor;
    const def = HERO_CLASSES[hero.classId];
    const nextBreakdown = computeHeroStatBreakdown(def, xpResult.nextProfile, EQUIPMENT_MAP);

    hero.level = xpResult.newLevel;
    hero.levelsGainedThisMission += xpResult.levelsGained;
    hero.maxHp = nextBreakdown.total.maxHp;
    hero.hp = hero.maxHp;
    hero.maxMana = nextBreakdown.total.maxMana;
    hero.mana = hero.maxMana;
    hero.attack = nextBreakdown.total.attack;
    hero.armor = nextBreakdown.total.armor;
    hero.speed = nextBreakdown.total.speed;
    hero.critChance = nextBreakdown.total.critChance;
    hero.manaRegen = nextBreakdown.total.manaRegen;
    hero.abilityPowerMultiplier = nextBreakdown.abilityPowerMultiplier;

    const dHp = Math.max(0, hero.maxHp - prevMaxHp);
    const dAtk = Math.max(0, hero.attack - prevAttack);
    const dArm = Math.max(0, hero.armor - prevArmor);

    state.effects.push({
      id: uid('fx'),
      kind: 'level_up',
      x: hero.x,
      y: hero.y,
      radius: 96,
      life: 0.95,
      maxLife: 0.95,
      color: '#fde047',
      team: 'ally',
    });
    spawnParticles(state, hero.x, hero.y, '#fde047', 22);
    pushFloatingText(state, hero.x, hero.y - 52, `¡NIVEL ${hero.level}!`, '#fde047', 1.42, true);
    pushFloatingText(
      state,
      hero.x,
      hero.y - 30,
      `+${dHp} HP · +${dAtk} ATQ · +${dArm} ARM`,
      '#a7f3d0',
      0.95
    );
    state.bannerAlert = {
      text: `¡${def.heroName} alcanzó el Nivel ${hero.level} (${nextBreakdown.rankTitle})!`,
      color: '#fde047',
      timer: 3.4,
    };
    guardianesAudio.playLevelUp();
  }
}

function pushFloatingText(
  state: MissionRuntimeState,
  x: number,
  y: number,
  text: string,
  color: string,
  scale = 1,
  isCrit = false
): void {
  if (state.floatingTexts.length > 45) state.floatingTexts.shift();
  state.floatingTexts.push({
    id: uid('ft'),
    x,
    y,
    vy: -42,
    text,
    color,
    scale,
    life: 0.95,
    maxLife: 0.95,
    isCrit,
  });
}

function spawnParticles(
  state: MissionRuntimeState,
  x: number,
  y: number,
  color: string,
  count: number
): void {
  const profile = PerformanceManager.getProfile();
  const maxAllowed = Math.max(55, Math.min(180, profile.maxParticles));
  const scaledCount = Math.max(1, Math.round(count * profile.particleScale));
  for (let i = 0; i < scaledCount; i++) {
    if (state.particles.length >= maxAllowed) break;
    const ang = Math.random() * Math.PI * 2;
    const spd = 45 + Math.random() * 140;
    state.particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 20,
      size: 2.5 + Math.random() * 4,
      color,
      alpha: 1,
      life: 0.35 + Math.random() * 0.35,
      maxLife: 0.7,
      gravity: 140,
    });
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
