import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SoundSystem } from '../systems/SoundSystem';
import { TutorialModeManager } from '../systems/TutorialModeManager';
import { AchievementManager } from '../systems/AchievementManager';
import { TelemetryService } from '../telemetry/TelemetryService';
import { multiplayerClient, type MpRoomMode } from '../../services/multiplayerClient';
import { PerformanceMonitor } from '../performance/PerformanceMonitor';
import { DirtyHudTracker, swapRemove } from '../performance/GamePerfUtils';
import {
  ARENA_CX,
  ARENA_CY,
  CORE_DEFENSE_SESSION,
  CORE_DIFFICULTIES,
  CORE_LEVELS,
  CoreDifficultyDef,
  CoreLevelDef,
  ENEMY_ARCHETYPES,
  EnemyArchetypeDef,
  TURRET_DEFS,
  TURRET_ORDER,
  TurretPadDef,
  TurretTypeId,
  getLevelTrackLength,
  sampleLevelTrack,
  saveCoreDefenseRecord,
} from './coreDefenseData';
import {
  drawBuiltTurret,
  drawCentralCore,
  drawCoreArenaBackdrop,
  drawCyberDroneEnemy,
  drawEmptyTurretPad,
  drawTurretCardIcon,
} from './coreDefenseRenderer';

interface ActiveEnemy {
  id: number;
  type: EnemyArchetypeDef['id'];
  pathIndex: number;
  hp: number;
  maxHp: number;
  baseSpeed: number;
  dist: number;
  x: number;
  y: number;
  heading: number;
  rewardEnergy: number;
  rewardScore: number;
  coreDamage: number;
  radius: number;
  bodyColor: number;
  glowColor: number;
  regenPerSec: number;
  splashResist: number;
  slowTimerMs: number;
  slowFactor: number;
  stunTimerMs: number;
  dead: boolean;
}

interface PlacedTurret {
  pad: TurretPadDef;
  type: TurretTypeId;
  level: number;
  totalSpent: number;
  aimAngle: number;
  cooldownMs: number;
  recoil: number;
}

interface ActiveProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetId: number;
  damage: number;
  splashRadius: number;
  slowFactor: number;
  slowDurationMs: number;
  kind: 'cannon' | 'missile' | 'ice';
  color: number;
  lifeMs: number;
}

interface BeamEffect {
  kind: 'laser' | 'lightning';
  points: { x: number; y: number }[];
  color: number;
  ttlMs: number;
  maxTtlMs: number;
}

interface BurstEffect {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: number;
  ttlMs: number;
  maxTtlMs: number;
}

interface FloatingNotice {
  x: number;
  y: number;
  vy: number;
  textObj: Phaser.GameObjects.Text;
  ttlMs: number;
  maxTtlMs: number;
}

type DefenseSceneState = 'PLAYING' | 'PAUSED' | 'VICTORY' | 'DEFEAT';

export class CoreDefenseScene extends Phaser.Scene {
  private level!: CoreLevelDef;
  private difficulty!: CoreDifficultyDef;
  private state: DefenseSceneState = 'PLAYING';
  private tutorialPaused = false;
  private simSpeed: 1 | 2 = 1;
  private worldTime = 0;

  // Online Multiplayer State
  private isOnlineMatch = false;
  private mpMode: MpRoomMode = 'coop';
  private mpRelayUnsub?: () => void;
  private mpTelAccum = 0;
  private tookDamageThisWave = false;

  // Core Resources & Wave State
  private coreHp = 100;
  private maxCoreHp = 100;
  private energy = 220;
  private score = 0;
  private waveIndex = 0; // 0..9
  private waveCountdownMs = 2000;
  private waveActive = false;
  private spawnQueue: EnemyArchetypeDef['id'][] = [];
  private spawnIntervals: number[] = [];
  private totalWaveEnemies = 1;
  private enemiesClearedInWave = 0;
  private spawnTimerMs = 0;
  private nextEnemyId = 1;
  private killsTotal = 0;

  // Tactical Skills [Q] [W] [E]
  private bombCharges = 3;
  private empCharges = 2;
  private shieldCharges = 2;
  private bombCooldownMs = 0;
  private empCooldownMs = 0;
  private shieldCooldownMs = 0;
  private coreShieldTimerMs = 0;

  // Entities
  private selectedTurretType: TurretTypeId = 'laser';
  private selectedPadId: number | null = null;
  private hoveredPadId: number | null = null;
  private turrets: Map<number, PlacedTurret> = new Map();
  private enemies: ActiveEnemy[] = [];
  private projectiles: ActiveProjectile[] = [];
  private beams: BeamEffect[] = [];
  private bursts: BurstEffect[] = [];
  private notices: FloatingNotice[] = [];

  // Graphics Layers
  private backdropGraphics!: Phaser.GameObjects.Graphics;
  private arenaGraphics!: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private uiIconGraphics!: Phaser.GameObjects.Graphics;

  // Top HUD Refs
  private hpText!: Phaser.GameObjects.Text;
  private energyText!: Phaser.GameObjects.Text;
  private waveText!: Phaser.GameObjects.Text;
  private waveBarFill!: Phaser.GameObjects.Rectangle;
  private waveStatusBanner!: Phaser.GameObjects.Text;
  private earlyWaveBtnBg!: Phaser.GameObjects.Rectangle;
  private earlyWaveBtnText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private speedBtnText!: Phaser.GameObjects.Text;

  // Left Sidebar UI Refs
  private turretButtons: Map<
    TurretTypeId,
    { bg: Phaser.GameObjects.Rectangle; costTxt: Phaser.GameObjects.Text }
  > = new Map();
  private inspectorTitle!: Phaser.GameObjects.Text;
  private inspectorStats!: Phaser.GameObjects.Text;
  private upgradeBtnBg!: Phaser.GameObjects.Rectangle;
  private upgradeBtnTxt!: Phaser.GameObjects.Text;
  private sellBtnBg!: Phaser.GameObjects.Rectangle;
  private sellBtnTxt!: Phaser.GameObjects.Text;

  // Bottom-Right Skill Buttons Refs
  private skillCards: {
    bomb: { bg: Phaser.GameObjects.Rectangle; badge: Phaser.GameObjects.Text; cd: Phaser.GameObjects.Text };
    emp: { bg: Phaser.GameObjects.Rectangle; badge: Phaser.GameObjects.Text; cd: Phaser.GameObjects.Text };
    shield: { bg: Phaser.GameObjects.Rectangle; badge: Phaser.GameObjects.Text; cd: Phaser.GameObjects.Text };
  } | null = null;

  // Modal Container Objects
  private modalObjects: Phaser.GameObjects.GameObject[] = [];
  private keyListener?: (e: KeyboardEvent) => void;
  private hudTracker = new DirtyHudTracker();
  private enemyById = new Map<number, ActiveEnemy>();

  constructor() {
    super({ key: 'CoreDefenseScene' });
  }

  create(): void {
    this.hudTracker.reset();
    this.enemyById.clear();
    this.isOnlineMatch = multiplayerClient.isInActiveMatch('core_defense');
    this.mpMode = multiplayerClient.getSnapshot().room?.mode ?? 'coop';
    this.resetMatchState();
    this.createGraphicsLayers();
    this.createTopHud();
    this.createLeftTurretSidebar();
    this.createBottomRightSkills();
    this.setupPointerInteraction();
    this.setupKeyboardShortcuts();
    this.refreshAllUi();

    TelemetryService.getInstance().logEvent('SESSION_STARTED', {
      game: 'core_defense',
      level: this.level.id,
      difficulty: this.difficulty.id,
      clinicalConfig: GameConfig.clinical,
    });

    if (this.isOnlineMatch) {
      this.setupOnlineRelay();
    } else {
      TutorialModeManager.attachFirstLevelOverlay(this, {
        gameId: 'core_defense',
        isFirstLevel: this.level.index === 1,
        onPauseChange: (paused) => {
          this.tutorialPaused = paused;
        },
      });
    }

    this.events.once('shutdown', () => {
      if (this.keyListener) {
        window.removeEventListener('keydown', this.keyListener);
      }
      if (this.mpRelayUnsub) {
        this.mpRelayUnsub();
        this.mpRelayUnsub = undefined;
      }
      this.destroyModal();
    });
  }

  private resetMatchState(): void {
    if (this.isOnlineMatch) {
      const idx = Math.abs(multiplayerClient.getRoomSeed()) % Math.min(3, CORE_LEVELS.length);
      this.level = CORE_LEVELS[idx] ?? CORE_LEVELS[0];
      this.difficulty = CORE_DIFFICULTIES[1];
    } else {
      this.level =
        CORE_LEVELS.find((l) => l.id === CORE_DEFENSE_SESSION.levelId) ??
        CORE_LEVELS[0];
      this.difficulty =
        CORE_DIFFICULTIES.find((d) => d.id === CORE_DEFENSE_SESSION.difficultyId) ??
        CORE_DIFFICULTIES[1];
    }

    this.state = 'PLAYING';
    this.tutorialPaused = false;
    this.simSpeed = 1;
    this.worldTime = 0;
    this.mpTelAccum = 0;
    this.tookDamageThisWave = false;

    this.coreHp = this.difficulty.startingCoreHp;
    this.maxCoreHp = this.difficulty.startingCoreHp;
    this.energy = this.difficulty.startingEnergy;
    this.score = 0;
    this.killsTotal = 0;

    this.waveIndex = 0;
    this.waveCountdownMs = 2000;
    this.waveActive = false;
    this.spawnQueue = [];
    this.spawnIntervals = [];
    this.totalWaveEnemies = this.level.waves[0].groups.reduce((acc, g) => acc + g.count, 0);
    this.enemiesClearedInWave = 0;
    this.spawnTimerMs = 0;
    this.nextEnemyId = 1;

    this.bombCharges = this.difficulty.bombCharges;
    this.empCharges = this.difficulty.empCharges;
    this.shieldCharges = this.difficulty.shieldCharges;
    this.bombCooldownMs = 0;
    this.empCooldownMs = 0;
    this.shieldCooldownMs = 0;
    this.coreShieldTimerMs = 0;

    this.selectedTurretType = 'laser';
    this.selectedPadId = null;
    this.hoveredPadId = null;
    this.turrets.clear();
    this.enemies = [];
    this.projectiles = [];
    this.beams = [];
    this.bursts = [];
    this.notices.forEach((n) => n.textObj.destroy());
    this.notices = [];
    this.modalObjects = [];
  }

