import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import type Phaser from 'phaser';
import { GameConfig } from './game/config/GameConfig';
import { ClinicalSettingsManager } from './game/config/ClinicalSettingsManager';
import { ClinicalSettingsModal } from './components/ClinicalSettingsModal';
import type { GameplayScene } from './game/scenes/GameplayScene';
import { SoundSystem } from './game/systems/SoundSystem';
import { TelemetryService } from './game/telemetry/TelemetryService';
import type { TestResult } from './game/diagnostics/TestSuite';
import type { CompositorViewMode } from './game/rendering/AnaglyphCompositor';
import { TelemetryEvent } from './types';
import { GamesCatalog } from './components/GamesCatalog';
import { RoadFighterProposalSidebar } from './components/RoadFighterProposalSidebar';
import { AchievementsModal } from './components/AchievementsModal';
import { AchievementToastOverlay } from './components/AchievementToastOverlay';
import { AchievementManager } from './game/systems/AchievementManager';
import { useResponsiveDevice } from './hooks/useResponsiveDevice';
import type { VoxelBiomeId, VoxelGameMode } from './game/scenes/voxelCraftData';

// Lazy-loaded heavy game engines & secondary tabs (dramatically reduces startup bundle & memory)
const FutbolProGame = lazy(() =>
  import('./components/FutbolProGame').then((m) => ({ default: m.FutbolProGame }))
);
const GuardianesDelReinoGame = lazy(() =>
  import('./components/GuardianesDelReinoGame').then((m) => ({
    default: m.GuardianesDelReinoGame,
  }))
);
const VoxelCraft3DGame = lazy(() =>
  import('./components/VoxelCraft3DGame').then((m) => ({ default: m.VoxelCraft3DGame }))
);
const WorldConquerorGame = lazy(() =>
  import('./components/WorldConquerorGame').then((m) => ({ default: m.WorldConquerorGame }))
);
const MultiplayerLobby = lazy(() =>
  import('./components/MultiplayerLobby').then((m) => ({ default: m.MultiplayerLobby }))
);
const ClinicalAnalyticsDashboard = lazy(() =>
  import('./components/ClinicalAnalyticsDashboard').then((m) => ({
    default: m.ClinicalAnalyticsDashboard,
  }))
);
const DichopticCalibrationTool = lazy(() =>
  import('./components/DichopticCalibrationTool').then((m) => ({
    default: m.DichopticCalibrationTool,
  }))
);
const PatientProtocolCard = lazy(() =>
  import('./components/PatientProtocolCard').then((m) => ({ default: m.PatientProtocolCard }))
);
const EyeTrackingTest = lazy(() =>
  import('./components/EyeTrackingTest').then((m) => ({ default: m.EyeTrackingTest }))
);
const DownloadAppPage = lazy(() =>
  import('./components/DownloadAppPage').then((m) => ({ default: m.DownloadAppPage }))
);
import {
  Eye,
  Volume2,
  VolumeX,
  ShieldAlert,
  Activity,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Maximize,
  Minimize,
  Sliders,
  Music,
  Gamepad2,
  LayoutGrid,
  BarChart3,
  Glasses,
  UserCheck,
  ChevronLeft,
  Camera,
  Trophy,
  Wifi,
  Gauge,
  Loader2,
  Menu,
  Download,
} from 'lucide-react';
import { MultiplayerInGameHud } from './components/MultiplayerInGameHud';
import { ExpandableSheet } from './components/ui/ResponsiveGameUI';
import { PhaserMobileControlDock } from './components/ui/PhaserMobileControlDock';
import { PhaserMobileHud } from './components/ui/PhaserMobileHud';
import { MpSnapshot, multiplayerClient } from './services/multiplayerClient';
import { accountSyncService } from './services/accountSync';
import { isNativeCapacitorApp } from './services/backendConfig';
import { DevPerfOverlay } from './components/DevPerfOverlay';
import {
  PerformanceManager,
  QualityPreference,
  QualityProfile,
} from './game/performance/PerformanceManager';
import { PerformanceMonitor } from './game/performance/PerformanceMonitor';
import { TextureCache } from './game/performance/TextureCache';
import { recordGameLaunch } from './game/performance/HubProfileStore';
import {
  GameChunkErrorBoundary,
  PWAInstallButton,
  PWAStatusBanners,
} from './components/PWAControls';

type PlatformTab =
  | 'CATALOG'
  | 'DOWNLOAD'
  | 'GAME'
  | 'MULTIPLAYER'
  | 'EYETRACK'
  | 'ANALYTICS'
  | 'CALIBRATION'
  | 'PROTOCOL';

