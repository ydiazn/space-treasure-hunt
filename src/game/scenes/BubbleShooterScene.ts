import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SoundSystem } from '../systems/SoundSystem';
import { TutorialModeManager } from '../systems/TutorialModeManager';
import { AchievementManager } from '../systems/AchievementManager';
import { TelemetryService } from '../telemetry/TelemetryService';
import { deriveSubSeed, mulberry32 } from '../multiplayer/gameRules';
import { multiplayerClient } from '../../services/multiplayerClient';
import { swapRemove } from '../performance/GamePerfUtils';
import {
  BS_ARENA_LEFT,
  BS_ARENA_RIGHT,
  BS_ARENA_TOP,
  BS_CANNON_X,
  BS_CANNON_Y,
  BS_DANGER_Y,
  BS_DIAM,
  BS_RADIUS,
  BS_ROW_DY,
  BUBBLE_COLOR_ORDER,
  BUBBLE_COLORS,
  BUBBLE_LEVELS,
  BUBBLE_SHOOTER_SESSION,
  BubbleCell,
  BubbleColorId,
  BubbleGameMode,
  BubbleLevelDef,
  BubbleSpecialType,
  generateBubbleLevelLayout,
  getColsForRow,
  getHexNeighbors,
  hexCellToWorld,
  loadBubbleShooterRecord,
  saveBubbleShooterRecord,
} from './bubbleShooterData';

type ShooterState = 'READY' | 'FLYING' | 'PAUSED' | 'VICTORY' | 'DEFEAT';

interface LoadedOrb {
  color: BubbleColorId;
  special: BubbleSpecialType;
}

interface FlyingOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: BubbleColorId;
  special: BubbleSpecialType;
}

interface FallingOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: BubbleColorId;
  special: BubbleSpecialType;
  alpha: number;
}

interface PopBurst {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: number;
  ttlMs: number;
  maxTtlMs: number;
}

interface FloatingScore {
  x: number;
  y: number;
  vy: number;
  textObj: Phaser.GameObjects.Text;
  ttlMs: number;
  maxTtlMs: number;
}

export class BubbleShooterScene extends Phaser.Scene {
  private level!: BubbleLevelDef;
  private mode: BubbleGameMode = 'campaign';
  private state: ShooterState = 'READY';
  private tutorialPaused = false;
  private worldTime = 0;

  // Grid & Descent State
  private grid: Map<string, BubbleCell> = new Map();
  private ceilingOffsetPx = 0;
  private rowParityBase = 0;
  private shotsUntilDrop = 6;
  private endlessRowsPushed = 0;

  // Score & Streak State
  private score = 0;
  private bestScore = 0;
  private combo = 0;
  private feverCharge = 0; // 0..100
  private poppedTotal = 0;
  private rainbowCharges = 1;
  private bombCharges = 1;

  // Shooter & Orbs
  private aimAngle = -Math.PI / 2;
  private activeOrb!: LoadedOrb;
  private nextOrb!: LoadedOrb;
  private flyingOrb: FlyingOrb | null = null;
  private fallingOrbs: FallingOrb[] = [];
  private bursts: PopBurst[] = [];
  private notices: FloatingScore[] = [];

  // Keyboard Hold State
  private leftHeld = false;
  private rightHeld = false;

  // Graphics Layers
  private backdropGraphics!: Phaser.GameObjects.Graphics;
  private arenaGraphics!: Phaser.GameObjects.Graphics;
  private aimGraphics!: Phaser.GameObjects.Graphics;
  private gridBubblesGraphics!: Phaser.GameObjects.Graphics;
  private orbGraphics!: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;

  // Render & Raycast Dirty Caches
  private lastBackdropKey = '';
  private lastArenaKey = '';
  private gridVersion = 1;
  private renderedGridKey = '';
  private cachedAimKey = '';
  private cachedAimDots: { x: number; y: number }[] = [];
  private cachedAimHit: { x: number; y: number; kind: 'ceiling' | 'bubble' } | null = null;

  // HUD Refs
  private scoreText!: Phaser.GameObjects.Text;
  private bestScoreText!: Phaser.GameObjects.Text;
  private levelText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private feverBarFill!: Phaser.GameObjects.Rectangle;
  private descentText!: Phaser.GameObjects.Text;
  private remainingText!: Phaser.GameObjects.Text;
  private rainbowBtnTxt!: Phaser.GameObjects.Text;
  private bombBtnTxt!: Phaser.GameObjects.Text;
  private contrastBadgeText!: Phaser.GameObjects.Text;

  private modalObjects: Phaser.GameObjects.GameObject[] = [];
  private keyDownListener?: (e: KeyboardEvent) => void;
  private keyUpListener?: (e: KeyboardEvent) => void;
  private contrastHandler?: () => void;
  private isOnlineMatch = false;
  private onlineMode: string = 'versus';
  private mpRng: (() => number) | null = null;
  private mpRelayUnsub?: () => void;

  constructor() {
    super({ key: 'BubbleShooterScene' });
  }

  create(): void {
    this.input.mouse?.disableContextMenu();
    this.resetMatchState();
    this.createGraphicsLayers();
    this.createSidePanelsAndHud();
    this.setupInputHandlers();
    this.refreshHud();

    TelemetryService.getInstance().logEvent('SESSION_STARTED', {
      game: 'bubble_shooter',
      level: this.level.index,
      mode: this.mode,
      clinicalConfig: GameConfig.clinical,
    });

    if (!this.isOnlineMatch) {
      TutorialModeManager.attachFirstLevelOverlay(this, {
        gameId: 'bubble_shooter',
        isFirstLevel: this.level.index === 1,
        onPauseChange: (paused) => {
          this.tutorialPaused = paused;
        },
      });
    }

    if (this.isOnlineMatch) {
      this.mpRelayUnsub = multiplayerClient.onActionRelay((relay) => {
        const myId = multiplayerClient.getSnapshot().clientId;
        if (!myId || relay.playerId === myId) return;
        if (relay.kind === 'bs_garbage' && (this.state === 'READY' || this.state === 'FLYING')) {
          const rows = Math.min(2, Math.max(1, Number(relay.payload.rows ?? 1)));
          for (let i = 0; i < rows; i++) {
            this.pushFreshEndlessWave();
          }
          this.cameras.main.shake(140, 0.006);
          this.spawnNotice(550, 290, `⚠️ ¡ATAQUE DE ${relay.playerName.toUpperCase()}! (+${rows})`, '#fb7185');
          if (this.checkDangerBreach()) {
            this.triggerEndState(false);
          } else {
            this.refreshHud();
          }
        }
      });
    }

    this.contrastHandler = () => {
      if (this.scene.isActive() && this.contrastBadgeText) {
        const ambEye = GameConfig.clinical.amblyopicEye === 'LEFT' ? 'OJO IZQ' : 'OJO DER';
        this.contrastBadgeText.setText(
          `👁 ${ambEye} 100%\nSANO: ${GameConfig.clinical.fellowEyeContrast}%`
        );
      }
    };
    window.addEventListener('clinical-settings-changed', this.contrastHandler);

    this.events.once('shutdown', () => {
      if (this.keyDownListener) window.removeEventListener('keydown', this.keyDownListener);
      if (this.keyUpListener) window.removeEventListener('keyup', this.keyUpListener);
      if (this.contrastHandler) {
        window.removeEventListener('clinical-settings-changed', this.contrastHandler);
      }
      this.mpRelayUnsub?.();
      this.mpRelayUnsub = undefined;
      this.destroyModal();
    });
  }

