import Phaser from 'phaser';
import { SoundSystem } from './SoundSystem';

export type TutorialGameId =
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
  | 'guardianes_reino'
  | 'futbol_pro';

export interface TutorialControlStep {
  keys: string;
  action: string;
  detail: string;
  accentColor: number;
  accentHex: string;
}

export interface GameTutorialDefinition {
  gameId: TutorialGameId;
  gameTitle: string;
  levelOneTitle: string;
  accentColor: number;
  accentHex: string;
  summary: string;
  goalText: string;
  quickBarText: string;
  controls: TutorialControlStep[];
}

const STORAGE_KEY = 'vision_therapy_tutorial_mode_v1';

export const GAME_TUTORIAL_DEFS: Record<TutorialGameId, GameTutorialDefinition> = {
  space_treasure: {
    gameId: 'space_treasure',
    gameTitle: 'SPACE TREASURE HUNT',
    levelOneTitle: 'Nivel 1: Valle Estelar',
    accentColor: 0xf59e0b,
    accentHex: '#fbbf24',
    summary: 'Explora el planeta, recolecta cristales dicópticos y activa el portal dimensional.',
    goalText: '🎯 OBJETIVO NIVEL 1: Reúne las celdas de energía y cristales para desbloquear el portal.',
    quickBarText: '[A/D o Clic] Mover  •  [W/▲] Saltar  •  [ESPACIO/F] Láser  •  [E] Interactuar  •  [H] Ver Tutorial',
    controls: [
      {
        keys: 'A / D  o  CLIC',
        action: 'Mover Explorador',
        detail: 'Desplázate con las teclas laterales o haz clic directo sobre el terreno.',
        accentColor: 0x38bdf8,
        accentHex: '#38bdf8',
      },
      {
        keys: 'W  /  FLECHA ▲',
        action: 'Propulsor de Salto',
        detail: 'Salta hacia plataformas elevadas y esquiva criaturas hostiles.',
        accentColor: 0x34d399,
        accentHex: '#34d399',
      },
      {
        keys: 'ESPACIO  /  F',
        action: 'Disparo Láser',
        detail: 'Dispara proyectiles de energía. Evita sobrecargar el termómetro del arma.',
        accentColor: 0xf43f5e,
        accentHex: '#fb7185',
      },
      {
        keys: 'TECLA E  /  CLIC',
        action: 'Interactuar y Recoger',
        detail: 'Habla con aliados y activa consolas o cristales cercanos.',
        accentColor: 0xfbbf24,
        accentHex: '#fde047',
      },
    ],
  },
  x_galaga: {
    gameId: 'x_galaga',
    gameTitle: 'X-GALAGA 90s: RETRO DEFENDER',
    levelOneTitle: 'Fase 1: Escuadrón de Vanguardia',
    accentColor: 0x38bdf8,
    accentHex: '#38bdf8',
    summary: 'Defiende la galaxia derribando las formaciones en picada con fuego láser.',
    goalText: '🎯 OBJETIVO FASE 1: Elimina toda la formación alienígena y atrapa cápsulas de poder.',
    quickBarText: '[A/D o Ratón] Mover Nave  •  [ESPACIO/Clic] Disparar  •  [B] Bomba EMP  •  [H] Ver Tutorial',
    controls: [
      {
        keys: 'A / D  o  RATÓN',
        action: 'Maniobrar Caza',
        detail: 'Desplaza tu nave horizontalmente para esquivar torpedos y ataques en picada.',
        accentColor: 0x38bdf8,
        accentHex: '#38bdf8',
      },
      {
        keys: 'ESPACIO  /  CLIC',
        action: 'Cañones Láser',
        detail: 'Mantén o pulsa para disparar ráfagas continuas contra la flota.',
        accentColor: 0xfbbf24,
        accentHex: '#fde047',
      },
      {
        keys: 'TECLA B  /  BOTÓN EMP',
        action: 'Bomba Electromagnética',
        detail: 'Limpia los proyectiles enemigos en pantalla e inflige daño masivo.',
        accentColor: 0xf43f5e,
        accentHex: '#fb7185',
      },
      {
        keys: 'CÁPSULAS 2X / 🛡️',
        action: 'Mejoras de Combate',
        detail: 'Atrapa cápsulas que caen para activar Doble Caza, Escudo o Hiper-Ráfaga.',
        accentColor: 0x34d399,
        accentHex: '#34d399',
      },
    ],
  },
  arkanoid: {
    gameId: 'arkanoid',
    gameTitle: 'NEON ARKANOID 90s',
    levelOneTitle: 'Sector 1: Prisma Cuántico',
    accentColor: 0xf43f5e,
    accentHex: '#fb7185',
    summary: 'Controla el rebote de la bola de plasma con la nave VAUS y destruye la matriz.',
    goalText: '🎯 OBJETIVO SECTOR 1: Destruye todos los ladrillos de colores sin perder la bola.',
    quickBarText: '[A/D o Ratón] Mover Paddle  •  [ESPACIO/Clic] Lanzar Bola / Láser  •  [H] Ver Tutorial',
    controls: [
      {
        keys: 'A / D  o  RATÓN',
        action: 'Mover Nave VAUS',
        detail: 'Desliza el paddle horizontalmente para interceptar la bola de plasma.',
        accentColor: 0x38bdf8,
        accentHex: '#38bdf8',
      },
      {
        keys: 'ESPACIO  /  CLIC',
        action: 'Lanzar Bola y Láser',
        detail: 'Suelta la bola al iniciar o dispara cuando tengas el poder Láser activo.',
        accentColor: 0xf43f5e,
        accentHex: '#fb7185',
      },
      {
        keys: 'BORDES DEL PADDLE',
        action: 'Control de Ángulo',
        detail: 'Golpea con los extremos del paddle para dirigir el rebote hacia zonas difíciles.',
        accentColor: 0xfbbf24,
        accentHex: '#fde047',
      },
      {
        keys: 'CÁPSULAS POWER-UP',
        action: 'Multi-Bola y Escudo',
        detail: 'Recoge cápsulas para dividir la bola en 3x, agrandar el paddle o activar escudo.',
        accentColor: 0x34d399,
        accentHex: '#34d399',
      },
    ],
  },
  cyber_pac: {
    gameId: 'cyber_pac',
    gameTitle: 'CYBER PAC 90s: NEON MAZE',
    levelOneTitle: 'Sector 1: Circuito Neural Alfa',
    accentColor: 0xeab308,
    accentHex: '#fde047',
    summary: 'Recorre el laberinto cibernético recolectando datos mientras esquivas a los 4 fantasmas.',
    goalText: '🎯 OBJETIVO SECTOR 1: Come todos los puntos del laberinto usando los Super-Energizadores.',
    quickBarText: '[WASD / Flechas] Mover y Girar  •  [Esquinas] Super-Energizador  •  [H] Ver Tutorial',
    controls: [
      {
        keys: 'W A S D  /  FLECHAS',
        action: 'Guiar a Pac-Hero',
        detail: 'Cambia de dirección en cualquier momento; el giro se ejecutará en la próxima esquina.',
        accentColor: 0xfbbf24,
        accentHex: '#fde047',
      },
      {
        keys: 'ORBES GRANDES',
        action: 'Super-Energizadores',
        detail: 'Cómelos en las 4 esquinas para volver vulnerables (azules) a los fantasmas.',
        accentColor: 0x38bdf8,
        accentHex: '#38bdf8',
      },
      {
        keys: 'TÚNELES LATERALES',
        action: 'Teletransporte Cuántico',
        detail: 'Cruza los pasillos de los extremos izquierdo y derecho para escapar rápido.',
        accentColor: 0xc084fc,
        accentHex: '#c084fc',
      },
      {
        keys: 'NODO CENTRAL',
        action: 'Bonus de Datos',
        detail: 'Atrapa el chip brillante que aparece en el centro para ganar puntos extra.',
        accentColor: 0x34d399,
        accentHex: '#34d399',
      },
    ],
  },
  neon_dash: {
    gameId: 'neon_dash',
    gameTitle: 'NEON DASH 90s: RHYTHM JUMP',
    levelOneTitle: 'Nivel 1: Stereo Cyber',
    accentColor: 0x38bdf8,
    accentHex: '#38bdf8',
    summary: 'Salta y vuela al ritmo superando pinchos, portales gravitacionales y anillos de impulso.',
    goalText: '🎯 OBJETIVO NIVEL 1: Llega al 100% del recorrido sincronizando tus saltos y vuelos.',
    quickBarText: '[ESPACIO / W / ▲ / Clic] Saltar / Volar / Usar Orbes  •  [P] Pausa  •  [H] Ver Tutorial',
    controls: [
      {
        keys: 'ESPACIO / W / ▲ / CLIC',
        action: 'Salto Acrobático (Cubo)',
        detail: 'Pulsa para saltar sobre pinchos. Mantén presionado para encadenar saltos seguidos.',
        accentColor: 0x38bdf8,
        accentHex: '#38bdf8',
      },
      {
        keys: 'MANTENER PULSADO',
        action: 'Vuelo en Nave y Wave',
        detail: 'Al cruzar un portal de Nave o Wave, mantén pulsado para subir y suelta para bajar.',
        accentColor: 0xe879f9,
        accentHex: '#e879f9',
      },
      {
        keys: 'PULSAR EN ANILLOS',
        action: 'Orbes de Salto y Dash',
        detail: 'Presiona salto justo cuando toques un orbe circular en el aire para impulsarte.',
        accentColor: 0xfbbf24,
        accentHex: '#fde047',
      },
      {
        keys: 'TECLA P  /  ESC',
        action: 'Pausa y Reinicio',
        detail: 'Pausa la partida en cualquier instante o cambia de nivel desde el menú.',
        accentColor: 0x34d399,
        accentHex: '#34d399',
      },
    ],
  },
  road_fighter: {
    gameId: 'road_fighter',
    gameTitle: 'RETO VIAL CUBA: ROAD FIGHTER 90s',
    levelOneTitle: 'Sector 1: Malecón de La Habana',
    accentColor: 0x10b981,
    accentHex: '#34d399',
    summary: 'Conduce a toda velocidad por el Malecón esquivando el tráfico y cuidando tu combustible.',
    goalText: '🎯 OBJETIVO SECTOR 1: Completa los 6 km del sector sin quedarte sin gasolina.',
    quickBarText: '[A/D o ◄/►] Cambiar Carril  •  [W/▲] Acelerar  •  [ESPACIO] Turbo Nitro  •  [H] Ver Tutorial',
    controls: [
      {
        keys: 'A / D  o  ◄ / ►',
        action: 'Cambiar de Carril',
        detail: 'Esquiva los almendrones clásicos, camiones y manchas de aceite en el asfalto.',
        accentColor: 0x38bdf8,
        accentHex: '#38bdf8',
      },
      {
        keys: 'W  /  FLECHA ▲',
        action: 'Acelerador Principal',
        detail: 'Mantén presionado para alcanzar la velocidad crucero en la autopista.',
        accentColor: 0x34d399,
        accentHex: '#34d399',
      },
      {
        keys: 'BARRA ESPACIADORA',
        action: '⚡ Turbo Nitro (N2O)',
        detail: 'Activa propulsión extrema. Recarga tu tanque pasando sobre botellas azules N2O.',
        accentColor: 0xfbbf24,
        accentHex: '#fde047',
      },
      {
        keys: 'BIDONES ROJOS ⛽',
        action: 'Recargar Gasolina',
        detail: 'Pasa sobre los bidones de combustible para no detenerte antes de la meta.',
        accentColor: 0xf43f5e,
        accentHex: '#fb7185',
      },
    ],
  },
  stickman_duelist: {
    gameId: 'stickman_duelist',
    gameTitle: 'STICKMAN DUELIST: RAGDOLL ARENA',
    levelOneTitle: 'Asalto 1: Combate de Arena',
    accentColor: 0xf97316,
    accentHex: '#fb923c',
    summary: 'Domina la física ragdoll, bloquea golpes con chispas (Parry) y desata tu ataque especial.',
    goalText: '🎯 OBJETIVO ASALTO 1: Vacía la barra de salud del rival o lánzalo fuera de la arena.',
    quickBarText: '[A/D + W] Mover y Saltar  •  [F/Clic] Atacar  •  [ESPACIO/E] Especial  •  [H] Ver Tutorial',
    controls: [
      {
        keys: 'A / D  +  W (Salto)',
        action: 'Movimiento Acrobático',
        detail: 'Muévete y salta por las plataformas (En 2J, el Jugador 2 usa las FLECHAS).',
        accentColor: 0x38bdf8,
        accentHex: '#38bdf8',
      },
      {
        keys: 'TECLA F  /  CLIC IZQ',
        action: 'Ataque con Arma',
        detail: 'Blande tu arma o dispara proyectiles (Con Pistola: 3 balas y 1s de recarga).',
        accentColor: 0xf97316,
        accentHex: '#fb923c',
      },
      {
        keys: 'ESPACIO / E / CLIC DER',
        action: 'Habilidad Especial ⚡',
        detail: 'Cuando tu barra amarilla llegue al 100%, ejecuta el súper ataque de tu arma.',
        accentColor: 0xfbbf24,
        accentHex: '#fde047',
      },
      {
        keys: 'CHOQUE DE ARMAS',
        action: 'Parry Defensivo',
        detail: 'Ataca al mismo tiempo que el rival para chocar armas y repeler el golpe.',
        accentColor: 0x34d399,
        accentHex: '#34d399',
      },
    ],
  },
  neon_parkour: {
    gameId: 'neon_parkour',
    gameTitle: 'NEON PARKOUR: ROOFTOP RUSH',
    levelOneTitle: 'Circuito 1: Azotea Neón',
    accentColor: 0x38bdf8,
    accentHex: '#38bdf8',
    summary: 'Corre por las azoteas, rebota entre muros verticales y deslízate bajo barreras láser.',
    goalText: '🎯 OBJETIVO CIRCUITO 1: Llega al portal de meta encadenando saltos, deslizamientos y dash.',
    quickBarText: '[A/D] Correr  •  [W/ESP] Saltar / Wall-Jump  •  [S/▼] Deslizar  •  [SHIFT/E] Dash  •  [H] Tutorial',
    controls: [
      {
        keys: 'A / D  o  ◄ / ►',
        action: 'Correr y Wall-Slide',
        detail: 'Corre a máxima velocidad y mantén hacia un muro en el aire para deslizarte por él.',
        accentColor: 0x38bdf8,
        accentHex: '#38bdf8',
      },
      {
        keys: 'W / ▲ / ESPACIO',
        action: 'Salto, Doble Salto y Wall-Jump',
        detail: 'Salta precipicios, haz voltereta en el aire o rebota de pared a pared.',
        accentColor: 0x34d399,
        accentHex: '#34d399',
      },
      {
        keys: 'S  /  FLECHA ▼',
        action: 'Deslizamiento Bajo',
        detail: 'Agáchate en carrera para pasar intacto bajo las barreras holográficas rojas (!).',
        accentColor: 0xfbbf24,
        accentHex: '#fde047',
      },
      {
        keys: 'SHIFT / E  •  [R]',
        action: 'Dash Aéreo y Checkpoint',
        detail: 'Impúlsate en el aire con SHIFT/E y usa [R] si deseas volver al último checkpoint.',
        accentColor: 0xc084fc,
        accentHex: '#c084fc',
      },
    ],
  },
  core_defense: {
    gameId: 'core_defense',
    gameTitle: 'CORE DEFENSE: NEON BASTION',
    levelOneTitle: 'Oleada 1: Perímetro Orbital',
    accentColor: 0x22d3ee,
    accentHex: '#22d3ee',
    summary: 'Construye torretas alrededor del Núcleo Central e intercepta los drones rojos antes de que rompan el reactor.',
    goalText: '🎯 OBJETIVO OLEADA 1: Selecciona una torreta izquierda y haz clic en un nodo circular libre para defender el núcleo.',
    quickBarText: '[1-5 / Clic] Elegir Torreta  •  [Clic en Nodo] Construir/Mejorar  •  [Q] Bomba  •  [W] EMP  •  [E] Escudo  •  [H] Guía',
    controls: [
      {
        keys: 'TECLAS 1 - 5  o  CLIC',
        action: 'Seleccionar Torreta',
        detail: 'Elige Láser, Cañón, Eléctrica, Misil o Hielo en el panel izquierdo según tu energía (⚡).',
        accentColor: 0xec4899,
        accentHex: '#f472b6',
      },
      {
        keys: 'CLIC EN NODOS',
        action: 'Construir y Mejorar',
        detail: 'Haz clic en un pedestal libre para instalar la torreta o en una ya construida para subirla de nivel.',
        accentColor: 0x38bdf8,
        accentHex: '#38bdf8',
      },
      {
        keys: 'TECLAS Q / W / E',
        action: 'Habilidades Tácticas',
        detail: '[Q] Bomba Orbital en área, [W] Pulso EMP aturdidor y [E] Escudo protector del Núcleo.',
        accentColor: 0xfbbf24,
        accentHex: '#fde047',
      },
      {
        keys: 'ESPACIO  •  [P]',
        action: 'Adelantar Oleada y Pausa',
        detail: 'Usa [ESPACIO] para llamar la siguiente oleada antes y ganar energía extra, o [P] para pausar.',
        accentColor: 0x34d399,
        accentHex: '#34d399',
      },
    ],
  },
  bubble_shooter: {
    gameId: 'bubble_shooter',
    gameTitle: 'PRISM POP: BUBBLE SHOOTER',
    levelOneTitle: 'Sector 1: Prisma Inicial',
    accentColor: 0xf472b6,
    accentHex: '#f472b6',
    summary: 'Apunta con el cañón láser, aprovecha rebotes en las paredes y une 3 o más burbujas iguales.',
    goalText: '🎯 OBJETIVO SECTOR 1: Limpia todo el tablero de burbujas haciendo combos y avalanchas.',
    quickBarText: '[Ratón o A/D] Apuntar  •  [Clic / ESPACIO] Disparar  •  [Q / Clic Der] Cambiar Color  •  [H] Guía',
    controls: [
      {
        keys: 'RATÓN  o  A / D',
        action: 'Apuntar Cañón',
        detail: 'Mueve el cursor por la arena para trazar la línea láser de disparo y rebote.',
        accentColor: 0x38bdf8,
        accentHex: '#38bdf8',
      },
      {
        keys: 'CLIC IZQ  /  ESPACIO',
        action: 'Disparar Burbuja',
        detail: 'Lanza la burbuja activa hacia grupos de 2 o más burbujas del mismo color.',
        accentColor: 0xf43f5e,
        accentHex: '#fb7185',
      },
      {
        keys: 'TECLA Q  /  CLIC DER',
        action: 'Intercambiar Color',
        detail: 'Alterna entre la burbuja cargada en el cañón y la siguiente en reserva.',
        accentColor: 0xfbbf24,
        accentHex: '#fde047',
      },
      {
        keys: 'REBOTES Y PODERES',
        action: 'Avalanchas y Bombas',
        detail: 'Si cortas la base superior de un grupo, todas las burbujas colgantes caerán al instante.',
        accentColor: 0x34d399,
        accentHex: '#34d399',
      },
    ],
  },
  voxel_craft: {
    gameId: 'voxel_craft',
    gameTitle: 'VOXEL CRAFT: BLOCK WORLD',
    levelOneTitle: 'Día 1: Pradera Esmeralda',
    accentColor: 0x22c55e,
    accentHex: '#4ade80',
    summary: 'Explora un mundo de bloques, mina recursos minerales, fabrica herramientas y construye tu refugio.',
    goalText: '🎯 OBJETIVO DÍA 1: Mina madera y piedra, coloca bloques y abre la mesa de crafteo [C] para mejorar tu pico.',
    quickBarText: '[Flechas ↑↓←→] Mover  •  [WASD] Cámara  •  [Espacio] Saltar  •  [Clic Izq] Minar  •  [Clic Der] Colocar  •  [F5/V] 3P/1P',
    controls: [
      {
        keys: 'FLECHAS (↑ ↓ ← →) + ESP',
        action: 'Moverse y Saltar',
        detail: 'Avanza, retrocede y desplázate lateralmente (Shift agacharse/bajar, Ctrl correr, Espacio saltar/volar).',
        accentColor: 0x38bdf8,
        accentHex: '#38bdf8',
      },
      {
        keys: 'W / A / S / D  •  F5 / V',
        action: 'Controlar la Cámara 3D',
        detail: 'Mira arriba/abajo (W/S), gira a izquierda/derecha (A/D) y cambia 1ª/3ª persona con F5 o V.',
        accentColor: 0xc084fc,
        accentHex: '#c084fc',
      },
      {
        keys: 'CLIC IZQ (MANTENER)',
        action: 'Minar y Combatir',
        detail: 'Rompe bloques de tierra, piedra o menas brillantes y repele Slimes o Creepers.',
        accentColor: 0x22c55e,
        accentHex: '#4ade80',
      },
      {
        keys: 'CLIC DER  •  [1-8]  •  [C]',
        action: 'Inventario Rápido y Crafteo',
        detail: 'Elige Tierra, Piedra, Madera, Cristal u otro bloque [1-8 / Rueda], coloca con Clic Der y craftea con [C].',
        accentColor: 0xfbbf24,
        accentHex: '#fde047',
      },
    ],
  },
  world_conqueror: {
    gameId: 'world_conqueror',
    gameTitle: 'WORLD CONQUEROR: IRON FRONT',
    levelOneTitle: 'Campaña 1939: Frente Occidental',
    accentColor: 0xf59e0b,
    accentHex: '#fbbf24',
    summary: 'Dirige ejércitos terrestres, flotas, aviación y generales en batallas hexagonales por turnos.',
    goalText: '🎯 OBJETIVO: Captura todas las ciudades marcadas con estrella dorada (★) antes de agotar los turnos.',
    quickBarText: '[Clic Unidad] Mover/Atacar  •  [Clic Ciudad] Reclutar/Aviación  •  [Arrastrar/Rueda] Mapa  •  [Fin Turno] IA',
    controls: [
      {
        keys: 'CLIC EN UNIDAD',
        action: 'Mover y Atacar',
        detail: 'Selecciona tus tropas: verde indica casillas alcanzables y rojo indica objetivos de ataque.',
        accentColor: 0x38bdf8,
        accentHex: '#38bdf8',
      },
      {
        keys: 'CLIC EN CIUDAD',
        action: 'Reclutar y Aviación',
        detail: 'Crea infantería, tanques, artillería, barcos en puertos (⚓) o ataques aéreos en aeródromos (✈).',
        accentColor: 0x34d399,
        accentHex: '#34d399',
      },
      {
        keys: 'BLITZKRIEG Y GENERALES',
        action: 'Ventaja Táctica',
        detail: 'Los tanques atacan de nuevo al destruir un enemigo y los Generales mejoran daño, HP y alcance.',
        accentColor: 0xfbbf24,
        accentHex: '#fde047',
      },
      {
        keys: 'ARRASTRAR / RUEDA',
        action: 'Cámara Estratégica',
        detail: 'Arrastra el mapa hexagonal para explorar el frente y usa la rueda del ratón para hacer zoom.',
        accentColor: 0xc084fc,
        accentHex: '#c084fc',
      },
    ],
  },
  guardianes_reino: {
    gameId: 'guardianes_reino',
    gameTitle: 'GUARDIANES DEL REINO: LA ÚLTIMA FORTALEZA',
    levelOneTitle: 'Reino Esmeralda: Puertas de la Fortaleza',
    accentColor: 0xf59e0b,
    accentHex: '#fbbf24',
    summary: 'Controla a tu héroe en tiempo real, comanda escuadrones, explora rutas, captura campamentos y derrota jefes.',
    goalText: '🎯 OBJETIVO: Captura campamentos enemigos, rescata aldeanos, abre cofres ocultos y derrota al Jefe de la misión.',
    quickBarText: '[WASD/Flechas] Mover  •  [Clic/Espacio] Atacar  •  [1/2/3] Habilidades  •  [R/T/Y] Reclutar  •  [Q/F/G] Escuadrón',
    controls: [
      {
        keys: 'W A S D  /  FLECHAS',
        action: 'Control del Héroe',
        detail: 'Explora caminos, cruza puentes sobre ríos, abre cofres ocultos y recoge monedas y equipo.',
        accentColor: 0x34d399,
        accentHex: '#34d399',
      },
      {
        keys: 'CLIC IZQ  /  ESPACIO',
        action: 'Ataque Principal',
        detail: 'Combate cuerpo a cuerpo, disparos de arco o conjuros arcanos dirigidos hacia el cursor.',
        accentColor: 0xfbbf24,
        accentHex: '#fde047',
      },
      {
        keys: 'TECLAS 1 / 2 / 3',
        action: 'Habilidades Especiales',
        detail: 'Desata los 3 poderes únicos de tu clase: torbellinos, lluvia de flechas, meteoros, curación o invocaciones.',
        accentColor: 0xc084fc,
        accentHex: '#c084fc',
      },
      {
        keys: 'R / T / Y  •  Q / F / G',
        action: 'Gestión de Escuadrón',
        detail: 'Recluta soldados con R/T/Y y ordénales Seguir [Q], Atacar [F] o Defender con estandarte [G / Clic Der].',
        accentColor: 0x38bdf8,
        accentHex: '#38bdf8',
      },
    ],
  },
  futbol_pro: {
    gameId: 'futbol_pro',
    gameTitle: 'FÚTBOL PRO: LIGA MUNDIAL',
    levelOneTitle: 'Estadio 2.5D • Carrera y Manager',
    accentColor: 0x22c55e,
    accentHex: '#4ade80',
    summary: 'Disputa partidos en vista de transmisión, crea tu estrella en Modo Carrera o dirige un club en Modo Manager.',
    goalText: '🎯 OBJETIVO: Controla el balón, combina pases con [J/Espacio], remata con [K] y conquista la Liga Mundial.',
    quickBarText: '[WASD/Flechas] Mover  •  [J/Espacio] Pase/Cambiar  •  [K] Tiro  •  [L] Entrada/Regate  •  [Shift] Sprint',
    controls: [
      {
        keys: 'WASD / FLECHAS / STICK',
        action: 'Correr y Regatear',
        detail: 'Mueve al futbolista marcado con el anillo verde y triángulo superior.',
        accentColor: 0x34d399,
        accentHex: '#34d399',
      },
      {
        keys: 'J / ESPACIO  •  PASE',
        action: 'Pasar o Cambiar Jugador',
        detail: 'Con balón pasa al compañero mejor ubicado; sin balón cambia al defensor más cercano.',
        accentColor: 0x22c55e,
        accentHex: '#4ade80',
      },
      {
        keys: 'TECLA K  •  TIRO',
        action: 'Remate a Puerta',
        detail: 'Mantén pulsado para cargar la potencia del disparo hacia la portería rival.',
        accentColor: 0x38bdf8,
        accentHex: '#38bdf8',
      },
      {
        keys: 'L / SHIFT  •  TÁCTICA',
        action: 'Entrada, Regate y Sprint',
        detail: 'Usa [L] para barrer en defensa o hacer amague en ataque y [Shift] para acelerar.',
        accentColor: 0xfbbf24,
        accentHex: '#fde047',
      },
    ],
  },
};

