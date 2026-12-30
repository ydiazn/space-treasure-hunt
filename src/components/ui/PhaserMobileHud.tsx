import React, { useEffect, useState } from 'react';
import Phaser from 'phaser';
import {
  FastForward,
  Flame,
  Fuel,
  Gauge,
  Heart,
  Info,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  Star,
  Timer,
  Zap,
} from 'lucide-react';
import { DeviceType } from '../../hooks/useResponsiveDevice';
import { ExpandableSheet } from './ResponsiveGameUI';

interface PhaserMobileHudProps {
  gameRef: React.MutableRefObject<Phaser.Game | null>;
  activeSceneKey: string;
  deviceType: DeviceType;
  isShortLandscape: boolean;
  hasTouch: boolean;
  onOpenRoadFighterSectors?: () => void;
}

type ArcadeGameFamily =
  | 'space_treasure'
  | 'x_galaga'
  | 'arkanoid'
  | 'cyber_pac'
  | 'neon_dash'
  | 'road_fighter'
  | 'stickman'
  | 'parkour'
  | 'core_defense'
  | 'bubble_shooter'
  | 'voxel_craft'
  | 'other';

interface LiveHudTelemetry {
  sceneKey: string;
  isPaused: boolean;
  score: number;
  lives: number;
  hp: number;
  maxHp: number;
  level: number;
  wave: number;
  maxWaves: number;
  progressPct: number;
  stars: number;
  gems: number;
  powerCells: number;
  powerCellsNeeded: number;
  dotsRemaining: number;
  totalDots: number;
  combo: number;
  emp: number;
  fuel: number;
  nitro: number;
  speedKmh: number;
  sector: number;
  energy: number;
  simSpeed: 1 | 2;
  shotsUntilDrop: number;
  elapsedSec: number;
  modeLabel: string;
  p1Hp: number;
  p1MaxHp: number;
  p2Hp: number;
  p2MaxHp: number;
  p1Wins: number;
  p2Wins: number;
  p1Weapon: string;
  p2Weapon: string;
}

const DEFAULT_TELEMETRY: LiveHudTelemetry = {
  sceneKey: '',
  isPaused: false,
  score: 0,
  lives: 3,
  hp: 100,
  maxHp: 100,
  level: 1,
  wave: 1,
  maxWaves: 10,
  progressPct: 0,
  stars: 0,
  gems: 0,
  powerCells: 0,
  powerCellsNeeded: 2,
  dotsRemaining: 0,
  totalDots: 0,
  combo: 0,
  emp: 0,
  fuel: 100,
  nitro: 60,
  speedKmh: 0,
  sector: 1,
  energy: 0,
  simSpeed: 1,
  shotsUntilDrop: 6,
  elapsedSec: 0,
  modeLabel: '',
  p1Hp: 100,
  p1MaxHp: 100,
  p2Hp: 100,
  p2MaxHp: 100,
  p1Wins: 0,
  p2Wins: 0,
  p1Weapon: 'P1',
  p2Weapon: 'Rival',
};

const FAMILY_META: Record<
  ArcadeGameFamily,
  {
    title: string;
    welcomeScene: string;
    playScene: string;
    accentBorder: string;
    accentText: string;
    objective: string;
    tips: string[];
  }