  private resetMatchState(): void {
    this.isOnlineMatch = multiplayerClient.isInActiveMatch('bubble_shooter');
    const room = multiplayerClient.getSnapshot().room;
    this.onlineMode = room?.mode ?? 'versus';
    this.mpRng = this.isOnlineMatch ? mulberry32(multiplayerClient.getRoomSeed()) : null;

    if (this.isOnlineMatch && room) {
      const seedIdx = (Math.abs(room.matchSeed) % 3) + 1;
      BUBBLE_SHOOTER_SESSION.levelIndex = seedIdx;
      BUBBLE_SHOOTER_SESSION.mode = this.onlineMode === 'versus' ? 'endless' : 'campaign';
    }

    this.level =
      BUBBLE_LEVELS.find((l) => l.index === BUBBLE_SHOOTER_SESSION.levelIndex) ??
      BUBBLE_LEVELS[0];
    this.mode = BUBBLE_SHOOTER_SESSION.mode;
    this.state = 'READY';
    this.tutorialPaused = false;
    this.worldTime = 0;

    this.grid.clear();
    const initialCells = generateBubbleLevelLayout(this.level);
    initialCells.forEach((cell) => {
      this.grid.set(this.cellKey(cell.row, cell.col), cell);
    });

    this.ceilingOffsetPx = 0;
    this.rowParityBase = 0;
    this.gridVersion += 1;
    this.lastBackdropKey = '';
    this.lastArenaKey = '';
    this.renderedGridKey = '';
    this.cachedAimKey = '';
    this.shotsUntilDrop = this.level.shotsPerDrop;
    this.endlessRowsPushed = 0;

    this.score = 0;
    this.bestScore = loadBubbleShooterRecord().bestScore;
    this.combo = 0;
    this.feverCharge = 0;
    this.poppedTotal = 0;
    this.rainbowCharges = 1;
    this.bombCharges = 1;

    this.aimAngle = -Math.PI / 2;
    this.flyingOrb = null;
    this.fallingOrbs = [];
    this.bursts = [];
    this.notices.forEach((n) => n.textObj.destroy());
    this.notices = [];
    this.modalObjects = [];
    this.leftHeld = false;
    this.rightHeld = false;

    this.activeOrb = this.rollRandomOrb();
    this.nextOrb = this.rollRandomOrb();
  }

  private cellKey(row: number, col: number): string {
    return `${row},${col}`;
  }

  private getActivePaletteOnBoard(): BubbleColorId[] {
    const present = new Set<BubbleColorId>();
    this.grid.forEach((cell) => {
      present.add(cell.color);
    });
    if (present.size > 0) return Array.from(present);
    return BUBBLE_COLOR_ORDER.slice(0, this.level.colorsCount);
  }

  private nextRand(): number {
    return this.mpRng ? this.mpRng() : Math.random();
  }

  private rollRandomOrb(): LoadedOrb {
    const palette = this.getActivePaletteOnBoard();
    const color = palette[Math.floor(this.nextRand() * palette.length)];
    return { color, special: 'normal' };
  }

  private createGraphicsLayers(): void {
    this.backdropGraphics = this.add.graphics().setDepth(1);
    this.arenaGraphics = this.add.graphics().setDepth(3);
    this.aimGraphics = this.add.graphics().setDepth(4);
    this.gridBubblesGraphics = this.add.graphics().setDepth(5);
    this.orbGraphics = this.add.graphics().setDepth(6);
    this.fxGraphics = this.add.graphics().setDepth(9);
    this.lastBackdropKey = '';
    this.lastArenaKey = '';
    this.renderedGridKey = '';
    this.cachedAimKey = '';
  }

  private createSidePanelsAndHud(): void {
    const { height } = this.scale;

    // Top Arena Header Strip
    this.add
      .rectangle(550, 30, 572, 46, 0x071024, 0.95)
      .setStrokeStyle(2, this.level.accentColor, 0.85)
      .setDepth(12);

    this.levelText = this.add
      .text(550, 30, '', {
        fontSize: '15px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      })
      .setOrigin(0.5)
      .setDepth(13);

    // LEFT PANEL (Score, Combo, Next Orb & Special Powers)
    this.add
      .rectangle(132, height / 2, 224, 624, 0x071026, 0.94)
      .setStrokeStyle(2, this.level.accentColor, 0.72)
      .setDepth(12);

    this.add
      .text(132, 46, 'PUNTUACIÓN', {
        fontSize: '11px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#94a3b8',
      })
      .setOrigin(0.5)
      .setDepth(13);

    this.scoreText = this.add
      .text(132, 74, '0', {
        fontSize: '26px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#fde047',
      })
      .setOrigin(0.5)
      .setDepth(13);

    this.bestScoreText = this.add
      .text(132, 102, 'RÉCORD: 0', {
        fontSize: '11px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#cbd5e1',
      })
      .setOrigin(0.5)
      .setDepth(13);

    // Combo & Fever Meter
    this.add
      .rectangle(132, 166, 194, 82, 0x0b1633, 0.96)
      .setStrokeStyle(1.4, 0x38bdf8, 0.65)
      .setDepth(12);

    this.comboText = this.add
      .text(132, 144, 'COMBO  x1', {
        fontSize: '15px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#38bdf8',
      })
      .setOrigin(0.5)
      .setDepth(13);

    this.add
      .text(132, 168, 'CARGA FEVER (ORBE GRATIS)', {
        fontSize: '9.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#cbd5e1',
      })
      .setOrigin(0.5)
      .setDepth(13);

    this.add
      .rectangle(132, 188, 168, 10, 0x020617, 1)
      .setStrokeStyle(1, 0x475569)
      .setDepth(13);

    this.feverBarFill = this.add
      .rectangle(48, 188, 168, 8, 0xf472b6, 1)
      .setOrigin(0, 0.5)
      .setScale(0, 1)
      .setDepth(14);

    // Next Bubble Preview & Swap Card
    this.add
      .rectangle(132, 286, 194, 126, 0x0b1633, 0.96)
      .setStrokeStyle(1.4, 0xfbbf24, 0.65)
      .setDepth(12);

    this.add
      .text(132, 238, 'SIGUIENTE BURBUJA', {
        fontSize: '10.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#fde047',
      })
      .setOrigin(0.5)
      .setDepth(13);

    const swapBg = this.add
      .rectangle(132, 324, 168, 28, 0x1e293b, 0.98)
      .setStrokeStyle(1.4, 0x38bdf8)
      .setInteractive({ useHandCursor: true })
      .setDepth(13);

    this.add
      .text(132, 324, '🔄 CAMBIAR [Q / CLIC DER]', {
        fontSize: '9.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#e2e8f0',
      })
      .setOrigin(0.5)
      .setDepth(14);

    swapBg.on('pointerover', () => swapBg.setFillStyle(0x334155));
    swapBg.on('pointerout', () => swapBg.setFillStyle(0x1e293b));
    swapBg.on('pointerdown', () => {
      if (this.state === 'READY' && !this.tutorialPaused) {
        this.swapActiveAndNext();
      }
    });

    // Special Power Orbs [1] Rainbow & [2] Bomb
    this.add
      .text(132, 376, 'ORBES ESPECIALES', {
        fontSize: '11px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f472b6',
      })
      .setOrigin(0.5)
      .setDepth(13);

    const rainbowBg = this.add
      .rectangle(132, 412, 188, 42, 0x1e1b4b, 0.95)
      .setStrokeStyle(1.6, 0xe879f9)
      .setInteractive({ useHandCursor: true })
      .setDepth(13);
    this.rainbowBtnTxt = this.add
      .text(132, 412, '[1] 🌈 ARCOÍRIS  (x1)', {
        fontSize: '11px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f5d0fe',
      })
      .setOrigin(0.5)
      .setDepth(14);
    rainbowBg.on('pointerdown', () => {
      if (this.state === 'READY' && !this.tutorialPaused) this.equipSpecialOrb('rainbow');
    });

    const bombBg = this.add
      .rectangle(132, 464, 188, 42, 0x450a0a, 0.95)
      .setStrokeStyle(1.6, 0xf97316)
      .setInteractive({ useHandCursor: true })
      .setDepth(13);
    this.bombBtnTxt = this.add
      .text(132, 464, '[2] 💣 BOMBA  (x1)', {
        fontSize: '11px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#fed7aa',
      })
      .setOrigin(0.5)
      .setDepth(14);
    bombBg.on('pointerdown', () => {
      if (this.state === 'READY' && !this.tutorialPaused) this.equipSpecialOrb('bomb');
    });

    // Left Bottom Pause + Restart Buttons
    const pauseBg = this.add
      .rectangle(132, 540, 188, 36, 0x0e7490, 0.96)
      .setStrokeStyle(1.6, 0x22d3ee)
      .setInteractive({ useHandCursor: true })
      .setDepth(13);
    this.add
      .text(132, 540, '⏸ PAUSA  [P / ESC]', {
        fontSize: '11.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(14);
    pauseBg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.togglePauseModal();
    });

    const menuBg = this.add
      .rectangle(132, 588, 188, 34, 0x1e293b, 0.95)
      .setStrokeStyle(1.4, 0x475569)
      .setInteractive({ useHandCursor: true })
      .setDepth(13);
    this.add
      .text(132, 588, '← MENÚ DEL JUEGO', {
        fontSize: '11px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#cbd5e1',
      })
      .setOrigin(0.5)
      .setDepth(14);
    menuBg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.scene.start('BubbleShooterWelcomeScene');
    });

    // RIGHT PANEL (Descent Status, Board Counters, Clinical Channel Info)
    this.add
      .rectangle(968, height / 2, 224, 624, 0x071026, 0.94)
      .setStrokeStyle(2, this.level.accentColor, 0.72)
      .setDepth(12);

    this.add
      .text(968, 48, 'ESTADO DEL TABLERO', {
        fontSize: '11.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#38bdf8',
      })
      .setOrigin(0.5)
      .setDepth(13);

    this.add
      .rectangle(968, 128, 194, 110, 0x0b1633, 0.96)
      .setStrokeStyle(1.4, 0xf43f5e, 0.65)
      .setDepth(12);

    this.descentText = this.add
      .text(968, 108, '', {
        fontSize: '12px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#fde047',
        align: 'center',
        lineSpacing: 6,
      })
      .setOrigin(0.5)
      .setDepth(13);

    this.remainingText = this.add
      .text(968, 160, '', {
        fontSize: '11.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#cbd5e1',
      })
      .setOrigin(0.5)
      .setDepth(13);

    // Controls Reference Box
    this.add
      .rectangle(968, 290, 194, 172, 0x0b1633, 0.96)
      .setStrokeStyle(1.4, 0x334155)
      .setDepth(12);

    this.add
      .text(968, 222, 'CONTROLES RÁPIDOS', {
        fontSize: '11px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#a78bfa',
      })
      .setOrigin(0.5)
      .setDepth(13);

    this.add
      .text(
        968,
        296,
        '• Ratón / [A D]: Apuntar\n• Clic Izq / [ESP]: Lanzar\n• Clic Der / [Q]: Cambiar\n• [1]: Orbe Arcoíris\n• [2]: Orbe Bomba\n• [R]: Reiniciar Sector',
        {
          fontSize: '10.5px',
          color: '#cbd5e1',
          lineSpacing: 6,
        }
      )
      .setOrigin(0.5)
      .setDepth(13);

    // Clinical Dichoptic Card
    this.add
      .rectangle(968, 468, 194, 134, 0x0b1633, 0.96)
      .setStrokeStyle(1.4, 0x10b981, 0.72)
      .setDepth(12);

    this.add
      .text(968, 420, 'CALIBRACIÓN ÓPTICA', {
        fontSize: '11px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#34d399',
      })
      .setOrigin(0.5)
      .setDepth(13);

    const ambEye = GameConfig.clinical.amblyopicEye === 'LEFT' ? 'OJO IZQ' : 'OJO DER';
    this.contrastBadgeText = this.add
      .text(
        968,
        452,
        `👁 ${ambEye} 100%\nSANO: ${GameConfig.clinical.fellowEyeContrast}%`,
        {
          fontSize: '11px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#f8fafc',
          align: 'center',
          lineSpacing: 4,
        }
      )
      .setOrigin(0.5)
      .setDepth(13);

    this.add
      .text(
        968,
        504,
        'Burbujas y láser al 100%;\nriel y malla ajustados.',
        {
          fontSize: '9.5px',
          color: '#94a3b8',
          align: 'center',
          lineSpacing: 3,
        }
      )
      .setOrigin(0.5)
      .setDepth(13);
  }

