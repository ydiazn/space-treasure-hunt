import React, { useState, useEffect, useMemo } from 'react';
import {
  Play,
  Sparkles,
  Shield,
  Eye,
  Zap,
  Crosshair,
  Award,
  Info,
  Rocket,
  Gamepad2,
  ChevronRight,
  Activity,
  Grid,
  Swords,
  GraduationCap,
  Target,
  Box,
  Flag,
  Crown,
  Trophy,
  Wifi,
  Star,
  Clock,
  Search,
  Gauge,
  Edit3,
  Check,
  Cloud,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import { GameConfig } from '../game/config/GameConfig';
import { TutorialGameId, TutorialModeManager } from '../game/systems/TutorialModeManager';
import { AchievementManager } from '../game/systems/AchievementManager';
import { DeviceType } from '../hooks/useResponsiveDevice';
import {
  AVATAR_OPTIONS,
  getGameRecordSummary,
  HubUserProfile,
  loadHubProfile,
  toggleFavoriteGame,
  updateHubIdentity,
} from '../game/performance/HubProfileStore';
import {
  PerformanceManager,
  QualityPreference,
  QualityProfile,
} from '../game/performance/PerformanceManager';
import { PWACatalogInstallBanner } from './PWAControls';
import { accountSyncService, AccountSyncSnapshot } from '../services/accountSync';

export interface GameCatalogItem {
  id: string;
  tutorialGameId: TutorialGameId;
  sceneKey: string;
  title: string;
  subtitle: string;
  tagline: string;
  genre: string;
  era: string;
  badgeColor: string;
  accentColor: string;
  gradientBg: string;
  icon: React.ReactNode;
  clinicalFocus: string[];
  visualChannels: {
    amblyopic: string;
    fellow: string;
    binocular: string;
  };
  features: string[];
  difficulty: 'Fácil' | 'Intermedio' | 'Avanzado';
  recommendedSession: string;
}

export const CATALOG_GAMES: GameCatalogItem[] = [
  {
    id: 'futbol-pro',
    tutorialGameId: 'futbol_pro',
    sceneKey: 'FutbolProScene',
    title: 'Fútbol Pro: Liga Mundial',
    subtitle: 'Simulador 2.5D • Modo Carrera & Modo Manager',
    tagline: 'Vive el fútbol en estadio 2.5D con cámara de transmisión, crea tu estrella en Modo Carrera o dirige un club completo en Modo Manager.',
    genre: 'Deportes & Dirección Técnica',
    era: 'Estadio 2.5D • 8 Clubes • 14 Jornadas',
    badgeColor: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50',
    accentColor: 'text-emerald-400',
    gradientBg: 'from-emerald-950/55 via-slate-900 to-slate-950',
    icon: <Trophy className="w-6 h-6 text-amber-400" />,
    clinicalFocus: [
      'Seguimiento Foveal del Balón en Alta Velocidad y Pases',
      'Atención Dividida entre Jugador Activo, Compañeros y Radar',
      'Anticipación Espacial de Remates y Desmarques en Césped 2.5D',
    ],
    visualChannels: {
      amblyopic: 'Futbolista activo (anillo verde), balón, pases objetivo y arcos de disparo',
      fellow: 'Estadio con público animado, vallas Liga Mundial y césped en perspectiva',
      binocular: '22 futbolistas articulados, porteros con estiradas y minimapa táctico en vivo',
    },
    features: [
      'Partido Rápido 11v11 con 8 clubes icónicos, joystick táctil y botones Pase, Tiro, Entrada y Sprint',
      'Modo Carrera (Jugador): crea tu futbolista, entrena 6 atributos, sube de nivel y recibe ofertas de traspaso',
      'Modo Manager (DT): pizarra táctica (4-3-3, 4-4-2, 3-5-2, 4-2-3-1), mercado de fichajes, entrenamientos y clasificación',
      'Modo Técnico en vivo (IA 1x/2x) y 12 logros desbloqueables en partido, carrera y dirección técnica',
    ],
    difficulty: 'Intermedio',
    recommendedSession: '15 - 25 minutos / sesión',
  },
  {
    id: 'guardianes-reino',
    tutorialGameId: 'guardianes_reino',
    sceneKey: 'GuardianesDelReinoScene',
    title: 'Guardianes del Reino: La Última Fortaleza',
    subtitle: 'Acción-Aventura & Estrategia Táctica • Inspirado en Kingdom Rush',
    tagline: 'Controla 6 clases de héroes en tiempo real, comanda escuadrones, explora 6 regiones, captura campamentos, rescata aldeanos y derrota jefes épicos.',
    genre: 'Acción-Aventura RPG & Estrategia Real',
    era: 'Fantasía 2D • 6 Regiones • 12 Misiones',
    badgeColor: 'bg-amber-500/25 text-amber-200 border-amber-400/50',
    accentColor: 'text-amber-400',
    gradientBg: 'from-amber-950/50 via-emerald-950/35 to-slate-950',
    icon: <Crown className="w-6 h-6 text-amber-400" />,
    clinicalFocus: [
      'Control Activo Foveal en Combate Directo y Apuntado',
      'Atención Dividida entre Héroe, Escuadrones y Minimapa',
      'Exploración Espacial de Rutas, Cofres y Objetivos Tácticos',
    ],
    visualChannels: {
      amblyopic: 'Héroe controlado, habilidades mágicas, cofres ocultos, oro y jefes enemigos',
      fellow: 'Bosques animados, ríos, puentes medievales, castillos y terrenos de cada región',
      binocular: 'Escuadrones aliados, campamentos enemigos, aldeanos cautivos y oleadas tácticas',
    },
    features: [
      '6 Clases de Héroes jugables (Caballero, Arquera, Mago, Paladín, Asesino y Druida) con 3 habilidades y equipo propio',
      'Reclutamiento y órdenes tácticas de escuadrón en vivo: Seguir [Q], Atacar [F] y Defender con estandarte [G]',
      '6 Regiones de Campaña (12 misiones): Reino Esmeralda, Bosque Oscuro, Montañas Heladas, Desierto, Dragones y Fortaleza Oscura',
      '8 Clases de enemigos (Goblins, Orcos, Esqueletos, Trolls, Arqueros Oscuros, Hechiceros, Dragones) y 6 Jefes con ataques telegrafiados',
      'Guardado automático en LocalStorage, forja de 18 objetos, mejoras de cuartel y 10 logros desbloqueables',
    ],
    difficulty: 'Intermedio',
    recommendedSession: '15 - 25 minutos / sesión',
  },
  {
    id: 'space-treasure-hunt',
    tutorialGameId: 'space_treasure',
    sceneKey: 'WelcomeScene',
    title: 'Space Treasure Hunt',
    subtitle: 'Misión Tesoro Galáctico v2.0',
    tagline: 'Aventura de plataformas y exploración foveal a través de 10 mundos estelares.',
    genre: 'Plataformas & Exploración 2D',
    era: 'Moderna • Multi-Mundo',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    accentColor: 'text-amber-400',
    gradientBg: 'from-amber-950/40 via-slate-900 to-slate-950',
    icon: <Rocket className="w-6 h-6 text-amber-400" />,
    clinicalFocus: [
      'Estimulación Foveal & Fijación Macular',
      'Ruptura de Supresión Estática y Dinámica',
      'Coordinación Oculomotora y Búsqueda Visual',
    ],
    visualChannels: {
      amblyopic: 'Personaje astronauta, gemas del tesoro, orbes de energía',
      fellow: 'Plataformas flotantes, terrenos, obstáculos, monstruos y enemigos',
      binocular: 'Fondos estelares, portales dimensionales y Jefe Señor de Cristal',
    },
    features: [
      '10 Planetas con biomas y mecánicas únicas',
      '5 Clases de enemigos y peligros ambientales',
      'Poderes: Escudo, Hiper-Salto, Imán y Disparo',
      'Batalla épica contra el Jefe Final',
    ],
    difficulty: 'Fácil',
    recommendedSession: '15 - 20 minutos / día',
  },
  {
    id: 'x-galaga-90s',
    tutorialGameId: 'x_galaga',
    sceneKey: 'XGalagaWelcomeScene',
    title: 'X-Galaga 90s: Retro Defender',
    subtitle: 'Galaxy Arcade • Inspirado en Galaga & Linux xgalaga',
    tagline: 'Acción arcade trepidante de los 90s diseñada para entrenamiento sacádico y discriminación figura-fondo.',
    genre: 'Retro Arcade Shmup / Space Shooter',
    era: 'Arcade Clásico 90s / Linux X11',
    badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
    accentColor: 'text-cyan-400',
    gradientBg: 'from-cyan-950/40 via-slate-900 to-slate-950',
    icon: <Gamepad2 className="w-6 h-6 text-cyan-400" />,
    clinicalFocus: [
      'Persecución Sacádica Rápida y Reflejo Optocinético',
      'Fusión Binocular de Blancos Móviles a Alta Velocidad',
      'Discriminación Figura-Fondo bajo Presión Temporal',
    ],
    visualChannels: {
      amblyopic: 'Nave de combate del jugador, ráfagas láser dobles, cápsulas de poder',
      fellow: 'Enjambre y formaciones alienígenas swooping, torpedos enemigos',
      binocular: 'Campo de estrellas warp en parallax, rayo tractor y Nave Nodriza Boss',
    },
    features: [
      'Formaciones que entran en curvas (Swooping fleet loops)',
      'Ataques en picada de cazas y comandantes galácticos',
      'Rayo tractor de abducción y modo Doble Nave (Dual Fighter)',
      'Fase de Bonificación "Challenging Stage" de práctica sacádica',
      'Efectos de sonido 8-bit sintetizados en tiempo real',
    ],
    difficulty: 'Intermedio',
    recommendedSession: '10 - 15 minutos / sesión',
  },
  {
    id: 'arkanoid-90s',
    tutorialGameId: 'arkanoid',
    sceneKey: 'ArkanoidWelcomeScene',
    title: 'Neon Arkanoid 90s: Brick Breaker',
    subtitle: 'Retro Block Buster • Inspirado en Arkanoid & DX-Ball',
    tagline: 'El estándar de oro en terapia visual de coordinación ojo-mano y anticipación de trayectorias.',
    genre: 'Retro Brick Breaker / Ball & Paddle',
    era: 'Arcade 90s • DX-Ball Era',
    badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    accentColor: 'text-rose-400',
    gradientBg: 'from-rose-950/40 via-slate-900 to-slate-950',
    icon: <Grid className="w-6 h-6 text-rose-400" />,
    clinicalFocus: [
      'Seguimiento Suave y Estimulación Foveal Dinámica',
      'Anticipación de Trayectorias y Velocidad de Procesamiento',
      'Coordinación Visuomotora Fina con Spin Control',
    ],
    visualChannels: {
      amblyopic: 'Nave Paddle VAUS (100% contraste), cañones láser y cápsulas de poder',
      fellow: 'Matriz de ladrillos destructibles, barreras de titanio y reflectores',
      binocular: 'Bola de plasma de alta velocidad, destellos de impacto y Jefe DOH',
    },
    features: [
      '5 Sectores únicos: Prisma, Mosaico Invasor, Fortaleza y Núcleo Boss',
      'Poderes 90s: Disparo Láser, Multi-Bola 3x, Expansión, Imán y Escudo',
      'Física de rebote angular con efecto de giro en paddle',
      'Ladrillos plateados multiresistentes y bloques explosivos en cadena',
      'Síntesis de audio retro arcade en tiempo real',
    ],
    difficulty: 'Avanzado',
    recommendedSession: '10 - 15 minutos / sesión',
  },
  {
    id: 'cyber-pac-90s',
    tutorialGameId: 'cyber_pac',
    sceneKey: 'CyberPacWelcomeScene',
    title: 'Cyber Pac 90s: Neon Maze',
    subtitle: 'Cyber Maze Chase • Inspirado en Pac-Man & CD Arcade',
    tagline: 'Entrenamiento de búsqueda visual foveal periférica, atención dividida y exploración de laberintos.',
    genre: 'Retro Maze Chaser / Action Arcade',
    era: 'Arcade Clásico 90s • Cyberpunk Grid',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    accentColor: 'text-amber-400',
    gradientBg: 'from-amber-950/40 via-slate-900 to-slate-950',
    icon: <Activity className="w-6 h-6 text-amber-400" />,
    clinicalFocus: [
      'Ampliación del Campo Visual y Búsqueda Periférica',
      'Ruptura de Supresión Binocular en Intersecciones Críticas',
      'Atención Dividida y Reacción Sacádica Foveal',
    ],
    visualChannels: {
      amblyopic: 'Personaje Pac-Hero (100% contraste), Super-Energizadores y Chips de datos',
      fellow: 'Muros del laberinto cibernético, pellets de datos y túneles cuánticos',
      binocular: '4 Ciber-Fantasmas (Blinky, Pinky, Inky, Clyde) y Modo Asustado Azul',
    },
    features: [
      '4 Sectores de laberinto cibernético con velocidad y dificultad progresiva',
      '4 Ciber-fantasmas con algoritmos de IA clásica de persecución y emboscada',
      'Super-Energizadores para cazar fantasmas en modo vulnerable',
      'Chips de datos y bonus que spawnean en el nodo central',
      'Túneles de teletransporte cuántico con wrapping espacial lateral',
      'Síntesis de audio chomp y melodías retro arcade sintetizadas en tiempo real',
    ],
    difficulty: 'Intermedio',
    recommendedSession: '10 - 15 minutos / sesión',
  },
  {
    id: 'neon-dash-90s',
    tutorialGameId: 'neon_dash',
    sceneKey: 'NeonDashWelcomeScene',
    title: 'Neon Dash 90s: Rhythm Jump',
    subtitle: 'Rhythm Platformer • Inspirado en Geometry Dash',
    tagline: 'Entrenamiento de coordinación visuo-motora, tiempo de reacción rítmico y agudeza sacádica.',
    genre: 'Rhythm Action / Platformer',
    era: 'Arcade Moderno / 90s Cyber Grid',
    badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    accentColor: 'text-sky-400',
    gradientBg: 'from-sky-950/40 via-slate-900 to-slate-950',
    icon: <Activity className="w-6 h-6 text-sky-400" />,
    clinicalFocus: [
      'Sincronización Visuo-Motora y Tiempo de Reacción Foveal',
      'Atención Sostenida y Procesamiento Dinámico de Obstáculos',
      'Control Binocular de Trayectorias y Gravedad en Movimiento',
    ],
    visualChannels: {
      amblyopic: 'Cubo o Nave espacial del jugador (100% contraste), Estrellas de oro y estela',
      fellow: 'Muros del terreno, pinchos y sierras giratorias con atenuación ajustable',
      binocular: 'Portales de transformación dimensional y barra de progreso rítmica',
    },
    features: [
      '4 Niveles rítmicos progresivos con velocidad y densidad de obstáculos ascendente',
      'Modos dinámicos de Cubo Clásico y Nave Espacial con física gravitacional',
      'Orbes de salto y portales de transformación de gameplay en tiempo real',
      'Colección de 3 Estrellas de oro ocultas por nivel',
      'Efectos visuales de neón y partículas de estela cinética',
      'Síntesis de audio rítmico Web Audio para saltos, portales y victorias',
    ],
    difficulty: 'Avanzado',
    recommendedSession: '10 - 15 minutos / sesión',
  },
  {
    id: 'road-fighter-90s',
    tutorialGameId: 'road_fighter',
    sceneKey: 'RoadFighterWelcomeScene',
    title: 'Reto Vial Cuba: Road Fighter 90s',
    subtitle: 'Circuito Costero Neón • Inspirado en Road Fighter Arcade',
    tagline: 'Entrenamiento de percepción periférica, esquiva sacádica de tráfico y gestión de combustible con escenarios icónicos de Cuba.',
    genre: 'Top-Down Arcade Racing',
    era: 'Arcade Neón 90s • Reto Vial Cuba',
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    accentColor: 'text-emerald-400',
    gradientBg: 'from-emerald-950/40 via-slate-900 to-slate-950',
    icon: <Activity className="w-6 h-6 text-emerald-400" />,
    clinicalFocus: [
      'Ampliación del Campo Visual Periférico en Velocidad',
      'Esquiva Rápida y Tiempo de Reacción Sacádico',
      'Atención Dividida entre Obstáculos y Gestión de Gasolina',
    ],
    visualChannels: {
      amblyopic: 'Deportivo rojo del jugador (100% contraste) y tanques de combustible',
      fellow: 'Asfalto con reflejos neón, faroles, olas del Malecón y barreras de la autopista',
      binocular: 'Almendrones clásicos de los 50s, tráfico adversario y manchas de aceite',
    },
    features: [
      '5 Sectores icónicos de Cuba: Malecón de La Habana, Santiago, Viñales, Varadero y Trinidad',
      'Modelado de autos top-down realistas y almendrones clásicos con luces y sombras',
      'Conos de luz volumétrica de faros que iluminan el asfalto nocturno',
      'HUD estilo arcade moderno de alto contraste (Reto Vial Cuba) con indicador de gasolina',
      'Turbo Nitro, estelas cinéticas de fuego y sistema de partículas de impacto',
    ],
    difficulty: 'Intermedio',
    recommendedSession: '10 - 15 minutos / sesión',
  },
  {
    id: 'stickman-duelist',
    tutorialGameId: 'stickman_duelist',
    sceneKey: 'StickmanDuelistWelcomeScene',
    title: 'Stickman Duelist: Ragdoll Arena',
    subtitle: 'Duelos con Física • Inspirado en Supreme Duelist Stickman',
    tagline: 'Combate dinámico con física articulada, choques de armas con chispas, 6 armas únicas y modos 1P vs IA, 2P Local y Supervivencia.',
    genre: 'Physics Action / Ragdoll Fighter',
    era: 'Arcade Moderno • Arena Physics',
    badgeColor: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
    accentColor: 'text-orange-400',
    gradientBg: 'from-orange-950/40 via-slate-900 to-slate-950',
    icon: <Swords className="w-6 h-6 text-orange-400" />,
    clinicalFocus: [
      'Seguimiento Dinámico de Trayectorias y Reflejos Rápidos',
      'Coordinación Ojo-Mano en Combate con Física e Inercia',
      'Ruptura de Supresión mediante Chispas y Choques Dicópticos',
    ],
    visualChannels: {
      amblyopic: 'Stickman Jugador 1 (100% contraste), arma activa y habilidades especiales',
      fellow: 'Stickman Rival/IA, plataformas flotantes, sierras y trampas de arena',
      binocular: 'Chispas de parry entre armas, proyectiles de plasma y ondas sísmicas',
    },
    features: [
      '9 Armas: Katana Japonesa, Martillo Titán, Hacha Doble, Lanza, Guadaña, Pistola de Plasma y más',
      'Choques reales arma-contra-arma (Parry) con chispas y retroceso físico',
      '4 Arenas interactivas: Isla Flotante, Puente de Sierras, Fosa de Lava y Dojo Neón',
      'Modos 1P vs IA (3 dificultades), 2P Local en el mismo teclado y Supervivencia',
      'Efectos de sonido sintetizados y desmembramiento ragdoll al K.O.',
    ],
    difficulty: 'Intermedio',
    recommendedSession: '10 - 15 minutos / sesión',
  },
  {
    id: 'neon-parkour',
    tutorialGameId: 'neon_parkour',
    sceneKey: 'ParkourWelcomeScene',
    title: 'Neon Parkour: Rooftop Rush',
    subtitle: 'Carrera Urbana • Wall-Jump, Deslizamiento & Dash',
    tagline: 'Corre por azoteas neón, encadena wall-jumps entre muros, deslízate bajo láseres y supera 4 circuitos contra reloj.',
    genre: 'Action Platformer / Parkour',
    era: 'Arcade Moderno • Rooftop Speedrun',
    badgeColor: 'bg-violet-500/20 text-violet-300 border-violet-500/40',
    accentColor: 'text-violet-400',
    gradientBg: 'from-violet-950/40 via-slate-900 to-slate-950',
    icon: <Zap className="w-6 h-6 text-violet-400" />,
    clinicalFocus: [
      'Anticipación Visuo-Motora y Lectura Rápida de Trayectorias',
      'Coordinación Espacial en Movimientos Acrobáticos y Verticales',
      'Ruptura de Supresión mediante Gemas y Plataformas Dicópticas',
    ],
    visualChannels: {
      amblyopic: 'Corredor con estela, Gemas de energía, Anillos de Dash, Trampolines y Meta',
      fellow: 'Rascacielos paralaje, azoteas, paredes de agarre y barreras láser',
      binocular: 'Indicadores de Flow, chispas de wall-slide y portales de meta',
    },
    features: [
      '4 Circuitos diseñados a mano: Azotea Neón, Cañón de Muros, Tránsito Láser y Torre del Abismo',
      'Física fluida de Parkour: Wall-Slide, Wall-Jump, Doble Salto, Ledge Vault y Deslizamiento bajo ductos',
      'Dash aéreo recargable con Anillos de Energía, Trampolines y Franjas Turbo',
      'Sistema de Flow (x1.0 a x3.0), Checkpoints automáticos y medallas Oro/Plata/Bronce',
    ],
    difficulty: 'Intermedio',
    recommendedSession: '10 - 15 minutos / sesión',
  },
  {
    id: 'core-defense',
    tutorialGameId: 'core_defense',
    sceneKey: 'CoreDefenseWelcomeScene',
    title: 'Core Defense: Neon Bastion',
    subtitle: 'Estrategia Radial • 5 Niveles, 5 Torretas & EMP',
    tagline: 'Defiende el Núcleo Central a lo largo de 5 sectores orbitales y 4 modos de dificultad (incluyendo Pesadilla).',
    genre: 'Estrategia / Tower Defense Radial',
    era: 'Cyber Strategy • Orbital Defense',
    badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
    accentColor: 'text-cyan-400',
    gradientBg: 'from-cyan-950/40 via-slate-900 to-slate-950',
    icon: <Shield className="w-6 h-6 text-cyan-400" />,
    clinicalFocus: [
      'Rastreo Periférico 360° y Atención Dividida Estratégica',
      'Toma de Decisiones Rápida bajo Presión de Oleadas',
      'Fijación Foveal sobre Drones Hostiles y Proyectiles',
    ],
    visualChannels: {
      amblyopic: 'Drones rojos enemigos, rayos láser, misiles, arcos eléctricos y escudo',
      fellow: 'Ciudadela ciberpunk periférica y anillos orbitales con contraste ajustable',
      binocular: 'Núcleo de Energía Central, pedestales de torretas y explosiones',
    },
    features: [
      '5 Niveles de Campaña con pistas únicas (Espiral, Hexagonal y Doble Brecha)',
      '5 Torretas mejorables (Nv.1–3): Láser, Cañón, Eléctrica, Misil y Hielo',
      '7 Clases de drones incluyendo Espectros Fásicos y Bio-Regeneradores',
      '4 Dificultades (Cadete, Comandante, Maestro y Pesadilla) con x1.5 PTS',
    ],
    difficulty: 'Avanzado',
    recommendedSession: '15 - 20 minutos / sesión',
  },
  {
    id: 'bubble-shooter',
    tutorialGameId: 'bubble_shooter',
    sceneKey: 'BubbleShooterWelcomeScene',
    title: 'Prism Pop: Bubble Shooter',
    subtitle: 'Puzzle Balístico • 5 Sectores & Modo Infinito',
    tagline: 'Apunta con rebotes láser de precisión, forma tríos de color, desencadena avalanchas y domina orbes especiales.',
    genre: 'Arcade Puzzle / Bubble Shooter',
    era: 'Arcade Clásico • Neon Prism',
    badgeColor: 'bg-pink-500/20 text-pink-300 border-pink-500/40',
    accentColor: 'text-pink-400',
    gradientBg: 'from-pink-950/40 via-slate-900 to-slate-950',
    icon: <Target className="w-6 h-6 text-pink-400" />,
    clinicalFocus: [
      'Puntería Foveal Fina y Anticipación de Rebotes Angulares',
      'Discriminación Cromática y Búsqueda Visual en Rejilla Hexagonal',
      'Atención Dividida entre Tablero Activo y Reserva Siguiente',
    ],
    visualChannels: {
      amblyopic: 'Burbuja activa del cañón, guía láser de trayectoria y orbes especiales',
      fellow: 'Rejilla hexagonal de referencia, rieles de rebote y techo mecánico',
      binocular: 'Burbujas de color prismáticas, avalanchas y explosiones de combo',
    },
    features: [
      '5 Sectores con mosaicos únicos: Prisma, Diamante, Arco, Espiral y Fortaleza',
      'Modo Campaña progresivo y Modo Arcade Infinito sin fin',
      'Rejilla hexagonal con física de rebotes en pared y caída en avalancha',
      'Orbes especiales: Arcoíris [1], Bomba Expansiva [2], Hielo y Cristales Blindados',
    ],
    difficulty: 'Fácil',
    recommendedSession: '10 - 15 minutos / sesión',
  },
  {
    id: 'voxel-craft',
    tutorialGameId: 'voxel_craft',
    sceneKey: 'VoxelCraftWelcomeScene',
    title: 'Voxel Craft 3D: Block World',
    subtitle: 'Mundo 3D Infinito WebGL • Cavernas, Cristales & Supervivencia',
    tagline: 'Explora un mundo 3D infinito con carga dinámica de chunks, cámara libre 3ª/1ª persona, minero con linterna volumétrica, cristales y crafteo.',
    genre: 'Sandbox / Minería & Construcción 3D',
    era: 'Three.js 3D • Mundo Infinito',
    badgeColor: 'bg-lime-500/20 text-lime-300 border-lime-500/40',
    accentColor: 'text-lime-400',
    gradientBg: 'from-lime-950/40 via-slate-900 to-slate-950',
    icon: <Box className="w-6 h-6 text-lime-400" />,
    clinicalFocus: [
      'Percepción de Profundidad 3D y Discriminación de Menas Luminosas',
      'Coordinación Visuo-Motora en Minería y Construcción Tridimensional',
      'Adaptación Luminosa Binocular en Cavernas con Linterna, Faroles y Cristales',
    ],
    visualChannels: {
      amblyopic: 'Minero 3D con linterna frontal, menas emisivas (Diamante/Oro/Hierro), cristales y cursor 3D',
      fellow: 'Terreno voxel 3D, mampostería de piedra, árboles y cavernas con contraste ajustable',
      binocular: 'Partículas 3D de excavación, escaleras de mina, faroles colgantes y mobs 3D',
    },
    features: [
      'Mundo 3D Infinito por chunks con 3 Biomas: Mina Esmeralda, Grutas Árticas y Abismo Obsidiana',
      'Controles estilo Minecraft PC: Flechas (↑↓←→) para moverse, WASD para cámara 3D y [F5 / V] para 3ª/1ª persona',
      'Minero 3D articulado con casco, haz de luz volumétrico, escaleras escalables y progresión NV.1-5',
      'Cofre de Crafteo [C], Radar Infinito con coordenadas X/Y/Z [M] e iluminación dinámica con antorchas [F]',
    ],
    difficulty: 'Fácil',
    recommendedSession: '15 - 20 minutos / sesión',
  },
  {
    id: 'world-conqueror',
    tutorialGameId: 'world_conqueror',
    sceneKey: 'WorldConquerorScene',
    title: 'World Conqueror: Iron Front',
    subtitle: 'Gran Estrategia Hexagonal • Inspirado en World Conqueror 3',
    tagline: 'Comanda divisiones blindadas, artillería, flotas navales, aviación y generales históricos en 3 campañas tácticas por turnos.',
    genre: 'Estrategia por Turnos / Wargame Hexagonal',
    era: 'WW2 Grand Strategy • 1939–1943',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    accentColor: 'text-amber-400',
    gradientBg: 'from-amber-950/40 via-slate-900 to-slate-950',
    icon: <Flag className="w-6 h-6 text-amber-400" />,
    clinicalFocus: [
      'Exploración Visuo-Espacial en Mapa Hexagonal y Rastreo Global',
      'Atención Dividida entre Frentes, Recursos y Líneas de Combate',
      'Discriminación Figura-Fondo Dicóptica entre Ejércitos y Terreno',
    ],
    visualChannels: {
      amblyopic: 'Unidades aliadas, retículas de ataque, proyectiles, explosiones y estrellas objetivo ★',
      fellow: 'Topografía de bosques, montañas, desiertos y océanos con atenuación ajustable',
      binocular: 'Fronteras territoriales, ciudades estratégicas, barras de vida y batallas tácticas',
    },
    features: [
      '3 Campañas Históricas: Europa Occidental (1939), El Alamein (1942) y Operación Kursk (1943)',
      '6 Clases de unidades: Infantería, Tanque Blitzkrieg, Tanque Pesado, Artillería, Destructor y Acorazado',
      'Operaciones Aéreas desde aeródromos (Cazas, Bombarderos y Paracaidistas) y reclutamiento en ciudades',
      '4 Generales asignables (Patton, Zhukov, Montgomery y Nimitz) e IA enemiga animada paso a paso',
    ],
    difficulty: 'Intermedio',
    recommendedSession: '15 - 25 minutos / sesión',
  },
];

interface GamesCatalogProps {
  onSelectGame: (sceneKey: string) => void;
  onOpenMultiplayer?: (sceneKey: string) => void;
  onOpenDownloadPage?: () => void;
  activeSceneKey?: string;
  deviceType?: DeviceType;
}

export const GamesCatalog: React.FC<GamesCatalogProps> = ({
  onSelectGame,
  onOpenMultiplayer,
  onOpenDownloadPage,
  activeSceneKey,
  deviceType = 'desktop',
}) => {
  const [selectedGameDetail, setSelectedGameDetail] = useState<GameCatalogItem | null>(null);
  const [, setTutorialTick] = useState(0);
  const [profile, setProfile] = useState<HubUserProfile>(() => loadHubProfile());
  const [editingProfile, setEditingProfile] = useState(false);
  const [draftName, setDraftName] = useState(profile.playerName);
  const [draftAvatar, setDraftAvatar] = useState(profile.avatarEmoji);
  const [filterMode, setFilterMode] = useState<'ALL' | 'FAVORITES' | 'RECENT'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [qualityProfile, setQualityProfile] = useState<QualityProfile>(() =>
    PerformanceManager.getProfile()
  );
  const [accountSnap, setAccountSnap] = useState<AccountSyncSnapshot>(() =>
    accountSyncService.getSnapshot()
  );
  const [showAccountPanel, setShowAccountPanel] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authUsername, setAuthUsername] = useState('');
  const [authPassword, setAuthPassword] = useState('');

  useEffect(() => {
    const onTutorialChange = () => setTutorialTick((t) => t + 1);
    const onAccountSynced = () => {
      setProfile(loadHubProfile());
      setTutorialTick((t) => t + 1);
    };
    const unsubQuality = PerformanceManager.subscribe(setQualityProfile);
    const unsubAccount = accountSyncService.subscribe(setAccountSnap);
    window.addEventListener('tutorial-mode-changed', onTutorialChange);
    window.addEventListener('arcade-hub-account-synced', onAccountSynced);
    return () => {
      unsubQuality();
      unsubAccount();
      window.removeEventListener('tutorial-mode-changed', onTutorialChange);
      window.removeEventListener('arcade-hub-account-synced', onAccountSynced);
    };
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res =
      authMode === 'register'
        ? await accountSyncService.register(authUsername, authPassword)
        : await accountSyncService.login(authUsername, authPassword);
    if (res.ok) {
      setAuthPassword('');
      setShowAccountPanel(false);
      setProfile(loadHubProfile());
    }
  };

  const { unlockedCount, totalAchievements } = useMemo(
    () => ({
      unlockedCount: AchievementManager.getUnlockedCount(),
      totalAchievements: AchievementManager.getTotalCount(),
    }),
    [profile.totalSessions]
  );

  const recordSummaries = useMemo(() => {
    const map: Record<string, string | null> = {};
    for (const game of CATALOG_GAMES) {
      map[game.tutorialGameId] = getGameRecordSummary(game.tutorialGameId);
    }
    return map;
  }, [profile.totalSessions, activeSceneKey]);

  const recentGames = useMemo(() => {
    return profile.recent
      .map((entry) => CATALOG_GAMES.find((g) => g.sceneKey === entry.sceneKey))
      .filter((g): g is GameCatalogItem => Boolean(g))
      .slice(0, 5);
  }, [profile.recent]);

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CATALOG_GAMES.filter((game) => {
      if (filterMode === 'FAVORITES' && !profile.favorites.includes(game.id)) return false;
      if (filterMode === 'RECENT' && !profile.recent.some((r) => r.sceneKey === game.sceneKey)) {
        return false;
      }
      if (!q) return true;
      return (
        game.title.toLowerCase().includes(q) ||
        game.genre.toLowerCase().includes(q) ||
        game.subtitle.toLowerCase().includes(q)
      );
    });
  }, [filterMode, profile.favorites, profile.recent, searchQuery]);

  const handleSaveProfile = () => {
    const updated = updateHubIdentity(draftName, draftAvatar);
    setProfile(updated);
    setEditingProfile(false);
  };

  const handleToggleFavorite = (gameId: string) => {
    setProfile(toggleFavoriteGame(gameId));
  };

  const handleSelectQuality = (pref: QualityPreference) => {
    PerformanceManager.setPreference(pref);
  };

  const gridColsClass =
    deviceType === 'phone'
      ? 'grid-cols-1 gap-4'
      : deviceType === 'tablet'
      ? 'grid-cols-1 sm:grid-cols-2 gap-5'
      : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6';

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Arcade Hub Profile, Global Stats & Adaptive Quality Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
        {/* Player Profile & Global Stats */}
        <div className="lg:col-span-2 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-blue-950/50 via-slate-900 to-indigo-950/40 border border-blue-900/40 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-950 border border-blue-500/40 flex items-center justify-center text-2xl shadow-inner shrink-0">
                {profile.avatarEmoji}
              </div>
              <div>
                <div className="flex items-center gap-2 text-blue-400 text-[11px] font-bold uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Perfil Arcade Hub</span>
                </div>
                {editingProfile ? (
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    <input
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      maxLength={20}
                      className="px-2.5 py-1 rounded-lg bg-slate-950 border border-blue-500/50 text-xs font-bold text-white w-36"
                    />
                    <div className="flex items-center gap-1">
                      {AVATAR_OPTIONS.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => setDraftAvatar(em)}
                          className={`w-7 h-7 rounded-lg text-sm border transition ${
                            draftAvatar === em
                              ? 'bg-blue-600/30 border-blue-400'
                              : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                          }`}
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleSaveProfile}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Guardar</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 mt-0.5">
                    <h2 className="text-base sm:text-xl font-bold text-slate-100">
                      {profile.playerName}
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftName(profile.playerName);
                        setDraftAvatar(profile.avatarEmoji);
                        setEditingProfile(true);
                      }}
                      className="p-1 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-slate-400 hover:text-slate-100 transition"
                      title="Editar perfil de jugador"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {accountSnap.authenticated && accountSnap.account ? (
                <div className="flex items-center gap-1.5 bg-emerald-950/60 px-2.5 py-1.5 rounded-xl border border-emerald-500/40 text-xs">
                  <Cloud className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="text-emerald-200 font-bold">@{accountSnap.account.username}</span>
                  <button
                    type="button"
                    onClick={() => void accountSyncService.syncNow()}
                    disabled={accountSnap.syncing}
                    title="Sincronizar progreso con el servidor"
                    className="p-1 rounded-md hover:bg-emerald-900/60 text-emerald-300 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${accountSnap.syncing ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => accountSyncService.logout()}
                    title="Cerrar sesión de cuenta sincronizada"
                    className="p-1 rounded-md hover:bg-slate-800 text-slate-400 hover:text-rose-300 cursor-pointer"
                  >
                    <LogOut className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    accountSyncService.clearError();
                    setShowAccountPanel((prev) => !prev);
                  }}
                  className="flex items-center gap-1.5 bg-cyan-600/20 hover:bg-cyan-600/30 px-3 py-1.5 rounded-xl border border-cyan-400/45 text-xs font-bold text-cyan-200 transition cursor-pointer"
                  title="Sincroniza tu cuenta y partidas entre Web y la App Android"
                >
                  <Cloud className="w-3.5 h-3.5 text-cyan-300" />
                  <span>Cuenta Web ↔ App</span>
                </button>
              )}

              <div className="flex items-center space-x-2 bg-slate-950/80 px-3 py-1.5 rounded-xl border border-slate-800 text-xs shrink-0">
                <Eye className="w-4 h-4 text-emerald-400" />
                <span className="text-slate-300">
                  Contraste Sano: <strong className="text-emerald-400 font-mono">{GameConfig.clinical.fellowEyeContrast}%</strong>
                </span>
              </div>
            </div>
          </div>

          {showAccountPanel && !accountSnap.authenticated && (
            <form
              onSubmit={handleAuthSubmit}
              className="rounded-xl bg-slate-950/90 border border-cyan-500/35 p-3 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAuthMode('login')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      authMode === 'login'
                        ? 'bg-cyan-600 text-white'
                        : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Iniciar sesión
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMode('register')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      authMode === 'register'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Crear cuenta
                  </button>
                </div>
                <span className="text-[11px] text-slate-400">
                  Comparte logros y partidas entre el navegador y el APK Android
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={authUsername}
                  onChange={(e) => setAuthUsername(e.target.value)}
                  placeholder="Usuario (ej. jugador1)"
                  required
                  minLength={3}
                  maxLength={24}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:border-cyan-400 focus:outline-none"
                />
                <input
                  type="password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="Contraseña"
                  required
                  minLength={4}
                  maxLength={64}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:border-cyan-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={accountSnap.syncing}
                  className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                >
                  {accountSnap.syncing
                    ? 'Sincronizando...'
                    : authMode === 'register'
                    ? 'Crear y guardar nube'
                    : 'Entrar y sincronizar'}
                </button>
              </div>
              {accountSnap.error && (
                <p className="text-[11px] text-rose-300 font-semibold">{accountSnap.error}</p>
              )}
            </form>
          )}

          <div className="grid grid-cols-3 gap-2 sm:gap-3 pt-2 border-t border-slate-800/80 text-center sm:text-left">
            <div className="px-3 py-2 rounded-xl bg-slate-950/75 border border-slate-800">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Logros</div>
              <div className="text-sm sm:text-base font-extrabold text-amber-300 tabular-nums mt-0.5">
                {unlockedCount} / {totalAchievements}
              </div>
            </div>
            <div className="px-3 py-2 rounded-xl bg-slate-950/75 border border-slate-800">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Partidas</div>
              <div className="text-sm sm:text-base font-extrabold text-cyan-300 tabular-nums mt-0.5">
                {profile.totalSessions}
              </div>
            </div>
            <div className="px-3 py-2 rounded-xl bg-slate-950/75 border border-slate-800">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Favoritos</div>
              <div className="text-sm sm:text-base font-extrabold text-emerald-300 tabular-nums mt-0.5">
                {profile.favorites.length} / {CATALOG_GAMES.length}
              </div>
            </div>
          </div>
        </div>

        {/* Graphics Quality Control Card (HIGH / MEDIUM / LOW / AUTO) */}
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-300">
                <Gauge className="w-4 h-4" />
                <span>Rendimiento Gráfico</span>
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                {qualityProfile.targetFps} FPS · {qualityProfile.maxDpr}x
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
              Ajusta la calidad global para todos los juegos sin perder mecánicas ni detalle esencial.
            </p>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {(
              [
                { id: 'AUTO', label: 'Auto' },
                { id: 'HIGH', label: 'Alta' },
                { id: 'MEDIUM', label: 'Media' },
                { id: 'LOW', label: 'Baja' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelectQuality(opt.id)}
                className={`py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  qualityProfile.preference === opt.id
                    ? 'bg-cyan-600 text-white border-cyan-400 shadow-md shadow-cyan-950'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Download App CTA -> opens dedicated /descargar page */}
      <PWACatalogInstallBanner onOpenDownloadPage={onOpenDownloadPage} />

      {/* Recent Games Quick Strip */}
      {recentGames.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 shrink-0 mr-1">
            <Clock className="w-3.5 h-3.5 text-blue-400" />
            <span>Recientes:</span>
          </span>
          {recentGames.map((rg) => (
            <button
              key={rg.id}
              type="button"
              onClick={() => onSelectGame(rg.sceneKey)}
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-blue-500/50 text-xs font-semibold text-slate-200 flex items-center gap-2 shrink-0 transition cursor-pointer"
            >
              <Play className="w-3 h-3 text-emerald-400 fill-current" />
              <span>{rg.title.split(':')[0]}</span>
            </button>
          ))}
        </div>
      )}

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'ALL', label: `Todos (${CATALOG_GAMES.length})` },
              { id: 'FAVORITES', label: `Favoritos (${profile.favorites.length})` },
              { id: 'RECENT', label: `Recientes (${recentGames.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                filterMode === tab.id
                  ? 'bg-blue-600 text-white border-blue-400'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar juego o género..."
            className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-800 focus:border-blue-500/60 focus:outline-none text-xs text-slate-100 placeholder:text-slate-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-100 text-xs px-1 cursor-pointer"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* Games Grid */}
      <div className={`grid ${gridColsClass}`}>
        {filteredGames.map((game) => {
          const isCurrentActive = activeSceneKey === game.sceneKey;
          const isFavorite = profile.favorites.includes(game.id);
          const recordSummary = recordSummaries[game.tutorialGameId];

          // Theme button colors matching each game's aesthetic
          const buttonThemeClass =
            game.id === 'futbol-pro'
              ? 'bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-400 hover:to-green-400 text-slate-950 shadow-emerald-950/60 font-extrabold'
              : game.id === 'guardianes-reino'
              ? 'bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 shadow-amber-950/60 font-extrabold'
              : game.id === 'space-treasure-hunt'
              ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-950/50'
              : game.id === 'x-galaga-90s'
              ? 'bg-cyan-600 hover:bg-cyan-500 text-white shadow-cyan-950/50'
              : game.id === 'arkanoid-90s'
              ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-950/50'
              : game.id === 'cyber-pac-90s'
              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-950/50 font-extrabold'
              : game.id === 'neon-dash-90s'
              ? 'bg-sky-600 hover:bg-sky-500 text-white shadow-sky-950/50'
              : game.id === 'stickman-duelist'
              ? 'bg-orange-600 hover:bg-orange-500 text-white shadow-orange-950/50'
              : game.id === 'neon-parkour'
              ? 'bg-violet-600 hover:bg-violet-500 text-white shadow-violet-950/50'
              : game.id === 'core-defense'
              ? 'bg-cyan-600 hover:bg-cyan-500 text-white shadow-cyan-950/50'
              : game.id === 'bubble-shooter'
              ? 'bg-pink-600 hover:bg-pink-500 text-white shadow-pink-950/50'
              : game.id === 'voxel-craft'
              ? 'bg-lime-600 hover:bg-lime-500 text-slate-950 shadow-lime-950/50 font-extrabold'
              : game.id === 'world-conqueror'
              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-950/50 font-extrabold'
              : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-950/50';

          return (
            <div
              key={game.id}
              onClick={() => onSelectGame(game.sceneKey)}
              className={`group rounded-2xl border transition-all duration-300 overflow-hidden flex flex-col justify-between bg-gradient-to-b ${game.gradientBg} cursor-pointer transform hover:-translate-y-1 ${
                isCurrentActive
                  ? 'border-blue-500 ring-2 ring-blue-500/40 shadow-xl shadow-blue-950/60 scale-[1.01]'
                  : 'border-slate-800 hover:border-blue-500/50 shadow-lg hover:shadow-2xl hover:shadow-blue-950/30'
              }`}
            >
              {/* Visual Game Thumbnail Banner */}
              <div className="relative h-24 px-5 flex items-center justify-between border-b border-slate-800/80 bg-gradient-to-r from-slate-950/80 via-slate-900/50 to-slate-950/80 overflow-hidden">
                <div className="absolute -right-6 -bottom-6 opacity-15 scale-[2.6] pointer-events-none">
                  {game.icon}
                </div>
                <div className="flex items-center gap-3 z-10 min-w-0">
                  <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-700/80 shadow-lg group-hover:scale-110 transition-transform shrink-0">
                    {game.icon}
                  </div>
                  <div className="min-w-0">
                    <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-md border ${game.badgeColor}`}>
                      {game.era}
                    </span>
                    <h3 className="text-base sm:text-lg font-bold text-slate-100 group-hover:text-blue-400 transition-colors mt-0.5 truncate">
                      {game.title}
                    </h3>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1.5 z-10 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleFavorite(game.id);
                    }}
                    title={isFavorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                    className={`p-1.5 rounded-lg border transition cursor-pointer ${
                      isFavorite
                        ? 'bg-amber-500/20 border-amber-400/60 text-amber-300'
                        : 'bg-slate-950/80 border-slate-800 text-slate-500 hover:text-amber-300'
                    }`}
                  >
                    <Star className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`} />
                  </button>
                  <span className="text-[11px] px-2 py-0.5 rounded-md bg-slate-950/80 border border-slate-800 text-slate-300 font-medium">
                    {game.difficulty}
                  </span>
                </div>
              </div>

              {/* Card Body */}
              <div className={`${deviceType === 'phone' ? 'p-3.5 space-y-2.5' : 'p-5 space-y-3.5'} flex-1`}>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-400 font-medium">{game.genre}</span>
                  {recordSummary && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/35 text-amber-200 text-[11px] font-semibold">
                      <Award className="w-3 h-3 text-amber-400" />
                      <span>{recordSummary}</span>
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {game.tagline}
                </p>

                {/* Clinical Focus & Dichoptic Channels (Expanded on Tablet/Desktop; accessible in Detalles modal on Phones to keep cards clean) */}
                {deviceType !== 'phone' && (
                  <>
                    <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <Crosshair className="w-3.5 h-3.5 text-blue-400" />
                        <span>Objetivo Terapéutico Principal:</span>
                      </span>
                      <ul className="space-y-1 text-xs text-slate-300 pl-1">
                        {game.clinicalFocus.map((focus, idx) => (
                          <li key={idx} className="flex items-start space-x-2">
                            <span className="text-blue-400 font-bold">•</span>
                            <span>{focus}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800/90 text-xs space-y-1.5 font-sans">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400">
                        <span>División de Canales Ópticos:</span>
                      </div>
                      <div className="text-[11px] text-slate-300 space-y-0.5">
                        <div>
                          <strong className="text-red-400">Ojo Ambliope:</strong> {game.visualChannels.amblyopic}
                        </div>
                        <div>
                          <strong className="text-cyan-400">Ojo Sano (Atenuado):</strong> {game.visualChannels.fellow}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Card Actions Footer */}
              <div className={`${deviceType === 'phone' ? 'p-3' : 'p-4'} bg-slate-950/90 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2`}>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedGameDetail(game);
                    }}
                    className="min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-slate-100 bg-slate-900 hover:bg-slate-800 border border-slate-800 transition flex items-center space-x-1.5"
                  >
                    <Info className="w-3.5 h-3.5 text-slate-400" />
                    <span>Detalles</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      TutorialModeManager.toggle(game.tutorialGameId);
                    }}
                    title="Activa o desactiva la superposición de controles básicos al iniciar el Nivel 1"
                    className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold border transition flex items-center space-x-1.5 ${
                      TutorialModeManager.isEnabled(game.tutorialGameId)
                        ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/50 hover:bg-emerald-900/70'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    <GraduationCap className="w-3.5 h-3.5" />
                    <span>
                      {deviceType === 'phone'
                        ? TutorialModeManager.isEnabled(game.tutorialGameId)
                          ? 'Guía ON'
                          : 'Guía OFF'
                        : `Tutorial: ${TutorialModeManager.isEnabled(game.tutorialGameId) ? 'ON ✓' : 'OFF'}`}
                    </span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5 w-full sm:w-auto justify-end">
                  {onOpenMultiplayer && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenMultiplayer(game.sceneKey);
                      }}
                      title="Crear o unirse a sala multijugador por WiFi o datos móviles"
                      className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold bg-cyan-500/15 hover:bg-cyan-500/30 text-cyan-200 border border-cyan-400/40 transition flex items-center gap-1.5"
                    >
                      <Wifi className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Sala</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectGame(game.sceneKey);
                    }}
                    className={`min-h-[44px] flex-1 sm:flex-initial justify-center px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center space-x-2 shadow-lg group-hover:scale-105 ${buttonThemeClass}`}
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Jugar Ahora</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Lab Prototyping Notice */}
      <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between text-xs text-slate-400">
        <div className="flex items-center space-x-3">
          <Activity className="w-4 h-4 text-purple-400" />
          <span>
            <strong>Laboratorio de I+D:</strong> Próximos módulos en desarrollo: <em>Stereo Tetris 3D</em> y <em>Saccadic Laser Maze</em> para stereopsis fina.
          </span>
        </div>
        <span className="text-[10px] px-2 py-0.5 rounded bg-purple-950/60 text-purple-300 border border-purple-800">
          En Desarrollo
        </span>
      </div>

      {/* Game Details Modal (Scrollable on small mobile screens) */}
      {selectedGameDetail && (
        <div
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSelectedGameDetail(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-900 border border-slate-800 rounded-t-3xl sm:rounded-2xl max-w-lg w-full max-h-[86dvh] flex flex-col p-5 sm:p-6 space-y-4 shadow-2xl overflow-hidden safe-pb"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 shrink-0">
              <div className="flex items-center space-x-3 min-w-0">
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 shrink-0">
                  {selectedGameDetail.icon}
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-100 text-base truncate">
                    {selectedGameDetail.title}
                  </h3>
                  <p className="text-xs text-slate-400 truncate">{selectedGameDetail.genre}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedGameDetail(null)}
                className="min-w-[40px] min-h-[40px] text-slate-300 hover:text-white text-sm rounded-xl bg-slate-800 flex items-center justify-center shrink-0"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs overflow-y-auto flex-1 pr-1">
              <div>
                <h4 className="font-semibold text-slate-300 uppercase tracking-wider text-[11px] mb-1.5">
                  Protocolo y Recomendación Clínica
                </h4>
                <p className="text-slate-400 leading-relaxed">
                  Duración sugerida: <strong className="text-slate-200">{selectedGameDetail.recommendedSession}</strong>. Ajuste el contraste del ojo dominante progresivamente según el paciente demuestre fusión estable sin fatiga ocular.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1">
                <div className="text-[11px] font-semibold text-slate-400">Canales Ópticos</div>
                <div>
                  <strong className="text-red-400">Ojo Ambliope:</strong> {selectedGameDetail.visualChannels.amblyopic}
                </div>
                <div>
                  <strong className="text-cyan-400">Ojo Sano:</strong> {selectedGameDetail.visualChannels.fellow}
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-slate-300 uppercase tracking-wider text-[11px] mb-1.5">
                  Características de Gameplay Terapéutico
                </h4>
                <ul className="space-y-1.5 text-slate-300">
                  {selectedGameDetail.features.map((f, i) => (
                    <li key={i} className="flex items-start space-x-2">
                      <ChevronRight className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800 flex flex-wrap justify-end gap-2">
              <button
                onClick={() => setSelectedGameDetail(null)}
                className="px-4 py-2 rounded-xl text-xs bg-slate-800 text-slate-300 hover:bg-slate-700"
              >
                Cerrar
              </button>
              {onOpenMultiplayer && (
                <button
                  onClick={() => {
                    const scene = selectedGameDetail.sceneKey;
                    setSelectedGameDetail(null);
                    onOpenMultiplayer(scene);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-cyan-200 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 flex items-center gap-1.5"
                >
                  <Wifi className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Multijugador WiFi/Móvil</span>
                </button>
              )}
              <button
                onClick={() => {
                  const scene = selectedGameDetail.sceneKey;
                  setSelectedGameDetail(null);
                  onSelectGame(scene);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-500"
              >
                Iniciar Este Juego
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
