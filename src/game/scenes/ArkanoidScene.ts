import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SoundSystem } from '../systems/SoundSystem';
import { TutorialModeManager } from '../systems/TutorialModeManager';
import { AchievementManager } from '../systems/AchievementManager';
import { TelemetryService } from '../telemetry/TelemetryService';
import { ParticleFX, triggerImpactJuice } from '../graphics/ParticleFX';
import { multiplayerClient, type MpRoomMode } from '../../services/multiplayerClient';
import { deriveSubSeed, mulberry32 } from '../multiplayer/gameRules';

interface Brick {
  key: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: number;
  type: 'normal' | 'silver' | 'gold' | 'explosive';
  hp: number;
  maxHp: number;
  points: number;
  powerup?: 'laser' | 'enlarge' | 'multiball' | 'slow' | 'catch' | 'shield';
  graphics: Phaser.GameObjects.Graphics;
  row: number;
  col: number;
}

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  attached: boolean;
  offsetFromPaddle: number;
  graphics: Phaser.GameObjects.Graphics;
  speed: number;
}

interface PowerUpItem {
  x: number;
  y: number;
  type: 'laser' | 'enlarge' | 'multiball' | 'slow' | 'catch' | 'shield';
  vy: number;
  container: Phaser.GameObjects.Container;
}

interface LaserShot {
  x: number;
  y: number;
  vy: number;
  graphics: Phaser.GameObjects.Graphics;
}

export class ArkanoidScene extends Phaser.Scene {
  private soundSystem!: SoundSystem;
  private telemetry!: TelemetryService;
  private particleFX!: ParticleFX;
  private gridTimer: number = 0;

  // Game Arena bounds
  private arenaX = 240;
  private arenaY = 40;
  private arenaWidth = 560;
  private arenaHeight = 540;

  // Paddle
  private paddleX = 520;
  private paddleY = 540;
  private paddleBaseWidth = 100;
  private paddleWidth = 100;
  private paddleHeight = 16;
  private paddleSpeed = 650;
  private paddleGraphics!: Phaser.GameObjects.Graphics;
  private paddleState: 'normal' | 'laser' | 'catch' = 'normal';
  private paddleEnlargedTimer = 0;
  private laserTimer = 0;
  private catchTimer = 0;
  private bottomShieldActive = false;
  private bottomShieldGraphics?: Phaser.GameObjects.Graphics;

  // Balls & Physics
  private balls: Ball[] = [];
  private baseBallSpeed = 380;
  private maxBallSpeed = 580;

  // Bricks & Stage
  private bricks: Brick[] = [];
  private currentStage = 1;
  private totalStages = 5;
  private stageNames = [
    'Sector 1: Prisma Cuántico',
    'Sector 2: Mosaico Invasor 90s',
    'Sector 3: Fortaleza de Titanio',
    'Sector 4: Matriz Diamante',
    'Sector 5: Núcleo Jefe DOH Overlord',
  ];

  // Boss Stage 5
  private bossActive = false;
  private bossHp = 25;
  private bossMaxHp = 25;
  private bossX = 520;
  private bossY = 150;
  private bossVx = 120;
  private bossGraphics?: Phaser.GameObjects.Graphics;

  // Power-ups and Lasers
  private powerups: PowerUpItem[] = [];
  private lasers: LaserShot[] = [];
  private lastLaserFired = 0;

  // Stats & Scoring
  private score = 0;
  private lives = 3;
  private combo = 0;
  private maxCombo = 0;
  private bricksDestroyed = 0;
  private isPaused = false;
  private isGameOver = false;
  private isVictory = false;

  // Controls
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;
  private keySpace!: Phaser.Input.Keyboard.Key;

  // UI Text elements
  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private stageText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private powerupBannerText!: Phaser.GameObjects.Text;
  private contrastIndicatorText!: Phaser.GameObjects.Text;

  // Online Multiplayer State
  private isOnlineMatch = false;
  private mpMode: MpRoomMode = 'coop';
  private mpPrng?: () => number;
  private mpPadAccum = 0;
  private mpTelAccum = 0;
  private mpRelayUnsub?: () => void;
  private curseTimer = 0;
  private allyPaddleGraphics?: Phaser.GameObjects.Graphics;
  private allyPaddleLabel?: Phaser.GameObjects.Text;
  private allyPaddle: {
    name: string;
    colorHex: string;
    x: number;
    targetX: number;
    width: number;
    y: number;
    active: boolean;
  } | null = null;

  private nextRand(): number {
    return this.mpPrng ? this.mpPrng() : Math.random();
  }

  constructor() {
    super({ key: 'ArkanoidScene' });
  }

  create(): void {
    const { width, height } = this.scale;
    this.soundSystem = SoundSystem.getInstance();
    this.telemetry = TelemetryService.getInstance();

    // Reset game state
    this.score = 0;
    this.lives = 3;
    this.currentStage = 1;
    this.combo = 0;
    this.maxCombo = 0;
    this.bricksDestroyed = 0;
    this.isGameOver = false;
    this.isVictory = false;
    this.isPaused = false;
    this.powerups = [];
    this.lasers = [];
    this.balls = [];

    this.particleFX = new ParticleFX(this);

    // Keyboard inputs
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
      this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
      this.keySpace = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    }

    // Backdrop & Arena
    this.createBackdrop(width, height);
    this.createSidebarUI();

    // Paddle
    this.paddleGraphics = this.add.graphics();
    this.paddleX = this.arenaX + this.arenaWidth / 2;
    this.paddleY = this.arenaY + this.arenaHeight - 24;

    this.isOnlineMatch = multiplayerClient.isInActiveMatch('arkanoid');
    this.mpMode = multiplayerClient.getSnapshot().room?.mode ?? 'coop';
    this.mpPadAccum = 0;
    this.mpTelAccum = 0;
    this.curseTimer = 0;
    this.allyPaddle = null;
    if (this.isOnlineMatch && this.mpMode === 'coop') {
      this.allyPaddleGraphics = this.add.graphics().setDepth(9);
    }

    // Build First Stage
    this.loadStage(this.currentStage);

    // Spawn Initial Ball
    this.spawnInitialBall();