export default function App() {
  const gameRef = useRef<Phaser.Game | null>(null);
  const appRootRef = useRef<HTMLDivElement>(null);
  const gameViewportRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const {
    deviceType,
    isLandscape,
    isShortLandscape,
    hasTouch,
    width: viewportWidth,
    height: viewportHeight,
  } = useResponsiveDevice();

  const [initialRoomCode] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const raw = new URLSearchParams(window.location.search).get('sala');
    return raw ? raw.trim().toUpperCase().slice(0, 6) : null;
  });
  const [activeTab, setActiveTab] = useState<PlatformTab>(() => {
    if (typeof window === 'undefined') return 'CATALOG';
    const pathname = window.location.pathname.toLowerCase();
    if (pathname === '/descargar' || pathname === '/download' || pathname === '/app') {
      return 'DOWNLOAD';
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get('sala')) return 'MULTIPLAYER';
    const rawTab = params.get('tab')?.trim().toUpperCase();
    const validTabs: PlatformTab[] = [
      'CATALOG',
      'DOWNLOAD',
      'GAME',
      'MULTIPLAYER',
      'EYETRACK',
      'ANALYTICS',
      'CALIBRATION',
      'PROTOCOL',
    ];
    if (rawTab && validTabs.includes(rawTab as PlatformTab)) {
      return rawTab as PlatformTab;
    }
    return 'CATALOG';
  });
  const [mpSnap, setMpSnap] = useState<MpSnapshot>(() => multiplayerClient.getSnapshot());
  const [mpPreselectedScene, setMpPreselectedScene] = useState<string>('FutbolProScene');
  const [currentActiveGameScene, setCurrentActiveGameScene] = useState<string>('FutbolProScene');
  const [muted, setMuted] = useState(false);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [showClinicalSettings, setShowClinicalSettings] = useState(false);
  const [clinicalState, setClinicalState] = useState(ClinicalSettingsManager.getSettings());
  const [currentViewMode, setCurrentViewMode] = useState<CompositorViewMode>('ANAGLYPH');
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [telemetryEvents, setTelemetryEvents] = useState<TelemetryEvent[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [cssFullscreen, setCssFullscreen] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);
  const [unlockedAchievementsCount, setUnlockedAchievementsCount] = useState(
    AchievementManager.getUnlockedCount()
  );
  const [voxel3DSession, setVoxel3DSession] = useState<{
    biomeId: VoxelBiomeId;
    mode: VoxelGameMode;
  } | null>(null);
  const [worldConquerorActive, setWorldConquerorActive] = useState(false);
  const [guardianesActive, setGuardianesActive] = useState(false);
  const [futbolProActive, setFutbolProActive] = useState(true);
  const [qualityProfile, setQualityProfile] = useState<QualityProfile>(() =>
    PerformanceManager.getProfile()
  );
  const [loadingGameLabel, setLoadingGameLabel] = useState<string | null>(null);
  const [phaserLoadError, setPhaserLoadError] = useState<string | null>(null);
  const [mobileHubDrawerOpen, setMobileHubDrawerOpen] = useState(false);
  const [roadFighterDrawerOpen, setRoadFighterDrawerOpen] = useState(false);
  const loadingTimerRef = useRef<number | null>(null);
  const launchGameRef = useRef<(sceneKey: string) => void>(() => {});

  const phaserBootingRef = useRef<Promise<Phaser.Game | null> | null>(null);

  const sleepPhaserLoop = () => {
    const game = gameRef.current;
    if (!game) return;
    try {
      const activeScenes = game.scene?.getScenes(true) ?? [];
      activeScenes.forEach((s) => s.scene.stop());
      if (game.loop && !game.loop.running) return;
      game.loop?.sleep();
    } catch {
      // Ignore teardown races
    }
  };

  const ensurePhaserGame = async (initialSceneKey: string): Promise<Phaser.Game | null> => {
    if (gameRef.current) {
      if (gameRef.current.loop && !gameRef.current.loop.running) {
        gameRef.current.loop.wake();
      }
      return gameRef.current;
    }
    if (phaserBootingRef.current) {
      return phaserBootingRef.current;
    }
    if (!containerRef.current) return null;
    const containerId = containerRef.current.id;
    phaserBootingRef.current = import('./game/PhaserGame')
      .then(({ createPhaserGame }) => {
        if (!containerRef.current) return null;
        const g = createPhaserGame(containerId, initialSceneKey);
        gameRef.current = g;
        setPhaserLoadError(null);
        return g;
      })
      .catch((err) => {
        console.warn('[PWA] Failed to load Phaser game chunk:', err);
        setPhaserLoadError(
          typeof navigator !== 'undefined' && !navigator.onLine
            ? 'Este juego arcade aún no está descargado para modo sin conexión. Ábrelo una vez con Internet para guardarlo en caché.'
            : 'No se pudo cargar el motor de juego. Comprueba tu conexión e inténtalo de nuevo.'
        );
        return null;
      })
      .finally(() => {
        phaserBootingRef.current = null;
      });
    return phaserBootingRef.current;
  };

  useEffect(() => {
    return () => {
      TextureCache.clearAll();
      const game = gameRef.current;
      gameRef.current = null;
      if (game) {
        try {
          game.destroy(true);
        } catch {
          // Ignore teardown errors if the browser already closed context/canvas
        }
      }
    };
  }, []);

  useEffect(() => {
    if (gameRef.current) {
      const id = setTimeout(() => {
        if (gameRef.current && gameRef.current.scale) {
          gameRef.current.scale.refresh();
        }
      }, 90);
      return () => clearTimeout(id);
    }
  }, [deviceType, viewportWidth, viewportHeight]);

  useEffect(() => {
    const onFSChange = () => {
      const nativeFs = !!document.fullscreenElement;
      setIsFullscreen(nativeFs);
      if (nativeFs) setCssFullscreen(false);
    };
    document.addEventListener('fullscreenchange', onFSChange);

    // Subscribe to Telemetry
    const unsubscribeTelemetry = TelemetryService.getInstance().subscribe(() => {
      setTelemetryEvents([...TelemetryService.getInstance().getEvents()]);
    });

    // Subscribe to Clinical Settings changes
    const unsubscribeClinical = ClinicalSettingsManager.subscribe(() => {
      setClinicalState(ClinicalSettingsManager.getSettings());
    });

    // Custom window event listener to open settings modal from Phaser HUD
    const handleOpenSettings = () => {
      setShowClinicalSettings(true);
    };
    window.addEventListener('open-clinical-settings', handleOpenSettings);

    // Custom window event to mount the Three.js 3D Voxel Craft viewport
    const handleStartVoxel3D = (ev: Event) => {
      const detail = (ev as CustomEvent<{ biomeId: VoxelBiomeId; mode: VoxelGameMode }>).detail;
      if (detail) {
        setWorldConquerorActive(false);
        setGuardianesActive(false);
        setFutbolProActive(false);
        setVoxel3DSession(detail);
        setCurrentActiveGameScene('VoxelCraftScene');
        setActiveTab('GAME');
      }
    };
    window.addEventListener('voxel-craft-3d-start', handleStartVoxel3D);

    const unsubscribeAchievements = AchievementManager.subscribe(() => {
      setUnlockedAchievementsCount(AchievementManager.getUnlockedCount());
      accountSyncService.scheduleAutoSync();
    });
    const unsubscribeQuality = PerformanceManager.subscribe(setQualityProfile);

    const handleProfileUpdated = () => {
      accountSyncService.scheduleAutoSync();
    };
    window.addEventListener('arcade-hub-profile-updated', handleProfileUpdated);
    void accountSyncService.refreshFromCloud();

    const handlePopState = () => {
      const p = window.location.pathname.toLowerCase();
      if (p === '/descargar' || p === '/download' || p === '/app') {
        setActiveTab('DOWNLOAD');
      } else {
        setActiveTab((prev) => (prev === 'DOWNLOAD' ? 'CATALOG' : prev));
      }
    };
    window.addEventListener('popstate', handlePopState);

    const unsubMp = multiplayerClient.subscribe(setMpSnap);
    const unsubMpStart = multiplayerClient.onMatchStart((room) => {
      launchGameRef.current(room.playSceneKey || room.sceneKey);
    });
    if (initialRoomCode) {
      multiplayerClient.connect();
    }

    return () => {
      document.removeEventListener('fullscreenchange', onFSChange);
      window.removeEventListener('open-clinical-settings', handleOpenSettings);
      window.removeEventListener('voxel-craft-3d-start', handleStartVoxel3D);
      window.removeEventListener('arcade-hub-profile-updated', handleProfileUpdated);
      window.removeEventListener('popstate', handlePopState);
      unsubscribeTelemetry();
      unsubscribeClinical();
      unsubscribeAchievements();
      unsubscribeQuality();
      unsubMp();
      unsubMpStart();
      if (loadingTimerRef.current !== null) {
        window.clearTimeout(loadingTimerRef.current);
      }
    };
  }, [initialRoomCode]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const currentPath = window.location.pathname.toLowerCase();
    if (activeTab === 'DOWNLOAD' && currentPath !== '/descargar') {
      window.history.pushState({ tab: 'DOWNLOAD' }, '', '/descargar');
    } else if (
      activeTab !== 'DOWNLOAD' &&
      (currentPath === '/descargar' || currentPath === '/download' || currentPath === '/app')
    ) {
      window.history.pushState({ tab: activeTab }, '', '/');
    }
  }, [activeTab]);

  useEffect(() => {
    const standalone = Boolean(
      voxel3DSession || worldConquerorActive || guardianesActive || futbolProActive
    );
    if (activeTab === 'GAME' && !standalone && gameRef.current) {
      if (gameRef.current.loop && !gameRef.current.loop.running) {
        gameRef.current.loop.wake();
      }
      setTimeout(() => {
        if (gameRef.current && gameRef.current.scale) {
          gameRef.current.scale.refresh();
          const canvas = containerRef.current?.querySelector('canvas');
          canvas?.focus();
        }
      }, 60);
    } else {
      if (gameRef.current?.loop && gameRef.current.loop.running) {
        gameRef.current.loop.sleep();
      }
      if (activeTab !== 'GAME') {
        setCssFullscreen(false);
        if (
          document.fullscreenElement &&
          (document.fullscreenElement === gameViewportRef.current ||
            document.fullscreenElement === containerRef.current?.parentElement)
        ) {
          document.exitFullscreen?.().catch(() => {});
        }
      }
    }
  }, [activeTab, voxel3DSession, worldConquerorActive, guardianesActive, futbolProActive]);

  const handleLaunchGame = (sceneKey: string) => {
    const loadStart = performance.now();
    // Free cached offscreen surfaces from previous game to keep mobile memory lean
    TextureCache.clearAll();
    recordGameLaunch(sceneKey);
    PerformanceMonitor.setActiveGame(sceneKey);

    setVoxel3DSession(null);
    setPhaserLoadError(null);
    setCurrentActiveGameScene(sceneKey);
    setActiveTab('GAME');
    setLoadingGameLabel(sceneKey);
    if (loadingTimerRef.current !== null) {
      window.clearTimeout(loadingTimerRef.current);
    }

    const finishLoading = () => {
      PerformanceMonitor.recordAssetLoad(sceneKey, performance.now() - loadStart);
      loadingTimerRef.current = window.setTimeout(() => {
        setLoadingGameLabel(null);
      }, 180);
    };

    if (sceneKey === 'FutbolProScene') {
      setFutbolProActive(true);
      setGuardianesActive(false);
      setWorldConquerorActive(false);
      sleepPhaserLoop();
      finishLoading();
      return;
    }

    if (sceneKey === 'GuardianesDelReinoScene') {
      setFutbolProActive(false);
      setGuardianesActive(true);
      setWorldConquerorActive(false);
      sleepPhaserLoop();
      finishLoading();
      return;
    }

    if (sceneKey === 'WorldConquerorScene') {
      setFutbolProActive(false);
      setGuardianesActive(false);
      setWorldConquerorActive(true);
      sleepPhaserLoop();
      finishLoading();
      return;
    }

    if (sceneKey === 'VoxelCraftScene') {
      setFutbolProActive(false);
      setGuardianesActive(false);
      setWorldConquerorActive(false);
      setVoxel3DSession({ biomeId: 'emerald_mine', mode: 'survival' });
      sleepPhaserLoop();
      finishLoading();
      return;
    }

    setFutbolProActive(false);
    setGuardianesActive(false);
    setWorldConquerorActive(false);
    const hadGame = Boolean(gameRef.current);
    void ensurePhaserGame(sceneKey).then((game) => {
      if (!game) {
        finishLoading();
        return;
      }
      setTimeout(() => {
        if (gameRef.current && gameRef.current.scene) {
          if (gameRef.current.loop && !gameRef.current.loop.running) {
            gameRef.current.loop.wake();
          }
          gameRef.current.scale?.refresh();
          const canvas = containerRef.current?.querySelector('canvas');
          canvas?.focus();
          if (hadGame || gameRef.current.registry.get('bootReady')) {
            const activeScenes = gameRef.current.scene.getScenes(true);
            activeScenes.forEach((s) => s.scene.stop());
            gameRef.current.scene.start(sceneKey);
          } else {
            gameRef.current.registry.set('initialSceneKey', sceneKey);
          }
        }
        finishLoading();
      }, hadGame ? 50 : 120);
    });
  };
  launchGameRef.current = handleLaunchGame;

  const handleCycleQuality = () => {
    const order: QualityPreference[] = ['AUTO', 'HIGH', 'MEDIUM', 'LOW'];
    const idx = order.indexOf(qualityProfile.preference);
    const next = order[(idx + 1) % order.length];
    PerformanceManager.setPreference(next);
  };

  const qualityLabelMap: Record<QualityPreference, string> = {
    AUTO: `Auto (${qualityProfile.tier === 'HIGH' ? 'Alta' : qualityProfile.tier === 'MEDIUM' ? 'Media' : 'Baja'})`,
    HIGH: 'Alta 60',
    MEDIUM: 'Media 60',
    LOW: 'Baja 30',
  };

  const effectiveFullscreen = isFullscreen || cssFullscreen;

  const handleToggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
      setCssFullscreen(false);
      return;
    }
    if (cssFullscreen) {
      setCssFullscreen(false);
      return;
    }

    const target =
      activeTab === 'GAME'
        ? gameViewportRef.current ?? containerRef.current?.parentElement
        : appRootRef.current;
    const el = target ?? document.documentElement;

    if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => {
        // Fallback for sandboxed iframes or browsers that block native fullscreen
        setCssFullscreen(true);
      });
    } else {
      setCssFullscreen(true);
    }
  };

  const handleToggleMute = () => {
    const newMuted = !muted;
    setMuted(newMuted);
    SoundSystem.getInstance().setMuted(newMuted);
  };

  const handleToggleMusic = () => {
    const playing = SoundSystem.getInstance().toggleSupernovaBGM();
    setIsMusicPlaying(playing);
  };

  const handleRunTests = async () => {
    if (gameRef.current) {
      const activeScene = gameRef.current.scene.getScenes(true)[0];
      if (activeScene) {
        const { TestSuite } = await import('./game/diagnostics/TestSuite');
        const results = TestSuite.runAllTests(activeScene);
        setTestResults(results);
      }
    }
  };

  const handleChangeViewMode = (mode: CompositorViewMode) => {
    setCurrentViewMode(mode);
    if (gameRef.current) {
      const gameplayScene = gameRef.current.scene.getScene('GameplayScene') as GameplayScene;
      if (gameplayScene && gameplayScene.scene.isActive()) {
        gameplayScene.setViewMode(mode);
      }
    }
  };

  const handleTriggerAnaglyphCheck = () => {
    handleLaunchGame('AnaglyphCheckScene');
  };

  const isPhone = deviceType === 'phone';
  const isTablet = deviceType === 'tablet';
  const isCompactChrome = isPhone || isShortLandscape;

  const activeGameName = currentActiveGameScene.includes('FutbolPro')
    ? 'Fútbol Pro: Liga Mundial'
    : currentActiveGameScene.includes('GuardianesDelReino')
    ? 'Guardianes del Reino: La Última Fortaleza'
    : currentActiveGameScene.includes('WorldConqueror')
    ? 'World Conqueror: Iron Front'
    : currentActiveGameScene.includes('VoxelCraft')
    ? 'Voxel Craft 3D: Block World'
    : currentActiveGameScene.includes('BubbleShooter')
    ? 'Prism Pop: Bubble Shooter'
    : currentActiveGameScene.includes('CoreDefense')
    ? 'Core Defense: Neon Bastion'
    : currentActiveGameScene.includes('Parkour')
    ? 'Neon Parkour: Rooftop Rush'
    : currentActiveGameScene.includes('StickmanDuelist')
    ? 'Stickman Duelist: Ragdoll Arena'
    : currentActiveGameScene.includes('RoadFighter')
    ? 'Reto Vial Cuba: Road Fighter 90s'
    : currentActiveGameScene.includes('NeonDash')
    ? 'Neon Dash 90s (Rhythm Jump)'
    : currentActiveGameScene.includes('CyberPac')
    ? 'Cyber Pac 90s (Neon Maze)'
    : currentActiveGameScene.includes('Arkanoid')
    ? 'Neon Arkanoid 90s (Brick Breaker)'
    : currentActiveGameScene.includes('XGalaga')
    ? 'X-Galaga 90s (Retro Shmup)'
    : 'Space Treasure Hunt v2.0';

  const isStandaloneReactGame = Boolean(
    voxel3DSession || worldConquerorActive || guardianesActive || futbolProActive
  );
  const useUnifiedMobileGameBar = isCompactChrome && activeTab === 'GAME' && !effectiveFullscreen;

  const useMobileBottomTabBar = isPhone && !useUnifiedMobileGameBar && !effectiveFullscreen;

  const mainContainerClass = useUnifiedMobileGameBar
    ? 'flex-1 p-1.5 w-full max-w-7xl mx-auto flex flex-col min-h-0 safe-px'
    : useMobileBottomTabBar
    ? 'flex-1 p-2.5 pb-24 w-full max-w-7xl mx-auto flex flex-col justify-start safe-px'
    : isCompactChrome
    ? 'flex-1 p-2 sm:p-2.5 w-full max-w-7xl mx-auto flex flex-col justify-start safe-px'
    : isTablet
    ? 'flex-1 p-3 sm:p-4 w-full max-w-7xl mx-auto flex flex-col justify-start safe-px'
    : 'flex-1 p-4 sm:p-6 w-full max-w-7xl mx-auto flex flex-col justify-start';

  return (
    <div
      ref={appRootRef}
      data-device={deviceType}
      className={`min-h-[100dvh] bg-slate-950 text-slate-100 flex flex-col font-sans overflow-x-hidden ${
        useUnifiedMobileGameBar ? 'h-[100dvh] overflow-hidden' : 'overflow-y-auto'
      }`}
    >
      {/* Unified Ultra-Compact Mobile Active-Game Header (<= 48px, eliminates 3 stacked bars on phones) */}
      {useUnifiedMobileGameBar ? (
        <header className="bg-slate-900/95 border-b border-slate-800 px-2 py-1 safe-pt safe-px flex items-center justify-between gap-1.5 sticky top-0 z-40 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('CATALOG')}
            aria-label="Volver al catálogo"
            className="min-w-[40px] min-h-[38px] px-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold flex items-center gap-1 shrink-0 active:scale-95 transition-transform cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden xs:inline">Hub</span>
          </button>

          <select
            aria-label="Seleccionar juego activo"
            value={currentActiveGameScene}
            onChange={(e) => handleLaunchGame(e.target.value)}
            className="flex-1 min-w-0 bg-slate-950 border border-slate-700/90 rounded-xl px-2.5 min-h-[38px] text-xs font-extrabold text-emerald-300 truncate"
          >
            <option value="FutbolProScene">Fútbol Pro: Liga Mundial</option>
            <option value="GuardianesDelReinoScene">Guardianes del Reino</option>
            <option value="WorldConquerorScene">World Conqueror</option>
            <option value="VoxelCraftWelcomeScene">Voxel Craft 3D</option>
            <option value="BubbleShooterWelcomeScene">Prism Pop</option>
            <option value="CoreDefenseWelcomeScene">Core Defense</option>
            <option value="ParkourWelcomeScene">Neon Parkour</option>
            <option value="StickmanDuelistWelcomeScene">Stickman Duelist</option>
            <option value="RoadFighterWelcomeScene">Reto Vial Cuba</option>
            <option value="NeonDashWelcomeScene">Neon Dash 90s</option>
            <option value="CyberPacWelcomeScene">Cyber Pac 90s</option>
            <option value="ArkanoidWelcomeScene">Neon Arkanoid 90s</option>
            <option value="XGalagaWelcomeScene">X-Galaga 90s</option>
            <option value="WelcomeScene">Space Treasure Hunt</option>
          </select>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-label="Pantalla completa"
              className="min-w-[38px] min-h-[38px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              {effectiveFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileHubDrawerOpen(true)}
              aria-label="Abrir menú del Arcade Hub"
              className="min-w-[38px] min-h-[38px] rounded-xl bg-blue-600/25 hover:bg-blue-600/35 text-blue-200 border border-blue-400/50 flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </header>
      ) : (
        <>
          {/* Platform Top Header */}
          <header
            className={`bg-slate-900/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 sticky top-0 z-40 backdrop-blur safe-pt safe-px ${
              isCompactChrome ? 'px-2.5 py-1.5' : isTablet ? 'px-4 py-2' : 'px-4 sm:px-6 py-2.5'
            }`}
          >
        <div className="flex items-center space-x-2.5">
          <img
            src="/icon.svg"
            alt="Arcade Hub"
            className={`rounded-xl border border-cyan-500/40 shadow-sm shadow-cyan-950/60 shrink-0 ${
              isCompactChrome ? 'w-8 h-8' : 'w-9 h-9'
            }`}
          />
          <div>
            <div className="flex items-center space-x-2">
              <h1
                className={`font-extrabold text-slate-100 tracking-tight ${
                  isCompactChrome ? 'text-sm' : 'text-base sm:text-lg'
                }`}
              >
                Arcade Hub
              </h1>
              {!isCompactChrome && (
                <span className="hidden sm:inline text-[11px] font-semibold text-cyan-300">
                  · NeuroVision App
                </span>
              )}
            </div>
            {!isCompactChrome && (
              <p className="hidden sm:flex text-[11px] text-slate-400 items-center gap-1.5 mt-0.5 tabular-nums">
                <span>
                  Ambliope:{' '}
                  <strong className={clinicalState.amblyopicEye === 'LEFT' ? 'text-red-400' : 'text-cyan-400'}>
                    {clinicalState.amblyopicEye === 'LEFT' ? 'OD (Izquierdo)' : 'OS (Derecho)'} (100%)
                  </strong>
                </span>
                <span>·</span>
                <span>
                  Sano:{' '}
                  <strong className={clinicalState.fellowEye === 'RIGHT' ? 'text-cyan-400' : 'text-red-400'}>
                    {clinicalState.fellowEye === 'RIGHT' ? 'OS (Derecho)' : 'OD (Izquierdo)'} ({clinicalState.fellowEyeContrast}%)
                  </strong>
                </span>
              </p>
            )}
          </div>
        </div>

        {/* Global Toolbar Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <PWAInstallButton variant="header" compact={isCompactChrome} />

          <button
            onClick={() => setShowAchievements(true)}
            className={`rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-xs font-semibold text-amber-300 border border-amber-500/35 transition flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              isCompactChrome ? 'px-2.5 min-h-[40px]' : 'px-3 py-1.5'
            }`}
            title="Ver Logros Desbloqueables de Todos los Juegos"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            {!isCompactChrome && (
              <span className="hidden sm:inline">
                Logros ({unlockedAchievementsCount}/{AchievementManager.getTotalCount()})
              </span>
            )}
          </button>

          <button
            onClick={handleCycleQuality}
            className={`rounded-xl text-xs font-semibold border transition flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              isCompactChrome ? 'px-2.5 min-h-[40px]' : 'px-3 py-1.5'
            } ${
              qualityProfile.tier === 'HIGH'
                ? 'bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 border-sky-400/40'
                : qualityProfile.tier === 'MEDIUM'
                ? 'bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-200 border-indigo-400/40'
                : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border-emerald-400/40'
            }`}
            title="Calidad gráfica global (Auto / Alta / Media / Baja)"
          >
            <Gauge className="w-3.5 h-3.5" />
            <span className={isCompactChrome ? 'text-[11px]' : 'hidden sm:inline'}>
              {qualityLabelMap[qualityProfile.preference]}
            </span>
          </button>

          <button
            onClick={() => setShowClinicalSettings(true)}
            className={`rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-xs font-semibold text-emerald-300 border border-emerald-500/30 transition flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              isCompactChrome ? 'px-2.5 min-h-[40px]' : 'px-3 py-1.5'
            }`}
            title="Ajustar Contraste y Ojo Ambliope"
          >
            <Sliders className="w-3.5 h-3.5 text-emerald-400" />
            {!isCompactChrome && <span className="hidden sm:inline">Config. Contraste</span>}
          </button>

          <button
            onClick={handleToggleFullscreen}
            className={`rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 border border-slate-700 transition flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              isCompactChrome ? 'px-2.5 min-h-[40px]' : 'px-2.5 py-1.5'
            }`}
            title="Pantalla Completa"
          >
            {effectiveFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
            {!isCompactChrome && (
              <span className="hidden md:inline">{effectiveFullscreen ? 'Salir' : 'Fullscreen'}</span>
            )}
          </button>

          {!isCompactChrome && (
            <button
              onClick={handleToggleMusic}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition flex items-center space-x-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                isMusicPlaying
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
              }`}
              title="Música Jumper (Waterflame)"
            >
              <Music className={`w-3.5 h-3.5 ${isMusicPlaying ? 'text-amber-400' : 'text-slate-400'}`} />
              <span className="hidden sm:inline">{isMusicPlaying ? 'Jumper ON' : 'Jumper BGM'}</span>
            </button>
          )}

          <button
            onClick={handleToggleMute}
            className={`rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition border border-slate-700 flex items-center justify-center cursor-pointer ${
              isCompactChrome ? 'min-w-[40px] min-h-[40px]' : 'p-1.5'
            }`}
            title={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>
        </div>
      </header>

      {/* Platform Navigation Tabs (Desktop & Tablet; Phones use native bottom app bar) */}
      {!useMobileBottomTabBar && (
      <nav className={`bg-slate-900 border-b border-slate-800 safe-px ${isCompactChrome ? 'px-2' : 'px-4 sm:px-6'}`}>
        <div className={`flex items-center space-x-1 sm:space-x-2 overflow-x-auto no-scrollbar ${isCompactChrome ? 'py-1' : 'py-2'}`}>
          <button
            onClick={() => setActiveTab('CATALOG')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 whitespace-nowrap shrink-0 ${
              isPhone ? 'min-h-[38px]' : ''
            } ${
              activeTab === 'CATALOG'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-950'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>{isPhone ? 'Catálogo' : 'Catálogo de Juegos'}</span>
          </button>

          <button
            onClick={() => setActiveTab('GAME')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 whitespace-nowrap shrink-0 ${
              isPhone ? 'min-h-[38px]' : ''
            } ${
              activeTab === 'GAME'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-950'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            <span>{isPhone ? 'Jugar' : 'Sala de Juego Activa'}</span>
          </button>

          <button
            onClick={() => {
              setMpPreselectedScene(currentActiveGameScene);
              setActiveTab('MULTIPLAYER');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 whitespace-nowrap shrink-0 ${
              isPhone ? 'min-h-[38px]' : ''
            } ${
              activeTab === 'MULTIPLAYER'
                ? 'bg-cyan-600 text-white shadow-md shadow-cyan-950'
                : mpSnap.room
                ? 'bg-cyan-950/60 text-cyan-200 border border-cyan-400/40 hover:bg-cyan-900/50'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Wifi className="w-3.5 h-3.5" />
            <span>{isPhone ? 'Multijugador' : 'Multijugador WiFi / Móvil'}</span>
            {mpSnap.room && (
              <span className="px-1.5 py-0.5 rounded bg-slate-950/70 text-cyan-300 font-mono text-[10px]">
                {mpSnap.room.code}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('EYETRACK')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 whitespace-nowrap shrink-0 ${
              isPhone ? 'min-h-[38px]' : ''
            } ${
              activeTab === 'EYETRACK'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-950'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>{isPhone ? 'Mirada' : 'Test de Mirada (Webcam)'}</span>
          </button>

          <button
            onClick={() => setActiveTab('CALIBRATION')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 whitespace-nowrap shrink-0 ${
              isPhone ? 'min-h-[38px]' : ''
            } ${
              activeTab === 'CALIBRATION'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-950'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Glasses className="w-3.5 h-3.5" />
            <span>{isPhone ? 'Calibración' : 'Calibración & Supresión'}</span>
          </button>

          <button
            onClick={() => setActiveTab('ANALYTICS')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 whitespace-nowrap shrink-0 ${
              isPhone ? 'min-h-[38px]' : ''
            } ${
              activeTab === 'ANALYTICS'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-950'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>{isPhone ? 'Métricas' : 'Telemetría & Métricas'}</span>
          </button>

          <button
            onClick={() => setActiveTab('PROTOCOL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 whitespace-nowrap shrink-0 ${
              isPhone ? 'min-h-[38px]' : ''
            } ${
              activeTab === 'PROTOCOL'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-950'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>{isPhone ? 'Ficha' : 'Ficha & Protocolo'}</span>
          </button>

          {!isNativeCapacitorApp() && (
            <button
              onClick={() => setActiveTab('DOWNLOAD')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                isPhone ? 'min-h-[38px]' : ''
              } ${
                activeTab === 'DOWNLOAD'
                  ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-950'
                  : 'bg-emerald-500/15 text-emerald-200 border border-emerald-400/35 hover:bg-emerald-500/25'
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Descargar aplicación</span>
            </button>
          )}
        </div>
      </nav>
      )}
        </>
      )}

      {/* Main Content Area */}
      <main className={mainContainerClass}>
        {activeTab === 'CATALOG' && (
          <GamesCatalog
            onSelectGame={handleLaunchGame}
            onOpenMultiplayer={(sceneKey) => {
              setMpPreselectedScene(sceneKey);
              setActiveTab('MULTIPLAYER');
            }}
            onOpenDownloadPage={() => setActiveTab('DOWNLOAD')}
            activeSceneKey={currentActiveGameScene}
            deviceType={deviceType}
          />
        )}

        <GameChunkErrorBoundary
          resetKey={activeTab}
          onReturnToCatalog={() => setActiveTab('CATALOG')}
        >
          <Suspense
            fallback={
              <div className="w-full min-h-[360px] flex flex-col items-center justify-center gap-2.5 text-slate-300">
                <Loader2 className="w-6 h-6 text-cyan-400 animate-spin" />
                <span className="text-xs font-semibold">Cargando módulo...</span>
              </div>
            }
          >
            {activeTab === 'DOWNLOAD' && (
              <DownloadAppPage
                onBackToCatalog={() => setActiveTab('CATALOG')}
                onLaunchGame={handleLaunchGame}
              />
            )}

            {activeTab === 'MULTIPLAYER' && (
              <MultiplayerLobby
                initialSceneKey={mpPreselectedScene}
                initialRoomCode={initialRoomCode}
                onEnterActiveGame={handleLaunchGame}
              />
            )}

            {activeTab === 'EYETRACK' && <EyeTrackingTest />}

            {activeTab === 'CALIBRATION' && <DichopticCalibrationTool />}

            {activeTab === 'ANALYTICS' && <ClinicalAnalyticsDashboard />}

            {activeTab === 'PROTOCOL' && <PatientProtocolCard />}
          </Suspense>
        </GameChunkErrorBoundary>

        {/* Phaser Game Viewport (Kept mounted for fast responsive rendering) */}
        <div
          className={`${
            useUnifiedMobileGameBar
              ? 'flex-1 min-h-0 flex flex-col gap-1.5'
              : isPhone
              ? 'space-y-1.5'
              : 'space-y-3'
          } ${activeTab === 'GAME' ? (useUnifiedMobileGameBar ? 'flex' : 'block') : 'hidden'}`}
        >
          {/* Quick Active Game Header Bar (Desktop & Tablet only; Phones use unified top bar above) */}
          {!useUnifiedMobileGameBar && (
            <div className="flex items-center justify-between bg-slate-900/90 border border-slate-800 px-4 py-2.5 rounded-xl text-xs">
              <div className="flex items-center space-x-2 shrink-0">
                <button
                  onClick={() => setActiveTab('CATALOG')}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center space-x-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Volver al Catálogo</span>
                </button>
                <span className="text-slate-500">·</span>
                <span className="text-slate-300 font-semibold">
                  Juego Activo:{' '}
                  <strong className="text-blue-400">{activeGameName}</strong>
                </span>
              </div>

            <div className="flex items-center space-x-1.5 overflow-x-auto py-1">
              <button
                onClick={() => handleLaunchGame('FutbolProScene')}
                className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold transition whitespace-nowrap ${
                  currentActiveGameScene.includes('FutbolPro')
                    ? 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/50'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                Fútbol Pro
              </button>

              <button
                onClick={() => handleLaunchGame('GuardianesDelReinoScene')}
                className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold transition ${
                  currentActiveGameScene.includes('GuardianesDelReino')
                    ? 'bg-amber-500/30 text-amber-200 border border-amber-400/50'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                Guardianes del Reino
              </button>

              <button
                onClick={() => handleLaunchGame('WelcomeScene')}
                className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold transition ${
                  !currentActiveGameScene.includes('FutbolPro') &&
                  !currentActiveGameScene.includes('GuardianesDelReino') &&
                  !currentActiveGameScene.includes('XGalaga') &&
                  !currentActiveGameScene.includes('Arkanoid') &&
                  !currentActiveGameScene.includes('CyberPac') &&
                  !currentActiveGameScene.includes('NeonDash') &&
                  !currentActiveGameScene.includes('RoadFighter') &&
                  !currentActiveGameScene.includes('StickmanDuelist') &&
                  !currentActiveGameScene.includes('Parkour') &&
                  !currentActiveGameScene.includes('CoreDefense') &&
                  !currentActiveGameScene.includes('BubbleShooter') &&
                  !currentActiveGameScene.includes('VoxelCraft') &&
                  !currentActiveGameScene.includes('WorldConqueror')
                    ? 'bg-amber-600/30 text-amber-300 border border-amber-500/40'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                Space Treasure
              </button>

              <button
                onClick={() => handleLaunchGame('XGalagaWelcomeScene')}
                className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold transition ${
                  currentActiveGameScene.includes('XGalaga')
                    ? 'bg-cyan-600/30 text-cyan-300 border border-cyan-500/40'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                X-Galaga 90s
              </button>

              <button
                onClick={() => handleLaunchGame('ArkanoidWelcomeScene')}
                className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold transition ${
                  currentActiveGameScene.includes('Arkanoid')
                    ? 'bg-rose-600/30 text-rose-300 border border-rose-500/40'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                Arkanoid 90s
              </button>

              <button
                onClick={() => handleLaunchGame('CyberPacWelcomeScene')}
                className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold transition ${
                  currentActiveGameScene.includes('CyberPac')
                    ? 'bg-amber-500/30 text-amber-300 border border-amber-400/40'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                Cyber Pac 90s
              </button>

              <button
                onClick={() => handleLaunchGame('NeonDashWelcomeScene')}
                className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold transition ${
                  currentActiveGameScene.includes('NeonDash')
                    ? 'bg-sky-500/30 text-sky-300 border border-sky-400/40'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                Neon Dash 90s
              </button>

              <button
                onClick={() => handleLaunchGame('RoadFighterWelcomeScene')}
                className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold transition ${
                  currentActiveGameScene.includes('RoadFighter')
                    ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-400/40'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                Road Fighter 90s
              </button>

              <button
                onClick={() => handleLaunchGame('StickmanDuelistWelcomeScene')}
                className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold transition ${
                  currentActiveGameScene.includes('StickmanDuelist')
                    ? 'bg-orange-500/30 text-orange-300 border border-orange-400/40'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                Stickman Duelist
              </button>

              <button
                onClick={() => handleLaunchGame('ParkourWelcomeScene')}
                className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold transition ${
                  currentActiveGameScene.includes('Parkour')
                    ? 'bg-violet-500/30 text-violet-300 border border-violet-400/40'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                Neon Parkour
              </button>

              <button
                onClick={() => handleLaunchGame('CoreDefenseWelcomeScene')}
                className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold transition ${
                  currentActiveGameScene.includes('CoreDefense')
                    ? 'bg-cyan-500/30 text-cyan-300 border border-cyan-400/40'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                Core Defense
              </button>

              <button
                onClick={() => handleLaunchGame('BubbleShooterWelcomeScene')}
                className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold transition ${
                  currentActiveGameScene.includes('BubbleShooter')
                    ? 'bg-pink-500/30 text-pink-300 border border-pink-400/40'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                Bubble Shooter
              </button>

              <button
                onClick={() => handleLaunchGame('VoxelCraftWelcomeScene')}
                className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold transition ${
                  currentActiveGameScene.includes('VoxelCraft')
                    ? 'bg-lime-500/30 text-lime-300 border border-lime-400/40'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                Voxel Craft
              </button>

              <button
                onClick={() => handleLaunchGame('WorldConquerorScene')}
                className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold transition ${
                  currentActiveGameScene.includes('WorldConqueror')
                    ? 'bg-amber-500/30 text-amber-300 border border-amber-400/40'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                World Conqueror
              </button>

              <button
                onClick={() => {
                  setShowDiagnostics(!showDiagnostics);
                  if (!showDiagnostics && testResults.length === 0) {
                    handleRunTests();
                  }
                }}
                className="px-2.5 py-1 rounded-lg bg-indigo-900/40 hover:bg-indigo-900/60 text-[11px] text-indigo-300 border border-indigo-700/50 flex items-center space-x-1"
              >
                <Activity className="w-3 h-3" />
                <span>Diagnósticos</span>
              </button>
            </div>
          </div>
          )}

          {/* Main Layout Grid: Phaser Canvas + Right Proposal Sidebar */}
          <div
            className={`flex flex-col lg:flex-row gap-2 lg:gap-4 items-stretch lg:items-start justify-between w-full ${
              useUnifiedMobileGameBar ? 'flex-1 min-h-0' : ''
            }`}
          >
            {/* Game Viewport: Three.js 3D Voxel Craft, React Games, or Phaser Canvas */}
            <div
              className={`flex-1 w-full flex flex-col gap-1.5 min-w-0 ${
                useUnifiedMobileGameBar ? 'min-h-0 h-full' : ''
              }`}
            >
              {/* Game-Specific Crisp Live Mobile/Tablet Top HUD for All 10 Phaser Arcade Games */}
              {activeTab === 'GAME' && !isStandaloneReactGame && (
                <PhaserMobileHud
                  gameRef={gameRef}
                  activeSceneKey={currentActiveGameScene}
                  deviceType={deviceType}
                  isShortLandscape={isShortLandscape}
                  hasTouch={hasTouch}
                  onOpenRoadFighterSectors={
                    currentActiveGameScene.includes('RoadFighter')
                      ? () => setRoadFighterDrawerOpen(true)
                      : undefined
                  }
                />
              )}

              <div
                ref={gameViewportRef}
                className={
                  cssFullscreen
                    ? 'fixed inset-0 z-50 w-screen h-[100dvh] bg-[#060d1f] p-0 rounded-none border-0 overflow-hidden flex items-stretch justify-center'
                    : isFullscreen
                    ? 'w-screen h-[100dvh] bg-[#060d1f] p-0 rounded-none border-0 overflow-hidden flex items-stretch justify-center'
                    : useUnifiedMobileGameBar
                    ? 'flex-1 min-h-0 w-full bg-slate-900 rounded-xl border border-slate-800 shadow-2xl p-1 relative overflow-hidden flex items-center justify-center'
                    : isTablet
                    ? 'flex-1 w-full bg-slate-900 rounded-2xl border border-slate-800 shadow-2xl p-1.5 relative overflow-hidden flex items-center justify-center min-h-[500px] h-[calc(100dvh-185px)] max-h-[760px]'
                    : 'flex-1 w-full bg-slate-900 rounded-2xl border border-slate-800 shadow-2xl p-2 relative overflow-hidden flex items-center justify-center min-h-[640px]'
                }
              >
                <GameChunkErrorBoundary
                  resetKey={`${currentActiveGameScene}-${activeTab}`}
                  onReturnToCatalog={() => setActiveTab('CATALOG')}
                >
                  <Suspense
                    fallback={
                      <div className="w-full h-full min-h-[360px] flex flex-col items-center justify-center gap-2.5 bg-slate-950 text-slate-200">
                        <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
                        <span className="text-xs font-semibold tracking-wide">
                          Cargando {activeGameName}…
                        </span>
                      </div>
                    }
                  >
                    {voxel3DSession && activeTab === 'GAME' && (
                      <div className="w-full h-full">
                        <VoxelCraft3DGame
                          biomeId={voxel3DSession.biomeId}
                          mode={voxel3DSession.mode}
                          isFullscreen={effectiveFullscreen}
                          onToggleFullscreen={handleToggleFullscreen}
                          onExitToMenu={() => handleLaunchGame('VoxelCraftWelcomeScene')}
                        />
                      </div>
                    )}
                    {worldConquerorActive && activeTab === 'GAME' && (
                      <div className="w-full h-full">
                        <WorldConquerorGame
                          isFullscreen={effectiveFullscreen}
                          onToggleFullscreen={handleToggleFullscreen}
                          onExitToCatalog={() => setActiveTab('CATALOG')}
                        />
                      </div>
                    )}
                    {guardianesActive && activeTab === 'GAME' && (
                      <div className="w-full h-full">
                        <GuardianesDelReinoGame
                          isFullscreen={effectiveFullscreen}
                          onToggleFullscreen={handleToggleFullscreen}
                          onExitToCatalog={() => setActiveTab('CATALOG')}
                        />
                      </div>
                    )}
                    {futbolProActive && activeTab === 'GAME' && (
                      <div className="w-full h-full">
                        <FutbolProGame
                          deviceType={deviceType}
                          isLandscape={isLandscape}
                          isShortLandscape={isShortLandscape}
                          hasTouch={hasTouch}
                          isFullscreen={effectiveFullscreen}
                          onToggleFullscreen={handleToggleFullscreen}
                          onExitToCatalog={() => setActiveTab('CATALOG')}
                        />
                      </div>
                    )}
                  </Suspense>
                </GameChunkErrorBoundary>
                {isFullscreen && activeTab === 'GAME' && <AchievementToastOverlay />}
                {activeTab === 'GAME' && loadingGameLabel && (
                  <div className="absolute inset-0 z-30 bg-slate-950/85 flex flex-col items-center justify-center gap-2.5 pointer-events-none">
                    <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
                    <span className="text-xs font-bold tracking-wide text-slate-200">
                      Cargando {activeGameName}…
                    </span>
                  </div>
                )}
                {activeTab === 'GAME' && phaserLoadError && !isStandaloneReactGame && (
                  <div className="absolute inset-0 z-30 bg-slate-950/95 flex flex-col items-center justify-center p-6 text-center gap-3">
                    <p className="text-sm font-extrabold text-amber-300">{activeGameName}</p>
                    <p className="text-xs text-slate-300 max-w-sm leading-relaxed">
                      {phaserLoadError}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleLaunchGame(currentActiveGameScene)}
                        className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer"
                      >
                        Reintentar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPhaserLoadError(null);
                          setActiveTab('CATALOG');
                        }}
                        className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                      >
                        Volver al Catálogo
                      </button>
                    </div>
                  </div>
                )}
                {activeTab === 'GAME' && (
                  <MultiplayerInGameHud
                    activeSceneKey={currentActiveGameScene}
                    onOpenMultiplayerLobby={() => setActiveTab('MULTIPLAYER')}
                  />
                )}
                <div
                  id="phaser-game-container"
                  ref={containerRef}
                  tabIndex={0}
                  onPointerDown={() => {
                    const canvas = containerRef.current?.querySelector('canvas');
                    canvas?.focus();
                    if (gameRef.current) {
                      gameRef.current.scale.refresh();
                    }
                  }}
                  className={`rounded-xl overflow-hidden w-full h-full bg-slate-950 flex items-center justify-center shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-500/40 cursor-pointer ${
                    useUnifiedMobileGameBar
                      ? 'min-h-0'
                      : isTablet
                      ? 'min-h-[460px]'
                      : 'min-h-[600px]'
                  } ${
                    isStandaloneReactGame && activeTab === 'GAME' ? 'hidden' : ''
                  }`}
                />
              </div>

              {/* Game-Specific Touch Control Dock for All 10 Phaser Arcade Games (Mobile & Tablet) */}
              {activeTab === 'GAME' && !isStandaloneReactGame && (
                <PhaserMobileControlDock
                  gameRef={gameRef}
                  activeSceneKey={currentActiveGameScene}
                  deviceType={deviceType}
                  isLandscape={isLandscape}
                  isShortLandscape={isShortLandscape}
                  hasTouch={hasTouch}
                  onOpenRoadFighterSectors={
                    currentActiveGameScene.includes('RoadFighter')
                      ? () => setRoadFighterDrawerOpen(true)
                      : undefined
                  }
                />
              )}
            </div>

            {/* Right Proposal Sidebar (Desktop right column; on Mobile/Tablet opened via Sectores sheet) */}
            {currentActiveGameScene.includes('RoadFighter') && (
              <div className="hidden lg:block shrink-0">
                <RoadFighterProposalSidebar
                  onSelectSector={(sectorIdx) => {
                    if (gameRef.current) {
                      const roadScene = gameRef.current.scene.getScene('RoadFighterScene') as any;
                      if (roadScene && roadScene.scene.isActive()) {
                        roadScene.loadSector?.(sectorIdx);
                      }
                    }
                  }}
                />
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Optical Disclaimer Footer */}
      {!isPhone && (
        <footer className="bg-slate-900/80 border-t border-slate-800/80 px-6 py-2.5 text-xs text-slate-400 flex items-start space-x-3">
          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed text-[11px]">
            <strong className="text-slate-300">Aviso Clínico:</strong> Esta plataforma utiliza estimulación dicóptica experimental mediante separación cromática (Anaglifo Rojo/Cian) y atenuación de contraste interocular. Consulte a su especialista en optometría o terapia visual para la prescripción de los parámetros óptimos.
          </p>
        </footer>
      )}

      {/* Dev Diagnostics Modal */}
      {showDiagnostics && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-3xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
              <div className="flex items-center space-x-2">
                <Activity className="w-5 h-5 text-indigo-400" />
                <h2 className="font-bold text-slate-100 text-base">Development Diagnostics & Test Suite</h2>
              </div>
              <button
                onClick={() => setShowDiagnostics(false)}
                className="text-slate-400 hover:text-slate-200 text-sm px-2 py-1 rounded bg-slate-800"
              >
                ✕ Close
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-sm">
              {/* Compositor View Mode Selector */}
              <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-3">
                <h3 className="font-semibold text-slate-200 text-xs uppercase tracking-wider text-slate-400">
                  Compositor Visual Channel Preview Mode (AC-32)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['ANAGLYPH', 'LEFT_ONLY', 'RIGHT_ONLY', 'DIAGNOSTIC_SPLIT'] as CompositorViewMode[]).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => handleChangeViewMode(mode)}
                      className={`px-3 py-2 rounded-lg text-xs font-semibold border transition ${
                        currentViewMode === mode
                          ? 'bg-indigo-600 text-white border-indigo-500 shadow-md'
                          : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              {/* Automated Tests */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-slate-200 text-xs uppercase tracking-wider text-slate-400">
                    Automated Verification Test Suite
                  </h3>
                  <button
                    onClick={handleRunTests}
                    className="px-3 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium flex items-center space-x-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Run Tests</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {testResults.length === 0 ? (
                    <p className="text-slate-500 text-xs italic">Click 'Run Tests' to execute automated test assertions.</p>
                  ) : (
                    testResults.map((res, i) => (
                      <div
                        key={i}
                        className={`p-3 rounded-lg border flex items-start space-x-3 text-xs ${
                          res.passed
                            ? 'bg-emerald-950/30 border-emerald-800/50 text-emerald-300'
                            : 'bg-rose-950/30 border-rose-800/50 text-rose-300'
                        }`}
                      >
                        {res.passed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <p className="font-semibold">{res.name}</p>
                          <p className="mt-0.5 opacity-90">{res.message}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Hub Menu Drawer (Nav Tabs + Audio + Quality + Clinical Settings) */}
      <ExpandableSheet
        open={mobileHubDrawerOpen}
        onClose={() => setMobileHubDrawerOpen(false)}
        title="NeuroVision Arcade Hub"
        subtitle={activeGameName}
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'CATALOG', label: 'Catálogo', icon: <LayoutGrid className="w-4 h-4" /> },
                { id: 'DOWNLOAD', label: 'Descargar App', icon: <Download className="w-4 h-4" /> },
                { id: 'MULTIPLAYER', label: 'Multijugador', icon: <Wifi className="w-4 h-4" /> },
                { id: 'EYETRACK', label: 'Test Mirada', icon: <Camera className="w-4 h-4" /> },
                { id: 'CALIBRATION', label: 'Calibración', icon: <Glasses className="w-4 h-4" /> },
                { id: 'ANALYTICS', label: 'Métricas', icon: <BarChart3 className="w-4 h-4" /> },
                { id: 'PROTOCOL', label: 'Protocolo', icon: <UserCheck className="w-4 h-4" /> },
              ] as Array<{ id: PlatformTab; label: string; icon: React.ReactNode }>
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'MULTIPLAYER') setMpPreselectedScene(currentActiveGameScene);
                  setActiveTab(item.id);
                  setMobileHubDrawerOpen(false);
                }}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-100 text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <span className="text-blue-400">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-800 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileHubDrawerOpen(false);
                setShowAchievements(true);
              }}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs font-bold flex items-center gap-2 cursor-pointer"
            >
              <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="truncate">
                Logros ({unlockedAchievementsCount}/{AchievementManager.getTotalCount()})
              </span>
            </button>
            <button
              type="button"
              onClick={handleCycleQuality}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-sky-500/15 border border-sky-400/40 text-sky-200 text-xs font-bold flex items-center gap-2 cursor-pointer"
            >
              <Gauge className="w-4 h-4 shrink-0" />
              <span className="truncate">{qualityLabelMap[qualityProfile.preference]}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileHubDrawerOpen(false);
                setShowClinicalSettings(true);
              }}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-emerald-600/20 border border-emerald-500/40 text-emerald-200 text-xs font-bold flex items-center gap-2 cursor-pointer"
            >
              <Sliders className="w-4 h-4 shrink-0" />
              <span className="truncate">Contraste ({clinicalState.fellowEyeContrast}%)</span>
            </button>
            <button
              type="button"
              onClick={handleToggleMute}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-2 cursor-pointer"
            >
              {muted ? (
                <VolumeX className="w-4 h-4 text-red-400 shrink-0" />
              ) : (
                <Volume2 className="w-4 h-4 text-emerald-400 shrink-0" />
              )}
              <span>{muted ? 'Sonido OFF' : 'Sonido ON'}</span>
            </button>
            <button
              type="button"
              onClick={handleToggleMusic}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-2 cursor-pointer col-span-2"
            >
              <Music className={`w-4 h-4 shrink-0 ${isMusicPlaying ? 'text-amber-400' : 'text-slate-400'}`} />
              <span>{isMusicPlaying ? 'Música Jumper: ON' : 'Activar Música Jumper BGM'}</span>
            </button>
            <PWAInstallButton
              variant="drawer"
              onInstalledOrAction={() => setMobileHubDrawerOpen(false)}
            />
          </div>
        </div>
      </ExpandableSheet>

      {/* Road Fighter Mobile/Tablet Collapsible Sectors & Info Sheet */}
      <ExpandableSheet
        open={roadFighterDrawerOpen && currentActiveGameScene.includes('RoadFighter')}
        onClose={() => setRoadFighterDrawerOpen(false)}
        title="Reto Vial Cuba · Sectores"
        subtitle="Selecciona cualquier circuito de Cuba"
      >
        <RoadFighterProposalSidebar
          embedded
          onSelectSector={(sectorIdx) => {
            if (gameRef.current) {
              const roadScene = gameRef.current.scene.getScene('RoadFighterScene') as any;
              if (roadScene && roadScene.scene.isActive()) {
                roadScene.loadSector?.(sectorIdx);
              }
            }
            setRoadFighterDrawerOpen(false);
          }}
        />
      </ExpandableSheet>

      {/* Clinical Settings Modal */}
      <ClinicalSettingsModal
        isOpen={showClinicalSettings}
        onClose={() => setShowClinicalSettings(false)}
      />

      {/* Platform Unlockable Achievements Modal */}
      <AchievementsModal
        isOpen={showAchievements}
        onClose={() => setShowAchievements(false)}
      />

      {/* Native-App-Style Fixed Bottom Navigation Bar on Mobile Phones */}
      {useMobileBottomTabBar && (
        <nav
          aria-label="Navegación principal de la app"
          className="fixed bottom-0 inset-x-0 z-40 bg-slate-950/95 border-t border-slate-800/95 safe-pb safe-px px-2 pt-1.5 backdrop-blur"
        >
          <div className="grid grid-cols-5 gap-1 max-w-md mx-auto">
            <button
              type="button"
              onClick={() => setActiveTab('CATALOG')}
              className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-bold gap-0.5 transition cursor-pointer ${
                activeTab === 'CATALOG'
                  ? 'text-cyan-300 bg-cyan-500/15'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span>Juegos</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('GAME')}
              className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-bold gap-0.5 transition cursor-pointer ${
                activeTab === 'GAME'
                  ? 'text-emerald-300 bg-emerald-500/15'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Gamepad2 className="w-4 h-4" />
              <span>Jugar</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMpPreselectedScene(currentActiveGameScene);
                setActiveTab('MULTIPLAYER');
              }}
              className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-bold gap-0.5 transition cursor-pointer ${
                activeTab === 'MULTIPLAYER'
                  ? 'text-cyan-300 bg-cyan-500/15'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Wifi className="w-4 h-4" />
              <span>Online</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAchievements(true)}
              className="flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-bold gap-0.5 text-slate-400 hover:text-amber-300 transition cursor-pointer"
            >
              <Trophy className="w-4 h-4" />
              <span>Logros</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileHubDrawerOpen(true)}
              className="flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-bold gap-0.5 text-slate-400 hover:text-blue-300 transition cursor-pointer"
            >
              <Menu className="w-4 h-4" />
              <span>Más</span>
            </button>
          </div>
        </nav>
      )}

      {!(isFullscreen && activeTab === 'GAME') && <AchievementToastOverlay />}
      <PWAStatusBanners />
      <DevPerfOverlay />
    </div>
  );
}

