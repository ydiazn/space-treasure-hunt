import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { ClinicalSettingsManager } from '../config/ClinicalSettingsManager';
import { SoundSystem } from '../systems/SoundSystem';
import { TutorialModeManager } from '../systems/TutorialModeManager';
import { AchievementManager } from '../systems/AchievementManager';
import { TelemetryService } from '../telemetry/TelemetryService';
import { ParticleFX, triggerImpactJuice } from '../graphics/ParticleFX';
import { SpriteFactory } from '../graphics/SpriteFactory';
import { multiplayerClient } from '../../services/multiplayerClient';
import { deriveSubSeed, mulberry32 } from '../multiplayer/gameRules';
import { swapRemove } from '../performance/GamePerfUtils';
import { PerformanceManager } from '../performance/PerformanceManager';
import { PerformanceMonitor } from '../performance/PerformanceMonitor';

interface Enemy {
  id: string;
  type: 'scout' | 'hornet' | 'commander' | 'boss';
  x: number;
  y: number;
  originX: number;
  originY: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  state: 'entering' | 'formation' | 'diving' | 'returning';
  diveTimer: number;
  diveAngle: number;
  divePattern: number;
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Sprite;
  hpBar?: Phaser.GameObjects.Graphics;
  points: number;
}

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  isPlayer: boolean;
  sprite: Phaser.GameObjects.Sprite;
}

interface PowerUp {
  type: 'dual' | 'shield' | 'bomb' | 'rapid';
  x: number;
  y: number;
  vy: number;
  container: Phaser.GameObjects.Container;
}

interface BokehStar {
  sprite: Phaser.GameObjects.Image;
  speed: number;
  baseAlpha: number;
  twinklePhase: number;
  twinkleSpeed: number;
}

export class XGalagaScene extends Phaser.Scene {
  private particleFX!: ParticleFX;

  // Deep Space Bokeh Starfield
  private bokehStars: BokehStar[] = [];
  private playerLaserPool: Phaser.GameObjects.Sprite[] = [];
  private enemyLaserPool: Phaser.GameObjects.Sprite[] = [];

  // Player Entities
  private playerContainer!: Phaser.GameObjects.Container;
  private playerMainSprite!: Phaser.GameObjects.Sprite;
  private playerDualLeft!: Phaser.GameObjects.Sprite;
  private playerDualRight!: Phaser.GameObjects.Sprite;
  private playerAuraGraphic!: Phaser.GameObjects.Graphics;
  private playerFlameGraphic!: Phaser.GameObjects.Graphics;
  private playerShieldGraphic!: Phaser.GameObjects.Graphics;

  private playerX: number = 550;
  private playerY: number = 576;
  private prevPlayerX: number = 550;
  private playerSpeed: number = 460;
  private playerLives: number = 3;
  private playerScore: number = 0;
  private highScore: number = 10000;
  private wave: number = 1;
  private isGameOver: boolean = false;
  private isVictory: boolean = false;
  private isChallengingStage: boolean = false;
  private isPaused: boolean = false;
  private invulnerableTimer: number = 0;

  // Power-up States
  private hasDualFighter: boolean = false;
  private shieldHp: number = 0;
  private smartBombs: number = 2;
  private rapidFireTimer: number = 0;
  private lastFiredTime: number = 0;
  private fireCooldownMs: number = 210;

  // Collections
  private enemies: Enemy[] = [];
  private projectiles: Projectile[] = [];
  private powerups: PowerUp[] = [];
  private pendingSpawns: number = 0;
  private spawnTimers: Phaser.Time.TimerEvent[] = [];

  // Tractor Beam
  private tractorBeamActive: boolean = false;
  private tractorBeamGraphic!: Phaser.GameObjects.Graphics;

  // HUD & UI Elements
  private scoreText!: Phaser.GameObjects.Text;
  private highScoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private waveText!: Phaser.GameObjects.Text;
  private bombText!: Phaser.GameObjects.Text;
  private pauseBtnText!: Phaser.GameObjects.Text;
  private empButtonContainer!: Phaser.GameObjects.Container;
  private empButtonBg!: Phaser.GameObjects.Graphics;
  private empButtonLabel!: Phaser.GameObjects.Text;
  private bannerText!: Phaser.GameObjects.Text;
  private bannerTimer: number = 0;

  // Keyboard Cursors & Keys
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyA?: Phaser.Input.Keyboard.Key;
  private keyD?: Phaser.Input.Keyboard.Key;
  private keySpace?: Phaser.Input.Keyboard.Key;

  // Telemetry metrics
  private totalShots: number = 0;
  private totalHits: number = 0;

  // Settings listener cleanup
  private unsubscribeSettings?: () => void;

  // Online Co-op Squadron state
  private isOnlineMatch: boolean = false;
  private mpPrng?: () => number;
  private mpPosAccum: number = 0;
  private mpTelAccum: number = 0;
  private mpRelayUnsub?: () => void;
  private enemyIdCounter: number = 0;
  private killsTotal: number = 0;
  private wingmanGraphics?: Phaser.GameObjects.Graphics;
  private remoteWingmen = new Map<
    string,
    {
      name: string;
      colorHex: string;
      x: number;
      targetX: number;
      y: number;
      dual: boolean;
      alive: boolean;
      labelObj?: Phaser.GameObjects.Text;
    }
  >();
  private remoteShots: Array<{ x: number; y: number; vx: number; vy: number; color: number }> = [];

  private nextRand(): number {
    return this.mpPrng ? this.mpPrng() : Math.random();
  }

  private nextRandRange(min: number, max: number): number {
    return Math.floor(min + this.nextRand() * (max - min + 1));
  }

  constructor() {
    super({ key: 'XGalagaScene' });
  }

