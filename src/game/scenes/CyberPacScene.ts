import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SoundSystem } from '../systems/SoundSystem';
import { TutorialModeManager } from '../systems/TutorialModeManager';
import { AchievementManager } from '../systems/AchievementManager';
import { TelemetryService } from '../telemetry/TelemetryService';
import { ParticleFX, triggerImpactJuice } from '../graphics/ParticleFX';
import { multiplayerClient, type MpRoomMode } from '../../services/multiplayerClient';
import { deriveSubSeed, mulberry32 } from '../multiplayer/gameRules';
import { clampDeltaSec } from '../performance/GamePerfUtils';
import { PerformanceMonitor } from '../performance/PerformanceMonitor';

type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | 'NONE';

interface Ghost {
  id: string;
  name: string;
  color: number;
  tileX: number;
  tileY: number;
  pixelX: number;
  pixelY: number;
  dir: Direction;
  targetTileX: number;
  targetTileY: number;
  homeTileX: number;
  homeTileY: number;
  state: 'in_house' | 'active' | 'frightened' | 'eaten';
  graphics: Phaser.GameObjects.Graphics;
  speed: number;
  houseTimer: number;
  lastTurnTileX: number;
  lastTurnTileY: number;
}

interface ScoreFloater {
  x: number;
  y: number;
  text: Phaser.GameObjects.Text;
}

export class CyberPacScene extends Phaser.Scene {
  private soundSystem!: SoundSystem;
  private telemetry!: TelemetryService;
  private particleFX!: ParticleFX;

  // Arena & Maze Configuration (21 x 21 grid, 24px per tile)
  private arenaX = 260;
  private arenaY = 40;
  private tileSize = 24;
  private gridCols = 21;
  private gridRows = 21;

  // Maze Raw Layout
  // 1 = Wall, 0 = Dot, 2 = Power Pellet, 3 = Empty, 4 = Ghost House, 5 = Ghost Door, 9 = Warp Tunnel
  private rawMaze: number[][] = [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 2, 1],
    [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1],
    [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1],
    [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1],
    [1, 1, 1, 1, 1, 0, 1, 1, 1, 3, 1, 3, 1, 1, 1, 0, 1, 1, 1, 1, 1],
    [3, 3, 3, 3, 1, 0, 1, 3, 3, 3, 3, 3, 3, 3, 1, 0, 1, 3, 3, 3, 3],
    [1, 1, 1, 1, 1, 0, 1, 3, 1, 1, 5, 1, 1, 3, 1, 0, 1, 1, 1, 1, 1],
    [9, 3, 3, 3, 3, 0, 3, 3, 1, 4, 4, 4, 1, 3, 3, 0, 3, 3, 3, 3, 9],
    [1, 1, 1, 1, 1, 0, 1, 3, 1, 1, 1, 1, 1, 3, 1, 0, 1, 1, 1, 1, 1],
    [3, 3, 3, 3, 1, 0, 1, 3, 3, 3, 3, 3, 3, 3, 1, 0, 1, 3, 3, 3, 3],
    [1, 1, 1, 1, 1, 0, 1, 3, 1, 1, 1, 1, 1, 3, 1, 0, 1, 1, 1, 1, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1],
    [1, 2, 0, 0, 1, 0, 0, 0, 0, 0, 3, 0, 0, 0, 0, 0, 1, 0, 0, 2, 1],
    [1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1],
    [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1],
    [1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  ];

  // Active Maze State (Tracks remaining dots)
  private currentGrid: number[][] = [];
  private totalDots = 0;
  private dotsRemaining = 0;
  private mazeWallGraphics!: Phaser.GameObjects.Graphics;
  private dotsGraphics!: Phaser.GameObjects.Graphics;
  private powerPelletsGraphics!: Phaser.GameObjects.Graphics;
  private powerPelletCells: Array<{ cx: number; cy: number }> = [];

  // Pac-Hero State
  private pacTileX = 10;
  private pacTileY = 16;
  private pacPixelX = 0;
  private pacPixelY = 0;
  private pacCurrentDir: Direction = 'NONE';
  private pacNextDir: Direction = 'NONE';
  private pacSpeed = 135;
  private pacMouthAngle = 45;
  private pacMouthClosing = true;
  private pacGraphics!: Phaser.GameObjects.Graphics;

  // Ghosts
  private ghosts: Ghost[] = [];
  private frightenedTimer = 0;
  private frightenedDuration = 9.0;
  private ghostMultiplier = 1;

  // Bonus Fruit / Chip
  private fruitActive = false;
  private fruitTileX = 10;
  private fruitTileY = 12;
  private fruitGraphics?: Phaser.GameObjects.Graphics;
  private fruitTimer = 0;

  // Stats & Progress
  private currentStage = 1;
  private totalStages = 4;
  private stageNames = [
    'Sector 1: Circuito Neural Alfa',
    'Sector 2: Córtex Ciber-Óptico',
    'Sector 3: Laberinto Cuántico',
    'Sector 4: Núcleo Cortical Máster',
  ];
  private score = 0;
  private lives = 3;
  private combo = 0;
  private isPaused = false;
  private isGameOver = false;
  private isVictory = false;

  // Float text
  private floaters: ScoreFloater[] = [];

  // Inputs
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyW!: Phaser.Input.Keyboard.Key;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyS!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;

  // UI Text & Graphics Elements
  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private livesGraphics!: Phaser.GameObjects.Graphics;
  private stageText!: Phaser.GameObjects.Text;
  private dotsLeftText!: Phaser.GameObjects.Text;
  private bannerText!: Phaser.GameObjects.Text;
  private contrastIndicatorText!: Phaser.GameObjects.Text;

  // Online Multiplayer State
  private isOnlineMatch = false;
  private mpMode: MpRoomMode = 'versus';
  private mpPrng?: () => number;
  private mpPosAccum = 0;
  private mpTelAccum = 0;
  private mpRelayUnsub?: () => void;
  private ghostsEaten = 0;
  private remotePacsGraphics?: Phaser.GameObjects.Graphics;
  private remotePacs = new Map<
    string,
    {
      name: string;
      colorHex: string;
      x: number;
      targetX: number;
      y: number;
      targetY: number;
      dir: Direction;
      mouth: number;
      stage: number;
      labelObj?: Phaser.GameObjects.Text;
    }
  >();

  constructor() {
    super({ key: 'CyberPacScene' });
  }

  create(): void {
    const { width, height } = this.scale;
    this.soundSystem = SoundSystem.getInstance();
    this.telemetry = TelemetryService.getInstance();

    // Reset game state
    this.score = 0;
    this.lives = 3;
    this.currentStage = 1;
    this.isGameOver = false;
    this.isVictory = false;
    this.isPaused = false;
    this.floaters = [];

    this.particleFX = new ParticleFX(this);

    // Keyboard inputs
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.keyW = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
      this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
      this.keyS = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
      this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    }

    // Backdrop & Sidebar
    this.createBackdrop(width, height);
    this.createSidebarUI();

    // Layers
    this.livesGraphics = this.add.graphics().setDepth(20);
    this.mazeWallGraphics = this.add.graphics();
    this.dotsGraphics = this.add.graphics();
    this.powerPelletsGraphics = this.add.graphics();
    this.pacGraphics = this.add.graphics();

    this.isOnlineMatch = multiplayerClient.isInActiveMatch('cyber_pac');
    this.mpMode = multiplayerClient.getSnapshot().room?.mode ?? 'versus';
    this.mpPosAccum = 0;
    this.mpTelAccum = 0;
    this.ghostsEaten = 0;
    this.remotePacs.clear();
    if (this.isOnlineMatch) {
      this.remotePacsGraphics = this.add.graphics().setDepth(18);
    }

    // Init Maze & Ghosts
    this.loadStage(this.currentStage);

    // Pointer Swipe / Tap input support
    this.setupPointerControls();

