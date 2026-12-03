// =========================================================================
// SHARED MULTIPLAYER RULES REGISTRY & SEEDED DETERMINISTIC PRNG
// Shared cleanly between server.ts (Node 22 TS strip-types) and browser code.
// =========================================================================

export type MpRoomMode = 'coop' | 'versus' | 'score_race';

export type MpWinCondition =
  | 'most_goals'
  | 'knockout'
  | 'highest_score'
  | 'fastest_finish'
  | 'coop_objective';

export interface MpModeRuleSpec {
  label: string;
  shortDesc: string;
  winCondition: MpWinCondition;
  roles: string[];
  objective: string;
  durationSec: number | null;
  scoringSummary: string;
  syncStrategy: string;
}

export interface GameMultiplayerSpec {
  gameId: string;
  tutorialGameId: string;
  sceneKey: string;
  playSceneKey: string;
  title: string;
  minPlayers: number;
  maxPlayers: number;
  defaultMaxPlayers: number;
  supportedModes: MpRoomMode[];
  defaultMode: MpRoomMode;
  modeRules: Partial<Record<MpRoomMode, MpModeRuleSpec>>;
}

export const GAME_MULTIPLAYER_SPECS: GameMultiplayerSpec[] = [
  {
    gameId: 'futbol-pro',
    tutorialGameId: 'futbol_pro',
    sceneKey: 'FutbolProScene',
    playSceneKey: 'FutbolProScene',
    title: 'Fútbol Pro: Liga Mundial',
    minPlayers: 2,
    maxPlayers: 2,
    defaultMaxPlayers: 2,
    supportedModes: ['versus'],
    defaultMode: 'versus',
    modeRules: {
      versus: {
        label: 'Duelo 1v1 en Estadio',
        shortDesc: 'Anfitrión controla Local (izq) y Visitante controla Visitante (der).',
        winCondition: 'most_goals',
        roles: ['Equipo Local (Equipo A)', 'Equipo Visitante (Equipo B)'],
        objective: 'Anotar más goles que tu rival antes del pitido final.',
        durationSec: 180,
        scoringSummary: '1 punto por gol; desempate por puntuación de posesión y tiros.',
        syncStrategy: 'Host autoritativo emite balón y jugadores (~18 Hz); cliente envía inputs y servidor valida goles.',
      },
    },
  },
  {
    gameId: 'guardianes-reino',
    tutorialGameId: 'guardianes_reino',
    sceneKey: 'GuardianesDelReinoScene',
    playSceneKey: 'GuardianesDelReinoScene',
    title: 'Guardianes del Reino',
    minPlayers: 2,
    maxPlayers: 4,
    defaultMaxPlayers: 4,
    supportedModes: ['coop', 'versus'],
    defaultMode: 'coop',
    modeRules: {
      coop: {
        label: 'Asedio Cooperativo',
        shortDesc: 'Héroes en tiempo real capturan campamentos y derrotan al Jefe juntos.',
        winCondition: 'coop_objective',
        roles: ['Guardián del Reino'],
        objective: 'Liberar campamentos y derrotar al Jefe antes de perder la fortaleza.',
        durationSec: null,
        scoringSummary: 'Oro compartido por campamentos + daño sincronizado al Jefe.',
        syncStrategy: 'Mapa con semilla compartida + posición de héroes (~15 Hz) + eventos de campamento y jefe.',
      },
      versus: {
        label: 'Duelo de Puntuación',
        shortDesc: 'Misma misión y semilla: gana quien consiga mayor puntuación táctica.',
        winCondition: 'highest_score',
        roles: ['Comandante Rival'],
        objective: 'Superar a los demás comandantes en eliminaciones, capturas y victoria.',
        durationSec: 240,
        scoringSummary: '55 pts/baja + 250 pts/campamento + 800 pts por victoria.',
        syncStrategy: 'Misión con semilla compartida + posiciones en vivo y marcador en servidor.',
      },
    },
  },
  {
    gameId: 'space-treasure-hunt',
    tutorialGameId: 'space_treasure',
    sceneKey: 'WelcomeScene',
    playSceneKey: 'GameplayScene',
    title: 'Space Treasure Hunt',
    minPlayers: 2,
    maxPlayers: 4,
    defaultMaxPlayers: 4,
    supportedModes: ['coop', 'score_race'],
    defaultMode: 'coop',
    modeRules: {
      coop: {
        label: 'Exploración Cooperativa',
        shortDesc: 'Astronautas recogen Células de Energía, abren compuertas y cruzan el portal.',
        winCondition: 'coop_objective',
        roles: ['Astronauta Explorador'],
        objective: 'Activar todas las Células de Energía del planeta y llegar al portal.',
        durationSec: null,
        scoringSummary: 'Progreso de células y cristales compartidos con estado persistente en sala.',
        syncStrategy: 'Planeta determinista + posiciones (~15 Hz) + estado de células/compuertas en servidor.',
      },
      score_race: {
        label: 'Carrera de Cristales',
        shortDesc: 'Compite por recolectar más cristales y llegar primero al portal.',
        winCondition: 'highest_score',
        roles: ['Explorador Competitivo'],
        objective: 'Sumar la mayor cantidad de cristales y completar el sector antes del tiempo límite.',
        durationSec: 180,
        scoringSummary: 'Cristales + bonificación por completar el planeta.',
        syncStrategy: 'Planeta determinista + posiciones (~15 Hz) + telemetría de puntos al servidor.',
      },
    },
  },
  {
    gameId: 'x-galaga-90s',
    tutorialGameId: 'x_galaga',
    sceneKey: 'XGalagaWelcomeScene',
    playSceneKey: 'XGalagaScene',
    title: 'X-Galaga 90s',
    minPlayers: 2,
    maxPlayers: 4,
    defaultMaxPlayers: 2,
    supportedModes: ['coop', 'score_race'],
    defaultMode: 'coop',
    modeRules: {
      coop: {
        label: 'Escuadrón Galáctico',
        shortDesc: 'Pilotos en formación comparten oleadas sincronizadas y progreso de bajas.',
        winCondition: 'coop_objective',
        roles: ['Piloto Ala-X'],
        objective: 'Sobrevivir y despejar las oleadas alienígenas en escuadrón.',
        durationSec: 240,
        scoringSummary: 'Puntuación de flota combinada y bajas compartidas.',
        syncStrategy: 'Oleadas deterministas por semilla + posición/disparos (~15 Hz) + bajas sincronizadas.',
      },
      score_race: {
        label: 'Ases del Espacio',
        shortDesc: 'Mismas oleadas: gana el piloto con mejor puntería y combo.',
        winCondition: 'highest_score',
        roles: ['Piloto Competitivo'],
        objective: 'Lograr la mayor puntuación galáctica sin perder tus naves.',
        durationSec: 180,
        scoringSummary: 'Puntuación oficial de bajas alienígenas y fase de bonificación.',
        syncStrategy: 'Oleadas deterministas por semilla + naves fantasmas (~15 Hz) + telemetría al servidor.',
      },
    },
  },
  {
    gameId: 'arkanoid-90s',
    tutorialGameId: 'arkanoid',
    sceneKey: 'ArkanoidWelcomeScene',
    playSceneKey: 'ArkanoidScene',
    title: 'Neon Arkanoid 90s',
    minPlayers: 2,
    maxPlayers: 4,
    defaultMaxPlayers: 2,
    supportedModes: ['coop', 'score_race'],
    defaultMode: 'score_race',
    modeRules: {
      score_race: {
        label: 'Duelo de Sectores',
        shortDesc: 'Mismo sector y bloques: combos altos envían bloques blindados al rival.',
        winCondition: 'highest_score',
        roles: ['Piloto Vaus'],
        objective: 'Destruir más bloques y mantener tus bolas vivas para ganar por puntos.',
        durationSec: 180,
        scoringSummary: 'Puntos por ladrillo destruido + bonos de sector y combos.',
        syncStrategy: 'Sector determinista + barra fantasma (~15 Hz) + ataques de ladrillo por combo.',
      },
      coop: {
        label: 'Asalto Cooperativo',
        shortDesc: 'Los ladrillos rotos se sincronizan entre ambos jugadores para despejar el tablero.',
        winCondition: 'coop_objective',
        roles: ['Piloto Cooperativo'],
        objective: 'Limpiar todos los ladrillos destruibles del sector entre todo el equipo.',
        durationSec: 240,
        scoringSummary: 'Ladrillos compartidos en sala y bonificación conjunta al despejar sector.',
        syncStrategy: 'Estado de matriz de ladrillos sincronizado en servidor + barra aliada (~15 Hz).',
      },
    },
  },
  {
    gameId: 'cyber-pac-90s',
    tutorialGameId: 'cyber_pac',
    sceneKey: 'CyberPacWelcomeScene',
    playSceneKey: 'CyberPacScene',
    title: 'Cyber Pac 90s',
    minPlayers: 2,
    maxPlayers: 4,
    defaultMaxPlayers: 4,
    supportedModes: ['score_race', 'coop'],
    defaultMode: 'score_race',
    modeRules: {
      score_race: {
        label: 'Caza en el Laberinto',
        shortDesc: 'Compite en vivo en el mismo laberinto; al comer Super-Energizador ralentizas a los rivales.',
        winCondition: 'highest_score',
        roles: ['Corredor Neón'],
        objective: 'Sumar más puntos comiendo pellets, chips y fantasmas antes que tus rivales.',
        durationSec: 180,
        scoringSummary: 'Pellets (10), chips (100-500) y fantasmas azules (200-1600).',
        syncStrategy: 'Laberinto determinista + posiciones (~15 Hz) + eventos de energizador.',
      },
      coop: {
        label: 'Limpieza Sincronizada',
        shortDesc: 'Todos los pellets comidos desaparecen para todo el equipo para limpiar el laberinto juntos.',
        winCondition: 'coop_objective',
        roles: ['Cazador Aliado'],
        objective: 'Comer el 100% de los pellets del laberinto en equipo.',
        durationSec: 240,
        scoringSummary: 'Progreso global de pellets persistido en la sala del servidor.',
        syncStrategy: 'Pellets compartidos en room.sharedState + posiciones en vivo (~15 Hz).',
      },
    },
  },
  {
    gameId: 'neon-dash-90s',
    tutorialGameId: 'neon_dash',
    sceneKey: 'NeonDashWelcomeScene',
    playSceneKey: 'NeonDashScene',
    title: 'Neon Dash 90s',
    minPlayers: 2,
    maxPlayers: 6,
    defaultMaxPlayers: 4,
    supportedModes: ['score_race', 'versus'],
    defaultMode: 'score_race',
    modeRules: {
      score_race: {
        label: 'Carrera Rítmica en Vivo',
        shortDesc: 'Corre simultáneamente viendo los cubos/naves fantasmas de tus rivales hasta la meta.',
        winCondition: 'fastest_finish',
        roles: ['Corredor Rítmico'],
        objective: 'Cruzar la meta al 100% en el menor tiempo oficial posible.',
        durationSec: 150,
        scoringSummary: 'Clasificación por meta (100% primero / menor finishTimeMs) o % alcanzado.',
        syncStrategy: 'Nivel compartido por semilla + coordenadas del jugador (~15 Hz) + marca de meta en servidor.',
      },
      versus: {
        label: 'Supervivencia Rítmica',
        shortDesc: 'El último corredor que avance más sin estrellarse o llegue antes a la meta gana.',
        winCondition: 'highest_score',
        roles: ['Corredor'],
        objective: 'Llegar lo más lejos posible recogiendo estrellas y manteniendo el ritmo.',
        durationSec: 150,
        scoringSummary: 'Progreso % + estrellas doradas acumuladas.',
        syncStrategy: 'Nivel compartido + fantasmas en tiempo real (~15 Hz) + telemetría de progreso.',
      },
    },
  },
  {
    gameId: 'road-fighter-90s',
    tutorialGameId: 'road_fighter',
    sceneKey: 'RoadFighterWelcomeScene',
    playSceneKey: 'RoadFighterScene',
    title: 'Reto Vial Cuba',
    minPlayers: 2,
    maxPlayers: 4,
    defaultMaxPlayers: 4,
    supportedModes: ['score_race', 'versus'],
    defaultMode: 'score_race',
    modeRules: {
      score_race: {
        label: 'Gran Premio Costero',
        shortDesc: 'Mismo sector y tráfico determinista con autos rivales en vivo y tabla de meta.',
        winCondition: 'fastest_finish',
        roles: ['Piloto Carretera'],
        objective: 'Completar el tramo antes que los demás sin quedarte sin combustible.',
        durationSec: 180,
        scoringSummary: 'Tiempo oficial en meta (ms) y distancia recorrida.',
        syncStrategy: 'Tráfico determinista por semilla + posición lateral/progreso (~15 Hz).',
      },
      versus: {
        label: 'Duelo de Velocidad',
        shortDesc: 'Acumula la mayor puntuación de adelantamientos y meta.',
        winCondition: 'highest_score',
        roles: ['Piloto'],
        objective: 'Superar el tráfico con nitros y mantener la máxima puntuación.',
        durationSec: 180,
        scoringSummary: 'Puntos por velocidad, tanques de combustible y llegada a meta.',
        syncStrategy: 'Tráfico determinista + vehículos rivales renderizados (~15 Hz).',
      },
    },
  },
  {
    gameId: 'stickman-duelist',
    tutorialGameId: 'stickman_duelist',
    sceneKey: 'StickmanDuelistWelcomeScene',
    playSceneKey: 'StickmanDuelistScene',
    title: 'Stickman Duelist',
    minPlayers: 2,
    maxPlayers: 2,
    defaultMaxPlayers: 2,
    supportedModes: ['versus'],
    defaultMode: 'versus',
    modeRules: {
      versus: {
        label: 'Duelo Arena al Mejor de 3',
        shortDesc: 'Combate físico 1v1 en arena con armas aleatorias por semilla y parries en vivo.',
        winCondition: 'knockout',
        roles: ['Combatiente J1 (Anfitrión)', 'Combatiente J2 (Invitado)'],
        objective: 'Ganar 2 rondas derrotando al oponente o enviándolo fuera de la arena.',
        durationSec: 180,
        scoringSummary: 'Victorias por ronda (K.O.) validadas por el servidor.',
        syncStrategy: 'Host simula física ragdoll (~18 Hz) hacia invitado; invitado envía controles en tiempo real.',
      },
    },
  },
  {
    gameId: 'neon-parkour',
    tutorialGameId: 'neon_parkour',
    sceneKey: 'ParkourWelcomeScene',
    playSceneKey: 'ParkourScene',
    title: 'Neon Parkour',
    minPlayers: 2,
    maxPlayers: 6,
    defaultMaxPlayers: 4,
    supportedModes: ['score_race'],
    defaultMode: 'score_race',
    modeRules: {
      score_race: {
        label: 'Speedrun por Azoteas',
        shortDesc: 'Todos corren el mismo circuito con corredores fantasmas visibles en vivo.',
        winCondition: 'fastest_finish',
        roles: ['Runner Neón'],
        objective: 'Cruzar la meta final en el menor tiempo posible acumulando gemas.',
        durationSec: 180,
        scoringSummary: 'Ganador por menor tiempo en meta (finishTimeMs), desempate por puntuación y gemas.',
        syncStrategy: 'Circuito determinista + coordenadas (~15 Hz) + tiempo de llegada validado en servidor.',
      },
    },
  },
  {
    gameId: 'core-defense',
    tutorialGameId: 'core_defense',
    sceneKey: 'CoreDefenseWelcomeScene',
    playSceneKey: 'CoreDefenseScene',
    title: 'Core Defense',
    minPlayers: 2,
    maxPlayers: 4,
    defaultMaxPlayers: 2,
    supportedModes: ['coop', 'versus'],
    defaultMode: 'coop',
    modeRules: {
      coop: {
        label: 'Defensa Orbital Conjunta',
        shortDesc: 'Torretas, habilidades EMP/Bomba y oleadas compartidas para proteger el Núcleo.',
        winCondition: 'coop_objective',
        roles: ['Ingeniero Orbital'],
        objective: 'Resistir todas las oleadas hasta completar la defensa sin que caiga el Núcleo.',
        durationSec: null,
        scoringSummary: 'Supervivencia cooperativa del Núcleo + drones destruidos.',
        syncStrategy: 'Construcción/mejora de torretas y habilidades sincronizadas vía eventos con eventId.',
      },
      versus: {
        label: 'Presión de Oleadas',
        shortDesc: 'Al limpiar oleadas sin daño envías drones extra al rival.',
        winCondition: 'highest_score',
        roles: ['Comandante de Bastión'],
        objective: 'Sobrevivir con mayor puntuación que los rivales mientras envías oleadas de presión.',
        durationSec: 240,
        scoringSummary: 'Puntos por bajas + bonos de oleada limpia.',
        syncStrategy: 'Eventos de presión entre defensores + telemetría de integridad y bajas.',
      },
    },
  },
  {
    gameId: 'bubble-shooter',
    tutorialGameId: 'bubble_shooter',
    sceneKey: 'BubbleShooterWelcomeScene',
    playSceneKey: 'BubbleShooterScene',
    title: 'Prism Pop: Bubble Shooter',
    minPlayers: 2,
    maxPlayers: 4,
    defaultMaxPlayers: 2,
    supportedModes: ['versus', 'score_race'],
    defaultMode: 'versus',
    modeRules: {
      versus: {
        label: 'Duelo de Combos',
        shortDesc: 'Avalanchas de 5+ burbujas envían filas de presión a los tableros rivales.',
        winCondition: 'highest_score',
        roles: ['Artillero Prismático'],
        objective: 'Resistir más tiempo que tu rival y sumar más puntos con avalanchas.',
        durationSec: 180,
        scoringSummary: 'Puntos por explosión/avalancha + ataques de presión recibidos/enviados.',
        syncStrategy: 'Secuencia de color por semilla + eventos de avalancha garantizados.',
      },
      score_race: {
        label: 'Carrera de Puntos Prism',
        shortDesc: 'Mismo patrón y secuencia de orbes: gana la puntuación más alta en 3 minutos.',
        winCondition: 'highest_score',
        roles: ['Artillero'],
        objective: 'Superar la puntuación máxima antes de que termine el tiempo.',
        durationSec: 180,
        scoringSummary: 'Puntuación neta oficial sin envío de filas de penalización.',
        syncStrategy: 'Secuencia determinista de orbes + marcador sincronizado en servidor.',
      },
    },
  },
  {
    gameId: 'voxel-craft',
    tutorialGameId: 'voxel_craft',
    sceneKey: 'VoxelCraftWelcomeScene',
    playSceneKey: 'VoxelCraftScene',
    title: 'Voxel Craft 3D',
    minPlayers: 2,
    maxPlayers: 6,
    defaultMaxPlayers: 4,
    supportedModes: ['coop', 'score_race'],
    defaultMode: 'coop',
    modeRules: {
      coop: {
        label: 'Construcción & Minería 3D',
        shortDesc: 'Explora el mismo mundo 3D con bloques compartidos y avatares en vivo.',
        winCondition: 'highest_score',
        roles: ['Minero Constructor'],
        objective: 'Minar menas, explorar cavernas y construir en equipo dentro del mundo compartido.',
        durationSec: null,
        scoringSummary: 'Bloques minados, menas raras y progreso de herramientas.',
        syncStrategy: 'Terreno por semilla compartida + deltas de bloques en servidor + poses 3D (~15 Hz).',
      },
      score_race: {
        label: 'Fiebre del Diamante',
        shortDesc: 'Compite por encontrar diamantes y oro en 4 minutos.',
        winCondition: 'highest_score',
        roles: ['Buscador 3D'],
        objective: 'Conseguir la puntuación minera más alta antes del cierre del cronómetro.',
        durationSec: 240,
        scoringSummary: 'Puntos por carbón, hierro, oro y diamante extraídos.',
        syncStrategy: 'Semilla compartida + deltas persistentes + poses 3D en vivo.',
      },
    },
  },
  {
    gameId: 'world-conqueror',
    tutorialGameId: 'world_conqueror',
    sceneKey: 'WorldConquerorScene',
    playSceneKey: 'WorldConquerorScene',
    title: 'World Conqueror: Iron Front',
    minPlayers: 2,
    maxPlayers: 4,
    defaultMaxPlayers: 4,
    supportedModes: ['score_race', 'versus'],
    defaultMode: 'score_race',
    modeRules: {
      score_race: {
        label: 'Carrera Estratégica por Puntos',
        shortDesc: 'Misma campaña histórica y semilla: compite por conquistas y eficiencia de turnos.',
        winCondition: 'highest_score',
        roles: ['Mariscal de Campo'],
        objective: 'Capturar más ciudades objetivo y destruir fuerzas hostiles en menos turnos.',
        durationSec: 300,
        scoringSummary: '200 pts/ciudad + 50 pts/unidad eliminada + 1,000 pts por victoria de campaña.',
        syncStrategy: 'Campaña sincronizada por semilla + eventos de captura/turno al servidor.',
      },
      versus: {
        label: 'Conquista Total Rival',
        shortDesc: 'Duelo de alta intensidad con notificación de capturas e hitos en tiempo real.',
        winCondition: 'highest_score',
        roles: ['Comandante Rival'],
        objective: 'Alcanzar la victoria estratégica o mayor puntuación militar en 6 minutos.',
        durationSec: 360,
        scoringSummary: 'Ciudades controladas, bajas infligidas y victoria de campaña.',
        syncStrategy: 'Campaña sincronizada + feed de batallas y capturas en vivo.',
      },
    },
  },
];