  private setupInputHandlers(): void {
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.tutorialPaused || (this.state !== 'READY' && this.state !== 'FLYING')) return;
      if (pointer.x >= BS_ARENA_LEFT && pointer.x <= BS_ARENA_RIGHT && pointer.y < BS_CANNON_Y - 10) {
        const dx = pointer.x - BS_CANNON_X;
        const dy = pointer.y - BS_CANNON_Y;
        const raw = Math.atan2(dy, dx);
        this.aimAngle = Phaser.Math.Clamp(raw, -Math.PI + 0.16, -0.16);
      }
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.tutorialPaused || this.state !== 'READY') return;

      if (pointer.rightButtonDown()) {
        this.swapActiveAndNext();
        return;
      }

      if (pointer.x >= BS_ARENA_LEFT && pointer.x <= BS_ARENA_RIGHT && pointer.y > 54 && pointer.y < 630) {
        const dx = pointer.x - BS_CANNON_X;
        const dy = Math.min(-24, pointer.y - BS_CANNON_Y);
        this.aimAngle = Phaser.Math.Clamp(Math.atan2(dy, dx), -Math.PI + 0.16, -0.16);
        this.fireActiveOrb();
      }
    });

    this.keyDownListener = (e: KeyboardEvent) => {
      if (!this.scene.isActive()) return;

      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (!this.tutorialPaused && (this.state === 'READY' || this.state === 'FLYING' || this.state === 'PAUSED')) {
          SoundSystem.getInstance().playButtonClick();
          this.togglePauseModal();
        }
        return;
      }

      if (this.tutorialPaused) return;
      if (this.state === 'PAUSED' || this.state === 'VICTORY' || this.state === 'DEFEAT') return;

      if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.leftHeld = true;
      else if (e.code === 'KeyD' || e.code === 'ArrowRight') this.rightHeld = true;
      else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (this.state === 'READY') this.fireActiveOrb();
      } else if (e.code === 'KeyQ' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        if (this.state === 'READY') this.swapActiveAndNext();
      } else if (e.code === 'Digit1') {
        if (this.state === 'READY') this.equipSpecialOrb('rainbow');
      } else if (e.code === 'Digit2') {
        if (this.state === 'READY') this.equipSpecialOrb('bomb');
      } else if (e.code === 'KeyR') {
        SoundSystem.getInstance().playButtonClick();
        this.scene.restart();
      }
    };

    this.keyUpListener = (e: KeyboardEvent) => {
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.leftHeld = false;
      else if (e.code === 'KeyD' || e.code === 'ArrowRight') this.rightHeld = false;
    };

    window.addEventListener('keydown', this.keyDownListener);
    window.addEventListener('keyup', this.keyUpListener);
  }

  private swapActiveAndNext(): void {
    SoundSystem.getInstance().playButtonClick();
    const tmp = this.activeOrb;
    this.activeOrb = this.nextOrb;
    this.nextOrb = tmp;
    this.refreshHud();
  }

  private equipSpecialOrb(kind: 'rainbow' | 'bomb'): void {
    if (this.activeOrb.special === kind) {
      SoundSystem.getInstance().playIncorrectClick();
      return;
    }

    if (kind === 'rainbow') {
      if (this.rainbowCharges <= 0) {
        SoundSystem.getInstance().playIncorrectClick();
        this.spawnNotice(BS_CANNON_X, BS_CANNON_Y - 48, 'Sin cargas Arcoíris', '#fb7185');
        return;
      }
      this.rainbowCharges -= 1;
      this.activeOrb = { color: 'pink', special: 'rainbow' };
      SoundSystem.getInstance().playStickUpgrade();
      this.spawnNotice(BS_CANNON_X, BS_CANNON_Y - 48, '🌈 ORBE ARCOÍRIS EQUIPADO', '#f472b6');
    } else {
      if (this.bombCharges <= 0) {
        SoundSystem.getInstance().playIncorrectClick();
        this.spawnNotice(BS_CANNON_X, BS_CANNON_Y - 48, 'Sin cargas Bomba', '#fb7185');
        return;
      }
      this.bombCharges -= 1;
      this.activeOrb = { color: 'red', special: 'bomb' };
      SoundSystem.getInstance().playCoreBuild(true);
      this.spawnNotice(BS_CANNON_X, BS_CANNON_Y - 48, '💣 ORBE BOMBA EQUIPADO', '#fb923c');
    }
    this.refreshHud();
  }

  private fireActiveOrb(): void {
    if (this.state !== 'READY') return;
    const speed = 940;
    this.flyingOrb = {
      x: BS_CANNON_X + Math.cos(this.aimAngle) * 28,
      y: BS_CANNON_Y + Math.sin(this.aimAngle) * 28,
      vx: Math.cos(this.aimAngle) * speed,
      vy: Math.sin(this.aimAngle) * speed,
      color: this.activeOrb.color,
      special: this.activeOrb.special,
    };
    this.state = 'FLYING';
    SoundSystem.getInstance().playCoreLaser();

    this.activeOrb = this.nextOrb;
    this.nextOrb = this.rollRandomOrb();
    this.refreshHud();
  }

  // ==================== UPDATE & PHYSICS ====================

  update(_time: number, rawDelta: number): void {
    const dtMs = Math.min(48, rawDelta);
    const dtSec = dtMs * 0.001;

    if (
      !this.tutorialPaused &&
      (this.state === 'READY' || this.state === 'FLYING')
    ) {
      this.worldTime += dtSec;
      AchievementManager.tickErrorFree('bubble_shooter', dtMs);

      if (this.leftHeld) {
        this.aimAngle = Phaser.Math.Clamp(this.aimAngle - dtSec * 1.45, -Math.PI + 0.16, -0.16);
      }
      if (this.rightHeld) {
        this.aimAngle = Phaser.Math.Clamp(this.aimAngle + dtSec * 1.45, -Math.PI + 0.16, -0.16);
      }

      if (this.state === 'FLYING' && this.flyingOrb) {
        this.stepFlyingOrb(dtSec);
      }
    }

    this.updateParticlesAndFalls(dtMs, dtSec);
    this.renderFrame();
  }

  private stepFlyingOrb(dtSec: number): void {
    const orb = this.flyingOrb;
    if (!orb) return;

    const subSteps = 8;
    const subDt = dtSec / subSteps;

    for (let s = 0; s < subSteps; s++) {
      orb.x += orb.vx * subDt;
      orb.y += orb.vy * subDt;

      // Side rail bounces
      if (orb.x <= BS_ARENA_LEFT + BS_RADIUS) {
        orb.x = BS_ARENA_LEFT + BS_RADIUS;
        orb.vx = Math.abs(orb.vx);
        SoundSystem.getInstance().playCoreCannon();
      } else if (orb.x >= BS_ARENA_RIGHT - BS_RADIUS) {
        orb.x = BS_ARENA_RIGHT - BS_RADIUS;
        orb.vx = -Math.abs(orb.vx);
        SoundSystem.getInstance().playCoreCannon();
      }

      // Top ceiling collision
      const ceilingLimit = BS_ARENA_TOP + BS_RADIUS + 10 + this.ceilingOffsetPx;
      if (orb.y <= ceilingLimit) {
        orb.y = ceilingLimit;
        this.snapOrbToGrid(orb);
        return;
      }

      // Collision with any existing grid bubble (row-culled fast squared distance)
      let collided = false;
      const hitThreshSq = (BS_RADIUS * 1.84) * (BS_RADIUS * 1.84);
      const approxRow = Math.round((orb.y - ceilingLimit) / BS_ROW_DY);
      for (const cell of this.grid.values()) {
        if (Math.abs(cell.row - approxRow) > 2) continue;
        const pos = hexCellToWorld(cell.row, cell.col, this.ceilingOffsetPx, this.rowParityBase);
        const dx = orb.x - pos.x;
        const dy = orb.y - pos.y;
        if (dx * dx + dy * dy <= hitThreshSq) {
          collided = true;
          break;
        }
      }

      if (collided) {
        this.snapOrbToGrid(orb);
        return;
      }
    }
  }

  private snapOrbToGrid(orb: FlyingOrb): void {
    this.flyingOrb = null;

    // Find closest valid empty hex cell near (orb.x, orb.y)
    const approxRow = Math.max(
      0,
      Math.min(
        15,
        Math.round((orb.y - (BS_ARENA_TOP + BS_RADIUS + 10 + this.ceilingOffsetPx)) / BS_ROW_DY)
      )
    );

    let bestCell: { row: number; col: number; distSq: number } | null = null;
    for (let r = Math.max(0, approxRow - 2); r <= Math.min(15, approxRow + 2); r++) {
      const cols = getColsForRow(r, this.rowParityBase);
      for (let c = 0; c < cols; c++) {
        if (this.grid.has(this.cellKey(r, c))) continue;
        const touchesCeiling = r === 0;
        const hasNeighbor = getHexNeighbors(r, c, this.rowParityBase).some((nb) =>
          this.grid.has(this.cellKey(nb.row, nb.col))
        );
        if (!touchesCeiling && !hasNeighbor) continue;

        const pos = hexCellToWorld(r, c, this.ceilingOffsetPx, this.rowParityBase);
        const dx = orb.x - pos.x;
        const dy = orb.y - pos.y;
        const dSq = dx * dx + dy * dy;
        if (!bestCell || dSq < bestCell.distSq) {
          bestCell = { row: r, col: c, distSq: dSq };
        }
      }
    }

    if (!bestCell) {
      for (let r = 0; r < 16; r++) {
        const cols = getColsForRow(r, this.rowParityBase);
        for (let c = 0; c < cols; c++) {
          if (this.grid.has(this.cellKey(r, c))) continue;
          const pos = hexCellToWorld(r, c, this.ceilingOffsetPx, this.rowParityBase);
          const dx = orb.x - pos.x;
          const dy = orb.y - pos.y;
          const dSq = dx * dx + dy * dy;
          if (!bestCell || dSq < bestCell.distSq) {
            bestCell = { row: r, col: c, distSq: dSq };
          }
        }
      }
    }

    if (!bestCell) {
      this.state = 'READY';
      return;
    }

    const snapped: BubbleCell = {
      row: bestCell.row,
      col: bestCell.col,
      color: orb.color,
      special: orb.special,
      armorHp: 1,
    };
    this.grid.set(this.cellKey(snapped.row, snapped.col), snapped);
    const poppedCount = this.resolveSnapMatches(snapped);
    this.gridVersion += 1;

    if (poppedCount > 0) {
      this.combo += 1;
      const droppedCount = this.dropDisconnectedClusters();
      this.poppedTotal += poppedCount + droppedCount;

      const totalCleared = poppedCount + droppedCount;
      this.feverCharge = Math.min(100, this.feverCharge + totalCleared * 9);
      if (this.feverCharge >= 100) {
        this.feverCharge = 0;
        if (this.nextRand() < 0.55) {
          this.rainbowCharges += 1;
          this.spawnNotice(132, 395, '🌈 +1 ORBE ARCOÍRIS', '#f472b6');
        } else {
          this.bombCharges += 1;
          this.spawnNotice(132, 445, '💣 +1 ORBE BOMBA', '#fb923c');
        }
      }

      if (this.isOnlineMatch) {
        if (this.onlineMode === 'versus' && totalCleared >= 5) {
          const attackRows = totalCleared >= 8 ? 2 : 1;
          multiplayerClient.sendAction(
            'bs_garbage',
            { rows: attackRows },
            `💥 Combo x${totalCleared} en Prism Pop (+${attackRows} fila${attackRows > 1 ? 's' : ''} al rival)`
          );
        }
        multiplayerClient.sendTelemetry({
          score: this.score,
          kills: this.poppedTotal,
          level: this.level.index,
          statusLabel: `Combo x${this.combo} • ${this.score} pts`,
        });
      }

      if (this.grid.size === 0) {
        if (this.mode === 'endless') {
          this.pushFreshEndlessWave();
        } else {
          this.triggerEndState(true);
          return;
        }
      }
    } else {
      this.combo = 0;
      this.shotsUntilDrop -= 1;
      if (this.shotsUntilDrop <= 0) {
        this.shotsUntilDrop = this.level.shotsPerDrop;
        this.applyCeilingDescent();
      }
    }

    // Re-roll active/next colors if their color was totally cleared from board
    const palette = this.getActivePaletteOnBoard();
    if (this.activeOrb.special === 'normal' && !palette.includes(this.activeOrb.color)) {
      this.activeOrb.color = palette[0];
    }
    if (this.nextOrb.special === 'normal' && !palette.includes(this.nextOrb.color)) {
      this.nextOrb.color = palette[0];
    }

    if (this.checkDangerBreach()) {
      this.triggerEndState(false);
      return;
    }

    if (this.state === 'FLYING') {
      this.state = 'READY';
    }
    this.refreshHud();
  }

  private resolveSnapMatches(snapped: BubbleCell): number {
    const snapPos = hexCellToWorld(
      snapped.row,
      snapped.col,
      this.ceilingOffsetPx,
      this.rowParityBase
    );

    // 1. Bomb Special Detonation
    if (snapped.special === 'bomb') {
      SoundSystem.getInstance().playGalagaExplosion();
      this.cameras.main.shake(150, 0.006);
      const toRemove: BubbleCell[] = [];
      this.grid.forEach((cell) => {
        const pos = hexCellToWorld(cell.row, cell.col, this.ceilingOffsetPx, this.rowParityBase);
        if (Math.hypot(pos.x - snapPos.x, pos.y - snapPos.y) <= BS_DIAM * 2.15) {
          toRemove.push(cell);
        }
      });
      return this.popCellList(toRemove, 140);
    }

    // 2. Rainbow Special: matches largest adjacent cluster (size >= 1)
    if (snapped.special === 'rainbow') {
      const neighborColors = new Set<BubbleColorId>();
      getHexNeighbors(snapped.row, snapped.col, this.rowParityBase).forEach((nb) => {
        const c = this.grid.get(this.cellKey(nb.row, nb.col));
        if (c && c.armorHp <= 1) neighborColors.add(c.color);
      });

      let bestCluster: BubbleCell[] = [];
      neighborColors.forEach((colId) => {
        const cluster = this.collectSameColorCluster(snapped.row, snapped.col, colId, true);
        if (cluster.length > bestCluster.length) {
          bestCluster = cluster;
        }
      });

      if (bestCluster.length >= 2) {
        SoundSystem.getInstance().playStickUpgrade();
        return this.popCellList(bestCluster, 110);
      }
      return 0;
    }

    // 3. Normal Color Match-3+ BFS
    const cluster = this.collectSameColorCluster(snapped.row, snapped.col, snapped.color, false);
    if (cluster.length >= 3) {
      // Trigger ice row-clear if any popped bubble in cluster is 'ice'
      const hasIce = cluster.some((c) => c.special === 'ice');
      const hasBomb = cluster.some((c) => c.special === 'bomb');
      let targets = [...cluster];

      if (hasIce) {
        const iceRows = new Set(cluster.filter((c) => c.special === 'ice').map((c) => c.row));
        this.grid.forEach((cell) => {
          if (iceRows.has(cell.row) && !targets.includes(cell)) {
            targets.push(cell);
          }
        });
      }
      if (hasBomb) {
        SoundSystem.getInstance().playGalagaExplosion();
        const bombs = cluster.filter((c) => c.special === 'bomb');
        bombs.forEach((b) => {
          const bPos = hexCellToWorld(b.row, b.col, this.ceilingOffsetPx, this.rowParityBase);
          this.grid.forEach((cell) => {
            const p = hexCellToWorld(cell.row, cell.col, this.ceilingOffsetPx, this.rowParityBase);
            if (Math.hypot(p.x - bPos.x, p.y - bPos.y) <= BS_DIAM * 2.0 && !targets.includes(cell)) {
              targets.push(cell);
            }
          });
        });
      } else {
        SoundSystem.getInstance().playStickCoin();
      }

      // Crack adjacent armored bubbles
      const targetKeys = new Set(targets.map((c) => this.cellKey(c.row, c.col)));
      targets.forEach((c) => {
        getHexNeighbors(c.row, c.col, this.rowParityBase).forEach((nb) => {
          const nbKey = this.cellKey(nb.row, nb.col);
          if (!targetKeys.has(nbKey)) {
            const nbCell = this.grid.get(nbKey);
            if (nbCell && nbCell.armorHp > 1) {
              nbCell.armorHp -= 1;
              nbCell.special = 'normal';
              const p = hexCellToWorld(nbCell.row, nbCell.col, this.ceilingOffsetPx, this.rowParityBase);
              this.spawnNotice(p.x, p.y - 12, 'ESCUDO ROTO!', '#fde047');
            }
          }
        });
      });

      return this.popCellList(targets, 100);
    }

    return 0;
  }

  private collectSameColorCluster(
    startRow: number,
    startCol: number,
    matchColor: BubbleColorId,
    includeStartRegardless: boolean
  ): BubbleCell[] {
    const startKey = this.cellKey(startRow, startCol);
    const startCell = this.grid.get(startKey);
    if (!startCell) return [];

    const visited = new Set<string>([startKey]);
    const queue: BubbleCell[] = [startCell];
    const result: BubbleCell[] = [];

    while (queue.length > 0) {
      const curr = queue.shift()!;
      if (
        curr.color === matchColor ||
        curr.special === 'rainbow' ||
        (includeStartRegardless && curr.row === startRow && curr.col === startCol)
      ) {
        if (curr.armorHp <= 1 || (curr.row === startRow && curr.col === startCol)) {
          result.push(curr);
          getHexNeighbors(curr.row, curr.col, this.rowParityBase).forEach((nb) => {
            const key = this.cellKey(nb.row, nb.col);
            if (visited.has(key)) return;
            const nbCell = this.grid.get(key);
            if (
              nbCell &&
              nbCell.armorHp <= 1 &&
              (nbCell.color === matchColor || nbCell.special === 'rainbow')
            ) {
              visited.add(key);
              queue.push(nbCell);
            }
          });
        }
      }
    }

    return result;
  }

  private popCellList(cells: BubbleCell[], ptsPerOrb: number): number {
    if (cells.length === 0) return 0;

    let count = 0;
    let sumX = 0;
    let sumY = 0;

    cells.forEach((cell) => {
      const key = this.cellKey(cell.row, cell.col);
      if (!this.grid.has(key)) return;
      this.grid.delete(key);
      this.gridVersion += 1;
      count += 1;

      const pos = hexCellToWorld(cell.row, cell.col, this.ceilingOffsetPx, this.rowParityBase);
      sumX += pos.x;
      sumY += pos.y;
      const cDef = BUBBLE_COLORS[cell.color];
      this.bursts.push({
        x: pos.x,
        y: pos.y,
        radius: BS_RADIUS * 0.6,
        maxRadius: BS_RADIUS * 2.1,
        color: cDef.fill,
        ttlMs: 260,
        maxTtlMs: 260,
      });
    });

    if (count > 0) {
      const mult = 1 + this.combo * 0.25;
      const gained = Math.round(count * ptsPerOrb * mult);
      this.score += gained;
      AchievementManager.recordStat('bubble_shooter', 'bs_pops', count);
      this.spawnNotice(
        sumX / count,
        sumY / count - 14,
        `+${gained}${this.combo > 0 ? ` (x${this.combo + 1})` : ''}`,
        '#fde047'
      );
    }

    return count;
  }

  private dropDisconnectedClusters(): number {
    // BFS anchored from row === 0
    const anchored = new Set<string>();
    const queue: BubbleCell[] = [];

    this.grid.forEach((cell) => {
      if (cell.row === 0) {
        const key = this.cellKey(cell.row, cell.col);
        anchored.add(key);
        queue.push(cell);
      }
    });

    while (queue.length > 0) {
      const curr = queue.shift()!;
      getHexNeighbors(curr.row, curr.col, this.rowParityBase).forEach((nb) => {
        const nbKey = this.cellKey(nb.row, nb.col);
        if (!anchored.has(nbKey) && this.grid.has(nbKey)) {
          anchored.add(nbKey);
          queue.push(this.grid.get(nbKey)!);
        }
      });
    }

    const toDrop: BubbleCell[] = [];
    this.grid.forEach((cell, key) => {
      if (!anchored.has(key)) {
        toDrop.push(cell);
      }
    });

    if (toDrop.length === 0) return 0;

    toDrop.forEach((cell) => {
      this.grid.delete(this.cellKey(cell.row, cell.col));
      const pos = hexCellToWorld(cell.row, cell.col, this.ceilingOffsetPx, this.rowParityBase);
      this.fallingOrbs.push({
        x: pos.x,
        y: pos.y,
        vx: Phaser.Math.FloatBetween(-90, 90),
        vy: Phaser.Math.FloatBetween(-120, -40),
        color: cell.color,
        special: cell.special,
        alpha: 1,
      });
    });

    const bonus = toDrop.length * 160;
    this.score += bonus;
    AchievementManager.recordStat('bubble_shooter', 'bs_drops', toDrop.length);
    SoundSystem.getInstance().playStickUpgrade();
    this.spawnNotice(
      550,
      260,
      `🌊 ¡AVALANCHA x${toDrop.length}! (+${bonus})`,
      '#38bdf8'
    );
    return toDrop.length;
  }

  private applyCeilingDescent(): void {
    AchievementManager.resetErrorFreeStreak('bubble_shooter');
    SoundSystem.getInstance().playIncorrectClick();

    if (this.mode === 'campaign') {
      this.ceilingOffsetPx += BS_ROW_DY * 0.52;
      this.gridVersion += 1;
      this.cameras.main.shake(100, 0.003);
      this.spawnNotice(550, BS_ARENA_TOP + 36 + this.ceilingOffsetPx, '⚠️ ¡TECHO DESCIENDE!', '#fb7185');
    } else {
      this.pushFreshEndlessWave();
    }
  }

  private pushFreshEndlessWave(): void {
    this.endlessRowsPushed += 1;
    const prevParity = this.rowParityBase;
    const nextParity = (prevParity + 1) % 2;
    this.rowParityBase = nextParity;

    const shifted = new Map<string, BubbleCell>();
    this.grid.forEach((cell) => {
      const nextRow = cell.row + 1;
      const maxCols = getColsForRow(nextRow, nextParity);
      const clampedCol = Math.min(cell.col, maxCols - 1);
      shifted.set(this.cellKey(nextRow, clampedCol), {
        ...cell,
        row: nextRow,
        col: clampedCol,
      });
    });

    const palette = BUBBLE_COLOR_ORDER.slice(0, this.level.colorsCount);
    const cols0 = getColsForRow(0, nextParity);
    for (let c = 0; c < cols0; c++) {
      const color = palette[Math.floor(this.nextRand() * palette.length)];
      shifted.set(this.cellKey(0, c), {
        row: 0,
        col: c,
        color,
        special: this.nextRand() < 0.06 ? 'bomb' : 'normal',
        armorHp: 1,
      });
    }

    this.grid = shifted;
    this.gridVersion += 1;
    this.spawnNotice(550, BS_ARENA_TOP + 36, `⬇️ NUEVA FILA #${this.endlessRowsPushed}`, '#f472b6');
  }

  private checkDangerBreach(): boolean {
    let breached = false;
    this.grid.forEach((cell) => {
      const pos = hexCellToWorld(cell.row, cell.col, this.ceilingOffsetPx, this.rowParityBase);
      if (pos.y + BS_RADIUS >= BS_DANGER_Y) {
        breached = true;
      }
    });
    return breached;
  }

  private updateParticlesAndFalls(dtMs: number, dtSec: number): void {
    for (let i = this.fallingOrbs.length - 1; i >= 0; i--) {
      const f = this.fallingOrbs[i];
      f.vy += 680 * dtSec;
      f.x += f.vx * dtSec;
      f.y += f.vy * dtSec;
      if (f.y > 520) f.alpha -= dtSec * 3;
      if (f.y >= 670 || f.alpha <= 0.05) {
        swapRemove(this.fallingOrbs, i);
      }
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.ttlMs -= dtMs;
      if (b.ttlMs <= 0) {
        swapRemove(this.bursts, i);
      } else {
        const p = 1 - Math.max(0, b.ttlMs / b.maxTtlMs);
        b.radius = BS_RADIUS * 0.5 + (b.maxRadius - BS_RADIUS * 0.5) * p;
      }
    }

    for (let i = this.notices.length - 1; i >= 0; i--) {
      const n = this.notices[i];
      n.ttlMs -= dtMs;
      if (n.ttlMs <= 0) {
        n.textObj.destroy();
        swapRemove(this.notices, i);
      } else {
        n.y += n.vy * dtSec;
        n.textObj.setPosition(n.x, n.y);
        n.textObj.setAlpha(Math.min(1, n.ttlMs / (n.maxTtlMs * 0.4)));
      }
    }
  }

  private spawnNotice(x: number, y: number, text: string, colorHex: string): void {
    const obj = this.add
      .text(x, y, text, {
        fontSize: '13px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: colorHex,
        stroke: '#020617',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.notices.push({
      x,
      y,
      vy: -28,
      textObj: obj,
      ttlMs: 1050,
      maxTtlMs: 1050,
    });
  }

  // ==================== HUD & RENDERING ====================

  private refreshHud(): void {
    const modeLabel = this.mode === 'campaign' ? 'CAMPAÑA' : 'INFINITO';
    this.levelText.setText(`${this.level.name.toUpperCase()}  •  ${modeLabel}`);
    this.scoreText.setText(this.score.toLocaleString());
    this.bestScore = Math.max(this.bestScore, this.score);
    this.bestScoreText.setText(`RÉCORD: ${this.bestScore.toLocaleString()}`);

    this.comboText.setText(`COMBO  x${this.combo + 1}`);
    this.comboText.setColor(this.combo >= 3 ? '#fde047' : '#38bdf8');
    this.feverBarFill.setScale(this.feverCharge / 100, 1);

    this.rainbowBtnTxt.setText(`[1] 🌈 ARCOÍRIS  (x${this.rainbowCharges})`);
    this.bombBtnTxt.setText(`[2] 💣 BOMBA  (x${this.bombCharges})`);

    this.descentText.setText(
      `TIROS PARA DESCENSO\n${this.shotsUntilDrop} / ${this.level.shotsPerDrop}`
    );
    this.descentText.setColor(this.shotsUntilDrop <= 1 ? '#fb7185' : '#fde047');
    this.remainingText.setText(`BURBUJAS RESTANTES: ${this.grid.size}`);

    if (this.isOnlineMatch && (this.state === 'READY' || this.state === 'FLYING')) {
      multiplayerClient.sendTelemetry({
        score: this.score,
        kills: this.poppedTotal,
        level: this.level.index,
        statusLabel: `${this.score.toLocaleString()} pts • ${this.grid.size} burbujas`,
      });
    }
  }

  private renderFrame(): void {
    const { width, height } = this.scale;
    const fellowAlpha = Math.max(0.28, (GameConfig.clinical.fellowEyeContrast / 100) * 0.9);

    // 1. Deep backdrop (cached — redrawn only on level/size change)
    const backdropKey = `${this.level.bgTint}|${width}|${height}`;
    if (backdropKey !== this.lastBackdropKey) {
      this.lastBackdropKey = backdropKey;
      this.backdropGraphics.clear();
      this.backdropGraphics.fillStyle(this.level.bgTint, 1);
      this.backdropGraphics.fillRect(0, 0, width, height);
    }

    // 2. Static Arena Walls, Hex Reference Dots & Ceiling Bar (cached)
    const arenaKey = `${this.level.index}|${Math.round(this.ceilingOffsetPx * 10)}|${this.rowParityBase}|${Math.round(fellowAlpha * 100)}|${width}|${height}`;
    if (arenaKey !== this.lastArenaKey) {
      this.lastArenaKey = arenaKey;
      this.arenaGraphics.clear();
      this.arenaGraphics.fillStyle(0x040919, 0.92);
      this.arenaGraphics.fillRect(
        BS_ARENA_LEFT,
        BS_ARENA_TOP,
        BS_ARENA_RIGHT - BS_ARENA_LEFT,
        height - BS_ARENA_TOP - 14
      );

      // Subtle hex background dots for binocular depth reference
      for (let r = 0; r < 11; r++) {
        const cols = getColsForRow(r, this.rowParityBase);
        for (let c = 0; c < cols; c++) {
          const pt = hexCellToWorld(r, c, this.ceilingOffsetPx, this.rowParityBase);
          if (pt.y < BS_DANGER_Y - 10) {
            this.arenaGraphics.fillStyle(this.level.accentColor, fellowAlpha * 0.14);
            this.arenaGraphics.fillCircle(pt.x, pt.y, 2.5);
          }
        }
      }

      // Metallic Side Rails
      this.arenaGraphics.lineStyle(4, this.level.railColor, Math.min(1, fellowAlpha + 0.15));
      this.arenaGraphics.beginPath();
      this.arenaGraphics.moveTo(BS_ARENA_LEFT, BS_ARENA_TOP);
      this.arenaGraphics.lineTo(BS_ARENA_LEFT, height - 14);
      this.arenaGraphics.moveTo(BS_ARENA_RIGHT, BS_ARENA_TOP);
      this.arenaGraphics.lineTo(BS_ARENA_RIGHT, height - 14);
      this.arenaGraphics.strokePath();

      // Mechanical Ceiling Bar
      const ceilY = BS_ARENA_TOP + 10 + this.ceilingOffsetPx;
      this.arenaGraphics.fillStyle(0x1e293b, 0.95);
      this.arenaGraphics.fillRect(BS_ARENA_LEFT + 2, BS_ARENA_TOP, BS_ARENA_RIGHT - BS_ARENA_LEFT - 4, Math.max(8, ceilY - BS_ARENA_TOP));
      this.arenaGraphics.lineStyle(2.5, this.level.accentColor, 0.9);
      this.arenaGraphics.beginPath();
      this.arenaGraphics.moveTo(BS_ARENA_LEFT + 2, ceilY);
      this.arenaGraphics.lineTo(BS_ARENA_RIGHT - 2, ceilY);
      this.arenaGraphics.strokePath();
    }

    // 2b. Dynamic Danger Pulse & Cached Aim Raycast Preview
    this.aimGraphics.clear();
    this.aimGraphics.lineStyle(2, 0xf43f5e, 0.45 + Math.sin(this.worldTime * 4) * 0.2);
    for (let dx = BS_ARENA_LEFT + 8; dx < BS_ARENA_RIGHT - 12; dx += 18) {
      this.aimGraphics.beginPath();
      this.aimGraphics.moveTo(dx, BS_DANGER_Y);
      this.aimGraphics.lineTo(dx + 10, BS_DANGER_Y);
      this.aimGraphics.strokePath();
    }
    if (this.state === 'READY') {
      this.drawAimTrajectory();
    }

    // 3a. Cached Static Grid Bubbles (only redrawn when grid changes or rainbow pulses)
    let hasRainbowInGrid = false;
    for (const cell of this.grid.values()) {
      if (cell.special === 'rainbow') {
        hasRainbowInGrid = true;
        break;
      }
    }
    const rainbowPhase = hasRainbowInGrid ? Math.floor(this.worldTime * 5) % BUBBLE_COLOR_ORDER.length : 0;
    const gridKey = `${this.gridVersion}|${Math.round(this.ceilingOffsetPx * 10)}|${this.rowParityBase}|${rainbowPhase}`;
    if (gridKey !== this.renderedGridKey) {
      this.renderedGridKey = gridKey;
      this.gridBubblesGraphics.clear();
      this.grid.forEach((cell) => {
        const pos = hexCellToWorld(cell.row, cell.col, this.ceilingOffsetPx, this.rowParityBase);
        this.drawSingleBubble(
          pos.x,
          pos.y,
          BS_RADIUS - 1,
          cell.color,
          cell.special,
          cell.armorHp,
          1,
          this.gridBubblesGraphics
        );
      });
    }

    // 3b. Dynamic Orbs (Falling + Cannon + Loaded + Flying + Next Preview)
    this.orbGraphics.clear();

    for (let i = 0; i < this.fallingOrbs.length; i++) {
      const f = this.fallingOrbs[i];
      this.drawSingleBubble(f.x, f.y, BS_RADIUS - 1, f.color, f.special, 1, Math.max(0, f.alpha), this.orbGraphics);
    }

    // Launcher Base & Barrel
    this.drawCannon();

    // Active Loaded Bubble on Cannon
    if (this.state === 'READY') {
      this.drawSingleBubble(
        BS_CANNON_X,
        BS_CANNON_Y,
        BS_RADIUS - 1.5,
        this.activeOrb.color,
        this.activeOrb.special,
        1,
        1,
        this.orbGraphics
      );
    }

    // Flying Bubble
    if (this.flyingOrb) {
      this.drawSingleBubble(
        this.flyingOrb.x,
        this.flyingOrb.y,
        BS_RADIUS - 1.5,
        this.flyingOrb.color,
        this.flyingOrb.special,
        1,
        1,
        this.orbGraphics
      );
    }

    // Next Bubble inside Left Sidebar Preview Box
    this.drawSingleBubble(132, 278, 22, this.nextOrb.color, this.nextOrb.special, 1, 1, this.orbGraphics);

    // 4. Pop Bursts
    this.fxGraphics.clear();
    for (let i = 0; i < this.bursts.length; i++) {
      const b = this.bursts[i];
      const alpha = Math.max(0, b.ttlMs / b.maxTtlMs);
      this.fxGraphics.fillStyle(b.color, 0.3 * alpha);
      this.fxGraphics.fillCircle(b.x, b.y, b.radius);
      this.fxGraphics.lineStyle(2.5, 0xffffff, 0.85 * alpha);
      this.fxGraphics.strokeCircle(b.x, b.y, b.radius);
    }
  }

  private drawAimTrajectory(): void {
    const aimKey = `${Math.round(this.aimAngle * 1000)}|${Math.round(this.ceilingOffsetPx * 10)}|${this.rowParityBase}|${this.gridVersion}`;
    if (aimKey !== this.cachedAimKey) {
      this.cachedAimKey = aimKey;
      this.cachedAimDots.length = 0;
      this.cachedAimHit = null;

      let x = BS_CANNON_X;
      let y = BS_CANNON_Y;
      let vx = Math.cos(this.aimAngle);
      let vy = Math.sin(this.aimAngle);

      const stepPx = 11;
      const ceilingLimit = BS_ARENA_TOP + BS_RADIUS + 10 + this.ceilingOffsetPx;
      const hitRadSq = (BS_RADIUS * 1.8) * (BS_RADIUS * 1.8);
      let bounces = 0;

      for (let i = 0; i < 65; i++) {
        x += vx * stepPx;
        y += vy * stepPx;

        if (x <= BS_ARENA_LEFT + BS_RADIUS) {
          x = BS_ARENA_LEFT + BS_RADIUS;
          vx = Math.abs(vx);
          bounces += 1;
        } else if (x >= BS_ARENA_RIGHT - BS_RADIUS) {
          x = BS_ARENA_RIGHT - BS_RADIUS;
          vx = -Math.abs(vx);
          bounces += 1;
        }

        if (y <= ceilingLimit || bounces > 1) {
          this.cachedAimHit = { x, y, kind: 'ceiling' };
          break;
        }

        let hit = false;
        const approxRow = Math.round((y - ceilingLimit) / BS_ROW_DY);
        for (const cell of this.grid.values()) {
          if (Math.abs(cell.row - approxRow) > 2) continue;
          const p = hexCellToWorld(cell.row, cell.col, this.ceilingOffsetPx, this.rowParityBase);
          const dx = x - p.x;
          const dy = y - p.y;
          if (dx * dx + dy * dy <= hitRadSq) {
            hit = true;
            break;
          }
        }

        if (hit) {
          this.cachedAimHit = { x, y, kind: 'bubble' };
          break;
        }

        if (i >= 3 && i % 2 === 0) {
          this.cachedAimDots.push({ x, y });
        }
      }
    }

    const dotColor =
      this.activeOrb.special === 'rainbow'
        ? 0xf472b6
        : this.activeOrb.special === 'bomb'
        ? 0xf97316
        : BUBBLE_COLORS[this.activeOrb.color].highlight;

    for (let i = 0; i < this.cachedAimDots.length; i++) {
      const pt = this.cachedAimDots[i];
      this.aimGraphics.fillStyle(dotColor, Math.max(0.25, 0.85 - i * 0.016));
      this.aimGraphics.fillCircle(pt.x, pt.y, 3.2);
    }

    if (this.cachedAimHit) {
      if (this.cachedAimHit.kind === 'bubble') {
        this.aimGraphics.lineStyle(2.2, 0xfde047, 0.9);
        this.aimGraphics.strokeCircle(this.cachedAimHit.x, this.cachedAimHit.y, 7);
      } else {
        this.aimGraphics.lineStyle(2, 0xffffff, 0.8);
        this.aimGraphics.strokeCircle(this.cachedAimHit.x, this.cachedAimHit.y, 6);
      }
    }
  }

  private drawCannon(): void {
    const cx = BS_CANNON_X;
    const cy = BS_CANNON_Y;

    // Pedestal ring
    this.orbGraphics.fillStyle(0x0f172a, 1);
    this.orbGraphics.fillCircle(cx, cy, 34);
    this.orbGraphics.lineStyle(2.5, this.level.accentColor, 0.95);
    this.orbGraphics.strokeCircle(cx, cy, 34);

    // Aiming barrel
    const cos = Math.cos(this.aimAngle);
    const sin = Math.sin(this.aimAngle);
    this.orbGraphics.lineStyle(12, 0x334155, 1);
    this.orbGraphics.beginPath();
    this.orbGraphics.moveTo(cx, cy);
    this.orbGraphics.lineTo(cx + cos * 44, cy + sin * 44);
    this.orbGraphics.strokePath();

    this.orbGraphics.lineStyle(3.5, 0x38bdf8, 0.95);
    this.orbGraphics.beginPath();
    this.orbGraphics.moveTo(cx + cos * 16, cy + sin * 16);
    this.orbGraphics.lineTo(cx + cos * 46, cy + sin * 46);
    this.orbGraphics.strokePath();
  }

  private drawSingleBubble(
    x: number,
    y: number,
    r: number,
    color: BubbleColorId,
    special: BubbleSpecialType,
    armorHp: number,
    alpha: number,
    g: Phaser.GameObjects.Graphics = this.orbGraphics
  ): void {
    if (special === 'rainbow') {
      const idx = Math.floor(this.worldTime * 5) % BUBBLE_COLOR_ORDER.length;
      const cA = BUBBLE_COLORS[BUBBLE_COLOR_ORDER[idx]];
      const cB = BUBBLE_COLORS[BUBBLE_COLOR_ORDER[(idx + 2) % BUBBLE_COLOR_ORDER.length]];
      g.fillStyle(cA.fill, alpha);
      g.fillCircle(x, y, r);
      g.lineStyle(3, cB.highlight, alpha);
      g.strokeCircle(x, y, r - 2);
      g.fillStyle(0xffffff, 0.9 * alpha);
      g.fillCircle(x, y, r * 0.34);
      return;
    }

    if (special === 'bomb') {
      g.fillStyle(0x1f2937, alpha);
      g.fillCircle(x, y, r);
      g.lineStyle(3, 0xf97316, alpha);
      g.strokeCircle(x, y, r);
      g.fillStyle(0xfef08a, 0.95 * alpha);
      g.fillCircle(x, y, r * 0.42);
      return;
    }

    const def = BUBBLE_COLORS[color];
    g.fillStyle(def.fill, alpha);
    g.fillCircle(x, y, r);
    g.lineStyle(2.2, def.highlight, 0.92 * alpha);
    g.strokeCircle(x, y, r - 1);

    // Glossy specular bubble highlight
    g.fillStyle(0xffffff, 0.55 * alpha);
    g.fillCircle(x - r * 0.32, y - r * 0.32, r * 0.25);

    if (special === 'ice') {
      g.lineStyle(2, 0xe0f2fe, alpha);
      g.strokeCircle(x, y, r * 0.58);
    }

    if (armorHp > 1) {
      g.lineStyle(3.2, 0xe2e8f0, alpha);
      g.strokeCircle(x, y, r + 1);
      g.lineStyle(1.6, 0x38bdf8, alpha);
      g.strokeRect(x - 6, y - 6, 12, 12);
    }
  }

  // ==================== MODALS & END STATE ====================

  private destroyModal(): void {
    this.modalObjects.forEach((o) => {
      if (o && o.active) o.destroy();
    });
    this.modalObjects = [];
  }

  private togglePauseModal(): void {
    if (this.state === 'READY' || this.state === 'FLYING') {
      const prevState = this.state;
      this.state = 'PAUSED';
      this.openModal(
        'PAUSA — PRISM POP',
        `${this.level.name}\nPuntuación: ${this.score.toLocaleString()}  •  Burbujas restantes: ${this.grid.size}`,
        this.level.accentColor,
        [
          {
            label: '▶ REANUDAR PARTIDA',
            color: 0x0284c7,
            onClick: () => {
              this.destroyModal();
              this.state = prevState;
            },
          },
          {
            label: '🔄 REINICIAR SECTOR',
            color: 0x334155,
            onClick: () => this.scene.restart(),
          },
          {
            label: '← MENÚ DE BUBBLE SHOOTER',
            color: 0x1e293b,
            onClick: () => this.scene.start('BubbleShooterWelcomeScene'),
          },
        ]
      );
    } else if (this.state === 'PAUSED') {
      this.destroyModal();
      this.state = this.flyingOrb ? 'FLYING' : 'READY';
    }
  }

  private triggerEndState(victory: boolean): void {
    this.state = victory ? 'VICTORY' : 'DEFEAT';
    if (!victory) {
      AchievementManager.resetErrorFreeStreak('bubble_shooter');
    }

    const clearBonus = victory ? 1200 + this.level.index * 300 : 0;
    this.score += clearBonus;
    saveBubbleShooterRecord(this.score, this.level.index, victory, this.poppedTotal);

    if (this.isOnlineMatch) {
      multiplayerClient.finishRun({
        score: this.score,
        kills: this.poppedTotal,
        level: this.level.index,
        eliminated: !victory,
        coopSuccess: victory,
        statusLabel: victory ? 'Tablero limpio' : 'Línea superada',
      });
    }

    TelemetryService.getInstance().logEvent('SESSION_COMPLETED', {
      game: 'bubble_shooter',
      level: this.level.index,
      mode: this.mode,
      victory,
      score: this.score,
      poppedTotal: this.poppedTotal,
    });

    if (victory) {
      AchievementManager.recordStat('bubble_shooter', 'bs_wins', 1);
      SoundSystem.getInstance().playDashWin();

      const nextLevel = BUBBLE_LEVELS.find((l) => l.index === this.level.index + 1);
      const actions: Array<{ label: string; color: number; onClick: () => void }> = [];
      if (nextLevel) {
        actions.push({
          label: `▶ SIGUIENTE: ${nextLevel.shortName}`,
          color: 0x059669,
          onClick: () => {
            BUBBLE_SHOOTER_SESSION.levelIndex = nextLevel.index;
            this.scene.restart();
          },
        });
      }
      actions.push({
        label: '🔄 REPETIR SECTOR',
        color: nextLevel ? 0x0e7490 : 0x059669,
        onClick: () => this.scene.restart(),
      });
      actions.push({
        label: '← MENÚ DEL JUEGO',
        color: 0x1e293b,
        onClick: () => this.scene.start('BubbleShooterWelcomeScene'),
      });

      this.openModal(
        nextLevel ? `¡${this.level.shortName} COMPLETADO!` : '¡TODOS LOS SECTORES COMPLETADOS!',
        `Tablero despejado en ${this.level.name}.\nPuntuación: ${this.score.toLocaleString()}  •  Bonus Limpieza: +${clearBonus}`,
        0x34d399,
        actions
      );
    } else {
      SoundSystem.getInstance().playArkanoidGameOver();
      this.openModal(
        'LÍNEA LÍMITE SUPERADA',
        `Las burbujas cruzaron la línea de peligro en ${this.level.name}.\nPuntuación Final: ${this.score.toLocaleString()}  •  Explotadas: ${this.poppedTotal}`,
        0xf43f5e,
        [
          {
            label: '🔄 REINTENTAR SECTOR',
            color: 0xe11d48,
            onClick: () => this.scene.restart(),
          },
          {
            label: '← MENÚ DEL JUEGO',
            color: 0x1e293b,
            onClick: () => this.scene.start('BubbleShooterWelcomeScene'),
          },
        ]
      );
    }
  }

  private openModal(
    title: string,
    body: string,
    accent: number,
    actions: Array<{ label: string; color: number; onClick: () => void }>
  ): void {
    this.destroyModal();
    const { width, height } = this.scale;
    const cx = width / 2;
    const cy = height / 2;

    const scrim = this.add
      .rectangle(cx, cy, width, height, 0x020617, 0.78)
      .setInteractive()
      .setDepth(40);
    const panel = this.add
      .rectangle(cx, cy, 520, 290 + (actions.length > 2 ? 40 : 0), 0x09132b, 0.97)
      .setStrokeStyle(2.5, accent)
      .setDepth(41);
    const titleTxt = this.add
      .text(cx, cy - 102, title, {
        fontSize: '21px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(42);
    const bodyTxt = this.add
      .text(cx, cy - 38, body, {
        fontSize: '12.5px',
        color: '#cbd5e1',
        align: 'center',
        lineSpacing: 6,
        wordWrap: { width: 470 },
      })
      .setOrigin(0.5)
      .setDepth(42);

    this.modalObjects.push(scrim, panel, titleTxt, bodyTxt);

    actions.forEach((act, idx) => {
      const by = cy + 32 + idx * 46;
      const btnBg = this.add
        .rectangle(cx, by, 320, 36, act.color, 0.96)
        .setStrokeStyle(1.6, 0xe2e8f0, 0.65)
        .setInteractive({ useHandCursor: true })
        .setDepth(42);
      const btnTxt = this.add
        .text(cx, by, act.label, {
          fontSize: '13px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#ffffff',
        })
        .setOrigin(0.5)
        .setDepth(43);

      btnBg.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        act.onClick();
      });

      this.modalObjects.push(btnBg, btnTxt);
    });
  }
}