class TutorialModeService {
  private state: Record<TutorialGameId, boolean> = {
    space_treasure: true,
    x_galaga: true,
    arkanoid: true,
    cyber_pac: true,
    neon_dash: true,
    road_fighter: true,
    stickman_duelist: true,
    neon_parkour: true,
    core_defense: true,
    bubble_shooter: true,
    voxel_craft: true,
    world_conqueror: true,
    guardianes_reino: true,
    futbol_pro: true,
  };
  private completedPreGameTutorial = new Set<TutorialGameId>();

  constructor() {
    this.load();
  }

  private load(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          (Object.keys(this.state) as TutorialGameId[]).forEach((k) => {
            if (typeof parsed[k] === 'boolean') {
              this.state[k] = parsed[k];
            }
          });
        }
      }
    } catch {
      // Ignore storage errors
    }
  }

  private save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new CustomEvent('tutorial-mode-changed'));
  }

  public isEnabled(gameId: TutorialGameId): boolean {
    return this.state[gameId] ?? true;
  }

  public setEnabled(gameId: TutorialGameId, enabled: boolean): void {
    this.state[gameId] = enabled;
    this.save();
  }

  public toggle(gameId: TutorialGameId): boolean {
    const next = !this.isEnabled(gameId);
    this.setEnabled(gameId, next);
    return next;
  }

  public markPreGameTutorialDone(gameId: TutorialGameId): void {
    this.completedPreGameTutorial.add(gameId);
  }

  public startGameOrTutorial(
    scene: Phaser.Scene,
    config: {
      gameId: TutorialGameId;
      targetScene: string;
      targetData?: Record<string, unknown>;
      backScene: string;
      backData?: Record<string, unknown>;
      forceTutorial?: boolean;
    }
  ): void {
    if (config.forceTutorial || this.isEnabled(config.gameId)) {
      scene.scene.start('ControlsTutorialScene', {
        gameId: config.gameId,
        targetScene: config.targetScene,
        targetData: config.targetData,
        backScene: config.backScene,
        backData: config.backData,
      });
    } else {
      scene.scene.start(config.targetScene, config.targetData);
    }
  }

  /**
   * Renders an interactive "Modo Tutorial: ACTIVO / INACTIVO" toggle button in any Phaser menu scene.
   */
  public createMenuToggle(
    scene: Phaser.Scene,
    config: {
      x: number;
      y: number;
      gameId: TutorialGameId;
      width?: number;
      height?: number;
      depth?: number;
      container?: Phaser.GameObjects.Container;
    }
  ): Phaser.GameObjects.Container {
    const w = config.width ?? 268;
    const h = config.height ?? 32;
    const depth = config.depth ?? 25;

    const wrapper = scene.add.container(config.x, config.y).setDepth(depth);
    if (config.container) {
      config.container.add(wrapper);
    }

    const bg = scene.add
      .rectangle(0, 0, w, h, 0x064e3b, 0.95)
      .setInteractive({ useHandCursor: true });

    const dot = scene.add.circle(-w / 2 + 16, 0, 5.5, 0x34d399);

    const label = scene.add
      .text(6, 0, '', {
        fontSize: '11.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#ecfdf5',
      })
      .setOrigin(0.5);

    wrapper.add([bg, dot, label]);

    const refreshVisual = () => {
      const active = this.isEnabled(config.gameId);
      if (active) {
        bg.setFillStyle(0x064e3b, 0.95);
        bg.setStrokeStyle(1.8, 0x34d399, 0.95);
        dot.setFillStyle(0x34d399, 1);
        label.setText('🎓 MODO TUTORIAL: ACTIVO ✓');
        label.setColor('#ecfdf5');
      } else {
        bg.setFillStyle(0x1e293b, 0.92);
        bg.setStrokeStyle(1.5, 0x64748b, 0.85);
        dot.setFillStyle(0x64748b, 1);
        label.setText('🎓 MODO TUTORIAL: OFF');
        label.setColor('#94a3b8');
      }
    };

    refreshVisual();

    bg.on('pointerover', () => {
      wrapper.setScale(1.03);
    });
    bg.on('pointerout', () => {
      wrapper.setScale(1.0);
    });
    bg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.toggle(config.gameId);
      refreshVisual();
    });

    const onExternalChange = () => {
      if (scene.scene.isActive() && label.active) {
        refreshVisual();
      }
    };
    window.addEventListener('tutorial-mode-changed', onExternalChange);
    scene.events.once('shutdown', () => {
      window.removeEventListener('tutorial-mode-changed', onExternalChange);
    });

    return wrapper;
  }

  /**
   * Displays the First-Level Informative Controls Overlay when starting Level 1 if Tutorial Mode is enabled,
   * plus a floating quick-reference control bar during Level 1 with a "[?]" button to reopen.
   */
  public attachFirstLevelOverlay(
    scene: Phaser.Scene,
    config: {
      gameId: TutorialGameId;
      isFirstLevel?: boolean;
      onPauseChange: (paused: boolean) => void;
    }
  ): void {
    const isFirst = config.isFirstLevel ?? true;
    if (!isFirst || !this.isEnabled(config.gameId)) {
      return;
    }

    const def = GAME_TUTORIAL_DEFS[config.gameId];
    let modalObjects: Phaser.GameObjects.GameObject[] = [];
    let hudBannerObjects: Phaser.GameObjects.GameObject[] = [];
    let isModalOpen = false;

    const destroyModal = () => {
      modalObjects.forEach((obj) => {
        if (obj && obj.active) obj.destroy();
      });
      modalObjects = [];
      isModalOpen = false;
    };

    const destroyHudBanner = () => {
      hudBannerObjects.forEach((obj) => {
        if (obj && obj.active) obj.destroy();
      });
      hudBannerObjects = [];
    };

    const showFloatingQuickBar = () => {
      destroyHudBanner();
      if (!scene.scene.isActive()) return;

      const { width, height } = scene.scale;
      const barY = height - 56;
      const barW = Math.min(width - 36, 920);

      const barBg = scene.add
        .rectangle(width / 2, barY, barW, 28, 0x050b18, 0.92)
        .setStrokeStyle(1.5, def.accentColor, 0.85)
        .setScrollFactor(0)
        .setDepth(910);

      const badgeTxt = scene.add
        .text(width / 2 - barW / 2 + 12, barY, '🎓 TUTORIAL N1:', {
          fontSize: '10.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: def.accentHex,
        })
        .setOrigin(0, 0.5)
        .setScrollFactor(0)
        .setDepth(911);

      const controlsTxt = scene.add
        .text(width / 2 + 24, barY, def.quickBarText, {
          fontSize: '10.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#f8fafc',
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(911);

      const helpBtn = scene.add
        .rectangle(width / 2 + barW / 2 - 46, barY, 76, 22, 0x0284c7, 0.96)
        .setStrokeStyle(1, 0x7dd3fc)
        .setInteractive({ useHandCursor: true })
        .setScrollFactor(0)
        .setDepth(912);

      const helpTxt = scene.add
        .text(width / 2 + barW / 2 - 46, barY, '📖 GUÍA [H]', {
          fontSize: '9.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#ffffff',
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(913);

      helpBtn.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        openModal();
      });

      hudBannerObjects.push(barBg, badgeTxt, controlsTxt, helpBtn, helpTxt);

      // Gently fade the quick bar text to a compact corner pill after 14 seconds
      scene.time.delayedCall(14000, () => {
        if (!scene.scene.isActive() || isModalOpen) return;
        barBg.setVisible(false);
        badgeTxt.setVisible(false);
        controlsTxt.setVisible(false);
      });
    };

    const closeModalAndResume = () => {
      if (!isModalOpen) return;
      destroyModal();
      config.onPauseChange(false);
      showFloatingQuickBar();
    };

    const openModal = () => {
      if (isModalOpen || !scene.scene.isActive()) return;
      isModalOpen = true;
      destroyHudBanner();
      config.onPauseChange(true);

      const { width, height } = scene.scale;
      const cx = width / 2;
      const cy = height / 2;

      // Full-screen translucent scrim (scrollFactor 0 directly on object)
      const scrim = scene.add
        .rectangle(cx, cy, width, height, 0x020617, 0.82)
        .setScrollFactor(0)
        .setDepth(940)
        .setInteractive();

      const panelW = Math.min(width - 48, 820);
      const panelH = 446;

      const panelBg = scene.add
        .rectangle(cx, cy, panelW, panelH, 0x091326, 0.98)
        .setStrokeStyle(2.5, def.accentColor, 0.95)
        .setScrollFactor(0)
        .setDepth(941);

      const topRibbon = scene.add
        .rectangle(cx, cy - panelH / 2 + 26, panelW - 16, 36, 0x0f172a, 0.95)
        .setStrokeStyle(1, def.accentColor, 0.5)
        .setScrollFactor(0)
        .setDepth(942);

      const badge = scene.add
        .text(cx, cy - panelH / 2 + 26, `🎓 MODO TUTORIAL ACTIVO  •  ${def.levelOneTitle.toUpperCase()}`, {
          fontSize: '12px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#34d399',
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(943);

      const title = scene.add
        .text(cx, cy - panelH / 2 + 66, `CONTROLES BÁSICOS — ${def.gameTitle}`, {
          fontSize: '20px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#f8fafc',
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(943);

      const sub = scene.add
        .text(cx, cy - panelH / 2 + 93, def.summary, {
          fontSize: '12px',
          color: '#cbd5e1',
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(943);

      modalObjects.push(scrim, panelBg, topRibbon, badge, title, sub);

      // 2x2 Control Callout Cards
      const cardW = (panelW - 54) / 2;
      const cardH = 104;
      const colX = [cx - cardW / 2 - 9, cx + cardW / 2 + 9];
      const rowY = [cy - 36, cy + 80];

      def.controls.slice(0, 4).forEach((step, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const kx = colX[col];
        const ky = rowY[row];

        const cardBg = scene.add
          .rectangle(kx, ky, cardW, cardH, 0x0f172a, 0.96)
          .setStrokeStyle(1.8, step.accentColor, 0.85)
          .setScrollFactor(0)
          .setDepth(942);

        const keyPill = scene.add
          .rectangle(kx - cardW / 2 + 92, ky - 24, 158, 26, 0x020617, 0.98)
          .setStrokeStyle(1.4, step.accentColor, 0.95)
          .setScrollFactor(0)
          .setDepth(943);

        const keyTxt = scene.add
          .text(kx - cardW / 2 + 92, ky - 24, step.keys, {
            fontSize: '11px',
            fontStyle: 'bold',
            fontFamily: 'monospace',
            color: step.accentHex,
          })
          .setOrigin(0.5)
          .setScrollFactor(0)
          .setDepth(944);

        const actTxt = scene.add
          .text(kx - cardW / 2 + 182, ky - 24, step.action, {
            fontSize: '13px',
            fontStyle: 'bold',
            fontFamily: 'monospace',
            color: '#ffffff',
          })
          .setOrigin(0, 0.5)
          .setScrollFactor(0)
          .setDepth(944);

        const descTxt = scene.add
          .text(kx - cardW / 2 + 16, ky + 16, step.detail, {
            fontSize: '11.5px',
            color: '#cbd5e1',
            wordWrap: { width: cardW - 32 },
            lineSpacing: 3,
          })
          .setOrigin(0, 0.5)
          .setScrollFactor(0)
          .setDepth(944);

        modalObjects.push(cardBg, keyPill, keyTxt, actTxt, descTxt);
      });

      // Goal Highlight Strip
      const goalBg = scene.add
        .rectangle(cx, cy + 154, panelW - 36, 30, 0x042f2e, 0.92)
        .setStrokeStyle(1.2, 0x10b981, 0.8)
        .setScrollFactor(0)
        .setDepth(942);

      const goalTxt = scene.add
        .text(cx, cy + 154, def.goalText, {
          fontSize: '11.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#a7f3d0',
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(943);

      // Primary Start Button
      const startBtnBg = scene.add
        .rectangle(cx - 115, cy + 196, 330, 38, 0x0284c7, 1)
        .setStrokeStyle(2, 0x7dd3fc)
        .setInteractive({ useHandCursor: true })
        .setScrollFactor(0)
        .setDepth(944);

      const startBtnTxt = scene.add
        .text(cx - 115, cy + 196, '▶ ¡ENTENDIDO, EMPEZAR! [ESPACIO]', {
          fontSize: '12.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#ffffff',
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(945);

      startBtnBg.on('pointerover', () => startBtnBg.setFillStyle(0x0ea5e9));
      startBtnBg.on('pointerout', () => startBtnBg.setFillStyle(0x0284c7));
      startBtnBg.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        closeModalAndResume();
      });

      // Secondary Button: Disable Tutorial Mode for this game
      const disableBtnBg = scene.add
        .rectangle(cx + 185, cy + 196, 236, 38, 0x1e293b, 0.96)
        .setStrokeStyle(1.5, 0x64748b)
        .setInteractive({ useHandCursor: true })
        .setScrollFactor(0)
        .setDepth(944);

      const disableBtnTxt = scene.add
        .text(cx + 185, cy + 196, '🔕 Desactivar Tutorial', {
          fontSize: '11.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#cbd5e1',
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(945);

      disableBtnBg.on('pointerover', () => disableBtnBg.setFillStyle(0x334155));
      disableBtnBg.on('pointerout', () => disableBtnBg.setFillStyle(0x1e293b));
      disableBtnBg.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        this.setEnabled(config.gameId, false);
        destroyModal();
        destroyHudBanner();
        config.onPauseChange(false);
      });

      modalObjects.push(goalBg, goalTxt, startBtnBg, startBtnTxt, disableBtnBg, disableBtnTxt);
    };

    // Keyboard shortcuts: [SPACE] or [ENTER] to dismiss overlay, [H] to reopen guide
    const onKeyDown = (event: KeyboardEvent) => {
      if (!scene.scene.isActive()) return;
      if (isModalOpen && (event.code === 'Space' || event.code === 'Enter')) {
        SoundSystem.getInstance().playButtonClick();
        closeModalAndResume();
      } else if (!isModalOpen && event.code === 'KeyH') {
        SoundSystem.getInstance().playButtonClick();
        openModal();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    scene.events.once('shutdown', () => {
      window.removeEventListener('keydown', onKeyDown);
      destroyModal();
      destroyHudBanner();
    });

    // If the player just finished the pre-game ControlsTutorialScene, show only the non-blocking quick bar
    const skipAutoModal = this.completedPreGameTutorial.has(config.gameId);
    if (skipAutoModal) {
      this.completedPreGameTutorial.delete(config.gameId);
      scene.time.delayedCall(90, () => {
        if (scene.scene.isActive()) {
          showFloatingQuickBar();
        }
      });
      return;
    }

    // Wait 90ms so Level 1 renders its first frame before pausing with the tutorial overlay
    scene.time.delayedCall(90, () => {
      if (scene.scene.isActive() && this.isEnabled(config.gameId)) {
        openModal();
      }
    });
  }
}

export const TutorialModeManager = new TutorialModeService();