> = {
  space_treasure: {
    title: 'Space Treasure Hunt',
    welcomeScene: 'WelcomeScene',
    playScene: 'GameplayScene',
    accentBorder: 'border-amber-400/35',
    accentText: 'text-amber-300',
    objective: 'Explora el planeta, recoge las células de energía y llega al portal espacial.',
    tips: [
      'Usa Izq / Der y Saltar para recorrer plataformas y evitar peligros.',
      'Pulsa Disparar o Poder para neutralizar enemigos y abrir puertas.',
    ],
  },
  x_galaga: {
    title: 'X-Galaga 90s',
    welcomeScene: 'XGalagaWelcomeScene',
    playScene: 'XGalagaScene',
    accentBorder: 'border-cyan-400/35',
    accentText: 'text-cyan-300',
    objective: 'Destruye oleadas alienígenas, esquiva torpedos y derrota a la Nave Nodriza.',
    tips: [
      'Mantén Fuego para disparar ráfagas mientras esquivas con Izq / Der.',
      'Pulsa EMP cuando la pantalla se llene de proyectiles.',
    ],
  },
  arkanoid: {
    title: 'Neon Arkanoid 90s',
    welcomeScene: 'ArkanoidWelcomeScene',
    playScene: 'ArkanoidScene',
    accentBorder: 'border-rose-400/35',
    accentText: 'text-rose-300',
    objective: 'Rompe todos los bloques de energía y atrapa cápsulas de poder sin perder la bola.',
    tips: [
      'Desliza el dedo sobre la pantalla o usa Izq / Der para mover la barra.',
      'Pulsa Lanzar / Láser para soltar la bola o activar el cañón láser.',
    ],
  },
  cyber_pac: {
    title: 'Cyber Pac 90s',
    welcomeScene: 'CyberPacWelcomeScene',
    playScene: 'CyberPacScene',
    accentBorder: 'border-amber-400/40',
    accentText: 'text-amber-300',
    objective: 'Consume todos los pellets del laberinto evitando a los ciber-fantasmas.',
    tips: [
      'Anticipa los giros en la cruceta direccional antes de cada cruce.',
      'Los nodos energizadores te permiten cazar fantasmas por puntos extra.',
    ],
  },
  neon_dash: {
    title: 'Neon Dash 90s',
    welcomeScene: 'NeonDashWelcomeScene',
    playScene: 'NeonDashScene',
    accentBorder: 'border-sky-400/35',
    accentText: 'text-sky-300',
    objective: 'Supera obstáculos al ritmo de la pista y alcanza el 100% con 3 estrellas.',
    tips: [
      'Toca el botón Saltar / Volar o cualquier zona del lienzo para saltar.',
      'En modo Nave espacial mantén pulsado para ascender con precisión.',
    ],
  },
  road_fighter: {
    title: 'Reto Vial Cuba',
    welcomeScene: 'RoadFighterWelcomeScene',
    playScene: 'RoadFighterScene',
    accentBorder: 'border-emerald-400/35',
    accentText: 'text-emerald-300',
    objective: 'Recorre los 5 sectores cubanos esquivando tráfico y recogiendo combustible.',
    tips: [
      'Mantén Gas para acelerar y activa Nitro en rectas despejadas.',
      'Toca Sectores para cambiar directamente de circuito.',
    ],
  },
  stickman: {
    title: 'Stickman Duelist',
    welcomeScene: 'StickmanDuelistWelcomeScene',
    playScene: 'StickmanDuelistScene',
    accentBorder: 'border-orange-400/40',
    accentText: 'text-orange-300',
    objective: 'Derrota a tu oponente en combates físicos con armas y habilidades especiales.',
    tips: [
      'Usa Izq / Der y Salto para dominar la arena y evitar caer.',
      'Combina Atacar, Especial y Defensa para bloquear y contraatacar.',
    ],
  },
  parkour: {
    title: 'Neon Parkour',
    welcomeScene: 'ParkourWelcomeScene',
    playScene: 'ParkourScene',
    accentBorder: 'border-violet-400/35',
    accentText: 'text-violet-300',
    objective: 'Completa el circuito urbano encadenando wall-jumps, deslizamientos y dashes.',
    tips: [
      'Pulsa Salto contra un muro para encadenar wall-jumps.',
      'Usa Deslizar bajo láseres y Dash para salvar huecos amplios.',
    ],
  },
  core_defense: {
    title: 'Core Defense',
    welcomeScene: 'CoreDefenseWelcomeScene',
    playScene: 'CoreDefenseScene',
    accentBorder: 'border-cyan-400/40',
    accentText: 'text-cyan-300',
    objective: 'Protege el Núcleo Central construyendo y mejorando torretas defensivas.',
    tips: [
      'Selecciona una torreta en la barra inferior y toca un pedestal del mapa.',
      'Usa 1x/2x arriba para controlar la velocidad y Poderes para emergencias.',
    ],
  },
  bubble_shooter: {
    title: 'Prism Pop',
    welcomeScene: 'BubbleShooterWelcomeScene',
    playScene: 'BubbleShooterScene',
    accentBorder: 'border-pink-400/35',
    accentText: 'text-pink-300',
    objective: 'Combina 3 o más burbujas del mismo color y limpia el tablero con avalanchas.',
    tips: [
      'Toca directamente sobre el tablero para apuntar o ajusta con ◄ / ►.',
      'Cambia de burbuja o activa orbes Arcoíris y Bomba cuando estén cargados.',
    ],
  },
  voxel_craft: {
    title: 'Voxel Craft 3D',
    welcomeScene: 'VoxelCraftWelcomeScene',
    playScene: 'VoxelCraftScene',
    accentBorder: 'border-lime-400/35',
    accentText: 'text-lime-300',
    objective: 'Explora mundos 3D por biomas, mina minerales y construye tu refugio.',
    tips: [
      'Elige bioma y modo en la barra inferior táctil y pulsa Jugar 3D.',
    ],
  },
  other: {
    title: 'Arcade Hub',
    welcomeScene: 'WelcomeScene',
    playScene: 'GameplayScene',
    accentBorder: 'border-slate-700',
    accentText: 'text-cyan-300',
    objective: 'Disfruta del juego con interfaz táctil adaptada.',
    tips: ['Usa Pausa o Info para gestionar la partida en cualquier momento.'],
  },
};

