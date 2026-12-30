import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SoundSystem } from '../systems/SoundSystem';
import { AchievementManager } from '../systems/AchievementManager';
import { TelemetryService } from '../telemetry/TelemetryService';
import { multiplayerClient } from '../../services/multiplayerClient';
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
  saveCoreDefenseBossRecord,
} from './coreDefenseData';
import {
  drawBuiltTurret,
  drawCentralCore,
  drawCoreArenaBackdrop,
  drawCyberDroneEnemy,
  drawEmptyTurretPad,
  drawTurretCardIcon,
} from './coreDefenseRenderer';

type DichopticKind = 'fused' | 'red_only' | 'cyan_only';
type BossSceneState = 'PLAYING' | 'PAUSED' | 'VICTORY' | 'DEFEAT';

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
  targetBoss: boolean;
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
  kind: 'laser' | 'lightning' | 'ion';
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

interface BinocularBeacon {
  id: number;
  kind: DichopticKind;
  orbitAngle: number;
  orbitSpeed: number;
  orbitRx: number;
  orbitRy: number;
  wobblePhase: number;
  x: number;
  y: number;
}

interface BossClone {
  id: number;
  kind: DichopticKind;
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  phase: number;
}

interface BossPlasmaOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  dead: boolean;
}

export class CoreDefenseBossScene extends Phaser.Scene {
  private level!: CoreLevelDef;
  private difficulty!: CoreDifficultyDef;
  private state: BossSceneState = 'PLAYING';
  private simSpeed: 1 | 2 = 1;
  private worldTime = 0;

  // Core Resources
  private coreHp = 100;
  private maxCoreHp = 100;
  private energy = 460;
  private score = 0;
  private killsTotal = 0;

  // Boss Entity State ("EL ARQUITECTO OMEGA")
  private bossHp = 3800;
  private bossMaxHp = 3800;
  private bossPhase: 1 | 2 | 3 = 1;
  private bossX = ARENA_CX;
  private bossY = 210;
  private bossHeading = 0;
  private bossParamTime = 0;
  private bossShieldSeals = 3;
  private bossMaxShieldSeals = 3;
  private bossVulnerableMs = 0;
  private bossStunMs = 0;
  private bossSlowMs = 0;
  private bossSlowFactor = 1;
  private bossHitFlashMs = 0;
  private manualIonCooldownMs = 0;
  private orbFireTimerMs = 4200;

  // Dichoptic Binocular Subsystems
  private beacons: BinocularBeacon[] = [];
  private clones: BossClone[] = [];
  private cloneSplitActive = false;
  private cloneSplitTimerMs = 0;
  private nextCloneSplitMs = 10500;
  private vergencePhase = 0;
  private vergenceCooldownMs = 0;
  private plasmaOrbs: BossPlasmaOrb[] = [];

  // Escort Drones Spawner
  private escortTimerMs = 3600;
  private escortCounter = 0;
  private nextEnemyId = 1;

  // Tactical Skills [Q] [W] [E]
  private bombCharges = 3;
  private empCharges = 2;
  private shieldCharges = 2;
  private bombCooldownMs = 0;
  private empCooldownMs = 0;
  private shieldCooldownMs = 0;
  private coreShieldTimerMs = 0;

  // Turrets & Combat Effects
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
  private bossGraphics!: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private uiIconGraphics!: Phaser.GameObjects.Graphics;
  private vergenceGraphics!: Phaser.GameObjects.Graphics;

  // HUD Elements
  private hpText!: Phaser.GameObjects.Text;
  private energyText!: Phaser.GameObjects.Text;
  private bossTitleText!: Phaser.GameObjects.Text;
  private bossHpFill!: Phaser.GameObjects.Rectangle;
  private bossShieldText!: Phaser.GameObjects.Text;
  private patternBannerText!: Phaser.GameObjects.Text;
  private vergenceBtnBg!: Phaser.GameObjects.Rectangle;
  private vergenceStatusText!: Phaser.GameObjects.Text;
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

  // Bottom-Right Skill Cards
  private skillCards: {
    bomb: { bg: Phaser.GameObjects.Rectangle; badge: Phaser.GameObjects.Text; cd: Phaser.GameObjects.Text };
    emp: { bg: Phaser.GameObjects.Rectangle; badge: Phaser.GameObjects.Text; cd: Phaser.GameObjects.Text };
    shield: { bg: Phaser.GameObjects.Rectangle; badge: Phaser.GameObjects.Text; cd: Phaser.GameObjects.Text };
  } | null = null;

  private modalObjects: Phaser.GameObjects.GameObject[] = [];
  private keyListener?: (e: KeyboardEvent) => void;
  private contrastHandler?: () => void;
  private hudTracker = new DirtyHudTracker();

  constructor() {
    super({ key: 'CoreDefenseBossScene' });
  }

  create(): void {
    this.hudTracker.reset();
    this.resetBossState();
    this.createGraphicsLayers();
    this.createTopBossHud();
    this.createLeftTurretSidebar();
    this.createBottomRightSkills();
    this.setupPointerInteraction();
    this.setupKeyboardShortcuts();
    this.spawnBeaconTriad();
    this.refreshAllUi();

    SoundSystem.getInstance().playCoreWaveStart();
    this.spawnNotice(
      ARENA_CX,
      ARENA_CY - 125,
      '⚠️ JEFE FINAL: EL ARQUITECTO OMEGA',
      '#fb7185'
    );

    TelemetryService.getInstance().logEvent('SESSION_STARTED', {
      game: 'core_defense_boss',
      level: 'omega_boss',
      difficulty: this.difficulty.id,
      clinicalConfig: GameConfig.clinical,
    });

    this.contrastHandler = () => {
      // Live refresh handled every frame via getFellowAlpha()
    };
    window.addEventListener('clinical-settings-changed', this.contrastHandler);

    this.events.once('shutdown', () => {
      if (this.keyListener) {
        window.removeEventListener('keydown', this.keyListener);
      }
      if (this.contrastHandler) {
        window.removeEventListener('clinical-settings-changed', this.contrastHandler);
      }
      this.destroyModal();
    });
  }

