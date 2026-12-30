import Phaser from 'phaser';
import { SoundSystem } from './SoundSystem';

export type AchievementGameId =
  | 'space_treasure'
  | 'x_galaga'
  | 'arkanoid'
  | 'cyber_pac'
  | 'neon_dash'
  | 'road_fighter'
  | 'stickman_duelist'
  | 'neon_parkour'
  | 'core_defense'
  | 'bubble_shooter'
  | 'voxel_craft'
  | 'world_conqueror'
  | 'futbol_pro';

export interface PlatformAchievement {
  id: string;
  gameId: AchievementGameId;
  gameTitle: string;
  title: string;
  description: string;
  icon: string;
  accentColor: number;
  accentHex: string;
  statKey: string;
  target: number;
  isTimeGoal?: boolean;
}

export const ERROR_FREE_TARGET_MS = 5 * 60 * 1000; // 5 minutes (300,000 ms)

export const PLATFORM_ACHIEVEMENTS: readonly PlatformAchievement[] = [
  // 1. Space Treasure Hunt
  {
    id: 'sth_first_treasure',
    gameId: 'space_treasure',
    gameTitle: 'Space Treasure Hunt',
    title: 'Primer Tesoro Encontrado',
    description: 'Encuentra tu primer cristal o tesoro espacial.',
    icon: '💎',
    accentColor: 0xfde047,
    accentHex: '#fde047',
    statKey: 'sth_treasures',
    target: 1,
  },
  {
    id: 'sth_five_treasures',
    gameId: 'space_treasure',
    gameTitle: 'Space Treasure Hunt',
    title: 'Cazatesoros Estelar',
    description: 'Recolecta 5 tesoros cósmicos en Space Treasure Hunt.',
    icon: '🌟',
    accentColor: 0x38bdf8,
    accentHex: '#38bdf8',
    statKey: 'sth_treasures',
    target: 5,
  },
  {
    id: 'sth_planet_clear',
    gameId: 'space_treasure',
    gameTitle: 'Space Treasure Hunt',
    title: 'Viajero Dimensional',
    description: 'Completa las misiones de un planeta y activa la nave.',
    icon: '🚀',
    accentColor: 0x34d399,
    accentHex: '#34d399',
    statKey: 'sth_planets_cleared',
    target: 1,
  },
  {
    id: 'sth_five_min_error_free',
    gameId: 'space_treasure',
    gameTitle: 'Space Treasure Hunt',
    title: '5 Minutos Sin Errores',
    description: 'Explora 5 minutos seguidos sin recibir daño ni fallar.',
    icon: '🛡️',
    accentColor: 0xa78bfa,
    accentHex: '#c4b5fd',
    statKey: 'space_treasure_clean_ms',
    target: ERROR_FREE_TARGET_MS,
    isTimeGoal: true,
  },
  {
    id: 'sth_boss_clear',
    gameId: 'space_treasure',
    gameTitle: 'Space Treasure Hunt',
    title: 'Señor de Cristal Derrotado',
    description: 'Vence al jefe final en el Planeta 10.',
    icon: '👑',
    accentColor: 0xf43f5e,
    accentHex: '#fb7185',
    statKey: 'sth_boss_defeated',
    target: 1,
  },

  // 2. X-Galaga 90s
  {
    id: 'xg_first_kill',
    gameId: 'x_galaga',
    gameTitle: 'X-Galaga 90s',
    title: 'Primer Derribo Galáctico',
    description: 'Destruye tu primera nave alienígena.',
    icon: '👾',
    accentColor: 0x38bdf8,
    accentHex: '#38bdf8',
    statKey: 'xg_kills',
    target: 1,
  },
  {
    id: 'xg_wave_clear',
    gameId: 'x_galaga',
    gameTitle: 'X-Galaga 90s',
    title: 'Escuadrón Barrido',
    description: 'Supera una oleada completa de invasores.',
    icon: '🛸',
    accentColor: 0x34d399,
    accentHex: '#34d399',
    statKey: 'xg_waves',
    target: 1,
  },
  {
    id: 'xg_emp_master',
    gameId: 'x_galaga',
    gameTitle: 'X-Galaga 90s',
    title: 'Pulso Electromagnético',
    description: 'Detona una bomba EMP en combate.',
    icon: '⚡',
    accentColor: 0xfbbf24,
    accentHex: '#fde047',
    statKey: 'xg_emp',
    target: 1,
  },
  {
    id: 'xg_five_min_error_free',
    gameId: 'x_galaga',
    gameTitle: 'X-Galaga 90s',
    title: '5 Minutos Sin Errores',
    description: 'Combate 5 minutos continuos sin perder nave ni recibir golpes.',
    icon: '🛡️',
    accentColor: 0xa78bfa,
    accentHex: '#c4b5fd',
    statKey: 'x_galaga_clean_ms',
    target: ERROR_FREE_TARGET_MS,
    isTimeGoal: true,
  },

  // 3. Neon Arkanoid 90s
  {
    id: 'ark_bricks_10',
    gameId: 'arkanoid',
    gameTitle: 'Neon Arkanoid 90s',
    title: 'Demoledor de Prismas',
    description: 'Destruye 10 ladrillos de plasma.',
    icon: '🧱',
    accentColor: 0xf43f5e,
    accentHex: '#fb7185',
    statKey: 'ark_bricks',
    target: 10,
  },
  {
    id: 'ark_power_combo',
    gameId: 'arkanoid',
    gameTitle: 'Neon Arkanoid 90s',
    title: 'Arsenal VAUS',
    description: 'Atrapa 3 cápsulas Power-Up en Arkanoid.',
    icon: '⚡',
    accentColor: 0x38bdf8,
    accentHex: '#38bdf8',
    statKey: 'ark_powerups',
    target: 3,
  },
  {
    id: 'ark_sector_clear',
    gameId: 'arkanoid',
    gameTitle: 'Neon Arkanoid 90s',
    title: 'Sector Despejado',
    description: 'Completa un sector limpiando la matriz.',
    icon: '🏆',
    accentColor: 0x34d399,
    accentHex: '#34d399',
    statKey: 'ark_sectors',
    target: 1,
  },
  {
    id: 'ark_five_min_error_free',
    gameId: 'arkanoid',
    gameTitle: 'Neon Arkanoid 90s',
    title: '5 Minutos Sin Errores',
    description: 'Mantén la bola en juego 5 minutos sin perder vidas.',
    icon: '🛡️',
    accentColor: 0xa78bfa,
    accentHex: '#c4b5fd',
    statKey: 'arkanoid_clean_ms',
    target: ERROR_FREE_TARGET_MS,
    isTimeGoal: true,
  },

  // 4. Cyber Pac 90s
  {
    id: 'cp_ghost_hunter',
    gameId: 'cyber_pac',
    gameTitle: 'Cyber Pac 90s',
    title: 'Cazador Cibernético',
    description: 'Atrapa a tu primer ciber-fantasma en modo vulnerable.',
    icon: '👻',
    accentColor: 0xfbbf24,
    accentHex: '#fde047',
    statKey: 'cp_ghosts',
    target: 1,
  },
  {
    id: 'cp_four_ghosts',
    gameId: 'cyber_pac',
    gameTitle: 'Cyber Pac 90s',
    title: 'Furia en el Laberinto',
    description: 'Captura 4 ciber-fantasmas en total.',
    icon: '⚡',
    accentColor: 0x38bdf8,
    accentHex: '#38bdf8',
    statKey: 'cp_ghosts',
    target: 4,
  },
  {
    id: 'cp_sector_clear',
    gameId: 'cyber_pac',
    gameTitle: 'Cyber Pac 90s',
    title: 'Circuito Limpio',
    description: 'Completa un sector recolectando todos los datos.',
    icon: '🏆',
    accentColor: 0x34d399,
    accentHex: '#34d399',
    statKey: 'cp_sectors',
    target: 1,
  },
  {
    id: 'cp_five_min_error_free',
    gameId: 'cyber_pac',
    gameTitle: 'Cyber Pac 90s',
    title: '5 Minutos Sin Errores',
    description: 'Explora el laberinto 5 minutos sin ser atrapado.',
    icon: '🛡️',
    accentColor: 0xa78bfa,
    accentHex: '#c4b5fd',
    statKey: 'cyber_pac_clean_ms',
    target: ERROR_FREE_TARGET_MS,
    isTimeGoal: true,
  },

  // 5. Neon Dash 90s
  {
    id: 'nd_halfway',
    gameId: 'neon_dash',
    gameTitle: 'Neon Dash 90s',
    title: 'Pulso Rítmico',
    description: 'Alcanza el 50% de recorrido en un nivel.',
    icon: '🔷',
    accentColor: 0x38bdf8,
    accentHex: '#38bdf8',
    statKey: 'nd_halfway',
    target: 1,
  },
  {
    id: 'nd_star_collector',
    gameId: 'neon_dash',
    gameTitle: 'Neon Dash 90s',
    title: 'Estrella de Neón',
    description: 'Recoge una estrella dorada oculta.',
    icon: '⭐',
    accentColor: 0xfbbf24,
    accentHex: '#fde047',
    statKey: 'nd_stars',
    target: 1,
  },
  {
    id: 'nd_level_clear',
    gameId: 'neon_dash',
    gameTitle: 'Neon Dash 90s',
    title: '100% Sincronizado',
    description: 'Completa un circuito de Neon Dash al 100%.',
    icon: '🏆',
    accentColor: 0x34d399,
    accentHex: '#34d399',
    statKey: 'nd_levels',
    target: 1,
  },
  {
    id: 'nd_five_min_error_free',
    gameId: 'neon_dash',
    gameTitle: 'Neon Dash 90s',
    title: '5 Minutos Sin Errores',
    description: 'Corre y vuela 5 minutos continuos sin chocar.',
    icon: '🛡️',
    accentColor: 0xa78bfa,
    accentHex: '#c4b5fd',
    statKey: 'neon_dash_clean_ms',
    target: ERROR_FREE_TARGET_MS,
    isTimeGoal: true,
  },

  // 6. Road Fighter 90s
  {
    id: 'rf_nitro_rush',
    gameId: 'road_fighter',
    gameTitle: 'Reto Vial Cuba',
    title: 'Velocidad Turbo N2O',
    description: 'Activa el Turbo Nitro en la autopista.',
    icon: '🔥',
    accentColor: 0x38bdf8,
    accentHex: '#38bdf8',
    statKey: 'rf_nitros',
    target: 1,
  },
  {
    id: 'rf_fuel_saver',
    gameId: 'road_fighter',
    gameTitle: 'Reto Vial Cuba',
    title: 'Tanque Lleno',
    description: 'Recoge 3 bidones de combustible en carrera.',
    icon: '⛽',
    accentColor: 0xfbbf24,
    accentHex: '#fde047',
    statKey: 'rf_fuels',
    target: 3,
  },
  {
    id: 'rf_sector_win',
    gameId: 'road_fighter',
    gameTitle: 'Reto Vial Cuba',
    title: 'Piloto del Malecón',
    description: 'Cruza la meta y supera un sector de Cuba.',
    icon: '🏁',
    accentColor: 0x34d399,
    accentHex: '#34d399',
    statKey: 'rf_sectors',
    target: 1,
  },
  {
    id: 'rf_five_min_error_free',
    gameId: 'road_fighter',
    gameTitle: 'Reto Vial Cuba',
    title: '5 Minutos Sin Errores',
    description: 'Conduce 5 minutos continuos sin chocar ni agotar gasolina.',
    icon: '🛡️',
    accentColor: 0xa78bfa,
    accentHex: '#c4b5fd',
    statKey: 'road_fighter_clean_ms',
    target: ERROR_FREE_TARGET_MS,
    isTimeGoal: true,
  },

  // 7. Stickman Duelist
  {
    id: 'sd_parry_spark',
    gameId: 'stickman_duelist',
    gameTitle: 'Stickman Duelist',
    title: 'Choque de Maestros',
    description: 'Ejecuta un choque de armas (Parry) o ataque especial.',
    icon: '⚔️',
    accentColor: 0xf97316,
    accentHex: '#fb923c',
    statKey: 'sd_parries',
    target: 1,
  },
  {
    id: 'sd_first_win',
    gameId: 'stickman_duelist',
    gameTitle: 'Stickman Duelist',
    title: 'Campeón de Arena',
    description: 'Gana tu primer combate en Stickman Duelist.',
    icon: '🏆',
    accentColor: 0xfbbf24,
    accentHex: '#fde047',
    statKey: 'sd_wins',
    target: 1,
  },
  {
    id: 'sd_three_wins',
    gameId: 'stickman_duelist',
    gameTitle: 'Stickman Duelist',
    title: 'Duelista Imparable',
    description: 'Consigue 3 victorias en duelos.',
    icon: '👑',
    accentColor: 0x34d399,
    accentHex: '#34d399',
    statKey: 'sd_wins',
    target: 3,
  },
  {
    id: 'sd_five_min_error_free',
    gameId: 'stickman_duelist',
    gameTitle: 'Stickman Duelist',
    title: '5 Minutos Sin Errores',
    description: 'Combate 5 minutos continuos sin caer derrotado.',
    icon: '🛡️',
    accentColor: 0xa78bfa,
    accentHex: '#c4b5fd',
    statKey: 'stickman_duelist_clean_ms',
    target: ERROR_FREE_TARGET_MS,
    isTimeGoal: true,
  },

  // 8. Neon Parkour
  {
    id: 'np_gem_collector',
    gameId: 'neon_parkour',
    gameTitle: 'Neon Parkour',
    title: 'Recolector Urbano',
    description: 'Recoge 5 gemas de energía sobre las azoteas.',
    icon: '💎',
    accentColor: 0x38bdf8,
    accentHex: '#38bdf8',
    statKey: 'np_gems',
    target: 5,
  },
  {
    id: 'np_course_clear',
    gameId: 'neon_parkour',
    gameTitle: 'Neon Parkour',
    title: 'Corredor de Azoteas',
    description: 'Cruza el portal de meta en un circuito de parkour.',
    icon: '🏃',
    accentColor: 0x34d399,
    accentHex: '#34d399',
    statKey: 'np_courses',
    target: 1,
  },
  {
    id: 'np_gold_medal',
    gameId: 'neon_parkour',
    gameTitle: 'Neon Parkour',
    title: 'Velocista de Oro',
    description: 'Obtén una medalla de Oro en tiempo récord.',
    icon: '🥇',
    accentColor: 0xfbbf24,
    accentHex: '#fde047',
    statKey: 'np_golds',
    target: 1,
  },
  {
    id: 'np_five_min_error_free',
    gameId: 'neon_parkour',
    gameTitle: 'Neon Parkour',
    title: '5 Minutos Sin Errores',
    description: 'Corre 5 minutos continuos sin caer ni tocar trampas láser.',
    icon: '🛡️',
    accentColor: 0xa78bfa,
    accentHex: '#c4b5fd',
    statKey: 'neon_parkour_clean_ms',
    target: ERROR_FREE_TARGET_MS,
    isTimeGoal: true,
  },

  // 9. Core Defense
  {
    id: 'cd_first_turret',
    gameId: 'core_defense',
    gameTitle: 'Core Defense',
    title: 'Primera Línea Defensiva',
    description: 'Construye tu primera torreta alrededor del Núcleo.',
    icon: '🔫',
    accentColor: 0x22d3ee,
    accentHex: '#22d3ee',
    statKey: 'cd_turrets',
    target: 1,
  },
  {
    id: 'cd_tactician',
    gameId: 'core_defense',
    gameTitle: 'Core Defense',
    title: 'Estratega Orbital',
    description: 'Activa una habilidad táctica (Bomba, EMP o Escudo).',
    icon: '⚡',
    accentColor: 0xfbbf24,
    accentHex: '#fde047',
    statKey: 'cd_skills',
    target: 1,
  },
  {
    id: 'cd_wave_clear',
    gameId: 'core_defense',
    gameTitle: 'Core Defense',
    title: 'Perímetro Asegurado',
    description: 'Supera una oleada completa de drones hostiles.',
    icon: '🛡️',
    accentColor: 0x34d399,
    accentHex: '#34d399',
    statKey: 'cd_waves',
    target: 1,
  },
  {
    id: 'cd_bastion_win',
    gameId: 'core_defense',
    gameTitle: 'Core Defense',
    title: 'Bastión Invicto',
    description: 'Defiende el Núcleo Central durante las 10 oleadas.',
    icon: '🏆',
    accentColor: 0xe879f9,
    accentHex: '#e879f9',
    statKey: 'cd_wins',
    target: 1,
  },
  {
    id: 'cd_omega_architect',
    gameId: 'core_defense',
    gameTitle: 'Core Defense',
    title: 'Ojos de Águila Binocular',
    description: 'Derrota al Jefe Final "El Arquitecto Omega" mediante fusión binocular.',
    icon: '👁️',
    accentColor: 0xf43f5e,
    accentHex: '#fb7185',
    statKey: 'cd_boss_wins',
    target: 1,
  },
  {
    id: 'cd_five_min_error_free',
    gameId: 'core_defense',
    gameTitle: 'Core Defense',
    title: '5 Minutos Sin Errores',
    description: 'Defiende el Núcleo 5 minutos seguidos sin que reciba daño.',
    icon: '💎',
    accentColor: 0xa78bfa,
    accentHex: '#c4b5fd',
    statKey: 'core_defense_clean_ms',
    target: ERROR_FREE_TARGET_MS,
    isTimeGoal: true,
  },
  // 10. Prism Pop: Bubble Shooter
  {
    id: 'bs_first_pop',
    gameId: 'bubble_shooter',
    gameTitle: 'Prism Pop',
    title: 'Primer Estallido',
    description: 'Explota tus primeras 3 burbujas combinando colores.',
    icon: '🫧',
    accentColor: 0xf472b6,
    accentHex: '#f472b6',
    statKey: 'bs_pops',
    target: 3,
  },
  {
    id: 'bs_avalanche',
    gameId: 'bubble_shooter',
    gameTitle: 'Prism Pop',
    title: 'Avalancha Cromática',
    description: 'Haz caer 10 burbujas desconectadas del techo.',
    icon: '🌊',
    accentColor: 0x38bdf8,
    accentHex: '#38bdf8',
    statKey: 'bs_drops',
    target: 10,
  },
  {
    id: 'bs_sector_clear',
    gameId: 'bubble_shooter',
    gameTitle: 'Prism Pop',
    title: 'Maestro del Prisma',
    description: 'Completa un sector entero de Bubble Shooter.',
    icon: '🏆',
    accentColor: 0xfde047,
    accentHex: '#fde047',
    statKey: 'bs_wins',
    target: 1,
  },
  {
    id: 'bs_five_min_error_free',
    gameId: 'bubble_shooter',
    gameTitle: 'Prism Pop',
    title: '5 Minutos Sin Errores',
    description: 'Juega 5 minutos seguidos sin activar penalizaciones de descenso ni perder.',
    icon: '💎',
    accentColor: 0x34d399,
    accentHex: '#34d399',
    statKey: 'bubble_shooter_clean_ms',
    target: ERROR_FREE_TARGET_MS,
    isTimeGoal: true,
  },
  // 11. Voxel Craft: Block World
  {
    id: 'vc_first_mine',
    gameId: 'voxel_craft',
    gameTitle: 'Voxel Craft',
    title: 'Primer Bloque Minado',
    description: 'Excava tus primeros 5 bloques en el mundo Voxel.',
    icon: '⛏️',
    accentColor: 0x4ade80,
    accentHex: '#4ade80',
    statKey: 'vc_mined',
    target: 5,
  },
  {
    id: 'vc_builder',
    gameId: 'voxel_craft',
    gameTitle: 'Voxel Craft',
    title: 'Arquitecto de Bloques',
    description: 'Coloca 10 bloques para construir estructuras o antorchas.',
    icon: '🧱',
    accentColor: 0xfbbf24,
    accentHex: '#fde047',
    statKey: 'vc_placed',
    target: 10,
  },
  {
    id: 'vc_diamond',
    gameId: 'voxel_craft',
    gameTitle: 'Voxel Craft',
    title: '¡Diamantes!',
    description: 'Encuentra y mina tu primera mena de diamante en las profundidades.',
    icon: '💎',
    accentColor: 0x22d3ee,
    accentHex: '#67e8f9',
    statKey: 'vc_diamonds',
    target: 1,
  },
  {
    id: 'vc_five_min_error_free',
    gameId: 'voxel_craft',
    gameTitle: 'Voxel Craft',
    title: '5 Minutos Sin Errores',
    description: 'Explora y construye 5 minutos seguidos sin recibir daño.',
    icon: '🛡️',
    accentColor: 0xa78bfa,
    accentHex: '#c4b5fd',
    statKey: 'voxel_craft_clean_ms',
    target: ERROR_FREE_TARGET_MS,
    isTimeGoal: true,
  },
  // 12. World Conqueror: Iron Front
  {
    id: 'wc_first_city',
    gameId: 'world_conqueror',
    gameTitle: 'World Conqueror',
    title: 'Primera Conquista',
    description: 'Captura tu primera ciudad enemiga en el mapa estratégico.',
    icon: '🚩',
    accentColor: 0xf59e0b,
    accentHex: '#fbbf24',
    statKey: 'wc_cities',
    target: 1,
  },
  {
    id: 'wc_blitzkrieg',
    gameId: 'world_conqueror',
    gameTitle: 'World Conqueror',
    title: 'Guerra Relámpago',
    description: 'Ejecuta 3 cadenas de Blitzkrieg destruyendo enemigos con tanques.',
    icon: '⚡',
    accentColor: 0x38bdf8,
    accentHex: '#38bdf8',
    statKey: 'wc_blitz',
    target: 3,
  },
  {
    id: 'wc_campaign_win',
    gameId: 'world_conqueror',
    gameTitle: 'World Conqueror',
    title: 'Mariscal de Campo',
    description: 'Completa con victoria una campaña histórica en World Conqueror.',
    icon: '🏆',
    accentColor: 0x34d399,
    accentHex: '#34d399',
    statKey: 'wc_wins',
    target: 1,
  },
  {
    id: 'wc_five_min_error_free',
    gameId: 'world_conqueror',
    gameTitle: 'World Conqueror',
    title: '5 Minutos Sin Bajas',
    description: 'Dirige tus ejércitos 5 minutos seguidos sin perder ninguna unidad ni ciudad.',
    icon: '🛡️',
    accentColor: 0xa78bfa,
    accentHex: '#c4b5fd',
    statKey: 'world_conqueror_clean_ms',
    target: ERROR_FREE_TARGET_MS,
    isTimeGoal: true,
  },
  // 13. Fútbol Pro: Liga Mundial
  {
    id: 'fp_first_goal',
    gameId: 'futbol_pro',
    gameTitle: 'Fútbol Pro',
    title: 'Primer Grito de Gol',
    description: 'Marca tu primer gol en Fútbol Pro: Liga Mundial.',
    icon: '⚽',
    accentColor: 0x34d399,
    accentHex: '#34d399',
    statKey: 'fp_goals',
    target: 1,
  },
  {
    id: 'fp_goleador',
    gameId: 'futbol_pro',
    gameTitle: 'Fútbol Pro',
    title: 'Artillero de Élite',
    description: 'Anota 10 goles acumulados con tu equipo en partidos.',
    icon: '🔥',
    accentColor: 0xf97316,
    accentHex: '#fb923c',
    statKey: 'fp_goals',
    target: 10,
  },
  {
    id: 'fp_hat_trick',
    gameId: 'futbol_pro',
    gameTitle: 'Fútbol Pro',
    title: 'Hat-Trick Histórico',
    description: 'Un mismo futbolista marca 3 o más goles en un partido.',
    icon: '🎩',
    accentColor: 0xfbbf24,
    accentHex: '#fde047',
    statKey: 'fp_hat_tricks',
    target: 1,
  },
  {
    id: 'fp_first_win',
    gameId: 'futbol_pro',
    gameTitle: 'Fútbol Pro',
    title: 'Primera Victoria',
    description: 'Consigue tu primer triunfo en cualquier modo de juego.',
    icon: '🥇',
    accentColor: 0x38bdf8,
    accentHex: '#38bdf8',
    statKey: 'fp_wins',
    target: 1,
  },
  {
    id: 'fp_clean_sheet',
    gameId: 'futbol_pro',
    gameTitle: 'Fútbol Pro',
    title: 'Portería a Cero',
    description: 'Termina un partido completo sin encajar ni un solo gol.',
    icon: '🧤',
    accentColor: 0x22d3ee,
    accentHex: '#67e8f9',
    statKey: 'fp_clean_sheets',
    target: 1,
  },
  {
    id: 'fp_goleada',
    gameId: 'futbol_pro',
    gameTitle: 'Fútbol Pro',
    title: 'Exhibición de Fútbol',
    description: 'Gana un partido por 3 o más goles de diferencia.',
    icon: '💥',
    accentColor: 0xf43f5e,
    accentHex: '#fb7185',
    statKey: 'fp_big_wins',
    target: 1,
  },
  {
    id: 'fp_legend_win',
    gameId: 'futbol_pro',
    gameTitle: 'Fútbol Pro',
    title: 'Matagigantes en Leyenda',
    description: 'Derrota a la IA jugando en dificultad Leyenda.',
    icon: '👑',
    accentColor: 0xe879f9,
    accentHex: '#e879f9',
    statKey: 'fp_legend_wins',
    target: 1,
  },
  {
    id: 'fp_penalty_king',
    gameId: 'futbol_pro',
    gameTitle: 'Fútbol Pro',
    title: 'Nervios de Acero',
    description: 'Gana una tanda de penaltis decisiva en modo Copa.',
    icon: '🎯',
    accentColor: 0x38bdf8,
    accentHex: '#38bdf8',
    statKey: 'fp_shootout_wins',
    target: 1,
  },
  {
    id: 'fp_tiki_taka',
    gameId: 'futbol_pro',
    gameTitle: 'Fútbol Pro',
    title: 'Juego Limpio y Posesión',
    description: 'Gana un partido con ≥55% de posesión y sin tarjetas rojas.',
    icon: '✨',
    accentColor: 0xa78bfa,
    accentHex: '#c4b5fd',
    statKey: 'fp_clean_wins',
    target: 1,
  },
  {
    id: 'fp_career_debut',
    gameId: 'futbol_pro',
    gameTitle: 'Fútbol Pro',
    title: 'Promesa Profesional',
    description: 'Completa tu primer partido oficial en el Modo Carrera.',
    icon: '⭐',
    accentColor: 0xfbbf24,
    accentHex: '#fde047',
    statKey: 'fp_career_matches',
    target: 1,
  },
  {
    id: 'fp_manager_signing',
    gameId: 'futbol_pro',
    gameTitle: 'Fútbol Pro',
    title: 'Fichaje Galáctico',
    description: 'Contrata a un futbolista en el mercado del Modo Manager.',
    icon: '💼',
    accentColor: 0x38bdf8,
    accentHex: '#38bdf8',
    statKey: 'fp_manager_signings',
    target: 1,
  },
  {
    id: 'fp_league_champion',
    gameId: 'futbol_pro',
    gameTitle: 'Fútbol Pro',
    title: 'Campeón Liga Mundial',
    description: 'Alza el trofeo de campeón de la Liga Mundial en Carrera o Manager.',
    icon: '🏆',
    accentColor: 0xfde047,
    accentHex: '#fde047',
    statKey: 'fp_league_titles',
    target: 1,
  },
];

