import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SoundSystem } from '../systems/SoundSystem';
import {
  GAME_TUTORIAL_DEFS,
  TutorialGameId,
  TutorialModeManager,
} from '../systems/TutorialModeManager';

export interface ControlsTutorialSceneData {
  gameId?: TutorialGameId;
  targetScene?: string;
  targetData?: Record<string, unknown>;
  backScene?: string;
  backData?: Record<string, unknown>;
}

interface SimplifiedStepDef {
  keys: string;
  action: string;
  detail: string;
  accentColor: number;
  accentHex: string;
}

interface ParticleSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
  size: number;
  life: number;
  maxLife: number;
}

const SIMPLIFIED_STEPS: Record<TutorialGameId, SimplifiedStepDef[]> = {
  space_treasure: [
    {
      keys: 'A / D  o  ◄ / ►',
      action: 'Mover Explorador',
      detail: 'Camina hacia la izquierda o derecha por la superficie.',
      accentColor: 0x38bdf8,
      accentHex: '#38bdf8',
    },
    {
      keys: 'W  /  ▲',
      action: 'Saltar',
      detail: 'Impúlsate hacia arriba para subir a la plataforma.',
      accentColor: 0x34d399,
      accentHex: '#34d399',
    },
    {
      keys: 'ESPACIO / F / CLIC',
      action: 'Láser y Recoger Cristal',
      detail: 'Dispara el escáner láser o toca los cristales brillantes.',
      accentColor: 0xfbbf24,
      accentHex: '#fde047',
    },
  ],
  x_galaga: [
    {
      keys: 'A / D  o  RATÓN',
      action: 'Mover Caza Estelar',
      detail: 'Desliza tu nave horizontalmente por la zona inferior.',
      accentColor: 0x38bdf8,
      accentHex: '#38bdf8',
    },
    {
      keys: 'ESPACIO  /  CLIC',
      action: 'Disparar Láser',
      detail: 'Pulsa para destruir los drones de entrenamiento.',
      accentColor: 0xfbbf24,
      accentHex: '#fde047',
    },
    {
      keys: 'TECLA B  /  BOTÓN',
      action: 'Activar Bomba EMP',
      detail: 'Libera una onda de choque que limpia la pantalla.',
      accentColor: 0xf43f5e,
      accentHex: '#fb7185',
    },
  ],
  arkanoid: [
    {
      keys: 'A / D  o  RATÓN',
      action: 'Mover Nave VAUS',
      detail: 'Desliza la plataforma para situarte bajo la bola.',
      accentColor: 0x38bdf8,
      accentHex: '#38bdf8',
    },
    {
      keys: 'ESPACIO  /  CLIC',
      action: 'Lanzar Bola de Plasma',
      detail: 'Suelta la bola para iniciar el rebote en el campo.',
      accentColor: 0xf43f5e,
      accentHex: '#fb7185',
    },
    {
      keys: 'REBOTE EN PADDLE',
      action: 'Romper Ladrillos',
      detail: 'Intercepta la bola al bajar para destruir los bloques.',
      accentColor: 0x34d399,
      accentHex: '#34d399',
    },
  ],
  cyber_pac: [
    {
      keys: 'W A S D  /  FLECHAS',
      action: 'Girar en el Circuito',
      detail: 'Cambia de dirección para recorrer el pasillo neón.',
      accentColor: 0xfbbf24,
      accentHex: '#fde047',
    },
    {
      keys: 'PUNTOS DE DATOS',
      action: 'Recolectar Puntos',
      detail: 'Pasa sobre las esferas pequeñas del circuito.',
      accentColor: 0x38bdf8,
      accentHex: '#38bdf8',
    },
    {
      keys: 'ORBE ENERGIZADOR',
      action: 'Debilitar Fantasma',
      detail: 'Come el orbe grande para volver azul al fantasma.',
      accentColor: 0xc084fc,
      accentHex: '#c084fc',
    },
  ],
  neon_dash: [
    {
      keys: 'ESPACIO / W / CLIC',
      action: 'Saltar Obstáculos',
      detail: 'Pulsa justo antes de cada pincho para saltarlo.',
      accentColor: 0x38bdf8,
      accentHex: '#38bdf8',
    },
    {
      keys: 'MANTENER PULSADO',
      action: 'Encadenar / Volar',
      detail: 'Sostén para saltar seguido o elevar la Nave en portales.',
      accentColor: 0xe879f9,
      accentHex: '#e879f9',
    },
    {
      keys: 'ORBE AMARILLO',
      action: 'Impulso en el Aire',
      detail: 'Pulsa salto al cruzar el anillo luminoso para impulsarte.',
      accentColor: 0xfbbf24,
      accentHex: '#fde047',
    },
  ],
  road_fighter: [
    {
      keys: 'A / D  o  ◄ / ►',
      action: 'Cambiar de Carril',
      detail: 'Desplaza tu auto entre los 3 carriles de la vía.',
      accentColor: 0x38bdf8,
      accentHex: '#38bdf8',
    },
    {
      keys: 'W  /  FLECHA ▲',
      action: 'Acelerar',
      detail: 'Mantén pulsado para ganar velocidad en carretera.',
      accentColor: 0x34d399,
      accentHex: '#34d399',
    },
    {
      keys: 'ESPACIO',
      action: 'Turbo Nitro (N2O)',
      detail: 'Activa propulsión extra y recoge el bidón de combustible.',
      accentColor: 0xfbbf24,
      accentHex: '#fde047',
    },
  ],
  stickman_duelist: [
    {
      keys: 'A / D  +  W',
      action: 'Moverse y Saltar',
      detail: 'Acércate al muñeco de práctica y salta con W.',
      accentColor: 0x38bdf8,
      accentHex: '#38bdf8',
    },
    {
      keys: 'TECLA F  /  CLIC IZQ',
      action: 'Atacar con Arma',
      detail: 'Lanza un golpe rápido contra el objetivo.',
      accentColor: 0xf97316,
      accentHex: '#fb923c',
    },
    {
      keys: 'ESPACIO  /  E',
      action: 'Habilidad Especial',
      detail: 'Desata el ataque especial de energía dorada.',
      accentColor: 0xfbbf24,
      accentHex: '#fde047',
    },
  ],
  neon_parkour: [
    {
      keys: 'A / D  +  W / ESP',
      action: 'Correr y Saltar',
      detail: 'Corre por la azotea y salta el obstáculo central.',
      accentColor: 0x38bdf8,
      accentHex: '#38bdf8',
    },
    {
      keys: 'S  /  FLECHA ▼',
      action: 'Deslizarse Bajo Láser',
      detail: 'Agáchate en carrera para cruzar bajo el rayo rojo.',
      accentColor: 0xfbbf24,
      accentHex: '#fde047',
    },
    {
      keys: 'SHIFT  /  E',
      action: 'Dash Aéreo Veloz',
      detail: 'Impúlsate hacia adelante para superar huecos largos.',
      accentColor: 0xc084fc,
      accentHex: '#c084fc',
    },
  ],
  core_defense: [
    {
      keys: 'CLIC EN NODO (o [1])',
      action: 'Construir Torreta',
      detail: 'Haz clic sobre uno de los pedestales circulares libres.',
      accentColor: 0x22d3ee,
      accentHex: '#22d3ee',
    },
    {
      keys: 'DEFENSA AUTOMÁTICA',
      action: 'Interceptar Drones',
      detail: 'Tu torreta disparará automáticamente al dron rojo.',
      accentColor: 0x34d399,
      accentHex: '#34d399',
    },
    {
      keys: 'TECLA Q  o  E',
      action: 'Bomba Orbital / Escudo',
      detail: 'Usa [Q] para lanzar una bomba o [E] para blindar el núcleo.',
      accentColor: 0xfbbf24,
      accentHex: '#fde047',
    },
  ],
  bubble_shooter: [
    {
      keys: 'RATÓN  o  A / D',
      action: 'Apuntar Mira Láser',
      detail: 'Orienta el cañón para ver la trayectoria y rebotes.',
      accentColor: 0x38bdf8,
      accentHex: '#38bdf8',
    },
    {
      keys: 'TECLA Q  /  CLIC DER',
      action: 'Cambiar Color Activo',
      detail: 'Intercambia la burbuja del cañón con la de reserva.',
      accentColor: 0xfbbf24,
      accentHex: '#fde047',
    },
    {
      keys: 'CLIC IZQ  /  ESPACIO',
      action: 'Disparar y Unir 3+',
      detail: 'Lanza la burbuja hacia un par del mismo color para explotar.',
      accentColor: 0xf472b6,
      accentHex: '#f472b6',
    },
  ],
  voxel_craft: [
    {
      keys: 'FLECHAS ↑↓←→ + ESP',
      action: 'Caminar y Saltar',
      detail: 'Muévete con las flechas del teclado y salta con Espacio (WASD rota la cámara 3D).',
      accentColor: 0x38bdf8,
      accentHex: '#38bdf8',
    },
    {
      keys: 'CLIC IZQ',
      action: 'Minar Bloques',
      detail: 'Haz clic izquierdo sobre un bloque de piedra o mena para romperlo.',
      accentColor: 0x22c55e,
      accentHex: '#4ade80',
    },
    {
      keys: 'CLIC DER  /  TECLA E',
      action: 'Colocar Bloque',
      detail: 'Haz clic derecho (o pulsa E) en el aire para construir un bloque.',
      accentColor: 0xfbbf24,
      accentHex: '#fde047',
    },
  ],
  world_conqueror: [
    {
      keys: 'CLIC EN UNIDAD',
      action: 'Mover y Atacar',
      detail: 'Selecciona tropas aliadas para avanzar en hexágonos verdes y atacar rojos.',
      accentColor: 0x38bdf8,
      accentHex: '#38bdf8',
    },
    {
      keys: 'CLIC EN CIUDAD',
      action: 'Reclutar y Aviación',
      detail: 'Despliega tanques, artillería, flotas o ataques aéreos desde tus ciudades.',
      accentColor: 0x34d399,
      accentHex: '#34d399',
    },
    {
      keys: 'FIN DE TURNO',
      action: 'Capturar Ciudades ★',
      detail: 'Conquista todas las ciudades objetivo antes de agotar el límite de turnos.',
      accentColor: 0xfbbf24,
      accentHex: '#fde047',
    },
  ],
  guardianes_reino: [
    {
      keys: 'WASD / FLECHAS',
      action: 'Mover al Héroe',
      detail: 'Explora caminos, cruza puentes, abre cofres ocultos y recoge oro y botín.',
      accentColor: 0x34d399,
      accentHex: '#34d399',
    },
    {
      keys: 'CLIC / ESPACIO + 1/2/3',
      action: 'Atacar y Habilidades',
      detail: 'Combate con ataques dirigidos al cursor y lanza los 3 poderes únicos de tu clase.',
      accentColor: 0xfbbf24,
      accentHex: '#fde047',
    },
    {
      keys: 'R / T / Y  •  Q / F / G',
      action: 'Reclutar y Comandar',
      detail: 'Recluta soldados aliados y ordénales Seguir, Atacar o Defender tu posición.',
      accentColor: 0x38bdf8,
      accentHex: '#38bdf8',
    },
  ],
  futbol_pro: [
    {
      keys: 'WASD / FLECHAS / STICK',
      action: 'Mover Jugador',
      detail: 'Conduce el balón con el jugador marcado por el anillo verde.',
      accentColor: 0x34d399,
      accentHex: '#34d399',
    },
    {
      keys: 'J / ESPACIO  •  PASE',
      action: 'Pasar o Cambiar',
      detail: 'Pasa al compañero mejor ubicado o cambia de defensor sin balón.',
      accentColor: 0x22c55e,
      accentHex: '#4ade80',
    },
    {
      keys: 'K (TIRO)  •  L (ENTRADA)',
      action: 'Rematar y Robar',
      detail: 'Mantén [K] para cargar el disparo y pulsa [L] para entrada o regate.',
      accentColor: 0x38bdf8,
      accentHex: '#38bdf8',
    },
  ],
};