  create(): void {
    const { width, height } = this.scale;

    // Ensure all procedural neon sprites exist
    SpriteFactory.generateAllTextures(this);

    // Reset session state cleanly on every run
    this.playerX = width / 2;
    this.prevPlayerX = width / 2;
    this.playerY = height - 82;
    this.playerLives = 3;
    this.playerScore = 0;
    this.wave = 1;
    this.isGameOver = false;
    this.isVictory = false;
    this.isChallengingStage = false;
    this.isPaused = false;
    this.invulnerableTimer = 0;
    this.hasDualFighter = false;
    this.shieldHp = 0;
    this.smartBombs = 2;
    this.rapidFireTimer = 0;
    this.lastFiredTime = 0;
    this.enemies = [];
    this.projectiles = [];
    this.powerups = [];
    this.playerLaserPool = [];
    this.enemyLaserPool = [];
    this.pendingSpawns = 0;
    this.spawnTimers = [];
    this.bokehStars = [];
    this.totalShots = 0;
    this.totalHits = 0;
    this.bannerTimer = 0;
    this.tractorBeamActive = false;

    // 1. Pitch-Black Deep Space Backdrop
    const bg = this.add.graphics().setDepth(0);
    bg.fillStyle(0x020309, 1);
    bg.fillRect(0, 0, width, height);

    // Subtle deep-cosmos vignette accent
    const nebula = this.add.graphics().setDepth(0);
    nebula.fillStyle(0x091128, 0.28);
    nebula.fillCircle(width * 0.5, height * 0.42, 360);

    // 2. Multi-Colored Glowing Bokeh Starfield (Gold, Cyan, Red, White)
    this.initBokehStarfield(width, height);

    // 3. Clinical Dichoptic Settings Subscription (adjusts fellow-eye contrast smoothly)
    this.unsubscribeSettings = ClinicalSettingsManager.subscribe(() => {
      this.applyFellowEyeContrast();
    });

    // 4. Tractor Beam Layer
    this.tractorBeamGraphic = this.add.graphics().setDepth(6);

    // 5. Player Starfighter (Crimson Jet with Warm Golden-Orange Aura & Dual Jet Flames)
    this.createPlayerShip();

    // 6. ParticleFX System (Above ships and stars)
    this.particleFX = new ParticleFX(this);

    // 7. Arcade HUD & Reference Bottom Controls
    this.createHUD(width, height);

    // 8. Spawn Wave 1
    this.startWave(1);

    // 9. Background Music
    if (!SoundSystem.getInstance().isBGMPlaying()) {
      SoundSystem.getInstance().startJumperBGM();
    }

    // 10. Input Setup
    this.setupInputs();

    // Clean teardown on exit
    this.events.once('shutdown', this.shutdown, this);

    this.isOnlineMatch = multiplayerClient.isInActiveMatch('x_galaga');
    this.mpPosAccum = 0;
    this.mpTelAccum = 0;
    this.enemyIdCounter = 0;
    this.killsTotal = 0;
    this.remoteWingmen.clear();
    this.remoteShots = [];
    if (this.isOnlineMatch) {
      this.wingmanGraphics = this.add.graphics().setDepth(13);
      this.mpRelayUnsub = multiplayerClient.onActionRelay((relay) => {
        const myId = multiplayerClient.getSnapshot().clientId;
        if (!myId || relay.playerId === myId) return;
        const p = relay.payload;
        if (relay.kind === 'xg_pos') {
          const rx = Number(p.x ?? this.scale.width / 2);
          const ry = Number(p.y ?? this.playerY);
          const dual = Boolean(p.dual);
          const alive = p.alive !== false;
          let wm = this.remoteWingmen.get(relay.playerId);
          if (!wm) {
            const labelObj = this.add
              .text(rx, ry + 26, relay.playerName.slice(0, 11), {
                fontSize: '10px',
                fontStyle: 'bold',
                fontFamily: 'monospace',
                color: relay.playerColor || '#38bdf8',
                backgroundColor: '#020617cc',
                padding: { x: 4, y: 1 },
              })
              .setOrigin(0.5)
              .setDepth(16);
            wm = {
              name: relay.playerName,
              colorHex: relay.playerColor || '#38bdf8',
              x: rx,
              targetX: rx,
              y: ry,
              dual,
              alive,
              labelObj,
            };
            this.remoteWingmen.set(relay.playerId, wm);
          } else {
            wm.targetX = rx;
            wm.y = ry;
            wm.dual = dual;
            wm.alive = alive;
          }
        } else if (relay.kind === 'xg_shot') {
          const sx = Number(p.x ?? this.scale.width / 2);
          const sy = Number(p.y ?? this.playerY - 16);
          const dual = Boolean(p.dual);
          const col = Phaser.Display.Color.HexStringToColor(relay.playerColor || '#38bdf8').color;
          if (dual) {
            this.remoteShots.push(
              { x: sx - 24, y: sy, vx: -50, vy: -760, color: col },
              { x: sx - 10, y: sy, vx: 0, vy: -760, color: col },
              { x: sx + 10, y: sy, vx: 0, vy: -760, color: col },
              { x: sx + 24, y: sy, vx: 50, vy: -760, color: col }
            );
          } else {
            this.remoteShots.push(
              { x: sx - 10, y: sy, vx: 0, vy: -760, color: col },
              { x: sx + 10, y: sy, vx: 0, vy: -760, color: col }
            );
          }
        } else if (relay.kind === 'xg_kill') {
          const enemyId = typeof p.enemyId === 'string' ? p.enemyId : '';
          const dmg = Number(p.dmg ?? 1);
          const target = this.enemies.find((e) => e.id === enemyId);
          if (target) {
            this.hitEnemy(target, dmg, true);
          }
        } else if (relay.kind === 'xg_bomb') {
          const flash = this.add
            .rectangle(width / 2, height / 2, width, height, 0x38bdf8, 0.3)
            .setDepth(40);
          this.tweens.add({ targets: flash, alpha: 0, duration: 300, onComplete: () => flash.destroy() });
          [...this.enemies].forEach((e) => this.hitEnemy(e, 5, true));
        } else if (relay.kind === 'xg_wave') {
          const nextW = Number(p.wave ?? 1);
          if (nextW > this.wave && !this.isGameOver && !this.isVictory) {
            this.startWave(nextW);
          }
        }
      });
    }

    // Log telemetry
    TelemetryService.getInstance().logEvent('PLANET_STARTED', {
      game: 'X-Galaga 90s',
      wave: 1,
      amblyopicEye: GameConfig.clinical.amblyopicEye,
      fellowEyeContrast: GameConfig.clinical.fellowEyeContrast,
    });

    if (!this.isOnlineMatch) {
      TutorialModeManager.attachFirstLevelOverlay(this, {
        gameId: 'x_galaga',
        isFirstLevel: this.wave === 1,
        onPauseChange: (paused) => {
          this.isPaused = paused;
        },
      });
    }
  }

  private getFellowAlpha(): number {
    return Phaser.Math.Clamp(GameConfig.clinical.fellowEyeContrast / 100, 0.35, 1.0);
  }

  private applyFellowEyeContrast(): void {
    const alpha = this.getFellowAlpha();
    this.enemies.forEach((e) => e.container.setAlpha(alpha));
    this.projectiles.forEach((p) => {
      if (!p.isPlayer) p.sprite.setAlpha(alpha);
    });
  }