const STORAGE_KEY = 'vision_therapy_platform_achievements_v1';

interface StoredAchievementState {
  unlocked: Record<string, number>;
  stats: Record<string, number>;
  cleanStreakMs: Record<string, number>;
}

class PlatformAchievementService {
  private static instance: PlatformAchievementService;

  private unlocked: Record<string, number> = {};
  private stats: Record<string, number> = {};
  private cleanStreakMs: Record<string, number> = {};
  private phaserGame: Phaser.Game | null = null;
  private toastQueue: PlatformAchievement[] = [];
  private isShowingToast = false;
  private listeners: Set<() => void> = new Set();

  private constructor() {
    this.load();
  }

  public static getInstance(): PlatformAchievementService {
    if (!PlatformAchievementService.instance) {
      PlatformAchievementService.instance = new PlatformAchievementService();
    }
    return PlatformAchievementService.instance;
  }

  private load(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredAchievementState>;
        if (parsed && typeof parsed === 'object') {
          if (parsed.unlocked && typeof parsed.unlocked === 'object') {
            this.unlocked = parsed.unlocked;
          }
          if (parsed.stats && typeof parsed.stats === 'object') {
            this.stats = parsed.stats;
          }
          if (parsed.cleanStreakMs && typeof parsed.cleanStreakMs === 'object') {
            this.cleanStreakMs = parsed.cleanStreakMs;
          }
        }
      }
    } catch {
      // Ignore storage errors
    }
  }

  private save(): void {
    try {
      const payload: StoredAchievementState = {
        unlocked: this.unlocked,
        stats: this.stats,
        cleanStreakMs: this.cleanStreakMs,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
    this.emitChange();
  }

  private emitChange(): void {
    this.listeners.forEach((cb) => cb());
    window.dispatchEvent(new CustomEvent('platform-achievements-updated'));
  }

  public subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  public registerPhaserGame(game: Phaser.Game): void {
    this.phaserGame = game;
  }

  public unregisterPhaserGame(game: Phaser.Game): void {
    if (this.phaserGame === game) {
      this.phaserGame = null;
    }
  }

  public getActiveScenes(): Phaser.Scene[] {
    if (!this.phaserGame || !this.phaserGame.isRunning || !this.phaserGame.scene) {
      return [];
    }
    return this.phaserGame.scene.getScenes(true) ?? [];
  }

  private sessionMpScores: Record<string, number> = {};

  /**
   * Increments a stat counter for a game and unlocks any matching achievements,
   * automatically displaying discreet toast notifications.
   */
  public recordStat(gameId: AchievementGameId, statKey: string, delta: number = 1): PlatformAchievement[] {
    const nextVal = (this.stats[statKey] || 0) + delta;
    this.stats[statKey] = nextVal;
    const scoreBoost = Math.max(10, Math.round(Math.abs(delta) * 25));
    this.sessionMpScores[gameId] = (this.sessionMpScores[gameId] || 0) + scoreBoost;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('nv-mp-stat', {
          detail: {
            gameId,
            statKey,
            delta,
            sessionScore: this.sessionMpScores[gameId],
          },
        })
      );
    }
    const newlyUnlocked = this.evaluateCriteria(gameId);
    this.save();
    this.enqueueToasts(newlyUnlocked);
    return newlyUnlocked;
  }

  /**
   * Sets a stat to the maximum of its current value and `value`.
   */
  public recordMaxStat(gameId: AchievementGameId, statKey: string, value: number): PlatformAchievement[] {
    const curr = this.stats[statKey] || 0;
    if (value > curr) {
      this.stats[statKey] = value;
      const newlyUnlocked = this.evaluateCriteria(gameId);
      this.save();
      this.enqueueToasts(newlyUnlocked);
      return newlyUnlocked;
    }
    return [];
  }

  /**
   * Advances the continuous error-free timer during active gameplay.
   * Unlocks the "5 Minutos Sin Errores" achievement once the streak hits 5:00.
   */
  public tickErrorFree(gameId: AchievementGameId, deltaMs: number): void {
    if (deltaMs <= 0) return;
    const streakKey = `${gameId}_clean_ms`;
    const ach = PLATFORM_ACHIEVEMENTS.find((a) => a.statKey === streakKey);
    if (ach && this.isUnlocked(ach.id)) return;

    const current = (this.cleanStreakMs[gameId] || 0) + deltaMs;
    this.cleanStreakMs[gameId] = current;

    if (current > (this.stats[streakKey] || 0)) {
      this.stats[streakKey] = Math.min(ERROR_FREE_TARGET_MS, current);
    }

    if (current >= ERROR_FREE_TARGET_MS) {
      const newly = this.evaluateCriteria(gameId);
      this.save();
      this.enqueueToasts(newly);
    }
  }

  /**
   * Resets the current error-free streak when the player takes damage, crashes, or loses a life.
   */
  public resetErrorFreeStreak(gameId: AchievementGameId): void {
    const streakKey = `${gameId}_clean_ms`;
    const ach = PLATFORM_ACHIEVEMENTS.find((a) => a.statKey === streakKey);
    if (ach && this.isUnlocked(ach.id)) return;
    this.cleanStreakMs[gameId] = 0;
  }

  private evaluateCriteria(gameId: AchievementGameId): PlatformAchievement[] {
    const unlockedNow: PlatformAchievement[] = [];
    for (const ach of PLATFORM_ACHIEVEMENTS) {
      if (ach.gameId !== gameId || this.unlocked[ach.id]) continue;
      const val = this.stats[ach.statKey] || 0;
      if (val >= ach.target) {
        this.unlocked[ach.id] = Date.now();
        unlockedNow.push(ach);
      }
    }
    return unlockedNow;
  }

  private enqueueToasts(items: PlatformAchievement[]): void {
    if (items.length === 0) return;
    this.toastQueue.push(...items);
    this.processToastQueue();
  }

  private processToastQueue(): void {
    if (this.isShowingToast || this.toastQueue.length === 0) return;
    const next = this.toastQueue.shift();
    if (!next) return;

    this.isShowingToast = true;
    this.renderDiscreetPhaserToast(next);
  }

  /**
   * Renders a sleek, compact, non-blocking notification toast in the top-right corner
   * of whichever Phaser scene is currently active (works in windowed and fullscreen mode).
   */
  private renderDiscreetPhaserToast(ach: PlatformAchievement): void {
    const activeScenes = this.phaserGame?.scene.getScenes(true) ?? [];
    const targetScene = activeScenes[activeScenes.length - 1];

    SoundSystem.getInstance().playAchievementUnlock();

    if (!targetScene || !targetScene.scene.isActive()) {
      window.dispatchEvent(
        new CustomEvent<PlatformAchievement>('platform-achievement-toast', {
          detail: ach,
        })
      );
      window.setTimeout(() => {
        this.isShowingToast = false;
        this.processToastQueue();
      }, 3600);
      return;
    }

    const { width } = targetScene.scale;
    const toastW = 316;
    const toastH = 54;
    const restX = width - toastW / 2 - 16;
    const restY = 86;

    const container = targetScene.add
      .container(width + toastW / 2 + 24, restY)
      .setScrollFactor(0)
      .setDepth(975)
      .setAlpha(0.95);

    const bg = targetScene.add
      .rectangle(0, 0, toastW, toastH, 0x060e20, 0.92)
      .setStrokeStyle(1.8, ach.accentColor, 0.95);

    const accentStrip = targetScene.add
      .rectangle(-toastW / 2 + 3, 0, 5, toastH - 6, ach.accentColor, 1);

    const iconBadge = targetScene.add
      .circle(-toastW / 2 + 28, 0, 16, 0x0f172a, 1)
      .setStrokeStyle(1.5, ach.accentColor, 0.9);

    const iconTxt = targetScene.add
      .text(-toastW / 2 + 28, 0, ach.icon, { fontSize: '16px' })
      .setOrigin(0.5);

    const eyebrow = targetScene.add
      .text(-toastW / 2 + 54, -12, `LOGRO DESBLOQUEADO  •  ${ach.gameTitle.toUpperCase()}`, {
        fontSize: '8.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: ach.accentHex,
      })
      .setOrigin(0, 0.5);

    const title = targetScene.add
      .text(-toastW / 2 + 54, 4, ach.title, {
        fontSize: '12.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      })
      .setOrigin(0, 0.5);

    const sub = targetScene.add
      .text(-toastW / 2 + 54, 18, ach.description, {
        fontSize: '9px',
        color: '#94a3b8',
      })
      .setOrigin(0, 0.5);

    // Truncate long subtitle cleanly to fit toast card
    if (sub.width > toastW - 68) {
      sub.setText(`${ach.description.slice(0, 42)}…`);
    }

    container.add([bg, accentStrip, iconBadge, iconTxt, eyebrow, title, sub]);

    const finish = () => {
      if (container.active) container.destroy();
      this.isShowingToast = false;
      this.processToastQueue();
    };

    // If scene shuts down mid-toast, release queue cleanly
    const onShutdown = () => {
      this.isShowingToast = false;
      this.processToastQueue();
    };
    targetScene.events.once('shutdown', onShutdown);

    targetScene.tweens.add({
      targets: container,
      x: restX,
      duration: 280,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        if (!targetScene.scene.isActive()) {
          finish();
          return;
        }
        targetScene.time.delayedCall(3200, () => {
          if (!targetScene.scene.isActive() || !container.active) {
            finish();
            return;
          }
          targetScene.tweens.add({
            targets: container,
            x: width + toastW / 2 + 24,
            alpha: 0,
            duration: 260,
            ease: 'Cubic.easeIn',
            onComplete: () => {
              targetScene.events.off('shutdown', onShutdown);
              finish();
            },
          });
        });
      },
    });
  }

  public isUnlocked(id: string): boolean {
    return Boolean(this.unlocked[id]);
  }

  public getUnlockedTimestamp(id: string): number | null {
    return this.unlocked[id] ?? null;
  }

  public getStatValue(statKey: string): number {
    return this.stats[statKey] || 0;
  }

  public getLiveCleanStreakMs(gameId: AchievementGameId): number {
    return this.cleanStreakMs[gameId] || 0;
  }

  public getAllAchievements(): readonly PlatformAchievement[] {
    return PLATFORM_ACHIEVEMENTS;
  }

  public getUnlockedCount(): number {
    return PLATFORM_ACHIEVEMENTS.filter((a) => Boolean(this.unlocked[a.id])).length;
  }

  public getTotalCount(): number {
    return PLATFORM_ACHIEVEMENTS.length;
  }

  public resetAll(): void {
    this.unlocked = {};
    this.stats = {};
    this.cleanStreakMs = {};
    this.save();
  }
}

export const AchievementManager = PlatformAchievementService.getInstance();