const SANDBOX = {
  left: 410,
  right: 1058,
  top: 132,
  bottom: 546,
  cx: 734,
  cy: 339,
  w: 648,
  h: 414,
};

export class ControlsTutorialScene extends Phaser.Scene {
  private gameId: TutorialGameId = 'space_treasure';
  private targetScene: string = 'GameplayScene';
  private targetData?: Record<string, unknown>;
  private backScene: string = 'WelcomeScene';
  private backData?: Record<string, unknown>;

  private stepsDone: [boolean, boolean, boolean] = [false, false, false];
  private celebratedAll: boolean = false;
  private elapsed: number = 0;

  private sandboxG!: Phaser.GameObjects.Graphics;
  private fxG!: Phaser.GameObjects.Graphics;
  private progressFill!: Phaser.GameObjects.Rectangle;
  private progressText!: Phaser.GameObjects.Text;
  private feedbackText!: Phaser.GameObjects.Text;
  private sandboxActionHint!: Phaser.GameObjects.Text;
  private startBtnBg!: Phaser.GameObjects.Rectangle;
  private startBtnText!: Phaser.GameObjects.Text;
  private clinicalBadgeText!: Phaser.GameObjects.Text;

  private cardNodes: {
    bg: Phaser.GameObjects.Rectangle;
    badgeBg: Phaser.GameObjects.Arc;
    badgeTxt: Phaser.GameObjects.Text;
  }[] = [];

  private sparks: ParticleSpark[] = [];
  private sandboxButtonZones: Phaser.GameObjects.GameObject[] = [];
  private contrastHandler?: () => void;

  private keys!: {
    a: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    w: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    enter: Phaser.Input.Keyboard.Key;
    esc: Phaser.Input.Keyboard.Key;
    f: Phaser.Input.Keyboard.Key;
    e: Phaser.Input.Keyboard.Key;
    q: Phaser.Input.Keyboard.Key;
    b: Phaser.Input.Keyboard.Key;
    shift: Phaser.Input.Keyboard.Key;
    one: Phaser.Input.Keyboard.Key;
  };

  // --- Per-game simplified simulation states ---
  // 1. Space Treasure
  private stPlayer = { x: 520, y: 486, vx: 0, vy: 0, grounded: true, facing: 1, cd: 0 };
  private stLasers: { x: number; y: number; vx: number }[] = [];
  private stCrystals: { x: number; y: number; collected: boolean; color: number }[] = [];

  // 2. X-Galaga
  private xgShip = { x: 734, y: 498 };
  private xgBullets: { x: number; y: number }[] = [];
  private xgDrones: { x: number; y: number; vx: number; alive: boolean }[] = [];
  private xgEmpPulse = 0;

  // 3. Arkanoid
  private arkPaddle = { x: 734, y: 500, w: 120 };
  private arkBall = { x: 734, y: 480, vx: 0, vy: 0, launched: false };
  private arkBricks: { x: number; y: number; w: number; h: number; color: number; alive: boolean }[] = [];

  // 4. Cyber Pac
  private cpPac = { x: 520, y: 230, dirX: 1, dirY: 0, mouth: 0 };
  private cpDots: { x: number; y: number; big: boolean; eaten: boolean }[] = [];
  private cpGhost = { x: 948, y: 448, dirX: -1, scared: 0 };

  // 5. Neon Dash
  private ndCube = { x: 520, y: 468, vy: 0, grounded: true, rot: 0, flash: 0 };
  private ndScroll = 0;
  private ndOrbUsed = false;

  // 6. Road Fighter
  private rfCar = { lane: 1, x: 734, speed: 120, nitro: 0 };
  private rfScroll = 0;
  private rfPickups: { lane: number; y: number; kind: 'fuel' | 'traffic'; taken: boolean }[] = [];

  // 7. Stickman Duelist
  private sdPlayer = { x: 590, y: 472, vx: 0, vy: 0, grounded: true, facing: 1, swing: 0, spec: 0 };
  private sdDummy = { x: 860, y: 472, vx: 0, flash: 0 };

  // 8. Neon Parkour
  private npRunner = { x: 475, y: 478, vx: 0, vy: 0, grounded: true, slide: 0, dash: 0, facing: 1 };

  // 9. Core Defense
  private cdNodes: { x: number; y: number; built: boolean; cd: number }[] = [];
  private cdDrones: { angle: number; hp: number; maxHp: number; alive: boolean }[] = [];
  private cdLasers: { x1: number; y1: number; x2: number; y2: number; life: number }[] = [];
  private cdShield = 0;
  private cdBomb = 0;

  // 10. Bubble Shooter
  private bsAimAngle = -Math.PI / 2;
  private bsActiveColor = 0x38bdf8;
  private bsNextColor = 0xf43f5e;
  private bsShot: { x: number; y: number; vx: number; vy: number; color: number } | null = null;
  private bsGrid: { x: number; y: number; color: number; alive: boolean }[] = [];

  // 11. Voxel Craft
  private vcPlayer = { x: 540, y: 472, vx: 0, vy: 0, grounded: true, facing: 1 };
  private vcBlocks: { col: number; row: number; kind: 'grass' | 'stone' | 'diamond' | 'planks' }[] = [];

  constructor() {
    super({ key: 'ControlsTutorialScene' });
  }

  init(data?: ControlsTutorialSceneData): void {
    this.gameId = data?.gameId ?? 'space_treasure';
    this.targetScene = data?.targetScene ?? 'GameplayScene';
    this.targetData = data?.targetData;
    this.backScene = data?.backScene ?? 'WelcomeScene';
    this.backData = data?.backData;

    this.stepsDone = [false, false, false];
    this.celebratedAll = false;
    this.elapsed = 0;
    this.sparks = [];
    this.cardNodes = [];
    this.sandboxButtonZones = [];
  }