  private resetBossState(): void {
    this.level = CORE_LEVELS[4]; // Level 5 Omega Vortex dual-track arena
    this.difficulty =
      CORE_DIFFICULTIES.find((d) => d.id === CORE_DEFENSE_SESSION.difficultyId) ??
      CORE_DIFFICULTIES[1];

    this.state = 'PLAYING';
    this.simSpeed = 1;
    this.worldTime = 0;

    this.coreHp = this.difficulty.startingCoreHp;
    this.maxCoreHp = this.difficulty.startingCoreHp;
    this.energy = Math.max(520, this.difficulty.startingEnergy + 260);
    this.score = CORE_DEFENSE_SESSION.carryScore || 0;
    CORE_DEFENSE_SESSION.carryScore = 0;
    this.killsTotal = 0;

    this.bossMaxHp = Math.round(3200 * this.difficulty.enemyHpMult);
    this.bossHp = this.bossMaxHp;
    this.bossPhase = 1;
    this.bossParamTime = 0;
    this.bossX = ARENA_CX;
    this.bossY = 200;
    this.bossHeading = 0;
    this.bossShieldSeals = 3;
    this.bossMaxShieldSeals = 3;
    this.bossVulnerableMs = 0;
    this.bossStunMs = 0;
    this.bossSlowMs = 0;
    this.bossSlowFactor = 1;
    this.bossHitFlashMs = 0;
    this.manualIonCooldownMs = 0;
    this.orbFireTimerMs = 4200;

    this.beacons = [];
    this.clones = [];
    this.cloneSplitActive = false;
    this.cloneSplitTimerMs = 0;
    this.nextCloneSplitMs = 10500;
    this.vergencePhase = 0;
    this.vergenceCooldownMs = 0;
    this.plasmaOrbs = [];

    this.escortTimerMs = 3600;
    this.escortCounter = 0;
    this.nextEnemyId = 1;

    this.bombCharges = Math.max(2, this.difficulty.bombCharges);
    this.empCharges = Math.max(2, this.difficulty.empCharges);
    this.shieldCharges = Math.max(2, this.difficulty.shieldCharges);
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

  private getFellowAlpha(): number {
    return Math.max(0.28, (GameConfig.clinical.fellowEyeContrast / 100) * 0.92);
  }

  private createGraphicsLayers(): void {
    this.backdropGraphics = this.add.graphics().setDepth(1);
    this.arenaGraphics = this.add.graphics().setDepth(4);
    this.bossGraphics = this.add.graphics().setDepth(7);
    this.fxGraphics = this.add.graphics().setDepth(9);
    this.uiIconGraphics = this.add.graphics().setDepth(14);
    this.vergenceGraphics = this.add.graphics().setDepth(15);
  }

  private createTopBossHud(): void {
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

    // Center Boss Health & Shield Card (x: 293..711)
    this.add
      .rectangle(502, 32, 418, 48, 0x071024, 0.95)
      .setStrokeStyle(2, 0xf43f5e, 0.9)
      .setDepth(12);

    this.bossTitleText = this.add
      .text(308, 19, '👁️ ARQUITECTO OMEGA • FASE 1/3', {
        fontSize: '12px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#fb7185',
      })
      .setOrigin(0, 0.5)
      .setDepth(13);

    this.bossShieldText = this.add
      .text(696, 19, '🛡️ ESCUDOS: 3/3', {
        fontSize: '11px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#fde047',
      })
      .setOrigin(1, 0.5)
      .setDepth(13);

    this.add
      .rectangle(502, 41, 388, 10, 0x0f172a, 1)
      .setStrokeStyle(1, 0x475569)
      .setDepth(13);

    this.bossHpFill = this.add
      .rectangle(308, 41, 388, 8, 0xf43f5e, 1)
      .setOrigin(0, 0.5)
      .setScale(1, 1)
      .setDepth(14);

    // Binocular Pattern Instruction Banner
    this.patternBannerText = this.add
      .text(502, 69, '', {
        fontSize: '10.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
        backgroundColor: '#050b18',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(13);

    // Binocular Vergence Fusion Bar (Interactive or [SPACE])
    this.vergenceBtnBg = this.add
      .rectangle(502, 95, 290, 24, 0x071229, 0.96)
      .setStrokeStyle(1.6, 0x38bdf8, 0.85)
      .setInteractive({ useHandCursor: true })
      .setDepth(13);

    this.vergenceStatusText = this.add
      .text(502, 114, 'FUSIÓN VERGENCIA [ESPACIO] — ALINEA ROJO + CIAN', {
        fontSize: '9.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#93c5fd',
        backgroundColor: '#04091a',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(14);

    this.vergenceBtnBg.on('pointerdown', () => {
      if (this.state === 'PLAYING') {
        this.triggerVergencePulse();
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

      drawTurretCardIcon(this.uiIconGraphics, 56, cy, type);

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
      if (this.state === 'PLAYING') this.upgradeSelectedTurret();
    });
    this.sellBtnBg.on('pointerdown', () => {
      if (this.state === 'PLAYING') this.sellSelectedTurret();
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

      this.add.text(cx, cy - 16, iconText, { fontSize: '26px' }).setOrigin(0.5).setDepth(13);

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
        if (this.state === 'PLAYING') onClick();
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
      if (this.state !== 'PLAYING') {
        this.hoveredPadId = null;
        return;
      }
      this.hoveredPadId = this.findPadNear(pointer.x, pointer.y);
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.state !== 'PLAYING') return;
      if (pointer.x < 190 || pointer.y < 68 || (pointer.x > 815 && pointer.y > 535)) {
        return;
      }
      // Also ignore Vergence bar area (handled by vergenceBtnBg)
      if (pointer.x >= 355 && pointer.x <= 649 && pointer.y <= 116) {
        return;
      }

      // 1. Intercept hostile Boss Plasma Orbs
      for (const orb of this.plasmaOrbs) {
        if (!orb.dead && Math.hypot(pointer.x - orb.x, pointer.y - orb.y) <= orb.radius + 16) {
          orb.dead = true;
          this.score += 40;
          SoundSystem.getInstance().playCoreLaser();
          this.bursts.push({
            x: orb.x,
            y: orb.y,
            radius: 6,
            maxRadius: 28,
            color: 0x38bdf8,
            ttlMs: 240,
            maxTtlMs: 240,
          });
          this.refreshAllUi();
          return;
        }
      }

      // 2. Clone Split Illusion: Click True Fused Clone vs Monocular Decoys
      if (this.cloneSplitActive && this.clones.length > 0) {
        for (const clone of this.clones) {
          if (Math.hypot(pointer.x - clone.x, pointer.y - clone.y) <= 44) {
            this.handleCloneClick(clone);
            return;
          }
        }
      }

      // 3. Dichoptic Shield Beacons: Click Fused Beacon (Red+Cyan) vs Monocular Decoys
      for (const beacon of this.beacons) {
        if (Math.hypot(pointer.x - beacon.x, pointer.y - beacon.y) <= 30) {
          this.handleBeaconClick(beacon);
          return;
        }
      }

      // 4. Direct Ion Beam Strike on Boss (when not split into illusions)
      if (!this.cloneSplitActive && Math.hypot(pointer.x - this.bossX, pointer.y - this.bossY) <= 46) {
        this.fireManualIonBeam();
        return;
      }

      // 5. Turret Pads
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
        if (this.state === 'PLAYING' || this.state === 'PAUSED') {
          SoundSystem.getInstance().playButtonClick();
          this.togglePauseModal();
        }
        return;
      }

      if (this.state !== 'PLAYING') return;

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
      else if (e.code === 'Space') {
        e.preventDefault();
        this.triggerVergencePulse();
      }
    };
    window.addEventListener('keydown', this.keyListener);
  }

  private selectTurretType(type: TurretTypeId): void {
    SoundSystem.getInstance().playButtonClick();
    this.selectedTurretType = type;
    this.selectedPadId = null;
    this.refreshAllUi();
  }

  private buildTurretOnPad(padId: number): void {
    const pad = this.level.pads.find((p) => p.id === padId);
    if (!pad || this.turrets.has(padId)) return;

    const def = TURRET_DEFS[this.selectedTurretType];
    if (this.energy < def.cost) {
      SoundSystem.getInstance().playIncorrectClick();
      this.spawnNotice(pad.x, pad.y - 24, `Necesitas ⚡${def.cost}`, '#fb7185');
      return;
    }

    this.energy -= def.cost;
    this.turrets.set(padId, {
      pad,
      type: this.selectedTurretType,
      level: 1,
      totalSpent: def.cost,
      aimAngle: -Math.PI / 2,
      cooldownMs: 120,
      recoil: 0,
    });
    this.selectedPadId = padId;
    AchievementManager.recordStat('core_defense', 'cd_turrets', 1);
    SoundSystem.getInstance().playCoreBuild(false);
    this.bursts.push({
      x: pad.x,
      y: pad.y,
      radius: 8,
      maxRadius: 42,
      color: def.color,
      ttlMs: 280,
      maxTtlMs: 280,
    });
    this.refreshAllUi();
  }

  private upgradeSelectedTurret(): void {
    if (this.selectedPadId === null) return;
    const turret = this.turrets.get(this.selectedPadId);
    if (!turret || turret.level >= 3) return;

    const cost = Math.round(TURRET_DEFS[turret.type].cost * (turret.level === 1 ? 0.85 : 1.25));
    if (this.energy < cost) {
      SoundSystem.getInstance().playIncorrectClick();
      this.spawnNotice(turret.pad.x, turret.pad.y - 24, `Necesitas ⚡${cost}`, '#fb7185');
      return;
    }

    this.energy -= cost;
    turret.level += 1;
    turret.totalSpent += cost;
    SoundSystem.getInstance().playCoreBuild(true);
    this.bursts.push({
      x: turret.pad.x,
      y: turret.pad.y,
      radius: 10,
      maxRadius: 52,
      color: 0xfde047,
      ttlMs: 320,
      maxTtlMs: 320,
    });
    this.spawnNotice(turret.pad.x, turret.pad.y - 28, `NV.${turret.level} ▲`, '#fde047');
    this.refreshAllUi();
  }

  private sellSelectedTurret(): void {
    if (this.selectedPadId === null) return;
    const turret = this.turrets.get(this.selectedPadId);
    if (!turret) return;

    const refund = Math.round(turret.totalSpent * 0.7);
    this.energy += refund;
    this.turrets.delete(this.selectedPadId);
    this.selectedPadId = null;
    SoundSystem.getInstance().playStickCoin();
    this.spawnNotice(turret.pad.x, turret.pad.y - 24, `+${refund}⚡`, '#34d399');
    this.refreshAllUi();
  }

  // ==================== DICHOPTIC BINOCULAR MECHANICS ====================

  private spawnBeaconTriad(): void {
    this.beacons = [];
    if (this.bossShieldSeals <= 0) return;

    const kinds: DichopticKind[] = Phaser.Utils.Array.Shuffle([
      'fused',
      'red_only',
      'cyan_only',
    ] as DichopticKind[]);
    const baseAngle = Math.random() * Math.PI * 2;
    const dir = this.bossPhase >= 2 ? (Math.random() > 0.5 ? 1 : -1) : 1;

    kinds.forEach((kind, i) => {
      const orbitAngle = baseAngle + (i * Math.PI * 2) / 3;
      const orbitRx = 205 + (i % 2) * 58;
      const orbitRy = 148 + ((i + 1) % 2) * 38;
      this.beacons.push({
        id: i + 1,
        kind,
        orbitAngle,
        orbitSpeed: (0.48 + this.bossPhase * 0.14) * dir,
        orbitRx,
        orbitRy,
        wobblePhase: i * 2.1,
        x: ARENA_CX + Math.cos(orbitAngle) * orbitRx,
        y: ARENA_CY + Math.sin(orbitAngle) * orbitRy,
      });
    });
  }

  private handleBeaconClick(beacon: BinocularBeacon): void {
    if (beacon.kind === 'fused') {
      SoundSystem.getInstance().playStickUpgrade();
      this.bossShieldSeals = Math.max(0, this.bossShieldSeals - 1);
      this.energy += 50;
      this.score += Math.round(200 * this.difficulty.scoreMult);

      this.bursts.push({
        x: beacon.x,
        y: beacon.y,
        radius: 10,
        maxRadius: 74,
        color: 0xfde047,
        ttlMs: 380,
        maxTtlMs: 380,
      });
      this.beams.push({
        kind: 'ion',
        points: [
          { x: beacon.x, y: beacon.y },
          { x: this.bossX, y: this.bossY },
        ],
        color: 0xfde047,
        ttlMs: 260,
        maxTtlMs: 260,
      });

      if (this.bossShieldSeals === 0) {
        // Full Shield Rupture!
        this.beacons = [];
        this.bossVulnerableMs = 9500;
        this.bossStunMs = Math.max(this.bossStunMs, 2200);
        this.damageBoss(160);
        this.spawnNotice(
          this.bossX,
          this.bossY - 46,
          '💥 ESCUDOS ROTOS • ¡VULNERABLE x2.5!',
          '#fde047'
        );
      } else {
        this.spawnNotice(
          beacon.x,
          beacon.y - 26,
          `✓ BALIZA FUSIONADA (+50⚡) • QUEDAN ${this.bossShieldSeals}`,
          '#34d399'
        );
        this.spawnBeaconTriad();
      }
      this.refreshAllUi();
    } else {
      // Clicked monocular decoy!
      SoundSystem.getInstance().playIncorrectClick();
      AchievementManager.resetErrorFreeStreak('core_defense');
      this.energy = Math.max(0, this.energy - 12);
      this.bursts.push({
        x: beacon.x,
        y: beacon.y,
        radius: 6,
        maxRadius: 42,
        color: 0xf43f5e,
        ttlMs: 260,
        maxTtlMs: 260,
      });
      this.spawnNotice(
        beacon.x,
        beacon.y - 24,
        '✗ SEÑUELO MONOCULAR (-12⚡)',
        '#fb7185'
      );
      this.refreshAllUi();
    }
  }

  private startCloneSplit(): void {
    this.cloneSplitActive = true;
    this.cloneSplitTimerMs = 6800;

    const anchorPts = [
      { x: ARENA_CX - 235, y: ARENA_CY - 140 },
      { x: ARENA_CX + 235, y: ARENA_CY - 130 },
      { x: ARENA_CX, y: ARENA_CY + 165 },
    ];
    const shuffledPos = Phaser.Utils.Array.Shuffle([...anchorPts]);
    const kinds: DichopticKind[] = Phaser.Utils.Array.Shuffle([
      'fused',
      'red_only',
      'cyan_only',
    ] as DichopticKind[]);

    this.clones = kinds.map((kind, i) => ({
      id: i + 1,
      kind,
      baseX: shuffledPos[i].x,
      baseY: shuffledPos[i].y,
      x: shuffledPos[i].x,
      y: shuffledPos[i].y,
      phase: i * 1.9,
    }));

    SoundSystem.getInstance().playCoreWaveStart();
    this.spawnNotice(
      ARENA_CX,
      ARENA_CY - 135,
      '👁️ SALTO CUÁNTICO: ¡CLICA EL CLON CON FUSIÓN ROJO + CIAN!',
      '#f472b6'
    );
  }

  private handleCloneClick(clone: BossClone): void {
    if (clone.kind === 'fused') {
      SoundSystem.getInstance().playGalagaExplosion();
      this.cloneSplitActive = false;
      this.clones = [];
      this.bossX = clone.x;
      this.bossY = clone.y;
      this.bossStunMs = 2400;
      this.energy += 65;
      this.score += Math.round(350 * this.difficulty.scoreMult);

      this.bursts.push({
        x: clone.x,
        y: clone.y,
        radius: 16,
        maxRadius: 96,
        color: 0x34d399,
        ttlMs: 420,
        maxTtlMs: 420,
      });
      this.damageBoss(250);
      this.spawnNotice(
        clone.x,
        clone.y - 38,
        '🎯 ¡CLON REAL DETECTADO! (-250 HP • ATURDIDO)',
        '#34d399'
      );
      this.refreshAllUi();
    } else {
      SoundSystem.getInstance().playIncorrectClick();
      AchievementManager.resetErrorFreeStreak('core_defense');
      this.bossHp = Math.min(this.bossMaxHp, this.bossHp + 80);
      this.bursts.push({
        x: clone.x,
        y: clone.y,
        radius: 10,
        maxRadius: 56,
        color: 0xf43f5e,
        ttlMs: 320,
        maxTtlMs: 320,
      });
      this.clones = this.clones.filter((c) => c.id !== clone.id);
      this.spawnNotice(
        clone.x,
        clone.y - 32,
        '✗ ILUSIÓN MONOCULAR (+80 HP JEFE)',
        '#fb7185'
      );
      this.refreshAllUi();
    }
  }

  private triggerVergencePulse(): void {
    if (this.vergenceCooldownMs > 0) {
      this.spawnNotice(502, 134, 'Sincronizador recargando...', '#94a3b8');
      return;
    }

    const offset = Math.sin(this.vergencePhase) * 112;
    if (Math.abs(offset) <= 28) {
      // Perfect binocular convergence hit!
      SoundSystem.getInstance().playCoreEmp();
      this.vergenceCooldownMs = 1500;
      this.energy += 40;
      this.score += Math.round(250 * this.difficulty.scoreMult);
      this.damageBoss(185);

      // Vaporize incoming plasma orbs
      for (const orb of this.plasmaOrbs) {
        if (!orb.dead) {
          orb.dead = true;
          this.bursts.push({
            x: orb.x,
            y: orb.y,
            radius: 5,
            maxRadius: 26,
            color: 0x22d3ee,
            ttlMs: 220,
            maxTtlMs: 220,
          });
        }
      }

      this.beams.push({
        kind: 'ion',
        points: [
          { x: ARENA_CX, y: ARENA_CY },
          { x: this.bossX, y: this.bossY },
        ],
        color: 0x22d3ee,
        ttlMs: 320,
        maxTtlMs: 320,
      });
      this.bursts.push({
        x: this.bossX,
        y: this.bossY,
        radius: 14,
        maxRadius: 88,
        color: 0x38bdf8,
        ttlMs: 360,
        maxTtlMs: 360,
      });
      this.spawnNotice(
        this.bossX,
        this.bossY - 36,
        '⚡ SOBRECARGA ESTEREOSCÓPICA (-185 HP)',
        '#22d3ee'
      );
      this.refreshAllUi();
    } else {
      SoundSystem.getInstance().playIncorrectClick();
      AchievementManager.resetErrorFreeStreak('core_defense');
      this.vergenceCooldownMs = 1100;
      this.spawnNotice(502, 134, '✗ FUERA DE FUSIÓN BINOCULAR', '#fb7185');
    }
  }

  private fireManualIonBeam(): void {
    if (this.manualIonCooldownMs > 0) return;
    this.manualIonCooldownMs = 300;
    SoundSystem.getInstance().playCoreLaser();

    const baseDmg = this.bossVulnerableMs > 0 ? 115 : this.bossShieldSeals > 0 ? 32 : 75;
    this.damageBoss(baseDmg);
    this.beams.push({
      kind: 'ion',
      points: [
        { x: ARENA_CX, y: ARENA_CY },
        { x: this.bossX, y: this.bossY },
      ],
      color: this.bossVulnerableMs > 0 ? 0xfde047 : 0xf43f5e,
      ttlMs: 180,
      maxTtlMs: 180,
    });
    this.bursts.push({
      x: this.bossX,
      y: this.bossY,
      radius: 8,
      maxRadius: 34,
      color: 0xfb7185,
      ttlMs: 200,
      maxTtlMs: 200,
    });
    this.refreshAllUi();
  }

  // ==================== TACTICAL SKILLS [Q/W/E] ====================

  private activateBomb(): void {
    if (this.bombCharges <= 0 || this.bombCooldownMs > 0) {
      SoundSystem.getInstance().playIncorrectClick();
      return;
    }
    this.bombCharges -= 1;
    this.bombCooldownMs = 6000;
    SoundSystem.getInstance().playGalagaExplosion();

    this.bursts.push({
      x: this.bossX,
      y: this.bossY,
      radius: 20,
      maxRadius: 210,
      color: 0xf97316,
      ttlMs: 460,
      maxTtlMs: 460,
    });

    for (const enemy of this.enemies) {
      if (!enemy.dead) {
        this.damageEnemy(enemy, 145);
      }
    }
    for (const orb of this.plasmaOrbs) {
      orb.dead = true;
    }
    if (!this.cloneSplitActive) {
      this.damageBoss(220);
    }
    this.spawnNotice(ARENA_CX, ARENA_CY - 80, '☄️ BOMBA ORBITAL', '#fb923c');
    this.refreshAllUi();
  }

  private activateEmp(): void {
    if (this.empCharges <= 0 || this.empCooldownMs > 0) {
      SoundSystem.getInstance().playIncorrectClick();
      return;
    }
    this.empCharges -= 1;
    this.empCooldownMs = 8000;
    SoundSystem.getInstance().playCoreEmp();

    this.bursts.push({
      x: ARENA_CX,
      y: ARENA_CY,
      radius: 26,
      maxRadius: 340,
      color: 0x8b5cf6,
      ttlMs: 440,
      maxTtlMs: 440,
    });

    for (const enemy of this.enemies) {
      if (!enemy.dead) {
        enemy.stunTimerMs = Math.max(enemy.stunTimerMs, 3400);
      }
    }
    for (const orb of this.plasmaOrbs) {
      orb.dead = true;
    }
    this.bossStunMs = Math.max(this.bossStunMs, 2600);
    this.spawnNotice(ARENA_CX, ARENA_CY - 80, '⚡ PULSO EMP: JEFE ATURDIDO', '#c4b5fd');
    this.refreshAllUi();
  }

  private activateShield(): void {
    if (this.shieldCharges <= 0 || this.shieldCooldownMs > 0) {
      SoundSystem.getInstance().playIncorrectClick();
      return;
    }
    this.shieldCharges -= 1;
    this.shieldCooldownMs = 9500;
    this.coreShieldTimerMs = 5500;
    this.coreHp = Math.min(this.maxCoreHp, this.coreHp + 15);
    SoundSystem.getInstance().playCoreShield();
    this.spawnNotice(ARENA_CX, ARENA_CY - 70, '🛡️ ESCUDO +15 ❤️', '#22d3ee');
    this.refreshAllUi();
  }

  // ==================== UPDATE LOOP ====================

  update(_time: number, delta: number): void {
    if (this.state !== 'PLAYING') {
      this.renderFrame();
      return;
    }

    const dtMs = Math.min(48, delta) * this.simSpeed;
    const dtSec = dtMs * 0.001;
    this.worldTime += dtSec;

    AchievementManager.tickErrorFree('core_defense', dtMs);

    // Cooldowns
    this.bombCooldownMs = Math.max(0, this.bombCooldownMs - dtMs);
    this.empCooldownMs = Math.max(0, this.empCooldownMs - dtMs);
    this.shieldCooldownMs = Math.max(0, this.shieldCooldownMs - dtMs);
    this.coreShieldTimerMs = Math.max(0, this.coreShieldTimerMs - dtMs);
    this.manualIonCooldownMs = Math.max(0, this.manualIonCooldownMs - dtMs);
    this.vergenceCooldownMs = Math.max(0, this.vergenceCooldownMs - dtMs);
    this.bossStunMs = Math.max(0, this.bossStunMs - dtMs);
    this.bossSlowMs = Math.max(0, this.bossSlowMs - dtMs);
    this.bossHitFlashMs = Math.max(0, this.bossHitFlashMs - dtMs);
    if (this.bossSlowMs <= 0) this.bossSlowFactor = 1;

    // Vergence Bar Oscillating Speed scales with phase
    const vergenceRate = 1.65 + (this.bossPhase - 1) * 0.45;
    this.vergencePhase += dtSec * vergenceRate;

    // Vulnerability Countdown -> Restores 3 seals when window closes
    if (this.bossVulnerableMs > 0) {
      this.bossVulnerableMs = Math.max(0, this.bossVulnerableMs - dtMs);
      if (this.bossVulnerableMs === 0 && this.bossHp > 0) {
        this.bossShieldSeals = this.bossMaxShieldSeals;
        this.spawnBeaconTriad();
        this.spawnNotice(
          this.bossX,
          this.bossY - 38,
          '🛡️ ESCUDOS CUÁNTICOS REGENERADOS',
          '#fde047'
        );
      }
    }

    this.updateBossMovementAndPhases(dtMs, dtSec);
    this.updateBeacons(dtSec);
    this.updateEscortSpawner(dtMs);
    this.updateEnemies(dtMs, dtSec);
    this.updatePlasmaOrbs(dtSec);
    this.updateTurrets(dtMs, dtSec);
    this.updateProjectiles(dtMs, dtSec);
    this.updateEffects(dtMs, dtSec);

    this.refreshHudDynamic();
    this.renderFrame();
  }

  private updateBossMovementAndPhases(dtMs: number, dtSec: number): void {
    const hpRatio = this.bossHp / this.bossMaxHp;
    const prevPhase = this.bossPhase;
    if (hpRatio <= 0.33) this.bossPhase = 3;
    else if (hpRatio <= 0.66) this.bossPhase = 2;
    else this.bossPhase = 1;

    if (this.bossPhase !== prevPhase) {
      SoundSystem.getInstance().playCoreEmp();
      this.bursts.push({
        x: this.bossX,
        y: this.bossY,
        radius: 18,
        maxRadius: 135,
        color: 0xf43f5e,
        ttlMs: 480,
        maxTtlMs: 480,
      });
      this.spawnNotice(
        ARENA_CX,
        ARENA_CY - 115,
        `⚠️ FASE ${this.bossPhase}/3 ACTIVADA`,
        '#fb7185'
      );
      if (this.bossShieldSeals < 3 && this.bossVulnerableMs <= 0) {
        this.bossShieldSeals = 3;
        this.spawnBeaconTriad();
      }
    }

    // Clone Split Timer
    if (this.cloneSplitActive) {
      this.cloneSplitTimerMs -= dtMs;
      this.clones.forEach((c) => {
        c.phase += dtSec * 3.1;
        c.x = c.baseX + Math.cos(c.phase) * 26;
        c.y = c.baseY + Math.sin(c.phase * 1.4) * 18;
      });
      if (this.cloneSplitTimerMs <= 0) {
        this.cloneSplitActive = false;
        this.clones = [];
        this.spawnNotice(ARENA_CX, ARENA_CY - 115, 'Ilusión Cuántica disipada', '#cbd5e1');
      }
      return;
    }

    this.nextCloneSplitMs -= dtMs;
    if (this.nextCloneSplitMs <= 0 && this.bossStunMs <= 0) {
      this.nextCloneSplitMs = this.bossPhase === 1 ? 12000 : this.bossPhase === 2 ? 9800 : 8000;
      this.startCloneSplit();
      return;
    }

    // Parametric Motion (Paused on Stun, Slowed on Ice / Vulnerability)
    if (this.bossStunMs <= 0) {
      const rateMult =
        (this.bossVulnerableMs > 0 ? 0.55 : 1) *
        this.bossSlowFactor *
        this.difficulty.enemySpeedMult;
      this.bossParamTime += dtSec * rateMult;
    }

    const t = this.bossParamTime;
    const prevX = this.bossX;
    const prevY = this.bossY;

    if (this.bossPhase === 1) {
      // Pattern 1: Lissajous Infinity Figure-8 across all 4 quadrants
      this.bossX = ARENA_CX + Math.sin(t * 0.85) * 265;
      this.bossY = ARENA_CY + Math.sin(t * 1.7) * 155;
    } else if (this.bossPhase === 2) {
      // Pattern 2: Hypotrochoid / Spirograph Rose Orbit
      const theta = t * 0.78;
      const r = 188 + 86 * Math.cos(3 * theta);
      this.bossX = ARENA_CX + Math.cos(theta) * r * 1.18;
      this.bossY = ARENA_CY + Math.sin(theta) * r * 0.78;
    } else {
      // Pattern 3: Chaotic Reversing Vortex
      const dir = Math.cos(t * 0.42) >= 0 ? 1 : -1;
      const angle = t * 1.15 * dir + Math.sin(t * 0.9) * 0.8;
      const rx = 215 + Math.sin(t * 2.2) * 72;
      const ry = 148 + Math.cos(t * 1.7) * 48;
      this.bossX = ARENA_CX + Math.cos(angle) * rx;
      this.bossY = ARENA_CY + Math.sin(angle) * ry;
    }

    // Keep safely clear of sidebars and top HUD
    this.bossX = Phaser.Math.Clamp(this.bossX, 245, 955);
    this.bossY = Phaser.Math.Clamp(this.bossY, 132, 530);

    const dx = this.bossX - prevX;
    const dy = this.bossY - prevY;
    if (Math.hypot(dx, dy) > 0.1) {
      this.bossHeading = Math.atan2(dy, dx);
    }

    // Fire Plasma Orbs toward Central Core periodically
    this.orbFireTimerMs -= dtMs;
    if (this.orbFireTimerMs <= 0 && this.bossStunMs <= 0) {
      this.orbFireTimerMs = this.bossPhase === 1 ? 5000 : this.bossPhase === 2 ? 4000 : 3200;
      const ang = Math.atan2(ARENA_CY - this.bossY, ARENA_CX - this.bossX);
      const speed = 74 + this.bossPhase * 10;
      this.plasmaOrbs.push({
        x: this.bossX,
        y: this.bossY,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        radius: 13,
        damage: 5 + this.bossPhase,
        dead: false,
      });
    }
  }

  private updateBeacons(dtSec: number): void {
    for (const b of this.beacons) {
      b.orbitAngle += b.orbitSpeed * dtSec;
      b.wobblePhase += dtSec * 2.4;
      const wobble = Math.sin(b.wobblePhase) * 18;
      b.x = Phaser.Math.Clamp(
        ARENA_CX + Math.cos(b.orbitAngle) * (b.orbitRx + wobble),
        225,
        980
      );
      b.y = Phaser.Math.Clamp(
        ARENA_CY + Math.sin(b.orbitAngle) * (b.orbitRy + wobble * 0.7),
        125,
        545
      );
    }
  }

  private updateEscortSpawner(dtMs: number): void {
    this.escortTimerMs -= dtMs;
    if (this.escortTimerMs > 0) return;

    this.escortTimerMs = this.bossPhase === 1 ? 4400 : this.bossPhase === 2 ? 3600 : 3000;
    const pool: EnemyArchetypeDef['id'][] =
      this.bossPhase === 1
        ? ['scout', 'interceptor']
        : this.bossPhase === 2
        ? ['interceptor', 'phantom', 'striker']
        : ['phantom', 'regen', 'armored'];

    const type = pool[this.escortCounter % pool.length];
    const pathIndex = this.escortCounter % this.level.paths.length;
    this.escortCounter += 1;

    const arch = ENEMY_ARCHETYPES[type];
    const start = sampleLevelTrack(this.level, pathIndex, 0);
    const maxHp = Math.round(arch.hp * 1.2 * this.difficulty.enemyHpMult);

    this.enemies.push({
      id: this.nextEnemyId++,
      type,
      pathIndex,
      hp: maxHp,
      maxHp,
      baseSpeed: arch.speed * this.difficulty.enemySpeedMult,
      dist: 0,
      x: start.x,
      y: start.y,
      heading: start.heading,
      rewardEnergy: Math.max(8, Math.round(arch.rewardEnergy * this.difficulty.rewardMult)),
      rewardScore: Math.round(arch.rewardScore * this.difficulty.scoreMult),
      coreDamage: arch.coreDamage,
      radius: arch.radius,
      bodyColor: arch.bodyColor,
      glowColor: arch.glowColor,
      regenPerSec: arch.regenPerSec ?? 0,
      splashResist: arch.splashResist ?? 1,
      slowTimerMs: 0,
      slowFactor: 1,
      stunTimerMs: 0,
      dead: false,
    });
  }

  private updateEnemies(dtMs: number, dtSec: number): void {
    for (const e of this.enemies) {
      if (e.dead) continue;

      if (e.stunTimerMs > 0) {
        e.stunTimerMs = Math.max(0, e.stunTimerMs - dtMs);
        continue;
      }

      if (e.regenPerSec > 0 && e.hp < e.maxHp) {
        e.hp = Math.min(e.maxHp, e.hp + e.regenPerSec * dtSec);
      }

      if (e.slowTimerMs > 0) {
        e.slowTimerMs = Math.max(0, e.slowTimerMs - dtMs);
        if (e.slowTimerMs === 0) e.slowFactor = 1;
      }

      const speed = e.baseSpeed * e.slowFactor;
      e.dist += speed * dtSec;

      const trackLen = getLevelTrackLength(this.level, e.pathIndex);
      if (e.dist >= trackLen) {
        e.dead = true;
        this.applyCoreDamage(e.coreDamage, e.x, e.y);
        continue;
      }

      const sample = sampleLevelTrack(this.level, e.pathIndex, e.dist);
      e.x = sample.x;
      e.y = sample.y;
      e.heading = sample.heading;
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      if (this.enemies[i].dead) swapRemove(this.enemies, i);
    }
  }

  private updatePlasmaOrbs(dtSec: number): void {
    for (let i = this.plasmaOrbs.length - 1; i >= 0; i--) {
      const orb = this.plasmaOrbs[i];
      if (orb.dead) {
        swapRemove(this.plasmaOrbs, i);
        continue;
      }
      orb.x += orb.vx * dtSec;
      orb.y += orb.vy * dtSec;

      const dx = orb.x - ARENA_CX;
      const dy = orb.y - ARENA_CY;
      if (dx * dx + dy * dy <= 2704) {
        orb.dead = true;
        this.applyCoreDamage(orb.damage, orb.x, orb.y);
        swapRemove(this.plasmaOrbs, i);
      }
    }
  }

  private applyCoreDamage(dmg: number, x: number, y: number): void {
    if (this.coreShieldTimerMs > 0) {
      this.bursts.push({
        x,
        y,
        radius: 6,
        maxRadius: 34,
        color: 0x38bdf8,
        ttlMs: 240,
        maxTtlMs: 240,
      });
      this.spawnNotice(ARENA_CX, ARENA_CY - 45, 'BLOQUEADO', '#38bdf8');
      return;
    }

    this.coreHp = Math.max(0, this.coreHp - dmg);
    AchievementManager.resetErrorFreeStreak('core_defense');
    SoundSystem.getInstance().playRoadCrash();
    this.cameras.main.shake(150, 0.006);
    this.bursts.push({
      x: ARENA_CX,
      y: ARENA_CY,
      radius: 14,
      maxRadius: 68,
      color: 0xf43f5e,
      ttlMs: 320,
      maxTtlMs: 320,
    });
    this.spawnNotice(ARENA_CX, ARENA_CY - 45, `-${dmg} ❤️`, '#fb7185');
    this.refreshAllUi();

    if (this.coreHp <= 0) {
      this.triggerEndState(false);
    }
  }

  private updateTurrets(dtMs: number, dtSec: number): void {
    this.turrets.forEach((t) => {
      t.cooldownMs = Math.max(0, t.cooldownMs - dtMs);
      t.recoil = Math.max(0, t.recoil - dtSec * 4.5);

      const def = TURRET_DEFS[t.type];
      const range = def.range * (1 + (t.level - 1) * 0.12);
      const damage = def.damage * (1 + (t.level - 1) * 0.45);
      const fireRate = def.fireRateMs * (t.level === 1 ? 1 : t.level === 2 ? 0.88 : 0.76);

      // Find nearest escort drone in range first
      let targetEnemy: ActiveEnemy | null = null;
      let bestDist = -1;
      for (const e of this.enemies) {
        if (e.dead) continue;
        const d = Math.hypot(e.x - t.pad.x, e.y - t.pad.y);
        if (d <= range && e.dist > bestDist) {
          bestDist = e.dist;
          targetEnemy = e;
        }
      }

      // If no escort in range, target the Boss (if not split into clones)
      const canTargetBoss =
        !targetEnemy &&
        !this.cloneSplitActive &&
        Math.hypot(this.bossX - t.pad.x, this.bossY - t.pad.y) <= range + 45;

      if (!targetEnemy && !canTargetBoss) return;

      const aimX = targetEnemy ? targetEnemy.x : this.bossX;
      const aimY = targetEnemy ? targetEnemy.y : this.bossY;
      t.aimAngle = Math.atan2(aimY - (t.pad.y - 8), aimX - t.pad.x);

      if (t.cooldownMs > 0) return;
      t.cooldownMs = fireRate;
      t.recoil = 1;

      if (t.type === 'laser') {
        SoundSystem.getInstance().playCoreLaser();
        this.beams.push({
          kind: 'laser',
          points: [
            { x: t.pad.x + Math.cos(t.aimAngle) * 18, y: t.pad.y - 8 + Math.sin(t.aimAngle) * 18 },
            { x: aimX, y: aimY },
          ],
          color: 0xe879f9,
          ttlMs: 120,
          maxTtlMs: 120,
        });
        if (targetEnemy) this.damageEnemy(targetEnemy, damage);
        else this.damageBoss(damage);
      } else if (t.type === 'electric') {
        SoundSystem.getInstance().playCoreElectric();
        const pts: { x: number; y: number }[] = [
          { x: t.pad.x, y: t.pad.y - 12 },
          { x: aimX, y: aimY },
        ];
        if (targetEnemy) {
          this.damageEnemy(targetEnemy, damage);
          // Chain to Boss if nearby!
          if (!this.cloneSplitActive && Math.hypot(this.bossX - aimX, this.bossY - aimY) <= 135) {
            pts.push({ x: this.bossX, y: this.bossY });
            this.damageBoss(damage * 0.72);
          }
        } else {
          this.damageBoss(damage);
        }
        this.beams.push({
          kind: 'lightning',
          points: pts,
          color: 0x60a5fa,
          ttlMs: 145,
          maxTtlMs: 145,
        });
      } else {
        // Projectile turret (cannon, missile, ice)
        if (t.type === 'cannon') SoundSystem.getInstance().playCoreCannon();
        else if (t.type === 'missile') SoundSystem.getInstance().playCoreMissile();
        else SoundSystem.getInstance().playCoreIce();

        const speed = t.type === 'missile' ? 370 : t.type === 'ice' ? 400 : 470;
        const dx = aimX - t.pad.x;
        const dy = aimY - (t.pad.y - 8);
        const len = Math.max(1, Math.hypot(dx, dy));

        this.projectiles.push({
          x: t.pad.x + (dx / len) * 18,
          y: t.pad.y - 8 + (dy / len) * 18,
          vx: (dx / len) * speed,
          vy: (dy / len) * speed,
          targetBoss: !targetEnemy,
          targetId: targetEnemy ? targetEnemy.id : -1,
          damage,
          splashRadius: def.splashRadius,
          slowFactor: def.slowFactor,
          slowDurationMs: def.slowDurationMs,
          kind: t.type === 'missile' ? 'missile' : t.type === 'ice' ? 'ice' : 'cannon',
          color: def.accentColor,
          lifeMs: 1400,
        });
      }
    });
  }

  private updateProjectiles(dtMs: number, dtSec: number): void {
    const survivors: ActiveProjectile[] = [];

    for (const p of this.projectiles) {
      p.lifeMs -= dtMs;
      if (p.lifeMs <= 0) continue;

      let tx = this.bossX;
      let ty = this.bossY;

      if (!p.targetBoss) {
        const target = this.enemies.find((e) => e.id === p.targetId && !e.dead);
        if (target) {
          tx = target.x;
          ty = target.y;
        }
      }

      const dx = tx - p.x;
      const dy = ty - p.y;
      const dist = Math.hypot(dx, dy);
      const speed = Math.hypot(p.vx, p.vy);
      if (dist > 1) {
        p.vx = (dx / dist) * speed;
        p.vy = (dy / dist) * speed;
      }

      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;

      if (dist <= 20) {
        if (p.targetBoss && !this.cloneSplitActive) {
          this.damageBoss(p.damage);
          if (p.kind === 'ice') {
            this.bossSlowFactor = 0.65;
            this.bossSlowMs = Math.max(this.bossSlowMs, p.slowDurationMs);
          }
        } else if (!p.targetBoss) {
          const hit = this.enemies.find((e) => e.id === p.targetId && !e.dead);
          if (hit) {
            this.damageEnemy(hit, p.damage);
            if (p.kind === 'ice') {
              hit.slowFactor = Math.min(hit.slowFactor, p.slowFactor);
              hit.slowTimerMs = Math.max(hit.slowTimerMs, p.slowDurationMs);
            }
          }
          if (p.splashRadius > 0) {
            for (const other of this.enemies) {
              if (!other.dead && other.id !== p.targetId) {
                if (Math.hypot(other.x - p.x, other.y - p.y) <= p.splashRadius) {
                  this.damageEnemy(other, p.damage * 0.6 * other.splashResist);
                }
              }
            }
          }
        }

        this.bursts.push({
          x: p.x,
          y: p.y,
          radius: 6,
          maxRadius: p.splashRadius > 0 ? p.splashRadius * 0.72 : 22,
          color: p.color,
          ttlMs: 200,
          maxTtlMs: 200,
        });
        continue;
      }

      survivors.push(p);
    }

    this.projectiles = survivors;
  }

  private damageEnemy(enemy: ActiveEnemy, dmg: number): void {
    if (enemy.dead) return;
    enemy.hp -= dmg;
    if (enemy.hp <= 0) {
      enemy.dead = true;
      this.killsTotal += 1;
      this.energy += enemy.rewardEnergy;
      this.score += enemy.rewardScore;
      this.bursts.push({
        x: enemy.x,
        y: enemy.y,
        radius: 6,
        maxRadius: enemy.radius * 2.1,
        color: enemy.bodyColor,
        ttlMs: 240,
        maxTtlMs: 240,
      });
      this.refreshAllUi();
    }
  }

  private damageBoss(rawDmg: number): void {
    if (this.bossHp <= 0 || this.state !== 'PLAYING') return;

    const mult =
      this.bossVulnerableMs > 0 ? 2.5 : this.bossShieldSeals > 0 ? 0.42 : 1.0;
    const finalDmg = Math.max(1, Math.round(rawDmg * mult));
    this.bossHp = Math.max(0, this.bossHp - finalDmg);
    this.bossHitFlashMs = 90;
    this.score += Math.round(finalDmg * 0.5 * this.difficulty.scoreMult);

    if (this.bossHp <= 0) {
      this.triggerEndState(true);
    }
  }

  private updateEffects(dtMs: number, dtSec: number): void {
    this.beams.forEach((b) => (b.ttlMs -= dtMs));
    this.beams = this.beams.filter((b) => b.ttlMs > 0);

    this.bursts.forEach((b) => {
      b.ttlMs -= dtMs;
      const p = 1 - Math.max(0, b.ttlMs / b.maxTtlMs);
      b.radius = 6 + (b.maxRadius - 6) * p;
    });
    this.bursts = this.bursts.filter((b) => b.ttlMs > 0);

    const aliveNotices: FloatingNotice[] = [];
    for (const n of this.notices) {
      n.ttlMs -= dtMs;
      if (n.ttlMs <= 0) {
        n.textObj.destroy();
      } else {
        n.y += n.vy * dtSec;
        n.textObj.setPosition(n.x, n.y);
        n.textObj.setAlpha(Math.min(1, n.ttlMs / (n.maxTtlMs * 0.45)));
        aliveNotices.push(n);
      }
    }
    this.notices = aliveNotices;
  }

  private spawnNotice(x: number, y: number, text: string, colorHex: string): void {
    const obj = this.add
      .text(x, y, text, {
        fontSize: '12px',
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
      vy: -24,
      textObj: obj,
      ttlMs: 1150,
      maxTtlMs: 1150,
    });
  }

  // ==================== UI SYNC & RENDERING ====================

  private refreshAllUi(): void {
    const ht = this.hudTracker;
    if (ht.changed('hp', this.coreHp)) {
      this.hpText.setText(`❤️ ${this.coreHp}`);
      this.hpText.setColor(this.coreHp > this.maxCoreHp * 0.35 ? '#ffffff' : '#fb7185');
    }
    if (ht.changed('energy', this.energy)) {
      this.energyText.setText(`⚡ ${this.energy}`);
    }
    if (ht.changed('score', this.score)) {
      this.scoreText.setText(`PUNTOS  ${this.score.toLocaleString()}`);
    }

    for (let i = 0; i < TURRET_ORDER.length; i++) {
      const type = TURRET_ORDER[i];
      const btn = this.turretButtons.get(type);
      if (!btn) continue;
      const def = TURRET_DEFS[type];
      const isSelected = this.selectedPadId === null && this.selectedTurretType === type;
      const affordable = this.energy >= def.cost;
      const cardKey = `${isSelected ? 1 : 0}|${affordable ? 1 : 0}`;
      if (ht.changed(`tcard_${type}`, cardKey)) {
        btn.bg.setStrokeStyle(isSelected ? 3 : 1.6, isSelected ? 0xffffff : def.color, isSelected ? 1 : 0.72);
        btn.bg.setFillStyle(isSelected ? 0x162b56 : 0x0c1938, 0.96);
        btn.costTxt.setColor(affordable ? '#fde047' : '#fb7185');
      }
    }

    if (this.selectedPadId !== null && this.turrets.has(this.selectedPadId)) {
      const t = this.turrets.get(this.selectedPadId)!;
      const def = TURRET_DEFS[t.type];
      const upCost = Math.round(def.cost * (t.level === 1 ? 0.85 : 1.25));
      const affordUp = this.energy >= upCost;
      const inspKey = `sel|${t.pad.id}|${t.type}|${t.level}|${t.totalSpent}|${affordUp ? 1 : 0}`;
      if (ht.changed('inspector', inspKey)) {
        const refund = Math.round(t.totalSpent * 0.7);
        this.inspectorTitle.setText(`${def.name} NV.${t.level}`);
        this.inspectorStats.setText(
          `Daño: ${Math.round(def.damage * (1 + (t.level - 1) * 0.45))} • Alc: ${Math.round(
            def.range * (1 + (t.level - 1) * 0.12)
          )}`
        );
        if (t.level >= 3) {
          this.upgradeBtnTxt.setText('MÁXIMO NV.3');
          this.upgradeBtnBg.setFillStyle(0x1e293b, 0.85);
        } else {
          this.upgradeBtnTxt.setText(`⬆ MEJORAR ⚡${upCost}`);
          this.upgradeBtnBg.setFillStyle(affordUp ? 0x0e7490 : 0x334155, 0.95);
        }
        this.sellBtnTxt.setText(`💰 VENDER +${refund}⚡`);
        this.upgradeBtnBg.setVisible(true);
        this.upgradeBtnTxt.setVisible(true);
        this.sellBtnBg.setVisible(true);
        this.sellBtnTxt.setVisible(true);
      }
    } else {
      const inspKey = `new|${this.selectedTurretType}`;
      if (ht.changed('inspector', inspKey)) {
        const def = TURRET_DEFS[this.selectedTurretType];
        this.inspectorTitle.setText(`NUEVA: ${def.name}`);
        this.inspectorStats.setText(`${def.description}\nClica un nodo libre`);
        this.upgradeBtnBg.setVisible(false);
        this.upgradeBtnTxt.setVisible(false);
        this.sellBtnBg.setVisible(false);
        this.sellBtnTxt.setVisible(false);
      }
    }

    if (this.skillCards) {
      if (ht.changed('bombCh', this.bombCharges)) this.skillCards.bomb.badge.setText(`x${this.bombCharges}`);
      if (ht.changed('empCh', this.empCharges)) this.skillCards.emp.badge.setText(`x${this.empCharges}`);
      if (ht.changed('shieldCh', this.shieldCharges)) this.skillCards.shield.badge.setText(`x${this.shieldCharges}`);
    }
  }

  private refreshHudDynamic(): void {
    const ht = this.hudTracker;
    const ratio = Math.max(0, this.bossHp / this.bossMaxHp);
    const barColor = this.bossVulnerableMs > 0 ? 0xfde047 : this.bossPhase === 3 ? 0xe11d48 : 0xf43f5e;
    const barKey = `${Math.round(ratio * 400)}|${barColor}`;
    if (ht.changed('bossBar', barKey)) {
      this.bossHpFill.setScale(ratio, 1);
      this.bossHpFill.setFillStyle(barColor, 1);
    }

    const titleKey = `${this.bossPhase}|${this.bossHp}`;
    if (ht.changed('bossTitle', titleKey)) {
      this.bossTitleText.setText(
        `👁️ ARQUITECTO OMEGA • FASE ${this.bossPhase}/3 (${this.bossHp} HP)`
      );
    }

    if (this.bossVulnerableMs > 0) {
      const shieldTxt = `💥 VULNERABLE ${(this.bossVulnerableMs / 1000).toFixed(1)}s`;
      if (ht.changed('bossShield', shieldTxt)) {
        this.bossShieldText.setText(shieldTxt);
        this.bossShieldText.setColor('#fde047');
      }
    } else {
      const shieldTxt = `🛡️ ESCUDOS: ${'◆'.repeat(this.bossShieldSeals)}${'◇'.repeat(3 - this.bossShieldSeals)}`;
      if (ht.changed('bossShield', shieldTxt)) {
        this.bossShieldText.setText(shieldTxt);
        this.bossShieldText.setColor('#fb7185');
      }
    }

    const patternKey = `${this.cloneSplitActive ? 1 : 0}|${this.bossShieldSeals > 0 ? 1 : 0}|${this.bossPhase}`;
    if (ht.changed('patternBanner', patternKey)) {
      const patternNames = [
        '∞ LEMNISCATA DE LISSAJOUS',
        '❋ ROSETA ESPIROGRÁFICA',
        '🌀 VÓRTICE CAÓTICO INVERSO',
      ];
      if (this.cloneSplitActive) {
        this.patternBannerText.setText(
          '👁️ ILUSIÓN DICÓPTICA: ¡CLICA EL CLON QUE FUSIONA ROJO + CIAN!'
        );
        this.patternBannerText.setColor('#fde047');
      } else if (this.bossShieldSeals > 0) {
        this.patternBannerText.setText(
          `PATRÓN: ${patternNames[this.bossPhase - 1]} • ROMPE BALIZA ROJO + CIAN`
        );
        this.patternBannerText.setColor('#e2e8f0');
      } else {
        this.patternBannerText.setText(
          `¡ESCUDOS ROTOS! CLICA AL JEFE PARA HAZ DE IONES • ${patternNames[this.bossPhase - 1]}`
        );
        this.patternBannerText.setColor('#34d399');
      }
    }

    // Vergence Bar Gauge Text & Graphics
    const offset = Math.sin(this.vergencePhase) * 112;
    const isAligned = Math.abs(offset) <= 28 && this.vergenceCooldownMs <= 0;
    if (ht.changed('vergenceAlign', isAligned)) {
      this.vergenceBtnBg.setStrokeStyle(isAligned ? 2.4 : 1.4, isAligned ? 0xfde047 : 0x38bdf8);
    }
    const vergenceKey =
      this.vergenceCooldownMs > 0
        ? `cd_${(this.vergenceCooldownMs / 1000).toFixed(1)}`
        : isAligned
        ? 'aligned'
        : 'idle';
    if (ht.changed('vergenceTxt', vergenceKey)) {
      if (this.vergenceCooldownMs > 0) {
        this.vergenceStatusText.setText(
          `RECARGANDO VERGENCIA ${(this.vergenceCooldownMs / 1000).toFixed(1)}s`
        );
        this.vergenceStatusText.setColor('#94a3b8');
      } else if (isAligned) {
        this.vergenceStatusText.setText('⚡ ¡FUSIÓN PERFECTA! PULSA [ESPACIO] O CLICA BARRA');
        this.vergenceStatusText.setColor('#fde047');
      } else {
        this.vergenceStatusText.setText('VERGENCIA [ESPACIO] — ALINEA RETÍCULA ROJA Y CIAN');
        this.vergenceStatusText.setColor('#a5f3fc');
      }
    }

    if (this.skillCards) {
      const bombCd = this.bombCooldownMs > 0 ? `${Math.ceil(this.bombCooldownMs / 1000)}s` : '';
      if (ht.changed('bombCd', bombCd)) this.skillCards.bomb.cd.setText(bombCd);
      const empCd = this.empCooldownMs > 0 ? `${Math.ceil(this.empCooldownMs / 1000)}s` : '';
      if (ht.changed('empCd', empCd)) this.skillCards.emp.cd.setText(empCd);
      const shieldCd = this.shieldCooldownMs > 0 ? `${Math.ceil(this.shieldCooldownMs / 1000)}s` : '';
      if (ht.changed('shieldCd', shieldCd)) this.skillCards.shield.cd.setText(shieldCd);
    }

    if (ht.changed('score', this.score)) {
      this.scoreText.setText(`PUNTOS  ${this.score.toLocaleString()}`);
    }
  }

  private renderFrame(): void {
    const { width, height } = this.scale;
    const fellowAlpha = this.getFellowAlpha();
    const crimson = 0xf43f5e;
    const cyan = 0x22d3ee;

    this.backdropGraphics.clear();
    drawCoreArenaBackdrop(
      this.backdropGraphics,
      width,
      height,
      this.worldTime,
      fellowAlpha,
      this.level
    );

    this.arenaGraphics.clear();
    drawCentralCore(
      this.arenaGraphics,
      this.worldTime,
      this.coreHp / Math.max(1, this.maxCoreHp),
      this.coreShieldTimerMs
    );

    // Draw pads & turrets
    for (const pad of this.level.pads) {
      const turret = this.turrets.get(pad.id);
      if (turret) {
        const isSel = this.selectedPadId === pad.id;
        if (isSel) {
          const def = TURRET_DEFS[turret.type];
          const range = def.range * (1 + (turret.level - 1) * 0.12);
          this.arenaGraphics.lineStyle(1.6, def.accentColor, 0.45);
          this.arenaGraphics.strokeCircle(pad.x, pad.y, range);
        }
        drawBuiltTurret(
          this.arenaGraphics,
          pad.x,
          pad.y,
          turret.type,
          turret.level,
          turret.aimAngle,
          turret.recoil,
          isSel,
          this.worldTime
        );
      } else {
        const def = TURRET_DEFS[this.selectedTurretType];
        drawEmptyTurretPad(
          this.arenaGraphics,
          pad.x,
          pad.y,
          this.hoveredPadId === pad.id,
          this.energy >= def.cost,
          def.color,
          this.worldTime
        );
      }
    }

    // Escort Drones
    for (const e of this.enemies) {
      drawCyberDroneEnemy(
        this.arenaGraphics,
        e.x,
        e.y,
        e.heading,
        e.radius,
        e.bodyColor,
        e.glowColor,
        e.hp / e.maxHp,
        e.slowTimerMs > 0,
        e.stunTimerMs > 0,
        this.worldTime
      );
    }

    // Boss & Dichoptic Subsystems
    this.bossGraphics.clear();

    // 1. Dichoptic Shield Beacons
    for (const b of this.beacons) {
      this.drawDichopticBeacon(b.x, b.y, b.kind, fellowAlpha, crimson, cyan);
    }

    // 2. Boss or Clone Split Clones
    if (this.cloneSplitActive && this.clones.length > 0) {
      for (const c of this.clones) {
        this.drawArchitectBoss(c.x, c.y, 0, c.kind, fellowAlpha, crimson, cyan, false);
      }
    } else if (this.bossHp > 0) {
      this.drawArchitectBoss(
        this.bossX,
        this.bossY,
        this.bossHeading,
        'fused',
        fellowAlpha,
        crimson,
        cyan,
        true
      );
    }

    // 3. Hostile Plasma Orbs
    for (const orb of this.plasmaOrbs) {
      this.bossGraphics.fillStyle(crimson, 0.95);
      this.bossGraphics.fillCircle(orb.x, orb.y, orb.radius);
      this.bossGraphics.lineStyle(2.2, cyan, fellowAlpha);
      this.bossGraphics.strokeCircle(orb.x, orb.y, orb.radius + 4);
    }

    // Projectiles, Beams & Bursts
    this.fxGraphics.clear();
    for (const beam of this.beams) {
      const alpha = Math.max(0, beam.ttlMs / beam.maxTtlMs);
      this.fxGraphics.lineStyle(beam.kind === 'ion' ? 4.5 : 3.2, beam.color, alpha);
      this.fxGraphics.beginPath();
      beam.points.forEach((pt, idx) => {
        if (idx === 0) this.fxGraphics.moveTo(pt.x, pt.y);
        else this.fxGraphics.lineTo(pt.x, pt.y);
      });
      this.fxGraphics.strokePath();
    }

    for (const p of this.projectiles) {
      this.fxGraphics.fillStyle(p.color, 0.95);
      this.fxGraphics.fillCircle(p.x, p.y, p.kind === 'missile' ? 5 : 4.2);
    }

    for (const burst of this.bursts) {
      const alpha = Math.max(0, burst.ttlMs / burst.maxTtlMs);
      this.fxGraphics.fillStyle(burst.color, 0.28 * alpha);
      this.fxGraphics.fillCircle(burst.x, burst.y, burst.radius);
      this.fxGraphics.lineStyle(2.4, burst.color, 0.92 * alpha);
      this.fxGraphics.strokeCircle(burst.x, burst.y, burst.radius);
    }

    // Vergence Bar Dichoptic Reticles
    this.vergenceGraphics.clear();
    const vx = 502;
    const vy = 95;
    const offset = Math.sin(this.vergencePhase) * 112;
    const isAligned = Math.abs(offset) <= 28 && this.vergenceCooldownMs <= 0;

    // Target Center Fusion Diamond
    this.vergenceGraphics.lineStyle(1.8, isAligned ? 0xfde047 : 0x64748b, 0.9);
    this.vergenceGraphics.strokeRect(vx - 18, vy - 8, 36, 16);

    // Crimson Reticle (Amblyopic 100%)
    this.vergenceGraphics.fillStyle(crimson, 1);
    this.vergenceGraphics.fillCircle(vx + offset, vy, 6.5);
    this.vergenceGraphics.lineStyle(2, 0xffffff, 0.75);
    this.vergenceGraphics.strokeCircle(vx + offset, vy, 9);

    // Cyan Reticle (Fellow eye contrast)
    this.vergenceGraphics.lineStyle(2.6, cyan, fellowAlpha);
    this.vergenceGraphics.strokeCircle(vx - offset, vy, 9.5);
    this.vergenceGraphics.fillStyle(cyan, fellowAlpha * 0.75);
    this.vergenceGraphics.fillCircle(vx - offset, vy, 4);
  }

  private drawDichopticBeacon(
    x: number,
    y: number,
    kind: DichopticKind,
    fellowAlpha: number,
    crimson: number,
    cyan: number
  ): void {
    const pulse = 1 + Math.sin(this.worldTime * 7) * 0.12;
    this.bossGraphics.fillStyle(0x020617, 0.78);
    this.bossGraphics.fillCircle(x, y, 22);

    // Crimson Channel (present in 'fused' & 'red_only')
    if (kind === 'fused' || kind === 'red_only') {
      this.bossGraphics.fillStyle(crimson, 1);
      this.bossGraphics.fillCircle(x, y, 9.5 * pulse);
      this.bossGraphics.lineStyle(2.4, 0xfda4af, 0.95);
      this.bossGraphics.strokeCircle(x, y, 13.5);
    }

    // Cyan Channel (present in 'fused' & 'cyan_only')
    if (kind === 'fused' || kind === 'cyan_only') {
      this.bossGraphics.lineStyle(2.8, cyan, fellowAlpha);
      this.bossGraphics.strokeCircle(x, y, 21 * pulse);
      const r = 24;
      this.bossGraphics.beginPath();
      this.bossGraphics.moveTo(x - r, y);
      this.bossGraphics.lineTo(x - 14, y);
      this.bossGraphics.moveTo(x + 14, y);
      this.bossGraphics.lineTo(x + r, y);
      this.bossGraphics.moveTo(x, y - r);
      this.bossGraphics.lineTo(x, y - 14);
      this.bossGraphics.moveTo(x, y + 14);
      this.bossGraphics.lineTo(x, y + r);
      this.bossGraphics.strokePath();
    }
  }

  private drawArchitectBoss(
    x: number,
    y: number,
    heading: number,
    kind: DichopticKind,
    fellowAlpha: number,
    crimson: number,
    cyan: number,
    isRealBoss: boolean
  ): void {
    const spin = this.worldTime * (this.bossPhase === 3 ? 2.8 : 1.7);
    const vulnerable = isRealBoss && this.bossVulnerableMs > 0;
    const stunned = isRealBoss && this.bossStunMs > 0;

    // Ground shadow
    this.bossGraphics.fillStyle(0x020617, 0.65);
    this.bossGraphics.fillEllipse(x, y + 28, 72, 30);

    // Cyan Outer Stereoscopic Blades & Ring ('fused' or 'cyan_only')
    if (kind === 'fused' || kind === 'cyan_only') {
      const bladeAlpha = vulnerable ? 0.98 : fellowAlpha;
      const bladeColor = vulnerable ? 0xfde047 : cyan;
      this.bossGraphics.lineStyle(3, bladeColor, bladeAlpha);
      this.bossGraphics.strokeCircle(x, y, 36);

      for (let i = 0; i < 4; i++) {
        const a = spin + (i * Math.PI) / 2;
        const bx = x + Math.cos(a) * 44;
        const by = y + Math.sin(a) * 44;
        this.bossGraphics.fillStyle(bladeColor, bladeAlpha * 0.88);
        this.bossGraphics.fillCircle(bx, by, 6.5);
        this.bossGraphics.beginPath();
        this.bossGraphics.moveTo(x + Math.cos(a) * 24, y + Math.sin(a) * 24);
        this.bossGraphics.lineTo(bx, by);
        this.bossGraphics.strokePath();
      }

      // Phase 3 counter-rotating Cyan outer convergence ring
      if (this.bossPhase === 3 && isRealBoss) {
        this.bossGraphics.lineStyle(2, cyan, bladeAlpha * 0.7);
        this.bossGraphics.strokeCircle(x, y, 54 + Math.sin(this.worldTime * 8) * 5);
      }
    }

    // Crimson Central Chassis & Eye Core ('fused' or 'red_only')
    if (kind === 'fused' || kind === 'red_only') {
      const bodyTint =
        this.bossHitFlashMs > 0 ? 0xffffff : stunned ? 0x818cf8 : crimson;
      this.bossGraphics.fillStyle(0x1f0a18, 0.95);
      this.bossGraphics.fillCircle(x, y, 24);
      this.bossGraphics.lineStyle(3, bodyTint, 1);
      this.bossGraphics.strokeCircle(x, y, 24);

      // Rotating inner eye iris oriented along movement heading
      const irisX = x + Math.cos(heading) * 5;
      const irisY = y + Math.sin(heading) * 5;
      this.bossGraphics.fillStyle(bodyTint, 1);
      this.bossGraphics.fillCircle(irisX, irisY, 12);
      this.bossGraphics.fillStyle(0xfef2f2, 1);
      this.bossGraphics.fillCircle(irisX, irisY, 5);
    }

    // Quantum Shield Hex Aura on Real Boss
    if (isRealBoss && this.bossShieldSeals > 0 && this.bossVulnerableMs <= 0) {
      this.bossGraphics.lineStyle(2.2, 0xfbbf24, 0.65);
      this.bossGraphics.strokeCircle(x, y, 48);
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
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      this.openModal(
        'PAUSA — JEFE FINAL',
        `Fase ${this.bossPhase}/3 • HP Jefe: ${this.bossHp}/${this.bossMaxHp} • Puntos: ${this.score.toLocaleString()}`,
        0xf43f5e,
        [
          {
            label: '▶ REANUDAR COMBATE',
            color: 0x0284c7,
            onClick: () => {
              this.destroyModal();
              this.state = 'PLAYING';
            },
          },
          {
            label: '🔄 REINICIAR JEFE FINAL',
            color: 0x334155,
            onClick: () => this.scene.restart(),
          },
          {
            label: '← VOLVER AL MENÚ',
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
    const integrityBonus = victory
      ? Math.round(this.coreHp * 25 * this.difficulty.scoreMult)
      : 0;
    const bossKillBonus = victory ? Math.round(1500 * this.difficulty.scoreMult) : 0;
    this.score += integrityBonus + bossKillBonus;

    saveCoreDefenseBossRecord(this.score, victory);
    TelemetryService.getInstance().logEvent('SESSION_COMPLETED', {
      game: 'core_defense_boss',
      difficulty: this.difficulty.id,
      victory,
      bossPhaseReached: this.bossPhase,
      score: this.score,
      kills: this.killsTotal,
    });

    if (multiplayerClient.isInActiveMatch('core_defense')) {
      const mpMode = multiplayerClient.getSnapshot().room?.mode ?? 'coop';
      multiplayerClient.finishRun({
        score: this.score,
        kills: this.killsTotal,
        level: 11,
        hpPct: victory ? Math.round((this.coreHp / Math.max(1, this.maxCoreHp)) * 100) : 0,
        progressPct: victory ? 100 : Math.round((this.bossPhase / 3) * 100),
        eliminated: !victory,
        coopSuccess: mpMode === 'coop' ? victory : undefined,
        statusLabel: victory ? 'Arquitecto Derrotado' : 'Núcleo Colapsado',
      });
    }

    if (victory) {
      AchievementManager.recordStat('core_defense', 'cd_boss_wins', 1);
      SoundSystem.getInstance().playDashWin();
      this.openModal(
        '¡ARQUITECTO OMEGA DERROTADO!',
        `¡Fusión binocular magistral en ${this.difficulty.name}!\nPuntuación Total: ${this.score.toLocaleString()}  •  Bonus Jefe: +${bossKillBonus}  •  Integridad: +${integrityBonus}`,
        0x34d399,
        [
          {
            label: '🔄 DESAFIAR DE NUEVO AL JEFE',
            color: 0x059669,
            onClick: () => this.scene.restart(),
          },
          {
            label: '← MENÚ DE CORE DEFENSE',
            color: 0x1e293b,
            onClick: () => this.scene.start('CoreDefenseWelcomeScene'),
          },
        ]
      );
    } else {
      SoundSystem.getInstance().playArkanoidGameOver();
      this.openModal(
        'NÚCLEO COLAPSADO',
        `El Arquitecto Omega (Fase ${this.bossPhase}/3) rompió el bastión en ${this.difficulty.name}.\nPuntuación: ${this.score.toLocaleString()}  •  HP Jefe restante: ${this.bossHp}`,
        0xf43f5e,
        [
          {
            label: '🔄 REINTENTAR JEFE FINAL',
            color: 0xe11d48,
            onClick: () => this.scene.restart(),
          },
          {
            label: '← VOLVER AL MENÚ',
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
      .rectangle(cx, cy, width, height, 0x020617, 0.78)
      .setInteractive()
      .setDepth(40);
    const panel = this.add
      .rectangle(cx, cy, 560, 290 + (actions.length > 2 ? 40 : 0), 0x09132b, 0.97)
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
        wordWrap: { width: 500 },
      })
      .setOrigin(0.5)
      .setDepth(42);

    this.modalObjects.push(scrim, panel, titleTxt, bodyTxt);

    actions.forEach((act, idx) => {
      const by = cy + 32 + idx * 46;
      const btnBg = this.add
        .rectangle(cx, by, 330, 36, act.color, 0.96)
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
