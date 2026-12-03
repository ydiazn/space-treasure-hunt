import React, { useMemo, useState } from 'react';
import {
  ArrowDownWideNarrow,
  Award,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  LayoutGrid,
  Lock,
  Shield,
  Star,
  Swords,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  WC_CAMPAIGNS,
  WC_GENERALS,
  WC_GENERAL_UNLOCK_RULES,
  WC_STARTING_MEDALS,
  getGeneralPurchasePrice,
  getGeneralUnlockLabel,
  getUnlockedGenerals,
  type WcCampaignRecord,
  type WcGeneralDef,
  type WcGeneralId,
  type WcGeneralSpecialty,
  type WcTheaterRegion,
} from '../game/worldConqueror/worldConquerorData';
import { CommanderPortraitSvg, WcCurrencyMedalIcon } from './WorldConquerorUnitArt';

type StarFilter = 'all' | '5' | '4' | '3' | '2' | '1' | '1-3';
type StatusFilter = 'all' | 'unlocked' | 'locked';
type PanelView = 'leaderboard' | 'catalog';
type LeaderboardSortKey = 'efficacy' | 'atk' | 'hp' | 'value' | 'stars';

interface WorldConquerorGeneralStatsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  record: WcCampaignRecord;
  onSelectTheaterRegion?: (region: WcTheaterRegion) => void;
  onBuyGeneral?: (generalId: WcGeneralId) => void;
}

interface GeneralMetrics {
  id: WcGeneralId;
  def: WcGeneralDef;
  unlocked: boolean;
  atkPct: number;
  hpBonus: number;
  moveBonus: number;
  rangeBonus: number;
  offenseScore: number;
  defenseScore: number;
  efficacy: number;
  valuePerGold: number;
  globalRank: number;
  gapVs5StarPct: number;
}

const SPECIALTY_LABELS: Record<WcGeneralSpecialty, string> = {
  infantry: 'Infantería',
  armor: 'Tanques',
  artillery: 'Artillería',
  naval: 'Naval',
  all: 'Universal',
};

const SPECIALTY_TEXT_CLASSES: Record<WcGeneralSpecialty, string> = {
  infantry: 'text-emerald-300',
  armor: 'text-amber-300',
  artillery: 'text-rose-300',
  naval: 'text-cyan-300',
  all: 'text-sky-200',
};

function getGeneralTheaterRegion(gid: WcGeneralId): WcTheaterRegion | undefined {
  const rule = WC_GENERAL_UNLOCK_RULES[gid];
  if (!rule) return undefined;
  if (rule.kind === 'theater_region') return rule.theaterRegion;
  if (rule.kind === 'campaign' && rule.campaignId) {
    return WC_CAMPAIGNS.find((c) => c.id === rule.campaignId)?.theaterRegion;
  }
  return undefined;
}

function computeRawMetrics(g: WcGeneralDef): {
  atkPct: number;
  offenseScore: number;
  defenseScore: number;
  efficacy: number;
  valuePerGold: number;
} {
  const atkPct = Math.round(g.atkBonus * 100);
  const offenseRaw =
    atkPct * 1.45 +
    (g.grantsBlitzkrieg ? 8 : 0) +
    (g.suppressesCounterattack ? 6 : 0) +
    (g.rangeBonus ? g.rangeBonus * 6 : 0) +
    (g.antiArmorBonus ? (g.antiArmorBonus - 1) * 24 : 0) +
    (g.antiInfantryBonus ? (g.antiInfantryBonus - 1) * 24 : 0) +
    (g.cityBombardBonus ? (g.cityBombardBonus - 1) * 20 : 0) +
    (g.extraSplashRatio ? g.extraSplashRatio * 22 : 0) +
    (g.ignoreWoundedPenalty ? 5 : 0);

  const defenseRaw =
    g.hpBonus * 0.55 +
    (g.selfRegenPerTurn ?? 0) * 0.45 +
    (g.infantryAuraRegen ?? 0) * 0.25 +
    (g.healOnKill ?? 0) * 0.35 +
    (g.dmgTakenMult ? (1 - g.dmgTakenMult) * 32 : 0) +
    (g.counterDmgMult ? (1 - g.counterDmgMult) * 14 : 0) +
    (g.allyAuraDmgTakenMult ? (1 - g.allyAuraDmgTakenMult) * 28 : 0);

  const mobilityRaw =
    g.moveBonus * 5 + (g.rangeBonus ?? 0) * 4 + (g.specialty === 'all' ? 6 : 0);

  const commandRaw = g.stars * 4.5;
  const rawTotal = offenseRaw + defenseRaw + mobilityRaw + commandRaw;
  const efficacy = Math.min(100, Math.round((rawTotal / 142) * 100));
  const valuePerGold = Number(((efficacy / Math.max(1, g.costGold)) * 10).toFixed(1));

  return {
    atkPct,
    offenseScore: Math.round(offenseRaw),
    defenseScore: Math.round(defenseRaw),
    efficacy,
    valuePerGold,
  };
}

