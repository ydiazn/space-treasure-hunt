import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  Coins,
  Crown,
  Gem,
  Heart,
  Lock,
  Maximize,
  Minimize,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Star,
  Swords,
  TrendingUp,
  Users,
  Volume2,
  VolumeX,
  Zap,
  Map as MapIcon,
} from 'lucide-react';
import { useResponsiveDevice } from '../hooks/useResponsiveDevice';
import { ExpandableSheet, VirtualTouchJoystick } from './ui/ResponsiveGameUI';
import { guardianesAudio } from '../game/guardianes/guardianesAudio';
import { multiplayerClient, MpActionRelay } from '../services/multiplayerClient';
import {
  BOSS_DEFS,
  computeHeroBreakdown,
  EQUIPMENT_CATALOG,
  EQUIPMENT_MAP,
  evaluateNewAchievements,
  getMaxSquadCap,
  GUARDIANES_ACHIEVEMENTS,
  HERO_CLASSES,
  HERO_MAX_LEVEL,
  HERO_ORDER,
  isMissionUnlocked,
  loadGuardianesSave,
  MISSIONS,
  REGION_MAP,
  REGIONS,
  saveGuardianesProgress,
  xpNeededForLevel,
} from '../game/guardianes/guardianesData';
import {
  allocateHeroAttribute,
  applyXpToHeroProfile,
  ATTRIBUTE_POINTS_PER_LEVEL,
  HERO_ATTRIBUTES_META,
  HERO_ATTRIBUTES_ORDER,
  HERO_TRAINING_TOMES,
  normalizeHeroProfile,
  resetHeroAttributes,
} from '../game/guardianes/guardianesHeroProgression';
import {
  createMissionState,
  getSquadSpecs,
  MissionInputState,
  recruitSquadMember,
  setSquadOrder,
  triggerHeroAbility,
  triggerHeroBasicAttack,
  updateMissionState,
} from '../game/guardianes/guardianesEngine';
import {
  clearGuardianesRenderCache,
  RemoteGuardianHero,
  renderGuardianesMinimap,
  renderGuardianesWorld,
} from '../game/guardianes/guardianesRenderer';
import { PerformanceManager } from '../game/performance/PerformanceManager';
import { PerformanceMonitor } from '../game/performance/PerformanceMonitor';
import {
  EquipSlot,
  GuardianesSaveData,
  HeroAttributeId,
  HeroClassId,
  MissionDef,
  MissionRuntimeState,
  SquadStance,
} from '../game/guardianes/guardianesTypes';
import {
  GuardianesAbilityIcon,
  GuardianesHeroPortrait,
  GuardianesUnitIcon,
} from './GuardianesHeroArt';

const HERO_KEY_ART_URL = '/src/assets/images/guardianes_fortress_hero_1795920203130.jpg';
const WORLD_MAP_ART_URL = '/src/assets/images/guardianes_world_map_1795920204044.jpg';
const ROYAL_CREST_URL = '/src/assets/images/guardianes_royal_crest_1795920204097.jpg';

type ScreenMode = 'TITLE_MENU' | 'CAMPAIGN_MAP' | 'PLAYING';
type CampaignTab = 'map' | 'heroes' | 'squad' | 'achievements';

interface GuardianesDelReinoGameProps {
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onExitToCatalog?: () => void;
}

interface HudSnapshot {
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  attack: number;
  armor: number;
  speed: number;
  critChance: number;
  abilityPowerMultiplier: number;
  level: number;
  startLevel: number;
  levelsGainedThisMission: number;
  xp: number;
  xpToNext: number;
  gold: number;
  fortressHp: number;
  fortressMaxHp: number;
  abilityCds: [number, number, number];
  squadCount: number;
  summonCount: number;
  squadStance: SquadStance;
  campsCaptured: number;
  campsTotal: number;
  villagersRescued: number;
  villagersTotal: number;
  chestsOpened: number;
  chestsTotal: number;
  waveNumber: number;
  totalWaves: number;
  bossName: string | null;
  bossTitle: string | null;
  bossHp: number;
  bossMaxHp: number;
  bossAwakened: boolean;
  heroRespawn: number;
  bannerText: string | null;
  bannerColor: string;
  status: 'playing' | 'victory' | 'defeat';
  starsEarned: number;
  enemiesKilled: number;
  goldEarned: number;
  xpEarned: number;
  lootNames: string[];
  timeSec: number;
}

interface MissionLevelSummary {
  previousLevel: number;
  newLevel: number;
  levelsGained: number;
  totalXpGain: number;
  combatXp: number;
  missionBonusXp: number;
  attributePointsGained: number;
  xpAfter: number;
  xpToNextAfter: number;
}

const RARITY_STYLES: Record<string, { label: string; color: string; border: string }> = {
  common: { label: 'Común', color: 'text-stone-300', border: 'border-stone-600' },
  rare: { label: 'Raro', color: 'text-sky-300', border: 'border-sky-500/60' },
  epic: { label: 'Épico', color: 'text-purple-300', border: 'border-purple-500/70' },
  legendary: { label: 'Legendario', color: 'text-amber-300', border: 'border-amber-400' },
};

const SLOT_LABELS: Record<EquipSlot, string> = {
  weapon: 'Arma',
  armor: 'Armadura',
  relic: 'Reliquia',
};