    if (this.isOnlineMatch) {
      this.mpRelayUnsub = multiplayerClient.onActionRelay((relay) => {
        const myId = multiplayerClient.getSnapshot().clientId;
        if (!myId || relay.playerId === myId) return;
        const p = relay.payload;

        if (relay.kind === 'pac_pos') {
          const rx = Number(p.x ?? this.pacPixelX);
          const ry = Number(p.y ?? this.pacPixelY);
          const dir = (typeof p.dir === 'string' ? p.dir : 'NONE') as Direction;
          const mouth = Number(p.fr ?? 25);
          const stage = Number(p.stage ?? 1);
          let rp = this.remotePacs.get(relay.playerId);
          if (!rp) {
            const labelObj = this.add
              .text(rx, ry - 18, relay.playerName.slice(0, 10), {
                fontSize: '9px',
                fontStyle: 'bold',
                fontFamily: 'monospace',
                color: relay.playerColor || '#38bdf8',
                backgroundColor: '#020617cc',
                padding: { x: 3, y: 1 },
              })
              .setOrigin(0.5)
              .setDepth(19);
            rp = {
              name: relay.playerName,
              colorHex: relay.playerColor || '#38bdf8',
              x: rx,
              targetX: rx,
              y: ry,
              targetY: ry,
              dir,
              mouth,
              stage,
              labelObj,
            };
            this.remotePacs.set(relay.playerId, rp);
          } else {
            rp.targetX = rx;
            rp.targetY = ry;
            rp.dir = dir;
            rp.mouth = mouth;
            rp.stage = stage;
          }
        } else if (relay.kind === 'pac_pellet' && this.mpMode === 'versus') {
          const stage = Number(p.stage ?? 1);
          const tx = Number(p.tx ?? -1);
          const ty = Number(p.ty ?? -1);
          const isPower = Boolean(p.isPower);
          if (
            stage === this.currentStage &&
            tx >= 0 &&
            tx < this.gridCols &&
            ty >= 0 &&
            ty < this.gridRows
          ) {
            const cur = this.currentGrid[ty]?.[tx];
            if (cur === 0 || cur === 2) {
              this.currentGrid[ty][tx] = 3;
              this.dotsRemaining = Math.max(0, this.dotsRemaining - 1);
              this.dotsLeftText.setText(`${this.dotsRemaining} / ${this.totalDots}`);
              this.renderDots();
              if (isPower) {
                this.frightenedTimer = this.frightenedDuration;
                this.ghostMultiplier = 1;
                this.ghosts.forEach((g) => {
                  if (g.state === 'active') g.state = 'frightened';
                });
              }
              this.checkStageProgress();
            }
          }
        } else if (relay.kind === 'pac_stage' && this.mpMode === 'versus') {
          const nextStage = Number(p.stage ?? 1);
          if (nextStage > this.currentStage && nextStage <= this.totalStages && !this.isGameOver && !this.isVictory) {
            this.currentStage = nextStage;
            this.loadStage(this.currentStage);
          }
        }
      });
    }

    this.events.once('shutdown', () => {
      if (this.mpRelayUnsub) {
        this.mpRelayUnsub();
        this.mpRelayUnsub = undefined;
      }
      this.remotePacs.forEach((rp) => rp.labelObj?.destroy());
      this.remotePacs.clear();
      if (this.remotePacsGraphics) {
        this.remotePacsGraphics.destroy();
        this.remotePacsGraphics = undefined;
      }
    });

    this.telemetry.logEvent('PLANET_STARTED', {
      game: 'CyberPac90s',
      contrast: GameConfig.clinical.fellowEyeContrast,
      stage: this.currentStage,
    });