  private createGraphicsLayers(): void {
    this.backdropGraphics = this.add.graphics().setDepth(1);
    this.arenaGraphics = this.add.graphics().setDepth(4);
    this.fxGraphics = this.add.graphics().setDepth(8);
    this.uiIconGraphics = this.add.graphics().setDepth(14);
  }

  private createTopHud(): void {
    // Core HP Pill
    this.add
      .rectangle(76, 32, 114, 38, 0x071024, 0.94)
      .setStrokeStyle(1.6, 0x22d3ee, 0.85)
      .setDepth(12);
    this.hpText = this.add
      .text(76, 32, `❤️ ${this.coreHp}`, {
        fontSize: '18px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(13);

    // Energy Pill
    this.add
      .rectangle(202, 32, 118, 38, 0x071024, 0.94)
      .setStrokeStyle(1.6, 0x22d3ee, 0.85)
      .setDepth(12);
    this.energyText = this.add
      .text(202, 32, `⚡ ${this.energy}`, {
        fontSize: '18px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#fde047',
      })
      .setOrigin(0.5)
      .setDepth(13);

    // Center Wave Progress Card
    this.add
      .rectangle(550, 32, 310, 44, 0x071024, 0.94)
      .setStrokeStyle(1.8, 0x38bdf8, 0.9)
      .setDepth(12);
    this.waveText = this.add
      .text(550, 22, 'OLEADA  1/10', {
        fontSize: '15px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      })
      .setOrigin(0.5)
      .setDepth(13);

    this.add
      .rectangle(550, 42, 260, 8, 0x0f172a, 1)
      .setStrokeStyle(1, 0x334155)
      .setDepth(13);
    this.waveBarFill = this.add
      .rectangle(420, 42, 260, 6, 0x22d3ee, 1)
      .setOrigin(0, 0.5)
      .setScale(0, 1)
      .setDepth(14);

    // Wave Call / Countdown Banner directly underneath Wave Card
    this.waveStatusBanner = this.add
      .text(550, 72, '', {
        fontSize: '11px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#a5f3fc',
        backgroundColor: '#050b18',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(13);

    this.earlyWaveBtnBg = this.add
      .rectangle(550, 96, 226, 24, 0x0e7490, 0.96)
      .setStrokeStyle(1.4, 0x22d3ee)
      .setInteractive({ useHandCursor: true })
      .setDepth(13);
    this.earlyWaveBtnText = this.add
      .text(550, 96, '▶ LLAMAR OLEADA (+25⚡) [ESP]', {
        fontSize: '10px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(14);

    this.earlyWaveBtnBg.on('pointerover', () => this.earlyWaveBtnBg.setFillStyle(0x06b6d4));
    this.earlyWaveBtnBg.on('pointerout', () => this.earlyWaveBtnBg.setFillStyle(0x0e7490));
    this.earlyWaveBtnBg.on('pointerdown', () => {
      if (this.state === 'PLAYING' && !this.tutorialPaused) {
        this.callNextWaveEarly();
      }
    });

    // Speed 1x / 2x Toggle
    const speedBg = this.add
      .rectangle(754, 32, 66, 38, 0x071024, 0.94)
      .setStrokeStyle(1.6, 0x6366f1, 0.9)
      .setInteractive({ useHandCursor: true })
      .setDepth(12);
    this.speedBtnText = this.add
      .text(754, 32, '⏩ 1x', {
        fontSize: '13px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#c7d2fe',
      })
      .setOrigin(0.5)
      .setDepth(13);
    speedBg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.simSpeed = this.simSpeed === 1 ? 2 : 1;
      this.speedBtnText.setText(this.simSpeed === 2 ? '⏩ 2x' : '⏩ 1x');
      this.speedBtnText.setColor(this.simSpeed === 2 ? '#fde047' : '#c7d2fe');
    });

    // Score Pill
    this.add
      .rectangle(906, 32, 214, 38, 0x071024, 0.94)
      .setStrokeStyle(1.6, 0x22d3ee, 0.85)
      .setDepth(12);
    this.scoreText = this.add
      .text(906, 32, 'PUNTOS  0', {
        fontSize: '15px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      })
      .setOrigin(0.5)
      .setDepth(13);

    // Pause Button ||
    const pauseBg = this.add
      .rectangle(1050, 32, 52, 38, 0x071024, 0.94)
      .setStrokeStyle(1.8, 0x38bdf8, 0.9)
      .setInteractive({ useHandCursor: true })
      .setDepth(12);
    this.add
      .text(1050, 32, '||', {
        fontSize: '16px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(13);

    pauseBg.on('pointerover', () => pauseBg.setFillStyle(0x13264d));
    pauseBg.on('pointerout', () => pauseBg.setFillStyle(0x071024));
    pauseBg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.togglePauseModal();
    });
  }

  private createLeftTurretSidebar(): void {
    // Outer Sidebar Panel
    this.add
      .rectangle(100, 360, 166, 566, 0x071026, 0.94)
      .setStrokeStyle(2, 0x22d3ee, 0.82)
      .setDepth(12);

    this.add
      .text(100, 96, 'TORRETAS', {
        fontSize: '16px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(13);

    this.turretButtons.clear();

    TURRET_ORDER.forEach((type, idx) => {
      const def = TURRET_DEFS[type];
      const cy = 152 + idx * 78;

      const bg = this.add
        .rectangle(100, cy, 144, 66, 0x0c1938, 0.96)
        .setStrokeStyle(2, def.color, 0.75)
        .setInteractive({ useHandCursor: true })
        .setDepth(12);

      // Draw crisp icon on left side of button
      drawTurretCardIcon(this.uiIconGraphics, 56, cy, type);

      // Hotkey pill badge
      this.add
        .text(36, cy - 23, `[${def.hotkey}]`, {
          fontSize: '9px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#94a3b8',
        })
        .setOrigin(0, 0.5)
        .setDepth(13);

      this.add
        .text(84, cy - 11, def.name, {
          fontSize: '13px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#ffffff',
        })
        .setOrigin(0, 0.5)
        .setDepth(13);

      const costTxt = this.add
        .text(84, cy + 12, `⚡ ${def.cost}`, {
          fontSize: '13px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#fde047',
        })
        .setOrigin(0, 0.5)
        .setDepth(13);

      bg.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        this.selectedTurretType = type;
        this.selectedPadId = null;
        this.refreshAllUi();
      });

      this.turretButtons.set(type, { bg, costTxt });
    });

    // Contextual Pad Upgrade / Sell Inspector at bottom of Left Panel
    this.add
      .rectangle(100, 574, 148, 120, 0x050b1b, 0.95)
      .setStrokeStyle(1.4, 0x334155, 0.9)
      .setDepth(12);

    this.inspectorTitle = this.add
      .text(100, 526, 'CONSTRUCCIÓN', {
        fontSize: '10.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#22d3ee',
      })
      .setOrigin(0.5)
      .setDepth(13);

    this.inspectorStats = this.add
      .text(100, 554, 'Haz clic en un nodo\nlibre del anillo.', {
        fontSize: '10px',
        color: '#cbd5e1',
        align: 'center',
        lineSpacing: 3,
      })
      .setOrigin(0.5)
      .setDepth(13);

    this.upgradeBtnBg = this.add
      .rectangle(100, 588, 134, 24, 0x0e7490, 0.95)
      .setStrokeStyle(1.4, 0x22d3ee)
      .setInteractive({ useHandCursor: true })
      .setDepth(13);
    this.upgradeBtnTxt = this.add
      .text(100, 588, '⬆ MEJORAR [U]', {
        fontSize: '10px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(14);

    this.sellBtnBg = this.add
      .rectangle(100, 617, 134, 22, 0x7f1d1d, 0.9)
      .setStrokeStyle(1.2, 0xf87171)
      .setInteractive({ useHandCursor: true })
      .setDepth(13);
    this.sellBtnTxt = this.add
      .text(100, 617, '💰 VENDER [X]', {
        fontSize: '10px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#fecaca',
      })
      .setOrigin(0.5)
      .setDepth(14);

    this.upgradeBtnBg.on('pointerdown', () => {
      if (this.state === 'PLAYING' && !this.tutorialPaused) {
        this.upgradeSelectedTurret();
      }
    });
    this.sellBtnBg.on('pointerdown', () => {
      if (this.state === 'PLAYING' && !this.tutorialPaused) {
        this.sellSelectedTurret();
      }
    });
  }

  private createBottomRightSkills(): void {
    const createSkillCard = (
      cx: number,
      cy: number,
      title: string,
      hotkey: string,
      accent: number,
      iconText: string,
      onClick: () => void
    ) => {
      const bg = this.add
        .rectangle(cx, cy, 80, 96, 0x071026, 0.95)
        .setStrokeStyle(2, accent, 0.9)
        .setInteractive({ useHandCursor: true })
        .setDepth(12);

      this.add
        .text(cx, cy - 16, iconText, {
          fontSize: '26px',
        })
        .setOrigin(0.5)
        .setDepth(13);

      const badge = this.add
        .text(cx + 25, cy + 4, 'x2', {
          fontSize: '11px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#ffffff',
          backgroundColor: '#020617',
          padding: { x: 3, y: 1 },
        })
        .setOrigin(0.5)
        .setDepth(14);

      this.add
        .text(cx, cy + 25, title, {
          fontSize: '11px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#f8fafc',
        })
        .setOrigin(0.5)
        .setDepth(13);

      this.add
        .text(cx, cy + 39, `[${hotkey}]`, {
          fontSize: '10.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#93c5fd',
        })
        .setOrigin(0.5)
        .setDepth(13);

      const cd = this.add
        .text(cx, cy - 36, '', {
          fontSize: '10px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#fde047',
        })
        .setOrigin(0.5)
        .setDepth(14);

      bg.on('pointerover', () => bg.setFillStyle(0x13264d, 0.98));
      bg.on('pointerout', () => bg.setFillStyle(0x071026, 0.95));
      bg.on('pointerdown', () => {
        if (this.state === 'PLAYING' && !this.tutorialPaused) {
          onClick();
        }
      });

      return { bg, badge, cd };
    };

    this.skillCards = {
      bomb: createSkillCard(866, 594, 'BOMBA', 'Q', 0xf97316, '☄️', () => this.activateBomb()),
      emp: createSkillCard(954, 594, 'EMP', 'W', 0x8b5cf6, '⚡', () => this.activateEmp()),
      shield: createSkillCard(1042, 594, 'ESCUDO', 'E', 0x22d3ee, '🛡️', () => this.activateShield()),
    };
  }

  private setupPointerInteraction(): void {
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.state !== 'PLAYING' || this.tutorialPaused) {
        this.hoveredPadId = null;
        return;
      }
      this.hoveredPadId = this.findPadNear(pointer.x, pointer.y);
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.state !== 'PLAYING' || this.tutorialPaused) return;
      // Ignore clicks inside left sidebar, top HUD, or bottom-right skills
      if (pointer.x < 190 || pointer.y < 68 || (pointer.x > 815 && pointer.y > 535)) {
        return;
      }

      const padId = this.findPadNear(pointer.x, pointer.y);
      if (padId !== null) {
        const existing = this.turrets.get(padId);
        if (existing) {
          SoundSystem.getInstance().playButtonClick();
          this.selectedPadId = padId;
          this.refreshAllUi();
        } else {
          this.buildTurretOnPad(padId);
        }
      } else {
        this.selectedPadId = null;
        this.refreshAllUi();
      }
    });
  }

  private findPadNear(px: number, py: number): number | null {
    let bestId: number | null = null;
    let bestDist = 34;
    for (const pad of this.level.pads) {
      const d = Math.hypot(px - pad.x, py - pad.y);
      if (d <= bestDist) {
        bestDist = d;
        bestId = pad.id;
      }
    }
    return bestId;
  }

  private setupKeyboardShortcuts(): void {
    this.keyListener = (e: KeyboardEvent) => {
      if (!this.scene.isActive()) return;

      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (!this.tutorialPaused && (this.state === 'PLAYING' || this.state === 'PAUSED')) {
          SoundSystem.getInstance().playButtonClick();
          this.togglePauseModal();
        }
        return;
      }

      if (this.state !== 'PLAYING' || this.tutorialPaused) return;

      if (e.code === 'Digit1') this.selectTurretType('laser');
      else if (e.code === 'Digit2') this.selectTurretType('cannon');
      else if (e.code === 'Digit3') this.selectTurretType('electric');
      else if (e.code === 'Digit4') this.selectTurretType('missile');
      else if (e.code === 'Digit5') this.selectTurretType('ice');
      else if (e.code === 'KeyQ') this.activateBomb();
      else if (e.code === 'KeyW') this.activateEmp();
      else if (e.code === 'KeyE') this.activateShield();
      else if (e.code === 'KeyU') this.upgradeSelectedTurret();
      else if (e.code === 'KeyX') this.sellSelectedTurret();
      else if (e.code === 'Space') this.callNextWaveEarly();
    };
    window.addEventListener('keydown', this.keyListener);
  }

  private selectTurretType(type: TurretTypeId): void {
    SoundSystem.getInstance().playButtonClick();
    this.selectedTurretType = type;
    this.selectedPadId = null;
    this.refreshAllUi();
  }

  private buildTurretOnPad(padId: number, fromRemote = false, overrideType?: TurretTypeId): void {
    const pad = this.level.pads.find((p) => p.id === padId);
    if (!pad || this.turrets.has(padId)) return;

    const tType = overrideType ?? this.selectedTurretType;
    const def = TURRET_DEFS[tType];
    if (!fromRemote) {
      if (this.energy < def.cost) {
        SoundSystem.getInstance().playIncorrectClick();
        this.spawnNotice(pad.x, pad.y - 24, `Necesitas ⚡${def.cost}`, '#fb7185');
        return;
      }
      this.energy -= def.cost;
      this.selectedPadId = padId;
    }

    this.turrets.set(padId, {
      pad,
      type: tType,
      level: 1,
      totalSpent: def.cost,
      aimAngle: -Math.PI / 2,
      cooldownMs: 120,
      recoil: 0,
    });
    if (!fromRemote) {
      AchievementManager.recordStat('core_defense', 'cd_turrets', 1);
      SoundSystem.getInstance().playCoreBuild(false);
    }
    this.bursts.push({
      x: pad.x,
      y: pad.y,
      radius: 8,
      maxRadius: 42,
      color: def.color,
      ttlMs: 280,
      maxTtlMs: 280,
    });
    this.spawnNotice(pad.x, pad.y - 26, `+${def.name}`, def.colorHex);
    this.refreshAllUi();

    if (!fromRemote && this.isOnlineMatch && this.mpMode === 'coop') {
      multiplayerClient.sendAction(
        'cd_turret',
        { action: 'build', padId, type: tType },
        `Instaló torreta ${def.name}`
      );
    }
  }

  private getUpgradeCost(turret: PlacedTurret): number {
    const base = TURRET_DEFS[turret.type].cost;
    return Math.round(base * (turret.level === 1 ? 0.8 : 1.25));
  }

  private upgradeSelectedTurret(): void {
    if (this.selectedPadId === null) return;
    this.upgradeTurretByPadId(this.selectedPadId, false);
  }

  private upgradeTurretByPadId(padId: number, fromRemote = false): void {
    const turret = this.turrets.get(padId);
    if (!turret || turret.level >= 3) return;

    const cost = this.getUpgradeCost(turret);
    if (!fromRemote) {
      if (this.energy < cost) {
        SoundSystem.getInstance().playIncorrectClick();
        this.spawnNotice(turret.pad.x, turret.pad.y - 24, `Falta ⚡${cost}`, '#fb7185');
        return;
      }
      this.energy -= cost;
      SoundSystem.getInstance().playCoreBuild(true);
    }

    turret.level += 1;
    turret.totalSpent += cost;
    this.bursts.push({
      x: turret.pad.x,
      y: turret.pad.y,
      radius: 10,
      maxRadius: 48,
      color: 0xfde047,
      ttlMs: 320,
      maxTtlMs: 320,
    });
    this.spawnNotice(turret.pad.x, turret.pad.y - 28, `NV.${turret.level}!`, '#fde047');
    this.refreshAllUi();

    if (!fromRemote && this.isOnlineMatch && this.mpMode === 'coop') {
      multiplayerClient.sendAction(
        'cd_turret',
        { action: 'upgrade', padId },
        `Mejoró torreta a Nv.${turret.level}`
      );
    }
  }

  private sellSelectedTurret(): void {
    if (this.selectedPadId === null) return;
    this.sellTurretByPadId(this.selectedPadId, false);
  }

  private sellTurretByPadId(padId: number, fromRemote = false): void {
    const turret = this.turrets.get(padId);
    if (!turret) return;

    const refund = Math.round(turret.totalSpent * 0.7);
    if (!fromRemote) {
      this.energy += refund;
      SoundSystem.getInstance().playStickCoin();
      this.spawnNotice(turret.pad.x, turret.pad.y - 24, `+${refund}⚡`, '#fde047');
      this.selectedPadId = null;
    } else {
      if (this.selectedPadId === padId) this.selectedPadId = null;
      this.spawnNotice(turret.pad.x, turret.pad.y - 24, 'DESMANTELADA', '#94a3b8');
    }
    this.turrets.delete(padId);
    this.refreshAllUi();

    if (!fromRemote && this.isOnlineMatch && this.mpMode === 'coop') {
      multiplayerClient.sendAction('cd_turret', { action: 'sell', padId }, 'Desmanteló torreta');
    }
  }

  private activateBomb(fromRemote = false, remoteTx?: number, remoteTy?: number): void {
    if (!fromRemote && (this.bombCharges <= 0 || this.bombCooldownMs > 0)) {
      SoundSystem.getInstance().playIncorrectClick();
      return;
    }

    // Target densest enemy cluster, or pointer position if hovering inside arena
    let tx = typeof remoteTx === 'number' ? remoteTx : ARENA_CX + 180;
    let ty = typeof remoteTy === 'number' ? remoteTy : ARENA_CY;
    const active = this.enemies.filter((e) => !e.dead);
    if (typeof remoteTx !== 'number' && active.length > 0) {
      let bestScore = -1;
      for (const cand of active) {
        let cluster = 0;
        for (const other of active) {
          if (Math.hypot(other.x - cand.x, other.y - cand.y) <= 130) {
            cluster += 1;
          }
        }
        if (cluster > bestScore) {
          bestScore = cluster;
          tx = cand.x;
          ty = cand.y;
        }
      }
    }

    if (!fromRemote) {
      this.bombCharges -= 1;
      this.bombCooldownMs = 4500;
      AchievementManager.recordStat('core_defense', 'cd_skills', 1);
    }
    SoundSystem.getInstance().playGalagaExplosion(true);

    this.bursts.push({
      x: tx,
      y: ty,
      radius: 12,
      maxRadius: 132,
      color: 0xf97316,
      ttlMs: 420,
      maxTtlMs: 420,
    });
    this.bursts.push({
      x: tx,
      y: ty,
      radius: 8,
      maxRadius: 96,
      color: 0xfef08a,
      ttlMs: 320,
      maxTtlMs: 320,
    });

    active.forEach((enemy) => {
      if (Math.hypot(enemy.x - tx, enemy.y - ty) <= 135) {
        this.damageEnemy(enemy, 195);
      }
    });

    this.spawnNotice(tx, ty - 30, '☄️ BOMBA ORBITAL!', '#fb923c');
    this.refreshAllUi();

    if (!fromRemote && this.isOnlineMatch && this.mpMode === 'coop') {
      multiplayerClient.sendAction(
        'cd_skill',
        { skill: 'bomb', tx: Math.round(tx), ty: Math.round(ty) },
        'Lanzó Bomba Orbital ☄️'
      );
    }
  }

  private activateEmp(fromRemote = false): void {
    if (!fromRemote && (this.empCharges <= 0 || this.empCooldownMs > 0)) {
      SoundSystem.getInstance().playIncorrectClick();
      return;
    }

    if (!fromRemote) {
      this.empCharges -= 1;
      this.empCooldownMs = 6000;
      AchievementManager.recordStat('core_defense', 'cd_skills', 1);
    }
    SoundSystem.getInstance().playCoreEmp();

    this.bursts.push({
      x: ARENA_CX,
      y: ARENA_CY,
      radius: 40,
      maxRadius: 345,
      color: 0x818cf8,
      ttlMs: 480,
      maxTtlMs: 480,
    });

    const active = this.enemies.filter((e) => !e.dead);
    active.forEach((enemy) => {
      enemy.stunTimerMs = Math.max(enemy.stunTimerMs, 3500);
      this.damageEnemy(enemy, 75);
    });

    this.spawnNotice(ARENA_CX, ARENA_CY - 82, '⚡ PULSO EMP TOTAL!', '#c4b5fd');
    this.refreshAllUi();

    if (!fromRemote && this.isOnlineMatch && this.mpMode === 'coop') {
      multiplayerClient.sendAction('cd_skill', { skill: 'emp' }, 'Activó Pulso EMP ⚡');
    }
  }

  private activateShield(fromRemote = false): void {
    if (!fromRemote && (this.shieldCharges <= 0 || this.shieldCooldownMs > 0)) {
      SoundSystem.getInstance().playIncorrectClick();
      return;
    }

    if (!fromRemote) {
      this.shieldCharges -= 1;
      this.shieldCooldownMs = 9000;
      AchievementManager.recordStat('core_defense', 'cd_skills', 1);
    }
    this.coreShieldTimerMs = 8000;
    this.coreHp = Math.min(this.maxCoreHp, this.coreHp + 10);
    SoundSystem.getInstance().playCoreShield();

    this.bursts.push({
      x: ARENA_CX,
      y: ARENA_CY,
      radius: 56,
      maxRadius: 92,
      color: 0x22d3ee,
      ttlMs: 380,
      maxTtlMs: 380,
    });
    this.spawnNotice(ARENA_CX, ARENA_CY - 68, '🛡️ ESCUDO ACTIVO (+10❤️)', '#67e8f9');
    this.refreshAllUi();

    if (!fromRemote && this.isOnlineMatch && this.mpMode === 'coop') {
      multiplayerClient.sendAction('cd_skill', { skill: 'shield' }, 'Activó Escudo del Núcleo 🛡️');
    }
  }

  private callNextWaveEarly(fromRemote = false): void {
    if (this.waveActive || this.waveIndex >= this.level.waves.length) return;
    this.energy += 25;
    this.waveCountdownMs = 0;
    this.spawnNotice(ARENA_CX, 128, '+25⚡ OLEADA ADELANTADA', '#67e8f9');
    this.startNextWave();
    if (!fromRemote && this.isOnlineMatch && this.mpMode === 'coop') {
      multiplayerClient.sendAction('cd_next_wave', { wave: this.waveIndex }, 'Adelantó siguiente oleada ▶');
    }
  }

  private startNextWave(): void {
    if (this.waveIndex >= this.level.waves.length) return;
    const waveDef = this.level.waves[this.waveIndex];
    this.waveActive = true;
    this.tookDamageThisWave = false;
    this.spawnQueue = [];
    this.spawnIntervals = [];
    waveDef.groups.forEach((grp) => {
      for (let i = 0; i < grp.count; i++) {
        this.spawnQueue.push(grp.type);
        this.spawnIntervals.push(grp.intervalMs);
      }
    });
    this.totalWaveEnemies = Math.max(1, this.spawnQueue.length);
    this.enemiesClearedInWave = 0;
    this.spawnTimerMs = 180;
    SoundSystem.getInstance().playCoreWaveStart();
    this.spawnNotice(
      ARENA_CX,
      140,
      `OLEADA ${waveDef.waveNumber}/10: ${waveDef.title.toUpperCase()}`,
      this.level.accentHex
    );
    this.refreshAllUi();
  }

  private spawnEnemy(type: EnemyArchetypeDef['id']): void {
    const arch = ENEMY_ARCHETYPES[type];
    const waveHpScale = 1 + this.waveIndex * 0.17;
    const waveSpeedScale = 1 + this.waveIndex * 0.024;
    const maxHp = Math.round(
      arch.hp * waveHpScale * this.level.enemyHpScale * this.difficulty.enemyHpMult
    );
    const pathIndex = this.nextEnemyId % this.level.paths.length;
    const enemyId = this.nextEnemyId++;
    const pt = sampleLevelTrack(this.level, pathIndex, 0);
    this.enemies.push({
      id: enemyId,
      type,
      pathIndex,
      hp: maxHp,
      maxHp,
      baseSpeed: arch.speed * waveSpeedScale * this.level.enemySpeedScale * this.difficulty.enemySpeedMult,
      dist: 0,
      x: pt.x,
      y: pt.y,
      heading: pt.heading,
      rewardEnergy: Math.max(7, Math.round(arch.rewardEnergy * this.difficulty.rewardMult)),
      rewardScore: Math.round(arch.rewardScore * this.difficulty.scoreMult),
      coreDamage: arch.coreDamage,
      radius: arch.radius,
      bodyColor: arch.bodyColor,
      glowColor: arch.glowColor,
      regenPerSec: arch.regenPerSec ?? 0,
      splashResist: arch.splashResist ?? 0,
      slowTimerMs: 0,
      slowFactor: 1,
      stunTimerMs: 0,
      dead: false,
    });
  }

  private damageEnemy(enemy: ActiveEnemy, dmg: number, isSplash: boolean = false): void {
    if (enemy.dead) return;
    const effectiveDmg = isSplash && enemy.splashResist > 0
      ? Math.max(1, Math.round(dmg * (1 - enemy.splashResist)))
      : dmg;
    enemy.hp -= effectiveDmg;
    if (enemy.hp <= 0) {
      enemy.dead = true;
      this.enemiesClearedInWave += 1;
      this.killsTotal += 1;
      this.energy += enemy.rewardEnergy;
      this.score += enemy.rewardScore;
      SoundSystem.getInstance().playGalagaExplosion(enemy.type === 'overlord');

      this.bursts.push({
        x: enemy.x,
        y: enemy.y,
        radius: 6,
        maxRadius: enemy.type === 'overlord' ? 48 : 28,
        color: enemy.type === 'overlord' ? 0xe879f9 : 0xf97316,
        ttlMs: 260,
        maxTtlMs: 260,
      });
    }
  }

  private spawnNotice(x: number, y: number, text: string, color: string): void {
    const textObj = this.add
      .text(x, y, text, {
        fontSize: '12px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color,
        stroke: '#020617',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(20);
    this.notices.push({
      x,
      y,
      vy: -26,
      textObj,
      ttlMs: 950,
      maxTtlMs: 950,
    });
  }

  private refreshAllUi(): void {
    const ht = this.hudTracker;
    const hpVal = Math.max(0, this.coreHp);
    if (ht.changed('hp', hpVal)) {
      this.hpText.setText(`❤️ ${hpVal}`);
      this.hpText.setColor(this.coreHp > 35 ? '#ffffff' : '#fb7185');
    }
    if (ht.changed('energy', this.energy)) {
      this.energyText.setText(`⚡ ${this.energy}`);
    }
    if (ht.changed('score', this.score)) {
      this.scoreText.setText(`PUNTOS  ${this.score.toLocaleString()}`);
    }

    const displayWave = Math.min(this.level.waves.length, this.waveIndex + 1);
    const waveKey = `${this.level.index}|${this.difficulty.shortName}|${displayWave}`;
    if (ht.changed('waveText', waveKey)) {
      this.waveText.setText(
        `NV.${this.level.index} (${this.difficulty.shortName}) • OLEADA ${displayWave}/${this.level.waves.length}`
      );
      this.waveText.setFontSize(12);
    }

    const ratio = this.waveActive
      ? Math.min(1, this.enemiesClearedInWave / Math.max(1, this.totalWaveEnemies))
      : 0;
    const ratioQ = Math.round(ratio * 200);
    if (ht.changed('waveBar', ratioQ)) {
      this.waveBarFill.setScale(ratio, 1);
    }

    // Early wave button visibility
    const showPrep = this.state === 'PLAYING' && !this.waveActive && this.waveIndex < this.level.waves.length;
    const visKey = `${showPrep ? 1 : 0}|${this.waveActive ? 1 : 0}`;
    if (ht.changed('waveVis', visKey)) {
      this.waveStatusBanner.setVisible(showPrep || this.waveActive);
      this.earlyWaveBtnBg.setVisible(showPrep);
      this.earlyWaveBtnText.setVisible(showPrep);
    }
    if (this.waveActive) {
      const waveTitle = this.level.waves[this.waveIndex]?.title ?? '';
      const bannerTxt = `⚔️ ${waveTitle.toUpperCase()}`;
      if (ht.changed('waveBanner', bannerTxt)) {
        this.waveStatusBanner.setText(bannerTxt);
        this.waveStatusBanner.setColor(this.level.accentHex);
      }
    } else if (showPrep) {
      const sec = Math.max(0, this.waveCountdownMs / 1000).toFixed(1);
      const bannerTxt = `⏳ SIGUIENTE OLEADA EN ${sec}s`;
      if (ht.changed('waveBanner', bannerTxt)) {
        this.waveStatusBanner.setText(bannerTxt);
        this.waveStatusBanner.setColor('#fde047');
      }
    }

    // Left Turret Cards
    for (let i = 0; i < TURRET_ORDER.length; i++) {
      const type = TURRET_ORDER[i];
      const btn = this.turretButtons.get(type);
      if (!btn) continue;
      const def = TURRET_DEFS[type];
      const isSelected = this.selectedTurretType === type && this.selectedPadId === null;
      const canAfford = this.energy >= def.cost;
      const cardKey = `${isSelected ? 1 : 0}|${canAfford ? 1 : 0}`;
      if (ht.changed(`tcard_${type}`, cardKey)) {
        btn.bg.setFillStyle(isSelected ? 0x172554 : 0x0c1938, 0.96);
        btn.bg.setStrokeStyle(
          isSelected ? 2.8 : 1.5,
          isSelected ? def.color : canAfford ? 0x38bdf8 : 0x475569,
          isSelected ? 1 : canAfford ? 0.65 : 0.45
        );
        btn.costTxt.setColor(canAfford ? '#fde047' : '#fb7185');
      }
    }

    // Inspector Box
    const selTurret = this.selectedPadId !== null ? this.turrets.get(this.selectedPadId) : null;
    if (selTurret) {
      const upCost = selTurret.level < 3 ? this.getUpgradeCost(selTurret) : 0;
      const affordUp = selTurret.level < 3 && this.energy >= upCost;
      const inspKey = `sel|${selTurret.pad.id}|${selTurret.type}|${selTurret.level}|${selTurret.totalSpent}|${affordUp ? 1 : 0}`;
      if (ht.changed('inspector', inspKey)) {
        const def = TURRET_DEFS[selTurret.type];
        const refund = Math.round(selTurret.totalSpent * 0.7);
        this.inspectorTitle.setText(`${def.name}  •  NV.${selTurret.level}/3`);
        this.inspectorTitle.setColor(def.colorHex);
        const dmgVal = Math.round(def.damage * (1 + (selTurret.level - 1) * 0.48));
        this.inspectorStats.setText(`Daño: ${dmgVal}  •  Alcance: ${Math.round(def.range * (1 + (selTurret.level - 1) * 0.1))}`);

        if (selTurret.level < 3) {
          this.upgradeBtnBg.setVisible(true);
          this.upgradeBtnTxt.setVisible(true);
          this.upgradeBtnBg.setFillStyle(affordUp ? 0x0e7490 : 0x1e293b, 0.96);
          this.upgradeBtnTxt.setText(`⬆ MEJORAR ⚡${upCost}`);
          this.upgradeBtnTxt.setColor(affordUp ? '#ffffff' : '#94a3b8');
        } else {
          this.upgradeBtnBg.setVisible(true);
          this.upgradeBtnTxt.setVisible(true);
          this.upgradeBtnBg.setFillStyle(0x064e3b, 0.9);
          this.upgradeBtnTxt.setText('★ NIVEL MÁXIMO');
          this.upgradeBtnTxt.setColor('#6ee7b7');
        }

        this.sellBtnBg.setVisible(true);
        this.sellBtnTxt.setVisible(true);
        this.sellBtnTxt.setText(`💰 VENDER +${refund}⚡`);
      }
    } else {
      const inspKey = `new|${this.selectedTurretType}`;
      if (ht.changed('inspector', inspKey)) {
        const def = TURRET_DEFS[this.selectedTurretType];
        this.inspectorTitle.setText(`${def.name} (⚡${def.cost})`);
        this.inspectorTitle.setColor(def.colorHex);
        this.inspectorStats.setText('Clic en nodo libre\ndel anillo para instalar.');
        this.upgradeBtnBg.setVisible(false);
        this.upgradeBtnTxt.setVisible(false);
        this.sellBtnBg.setVisible(false);
        this.sellBtnTxt.setVisible(false);
      }
    }

    // Skill Cards
    if (this.skillCards) {
      if (ht.changed('bombCh', this.bombCharges)) {
        this.skillCards.bomb.badge.setText(`x${this.bombCharges}`);
        this.skillCards.bomb.bg.setAlpha(this.bombCharges > 0 ? 1 : 0.45);
      }
      if (ht.changed('empCh', this.empCharges)) {
        this.skillCards.emp.badge.setText(`x${this.empCharges}`);
        this.skillCards.emp.bg.setAlpha(this.empCharges > 0 ? 1 : 0.45);
      }
      if (ht.changed('shieldCh', this.shieldCharges)) {
        this.skillCards.shield.badge.setText(`x${this.shieldCharges}`);
        this.skillCards.shield.bg.setAlpha(this.shieldCharges > 0 ? 1 : 0.45);
      }

      const bombCdStr = this.bombCooldownMs > 0 ? `${(this.bombCooldownMs / 1000).toFixed(1)}s` : '';
      if (ht.changed('bombCd', bombCdStr)) this.skillCards.bomb.cd.setText(bombCdStr);

      const empCdStr = this.empCooldownMs > 0 ? `${(this.empCooldownMs / 1000).toFixed(1)}s` : '';
      if (ht.changed('empCd', empCdStr)) this.skillCards.emp.cd.setText(empCdStr);

      const shieldCdStr =
        this.coreShieldTimerMs > 0
          ? `ACTIVO ${(this.coreShieldTimerMs / 1000).toFixed(1)}s`
          : this.shieldCooldownMs > 0
          ? `${(this.shieldCooldownMs / 1000).toFixed(1)}s`
          : '';
      if (ht.changed('shieldCd', shieldCdStr)) this.skillCards.shield.cd.setText(shieldCdStr);
    }
  }

  update(_time: number, rawDelta: number): void {
    const dtMs = Math.min(rawDelta, 50);

    if (this.state === 'PLAYING' && !this.tutorialPaused) {
      AchievementManager.tickErrorFree('core_defense', dtMs);
      const simMs = dtMs * this.simSpeed;
      this.worldTime += simMs * 0.001;
      this.updateSimulation(simMs);
      this.refreshAllUi();

      if (this.isOnlineMatch) {
        this.mpTelAccum += dtMs;
        if (this.mpTelAccum >= 320) {
          this.mpTelAccum = 0;
          const displayWave = Math.min(this.level.waves.length, this.waveIndex + 1);
          multiplayerClient.sendTelemetry({
            score: this.score,
            kills: this.killsTotal,
            level: displayWave,
            hpPct: Math.round((this.coreHp / Math.max(1, this.maxCoreHp)) * 100),
            progressPct: Math.round((this.waveIndex / Math.max(1, this.level.waves.length)) * 100),
            statusLabel: `Oleada ${displayWave}/${this.level.waves.length}`,
          });
        }
      }
    } else {
      // Gentle idle core animation even while paused/tutorial open
      this.worldTime += dtMs * 0.0004;
    }

    this.renderFrame();
  }

  private updateSimulation(simMs: number): void {
    const dtSec = simMs * 0.001;

    // Cooldowns & Core Shield
    this.bombCooldownMs = Math.max(0, this.bombCooldownMs - simMs);
    this.empCooldownMs = Math.max(0, this.empCooldownMs - simMs);
    this.shieldCooldownMs = Math.max(0, this.shieldCooldownMs - simMs);
    this.coreShieldTimerMs = Math.max(0, this.coreShieldTimerMs - simMs);

    // Wave Spawner
    if (!this.waveActive) {
      if (this.waveIndex < this.level.waves.length) {
        this.waveCountdownMs -= simMs;
        if (this.waveCountdownMs <= 0) {
          this.startNextWave();
        }
      }
    } else if (this.spawnQueue.length > 0) {
      this.spawnTimerMs -= simMs;
      if (this.spawnTimerMs <= 0) {
        const nextType = this.spawnQueue.shift()!;
        const nextInterval = this.spawnIntervals.shift() ?? 900;
        this.spawnEnemy(nextType);
        this.spawnTimerMs = nextInterval;
      }
    }

    // Move Active Enemies
    for (const enemy of this.enemies) {
      if (enemy.dead) continue;

      if (enemy.stunTimerMs > 0) {
        enemy.stunTimerMs = Math.max(0, enemy.stunTimerMs - simMs);
        continue;
      }

      if (enemy.regenPerSec > 0 && enemy.slowTimerMs <= 0 && enemy.hp < enemy.maxHp) {
        enemy.hp = Math.min(enemy.maxHp, enemy.hp + enemy.regenPerSec * dtSec);
      }

      let spd = enemy.baseSpeed;
      if (enemy.slowTimerMs > 0) {
        enemy.slowTimerMs = Math.max(0, enemy.slowTimerMs - simMs);
        spd *= enemy.slowFactor;
      }

      enemy.dist += spd * dtSec;
      const sample = sampleLevelTrack(this.level, enemy.pathIndex, enemy.dist);
      enemy.x = sample.x;
      enemy.y = sample.y;
      enemy.heading = sample.heading;

      // Breach check at Central Core
      const trackLen = getLevelTrackLength(this.level, enemy.pathIndex);
      if (enemy.dist >= trackLen - 8) {
        enemy.dead = true;
        this.enemiesClearedInWave += 1;

        if (this.coreShieldTimerMs > 0) {
          SoundSystem.getInstance().playCoreShield();
          this.bursts.push({
            x: enemy.x,
            y: enemy.y,
            radius: 6,
            maxRadius: 34,
            color: 0x38bdf8,
            ttlMs: 240,
            maxTtlMs: 240,
          });
          this.spawnNotice(ARENA_CX, ARENA_CY - 48, '🛡️ BLOQUEADO!', '#67e8f9');
        } else {
          this.tookDamageThisWave = true;
          this.coreHp = Math.max(0, this.coreHp - enemy.coreDamage);
          AchievementManager.resetErrorFreeStreak('core_defense');
          SoundSystem.getInstance().playRoadCrash();
          this.cameras.main.shake(120, 0.005);
          this.bursts.push({
            x: ARENA_CX,
            y: ARENA_CY,
            radius: 12,
            maxRadius: 68,
            color: 0xf43f5e,
            ttlMs: 280,
            maxTtlMs: 280,
          });
          this.spawnNotice(ARENA_CX, ARENA_CY - 48, `-${enemy.coreDamage} ❤️`, '#fb7185');

          if (this.coreHp <= 0) {
            this.triggerEndState(false);
            return;
          }
        }
      }
    }

    // Prune dead enemies in-place & build O(1) id map for projectiles
    const aiStart = performance.now();
    this.enemyById.clear();
    for (let ei = this.enemies.length - 1; ei >= 0; ei--) {
      const e = this.enemies[ei];
      if (e.dead) {
        swapRemove(this.enemies, ei);
      } else {
        this.enemyById.set(e.id, e);
      }
    }

    // Turret Targeting & Firing
    this.turrets.forEach((turret) => {
      const def = TURRET_DEFS[turret.type];
      const levelMult = 1 + (turret.level - 1) * 0.48;
      const effRange = def.range * (1 + (turret.level - 1) * 0.1);
      const effRate = def.fireRateMs / (1 + (turret.level - 1) * 0.16);
      const effDmg = Math.round(def.damage * levelMult);

      turret.recoil = Math.max(0, turret.recoil - dtSec * 4.5);
      turret.cooldownMs = Math.max(0, turret.cooldownMs - simMs);

      // Select enemy furthest along the path within elliptical arena distance (zero Math.hypot)
      let target: ActiveEnemy | null = null;
      let bestProgress = -1;
      const effRangeSq = effRange * effRange;
      for (let ei = 0; ei < this.enemies.length; ei++) {
        const enemy = this.enemies[ei];
        if (enemy.dead) continue;
        const dx = enemy.x - turret.pad.x;
        const dy = (enemy.y - turret.pad.y) * 1.24; // perspective-adjusted range
        if (dx * dx + dy * dy <= effRangeSq && enemy.dist > bestProgress) {
          bestProgress = enemy.dist;
          target = enemy;
        }
      }

      if (target) {
        turret.aimAngle = Math.atan2(target.y - (turret.pad.y - 8), target.x - turret.pad.x);
        if (turret.cooldownMs <= 0) {
          turret.cooldownMs = effRate;
          turret.recoil = 1;
          this.fireTurret(turret, target, effDmg);
        }
      }
    });
    PerformanceMonitor.recordAiTime(performance.now() - aiStart);

    // Update Projectiles in-place (zero array allocations)
    for (let pi = this.projectiles.length - 1; pi >= 0; pi--) {
      const p = this.projectiles[pi];
      p.lifeMs -= simMs;
      if (p.lifeMs <= 0) {
        swapRemove(this.projectiles, pi);
        continue;
      }

      const rawTarget = this.enemyById.get(p.targetId);
      const target = rawTarget && !rawTarget.dead ? rawTarget : undefined;
      if (target) {
        const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
        const angle = Math.atan2(target.y - p.y, target.x - p.x);
        p.vx = Math.cos(angle) * speed;
        p.vy = Math.sin(angle) * speed;
      }

      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;

      // Fast squared-distance collision check
      let hitEnemy: ActiveEnemy | undefined;
      if (target) {
        const tdx = target.x - p.x;
        const tdy = target.y - p.y;
        const tr = target.radius + 12;
        if (tdx * tdx + tdy * tdy <= tr * tr) {
          hitEnemy = target;
        }
      }
      if (!hitEnemy) {
        for (let ei = 0; ei < this.enemies.length; ei++) {
          const e = this.enemies[ei];
          if (e.dead) continue;
          const edx = e.x - p.x;
          const edy = e.y - p.y;
          const er = e.radius + 9;
          if (edx * edx + edy * edy <= er * er) {
            hitEnemy = e;
            break;
          }
        }
      }

      if (hitEnemy) {
        if (p.splashRadius > 0) {
          this.bursts.push({
            x: p.x,
            y: p.y,
            radius: 8,
            maxRadius: p.splashRadius,
            color: p.kind === 'ice' ? 0x7dd3fc : 0xf97316,
            ttlMs: 260,
            maxTtlMs: 260,
          });
          if (p.kind === 'missile') {
            SoundSystem.getInstance().playGalagaExplosion(false);
          }
          const splashSq = p.splashRadius * p.splashRadius;
          for (let ei = 0; ei < this.enemies.length; ei++) {
            const e = this.enemies[ei];
            if (e.dead) continue;
            const sdx = e.x - p.x;
            const sdy = e.y - p.y;
            if (sdx * sdx + sdy * sdy <= splashSq) {
              if (p.slowFactor < 1) {
                e.slowFactor = Math.min(e.slowFactor, p.slowFactor);
                e.slowTimerMs = Math.max(e.slowTimerMs, p.slowDurationMs);
              }
              this.damageEnemy(e, p.damage, true);
            }
          }
        } else {
          this.bursts.push({
            x: p.x,
            y: p.y,
            radius: 4,
            maxRadius: 20,
            color: p.color,
            ttlMs: 160,
            maxTtlMs: 160,
          });
          this.damageEnemy(hitEnemy, p.damage);
        }
        swapRemove(this.projectiles, pi);
      }
    }

    // Update Beams, Bursts & Notices in-place
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.ttlMs -= simMs;
      if (b.ttlMs <= 0) swapRemove(this.beams, i);
    }
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.ttlMs -= simMs;
      const t = 1 - Math.max(0, b.ttlMs) / b.maxTtlMs;
      b.radius = b.maxRadius * (0.25 + 0.75 * t);
      if (b.ttlMs <= 0) swapRemove(this.bursts, i);
    }
    for (let i = this.notices.length - 1; i >= 0; i--) {
      const n = this.notices[i];
      n.ttlMs -= simMs;
      n.y += n.vy * dtSec;
      n.textObj.setPosition(n.x, n.y);
      n.textObj.setAlpha(Math.max(0, n.ttlMs / n.maxTtlMs));
      if (n.ttlMs <= 0) {
        n.textObj.destroy();
        swapRemove(this.notices, i);
      }
    }

    // Check Wave Completion
    if (this.waveActive && this.spawnQueue.length === 0 && this.enemies.length === 0) {
      this.waveActive = false;
      AchievementManager.recordStat('core_defense', 'cd_waves', 1);
      const completedWave = this.level.waves[this.waveIndex];
      const waveBonus = Math.round(completedWave.clearBonusEnergy * this.level.waveEnergyBonusScale);
      this.energy += waveBonus;
      this.score += Math.round(300 * completedWave.waveNumber * this.difficulty.scoreMult);

      TelemetryService.getInstance().logEvent('OBJECTIVE_COMPLETED', {
        game: 'core_defense',
        level: this.level.id,
        wave: completedWave.waveNumber,
        score: this.score,
        coreHp: this.coreHp,
      });

      this.waveIndex += 1;
      if (this.isOnlineMatch && this.mpMode === 'versus' && !this.tookDamageThisWave) {
        multiplayerClient.sendAction(
          'cd_surge',
          { count: 2, wave: completedWave.waveNumber },
          'Oleada limpia: ¡envió +2 drones de presión!'
        );
      }
      if (this.waveIndex >= this.level.waves.length) {
        this.triggerEndState(true);
      } else {
        SoundSystem.getInstance().playTrialComplete();
        this.waveCountdownMs = 4600;
        this.spawnNotice(
          ARENA_CX,
          140,
          `✓ OLEADA SUPERADA (+${waveBonus}⚡)`,
          '#34d399'
        );
      }
    }
  }

  private fireTurret(turret: PlacedTurret, target: ActiveEnemy, dmg: number): void {
    const startX = turret.pad.x + Math.cos(turret.aimAngle) * 18;
    const startY = turret.pad.y - 8 + Math.sin(turret.aimAngle) * 18;
    const def = TURRET_DEFS[turret.type];

    if (turret.type === 'laser') {
      SoundSystem.getInstance().playCoreLaser();
      this.beams.push({
        kind: 'laser',
        points: [
          { x: startX, y: startY },
          { x: target.x, y: target.y },
        ],
        color: def.color,
        ttlMs: 140,
        maxTtlMs: 140,
      });
      this.bursts.push({
        x: target.x,
        y: target.y,
        radius: 5,
        maxRadius: 22,
        color: 0xf0abfc,
        ttlMs: 150,
        maxTtlMs: 150,
      });
      this.damageEnemy(target, dmg);
    } else if (turret.type === 'electric') {
      SoundSystem.getInstance().playCoreElectric();
      const maxChains = def.chainCount + (turret.level - 1);
      const hitSet = new Set<number>([target.id]);
      const pts: { x: number; y: number }[] = [
        { x: turret.pad.x, y: turret.pad.y - 14 },
        { x: target.x, y: target.y },
      ];
      this.damageEnemy(target, dmg);

      let curr = target;
      for (let c = 1; c < maxChains; c++) {
        let nextTarget: ActiveEnemy | null = null;
        let minDist = 135;
        for (const cand of this.enemies) {
          if (!cand.dead && !hitSet.has(cand.id)) {
            const d = Math.hypot(cand.x - curr.x, cand.y - curr.y);
            if (d <= minDist) {
              minDist = d;
              nextTarget = cand;
            }
          }
        }
        if (!nextTarget) break;
        hitSet.add(nextTarget.id);
        pts.push({ x: nextTarget.x, y: nextTarget.y });
        nextTarget.slowFactor = Math.min(nextTarget.slowFactor, def.slowFactor);
        nextTarget.slowTimerMs = Math.max(nextTarget.slowTimerMs, def.slowDurationMs);
        this.damageEnemy(nextTarget, Math.round(dmg * 0.72));
        curr = nextTarget;
      }

      this.beams.push({
        kind: 'lightning',
        points: pts,
        color: 0x93c5fd,
        ttlMs: 170,
        maxTtlMs: 170,
      });
    } else if (turret.type === 'cannon') {
      SoundSystem.getInstance().playCoreCannon();
      const speed = 520;
      this.projectiles.push({
        x: startX,
        y: startY,
        vx: Math.cos(turret.aimAngle) * speed,
        vy: Math.sin(turret.aimAngle) * speed,
        targetId: target.id,
        damage: dmg,
        splashRadius: 0,
        slowFactor: 1,
        slowDurationMs: 0,
        kind: 'cannon',
        color: 0x38bdf8,
        lifeMs: 1200,
      });
    } else if (turret.type === 'missile') {
      SoundSystem.getInstance().playCoreMissile();
      const speed = 360;
      this.projectiles.push({
        x: startX,
        y: startY,
        vx: Math.cos(turret.aimAngle) * speed,
        vy: Math.sin(turret.aimAngle) * speed,
        targetId: target.id,
        damage: dmg,
        splashRadius: def.splashRadius + (turret.level - 1) * 12,
        slowFactor: 1,
        slowDurationMs: 0,
        kind: 'missile',
        color: 0xfbbf24,
        lifeMs: 1600,
      });
    } else {
      SoundSystem.getInstance().playCoreIce();
      const speed = 410;
      this.projectiles.push({
        x: startX,
        y: startY,
        vx: Math.cos(turret.aimAngle) * speed,
        vy: Math.sin(turret.aimAngle) * speed,
        targetId: target.id,
        damage: dmg,
        splashRadius: def.splashRadius + (turret.level - 1) * 10,
        slowFactor: def.slowFactor,
        slowDurationMs: def.slowDurationMs + (turret.level - 1) * 450,
        kind: 'ice',
        color: 0x7dd3fc,
        lifeMs: 1400,
      });
    }
  }

  private renderFrame(): void {
    const { width, height } = this.scale;
    const fellowAlpha = Math.max(0.28, (GameConfig.clinical.fellowEyeContrast / 100) * 0.85);

    // 1. Backdrop & Orbital Track
    this.backdropGraphics.clear();
    drawCoreArenaBackdrop(this.backdropGraphics, width, height, this.worldTime, fellowAlpha, this.level);

    // 2. Central Core + Turret Pads + Built Turrets
    this.arenaGraphics.clear();

    // Range preview ellipse when hovering empty pad or selecting a built turret
    if (this.hoveredPadId !== null && !this.turrets.has(this.hoveredPadId)) {
      const hPad = this.level.pads.find((p) => p.id === this.hoveredPadId);
      const def = TURRET_DEFS[this.selectedTurretType];
      if (hPad) {
        this.arenaGraphics.fillStyle(def.color, 0.08);
        this.arenaGraphics.fillEllipse(hPad.x, hPad.y, def.range * 2, def.range * 1.6);
        this.arenaGraphics.lineStyle(1.6, def.color, 0.65);
        this.arenaGraphics.strokeEllipse(hPad.x, hPad.y, def.range * 2, def.range * 1.6);
      }
    } else if (this.selectedPadId !== null && this.turrets.has(this.selectedPadId)) {
      const sel = this.turrets.get(this.selectedPadId)!;
      const def = TURRET_DEFS[sel.type];
      const r = def.range * (1 + (sel.level - 1) * 0.1);
      this.arenaGraphics.fillStyle(def.color, 0.08);
      this.arenaGraphics.fillEllipse(sel.pad.x, sel.pad.y, r * 2, r * 1.6);
      this.arenaGraphics.lineStyle(1.6, def.color, 0.72);
      this.arenaGraphics.strokeEllipse(sel.pad.x, sel.pad.y, r * 2, r * 1.6);
    }

    drawCentralCore(
      this.arenaGraphics,
      this.worldTime,
      Math.max(0, this.coreHp / this.maxCoreHp),
      this.coreShieldTimerMs
    );

    const selDef = TURRET_DEFS[this.selectedTurretType];
    const canAffordSel = this.energy >= selDef.cost;
    this.level.pads.forEach((pad) => {
      const placed = this.turrets.get(pad.id);
      if (placed) {
        drawBuiltTurret(
          this.arenaGraphics,
          pad.x,
          pad.y,
          placed.type,
          placed.level,
          placed.aimAngle,
          placed.recoil,
          this.selectedPadId === pad.id,
          this.worldTime
        );
      } else {
        drawEmptyTurretPad(
          this.arenaGraphics,
          pad.x,
          pad.y,
          this.hoveredPadId === pad.id,
          canAffordSel,
          selDef.color,
          this.worldTime
        );
      }
    });

    // 3. Enemies, Beams, Projectiles, Explosions
    this.fxGraphics.clear();
    for (const enemy of this.enemies) {
      drawCyberDroneEnemy(
        this.fxGraphics,
        enemy.x,
        enemy.y,
        enemy.heading,
        enemy.radius,
        enemy.bodyColor,
        enemy.glowColor,
        enemy.hp / enemy.maxHp,
        enemy.slowTimerMs > 0,
        enemy.stunTimerMs > 0,
        this.worldTime
      );
    }

    for (const beam of this.beams) {
      const alpha = Math.max(0, beam.ttlMs / beam.maxTtlMs);
      if (beam.kind === 'laser' && beam.points.length >= 2) {
        const [a, b] = beam.points;
        this.fxGraphics.lineStyle(7, beam.color, 0.35 * alpha);
        this.fxGraphics.beginPath();
        this.fxGraphics.moveTo(a.x, a.y);
        this.fxGraphics.lineTo(b.x, b.y);
        this.fxGraphics.strokePath();

        this.fxGraphics.lineStyle(2.6, 0xfdf4ff, 0.96 * alpha);
        this.fxGraphics.beginPath();
        this.fxGraphics.moveTo(a.x, a.y);
        this.fxGraphics.lineTo(b.x, b.y);
        this.fxGraphics.strokePath();
      } else if (beam.points.length >= 2) {
        this.fxGraphics.lineStyle(3.2, beam.color, 0.92 * alpha);
        this.fxGraphics.beginPath();
        beam.points.forEach((pt, idx) => {
          if (idx === 0) {
            this.fxGraphics.moveTo(pt.x, pt.y);
          } else {
            const prev = beam.points[idx - 1];
            const midX = (prev.x + pt.x) / 2 + (Math.random() - 0.5) * 18;
            const midY = (prev.y + pt.y) / 2 + (Math.random() - 0.5) * 18;
            this.fxGraphics.lineTo(midX, midY);
            this.fxGraphics.lineTo(pt.x, pt.y);
          }
        });
        this.fxGraphics.strokePath();
      }
    }

    for (const p of this.projectiles) {
      if (p.kind === 'missile') {
        const a = Math.atan2(p.vy, p.vx);
        this.fxGraphics.lineStyle(5, 0xf97316, 0.55);
        this.fxGraphics.beginPath();
        this.fxGraphics.moveTo(p.x - Math.cos(a) * 14, p.y - Math.sin(a) * 14);
        this.fxGraphics.lineTo(p.x, p.y);
        this.fxGraphics.strokePath();

        this.fxGraphics.fillStyle(0xfef08a, 1);
        this.fxGraphics.fillCircle(p.x, p.y, 4.8);
      } else if (p.kind === 'ice') {
        this.fxGraphics.fillStyle(0x7dd3fc, 0.95);
        this.fxGraphics.fillCircle(p.x, p.y, 5.5);
        this.fxGraphics.fillStyle(0xffffff, 0.95);
        this.fxGraphics.fillCircle(p.x, p.y, 2.5);
      } else {
        this.fxGraphics.fillStyle(0x38bdf8, 0.95);
        this.fxGraphics.fillCircle(p.x, p.y, 4.5);
        this.fxGraphics.fillStyle(0xe0f2fe, 1);
        this.fxGraphics.fillCircle(p.x, p.y, 2.2);
      }
    }

    for (const burst of this.bursts) {
      const alpha = Math.max(0, burst.ttlMs / burst.maxTtlMs);
      this.fxGraphics.fillStyle(burst.color, 0.28 * alpha);
      this.fxGraphics.fillCircle(burst.x, burst.y, burst.radius);
      this.fxGraphics.lineStyle(2.6, burst.color, 0.92 * alpha);
      this.fxGraphics.strokeCircle(burst.x, burst.y, burst.radius);
    }
  }

  private destroyModal(): void {
    this.modalObjects.forEach((o) => {
      if (o && o.active) o.destroy();
    });
    this.modalObjects = [];
  }

  private togglePauseModal(): void {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      this.openModal(
        'PAUSA TÁCTICA',
        `Oleada actual: ${Math.min(10, this.waveIndex + 1)}/10  •  Puntos: ${this.score.toLocaleString()}`,
        0x38bdf8,
        [
          {
            label: '▶ REANUDAR PARTIDA',
            color: 0x0284c7,
            onClick: () => {
              this.destroyModal();
              this.state = 'PLAYING';
            },
          },
          {
            label: '🔄 REINICIAR DESDE OLEADA 1',
            color: 0x334155,
            onClick: () => this.scene.restart(),
          },
          {
            label: '← CAMBIAR SECTOR / MENÚ',
            color: 0x1e293b,
            onClick: () => this.scene.start('CoreDefenseWelcomeScene'),
          },
        ]
      );
    } else if (this.state === 'PAUSED') {
      this.destroyModal();
      this.state = 'PLAYING';
    }
  }

  private triggerEndState(victory: boolean): void {
    this.state = victory ? 'VICTORY' : 'DEFEAT';
    const reachedWave = victory
      ? this.level.waves.length
      : Math.min(this.level.waves.length, this.waveIndex + 1);
    const totalBonus = victory ? Math.round(this.coreHp * 15 * this.difficulty.scoreMult) : 0;
    this.score += totalBonus;

    saveCoreDefenseRecord(this.score, reachedWave, victory, this.level.id);
    TelemetryService.getInstance().logEvent('SESSION_COMPLETED', {
      game: 'core_defense',
      level: this.level.id,
      difficulty: this.difficulty.id,
      victory,
      waveReached: reachedWave,
      score: this.score,
      kills: this.killsTotal,
    });

    if (this.isOnlineMatch) {
      multiplayerClient.finishRun({
        score: this.score,
        kills: this.killsTotal,
        level: reachedWave,
        hpPct: victory ? Math.round((this.coreHp / Math.max(1, this.maxCoreHp)) * 100) : 0,
        progressPct: victory
          ? 100
          : Math.round((reachedWave / Math.max(1, this.level.waves.length)) * 100),
        eliminated: !victory,
        coopSuccess: this.mpMode === 'coop' ? victory : undefined,
        statusLabel: victory ? 'Bastión salvado' : 'Núcleo destruido',
      });
    }

    if (victory) {
      AchievementManager.recordStat('core_defense', 'cd_wins', 1);
      SoundSystem.getInstance().playDashWin();

      const nextLevel = CORE_LEVELS.find((l) => l.index === this.level.index + 1);
      if (!nextLevel && !this.isOnlineMatch) {
        CORE_DEFENSE_SESSION.carryScore = this.score;
        const alertBanner = this.add
          .text(
            this.scale.width / 2,
            152,
            '⚠️ ¡ALERTA OMEGA! EL ARQUITECTO SE APROXIMA...',
            {
              fontSize: '16px',
              fontStyle: 'bold',
              fontFamily: 'monospace',
              color: '#fb7185',
              backgroundColor: '#050b18',
              padding: { x: 14, y: 6 },
            }
          )
          .setOrigin(0.5)
          .setDepth(45);

        let launched = false;
        const launchBoss = () => {
          if (launched || !this.scene.isActive()) return;
          launched = true;
          this.scene.start('CoreDefenseBossScene');
        };

        this.time.delayedCall(2500, launchBoss);

        this.openModal(
          '¡VÓRTICE OMEGA SUPERADO!',
          `¡Nivel 5 completado en ${this.difficulty.name}!\nPuntuación acumulada: ${this.score.toLocaleString()} (se transfiere al combate final).\n\n⚠️ INICIANDO COMBATE CONTRA EL JEFE FINAL...`,
          0xf43f5e,
          [
            {
              label: '⚔️ ENFRENTAR AL JEFE FINAL ▶',
              color: 0xe11d48,
              onClick: launchBoss,
            },
            {
              label: '← MENÚ DE CORE DEFENSE',
              color: 0x1e293b,
              onClick: () => {
                launched = true;
                CORE_DEFENSE_SESSION.carryScore = 0;
                this.scene.start('CoreDefenseWelcomeScene');
              },
            },
          ]
        );
        this.modalObjects.push(alertBanner);
        return;
      }

      const actions: Array<{ label: string; color: number; onClick: () => void }> = [
        {
          label: `▶ SIGUIENTE: ${nextLevel.shortName}`,
          color: 0x059669,
          onClick: () => {
            CORE_DEFENSE_SESSION.levelId = nextLevel.id;
            this.scene.restart();
          },
        },
        {
          label: '🔄 REPETIR NIVEL',
          color: 0x0e7490,
          onClick: () => this.scene.restart(),
        },
        {
          label: '← MENÚ DE CORE DEFENSE',
          color: 0x1e293b,
          onClick: () => this.scene.start('CoreDefenseWelcomeScene'),
        },
      ];

      this.openModal(
        `¡${this.level.name.toUpperCase()} SUPERADO!`,
        `Completaste las 10 oleadas en ${this.difficulty.name}.\nPuntuación Final: ${this.score.toLocaleString()}  •  Bajas: ${this.killsTotal}  •  Bonus Integridad: +${totalBonus}`,
        0x34d399,
        actions
      );
    } else {
      SoundSystem.getInstance().playArkanoidGameOver();
      this.openModal(
        'NÚCLEO DESTRUIDO',
        `${this.level.name} (${this.difficulty.name}) — Caído en Oleada ${reachedWave}/10.\nPuntuación: ${this.score.toLocaleString()}  •  Drones Eliminados: ${this.killsTotal}`,
        0xf43f5e,
        [
          {
            label: '🔄 REINTENTAR SECTOR',
            color: 0xe11d48,
            onClick: () => this.scene.restart(),
          },
          {
            label: '← CAMBIAR NIVEL / DIFICULTAD',
            color: 0x1e293b,
            onClick: () => this.scene.start('CoreDefenseWelcomeScene'),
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
      .rectangle(cx, cy, width, height, 0x020617, 0.8)
      .setScrollFactor(0)
      .setDepth(90)
      .setInteractive();

    const panel = this.add
      .rectangle(cx, cy, 480, 300, 0x091326, 0.98)
      .setStrokeStyle(2.5, accent)
      .setScrollFactor(0)
      .setDepth(91);

    const titleTxt = this.add
      .text(cx, cy - 104, title, {
        fontSize: '24px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(92);

    const bodyTxt = this.add
      .text(cx, cy - 48, body, {
        fontSize: '12.5px',
        color: '#cbd5e1',
        align: 'center',
        lineSpacing: 5,
        wordWrap: { width: 420 },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(92);

    this.modalObjects.push(scrim, panel, titleTxt, bodyTxt);

    actions.forEach((act, idx) => {
      const by = cy + 20 + idx * 46;
      const btnBg = this.add
        .rectangle(cx, by, 320, 38, act.color, 1)
        .setStrokeStyle(1.6, accent)
        .setInteractive({ useHandCursor: true })
        .setScrollFactor(0)
        .setDepth(92);
      const btnTxt = this.add
        .text(cx, by, act.label, {
          fontSize: '13px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#ffffff',
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(93);

      btnBg.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        act.onClick();
      });

      this.modalObjects.push(btnBg, btnTxt);
    });
  }

  private setupOnlineRelay(): void {
    if (this.mpRelayUnsub) {
      this.mpRelayUnsub();
    }
    this.mpRelayUnsub = multiplayerClient.onActionRelay((relay) => {
      if (this.state !== 'PLAYING') return;
      if (relay.kind === 'cd_turret' && this.mpMode === 'coop') {
        const action = String(relay.payload?.action ?? '');
        const padId = Number(relay.payload?.padId);
        if (!Number.isFinite(padId)) return;
        if (action === 'build') {
          const tType = relay.payload?.type as TurretTypeId;
          if (tType && TURRET_DEFS[tType]) {
            this.buildTurretOnPad(padId, true, tType);
          }
        } else if (action === 'upgrade') {
          this.upgradeTurretByPadId(padId, true);
        } else if (action === 'sell') {
          this.sellTurretByPadId(padId, true);
        }
      } else if (relay.kind === 'cd_skill' && this.mpMode === 'coop') {
        const skill = String(relay.payload?.skill ?? '');
        if (skill === 'bomb') {
          this.activateBomb(
            true,
            typeof relay.payload?.tx === 'number' ? relay.payload.tx : undefined,
            typeof relay.payload?.ty === 'number' ? relay.payload.ty : undefined
          );
        } else if (skill === 'emp') {
          this.activateEmp(true);
        } else if (skill === 'shield') {
          this.activateShield(true);
        }
      } else if (relay.kind === 'cd_next_wave' && this.mpMode === 'coop') {
        this.callNextWaveEarly(true);
      } else if (relay.kind === 'cd_surge' && this.mpMode === 'versus') {
        const count = Math.min(3, Math.max(1, Number(relay.payload?.count) || 2));
        for (let i = 0; i < count; i += 1) {
          this.spawnEnemy('interceptor');
        }
        this.totalWaveEnemies += count;
        this.spawnNotice(
          ARENA_CX,
          158,
          `⚠️ ¡${relay.playerName} envió +${count} drones de sobrecarga!`,
          '#fb7185'
        );
      }
    });
  }
}