export function getGameMultiplayerSpec(idOrScene: string): GameMultiplayerSpec {
  const raw = (idOrScene || '').trim();
  const normalized = raw.toLowerCase().replace(/_/g, '-');
  const exact = GAME_MULTIPLAYER_SPECS.find(
    (s) =>
      s.gameId === raw ||
      s.gameId === normalized ||
      s.tutorialGameId === raw ||
      s.sceneKey === raw ||
      s.playSceneKey === raw
  );
  if (exact) return exact;
  return GAME_MULTIPLAYER_SPECS[0];
}

export function getModeRuleSpec(spec: GameMultiplayerSpec, mode: MpRoomMode): MpModeRuleSpec {
  const direct = spec.modeRules[mode];
  if (direct) return direct;
  const fallbackMode = spec.supportedModes[0] ?? 'versus';
  return (
    spec.modeRules[fallbackMode] ?? {
      label: 'Partida Online',
      shortDesc: 'Compite o coopera en tiempo real con reglas de sala.',
      winCondition: 'highest_score',
      roles: ['Jugador'],
      objective: 'Alcanza la mayor puntuación de la partida.',
      durationSec: 180,
      scoringSummary: 'Puntuación estándar en vivo.',
      syncStrategy: 'Telemetría y acciones validadas por servidor.',
    }
  );
}

/** Deterministic PRNG (Mulberry32) shared across clients in the same matchSeed room */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function deriveSubSeed(roomSeed: number, salt: number): number {
  let h = (roomSeed ^ Math.imul(salt | 0, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0 || 1;
}
