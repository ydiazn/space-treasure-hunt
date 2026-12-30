import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SoundSystem } from '../systems/SoundSystem';
import { TutorialModeManager } from '../systems/TutorialModeManager';
import { AchievementManager } from '../systems/AchievementManager';
import { TelemetryService } from '../telemetry/TelemetryService';
import { deriveSubSeed } from '../multiplayer/gameRules';
import { multiplayerClient } from '../../services/multiplayerClient';
import { DirtyHudTracker, swapRemove } from '../performance/GamePerfUtils';
import { PerformanceManager } from '../performance/PerformanceManager';
import { PerformanceMonitor } from '../performance/PerformanceMonitor';
import {
  ArenaHazardDef,
  ArenaPlatformDef,
  STICKMAN_ACHIEVEMENTS,
  STICKMAN_ARENAS,
  STICKMAN_MAX_WEAPON_LEVEL,
  STICKMAN_PROGRESSION,
  STICKMAN_SESSION_SETTINGS,
  STICKMAN_WEAPON_LIST,
  STICKMAN_WEAPONS,
  StickmanAchievementDef,
  StickmanArenaDef,
  StickmanWeaponDef,
  StickmanWeaponId,
  earnStickmanCoins,
  equipArmoryIcon,
  getAchievementProgress,
  getEquippedArmoryIconDef,
  getUpgradedWeaponDef,
  getWeaponLevel,
  getWeaponUpgradeCost,
  isAchievementUnlocked,
  recordStickmanCombo,
  recordStickmanVictory,
  resetAllWeaponUpgrades,
  upgradeStickmanWeapon,
} from './stickmanDuelistData';
import {
  ImpactStarburst,
  drawAchievementUniqueIcon,
  drawArenaAnimatedDetails,
  drawArenaStaticBackdrop,
  drawImpactStarbursts,
  drawIndustrialPlatform,
  drawNeonWeaponCardFrame,
  drawNinjaHeadMask,
  drawStylizedStickman,
  drawWeaponCardThumbnail,
} from './stickmanDuelistRenderer';

interface RuntimePlatform extends ArenaPlatformDef {
  currX: number;
  currY: number;
  dx: number;
  dy: number;
}

interface RuntimeHazard extends ArenaHazardDef {
  currX: number;
  currY: number;
  angle: number;
}

interface ScarfNode {
  x: number;
  y: number;
}

interface FighterState {
  id: 'P1' | 'P2';
  label: string;
  isAI: boolean;
  x: number;
  y: number;
  prevY: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  jumpsLeft: number;
  hp: number;
  maxHp: number;
  weapon: StickmanWeaponDef;
  armAngle: number;
  armAngVel: number;
  swingTimer: number;
  swingDir: 1 | -1;
  whirlTimer: number;
  dashTimer: number;
  invulnTimer: number;
  hitFlashTimer: number;
  specialCooldown: number;
  walkPhase: number;
  tilt: number;
  headRecoilX: number;
  headRecoilY: number;
  handX: number;
  handY: number;
  tipX: number;
  tipY: number;
  prevTipX: number;
  prevTipY: number;
  dropThroughTimer: number;
  scarf: ScarfNode[];
  arcHistory: { handX: number; handY: number; tipX: number; tipY: number; age: number }[];
  dustCooldown: number;
  comboCount: number;
  comboTimer: number;
  maxCombo: number;
  alive: boolean;
  aiThinkTimer: number;
  aiJumpCooldown: number;
  aiDesiredX: number;
  pistolAmmo: number;
  pistolReloadTimer: number;
}

const PISTOL_MAG_SIZE = 3;
const PISTOL_RELOAD_SEC = 1.0;

interface StickProjectile {
  owner: 'P1' | 'P2';
  kind: 'wave' | 'plasma_bolt' | 'scythe_hook' | 'arrow';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  knockback: number;
  color: number;
  age: number;
  maxAge: number;
  angle: number;
  returning: boolean;
  hitIds: Set<string>;
}

interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: number;
  alpha: number;
}

interface StickParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: number;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
}

interface RagdollPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  angVel: number;
  length: number;
  isHead?: boolean;
  color: number;
  alpha: number;
}

interface FloatingLabel {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
}

export class StickmanDuelistScene extends Phaser.Scene {
  private arena!: StickmanArenaDef;
  private platforms: RuntimePlatform[] = [];
  private hazards: RuntimeHazard[] = [];

  private p1!: FighterState;
  private p2!: FighterState;

  private projectiles: StickProjectile[] = [];
  private shockwaves: ShockwaveRing[] = [];
  private particles: StickParticle[] = [];
  private starbursts: ImpactStarburst[] = [];
  private ragdolls: RagdollPiece[] = [];
  private labels: FloatingLabel[] = [];
  private hudDirty = new DirtyHudTracker();

  private bgGraphics!: Phaser.GameObjects.Graphics;
  private animBgGraphics!: Phaser.GameObjects.Graphics;
  private arenaGraphics!: Phaser.GameObjects.Graphics;
  private fighterGraphics!: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;

  // HUD Elements
  private hudAvatarGraphics!: Phaser.GameObjects.Graphics;
  private p1HudBox!: Phaser.GameObjects.Rectangle;
  private p2HudBox!: Phaser.GameObjects.Rectangle;
  private p1HpFill!: Phaser.GameObjects.Rectangle;
  private p2HpFill!: Phaser.GameObjects.Rectangle;
  private p1SpecFill!: Phaser.GameObjects.Rectangle;
  private p2SpecFill!: Phaser.GameObjects.Rectangle;
  private p1HpText!: Phaser.GameObjects.Text;
  private p2HpText!: Phaser.GameObjects.Text;
  private p1NameText!: Phaser.GameObjects.Text;
  private p2NameText!: Phaser.GameObjects.Text;
  private roundText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private p1Orbs: Phaser.GameObjects.Arc[] = [];
  private p2Orbs: Phaser.GameObjects.Arc[] = [];
  private p1Tag!: Phaser.GameObjects.Container;
  private p2Tag!: Phaser.GameObjects.Container;
  private p1TagBox!: Phaser.GameObjects.Rectangle;
  private p2TagBox!: Phaser.GameObjects.Rectangle;
  private p1ComboBox!: Phaser.GameObjects.Container;
  private p2ComboBox!: Phaser.GameObjects.Container;
  private p1ComboText!: Phaser.GameObjects.Text;
  private p2ComboText!: Phaser.GameObjects.Text;
  private p1ComboTimerFill!: Phaser.GameObjects.Rectangle;
  private p2ComboTimerFill!: Phaser.GameObjects.Rectangle;
  private p1AmmoBox!: Phaser.GameObjects.Container;
  private p2AmmoBox!: Phaser.GameObjects.Container;
  private p1AmmoText!: Phaser.GameObjects.Text;
  private p2AmmoText!: Phaser.GameObjects.Text;
  private p1AmmoPips: Phaser.GameObjects.Rectangle[] = [];
  private p2AmmoPips: Phaser.GameObjects.Rectangle[] = [];
  private p1ReloadFill!: Phaser.GameObjects.Rectangle;
  private p2ReloadFill!: Phaser.GameObjects.Rectangle;
  private coinHudText!: Phaser.GameObjects.Text;
  private announceText!: Phaser.GameObjects.Text;

  // Overlays
  private pauseOverlay?: Phaser.GameObjects.Container;
  private armoryOverlay?: Phaser.GameObjects.Container;
  private matchEndOverlay?: Phaser.GameObjects.Container;

  // Match State
  private elapsedTime: number = 0;
  private roundTime: number = 0;
  private roundNumber: number = 1;
  private waveNumber: number = 1;
  private p1Wins: number = 0;
  private p2Wins: number = 0;
  private p1BestCombo: number = 0;
  private matchCoinsEarned: number = 0;
  private matchUnlockedAchievements: StickmanAchievementDef[] = [];
  private hitstopTimer: number = 0;
  private clashCooldown: number = 0;
  private roundTransitionTimer: number = 0;
  private isPaused: boolean = false;
  private isMatchOver: boolean = false;
  private roundEnded: boolean = false;

  // Mouse aim tracking for 1P convenience
  private useMouseAim: boolean = false;
  private lastMouseMoveTime: number = 0;

  // Controls
  private keys!: {
    w: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    e: Phaser.Input.Keyboard.Key;
    f: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    enter: Phaser.Input.Keyboard.Key;
    shift: Phaser.Input.Keyboard.Key;
    k: Phaser.Input.Keyboard.Key;
    l: Phaser.Input.Keyboard.Key;
    p: Phaser.Input.Keyboard.Key;
    esc: Phaser.Input.Keyboard.Key;
  };

  private clinicalListener?: () => void;
  private isOnlineMatch: boolean = false;
  private isOnlineHost: boolean = false;
  private mpRelayUnsub?: () => void;
  private mpInputAccum: number = 0;
  private mpStateAccum: number = 0;
  private mpTelemetryAccum: number = 0;
  private mpEndSent: boolean = false;
  private remoteP2Input = {
    left: false,
    right: false,
    down: false,
    jumpJust: false,
    swingJust: false,
    specialJust: false,
  };
  private prevSyncInput = { left: false, right: false, down: false };

  constructor() {
    super({ key: 'StickmanDuelistScene' });
  }

  create(): void {
    this.isOnlineMatch = multiplayerClient.isInActiveMatch('stickman_duelist');
    this.isOnlineHost = this.isOnlineMatch && multiplayerClient.isHost();
    this.mpInputAccum = 0;
    this.mpStateAccum = 0;
    this.mpTelemetryAccum = 0;
    this.mpEndSent = false;
    this.remoteP2Input = {
      left: false,
      right: false,
      down: false,
      jumpJust: false,
      swingJust: false,
      specialJust: false,
    };
    this.prevSyncInput = { left: false, right: false, down: false };

    if (this.isOnlineMatch) {
      STICKMAN_SESSION_SETTINGS.mode = 'VERSUS_2P';
      const seed = Math.abs(multiplayerClient.getRoomSeed());
      const arenaIds = Object.keys(STICKMAN_ARENAS) as Array<keyof typeof STICKMAN_ARENAS>;
      const arenaPick = arenaIds[seed % arenaIds.length];
      if (arenaPick) {
        STICKMAN_SESSION_SETTINGS.arenaId = arenaPick;
      }
      const w1 = STICKMAN_WEAPON_LIST[seed % STICKMAN_WEAPON_LIST.length];
      const w2 = STICKMAN_WEAPON_LIST[(seed >> 2) % STICKMAN_WEAPON_LIST.length];
      if (w1) STICKMAN_SESSION_SETTINGS.p1Weapon = w1.id;
      if (w2) STICKMAN_SESSION_SETTINGS.p2Weapon = w2.id;
    }

    this.arena = STICKMAN_ARENAS[STICKMAN_SESSION_SETTINGS.arenaId];
    this.elapsedTime = 0;
    this.roundTime = 0;
    this.roundNumber = 1;
    this.waveNumber = 1;
    this.p1Wins = 0;
    this.p2Wins = 0;
    this.p1BestCombo = 0;
    this.matchCoinsEarned = 0;
    this.matchUnlockedAchievements = [];
    this.hitstopTimer = 0;
    this.clashCooldown = 0;
    this.roundTransitionTimer = 0;
    this.isPaused = false;
    this.isMatchOver = false;
    this.roundEnded = false;
    this.useMouseAim = false;
    this.lastMouseMoveTime = 0;

    this.projectiles = [];
    this.shockwaves = [];
    this.particles = [];
    this.starbursts = [];
    this.ragdolls = [];
    this.labels = [];

    this.bgGraphics = this.add.graphics().setDepth(0);
    this.animBgGraphics = this.add.graphics().setDepth(0.5);
    this.arenaGraphics = this.add.graphics().setDepth(1.5);
    this.fighterGraphics = this.add.graphics().setDepth(3);
    this.fxGraphics = this.add.graphics().setDepth(4);

    this.drawStaticBackground();
    this.setupKeyboard();
    this.setupMouseControls();
    this.buildHUD();
    this.startRound();

    if (this.isOnlineMatch) {
      this.mpRelayUnsub = multiplayerClient.onActionRelay((relay) => {
        const myId = multiplayerClient.getSnapshot().clientId;
        if (!myId || relay.playerId === myId) return;
        if (this.isOnlineHost && relay.kind === 'sd_input') {
          const p = relay.payload;
          this.remoteP2Input.left = Boolean(p.l);
          this.remoteP2Input.right = Boolean(p.r);
          this.remoteP2Input.down = Boolean(p.d);
          if (p.j) this.remoteP2Input.jumpJust = true;
          if (p.sw) this.remoteP2Input.swingJust = true;
          if (p.sp) this.remoteP2Input.specialJust = true;
        } else if (!this.isOnlineHost && relay.kind === 'sd_state') {
          this.applyOnlineHostState(relay.payload);
        }
      });
    }

    this.clinicalListener = () => {
      if (this.scene.isActive()) {
        this.refreshHUDColors();
      }
    };
    window.addEventListener('clinical-settings-updated', this.clinicalListener);
    this.events.once('shutdown', () => {
      if (this.clinicalListener) {
        window.removeEventListener('clinical-settings-updated', this.clinicalListener);
      }
      this.mpRelayUnsub?.();
      this.mpRelayUnsub = undefined;
    });

    TelemetryService.getInstance().logEvent('SESSION_STARTED', {
      game: 'StickmanDuelist',
      mode: STICKMAN_SESSION_SETTINGS.mode,
      arena: this.arena.id,
      p1Weapon: STICKMAN_SESSION_SETTINGS.p1Weapon,
      p2Weapon: STICKMAN_SESSION_SETTINGS.p2Weapon,
    });

    if (!this.isOnlineMatch) {
      TutorialModeManager.attachFirstLevelOverlay(this, {
        gameId: 'stickman_duelist',
        isFirstLevel: this.roundNumber === 1 && this.waveNumber === 1,
        onPauseChange: (paused) => {
          this.isPaused = paused;
        },
      });
    }
  }