  create(): void {
    const { width, height } = this.scale;
    const def = GAME_TUTORIAL_DEFS[this.gameId];

    this.input.mouse?.disableContextMenu();

    // Backdrop
    this.add.rectangle(width / 2, height / 2, width, height, 0x050a18);
    const bgGrid = this.add.graphics().setDepth(0);
    bgGrid.lineStyle(1, 0x1e293b, 0.35);
    for (let x = 0; x <= width; x += 36) {
      bgGrid.moveTo(x, 0);
      bgGrid.lineTo(x, height);
    }
    for (let y = 0; y <= height; y += 36) {
      bgGrid.moveTo(0, y);
      bgGrid.lineTo(width, y);
    }
    bgGrid.strokePath();

    // Top Header Bar
    this.add
      .rectangle(width / 2, 38, width - 48, 58, 0x0a132b, 0.96)
      .setStrokeStyle(2, def.accentColor, 0.85)
      .setDepth(5);

    this.add
      .text(44, 26, `🎓 TUTORIAL DE CONTROLES • ${def.gameTitle}`, {
        fontSize: '15px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: def.accentHex,
      })
      .setOrigin(0, 0.5)
      .setDepth(6);

    this.add
      .text(
        44,
        49,
        'Practica los 3 controles básicos en este campo simplificado antes de entrar al juego principal.',
        {
          fontSize: '11.5px',
          color: '#cbd5e1',
        }
      )
      .setOrigin(0, 0.5)
      .setDepth(6);

    // Back Button
    const backBg = this.add
      .rectangle(976, 38, 174, 34, 0x1e293b, 0.96)
      .setStrokeStyle(1.5, 0x64748b)
      .setInteractive({ useHandCursor: true })
      .setDepth(6);
    this.add
      .text(976, 38, '◀ MENÚ DEL JUEGO', {
        fontSize: '11px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#e2e8f0',
      })
      .setOrigin(0.5)
      .setDepth(7);
    backBg.on('pointerover', () => backBg.setFillStyle(0x334155));
    backBg.on('pointerout', () => backBg.setFillStyle(0x1e293b));
    backBg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.scene.start(this.backScene, this.backData);
    });

    // Left Panel: 3 Simplified Control Cards
    this.buildLeftChecklistPanel(def.accentColor);

    // Right Panel: Interactive Simplified Sandbox
    this.buildRightSandboxPanel(def.accentColor);

    // Bottom Launch Action Bar
    this.buildBottomActionBar(def.accentColor);

    // Keyboard & Pointer Setup
    this.setupInputs();

    // Initialize Per-Game Simplified Sandbox
    this.resetSandboxState();

    // Clinical contrast live update
    this.contrastHandler = () => {
      if (this.scene.isActive() && this.clinicalBadgeText?.active) {
        this.clinicalBadgeText.setText(this.getClinicalSummaryText());
      }
    };
    window.addEventListener('clinical-settings-changed', this.contrastHandler);
    this.events.once('shutdown', () => {
      if (this.contrastHandler) {
        window.removeEventListener('clinical-settings-changed', this.contrastHandler);
      }
    });
  }

  private getClinicalSummaryText(): string {
    const eye = GameConfig.clinical.amblyopicEye === 'LEFT' ? 'OJO IZQ' : 'OJO DER';
    return `👁 AMBLIOPE (${eye}): 100%  •  SANO: ${GameConfig.clinical.fellowEyeContrast}%`;
  }

  private buildLeftChecklistPanel(accentColor: number): void {
    this.add
      .rectangle(200, 323, 352, 486, 0x091126, 0.95)
      .setStrokeStyle(1.8, accentColor, 0.72)
      .setDepth(4);

    this.add
      .text(200, 102, 'CONTROLES BÁSICOS (3 PASOS)', {
        fontSize: '12px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      })
      .setOrigin(0.5)
      .setDepth(6);

    const steps = SIMPLIFIED_STEPS[this.gameId];
    steps.forEach((step, idx) => {
      const cy = 172 + idx * 102;
      const cardBg = this.add
        .rectangle(200, cy, 324, 90, 0x0f1933, 0.96)
        .setStrokeStyle(1.6, step.accentColor, 0.78)
        .setDepth(5);

      const badgeBg = this.add
        .circle(60, cy - 18, 14, 0x1e293b)
        .setStrokeStyle(1.8, step.accentColor)
        .setDepth(6);
      const badgeTxt = this.add
        .text(60, cy - 18, `${idx + 1}`, {
          fontSize: '12px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#f8fafc',
        })
        .setOrigin(0.5)
        .setDepth(7);

      // Keycap Badge
      this.add
        .rectangle(166, cy - 18, 174, 24, 0x020617, 0.98)
        .setStrokeStyle(1.3, step.accentColor, 0.9)
        .setDepth(6);
      this.add
        .text(166, cy - 18, step.keys, {
          fontSize: '10.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: step.accentHex,
        })
        .setOrigin(0.5)
        .setDepth(7);

      this.add
        .text(46, cy + 7, step.action, {
          fontSize: '12.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#ffffff',
        })
        .setOrigin(0, 0.5)
        .setDepth(6);

      this.add
        .text(46, cy + 27, step.detail, {
          fontSize: '10.5px',
          color: '#cbd5e1',
          wordWrap: { width: 302 },
        })
        .setOrigin(0, 0.5)
        .setDepth(6);

      this.cardNodes.push({ bg: cardBg, badgeBg, badgeTxt });
    });

    // Progress Bar
    this.progressText = this.add
      .text(200, 452, 'PRÁCTICA COMPLETADA: 0 / 3', {
        fontSize: '11px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#94a3b8',
      })
      .setOrigin(0.5)
      .setDepth(6);

    this.add
      .rectangle(200, 474, 316, 12, 0x020617, 0.96)
      .setStrokeStyle(1, 0x334155)
      .setDepth(5);
    this.progressFill = this.add
      .rectangle(42, 474, 4, 8, 0x22c55e, 1)
      .setOrigin(0, 0.5)
      .setDepth(6);

    // Clinical Dichoptic Strip
    this.add
      .rectangle(200, 522, 324, 54, 0x062028, 0.92)
      .setStrokeStyle(1.4, 0x10b981, 0.78)
      .setDepth(5);
    this.add
      .text(200, 510, 'FILTRO CLÍNICO DICÓPTICO ACTIVO', {
        fontSize: '10px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#34d399',
      })
      .setOrigin(0.5)
      .setDepth(6);
    this.clinicalBadgeText = this.add
      .text(200, 530, this.getClinicalSummaryText(), {
        fontSize: '10.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#ecfdf5',
      })
      .setOrigin(0.5)
      .setDepth(6);
  }

  private buildRightSandboxPanel(accentColor: number): void {
    this.add
      .rectangle(734, 323, 684, 486, 0x091126, 0.95)
      .setStrokeStyle(1.8, accentColor, 0.72)
      .setDepth(4);

    this.add
      .text(416, 104, 'CAMPO DE PRÁCTICA INTERACTIVO', {
        fontSize: '12px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      })
      .setOrigin(0, 0.5)
      .setDepth(6);

    // Reset Sandbox button
    const resetBg = this.add
      .rectangle(994, 104, 128, 26, 0x1e293b, 0.96)
      .setStrokeStyle(1.2, 0x475569)
      .setInteractive({ useHandCursor: true })
      .setDepth(6);
    this.add
      .text(994, 104, '↻ Reiniciar', {
        fontSize: '10.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#cbd5e1',
      })
      .setOrigin(0.5)
      .setDepth(7);
    resetBg.on('pointerover', () => resetBg.setFillStyle(0x334155));
    resetBg.on('pointerout', () => resetBg.setFillStyle(0x1e293b));
    resetBg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.resetSandboxState();
    });

    // Arena frame
    this.add
      .rectangle(SANDBOX.cx, SANDBOX.cy, SANDBOX.w, SANDBOX.h, 0x030712, 0.98)
      .setStrokeStyle(1.5, 0x334155)
      .setDepth(5);

    this.sandboxG = this.add.graphics().setDepth(8);
    this.fxG = this.add.graphics().setDepth(9);

    this.sandboxActionHint = this.add
      .text(SANDBOX.cx, SANDBOX.top + 18, '', {
        fontSize: '11.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#fde047',
      })
      .setOrigin(0.5)
      .setDepth(10);

    this.feedbackText = this.add
      .text(SANDBOX.cx, SANDBOX.cy - 110, '', {
        fontSize: '20px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#4ade80',
        stroke: '#020617',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(15)
      .setAlpha(0);
  }

  private buildBottomActionBar(accentColor: number): void {
    const disableBg = this.add
      .rectangle(236, 610, 320, 44, 0x1e293b, 0.96)
      .setStrokeStyle(1.5, 0x475569)
      .setInteractive({ useHandCursor: true })
      .setDepth(6);
    this.add
      .text(236, 610, '🔕 Saltar y no mostrar tutorial', {
        fontSize: '11.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#cbd5e1',
      })
      .setOrigin(0.5)
      .setDepth(7);

    disableBg.on('pointerover', () => disableBg.setFillStyle(0x334155));
    disableBg.on('pointerout', () => disableBg.setFillStyle(0x1e293b));
    disableBg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      TutorialModeManager.setEnabled(this.gameId, false);
      this.launchMainGame();
    });

    this.startBtnBg = this.add
      .rectangle(736, 610, 560, 48, 0x0284c7, 1)
      .setStrokeStyle(2.4, accentColor)
      .setInteractive({ useHandCursor: true })
      .setDepth(6);

    this.startBtnText = this.add
      .text(736, 610, '¡ENTRAR AL JUEGO PRINCIPAL! ▶ [ENTER]', {
        fontSize: '15px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(7);

    this.startBtnBg.on('pointerover', () => {
      this.startBtnBg.setScale(1.02);
      this.startBtnText.setScale(1.02);
    });
    this.startBtnBg.on('pointerout', () => {
      this.startBtnBg.setScale(1.0);
      this.startBtnText.setScale(1.0);
    });
    this.startBtnBg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.launchMainGame();
    });
  }

  private launchMainGame(): void {
    TutorialModeManager.markPreGameTutorialDone(this.gameId);
    this.scene.start(this.targetScene, this.targetData);
  }

  private setupInputs(): void {
    const kb = this.input.keyboard!;
    kb.addCapture([
      Phaser.Input.Keyboard.KeyCodes.SPACE,
      Phaser.Input.Keyboard.KeyCodes.UP,
      Phaser.Input.Keyboard.KeyCodes.DOWN,
      Phaser.Input.Keyboard.KeyCodes.LEFT,
      Phaser.Input.Keyboard.KeyCodes.RIGHT,
    ]);

    this.keys = {
      a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      s: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      left: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      right: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
      up: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
      down: kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
      space: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      enter: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER),
      esc: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
      f: kb.addKey(Phaser.Input.Keyboard.KeyCodes.F),
      e: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E),
      q: kb.addKey(Phaser.Input.Keyboard.KeyCodes.Q),
      b: kb.addKey(Phaser.Input.Keyboard.KeyCodes.B),
      shift: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
      one: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ONE),
    };

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.isInsideSandbox(pointer.x, pointer.y)) return;
      this.handleSandboxPointerMove(pointer.x, pointer.y);
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.isInsideSandbox(pointer.x, pointer.y)) return;
      this.handleSandboxPointerDown(pointer);
    });
  }

  private isInsideSandbox(x: number, y: number): boolean {
    return (
      x >= SANDBOX.left &&
      x <= SANDBOX.right &&
      y >= SANDBOX.top &&
      y <= SANDBOX.bottom
    );
  }

  private markStepDone(idx: 0 | 1 | 2, msg?: string): void {
    if (!this.stepsDone[idx]) {
      this.stepsDone[idx] = true;
      SoundSystem.getInstance().playTargetFound();
      if (msg) this.showFeedback(msg);
      this.refreshProgressUI();
    }
  }

  private showFeedback(msg: string): void {
    this.feedbackText.setText(msg).setAlpha(1).setScale(0.85);
    this.tweens.killTweensOf(this.feedbackText);
    this.tweens.add({
      targets: this.feedbackText,
      scale: 1.05,
      duration: 160,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: this.feedbackText,
          alpha: 0,
          delay: 650,
          duration: 300,
        });
      },
    });
  }

  private refreshProgressUI(): void {
    const count = this.stepsDone.filter(Boolean).length;
    this.stepsDone.forEach((done, idx) => {
      const node = this.cardNodes[idx];
      if (!node) return;
      if (done) {
        node.bg.setFillStyle(0x052e16, 0.95);
        node.bg.setStrokeStyle(2, 0x22c55e, 0.95);
        node.badgeBg.setFillStyle(0x16a34a, 1);
        node.badgeBg.setStrokeStyle(2, 0x86efac);
        node.badgeTxt.setText('✓');
      }
    });

    this.progressText.setText(
      count === 3
        ? '✓ ¡CONTROLES DOMINADOS! (3 / 3)'
        : `PRÁCTICA COMPLETADA: ${count} / 3`
    );
    this.progressText.setColor(count === 3 ? '#4ade80' : '#94a3b8');
    this.progressFill.width = Math.max(6, (312 * count) / 3);
    this.progressFill.setFillStyle(count === 3 ? 0x22c55e : 0x38bdf8);

    if (count === 3 && !this.celebratedAll) {
      this.celebratedAll = true;
      SoundSystem.getInstance().playTrialComplete();
      this.startBtnBg.setFillStyle(0x16a34a, 1);
      this.startBtnBg.setStrokeStyle(2.5, 0x86efac);
      this.startBtnText.setText('✓ ¡LISTO! ENTRAR AL JUEGO ▶ [ENTER]');
    }
  }

  private spawnSparks(x: number, y: number, color: number, count = 12): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 170;
      const life = 0.28 + Math.random() * 0.25;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color,
        size: 2.2 + Math.random() * 3,
        life,
        maxLife: life,
      });
    }
  }

  private clearSandboxButtons(): void {
    this.sandboxButtonZones.forEach((b) => {
      if (b && b.active) b.destroy();
    });
    this.sandboxButtonZones = [];
  }

  private resetSandboxState(): void {
    this.clearSandboxButtons();
    this.sparks = [];

    if (this.gameId === 'space_treasure') {
      this.sandboxActionHint.setText('Prueba moverte [A/D], saltar [W] y disparar [ESPACIO] o tocar un cristal');
      this.stPlayer = { x: 500, y: 486, vx: 0, vy: 0, grounded: true, facing: 1, cd: 0 };
      this.stLasers = [];
      this.stCrystals = [
        { x: 734, y: 374, collected: false, color: 0x38bdf8 },
        { x: 920, y: 472, collected: false, color: 0xfbbf24 },
      ];
    } else if (this.gameId === 'x_galaga') {
      this.sandboxActionHint.setText('Mueve la nave, dispara con [ESPACIO/Clic] y prueba la Bomba EMP con [B]');
      this.xgShip = { x: 734, y: 498 };
      this.xgBullets = [];
      this.xgDrones = [
        { x: 560, y: 220, vx: 90, alive: true },
        { x: 734, y: 250, vx: -95, alive: true },
        { x: 900, y: 220, vx: 85, alive: true },
      ];
      this.xgEmpPulse = 0;

      const empBtn = this.add
        .rectangle(976, 514, 130, 30, 0x9f1239, 0.94)
        .setStrokeStyle(1.4, 0xfb7185)
        .setInteractive({ useHandCursor: true })
        .setDepth(11);
      const empTxt = this.add
        .text(976, 514, '⚡ BOMBA [B]', {
          fontSize: '10.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#ffffff',
        })
        .setOrigin(0.5)
        .setDepth(12);
      empBtn.on('pointerdown', () => this.triggerXgEmp());
      this.sandboxButtonZones.push(empBtn, empTxt);
    } else if (this.gameId === 'arkanoid') {
      this.sandboxActionHint.setText('Mueve el paddle [A/D o Ratón] y lanza la bola con [ESPACIO/Clic]');
      this.arkPaddle = { x: 734, y: 500, w: 128 };
      this.arkBall = { x: 734, y: 480, vx: 0, vy: 0, launched: false };
      const cols = [0xef4444, 0xf59e0b, 0x22c55e, 0x38bdf8, 0xa855f7, 0xec4899];
      this.arkBricks = cols.map((c, idx) => ({
        x: 504 + idx * 92,
        y: 226,
        w: 80,
        h: 26,
        color: c,
        alive: true,
      }));
    } else if (this.gameId === 'cyber_pac') {
      this.sandboxActionHint.setText('Usa [WASD / Flechas] para recorrer el circuito, comer puntos y el Orbe Grande');
      this.cpPac = { x: 520, y: 230, dirX: 1, dirY: 0, mouth: 0 };
      this.cpGhost = { x: 948, y: 448, dirX: -1, scared: 0 };
      this.cpDots = [
        { x: 620, y: 230, big: false, eaten: false },
        { x: 734, y: 230, big: false, eaten: false },
        { x: 848, y: 230, big: false, eaten: false },
        { x: 948, y: 230, big: true, eaten: false },
        { x: 948, y: 339, big: false, eaten: false },
        { x: 734, y: 448, big: false, eaten: false },
        { x: 520, y: 339, big: false, eaten: false },
      ];
    } else if (this.gameId === 'neon_dash') {
      this.sandboxActionHint.setText('Pulsa [ESPACIO / W / Clic] para saltar pinchos e impulsarte en el orbe amarillo');
      this.ndCube = { x: 520, y: 468, vy: 0, grounded: true, rot: 0, flash: 0 };
      this.ndScroll = 0;
      this.ndOrbUsed = false;
    } else if (this.gameId === 'road_fighter') {
      this.sandboxActionHint.setText('Cambia de carril [A/D], acelera [W] y activa Nitro con [ESPACIO]');
      this.rfCar = { lane: 1, x: 734, speed: 130, nitro: 0 };
      this.rfScroll = 0;
      this.rfPickups = [
        { lane: 0, y: 220, kind: 'fuel', taken: false },
        { lane: 2, y: 340, kind: 'traffic', taken: false },
      ];
    } else if (this.gameId === 'stickman_duelist') {
      this.sandboxActionHint.setText('Muévete [A/D/W], ataca al muñeco con [F/Clic] y lanza Especial [ESPACIO/E]');
      this.sdPlayer = { x: 590, y: 472, vx: 0, vy: 0, grounded: true, facing: 1, swing: 0, spec: 0 };
      this.sdDummy = { x: 850, y: 472, vx: 0, flash: 0 };
    } else if (this.gameId === 'neon_parkour') {
      this.sandboxActionHint.setText('Corre [A/D], deslízate bajo el láser [S/▼] y haz Dash aéreo con [SHIFT/E]');
      this.npRunner = { x: 475, y: 478, vx: 0, vy: 0, grounded: true, slide: 0, dash: 0, facing: 1 };
    } else if (this.gameId === 'core_defense') {
      this.sandboxActionHint.setText('Haz clic en un nodo circular libre para construir, y prueba [Q] Bomba o [E] Escudo');
      this.cdNodes = [
        { x: 614, y: 339, built: false, cd: 0 },
        { x: 854, y: 339, built: false, cd: 0 },
      ];
      this.cdDrones = [
        { angle: 0, hp: 2, maxHp: 2, alive: true },
        { angle: Math.PI, hp: 2, maxHp: 2, alive: true },
      ];
      this.cdLasers = [];
      this.cdShield = 0;
      this.cdBomb = 0;

      const bombBtn = this.add
        .rectangle(942, 514, 102, 30, 0x9f1239, 0.94)
        .setStrokeStyle(1.4, 0xfb7185)
        .setInteractive({ useHandCursor: true })
        .setDepth(11);
      const bombTxt = this.add
        .text(942, 514, '💣 BOMBA [Q]', {
          fontSize: '10px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#ffffff',
        })
        .setOrigin(0.5)
        .setDepth(12);
      bombBtn.on('pointerdown', () => this.triggerCdSkill('bomb'));

      const shieldBtn = this.add
        .rectangle(828, 514, 112, 30, 0x0369a1, 0.94)
        .setStrokeStyle(1.4, 0x38bdf8)
        .setInteractive({ useHandCursor: true })
        .setDepth(11);
      const shieldTxt = this.add
        .text(828, 514, '🛡 ESCUDO [E]', {
          fontSize: '10px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#ffffff',
        })
        .setOrigin(0.5)
        .setDepth(12);
      shieldBtn.on('pointerdown', () => this.triggerCdSkill('shield'));

      this.sandboxButtonZones.push(bombBtn, bombTxt, shieldBtn, shieldTxt);
    } else if (this.gameId === 'bubble_shooter') {
      this.sandboxActionHint.setText('Apunta con el ratón, cambia color [Q/Clic Der] y dispara [Clic/ESPACIO]');
      this.bsAimAngle = -Math.PI / 2;
      this.bsActiveColor = 0x38bdf8;
      this.bsNextColor = 0xf43f5e;
      this.bsShot = null;
      this.bsGrid = [
        { x: 644, y: 210, color: 0x38bdf8, alive: true },
        { x: 688, y: 210, color: 0x38bdf8, alive: true },
        { x: 778, y: 210, color: 0xf43f5e, alive: true },
        { x: 822, y: 210, color: 0xf43f5e, alive: true },
        { x: 733, y: 248, color: 0x22c55e, alive: true },
      ];

      const swapBtn = this.add
        .rectangle(512, 504, 146, 32, 0x1e293b, 0.95)
        .setStrokeStyle(1.4, 0xfbbf24)
        .setInteractive({ useHandCursor: true })
        .setDepth(11);
      const swapTxt = this.add
        .text(512, 504, '🔄 CAMBIAR [Q]', {
          fontSize: '10.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#fde047',
        })
        .setOrigin(0.5)
        .setDepth(12);
      swapBtn.on('pointerdown', () => this.swapBubbleColors());
      this.sandboxButtonZones.push(swapBtn, swapTxt);
    } else if (this.gameId === 'voxel_craft') {
      this.sandboxActionHint.setText('Muévete [Flechas ← → + Espacio], mina [Clic Izq] y coloca [Clic Der / E] (Cámara 3D: WASD)');
      this.vcPlayer = { x: 530, y: 472, vx: 0, vy: 0, grounded: true, facing: 1 };
      this.vcBlocks = [
        { col: 7, row: 1, kind: 'stone' },
        { col: 8, row: 1, kind: 'diamond' },
        { col: 9, row: 1, kind: 'stone' },
        { col: 8, row: 2, kind: 'grass' },
      ];
    }
  }

  private getDichopticPalette() {
    const isLeft = GameConfig.clinical.amblyopicEye === 'LEFT';
    const ambColor = isLeft ? 0xf43f5e : 0x06b6d4;
    const fellowColor = isLeft ? 0x06b6d4 : 0xf43f5e;
    const fellowAlpha = Math.max(0.32, GameConfig.clinical.fellowEyeContrast / 100);
    return { ambColor, fellowColor, fellowAlpha };
  }

  private handleSandboxPointerMove(px: number, py: number): void {
    if (this.gameId === 'x_galaga') {
      if (Math.abs(px - this.xgShip.x) > 8) {
        this.markStepDone(0, '✓ ¡Nave controlada!');
      }
      this.xgShip.x = Phaser.Math.Clamp(px, SANDBOX.left + 40, SANDBOX.right - 40);
    } else if (this.gameId === 'arkanoid') {
      if (Math.abs(px - this.arkPaddle.x) > 8) {
        this.markStepDone(0, '✓ ¡Paddle controlado!');
      }
      this.arkPaddle.x = Phaser.Math.Clamp(px, SANDBOX.left + 76, SANDBOX.right - 76);
      if (!this.arkBall.launched) {
        this.arkBall.x = this.arkPaddle.x;
      }
    } else if (this.gameId === 'bubble_shooter') {
      const cannonX = SANDBOX.cx;
      const cannonY = 502;
      if (py < cannonY - 14) {
        const nextAngle = Phaser.Math.Clamp(Math.atan2(py - cannonY, px - cannonX), -Math.PI + 0.22, -0.22);
        if (Math.abs(nextAngle - this.bsAimAngle) > 0.05) {
          this.markStepDone(0, '✓ ¡Mira láser orientada!');
        }
        this.bsAimAngle = nextAngle;
      }
    }
  }

  private handleSandboxPointerDown(pointer: Phaser.Input.Pointer): void {
    const px = pointer.x;
    const py = pointer.y;

    if (this.gameId === 'space_treasure') {
      // If clicking near a crystal, fire towards it or collect
      this.fireSpaceLaser();
    } else if (this.gameId === 'x_galaga') {
      this.fireXgLaser();
    } else if (this.gameId === 'arkanoid') {
      this.launchArkBall();
    } else if (this.gameId === 'neon_dash') {
      this.triggerNdJump();
    } else if (this.gameId === 'stickman_duelist') {
      if (pointer.rightButtonDown()) {
        this.triggerSdSpecial();
      } else {
        this.triggerSdSwing();
      }
    } else if (this.gameId === 'core_defense') {
      let clickedNode = false;
      for (const n of this.cdNodes) {
        if (Math.hypot(px - n.x, py - n.y) <= 36) {
          clickedNode = true;
          if (!n.built) {
            n.built = true;
            SoundSystem.getInstance().playCoreBuild(false);
            this.spawnSparks(n.x, n.y, 0x22d3ee, 14);
            this.markStepDone(0, '✓ ¡Torreta construida!');
          }
        }
      }
      if (!clickedNode && py < 486) {
        // Helpful hint flash on nearest unbuilt node
        const unbuilt = this.cdNodes.find((n) => !n.built);
        if (unbuilt) {
          this.spawnSparks(unbuilt.x, unbuilt.y, 0xfbbf24, 6);
        }
      }
    } else if (this.gameId === 'bubble_shooter') {
      if (pointer.rightButtonDown()) {
        this.swapBubbleColors();
      } else if (py < 486) {
        this.handleSandboxPointerMove(px, py);
        this.fireBubbleShot();
      }
    } else if (this.gameId === 'voxel_craft') {
      const tileSize = 36;
      const originX = SANDBOX.left + 44;
      const floorY = 502;
      const col = Math.floor((px - originX) / tileSize);
      const row = Math.floor((floorY - py) / tileSize) + 1;

      if (pointer.rightButtonDown()) {
        if (col >= 0 && col <= 15 && row >= 1 && row <= 8) {
          const exists = this.vcBlocks.some((b) => b.col === col && b.row === row);
          if (!exists) {
            this.vcBlocks.push({ col, row, kind: 'planks' });
            SoundSystem.getInstance().playCoreBuild(false);
            this.spawnSparks(originX + (col + 0.5) * tileSize, floorY - (row - 0.5) * tileSize, 0xfbbf24, 10);
            this.markStepDone(2, '✓ ¡Bloque colocado!');
          }
        }
      } else {
        const idx = this.vcBlocks.findIndex((b) => b.col === col && b.row === row);
        if (idx >= 0) {
          const b = this.vcBlocks[idx];
          this.vcBlocks.splice(idx, 1);
          SoundSystem.getInstance().playArkanoidBrickHit(1.1);
          this.spawnSparks(
            originX + (b.col + 0.5) * tileSize,
            floorY - (b.row - 0.5) * tileSize,
            b.kind === 'diamond' ? 0x22d3ee : 0x94a3b8,
            14
          );
          this.markStepDone(1, '✓ ¡Bloque minado!');
        }
      }
    }
  }

  // --- Action Triggers ---
  private fireSpaceLaser(): void {
    if (this.stPlayer.cd > 0) return;
    this.stPlayer.cd = 0.22;
    this.stLasers.push({
      x: this.stPlayer.x + this.stPlayer.facing * 20,
      y: this.stPlayer.y - 18,
      vx: this.stPlayer.facing * 520,
    });
    SoundSystem.getInstance().playLaserShot();
    this.markStepDone(2, '✓ ¡Láser disparado!');
  }

  private fireXgLaser(): void {
    this.xgBullets.push({ x: this.xgShip.x, y: this.xgShip.y - 24 });
    SoundSystem.getInstance().playGalagaLaser();
  }

  private triggerXgEmp(): void {
    this.xgEmpPulse = 1;
    SoundSystem.getInstance().playCoreEmp();
    this.spawnSparks(this.xgShip.x, this.xgShip.y - 20, 0x38bdf8, 18);
    this.xgDrones.forEach((d) => {
      if (d.alive) {
        d.alive = false;
        this.spawnSparks(d.x, d.y, 0xf43f5e, 14);
      }
    });
    this.markStepDone(1, '✓ ¡Drones derribados!');
    this.markStepDone(2, '✓ ¡Bomba EMP activada!');
  }

  private launchArkBall(): void {
    if (this.arkBall.launched) return;
    this.arkBall.launched = true;
    this.arkBall.vx = 210;
    this.arkBall.vy = -310;
    SoundSystem.getInstance().playArkanoidPaddleHit();
    this.markStepDone(1, '✓ ¡Bola lanzada!');
  }

  private triggerNdJump(): void {
    if (this.ndCube.grounded) {
      this.ndCube.vy = -440;
      this.ndCube.grounded = false;
      SoundSystem.getInstance().playDashJump();
      this.markStepDone(0, '✓ ¡Salto realizado!');
    } else {
      // Check yellow jump orb near center-right
      const orbX = 780;
      const orbY = 398;
      if (Math.hypot(this.ndCube.x - orbX, this.ndCube.y - orbY) < 95) {
        this.ndCube.vy = -420;
        this.ndOrbUsed = true;
        SoundSystem.getInstance().playDashOrb(true);
        this.spawnSparks(orbX, orbY, 0xfbbf24, 14);
        this.markStepDone(2, '✓ ¡Impulso de Orbe!');
      } else {
        this.markStepDone(1, '✓ ¡Control aéreo!');
      }
    }
  }

  private triggerSdSwing(): void {
    if (this.sdPlayer.swing > 0) return;
    this.sdPlayer.swing = 0.24;
    SoundSystem.getInstance().playStickSwing(false);
    if (Math.abs(this.sdPlayer.x - this.sdDummy.x) < 96) {
      this.sdDummy.vx = (this.sdDummy.x >= this.sdPlayer.x ? 1 : -1) * 240;
      this.sdDummy.flash = 0.2;
      SoundSystem.getInstance().playStickHit(false);
      this.spawnSparks(this.sdDummy.x, this.sdDummy.y - 24, 0xfbbf24, 14);
      this.markStepDone(1, '✓ ¡Golpe acertado!');
    }
  }

  private triggerSdSpecial(): void {
    if (this.sdPlayer.spec > 0) return;
    this.sdPlayer.spec = 0.45;
    SoundSystem.getInstance().playStickSpecial();
    this.spawnSparks(this.sdPlayer.x, this.sdPlayer.y - 26, 0xfbbf24, 18);
    if (Math.abs(this.sdPlayer.x - this.sdDummy.x) < 170) {
      this.sdDummy.vx = (this.sdDummy.x >= this.sdPlayer.x ? 1 : -1) * 320;
      this.sdDummy.flash = 0.25;
      SoundSystem.getInstance().playStickHit(true);
    }
    this.markStepDone(2, '✓ ¡Ataque Especial!');
  }

  private triggerCdSkill(kind: 'bomb' | 'shield'): void {
    if (kind === 'bomb') {
      this.cdBomb = 1;
      SoundSystem.getInstance().playCoreEmp();
      this.spawnSparks(SANDBOX.cx, SANDBOX.cy, 0xf43f5e, 18);
    } else {
      this.cdShield = 2.4;
      SoundSystem.getInstance().playCoreShield();
      this.spawnSparks(SANDBOX.cx, SANDBOX.cy, 0x38bdf8, 16);
    }
    this.markStepDone(2, kind === 'bomb' ? '✓ ¡Bomba Orbital!' : '✓ ¡Escudo Activo!');
  }

  private swapBubbleColors(): void {
    const tmp = this.bsActiveColor;
    this.bsActiveColor = this.bsNextColor;
    this.bsNextColor = tmp;
    SoundSystem.getInstance().playButtonClick();
    this.markStepDone(1, '✓ ¡Color intercambiado!');
  }

  private fireBubbleShot(): void {
    if (this.bsShot) return;
    const speed = 560;
    this.bsShot = {
      x: SANDBOX.cx,
      y: 502,
      vx: Math.cos(this.bsAimAngle) * speed,
      vy: Math.sin(this.bsAimAngle) * speed,
      color: this.bsActiveColor,
    };
    SoundSystem.getInstance().playCoreLaser();
  }

  update(_time: number, rawDelta: number): void {
    const dt = Math.min(rawDelta, 34) * 0.001;
    this.elapsed += dt;

    if (Phaser.Input.Keyboard.JustDown(this.keys.enter)) {
      SoundSystem.getInstance().playButtonClick();
      this.launchMainGame();
      return;
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.esc)) {
      SoundSystem.getInstance().playButtonClick();
      this.scene.start(this.backScene, this.backData);
      return;
    }

    this.updateSandbox(dt);
    this.updateSparks(dt);
    this.renderSandbox();
  }

  private updateSparks(dt: number): void {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life -= dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      if (sp.life <= 0) this.sparks.splice(i, 1);
    }
  }

  private updateSandbox(dt: number): void {
    const leftDown = this.keys.a.isDown || this.keys.left.isDown;
    const rightDown = this.keys.d.isDown || this.keys.right.isDown;
    const upJust = Phaser.Input.Keyboard.JustDown(this.keys.w) || Phaser.Input.Keyboard.JustDown(this.keys.up);
    const spaceJust = Phaser.Input.Keyboard.JustDown(this.keys.space);

    if (this.gameId === 'space_treasure') {
      const p = this.stPlayer;
      if (p.cd > 0) p.cd = Math.max(0, p.cd - dt);
      if (leftDown && !rightDown) {
        p.vx = -230;
        p.facing = -1;
        this.markStepDone(0, '✓ ¡Explorador movido!');
      } else if (rightDown && !leftDown) {
        p.vx = 230;
        p.facing = 1;
        this.markStepDone(0, '✓ ¡Explorador movido!');
      } else {
        p.vx *= Math.pow(0.82, dt * 60);
      }

      if (upJust && p.grounded) {
        p.vy = -480;
        p.grounded = false;
        SoundSystem.getInstance().playDashJump();
        this.markStepDone(1, '✓ ¡Salto propulsor!');
      }

      if (spaceJust || Phaser.Input.Keyboard.JustDown(this.keys.f)) {
        this.fireSpaceLaser();
      }

      p.vy += 1200 * dt;
      p.x = Phaser.Math.Clamp(p.x + p.vx * dt, SANDBOX.left + 32, SANDBOX.right - 32);
      p.y += p.vy * dt;

      // Elevated platform at x: 634..834, y: 400
      if (p.vy >= 0 && p.x >= 634 && p.x <= 834 && p.y >= 398 && p.y <= 416) {
        p.y = 398;
        p.vy = 0;
        p.grounded = true;
      } else if (p.y >= 486) {
        p.y = 486;
        p.vy = 0;
        p.grounded = true;
      }

      for (let i = this.stLasers.length - 1; i >= 0; i--) {
        const l = this.stLasers[i];
        l.x += l.vx * dt;
        if (l.x < SANDBOX.left + 10 || l.x > SANDBOX.right - 10) {
          this.stLasers.splice(i, 1);
          continue;
        }
        for (const c of this.stCrystals) {
          if (!c.collected && Math.hypot(l.x - c.x, l.y - c.y) < 28) {
            c.collected = true;
            SoundSystem.getInstance().playTargetFound();
            this.spawnSparks(c.x, c.y, c.color, 16);
            this.markStepDone(2, '✓ ¡Cristal encontrado!');
          }
        }
      }

      for (const c of this.stCrystals) {
        if (!c.collected && Math.hypot(p.x - c.x, p.y - 18 - c.y) < 34) {
          c.collected = true;
          SoundSystem.getInstance().playTargetFound();
          this.spawnSparks(c.x, c.y, c.color, 16);
          this.markStepDone(2, '✓ ¡Cristal recolectado!');
        }
      }
    } else if (this.gameId === 'x_galaga') {
      if (leftDown) {
        this.xgShip.x = Math.max(SANDBOX.left + 40, this.xgShip.x - 320 * dt);
        this.markStepDone(0, '✓ ¡Nave controlada!');
      }
      if (rightDown) {
        this.xgShip.x = Math.min(SANDBOX.right - 40, this.xgShip.x + 320 * dt);
        this.markStepDone(0, '✓ ¡Nave controlada!');
      }
      if (spaceJust) this.fireXgLaser();
      if (Phaser.Input.Keyboard.JustDown(this.keys.b)) this.triggerXgEmp();

      if (this.xgEmpPulse > 0) this.xgEmpPulse = Math.max(0, this.xgEmpPulse - dt * 1.8);

      for (const d of this.xgDrones) {
        if (!d.alive) continue;
        d.x += d.vx * dt;
        if (d.x < SANDBOX.left + 48 || d.x > SANDBOX.right - 48) d.vx *= -1;
      }

      for (let i = this.xgBullets.length - 1; i >= 0; i--) {
        const b = this.xgBullets[i];
        b.y -= 480 * dt;
        if (b.y < SANDBOX.top + 16) {
          this.xgBullets.splice(i, 1);
          continue;
        }
        for (const d of this.xgDrones) {
          if (d.alive && Math.hypot(b.x - d.x, b.y - d.y) < 26) {
            d.alive = false;
            this.xgBullets.splice(i, 1);
            SoundSystem.getInstance().playGalagaExplosion();
            this.spawnSparks(d.x, d.y, 0xfbbf24, 14);
            this.markStepDone(1, '✓ ¡Dron destruido!');
            break;
          }
        }
      }
    } else if (this.gameId === 'arkanoid') {
      if (leftDown) {
        this.arkPaddle.x = Math.max(SANDBOX.left + 76, this.arkPaddle.x - 380 * dt);
        this.markStepDone(0, '✓ ¡Paddle controlado!');
      }
      if (rightDown) {
        this.arkPaddle.x = Math.min(SANDBOX.right - 76, this.arkPaddle.x + 380 * dt);
        this.markStepDone(0, '✓ ¡Paddle controlado!');
      }
      if (spaceJust) this.launchArkBall();

      const ball = this.arkBall;
      if (!ball.launched) {
        ball.x = this.arkPaddle.x;
        ball.y = this.arkPaddle.y - 20;
      } else {
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;

        if (ball.x < SANDBOX.left + 14) {
          ball.x = SANDBOX.left + 14;
          ball.vx = Math.abs(ball.vx);
        }
        if (ball.x > SANDBOX.right - 14) {
          ball.x = SANDBOX.right - 14;
          ball.vx = -Math.abs(ball.vx);
        }
        if (ball.y < SANDBOX.top + 18) {
          ball.y = SANDBOX.top + 18;
          ball.vy = Math.abs(ball.vy);
        }

        // Paddle bounce
        if (
          ball.vy > 0 &&
          ball.y >= this.arkPaddle.y - 16 &&
          ball.y <= this.arkPaddle.y + 10 &&
          Math.abs(ball.x - this.arkPaddle.x) <= this.arkPaddle.w / 2 + 8
        ) {
          const offset = (ball.x - this.arkPaddle.x) / (this.arkPaddle.w / 2);
          ball.vx = offset * 280;
          ball.vy = -Math.abs(ball.vy);
          SoundSystem.getInstance().playArkanoidPaddleHit();
          this.markStepDone(2, '✓ ¡Rebote perfecto!');
        }

        // Brick collision
        for (const br of this.arkBricks) {
          if (
            br.alive &&
            Math.abs(ball.x - br.x) <= br.w / 2 + 10 &&
            Math.abs(ball.y - br.y) <= br.h / 2 + 10
          ) {
            br.alive = false;
            ball.vy *= -1;
            SoundSystem.getInstance().playArkanoidBrickHit();
            this.spawnSparks(br.x, br.y, br.color, 14);
            this.markStepDone(2, '✓ ¡Ladrillo destruido!');
            break;
          }
        }

        // Safe reset if ball drops below paddle in tutorial
        if (ball.y > SANDBOX.bottom - 10) {
          ball.launched = false;
          ball.x = this.arkPaddle.x;
          ball.y = this.arkPaddle.y - 20;
        }
      }
    } else if (this.gameId === 'cyber_pac') {
      const pac = this.cpPac;
      pac.mouth += dt * 10;
      let turned = false;
      if (leftDown) {
        pac.dirX = -1;
        pac.dirY = 0;
        turned = true;
      } else if (rightDown) {
        pac.dirX = 1;
        pac.dirY = 0;
        turned = true;
      } else if (this.keys.w.isDown || this.keys.up.isDown) {
        pac.dirX = 0;
        pac.dirY = -1;
        turned = true;
      } else if (this.keys.s.isDown || this.keys.down.isDown) {
        pac.dirX = 0;
        pac.dirY = 1;
        turned = true;
      }
      if (turned) this.markStepDone(0, '✓ ¡Dirección cambiada!');

      pac.x = Phaser.Math.Clamp(pac.x + pac.dirX * 185 * dt, 500, 968);
      pac.y = Phaser.Math.Clamp(pac.y + pac.dirY * 185 * dt, 215, 465);

      for (const dot of this.cpDots) {
        if (!dot.eaten && Math.hypot(pac.x - dot.x, pac.y - dot.y) < 26) {
          dot.eaten = true;
          if (dot.big) {
            this.cpGhost.scared = 5;
            SoundSystem.getInstance().playPacPowerPellet();
            this.spawnSparks(dot.x, dot.y, 0xc084fc, 16);
            this.markStepDone(2, '✓ ¡Fantasma vulnerable!');
          } else {
            SoundSystem.getInstance().playPacDot();
            this.spawnSparks(dot.x, dot.y, 0x38bdf8, 8);
            this.markStepDone(1, '✓ ¡Datos recogidos!');
          }
        }
      }

      if (this.cpGhost.scared > 0) this.cpGhost.scared = Math.max(0, this.cpGhost.scared - dt);
      this.cpGhost.x += this.cpGhost.dirX * 80 * dt;
      if (this.cpGhost.x < 530 || this.cpGhost.x > 940) this.cpGhost.dirX *= -1;
    } else if (this.gameId === 'neon_dash') {
      this.ndScroll = (this.ndScroll + 210 * dt) % 640;
      const c = this.ndCube;
      if (spaceJust || upJust || this.keys.w.isDown) {
        if (c.grounded) {
          this.triggerNdJump();
        } else if (this.keys.space.isDown || this.keys.w.isDown) {
          this.markStepDone(1, '✓ ¡Pulsación sostenida!');
        }
      }
      if (spaceJust || upJust) {
        const orbX = 780;
        const orbY = 398;
        if (!c.grounded && Math.hypot(c.x - orbX, c.y - orbY) < 95) {
          c.vy = -420;
          this.ndOrbUsed = true;
          SoundSystem.getInstance().playDashOrb(true);
          this.spawnSparks(orbX, orbY, 0xfbbf24, 14);
          this.markStepDone(2, '✓ ¡Impulso de Orbe!');
        }
      }

      c.vy += 1300 * dt;
      c.y += c.vy * dt;
      if (c.y >= 468) {
        c.y = 468;
        c.vy = 0;
        c.grounded = true;
        c.rot = 0;
      } else {
        c.rot += dt * 7;
      }

      // Gently nudge cube forward across the mini loop and wrap
      c.x += 135 * dt;
      if (c.x > SANDBOX.right - 36) {
        c.x = SANDBOX.left + 44;
        this.ndOrbUsed = false;
      }

      // Spike gentle flash (non-punishing)
      const spikeX = 650;
      if (Math.abs(c.x - spikeX) < 18 && c.y > 442 && c.flash <= 0) {
        c.flash = 0.4;
        this.spawnSparks(c.x, c.y, 0xf43f5e, 8);
      }
      if (c.flash > 0) c.flash = Math.max(0, c.flash - dt);
    } else if (this.gameId === 'road_fighter') {
      if (Phaser.Input.Keyboard.JustDown(this.keys.a) || Phaser.Input.Keyboard.JustDown(this.keys.left)) {
        this.rfCar.lane = Math.max(0, this.rfCar.lane - 1);
        this.markStepDone(0, '✓ ¡Cambio de carril!');
      }
      if (Phaser.Input.Keyboard.JustDown(this.keys.d) || Phaser.Input.Keyboard.JustDown(this.keys.right)) {
        this.rfCar.lane = Math.min(2, this.rfCar.lane + 1);
        this.markStepDone(0, '✓ ¡Cambio de carril!');
      }
      if (this.keys.w.isDown || this.keys.up.isDown) {
        this.rfCar.speed = Math.min(340, this.rfCar.speed + 240 * dt);
        this.markStepDone(1, '✓ ¡Acelerando!');
      } else {
        this.rfCar.speed = Math.max(130, this.rfCar.speed - 140 * dt);
      }
      if (spaceJust) {
        this.rfCar.nitro = 1.1;
        SoundSystem.getInstance().playRoadBoost();
        this.spawnSparks(this.rfCar.x, 488, 0xfbbf24, 14);
        this.markStepDone(2, '✓ ¡Turbo Nitro!');
      }
      if (this.rfCar.nitro > 0) this.rfCar.nitro = Math.max(0, this.rfCar.nitro - dt);

      const laneXs = [624, 734, 844];
      this.rfCar.x = Phaser.Math.Linear(this.rfCar.x, laneXs[this.rfCar.lane], dt * 14);
      const effSpeed = this.rfCar.speed + (this.rfCar.nitro > 0 ? 190 : 0);
      this.rfScroll = (this.rfScroll + effSpeed * dt) % 64;

      for (const pk of this.rfPickups) {
        pk.y += (effSpeed * 0.55) * dt;
        if (pk.y > SANDBOX.bottom - 20) {
          pk.y = SANDBOX.top + 36;
          pk.taken = false;
        }
        const pkX = laneXs[pk.lane];
        if (!pk.taken && Math.hypot(this.rfCar.x - pkX, 464 - pk.y) < 36) {
          pk.taken = true;
          if (pk.kind === 'fuel') {
            SoundSystem.getInstance().playRoadFuel();
            this.spawnSparks(pkX, pk.y, 0x34d399, 12);
          } else {
            this.spawnSparks(pkX, pk.y, 0xf43f5e, 10);
          }
        }
      }
    } else if (this.gameId === 'stickman_duelist') {
      const p = this.sdPlayer;
      if (p.swing > 0) p.swing = Math.max(0, p.swing - dt);
      if (p.spec > 0) p.spec = Math.max(0, p.spec - dt);

      if (leftDown && !rightDown) {
        p.vx = -230;
        p.facing = -1;
        this.markStepDone(0, '✓ ¡Movimiento!');
      } else if (rightDown && !leftDown) {
        p.vx = 230;
        p.facing = 1;
        this.markStepDone(0, '✓ ¡Movimiento!');
      } else {
        p.vx *= Math.pow(0.84, dt * 60);
      }

      if (upJust && p.grounded) {
        p.vy = -460;
        p.grounded = false;
        this.markStepDone(0, '✓ ¡Salto!');
      }
      if (Phaser.Input.Keyboard.JustDown(this.keys.f)) this.triggerSdSwing();
      if (spaceJust || Phaser.Input.Keyboard.JustDown(this.keys.e)) this.triggerSdSpecial();

      p.vy += 1200 * dt;
      p.x = Phaser.Math.Clamp(p.x + p.vx * dt, SANDBOX.left + 50, SANDBOX.right - 50);
      p.y += p.vy * dt;
      if (p.y >= 472) {
        p.y = 472;
        p.vy = 0;
        p.grounded = true;
      }

      if (this.sdDummy.flash > 0) this.sdDummy.flash = Math.max(0, this.sdDummy.flash - dt);
      this.sdDummy.x += this.sdDummy.vx * dt;
      this.sdDummy.vx *= Math.pow(0.86, dt * 60);
      this.sdDummy.x = Phaser.Math.Linear(this.sdDummy.x, 850, dt * 2.5);
    } else if (this.gameId === 'neon_parkour') {
      const r = this.npRunner;
      if (r.slide > 0) r.slide = Math.max(0, r.slide - dt);
      if (r.dash > 0) r.dash = Math.max(0, r.dash - dt);

      if (leftDown && !rightDown) {
        r.vx = -240;
        r.facing = -1;
        this.markStepDone(0, '✓ ¡Carrera!');
      } else if (rightDown && !leftDown) {
        r.vx = 240;
        r.facing = 1;
        this.markStepDone(0, '✓ ¡Carrera!');
      } else if (r.dash <= 0) {
        r.vx *= Math.pow(0.84, dt * 60);
      }

      if ((upJust || spaceJust) && r.grounded) {
        r.vy = -470;
        r.grounded = false;
        SoundSystem.getInstance().playDashJump();
        this.markStepDone(0, '✓ ¡Salto Parkour!');
      }

      if (this.keys.s.isDown || this.keys.down.isDown) {
        r.slide = 0.25;
        this.markStepDone(1, '✓ ¡Deslizamiento bajo!');
      }

      if (
        Phaser.Input.Keyboard.JustDown(this.keys.shift) ||
        Phaser.Input.Keyboard.JustDown(this.keys.e)
      ) {
        r.dash = 0.22;
        r.vx = r.facing * 460;
        r.vy = Math.min(r.vy, 0);
        SoundSystem.getInstance().playDashSpeedBoost();
        this.spawnSparks(r.x, r.y - 20, 0xc084fc, 12);
        this.markStepDone(2, '✓ ¡Dash Aéreo!');
      }

      r.vy += (r.dash > 0 ? 200 : 1200) * dt;
      r.x = Phaser.Math.Clamp(r.x + r.vx * dt, SANDBOX.left + 36, SANDBOX.right - 36);
      r.y += r.vy * dt;
      if (r.y >= 478) {
        r.y = 478;
        r.vy = 0;
        r.grounded = true;
      }
    } else if (this.gameId === 'core_defense') {
      if (Phaser.Input.Keyboard.JustDown(this.keys.one)) {
        const free = this.cdNodes.find((n) => !n.built);
        if (free) {
          free.built = true;
          SoundSystem.getInstance().playCoreBuild(false);
          this.spawnSparks(free.x, free.y, 0x22d3ee, 14);
          this.markStepDone(0, '✓ ¡Torreta construida!');
        }
      }
      if (Phaser.Input.Keyboard.JustDown(this.keys.q)) this.triggerCdSkill('bomb');
      if (Phaser.Input.Keyboard.JustDown(this.keys.e)) this.triggerCdSkill('shield');

      if (this.cdShield > 0) this.cdShield = Math.max(0, this.cdShield - dt);
      if (this.cdBomb > 0) this.cdBomb = Math.max(0, this.cdBomb - dt);

      for (const d of this.cdDrones) {
        d.angle += dt * 0.95;
        if (!d.alive && Math.random() < 0.015) {
          d.alive = true;
          d.hp = d.maxHp;
        }
      }

      for (const n of this.cdNodes) {
        if (!n.built) continue;
        if (n.cd > 0) n.cd -= dt;
        if (n.cd <= 0) {
          const target = this.cdDrones.find((d) => d.alive);
          if (target) {
            const dx = SANDBOX.cx + Math.cos(target.angle) * 165;
            const dy = SANDBOX.cy + Math.sin(target.angle) * 145;
            n.cd = 0.72;
            this.cdLasers.push({ x1: n.x, y1: n.y, x2: dx, y2: dy, life: 0.16 });
            SoundSystem.getInstance().playCoreLaser();
            target.hp -= 1;
            if (target.hp <= 0) {
              target.alive = false;
              this.spawnSparks(dx, dy, 0xfbbf24, 14);
              this.markStepDone(1, '✓ ¡Dron interceptado!');
            }
          }
        }
      }

      for (let i = this.cdLasers.length - 1; i >= 0; i--) {
        this.cdLasers[i].life -= dt;
        if (this.cdLasers[i].life <= 0) this.cdLasers.splice(i, 1);
      }
    } else if (this.gameId === 'bubble_shooter') {
      if (leftDown) {
        this.bsAimAngle = Math.max(-Math.PI + 0.22, this.bsAimAngle - dt * 1.45);
        this.markStepDone(0, '✓ ¡Mira orientada!');
      }
      if (rightDown) {
        this.bsAimAngle = Math.min(-0.22, this.bsAimAngle + dt * 1.45);
        this.markStepDone(0, '✓ ¡Mira orientada!');
      }
      if (Phaser.Input.Keyboard.JustDown(this.keys.q)) this.swapBubbleColors();
      if (spaceJust) this.fireBubbleShot();

      if (this.bsShot) {
        const s = this.bsShot;
        s.x += s.vx * dt;
        s.y += s.vy * dt;

        if (s.x < SANDBOX.left + 64) {
          s.x = SANDBOX.left + 64;
          s.vx = Math.abs(s.vx);
        }
        if (s.x > SANDBOX.right - 64) {
          s.x = SANDBOX.right - 64;
          s.vx = -Math.abs(s.vx);
        }

        let hit = false;
        for (const b of this.bsGrid) {
          if (b.alive && Math.hypot(s.x - b.x, s.y - b.y) <= 36) {
            hit = true;
            if (b.color === s.color) {
              this.bsGrid.forEach((other) => {
                if (other.alive && other.color === s.color) {
                  other.alive = false;
                  this.spawnSparks(other.x, other.y, other.color, 12);
                }
              });
              SoundSystem.getInstance().playArkanoidBrickHit(1.2);
              this.markStepDone(2, '✓ ¡Grupo explotado!');
            } else {
              SoundSystem.getInstance().playArkanoidPaddleHit();
              this.spawnSparks(s.x, s.y, s.color, 6);
              this.markStepDone(2, '✓ ¡Burbuja lanzada!');
            }
            break;
          }
        }

        if (hit || s.y < SANDBOX.top + 36) {
          this.bsShot = null;
        }
      }
    } else if (this.gameId === 'voxel_craft') {
      const p = this.vcPlayer;
      if (leftDown && !rightDown) {
        p.vx = -220;
        p.facing = -1;
        this.markStepDone(0, '✓ ¡Explorador movido!');
      } else if (rightDown && !leftDown) {
        p.vx = 220;
        p.facing = 1;
        this.markStepDone(0, '✓ ¡Explorador movido!');
      } else {
        p.vx *= Math.pow(0.82, dt * 60);
      }

      if ((upJust || spaceJust) && p.grounded) {
        p.vy = -440;
        p.grounded = false;
        SoundSystem.getInstance().playDashJump();
        this.markStepDone(0, '✓ ¡Salto realizado!');
      }

      if (Phaser.Input.Keyboard.JustDown(this.keys.e)) {
        const tileSize = 36;
        const originX = SANDBOX.left + 44;
        const placeCol = Phaser.Math.Clamp(
          Math.floor((p.x + p.facing * 44 - originX) / tileSize),
          0,
          15
        );
        const exists = this.vcBlocks.some((b) => b.col === placeCol && b.row === 1);
        const targetRow = exists ? 2 : 1;
        if (!this.vcBlocks.some((b) => b.col === placeCol && b.row === targetRow)) {
          this.vcBlocks.push({ col: placeCol, row: targetRow, kind: 'planks' });
          SoundSystem.getInstance().playCoreBuild(false);
          this.spawnSparks(originX + (placeCol + 0.5) * tileSize, 502 - (targetRow - 0.5) * tileSize, 0xfbbf24, 10);
          this.markStepDone(2, '✓ ¡Bloque colocado!');
        }
      }

      p.vy += 1200 * dt;
      p.x = Phaser.Math.Clamp(p.x + p.vx * dt, SANDBOX.left + 48, SANDBOX.right - 48);
      p.y += p.vy * dt;
      if (p.y >= 472) {
        p.y = 472;
        p.vy = 0;
        p.grounded = true;
      }
    }
  }

  private renderSandbox(): void {
    const g = this.sandboxG;
    g.clear();
    const { ambColor, fellowColor, fellowAlpha } = this.getDichopticPalette();

    if (this.gameId === 'space_treasure') {
      // Ground & Platform
      g.fillStyle(0x1e293b, fellowAlpha);
      g.fillRoundedRect(SANDBOX.left + 20, 504, SANDBOX.w - 40, 22, 6);
      g.fillRoundedRect(634, 416, 200, 16, 6);
      g.lineStyle(2, fellowColor, fellowAlpha);
      g.strokeRoundedRect(634, 416, 200, 16, 6);

      // Crystals
      for (const c of this.stCrystals) {
        if (c.collected) continue;
        const bob = Math.sin(this.elapsed * 4 + c.x) * 4;
        g.fillStyle(c.color, 0.25);
        g.fillCircle(c.x, c.y + bob, 22);
        g.fillStyle(c.color, 1);
        g.fillTriangle(c.x, c.y - 16 + bob, c.x - 12, c.y + bob, c.x + 12, c.y + bob);
        g.fillTriangle(c.x, c.y + 16 + bob, c.x - 12, c.y + bob, c.x + 12, c.y + bob);
      }

      // Explorer
      const p = this.stPlayer;
      g.fillStyle(ambColor, 1);
      g.fillRoundedRect(p.x - 12, p.y - 32, 24, 32, 6);
      g.fillCircle(p.x, p.y - 42, 11);
      g.fillStyle(0x38bdf8, 1);
      g.fillRoundedRect(p.x + p.facing * 2 - 4, p.y - 46, 10, 6, 2);

      // Lasers
      g.fillStyle(0xfbbf24, 1);
      for (const l of this.stLasers) {
        g.fillRoundedRect(l.x - 10, l.y - 3, 20, 6, 3);
      }
    } else if (this.gameId === 'x_galaga') {
      // Drones
      for (const d of this.xgDrones) {
        if (!d.alive) continue;
        g.fillStyle(fellowColor, fellowAlpha);
        g.fillCircle(d.x, d.y, 16);
        g.lineStyle(2, 0xffffff, fellowAlpha);
        g.strokeCircle(d.x, d.y, 16);
      }
      // Player Ship
      const s = this.xgShip;
      g.fillStyle(ambColor, 1);
      g.fillTriangle(s.x, s.y - 22, s.x - 20, s.y + 16, s.x + 20, s.y + 16);
      g.fillStyle(0xfde047, 1);
      g.fillCircle(s.x, s.y + 4, 5);
      // Bullets
      g.fillStyle(0xfbbf24, 1);
      for (const b of this.xgBullets) {
        g.fillRect(b.x - 2.5, b.y - 10, 5, 16);
      }
      if (this.xgEmpPulse > 0) {
        g.lineStyle(4, 0x38bdf8, this.xgEmpPulse);
        g.strokeCircle(s.x, s.y, (1 - this.xgEmpPulse) * 420);
      }
    } else if (this.gameId === 'arkanoid') {
      // Bricks
      for (const br of this.arkBricks) {
        if (!br.alive) continue;
        g.fillStyle(br.color, fellowAlpha);
        g.fillRoundedRect(br.x - br.w / 2, br.y - br.h / 2, br.w, br.h, 5);
        g.lineStyle(1.5, 0xffffff, 0.7);
        g.strokeRoundedRect(br.x - br.w / 2, br.y - br.h / 2, br.w, br.h, 5);
      }
      // Paddle
      g.fillStyle(ambColor, 1);
      g.fillRoundedRect(this.arkPaddle.x - this.arkPaddle.w / 2, this.arkPaddle.y - 9, this.arkPaddle.w, 18, 9);
      // Ball
      g.fillStyle(0xfbbf24, 1);
      g.fillCircle(this.arkBall.x, this.arkBall.y, 9);
    } else if (this.gameId === 'cyber_pac') {
      // Circuit walls
      g.lineStyle(3, 0x1d4ed8, fellowAlpha);
      g.strokeRoundedRect(480, 195, 508, 290, 14);
      g.strokeRoundedRect(576, 285, 316, 110, 10);

      for (const d of this.cpDots) {
        if (d.eaten) continue;
        g.fillStyle(d.big ? 0xc084fc : 0xfde047, 1);
        g.fillCircle(d.x, d.y, d.big ? 11 : 5.5);
      }

      // Pac-Hero
      const p = this.cpPac;
      const open = 0.25 + Math.abs(Math.sin(p.mouth)) * 0.45;
      const ang = Math.atan2(p.dirY, p.dirX);
      g.fillStyle(0xfacc15, 1);
      g.slice(p.x, p.y, 17, ang + open, ang + Math.PI * 2 - open, false);
      g.fillPath();

      // Ghost
      const gh = this.cpGhost;
      g.fillStyle(gh.scared > 0 ? 0x3b82f6 : fellowColor, gh.scared > 0 ? 1 : fellowAlpha);
      g.fillCircle(gh.x, gh.y - 3, 15);
      g.fillRect(gh.x - 15, gh.y - 3, 30, 16);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(gh.x - 5, gh.y - 5, 3.5);
      g.fillCircle(gh.x + 5, gh.y - 5, 3.5);
    } else if (this.gameId === 'neon_dash') {
      // Floor
      g.fillStyle(0x0f172a, 1);
      g.fillRect(SANDBOX.left + 20, 488, SANDBOX.w - 40, 34);
      g.lineStyle(2.5, fellowColor, fellowAlpha);
      g.lineBetween(SANDBOX.left + 20, 488, SANDBOX.right - 20, 488);

      // Spike
      g.fillStyle(0xf43f5e, 1);
      g.fillTriangle(650, 444, 632, 488, 668, 488);

      // Yellow Jump Orb
      const orbPulse = 16 + Math.sin(this.elapsed * 6) * 3;
      g.lineStyle(3, 0xfbbf24, this.ndOrbUsed ? 0.4 : 0.95);
      g.strokeCircle(780, 398, orbPulse);
      g.fillStyle(0xfbbf24, 0.3);
      g.fillCircle(780, 398, 12);

      // Cube
      const c = this.ndCube;
      g.fillStyle(c.flash > 0 ? 0xffffff : ambColor, 1);
      g.fillRoundedRect(c.x - 18, c.y - 18, 36, 36, 6);
      g.lineStyle(2, 0xffffff, 0.9);
      g.strokeRoundedRect(c.x - 18, c.y - 18, 36, 36, 6);
    } else if (this.gameId === 'road_fighter') {
      // 3-lane Highway
      g.fillStyle(0x1e293b, 0.96);
      g.fillRect(558, SANDBOX.top + 34, 352, SANDBOX.h - 48);
      g.lineStyle(3, fellowColor, fellowAlpha);
      g.lineBetween(558, SANDBOX.top + 34, 558, SANDBOX.bottom - 14);
      g.lineBetween(910, SANDBOX.top + 34, 910, SANDBOX.bottom - 14);

      // Dashed lane dividers
      g.lineStyle(2.5, 0xf8fafc, 0.45);
      for (let y = SANDBOX.top + 36 + (this.rfScroll % 44); y < SANDBOX.bottom - 20; y += 44) {
        g.lineBetween(679, y, 679, Math.min(y + 20, SANDBOX.bottom - 18));
        g.lineBetween(789, y, 789, Math.min(y + 20, SANDBOX.bottom - 18));
      }

      const laneXs = [624, 734, 844];
      for (const pk of this.rfPickups) {
        if (pk.taken) continue;
        const px = laneXs[pk.lane];
        g.fillStyle(pk.kind === 'fuel' ? 0x10b981 : fellowColor, pk.kind === 'fuel' ? 1 : fellowAlpha);
        g.fillRoundedRect(px - 15, pk.y - 18, 30, 36, 6);
      }

      // Player car
      if (this.rfCar.nitro > 0) {
        g.fillStyle(0xfbbf24, 0.9);
        g.fillTriangle(this.rfCar.x - 9, 496, this.rfCar.x + 9, 496, this.rfCar.x, 524);
      }
      g.fillStyle(ambColor, 1);
      g.fillRoundedRect(this.rfCar.x - 16, 444, 32, 52, 8);
      g.fillStyle(0x38bdf8, 0.9);
      g.fillRoundedRect(this.rfCar.x - 11, 456, 22, 12, 3);
    } else if (this.gameId === 'stickman_duelist') {
      // Platform
      g.fillStyle(0x1e293b, 0.95);
      g.fillRoundedRect(460, 496, 548, 22, 8);
      g.lineStyle(2, 0xa855f7, fellowAlpha);
      g.strokeRoundedRect(460, 496, 548, 22, 8);

      // Player Stickman
      const p = this.sdPlayer;
      g.lineStyle(5, ambColor, 1);
      g.lineBetween(p.x, p.y, p.x, p.y - 34);
      g.lineBetween(p.x, p.y, p.x - 10, p.y + 22);
      g.lineBetween(p.x, p.y, p.x + 10, p.y + 22);
      g.fillStyle(ambColor, 1);
      g.fillCircle(p.x, p.y - 44, 11);

      const armAng = p.swing > 0 ? p.facing * 0.45 : p.facing * -0.45;
      const tipX = p.x + Math.cos(armAng) * (p.facing > 0 ? 48 : -48);
      const tipY = p.y - 24 + Math.sin(armAng) * 32;
      g.lineStyle(4, p.spec > 0 ? 0xfbbf24 : 0x38bdf8, 1);
      g.lineBetween(p.x, p.y - 24, tipX, tipY);

      if (p.spec > 0) {
        g.lineStyle(3, 0xfbbf24, p.spec * 2);
        g.strokeCircle(p.x, p.y - 20, (0.5 - p.spec) * 190);
      }

      // Dummy
      const d = this.sdDummy;
      const dCol = d.flash > 0 ? 0xffffff : fellowColor;
      g.lineStyle(5, dCol, fellowAlpha);
      g.lineBetween(d.x, d.y + 22, d.x, d.y - 36);
      g.lineBetween(d.x - 14, d.y - 20, d.x + 14, d.y - 20);
      g.fillStyle(dCol, fellowAlpha);
      g.fillCircle(d.x, d.y - 46, 11);
    } else if (this.gameId === 'neon_parkour') {
      // Rooftop Floor
      g.fillStyle(0x1e293b, 0.95);
      g.fillRect(430, 502, 608, 26);
      g.lineStyle(2, 0x38bdf8, fellowAlpha);
      g.lineBetween(430, 502, 1038, 502);

      // Red Low Laser Bar to slide under (at x = 734, y = 450)
      g.fillStyle(0xf43f5e, 0.9);
      g.fillRect(694, 444, 80, 10);
      g.fillStyle(0x64748b, 1);
      g.fillRect(690, 390, 8, 64);
      g.fillRect(770, 390, 8, 64);

      // Runner
      const r = this.npRunner;
      const h = r.slide > 0 ? 18 : 38;
      g.fillStyle(r.dash > 0 ? 0xc084fc : ambColor, 1);
      g.fillRoundedRect(r.x - 12, r.y + (24 - h), 24, h, 6);
      g.fillCircle(r.x, r.y + (14 - h), 10);
    } else if (this.gameId === 'core_defense') {
      // Orbit track
      g.lineStyle(2, 0x334155, fellowAlpha);
      g.strokeEllipse(SANDBOX.cx, SANDBOX.cy, 330, 290);

      // Central Core
      g.fillStyle(0x06b6d4, 0.25);
      g.fillCircle(SANDBOX.cx, SANDBOX.cy, 48);
      g.fillStyle(0x22d3ee, 1);
      g.fillCircle(SANDBOX.cx, SANDBOX.cy, 30);

      if (this.cdShield > 0) {
        g.lineStyle(3.5, 0x38bdf8, 0.9);
        g.strokeCircle(SANDBOX.cx, SANDBOX.cy, 56);
      }
      if (this.cdBomb > 0) {
        g.lineStyle(4, 0xf43f5e, this.cdBomb);
        g.strokeCircle(SANDBOX.cx, SANDBOX.cy, (1 - this.cdBomb) * 260);
      }

      // Build Nodes
      for (const n of this.cdNodes) {
        g.fillStyle(n.built ? 0x0ea5e9 : 0x0f172a, 0.95);
        g.fillCircle(n.x, n.y, 26);
        g.lineStyle(2.5, n.built ? 0x38bdf8 : 0xfbbf24, 0.95);
        g.strokeCircle(n.x, n.y, 26);
        if (n.built) {
          g.fillStyle(0xffffff, 1);
          g.fillCircle(n.x, n.y, 8);
        }
      }

      // Lasers
      for (const l of this.cdLasers) {
        g.lineStyle(3, 0x38bdf8, l.life / 0.16);
        g.lineBetween(l.x1, l.y1, l.x2, l.y2);
      }

      // Orbiting Drones
      for (const d of this.cdDrones) {
        if (!d.alive) continue;
        const dx = SANDBOX.cx + Math.cos(d.angle) * 165;
        const dy = SANDBOX.cy + Math.sin(d.angle) * 145;
        g.fillStyle(0xf43f5e, 1);
        g.fillCircle(dx, dy, 13);
      }
    } else if (this.gameId === 'bubble_shooter') {
      // Side walls
      g.lineStyle(2.5, fellowColor, fellowAlpha);
      g.lineBetween(SANDBOX.left + 44, SANDBOX.top + 30, SANDBOX.left + 44, SANDBOX.bottom - 14);
      g.lineBetween(SANDBOX.right - 44, SANDBOX.top + 30, SANDBOX.right - 44, SANDBOX.bottom - 14);

      // Top bubbles
      for (const b of this.bsGrid) {
        if (!b.alive) continue;
        g.fillStyle(b.color, 1);
        g.fillCircle(b.x, b.y, 19);
        g.fillStyle(0xffffff, 0.35);
        g.fillCircle(b.x - 6, b.y - 6, 5);
      }

      // Aim Laser Guide
      g.lineStyle(2, this.bsActiveColor, 0.72);
      const tx = SANDBOX.cx + Math.cos(this.bsAimAngle) * 230;
      const ty = 502 + Math.sin(this.bsAimAngle) * 230;
      g.lineBetween(SANDBOX.cx, 502, tx, ty);

      // Cannon
      g.fillStyle(0x1e293b, 1);
      g.fillCircle(SANDBOX.cx, 502, 26);
      g.fillStyle(this.bsActiveColor, 1);
      g.fillCircle(SANDBOX.cx, 502, 16);

      // Next bubble preview
      g.fillStyle(this.bsNextColor, 1);
      g.fillCircle(630, 504, 12);

      if (this.bsShot) {
        g.fillStyle(this.bsShot.color, 1);
        g.fillCircle(this.bsShot.x, this.bsShot.y, 17);
      }
    } else if (this.gameId === 'voxel_craft') {
      const tileSize = 36;
      const originX = SANDBOX.left + 44;
      const floorY = 502;

      // Grassy Voxel Ground
      for (let c = 0; c < 16; c++) {
        const bx = originX + c * tileSize;
        g.fillStyle(0x7c4f2b, fellowAlpha);
        g.fillRect(bx, floorY, tileSize - 1, 24);
        g.fillStyle(0x22c55e, fellowAlpha);
        g.fillRect(bx, floorY, tileSize - 1, 8);
      }

      // Interactive Blocks
      for (const b of this.vcBlocks) {
        const bx = originX + b.col * tileSize;
        const by = floorY - b.row * tileSize;
        const fill =
          b.kind === 'diamond'
            ? 0x334155
            : b.kind === 'planks'
            ? 0xc28345
            : b.kind === 'grass'
            ? 0x7c4f2b
            : 0x64748b;
        g.fillStyle(fill, b.kind === 'diamond' ? 1 : fellowAlpha);
        g.fillRect(bx, by, tileSize - 1, tileSize - 1);
        if (b.kind === 'grass') {
          g.fillStyle(0x22c55e, fellowAlpha);
          g.fillRect(bx, by, tileSize - 1, 10);
        } else if (b.kind === 'diamond') {
          g.fillStyle(0x22d3ee, 1);
          g.fillRect(bx + 6, by + 7, 8, 8);
          g.fillRect(bx + 20, by + 18, 8, 8);
        }
        g.lineStyle(1.4, 0xfde047, 0.55);
        g.strokeRect(bx, by, tileSize - 1, tileSize - 1);
      }

      // Blocky Player
      const p = this.vcPlayer;
      g.fillStyle(0x1d4ed8, 1);
      g.fillRect(p.x - 8, p.y + 12, 16, 18);
      g.fillStyle(ambColor, 1);
      g.fillRect(p.x - 9, p.y - 6, 18, 18);
      g.fillStyle(0xfdba74, 1);
      g.fillRect(p.x - 9, p.y - 22, 18, 16);
      g.fillStyle(0x020617, 1);
      g.fillRect(p.x + (p.facing > 0 ? 3 : -6), p.y - 16, 4, 4);
    }

    // Sparks
    this.fxG.clear();
    for (const sp of this.sparks) {
      this.fxG.fillStyle(sp.color, sp.life / sp.maxLife);
      this.fxG.fillCircle(sp.x, sp.y, sp.size);
    }
  }
}