function classifyFamily(sceneName: string): ArcadeGameFamily {
  if (sceneName.includes('XGalaga')) return 'x_galaga';
  if (sceneName.includes('Arkanoid')) return 'arkanoid';
  if (sceneName.includes('CyberPac')) return 'cyber_pac';
  if (sceneName.includes('NeonDash')) return 'neon_dash';
  if (sceneName.includes('RoadFighter')) return 'road_fighter';
  if (sceneName.includes('StickmanDuelist')) return 'stickman';
  if (sceneName.includes('Parkour')) return 'parkour';
  if (sceneName.includes('CoreDefense')) return 'core_defense';
  if (sceneName.includes('BubbleShooter')) return 'bubble_shooter';
  if (sceneName.includes('VoxelCraft')) return 'voxel_craft';
  if (
    sceneName === 'GameplayScene' ||
    sceneName === 'WelcomeScene' ||
    sceneName === 'PlanetSelectScene' ||
    sceneName === 'TutorialScene'
  ) {
    return 'space_treasure';
  }
  return 'other';
}

function readSceneTelemetry(scene: any, sceneKey: string): LiveHudTelemetry {
  if (!scene) return { ...DEFAULT_TELEMETRY, sceneKey };
  const num = (v: unknown, fallback = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

  const family = classifyFamily(sceneKey);
  const t: LiveHudTelemetry = {
    ...DEFAULT_TELEMETRY,
    sceneKey,
    isPaused: Boolean(scene.isPaused || scene.state === 'PAUSED'),
  };

  switch (family) {
    case 'space_treasure':
      t.level = num(scene.planetIndex, 0) + 1;
      t.hp = Math.max(0, Math.round(num(scene.playerHp, 100)));
      t.maxHp = Math.max(1, Math.round(num(scene.playerMaxHp, 100)));
      t.powerCells = num(scene.powerCellsCollected, 0);
      t.powerCellsNeeded = Math.max(1, num(scene.totalPowerCellsNeeded, 2));
      t.gems = num(scene.localCrystalsCollected, 0);
      t.score = num(scene.localScore, 0);
      break;
    case 'x_galaga':
      t.score = num(scene.playerScore, 0);
      t.lives = num(scene.playerLives, 3);
      t.wave = num(scene.wave, 1);
      t.emp = num(scene.smartBombs, 0);
      t.hp = num(scene.shieldHp, 0);
      break;
    case 'arkanoid':
      t.score = num(scene.score, 0);
      t.lives = num(scene.lives, 3);
      t.level = num(scene.currentStage, 1);
      t.combo = num(scene.combo, 0);
      break;
    case 'cyber_pac':
      t.score = num(scene.score, 0);
      t.lives = num(scene.lives, 3);
      t.level = num(scene.currentStage, 1);
      t.dotsRemaining = num(scene.dotsRemaining, 0);
      t.totalDots = num(scene.totalDots, 0);
      break;
    case 'neon_dash': {
      const dist = num(scene.distanceTraveled, 0);
      const len = Math.max(1, num(scene.levelLength, 6650));
      t.progressPct = Math.max(0, Math.min(100, Math.round((dist / len) * 100)));
      t.stars = num(scene.starsCollected, 0);
      t.score = num(scene.score, 0);
      t.modeLabel = typeof scene.modeBadgeText?.text === 'string' ? scene.modeBadgeText.text : '';
      break;
    }
    case 'road_fighter': {
      t.sector = num(scene.currentSector, 1);
      t.fuel = Math.max(0, Math.min(100, Math.round(num(scene.fuel, 100))));
      t.nitro = Math.max(0, Math.min(100, Math.round(num(scene.nitro, 0))));
      t.speedKmh = Math.max(0, Math.round(num(scene.playerSpeed, 0) * 0.42));
      t.score = num(scene.score, 0);
      const dist = num(scene.distanceTraveled, 0);
      const goal = Math.max(1, num(scene.sectorGoalDistance, 6000));
      t.progressPct = Math.max(0, Math.min(100, Math.round((dist / goal) * 100)));
      break;
    }
    case 'stickman': {
      t.p1Hp = Math.max(0, Math.round(num(scene.p1?.hp, 100)));
      t.p1MaxHp = Math.max(1, Math.round(num(scene.p1?.maxHp, 100)));
      t.p2Hp = Math.max(0, Math.round(num(scene.p2?.hp, 100)));
      t.p2MaxHp = Math.max(1, Math.round(num(scene.p2?.maxHp, 100)));
      t.p1Wins = num(scene.p1Wins, 0);
      t.p2Wins = num(scene.p2Wins, 0);
      t.p1Weapon = scene.p1?.weapon?.shortName || 'P1';
      t.p2Weapon = scene.p2?.weapon?.shortName || 'Rival';
      t.elapsedSec = Math.max(0, Math.floor(num(scene.elapsedTime, 0)));
      break;
    }
    case 'parkour': {
      t.elapsedSec = Math.max(0, num(scene.elapsedMs, 0) / 1000);
      t.gems = num(scene.gemsCollected, 0);
      const pctText = typeof scene.progressPctText?.text === 'string' ? scene.progressPctText.text : '0%';
      t.progressPct = Math.max(0, Math.min(100, parseInt(pctText.replace(/[^\d]/g, ''), 10) || 0));
      break;
    }
    case 'core_defense':
      t.hp = Math.max(0, Math.round(num(scene.coreHp, 100)));
      t.energy = Math.max(0, Math.round(num(scene.energy, 0)));
      t.score = num(scene.score, 0);
      t.wave = num(scene.waveIndex, 0) + 1;
      t.maxWaves = Array.isArray(scene.level?.waves) ? scene.level.waves.length : 10;
      t.simSpeed = scene.simSpeed === 2 ? 2 : 1;
      t.emp = num(scene.empCharges, 0);
      break;
    case 'bubble_shooter':
      t.score = num(scene.score, 0);
      t.level = num(scene.level?.index, 1);
      t.shotsUntilDrop = num(scene.shotsUntilDrop, 6);
      t.combo = num(scene.combo, 0);
      break;
    default:
      break;
  }

  return t;
}

function dispatchKeyTap(code: string, key: string, keyCode: number) {
  window.dispatchEvent(
    new KeyboardEvent('keydown', { key, code, keyCode, which: keyCode, bubbles: true, cancelable: true })
  );
  window.setTimeout(() => {
    window.dispatchEvent(
      new KeyboardEvent('keyup', { key, code, keyCode, which: keyCode, bubbles: true, cancelable: true })
    );
  }, 60);
}

export const PhaserMobileHud: React.FC<PhaserMobileHudProps> = ({
  gameRef,
  activeSceneKey,
  deviceType,
  isShortLandscape,
  hasTouch,
  onOpenRoadFighterSectors,
}) => {
  const [telemetry, setTelemetry] = useState<LiveHudTelemetry>({
    ...DEFAULT_TELEMETRY,
    sceneKey: activeSceneKey,
  });
  const [infoOpen, setInfoOpen] = useState(false);

  const shouldShow = deviceType === 'phone' || deviceType === 'tablet' || hasTouch;

  useEffect(() => {
    if (!shouldShow) return;
    const poll = () => {
      const game = gameRef.current;
      if (!game) return;
      const active = game.scene.getScenes(true);
      if (active.length === 0) return;
      const topScene = active[active.length - 1];
      setTelemetry(readSceneTelemetry(topScene, topScene.scene.key));
    };
    poll();
    const id = window.setInterval(poll, 160);
    return () => window.clearInterval(id);
  }, [gameRef, activeSceneKey, shouldShow]);

  if (!shouldShow) return null;

  const liveKey = telemetry.sceneKey || activeSceneKey;
  const family = classifyFamily(liveKey);
  const meta = FAMILY_META[family];

  const isMenuScene =
    liveKey.includes('Welcome') ||
    liveKey.includes('Select') ||
    liveKey.includes('Tutorial') ||
    liveKey.includes('Complete') ||
    liveKey.includes('Check') ||
    liveKey === 'BootScene';

  // On Welcome / Menu screens, don't duplicate a heavy top bar (the bottom Quick-Start Dock handles it cleanly)
  if (isMenuScene) return null;

  const handleTogglePause = () => {
    const game = gameRef.current;
    if (game) {
      const active = game.scene.getScenes(true);
      const top = active[active.length - 1] as any;
      if (top && typeof top.togglePause === 'function') {
        top.togglePause();
        return;
      }
    }
    dispatchKeyTap('KeyP', 'p', 80);
  };

  const handleRestartScene = () => {
    const game = gameRef.current;
    if (!game) return;
    const active = game.scene.getScenes(true);
    const top = active[active.length - 1];
    if (top) {
      setInfoOpen(false);
      top.scene.restart();
    }
  };

  const handleReturnGameMenu = () => {
    const game = gameRef.current;
    if (!game) return;
    const active = game.scene.getScenes(true);
    const top = active[active.length - 1];
    if (top) {
      setInfoOpen(false);
      top.scene.start(meta.welcomeScene);
    }
  };

  const handleToggleCoreSpeed = () => {
    const game = gameRef.current;
    if (!game) return;
    const active = game.scene.getScenes(true);
    const top = active[active.length - 1] as any;
    if (top && (top.simSpeed === 1 || top.simSpeed === 2)) {
      top.simSpeed = top.simSpeed === 1 ? 2 : 1;
      if (top.speedBtnText?.setText) {
        top.speedBtnText.setText(top.simSpeed === 2 ? '⏩ 2x' : '⏩ 1x');
      }
      setTelemetry((prev) => ({ ...prev, simSpeed: top.simSpeed }));
    }
  };

  return (
    <>
      <div
        className={`w-full rounded-xl bg-slate-900/95 border ${meta.accentBorder} shadow-lg px-2.5 ${
          isShortLandscape ? 'py-1' : 'py-1.5'
        } flex items-center justify-between gap-2 select-none shrink-0`}
      >
        {/* Left/Center: Game-Specific Live Readable Telemetry */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 overflow-x-auto no-scrollbar text-[11px] sm:text-xs font-bold tabular-nums">
          {family === 'space_treasure' && (
            <>
              <span className="text-amber-300 font-black whitespace-nowrap">Nv.{telemetry.level}</span>
              <span className="flex items-center gap-1 text-rose-300 whitespace-nowrap">
                <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-400" />
                {telemetry.hp}
              </span>
              <span className="flex items-center gap-1 text-cyan-300 whitespace-nowrap">
                <Zap className="w-3.5 h-3.5" />
                {telemetry.powerCells}/{telemetry.powerCellsNeeded}
              </span>
              <span className="text-slate-100 whitespace-nowrap">
                {telemetry.score.toLocaleString()} pts
              </span>
            </>
          )}

          {family === 'x_galaga' && (
            <>
              <span className="text-cyan-300 font-black whitespace-nowrap">Ol.{telemetry.wave}</span>
              <span className="flex items-center gap-1 text-rose-300 whitespace-nowrap">
                <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-400" />
                {telemetry.lives}
              </span>
              <span className="flex items-center gap-1 text-amber-300 whitespace-nowrap">
                <Zap className="w-3.5 h-3.5" />
                EMP {telemetry.emp}
              </span>
              <span className="text-slate-100 whitespace-nowrap">
                {telemetry.score.toLocaleString()}
              </span>
            </>
          )}

          {family === 'arkanoid' && (
            <>
              <span className="text-rose-300 font-black whitespace-nowrap">Nv.{telemetry.level}</span>
              <span className="flex items-center gap-1 text-rose-300 whitespace-nowrap">
                <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-400" />
                {telemetry.lives}
              </span>
              {telemetry.combo > 1 && (
                <span className="text-amber-300 whitespace-nowrap">x{telemetry.combo}</span>
              )}
              <span className="text-slate-100 whitespace-nowrap">
                {telemetry.score.toLocaleString()}
              </span>
            </>
          )}

          {family === 'cyber_pac' && (
            <>
              <span className="text-amber-300 font-black whitespace-nowrap">Nv.{telemetry.level}</span>
              <span className="flex items-center gap-1 text-rose-300 whitespace-nowrap">
                <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-400" />
                {telemetry.lives}
              </span>
              <span className="text-cyan-300 whitespace-nowrap">
                ● {telemetry.dotsRemaining}
              </span>
              <span className="text-slate-100 whitespace-nowrap">
                {telemetry.score.toLocaleString()}
              </span>
            </>
          )}

          {family === 'neon_dash' && (
            <>
              <div className="flex items-center gap-2 flex-1 min-w-[110px] max-w-[190px]">
                <div className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 to-cyan-300 transition-all duration-150"
                    style={{ width: `${telemetry.progressPct}%` }}
                  />
                </div>
                <span className="text-sky-300 font-black w-8 text-right">{telemetry.progressPct}%</span>
              </div>
              <span className="flex items-center gap-0.5 text-amber-300 whitespace-nowrap">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-300" />
                {telemetry.stars}/3
              </span>
              {telemetry.modeLabel && (
                <span className="text-slate-300 text-[10px] whitespace-nowrap truncate max-w-[70px]">
                  {telemetry.modeLabel}
                </span>
              )}
            </>
          )}

          {family === 'road_fighter' && (
            <>
              <span className="flex items-center gap-1 text-emerald-300 font-black whitespace-nowrap">
                <Gauge className="w-3.5 h-3.5" />
                {telemetry.speedKmh} <span className="text-[9px] text-slate-400">KM/H</span>
              </span>
              <span className="flex items-center gap-1 text-amber-300 whitespace-nowrap">
                <Fuel className="w-3.5 h-3.5" />
                {telemetry.fuel}%
              </span>
              <span className="flex items-center gap-1 text-sky-300 whitespace-nowrap">
                <Flame className="w-3.5 h-3.5 text-orange-400" />
                {telemetry.nitro}%
              </span>
              <span className="text-slate-200 whitespace-nowrap">S{telemetry.sector}</span>
            </>
          )}

          {family === 'stickman' && (
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <div className="flex-1 min-w-[68px]">
                <div className="flex items-center justify-between text-[10px] leading-none mb-0.5">
                  <span className="text-sky-300 font-black truncate">{telemetry.p1Weapon}</span>
                  <span className="text-slate-200">{telemetry.p1Hp}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-sky-400 transition-all duration-150"
                    style={{ width: `${Math.round((telemetry.p1Hp / telemetry.p1MaxHp) * 100)}%` }}
                  />
                </div>
              </div>
              <span className="text-amber-300 font-black text-[11px] shrink-0">
                {telemetry.p1Wins}-{telemetry.p2Wins}
              </span>
              <div className="flex-1 min-w-[68px]">
                <div className="flex items-center justify-between text-[10px] leading-none mb-0.5">
                  <span className="text-slate-200">{telemetry.p2Hp}</span>
                  <span className="text-rose-300 font-black truncate">{telemetry.p2Weapon}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-rose-500 transition-all duration-150 ml-auto"
                    style={{ width: `${Math.round((telemetry.p2Hp / telemetry.p2MaxHp) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {family === 'parkour' && (
            <>
              <span className="flex items-center gap-1 text-violet-300 font-black whitespace-nowrap">
                <Timer className="w-3.5 h-3.5" />
                {telemetry.elapsedSec.toFixed(1)}s
              </span>
              <div className="flex items-center gap-1.5 flex-1 min-w-[80px] max-w-[140px]">
                <div className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-violet-400 transition-all duration-150"
                    style={{ width: `${telemetry.progressPct}%` }}
                  />
                </div>
                <span className="text-slate-200 text-[10px]">{telemetry.progressPct}%</span>
              </div>
              <span className="flex items-center gap-1 text-amber-300 whitespace-nowrap">
                <Sparkles className="w-3.5 h-3.5" />
                {telemetry.gems}
              </span>
            </>
          )}

          {family === 'core_defense' && (
            <>
              <span className="flex items-center gap-1 text-rose-300 font-black whitespace-nowrap">
                <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-400" />
                {telemetry.hp}
              </span>
              <span className="flex items-center gap-1 text-amber-300 font-black whitespace-nowrap">
                <Zap className="w-3.5 h-3.5" />
                {telemetry.energy}
              </span>
              <span className="text-cyan-300 whitespace-nowrap">
                Ol.{telemetry.wave}/{telemetry.maxWaves}
              </span>
              <span className="text-slate-200 whitespace-nowrap">
                {telemetry.score.toLocaleString()}
              </span>
            </>
          )}

          {family === 'bubble_shooter' && (
            <>
              <span className="text-pink-300 font-black whitespace-nowrap">Nv.{telemetry.level}</span>
              <span className="text-slate-100 whitespace-nowrap">
                {telemetry.score.toLocaleString()} pts
              </span>
              <span className="text-cyan-300 whitespace-nowrap">↓ {telemetry.shotsUntilDrop}</span>
              {telemetry.combo > 1 && (
                <span className="text-amber-300 whitespace-nowrap">x{telemetry.combo}</span>
              )}
            </>
          )}
        </div>

        {/* Right: Clean, Non-Overlapping Action Triggers */}
        <div className="flex items-center gap-1.5 shrink-0">
          {family === 'core_defense' && (
            <button
              type="button"
              onClick={handleToggleCoreSpeed}
              className={`touch-btn min-w-[38px] min-h-[36px] px-2 rounded-lg border text-[11px] font-black flex items-center justify-center gap-0.5 cursor-pointer active:scale-95 ${
                telemetry.simSpeed === 2
                  ? 'bg-amber-500/25 border-amber-400/60 text-amber-200'
                  : 'bg-slate-800 border-slate-700 text-slate-200'
              }`}
              title="Velocidad 1x / 2x"
            >
              <FastForward className="w-3.5 h-3.5" />
              <span>{telemetry.simSpeed}x</span>
            </button>
          )}

          {family === 'road_fighter' && onOpenRoadFighterSectors && (
            <button
              type="button"
              onClick={onOpenRoadFighterSectors}
              className="touch-btn min-h-[36px] px-2.5 rounded-lg bg-sky-500/20 border border-sky-400/50 text-sky-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer active:scale-95"
              title="Cambiar sector"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden xs:inline sm:inline">Sectores</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setInfoOpen(true)}
            className="touch-btn min-w-[36px] min-h-[36px] px-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer active:scale-95"
            title="Información y opciones"
            aria-label="Información y opciones"
          >
            <Info className="w-3.5 h-3.5 text-cyan-300" />
          </button>

          <button
            type="button"
            onClick={handleTogglePause}
            className={`touch-btn min-w-[36px] min-h-[36px] px-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer active:scale-95 ${
              telemetry.isPaused
                ? 'bg-emerald-600 border-emerald-300 text-white'
                : 'bg-slate-800 border-slate-700 text-amber-300'
            }`}
            title={telemetry.isPaused ? 'Reanudar' : 'Pausa'}
            aria-label={telemetry.isPaused ? 'Reanudar' : 'Pausa'}
          >
            {telemetry.isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Expandable Match Info, Stats & Quick Actions Sheet */}
      <ExpandableSheet
        open={infoOpen}
        onClose={() => setInfoOpen(false)}
        title={meta.title}
        subtitle="Resumen en vivo y opciones de partida"
      >
        <div className="space-y-4">
          <p className="text-slate-200 font-semibold leading-relaxed">{meta.objective}</p>

          <ul className="space-y-1.5 text-slate-300">
            {meta.tips.map((tip, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className={`${meta.accentText} font-black`}>•</span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => {
                setInfoOpen(false);
                handleTogglePause();
              }}
              className="touch-btn min-h-[44px] px-3 rounded-xl bg-sky-600/25 border border-sky-400/50 text-sky-100 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              {telemetry.isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              <span>{telemetry.isPaused ? 'Reanudar' : 'Pausar'}</span>
            </button>

            <button
              type="button"
              onClick={handleRestartScene}
              className="touch-btn min-h-[44px] px-3 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-100 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reiniciar</span>
            </button>

            <button
              type="button"
              onClick={handleReturnGameMenu}
              className="touch-btn min-h-[44px] px-3 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Layers className="w-4 h-4 text-slate-300" />
              <span>Menú del Juego</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setInfoOpen(false);
                window.dispatchEvent(new CustomEvent('open-clinical-settings'));
              }}
              className="touch-btn min-h-[44px] px-3 rounded-xl bg-emerald-600/20 border border-emerald-400/45 text-emerald-100 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sliders className="w-4 h-4 text-emerald-300" />
              <span>Contraste</span>
            </button>
          </div>
        </div>
      </ExpandableSheet>
    </>
  );
};