  private initBokehStarfield(width: number, height: number): void {
    const keys = [
      'galaga_bokeh_gold',
      'galaga_bokeh_cyan',
      'galaga_bokeh_red',
      'galaga_bokeh_white',
    ];

    for (let i = 0; i < 82; i++) {
      // Weighted towards vibrant gold, cyan, red bokeh orbs with crisp white pinpoints
      const roll = Math.random();
      let texKey = keys[3];
      if (roll < 0.30) texKey = keys[0]; // Gold
      else if (roll < 0.62) texKey = keys[1]; // Cyan/Blue
      else if (roll < 0.84) texKey = keys[2]; // Crimson Red

      const isLargeBokeh = texKey !== 'galaga_bokeh_white' && Math.random() < 0.55;
      const scale = isLargeBokeh
        ? Phaser.Math.FloatBetween(0.45, 1.05)
        : Phaser.Math.FloatBetween(0.16, 0.42);

      const star = this.add.image(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height),
        texKey
      );
      star.setScale(scale);
      star.setBlendMode(Phaser.BlendModes.ADD);
      star.setDepth(1);

      const baseAlpha = isLargeBokeh
        ? Phaser.Math.FloatBetween(0.42, 0.88)
        : Phaser.Math.FloatBetween(0.55, 0.98);
      star.setAlpha(baseAlpha);

      this.bokehStars.push({
        sprite: star,
        speed: Phaser.Math.FloatBetween(18, 68),
        baseAlpha,
        twinklePhase: Phaser.Math.FloatBetween(0, Math.PI * 2),
        twinkleSpeed: Phaser.Math.FloatBetween(1.4, 3.6),
      });
    }
  }

  private createPlayerShip(): void {
    this.playerContainer = this.add.container(this.playerX, this.playerY).setDepth(15).setScale(0.78);

    this.playerAuraGraphic = this.add.graphics();
    this.playerFlameGraphic = this.add.graphics();
    this.playerShieldGraphic = this.add.graphics();

    this.playerMainSprite = this.add.sprite(0, 0, 'galaga_player_v2').setOrigin(0.5, 0.5);

    this.playerDualLeft = this.add
      .sprite(-29, 4, 'galaga_player_v2')
      .setOrigin(0.5, 0.5)
      .setScale(0.84)
      .setVisible(false);
    this.playerDualRight = this.add
      .sprite(29, 4, 'galaga_player_v2')
      .setOrigin(0.5, 0.5)
      .setScale(0.84)
      .setVisible(false);

    this.playerContainer.add([
      this.playerAuraGraphic,
      this.playerFlameGraphic,
      this.playerMainSprite,
      this.playerDualLeft,
      this.playerDualRight,
      this.playerShieldGraphic,
    ]);

    this.refreshPlayerVisuals();
  }

  private refreshPlayerVisuals(): void {
    this.playerMainSprite.setVisible(!this.hasDualFighter);
    this.playerDualLeft.setVisible(this.hasDualFighter);
    this.playerDualRight.setVisible(this.hasDualFighter);

    this.playerAuraGraphic.clear();
    if (this.hasDualFighter) {
      // Glowing energy strut linking the two crimson fighters
      this.playerAuraGraphic.fillStyle(0xf59e0b, 0.45);
      this.playerAuraGraphic.fillRoundedRect(-26, 2, 52, 6, 3);
      this.playerAuraGraphic.fillStyle(0xfef3c7, 0.9);
      this.playerAuraGraphic.fillRect(-24, 4, 48, 2);

      this.playerAuraGraphic.fillStyle(0xf59e0b, 0.14);
      this.playerAuraGraphic.fillEllipse(-29, 4, 72, 86);
      this.playerAuraGraphic.fillEllipse(29, 4, 72, 86);
    } else {
      // Warm amber-orange ambient radial halo beneath the red fighter
      this.playerAuraGraphic.fillStyle(0xf97316, 0.16);
      this.playerAuraGraphic.fillEllipse(0, 2, 88, 98);
      this.playerAuraGraphic.fillStyle(0xfbbf24, 0.10);
      this.playerAuraGraphic.fillEllipse(0, 2, 106, 114);
    }

    this.playerShieldGraphic.clear();
    if (this.shieldHp > 0) {
      const shieldRadius = this.hasDualFighter ? 56 : 44;
      this.playerShieldGraphic.lineStyle(2.5, 0x38bdf8, 0.85);
      this.playerShieldGraphic.strokeCircle(0, 0, shieldRadius);
      this.playerShieldGraphic.fillStyle(0x0ea5e9, 0.16);
      this.playerShieldGraphic.fillCircle(0, 0, shieldRadius);
    }
  }

  private updatePlayerFlames(time: number): void {
    const g = this.playerFlameGraphic;
    g.clear();

    const drawTwinThrusters = (offsetX: number, offsetY: number, scale: number) => {
      const flickerA = 18 + Math.sin(time * 0.045 + offsetX) * 5 + Math.random() * 4;
      const flickerB = 18 + Math.cos(time * 0.052 + offsetX) * 5 + Math.random() * 4;
      const nozzles = [
        { x: offsetX - 9 * scale, len: flickerA * scale },
        { x: offsetX + 9 * scale, len: flickerB * scale },
      ];

      nozzles.forEach(({ x, len }) => {
        const topY = offsetY + 28 * scale;
        // Soft golden-orange outer flame glow
        g.fillStyle(0xf97316, 0.42);
        g.fillEllipse(x, topY + len * 0.45, 13 * scale, len * 1.15);

        // Vivid golden-yellow flame cone
        g.fillStyle(0xfacc15, 0.95);
        g.fillTriangle(
          x - 5.2 * scale,
          topY,
          x + 5.2 * scale,
          topY,
          x,
          topY + len
        );

        // Hot pure-white thruster core
        g.fillStyle(0xffffff, 1);
        g.fillTriangle(
          x - 2.8 * scale,
          topY,
          x + 2.8 * scale,
          topY,
          x,
          topY + len * 0.72
        );
      });
    };

    if (this.hasDualFighter) {
      drawTwinThrusters(-29, 4, 0.84);
      drawTwinThrusters(29, 4, 0.84);
    } else {
      drawTwinThrusters(0, 0, 1);
    }
  }

  private setupInputs(): void {
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.keyA = this.input.keyboard.addKey('A');
      this.keyD = this.input.keyboard.addKey('D');
      this.keySpace = this.input.keyboard.addKey('SPACE');

      this.input.keyboard.on('keydown-SPACE', () => this.firePlayerLaser());
      this.input.keyboard.on('keydown-UP', () => this.firePlayerLaser());
      this.input.keyboard.on('keydown-W', () => this.firePlayerLaser());
      this.input.keyboard.on('keydown-B', () => this.triggerSmartBomb());
      this.input.keyboard.on('keydown-P', () => this.togglePause());
    }

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.isGameOver && !this.isVictory && !this.isPaused) {
        if (pointer.isDown || pointer.x !== undefined) {
          this.playerX = Phaser.Math.Clamp(pointer.x, 38, this.scale.width - 38);
        }
      }
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.y > 42 && pointer.y < this.scale.height - 68) {
        this.firePlayerLaser();
      }
    });
  }

  private createHUD(width: number, height: number): void {
    const hudDepth = 45;

    // Sleek minimal top bar so starfield & formation dominate the viewport
    const topBar = this.add.rectangle(width / 2, 20, width, 40, 0x02040c, 0.72).setDepth(hudDepth);
    topBar.setStrokeStyle(1, 0x1e293b, 0.65);

    this.scoreText = this.add
      .text(22, 20, `PUNTAJE: ${this.playerScore.toString().padStart(6, '0')}`, {
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#f8fafc',
        fontFamily: 'monospace',
      })
      .setOrigin(0, 0.5)
      .setDepth(hudDepth + 1);

    this.highScoreText = this.add
      .text(width * 0.29, 20, `RÉCORD: ${this.highScore.toString().padStart(6, '0')}`, {
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#facc15',
        fontFamily: 'monospace',
      })
      .setOrigin(0, 0.5)
      .setDepth(hudDepth + 1);

    this.waveText = this.add
      .text(width * 0.51, 20, `FASE: ${this.wave}`, {
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#38bdf8',
        fontFamily: 'monospace',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(hudDepth + 1);

    this.livesText = this.add
      .text(width * 0.65, 20, `NAVES: ${'▲ '.repeat(Math.max(0, this.playerLives)).trim()}`, {
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ef4444',
        fontFamily: 'monospace',
      })
      .setOrigin(0, 0.5)
      .setDepth(hudDepth + 1);

    this.bombText = this.add
      .text(width * 0.81, 20, `EMP: ${'● '.repeat(Math.max(0, this.smartBombs)).trim()}`, {
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fb923c',
        fontFamily: 'monospace',
      })
      .setOrigin(0, 0.5)
      .setDepth(hudDepth + 1);

    this.pauseBtnText = this.add
      .text(width - 20, 20, '⏸ [P]', {
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#94a3b8',
        fontFamily: 'monospace',
      })
      .setOrigin(1, 0.5)
      .setDepth(hudDepth + 1)
      .setInteractive({ useHandCursor: true });

    this.pauseBtnText.on('pointerover', () => this.pauseBtnText.setColor('#38bdf8'));
    this.pauseBtnText.on('pointerout', () => this.pauseBtnText.setColor('#94a3b8'));
    this.pauseBtnText.on('pointerdown', () => this.togglePause());

    // Center Stage Banner Text
    this.bannerText = this.add
      .text(width / 2, height * 0.48, '', {
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#fde047',
        stroke: '#020617',
        strokeThickness: 6,
        align: 'center',
        fontFamily: 'sans-serif',
      })
      .setOrigin(0.5)
      .setDepth(hudDepth + 2)
      .setVisible(false);

    // Bottom-Left: Glowing Cyan Back Link matching Reference Image ("◀ Catálogo de Juegos")
    const hubBtn = this.add
      .text(24, height - 28, '◀ Catálogo de Juegos', {
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#38bdf8',
        fontFamily: 'sans-serif',
        shadow: {
          offsetX: 0,
          offsetY: 0,
          color: '#0284c7',
          blur: 12,
          stroke: true,
          fill: true,
        },
      })
      .setOrigin(0, 0.5)
      .setDepth(hudDepth + 1)
      .setInteractive({ useHandCursor: true });

    hubBtn.on('pointerover', () => {
      hubBtn.setColor('#bae6fd');
      hubBtn.setScale(1.03);
    });
    hubBtn.on('pointerout', () => {
      hubBtn.setColor('#38bdf8');
      hubBtn.setScale(1);
    });
    hubBtn.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.scene.start('WelcomeScene');
    });

    // Bottom-Right: Glossy Rounded Orange Pill Button matching Reference Image ("💣 BOMBA EMP [B]")
    this.empButtonContainer = this.add.container(width - 142, height - 30).setDepth(hudDepth + 1);
    this.empButtonBg = this.add.graphics();
    this.drawEmpButton(true);

    const empHitArea = this.add
      .rectangle(0, 0, 240, 44, 0x000000, 0)
      .setInteractive({ useHandCursor: true });

    // Drawn bomb emblem matching reference icon
    const bombIconG = this.add.graphics();
    bombIconG.fillStyle(0x1e293b, 1);
    bombIconG.fillCircle(-82, 2, 10);
    bombIconG.fillStyle(0x475569, 0.7);
    bombIconG.fillCircle(-85, -1, 3);
    bombIconG.lineStyle(2, 0xfef08a, 1);
    bombIconG.beginPath();
    bombIconG.moveTo(-77, -6);
    bombIconG.lineTo(-71, -12);
    bombIconG.strokePath();
    bombIconG.fillStyle(0xfef08a, 1);
    bombIconG.fillCircle(-70, -13, 2.5);

    this.empButtonLabel = this.add
      .text(14, 0, 'BOMBA EMP [B]', {
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#ffffff',
        fontFamily: 'sans-serif',
        shadow: {
          offsetX: 0,
          offsetY: 1,
          color: '#7c2d12',
          blur: 4,
          fill: true,
        },
      })
      .setOrigin(0.5);

    this.empButtonContainer.add([this.empButtonBg, bombIconG, this.empButtonLabel, empHitArea]);

    empHitArea.on('pointerover', () => {
      if (this.smartBombs > 0) this.empButtonContainer.setScale(1.04);
    });
    empHitArea.on('pointerout', () => {
      this.empButtonContainer.setScale(1);
    });
    empHitArea.on('pointerdown', () => this.triggerSmartBomb());
  }

  private drawEmpButton(enabled: boolean): void {
    const g = this.empButtonBg;
    g.clear();

    const w = 240;
    const h = 44;

    if (enabled) {
      // Soft amber outer bloom
      g.fillStyle(0xf97316, 0.25);
      g.fillRoundedRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 10);

      // Rich orange pill body
      g.fillStyle(0xea580c, 1);
      g.fillRoundedRect(-w / 2, -h / 2, w, h, 8);

      // Glossy top highlight sheen
      g.fillStyle(0xfb923c, 0.65);
      g.fillRoundedRect(-w / 2 + 2, -h / 2 + 2, w - 4, h * 0.45, 6);

      // Crisp warm border
      g.lineStyle(2, 0xfdba74, 0.95);
      g.strokeRoundedRect(-w / 2, -h / 2, w, h, 8);
    } else {
      g.fillStyle(0x1e293b, 0.85);
      g.fillRoundedRect(-w / 2, -h / 2, w, h, 8);
      g.lineStyle(1.5, 0x475569, 0.8);
      g.strokeRoundedRect(-w / 2, -h / 2, w, h, 8);
    }
  }

  private showBanner(text: string, durationMs: number = 2200): void {
    this.bannerText.setText(text);
    this.bannerText.setVisible(true);
    this.bannerTimer = durationMs;
  }

  private getDifficultyScale(): number {
    return 1 + Math.min(1.2, (this.wave - 1) * 0.14);
  }

  private getWaveSubtitle(waveNum: number): string {
    if (waveNum === 1) return 'INVASIÓN INICIAL';
    if (waveNum === 2) return 'CUÑA TÁCTICA • ATAQUE RÁPIDO';
    if (waveNum === 5) return 'FORMACIÓN DIAMANTE • BLINDAJE X2';
    if (waveNum === 7) return 'MURO IMPERIAL • FUEGO PESADO';
    const names = [
      'ASALTO RELÁMPAGO',
      'FLOTA ACORAZADA',
      'TORMENTA DE PLASMA',
      'ENJAMBRE OMEGA',
    ];
    return names[(waveNum - 1) % names.length];
  }

  private startWave(waveNum: number): void {
    this.wave = waveNum;
    this.enemyIdCounter = 0;
    this.mpPrng = this.isOnlineMatch
      ? mulberry32(deriveSubSeed(multiplayerClient.getRoomSeed(), waveNum))
      : undefined;
    const speedPct = Math.round(this.getDifficultyScale() * 100);
    this.waveText.setText(`FASE: ${this.wave} (${speedPct}%)`);
    this.clearEnemies();

    if (waveNum % 3 === 0) {
      // CHALLENGING STAGE (Saccadic Target Practice, scales speed & count per wave)
      this.isChallengingStage = true;
      this.showBanner(
        `★ FASE ${this.wave}: DESAFÍO SACÁDICO ★\nVelocidad ${speedPct}% • ¡Intercepta toda la escuadra!`,
        2400
      );
      SoundSystem.getInstance().playGalagaPowerup();
      this.spawnChallengingStageEnemies();
    } else if (waveNum % 4 === 0) {
      // BOSS WAVE (Every 4 waves: 4, 8, 12...)
      this.isChallengingStage = false;
      const bossTier = Math.floor(waveNum / 4);
      this.showBanner(
        `⚠ ALERTA: NAVE NODRIZA MK-${bossTier} ⚠\nFASE ${this.wave} • ¡Destruye el Núcleo y los Escoltas!`,
        2600
      );
      SoundSystem.getInstance().playGalagaBossAlarm();
      this.spawnBossWave(bossTier);
    } else {
      // STANDARD ASSAULT WAVE WITH DISTINCT FORMATIONS & SCALING
      this.isChallengingStage = false;
      this.showBanner(
        `FASE ${this.wave}: ${this.getWaveSubtitle(this.wave)}\nVelocidad Enemiga: ${speedPct}%`,
        2000
      );
      SoundSystem.getInstance().playGalagaPowerup();
      this.spawnStandardFleet();
    }
  }

  private spawnStandardFleet(): void {
    const centerX = this.scale.width / 2;
    const w = this.wave;

    // Progressive HP scaling per wave
    const commanderHp = Math.min(6, 2 + Math.floor(w / 2));
    const hornetHp = w >= 9 ? 3 : w >= 5 ? 2 : 1;
    const scoutHp = w >= 7 ? 2 : 1;

    const pattern = w === 1 ? 0 : w === 2 ? 1 : ((w - 1) % 3) + 1;

    if (pattern === 0) {
      // Fase 1: Clasica (32 naves - curva inicial accesible)
      const spacingX = 72;
      const startY = 82;
      for (let c = 0; c < 4; c++) {
        this.createEnemy('commander', centerX + (c - 1.5) * (spacingX + 12), startY, commanderHp, 300);
      }
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 6; c++) {
          this.createEnemy('hornet', centerX + (c - 2.5) * spacingX, startY + (r + 1) * 50, hornetHp, 160);
        }
      }
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 8; c++) {
          this.createEnemy('scout', centerX + (c - 3.5) * (spacingX - 4), startY + (r + 3) * 50, scoutHp, 100);
        }
      }
    } else if (pattern === 1) {
      // Cuña en V / Chevron agresivo (Fase 2, 7, 10...)
      const cols = Math.min(11, 9 + Math.floor(w / 5));
      const spacingX = 66;
      const startY = 76;
      for (let c = 0; c < cols; c++) {
        const distCenter = Math.abs(c - (cols - 1) / 2);
        const yOffset = distCenter * 18;
        const ox = centerX + (c - (cols - 1) / 2) * spacingX;
        if (distCenter <= 2) {
          this.createEnemy('commander', ox, startY + yOffset, commanderHp, 320 + w * 20);
        } else {
          this.createEnemy('hornet', ox, startY + yOffset, hornetHp, 180 + w * 15);
        }
        this.createEnemy('hornet', ox, startY + 52 + yOffset, hornetHp, 170 + w * 15);
        this.createEnemy('scout', ox, startY + 104 + yOffset, scoutHp, 110 + w * 10);
        this.createEnemy('scout', ox, startY + 154 + yOffset, scoutHp, 110 + w * 10);
      }
    } else if (pattern === 2) {
      // Formación Diamante Doble Escuadrón (Fase 5, 8, 11...)
      const rowWidths = [4, 8, 10, 8, 6];
      const startY = 76;
      rowWidths.forEach((count, r) => {
        for (let c = 0; c < count; c++) {
          const ox = centerX + (c - (count - 1) / 2) * 66;
          const oy = startY + r * 48;
          if (r === 0 || (r === 1 && (c === 0 || c === count - 1 || c === 3 || c === 4))) {
            this.createEnemy('commander', ox, oy, commanderHp, 340 + w * 25);
          } else if (r <= 2) {
            this.createEnemy('hornet', ox, oy, hornetHp, 190 + w * 15);
          } else {
            this.createEnemy('scout', ox, oy, scoutHp, 120 + w * 10);
          }
        }
      });
    } else {
      // Muro Imperial Denso (44 naves, doble línea de comandantes)
      const spacingX = 64;
      const startY = 74;
      for (let c = 0; c < 6; c++) {
        this.createEnemy('commander', centerX + (c - 2.5) * (spacingX + 16), startY, commanderHp, 350 + w * 25);
      }
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 9; c++) {
          this.createEnemy('hornet', centerX + (c - 4) * spacingX, startY + (r + 1) * 48, hornetHp, 195 + w * 15);
        }
      }
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 10; c++) {
          this.createEnemy('scout', centerX + (c - 4.5) * (spacingX - 4), startY + (r + 3) * 48, scoutHp, 125 + w * 10);
        }
      }
    }
  }

  private spawnChallengingStageEnemies(): void {
    const count = Math.min(36, 18 + this.wave * 2);
    const intervalMs = Math.max(195, 380 - this.wave * 20);
    const stageHp = this.wave >= 6 ? 2 : 1;
    this.pendingSpawns = count;

    for (let i = 0; i < count; i++) {
      const delay = i * intervalMs;
      const timer = this.time.delayedCall(delay, () => {
        this.pendingSpawns = Math.max(0, this.pendingSpawns - 1);
        if (!this.isGameOver && this.isChallengingStage) {
          const entryFromLeft = i % 2 === 0;
          const enemyType: Enemy['type'] =
            this.wave >= 6 && i % 4 === 0 ? 'hornet' : 'scout';
          const e = this.createEnemy(
            enemyType,
            entryFromLeft ? -30 : this.scale.width + 30,
            90 + (i % 5) * 46,
            stageHp,
            160 + this.wave * 15
          );
          e.state = 'diving';
          e.diveAngle = entryFromLeft ? 0 : Math.PI;
          e.divePattern = 2; // Saccadic Sine Weave
        }
      });
      this.spawnTimers.push(timer);
    }
  }

  private spawnBossWave(bossTier: number): void {
    const { width } = this.scale;
    const bossHp = 25 + bossTier * 22;
    this.createEnemy('boss', width / 2, 132, bossHp, 2500 * bossTier);

    const escortCount = Math.min(10, 4 + bossTier * 2);
    const escortSpacing = Math.min(130, (width - 180) / Math.max(1, escortCount - 1));
    const startX = width / 2 - ((escortCount - 1) * escortSpacing) / 2;
    const escortHp = Math.min(4, bossTier);

    for (let i = 0; i < escortCount; i++) {
      const isCmd = bossTier >= 2 && (i === 0 || i === escortCount - 1 || i % 3 === 0);
      this.createEnemy(
        isCmd ? 'commander' : 'hornet',
        startX + i * escortSpacing,
        226 + (i % 2) * 28,
        isCmd ? escortHp + 1 : escortHp,
        isCmd ? 320 : 200
      );
    }
  }

  private createEnemy(
    type: 'scout' | 'hornet' | 'commander' | 'boss',
    targetX: number,
    targetY: number,
    hp: number,
    points: number
  ): Enemy {
    this.enemyIdCounter += 1;
    const id = `w${this.wave}_e${this.enemyIdCounter}`;
    const container = this.add.container(targetX, -50).setDepth(10);
    container.setAlpha(this.getFellowAlpha());

    const textureMap: Record<Enemy['type'], string> = {
      commander: 'galaga_commander_v2',
      hornet: 'galaga_hornet_v2',
      scout: 'galaga_scout_v2',
      boss: 'galaga_boss_v2',
    };

    const sprite = this.add.sprite(0, 0, textureMap[type]).setOrigin(0.5);
    if (type === 'commander') sprite.setScale(0.95);
    if (type === 'hornet') sprite.setScale(0.92);
    if (type === 'scout') sprite.setScale(0.92);

    container.add(sprite);

    let hpBar: Phaser.GameObjects.Graphics | undefined;
    if (type === 'boss' || hp > 1) {
      hpBar = this.add.graphics();
      container.add(hpBar);
    }

    const minDive = Math.max(700, 2300 - (this.wave - 1) * 190);
    const maxDive = Math.max(1650, 6000 - (this.wave - 1) * 420);

    const enemy: Enemy = {
      id,
      type,
      x: targetX,
      y: -50,
      originX: targetX,
      originY: targetY,
      vx: 0,
      vy: 0,
      hp,
      maxHp: hp,
      state: 'entering',
      diveTimer:
        type === 'boss'
          ? Math.max(1200, 2400 - this.wave * 110)
          : this.nextRandRange(minDive, maxDive),
      diveAngle: 0,
      divePattern: this.nextRandRange(0, 1),
      container,
      sprite,
      hpBar,
      points,
    };

    this.drawEnemy(enemy);
    this.enemies.push(enemy);
    return enemy;
  }

  private drawEnemy(enemy: Enemy): void {
    if (enemy.type === 'commander') {
      enemy.sprite.setTint(enemy.hp < enemy.maxHp ? 0x67e8f9 : 0xffffff);
    } else if (enemy.hp < enemy.maxHp && enemy.type !== 'boss') {
      enemy.sprite.setTint(0xfef08a);
    }

    if (enemy.type === 'boss' && enemy.hpBar) {
      const g = enemy.hpBar;
      g.clear();
      const hpPct = Phaser.Math.Clamp(enemy.hp / enemy.maxHp, 0, 1);
      g.fillStyle(0x0f172a, 0.9);
      g.fillRoundedRect(-68, -62, 136, 10, 4);
      g.lineStyle(1.5, 0x38bdf8, 0.8);
      g.strokeRoundedRect(-68, -62, 136, 10, 4);
      g.fillStyle(hpPct > 0.35 ? 0x22c55e : 0xef4444, 1);
      g.fillRoundedRect(-66, -60, 132 * hpPct, 6, 3);
    } else if (enemy.hpBar && enemy.maxHp > 1) {
      const g = enemy.hpBar;
      g.clear();
      if (enemy.hp < enemy.maxHp) {
        const hpPct = Phaser.Math.Clamp(enemy.hp / enemy.maxHp, 0, 1);
        g.fillStyle(0x0f172a, 0.85);
        g.fillRect(-14, -24, 28, 4);
        g.fillStyle(hpPct > 0.5 ? 0x38bdf8 : 0xf97316, 1);
        g.fillRect(-13, -23, 26 * hpPct, 2);
      }
    }
  }

  private clearEnemies(): void {
    this.spawnTimers.forEach((t) => t.remove(false));
    this.spawnTimers = [];
    this.pendingSpawns = 0;
    this.enemies.forEach((e) => e.container.destroy());
    this.enemies = [];
    this.projectiles.forEach((p) => p.sprite.destroy());
    this.projectiles = [];
    this.powerups.forEach((p) => p.container.destroy());
    this.powerups = [];
    this.tractorBeamActive = false;
    this.tractorBeamGraphic.clear();
  }

  private firePlayerLaser(): void {
    if (this.isGameOver || this.isVictory || this.isPaused) return;
    const now = this.time.now;
    const cooldown = this.rapidFireTimer > 0 ? 110 : this.fireCooldownMs;

    if (now - this.lastFiredTime < cooldown) return;
    this.lastFiredTime = now;
    this.totalShots++;

    SoundSystem.getInstance().playGalagaLaser();
    if (this.isOnlineMatch) {
      multiplayerClient.sendAction('xg_shot', {
        x: Math.round(this.playerX),
        y: Math.round(this.playerY - 16),
        dual: this.hasDualFighter,
      });
    }

    if (this.hasDualFighter) {
      this.createLaser(this.playerX - 30, this.playerY - 14, -55);
      this.createLaser(this.playerX - 14, this.playerY - 17, 0);
      this.createLaser(this.playerX + 14, this.playerY - 17, 0);
      this.createLaser(this.playerX + 30, this.playerY - 14, 55);
    } else {
      // Twin golden-yellow energy bolts from flanking barrels (slight outward flare when rapid)
      const spreadVx = this.rapidFireTimer > 0 ? 75 : 0;
      this.createLaser(this.playerX - 11, this.playerY - 17, -spreadVx);
      this.createLaser(this.playerX + 11, this.playerY - 17, spreadVx);
    }
  }

  private releaseProjectileSprite(p: Projectile): void {
    p.sprite.setVisible(false).setActive(false);
    const pool = p.isPlayer ? this.playerLaserPool : this.enemyLaserPool;
    if (pool.length < 48) {
      pool.push(p.sprite);
    } else {
      p.sprite.destroy();
    }
  }

  private createLaser(x: number, y: number, vx: number = 0): void {
    const vy = -780;
    let sprite = this.playerLaserPool.pop();
    if (sprite && sprite.scene) {
      sprite.setPosition(x, y).setVisible(true).setActive(true);
    } else {
      sprite = this.add.sprite(x, y, 'galaga_laser_player').setDepth(12);
      sprite.setBlendMode(Phaser.BlendModes.ADD);
    }
    sprite.setRotation(Math.atan2(vy, vx) + Math.PI / 2);

    this.projectiles.push({
      x,
      y,
      vx,
      vy,
      isPlayer: true,
      sprite,
    });
  }

  private createAlienTorpedo(x: number, y: number, vx: number = 0, vy: number = 310): void {
    let sprite = this.enemyLaserPool.pop();
    if (sprite && sprite.scene) {
      sprite.setPosition(x, y).setVisible(true).setActive(true);
    } else {
      sprite = this.add.sprite(x, y, 'galaga_laser_enemy').setDepth(12);
      sprite.setBlendMode(Phaser.BlendModes.ADD);
    }
    sprite.setAlpha(this.getFellowAlpha());
    // Default galaga_laser_enemy points straight down (+PI/2)
    sprite.setRotation(Math.atan2(vy, vx) - Math.PI / 2);

    this.projectiles.push({
      x,
      y,
      vx,
      vy,
      isPlayer: false,
      sprite,
    });
  }

  private triggerSmartBomb(): void {
    if (this.smartBombs <= 0 || this.isGameOver || this.isVictory || this.isPaused) return;
    this.smartBombs--;
    this.bombText.setText(`EMP: ${'● '.repeat(Math.max(0, this.smartBombs)).trim()}`);
    if (this.smartBombs <= 0) {
      this.drawEmpButton(false);
      this.empButtonLabel.setColor('#94a3b8');
    }

    SoundSystem.getInstance().playGalagaExplosion(true);
    AchievementManager.recordStat('x_galaga', 'xg_emp', 1);
    if (this.isOnlineMatch) {
      multiplayerClient.sendAction('xg_bomb', {}, 'lanzó una Bomba EMP de escuadrón');
    }

    // Shockwave Screen Flash
    const flash = this.add
      .rectangle(this.scale.width / 2, this.scale.height / 2, this.scale.width, this.scale.height, 0xfef08a, 0.55)
      .setDepth(40);
    this.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 380,
      onComplete: () => flash.destroy(),
    });

    // Clear all alien projectiles
    this.projectiles
      .filter((p) => !p.isPlayer)
      .forEach((p) => {
        p.sprite.destroy();
        this.spawnExplosion(p.x, p.y, 0x4ade80, 6);
      });
    this.projectiles = this.projectiles.filter((p) => p.isPlayer);

    // Damage all enemies (snapshot array because hitEnemy mutates this.enemies)
    const snapshot = [...this.enemies];
    snapshot.forEach((e) => {
      this.hitEnemy(e, 5);
    });
  }

  private hitEnemy(enemy: Enemy, damage: number = 1, fromRemote: boolean = false): void {
    enemy.hp -= damage;
    if (!fromRemote) {
      this.totalHits++;
    }

    if (this.isOnlineMatch && !fromRemote) {
      multiplayerClient.sendAction('xg_kill', {
        enemyId: enemy.id,
        dmg: damage,
        killed: enemy.hp <= 0,
      });
    }

    if (enemy.hp <= 0) {
      if (!fromRemote) {
        AchievementManager.recordStat('x_galaga', 'xg_kills', 1);
        this.killsTotal += 1;
        this.playerScore += enemy.points;
        this.scoreText.setText(`PUNTAJE: ${this.playerScore.toString().padStart(6, '0')}`);
        if (this.playerScore > this.highScore) {
          this.highScore = this.playerScore;
          this.highScoreText.setText(`RÉCORD: ${this.highScore.toString().padStart(6, '0')}`);
        }
      }

      SoundSystem.getInstance().playGalagaExplosion(enemy.type === 'boss');

      const burstColor =
        enemy.type === 'hornet'
          ? 0x38bdf8
          : enemy.type === 'boss'
            ? 0xf59e0b
            : 0x4ade80;
      this.spawnExplosion(enemy.x, enemy.y, burstColor, enemy.type === 'boss' ? 32 : 14);

      if (this.nextRand() < 0.22 || enemy.type === 'commander') {
        this.spawnPowerUp(enemy.x, enemy.y);
      }

      enemy.container.destroy();
      this.enemies = this.enemies.filter((e) => e.id !== enemy.id);

      if (this.enemies.length === 0 && this.pendingSpawns <= 0) {
        this.onWaveCleared();
      }
    } else {
      this.drawEnemy(enemy);
      this.spawnExplosion(enemy.x, enemy.y, 0x38bdf8, 5);
      if (!fromRemote) {
        SoundSystem.getInstance().playGalagaLaser();
      }
    }
  }

  private spawnPowerUp(x: number, y: number): void {
    const roll = this.nextRand();
    let type: 'dual' | 'shield' | 'bomb' | 'rapid';
    if (roll < 0.04) {
      type = 'bomb';
    } else if (roll < 0.36) {
      type = 'dual';
    } else if (roll < 0.68) {
      type = 'shield';
    } else {
      type = 'rapid';
    }

    const container = this.add.container(x, y).setDepth(14);
    const g = this.add.graphics();

    const colors: Record<string, number> = {
      dual: 0x38bdf8,
      shield: 0x22c55e,
      bomb: 0xf97316,
      rapid: 0xfacc15,
    };
    const labels: Record<string, string> = {
      dual: '2X',
      shield: 'ESC',
      bomb: 'EMP',
      rapid: 'MAX',
    };

    const ringColor = colors[type] || 0xffffff;
    g.fillStyle(ringColor, 0.22);
    g.fillCircle(0, 0, 21);
    g.fillStyle(0x020617, 0.92);
    g.fillCircle(0, 0, 15);
    g.lineStyle(2.5, ringColor, 1);
    g.strokeCircle(0, 0, 15);

    const labelText = this.add
      .text(0, 0, labels[type] || 'P', {
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffffff',
        fontFamily: 'monospace',
      })
      .setOrigin(0.5);

    container.add([g, labelText]);

    this.powerups.push({
      type,
      x,
      y,
      vy: 125,
      container,
    });
  }

  private collectPowerUp(p: PowerUp): void {
    SoundSystem.getInstance().playGalagaPowerup();
    this.spawnExplosion(p.x, p.y, 0x38bdf8, 12);

    if (p.type === 'dual') {
      this.hasDualFighter = true;
      this.refreshPlayerVisuals();
      this.showBanner('⚡ CAZAS DOBLES ACTIVADOS ⚡', 1800);
    } else if (p.type === 'shield') {
      this.shieldHp = 3;
      this.refreshPlayerVisuals();
      this.showBanner('🛡️ ESCUDO DE ENERGÍA (3 IMPACTOS) 🛡️', 1800);
    } else if (p.type === 'bomb') {
      this.smartBombs = Math.min(5, this.smartBombs + 1);
      this.bombText.setText(`EMP: ${'● '.repeat(Math.max(0, this.smartBombs)).trim()}`);
      this.drawEmpButton(true);
      this.empButtonLabel.setColor('#ffffff');
      this.showBanner('💣 +1 BOMBA EMP OBTENIDA', 1800);
    } else if (p.type === 'rapid') {
      this.rapidFireTimer = 8000;
      this.showBanner('🔥 HIPER-RÁFAGA LÁSER ACTIVA 🔥', 1800);
    }

    p.container.destroy();
    this.powerups = this.powerups.filter((item) => item !== p);
  }

  private spawnExplosion(x: number, y: number, color: number, count: number = 16): void {
    this.particleFX.emitBurst(x, y, color, count, 210, 'star');
  }

  private onWaveCleared(): void {
    SoundSystem.getInstance().playRocketLaunch();
    AchievementManager.recordStat('x_galaga', 'xg_waves', 1);
    const accuracy = this.totalShots > 0 ? Math.round((this.totalHits / this.totalShots) * 100) : 100;

    this.showBanner(`★ FASE ${this.wave} COMPLETADA ★\nPrecisión de Fusión: ${accuracy}%`, 2500);

    TelemetryService.getInstance().logEvent('PLANET_COMPLETED', {
      game: 'X-Galaga 90s',
      wave: this.wave,
      accuracy,
      score: this.playerScore,
    });

    this.time.delayedCall(2700, () => {
      if (!this.isGameOver) {
        const nextWave = this.wave + 1;
        if (this.isOnlineMatch) {
          multiplayerClient.sendAction('xg_wave', { wave: nextWave }, `completó la Fase ${this.wave}`);
        }
        this.startWave(nextWave);
      }
    });
  }

  private damagePlayer(): void {
    if (this.invulnerableTimer > 0 || this.isGameOver) return;
    AchievementManager.resetErrorFreeStreak('x_galaga');

    triggerImpactJuice(this, 0.018, 220, { r: 239, g: 68, b: 68 });
    if (this.shieldHp > 0) {
      this.shieldHp--;
      SoundSystem.getInstance().playGalagaExplosion(false);
      this.refreshPlayerVisuals();
      this.spawnExplosion(this.playerX, this.playerY, 0x38bdf8, 12);
      return;
    }

    if (this.hasDualFighter) {
      this.hasDualFighter = false;
      this.invulnerableTimer = 1200;
      SoundSystem.getInstance().playGalagaExplosion(true);
      this.refreshPlayerVisuals();
      this.spawnExplosion(this.playerX, this.playerY, 0xef4444, 20);
      return;
    }

    this.playerLives--;
    this.livesText.setText(`NAVES: ${'▲ '.repeat(Math.max(0, this.playerLives)).trim()}`);
    SoundSystem.getInstance().playGalagaExplosion(true);
    this.spawnExplosion(this.playerX, this.playerY, 0xf97316, 30);

    if (this.playerLives <= 0) {
      this.triggerGameOver();
    } else {
      this.invulnerableTimer = 1800;
      this.playerX = this.scale.width / 2;
      this.showBanner('⚠ NAVE REGENERADA ⚠', 1400);
    }
  }

  private triggerGameOver(): void {
    this.isGameOver = true;
    this.playerContainer.setVisible(false);
    SoundSystem.getInstance().playDisintegrateSound();
    this.showBanner('GAME OVER\n¡Excelente sesión de entrenamiento visual!', 4000);

    if (this.isOnlineMatch) {
      multiplayerClient.finishRun({
        score: this.playerScore,
        kills: this.killsTotal,
        level: this.wave,
        hpPct: 0,
        eliminated: true,
        coopSuccess: false,
        statusLabel: 'Nave destruida',
      });
      return;
    }

    this.time.delayedCall(4100, () => {
      this.scene.start('XGalagaWelcomeScene');
    });
  }

  private togglePause(): void {
    if (this.isGameOver || this.isVictory) return;
    this.isPaused = !this.isPaused;
    if (this.isPaused) {
      this.bannerText.setText('⏸ PAUSA CLÍNICA\nPresiona [P] para Continuar');
      this.bannerText.setVisible(true);
    } else {
      this.bannerText.setVisible(false);
    }
  }

  update(time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    const { width, height } = this.scale;

    if (this.isPaused) return;

    if (!this.isGameOver && !this.isVictory) {
      AchievementManager.tickErrorFree('x_galaga', delta);
    }

    // 1. Update ParticleFX
    this.particleFX.update(dt);

    // 2. Update Multi-Colored Bokeh Starfield
    const twinkleStars = PerformanceManager.getProfile().tier !== 'LOW';
    for (let i = 0; i < this.bokehStars.length; i++) {
      const s = this.bokehStars[i];
      s.sprite.y += s.speed * dt;
      if (s.sprite.y > height + 24) {
        s.sprite.y = -24;
        s.sprite.x = Phaser.Math.Between(0, width);
      }
      if (twinkleStars) {
        s.twinklePhase += s.twinkleSpeed * dt;
        s.sprite.setAlpha(s.baseAlpha * (0.78 + 0.22 * Math.sin(s.twinklePhase)));
      }
    }

    // 3. Banner & Buff Timers
    if (this.bannerTimer > 0) {
      this.bannerTimer -= delta;
      if (this.bannerTimer <= 0) {
        this.bannerText.setVisible(false);
      }
    }
    if (this.rapidFireTimer > 0) {
      this.rapidFireTimer -= delta;
    }
    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer -= delta;
      this.playerContainer.setAlpha(Math.sin(time * 0.03) > 0 ? 1 : 0.35);
    } else {
      this.playerContainer.setAlpha(1);
    }

    // 4. Player Movement & Dynamic Banking Tilt + Thruster Flames
    if (!this.isGameOver) {
      if (this.cursors?.left.isDown || this.keyA?.isDown) {
        this.playerX -= this.playerSpeed * dt;
      }
      if (this.cursors?.right.isDown || this.keyD?.isDown) {
        this.playerX += this.playerSpeed * dt;
      }
      if (this.keySpace?.isDown) {
        this.firePlayerLaser();
      }

      this.playerX = Phaser.Math.Clamp(this.playerX, 38, width - 38);
      const dx = this.playerX - this.prevPlayerX;
      this.prevPlayerX = this.playerX;

      this.playerContainer.setPosition(this.playerX, this.playerY);
      this.playerContainer.setRotation(
        Phaser.Math.Linear(this.playerContainer.rotation, Phaser.Math.Clamp(dx * 0.015, -0.14, 0.14), dt * 12)
      );

      this.updatePlayerFlames(time);
    }

    // 5. Update Projectiles (pooled sprites + O(1) swapRemove)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.sprite.setPosition(p.x, p.y);

      if (p.y < -35 || p.y > height + 35 || p.x < -35 || p.x > width + 35) {
        this.releaseProjectileSprite(p);
        swapRemove(this.projectiles, i);
        continue;
      }

      if (p.isPlayer) {
        for (let eIdx = 0; eIdx < this.enemies.length; eIdx++) {
          const enemy = this.enemies[eIdx];
          const hitRadius = enemy.type === 'boss' ? 60 : 26;
          const dx = p.x - enemy.x;
          const dy = p.y - enemy.y;
          if (dx * dx + dy * dy < hitRadius * hitRadius) {
            this.releaseProjectileSprite(p);
            swapRemove(this.projectiles, i);
            this.hitEnemy(enemy, 1);
            break;
          }
        }
      } else {
        const playerRadius = this.hasDualFighter ? 22 : 12; // forgiving inner ship core
        const dx = p.x - this.playerX;
        const dy = p.y - this.playerY;
        if (dx * dx + dy * dy < playerRadius * playerRadius) {
          this.releaseProjectileSprite(p);
          swapRemove(this.projectiles, i);
          this.damagePlayer();
        }
      }
    }

    // 6. Update Power-ups
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const p = this.powerups[i];
      p.y += p.vy * dt;
      p.container.setPosition(p.x, p.y);
      p.container.setScale(1 + Math.sin(time * 0.008) * 0.06);

      if (p.y > height + 35) {
        p.container.destroy();
        swapRemove(this.powerups, i);
        continue;
      }

      const pdx = p.x - this.playerX;
      const pdy = p.y - this.playerY;
      if (pdx * pdx + pdy * pdy < 1681) {
        this.collectPowerUp(p);
      }
    }

    // 7. Update Enemies & Swooping Dives (timed for AI telemetry)
    const aiStartMs = performance.now();
    this.updateEnemies(dt, width, height);
    PerformanceMonitor.recordAiTime(performance.now() - aiStartMs);

    // 8. Co-op Wingmen sync & rendering
    if (this.isOnlineMatch) {
      this.updateCoopSquadron(dt, delta);
    }
  }

  private updateCoopSquadron(dt: number, deltaMs: number): void {
    if (!this.isGameOver) {
      this.mpPosAccum += deltaMs;
      if (this.mpPosAccum >= 66) {
        this.mpPosAccum = 0;
        multiplayerClient.sendAction('xg_pos', {
          x: Math.round(this.playerX),
          y: Math.round(this.playerY),
          dual: this.hasDualFighter,
          alive: !this.isGameOver && this.playerLives > 0,
        });
      }

      this.mpTelAccum += deltaMs;
      if (this.mpTelAccum >= 380) {
        this.mpTelAccum = 0;
        multiplayerClient.sendTelemetry({
          score: this.playerScore,
          kills: this.killsTotal,
          level: this.wave,
          hpPct: Math.round((Math.max(0, this.playerLives) / 3) * 100),
          statusLabel: `Fase ${this.wave} · ${this.playerScore.toLocaleString()} pts`,
        });
      }
    }

    if (!this.wingmanGraphics) return;
    const g = this.wingmanGraphics;
    g.clear();

    for (let i = this.remoteShots.length - 1; i >= 0; i--) {
      const s = this.remoteShots[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.y < -24) {
        swapRemove(this.remoteShots, i);
        continue;
      }
      g.fillStyle(s.color, 0.72);
      g.fillRect(s.x - 1.5, s.y - 8, 3, 14);
    }

    this.remoteWingmen.forEach((wm) => {
      wm.x = Phaser.Math.Linear(wm.x, wm.targetX, Math.min(1, dt * 15));
      if (!wm.alive) {
        wm.labelObj?.setVisible(false);
        return;
      }
      wm.labelObj?.setVisible(true);
      wm.labelObj?.setPosition(wm.x, wm.y + 26);

      const col = Phaser.Display.Color.HexStringToColor(wm.colorHex || '#38bdf8').color;
      const drawJet = (jx: number, jy: number, sc: number) => {
        g.fillStyle(col, 0.25);
        g.fillCircle(jx, jy, 24 * sc);
        g.lineStyle(2, col, 0.85);
        g.fillStyle(0x0f172a, 0.75);
        g.beginPath();
        g.moveTo(jx, jy - 18 * sc);
        g.lineTo(jx + 16 * sc, jy + 12 * sc);
        g.lineTo(jx + 4 * sc, jy + 6 * sc);
        g.lineTo(jx - 4 * sc, jy + 6 * sc);
        g.lineTo(jx - 16 * sc, jy + 12 * sc);
        g.closePath();
        g.fillPath();
        g.strokePath();
      };
      if (wm.dual) {
        drawJet(wm.x - 18, wm.y + 3, 0.78);
        drawJet(wm.x + 18, wm.y + 3, 0.78);
      } else {
        drawJet(wm.x, wm.y, 0.9);
      }
    });
  }

  private updateEnemies(dt: number, width: number, height: number): void {
    const scale = this.getDifficultyScale();
    const wobbleSpeed = 0.002 + Math.min(0.0028, (this.wave - 1) * 0.00035);
    const wobbleAmp = 26 + Math.min(26, (this.wave - 1) * 3);
    const formationWobble = Math.sin(this.time.now * wobbleSpeed) * wobbleAmp;
    const torpedoSpeed = 310 + Math.min(210, (this.wave - 1) * 24);
    const midDiveFireProb = 0.009 + Math.min(0.022, (this.wave - 1) * 0.0028);
    const formationFireProb = this.wave >= 2 ? Math.min(0.0045, (this.wave - 1) * 0.0006) : 0;

    for (const enemy of [...this.enemies]) {
      if (enemy.state === 'entering') {
        enemy.x = Phaser.Math.Linear(enemy.x, enemy.originX, dt * 3.5);
        enemy.y = Phaser.Math.Linear(enemy.y, enemy.originY, dt * 3.5);
        if (Math.abs(enemy.y - enemy.originY) < 5) {
          enemy.state = 'formation';
        }
      } else if (enemy.state === 'formation') {
        if (enemy.type === 'boss') {
          const bossTier = Math.max(1, Math.floor(this.wave / 4));
          const sweepSpeed = 0.0012 + bossTier * 0.00035;
          enemy.x = width / 2 + Math.sin(this.time.now * sweepSpeed) * (width * 0.28);
          enemy.y = enemy.originY + Math.cos(this.time.now * sweepSpeed * 2) * 14;

          enemy.diveTimer -= dt * 1000;
          if (enemy.diveTimer <= 0) {
            enemy.diveTimer = Math.max(950, 2200 - bossTier * 260);
            const fanCount = Math.min(7, 3 + bossTier * 2);
            const baseAngle = Math.atan2(this.playerY - enemy.y, this.playerX - enemy.x);
            const spreadStep = 0.2;
            const half = (fanCount - 1) / 2;
            for (let b = 0; b < fanCount; b++) {
              const ang = baseAngle + (b - half) * spreadStep;
              this.createAlienTorpedo(
                enemy.x,
                enemy.y + 38,
                Math.cos(ang) * torpedoSpeed,
                Math.sin(ang) * torpedoSpeed
              );
            }
          }
        } else {
          enemy.x = enemy.originX + formationWobble;
          enemy.y = enemy.originY;

          // Formation ships start taking occasional potshots from Wave 2+
          if (formationFireProb > 0 && Math.random() < formationFireProb * dt * 60) {
            const aimAngle = Math.atan2(this.playerY - enemy.y, this.playerX - enemy.x);
            this.createAlienTorpedo(
              enemy.x,
              enemy.y + 14,
              Math.cos(aimAngle) * torpedoSpeed * 0.9,
              Math.sin(aimAngle) * torpedoSpeed * 0.9
            );
          }

          enemy.diveTimer -= dt * 1000;
          if (enemy.diveTimer <= 0 && !this.isChallengingStage) {
            enemy.state = 'diving';
            enemy.diveAngle = Math.atan2(this.playerY - enemy.y, this.playerX - enemy.x);
            SoundSystem.getInstance().playGalagaDive();

            const diveFireChance = Math.min(0.95, 0.65 + (this.wave - 1) * 0.06);
            if (Math.random() < diveFireChance) {
              const aimAngle = Math.atan2(this.playerY - enemy.y, this.playerX - enemy.x);
              if (enemy.type === 'commander' && this.wave >= 5) {
                [-0.18, 0.18].forEach((offset) => {
                  this.createAlienTorpedo(
                    enemy.x,
                    enemy.y + 14,
                    Math.cos(aimAngle + offset) * torpedoSpeed,
                    Math.sin(aimAngle + offset) * torpedoSpeed
                  );
                });
              } else {
                this.createAlienTorpedo(
                  enemy.x,
                  enemy.y + 14,
                  Math.cos(aimAngle) * torpedoSpeed,
                  Math.sin(aimAngle) * torpedoSpeed
                );
              }
            }
          }
        }
      } else if (enemy.state === 'diving') {
        if (enemy.divePattern === 0) {
          enemy.y += 235 * scale * dt;
          enemy.x += Math.sin(enemy.y * 0.02) * 165 * scale * dt;
        } else if (enemy.divePattern === 1) {
          enemy.x += Math.cos(enemy.diveAngle) * 250 * scale * dt;
          enemy.y += Math.sin(enemy.diveAngle) * 250 * scale * dt + 85 * scale * dt;
        } else {
          enemy.x += (enemy.originX < width / 2 ? 290 : -290) * scale * dt;
          enemy.y += Math.sin(enemy.x * 0.03) * 135 * scale * dt;
        }

        // Mid-dive plasma burst scaling with wave
        if (!this.isChallengingStage && Math.random() < midDiveFireProb) {
          const spread = Phaser.Math.FloatBetween(-0.28, 0.28);
          const angle = Math.PI / 2 + spread;
          this.createAlienTorpedo(
            enemy.x,
            enemy.y + 12,
            Math.cos(angle) * torpedoSpeed,
            Math.sin(angle) * torpedoSpeed
          );
        }

        if (enemy.y > height + 40 || enemy.x < -60 || enemy.x > width + 60) {
          if (this.isChallengingStage) {
            enemy.container.destroy();
            this.enemies = this.enemies.filter((e) => e.id !== enemy.id);
            if (this.enemies.length === 0 && this.pendingSpawns <= 0) {
              this.onWaveCleared();
            }
            continue;
          } else {
            enemy.y = -35;
            enemy.x = enemy.originX;
            enemy.state = 'entering';
            const minDive = Math.max(900, 3000 - (this.wave - 1) * 220);
            const maxDive = Math.max(2000, 7000 - (this.wave - 1) * 450);
            enemy.diveTimer = Phaser.Math.Between(minDive, maxDive);
          }
        }

        if (Phaser.Math.Distance.Between(enemy.x, enemy.y, this.playerX, this.playerY) < 24) {
          this.hitEnemy(enemy, 5);
          this.damagePlayer();
          continue;
        }
      }

      enemy.container.setPosition(enemy.x, enemy.y);
    }
  }

  shutdown(): void {
    if (this.mpRelayUnsub) {
      this.mpRelayUnsub();
      this.mpRelayUnsub = undefined;
    }
    this.remoteWingmen.forEach((wm) => wm.labelObj?.destroy());
    this.remoteWingmen.clear();
    if (this.wingmanGraphics) {
      this.wingmanGraphics.destroy();
      this.wingmanGraphics = undefined;
    }
    if (this.unsubscribeSettings) {
      this.unsubscribeSettings();
      this.unsubscribeSettings = undefined;
    }
    this.clearEnemies();
    this.bokehStars.forEach((s) => s.sprite.destroy());
    this.bokehStars = [];
  }
}
