import React, { useCallback, useEffect, useRef, useState } from 'react';
import { PerformanceManager } from '../game/performance/PerformanceManager';
import {
  AlertTriangle,
  Anchor,
  ArrowLeft,
  ArrowUpCircle,
  Calendar,
  Check,
  ChevronsRight,
  ChevronRight,
  CloudLightning,
  Coins,
  Crosshair,
  Droplet,
  Factory,
  Flag,
  Flame,
  FlaskConical,
  Globe,
  HeartPulse,
  Info,
  Landmark,
  List,
  Lock,
  Maximize,
  MessageSquare,
  Minimize,
  Move,
  Plane,
  Play,
  RotateCcw,
  Save,
  ScrollText,
  Search,
  Settings,
  Shield,
  Skull,
  Sliders,
  Snowflake,
  Sparkles,
  Star,
  Sun,
  Swords,
  Trash2,
  Trophy,
  UserCheck,
  Users,
  Wind,
  Wrench,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ClinicalSettingsManager } from '../game/config/ClinicalSettingsManager';
import { AchievementManager } from '../game/systems/AchievementManager';
import { SoundSystem } from '../game/systems/SoundSystem';
import { TutorialModeManager } from '../game/systems/TutorialModeManager';
import { multiplayerClient } from '../services/multiplayerClient';
import { useResponsiveDevice } from '../hooks/useResponsiveDevice';
import { ExpandableSheet } from './ui/ResponsiveGameUI';
import {
  WC_AIR_OPS,
  WC_CAMPAIGNS,
  WC_FORTIFICATIONS,
  WC_GENERALS,
  WC_UNITS,
  WC_UNIT_BRANCH_LEVELS,
  WC_WEATHER,
  WcAirOpType,
  WcCampaignDef,
  WcCampaignId,
  WcCampaignRecord,
  WcCity,
  WcDifficulty,
  WcFaction,
  WcFortification,
  WcFortificationType,
  WcGeneralId,
  WcGeneralSpecialty,
  WcOilBase,
  WcPort,
  WcResources,
  WcTacticalRole,
  WcTheaterRegion,
  WcTile,
  WcUnit,
  WcUnitType,
  WcWeatherType,
  WC_STARTING_MEDALS,
  areHostileFactions,
  buildCampaignState,
  buyGeneralWithCurrency,
  computeMovementPath,
  computeReachableHexes,
  doesGeneralMatchUnit,
  estimateCombatDamage,
  estimateFortificationFireDamage,
  getCampaignRewardGeneralId,
  getCommanderTurnRegen,
  getGeneralPurchasePrice,
  getGeneralUnlockLabel,
  getHexNeighbors,
  getNextLevelUnitType,
  getTerrainLabel,
  getTheaterRegionMasteryGeneralId,
  getTheaterRegionProgress,
  getUnitEffectiveAttack,
  getUnitEffectiveMove,
  getUnitEffectiveRange,
  getUnlockedGenerals,
  getWeatherAirStrikeMult,
  hexDistance,
  hexKey,
  isArmorUnit,
  isArtilleryUnit,
  isFriendlyFaction,
  isGeneralUnlocked,
  isInfantryUnit,
  loadWcRecord,
  pickNextDynamicWeather,
  remapLegacyWcGeneralId,
  remapLegacyWcUnitType,
  saveWcRecord,
} from '../game/worldConqueror/worldConquerorData';
import { WorldConquerorWeatherTutorialModal } from './WorldConquerorWeatherTutorialModal';
import { WorldConquerorGeneralStatsPanel } from './WorldConquerorGeneralStatsPanel';
import {
  ConfettiBurstCanvas,
  GeneralUnlockShowcase,
} from './GeneralUnlockCelebration';
import {
  AirOpShowcaseSvg,
  CommanderPortraitSvg,
  FortGoldCoinsIcon,
  FortOilGearIcon,
  FortSilverIngotIcon,
  FortStatShieldIcon,
  FortificationDioramaScene,
  FortificationHeaderIconSvg,
  FortificationShowcaseSvg,
  StarRatingRow,
  TacticalRoleIconSvg,
  UnitCategoryIconSvg,
  UnitShowcaseSvg,
  WC_TACTICAL_ROLES,
  WcCatalogGroupId,
  WcCurrencyMedalIcon,
} from './WorldConquerorUnitArt';
import {
  ALL_TECH_NODE_IDS,
  WC_TECH_BRANCHES,
  WC_TECH_NODES,
  WcTechBonuses,
  WcTechBranchId,
  WcTechNodeId,
  WcTechTreeState,
  canResearchTechNode,
  computeTechBonuses,
  countUnlockedTechs,
  createEmptyTechTree,
} from '../game/worldConqueror/worldConquerorTech';
import { getCityMonument } from '../game/worldConqueror/worldMonuments';
import {
  WC_HISTORICAL_ERA_INFO,
  WC_HISTORICAL_YEARS,
  WcContinent,
  WcCountryDef,
  WcHistoricalYear,
  buildWorldConquestCampaign,
  getActiveWorldCountryMap,
  getActiveWorldEra,
  getCountryBloc,
  getEraBlocInfo,
  getEraCountries,
  getEraCountryMap,
  getInitialCountryFaction,
  getWorldDiplomacySummary,
  resolveEraSovereign,
  setActiveWorldEra,
} from '../game/worldConqueror/worldMapData';
import {
  getHistoricalFlagDataUri,
  prewarmEraFlagImages,
} from '../game/worldConqueror/worldFlags';
import {
  WcDamagePopupVariant,
  WcExplosionFx,
  WcExplosionKind,
  WcFloatingTextFx,
  WcProjectileFx,
  WcProjectileKind,
  getLatestBakedWorldAtlas,
  getUnitRangeCountLabel,
  hexToPixel,
  pixelToHex,
  renderWorldConquerorMap,
} from '../game/worldConqueror/worldConquerorRenderer';
import {
  WorldConquerorHudTimelineBar,
  WorldConquerorTimeline,
} from './WorldConquerorTimeline';

interface WorldConquerorGameProps {
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onExitToCatalog?: () => void;
}

type WcScreenState = 'TITLE_MENU' | 'PLAYING' | 'VICTORY' | 'DEFEAT';
type WcDrawerMode = 'none' | 'list' | 'tech' | 'generals' | 'produce' | 'history';
type WcBattleEventKind =
  | 'skirmish'
  | 'airstrike'
  | 'paratrooper'
  | 'city_capture'
  | 'city_lost'
  | 'oil_capture'
  | 'oil_lost'
  | 'port_capture'
  | 'port_lost'
  | 'nation_capitulation'
  | 'diplomacy'
  | 'weather';
type WcHistoryFilter = 'all' | 'casualties' | 'cities' | 'turn';

interface WcBattleLogEntry {
  id: number;
  turn: number;
  phase: 'player' | 'ally' | 'enemy';
  kind: WcBattleEventKind;
  title: string;
  detail: string;
  col?: number;
  row?: number;
  attackerUnitType?: WcUnitType;
  defenderUnitType?: WcUnitType;
  dmgDealt?: number;
  counterDmg?: number;
  cityDmg?: number;
  playerCasualty?: boolean;
  enemyCasualty?: boolean;
  blitzkrieg?: boolean;
}

interface WcSimState {
  campaign: WcCampaignDef;
  difficulty: WcDifficulty;
  turn: number;
  phase: 'player' | 'enemy';
  tiles: WcTile[][];
  cities: WcCity[];
  oilBases: WcOilBase[];
  ports: WcPort[];
  fortifications: WcFortification[];
  units: WcUnit[];
  playerRes: WcResources;
  enemyRes: WcResources;
  playerTech: WcTechTreeState;
  enemyTech: WcTechTreeState;
  nextUnitNum: number;
  nextFortNum: number;
  selectedUnitId: string | null;
  selectedCityId: string | null;
  selectedOilBaseId: string | null;
  selectedPortId: string | null;
  selectedFortId: string | null;
  inspectedHex: { col: number; row: number } | null;
  activeAirOp: WcAirOpType | null;
  activeFortBuild: WcFortificationType | null;
  citiesCapturedThisRun: number;
  unitsDestroyedThisRun: number;
  playerCasualtiesThisRun: number;
  battleLog: WcBattleLogEntry[];
  nextBattleLogId: number;
  statusBanner: string;
  weather: WcWeatherType;
  weatherForecast: WcWeatherType;
}

const WC_ACTIVE_SAVE_STORAGE_KEY = 'wc_iron_front_active_save_v1';
const WC_GRAPHICS_PREF_KEY = 'wc_iron_front_graphics_pref_v1';

type WcGraphicsPref = 'auto' | 'low' | 'high';

function detectLowEndHardware(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  try {
    const cores = navigator.hardwareConcurrency ?? 8;
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Only auto-enable Eco mode on genuinely low-end hardware (<=2 cores, <=2GB RAM, or reduced motion)
    return cores <= 2 || mem <= 2 || prefersReducedMotion;
  } catch {
    return false;
  }
}

function loadGraphicsPref(): WcGraphicsPref {
  try {
    const raw = localStorage.getItem(WC_GRAPHICS_PREF_KEY);
    if (raw === 'low' || raw === 'high' || raw === 'auto') return raw;
  } catch {
    // Ignore storage errors
  }
  return 'auto';
}

interface WcSavedMatchPayload {
  savedAt: number;
  sim: WcSimState;
  cam: { hexSize: number; panX: number; panY: number };
}

function saveActiveWcMatch(
  sim: WcSimState | null,
  cam: { hexSize: number; panX: number; panY: number }
): void {
  if (!sim) return;
  try {
    const cleanUnits = sim.units.map((u) => {
      if (u.renderX === undefined && u.renderY === undefined) return u;
      const copy = { ...u };
      delete copy.renderX;
      delete copy.renderY;
      return copy;
    });
    const cleanSim: WcSimState = {
      ...sim,
      phase: 'player',
      units: cleanUnits,
    };
    const payload: WcSavedMatchPayload = {
      savedAt: Date.now(),
      sim: cleanSim,
      cam: {
        hexSize: cam.hexSize,
        panX: cam.panX,
        panY: cam.panY,
      },
    };
    localStorage.setItem(WC_ACTIVE_SAVE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function loadActiveWcMatch(): WcSavedMatchPayload | null {
  try {
    const raw = localStorage.getItem(WC_ACTIVE_SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WcSavedMatchPayload;
    if (
      !parsed ||
      !parsed.sim ||
      !parsed.sim.campaign ||
      !Array.isArray(parsed.sim.tiles) ||
      !Array.isArray(parsed.sim.cities) ||
      !Array.isArray(parsed.sim.units)
    ) {
      return null;
    }
    const sim = parsed.sim;
    const savedRecord = loadWcRecord();
    const unlockedSet = getUnlockedGenerals(savedRecord);
    sim.phase = 'player';
    sim.units = sim.units.map((u) => {
      const remappedType = remapLegacyWcUnitType(String(u.type));
      let remappedGeneralId = remapLegacyWcGeneralId(u.generalId);
      if (u.owner === 'player' && remappedGeneralId && !unlockedSet.has(remappedGeneralId)) {
        remappedGeneralId = undefined;
      }
      if (remappedType === u.type && remappedGeneralId === u.generalId) return u;
      const newDef = WC_UNITS[remappedType];
      const genBonusHp = remappedGeneralId ? WC_GENERALS[remappedGeneralId].hpBonus : 0;
      const clampedMaxHp = Math.min(u.maxHp, newDef.maxHp + genBonusHp + 25);
      const hpRatio = u.maxHp > 0 ? Math.min(1, Math.max(0.1, u.hp / u.maxHp)) : 1;
      return {
        ...u,
        type: remappedType,
        generalId: remappedGeneralId,
        maxHp: clampedMaxHp,
        hp: Math.max(1, Math.min(clampedMaxHp, Math.round(clampedMaxHp * hpRatio))),
      };
    });
    sim.fortifications = Array.isArray(sim.fortifications) ? sim.fortifications : [];
    sim.nextFortNum = typeof sim.nextFortNum === 'number' ? sim.nextFortNum : sim.fortifications.length + 1;
    sim.selectedFortId = sim.selectedFortId ?? null;
    sim.activeFortBuild = sim.activeFortBuild ?? null;
    const wPair = pickNextDynamicWeather(sim.campaign, sim.turn);
    sim.weather = sim.weather ?? sim.campaign.initialWeather ?? wPair.current;
    sim.weatherForecast = sim.weatherForecast ?? wPair.next;
    if (sim.campaign.isWorldConquest && sim.campaign.worldEraYear) {
      setActiveWorldEra(sim.campaign.worldEraYear as WcHistoricalYear);
    }
    return {
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.now(),
      sim,
      cam:
        parsed.cam && typeof parsed.cam.hexSize === 'number'
          ? parsed.cam
          : { hexSize: 36, panX: 90, panY: 85 },
    };
  } catch {
    return null;
  }
}

function deleteActiveWcMatch(): void {
  try {
    localStorage.removeItem(WC_ACTIVE_SAVE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function appendBattleLog(
  sim: WcSimState,
  entry: Omit<WcBattleLogEntry, 'id' | 'turn' | 'phase'> & { phase?: 'player' | 'ally' | 'enemy' }
): void {
  sim.battleLog.push({
    ...entry,
    id: sim.nextBattleLogId++,
    turn: sim.turn,
    phase: entry.phase ?? sim.phase,
  });
  if (sim.battleLog.length > 260) {
    sim.battleLog.splice(0, sim.battleLog.length - 260);
  }
}

function formatUnitLabel(unit: WcUnit, isWorldConquest?: boolean): string {
  const base = WC_UNITS[unit.type].shortName;
  const gen = unit.generalId ? ` (★ ${WC_GENERALS[unit.generalId].name})` : '';
  if (isWorldConquest && unit.owner !== 'player' && unit.countryId) {
    const cName = getActiveWorldCountryMap()[unit.countryId]?.name;
    if (cName) return `${base} de ${cName}${gen}`;
  }
  return `${base}${gen}`;
}

function getCountryLiveFaction(sim: WcSimState, countryId: string): WcFaction | 'conquered' {
  if (countryId === sim.campaign.playerCountryId) return 'player';
  const ownCity = sim.cities.find((c) => c.countryId === countryId);
  if (ownCity) return ownCity.owner;
  const ownUnit = sim.units.find((u) => u.hp > 0 && u.countryId === countryId);
  if (ownUnit) return ownUnit.owner;
  return 'conquered';
}

const SQRT3 = Math.sqrt(3);

function computeAttackableHexes(
  unit: WcUnit,
  units: WcUnit[],
  cities: WcCity[],
  fortifications: WcFortification[] = []
): Set<string> {
  const result = new Set<string>();
  if (unit.hasAttacked || unit.hp <= 0) return result;
  const range = getUnitEffectiveRange(unit, fortifications);
  for (const other of units) {
    if (other.hp <= 0 || !areHostileFactions(unit.owner, other.owner)) continue;
    if (hexDistance(unit.col, unit.row, other.col, other.row) <= range) {
      result.add(hexKey(other.col, other.row));
    }
  }
  for (const ct of cities) {
    if (!areHostileFactions(unit.owner, ct.owner) || ct.hp <= 0) continue;
    if (hexDistance(unit.col, unit.row, ct.col, ct.row) <= range) {
      result.add(hexKey(ct.col, ct.row));
    }
  }
  for (const ft of fortifications) {
    if (ft.hp <= 0 || !areHostileFactions(unit.owner, ft.owner)) continue;
    if (WC_FORTIFICATIONS[ft.type].isMine) continue;
    if (hexDistance(unit.col, unit.row, ft.col, ft.row) <= range) {
      result.add(hexKey(ft.col, ft.row));
    }
  }
  return result;
}

function computeFortAttackableHexes(
  fort: WcFortification | null,
  units: WcUnit[],
  cities: WcCity[],
  fortifications: WcFortification[]
): Set<string> {
  const result = new Set<string>();
  if (!fort || fort.hp <= 0 || fort.hasAttacked) return result;
  const def = WC_FORTIFICATIONS[fort.type];
  if (def.isMine || def.attack <= 0 || def.range <= 0) return result;
  for (const other of units) {
    if (other.hp <= 0 || !areHostileFactions(fort.owner, other.owner)) continue;
    if (hexDistance(fort.col, fort.row, other.col, other.row) <= def.range) {
      result.add(hexKey(other.col, other.row));
    }
  }
  for (const ct of cities) {
    if (!areHostileFactions(fort.owner, ct.owner) || ct.hp <= 0) continue;
    if (hexDistance(fort.col, fort.row, ct.col, ct.row) <= def.range) {
      result.add(hexKey(ct.col, ct.row));
    }
  }
  for (const otherFort of fortifications) {
    if (
      otherFort.hp <= 0 ||
      otherFort.id === fort.id ||
      WC_FORTIFICATIONS[otherFort.type].isMine ||
      !areHostileFactions(fort.owner, otherFort.owner)
    ) {
      continue;
    }
    if (hexDistance(fort.col, fort.row, otherFort.col, otherFort.row) <= def.range) {
      result.add(hexKey(otherFort.col, otherFort.row));
    }
  }
  return result;
}

function computeFortBuildHexes(
  sim: WcSimState,
  fortType: WcFortificationType | null
): Set<string> {
  const valid = new Set<string>();
  if (!fortType || sim.phase !== 'player') return valid;
  const def = WC_FORTIFICATIONS[fortType];
  const rows = sim.tiles.length;
  const cols = sim.tiles[0]?.length ?? 0;

  const anchorPoints: Array<{ col: number; row: number }> = [
    ...sim.cities.filter((c) => c.owner === 'player').map((c) => ({ col: c.col, row: c.row })),
    ...sim.units
      .filter((u) => u.hp > 0 && u.owner === 'player')
      .map((u) => ({ col: u.col, row: u.row })),
    ...sim.ports.filter((p) => p.owner === 'player').map((p) => ({ col: p.col, row: p.row })),
  ];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tile = sim.tiles[r][c];
      const hasFort = sim.fortifications.some((f) => f.hp > 0 && f.col === c && f.row === r);
      if (hasFort) continue;
      const hasHostileUnit = sim.units.some(
        (u) => u.hp > 0 && areHostileFactions('player', u.owner) && u.col === c && u.row === r
      );
      if (hasHostileUnit) continue;
      const hasHostileCity = sim.cities.some(
        (ct) => areHostileFactions('player', ct.owner) && ct.col === c && ct.row === r
      );
      if (hasHostileCity) continue;

      if (tile.terrain === 'ocean') {
        if (!def.allowsCoastalOcean) continue;
        // Naval minefield: must be within 2 hexes of player unit, port, or coastal tile
        const nearFriendly = anchorPoints.some((ap) => hexDistance(ap.col, ap.row, c, r) <= 2);
        if (!nearFriendly) continue;
        valid.add(hexKey(c, r));
      } else {
        // Land hex: must belong to player or have a player unit/city on or adjacent to it
        const isFriendlyLand =
          tile.owner === 'player' ||
          anchorPoints.some((ap) => hexDistance(ap.col, ap.row, c, r) <= 2);
        if (!isFriendlyLand) continue;
        if (def.requiresCoastal) {
          const adjToOcean = getHexNeighbors(c, r, cols, rows).some(
            (n) => sim.tiles[n.row]?.[n.col]?.terrain === 'ocean'
          );
          if (!adjToOcean) continue;
        }
        valid.add(hexKey(c, r));
      }
    }
  }
  return valid;
}

function computeAirTargetHexes(
  city: WcCity | null,
  airOp: WcAirOpType | null,
  tiles: WcTile[][],
  units: WcUnit[],
  cities: WcCity[],
  fortifications?: WcFortification[]
): Set<string> {
  const targets = new Set<string>();
  if (!city || !airOp || city.owner !== 'player' || !city.hasAirfield) return targets;
  const def = WC_AIR_OPS[airOp];
  const rows = tiles.length;
  const cols = tiles[0]?.length ?? 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const dist = hexDistance(city.col, city.row, c, r);
      if (dist === 0 || dist > def.range) continue;
      if (airOp === 'air_supply') {
        const hasFriendlyUnit = units.some(
          (u) => u.hp > 0 && isFriendlyFaction('player', u.owner) && u.col === c && u.row === r
        );
        if (hasFriendlyUnit) {
          targets.add(hexKey(c, r));
        }
      } else if (airOp === 'paratrooper') {
        const tile = tiles[r][c];
        if (tile.terrain === 'ocean') continue;
        if (tile.owner === 'neutral' || tile.owner === 'ally') continue;
        const occ = units.some((u) => u.hp > 0 && u.col === c && u.row === r);
        if (occ) continue;
        const blockedCity = cities.some(
          (ct) =>
            ct.col === c &&
            ct.row === r &&
            ((areHostileFactions('player', ct.owner) && ct.hp > 0) ||
              ct.owner === 'ally' ||
              ct.owner === 'neutral')
        );
        if (blockedCity) continue;
        targets.add(hexKey(c, r));
      } else {
        const hasEnemyUnit = units.some(
          (u) => u.hp > 0 && areHostileFactions('player', u.owner) && u.col === c && u.row === r
        );
        const hasEnemyCity = cities.some(
          (ct) => areHostileFactions('player', ct.owner) && ct.hp > 0 && ct.col === c && ct.row === r
        );
        const hasEnemyFort = Boolean(
          fortifications?.some(
            (ft) =>
              ft.hp > 0 &&
              !WC_FORTIFICATIONS[ft.type].isMine &&
              areHostileFactions('player', ft.owner) &&
              ft.col === c &&
              ft.row === r
          )
        );
        if (hasEnemyUnit || hasEnemyCity || hasEnemyFort) {
          targets.add(hexKey(c, r));
        }
      }
    }
  }
  return targets;
}

function getIncomeForFaction(
  cities: WcCity[],
  oilBases: WcOilBase[],
  faction: 'player' | 'enemy',
  techBonuses?: WcTechBonuses
): WcResources {
  let gold = 0;
  let oil = 0;
  let industry = 0;
  let tech = 0;
  for (const c of cities) {
    if (c.owner === faction) {
      gold += c.goldPerTurn;
      industry += c.indPerTurn;
      tech += c.techPerTurn;
    }
  }
  // Oil is generated EXCLUSIVELY by controlled Bases Petroleras on the map
  for (const ob of oilBases) {
    if (ob.owner === faction) {
      oil += ob.oilPerTurn;
    }
  }
  return {
    gold: Math.round(gold * (techBonuses?.goldIncomeMult ?? 1)),
    oil: Math.round(oil * (techBonuses?.oilIncomeMult ?? 1)),
    industry: Math.round(industry * (techBonuses?.industryIncomeMult ?? 1)),
    tech: Math.round(tech * (techBonuses?.techIncomeMult ?? 1)),
  };
}

function getUnitRecruitCosts(unitType: WcUnitType, bonuses: WcTechBonuses): WcResources {
  const def = WC_UNITS[unitType];
  return {
    gold: Math.round(def.costGold * bonuses.recruitCostMult),
    oil: Math.round(def.costOil * bonuses.recruitCostMult),
    industry: Math.round(def.costInd * bonuses.recruitCostMult),
    tech: def.costTech,
  };
}

function getOilBaseUpgradeSpec(level: 1 | 2 | 3): {
  nextLevel: 2 | 3;
  nextOilPerTurn: number;
  costGold: number;
  costInd: number;
} | null {
  if (level === 1) {
    return { nextLevel: 2, nextOilPerTurn: 22, costGold: 140, costInd: 50 };
  }
  if (level === 2) {
    return { nextLevel: 3, nextOilPerTurn: 32, costGold: 220, costInd: 80 };
  }
  return null;
}

/** Crisp SVG Commander Portrait for the top-left HUD frame */
const TopHudCommanderEmblemSvg: React.FC = () => (
  <svg viewBox="0 0 64 48" className="w-full h-full block" aria-hidden="true">
    <defs>
      <linearGradient id="cmdBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#6b1826" />
        <stop offset="100%" stopColor="#1e1322" />
      </linearGradient>
      <linearGradient id="cmdUniform" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#263244" />
        <stop offset="100%" stopColor="#0f172a" />
      </linearGradient>
    </defs>
    <rect width="64" height="48" fill="url(#cmdBg)" />
    {/* Uniform shoulders */}
    <path d="M10 48 C12 36 22 33 32 33 C42 33 52 36 54 48 Z" fill="url(#cmdUniform)" />
    <path d="M26 33 L32 45 L38 33 Z" fill="#cbd5e1" />
    <path d="M30 35 L32 46 L34 35 Z" fill="#1e293b" />
    {/* Gold epaulets */}
    <rect x="14" y="36" width="8" height="3" rx="1.5" fill="#fbbf24" />
    <rect x="42" y="36" width="8" height="3" rx="1.5" fill="#fbbf24" />
    {/* Neck & Face */}
    <rect x="28" y="27" width="8" height="7" rx="2" fill="#d99f78" />
    <ellipse cx="32" cy="21" rx="8.5" ry="9.5" fill="#e6b08a" />
    {/* Jaw shadow */}
    <path d="M24 22 C24 28 29 31 32 31 C36 31 40 28 40 22 C37 26 28 26 24 22 Z" fill="#c78a63" />
    {/* Eyes & Brows */}
    <path d="M26.5 19 L30.5 19.6 M33.5 19.6 L37.5 19" stroke="#2d1e17" strokeWidth="1.3" strokeLinecap="round" />
    <circle cx="28.5" cy="21" r="1" fill="#1e293b" />
    <circle cx="35.5" cy="21" r="1" fill="#1e293b" />
    <path d="M29.5 25.8 Q32 27 34.5 25.8" stroke="#8a5239" strokeWidth="1.1" fill="none" strokeLinecap="round" />
    {/* Officer Peaked Cap */}
    <path d="M19 13 Q32 4 45 13 L43 17 L21 17 Z" fill="#1e293b" stroke="#475569" strokeWidth="0.8" />
    <rect x="22" y="14.5" width="20" height="2.6" fill="#0f172a" />
    <path d="M21 16.5 Q32 19.5 43 16.5" stroke="#020617" strokeWidth="2.4" fill="none" />
    <circle cx="32" cy="11.5" r="2.1" fill="#fbbf24" />
  </svg>
);

/** Crisp Authentic National Flag Badge for all 95 countries across 6 historical eras (1939–2026) */
const CountryFlagBadge: React.FC<{
  country: WcCountryDef;
  eraYear?: WcHistoricalYear;
  className?: string;
}> = ({ country, eraYear, className = 'w-6 h-4' }) => {
  const activeEra = eraYear ?? getActiveWorldEra();
  const src = getHistoricalFlagDataUri(country.id, activeEra);
  return (
    <span
      className={`inline-block rounded-[3px] overflow-hidden border border-white/35 shadow-sm shrink-0 relative bg-slate-900 ${className}`}
      aria-hidden="true"
    >
      <img
        src={src}
        alt=""
        className="w-full h-full object-cover block select-none pointer-events-none"
        draggable={false}
      />
    </span>
  );
};

/** Crisp 2.5D Military Miniature Icon for Forces List, Port Bar & Selected Unit HUD */
const UnitMiniatureIcon: React.FC<{ type: WcUnitType; className?: string }> = ({
  type,
  className = 'w-7 h-5',
}) => <UnitShowcaseSvg type={type} className={className} />;

export const WorldConquerorGame: React.FC<WorldConquerorGameProps> = ({
  isFullscreen = false,
  onToggleFullscreen,
  onExitToCatalog,
}) => {
  const { isPhone, isShortLandscape } = useResponsiveDevice();
  const isCompactWc = isPhone || isShortLandscape;
  const [mobileStatusOpen, setMobileStatusOpen] = useState(false);
  const [mobileTitleMenuToolsOpen, setMobileTitleMenuToolsOpen] = useState(false);

  const bootOnlineWc = multiplayerClient.isInActiveMatch('world_conqueror');
  const initialSaveRef = useRef<WcSavedMatchPayload | null | undefined>(undefined);
  if (initialSaveRef.current === undefined) {
    initialSaveRef.current = bootOnlineWc ? null : loadActiveWcMatch();
  }
  const bootSave = initialSaveRef.current;

  const [screen, setScreen] = useState<WcScreenState>(() =>
    bootSave ? 'PLAYING' : 'TITLE_MENU'
  );
  const [difficulty, setDifficulty] = useState<WcDifficulty>(() =>
    bootSave?.sim.difficulty ?? 'normal'
  );
  const [selectedEraYear, setSelectedEraYear] = useState<WcHistoricalYear>(() =>
    (bootSave?.sim.campaign.worldEraYear as WcHistoricalYear | undefined) ?? 1939
  );
  const [selectedCountryId, setSelectedCountryId] = useState<string>(() =>
    bootSave?.sim.campaign.playerCountryId ?? 'spain'
  );
  const [continentFilter, setContinentFilter] = useState<'Todos' | WcContinent>('Todos');
  const [theaterFilter, setTheaterFilter] = useState<'Todos' | WcTheaterRegion>('Todos');
  const [countrySearch, setCountrySearch] = useState<string>('');
  const [menuSection, setMenuSection] = useState<'warroom' | 'generals'>('warroom');
  const [menuGenSearch, setMenuGenSearch] = useState<string>('');
  const [menuGenSpecialty, setMenuGenSpecialty] = useState<'ALL_SPEC' | WcGeneralSpecialty>('ALL_SPEC');
  const [menuGenStarFilter, setMenuGenStarFilter] = useState<'all' | '5' | '4' | '3' | '2' | '1'>('all');
  const [menuGenStatusFilter, setMenuGenStatusFilter] = useState<'all' | 'unlocked' | 'shop'>('all');
  const [recentPurchasedNotice, setRecentPurchasedNotice] = useState<{
    id: WcGeneralId;
    name: string;
    price: number;
  } | null>(null);
  const [confirmDeleteSavedMatch, setConfirmDeleteSavedMatch] = useState<boolean>(false);
  const [blockedNewMatchAttempt, setBlockedNewMatchAttempt] = useState<{
    label: string;
    campaignId: WcCampaignId;
    difficulty: WcDifficulty;
    worldCountryId?: string;
    eraYear?: WcHistoricalYear;
  } | null>(null);
  const titleMenuTopRef = useRef<HTMLDivElement | null>(null);

  const handleSelectEraYear = useCallback(
    (year: WcHistoricalYear) => {
      setActiveWorldEra(year);
      setSelectedEraYear(year);
      setSelectedCountryId((prev) => resolveEraSovereign(prev, year));
    },
    []
  );
  const [listTab, setListTab] = useState<'units' | 'ports' | 'oil' | 'countries'>('units');
  const [atlasFilter, setAtlasFilter] = useState<'all' | 'enemy' | 'ally' | 'neutral'>('all');
  const [historyFilter, setHistoryFilter] = useState<WcHistoryFilter>('all');
  const [seenHistoryCount, setSeenHistoryCount] = useState<number>(0);
  const [record, setRecord] = useState<WcCampaignRecord>(() => loadWcRecord());
  const [earnedStars, setEarnedStars] = useState<number>(3);
  const [earnedMedalsThisMatch, setEarnedMedalsThisMatch] = useState<number>(0);
  const [newlyUnlockedGenerals, setNewlyUnlockedGenerals] = useState<WcGeneralId[]>([]);
  const [confettiBurstKey, setConfettiBurstKey] = useState<number>(0);
  const [showTutorialModal, setShowTutorialModal] = useState(false);
  const [showWeatherTutorialModal, setShowWeatherTutorialModal] = useState(false);
  const [showGeneralStatsPanel, setShowGeneralStatsPanel] = useState(false);
  const [showCampaignBriefingModal, setShowCampaignBriefingModal] = useState(false);
  const [activeDrawer, setActiveDrawer] = useState<WcDrawerMode>('none');
  const [produceCategory, setProduceCategory] = useState<'all' | WcCatalogGroupId>('all');
  const [generalFilter, setGeneralFilter] = useState<'all' | WcGeneralSpecialty>('all');
  const [generalSearch, setGeneralSearch] = useState<string>('');
  const [generalOnlyUnlocked, setGeneralOnlyUnlocked] = useState<boolean>(false);
  const [highlightedRole, setHighlightedRole] = useState<WcTacticalRole | null>(null);

  const handleBuyGeneral = useCallback((generalId: WcGeneralId) => {
    const res = buyGeneralWithCurrency(generalId);
    setRecord(res.record);
    if (res.ok) {
      SoundSystem.getInstance().playTrialComplete();
      setRecentPurchasedNotice({
        id: generalId,
        name: WC_GENERALS[generalId].name,
        price: res.price,
      });
    } else {
      SoundSystem.getInstance().playIncorrectClick();
    }
    return res;
  }, []);
  const [, setUiTick] = useState(0);
  const [graphicsPref, setGraphicsPref] = useState<WcGraphicsPref>(() => loadGraphicsPref());
  const [autoLowPower, setAutoLowPower] = useState<boolean>(() => detectLowEndHardware());
  const effectiveLowPower = graphicsPref === 'low' || (graphicsPref === 'auto' && autoLowPower);
  const lowPowerRef = useRef<boolean>(effectiveLowPower);
  lowPowerRef.current = effectiveLowPower;
  const graphicsPrefRef = useRef<WcGraphicsPref>(graphicsPref);
  graphicsPrefRef.current = graphicsPref;
  const fullModalOpenRef = useRef<boolean>(false);
  fullModalOpenRef.current =
    showTutorialModal ||
    showWeatherTutorialModal ||
    showGeneralStatsPanel ||
    showCampaignBriefingModal;

  const handleToggleGraphicsMode = useCallback(() => {
    setGraphicsPref((prev) => {
      const currentlyLow = prev === 'low' || (prev === 'auto' && autoLowPower);
      const next: WcGraphicsPref = currentlyLow ? 'high' : 'low';
      try {
        localStorage.setItem(WC_GRAPHICS_PREF_KEY, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, [autoLowPower]);

  const terrainVersionRef = useRef<number>(1);
  const stateRevisionRef = useRef<number>(1);
  const saveTimerRef = useRef<number | null>(null);
  const saveIdleIdRef = useRef<number | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapCacheRef = useRef<{
    canvas: HTMLCanvasElement | null;
    lastDrawTs: number;
    lastSig: string;
    lastViewportSig: string;
  }>({
    canvas: null,
    lastDrawTs: 0,
    lastSig: '',
    lastViewportSig: '',
  });
  const markTerrainDirty = useCallback(() => {
    terrainVersionRef.current += 1;
    minimapCacheRef.current.lastDrawTs = 0;
    minimapCacheRef.current.lastSig = '';
    minimapCacheRef.current.lastViewportSig = '';
  }, []);
  const tacticalCacheRef = useRef<{
    key: string;
    stateRev: number;
    reachableHexes: Set<string>;
    attackableHexes: Set<string>;
    airTargetHexes: Set<string>;
    fortBuildHexes: Set<string>;
  }>({
    key: '',
    stateRev: -1,
    reachableHexes: new Set<string>(),
    attackableHexes: new Set<string>(),
    airTargetHexes: new Set<string>(),
    fortBuildHexes: new Set<string>(),
  });
  const mapHostRef = useRef<HTMLDivElement | null>(null);

  const simRef = useRef<WcSimState | null>(bootSave ? bootSave.sim : null);
  const hasRestoredCameraRef = useRef<boolean>(Boolean(bootSave));
  const screenRef = useRef<WcScreenState>(bootSave ? 'PLAYING' : 'TITLE_MENU');
  screenRef.current = screen;

  const camRef = useRef(
    bootSave ? { ...bootSave.cam } : { hexSize: 44, panX: 90, panY: 85 }
  );
  const hoveredHexRef = useRef<{ col: number; row: number } | null>(null);
  const [hoveredHexState, setHoveredHexState] = useState<{ col: number; row: number } | null>(null);
  const projectilesRef = useRef<WcProjectileFx[]>([]);
  const explosionsRef = useRef<WcExplosionFx[]>([]);
  const floatingTextsRef = useRef<WcFloatingTextFx[]>([]);
  const clinicalRef = useRef(ClinicalSettingsManager.getSettings());
  const aiRunIdRef = useRef(0);
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, origPanX: 0, origPanY: 0 });

  const scheduleSaveActiveMatch = useCallback((immediate = false) => {
    if (!simRef.current) return;
    // Never serialize 2–4MB of world JSON mid-AI turn; save once cleanly when player turn resumes
    if (!immediate && simRef.current.phase === 'enemy') return;
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (saveIdleIdRef.current !== null && 'cancelIdleCallback' in window) {
      (window as Window & { cancelIdleCallback: (id: number) => void }).cancelIdleCallback(
        saveIdleIdRef.current
      );
      saveIdleIdRef.current = null;
    }
    if (immediate) {
      saveActiveWcMatch(simRef.current, camRef.current);
      return;
    }
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      const runSave = () => {
        saveIdleIdRef.current = null;
        if (simRef.current && simRef.current.phase === 'player') {
          saveActiveWcMatch(simRef.current, camRef.current);
        }
      };
      if ('requestIdleCallback' in window) {
        saveIdleIdRef.current = (
          window as Window & {
            requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number;
          }
        ).requestIdleCallback(runSave, { timeout: 2000 });
      } else {
        runSave();
      }
    }, 1600);
  }, []);

  const bumpUi = useCallback(() => {
    stateRevisionRef.current += 1;
    scheduleSaveActiveMatch(false);
    setUiTick((t) => t + 1);
  }, [scheduleSaveActiveMatch]);

  useEffect(() => {
    const handleBeforeUnload = () => {
      if (simRef.current) {
        saveActiveWcMatch(simRef.current, camRef.current);
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      if (saveIdleIdRef.current !== null && 'cancelIdleCallback' in window) {
        (window as Window & { cancelIdleCallback: (id: number) => void }).cancelIdleCallback(
          saveIdleIdRef.current
        );
      }
      if (simRef.current) {
        saveActiveWcMatch(simRef.current, camRef.current);
      }
    };
  }, []);

  const snapUnitRenderCoords = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    for (const u of sim.units) {
      u.renderX = undefined;
      u.renderY = undefined;
    }
  }, []);

  const centerMap = useCallback(
    (campaign?: WcCampaignDef) => {
      const host = mapHostRef.current;
      const camp = campaign ?? simRef.current?.campaign;
      if (!host || !camp) return;
      const w = host.clientWidth || 1024;
      const h = host.clientHeight || 620;

      if (camp.isWorldConquest) {
        // Focus right on the player's capital at comfortable tactical scale
        const playerCap =
          camp.cities.find((c) => c.owner === 'player') ??
          getActiveWorldCountryMap()[camp.playerCountryId ?? 'spain'];
        const hexSize = 36;
        const raw = hexToPixel(playerCap.col, playerCap.row, hexSize, 0, 0);
        camRef.current = {
          hexSize,
          panX: Math.round(w / 2 - raw.x),
          panY: Math.round(h / 2 - raw.y),
        };
        snapUnitRenderCoords();
        return;
      }

      const fitX = (w - 110) / ((camp.cols + 0.5) * SQRT3);
      const fitY = (h - 140) / (camp.rows * 1.5 + 0.5);
      const hexSize = Math.max(30, Math.min(54, Math.floor(Math.min(fitX, fitY))));
      const mapW = (camp.cols - 0.5) * SQRT3 * hexSize;
      const mapH = (camp.rows - 1) * 1.5 * hexSize;
      camRef.current = {
        hexSize,
        panX: Math.round((w - mapW) / 2 + 12),
        panY: Math.round((h - mapH) / 2 - 4),
      };
      snapUnitRenderCoords();
    },
    [snapUnitRenderCoords]
  );

  const focusHex = useCallback(
    (col: number, row: number) => {
      const host = mapHostRef.current;
      if (!host) return;
      const w = host.clientWidth || 1024;
      const h = host.clientHeight || 620;
      const { hexSize } = camRef.current;
      const raw = hexToPixel(col, row, hexSize, 0, 0);
      camRef.current.panX = Math.round(w / 2 - raw.x);
      camRef.current.panY = Math.round(h / 2 - raw.y);
      snapUnitRenderCoords();
    },
    [snapUnitRenderCoords]
  );

  useEffect(() => {
    setActiveWorldEra(selectedEraYear);
    prewarmEraFlagImages(
      getEraCountries(selectedEraYear).map((c) => c.id),
      selectedEraYear
    );
  }, [selectedEraYear]);

  useEffect(() => {
    SoundSystem.getInstance().preloadWcSamples();
    const unsub = ClinicalSettingsManager.subscribe(() => {
      clinicalRef.current = ClinicalSettingsManager.getSettings();
    });
    return () => {
      unsub();
      aiRunIdRef.current += 1;
    };
  }, []);

  const spawnFloatingText = useCallback(
    (col: number, row: number, text: string, color: string, delay = 0) => {
      const { hexSize, panX, panY } = camRef.current;
      const pt = hexToPixel(col, row, hexSize, panX, panY);
      floatingTextsRef.current.push({
        x: pt.x,
        y: pt.y - 16,
        text,
        color,
        life: 1.2,
        maxLife: 1.2,
        delay,
      });
    },
    []
  );

  const getUnitAttackImpactDelay = useCallback((uType: WcUnitType): number => {
    if (isInfantryUnit(uType)) return 0.14;
    if (isArmorUnit(uType)) return uType === 'armored_car' ? 0.16 : 0.19;
    if (uType === 'rocket_artillery') return 0.28;
    if (isArtilleryUnit(uType)) return 0.35;
    if (uType === 'submarine') return 0.33;
    return 0.29;
  }, []);

  const spawnDamagePopup = useCallback(
    (
      col: number,
      row: number,
      damage: number,
      opts?: {
        variant?: WcDamagePopupVariant;
        subLabel?: string;
        delay?: number;
      }
    ) => {
      if (damage <= 0) return;
      const { hexSize, panX, panY } = camRef.current;
      const pt = hexToPixel(col, row, hexSize, panX, panY);
      const baseY = pt.y - Math.max(22, hexSize * 0.62);
      // Slight stagger if another damage popup was just queued on the same hex
      let overlapCount = 0;
      for (let i = floatingTextsRef.current.length - 1; i >= 0; i--) {
        const existing = floatingTextsRef.current[i];
        if (
          existing.isDamagePopup &&
          Math.abs(existing.x - pt.x) < 18 &&
          Math.abs(existing.y - baseY) < 22
        ) {
          overlapCount += 1;
        }
      }
      const driftSign = overlapCount % 2 === 0 ? 1 : -1;
      const driftX = overlapCount > 0 ? driftSign * (10 + overlapCount * 6) : 0;
      const life = opts?.variant === 'nuke' ? 1.7 : opts?.variant === 'kill' ? 1.5 : 1.35;
      floatingTextsRef.current.push({
        x: pt.x + (overlapCount > 0 ? driftSign * 8 : 0),
        y: baseY - overlapCount * 10,
        text: `-${Math.round(damage)}`,
        color: '#ffffff',
        life,
        maxLife: life,
        delay: opts?.delay ?? 0,
        isDamagePopup: true,
        damageValue: Math.round(damage),
        subLabel: opts?.subLabel,
        variant: opts?.variant ?? 'normal',
        driftX,
      });
    },
    []
  );

  const spawnCombatFx = useCallback(
    (
      fromCol: number,
      fromRow: number,
      toCol: number,
      toRow: number,
      kind: WcProjectileKind,
      expColor: string,
      expRadius: number,
      opts?: {
        expKind?: WcExplosionKind;
        speed?: number;
        arcHeight?: number;
        delay?: number;
        expLife?: number;
        expDelay?: number;
        lateralOffset?: number;
        skipExplosion?: boolean;
      }
    ) => {
      const { hexSize, panX, panY } = camRef.current;
      const a = hexToPixel(fromCol, fromRow, hexSize, panX, panY);
      const b = hexToPixel(toCol, toRow, hexSize, panX, panY);
      projectilesRef.current.push({
        fromX: a.x,
        fromY: a.y,
        toX: b.x,
        toY: b.y,
        progress: 0,
        kind,
        delay: opts?.delay ?? 0,
        speed: opts?.speed ?? 3.2,
        arcHeight: opts?.arcHeight,
        lateralOffset: opts?.lateralOffset,
      });
      if (!opts?.skipExplosion) {
        const life = opts?.expLife ?? 0.52;
        explosionsRef.current.push({
          x: b.x,
          y: b.y,
          life,
          maxLife: life,
          radius: expRadius,
          color: expColor,
          kind: opts?.expKind ?? 'standard',
          delay: opts?.expDelay ?? opts?.delay ?? 0,
        });
      }
    },
    []
  );

  const spawnUnitAttackFx = useCallback(
    (attacker: WcUnit, toCol: number, toRow: number, isKill: boolean, baseDelay = 0) => {
      const { hexSize, panX, panY } = camRef.current;
      const a = hexToPixel(attacker.col, attacker.row, hexSize, panX, panY);
      const b = hexToPixel(toCol, toRow, hexSize, panX, panY);
      attacker.attackAnimTimer = 0.34;
      attacker.attackAnimAngle = Math.atan2(b.y - a.y, b.x - a.x);
      attacker.attackAnimKind = isInfantryUnit(attacker.type) ? 'lunge' : 'recoil';

      const uType = attacker.type;
      const snd = SoundSystem.getInstance();
      if (isInfantryUnit(uType)) {
        const isAutomatic =
          uType === 'assault_infantry' || uType === 'mech_infantry' || uType === 'commando';
        snd.playWcWeaponFire(isAutomatic ? 'smg' : 'rifle', baseDelay);
        const burstCount = isAutomatic ? 2 : 1;
        for (let i = 0; i < burstCount; i++) {
          const d = baseDelay + i * 0.08;
          spawnCombatFx(attacker.col, attacker.row, toCol, toRow, 'infantry_burst', '#fde047', isKill ? 24 : 16, {
            expKind: 'spark',
            speed: 5.0,
            arcHeight: 4,
            delay: d,
            expDelay: d + 0.14,
            expLife: 0.38,
            lateralOffset: burstCount > 1 ? (i === 0 ? -3 : 3) : 0,
          });
        }
      } else if (isArmorUnit(uType)) {
        const isHeavy = uType === 'heavy_tank' || uType === 'tank_destroyer';
        const isAutoCannon = uType === 'armored_car';
        snd.playWcWeaponFire(isAutoCannon ? 'autocannon' : 'tank', baseDelay);
        if (isAutoCannon) {
          for (let i = 0; i < 2; i++) {
            const d = baseDelay + i * 0.075;
            spawnCombatFx(attacker.col, attacker.row, toCol, toRow, 'tank_ap', '#fb923c', isKill ? 26 : 18, {
              expKind: 'spark',
              speed: 4.8,
              arcHeight: 4,
              delay: d,
              expDelay: d + 0.16,
              expLife: 0.44,
              lateralOffset: i === 0 ? -3 : 3,
            });
          }
        } else {
          spawnCombatFx(
            attacker.col,
            attacker.row,
            toCol,
            toRow,
            'tank_ap',
            isHeavy ? '#f97316' : '#fb923c',
            isKill ? (isHeavy ? 36 : 30) : isHeavy ? 26 : 21,
            {
              expKind: 'crater',
              speed: 4.4,
              arcHeight: 6,
              delay: baseDelay,
              expDelay: baseDelay + 0.19,
              expLife: isHeavy ? 0.62 : 0.5,
            }
          );
        }
      } else if (uType === 'rocket_artillery') {
        snd.playWcWeaponFire('rocket', baseDelay);
        const offsets = [-8, -3, 3, 8];
        for (let i = 0; i < offsets.length; i++) {
          const d = baseDelay + i * 0.065;
          spawnCombatFx(
            attacker.col,
            attacker.row,
            toCol,
            toRow,
            'rocket_salvo',
            i % 2 === 0 ? '#f97316' : '#fbbf24',
            isKill && i === offsets.length - 1 ? 34 : 20,
            {
              expKind: 'crater',
              speed: 2.9,
              arcHeight: 44 + i * 4,
              delay: d,
              expDelay: d + 0.3,
              expLife: 0.56,
              lateralOffset: offsets[i],
            }
          );
        }
      } else if (isArtilleryUnit(uType)) {
        snd.playWcWeaponFire('artillery', baseDelay);
        const isHeavyArt = uType === 'howitzer_155' || uType === 'mobile_artillery';
        spawnCombatFx(
          attacker.col,
          attacker.row,
          toCol,
          toRow,
          'artillery_arc',
          '#f97316',
          isKill ? (isHeavyArt ? 38 : 32) : isHeavyArt ? 28 : 23,
          {
            expKind: 'crater',
            speed: 2.4,
            arcHeight: uType === 'mortar_team' ? 76 : 64,
            delay: baseDelay,
            expDelay: baseDelay + 0.36,
            expLife: 0.65,
          }
        );
      } else if (uType === 'submarine') {
        snd.playWcWeaponFire('torpedo', baseDelay);
        spawnCombatFx(
          attacker.col,
          attacker.row,
          toCol,
          toRow,
          'torpedo',
          '#38bdf8',
          isKill ? 34 : 24,
          {
            expKind: 'water',
            speed: 2.6,
            arcHeight: 0,
            delay: baseDelay,
            expDelay: baseDelay + 0.34,
            expLife: 0.68,
          }
        );
      } else {
        // Surface Warships: gunboat, destroyer, cruiser, battleship
        snd.playWcWeaponFire(uType === 'gunboat' ? 'autocannon' : 'naval', baseDelay);
        const isCapital = uType === 'battleship' || uType === 'cruiser';
        const salvoCount = isCapital ? 2 : 1;
        for (let i = 0; i < salvoCount; i++) {
          const d = baseDelay + i * 0.09;
          spawnCombatFx(
            attacker.col,
            attacker.row,
            toCol,
            toRow,
            'naval_salvo',
            '#fb923c',
            isKill ? (isCapital ? 36 : 30) : isCapital ? 26 : 22,
            {
              expKind: 'water',
              speed: 2.9,
              arcHeight: 38 + i * 8,
              delay: d,
              expDelay: d + 0.3,
              expLife: 0.62,
              lateralOffset: salvoCount > 1 ? (i === 0 ? -5 : 5) : 0,
            }
          );
        }
      }
    },
    [spawnCombatFx]
  );

  const evaluateVictoryOrDefeat = useCallback((sim: WcSimState): boolean => {
    const objCities = sim.cities.filter((c) => c.isObjective);
    const noEnemyCitiesLeft = sim.cities.every((c) => c.owner !== 'enemy');
    const allObjCaptured = sim.campaign.isWorldConquest
      ? noEnemyCitiesLeft
      : objCities.length > 0 && objCities.every((c) => isFriendlyFaction(c.owner, 'player'));
    const noEnemiesLeft =
      sim.units.every((u) => u.hp <= 0 || !areHostileFactions('player', u.owner)) &&
      noEnemyCitiesLeft;

    if (allObjCaptured || noEnemiesLeft) {
      aiRunIdRef.current += 1;
      const ratio = sim.turn / Math.max(1, sim.campaign.maxTurns);
      const stars = ratio <= 0.55 ? 3 : ratio <= 0.8 ? 2 : 1;
      setEarnedStars(stars);

      const prevRec = loadWcRecord();
      const prevUnlocked = getUnlockedGenerals(prevRec);
      const prevBest = prevRec.bestTurns[sim.campaign.id];
      const nextBest = prevBest ? Math.min(prevBest, sim.turn) : sim.turn;
      const medalReward =
        (sim.campaign.isWorldConquest ? 450 : 120) +
        stars * 90 +
        sim.citiesCapturedThisRun * 15 +
        Math.floor(sim.unitsDestroyedThisRun * 4) +
        (sim.difficulty === 'veteran' ? 100 : 0);
      const updated = saveWcRecord({
        stars: {
          ...prevRec.stars,
          [sim.campaign.id]: Math.max(prevRec.stars[sim.campaign.id], stars),
        },
        bestTurns: {
          ...prevRec.bestTurns,
          [sim.campaign.id]: nextBest,
        },
        totalCitiesCaptured: prevRec.totalCitiesCaptured + sim.citiesCapturedThisRun,
        totalUnitsDestroyed: prevRec.totalUnitsDestroyed + sim.unitsDestroyedThisRun,
        worldConquestsWon:
          (prevRec.worldConquestsWon ?? 0) + (sim.campaign.isWorldConquest ? 1 : 0),
        medals: (prevRec.medals ?? WC_STARTING_MEDALS) + medalReward,
      });
      setEarnedMedalsThisMatch(medalReward);
      const nextUnlocked = getUnlockedGenerals(updated);
      const newlyEarned = (Object.keys(WC_GENERALS) as WcGeneralId[]).filter(
        (gid) => nextUnlocked.has(gid) && !prevUnlocked.has(gid)
      );
      setNewlyUnlockedGenerals(newlyEarned);
      if (newlyEarned.length > 0) {
        setConfettiBurstKey((k) => k + 1);
      }
      setRecord(updated);
      SoundSystem.getInstance().playTrialComplete();
      AchievementManager.recordStat('world_conqueror', 'wc_wins', 1);
      multiplayerClient.finishRun({
        score: sim.citiesCapturedThisRun * 200 + sim.unitsDestroyedThisRun * 50 + 1000,
        kills: sim.unitsDestroyedThisRun,
        level: sim.turn,
        hpPct: 100,
        progressPct: 100,
        statusLabel: `Victoria T.${sim.turn}`,
      });
      setActiveDrawer('none');
      setScreen('VICTORY');
      return true;
    }

    const playerHasAssets =
      sim.units.some((u) => u.hp > 0 && u.owner === 'player') ||
      sim.cities.some((c) => c.owner === 'player');

    if (!playerHasAssets || sim.turn > sim.campaign.maxTurns) {
      aiRunIdRef.current += 1;
      const prevRec = loadWcRecord();
      const consolationMedals =
        sim.citiesCapturedThisRun * 10 + Math.floor(sim.unitsDestroyedThisRun * 3);
      if (consolationMedals > 0) {
        const updated = saveWcRecord({
          totalCitiesCaptured: prevRec.totalCitiesCaptured + sim.citiesCapturedThisRun,
          totalUnitsDestroyed: prevRec.totalUnitsDestroyed + sim.unitsDestroyedThisRun,
          medals: (prevRec.medals ?? WC_STARTING_MEDALS) + consolationMedals,
        });
        setRecord(updated);
      }
      setEarnedMedalsThisMatch(consolationMedals);
      SoundSystem.getInstance().playIncorrectClick();
      AchievementManager.resetErrorFreeStreak('world_conqueror');
      multiplayerClient.finishRun({
        score: sim.citiesCapturedThisRun * 150 + sim.unitsDestroyedThisRun * 40,
        kills: sim.unitsDestroyedThisRun,
        level: sim.turn,
        hpPct: 0,
        progressPct: Math.min(
          95,
          Math.round((sim.citiesCapturedThisRun / Math.max(1, sim.cities.length)) * 100)
        ),
        eliminated: multiplayerClient.getActiveMode() === 'versus',
        statusLabel: `Derrota T.${sim.turn}`,
      });
      setActiveDrawer('none');
      setScreen('DEFEAT');
      return true;
    }

    return false;
  }, []);

  const captureHexAndCity = useCallback(
    (
      sim: WcSimState,
      unit: WcUnit,
      targetCol: number,
      targetRow: number,
      fromCol?: number,
      fromRow?: number
    ) => {
      let col = targetCol;
      let row = targetRow;
      const unitCountryId =
        unit.owner === 'player'
          ? sim.campaign.playerCountryId ?? unit.countryId
          : unit.countryId;

      const paintLandTileForUnit = (c: number, r: number) => {
        const t = sim.tiles[r]?.[c];
        if (!t || t.terrain === 'ocean') return;
        const standingHostileCity = sim.cities.some(
          (ct) =>
            ct.col === c &&
            ct.row === r &&
            areHostileFactions(unit.owner, ct.owner) &&
            ct.hp > 0
        );
        if (standingHostileCity) return;
        const origCid = sim.campaign.tileCountryMap?.[hexKey(c, r)];
        if (
          t.owner === null ||
          areHostileFactions(unit.owner, t.owner) ||
          (unitCountryId !== undefined && t.countryId !== unitCountryId && (t.owner === unit.owner || origCid === unitCountryId))
        ) {
          t.owner = unit.owner;
          if (unitCountryId) t.countryId = unitCountryId;
          markTerrainDirty();
        }
      };

      const checkMineTriggerAtHex = (c: number, r: number): boolean => {
        const mine = sim.fortifications.find(
          (f) =>
            f.hp > 0 &&
            f.type === 'landmine' &&
            f.col === c &&
            f.row === r &&
            areHostileFactions(unit.owner, f.owner)
        );
        if (!mine) return false;

        // Halt unit directly on the minefield hex and detonate!
        unit.col = c;
        unit.row = r;
        unit.hasMoved = true;
        unit.hasAttacked = true;
        mine.hp = 0;
        const tile = sim.tiles[r]?.[c];
        if (tile && tile.fortificationId === mine.id) {
          tile.fortificationId = undefined;
        }
        sim.fortifications = sim.fortifications.filter((f) => f.hp > 0);

        const isHeavyOrShip =
          isArmorUnit(unit.type) || WC_UNITS[unit.type].domain === 'sea';
        const mineDmg = Math.round(
          WC_FORTIFICATIONS.landmine.attack * (isHeavyOrShip ? 1.35 : 1)
        );
        unit.hp = Math.max(0, unit.hp - mineDmg);

        const { hexSize, panX, panY } = camRef.current;
        const pt = hexToPixel(c, r, hexSize, panX, panY);
        explosionsRef.current.push({
          x: pt.x,
          y: pt.y,
          life: 0.65,
          maxLife: 0.65,
          radius: 34,
          color: '#ef4444',
        });
        SoundSystem.getInstance().playGalagaExplosion(unit.hp <= 0);
        spawnFloatingText(c, r, `💣 ¡MINA! -${mineDmg}`, '#fb7185');

        const unitDead = unit.hp <= 0;
        if (unitDead) {
          if (unit.owner === 'enemy') {
            sim.unitsDestroyedThisRun += 1;
            if (mine.owner === 'player') sim.playerRes.gold += 20;
          } else if (unit.owner === 'player') {
            sim.playerCasualtiesThisRun += 1;
            if (sim.selectedUnitId === unit.id) sim.selectedUnitId = null;
          }
          sim.units = sim.units.filter((u) => u.hp > 0);
        }

        const uLabel = formatUnitLabel(unit, sim.campaign.isWorldConquest);
        sim.statusBanner = unitDead
          ? `💣 ¡Campo de Minas destruyó a ${uLabel} (-${mineDmg} HP)!`
          : `💣 ¡${uLabel} detonó un Campo de Minas (-${mineDmg} HP) y quedó inmovilizado!`;
        appendBattleLog(sim, {
          phase: unit.owner === 'player' ? 'player' : unit.owner === 'ally' ? 'ally' : 'enemy',
          kind: 'skirmish',
          title: `💣 Detonación de Campo de Minas`,
          detail: unitDead
            ? `${uLabel} entró en un campo minado y fue destruido (-${mineDmg} HP).`
            : `${uLabel} activó minas ocultas (-${mineDmg} HP) y detuvo su avance.`,
          col: c,
          row: r,
          defenderUnitType: unit.type,
          dmgDealt: mineDmg,
          playerCasualty: unitDead && isFriendlyFaction(unit.owner, 'player'),
          enemyCasualty: unitDead && unit.owner === 'enemy',
        });
        return true;
      };

      // Paint every hex along the movement trail (rastro) and check for mines along the path
      if (fromCol !== undefined && fromRow !== undefined && (fromCol !== col || fromRow !== row)) {
        const bonuses =
          unit.owner === 'enemy'
            ? computeTechBonuses(sim.enemyTech)
            : computeTechBonuses(sim.playerTech);
        const trailPath = computeMovementPath(
          { ...unit, col: fromCol, row: fromRow },
          col,
          row,
          sim.tiles,
          sim.units,
          sim.cities,
          true,
          bonuses,
          sim.fortifications,
          sim.weather
        );
        for (const step of trailPath) {
          if (WC_UNITS[unit.type].domain === 'land') {
            paintLandTileForUnit(step.col, step.row);
          }
          if (checkMineTriggerAtHex(step.col, step.row)) {
            col = step.col;
            row = step.row;
            if (unit.hp <= 0) return;
            break;
          }
        }
      } else {
        if (WC_UNITS[unit.type].domain === 'land') {
          paintLandTileForUnit(col, row);
        }
        if (checkMineTriggerAtHex(col, row) && unit.hp <= 0) {
          return;
        }
      }

      if (WC_UNITS[unit.type].domain === 'land') {
        paintLandTileForUnit(col, row);
      }

      const city = sim.cities.find((c) => c.col === col && c.row === row);
      if (city && areHostileFactions(unit.owner, city.owner)) {
        const previousOwner = city.owner;
        const conqueredCountryId = city.countryId;
        city.owner = unit.owner;
        if (unitCountryId) {
          city.countryId = unitCountryId;
        }
        city.hp = Math.max(40, Math.round(city.maxHp * 0.45));
        markTerrainDirty();

        const neighbors = getHexNeighbors(col, row, sim.campaign.cols, sim.campaign.rows);
        const provinceTiles = [...neighbors];
        if (sim.campaign.isWorldConquest) {
          for (const nb of neighbors) {
            for (const nb2 of getHexNeighbors(nb.col, nb.row, sim.campaign.cols, sim.campaign.rows)) {
              provinceTiles.push(nb2);
            }
          }
        }
        for (const nb of provinceTiles) {
          const nt = sim.tiles[nb.row]?.[nb.col];
          const hasHostileUnit = sim.units.some(
            (u) =>
              u.hp > 0 &&
              areHostileFactions(unit.owner, u.owner) &&
              u.col === nb.col &&
              u.row === nb.row
          );
          if (
            nt &&
            nt.terrain !== 'ocean' &&
            !nt.cityId &&
            !hasHostileUnit &&
            (nt.owner === null || areHostileFactions(unit.owner, nt.owner))
          ) {
            nt.owner = unit.owner;
            if (unitCountryId) nt.countryId = unitCountryId;
          }
        }

        // World Conquest: if a hostile nation loses its last city, the whole nation capitulates to the conqueror!
        let nationCapitulatedName: string | null = null;
        if (
          sim.campaign.isWorldConquest &&
          conqueredCountryId &&
          conqueredCountryId !== sim.campaign.playerCountryId
        ) {
          const stillHasCity = sim.cities.some(
            (c) => c.owner === previousOwner && c.countryId === conqueredCountryId
          );
          if (!stillHasCity) {
            nationCapitulatedName =
              getActiveWorldCountryMap()[conqueredCountryId]?.name ?? city.countryName ?? null;
            for (const rowArr of sim.tiles) {
              for (const t of rowArr) {
                if (
                  t.terrain !== 'ocean' &&
                  t.countryId === conqueredCountryId &&
                  t.owner === previousOwner
                ) {
                  t.owner = unit.owner;
                  if (unitCountryId) t.countryId = unitCountryId;
                }
              }
            }
            // Transfer remaining oil bases, naval ports & fortifications of the capitulated country
            for (const ob of sim.oilBases) {
              if (ob.owner === previousOwner && ob.countryId === conqueredCountryId) {
                ob.owner = unit.owner;
                if (unitCountryId) ob.countryId = unitCountryId;
              }
            }
            for (const pt of sim.ports) {
              if (pt.owner === previousOwner && pt.countryId === conqueredCountryId) {
                pt.owner = unit.owner;
                if (unitCountryId) pt.countryId = unitCountryId;
              }
            }
            for (const ft of sim.fortifications) {
              if (ft.owner === previousOwner && ft.countryId === conqueredCountryId) {
                ft.owner = unit.owner;
                if (unitCountryId) ft.countryId = unitCountryId;
              }
            }
            // Disband remaining stranded forces of the capitulated country
            sim.units = sim.units.filter(
              (u) => !(u.owner === previousOwner && u.countryId === conqueredCountryId)
            );
            if (unit.owner === 'player') {
              sim.playerRes.gold += 85;
              sim.playerRes.industry += 30;
            }
          }
        }

        if (unit.owner === 'player') {
          sim.citiesCapturedThisRun += 1;
          sim.statusBanner = nationCapitulatedName
            ? `🏆 ¡${nationCapitulatedName} ha capitulado! Territorio anexado (+85 Oro, +30 Ind)`
            : `¡${city.name} conquistada! (+${city.goldPerTurn} Oro / turno)`;
          SoundSystem.getInstance().playTargetFound();
          spawnFloatingText(
            col,
            row,
            nationCapitulatedName ? `🏆 ¡${nationCapitulatedName} Conquistado!` : `★ ¡${city.name}!`,
            '#fde047'
          );
          AchievementManager.recordStat('world_conqueror', 'wc_cities', 1);
          appendBattleLog(sim, {
            phase: 'player',
            kind: nationCapitulatedName ? 'nation_capitulation' : 'city_capture',
            title: nationCapitulatedName
              ? `¡${nationCapitulatedName} ha capitulado!`
              : `Conquista de ${city.name}`,
            detail: nationCapitulatedName
              ? `${formatUnitLabel(unit)} tomó ${city.name} y anexó toda la nación (+85 Oro, +30 Ind).`
              : `${formatUnitLabel(unit)} aseguró ${city.name} (+${city.goldPerTurn} Oro / turno).`,
            col,
            row,
            attackerUnitType: unit.type,
          });
          if (multiplayerClient.isInActiveMatch('world_conqueror')) {
            multiplayerClient.sendAction(
              'world_capture',
              {
                cityName: city.name,
                citiesCaptured: sim.citiesCapturedThisRun,
                turn: sim.turn,
              },
              `🏳️ ${multiplayerClient.getPlayerName()} capturó ${city.name}`
            );
            multiplayerClient.sendTelemetry({
              score: sim.citiesCapturedThisRun * 200 + sim.unitsDestroyedThisRun * 50 + sim.turn * 25,
              kills: sim.unitsDestroyedThisRun,
              level: sim.turn,
              hpPct: 100,
              progressPct: Math.min(
                99,
                Math.round((sim.citiesCapturedThisRun / Math.max(1, sim.cities.length)) * 100)
              ),
              statusLabel: `Turno ${sim.turn} · ${sim.cities.filter((c) => c.owner === 'player').length} Ciudades`,
            });
          }
        } else if (unit.owner === 'ally') {
          const allyNation = unit.countryId
            ? getActiveWorldCountryMap()[unit.countryId]?.name ?? 'Aliados'
            : 'Aliados';
          sim.statusBanner = nationCapitulatedName
            ? `🤝 ¡Tu aliado ${allyNation} hizo capitular a ${nationCapitulatedName}!`
            : `🤝 Tu aliado ${allyNation} tomó ${city.name}`;
          spawnFloatingText(
            col,
            row,
            nationCapitulatedName
              ? `★ ${allyNation}: ¡${nationCapitulatedName}!`
              : `★ Aliado: ${city.name}`,
            '#34d399'
          );
          appendBattleLog(sim, {
            phase: 'ally',
            kind: nationCapitulatedName ? 'nation_capitulation' : 'city_capture',
            title: nationCapitulatedName
              ? `${allyNation} doblegó a ${nationCapitulatedName}`
              : `Aliados toman ${city.name}`,
            detail: `${formatUnitLabel(unit, sim.campaign.isWorldConquest)} liberó ${city.name} para tu coalición.`,
            col,
            row,
            attackerUnitType: unit.type,
          });
        } else {
          sim.statusBanner =
            previousOwner === 'ally'
              ? `¡Alerta! El enemigo tomó la ciudad aliada de ${city.name}`
              : `¡Alerta! El enemigo tomó ${city.name}`;
          if (previousOwner === 'player') {
            SoundSystem.getInstance().playIncorrectClick();
            AchievementManager.resetErrorFreeStreak('world_conqueror');
          }
          spawnFloatingText(col, row, `¡${city.name} perdida!`, '#fb7185');
          appendBattleLog(sim, {
            phase: 'enemy',
            kind: 'city_lost',
            title: `Pérdida de ${city.name}`,
            detail: `${formatUnitLabel(unit, sim.campaign.isWorldConquest)} capturó la ciudad de ${city.name}.`,
            col,
            row,
            attackerUnitType: unit.type,
          });
        }
      }

      // Capture Oil Base (Base Petrolera) when any land unit steps onto a neutral or hostile refinery
      const oilBase = sim.oilBases.find((ob) => ob.col === col && ob.row === row);
      if (
        oilBase &&
        oilBase.owner !== unit.owner &&
        (oilBase.owner === 'neutral' || areHostileFactions(unit.owner, oilBase.owner))
      ) {
        const prevOilOwner = oilBase.owner;
        oilBase.owner = unit.owner;
        if (unit.owner === 'player' && sim.campaign.playerCountryId) {
          oilBase.countryId = sim.campaign.playerCountryId;
        } else if (unit.countryId) {
          oilBase.countryId = unit.countryId;
        }
        markTerrainDirty();

        if (unit.owner === 'player') {
          sim.playerRes.oil += 20;
          sim.statusBanner = `⛽ ¡Base Petrolera ${oilBase.name} capturada! (+${oilBase.oilPerTurn} Petróleo/turno, +20 reserva)`;
          SoundSystem.getInstance().playTargetFound();
          spawnFloatingText(col, row, `⛽ +${oilBase.oilPerTurn} Petróleo/t`, '#fb923c');
          appendBattleLog(sim, {
            phase: 'player',
            kind: 'oil_capture',
            title: `Base Petrolera: ${oilBase.name}`,
            detail: `${formatUnitLabel(unit)} aseguró ${oilBase.name} (+${oilBase.oilPerTurn} Petróleo/turno y +20 de reserva inmediata).`,
            col,
            row,
            attackerUnitType: unit.type,
          });
        } else if (unit.owner === 'ally') {
          const allyNation = unit.countryId
            ? getActiveWorldCountryMap()[unit.countryId]?.name ?? 'Aliados'
            : 'Aliados';
          sim.statusBanner = `🤝 Tu aliado ${allyNation} aseguró la base petrolera ${oilBase.name}`;
          spawnFloatingText(col, row, `⛽ Aliado: ${oilBase.name}`, '#34d399');
          appendBattleLog(sim, {
            phase: 'ally',
            kind: 'oil_capture',
            title: `Aliados toman ${oilBase.name}`,
            detail: `${formatUnitLabel(unit, sim.campaign.isWorldConquest)} tomó el yacimiento petrolero ${oilBase.name}.`,
            col,
            row,
            attackerUnitType: unit.type,
          });
        } else {
          if (prevOilOwner === 'player') {
            sim.statusBanner = `¡Alerta! El enemigo capturó tu base petrolera ${oilBase.name} (-${oilBase.oilPerTurn} Petróleo/t)`;
            SoundSystem.getInstance().playIncorrectClick();
            spawnFloatingText(col, row, `¡${oilBase.name} perdida!`, '#fb7185');
            appendBattleLog(sim, {
              phase: 'enemy',
              kind: 'oil_lost',
              title: `Pérdida de ${oilBase.name}`,
              detail: `${formatUnitLabel(unit, sim.campaign.isWorldConquest)} tomó tu base petrolera ${oilBase.name} (-${oilBase.oilPerTurn} Petróleo/turno).`,
              col,
              row,
              attackerUnitType: unit.type,
            });
          } else {
            spawnFloatingText(col, row, `⛽ ${oilBase.name}`, '#fb7185');
          }
        }
      }

      // Capture Naval Port (Puerto Naval) when any naval ship or coastal land unit enters it
      const port = sim.ports.find((p) => p.col === col && p.row === row);
      if (
        port &&
        port.owner !== unit.owner &&
        (port.owner === 'neutral' || areHostileFactions(unit.owner, port.owner))
      ) {
        const prevPortOwner = port.owner;
        port.owner = unit.owner;
        if (unitCountryId) {
          port.countryId = unitCountryId;
        }
        const portTile = sim.tiles[row]?.[col];
        if (portTile) {
          portTile.owner = unit.owner;
          if (port.countryId) portTile.countryId = port.countryId;
        }
        markTerrainDirty();

        if (unit.owner === 'player') {
          sim.statusBanner = `⚓ ¡${port.name} capturado! Haz clic en el puerto para construir buques de guerra.`;
          SoundSystem.getInstance().playTargetFound();
          spawnFloatingText(col, row, `⚓ ¡${port.name}!`, '#38bdf8');
          appendBattleLog(sim, {
            phase: 'player',
            kind: 'port_capture',
            title: `Puerto Naval: ${port.name}`,
            detail: `${formatUnitLabel(unit)} aseguró el astillero ${port.name} (Nv.${port.level}).`,
            col,
            row,
            attackerUnitType: unit.type,
          });
        } else if (unit.owner === 'ally') {
          const allyNation = unit.countryId
            ? getActiveWorldCountryMap()[unit.countryId]?.name ?? 'Aliados'
            : 'Aliados';
          sim.statusBanner = `🤝 Tu aliado ${allyNation} aseguró ${port.name}`;
          spawnFloatingText(col, row, `⚓ Aliado: ${port.name}`, '#34d399');
          appendBattleLog(sim, {
            phase: 'ally',
            kind: 'port_capture',
            title: `Aliados toman ${port.name}`,
            detail: `${formatUnitLabel(unit, sim.campaign.isWorldConquest)} capturó ${port.name}.`,
            col,
            row,
            attackerUnitType: unit.type,
          });
        } else {
          if (prevPortOwner === 'player') {
            sim.statusBanner = `¡Alerta! El enemigo capturó tu puerto ${port.name}`;
            SoundSystem.getInstance().playIncorrectClick();
            spawnFloatingText(col, row, `¡${port.name} perdido!`, '#fb7185');
            appendBattleLog(sim, {
              phase: 'enemy',
              kind: 'port_lost',
              title: `Pérdida de ${port.name}`,
              detail: `${formatUnitLabel(unit, sim.campaign.isWorldConquest)} capturó el puerto naval ${port.name}.`,
              col,
              row,
              attackerUnitType: unit.type,
            });
          } else {
            spawnFloatingText(col, row, `⚓ ${port.name}`, '#fb7185');
          }
        }
      }
    },
    [spawnFloatingText]
  );

  const executeAttack = useCallback(
    (sim: WcSimState, attacker: WcUnit, targetCol: number, targetRow: number) => {
      const defUnit =
        sim.units.find(
          (u) =>
            u.hp > 0 &&
            areHostileFactions(attacker.owner, u.owner) &&
            u.col === targetCol &&
            u.row === targetRow
        ) ?? null;
      const defCity =
        sim.cities.find(
          (c) =>
            c.col === targetCol &&
            c.row === targetRow &&
            areHostileFactions(attacker.owner, c.owner)
        ) ?? null;
      const defFort =
        sim.fortifications.find(
          (f) =>
            f.hp > 0 &&
            !WC_FORTIFICATIONS[f.type].isMine &&
            f.col === targetCol &&
            f.row === targetRow &&
            (areHostileFactions(attacker.owner, f.owner) ||
              (defUnit && isFriendlyFaction(defUnit.owner, f.owner)))
        ) ?? null;
      const targetTile = sim.tiles[targetRow]?.[targetCol];
      if (!targetTile || (!defUnit && !defCity && !defFort)) return;

      const flankingAllies = getHexNeighbors(
        targetCol,
        targetRow,
        sim.campaign.cols,
        sim.campaign.rows
      ).filter((n) =>
        sim.units.some(
          (u) =>
            u.hp > 0 &&
            u.id !== attacker.id &&
            isFriendlyFaction(u.owner, attacker.owner) &&
            u.col === n.col &&
            u.row === n.row
        )
      ).length;

      const attackerTile = sim.tiles[attacker.row]?.[attacker.col];
      const atkTech = computeTechBonuses(
        isFriendlyFaction(attacker.owner, 'player') ? sim.playerTech : sim.enemyTech
      );
      const defTech = computeTechBonuses(
        isFriendlyFaction(attacker.owner, 'player') ? sim.enemyTech : sim.playerTech
      );
      const base = estimateCombatDamage(
        attacker,
        defUnit,
        defCity,
        targetTile.terrain,
        flankingAllies,
        attackerTile?.terrain,
        atkTech,
        defTech,
        sim.units,
        defFort,
        sim.fortifications,
        sim.weather
      );

      const dmgToDefender = base.dmgToDefender;
      const dmgToCity = base.dmgToCity;
      const dmgToFort = base.dmgToFort;
      const counterDamage = base.counterDamage;

      const atkDef = WC_UNITS[attacker.type];
      const willKillTarget = Boolean(
        (defUnit && defUnit.hp - dmgToDefender <= 0) ||
          (defFort && defFort.hp - dmgToFort <= 0)
      );
      spawnUnitAttackFx(attacker, targetCol, targetRow, willKillTarget);
      const impactDelay = getUnitAttackImpactDelay(attacker.type);

      let unitDestroyed = false;
      let fortDestroyed = false;
      let enemyCasualty = false;
      let playerCasualty = false;
      if (defUnit) {
        defUnit.hp = Math.max(0, defUnit.hp - dmgToDefender);
        if (attacker.owner === 'player' && areHostileFactions('player', defUnit.owner)) {
          const isKill = defUnit.hp <= 0;
          const isCrit =
            !isKill &&
            (dmgToDefender >= 70 || Boolean(attacker.commanderBuffActive) || flankingAllies >= 2);
          defUnit.hitFlashDelay = impactDelay;
          defUnit.hitFlashTimer = 0.28;
          spawnDamagePopup(targetCol, targetRow, dmgToDefender, {
            variant: isKill ? 'kill' : isCrit ? 'crit' : 'normal',
            subLabel: isKill ? '¡BAJA!' : isCrit ? 'CRÍTICO' : undefined,
            delay: impactDelay,
          });
        } else {
          spawnFloatingText(targetCol, targetRow, `-${dmgToDefender}`, '#ff6b7a', impactDelay);
        }
        if (defUnit.hp <= 0) {
          unitDestroyed = true;
          SoundSystem.getInstance().playWcImpact('kill', impactDelay);
          if (defUnit.owner === 'enemy') {
            enemyCasualty = true;
            sim.unitsDestroyedThisRun += 1;
            if (attacker.owner === 'player') {
              sim.playerRes.gold += 20;
              sim.statusBanner = `${WC_UNITS[defUnit.type].shortName} enemigo eliminado (+20 Oro)`;
            }
          } else if (defUnit.owner === 'player') {
            playerCasualty = true;
            sim.playerCasualtiesThisRun += 1;
            AchievementManager.resetErrorFreeStreak('world_conqueror');
          } else if (defUnit.owner === 'ally') {
            playerCasualty = true;
          }
        } else {
          SoundSystem.getInstance().playWcImpact(
            isInfantryUnit(attacker.type)
              ? 'bullet'
              : atkDef.domain === 'sea'
              ? 'water'
              : 'shell',
            impactDelay
          );
        }
      }

      if (defFort && dmgToFort > 0 && areHostileFactions(attacker.owner, defFort.owner)) {
        defFort.hp = Math.max(0, defFort.hp - dmgToFort);
        const fortDef = WC_FORTIFICATIONS[defFort.type];
        if (!defUnit) {
          spawnFloatingText(targetCol, targetRow, `-${dmgToFort} ${fortDef.shortName}`, '#f59e0b');
        }
        if (defFort.hp <= 0) {
          fortDestroyed = true;
          if (targetTile.fortificationId === defFort.id) {
            targetTile.fortificationId = undefined;
          }
          if (sim.selectedFortId === defFort.id) {
            sim.selectedFortId = null;
          }
          SoundSystem.getInstance().playWcImpact('kill', impactDelay);
          if (defFort.owner === 'enemy' && attacker.owner === 'player') {
            sim.playerRes.gold += 15;
            sim.statusBanner = `💥 ¡${fortDef.name} enemigo destruido (+15 Oro)!`;
          }
        } else if (!defUnit) {
          SoundSystem.getInstance().playWcImpact(
            isInfantryUnit(attacker.type) ? 'bullet' : 'shell',
            impactDelay
          );
        }
      }

      if (defCity && dmgToCity > 0) {
        defCity.hp = Math.max(0, defCity.hp - dmgToCity);
        if (!defUnit && !defFort) {
          spawnFloatingText(targetCol, targetRow, `-${dmgToCity} Ciudad`, '#fde047');
          SoundSystem.getInstance().playWcImpact(
            isInfantryUnit(attacker.type) ? 'bullet' : 'shell',
            impactDelay
          );
        }
        if (defCity.hp === 0 && attacker.owner === 'player') {
          sim.statusBanner = `¡Defensas de ${defCity.name} caídas! Mueve una unidad dentro para capturarla.`;
        }
      }

      if (counterDamage > 0) {
        if (defUnit) {
          spawnUnitAttackFx(
            defUnit,
            attacker.col,
            attacker.row,
            attacker.hp - counterDamage <= 0,
            0.2
          );
        }
        attacker.hp = Math.max(0, attacker.hp - counterDamage);
        spawnFloatingText(attacker.col, attacker.row, `-${counterDamage}`, '#fb923c');
        if (attacker.hp <= 0) {
          if (attacker.owner === 'player') {
            playerCasualty = true;
            sim.playerCasualtiesThisRun += 1;
            AchievementManager.resetErrorFreeStreak('world_conqueror');
          } else if (attacker.owner === 'ally') {
            playerCasualty = true;
          } else {
            enemyCasualty = true;
            sim.unitsDestroyedThisRun += 1;
          }
        }
      }

      // Area-of-Effect Splash Damage (MLRS Rocket Artillery, Heavy Battleships & Konev Explosive Battery!)
      let splashHits = 0;
      const atkGen = attacker.generalId ? WC_GENERALS[attacker.generalId] : null;
      const atkGenMatches = atkGen ? doesGeneralMatchUnit(atkGen, attacker.type) : false;
      const effectiveSplashRatio =
        (atkDef.splashRatio ?? 0) +
        (atkGen?.extraSplashRatio && atkGenMatches ? atkGen.extraSplashRatio : 0);
      if (effectiveSplashRatio > 0 && (dmgToDefender > 0 || dmgToCity > 0 || dmgToFort > 0)) {
        const baseSplash = Math.max(
          10,
          Math.round(Math.max(dmgToDefender, dmgToCity, dmgToFort) * effectiveSplashRatio)
        );
        const splashNeighbors = getHexNeighbors(
          targetCol,
          targetRow,
          sim.campaign.cols,
          sim.campaign.rows
        );
        for (const nb of splashNeighbors) {
          const adjHostile = sim.units.find(
            (u) =>
              u.hp > 0 &&
              u.id !== defUnit?.id &&
              areHostileFactions(attacker.owner, u.owner) &&
              u.col === nb.col &&
              u.row === nb.row
          );
          if (!adjHostile) continue;
          splashHits += 1;
          adjHostile.hp = Math.max(0, adjHostile.hp - baseSplash);
          if (attacker.owner === 'player' && areHostileFactions('player', adjHostile.owner)) {
            adjHostile.hitFlashDelay = impactDelay + 0.08;
            adjHostile.hitFlashTimer = 0.26;
            spawnDamagePopup(nb.col, nb.row, baseSplash, {
              variant: adjHostile.hp <= 0 ? 'kill' : 'splash',
              subLabel: adjHostile.hp <= 0 ? '¡BAJA!' : 'ÁREA',
              delay: impactDelay + 0.08,
            });
          } else {
            spawnFloatingText(nb.col, nb.row, `💥 -${baseSplash}`, '#fb923c', impactDelay + 0.08);
          }
          if (adjHostile.hp <= 0) {
            if (adjHostile.owner === 'enemy') {
              enemyCasualty = true;
              sim.unitsDestroyedThisRun += 1;
              if (attacker.owner === 'player') sim.playerRes.gold += 20;
            } else if (adjHostile.owner === 'player') {
              playerCasualty = true;
              sim.playerCasualtiesThisRun += 1;
              AchievementManager.resetErrorFreeStreak('world_conqueror');
            } else if (adjHostile.owner === 'ally') {
              playerCasualty = true;
            }
          }
        }
      }

      sim.units = sim.units.filter((u) => u.hp > 0);
      sim.fortifications = sim.fortifications.filter((f) => f.hp > 0);
      attacker.commanderBuffActive = false;

      // Close-quarters land victory immediately claims the cleared enemy border hex for the attacker's country
      if (
        (unitDestroyed || fortDestroyed) &&
        attacker.hp > 0 &&
        atkDef.domain === 'land' &&
        hexDistance(attacker.col, attacker.row, targetCol, targetRow) === 1
      ) {
        const targetTile = sim.tiles[targetRow]?.[targetCol];
        const standingHostileCity =
          defCity && areHostileFactions(attacker.owner, defCity.owner) && defCity.hp > 0;
        const standingHostileFort =
          defFort && areHostileFactions(attacker.owner, defFort.owner) && defFort.hp > 0;
        if (
          targetTile &&
          targetTile.terrain !== 'ocean' &&
          !standingHostileCity &&
          !standingHostileFort
        ) {
          const atkCountryId =
            attacker.owner === 'player'
              ? sim.campaign.playerCountryId ?? attacker.countryId
              : attacker.countryId;
          targetTile.owner = attacker.owner;
          if (atkCountryId) targetTile.countryId = atkCountryId;
          markTerrainDirty();
        }
      }

      if (unitDestroyed && attacker.hp > 0 && atkGen?.healOnKill) {
        const healAmt = Math.min(atkGen.healOnKill, attacker.maxHp - attacker.hp);
        if (healAmt > 0) {
          attacker.hp += healAmt;
          spawnFloatingText(attacker.col, attacker.row, `+${healAmt} HP ★`, '#4ade80');
        }
      }

      let triggeredBlitz = false;
      const canBlitz =
        Boolean(atkDef.blitzkrieg) || Boolean(atkGen?.grantsBlitzkrieg && atkGenMatches);
      if ((unitDestroyed || fortDestroyed) && attacker.hp > 0 && canBlitz) {
        triggeredBlitz = true;
        attacker.hasAttacked = false;
        attacker.hasMoved = true;
        spawnFloatingText(attacker.col, attacker.row, '⚡ BLITZKRIEG!', '#fde047');
        if (attacker.owner === 'player') {
          sim.statusBanner = '⚡ ¡BLITZKRIEG! Tu unidad puede atacar de nuevo en este turno.';
          AchievementManager.recordStat('world_conqueror', 'wc_blitz', 1);
        }
      } else {
        attacker.hasAttacked = true;
        attacker.hasMoved = true;
      }

      const atkLabel = formatUnitLabel(attacker, sim.campaign.isWorldConquest);
      const targetLabel = defUnit
        ? formatUnitLabel(defUnit, sim.campaign.isWorldConquest)
        : defFort
        ? WC_FORTIFICATIONS[defFort.type].name
        : defCity
        ? `ciudad de ${defCity.name}`
        : 'objetivo';
      const detailParts: string[] = [];
      if (defUnit && dmgToDefender > 0) {
        detailParts.push(
          unitDestroyed
            ? `Infligió -${dmgToDefender} HP (unidad eliminada)`
            : `Infligió -${dmgToDefender} HP (${defUnit.hp}/${defUnit.maxHp} rest.)`
        );
      }
      if (defFort && dmgToFort > 0 && areHostileFactions(attacker.owner, defFort.owner)) {
        const fName = WC_FORTIFICATIONS[defFort.type].shortName;
        detailParts.push(
          fortDestroyed
            ? `${fName} destruido (-${dmgToFort} HP)`
            : `Daño a ${fName} (-${dmgToFort} HP)`
        );
      }
      if (defCity && dmgToCity > 0) {
        detailParts.push(
          defCity.hp === 0
            ? `Defensas de ${defCity.name} destruidas (-${dmgToCity})`
            : `Asedio a ${defCity.name} (-${dmgToCity} HP)`
        );
      }
      if (counterDamage > 0) {
        detailParts.push(
          attacker.hp <= 0
            ? `Contraataque letal -${counterDamage} HP (atacante caído)`
            : `Contraataque -${counterDamage} HP`
        );
      }
      if (splashHits > 0) {
        detailParts.push(`Daño en área a ${splashHits} unidad${splashHits > 1 ? 'es' : ''} adyacente${splashHits > 1 ? 's' : ''}`);
      }
      if (triggeredBlitz) {
        detailParts.push('Blitzkrieg activado');
      }

      appendBattleLog(sim, {
        phase:
          attacker.owner === 'player'
            ? 'player'
            : attacker.owner === 'ally'
            ? 'ally'
            : 'enemy',
        kind: 'skirmish',
        title: `${atkLabel} vs ${targetLabel}`,
        detail: detailParts.join(' • '),
        col: targetCol,
        row: targetRow,
        attackerUnitType: attacker.type,
        defenderUnitType: defUnit?.type,
        dmgDealt: dmgToDefender > 0 ? dmgToDefender : dmgToFort > 0 ? dmgToFort : undefined,
        counterDmg: counterDamage > 0 ? counterDamage : undefined,
        cityDmg: dmgToCity > 0 ? dmgToCity : undefined,
        playerCasualty,
        enemyCasualty,
        blitzkrieg: triggeredBlitz,
      });

      if (attacker.hp <= 0 && sim.selectedUnitId === attacker.id) {
        sim.selectedUnitId = null;
      }
    },
    [getUnitAttackImpactDelay, spawnDamagePopup, spawnFloatingText, spawnUnitAttackFx]
  );

  const executeFortAttack = useCallback(
    (sim: WcSimState, fort: WcFortification, targetCol: number, targetRow: number) => {
      if (fort.hp <= 0 || fort.hasAttacked) return;
      const fortDef = WC_FORTIFICATIONS[fort.type];
      if (fortDef.isMine || fortDef.attack <= 0) return;

      const defUnit =
        sim.units.find(
          (u) =>
            u.hp > 0 &&
            areHostileFactions(fort.owner, u.owner) &&
            u.col === targetCol &&
            u.row === targetRow
        ) ?? null;
      const defCity =
        sim.cities.find(
          (c) =>
            c.col === targetCol &&
            c.row === targetRow &&
            areHostileFactions(fort.owner, c.owner) &&
            c.hp > 0
        ) ?? null;
      const defFort =
        sim.fortifications.find(
          (f) =>
            f.hp > 0 &&
            f.id !== fort.id &&
            !WC_FORTIFICATIONS[f.type].isMine &&
            f.col === targetCol &&
            f.row === targetRow &&
            (areHostileFactions(fort.owner, f.owner) ||
              (defUnit && isFriendlyFaction(defUnit.owner, f.owner)))
        ) ?? null;
      const targetTile = sim.tiles[targetRow]?.[targetCol];
      if (!targetTile || (!defUnit && !defCity && !defFort)) return;

      const est = estimateFortificationFireDamage(
        fort,
        defUnit,
        defCity,
        defFort,
        targetTile.terrain
      );

      const isCoastal = fort.type === 'coastal_gun';
      SoundSystem.getInstance().playWcWeaponFire(isCoastal ? 'naval' : 'autocannon');
      spawnCombatFx(
        fort.col,
        fort.row,
        targetCol,
        targetRow,
        isCoastal ? 'naval_salvo' : 'fort_fire',
        '#f59e0b',
        isCoastal ? 30 : 24,
        {
          expKind: isCoastal ? 'water' : 'crater',
          speed: isCoastal ? 2.9 : 4.2,
          arcHeight: isCoastal ? 38 : 8,
          expDelay: isCoastal ? 0.3 : 0.18,
          expLife: 0.56,
        }
      );

      const fortImpactDelay = isCoastal ? 0.3 : 0.18;
      let enemyCasualty = false;
      let playerCasualty = false;
      if (defUnit && est.dmgToUnit > 0) {
        defUnit.hp = Math.max(0, defUnit.hp - est.dmgToUnit);
        if (fort.owner === 'player' && areHostileFactions('player', defUnit.owner)) {
          defUnit.hitFlashDelay = fortImpactDelay;
          defUnit.hitFlashTimer = 0.28;
          spawnDamagePopup(targetCol, targetRow, est.dmgToUnit, {
            variant: defUnit.hp <= 0 ? 'kill' : 'normal',
            subLabel: defUnit.hp <= 0 ? '¡BAJA!' : 'FORTIF.',
            delay: fortImpactDelay,
          });
        } else {
          spawnFloatingText(targetCol, targetRow, `💥 -${est.dmgToUnit}`, '#fb7185', fortImpactDelay);
        }
        if (defUnit.hp <= 0) {
          SoundSystem.getInstance().playWcImpact('kill', fortImpactDelay);
          if (defUnit.owner === 'enemy') {
            enemyCasualty = true;
            sim.unitsDestroyedThisRun += 1;
            if (fort.owner === 'player') sim.playerRes.gold += 20;
          } else if (defUnit.owner === 'player') {
            playerCasualty = true;
            sim.playerCasualtiesThisRun += 1;
          }
        } else {
          SoundSystem.getInstance().playWcImpact(isCoastal ? 'water' : 'shell', fortImpactDelay);
        }
      }
      if (defFort && est.dmgToFort > 0 && areHostileFactions(fort.owner, defFort.owner)) {
        defFort.hp = Math.max(0, defFort.hp - est.dmgToFort);
        if (!defUnit) {
          spawnFloatingText(targetCol, targetRow, `-${est.dmgToFort}`, '#f59e0b');
        }
        if (defFort.hp <= 0 && targetTile.fortificationId === defFort.id) {
          targetTile.fortificationId = undefined;
        }
      }
      if (defCity && est.dmgToCity > 0) {
        defCity.hp = Math.max(0, defCity.hp - est.dmgToCity);
        if (!defUnit && !defFort) {
          spawnFloatingText(targetCol, targetRow, `-${est.dmgToCity} Ciudad`, '#fde047');
        }
      }

      fort.hasAttacked = true;
      sim.units = sim.units.filter((u) => u.hp > 0);
      sim.fortifications = sim.fortifications.filter((f) => f.hp > 0);

      const targetName = defUnit
        ? formatUnitLabel(defUnit, sim.campaign.isWorldConquest)
        : defFort
        ? WC_FORTIFICATIONS[defFort.type].name
        : defCity
        ? defCity.name
        : 'objetivo';
      if (fort.owner === 'player') {
        sim.statusBanner = `🏰 ${fortDef.name} bombardeó a ${targetName} (-${
          est.dmgToUnit || est.dmgToFort || est.dmgToCity
        } HP).`;
      }
      appendBattleLog(sim, {
        phase: fort.owner === 'player' ? 'player' : fort.owner === 'ally' ? 'ally' : 'enemy',
        kind: 'skirmish',
        title: `${fortDef.name} → ${targetName}`,
        detail: `Fuego de fortificación: -${
          est.dmgToUnit || est.dmgToFort || est.dmgToCity
        } HP.`,
        col: targetCol,
        row: targetRow,
        defenderUnitType: defUnit?.type,
        dmgDealt: est.dmgToUnit > 0 ? est.dmgToUnit : undefined,
        cityDmg: est.dmgToCity > 0 ? est.dmgToCity : undefined,
        enemyCasualty,
        playerCasualty,
      });
    },
    [spawnCombatFx, spawnDamagePopup, spawnFloatingText]
  );

  const handleDeleteSavedMatch = useCallback(() => {
    aiRunIdRef.current += 1;
    deleteActiveWcMatch();
    simRef.current = null;
    hasRestoredCameraRef.current = false;
    setConfirmDeleteSavedMatch(false);
    setBlockedNewMatchAttempt(null);
    setActiveDrawer('none');
    setShowTutorialModal(false);
    setShowCampaignBriefingModal(false);
    setScreen('TITLE_MENU');
    SoundSystem.getInstance().playButtonClick();
    setUiTick((t) => t + 1);
  }, []);

  const handleResumeSavedMatch = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    if (sim.campaign.isWorldConquest && sim.campaign.worldEraYear) {
      setActiveWorldEra(sim.campaign.worldEraYear as WcHistoricalYear);
      setSelectedEraYear(sim.campaign.worldEraYear as WcHistoricalYear);
    }
    if (sim.campaign.playerCountryId) {
      setSelectedCountryId(sim.campaign.playerCountryId);
    }
    hasRestoredCameraRef.current = true;
    markTerrainDirty();
    stateRevisionRef.current += 1;
    setConfirmDeleteSavedMatch(false);
    setBlockedNewMatchAttempt(null);
    SoundSystem.getInstance().playButtonClick();
    setScreen('PLAYING');
    saveActiveWcMatch(simRef.current, camRef.current);
    setUiTick((t) => t + 1);
  }, [markTerrainDirty]);

  const startCampaign = useCallback(
    (
      campaignId: WcCampaignId,
      chosenDifficulty?: WcDifficulty,
      worldCountryId?: string,
      eraYear?: WcHistoricalYear,
      forceReplaceSavedMatch = false
    ) => {
      const targetEra = eraYear ?? selectedEraYear;
      const targetCountry = worldCountryId ?? selectedCountryId;
      const diff = chosenDifficulty ?? difficulty;

      // Protect active saved match unless the player explicitly decides to delete it!
      if (simRef.current && !forceReplaceSavedMatch) {
        const currentSim = simRef.current;
        const isSameMatch =
          currentSim.campaign.id === campaignId &&
          (!currentSim.campaign.isWorldConquest ||
            (currentSim.campaign.playerCountryId === targetCountry &&
              (currentSim.campaign.worldEraYear ?? 1939) === targetEra));

        if (isSameMatch && screenRef.current === 'TITLE_MENU') {
          handleResumeSavedMatch();
          return;
        }

        const targetLabel =
          campaignId === 'world_conquest'
            ? `Conquista Mundial ${targetEra} (${
                getEraCountryMap(targetEra)[resolveEraSovereign(targetCountry, targetEra)]?.name ??
                targetCountry
              })`
            : WC_CAMPAIGNS.find((c) => c.id === campaignId)?.title ?? campaignId;

        setBlockedNewMatchAttempt({
          label: targetLabel,
          campaignId,
          difficulty: diff,
          worldCountryId: targetCountry,
          eraYear: targetEra,
        });
        setConfirmDeleteSavedMatch(true);
        SoundSystem.getInstance().playIncorrectClick();
        if (titleMenuTopRef.current) {
          titleMenuTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        return;
      }

      if (campaignId === 'world_conquest') {
        setActiveWorldEra(targetEra);
      }
      const camp =
        campaignId === 'world_conquest'
          ? buildWorldConquestCampaign(targetCountry, targetEra)
          : WC_CAMPAIGNS.find((c) => c.id === campaignId) ?? WC_CAMPAIGNS[0];
      aiRunIdRef.current += 1;
      projectilesRef.current = [];
      explosionsRef.current = [];
      floatingTextsRef.current = [];

      const unlockedSet = getUnlockedGenerals(loadWcRecord());
      setNewlyUnlockedGenerals([]);
      const built = buildCampaignState(camp, diff, unlockedSet);
      const initWeather = pickNextDynamicWeather(camp, 1);
      simRef.current = {
        campaign: camp,
        difficulty: diff,
        turn: 1,
        phase: 'player',
        tiles: built.tiles,
        cities: built.cities,
        oilBases: built.oilBases,
        ports: built.ports,
        fortifications: built.fortifications,
        units: built.units,
        playerRes: built.playerRes,
        enemyRes: built.enemyRes,
        playerTech: createEmptyTechTree(),
        enemyTech: createEmptyTechTree(),
        nextUnitNum: built.units.length + 1,
        nextFortNum: built.fortifications.length + 1,
        selectedUnitId: null,
        selectedCityId: null,
        selectedOilBaseId: null,
        selectedPortId: null,
        selectedFortId: null,
        inspectedHex: null,
        activeAirOp: null,
        activeFortBuild: null,
        citiesCapturedThisRun: 0,
        unitsDestroyedThisRun: 0,
        playerCasualtiesThisRun: 0,
        battleLog: [],
        nextBattleLogId: 1,
        statusBanner: camp.briefing,
        weather: camp.initialWeather ?? initWeather.current,
        weatherForecast: initWeather.next,
      };

      hasRestoredCameraRef.current = false;
      setConfirmDeleteSavedMatch(false);
      setBlockedNewMatchAttempt(null);
      markTerrainDirty();
      stateRevisionRef.current += 1;
      SoundSystem.getInstance().playButtonClick();
      setActiveDrawer('none');
      setListTab('units');
      setHistoryFilter('all');
      setSeenHistoryCount(0);
      setScreen('PLAYING');
      const isOnlineWc = multiplayerClient.isInActiveMatch('world_conqueror');
      const hasCampaignBriefing =
        !isOnlineWc &&
        !camp.isWorldConquest &&
        Boolean(camp.briefingDialog && camp.briefingDialog.length > 0);
      setShowCampaignBriefingModal(hasCampaignBriefing);
      setShowTutorialModal(
        !isOnlineWc && !hasCampaignBriefing && TutorialModeManager.isEnabled('world_conqueror')
      );

      requestAnimationFrame(() => {
        centerMap(camp);
        saveActiveWcMatch(simRef.current, camRef.current);
      });
      bumpUi();
    },
    [bumpUi, centerMap, difficulty, handleResumeSavedMatch, selectedCountryId, selectedEraYear]
  );

  const handleSwitchEraInGame = useCallback(
    (newYear: WcHistoricalYear) => {
      const sim = simRef.current;
      if (sim && (sim.campaign.worldEraYear ?? 1939) === newYear) {
        return;
      }
      const currentCountry = sim?.campaign.playerCountryId ?? selectedCountryId;
      const resolvedCountryId = resolveEraSovereign(currentCountry, newYear);
      startCampaign(
        'world_conquest',
        sim?.difficulty ?? difficulty,
        resolvedCountryId,
        newYear
      );
    },
    [difficulty, selectedCountryId, startCampaign]
  );

  // Auto-start synchronized seeded campaign on mount or online match:start
  useEffect(() => {
    const launchOnlineCampaign = () => {
      if (!multiplayerClient.isInActiveMatch('world_conqueror')) return;
      const seed = multiplayerClient.getRoomSeed();
      const idx = Math.abs(seed) % Math.min(4, WC_CAMPAIGNS.length);
      const campaign = WC_CAMPAIGNS[idx] ?? WC_CAMPAIGNS[0];
      startCampaign(campaign.id, 'normal', undefined, undefined, true);
    };
    launchOnlineCampaign();
    const unsubStart = multiplayerClient.onMatchStart((room) => {
      if (room.gameId === 'world_conqueror') {
        launchOnlineCampaign();
      }
    });
    const unsubRelay = multiplayerClient.onActionRelay((relay) => {
      const sim = simRef.current;
      if (!sim) return;
      if (relay.kind === 'world_capture') {
        const cityName = String(relay.payload.cityName || 'una ciudad');
        sim.statusBanner = `🌐 ${relay.playerName} capturó ${cityName} (${Number(relay.payload.citiesCaptured || 0)} conquistas)`;
        bumpUi();
      }
    });
    return () => {
      unsubStart();
      unsubRelay();
    };
  }, [bumpUi, startCampaign]);

  useEffect(() => {
    if (screen !== 'PLAYING') return;
    const host = mapHostRef.current;
    if (!host) return;
    const ro = new ResizeObserver(() => {
      if (!hasRestoredCameraRef.current) {
        centerMap();
      }
    });
    ro.observe(host);
    const id = window.setTimeout(() => {
      if (!hasRestoredCameraRef.current) {
        centerMap();
        saveActiveWcMatch(simRef.current, camRef.current);
      }
    }, 60);
    return () => {
      ro.disconnect();
      window.clearTimeout(id);
    };
  }, [screen, isFullscreen, centerMap]);

  // Adaptive On-Demand Canvas 2D loop:
  // - 0 FPS when tab is hidden, full modal is open, or completely idle in Eco mode (clear weather)
  // - Smooth 30 FPS (18 FPS idle weather) + DPR 1 in Eco mode; 60 FPS active / 15 FPS idle in HD
  useEffect(() => {
    if (screen !== 'PLAYING') return;
    let rafId = 0;
    let lastTs = performance.now();
    let lastRenderTs = 0;
    let cachedCanvasEl: HTMLCanvasElement | null = null;
    let cachedCtx: CanvasRenderingContext2D | null = null;
    let slowFrameCount = 0;
    let avgFrameCostMs = 12;
    let lastFrameSig = '';

    const loop = (now: number) => {
      if (typeof document !== 'undefined' && document.hidden) {
        lastTs = now;
        rafId = requestAnimationFrame(loop);
        return;
      }
      const isLowPower = lowPowerRef.current;
      // In Eco mode, cap active frame rate cleanly at ~40 FPS (24ms)
      if (isLowPower && now - lastRenderTs < 24) {
        rafId = requestAnimationFrame(loop);
        return;
      }
      const frameStart = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const sim = simRef.current;
      const canvas = canvasRef.current;
      const host = mapHostRef.current;

      if (sim && canvas && host) {
        if (screenRef.current === 'PLAYING') {
          AchievementManager.tickErrorFree('world_conqueror', dt * 1000);
        }

        // Pause canvas rendering completely while a full-screen modal covers the map
        if (fullModalOpenRef.current && lastFrameSig !== '') {
          rafId = requestAnimationFrame(loop);
          return;
        }

        // Crisp adaptive DPR governed by PerformanceManager (HIGH / MEDIUM / LOW)
        const qProfile = PerformanceManager.getProfile();
        const dpr = isLowPower
          ? Math.min(1, qProfile.maxDpr)
          : Math.min(window.devicePixelRatio || 1, qProfile.maxDpr);
        const w = Math.max(320, host.clientWidth);
        const h = Math.max(320, host.clientHeight);
        const targetW = Math.round(w * dpr);
        const targetH = Math.round(h * dpr);
        let resized = false;
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
          resized = true;
        }

        if (cachedCanvasEl !== canvas) {
          cachedCanvasEl = canvas;
          cachedCtx = canvas.getContext('2d', { alpha: false });
          resized = true;
        }
        const ctx = cachedCtx;
        if (ctx) {
          const { hexSize, panX, panY } = camRef.current;
          const lerpSpeed = Math.min(1, dt * (isLowPower ? 16 : 12));
          let anyUnitMoving = false;
          for (let i = 0; i < sim.units.length; i++) {
            const u = sim.units[i];
            if (u.hp <= 0) continue;
            if (u.attackAnimTimer && u.attackAnimTimer > 0) {
              u.attackAnimTimer = Math.max(0, u.attackAnimTimer - dt);
              anyUnitMoving = true;
            }
            if (u.hitFlashDelay && u.hitFlashDelay > 0) {
              u.hitFlashDelay = Math.max(0, u.hitFlashDelay - dt);
              anyUnitMoving = true;
            } else if (u.hitFlashTimer && u.hitFlashTimer > 0) {
              u.hitFlashTimer = Math.max(0, u.hitFlashTimer - dt);
              anyUnitMoving = true;
            }
            const target = hexToPixel(u.col, u.row, hexSize, panX, panY);
            if (u.renderX === undefined || u.renderY === undefined) {
              u.renderX = target.x;
              u.renderY = target.y;
            } else if (u.renderX !== target.x || u.renderY !== target.y) {
              anyUnitMoving = true;
              u.renderX += (target.x - u.renderX) * lerpSpeed;
              u.renderY += (target.y - u.renderY) * lerpSpeed;
              const dx = target.x - u.renderX;
              const dy = target.y - u.renderY;
              if (dx * dx + dy * dy < 0.36) {
                u.renderX = target.x;
                u.renderY = target.y;
              }
            }
          }

          const hasFx =
            projectilesRef.current.length > 0 ||
            explosionsRef.current.length > 0 ||
            floatingTextsRef.current.length > 0;

          for (let i = projectilesRef.current.length - 1; i >= 0; i--) {
            const p = projectilesRef.current[i];
            if (p.delay && p.delay > 0) {
              p.delay = Math.max(0, p.delay - dt);
              continue;
            }
            p.progress += dt * (p.speed ?? 3.2);
            if (p.progress >= 1) {
              projectilesRef.current.splice(i, 1);
            }
          }
          for (let i = explosionsRef.current.length - 1; i >= 0; i--) {
            const e = explosionsRef.current[i];
            if (e.delay && e.delay > 0) {
              e.delay = Math.max(0, e.delay - dt);
              continue;
            }
            e.life -= dt;
            if (e.life <= 0) {
              explosionsRef.current.splice(i, 1);
            }
          }
          for (let i = floatingTextsRef.current.length - 1; i >= 0; i--) {
            const ft = floatingTextsRef.current[i];
            if (ft.delay && ft.delay > 0) {
              ft.delay = Math.max(0, ft.delay - dt);
              continue;
            }
            ft.life -= dt;
            if (ft.life <= 0) {
              floatingTextsRef.current.splice(i, 1);
            }
          }

          const clin = clinicalRef.current;
          const hov = hoveredHexRef.current;
          const frameSig = `${w}x${h}|${dpr}|${isLowPower ? 1 : 0}|${terrainVersionRef.current}|${stateRevisionRef.current}|${Math.round(panX * 2)}|${Math.round(panY * 2)}|${Math.round(hexSize * 4)}|${hov ? `${hov.col},${hov.row}` : ''}|${sim.selectedUnitId ?? ''}|${sim.selectedCityId ?? ''}|${sim.selectedOilBaseId ?? ''}|${sim.selectedPortId ?? ''}|${sim.selectedFortId ?? ''}|${sim.activeAirOp ?? ''}|${sim.activeFortBuild ?? ''}|${sim.weather}|${clin.fellowEyeContrast}|${clin.amblyopicEye}`;
          const isStaticFrame = !resized && !anyUnitMoving && !hasFx && frameSig === lastFrameSig;

          if (isStaticFrame) {
            // Idle map: gently pace redraws to keep smooth animations while saving CPU/GPU/battery
            if (isLowPower) {
              // In Eco mode with clear weather: ~10 FPS gentle pulse; with weather: ~24 FPS (42ms)
              const idleStep = sim.weather === 'clear' ? 100 : 42;
              if (now - lastRenderTs < idleStep) {
                rafId = requestAnimationFrame(loop);
                return;
              }
            } else {
              // In HD mode when stationary with clear weather: pace idle pulses at ~24 FPS (42ms)
              if (sim.weather === 'clear' && now - lastRenderTs < 42) {
                rafId = requestAnimationFrame(loop);
                return;
              }
            }
          }

          lastFrameSig = frameSig;
          lastRenderTs = now;
          ctx.save();
          ctx.scale(dpr, dpr);

          // Fast-path tactical cache: skip recomputing boardHash when stateRevision hasn't changed!
          const curStateRev = stateRevisionRef.current + terrainVersionRef.current * 100003;
          let reachableHexes = tacticalCacheRef.current.reachableHexes;
          let attackableHexes = tacticalCacheRef.current.attackableHexes;
          let airTargetHexes = tacticalCacheRef.current.airTargetHexes;
          let fortBuildHexes = tacticalCacheRef.current.fortBuildHexes;

          if (tacticalCacheRef.current.stateRev !== curStateRev) {
            const selUnit =
              sim.phase === 'player' && sim.selectedUnitId
                ? sim.units.find((u) => u.id === sim.selectedUnitId && u.owner === 'player') ?? null
                : null;
            const selCity =
              sim.phase === 'player' && sim.selectedCityId
                ? sim.cities.find((c) => c.id === sim.selectedCityId) ?? null
                : null;
            const selFort =
              sim.phase === 'player' && sim.selectedFortId
                ? sim.fortifications.find(
                    (f) => f.id === sim.selectedFortId && f.hp > 0 && f.owner === 'player'
                  ) ?? null
                : null;

            if (!selUnit && !selFort && !sim.activeAirOp && !sim.activeFortBuild) {
              tacticalCacheRef.current = {
                key: 'EMPTY',
                stateRev: curStateRev,
                reachableHexes: new Set<string>(),
                attackableHexes: new Set<string>(),
                airTargetHexes: new Set<string>(),
                fortBuildHexes: new Set<string>(),
              };
            } else {
              let boardHash = 2166136261;
              for (let i = 0; i < sim.units.length; i++) {
                const u = sim.units[i];
                if (u.hp <= 0) continue;
                const oCode =
                  u.owner === 'player' ? 1 : u.owner === 'ally' ? 2 : u.owner === 'enemy' ? 3 : 4;
                boardHash = Math.imul(
                  boardHash ^ ((u.col << 11) ^ (u.row << 3) ^ oCode),
                  16777619
                );
              }
              for (let i = 0; i < sim.cities.length; i++) {
                const c = sim.cities[i];
                const oCode =
                  c.owner === 'player' ? 1 : c.owner === 'ally' ? 2 : c.owner === 'enemy' ? 3 : 4;
                boardHash = Math.imul(boardHash ^ ((i << 3) ^ oCode), 16777619);
              }
              for (let i = 0; i < sim.fortifications.length; i++) {
                const ft = sim.fortifications[i];
                if (ft.hp <= 0) continue;
                const oCode =
                  ft.owner === 'player' ? 1 : ft.owner === 'ally' ? 2 : ft.owner === 'enemy' ? 3 : 4;
                boardHash = Math.imul(
                  boardHash ^ ((ft.col << 10) ^ (ft.row << 2) ^ oCode ^ (ft.hasAttacked ? 7 : 0)),
                  16777619
                );
              }
              let techSig = '';
              for (const tid of ALL_TECH_NODE_IDS) {
                if (sim.playerTech[tid]) techSig += tid[0];
              }
              const tacticalKey = `${sim.campaign.id}|${sim.turn}|${sim.phase}|${sim.weather}|${sim.selectedUnitId ?? ''}|${sim.selectedCityId ?? ''}|${sim.selectedFortId ?? ''}|${sim.activeAirOp ?? ''}|${sim.activeFortBuild ?? ''}|${selUnit ? `${selUnit.col},${selUnit.row},${selUnit.hasMoved ? 1 : 0},${selUnit.hasAttacked ? 1 : 0},${selUnit.hp}` : ''}|${boardHash >>> 0}|${techSig}`;

              if (tacticalCacheRef.current.key !== tacticalKey) {
                const loopPlayerBonuses = computeTechBonuses(sim.playerTech);
                tacticalCacheRef.current = {
                  key: tacticalKey,
                  stateRev: curStateRev,
                  reachableHexes:
                    selUnit && !selUnit.hasMoved && !sim.activeAirOp && !sim.activeFortBuild
                      ? computeReachableHexes(
                          selUnit,
                          sim.tiles,
                          sim.units,
                          sim.cities,
                          true,
                          loopPlayerBonuses,
                          sim.fortifications,
                          sim.weather
                        )
                      : new Set<string>(),
                  attackableHexes:
                    selUnit && !sim.activeAirOp && !sim.activeFortBuild
                      ? computeAttackableHexes(selUnit, sim.units, sim.cities, sim.fortifications)
                      : selFort && !sim.activeAirOp && !sim.activeFortBuild
                      ? computeFortAttackableHexes(
                          selFort,
                          sim.units,
                          sim.cities,
                          sim.fortifications
                        )
                      : new Set<string>(),
                  airTargetHexes: sim.activeAirOp
                    ? computeAirTargetHexes(
                        selCity,
                        sim.activeAirOp,
                        sim.tiles,
                        sim.units,
                        sim.cities,
                        sim.fortifications
                      )
                    : new Set<string>(),
                  fortBuildHexes: sim.activeFortBuild
                    ? computeFortBuildHexes(sim, sim.activeFortBuild)
                    : new Set<string>(),
                };
              } else {
                tacticalCacheRef.current.stateRev = curStateRev;
              }
            }
            reachableHexes = tacticalCacheRef.current.reachableHexes;
            attackableHexes = tacticalCacheRef.current.attackableHexes;
            airTargetHexes = tacticalCacheRef.current.airTargetHexes;
            fortBuildHexes = tacticalCacheRef.current.fortBuildHexes;
          }

          renderWorldConquerorMap({
            ctx,
            width: w,
            height: h,
            campaign: sim.campaign,
            tiles: sim.tiles,
            cities: sim.cities,
            oilBases: sim.oilBases,
            ports: sim.ports,
            fortifications: sim.fortifications,
            units: sim.units,
            hexSize,
            panX,
            panY,
            timeSec: now / 1000,
            selectedUnitId: sim.selectedUnitId,
            selectedCityId: sim.selectedCityId,
            selectedOilBaseId: sim.selectedOilBaseId,
            selectedPortId: sim.selectedPortId,
            selectedFortId: sim.selectedFortId,
            hoveredHex: hoveredHexRef.current,
            reachableHexes,
            attackableHexes,
            airTargetHexes,
            fortBuildHexes,
            activeAirOp: sim.activeAirOp,
            activeFortBuild: sim.activeFortBuild,
            projectiles: projectilesRef.current,
            explosions: explosionsRef.current,
            floatingTexts: floatingTextsRef.current,
            fellowOpacity: Math.max(0.2, Math.min(1, clin.fellowEyeContrast / 100)),
            amblyopicLeft: clin.amblyopicEye === 'LEFT',
            weather: sim.weather,
            terrainVersion: terrainVersionRef.current,
            lowPowerMode: isLowPower,
          });

          ctx.restore();

          // Live Strategic Minimap — ONLY redraws when territory changes OR camera pans/zooms!
          const mm = minimapCanvasRef.current;
          if (mm && mm.offsetParent !== null) {
            const mw = mm.width;
            const mh = mm.height;
            const viewportSig = `${terrainVersionRef.current}|${Math.round(panX)}|${Math.round(panY)}|${Math.round(hexSize * 2)}|${w}x${h}`;

            if (minimapCacheRef.current.lastViewportSig !== viewportSig) {
              const mctx = mm.getContext('2d');
              if (mctx) {
                let cache = minimapCacheRef.current.canvas;
                if (!cache || cache.width !== mw || cache.height !== mh) {
                  cache = document.createElement('canvas');
                  cache.width = mw;
                  cache.height = mh;
                  minimapCacheRef.current.canvas = cache;
                  minimapCacheRef.current.lastDrawTs = 0;
                  minimapCacheRef.current.lastSig = '';
                }

                const drawOilBasesOnMinimap = (
                  cctx: CanvasRenderingContext2D,
                  cw: number,
                  ch: number
                ) => {
                  for (const ob of sim.oilBases) {
                    cctx.fillStyle =
                      ob.owner === 'player'
                        ? '#38bdf8'
                        : ob.owner === 'ally'
                        ? '#34d399'
                        : ob.owner === 'enemy'
                        ? '#f97316'
                        : '#fbbf24';
                    const ox = ob.col * cw;
                    const oy = ob.row * ch;
                    const sz = Math.max(2.6, Math.min(4.2, cw * 1.15));
                    cctx.fillRect(ox - 0.5, oy - 0.5, sz, sz);
                  }
                  for (const pt of sim.ports) {
                    cctx.fillStyle =
                      pt.owner === 'player'
                        ? '#22d3ee'
                        : pt.owner === 'ally'
                        ? '#34d399'
                        : pt.owner === 'enemy'
                        ? '#fb7185'
                        : '#cbd5e1';
                    const px = pt.col * cw + cw * 0.5;
                    const py = pt.row * ch + ch * 0.5;
                    const pr = Math.max(1.6, Math.min(2.4, cw * 0.75));
                    cctx.beginPath();
                    cctx.arc(px, py, pr, 0, Math.PI * 2);
                    cctx.fill();
                  }
                };

                const isWorld = Boolean(sim.campaign.isWorldConquest);
                const targetSig = `${isWorld ? 'W' : 'C'}|${sim.campaign.id}|${terrainVersionRef.current}`;
                if (minimapCacheRef.current.lastSig !== targetSig) {
                  minimapCacheRef.current.lastSig = targetSig;
                  minimapCacheRef.current.lastDrawTs = now;
                  const cctx = cache.getContext('2d');
                  if (cctx) {
                    cctx.fillStyle = '#06203a';
                    cctx.fillRect(0, 0, mw, mh);
                    const cw = mw / sim.campaign.cols;
                    const ch = mh / sim.campaign.rows;
                    if (isWorld) {
                      const baked = getLatestBakedWorldAtlas();
                      if (baked) {
                        cctx.imageSmoothingEnabled = !isLowPower;
                        cctx.drawImage(baked.canvas, 0, 0, mw, mh);
                      }
                    } else {
                      for (let r = 0; r < sim.campaign.rows; r++) {
                        for (let c = 0; c < sim.campaign.cols; c++) {
                          const tile = sim.tiles[r][c];
                          if (tile.terrain === 'ocean') continue;
                          if (tile.owner === 'player') cctx.fillStyle = '#38bdf8';
                          else if (tile.owner === 'ally') cctx.fillStyle = '#34d399';
                          else if (tile.owner === 'enemy') cctx.fillStyle = '#ef4444';
                          else cctx.fillStyle = '#64748b';
                          cctx.fillRect(c * cw, r * ch, Math.ceil(cw), Math.ceil(ch));
                        }
                      }
                    }
                    for (const ct of sim.cities) {
                      cctx.fillStyle =
                        ct.owner === 'player'
                          ? '#e0f2fe'
                          : ct.owner === 'ally'
                          ? '#34d399'
                          : ct.owner === 'enemy'
                          ? ct.isObjective
                            ? '#fde047'
                            : '#f87171'
                          : '#cbd5e1';
                      cctx.fillRect(
                        ct.col * cw,
                        ct.row * ch,
                        Math.max(1.8, cw),
                        Math.max(1.8, ch)
                      );
                    }
                    drawOilBasesOnMinimap(cctx, cw, ch);
                  }
                }

                mctx.drawImage(cache, 0, 0);

                // Real-time Camera Viewport Frame
                const totalMapPxW = sim.campaign.cols * hexSize * SQRT3;
                const totalMapPxH = sim.campaign.rows * hexSize * 1.5;
                const vx = Math.max(0, (-panX / Math.max(1, totalMapPxW)) * mw);
                const vy = Math.max(0, (-panY / Math.max(1, totalMapPxH)) * mh);
                const vw = Math.min(mw, (w / Math.max(1, totalMapPxW)) * mw);
                const vh = Math.min(mh, (h / Math.max(1, totalMapPxH)) * mh);
                mctx.strokeStyle = '#ffffff';
                mctx.lineWidth = 1.5;
                mctx.strokeRect(vx, vy, Math.max(8, vw), Math.max(6, vh));
                minimapCacheRef.current.lastViewportSig = viewportSig;
              }
            }
          }

          // Runtime adaptive FPS guard: only drop to Eco if sustained render cost exceeds 34ms (~<29 FPS) for 45 frames
          if (!isLowPower && graphicsPrefRef.current === 'auto') {
            const renderMs = performance.now() - frameStart;
            avgFrameCostMs = avgFrameCostMs * 0.9 + renderMs * 0.1;
            if (avgFrameCostMs > 34) {
              slowFrameCount++;
              if (slowFrameCount >= 45) {
                setAutoLowPower(true);
                slowFrameCount = 0;
              }
            } else {
              slowFrameCount = Math.max(0, slowFrameCount - 1);
            }
          }
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [screen]);

  const handleHexClick = useCallback(
    (col: number, row: number) => {
      const sim = simRef.current;
      if (!sim || sim.phase !== 'player' || screenRef.current !== 'PLAYING') return;

      const clickedKey = hexKey(col, row);
      const clickedUnit = sim.units.find((u) => u.hp > 0 && u.col === col && u.row === row) ?? null;
      const clickedCity = sim.cities.find((c) => c.col === col && c.row === row) ?? null;
      const clickedOilBase = sim.oilBases.find((ob) => ob.col === col && ob.row === row) ?? null;
      const clickedPort = sim.ports.find((p) => p.col === col && p.row === row) ?? null;
      const clickedFort =
        sim.fortifications.find((f) => f.hp > 0 && f.col === col && f.row === row) ?? null;

      // 0. Active Fortification Construction Placement
      if (sim.activeFortBuild) {
        const buildSet = computeFortBuildHexes(sim, sim.activeFortBuild);
        if (buildSet.has(clickedKey)) {
          const fDef = WC_FORTIFICATIONS[sim.activeFortBuild];
          if (
            sim.playerRes.gold >= fDef.costGold &&
            sim.playerRes.oil >= fDef.costOil &&
            sim.playerRes.industry >= fDef.costInd
          ) {
            sim.playerRes.gold -= fDef.costGold;
            sim.playerRes.oil -= fDef.costOil;
            sim.playerRes.industry -= fDef.costInd;

            const newFort: WcFortification = {
              id: `fort_${sim.nextFortNum++}`,
              type: sim.activeFortBuild,
              name: fDef.shortName,
              owner: 'player',
              countryId: sim.campaign.playerCountryId,
              col,
              row,
              hp: fDef.maxHp + (sim.playerTech.concrete_bunkers ? 35 : 0),
              maxHp: fDef.maxHp + (sim.playerTech.concrete_bunkers ? 35 : 0),
              hasAttacked: false,
            };
            sim.fortifications.push(newFort);
            if (sim.tiles[row]?.[col]) {
              sim.tiles[row][col].fortificationId = newFort.id;
            }
            sim.activeFortBuild = null;
            if (!fDef.isMine && fDef.attack > 0 && !clickedUnit) {
              sim.selectedFortId = newFort.id;
              sim.selectedUnitId = null;
              sim.selectedCityId = null;
            }
            SoundSystem.getInstance().playTargetFound();
            spawnFloatingText(col, row, `🏰 +${fDef.shortName}`, '#f59e0b');
            sim.statusBanner = `🏰 ${fDef.name} construido en (${col}, ${row}).`;
            bumpUi();
            return;
          }
        }
        sim.activeFortBuild = null;
        bumpUi();
        return;
      }

      // 1. Active Air Op execution (with Flak AA Battery & Radar Interception Umbrella!)
      if (sim.activeAirOp && sim.selectedCityId) {
        const airfieldCity = sim.cities.find((c) => c.id === sim.selectedCityId) ?? null;
        const airTargets = computeAirTargetHexes(
          airfieldCity,
          sim.activeAirOp,
          sim.tiles,
          sim.units,
          sim.cities,
          sim.fortifications
        );
        if (airfieldCity && airTargets.has(clickedKey)) {
          const op = WC_AIR_OPS[sim.activeAirOp];
          if (
            sim.playerRes.gold >= op.costGold &&
            sim.playerRes.oil >= op.costOil &&
            sim.playerRes.industry >= op.costInd &&
            sim.playerRes.tech >= op.costTech
          ) {
            sim.playerRes.gold -= op.costGold;
            sim.playerRes.oil -= op.costOil;
            sim.playerRes.industry -= op.costInd;
            sim.playerRes.tech -= op.costTech;

            const isNuke = sim.activeAirOp === 'atomic_bomb';
            const isCruise = sim.activeAirOp === 'cruise_missile';
            const airProjKind: WcProjectileKind = isNuke
              ? 'atomic_bomb'
              : isCruise
              ? 'cruise_missile'
              : 'airstrike';

            if (sim.activeAirOp !== 'air_supply' && sim.activeAirOp !== 'paratrooper') {
              SoundSystem.getInstance().playWcWeaponFire(
                isNuke ? 'nuke' : isCruise ? 'missile' : 'airstrike'
              );
            }

            spawnCombatFx(
              airfieldCity.col,
              airfieldCity.row,
              col,
              row,
              airProjKind,
              isNuke
                ? '#bef264'
                : sim.activeAirOp === 'air_supply'
                ? '#4ade80'
                : sim.activeAirOp === 'paratrooper'
                ? '#38bdf8'
                : isCruise
                ? '#ef4444'
                : '#f59e0b',
              isNuke
                ? Math.max(58, Math.round(camRef.current.hexSize * 1.95))
                : isCruise
                ? 40
                : sim.activeAirOp === 'bomber' || sim.activeAirOp === 'cluster_bomb'
                ? 32
                : 22,
              isNuke
                ? {
                    expKind: 'nuke',
                    speed: 1.45,
                    arcHeight: 64,
                    expDelay: 0.64,
                    expLife: 2.35,
                  }
                : isCruise
                ? {
                    expKind: 'crater',
                    speed: 2.4,
                    arcHeight: 46,
                    expDelay: 0.36,
                    expLife: 0.72,
                  }
                : {
                    expKind:
                      sim.activeAirOp === 'air_supply' || sim.activeAirOp === 'paratrooper'
                        ? 'standard'
                        : 'crater',
                    speed: 3.1,
                    expDelay: 0.28,
                    expLife: 0.56,
                  }
            );

            // Check if any hostile Anti-Air Battery (Flak 88mm) or Radar Station intercepts this air op!
            // High-altitude strategic Atomic Bombs bypass standard AA Flak interception.
            let aaInterceptMult = 1;
            let interceptingAA: WcFortification | null = null;
            if (sim.activeAirOp !== 'air_supply' && !isNuke) {
              for (const ft of sim.fortifications) {
                if (ft.hp <= 0 || !areHostileFactions('player', ft.owner)) continue;
                const fDef = WC_FORTIFICATIONS[ft.type];
                if (
                  fDef.airInterceptRange &&
                  fDef.airInterceptDmgMult &&
                  hexDistance(ft.col, ft.row, col, row) <= fDef.airInterceptRange
                ) {
                  if (fDef.airInterceptDmgMult < aaInterceptMult) {
                    aaInterceptMult = fDef.airInterceptDmgMult;
                    interceptingAA = ft;
                  }
                }
              }
              if (interceptingAA) {
                SoundSystem.getInstance().playWcWeaponFire('autocannon', 0.08);
                spawnCombatFx(
                  interceptingAA.col,
                  interceptingAA.row,
                  col,
                  row,
                  'fort_fire',
                  '#38bdf8',
                  22,
                  { expKind: 'spark', speed: 4.6, expDelay: 0.16, expLife: 0.42 }
                );
                const pctReduced = Math.round((1 - aaInterceptMult) * 100);
                spawnFloatingText(
                  interceptingAA.col,
                  interceptingAA.row,
                  `💥 ¡FLAK AA! -${pctReduced}%`,
                  '#38bdf8'
                );
              }
            }

            const playerBonuses = computeTechBonuses(sim.playerTech);
            if (sim.activeAirOp === 'air_supply') {
              if (clickedUnit && isFriendlyFaction('player', clickedUnit.owner)) {
                const healAmt = op.healAmount ?? 85;
                const prevHp = clickedUnit.hp;
                clickedUnit.hp = Math.min(clickedUnit.maxHp, clickedUnit.hp + healAmt);
                const actualHeal = clickedUnit.hp - prevHp;
                if (clickedUnit.owner === 'player') {
                  clickedUnit.hasAttacked = false;
                }
                SoundSystem.getInstance().playTargetFound();
                spawnFloatingText(
                  col,
                  row,
                  actualHeal > 0 ? `📦 +${actualHeal} HP` : '📦 Rearmado',
                  '#4ade80'
                );
                sim.statusBanner = `Suministros aéreos lanzados sobre ${WC_UNITS[clickedUnit.type].shortName} (+${actualHeal} HP y listo para atacar).`;
                appendBattleLog(sim, {
                  phase: 'player',
                  kind: 'airstrike',
                  title: `Suministros Aéreos desde ${airfieldCity.name}`,
                  detail: `Refuerzo aéreo a ${formatUnitLabel(clickedUnit, sim.campaign.isWorldConquest)} (+${actualHeal} HP).`,
                  col,
                  row,
                  attackerUnitType: clickedUnit.type,
                });
              }
            } else if (sim.activeAirOp === 'paratrooper') {
              const infDef = WC_UNITS.infantry;
              const infMaxHp = infDef.maxHp + playerBonuses.infantryMaxHpBonus;
              const dropHp = Math.max(30, Math.round(infMaxHp * aaInterceptMult));
              const newUnit: WcUnit = {
                id: `u_${sim.nextUnitNum++}`,
                type: 'infantry',
                owner: 'player',
                countryId: sim.campaign.playerCountryId,
                col,
                row,
                hp: dropHp,
                maxHp: infMaxHp,
                hasMoved: true,
                hasAttacked: false,
              };
              sim.units.push(newUnit);
              captureHexAndCity(sim, newUnit, col, row);
              sim.selectedUnitId = newUnit.id;
              sim.selectedCityId = null;
              SoundSystem.getInstance().playTargetFound();
              spawnFloatingText(
                col,
                row,
                interceptingAA ? `🪂 Paracaidistas (${dropHp} HP)` : '🪂 Paracaidistas',
                '#38bdf8'
              );
              sim.statusBanner = interceptingAA
                ? `Paracaidistas desplegados bajo fuego antiaéreo Flak (${dropHp}/${infMaxHp} HP).`
                : 'División paracaidista desplegada tras las líneas enemigas.';
              appendBattleLog(sim, {
                phase: 'player',
                kind: 'paratrooper',
                title: `Despliegue Paracaidista desde ${airfieldCity.name}`,
                detail: interceptingAA
                  ? `Infantería aerotransportada interceptada por Flak AA en (${col}, ${row}) (${dropHp}/${infMaxHp} HP).`
                  : `Infantería aerotransportada desplegada en (${col}, ${row}).`,
                col,
                row,
                attackerUnitType: 'infantry',
              });
            } else {
              const roleBonus =
                clickedUnit && isArmorUnit(clickedUnit.type)
                  ? op.antiArmorBonus ?? 1
                  : clickedUnit && isInfantryUnit(clickedUnit.type)
                  ? op.antiInfantryBonus ?? 1
                  : 1;
              const garrisonMult =
                clickedFort &&
                !WC_FORTIFICATIONS[clickedFort.type].isMine &&
                clickedUnit &&
                isFriendlyFaction(clickedUnit.owner, clickedFort.owner)
                  ? WC_FORTIFICATIONS[clickedFort.type].garrisonDmgTakenMult
                  : 1;
              const weatherAirMult = getWeatherAirStrikeMult(sim.weather);
              const airDmg = Math.round(
                op.damage *
                  playerBonuses.airstrikeMult *
                  weatherAirMult *
                  roleBonus *
                  aaInterceptMult *
                  garrisonMult
              );
              const airCityDmg = Math.round(
                op.cityDamage * playerBonuses.airstrikeMult * weatherAirMult * aaInterceptMult
              );
              let airKill = false;
              const airDetails: string[] = [];
              if (interceptingAA) {
                airDetails.push(
                  `Fuego Antiaéreo (${WC_FORTIFICATIONS[interceptingAA.type].shortName}) redujo el impacto un ${Math.round(
                    (1 - aaInterceptMult) * 100
                  )}%`
                );
              }
              const airImpactDelay = isNuke ? 0.64 : isCruise ? 0.36 : 0.28;
              let terrainMutated = false;
              if (isNuke && !clickedUnit) {
                spawnFloatingText(col, row, '☢️ ¡IMPACTO ATÓMICO!', '#bef264', airImpactDelay);
              }

              if (clickedUnit && areHostileFactions('player', clickedUnit.owner)) {
                clickedUnit.hp = Math.max(0, clickedUnit.hp - airDmg);
                clickedUnit.hitFlashDelay = airImpactDelay;
                clickedUnit.hitFlashTimer = 0.3;
                const airKilled = clickedUnit.hp <= 0;
                spawnDamagePopup(col, row, airDmg, {
                  variant: isNuke ? 'nuke' : airKilled ? 'kill' : 'air',
                  subLabel: isNuke ? '☢️ ATÓMICO' : airKilled ? '¡BAJA!' : 'AÉREO',
                  delay: airImpactDelay,
                });
                if (clickedUnit.hp <= 0) {
                  airKill = true;
                  sim.unitsDestroyedThisRun += 1;
                  sim.playerRes.gold += 20;
                  if (!isNuke) SoundSystem.getInstance().playWcImpact('kill', airImpactDelay);
                  airDetails.push(
                    `${formatUnitLabel(clickedUnit, sim.campaign.isWorldConquest)} eliminado (-${airDmg} HP)`
                  );
                } else {
                  if (!isNuke) SoundSystem.getInstance().playWcImpact('shell', airImpactDelay);
                  airDetails.push(
                    `${formatUnitLabel(clickedUnit, sim.campaign.isWorldConquest)} dañado (-${airDmg} HP)`
                  );
                }
              }
              if (
                clickedFort &&
                !WC_FORTIFICATIONS[clickedFort.type].isMine &&
                areHostileFactions('player', clickedFort.owner)
              ) {
                const fortAirDmg = clickedUnit && !isNuke ? Math.round(airCityDmg * 0.5) : airCityDmg;
                clickedFort.hp = Math.max(0, clickedFort.hp - fortAirDmg);
                if (!clickedUnit) {
                  spawnFloatingText(
                    col,
                    row,
                    `${isNuke ? '☢️' : '✈'} -${fortAirDmg} ${WC_FORTIFICATIONS[clickedFort.type].shortName}`,
                    isNuke ? '#bef264' : '#f59e0b',
                    airImpactDelay
                  );
                  if (!isNuke) {
                    SoundSystem.getInstance().playWcImpact(
                      clickedFort.hp <= 0 ? 'kill' : 'shell',
                      airImpactDelay
                    );
                  }
                }
                if (clickedFort.hp <= 0) {
                  if (sim.tiles[row]?.[col]?.fortificationId === clickedFort.id) {
                    sim.tiles[row][col].fortificationId = undefined;
                    terrainMutated = true;
                  }
                  sim.playerRes.gold += 15;
                  airDetails.push(`${WC_FORTIFICATIONS[clickedFort.type].name} destruido`);
                }
              }
              if (clickedCity && areHostileFactions('player', clickedCity.owner) && airCityDmg > 0) {
                clickedCity.hp = Math.max(0, clickedCity.hp - airCityDmg);
                if (!clickedUnit && !clickedFort) {
                  spawnFloatingText(
                    col,
                    row,
                    `${isNuke ? '☢️' : '✈'} -${airCityDmg} Ciudad`,
                    isNuke ? '#bef264' : '#fde047',
                    airImpactDelay
                  );
                  if (!isNuke) SoundSystem.getInstance().playWcImpact('shell', airImpactDelay);
                }
                airDetails.push(`Bombardeo a ${clickedCity.name} (-${airCityDmg} HP)`);
              }

              // Atomic Bomb 2-Hex Strategic Blast Radius vs Standard 1-Hex Air Splash
              if (isNuke) {
                const { hexSize, panX, panY } = camRef.current;
                let ring1Units = 0;
                let ring2Units = 0;
                let nukeForts = 0;
                let nukeCities = 0;
                const ring1UnitDmg = Math.max(
                  35,
                  Math.round(op.damage * playerBonuses.airstrikeMult * weatherAirMult * 0.72)
                );
                const ring2UnitDmg = Math.max(
                  20,
                  Math.round(op.damage * playerBonuses.airstrikeMult * weatherAirMult * 0.38)
                );
                const ring1CityDmg = Math.max(
                  25,
                  Math.round(op.cityDamage * playerBonuses.airstrikeMult * weatherAirMult * 0.65)
                );

                for (const u of sim.units) {
                  if (u.hp <= 0 || u.id === clickedUnit?.id || !areHostileFactions('player', u.owner)) {
                    continue;
                  }
                  const d = hexDistance(col, row, u.col, u.row);
                  if (d === 1 || d === 2) {
                    const dmg = d === 1 ? ring1UnitDmg : ring2UnitDmg;
                    u.hp = Math.max(0, u.hp - dmg);
                    if (d === 1) ring1Units += 1;
                    else ring2Units += 1;
                    const waveDelay = d === 1 ? 0.78 : 0.96;
                    u.hitFlashDelay = waveDelay;
                    u.hitFlashTimer = 0.28;
                    spawnDamagePopup(u.col, u.row, dmg, {
                      variant: u.hp <= 0 ? 'kill' : d === 1 ? 'nuke' : 'splash',
                      subLabel: u.hp <= 0 ? '¡BAJA!' : d === 1 ? '☢️ ONDA' : 'ONDA',
                      delay: waveDelay,
                    });
                    const pt = hexToPixel(u.col, u.row, hexSize, panX, panY);
                    explosionsRef.current.push({
                      x: pt.x,
                      y: pt.y,
                      life: 0.72,
                      maxLife: 0.72,
                      radius: d === 1 ? 30 : 20,
                      color: d === 1 ? '#facc15' : '#fb923c',
                      kind: 'crater',
                      delay: waveDelay,
                    });
                    if (u.hp <= 0) {
                      airKill = true;
                      sim.unitsDestroyedThisRun += 1;
                      sim.playerRes.gold += 20;
                    }
                  }
                }

                for (const ft of sim.fortifications) {
                  if (
                    ft.hp <= 0 ||
                    ft.id === clickedFort?.id ||
                    WC_FORTIFICATIONS[ft.type].isMine ||
                    !areHostileFactions('player', ft.owner)
                  ) {
                    continue;
                  }
                  const d = hexDistance(col, row, ft.col, ft.row);
                  if (d === 1 || d === 2) {
                    const dmg = d === 1 ? ring1CityDmg : Math.round(ring1CityDmg * 0.5);
                    ft.hp = Math.max(0, ft.hp - dmg);
                    nukeForts += 1;
                    if (ft.hp <= 0) {
                      if (sim.tiles[ft.row]?.[ft.col]?.fortificationId === ft.id) {
                        sim.tiles[ft.row][ft.col].fortificationId = undefined;
                        terrainMutated = true;
                      }
                      sim.playerRes.gold += 15;
                    }
                  }
                }

                for (const ct of sim.cities) {
                  if (ct.id === clickedCity?.id || !areHostileFactions('player', ct.owner) || ct.hp <= 0) {
                    continue;
                  }
                  if (hexDistance(col, row, ct.col, ct.row) === 1) {
                    ct.hp = Math.max(0, ct.hp - ring1CityDmg);
                    nukeCities += 1;
                    spawnFloatingText(ct.col, ct.row, `☢️ -${ring1CityDmg} Ciudad`, '#bef264');
                  }
                }

                const totalSplashUnits = ring1Units + ring2Units;
                if (totalSplashUnits > 0) {
                  airDetails.push(
                    `Onda atómica (radio 2): afectó a ${totalSplashUnits} unidad${totalSplashUnits > 1 ? 'es' : ''} enemiga${totalSplashUnits > 1 ? 's' : ''}`
                  );
                }
                if (nukeForts > 0 || nukeCities > 0) {
                  airDetails.push(
                    `Destrucción colateral: ${nukeForts > 0 ? `${nukeForts} fort.` : ''}${nukeForts > 0 && nukeCities > 0 ? ' y ' : ''}${nukeCities > 0 ? `${nukeCities} ciudad${nukeCities > 1 ? 'es' : ''}` : ''}`
                  );
                }
              } else if (op.splashRatio && op.splashRatio > 0) {
                const splashDmg = Math.max(
                  10,
                  Math.round(
                    op.damage *
                      playerBonuses.airstrikeMult *
                      weatherAirMult *
                      op.splashRatio *
                      aaInterceptMult
                  )
                );
                let splashCount = 0;
                for (const nb of getHexNeighbors(col, row, sim.campaign.cols, sim.campaign.rows)) {
                  const adjEnemy = sim.units.find(
                    (u) =>
                      u.hp > 0 &&
                      u.id !== clickedUnit?.id &&
                      areHostileFactions('player', u.owner) &&
                      u.col === nb.col &&
                      u.row === nb.row
                  );
                  if (!adjEnemy) continue;
                  splashCount += 1;
                  adjEnemy.hp = Math.max(0, adjEnemy.hp - splashDmg);
                  adjEnemy.hitFlashDelay = airImpactDelay + 0.08;
                  adjEnemy.hitFlashTimer = 0.26;
                  spawnDamagePopup(nb.col, nb.row, splashDmg, {
                    variant: adjEnemy.hp <= 0 ? 'kill' : 'splash',
                    subLabel: adjEnemy.hp <= 0 ? '¡BAJA!' : 'ÁREA',
                    delay: airImpactDelay + 0.08,
                  });
                  if (adjEnemy.hp <= 0) {
                    airKill = true;
                    sim.unitsDestroyedThisRun += 1;
                    sim.playerRes.gold += 20;
                  }
                }
                if (splashCount > 0) {
                  airDetails.push(
                    `Onda expansiva: -${splashDmg} HP a ${splashCount} unidad${splashCount > 1 ? 'es' : ''} adyacente${splashCount > 1 ? 's' : ''}`
                  );
                }
              }

              if (terrainMutated) {
                markTerrainDirty();
              }

              sim.units = sim.units.filter((u) => u.hp > 0);
              sim.fortifications = sim.fortifications.filter((f) => f.hp > 0);
              sim.statusBanner = isNuke
                ? `☢️ ¡BOMBA ATÓMICA DETONADA desde ${airfieldCity.name}! Zona devastada en radio de 2 hexágonos.`
                : interceptingAA
                ? `💥 ¡Batería Antiaérea interceptó parte del ${op.name}!`
                : `${op.name} ejecutado con éxito.`;
              appendBattleLog(sim, {
                phase: 'player',
                kind: 'airstrike',
                title: isNuke
                  ? `☢️ Bomba Atómica desde ${airfieldCity.name}`
                  : `${op.name} desde ${airfieldCity.name}`,
                detail: airDetails.join(' • ') || 'Incursión aérea sobre objetivo enemigo.',
                col,
                row,
                defenderUnitType: clickedUnit?.type,
                dmgDealt: clickedUnit ? airDmg : undefined,
                cityDmg: clickedCity && airCityDmg > 0 ? airCityDmg : undefined,
                enemyCasualty: airKill,
              });
            }

            sim.activeAirOp = null;
            evaluateVictoryOrDefeat(sim);
            bumpUi();
            return;
          }
        }
        sim.activeAirOp = null;
        bumpUi();
        return;
      }

      // 1.5 Selected friendly armed Fortification manual attack
      const selFort = sim.selectedFortId
        ? sim.fortifications.find(
            (f) => f.id === sim.selectedFortId && f.hp > 0 && f.owner === 'player'
          ) ?? null
        : null;
      if (selFort && !sim.selectedUnitId) {
        const fortTargets = computeFortAttackableHexes(
          selFort,
          sim.units,
          sim.cities,
          sim.fortifications
        );
        if (fortTargets.has(clickedKey)) {
          executeFortAttack(sim, selFort, col, row);
          evaluateVictoryOrDefeat(sim);
          bumpUi();
          return;
        }
      }

      // 2. Selected friendly unit actions (Attack or Move)
      const selUnit = sim.selectedUnitId
        ? sim.units.find((u) => u.id === sim.selectedUnitId && u.owner === 'player') ?? null
        : null;

      if (selUnit) {
        const attackable = computeAttackableHexes(
          selUnit,
          sim.units,
          sim.cities,
          sim.fortifications
        );
        if (attackable.has(clickedKey)) {
          executeAttack(sim, selUnit, col, row);
          evaluateVictoryOrDefeat(sim);
          bumpUi();
          return;
        }

        if (!selUnit.hasMoved) {
          const playerBonuses = computeTechBonuses(sim.playerTech);
          const reachable = computeReachableHexes(
            selUnit,
            sim.tiles,
            sim.units,
            sim.cities,
            true,
            playerBonuses,
            sim.fortifications,
            sim.weather
          );
          if (reachable.has(clickedKey)) {
            const prevCol = selUnit.col;
            const prevRow = selUnit.row;
            const { hexSize, panX, panY } = camRef.current;
            const prevPx = hexToPixel(prevCol, prevRow, hexSize, panX, panY);
            selUnit.renderX = prevPx.x;
            selUnit.renderY = prevPx.y;
            selUnit.col = col;
            selUnit.row = row;
            selUnit.hasMoved = true;
            selUnit.fortified = false;
            SoundSystem.getInstance().playButtonClick();
            captureHexAndCity(sim, selUnit, col, row, prevCol, prevRow);
            evaluateVictoryOrDefeat(sim);
            bumpUi();
            return;
          }
        }
      }

      // 3. Select friendly unit / friendly city / fortification / oil base / naval port / inspect hex
      if (clickedUnit && clickedUnit.owner === 'player') {
        if (sim.selectedUnitId === clickedUnit.id && clickedCity && clickedCity.owner === 'player') {
          sim.selectedUnitId = null;
          sim.selectedCityId = clickedCity.id;
          sim.selectedOilBaseId = null;
          sim.selectedPortId = null;
          sim.selectedFortId = null;
          setActiveDrawer('produce');
        } else if (
          sim.selectedUnitId === clickedUnit.id &&
          clickedFort &&
          clickedFort.owner === 'player' &&
          !WC_FORTIFICATIONS[clickedFort.type].isMine
        ) {
          sim.selectedUnitId = null;
          sim.selectedCityId = null;
          sim.selectedOilBaseId = null;
          sim.selectedPortId = null;
          sim.selectedFortId = clickedFort.id;
          if (activeDrawer === 'produce') setActiveDrawer('none');
        } else if (sim.selectedUnitId === clickedUnit.id && clickedOilBase) {
          sim.selectedUnitId = null;
          sim.selectedCityId = null;
          sim.selectedOilBaseId = clickedOilBase.id;
          sim.selectedPortId = null;
          sim.selectedFortId = null;
          if (activeDrawer === 'produce') setActiveDrawer('none');
        } else if (sim.selectedUnitId === clickedUnit.id && clickedPort) {
          sim.selectedUnitId = null;
          sim.selectedCityId = null;
          sim.selectedOilBaseId = null;
          sim.selectedPortId = clickedPort.id;
          sim.selectedFortId = null;
          if (activeDrawer === 'produce') setActiveDrawer('none');
        } else {
          sim.selectedUnitId = clickedUnit.id;
          sim.selectedCityId = null;
          sim.selectedOilBaseId = null;
          sim.selectedPortId = null;
          sim.selectedFortId = null;
          if (activeDrawer === 'produce') setActiveDrawer('none');
        }
        sim.inspectedHex = { col, row };
        SoundSystem.getInstance().playButtonClick();
      } else if (
        clickedFort &&
        clickedFort.owner === 'player' &&
        !WC_FORTIFICATIONS[clickedFort.type].isMine &&
        (!clickedCity || sim.selectedCityId === clickedCity.id)
      ) {
        sim.selectedUnitId = null;
        sim.selectedCityId = null;
        sim.selectedOilBaseId = null;
        sim.selectedPortId = null;
        sim.selectedFortId = clickedFort.id;
        sim.inspectedHex = { col, row };
        if (activeDrawer === 'produce') setActiveDrawer('none');
        const fDef = WC_FORTIFICATIONS[clickedFort.type];
        sim.statusBanner = `🏰 ${fDef.name} (${clickedFort.hp}/${clickedFort.maxHp} HP) — ${
          fDef.attack > 0 && !clickedFort.hasAttacked
            ? `Listo para abrir fuego (Alcance ${fDef.range})`
            : fDef.description
        }`;
        SoundSystem.getInstance().playButtonClick();
      } else if (clickedCity && clickedCity.owner === 'player') {
        sim.selectedUnitId = null;
        sim.selectedCityId = clickedCity.id;
        sim.selectedOilBaseId = null;
        sim.selectedPortId = null;
        sim.selectedFortId = null;
        sim.inspectedHex = { col, row };
        setActiveDrawer('produce');
        SoundSystem.getInstance().playButtonClick();
      } else if (clickedPort) {
        sim.selectedUnitId = null;
        sim.selectedCityId = null;
        sim.selectedOilBaseId = null;
        sim.selectedPortId = clickedPort.id;
        sim.selectedFortId = null;
        sim.inspectedHex = { col, row };
        if (activeDrawer === 'produce') setActiveDrawer('none');
        const ownerDesc =
          clickedPort.owner === 'player'
            ? 'Tuyo — construye Destructores o Acorazados aquí'
            : clickedPort.owner === 'ally'
            ? 'Puerto aliado'
            : 'Mueve un barco o tropa costera aquí para capturarlo';
        sim.statusBanner = `⚓ ${clickedPort.name} (Nv.${clickedPort.level}) — ${ownerDesc}`;
        SoundSystem.getInstance().playButtonClick();
      } else if (clickedOilBase) {
        sim.selectedUnitId = null;
        sim.selectedCityId = null;
        sim.selectedOilBaseId = clickedOilBase.id;
        sim.selectedPortId = null;
        sim.selectedFortId = null;
        sim.inspectedHex = { col, row };
        if (activeDrawer === 'produce') setActiveDrawer('none');
        const ownerDesc =
          clickedOilBase.owner === 'player'
            ? 'Tuya — puedes mejorarla'
            : clickedOilBase.owner === 'ally'
            ? 'Controlada por aliado'
            : 'Mueve una tropa terrestre aquí para capturarla';
        sim.statusBanner = `⛽ Base Petrolera ${clickedOilBase.name} (Nv.${clickedOilBase.level}, +${clickedOilBase.oilPerTurn} Petróleo/t) — ${ownerDesc}`;
        SoundSystem.getInstance().playButtonClick();
      } else if (clickedFort) {
        sim.selectedUnitId = null;
        sim.selectedCityId = null;
        sim.selectedOilBaseId = null;
        sim.selectedPortId = null;
        sim.selectedFortId = clickedFort.id;
        sim.inspectedHex = { col, row };
        if (activeDrawer === 'produce') setActiveDrawer('none');
        const fDef = WC_FORTIFICATIONS[clickedFort.type];
        sim.statusBanner = `🏰 ${fDef.name} (${
          clickedFort.owner === 'player'
            ? 'Tuyo'
            : clickedFort.owner === 'ally'
            ? 'Aliado'
            : 'Enemigo'
        }) — HP ${clickedFort.hp}/${clickedFort.maxHp}`;
        SoundSystem.getInstance().playButtonClick();
      } else {
        sim.selectedUnitId = null;
        sim.selectedCityId = null;
        sim.selectedOilBaseId = null;
        sim.selectedPortId = null;
        sim.selectedFortId = null;
        sim.inspectedHex = { col, row };
        if (activeDrawer === 'produce') setActiveDrawer('none');
      }

      bumpUi();
    },
    [
      activeDrawer,
      bumpUi,
      captureHexAndCity,
      evaluateVictoryOrDefeat,
      executeAttack,
      executeFortAttack,
      spawnCombatFx,
      spawnDamagePopup,
      spawnFloatingText,
    ]
  );

  const handleRecruitUnit = useCallback(
    (unitType: WcUnitType) => {
      const sim = simRef.current;
      if (!sim || sim.phase !== 'player' || !sim.selectedCityId) return;
      const city = sim.cities.find((c) => c.id === sim.selectedCityId && c.owner === 'player');
      if (!city) return;

      const def = WC_UNITS[unitType];
      // Naval ships can NO LONGER be built in cities — they must be built in Naval Ports!
      if (def.domain === 'sea') {
        sim.statusBanner = 'Las ciudades ya no construyen barcos. Selecciona un Puerto Naval en la costa.';
        SoundSystem.getInstance().playIncorrectClick();
        bumpUi();
        return;
      }
      const playerBonuses = computeTechBonuses(sim.playerTech);
      const costs = getUnitRecruitCosts(unitType, playerBonuses);
      if (
        sim.playerRes.gold < costs.gold ||
        sim.playerRes.oil < costs.oil ||
        sim.playerRes.industry < costs.industry ||
        sim.playerRes.tech < costs.tech
      ) {
        if (sim.playerRes.oil < costs.oil) {
          sim.statusBanner = `Petróleo insuficiente (necesitas ${costs.oil}P). Captura o mejora Bases Petroleras en el mapa.`;
        }
        SoundSystem.getInstance().playIncorrectClick();
        bumpUi();
        return;
      }

      const occupied = sim.units.some(
        (u) => u.hp > 0 && u.col === city.col && u.row === city.row
      );
      if (occupied) {
        sim.statusBanner = 'Mueve la unidad estacionada en la ciudad antes de reclutar.';
        SoundSystem.getInstance().playIncorrectClick();
        bumpUi();
        return;
      }

      sim.playerRes.gold -= costs.gold;
      sim.playerRes.oil -= costs.oil;
      sim.playerRes.industry -= costs.industry;
      sim.playerRes.tech -= costs.tech;

      const unitMaxHp =
        def.maxHp + (isInfantryUnit(unitType) ? playerBonuses.infantryMaxHpBonus : 0);
      const newUnit: WcUnit = {
        id: `u_${sim.nextUnitNum++}`,
        type: unitType,
        owner: 'player',
        countryId: sim.campaign.playerCountryId,
        col: city.col,
        row: city.row,
        hp: unitMaxHp,
        maxHp: unitMaxHp,
        hasMoved: false,
        hasAttacked: false,
      };
      sim.units.push(newUnit);
      sim.selectedUnitId = newUnit.id;
      sim.selectedCityId = null;
      sim.selectedOilBaseId = null;
      sim.selectedPortId = null;
      sim.statusBanner = `${def.name} desplegado en ${city.name}.`;
      setActiveDrawer('none');
      SoundSystem.getInstance().playTargetFound();
      spawnFloatingText(city.col, city.row, `+${def.shortName}`, '#4ade80');
      bumpUi();
    },
    [bumpUi, spawnFloatingText]
  );

  const handleRecruitNavalUnit = useCallback(
    (portId: string, unitType: WcUnitType) => {
      const sim = simRef.current;
      if (!sim || sim.phase !== 'player') return;
      const port = sim.ports.find((p) => p.id === portId && p.owner === 'player');
      if (!port) return;

      const def = WC_UNITS[unitType];
      const playerBonuses = computeTechBonuses(sim.playerTech);
      const costs = getUnitRecruitCosts(unitType, playerBonuses);
      if (
        sim.playerRes.gold < costs.gold ||
        sim.playerRes.oil < costs.oil ||
        sim.playerRes.industry < costs.industry ||
        sim.playerRes.tech < costs.tech
      ) {
        if (sim.playerRes.oil < costs.oil) {
          sim.statusBanner = `Petróleo insuficiente (necesitas ${costs.oil}P) para botar ${def.shortName}.`;
        } else {
          sim.statusBanner = `Recursos insuficientes para construir ${def.shortName} en ${port.name}.`;
        }
        SoundSystem.getInstance().playIncorrectClick();
        bumpUi();
        return;
      }

      // Prefer launching directly on the port hex; if occupied, use an adjacent free ocean hex
      const portOccupied = sim.units.some(
        (u) => u.hp > 0 && u.col === port.col && u.row === port.row
      );
      let spawnCol = port.col;
      let spawnRow = port.row;
      if (portOccupied) {
        const adjOcean = getHexNeighbors(
          port.col,
          port.row,
          sim.campaign.cols,
          sim.campaign.rows
        ).find(
          (n) =>
            sim.tiles[n.row][n.col].terrain === 'ocean' &&
            !sim.units.some((u) => u.hp > 0 && u.col === n.col && u.row === n.row)
        );
        if (!adjOcean) {
          sim.statusBanner = `Despeja ${port.name} o una casilla de océano adyacente para botar otro buque.`;
          SoundSystem.getInstance().playIncorrectClick();
          bumpUi();
          return;
        }
        spawnCol = adjOcean.col;
        spawnRow = adjOcean.row;
      }

      sim.playerRes.gold -= costs.gold;
      sim.playerRes.oil -= costs.oil;
      sim.playerRes.industry -= costs.industry;
      sim.playerRes.tech -= costs.tech;

      const shipyardHpBonus = port.level >= 2 ? 25 : 0;
      const shipMaxHp = def.maxHp + shipyardHpBonus;
      const newShip: WcUnit = {
        id: `u_${sim.nextUnitNum++}`,
        type: unitType,
        owner: 'player',
        countryId: sim.campaign.playerCountryId,
        col: spawnCol,
        row: spawnRow,
        hp: shipMaxHp,
        maxHp: shipMaxHp,
        hasMoved: false,
        hasAttacked: false,
      };
      sim.units.push(newShip);
      sim.selectedUnitId = newShip.id;
      sim.selectedCityId = null;
      sim.selectedOilBaseId = null;
      sim.selectedPortId = null;
      sim.statusBanner = `⚓ ${def.name} botado desde ${port.name}${shipyardHpBonus > 0 ? ' (+25 HP Astillero Nv.2)' : ''}.`;
      setActiveDrawer('none');
      SoundSystem.getInstance().playTargetFound();
      spawnFloatingText(spawnCol, spawnRow, `⚓ +${def.shortName}`, '#38bdf8');
      bumpUi();
    },
    [bumpUi, spawnFloatingText]
  );

  const handleUpgradeUnitLevel = useCallback(
    (unitId: string) => {
      const sim = simRef.current;
      if (!sim || sim.phase !== 'player') return;
      const unit = sim.units.find((u) => u.id === unitId && u.hp > 0 && u.owner === 'player');
      if (!unit) return;
      const nextType = getNextLevelUnitType(unit.type);
      if (!nextType) return;

      const curDef = WC_UNITS[unit.type];
      const nextDef = WC_UNITS[nextType];
      const playerBonuses = computeTechBonuses(sim.playerTech);
      const curCosts = getUnitRecruitCosts(unit.type, playerBonuses);
      const nextCosts = getUnitRecruitCosts(nextType, playerBonuses);
      const upgGold = Math.max(20, nextCosts.gold - Math.round(curCosts.gold * 0.72));
      const upgInd = Math.max(5, nextCosts.industry - Math.round(curCosts.industry * 0.72));
      const upgOil = Math.max(0, nextCosts.oil - Math.round(curCosts.oil * 0.72));
      const upgTech = Math.max(0, nextCosts.tech - curCosts.tech);

      if (
        sim.playerRes.gold < upgGold ||
        sim.playerRes.industry < upgInd ||
        sim.playerRes.oil < upgOil ||
        sim.playerRes.tech < upgTech
      ) {
        sim.statusBanner = `Recursos insuficientes para ascender ${curDef.shortName} a Nivel ${nextDef.level} (${nextDef.shortName}).`;
        SoundSystem.getInstance().playIncorrectClick();
        bumpUi();
        return;
      }

      sim.playerRes.gold -= upgGold;
      sim.playerRes.industry -= upgInd;
      sim.playerRes.oil -= upgOil;
      sim.playerRes.tech -= upgTech;

      const hpDelta = Math.max(15, nextDef.maxHp - curDef.maxHp);
      unit.type = nextType;
      unit.maxHp += hpDelta;
      unit.hp = Math.min(unit.maxHp, unit.hp + hpDelta + 15);
      sim.statusBanner = `⬆ Unidad ascendida a Nivel ${nextDef.level}: ${nextDef.name} (+${hpDelta} HP máx, ATQ ${nextDef.attack}).`;
      SoundSystem.getInstance().playTargetFound();
      spawnFloatingText(unit.col, unit.row, `⬆ Nv.${nextDef.level} ${nextDef.shortName}`, '#fde047');
      bumpUi();
    },
    [bumpUi, spawnFloatingText]
  );

  const handleUpgradePort = useCallback(
    (portId: string) => {
      const sim = simRef.current;
      if (!sim || sim.phase !== 'player') return;
      const port = sim.ports.find((p) => p.id === portId && p.owner === 'player');
      if (!port || port.level >= 2) return;
      const costGold = 150;
      const costInd = 60;
      if (sim.playerRes.gold < costGold || sim.playerRes.industry < costInd) {
        sim.statusBanner = `Necesitas ${costGold} Oro y ${costInd} Industria para ampliar ${port.name} a Nivel 2.`;
        SoundSystem.getInstance().playIncorrectClick();
        bumpUi();
        return;
      }
      sim.playerRes.gold -= costGold;
      sim.playerRes.industry -= costInd;
      port.level = 2;
      markTerrainDirty();
      SoundSystem.getInstance().playTargetFound();
      spawnFloatingText(port.col, port.row, '⚓ Astillero Nv.2', '#38bdf8');
      sim.statusBanner = `⚓ ${port.name} ampliado a Nivel 2: los nuevos buques zarpan con +25 HP de blindaje.`;
      bumpUi();
    },
    [bumpUi, spawnFloatingText]
  );

  const handleUpgradeOilBase = useCallback(
    (oilBaseId: string) => {
      const sim = simRef.current;
      if (!sim || sim.phase !== 'player') return;
      const ob = sim.oilBases.find((o) => o.id === oilBaseId && o.owner === 'player');
      if (!ob) return;
      const spec = getOilBaseUpgradeSpec(ob.level);
      if (!spec) return;
      if (sim.playerRes.gold < spec.costGold || sim.playerRes.industry < spec.costInd) {
        sim.statusBanner = `Necesitas ${spec.costGold} Oro y ${spec.costInd} Industria para mejorar ${ob.name} a Nivel ${spec.nextLevel}.`;
        SoundSystem.getInstance().playIncorrectClick();
        bumpUi();
        return;
      }
      sim.playerRes.gold -= spec.costGold;
      sim.playerRes.industry -= spec.costInd;
      ob.level = spec.nextLevel;
      ob.oilPerTurn = spec.nextOilPerTurn;
      markTerrainDirty();
      SoundSystem.getInstance().playTargetFound();
      spawnFloatingText(ob.col, ob.row, `⬆ Nv.${ob.level} (+${ob.oilPerTurn}P/t)`, '#fb923c');
      sim.statusBanner = `⛽ ${ob.name} mejorada a Nivel ${ob.level}: ahora produce +${ob.oilPerTurn} Petróleo/turno.`;
      bumpUi();
    },
    [bumpUi, spawnFloatingText]
  );

  const handleAssignGeneral = useCallback(
    (generalId: WcGeneralId) => {
      const sim = simRef.current;
      if (!sim || sim.phase !== 'player' || !sim.selectedUnitId) return;
      const unit = sim.units.find((u) => u.id === sim.selectedUnitId && u.owner === 'player');
      if (!unit || unit.generalId) return;
      const currentRecord = loadWcRecord();
      if (!isGeneralUnlocked(generalId, currentRecord)) {
        sim.statusBanner = `🔒 ${WC_GENERALS[generalId].name} bloqueado — ${getGeneralUnlockLabel(generalId, currentRecord)}.`;
        SoundSystem.getInstance().playIncorrectClick();
        bumpUi();
        return;
      }
      const alreadyAssigned = sim.units.some(
        (u) => u.hp > 0 && u.owner === 'player' && u.generalId === generalId
      );
      if (alreadyAssigned) return;

      const gen = WC_GENERALS[generalId];
      if (sim.playerRes.gold < gen.costGold) {
        SoundSystem.getInstance().playIncorrectClick();
        return;
      }
      sim.playerRes.gold -= gen.costGold;
      unit.generalId = generalId;
      unit.commanderCooldown = 0;
      unit.commanderBuffActive = false;
      unit.maxHp += gen.hpBonus;
      unit.hp += gen.hpBonus;
      sim.statusBanner = `★ ${gen.name} asume el mando de tu ${WC_UNITS[unit.type].shortName} (${gen.passiveName} + ${gen.activeName}).`;
      setActiveDrawer('none');
      SoundSystem.getInstance().playTargetFound();
      spawnFloatingText(unit.col, unit.row, `★ ${gen.name}`, '#fde047');
      bumpUi();
    },
    [bumpUi, spawnFloatingText]
  );

  const handleDismissGeneral = useCallback(
    (unitId: string) => {
      const sim = simRef.current;
      if (!sim || sim.phase !== 'player') return;
      const unit = sim.units.find((u) => u.id === unitId && u.owner === 'player');
      if (!unit || !unit.generalId) return;
      const gen = WC_GENERALS[unit.generalId];
      unit.generalId = undefined;
      unit.commanderCooldown = 0;
      unit.commanderBuffActive = false;
      unit.maxHp = Math.max(40, unit.maxHp - gen.hpBonus);
      unit.hp = Math.min(unit.hp, unit.maxHp);
      sim.statusBanner = `${gen.name} relevado de su unidad y disponible en el Alto Mando.`;
      SoundSystem.getInstance().playButtonClick();
      spawnFloatingText(unit.col, unit.row, `Relevado: ${gen.name}`, '#94a3b8');
      bumpUi();
    },
    [bumpUi, spawnFloatingText]
  );

  const handleUseCommanderSkill = useCallback(
    (targetUnitId?: string) => {
      const sim = simRef.current;
      if (!sim || sim.phase !== 'player') return;
      const uid = targetUnitId ?? sim.selectedUnitId;
      if (!uid) return;
      const unit = sim.units.find((u) => u.id === uid && u.owner === 'player' && u.hp > 0);
      if (!unit || !unit.generalId) return;
      if ((unit.commanderCooldown ?? 0) > 0) {
        SoundSystem.getInstance().playIncorrectClick();
        return;
      }

      const gen = WC_GENERALS[unit.generalId];
      unit.commanderCooldown = gen.activeCooldown;
      let detail = gen.activeSummary;

      if (gen.id === 'patton') {
        unit.hasMoved = false;
        unit.hasAttacked = false;
        unit.commanderBuffActive = true;
        spawnFloatingText(unit.col, unit.row, '⚡ ¡AVANCE RELÁMPAGO!', '#f59e0b');
        detail = `${gen.name} reactivó el movimiento y ataque de ${WC_UNITS[unit.type].shortName}.`;
      } else if (gen.id === 'zhukov') {
        const effRange = getUnitEffectiveRange(unit);
        const targets = sim.units.filter(
          (u) =>
            u.hp > 0 &&
            areHostileFactions('player', u.owner) &&
            hexDistance(unit.col, unit.row, u.col, u.row) <= effRange
        );
        let hits = 0;
        if (targets.length > 0) {
          SoundSystem.getInstance().playWcWeaponFire('artillery');
          SoundSystem.getInstance().playWcImpact('shell', 0.3);
        }
        for (const t of targets) {
          hits += 1;
          spawnCombatFx(unit.col, unit.row, t.col, t.row, 'artillery_arc', '#ef4444', 26, {
            expKind: 'crater',
            speed: 2.8,
            arcHeight: 54,
            expDelay: 0.3,
          });
          t.hp = Math.max(0, t.hp - 38);
          t.hitFlashDelay = 0.3;
          t.hitFlashTimer = 0.28;
          spawnDamagePopup(t.col, t.row, 38, {
            variant: t.hp <= 0 ? 'kill' : 'crit',
            subLabel: t.hp <= 0 ? '¡BAJA!' : 'BARRERA',
            delay: 0.3,
          });
          if (t.hp <= 0 && t.owner === 'enemy') {
            sim.unitsDestroyedThisRun += 1;
            sim.playerRes.gold += 20;
          }
        }
        sim.units = sim.units.filter((u) => u.hp > 0);
        spawnFloatingText(unit.col, unit.row, `🎯 ¡BARRERA (${hits})!`, '#ef4444');
        detail =
          hits > 0
            ? `Barrera de Artillería impactó a ${hits} unidad(es) enemiga(s) (-38 HP).`
            : `Barrera de Artillería lista (+1 alcance activo).`;
      } else if (gen.id === 'macarthur') {
        const selfHeal = Math.min(45, unit.maxHp - unit.hp);
        unit.hp += selfHeal;
        let alliesHealed = 0;
        for (const ally of sim.units) {
          if (
            ally.hp > 0 &&
            ally.id !== unit.id &&
            isFriendlyFaction('player', ally.owner) &&
            isInfantryUnit(ally.type) &&
            hexDistance(unit.col, unit.row, ally.col, ally.row) <= 2
          ) {
            const ah = Math.min(25, ally.maxHp - ally.hp);
            if (ah > 0) {
              ally.hp += ah;
              alliesHealed += 1;
              spawnFloatingText(ally.col, ally.row, `+${ah} HP ★`, '#34d399');
            }
          }
        }
        spawnFloatingText(unit.col, unit.row, `💚 +${selfHeal} HP Reagrupación`, '#10b981');
        detail = `${gen.name} curó +${selfHeal} HP y reagrupó a ${alliesHealed} escuadrón(es) de infantería.`;
      } else if (gen.id === 'konev') {
        unit.commanderBuffActive = true;
        unit.hasAttacked = false;
        spawnFloatingText(unit.col, unit.row, '🚀 ¡SALVA +35% ATQ!', '#f97316');
        detail = `${gen.name} cargó Salva de Cohetes (+35% ATQ explosivo y ataque listo).`;
      } else if (gen.id === 'rommel') {
        unit.hasMoved = false;
        unit.commanderBuffActive = true;
        spawnFloatingText(unit.col, unit.row, '🏜 ¡MANIOBRA +30% ATQ!', '#eab308');
        detail = `${gen.name} activó Maniobra Envolvente (movimiento recargado y +30% ATQ).`;
      } else if (gen.id === 'montgomery') {
        const healAmt = Math.min(25, unit.maxHp - unit.hp);
        unit.hp += healAmt;
        unit.fortified = true;
        spawnFloatingText(unit.col, unit.row, `🏰 +${healAmt} HP & Fortificado`, '#38bdf8');
        detail = `${gen.name} fortificó la posición sin gastar turno y reparó +${healAmt} HP.`;
      } else if (gen.id === 'guderian') {
        unit.commanderBuffActive = true;
        let inspired = 0;
        for (const ally of sim.units) {
          if (
            ally.hp > 0 &&
            ally.id !== unit.id &&
            isFriendlyFaction('player', ally.owner) &&
            hexDistance(unit.col, unit.row, ally.col, ally.row) <= 1
          ) {
            ally.commanderBuffActive = true;
            inspired += 1;
            spawnFloatingText(ally.col, ally.row, '🔥 +30% ATQ', '#c084fc');
          }
        }
        spawnFloatingText(unit.col, unit.row, '🔥 ¡GRITO DE CARGA!', '#a855f7');
        detail = `${gen.name} inspiró +30% ATQ en su unidad y en ${inspired} aliado(s) adyacente(s).`;
      } else if (gen.id === 'nimitz') {
        const healAmt = Math.min(35, unit.maxHp - unit.hp);
        unit.hp += healAmt;
        const targets = sim.units.filter(
          (u) =>
            u.hp > 0 &&
            areHostileFactions('player', u.owner) &&
            hexDistance(unit.col, unit.row, u.col, u.row) <= 3
        );
        if (targets.length > 0) {
          SoundSystem.getInstance().playWcWeaponFire('naval');
          SoundSystem.getInstance().playWcImpact('water', 0.28);
        }
        for (const t of targets) {
          spawnCombatFx(unit.col, unit.row, t.col, t.row, 'naval_salvo', '#22d3ee', 26, {
            expKind: 'water',
            speed: 3.0,
            arcHeight: 36,
            expDelay: 0.28,
          });
          t.hp = Math.max(0, t.hp - 35);
          t.hitFlashDelay = 0.28;
          t.hitFlashTimer = 0.28;
          spawnDamagePopup(t.col, t.row, 35, {
            variant: t.hp <= 0 ? 'kill' : 'crit',
            subLabel: t.hp <= 0 ? '¡BAJA!' : 'FLOTA',
            delay: 0.28,
          });
          if (t.hp <= 0 && t.owner === 'enemy') {
            sim.unitsDestroyedThisRun += 1;
            sim.playerRes.gold += 20;
          }
        }
        sim.units = sim.units.filter((u) => u.hp > 0);
        spawnFloatingText(unit.col, unit.row, `⚓ +${healAmt} HP & Salva`, '#22d3ee');
        detail = `${gen.name} reparó +${healAmt} HP y bombardeó a ${targets.length} objetivo(s) (-35 HP).`;
      } else if (gen.id === 'rokossovsky') {
        unit.hasAttacked = false;
        unit.commanderBuffActive = true;
        const targets = sim.units.filter(
          (u) =>
            u.hp > 0 &&
            areHostileFactions('player', u.owner) &&
            hexDistance(unit.col, unit.row, u.col, u.row) <= 1
        );
        if (targets.length > 0) {
          SoundSystem.getInstance().playWcWeaponFire('tank');
          SoundSystem.getInstance().playWcImpact('shell', 0.18);
        }
        for (const t of targets) {
          spawnCombatFx(unit.col, unit.row, t.col, t.row, 'tank_ap', '#f43f5e', 24, {
            expKind: 'crater',
            speed: 4.4,
            expDelay: 0.18,
          });
          t.hp = Math.max(0, t.hp - 28);
          t.hitFlashDelay = 0.18;
          t.hitFlashTimer = 0.28;
          spawnDamagePopup(t.col, t.row, 28, {
            variant: t.hp <= 0 ? 'kill' : 'crit',
            subLabel: t.hp <= 0 ? '¡BAJA!' : 'TENAZA',
            delay: 0.18,
          });
          if (t.hp <= 0 && t.owner === 'enemy') {
            sim.unitsDestroyedThisRun += 1;
            sim.playerRes.gold += 20;
          }
        }
        sim.units = sim.units.filter((u) => u.hp > 0);
        spawnFloatingText(unit.col, unit.row, '⚡ ¡DOBLE TENAZA!', '#f43f5e');
        detail = `${gen.name} golpeó a ${targets.length} enemigo(s) adyacente(s) (-28 HP) y recargó el ataque.`;
      } else if (gen.id === 'chuikov') {
        const healAmt = Math.min(40, unit.maxHp - unit.hp);
        unit.hp += healAmt;
        unit.fortified = true;
        unit.commanderBuffActive = true;
        spawnFloatingText(unit.col, unit.row, `🏰 ¡NI UN PASO ATRÁS! +${healAmt} HP`, '#fb7185');
        detail = `${gen.name} fortificó la posición, curó +${healAmt} HP y activó +30% ATQ.`;
      } else if (gen.id === 'slim') {
        const healAmt = Math.min(32, unit.maxHp - unit.hp);
        unit.hp += healAmt;
        unit.hasMoved = false;
        spawnFloatingText(unit.col, unit.row, `💚 +${healAmt} HP & Movimiento`, '#2dd4bf');
        detail = `${gen.name} suministró +${healAmt} HP y recargó el movimiento de la unidad.`;
      } else if (gen.id === 'brooke') {
        unit.hasAttacked = false;
        unit.commanderBuffActive = true;
        spawnFloatingText(unit.col, unit.row, '🎯 ¡FUEGO REGLADO +30%!', '#c084fc');
        detail = `${gen.name} recargó el ataque de inmediato con +30% ATQ.`;
      } else if (gen.id === 'donitz') {
        unit.hasMoved = false;
        unit.hasAttacked = false;
        unit.commanderBuffActive = true;
        spawnFloatingText(unit.col, unit.row, '🐺 ¡SALVA DE TORPEDOS!', '#38bdf8');
        detail = `${gen.name} restableció movimiento y ataque del buque con +25% ATQ.`;
      } else if (gen.id === 'cunningham') {
        const healAmt = Math.min(32, unit.maxHp - unit.hp);
        unit.hp += healAmt;
        const targets = sim.units.filter(
          (u) =>
            u.hp > 0 &&
            areHostileFactions('player', u.owner) &&
            hexDistance(unit.col, unit.row, u.col, u.row) <= 3
        );
        if (targets.length > 0) {
          SoundSystem.getInstance().playWcWeaponFire('naval');
          SoundSystem.getInstance().playWcImpact('water', 0.28);
        }
        for (const t of targets) {
          spawnCombatFx(unit.col, unit.row, t.col, t.row, 'naval_salvo', '#22d3ee', 26, {
            expKind: 'water',
            speed: 3.0,
            arcHeight: 36,
            expDelay: 0.28,
          });
          t.hp = Math.max(0, t.hp - 28);
          t.hitFlashDelay = 0.28;
          t.hitFlashTimer = 0.28;
          spawnDamagePopup(t.col, t.row, 28, {
            variant: t.hp <= 0 ? 'kill' : 'crit',
            subLabel: t.hp <= 0 ? '¡BAJA!' : 'ANDANADA',
            delay: 0.28,
          });
          if (t.hp <= 0 && t.owner === 'enemy') {
            sim.unitsDestroyedThisRun += 1;
            sim.playerRes.gold += 20;
          }
        }
        sim.units = sim.units.filter((u) => u.hp > 0);
        spawnFloatingText(unit.col, unit.row, `⚓ +${healAmt} HP & Andanada`, '#22d3ee');
        detail = `${gen.name} reparó +${healAmt} HP e impactó a ${targets.length} objetivo(s) (-28 HP).`;
      } else if (gen.id === 'eisenhower') {
        unit.hasMoved = false;
        unit.hasAttacked = false;
        unit.commanderBuffActive = true;
        let alliesHealed = 0;
        for (const ally of sim.units) {
          if (
            ally.hp > 0 &&
            ally.id !== unit.id &&
            isFriendlyFaction('player', ally.owner) &&
            hexDistance(unit.col, unit.row, ally.col, ally.row) <= 2
          ) {
            const ah = Math.min(30, ally.maxHp - ally.hp);
            if (ah > 0) {
              ally.hp += ah;
              alliesHealed += 1;
              spawnFloatingText(ally.col, ally.row, `+${ah} HP ★`, '#fbbf24');
            }
          }
        }
        spawnFloatingText(unit.col, unit.row, '★ ¡OPERACIÓN OVERLORD!', '#fbbf24');
        detail = `${gen.name} reactivó movimiento y ataque y curó +30 HP a ${alliesHealed} unidad(es) aliada(s).`;
      } else {
        // Tailored specialty execution for the expanded 70-commander roster
        if (gen.specialty === 'naval') {
          const healAmt = Math.min(20 + gen.stars * 4, unit.maxHp - unit.hp);
          unit.hp += healAmt;
          const targets = sim.units.filter(
            (u) =>
              u.hp > 0 &&
              areHostileFactions('player', u.owner) &&
              hexDistance(unit.col, unit.row, u.col, u.row) <= 3
          );
          if (targets.length > 0) {
            SoundSystem.getInstance().playWcWeaponFire('naval');
            SoundSystem.getInstance().playWcImpact('water', 0.28);
          }
          const dmg = 20 + gen.stars * 3;
          for (const t of targets) {
            spawnCombatFx(unit.col, unit.row, t.col, t.row, 'naval_salvo', gen.accentHex, 24, {
              expKind: 'water',
              speed: 3.0,
              arcHeight: 34,
              expDelay: 0.28,
            });
            t.hp = Math.max(0, t.hp - dmg);
            t.hitFlashDelay = 0.28;
            t.hitFlashTimer = 0.28;
            spawnDamagePopup(t.col, t.row, dmg, {
              variant: t.hp <= 0 ? 'kill' : 'crit',
              subLabel: t.hp <= 0 ? '¡BAJA!' : 'SALVA',
              delay: 0.28,
            });
            if (t.hp <= 0 && t.owner === 'enemy') {
              sim.unitsDestroyedThisRun += 1;
              sim.playerRes.gold += 20;
            }
          }
          sim.units = sim.units.filter((u) => u.hp > 0);
          spawnFloatingText(unit.col, unit.row, `⚓ +${healAmt} HP & Salva`, gen.accentHex);
          detail = `${gen.name} reparó +${healAmt} HP e impactó a ${targets.length} objetivo(s) (-${dmg} HP).`;
        } else if (gen.specialty === 'artillery') {
          unit.hasAttacked = false;
          unit.commanderBuffActive = true;
          const effRange = getUnitEffectiveRange(unit);
          const targets = sim.units.filter(
            (u) =>
              u.hp > 0 &&
              areHostileFactions('player', u.owner) &&
              hexDistance(unit.col, unit.row, u.col, u.row) <= effRange
          );
          if (targets.length > 0) {
            SoundSystem.getInstance().playWcWeaponFire('artillery');
            SoundSystem.getInstance().playWcImpact('shell', 0.28);
          }
          const dmg = 18 + gen.stars * 4;
          for (const t of targets) {
            spawnCombatFx(unit.col, unit.row, t.col, t.row, 'artillery_arc', gen.accentHex, 24, {
              expKind: 'crater',
              speed: 2.8,
              arcHeight: 50,
              expDelay: 0.28,
            });
            t.hp = Math.max(0, t.hp - dmg);
            t.hitFlashDelay = 0.28;
            t.hitFlashTimer = 0.28;
            spawnDamagePopup(t.col, t.row, dmg, {
              variant: t.hp <= 0 ? 'kill' : 'crit',
              subLabel: t.hp <= 0 ? '¡BAJA!' : 'FUEGO',
              delay: 0.28,
            });
            if (t.hp <= 0 && t.owner === 'enemy') {
              sim.unitsDestroyedThisRun += 1;
              sim.playerRes.gold += 20;
            }
          }
          sim.units = sim.units.filter((u) => u.hp > 0);
          spawnFloatingText(unit.col, unit.row, `🎯 ¡${gen.activeName.toUpperCase()}!`, gen.accentHex);
          detail = `${gen.name} recargó disparo (+30% ATQ) e impactó a ${targets.length} blanco(s) (-${dmg} HP).`;
        } else if (gen.specialty === 'armor') {
          if (gen.stars >= 4) unit.hasMoved = false;
          unit.hasAttacked = false;
          unit.commanderBuffActive = true;
          const adjTargets = sim.units.filter(
            (u) =>
              u.hp > 0 &&
              areHostileFactions('player', u.owner) &&
              hexDistance(unit.col, unit.row, u.col, u.row) <= 1
          );
          if (adjTargets.length > 0) {
            SoundSystem.getInstance().playWcWeaponFire('tank');
            SoundSystem.getInstance().playWcImpact('shell', 0.18);
          }
          const dmg = 16 + gen.stars * 3;
          for (const t of adjTargets) {
            spawnCombatFx(unit.col, unit.row, t.col, t.row, 'tank_ap', gen.accentHex, 22, {
              expKind: 'crater',
              speed: 4.2,
              expDelay: 0.18,
            });
            t.hp = Math.max(0, t.hp - dmg);
            t.hitFlashDelay = 0.18;
            t.hitFlashTimer = 0.26;
            spawnDamagePopup(t.col, t.row, dmg, {
              variant: t.hp <= 0 ? 'kill' : 'crit',
              subLabel: t.hp <= 0 ? '¡BAJA!' : 'RUPTURA',
              delay: 0.18,
            });
            if (t.hp <= 0 && t.owner === 'enemy') {
              sim.unitsDestroyedThisRun += 1;
              sim.playerRes.gold += 20;
            }
          }
          sim.units = sim.units.filter((u) => u.hp > 0);
          spawnFloatingText(unit.col, unit.row, `⚡ ¡${gen.activeName.toUpperCase()}!`, gen.accentHex);
          detail = `${gen.name} reactivó el asalto blindado (+30% ATQ${adjTargets.length > 0 ? `, -${dmg} HP a ${adjTargets.length} rival(es)` : ''}).`;
        } else if (gen.specialty === 'infantry') {
          const healAmt = Math.min(22 + gen.stars * 5, unit.maxHp - unit.hp);
          unit.hp += healAmt;
          unit.hasMoved = false;
          unit.commanderBuffActive = true;
          if (gen.dmgTakenMult) unit.fortified = true;
          let alliesHealed = 0;
          for (const ally of sim.units) {
            if (
              ally.hp > 0 &&
              ally.id !== unit.id &&
              isFriendlyFaction('player', ally.owner) &&
              isInfantryUnit(ally.type) &&
              hexDistance(unit.col, unit.row, ally.col, ally.row) <= 2
            ) {
              const ah = Math.min(18, ally.maxHp - ally.hp);
              if (ah > 0) {
                ally.hp += ah;
                alliesHealed += 1;
                spawnFloatingText(ally.col, ally.row, `+${ah} HP ★`, '#34d399');
              }
            }
          }
          spawnFloatingText(unit.col, unit.row, `💚 +${healAmt} HP & Asalto`, gen.accentHex);
          detail = `${gen.name} curó +${healAmt} HP, recargó movimiento${alliesHealed > 0 ? ` y reforzó ${alliesHealed} infantería(s)` : ''}.`;
        } else {
          const healAmt = Math.min(22 + gen.stars * 4, unit.maxHp - unit.hp);
          unit.hp += healAmt;
          unit.hasMoved = false;
          unit.commanderBuffActive = true;
          let inspired = 0;
          for (const ally of sim.units) {
            if (
              ally.hp > 0 &&
              ally.id !== unit.id &&
              isFriendlyFaction('player', ally.owner) &&
              hexDistance(unit.col, unit.row, ally.col, ally.row) <= 2
            ) {
              ally.commanderBuffActive = true;
              const ah = Math.min(16, ally.maxHp - ally.hp);
              if (ah > 0) ally.hp += ah;
              inspired += 1;
              spawnFloatingText(ally.col, ally.row, '★ +30% ATQ', gen.accentHex);
            }
          }
          spawnFloatingText(unit.col, unit.row, `★ ¡${gen.activeName.toUpperCase()}!`, gen.accentHex);
          detail = `${gen.name} curó +${healAmt} HP, recargó marcha e inspiró a ${inspired} aliado(s).`;
        }
      }

      SoundSystem.getInstance().playTargetFound();
      sim.statusBanner = `★ ${gen.name} — ${gen.activeName}: ${detail}`;
      appendBattleLog(sim, {
        phase: 'player',
        kind: 'skirmish',
        title: `★ ${gen.name}: ${gen.activeName}`,
        detail,
        col: unit.col,
        row: unit.row,
        attackerUnitType: unit.type,
      });
      evaluateVictoryOrDefeat(sim);
      bumpUi();
    },
    [
      appendBattleLog,
      bumpUi,
      evaluateVictoryOrDefeat,
      spawnCombatFx,
      spawnDamagePopup,
      spawnFloatingText,
    ]
  );

  const handleFortifyUnit = useCallback(() => {
    const sim = simRef.current;
    if (!sim || sim.phase !== 'player' || !sim.selectedUnitId) return;
    const unit = sim.units.find((u) => u.id === sim.selectedUnitId && u.owner === 'player');
    if (!unit || (unit.hasMoved && unit.hasAttacked)) return;

    const bonuses = computeTechBonuses(sim.playerTech);
    const defPct = Math.round((1 - bonuses.fortifyDmgTakenMult) * 100);
    unit.fortified = true;
    unit.hasMoved = true;
    unit.hasAttacked = true;
    SoundSystem.getInstance().playTargetFound();
    spawnFloatingText(unit.col, unit.row, `🛡 Fortificado (+${defPct}% Def)`, '#38bdf8');
    sim.statusBanner = `${WC_UNITS[unit.type].shortName} fortificado: -${defPct}% daño recibido hasta el próximo turno.`;
    bumpUi();
  }, [bumpUi, spawnFloatingText]);

  const handleRepairUnit = useCallback(() => {
    const sim = simRef.current;
    if (!sim || sim.phase !== 'player' || !sim.selectedUnitId) return;
    const unit = sim.units.find((u) => u.id === sim.selectedUnitId && u.owner === 'player');
    if (!unit || unit.hasMoved || unit.hasAttacked || unit.hp >= unit.maxHp) return;

    const bonuses = computeTechBonuses(sim.playerTech);
    const onFriendlyCity = sim.cities.some(
      (c) => c.owner === 'player' && c.col === unit.col && c.row === unit.row
    );
    const cost = onFriendlyCity ? (bonuses.freeCityRepair ? 0 : 30) : 35;
    if (sim.playerRes.gold < cost) {
      sim.statusBanner = `Necesitas ${cost} Oro para reparar esta unidad.`;
      SoundSystem.getInstance().playIncorrectClick();
      bumpUi();
      return;
    }

    const baseHeal = onFriendlyCity ? 42 : 24;
    const healAmt = Math.min(baseHeal + bonuses.repairBonusHp, unit.maxHp - unit.hp);
    sim.playerRes.gold -= cost;
    unit.hp += healAmt;
    unit.hasMoved = true;
    unit.hasAttacked = true;
    SoundSystem.getInstance().playTargetFound();
    spawnFloatingText(unit.col, unit.row, `+${healAmt} HP`, '#4ade80');
    sim.statusBanner = onFriendlyCity
      ? cost === 0
        ? `Reparación gratuita en ciudad aliada (+${healAmt} HP).`
        : `Unidad reparada en ciudad aliada (+${healAmt} HP).`
      : `Reparación de campaña aplicada (+${healAmt} HP).`;
    bumpUi();
  }, [bumpUi, spawnFloatingText]);

  const handleSelectNextReadyUnit = useCallback(
    (preferAttacker = false) => {
      const sim = simRef.current;
      if (!sim || sim.phase !== 'player') return;
      let pool = sim.units.filter(
        (u) => u.hp > 0 && u.owner === 'player' && (!u.hasMoved || !u.hasAttacked)
      );
      if (preferAttacker) {
        const withTarget = pool.filter(
          (u) => computeAttackableHexes(u, sim.units, sim.cities, sim.fortifications).size > 0
        );
        if (withTarget.length > 0) pool = withTarget;
      }
      if (pool.length === 0) {
        sim.statusBanner = 'Todas tus unidades ya actuaron este turno. Pulsa Pasar Turno.';
        bumpUi();
        return;
      }
      const curIdx = pool.findIndex((u) => u.id === sim.selectedUnitId);
      const nextUnit = pool[(curIdx + 1) % pool.length];
      sim.selectedUnitId = nextUnit.id;
      sim.selectedCityId = null;
      sim.selectedOilBaseId = null;
      sim.selectedPortId = null;
      sim.selectedFortId = null;
      sim.activeAirOp = null;
      sim.activeFortBuild = null;
      focusHex(nextUnit.col, nextUnit.row);
      SoundSystem.getInstance().playButtonClick();
      bumpUi();
    },
    [bumpUi, focusHex]
  );

  const handleResearchTech = useCallback(
    (nodeId: WcTechNodeId) => {
      const sim = simRef.current;
      if (!sim || sim.phase !== 'player') return;
      if (!canResearchTechNode(nodeId, sim.playerTech, sim.playerRes.tech, sim.playerRes.gold)) {
        SoundSystem.getInstance().playIncorrectClick();
        return;
      }
      const node = WC_TECH_NODES[nodeId];
      sim.playerRes.tech -= node.costTech;
      sim.playerRes.gold -= node.costGold;
      sim.playerTech[nodeId] = true;

      // Apply immediate retroactive upgrades to existing empire units, cities and bunkers
      if (nodeId === 'inf_motorized') {
        for (const u of sim.units) {
          if (u.hp > 0 && u.owner === 'player' && isInfantryUnit(u.type)) {
            u.maxHp += 15;
            u.hp += 15;
          }
        }
      } else if (nodeId === 'concrete_bunkers') {
        for (const c of sim.cities) {
          if (c.owner === 'player') {
            c.maxHp += 45;
            c.hp = Math.min(c.maxHp, c.hp + 45);
          }
        }
        for (const ft of sim.fortifications) {
          if (ft.owner === 'player' && !WC_FORTIFICATIONS[ft.type].isMine) {
            ft.maxHp += 35;
            ft.hp = Math.min(ft.maxHp, ft.hp + 35);
          }
        }
      }

      sim.statusBanner = `🔬 Tecnología investigada: ${node.name} (${node.shortEffect}).`;
      SoundSystem.getInstance().playTargetFound();
      bumpUi();
    },
    [bumpUi]
  );

  // Diplomatic Actions in World Conquest (Sign Alliance / Declare War on Neutral Nations)
  const handleForgeAlliance = useCallback(
    (countryId: string) => {
      const sim = simRef.current;
      if (!sim || sim.phase !== 'player' || !sim.campaign.isWorldConquest) return;
      const country = getActiveWorldCountryMap()[countryId];
      if (!country || getCountryLiveFaction(sim, countryId) !== 'neutral') return;
      const costGold = 120;
      if (sim.playerRes.gold < costGold) {
        sim.statusBanner = `Necesitas ${costGold} Oro para firmar una alianza con ${country.name}.`;
        SoundSystem.getInstance().playIncorrectClick();
        bumpUi();
        return;
      }

      sim.playerRes.gold -= costGold;
      for (const c of sim.cities) {
        if (c.countryId === countryId && c.owner === 'neutral') {
          c.owner = 'ally';
          c.isObjective = false;
        }
      }
      for (const u of sim.units) {
        if (u.countryId === countryId && u.owner === 'neutral') {
          u.owner = 'ally';
        }
      }
      for (const ob of sim.oilBases) {
        if (ob.countryId === countryId && ob.owner === 'neutral') {
          ob.owner = 'ally';
        }
      }
      for (const pt of sim.ports) {
        if (pt.countryId === countryId && pt.owner === 'neutral') {
          pt.owner = 'ally';
        }
      }
      for (const ft of sim.fortifications) {
        if (ft.countryId === countryId && ft.owner === 'neutral') {
          ft.owner = 'ally';
        }
      }
      for (const rowArr of sim.tiles) {
        for (const t of rowArr) {
          if (t.countryId === countryId && t.owner === 'neutral') {
            t.owner = 'ally';
          }
        }
      }
      markTerrainDirty();

      SoundSystem.getInstance().playTargetFound();
      spawnFloatingText(country.col, country.row, `★ ¡Alianza: ${country.name}!`, '#34d399');
      sim.statusBanner = `🤝 ¡Alianza firmada con ${country.name}! Sus tropas ahora combaten junto a ti.`;
      appendBattleLog(sim, {
        phase: 'player',
        kind: 'diplomacy',
        title: `Alianza firmada con ${country.name}`,
        detail: `${country.name} se une a tu coalición política y movilizará sus fuerzas contra el enemigo (-${costGold} Oro).`,
        col: country.col,
        row: country.row,
      });
      bumpUi();
    },
    [bumpUi, spawnFloatingText]
  );

  const handleDeclareWar = useCallback(
    (countryId: string) => {
      const sim = simRef.current;
      if (!sim || sim.phase !== 'player' || !sim.campaign.isWorldConquest) return;
      const country = getActiveWorldCountryMap()[countryId];
      if (!country || getCountryLiveFaction(sim, countryId) !== 'neutral') return;

      for (const c of sim.cities) {
        if (c.countryId === countryId && c.owner === 'neutral') {
          c.owner = 'enemy';
          if (c.id === `cap_${countryId}`) c.isObjective = true;
        }
      }
      for (const u of sim.units) {
        if (u.countryId === countryId && u.owner === 'neutral') {
          u.owner = 'enemy';
        }
      }
      for (const ob of sim.oilBases) {
        if (ob.countryId === countryId && ob.owner === 'neutral') {
          ob.owner = 'enemy';
        }
      }
      for (const pt of sim.ports) {
        if (pt.countryId === countryId && pt.owner === 'neutral') {
          pt.owner = 'enemy';
        }
      }
      for (const ft of sim.fortifications) {
        if (ft.countryId === countryId && ft.owner === 'neutral') {
          ft.owner = 'enemy';
        }
      }
      for (const rowArr of sim.tiles) {
        for (const t of rowArr) {
          if (t.countryId === countryId && t.owner === 'neutral') {
            t.owner = 'enemy';
          }
        }
      }
      markTerrainDirty();

      SoundSystem.getInstance().playIncorrectClick();
      spawnFloatingText(country.col, country.row, `⚔ ¡Guerra: ${country.name}!`, '#fb7185');
      sim.statusBanner = `⚔ ¡Declaración de guerra contra ${country.name}! Ahora es territorio hostil.`;
      appendBattleLog(sim, {
        phase: 'player',
        kind: 'diplomacy',
        title: `Guerra declarada a ${country.name}`,
        detail: `Las relaciones diplomáticas con ${country.name} se han roto. Sus fuerzas pasan al bando enemigo.`,
        col: country.col,
        row: country.row,
      });
      bumpUi();
    },
    [bumpUi, spawnFloatingText]
  );

  // Stepped animated Enemy Coalition AI + Political Allies AI turn
  const handleEndTurn = useCallback(async () => {
    const sim = simRef.current;
    if (!sim || sim.phase !== 'player' || screenRef.current !== 'PLAYING') return;

    const runId = ++aiRunIdRef.current;
    const wait = (ms: number) => new Promise<void>((res) => window.setTimeout(res, ms));

    // Before ending player turn, any unfired player armed fortifications (coastal_gun, land_fort, bunker, aa_gun) auto-fire at closest hostile in range!
    for (const ft of [...sim.fortifications]) {
      if (ft.hp <= 0 || ft.owner !== 'player' || ft.hasAttacked) continue;
      const fDef = WC_FORTIFICATIONS[ft.type];
      if (fDef.isMine || fDef.attack <= 0 || fDef.range <= 0) continue;
      const hostileInRange = sim.units
        .filter(
          (u) =>
            u.hp > 0 &&
            areHostileFactions('player', u.owner) &&
            hexDistance(ft.col, ft.row, u.col, u.row) <= fDef.range
        )
        .sort((a, b) => a.hp - b.hp)[0];
      if (hostileInRange) {
        executeFortAttack(sim, ft, hostileInRange.col, hostileInRange.row);
        if (evaluateVictoryOrDefeat(sim)) return;
      }
    }

    sim.phase = 'enemy';
    sim.selectedUnitId = null;
    sim.selectedCityId = null;
    sim.selectedOilBaseId = null;
    sim.selectedPortId = null;
    sim.selectedFortId = null;
    sim.activeAirOp = null;
    sim.activeFortBuild = null;
    setActiveDrawer('none');
    sim.statusBanner = `Turno de ${sim.campaign.enemyNation}...`;
    SoundSystem.getInstance().playButtonClick();
    bumpUi();

    const isWorld = Boolean(sim.campaign.isWorldConquest);
    let enemyBonuses = computeTechBonuses(sim.enemyTech);
    const enemyIncome = getIncomeForFaction(sim.cities, sim.oilBases, 'enemy', enemyBonuses);
    const vetMult = sim.difficulty === 'veteran' ? 1.18 : 1;
    // Cap world AI treasury growth so nearby frontline nations recruit steadily without flooding the globe
    sim.enemyRes.gold += Math.min(isWorld ? 300 : 9999, Math.round(enemyIncome.gold * vetMult));
    sim.enemyRes.oil += Math.min(isWorld ? 120 : 9999, Math.round(enemyIncome.oil * vetMult));
    sim.enemyRes.industry += Math.min(isWorld ? 130 : 9999, Math.round(enemyIncome.industry * vetMult));
    sim.enemyRes.tech += Math.min(isWorld ? 55 : 9999, Math.round(enemyIncome.tech * vetMult));

    // Rival nations advance through the technology tree over the course of the war
    let enemyResearchedName: string | null = null;
    if (sim.turn >= 2) {
      const candidateTechs = [...ALL_TECH_NODE_IDS].sort(
        (a, b) => WC_TECH_NODES[a].tier - WC_TECH_NODES[b].tier
      );
      const chosenTech = candidateTechs.find((id) =>
        canResearchTechNode(id, sim.enemyTech, sim.enemyRes.tech, sim.enemyRes.gold)
      );
      if (chosenTech) {
        const node = WC_TECH_NODES[chosenTech];
        sim.enemyRes.tech -= node.costTech;
        sim.enemyRes.gold -= node.costGold;
        sim.enemyTech[chosenTech] = true;
        enemyResearchedName = node.name;
        if (chosenTech === 'inf_motorized') {
          for (const u of sim.units) {
            if (u.hp > 0 && u.owner === 'enemy' && isInfantryUnit(u.type)) {
              u.maxHp += 15;
              u.hp += 15;
            }
          }
        } else if (chosenTech === 'concrete_bunkers') {
          for (const c of sim.cities) {
            if (c.owner === 'enemy') {
              c.maxHp += 45;
              c.hp = Math.min(c.maxHp, c.hp + 45);
            }
          }
        }
        enemyBonuses = computeTechBonuses(sim.enemyTech);
      }
    }

    for (const c of sim.cities) {
      if (c.owner === 'enemy' && c.hp > 0 && c.hp < c.maxHp) {
        c.hp = Math.min(c.maxHp, c.hp + 14 + enemyBonuses.cityRegenBonus);
      }
    }
    if (enemyBonuses.autoHealPerTurn > 0) {
      for (const u of sim.units) {
        if (u.hp > 0 && u.owner === 'enemy' && u.hp < u.maxHp) {
          u.hp = Math.min(u.maxHp, u.hp + enemyBonuses.autoHealPerTurn);
        }
      }
    }

    // Coalition assets targeted by Enemies (Player + Political Allies — NEVER Neutrals!)
    const coalitionAssets = [
      ...sim.cities
        .filter((c) => isFriendlyFaction(c.owner, 'player'))
        .map((c) => ({ col: c.col, row: c.row, isPlayer: c.owner === 'player' })),
      ...sim.units
        .filter((u) => u.hp > 0 && isFriendlyFaction(u.owner, 'player'))
        .map((u) => ({ col: u.col, row: u.row, isPlayer: u.owner === 'player' })),
    ];
    const distToCoalitionFront = (col: number, row: number): number => {
      if (coalitionAssets.length === 0) return 999;
      let minD = 999;
      for (const ca of coalitionAssets) {
        const d = hexDistance(col, row, ca.col, ca.row);
        if (d < minD) minD = d;
      }
      return minD;
    };

    // Enemy recruitment (up to 2 frontline units per turn)
    const aiFrontRadius = 16;
    const enemyCities = sim.cities
      .filter(
        (c) =>
          c.owner === 'enemy' &&
          !sim.units.some((u) => u.hp > 0 && u.col === c.col && u.row === c.row) &&
          (!isWorld || distToCoalitionFront(c.col, c.row) <= aiFrontRadius)
      )
      .sort((a, b) => distToCoalitionFront(a.col, a.row) - distToCoalitionFront(b.col, b.row));

    const newlyRecruitedIds = new Set<string>();
    for (const ec of enemyCities) {
      if (newlyRecruitedIds.size >= 2) break;
      const candidates: WcUnitType[] =
        ec.level >= 3
          ? [
              'heavy_tank',
              'rocket_artillery',
              'commando',
              'tank_destroyer',
              'mobile_artillery',
              'tank',
              'mech_infantry',
              'howitzer_155',
              'light_tank',
              'infantry',
            ]
          : ec.level >= 2
          ? [
              'tank_destroyer',
              'mobile_artillery',
              'tank',
              'howitzer_155',
              'mech_infantry',
              'assault_infantry',
              'light_tank',
              'artillery',
              'infantry',
            ]
          : [
              'tank',
              'howitzer_155',
              'assault_infantry',
              'light_tank',
              'artillery',
              'armored_car',
              'mortar_team',
              'infantry',
              'militia',
            ];
      const chosen = candidates.find((t) => {
        const costs = getUnitRecruitCosts(t, enemyBonuses);
        return (
          sim.enemyRes.gold >= costs.gold &&
          sim.enemyRes.oil >= costs.oil &&
          sim.enemyRes.industry >= costs.industry &&
          sim.enemyRes.tech >= costs.tech
        );
      });
      if (chosen) {
        const d = WC_UNITS[chosen];
        const costs = getUnitRecruitCosts(chosen, enemyBonuses);
        sim.enemyRes.gold -= costs.gold;
        sim.enemyRes.oil -= costs.oil;
        sim.enemyRes.industry -= costs.industry;
        sim.enemyRes.tech -= costs.tech;
        const hpBonus =
          (sim.difficulty === 'veteran' ? 15 : 0) +
          (isInfantryUnit(chosen) ? enemyBonuses.infantryMaxHpBonus : 0);
        const newId = `u_${sim.nextUnitNum++}`;
        sim.units.push({
          id: newId,
          type: chosen,
          owner: 'enemy',
          countryId: ec.countryId,
          col: ec.col,
          row: ec.row,
          hp: d.maxHp + hpBonus,
          maxHp: d.maxHp + hpBonus,
          hasMoved: true,
          hasAttacked: true,
        });
        newlyRecruitedIds.add(newId);
        spawnFloatingText(ec.col, ec.row, `+${d.shortName}`, '#fb7185');
      }
    }

    // Enemy Naval Port recruitment (up to 1 ship per turn from a free frontline enemy port)
    const enemyPorts = sim.ports
      .filter(
        (p) =>
          p.owner === 'enemy' &&
          !sim.units.some((u) => u.hp > 0 && u.col === p.col && u.row === p.row) &&
          (!isWorld || distToCoalitionFront(p.col, p.row) <= aiFrontRadius + 4)
      )
      .sort((a, b) => distToCoalitionFront(a.col, a.row) - distToCoalitionFront(b.col, b.row));

    if (enemyPorts.length > 0 && sim.turn % 2 === 0) {
      const ep = enemyPorts[0];
      const shipCandidates: Array<'battleship' | 'cruiser' | 'destroyer'> =
        ep.level >= 2 ? ['battleship', 'cruiser', 'destroyer'] : ['cruiser', 'destroyer'];
      const chosenShip = shipCandidates.find((st) => {
        const costs = getUnitRecruitCosts(st, enemyBonuses);
        return (
          sim.enemyRes.gold >= costs.gold &&
          sim.enemyRes.oil >= costs.oil &&
          sim.enemyRes.industry >= costs.industry &&
          sim.enemyRes.tech >= costs.tech
        );
      });
      if (chosenShip) {
        const d = WC_UNITS[chosenShip];
        const costs = getUnitRecruitCosts(chosenShip, enemyBonuses);
        sim.enemyRes.gold -= costs.gold;
        sim.enemyRes.oil -= costs.oil;
        sim.enemyRes.industry -= costs.industry;
        sim.enemyRes.tech -= costs.tech;
        const hpBonus = (sim.difficulty === 'veteran' ? 15 : 0) + (ep.level >= 2 ? 25 : 0);
        const newId = `u_${sim.nextUnitNum++}`;
        sim.units.push({
          id: newId,
          type: chosenShip,
          owner: 'enemy',
          countryId: ep.countryId,
          col: ep.col,
          row: ep.row,
          hp: d.maxHp + hpBonus,
          maxHp: d.maxHp + hpBonus,
          hasMoved: true,
          hasAttacked: true,
        });
        newlyRecruitedIds.add(newId);
        spawnFloatingText(ep.col, ep.row, `⚓ +${d.shortName}`, '#fb7185');
      }
    }

    await wait(isWorld ? 110 : 210);
    if (aiRunIdRef.current !== runId || !simRef.current) return;

    // Helper: execute one AI faction's frontline turn (used for both 'enemy' and 'ally')
    const runFactionAiStep = async (
      aiFaction: 'enemy' | 'ally',
      techBonuses: WcTechBonuses,
      maxUnitsToMove: number
    ): Promise<boolean> => {
      // Armed fortifications of this AI faction fire defensive salvos at any hostile unit in range
      let fortFiredCount = 0;
      for (const ft of [...sim.fortifications]) {
        if (ft.hp <= 0 || ft.owner !== aiFaction) continue;
        ft.hasAttacked = false;
        const fDef = WC_FORTIFICATIONS[ft.type];
        if (fDef.isMine || fDef.attack <= 0 || fDef.range <= 0) continue;
        const target = sim.units
          .filter(
            (u) =>
              u.hp > 0 &&
              areHostileFactions(aiFaction, u.owner) &&
              hexDistance(ft.col, ft.row, u.col, u.row) <= fDef.range
          )
          .sort((a, b) => a.hp - b.hp)[0];
        if (target && fortFiredCount < 5) {
          fortFiredCount += 1;
          executeFortAttack(sim, ft, target.col, target.row);
          if (evaluateVictoryOrDefeat(sim)) return true;
        }
      }

      const targetAssets = [
        ...sim.cities
          .filter((c) => areHostileFactions(aiFaction, c.owner))
          .map((c) => ({ col: c.col, row: c.row, hp: c.hp })),
        ...sim.units
          .filter((u) => u.hp > 0 && areHostileFactions(aiFaction, u.owner))
          .map((u) => ({ col: u.col, row: u.row, hp: u.hp })),
      ];
      if (targetAssets.length === 0) return false;

      const distToHostile = (col: number, row: number): number => {
        let minD = 999;
        for (let i = 0; i < targetAssets.length; i++) {
          const ta = targetAssets[i];
          const d = hexDistance(col, row, ta.col, ta.row);
          if (d < minD) minD = d;
        }
        return minD;
      };

      // Precompute distance to nearest hostile ONCE per unit (eliminates O(U log U * G) scans inside .sort!)
      const scoredCandidates: Array<{ unit: WcUnit; dist: number; atk: number }> = [];
      for (let i = 0; i < sim.units.length; i++) {
        const u = sim.units[i];
        if (u.hp <= 0 || u.owner !== aiFaction || newlyRecruitedIds.has(u.id)) continue;
        const d = distToHostile(u.col, u.row);
        if (isWorld && d > aiFrontRadius) continue;
        scoredCandidates.push({ unit: u, dist: d, atk: WC_UNITS[u.type].attack });
      }
      scoredCandidates.sort((a, b) => (a.dist !== b.dist ? a.dist - b.dist : b.atk - a.atk));
      const queue = scoredCandidates.slice(0, maxUnitsToMove).map((x) => x.unit);

      for (const unit of queue) {
        unit.hasMoved = false;
        unit.hasAttacked = false;
        unit.fortified = false;
      }

      const pickBestTarget = (u: WcUnit): { col: number; row: number } | null => {
        const range = getUnitEffectiveRange(u, sim.fortifications);
        let best: { col: number; row: number; score: number } | null = null;
        for (let i = 0; i < sim.units.length; i++) {
          const tu = sim.units[i];
          if (tu.hp <= 0 || !areHostileFactions(aiFaction, tu.owner)) continue;
          const d = hexDistance(u.col, u.row, tu.col, tu.row);
          if (d <= range) {
            const score = 120 - tu.hp * 0.4 + (tu.generalId ? 25 : 0);
            if (!best || score > best.score) best = { col: tu.col, row: tu.row, score };
          }
        }
        for (let i = 0; i < sim.cities.length; i++) {
          const tc = sim.cities[i];
          if (!areHostileFactions(aiFaction, tc.owner) || tc.hp <= 0) continue;
          const d = hexDistance(u.col, u.row, tc.col, tc.row);
          if (d <= range) {
            const score = 105 - tc.hp * 0.25 + tc.level * 15;
            if (!best || score > best.score) best = { col: tc.col, row: tc.row, score };
          }
        }
        for (let i = 0; i < sim.fortifications.length; i++) {
          const tf = sim.fortifications[i];
          if (
            tf.hp <= 0 ||
            WC_FORTIFICATIONS[tf.type].isMine ||
            !areHostileFactions(aiFaction, tf.owner)
          ) {
            continue;
          }
          const d = hexDistance(u.col, u.row, tf.col, tf.row);
          if (d <= range) {
            const score = 96 - tf.hp * 0.2;
            if (!best || score > best.score) best = { col: tf.col, row: tf.row, score };
          }
        }
        return best ? { col: best.col, row: best.row } : null;
      };

      let animatedSteps = 0;
      let batchCounter = 0;
      const stepDelay = isWorld ? 70 : 210;

      for (const unit of queue) {
        if (aiRunIdRef.current !== runId || screenRef.current !== 'PLAYING') return true;
        if (unit.hp <= 0) continue;

        const immediateTarget =
          getUnitEffectiveRange(unit, sim.fortifications) > 1 ? pickBestTarget(unit) : null;
        if (immediateTarget) {
          executeAttack(sim, unit, immediateTarget.col, immediateTarget.row);
          if (evaluateVictoryOrDefeat(sim)) return true;
          if (animatedSteps < 8) {
            bumpUi();
            animatedSteps++;
            await wait(stepDelay);
          }
          continue;
        }

        const reachable = computeReachableHexes(
          unit,
          sim.tiles,
          sim.units,
          sim.cities,
          true,
          techBonuses,
          sim.fortifications,
          sim.weather
        );
        if (reachable.size > 0) {
          // O(1) lookup set for empty hostile cities + collect ONLY top 6 nearest goals per unit (50x faster!)
          const emptyHostileCityNums = new Set<number>();
          const nearGoals: Array<{ col: number; row: number; priority: number; baseDist: number }> = [];
          const considerGoal = (col: number, row: number, priority: number) => {
            const baseDist = hexDistance(unit.col, unit.row, col, row) + priority;
            if (nearGoals.length < 6) {
              nearGoals.push({ col, row, priority, baseDist });
            } else {
              let worstIdx = 0;
              for (let k = 1; k < nearGoals.length; k++) {
                if (nearGoals[k].baseDist > nearGoals[worstIdx].baseDist) worstIdx = k;
              }
              if (baseDist < nearGoals[worstIdx].baseDist) {
                nearGoals[worstIdx] = { col, row, priority, baseDist };
              }
            }
          };

          for (let i = 0; i < sim.cities.length; i++) {
            const tc = sim.cities[i];
            if (areHostileFactions(aiFaction, tc.owner)) {
              if (tc.hp === 0) emptyHostileCityNums.add((tc.row << 10) | tc.col);
              considerGoal(tc.col, tc.row, tc.hp === 0 ? 0 : 1);
            }
          }
          for (let i = 0; i < sim.units.length; i++) {
            const tu = sim.units[i];
            if (tu.hp > 0 && areHostileFactions(aiFaction, tu.owner)) {
              considerGoal(tu.col, tu.row, 1.5);
            }
          }

          if (nearGoals.length > 0) {
            let currentMinDist = 9999;
            for (let g = 0; g < nearGoals.length; g++) {
              if (nearGoals[g].baseDist < currentMinDist) currentMinDist = nearGoals[g].baseDist;
            }

            let bestHex: { col: number; row: number; score: number } | null = null;
            for (const key of reachable) {
              const comma = key.indexOf(',');
              const c = Number(key.slice(0, comma));
              const r = Number(key.slice(comma + 1));
              let score: number;
              if (emptyHostileCityNums.has((r << 10) | c)) {
                score = -100;
              } else {
                let minDist = 9999;
                for (let g = 0; g < nearGoals.length; g++) {
                  const ng = nearGoals[g];
                  const d = hexDistance(c, r, ng.col, ng.row) + ng.priority;
                  if (d < minDist) minDist = d;
                }
                score = minDist;
              }
              if (!bestHex || score < bestHex.score) {
                bestHex = { col: c, row: r, score };
              }
            }

            if (bestHex && (bestHex.score < currentMinDist - 0.1 || bestHex.score < 0)) {
              const prevCol = unit.col;
              const prevRow = unit.row;
              const { hexSize, panX, panY } = camRef.current;
              const prevPx = hexToPixel(prevCol, prevRow, hexSize, panX, panY);
              unit.renderX = prevPx.x;
              unit.renderY = prevPx.y;
              unit.col = bestHex.col;
              unit.row = bestHex.row;
              unit.hasMoved = true;
              captureHexAndCity(sim, unit, bestHex.col, bestHex.row, prevCol, prevRow);
              if (evaluateVictoryOrDefeat(sim)) return true;
              if (animatedSteps < 8) {
                bumpUi();
                animatedSteps++;
                await wait(isWorld ? 55 : 175);
              }
            }
          }
        }

        if (aiRunIdRef.current !== runId || screenRef.current !== 'PLAYING') return true;
        if (unit.hp <= 0) continue;

        const postTarget = pickBestTarget(unit);
        if (postTarget) {
          executeAttack(sim, unit, postTarget.col, postTarget.row);
          if (evaluateVictoryOrDefeat(sim)) return true;
          if (animatedSteps < 8) {
            bumpUi();
            animatedSteps++;
            await wait(stepDelay);
          }
        }

        // Yield briefly on low-end devices every 4 off-screen AI units so touch/UI stays responsive
        batchCounter++;
        if (lowPowerRef.current && animatedSteps >= 8 && batchCounter % 4 === 0) {
          await wait(0);
        }
      }

      bumpUi();
      return false;
    };

    // 1. Enemy Coalition AI Phase
    const endedAfterEnemy = await runFactionAiStep('enemy', enemyBonuses, isWorld ? 18 : 40);
    if (endedAfterEnemy || aiRunIdRef.current !== runId || screenRef.current !== 'PLAYING') return;

    // 2. Political Allies AI Phase (your geopolitical allies actively fight enemies alongside you!)
    const hasAllies =
      sim.units.some((u) => u.hp > 0 && u.owner === 'ally') ||
      sim.cities.some((c) => c.owner === 'ally');
    if (hasAllies) {
      const playerBonusesNow = computeTechBonuses(sim.playerTech);
      sim.statusBanner = 'Turno de tus Aliados políticos...';
      bumpUi();

      for (const c of sim.cities) {
        if (c.owner === 'ally' && c.hp > 0 && c.hp < c.maxHp) {
          c.hp = Math.min(c.maxHp, c.hp + 14);
        }
      }
      // Every other turn, one empty frontline allied city reinforces with infantry or tank
      if (isWorld && sim.turn % 2 === 1) {
        const enemyCoords = sim.cities
          .filter((c) => c.owner === 'enemy')
          .map((c) => ({ col: c.col, row: c.row }));
        const emptyAllyCity = sim.cities
          .filter(
            (c) =>
              c.owner === 'ally' &&
              !sim.units.some((u) => u.hp > 0 && u.col === c.col && u.row === c.row) &&
              enemyCoords.some((e) => hexDistance(c.col, c.row, e.col, e.row) <= 14)
          )
          .sort((a, b) => b.level - a.level)[0];
        if (emptyAllyCity) {
          const ut: WcUnitType = emptyAllyCity.level >= 2 ? 'tank' : 'infantry';
          const d = WC_UNITS[ut];
          const newId = `u_${sim.nextUnitNum++}`;
          sim.units.push({
            id: newId,
            type: ut,
            owner: 'ally',
            countryId: emptyAllyCity.countryId,
            col: emptyAllyCity.col,
            row: emptyAllyCity.row,
            hp: d.maxHp,
            maxHp: d.maxHp,
            hasMoved: true,
            hasAttacked: true,
          });
          newlyRecruitedIds.add(newId);
          spawnFloatingText(emptyAllyCity.col, emptyAllyCity.row, `+${d.shortName}`, '#34d399');
        }
      }

      const endedAfterAllies = await runFactionAiStep('ally', playerBonusesNow, 14);
      if (endedAfterAllies || aiRunIdRef.current !== runId || screenRef.current !== 'PLAYING') {
        return;
      }
    }

    if (aiRunIdRef.current !== runId || screenRef.current !== 'PLAYING') return;

    sim.turn += 1;
    if (evaluateVictoryOrDefeat(sim)) return;

    const playerBonuses = computeTechBonuses(sim.playerTech);
    const playerIncome = getIncomeForFaction(sim.cities, sim.oilBases, 'player', playerBonuses);
    sim.playerRes.gold += playerIncome.gold;
    sim.playerRes.oil += playerIncome.oil;
    sim.playerRes.industry += playerIncome.industry;
    sim.playerRes.tech += playerIncome.tech;

    for (const c of sim.cities) {
      if (c.owner === 'player' && c.hp > 0 && c.hp < c.maxHp) {
        c.hp = Math.min(c.maxHp, c.hp + 18 + playerBonuses.cityRegenBonus);
      }
    }
    for (const ft of sim.fortifications) {
      if (ft.owner === 'player' && ft.hp > 0) {
        ft.hasAttacked = false;
      }
    }
    let autoHealedShown = 0;
    for (const u of sim.units) {
      u.hasMoved = false;
      u.hasAttacked = false;
      u.commanderBuffActive = false;
      if (u.commanderCooldown && u.commanderCooldown > 0) {
        u.commanderCooldown = Math.max(0, u.commanderCooldown - 1);
      }
      if (u.owner === 'player') {
        u.fortified = false;
        const cmdRegen = getCommanderTurnRegen(u, sim.units);
        const nearLandFort = sim.fortifications.some(
          (f) =>
            f.hp > 0 &&
            isFriendlyFaction(u.owner, f.owner) &&
            (WC_FORTIFICATIONS[f.type].turnRepairHp ?? 0) > 0 &&
            hexDistance(u.col, u.row, f.col, f.row) <= 1
        );
        const fortRepair = nearLandFort ? 14 : 0;
        const totalHeal = Math.min(
          u.maxHp - u.hp,
          (playerBonuses.autoHealPerTurn > 0 ? playerBonuses.autoHealPerTurn : 0) +
            cmdRegen +
            fortRepair
        );
        if (totalHeal > 0 && u.hp > 0) {
          u.hp += totalHeal;
          if (autoHealedShown < 8) {
            spawnFloatingText(
              u.col,
              u.row,
              fortRepair > 0
                ? `+${totalHeal} HP 🏰`
                : cmdRegen > 0
                ? `+${totalHeal} HP ★`
                : `+${totalHeal} HP`,
              '#4ade80'
            );
            autoHealedShown += 1;
          }
        }
      }
    }

    const nextWeatherState = pickNextDynamicWeather(sim.campaign, sim.turn);
    const weatherChanged = nextWeatherState.current !== sim.weather;
    sim.weather = nextWeatherState.current;
    sim.weatherForecast = nextWeatherState.next;
    if (weatherChanged) {
      const wInfo = WC_WEATHER[sim.weather];
      appendBattleLog(sim, {
        phase: 'player',
        kind: 'weather',
        title: `Cambio climático: ${wInfo.name}`,
        detail: wInfo.summary,
      });
    }

    sim.phase = 'player';
    sim.statusBanner = `Turno ${sim.turn} (${WC_WEATHER[sim.weather].shortName}): +${playerIncome.gold} Oro, +${playerIncome.oil} Petróleo, +${playerIncome.industry} Ind, +${playerIncome.tech} Tec${
      weatherChanged ? ` • 🌦 Nuevo clima: ${WC_WEATHER[sim.weather].name}` : ''
    }${enemyResearchedName ? ` • 🔬 Rival investigó: ${enemyResearchedName}` : ''}`;
    SoundSystem.getInstance().playButtonClick();
    multiplayerClient.sendTelemetry({
      score: sim.citiesCapturedThisRun * 200 + sim.unitsDestroyedThisRun * 50 + sim.turn * 25,
      kills: sim.unitsDestroyedThisRun,
      level: sim.turn,
      hpPct: 100,
      statusLabel: `Turno ${sim.turn} · ${sim.cities.filter((c) => c.owner === 'player').length} Ciudades`,
    });
    multiplayerClient.sendAction(
      'world_turn',
      {
        turn: sim.turn,
        cities: sim.cities.filter((c) => c.owner === 'player').length,
      },
      `🗺️ ${multiplayerClient.getPlayerName()} avanzó al Turno ${sim.turn}`
    );
    bumpUi();
  }, [
    bumpUi,
    captureHexAndCity,
    evaluateVictoryOrDefeat,
    executeAttack,
    executeFortAttack,
    spawnFloatingText,
  ]);

  const getCanvasLocalCoords = (
    e: React.PointerEvent<HTMLCanvasElement> | React.WheelEvent<HTMLCanvasElement>
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return;
    const { x, y } = getCanvasLocalCoords(e);
    dragRef.current = {
      active: true,
      moved: false,
      startX: x,
      startY: y,
      origPanX: camRef.current.panX,
      origPanY: camRef.current.panY,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const sim = simRef.current;
    if (!sim) return;
    const { x, y } = getCanvasLocalCoords(e);

    if (dragRef.current.active) {
      const dx = x - dragRef.current.startX;
      const dy = y - dragRef.current.startY;
      if (Math.hypot(dx, dy) > 6) {
        dragRef.current.moved = true;
        camRef.current.panX = dragRef.current.origPanX + dx;
        camRef.current.panY = dragRef.current.origPanY + dy;
        snapUnitRenderCoords();
      }
      if (dragRef.current.moved) return;
    }

    const hit = pixelToHex(
      x,
      y,
      camRef.current.hexSize,
      camRef.current.panX,
      camRef.current.panY,
      sim.campaign.cols,
      sim.campaign.rows
    );
    const prev = hoveredHexRef.current;
    if (hit?.col !== prev?.col || hit?.row !== prev?.row) {
      hoveredHexRef.current = hit;
      // Only trigger a React state update when hovering over (or leaving) an attackable target for combat preview
      const atkSet = tacticalCacheRef.current.attackableHexes;
      const isAttackHover =
        Boolean(hit) &&
        sim.phase === 'player' &&
        Boolean(sim.selectedUnitId) &&
        !sim.activeAirOp &&
        atkSet.has(hexKey(hit!.col, hit!.row));
      if (isAttackHover) {
        setHoveredHexState(hit);
      } else {
        setHoveredHexState((cur) => (cur ? null : cur));
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const sim = simRef.current;
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    dragRef.current.moved = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (wasMoved && sim) {
      scheduleSaveActiveMatch(false);
    }
    if (!wasMoved && sim) {
      const { x, y } = getCanvasLocalCoords(e);
      const hit = pixelToHex(
        x,
        y,
        camRef.current.hexSize,
        camRef.current.panX,
        camRef.current.panY,
        sim.campaign.cols,
        sim.campaign.rows
      );
      if (hit) {
        handleHexClick(hit.col, hit.row);
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const { x, y } = getCanvasLocalCoords(e);
    const minZoom = simRef.current?.campaign.isWorldConquest ? 4.5 : 28;
    const prevSize = camRef.current.hexSize;
    const step = prevSize < 12 ? 1.2 : prevSize < 22 ? 2.5 : 4;
    const nextSize = Math.max(minZoom, Math.min(72, prevSize + (e.deltaY < 0 ? step : -step)));
    if (nextSize === prevSize) return;
    const scale = nextSize / prevSize;
    camRef.current.panX = x - (x - camRef.current.panX) * scale;
    camRef.current.panY = y - (y - camRef.current.panY) * scale;
    camRef.current.hexSize = nextSize;
    snapUnitRenderCoords();
    if (simRef.current) {
      saveActiveWcMatch(simRef.current, camRef.current);
    }
  };

  const adjustZoom = (delta: number) => {
    const host = mapHostRef.current;
    const cx = (host?.clientWidth ?? 960) / 2;
    const cy = (host?.clientHeight ?? 540) / 2;
    const minZoom = simRef.current?.campaign.isWorldConquest ? 4.5 : 28;
    const prevSize = camRef.current.hexSize;
    const adjDelta = prevSize < 12 ? Math.sign(delta) * 1.5 : prevSize < 22 ? Math.sign(delta) * 3 : delta;
    const nextSize = Math.max(minZoom, Math.min(72, prevSize + adjDelta));
    if (nextSize === prevSize) return;
    const scale = nextSize / prevSize;
    camRef.current.panX = cx - (cx - camRef.current.panX) * scale;
    camRef.current.panY = cy - (cy - camRef.current.panY) * scale;
    camRef.current.hexSize = nextSize;
    snapUnitRenderCoords();
    if (simRef.current) {
      saveActiveWcMatch(simRef.current, camRef.current);
    }
  };

  const handleReturnToMainMenu = useCallback(() => {
    aiRunIdRef.current += 1;
    if (simRef.current) {
      simRef.current.phase = 'player';
      saveActiveWcMatch(simRef.current, camRef.current);
    }
    setActiveDrawer('none');
    setShowCampaignBriefingModal(false);
    setConfirmDeleteSavedMatch(false);
    setBlockedNewMatchAttempt(null);
    setScreen('TITLE_MENU');
    SoundSystem.getInstance().playButtonClick();
  }, []);

  // =========================================================================
  // RENDER: CAMPAIGN SELECTION & WORLD CONQUEST COUNTRY PICKER
  // =========================================================================
  if (screen === 'TITLE_MENU') {
    const totalStars =
      WC_CAMPAIGNS.reduce((sum, c) => sum + (record.stars[c.id] ?? 0), 0) +
      (record.stars.world_conquest ?? 0);
    const maxStars = (WC_CAMPAIGNS.length + 1) * 3;
    const theaterRegions: Array<'Todos' | WcTheaterRegion> = [
      'Todos',
      'Europa Occidental',
      'Frente Oriental',
      'Mediterráneo y África',
      'Pacífico y Asia',
    ];
    const filteredTheaters =
      theaterFilter === 'Todos'
        ? WC_CAMPAIGNS
        : WC_CAMPAIGNS.filter((c) => c.theaterRegion === theaterFilter);

    const eraCountries = getEraCountries(selectedEraYear);
    const eraCountryMap = getEraCountryMap(selectedEraYear);
    const eraBlocInfoMap = getEraBlocInfo(selectedEraYear);
    const eraMeta = WC_HISTORICAL_ERA_INFO[selectedEraYear];
    const resolvedSelectedId = resolveEraSovereign(selectedCountryId, selectedEraYear);
    const chosenCountry = eraCountryMap[resolvedSelectedId] ?? eraCountries[0];
    const diplomacyPreview = getWorldDiplomacySummary(chosenCountry.id, selectedEraYear);
    const chosenBlocInfo = eraBlocInfoMap[diplomacyPreview.bloc];
    const searchNorm = countrySearch.trim().toLowerCase();
    const filteredCountries = eraCountries.filter((c) => {
      if (continentFilter !== 'Todos' && c.continent !== continentFilter) return false;
      if (searchNorm) {
        const matchTerritories = c.controlledTerritoryNames?.some((t) =>
          t.toLowerCase().includes(searchNorm)
        );
        return (
          c.name.toLowerCase().includes(searchNorm) ||
          c.capital.toLowerCase().includes(searchNorm) ||
          Boolean(matchTerritories)
        );
      }
      return true;
    });

    const continents: Array<'Todos' | WcContinent> = [
      'Todos',
      'América',
      'Europa',
      'África',
      'Asia',
      'Oceanía',
    ];

    const savedSim = simRef.current;
    const savedEraYear =
      (savedSim?.campaign.worldEraYear as WcHistoricalYear | undefined) ?? 1939;
    const savedCountry =
      savedSim?.campaign.isWorldConquest && savedSim.campaign.playerCountryId
        ? getEraCountryMap(savedEraYear)[savedSim.campaign.playerCountryId]
        : null;
    const savedPlayerCities = savedSim
      ? savedSim.cities.filter((c) => c.owner === 'player').length
      : 0;
    const savedPlayerUnits = savedSim
      ? savedSim.units.filter((u) => u.hp > 0 && u.owner === 'player').length
      : 0;
    const savedPlayerForts = savedSim
      ? (savedSim.fortifications ?? []).filter((f) => f.hp > 0 && f.owner === 'player').length
      : 0;

    return (
      <div
        className={`w-full flex flex-col bg-gradient-to-b from-[#071c33] via-[#071324] to-[#040a14] text-slate-100 select-none overflow-y-auto ${
          isFullscreen ? 'h-screen p-3 sm:p-7' : 'min-h-[540px] sm:min-h-[650px] rounded-xl p-3 sm:p-6'
        }`}
      >
        {isCompactWc ? (
          <div
            ref={titleMenuTopRef}
            className="flex flex-col gap-2.5 pb-3 border-b border-sky-400/20"
          >
            {/* Row 1: Catalog + Title/Stars + Medals */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {onExitToCatalog && (
                  <button
                    type="button"
                    onClick={onExitToCatalog}
                    className="touch-btn min-h-[42px] px-2.5 py-2 rounded-xl bg-[#0c1b33] hover:bg-[#152e54] border border-sky-300/35 text-xs font-black text-sky-200 flex items-center gap-1 shadow shrink-0"
                    title="Volver al Catálogo Principal"
                  >
                    <ArrowLeft className="w-4 h-4 text-amber-300" />
                    <span className="hidden xs:inline">Catálogo</span>
                  </button>
                )}
                <div className="min-w-0">
                  <h2 className="text-sm font-black tracking-tight text-slate-50 uppercase truncate leading-tight">
                    World Conqueror
                  </h2>
                  <span className="inline-block text-[10px] font-bold text-amber-300 tabular-nums">
                    ★ {totalStars}/{maxStars} · 6 Épocas
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setMenuSection('generals')}
                className="touch-btn min-h-[42px] px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-amber-950/85 to-[#0a1628] border border-amber-400/55 text-xs font-black text-amber-200 flex items-center gap-1.5 shadow shrink-0 tabular-nums"
                title="Divisa del Cuartel: Medallas"
              >
                <WcCurrencyMedalIcon className="w-4 h-4 shrink-0" />
                <span className="text-amber-300 font-black">
                  {(record.medals ?? WC_STARTING_MEDALS).toLocaleString()}
                </span>
              </button>
            </div>

            {/* Row 2: Difficulty Switch + Options Sheet Trigger */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex-1 grid grid-cols-2 bg-[#0a1628] border border-sky-300/25 rounded-xl p-1 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setDifficulty('normal')}
                  className={`touch-btn min-h-[38px] px-2.5 py-1.5 rounded-lg transition ${
                    difficulty === 'normal'
                      ? 'bg-sky-600 text-white shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Normal
                </button>
                <button
                  type="button"
                  onClick={() => setDifficulty('veteran')}
                  className={`touch-btn min-h-[38px] px-2.5 py-1.5 rounded-lg transition ${
                    difficulty === 'veteran'
                      ? 'bg-rose-600 text-white shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Veterano
                </button>
              </div>

              <button
                type="button"
                onClick={() => setMobileTitleMenuToolsOpen(true)}
                className="touch-btn min-h-[44px] px-3.5 py-2 rounded-xl bg-[#0c1b33] hover:bg-[#13294b] border border-sky-300/35 text-xs font-black text-sky-100 flex items-center gap-1.5 shadow shrink-0"
              >
                <Sliders className="w-4 h-4 text-sky-300" />
                <span>Opciones</span>
              </button>
            </div>

            <ExpandableSheet
              open={mobileTitleMenuToolsOpen}
              onClose={() => setMobileTitleMenuToolsOpen(false)}
              title="Cuartel y Opciones"
              subtitle="Estadísticas, tutorial climático y pantalla"
            >
              <div className="grid grid-cols-1 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileTitleMenuToolsOpen(false);
                    setShowGeneralStatsPanel(true);
                  }}
                  className="touch-btn w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#0c1b33] hover:bg-[#13294b] border border-amber-400/50 text-xs font-black text-amber-200 flex items-center justify-between gap-2 tabular-nums"
                >
                  <span className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-amber-300" />
                    Estadísticas de Generales
                  </span>
                  <span className="text-amber-300">
                    {getUnlockedGenerals(record).size}/{Object.keys(WC_GENERALS).length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileTitleMenuToolsOpen(false);
                    setShowWeatherTutorialModal(true);
                  }}
                  className="touch-btn w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#0c1b33] hover:bg-[#13294b] border border-cyan-400/45 text-xs font-black text-cyan-200 flex items-center gap-2"
                >
                  <Snowflake className="w-4 h-4 text-sky-300" />
                  <span>Clima Dinámico y Tutorial</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileTitleMenuToolsOpen(false);
                    window.dispatchEvent(new CustomEvent('open-clinical-settings'));
                  }}
                  className="touch-btn w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#0c1b33] hover:bg-[#13294b] border border-emerald-400/40 text-xs font-black text-emerald-200 flex items-center gap-2"
                >
                  <Sliders className="w-4 h-4 text-emerald-300" />
                  <span>Contraste Dicóptico</span>
                </button>

                {onToggleFullscreen && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileTitleMenuToolsOpen(false);
                      onToggleFullscreen();
                    }}
                    className="touch-btn w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#0c1b33] hover:bg-[#13294b] border border-sky-300/35 text-xs font-black text-slate-100 flex items-center gap-2"
                  >
                    {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                    <span>{isFullscreen ? 'Salir de Pantalla Completa' : 'Pantalla Completa'}</span>
                  </button>
                )}
              </div>
            </ExpandableSheet>
          </div>
        ) : (
          <div
            ref={titleMenuTopRef}
            className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-sky-400/20"
          >
            <div className="flex items-center gap-3.5">
              {onExitToCatalog && (
                <button
                  type="button"
                  onClick={onExitToCatalog}
                  className="px-3 py-2 rounded-xl bg-[#0c1b33] hover:bg-[#152e54] border border-sky-300/35 text-xs font-black text-sky-200 flex items-center gap-1.5 shadow transition"
                  title="Volver al Catálogo Principal"
                >
                  <ArrowLeft className="w-4 h-4 text-amber-300" />
                  <span>Catálogo</span>
                </button>
              )}
              <CommanderPortraitSvg
                generalId="patton"
                accentHex="#f59e0b"
                showYear
                className="w-14 h-14"
              />
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-50 uppercase">
                    World Conqueror: Iron Front
                  </h2>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40 tabular-nums">
                    ★ {totalStars} / {maxStars}
                  </span>
                </div>
                <p className="text-xs text-sky-200/75 mt-0.5">
                  Conquista Mundial en 6 épocas históricas (1939, 1942, 1950, 1960, 1990 y 2026) con fronteras, banderas y territorios de cada año
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Persistent Currency Balance Pill */}
              <button
                type="button"
                onClick={() => setMenuSection('generals')}
                className="px-3 py-1.5 rounded-lg bg-gradient-to-b from-amber-950/85 to-[#0a1628] hover:from-amber-900/75 hover:to-[#112340] border border-amber-400/55 text-xs font-black text-amber-200 flex items-center gap-1.5 shadow transition tabular-nums"
                title="Divisa del Cuartel: gana Medallas en batalla para comprar generales"
              >
                <WcCurrencyMedalIcon className="w-4 h-4" />
                <span className="text-amber-300 text-sm font-black">
                  {(record.medals ?? WC_STARTING_MEDALS).toLocaleString()}
                </span>
                <span className="text-amber-200/80 text-[11px] font-bold">Medallas</span>
              </button>

              <div className="flex items-center bg-[#0a1628] border border-sky-300/25 rounded-lg p-1 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setDifficulty('normal')}
                  className={`px-3 py-1.5 rounded-md transition ${
                    difficulty === 'normal'
                      ? 'bg-sky-600 text-white shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Normal
                </button>
                <button
                  type="button"
                  onClick={() => setDifficulty('veteran')}
                  className={`px-3 py-1.5 rounded-md transition ${
                    difficulty === 'veteran'
                      ? 'bg-rose-600 text-white shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Veterano
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowGeneralStatsPanel(true)}
                className="px-3 py-1.5 rounded-lg bg-[#0c1b33] hover:bg-[#13294b] border border-amber-400/50 text-xs font-black text-amber-200 flex items-center gap-1.5 shadow transition tabular-nums"
                title="Abrir panel de Estadísticas y Progreso de Generales"
              >
                <Users className="w-3.5 h-3.5 text-amber-300" />
                <span>
                  Estadísticas ({getUnlockedGenerals(record).size}/
                  {Object.keys(WC_GENERALS).length})
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowWeatherTutorialModal(true)}
                className="px-3 py-1.5 rounded-lg bg-[#0c1b33] hover:bg-[#13294b] border border-cyan-400/45 text-xs font-black text-cyan-200 flex items-center gap-1.5 shadow transition"
                title="Abrir Tutorial Animado sobre Clima Dinámico"
              >
                <Snowflake className="w-3.5 h-3.5 text-sky-300" />
                <span>Clima y Tutorial</span>
              </button>

              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('open-clinical-settings'))}
                className="p-2 rounded-lg bg-[#0c1b33] hover:bg-[#13294b] border border-sky-300/25 text-emerald-300"
                title="Ajustar Contraste Dicóptico"
              >
                <Sliders className="w-4 h-4" />
              </button>

              {onToggleFullscreen && (
                <button
                  type="button"
                  onClick={onToggleFullscreen}
                  className="px-3 py-2 rounded-lg bg-[#0c1b33] hover:bg-[#13294b] border border-sky-300/25 text-xs font-bold text-slate-100 flex items-center gap-1.5"
                  title="Pantalla Completa"
                >
                  {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                  <span className="hidden sm:inline">{isFullscreen ? 'Salir' : 'Pantalla Completa'}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* PRIMARY MAIN MENU SECTION NAVIGATION: WAR ROOM vs GENERALS SHOP */}
        <div className="mt-3 sm:mt-4 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <div className="grid grid-cols-2 w-full sm:w-auto sm:inline-flex items-center gap-1.5 p-1 rounded-xl bg-[#050d1a] border border-sky-300/25 shadow-inner">
            <button
              type="button"
              onClick={() => setMenuSection('warroom')}
              className={`touch-btn min-h-[42px] sm:min-h-0 px-2.5 sm:px-4 py-2 rounded-lg text-[11px] sm:text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 sm:gap-2 transition ${
                menuSection === 'warroom'
                  ? 'bg-gradient-to-b from-sky-500 to-sky-600 text-white shadow'
                  : 'text-slate-300 hover:text-white hover:bg-sky-900/35'
              }`}
            >
              <Globe className="w-4 h-4 shrink-0" />
              <span className="truncate">{isCompactWc ? 'Conquista' : 'Conquista Mundial y Teatros'}</span>
            </button>
            <button
              type="button"
              onClick={() => setMenuSection('generals')}
              className={`touch-btn min-h-[42px] sm:min-h-0 px-2.5 sm:px-4 py-2 rounded-lg text-[11px] sm:text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 sm:gap-2 transition tabular-nums ${
                menuSection === 'generals'
                  ? 'bg-gradient-to-b from-amber-400 to-amber-500 text-slate-950 shadow'
                  : 'text-amber-200 hover:text-amber-100 hover:bg-amber-500/15'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" />
              <span className="truncate">
                Generales ({getUnlockedGenerals(record).size}/{Object.keys(WC_GENERALS).length})
              </span>
            </button>
          </div>

          {menuSection === 'generals' && (
            <div className="text-xs text-slate-300 flex items-center gap-2 tabular-nums">
              <WcCurrencyMedalIcon className="w-4 h-4 shrink-0" />
              <span>
                Recluta a cualquiera de los <strong>70 generales históricos</strong> con tus Medallas ganadas en combate.
              </span>
            </div>
          )}
        </div>

        {menuSection === 'generals' ? (
          (() => {
            const balance = record.medals ?? WC_STARTING_MEDALS;
            const unlockedSet = getUnlockedGenerals(record);
            const allGeneralIds = Object.keys(WC_GENERALS) as WcGeneralId[];
            const searchQ = menuGenSearch.trim().toLowerCase();
            const specFilterItems: Array<{ id: 'ALL_SPEC' | WcGeneralSpecialty; label: string }> = [
              { id: 'ALL_SPEC', label: 'Todas' },
              { id: 'armor', label: 'Tanques' },
              { id: 'infantry', label: 'Infantería' },
              { id: 'artillery', label: 'Artillería' },
              { id: 'naval', label: 'Naval' },
              { id: 'all', label: 'Universal' },
            ];

            const filteredShopIds = allGeneralIds
              .filter((gid) => {
                const g = WC_GENERALS[gid];
                const unlocked = unlockedSet.has(gid);
                if (menuGenSpecialty !== 'ALL_SPEC' && g.specialty !== menuGenSpecialty) return false;
                if (menuGenStarFilter !== 'all' && g.stars !== Number(menuGenStarFilter)) return false;
                if (menuGenStatusFilter === 'unlocked' && !unlocked) return false;
                if (menuGenStatusFilter === 'shop' && unlocked) return false;
                if (searchQ) {
                  const hit =
                    g.name.toLowerCase().includes(searchQ) ||
                    g.rank.toLowerCase().includes(searchQ) ||
                    g.bio.toLowerCase().includes(searchQ) ||
                    g.passiveName.toLowerCase().includes(searchQ);
                  if (!hit) return false;
                }
                return true;
              })
              .sort((a, b) => {
                const ga = WC_GENERALS[a];
                const gb = WC_GENERALS[b];
                const ua = unlockedSet.has(a) ? 1 : 0;
                const ub = unlockedSet.has(b) ? 1 : 0;
                if (ua !== ub) return ua - ub;
                if (gb.stars !== ga.stars) return gb.stars - ga.stars;
                return gb.atkBonus - ga.atkBonus;
              });

            const purchasableCount = allGeneralIds.length - unlockedSet.size;
            const affordableCount = allGeneralIds.filter(
              (gid) => !unlockedSet.has(gid) && balance >= getGeneralPurchasePrice(gid)
            ).length;

            return (
              <div className="mt-4 space-y-4 flex-1">
                {/* Currency Wallet & Academy Overview */}
                <div className="rounded-2xl bg-gradient-to-r from-[#132544]/95 via-[#0c1a33]/95 to-[#071122]/95 border border-amber-400/45 p-4 sm:p-5 shadow-2xl flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-400/55 flex items-center justify-center shrink-0 shadow-inner">
                      <WcCurrencyMedalIcon className="w-7 h-7" />
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-black text-slate-50 uppercase tracking-tight">
                        Cuartel y Academia de Generales (70 Comandantes)
                      </h3>
                      <p className="text-xs text-slate-300 mt-0.5">
                        Fotos históricas reales, habilidades activas y contratación directa con Medallas de Honor.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 tabular-nums">
                    <div className="px-3.5 py-2 rounded-xl bg-[#050d1a] border border-amber-400/50 flex items-center gap-2">
                      <WcCurrencyMedalIcon className="w-5 h-5" />
                      <div>
                        <div className="text-[10px] font-bold text-slate-400 uppercase">Tu Saldo</div>
                        <div className="text-base font-black text-amber-300 leading-none">
                          {balance.toLocaleString()} Medallas
                        </div>
                      </div>
                    </div>

                    <div className="px-3.5 py-2 rounded-xl bg-[#050d1a] border border-emerald-400/35">
                      <div className="text-[10px] font-bold text-slate-400 uppercase">En Servicio</div>
                      <div className="text-base font-black text-emerald-300 leading-none">
                        {unlockedSet.size} / {allGeneralIds.length}
                      </div>
                    </div>

                    <div className="px-3.5 py-2 rounded-xl bg-[#050d1a] border border-sky-400/35">
                      <div className="text-[10px] font-bold text-slate-400 uppercase">Disponibles</div>
                      <div className="text-base font-black text-sky-300 leading-none">
                        {purchasableCount} ({affordableCount} comprables)
                      </div>
                    </div>
                  </div>
                </div>

                {recentPurchasedNotice && (
                  <div className="rounded-xl bg-emerald-950/75 border border-emerald-400/60 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-lg">
                    <div className="flex items-center gap-3">
                      <CommanderPortraitSvg
                        generalId={recentPurchasedNotice.id}
                        accentHex={WC_GENERALS[recentPurchasedNotice.id].accentHex}
                        showYear
                        className="w-11 h-11"
                      />
                      <div className="text-xs">
                        <div className="font-black text-emerald-300">
                          ¡{recentPurchasedNotice.name} se ha unido a tu Alto Mando!
                        </div>
                        <div className="text-slate-300">
                          Reclutado por {recentPurchasedNotice.price.toLocaleString()} Medallas. Ya puedes asignarlo en batalla desde el botón General.
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRecentPurchasedNotice(null)}
                      className="p-1.5 rounded-lg bg-emerald-900/60 hover:bg-emerald-800/80 text-emerald-200"
                      aria-label="Cerrar aviso"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Filter & Search Bar */}
                <div className="rounded-xl bg-[#071324]/95 border border-sky-300/20 p-3 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1 p-1 rounded-lg bg-[#040b17] border border-sky-300/20">
                      {(['all', 'shop', 'unlocked'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setMenuGenStatusFilter(st)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                            menuGenStatusFilter === st
                              ? 'bg-amber-400 text-slate-950 shadow'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {st === 'all'
                            ? `Todos (${allGeneralIds.length})`
                            : st === 'shop'
                            ? `Tienda (${purchasableCount})`
                            : `Tuyos (${unlockedSet.size})`}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1 p-1 rounded-lg bg-[#040b17] border border-sky-300/20">
                      {(['all', '5', '4', '3', '2', '1'] as const).map((sf) => (
                        <button
                          key={sf}
                          type="button"
                          onClick={() => setMenuGenStarFilter(sf)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                            menuGenStarFilter === sf
                              ? 'bg-sky-500 text-slate-950 shadow'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {sf === 'all' ? 'Todas ★' : `${sf}★`}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1 p-1 rounded-lg bg-[#040b17] border border-sky-300/20">
                      {specFilterItems.map((sp) => (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => setMenuGenSpecialty(sp.id)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                            menuGenSpecialty === sp.id
                              ? 'bg-emerald-500 text-slate-950 shadow'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {sp.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={menuGenSearch}
                      onChange={(e) => setMenuGenSearch(e.target.value)}
                      placeholder="Buscar general, rango o habilidad..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#040b17] border border-sky-300/25 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70"
                    />
                  </div>
                </div>

                {/* 70 Generals Real-Photo Purchase & Roster Grid */}
                {filteredShopIds.length === 0 ? (
                  <div className="rounded-xl bg-[#071324]/90 border border-sky-300/20 py-12 text-center space-y-2">
                    <p className="text-sm font-bold text-slate-200">
                      No hay generales que coincidan con esos filtros.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuGenSearch('');
                        setMenuGenSpecialty('ALL_SPEC');
                        setMenuGenStarFilter('all');
                        setMenuGenStatusFilter('all');
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition"
                    >
                      Restablecer filtros
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 pb-4 tabular-nums">
                    {filteredShopIds.map((gid) => {
                      const g = WC_GENERALS[gid];
                      const unlocked = unlockedSet.has(gid);
                      const price = getGeneralPurchasePrice(gid);
                      const canAfford = balance >= price;
                      const unlockLabel = getGeneralUnlockLabel(gid, record);
                      const specialtyLabel =
                        g.specialty === 'armor'
                          ? 'Tanques'
                          : g.specialty === 'infantry'
                          ? 'Infantería'
                          : g.specialty === 'artillery'
                          ? 'Artillería'
                          : g.specialty === 'naval'
                          ? 'Naval'
                          : 'Universal';

                      return (
                        <div
                          key={gid}
                          className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition ${
                            unlocked
                              ? g.stars === 5
                                ? 'bg-gradient-to-b from-[#172848]/95 to-[#081529]/95 border-amber-400/60 shadow-lg'
                                : 'bg-gradient-to-b from-[#0e2240]/95 to-[#071325]/95 border-emerald-400/40'
                              : 'bg-gradient-to-b from-[#0c1a30]/95 to-[#060f1d]/95 border-sky-300/25 hover:border-amber-400/60'
                          }`}
                        >
                          <div className="flex items-start gap-3.5">
                            <CommanderPortraitSvg
                              generalId={gid}
                              accentHex={unlocked ? g.accentHex : '#fbbf24'}
                              showYear
                              className="w-20 h-20 shrink-0"
                            />
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <h4 className="text-sm font-black text-slate-50 truncate">
                                  {g.name}
                                </h4>
                                <span
                                  className={`text-xs font-black shrink-0 ${
                                    g.stars === 5
                                      ? 'text-amber-300'
                                      : g.stars === 4
                                      ? 'text-sky-300'
                                      : 'text-slate-200'
                                  }`}
                                >
                                  {'★'.repeat(g.stars)}
                                </span>
                              </div>
                              <div className="text-[11px] font-semibold text-sky-300 truncate">
                                {g.rank} · {specialtyLabel}
                              </div>
                              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold pt-0.5">
                                <span className="text-amber-300">+{Math.round(g.atkBonus * 100)}% ATQ</span>
                                <span className="text-emerald-300">+{g.hpBonus} HP</span>
                                {g.moveBonus > 0 && (
                                  <span className="text-sky-300">+{g.moveBonus} MOV</span>
                                )}
                                {g.rangeBonus ? (
                                  <span className="text-rose-300">+{g.rangeBonus} Alc.</span>
                                ) : null}
                                <span className="text-slate-400">({g.costGold} Oro)</span>
                              </div>
                              <p className="text-[11px] text-slate-300/90 leading-snug line-clamp-2">
                                {g.bio}
                              </p>
                            </div>
                          </div>

                          <div className="space-y-1 pt-2 border-t border-sky-300/15 text-[11px]">
                            <div className="text-slate-300">
                              <strong className="text-emerald-300">Pasiva ({g.passiveName}):</strong>{' '}
                              {g.passiveSummary}
                            </div>
                            <div className="text-slate-300">
                              <strong className="text-amber-300">Activa ({g.activeName}):</strong>{' '}
                              {g.activeSummary}
                            </div>
                          </div>

                          <div className="pt-2 border-t border-sky-300/15 flex items-center justify-between gap-2">
                            {unlocked ? (
                              <div className="w-full flex items-center justify-between gap-2 text-xs">
                                <span className="font-black text-emerald-300 flex items-center gap-1.5">
                                  <Check className="w-4 h-4 shrink-0" />
                                  <span>En tu Alto Mando</span>
                                </span>
                                <span className="text-[10.5px] text-slate-400 truncate max-w-[165px]" title={unlockLabel}>
                                  {unlockLabel}
                                </span>
                              </div>
                            ) : (
                              <>
                                <div className="min-w-0 text-[10.5px] text-slate-400">
                                  <div className="truncate" title={unlockLabel}>
                                    También gratis: {unlockLabel}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  disabled={!canAfford}
                                  onClick={() => handleBuyGeneral(gid)}
                                  className={`px-3 py-2 rounded-lg text-xs font-black flex items-center gap-1.5 shrink-0 transition ${
                                    canAfford
                                      ? 'bg-gradient-to-b from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 shadow-md'
                                      : 'bg-slate-800/90 border border-slate-700 text-slate-400 cursor-not-allowed'
                                  }`}
                                >
                                  <WcCurrencyMedalIcon className="w-4 h-4" />
                                  <span>
                                    {canAfford
                                      ? `Comprar · ${price.toLocaleString()}`
                                      : `${price.toLocaleString()} Medallas`}
                                  </span>
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()
        ) : (
          <>

        {/* PROTECTED ACTIVE SAVED MATCH BANNER */}
        {savedSim && (
          <div className="mt-4 rounded-2xl bg-gradient-to-r from-emerald-950/90 via-[#0b253c]/95 to-[#091a30]/95 border-2 border-emerald-400/70 p-4 sm:p-5 shadow-2xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-emerald-500/20 border border-emerald-400/60 flex items-center justify-center text-emerald-300 shrink-0 shadow-inner">
                  <Save className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-emerald-500/25 text-emerald-300 border border-emerald-400/50">
                      PARTIDA GUARDADA EN CURSO • PROTEGIDA
                    </span>
                    <span className="text-[11px] font-bold text-amber-300 tabular-nums">
                      Turno {savedSim.turn} / {savedSim.campaign.maxTurns} •{' '}
                      {savedSim.difficulty === 'veteran' ? 'Veterano' : 'Normal'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    {savedCountry && (
                      <CountryFlagBadge country={savedCountry} className="w-6 h-4" />
                    )}
                    <h3 className="text-base sm:text-lg font-black text-slate-50">
                      {savedSim.campaign.title} — {savedSim.campaign.playerNation}
                    </h3>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Tu partida se guarda automáticamente al salir y está bloqueada contra sobrescrituras accidentales hasta que decidas eliminarla.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleResumeSavedMatch}
                  className="py-2.5 px-5 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center gap-2 transition shadow-lg shadow-emerald-950/60"
                >
                  <Play className="w-4 h-4 fill-slate-950" />
                  <span>Continuar Partida Guardada</span>
                </button>

                {!confirmDeleteSavedMatch ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteSavedMatch(true)}
                    className="py-2.5 px-4 rounded-xl bg-rose-950/80 hover:bg-rose-900/90 border border-rose-400/50 text-rose-200 font-bold text-xs flex items-center gap-1.5 transition"
                  >
                    <Trash2 className="w-4 h-4 text-rose-400" />
                    <span>Eliminar Partida Guardada</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2 bg-rose-950/90 border border-rose-400/70 rounded-xl p-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (blockedNewMatchAttempt) {
                          const next = blockedNewMatchAttempt;
                          handleDeleteSavedMatch();
                          startCampaign(
                            next.campaignId,
                            next.difficulty,
                            next.worldCountryId,
                            next.eraYear,
                            true
                          );
                        } else {
                          handleDeleteSavedMatch();
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-black text-xs flex items-center gap-1.5 shadow"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>
                        {blockedNewMatchAttempt
                          ? 'Confirmar Eliminar e Iniciar Nueva'
                          : 'Confirmar Eliminar Partida'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDeleteSavedMatch(false);
                        setBlockedNewMatchAttempt(null);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs"
                    >
                      Cancelar
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Saved Match Stats Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 pt-2 border-t border-emerald-400/25 text-xs tabular-nums">
              <div className="bg-[#05101f]/85 rounded-lg px-2.5 py-1.5 border border-emerald-400/25">
                <span className="text-[10px] text-slate-400 block">Ciudades bajo control</span>
                <strong className="text-emerald-300 font-black">{savedPlayerCities}</strong>
              </div>
              <div className="bg-[#05101f]/85 rounded-lg px-2.5 py-1.5 border border-sky-400/25">
                <span className="text-[10px] text-slate-400 block">Unidades activas</span>
                <strong className="text-sky-300 font-black">{savedPlayerUnits}</strong>
              </div>
              <div className="bg-[#05101f]/85 rounded-lg px-2.5 py-1.5 border border-amber-400/25">
                <span className="text-[10px] text-slate-400 block">Fortificaciones</span>
                <strong className="text-amber-300 font-black">{savedPlayerForts}</strong>
              </div>
              <div className="bg-[#05101f]/85 rounded-lg px-2.5 py-1.5 border border-amber-400/25">
                <span className="text-[10px] text-slate-400 block">Oro / Industria</span>
                <strong className="text-amber-200 font-black">
                  {savedSim.playerRes.gold}G • {savedSim.playerRes.industry}I
                </strong>
              </div>
              <div className="bg-[#05101f]/85 rounded-lg px-2.5 py-1.5 border border-orange-400/25">
                <span className="text-[10px] text-slate-400 block">Petróleo / Tecnología</span>
                <strong className="text-orange-300 font-black">
                  {savedSim.playerRes.oil}P • {savedSim.playerRes.tech}T
                </strong>
              </div>
              <div className="bg-[#05101f]/85 rounded-lg px-2.5 py-1.5 border border-rose-400/25">
                <span className="text-[10px] text-slate-400 block">Bajas enemigas</span>
                <strong className="text-rose-300 font-black">{savedSim.unitsDestroyedThisRun}</strong>
              </div>
            </div>

            {blockedNewMatchAttempt && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-amber-500/15 border border-amber-400/70 text-amber-200 text-xs">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    Has intentado iniciar <strong>{blockedNewMatchAttempt.label}</strong>, pero ya tienes una partida guardada en curso. Para iniciar otra partida debes confirmar eliminar la guardada primero.
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* FEATURED MODE: GLOBAL WORLD CONQUEST (6 HISTORICAL YEARS: 1939, 1942, 1950, 1960, 1990, 2026) */}
        <div className="mt-4 rounded-2xl bg-gradient-to-br from-[#102849]/95 via-[#0a1b33]/95 to-[#061122]/95 border border-amber-400/45 p-4 sm:p-5 shadow-2xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0">
                <Globe className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-amber-500/25 text-amber-300 border border-amber-400/40">
                    CONQUISTA MUNDIAL {selectedEraYear} • {eraMeta.badge}
                  </span>
                  <span className="text-[11px] text-sky-300 font-bold tabular-nums">
                    {eraCountries.length} Potencias Soberanas • Fronteras y Banderas de {selectedEraYear}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-slate-50 mt-0.5">
                  {eraMeta.title} — {eraMeta.description}
                </h3>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                startCampaign('world_conquest', difficulty, chosenCountry.id, selectedEraYear)
              }
              className="py-2.5 px-4 sm:px-5 rounded-xl bg-gradient-to-b from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center gap-2 transition shadow-lg shadow-amber-950/50"
            >
              <CountryFlagBadge country={chosenCountry} className="w-5 h-3.5" />
              <span>
                Jugar {selectedEraYear} con {chosenCountry.name}
              </span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* INTERACTIVE HISTORICAL TIMELINE & GEOPOLITICAL WORLD ATLAS (1939, 1942, 1950, 1960, 1990, 2026) */}
          <WorldConquerorTimeline
            selectedEraYear={selectedEraYear}
            selectedCountryId={chosenCountry.id}
            onSelectEraYear={handleSelectEraYear}
            onSelectCountry={setSelectedCountryId}
            onStartWorldConquest={(cid, yr) =>
              startCampaign('world_conquest', difficulty, cid, yr)
            }
          />

          {/* Geopolitical Alignment & Territories Preview Strip for Selected Country */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#050e1c]/90 border border-sky-300/20 text-[11px] tabular-nums">
            <div className="flex items-center gap-2 flex-wrap min-w-0">
              <CountryFlagBadge country={chosenCountry} className="w-5 h-3.5" />
              <span className="font-black text-slate-100">
                {chosenCountry.name} ({selectedEraYear}):
              </span>
              <span
                className="px-2 py-0.5 rounded font-black text-[10.5px] border"
                style={{
                  color: chosenBlocInfo.colorHex,
                  borderColor: `${chosenBlocInfo.colorHex}66`,
                  backgroundColor: `${chosenBlocInfo.colorHex}1f`,
                }}
              >
                {chosenBlocInfo.name}
              </span>
              {chosenCountry.controlledTerritoryNames &&
                chosenCountry.controlledTerritoryNames.length > 0 && (
                  <span className="text-[10px] text-amber-300/95 font-semibold truncate max-w-xl">
                    • Territorios bajo su soberanía ({chosenCountry.controlledTerritoryNames.length}):{' '}
                    {chosenCountry.controlledTerritoryNames.slice(0, 7).join(', ')}
                    {chosenCountry.controlledTerritoryNames.length > 7
                      ? ` (+${chosenCountry.controlledTerritoryNames.length - 7} más)`
                      : ''}
                  </span>
                )}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/35 font-bold flex items-center gap-1">
                <Users className="w-3 h-3" />
                {diplomacyPreview.allies} Aliados
              </span>
              <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-400/35 font-bold flex items-center gap-1">
                <Swords className="w-3 h-3" />
                {diplomacyPreview.enemies} Enemigos
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-600/25 text-slate-300 border border-slate-400/30 font-bold flex items-center gap-1">
                <Shield className="w-3 h-3" />
                {diplomacyPreview.neutrals} Neutrales
              </span>
            </div>
          </div>

          {/* Continent Tabs + Search Input */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              {continents.map((cont) => {
                const count =
                  cont === 'Todos'
                    ? eraCountries.length
                    : eraCountries.filter((c) => c.continent === cont).length;
                return (
                  <button
                    key={cont}
                    type="button"
                    onClick={() => setContinentFilter(cont)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition border ${
                      continentFilter === cont
                        ? 'bg-sky-600 text-white border-sky-300/70'
                        : 'bg-[#071324] text-slate-300 border-sky-300/20 hover:border-sky-300/45'
                    }`}
                  >
                    {cont} ({count})
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={countrySearch}
                onChange={(e) => setCountrySearch(e.target.value)}
                placeholder={`Buscar nación o territorio en ${selectedEraYear}...`}
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#050d1a] border border-sky-300/25 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70"
              />
            </div>
          </div>

          {/* Scrollable Grid of Era Sovereign Countries with historical flags, territories & relations */}
          <div className="max-h-48 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1.5 pr-1">
            {filteredCountries.map((country) => {
              const selected = country.id === chosenCountry.id;
              const rel = getInitialCountryFaction(country.id, chosenCountry.id, selectedEraYear);
              const relBadge =
                rel === 'player'
                  ? { label: 'Tú', cls: 'bg-amber-400/25 text-amber-200 border-amber-400/40' }
                  : rel === 'ally'
                  ? { label: 'Aliado', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35' }
                  : rel === 'enemy'
                  ? { label: 'Enemigo', cls: 'bg-rose-500/20 text-rose-300 border-rose-400/35' }
                  : { label: 'Neutral', cls: 'bg-slate-600/25 text-slate-300 border-slate-400/25' };
              const terrCount = country.controlledTerritoryNames?.length ?? 0;
              return (
                <button
                  key={country.id}
                  type="button"
                  onClick={() => setSelectedCountryId(country.id)}
                  className={`px-2 py-1.5 rounded-lg border text-left transition flex flex-col gap-1 ${
                    selected
                      ? 'bg-amber-500/20 border-amber-400 text-amber-100 shadow-md'
                      : rel === 'ally'
                      ? 'bg-emerald-950/30 hover:bg-emerald-950/50 border-emerald-400/30 text-slate-100'
                      : rel === 'enemy'
                      ? 'bg-rose-950/25 hover:bg-rose-950/45 border-rose-400/25 text-slate-100'
                      : 'bg-[#071324]/90 hover:bg-[#0e2240] border-sky-300/20 text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0 w-full">
                    <CountryFlagBadge country={country} className="w-5 h-3.5" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-extrabold truncate leading-tight">
                        {country.name}
                      </div>
                      <div className="text-[9px] text-slate-400 truncate leading-tight">
                        {country.capital}
                        {terrCount > 0 ? ` • +${terrCount} terr.` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-1 w-full">
                    <span className="text-[8.5px] text-slate-400 truncate">
                      {eraBlocInfoMap[getCountryBloc(country.id, selectedEraYear)].shortName}
                    </span>
                    <span
                      className={`text-[8.5px] font-black px-1.5 py-0.2 rounded border shrink-0 ${relBadge.cls}`}
                    >
                      {relBadge.label}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Modo Campaña: 12 Teatros Prediseñados con Clima y Retos Tácticos */}
        <div className="mt-5 mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-black uppercase tracking-wider text-amber-300">
                Modo Campaña • Teatros con Clima y Retos ({WC_CAMPAIGNS.length} Misiones)
              </span>
              <button
                type="button"
                onClick={() => setShowWeatherTutorialModal(true)}
                className="px-2 py-0.5 rounded-md bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 text-[10.5px] font-black text-sky-200 flex items-center gap-1 transition"
              >
                <CloudLightning className="w-3 h-3 text-amber-300" />
                <span>Ver Efectos del Clima</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Mapas históricos prediseñados con condiciones climáticas activas, retos tácticos específicos y briefing de comandante al inicio
            </p>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {theaterRegions.map((reg) => {
              const count =
                reg === 'Todos'
                  ? WC_CAMPAIGNS.length
                  : WC_CAMPAIGNS.filter((c) => c.theaterRegion === reg).length;
              return (
                <button
                  key={reg}
                  type="button"
                  onClick={() => setTheaterFilter(reg)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition border ${
                    theaterFilter === reg
                      ? 'bg-amber-500 text-slate-950 border-amber-300 shadow'
                      : 'bg-[#071324] text-slate-300 border-sky-300/20 hover:border-amber-400/50'
                  }`}
                >
                  {reg} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Theater Mastery 5★ Generals Unlock Bar */}
        {(() => {
          const unlockedMenuSet = getUnlockedGenerals(record);
          const masteryRegions: WcTheaterRegion[] = [
            'Europa Occidental',
            'Frente Oriental',
            'Pacífico y Asia',
          ];
          return (
            <div className="mb-3 p-3 rounded-xl bg-[#071324]/95 border border-amber-400/30 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="text-xs font-black text-amber-300">
                      Generales por Teatros ({unlockedMenuSet.size}/{Object.keys(WC_GENERALS).length} desbloqueados)
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowGeneralStatsPanel(true)}
                      className="px-2 py-0.5 rounded-md bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-[10px] font-black text-amber-200 transition"
                    >
                      Ver Estadísticas
                    </button>
                  </div>
                  <p className="text-[10.5px] text-slate-400">
                    Cada teatro terminado desbloquea 1 general (1–4★). Completa toda una región para conseguir a los generales 5★.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {masteryRegions.map((region) => {
                  const genId = getTheaterRegionMasteryGeneralId(region);
                  if (!genId) return null;
                  const gen = WC_GENERALS[genId];
                  const prog = getTheaterRegionProgress(region, record);
                  const unlocked = unlockedMenuSet.has(genId);
                  return (
                    <div
                      key={region}
                      className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-[10.5px] ${
                        unlocked
                          ? 'bg-emerald-950/50 border-emerald-400/45 text-emerald-200'
                          : 'bg-[#050d1a] border-sky-400/20 text-slate-300'
                      }`}
                    >
                      <CommanderPortraitSvg
                        generalId={genId}
                        accentHex={gen.accentHex}
                        className={`w-7 h-7 ${unlocked ? '' : 'grayscale opacity-70'}`}
                      />
                      <div className="leading-tight">
                        <div className="font-black text-amber-300 flex items-center gap-1">
                          <span>{gen.name}</span>
                          <span className="text-[9px] text-amber-400">★★★★★</span>
                        </div>
                        <div className="text-[9.5px] text-slate-400 tabular-nums">
                          {region}: {prog.completed}/{prog.total}{' '}
                          {unlocked ? '· ✓ Obtenido' : '· 🔒'}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4 flex-1">
          {filteredTheaters.map((camp) => {
            const stars = record.stars[camp.id] ?? 0;
            const best = record.bestTurns[camp.id];
            const objCount = camp.cities.filter((c) => c.isObjective).length;
            const campWeather = WC_WEATHER[camp.initialWeather ?? 'clear'];
            const enemyCommanders: WcGeneralId[] = Array.from(
              new Set(
                camp.units
                  .filter((u): u is typeof u & { generalId: WcGeneralId } => u.owner === 'enemy' && Boolean(u.generalId))
                  .map((u) => u.generalId)
              )
            );

            return (
              <div
                key={camp.id}
                className="rounded-xl bg-gradient-to-b from-[#0e203b]/95 to-[#071122]/95 border border-sky-300/25 hover:border-amber-400/70 transition flex flex-col justify-between p-4 sm:p-5 shadow-2xl"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-black tracking-widest uppercase px-2 py-0.5 rounded bg-[#050d1a] border border-sky-300/25 text-amber-400 tabular-nums">
                        TEATRO {camp.year}
                      </span>
                      {camp.theaterRegion && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-sky-500/15 border border-sky-400/30 text-sky-200">
                          {camp.theaterRegion}
                        </span>
                      )}
                      <span
                        className="text-[10px] font-black px-2 py-0.5 rounded border flex items-center gap-1"
                        style={{
                          color: campWeather.badgeColorHex,
                          borderColor: `${campWeather.badgeColorHex}55`,
                          backgroundColor: `${campWeather.badgeColorHex}1a`,
                        }}
                        title={campWeather.summary}
                      >
                        {campWeather.id === 'blizzard' && <Snowflake className="w-3 h-3" />}
                        {campWeather.id === 'storm' && <CloudLightning className="w-3 h-3" />}
                        {campWeather.id === 'drought' && <Sun className="w-3 h-3" />}
                        {campWeather.id === 'clear' && <Wind className="w-3 h-3" />}
                        <span>{campWeather.shortName}</span>
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`w-4 h-4 ${
                            s <= stars ? 'text-amber-400 fill-amber-400' : 'text-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-slate-50 leading-tight">
                      {camp.title}
                    </h3>
                    <p className="text-xs text-sky-300 font-medium mt-0.5">{camp.subtitle}</p>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                    {camp.briefing}
                  </p>

                  {camp.tacticalChallenge && (
                    <div className="px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-400/35 text-[10.5px]">
                      <div className="font-black text-amber-300 flex items-center gap-1">
                        <Flag className="w-3 h-3 shrink-0" />
                        <span>{camp.tacticalChallenge.title}</span>
                      </div>
                      <p className="text-slate-300/90 mt-0.5 line-clamp-2">
                        {camp.tacticalChallenge.description}
                      </p>
                    </div>
                  )}

                  {(() => {
                    const rewardGenId = getCampaignRewardGeneralId(camp.id);
                    const rewardGen = rewardGenId ? WC_GENERALS[rewardGenId] : null;
                    const rewardUnlocked = rewardGenId ? isGeneralUnlocked(rewardGenId, record) : false;
                    return (
                      <div className="space-y-1.5">
                        {rewardGen && rewardGenId && (
                          <div
                            className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border ${
                              rewardUnlocked
                                ? 'bg-emerald-950/45 border-emerald-400/40'
                                : 'bg-amber-950/30 border-amber-400/35'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <CommanderPortraitSvg
                                generalId={rewardGenId}
                                accentHex={rewardGen.accentHex}
                                className={`w-7 h-7 shrink-0 ${rewardUnlocked ? '' : 'grayscale opacity-80'}`}
                              />
                              <div className="min-w-0 leading-tight">
                                <div className="text-[9.5px] font-bold uppercase tracking-wide text-slate-400">
                                  Recompensa del Teatro
                                </div>
                                <div className="text-[11px] font-black text-amber-200 truncate">
                                  {rewardGen.name}{' '}
                                  <span className="text-amber-400">{'★'.repeat(rewardGen.stars)}</span>
                                </div>
                              </div>
                            </div>
                            <span
                              className={`text-[9.5px] font-black px-2 py-0.5 rounded border shrink-0 flex items-center gap-1 ${
                                rewardUnlocked
                                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                                  : 'bg-slate-900/90 border-amber-400/40 text-amber-300'
                              }`}
                            >
                              {rewardUnlocked ? (
                                '✓ Obtenido'
                              ) : (
                                <>
                                  <Lock className="w-2.5 h-2.5" />
                                  <span>Al ganar</span>
                                </>
                              )}
                            </span>
                          </div>
                        )}
                        {enemyCommanders.length > 0 && (
                          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#050e1c]/90 border border-rose-500/20">
                            <span className="text-[9.5px] font-bold text-rose-300 uppercase shrink-0">
                              Rival:
                            </span>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {enemyCommanders.map((gId) => {
                                const gen = WC_GENERALS[gId];
                                return (
                                  <div
                                    key={`enemy-${gId}`}
                                    className="flex items-center gap-1 pr-1.5 rounded bg-rose-950/70 border border-rose-500/35"
                                    title={`Rival: ${gen.rank} ${gen.name}`}
                                  >
                                    <CommanderPortraitSvg
                                      generalId={gId}
                                      accentHex="#f43f5e"
                                      className="w-5 h-5"
                                    />
                                    <span className="text-[10px] font-bold text-rose-300">
                                      {gen.name}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-sky-300/15 text-[11px]">
                    <div className="bg-[#050e1c]/90 rounded-lg px-2.5 py-1.5 border border-sky-400/20">
                      <span className="text-slate-400 block text-[10px]">Tu Facción</span>
                      <strong className="text-sky-300 truncate block">{camp.playerNation}</strong>
                    </div>
                    <div className="bg-[#050e1c]/90 rounded-lg px-2.5 py-1.5 border border-rose-500/25">
                      <span className="text-slate-400 block text-[10px]">Rival</span>
                      <strong className="text-rose-400 truncate block">{camp.enemyNation}</strong>
                    </div>
                    <div className="bg-[#050e1c]/90 rounded-lg px-2.5 py-1.5 border border-sky-400/15 tabular-nums">
                      <span className="text-slate-400 block text-[10px]">Objetivos ★</span>
                      <strong className="text-amber-300">{objCount} Ciudades Clave</strong>
                    </div>
                    <div className="bg-[#050e1c]/90 rounded-lg px-2.5 py-1.5 border border-sky-400/15 tabular-nums">
                      <span className="text-slate-400 block text-[10px]">Límite / Récord</span>
                      <strong className="text-slate-100">
                        {camp.maxTurns} turnos {best ? `(${best}t)` : ''}
                      </strong>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => startCampaign(camp.id)}
                  className="mt-4 w-full py-2.5 px-4 rounded-lg bg-gradient-to-b from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition shadow-lg shadow-amber-950/50"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>Desplegar en Teatro</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>

          </>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-sky-400/15 text-[11px] text-slate-300">
          <span>
            Consejo táctico: usa <strong>Fortificar</strong> en montañas/ciudades, <strong>Blitzkrieg</strong> con tanques y <strong>Tecnología</strong> para potenciar tus blindados y artillería.
          </span>
          {onExitToCatalog && (
            <button
              type="button"
              onClick={() => {
                if (simRef.current) {
                  saveActiveWcMatch(simRef.current, camRef.current);
                }
                onExitToCatalog();
              }}
              className="px-3 py-1.5 rounded-lg bg-[#0c1b33] hover:bg-[#13294b] border border-sky-300/25 text-slate-100 font-bold"
            >
              Volver al Catálogo (Partida Guardada)
            </button>
          )}
        </div>

        <WorldConquerorWeatherTutorialModal
          isOpen={showWeatherTutorialModal}
          onClose={() => setShowWeatherTutorialModal(false)}
          initialWeather={simRef.current?.weather ?? 'blizzard'}
        />

        <WorldConquerorGeneralStatsPanel
          isOpen={showGeneralStatsPanel}
          onClose={() => setShowGeneralStatsPanel(false)}
          record={record}
          onSelectTheaterRegion={(region) => {
            setMenuSection('warroom');
            setTheaterFilter(region);
          }}
          onBuyGeneral={(gid) => handleBuyGeneral(gid)}
        />
      </div>
    );
  }

  // =========================================================================
  // RENDER: FULL-BLEED 2.5D WARGAME BATTLEFIELD + FLOATING METALLIC HUD
  // =========================================================================
  const sim = simRef.current;
  if (!sim) return null;

  const playerBonuses = computeTechBonuses(sim.playerTech);
  const enemyBonuses = computeTechBonuses(sim.enemyTech);
  const playerTechCount = countUnlockedTechs(sim.playerTech);
  const enemyTechCount = countUnlockedTechs(sim.enemyTech);
  const availableTechCount = ALL_TECH_NODE_IDS.filter((id) =>
    canResearchTechNode(id, sim.playerTech, sim.playerRes.tech, sim.playerRes.gold)
  ).length;

  const playerIncome = getIncomeForFaction(sim.cities, sim.oilBases, 'player', playerBonuses);
  const playerOilBasesCount = sim.oilBases.filter((ob) => ob.owner === 'player').length;
  const playerPortsCount = sim.ports.filter((p) => p.owner === 'player').length;
  const objectiveCities = sim.cities.filter((c) => c.isObjective);
  const capturedObjectives = objectiveCities.filter((c) => isFriendlyFaction(c.owner, 'player')).length;

  // Live World Conquest Diplomatic Tally (Allies, Enemies, Neutrals, Conquered)
  const activeRunEraYear = (sim.campaign.worldEraYear as WcHistoricalYear | undefined) ?? selectedEraYear;
  const activeRunCountries = getEraCountries(activeRunEraYear);
  const activeRunCountryMap = getActiveWorldCountryMap();
  const activeRunBlocInfo = getEraBlocInfo(activeRunEraYear);
  let allyCountriesCount = 0;
  let enemyCountriesCount = 0;
  let neutralCountriesCount = 0;
  let conqueredCountriesCount = 0;
  if (sim.campaign.isWorldConquest) {
    for (const country of activeRunCountries) {
      const st = getCountryLiveFaction(sim, country.id);
      if (st === 'ally') allyCountriesCount += 1;
      else if (st === 'enemy') enemyCountriesCount += 1;
      else if (st === 'neutral') neutralCountriesCount += 1;
      else if (st === 'conquered') conqueredCountriesCount += 1;
    }
  }

  const readyUnitsCount = sim.units.filter(
    (u) => u.hp > 0 && u.owner === 'player' && (!u.hasMoved || !u.hasAttacked)
  ).length;

  // Live Coalition vs Enemy force strength percentages (Player + Allies vs Enemies!)
  const calcSidePower = (side: 'coalition' | 'enemy') => {
    const match = (owner: WcFaction) =>
      side === 'coalition' ? isFriendlyFaction(owner, 'player') : owner === 'enemy';
    const unitHp = sim.units
      .filter((u) => u.hp > 0 && match(u.owner))
      .reduce((acc, u) => acc + u.hp, 0);
    const cityHp = sim.cities
      .filter((c) => match(c.owner))
      .reduce((acc, c) => acc + c.hp + c.level * 60, 0);
    return unitHp + cityHp;
  };
  const playerPower = calcSidePower('coalition');
  const enemyPower = calcSidePower('enemy');
  const maxPower = Math.max(1, playerPower, enemyPower);
  const playerPct = Math.round((playerPower / maxPower) * 100);
  const enemyPct = Math.round((enemyPower / maxPower) * 100);

  const selectedUnit = sim.selectedUnitId
    ? sim.units.find((u) => u.id === sim.selectedUnitId && u.hp > 0) ?? null
    : null;
  const selectedCity = sim.selectedCityId
    ? sim.cities.find((c) => c.id === sim.selectedCityId) ?? null
    : null;
  const selectedOilBase = sim.selectedOilBaseId
    ? sim.oilBases.find((ob) => ob.id === sim.selectedOilBaseId) ?? null
    : null;
  const selectedPort = sim.selectedPortId
    ? sim.ports.find((p) => p.id === sim.selectedPortId) ?? null
    : null;
  const selectedFort = sim.selectedFortId
    ? sim.fortifications.find((f) => f.id === sim.selectedFortId && f.hp > 0) ?? null
    : null;
  const friendlyCities = sim.cities.filter((c) => c.owner === 'player');
  const activeProductionCity =
    (selectedCity && selectedCity.owner === 'player' ? selectedCity : null) ??
    (selectedUnit
      ? friendlyCities.find((c) => c.col === selectedUnit.col && c.row === selectedUnit.row) ?? null
      : null) ??
    friendlyCities[0] ??
    null;

  const assignedGenerals = new Set(
    sim.units
      .filter((u) => u.hp > 0 && u.owner === 'player' && u.generalId)
      .map((u) => u.generalId!)
  );
  const unlockedGenerals = getUnlockedGenerals(record);

  // Combat preview when hovering an attackable target
  let combatPreview: {
    targetName: string;
    dmgToDefender: number;
    dmgToCity: number;
    dmgToFort: number;
    counterDamage: number;
    terrain: string;
  } | null = null;
  if (
    sim.phase === 'player' &&
    selectedUnit &&
    selectedUnit.owner === 'player' &&
    !selectedUnit.hasAttacked &&
    !sim.activeAirOp &&
    !sim.activeFortBuild &&
    hoveredHexState
  ) {
    const atkSet = computeAttackableHexes(selectedUnit, sim.units, sim.cities, sim.fortifications);
    if (atkSet.has(hexKey(hoveredHexState.col, hoveredHexState.row))) {
      const defUnit =
        sim.units.find(
          (u) =>
            u.hp > 0 &&
            areHostileFactions('player', u.owner) &&
            u.col === hoveredHexState.col &&
            u.row === hoveredHexState.row
        ) ?? null;
      const defCity =
        sim.cities.find(
          (c) =>
            areHostileFactions('player', c.owner) &&
            c.col === hoveredHexState.col &&
            c.row === hoveredHexState.row
        ) ?? null;
      const defFort =
        sim.fortifications.find(
          (f) =>
            f.hp > 0 &&
            f.type !== 'landmine' &&
            f.col === hoveredHexState.col &&
            f.row === hoveredHexState.row
        ) ?? null;
      const tile = sim.tiles[hoveredHexState.row]?.[hoveredHexState.col];
      if (tile && (defUnit || defCity || (defFort && areHostileFactions('player', defFort.owner)))) {
        const flank = getHexNeighbors(
          hoveredHexState.col,
          hoveredHexState.row,
          sim.campaign.cols,
          sim.campaign.rows
        ).filter((n) =>
          sim.units.some(
            (u) =>
              u.hp > 0 &&
              u.id !== selectedUnit.id &&
              isFriendlyFaction(u.owner, 'player') &&
              u.col === n.col &&
              u.row === n.row
          )
        ).length;
        const atkTile = sim.tiles[selectedUnit.row]?.[selectedUnit.col];
        const est = estimateCombatDamage(
          selectedUnit,
          defUnit,
          defCity,
          tile.terrain,
          flank,
          atkTile?.terrain,
          playerBonuses,
          enemyBonuses,
          sim.units,
          defFort,
          sim.fortifications,
          sim.weather
        );
        combatPreview = {
          targetName: defUnit
            ? WC_UNITS[defUnit.type].shortName
            : defFort && areHostileFactions('player', defFort.owner)
            ? WC_FORTIFICATIONS[defFort.type].shortName
            : defCity
            ? `Ciudad ${defCity.name}`
            : 'Objetivo',
          ...est,
          terrain: getTerrainLabel(tile.terrain),
        };
      }
    }
  } else if (
    sim.phase === 'player' &&
    selectedFort &&
    selectedFort.owner === 'player' &&
    !selectedFort.hasAttacked &&
    WC_FORTIFICATIONS[selectedFort.type].attack > 0 &&
    !sim.activeAirOp &&
    !sim.activeFortBuild &&
    hoveredHexState
  ) {
    const fortAtkSet = computeFortAttackableHexes(selectedFort, sim.units, sim.cities, sim.fortifications);
    if (fortAtkSet.has(hexKey(hoveredHexState.col, hoveredHexState.row))) {
      const defUnit =
        sim.units.find(
          (u) =>
            u.hp > 0 &&
            areHostileFactions('player', u.owner) &&
            u.col === hoveredHexState.col &&
            u.row === hoveredHexState.row
        ) ?? null;
      const defCity =
        sim.cities.find(
          (c) =>
            areHostileFactions('player', c.owner) &&
            c.col === hoveredHexState.col &&
            c.row === hoveredHexState.row
        ) ?? null;
      const defFort =
        sim.fortifications.find(
          (f) =>
            f.hp > 0 &&
            f.type !== 'landmine' &&
            f.col === hoveredHexState.col &&
            f.row === hoveredHexState.row
        ) ?? null;
      const tile = sim.tiles[hoveredHexState.row]?.[hoveredHexState.col];
      if (tile && (defUnit || defCity || (defFort && areHostileFactions('player', defFort.owner)))) {
        const est = estimateFortificationFireDamage(
          selectedFort,
          defUnit,
          defCity,
          defFort,
          tile.terrain
        );
        combatPreview = {
          targetName: defUnit
            ? WC_UNITS[defUnit.type].shortName
            : defFort && areHostileFactions('player', defFort.owner)
            ? WC_FORTIFICATIONS[defFort.type].shortName
            : defCity
            ? `Ciudad ${defCity.name}`
            : 'Objetivo',
          dmgToDefender: est.dmgToUnit,
          dmgToCity: est.dmgToCity,
          dmgToFort: est.dmgToFort,
          counterDamage: 0,
          terrain: getTerrainLabel(tile.terrain),
        };
      }
    }
  }

  const cityHexOccupied = activeProductionCity
    ? sim.units.some(
        (u) => u.hp > 0 && u.col === activeProductionCity.col && u.row === activeProductionCity.row
      )
    : false;

  const canFortify = Boolean(
    sim.phase === 'player' &&
      selectedUnit &&
      selectedUnit.owner === 'player' &&
      (!selectedUnit.hasMoved || !selectedUnit.hasAttacked)
  );
  const canRepair = Boolean(
    sim.phase === 'player' &&
      selectedUnit &&
      selectedUnit.owner === 'player' &&
      !selectedUnit.hasMoved &&
      !selectedUnit.hasAttacked &&
      selectedUnit.hp < selectedUnit.maxHp
  );

  const nextCampaignIdx =
    (WC_CAMPAIGNS.findIndex((c) => c.id === sim.campaign.id) + 1) % WC_CAMPAIGNS.length;

  const metallicBtnClass =
    'bg-gradient-to-b from-[#172b47]/95 to-[#0a1628]/95 hover:from-[#1f3b61]/95 hover:to-[#0f203a]/95 border border-sky-300/35 text-slate-100 shadow-lg transition';

  return (
    <div
      className={`w-full relative overflow-hidden bg-[#062139] text-slate-100 select-none ${
        isFullscreen ? 'h-screen rounded-none' : 'h-[690px] rounded-xl border border-slate-800'
      }`}
    >
      {/* 1. FULL-BLEED 2.5D INTERACTIVE HEX MAP CANVAS */}
      <div ref={mapHostRef} className="absolute inset-0 w-full h-full">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => {
            dragRef.current.active = false;
            hoveredHexRef.current = null;
            setHoveredHexState(null);
          }}
          onWheel={handleWheel}
          className="w-full h-full block cursor-grab active:cursor-grabbing touch-none"
        />
      </div>

      {/* 2. TOP FLOATING METALLIC WAR-ROOM HUD BAR */}
      {isCompactWc ? (
        <div className="pointer-events-none absolute top-0 left-0 right-0 z-20 flex items-center justify-between gap-1.5 px-2 pt-[max(0.4rem,env(safe-area-inset-top))]">
          {/* Compact Left: Menu + Turn */}
          <div className="pointer-events-auto flex items-center gap-1.5 px-2 py-1 rounded-xl bg-gradient-to-b from-[#0f2039]/96 to-[#081224]/96 border border-sky-300/35 shadow-lg">
            <button
              type="button"
              onClick={handleReturnToMainMenu}
              className="touch-btn w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-400/65 text-amber-200 flex items-center justify-center shrink-0 active:scale-95"
              title="Guardar y volver al Menú Principal"
              aria-label="Menú Principal"
            >
              <ArrowLeft className="w-4 h-4 text-amber-300" />
            </button>
            <div className="flex items-center gap-1 text-[11px] tabular-nums pr-0.5">
              <Calendar className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              <strong className="text-amber-400 font-black">{sim.turn}</strong>
              <span className="text-slate-400 text-[10px]">/{sim.campaign.maxTurns}</span>
              {sim.phase === 'enemy' && (
                <span className="text-[9px] font-black text-rose-400 uppercase">IA</span>
              )}
            </div>
          </div>

          {/* Compact Center: Gold & Oil Resources (tap opens full War-Room Sheet) */}
          <button
            type="button"
            onClick={() => setMobileStatusOpen(true)}
            className="pointer-events-auto touch-btn flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-[#0f2039]/96 to-[#081224]/96 border border-sky-300/35 shadow-lg text-[11px] tabular-nums min-w-0 active:scale-95"
            title="Abrir recursos, fuerzas y estado de campaña"
          >
            <span className="flex items-center gap-1 text-slate-50 font-black">
              <span className="w-2.5 h-2 rounded-xs bg-gradient-to-b from-yellow-300 to-amber-500 border border-yellow-200 inline-block" />
              {sim.playerRes.gold}
            </span>
            <span className="flex items-center gap-1 text-slate-50 font-black">
              <span className="w-2 h-2.5 rounded-xs bg-gradient-to-b from-orange-400 to-red-700 border border-orange-300/80 inline-block" />
              {sim.playerRes.oil}
            </span>
            {sim.campaign.isWorldConquest ? (
              <span className="text-[10px] font-black text-emerald-300">
                {allyCountriesCount}A/<span className="text-rose-400">{enemyCountriesCount}E</span>
              </span>
            ) : (
              <span className="flex items-center gap-0.5 text-cyan-200 font-black">
                <Star className="w-3 h-3 text-cyan-300 fill-cyan-300" />
                {capturedObjectives}/{objectiveCities.length}
              </span>
            )}
          </button>

          {/* Compact Right: Mando / Estado Drawer Button */}
          <button
            type="button"
            onClick={() => setMobileStatusOpen(true)}
            className="pointer-events-auto touch-btn relative h-9 px-2.5 rounded-xl bg-gradient-to-b from-[#163156]/96 to-[#0b1b33]/96 border border-sky-300/45 text-sky-100 text-[11px] font-black flex items-center gap-1.5 shadow-lg active:scale-95 shrink-0"
            title="Abrir Centro de Mando y Recursos"
          >
            <Sliders className="w-3.5 h-3.5 text-sky-300" />
            <span>Mando</span>
            {(availableTechCount > 0 || readyUnitsCount > 0) && (
              <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
            )}
          </button>
        </div>
      ) : (
        <div className="pointer-events-none absolute top-0 left-0 right-0 z-20 flex flex-wrap items-start justify-between gap-2 p-2">
          {/* Top-Left: Main Menu Button + Commander Portrait + Enemy/Allied Strength Bars */}
          <div className="pointer-events-auto flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-[#0f2039]/96 to-[#081224]/96 border border-sky-300/30 shadow-xl">
            <button
              type="button"
              onClick={handleReturnToMainMenu}
              className="px-2.5 py-2 rounded-lg bg-gradient-to-b from-amber-500/25 to-amber-600/15 hover:from-amber-500/40 hover:to-amber-500/25 border border-amber-400/70 text-amber-200 hover:text-white text-xs font-black flex items-center gap-1.5 shadow-md shrink-0 transition"
              title="Guardar automáticamente y regresar al Menú Principal del juego"
            >
              <ArrowLeft className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Menú Principal</span>
            </button>

            <button
              type="button"
              onClick={handleReturnToMainMenu}
              className="w-11 h-11 rounded-lg overflow-hidden shadow shrink-0 relative group"
              title="Guardar y Volver al Menú Principal (Tu partida no se perderá)"
            >
              {selectedUnit?.generalId ? (
                <CommanderPortraitSvg
                  generalId={selectedUnit.generalId}
                  accentHex={WC_GENERALS[selectedUnit.generalId].accentHex}
                  className="w-11 h-11"
                />
              ) : (
                <div className="w-11 h-11 rounded-lg overflow-hidden border border-amber-400/70">
                  <TopHudCommanderEmblemSvg />
                </div>
              )}
              <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                <ArrowLeft className="w-4 h-4 text-amber-300" />
              </div>
            </button>

            {/* Enemy Force Bar */}
            <div className="min-w-[105px] sm:min-w-[126px]">
              <div className="flex items-center justify-between text-[10.5px] font-bold leading-none mb-1">
                <span className="text-slate-100 truncate max-w-[92px]">{sim.campaign.enemyNation}</span>
                <span className="text-rose-300 tabular-nums">{enemyPct}%</span>
              </div>
              <div className="h-2.5 w-full rounded-sm bg-slate-950 border border-slate-700/80 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-rose-700 via-rose-500 to-rose-400 transition-all duration-300"
                  style={{ width: `${enemyPct}%` }}
                />
              </div>
            </div>

            {/* Allied Emblem Circle + Player Force Bar */}
            <div className="flex items-center gap-2 pl-2 border-l border-sky-300/20">
              <div className="w-7 h-7 rounded-full bg-gradient-to-b from-blue-600 to-blue-900 border-2 border-sky-200 flex items-center justify-center text-white shadow shrink-0">
                <Star className="w-4 h-4 fill-white" />
              </div>
              <div className="min-w-[105px] sm:min-w-[126px]">
                <div className="flex items-center justify-between text-[10.5px] font-bold leading-none mb-1">
                  <span className="text-slate-100 truncate max-w-[92px]">{sim.campaign.playerNation}</span>
                  <span className="text-sky-300 tabular-nums">{playerPct}%</span>
                </div>
                <div className="h-2.5 w-full rounded-sm bg-slate-950 border border-slate-700/80 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-600 via-cyan-400 to-sky-300 transition-all duration-300"
                    style={{ width: `${playerPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Top-Right: Turn Counter + Gold / Industry / Tech / Objectives + Settings */}
          <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-[#0f2039]/96 to-[#081224]/96 border border-sky-300/30 shadow-xl text-xs tabular-nums">
            {/* Turn Pill */}
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#050d1a]/90 border border-sky-300/20">
              <Calendar className="w-3.5 h-3.5 text-sky-300" />
              <span className="text-slate-300 font-semibold">Turno</span>
              <strong className="text-amber-400 text-sm font-black">{sim.turn}</strong>
              <span className="text-slate-400 font-bold">/ {sim.campaign.maxTurns}</span>
              {sim.phase === 'enemy' && (
                <span className="ml-1 text-[10px] font-black text-rose-400 uppercase">IA</span>
              )}
            </div>

            {/* Dynamic Weather Interactive Pill (Opens Animated Weather Tutorial) */}
            <button
              type="button"
              onClick={() => setShowWeatherTutorialModal(true)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#050d1a]/90 hover:bg-[#0d2240] border transition"
              style={{
                borderColor: `${WC_WEATHER[sim.weather].badgeColorHex}66`,
                color: WC_WEATHER[sim.weather].badgeColorHex,
              }}
              title={`${WC_WEATHER[sim.weather].name}: ${WC_WEATHER[sim.weather].summary} | Pronóstico siguiente: ${WC_WEATHER[sim.weatherForecast].name}. Clic para ver tutorial animado.`}
            >
              {sim.weather === 'blizzard' && <Snowflake className="w-3.5 h-3.5" />}
              {sim.weather === 'storm' && <CloudLightning className="w-3.5 h-3.5" />}
              {sim.weather === 'drought' && <Sun className="w-3.5 h-3.5" />}
              {sim.weather === 'clear' && <Wind className="w-3.5 h-3.5" />}
              <span className="font-black text-[11px]">{WC_WEATHER[sim.weather].shortName}</span>
              <span className="text-[10px] text-slate-400 hidden xl:inline">
                → {WC_WEATHER[sim.weatherForecast].shortName}
              </span>
            </button>

            {/* Gold Bullion */}
            <div
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#050d1a]/90 border border-amber-400/25"
              title={`Oro: ${sim.playerRes.gold} (+${playerIncome.gold} por turno)`}
            >
              <span className="w-3.5 h-2.5 rounded-sm bg-gradient-to-b from-yellow-300 to-amber-500 border border-yellow-200 inline-block shadow-sm" />
              <strong className="text-slate-50 font-black">{sim.playerRes.gold}</strong>
              <span className="text-[10px] text-emerald-400 hidden xl:inline">+{playerIncome.gold}</span>
            </div>

            {/* Oil (Petróleo — exclusively from captured Bases Petroleras) */}
            <button
              type="button"
              onClick={() => {
                setListTab('oil');
                setActiveDrawer('list');
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#050d1a]/90 hover:bg-[#191220] border transition ${
                playerOilBasesCount === 0
                  ? 'border-orange-500/75 text-orange-200'
                  : 'border-rose-400/35 text-slate-50'
              }`}
              title={
                playerOilBasesCount > 0
                  ? `Petróleo: ${sim.playerRes.oil} (+${playerIncome.oil}/turno de ${playerOilBasesCount} ${
                      playerOilBasesCount === 1 ? 'Base Petrolera' : 'Bases Petroleras'
                    }). Clic para ver Bases Petroleras.`
                  : `Petróleo: ${sim.playerRes.oil} (+0/turno). ¡Captura Bases Petroleras en el mapa para producir petróleo!`
              }
            >
              <span className="w-2.5 h-3.5 rounded-xs bg-gradient-to-b from-orange-400 via-red-600 to-red-900 border border-orange-300/80 inline-block shadow-sm" />
              <strong className="text-slate-50 font-black">{sim.playerRes.oil}</strong>
              <span
                className={`text-[10px] font-bold ${
                  playerIncome.oil > 0 ? 'text-orange-300' : 'text-rose-400'
                }`}
              >
                +{playerIncome.oil}
              </span>
            </button>

            {/* Industry */}
            <div
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#050d1a]/90 border border-slate-400/25"
              title={`Industria: ${sim.playerRes.industry} (+${playerIncome.industry} por turno)`}
            >
              <Factory className="w-3.5 h-3.5 text-amber-300/90" />
              <strong className="text-slate-50 font-black">{sim.playerRes.industry}</strong>
              <span className="text-[10px] text-emerald-400 hidden xl:inline">
                +{playerIncome.industry}
              </span>
            </div>

            {/* Tech Gear */}
            <div
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#050d1a]/90 border border-sky-300/25"
              title={`Tecnología: ${sim.playerRes.tech} (+${playerIncome.tech} por turno)`}
            >
              <Settings className="w-3.5 h-3.5 text-cyan-300" />
              <strong className="text-slate-50 font-black">{sim.playerRes.tech}</strong>
            </div>

            {/* Objectives Star / Diplomacy & Coalition Counter */}
            {sim.campaign.isWorldConquest ? (
              <button
                type="button"
                onClick={() => {
                  setListTab('countries');
                  setActiveDrawer('list');
                }}
                className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#050d1a]/90 hover:bg-[#0d2240] border border-amber-400/45 transition"
                title="Abrir Diplomacia Mundial (Aliados, Enemigos y Neutrales)"
              >
                <Globe className="w-3.5 h-3.5 text-amber-300" />
                <span className="text-emerald-300 font-black" title="Países Aliados">
                  {allyCountriesCount}A
                </span>
                <span className="text-slate-600">/</span>
                <span className="text-rose-400 font-black" title="Países Enemigos">
                  {enemyCountriesCount}E
                </span>
              </button>
            ) : (
              <div
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#050d1a]/90 border border-cyan-400/30"
                title="Ciudades objetivo capturadas (★)"
              >
                <Star className="w-3.5 h-3.5 text-cyan-300 fill-cyan-300" />
                <strong className="text-cyan-200 font-black">
                  {capturedObjectives}/{objectiveCities.length}
                </strong>
              </div>
            )}

            {/* Performance Mode Toggle (Eco / HD) + Clinical Contrast + Fullscreen buttons */}
            <button
              type="button"
              onClick={handleToggleGraphicsMode}
              className={`px-2 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 whitespace-nowrap transition ${
                effectiveLowPower
                  ? 'bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-400/50 text-emerald-200'
                  : 'bg-[#142947] hover:bg-[#1c3a63] border-sky-300/30 text-sky-200'
              }`}
              title={
                effectiveLowPower
                  ? 'Modo Rendimiento activo (30 FPS, baja resolución y efectos ligeros). Clic para cambiar a Alta Calidad.'
                  : 'Modo Alta Calidad activo (60 FPS, detalles completos). Clic para activar Modo Rendimiento en PC/teléfono de baja gama.'
              }
            >
              <Zap className="w-3 h-3 shrink-0" />
              <span>{effectiveLowPower ? 'Eco' : 'HD'}</span>
            </button>

            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('open-clinical-settings'))}
              className="p-1.5 rounded-lg bg-[#142947] hover:bg-[#1c3a63] border border-sky-300/30 text-sky-200"
              title="Configuración de Contraste Dicóptico"
            >
              <Sliders className="w-3.5 h-3.5" />
            </button>

            {onToggleFullscreen && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                className="p-1.5 rounded-lg bg-[#142947] hover:bg-[#1c3a63] border border-sky-300/30 text-slate-100"
                title={isFullscreen ? 'Salir de Pantalla Completa' : 'Pantalla Completa'}
              >
                {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>
        </div>
      )}

      {/* MOBILE EXPANDABLE WAR-ROOM COMMAND & STATUS SHEET */}
      <ExpandableSheet
        open={mobileStatusOpen}
        onClose={() => setMobileStatusOpen(false)}
        title="Estado y Alto Mando"
        subtitle={`${sim.campaign.playerNation} vs ${sim.campaign.enemyNation} · Turno ${sim.turn}/${sim.campaign.maxTurns}`}
      >
        <div className="space-y-4">
          {/* Force Balance Bars */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-2.5 rounded-xl bg-slate-900/80 border border-sky-400/30">
              <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                <span className="text-slate-100 truncate">{sim.campaign.playerNation}</span>
                <span className="text-sky-300 tabular-nums">{playerPct}%</span>
              </div>
              <div className="h-2 w-full rounded bg-slate-950 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-sky-600 to-cyan-300" style={{ width: `${playerPct}%` }} />
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-900/80 border border-rose-400/30">
              <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                <span className="text-slate-100 truncate">{sim.campaign.enemyNation}</span>
                <span className="text-rose-300 tabular-nums">{enemyPct}%</span>
              </div>
              <div className="h-2 w-full rounded bg-slate-950 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-rose-700 to-rose-400" style={{ width: `${enemyPct}%` }} />
              </div>
            </div>
          </div>

          {/* Full Resources Grid */}
          <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
            <div className="p-2.5 rounded-xl bg-slate-900/80 border border-amber-400/25 flex items-center justify-between">
              <span className="text-slate-300 font-semibold">Oro</span>
              <span className="font-black text-amber-300">
                {sim.playerRes.gold} <span className="text-[10px] text-emerald-400">+{playerIncome.gold}</span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileStatusOpen(false);
                setListTab('oil');
                setActiveDrawer('list');
              }}
              className="p-2.5 rounded-xl bg-slate-900/80 border border-orange-400/30 flex items-center justify-between text-left"
            >
              <span className="text-slate-300 font-semibold">Petróleo</span>
              <span className="font-black text-orange-300">
                {sim.playerRes.oil} <span className="text-[10px]">+{playerIncome.oil}</span>
              </span>
            </button>
            <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-600/40 flex items-center justify-between">
              <span className="text-slate-300 font-semibold">Industria</span>
              <span className="font-black text-slate-100">
                {sim.playerRes.industry} <span className="text-[10px] text-emerald-400">+{playerIncome.industry}</span>
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-900/80 border border-cyan-400/25 flex items-center justify-between">
              <span className="text-slate-300 font-semibold">Tecnología</span>
              <span className="font-black text-cyan-300">
                {sim.playerRes.tech} <span className="text-[10px] text-emerald-400">+{playerIncome.tech}</span>
              </span>
            </div>
          </div>

          {/* Tactical Drawers Grid (Replaces Left Vertical Rail on Phones) */}
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Paneles de Mando
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileStatusOpen(false);
                  setActiveDrawer('list');
                }}
                className="touch-btn min-h-[48px] rounded-xl bg-slate-800/90 border border-sky-400/35 text-slate-100 text-xs font-bold flex flex-col items-center justify-center gap-1 relative"
              >
                <List className="w-4 h-4 text-sky-300" />
                <span>Lista</span>
                {readyUnitsCount > 0 && (
                  <span className="absolute top-1 right-1 px-1.5 rounded-full bg-emerald-500 text-slate-950 text-[9px] font-black">
                    {readyUnitsCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileStatusOpen(false);
                  setActiveDrawer('tech');
                }}
                className="touch-btn min-h-[48px] rounded-xl bg-slate-800/90 border border-cyan-400/35 text-slate-100 text-xs font-bold flex flex-col items-center justify-center gap-1 relative"
              >
                <FlaskConical className="w-4 h-4 text-cyan-300" />
                <span>Tecnología</span>
                {availableTechCount > 0 && (
                  <span className="absolute top-1 right-1 px-1.5 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black">
                    {availableTechCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileStatusOpen(false);
                  setActiveDrawer('generals');
                }}
                className="touch-btn min-h-[48px] rounded-xl bg-slate-800/90 border border-amber-400/35 text-slate-100 text-xs font-bold flex flex-col items-center justify-center gap-1"
              >
                <UserCheck className="w-4 h-4 text-amber-300" />
                <span>Generales</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileStatusOpen(false);
                  setSeenHistoryCount(sim.battleLog.length);
                  setActiveDrawer('history');
                }}
                className="touch-btn min-h-[48px] rounded-xl bg-slate-800/90 border border-rose-400/35 text-slate-100 text-xs font-bold flex flex-col items-center justify-center gap-1"
              >
                <ScrollText className="w-4 h-4 text-rose-300" />
                <span>Historial</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileStatusOpen(false);
                  setShowWeatherTutorialModal(true);
                }}
                className="touch-btn min-h-[48px] rounded-xl bg-slate-800/90 border border-slate-600 text-slate-100 text-xs font-bold flex flex-col items-center justify-center gap-1"
              >
                <Wind className="w-4 h-4 text-sky-300" />
                <span>{WC_WEATHER[sim.weather].shortName}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileStatusOpen(false);
                  setShowTutorialModal(true);
                }}
                className="touch-btn min-h-[48px] rounded-xl bg-slate-800/90 border border-slate-600 text-slate-100 text-xs font-bold flex flex-col items-center justify-center gap-1"
              >
                <Info className="w-4 h-4 text-sky-200" />
                <span>Guía</span>
              </button>
            </div>
          </div>

          {/* Display & Graphics Utilities */}
          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
            {sim.campaign.isWorldConquest && (
              <button
                type="button"
                onClick={() => {
                  setMobileStatusOpen(false);
                  setListTab('countries');
                  setActiveDrawer('list');
                }}
                className="touch-btn flex-1 min-h-[42px] px-3 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Globe className="w-4 h-4" />
                Diplomacia
              </button>
            )}
            <button
              type="button"
              onClick={handleToggleGraphicsMode}
              className="touch-btn flex-1 min-h-[42px] px-3 rounded-xl bg-slate-800 border border-slate-600 text-slate-100 text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Zap className="w-4 h-4 text-emerald-300" />
              {effectiveLowPower ? 'Modo Eco' : 'Modo HD'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileStatusOpen(false);
                window.dispatchEvent(new CustomEvent('open-clinical-settings'));
              }}
              className="touch-btn flex-1 min-h-[42px] px-3 rounded-xl bg-slate-800 border border-slate-600 text-slate-100 text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Sliders className="w-4 h-4 text-sky-300" />
              Contraste
            </button>
            {onToggleFullscreen && (
              <button
                type="button"
                onClick={() => {
                  setMobileStatusOpen(false);
                  onToggleFullscreen();
                }}
                className="touch-btn flex-1 min-h-[42px] px-3 rounded-xl bg-slate-800 border border-slate-600 text-slate-100 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                {isFullscreen ? 'Salir' : 'Pantalla'}
              </button>
            )}
          </div>
        </div>
      </ExpandableSheet>

      {/* FLOATING STATUS TICKER / COMBAT PREVIEW (Below Top Bar) */}
      <div
        className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 px-2 ${
          isCompactWc ? 'top-[48px] max-w-[94vw]' : 'top-[62px] max-w-lg'
        }`}
      >
        {sim.activeAirOp ? (
          <div
            className={`pointer-events-auto flex items-center gap-2 bg-[#0a1628]/95 border px-3.5 py-1.5 rounded-lg text-xs font-bold shadow-xl ${
              sim.activeAirOp === 'atomic_bomb'
                ? 'border-lime-400/85 text-lime-200 shadow-[0_0_20px_rgba(163,230,53,0.3)]'
                : 'border-amber-400/70 text-amber-200'
            }`}
          >
            {sim.activeAirOp === 'atomic_bomb' ? (
              <span className="text-sm leading-none">☢️</span>
            ) : (
              <Plane className="w-4 h-4 text-amber-400" />
            )}
            <span>
              {WC_AIR_OPS[sim.activeAirOp].name}: haz clic en un hexágono resaltado
              {sim.activeAirOp === 'atomic_bomb' ? ' (radio nuclear 2 hex)' : ''}
            </span>
            <button
              type="button"
              onClick={() => {
                sim.activeAirOp = null;
                bumpUi();
              }}
              className="ml-1 px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-[10px]"
            >
              Cancelar
            </button>
          </div>
        ) : sim.activeFortBuild ? (
          <div className="pointer-events-auto flex items-center gap-2 bg-[#0a1628]/95 border border-amber-400/80 px-3.5 py-1.5 rounded-lg text-xs text-amber-200 font-bold shadow-xl">
            <Shield className="w-4 h-4 text-amber-400" />
            <span>
              Construir {WC_FORTIFICATIONS[sim.activeFortBuild].name}: haz clic en un hexágono dorado resaltado
            </span>
            <button
              type="button"
              onClick={() => {
                sim.activeFortBuild = null;
                bumpUi();
              }}
              className="ml-1 px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-[10px]"
            >
              Cancelar
            </button>
          </div>
        ) : combatPreview ? (
          <div className="bg-[#091325]/95 border border-rose-400/75 px-3 py-1.5 rounded-xl text-[11px] sm:text-xs shadow-2xl tabular-nums flex items-center gap-2.5 flex-wrap justify-center">
            <span className="font-black text-rose-300 flex items-center gap-1">
              <Crosshair className="w-3.5 h-3.5" />
              {combatPreview.targetName}
            </span>
            {combatPreview.dmgToDefender > 0 && (
              <span className="text-slate-200">
                Daño <strong className="text-rose-400">-{combatPreview.dmgToDefender}</strong>
              </span>
            )}
            {combatPreview.dmgToFort > 0 && (
              <span className="text-slate-200">
                Fortificación <strong className="text-amber-300">-{combatPreview.dmgToFort}</strong>
              </span>
            )}
            {combatPreview.dmgToCity > 0 && (
              <span className="text-slate-200">
                Ciudad <strong className="text-amber-400">-{combatPreview.dmgToCity}</strong>
              </span>
            )}
            <span className="text-slate-200">
              Contraataque{' '}
              <strong className={combatPreview.counterDamage > 0 ? 'text-orange-400' : 'text-emerald-400'}>
                {combatPreview.counterDamage > 0 ? `-${combatPreview.counterDamage}` : '0'}
              </strong>
            </span>
          </div>
        ) : (
          <div className="bg-[#071326]/92 border border-sky-300/20 px-2.5 py-0.5 sm:py-1 rounded-lg text-[10px] sm:text-[11px] text-sky-100/90 text-center truncate max-w-[90vw] sm:max-w-md">
            {sim.statusBanner}
          </div>
        )}

        {sim.campaign.isWorldConquest && !isCompactWc && (
          <div className="pointer-events-auto">
            <WorldConquerorHudTimelineBar
              activeEraYear={activeRunEraYear}
              playerCountryId={sim.campaign.playerCountryId ?? selectedCountryId}
              onSwitchEraInGame={handleSwitchEraInGame}
            />
          </div>
        )}
      </div>

      {/* 3. LEFT VERTICAL TACTICAL RAIL (Desktop/Tablet — moved to Mando sheet on phones) */}
      {!isCompactWc && (
        <div className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-2">
          <button
            type="button"
            onClick={handleReturnToMainMenu}
            className="w-[60px] h-[54px] rounded-xl flex flex-col items-center justify-center gap-1 text-[10px] font-black bg-gradient-to-b from-amber-600/90 to-amber-800/95 hover:from-amber-500 hover:to-amber-700 border border-amber-300/80 text-amber-50 shadow-xl transition"
            title="Guardar partida y volver al Menú Principal"
          >
            <ArrowLeft className="w-5 h-5 text-amber-200" />
            <span>Menú</span>
          </button>

          <button
            type="button"
            onClick={() => setShowTutorialModal(true)}
            className={`w-[60px] h-[54px] rounded-xl flex flex-col items-center justify-center gap-1 text-[10px] font-bold ${metallicBtnClass}`}
          >
            <Info className="w-5 h-5 text-sky-200" />
            <span>Info</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveDrawer(activeDrawer === 'list' ? 'none' : 'list')}
            className={`w-[60px] h-[54px] rounded-xl flex flex-col items-center justify-center gap-1 text-[10px] font-bold relative ${
              activeDrawer === 'list'
                ? 'bg-sky-600/95 border border-sky-200 text-white shadow-lg'
                : metallicBtnClass
            }`}
          >
            <List className="w-5 h-5" />
            <span>Lista</span>
            {readyUnitsCount > 0 && (
              <span className="absolute -top-1 -right-1 px-1.5 py-0.2 rounded-full bg-emerald-500 text-slate-950 text-[9px] font-black tabular-nums">
                {readyUnitsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveDrawer(activeDrawer === 'tech' ? 'none' : 'tech')}
            className={`w-[60px] h-[54px] rounded-xl flex flex-col items-center justify-center gap-1 text-[10px] font-bold relative ${
              activeDrawer === 'tech'
                ? 'bg-sky-600/95 border border-sky-200 text-white shadow-lg'
                : metallicBtnClass
            }`}
            title={`Árbol de Desarrollo Tecnológico (${playerTechCount}/${ALL_TECH_NODE_IDS.length} investigadas)`}
          >
            <FlaskConical className="w-5 h-5 text-cyan-200" />
            <span>Tecnología</span>
            {availableTechCount > 0 && (
              <span className="absolute -top-1 -right-1 px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black tabular-nums shadow">
                {availableTechCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveDrawer(activeDrawer === 'generals' ? 'none' : 'generals')}
            className={`w-[60px] h-[54px] rounded-xl flex flex-col items-center justify-center gap-1 text-[10px] font-bold ${
              activeDrawer === 'generals'
                ? 'bg-amber-500/95 border border-amber-200 text-slate-950 shadow-lg'
                : metallicBtnClass
            }`}
          >
            <UserCheck className="w-5 h-5" />
            <span>General</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSeenHistoryCount(sim.battleLog.length);
              setActiveDrawer(activeDrawer === 'history' ? 'none' : 'history');
            }}
            className={`w-[60px] h-[54px] rounded-xl flex flex-col items-center justify-center gap-1 text-[10px] font-bold relative ${
              activeDrawer === 'history'
                ? 'bg-rose-600/95 border border-rose-200 text-white shadow-lg'
                : metallicBtnClass
            }`}
            title="Historial de Batallas — Escaramuzas, capturas y bajas por turno"
          >
            <ScrollText className="w-5 h-5 text-amber-200" />
            <span>Historial</span>
            {sim.battleLog.length > seenHistoryCount && activeDrawer !== 'history' && (
              <span className="absolute -top-1 -right-1 px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[9px] font-black tabular-nums shadow">
                {Math.min(99, sim.battleLog.length - seenHistoryCount)}
              </span>
            )}
          </button>
        </div>
      )}

      {/* 4. BOTTOM-LEFT LIVE CANVAS TACTICAL MINIMAP (Clickable Global Overview!) */}
      <div
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const rx = (e.clientX - rect.left) / rect.width;
          const ry = (e.clientY - rect.top) / rect.height;
          const col = Math.max(0, Math.min(sim.campaign.cols - 1, Math.floor(rx * sim.campaign.cols)));
          const row = Math.max(0, Math.min(sim.campaign.rows - 1, Math.floor(ry * sim.campaign.rows)));
          focusHex(col, row);
        }}
        title="Minimapa global (haz clic para viajar a cualquier continente)"
        className="hidden sm:block absolute bottom-2.5 left-2.5 z-20 w-[196px] h-[108px] rounded-xl bg-[#071c36]/96 border border-sky-300/45 shadow-xl overflow-hidden cursor-pointer p-1"
      >
        <canvas
          ref={minimapCanvasRef}
          width={208}
          height={112}
          className="w-full h-full block rounded-lg"
        />
      </div>

      {/* 5. ZOOM & CENTER CONTROLS (Mid-Right on Mobile to avoid bottom bar collision; Bottom-Right on Desktop) */}
      <div
        className={`absolute z-20 flex flex-col gap-1.5 ${
          isCompactWc ? 'right-2 top-1/2 -translate-y-1/2' : 'bottom-2.5 right-2.5'
        }`}
      >
        <button
          type="button"
          onClick={() => adjustZoom(6)}
          className={`touch-btn ${isCompactWc ? 'w-10 h-10' : 'w-9 h-9'} rounded-lg flex items-center justify-center ${metallicBtnClass}`}
          title="Acercar mapa"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => adjustZoom(-6)}
          className={`touch-btn ${isCompactWc ? 'w-10 h-10' : 'w-9 h-9'} rounded-lg flex items-center justify-center ${metallicBtnClass}`}
          title="Alejar mapa"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => centerMap()}
          className={`touch-btn ${isCompactWc ? 'w-10 h-10' : 'w-9 h-9'} rounded-lg flex items-center justify-center ${metallicBtnClass}`}
          title="Centrar mapa"
        >
          <Crosshair className="w-4 h-4" />
        </button>
      </div>

      {/* 6. FLOATING CONTEXTUAL DRAWER (Lista / Generales / Producir) */}
      {activeDrawer !== 'none' && activeDrawer !== 'tech' && (
        <div
          className={`absolute left-1/2 -translate-x-1/2 z-30 rounded-2xl bg-gradient-to-b from-[#0b1c36]/98 to-[#050e1e]/98 border border-sky-400/45 shadow-[0_24px_64px_rgba(2,6,23,0.85)] ${
            isCompactWc
              ? 'bottom-[68px] w-[calc(100vw-0.75rem)] max-h-[68vh] p-3 flex flex-col overflow-y-auto'
              : activeDrawer === 'produce' || activeDrawer === 'generals'
              ? 'bottom-[82px] w-[min(96vw,860px)] max-h-[75vh] p-3.5 flex flex-col'
              : 'bottom-[82px] w-[min(92vw,680px)] p-3.5'
          }`}
        >
          <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-sky-300/20 shrink-0">
            <h4 className="text-sm font-black tracking-tight text-slate-50 flex items-center gap-2">
              {activeDrawer === 'produce' && (
                <>
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-gradient-to-b from-amber-300 to-amber-600 text-slate-950 shadow">
                    <Star className="w-3.5 h-3.5 fill-current" />
                  </span>
                  <span>
                    Unidades y Fortificaciones — {activeProductionCity?.name ?? 'Cuerpo de Ingenieros'}
                  </span>
                  {playerBonuses.recruitCostMult < 1 && (
                    <span className="text-[11px] font-semibold text-emerald-300">
                      · -12% Industria Pesada
                    </span>
                  )}
                </>
              )}
              {activeDrawer === 'generals' && (
                <>
                  <UserCheck className="w-4 h-4 text-amber-400" />
                  <span>
                    Alto Mando ({unlockedGenerals.size}/{Object.keys(WC_GENERALS).length} desbloqueados ·{' '}
                    {assignedGenerals.size} en campaña)
                  </span>
                </>
              )}
              {activeDrawer === 'list' && (
                <>
                  <List className="w-4 h-4 text-sky-300" />
                  <span>Lista de Fuerzas y Ciudades Aliadas</span>
                </>
              )}
              {activeDrawer === 'history' && (
                <>
                  <ScrollText className="w-4 h-4 text-amber-400" />
                  <span>Historial de Batallas — Parte de Guerra</span>
                </>
              )}
            </h4>
            <button
              type="button"
              onClick={() => {
                if (activeDrawer === 'history') {
                  setSeenHistoryCount(sim.battleLog.length);
                }
                setActiveDrawer('none');
              }}
              className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition"
              aria-label="Cerrar panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* DRAWER: CATEGORIZED MILITARY UNIT, AIR OPS & FORTIFICATIONS SELECTOR */}
          {activeDrawer === 'produce' && (() => {
            const firstAirfieldCity = friendlyCities.find((c) => c.hasAirfield) ?? null;
            const friendlyPorts = sim.ports.filter((p) => p.owner === 'player');
            const activePort =
              (sim.selectedPortId
                ? friendlyPorts.find((p) => p.id === sim.selectedPortId)
                : null) ??
              friendlyPorts[0] ??
              null;

            const landSections: Array<{
              id: 'infantry' | 'armor' | 'artillery';
              label: string;
              unitTypes: readonly WcUnitType[];
            }> = [
              {
                id: 'infantry',
                label: 'Infantería (Niveles 1–5)',
                unitTypes: WC_UNIT_BRANCH_LEVELS.infantry,
              },
              {
                id: 'armor',
                label: 'Tanques y Blindados (Niveles 1–5)',
                unitTypes: WC_UNIT_BRANCH_LEVELS.armor,
              },
              {
                id: 'artillery',
                label: 'Artillería y Cohetes (Niveles 1–5)',
                unitTypes: WC_UNIT_BRANCH_LEVELS.artillery,
              },
            ];

            const airSections: Array<{
              id: 'aviation' | 'ordnance';
              label: string;
              opTypes: WcAirOpType[];
            }> = [
              { id: 'aviation', label: 'Aviación', opTypes: ['fighter', 'bomber', 'precision_strike'] },
              {
                id: 'ordnance',
                label: 'Bombas, Nuclear y Apoyo',
                opTypes: [
                  'air_bomb',
                  'cluster_bomb',
                  'cruise_missile',
                  'atomic_bomb',
                  'air_supply',
                  'paratrooper',
                ],
              },
            ];

            const fortOrder: WcFortificationType[] = [
              'landmine',
              'bunker',
              'coastal_gun',
              'aa_gun',
              'land_fort',
              'radar_station',
            ];

            return (
              <div className="flex flex-col min-h-0 gap-2.5">
                {/* Top City Selector + Category Filter Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-[#061224] border border-sky-400/25 overflow-x-auto">
                    {(
                      [
                        ['all', 'Todas'],
                        ['infantry', 'Infantería (Nv.1–5)'],
                        ['armor', 'Tanques (Nv.1–5)'],
                        ['artillery', 'Artillería (Nv.1–5)'],
                        ['naval', '⚓ Flota Naval (Nv.1–5)'],
                        ['aviation', 'Aviación'],
                        ['ordnance', 'Bombas y Apoyo'],
                        ['fortifications', '🛡 Fortificaciones'],
                      ] as const
                    ).map(([catKey, catLabel]) => (
                      <button
                        key={catKey}
                        type="button"
                        onClick={() => setProduceCategory(catKey)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition ${
                          produceCategory === catKey
                            ? 'bg-sky-500 text-slate-950 shadow'
                            : 'text-slate-300 hover:text-white hover:bg-sky-900/40'
                        }`}
                      >
                        {catLabel}
                      </button>
                    ))}
                  </div>

                  {friendlyCities.length > 1 && (
                    <div className="flex items-center gap-1 overflow-x-auto max-w-full">
                      {friendlyCities.slice(0, 6).map((fc) => (
                        <button
                          key={fc.id}
                          type="button"
                          onClick={() => {
                            sim.selectedCityId = fc.id;
                            sim.selectedUnitId = null;
                            sim.selectedOilBaseId = null;
                            sim.selectedPortId = null;
                            sim.selectedFortId = null;
                            focusHex(fc.col, fc.row);
                            bumpUi();
                          }}
                          className={`px-2 py-1 rounded-lg text-[10.5px] font-bold border whitespace-nowrap shrink-0 transition ${
                            activeProductionCity?.id === fc.id
                              ? 'bg-amber-400 text-slate-950 border-amber-200'
                              : 'bg-[#071428] text-slate-300 border-sky-300/20 hover:border-sky-300/50'
                          }`}
                        >
                          {fc.name} {fc.hasAirfield ? '✈' : ''}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {activeProductionCity && cityHexOccupied && (
                  <p className="text-[11px] text-amber-300 font-semibold shrink-0">
                    Mueve la unidad estacionada en {activeProductionCity.name} para desplegar tropas terrestres (las operaciones aéreas, flota naval y fortificaciones siguen activas).
                  </p>
                )}

                {/* Scrollable Categorized Military Showcase Sections */}
                <div className="overflow-y-auto pr-1 space-y-2.5 flex-1 min-h-0 tabular-nums">
                  {/* LAND BRANCHES: INFANTERÍA, TANQUES, ARTILLERÍA (5 LEVELS EACH) */}
                  {activeProductionCity &&
                    landSections
                      .filter((sec) => produceCategory === 'all' || produceCategory === sec.id)
                      .map((sec) => (
                        <section
                          key={sec.id}
                          className="rounded-xl bg-gradient-to-b from-[#0d203d]/90 to-[#071326]/95 border border-sky-400/35 overflow-hidden"
                        >
                          <div className="flex items-center justify-between px-3 py-1.5 bg-gradient-to-r from-[#132d54] via-[#0e2343] to-transparent border-b border-sky-400/25">
                            <div className="flex items-center gap-2">
                              <UnitCategoryIconSvg group={sec.id} className="w-5 h-5" />
                              <span className="text-xs font-black tracking-wide text-slate-100">
                                {sec.label}
                              </span>
                            </div>
                            <span className="text-[10.5px] text-sky-300/75 font-medium">
                              {sec.id === 'armor'
                                ? 'Blitzkrieg al eliminar enemigo'
                                : sec.id === 'artillery'
                                ? 'Fuego a distancia sin contraataque'
                                : 'Captura ciudades, petroleras y puertos'}
                            </span>
                          </div>

                          <div className="p-2 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                            {sec.unitTypes.map((ut) => {
                              const d = WC_UNITS[ut];
                              const costs = getUnitRecruitCosts(ut, playerBonuses);
                              const atkPreview = Math.round(
                                d.attack *
                                  (isInfantryUnit(ut)
                                    ? playerBonuses.infantryAtkMult
                                    : isArtilleryUnit(ut)
                                    ? playerBonuses.artilleryAtkMult
                                    : playerBonuses.armorAtkMult)
                              );
                              const hpPreview =
                                d.maxHp + (isInfantryUnit(ut) ? playerBonuses.infantryMaxHpBonus : 0);
                              const affordable =
                                sim.playerRes.gold >= costs.gold &&
                                sim.playerRes.oil >= costs.oil &&
                                sim.playerRes.industry >= costs.industry &&
                                sim.playerRes.tech >= costs.tech;
                              const enabled = affordable && !cityHexOccupied;
                              const matchesRole =
                                highlightedRole !== null && d.roles.includes(highlightedRole);
                              const dimmedByRole = highlightedRole !== null && !matchesRole;

                              return (
                                <button
                                  key={ut}
                                  type="button"
                                  disabled={!enabled}
                                  onClick={() => {
                                    sim.selectedCityId = activeProductionCity.id;
                                    handleRecruitUnit(ut);
                                  }}
                                  title={d.description}
                                  className={`group relative rounded-xl border p-2.5 flex flex-col items-center text-center transition duration-150 ${
                                    matchesRole
                                      ? 'ring-2 ring-amber-400 border-amber-300 bg-[#14305a]'
                                      : enabled
                                      ? 'bg-[#0a1b33]/90 hover:bg-[#132f57] border-sky-400/30 hover:border-sky-300/75 text-slate-100 shadow-sm'
                                      : 'bg-[#060f1d] border-slate-800/80 text-slate-500 opacity-60 cursor-not-allowed'
                                  } ${dimmedByRole ? 'opacity-35' : ''}`}
                                >
                                  <span
                                    className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9.5px] font-black tracking-wide border ${
                                      d.level >= 5
                                        ? 'bg-fuchsia-950/90 text-fuchsia-200 border-fuchsia-400/50'
                                        : d.level >= 3
                                        ? 'bg-amber-950/90 text-amber-200 border-amber-400/50'
                                        : 'bg-sky-950/90 text-sky-200 border-sky-400/45'
                                    }`}
                                  >
                                    NV. {d.level}
                                  </span>

                                  <div className="h-[58px] mt-2 flex items-center justify-center transition-transform duration-150 group-hover:scale-105">
                                    <UnitShowcaseSvg type={ut} className="w-[104px] h-[56px]" />
                                  </div>

                                  <div className="mt-1 text-xs font-extrabold text-slate-50 leading-tight">
                                    {d.name}
                                  </div>
                                  <StarRatingRow stars={d.stars} className="mt-0.5" />

                                  <div className="mt-1.5 text-[10.5px] text-sky-200/85 font-semibold">
                                    ATQ {atkPreview} · HP {hpPreview} · ALC {d.range}
                                  </div>

                                  <div className="mt-1 text-[10.5px] font-bold flex flex-wrap items-center justify-center gap-x-1.5 text-amber-300">
                                    <span
                                      className={
                                        sim.playerRes.gold >= costs.gold
                                          ? 'text-amber-300'
                                          : 'text-rose-400'
                                      }
                                    >
                                      {costs.gold}G
                                    </span>
                                    <span
                                      className={
                                        sim.playerRes.industry >= costs.industry
                                          ? 'text-slate-300'
                                          : 'text-rose-400'
                                      }
                                    >
                                      {costs.industry}I
                                    </span>
                                    {costs.oil > 0 && (
                                      <span
                                        className={
                                          sim.playerRes.oil >= costs.oil
                                            ? 'text-orange-400'
                                            : 'text-rose-400'
                                        }
                                      >
                                        {costs.oil}P
                                      </span>
                                    )}
                                    {costs.tech > 0 && (
                                      <span
                                        className={
                                          sim.playerRes.tech >= costs.tech
                                            ? 'text-cyan-300'
                                            : 'text-rose-400'
                                        }
                                      >
                                        {costs.tech}T
                                      </span>
                                    )}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </section>
                      ))}

                  {/* NAVAL FLEET BRANCH (NIVELES 1–5) */}
                  {(produceCategory === 'all' || produceCategory === 'naval') && (
                    <section className="rounded-xl bg-gradient-to-b from-[#09213a]/90 to-[#061326]/95 border border-cyan-400/40 overflow-hidden">
                      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-gradient-to-r from-[#0e3254] via-[#0b2542] to-transparent border-b border-cyan-400/25">
                        <div className="flex items-center gap-2">
                          <UnitCategoryIconSvg group="naval" className="w-5 h-5" />
                          <span className="text-xs font-black tracking-wide text-slate-100">
                            Flota Naval de Guerra (Niveles 1–5)
                          </span>
                        </div>
                        {activePort ? (
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10.5px] text-cyan-200 font-semibold">
                              Astillero activo:
                            </span>
                            {friendlyPorts.map((fp) => (
                              <button
                                key={fp.id}
                                type="button"
                                onClick={() => {
                                  sim.selectedPortId = fp.id;
                                  focusHex(fp.col, fp.row);
                                  bumpUi();
                                }}
                                className={`px-2 py-0.5 rounded text-[10px] font-bold border transition ${
                                  activePort.id === fp.id
                                    ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                                    : 'bg-[#07182d] text-cyan-200 border-cyan-400/30 hover:border-cyan-300'
                                }`}
                              >
                                ⚓ {fp.name} (Nv.{fp.level})
                              </button>
                            ))}
                          </div>
                        ) : (
                          <span className="text-[10.5px] text-amber-300 font-semibold">
                            Captura un Puerto Naval (⚓) para botar buques de guerra Nv.1–Nv.5
                          </span>
                        )}
                      </div>

                      <div className="p-2 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                        {WC_UNIT_BRANCH_LEVELS.naval.map((ut) => {
                          const d = WC_UNITS[ut];
                          const costs = getUnitRecruitCosts(ut, playerBonuses);
                          const atkPreview = Math.round(d.attack * playerBonuses.navalAtkMult);
                          const hpPreview = d.maxHp + (activePort && activePort.level >= 2 ? 25 : 0);
                          const affordable =
                            sim.playerRes.gold >= costs.gold &&
                            sim.playerRes.oil >= costs.oil &&
                            sim.playerRes.industry >= costs.industry &&
                            sim.playerRes.tech >= costs.tech;
                          const enabled = Boolean(activePort && affordable);

                          return (
                            <button
                              key={ut}
                              type="button"
                              disabled={!enabled}
                              onClick={() => {
                                if (activePort) {
                                  handleRecruitNavalUnit(activePort.id, ut);
                                }
                              }}
                              title={d.description}
                              className={`group relative rounded-xl border p-2.5 flex flex-col items-center text-center transition duration-150 ${
                                enabled
                                  ? 'bg-[#09223b]/90 hover:bg-[#113558] border-cyan-400/35 hover:border-cyan-300/80 text-slate-100 shadow-sm'
                                  : 'bg-[#060f1d] border-slate-800/80 text-slate-500 opacity-60 cursor-not-allowed'
                              }`}
                            >
                              <span
                                className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9.5px] font-black tracking-wide border ${
                                  d.level >= 5
                                    ? 'bg-fuchsia-950/90 text-fuchsia-200 border-fuchsia-400/50'
                                    : d.level >= 3
                                    ? 'bg-amber-950/90 text-amber-200 border-amber-400/50'
                                    : 'bg-cyan-950/90 text-cyan-200 border-cyan-400/45'
                                }`}
                              >
                                NV. {d.level}
                              </span>

                              <div className="h-[58px] mt-2 flex items-center justify-center transition-transform duration-150 group-hover:scale-105">
                                <UnitShowcaseSvg type={ut} className="w-[104px] h-[56px]" />
                              </div>

                              <div className="mt-1 text-xs font-extrabold text-slate-50 leading-tight">
                                {d.name}
                              </div>
                              <StarRatingRow stars={d.stars} className="mt-0.5" />

                              <div className="mt-1.5 text-[10.5px] text-cyan-200/85 font-semibold">
                                ATQ {atkPreview} · HP {hpPreview} · ALC {d.range}
                              </div>

                              <div className="mt-1 text-[10.5px] font-bold flex flex-wrap items-center justify-center gap-x-1.5 text-amber-300">
                                <span
                                  className={
                                    sim.playerRes.gold >= costs.gold
                                      ? 'text-amber-300'
                                      : 'text-rose-400'
                                  }
                                >
                                  {costs.gold}G
                                </span>
                                <span
                                  className={
                                    sim.playerRes.industry >= costs.industry
                                      ? 'text-slate-300'
                                      : 'text-rose-400'
                                  }
                                >
                                  {costs.industry}I
                                </span>
                                <span
                                  className={
                                    sim.playerRes.oil >= costs.oil
                                      ? 'text-orange-400'
                                      : 'text-rose-400'
                                  }
                                >
                                  {costs.oil}P
                                </span>
                                {costs.tech > 0 && (
                                  <span
                                    className={
                                      sim.playerRes.tech >= costs.tech
                                        ? 'text-cyan-300'
                                        : 'text-rose-400'
                                    }
                                  >
                                    {costs.tech}T
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* AVIATION & BOMBS/SUPPORT BRANCHES */}
                  {activeProductionCity &&
                    airSections
                      .filter((sec) => produceCategory === 'all' || produceCategory === sec.id)
                      .map((sec) => (
                        <section
                          key={sec.id}
                          className="rounded-xl bg-gradient-to-b from-[#0d203d]/90 to-[#071326]/95 border border-sky-400/35 overflow-hidden"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-gradient-to-r from-[#132d54] via-[#0e2343] to-transparent border-b border-sky-400/25">
                            <div className="flex items-center gap-2">
                              <UnitCategoryIconSvg group={sec.id} className="w-5 h-5" />
                              <span className="text-xs font-black tracking-wide text-slate-100">
                                {sec.label}
                              </span>
                            </div>
                            {activeProductionCity.hasAirfield ? (
                              <span className="text-[10.5px] text-amber-300 font-semibold">
                                Aeródromo activo en {activeProductionCity.name} ✈
                              </span>
                            ) : firstAirfieldCity ? (
                              <button
                                type="button"
                                onClick={() => {
                                  sim.selectedCityId = firstAirfieldCity.id;
                                  sim.selectedUnitId = null;
                                  focusHex(firstAirfieldCity.col, firstAirfieldCity.row);
                                  bumpUi();
                                }}
                                className="text-[10.5px] font-bold text-amber-300 hover:text-amber-200 underline underline-offset-2"
                              >
                                Usar Aeródromo de {firstAirfieldCity.name} ✈
                              </button>
                            ) : (
                              <span className="text-[10.5px] text-slate-400">
                                Requiere una ciudad con Aeródromo (✈)
                              </span>
                            )}
                          </div>

                          <div
                            className={`p-2 grid gap-2 ${
                              sec.id === 'ordnance'
                                ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
                                : 'grid-cols-1 sm:grid-cols-3'
                            }`}
                          >
                            {sec.opTypes.map((opType) => {
                              const op = WC_AIR_OPS[opType];
                              const isAtomicCard = opType === 'atomic_bomb';
                              const affordable =
                                sim.playerRes.gold >= op.costGold &&
                                sim.playerRes.oil >= op.costOil &&
                                sim.playerRes.industry >= op.costInd &&
                                sim.playerRes.tech >= op.costTech;
                              const enabled = affordable && Boolean(activeProductionCity.hasAirfield);
                              const matchesRole =
                                highlightedRole !== null && op.roles.includes(highlightedRole);
                              const dimmedByRole = highlightedRole !== null && !matchesRole;

                              return (
                                <button
                                  key={opType}
                                  type="button"
                                  disabled={!enabled}
                                  onClick={() => {
                                    sim.selectedCityId = activeProductionCity.id;
                                    sim.selectedUnitId = null;
                                    sim.selectedOilBaseId = null;
                                    sim.selectedPortId = null;
                                    sim.selectedFortId = null;
                                    sim.activeFortBuild = null;
                                    sim.activeAirOp = opType;
                                    setActiveDrawer('none');
                                    SoundSystem.getInstance().playButtonClick();
                                    bumpUi();
                                  }}
                                  title={op.description}
                                  className={`group relative rounded-xl border p-2 flex flex-col items-center text-center transition duration-150 ${
                                    matchesRole
                                      ? 'ring-2 ring-amber-400 border-amber-300 bg-[#14305a]'
                                      : enabled
                                      ? isAtomicCard
                                        ? 'bg-gradient-to-b from-[#172c18]/95 to-[#0b1912]/95 hover:from-[#1f3d1d] hover:to-[#10261a] border-lime-400/65 hover:border-yellow-300 text-lime-50 shadow-[0_0_16px_rgba(163,230,53,0.18)]'
                                        : 'bg-[#0a1b33]/90 hover:bg-[#16335c] border-sky-400/30 hover:border-amber-300/75 text-slate-100 shadow-sm'
                                      : isAtomicCard
                                      ? 'bg-[#0a140d] border-lime-900/50 text-slate-500 opacity-60 cursor-not-allowed'
                                      : 'bg-[#060f1d] border-slate-800/80 text-slate-500 opacity-55 cursor-not-allowed'
                                  } ${dimmedByRole ? 'opacity-35' : ''}`}
                                >
                                  <div className="h-[52px] flex items-center justify-center transition-transform duration-150 group-hover:scale-105">
                                    <AirOpShowcaseSvg
                                      type={opType}
                                      className={
                                        sec.id === 'ordnance'
                                          ? 'w-[84px] h-[48px]'
                                          : 'w-[100px] h-[52px]'
                                      }
                                    />
                                  </div>

                                  <div
                                    className={`mt-1 text-[11.5px] font-extrabold leading-tight ${
                                      isAtomicCard ? 'text-lime-200' : 'text-slate-50'
                                    }`}
                                  >
                                    {op.name}
                                  </div>
                                  <StarRatingRow stars={op.stars} className="mt-0.5" />

                                  <div
                                    className={`mt-1 text-[10px] font-semibold ${
                                      isAtomicCard ? 'text-lime-300/90' : 'text-sky-200/85'
                                    }`}
                                  >
                                    {opType === 'air_supply'
                                      ? `+${op.healAmount} HP · ALC ${op.range}`
                                      : opType === 'paratrooper'
                                      ? `Inf. · ALC ${op.range}`
                                      : isAtomicCard
                                      ? `☢️ ${Math.round(op.damage * playerBonuses.airstrikeMult)} · R2 · ALC ${op.range}`
                                      : `DAÑ ${Math.round(op.damage * playerBonuses.airstrikeMult)} · ALC ${op.range}`}
                                  </div>

                                  <div className="mt-0.5 text-[10px] font-bold flex flex-wrap items-center justify-center gap-x-1 text-amber-300">
                                    <span
                                      className={
                                        sim.playerRes.gold >= op.costGold
                                          ? 'text-amber-300'
                                          : 'text-rose-400'
                                      }
                                    >
                                      {op.costGold}G
                                    </span>
                                    {op.costInd > 0 && (
                                      <span
                                        className={
                                          sim.playerRes.industry >= op.costInd
                                            ? 'text-slate-200'
                                            : 'text-rose-400'
                                        }
                                      >
                                        {op.costInd}I
                                      </span>
                                    )}
                                    {op.costOil > 0 && (
                                      <span
                                        className={
                                          sim.playerRes.oil >= op.costOil
                                            ? 'text-orange-400'
                                            : 'text-rose-400'
                                        }
                                      >
                                        {op.costOil}P
                                      </span>
                                    )}
                                    {op.costTech > 0 && (
                                      <span
                                        className={
                                          sim.playerRes.tech >= op.costTech
                                            ? 'text-cyan-300'
                                            : 'text-rose-400'
                                        }
                                      >
                                        {op.costTech}T
                                      </span>
                                    )}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </section>
                      ))}

                  {/* FORTIFICATIONS BRANCH: MINAS, BÚNKER, CAÑÓN COSTERO, FLAK 88, FORTALEZA PESADA, RADAR */}
                  {(produceCategory === 'all' || produceCategory === 'fortifications') && (
                    <section className="rounded-xl bg-gradient-to-b from-[#0b1f3a]/98 to-[#051020]/98 border border-sky-400/50 shadow-[0_12px_36px_rgba(2,8,23,0.75)] overflow-hidden">
                      {/* Metallic Wargame Banner Header matching reference image */}
                      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 bg-gradient-to-r from-[#17365d] via-[#0f2645] to-[#08172c] border-b border-sky-300/35">
                        <div className="flex items-center gap-2.5">
                          <UnitCategoryIconSvg group="fortifications" className="w-6 h-6" />
                          <span className="text-sm font-black italic tracking-wide text-slate-50 drop-shadow">
                            Fortificaciones Defensivas (Ingenieros)
                          </span>
                        </div>
                        <span className="text-[11px] italic text-sky-100/90 font-medium">
                          Selecciona una fortificación y haz clic en cualquier hexágono dorado en tu territorio
                        </span>
                      </div>

                      {/* 3x2 Diorama Card Grid matching reference image */}
                      <div className="p-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {fortOrder.map((ft) => {
                          const fd = WC_FORTIFICATIONS[ft];
                          const affordable =
                            sim.playerRes.gold >= fd.costGold &&
                            sim.playerRes.oil >= fd.costOil &&
                            sim.playerRes.industry >= fd.costInd;
                          const matchesRole =
                            highlightedRole !== null && fd.roles.includes(highlightedRole);
                          const dimmedByRole = highlightedRole !== null && !matchesRole;
                          const effHp = fd.maxHp + (sim.playerTech.concrete_bunkers ? 35 : 0);

                          return (
                            <button
                              key={ft}
                              type="button"
                              disabled={!affordable}
                              onClick={() => {
                                sim.activeAirOp = null;
                                sim.activeFortBuild = ft;
                                setActiveDrawer('none');
                                SoundSystem.getInstance().playButtonClick();
                                bumpUi();
                              }}
                              title={fd.description}
                              className={`group relative rounded-xl border-2 overflow-hidden flex flex-col text-center transition duration-150 ${
                                matchesRole
                                  ? 'ring-2 ring-amber-400 border-amber-300 bg-[#0d2342]'
                                  : affordable
                                  ? 'bg-gradient-to-b from-[#0e2341] to-[#071325] border-sky-300/60 hover:border-amber-300 text-slate-100 shadow-[0_8px_24px_rgba(2,8,23,0.75)]'
                                  : 'bg-[#060f1d] border-slate-700/70 text-slate-500 opacity-60 cursor-not-allowed'
                              } ${dimmedByRole ? 'opacity-35' : ''}`}
                            >
                              {/* 1. Top Beveled Metallic Title Bar with Skewed Left Emblem Tab */}
                              <div className="w-full flex items-center bg-gradient-to-r from-[#1e3c66] via-[#13294a] to-[#0c1c36] border-b border-sky-300/35 px-2 py-1">
                                <div className="flex items-center justify-center pr-2 mr-1.5 border-r border-sky-300/30 shrink-0">
                                  <FortificationHeaderIconSvg type={ft} className="w-8 h-6" />
                                </div>
                                <div className="flex-1 text-[11.5px] font-black text-slate-50 tracking-tight truncate text-left drop-shadow">
                                  {fd.name}
                                </div>
                              </div>

                              {/* 2. Panoramic Isometric Diorama Illustration Scene */}
                              <div className="relative w-full overflow-hidden">
                                <FortificationDioramaScene
                                  type={ft}
                                  className="w-full h-[136px] transition-transform duration-200 group-hover:scale-[1.03]"
                                />
                                {/* Overlapping 3D Golden Star Rating Row at bottom of diorama */}
                                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 z-10 px-2.5 py-0.5 rounded-full bg-[#061224]/85 border border-amber-400/40 shadow-md">
                                  <StarRatingRow stars={fd.stars} />
                                </div>
                              </div>

                              {/* 3. Tactical Combat Stats Strip */}
                              <div className="w-full px-2.5 pt-2 pb-1.5 bg-[#08172e]/95 border-t border-sky-400/25 flex items-center justify-center gap-1.5 text-[11px] font-extrabold text-slate-100">
                                {ft === 'landmine' ? (
                                  <>
                                    <span className="text-amber-400 text-xs leading-none">💥</span>
                                    <span>
                                      {fd.attack} Daño (+35% Tanq/Barco)
                                    </span>
                                  </>
                                ) : ft === 'radar_station' ? (
                                  <>
                                    <Plane className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                                    <span className="truncate">
                                      +18% ATQ · +1 ALC Art. · -30% Aéreo
                                    </span>
                                  </>
                                ) : ft === 'aa_gun' ? (
                                  <>
                                    <FortStatShieldIcon className="w-3.5 h-3.5" />
                                    <span>
                                      -55% Aéreo (2 hex) · ATQ {fd.attack}
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <FortStatShieldIcon className="w-3.5 h-3.5" />
                                    <span>
                                      ATQ {fd.attack} · HP {effHp} · ALC {fd.range}
                                    </span>
                                  </>
                                )}
                              </div>

                              {/* 4. Bottom Metallic Resource Cost Footer with 3D Coins, Silver Ingot & Golden Gear */}
                              <div className="w-full px-3 py-1.5 bg-gradient-to-b from-[#050f20] to-[#030914] border-t border-sky-300/20 flex items-center justify-center gap-4 text-xs font-black">
                                <span className="inline-flex items-center gap-1">
                                  <FortGoldCoinsIcon className="w-4 h-3.5" />
                                  <span
                                    className={
                                      sim.playerRes.gold >= fd.costGold
                                        ? 'text-rose-400 group-hover:text-amber-300'
                                        : 'text-rose-500'
                                    }
                                  >
                                    {fd.costGold}G
                                  </span>
                                </span>

                                <span className="inline-flex items-center gap-1">
                                  <FortSilverIngotIcon className="w-4 h-3.5" />
                                  <span
                                    className={
                                      sim.playerRes.industry >= fd.costInd
                                        ? 'text-slate-100'
                                        : 'text-rose-500'
                                    }
                                  >
                                    {fd.costInd}I
                                  </span>
                                </span>

                                {fd.costOil > 0 && (
                                  <span className="inline-flex items-center gap-1">
                                    <FortOilGearIcon className="w-3.5 h-3.5" />
                                    <span
                                      className={
                                        sim.playerRes.oil >= fd.costOil
                                          ? 'text-amber-300'
                                          : 'text-rose-500'
                                      }
                                    >
                                      {fd.costOil}P
                                    </span>
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  )}
                </div>

                {/* BOTTOM "ROLES Y VENTAJAS" INTERACTIVE LEGEND STRIP */}
                <div className="rounded-xl bg-[#07152a]/95 border border-sky-400/30 p-2 shrink-0">
                  <div className="flex items-center justify-between gap-2 mb-1.5 px-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-black text-sky-100">
                      <Crosshair className="w-3.5 h-3.5 text-sky-300" />
                      <span>Roles y Ventajas</span>
                      <span className="text-[10px] font-normal text-slate-400 hidden sm:inline">
                        · Haz clic en un rol para resaltar unidades compatibles
                      </span>
                    </div>
                    {highlightedRole && (
                      <button
                        type="button"
                        onClick={() => setHighlightedRole(null)}
                        className="text-[10px] font-bold text-amber-300 hover:text-amber-200 underline underline-offset-2"
                      >
                        Quitar filtro
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                    {WC_TACTICAL_ROLES.map((role) => {
                      const active = highlightedRole === role.id;
                      return (
                        <button
                          key={role.id}
                          type="button"
                          onClick={() =>
                            setHighlightedRole((prev) => (prev === role.id ? null : role.id))
                          }
                          title={role.description}
                          className={`rounded-lg border px-1.5 py-1.5 flex flex-col items-center justify-center text-center transition ${
                            active
                              ? 'bg-sky-800/70 border-amber-300 text-white shadow'
                              : 'bg-[#0a1b34] hover:bg-[#11294b] border-sky-400/20 text-slate-200'
                          }`}
                        >
                          <TacticalRoleIconSvg role={role.id} className="w-5 h-5" />
                          <span className="mt-1 text-[9.5px] font-bold leading-tight">
                            {role.label}
                          </span>
                          {role.sublabel && (
                            <span className="text-[8.5px] text-slate-400 leading-tight">
                              {role.sublabel}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Footer Links: Naval Ports & Oil Bases */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-slate-400 pt-0.5 shrink-0">
                  <span>
                    <strong className="text-cyan-300">⚓ Barcos:</strong> solo se construyen en Puertos Navales ·{' '}
                    <strong className="text-orange-300">P = Petróleo</strong>
                  </span>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setListTab('ports');
                        setActiveDrawer('list');
                      }}
                      className="text-cyan-300 hover:text-cyan-200 font-bold underline underline-offset-2"
                    >
                      Ver Puertos ({playerPortsCount}/{sim.ports.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setListTab('oil');
                        setActiveDrawer('list');
                      }}
                      className="text-orange-300 hover:text-orange-200 font-bold underline underline-offset-2"
                    >
                      Petroleras ({playerOilBasesCount}/{sim.oilBases.length})
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* DRAWER: GENERALS (ALTO MANDO — WW2 COMMANDERS & UNIQUE ABILITIES) */}
          {activeDrawer === 'generals' && (() => {
            const allGeneralIds = Object.keys(WC_GENERALS) as WcGeneralId[];
            const fiveStarCount = allGeneralIds.filter((id) => WC_GENERALS[id].stars === 5).length;
            const fourStarCount = allGeneralIds.filter((id) => WC_GENERALS[id].stars === 4).length;
            const lowTierCount = allGeneralIds.filter((id) => WC_GENERALS[id].stars <= 3).length;
            const specialtyTabs: Array<{ id: 'all' | WcGeneralSpecialty; label: string }> = [
              { id: 'all', label: `Todos (${allGeneralIds.length})` },
              { id: 'infantry', label: 'Infantería' },
              { id: 'armor', label: 'Tanques' },
              { id: 'artillery', label: 'Artillería' },
              { id: 'naval', label: 'Naval' },
            ];
            const specialtyLabelMap: Record<WcGeneralSpecialty, string> = {
              infantry: 'Especialista en Infantería',
              armor: 'Especialista en Tanques',
              artillery: 'Especialista en Artillería',
              naval: 'Almirante Naval',
              all: 'Estratega Universal',
            };

            return (
              <div className="flex flex-col min-h-0 gap-2.5">
                {/* Roster Star-Tier & Theater Unlock Breakdown */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#061224]/90 border border-sky-400/20 text-[10.5px] shrink-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-300">
                      Desbloqueados por Teatros:{' '}
                      <strong className="text-amber-300">
                        {unlockedGenerals.size}/{allGeneralIds.length}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowGeneralStatsPanel(true)}
                      className="px-2 py-0.5 rounded-md bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-[10px] font-black text-amber-200 transition"
                    >
                      Estadísticas de Generales
                    </button>
                  </div>
                  <div className="flex items-center gap-2 font-bold tabular-nums">
                    <span className="text-amber-300">{fiveStarCount}× 5★</span>
                    <span className="text-slate-600">·</span>
                    <span className="text-sky-300">{fourStarCount}× 4★</span>
                    <span className="text-slate-600">·</span>
                    <span className="text-slate-300">{lowTierCount}× 1–3★</span>
                  </div>
                </div>
                {/* Selected Unit Status, Search & Specialty Filter Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-[#061224] border border-sky-400/25 overflow-x-auto">
                      {specialtyTabs.map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setGeneralFilter(tab.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition ${
                            generalFilter === tab.id
                              ? 'bg-amber-400 text-slate-950 shadow'
                              : 'text-slate-300 hover:text-white hover:bg-sky-900/40'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={generalSearch}
                      onChange={(e) => setGeneralSearch(e.target.value)}
                      placeholder="Buscar general o país..."
                      className="px-2.5 py-1.5 rounded-xl bg-[#061224] border border-sky-400/25 text-[11px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/60 w-40 sm:w-44"
                    />
                    <button
                      type="button"
                      onClick={() => setGeneralOnlyUnlocked((v) => !v)}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border whitespace-nowrap transition ${
                        generalOnlyUnlocked
                          ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                          : 'bg-[#061224] border-sky-400/25 text-slate-300 hover:text-white'
                      }`}
                    >
                      {generalOnlyUnlocked ? '✓ Disponibles' : 'Todos'}
                    </button>
                  </div>

                  {!selectedUnit || selectedUnit.owner !== 'player' ? (
                    <span className="text-[11px] text-amber-300 font-semibold">
                      Selecciona una unidad aliada en el mapa para asignarle un Comandante
                    </span>
                  ) : selectedUnit.generalId ? (
                    <div className="flex items-center gap-2 bg-[#07152b] border border-amber-400/35 px-2.5 py-1 rounded-xl">
                      <div className="flex flex-col items-center">
                        <CommanderPortraitSvg
                          generalId={selectedUnit.generalId}
                          accentHex={WC_GENERALS[selectedUnit.generalId].accentHex}
                          roundedFull
                          className="w-8 h-8 -mb-1 z-10"
                        />
                        <UnitMiniatureIcon type={selectedUnit.type} className="w-8 h-5" />
                      </div>
                      <span className="text-[11px] text-emerald-300 font-bold">
                        {WC_UNITS[selectedUnit.type].shortName} al mando de ★{' '}
                        {WC_GENERALS[selectedUnit.generalId].name}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDismissGeneral(selectedUnit.id)}
                        className="px-2 py-0.5 rounded bg-rose-900/60 hover:bg-rose-800 text-rose-200 text-[10px] font-bold border border-rose-400/30"
                      >
                        Relevar
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 bg-[#07152b] border border-sky-400/30 px-2.5 py-1 rounded-xl text-[11px] text-sky-200">
                      <UnitMiniatureIcon type={selectedUnit.type} className="w-7 h-5" />
                      <span>
                        Lista para asignar mando a{' '}
                        <strong className="text-white">
                          {WC_UNITS[selectedUnit.type].name}
                        </strong>
                      </span>
                    </div>
                  )}
                </div>

                {/* Scrollable Commander Cards with Large WW2 Portraits Above Vehicle */}
                <div className="overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1 min-h-0 tabular-nums">
                  {allGeneralIds
                    .filter((gid) => {
                      const g = WC_GENERALS[gid];
                      if (generalOnlyUnlocked && !unlockedGenerals.has(gid)) return false;
                      if (generalFilter !== 'all' && g.specialty !== generalFilter && g.specialty !== 'all') {
                        return false;
                      }
                      const q = generalSearch.trim().toLowerCase();
                      if (q) {
                        const haystack = `${g.name} ${g.rank} ${g.nation ?? ''}`.toLowerCase();
                        if (!haystack.includes(q)) return false;
                      }
                      return true;
                    })
                    .sort((a, b) => {
                      const ua = unlockedGenerals.has(a) ? 1 : 0;
                      const ub = unlockedGenerals.has(b) ? 1 : 0;
                      if (ub !== ua) return ub - ua;
                      return WC_GENERALS[b].stars - WC_GENERALS[a].stars;
                    })
                    .map((gid) => {
                      const g = WC_GENERALS[gid];
                      const unlocked = unlockedGenerals.has(gid);
                      const unlockLabel = getGeneralUnlockLabel(gid, record);
                      const assignedUnit =
                        sim.units.find(
                          (u) => u.hp > 0 && u.owner === 'player' && u.generalId === gid
                        ) ?? null;
                      const used = Boolean(assignedUnit);
                      const matchesSelected =
                        unlocked &&
                        selectedUnit &&
                        selectedUnit.owner === 'player'
                          ? doesGeneralMatchUnit(g, selectedUnit.type)
                          : false;
                      const canAssign =
                        unlocked &&
                        Boolean(
                          selectedUnit &&
                            selectedUnit.owner === 'player' &&
                            !selectedUnit.generalId
                        ) &&
                        !used &&
                        sim.playerRes.gold >= g.costGold;
                      const skillReady =
                        assignedUnit && (assignedUnit.commanderCooldown ?? 0) === 0;
                      const previewVehicleType: WcUnitType = assignedUnit
                        ? assignedUnit.type
                        : selectedUnit && selectedUnit.owner === 'player' && matchesSelected
                        ? selectedUnit.type
                        : g.specialty === 'armor'
                        ? 'heavy_tank'
                        : g.specialty === 'artillery'
                        ? 'rocket_artillery'
                        : g.specialty === 'infantry'
                        ? 'commando'
                        : g.specialty === 'naval'
                        ? 'battleship'
                        : 'tank';
                      const starBadgeClass =
                        g.stars === 5
                          ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                          : g.stars === 4
                          ? 'bg-sky-500/15 border-sky-400/50 text-sky-200'
                          : 'bg-slate-900/90 border-slate-500/40 text-slate-300';

                      return (
                        <div
                          key={gid}
                          className={`p-3 rounded-xl border transition flex flex-col justify-between gap-2 ${
                            !unlocked
                              ? 'bg-[#050d1a]/85 border-slate-700/60 opacity-80'
                              : used
                              ? 'bg-gradient-to-b from-[#102647]/95 to-[#081529]/95 border-amber-400/50 shadow-md'
                              : matchesSelected
                              ? 'bg-gradient-to-b from-[#0d2240]/95 to-[#071325]/95 border-sky-300/45'
                              : 'bg-[#071224]/95 border-sky-300/20'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            {/* Large WW2 Photograph Positioned Directly ABOVE the Vehicle Miniature */}
                            <div className="flex flex-col items-center shrink-0 relative">
                              <CommanderPortraitSvg
                                generalId={gid}
                                accentHex={unlocked ? g.accentHex : '#475569'}
                                showYear
                                className={`w-16 h-16 z-10 ${unlocked ? '' : 'grayscale opacity-60'}`}
                              />
                              {!unlocked && (
                                <span
                                  className="absolute -top-1 -right-1 z-20 p-1 rounded-full bg-slate-950 border border-amber-400/60 text-amber-300 shadow"
                                  title={unlockLabel}
                                >
                                  <Lock className="w-3 h-3" />
                                </span>
                              )}
                              <div
                                className="w-2.5 h-2 -mt-0.5 z-10"
                                style={{
                                  clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                                  backgroundColor: unlocked ? g.accentHex : '#475569',
                                }}
                              />
                              <div className="-mt-0.5 px-1.5 py-0.5 rounded-lg bg-[#050d1a]/90 border border-sky-400/25 flex items-center justify-center">
                                <UnitMiniatureIcon
                                  type={previewVehicleType}
                                  className={`w-11 h-7 ${unlocked ? '' : 'opacity-50'}`}
                                />
                              </div>
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1 flex-wrap">
                                <div className={`text-xs font-black truncate ${unlocked ? 'text-amber-300' : 'text-slate-300'}`}>
                                  {unlocked ? '★ ' : '🔒 '}
                                  {g.name}
                                </div>
                                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${starBadgeClass}`}>
                                  {'★'.repeat(g.stars)}
                                </span>
                              </div>
                              <div className="text-[10px] font-semibold text-sky-300/90">
                                {g.nation ? `${g.nation} · ` : ''}{g.rank} · {specialtyLabelMap[g.specialty]}
                              </div>

                              {/* Core Stat Bonuses Pill Row */}
                              <div className="mt-1 flex flex-wrap items-center gap-1 text-[9.5px] font-bold">
                                <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-400/30">
                                  +{Math.round(g.atkBonus * 100)}% ATQ
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                                  +{g.hpBonus} HP
                                </span>
                                {g.moveBonus > 0 && (
                                  <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-400/30">
                                    +{g.moveBonus} MOV
                                  </span>
                                )}
                                {g.rangeBonus && (
                                  <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-200 border border-rose-400/40">
                                    +{g.rangeBonus} ALCANCE
                                  </span>
                                )}
                              </div>

                              {/* Passive & Active Unique Skills */}
                              <div className="mt-1.5 space-y-1 text-[10px]">
                                <div className="p-1.5 rounded-lg bg-[#050d1a]/85 border border-emerald-400/25">
                                  <span className="font-black text-emerald-300">
                                    Pasiva — {g.passiveName}:
                                  </span>{' '}
                                  <span className="text-slate-300">{g.passiveSummary}</span>
                                </div>
                                <div className="p-1.5 rounded-lg bg-[#050d1a]/85 border border-amber-400/25">
                                  <span className="font-black text-amber-300">
                                    Activa ({g.activeCooldown}t) — {g.activeName}:
                                  </span>{' '}
                                  <span className="text-slate-300">{g.activeSummary}</span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Card Footer: Assign / Active Unit Controls */}
                          <div className="pt-1.5 border-t border-sky-400/15 flex items-center justify-between gap-2">
                            {assignedUnit ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    sim.selectedUnitId = assignedUnit.id;
                                    sim.selectedCityId = null;
                                    focusHex(assignedUnit.col, assignedUnit.row);
                                    bumpUi();
                                  }}
                                  className="text-[10.5px] font-bold text-sky-300 hover:text-sky-200 flex items-center gap-1.5 truncate"
                                >
                                  <span>
                                    En {WC_UNITS[assignedUnit.type].shortName} ({assignedUnit.hp}/
                                    {assignedUnit.maxHp} HP)
                                  </span>
                                </button>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    disabled={!skillReady || sim.phase !== 'player'}
                                    onClick={() => handleUseCommanderSkill(assignedUnit.id)}
                                    className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black transition ${
                                      skillReady
                                        ? 'bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 shadow'
                                        : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                                    }`}
                                  >
                                    {skillReady
                                      ? `⚡ ${g.activeName}`
                                      : `Recarga (${assignedUnit.commanderCooldown}t)`}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDismissGeneral(assignedUnit.id)}
                                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-rose-900/70 text-slate-300 hover:text-rose-200 text-[10px] font-bold"
                                    title="Relevar comandante para asignarlo a otra unidad"
                                  >
                                    Relevar
                                  </button>
                                </div>
                              </>
                            ) : !unlocked ? (
                              <div className="w-full flex items-center justify-between gap-2 text-[10px]">
                                <span className="text-amber-300/90 font-semibold flex items-center gap-1.5 min-w-0">
                                  <Lock className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                                  <span className="truncate" title={unlockLabel}>
                                    {unlockLabel}
                                  </span>
                                </span>
                                <span className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-slate-400 font-black shrink-0">
                                  Bloqueado
                                </span>
                              </div>
                            ) : (
                              <>
                                <span className="text-[10px] font-semibold text-slate-400">
                                  {matchesSelected
                                    ? '★ Ideal para tu unidad seleccionada'
                                    : g.passiveTag}
                                </span>
                                <button
                                  type="button"
                                  disabled={!canAssign}
                                  onClick={() => handleAssignGeneral(gid)}
                                  className={`px-3 py-1.5 rounded-lg text-[11px] font-black shrink-0 tabular-nums transition ${
                                    canAssign
                                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow'
                                      : 'bg-slate-800 text-slate-500 opacity-60 cursor-not-allowed'
                                  }`}
                                >
                                  Asignar · {g.costGold} Oro
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            );
          })()}



          {/* DRAWER: FORCES LIST, OIL BASES & WORLD DIPLOMACY ATLAS */}
          {activeDrawer === 'list' && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setListTab('units')}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold border ${
                      listTab === 'units'
                        ? 'bg-sky-600 text-white border-sky-300'
                        : 'bg-[#071224] text-slate-300 border-sky-300/20'
                    }`}
                  >
                    Mis Unidades ({sim.units.filter((u) => u.hp > 0 && u.owner === 'player').length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setListTab('ports')}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1.5 ${
                      listTab === 'ports'
                        ? 'bg-cyan-500 text-slate-950 border-cyan-200'
                        : 'bg-[#071224] text-cyan-200 border-cyan-400/30 hover:border-cyan-400/60'
                    }`}
                  >
                    <Anchor className="w-3.5 h-3.5" />
                    <span>
                      Puertos ({playerPortsCount}/{sim.ports.length})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setListTab('oil')}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1.5 ${
                      listTab === 'oil'
                        ? 'bg-orange-500 text-slate-950 border-orange-300'
                        : 'bg-[#071224] text-orange-200 border-orange-400/30 hover:border-orange-400/60'
                    }`}
                  >
                    <Droplet className="w-3.5 h-3.5" />
                    <span>
                      Petroleras ({playerOilBasesCount}/{sim.oilBases.length})
                    </span>
                  </button>
                  {sim.campaign.isWorldConquest && (
                    <button
                      type="button"
                      onClick={() => setListTab('countries')}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1.5 ${
                        listTab === 'countries'
                          ? 'bg-amber-500 text-slate-950 border-amber-300'
                          : 'bg-[#071224] text-slate-300 border-sky-300/20'
                      }`}
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>
                        Diplomacia {activeRunEraYear} ({activeRunCountries.length})
                      </span>
                    </button>
                  )}
                </div>

                {sim.campaign.isWorldConquest && listTab === 'countries' && (
                  <div className="flex items-center gap-1 text-[10px] font-bold tabular-nums">
                    {(
                      [
                        ['all', `Todos`],
                        ['enemy', `Enemigos (${enemyCountriesCount})`],
                        ['ally', `Aliados (${allyCountriesCount})`],
                        ['neutral', `Neutrales (${neutralCountriesCount})`],
                      ] as const
                    ).map(([fk, label]) => (
                      <button
                        key={fk}
                        type="button"
                        onClick={() => setAtlasFilter(fk)}
                        className={`px-2 py-0.5 rounded border transition ${
                          atlasFilter === fk
                            ? fk === 'enemy'
                              ? 'bg-rose-600 text-white border-rose-300'
                              : fk === 'ally'
                              ? 'bg-emerald-600 text-white border-emerald-300'
                              : 'bg-sky-600 text-white border-sky-300'
                            : 'bg-[#071224] text-slate-300 border-sky-300/20 hover:border-sky-300/45'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {listTab === 'units' ? (
                <div className="max-h-48 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 tabular-nums">
                  {sim.units
                    .filter((u) => u.hp > 0 && u.owner === 'player')
                    .map((u) => {
                      const ready = !u.hasMoved || !u.hasAttacked;
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => {
                            sim.selectedUnitId = u.id;
                            sim.selectedCityId = null;
                            sim.selectedOilBaseId = null;
                            sim.selectedPortId = null;
                            focusHex(u.col, u.row);
                            setActiveDrawer('none');
                            bumpUi();
                          }}
                          className="px-3 py-2 rounded-lg bg-[#071224] hover:bg-[#122645] border border-sky-300/20 flex items-center justify-between text-left text-xs"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="flex flex-col items-center shrink-0">
                              {u.generalId && (
                                <CommanderPortraitSvg
                                  generalId={u.generalId}
                                  accentHex={WC_GENERALS[u.generalId].accentHex}
                                  roundedFull
                                  className="w-8 h-8 -mb-1 z-10"
                                />
                              )}
                              <UnitMiniatureIcon type={u.type} className="w-8 h-5" />
                            </div>
                            <div>
                              <span className="font-bold text-slate-100">
                                {WC_UNITS[u.type].shortName}
                              </span>
                              {u.generalId && (
                                <div className="text-[10px] text-amber-300 font-bold leading-tight">
                                  ★ {WC_GENERALS[u.generalId].name} ·{' '}
                                  <span className="text-emerald-300">
                                    {WC_GENERALS[u.generalId].passiveTag}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-slate-300">
                              {u.hp}/{u.maxHp}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                ready
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-slate-800 text-slate-500'
                              }`}
                            >
                              {ready ? 'Lista' : 'Fin'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                </div>
              ) : listTab === 'ports' ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10.5px] text-slate-300 px-1 tabular-nums">
                    <span>
                      Astilleros bajo tu control:{' '}
                      <strong className="text-cyan-300">
                        {playerPortsCount}/{sim.ports.length}
                      </strong>
                    </span>
                    <span className="text-slate-400 hidden sm:inline">
                      Haz clic en un puerto para enfocarlo y construir buques
                    </span>
                  </div>
                  <div className="max-h-52 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-1 tabular-nums">
                    {[...sim.ports]
                      .sort((a, b) => {
                        const rank = (o: WcFaction) =>
                          o === 'player' ? 0 : o === 'neutral' ? 1 : o === 'enemy' ? 2 : 3;
                        const diff = rank(a.owner) - rank(b.owner);
                        return diff !== 0 ? diff : b.level - a.level;
                      })
                      .map((pt) => {
                        const countryName = pt.countryId
                          ? activeRunCountryMap[pt.countryId]?.name
                          : undefined;
                        const ownerBadge =
                          pt.owner === 'player'
                            ? { text: 'Tuyo', cls: 'bg-sky-500/30 text-sky-200' }
                            : pt.owner === 'ally'
                            ? { text: 'Aliado', cls: 'bg-emerald-500/25 text-emerald-300' }
                            : pt.owner === 'enemy'
                            ? { text: 'Enemigo', cls: 'bg-rose-500/25 text-rose-300' }
                            : { text: 'Neutral', cls: 'bg-slate-500/25 text-slate-200' };
                        return (
                          <button
                            key={pt.id}
                            type="button"
                            onClick={() => {
                              sim.selectedUnitId = null;
                              sim.selectedCityId = null;
                              sim.selectedOilBaseId = null;
                              sim.selectedPortId = pt.id;
                              focusHex(pt.col, pt.row);
                              setActiveDrawer('none');
                              bumpUi();
                            }}
                            className={`px-2.5 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 text-left hover:brightness-110 transition ${
                              pt.owner === 'player'
                                ? 'bg-cyan-950/45 border-cyan-400/45'
                                : pt.owner === 'enemy'
                                ? 'bg-rose-950/25 border-rose-400/30'
                                : pt.owner === 'ally'
                                ? 'bg-emerald-950/25 border-emerald-400/30'
                                : 'bg-[#071224] border-slate-500/30'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <Anchor className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                                <span className="font-bold text-slate-100 truncate">{pt.name}</span>
                              </div>
                              <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1.5">
                                <span className="text-cyan-300 font-bold">Nv.{pt.level}</span>
                                {pt.level >= 2 && (
                                  <span className="text-amber-300">(+25 HP flota)</span>
                                )}
                                {countryName && <span className="truncate">• {countryName}</span>}
                              </div>
                            </div>
                            <span
                              className={`text-[9px] font-black px-1.5 py-0.5 rounded shrink-0 ${ownerBadge.cls}`}
                            >
                              {ownerBadge.text}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                </div>
              ) : listTab === 'oil' ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10.5px] text-slate-300 px-1 tabular-nums">
                    <span>
                      Producción actual:{' '}
                      <strong className="text-orange-300">+{playerIncome.oil} Petróleo/turno</strong>{' '}
                      ({playerOilBasesCount} {playerOilBasesCount === 1 ? 'base' : 'bases'} bajo tu control)
                    </span>
                    <span className="text-slate-400 hidden sm:inline">
                      Mueve tropas terrestres sobre una base para capturarla
                    </span>
                  </div>
                  <div className="max-h-52 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-1 tabular-nums">
                    {[...sim.oilBases]
                      .sort((a, b) => {
                        const rank = (o: WcFaction) =>
                          o === 'player' ? 0 : o === 'neutral' ? 1 : o === 'enemy' ? 2 : 3;
                        const diff = rank(a.owner) - rank(b.owner);
                        return diff !== 0 ? diff : b.oilPerTurn - a.oilPerTurn;
                      })
                      .map((ob) => {
                        const upSpec =
                          ob.owner === 'player' ? getOilBaseUpgradeSpec(ob.level) : null;
                        const canUpgrade = Boolean(
                          upSpec &&
                            sim.phase === 'player' &&
                            sim.playerRes.gold >= upSpec.costGold &&
                            sim.playerRes.industry >= upSpec.costInd
                        );
                        const countryName = ob.countryId
                          ? activeRunCountryMap[ob.countryId]?.name
                          : undefined;
                        const ownerBadge =
                          ob.owner === 'player'
                            ? { text: 'Tuya', cls: 'bg-sky-500/30 text-sky-200' }
                            : ob.owner === 'ally'
                            ? { text: 'Aliada', cls: 'bg-emerald-500/25 text-emerald-300' }
                            : ob.owner === 'enemy'
                            ? { text: 'Enemiga', cls: 'bg-rose-500/25 text-rose-300' }
                            : { text: 'Neutral', cls: 'bg-amber-500/25 text-amber-200' };
                        return (
                          <div
                            key={ob.id}
                            className={`px-2.5 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                              ob.owner === 'player'
                                ? 'bg-sky-950/40 border-sky-400/40'
                                : ob.owner === 'neutral'
                                ? 'bg-amber-950/20 border-amber-400/30'
                                : ob.owner === 'enemy'
                                ? 'bg-rose-950/25 border-rose-400/30'
                                : 'bg-emerald-950/25 border-emerald-400/30'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                sim.selectedUnitId = null;
                                sim.selectedCityId = null;
                                sim.selectedOilBaseId = ob.id;
                                focusHex(ob.col, ob.row);
                                setActiveDrawer('none');
                                bumpUi();
                              }}
                              className="min-w-0 flex-1 text-left hover:opacity-90"
                              title={`Centrar cámara en ${ob.name}`}
                            >
                              <div className="flex items-center gap-1.5">
                                <Droplet className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                                <span className="font-bold text-slate-100 truncate">{ob.name}</span>
                                <span className={`text-[9px] font-black px-1.5 py-0.5 rounded shrink-0 ${ownerBadge.cls}`}>
                                  {ownerBadge.text}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-2">
                                <span>Nv.{ob.level}</span>
                                <span className="text-orange-300 font-bold">
                                  +{ob.oilPerTurn}P/t
                                </span>
                                {countryName && <span className="truncate">• {countryName}</span>}
                              </div>
                            </button>
                            {upSpec ? (
                              <button
                                type="button"
                                disabled={!canUpgrade}
                                onClick={() => handleUpgradeOilBase(ob.id)}
                                className={`px-2 py-1 rounded text-[10px] font-black shrink-0 flex items-center gap-1 transition ${
                                  canUpgrade
                                    ? 'bg-orange-500 hover:bg-orange-400 text-slate-950'
                                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                }`}
                                title={`Mejorar a Nv.${upSpec.nextLevel} (+${upSpec.nextOilPerTurn}P/t) por ${upSpec.costGold} Oro y ${upSpec.costInd} Industria`}
                              >
                                <ArrowUpCircle className="w-3 h-3" />
                                <span>
                                  {upSpec.costGold}G {upSpec.costInd}I
                                </span>
                              </button>
                            ) : ob.owner === 'player' ? (
                              <span className="text-[9.5px] font-black px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 shrink-0">
                                MÁX
                              </span>
                            ) : null}
                          </div>
                        );
                      })}
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                    <WorldConquerorHudTimelineBar
                      activeEraYear={activeRunEraYear}
                      playerCountryId={sim.campaign.playerCountryId ?? selectedCountryId}
                      onSwitchEraInGame={handleSwitchEraInGame}
                    />
                    <div className="flex items-center justify-between text-[10px] text-slate-300 px-1 tabular-nums">
                      <span>
                        Azul: Tu nación • <span className="text-emerald-300">Verde: Aliados</span> •{' '}
                        <span className="text-rose-300">Rojo: Enemigos</span> •{' '}
                        <span className="text-slate-400">Gris: Neutrales (puedes aliarte o declarar guerra)</span>
                      </span>
                      {conqueredCountriesCount > 0 && (
                        <span className="text-amber-300 font-bold shrink-0 ml-2">
                          {conqueredCountriesCount} vencidos
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="max-h-52 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 pr-1">
                    {activeRunCountries
                      .filter((country) => {
                        if (atlasFilter === 'all') return true;
                        return getCountryLiveFaction(sim, country.id) === atlasFilter;
                      })
                      .map((country) => {
                        const liveStatus = getCountryLiveFaction(sim, country.id);
                        const bloc = activeRunBlocInfo[getCountryBloc(country.id, activeRunEraYear)];
                        const canAct = sim.phase === 'player';
                        const canAffordAlly = canAct && sim.playerRes.gold >= 120;
                        const terrList = country.controlledTerritoryNames ?? [];
                        const badge =
                          liveStatus === 'player'
                            ? { text: 'Tu Nación', cls: 'bg-sky-500/30 text-sky-200' }
                            : liveStatus === 'ally'
                            ? { text: 'Aliado', cls: 'bg-emerald-500/25 text-emerald-300' }
                            : liveStatus === 'enemy'
                            ? { text: 'Enemigo', cls: 'bg-rose-500/25 text-rose-300' }
                            : liveStatus === 'neutral'
                            ? { text: 'Neutral', cls: 'bg-slate-600/35 text-slate-200' }
                            : { text: 'Conquistado', cls: 'bg-amber-500/25 text-amber-300' };

                        return (
                          <div
                            key={country.id}
                            className={`px-2.5 py-2 rounded-lg border text-[11px] flex flex-col gap-1.5 transition ${
                              liveStatus === 'ally'
                                ? 'bg-emerald-950/35 border-emerald-400/35 text-emerald-50'
                                : liveStatus === 'enemy'
                                ? 'bg-rose-950/25 border-rose-400/30 text-slate-100'
                                : liveStatus === 'player'
                                ? 'bg-sky-950/45 border-sky-400/45 text-sky-50'
                                : liveStatus === 'conquered'
                                ? 'bg-amber-950/25 border-amber-400/35 text-amber-100'
                                : 'bg-[#071224] border-slate-500/30 text-slate-200'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  focusHex(country.col, country.row);
                                  setActiveDrawer('none');
                                }}
                                className="flex items-center gap-1.5 min-w-0 flex-1 text-left hover:opacity-90"
                                title={`Centrar cámara en ${country.name}`}
                              >
                                <CountryFlagBadge country={country} className="w-4 h-3" />
                                <div className="min-w-0">
                                  <div className="font-bold truncate leading-tight">{country.name}</div>
                                  <div className="text-[9.5px] text-slate-400 truncate leading-tight">
                                    {country.capital} • {bloc.shortName}
                                  </div>
                                  {terrList.length > 0 && (
                                    <div className="text-[8.5px] text-amber-300/90 truncate leading-tight">
                                      Territorios ({terrList.length}): {terrList.slice(0, 3).join(', ')}
                                      {terrList.length > 3 ? ` +${terrList.length - 3}` : ''}
                                    </div>
                                  )}
                                </div>
                              </button>
                              <span
                                className={`text-[9px] font-black px-1.5 py-0.5 rounded shrink-0 ${badge.cls}`}
                              >
                                {badge.text}
                              </span>
                            </div>

                          {liveStatus === 'neutral' && (
                            <div className="flex items-center gap-1 pt-1 border-t border-slate-600/25">
                              <button
                                type="button"
                                disabled={!canAffordAlly}
                                onClick={() => handleForgeAlliance(country.id)}
                                className={`flex-1 py-1 px-1.5 rounded text-[9.5px] font-black transition tabular-nums ${
                                  canAffordAlly
                                    ? 'bg-emerald-600/85 hover:bg-emerald-500 text-white'
                                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                }`}
                                title="Firmar alianza política (120 Oro): sus tropas lucharán contigo"
                              >
                                Alianza (120G)
                              </button>
                              <button
                                type="button"
                                disabled={!canAct}
                                onClick={() => handleDeclareWar(country.id)}
                                className="flex-1 py-1 px-1.5 rounded text-[9.5px] font-black bg-rose-600/85 hover:bg-rose-500 text-white disabled:opacity-45 transition"
                                title="Declarar la guerra para conquistar este país"
                              >
                                Guerra
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* DRAWER: BATTLE HISTORY (Escaramuzas, Bajas y Eventos por Turno) */}
          {activeDrawer === 'history' && (() => {
            const totalSkirmishes = sim.battleLog.filter(
              (e) => e.kind === 'skirmish' || e.kind === 'airstrike'
            ).length;
            const filteredLog = sim.battleLog.filter((e) => {
              if (historyFilter === 'casualties') return Boolean(e.enemyCasualty || e.playerCasualty);
              if (historyFilter === 'cities') {
                return (
                  e.kind === 'city_capture' ||
                  e.kind === 'city_lost' ||
                  e.kind === 'oil_capture' ||
                  e.kind === 'oil_lost' ||
                  e.kind === 'port_capture' ||
                  e.kind === 'port_lost' ||
                  e.kind === 'nation_capitulation'
                );
              }
              if (historyFilter === 'turn') return e.turn === sim.turn;
              return true;
            });

            // Group chronologically by turn (newest turn first, newest event first within turn)
            const groupedTurns: Array<{
              turn: number;
              entries: WcBattleLogEntry[];
              enemyLosses: number;
              playerLosses: number;
              cityEvents: number;
            }> = [];
            const turnMap = new Map<number, (typeof groupedTurns)[number]>();
            for (let i = filteredLog.length - 1; i >= 0; i--) {
              const entry = filteredLog[i];
              let bucket = turnMap.get(entry.turn);
              if (!bucket) {
                bucket = {
                  turn: entry.turn,
                  entries: [],
                  enemyLosses: 0,
                  playerLosses: 0,
                  cityEvents: 0,
                };
                turnMap.set(entry.turn, bucket);
                groupedTurns.push(bucket);
              }
              bucket.entries.push(entry);
              if (entry.enemyCasualty) bucket.enemyLosses += 1;
              if (entry.playerCasualty) bucket.playerLosses += 1;
              if (
                entry.kind === 'city_capture' ||
                entry.kind === 'city_lost' ||
                entry.kind === 'nation_capitulation'
              ) {
                bucket.cityEvents += 1;
              }
            }

            return (
              <div className="space-y-2.5">
                {/* Cumulative Campaign Combat Telemetry Strip */}
                <div className="grid grid-cols-4 gap-1.5 tabular-nums">
                  <div className="px-2.5 py-1.5 rounded-lg bg-[#071224] border border-sky-300/20">
                    <div className="text-[9.5px] uppercase tracking-wider text-slate-400 font-bold">
                      Escaramuzas
                    </div>
                    <div className="text-sm font-black text-sky-300 flex items-center gap-1">
                      <Swords className="w-3.5 h-3.5" />
                      <span>{totalSkirmishes}</span>
                    </div>
                  </div>
                  <div className="px-2.5 py-1.5 rounded-lg bg-[#071224] border border-emerald-400/25">
                    <div className="text-[9.5px] uppercase tracking-wider text-slate-400 font-bold">
                      Bajas Enemigas
                    </div>
                    <div className="text-sm font-black text-emerald-400 flex items-center gap-1">
                      <Skull className="w-3.5 h-3.5" />
                      <span>{sim.unitsDestroyedThisRun}</span>
                    </div>
                  </div>
                  <div className="px-2.5 py-1.5 rounded-lg bg-[#071224] border border-rose-400/25">
                    <div className="text-[9.5px] uppercase tracking-wider text-slate-400 font-bold">
                      Bajas Propias
                    </div>
                    <div className="text-sm font-black text-rose-400 flex items-center gap-1">
                      <Skull className="w-3.5 h-3.5" />
                      <span>{sim.playerCasualtiesThisRun}</span>
                    </div>
                  </div>
                  <div className="px-2.5 py-1.5 rounded-lg bg-[#071224] border border-amber-400/25">
                    <div className="text-[9.5px] uppercase tracking-wider text-slate-400 font-bold">
                      Conquistas
                    </div>
                    <div className="text-sm font-black text-amber-300 flex items-center gap-1">
                      <Flag className="w-3.5 h-3.5" />
                      <span>{sim.citiesCapturedThisRun}</span>
                    </div>
                  </div>
                </div>

                {/* Filter Bar */}
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        ['all', `Todos (${sim.battleLog.length})`],
                        ['casualties', 'Bajas'],
                        ['cities', 'Ciudades'],
                        ['turn', `Turno ${sim.turn}`],
                      ] as Array<[WcHistoryFilter, string]>
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setHistoryFilter(key)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                          historyFilter === key
                            ? 'bg-sky-600 text-white border-sky-300'
                            : 'bg-[#071224] text-slate-300 border-sky-300/20 hover:border-sky-300/45'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <span className="text-[10px] text-slate-400 hidden sm:inline">
                    Haz clic en un combate para centrar el mapa
                  </span>
                </div>

                {/* Turn-by-Turn Battle Feed */}
                {groupedTurns.length === 0 ? (
                  <div className="py-6 px-4 rounded-xl bg-[#071224]/90 border border-sky-300/15 text-center">
                    <Swords className="w-6 h-6 text-slate-500 mx-auto mb-1.5" />
                    <p className="text-xs font-bold text-slate-300">
                      {sim.battleLog.length === 0
                        ? 'Aún no se han registrado combates en esta campaña.'
                        : 'No hay eventos que coincidan con este filtro.'}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Los enfrentamientos, ataques aéreos, conquistas y bajas de cada turno aparecerán aquí.
                    </p>
                  </div>
                ) : (
                  <div className="max-h-56 overflow-y-auto space-y-2.5 pr-1">
                    {groupedTurns.map((group) => (
                      <div key={group.turn} className="space-y-1.5">
                        {/* Turn Header with Per-Turn Casualty Recap */}
                        <div className="sticky top-0 z-10 flex items-center justify-between px-2.5 py-1 rounded-lg bg-[#0d213d]/95 border border-sky-300/25 text-[10.5px] font-black tabular-nums backdrop-blur-sm">
                          <span className="text-sky-200 flex items-center gap-1.5">
                            <Calendar className="w-3 h-3 text-sky-400" />
                            <span>TURNO {group.turn}</span>
                            <span className="font-semibold text-slate-400">
                              ({group.entries.length}{' '}
                              {group.entries.length === 1 ? 'evento' : 'eventos'})
                            </span>
                          </span>
                          <div className="flex items-center gap-2 text-[10px]">
                            {group.enemyLosses > 0 && (
                              <span className="text-emerald-400">
                                -{group.enemyLosses} enem.
                              </span>
                            )}
                            {group.playerLosses > 0 && (
                              <span className="text-rose-400">
                                -{group.playerLosses} prop.
                              </span>
                            )}
                            {group.cityEvents > 0 && (
                              <span className="text-amber-300">
                                {group.cityEvents} ciudad{group.cityEvents > 1 ? 'es' : ''}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Events within Turn */}
                        {group.entries.map((entry) => {
                          const isPlayerAction = entry.phase === 'player';
                          const isAllyAction = entry.phase === 'ally';
                          const accentBorder =
                            entry.kind === 'weather'
                              ? 'border-l-sky-300 bg-sky-950/30'
                              : entry.kind === 'diplomacy'
                              ? 'border-l-cyan-400 bg-cyan-950/25'
                              : entry.kind === 'nation_capitulation'
                              ? 'border-l-amber-400 bg-amber-950/25'
                              : entry.kind === 'oil_capture'
                              ? 'border-l-orange-400 bg-orange-950/25'
                              : entry.kind === 'oil_lost'
                              ? 'border-l-rose-500 bg-rose-950/30'
                              : entry.kind === 'port_capture'
                              ? 'border-l-cyan-400 bg-cyan-950/25'
                              : entry.kind === 'port_lost'
                              ? 'border-l-rose-500 bg-rose-950/30'
                              : entry.kind === 'city_capture'
                              ? 'border-l-emerald-400 bg-emerald-950/20'
                              : entry.kind === 'city_lost'
                              ? 'border-l-rose-500 bg-rose-950/30'
                              : entry.playerCasualty
                              ? 'border-l-rose-400 bg-[#0b1629]'
                              : isAllyAction
                              ? 'border-l-emerald-400 bg-[#071b1c]'
                              : isPlayerAction
                              ? 'border-l-sky-400 bg-[#081529]'
                              : 'border-l-orange-400 bg-[#121626]';

                          return (
                            <button
                              key={entry.id}
                              type="button"
                              onClick={() => {
                                if (entry.col !== undefined && entry.row !== undefined) {
                                  focusHex(entry.col, entry.row);
                                }
                              }}
                              className={`w-full text-left px-2.5 py-2 rounded-lg border border-sky-300/15 border-l-[3px] hover:border-sky-300/45 transition flex items-start justify-between gap-2 ${accentBorder}`}
                            >
                              <div className="flex items-start gap-2 min-w-0">
                                <div className="mt-0.5 shrink-0">
                                  {entry.kind === 'weather' ? (
                                    <CloudLightning className="w-4 h-4 text-sky-300" />
                                  ) : entry.kind === 'diplomacy' ? (
                                    <Globe className="w-4 h-4 text-cyan-300" />
                                  ) : entry.kind === 'nation_capitulation' ? (
                                    <Trophy className="w-4 h-4 text-amber-400" />
                                  ) : entry.kind === 'oil_capture' ? (
                                    <Droplet className="w-4 h-4 text-orange-400" />
                                  ) : entry.kind === 'oil_lost' ? (
                                    <Droplet className="w-4 h-4 text-rose-400" />
                                  ) : entry.kind === 'port_capture' ? (
                                    <Anchor className="w-4 h-4 text-cyan-300" />
                                  ) : entry.kind === 'port_lost' ? (
                                    <Anchor className="w-4 h-4 text-rose-400" />
                                  ) : entry.kind === 'city_capture' ? (
                                    <Flag className="w-4 h-4 text-emerald-400" />
                                  ) : entry.kind === 'city_lost' ? (
                                    <Flame className="w-4 h-4 text-rose-400" />
                                  ) : entry.kind === 'airstrike' || entry.kind === 'paratrooper' ? (
                                    <Plane className="w-4 h-4 text-amber-300" />
                                  ) : (
                                    <Swords
                                      className={`w-4 h-4 ${
                                        isAllyAction
                                          ? 'text-emerald-300'
                                          : isPlayerAction
                                          ? 'text-sky-300'
                                          : 'text-orange-400'
                                      }`}
                                    />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span
                                      className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${
                                        entry.kind === 'weather'
                                          ? 'bg-sky-500/20 text-sky-200'
                                          : entry.kind === 'diplomacy'
                                          ? 'bg-cyan-500/20 text-cyan-300'
                                          : isAllyAction
                                          ? 'bg-emerald-500/20 text-emerald-300'
                                          : isPlayerAction
                                          ? 'bg-sky-500/20 text-sky-300'
                                          : 'bg-rose-500/20 text-rose-300'
                                      }`}
                                    >
                                      {entry.kind === 'weather'
                                        ? 'Clima'
                                        : entry.kind === 'diplomacy'
                                        ? 'Diplomacia'
                                        : isAllyAction
                                        ? 'Aliado'
                                        : isPlayerAction
                                        ? 'Tú'
                                        : 'Enemigo'}
                                    </span>
                                    <span className="text-xs font-extrabold text-slate-100 truncate">
                                      {entry.title}
                                    </span>
                                    {entry.blitzkrieg && (
                                      <span className="inline-flex items-center gap-0.5 text-[9.5px] font-black px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300">
                                        <Zap className="w-2.5 h-2.5" />
                                        Blitzkrieg
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[10.5px] text-slate-300/90 mt-0.5 leading-snug">
                                    {entry.detail}
                                  </p>
                                </div>
                              </div>

                              <div className="flex flex-col items-end gap-1 shrink-0 tabular-nums">
                                {entry.enemyCasualty && (
                                  <span className="text-[9.5px] font-black px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                                    Baja Enemiga
                                  </span>
                                )}
                                {entry.playerCasualty && (
                                  <span className="text-[9.5px] font-black px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-300 border border-rose-400/35">
                                    Baja Propia
                                  </span>
                                )}
                                {entry.col !== undefined && entry.row !== undefined && (
                                  <span className="text-[9.5px] text-sky-300/75 flex items-center gap-0.5">
                                    <Crosshair className="w-2.5 h-2.5" />
                                    Ir
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* COMPACT FLOATING SELECTED CITY & MONUMENT BAR */}
      {activeDrawer === 'none' &&
        !selectedUnit &&
        !selectedPort &&
        !selectedOilBase &&
        !selectedFort &&
        selectedCity && (() => {
          const monument = getCityMonument(selectedCity);
          const ownerLabel =
            selectedCity.owner === 'player'
              ? 'Tu Ciudad'
              : selectedCity.owner === 'ally'
              ? 'Aliado'
              : selectedCity.owner === 'neutral'
              ? 'Neutral'
              : 'Enemigo';
          const ownerStyle =
            selectedCity.owner === 'player'
              ? 'bg-sky-500/20 text-sky-200 border-sky-400/40'
              : selectedCity.owner === 'ally'
              ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
              : selectedCity.owner === 'neutral'
              ? 'bg-slate-500/20 text-slate-300 border-slate-400/40'
              : 'bg-rose-500/20 text-rose-200 border-rose-400/40';
          return (
            <div className="pointer-events-auto absolute bottom-[78px] left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-[#091529]/96 border border-amber-400/45 shadow-xl text-xs tabular-nums max-w-[94vw]">
              <div className="flex items-center gap-1.5">
                <Flag className="w-3.5 h-3.5 text-amber-300" />
                <strong className="text-slate-50">
                  {selectedCity.name}
                  {selectedCity.countryName ? ` (${selectedCity.countryName})` : ''}
                </strong>
                <span className="text-amber-300 font-bold text-[10.5px]">
                  {'★'.repeat(selectedCity.level)}
                </span>
                <span className={`text-[10px] font-black px-1.5 py-0.5 rounded border ${ownerStyle}`}>
                  {ownerLabel}
                </span>
              </div>

              {monument && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/45 text-amber-200 font-bold text-[11px]">
                  <Landmark className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>{monument.name}</span>
                </span>
              )}

              <span className="text-emerald-300 font-bold">
                HP {selectedCity.hp}/{selectedCity.maxHp}
              </span>
              <span className="text-[11px] text-slate-300">
                +{selectedCity.goldPerTurn}G +{selectedCity.industryPerTurn}I +{selectedCity.techPerTurn}T
              </span>

              {selectedCity.owner === 'player' && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveDrawer('recruit')}
                    className="px-2.5 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-[11px] transition shadow"
                  >
                    Producir aquí
                  </button>
                  {selectedCity.hasAirfield && (
                    <button
                      type="button"
                      onClick={() => setActiveDrawer('air')}
                      className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/45 text-amber-200 font-bold text-[11px] flex items-center gap-1 transition"
                    >
                      <Plane className="w-3 h-3" />
                      <span>Aeródromo</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })()}

      {/* COMPACT FLOATING SELECTED PORT NAVAL SHIPYARD BAR */}
      {activeDrawer === 'none' && !selectedUnit && selectedPort && (() => {
        const portFree =
          !sim.units.some(
            (u) => u.hp > 0 && u.col === selectedPort.col && u.row === selectedPort.row
          ) ||
          getHexNeighbors(
            selectedPort.col,
            selectedPort.row,
            sim.campaign.cols,
            sim.campaign.rows
          ).some(
            (n) =>
              sim.tiles[n.row][n.col].terrain === 'ocean' &&
              !sim.units.some((u) => u.hp > 0 && u.col === n.col && u.row === n.row)
          );
        const canUpgradePort = Boolean(
          selectedPort.owner === 'player' &&
            selectedPort.level < 2 &&
            sim.phase === 'player' &&
            sim.playerRes.gold >= 150 &&
            sim.playerRes.industry >= 60
        );
        return (
          <div className="absolute bottom-[78px] left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-[#07182d]/96 border border-cyan-400/55 shadow-xl text-xs tabular-nums max-w-[94vw]">
            <div className="flex items-center gap-1.5">
              <Anchor className="w-4 h-4 text-cyan-300" />
              <strong className="text-slate-50">{selectedPort.name}</strong>
              <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-200 border border-cyan-400/35">
                Nv.{selectedPort.level}
              </span>
            </div>

            {selectedPort.owner === 'player' ? (
              <div className="flex items-center gap-1.5 overflow-x-auto max-w-[78vw] py-0.5">
                {WC_UNIT_BRANCH_LEVELS.naval.map((ut) => {
                  const d = WC_UNITS[ut];
                  const costs = getUnitRecruitCosts(ut, playerBonuses);
                  const affordable =
                    sim.phase === 'player' &&
                    sim.playerRes.gold >= costs.gold &&
                    sim.playerRes.oil >= costs.oil &&
                    sim.playerRes.industry >= costs.industry &&
                    sim.playerRes.tech >= costs.tech;
                  const enabled = affordable && portFree;
                  return (
                    <button
                      key={ut}
                      type="button"
                      disabled={!enabled}
                      onClick={() => handleRecruitNavalUnit(selectedPort.id, ut)}
                      title={d.description}
                      className={`px-2 py-1.5 rounded-lg border text-[10.5px] font-bold flex items-center gap-1.5 shrink-0 transition ${
                        enabled
                          ? 'bg-cyan-900/90 hover:bg-cyan-800 border-cyan-300/65 text-cyan-50 shadow'
                          : 'bg-slate-900 border-slate-700 text-slate-500 cursor-not-allowed opacity-65'
                      }`}
                    >
                      <UnitMiniatureIcon type={ut} className="w-8 h-5" />
                      <div className="flex flex-col items-start leading-tight">
                        <span className="flex items-center gap-1">
                          <span className="px-1 py-0.2 rounded bg-cyan-950 text-cyan-200 border border-cyan-400/40 text-[9px] font-black">
                            Nv.{d.level}
                          </span>
                          <span>{d.shortName}</span>
                        </span>
                        <span className="text-[9.5px] opacity-90">
                          {costs.gold}G {costs.industry}I{' '}
                          <span className="text-orange-300">{costs.oil}P</span>
                          {costs.tech > 0 ? <span className="text-cyan-300"> {costs.tech}T</span> : null}
                        </span>
                      </div>
                    </button>
                  );
                })}

                {selectedPort.level < 2 ? (
                  <button
                    type="button"
                    disabled={!canUpgradePort}
                    onClick={() => handleUpgradePort(selectedPort.id)}
                    className={`px-2 py-1 rounded-lg text-[10.5px] font-black flex items-center gap-1 shrink-0 transition ${
                      canUpgradePort
                        ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                    title="Ampliar astillero a Nivel 2: los nuevos buques zarpan con +25 HP extra"
                  >
                    <ArrowUpCircle className="w-3.5 h-3.5" />
                    <span>Nv.2 (150G 60I)</span>
                  </button>
                ) : (
                  <span className="text-[10px] font-bold text-amber-300 px-1 shrink-0">★ +25 HP</span>
                )}
              </div>
            ) : selectedPort.owner === 'ally' ? (
              <span className="text-[10.5px] font-bold text-emerald-300">Puerto Naval aliado</span>
            ) : (
              <span className="text-[10.5px] font-bold text-amber-300">
                Mueve un buque o tropa costera aquí para capturarlo
              </span>
            )}
          </div>
        );
      })()}

      {/* COMPACT FLOATING SELECTED OIL BASE INTEL & UPGRADE BAR */}
      {activeDrawer === 'none' && !selectedUnit && selectedOilBase && (() => {
        const upSpec =
          selectedOilBase.owner === 'player'
            ? getOilBaseUpgradeSpec(selectedOilBase.level)
            : null;
        const canUpgrade = Boolean(
          upSpec &&
            sim.phase === 'player' &&
            sim.playerRes.gold >= upSpec.costGold &&
            sim.playerRes.industry >= upSpec.costInd
        );
        const effYield = Math.round(
          selectedOilBase.oilPerTurn *
            (selectedOilBase.owner === 'player' ? playerBonuses.oilIncomeMult : 1)
        );
        return (
          <div className="absolute bottom-[78px] left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#0b1528]/96 border border-orange-400/50 shadow-xl text-xs tabular-nums">
            <div className="flex items-center gap-1.5">
              <Droplet className="w-4 h-4 text-orange-400" />
              <strong className="text-slate-50">{selectedOilBase.name}</strong>
              <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-300 border border-orange-400/35">
                Nv.{selectedOilBase.level}
              </span>
            </div>
            <span className="text-orange-300 font-black">+{effYield} Petróleo/t</span>
            {selectedOilBase.owner === 'player' ? (
              upSpec ? (
                <button
                  type="button"
                  disabled={!canUpgrade}
                  onClick={() => handleUpgradeOilBase(selectedOilBase.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1.5 transition ${
                    canUpgrade
                      ? 'bg-orange-500 hover:bg-orange-400 text-slate-950 shadow'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                  title={`Mejorar a Nivel ${upSpec.nextLevel} (+${upSpec.nextOilPerTurn} Petróleo/turno base)`}
                >
                  <ArrowUpCircle className="w-3.5 h-3.5" />
                  <span>
                    Mejorar Nv.{upSpec.nextLevel} ({upSpec.costGold}G • {upSpec.costInd}I → +
                    {upSpec.nextOilPerTurn}P/t)
                  </span>
                </button>
              ) : (
                <span className="text-[10.5px] font-bold text-amber-300">★ Refinería al Máximo</span>
              )
            ) : selectedOilBase.owner === 'ally' ? (
              <span className="text-[10.5px] font-bold text-emerald-300">Base petrolera aliada</span>
            ) : (
              <span className="text-[10.5px] font-bold text-amber-300">
                Mueve una tropa terrestre aquí para capturarla
              </span>
            )}
          </div>
        );
      })()}

      {/* COMPACT FLOATING SELECTED UNIT INTEL PILL (With Large WW2 Commander Portrait Above Vehicle, Level 1-5 Promotion & Active Skill Button!) */}
      {activeDrawer === 'none' && selectedUnit && selectedUnit.owner === 'player' && (() => {
        const curDef = WC_UNITS[selectedUnit.type];
        const nextType = getNextLevelUnitType(selectedUnit.type);
        const nextDef = nextType ? WC_UNITS[nextType] : null;
        const curCosts = getUnitRecruitCosts(selectedUnit.type, playerBonuses);
        const nextCosts = nextType ? getUnitRecruitCosts(nextType, playerBonuses) : null;
        const upgGold = nextCosts ? Math.max(20, nextCosts.gold - Math.round(curCosts.gold * 0.72)) : 0;
        const upgInd = nextCosts ? Math.max(5, nextCosts.industry - Math.round(curCosts.industry * 0.72)) : 0;
        const upgOil = nextCosts ? Math.max(0, nextCosts.oil - Math.round(curCosts.oil * 0.72)) : 0;
        const upgTech = nextCosts ? Math.max(0, nextCosts.tech - curCosts.tech) : 0;
        const canPromote = Boolean(
          nextDef &&
            sim.phase === 'player' &&
            sim.playerRes.gold >= upgGold &&
            sim.playerRes.industry >= upgInd &&
            sim.playerRes.oil >= upgOil &&
            sim.playerRes.tech >= upgTech
        );

        return (
          <div className="pointer-events-auto absolute bottom-[78px] left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#091529]/96 border border-sky-300/40 shadow-xl text-xs tabular-nums max-w-[94vw]">
            {/* Commander WW2 Portrait Stacked Directly ABOVE the Vehicle Icon */}
            <div className="flex flex-col items-center shrink-0">
              {selectedUnit.generalId && (
                <>
                  <CommanderPortraitSvg
                    generalId={selectedUnit.generalId}
                    accentHex={WC_GENERALS[selectedUnit.generalId].accentHex}
                    roundedFull
                    className="w-12 h-12 -mt-7 z-10 shadow-xl"
                  />
                  <div
                    className="w-2.5 h-1.5 -mt-0.5 z-10"
                    style={{
                      clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                      backgroundColor: WC_GENERALS[selectedUnit.generalId].accentHex,
                    }}
                  />
                </>
              )}
              <UnitMiniatureIcon type={selectedUnit.type} className="w-9 h-6" />
            </div>

            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-black border ${
                curDef.level >= 5
                  ? 'bg-fuchsia-950/90 text-fuchsia-200 border-fuchsia-400/50'
                  : curDef.level >= 3
                  ? 'bg-amber-950/90 text-amber-200 border-amber-400/50'
                  : 'bg-sky-950/90 text-sky-200 border-sky-400/45'
              }`}
            >
              Nv.{curDef.level}/5
            </span>
            <strong className="text-slate-50">{curDef.name}</strong>
            {selectedUnit.generalId ? (
              <span className="text-amber-300 font-bold flex items-center gap-1">
                <span>★ {WC_GENERALS[selectedUnit.generalId].name}</span>
                <span className="hidden md:inline text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                  {WC_GENERALS[selectedUnit.generalId].passiveTag}
                </span>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setActiveDrawer('generals')}
                className="px-2 py-0.5 rounded-md bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/40 text-amber-200 text-[10.5px] font-bold transition"
              >
                + Comandante
              </button>
            )}
            <span className="text-emerald-400 font-bold">
              HP {selectedUnit.hp}/{selectedUnit.maxHp}
            </span>
            <span className="text-slate-300">
              ATQ{' '}
              {Math.round(
                getUnitEffectiveAttack(
                  selectedUnit,
                  playerBonuses,
                  sim.units,
                  sim.fortifications,
                  sim.weather
                )
              )}
            </span>
            <span className="text-slate-300">
              MOV{' '}
              {getUnitEffectiveMove(
                selectedUnit,
                playerBonuses,
                curDef.domain === 'land' &&
                  sim.tiles[selectedUnit.row]?.[selectedUnit.col]?.terrain === 'ocean',
                sim.weather
              )}
            </span>
            <span className="text-sky-300 hidden sm:inline">{getUnitRangeCountLabel(selectedUnit)}</span>
            {curDef.domain === 'land' &&
              sim.tiles[selectedUnit.row]?.[selectedUnit.col]?.terrain === 'ocean' && (
                <span className="text-sky-300 font-bold">⚓ En transporte anfibio</span>
              )}
            {selectedUnit.fortified && (
              <span className="text-cyan-300 font-bold">🛡 Fortificado</span>
            )}
            {nextDef ? (
              <button
                type="button"
                disabled={!canPromote}
                onClick={() => handleUpgradeUnitLevel(selectedUnit.id)}
                title={`Ascender a Nivel ${nextDef.level}: ${nextDef.name} (ATQ ${nextDef.attack}, HP ${nextDef.maxHp})`}
                className={`px-2 py-0.5 rounded-lg text-[10.5px] font-black flex items-center gap-1 transition ${
                  canPromote
                    ? 'bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 text-slate-950 shadow'
                    : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                }`}
              >
                <ArrowUpCircle className="w-3.5 h-3.5" />
                <span>
                  Nv.{nextDef.level} {nextDef.shortName} ({upgGold}G {upgInd}I
                  {upgOil > 0 ? ` ${upgOil}P` : ''}
                  {upgTech > 0 ? ` ${upgTech}T` : ''})
                </span>
              </button>
            ) : (
              <span className="px-1.5 py-0.5 rounded bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-400/40 text-[10px] font-black">
                ★ Nivel Máx (Nv.5)
              </span>
            )}
            {selectedUnit.generalId && (
              <button
                type="button"
                disabled={(selectedUnit.commanderCooldown ?? 0) > 0 || sim.phase !== 'player'}
                onClick={() => handleUseCommanderSkill(selectedUnit.id)}
                title={`${WC_GENERALS[selectedUnit.generalId].activeName}: ${
                  WC_GENERALS[selectedUnit.generalId].activeSummary
                }`}
                className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black transition ${
                  (selectedUnit.commanderCooldown ?? 0) === 0
                    ? 'bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 shadow'
                    : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                }`}
              >
                {(selectedUnit.commanderCooldown ?? 0) === 0
                  ? `⚡ ${WC_GENERALS[selectedUnit.generalId].activeName}`
                  : `${selectedUnit.commanderCooldown}t`}
              </button>
            )}
          </div>
        );
      })()}

      {/* COMPACT FLOATING SELECTED FORTIFICATION INTEL & FIRE CONTROL BAR */}
      {activeDrawer === 'none' && !selectedUnit && selectedFort && (() => {
        const fd = WC_FORTIFICATIONS[selectedFort.type];
        const fortTargets =
          selectedFort.owner === 'player' && !selectedFort.hasAttacked && fd.attack > 0
            ? computeFortAttackableHexes(selectedFort, sim.units, sim.cities, sim.fortifications)
            : new Set<string>();
        return (
          <div className="pointer-events-auto absolute bottom-[78px] left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-[#0a182d]/96 border border-amber-400/55 shadow-xl text-xs tabular-nums max-w-[94vw]">
            <FortificationShowcaseSvg type={selectedFort.type} className="w-12 h-7 shrink-0" />
            <strong className="text-slate-50">{fd.name}</strong>
            <span
              className={`text-[10px] font-black px-1.5 py-0.5 rounded border ${
                selectedFort.owner === 'player'
                  ? 'bg-sky-500/20 text-sky-200 border-sky-400/40'
                  : selectedFort.owner === 'ally'
                  ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                  : 'bg-rose-500/20 text-rose-200 border-rose-400/40'
              }`}
            >
              {selectedFort.owner === 'player'
                ? 'Propia'
                : selectedFort.owner === 'ally'
                ? 'Aliada'
                : 'Enemiga'}
            </span>
            {selectedFort.type !== 'landmine' && (
              <span className="text-emerald-400 font-bold">
                HP {selectedFort.hp}/{selectedFort.maxHp}
              </span>
            )}
            {fd.attack > 0 && (
              <span className="text-amber-300 font-bold">
                ATQ {fd.attack} · ALC {fd.range}
              </span>
            )}
            {fd.garrisonDmgTakenMult < 1 && (
              <span className="text-cyan-300 font-semibold hidden sm:inline">
                🛡 -{Math.round((1 - fd.garrisonDmgTakenMult) * 100)}% Daño
              </span>
            )}
            {(fd.airInterceptRange ?? 0) > 0 && (
              <span className="text-sky-300 font-semibold hidden sm:inline">
                ✈ -{Math.round((1 - (fd.airInterceptDmgMult ?? 1)) * 100)}% Aéreo ({fd.airInterceptRange} hex)
              </span>
            )}
            {(fd.turnRepairHp ?? 0) > 0 && (
              <span className="text-emerald-300 font-semibold hidden sm:inline">
                🔧 +{fd.turnRepairHp} HP/t
              </span>
            )}
            {selectedFort.owner === 'player' && fd.attack > 0 && (
              <span
                className={`text-[10.5px] font-black px-2 py-0.5 rounded ${
                  selectedFort.hasAttacked
                    ? 'bg-slate-800 text-slate-400'
                    : fortTargets.size > 0
                    ? 'bg-rose-500/25 text-rose-200 border border-rose-400/50'
                    : 'bg-amber-500/15 text-amber-200 border border-amber-400/35'
                }`}
              >
                {selectedFort.hasAttacked
                  ? 'Disparó este turno'
                  : fortTargets.size > 0
                  ? `🎯 ${fortTargets.size} objetivo(s) a tiro (clic en retícula roja)`
                  : 'Vigía activa (fuego automático)'}
              </span>
            )}
            {selectedFort.owner === 'player' && (
              <button
                type="button"
                onClick={() => {
                  sim.activeFortBuild = selectedFort.type;
                  bumpUi();
                }}
                className="px-2 py-0.5 rounded-md bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/45 text-amber-200 text-[10.5px] font-bold transition"
              >
                + Construir otra
              </button>
            )}
          </div>
        );
      })()}

      {/* 7. BOTTOM-CENTER 6-BUTTON METALLIC ACTION BAR */}
      <div
        className={
          isCompactWc
            ? 'absolute inset-x-1.5 bottom-[max(0.45rem,env(safe-area-inset-bottom))] z-20 flex items-center justify-between gap-1 overflow-x-auto no-scrollbar'
            : 'absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 sm:gap-2 px-1'
        }
      >
        <button
          type="button"
          disabled={sim.phase !== 'player'}
          onClick={() => handleSelectNextReadyUnit(false)}
          className={`touch-btn ${
            isCompactWc
              ? 'flex-1 min-w-[54px] h-[50px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold'
              : 'w-[70px] sm:w-[86px] h-[58px] rounded-xl flex flex-col items-center justify-center gap-1 text-[10.5px] sm:text-xs font-bold'
          } disabled:opacity-45 ${metallicBtnClass}`}
          title="Seleccionar siguiente unidad lista para mover"
        >
          <Move className={isCompactWc ? 'w-4 h-4 text-sky-200' : 'w-5 h-5 text-sky-200'} />
          <span>Mover</span>
        </button>

        <button
          type="button"
          disabled={sim.phase !== 'player'}
          onClick={() => handleSelectNextReadyUnit(true)}
          className={`touch-btn ${
            isCompactWc
              ? 'flex-1 min-w-[54px] h-[50px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold'
              : 'w-[70px] sm:w-[86px] h-[58px] rounded-xl flex flex-col items-center justify-center gap-1 text-[10.5px] sm:text-xs font-bold'
          } disabled:opacity-45 ${metallicBtnClass}`}
          title="Enfocar unidad aliada con objetivo a tiro"
        >
          <Crosshair className={isCompactWc ? 'w-4 h-4 text-rose-300' : 'w-5 h-5 text-rose-300'} />
          <span>Atacar</span>
        </button>

        <button
          type="button"
          disabled={!canFortify}
          onClick={handleFortifyUnit}
          className={`touch-btn ${
            isCompactWc
              ? 'flex-1 min-w-[54px] h-[50px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold'
              : 'w-[70px] sm:w-[86px] h-[58px] rounded-xl flex flex-col items-center justify-center gap-1 text-[10.5px] sm:text-xs font-bold'
          } disabled:opacity-40 ${metallicBtnClass}`}
          title="Fortificar unidad seleccionada (+25% Defensa hasta el siguiente turno)"
        >
          <Shield className={isCompactWc ? 'w-4 h-4 text-cyan-200' : 'w-5 h-5 text-cyan-200'} />
          <span>{isCompactWc ? 'Fort.' : 'Fortificar'}</span>
        </button>

        <button
          type="button"
          disabled={sim.phase !== 'player'}
          onClick={() => setActiveDrawer(activeDrawer === 'produce' ? 'none' : 'produce')}
          className={`touch-btn ${
            isCompactWc
              ? 'flex-1 min-w-[54px] h-[50px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold'
              : 'w-[70px] sm:w-[86px] h-[58px] rounded-xl flex flex-col items-center justify-center gap-1 text-[10.5px] sm:text-xs font-bold'
          } disabled:opacity-45 ${
            activeDrawer === 'produce'
              ? 'bg-sky-600/95 border border-sky-200 text-white shadow-lg'
              : metallicBtnClass
          }`}
          title="Reclutar tropas, operaciones aéreas y construir fortificaciones (Búnkeres, Minas, Cañones Costeros, Antiaéreos, Fortalezas y Radares)"
        >
          <Factory className={isCompactWc ? 'w-4 h-4 text-amber-300' : 'w-5 h-5 text-amber-300'} />
          <span>{isCompactWc ? 'Prod.' : 'Producir'}</span>
        </button>

        <button
          type="button"
          disabled={!canRepair}
          onClick={handleRepairUnit}
          className={`touch-btn ${
            isCompactWc
              ? 'flex-1 min-w-[54px] h-[50px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold'
              : 'w-[70px] sm:w-[86px] h-[58px] rounded-xl flex flex-col items-center justify-center gap-1 text-[10.5px] sm:text-xs font-bold'
          } disabled:opacity-40 ${metallicBtnClass}`}
          title="Reparar unidad seleccionada (+42 HP en ciudad / +24 HP en campaña)"
        >
          <Wrench className={isCompactWc ? 'w-4 h-4 text-emerald-300' : 'w-5 h-5 text-emerald-300'} />
          <span>{isCompactWc ? 'Rep.' : 'Reparar'}</span>
        </button>

        <button
          type="button"
          disabled={sim.phase !== 'player'}
          onClick={handleEndTurn}
          className={`touch-btn ${
            isCompactWc
              ? 'flex-[1.15] min-w-[60px] h-[50px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-black'
              : 'w-[78px] sm:w-[96px] h-[58px] rounded-xl flex flex-col items-center justify-center gap-1 text-[10.5px] sm:text-xs font-black'
          } disabled:opacity-45 transition shadow-xl ${
            sim.phase === 'player'
              ? 'bg-gradient-to-b from-[#1e4370]/95 to-[#0d2240]/95 hover:from-amber-400 hover:to-amber-500 hover:text-slate-950 border border-sky-200/55 text-white'
              : 'bg-slate-900 border border-slate-700 text-slate-500'
          }`}
          title="Terminar turno y ceder acción al rival"
        >
          <ChevronsRight className={isCompactWc ? 'w-4 h-4' : 'w-5 h-5'} />
          <span>{isCompactWc ? 'Turno' : 'Pasar Turno'}</span>
        </button>
      </div>

      {/* 8. FULL VISUAL TECHNOLOGY DEVELOPMENT TREE MODAL (4 Branches x 3 Tiers) */}
      {activeDrawer === 'tech' && screen === 'PLAYING' && (
        <div className="absolute inset-0 z-40 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4">
          <div className="w-full max-w-5xl max-h-[92%] flex flex-col rounded-2xl bg-gradient-to-b from-[#0d1e38] via-[#081427] to-[#050d1a] border border-sky-300/40 shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-sky-300/20 bg-[#071326]/90">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-cyan-500/20 border border-cyan-400/45 flex items-center justify-center text-cyan-300 shrink-0">
                  <FlaskConical className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm sm:text-base font-black uppercase tracking-wide text-slate-50">
                      Árbol de Desarrollo Tecnológico
                    </h3>
                    <span className="text-[10.5px] font-black px-2 py-0.5 rounded bg-sky-500/20 text-sky-200 border border-sky-400/35 tabular-nums">
                      {sim.campaign.playerNation}: {playerTechCount}/{ALL_TECH_NODE_IDS.length}
                    </span>
                    <span className="text-[10.5px] font-bold px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-400/30 tabular-nums">
                      Rivales: {enemyTechCount}/{ALL_TECH_NODE_IDS.length}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300/85">
                    Desbloquea niveles I → II → III para potenciar tus fuerzas armadas y multiplicar tu producción nacional
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 tabular-nums">
                <div className="px-2.5 py-1.5 rounded-lg bg-[#050d1a] border border-cyan-400/30 text-xs flex items-center gap-1.5">
                  <Settings className="w-3.5 h-3.5 text-cyan-300" />
                  <strong className="text-slate-50">{sim.playerRes.tech}</strong>
                  <span className="text-[10px] text-emerald-400 font-bold">
                    +{playerIncome.tech}/t
                  </span>
                </div>
                <div className="px-2.5 py-1.5 rounded-lg bg-[#050d1a] border border-amber-400/35 text-xs flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5 text-amber-300" />
                  <strong className="text-amber-200">{sim.playerRes.gold}</strong>
                  <span className="text-[10px] text-emerald-400 font-bold">
                    +{playerIncome.gold}/t
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveDrawer('none')}
                  className="p-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-600/50"
                  title="Cerrar Árbol Tecnológico"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Active Empire Tech Modifiers Summary Strip */}
            <div className="px-4 py-2 bg-[#061020] border-b border-sky-300/15 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] tabular-nums">
              <span className="text-sky-300 font-black uppercase tracking-wider flex items-center gap-1 text-[10px]">
                <Sparkles className="w-3 h-3" /> Bonos Activos:
              </span>
              <span className="text-slate-300">
                Oro{' '}
                <strong className={playerBonuses.goldIncomeMult > 1 ? 'text-emerald-400' : 'text-slate-500'}>
                  +{Math.round((playerBonuses.goldIncomeMult - 1) * 100)}%
                </strong>
              </span>
              <span className="text-slate-300">
                Petróleo{' '}
                <strong className={playerBonuses.oilIncomeMult > 1 ? 'text-orange-400' : 'text-slate-500'}>
                  +{Math.round((playerBonuses.oilIncomeMult - 1) * 100)}%
                </strong>
              </span>
              <span className="text-slate-300">
                Industria{' '}
                <strong className={playerBonuses.industryIncomeMult > 1 ? 'text-emerald-400' : 'text-slate-500'}>
                  +{Math.round((playerBonuses.industryIncomeMult - 1) * 100)}%
                </strong>
              </span>
              <span className="text-slate-300">
                Tecnología{' '}
                <strong className={playerBonuses.techIncomeMult > 1 ? 'text-cyan-300' : 'text-slate-500'}>
                  +{Math.round((playerBonuses.techIncomeMult - 1) * 100)}%
                </strong>
              </span>
              <span className="text-slate-300">
                Blindados{' '}
                <strong className={playerBonuses.armorAtkMult > 1 ? 'text-amber-300' : 'text-slate-500'}>
                  +{Math.round((playerBonuses.armorAtkMult - 1) * 100)}%
                  {playerBonuses.armorMoveBonus > 0 ? ` • +${playerBonuses.armorMoveBonus} MOV` : ''}
                </strong>
              </span>
              <span className="text-slate-300">
                Artillería/Naval{' '}
                <strong className={playerBonuses.navalAtkMult > 1 ? 'text-rose-300' : 'text-slate-500'}>
                  +{Math.round((playerBonuses.navalAtkMult - 1) * 100)}%
                </strong>
              </span>
              {playerBonuses.recruitCostMult < 1 && (
                <span className="text-emerald-300 font-bold">Reclutamiento -12%</span>
              )}
              {playerBonuses.autoHealPerTurn > 0 && (
                <span className="text-cyan-300 font-bold">Auto-curación +{playerBonuses.autoHealPerTurn}/t</span>
              )}
            </div>

            {/* 4 Interconnected Tech Tree Branches */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
              {WC_TECH_BRANCHES.map((branch) => {
                const branchDone = branch.nodes.filter((id) => sim.playerTech[id]).length;
                const renderBranchIcon = (id: WcTechBranchId) => {
                  if (id === 'army') return <Shield className="w-4 h-4" />;
                  if (id === 'firepower') return <Flame className="w-4 h-4" />;
                  if (id === 'economy') return <Coins className="w-4 h-4" />;
                  return <HeartPulse className="w-4 h-4" />;
                };

                return (
                  <div
                    key={branch.id}
                    className={`rounded-xl border ${branch.accentBorder} bg-[#071325]/95 p-3`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                      {/* Branch Header Column */}
                      <div className="lg:w-48 shrink-0 flex lg:flex-col items-center lg:items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div
                            className={`w-8 h-8 rounded-lg ${branch.accentBg} border ${branch.accentBorder} ${branch.accentText} flex items-center justify-center shrink-0`}
                          >
                            {renderBranchIcon(branch.id)}
                          </div>
                          <div>
                            <div className={`text-xs font-black leading-tight ${branch.accentText}`}>
                              {branch.title}
                            </div>
                            <div className="text-[10px] text-slate-400 leading-tight mt-0.5">
                              {branch.subtitle}
                            </div>
                          </div>
                        </div>
                        <span className="text-[10px] font-black px-2 py-0.5 rounded bg-slate-900/90 border border-slate-700 text-slate-200 tabular-nums">
                          {branchDone} / 3 Niveles
                        </span>
                      </div>

                      {/* Tier I -> Tier II -> Tier III Connected Nodes */}
                      <div className="flex-1 grid grid-cols-1 md:grid-cols-[1fr_auto_1fr_auto_1fr] items-stretch gap-2">
                        {branch.nodes.map((nodeId, idx) => {
                          const node = WC_TECH_NODES[nodeId];
                          const researched = sim.playerTech[nodeId];
                          const prereqMet = !node.requires || sim.playerTech[node.requires];
                          const affordable =
                            sim.playerRes.tech >= node.costTech &&
                            sim.playerRes.gold >= node.costGold;
                          const canResearch =
                            sim.phase === 'player' && !researched && prereqMet && affordable;
                          const prevNodeUnlocked = idx > 0 && sim.playerTech[branch.nodes[idx - 1]];

                          return (
                            <React.Fragment key={nodeId}>
                              {idx > 0 && (
                                <div className="hidden md:flex items-center justify-center px-0.5">
                                  <div
                                    className={`w-6 h-0.5 rounded-full transition ${
                                      prevNodeUnlocked ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-slate-700'
                                    }`}
                                  />
                                  <ChevronRight
                                    className={`w-4 h-4 -ml-1.5 ${
                                      prevNodeUnlocked ? 'text-emerald-400' : 'text-slate-600'
                                    }`}
                                  />
                                </div>
                              )}

                              <div
                                className={`rounded-xl border p-2.5 flex flex-col justify-between gap-2 transition ${
                                  researched
                                    ? 'bg-emerald-950/45 border-emerald-400/60 shadow-inner'
                                    : canResearch
                                    ? 'bg-[#0e2240] border-amber-400/70 shadow-lg'
                                    : prereqMet
                                    ? 'bg-[#09182e] border-sky-300/25'
                                    : 'bg-[#050c19]/80 border-slate-800/90 opacity-75'
                                }`}
                              >
                                <div>
                                  <div className="flex items-center justify-between gap-1 mb-1">
                                    <span className="text-[9.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-950/80 text-slate-300 border border-slate-700/80">
                                      Nivel {node.tier === 1 ? 'I' : node.tier === 2 ? 'II' : 'III'}
                                    </span>
                                    {researched ? (
                                      <span className="text-[10px] font-black text-emerald-300 flex items-center gap-0.5">
                                        <Check className="w-3 h-3" /> Activo
                                      </span>
                                    ) : !prereqMet ? (
                                      <span className="text-[10px] font-bold text-slate-500 flex items-center gap-0.5">
                                        <Lock className="w-3 h-3" /> Bloqueado
                                      </span>
                                    ) : null}
                                  </div>
                                  <div className="text-xs font-extrabold text-slate-50 leading-snug">
                                    {node.name}
                                  </div>
                                  <div className={`text-[10.5px] font-bold mt-0.5 ${branch.accentText}`}>
                                    {node.shortEffect}
                                  </div>
                                  <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                                    {node.description}
                                  </p>
                                </div>

                                <button
                                  type="button"
                                  disabled={!canResearch}
                                  onClick={() => handleResearchTech(nodeId)}
                                  className={`w-full py-1.5 px-2 rounded-lg text-[10.5px] font-black transition tabular-nums flex items-center justify-center gap-1.5 ${
                                    researched
                                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35 cursor-default'
                                      : canResearch
                                      ? 'bg-gradient-to-b from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 shadow'
                                      : 'bg-slate-900/90 text-slate-500 border border-slate-800 cursor-not-allowed'
                                  }`}
                                >
                                  {researched ? (
                                    <>
                                      <Check className="w-3.5 h-3.5" />
                                      <span>Investigado</span>
                                    </>
                                  ) : !prereqMet && node.requires ? (
                                    <span>Req: {WC_TECH_NODES[node.requires].name}</span>
                                  ) : (
                                    <span>
                                      Investigar ({node.costTech} Tec • {node.costGold} Oro)
                                    </span>
                                  )}
                                </button>
                              </div>
                            </React.Fragment>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* IN-GAME QUICK TACTICAL GUIDE MODAL */}
      {showTutorialModal && screen === 'PLAYING' && (
        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm z-40 flex items-center justify-center p-4">
          <div className="bg-[#0b182e] border border-sky-300/40 rounded-2xl max-w-xl w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-sky-300/20 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">
                  Manual de Campo Táctico
                </span>
                <h3 className="text-lg font-black text-slate-50">
                  World Conqueror: Iron Front
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowTutorialModal(false)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#060f1e] border border-sky-300/20">
                <strong className="text-emerald-400 block mb-1">1. Mover y Atacar</strong>
                <p className="text-slate-300">
                  Haz clic en tus unidades (punto verde = listas). Los hexágonos <strong className="text-lime-300">verdes</strong> indican movimiento y los <strong className="text-rose-400">rojos</strong> objetivos de ataque.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#060f1e] border border-sky-300/20">
                <strong className="text-amber-400 block mb-1">2. Capturar Ciudades ★</strong>
                <p className="text-slate-300">
                  Reduce primero la defensa HP de la ciudad enemiga a 0 con blindados, artillería o aviación; luego avanza una tropa para conquistarla.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#060f1e] border border-sky-300/20">
                <strong className="text-orange-400 block mb-1">3. Puertos Navales y Bases Petroleras</strong>
                <p className="text-slate-300">
                  El <strong className="text-orange-300">Petróleo</strong> solo se extrae en <strong className="text-orange-300">Bases Petroleras</strong>, y los barcos ahora se construyen únicamente en <strong className="text-cyan-300">Puertos Navales</strong> costeros (no en ciudades).
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#060f1e] border border-sky-300/20">
                <strong className="text-violet-300 block mb-1">
                  {sim.campaign.isWorldConquest ? '4. Cruzar Océanos y Países' : '4. Desembarcos, Tecnología y Generales'}
                </strong>
                <p className="text-slate-300">
                  {sim.campaign.isWorldConquest
                    ? 'Infantería, tanques y artillería pueden embarcar al océano para invadir otros continentes e islas. Al tomar la última ciudad de un país, toda su nación capitula.'
                    : 'Infantería, tanques y artillería pueden desplazarse por el agua en transporte anfibio. Usa la barra izquierda para investigar tecnologías y asignar generales.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-sky-300/20">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    TutorialModeManager.setEnabled('world_conqueror', false);
                    setShowTutorialModal(false);
                  }}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold"
                >
                  No mostrar al iniciar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowTutorialModal(false);
                    setShowWeatherTutorialModal(true);
                  }}
                  className="px-3 py-2 rounded-lg bg-sky-950/90 hover:bg-sky-900 border border-sky-400/50 text-sky-200 text-xs font-bold flex items-center gap-1.5"
                >
                  <Snowflake className="w-3.5 h-3.5 text-sky-300" />
                  <span>Tutorial Animado de Clima</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowTutorialModal(false);
                    handleDeleteSavedMatch();
                  }}
                  className="px-3 py-2 rounded-lg bg-rose-950/90 hover:bg-rose-900 border border-rose-400/50 text-rose-200 text-xs font-bold flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                  <span>Eliminar Partida Guardada e Iniciar Otra</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowTutorialModal(false)}
                className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase"
              >
                ¡A la Batalla!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CAMPAIGN BRIEFING DIALOGUE MODAL (Predefined Weather + Tactical Challenge + Commander Dialogues) */}
      {showCampaignBriefingModal && screen === 'PLAYING' && !sim.campaign.isWorldConquest && (
        <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md z-40 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-gradient-to-b from-[#0d1f3a] to-[#060f1e] border-2 border-amber-400/60 rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl space-y-4 my-auto">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sky-300/20 pb-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/45">
                    BRIEFING DE OPERACIÓN • {sim.campaign.year}
                  </span>
                  <span
                    className="text-[10px] font-black px-2 py-0.5 rounded border flex items-center gap-1"
                    style={{
                      color: WC_WEATHER[sim.weather].badgeColorHex,
                      borderColor: `${WC_WEATHER[sim.weather].badgeColorHex}66`,
                      backgroundColor: `${WC_WEATHER[sim.weather].badgeColorHex}1f`,
                    }}
                  >
                    {sim.weather === 'blizzard' && <Snowflake className="w-3 h-3" />}
                    {sim.weather === 'storm' && <CloudLightning className="w-3 h-3" />}
                    {sim.weather === 'drought' && <Sun className="w-3 h-3" />}
                    {sim.weather === 'clear' && <Wind className="w-3 h-3" />}
                    <span>Clima Inicial: {WC_WEATHER[sim.weather].name}</span>
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-black text-slate-50 mt-1">
                  {sim.campaign.title}
                </h3>
                <p className="text-xs text-sky-300">{sim.campaign.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowCampaignBriefingModal(false)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tactical Challenge + Weather Alert */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {sim.campaign.tacticalChallenge && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/45 space-y-1">
                  <div className="flex items-center gap-1.5 font-black text-amber-300">
                    <Flag className="w-4 h-4 shrink-0" />
                    <span>{sim.campaign.tacticalChallenge.title}</span>
                  </div>
                  <p className="text-slate-200 leading-relaxed">
                    {sim.campaign.tacticalChallenge.description}
                  </p>
                </div>
              )}
              <div
                className="p-3 rounded-xl border space-y-1"
                style={{
                  backgroundColor: `${WC_WEATHER[sim.weather].badgeColorHex}14`,
                  borderColor: `${WC_WEATHER[sim.weather].badgeColorHex}4d`,
                }}
              >
                <div
                  className="flex items-center justify-between gap-2 font-black"
                  style={{ color: WC_WEATHER[sim.weather].badgeColorHex }}
                >
                  <span className="flex items-center gap-1.5">
                    {sim.weather === 'blizzard' && <Snowflake className="w-4 h-4" />}
                    {sim.weather === 'storm' && <CloudLightning className="w-4 h-4" />}
                    {sim.weather === 'drought' && <Sun className="w-4 h-4" />}
                    {sim.weather === 'clear' && <Wind className="w-4 h-4" />}
                    <span>Clima: {WC_WEATHER[sim.weather].name}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowWeatherTutorialModal(true)}
                    className="text-[10px] underline text-sky-200 hover:text-white"
                  >
                    Ver animación
                  </button>
                </div>
                <p className="text-slate-200 leading-relaxed">
                  {WC_WEATHER[sim.weather].summary}
                </p>
              </div>
            </div>

            {/* Briefing Dialogues */}
            {sim.campaign.briefingDialog && sim.campaign.briefingDialog.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-sky-300">
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Transmisión del Estado Mayor</span>
                </div>
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {sim.campaign.briefingDialog.map((line, idx) => (
                    <div
                      key={`brief-${idx}`}
                      className="flex items-start gap-3 p-3 rounded-xl bg-[#050d1a]/95 border border-sky-300/20"
                    >
                      {line.generalId ? (
                        <CommanderPortraitSvg
                          generalId={line.generalId}
                          accentHex={WC_GENERALS[line.generalId].accentHex}
                          className="w-11 h-11 shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-xl bg-sky-900/60 border border-sky-400/40 flex items-center justify-center shrink-0">
                          <MessageSquare className="w-5 h-5 text-sky-300" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <strong className="text-xs font-black text-amber-300">
                            {line.speaker}
                          </strong>
                          <span className="text-[10px] text-slate-400 font-semibold">
                            • {line.role}
                          </span>
                        </div>
                        <p className="text-xs text-slate-200 leading-relaxed mt-1">
                          “{line.text}”
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-sky-300/20">
              <button
                type="button"
                onClick={() => setShowWeatherTutorialModal(true)}
                className="px-3.5 py-2 rounded-xl bg-[#0c1b33] hover:bg-[#13294b] border border-cyan-400/45 text-cyan-200 text-xs font-bold flex items-center gap-1.5"
              >
                <Snowflake className="w-4 h-4 text-sky-300" />
                <span>Tutorial de Clima Animado</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCampaignBriefingModal(false)}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-b from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider shadow-lg"
              >
                ¡Comenzar Operación!
              </button>
            </div>
          </div>
        </div>
      )}

      <WorldConquerorWeatherTutorialModal
        isOpen={showWeatherTutorialModal}
        onClose={() => setShowWeatherTutorialModal(false)}
        initialWeather={sim.weather}
      />

      <WorldConquerorGeneralStatsPanel
        isOpen={showGeneralStatsPanel}
        onClose={() => setShowGeneralStatsPanel(false)}
        record={record}
      />

      {/* IN-GAME PROTECTED SAVED MATCH MODAL WHEN ATTEMPTING TO SWITCH ERA OR START ANOTHER MATCH */}
      {blockedNewMatchAttempt && screen === 'PLAYING' && (
        <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0b182e] border-2 border-amber-400/70 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-400/60 flex items-center justify-center text-amber-300 shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                  Partida Guardada Protegida
                </span>
                <h3 className="text-base font-black text-slate-50">
                  ¿Eliminar tu partida actual para iniciar otra?
                </h3>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Tu partida actual (<strong className="text-emerald-300">{sim.campaign.title} — Turno {sim.turn}</strong>) está guardada y protegida para que nunca se pierda al salir del juego. Para iniciar <strong className="text-amber-300">{blockedNewMatchAttempt.label}</strong>, debes confirmar eliminar la partida guardada actual.
            </p>

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setBlockedNewMatchAttempt(null);
                  setConfirmDeleteSavedMatch(false);
                }}
                className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black"
              >
                Mantener Mi Partida Actual
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = blockedNewMatchAttempt;
                  handleDeleteSavedMatch();
                  startCampaign(
                    next.campaignId,
                    next.difficulty,
                    next.worldCountryId,
                    next.eraYear,
                    true
                  );
                }}
                className="flex-1 py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Eliminar e Iniciar Nueva</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY / DEFEAT OVERLAY */}
      {(screen === 'VICTORY' || screen === 'DEFEAT') && (
        <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm z-40 flex items-center justify-center p-4 overflow-y-auto">
          {screen === 'VICTORY' && newlyUnlockedGenerals.length > 0 && (
            <ConfettiBurstCanvas
              active
              burstKey={confettiBurstKey}
              intensity={
                newlyUnlockedGenerals.some((gid) => WC_GENERALS[gid].stars === 5)
                  ? 'epic'
                  : 'standard'
              }
            />
          )}
          <div
            className={`relative z-10 bg-[#0b182e] rounded-2xl max-w-md w-full p-6 text-center shadow-2xl space-y-4 my-auto border ${
              screen === 'VICTORY' && newlyUnlockedGenerals.length > 0
                ? 'border-amber-400/70 shadow-amber-950/50 wc-celebration-modal-in'
                : 'border-sky-300/40'
            }`}
          >
            <div className="flex justify-center">
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center border ${
                  screen === 'VICTORY'
                    ? 'bg-amber-500/20 border-amber-400/50 text-amber-400'
                    : 'bg-rose-500/20 border-rose-400/50 text-rose-400'
                }`}
              >
                <Trophy className="w-7 h-7" />
              </div>
            </div>

            <div>
              <h3 className="text-2xl font-black uppercase tracking-tight text-slate-50">
                {screen === 'VICTORY' ? '¡Victoria Estratégica!' : 'Campaña Fallida'}
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                {screen === 'VICTORY'
                  ? `Has conquistado ${sim.campaign.title} en ${sim.turn} turnos.`
                  : 'Se agotó el límite de turnos o cayeron todas tus posiciones estratégicas.'}
              </p>
            </div>

            {screen === 'VICTORY' && (
              <div className="flex items-center justify-center gap-2 py-1">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    style={{ animationDelay: `${s * 95}ms` }}
                    className={`w-8 h-8 ${
                      s <= earnedStars
                        ? 'text-amber-400 fill-amber-400 wc-star-pop'
                        : 'text-slate-700'
                    }`}
                  />
                ))}
              </div>
            )}

            {screen === 'VICTORY' && newlyUnlockedGenerals.length > 0 && (
              <GeneralUnlockShowcase
                generalIds={newlyUnlockedGenerals}
                onReplayConfetti={() => setConfettiBurstKey((k) => k + 1)}
              />
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs tabular-nums">
              <div className="p-2.5 rounded-lg bg-[#060f1e] border border-sky-300/20">
                <span className="text-slate-400 block text-[10px]">Turnos</span>
                <strong className="text-slate-100">{sim.turn}</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-[#060f1e] border border-sky-300/20">
                <span className="text-slate-400 block text-[10px]">Ciudades</span>
                <strong className="text-amber-300">{sim.citiesCapturedThisRun}</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-[#060f1e] border border-sky-300/20">
                <span className="text-slate-400 block text-[10px]">Bajas Enemigas</span>
                <strong className="text-emerald-400">{sim.unitsDestroyedThisRun}</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-[#060f1e] border border-amber-400/40">
                <span className="text-slate-400 block text-[10px]">Divisa Ganada</span>
                <strong className="text-amber-300 inline-flex items-center gap-1 justify-center">
                  <WcCurrencyMedalIcon className="w-3.5 h-3.5" />
                  +{earnedMedalsThisMatch}
                </strong>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <button
                type="button"
                onClick={handleDeleteSavedMatch}
                className="flex-1 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
              >
                Eliminar y ElegirOtra
              </button>
              <button
                type="button"
                onClick={() =>
                  startCampaign(
                    sim.campaign.id,
                    sim.difficulty,
                    sim.campaign.playerCountryId,
                    sim.campaign.worldEraYear as WcHistoricalYear | undefined,
                    true
                  )
                }
                className="flex-1 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold"
              >
                Reintentar Nueva
              </button>
              {screen === 'VICTORY' && (
                <button
                  type="button"
                  onClick={() =>
                    startCampaign(
                      WC_CAMPAIGNS[nextCampaignIdx].id,
                      sim.difficulty,
                      undefined,
                      undefined,
                      true
                    )
                  }
                  className="flex-1 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black"
                >
                  Siguiente ▶
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