    if (!this.isOnlineMatch) {
      TutorialModeManager.attachFirstLevelOverlay(this, {
        gameId: 'cyber_pac',
        isFirstLevel: this.currentStage === 1,
        onPauseChange: (paused) => {
          this.isPaused = paused;
        },
      });
    }
  }

  // Dichoptic channel helpers
  private getChannelColor(channel: 'amblyopic' | 'fellow' | 'binocular', baseColor?: number): number {
    const isAmblyopicLeft = GameConfig.clinical.amblyopicEye === 'LEFT';
    if (channel === 'amblyopic') {
      return isAmblyopicLeft ? 0xf43f5e : 0x06b6d4;
    }
    if (channel === 'fellow') {
      return isAmblyopicLeft ? 0x06b6d4 : 0xf43f5e;
    }
    return baseColor !== undefined ? baseColor : 0xffffff;
  }

  private getChannelAlpha(channel: 'amblyopic' | 'fellow' | 'binocular'): number {
    if (channel === 'amblyopic') return 1.0;
    if (channel === 'fellow') {
      return Math.max(0.15, Math.min(1.0, GameConfig.clinical.fellowEyeContrast / 100));
    }
    return 1.0;
  }

  private animTime = 0;

  private createBackdrop(width: number, height: number): void {
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x020617, 0x050a19, 0x0a0f1e, 0x030712, 1);
    bg.fillRect(0, 0, width, height);

    // Maze Outer Plate with Double Glowing Neon Cyan Border
    const mazeW = this.gridCols * this.tileSize;
    const mazeH = this.gridRows * this.tileSize;
    const plate = this.add.graphics();

    plate.fillStyle(0x030712, 0.98);
    plate.fillRect(this.arenaX - 6, this.arenaY - 6, mazeW + 12, mazeH + 12);

    const cyanNeon = this.getChannelColor('fellow', 0x00f3ff);
    const cyanAlpha = this.getChannelAlpha('fellow');

    // Double Glowing Neon Cyan Frame
    plate.lineStyle(3.5, cyanNeon, cyanAlpha);
    plate.strokeRoundedRect(this.arenaX - 10, this.arenaY - 10, mazeW + 20, mazeH + 20, 8);

    plate.lineStyle(1.5, 0x38bdf8, cyanAlpha * 0.7);
    plate.strokeRoundedRect(this.arenaX - 6, this.arenaY - 6, mazeW + 12, mazeH + 12, 6);
  }

  private createSidebarUI(): void {
    const panelX = 20;
    const panelY = 24;

    // Title Section matching image 1:1
    this.add.text(panelX + 10, panelY + 10, 'CYBER PAC 90s', {
      fontSize: '22px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#ffee00',
    });

    this.add.text(panelX + 10, panelY + 38, 'TERAPIA DE CAMPO VISUAL', {
      fontSize: '11px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#38bdf8',
    });

    // PUNTUACIÓN
    this.add.text(panelX + 10, panelY + 70, 'PUNTUACIÓN', {
      fontSize: '12px',
      color: '#ffffff',
      fontStyle: 'bold',
    });

    this.scoreText = this.add.text(panelX + 10, panelY + 88, '00050', {
      fontSize: '26px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#ffee00',
    });

    // VIDAS PAC-HERO
    this.add.text(panelX + 10, panelY + 130, 'VIDAS PAC-HERO', {
      fontSize: '12px',
      color: '#ffffff',
      fontStyle: 'bold',
    });

    this.livesText = this.add.text(panelX + 10, panelY + 148, '🟡 🟡 🟡', {
      fontSize: '18px',
    });

    // SECTOR LABERINTO
    this.add.text(panelX + 10, panelY + 186, 'SECTOR LABERINTO', {
      fontSize: '12px',
      color: '#ffffff',
      fontStyle: 'bold',
    });

    this.stageText = this.add.text(panelX + 10, panelY + 204, '1 / 4', {
      fontSize: '18px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#ffee00',
    });

    // DATOS RESTANTES
    this.add.text(panelX + 10, panelY + 238, 'DATOS RESTANTES', {
      fontSize: '12px',
      color: '#ffffff',
      fontStyle: 'bold',
    });

    this.dotsLeftText = this.add.text(panelX + 10, panelY + 256, '146 / 151', {
      fontSize: '18px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#38bdf8',
    });

    // ESTADO CLÍNICO Box (Cyan neon glowing bordered box)
    const clinicalContainer = this.add.container(panelX + 115, panelY + 325);
    const contrastBox = this.add.rectangle(0, 0, 210, 68, 0x041628, 0.95);
    contrastBox.setStrokeStyle(2, 0x00f3ff);

    const clinicalTitle = this.add.text(0, -20, 'ESTADO CLÍNICO', {
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#00f3ff',
    }).setOrigin(0.5);

    this.contrastIndicatorText = this.add.text(
      0,
      6,
      `Ojo Sano: ${GameConfig.clinical.fellowEyeContrast}%\nOjo Ambliope: 100%`,
      {
        fontSize: '11px',
        color: '#e2e8f0',
        align: 'center',
        lineSpacing: 4,
      }
    ).setOrigin(0.5);

    clinicalContainer.add([contrastBox, clinicalTitle, this.contrastIndicatorText]);

    // Current Sector Subtitle (Neon Green monospace)
    this.bannerText = this.add.text(panelX + 10, panelY + 380, 'Sector 1: Circuito Neural Alfa', {
      fontSize: '13px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#22c55e',
    });

    // Action Buttons
    const btnW = 210;
    const btnH = 36;

    // Pause Button (Dark Blue with Cyan Glow)
    const pauseBtn = this.add.container(panelX + 115, panelY + 425);
    const pauseBg = this.add.rectangle(0, 0, btnW, btnH, 0x0f2942, 1);
    pauseBg.setStrokeStyle(2, 0x00f3ff);
    pauseBg.setInteractive({ useHandCursor: true });
    const pauseText = this.add.text(0, 0, '❚❚ PAUSAR', {
      fontSize: '13px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#ffffff',
    }).setOrigin(0.5);
    pauseBtn.add([pauseBg, pauseText]);

    pauseBg.on('pointerdown', () => {
      this.isPaused = !this.isPaused;
      pauseText.setText(this.isPaused ? '▶ CONTINUAR' : '❚❚ PAUSAR');
      this.soundSystem.playButtonClick();
    });

    // Exit Button (Red Button with Red Glow)
    const exitBtn = this.add.container(panelX + 115, panelY + 472);
    const exitBg = this.add.rectangle(0, 0, btnW, btnH, 0x7f1d1d, 1);
    exitBg.setStrokeStyle(2, 0xef4444);
    exitBg.setInteractive({ useHandCursor: true });
    const exitText = this.add.text(0, 0, 'SALIR AL MENÚ', {
      fontSize: '12px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#ffffff',
    }).setOrigin(0.5);
    exitBtn.add([exitBg, exitText]);

    exitBg.on('pointerdown', () => {
      this.soundSystem.playButtonClick();
      this.scene.start('WelcomeScene');
    });

    // Bottom Footer Hint Bar
    const footerText = this.add.text(520, 576, '🎮 Controles: Flechas o [W][A][S][D] para girar en cruces • Come Super-Energizadores para cazar fantasmas', {
      fontSize: '11px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#ffee00',
    }).setOrigin(0.5);
  }

  private setupPointerControls(): void {
    let startX = 0;
    let startY = 0;

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      startX = pointer.x;
      startY = pointer.y;
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const dx = pointer.x - startX;
      const dy = pointer.y - startY;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist > 20) {
        if (Math.abs(dx) > Math.abs(dy)) {
          this.pacNextDir = dx > 0 ? 'RIGHT' : 'LEFT';
        } else {
          this.pacNextDir = dy > 0 ? 'DOWN' : 'UP';
        }
      }
    });
  }

  private loadStage(stageNum: number): void {
    this.mpPrng = this.isOnlineMatch
      ? mulberry32(deriveSubSeed(multiplayerClient.getRoomSeed(), stageNum))
      : undefined;

    this.stageText.setText(`${stageNum} / ${this.totalStages}`);
    this.showBanner(this.stageNames[stageNum - 1]);

    // Clone fresh grid
    this.currentGrid = this.rawMaze.map((row) => [...row]);

    // Count dots
    this.totalDots = 0;
    for (let r = 0; r < this.gridRows; r++) {
      for (let c = 0; c < this.gridCols; c++) {
        if (this.currentGrid[r][c] === 0 || this.currentGrid[r][c] === 2) {
          this.totalDots++;
        }
      }
    }
    this.dotsRemaining = this.totalDots;

    if (this.isOnlineMatch && this.mpMode === 'versus') {
      const eatenKeys = multiplayerClient.getSnapshot().room?.sharedState?.pelletsEaten ?? [];
      const prefix = `${stageNum}_`;
      for (const k of eatenKeys) {
        if (!k.startsWith(prefix)) continue;
        const parts = k.split('_');
        const tx = Number(parts[1]);
        const ty = Number(parts[2]);
        if (
          Number.isInteger(tx) &&
          Number.isInteger(ty) &&
          (this.currentGrid[ty]?.[tx] === 0 || this.currentGrid[ty]?.[tx] === 2)
        ) {
          this.currentGrid[ty][tx] = 3;
          this.dotsRemaining = Math.max(0, this.dotsRemaining - 1);
        }
      }
    }

    this.dotsLeftText.setText(`${this.dotsRemaining} / ${this.totalDots}`);

    // Pac-Hero start position
    this.pacTileX = 10;
    this.pacTileY = 16;
    this.pacPixelX = this.arenaX + this.pacTileX * this.tileSize + this.tileSize / 2;
    this.pacPixelY = this.arenaY + this.pacTileY * this.tileSize + this.tileSize / 2;
    this.pacCurrentDir = 'NONE';
    this.pacNextDir = 'LEFT';
    this.pacSpeed = 130 + stageNum * 8;

    // Destroy old ghosts
    this.ghosts.forEach((g) => g.graphics.destroy());
    this.ghosts = [];
    if (this.fruitGraphics) {
      this.fruitGraphics.destroy();
      this.fruitGraphics = undefined;
    }
    this.fruitActive = false;

    // Spawn 4 Ghosts
    this.spawnGhosts();

    // Render static maze walls, dots & lives
    this.renderMazeWalls();
    this.renderDots();
    this.renderLivesUI();
  }

  private spawnGhosts(): void {
    const ghostDefs = [
      { id: 'blinky', name: 'Blinky', color: 0xef4444, homeX: 19, homeY: 1, initX: 10, initY: 8, timer: 0 },
      { id: 'pinky', name: 'Pinky', color: 0xec4899, homeX: 1, homeY: 1, initX: 9, initY: 10, timer: 2.0 },
      { id: 'inky', name: 'Inky', color: 0x06b6d4, homeX: 19, homeY: 19, initX: 10, initY: 10, timer: 4.5 },
      { id: 'clyde', name: 'Clyde', color: 0xf97316, homeX: 1, homeY: 19, initX: 11, initY: 10, timer: 7.0 },
    ];

    ghostDefs.forEach((def) => {
      const g = this.add.graphics();
      const ghost: Ghost = {
        id: def.id,
        name: def.name,
        color: def.color,
        tileX: def.initX,
        tileY: def.initY,
        pixelX: this.arenaX + def.initX * this.tileSize + this.tileSize / 2,
        pixelY: this.arenaY + def.initY * this.tileSize + this.tileSize / 2,
        dir: 'UP',
        targetTileX: def.homeX,
        targetTileY: def.homeY,
        homeTileX: def.homeX,
        homeTileY: def.homeY,
        state: def.timer === 0 ? 'active' : 'in_house',
        graphics: g,
        speed: 105 + this.currentStage * 6,
        houseTimer: def.timer,
        lastTurnTileX: -1,
        lastTurnTileY: -1,
      };
      this.ghosts.push(ghost);
    });
  }

  private renderMazeWalls(): void {
    this.mazeWallGraphics.clear();

    const tint = this.getChannelColor('fellow', 0x00f3ff);
    const alpha = this.getChannelAlpha('fellow');

    for (let r = 0; r < this.gridRows; r++) {
      for (let c = 0; c < this.gridCols; c++) {
        const cell = this.currentGrid[r][c];
        const x = this.arenaX + c * this.tileSize;
        const y = this.arenaY + r * this.tileSize;

        if (cell === 1) {
          // Dark rounded block with cyan glowing neon outline
          this.mazeWallGraphics.fillStyle(0x041628, 0.96);
          this.mazeWallGraphics.fillRect(x, y, this.tileSize, this.tileSize);

          this.mazeWallGraphics.lineStyle(2, tint, alpha);
          this.mazeWallGraphics.strokeRoundedRect(x + 1, y + 1, this.tileSize - 2, this.tileSize - 2, 4);
        } else if (cell === 5) {
          // Ghost House Gate Door
          this.mazeWallGraphics.lineStyle(3, 0xf43f5e, alpha * 0.9);
          this.mazeWallGraphics.lineBetween(x, y + this.tileSize / 2, x + this.tileSize, y + this.tileSize / 2);
        }
      }
    }
  }

  private renderDots(): void {
    this.dotsGraphics.clear();
    this.powerPelletCells.length = 0;

    const dotTint = this.getChannelColor('fellow', 0xf8fafc);
    const dotAlpha = this.getChannelAlpha('fellow');

    this.dotsGraphics.fillStyle(dotTint, dotAlpha * 0.9);
    for (let r = 0; r < this.gridRows; r++) {
      for (let c = 0; c < this.gridCols; c++) {
        const cell = this.currentGrid[r][c];
        if (cell === 0) {
          const cx = this.arenaX + c * this.tileSize + this.tileSize / 2;
          const cy = this.arenaY + r * this.tileSize + this.tileSize / 2;
          this.dotsGraphics.fillCircle(cx, cy, 3);
        } else if (cell === 2) {
          this.powerPelletCells.push({
            cx: this.arenaX + c * this.tileSize + this.tileSize / 2,
            cy: this.arenaY + r * this.tileSize + this.tileSize / 2,
          });
        }
      }
    }
    this.renderPowerPellets();
  }

  private renderPowerPellets(): void {
    this.powerPelletsGraphics.clear();
    if (this.powerPelletCells.length === 0) return;

    const powerTint = this.getChannelColor('amblyopic', 0xf43f5e);
    const powerAlpha = this.getChannelAlpha('amblyopic');
    const pulse = 10 + Math.sin(this.animTime * 6) * 1.5;

    for (let i = 0; i < this.powerPelletCells.length; i++) {
      const { cx, cy } = this.powerPelletCells[i];
      // Super Energizer (Large glowing red/pink pulsing sphere in 4 corners)
      this.powerPelletsGraphics.fillStyle(0xff66cc, powerAlpha * 0.4);
      this.powerPelletsGraphics.fillCircle(cx, cy, pulse + 6);

      this.powerPelletsGraphics.fillStyle(powerTint, powerAlpha);
      this.powerPelletsGraphics.fillCircle(cx, cy, pulse);

      // Specular light highlight dot on sphere
      this.powerPelletsGraphics.fillStyle(0xffffff, powerAlpha * 0.95);
      this.powerPelletsGraphics.fillCircle(cx - pulse * 0.35, cy - pulse * 0.35, pulse * 0.3);

      this.powerPelletsGraphics.lineStyle(1.5, 0xffffff, powerAlpha * 0.85);
      this.powerPelletsGraphics.strokeCircle(cx, cy, pulse);
    }
  }

  private renderLivesUI(): void {
    if (!this.livesGraphics) return;
    this.livesGraphics.clear();

    const panelX = 20;
    const panelY = 24;
    const startX = panelX + 24;
    const startY = panelY + 158;
    const spacing = 28;

    for (let i = 0; i < this.lives; i++) {
      const lx = startX + i * spacing;

      // Glow aura
      this.livesGraphics.fillStyle(0xffee00, 0.3);
      this.livesGraphics.fillCircle(lx, startY, 13);

      // Yellow Pacman Wedge facing right
      this.livesGraphics.fillStyle(0xffee00, 1);
      const startAngle = Phaser.Math.DegToRad(35);
      const endAngle = Phaser.Math.DegToRad(325);
      this.livesGraphics.slice(lx, startY, 11, startAngle, endAngle, false);
      this.livesGraphics.fillPath();

      // Eye dot
      this.livesGraphics.fillStyle(0x000000, 1);
      this.livesGraphics.fillCircle(lx + 2, startY - 5, 1.8);
    }
  }

  private showBanner(text: string): void {
    this.bannerText.setText(text);
    this.tweens.add({
      targets: this.bannerText,
      alpha: { from: 1, to: 0.3 },
      yoyo: true,
      repeat: 3,
      duration: 350,
      onComplete: () => {
        this.bannerText.setAlpha(1);
      },
    });
  }

  override update(_time: number, delta: number): void {
    if (this.isPaused || this.isGameOver || this.isVictory) return;

    AchievementManager.tickErrorFree('cyber_pac', delta);

    const deltaSec = clampDeltaSec(delta, 0.05);
    this.animTime += deltaSec;

    // Only animate the 4 pulsing super energizers (static maze dots are cached in dotsGraphics)
    this.renderPowerPellets();

    // Update ParticleFX
    this.particleFX.update(deltaSec);

    // Handle Keyboard Input Direction Buffer
    this.handleInput();

    // Update Pac-Hero Movement
    this.updatePacMovement(deltaSec);

    // Update Frightened Timer & Multiplier
    if (this.frightenedTimer > 0) {
      this.frightenedTimer -= deltaSec;
      if (this.frightenedTimer <= 0) {
        this.frightenedTimer = 0;
        this.ghosts.forEach((g) => {
          if (g.state === 'frightened') g.state = 'active';
        });
        this.bannerText.setText('');
      }
    }

    // Update Ghosts (timed for real PerformanceMonitor AI telemetry)
    const aiStartMs = performance.now();
    this.updateGhosts(deltaSec);
    PerformanceMonitor.recordAiTime(performance.now() - aiStartMs);

    // Update Bonus Fruit
    this.updateFruit(deltaSec);

    // Render Dynamic Characters
    this.renderPac();
    this.renderGhosts();
    this.renderFruit();

    // Check Collisions & Wins
    this.checkCollisions();

    if (this.isOnlineMatch) {
      this.updateMultiplayerMaze(delta, deltaSec);
    }
  }

  private updateMultiplayerMaze(deltaMs: number, deltaSec: number): void {
    this.mpPosAccum += deltaMs;
    if (this.mpPosAccum >= 66) {
      this.mpPosAccum = 0;
      multiplayerClient.sendAction('pac_pos', {
        x: Math.round(this.pacPixelX),
        y: Math.round(this.pacPixelY),
        dir: this.pacCurrentDir,
        fr: Math.round(this.pacMouthAngle),
        stage: this.currentStage,
      });
    }

    this.mpTelAccum += deltaMs;
    if (this.mpTelAccum >= 380) {
      this.mpTelAccum = 0;
      const stagePct =
        ((this.currentStage - 1) / this.totalStages) * 100 +
        ((this.totalDots - this.dotsRemaining) / Math.max(1, this.totalDots)) * (100 / this.totalStages);
      multiplayerClient.sendTelemetry({
        score: this.score,
        kills: this.ghostsEaten,
        level: this.currentStage,
        hpPct: Math.round((Math.max(0, this.lives) / 3) * 100),
        progressPct: Math.min(99.9, Math.round(stagePct * 10) / 10),
        statusLabel: `Sector ${this.currentStage}/${this.totalStages} · ${this.score} pts`,
      });
    }

    if (!this.remotePacsGraphics) return;
    const g = this.remotePacsGraphics;
    g.clear();

    this.remotePacs.forEach((rp) => {
      rp.x = Phaser.Math.Linear(rp.x, rp.targetX, Math.min(1, deltaSec * 15));
      rp.y = Phaser.Math.Linear(rp.y, rp.targetY, Math.min(1, deltaSec * 15));

      if (rp.stage !== this.currentStage) {
        rp.labelObj?.setVisible(false);
        return;
      }

      rp.labelObj?.setVisible(true);
      rp.labelObj?.setPosition(rp.x, rp.y - 18);

      const col = Phaser.Display.Color.HexStringToColor(rp.colorHex || '#38bdf8').color;
      let baseAngle = 0;
      if (rp.dir === 'DOWN') baseAngle = 90;
      else if (rp.dir === 'LEFT') baseAngle = 180;
      else if (rp.dir === 'UP') baseAngle = 270;

      const mouth = Phaser.Math.Clamp(rp.mouth, 4, 44);
      g.fillStyle(col, 0.25);
      g.fillCircle(rp.x, rp.y, 12);
      g.fillStyle(col, 0.88);
      g.slice(
        rp.x,
        rp.y,
        9.5,
        Phaser.Math.DegToRad(baseAngle + mouth),
        Phaser.Math.DegToRad(baseAngle + 360 - mouth),
        false
      );
      g.fillPath();
    });
  }

  private handleInput(): void {
    if (this.cursors?.left?.isDown || this.keyA?.isDown) {
      this.pacNextDir = 'LEFT';
    } else if (this.cursors?.right?.isDown || this.keyD?.isDown) {
      this.pacNextDir = 'RIGHT';
    } else if (this.cursors?.up?.isDown || this.keyW?.isDown) {
      this.pacNextDir = 'UP';
    } else if (this.cursors?.down?.isDown || this.keyS?.isDown) {
      this.pacNextDir = 'DOWN';
    }
  }

  private canMove(tileX: number, tileY: number, dir: Direction, isGhost = false): boolean {
    let nextX = tileX;
    let nextY = tileY;

    if (dir === 'LEFT') nextX--;
    else if (dir === 'RIGHT') nextX++;
    else if (dir === 'UP') nextY--;
    else if (dir === 'DOWN') nextY++;

    // Warp Tunnel Check
    if (tileY === 10 && (nextX < 0 || nextX >= this.gridCols)) {
      return true;
    }

    if (nextX < 0 || nextX >= this.gridCols || nextY < 0 || nextY >= this.gridRows) {
      return false;
    }

    const cell = this.currentGrid[nextY][nextX];
    if (cell === 1) return false;
    if (cell === 5 && !isGhost) return false; // Only ghosts can pass ghost door

    return true;
  }

  private updatePacMovement(deltaSec: number): void {
    const currentTileCenterX = this.arenaX + this.pacTileX * this.tileSize + this.tileSize / 2;
    const currentTileCenterY = this.arenaY + this.pacTileY * this.tileSize + this.tileSize / 2;

    const distToCenter = Phaser.Math.Distance.Between(
      this.pacPixelX,
      this.pacPixelY,
      currentTileCenterX,
      currentTileCenterY
    );

    // Try turning into next buffered direction when close to current tile center
    if (this.pacNextDir !== this.pacCurrentDir) {
      const isReverse =
        (this.pacCurrentDir === 'LEFT' && this.pacNextDir === 'RIGHT') ||
        (this.pacCurrentDir === 'RIGHT' && this.pacNextDir === 'LEFT') ||
        (this.pacCurrentDir === 'UP' && this.pacNextDir === 'DOWN') ||
        (this.pacCurrentDir === 'DOWN' && this.pacNextDir === 'UP');

      if (isReverse) {
        this.pacCurrentDir = this.pacNextDir;
      } else if (distToCenter <= 4 && this.canMove(this.pacTileX, this.pacTileY, this.pacNextDir)) {
        this.pacCurrentDir = this.pacNextDir;
        this.pacPixelX = currentTileCenterX;
        this.pacPixelY = currentTileCenterY;
      }
    }

    if (this.pacCurrentDir !== 'NONE') {
      const hasNextPath = this.canMove(this.pacTileX, this.pacTileY, this.pacCurrentDir);

      let vx = 0;
      let vy = 0;
      if (this.pacCurrentDir === 'LEFT') vx = -this.pacSpeed;
      else if (this.pacCurrentDir === 'RIGHT') vx = this.pacSpeed;
      else if (this.pacCurrentDir === 'UP') vy = -this.pacSpeed;
      else if (this.pacCurrentDir === 'DOWN') vy = this.pacSpeed;

      const nextPixelX = this.pacPixelX + vx * deltaSec;
      const nextPixelY = this.pacPixelY + vy * deltaSec;

      if (!hasNextPath) {
        // Next tile is a WALL. Prevent moving past current tile center!
        let reachedCenter = false;
        if (this.pacCurrentDir === 'LEFT' && nextPixelX <= currentTileCenterX) reachedCenter = true;
        if (this.pacCurrentDir === 'RIGHT' && nextPixelX >= currentTileCenterX) reachedCenter = true;
        if (this.pacCurrentDir === 'UP' && nextPixelY <= currentTileCenterY) reachedCenter = true;
        if (this.pacCurrentDir === 'DOWN' && nextPixelY >= currentTileCenterY) reachedCenter = true;

        if (reachedCenter) {
          this.pacPixelX = currentTileCenterX;
          this.pacPixelY = currentTileCenterY;
          this.pacCurrentDir = 'NONE';
        } else {
          this.pacPixelX = nextPixelX;
          this.pacPixelY = nextPixelY;
        }
      } else {
        // Path is open ahead
        this.pacPixelX = nextPixelX;
        this.pacPixelY = nextPixelY;
      }

      // Teleport Tunnel Wrap
      const leftWarpX = this.arenaX - this.tileSize / 2;
      const rightWarpX = this.arenaX + this.gridCols * this.tileSize + this.tileSize / 2;

      if (this.pacPixelX < leftWarpX) {
        this.pacPixelX = rightWarpX;
      } else if (this.pacPixelX > rightWarpX) {
        this.pacPixelX = leftWarpX;
      }

      // Update tile position
      this.pacTileX = Phaser.Math.Clamp(
        Math.floor((this.pacPixelX - this.arenaX) / this.tileSize),
        0,
        this.gridCols - 1
      );
      this.pacTileY = Phaser.Math.Clamp(
        Math.floor((this.pacPixelY - this.arenaY) / this.tileSize),
        0,
        this.gridRows - 1
      );

      // Check Dot Consumption at current tile
      this.eatDotAt(this.pacTileX, this.pacTileY);
    }

    // Animate mouth chomp
    if (this.pacCurrentDir !== 'NONE') {
      if (this.pacMouthClosing) {
        this.pacMouthAngle -= 320 * deltaSec;
        if (this.pacMouthAngle <= 5) this.pacMouthClosing = false;
      } else {
        this.pacMouthAngle += 320 * deltaSec;
        if (this.pacMouthAngle >= 45) this.pacMouthClosing = true;
      }
    }
  }

  private eatDotAt(tileX: number, tileY: number): void {
    if (tileX < 0 || tileX >= this.gridCols || tileY < 0 || tileY >= this.gridRows) return;

    const cell = this.currentGrid[tileY][tileX];

    if (cell === 0) {
      // Standard Dot
      this.currentGrid[tileY][tileX] = 3;
      this.score += 10;
      this.dotsRemaining--;
      this.scoreText.setText(this.score.toString().padStart(5, '0'));
      this.dotsLeftText.setText(`${this.dotsRemaining} / ${this.totalDots}`);
      this.renderDots();
      this.soundSystem.playPacDot();

      if (this.isOnlineMatch && this.mpMode === 'versus') {
        multiplayerClient.sendAction('pac_pellet', {
          stage: this.currentStage,
          tx: tileX,
          ty: tileY,
          key: `${this.currentStage}_${tileX}_${tileY}`,
          isPower: false,
        });
      }

      // Spawn Bonus Fruit if 40 dots eaten
      if (this.dotsRemaining === Math.floor(this.totalDots * 0.6) && !this.fruitActive) {
        this.spawnFruit();
      }

      this.checkStageProgress();
    } else if (cell === 2) {
      // Super Energizer Power Pellet
      this.currentGrid[tileY][tileX] = 3;
      this.score += 50;
      this.dotsRemaining--;
      this.scoreText.setText(this.score.toString().padStart(5, '0'));
      this.dotsLeftText.setText(`${this.dotsRemaining} / ${this.totalDots}`);
      this.renderDots();

      if (this.isOnlineMatch && this.mpMode === 'versus') {
        multiplayerClient.sendAction(
          'pac_pellet',
          {
            stage: this.currentStage,
            tx: tileX,
            ty: tileY,
            key: `${this.currentStage}_${tileX}_${tileY}`,
            isPower: true,
          },
          'activó un Super-Energizador'
        );
      }

      const cx = this.arenaX + tileX * this.tileSize + this.tileSize / 2;
      const cy = this.arenaY + tileY * this.tileSize + this.tileSize / 2;
      this.particleFX.emitBurst(cx, cy, 0xfbbf24, 20, 240, 'star');
      triggerImpactJuice(this, 0.01, 150);

      // Trigger Frightened Mode on Ghosts
      this.frightenedTimer = this.frightenedDuration;
      this.ghostMultiplier = 1;
      this.ghosts.forEach((g) => {
        if (g.state === 'active') {
          g.state = 'frightened';
        }
      });

      this.soundSystem.playPacPowerPellet();
      this.showBanner('⚡ ¡ENERGIZADOR! ¡CAZA FANTASMAS!');
      this.checkStageProgress();
    }
  }

  private spawnFruit(): void {
    this.fruitActive = true;
    this.fruitTimer = 12.0;
    this.fruitTileX = 10;
    this.fruitTileY = 12;
    this.fruitGraphics = this.add.graphics();
    this.soundSystem.playPacFruit();
    this.showBanner('💎 ¡CHIP DE DATOS SPAWN!');
  }

  private updateFruit(deltaSec: number): void {
    if (!this.fruitActive) return;
    this.fruitTimer -= deltaSec;
    if (this.fruitTimer <= 0) {
      this.fruitActive = false;
      if (this.fruitGraphics) {
        this.fruitGraphics.destroy();
        this.fruitGraphics = undefined;
      }
    }
  }

  private renderFruit(): void {
    if (!this.fruitActive || !this.fruitGraphics) return;

    this.fruitGraphics.clear();
    const fx = this.arenaX + this.fruitTileX * this.tileSize + this.tileSize / 2;
    const fy = this.arenaY + this.fruitTileY * this.tileSize + this.tileSize / 2;

    const tint = this.getChannelColor('amblyopic', 0x22c55e);
    const alpha = this.getChannelAlpha('amblyopic');

    // Diamond Cyber Chip Matrix
    this.fruitGraphics.fillStyle(tint, alpha);
    this.fruitGraphics.fillCircle(fx, fy, 7);
    this.fruitGraphics.fillStyle(0xffffff, alpha * 0.9);
    this.fruitGraphics.fillRect(fx - 3, fy - 3, 6, 6);
  }

  private updateGhosts(deltaSec: number): void {
    this.ghosts.forEach((ghost) => {
      // House timer release
      if (ghost.state === 'in_house') {
        ghost.houseTimer -= deltaSec;
        if (ghost.houseTimer <= 0) {
          ghost.state = 'active';
          ghost.tileX = 10;
          ghost.tileY = 8;
          ghost.pixelX = this.arenaX + ghost.tileX * this.tileSize + this.tileSize / 2;
          ghost.pixelY = this.arenaY + ghost.tileY * this.tileSize + this.tileSize / 2;
        }
        return;
      }

      if (ghost.state === 'eaten') {
        // Return swiftly to ghost house
        const housePixelX = this.arenaX + 10 * this.tileSize + this.tileSize / 2;
        const housePixelY = this.arenaY + 10 * this.tileSize + this.tileSize / 2;
        const dist = Phaser.Math.Distance.Between(ghost.pixelX, ghost.pixelY, housePixelX, housePixelY);

        if (dist < 8) {
          ghost.state = 'active';
          ghost.tileX = 10;
          ghost.tileY = 8;
          ghost.pixelX = this.arenaX + 10 * this.tileSize + this.tileSize / 2;
          ghost.pixelY = this.arenaY + 8 * this.tileSize + this.tileSize / 2;
        } else {
          const angle = Phaser.Math.Angle.Between(ghost.pixelX, ghost.pixelY, housePixelX, housePixelY);
          ghost.pixelX += Math.cos(angle) * (ghost.speed * 2.2) * deltaSec;
          ghost.pixelY += Math.sin(angle) * (ghost.speed * 2.2) * deltaSec;
        }
        return;
      }

      // Active / Frightened ghost navigation
      const currentTileCenterX = this.arenaX + ghost.tileX * this.tileSize + this.tileSize / 2;
      const currentTileCenterY = this.arenaY + ghost.tileY * this.tileSize + this.tileSize / 2;
      const actualSpeed = ghost.state === 'frightened' ? ghost.speed * 0.55 : ghost.speed;

      // Current velocity
      let vx = 0;
      let vy = 0;
      if (ghost.dir === 'LEFT') vx = -actualSpeed;
      else if (ghost.dir === 'RIGHT') vx = actualSpeed;
      else if (ghost.dir === 'UP') vy = -actualSpeed;
      else if (ghost.dir === 'DOWN') vy = actualSpeed;

      const nextPixelX = ghost.pixelX + vx * deltaSec;
      const nextPixelY = ghost.pixelY + vy * deltaSec;

      // Check if entering a new tile or approaching current tile center for turning
      const needsTurnCheck = ghost.tileX !== ghost.lastTurnTileX || ghost.tileY !== ghost.lastTurnTileY;

      if (needsTurnCheck) {
        let reachedCenter = false;
        if (ghost.dir === 'LEFT' && nextPixelX <= currentTileCenterX) reachedCenter = true;
        if (ghost.dir === 'RIGHT' && nextPixelX >= currentTileCenterX) reachedCenter = true;
        if (ghost.dir === 'UP' && nextPixelY <= currentTileCenterY) reachedCenter = true;
        if (ghost.dir === 'DOWN' && nextPixelY >= currentTileCenterY) reachedCenter = true;
        if (ghost.dir === 'NONE') reachedCenter = true;

        if (reachedCenter) {
          ghost.pixelX = currentTileCenterX;
          ghost.pixelY = currentTileCenterY;
          ghost.dir = this.chooseGhostDirection(ghost);
          ghost.lastTurnTileX = ghost.tileX;
          ghost.lastTurnTileY = ghost.tileY;

          // Immediately update velocity for new direction
          vx = 0;
          vy = 0;
          if (ghost.dir === 'LEFT') vx = -actualSpeed;
          else if (ghost.dir === 'RIGHT') vx = actualSpeed;
          else if (ghost.dir === 'UP') vy = -actualSpeed;
          else if (ghost.dir === 'DOWN') vy = actualSpeed;

          ghost.pixelX += vx * deltaSec;
          ghost.pixelY += vy * deltaSec;
        } else {
          ghost.pixelX = nextPixelX;
          ghost.pixelY = nextPixelY;
        }
      } else {
        ghost.pixelX = nextPixelX;
        ghost.pixelY = nextPixelY;
      }

      // Teleport Tunnel Wrap
      const leftWarpX = this.arenaX - this.tileSize / 2;
      const rightWarpX = this.arenaX + this.gridCols * this.tileSize + this.tileSize / 2;

      if (ghost.pixelX < leftWarpX) ghost.pixelX = rightWarpX;
      else if (ghost.pixelX > rightWarpX) ghost.pixelX = leftWarpX;

      ghost.tileX = Phaser.Math.Clamp(
        Math.floor((ghost.pixelX - this.arenaX) / this.tileSize),
        0,
        this.gridCols - 1
      );
      ghost.tileY = Phaser.Math.Clamp(
        Math.floor((ghost.pixelY - this.arenaY) / this.tileSize),
        0,
        this.gridRows - 1
      );
    });
  }

  private chooseGhostDirection(ghost: Ghost): Direction {
    const possibleDirs: Direction[] = [];
    const opposites: Record<Direction, Direction> = {
      UP: 'DOWN',
      DOWN: 'UP',
      LEFT: 'RIGHT',
      RIGHT: 'LEFT',
      NONE: 'NONE',
    };

    const allDirs: Direction[] = ['UP', 'LEFT', 'DOWN', 'RIGHT'];

    allDirs.forEach((dir) => {
      // Don't immediately reverse unless no choice
      if (dir !== opposites[ghost.dir] && this.canMove(ghost.tileX, ghost.tileY, dir, true)) {
        possibleDirs.push(dir);
      }
    });

    if (possibleDirs.length === 0) {
      if (this.canMove(ghost.tileX, ghost.tileY, opposites[ghost.dir], true)) {
        return opposites[ghost.dir];
      }
      return 'NONE';
    }

    // Determine target tile based on ghost AI personality
    let targetX = this.pacTileX;
    let targetY = this.pacTileY;

    if (ghost.state === 'frightened') {
      // Deterministic scatter direction when frightened in online mode
      const r = this.mpPrng ? this.mpPrng() : Math.random();
      return possibleDirs[Math.floor(r * possibleDirs.length)];
    }

    if (ghost.id === 'blinky') {
      // Direct aggressive chaser
      targetX = this.pacTileX;
      targetY = this.pacTileY;
    } else if (ghost.id === 'pinky') {
      // 4 tiles ahead of Pac-Man
      if (this.pacCurrentDir === 'LEFT') targetX -= 4;
      else if (this.pacCurrentDir === 'RIGHT') targetX += 4;
      else if (this.pacCurrentDir === 'UP') targetY -= 4;
      else if (this.pacCurrentDir === 'DOWN') targetY += 4;
    } else if (ghost.id === 'inky') {
      // Flanker / patroller
      targetX = ghost.homeTileX;
      targetY = ghost.homeTileY;
    } else if (ghost.id === 'clyde') {
      // Distance based
      const dist = Phaser.Math.Distance.Between(ghost.tileX, ghost.tileY, this.pacTileX, this.pacTileY);
      if (dist > 7) {
        targetX = this.pacTileX;
        targetY = this.pacTileY;
      } else {
        targetX = ghost.homeTileX;
        targetY = ghost.homeTileY;
      }
    }

    // Pick direction closest to target using Euclidean distance
    let bestDir = possibleDirs[0];
    let bestDist = Infinity;

    possibleDirs.forEach((dir) => {
      let nextX = ghost.tileX;
      let nextY = ghost.tileY;
      if (dir === 'LEFT') nextX--;
      else if (dir === 'RIGHT') nextX++;
      else if (dir === 'UP') nextY--;
      else if (dir === 'DOWN') nextY++;

      const d = Phaser.Math.Distance.Between(nextX, nextY, targetX, targetY);
      if (d < bestDist) {
        bestDist = d;
        bestDir = dir;
      }
    });

    return bestDir;
  }

  private renderPac(): void {
    this.pacGraphics.clear();

    // Amblyopic Eye Channel (100% Contrast)
    const tint = this.getChannelColor('amblyopic', 0xfbbf24);
    const alpha = this.getChannelAlpha('amblyopic');

    let baseAngle = 0;
    if (this.pacCurrentDir === 'RIGHT') baseAngle = 0;
    else if (this.pacCurrentDir === 'DOWN') baseAngle = 90;
    else if (this.pacCurrentDir === 'LEFT') baseAngle = 180;
    else if (this.pacCurrentDir === 'UP') baseAngle = 270;

    const startAngle = Phaser.Math.DegToRad(baseAngle + this.pacMouthAngle);
    const endAngle = Phaser.Math.DegToRad(baseAngle + 360 - this.pacMouthAngle);

    // Glow Outer Aura
    this.pacGraphics.fillStyle(tint, alpha * 0.35);
    this.pacGraphics.fillCircle(this.pacPixelX, this.pacPixelY, 12);

    // Chomp Pie Sector
    this.pacGraphics.fillStyle(tint, alpha);
    this.pacGraphics.slice(this.pacPixelX, this.pacPixelY, 10, startAngle, endAngle, false);
    this.pacGraphics.fillPath();

    // Eye dot
    this.pacGraphics.fillStyle(0x000000, alpha);
    const eyeOffsetAngle = Phaser.Math.DegToRad(baseAngle + 90);
    const eyeX = this.pacPixelX + Math.cos(eyeOffsetAngle) * 4;
    const eyeY = this.pacPixelY + Math.sin(eyeOffsetAngle) * 4;
    this.pacGraphics.fillCircle(eyeX, eyeY, 1.5);
  }

  private renderGhosts(): void {
    this.ghosts.forEach((ghost) => {
      ghost.graphics.clear();
      if (ghost.state === 'in_house') return;

      const alpha = this.getChannelAlpha('binocular');
      let bodyColor = ghost.color;

      if (ghost.state === 'frightened') {
        // Flashing blue/white when running low on time
        bodyColor = this.frightenedTimer < 2.5 && Math.floor(this.time.now / 150) % 2 === 0 ? 0xffffff : 0x1d4ed8;
      }

      if (ghost.state === 'eaten') {
        // Render only eyes floating back
        ghost.graphics.fillStyle(0xffffff, alpha);
        ghost.graphics.fillCircle(ghost.pixelX - 4, ghost.pixelY - 2, 3);
        ghost.graphics.fillCircle(ghost.pixelX + 4, ghost.pixelY - 2, 3);
        ghost.graphics.fillStyle(0x000000, alpha);
        ghost.graphics.fillCircle(ghost.pixelX - 4, ghost.pixelY - 2, 1.5);
        ghost.graphics.fillCircle(ghost.pixelX + 4, ghost.pixelY - 2, 1.5);
        return;
      }

      // Ghost dome head
      ghost.graphics.fillStyle(bodyColor, alpha);
      ghost.graphics.fillCircle(ghost.pixelX, ghost.pixelY - 2, 9);
      // Ghost body skirt
      ghost.graphics.fillRect(ghost.pixelX - 9, ghost.pixelY - 2, 18, 9);

      // Wavy tentacle bottom
      ghost.graphics.fillTriangle(
        ghost.pixelX - 9,
        ghost.pixelY + 7,
        ghost.pixelX - 5,
        ghost.pixelY + 7,
        ghost.pixelX - 7,
        ghost.pixelY + 10
      );
      ghost.graphics.fillTriangle(
        ghost.pixelX - 3,
        ghost.pixelY + 7,
        ghost.pixelX + 1,
        ghost.pixelY + 7,
        ghost.pixelX - 1,
        ghost.pixelY + 10
      );
      ghost.graphics.fillTriangle(
        ghost.pixelX + 3,
        ghost.pixelY + 7,
        ghost.pixelX + 7,
        ghost.pixelY + 7,
        ghost.pixelX + 5,
        ghost.pixelY + 10
      );

      // Eyes
      ghost.graphics.fillStyle(0xffffff, alpha);
      ghost.graphics.fillCircle(ghost.pixelX - 3.5, ghost.pixelY - 3, 3);
      ghost.graphics.fillCircle(ghost.pixelX + 3.5, ghost.pixelY - 3, 3);

      // Pupils looking in direction
      let pupilX = 0;
      let pupilY = 0;
      if (ghost.dir === 'LEFT') pupilX = -1.5;
      else if (ghost.dir === 'RIGHT') pupilX = 1.5;
      else if (ghost.dir === 'UP') pupilY = -1.5;
      else if (ghost.dir === 'DOWN') pupilY = 1.5;

      ghost.graphics.fillStyle(0x000000, alpha);
      ghost.graphics.fillCircle(ghost.pixelX - 3.5 + pupilX, ghost.pixelY - 3 + pupilY, 1.5);
      ghost.graphics.fillCircle(ghost.pixelX + 3.5 + pupilX, ghost.pixelY - 3 + pupilY, 1.5);
    });
  }

  private checkCollisions(): void {
    // Ghost Collision Check (fast squared distance, forgiving core hitbox)
    this.ghosts.forEach((ghost) => {
      if (ghost.state === 'in_house' || ghost.state === 'eaten') return;

      const dx = this.pacPixelX - ghost.pixelX;
      const dy = this.pacPixelY - ghost.pixelY;
      const dSq = dx * dx + dy * dy;

      if (ghost.state === 'frightened' && dSq < 324) {
        // Eat ghost! (generous 18px radius)
        ghost.state = 'eaten';
        this.ghostsEaten += 1;
        const pointsAwarded = 200 * this.ghostMultiplier;
        this.score += pointsAwarded;
        this.ghostMultiplier *= 2;
        this.scoreText.setText(this.score.toString().padStart(5, '0'));

        this.particleFX.emitBurst(ghost.pixelX, ghost.pixelY, ghost.color, 18, 240, 'star');
        triggerImpactJuice(this, 0.015, 180);

        this.soundSystem.playPacEatGhost();
        this.showFloatScore(ghost.pixelX, ghost.pixelY, `+${pointsAwarded}`);
        AchievementManager.recordStat('cyber_pac', 'cp_ghosts', 1);
      } else if (ghost.state === 'active' && dSq < 121) {
        // Player hit by ghost (forgiving 11px core)
        this.handlePlayerDeath();
      }
    });

    // Fruit Collision Check
    if (this.fruitActive) {
      const fruitPixelX = this.arenaX + this.fruitTileX * this.tileSize + this.tileSize / 2;
      const fruitPixelY = this.arenaY + this.fruitTileY * this.tileSize + this.tileSize / 2;
      const fdx = this.pacPixelX - fruitPixelX;
      const fdy = this.pacPixelY - fruitPixelY;

      if (fdx * fdx + fdy * fdy < 400) {
        this.fruitActive = false;
        if (this.fruitGraphics) {
          this.fruitGraphics.destroy();
          this.fruitGraphics = undefined;
        }
        this.score += 500;
        this.scoreText.setText(this.score.toString().padStart(5, '0'));
        this.soundSystem.playPacFruit();
        this.showFloatScore(fruitPixelX, fruitPixelY, '+500 CHIP');
      }
    }
  }

  private showFloatScore(x: number, y: number, text: string): void {
    const floatText = this.add.text(x, y, text, {
      fontSize: '12px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#38bdf8',
    }).setOrigin(0.5);

    this.tweens.add({
      targets: floatText,
      y: y - 25,
      alpha: 0,
      duration: 800,
      onComplete: () => floatText.destroy(),
    });
  }

  private handlePlayerDeath(): void {
    this.lives--;
    AchievementManager.resetErrorFreeStreak('cyber_pac');
    this.renderLivesUI();
    this.soundSystem.playPacDeath();

    this.particleFX.emitBurst(this.pacPixelX, this.pacPixelY, 0xfde047, 30, 280, 'star');
    triggerImpactJuice(this, 0.025, 250, { r: 239, g: 68, b: 68 });

    if (this.lives <= 0) {
      this.handleGameOver();
    } else {
      // Reset positions
      this.pacTileX = 10;
      this.pacTileY = 16;
      this.pacPixelX = this.arenaX + this.pacTileX * this.tileSize + this.tileSize / 2;
      this.pacPixelY = this.arenaY + this.pacTileY * this.tileSize + this.tileSize / 2;
      this.pacCurrentDir = 'NONE';
      this.pacNextDir = 'LEFT';

      this.spawnGhosts();
      this.showBanner('¡PAC-HERO DERRIBADO! REUBICANDO');
    }
  }

  private checkStageProgress(): void {
    if (this.dotsRemaining <= 0) {
      AchievementManager.recordStat('cyber_pac', 'cp_sectors', 1);
      if (this.currentStage < this.totalStages) {
        this.soundSystem.playPacIntro();
        this.currentStage++;
        if (this.isOnlineMatch && this.mpMode === 'versus') {
          multiplayerClient.sendAction(
            'pac_stage',
            { stage: this.currentStage },
            `desbloqueó el Sector ${this.currentStage}`
          );
        }
        this.loadStage(this.currentStage);
      } else if (!this.isVictory) {
        this.handleGameVictory();
      }
    }
  }

  private handleGameOver(): void {
    this.isGameOver = true;
    this.soundSystem.playArkanoidGameOver();

    if (this.isOnlineMatch) {
      multiplayerClient.finishRun({
        score: this.score,
        kills: this.ghostsEaten,
        level: this.currentStage,
        hpPct: 0,
        eliminated: true,
        statusLabel: 'Atrapado por fantasmas',
      });
    }

    const { width, height } = this.scale;
    this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.85);

    const dialog = this.add.container(width / 2, height / 2);
    const box = this.add.rectangle(0, 0, 420, 240, 0x0f172a, 1);
    box.setStrokeStyle(2, 0xef4444);

    const title = this.add.text(0, -70, 'FIN DE LA SESIÓN', {
      fontSize: '24px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#ef4444',
    }).setOrigin(0.5);

    const stats = this.add.text(
      0,
      -10,
      `Puntos Totales: ${this.score}\nSector Alcanzado: ${this.currentStage} / ${this.totalStages}\nDatos Recolectados: ${this.totalDots - this.dotsRemaining}`,
      {
        fontSize: '14px',
        color: '#e2e8f0',
        align: 'center',
        lineSpacing: 8,
      }
    ).setOrigin(0.5);

    const retryBtn = this.add.rectangle(0, 65, 200, 42, 0xeab308, 1);
    retryBtn.setInteractive({ useHandCursor: true });
    const retryText = this.add.text(0, 65, 'REINTENTAR 🔄', {
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#0f172a',
    }).setOrigin(0.5);

    dialog.add([box, title, stats, retryBtn, retryText]);

    retryBtn.on('pointerdown', () => {
      this.soundSystem.playButtonClick();
      this.scene.restart();
    });
  }

  private handleGameVictory(): void {
    this.isVictory = true;
    this.soundSystem.playArkanoidStageClear();

    this.telemetry.logEvent('PLANET_COMPLETED', {
      game: 'CyberPac90s',
      score: this.score,
      stagesCompleted: this.totalStages,
    });

    if (this.isOnlineMatch) {
      multiplayerClient.finishRun({
        score: this.score,
        kills: this.ghostsEaten,
        level: this.totalStages,
        hpPct: Math.round((Math.max(0, this.lives) / 3) * 100),
        progressPct: 100,
        statusLabel: 'Laberinto completado',
      });
    }

    const { width, height } = this.scale;
    this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.85);

    const dialog = this.add.container(width / 2, height / 2);
    const box = this.add.rectangle(0, 0, 460, 260, 0x0f172a, 1);
    box.setStrokeStyle(2, 0x22c55e);

    const title = this.add.text(0, -80, '¡SECTORES CIBER-PAC COMPLETADOS!', {
      fontSize: '20px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#22c55e',
    }).setOrigin(0.5);

    const desc = this.add.text(
      0,
      -15,
      `¡Magnífica exploración del campo periférico y foveal!\n\nPuntuación Final: ${this.score}\nTodos los 4 Sectores Superados`,
      {
        fontSize: '13px',
        color: '#cbd5e1',
        align: 'center',
        lineSpacing: 6,
      }
    ).setOrigin(0.5);

    const contBtn = this.add.rectangle(0, 75, 220, 42, 0x16a34a, 1);
    contBtn.setInteractive({ useHandCursor: true });
    const contText = this.add.text(0, 75, 'VER RESUMEN CLÍNICO ▶', {
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);

    dialog.add([box, title, desc, contBtn, contText]);

    contBtn.on('pointerdown', () => {
      this.soundSystem.playButtonClick();
      this.scene.start('SessionCompleteScene');
    });
  }
}