export const GuardianesDelReinoGame: React.FC<GuardianesDelReinoGameProps> = ({
  isFullscreen = false,
  onToggleFullscreen,
  onExitToCatalog,
}) => {
  const { isPhone, isTablet, isShortLandscape, hasTouch } = useResponsiveDevice();
  const isTouchHud = isPhone || isTablet || hasTouch;

  const [save, setSave] = useState<GuardianesSaveData>(() => loadGuardianesSave());
  const [screen, setScreen] = useState<ScreenMode>('TITLE_MENU');
  const [campaignTab, setCampaignTab] = useState<CampaignTab>('map');
  const [selectedMissionId, setSelectedMissionId] = useState<string>(MISSIONS[0].id);
  const [inspectHeroId, setInspectHeroId] = useState<HeroClassId>(save.selectedHeroId);
  const [heroViewMode, setHeroViewMode] = useState<'sheet' | 'compare'>('sheet');
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [newAchievementToast, setNewAchievementToast] = useState<string | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [missionLevelSummary, setMissionLevelSummary] = useState<MissionLevelSummary | null>(null);
  const [mobileObjectivesOpen, setMobileObjectivesOpen] = useState(false);
  const [mobileSquadOpen, setMobileSquadOpen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const simRef = useRef<MissionRuntimeState | null>(null);
  const saveRef = useRef<GuardianesSaveData>(save);
  saveRef.current = save;
  const pausedRef = useRef<boolean>(paused);
  pausedRef.current = paused;
  const missionCommittedRef = useRef<boolean>(false);
  const remoteHeroesRef = useRef<Map<string, RemoteGuardianHero & { lastSeen: number }>>(new Map());
  const grPosLastSentRef = useRef<number>(0);
  const prevCapturedCampIdsRef = useRef<Set<string>>(new Set());
  const prevBossHpRef = useRef<number | null>(null);

  const inputRef = useRef<MissionInputState>({
    up: false,
    down: false,
    left: false,
    right: false,
    attackHeld: false,
    aimWorldX: 600,
    aimWorldY: 700,
  });

  const persistSave = useCallback((updater: (prev: GuardianesSaveData) => GuardianesSaveData) => {
    setSave((prev) => {
      const updatedRaw = updater(prev);
      const { updated, newlyUnlocked } = evaluateNewAchievements(updatedRaw);
      saveGuardianesProgress(updated);
      if (newlyUnlocked.length > 0) {
        setNewAchievementToast(`Logro desbloqueado: ${newlyUnlocked[0].title} (+${newlyUnlocked[0].rewardGold} Oro)`);
        window.setTimeout(() => setNewAchievementToast(null), 4500);
      }
      return updated;
    });
  }, []);

  const selectedMission: MissionDef = useMemo(
    () => MISSIONS.find((m) => m.id === selectedMissionId) ?? MISSIONS[0],
    [selectedMissionId]
  );

  const startMission = useCallback(
    (mission: MissionDef) => {
      const currentSave = saveRef.current;
      const roomSeed = multiplayerClient.isInActiveMatch('guardianes_reino')
        ? multiplayerClient.getRoomSeed()
        : undefined;
      const runtime = createMissionState(mission, currentSave.selectedHeroId, currentSave, roomSeed);
      simRef.current = runtime;
      missionCommittedRef.current = false;
      remoteHeroesRef.current.clear();
      prevCapturedCampIdsRef.current = new Set(
        runtime.camps.filter((c) => c.captured).map((c) => c.id)
      );
      const bossInit = runtime.enemies.find((e) => e.type === 'boss' && e.hp > 0);
      prevBossHpRef.current = bossInit ? bossInit.hp : null;
      setMissionLevelSummary(null);
      setPaused(false);
      setScreen('PLAYING');
      setHud(buildHudSnapshot(runtime));
    },
    []
  );

  // Auto-launch seeded multiplayer mission when entering or starting an online match
  useEffect(() => {
    const launchOnlineMission = () => {
      if (!multiplayerClient.isInActiveMatch('guardianes_reino')) return;
      const seed = multiplayerClient.getRoomSeed();
      const idx = Math.abs(seed) % Math.min(4, MISSIONS.length);
      const mission = MISSIONS[idx] ?? MISSIONS[0];
      setSelectedMissionId(mission.id);
      startMission(mission);
    };
    launchOnlineMission();
    const unsubStart = multiplayerClient.onMatchStart((room) => {
      if (room.gameId === 'guardianes_reino') {
        launchOnlineMission();
      }
    });
    return () => unsubStart();
  }, [startMission]);

  // Listen to real-time co-op / competitive action relays
  useEffect(() => {
    const unsubRelay = multiplayerClient.onActionRelay((relay: MpActionRelay) => {
      const st = simRef.current;
      if (!st) return;
      const mpMode = multiplayerClient.getActiveMode();

      if (relay.kind === 'gr_pos') {
        const x = Number(relay.payload.x);
        const y = Number(relay.payload.y);
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        const rawClass = String(relay.payload.classId || 'knight') as HeroClassId;
        remoteHeroesRef.current.set(relay.playerId, {
          id: relay.playerId,
          name: relay.playerName,
          color: relay.playerColor || '#38bdf8',
          classId: rawClass,
          x,
          y,
          facingX: Number(relay.payload.facingX ?? 1),
          hp: Math.max(0, Number(relay.payload.hp ?? 100)),
          maxHp: Math.max(1, Number(relay.payload.maxHp ?? 100)),
          level: Math.max(1, Math.round(Number(relay.payload.level ?? 1))),
          lastSeen: performance.now(),
        });
      } else if (relay.kind === 'gr_camp' && mpMode === 'coop') {
        const campId = String(relay.payload.campId || '');
        const camp = st.camps.find((c) => c.id === campId);
        if (camp && !camp.captured) {
          camp.captured = true;
          prevCapturedCampIdsRef.current.add(camp.id);
          st.gold += 35;
          st.bannerAlert = {
            text: `🤝 ${relay.playerName} liberó ${camp.name}`,
            timer: 2.8,
            color: '#34d399',
          };
        }
      } else if (relay.kind === 'gr_boss_dmg' && mpMode === 'coop') {
        const dmg = Math.max(0, Math.min(2500, Number(relay.payload.dmg || 0)));
        if (dmg <= 0) return;
        const boss = st.enemies.find((e) => e.type === 'boss' && e.hp > 0);
        if (boss) {
          boss.awakened = true;
          boss.hp = Math.max(0, boss.hp - dmg);
          prevBossHpRef.current = boss.hp;
          st.floatingTexts.push({
            id: `ft_mp_${Date.now()}_${Math.random()}`,
            x: boss.x + (Math.random() - 0.5) * 32,
            y: boss.y - 38,
            text: `-${Math.round(dmg)} (${relay.playerName})`,
            color: '#38bdf8',
            life: 0.75,
            maxLife: 0.75,
            scale: 1,
          });
          if (boss.hp <= 0) {
            st.status = 'victory';
            st.starsEarned = 3;
          }
        }
      }
    });
    return () => unsubRelay();
  }, []);

  const commitMissionRewards = useCallback(
    (st: MissionRuntimeState) => {
      if (missionCommittedRef.current) return;
      missionCommittedRef.current = true;
      const won = st.status === 'victory';
      const campsCap = st.camps.filter((c) => c.captured).length;
      const villResc = st.villagers.filter((v) => v.rescued).length;
      const chestsOpen = st.chests.filter((ch) => ch.opened).length;

      const heroId = st.hero.classId;
      const combatXp = Math.round(st.xpEarned);
      const missionBonusXp = won ? st.mission.rewardXp : 0;
      const totalXpGain = combatXp + missionBonusXp;

      const previewRes = applyXpToHeroProfile(saveRef.current.heroes[heroId], totalXpGain);
      setMissionLevelSummary({
        previousLevel: previewRes.previousLevel,
        newLevel: previewRes.newLevel,
        levelsGained: previewRes.levelsGained,
        totalXpGain,
        combatXp,
        missionBonusXp,
        attributePointsGained: previewRes.levelsGained * ATTRIBUTE_POINTS_PER_LEVEL,
        xpAfter: previewRes.nextProfile.xp,
        xpToNextAfter: previewRes.xpToNext,
      });

      persistSave((prev) => {
        const prevHero = prev.heroes[heroId];
        const totalGoldGain = st.goldEarned + (won ? st.mission.rewardGold : 0);
        const totalGemsGain = won ? st.mission.rewardGems + (BOSS_DEFS[st.mission.bossId]?.gemReward ?? 2) : 0;

        const xpRes = applyXpToHeroProfile(prevHero, totalXpGain);

        const nextHeroes = {
          ...prev.heroes,
          [heroId]: xpRes.nextProfile,
        };

        // Unlock campaign milestone heroes automatically on victories!
        const nextMissions = { ...prev.missions };
        if (won) {
          const oldRec = nextMissions[st.mission.id];
          nextMissions[st.mission.id] = {
            completed: true,
            stars: Math.max(oldRec?.stars ?? 0, st.starsEarned),
            bestTimeSec: oldRec
              ? Math.min(oldRec.bestTimeSec, Math.round(st.timeSec))
              : Math.round(st.timeSec),
          };
          const completedCount = (Object.values(nextMissions) as Array<{ completed: boolean }>).filter((m) => m.completed).length;
          for (const hId of HERO_ORDER) {
            if (completedCount >= HERO_CLASSES[hId].unlockMissionIndex && HERO_CLASSES[hId].unlockMissionIndex > 0) {
              nextHeroes[hId] = { ...nextHeroes[hId], unlocked: true };
            }
          }
        }

        const invSet = new Set(prev.inventory);
        for (const itemId of st.lootEquipmentIds) invSet.add(itemId);

        return {
          ...prev,
          gold: prev.gold + totalGoldGain,
          gems: prev.gems + totalGemsGain,
          heroes: nextHeroes,
          inventory: Array.from(invSet),
          missions: nextMissions,
          stats: {
            enemiesDefeated: prev.stats.enemiesDefeated + st.enemiesKilled,
            bossesDefeated: prev.stats.bossesDefeated + (won ? 1 : 0),
            campsCaptured: prev.stats.campsCaptured + campsCap,
            villagersRescued: prev.stats.villagersRescued + villResc,
            treasuresFound: prev.stats.treasuresFound + chestsOpen,
            soldiersRecruited: prev.stats.soldiersRecruited + st.soldiersRecruited,
            missionsWon: prev.stats.missionsWon + (won ? 1 : 0),
          },
        };
      });
    },
    [persistSave]
  );

  // Keyboard bindings during active gameplay
  useEffect(() => {
    if (screen !== 'PLAYING') return;

    const onKeyDown = (ev: KeyboardEvent) => {
      const code = ev.code;
      const key = ev.key.toLowerCase();
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        ev.preventDefault();
      }
      if (key === 'escape') {
        setPaused((p) => !p);
        return;
      }
      if (pausedRef.current) return;

      const inp = inputRef.current;
      if (key === 'w' || code === 'ArrowUp') inp.up = true;
      if (key === 's' || code === 'ArrowDown') inp.down = true;
      if (key === 'a' || code === 'ArrowLeft') inp.left = true;
      if (key === 'd' || code === 'ArrowRight') inp.right = true;

      const st = simRef.current;
      if (!st || st.status !== 'playing') return;

      if (code === 'Space' || key === 'j') {
        inp.attackHeld = true;
        triggerHeroBasicAttack(st, inp.aimWorldX, inp.aimWorldY);
      } else if (key === '1') {
        triggerHeroAbility(st, 0, inp.aimWorldX, inp.aimWorldY, saveRef.current);
      } else if (key === '2') {
        triggerHeroAbility(st, 1, inp.aimWorldX, inp.aimWorldY, saveRef.current);
      } else if (key === '3') {
        triggerHeroAbility(st, 2, inp.aimWorldX, inp.aimWorldY, saveRef.current);
      } else if (key === 'q') {
        setSquadOrder(st, 'follow');
      } else if (key === 'f') {
        setSquadOrder(st, 'attack');
      } else if (key === 'g') {
        setSquadOrder(st, 'defend', st.hero.x, st.hero.y);
      } else if (key === 'r') {
        recruitSquadMember(st, 'footman', saveRef.current);
      } else if (key === 't') {
        recruitSquadMember(st, 'royal_archer', saveRef.current);
      } else if (key === 'y') {
        recruitSquadMember(st, 'templar', saveRef.current);
      }
    };

    const onKeyUp = (ev: KeyboardEvent) => {
      const code = ev.code;
      const key = ev.key.toLowerCase();
      const inp = inputRef.current;
      if (key === 'w' || code === 'ArrowUp') inp.up = false;
      if (key === 's' || code === 'ArrowDown') inp.down = false;
      if (key === 'a' || code === 'ArrowLeft') inp.left = false;
      if (key === 'd' || code === 'ArrowRight') inp.right = false;
      if (code === 'Space' || key === 'j') inp.attackHeld = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      inputRef.current.up = false;
      inputRef.current.down = false;
      inputRef.current.left = false;
      inputRef.current.right = false;
      inputRef.current.attackHeld = false;
    };
  }, [screen]);

  // Real-time 60 FPS Canvas Game Loop
  useEffect(() => {
    if (screen !== 'PLAYING') return;
    let rafId = 0;
    let lastTs = performance.now();
    let lastRenderTs = 0;
    let hudSyncAccum = 0;
    let frameCount = 0;
    let qProfile = PerformanceManager.getProfile();
    const unsubQuality = PerformanceManager.subscribe((p) => {
      qProfile = p;
    });
    let cachedW = Math.max(360, hostRef.current?.clientWidth || 640);
    let cachedH = Math.max(360, hostRef.current?.clientHeight || 480);
    let cachedCanvasEl: HTMLCanvasElement | null = null;
    let cachedCtx: CanvasRenderingContext2D | null = null;

    const updateHostSize = () => {
      const hEl = hostRef.current;
      if (!hEl) return;
      cachedW = Math.max(360, hEl.clientWidth);
      cachedH = Math.max(360, hEl.clientHeight);
    };
    const ro =
      typeof ResizeObserver !== 'undefined' && hostRef.current
        ? new ResizeObserver(() => updateHostSize())
        : null;
    if (ro && hostRef.current) ro.observe(hostRef.current);
    window.addEventListener('resize', updateHostSize);

    const tick = (now: number) => {
      if (qProfile.minFrameIntervalMs > 0 && now - lastRenderTs < qProfile.minFrameIntervalMs) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      lastRenderTs = now;
      PerformanceMonitor.beginFrame(now);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      frameCount += 1;

      const st = simRef.current;
      const canvas = canvasRef.current;
      const host = hostRef.current;

      if (st && canvas && host) {
        const w = cachedW;
        const h = cachedH;
        const dpr = Math.min(window.devicePixelRatio || 1, qProfile.maxDpr);
        const targetW = Math.round(w * dpr);
        const targetH = Math.round(h * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        if (cachedCanvasEl !== canvas) {
          cachedCanvasEl = canvas;
          cachedCtx = canvas.getContext('2d', { alpha: false });
        }
        const simStart = performance.now();

        if (!pausedRef.current && st.status === 'playing') {
          updateMissionState(st, inputRef.current, dt, saveRef.current, w, h);

          const isOnline = multiplayerClient.isInActiveMatch('guardianes_reino');
          const mpMode = multiplayerClient.getActiveMode();
          if (isOnline && mpMode === 'coop') {
            for (const c of st.camps) {
              if (c.captured && !prevCapturedCampIdsRef.current.has(c.id)) {
                prevCapturedCampIdsRef.current.add(c.id);
                multiplayerClient.sendAction('gr_camp', { campId: c.id, campName: c.name });
              }
            }
            const boss = st.enemies.find((e) => e.type === 'boss');
            const curBossHp = boss ? Math.max(0, boss.hp) : 0;
            if (prevBossHpRef.current !== null && curBossHp < prevBossHpRef.current) {
              const dmgDealt = Math.round(prevBossHpRef.current - curBossHp);
              if (dmgDealt > 0) {
                multiplayerClient.sendAction('gr_boss_dmg', { dmg: dmgDealt });
              }
            }
            prevBossHpRef.current = curBossHp;
          }

          if (st.status !== 'playing') {
            commitMissionRewards(st);
            const finalSnap = buildHudSnapshot(st);
            setHud(finalSnap);
            const finalScore =
              finalSnap.enemiesKilled * 55 +
              finalSnap.campsCaptured * 250 +
              finalSnap.goldEarned * 2 +
              (finalSnap.status === 'victory' ? 800 : 0);
            const progPct =
              finalSnap.status === 'victory'
                ? 100
                : Math.min(
                    95,
                    Math.round(
                      ((finalSnap.campsCaptured + finalSnap.waveNumber) /
                        Math.max(1, finalSnap.campsTotal + finalSnap.totalWaves)) *
                        100
                    )
                  );
            multiplayerClient.finishRun({
              score: finalScore,
              kills: finalSnap.enemiesKilled,
              level: finalSnap.waveNumber,
              hpPct: Math.round((finalSnap.fortressHp / Math.max(1, finalSnap.fortressMaxHp)) * 100),
              progressPct: progPct,
              coopSuccess: mpMode === 'coop' ? finalSnap.status === 'victory' : undefined,
              eliminated: mpMode === 'versus' && finalSnap.status === 'defeat',
              statusLabel: finalSnap.status === 'victory' ? '¡Victoria!' : 'Derrota',
            });
          }
        }

        // Broadcast local hero state (~15 Hz) & prune stale remote players
        if (multiplayerClient.isInActiveMatch('guardianes_reino') && now - grPosLastSentRef.current >= 66) {
          grPosLastSentRef.current = now;
          multiplayerClient.sendAction('gr_pos', {
            x: Math.round(st.hero.x),
            y: Math.round(st.hero.y),
            facingX: st.hero.facingX,
            classId: st.hero.classId,
            hp: Math.round(st.hero.hp),
            maxHp: Math.round(st.hero.maxHp),
            level: st.hero.level,
          });
        }
        const activeRemoteHeroes: RemoteGuardianHero[] = [];
        for (const [rid, rh] of remoteHeroesRef.current.entries()) {
          if (now - rh.lastSeen > 8000) {
            remoteHeroesRef.current.delete(rid);
          } else {
            activeRemoteHeroes.push(rh);
          }
        }

        PerformanceMonitor.recordSimTime(performance.now() - simStart);

        const renderStart = performance.now();
        const ctx = cachedCtx;
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);
          renderGuardianesWorld(ctx, st, w, h, activeRemoteHeroes);
          ctx.restore();
        }

        // Minimap render paced by quality tier
        const mini = minimapRef.current;
        if (mini && frameCount % qProfile.minimapEveryNFrames === 0) {
          const mctx = mini.getContext('2d');
          if (mctx) {
            renderGuardianesMinimap(mctx, st, mini.width, mini.height, w, h);
          }
        }
        PerformanceMonitor.recordRenderTime(performance.now() - renderStart);
        PerformanceMonitor.endFrame(
          st.enemies.length + st.allies.length + st.projectiles.length + st.particles.length + 1
        );

        // Throttle React HUD sync by quality tier
        hudSyncAccum += dt;
        if (hudSyncAccum >= qProfile.hudSyncIntervalSec) {
          hudSyncAccum = 0;
          const nextSnap = buildHudSnapshot(st);
          setHud(nextSnap);
          multiplayerClient.sendTelemetry({
            score:
              nextSnap.enemiesKilled * 55 +
              nextSnap.campsCaptured * 250 +
              nextSnap.goldEarned * 2,
            kills: nextSnap.enemiesKilled,
            level: nextSnap.waveNumber,
            hpPct: Math.round((nextSnap.fortressHp / Math.max(1, nextSnap.fortressMaxHp)) * 100),
            progressPct: Math.min(
              99,
              Math.round(
                ((nextSnap.campsCaptured + nextSnap.waveNumber) /
                  Math.max(1, nextSnap.campsTotal + nextSnap.totalWaves)) *
                  100
              )
            ),
            statusLabel: `Oleada ${nextSnap.waveNumber}/${nextSnap.totalWaves}`,
          });
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      unsubQuality();
      ro?.disconnect();
      window.removeEventListener('resize', updateHostSize);
      clearGuardianesRenderCache();
    };
  }, [screen, commitMissionRewards]);

  // Pointer Controls on Main Canvas
  const updateAimFromPointer = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const st = simRef.current;
    if (!canvas || !st) return;
    const rect = canvas.getBoundingClientRect();
    inputRef.current.aimWorldX = ev.clientX - rect.left + st.camera.x;
    inputRef.current.aimWorldY = ev.clientY - rect.top + st.camera.y;
  };

  const handleCanvasPointerDown = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    updateAimFromPointer(ev);
    const st = simRef.current;
    if (!st || st.status !== 'playing' || paused) return;
    if (ev.button === 2) {
      // Right-click places Squad Rally Defense Flag
      setSquadOrder(st, 'defend', inputRef.current.aimWorldX, inputRef.current.aimWorldY);
    } else if (ev.button === 0) {
      inputRef.current.attackHeld = true;
      triggerHeroBasicAttack(st, inputRef.current.aimWorldX, inputRef.current.aimWorldY);
    }
  };

  const handleCanvasPointerUp = () => {
    inputRef.current.attackHeld = false;
  };

  const handleMobileJoystick = useCallback((nx: number, ny: number) => {
    const dead = 0.22;
    inputRef.current.left = nx < -dead;
    inputRef.current.right = nx > dead;
    inputRef.current.up = ny < -dead;
    inputRef.current.down = ny > dead;
    const st = simRef.current;
    if (st && (Math.abs(nx) > dead || Math.abs(ny) > dead)) {
      inputRef.current.aimWorldX = st.hero.x + nx * 180;
      inputRef.current.aimWorldY = st.hero.y + ny * 180;
    }
  }, []);

  const triggerMobileAutoAimAttack = useCallback((startHold: boolean) => {
    inputRef.current.attackHeld = startHold;
    const st = simRef.current;
    if (!startHold || !st || st.status !== 'playing') return;
    let bestEnemy = null as (typeof st.enemies)[number] | null;
    let bestD = Infinity;
    for (const en of st.enemies) {
      if (en.hp <= 0) continue;
      const d = Math.hypot(en.x - st.hero.x, en.y - st.hero.y);
      if (d < bestD) {
        bestD = d;
        bestEnemy = en;
      }
    }
    if (bestEnemy && bestD < 520) {
      inputRef.current.aimWorldX = bestEnemy.x;
      inputRef.current.aimWorldY = bestEnemy.y;
    }
    triggerHeroBasicAttack(st, inputRef.current.aimWorldX, inputRef.current.aimWorldY);
  }, []);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    guardianesAudio.setMuted(next);
  };

  // Campaign Shop / Armory Actions
  const handleUnlockOrSelectHero = (heroId: HeroClassId) => {
    const prof = save.heroes[heroId];
    const def = HERO_CLASSES[heroId];
    if (prof.unlocked) {
      persistSave((prev) => ({ ...prev, selectedHeroId: heroId }));
      setInspectHeroId(heroId);
      guardianesAudio.playRecruit();
      return;
    }
    if (save.gold < def.unlockCost) return;
    persistSave((prev) => ({
      ...prev,
      gold: prev.gold - def.unlockCost,
      selectedHeroId: heroId,
      heroes: {
        ...prev.heroes,
        [heroId]: { ...prev.heroes[heroId], unlocked: true },
      },
    }));
    setInspectHeroId(heroId);
    guardianesAudio.playLevelUp();
  };

  const handleBuyOrEquipItem = (itemId: string) => {
    const item = EQUIPMENT_MAP[itemId];
    if (!item) return;
    const owned = save.inventory.includes(itemId);
    if (!owned) {
      if (save.gold < item.cost) return;
      persistSave((prev) => ({
        ...prev,
        gold: prev.gold - item.cost,
        inventory: [...prev.inventory, itemId],
        heroes: {
          ...prev.heroes,
          [inspectHeroId]: {
            ...prev.heroes[inspectHeroId],
            equipment: {
              ...prev.heroes[inspectHeroId].equipment,
              [item.slot]: itemId,
            },
          },
        },
      }));
      guardianesAudio.playCoin();
    } else {
      persistSave((prev) => {
        const cur = prev.heroes[inspectHeroId].equipment[item.slot];
        return {
          ...prev,
          heroes: {
            ...prev.heroes,
            [inspectHeroId]: {
              ...prev.heroes[inspectHeroId],
              equipment: {
                ...prev.heroes[inspectHeroId].equipment,
                [item.slot]: cur === itemId ? null : itemId,
              },
            },
          },
        };
      });
      guardianesAudio.playRecruit();
    }
  };

  const handleAllocateAttribute = (heroId: HeroClassId, attr: HeroAttributeId) => {
    const prof = normalizeHeroProfile(save.heroes[heroId]);
    if (!prof.unlocked || prof.attributePoints <= 0) return;
    persistSave((prev) => ({
      ...prev,
      heroes: {
        ...prev.heroes,
        [heroId]: allocateHeroAttribute(prev.heroes[heroId], attr),
      },
    }));
    guardianesAudio.playRecruit();
  };

  const handleResetAttributes = (heroId: HeroClassId) => {
    const prof = normalizeHeroProfile(save.heroes[heroId]);
    const spent =
      prof.attributes.vitality +
      prof.attributes.might +
      prof.attributes.wisdom +
      prof.attributes.agility;
    if (spent <= 0) return;
    persistSave((prev) => ({
      ...prev,
      heroes: {
        ...prev.heroes,
        [heroId]: resetHeroAttributes(prev.heroes[heroId]),
      },
    }));
    guardianesAudio.playCoin();
  };

  const handleTrainHeroWithTome = (heroId: HeroClassId, xpAmount: number, goldCost: number) => {
    const prof = normalizeHeroProfile(save.heroes[heroId]);
    if (!prof.unlocked || prof.level >= HERO_MAX_LEVEL || save.gold < goldCost) return;
    let leveledUp = false;
    persistSave((prev) => {
      if (prev.gold < goldCost) return prev;
      const xpRes = applyXpToHeroProfile(prev.heroes[heroId], xpAmount);
      leveledUp = xpRes.levelsGained > 0;
      return {
        ...prev,
        gold: prev.gold - goldCost,
        heroes: {
          ...prev.heroes,
          [heroId]: xpRes.nextProfile,
        },
      };
    });
    if (leveledUp) {
      guardianesAudio.playLevelUp();
    } else {
      guardianesAudio.playCoin();
    }
  };

  const handleUpgradeSquad = (track: keyof GuardianesSaveData['squadUpgrades']) => {
    const curLv = save.squadUpgrades[track];
    if (curLv >= 5) return;
    const cost = 120 + curLv * 110;
    if (save.gold < cost) return;
    persistSave((prev) => ({
      ...prev,
      gold: prev.gold - cost,
      squadUpgrades: {
        ...prev.squadUpgrades,
        [track]: prev.squadUpgrades[track] + 1,
      },
    }));
    guardianesAudio.playLevelUp();
  };

  const missionValues = Object.values(save.missions) as Array<{ completed: boolean; stars?: number }>;
  const completedMissionCount = missionValues.filter((m) => m.completed).length;
  const totalStars = missionValues.reduce((acc, m) => acc + (m.stars ?? 0), 0);

  // =========================================================================
  // 1. TITLE SCREEN
  // =========================================================================
  if (screen === 'TITLE_MENU') {
    const hasProgress = completedMissionCount > 0 || save.stats.enemiesDefeated > 0;
    return (
      <div className="relative w-full h-full min-h-[360px] lg:h-[680px] rounded-xl overflow-y-auto overflow-x-hidden bg-[#1a120b] text-amber-50 select-none flex flex-col justify-between border border-amber-800/60 shadow-2xl">
        {/* Hand-painted Kingdom Rush style Hero Artwork */}
        <img
          src={HERO_KEY_ART_URL}
          alt="Guardianes del Reino: La Última Fortaleza"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        {/* Measured contrast scrim */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#120b07]/92 via-[#120b07]/62 to-[#120b07]/25" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#120b07]/95 via-transparent to-[#120b07]/50" />

        {/* Top Bar */}
        <div className="relative z-10 flex items-center justify-between gap-2 px-4 sm:px-6 py-3 sm:py-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <img
              src={ROYAL_CREST_URL}
              alt="Escudo Real"
              referrerPolicy="no-referrer"
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg border-2 border-amber-500/80 shadow-lg object-cover shrink-0"
            />
            <span className="font-serif text-base sm:text-lg font-bold tracking-wide text-amber-200 truncate">
              Guardianes del Reino
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleToggleMute}
              className="touch-btn min-w-[42px] min-h-[42px] p-2.5 rounded-lg bg-[#1c130d]/85 border border-amber-700/60 hover:bg-[#2a1d14] text-amber-200 flex items-center justify-center transition"
              title={muted ? 'Activar sonido' : 'Silenciar'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            {onToggleFullscreen && (
              <button
                onClick={onToggleFullscreen}
                className="touch-btn min-w-[42px] min-h-[42px] p-2.5 rounded-lg bg-[#1c130d]/85 border border-amber-700/60 hover:bg-[#2a1d14] text-amber-200 flex items-center justify-center transition"
                title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
              >
                {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
              </button>
            )}
          </div>
        </div>

        {/* Center Hero Headline & CTA */}
        <div className="relative z-10 px-4 sm:px-8 py-4 sm:py-0 max-w-xl space-y-4 sm:space-y-5">
          <div className="text-[11px] sm:text-xs font-semibold tracking-wider text-amber-300/90">
            Acción Táctica 2D · 6 Clases de Héroes · 6 Regiones · 12 Misiones
          </div>
          <h1
            className="font-serif text-3xl sm:text-5xl font-extrabold leading-tight text-amber-100 drop-shadow-[0_3px_10px_rgba(0,0,0,0.9)]"
            style={{ textWrap: 'balance' }}
          >
            La Última Fortaleza
          </h1>
          <p className="text-xs sm:text-base text-amber-100/90 leading-relaxed">
            Controla directamente a tu héroe, comanda escuadrones de soldados, explora valles y puentes, rescata aldeanos, conquista campamentos enemigos y derrota a los señores de la oscuridad.
          </p>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1 sm:pt-2">
            <button
              onClick={() => {
                guardianesAudio.playRecruit();
                setScreen('CAMPAIGN_MAP');
              }}
              className="touch-btn min-h-[48px] px-6 sm:px-7 py-3.5 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-[#1b1108] font-extrabold text-sm tracking-wide shadow-xl border border-amber-200/80 flex items-center justify-center gap-2 transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{hasProgress ? 'Continuar Campaña' : 'Comenzar Campaña'}</span>
            </button>

            <button
              onClick={() => startMission(MISSIONS[0])}
              className="touch-btn min-h-[48px] px-5 py-3.5 rounded-xl bg-[#221710]/90 hover:bg-[#312117] text-amber-100 font-bold text-sm border border-amber-700/70 flex items-center justify-center gap-2 transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Swords className="w-4 h-4 text-amber-400" />
              <span>Batalla Rápida (Misión 1)</span>
            </button>
          </div>
        </div>

        {/* Bottom Clean Control Strip */}
        <div className="relative z-10 px-4 sm:px-8 py-3.5 sm:py-4 border-t border-amber-900/50 bg-[#120b07]/85 flex flex-wrap items-center justify-between gap-3 sm:gap-4 text-xs text-amber-200/85">
          {isPhone ? (
            <div className="text-[11px] text-amber-200/85 leading-snug">
              <strong>Controles táctiles:</strong> Joystick para mover · Botones de ataque, habilidades y escuadrón en pantalla.
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
              <span><strong>WASD / Flechas</strong> Mover héroe</span>
              <span aria-hidden="true">·</span>
              <span><strong>Clic / Espacio</strong> Atacar</span>
              <span aria-hidden="true">·</span>
              <span><strong>1 · 2 · 3</strong> Habilidades</span>
              <span aria-hidden="true">·</span>
              <span><strong>Q / F / G</strong> Órdenes de Escuadrón</span>
              <span aria-hidden="true">·</span>
              <span><strong>R / T / Y</strong> Reclutar Tropas</span>
            </div>
          )}
          {onExitToCatalog && (
            <button
              onClick={onExitToCatalog}
              className="touch-btn min-h-[38px] px-2.5 rounded-lg text-amber-300/90 hover:text-amber-200 underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Volver al Catálogo
            </button>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. CAMPAIGN WORLD MAP, HERO ARMORY, SQUAD BARRACKS & ACHIEVEMENTS
  // =========================================================================
  if (screen === 'CAMPAIGN_MAP') {
    const activeHeroDef = HERO_CLASSES[save.selectedHeroId];
    const inspectedDef = HERO_CLASSES[inspectHeroId];
    const inspectedProf = normalizeHeroProfile(save.heroes[inspectHeroId]);
    const inspectedBreakdown = computeHeroBreakdown(inspectHeroId, save);
    const inspectedStats = inspectedBreakdown.total;
    const selectedRegion = REGION_MAP[selectedMission.regionId];
    const selectedBoss = BOSS_DEFS[selectedMission.bossId];
    const missionUnlocked = isMissionUnlocked(selectedMission, save);

    return (
      <div className="w-full h-full min-h-[420px] lg:h-[700px] rounded-xl overflow-y-auto lg:overflow-hidden bg-[#17110c] text-amber-50 flex flex-col border border-amber-800/60 shadow-2xl select-none">
        {/* Top Fantasy Command Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 sm:gap-3 px-3 sm:px-5 py-2.5 sm:py-3 bg-[#211710] border-b border-amber-900/70 shrink-0">
          <div className="flex items-center justify-between gap-2.5 min-w-0">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <img
                src={ROYAL_CREST_URL}
                alt="Escudo"
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-lg border border-amber-500/70 object-cover shrink-0"
              />
              <div className="min-w-0">
                <h2 className="font-serif text-sm sm:text-base font-bold text-amber-100 leading-tight truncate">
                  {isPhone ? 'Guardianes del Reino' : 'Guardianes del Reino: La Última Fortaleza'}
                </h2>
                <div className="text-[11px] sm:text-xs text-amber-300/75 tabular-nums truncate">
                  {completedMissionCount}/12 Misiones · {totalStars}/36 ★ · {activeHeroDef.heroName} (Nv.{save.heroes[save.selectedHeroId].level})
                </div>
              </div>
            </div>

            {/* Mobile inline treasury & utility */}
            <div className="flex lg:hidden items-center gap-2 text-xs font-bold tabular-nums shrink-0">
              <div className="flex items-center gap-1 text-amber-300">
                <Coins className="w-3.5 h-3.5 text-amber-400" />
                <span>{save.gold}</span>
              </div>
              <div className="flex items-center gap-1 text-sky-300">
                <Gem className="w-3.5 h-3.5 text-sky-400" />
                <span>{save.gems}</span>
              </div>
              <button
                onClick={handleToggleMute}
                className="touch-btn w-9 h-9 rounded-lg bg-[#140e09] border border-amber-900/60 hover:bg-amber-950/60 text-amber-200 flex items-center justify-center"
                title="Sonido"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              {onToggleFullscreen && (
                <button
                  onClick={onToggleFullscreen}
                  className="touch-btn w-9 h-9 rounded-lg bg-[#140e09] border border-amber-900/60 hover:bg-amber-950/60 text-amber-200 flex items-center justify-center"
                  title="Pantalla completa"
                >
                  {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
                </button>
              )}
            </div>
          </div>

          {/* Primary Segmented Navigation Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#140e09] border border-amber-900/60 overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'map', label: isPhone ? 'Mapa' : 'Mapa del Reino' },
                { id: 'heroes', label: isPhone ? 'Héroes' : 'Héroes y Equipo' },
                { id: 'squad', label: 'Cuartel' },
                { id: 'achievements', label: 'Logros' },
              ] as Array<{ id: CampaignTab; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setCampaignTab(tab.id)}
                className={`touch-btn flex-1 lg:flex-none min-h-[38px] lg:min-h-0 px-3 sm:px-3.5 py-1.5 rounded-md text-xs font-bold transition whitespace-nowrap shrink-0 cursor-pointer ${
                  campaignTab === tab.id
                    ? 'bg-amber-500 text-[#1b1108] shadow'
                    : 'text-amber-200/80 hover:text-amber-100 hover:bg-amber-950/60'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Desktop Treasury & Utility */}
          <div className="hidden lg:flex items-center gap-4 text-xs font-bold tabular-nums shrink-0">
            <div className="flex items-center gap-1.5 text-amber-300">
              <Coins className="w-4 h-4 text-amber-400" />
              <span>{save.gold}</span>
            </div>
            <div className="flex items-center gap-1.5 text-sky-300">
              <Gem className="w-4 h-4 text-sky-400" />
              <span>{save.gems}</span>
            </div>
            <button
              onClick={handleToggleMute}
              className="p-2 rounded-lg bg-[#140e09] border border-amber-900/60 hover:bg-amber-950/60 text-amber-200"
              title="Sonido"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            {onToggleFullscreen && (
              <button
                onClick={onToggleFullscreen}
                className="p-2 rounded-lg bg-[#140e09] border border-amber-900/60 hover:bg-amber-950/60 text-amber-200"
                title="Pantalla completa"
              >
                {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>
        </div>

        {/* Achievement Toast */}
        {newAchievementToast && (
          <div className="px-4 sm:px-5 py-2 bg-amber-500/20 border-b border-amber-500/50 text-amber-200 text-xs font-bold flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-300 shrink-0" />
            <span>{newAchievementToast}</span>
          </div>
        )}

        {/* TAB 1: ILLUSTRATED CAMPAIGN WORLD MAP */}
        {campaignTab === 'map' && (
          <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
            {/* Interactive Parchment Continent + Mobile Hero Switcher */}
            <div className="flex-1 flex flex-col lg:relative min-w-0">
              <div className="relative flex-1 min-h-[270px] sm:min-h-[360px] lg:min-h-[380px] bg-[#1a2430] overflow-hidden">
                <img
                  src={WORLD_MAP_ART_URL}
                  alt="Mapa de las 6 Regiones del Reino"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#120c08]/70 via-transparent to-[#120c08]/35 pointer-events-none" />

                {/* Region Labels */}
                {REGIONS.map((reg) => (
                  <div
                    key={reg.id}
                    style={{ left: `${reg.mapX}%`, top: `${Math.max(8, reg.mapY - 12)}%` }}
                    className="absolute -translate-x-1/2 pointer-events-none text-center"
                  >
                    <span className="text-[10px] sm:text-[11px] font-serif font-extrabold tracking-wide text-amber-100 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] whitespace-nowrap">
                      {reg.order}. {reg.name}
                    </span>
                  </div>
                ))}

                {/* 12 Interactive Mission Pins */}
                {MISSIONS.map((m) => {
                  const unlocked = isMissionUnlocked(m, save);
                  const rec = save.missions[m.id];
                  const isSel = selectedMission.id === m.id;
                  return (
                    <button
                      key={m.id}
                      onClick={() => {
                        setSelectedMissionId(m.id);
                        guardianesAudio.playRecruit();
                      }}
                      style={{ left: `${m.mapX}%`, top: `${m.mapY}%` }}
                      title={`${m.name} (${m.subtitle})`}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 sm:w-9 sm:h-9 rounded-full flex items-center justify-center border-2 transition-transform cursor-pointer ${
                        isSel
                          ? 'scale-120 sm:scale-125 bg-amber-400 border-white text-[#1a1008] shadow-[0_0_18px_rgba(251,191,36,0.9)] z-20'
                          : rec?.completed
                          ? 'bg-emerald-600 border-amber-200 text-white hover:scale-110 z-10'
                          : unlocked
                          ? 'bg-red-600 border-amber-300 text-white hover:scale-110 z-10'
                          : 'bg-stone-800/90 border-stone-500 text-stone-400 opacity-75 z-10'
                      }`}
                    >
                      {unlocked ? (
                        <span className="text-xs font-extrabold tabular-nums">{m.index + 1}</span>
                      ) : (
                        <Lock className="w-3.5 h-3.5" />
                      )}
                      {rec?.completed && (
                        <div className="absolute -bottom-3.5 flex items-center gap-0.5">
                          {[1, 2, 3].map((st) => (
                            <Star
                              key={st}
                              className={`w-2.5 h-2.5 ${
                                st <= rec.stars ? 'text-amber-300 fill-amber-300' : 'text-stone-600'
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Quick Hero Switcher: stacked cleanly below map on mobile/tablet, overlay on desktop */}
              <div className="relative lg:absolute lg:bottom-3 lg:left-3 lg:right-3 flex items-center justify-between gap-2 bg-[#160f0a] lg:bg-[#160f0a]/90 border-t lg:border border-amber-800/70 lg:rounded-xl px-3 py-2.5 lg:py-2 z-20">
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar w-full">
                  {HERO_ORDER.map((hId) => {
                    const prof = save.heroes[hId];
                    const def = HERO_CLASSES[hId];
                    const active = save.selectedHeroId === hId;
                    return (
                      <button
                        key={hId}
                        onClick={() => {
                          if (prof.unlocked) {
                            persistSave((prev) => ({ ...prev, selectedHeroId: hId }));
                            setInspectHeroId(hId);
                          } else {
                            setInspectHeroId(hId);
                            setCampaignTab('heroes');
                          }
                        }}
                        className={`touch-btn flex items-center gap-2 px-2.5 py-1.5 lg:py-1 rounded-lg border transition shrink-0 cursor-pointer ${
                          active
                            ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                            : prof.unlocked
                            ? 'bg-[#221710] border-amber-900/50 text-amber-200/80 hover:border-amber-600'
                            : 'bg-[#1a130e] border-stone-700 text-stone-400 opacity-75'
                        }`}
                      >
                        <GuardianesHeroPortrait heroId={hId} className="w-7 h-7" />
                        <div className="text-left leading-tight">
                          <div className="text-[11px] font-bold whitespace-nowrap">{def.name}</div>
                          <div className="text-[10px] opacity-80 tabular-nums">
                            {prof.unlocked ? `Nv.${prof.level}` : 'Bloqueado'}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Mission Briefing Sidebar */}
            <div className="w-full lg:w-[340px] bg-[#1e150f] border-t lg:border-t-0 lg:border-l border-amber-900/70 p-4 sm:p-5 flex flex-col justify-between gap-4 lg:overflow-y-auto shrink-0">
              <div className="space-y-4">
                <div>
                  <div className="text-xs font-semibold text-amber-400">
                    {selectedMission.subtitle} · {selectedMission.difficulty}
                  </div>
                  <h3 className="font-serif text-xl font-extrabold text-amber-100 mt-0.5">
                    {selectedMission.name}
                  </h3>
                  <p className="text-xs text-amber-100/80 mt-2 leading-relaxed">
                    {selectedMission.description}
                  </p>
                </div>

                <div className="border-t border-amber-900/50 pt-3 space-y-2 text-xs">
                  <div className="flex justify-between gap-2">
                    <span className="text-amber-200/70">Región</span>
                    <span className="font-bold text-amber-100 text-right">{selectedRegion.name}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-amber-200/70">Jefe Regional</span>
                    <span className="font-bold text-rose-300 text-right">{selectedBoss?.name}</span>
                  </div>
                  <div className="flex justify-between gap-2 tabular-nums">
                    <span className="text-amber-200/70">Objetivos</span>
                    <span className="font-semibold text-amber-100 text-right">
                      {selectedMission.campCount} Campamentos · {selectedMission.villagerCount} Aldeanos
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 tabular-nums">
                    <span className="text-amber-200/70">Recompensa</span>
                    <span className="font-bold text-amber-300 text-right">
                      +{selectedMission.rewardGold} Oro · +{selectedMission.rewardGems} Gemas
                    </span>
                  </div>
                </div>

                {/* Active Hero Quick Summary */}
                <div className="border-t border-amber-900/50 pt-3 flex items-center gap-3">
                  <GuardianesHeroPortrait heroId={save.selectedHeroId} className="w-12 h-12 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-amber-100 truncate">
                      {activeHeroDef.heroName} — {activeHeroDef.name}
                    </div>
                    <div className="text-[11px] text-amber-300/80 tabular-nums">
                      Nv.{save.heroes[save.selectedHeroId].level} · Escuadrón máx. {getMaxSquadCap(save)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <button
                  disabled={!missionUnlocked}
                  onClick={() => startMission(selectedMission)}
                  className={`touch-btn w-full min-h-[48px] py-3.5 px-4 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 transition whitespace-nowrap cursor-pointer ${
                    missionUnlocked
                      ? 'bg-gradient-to-b from-amber-400 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-[#1b1108] shadow-lg border border-amber-200/80'
                      : 'bg-stone-800 text-stone-400 border border-stone-700 cursor-not-allowed'
                  }`}
                >
                  {missionUnlocked ? (
                    <>
                      <Swords className="w-4 h-4" />
                      <span>Iniciar Misión {selectedMission.index + 1}</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>Completa la Misión {selectedMission.index}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: 6 HEROES, BASE STATS, XP & LEVELING + EQUIPMENT FORGE */}
        {campaignTab === 'heroes' && (
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto lg:overflow-hidden">
            {/* Left Hero Roster (All 6 Classes) */}
            <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-amber-900/60 p-3.5 sm:p-4 lg:overflow-y-auto space-y-2">
              <div className="flex items-center justify-between gap-2 pb-1">
                <span className="font-serif text-xs font-bold uppercase tracking-wider text-amber-300/90">
                  6 Clases de Héroes
                </span>
                <div className="flex items-center gap-1 p-0.5 rounded-md bg-[#140e09] border border-amber-900/60">
                  <button
                    onClick={() => setHeroViewMode('sheet')}
                    className={`px-2 py-1 rounded text-[10px] font-bold transition cursor-pointer ${
                      heroViewMode === 'sheet'
                        ? 'bg-amber-500 text-[#1b1108]'
                        : 'text-amber-200/75 hover:text-amber-100'
                    }`}
                  >
                    Ficha
                  </button>
                  <button
                    onClick={() => setHeroViewMode('compare')}
                    className={`px-2 py-1 rounded text-[10px] font-bold transition cursor-pointer ${
                      heroViewMode === 'compare'
                        ? 'bg-amber-500 text-[#1b1108]'
                        : 'text-amber-200/75 hover:text-amber-100'
                    }`}
                  >
                    Comparar 6
                  </button>
                </div>
              </div>

              {HERO_ORDER.map((hId) => {
                const def = HERO_CLASSES[hId];
                const prof = normalizeHeroProfile(save.heroes[hId]);
                const bd = computeHeroBreakdown(hId, save);
                const isSel = inspectHeroId === hId;
                const isActive = save.selectedHeroId === hId;
                return (
                  <button
                    key={hId}
                    onClick={() => {
                      setInspectHeroId(hId);
                      setHeroViewMode('sheet');
                    }}
                    className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition cursor-pointer ${
                      isSel
                        ? 'bg-amber-950/70 border-amber-400'
                        : 'bg-[#201610] border-amber-900/40 hover:border-amber-700'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <GuardianesHeroPortrait heroId={hId} className="w-12 h-12" />
                      <span className="absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded bg-amber-500 text-[#1b1108] text-[9px] font-extrabold tabular-nums border border-amber-200">
                        Nv.{prof.level}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-serif font-bold text-sm text-amber-100 truncate">
                          {def.heroName}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {prof.unlocked && prof.attributePoints > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-400/60 text-[10px] font-extrabold text-amber-300 tabular-nums">
                              +{prof.attributePoints} pts
                            </span>
                          )}
                          {isActive && (
                            <span className="text-[11px] font-bold text-emerald-300 whitespace-nowrap">
                              Activo
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-xs text-amber-300/85">
                        {def.name} · {def.role}
                      </div>
                      {prof.unlocked ? (
                        <div className="mt-1.5 space-y-1">
                          <div className="flex items-center justify-between text-[10px] text-amber-200/75 tabular-nums">
                            <span>{bd.rankTitle}</span>
                            <span>
                              {bd.isMaxLevel
                                ? 'NIVEL MÁX.'
                                : `XP ${prof.xp}/${bd.xpToNext}`}
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-stone-900 border border-amber-900/50 overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-300"
                              style={{ width: `${bd.xpProgressPct}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="text-[11px] text-stone-400 tabular-nums mt-1">
                          Desbloqueo: {def.unlockCost} Oro o Misión {def.unlockMissionIndex}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right Inspected Hero Sheet OR 6-Class Comparison Table */}
            <div className="lg:col-span-8 p-5 overflow-y-auto space-y-5">
              {heroViewMode === 'compare' ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-900/50 pb-3">
                    <div>
                      <h3 className="font-serif text-lg font-extrabold text-amber-100">
                        Estadísticas Base y Crecimiento por Nivel — 6 Clases
                      </h3>
                      <p className="text-xs text-amber-200/75 mt-0.5">
                        Compara atributos base (Nivel 1), ganancia por nivel y progreso actual de cada clase. Haz clic en una fila para abrir su ficha.
                      </p>
                    </div>
                    <button
                      onClick={() => setHeroViewMode('sheet')}
                      className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-500/50 text-xs font-bold text-amber-200 cursor-pointer"
                    >
                      Volver a Ficha
                    </button>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-amber-900/60 bg-[#1a120c]">
                    <table className="w-full text-left text-xs tabular-nums">
                      <thead className="bg-[#241911] text-amber-300/90 border-b border-amber-900/60">
                        <tr>
                          <th className="py-2.5 px-3 font-serif">Clase</th>
                          <th className="py-2.5 px-2 text-center">Nivel</th>
                          <th className="py-2.5 px-2 text-right">Salud (Base/+Nv)</th>
                          <th className="py-2.5 px-2 text-right">Maná (Base/+Nv)</th>
                          <th className="py-2.5 px-2 text-right">Ataque (Base/+Nv)</th>
                          <th className="py-2.5 px-2 text-right">Armad. (Base/+Nv)</th>
                          <th className="py-2.5 px-2 text-right">Vel. (+Nv)</th>
                          <th className="py-2.5 px-3 text-right">Crít. (+Nv)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-amber-900/40">
                        {HERO_ORDER.map((hId) => {
                          const d = HERO_CLASSES[hId];
                          const p = normalizeHeroProfile(save.heroes[hId]);
                          const b = computeHeroBreakdown(hId, save);
                          return (
                            <tr
                              key={hId}
                              onClick={() => {
                                setInspectHeroId(hId);
                                setHeroViewMode('sheet');
                              }}
                              className="hover:bg-amber-950/50 transition cursor-pointer"
                            >
                              <td className="py-2.5 px-3">
                                <div className="flex items-center gap-2">
                                  <GuardianesHeroPortrait heroId={hId} className="w-8 h-8 shrink-0" />
                                  <div>
                                    <div className="font-bold text-amber-100">{d.name}</div>
                                    <div className="text-[10px] text-amber-300/75">{d.role}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-2.5 px-2 text-center">
                                <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 font-extrabold text-amber-200">
                                  Nv.{p.level}
                                </span>
                                <div className="text-[10px] text-amber-200/65 mt-0.5">
                                  {b.isMaxLevel ? 'MÁX' : `${b.xpProgressPct}% XP`}
                                </div>
                              </td>
                              <td className="py-2.5 px-2 text-right">
                                <div className="font-bold text-emerald-300">{b.total.maxHp}</div>
                                <div className="text-[10px] text-amber-200/65">
                                  {d.baseStats.maxHp} (+{d.perLevel.maxHp})
                                </div>
                              </td>
                              <td className="py-2.5 px-2 text-right">
                                <div className="font-bold text-sky-300">{b.total.maxMana}</div>
                                <div className="text-[10px] text-amber-200/65">
                                  {d.baseStats.maxMana} (+{d.perLevel.maxMana})
                                </div>
                              </td>
                              <td className="py-2.5 px-2 text-right">
                                <div className="font-bold text-amber-300">{b.total.attack}</div>
                                <div className="text-[10px] text-amber-200/65">
                                  {d.baseStats.attack} (+{d.perLevel.attack})
                                </div>
                              </td>
                              <td className="py-2.5 px-2 text-right">
                                <div className="font-bold text-stone-200">{b.total.armor}</div>
                                <div className="text-[10px] text-amber-200/65">
                                  {d.baseStats.armor} (+{d.perLevel.armor})
                                </div>
                              </td>
                              <td className="py-2.5 px-2 text-right">
                                <div className="font-bold text-teal-300">{b.total.speed}</div>
                                <div className="text-[10px] text-amber-200/65">
                                  {d.baseStats.speed} (+{d.perLevel.speed})
                                </div>
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                <div className="font-bold text-rose-300">
                                  {Math.round(b.total.critChance * 100)}%
                                </div>
                                <div className="text-[10px] text-amber-200/65">
                                  {Math.round(d.baseStats.critChance * 100)}% (+{(d.perLevel.critChance * 100).toFixed(1)}%)
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <>
              {/* Hero Header & XP Progression Bar */}
              <div className="space-y-3 border-b border-amber-900/50 pb-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="relative shrink-0">
                      <GuardianesHeroPortrait heroId={inspectHeroId} className="w-16 h-16" />
                      <span className="absolute -bottom-1 -right-1 px-2 py-0.5 rounded bg-amber-500 text-[#1b1108] text-xs font-extrabold tabular-nums border border-amber-200 shadow">
                        Nv.{inspectedProf.level}
                      </span>
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-serif text-xl font-extrabold text-amber-100">
                          {inspectedDef.heroName} — {inspectedDef.name}
                        </h3>
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-[11px] font-bold text-amber-300">
                          {inspectedBreakdown.rankTitle}
                        </span>
                      </div>
                      <p className="text-xs text-amber-200/80 max-w-lg mt-1">{inspectedDef.description}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => handleUnlockOrSelectHero(inspectHeroId)}
                    disabled={!inspectedProf.unlocked && save.gold < inspectedDef.unlockCost}
                    className={`px-4 py-2.5 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition ${
                      save.selectedHeroId === inspectHeroId
                        ? 'bg-emerald-600/30 border border-emerald-400 text-emerald-200'
                        : inspectedProf.unlocked
                        ? 'bg-amber-500 hover:bg-amber-400 text-[#1b1108]'
                        : save.gold >= inspectedDef.unlockCost
                        ? 'bg-amber-500 hover:bg-amber-400 text-[#1b1108]'
                        : 'bg-stone-800 text-stone-400 cursor-not-allowed'
                    }`}
                  >
                    {save.selectedHeroId === inspectHeroId
                      ? 'Héroe Seleccionado'
                      : inspectedProf.unlocked
                      ? 'Elegir Héroe'
                      : `Desbloquear (${inspectedDef.unlockCost} Oro)`}
                  </button>
                </div>

                {/* Experience & Level Bar */}
                <div className="p-3 rounded-xl bg-[#201610] border border-amber-900/60 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                    <div className="flex items-center gap-2 font-bold text-amber-200">
                      <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
                      <span>
                        Nivel {inspectedProf.level} / {HERO_MAX_LEVEL}
                      </span>
                      <span className="text-amber-300/60">·</span>
                      <span className="text-emerald-300">
                        Poder Habilidades +{Math.round((inspectedBreakdown.abilityPowerMultiplier - 1) * 100)}%
                      </span>
                    </div>
                    <span className="font-bold text-amber-300">
                      {inspectedBreakdown.isMaxLevel
                        ? `NIVEL MÁXIMO (${inspectedProf.totalXp} XP total)`
                        : `XP ${inspectedProf.xp} / ${inspectedBreakdown.xpToNext} (${inspectedBreakdown.xpProgressPct}%)`}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-stone-950 border border-amber-900/70 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-600 via-amber-400 to-yellow-300 transition-all duration-300"
                      style={{ width: `${inspectedBreakdown.xpProgressPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Complete Base Stats + Level Growth + Equipment Breakdown */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-serif text-sm font-bold text-amber-200">
                    Estadísticas Base y Crecimiento por Nivel
                  </h4>
                  <span className="text-[11px] text-amber-300/75">
                    {inspectedBreakdown.isMaxLevel
                      ? 'Crecimiento completado'
                      : `Vista previa de subida a Nv.${inspectedProf.level + 1}`}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-2 tabular-nums">
                  {[
                    {
                      label: 'Salud',
                      val: `${inspectedStats.maxHp}`,
                      base: `${inspectedBreakdown.base.maxHp}`,
                      lvGain: inspectedBreakdown.fromLevel.maxHp,
                      extra: inspectedBreakdown.fromAttributes.maxHp + inspectedBreakdown.fromEquipment.maxHp,
                      nextDelta: inspectedBreakdown.nextLevelDelta.maxHp > 0 ? `+${inspectedBreakdown.nextLevelDelta.maxHp}` : null,
                      color: 'text-emerald-300',
                    },
                    {
                      label: 'Maná',
                      val: `${inspectedStats.maxMana}`,
                      base: `${inspectedBreakdown.base.maxMana}`,
                      lvGain: inspectedBreakdown.fromLevel.maxMana,
                      extra: inspectedBreakdown.fromAttributes.maxMana + inspectedBreakdown.fromEquipment.maxMana,
                      nextDelta: inspectedBreakdown.nextLevelDelta.maxMana > 0 ? `+${inspectedBreakdown.nextLevelDelta.maxMana}` : null,
                      color: 'text-sky-300',
                    },
                    {
                      label: 'Ataque',
                      val: `${inspectedStats.attack}`,
                      base: `${inspectedBreakdown.base.attack}`,
                      lvGain: inspectedBreakdown.fromLevel.attack,
                      extra: inspectedBreakdown.fromAttributes.attack + inspectedBreakdown.fromEquipment.attack,
                      nextDelta: inspectedBreakdown.nextLevelDelta.attack > 0 ? `+${inspectedBreakdown.nextLevelDelta.attack}` : null,
                      color: 'text-amber-300',
                    },
                    {
                      label: 'Armadura',
                      val: `${inspectedStats.armor}`,
                      base: `${inspectedBreakdown.base.armor}`,
                      lvGain: inspectedBreakdown.fromLevel.armor,
                      extra: inspectedBreakdown.fromAttributes.armor + inspectedBreakdown.fromEquipment.armor,
                      nextDelta: inspectedBreakdown.nextLevelDelta.armor > 0 ? `+${inspectedBreakdown.nextLevelDelta.armor}` : null,
                      color: 'text-stone-200',
                    },
                    {
                      label: 'Velocidad',
                      val: `${inspectedStats.speed}`,
                      base: `${inspectedBreakdown.base.speed}`,
                      lvGain: inspectedBreakdown.fromLevel.speed,
                      extra: inspectedBreakdown.fromAttributes.speed + inspectedBreakdown.fromEquipment.speed,
                      nextDelta: inspectedBreakdown.nextLevelDelta.speed > 0 ? `+${inspectedBreakdown.nextLevelDelta.speed}` : null,
                      color: 'text-teal-300',
                    },
                    {
                      label: 'Crítico',
                      val: `${Math.round(inspectedStats.critChance * 100)}%`,
                      base: `${Math.round(inspectedBreakdown.base.critChance * 100)}%`,
                      lvGain: Math.round(inspectedBreakdown.fromLevel.critChance * 100),
                      extra: Math.round((inspectedBreakdown.fromAttributes.critChance + inspectedBreakdown.fromEquipment.critChance) * 100),
                      nextDelta:
                        inspectedBreakdown.nextLevelDelta.critChance > 0
                          ? `+${(inspectedBreakdown.nextLevelDelta.critChance * 100).toFixed(1)}%`
                          : null,
                      color: 'text-rose-300',
                    },
                    {
                      label: 'Regen. MP',
                      val: `${inspectedStats.manaRegen.toFixed(1)}/s`,
                      base: `${inspectedBreakdown.base.manaRegen}`,
                      lvGain: inspectedBreakdown.fromLevel.manaRegen,
                      extra: inspectedBreakdown.fromAttributes.manaRegen,
                      nextDelta:
                        inspectedBreakdown.nextLevelDelta.manaRegen > 0
                          ? `+${inspectedBreakdown.nextLevelDelta.manaRegen.toFixed(1)}`
                          : null,
                      color: 'text-indigo-300',
                    },
                  ].map((s) => (
                    <div
                      key={s.label}
                      className="p-2.5 rounded-lg bg-[#201610] border border-amber-900/50 flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] text-amber-300/75">{s.label}</span>
                        {s.nextDelta && (
                          <span className="text-[9px] font-bold text-emerald-400">
                            {s.nextDelta}
                          </span>
                        )}
                      </div>
                      <div className={`text-base font-extrabold mt-0.5 ${s.color}`}>{s.val}</div>
                      <div className="text-[9.5px] text-amber-200/65 mt-1 leading-tight">
                        Base {s.base}
                        {s.lvGain > 0 ? ` · +${s.lvGain} Nv` : ''}
                        {s.extra > 0 ? ` · +${s.extra} Bon` : ''}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Level-Up Attribute Points & Camp XP Training Tomes */}
              {inspectedProf.unlocked && (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  {/* Attribute Points Allocation */}
                  <div className="p-3.5 rounded-xl bg-[#201610] border border-amber-900/60 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h4 className="font-serif text-sm font-bold text-amber-200 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                          <span>Puntos de Atributo</span>
                        </h4>
                        <div className="text-[10.5px] text-amber-200/70">
                          +{ATTRIBUTE_POINTS_PER_LEVEL} puntos al subir cada nivel
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-xs font-extrabold text-amber-300 tabular-nums">
                          Disponibles: {inspectedProf.attributePoints}
                        </span>
                        {(inspectedProf.attributes.vitality +
                          inspectedProf.attributes.might +
                          inspectedProf.attributes.wisdom +
                          inspectedProf.attributes.agility) > 0 && (
                          <button
                            onClick={() => handleResetAttributes(inspectHeroId)}
                            className="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 text-[10px] font-bold text-amber-200 border border-amber-900/60 cursor-pointer"
                            title="Restablecer puntos asignados gratis"
                          >
                            Reiniciar
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {HERO_ATTRIBUTES_ORDER.map((attrId) => {
                        const meta = HERO_ATTRIBUTES_META[attrId];
                        const pts = inspectedProf.attributes[attrId];
                        const canSpend = inspectedProf.attributePoints > 0;
                        return (
                          <div
                            key={attrId}
                            className="p-2 rounded-lg bg-[#160f0a] border border-amber-900/45 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-amber-100 flex items-center gap-1.5">
                                <span style={{ color: meta.accentColor }}>{meta.name}</span>
                                <span className="text-[10px] text-amber-300/80 tabular-nums">
                                  ({pts})
                                </span>
                              </div>
                              <div className="text-[10px] text-amber-200/65 truncate">
                                {meta.perPointLabel}
                              </div>
                            </div>
                            <button
                              onClick={() => handleAllocateAttribute(inspectHeroId, attrId)}
                              disabled={!canSpend}
                              className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 transition cursor-pointer ${
                                canSpend
                                  ? 'bg-amber-500 hover:bg-amber-400 text-[#1b1108]'
                                  : 'bg-stone-800 text-stone-600 cursor-not-allowed'
                              }`}
                              title={`Asignar 1 punto a ${meta.name}`}
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Camp Training Tomes */}
                  <div className="p-3.5 rounded-xl bg-[#201610] border border-amber-900/60 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h4 className="font-serif text-sm font-bold text-amber-200 flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-sky-400" />
                          <span>Entrenamiento Real (XP)</span>
                        </h4>
                        <div className="text-[10.5px] text-amber-200/70">
                          Usa oro para subir de nivel al héroe en el cuartel
                        </div>
                      </div>
                      <span className="text-xs font-bold text-amber-300 tabular-nums">
                        {save.gold} Oro
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {HERO_TRAINING_TOMES.map((tome) => {
                        const disabled =
                          inspectedBreakdown.isMaxLevel || save.gold < tome.goldCost;
                        return (
                          <div
                            key={tome.id}
                            className="px-2.5 py-2 rounded-lg bg-[#160f0a] border border-amber-900/45 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-amber-100 truncate">
                                {tome.name}{' '}
                                <span className="text-sky-300 tabular-nums">+{tome.xpAmount} XP</span>
                              </div>
                              <div className="text-[10px] text-amber-200/65 truncate">
                                {tome.description}
                              </div>
                            </div>
                            <button
                              onClick={() =>
                                handleTrainHeroWithTome(inspectHeroId, tome.xpAmount, tome.goldCost)
                              }
                              disabled={disabled}
                              className={`px-2.5 py-1 rounded-md text-[11px] font-extrabold whitespace-nowrap shrink-0 tabular-nums transition cursor-pointer ${
                                disabled
                                  ? 'bg-stone-800 text-stone-500 cursor-not-allowed'
                                  : 'bg-sky-500 hover:bg-sky-400 text-[#0c1520]'
                              }`}
                            >
                              {inspectedBreakdown.isMaxLevel ? 'Máx.' : `${tome.goldCost} Oro`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* 3 Hero Abilities */}
              <div className="space-y-2">
                <h4 className="font-serif text-sm font-bold text-amber-200">
                  Habilidades Especiales{' '}
                  <span className="text-xs font-sans font-semibold text-emerald-300">
                    (Escala x{inspectedBreakdown.abilityPowerMultiplier.toFixed(2)} por Nivel {inspectedProf.level})
                  </span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {inspectedDef.abilities.map((ab) => (
                    <div
                      key={ab.id}
                      className="p-3 rounded-xl bg-[#201610] border border-amber-900/60 flex items-start gap-2.5"
                    >
                      <div className="w-11 h-11 rounded-lg overflow-hidden border-2 border-[#cbd5e1] shrink-0 shadow-md">
                        <GuardianesAbilityIcon icon={ab.icon} className="w-full h-full block" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-1 text-xs font-bold">
                          <span className="text-amber-100 truncate">
                            [{ab.key}] {ab.name}
                          </span>
                          <span className="text-sky-300 tabular-nums shrink-0">{ab.manaCost} MP</span>
                        </div>
                        <p className="text-[11px] text-amber-200/75 leading-relaxed">{ab.description}</p>
                        <div className="text-[10px] text-amber-400/80 tabular-nums">
                          Recarga: {ab.cooldown}s
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Equipped Slots & Forge Armory */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-serif text-sm font-bold text-amber-200">
                    Armería y Equipo (Ranuras: Arma · Armadura · Reliquia)
                  </h4>
                  <span className="text-xs text-amber-300 font-bold tabular-nums">
                    Tu Oro: {save.gold}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {EQUIPMENT_CATALOG.map((item) => {
                    const owned = save.inventory.includes(item.id);
                    const equipped = inspectedProf.equipment[item.slot] === item.id;
                    const rar = RARITY_STYLES[item.rarity];
                    const canBuy = save.gold >= item.cost;
                    return (
                      <div
                        key={item.id}
                        className={`p-3 rounded-lg bg-[#201610] border flex items-center justify-between gap-3 ${
                          equipped ? 'border-amber-400 bg-amber-950/40' : rar.border
                        }`}
                      >
                        <div className="min-w-0">
                          <div className={`text-xs font-bold truncate ${rar.color}`}>
                            {item.name}
                          </div>
                          <div className="text-[11px] text-amber-200/70">
                            {SLOT_LABELS[item.slot]} · {rar.label}
                          </div>
                          <div className="text-[10px] text-emerald-300/90 tabular-nums mt-0.5">
                            {Object.entries(item.bonuses)
                              .map(([k, v]) =>
                                k === 'critChance'
                                  ? `+${Math.round((v as number) * 100)}% Crít`
                                  : `+${v} ${
                                      k === 'attack'
                                        ? 'ATQ'
                                        : k === 'maxHp'
                                        ? 'HP'
                                        : k === 'maxMana'
                                        ? 'MP'
                                        : k === 'armor'
                                        ? 'ARM'
                                        : 'VEL'
                                    }`
                              )
                              .join(' · ')}
                          </div>
                        </div>

                        <button
                          onClick={() => handleBuyOrEquipItem(item.id)}
                          disabled={!owned && !canBuy}
                          className={`px-3 py-1.5 rounded-md text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition ${
                            equipped
                              ? 'bg-emerald-600 text-white'
                              : owned
                              ? 'bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border border-amber-500/60'
                              : canBuy
                              ? 'bg-amber-500 hover:bg-amber-400 text-[#1b1108]'
                              : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                          }`}
                        >
                          {equipped ? 'Equipado' : owned ? 'Equipar' : `${item.cost} Oro`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: SQUAD BARRACKS UPGRADES */}
        {campaignTab === 'squad' && (
          <div className="flex-1 p-6 overflow-y-auto space-y-5">
            <div>
              <h3 className="font-serif text-xl font-extrabold text-amber-100">
                Cuartel Real y Mejoras de Escuadrón
              </h3>
              <p className="text-xs text-amber-200/80 mt-1">
                Fortalece permanentemente a los soldados que reclutas en batalla y amplía la capacidad máxima de tu escuadrón.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(
                [
                  {
                    key: 'infantryLevel',
                    title: 'Infantería Real [Tecla R]',
                    desc: 'Aumenta la salud, armadura y ataque cuerpo a cuerpo de tus soldados de escudo y espada.',
                  },
                  {
                    key: 'archerLevel',
                    title: 'Arqueros del Bosque [Tecla T]',
                    desc: 'Mejora el daño y resistencia de los tiradores que apoyan a distancia.',
                  },
                  {
                    key: 'knightLevel',
                    title: 'Caballeros Templarios [Tecla Y]',
                    desc: 'Potencia a la guardia pesada con gran resistencia frente a troles y jefes.',
                  },
                  {
                    key: 'barracksLevel',
                    title: 'Cuartel y Murallas de la Fortaleza',
                    desc: `Aumenta el límite de escuadrón (+2 tropas por nivel, actual: ${getMaxSquadCap(save)}) y la salud de la Fortaleza.`,
                  },
                ] as const
              ).map((up) => {
                const lv = save.squadUpgrades[up.key];
                const cost = 120 + lv * 110;
                const maxed = lv >= 5;
                return (
                  <div
                    key={up.key}
                    className="p-4 rounded-xl bg-[#201610] border border-amber-900/60 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <h4 className="font-serif font-bold text-base text-amber-100">{up.title}</h4>
                        <span className="text-xs font-extrabold text-amber-300 tabular-nums">
                          Nivel {lv}/5
                        </span>
                      </div>
                      <p className="text-xs text-amber-200/75 mt-1.5 leading-relaxed">{up.desc}</p>
                      <div className="flex gap-1.5 mt-3">
                        {[1, 2, 3, 4, 5].map((step) => (
                          <div
                            key={step}
                            className={`h-2 flex-1 rounded-sm ${
                              step <= lv ? 'bg-amber-400' : 'bg-stone-800'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <button
                      disabled={maxed || save.gold < cost}
                      onClick={() => handleUpgradeSquad(up.key)}
                      className={`py-2.5 px-4 rounded-lg text-xs font-extrabold whitespace-nowrap cursor-pointer transition ${
                        maxed
                          ? 'bg-emerald-900/50 text-emerald-300 border border-emerald-700 cursor-default'
                          : save.gold >= cost
                          ? 'bg-amber-500 hover:bg-amber-400 text-[#1b1108]'
                          : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                      }`}
                    >
                      {maxed ? 'Nivel Máximo Alcanzado' : `Mejorar a Nivel ${lv + 1} (${cost} Oro)`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: ACHIEVEMENTS */}
        {campaignTab === 'achievements' && (
          <div className="flex-1 p-6 overflow-y-auto space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-xl font-extrabold text-amber-100">
                  Logros del Reino ({save.achievements.length}/{GUARDIANES_ACHIEVEMENTS.length})
                </h3>
                <p className="text-xs text-amber-200/80 mt-1">
                  Los logros se otorgan automáticamente al cumplir hazañas y entregan oro y gemas para tu campaña.
                </p>
              </div>
              <div className="text-xs text-amber-200/80 tabular-nums text-right">
                Enemigos derrotados: <strong>{save.stats.enemiesDefeated}</strong> · Jefes: <strong>{save.stats.bossesDefeated}</strong>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {GUARDIANES_ACHIEVEMENTS.map((ach) => {
                const done = save.achievements.includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`p-4 rounded-xl border flex items-center justify-between gap-4 ${
                      done
                        ? 'bg-emerald-950/35 border-emerald-600/60'
                        : 'bg-[#201610] border-amber-900/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {done ? (
                          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <Award className="w-4 h-4 text-amber-400/70 shrink-0" />
                        )}
                        <h4 className="font-serif font-bold text-sm text-amber-100 truncate">
                          {ach.title}
                        </h4>
                      </div>
                      <p className="text-xs text-amber-200/75 mt-1">{ach.description}</p>
                      <div className="text-[11px] text-amber-300/85 tabular-nums mt-1">
                        Recompensa: +{ach.rewardGold} Oro · +{ach.rewardGems} Gemas
                      </div>
                    </div>
                    <div className="text-xs font-extrabold tabular-nums text-right shrink-0 text-amber-200">
                      {done ? 'Completado' : ach.progressText(save)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 3. ACTIVE GAMEPLAY VIEWPORT + FANTASY HUD
  // =========================================================================
  const heroDef = HERO_CLASSES[save.selectedHeroId];
  const squadSpecs = getSquadSpecs(save);
  const maxSquadCap = getMaxSquadCap(save);
  const nextMission = MISSIONS[(simRef.current?.mission.index ?? 0) + 1] ?? null;

  return (
    <div
      ref={hostRef}
      className="relative w-full h-full min-h-[300px] lg:h-[700px] rounded-xl overflow-hidden bg-[#16100b] select-none border border-amber-800/70 shadow-2xl"
    >
      {/* Live HTML5 Canvas Battlefield */}
      <canvas
        ref={canvasRef}
        onPointerMove={updateAimFromPointer}
        onPointerDown={handleCanvasPointerDown}
        onPointerUp={handleCanvasPointerUp}
        onPointerLeave={handleCanvasPointerUp}
        onContextMenu={(e) => e.preventDefault()}
        className="w-full h-full block cursor-crosshair touch-none"
      />

      {/* =====================================================================
          MOBILE & TABLET RESPONSIVE HUD (Zero Overlaps, Thumb Joystick + Drawers)
          ===================================================================== */}
      {hud && isTouchHud && (
        <>
          {/* SINGLE-ROW NON-OVERLAPPING TOP STATUS BAR */}
          <div className="absolute top-0 inset-x-0 z-20 p-1.5 sm:p-2 flex items-start justify-between gap-1.5 pointer-events-none">
            {/* Compact Hero Portrait + HP / MP */}
            <div className="pointer-events-auto flex items-center gap-1.5 bg-[#120d0a]/90 border border-amber-600/70 rounded-xl px-1.5 py-1 shadow-lg min-w-0">
              <div className="rounded-lg p-[1.5px] bg-gradient-to-b from-amber-300 to-amber-800 shrink-0">
                <GuardianesHeroPortrait
                  heroId={save.selectedHeroId}
                  frame="square"
                  className={isPhone ? 'w-9 h-9 block' : 'w-11 h-11 block'}
                />
              </div>
              <div className={isPhone ? 'w-[96px] space-y-1' : 'w-[132px] space-y-1'}>
                <div className="flex items-center justify-between text-[10px] font-black text-amber-100 leading-none tabular-nums">
                  <span>Nv.{hud.level}</span>
                  <span className="text-amber-300 truncate max-w-[66px]">{heroDef.heroName.split(' ')[0]}</span>
                </div>
                <div className="relative h-3.5 rounded-full bg-[#1a0d0a] border border-red-950 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-red-700 to-red-500"
                    style={{ width: `${Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100))}%` }}
                  />
                  <span className="absolute inset-0 flex items-center justify-center text-[9px] font-black text-white tabular-nums">
                    {hud.hp}/{hud.maxHp}
                  </span>
                </div>
                <div className="relative h-3 rounded-full bg-[#0b1322] border border-sky-950 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-700 to-sky-400"
                    style={{ width: `${Math.max(0, Math.min(100, (hud.mana / Math.max(1, hud.maxMana)) * 100))}%` }}
                  />
                  <span className="absolute inset-0 flex items-center justify-center text-[8.5px] font-black text-white tabular-nums">
                    {hud.mana}/{hud.maxMana}
                  </span>
                </div>
              </div>
            </div>

            {/* Compact Resource & Wave Summary Pill */}
            <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 px-2 py-1.5 rounded-xl bg-[#120d0a]/90 border border-amber-500/50 text-[10.5px] sm:text-xs font-black text-white tabular-nums shadow-lg shrink-0">
              <span className="flex items-center gap-1 text-amber-300">
                <Coins className="w-3.5 h-3.5" />
                {hud.gold}
              </span>
              <span className="text-amber-800">·</span>
              <span className="flex items-center gap-0.5 text-stone-100">
                <Skull className="w-3.5 h-3.5" />
                {hud.waveNumber}/{hud.totalWaves}
              </span>
              {!isPhone && (
                <>
                  <span className="text-amber-800">·</span>
                  <span className="flex items-center gap-0.5 text-emerald-300">
                    <Shield className="w-3.5 h-3.5" />
                    {Math.round((hud.fortressHp / Math.max(1, hud.fortressMaxHp)) * 100)}%
                  </span>
                </>
              )}
            </div>

            {/* Compact Map/Objectives + Pause Buttons */}
            <div className="pointer-events-auto flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setMobileObjectivesOpen(true)}
                className="min-w-[40px] min-h-[40px] px-2 rounded-xl bg-[#1c130d]/92 border border-amber-400/70 text-amber-200 flex items-center justify-center gap-1 text-[11px] font-extrabold shadow-lg active:scale-95 cursor-pointer"
                title="Mapa y Objetivos"
              >
                <MapIcon className="w-4 h-4" />
                {!isPhone && <span>Obj.</span>}
              </button>
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="min-w-[40px] min-h-[40px] rounded-xl bg-[#1c130d]/92 border border-slate-300/70 text-white flex items-center justify-center shadow-lg active:scale-95 cursor-pointer"
                title="Pausa"
              >
                <Pause className="w-4 h-4 fill-current" />
              </button>
            </div>
          </div>

          {/* BOSS HP & ALERT BANNER (Centered cleanly beneath top bar) */}
          {(hud.bannerText || (hud.bossName && hud.bossAwakened && hud.bossHp > 0)) && (
            <div className="pointer-events-none absolute top-[58px] left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1 w-[min(92vw,320px)]">
              {hud.bossName && hud.bossAwakened && hud.bossHp > 0 && (
                <div className="w-full bg-[#1a0d0e]/94 border border-rose-500/85 rounded-xl px-2.5 py-1 shadow-xl">
                  <div className="flex items-center justify-between text-[10.5px] font-extrabold">
                    <span className="font-serif text-rose-200 truncate">{hud.bossName}</span>
                    <span className="text-rose-300 tabular-nums shrink-0">
                      {hud.bossHp}/{hud.bossMaxHp}
                    </span>
                  </div>
                  <div className="h-2 mt-0.5 rounded bg-stone-950 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-red-700 via-rose-500 to-orange-400"
                      style={{ width: `${Math.max(0, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100)}%` }}
                    />
                  </div>
                </div>
              )}
              {hud.bannerText && (
                <div
                  className="px-3 py-0.5 rounded-lg bg-[#160f0a]/92 border border-amber-500/80 text-[11px] font-extrabold shadow-lg text-center truncate max-w-full"
                  style={{ color: hud.bannerColor }}
                >
                  {hud.bannerText}
                </div>
              )}
            </div>
          )}

          {/* BOTTOM-LEFT: VIRTUAL THUMB JOYSTICK FOR HERO MOVEMENT */}
          <div className="absolute bottom-[max(0.6rem,env(safe-area-inset-bottom))] left-[max(0.6rem,env(safe-area-inset-left))] z-20">
            <VirtualTouchJoystick
              size={isShortLandscape ? 92 : isPhone ? 104 : 114}
              onChange={(nx, ny) => handleMobileJoystick(nx, ny)}
              accentBorderClass="border-amber-400"
            />
          </div>

          {/* BOTTOM-RIGHT: SQUAD DRAWER TRIGGER + ATTACK + 3 ABILITIES */}
          <div className="absolute bottom-[max(0.6rem,env(safe-area-inset-bottom))] right-[max(0.6rem,env(safe-area-inset-right))] z-20 flex flex-col items-end gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMobileSquadOpen(true)}
                className="min-h-[42px] px-3 rounded-xl bg-[#1a120c]/92 border-2 border-amber-400/80 text-amber-100 text-xs font-extrabold flex items-center gap-1.5 shadow-xl active:scale-95 cursor-pointer tabular-nums"
              >
                <Users className="w-4 h-4 text-sky-400" />
                <span>
                  Tropas {hud.squadCount}/{maxSquadCap}
                </span>
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // ignore
                  }
                  triggerMobileAutoAimAttack(true);
                }}
                onPointerUp={() => triggerMobileAutoAimAttack(false)}
                onPointerCancel={() => triggerMobileAutoAimAttack(false)}
                onLostPointerCapture={() => triggerMobileAutoAimAttack(false)}
                className="touch-btn min-w-[54px] min-h-[48px] px-3 rounded-2xl bg-gradient-to-b from-amber-400 to-amber-600 border-2 border-amber-100 text-[#1b1108] font-black text-xs flex items-center justify-center gap-1 shadow-xl active:scale-95 cursor-pointer"
              >
                <Swords className="w-4 h-4" />
                <span>Atacar</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              {heroDef.abilities.map((ab, idx) => {
                const cd = hud.abilityCds[idx as 0 | 1 | 2];
                const ready = cd <= 0 && hud.mana >= ab.manaCost && hud.heroRespawn <= 0;
                return (
                  <button
                    key={ab.id}
                    type="button"
                    onClick={() => {
                      if (simRef.current) {
                        triggerHeroAbility(
                          simRef.current,
                          idx as 0 | 1 | 2,
                          inputRef.current.aimWorldX,
                          inputRef.current.aimWorldY,
                          saveRef.current
                        );
                      }
                    }}
                    className={`touch-btn relative ${
                      isShortLandscape ? 'w-12 h-12' : 'w-14 h-14'
                    } rounded-2xl p-[2.5px] transition-transform active:scale-95 cursor-pointer ${
                      ready
                        ? 'bg-gradient-to-b from-[#fef08a] via-[#d97706] to-[#78350f] shadow-lg'
                        : 'bg-stone-600 opacity-70 grayscale-[45%]'
                    }`}
                  >
                    <div className="relative w-full h-full rounded-[13px] overflow-hidden border border-[#1a1008]">
                      <GuardianesAbilityIcon icon={ab.icon} className="w-full h-full block" />
                      <span className="absolute bottom-0 inset-x-0 bg-[#0b101d]/85 text-[9px] font-black text-sky-200 text-center tabular-nums">
                        {ab.manaCost}MP
                      </span>
                      {cd > 0 && (
                        <div className="absolute inset-0 bg-[#100a07]/80 flex items-center justify-center text-xs font-black text-amber-300 tabular-nums">
                          {cd.toFixed(1)}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* EXPANDABLE SHEET: MINIMAP, OBJECTIVES & HERO DETAILS */}
          <ExpandableSheet
            open={mobileObjectivesOpen}
            onClose={() => setMobileObjectivesOpen(false)}
            title={simRef.current?.mission.name ?? 'Objetivos de Misión'}
            subtitle={`Fortaleza ${Math.round((hud.fortressHp / Math.max(1, hud.fortressMaxHp)) * 100)}% · ${hud.enemiesKilled} bajas · ${hud.attack} ATQ / ${hud.armor} ARM`}
            accentClass="border-amber-700/80 bg-[#18110c]"
          >
            <div className="flex flex-col sm:flex-row gap-3 items-center">
              <div className="rounded-xl overflow-hidden border-2 border-[#d4a04a] bg-[#140e09] shrink-0">
                <canvas ref={minimapRef} width={196} height={116} className="block" />
              </div>
              <div className="flex-1 w-full space-y-1.5 text-xs text-amber-100 tabular-nums">
                <div className="flex justify-between p-2 rounded-lg bg-[#231810] border border-amber-900/60">
                  <span className="text-amber-200/80">Campamentos</span>
                  <strong className={hud.campsCaptured === hud.campsTotal ? 'text-emerald-400' : 'text-amber-200'}>
                    {hud.campsCaptured}/{hud.campsTotal}
                  </strong>
                </div>
                <div className="flex justify-between p-2 rounded-lg bg-[#231810] border border-amber-900/60">
                  <span className="text-amber-200/80">Aldeanos rescatados</span>
                  <strong className={hud.villagersRescued === hud.villagersTotal ? 'text-emerald-400' : 'text-amber-200'}>
                    {hud.villagersRescued}/{hud.villagersTotal}
                  </strong>
                </div>
                <div className="flex justify-between p-2 rounded-lg bg-[#231810] border border-amber-900/60">
                  <span className="text-amber-200/80">Cofres de tesoro</span>
                  <strong className="text-amber-300">
                    {hud.chestsOpened}/{hud.chestsTotal}
                  </strong>
                </div>
                <div className="flex justify-between p-2 rounded-lg bg-[#231810] border border-amber-900/60">
                  <span className="text-amber-200/80">Jefe de Región</span>
                  <strong className={hud.bossHp <= 0 ? 'text-emerald-400' : 'text-rose-300'}>
                    {hud.bossHp <= 0 ? 'Derrotado' : 'Activo'}
                  </strong>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 pt-2 border-t border-amber-900/60">
              <button
                type="button"
                onClick={handleToggleMute}
                className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#251a12] border border-amber-800 text-amber-100 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span>{muted ? 'Sonido OFF' : 'Sonido ON'}</span>
              </button>
              {onToggleFullscreen && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleFullscreen();
                    setMobileObjectivesOpen(false);
                  }}
                  className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#251a12] border border-amber-800 text-amber-100 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                  <span>{isFullscreen ? 'Salir Pantalla' : 'Pantalla Completa'}</span>
                </button>
              )}
            </div>
          </ExpandableSheet>

          {/* EXPANDABLE SHEET: SQUAD ORDERS & TROOP RECRUITMENT */}
          <ExpandableSheet
            open={mobileSquadOpen}
            onClose={() => setMobileSquadOpen(false)}
            title={`Escuadrón Real (${hud.squadCount}/${maxSquadCap})`}
            subtitle={`Oro disponible: ${hud.gold} · Comanda o recluta refuerzos`}
            accentClass="border-amber-700/80 bg-[#18110c]"
          >
            <div className="space-y-3">
              <div>
                <div className="text-[11px] font-extrabold text-amber-300 uppercase mb-1.5">
                  Orden Táctica del Escuadrón
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'follow', label: 'Seguir' },
                      { id: 'attack', label: 'Atacar' },
                      { id: 'defend', label: 'Defender' },
                    ] as Array<{ id: SquadStance; label: string }>
                  ).map((ord) => (
                    <button
                      key={ord.id}
                      type="button"
                      onClick={() => {
                        if (simRef.current) setSquadOrder(simRef.current, ord.id);
                      }}
                      className={`min-h-[44px] rounded-xl text-xs font-extrabold border cursor-pointer ${
                        hud.squadStance === ord.id
                          ? 'bg-amber-400 text-[#1a1008] border-amber-100'
                          : 'bg-[#251a12] text-amber-100 border-amber-900/70'
                      }`}
                    >
                      {ord.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-extrabold text-amber-300 uppercase mb-1.5">
                  Reclutar Tropas
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['footman', 'royal_archer', 'templar'] as const).map((ut) => {
                    const sp = squadSpecs[ut];
                    const canAfford = hud.gold >= sp.cost && hud.squadCount < maxSquadCap;
                    return (
                      <button
                        key={ut}
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          if (simRef.current) recruitSquadMember(simRef.current, ut, saveRef.current);
                        }}
                        className={`p-2 rounded-xl border-2 flex flex-col items-center gap-1.5 cursor-pointer transition ${
                          canAfford
                            ? 'bg-[#241911] border-amber-400/80 text-amber-100 active:scale-95'
                            : 'bg-[#1a130e] border-stone-700 text-stone-500 opacity-60 cursor-not-allowed'
                        }`}
                      >
                        <div className="w-12 h-12 rounded-xl overflow-hidden border border-amber-200/40 bg-[#121926]">
                          <GuardianesUnitIcon unitType={ut} className="w-full h-full block" />
                        </div>
                        <span className="text-[11px] font-extrabold leading-tight text-center truncate w-full">
                          {sp.name.split(' ')[0]}
                        </span>
                        <span className="flex items-center gap-1 text-[11px] font-black text-amber-300 tabular-nums">
                          <Coins className="w-3 h-3" />
                          {sp.cost}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </ExpandableSheet>
        </>
      )}

      {/* =====================================================================
          DESKTOP FULL FANTASY HUD (100% Preserved!)
          ===================================================================== */}
      {/* TOP-LEFT HUD: Golden-Trimmed Hero Portrait + Nv. Badge + Crimson Heart HP & Azure Lightning Mana Pills */}
      {hud && !isTouchHud && (
        <div className="absolute top-2.5 left-2.5 z-20 flex items-start gap-2.5">
          {/* Ornate Gold-Beveled Square Hero Portrait */}
          <div className="relative shrink-0 rounded-2xl p-[2.5px] bg-gradient-to-b from-[#fef08a] via-[#d97706] to-[#78350f] shadow-[0_6px_16px_rgba(0,0,0,0.8)] border border-[#1a1008]">
            <GuardianesHeroPortrait
              heroId={save.selectedHeroId}
              frame="square"
              className="w-[68px] h-[68px] block"
            />
          </div>

          {/* Level Header + Glossy Red HP & Blue Mana Pill Bars */}
          <div className="w-[172px] sm:w-[186px] space-y-1 pt-0.5">
            <div className="flex items-center justify-between leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
              <span className="text-sm font-black text-white tracking-wide">
                Nv. {hud.level}
              </span>
              <span className="text-[10.5px] font-bold text-amber-200 truncate max-w-[115px]">
                {heroDef.heroName}
              </span>
            </div>

            {/* Glossy Crimson Health Bar with Red Heart Icon */}
            <div className="relative flex items-center">
              <div className="relative z-10 -mr-2.5 w-6 h-6 rounded-full bg-gradient-to-b from-[#f87171] to-[#b91c1c] border-2 border-[#180d09] shadow-md flex items-center justify-center shrink-0">
                <Heart className="w-3.5 h-3.5 text-white fill-white" />
              </div>
              <div className="relative flex-1 h-[19px] rounded-full bg-[#1a0d0a]/95 border-2 border-[#180d09] overflow-hidden shadow-[0_3px_8px_rgba(0,0,0,0.75)]">
                <div
                  className="h-full bg-gradient-to-b from-[#ef4444] via-[#dc2626] to-[#991b1b] transition-all duration-100"
                  style={{ width: `${Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100))}%` }}
                />
                <span className="absolute inset-0 flex items-center justify-center text-[11px] font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] tabular-nums">
                  {hud.hp} / {hud.maxHp}
                </span>
              </div>
            </div>

            {/* Glossy Azure Mana Bar with Cyan Lightning Icon */}
            <div className="relative flex items-center">
              <div className="relative z-10 -mr-2.5 w-6 h-6 rounded-full bg-gradient-to-b from-[#7dd3fc] to-[#0284c7] border-2 border-[#0c1424] shadow-md flex items-center justify-center shrink-0">
                <Zap className="w-3.5 h-3.5 text-white fill-white" />
              </div>
              <div className="relative flex-1 h-[18px] rounded-full bg-[#0b1322]/95 border-2 border-[#0c1424] overflow-hidden shadow-[0_3px_8px_rgba(0,0,0,0.75)]">
                <div
                  className="h-full bg-gradient-to-b from-[#38bdf8] via-[#0284c7] to-[#0369a1] transition-all duration-100"
                  style={{ width: `${Math.max(0, Math.min(100, (hud.mana / Math.max(1, hud.maxMana)) * 100))}%` }}
                />
                <span className="absolute inset-0 flex items-center justify-center text-[10.5px] font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] tabular-nums">
                  {hud.mana} / {hud.maxMana}
                </span>
              </div>
            </div>

            {/* Compact XP Strip & Live Combat Stats */}
            <div className="flex items-center gap-1.5 pl-1">
              <div className="flex-1 h-1.5 rounded-full bg-[#120b07]/90 border border-amber-900/70 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-150"
                  style={{
                    width: `${
                      hud.level >= HERO_MAX_LEVEL
                        ? 100
                        : Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpToNext)) * 100))
                    }%`,
                  }}
                />
              </div>
              <span className="text-[9.5px] font-extrabold text-amber-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] tabular-nums whitespace-nowrap">
                {hud.attack} ATQ · {hud.armor} ARM
              </span>
            </div>
          </div>
        </div>
      )}

      {/* TOP-CENTER: Sleek Dark Resource Pill Bar (Desktop) */}
      {hud && !isTouchHud && (
        <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 pointer-events-none max-w-[430px]">
          <div className="flex items-center gap-2 sm:gap-2.5 tabular-nums">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#120d0a]/85 border-[1.5px] border-[#e2e8f0]/80 shadow-[0_3px_10px_rgba(0,0,0,0.7)]">
              <Coins className="w-4 h-4 text-amber-400" />
              <span className="text-xs sm:text-sm font-black text-white">{hud.gold}</span>
            </div>

            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#120d0a]/85 border-[1.5px] border-[#e2e8f0]/80 shadow-[0_3px_10px_rgba(0,0,0,0.7)]">
              <Gem className="w-4 h-4 text-sky-400 fill-sky-400/30" />
              <span className="text-xs sm:text-sm font-black text-white">{save.gems}</span>
            </div>

            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#120d0a]/85 border-[1.5px] border-[#e2e8f0]/80 shadow-[0_3px_10px_rgba(0,0,0,0.7)]">
              <Skull className="w-4 h-4 text-stone-100" />
              <span className="text-xs sm:text-sm font-black text-white">
                {hud.waveNumber} / {hud.totalWaves}
              </span>
            </div>

            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#120d0a]/85 border-[1.5px] border-[#e2e8f0]/80 shadow-[0_3px_10px_rgba(0,0,0,0.7)]">
              <Shield className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-xs font-black text-emerald-300">
                {Math.round((hud.fortressHp / Math.max(1, hud.fortressMaxHp)) * 100)}%
              </span>
            </div>
          </div>

          <div className="px-4 py-0.5 rounded-lg bg-gradient-to-b from-[#6b4220]/95 to-[#321b0a]/95 border border-[#e0ab52]/85 shadow-md flex items-center gap-2">
            <span className="font-serif text-[11px] font-extrabold text-amber-100 whitespace-nowrap">
              {simRef.current?.mission.name ?? 'Valle Esmeralda'}
            </span>
            <div className="flex items-center gap-0.5">
              {[
                hud.campsCaptured === hud.campsTotal && hud.campsTotal > 0,
                hud.villagersRescued === hud.villagersTotal && hud.villagersTotal > 0,
                hud.bossHp <= 0,
              ].map((lit, idx) => (
                <Star
                  key={idx}
                  className={`w-3 h-3 ${
                    lit ? 'text-amber-300 fill-amber-300' : 'text-amber-900/80 fill-[#1a0e06]'
                  }`}
                />
              ))}
            </div>
          </div>

          {hud.bossName && hud.bossAwakened && hud.bossHp > 0 && (
            <div className="w-[310px] sm:w-[360px] bg-[#1a0d0e]/94 border-2 border-rose-500/85 rounded-xl px-3.5 py-1.5 shadow-xl">
              <div className="flex items-center justify-between text-xs font-extrabold">
                <span className="font-serif text-rose-200 flex items-center gap-1.5">
                  <Crown className="w-3.5 h-3.5 text-amber-400" />
                  {hud.bossName}
                </span>
                <span className="text-rose-300 tabular-nums">
                  {hud.bossHp}/{hud.bossMaxHp}
                </span>
              </div>
              <div className="h-2.5 mt-1 rounded bg-stone-950 border border-rose-900 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-red-700 via-rose-500 to-orange-400 transition-all duration-100"
                  style={{ width: `${Math.max(0, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100)}%` }}
                />
              </div>
            </div>
          )}

          {hud.bannerText && (
            <div
              className="px-4 py-1 rounded-lg bg-[#160f0a]/92 border-2 border-amber-500/80 text-xs font-extrabold shadow-lg text-center"
              style={{ color: hud.bannerColor }}
            >
              {hud.bannerText}
            </div>
          )}
        </div>
      )}

      {/* TOP-RIGHT: Desktop Metallic Action Buttons + Framed Minimap & Objectives */}
      {hud && !isTouchHud && (
        <div className="absolute top-2.5 right-2.5 z-20 flex flex-col items-end gap-2">
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleToggleMute}
              className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#475569] via-[#1e293b] to-[#0f172a] border-2 border-[#e2e8f0] shadow-[0_3px_8px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.45)] hover:brightness-115 text-white flex items-center justify-center transition cursor-pointer"
              title={muted ? 'Activar sonido' : 'Silenciar'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            {onToggleFullscreen && (
              <button
                onClick={onToggleFullscreen}
                className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#475569] via-[#1e293b] to-[#0f172a] border-2 border-[#e2e8f0] shadow-[0_3px_8px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.45)] hover:brightness-115 text-white flex items-center justify-center transition cursor-pointer"
                title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
              >
                {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
              </button>
            )}
            <button
              onClick={() => setPaused((p) => !p)}
              className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#475569] via-[#1e293b] to-[#0f172a] border-2 border-[#e2e8f0] shadow-[0_3px_8px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.45)] hover:brightness-115 text-white flex items-center justify-center transition cursor-pointer"
              title="Pausa"
            >
              <Pause className="w-4 h-4 fill-current" />
            </button>
          </div>

          <div className="rounded-xl overflow-hidden border-2 border-[#d4a04a] bg-[#140e09] shadow-[0_6px_16px_rgba(0,0,0,0.75)]">
            <canvas ref={minimapRef} width={156} height={96} className="block" />
          </div>

          <div className="w-[160px] rounded-xl bg-[#1a120c]/88 border-2 border-[#6e5034] px-2.5 py-1.5 text-[10.5px] space-y-0.5 text-amber-100 shadow-lg tabular-nums">
            <div className="font-serif font-extrabold text-amber-300 border-b border-amber-900/60 pb-0.5 flex items-center justify-between">
              <span>Objetivos</span>
              <span className="text-[9.5px] text-amber-200/75">{hud.enemiesKilled} bajas</span>
            </div>
            <div className="flex justify-between">
              <span className="text-amber-200/80">Campamentos</span>
              <span className={hud.campsCaptured === hud.campsTotal ? 'text-emerald-400 font-extrabold' : 'font-extrabold'}>
                {hud.campsCaptured}/{hud.campsTotal}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-amber-200/80">Aldeanos</span>
              <span className={hud.villagersRescued === hud.villagersTotal ? 'text-emerald-400 font-extrabold' : 'font-extrabold'}>
                {hud.villagersRescued}/{hud.villagersTotal}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-amber-200/80">Tesoros</span>
              <span className="font-extrabold text-amber-300">
                {hud.chestsOpened}/{hud.chestsTotal}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-amber-200/80">Jefe</span>
              <span className={hud.bossHp <= 0 ? 'text-emerald-400 font-extrabold' : 'text-rose-300 font-extrabold'}>
                {hud.bossHp <= 0 ? 'Derrotado' : 'Activo'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM-LEFT: Desktop Full-Art Elemental Ability Cards */}
      {hud && !isTouchHud && (
        <div className="absolute bottom-2.5 left-2.5 z-20 flex items-center gap-2">
          {heroDef.abilities.map((ab, idx) => {
            const cd = hud.abilityCds[idx as 0 | 1 | 2];
            const ready = cd <= 0 && hud.mana >= ab.manaCost && hud.heroRespawn <= 0;
            return (
              <button
                key={ab.id}
                onClick={() => {
                  if (simRef.current) {
                    triggerHeroAbility(
                      simRef.current,
                      idx as 0 | 1 | 2,
                      inputRef.current.aimWorldX,
                      inputRef.current.aimWorldY,
                      saveRef.current
                    );
                  }
                }}
                title={`${ab.name} (${ab.manaCost} MP): ${ab.description}`}
                className={`relative w-[64px] h-[64px] sm:w-[70px] sm:h-[70px] rounded-2xl p-[3px] transition-transform cursor-pointer ${
                  ready
                    ? 'bg-gradient-to-b from-[#fef08a] via-[#d97706] to-[#78350f] hover:-translate-y-0.5 shadow-[0_6px_16px_rgba(0,0,0,0.85)]'
                    : 'bg-stone-600 opacity-75 grayscale-[40%]'
                }`}
              >
                <div className="relative w-full h-full rounded-[13px] overflow-hidden border border-[#1a1008]">
                  <GuardianesAbilityIcon icon={ab.icon} className="w-full h-full block" />
                  <span className="absolute top-0.5 left-0.5 px-1.5 py-0.5 rounded-md bg-[#120b07]/85 border border-amber-400/80 text-[10px] font-black text-amber-200 leading-none">
                    {ab.key}
                  </span>
                  <span className="absolute bottom-0 inset-x-0 bg-[#0b101d]/82 text-[9.5px] font-extrabold text-sky-200 text-center py-0.5 tabular-nums leading-tight">
                    {ab.manaCost} MP
                  </span>
                  {cd > 0 && (
                    <div className="absolute inset-0 bg-[#100a07]/80 flex items-center justify-center text-sm font-black text-amber-300 tabular-nums">
                      {cd.toFixed(1)}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* BOTTOM-RIGHT: Desktop Squad Stances + 3 Recruitment Cards */}
      {hud && !isTouchHud && (
        <div className="absolute bottom-2.5 right-2.5 z-20 flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#120d0a]/88 border-[1.5px] border-[#cbd5e1]/65 shadow-lg">
            <span className="flex items-center gap-1 text-[10.5px] font-extrabold text-amber-200 tabular-nums pr-1.5 border-r border-amber-900/70">
              <Users className="w-3.5 h-3.5 text-sky-400" />
              {hud.squadCount}/{maxSquadCap}
              {hud.summonCount > 0 ? ` +${hud.summonCount}` : ''}
            </span>
            {(
              [
                { id: 'follow', key: 'Q', label: 'Seguir' },
                { id: 'attack', key: 'F', label: 'Atacar' },
                { id: 'defend', key: 'G', label: 'Defender' },
              ] as Array<{ id: SquadStance; key: string; label: string }>
            ).map((ord) => (
              <button
                key={ord.id}
                onClick={() => {
                  if (simRef.current) setSquadOrder(simRef.current, ord.id);
                }}
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border transition whitespace-nowrap cursor-pointer ${
                  hud.squadStance === ord.id
                    ? 'bg-amber-400 text-[#1a1008] border-amber-100 shadow-sm'
                    : 'bg-[#251a12] text-amber-100 border-amber-900/70 hover:bg-[#3a281b]'
                }`}
              >
                [{ord.key}] {ord.label}
              </button>
            ))}
          </div>

          <div className="flex items-end gap-2">
            {(['footman', 'royal_archer', 'templar'] as const).map((ut) => {
              const sp = squadSpecs[ut];
              const canAfford = hud.gold >= sp.cost && hud.squadCount < maxSquadCap;
              return (
                <button
                  key={ut}
                  onClick={() => {
                    if (simRef.current) recruitSquadMember(simRef.current, ut, saveRef.current);
                  }}
                  disabled={!canAfford}
                  title={`[${sp.key}] Reclutar ${sp.name} (${sp.cost} Oro)`}
                  className={`group flex flex-col items-center gap-1 transition-transform cursor-pointer ${
                    canAfford
                      ? 'hover:-translate-y-0.5'
                      : 'opacity-60 grayscale-[45%] cursor-not-allowed'
                  }`}
                >
                  <div
                    className={`relative w-[58px] h-[58px] sm:w-[64px] sm:h-[64px] rounded-2xl overflow-hidden border-[2.5px] bg-[#121926] flex items-center justify-center shadow-[0_5px_14px_rgba(0,0,0,0.85)] ${
                      canAfford ? 'border-[#e2e8f0]' : 'border-stone-600'
                    }`}
                  >
                    <GuardianesUnitIcon unitType={ut} className="w-full h-full block" />
                    <span className="absolute top-0.5 left-0.5 px-1 py-px rounded bg-[#120b07]/85 border border-amber-400/80 text-[9.5px] font-black text-amber-200 leading-none">
                      {sp.key}
                    </span>
                  </div>
                  <div className="px-2.5 py-0.5 rounded-full bg-[#120d0a]/92 border-[1.5px] border-[#e2e8f0]/75 shadow-md flex items-center gap-1 text-[11px] font-black text-white tabular-nums leading-none">
                    <Coins className="w-3 h-3 text-amber-400 shrink-0" />
                    <span>{sp.cost}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* PAUSE MODAL */}
      {paused && hud?.status === 'playing' && (
        <div className="absolute inset-0 z-30 bg-[#0d0805]/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#1f150e] border-2 border-amber-600/80 p-6 space-y-5 shadow-2xl text-center">
            <h3 className="font-serif text-2xl font-extrabold text-amber-100">Juego en Pausa</h3>
            <p className="text-xs text-amber-200/80 leading-relaxed">
              Controles: WASD/Flechas para mover · Clic/Espacio atacar · 1/2/3 habilidades · Q/F/G o Clic derecho para comandar tu escuadrón · R/T/Y para reclutar.
            </p>
            <div className="space-y-2.5">
              <button
                onClick={() => setPaused(false)}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#1a1008] font-extrabold text-sm cursor-pointer"
              >
                Reanudar Batalla
              </button>
              <button
                onClick={() => simRef.current && startMission(simRef.current.mission)}
                className="w-full py-2.5 rounded-xl bg-[#2c1e15] hover:bg-[#3a281d] border border-amber-800 text-amber-100 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reiniciar Misión</span>
              </button>
              <button
                onClick={() => {
                  setPaused(false);
                  setScreen('CAMPAIGN_MAP');
                }}
                className="w-full py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 font-bold text-sm cursor-pointer"
              >
                Volver al Mapa de Campaña
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY / DEFEAT MISSION SUMMARY MODAL */}
      {hud && hud.status !== 'playing' && (
        <div className="absolute inset-0 z-30 bg-[#0d0805]/85 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#1f150e] border-2 border-amber-500/80 p-6 space-y-5 shadow-2xl text-center">
            <div>
              <div
                className={`text-xs font-extrabold tracking-wider ${
                  hud.status === 'victory' ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {hud.status === 'victory' ? 'MISIÓN COMPLETADA' : 'LA FORTALEZA HA CAÍDO'}
              </div>
              <h3 className="font-serif text-3xl font-extrabold text-amber-100 mt-1">
                {hud.status === 'victory' ? '¡Victoria para el Reino!' : 'Derrota en Batalla'}
              </h3>
            </div>

            {hud.status === 'victory' && (
              <div className="flex items-center justify-center gap-2">
                {[1, 2, 3].map((st) => (
                  <Star
                    key={st}
                    className={`w-9 h-9 ${
                      st <= hud.starsEarned
                        ? 'text-amber-400 fill-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.7)]'
                        : 'text-stone-700'
                    }`}
                  />
                ))}
              </div>
            )}

            {/* Hero Level & XP Progression Summary */}
            {missionLevelSummary && (
              <div className="bg-[#150e0a] p-3.5 rounded-xl border border-amber-700/60 space-y-2 text-left">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="font-serif text-amber-100 flex items-center gap-2">
                    <GuardianesHeroPortrait heroId={save.selectedHeroId} className="w-7 h-7" />
                    <span>
                      {heroDef.heroName} ({heroDef.name})
                    </span>
                  </span>
                  <span className="tabular-nums text-amber-300">
                    {missionLevelSummary.levelsGained > 0 ? (
                      <span className="px-2 py-0.5 rounded bg-amber-500/25 border border-amber-400 text-amber-200">
                        ¡Nv.{missionLevelSummary.previousLevel} → Nv.{missionLevelSummary.newLevel}!
                      </span>
                    ) : (
                      `Nivel ${missionLevelSummary.newLevel}`
                    )}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-stone-900 border border-amber-900/70 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-yellow-300"
                    style={{
                      width: `${
                        missionLevelSummary.newLevel >= HERO_MAX_LEVEL
                          ? 100
                          : Math.min(
                              100,
                              Math.round(
                                (missionLevelSummary.xpAfter /
                                  Math.max(1, missionLevelSummary.xpToNextAfter)) *
                                  100
                              )
                            )
                      }%`,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-amber-200/80 tabular-nums">
                  <span>
                    +{missionLevelSummary.combatXp} Combate
                    {missionLevelSummary.missionBonusXp > 0
                      ? ` · +${missionLevelSummary.missionBonusXp} Misión`
                      : ''}
                  </span>
                  {missionLevelSummary.attributePointsGained > 0 ? (
                    <span className="text-emerald-300 font-bold">
                      +{missionLevelSummary.attributePointsGained} Ptos. Atributo
                    </span>
                  ) : (
                    <span>
                      {missionLevelSummary.newLevel >= HERO_MAX_LEVEL
                        ? 'Nivel Máximo'
                        : `${missionLevelSummary.xpAfter}/${missionLevelSummary.xpToNextAfter} XP`}
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 text-xs tabular-nums text-left bg-[#150e0a] p-4 rounded-xl border border-amber-900/60">
              <div>
                <span className="text-amber-200/70">Enemigos derrotados</span>
                <div className="font-extrabold text-amber-100 text-sm">{hud.enemiesKilled}</div>
              </div>
              <div>
                <span className="text-amber-200/70">Oro ganado</span>
                <div className="font-extrabold text-amber-300 text-sm">
                  +{hud.goldEarned + (hud.status === 'victory' ? (simRef.current?.mission.rewardGold ?? 0) : 0)}
                </div>
              </div>
              <div>
                <span className="text-amber-200/70">Experiencia Total</span>
                <div className="font-extrabold text-sky-300 text-sm">
                  +{hud.xpEarned + (hud.status === 'victory' ? (simRef.current?.mission.rewardXp ?? 0) : 0)} XP
                </div>
              </div>
              <div>
                <span className="text-amber-200/70">Aldeanos / Tesoros</span>
                <div className="font-extrabold text-emerald-300 text-sm">
                  {hud.villagersRescued}/{hud.villagersTotal} · {hud.chestsOpened}/{hud.chestsTotal}
                </div>
              </div>
            </div>

            {hud.lootNames.length > 0 && (
              <div className="text-xs text-purple-300 font-bold">
                Botín obtenido: {hud.lootNames.join(', ')}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5">
              {hud.status === 'victory' && nextMission && (
                <button
                  onClick={() => {
                    setSelectedMissionId(nextMission.id);
                    startMission(nextMission);
                  }}
                  className="flex-1 py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#1a1008] font-extrabold text-sm cursor-pointer whitespace-nowrap"
                >
                  Siguiente Misión
                </button>
              )}
              <button
                onClick={() => simRef.current && startMission(simRef.current.mission)}
                className="flex-1 py-3 px-4 rounded-xl bg-[#2d1f16] hover:bg-[#3d2a1e] border border-amber-700 text-amber-100 font-bold text-sm cursor-pointer whitespace-nowrap"
              >
                Jugar de Nuevo
              </button>
              <button
                onClick={() => setScreen('CAMPAIGN_MAP')}
                className="flex-1 py-3 px-4 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-700 text-amber-200 font-bold text-sm cursor-pointer whitespace-nowrap"
              >
                Mapa del Reino
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function buildHudSnapshot(st: MissionRuntimeState): HudSnapshot {
  const boss = st.enemies.find((e) => e.type === 'boss' && e.hp > 0);
  const regularSquad = st.allies.filter((a) => !a.lifeTimer).length;
  const summons = st.allies.length - regularSquad;
  return {
    hp: Math.round(st.hero.hp),
    maxHp: Math.round(st.hero.maxHp),
    mana: Math.round(st.hero.mana),
    maxMana: Math.round(st.hero.maxMana),
    attack: Math.round(st.hero.attack),
    armor: Math.round(st.hero.armor),
    speed: Math.round(st.hero.speed),
    critChance: st.hero.critChance,
    abilityPowerMultiplier: st.hero.abilityPowerMultiplier,
    level: st.hero.level,
    startLevel: st.hero.startLevel,
    levelsGainedThisMission: st.hero.levelsGainedThisMission,
    xp: Math.round(st.hero.xp),
    xpToNext: st.hero.xpToNext,
    gold: Math.round(st.gold),
    fortressHp: Math.round(st.fortress.hp),
    fortressMaxHp: Math.round(st.fortress.maxHp),
    abilityCds: [...st.hero.abilityCooldowns] as [number, number, number],
    squadCount: regularSquad,
    summonCount: summons,
    squadStance: st.squadStance,
    campsCaptured: st.camps.filter((c) => c.captured).length,
    campsTotal: st.camps.length,
    villagersRescued: st.villagers.filter((v) => v.rescued).length,
    villagersTotal: st.villagers.length,
    chestsOpened: st.chests.filter((ch) => ch.opened).length,
    chestsTotal: st.chests.length,
    waveNumber: st.waveNumber,
    totalWaves: st.totalWaves,
    bossName: boss?.bossDef?.name ?? null,
    bossTitle: boss?.bossDef?.title ?? null,
    bossHp: boss ? Math.round(boss.hp) : 0,
    bossMaxHp: boss ? Math.round(boss.maxHp) : 0,
    bossAwakened: Boolean(boss?.awakened),
    heroRespawn: st.hero.respawnTimer,
    bannerText: st.bannerAlert?.text ?? null,
    bannerColor: st.bannerAlert?.color ?? '#fde047',
    status: st.status,
    starsEarned: st.starsEarned,
    enemiesKilled: st.enemiesKilled,
    goldEarned: st.goldEarned,
    xpEarned: st.xpEarned,
    lootNames: st.lootEquipmentIds.map((id) => EQUIPMENT_MAP[id]?.name ?? id),
    timeSec: st.timeSec,
  };
}