    // Mouse / Pointer Controls
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.isPaused || this.isGameOver || this.isVictory) return;
      if (pointer.x >= this.arenaX && pointer.x <= this.arenaX + this.arenaWidth) {
        this.paddleX = Phaser.Math.Clamp(
          pointer.x,
          this.arenaX + this.paddleWidth / 2,
          this.arenaX + this.arenaWidth - this.paddleWidth / 2
        );
      }
    });

    this.input.on('pointerdown', () => {
      if (this.isPaused || this.isGameOver || this.isVictory) return;
      this.releaseAttachedBalls();
      if (this.paddleState === 'laser') {
        this.fireLasers();
      }
    });

    if (this.isOnlineMatch) {
      this.mpRelayUnsub = multiplayerClient.onActionRelay((relay) => {
        const myId = multiplayerClient.getSnapshot().clientId;
        if (!myId || relay.playerId === myId) return;
        const p = relay.payload;

        if (relay.kind === 'ark_paddle' && this.mpMode === 'coop') {
          const ax = Number(p.x ?? this.arenaX + this.arenaWidth / 2);
          const aw = Number(p.w ?? this.paddleBaseWidth);
          const ay = this.paddleY - 26;
          if (!this.allyPaddle) {
            this.allyPaddle = {
              name: relay.playerName,
              colorHex: relay.playerColor || '#38bdf8',
              x: ax,
              targetX: ax,
              width: aw,
              y: ay,
              active: true,
            };
            this.allyPaddleLabel = this.add
              .text(ax, ay - 16, relay.playerName.slice(0, 12), {
                fontSize: '10px',
                fontStyle: 'bold',
                fontFamily: 'monospace',
                color: relay.playerColor || '#38bdf8',
                backgroundColor: '#020617cc',
                padding: { x: 4, y: 1 },
              })
              .setOrigin(0.5)
              .setDepth(12);
          } else {
            this.allyPaddle.targetX = ax;
            this.allyPaddle.width = aw;
            this.allyPaddle.active = true;
          }
        } else if (relay.kind === 'ark_brick' && this.mpMode === 'coop') {
          const key = typeof p.key === 'string' ? p.key : '';
          const stage = Number(p.stage ?? this.currentStage);
          if (stage === this.currentStage && key) {
            const idx = this.bricks.findIndex((b) => b.key === key);
            if (idx !== -1) {
              const b = this.bricks[idx];
              this.createBrickShatterParticles(b.x, b.y, b.color);
              b.graphics.destroy();
              this.bricks.splice(idx, 1);
            }
          }
        } else if (relay.kind === 'ark_curse' && this.mpMode === 'versus') {
          const effect = p.effect === 'fast' ? 'fast' : 'shrink';
          if (effect === 'shrink') {
            this.paddleWidth = Math.max(62, Math.round(this.paddleBaseWidth * 0.68));
            this.curseTimer = 4.5;
            this.showBanner(`⚡ ¡${relay.playerName} REDUJO TU PALA!`);
          } else {
            this.balls.forEach((b) => {
              b.speed = Math.min(this.maxBallSpeed, b.speed * 1.2);
              const ang = Math.atan2(b.vy, b.vx);
              b.vx = Math.cos(ang) * b.speed;
              b.vy = Math.sin(ang) * b.speed;
            });
            this.showBanner(`🔥 ¡${relay.playerName} ACELERÓ LA BOLA!`);
          }
        }
      });
    }

    this.events.once('shutdown', () => {
      if (this.mpRelayUnsub) {
        this.mpRelayUnsub();
        this.mpRelayUnsub = undefined;
      }
      if (this.allyPaddleLabel) {
        this.allyPaddleLabel.destroy();
        this.allyPaddleLabel = undefined;
      }
      if (this.allyPaddleGraphics) {
        this.allyPaddleGraphics.destroy();
        this.allyPaddleGraphics = undefined;
      }
    });

    this.telemetry.logEvent('PLANET_STARTED', {
      game: 'Arkanoid90s',
      contrast: GameConfig.clinical.fellowEyeContrast,
      stage: this.currentStage,
    });

    if (!this.isOnlineMatch) {
      TutorialModeManager.attachFirstLevelOverlay(this, {
        gameId: 'arkanoid',
        isFirstLevel: this.currentStage === 1,
        onPauseChange: (paused) => {
          this.isPaused = paused;
        },
      });
    }
  }

  // Dichoptic color & alpha helpers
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

  private createBackdrop(width: number, height: number): void {
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x020617, 0x050b14, 0x0a0f1d, 0x030712, 1);
    bg.fillRect(0, 0, width, height);

    // Arena Background
    const arenaBg = this.add.graphics();
    arenaBg.fillStyle(0x030712, 0.95);
    arenaBg.fillRect(this.arenaX, this.arenaY, this.arenaWidth, this.arenaHeight);

    // Arena Neon Border (Fellow Eye channel)
    const borderG = this.add.graphics();
    const borderColor = this.getChannelColor('fellow', 0x38bdf8);
    const borderAlpha = this.getChannelAlpha('fellow');
    borderG.lineStyle(3, borderColor, borderAlpha);
    borderG.strokeRect(this.arenaX, this.arenaY, this.arenaWidth, this.arenaHeight);

    // Top reflector strip
    borderG.fillStyle(borderColor, borderAlpha * 0.4);
    borderG.fillRect(this.arenaX, this.arenaY, this.arenaWidth, 6);
  }

  private createSidebarUI(): void {
    const panelX = 20;
    const panelY = 40;
    const panelW = 200;
    const panelH = this.arenaHeight;

    const panelBg = this.add.rectangle(panelX + panelW / 2, panelY + panelH / 2, panelW, panelH, 0x0f172a, 0.9);
    panelBg.setStrokeStyle(1.5, 0x1e293b);

    // Title
    this.add.text(panelX + panelW / 2, panelY + 24, 'NEON ARKANOID', {
      fontSize: '15px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#38bdf8',
    }).setOrigin(0.5);

    this.add.text(panelX + panelW / 2, panelY + 42, 'TERAPIA DICÓPTICA 90s', {
      fontSize: '10px',
      color: '#94a3b8',
    }).setOrigin(0.5);

    // Score & High
    this.add.text(panelX + 16, panelY + 70, 'PUNTUACIÓN', {
      fontSize: '11px',
      color: '#64748b',
      fontStyle: 'bold',
    });

    this.scoreText = this.add.text(panelX + 16, panelY + 86, '00000', {
      fontSize: '22px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#f8fafc',
    });

    // Lives
    this.add.text(panelX + 16, panelY + 120, 'NAVES VAUS', {
      fontSize: '11px',
      color: '#64748b',
      fontStyle: 'bold',
    });

    this.livesText = this.add.text(panelX + 16, panelY + 136, '❤️❤️❤️', {
      fontSize: '18px',
    });

    // Sector / Stage
    this.add.text(panelX + 16, panelY + 170, 'SECTOR ACTUAL', {
      fontSize: '11px',
      color: '#64748b',
      fontStyle: 'bold',
    });

    this.stageText = this.add.text(panelX + 16, panelY + 186, '1 / 5', {
      fontSize: '16px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#38bdf8',
    });

    // Combo Counter
    this.comboText = this.add.text(panelX + 16, panelY + 220, 'COMBO: x0', {
      fontSize: '12px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#a855f7',
    });

    // Clinical Contrast Box
    const contrastBox = this.add.rectangle(panelX + panelW / 2, panelY + 285, 175, 65, 0x030712, 0.9);
    contrastBox.setStrokeStyle(1, 0x334155);

    this.add.text(panelX + panelW / 2, panelY + 268, 'ESTADO CLÍNICO', {
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#06b6d4',
    }).setOrigin(0.5);

    this.contrastIndicatorText = this.add.text(
      panelX + panelW / 2,
      panelY + 295,
      `Ojo Sano: ${GameConfig.clinical.fellowEyeContrast}%\nOjo Ambliope: 100%`,
      {
        fontSize: '11px',
        color: '#94a3b8',
        align: 'center',
        lineSpacing: 3,
      }
    ).setOrigin(0.5);

    // Powerup Banner
    this.powerupBannerText = this.add.text(panelX + panelW / 2, panelY + 345, '', {
      fontSize: '12px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#22c55e',
      align: 'center',
    }).setOrigin(0.5);

    // Buttons at bottom of panel
    const btnW = 165;
    const btnH = 34;

    // Toggle Pause Button
    const pauseBtn = this.add.container(panelX + panelW / 2, panelY + 415);
    const pauseBg = this.add.rectangle(0, 0, btnW, btnH, 0x1e293b, 1);
    pauseBg.setStrokeStyle(1, 0x475569);
    pauseBg.setInteractive({ useHandCursor: true });
    const pauseText = this.add.text(0, 0, '⏸ PAUSAR', {
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#e2e8f0',
    }).setOrigin(0.5);
    pauseBtn.add([pauseBg, pauseText]);

    pauseBg.on('pointerdown', () => {
      this.isPaused = !this.isPaused;
      pauseText.setText(this.isPaused ? '▶ CONTINUAR' : '⏸ PAUSAR');
      this.soundSystem.playButtonClick();
    });

    // Exit Button
    const exitBtn = this.add.container(panelX + panelW / 2, panelY + 465);
    const exitBg = this.add.rectangle(0, 0, btnW, btnH, 0x3f1212, 1);
    exitBg.setStrokeStyle(1, 0xef4444, 0.6);
    exitBg.setInteractive({ useHandCursor: true });
    const exitText = this.add.text(0, 0, 'SALIR AL MENÚ', {
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#fca5a5',
    }).setOrigin(0.5);
    exitBtn.add([exitBg, exitText]);

    exitBg.on('pointerdown', () => {
      this.soundSystem.playButtonClick();
      this.scene.start('WelcomeScene');
    });

    // Instructions hint under arena
    this.add.text(this.arenaX + this.arenaWidth / 2, this.arenaY + this.arenaHeight + 18, '🎮 Ratón o Flechas / [A][D] para mover • [ESPACIO] o Clic para lanzar bola / disparar láseres', {
      fontSize: '11px',
      color: '#64748b',
    }).setOrigin(0.5);
  }

  private spawnInitialBall(): void {
    const ballG = this.add.graphics();
    const ball: Ball = {
      x: this.paddleX,
      y: this.paddleY - this.paddleHeight / 2 - 8,
      vx: 0,
      vy: 0,
      radius: 6,
      attached: true,
      offsetFromPaddle: 0,
      graphics: ballG,
      speed: this.baseBallSpeed,
    };
    this.balls.push(ball);
  }

  private releaseAttachedBalls(): void {
    this.balls.forEach((ball) => {
      if (ball.attached) {
        ball.attached = false;
        // Launch with slight random angle
        const angle = Phaser.Math.Between(-65, -115) * (Math.PI / 180);
        ball.vx = Math.cos(angle) * ball.speed;
        ball.vy = Math.sin(angle) * ball.speed;
        this.soundSystem.playArkanoidPaddleHit();
      }
    });
  }

  private fireLasers(): void {
    const now = this.time.now;
    if (now - this.lastLaserFired < 180) return;
    this.lastLaserFired = now;

    const leftX = this.paddleX - this.paddleWidth / 2 + 8;
    const rightX = this.paddleX + this.paddleWidth / 2 - 8;
    const y = this.paddleY - 10;

    [leftX, rightX].forEach((lx) => {
      const g = this.add.graphics();
      this.lasers.push({
        x: lx,
        y: y,
        vy: -700,
        graphics: g,
      });
    });

    this.soundSystem.playArkanoidLaser();
  }

  private loadStage(stageNum: number): void {
    this.mpPrng = this.isOnlineMatch
      ? mulberry32(deriveSubSeed(multiplayerClient.getRoomSeed(), stageNum))
      : undefined;

    // Clear old bricks and objects
    this.bricks.forEach((b) => b.graphics.destroy());
    this.bricks = [];
    this.lasers.forEach((l) => l.graphics.destroy());
    this.lasers = [];
    this.powerups.forEach((p) => p.container.destroy());
    this.powerups = [];
    if (this.bossGraphics) {
      this.bossGraphics.destroy();
      this.bossGraphics = undefined;
    }
    this.bossActive = stageNum === 5;

    // Reset paddle states
    this.paddleState = 'normal';
    this.paddleWidth = this.paddleBaseWidth;
    this.bottomShieldActive = false;
    if (this.bottomShieldGraphics) {
      this.bottomShieldGraphics.destroy();
      this.bottomShieldGraphics = undefined;
    }

    this.stageText.setText(`${stageNum} / ${this.totalStages}`);
    this.showBanner(this.stageNames[stageNum - 1]);

    const brickW = 44;
    const brickH = 18;
    const cols = 11;
    const startX = this.arenaX + (this.arenaWidth - cols * (brickW + 4)) / 2 + brickW / 2;
    const startY = this.arenaY + 40;

    const palette = [0xef4444, 0xf97316, 0xeab308, 0x22c55e, 0x06b6d4, 0x8b5cf6, 0xec4899];

    if (stageNum === 1) {
      // Sector 1: Classic Prism (5 rows)
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < cols; c++) {
          const isPowerup = this.nextRand() < 0.18;
          this.createBrick({
            x: startX + c * (brickW + 4),
            y: startY + r * (brickH + 4),
            width: brickW,
            height: brickH,
            color: palette[r % palette.length],
            type: 'normal',
            hp: 1,
            maxHp: 1,
            points: 100,
            row: r,
            col: c,
            powerup: isPowerup ? this.getRandomPowerup() : undefined,
          });
        }
      }
    } else if (stageNum === 2) {
      // Sector 2: 90s Space Invader Mosaic Layout
      const invaderMap = [
        '  X     X  ',
        '   X   X   ',
        '  XXXXXXX  ',
        ' XX XXX XX ',
        'XXXXXXXXXXX',
        'X XXXXXXX X',
        'X X     X X',
        '   XX XX   ',
      ];

      invaderMap.forEach((rowStr, r) => {
        for (let c = 0; c < rowStr.length; c++) {
          if (rowStr[c] === 'X') {
            const isSilver = (r === 2 || r === 4) && (c === 4 || c === 6);
            this.createBrick({
              x: startX + c * (brickW + 4),
              y: startY + r * (brickH + 4),
              width: brickW,
              height: brickH,
              color: isSilver ? 0x94a3b8 : palette[r % palette.length],
              type: isSilver ? 'silver' : 'normal',
              hp: isSilver ? 2 : 1,
              maxHp: isSilver ? 2 : 1,
              points: isSilver ? 250 : 120,
              row: r,
              col: c,
              powerup: this.nextRand() < 0.22 ? this.getRandomPowerup() : undefined,
            });
          }
        }
      });
    } else if (stageNum === 3) {
      // Sector 3: Titanium Fortress (Outer armored gate, interior explosive vault)
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < cols; c++) {
          const isGold = (r === 0 || r === 5) && (c === 0 || c === cols - 1);
          const isSilver = (r === 1 || r === 4) && (c >= 2 && c <= 8);
          const isExplosive = (r === 2 || r === 3) && (c === 5);

          this.createBrick({
            x: startX + c * (brickW + 4),
            y: startY + r * (brickH + 4),
            width: brickW,
            height: brickH,
            color: isGold ? 0xd97706 : isSilver ? 0x94a3b8 : isExplosive ? 0xdc2626 : palette[c % palette.length],
            type: isGold ? 'gold' : isSilver ? 'silver' : isExplosive ? 'explosive' : 'normal',
            hp: isGold ? 4 : isSilver ? 3 : 1,
            maxHp: isGold ? 4 : isSilver ? 3 : 1,
            points: isGold ? 400 : isSilver ? 300 : 150,
            row: r,
            col: c,
            powerup: this.nextRand() < 0.25 ? this.getRandomPowerup() : undefined,
          });
        }
      }
    } else if (stageNum === 4) {
      // Sector 4: Diamond Matrix (Saccadic tracking training)
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < cols; c++) {
          const dist = Math.abs(c - 5) + Math.abs(r - 3);
          if (dist <= 4) {
            const isSilver = dist === 1;
            this.createBrick({
              x: startX + c * (brickW + 4),
              y: startY + r * (brickH + 4),
              width: brickW,
              height: brickH,
              color: isSilver ? 0x94a3b8 : palette[(r + c) % palette.length],
              type: isSilver ? 'silver' : 'normal',
              hp: isSilver ? 2 : 1,
              maxHp: isSilver ? 2 : 1,
              points: 150,
              row: r,
              col: c,
              powerup: this.nextRand() < 0.25 ? this.getRandomPowerup() : undefined,
            });
          }
        }
      }
    } else if (stageNum === 5) {
      // Sector 5: Boss Core DOH Overlord
      this.bossHp = 25;
      this.bossMaxHp = 25;
      this.bossX = this.arenaX + this.arenaWidth / 2;
      this.bossY = this.arenaY + 120;
      this.bossGraphics = this.add.graphics();

      // Protective brick guard ring around boss
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < cols; c++) {
          if (c <= 2 || c >= cols - 3 || r === 2) {
            this.createBrick({
              x: startX + c * (brickW + 4),
              y: startY + 160 + r * (brickH + 4),
              width: brickW,
              height: brickH,
              color: palette[(r * 2 + c) % palette.length],
              type: 'normal',
              hp: 1,
              maxHp: 1,
              points: 180,
              row: r,
              col: c,
              powerup: this.nextRand() < 0.35 ? this.getRandomPowerup() : undefined,
            });
          }
        }
      }
    }

    if (this.isOnlineMatch && this.mpMode === 'coop') {
      const brokenSet = new Set(multiplayerClient.getSnapshot().room?.sharedState?.bricksBroken ?? []);
      if (brokenSet.size > 0) {
        for (let i = this.bricks.length - 1; i >= 0; i--) {
          if (brokenSet.has(this.bricks[i].key)) {
            this.bricks[i].graphics.destroy();
            this.bricks.splice(i, 1);
          }
        }
      }
    }
  }

  private getRandomPowerup(): 'laser' | 'enlarge' | 'multiball' | 'slow' | 'catch' | 'shield' {
    const types: ('laser' | 'enlarge' | 'multiball' | 'slow' | 'catch' | 'shield')[] = [
      'laser',
      'enlarge',
      'multiball',
      'slow',
      'catch',
      'shield',
    ];
    return types[Math.floor(this.nextRand() * types.length)];
  }

  private createBrick(config: Omit<Brick, 'graphics' | 'key'>): void {
    const key = `s${this.currentStage}_r${config.row}_c${config.col}`;
    const g = this.add.graphics();
    const brick: Brick = {
      ...config,
      key,
      graphics: g,
    };
    this.bricks.push(brick);
    this.renderBrick(brick);
  }

  private renderBrick(brick: Brick): void {
    brick.graphics.clear();

    // Visual channel: Dominant / Fellow Eye (Attenuated Contrast)
    const tint = this.getChannelColor('fellow', brick.color);
    const hpFactor =
      brick.type === 'silver' || brick.type === 'gold'
        ? 0.35 + 0.65 * (brick.hp / brick.maxHp)
        : 1.0;
    const alpha = this.getChannelAlpha('fellow') * hpFactor;

    const halfW = brick.width / 2;
    const halfH = brick.height / 2;

    // Brick fill
    brick.graphics.fillStyle(tint, alpha);
    brick.graphics.fillRoundedRect(brick.x - halfW, brick.y - halfH, brick.width, brick.height, 3);

    // 90s Beveled 3D highlight edges
    brick.graphics.lineStyle(1.5, 0xffffff, alpha * 0.75);
    brick.graphics.strokeRoundedRect(brick.x - halfW, brick.y - halfH, brick.width, brick.height, 3);

    if (brick.type === 'explosive') {
      // Nuclear icon marker
      brick.graphics.fillStyle(0xfef08a, alpha);
      brick.graphics.fillCircle(brick.x, brick.y, 4);
    }
  }

  private showBanner(text: string): void {
    this.powerupBannerText.setText(text);
    this.tweens.add({
      targets: this.powerupBannerText,
      alpha: { from: 1, to: 0.3 },
      yoyo: true,
      repeat: 3,
      duration: 350,
      onComplete: () => {
        this.powerupBannerText.setAlpha(1);
      },
    });
  }

  override update(_time: number, delta: number): void {
    if (this.isPaused || this.isGameOver || this.isVictory) return;

    AchievementManager.tickErrorFree('arkanoid', delta);

    const deltaSec = Math.min(delta / 1000, 0.05);

    // Update Paddle Position from Keys
    this.handlePaddleMovement(deltaSec);

    // Update Lasers
    this.updateLasers(deltaSec);

    // Update Power-ups
    this.updatePowerups(deltaSec);

    // Update Balls & Collisions
    this.updateBalls(deltaSec);

    // Update Boss (if Sector 5)
    if (this.bossActive && this.bossGraphics) {
      this.updateBoss(deltaSec);
    }

    // Render Dynamic Elements
    this.renderPaddle();
    this.renderBalls();

    if (this.isOnlineMatch) {
      this.updateMultiplayerState(delta, deltaSec);
    }

    // Check Stage Victory Condition
    this.checkStageProgress();
  }

  private updateMultiplayerState(deltaMs: number, deltaSec: number): void {
    if (this.curseTimer > 0) {
      this.curseTimer -= deltaSec;
      if (this.curseTimer <= 0 && this.paddleEnlargedTimer <= 0) {
        this.paddleWidth = this.paddleBaseWidth;
      }
    }

    if (this.mpMode === 'coop') {
      this.mpPadAccum += deltaMs;
      if (this.mpPadAccum >= 55) {
        this.mpPadAccum = 0;
        multiplayerClient.sendAction('ark_paddle', {
          x: Math.round(this.paddleX),
          w: Math.round(this.paddleWidth),
        });
      }

      if (this.allyPaddle && this.allyPaddleGraphics) {
        this.allyPaddle.x = Phaser.Math.Linear(
          this.allyPaddle.x,
          this.allyPaddle.targetX,
          Math.min(1, deltaSec * 16)
        );
        const ag = this.allyPaddleGraphics;
        ag.clear();
        const col = Phaser.Display.Color.HexStringToColor(this.allyPaddle.colorHex || '#38bdf8').color;
        const hw = this.allyPaddle.width / 2;
        const hh = this.paddleHeight / 2;
        ag.fillStyle(col, 0.72);
        ag.fillRoundedRect(this.allyPaddle.x - hw, this.allyPaddle.y - hh, this.allyPaddle.width, this.paddleHeight, 6);
        ag.lineStyle(1.5, 0xffffff, 0.75);
        ag.strokeRoundedRect(this.allyPaddle.x - hw, this.allyPaddle.y - hh, this.allyPaddle.width, this.paddleHeight, 6);
        this.allyPaddleLabel?.setPosition(this.allyPaddle.x, this.allyPaddle.y - 16);
      }
    }

    this.mpTelAccum += deltaMs;
    if (this.mpTelAccum >= 380) {
      this.mpTelAccum = 0;
      multiplayerClient.sendTelemetry({
        score: this.score,
        kills: this.bricksDestroyed,
        level: this.currentStage,
        hpPct: Math.round((Math.max(0, this.lives) / 3) * 100),
        statusLabel: `Sector ${this.currentStage}/5 · ${this.score.toLocaleString()} pts`,
      });
    }
  }

  private handlePaddleMovement(deltaSec: number): void {
    let moveDir = 0;
    if (this.cursors?.left?.isDown || this.keyA?.isDown) {
      moveDir -= 1;
    }
    if (this.cursors?.right?.isDown || this.keyD?.isDown) {
      moveDir += 1;
    }

    if (moveDir !== 0) {
      this.paddleX += moveDir * this.paddleSpeed * deltaSec;
      this.paddleX = Phaser.Math.Clamp(
        this.paddleX,
        this.arenaX + this.paddleWidth / 2,
        this.arenaX + this.arenaWidth - this.paddleWidth / 2
      );
    }

    if (this.keySpace && Phaser.Input.Keyboard.JustDown(this.keySpace)) {
      this.releaseAttachedBalls();
      if (this.paddleState === 'laser') {
        this.fireLasers();
      }
    }

    // Handle Powerup Timers
    if (this.paddleEnlargedTimer > 0) {
      this.paddleEnlargedTimer -= deltaSec;
      if (this.paddleEnlargedTimer <= 0) {
        this.paddleWidth = this.paddleBaseWidth;
      }
    }

    if (this.laserTimer > 0) {
      this.laserTimer -= deltaSec;
      if (this.laserTimer <= 0) {
        this.paddleState = 'normal';
      }
    }

    if (this.catchTimer > 0) {
      this.catchTimer -= deltaSec;
      if (this.catchTimer <= 0 && this.paddleState === 'catch') {
        this.paddleState = 'normal';
      }
    }
  }

  private renderPaddle(): void {
    this.paddleGraphics.clear();

    // Visual channel: Amblyopic Eye (100% Contrast)
    const tint = this.getChannelColor('amblyopic', 0xf43f5e);
    const alpha = this.getChannelAlpha('amblyopic');

    const halfW = this.paddleWidth / 2;
    const halfH = this.paddleHeight / 2;

    // Outer Glow / Vessel Body
    this.paddleGraphics.fillStyle(tint, alpha);
    this.paddleGraphics.fillRoundedRect(
      this.paddleX - halfW,
      this.paddleY - halfH,
      this.paddleWidth,
      this.paddleHeight,
      6
    );

    // Inner Chrome Engine Strip
    this.paddleGraphics.fillStyle(0xffffff, alpha * 0.9);
    this.paddleGraphics.fillRoundedRect(
      this.paddleX - halfW + 6,
      this.paddleY - halfH + 3,
      this.paddleWidth - 12,
      4,
      2
    );

    // Laser Cannons if laser active
    if (this.paddleState === 'laser') {
      this.paddleGraphics.fillStyle(0x38bdf8, alpha);
      this.paddleGraphics.fillRect(this.paddleX - halfW + 2, this.paddleY - halfH - 6, 6, 8);
      this.paddleGraphics.fillRect(this.paddleX + halfW - 8, this.paddleY - halfH - 6, 6, 8);
    }

    // Safety Bottom Shield if active
    if (this.bottomShieldActive) {
      if (!this.bottomShieldGraphics) {
        this.bottomShieldGraphics = this.add.graphics();
      }
      this.bottomShieldGraphics.clear();
      const shieldTint = this.getChannelColor('amblyopic', 0x38bdf8);
      this.bottomShieldGraphics.lineStyle(4, shieldTint, alpha * 0.85);
      this.bottomShieldGraphics.lineBetween(
        this.arenaX,
        this.arenaY + this.arenaHeight - 2,
        this.arenaX + this.arenaWidth,
        this.arenaY + this.arenaHeight - 2
      );
    } else if (this.bottomShieldGraphics) {
      this.bottomShieldGraphics.clear();
    }
  }

  private renderBalls(): void {
    this.balls.forEach((ball) => {
      ball.graphics.clear();

      // Visual Channel: Binocular Fusion (Both Eyes)
      const tint = this.getChannelColor('binocular', 0xffffff);
      const alpha = this.getChannelAlpha('binocular');

      // Outer plasma aura
      ball.graphics.fillStyle(0x38bdf8, alpha * 0.4);
      ball.graphics.fillCircle(ball.x, ball.y, ball.radius + 3);

      // Core sphere
      ball.graphics.fillStyle(tint, alpha);
      ball.graphics.fillCircle(ball.x, ball.y, ball.radius);
    });
  }

  private updateBalls(deltaSec: number): void {
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const ball = this.balls[i];

      if (ball.attached) {
        ball.x = this.paddleX + ball.offsetFromPaddle;
        ball.y = this.paddleY - this.paddleHeight / 2 - ball.radius;
        continue;
      }

      const stepDist = Math.hypot(ball.vx * deltaSec, ball.vy * deltaSec);
      const subSteps = Math.max(1, Math.ceil(stepDist / 3));
      const subDt = deltaSec / subSteps;
      let ballRemoved = false;

      for (let s = 0; s < subSteps; s++) {
        ball.x += ball.vx * subDt;
        ball.y += ball.vy * subDt;

        // Arena Left / Right Wall Collisions
        if (ball.x - ball.radius <= this.arenaX) {
          ball.x = this.arenaX + ball.radius;
          ball.vx = Math.abs(ball.vx);
          this.soundSystem.playArkanoidPaddleHit();
        } else if (ball.x + ball.radius >= this.arenaX + this.arenaWidth) {
          ball.x = this.arenaX + this.arenaWidth - ball.radius;
          ball.vx = -Math.abs(ball.vx);
          this.soundSystem.playArkanoidPaddleHit();
        }

        // Arena Top Wall Collision
        if (ball.y - ball.radius <= this.arenaY) {
          ball.y = this.arenaY + ball.radius;
          ball.vy = Math.abs(ball.vy);
          this.soundSystem.playArkanoidPaddleHit();
        }

        // Paddle Collision
        const paddleTop = this.paddleY - this.paddleHeight / 2;
        const paddleBottom = this.paddleY + this.paddleHeight / 2;
        const paddleLeft = this.paddleX - this.paddleWidth / 2;
        const paddleRight = this.paddleX + this.paddleWidth / 2;

        if (
          ball.vy > 0 &&
          ball.y + ball.radius >= paddleTop &&
          ball.y - ball.radius <= paddleBottom &&
          ball.x >= paddleLeft &&
          ball.x <= paddleRight
        ) {
          // Sticky Catch mechanic
          if (this.paddleState === 'catch') {
            ball.attached = true;
            ball.offsetFromPaddle = ball.x - this.paddleX;
            ball.y = paddleTop - ball.radius;
            this.soundSystem.playArkanoidPaddleHit();
            break;
          }

          // Calculate bounce angle depending on hit distance from center (90s Spin Physics)
          const hitOffset = (ball.x - this.paddleX) / (this.paddleWidth / 2); // -1.0 to 1.0
          const bounceAngle = hitOffset * 60; // Max 60 degrees tilt
          const rad = Phaser.Math.DegToRad(bounceAngle - 90);

          ball.speed = Math.min(this.maxBallSpeed, ball.speed + 8);
          ball.vx = Math.cos(rad) * ball.speed;
          ball.vy = Math.sin(rad) * ball.speed;
          ball.y = paddleTop - ball.radius;

          this.combo = 0;
          this.comboText.setText('COMBO: x0');
          this.soundSystem.playArkanoidPaddleHit();

          this.telemetry.logEvent('TARGET_SELECTED', {
            game: 'Arkanoid90s',
            speed: ball.speed,
            hitOffset,
          });
        }

        // Ally Vaus Paddle Deflection in Co-op
        if (this.isOnlineMatch && this.mpMode === 'coop' && this.allyPaddle && ball.vy > 0) {
          const ap = this.allyPaddle;
          const aTop = ap.y - this.paddleHeight / 2;
          const aBot = ap.y + this.paddleHeight / 2;
          const aLeft = ap.x - ap.width / 2;
          const aRight = ap.x + ap.width / 2;
          if (
            ball.y + ball.radius >= aTop &&
            ball.y - ball.radius <= aBot &&
            ball.x >= aLeft &&
            ball.x <= aRight
          ) {
            const hitOffset = Phaser.Math.Clamp((ball.x - ap.x) / (ap.width / 2), -1, 1);
            const rad = Phaser.Math.DegToRad(hitOffset * 60 - 90);
            ball.vx = Math.cos(rad) * ball.speed;
            ball.vy = Math.sin(rad) * ball.speed;
            ball.y = aTop - ball.radius;
            this.soundSystem.playArkanoidPaddleHit();
          }
        }

        // Bottom Shield Collision
        if (this.bottomShieldActive && ball.y + ball.radius >= this.arenaY + this.arenaHeight - 4) {
          ball.y = this.arenaY + this.arenaHeight - 4 - ball.radius;
          ball.vy = -Math.abs(ball.vy);
          this.bottomShieldActive = false;
          this.soundSystem.playArkanoidPaddleHit();
          this.showBanner('¡ESCUDO CONSUMIDO!');
        }

        // Bottom Arena Boundary (Ball Lost)
        if (ball.y - ball.radius > this.arenaY + this.arenaHeight) {
          ball.graphics.destroy();
          this.balls.splice(i, 1);
          ballRemoved = true;

          if (this.balls.length === 0) {
            this.handleBallLost();
          }
          break;
        }

        // Brick Collisions
        this.checkBrickCollisions(ball);

        // Boss Collision (Sector 5)
        if (this.bossActive && this.bossHp > 0) {
          this.checkBossBallCollision(ball);
        }
      }

      if (ballRemoved) continue;
    }
  }

  private checkBrickCollisions(ball: Ball): void {
    let bestIdx = -1;
    let bestDistSq = Infinity;

    for (let i = this.bricks.length - 1; i >= 0; i--) {
      const brick = this.bricks[i];
      const halfW = brick.width / 2;
      const halfH = brick.height / 2;

      const closestX = Phaser.Math.Clamp(ball.x, brick.x - halfW, brick.x + halfW);
      const closestY = Phaser.Math.Clamp(ball.y, brick.y - halfH, brick.y + halfH);
      const distX = ball.x - closestX;
      const distY = ball.y - closestY;
      const distSquared = distX * distX + distY * distY;

      if (distSquared <= ball.radius * ball.radius) {
        const centerDistSq = (ball.x - brick.x) ** 2 + (ball.y - brick.y) ** 2;
        if (centerDistSq < bestDistSq) {
          bestDistSq = centerDistSq;
          bestIdx = i;
        }
      }
    }

    if (bestIdx === -1) return;

    const brick = this.bricks[bestIdx];
    const halfW = brick.width / 2;
    const halfH = brick.height / 2;

    const penLeft = ball.x + ball.radius - (brick.x - halfW);
    const penRight = brick.x + halfW - (ball.x - ball.radius);
    const penTop = ball.y + ball.radius - (brick.y - halfH);
    const penBottom = brick.y + halfH - (ball.y - ball.radius);

    const minPen = Math.min(penLeft, penRight, penTop, penBottom);

    if (minPen === penLeft) {
      ball.x = brick.x - halfW - ball.radius - 0.5;
      ball.vx = -Math.abs(ball.vx);
    } else if (minPen === penRight) {
      ball.x = brick.x + halfW + ball.radius + 0.5;
      ball.vx = Math.abs(ball.vx);
    } else if (minPen === penTop) {
      ball.y = brick.y - halfH - ball.radius - 0.5;
      ball.vy = -Math.abs(ball.vy);
    } else {
      ball.y = brick.y + halfH + ball.radius + 0.5;
      ball.vy = Math.abs(ball.vy);
    }

    this.damageBrick(brick, bestIdx);
  }

  private damageBrick(brick: Brick, index: number): void {
    brick.hp -= 1;
    this.combo += 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboText.setText(`COMBO: x${this.combo}`);

    if (brick.hp <= 0) {
      // Destroy Brick
      this.bricksDestroyed += 1;
      AchievementManager.recordStat('arkanoid', 'ark_bricks', 1);
      this.score += brick.points * Math.min(5, this.combo);
      this.scoreText.setText(this.score.toString().padStart(5, '0'));

      // Spawn Power-up if any
      if (brick.powerup) {
        this.spawnPowerup(brick.x, brick.y, brick.powerup);
      }

      // Chain Explosion for Explosive Bricks
      if (brick.type === 'explosive') {
        this.triggerExplosiveBrick(brick.row, brick.col);
      }

      if (this.isOnlineMatch) {
        if (this.mpMode === 'coop') {
          multiplayerClient.sendAction('ark_brick', {
            key: brick.key,
            stage: this.currentStage,
            destroyed: true,
          });
        } else if (this.mpMode === 'versus' && this.combo >= 4 && this.combo % 4 === 0) {
          multiplayerClient.sendAction(
            'ark_curse',
            { effect: this.combo % 8 === 0 ? 'fast' : 'shrink' },
            `lanzó sobrecarga Combo x${this.combo}`
          );
        }
      }

      this.createBrickShatterParticles(brick.x, brick.y, brick.color);
      brick.graphics.destroy();
      this.bricks.splice(index, 1);

      this.soundSystem.playArkanoidBrickHit(1 + (this.combo * 0.05));
    } else {
      // Silver brick hit
      this.renderBrick(brick);
      this.soundSystem.playArkanoidBrickHit(0.8);
    }
  }

  private triggerExplosiveBrick(row: number, col: number): void {
    triggerImpactJuice(this, 0.018, 220, { r: 249, g: 115, b: 22 });
    for (let i = this.bricks.length - 1; i >= 0; i--) {
      const b = this.bricks[i];
      if (Math.abs(b.row - row) <= 1 && Math.abs(b.col - col) <= 1) {
        b.hp = 0;
        this.bricksDestroyed += 1;
        AchievementManager.recordStat('arkanoid', 'ark_bricks', 1);
        this.score += b.points;
        if (this.isOnlineMatch && this.mpMode === 'coop') {
          multiplayerClient.sendAction('ark_brick', {
            key: b.key,
            stage: this.currentStage,
            destroyed: true,
          });
        }
        this.createBrickShatterParticles(b.x, b.y, b.color);
        b.graphics.destroy();
        this.bricks.splice(i, 1);
      }
    }
  }

  private createBrickShatterParticles(x: number, y: number, color: number): void {
    const tint = this.getChannelColor('amblyopic', color);
    this.particleFX.emitBurst(x, y, tint, 16, 220, 'square');
  }

  private spawnPowerup(x: number, y: number, type: 'laser' | 'enlarge' | 'multiball' | 'slow' | 'catch' | 'shield'): void {
    const container = this.add.container(x, y);

    // Capsule background pill (Amblyopic Eye - High Contrast)
    const tint = this.getChannelColor('amblyopic', 0xf43f5e);
    const bg = this.add.rectangle(0, 0, 24, 12, tint, 1);
    bg.setStrokeStyle(1.5, 0xffffff, 0.9);

    const letterMap: Record<string, string> = {
      laser: 'L',
      enlarge: 'E',
      multiball: 'M',
      slow: 'S',
      catch: 'C',
      shield: 'P',
    };

    const label = this.add.text(0, 0, letterMap[type] || 'P', {
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);

    container.add([bg, label]);

    this.powerups.push({
      x,
      y,
      type,
      vy: 140,
      container,
    });
  }

  private updatePowerups(deltaSec: number): void {
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const p = this.powerups[i];
      p.y += p.vy * deltaSec;
      p.container.setPosition(p.x, p.y);

      // Paddle Catch Check
      const paddleLeft = this.paddleX - this.paddleWidth / 2;
      const paddleRight = this.paddleX + this.paddleWidth / 2;
      const paddleTop = this.paddleY - this.paddleHeight / 2;
      const paddleBottom = this.paddleY + this.paddleHeight / 2;

      if (
        p.y >= paddleTop &&
        p.y <= paddleBottom &&
        p.x >= paddleLeft &&
        p.x <= paddleRight
      ) {
        this.applyPowerup(p.type);
        p.container.destroy();
        this.powerups.splice(i, 1);
        continue;
      }

      // Out of bounds
      if (p.y > this.arenaY + this.arenaHeight + 20) {
        p.container.destroy();
        this.powerups.splice(i, 1);
      }
    }
  }

  private applyPowerup(type: 'laser' | 'enlarge' | 'multiball' | 'slow' | 'catch' | 'shield'): void {
    this.soundSystem.playArkanoidPowerUp();
    AchievementManager.recordStat('arkanoid', 'ark_powerups', 1);
    this.score += 200;
    this.scoreText.setText(this.score.toString().padStart(5, '0'));

    switch (type) {
      case 'laser':
        this.paddleState = 'laser';
        this.laserTimer = 15;
        this.showBanner('⚡ ¡LÁSERES ACTIVADOS! [ESPACIO / CLIC]');
        break;
      case 'enlarge':
        this.paddleWidth = this.paddleBaseWidth * 1.5;
        this.paddleEnlargedTimer = 18;
        this.showBanner('📐 ¡PADDLE EXPANDIDO!');
        break;
      case 'multiball':
        if (this.balls.length > 0) {
          const mainBall = this.balls[0];
          for (let i = 0; i < 2; i++) {
            const g = this.add.graphics();
            const angle = Phaser.Math.DegToRad(Phaser.Math.Between(-45, -135));
            this.balls.push({
              x: mainBall.x,
              y: mainBall.y,
              vx: Math.cos(angle) * mainBall.speed,
              vy: Math.sin(angle) * mainBall.speed,
              radius: 6,
              attached: false,
              offsetFromPaddle: 0,
              graphics: g,
              speed: mainBall.speed,
            });
          }
          this.showBanner('☄️ ¡MULTI-BOLA TRIPLE!');
        }
        break;
      case 'slow':
        this.balls.forEach((b) => {
          b.speed = Math.max(260, b.speed * 0.7);
          const currentAngle = Math.atan2(b.vy, b.vx);
          b.vx = Math.cos(currentAngle) * b.speed;
          b.vy = Math.sin(currentAngle) * b.speed;
        });
        this.showBanner('⏱️ ¡BOLA RALENTIZADA!');
        break;
      case 'catch':
        this.paddleState = 'catch';
        this.catchTimer = 20;
        this.showBanner('🧲 ¡PADDLE MAGNÉTICO!');
        break;
      case 'shield':
        this.bottomShieldActive = true;
        this.showBanner('🛡️ ¡BARRERA DE FONDO!');
        break;
    }
  }

  private updateLasers(deltaSec: number): void {
    for (let i = this.lasers.length - 1; i >= 0; i--) {
      const laser = this.lasers[i];
      const prevY = laser.y;
      laser.y += laser.vy * deltaSec;

      laser.graphics.clear();
      const tint = this.getChannelColor('amblyopic', 0x38bdf8);
      const alpha = this.getChannelAlpha('amblyopic');
      laser.graphics.fillStyle(tint, alpha);
      laser.graphics.fillRect(laser.x - 2, laser.y - 6, 4, 12);

      // Swept vertical check so fast lasers always hit the lowest brick in their path first
      const segTop = Math.min(prevY, laser.y) - 6;
      const segBottom = Math.max(prevY, laser.y) + 6;
      let hitBrickIdx = -1;
      let lowestY = -Infinity;

      for (let b = this.bricks.length - 1; b >= 0; b--) {
        const brick = this.bricks[b];
        const halfW = brick.width / 2;
        const halfH = brick.height / 2;

        if (
          laser.x + 2 >= brick.x - halfW &&
          laser.x - 2 <= brick.x + halfW &&
          segBottom >= brick.y - halfH &&
          segTop <= brick.y + halfH
        ) {
          if (brick.y > lowestY) {
            lowestY = brick.y;
            hitBrickIdx = b;
          }
        }
      }

      let laserHit = false;
      if (hitBrickIdx !== -1) {
        this.damageBrick(this.bricks[hitBrickIdx], hitBrickIdx);
        laserHit = true;
      }

      // Check Boss Collision with Laser
      if (!laserHit && this.bossActive && this.bossHp > 0) {
        if (Math.abs(laser.x - this.bossX) < 40 && Math.abs(laser.y - this.bossY) < 30) {
          this.damageBoss(1);
          laserHit = true;
        }
      }

      if (laserHit || laser.y < this.arenaY) {
        laser.graphics.destroy();
        this.lasers.splice(i, 1);
      }
    }
  }

  private updateBoss(deltaSec: number): void {
    if (!this.bossGraphics) return;

    this.bossX += this.bossVx * deltaSec;
    if (this.bossX < this.arenaX + 60) {
      this.bossX = this.arenaX + 60;
      this.bossVx = Math.abs(this.bossVx);
    } else if (this.bossX > this.arenaX + this.arenaWidth - 60) {
      this.bossX = this.arenaX + this.arenaWidth - 60;
      this.bossVx = -Math.abs(this.bossVx);
    }

    this.bossGraphics.clear();

    // Render Boss Core (Binocular Fusion)
    const tint = this.getChannelColor('binocular', 0xa855f7);
    const alpha = this.getChannelAlpha('binocular');

    // Boss Shell Head
    this.bossGraphics.fillStyle(tint, alpha);
    this.bossGraphics.fillCircle(this.bossX, this.bossY, 32);

    // Glowing Inner Core Eye
    this.bossGraphics.fillStyle(0xef4444, alpha * 0.9);
    this.bossGraphics.fillCircle(this.bossX, this.bossY, 14);

    // Boss Health Bar
    const barW = 80;
    const barH = 6;
    this.bossGraphics.fillStyle(0x1e293b, 0.8);
    this.bossGraphics.fillRect(this.bossX - barW / 2, this.bossY - 45, barW, barH);
    this.bossGraphics.fillStyle(0x22c55e, 1);
    this.bossGraphics.fillRect(this.bossX - barW / 2, this.bossY - 45, barW * (this.bossHp / this.bossMaxHp), barH);
  }

  private checkBossBallCollision(ball: Ball): void {
    const dist = Phaser.Math.Distance.Between(ball.x, ball.y, this.bossX, this.bossY);
    if (dist < ball.radius + 32) {
      // Bounce ball off boss
      const angle = Phaser.Math.Angle.Between(this.bossX, this.bossY, ball.x, ball.y);
      ball.vx = Math.cos(angle) * ball.speed;
      ball.vy = Math.sin(angle) * ball.speed;
      this.damageBoss(2);
    }
  }

  private damageBoss(amount: number): void {
    this.bossHp -= amount;
    this.soundSystem.playArkanoidBrickHit(1.4);

    if (this.bossHp <= 0) {
      this.bossActive = false;
      this.score += 5000;
      this.scoreText.setText(this.score.toString().padStart(5, '0'));
      this.soundSystem.playArkanoidStageClear();
      this.handleGameVictory();
    }
  }

  private handleBallLost(): void {
    this.lives -= 1;
    AchievementManager.resetErrorFreeStreak('arkanoid');
    this.livesText.setText('❤️'.repeat(Math.max(0, this.lives)));
    this.soundSystem.playGalagaExplosion(false);
    triggerImpactJuice(this, 0.025, 250, { r: 239, g: 68, b: 68 });

    if (this.lives <= 0) {
      this.handleGameOver();
    } else {
      // Spawn fresh ball on paddle
      this.paddleState = 'normal';
      this.paddleWidth = this.paddleBaseWidth;
      this.spawnInitialBall();
      this.showBanner('¡BOLA PERDIDA! ALINEA EL PADDLE');
    }
  }

  private checkStageProgress(): void {
    const breakableCount = this.bricks.length;

    if (breakableCount === 0 && (!this.bossActive || this.bossHp <= 0)) {
      if (this.currentStage < this.totalStages) {
        AchievementManager.recordStat('arkanoid', 'ark_sectors', 1);
        this.soundSystem.playArkanoidStageClear();
        this.currentStage += 1;
        this.balls.forEach((b) => b.graphics.destroy());
        this.balls = [];
        this.loadStage(this.currentStage);
        this.spawnInitialBall();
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
        kills: this.bricksDestroyed,
        level: this.currentStage,
        hpPct: 0,
        eliminated: true,
        coopSuccess: this.mpMode === 'coop' ? false : undefined,
        statusLabel: 'Sin vidas',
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
      `Puntos Totales: ${this.score}\nLadrillos Destruidos: ${this.bricksDestroyed}\nMáximo Combo: x${this.maxCombo}`,
      {
        fontSize: '14px',
        color: '#e2e8f0',
        align: 'center',
        lineSpacing: 8,
      }
    ).setOrigin(0.5);

    const retryBtn = this.add.rectangle(0, 65, 200, 42, 0x2563eb, 1);
    retryBtn.setInteractive({ useHandCursor: true });
    const retryText = this.add.text(0, 65, 'REINTENTAR 🔄', {
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);

    dialog.add([box, title, stats, retryBtn, retryText]);

    retryBtn.on('pointerdown', () => {
      this.soundSystem.playButtonClick();
      this.scene.restart();
    });
  }

  private handleGameVictory(): void {
    this.isVictory = true;
    this.soundSystem.playArkanoidVictory();
    AchievementManager.recordStat('arkanoid', 'ark_sectors', 1);

    this.telemetry.logEvent('PLANET_COMPLETED', {
      game: 'Arkanoid90s',
      score: this.score,
      bricksDestroyed: this.bricksDestroyed,
      maxCombo: this.maxCombo,
    });

    if (this.isOnlineMatch) {
      multiplayerClient.finishRun({
        score: this.score,
        kills: this.bricksDestroyed,
        level: this.totalStages,
        hpPct: Math.round((Math.max(0, this.lives) / 3) * 100),
        progressPct: 100,
        coopSuccess: this.mpMode === 'coop' ? true : undefined,
        statusLabel: 'Sectores completados',
      });
    }

    const { width, height } = this.scale;
    this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.85);

    const dialog = this.add.container(width / 2, height / 2);
    const box = this.add.rectangle(0, 0, 460, 260, 0x0f172a, 1);
    box.setStrokeStyle(2, 0x22c55e);

    const title = this.add.text(0, -80, '¡SECTORES COMPLETADOS!', {
      fontSize: '22px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#22c55e',
    }).setOrigin(0.5);

    const desc = this.add.text(
      0,
      -15,
      `¡Excelente coordinación foveal y seguimiento sacádico!\n\nPuntuación: ${this.score}\nLadrillos Rotos: ${this.bricksDestroyed}\nCombo Récord: x${this.maxCombo}`,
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
