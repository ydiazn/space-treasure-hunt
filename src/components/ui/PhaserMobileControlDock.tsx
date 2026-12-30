import React, { useCallback, useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Flame,
  Gamepad2,
  Info,
  Play,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { DeviceType } from '../../hooks/useResponsiveDevice';
import { ExpandableSheet, TouchActionButton } from './ResponsiveGameUI';
import { VoxelBiomeId, VoxelGameMode } from '../../game/scenes/voxelCraftData';

interface PhaserMobileControlDockProps {
  gameRef: React.MutableRefObject<Phaser.Game | null>;
  activeSceneKey: string;
  deviceType: DeviceType;
  isLandscape: boolean;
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

interface SyntheticKeySpec {
  key: string;
  code: string;
  keyCode: number;
}

const KEY_SPECS: Record<string, SyntheticKeySpec> = {
  ArrowLeft: { key: 'ArrowLeft', code: 'ArrowLeft', keyCode: 37 },
  ArrowUp: { key: 'ArrowUp', code: 'ArrowUp', keyCode: 38 },
  ArrowRight: { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 },
  ArrowDown: { key: 'ArrowDown', code: 'ArrowDown', keyCode: 40 },
  Space: { key: ' ', code: 'Space', keyCode: 32 },
  ShiftLeft: { key: 'Shift', code: 'ShiftLeft', keyCode: 16 },
  KeyW: { key: 'w', code: 'KeyW', keyCode: 87 },
  KeyA: { key: 'a', code: 'KeyA', keyCode: 65 },
  KeyS: { key: 's', code: 'KeyS', keyCode: 83 },
  KeyD: { key: 'd', code: 'KeyD', keyCode: 68 },
  KeyE: { key: 'e', code: 'KeyE', keyCode: 69 },
  KeyF: { key: 'f', code: 'KeyF', keyCode: 70 },
  KeyB: { key: 'b', code: 'KeyB', keyCode: 66 },
  KeyP: { key: 'p', code: 'KeyP', keyCode: 80 },
  KeyQ: { key: 'q', code: 'KeyQ', keyCode: 81 },
  KeyR: { key: 'r', code: 'KeyR', keyCode: 82 },
  KeyU: { key: 'u', code: 'KeyU', keyCode: 85 },
  KeyX: { key: 'x', code: 'KeyX', keyCode: 88 },
  Digit1: { key: '1', code: 'Digit1', keyCode: 49 },
  Digit2: { key: '2', code: 'Digit2', keyCode: 50 },
  Digit3: { key: '3', code: 'Digit3', keyCode: 51 },
  Digit4: { key: '4', code: 'Digit4', keyCode: 52 },
  Digit5: { key: '5', code: 'Digit5', keyCode: 53 },
};

function dispatchSyntheticKey(type: 'keydown' | 'keyup', codeName: string): void {
  const spec = KEY_SPECS[codeName];
  if (!spec) return;
  const ev = new KeyboardEvent(type, {
    key: spec.key,
    code: spec.code,
    keyCode: spec.keyCode,
    which: spec.keyCode,
    bubbles: true,
    cancelable: true,
  });
  window.dispatchEvent(ev);
}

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

const GAME_GUIDE_COPY: Record<
  ArcadeGameFamily,
  {
    title: string;
    playScene: string;
    secondaryAction?: { label: string; scene: string };
    objective: string;
    tips: string[];
  }
> = {
  space_treasure: {
    title: 'Space Treasure Hunt',
    playScene: 'GameplayScene',
    secondaryAction: { label: 'Planetas', scene: 'PlanetSelectScene' },
    objective: 'Explora plataformas, recoge las células de energía del planeta y llega al portal.',
    tips: [
      'Usa ◄ / ► para desplazarte y Saltar para alcanzar plataformas elevadas.',
      'Pulsa Disparar o Poder para eliminar monstruos y activar habilidades.',
    ],
  },
  x_galaga: {
    title: 'X-Galaga 90s',
    playScene: 'XGalagaScene',
    objective: 'Destruye las oleadas alienígenas, esquiva torpedos y derrota a la Nave Nodriza.',
    tips: [
      'Desplaza la nave con ◄ / ► y mantén Fuego para disparar ráfagas continuas.',
      'Activa EMP en emergencias para despejar proyectiles y cazas cercanos.',
    ],
  },
  arkanoid: {
    title: 'Neon Arkanoid 90s',
    playScene: 'ArkanoidScene',
    objective: 'Rompe toda la matriz de bloques y atrapa cápsulas de poder sin perder la bola.',
    tips: [
      'Puedes deslizar el dedo directamente sobre la pantalla o usar los botones ◄ / ►.',
      'Usa Lanzar / Láser para liberar la bola o disparar cuando tengas el poder láser.',
    ],
  },
  cyber_pac: {
    title: 'Cyber Pac 90s',
    playScene: 'CyberPacScene',
    objective: 'Recoge todos los pellets del laberinto evitando a los ciber-fantasmas.',
    tips: [
      'Usa la cruceta direccional para girar con antelación antes de cada intersección.',
      'Los energizadores vuelven vulnerables a los fantasmas para sumar puntos extra.',
    ],
  },
  neon_dash: {
    title: 'Neon Dash 90s',
    playScene: 'NeonDashScene',
    objective: 'Salta obstáculos al ritmo y alcanza el 100% del circuito con las 3 estrellas.',
    tips: [
      'Toca el botón Saltar / Volar o cualquier zona del lienzo para saltar al instante.',
      'En modo Nave espacial, mantén presionado para ascender suavemente.',
    ],
  },
  road_fighter: {
    title: 'Reto Vial Cuba',
    playScene: 'RoadFighterScene',
    objective: 'Esquiva tráfico, recoge tanques de gasolina y completa los 5 sectores cubanos.',
    tips: [
      'Mantén Gas para ganar velocidad y usa Nitro en rectas despejadas.',
      'Abre Sectores para saltar directamente a cualquier circuito de Cuba.',
    ],
  },
  stickman: {
    title: 'Stickman Duelist',
    playScene: 'StickmanDuelistScene',
    secondaryAction: { label: 'Tutorial', scene: 'StickmanDuelistTutorialScene' },
    objective: 'Vence a tu rival en la arena física usando choques de arma y habilidades.',
    tips: [
      'Combina ◄ / ► y Salto para controlar el espacio y evitar caer al vacío.',
      'Usa Ataque, Especial y Defensa para desviar golpes y lanzar contraataques.',
    ],
  },
  parkour: {
    title: 'Neon Parkour',
    playScene: 'ParkourScene',
    objective: 'Cruza las azoteas neón encadenando wall-jumps, deslizamientos y dashes.',
    tips: [
      'Pulsa Salto contra un muro para ejecutar Wall-Jump y ganar altura.',
      'Usa Deslizar para pasar bajo barreras láser y Dash para cruzar abismos largos.',
    ],
  },
  core_defense: {
    title: 'Core Defense',
    playScene: 'CoreDefenseScene',
    secondaryAction: { label: 'Jefe Final', scene: 'CoreDefenseBossScene' },
    objective: 'Protege el Núcleo Central colocando y mejorando torretas alrededor del anillo.',
    tips: [
      'Elige una torreta abajo (Láser, Cañón, Eléctrica, Misil o Hielo) y toca un pedestal del mapa.',
      'Toca una torreta colocada y usa Mejorar / Vender, o lanza Bomba, EMP y Escudo.',
    ],
  },
  bubble_shooter: {
    title: 'Prism Pop',
    playScene: 'BubbleShooterScene',
    objective: 'Agrupa 3 o más burbujas del mismo color y provoca avalanchas.',
    tips: [
      'Toca directamente sobre el tablero para apuntar y disparar, o ajusta fino con ◄ / ►.',
      'Usa Cambiar para alternar burbuja y activa orbes Arcoíris o Bomba cuando estén listos.',
    ],
  },
  voxel_craft: {
    title: 'Voxel Craft 3D',
    playScene: 'VoxelCraftScene',
    objective: 'Explora mundos voxel 3D, mina minerales preciosos y construye libremente.',
    tips: [
      'Elige un bioma y modo abajo, y pulsa Jugar 3D para entrar al mundo.',
    ],
  },
  other: {
    title: 'Arcade Hub',
    playScene: 'GameplayScene',
    objective: 'Disfruta del juego con controles táctiles optimizados.',
    tips: ['Pulsa Pausa arriba si necesitas ajustar contraste o calidad gráfica.'],
  },
};

export const PhaserMobileControlDock: React.FC<PhaserMobileControlDockProps> = ({
  gameRef,
  activeSceneKey,
  deviceType,
  isLandscape,
  isShortLandscape,
  hasTouch,
  onOpenRoadFighterSectors,
}) => {
  const [liveSceneKey, setLiveSceneKey] = useState<string>(activeSceneKey);
  const [guideOpen, setGuideOpen] = useState(false);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [coreTab, setCoreTab] = useState<'turrets' | 'skills'>('turrets');
  const [neonDashLevel, setNeonDashLevel] = useState<1 | 2 | 3>(1);
  const [voxelBiome, setVoxelBiome] = useState<VoxelBiomeId>('emerald_meadow');
  const [voxelMode, setVoxelMode] = useState<VoxelGameMode>('survival');
  const heldKeysRef = useRef<Set<string>>(new Set());

  const releaseAllKeys = useCallback(() => {
    heldKeysRef.current.forEach((code) => dispatchSyntheticKey('keyup', code));
    heldKeysRef.current.clear();
  }, []);

  // Track which Phaser scene is currently active (Welcome vs Active Gameplay)
  useEffect(() => {
    setLiveSceneKey(activeSceneKey);
    const interval = window.setInterval(() => {
      const game = gameRef.current;
      if (!game) return;
      const active = game.scene.getScenes(true);
      if (active.length > 0) {
        const key = active[active.length - 1].scene.key;
        setLiveSceneKey((prev) => (prev === key ? prev : key));
      }
    }, 260);
    return () => window.clearInterval(interval);
  }, [gameRef, activeSceneKey]);

  // Ensure no key ever sticks when scene changes or window loses focus
  useEffect(() => {
    releaseAllKeys();
    const onBlur = () => releaseAllKeys();
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('blur', onBlur);
      releaseAllKeys();
    };
  }, [liveSceneKey, releaseAllKeys]);

  const holdKey = useCallback((code: string) => {
    if (!heldKeysRef.current.has(code)) {
      heldKeysRef.current.add(code);
      dispatchSyntheticKey('keydown', code);
    }
  }, []);

  const releaseKey = useCallback((code: string) => {
    if (heldKeysRef.current.has(code)) {
      heldKeysRef.current.delete(code);
      dispatchSyntheticKey('keyup', code);
    }
  }, []);

  const tapKey = useCallback((code: string) => {
    dispatchSyntheticKey('keydown', code);
    window.setTimeout(() => dispatchSyntheticKey('keyup', code), 65);
  }, []);

  const startPhaserScene = useCallback(
    (targetScene: string, data?: Record<string, unknown>) => {
      const game = gameRef.current;
      if (!game) return;
      const active = game.scene.getScenes(true);
      if (active.length > 0) {
        active[active.length - 1].scene.start(targetScene, data);
      } else {
        game.scene.start(targetScene, data);
      }
    },
    [gameRef]
  );

  // Only show touch control dock on phones, tablets, or touch devices (never clutter desktop)
  const shouldShow = deviceType === 'phone' || deviceType === 'tablet' || hasTouch;
  if (!shouldShow) return null;

  const isWelcomeOrMenu =
    liveSceneKey.includes('Welcome') ||
    liveSceneKey.includes('Select') ||
    liveSceneKey.includes('Tutorial') ||
    liveSceneKey.includes('Complete') ||
    liveSceneKey.includes('Check') ||
    liveSceneKey === 'BootScene';

  const family = classifyFamily(liveSceneKey);
  const guide = GAME_GUIDE_COPY[family];
  const btnSize = isShortLandscape ? 'sm' : 'md';

  // On Welcome / Menu scenes, provide crisp, full-size native mobile launch & option controls
  // so mobile users never have to squint at scaled 1100x660 Phaser menu buttons
  if (isWelcomeOrMenu) {
    return (
      <>
        <div className="w-full rounded-2xl bg-slate-900/95 border border-slate-800 shadow-xl px-3 py-2.5 space-y-2.5 safe-pb shrink-0">
          {family === 'voxel_craft' ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-lime-300 truncate">
                  Voxel Craft 3D · Elige tu Mundo
                </span>
                <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800 shrink-0">
                  {(['survival', 'creative'] as VoxelGameMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setVoxelMode(m)}
                      className={`touch-btn min-h-[34px] px-2.5 rounded-md text-[11px] font-bold transition cursor-pointer ${
                        voxelMode === m
                          ? 'bg-lime-500 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {m === 'survival' ? 'Supervivencia' : 'Creativo'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'emerald_meadow', label: 'Pradera' },
                    { id: 'arctic_peaks', label: 'Ártico' },
                    { id: 'volcanic_crater', label: 'Volcán' },
                  ] as Array<{ id: VoxelBiomeId; label: string }>
                ).map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setVoxelBiome(b.id)}
                    className={`touch-btn min-h-[40px] rounded-xl text-xs font-bold border transition cursor-pointer ${
                      voxelBiome === b.id
                        ? 'bg-lime-500/20 border-lime-400 text-lime-200'
                        : 'bg-slate-800/90 border-slate-700 text-slate-300'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  window.dispatchEvent(
                    new CustomEvent('voxel-craft-3d-start', {
                      detail: { biomeId: voxelBiome, mode: voxelMode },
                    })
                  );
                }}
                className="touch-btn w-full min-h-[46px] rounded-xl bg-gradient-to-r from-lime-500 to-emerald-500 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer active:scale-[0.98]"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Jugar Voxel Craft 3D</span>
              </button>
            </>
          ) : (
            <>
              {family === 'neon_dash' && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-300 shrink-0">Pista:</span>
                  <div className="grid grid-cols-3 gap-1.5 flex-1">
                    {([1, 2, 3] as const).map((lv) => (
                      <button
                        key={lv}
                        type="button"
                        onClick={() => setNeonDashLevel(lv)}
                        className={`touch-btn min-h-[38px] rounded-xl text-xs font-bold border cursor-pointer ${
                          neonDashLevel === lv
                            ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                            : 'bg-slate-800 border-slate-700 text-slate-300'
                        }`}
                      >
                        Nivel {lv}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    startPhaserScene(
                      guide.playScene,
                      family === 'neon_dash' ? { startLevel: neonDashLevel } : undefined
                    )
                  }
                  className="touch-btn flex-1 min-h-[46px] px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer active:scale-[0.98]"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Jugar {guide.title}</span>
                </button>

                {family === 'road_fighter' && onOpenRoadFighterSectors && (
                  <button
                    type="button"
                    onClick={onOpenRoadFighterSectors}
                    className="touch-btn min-h-[46px] px-3 rounded-xl bg-sky-500/20 border border-sky-400/50 text-sky-200 text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer active:scale-95"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    <span>Sectores</span>
                  </button>
                )}

                {guide.secondaryAction && (
                  <button
                    type="button"
                    onClick={() => startPhaserScene(guide.secondaryAction!.scene)}
                    className="touch-btn min-h-[46px] px-3 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 text-xs font-bold shrink-0 cursor-pointer active:scale-95"
                  >
                    {guide.secondaryAction.label}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setGuideOpen(true)}
                  className="touch-btn min-w-[46px] min-h-[46px] px-2.5 rounded-xl bg-slate-800 border border-slate-700 text-cyan-300 text-xs font-bold flex items-center justify-center shrink-0 cursor-pointer active:scale-95"
                  title="Guía de controles"
                  aria-label="Guía de controles"
                >
                  <Info className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </div>

        <ExpandableSheet
          open={guideOpen}
          onClose={() => setGuideOpen(false)}
          title={guide.title}
          subtitle="Controles y objetivo táctil"
        >
          <p className="text-slate-200 font-semibold leading-relaxed">{guide.objective}</p>
          <ul className="space-y-2 text-slate-300">
            {guide.tips.map((tip, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-cyan-400 font-black">•</span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </ExpandableSheet>
      </>
    );
  }

  return (
    <>
      <div className="w-full rounded-2xl bg-slate-900/95 border border-slate-800/95 shadow-xl px-3 py-2 space-y-2 safe-pb select-none shrink-0">
        {/* Slim Dock Collapse Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Gamepad2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="text-[11px] font-bold text-slate-300 truncate">
              Controles · {guide.title}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setControlsCollapsed((v) => !v)}
            className="touch-btn min-h-[32px] px-2.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer active:scale-95"
          >
            {controlsCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Mostrar</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Ocultar</span>
              </>
            )}
          </button>
        </div>

        {/* Game-Specific Ergonomic Thumb Controls */}
        {!controlsCollapsed && (
          <div className={isLandscape && isShortLandscape ? 'py-0.5' : 'pt-0.5'}>
            {/* 1. SPACE TREASURE HUNT */}
            {family === 'space_treasure' && (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <TouchActionButton
                    label="Izq"
                    icon={<ArrowLeft className="w-4 h-4" />}
                    size={btnSize}
                    onPressStart={() => holdKey('ArrowLeft')}
                    onPressEnd={() => releaseKey('ArrowLeft')}
                  />
                  <TouchActionButton
                    label="Der"
                    icon={<ArrowRight className="w-4 h-4" />}
                    size={btnSize}
                    onPressStart={() => holdKey('ArrowRight')}
                    onPressEnd={() => releaseKey('ArrowRight')}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <TouchActionButton
                    label="Poder"
                    tone="violet"
                    size={btnSize}
                    icon={<Sparkles className="w-4 h-4" />}
                    onTap={() => tapKey('KeyE')}
                  />
                  <TouchActionButton
                    label="Fuego"
                    tone="amber"
                    size={btnSize}
                    icon={<Crosshair className="w-4 h-4" />}
                    onTap={() => tapKey('Space')}
                  />
                  <TouchActionButton
                    label="Salto"
                    tone="emerald"
                    size={btnSize}
                    icon={<ArrowUp className="w-4 h-4" />}
                    onPressStart={() => holdKey('ArrowUp')}
                    onPressEnd={() => releaseKey('ArrowUp')}
                  />
                </div>
              </div>
            )}

            {/* 2. X-GALAGA 90s */}
            {family === 'x_galaga' && (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <TouchActionButton
                    label="Izq"
                    icon={<ArrowLeft className="w-4 h-4" />}
                    size={btnSize}
                    onPressStart={() => holdKey('ArrowLeft')}
                    onPressEnd={() => releaseKey('ArrowLeft')}
                  />
                  <TouchActionButton
                    label="Der"
                    icon={<ArrowRight className="w-4 h-4" />}
                    size={btnSize}
                    onPressStart={() => holdKey('ArrowRight')}
                    onPressEnd={() => releaseKey('ArrowRight')}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <TouchActionButton
                    label="EMP"
                    tone="rose"
                    size={btnSize}
                    icon={<Zap className="w-4 h-4" />}
                    onTap={() => tapKey('KeyB')}
                  />
                  <TouchActionButton
                    label="Fuego"
                    tone="sky"
                    size={isShortLandscape ? 'md' : 'lg'}
                    icon={<Crosshair className="w-4 h-4" />}
                    onPressStart={() => holdKey('Space')}
                    onPressEnd={() => releaseKey('Space')}
                  />
                </div>
              </div>
            )}

            {/* 3. NEON ARKANOID 90s */}
            {family === 'arkanoid' && (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <TouchActionButton
                    label="Izq"
                    icon={<ArrowLeft className="w-4 h-4" />}
                    size={btnSize}
                    onPressStart={() => holdKey('ArrowLeft')}
                    onPressEnd={() => releaseKey('ArrowLeft')}
                  />
                  <TouchActionButton
                    label="Der"
                    icon={<ArrowRight className="w-4 h-4" />}
                    size={btnSize}
                    onPressStart={() => holdKey('ArrowRight')}
                    onPressEnd={() => releaseKey('ArrowRight')}
                  />
                </div>
                <TouchActionButton
                  label="Lanzar / Láser"
                  tone="rose"
                  size={btnSize}
                  icon={<Zap className="w-4 h-4" />}
                  onPressStart={() => holdKey('Space')}
                  onPressEnd={() => releaseKey('Space')}
                />
              </div>
            )}

            {/* 4. CYBER PAC 90s */}
            {family === 'cyber_pac' && (
              <div className="flex items-center justify-center py-0.5">
                <div className="grid grid-cols-3 gap-2 items-center">
                  <div />
                  <TouchActionButton
                    label=""
                    title="Arriba"
                    tone="amber"
                    size="sm"
                    className="min-w-[54px] min-h-[46px]"
                    icon={<ArrowUp className="w-5 h-5" />}
                    onPressStart={() => holdKey('ArrowUp')}
                    onPressEnd={() => releaseKey('ArrowUp')}
                  />
                  <div />
                  <TouchActionButton
                    label=""
                    title="Izquierda"
                    tone="amber"
                    size="sm"
                    className="min-w-[54px] min-h-[46px]"
                    icon={<ArrowLeft className="w-5 h-5" />}
                    onPressStart={() => holdKey('ArrowLeft')}
                    onPressEnd={() => releaseKey('ArrowLeft')}
                  />
                  <TouchActionButton
                    label=""
                    title="Abajo"
                    tone="amber"
                    size="sm"
                    className="min-w-[54px] min-h-[46px]"
                    icon={<ArrowDown className="w-5 h-5" />}
                    onPressStart={() => holdKey('ArrowDown')}
                    onPressEnd={() => releaseKey('ArrowDown')}
                  />
                  <TouchActionButton
                    label=""
                    title="Derecha"
                    tone="amber"
                    size="sm"
                    className="min-w-[54px] min-h-[46px]"
                    icon={<ArrowRight className="w-5 h-5" />}
                    onPressStart={() => holdKey('ArrowRight')}
                    onPressEnd={() => releaseKey('ArrowRight')}
                  />
                </div>
              </div>
            )}

            {/* 5. NEON DASH 90s */}
            {family === 'neon_dash' && (
              <div className="flex items-center justify-center">
                <TouchActionButton
                  label="SALTAR / VOLAR (Mantener)"
                  tone="sky"
                  size="md"
                  className="w-full max-w-sm min-h-[52px]"
                  icon={<ArrowUp className="w-5 h-5" />}
                  onPressStart={() => holdKey('Space')}
                  onPressEnd={() => releaseKey('Space')}
                />
              </div>
            )}

            {/* 6. RETO VIAL CUBA (ROAD FIGHTER 90s) */}
            {family === 'road_fighter' && (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <TouchActionButton
                    label="Izq"
                    icon={<ArrowLeft className="w-5 h-5" />}
                    size={btnSize}
                    onPressStart={() => holdKey('ArrowLeft')}
                    onPressEnd={() => releaseKey('ArrowLeft')}
                  />
                  <TouchActionButton
                    label="Der"
                    icon={<ArrowRight className="w-5 h-5" />}
                    size={btnSize}
                    onPressStart={() => holdKey('ArrowRight')}
                    onPressEnd={() => releaseKey('ArrowRight')}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <TouchActionButton
                    label="Nitro"
                    tone="amber"
                    size={btnSize}
                    icon={<Flame className="w-4 h-4" />}
                    onPressStart={() => holdKey('Space')}
                    onPressEnd={() => releaseKey('Space')}
                  />
                  <TouchActionButton
                    label="Gas"
                    tone="emerald"
                    size={btnSize}
                    icon={<ArrowUp className="w-4 h-4" />}
                    onPressStart={() => holdKey('ArrowUp')}
                    onPressEnd={() => releaseKey('ArrowUp')}
                  />
                </div>
              </div>
            )}

            {/* 7. STICKMAN DUELIST — Clean 2-Row Mobile Layout so buttons never crowd */}
            {family === 'stickman' && (
              <div className="grid grid-cols-2 gap-3 items-center">
                <div className="grid grid-cols-3 gap-1.5">
                  <TouchActionButton
                    label="Izq"
                    icon={<ArrowLeft className="w-4 h-4" />}
                    size="sm"
                    className="px-1.5"
                    onPressStart={() => holdKey('KeyA')}
                    onPressEnd={() => releaseKey('KeyA')}
                  />
                  <TouchActionButton
                    label="Salto"
                    tone="emerald"
                    icon={<ArrowUp className="w-4 h-4" />}
                    size="sm"
                    className="px-1.5"
                    onPressStart={() => holdKey('KeyW')}
                    onPressEnd={() => releaseKey('KeyW')}
                  />
                  <TouchActionButton
                    label="Der"
                    icon={<ArrowRight className="w-4 h-4" />}
                    size="sm"
                    className="px-1.5"
                    onPressStart={() => holdKey('KeyD')}
                    onPressEnd={() => releaseKey('KeyD')}
                  />
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <TouchActionButton
                    label="Golpe"
                    tone="amber"
                    size="sm"
                    className="px-1.5"
                    icon={<Swords className="w-4 h-4" />}
                    onPressStart={() => holdKey('Space')}
                    onPressEnd={() => releaseKey('Space')}
                  />
                  <TouchActionButton
                    label="Esp."
                    tone="rose"
                    size="sm"
                    className="px-1.5"
                    icon={<Zap className="w-4 h-4" />}
                    onPressStart={() => holdKey('KeyE')}
                    onPressEnd={() => releaseKey('KeyE')}
                  />
                  <TouchActionButton
                    label="Def."
                    tone="sky"
                    size="sm"
                    className="px-1.5"
                    icon={<Shield className="w-4 h-4" />}
                    onPressStart={() => holdKey('KeyF')}
                    onPressEnd={() => releaseKey('KeyF')}
                  />
                </div>
              </div>
            )}

            {/* 8. NEON PARKOUR */}
            {family === 'parkour' && (
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <TouchActionButton
                    label="Izq"
                    icon={<ArrowLeft className="w-4 h-4" />}
                    size={btnSize}
                    onPressStart={() => holdKey('KeyA')}
                    onPressEnd={() => releaseKey('KeyA')}
                  />
                  <TouchActionButton
                    label="Der"
                    icon={<ArrowRight className="w-4 h-4" />}
                    size={btnSize}
                    onPressStart={() => holdKey('KeyD')}
                    onPressEnd={() => releaseKey('KeyD')}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <TouchActionButton
                    label="Bajar"
                    tone="slate"
                    size={btnSize}
                    icon={<ArrowDown className="w-4 h-4" />}
                    onPressStart={() => holdKey('KeyS')}
                    onPressEnd={() => releaseKey('KeyS')}
                  />
                  <TouchActionButton
                    label="Dash"
                    tone="violet"
                    size={btnSize}
                    icon={<Zap className="w-4 h-4" />}
                    onTap={() => tapKey('ShiftLeft')}
                  />
                  <TouchActionButton
                    label="Salto"
                    tone="emerald"
                    size={btnSize}
                    icon={<ArrowUp className="w-4 h-4" />}
                    onPressStart={() => holdKey('Space')}
                    onPressEnd={() => releaseKey('Space')}
                  />
                </div>
              </div>
            )}

            {/* 9. CORE DEFENSE */}
            {family === 'core_defense' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCoreTab('turrets')}
                      className={`touch-btn min-h-[38px] px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                        coreTab === 'turrets'
                          ? 'bg-cyan-600 text-white border-cyan-300'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      Torretas
                    </button>
                    <button
                      type="button"
                      onClick={() => setCoreTab('skills')}
                      className={`touch-btn min-h-[38px] px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                        coreTab === 'skills'
                          ? 'bg-amber-500 text-slate-950 border-amber-200'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      Poderes
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => tapKey('Space')}
                    className="touch-btn min-h-[38px] px-3 rounded-xl bg-emerald-600 text-white text-xs font-extrabold border border-emerald-300 cursor-pointer active:scale-95"
                  >
                    + Oleada
                  </button>
                </div>

                {coreTab === 'turrets' ? (
                  <div className="grid grid-cols-5 gap-1.5">
                    {[
                      { code: 'Digit1', label: 'Láser', tone: 'sky' as const },
                      { code: 'Digit2', label: 'Cañón', tone: 'amber' as const },
                      { code: 'Digit3', label: 'Eléct.', tone: 'violet' as const },
                      { code: 'Digit4', label: 'Misil', tone: 'rose' as const },
                      { code: 'Digit5', label: 'Hielo', tone: 'emerald' as const },
                    ].map((t) => (
                      <TouchActionButton
                        key={t.code}
                        label={t.label}
                        tone={t.tone}
                        size="sm"
                        className="px-1 text-[10.5px]"
                        onTap={() => tapKey(t.code)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-5 gap-1.5">
                    <TouchActionButton label="Bomba" tone="rose" size="sm" className="px-1 text-[10.5px]" onTap={() => tapKey('KeyQ')} />
                    <TouchActionButton label="EMP" tone="sky" size="sm" className="px-1 text-[10.5px]" onTap={() => tapKey('KeyW')} />
                    <TouchActionButton label="Escudo" tone="emerald" size="sm" className="px-1 text-[10.5px]" onTap={() => tapKey('KeyE')} />
                    <TouchActionButton label="Mejorar" tone="amber" size="sm" className="px-1 text-[10.5px]" onTap={() => tapKey('KeyU')} />
                    <TouchActionButton label="Vender" tone="slate" size="sm" className="px-1 text-[10.5px]" onTap={() => tapKey('KeyX')} />
                  </div>
                )}
              </div>
            )}

            {/* 10. PRISM POP (BUBBLE SHOOTER) */}
            {family === 'bubble_shooter' && (
              <div className="grid grid-cols-2 gap-3 items-center">
                <div className="grid grid-cols-3 gap-1.5">
                  <TouchActionButton
                    label="◄"
                    title="Apuntar izquierda"
                    size="sm"
                    className="px-1.5"
                    onPressStart={() => holdKey('KeyA')}
                    onPressEnd={() => releaseKey('KeyA')}
                  />
                  <TouchActionButton
                    label="►"
                    title="Apuntar derecha"
                    size="sm"
                    className="px-1.5"
                    onPressStart={() => holdKey('KeyD')}
                    onPressEnd={() => releaseKey('KeyD')}
                  />
                  <TouchActionButton
                    label="Tirar"
                    tone="sky"
                    size="sm"
                    className="px-1.5"
                    onTap={() => tapKey('Space')}
                  />
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <TouchActionButton
                    label="Camb."
                    tone="slate"
                    size="sm"
                    className="px-1.5"
                    icon={<RotateCcw className="w-3.5 h-3.5" />}
                    onTap={() => tapKey('KeyQ')}
                  />
                  <TouchActionButton
                    label="Iris"
                    tone="violet"
                    size="sm"
                    className="px-1.5"
                    onTap={() => tapKey('Digit1')}
                  />
                  <TouchActionButton
                    label="Bomba"
                    tone="rose"
                    size="sm"
                    className="px-1.5"
                    onTap={() => tapKey('Digit2')}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <ExpandableSheet
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        title={guide.title}
        subtitle="Controles y objetivo táctil"
      >
        <p className="text-slate-200 font-semibold leading-relaxed">{guide.objective}</p>
        <ul className="space-y-1.5 text-slate-300">
          {guide.tips.map((tip, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="text-cyan-400 font-black">•</span>
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </ExpandableSheet>
    </>
  );
};
