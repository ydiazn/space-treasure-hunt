import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SoundSystem } from '../systems/SoundSystem';
import { TutorialModeManager } from '../systems/TutorialModeManager';
import { AchievementManager } from '../systems/AchievementManager';
import { TelemetryService } from '../telemetry/TelemetryService';
import { multiplayerClient } from '../../services/multiplayerClient';
import { isMobilePerfDevice } from '../config/mobilePerf';
import { PerformanceManager } from '../performance/PerformanceManager';
import { DirtyHudTracker, swapRemove } from '../performance/GamePerfUtils';
import {
  PARKOUR_COURSES,
  PARKOUR_RECORDS,
  PARKOUR_SESSION,
  ParkourCourseDef,
  ParkourHazard,
  ParkourMedal,
  ParkourPlatform,
  formatParkourTime,
  recordParkourRun,
} from './parkourData';
import {
  drawCyberParkourRunner,
  drawParkourBackdrop,
  drawParkourGem,
  drawParkourHazard,
  drawParkourRooftop,
} from './parkourRenderer';

interface RuntimePlatform extends ParkourPlatform {
  currX: number;
  currY: number;
  dx: number;
  dy: number;
}

interface RuntimeRing {
  x: number;
  y: number;
  kind: 'dash_ring' | 'gem';
  collected: boolean;
  cooldown: number;
}

interface ParkourParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: number;
  alpha: number;
  life: number;
  maxLife: number;
}

interface AfterimageGhost {
  x: number;
  y: number;
  h: number;
  facing: 1 | -1;
  alpha: number;
  color: number;
}

interface ScarfNode {
  x: number;
  y: number;
}

const GRAVITY = 1580;
const STAND_H = 52;
const SLIDE_H = 24;
const PLAYER_HALF_W = 12;

export class ParkourScene extends Phaser.Scene {
  private course!: ParkourCourseDef;
  private platforms: RuntimePlatform[] = [];
  private hazards: ParkourHazard[] = [];
  private rings: RuntimeRing[] = [];
  private particles: ParkourParticle[] = [];
  private ghosts: AfterimageGhost[] = [];
  private scarf: ScarfNode[] = [];

  // Graphics layers
  private bgGraphics!: Phaser.GameObjects.Graphics;
  private worldGraphics!: Phaser.GameObjects.Graphics;
  private playerGraphics!: Phaser.GameObjects.Graphics;

  // Player physics & parkour state
  private px = 110;
  private py = 490;
  private vx = 0;
  private vy = 0;
  private facing: 1 | -1 = 1;
  private grounded = false;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private doubleJumpsLeft = 1;
  private dashAvailable = true;
  private dashTimer = 0;
  private dashCooldown = 0;
  private slideTimer = 0;
  private isCrouching = false;
  private wallSliding: -1 | 0 | 1 = 0;
  private wallJumpLockTimer = 0;
  private turboTimer = 0;
  private spinAngle = 0;
  private runPhase = 0;
  private invulnTimer = 0;
  private ghostTimer = 0;
  private dustTimer = 0;

  // Run progress state
  private elapsedMs = 0;
  private worldTime = 0;
  private flow = 1.0;
  private flowTimer = 0;
  private falls = 0;
  private gemsCollected = 0;
  private totalGems = 0;
  private activeCheckpointIdx = -1;
  private respawnX = 110;
  private respawnY = 490;
  private isPaused = false;
  private isFinished = false;

  // Controls
  private keys!: {
    a: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    w: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    e: Phaser.Input.Keyboard.Key;
    r: Phaser.Input.Keyboard.Key;
    p: Phaser.Input.Keyboard.Key;
    esc: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    shift: Phaser.Input.Keyboard.Key;
    enter: Phaser.Input.Keyboard.Key;
  };
  private jumpWasDown = false;
  private dashWasDown = false;
  private slideWasDown = false;

  // HUD Objects (scrollFactor 0)
  private timerText!: Phaser.GameObjects.Text;
  private gemsText!: Phaser.GameObjects.Text;
  private flowText!: Phaser.GameObjects.Text;
  private dashText!: Phaser.GameObjects.Text;
  private progressBarGraphics!: Phaser.GameObjects.Graphics;
  private progressBarX = 0;
  private progressBarY = 0;
  private progressPctText!: Phaser.GameObjects.Text;
  private pauseElements: Phaser.GameObjects.GameObject[] = [];
  private victoryElements: Phaser.GameObjects.GameObject[] = [];
  private victoryShownAt = 0;
  private contrastHandler?: () => void;
  private hudTracker = new DirtyHudTracker();
  private lastProgressFillW = -1;
  private staticFrameRendered = false;
  private isOnlineMatch = false;
  private mpPosAccum = 0;
  private mpTelAccum = 0;
  private mpRelayUnsub?: () => void;
  private remoteRunners = new Map<
    string,
    {
      name: string;
      colorHex: string;
      x: number;
      targetX: number;
      y: number;
      targetY: number;
      facing: 1 | -1;
      crouch: boolean;
      dash: boolean;
      labelObj?: Phaser.GameObjects.Text;
    }
  >();

  constructor() {
    super({ key: 'ParkourScene' });
  }

  create(): void {
    this.isOnlineMatch = multiplayerClient.isInActiveMatch('neon_parkour');
    this.mpPosAccum = 0;
    this.mpTelAccum = 0;
    this.remoteRunners.clear();
    if (this.isOnlineMatch) {
      const seedCourse =
        PARKOUR_COURSES[Math.abs(multiplayerClient.getRoomSeed()) % Math.min(3, PARKOUR_COURSES.length)];
      if (seedCourse) {
        PARKOUR_SESSION.courseId = seedCourse.id;
      }
    }

    this.course =
      PARKOUR_COURSES.find((c) => c.id === PARKOUR_SESSION.courseId) ?? PARKOUR_COURSES[0];

    // Reset state
    this.elapsedMs = 0;
    this.worldTime = 0;
    this.flow = 1.0;
    this.flowTimer = 0;
    this.falls = 0;
    this.gemsCollected = 0;
    this.activeCheckpointIdx = -1;
    this.respawnX = this.course.spawn.x;
    this.respawnY = this.course.spawn.y;
    this.isPaused = false;
    this.isFinished = false;
    this.pauseElements = [];
    this.victoryElements = [];
    this.victoryShownAt = 0;
    this.particles = [];
    this.ghosts = [];
    this.dustTimer = 0;
    this.hudTracker.reset();
    this.lastProgressFillW = -1;
    this.staticFrameRendered = false;

    this.platforms = this.course.platforms.map((p) => ({
      ...p,
      currX: p.x,
      currY: p.y,
      dx: 0,
      dy: 0,
    }));
    this.hazards = this.course.hazards.map((h) => ({ ...h }));
    this.rings = this.course.rings.map((r) => ({
      ...r,
      collected: false,
      cooldown: 0,
    }));
    this.totalGems = this.rings.filter((r) => r.kind === 'gem').length;

    // Camera setup
    this.cameras.main.setBounds(0, 0, this.course.worldWidth, this.course.worldHeight);
    this.cameras.main.scrollX = 0;
    this.cameras.main.scrollY = Math.max(0, this.course.spawn.y - 420);

    // Graphics layers
    this.bgGraphics = this.add.graphics().setScrollFactor(0).setDepth(0);
    this.worldGraphics = this.add.graphics().setDepth(2);
    this.playerGraphics = this.add.graphics().setDepth(4);

    this.spawnAtCheckpoint(true);
    this.bindInputs();
    this.buildHUD();

    TelemetryService.getInstance().logEvent('SESSION_STARTED', {
      game: 'NeonParkour',
      course: this.course.id,
    });

    if (this.isOnlineMatch) {
      this.mpRelayUnsub = multiplayerClient.onActionRelay((relay) => {
        const myId = multiplayerClient.getSnapshot().clientId;
        if (!myId || relay.playerId === myId) return;
        if (relay.kind === 'np_pos') {
          const p = relay.payload;
          const x = Number(p.x ?? this.course.spawn.x);
          const y = Number(p.y ?? this.course.spawn.y);
          const facing = Number(p.f ?? 1) >= 0 ? 1 : -1;
          const crouch = Boolean(p.c);
          const dash = Boolean(p.da);
          let r = this.remoteRunners.get(relay.playerId);
          if (!r) {
            const labelObj = this.add
              .text(x, y - 68, relay.playerName.slice(0, 11), {
                fontSize: '10px',
                fontStyle: 'bold',
                fontFamily: 'monospace',
                color: relay.playerColor || '#38bdf8',
                backgroundColor: '#020617cc',
                padding: { x: 4, y: 2 },
              })
              .setOrigin(0.5)
              .setDepth(5);
            r = {
              name: relay.playerName,
              colorHex: relay.playerColor || '#38bdf8',
              x,
              targetX: x,
              y,
              targetY: y,
              facing,
              crouch,
              dash,
              labelObj,
            };
            this.remoteRunners.set(relay.playerId, r);
          } else {
            r.targetX = x;
            r.targetY = y;
            r.facing = facing;
            r.crouch = crouch;
            r.dash = dash;
          }
        }
      });
    } else {
      TutorialModeManager.attachFirstLevelOverlay(this, {
        gameId: 'neon_parkour',
        isFirstLevel: this.course.index === 0,
        onPauseChange: (paused) => {
          this.isPaused = paused;
        },
      });
    }

    this.contrastHandler = () => {
      // Dynamic re-render occurs naturally on update
    };
    window.addEventListener('clinical-settings-changed', this.contrastHandler);
    this.events.once('shutdown', () => {
      if (this.contrastHandler) {
        window.removeEventListener('clinical-settings-changed', this.contrastHandler);
      }
      this.mpRelayUnsub?.();
      this.mpRelayUnsub = undefined;
      this.remoteRunners.forEach((r) => r.labelObj?.destroy());
      this.remoteRunners.clear();
    });
  }