export const WorldConquerorGeneralStatsPanel: React.FC<WorldConquerorGeneralStatsPanelProps> = ({
  isOpen,
  onClose,
  record,
  onSelectTheaterRegion,
  onBuyGeneral,
}) => {
  const medalBalance = record.medals ?? WC_STARTING_MEDALS;
  const [activeView, setActiveView] = useState<PanelView>('leaderboard');
  const [starFilter, setStarFilter] = useState<StarFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortKey, setSortKey] = useState<LeaderboardSortKey>('efficacy');

  const allIds = useMemo(() => Object.keys(WC_GENERALS) as WcGeneralId[], []);
  const unlockedSet = useMemo(() => getUnlockedGenerals(record), [record]);

  const rankedGenerals = useMemo<GeneralMetrics[]>(() => {
    const base = allIds.map((id) => {
      const def = WC_GENERALS[id];
      const raw = computeRawMetrics(def);
      return {
        id,
        def,
        unlocked: unlockedSet.has(id),
        atkPct: raw.atkPct,
        hpBonus: def.hpBonus,
        moveBonus: def.moveBonus,
        rangeBonus: def.rangeBonus ?? 0,
        offenseScore: raw.offenseScore,
        defenseScore: raw.defenseScore,
        efficacy: raw.efficacy,
        valuePerGold: raw.valuePerGold,
        globalRank: 0,
        gapVs5StarPct: 0,
      };
    });

    base.sort((a, b) => {
      if (b.efficacy !== a.efficacy) return b.efficacy - a.efficacy;
      if (b.def.stars !== a.def.stars) return b.def.stars - a.def.stars;
      return b.atkPct - a.atkPct;
    });

    const fiveStarEntries = base.filter((m) => m.def.stars === 5);
    const fiveStarAvgEfficacy =
      fiveStarEntries.length > 0
        ? fiveStarEntries.reduce((s, m) => s + m.efficacy, 0) / fiveStarEntries.length
        : 90;

    return base.map((entry, idx) => ({
      ...entry,
      globalRank: idx + 1,
      gapVs5StarPct: Math.round(
        ((entry.efficacy - fiveStarAvgEfficacy) / Math.max(1, fiveStarAvgEfficacy)) * 100
      ),
    }));
  }, [allIds, unlockedSet]);

  const metricsById = useMemo(() => {
    const map = {} as Record<WcGeneralId, GeneralMetrics>;
    for (const m of rankedGenerals) {
      map[m.id] = m;
    }
    return map;
  }, [rankedGenerals]);

  const stats = useMemo(() => {
    const total = rankedGenerals.length;
    const unlockedEntries = rankedGenerals.filter((m) => m.unlocked);
    const unlockedCount = unlockedEntries.length;
    const pct = Math.round((unlockedCount / Math.max(1, total)) * 100);

    const summarizeTier = (entries: GeneralMetrics[]) => {
      const count = entries.length;
      const unlocked = entries.filter((m) => m.unlocked);
      const avgEfficacy =
        count > 0 ? Math.round(entries.reduce((s, m) => s + m.efficacy, 0) / count) : 0;
      const avgAtk =
        count > 0 ? Math.round(entries.reduce((s, m) => s + m.atkPct, 0) / count) : 0;
      const avgHp =
        count > 0 ? Math.round(entries.reduce((s, m) => s + m.hpBonus, 0) / count) : 0;
      const avgValue =
        count > 0
          ? Number((entries.reduce((s, m) => s + m.valuePerGold, 0) / count).toFixed(1))
          : 0;
      const avgCost =
        count > 0 ? Math.round(entries.reduce((s, m) => s + m.def.costGold, 0) / count) : 0;
      const totalPower = entries.reduce((s, m) => s + m.efficacy, 0);
      const unlockedPower = unlocked.reduce((s, m) => s + m.efficacy, 0);
      return {
        total: count,
        unlocked: unlocked.length,
        avgEfficacy,
        avgAtk,
        avgHp,
        avgValue,
        avgCost,
        totalPower,
        unlockedPower,
      };
    };

    const tier5 = summarizeTier(rankedGenerals.filter((m) => m.def.stars === 5));
    const tier4 = summarizeTier(rankedGenerals.filter((m) => m.def.stars === 4));
    const tier13 = summarizeTier(rankedGenerals.filter((m) => m.def.stars <= 3));
    const lowerRank = summarizeTier(rankedGenerals.filter((m) => m.def.stars < 5));

    const totalRosterPower = rankedGenerals.reduce((s, m) => s + m.efficacy, 0);
    const unlockedRosterPower = unlockedEntries.reduce((s, m) => s + m.efficacy, 0);
    const powerProgressPct = Math.round(
      (unlockedRosterPower / Math.max(1, totalRosterPower)) * 100
    );

    const fiveStarAdvantagePct =
      lowerRank.avgEfficacy > 0
        ? Math.round(((tier5.avgEfficacy - lowerRank.avgEfficacy) / lowerRank.avgEfficacy) * 100)
        : 0;
    const fiveStarAtkDelta = tier5.avgAtk - lowerRank.avgAtk;
    const fiveStarHpDelta = tier5.avgHp - lowerRank.avgHp;

    const avgAtk =
      unlockedCount > 0
        ? Math.round(unlockedEntries.reduce((sum, m) => sum + m.atkPct, 0) / unlockedCount)
        : 0;
    const avgHp =
      unlockedCount > 0
        ? Math.round(unlockedEntries.reduce((sum, m) => sum + m.hpBonus, 0) / unlockedCount)
        : 0;

    const specialtyCounts: Record<WcGeneralSpecialty, { unlocked: number; total: number }> = {
      infantry: { unlocked: 0, total: 0 },
      armor: { unlocked: 0, total: 0 },
      artillery: { unlocked: 0, total: 0 },
      naval: { unlocked: 0, total: 0 },
      all: { unlocked: 0, total: 0 },
    };
    for (const m of rankedGenerals) {
      const sp = m.def.specialty;
      specialtyCounts[sp].total += 1;
      if (m.unlocked) {
        specialtyCounts[sp].unlocked += 1;
      }
    }

    const starCounts: Record<1 | 2 | 3 | 4 | 5, { unlocked: number; total: number }> = {
      5: { unlocked: 0, total: 0 },
      4: { unlocked: 0, total: 0 },
      3: { unlocked: 0, total: 0 },
      2: { unlocked: 0, total: 0 },
      1: { unlocked: 0, total: 0 },
    };
    for (const m of rankedGenerals) {
      const st = m.def.stars;
      starCounts[st].total += 1;
      if (m.unlocked) {
        starCounts[st].unlocked += 1;
      }
    }

    return {
      total,
      unlockedCount,
      lockedCount: total - unlockedCount,
      pct,
      tier5,
      tier4,
      tier13,
      lowerRank,
      totalRosterPower,
      unlockedRosterPower,
      powerProgressPct,
      fiveStarAdvantagePct,
      fiveStarAtkDelta,
      fiveStarHpDelta,
      avgAtk,
      avgHp,
      specialtyCounts,
      starCounts,
    };
  }, [rankedGenerals]);

  const filteredGenerals = useMemo(() => {
    const filtered = rankedGenerals.filter((m) => {
      if (starFilter === '1-3') {
        if (m.def.stars > 3) return false;
      } else if (starFilter !== 'all') {
        if (m.def.stars !== Number(starFilter)) return false;
      }
      if (statusFilter === 'unlocked' && !m.unlocked) return false;
      if (statusFilter === 'locked' && m.unlocked) return false;
      return true;
    });

    if (activeView === 'catalog') {
      return [...filtered].sort((a, b) => {
        const ua = a.unlocked ? 1 : 0;
        const ub = b.unlocked ? 1 : 0;
        if (ub !== ua) return ub - ua;
        if (b.def.stars !== a.def.stars) return b.def.stars - a.def.stars;
        return b.efficacy - a.efficacy;
      });
    }

    return [...filtered].sort((a, b) => {
      switch (sortKey) {
        case 'atk':
          if (b.atkPct !== a.atkPct) return b.atkPct - a.atkPct;
          return b.efficacy - a.efficacy;
        case 'hp':
          if (b.hpBonus !== a.hpBonus) return b.hpBonus - a.hpBonus;
          return b.efficacy - a.efficacy;
        case 'value':
          if (b.valuePerGold !== a.valuePerGold) return b.valuePerGold - a.valuePerGold;
          return b.efficacy - a.efficacy;
        case 'stars':
          if (b.def.stars !== a.def.stars) return b.def.stars - a.def.stars;
          return b.efficacy - a.efficacy;
        case 'efficacy':
        default:
          return a.globalRank - b.globalRank;
      }
    });
  }, [rankedGenerals, starFilter, statusFilter, activeView, sortKey]);

  if (!isOpen) return null;

  const starFilterTabs: Array<{ id: StarFilter; label: string; sub?: string }> = [
    { id: 'all', label: `Todas (${stats.total})` },
    { id: '5', label: `5★`, sub: `${stats.starCounts[5].unlocked}/${stats.starCounts[5].total}` },
    { id: '4', label: `4★`, sub: `${stats.starCounts[4].unlocked}/${stats.starCounts[4].total}` },
    { id: '3', label: `3★`, sub: `${stats.starCounts[3].unlocked}/${stats.starCounts[3].total}` },
    { id: '2', label: `2★`, sub: `${stats.starCounts[2].unlocked}/${stats.starCounts[2].total}` },
    { id: '1', label: `1★`, sub: `${stats.starCounts[1].unlocked}/${stats.starCounts[1].total}` },
    { id: '1-3', label: `1–3★`, sub: `${stats.tier13.unlocked}/${stats.tier13.total}` },
  ];

  const sortOptions: Array<{ key: LeaderboardSortKey; label: string }> = [
    { key: 'efficacy', label: 'Eficacia' },
    { key: 'atk', label: 'Ataque' },
    { key: 'hp', label: 'Salud' },
    { key: 'value', label: 'Efic. / Oro' },
    { key: 'stars', label: 'Estrellas' },
  ];

  const tierComparisonRows = [
    {
      id: 'tier5',
      title: 'Élite 5★',
      subtitle: 'Maestría regional',
      accentText: 'text-amber-300',
      barColor: 'bg-amber-400',
      data: stats.tier5,
    },
    {
      id: 'tier4',
      title: 'Alto Mando 4★',
      subtitle: 'Teatros decisivos',
      accentText: 'text-sky-300',
      barColor: 'bg-sky-400',
      data: stats.tier4,
    },
    {
      id: 'tier13',
      title: 'Campaña 1–3★',
      subtitle: 'Teatros tácticos',
      accentText: 'text-emerald-300',
      barColor: 'bg-emerald-400',
      data: stats.tier13,
    },
  ];

  return (
    <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-5">
      <div className="bg-gradient-to-b from-[#0d1f3a] to-[#060f1e] border border-amber-400/40 rounded-2xl max-w-5xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-sky-300/20 bg-[#071326]/95 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-50 truncate">
                Estadísticas de Generales
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Clasificación táctica, comparativa 5★ vs. menor rango y progreso del Alto Mando
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <div className="px-3 py-1.5 rounded-xl bg-[#040b17] border border-amber-400/45 flex items-center gap-1.5 text-xs font-black text-amber-300 tabular-nums">
              <WcCurrencyMedalIcon className="w-4 h-4" />
              <span>{medalBalance.toLocaleString()}</span>
              <span className="text-[10.5px] font-bold text-amber-200/80">Medallas</span>
            </div>
            {/* Primary View Switcher */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#040b17] border border-sky-400/25">
              <button
                type="button"
                onClick={() => setActiveView('leaderboard')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  activeView === 'leaderboard'
                    ? 'bg-amber-400 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-sky-900/40'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Clasificación</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveView('catalog')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  activeView === 'catalog'
                    ? 'bg-amber-400 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-sky-900/40'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Catálogo</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              aria-label="Cerrar panel de estadísticas"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Collection & Filter Strip */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-sky-300/15 bg-[#061122]/90 space-y-3 shrink-0">
          {/* Master Collection & Strategic Power Progress */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 tabular-nums">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                  <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
                  <span>Recolección Total</span>
                </span>
                <span className="text-slate-300 font-semibold">
                  <strong className="text-amber-300">{stats.unlockedCount}</strong>/{stats.total} generales ·{' '}
                  <strong className="text-amber-200">{stats.pct}%</strong>
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-900 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-500"
                  style={{ width: `${stats.pct}%` }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                  <BarChart3 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span>Poder Estratégico Desbloqueado</span>
                </span>
                <span className="text-slate-300 font-semibold">
                  <strong className="text-sky-300">{stats.unlockedRosterPower}</strong>/
                  {stats.totalRosterPower} pts ·{' '}
                  <strong className="text-sky-200">{stats.powerProgressPct}%</strong>
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-900 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-300 transition-all duration-500"
                  style={{ width: `${stats.powerProgressPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Filter Bar: By Stars + By Unlock Status */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#050d1a] border border-sky-400/20 overflow-x-auto max-w-full">
              {starFilterTabs.map((tab) => {
                const active = starFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStarFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition flex items-center gap-1 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                      active
                        ? 'bg-amber-400 text-slate-950 shadow-sm'
                        : 'text-slate-300 hover:text-white hover:bg-sky-900/40'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.sub && (
                      <span
                        className={`text-[10px] font-bold ${
                          active ? 'text-slate-900/75' : 'text-slate-400'
                        }`}
                      >
                        ({tab.sub})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#050d1a] border border-sky-400/20 text-[11px] font-semibold tabular-nums">
              {(
                [
                  ['all', `Todos (${stats.total})`],
                  ['unlocked', `Desbloqueados (${stats.unlockedCount})`],
                  ['locked', `Bloqueados (${stats.lockedCount})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className={`px-2.5 py-1 rounded-lg transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    statusFilter === key
                      ? key === 'unlocked'
                        ? 'bg-emerald-500 text-slate-950 shadow-sm'
                        : key === 'locked'
                        ? 'bg-slate-600 text-white shadow-sm'
                        : 'bg-sky-500 text-slate-950 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Scrollable Content Area */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 min-h-0 space-y-6">
          {activeView === 'leaderboard' ? (
            <>
              {/* 5★ vs Lower Rank Strategic Comparison */}
              <section className="space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-100">
                      Comparativa de Eficacia: Élite 5★ frente a Menor Rango
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Índice basado en bonificación de ataque, salud, movilidad, alcance y habilidades pasivas reales
                    </p>
                  </div>
                  <div className="text-xs font-semibold text-amber-300 tabular-nums">
                    Ventaja media 5★ vs. 1–4★: +{stats.fiveStarAdvantagePct}% eficacia · +{stats.fiveStarAtkDelta}% ATQ · +{stats.fiveStarHpDelta} HP
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 tabular-nums">
                  {tierComparisonRows.map((tier) => {
                    const unlockedPct = Math.round(
                      (tier.data.unlocked / Math.max(1, tier.data.total)) * 100
                    );
                    const deltaVs5 =
                      tier.id === 'tier5'
                        ? 0
                        : Math.round(
                            ((tier.data.avgEfficacy - stats.tier5.avgEfficacy) /
                              Math.max(1, stats.tier5.avgEfficacy)) *
                              100
                          );
                    return (
                      <div
                        key={tier.id}
                        className="p-4 rounded-xl bg-[#07152b]/90 border border-sky-400/20 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className={`text-sm font-bold ${tier.accentText}`}>
                              {tier.title}
                            </div>
                            <div className="text-xs text-slate-400">
                              {tier.subtitle} · {tier.data.unlocked}/{tier.data.total} desbloqueados
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-lg font-bold text-slate-50 leading-none">
                              {tier.data.avgEfficacy}
                              <span className="text-xs font-medium text-slate-400">/100</span>
                            </div>
                            <div className="text-[11px] font-semibold text-slate-400 mt-0.5">
                              {tier.id === 'tier5'
                                ? 'Referencia élite'
                                : `${deltaVs5}% vs. 5★`}
                            </div>
                          </div>
                        </div>

                        {/* Efficacy Comparison Bar */}
                        <div className="space-y-1">
                          <div className="h-2 w-full rounded-full bg-slate-900 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${tier.barColor} transition-all duration-500`}
                              style={{ width: `${tier.data.avgEfficacy}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span>Progreso del rango: {unlockedPct}%</span>
                            <span>
                              {tier.data.unlockedPower}/{tier.data.totalPower} pts
                            </span>
                          </div>
                        </div>

                        {/* Key Real Metrics */}
                        <div className="pt-2 border-t border-sky-300/15 flex items-center justify-between text-xs text-slate-300">
                          <span>
                            ATQ <strong className="text-amber-300">+{tier.data.avgAtk}%</strong>
                          </span>
                          <span className="text-slate-600" aria-hidden="true">
                            ·
                          </span>
                          <span>
                            HP <strong className="text-emerald-300">+{tier.data.avgHp}</strong>
                          </span>
                          <span className="text-slate-600" aria-hidden="true">
                            ·
                          </span>
                          <span>
                            Efic./Oro <strong className="text-sky-300">{tier.data.avgValue}</strong>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Leaderboard Table Section */}
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                    <h3 className="text-sm font-bold text-slate-100">
                      Tabla de Posiciones del Alto Mando
                    </h3>
                    <span className="text-xs text-slate-400 tabular-nums">
                      ({filteredGenerals.length} de {stats.total})
                    </span>
                  </div>

                  {/* Sort Controls */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <ArrowDownWideNarrow className="w-3.5 h-3.5" />
                      <span>Ordenar:</span>
                    </span>
                    <div className="flex items-center gap-1 p-1 rounded-lg bg-[#050d1a] border border-sky-400/20">
                      {sortOptions.map((opt) => {
                        const active = sortKey === opt.key;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => setSortKey(opt.key)}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                              active
                                ? 'bg-sky-500 text-slate-950 shadow-sm'
                                : 'text-slate-300 hover:text-white hover:bg-sky-900/40'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {filteredGenerals.length === 0 ? (
                  <div className="py-10 text-center rounded-xl border border-sky-400/15 bg-[#061020]/80 space-y-2">
                    <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-slate-900 border border-sky-400/20 text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <p className="text-sm font-semibold text-slate-200">
                      No hay generales que coincidan con el filtro actual
                    </p>
                    <p className="text-xs text-slate-400">
                      Ajusta el filtro de estrellas o estado para comparar todos los rangos.
                    </p>
                    {(statusFilter !== 'all' || starFilter !== 'all') && (
                      <button
                        type="button"
                        onClick={() => {
                          setStatusFilter('all');
                          setStarFilter('all');
                        }}
                        className="mt-1 px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition"
                      >
                        Restablecer filtros
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-sky-400/20 bg-[#061020]/90 overflow-x-auto">
                    <table className="w-full text-left border-collapse tabular-nums min-w-[700px]">
                      <thead>
                        <tr className="border-b border-sky-300/15 bg-[#07152b]/90 text-[11px] font-semibold text-slate-400">
                          <th className="py-2.5 pl-4 pr-2 w-12">Pos.</th>
                          <th className="py-2.5 px-3">General</th>
                          <th className="py-2.5 px-3">Rango</th>
                          <th className="py-2.5 px-3 text-right">Ataque</th>
                          <th className="py-2.5 px-3 text-right">Salud</th>
                          <th className="py-2.5 px-3 text-right">Efic./Oro</th>
                          <th className="py-2.5 px-3 min-w-[170px]">Eficacia vs. 5★</th>
                          <th className="py-2.5 pl-3 pr-4 text-right">Estado</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-sky-300/10 text-xs">
                        {filteredGenerals.map((m, idx) => {
                          const g = m.def;
                          const unlockLabel = getGeneralUnlockLabel(m.id, record);
                          const region = getGeneralTheaterRegion(m.id);
                          const isTop3 = m.globalRank <= 3;
                          const rankColor =
                            m.globalRank === 1
                              ? 'text-amber-300 font-bold'
                              : m.globalRank === 2
                              ? 'text-slate-200 font-bold'
                              : m.globalRank === 3
                              ? 'text-orange-300 font-bold'
                              : 'text-slate-400 font-semibold';
                          const starColor =
                            g.stars === 5
                              ? 'text-amber-300'
                              : g.stars === 4
                              ? 'text-sky-300'
                              : 'text-slate-300';
                          const barFill =
                            g.stars === 5
                              ? 'bg-gradient-to-r from-amber-500 to-yellow-300'
                              : g.stars === 4
                              ? 'bg-gradient-to-r from-sky-500 to-cyan-300'
                              : 'bg-gradient-to-r from-emerald-500 to-teal-300';

                          return (
                            <tr
                              key={m.id}
                              className={`transition-colors ${
                                m.unlocked
                                  ? g.stars === 5
                                    ? 'bg-amber-500/[0.06] hover:bg-amber-500/[0.11]'
                                    : 'hover:bg-sky-900/20'
                                  : 'opacity-75 hover:opacity-100 hover:bg-slate-900/50'
                              }`}
                            >
                              {/* Position */}
                              <td className="py-3 pl-4 pr-2 align-middle">
                                <div className={`text-sm ${rankColor}`}>
                                  #{sortKey === 'efficacy' ? m.globalRank : idx + 1}
                                </div>
                                {sortKey !== 'efficacy' && (
                                  <div className="text-[10px] text-slate-500">
                                    Global #{m.globalRank}
                                  </div>
                                )}
                              </td>

                              {/* General Portrait & Identity */}
                              <td className="py-3 px-3 align-middle">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <CommanderPortraitSvg
                                    generalId={m.id}
                                    accentHex={m.unlocked ? g.accentHex : '#475569'}
                                    className={`w-10 h-10 shrink-0 ${
                                      m.unlocked ? '' : 'grayscale opacity-60'
                                    }`}
                                  />
                                  <div className="min-w-0">
                                    <div
                                      className={`font-bold truncate ${
                                        m.unlocked
                                          ? isTop3
                                            ? 'text-amber-200'
                                            : 'text-slate-100'
                                          : 'text-slate-300'
                                      }`}
                                    >
                                      {g.name}
                                    </div>
                                    <div className="text-[11px] text-slate-400 truncate">
                                      <span className={SPECIALTY_TEXT_CLASSES[g.specialty]}>
                                        {SPECIALTY_LABELS[g.specialty]}
                                      </span>
                                      <span className="mx-1 text-slate-600" aria-hidden="true">
                                        ·
                                      </span>
                                      <span>{g.costGold} Oro</span>
                                      {m.moveBonus > 0 && (
                                        <>
                                          <span className="mx-1 text-slate-600" aria-hidden="true">
                                            ·
                                          </span>
                                          <span>+{m.moveBonus} MOV</span>
                                        </>
                                      )}
                                      {m.rangeBonus > 0 && (
                                        <>
                                          <span className="mx-1 text-slate-600" aria-hidden="true">
                                            ·
                                          </span>
                                          <span>+{m.rangeBonus} Alc.</span>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </td>

                              {/* Star Rank */}
                              <td className="py-3 px-3 align-middle whitespace-nowrap">
                                <div className={`text-xs font-bold tracking-tight ${starColor}`}>
                                  {'★'.repeat(g.stars)}
                                </div>
                                <div className="text-[10.5px] text-slate-400">
                                  {g.stars === 5
                                    ? 'Élite 5★'
                                    : g.stars === 4
                                    ? 'Alto Mando'
                                    : 'Campaña'}
                                </div>
                              </td>

                              {/* Attack */}
                              <td className="py-3 px-3 align-middle text-right font-semibold text-amber-300 whitespace-nowrap">
                                +{m.atkPct}%
                              </td>

                              {/* HP */}
                              <td className="py-3 px-3 align-middle text-right font-semibold text-emerald-300 whitespace-nowrap">
                                +{m.hpBonus}
                              </td>

                              {/* Value per Gold */}
                              <td className="py-3 px-3 align-middle text-right font-semibold text-sky-300 whitespace-nowrap">
                                {m.valuePerGold}
                              </td>

                              {/* Efficacy Bar + Delta vs 5-star average */}
                              <td className="py-3 px-3 align-middle">
                                <div className="space-y-1">
                                  <div className="flex items-baseline justify-between gap-2">
                                    <span className="font-bold text-slate-100">
                                      {m.efficacy} pts
                                    </span>
                                    <span
                                      className={`text-[10.5px] font-semibold ${
                                        g.stars === 5
                                          ? 'text-amber-300'
                                          : m.gapVs5StarPct >= -15
                                          ? 'text-sky-300'
                                          : 'text-slate-400'
                                      }`}
                                    >
                                      {g.stars === 5
                                        ? m.gapVs5StarPct >= 0
                                          ? `+${m.gapVs5StarPct}% media 5★`
                                          : `${m.gapVs5StarPct}% media 5★`
                                        : `${m.gapVs5StarPct}% vs. 5★`}
                                    </span>
                                  </div>
                                  <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden">
                                    <div
                                      className={`h-full rounded-full ${barFill}`}
                                      style={{ width: `${m.efficacy}%` }}
                                    />
                                  </div>
                                </div>
                              </td>

                              {/* Status / Purchase / Theater Action */}
                              <td className="py-3 pl-3 pr-4 align-middle text-right whitespace-nowrap">
                                {m.unlocked ? (
                                  <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold text-[11px]">
                                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                    <span>Desbloqueado</span>
                                  </span>
                                ) : onBuyGeneral ? (
                                  (() => {
                                    const price = getGeneralPurchasePrice(m.id);
                                    const canAfford = medalBalance >= price;
                                    return (
                                      <button
                                        type="button"
                                        disabled={!canAfford}
                                        onClick={() => onBuyGeneral(m.id)}
                                        title={
                                          canAfford
                                            ? `Comprar ahora por ${price} Medallas (${unlockLabel})`
                                            : `Necesitas ${price} Medallas (${unlockLabel})`
                                        }
                                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold text-[11px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                                          canAfford
                                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow'
                                            : 'bg-slate-800/90 border border-slate-700 text-slate-400 cursor-not-allowed'
                                        }`}
                                      >
                                        <WcCurrencyMedalIcon className="w-3.5 h-3.5" />
                                        <span>{price.toLocaleString()}</span>
                                      </button>
                                    );
                                  })()
                                ) : onSelectTheaterRegion && region ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onSelectTheaterRegion(region);
                                      onClose();
                                    }}
                                    title={unlockLabel}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 font-semibold text-[11px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                                  >
                                    <span>Ver Teatro</span>
                                    <ChevronRight className="w-3 h-3" />
                                  </button>
                                ) : (
                                  <span
                                    title={unlockLabel}
                                    className="inline-flex items-center gap-1 text-slate-400 font-semibold text-[11px]"
                                  >
                                    <Lock className="w-3 h-3 shrink-0" />
                                    <span>Bloqueado</span>
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Concise Strategic Footer Legend */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 pt-1">
                  <span>
                    Efic./Oro mide la eficacia táctica por cada 10 de oro invertidos en combate: los generales de 1–3★ destacan por su despliegue económico temprano.
                  </span>
                  <span className="tabular-nums text-slate-300 font-medium">
                    Media desbloqueada: +{stats.avgAtk}% ATQ · +{stats.avgHp} HP
                  </span>
                </div>
              </section>
            </>
          ) : (
            /* Catalog View (Detailed Cards) */
            <>
              {/* Specialty Summary Line */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 tabular-nums border-b border-sky-300/15 pb-3">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-semibold text-slate-200">Especialidades desbloqueadas:</span>
                  <span>
                    Infantería{' '}
                    <strong className="text-emerald-300">
                      {stats.specialtyCounts.infantry.unlocked}/{stats.specialtyCounts.infantry.total}
                    </strong>
                  </span>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span>
                    Tanques{' '}
                    <strong className="text-amber-300">
                      {stats.specialtyCounts.armor.unlocked}/{stats.specialtyCounts.armor.total}
                    </strong>
                  </span>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span>
                    Artillería{' '}
                    <strong className="text-rose-300">
                      {stats.specialtyCounts.artillery.unlocked}/{stats.specialtyCounts.artillery.total}
                    </strong>
                  </span>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span>
                    Naval{' '}
                    <strong className="text-cyan-300">
                      {stats.specialtyCounts.naval.unlocked}/{stats.specialtyCounts.naval.total}
                    </strong>
                  </span>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span>
                    Universal{' '}
                    <strong className="text-sky-300">
                      {stats.specialtyCounts.all.unlocked}/{stats.specialtyCounts.all.total}
                    </strong>
                  </span>
                </div>
                {stats.unlockedCount > 0 && (
                  <div className="flex items-center gap-3 font-semibold">
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <Swords className="w-3.5 h-3.5" />+{stats.avgAtk}% ATQ
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-300">
                      <Shield className="w-3.5 h-3.5" />+{stats.avgHp} HP
                    </span>
                  </div>
                )}
              </div>

              {filteredGenerals.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-slate-900 border border-sky-400/25 text-slate-400">
                    <Lock className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-bold text-slate-200">
                    No hay generales en esta categoría con el filtro actual
                  </p>
                  <p className="text-xs text-slate-400">
                    {statusFilter === 'unlocked'
                      ? 'Completa teatros en el Modo Campaña para desbloquear generales de este rango de estrellas.'
                      : 'Prueba seleccionando otro filtro de estrellas o estado.'}
                  </p>
                  {statusFilter !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setStatusFilter('all')}
                      className="mt-2 px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition"
                    >
                      Ver todos los generales
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 tabular-nums">
                  {filteredGenerals.map((m) => {
                    const gid = m.id;
                    const g = m.def;
                    const unlocked = m.unlocked;
                    const unlockLabel = getGeneralUnlockLabel(gid, record);
                    const region = getGeneralTheaterRegion(gid);
                    const metric = metricsById[gid];

                    const atkBarWidth = Math.min(100, Math.round((m.atkPct / 35) * 100));
                    const hpBarWidth = Math.min(100, Math.round((g.hpBonus / 60) * 100));

                    return (
                      <div
                        key={gid}
                        className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition ${
                          unlocked
                            ? g.stars === 5
                              ? 'bg-gradient-to-b from-[#172848]/95 to-[#081529]/95 border-amber-400/50 shadow-lg shadow-amber-950/30'
                              : 'bg-gradient-to-b from-[#0e2240]/95 to-[#071325]/95 border-emerald-400/35'
                            : 'bg-[#061020]/90 border-slate-800/90 opacity-85'
                        }`}
                      >
                        {/* Top Row: Portrait + Identity */}
                        <div className="flex items-start gap-3">
                          <div className="relative shrink-0">
                            <CommanderPortraitSvg
                              generalId={gid}
                              accentHex={unlocked ? g.accentHex : '#475569'}
                              showYear
                              className={`w-16 h-16 ${unlocked ? '' : 'grayscale opacity-55'}`}
                            />
                            {unlocked ? (
                              <span
                                className="absolute -top-1 -right-1 p-0.5 rounded-full bg-emerald-500 text-slate-950 shadow"
                                title="General desbloqueado"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </span>
                            ) : (
                              <span
                                className="absolute -top-1 -right-1 p-1 rounded-full bg-slate-950 border border-amber-400/60 text-amber-300 shadow"
                                title={unlockLabel}
                              >
                                <Lock className="w-3 h-3" />
                              </span>
                            )}
                          </div>

                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <h3
                                className={`text-sm font-bold truncate ${
                                  unlocked ? 'text-amber-200' : 'text-slate-300'
                                }`}
                              >
                                {g.name}
                              </h3>
                              <span
                                className={`text-xs font-bold shrink-0 ${
                                  g.stars === 5
                                    ? 'text-amber-300'
                                    : g.stars === 4
                                    ? 'text-sky-300'
                                    : 'text-slate-300'
                                }`}
                              >
                                {'★'.repeat(g.stars)}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-400">
                              <span className="text-sky-300/90 font-medium">{g.rank}</span>
                              <span aria-hidden="true">·</span>
                              <span className={`font-semibold ${SPECIALTY_TEXT_CLASSES[g.specialty]}`}>
                                {SPECIALTY_LABELS[g.specialty]}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-200 font-semibold">{g.costGold} Oro</span>
                              <span aria-hidden="true">·</span>
                              <span className="text-slate-200 font-semibold">
                                #{metric.globalRank} ({metric.efficacy} pts)
                              </span>
                            </div>

                            <p className="text-[11px] text-slate-300/90 leading-snug">{g.bio}</p>
                          </div>
                        </div>

                        {/* Stat Bars */}
                        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-sky-400/15">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px] font-semibold">
                              <span className="text-slate-400">Bonif. Ataque</span>
                              <span className="text-amber-300">+{m.atkPct}% ATQ</span>
                            </div>
                            <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-300"
                                style={{ width: `${atkBarWidth}%` }}
                              />
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px] font-semibold">
                              <span className="text-slate-400">Bonif. Salud</span>
                              <span className="text-emerald-300">+{g.hpBonus} HP</span>
                            </div>
                            <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-300"
                                style={{ width: `${hpBarWidth}%` }}
                              />
                            </div>
                          </div>

                          {(g.moveBonus > 0 ||
                            g.rangeBonus ||
                            g.grantsBlitzkrieg ||
                            g.suppressesCounterattack) && (
                            <div className="col-span-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold text-slate-300">
                              {g.moveBonus > 0 && (
                                <span className="text-sky-300">+{g.moveBonus} Movilidad</span>
                              )}
                              {g.rangeBonus && (
                                <span className="text-rose-300">+{g.rangeBonus} Alcance</span>
                              )}
                              {g.grantsBlitzkrieg && (
                                <span className="text-amber-300">Blitzkrieg</span>
                              )}
                              {g.suppressesCounterattack && (
                                <span className="text-purple-300">Anula contraataque</span>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Passive & Active Abilities */}
                        <div className="space-y-1.5 text-[11px] pt-2 border-t border-sky-400/15">
                          <div>
                            <span className="font-bold text-emerald-300">
                              Pasiva — {g.passiveName}:
                            </span>{' '}
                            <span className="text-slate-300">{g.passiveSummary}</span>
                          </div>
                          <div>
                            <span className="font-bold text-amber-300 inline-flex items-center gap-1">
                              <Zap className="w-3 h-3 shrink-0" />
                              Activa ({g.activeCooldown}t) — {g.activeName}:
                            </span>{' '}
                            <span className="text-slate-300">{g.activeSummary}</span>
                          </div>
                        </div>

                        {/* Footer: Unlock Status / Origin */}
                        <div className="pt-2 border-t border-sky-400/15 flex items-center justify-between gap-2 text-[11px]">
                          {unlocked ? (
                            <span className="font-semibold text-emerald-300 flex items-center gap-1.5 min-w-0">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate" title={unlockLabel}>
                                Desbloqueado · {unlockLabel}
                              </span>
                            </span>
                          ) : (
                            <>
                              <span className="font-semibold text-amber-300/90 flex items-center gap-1.5 min-w-0">
                                <Lock className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                                <span className="truncate" title={unlockLabel}>
                                  {unlockLabel}
                                </span>
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {onBuyGeneral && (() => {
                                  const price = getGeneralPurchasePrice(gid);
                                  const canAfford = medalBalance >= price;
                                  return (
                                    <button
                                      type="button"
                                      disabled={!canAfford}
                                      onClick={() => onBuyGeneral(gid)}
                                      className={`px-2.5 py-1 rounded-lg font-bold text-[11px] flex items-center gap-1 shrink-0 transition ${
                                        canAfford
                                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow'
                                          : 'bg-slate-800/90 border border-slate-700 text-slate-400 cursor-not-allowed'
                                      }`}
                                    >
                                      <WcCurrencyMedalIcon className="w-3.5 h-3.5" />
                                      <span>{price.toLocaleString()}</span>
                                    </button>
                                  );
                                })()}
                                {onSelectTheaterRegion && region && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onSelectTheaterRegion(region);
                                      onClose();
                                    }}
                                    className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/45 text-amber-200 font-semibold text-[11px] flex items-center gap-0.5 shrink-0 transition"
                                  >
                                    <span>Teatro</span>
                                    <ChevronRight className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