  private setupKeyboard(): void {
    const kb = this.input.keyboard!;
    kb.addCapture([
      Phaser.Input.Keyboard.KeyCodes.SPACE,
      Phaser.Input.Keyboard.KeyCodes.UP,
      Phaser.Input.Keyboard.KeyCodes.DOWN,
      Phaser.Input.Keyboard.KeyCodes.LEFT,
      Phaser.Input.Keyboard.KeyCodes.RIGHT,
    ]);
    this.keys = {
      w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      s: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      e: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E),
      f: kb.addKey(Phaser.Input.Keyboard.KeyCodes.F),
      space: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      up: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
      down: kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
      left: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      right: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
      enter: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER),
      shift: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
      k: kb.addKey(Phaser.Input.Keyboard.KeyCodes.K),
      l: kb.addKey(Phaser.Input.Keyboard.KeyCodes.L),
      p: kb.addKey(Phaser.Input.Keyboard.KeyCodes.P),
      esc: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
    };
  }

  private setupMouseControls(): void {
    this.input.mouse?.disableContextMenu();
    this.input.on('pointermove', () => {
      if (STICKMAN_SESSION_SETTINGS.mode !== 'VERSUS_2P') {
        this.useMouseAim = true;
        this.lastMouseMoveTime = this.time.now;
      }
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (
        this.isPaused ||
        this.isMatchOver ||
        this.roundEnded ||
        STICKMAN_SESSION_SETTINGS.mode === 'VERSUS_2P'
      ) {
        return;
      }
      // Ignore clicks on top HUD control buttons
      if (pointer.y < 76 || pointer.y > 625) return;

      if (pointer.rightButtonDown()) {
        this.triggerSpecial(this.p1, this.p2);
      } else {
        this.triggerSwing(this.p1, this.p2);
      }
    });
  }

  private getDichopticColors() {
    const isLeft = GameConfig.clinical.amblyopicEye === 'LEFT';
    const fellowAlpha = Math.max(0.2, GameConfig.clinical.fellowEyeContrast / 100);
    return {
      p1Color: isLeft ? 0xf43f5e : 0x06b6d4, // 100% amblyopic eye
      p2Color: isLeft ? 0x06b6d4 : 0xf43f5e, // Fellow eye
      p1HexStr: isLeft ? '#fb7185' : '#22d3ee',
      p2HexStr: isLeft ? '#22d3ee' : '#fb7185',
      fellowAlpha,
    };
  }

  private drawStaticBackground(): void {
    const { width, height } = this.scale;
    drawArenaStaticBackdrop(this.bgGraphics, this.arena.id, width, height);
  }

  private drawHudAvatars(): void {
    if (!this.hudAvatarGraphics) return;
    const { width } = this.scale;
    const g = this.hudAvatarGraphics;
    const colors = this.getDichopticColors();
    g.clear();

      const drawAvatar = (
        cx: number,
        cy: number,
        col: number,
        bustFill: number,
        facing: 1 | -1,
        alpha: number
      ) => {
        g.fillStyle(col, 0.22 * alpha);
        g.fillCircle(cx, cy, 24);
        g.fillStyle(0x050918, 0.96);
        g.fillCircle(cx, cy, 20);
        g.lineStyle(2.5, col, alpha);
        g.strokeCircle(cx, cy, 20);

        // Ninja shoulders & chest
        g.lineStyle(5.2, 0xffffff, alpha);
        g.beginPath();
        g.moveTo(cx, cy + 2);
        g.lineTo(cx, cy + 16);
        g.moveTo(cx - 10, cy + 12);
        g.lineTo(cx, cy + 6);
        g.lineTo(cx + 10, cy + 12);
        g.strokePath();

        g.lineStyle(3.4, bustFill, alpha);
        g.beginPath();
        g.moveTo(cx, cy + 2);
        g.lineTo(cx, cy + 16);
        g.moveTo(cx - 10, cy + 12);
        g.lineTo(cx, cy + 6);
        g.lineTo(cx + 10, cy + 12);
        g.strokePath();

        drawNinjaHeadMask(g, cx + facing * 0.5, cy - 5, 7.6, bustFill, facing, alpha);
      };

      drawAvatar(40, 34, colors.p1Color, colors.p1Color, 1, 1);
      drawAvatar(width - 40, 34, colors.p2Color, colors.p2Color, -1, Math.max(0.55, colors.fellowAlpha));
    }

  private buildHUD(): void {
    const { width } = this.scale;
    const colors = this.getDichopticColors();

    // P1 Left Neon Capsule
    this.p1HudBox = this.add
      .rectangle(230, 34, 428, 52, 0x050918, 0.86)
      .setStrokeStyle(2, colors.p1Color, 0.95)
      .setDepth(10);

    // P2 Right Neon Capsule
    this.p2HudBox = this.add
      .rectangle(width - 230, 34, 428, 52, 0x050918, 0.86)
      .setStrokeStyle(2, colors.p2Color, 0.95)
      .setDepth(10);

    // Center Round Capsule
    this.add
      .rectangle(width / 2, 34, 186, 50, 0x050918, 0.92)
      .setStrokeStyle(2, 0x3b82f6, 0.85)
      .setDepth(10);

    this.hudAvatarGraphics = this.add.graphics().setDepth(12);
    this.drawHudAvatars();

    // P1 HUD (Left)
    this.p1NameText = this.add
      .text(72, 16, `P1 • ${STICKMAN_WEAPONS[STICKMAN_SESSION_SETTINGS.p1Weapon].shortName.toUpperCase()}`, {
        fontSize: '12px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      })
      .setDepth(11);

    this.add.rectangle(210, 36, 276, 13, 0x0f172a).setStrokeStyle(1, 0x334155).setDepth(11);
    this.p1HpFill = this.add
      .rectangle(73, 36, 274, 11, 0x22c55e)
      .setOrigin(0, 0.5)
      .setDepth(12);
    this.p1HpText = this.add
      .text(348, 16, '100 HP', {
        fontSize: '11.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      })
      .setOrigin(1, 0)
      .setDepth(12);

    // P1 Special Cooldown bar
    this.add.rectangle(210, 49, 276, 4.5, 0x0f172a).setDepth(11);
    this.p1SpecFill = this.add
      .rectangle(73, 49, 274, 4.5, colors.p1Color)
      .setOrigin(0, 0.5)
      .setDepth(12);

    // P2 HUD (Right)
    const p2Title =
      STICKMAN_SESSION_SETTINGS.mode === 'VERSUS_2P'
        ? 'JUGADOR 2'
        : STICKMAN_SESSION_SETTINGS.mode === 'SURVIVAL'
        ? 'OLEADA IA'
        : `IA (${STICKMAN_SESSION_SETTINGS.difficulty})`;

    this.p2NameText = this.add
      .text(width - 72, 16, `${p2Title} • ${STICKMAN_WEAPONS[STICKMAN_SESSION_SETTINGS.p2Weapon].shortName.toUpperCase()}`, {
        fontSize: '12px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      })
      .setOrigin(1, 0)
      .setDepth(11);

    this.add.rectangle(width - 210, 36, 276, 13, 0x0f172a).setStrokeStyle(1, 0x334155).setDepth(11);
    this.p2HpFill = this.add
      .rectangle(width - 73, 36, 274, 11, 0x22c55e)
      .setOrigin(1, 0.5)
      .setDepth(12);
    this.p2HpText = this.add
      .text(width - 348, 16, '100 HP', {
        fontSize: '11.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      })
      .setOrigin(0, 0)
      .setDepth(12);

    // P2 Special Cooldown bar
    this.add.rectangle(width - 210, 49, 276, 4.5, 0x0f172a).setDepth(11);
    this.p2SpecFill = this.add
      .rectangle(width - 73, 49, 274, 4.5, colors.p2Color)
      .setOrigin(1, 0.5)
      .setDepth(12);

    // Center Round / Wave Display
    this.roundText = this.add
      .text(width / 2, 23, 'RONDA 1', {
        fontSize: '14px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#fde047',
      })
      .setOrigin(0.5)
      .setDepth(12);

    this.timerText = this.add
      .text(width / 2, 43, this.arena.name.toUpperCase(), {
        fontSize: '10px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#e2e8f0',
      })
      .setOrigin(0.5)
      .setDepth(12);

    // Compact Live Currency Counter below Center Capsule
    this.add
      .rectangle(width / 2, 70, 148, 20, 0x422006, 0.9)
      .setStrokeStyle(1, 0xfbbf24, 0.85)
      .setDepth(10);
    this.coinHudText = this.add
      .text(width / 2, 70, `🪙 ${STICKMAN_PROGRESSION.coins}`, {
        fontSize: '10.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#fde047',
      })
      .setOrigin(0.5)
      .setDepth(12);

    // Best of 3 win orbs inside P1/P2 capsules
    this.p1Orbs = [];
    this.p2Orbs = [];
    if (STICKMAN_SESSION_SETTINGS.mode !== 'SURVIVAL') {
      for (let i = 0; i < 2; i++) {
        this.p1Orbs.push(
          this.add
            .circle(375 + i * 22, 34, 7, 0x0f172a)
            .setStrokeStyle(2, colors.p1Color)
            .setDepth(12)
        );
        this.p2Orbs.push(
          this.add
            .circle(width - 375 - i * 22, 34, 7, 0x0f172a)
            .setStrokeStyle(2, colors.p2Color)
            .setDepth(12)
        );
      }
    }

    // Overhead Floating P1 / IA Pointer Badges (filled neon tags matching reference)
    this.p1TagBox = this.add
      .rectangle(0, 0, 36, 20, colors.p1Color, 0.92)
      .setStrokeStyle(1.5, 0xffffff, 0.85);
    const p1Tri = this.add.triangle(0, 14, -5, 0, 5, 0, 0, 6, colors.p1Color);
    const p1TagTxt = this.add
      .text(0, 0, 'P1', { fontSize: '10.5px', fontStyle: 'bold', fontFamily: 'monospace', color: '#ffffff' })
      .setOrigin(0.5);
    this.p1Tag = this.add.container(0, 0, [this.p1TagBox, p1Tri, p1TagTxt]).setDepth(15);

    const p2TagLabel = STICKMAN_SESSION_SETTINGS.mode === 'VERSUS_2P' ? 'P2' : 'IA';
    this.p2TagBox = this.add
      .rectangle(0, 0, 36, 20, colors.p2Color, 0.92)
      .setStrokeStyle(1.5, 0xffffff, 0.85);
    const p2Tri = this.add.triangle(0, 14, -5, 0, 5, 0, 0, 6, colors.p2Color);
    const p2TagTxt = this.add
      .text(0, 0, p2TagLabel, { fontSize: '10.5px', fontStyle: 'bold', fontFamily: 'monospace', color: '#ffffff' })
      .setOrigin(0.5);
    this.p2Tag = this.add.container(0, 0, [this.p2TagBox, p2Tri, p2TagTxt]).setDepth(15);

    // Arcade Combo Counter Badges (below Top HUD capsules)
    const p1ComboBg = this.add
      .rectangle(0, 0, 178, 26, 0x050918, 0.9)
      .setStrokeStyle(1.5, 0xfbbf24, 0.95);
    this.p1ComboText = this.add
      .text(0, -2, 'COMBO x2 • x1.15', {
        fontSize: '11px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#fde047',
      })
      .setOrigin(0.5);
    this.p1ComboTimerFill = this.add
      .rectangle(-82, 9, 164, 3, 0xfbbf24)
      .setOrigin(0, 0.5);
    this.p1ComboBox = this.add
      .container(105, 76, [p1ComboBg, this.p1ComboText, this.p1ComboTimerFill])
      .setDepth(14)
      .setVisible(false);

    const p2ComboBg = this.add
      .rectangle(0, 0, 178, 26, 0x050918, 0.9)
      .setStrokeStyle(1.5, 0x38bdf8, 0.95);
    this.p2ComboText = this.add
      .text(0, -2, 'COMBO x2 • x1.15', {
        fontSize: '11px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#38bdf8',
      })
      .setOrigin(0.5);
    this.p2ComboTimerFill = this.add
      .rectangle(82, 9, 164, 3, 0x38bdf8)
      .setOrigin(1, 0.5);
    this.p2ComboBox = this.add
      .container(width - 105, 76, [p2ComboBg, this.p2ComboText, this.p2ComboTimerFill])
      .setDepth(14)
      .setVisible(false);

    // Pistol Magazine & 1s Reload HUD Badges
    const buildAmmoBadge = (cx: number, accent: number) => {
      const bg = this.add
        .rectangle(0, 0, 148, 24, 0x050918, 0.92)
        .setStrokeStyle(1.4, accent, 0.9);
      const txt = this.add
        .text(-64, -3, 'BALAS 3/3', {
          fontSize: '9.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#fdba74',
        })
        .setOrigin(0, 0.5);
      const pips: Phaser.GameObjects.Rectangle[] = [];
      for (let i = 0; i < PISTOL_MAG_SIZE; i++) {
        const pip = this.add
          .rectangle(26 + i * 16, -3, 11, 7, 0xf97316)
          .setStrokeStyle(1, 0xffffff, 0.8);
        pips.push(pip);
      }
      const reloadBg = this.add.rectangle(0, 7, 132, 3.5, 0x1e293b);
      const reloadFill = this.add
        .rectangle(-66, 7, 132, 3.5, 0x38bdf8)
        .setOrigin(0, 0.5)
        .setVisible(false);
      const box = this.add
        .container(cx, 76, [bg, txt, ...pips, reloadBg, reloadFill])
        .setDepth(14)
        .setVisible(false);
      return { box, txt, pips, reloadFill };
    };

    const p1AmmoHud = buildAmmoBadge(278, 0xf97316);
    this.p1AmmoBox = p1AmmoHud.box;
    this.p1AmmoText = p1AmmoHud.txt;
    this.p1AmmoPips = p1AmmoHud.pips;
    this.p1ReloadFill = p1AmmoHud.reloadFill;

    const p2AmmoHud = buildAmmoBadge(width - 278, 0xf97316);
    this.p2AmmoBox = p2AmmoHud.box;
    this.p2AmmoText = p2AmmoHud.txt;
    this.p2AmmoPips = p2AmmoHud.pips;
    this.p2ReloadFill = p2AmmoHud.reloadFill;

    // Bottom Sleek Rounded Control Bar
    const footerBg = this.add.graphics().setDepth(10);
    footerBg.fillStyle(0x060b1e, 0.88);
    footerBg.fillRoundedRect(36, 616, width - 72, 40, 12);
    footerBg.lineStyle(1.6, 0x3b82f6, 0.65);
    footerBg.strokeRoundedRect(36, 616, width - 72, 40, 12);

    const addKeycap = (x: number, kText: string, w: number = 25, borderCol: number = 0x94a3b8, textCol: string = '#f8fafc', fillCol: number = 0x0f172a) => {
      const kg = this.add.graphics().setDepth(11);
      kg.fillStyle(fillCol, 0.96);
      kg.fillRoundedRect(x - w / 2, 624, w, 24, 5);
      kg.lineStyle(1.6, borderCol, 0.95);
      kg.strokeRoundedRect(x - w / 2, 624, w, 24, 5);
      this.add
        .text(x, 636, kText, { fontSize: '10.5px', fontStyle: 'bold', fontFamily: 'monospace', color: textCol })
        .setOrigin(0.5)
        .setDepth(12);
    };

    if (STICKMAN_SESSION_SETTINGS.mode === 'VERSUS_2P') {
      this.add
        .text(
          54,
          636,
          'P1: [WASD] Mover + [ESPACIO] Golpe + [E] Esp  |  P2: [FLECHAS] + [ENTER] Golpe + [SHIFT] Esp',
          { fontSize: '10px', fontStyle: 'bold', color: '#e2e8f0' }
        )
        .setOrigin(0, 0.5)
        .setDepth(12);
    } else {
      addKeycap(68, 'A');
      addKeycap(97, 'D');
      this.add.text(118, 636, 'Mover', { fontSize: '11.5px', fontStyle: 'bold', color: '#f1f5f9' }).setOrigin(0, 0.5).setDepth(12);

      addKeycap(194, 'W');
      this.add.text(215, 636, 'Saltar', { fontSize: '11.5px', fontStyle: 'bold', color: '#f1f5f9' }).setOrigin(0, 0.5).setDepth(12);

      // Drawn Mouse Icon with red left-click highlight matching reference screenshot
      const mg = this.add.graphics().setDepth(12);
      const mx = 294;
      const my = 636;
      mg.fillStyle(0x1e293b, 0.95);
      mg.fillRoundedRect(mx - 10, my - 13, 20, 26, 8);
      // Red active left-click button quadrant
      mg.fillStyle(0xef233c, 1);
      mg.fillRoundedRect(mx - 9, my - 12, 9, 11, { tl: 7, tr: 0, bl: 0, br: 0 });
      mg.lineStyle(1.6, 0xe2e8f0, 0.95);
      mg.strokeRoundedRect(mx - 10, my - 13, 20, 26, 8);
      mg.beginPath();
      mg.moveTo(mx - 10, my - 1);
      mg.lineTo(mx + 10, my - 1);
      mg.moveTo(mx, my - 13);
      mg.lineTo(mx, my - 1);
      mg.strokePath();

      this.add.text(312, 636, 'Atacar / Usar arma', { fontSize: '11.5px', fontStyle: 'bold', color: '#f1f5f9' }).setOrigin(0, 0.5).setDepth(12);

      addKeycap(508, 'ESPACIO', 76, 0xfbbf24, '#fde047', 0x422006);
      this.add.text(556, 636, 'Ataque especial', { fontSize: '11.5px', fontStyle: 'bold', color: '#fde68a' }).setOrigin(0, 0.5).setDepth(12);
    }

    const makeFooterBtn = (x: number, label: string, fill: number, onClick: () => void) => {
      const btn = this.add
        .rectangle(x, 636, 78, 24, fill, 0.96)
        .setStrokeStyle(1, 0x64748b)
        .setInteractive({ useHandCursor: true })
        .setDepth(11);
      this.add
        .text(x, 636, label, { fontSize: '9.5px', fontStyle: 'bold', color: '#ffffff' })
        .setOrigin(0.5)
        .setDepth(12);
      btn.on('pointerdown', onClick);
    };

    makeFooterBtn(width - 362, '⚔ Armas', 0x9a3412, () => {
      if (!this.isMatchOver) {
        this.openArmoryModal();
      }
    });
    makeFooterBtn(width - 276, '⚙ Contraste', 0x065f46, () => {
      window.dispatchEvent(new CustomEvent('open-clinical-settings'));
    });
    makeFooterBtn(width - 190, '⏸ Pausa', 0x1e293b, () => {
      this.togglePause();
    });
    makeFooterBtn(width - 104, '◀ Salir', 0x7f1d1d, () => {
      SoundSystem.getInstance().playButtonClick();
      this.scene.start('StickmanDuelistWelcomeScene');
    });

    // Center Big Announcement Banner
    this.announceText = this.add
      .text(width / 2, 160, '', {
        fontSize: '42px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#fde047',
        stroke: '#020617',
        strokeThickness: 7,
      })
      .setOrigin(0.5)
      .setDepth(20)
      .setAlpha(0);
  }

  private refreshHUDColors(): void {
    const colors = this.getDichopticColors();
    this.p1HudBox.setStrokeStyle(2, colors.p1Color, 0.95);
    this.p2HudBox.setStrokeStyle(2, colors.p2Color, 0.95);
    this.p1SpecFill.setFillStyle(colors.p1Color);
    this.p2SpecFill.setFillStyle(colors.p2Color);
    this.p1HpFill.setFillStyle(0x22c55e, 1);
    this.p2HpFill.setFillStyle(0x22c55e, Math.max(0.55, colors.fellowAlpha));
    this.p1TagBox.setFillStyle(colors.p1Color, 0.92);
    this.p2TagBox.setFillStyle(colors.p2Color, 0.92);
    this.drawHudAvatars();
    this.p1Orbs.forEach((orb, i) => {
      orb.setStrokeStyle(2, colors.p1Color);
      orb.setFillStyle(this.p1Wins > i ? colors.p1Color : 0x0f172a);
    });
    this.p2Orbs.forEach((orb, i) => {
      orb.setStrokeStyle(2, colors.p2Color);
      orb.setFillStyle(this.p2Wins > i ? colors.p2Color : 0x0f172a);
    });
  }

  private startRound(): void {
    this.roundEnded = false;
    this.roundTime = 0;
    this.hitstopTimer = 0;
    this.clashCooldown = 0;
    this.projectiles = [];
    this.shockwaves = [];
    this.ragdolls = [];

    // Initialize runtime platforms & hazards
    this.platforms = this.arena.platforms.map((p) => ({
      ...p,
      currX: p.x,
      currY: p.y,
      dx: 0,
      dy: 0,
    }));

    this.hazards = this.arena.hazards.map((h) => ({
      ...h,
      currX: h.x,
      currY: h.y,
      angle: 0,
    }));

    const isSurvival = STICKMAN_SESSION_SETTINGS.mode === 'SURVIVAL';
    const p1PrevHp = isSurvival && this.waveNumber > 1 && this.p1 ? Math.min(100, this.p1.hp + 35) : 100;

    let p2WeaponId = STICKMAN_SESSION_SETTINGS.p2Weapon;
    if (isSurvival && this.waveNumber > 1) {
      const pick = STICKMAN_WEAPON_LIST[(this.waveNumber - 1) % STICKMAN_WEAPON_LIST.length];
      p2WeaponId = pick.id;
    }

    const aiMaxHp = isSurvival ? 85 + (this.waveNumber - 1) * 15 : 100;
    const p2IsAI = !this.isOnlineMatch && STICKMAN_SESSION_SETTINGS.mode !== 'VERSUS_2P';

    const players = multiplayerClient.getSnapshot().room?.players ?? [];
    const hostPlayer = players.find((p) => p.isHost) ?? players[0];
    const guestPlayer = players.find((p) => !p.isHost) ?? players[1];

    const p1Label = this.isOnlineMatch && hostPlayer ? hostPlayer.name.toUpperCase() : 'JUGADOR 1';
    const p2Label =
      this.isOnlineMatch && guestPlayer
        ? guestPlayer.name.toUpperCase()
        : isSurvival
        ? `OLEADA ${this.waveNumber}`
        : p2IsAI
        ? 'IA RIVAL'
        : 'JUGADOR 2';

    this.p1 = this.createFighter(
      'P1',
      p1Label,
      false,
      this.arena.spawnP1.x,
      this.arena.spawnP1.y,
      1,
      STICKMAN_SESSION_SETTINGS.p1Weapon,
      100,
      p1PrevHp
    );

    this.p2 = this.createFighter(
      'P2',
      p2Label,
      p2IsAI,
      this.arena.spawnP2.x,
      this.arena.spawnP2.y,
      -1,
      p2WeaponId,
      aiMaxHp,
      aiMaxHp
    );

    this.p1NameText.setText(
      `${p1Label.slice(0, 10)} • ${this.p1.weapon.shortName.toUpperCase()}`
    );

    if (isSurvival) {
      this.roundText.setText(`OLEADA ${this.waveNumber}`);
      this.p2NameText.setText(`OLEADA ${this.waveNumber} • ${STICKMAN_WEAPONS[p2WeaponId].shortName.toUpperCase()}`);
    } else {
      this.roundText.setText(`RONDA ${this.roundNumber}`);
      if (this.isOnlineMatch) {
        this.p2NameText.setText(
          `${p2Label.slice(0, 10)} • ${this.p2.weapon.shortName.toUpperCase()}`
        );
      }
    }

    this.refreshHUDColors();
    this.showBanner(isSurvival ? `OLEADA ${this.waveNumber} — ¡LUCHA!` : `RONDA ${this.roundNumber} — ¡PELEA!`, '#fde047');
  }

  private createFighter(
    id: 'P1' | 'P2',
    label: string,
    isAI: boolean,
    x: number,
    y: number,
    facing: 1 | -1,
    weaponId: StickmanWeaponId,
    maxHp: number,
    hp: number
  ): FighterState {
    const scarf: ScarfNode[] = [];
    for (let i = 0; i < 6; i++) {
      scarf.push({ x: x - facing * i * 6, y: y - 48 });
    }
    const useUpgradedStats = !isAI;
    const weapon = useUpgradedStats
      ? getUpgradedWeaponDef(weaponId)
      : { ...STICKMAN_WEAPONS[weaponId] };
    return {
      id,
      label,
      isAI,
      x,
      y,
      prevY: y,
      vx: 0,
      vy: 0,
      facing,
      grounded: false,
      jumpsLeft: 2,
      hp,
      maxHp,
      weapon,
      armAngle: facing === 1 ? -0.35 : Math.PI + 0.35,
      armAngVel: 0,
      swingTimer: 0,
      swingDir: 1,
      whirlTimer: 0,
      dashTimer: 0,
      invulnTimer: 0.35,
      hitFlashTimer: 0,
      specialCooldown: 0,
      walkPhase: 0,
      tilt: 0,
      headRecoilX: 0,
      headRecoilY: 0,
      handX: x + facing * 28,
      handY: y - 36,
      tipX: x + facing * (28 + weapon.reach),
      tipY: y - 36,
      prevTipX: x + facing * (28 + weapon.reach),
      prevTipY: y - 36,
      dropThroughTimer: 0,
      scarf,
      arcHistory: [],
      dustCooldown: 0,
      comboCount: 0,
      comboTimer: 0,
      maxCombo: 0,
      alive: true,
      aiThinkTimer: 0,
      aiJumpCooldown: 0,
      aiDesiredX: x,
      pistolAmmo: PISTOL_MAG_SIZE,
      pistolReloadTimer: 0,
    };
  }

  private showBanner(text: string, color: string): void {
    this.announceText.setText(text).setColor(color).setAlpha(1).setScale(0.8);
    this.tweens.killTweensOf(this.announceText);
    this.tweens.add({
      targets: this.announceText,
      scale: 1.05,
      duration: 240,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: this.announceText,
          alpha: 0,
          delay: 650,
          duration: 380,
        });
      },
    });
  }

  update(_time: number, rawDelta: number): void {
    if (!this.isOnlineMatch && (Phaser.Input.Keyboard.JustDown(this.keys.p) || Phaser.Input.Keyboard.JustDown(this.keys.esc))) {
      if (!this.isMatchOver) {
        this.togglePause();
      }
    }

    if (this.isPaused) return;

    const dt = Math.min(rawDelta, 34) * 0.001;
    this.elapsedTime += dt;

    if (this.isOnlineMatch && !this.isOnlineHost) {
      this.updatePlatformsAndHazards(dt);
      this.sendOnlineGuestInput(dt);
      // Smooth local interpolation of fighter kinematics between 20Hz snapshots
      for (const f of [this.p1, this.p2]) {
        if (!f || !f.alive) continue;
        f.x += f.vx * dt * 0.35;
        f.y += f.vy * dt * 0.35;
        f.armAngle += f.armAngVel * dt * 0.65;
        const shoulderX = f.x + Math.sin(f.tilt) * 10;
        const shoulderY = f.y - 36;
        f.handX = shoulderX + Math.cos(f.armAngle) * 26;
        f.handY = shoulderY + Math.sin(f.armAngle) * 26;
        f.tipX = f.handX + Math.cos(f.armAngle) * f.weapon.reach;
        f.tipY = f.handY + Math.sin(f.armAngle) * f.weapon.reach;
        if (f.hitFlashTimer > 0) f.hitFlashTimer = Math.max(0, f.hitFlashTimer - dt);
        f.scarf[0].x = f.x + Math.sin(f.tilt) * 14;
        f.scarf[0].y = f.y - 50;
        for (let i = 1; i < f.scarf.length; i++) {
          const prev = f.scarf[i - 1];
          const curr = f.scarf[i];
          const dx = curr.x - prev.x;
          const dy = curr.y - prev.y + 0.6;
          const d = Math.hypot(dx, dy) || 1;
          curr.x = prev.x + (dx / d) * 7 - f.vx * 0.004;
          curr.y = prev.y + (dy / d) * 7;
        }
      }
      this.updateParticlesAndEffects(dt);
      this.updateHUD();
      this.renderAll();
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateParticlesAndEffects(dt * 0.35);
      this.renderAll();
      return;
    }

    this.roundTime += dt;
    if (this.clashCooldown > 0) this.clashCooldown -= dt;

    this.updatePlatformsAndHazards(dt);

    if (!this.roundEnded && !this.isMatchOver) {
      AchievementManager.tickErrorFree('stickman_duelist', Math.min(rawDelta, 50));
      this.updatePlayerControls(dt);
      if (this.isOnlineMatch && this.isOnlineHost) {
        this.updateRemoteP2Controls(dt);
      } else if (this.p2.isAI) {
        const aiStartMs = performance.now();
        this.updateAI(this.p2, this.p1, dt);
        PerformanceMonitor.recordAiTime(performance.now() - aiStartMs);
      } else {
        this.updatePlayer2Controls(dt);
      }

      this.updateFighterPhysics(this.p1, dt);
      this.updateFighterPhysics(this.p2, dt);

      this.resolveCombat();
      this.updateProjectiles(dt);
      this.checkHazardHits(this.p1);
      this.checkHazardHits(this.p2);
      this.checkRoundKO();
    } else if (this.roundEnded && !this.isMatchOver) {
      this.roundTransitionTimer -= dt;
      if (this.roundTransitionTimer <= 0) {
        this.startRound();
      }
    }

    if (this.isOnlineMatch && this.isOnlineHost) {
      this.broadcastOnlineHostState(dt);
    }

    this.updateParticlesAndEffects(dt);
    this.updateHUD();
    this.renderAll();
  }

  private sendOnlineGuestInput(dt: number): void {
    if (this.isMatchOver) return;
    const left = this.keys.a.isDown || this.keys.left.isDown;
    const right = this.keys.d.isDown || this.keys.right.isDown;
    const down = this.keys.s.isDown || this.keys.down.isDown;
    const jumpJust =
      Phaser.Input.Keyboard.JustDown(this.keys.w) ||
      Phaser.Input.Keyboard.JustDown(this.keys.up);
    const swingJust =
      Phaser.Input.Keyboard.JustDown(this.keys.f) ||
      Phaser.Input.Keyboard.JustDown(this.keys.space) ||
      Phaser.Input.Keyboard.JustDown(this.keys.enter) ||
      Phaser.Input.Keyboard.JustDown(this.keys.k);
    const specialJust =
      Phaser.Input.Keyboard.JustDown(this.keys.e) ||
      Phaser.Input.Keyboard.JustDown(this.keys.shift) ||
      Phaser.Input.Keyboard.JustDown(this.keys.l);

    this.mpInputAccum += dt;
    const changedDir =
      left !== this.prevSyncInput.left ||
      right !== this.prevSyncInput.right ||
      down !== this.prevSyncInput.down;

    if (jumpJust || swingJust || specialJust || changedDir || this.mpInputAccum >= 0.05) {
      this.mpInputAccum = 0;
      this.prevSyncInput = { left, right, down };
      multiplayerClient.sendAction('sd_input', {
        l: left ? 1 : 0,
        r: right ? 1 : 0,
        d: down ? 1 : 0,
        j: jumpJust ? 1 : 0,
        sw: swingJust ? 1 : 0,
        sp: specialJust ? 1 : 0,
      });
    }
  }

  private updateRemoteP2Controls(dt: number): void {
    const f = this.p2;
    if (!f.alive) return;
    const rIn = this.remoteP2Input;
    this.applyFighterMovementInput(
      f,
      this.p1,
      rIn.left,
      rIn.right,
      rIn.jumpJust,
      rIn.down,
      dt,
      false
    );
    if (rIn.swingJust) {
      this.triggerSwing(f, this.p1);
    }
    if (rIn.specialJust) {
      this.triggerSpecial(f, this.p1);
    }
    rIn.jumpJust = false;
    rIn.swingJust = false;
    rIn.specialJust = false;
  }

  private packFighterState(f: FighterState) {
    return [
      Math.round(f.x),
      Math.round(f.y),
      Math.round(f.vx),
      Math.round(f.vy),
      Math.round(f.hp),
      f.facing,
      Number(f.armAngle.toFixed(2)),
      Number(f.armAngVel.toFixed(1)),
      Number(f.swingTimer.toFixed(2)),
      Number(f.whirlTimer.toFixed(2)),
      Number(f.specialCooldown.toFixed(2)),
      f.alive ? 1 : 0,
      f.hitFlashTimer > 0 ? 1 : 0,
    ];
  }

  private broadcastOnlineHostState(dt: number): void {
    this.mpStateAccum += dt;
    this.mpTelemetryAccum += dt;

    if (this.mpStateAccum >= 0.045) {
      this.mpStateAccum = 0;
      multiplayerClient.sendAction('sd_state', {
        t: Number(this.elapsedTime.toFixed(2)),
        rt: Number(this.roundTime.toFixed(1)),
        rn: this.roundNumber,
        w1: this.p1Wins,
        w2: this.p2Wins,
        re: this.roundEnded ? 1 : 0,
        mo: this.isMatchOver ? 1 : 0,
        p1: this.packFighterState(this.p1),
        p2: this.packFighterState(this.p2),
        pr: this.projectiles.slice(0, 12).map((pr) => [
          pr.owner,
          pr.kind,
          Math.round(pr.x),
          Math.round(pr.y),
          Math.round(pr.vx),
          Math.round(pr.vy),
          pr.radius,
          pr.color,
          Number(pr.angle.toFixed(2)),
        ]),
      });
    }

    if (this.mpTelemetryAccum >= 0.35 && !this.isMatchOver) {
      this.mpTelemetryAccum = 0;
      multiplayerClient.sendTelemetry({
        score: this.p1Wins * 500 + Math.max(0, Math.round(this.p1.hp)),
        kills: this.p1Wins,
        hpPct: Math.max(0, Math.round((this.p1.hp / this.p1.maxHp) * 100)),
        statusLabel: `R${this.roundNumber} • ${this.p1Wins}-${this.p2Wins}`,
      });
    }
  }

  private applyOnlineHostState(p: Record<string, unknown>): void {
    if (typeof p.t === 'number') this.elapsedTime = p.t;
    if (typeof p.rt === 'number') this.roundTime = p.rt;
    const prevW1 = this.p1Wins;
    const prevW2 = this.p2Wins;
    if (typeof p.rn === 'number' && p.rn !== this.roundNumber) {
      this.roundNumber = p.rn;
      this.roundText?.setText(`RONDA ${this.roundNumber}`);
    }
    if (typeof p.w1 === 'number') this.p1Wins = p.w1;
    if (typeof p.w2 === 'number') this.p2Wins = p.w2;
    this.roundEnded = Boolean(p.re);
    this.isMatchOver = Boolean(p.mo);

    if (this.p1Wins !== prevW1 || this.p2Wins !== prevW2) {
      this.refreshHUDColors();
    }

    const applyPack = (f: FighterState, row: unknown) => {
      if (!Array.isArray(row) || row.length < 13) return;
      const wasAlive = f.alive;
      f.x = Number(row[0]);
      f.y = Number(row[1]);
      f.vx = Number(row[2]);
      f.vy = Number(row[3]);
      f.hp = Number(row[4]);
      f.facing = Number(row[5]) >= 0 ? 1 : -1;
      f.armAngle = Number(row[6]);
      f.armAngVel = Number(row[7]);
      f.swingTimer = Number(row[8]);
      f.whirlTimer = Number(row[9]);
      f.specialCooldown = Number(row[10]);
      f.alive = Boolean(row[11]);
      if (row[12]) f.hitFlashTimer = 0.12;
      if (wasAlive && !f.alive) {
        this.triggerRagdollKO(f);
        SoundSystem.getInstance().playStickKO();
      }
    };

    applyPack(this.p1, p.p1);
    applyPack(this.p2, p.p2);

    if (Array.isArray(p.pr)) {
      this.projectiles = (p.pr as unknown[][]).map((row) => ({
        owner: row[0] === 'P2' ? 'P2' : 'P1',
        kind: (typeof row[1] === 'string' ? row[1] : 'wave') as StickProjectile['kind'],
        x: Number(row[2]),
        y: Number(row[3]),
        vx: Number(row[4]),
        vy: Number(row[5]),
        radius: Number(row[6] ?? 16),
        damage: 0,
        knockback: 0,
        color: Number(row[7] ?? 0x38bdf8),
        age: 0,
        maxAge: 1,
        angle: Number(row[8] ?? 0),
        returning: false,
        hitIds: new Set(),
      }));
    }

    if (this.isMatchOver && !this.mpEndSent) {
      this.mpEndSent = true;
      const p2Won = this.p2Wins >= 2;
      multiplayerClient.finishRun({
        score: this.p2Wins * 500 + Math.max(0, Math.round(this.p2.hp)),
        kills: this.p2Wins,
        hpPct: Math.max(0, Math.round((this.p2.hp / this.p2.maxHp) * 100)),
        eliminated: !p2Won,
        statusLabel: p2Won ? 'Ganador' : 'Eliminado',
      });
    } else if (!this.isMatchOver && Math.random() < 0.25) {
      multiplayerClient.sendTelemetry({
        score: this.p2Wins * 500 + Math.max(0, Math.round(this.p2.hp)),
        kills: this.p2Wins,
        hpPct: Math.max(0, Math.round((this.p2.hp / this.p2.maxHp) * 100)),
        statusLabel: `R${this.roundNumber} • ${this.p1Wins}-${this.p2Wins}`,
      });
    }
  }

  private updatePlatformsAndHazards(dt: number): void {
    for (const plat of this.platforms) {
      const oldX = plat.currX;
      const oldY = plat.currY;
      if (plat.moving) {
        const phase = plat.moving.phase ?? 0;
        const offset = Math.sin(this.elapsedTime * plat.moving.speed + phase) * plat.moving.range;
        plat.currX = plat.moving.axis === 'x' ? plat.x + offset : plat.x;
        plat.currY = plat.moving.axis === 'y' ? plat.y + offset : plat.y;
      }
      plat.dx = plat.currX - oldX;
      plat.dy = plat.currY - oldY;
    }

    for (const haz of this.hazards) {
      haz.angle += dt * 9;
      if (haz.orbit) {
        const phase = haz.orbit.phase ?? 0;
        const offset = Math.sin(this.elapsedTime * haz.orbit.speed + phase) * haz.orbit.range;
        haz.currX = haz.orbit.axis === 'x' ? haz.x + offset : haz.x;
        haz.currY = haz.orbit.axis === 'y' ? haz.y + offset : haz.y;
      }
    }
  }

  private updatePlayerControls(dt: number): void {
    const f = this.p1;
    if (!f.alive) return;

    const isSinglePlayer = STICKMAN_SESSION_SETTINGS.mode !== 'VERSUS_2P';
    const left = this.keys.a.isDown || (isSinglePlayer && this.keys.left.isDown);
    const right = this.keys.d.isDown || (isSinglePlayer && this.keys.right.isDown);
    const jumpJust =
      Phaser.Input.Keyboard.JustDown(this.keys.w) ||
      (isSinglePlayer && Phaser.Input.Keyboard.JustDown(this.keys.up));
    const downHeld = this.keys.s.isDown || (isSinglePlayer && this.keys.down.isDown);

    this.applyFighterMovementInput(f, this.p2, left, right, jumpJust, downHeld, dt, true);

    if (isSinglePlayer) {
      if (Phaser.Input.Keyboard.JustDown(this.keys.f)) {
        this.triggerSwing(f, this.p2);
      }
      if (
        Phaser.Input.Keyboard.JustDown(this.keys.space) ||
        Phaser.Input.Keyboard.JustDown(this.keys.e)
      ) {
        this.triggerSpecial(f, this.p2);
      }
    } else {
      if (
        Phaser.Input.Keyboard.JustDown(this.keys.space) ||
        Phaser.Input.Keyboard.JustDown(this.keys.f)
      ) {
        this.triggerSwing(f, this.p2);
      }
      if (Phaser.Input.Keyboard.JustDown(this.keys.e)) {
        this.triggerSpecial(f, this.p2);
      }
    }
  }

  private updatePlayer2Controls(dt: number): void {
    const f = this.p2;
    if (!f.alive) return;

    const left = this.keys.left.isDown;
    const right = this.keys.right.isDown;
    const jumpJust = Phaser.Input.Keyboard.JustDown(this.keys.up);
    const downHeld = this.keys.down.isDown;

    this.applyFighterMovementInput(f, this.p1, left, right, jumpJust, downHeld, dt, false);

    if (
      Phaser.Input.Keyboard.JustDown(this.keys.enter) ||
      Phaser.Input.Keyboard.JustDown(this.keys.k)
    ) {
      this.triggerSwing(f, this.p1);
    }

    if (
      Phaser.Input.Keyboard.JustDown(this.keys.shift) ||
      Phaser.Input.Keyboard.JustDown(this.keys.l)
    ) {
      this.triggerSpecial(f, this.p1);
    }
  }

  private applyFighterMovementInput(
    f: FighterState,
    opp: FighterState,
    left: boolean,
    right: boolean,
    jumpJust: boolean,
    downHeld: boolean,
    dt: number,
    allowMouseAim: boolean
  ): void {
    const accel = f.grounded ? 2350 : 1450;
    const maxRun = 335;

    if (left && !right) {
      if (f.vx > -maxRun) {
        f.vx = Math.max(-maxRun, f.vx - accel * dt);
      }
      f.facing = -1;
    } else if (right && !left) {
      if (f.vx < maxRun) {
        f.vx = Math.min(maxRun, f.vx + accel * dt);
      }
      f.facing = 1;
    } else {
      // Smooth ground/air damping
      const drag = f.grounded ? 0.84 : 0.96;
      f.vx *= Math.pow(drag, dt * 60);
    }

    if (jumpJust && f.jumpsLeft > 0) {
      const isSecond = f.jumpsLeft === 1;
      f.vy = isSecond ? -520 : -595;
      f.grounded = false;
      f.jumpsLeft--;
      this.spawnBurst(f.x, f.y + 18, 0xcbd5e1, 6, 120);
    }

    if (downHeld) {
      if (!f.grounded) {
        f.vy += 1200 * dt;
      } else {
        f.dropThroughTimer = 0.16;
      }
      // Guard / spin weapon posture while holding Down!
      f.armAngVel += f.facing * 26 * f.weapon.swingSpeed * dt;
    }

    // Mouse aim if moved recently in 1P
    if (
      allowMouseAim &&
      this.useMouseAim &&
      this.time.now - this.lastMouseMoveTime < 2800 &&
      f.whirlTimer <= 0 &&
      f.swingTimer <= 0
    ) {
      const ptr = this.input.activePointer;
      const dx = ptr.worldX - f.x;
      const dy = ptr.worldY - (f.y - 36);
      const targetAngle = Math.atan2(dy, dx);
      this.steerArmToward(f, targetAngle, dt, 15);
      if (Math.abs(dx) > 12) {
        f.facing = dx >= 0 ? 1 : -1;
      }
    } else if (f.whirlTimer <= 0 && f.swingTimer <= 0 && !downHeld) {
      // Supreme Duelist automatic dynamic arm aim toward opponent + momentum sway
      const dx = opp.x - f.x;
      const dy = opp.y - f.y;
      const baseAngle =
        Math.abs(dx) < 220
          ? Math.atan2(dy, dx) + Math.sin(this.elapsedTime * 5.2 + (f.id === 'P1' ? 0 : 2)) * 0.48
          : f.facing === 1
          ? -0.35 + Math.sin(this.elapsedTime * 4) * 0.25
          : Math.PI + 0.35 - Math.sin(this.elapsedTime * 4) * 0.25;
      this.steerArmToward(f, baseAngle, dt, 9.5);
    }
  }

  private steerArmToward(f: FighterState, targetAngle: number, dt: number, stiffness: number): void {
    let diff = targetAngle - f.armAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    f.armAngVel += diff * stiffness * f.weapon.swingSpeed * dt * 11;
    f.armAngVel *= Math.pow(0.86, dt * 60);
  }

  private triggerSwing(f: FighterState, opp: FighterState): void {
    if (!f.alive || f.swingTimer > 0.08) return;
    if (f.weapon.id === 'plasma_pistol') {
      if (f.pistolReloadTimer > 0) return;
      if (f.pistolAmmo <= 0) {
        f.pistolReloadTimer = PISTOL_RELOAD_SEC;
        this.spawnFloatingLabel(f.x, f.y - 82, '🔄 RECARGANDO (1s)', '#fb923c');
        SoundSystem.getInstance().playIncorrectClick();
        return;
      }
    }
    f.swingTimer = 0.28;
    f.swingDir = f.swingDir === 1 ? -1 : 1;

    const dx = opp.x - f.x;
    if (Math.abs(dx) > 10) {
      f.facing = dx >= 0 ? 1 : -1;
    }

    const impulse = (f.weapon.heavy ? 18 : 24) * f.weapon.swingSpeed;
    f.armAngVel = f.facing * f.swingDir * impulse;

    // Slight forward combat step
    f.vx += f.facing * (f.grounded ? 110 : 75);
    SoundSystem.getInstance().playStickSwing(f.weapon.heavy);

    // Arco de Plasma & Pistola de Plasma fire ranged energy projectiles on normal attacks
    if (f.weapon.id === 'plasma_bow' || f.weapon.id === 'plasma_pistol') {
      const colors = this.getDichopticColors();
      const fxColor = f.id === 'P1' ? colors.p1Color : colors.p2Color;
      const aimAngle = Math.atan2(opp.y - 34 - (f.y - 34), opp.x - f.x);
      const isPistol = f.weapon.id === 'plasma_pistol';
      this.projectiles.push({
        owner: f.id,
        kind: isPistol ? 'plasma_bolt' : 'arrow',
        x: f.x + f.facing * 26,
        y: f.y - 34,
        vx: Math.cos(aimAngle) * (isPistol ? 860 : 760),
        vy: Math.sin(aimAngle) * (isPistol ? 860 : 760),
        radius: isPistol ? 13 : 14,
        damage: Math.max(8, Math.round(f.weapon.damage * (isPistol ? 0.62 : 0.65))),
        knockback: isPistol ? 230 : 260,
        color: fxColor,
        age: 0,
        maxAge: 1.25,
        angle: aimAngle,
        returning: false,
        hitIds: new Set(),
      });
      if (isPistol) {
        f.pistolAmmo = Math.max(0, f.pistolAmmo - 1);
        if (f.pistolAmmo <= 0) {
          f.pistolReloadTimer = PISTOL_RELOAD_SEC;
          this.spawnFloatingLabel(f.x, f.y - 82, '🔄 RECARGANDO (1s)', '#fb923c');
        }
      }
    }
  }

  private triggerSpecial(f: FighterState, opp: FighterState): void {
    if (!f.alive || f.specialCooldown > 0) return;
    f.specialCooldown = f.weapon.specialCooldownMs * 0.001;
    SoundSystem.getInstance().playStickSpecial();
    if (f.id === 'P1') {
      AchievementManager.recordStat('stickman_duelist', 'sd_parries', 1);
    }

    const colors = this.getDichopticColors();
    const fxColor = f.id === 'P1' ? colors.p1Color : colors.p2Color;
    const aimAngle = Math.atan2(opp.y - f.y, opp.x - f.x);
    const dir = opp.x >= f.x ? 1 : -1;
    f.facing = dir;

    this.spawnFloatingLabel(f.x, f.y - 82, f.weapon.specialName.toUpperCase() + '!', '#fde047');

    switch (f.weapon.id) {
      case 'katana': {
        this.projectiles.push({
          owner: f.id,
          kind: 'wave',
          x: f.x + dir * 32,
          y: f.y - 34,
          vx: Math.cos(aimAngle) * 690,
          vy: Math.sin(aimAngle) * 690,
          radius: 23,
          damage: 22,
          knockback: 460,
          color: fxColor,
          age: 0,
          maxAge: 1.4,
          angle: aimAngle,
          returning: false,
          hitIds: new Set(),
        });
        f.vx += dir * 185;
        break;
      }
      case 'hammer': {
        f.vy = Math.min(f.vy, -140);
        f.armAngVel = dir * 24;
        this.shockwaves.push({
          x: f.x,
          y: f.y,
          radius: 20,
          maxRadius: 210,
          color: fxColor,
          alpha: 1,
        });
        this.cameras.main.shake(180, 0.01);
        const dist = Phaser.Math.Distance.Between(f.x, f.y, opp.x, opp.y);
        if (dist < 215 && opp.alive) {
          this.applyDamage(opp, f, 26, (opp.x - f.x >= 0 ? 1 : -1) * 580, -490, true, 'ONDA SÍSMICA');
        }
        break;
      }
      case 'axe': {
        f.whirlTimer = 1.05;
        f.vy = Math.min(f.vy, -240);
        f.vx = dir * 280;
        break;
      }
      case 'spear': {
        f.dashTimer = 0.28;
        f.vx = dir * 780;
        f.vy = -80;
        f.armAngle = dir === 1 ? 0 : Math.PI;
        f.armAngVel = 0;
        this.spawnBurst(f.x, f.y - 30, fxColor, 14, 240);
        break;
      }
      case 'scythe': {
        this.projectiles.push({
          owner: f.id,
          kind: 'scythe_hook',
          x: f.x + dir * 26,
          y: f.y - 34,
          vx: Math.cos(aimAngle) * 560,
          vy: Math.sin(aimAngle) * 560,
          radius: 24,
          damage: 18,
          knockback: -520, // pulls opponent toward caster!
          color: fxColor,
          age: 0,
          maxAge: 1.35,
          angle: 0,
          returning: false,
          hitIds: new Set(),
        });
        break;
      }
      case 'plasma_pistol': {
        for (const offset of [-0.11, 0, 0.11]) {
          const ang = aimAngle + offset;
          this.projectiles.push({
            owner: f.id,
            kind: 'plasma_bolt',
            x: f.x + dir * 28,
            y: f.y - 36,
            vx: Math.cos(ang) * 940,
            vy: Math.sin(ang) * 940,
            radius: 14,
            damage: Math.max(9, Math.round(f.weapon.damage * 0.68)),
            knockback: 280,
            color: fxColor,
            age: 0,
            maxAge: 1.3,
            angle: ang,
            returning: false,
            hitIds: new Set(),
          });
        }
        this.spawnBurst(f.x + dir * 28, f.y - 36, 0xf97316, 10, 220);
        break;
      }
      case 'twin_blades': {
        f.whirlTimer = 0.48;
        f.vx = dir * 360;
        f.vy = Math.min(f.vy, -120);
        for (const offset of [-0.14, 0.14]) {
          this.projectiles.push({
            owner: f.id,
            kind: 'wave',
            x: f.x + dir * 28,
            y: f.y - 34,
            vx: Math.cos(aimAngle + offset) * 700,
            vy: Math.sin(aimAngle + offset) * 700,
            radius: 19,
            damage: Math.round(f.weapon.damage * 0.85),
            knockback: 360,
            color: fxColor,
            age: 0,
            maxAge: 1.15,
            angle: aimAngle + offset,
            returning: false,
            hitIds: new Set(),
          });
        }
        break;
      }
      case 'plasma_bow': {
        for (const offset of [-0.13, 0, 0.13]) {
          const ang = aimAngle + offset;
          this.projectiles.push({
            owner: f.id,
            kind: 'arrow',
            x: f.x + dir * 26,
            y: f.y - 36,
            vx: Math.cos(ang) * 860,
            vy: Math.sin(ang) * 860,
            radius: 15,
            damage: Math.round(f.weapon.damage * 0.72),
            knockback: 320,
            color: fxColor,
            age: 0,
            maxAge: 1.4,
            angle: ang,
            returning: false,
            hitIds: new Set(),
          });
        }
        break;
      }
      case 'energy_shield': {
        f.invulnTimer = Math.max(f.invulnTimer, 0.55);
        f.dashTimer = 0.24;
        f.vx = dir * 560;
        f.vy = Math.min(f.vy, -110);
        this.shockwaves.push({
          x: f.x,
          y: f.y - 24,
          radius: 18,
          maxRadius: 195,
          color: fxColor,
          alpha: 1,
        });
        const dist = Phaser.Math.Distance.Between(f.x, f.y, opp.x, opp.y);
        if (dist < 195 && opp.alive) {
          this.applyDamage(
            opp,
            f,
            Math.round(f.weapon.damage * 1.1),
            (opp.x - f.x >= 0 ? 1 : -1) * 640,
            -440,
            true,
            'PULSO ÉGIDA'
          );
        }
        break;
      }
    }
  }

  private updateAI(ai: FighterState, target: FighterState, dt: number): void {
    if (!ai.alive || !target.alive) return;

    const diff = STICKMAN_SESSION_SETTINGS.difficulty;
    const aggression = diff === 'MAESTRO' ? 0.92 : diff === 'NORMAL' ? 0.7 : 0.45;
    const reactionDelay = diff === 'MAESTRO' ? 0.08 : diff === 'NORMAL' ? 0.16 : 0.3;

    ai.aiThinkTimer -= dt;
    if (ai.aiJumpCooldown > 0) ai.aiJumpCooldown -= dt;

    // Survival wave scaling
    const speedBonus = STICKMAN_SESSION_SETTINGS.mode === 'SURVIVAL' ? Math.min(1.28, 1 + (this.waveNumber - 1) * 0.05) : 1;

    // Check if near platform edge or over abyss
    const groundBelow = this.findPlatformUnder(ai.x, ai.y, 260);
    const groundAhead = this.findPlatformUnder(ai.x + ai.facing * 52, ai.y, 240);

    let desiredMoveX = target.x - ai.x;
    // If no ground under AI or falling toward deathY, steer urgently toward nearest platform!
    if (!groundBelow || ai.y > 515) {
      let bestPlat = this.platforms[0];
      let bestDist = Infinity;
      for (const p of this.platforms) {
        const d = Math.hypot(p.currX - ai.x, p.currY - ai.y);
        if (d < bestDist) {
          bestDist = d;
          bestPlat = p;
        }
      }
      if (bestPlat) {
        desiredMoveX = bestPlat.currX - ai.x;
      }
      if (ai.jumpsLeft > 0 && ai.vy > 30 && ai.aiJumpCooldown <= 0) {
        ai.vy = -565;
        ai.jumpsLeft--;
        ai.aiJumpCooldown = 0.28;
      }
    }

    // Avoid walking blindly off edge unless chasing aggressively with jumps
    if (ai.grounded && !groundAhead && ai.jumpsLeft > 0 && Math.abs(target.x - ai.x) > 120) {
      ai.vy = -590;
      ai.grounded = false;
      ai.jumpsLeft--;
      ai.aiJumpCooldown = 0.35;
    }

    // Avoid hazards nearby
    for (const h of this.hazards) {
      const distHaz = Phaser.Math.Distance.Between(ai.x, ai.y - 20, h.currX, h.currY);
      if (distHaz < 95 && ai.jumpsLeft > 0 && ai.aiJumpCooldown <= 0) {
        ai.vy = -580;
        ai.grounded = false;
        ai.jumpsLeft--;
        ai.aiJumpCooldown = 0.45;
      }
    }

    const moveLeft = desiredMoveX < -42;
    const moveRight = desiredMoveX > 42;
    const accel = (ai.grounded ? 2100 : 1380) * speedBonus;
    const maxRun = 315 * speedBonus;

    if (moveLeft) {
      if (ai.vx > -maxRun) ai.vx = Math.max(-maxRun, ai.vx - accel * dt);
      ai.facing = -1;
    } else if (moveRight) {
      if (ai.vx < maxRun) ai.vx = Math.min(maxRun, ai.vx + accel * dt);
      ai.facing = 1;
    } else {
      ai.vx *= Math.pow(ai.grounded ? 0.85 : 0.96, dt * 60);
    }

    // Jump up to reach target on higher platform
    if (
      target.y < ai.y - 85 &&
      ai.grounded &&
      ai.jumpsLeft > 0 &&
      ai.aiJumpCooldown <= 0 &&
      Math.random() < aggression * 0.08
    ) {
      ai.vy = -595;
      ai.grounded = false;
      ai.jumpsLeft--;
      ai.aiJumpCooldown = 0.55;
    }

    // Combat AI Decisions
    const distToTarget = Phaser.Math.Distance.Between(ai.x, ai.y, target.x, target.y);
    if (ai.aiThinkTimer <= 0) {
      ai.aiThinkTimer = reactionDelay;

      if (distToTarget < ai.weapon.reach + 42 && Math.random() < aggression) {
        this.triggerSwing(ai, target);
      } else if (
        ai.specialCooldown <= 0 &&
        distToTarget < 340 &&
        Math.random() < aggression * 0.6
      ) {
        this.triggerSpecial(ai, target);
      }
    }

    // Active arm aim toward player
    if (ai.whirlTimer <= 0 && ai.swingTimer <= 0) {
      const targetAngle = Math.atan2(target.y - ai.y, target.x - ai.x) +
        Math.sin(this.elapsedTime * 5.8) * 0.55;
      this.steerArmToward(ai, targetAngle, dt, 11 * speedBonus);
    }
  }

  private findPlatformUnder(x: number, y: number, maxDrop: number): RuntimePlatform | null {
    for (const p of this.platforms) {
      if (
        x >= p.currX - p.w * 0.5 &&
        x <= p.currX + p.w * 0.5 &&
        p.currY >= y - 10 &&
        p.currY <= y + maxDrop
      ) {
        return p;
      }
    }
    return null;
  }

  private updateFighterPhysics(f: FighterState, dt: number): void {
    if (!f.alive) return;

    f.prevY = f.y;
    f.prevTipX = f.tipX;
    f.prevTipY = f.tipY;

    if (f.invulnTimer > 0) f.invulnTimer -= dt;
    if (f.hitFlashTimer > 0) f.hitFlashTimer -= dt;
    if (f.specialCooldown > 0) f.specialCooldown = Math.max(0, f.specialCooldown - dt);
    if (f.pistolReloadTimer > 0) {
      f.pistolReloadTimer = Math.max(0, f.pistolReloadTimer - dt);
      if (f.pistolReloadTimer === 0) {
        f.pistolAmmo = PISTOL_MAG_SIZE;
        if (f.weapon.id === 'plasma_pistol' && f.alive) {
          this.spawnFloatingLabel(f.x, f.y - 82, '⚡ ¡LISTO! 3/3', '#38bdf8');
          SoundSystem.getInstance().playButtonClick();
        }
      }
    }
    if (f.swingTimer > 0) f.swingTimer -= dt;
    if (f.dropThroughTimer > 0) f.dropThroughTimer -= dt;
    if (f.comboTimer > 0) {
      f.comboTimer -= dt;
      if (f.comboTimer <= 0) {
        f.comboTimer = 0;
        f.comboCount = 0;
      }
    }

    if (f.whirlTimer > 0) {
      f.whirlTimer -= dt;
      f.armAngVel = f.facing * 32;
    }

    if (f.dashTimer > 0) {
      f.dashTimer -= dt;
      f.vy *= 0.6;
    } else {
      f.vy += 1380 * dt;
    }

    f.x += f.vx * dt;
    f.y += f.vy * dt;

    // Arena boundary walls
    if (this.arena.sideWalls) {
      if (f.x < 46) {
        f.x = 46;
        f.vx = Math.abs(f.vx) * 0.65;
      } else if (f.x > 1054) {
        f.x = 1054;
        f.vx = -Math.abs(f.vx) * 0.65;
      }
    } else {
      // Soft side bounds so players don't get lost indefinitely far off-screen
      if (f.x < -80 || f.x > 1180) {
        f.hp = 0;
      }
    }

    // Platform Landings
    const footOffset = 22;
    f.grounded = false;
    for (const p of this.platforms) {
      const halfW = p.w * 0.5 + 10;
      const topY = p.currY - p.h * 0.5;
      const isThin = p.h < 22;
      if (isThin && f.dropThroughTimer > 0) continue;

      if (
        f.vy >= 0 &&
        f.x >= p.currX - halfW &&
        f.x <= p.currX + halfW &&
        f.prevY + footOffset <= topY + 14 &&
        f.y + footOffset >= topY
      ) {
        if (!f.grounded && f.vy > 280) {
          this.spawnBurst(f.x, topY, 0xe2e8f0, 7, 110);
        }
        f.y = topY - footOffset;
        f.vy = 0;
        f.grounded = true;
        f.jumpsLeft = 2;
        // Carry along moving platform
        f.x += p.dx;
        f.y += p.dy;
        break;
      }
    }

    // Running dust puffs (capped by quality tier)
    if (f.dustCooldown > 0) f.dustCooldown -= dt;
    if (
      f.grounded &&
      Math.abs(f.vx) > 155 &&
      f.dustCooldown <= 0 &&
      this.particles.length < PerformanceManager.getProfile().maxParticles
    ) {
      f.dustCooldown = 0.08;
      this.particles.push({
        x: f.x - f.facing * 12,
        y: f.y + 19,
        vx: -f.facing * (35 + Math.random() * 45),
        vy: -20 - Math.random() * 35,
        size: 4 + Math.random() * 4,
        color: 0xf1f5f9,
        alpha: 0.65,
        life: 0.28,
        maxLife: 0.28,
        gravity: -40,
      });
    }

    // Update arm angle & clamp angular velocity
    f.armAngVel = Phaser.Math.Clamp(f.armAngVel, -34, 34);
    f.armAngle += f.armAngVel * dt;

    // Procedural walk cycle & torso tilt
    if (f.grounded && Math.abs(f.vx) > 20) {
      f.walkPhase += Math.abs(f.vx) * dt * 0.042;
    }
    const targetTilt = Phaser.Math.Clamp(f.vx * 0.0012, -0.36, 0.36);
    f.tilt += (targetTilt - f.tilt) * Math.min(1, dt * 12);
    f.headRecoilX *= Math.pow(0.8, dt * 60);
    f.headRecoilY *= Math.pow(0.8, dt * 60);

    // Joint kinematics
    const shoulderX = f.x + Math.sin(f.tilt) * 10;
    const shoulderY = f.y - 36;
    const armLength = 26;
    f.handX = shoulderX + Math.cos(f.armAngle) * armLength;
    f.handY = shoulderY + Math.sin(f.armAngle) * armLength;
    f.tipX = f.handX + Math.cos(f.armAngle) * f.weapon.reach;
    f.tipY = f.handY + Math.sin(f.armAngle) * f.weapon.reach;

    // Track slash smear trail when swinging fast
    for (let i = f.arcHistory.length - 1; i >= 0; i--) {
      f.arcHistory[i].age += dt;
      if (f.arcHistory[i].age > 0.18) f.arcHistory.splice(i, 1);
    }
    if (Math.abs(f.armAngVel) > 5.5 || f.swingTimer > 0 || f.whirlTimer > 0) {
      f.arcHistory.push({
        handX: f.handX,
        handY: f.handY,
        tipX: f.tipX,
        tipY: f.tipY,
        age: 0,
      });
      if (f.arcHistory.length > 10) f.arcHistory.shift();
    }

    // Update scarf / headband trail
    const neckX = f.x + Math.sin(f.tilt) * 14 + f.headRecoilX;
    const neckY = f.y - 50 + f.headRecoilY;
    f.scarf[0].x = neckX;
    f.scarf[0].y = neckY;
    for (let i = 1; i < f.scarf.length; i++) {
      const prev = f.scarf[i - 1];
      const curr = f.scarf[i];
      const dx = curr.x - prev.x;
      const dy = curr.y - prev.y + 0.6;
      const dist = Math.hypot(dx, dy) || 1;
      const targetLen = 7;
      curr.x = prev.x + (dx / dist) * targetLen - f.vx * 0.004;
      curr.y = prev.y + (dy / dist) * targetLen;
    }
  }

  private resolveCombat(): void {
    if (!this.p1.alive || !this.p2.alive) return;

    // 1. Lightweight Weapon-vs-Weapon Clash Check (midpoint distance-squared, no segment solver)
    const p1MidX = (this.p1.handX + this.p1.tipX) * 0.5;
    const p1MidY = (this.p1.handY + this.p1.tipY) * 0.5;
    const p2MidX = (this.p2.handX + this.p2.tipX) * 0.5;
    const p2MidY = (this.p2.handY + this.p2.tipY) * 0.5;
    const clashDx = this.p1.tipX - this.p2.tipX;
    const clashDy = this.p1.tipY - this.p2.tipY;
    const midDx = p1MidX - p2MidX;
    const midDy = p1MidY - p2MidY;

    const clashThreshold = this.p1.weapon.bladeRadius + this.p2.weapon.bladeRadius + 10;
    const clashThreshSq = clashThreshold * clashThreshold;
    if (
      this.clashCooldown <= 0 &&
      (clashDx * clashDx + clashDy * clashDy < clashThreshSq ||
        midDx * midDx + midDy * midDy < clashThreshSq)
    ) {
      this.clashCooldown = 0.24;
      const mx = (this.p1.tipX + this.p2.tipX) * 0.5;
      const my = (this.p1.tipY + this.p2.tipY) * 0.5;

      SoundSystem.getInstance().playStickClash();
      AchievementManager.recordStat('stickman_duelist', 'sd_parries', 1);
      this.spawnBurst(mx, my, 0xfef08a, 14, 320);
      this.starbursts.push({
        x: mx,
        y: my,
        radius: 44,
        color: 0xfde047,
        angle: Math.random() * Math.PI,
        life: 0.16,
        maxLife: 0.16,
      });
      this.spawnFloatingLabel(mx, my - 22, 'PARRY! +5🪙', '#fef08a');
      this.awardCombatCoins(5);
      this.hitstopTimer = 0.035;
      this.cameras.main.shake(90, 0.005);

      // Mutual weapon recoil & pushback
      const pushDir = this.p1.x <= this.p2.x ? -1 : 1;
      this.p1.vx += pushDir * 240;
      this.p2.vx -= pushDir * 240;
      this.p1.vy = Math.min(this.p1.vy, -90);
      this.p2.vy = Math.min(this.p2.vy, -90);
      this.p1.armAngVel = -this.p1.armAngVel * 0.85 - pushDir * 8;
      this.p2.armAngVel = -this.p2.armAngVel * 0.85 + pushDir * 8;
      return;
    }

    // 2. Weapon-vs-Body Hits
    this.checkWeaponHitOnFighter(this.p1, this.p2);
    this.checkWeaponHitOnFighter(this.p2, this.p1);
  }

  private checkWeaponHitOnFighter(attacker: FighterState, defender: FighterState): void {
    if (defender.invulnTimer > 0 || !defender.alive) return;

    const tdx = attacker.tipX - attacker.prevTipX;
    const tdy = attacker.tipY - attacker.prevTipY;
    const isActiveAttack = attacker.swingTimer > 0 || attacker.whirlTimer > 0 || attacker.dashTimer > 0;
    if (!isActiveAttack && tdx * tdx + tdy * tdy < 7.5) return;

    // Simple forgiving single-body circle check (replaces exact head/torso point-to-segment math)
    const bodyX = defender.x;
    const bodyY = defender.y - 34;
    const midX = (attacker.handX + attacker.tipX) * 0.5;
    const midY = (attacker.handY + attacker.tipY) * 0.5;
    const hitR = attacker.weapon.bladeRadius + 28;
    const hitRSq = hitR * hitR;

    const tipDx = attacker.tipX - bodyX;
    const tipDy = attacker.tipY - bodyY;
    const midDx = midX - bodyX;
    const midDy = midY - bodyY;
    const hit =
      tipDx * tipDx + tipDy * tipDy <= hitRSq ||
      midDx * midDx + midDy * midDy <= hitRSq;
    if (!hit) return;

    const hitHead = attacker.tipY < defender.y - 46;
    const mult = hitHead ? 1.25 : 1.0;
    const baseDmg = Math.round(attacker.weapon.damage * mult * (attacker.whirlTimer > 0 ? 0.8 : 1));
    const pushDir = defender.x >= attacker.x ? 1 : -1;
    const kbX = pushDir * attacker.weapon.knockback;
    const kbY = -240 - attacker.weapon.knockback * 0.25;

    this.applyDamage(
      defender,
      attacker,
      baseDmg,
      kbX,
      kbY,
      attacker.weapon.heavy || hitHead,
      hitHead ? 'CRÍTICO' : ''
    );
  }

  private getComboMultiplier(comboCount: number): number {
    if (comboCount <= 1) return 1.0;
    return Math.min(1.75, Number((1 + (comboCount - 1) * 0.15).toFixed(2)));
  }

  private applyDamage(
    defender: FighterState,
    attacker: FighterState | null,
    dmg: number,
    kbX: number,
    kbY: number,
    heavy: boolean,
    labelPrefix: string
  ): void {
    if (!defender.alive) return;

    // Combo progression for attacker & reset for defender
    let finalDmg = dmg;
    let comboMult = 1.0;
    let comboCount = 0;
    if (attacker && attacker.id !== defender.id) {
      attacker.comboCount += 1;
      attacker.comboTimer = 3.2;
      if (attacker.comboCount > attacker.maxCombo) {
        attacker.maxCombo = attacker.comboCount;
      }
      if (attacker.id === 'P1' && attacker.comboCount > this.p1BestCombo) {
        this.p1BestCombo = attacker.comboCount;
      }
      if (attacker.id === 'P1' && attacker.comboCount >= 2) {
        const unlocked = recordStickmanCombo(attacker.comboCount);
        this.handleNewlyUnlockedAchievements(unlocked);
      }
      comboCount = attacker.comboCount;
      comboMult = this.getComboMultiplier(comboCount);
      finalDmg = Math.max(1, Math.round(dmg * comboMult));

      const comboBadge = attacker.id === 'P1' ? this.p1ComboBox : this.p2ComboBox;
      if (comboCount >= 2 && comboBadge) {
        comboBadge.setScale(1.22);
        this.tweens.killTweensOf(comboBadge);
        this.tweens.add({
          targets: comboBadge,
          scale: 1,
          duration: 180,
          ease: 'Back.easeOut',
        });
      }
    }

    // Passive Escudo de Energía damage reduction (-20% on standard hits)
    if (defender.weapon.id === 'energy_shield' && !heavy) {
      finalDmg = Math.max(1, Math.round(finalDmg * 0.8));
    }

    defender.comboCount = 0;
    defender.comboTimer = 0;

    defender.hp = Math.max(0, defender.hp - finalDmg);
    defender.vx = kbX;
    defender.vy = kbY;
    defender.grounded = false;
    defender.invulnTimer = 0.24;
    defender.hitFlashTimer = 0.16;
    defender.headRecoilX = Phaser.Math.Clamp(kbX * 0.025, -14, 14);
    defender.headRecoilY = -8;

    const colors = this.getDichopticColors();
    const hitColor = defender.id === 'P1' ? colors.p1Color : colors.p2Color;
    SoundSystem.getInstance().playStickHit(heavy);
    this.spawnBurst(defender.x, defender.y - 34, hitColor, heavy ? 18 : 11, heavy ? 320 : 210);
    this.starbursts.push({
      x: defender.x,
      y: defender.y - 34,
      radius: heavy ? 52 : 34,
      color: 0xfbbf24,
      angle: Math.random() * Math.PI,
      life: heavy ? 0.18 : 0.12,
      maxLife: heavy ? 0.18 : 0.12,
    });

    if (attacker?.id === 'P1') {
      const hitCoins = (heavy ? 6 : 4) + (comboCount >= 2 ? 2 : 0);
      this.awardCombatCoins(hitCoins, attacker.x, attacker.y - 68);
    }

    const dmgDisplay = labelPrefix
      ? `${labelPrefix} -${finalDmg}!`
      : comboMult > 1
      ? `-${finalDmg} (x${comboMult.toFixed(2)})`
      : `-${finalDmg}`;

    this.spawnFloatingLabel(
      defender.x,
      defender.y - 76,
      dmgDisplay,
      comboCount >= 3 ? '#fde047' : heavy ? '#f87171' : '#ffffff'
    );

    if (comboCount >= 2 && attacker) {
      this.spawnFloatingLabel(
        attacker.x,
        attacker.y - 96,
        `COMBO x${comboCount}!`,
        attacker.id === 'P1' ? '#fde047' : '#38bdf8'
      );
    }

    this.hitstopTimer = heavy ? 0.048 : 0.03;
    this.cameras.main.shake(heavy ? 160 : 90, heavy ? 0.009 : 0.004);
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.age += dt;
      if (pr.kind === 'scythe_hook') {
        pr.angle += dt * 16;
      } else {
        pr.angle = Math.atan2(pr.vy, pr.vx);
      }

      const ownerFighter = pr.owner === 'P1' ? this.p1 : this.p2;
      const target = pr.owner === 'P1' ? this.p2 : this.p1;

      if (pr.kind === 'scythe_hook') {
        if (!pr.returning && pr.age > 0.42) {
          pr.returning = true;
          pr.hitIds.clear();
        }
        if (pr.returning && ownerFighter.alive) {
          const ang = Math.atan2(ownerFighter.y - 34 - pr.y, ownerFighter.x - pr.x);
          pr.vx += Math.cos(ang) * 1850 * dt;
          pr.vy += Math.sin(ang) * 1850 * dt;
          const speed = Math.hypot(pr.vx, pr.vy);
          if (speed > 680) {
            pr.vx = (pr.vx / speed) * 680;
            pr.vy = (pr.vy / speed) * 680;
          }
          if (
            Phaser.Math.Distance.Between(pr.x, pr.y, ownerFighter.x, ownerFighter.y - 34) < 30 &&
            pr.age > 0.55
          ) {
            this.projectiles.splice(i, 1);
            continue;
          }
        }
      }

      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      if (target.alive && !pr.hitIds.has(target.id)) {
        const dist = Phaser.Math.Distance.Between(pr.x, pr.y, target.x, target.y - 34);
        if (dist < pr.radius + 24) {
          pr.hitIds.add(target.id);
          const dir = pr.kind === 'scythe_hook' ? (ownerFighter.x >= target.x ? 1 : -1) : pr.vx >= 0 ? 1 : -1;
          const kbX = dir * Math.abs(pr.knockback);
          this.applyDamage(target, ownerFighter, pr.damage, kbX, -220, true, '');
          if (pr.kind === 'wave' || pr.kind === 'arrow' || pr.kind === 'plasma_bolt') {
            this.projectiles.splice(i, 1);
            continue;
          }
        }
      }

      if (pr.age >= pr.maxAge || pr.x < -120 || pr.x > 1220 || pr.y < -120 || pr.y > 760) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  private checkHazardHits(f: FighterState): void {
    if (!f.alive) return;

    // Falling into lava / void
    if (f.y > this.arena.deathY) {
      f.hp = 0;
      const burstCol = this.arena.voidType === 'lava' ? 0xf97316 : 0x38bdf8;
      this.spawnBurst(f.x, Math.min(f.y, 630), burstCol, 24, 380);
      return;
    }

    if (f.invulnTimer > 0) return;

    for (const h of this.hazards) {
      let hit = false;
      if (h.type === 'saw') {
        const dx = f.x - h.currX;
        const dy = f.y - 26 - h.currY;
        const r = h.radius + 12; // forgiving hazard core
        hit = dx * dx + dy * dy < r * r;
      } else if (h.type === 'spikes') {
        const hw = (h.w ?? 24) * 0.5 + 6;
        const hh = (h.h ?? 200) * 0.5 - 8;
        hit = Math.abs(f.x - h.currX) < hw && Math.abs(f.y - 26 - h.currY) < hh;
      }

      if (hit) {
        const pushDir = f.x >= h.currX ? 1 : -1;
        this.applyDamage(f, null, h.damage, pushDir * h.knockback, -340, true, 'TRAMPA');
        break;
      }
    }
  }

  private checkRoundKO(): void {
    if (this.p1.hp > 0 && this.p2.hp > 0) return;

    if (this.p1.hp <= 0 && this.p1.alive) {
      this.triggerRagdollKO(this.p1);
    }
    if (this.p2.hp <= 0 && this.p2.alive) {
      this.triggerRagdollKO(this.p2);
    }

    this.roundEnded = true;
    this.roundTransitionTimer = 1.9;
    SoundSystem.getInstance().playStickKO();
    this.cameras.main.shake(260, 0.014);

    const mode = STICKMAN_SESSION_SETTINGS.mode;
    const p1Survived = this.p1.alive || (!this.p2.alive && this.p1.hp >= this.p2.hp);

    if (mode === 'SURVIVAL') {
      if (this.p1.alive) {
        this.waveNumber++;
        this.awardCombatCoins(45, this.p1.x, this.p1.y - 84);
        this.stripWeaponUpgradesOnRoundWin();
        const unlocked = recordStickmanVictory(1);
        this.handleNewlyUnlockedAchievements(unlocked);
        AchievementManager.recordStat('stickman_duelist', 'sd_wins', 1);
        SoundSystem.getInstance().playStickCoin();
        this.showBanner(`¡OLEADA ${this.waveNumber - 1} SUPERADA! +45🪙`, '#34d399');
        TelemetryService.getInstance().logEvent('OBJECTIVE_COMPLETED', {
          game: 'StickmanDuelist',
          mode: 'SURVIVAL',
          wave: this.waveNumber - 1,
        });
      } else {
        this.isMatchOver = true;
        AchievementManager.resetErrorFreeStreak('stickman_duelist');
        this.awardCombatCoins(20);
        TelemetryService.getInstance().logEvent('SESSION_COMPLETED', {
          game: 'StickmanDuelist',
          mode: 'SURVIVAL',
          wavesCleared: this.waveNumber - 1,
          p1BestCombo: this.p1BestCombo,
          coinsEarned: this.matchCoinsEarned,
        });
        this.showMatchEndModal(false, `CAÍSTE EN LA OLEADA ${this.waveNumber}`);
      }
      return;
    }

    // Best of 3 Versus Mode
    if (p1Survived) {
      this.p1Wins++;
      this.awardCombatCoins(35, this.p1.x, this.p1.y - 84);
      SoundSystem.getInstance().playStickCoin();
      this.showBanner('¡K.O. — PUNTO JUGADOR 1! +35🪙', '#fb923c');
    } else {
      this.p2Wins++;
      AchievementManager.resetErrorFreeStreak('stickman_duelist');
      this.showBanner(
        mode === 'VERSUS_2P' ? '¡K.O. — PUNTO JUGADOR 2!' : '¡K.O. — PUNTO IA!',
        '#38bdf8'
      );
    }
    this.stripWeaponUpgradesOnRoundWin();
    this.refreshHUDColors();

    if (this.p1Wins >= 2 || this.p2Wins >= 2) {
      this.isMatchOver = true;
      const p1Won = this.p1Wins >= 2;
      this.awardCombatCoins(p1Won ? 60 : 20);
      if (p1Won) {
        const unlocked = recordStickmanVictory(1);
        this.handleNewlyUnlockedAchievements(unlocked);
        AchievementManager.recordStat('stickman_duelist', 'sd_wins', 1);
      }
      SoundSystem.getInstance().playStickWin();
      TelemetryService.getInstance().logEvent('SESSION_COMPLETED', {
        game: 'StickmanDuelist',
        mode,
        victory: p1Won,
        p1Wins: this.p1Wins,
        p2Wins: this.p2Wins,
        p1BestCombo: this.p1BestCombo,
        coinsEarned: this.matchCoinsEarned,
      });

      if (this.isOnlineMatch && this.isOnlineHost && !this.mpEndSent) {
        this.mpEndSent = true;
        this.broadcastOnlineHostState(1);
        multiplayerClient.finishRun({
          score: this.p1Wins * 500 + Math.max(0, Math.round(this.p1.hp)),
          kills: this.p1Wins,
          hpPct: Math.max(0, Math.round((this.p1.hp / this.p1.maxHp) * 100)),
          eliminated: !p1Won,
          statusLabel: p1Won ? 'Ganador' : 'Eliminado',
        });
      }

      if (!this.isOnlineMatch) {
        this.time.delayedCall(1100, () => {
          if (this.scene.isActive()) {
            const title = p1Won
              ? '¡VICTORIA JUGADOR 1!'
              : mode === 'VERSUS_2P'
              ? '¡VICTORIA JUGADOR 2!'
              : '¡DERROTA ANTE LA IA!';
            this.showMatchEndModal(p1Won, title);
          }
        });
      }
    } else {
      this.roundNumber++;
    }
  }

  private handleNewlyUnlockedAchievements(unlocked: StickmanAchievementDef[]): void {
    if (unlocked.length === 0) return;
    unlocked.forEach((ach, idx) => {
      this.matchUnlockedAchievements.push(ach);
      this.matchCoinsEarned += ach.rewardCoins;
      if (this.coinHudText) {
        this.coinHudText.setText(
          `🪙 ${STICKMAN_PROGRESSION.coins} (+${this.matchCoinsEarned})`
        );
      }
      this.time.delayedCall(idx * 450, () => {
        if (this.scene.isActive()) {
          this.showAchievementToast(ach);
        }
      });
    });
  }

  private showAchievementToast(ach: StickmanAchievementDef): void {
    const { width } = this.scale;
    SoundSystem.getInstance().playStickUpgrade();

    const container = this.add.container(width / 2, 108).setDepth(28).setAlpha(0);
    const bg = this.add
      .rectangle(0, 0, 396, 54, 0x0b1630, 0.96)
      .setStrokeStyle(2, ach.accentColor);
    const iconG = this.add.graphics();
    drawAchievementUniqueIcon(iconG, ach.iconId, -162, 0, 0.72, false);

    const hdr = this.add.text(-126, -16, `🏆 LOGRO DESBLOQUEADO: ${ach.title.toUpperCase()}`, {
      fontSize: '10.5px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#fde047',
    });
    const sub = this.add.text(
      -126,
      2,
      `Icono único: ${ach.iconName}  •  +${ach.rewardCoins} 🪙`,
      {
        fontSize: '9.5px',
        fontFamily: 'monospace',
        color: '#e2e8f0',
      }
    );

    container.add([bg, iconG, hdr, sub]);
    this.tweens.add({
      targets: container,
      alpha: 1,
      y: 118,
      duration: 240,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.time.delayedCall(2800, () => {
          this.tweens.add({
            targets: container,
            alpha: 0,
            y: 96,
            duration: 320,
            onComplete: () => container.destroy(),
          });
        });
      },
    });
  }

  private awardCombatCoins(amount: number, fxX?: number, fxY?: number): void {
    if (amount <= 0) return;
    const total = earnStickmanCoins(amount);
    this.matchCoinsEarned += amount;
    if (this.coinHudText) {
      this.coinHudText.setText(`🪙 ${total} (+${this.matchCoinsEarned})`);
    }
    if (fxX !== undefined && fxY !== undefined) {
      this.spawnFloatingLabel(fxX, fxY, `+${amount} 🪙`, '#fde047');
    }
  }

  private stripWeaponUpgradesOnRoundWin(): boolean {
    const resetCount = resetAllWeaponUpgrades();
    if (resetCount <= 0) return false;

    this.p1.weapon = getUpgradedWeaponDef(this.p1.weapon.id);
    this.p2.weapon = this.p2.isAI
      ? { ...STICKMAN_WEAPONS[this.p2.weapon.id] }
      : getUpgradedWeaponDef(this.p2.weapon.id);

    this.p1NameText.setText(
      `P1 • ${this.p1.weapon.shortName.toUpperCase()} NV.${getWeaponLevel(this.p1.weapon.id)}`
    );

    this.spawnFloatingLabel(
      this.scale.width / 2,
      146,
      '⬇ ¡MEJORAS DE ARMAS REINICIADAS A NV.1!',
      '#f87171'
    );
    return true;
  }

  private triggerRagdollKO(f: FighterState): void {
    f.alive = false;
    const colors = this.getDichopticColors();
    const col = f.id === 'P1' ? colors.p1Color : colors.p2Color;
    const alpha = f.id === 'P1' ? 1 : colors.fellowAlpha;

    // Spawn disconnected tumbling stickman limbs + head + weapon
    const parts: Partial<RagdollPiece>[] = [
      { x: f.x, y: f.y - 58, length: 13, isHead: true },
      { x: f.x, y: f.y - 30, length: 34 },
      { x: f.x - 10, y: f.y - 34, length: 24 },
      { x: f.x + 10, y: f.y - 34, length: 24 },
      { x: f.x - 10, y: f.y - 4, length: 28 },
      { x: f.x + 10, y: f.y - 4, length: 28 },
      { x: f.handX, y: f.handY, length: f.weapon.reach * 0.7, color: 0xfde047 },
    ];

    for (const part of parts) {
      this.ragdolls.push({
        x: part.x ?? f.x,
        y: part.y ?? f.y,
        vx: f.vx * 0.55 + Phaser.Math.Between(-240, 240),
        vy: f.vy * 0.45 + Phaser.Math.Between(-380, -80),
        angle: Math.random() * Math.PI * 2,
        angVel: Phaser.Math.FloatBetween(-12, 12),
        length: part.length ?? 26,
        isHead: part.isHead,
        color: part.color ?? col,
        alpha,
      });
    }

    this.spawnBurst(f.x, f.y - 30, col, 28, 360);
  }

  private updateParticlesAndEffects(dt: number): void {
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.radius += 620 * dt;
      sw.alpha = Math.max(0, 1 - sw.radius / sw.maxRadius);
      if (sw.radius >= sw.maxRadius) {
        swapRemove(this.shockwaves, i);
      }
    }

    for (let i = this.starbursts.length - 1; i >= 0; i--) {
      this.starbursts[i].life -= dt;
      if (this.starbursts[i].life <= 0) {
        swapRemove(this.starbursts, i);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
      if (p.life <= 0) {
        swapRemove(this.particles, i);
      }
    }

    for (let i = this.ragdolls.length - 1; i >= 0; i--) {
      const r = this.ragdolls[i];
      r.vy += 1200 * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.angle += r.angVel * dt;

      for (const p of this.platforms) {
        const top = p.currY - p.h * 0.5;
        if (
          r.vy > 0 &&
          r.x >= p.currX - p.w * 0.5 &&
          r.x <= p.currX + p.w * 0.5 &&
          r.y >= top - 8 &&
          r.y <= top + 16
        ) {
          r.y = top - 8;
          r.vy = -r.vy * 0.45;
          r.vx *= 0.78;
          r.angVel *= 0.7;
        }
      }
      if (r.y > 760) {
        swapRemove(this.ragdolls, i);
      }
    }

    for (let i = this.labels.length - 1; i >= 0; i--) {
      const lb = this.labels[i];
      lb.life -= dt;
      lb.text.y += lb.vy * dt;
      lb.text.setAlpha(Math.min(1, lb.life * 2.2));
      if (lb.life <= 0) {
        lb.text.destroy();
        swapRemove(this.labels, i);
      }
    }
  }

  private updateHUD(): void {
    const p1Ratio = Phaser.Math.Clamp(this.p1.hp / this.p1.maxHp, 0, 1);
    const p2Ratio = Phaser.Math.Clamp(this.p2.hp / this.p2.maxHp, 0, 1);

    this.p1HpFill.width = 274 * p1Ratio;
    this.p2HpFill.width = 274 * p2Ratio;
    this.hudDirty.setText('p1Hp', this.p1HpText, `${Math.ceil(this.p1.hp)} HP`);
    this.hudDirty.setText('p2Hp', this.p2HpText, `${Math.ceil(this.p2.hp)} HP`);

    const p1SpecReady =
      1 - Math.min(1, this.p1.specialCooldown / (this.p1.weapon.specialCooldownMs * 0.001));
    const p2SpecReady =
      1 - Math.min(1, this.p2.specialCooldown / (this.p2.weapon.specialCooldownMs * 0.001));

    this.p1SpecFill.width = 274 * p1SpecReady;
    this.p2SpecFill.width = 274 * p2SpecReady;

    // Overhead fighter indicator tags
    this.p1Tag.setVisible(this.p1.alive);
    if (this.p1.alive) {
      this.p1Tag.setPosition(this.p1.x, this.p1.y - 88);
    }
    this.p2Tag.setVisible(this.p2.alive);
    if (this.p2.alive) {
      this.p2Tag.setPosition(this.p2.x, this.p2.y - 88);
    }

    // Combo Counter HUD Badges
    if (this.p1.comboCount >= 2 && this.p1.comboTimer > 0) {
      const m1 = this.getComboMultiplier(this.p1.comboCount);
      this.p1ComboBox.setVisible(true);
      this.hudDirty.setText('p1Combo', this.p1ComboText, `COMBO x${this.p1.comboCount} • x${m1.toFixed(2)}`);
      this.p1ComboTimerFill.width = 164 * Phaser.Math.Clamp(this.p1.comboTimer / 3.2, 0, 1);
    } else {
      this.p1ComboBox.setVisible(false);
    }

    if (this.p2.comboCount >= 2 && this.p2.comboTimer > 0) {
      const m2 = this.getComboMultiplier(this.p2.comboCount);
      this.p2ComboBox.setVisible(true);
      this.hudDirty.setText('p2Combo', this.p2ComboText, `COMBO x${this.p2.comboCount} • x${m2.toFixed(2)}`);
      this.p2ComboTimerFill.width = 164 * Phaser.Math.Clamp(this.p2.comboTimer / 3.2, 0, 1);
    } else {
      this.p2ComboBox.setVisible(false);
    }

    // Pistol Magazine & Reload HUD Badges
    const syncAmmoHud = (
      f: FighterState,
      box: Phaser.GameObjects.Container,
      txt: Phaser.GameObjects.Text,
      pips: Phaser.GameObjects.Rectangle[],
      reloadFill: Phaser.GameObjects.Rectangle
    ) => {
      if (f.weapon.id !== 'plasma_pistol') {
        box.setVisible(false);
        return;
      }
      box.setVisible(true);
      const isReloading = f.pistolReloadTimer > 0;
      if (isReloading) {
        const progress = Phaser.Math.Clamp(1 - f.pistolReloadTimer / PISTOL_RELOAD_SEC, 0, 1);
        txt.setText('RECARGANDO').setColor('#38bdf8');
        reloadFill.setVisible(true);
        reloadFill.width = 132 * progress;
      } else {
        txt.setText(`BALAS ${f.pistolAmmo}/${PISTOL_MAG_SIZE}`).setColor('#fdba74');
        reloadFill.setVisible(false);
      }
      for (let i = 0; i < pips.length; i++) {
        const loaded = !isReloading && i < f.pistolAmmo;
        pips[i].setFillStyle(loaded ? 0xf97316 : 0x1e293b);
        pips[i].setStrokeStyle(1, loaded ? 0xffffff : 0x475569, loaded ? 0.9 : 0.6);
      }
    };

    syncAmmoHud(this.p1, this.p1AmmoBox, this.p1AmmoText, this.p1AmmoPips, this.p1ReloadFill);
    syncAmmoHud(this.p2, this.p2AmmoBox, this.p2AmmoText, this.p2AmmoPips, this.p2ReloadFill);
  }

  private renderAll(): void {
    this.renderAnimatedBackdrop();
    this.renderArena();
    this.renderFighters();
    this.renderEffects();
  }

  private renderAnimatedBackdrop(): void {
    const g = this.animBgGraphics;
    g.clear();
    const colors = this.getDichopticColors();
    const envAlpha = Math.max(0.35, colors.fellowAlpha);
    drawArenaAnimatedDetails(g, this.arena.id, this.elapsedTime, envAlpha);
  }

  private renderArena(): void {
    const g = this.arenaGraphics;
    g.clear();

    const colors = this.getDichopticColors();
    const envAlpha = Math.max(0.32, colors.fellowAlpha);

    // Side spike walls
    for (const h of this.hazards) {
      if (h.type === 'spikes') {
        g.fillStyle(0xef4444, envAlpha);
        const dir = h.currX < 550 ? 1 : -1;
        const hh = h.h ?? 360;
        for (let sy = h.currY - hh * 0.5; sy < h.currY + hh * 0.5; sy += 24) {
          g.fillTriangle(
            h.currX - dir * 10,
            sy,
            h.currX - dir * 10,
            sy + 20,
            h.currX + dir * 16,
            sy + 10
          );
        }
      }
    }

    // Industrial Cyber Platforms with trusses & neon LEDs
    for (const p of this.platforms) {
      drawIndustrialPlatform(g, p, this.arena.accentColor, envAlpha);
    }

    // Rotating Buzzsaws
    for (const h of this.hazards) {
      if (h.type !== 'saw') continue;
      g.fillStyle(0x94a3b8, Math.min(1, envAlpha + 0.2));
      g.fillCircle(h.currX, h.currY, h.radius - 4);

      g.lineStyle(3, 0xfef08a, Math.min(1, envAlpha + 0.25));
      const teeth = 10;
      for (let t = 0; t < teeth; t++) {
        const a = h.angle + (t / teeth) * Math.PI * 2;
        const x1 = h.currX + Math.cos(a) * (h.radius - 5);
        const y1 = h.currY + Math.sin(a) * (h.radius - 5);
        const x2 = h.currX + Math.cos(a + 0.18) * (h.radius + 5);
        const y2 = h.currY + Math.sin(a + 0.18) * (h.radius + 5);
        g.beginPath();
        g.moveTo(x1, y1);
        g.lineTo(x2, y2);
        g.strokePath();
      }
      g.fillStyle(0xef4444, 0.9);
      g.fillCircle(h.currX, h.currY, 6);
    }

    // Bottom Lava / Laser Floor
    if (this.arena.voidType === 'lava') {
      const wave = Math.sin(this.elapsedTime * 3.5) * 4;
      g.fillStyle(0xdc2626, 0.85);
      g.fillRect(0, 610 + wave, 1100, 60);
      g.fillStyle(0xf97316, 0.9);
      g.fillRect(0, 616 + wave, 1100, 10);
    } else if (this.arena.voidType === 'laser_floor') {
      g.lineStyle(3, 0x10b981, 0.7);
      g.beginPath();
      g.moveTo(0, 658);
      g.lineTo(1100, 658);
      g.strokePath();
    }
  }

  private renderFighters(): void {
    const g = this.fighterGraphics;
    g.clear();

    const colors = this.getDichopticColors();
    if (this.p1.alive) {
      drawStylizedStickman(g, this.p1, colors.p1Color, 1);
    }
    if (this.p2.alive) {
      drawStylizedStickman(g, this.p2, colors.p2Color, colors.fellowAlpha);
    }

    // Ragdoll pieces on KO (solid color + crisp white rim)
    for (const r of this.ragdolls) {
      if (r.isHead) {
        g.fillStyle(r.color, r.alpha);
        g.fillCircle(r.x, r.y, r.length);
        g.lineStyle(2.2, 0xffffff, r.alpha * 0.95);
        g.strokeCircle(r.x, r.y, r.length);
      } else {
        const dx = Math.cos(r.angle) * r.length * 0.5;
        const dy = Math.sin(r.angle) * r.length * 0.5;
        g.lineStyle(8.5, 0xffffff, r.alpha * 0.92);
        g.beginPath();
        g.moveTo(r.x - dx, r.y - dy);
        g.lineTo(r.x + dx, r.y + dy);
        g.strokePath();
        g.lineStyle(5, r.color, r.alpha);
        g.beginPath();
        g.moveTo(r.x - dx, r.y - dy);
        g.lineTo(r.x + dx, r.y + dy);
        g.strokePath();
      }
    }
  }

  private renderEffects(): void {
    const g = this.fxGraphics;
    g.clear();

    // Comic Starburst Impact Flashes
    drawImpactStarbursts(g, this.starbursts);

    // Projectiles
    for (const pr of this.projectiles) {
      if (pr.kind === 'wave') {
        g.lineStyle(9, pr.color, 0.36);
        g.beginPath();
        g.arc(pr.x, pr.y, pr.radius, pr.angle - 0.85, pr.angle + 0.85, false);
        g.strokePath();
        g.lineStyle(6, pr.color, 0.94);
        g.beginPath();
        g.arc(pr.x, pr.y, pr.radius, pr.angle - 0.85, pr.angle + 0.85, false);
        g.strokePath();
        g.lineStyle(2.5, 0xffffff, 0.96);
        g.beginPath();
        g.arc(pr.x, pr.y, pr.radius - 1, pr.angle - 0.72, pr.angle + 0.72, false);
        g.strokePath();
      } else if (pr.kind === 'plasma_bolt') {
        // High-speed Neon Orange + White Core Plasma Blaster Bolt
        const cos = Math.cos(pr.angle);
        const sin = Math.sin(pr.angle);
        const tailX = pr.x - cos * 20;
        const tailY = pr.y - sin * 20;
        const tipX = pr.x + cos * 12;
        const tipY = pr.y + sin * 12;

        g.lineStyle(11, 0xf97316, 0.36);
        g.beginPath();
        g.moveTo(tailX, tailY);
        g.lineTo(tipX, tipY);
        g.strokePath();

        g.lineStyle(6, 0x38bdf8, 0.72);
        g.beginPath();
        g.moveTo(tailX + cos * 4, tailY + sin * 4);
        g.lineTo(tipX, tipY);
        g.strokePath();

        g.lineStyle(3.2, 0xffffff, 0.98);
        g.beginPath();
        g.moveTo(tailX + cos * 7, tailY + sin * 7);
        g.lineTo(tipX, tipY);
        g.strokePath();

        g.fillStyle(0xfbbf24, 0.96);
        g.fillCircle(tipX, tipY, 4.2);
        g.fillStyle(0xffffff, 1);
        g.fillCircle(tipX, tipY, 2);
      } else if (pr.kind === 'arrow') {
        // High-speed Cyan/White Plasma Arrow
        const cos = Math.cos(pr.angle);
        const sin = Math.sin(pr.angle);
        const px = -sin;
        const py = cos;
        const tailX = pr.x - cos * 22;
        const tailY = pr.y - sin * 22;
        const tipX = pr.x + cos * 14;
        const tipY = pr.y + sin * 14;

        g.lineStyle(8, 0x22d3ee, 0.36);
        g.beginPath();
        g.moveTo(tailX, tailY);
        g.lineTo(tipX, tipY);
        g.strokePath();

        g.lineStyle(3.2, 0xffffff, 0.98);
        g.beginPath();
        g.moveTo(tailX, tailY);
        g.lineTo(tipX, tipY);
        g.strokePath();

        g.fillStyle(0x38bdf8, 1);
        g.fillTriangle(
          tipX + cos * 4,
          tipY + sin * 4,
          tipX - cos * 9 + px * 5,
          tipY - sin * 9 + py * 5,
          tipX - cos * 9 - px * 5,
          tipY - sin * 9 - py * 5
        );
      } else {
        // Spinning Neon Purple-Magenta Crescent Scythe Hook
        g.lineStyle(8, 0xa855f7, 0.35);
        g.strokeCircle(pr.x, pr.y, pr.radius * 0.85);
        g.lineStyle(5, 0xe879f9, 0.95);
        g.beginPath();
        g.arc(pr.x, pr.y, pr.radius * 0.9, pr.angle, pr.angle + 2.3, false);
        g.strokePath();
        g.beginPath();
        g.arc(pr.x, pr.y, pr.radius * 0.9, pr.angle + Math.PI, pr.angle + Math.PI + 2.3, false);
        g.strokePath();
        g.lineStyle(2, 0xffffff, 0.95);
        g.beginPath();
        g.arc(pr.x, pr.y, pr.radius * 0.92, pr.angle, pr.angle + 2.1, false);
        g.strokePath();
      }
    }

    // Shockwaves
    for (const sw of this.shockwaves) {
      g.lineStyle(6, sw.color, sw.alpha);
      g.strokeCircle(sw.x, sw.y, sw.radius);
    }

    // Sparks & Particles
    for (const p of this.particles) {
      g.fillStyle(p.color, p.alpha);
      g.fillCircle(p.x, p.y, p.size);
    }

    // Overhead Pistol Ammo / 1s Reload Indicator
    for (const f of [this.p1, this.p2]) {
      if (!f.alive || f.weapon.id !== 'plasma_pistol') continue;
      const barY = f.y - 110;
      if (f.pistolReloadTimer > 0) {
        const progress = Phaser.Math.Clamp(1 - f.pistolReloadTimer / PISTOL_RELOAD_SEC, 0, 1);
        g.fillStyle(0x050918, 0.92);
        g.fillRoundedRect(f.x - 24, barY - 4, 48, 8, 3);
        g.lineStyle(1.2, 0x38bdf8, 0.9);
        g.strokeRoundedRect(f.x - 24, barY - 4, 48, 8, 3);
        g.fillStyle(0x38bdf8, 0.98);
        g.fillRoundedRect(f.x - 22, barY - 2, Math.max(4, 44 * progress), 4, 2);
      } else {
        for (let i = 0; i < PISTOL_MAG_SIZE; i++) {
          const px = f.x + (i - 1) * 12;
          const loaded = i < f.pistolAmmo;
          g.fillStyle(loaded ? 0xf97316 : 0x0f172a, 0.95);
          g.fillRoundedRect(px - 4, barY - 3, 8, 6, 2);
          g.lineStyle(1.2, loaded ? 0xffffff : 0x64748b, loaded ? 0.95 : 0.7);
          g.strokeRoundedRect(px - 4, barY - 3, 8, 6, 2);
        }
      }
    }
  }

  private spawnBurst(x: number, y: number, color: number, count: number, speed: number): void {
    const profile = PerformanceManager.getProfile();
    const scaled = Math.max(2, Math.round(count * profile.particleScale));
    const maxAllowed = Math.max(48, profile.maxParticles);
    for (let i = 0; i < scaled; i++) {
      if (this.particles.length >= maxAllowed) break;
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.75);
      const life = 0.25 + Math.random() * 0.28;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        size: 2 + Math.random() * 3.5,
        color,
        alpha: 1,
        life,
        maxLife: life,
        gravity: 520,
      });
    }
  }

  private spawnFloatingLabel(x: number, y: number, msg: string, color: string): void {
    const txt = this.add
      .text(x, y, msg, {
        fontSize: '14px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color,
        stroke: '#020617',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(18);
    this.labels.push({ text: txt, vy: -52, life: 0.72 });
  }

  private togglePause(): void {
    if (this.armoryOverlay) {
      this.closeArmoryModal(false);
      return;
    }
    this.isPaused = !this.isPaused;
    if (this.isPaused) {
      const { width, height } = this.scale;
      this.pauseOverlay = this.add.container(0, 0).setDepth(30);
      const dim = this.add.rectangle(width / 2, height / 2, width, height, 0x020617, 0.72);
      const box = this.add
        .rectangle(width / 2, height / 2, 360, 336, 0x0f172a, 0.98)
        .setStrokeStyle(2, 0xf97316);
      const title = this.add
        .text(width / 2, height / 2 - 128, 'DUELO EN PAUSA', {
          fontSize: '22px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#fb923c',
        })
        .setOrigin(0.5);

      const mkBtn = (y: number, text: string, fill: number, cb: () => void) => {
        const b = this.add
          .rectangle(width / 2, y, 250, 38, fill)
          .setInteractive({ useHandCursor: true });
        const t = this.add
          .text(width / 2, y, text, {
            fontSize: '13px',
            fontStyle: 'bold',
            fontFamily: 'monospace',
            color: '#ffffff',
          })
          .setOrigin(0.5);
        b.on('pointerdown', cb);
        this.pauseOverlay!.add([b, t]);
      };

      this.pauseOverlay.add([dim, box, title]);
      mkBtn(height / 2 - 70, 'REANUDAR [P]', 0x059669, () => this.togglePause());
      mkBtn(height / 2 - 20, '⚔ SECCIÓN DE ARMAS', 0x9a3412, () => {
        if (this.pauseOverlay) {
          this.pauseOverlay.destroy();
          this.pauseOverlay = undefined;
        }
        this.openArmoryModal();
      });
      mkBtn(height / 2 + 30, '📖 TUTORIAL DE ARMAS', 0x0c4a6e, () => {
        SoundSystem.getInstance().playButtonClick();
        this.scene.start('StickmanDuelistTutorialScene');
      });
      mkBtn(height / 2 + 80, 'REINICIAR DUELO', 0x0284c7, () => this.scene.restart());
      mkBtn(height / 2 + 130, 'CONFIGURAR ARENA / MODO', 0x475569, () =>
        this.scene.start('StickmanDuelistWelcomeScene')
      );
    } else if (this.pauseOverlay) {
      this.pauseOverlay.destroy();
      this.pauseOverlay = undefined;
    }
  }

  private openArmoryModal(): void {
    if (this.armoryOverlay) return;
    this.isPaused = true;
    SoundSystem.getInstance().playButtonClick();

    let draftP1: StickmanWeaponId = this.p1.weapon.id;
    let draftP2: StickmanWeaponId = this.p2.weapon.id;
    let showEmblemsView = false;

    const rebuildModal = () => {
      if (this.armoryOverlay) {
        this.armoryOverlay.destroy();
        this.armoryOverlay = undefined;
      }

      const { width, height } = this.scale;
      const colors = this.getDichopticColors();
      const overlay = this.add.container(0, 0).setDepth(32);
      this.armoryOverlay = overlay;

      const equippedEmblem = getEquippedArmoryIconDef();
      const unlockedCount = STICKMAN_PROGRESSION.unlockedAchievements.length;

      const dim = this.add.rectangle(width / 2, height / 2, width, height, 0x020617, 0.82);
      const box = this.add
        .rectangle(width / 2, height / 2, 920, 548, 0x070d20, 0.98)
        .setStrokeStyle(2, showEmblemsView ? 0xfbbf24 : 0xf97316);
      const title = this.add
        .text(
          width / 2 - 220,
          height / 2 - 242,
          showEmblemsView ? '🏆 LOGROS E ICONOS DE ARMERÍA' : '⚔ SECCIÓN DE ARMAS Y MEJORAS',
          {
            fontSize: '17px',
            fontStyle: 'bold',
            fontFamily: 'monospace',
            color: showEmblemsView ? '#fde047' : '#fb923c',
          }
        )
        .setOrigin(0.5);

      const emblemTogglePill = this.add
        .rectangle(
          width / 2 + 88,
          height / 2 - 242,
          208,
          30,
          showEmblemsView ? 0xb45309 : 0x0f172a,
          0.96
        )
        .setStrokeStyle(1.5, equippedEmblem ? equippedEmblem.accentColor : 0xfbbf24)
        .setInteractive({ useHandCursor: true });
      const emblemToggleTxt = this.add
        .text(
          width / 2 + 100,
          height / 2 - 242,
          showEmblemsView
            ? '← VOLVER A ARMAS'
            : `🏆 ICONOS (${unlockedCount}/${STICKMAN_ACHIEVEMENTS.length})`,
          {
            fontSize: '10.5px',
            fontStyle: 'bold',
            fontFamily: 'monospace',
            color: '#fde047',
          }
        )
        .setOrigin(0.5);
      if (!showEmblemsView && equippedEmblem) {
        const pillIconG = this.add.graphics();
        drawAchievementUniqueIcon(
          pillIconG,
          equippedEmblem.iconId,
          width / 2 + 4,
          height / 2 - 242,
          0.38,
          false
        );
        overlay.add(pillIconG);
      }
      emblemTogglePill.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        showEmblemsView = !showEmblemsView;
        rebuildModal();
      });

      const coinPill = this.add
        .rectangle(width / 2 + 312, height / 2 - 242, 194, 30, 0x422006, 0.96)
        .setStrokeStyle(1.5, 0xfbbf24);
      const coinLbl = this.add
        .text(width / 2 + 312, height / 2 - 242, `🪙 MONEDAS: ${STICKMAN_PROGRESSION.coins}`, {
          fontSize: '11.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#fde047',
        })
        .setOrigin(0.5);

      const subtitle = this.add
        .text(
          width / 2,
          height / 2 - 216,
          showEmblemsView
            ? 'Realiza combos y acumula victorias para desbloquear iconos únicos y equiparlos en el panel de armas'
            : 'Elige armas o mejóralas en su casilla con las monedas ganadas en combate y aplícalas al instante',
          { fontSize: '11px', color: '#cbd5e1' }
        )
        .setOrigin(0.5);
      overlay.add([dim, box, title, emblemTogglePill, emblemToggleTxt, coinPill, coinLbl, subtitle]);

      if (showEmblemsView) {
        STICKMAN_ACHIEVEMENTS.forEach((ach, idx) => {
          const col = idx % 3;
          const row = Math.floor(idx / 3);
          const cw = 278;
          const ch = 178;
          const cx = width / 2 - 290 + col * 290;
          const cy = height / 2 - 96 + row * 190;

          const unlocked = isAchievementUnlocked(ach.id);
          const progress = getAchievementProgress(ach);
          const ratio = Math.min(1, progress / ach.target);
          const isEquipped = equippedEmblem?.id === ach.id;

          const cBg = this.add
            .rectangle(
              cx,
              cy,
              cw,
              ch,
              isEquipped ? 0x062c22 : unlocked ? 0x0b1630 : 0x070c1a,
              0.96
            )
            .setStrokeStyle(isEquipped ? 2.2 : 1.4, isEquipped ? 0x34d399 : unlocked ? ach.accentColor : 0x334155);

          const medBg = this.add
            .rectangle(cx - 94, cy - 22, 62, 62, 0x040814, 0.96)
            .setStrokeStyle(1.4, unlocked ? ach.accentColor : 0x334155);
          const iconG = this.add.graphics();
          drawAchievementUniqueIcon(iconG, ach.iconId, cx - 94, cy - 22, 0.94, !unlocked);

          const rx = cx - 54;
          const catTxt = this.add.text(
            rx,
            cy - 72,
            `${ach.category === 'COMBO' ? '⚡ COMBO' : '👑 VICTORIA'}  •  +${ach.rewardCoins}🪙`,
            {
              fontSize: '8.5px',
              fontStyle: 'bold',
              fontFamily: 'monospace',
              color: ach.category === 'COMBO' ? '#38bdf8' : '#fbbf24',
            }
          );
          const tTxt = this.add.text(rx, cy - 55, ach.title.toUpperCase(), {
            fontSize: '11.5px',
            fontStyle: 'bold',
            fontFamily: 'monospace',
            color: unlocked ? '#ffffff' : '#94a3b8',
          });
          const dTxt = this.add.text(rx, cy - 37, ach.description, {
            fontSize: '8.8px',
            color: unlocked ? '#cbd5e1' : '#64748b',
            wordWrap: { width: 180 },
          });
          const iNameTxt = this.add.text(rx, cy + 4, `🎨 ${ach.iconName}`, {
            fontSize: '8.8px',
            fontStyle: 'bold',
            fontFamily: 'monospace',
            color: unlocked ? ach.accentHex : '#64748b',
          });

          const barY = cy + 26;
          const barBg = this.add.rectangle(rx, barY, 130, 7, 0x1e293b).setOrigin(0, 0.5);
          const barFill = this.add
            .rectangle(rx, barY, Math.max(ratio > 0 ? 5 : 0, 130 * ratio), 7, unlocked ? 0x22c55e : ach.accentColor)
            .setOrigin(0, 0.5);
          const progTxt = this.add
            .text(cx + cw / 2 - 12, barY, `${progress}/${ach.target}`, {
              fontSize: '8.8px',
              fontStyle: 'bold',
              fontFamily: 'monospace',
              color: unlocked ? '#4ade80' : '#cbd5e1',
            })
            .setOrigin(1, 0.5);

          const actBtn = this.add
            .rectangle(
              cx,
              cy + 62,
              250,
              28,
              !unlocked ? 0x1e293b : isEquipped ? 0x059669 : 0xb45309,
              0.98
            )
            .setStrokeStyle(1.2, !unlocked ? 0x334155 : isEquipped ? 0x6ee7b7 : 0xfef08a)
            .setInteractive({ useHandCursor: unlocked });
          const actTxt = this.add
            .text(
              cx,
              cy + 62,
              !unlocked
                ? `🔒 BLOQUEADO (${progress}/${ach.target})`
                : isEquipped
                ? '✓ EQUIPADO EN PANEL'
                : '✨ EQUIPAR EN PANEL DE ARMAS',
              {
                fontSize: '9.2px',
                fontStyle: 'bold',
                fontFamily: 'monospace',
                color: !unlocked ? '#64748b' : '#ffffff',
              }
            )
            .setOrigin(0.5);

          if (unlocked) {
            actBtn.on('pointerdown', () => {
              equipArmoryIcon(isEquipped ? null : ach.iconId);
              SoundSystem.getInstance().playStickUpgrade();
              rebuildModal();
            });
          }

          overlay.add([cBg, medBg, iconG, catTxt, tTxt, dTxt, iNameTxt, barBg, barFill, progTxt, actBtn, actTxt]);
        });
      } else {
        const renderColumn = (
          player: 'P1' | 'P2',
          startX: number,
          accent: number,
          accentHex: string,
          headerLabel: string,
          selectedId: StickmanWeaponId
        ) => {
          const colBg = this.add
            .rectangle(startX + 204, height / 2 - 6, 408, 382, 0x0b1326, 0.95)
            .setStrokeStyle(1.5, accent, 0.75);
          const colTitle = this.add.text(startX + 14, height / 2 - 182, headerLabel, {
            fontSize: '12px',
            fontStyle: 'bold',
            fontFamily: 'monospace',
            color: accentHex,
          });

          if (player === 'P1' && equippedEmblem) {
            const hdrEmblemG = this.add.graphics();
            drawAchievementUniqueIcon(
              hdrEmblemG,
              equippedEmblem.iconId,
              startX + 114,
              height / 2 - 175,
              0.44,
              false
            );
            const hdrEmblemName = this.add.text(
              startX + 130,
              height / 2 - 181,
              equippedEmblem.iconName,
              {
                fontSize: '9.5px',
                fontStyle: 'bold',
                fontFamily: 'monospace',
                color: equippedEmblem.accentHex,
              }
            );
            overlay.add([hdrEmblemG, hdrEmblemName]);
          }

          const randBtn = this.add
            .rectangle(startX + 344, height / 2 - 175, 96, 22, 0x1e293b)
            .setStrokeStyle(1, 0x64748b)
            .setInteractive({ useHandCursor: true });
          const randTxt = this.add
            .text(startX + 344, height / 2 - 175, '🎲 Aleatoria', {
              fontSize: '9.5px',
              fontStyle: 'bold',
              fontFamily: 'monospace',
              color: '#f8fafc',
            })
            .setOrigin(0.5);
          randBtn.on('pointerdown', () => {
            SoundSystem.getInstance().playButtonClick();
            const pool = STICKMAN_WEAPON_LIST.filter((w) => w.id !== selectedId);
            const pick = pool[Math.floor(Math.random() * pool.length)];
            if (player === 'P1') draftP1 = pick.id;
            else draftP2 = pick.id;
            rebuildModal();
          });

          overlay.add([colBg, colTitle, randBtn, randTxt]);

          const canUpgradeCol = player === 'P1' || STICKMAN_SESSION_SETTINGS.mode === 'VERSUS_2P';

          STICKMAN_WEAPON_LIST.forEach((baseW, idx) => {
            const col = idx % 3;
            const row = Math.floor(idx / 3);
            const cw = 126;
            const ch = 53;
            const cx = startX + 73 + col * 131;
            const cy = height / 2 - 126 + row * 58;
            const isSel = selectedId === baseW.id;
            const wLv = getWeaponLevel(baseW.id);
            const w = canUpgradeCol ? getUpgradedWeaponDef(baseW.id, wLv) : baseW;
            const cardCost = canUpgradeCol ? getWeaponUpgradeCost(baseW.id) : null;
            const cardReady = cardCost !== null && STICKMAN_PROGRESSION.coins >= cardCost;

            const cardG = this.add.graphics();
            drawNeonWeaponCardFrame(cardG, cx, cy, cw, ch, isSel, accent, 8);
            const cardHit = this.add
              .rectangle(cx, cy, cw, ch, 0x000000, 0.001)
              .setInteractive({ useHandCursor: true });

            const iconG = this.add.graphics();
            drawWeaponCardThumbnail(iconG, w.id, cx - 41, cy, w.accentColor, 0.37);

            const lvLabel = canUpgradeCol
              ? wLv >= STICKMAN_MAX_WEAPON_LEVEL
                ? '★'
                : `N${wLv}`
              : '';
            const cName = this.add.text(
              cx - 19,
              cy - 18,
              `${w.shortName.toUpperCase()} ${lvLabel}`,
              {
                fontSize: '9.5px',
                fontStyle: 'bold',
                fontFamily: 'monospace',
                color: isSel ? '#ffffff' : '#e2e8f0',
              }
            );
            const cStats = this.add.text(
              cx - 19,
              cy - 3,
              `DMG ${w.damage} • E${Math.round(w.knockback / 10)}`,
              { fontSize: '8px', fontFamily: 'monospace', color: isSel ? '#fde047' : '#cbd5e1' }
            );
            const cSpec = this.add.text(cx - 19, cy + 10, w.specialName, {
              fontSize: '7.5px',
              color: accentHex,
            });

            if (cardReady) {
              const upgMarkBg = this.add
                .rectangle(cx + cw / 2 - 10, cy - ch / 2 + 9, 14, 12, 0xd97706, 0.96)
                .setStrokeStyle(1, 0xfef08a);
              const upgMarkTxt = this.add
                .text(cx + cw / 2 - 10, cy - ch / 2 + 9, '⬆', {
                  fontSize: '8px',
                  fontStyle: 'bold',
                  color: '#ffffff',
                })
                .setOrigin(0.5);
              overlay.add([upgMarkBg, upgMarkTxt]);
            }

            if (player === 'P1' && isSel && equippedEmblem) {
              const cardEmbG = this.add.graphics();
              drawAchievementUniqueIcon(
                cardEmbG,
                equippedEmblem.iconId,
                cx + cw / 2 - 13,
                cy + ch / 2 - 13,
                0.28,
                false
              );
              overlay.add(cardEmbG);
            }

            cardHit.on('pointerdown', () => {
              SoundSystem.getInstance().playButtonClick();
              if (player === 'P1') draftP1 = w.id;
              else draftP2 = w.id;
              rebuildModal();
            });

            overlay.add([cardG, cardHit, iconG, cName, cStats, cSpec]);
          });

          const selLv = getWeaponLevel(selectedId);
          const selDef = canUpgradeCol
            ? getUpgradedWeaponDef(selectedId, selLv)
            : STICKMAN_WEAPONS[selectedId];

          const selIconG = this.add.graphics();
          drawWeaponCardThumbnail(selIconG, selDef.id, startX + 27, height / 2 + 54, selDef.accentColor, 0.34);
          const infoTxt = this.add.text(
            startX + 46,
            height / 2 + 38,
            `${selDef.name}: ${selDef.specialDesc} (Alc ${selDef.reach} • Vel ${selDef.swingSpeed.toFixed(2)}x)`,
            { fontSize: '9.2px', color: '#fde68a', wordWrap: { width: 348 } }
          );
          overlay.add([selIconG, infoTxt]);

          // Prominent Dedicated "CASILLA DE MEJORA CON MONEDAS" inside modal
          if (canUpgradeCol) {
            const upgCost = getWeaponUpgradeCost(selectedId);
            const canAfford = upgCost !== null && STICKMAN_PROGRESSION.coins >= upgCost;
            const nextLv = Math.min(STICKMAN_MAX_WEAPON_LEVEL, selLv + 1);
            const nextDef = getUpgradedWeaponDef(selectedId, nextLv);
            const dmgGain = nextDef.damage - selDef.damage;
            const empGain = Math.round((nextDef.knockback - selDef.knockback) / 10);

            const upgSlotBg = this.add
              .rectangle(
                startX + 204,
                height / 2 + 128,
                390,
                82,
                upgCost === null ? 0x052e23 : canAfford ? 0x261704 : 0x0f172a,
                0.98
              )
              .setStrokeStyle(1.8, upgCost === null ? 0x34d399 : canAfford ? 0xfbbf24 : 0x475569);

            const upgHdrStr =
              upgCost === null
                ? `★ CASILLA DE MEJORA • NIVEL MÁXIMO`
                : `⚙ CASILLA DE MEJORA • NV.${selLv} → NV.${nextLv}`;
            const upgHdr = this.add.text(startX + 20, height / 2 + 94, upgHdrStr, {
              fontSize: '9.5px',
              fontStyle: 'bold',
              fontFamily: 'monospace',
              color: upgCost === null ? '#6ee7b7' : canAfford ? '#fde047' : '#cbd5e1',
            });

            const pipItems: Phaser.GameObjects.Rectangle[] = [];
            for (let p = 0; p < STICKMAN_MAX_WEAPON_LEVEL; p++) {
              const pip = this.add
                .rectangle(
                  startX + 345 + p * 9,
                  height / 2 + 100,
                  6,
                  5,
                  p < selLv ? (selLv >= STICKMAN_MAX_WEAPON_LEVEL ? 0x4ade80 : 0xfbbf24) : 0x1e293b
                )
                .setStrokeStyle(0.8, p < selLv ? 0xfef08a : 0x475569);
              pipItems.push(pip);
            }

            const upgBonusStr =
              upgCost === null
                ? `Arma al 100% de potencia  •  Saldo: 🪙 ${STICKMAN_PROGRESSION.coins}`
                : `Mejora: +${dmgGain} Daño, +${empGain} Empuje  •  Saldo: 🪙 ${STICKMAN_PROGRESSION.coins}`;
            const upgBonusTxt = this.add.text(startX + 20, height / 2 + 111, upgBonusStr, {
              fontSize: '8.8px',
              fontFamily: 'monospace',
              color: upgCost === null ? '#a7f3d0' : canAfford ? '#fef3c7' : '#94a3b8',
            });

            const upgFill = upgCost === null ? 0x059669 : canAfford ? 0xd97706 : 0x1e293b;
            const upgBorder = upgCost === null ? 0x6ee7b7 : canAfford ? 0xfef08a : 0x475569;
            const upgText =
              upgCost === null
                ? `★ ${selDef.shortName.toUpperCase()} AL NIVEL MÁXIMO (NV.${STICKMAN_MAX_WEAPON_LEVEL})`
                : canAfford
                ? `⬆ MEJORAR ${selDef.shortName.toUpperCase()} POR 🪙 ${upgCost}`
                : `FALTAN 🪙 ${upgCost - STICKMAN_PROGRESSION.coins} PARA MEJORAR (🪙 ${upgCost})`;

            const upgBtn = this.add
              .rectangle(startX + 204, height / 2 + 146, 368, 28, upgFill, 0.98)
              .setStrokeStyle(1.5, upgBorder)
              .setInteractive({ useHandCursor: upgCost !== null });
            const upgLbl = this.add
              .text(startX + 204, height / 2 + 146, upgText, {
                fontSize: '10px',
                fontStyle: 'bold',
                fontFamily: 'monospace',
                color: upgCost === null ? '#ecfdf5' : canAfford ? '#ffffff' : '#94a3b8',
              })
              .setOrigin(0.5);

            upgBtn.on('pointerover', () => {
              if (canAfford) upgBtn.setFillStyle(0xf59e0b);
            });
            upgBtn.on('pointerout', () => {
              if (canAfford) upgBtn.setFillStyle(0xd97706);
            });
            upgBtn.on('pointerdown', () => {
              if (upgCost === null) return;
              const res = upgradeStickmanWeapon(selectedId);
              if (res.success) {
                SoundSystem.getInstance().playStickUpgrade();
                if (this.p1.weapon.id === selectedId) {
                  this.p1.weapon = getUpgradedWeaponDef(selectedId);
                  this.p1NameText.setText(
                    `P1 • ${this.p1.weapon.shortName.toUpperCase()} NV.${getWeaponLevel(selectedId)}`
                  );
                }
                if (!this.p2.isAI && this.p2.weapon.id === selectedId) {
                  this.p2.weapon = getUpgradedWeaponDef(selectedId);
                  this.p2NameText.setText(
                    `JUGADOR 2 • ${this.p2.weapon.shortName.toUpperCase()}`
                  );
                }
                if (this.coinHudText) {
                  this.coinHudText.setText(
                    `🪙 ${STICKMAN_PROGRESSION.coins} (+${this.matchCoinsEarned})`
                  );
                }
                rebuildModal();
              } else {
                SoundSystem.getInstance().playIncorrectClick();
              }
            });
            overlay.add([upgSlotBg, upgHdr, ...pipItems, upgBonusTxt, upgBtn, upgLbl]);
          } else {
            const aiSlotBg = this.add
              .rectangle(startX + 204, height / 2 + 128, 390, 82, 0x0f172a, 0.85)
              .setStrokeStyle(1.2, 0x334155);
            const aiSlotTxt = this.add
              .text(
                startX + 204,
                height / 2 + 128,
                `⚙ ARMA DEL RIVAL IA (NV.1 ESTÁNDAR)\nElige el arma con la que deseas enfrentar al rival.\nLas mejoras con monedas aplican a tus armas en la columna P1.`,
                { fontSize: '9.5px', color: '#94a3b8', align: 'center' }
              )
              .setOrigin(0.5);
            overlay.add([aiSlotBg, aiSlotTxt]);
          }
        };

        renderColumn('P1', width / 2 - 434, colors.p1Color, colors.p1HexStr, 'JUGADOR 1', draftP1);
        const p2Header = STICKMAN_SESSION_SETTINGS.mode === 'VERSUS_2P' ? 'JUGADOR 2' : 'RIVAL IA';
        renderColumn('P2', width / 2 + 26, colors.p2Color, colors.p2HexStr, p2Header, draftP2);
      }

      const mkActionBtn = (bx: number, label: string, fill: number, border: number, cb: () => void) => {
        const b = this.add
          .rectangle(bx, height / 2 + 224, 224, 40, fill)
          .setStrokeStyle(1.5, border)
          .setInteractive({ useHandCursor: true });
        const t = this.add
          .text(bx, height / 2 + 224, label, {
            fontSize: '12px',
            fontStyle: 'bold',
            fontFamily: 'monospace',
            color: '#ffffff',
          })
          .setOrigin(0.5);
        b.on('pointerdown', cb);
        overlay.add([b, t]);
      };

      mkActionBtn(width / 2 - 260, 'CANCELAR', 0x334155, 0x64748b, () =>
        this.closeArmoryModal(false)
      );
      mkActionBtn(width / 2, 'APLICAR EN VIVO ▶', 0xea580c, 0xfdba74, () =>
        this.closeArmoryModal(true, draftP1, draftP2)
      );
      mkActionBtn(width / 2 + 260, 'ARMERÍA COMPLETA', 0x0284c7, 0x38bdf8, () => {
        SoundSystem.getInstance().playButtonClick();
        this.scene.start('StickmanDuelistWelcomeScene', { tab: 'ARMORY' });
      });
    };

    rebuildModal();
  }

  private closeArmoryModal(
    applyChanges: boolean,
    nextP1Weapon?: StickmanWeaponId,
    nextP2Weapon?: StickmanWeaponId
  ): void {
    if (this.armoryOverlay) {
      this.armoryOverlay.destroy();
      this.armoryOverlay = undefined;
    }

    if (applyChanges && nextP1Weapon && nextP2Weapon) {
      const prevP1Weapon = this.p1.weapon.id;
      const prevP2Weapon = this.p2.weapon.id;
      STICKMAN_SESSION_SETTINGS.p1Weapon = nextP1Weapon;
      STICKMAN_SESSION_SETTINGS.p2Weapon = nextP2Weapon;
      this.p1.weapon = getUpgradedWeaponDef(nextP1Weapon);
      this.p2.weapon = this.p2.isAI
        ? { ...STICKMAN_WEAPONS[nextP2Weapon] }
        : getUpgradedWeaponDef(nextP2Weapon);
      this.p1.specialCooldown = 0;
      this.p2.specialCooldown = 0;
      if (prevP1Weapon !== nextP1Weapon) {
        this.p1.pistolAmmo = PISTOL_MAG_SIZE;
        this.p1.pistolReloadTimer = 0;
      }
      if (prevP2Weapon !== nextP2Weapon) {
        this.p2.pistolAmmo = PISTOL_MAG_SIZE;
        this.p2.pistolReloadTimer = 0;
      }

      const p2Title =
        STICKMAN_SESSION_SETTINGS.mode === 'VERSUS_2P'
          ? 'JUGADOR 2'
          : STICKMAN_SESSION_SETTINGS.mode === 'SURVIVAL'
          ? `OLEADA ${this.waveNumber}`
          : `IA (${STICKMAN_SESSION_SETTINGS.difficulty})`;

      this.p1NameText.setText(
        `P1 • ${this.p1.weapon.shortName.toUpperCase()} NV.${getWeaponLevel(nextP1Weapon)}`
      );
      this.p2NameText.setText(`${p2Title} • ${this.p2.weapon.shortName.toUpperCase()}`);

      const colors = this.getDichopticColors();
      this.spawnBurst(this.p1.x, this.p1.y - 36, colors.p1Color, 18, 260);
      this.spawnBurst(this.p2.x, this.p2.y - 36, colors.p2Color, 18, 260);
      SoundSystem.getInstance().playStickSpecial();
      this.showBanner('¡ARMAS EQUIPADAS!', '#fde047');
    } else {
      SoundSystem.getInstance().playButtonClick();
    }

    this.isPaused = false;
  }

  private showMatchEndModal(p1Victory: boolean, headline: string): void {
    if (this.matchEndOverlay) return;
    const { width, height } = this.scale;
    this.matchEndOverlay = this.add.container(0, 0).setDepth(35);

    const hasUnlocks = this.matchUnlockedAchievements.length > 0;
    const dim = this.add.rectangle(width / 2, height / 2, width, height, 0x020617, 0.78);
    const box = this.add
      .rectangle(width / 2, height / 2, 480, hasUnlocks ? 366 : 332, 0x0f172a, 0.98)
      .setStrokeStyle(2.5, p1Victory ? 0xf59e0b : 0x38bdf8);

    const title = this.add
      .text(width / 2, height / 2 - (hasUnlocks ? 136 : 118), headline, {
        fontSize: '23px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: p1Victory ? '#fde047' : '#38bdf8',
      })
      .setOrigin(0.5);

    const comboSummary = this.p1BestCombo >= 2 ? `  •  Mejor Combo: x${this.p1BestCombo}` : '';
    const sub = this.add
      .text(
        width / 2,
        height / 2 - (hasUnlocks ? 98 : 80),
        STICKMAN_SESSION_SETTINGS.mode === 'SURVIVAL'
          ? `Oleadas completadas: ${this.waveNumber - 1}${comboSummary}`
          : `Marcador Final: ${this.p1Wins} - ${this.p2Wins}  •  Arena: ${this.arena.name}${comboSummary}`,
        {
          fontSize: '12px',
          color: '#cbd5e1',
          wordWrap: { width: 430 },
          align: 'center',
        }
      )
      .setOrigin(0.5);

    const coinSummary = this.add
      .text(
        width / 2,
        height / 2 - (hasUnlocks ? 68 : 50),
        `🪙 Monedas ganadas: +${this.matchCoinsEarned}   •   Saldo total: ${STICKMAN_PROGRESSION.coins}`,
        {
          fontSize: '12px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#fde047',
        }
      )
      .setOrigin(0.5);

    this.matchEndOverlay.add([dim, box, title, sub, coinSummary]);

    if (hasUnlocks) {
      const unlockNames = this.matchUnlockedAchievements.map((a) => a.iconName).join(', ');
      const unlockTxt = this.add
        .text(width / 2, height / 2 - 40, `🏆 Iconos desbloqueados: ${unlockNames}`, {
          fontSize: '11px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#6ee7b7',
          wordWrap: { width: 436 },
          align: 'center',
        })
        .setOrigin(0.5);
      this.matchEndOverlay.add(unlockTxt);
    }

    const mkBtn = (y: number, label: string, fill: number, cb: () => void) => {
      const b = this.add
        .rectangle(width / 2, y, 290, 38, fill)
        .setInteractive({ useHandCursor: true });
      const t = this.add
        .text(width / 2, y, label, {
          fontSize: '12.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#ffffff',
        })
        .setOrigin(0.5);
      b.on('pointerdown', cb);
      this.matchEndOverlay!.add([b, t]);
    };

    const baseBtnY = hasUnlocks ? height / 2 + 2 : height / 2 - 6;
    mkBtn(baseBtnY, 'REVANCHA INMEDIATA ▶', 0xea580c, () => this.scene.restart());
    mkBtn(baseBtnY + 48, '⚔ MEJORAR / CAMBIAR ARMAS', 0x9a3412, () =>
      this.scene.start('StickmanDuelistWelcomeScene', { tab: 'ARMORY' })
    );
    mkBtn(baseBtnY + 96, '🏆 VER LOGROS E ICONOS', 0xb45309, () =>
      this.scene.start('StickmanDuelistWelcomeScene', { tab: 'ACHIEVEMENTS' })
    );
    mkBtn(baseBtnY + 144, 'VOLVER AL MENÚ PRINCIPAL', 0x334155, () =>
      this.scene.start('WelcomeScene')
    );
  }

  // ==================== GEOMETRY HELPERS ====================

  private pointToSegmentDist(
    px: number,
    py: number,
    ax: number,
    ay: number,
    bx: number,
    by: number
  ): number {
    const abx = bx - ax;
    const aby = by - ay;
    const lenSq = abx * abx + aby * aby;
    if (lenSq === 0) return Math.hypot(px - ax, py - ay);
    const t = Phaser.Math.Clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1);
    return Math.hypot(px - (ax + t * abx), py - (ay + t * aby));
  }

  private segmentToSegmentDist(
    ax: number,
    ay: number,
    bx: number,
    by: number,
    cx: number,
    cy: number,
    dx: number,
    dy: number
  ): number {
    if (this.segmentsIntersect(ax, ay, bx, by, cx, cy, dx, dy)) return 0;
    return Math.min(
      this.pointToSegmentDist(ax, ay, cx, cy, dx, dy),
      this.pointToSegmentDist(bx, by, cx, cy, dx, dy),
      this.pointToSegmentDist(cx, cy, ax, ay, bx, by),
      this.pointToSegmentDist(dx, dy, ax, ay, bx, by)
    );
  }

  private segmentsIntersect(
    ax: number,
    ay: number,
    bx: number,
    by: number,
    cx: number,
    cy: number,
    dx: number,
    dy: number
  ): boolean {
    const ccw = (p1x: number, p1y: number, p2x: number, p2y: number, p3x: number, p3y: number) =>
      (p3y - p1y) * (p2x - p1x) > (p2y - p1y) * (p3x - p1x);
    return (
      ccw(ax, ay, cx, cy, dx, dy) !== ccw(bx, by, cx, cy, dx, dy) &&
      ccw(ax, ay, bx, by, cx, cy) !== ccw(ax, ay, bx, by, dx, dy)
    );
  }
}