  private bindInputs(): void {
    const kb = this.input.keyboard!;
    this.keys = {
      a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      s: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      e: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E),
      r: kb.addKey(Phaser.Input.Keyboard.KeyCodes.R),
      p: kb.addKey(Phaser.Input.Keyboard.KeyCodes.P),
      esc: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
      left: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      right: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
      up: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
      down: kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
      space: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      shift: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
      enter: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER),
    };
    this.jumpWasDown = false;
    this.dashWasDown = false;
    this.slideWasDown = false;
  }

  private getChannelColors() {
    const ambIsLeft = GameConfig.clinical.amblyopicEye === 'LEFT';
    const fellowAlpha = Math.max(0.24, GameConfig.clinical.fellowEyeContrast / 100);
    return {
      runnerColor: ambIsLeft ? 0x38bdf8 : 0xfb923c,
      scarfColor: ambIsLeft ? 0xfbbf24 : 0x38bdf8,
      gemColor: 0x38bdf8,
      fellowAlpha,
    };
  }

  private buildHUD(): void {
    const { width } = this.scale;
    const hudG = this.add.graphics().setScrollFactor(0).setDepth(20);

    // 1. Sleek Rounded Top HUD Capsule
    hudG.fillStyle(0x050b1a, 0.88);
    hudG.fillRoundedRect(14, 8, width - 28, 52, 12);
    hudG.lineStyle(2, this.course.accentColor, 0.85);
    hudG.strokeRoundedRect(14, 8, width - 28, 52, 12);

    // Mini glowing runner emblem (top-left)
    const rx = 36;
    const ry = 38;
    hudG.fillStyle(0x38bdf8, 0.95);
    hudG.fillCircle(rx + 6, ry - 16, 4.5);
    hudG.lineStyle(2.8, 0x38bdf8, 0.95);
    hudG.beginPath();
    hudG.moveTo(rx + 4, ry - 12);
    hudG.lineTo(rx - 2, ry - 1);
    hudG.lineTo(rx - 10, ry + 7);
    hudG.moveTo(rx - 2, ry - 1);
    hudG.lineTo(rx + 8, ry + 8);
    hudG.moveTo(rx + 2, ry - 10);
    hudG.lineTo(rx + 12, ry - 6);
    hudG.strokePath();

    // Course Name & Crown Record
    this.add
      .text(58, 22, `${this.course.index + 1}. ${this.course.name.toUpperCase()}`, {
        fontSize: '13.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: this.course.accentHex,
      })
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(21);

    const rec = PARKOUR_RECORDS[this.course.id];
    const recLabel =
      rec.bestTimeMs !== null
        ? `♛ RÉCORD: ${formatParkourTime(rec.bestTimeMs)}`
        : `♛ META ORO: ${formatParkourTime(this.course.goldTimeMs)}`;
    this.add
      .text(58, 42, recLabel, {
        fontSize: '10.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#cbd5e1',
      })
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(21);

    // Center Rounded Progress Capsule + Timer
    this.progressBarX = width / 2 - 156;
    this.progressBarY = 17;
    this.progressBarGraphics = this.add.graphics().setScrollFactor(0).setDepth(22);

    this.progressPctText = this.add
      .text(width / 2 + 86, 22, '0%', {
        fontSize: '12px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      })
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(22);

    this.timerText = this.add
      .text(width / 2 - 41, 43, '00:00.00', {
        fontSize: '15px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#fde047',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(22);

    // Drawn Glowing Gem Icon + Counter + Flow + Dash Status (Right)
    const gx = width - 332;
    const gy = 22;
    hudG.fillStyle(0x38bdf8, 0.95);
    hudG.fillTriangle(gx, gy - 8, gx + 7, gy, gx - 7, gy);
    hudG.fillTriangle(gx, gy + 8, gx + 7, gy, gx - 7, gy);
    hudG.lineStyle(1.3, 0xffffff, 0.95);
    hudG.beginPath();
    hudG.moveTo(gx, gy - 8);
    hudG.lineTo(gx + 7, gy);
    hudG.lineTo(gx, gy + 8);
    hudG.lineTo(gx - 7, gy);
    hudG.closePath();
    hudG.strokePath();

    this.gemsText = this.add
      .text(width - 318, 22, `0/${this.totalGems}`, {
        fontSize: '13px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      })
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(22);

    this.flowText = this.add
      .text(width - 238, 22, 'FLOW x1.0', {
        fontSize: '12.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#c084fc',
      })
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(22);

    this.dashText = this.add
      .text(width - 338, 43, '⚡ DASH LISTO', {
        fontSize: '11px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#34d399',
      })
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(22);

    // Rounded Pause Button
    const pbX = width - 126;
    const pbY = 17;
    const pbW = 100;
    const pbH = 34;
    const pauseBgG = this.add.graphics().setScrollFactor(0).setDepth(21);
    const drawPauseBtn = (hover: boolean) => {
      pauseBgG.clear();
      pauseBgG.fillStyle(hover ? 0x26354f : 0x17253e, 0.96);
      pauseBgG.fillRoundedRect(pbX, pbY, pbW, pbH, 8);
      pauseBgG.lineStyle(1.5, hover ? 0x38bdf8 : 0x94a3b8, 0.9);
      pauseBgG.strokeRoundedRect(pbX, pbY, pbW, pbH, 8);
      // Pause bars ||
      pauseBgG.fillStyle(0xf8fafc, 0.95);
      pauseBgG.fillRoundedRect(pbX + 11, pbY + 10, 3.5, 14, 1.5);
      pauseBgG.fillRoundedRect(pbX + 17, pbY + 10, 3.5, 14, 1.5);
    };
    drawPauseBtn(false);

    const pauseHit = this.add
      .rectangle(pbX + pbW / 2, pbY + pbH / 2, pbW, pbH, 0x000000, 0.001)
      .setInteractive({ useHandCursor: true })
      .setScrollFactor(0)
      .setDepth(23);
    this.add
      .text(pbX + 61, pbY + pbH / 2, 'PAUSA [P]', {
        fontSize: '10.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(22);

    pauseHit.on('pointerover', () => drawPauseBtn(true));
    pauseHit.on('pointerout', () => drawPauseBtn(false));
    pauseHit.on('pointerdown', () => this.togglePause());

    // 2. Bottom Controls Capsule with Keycap Badges
    const barW = 860;
    const barH = 36;
    const barX = width / 2 - barW / 2;
    const barY = 620;
    hudG.fillStyle(0x050b1a, 0.86);
    hudG.fillRoundedRect(barX, barY, barW, barH, 10);
    hudG.lineStyle(1.4, 0x38bdf8, 0.45);
    hudG.strokeRoundedRect(barX, barY, barW, barH, 10);

    const addKeyBadge = (
      x: number,
      keyLabel: string,
      actionLabel: string,
      wKey: number,
      borderCol: number,
      fillCol: number,
      keyColor: string
    ) => {
      hudG.fillStyle(fillCol, 0.95);
      hudG.fillRoundedRect(x, barY + 6, wKey, 24, 5);
      hudG.lineStyle(1.4, borderCol, 0.9);
      hudG.strokeRoundedRect(x, barY + 6, wKey, 24, 5);
      this.add
        .text(x + wKey / 2, barY + 18, keyLabel, {
          fontSize: '10.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: keyColor,
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(21);
      this.add
        .text(x + wKey + 8, barY + 18, actionLabel, {
          fontSize: '11px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#e2e8f0',
        })
        .setOrigin(0, 0.5)
        .setScrollFactor(0)
        .setDepth(21);
    };

    // [A] [D] Mover
    hudG.fillStyle(0x0f172a, 0.95);
    hudG.fillRoundedRect(barX + 22, barY + 6, 26, 24, 5);
    hudG.fillRoundedRect(barX + 52, barY + 6, 26, 24, 5);
    hudG.lineStyle(1.4, 0x94a3b8, 0.85);
    hudG.strokeRoundedRect(barX + 22, barY + 6, 26, 24, 5);
    hudG.strokeRoundedRect(barX + 52, barY + 6, 26, 24, 5);
    this.add
      .text(barX + 35, barY + 18, 'A', {
        fontSize: '11px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(21);
    this.add
      .text(barX + 65, barY + 18, 'D', {
        fontSize: '11px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(21);
    this.add
      .text(barX + 86, barY + 18, 'Mover', {
        fontSize: '11px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#e2e8f0',
      })
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(21);

    addKeyBadge(barX + 162, 'W / ESP', 'Saltar', 68, 0x94a3b8, 0x0f172a, '#f8fafc');
    addKeyBadge(barX + 306, '⚡ SHIFT', 'Dash / Impulso', 74, 0x38bdf8, 0x082f49, '#38bdf8');
    addKeyBadge(barX + 506, 'S / ▼', 'Deslizamiento', 62, 0xfbbf24, 0x1e293b, '#fde047');
    addKeyBadge(barX + 700, 'R', 'Checkpoint', 30, 0x64748b, 0x0f172a, '#cbd5e1');
  }

  private spawnAtCheckpoint(initial: boolean): void {
    this.px = this.respawnX;
    this.py = this.respawnY;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.grounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.doubleJumpsLeft = 1;
    this.dashAvailable = true;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.slideTimer = 0;
    this.isCrouching = false;
    this.wallSliding = 0;
    this.wallJumpLockTimer = 0;
    this.turboTimer = 0;
    this.spinAngle = 0;
    this.invulnTimer = initial ? 0 : 0.45;
    this.scarf = Array.from({ length: 6 }, (_, i) => ({
      x: this.px - i * 6,
      y: this.py - 38,
    }));
  }

  update(_time: number, rawDelta: number): void {
    if (Phaser.Input.Keyboard.JustDown(this.keys.p) || Phaser.Input.Keyboard.JustDown(this.keys.esc)) {
      if (!this.isFinished) {
        this.togglePause();
      }
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.r) && !this.isPaused && !this.isFinished) {
      this.handleRespawn('Checkpoint');
    }

    if (this.isFinished) {
      if (this.victoryElements.length > 0 && this.time.now - this.victoryShownAt > 350) {
        if (
          Phaser.Input.Keyboard.JustDown(this.keys.enter) ||
          Phaser.Input.Keyboard.JustDown(this.keys.space)
        ) {
          const nextCourse = PARKOUR_COURSES.find((c) => c.index === this.course.index + 1);
          if (nextCourse) {
            PARKOUR_SESSION.courseId = nextCourse.id;
          }
          SoundSystem.getInstance().playButtonClick();
          this.scene.restart();
          return;
        }
        if (Phaser.Input.Keyboard.JustDown(this.keys.r)) {
          SoundSystem.getInstance().playButtonClick();
          this.scene.restart();
          return;
        }
        if (Phaser.Input.Keyboard.JustDown(this.keys.esc)) {
          SoundSystem.getInstance().playButtonClick();
          this.scene.start('ParkourWelcomeScene');
          return;
        }
      }
      if (!this.staticFrameRendered) {
        this.renderScene();
        this.staticFrameRendered = true;
      }
      return;
    }

    if (this.isPaused) {
      if (!this.staticFrameRendered) {
        this.renderScene();
        this.staticFrameRendered = true;
      }
      return;
    }
    this.staticFrameRendered = false;

    const dt = Math.min(rawDelta, 34) * 0.001;
    const stepMs = rawDelta > 34 ? 34 : rawDelta;
    this.elapsedMs += stepMs;
    this.worldTime += dt;
    AchievementManager.tickErrorFree('neon_parkour', stepMs);

    this.updatePlatforms(dt);
    this.updatePlayer(dt);
    this.updateRingsAndHazards(dt);
    this.updateParticles(dt);
    this.updateCamera(dt);
    this.updateHUD();

    if (this.isOnlineMatch) {
      const pct = Math.min(
        99,
        Math.max(0, Math.round(((this.px - this.course.spawn.x) / (this.course.finish.x - this.course.spawn.x)) * 100))
      );
      this.mpPosAccum += dt;
      this.mpTelAccum += dt;
      if (this.mpPosAccum >= 0.055) {
        this.mpPosAccum = 0;
        multiplayerClient.sendAction('np_pos', {
          x: Math.round(this.px),
          y: Math.round(this.py),
          f: this.facing,
          c: this.isCrouching ? 1 : 0,
          da: this.dashTimer > 0 ? 1 : 0,
          p: pct,
        });
      }
      if (this.mpTelAccum >= 0.35) {
        this.mpTelAccum = 0;
        multiplayerClient.sendTelemetry({
          score: Math.round(pct * 15 + this.gemsCollected * 100),
          progressPct: pct,
          level: this.course.index + 1,
          statusLabel: `${pct}% • ${formatParkourTime(this.elapsedMs)}`,
        });
      }
      this.remoteRunners.forEach((r) => {
        r.x += (r.targetX - r.x) * Math.min(1, dt * 14);
        r.y += (r.targetY - r.y) * Math.min(1, dt * 14);
      });
    }

    this.renderScene();
  }

  private updatePlatforms(dt: number): void {
    for (const p of this.platforms) {
      const prevX = p.currX;
      const prevY = p.currY;
      if (p.kind === 'moving' && p.moveRange && p.moveSpeed) {
        const offset = Math.sin(this.worldTime * p.moveSpeed + (p.phase ?? 0)) * p.moveRange;
        if (p.moveAxis === 'x') {
          p.currX = p.x + offset;
        } else {
          p.currY = p.y + offset;
        }
      }
      p.dx = p.currX - prevX;
      p.dy = p.currY - prevY;
      if (dt <= 0) {
        p.dx = 0;
        p.dy = 0;
      }
    }
  }

  private isStandingBlocked(x: number, y: number): boolean {
    const left = x - PLAYER_HALF_W + 2;
    const right = x + PLAYER_HALF_W - 2;
    const standTop = y - STAND_H;
    const headZoneBottom = y - SLIDE_H - 2;

    for (const h of this.hazards) {
      if (h.kind !== 'ceiling_duct') continue;
      if (right > h.x && left < h.x + h.w && headZoneBottom > h.y && standTop < h.y + h.h) {
        return true;
      }
    }
    for (const p of this.platforms) {
      if (
        right > p.currX &&
        left < p.currX + p.w &&
        headZoneBottom > p.currY &&
        standTop < p.currY + p.h
      ) {
        return true;
      }
    }
    return false;
  }

  private updatePlayer(dt: number): void {
    const leftHeld = this.keys.a.isDown || this.keys.left.isDown;
    const rightHeld = this.keys.d.isDown || this.keys.right.isDown;
    const jumpDown = this.keys.w.isDown || this.keys.up.isDown || this.keys.space.isDown;
    const slideDown = this.keys.s.isDown || this.keys.down.isDown;
    const dashDown = this.keys.shift.isDown || this.keys.e.isDown;

    const jumpJustPressed = jumpDown && !this.jumpWasDown;
    const dashJustPressed = dashDown && !this.dashWasDown;
    const slideJustPressed = slideDown && !this.slideWasDown;

    this.jumpWasDown = jumpDown;
    this.dashWasDown = dashDown;
    this.slideWasDown = slideDown;

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.wallJumpLockTimer > 0) this.wallJumpLockTimer = Math.max(0, this.wallJumpLockTimer - dt);
    if (this.turboTimer > 0) this.turboTimer = Math.max(0, this.turboTimer - dt);
    if (this.flowTimer > 0) {
      this.flowTimer -= dt;
      if (this.flowTimer <= 0) {
        this.flow = Math.max(1.0, this.flow - 0.5);
        this.flowTimer = this.flow > 1.0 ? 2.5 : 0;
      }
    }

    if (jumpJustPressed) {
      this.jumpBufferTimer = 0.13;
    } else if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (this.grounded) {
      this.coyoteTimer = 0.11;
      this.doubleJumpsLeft = 1;
      this.dashAvailable = true;
    } else if (this.coyoteTimer > 0) {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    // Slide & Crouch state
    if (this.slideTimer > 0) {
      this.slideTimer = Math.max(0, this.slideTimer - dt);
    }
    if (this.grounded && slideJustPressed) {
      this.slideTimer = 0.36;
      if (Math.abs(this.vx) > 130) {
        this.vx = this.facing * Math.max(Math.abs(this.vx), 460);
        this.boostFlow(0.15);
        this.spawnParticles(this.px, this.py - 4, 0x38bdf8, 8, 150);
        SoundSystem.getInstance().playDashSpeedBoost();
      }
    }
    const wantsLow = slideDown || this.slideTimer > 0;
    this.isCrouching = this.grounded && (wantsLow || this.isStandingBlocked(this.px, this.py));

    // Horizontal Acceleration
    const moveDir = (rightHeld ? 1 : 0) - (leftHeld ? 1 : 0);
    if (moveDir !== 0 && this.wallJumpLockTimer <= 0 && this.dashTimer <= 0) {
      this.facing = moveDir as 1 | -1;
    }

    // Air Dash activation
    if (dashJustPressed && this.dashAvailable && this.dashCooldown <= 0 && this.dashTimer <= 0) {
      this.dashAvailable = false;
      this.dashTimer = 0.16;
      this.dashCooldown = 0.28;
      this.vx = this.facing * 700;
      this.vy = 0;
      this.wallSliding = 0;
      this.boostFlow(0.2);
      SoundSystem.getInstance().playDashSpeedBoost();
      this.spawnParticles(this.px, this.py - 26, 0x38bdf8, 14, 240);
    }

    // Execute Jumps (Ground / Coyote -> Wall-Kick -> Double Jump)
    if (this.jumpBufferTimer > 0) {
      if (this.coyoteTimer > 0) {
        // Ground or Coyote Jump
        this.vy = -595;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.slideTimer = 0;
        this.isCrouching = false;
        SoundSystem.getInstance().playDashJump();
        this.spawnParticles(this.px, this.py, 0xe2e8f0, 7, 130);
      } else if (this.wallSliding !== 0) {
        // Wall-Jump Kick!
        const kickDir = (-this.wallSliding) as 1 | -1;
        this.facing = kickDir;
        this.vx = kickDir * 405;
        this.vy = -590;
        this.wallSliding = 0;
        this.wallJumpLockTimer = 0.14;
        this.jumpBufferTimer = 0;
        this.dashAvailable = true; // Refresh dash on wall-kick
        this.doubleJumpsLeft = 1;
        this.boostFlow(0.25);
        SoundSystem.getInstance().playDashJump();
        this.spawnParticles(this.px - kickDir * 12, this.py - 26, 0x38bdf8, 12, 200);
      } else if (this.doubleJumpsLeft > 0) {
        // Acrobatic Double Jump Flip
        this.doubleJumpsLeft -= 1;
        this.vy = -545;
        this.spinAngle = 0.01;
        this.jumpBufferTimer = 0;
        this.dashTimer = 0;
        this.boostFlow(0.15);
        SoundSystem.getInstance().playDashJump();
        this.spawnParticles(this.px, this.py - 10, 0xfbbf24, 10, 180);
      }
    }

    // Variable jump height cut when jump key released early
    if (!jumpDown && this.vy < -230 && this.dashTimer <= 0) {
      this.vy += GRAVITY * 1.45 * dt;
    }

    // Horizontal & Vertical velocities
    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      this.vy = 0;
      if (this.dashTimer === 0) {
        this.vx = this.facing * 390;
      }
    } else {
      const flowSpeedBonus = 1 + (this.flow - 1) * 0.09;
      const maxSpeed = (this.turboTimer > 0 ? 540 : 350) * flowSpeedBonus;
      const accel = this.grounded ? (this.slideTimer > 0 ? 450 : 2350) : 1550;

      if (this.wallJumpLockTimer <= 0) {
        if (moveDir !== 0 && this.slideTimer <= 0) {
          if (Math.abs(this.vx) <= maxSpeed || Math.sign(this.vx) !== moveDir) {
            this.vx += moveDir * accel * dt;
            if (Math.sign(this.vx) === moveDir && Math.abs(this.vx) > maxSpeed) {
              this.vx = moveDir * maxSpeed;
            }
          } else {
            this.vx *= Math.pow(0.95, dt * 60);
          }
        } else {
          const drag = this.grounded ? (this.slideTimer > 0 ? 0.96 : 0.78) : 0.95;
          this.vx *= Math.pow(drag, dt * 60);
          if (Math.abs(this.vx) < 8) this.vx = 0;
        }
      }

      // Gravity + Fast-Fall when pressing Down in air
      const fallMult = !this.grounded && slideDown && this.vy > -100 ? 1.55 : 1.0;
      this.vy = Math.min(980, this.vy + GRAVITY * fallMult * dt);
    }

    const activeH = this.isCrouching ? SLIDE_H : STAND_H;
    const prevY = this.py;

    // Horizontal Move + Wall Collision + Ledge Vault Assist
    this.px += this.vx * dt;
    this.px = Phaser.Math.Clamp(this.px, PLAYER_HALF_W + 4, this.course.worldWidth - PLAYER_HALF_W - 4);
    this.wallSliding = 0;

    for (const p of this.platforms) {
      const pLeft = p.currX;
      const pRight = p.currX + p.w;
      const pTop = p.currY;
      const pBottom = p.currY + p.h;
      const playerTop = this.py - activeH;

      if (
        this.px + PLAYER_HALF_W > pLeft &&
        this.px - PLAYER_HALF_W < pRight &&
        this.py > pTop + 4 &&
        playerTop < pBottom - 4
      ) {
        // Ledge Vault Assist: if feet are within 20px below platform top, snap cleanly onto roof!
        if (this.py - pTop <= 20 && this.vy >= -120 && !this.isStandingBlocked(this.px, pTop)) {
          this.py = pTop;
          this.vy = 0;
          this.grounded = true;
          this.doubleJumpsLeft = 1;
          this.dashAvailable = true;
          this.spawnParticles(this.px, this.py, 0x38bdf8, 6, 110);
          continue;
        }

        if (this.vx > 0) {
          this.px = pLeft - PLAYER_HALF_W;
          this.vx = 0;
          if (!this.grounded && rightHeld && this.vy > 0) {
            this.wallSliding = 1;
          }
        } else if (this.vx < 0) {
          this.px = pRight + PLAYER_HALF_W;
          this.vx = 0;
          if (!this.grounded && leftHeld && this.vy > 0) {
            this.wallSliding = -1;
          }
        }
      }
    }

    // Wall-Slide friction & sparks
    if (this.wallSliding !== 0) {
      this.vy = Math.min(this.vy, 135);
      this.dashAvailable = true;
      this.doubleJumpsLeft = 1;
      if (Math.random() < 0.35) {
        this.spawnParticles(
          this.px + this.wallSliding * PLAYER_HALF_W,
          this.py - 28,
          0x38bdf8,
          1,
          75
        );
      }
    }

    // Vertical Move + Floor/Ceiling Collision
    this.py += this.vy * dt;
    this.grounded = false;

    for (const p of this.platforms) {
      const pLeft = p.currX;
      const pRight = p.currX + p.w;
      const pTop = p.currY;
      const pBottom = p.currY + p.h;

      if (this.px + PLAYER_HALF_W > pLeft + 1 && this.px - PLAYER_HALF_W < pRight - 1) {
        // Landing on top
        if (this.vy >= 0 && prevY <= pTop + 14 && this.py >= pTop) {
          if (this.vy > 480 && slideDown) {
            // Parkour Roll on hard landing
            this.slideTimer = 0.28;
            this.boostFlow(0.2);
            this.spawnParticles(this.px, pTop, 0xfbbf24, 9, 160);
          }
          this.py = pTop;
          this.vy = 0;
          this.grounded = true;
          this.spinAngle = 0;
          this.px += p.dx;
          this.py += p.dy;
          break;
        }
        // Hitting underside
        const playerTop = this.py - activeH;
        if (this.vy < 0 && prevY - activeH >= pBottom - 12 && playerTop <= pBottom) {
          this.py = pBottom + activeH;
          this.vy = 0;
        }
      }
    }

    // Somersault animation spin
    if (this.spinAngle > 0) {
      this.spinAngle += dt * 13.5;
      if (this.spinAngle >= Math.PI * 2) {
        this.spinAngle = 0;
      }
    }

    // Running limb cycle & foot dust puffs
    if (this.grounded && Math.abs(this.vx) > 25) {
      this.runPhase += Math.abs(this.vx) * dt * 0.045;
    }
    this.dustTimer -= dt;
    if (this.grounded && Math.abs(this.vx) > 175 && this.dustTimer <= 0) {
      this.dustTimer = this.isCrouching ? 0.038 : 0.065;
      const trailDir = this.vx >= 0 ? -1 : 1;
      for (let i = 0; i < 2; i++) {
        const life = 0.22 + Math.random() * 0.18;
        this.particles.push({
          x: this.px + trailDir * (6 + Math.random() * 8),
          y: this.py - 2 - Math.random() * 4,
          vx: trailDir * (45 + Math.random() * 55),
          vy: -(16 + Math.random() * 28),
          size: 3 + Math.random() * 3.5,
          color: i === 0 ? 0xf8fafc : 0xbae6fd,
          alpha: 0.75,
          life,
          maxLife: life,
        });
      }
    }

    // Afterimage ghosts during Dash, Turbo, or high Flow (lighter on mobile)
    this.ghostTimer -= dt;
    const ghostInterval = isMobilePerfDevice() ? 0.085 : 0.032;
    if ((this.dashTimer > 0 || this.turboTimer > 0 || this.flow >= 2.2) && this.ghostTimer <= 0) {
      this.ghostTimer = ghostInterval;
      const { runnerColor } = this.getChannelColors();
      this.ghosts.push({
        x: this.px,
        y: this.py,
        h: activeH,
        facing: this.facing,
        alpha: 0.55,
        color: this.dashTimer > 0 ? 0x38bdf8 : runnerColor,
      });
    }

    // Scarf trail kinematics
    const neckX = this.px + this.facing * 4;
    const neckY = this.py - (this.isCrouching ? 18 : 40);
    this.scarf[0].x = neckX;
    this.scarf[0].y = neckY;
    for (let i = 1; i < this.scarf.length; i++) {
      const prev = this.scarf[i - 1];
      const curr = this.scarf[i];
      const dx = curr.x - prev.x - this.vx * 0.012;
      const dy = curr.y - prev.y + 0.5;
      const dist = Math.hypot(dx, dy) || 1;
      curr.x = prev.x + (dx / dist) * 6.5;
      curr.y = prev.y + (dy / dist) * 6.5;
    }

    // Pads (Spring & Turbo)
    for (const pad of this.course.pads) {
      if (
        this.px + PLAYER_HALF_W > pad.x &&
        this.px - PLAYER_HALF_W < pad.x + pad.w &&
        Math.abs(this.py - (pad.y + 12)) < 26
      ) {
        if (pad.kind === 'spring' && this.vy >= -120) {
          this.vy = -885;
          this.grounded = false;
          this.doubleJumpsLeft = 1;
          this.dashAvailable = true;
          this.spinAngle = 0.01;
          this.boostFlow(0.25);
          SoundSystem.getInstance().playDashPad();
          this.spawnParticles(pad.x + pad.w / 2, pad.y, 0x34d399, 14, 230);
        } else if (pad.kind === 'turbo') {
          this.turboTimer = 0.75;
          this.vx = this.facing * Math.max(Math.abs(this.vx), 540);
          this.boostFlow(0.2);
        }
      }
    }

    // Checkpoints
    this.course.checkpoints.forEach((cp, idx) => {
      if (idx > this.activeCheckpointIdx && Math.abs(this.px - cp.x) < 36 && Math.abs(this.py - cp.y) < 85) {
        this.activeCheckpointIdx = idx;
        this.respawnX = cp.x;
        this.respawnY = cp.y - 4;
        SoundSystem.getInstance().playStickCoin();
        this.spawnParticles(cp.x, cp.y - 36, 0x34d399, 18, 220);
        this.spawnFloatingAlert(cp.x, cp.y - 72, 'CHECKPOINT ✓', '#34d399');
      }
    });

    // Death pit check
    if (this.py > this.course.deathY) {
      this.handleRespawn('Caída');
      return;
    }

    // Finish Portal check
    const distToFinish = Phaser.Math.Distance.Between(
      this.px,
      this.py - activeH * 0.5,
      this.course.finish.x,
      this.course.finish.y - 42
    );
    if (distToFinish < 52) {
      this.completeCourse();
    }
  }

  private updateRingsAndHazards(dt: number): void {
    const activeH = this.isCrouching ? SLIDE_H : STAND_H;
    const pLeft = this.px - PLAYER_HALF_W;
    const pRight = this.px + PLAYER_HALF_W;
    const pTop = this.py - activeH;
    const pBottom = this.py;

    const pMidY = this.py - activeH * 0.5;
    for (const r of this.rings) {
      if (r.cooldown > 0) r.cooldown = Math.max(0, r.cooldown - dt);
      if (r.collected) continue;
      const dx = this.px - r.x;
      const dy = pMidY - r.y;
      const dSq = dx * dx + dy * dy;
      if (r.kind === 'gem' && dSq < 1296) {
        r.collected = true;
        this.gemsCollected += 1;
        AchievementManager.recordStat('neon_parkour', 'np_gems', 1);
        this.boostFlow(0.2);
        SoundSystem.getInstance().playStickCoin();
        this.spawnParticles(r.x, r.y, 0x38bdf8, 8, 180);
      } else if (r.kind === 'dash_ring' && dSq < 1764 && r.cooldown <= 0) {
        r.cooldown = 0.8;
        this.dashAvailable = true;
        this.doubleJumpsLeft = 1;
        this.vy = Math.min(this.vy, -240);
        this.boostFlow(0.25);
        SoundSystem.getInstance().playStickSpecial();
        this.spawnParticles(r.x, r.y, 0x34d399, 10, 190);
      }
    }

    if (this.invulnTimer > 0) return;

    // Forgiving inner core hazard check (no pixel-perfect grazing deaths)
    for (const h of this.hazards) {
      if (h.kind === 'laser_gate' && h.pulsePeriod) {
        const phase = (this.worldTime % h.pulsePeriod) / h.pulsePeriod;
        if (phase > 0.56) continue; // Laser is briefly OFF
      }
      const padX = Math.min(9, h.w * 0.24);
      const padY = Math.min(9, h.h * 0.24);
      if (
        pRight > h.x + padX &&
        pLeft < h.x + h.w - padX &&
        pBottom > h.y + padY &&
        pTop < h.y + h.h - padY
      ) {
        this.handleRespawn(h.kind === 'ceiling_duct' ? 'Láser superior' : 'Obstáculo');
        break;
      }
    }
  }

  private boostFlow(amount: number): void {
    this.flow = Math.min(3.0, Number((this.flow + amount).toFixed(2)));
    this.flowTimer = 3.2;
  }

  private handleRespawn(reason: string): void {
    this.falls += 1;
    AchievementManager.resetErrorFreeStreak('neon_parkour');
    this.flow = 1.0;
    this.flowTimer = 0;
    SoundSystem.getInstance().playStickHit(false);
    this.cameras.main.shake(150, 0.008);
    this.spawnParticles(this.px, this.py - 24, 0xf43f5e, 18, 250);
    this.spawnFloatingAlert(this.respawnX, this.respawnY - 70, `↻ ${reason.toUpperCase()}`, '#fb7185');
    this.spawnAtCheckpoint(false);
  }

  private completeCourse(): void {
    if (this.isFinished) return;
    this.isFinished = true;
    SoundSystem.getInstance().playStickWin();
    this.spawnParticles(this.course.finish.x, this.course.finish.y - 40, 0xfde047, 36, 320);

    const { isNewBest, earnedMedal } = recordParkourRun(
      this.course,
      this.elapsedMs,
      this.gemsCollected
    );
    AchievementManager.recordStat('neon_parkour', 'np_courses', 1);
    if (earnedMedal === 'GOLD') {
      AchievementManager.recordStat('neon_parkour', 'np_golds', 1);
    }

    TelemetryService.getInstance().logEvent('OBJECTIVE_COMPLETED', {
      game: 'NeonParkour',
      course: this.course.id,
      timeMs: Math.round(this.elapsedMs),
      gems: this.gemsCollected,
      medal: earnedMedal,
    });
    TelemetryService.getInstance().logEvent('SESSION_COMPLETED', {
      game: 'NeonParkour',
      course: this.course.id,
      timeMs: Math.round(this.elapsedMs),
      falls: this.falls,
    });

    if (this.isOnlineMatch) {
      multiplayerClient.finishRun({
        score: Math.max(100, Math.round(2500 + this.gemsCollected * 150 - this.falls * 50)),
        progressPct: 100,
        finishTimeMs: Math.round(this.elapsedMs),
        level: this.course.index + 1,
        statusLabel: `Meta (${formatParkourTime(this.elapsedMs)})`,
      });
    }

    this.time.delayedCall(450, () => {
      if (this.scene.isActive() && !this.isOnlineMatch) {
        this.showVictoryModal(isNewBest, earnedMedal);
      }
    });
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 420 * dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
      if (p.life <= 0) swapRemove(this.particles, i);
    }

    for (let i = this.ghosts.length - 1; i >= 0; i--) {
      const gh = this.ghosts[i];
      gh.alpha -= dt * 2.8;
      if (gh.alpha <= 0) swapRemove(this.ghosts, i);
    }
  }

  private updateCamera(dt: number): void {
    const { width, height } = this.scale;
    const cam = this.cameras.main;
    const targetX = Phaser.Math.Clamp(
      this.px + this.facing * 130 - width * 0.38,
      0,
      Math.max(0, this.course.worldWidth - width)
    );
    const targetY = Phaser.Math.Clamp(
      this.py - height * 0.62,
      0,
      Math.max(0, this.course.worldHeight - height)
    );
    cam.scrollX += (targetX - cam.scrollX) * Math.min(1, dt * 7.5);
    cam.scrollY += (targetY - cam.scrollY) * Math.min(1, dt * 6.0);
  }

  private updateHUD(): void {
    const progress = Phaser.Math.Clamp(
      (this.px - this.course.spawn.x) / (this.course.finish.x - this.course.spawn.x),
      0,
      1
    );
    const trackW = 230;
    const trackH = 11;
    const fillW = progress > 0.01 ? Math.max(12, trackW * progress) : 0;
    const roundedFillW = Math.round(fillW);
    if (roundedFillW !== this.lastProgressFillW) {
      this.lastProgressFillW = roundedFillW;
      const g = this.progressBarGraphics;
      g.clear();
      g.fillStyle(0x0b1630, 0.95);
      g.fillRoundedRect(this.progressBarX, this.progressBarY, trackW, trackH, 5.5);
      if (roundedFillW > 0) {
        g.fillStyle(this.course.accentColor, 0.95);
        g.fillRoundedRect(this.progressBarX + 1, this.progressBarY + 1, roundedFillW - 2, trackH - 2, 4.5);
      }
      g.lineStyle(1.2, 0x38bdf8, 0.7);
      g.strokeRoundedRect(this.progressBarX, this.progressBarY, trackW, trackH, 5.5);
    }

    const pctStr = `${Math.round(progress * 100)}%`;
    if (this.hudTracker.changed('pct', pctStr)) this.progressPctText.setText(pctStr);
    const timeStr = formatParkourTime(this.elapsedMs);
    if (this.hudTracker.changed('time', timeStr)) this.timerText.setText(timeStr);
    const gemsStr = `${this.gemsCollected}/${this.totalGems}`;
    if (this.hudTracker.changed('gems', gemsStr)) this.gemsText.setText(gemsStr);
    const flowStr = `FLOW x${this.flow.toFixed(1)}`;
    if (this.hudTracker.changed('flow', flowStr)) this.flowText.setText(flowStr);

    if (this.hudTracker.changed('dash', this.dashAvailable)) {
      if (this.dashAvailable) {
        this.dashText.setText('⚡ DASH LISTO').setColor('#34d399');
      } else {
        this.dashText.setText('⚡ DASH EN USO').setColor('#94a3b8');
      }
    }
  }

  private renderScene(): void {
    const { width, height } = this.scale;
    const cam = this.cameras.main;
    const { runnerColor, scarfColor, gemColor, fellowAlpha } = this.getChannelColors();

    // 1. Twilight Cyber-City Parallax Backdrop (moon, mountains, neon skyline, palms)
    const bg = this.bgGraphics;
    bg.clear();
    drawParkourBackdrop(bg, width, height, cam.scrollX, this.worldTime, this.course, fellowAlpha);

    // 2. World Rooftops, Props, Hazards, Gems & Portals
    const wg = this.worldGraphics;
    wg.clear();

    for (const p of this.platforms) {
      if (p.currX + p.w < cam.scrollX - 180 || p.currX > cam.scrollX + width + 180) continue;
      drawParkourRooftop(wg, p, this.worldTime, this.course.accentColor, fellowAlpha);
    }

    // Bounce & Turbo Pads (frustum-culled)
    const viewMinX = cam.scrollX - 100;
    const viewMaxX = cam.scrollX + width + 100;
    for (const pad of this.course.pads) {
      if (pad.x + pad.w < viewMinX || pad.x > viewMaxX) continue;
      if (pad.kind === 'spring') {
        wg.fillStyle(0x10b981, 0.95);
        wg.fillRoundedRect(pad.x, pad.y, pad.w, 12, 4);
        wg.lineStyle(2, 0xffffff, 0.9);
        wg.strokeRoundedRect(pad.x, pad.y, pad.w, 12, 4);
        wg.lineStyle(2.5, 0xfef08a, 0.95);
        const mx = pad.x + pad.w / 2;
        wg.lineBetween(mx - 10, pad.y - 6, mx, pad.y - 14);
        wg.lineBetween(mx, pad.y - 14, mx + 10, pad.y - 6);
      } else {
        wg.fillStyle(0xf59e0b, 0.95);
        wg.fillRoundedRect(pad.x, pad.y + 4, pad.w, 8, 3);
        wg.lineStyle(2, 0xfef08a, 0.95);
        for (let sx = pad.x + 12; sx < pad.x + pad.w - 10; sx += 18) {
          wg.lineBetween(sx, pad.y + 5, sx + 7, pad.y + 8);
          wg.lineBetween(sx + 7, pad.y + 8, sx, pad.y + 11);
        }
      }
    }

    // Hazards (Holographic Warning Barriers, Spikes, Pulsing Laser Gates)
    for (const h of this.hazards) {
      if (h.x + h.w < cam.scrollX - 80 || h.x > cam.scrollX + width + 80) continue;
      drawParkourHazard(wg, h, this.worldTime, fellowAlpha);
    }

    // Checkpoints (frustum-culled)
    for (let idx = 0; idx < this.course.checkpoints.length; idx++) {
      const cp = this.course.checkpoints[idx];
      if (cp.x < viewMinX || cp.x > viewMaxX) continue;
      const active = idx <= this.activeCheckpointIdx;
      const col = active ? 0x34d399 : 0x64748b;
      wg.lineStyle(3, 0xe2e8f0, 0.9);
      wg.lineBetween(cp.x, cp.y, cp.x, cp.y - 54);
      wg.fillStyle(col, 0.95);
      wg.fillTriangle(cp.x + 2, cp.y - 54, cp.x + 26, cp.y - 44, cp.x + 2, cp.y - 34);
    }

    // Faceted Gems & Dash Rings (frustum-culled)
    for (const r of this.rings) {
      if (r.collected || r.x < viewMinX || r.x > viewMaxX) continue;
      if (r.kind === 'gem') {
        drawParkourGem(wg, r.x, r.y, this.worldTime, gemColor);
      } else {
        const ready = r.cooldown <= 0;
        const pulse = 1 + Math.sin(this.worldTime * 6) * 0.08;
        wg.lineStyle(4, ready ? 0x34d399 : 0x475569, ready ? 0.95 : 0.45);
        wg.strokeCircle(r.x, r.y, 18 * pulse);
        wg.lineStyle(2, 0xffffff, ready ? 0.9 : 0.3);
        wg.strokeCircle(r.x, r.y, 12 * pulse);
      }
    }

    // Finish Portal (frustum-culled)
    const fx = this.course.finish.x;
    const fy = this.course.finish.y;
    if (fx >= viewMinX - 40 && fx <= viewMaxX + 40) {
      const portalPulse = 1 + Math.sin(this.worldTime * 5) * 0.06;
      wg.lineStyle(5, 0xfde047, 0.95);
      wg.strokeEllipse(fx, fy - 48, 44 * portalPulse, 82 * portalPulse);
      wg.fillStyle(0xfbbf24, 0.25);
      wg.fillEllipse(fx, fy - 48, 36 * portalPulse, 72 * portalPulse);
      wg.fillStyle(0xffffff, 0.9);
      wg.fillCircle(fx, fy - 48, 8 * portalPulse);
    }

    // 3. Player, Scarf, Ghosts, Dust & Particles
    const pg = this.playerGraphics;
    pg.clear();

    // Afterimage Ghosts
    for (const gh of this.ghosts) {
      pg.fillStyle(gh.color, gh.alpha * 0.55);
      pg.fillRoundedRect(gh.x - 9, gh.y - gh.h + 12, 18, gh.h - 14, 6);
      pg.fillCircle(gh.x, gh.y - gh.h + 7, 7);
    }

    // Particles & Foot Dust Puffs (rendered behind runner boots)
    for (const pt of this.particles) {
      pg.fillStyle(pt.color, pt.alpha);
      pg.fillCircle(pt.x, pt.y, pt.size);
    }

    // Remote online runners
    if (this.isOnlineMatch && this.remoteRunners.size > 0) {
      this.remoteRunners.forEach((r) => {
        const col = Number.parseInt(r.colorHex.replace('#', ''), 16) || 0x38bdf8;
        const h = r.crouch ? SLIDE_H : STAND_H;
        pg.fillStyle(col, 0.25);
        pg.fillRoundedRect(r.x - 13, r.y - h - 2, 26, h + 4, 8);
        pg.fillStyle(col, 0.78);
        pg.fillRoundedRect(r.x - 9, r.y - h + 12, 18, h - 14, 6);
        pg.fillCircle(r.x, r.y - h + 6, 7);
        pg.lineStyle(2, 0xffffff, 0.9);
        pg.strokeRoundedRect(r.x - 9, r.y - h + 12, 18, h - 14, 6);
        pg.lineStyle(3, col, 0.75);
        pg.lineBetween(r.x, r.y - h + 10, r.x - r.facing * 20, r.y - h + 15);
        r.labelObj?.setVisible(true).setPosition(r.x, r.y - h - 14);
      });
    }

    // Cyber-Ninja Runner + Glowing Scarf + Speed Streaks
    const flashAlpha = this.invulnTimer > 0 && Math.floor(this.worldTime * 20) % 2 === 0 ? 0.45 : 1;
    drawCyberParkourRunner(pg, {
      x: this.px,
      y: this.py,
      vx: this.vx,
      facing: this.facing,
      grounded: this.grounded,
      isCrouching: this.isCrouching,
      wallSliding: this.wallSliding,
      spinAngle: this.spinAngle,
      runPhase: this.runPhase,
      scarf: this.scarf,
      runnerColor,
      scarfColor,
      alpha: flashAlpha,
      dashActive: this.dashTimer > 0,
      turboActive: this.turboTimer > 0,
      worldTime: this.worldTime,
    });
  }

  private spawnParticles(x: number, y: number, color: number, count: number, speed: number): void {
    const profile = PerformanceManager.getProfile();
    const budget = Math.max(0, profile.maxParticles - this.particles.length);
    if (budget <= 0) return;
    const scaledCount = Math.min(budget, Math.max(1, Math.round(count * profile.particleScale)));
    for (let i = 0; i < scaledCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.75);
      const life = 0.25 + Math.random() * 0.25;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        size: 2 + Math.random() * 3,
        color,
        alpha: 1,
        life,
        maxLife: life,
      });
    }
  }

  private spawnFloatingAlert(x: number, y: number, msg: string, color: string): void {
    const txt = this.add
      .text(x, y, msg, {
        fontSize: '13px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color,
        stroke: '#020617',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(25);
    this.tweens.add({
      targets: txt,
      y: y - 34,
      alpha: 0,
      duration: 850,
      onComplete: () => txt.destroy(),
    });
  }

  private togglePause(): void {
    this.isPaused = !this.isPaused;
    this.staticFrameRendered = false;
    if (this.isPaused) {
      this.showPauseModal();
    } else {
      this.pauseElements.forEach((el) => el.destroy());
      this.pauseElements = [];
    }
  }

  private showPauseModal(): void {
    if (this.pauseElements.length > 0) return;
    const { width, height } = this.scale;
    const dim = this.add
      .rectangle(width / 2, height / 2, width, height, 0x020617, 0.72)
      .setScrollFactor(0)
      .setDepth(40)
      .setInteractive();
    const box = this.add
      .rectangle(width / 2, height / 2, 390, 270, 0x0b152b, 0.98)
      .setStrokeStyle(2, this.course.accentColor)
      .setScrollFactor(0)
      .setDepth(41);
    const title = this.add
      .text(width / 2, height / 2 - 96, 'PAUSA — NEON PARKOUR', {
        fontSize: '20px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(42);

    this.pauseElements.push(dim, box, title);

    const addBtn = (y: number, label: string, fill: number, hoverFill: number, cb: () => void) => {
      const b = this.add
        .rectangle(width / 2, y, 270, 38, fill)
        .setStrokeStyle(1.5, 0xffffff, 0.25)
        .setScrollFactor(0)
        .setDepth(42)
        .setInteractive({ useHandCursor: true });
      const t = this.add
        .text(width / 2, y, label, {
          fontSize: '13px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#ffffff',
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(43);
      b.on('pointerover', () => b.setFillStyle(hoverFill));
      b.on('pointerout', () => b.setFillStyle(fill));
      b.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        cb();
      });
      this.pauseElements.push(b, t);
    };

    addBtn(height / 2 - 34, 'REANUDAR CARRERA ▶', 0x0284c7, 0x0ea5e9, () => this.togglePause());
    addBtn(height / 2 + 18, 'REINICIAR CIRCUITO ↻', 0xb45309, 0xd97706, () => this.scene.restart());
    addBtn(height / 2 + 70, 'ELEGIR OTRO CIRCUITO', 0x334155, 0x475569, () =>
      this.scene.start('ParkourWelcomeScene')
    );
  }

  private showVictoryModal(isNewBest: boolean, earnedMedal: ParkourMedal): void {
    if (this.victoryElements.length > 0) return;
    this.victoryShownAt = this.time.now;
    const { width, height } = this.scale;

    const medalLabel =
      earnedMedal === 'GOLD'
        ? '🥇 MEDALLA DE ORO'
        : earnedMedal === 'SILVER'
        ? '🥈 MEDALLA DE PLATA'
        : '🥉 MEDALLA DE BRONCE';

    const dim = this.add
      .rectangle(width / 2, height / 2, width, height, 0x020617, 0.78)
      .setScrollFactor(0)
      .setDepth(45)
      .setInteractive();
    const box = this.add
      .rectangle(width / 2, height / 2, 490, 354, 0x0b152b, 0.98)
      .setStrokeStyle(2.5, 0xfde047)
      .setScrollFactor(0)
      .setDepth(46);

    const title = this.add
      .text(width / 2, height / 2 - 134, '¡CIRCUITO COMPLETADO!', {
        fontSize: '23px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#fde047',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(47);

    const stats = this.add
      .text(
        width / 2,
        height / 2 - 74,
        `Tiempo: ${formatParkourTime(this.elapsedMs)}${isNewBest ? '  ★ NUEVO RÉCORD' : ''}\n` +
          `${medalLabel}   •   💎 Gemas: ${this.gemsCollected}/${this.totalGems}   •   Caídas: ${this.falls}`,
        {
          fontSize: '13px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#e2e8f0',
          align: 'center',
          lineSpacing: 8,
        }
      )
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(47);

    const hint = this.add
      .text(width / 2, height / 2 + 150, '[ENTER/ESPACIO] Continuar   •   [R] Repetir   •   [ESC] Menú', {
        fontSize: '10px',
        fontFamily: 'monospace',
        color: '#94a3b8',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(47);

    this.victoryElements.push(dim, box, title, stats, hint);

    const addBtn = (y: number, label: string, fill: number, hoverFill: number, cb: () => void) => {
      const b = this.add
        .rectangle(width / 2, y, 310, 38, fill)
        .setStrokeStyle(1.5, 0xffffff, 0.3)
        .setScrollFactor(0)
        .setDepth(47)
        .setInteractive({ useHandCursor: true });
      const t = this.add
        .text(width / 2, y, label, {
          fontSize: '13px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#ffffff',
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(48);
      b.on('pointerover', () => b.setFillStyle(hoverFill));
      b.on('pointerout', () => b.setFillStyle(fill));
      b.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        cb();
      });
      this.victoryElements.push(b, t);
    };

    const nextCourse = PARKOUR_COURSES.find((c) => c.index === this.course.index + 1);
    let btnY = height / 2 - 4;
    if (nextCourse) {
      addBtn(
        btnY,
        `SIGUIENTE: ${nextCourse.shortName.toUpperCase()} ▶`,
        0x0284c7,
        0x0ea5e9,
        () => {
          PARKOUR_SESSION.courseId = nextCourse.id;
          this.scene.restart();
        }
      );
      btnY += 46;
    }
    addBtn(btnY, 'REPETIR CIRCUITO ↻', 0xd97706, 0xf59e0b, () => this.scene.restart());
    addBtn(btnY + 46, 'MENÚ PARKOUR', 0x334155, 0x475569, () =>
      this.scene.start('ParkourWelcomeScene')
    );
  }
}
