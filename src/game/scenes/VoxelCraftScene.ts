import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SoundSystem } from '../systems/SoundSystem';
import { TelemetryService } from '../telemetry/TelemetryService';
import { TutorialModeManager } from '../systems/TutorialModeManager';
import { AchievementManager } from '../systems/AchievementManager';
import {
  TOOL_STATS,
  VC_TILE_SIZE,
  VC_WORLD_COLS,
  VC_WORLD_ROWS,
  VOXEL_BLOCKS,
  VOXEL_CRAFT_RECIPES,
  VOXEL_CRAFT_SESSION,
  VoxelBiomeConfig,
  VoxelBlockId,
  VoxelCraftRecipe,
  VoxelGameMode,
  VoxelToolTier,
  generateVoxelWorld,
  getBiomeConfig,
  loadVoxelCraftRecord,
  saveVoxelCraftRecord,
} from './voxelCraftData';
import {
  drawDetailedVoxelTile,
  drawMinerAvatarPortrait,
  drawMinerHero,
  drawOreHudIcon,
  drawPixelHeart,
} from './voxelCraftRenderer';

interface VoxelParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: number;
  life: number;
  maxLife: number;
}

interface FloatingPopup {
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  text: Phaser.GameObjects.Text;
}

interface VoxelMob {
  id: number;
  kind: 'slime' | 'creeper';
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  grounded: boolean;
  hitFlash: number;
  jumpCd: number;
  fuseTimer: number;
}

const BUILD_PALETTE: VoxelBlockId[] = [
  'ladder',
  'lantern',
  'planks',
  'cobble',
  'dirt',
  'torch',
];

const XP_THRESHOLDS = [0, 80, 175, 300, 460, 9999];

export class VoxelCraftScene extends Phaser.Scene {
  private biome!: VoxelBiomeConfig;
  private mode: VoxelGameMode = 'survival';
  private grid: VoxelBlockId[][] = [];
  private surfaceHeights: number[] = [];
  private flowers: Set<string> = new Set();

  // Player physics & state
  private player = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    w: 18,
    h: 44,
    grounded: false,
    onLadder: false,
    facing: -1,
    walkPhase: 0,
    swingTimer: 0,
    hp: 100,
    maxHp: 100,
    invuln: 0,
    coyote: 0,
  };

  // Progression & Inventory
  private toolTier: VoxelToolTier = 'iron';
  private pickaxeLevel = 1;
  private xp = 0;
  private activeAction: 'pickaxe' | 'torch' = 'pickaxe';
  private buildPaletteIdx = 0;
  private inventory: Record<VoxelBlockId, number> = {} as Record<VoxelBlockId, number>;

  // Mining & Touch/Mouse state
  private miningTarget: { col: number; row: number; progress: number } | null = null;
  private mouseWorldX = 0;
  private mouseWorldY = 0;
  private pointerLeftDown = false;
  private holdMoveLeft = false;
  private holdMoveRight = false;
  private attackCd = 0;
  private keyMinePulse = 0;

  // Camera
  private camX = 0;
  private camY = 0;

  // World simulation
  private dayTime = 0.24;
  private dayCount = 1;
  private elapsed = 0;
  private score = 0;
  private blocksMined = 0;
  private blocksPlaced = 0;
  private diamondsFound = 0;
  private mobIdSeq = 1;
  private mobSpawnTimer = 8;
  private mobs: VoxelMob[] = [];
  private particles: VoxelParticle[] = [];
  private popups: FloatingPopup[] = [];
  private stars: { x: number; y: number; s: number; phase: number }[] = [];
  private stalactites: { x: number; w: number; h: number; layer: number }[] = [];

  // Control flags
  private tutorialPaused = false;
  private isPaused = false;
  private craftModalOpen = false;
  private minimapOpen = false;
  private isGameOver = false;

  // Graphics layers
  private skyG!: Phaser.GameObjects.Graphics;
  private worldG!: Phaser.GameObjects.Graphics;
  private entityG!: Phaser.GameObjects.Graphics;
  private lightingG!: Phaser.GameObjects.Graphics;
  private hudG!: Phaser.GameObjects.Graphics;
  private minimapG!: Phaser.GameObjects.Graphics;

  // HUD dynamic texts
  private hudLevelText!: Phaser.GameObjects.Text;
  private topCoalText!: Phaser.GameObjects.Text;
  private topIronText!: Phaser.GameObjects.Text;
  private topGoldText!: Phaser.GameObjects.Text;
  private topDiamondText!: Phaser.GameObjects.Text;
  private botCoalText!: Phaser.GameObjects.Text;
  private botIronText!: Phaser.GameObjects.Text;
  private botGoldText!: Phaser.GameObjects.Text;
  private botDiamondText!: Phaser.GameObjects.Text;
  private torchBadgeText!: Phaser.GameObjects.Text;
  private buildChipText!: Phaser.GameObjects.Text;
  private minimapTitleText!: Phaser.GameObjects.Text;

  private modalLayer?: Phaser.GameObjects.Container;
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
    c: Phaser.Input.Keyboard.Key;
    m: Phaser.Input.Keyboard.Key;
    e: Phaser.Input.Keyboard.Key;
    f: Phaser.Input.Keyboard.Key;
    p: Phaser.Input.Keyboard.Key;
    esc: Phaser.Input.Keyboard.Key;
    numKeys: Phaser.Input.Keyboard.Key[];
  };

  constructor() {
    super({ key: 'VoxelCraftScene' });
  }

  init(): void {
    this.biome = getBiomeConfig(VOXEL_CRAFT_SESSION.biomeId);
    this.mode = VOXEL_CRAFT_SESSION.mode;
    this.activeAction = 'pickaxe';
    this.buildPaletteIdx = 0;

    this.pickaxeLevel = this.mode === 'creative' ? 5 : 1;
    this.xp = this.mode === 'creative' ? 460 : 28;
    this.toolTier = this.mode === 'creative' ? 'diamond' : 'stone';

    this.inventory = {} as Record<VoxelBlockId, number>;
    (Object.keys(VOXEL_BLOCKS) as VoxelBlockId[]).forEach((k) => {
      this.inventory[k] = this.mode === 'creative' ? 99 : 0;
    });
    if (this.mode === 'survival') {
      this.inventory.torch = 5;
      this.inventory.ladder = 6;
      this.inventory.lantern = 2;
      this.inventory.planks = 8;
      this.inventory.dirt = 6;
      this.inventory.coal_ore = 3;
      this.inventory.iron_ore = 2;
    }

    this.dayTime = 0.24;
    this.dayCount = 1;
    this.elapsed = 0;
    this.score = 0;
    this.blocksMined = 0;
    this.blocksPlaced = 0;
    this.diamondsFound = 0;
    this.mobs = [];
    this.particles = [];
    this.popups = [];
    this.miningTarget = null;
    this.pointerLeftDown = false;
    this.holdMoveLeft = false;
    this.holdMoveRight = false;
    this.attackCd = 0;
    this.keyMinePulse = 0;
    this.mobSpawnTimer = 8;

    this.tutorialPaused = false;
    this.isPaused = false;
    this.craftModalOpen = false;
    this.minimapOpen = false;
    this.isGameOver = false;
  }

  create(): void {
    // Launch the full 3D WebGL Three.js engine inside the platform game viewport
    window.dispatchEvent(
      new CustomEvent('voxel-craft-3d-start', {
        detail: {
          biomeId: VOXEL_CRAFT_SESSION.biomeId,
          mode: VOXEL_CRAFT_SESSION.mode,
        },
      })
    );
    this.scene.pause();
    return;
  }

  // Legacy 2D fallback hook kept inactive
  private createLegacy2D(): void {
    this.input.mouse?.disableContextMenu();

    // Generate upgraded procedural cave-mining world with scenic starter grotto
    const generated = generateVoxelWorld(this.biome);
    this.grid = generated.grid;
    this.surfaceHeights = generated.surfaceHeights;
    this.flowers = generated.flowers;

    this.player = {
      x: (generated.spawnCol + 0.5) * VC_TILE_SIZE,
      y: generated.spawnRow * VC_TILE_SIZE - 22,
      vx: 0,
      vy: 0,
      w: 18,
      h: 44,
      grounded: false,
      onLadder: false,
      facing: -1,
      walkPhase: 0,
      swingTimer: 0,
      hp: 100,
      maxHp: 100,
      invuln: 0,
      coyote: 0,
    };

    // Frame the scenic starter mineshaft & crystal grotto right on entry!
    const worldW = VC_WORLD_COLS * VC_TILE_SIZE;
    const worldH = VC_WORLD_ROWS * VC_TILE_SIZE;
    this.camX = Phaser.Math.Clamp(
      this.player.x - this.scale.width * 0.57,
      0,
      Math.max(0, worldW - this.scale.width)
    );
    this.camY = Phaser.Math.Clamp(
      this.player.y - this.scale.height * 0.72,
      0,
      Math.max(0, worldH - this.scale.height)
    );

    this.stars = Array.from({ length: 65 }, () => ({
      x: Phaser.Math.Between(12, this.scale.width - 12),
      y: Phaser.Math.Between(60, 260),
      s: Phaser.Math.FloatBetween(1.3, 2.8),
      phase: Math.random() * Math.PI * 2,
    }));

    // Procedural background cavern stalactites for atmospheric cave depth
    this.stalactites = Array.from({ length: 46 }, (_, i) => ({
      x: i * 82 + Phaser.Math.Between(-16, 16),
      w: Phaser.Math.Between(18, 42),
      h: Phaser.Math.Between(42, 118),
      layer: i % 2,
    }));

    // Layer Graphics
    this.skyG = this.add.graphics().setDepth(0);
    this.worldG = this.add.graphics().setDepth(2);
    this.entityG = this.add.graphics().setDepth(4);
    this.lightingG = this.add.graphics().setDepth(6);
    this.hudG = this.add.graphics().setDepth(16);
    this.minimapG = this.add.graphics().setDepth(21);

    this.buildHUD();
    this.setupInputs();
    this.refreshHUDCounters();

    TelemetryService.getInstance().logEvent('SESSION_STARTED', {
      game: 'voxel_craft',
      biome: this.biome.id,
      mode: this.mode,
      clinicalConfig: GameConfig.clinical,
    });

    TutorialModeManager.attachFirstLevelOverlay(this, {
      gameId: 'voxel_craft',
      isFirstLevel: true,
      onPauseChange: (paused) => {
        this.tutorialPaused = paused;
      },
    });

    this.contrastHandler = () => {
      // Graphics redraw dynamically every frame using live GameConfig.clinical
    };
    window.addEventListener('clinical-settings-changed', this.contrastHandler);
    this.events.once('shutdown', () => {
      this.destroyModal();
      if (this.contrastHandler) {
        window.removeEventListener('clinical-settings-changed', this.contrastHandler);
      }
    });
  }

  private buildHUD(): void {
    const { width, height } = this.scale;

    // --- TOP HUD TEXTS ---
    // Pickaxe level label ("NV. 1" .. "NV. 5")
    this.hudLevelText = this.add
      .text(254, 17, 'NV. 1', {
        fontSize: '15px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      })
      .setOrigin(0, 0.5)
      .setDepth(18);

    // Center Top Ore Capsule Counts
    const topOreY = 28;
    const topCenterX = width * 0.535;
    const makeTopOreText = (x: number) =>
      this.add
        .text(x, topOreY, '0', {
          fontSize: '15px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#f8fafc',
        })
        .setOrigin(0, 0.5)
        .setDepth(18);

    this.topCoalText = makeTopOreText(topCenterX - 134);
    this.topIronText = makeTopOreText(topCenterX - 50);
    this.topGoldText = makeTopOreText(topCenterX + 34);
    this.topDiamondText = makeTopOreText(topCenterX + 118);

    // Top-Right 4 Square Icon Hitboxes: Chest [C], Map [M], Settings ⚙, Pause ⏸
    const rightBtnY = 28;
    const rightBtnSize = 40;
    const rightBtnGap = 50;
    const rightBaseX = width - 32;

    const addTopHitbox = (x: number, onClick: () => void) => {
      const hit = this.add
        .rectangle(x, rightBtnY, rightBtnSize, rightBtnSize, 0x000000, 0.001)
        .setInteractive({ useHandCursor: true })
        .setDepth(19);
      hit.on('pointerdown', (p: Phaser.Input.Pointer) => {
        p.event?.stopPropagation();
        SoundSystem.getInstance().playButtonClick();
        onClick();
      });
    };

    // Pause ⏸
    addTopHitbox(rightBaseX, () => {
      if (this.craftModalOpen) {
        this.toggleCraftModal();
      } else {
        this.togglePauseModal();
      }
    });
    // Settings ⚙ (opens Clinical Contrast Modal)
    addTopHitbox(rightBaseX - rightBtnGap, () => {
      window.dispatchEvent(new CustomEvent('open-clinical-settings'));
    });
    // Underground Minimap [M]
    addTopHitbox(rightBaseX - rightBtnGap * 2, () => {
      this.minimapOpen = !this.minimapOpen;
      this.minimapTitleText.setVisible(this.minimapOpen);
    });
    // Crafting Chest [C]
    addTopHitbox(rightBaseX - rightBtnGap * 3, () => {
      this.toggleCraftModal();
    });

    // Floating Minimap Title (shown when [M] toggled)
    this.minimapTitleText = this.add
      .text(width - 122, 74, '🗺️ RADAR SUBTERRÁNEO [M]', {
        fontSize: '10px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#67e8f9',
      })
      .setOrigin(0.5)
      .setDepth(22)
      .setVisible(false);

    // --- BOTTOM LEFT TACTILE MOVEMENT BUTTONS (◄ and ►) ---
    const moveY = height - 46;
    const leftHit = this.add
      .rectangle(50, moveY, 60, 58, 0x000000, 0.001)
      .setInteractive({ useHandCursor: true })
      .setDepth(19);
    leftHit.on('pointerdown', () => {
      this.holdMoveLeft = true;
    });
    leftHit.on('pointerup', () => {
      this.holdMoveLeft = false;
    });
    leftHit.on('pointerout', () => {
      this.holdMoveLeft = false;
    });

    const rightHit = this.add
      .rectangle(122, moveY, 60, 58, 0x000000, 0.001)
      .setInteractive({ useHandCursor: true })
      .setDepth(19);
    rightHit.on('pointerdown', () => {
      this.holdMoveRight = true;
    });
    rightHit.on('pointerup', () => {
      this.holdMoveRight = false;
    });
    rightHit.on('pointerout', () => {
      this.holdMoveRight = false;
    });

    // --- BOTTOM CENTER ORE SUMMARY PILL TEXTS ---
    const botPillY = height - 34;
    const botCenterX = width * 0.5;
    const makeBotOreText = (x: number) =>
      this.add
        .text(x, botPillY, '', {
          fontSize: '13px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#f1f5f9',
        })
        .setOrigin(0, 0.5)
        .setDepth(18);

    this.botCoalText = makeBotOreText(botCenterX - 224);
    this.botIronText = makeBotOreText(botCenterX - 92);
    this.botGoldText = makeBotOreText(botCenterX + 38);
    this.botDiamondText = makeBotOreText(botCenterX + 144);

    // Subtle clickable Build-Block Cycler chip above bottom-right action cards
    const buildChipBg = this.add
      .rectangle(width - 90, height - 114, 152, 22, 0x0b162d, 0.88)
      .setStrokeStyle(1.2, 0x3b4d70)
      .setInteractive({ useHandCursor: true })
      .setDepth(18);
    this.buildChipText = this.add
      .text(width - 90, height - 114, '', {
        fontSize: '10px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#cbd5e1',
      })
      .setOrigin(0.5)
      .setDepth(19);
    buildChipBg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.buildPaletteIdx = (this.buildPaletteIdx + 1) % BUILD_PALETTE.length;
      this.refreshHUDCounters();
    });

    // --- BOTTOM RIGHT ACTION BUTTONS: PICKAXE [E] & TORCH [F] ---
    const actY = height - 58;
    const pickX = width - 126;
    const torchX = width - 52;

    const pickHit = this.add
      .rectangle(pickX, actY, 62, 62, 0x000000, 0.001)
      .setInteractive({ useHandCursor: true })
      .setDepth(19);
    pickHit.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.activeAction = 'pickaxe';
      this.triggerQuickPickaxeStrike();
    });

    const torchHit = this.add
      .rectangle(torchX, actY, 62, 62, 0x000000, 0.001)
      .setInteractive({ useHandCursor: true })
      .setDepth(19);
    torchHit.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.activeAction = 'torch';
      this.tryQuickPlaceTorch();
    });

    // Keycap labels [E] and [F] + Torch count badge
    this.add
      .text(pickX, height - 15, 'E', {
        fontSize: '12px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      })
      .setOrigin(0.5)
      .setDepth(19);

    this.add
      .text(torchX, height - 15, 'F', {
        fontSize: '12px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      })
      .setOrigin(0.5)
      .setDepth(19);

    this.torchBadgeText = this.add
      .text(torchX + 24, actY + 21, '5', {
        fontSize: '13px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#ffffff',
        stroke: '#020617',
        strokeThickness: 3,
      })
      .setOrigin(1, 0.5)
      .setDepth(19);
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
      c: kb.addKey(Phaser.Input.Keyboard.KeyCodes.C),
      m: kb.addKey(Phaser.Input.Keyboard.KeyCodes.M),
      e: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E),
      f: kb.addKey(Phaser.Input.Keyboard.KeyCodes.F),
      p: kb.addKey(Phaser.Input.Keyboard.KeyCodes.P),
      esc: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
      numKeys: [
        kb.addKey(Phaser.Input.Keyboard.KeyCodes.ONE),
        kb.addKey(Phaser.Input.Keyboard.KeyCodes.TWO),
        kb.addKey(Phaser.Input.Keyboard.KeyCodes.THREE),
        kb.addKey(Phaser.Input.Keyboard.KeyCodes.FOUR),
        kb.addKey(Phaser.Input.Keyboard.KeyCodes.FIVE),
        kb.addKey(Phaser.Input.Keyboard.KeyCodes.SIX),
      ],
    };

    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      this.mouseWorldX = p.x + this.camX;
      this.mouseWorldY = p.y + this.camY;
    });

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.isBlocked()) return;
      // Ignore clicks inside Top Bar or Bottom HUD controls
      if (p.y < 58 || p.y > this.scale.height - 86) return;

      this.mouseWorldX = p.x + this.camX;
      this.mouseWorldY = p.y + this.camY;

      if (p.rightButtonDown()) {
        this.tryPlaceBlockAt(this.mouseWorldX, this.mouseWorldY, BUILD_PALETTE[this.buildPaletteIdx]);
      } else {
        this.activeAction = 'pickaxe';
        this.pointerLeftDown = true;
        this.tryAttackMobAt(this.mouseWorldX, this.mouseWorldY);
      }
    });

    this.input.on('pointerup', () => {
      this.pointerLeftDown = false;
      this.holdMoveLeft = false;
      this.holdMoveRight = false;
      this.miningTarget = null;
    });

    this.input.on('wheel', (_p: Phaser.Input.Pointer, _go: unknown, _dx: number, dy: number) => {
      if (this.isBlocked()) return;
      if (dy > 0) {
        this.buildPaletteIdx = (this.buildPaletteIdx + 1) % BUILD_PALETTE.length;
      } else if (dy < 0) {
        this.buildPaletteIdx = (this.buildPaletteIdx + BUILD_PALETTE.length - 1) % BUILD_PALETTE.length;
      }
      this.refreshHUDCounters();
    });
  }

  private isBlocked(): boolean {
    return this.tutorialPaused || this.isPaused || this.craftModalOpen || this.isGameOver;
  }

  private refreshHUDCounters(): void {
    this.hudLevelText.setText(`NV. ${this.pickaxeLevel}`);
    const coal = this.inventory.coal_ore ?? 0;
    const iron = this.inventory.iron_ore ?? 0;
    const gold = this.inventory.gold_ore ?? 0;
    const diamond = this.inventory.diamond_ore ?? 0;

    this.topCoalText.setText(`${coal}`);
    this.topIronText.setText(`${iron}`);
    this.topGoldText.setText(`${gold}`);
    this.topDiamondText.setText(`${diamond}`);

    this.botCoalText.setText(`Carbón: ${coal}`);
    this.botIronText.setText(`Hierro: ${iron}`);
    this.botGoldText.setText(`Oro: ${gold}`);
    this.botDiamondText.setText(`Diamante: ${diamond}`);

    const torches = this.mode === 'creative' ? '∞' : `${this.inventory.torch ?? 0}`;
    this.torchBadgeText.setText(torches);

    const activeBuild = BUILD_PALETTE[this.buildPaletteIdx];
    const bDef = VOXEL_BLOCKS[activeBuild];
    const bQty = this.mode === 'creative' ? '∞' : `${this.inventory[activeBuild] ?? 0}`;
    this.buildChipText.setText(`🧱 ${bDef.shortName}: ${bQty} ▸`);
  }

  private getDichopticStyle() {
    const isLeft = GameConfig.clinical.amblyopicEye === 'LEFT';
    // Crisp high-visibility tunic matching reference red or clinical cyan
    const tunicColor = isLeft ? 0xef4444 : 0x06b6d4;
    const ambColor = isLeft ? 0xf43f5e : 0x22d3ee;
    const fellowAlpha = Math.max(0.45, GameConfig.clinical.fellowEyeContrast / 100);
    return { tunicColor, ambColor, fellowAlpha };
  }

  private getNightFactor(): number {
    if (this.dayTime >= 0.18 && this.dayTime <= 0.64) return 0;
    if (this.dayTime > 0.64 && this.dayTime < 0.76) {
      return (this.dayTime - 0.64) / 0.12;
    }
    if (this.dayTime >= 0.76 || this.dayTime <= 0.08) return 1;
    return 1 - (this.dayTime - 0.08) / 0.1;
  }

  update(_time: number, rawDelta: number): void {
    const dt = Math.min(rawDelta, 34) * 0.001;
    this.elapsed += dt;

    // Hotkey toggles
    if (Phaser.Input.Keyboard.JustDown(this.keys.c) && !this.isGameOver && !this.tutorialPaused) {
      SoundSystem.getInstance().playButtonClick();
      this.toggleCraftModal();
      return;
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.m) && !this.isGameOver && !this.tutorialPaused) {
      SoundSystem.getInstance().playButtonClick();
      this.minimapOpen = !this.minimapOpen;
      this.minimapTitleText.setVisible(this.minimapOpen);
    }
    if (
      (Phaser.Input.Keyboard.JustDown(this.keys.p) || Phaser.Input.Keyboard.JustDown(this.keys.esc)) &&
      !this.isGameOver &&
      !this.tutorialPaused
    ) {
      SoundSystem.getInstance().playButtonClick();
      if (this.craftModalOpen) {
        this.toggleCraftModal();
      } else {
        this.togglePauseModal();
      }
      return;
    }

    // Build palette hotkeys 1-6
    for (let i = 0; i < this.keys.numKeys.length; i++) {
      if (Phaser.Input.Keyboard.JustDown(this.keys.numKeys[i])) {
        this.buildPaletteIdx = i;
        this.refreshHUDCounters();
      }
    }

    if (!this.isBlocked()) {
      this.updateDayNight(dt);
      this.updatePlayer(dt);
      this.updateMining(dt);
      this.updateMobs(dt);
      this.updateParticles(dt);
      this.updateCamera(dt);
      AchievementManager.tickErrorFree('voxel_craft', rawDelta);

      if (Phaser.Input.Keyboard.JustDown(this.keys.e)) {
        this.activeAction = 'pickaxe';
        this.triggerQuickPickaxeStrike();
      }
      if (Phaser.Input.Keyboard.JustDown(this.keys.f)) {
        this.activeAction = 'torch';
        this.tryQuickPlaceTorch();
      }
    }

    this.renderAll();
    this.renderHUDChrome();
    this.renderMinimap();
  }

  private triggerQuickPickaxeStrike(): void {
    this.player.swingTimer = 0.24;
    this.keyMinePulse = 0.35;
    // First check if a mob is right in front of the miner
    const frontX = this.player.x + this.player.facing * VC_TILE_SIZE;
    const frontY = this.player.y;
    if (this.tryAttackMobAt(frontX, frontY)) return;

    // Otherwise chip the solid block directly in front of the miner
    const targetCol = Math.floor(frontX / VC_TILE_SIZE);
    const targetRow = Math.floor(frontY / VC_TILE_SIZE);
    if (
      targetCol >= 0 &&
      targetCol < VC_WORLD_COLS &&
      targetRow >= 0 &&
      targetRow < VC_WORLD_ROWS
    ) {
      const b = this.grid[targetRow][targetCol];
      if (VOXEL_BLOCKS[b].breakable) {
        if (
          !this.miningTarget ||
          this.miningTarget.col !== targetCol ||
          this.miningTarget.row !== targetRow
        ) {
          this.miningTarget = { col: targetCol, row: targetRow, progress: 0 };
        }
        const chunk = this.mode === 'creative' ? 1.1 : 0.42 * this.getPickaxeSpeedMult();
        this.miningTarget.progress += chunk / Math.max(0.25, VOXEL_BLOCKS[b].hardness);
        SoundSystem.getInstance().playArkanoidBrickHit(0.95);
        this.spawnVoxelParticles(
          (targetCol + 0.5) * VC_TILE_SIZE,
          (targetRow + 0.5) * VC_TILE_SIZE,
          VOXEL_BLOCKS[b].primaryColor,
          4
        );
        if (this.miningTarget.progress >= 1) {
          this.completeBlockBreak(targetCol, targetRow, b);
          this.miningTarget = null;
        }
      }
    }
  }

  private tryQuickPlaceTorch(): void {
    // First try placing torch at mouse cursor if inside reach and empty
    const ptr = this.input.activePointer;
    if (ptr.y >= 58 && ptr.y <= this.scale.height - 86) {
      const wx = ptr.x + this.camX;
      const wy = ptr.y + this.camY;
      if (this.tryPlaceBlockAt(wx, wy, 'torch', true)) {
        return;
      }
    }
    // Fallback: place a warm torch right at the miner's tile (or 1 tile in front)
    const pCol = Math.floor(this.player.x / VC_TILE_SIZE);
    const pRow = Math.floor(this.player.y / VC_TILE_SIZE);
    const candidates: Array<[number, number]> = [
      [pCol, pRow],
      [pCol + this.player.facing, pRow],
      [pCol, pRow - 1],
    ];
    for (const [c, r] of candidates) {
      if (
        c >= 1 &&
        c < VC_WORLD_COLS - 1 &&
        r >= 1 &&
        r < VC_WORLD_ROWS - 1 &&
        this.grid[r][c] === 'air'
      ) {
        this.tryPlaceBlockAt((c + 0.5) * VC_TILE_SIZE, (r + 0.5) * VC_TILE_SIZE, 'torch', false);
        return;
      }
    }
  }

  private getPickaxeSpeedMult(): number {
    return TOOL_STATS[this.toolTier].speedMult + (this.pickaxeLevel - 1) * 0.25;
  }

  private grantXP(amount: number): void {
    if (amount <= 0) return;
    this.xp += amount;
    while (this.pickaxeLevel < 5 && this.xp >= XP_THRESHOLDS[this.pickaxeLevel]) {
      this.pickaxeLevel += 1;
      // Auto-upgrade pickaxe tier with level progression
      const tiers: VoxelToolTier[] = ['wood', 'stone', 'iron', 'diamond'];
      const targetTier: VoxelToolTier =
        this.pickaxeLevel >= 4 ? 'diamond' : this.pickaxeLevel === 3 ? 'iron' : 'stone';
      if (tiers.indexOf(targetTier) > tiers.indexOf(this.toolTier)) {
        this.toolTier = targetTier;
      }
      SoundSystem.getInstance().playTargetFound();
      this.spawnPopup(
        this.player.x,
        this.player.y - 46,
        `⬆ ¡PICO NIVEL ${this.pickaxeLevel}!`,
        '#fde047'
      );
      this.spawnVoxelParticles(this.player.x, this.player.y - 16, 0xfacc15, 14);
    }
  }

  private updateDayNight(dt: number): void {
    const prevNight = this.getNightFactor();
    this.dayTime += dt / 120;
    if (this.dayTime >= 1) {
      this.dayTime -= 1;
      this.dayCount += 1;
      if (this.mode === 'survival') {
        this.score += 250;
        this.spawnPopup(this.player.x, this.player.y - 48, `☀️ ¡DÍA ${this.dayCount}! +250`, '#fde047');
        saveVoxelCraftRecord({ bestScore: this.score, nightsSurvived: this.dayCount - 1 });
      }
    }

    const nowNight = this.getNightFactor();
    if (prevNight < 0.5 && nowNight >= 0.5 && this.mode === 'survival') {
      this.spawnPopup(this.player.x, this.player.y - 48, '🌙 CAE LA NOCHE — ¡USA ANTORCHAS [F]!', '#93c5fd');
    }
  }

  private isTileSolid(col: number, row: number): boolean {
    if (col < 0 || col >= VC_WORLD_COLS || row < 0 || row >= VC_WORLD_ROWS) return true;
    return VOXEL_BLOCKS[this.grid[row][col]].solid;
  }

  private isOverlappingLadder(x: number, y: number): boolean {
    const c = Math.floor(x / VC_TILE_SIZE);
    const rCenter = Math.floor(y / VC_TILE_SIZE);
    const rFeet = Math.floor((y + this.player.h * 0.42) / VC_TILE_SIZE);
    for (const r of [rCenter, rFeet]) {
      if (c >= 0 && c < VC_WORLD_COLS && r >= 0 && r < VC_WORLD_ROWS) {
        if (VOXEL_BLOCKS[this.grid[r][c]].climbable) return true;
      }
    }
    return false;
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    if (p.swingTimer > 0) p.swingTimer = Math.max(0, p.swingTimer - dt);
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
    if (this.attackCd > 0) this.attackCd = Math.max(0, this.attackCd - dt);
    if (this.keyMinePulse > 0) this.keyMinePulse = Math.max(0, this.keyMinePulse - dt);

    const left = this.keys.a.isDown || this.keys.left.isDown || this.holdMoveLeft;
    const right = this.keys.d.isDown || this.keys.right.isDown || this.holdMoveRight;
    const upDown = this.keys.w.isDown || this.keys.up.isDown;
    const downDown = this.keys.s.isDown || this.keys.down.isDown;
    const spaceDown = this.keys.space.isDown;
    const jumpJust =
      Phaser.Input.Keyboard.JustDown(this.keys.w) ||
      Phaser.Input.Keyboard.JustDown(this.keys.up) ||
      Phaser.Input.Keyboard.JustDown(this.keys.space);

    const speed = this.mode === 'creative' ? 270 : 215;
    if (left && !right) {
      p.vx = -speed;
      p.facing = -1;
    } else if (right && !left) {
      p.vx = speed;
      p.facing = 1;
    } else {
      p.vx *= Math.pow(0.74, dt * 60);
      if (Math.abs(p.vx) < 8) p.vx = 0;
    }

    // Check smooth wooden ladder climbing
    const onLadderNow = this.isOverlappingLadder(p.x, p.y);
    p.onLadder = onLadderNow;

    if (onLadderNow) {
      p.coyote = 0.12;
      if (upDown) {
        p.vy = -175;
      } else if (downDown) {
        p.vy = 175;
      } else if (Phaser.Input.Keyboard.JustDown(this.keys.space)) {
        p.vy = -420;
        p.onLadder = false;
        SoundSystem.getInstance().playDashJump();
      } else {
        p.vy = 0;
      }
    } else {
      if (p.grounded) {
        p.coyote = 0.12;
      } else {
        p.coyote = Math.max(0, p.coyote - dt);
      }

      if (this.mode === 'creative' && (upDown || spaceDown)) {
        p.vy = -245;
        p.grounded = false;
      } else if (jumpJust && p.coyote > 0) {
        p.vy = -445;
        p.grounded = false;
        p.coyote = 0;
        SoundSystem.getInstance().playDashJump();
      }

      const grav = this.mode === 'creative' ? 680 : 1220;
      p.vy = Math.min(640, p.vy + grav * dt);
    }

    // Horizontal move & auto step-up collision
    const nextX = p.x + p.vx * dt;
    const halfW = p.w / 2;
    const halfH = p.h / 2;

    if (!this.collidesWorld(nextX, p.y, halfW, halfH)) {
      p.x = nextX;
    } else {
      if (
        (p.grounded || p.onLadder) &&
        !this.collidesWorld(nextX, p.y - VC_TILE_SIZE, halfW, halfH)
      ) {
        p.x = nextX;
        p.y -= VC_TILE_SIZE;
      } else {
        p.vx = 0;
      }
    }

    // Vertical move & collision
    const nextY = p.y + p.vy * dt;
    if (!this.collidesWorld(p.x, nextY, halfW, halfH)) {
      p.y = nextY;
      p.grounded = false;
    } else {
      if (p.vy > 0) {
        const footRow = Math.floor((nextY + halfH) / VC_TILE_SIZE);
        p.y = footRow * VC_TILE_SIZE - halfH - 0.05;
        p.grounded = true;
      } else if (p.vy < 0) {
        const headRow = Math.floor((nextY - halfH) / VC_TILE_SIZE);
        p.y = (headRow + 1) * VC_TILE_SIZE + halfH + 0.05;
      }
      p.vy = 0;
    }

    p.x = Phaser.Math.Clamp(p.x, VC_TILE_SIZE * 1.5, (VC_WORLD_COLS - 1.5) * VC_TILE_SIZE);

    if (Math.abs(p.vx) > 20 && (p.grounded || p.onLadder)) {
      p.walkPhase += Math.abs(p.vx) * dt * 0.065;
    } else if (p.onLadder && Math.abs(p.vy) > 15) {
      p.walkPhase += Math.abs(p.vy) * dt * 0.08;
    }
  }

  private collidesWorld(cx: number, cy: number, halfW: number, halfH: number): boolean {
    const leftCol = Math.floor((cx - halfW + 1) / VC_TILE_SIZE);
    const rightCol = Math.floor((cx + halfW - 1) / VC_TILE_SIZE);
    const topRow = Math.floor((cy - halfH + 1) / VC_TILE_SIZE);
    const botRow = Math.floor((cy + halfH - 1) / VC_TILE_SIZE);

    for (let r = topRow; r <= botRow; r++) {
      for (let c = leftCol; c <= rightCol; c++) {
        if (this.isTileSolid(c, r)) return true;
      }
    }
    return false;
  }

  private getReachPx(): number {
    return VC_TILE_SIZE * (this.mode === 'creative' ? 8.0 : 5.2);
  }

  private tryAttackMobAt(wx: number, wy: number): boolean {
    if (this.attackCd > 0) return false;
    const distPlayer = Math.hypot(wx - this.player.x, wy - this.player.y);
    if (distPlayer > this.getReachPx()) return false;

    for (let i = this.mobs.length - 1; i >= 0; i--) {
      const m = this.mobs[i];
      if (Math.hypot(wx - m.x, wy - m.y) <= 36) {
        this.attackCd = 0.26;
        this.player.swingTimer = 0.22;
        const dmg = TOOL_STATS[this.toolTier].damage;
        m.hp -= dmg;
        m.hitFlash = 0.18;
        m.vx = (m.x >= this.player.x ? 1 : -1) * 210;
        m.vy = -210;
        SoundSystem.getInstance().playStickHit(true);
        this.spawnVoxelParticles(m.x, m.y, m.kind === 'slime' ? 0x4ade80 : 0x22c55e, 10);

        if (m.hp <= 0) {
          this.mobs.splice(i, 1);
          this.score += m.kind === 'creeper' ? 120 : 75;
          this.grantXP(m.kind === 'creeper' ? 26 : 16);
          SoundSystem.getInstance().playGalagaExplosion();
          this.spawnPopup(
            m.x,
            m.y - 22,
            m.kind === 'creeper' ? '+120 CREEPER!' : '+75 SLIME!',
            '#4ade80'
          );
          if (this.mode === 'survival') {
            this.inventory.coal_ore = (this.inventory.coal_ore ?? 0) + 1;
            this.refreshHUDCounters();
          }
        }
        return true;
      }
    }
    return false;
  }

  private updateMining(dt: number): void {
    const ptr = this.input.activePointer;
    this.mouseWorldX = ptr.x + this.camX;
    this.mouseWorldY = ptr.y + this.camY;

    if (!this.pointerLeftDown) {
      if (this.keyMinePulse <= 0) {
        this.miningTarget = null;
      }
      return;
    }

    const col = Math.floor(this.mouseWorldX / VC_TILE_SIZE);
    const row = Math.floor(this.mouseWorldY / VC_TILE_SIZE);
    if (col < 0 || col >= VC_WORLD_COLS || row < 0 || row >= VC_WORLD_ROWS) {
      this.miningTarget = null;
      return;
    }

    const tileCenterX = (col + 0.5) * VC_TILE_SIZE;
    const tileCenterY = (row + 0.5) * VC_TILE_SIZE;
    if (Math.hypot(tileCenterX - this.player.x, tileCenterY - this.player.y) > this.getReachPx()) {
      this.miningTarget = null;
      return;
    }

    const blockId = this.grid[row][col];
    const def = VOXEL_BLOCKS[blockId];
    if (!def.breakable) {
      this.miningTarget = null;
      return;
    }

    this.player.facing = tileCenterX >= this.player.x ? 1 : -1;
    this.player.swingTimer = 0.14;

    if (!this.miningTarget || this.miningTarget.col !== col || this.miningTarget.row !== row) {
      this.miningTarget = { col, row, progress: 0 };
    }

    const speedMult = this.mode === 'creative' ? 14 : this.getPickaxeSpeedMult();
    this.miningTarget.progress += (dt * speedMult) / Math.max(0.1, def.hardness);

    if (Math.random() < 0.28) {
      this.spawnVoxelParticles(tileCenterX, tileCenterY, def.secondaryColor || def.primaryColor, 2);
    }

    if (this.miningTarget.progress >= 1) {
      this.completeBlockBreak(col, row, blockId);
      this.miningTarget = null;
    }
  }

  private completeBlockBreak(col: number, row: number, blockId: VoxelBlockId): void {
    const def = VOXEL_BLOCKS[blockId];
    this.grid[row][col] = 'air';
    const wx = (col + 0.5) * VC_TILE_SIZE;
    const wy = (row + 0.5) * VC_TILE_SIZE;

    this.spawnVoxelParticles(wx, wy, def.primaryColor, 10);
    if (def.isRareOre) {
      this.spawnVoxelParticles(wx, wy, def.secondaryColor, 10);
      SoundSystem.getInstance().playTargetFound();
    } else {
      SoundSystem.getInstance().playArkanoidBrickHit(0.85 + Math.random() * 0.25);
    }

    this.blocksMined += 1;
    this.score += def.points;
    this.grantXP(def.xp);

    if (this.mode === 'survival' && def.dropId !== 'air') {
      const bonusQty = blockId === 'crystal_cyan' || blockId === 'crystal_amethyst' ? 2 : 1;
      this.inventory[def.dropId] = (this.inventory[def.dropId] ?? 0) + bonusQty;
      const dropDef = VOXEL_BLOCKS[def.dropId];
      this.spawnPopup(
        wx,
        wy - 10,
        `+${bonusQty} ${dropDef.shortName}`,
        def.isRareOre ? '#67e8f9' : '#f8fafc'
      );
    }

    AchievementManager.recordStat('voxel_craft', 'vc_mined', 1);
    if (blockId === 'diamond_ore' || blockId === 'crystal_cyan') {
      this.diamondsFound += 1;
      AchievementManager.recordStat('voxel_craft', 'vc_diamonds', 1);
      this.spawnPopup(wx, wy - 28, '💎 ¡DIAMANTE! +XP', '#22d3ee');
    }

    this.refreshHUDCounters();
    this.persistProgress();
  }

  private tryPlaceBlockAt(
    wx: number,
    wy: number,
    blockToPlace: VoxelBlockId,
    silentFail = false
  ): boolean {
    const col = Math.floor(wx / VC_TILE_SIZE);
    const row = Math.floor(wy / VC_TILE_SIZE);
    if (col < 0 || col >= VC_WORLD_COLS || row < 0 || row >= VC_WORLD_ROWS) return false;

    const tileCenterX = (col + 0.5) * VC_TILE_SIZE;
    const tileCenterY = (row + 0.5) * VC_TILE_SIZE;
    if (Math.hypot(tileCenterX - this.player.x, tileCenterY - this.player.y) > this.getReachPx()) {
      return false;
    }

    const currentTile = this.grid[row][col];
    if (currentTile !== 'air' && currentTile !== 'leaves') return false;

    if (this.mode === 'survival' && (this.inventory[blockToPlace] ?? 0) <= 0) {
      if (!silentFail) {
        SoundSystem.getInstance().playIncorrectClick();
        this.spawnPopup(
          this.player.x,
          this.player.y - 38,
          `Sin ${VOXEL_BLOCKS[blockToPlace].shortName} — ¡Craftea [C]!`,
          '#fb7185'
        );
      }
      return false;
    }

    const def = VOXEL_BLOCKS[blockToPlace];
    if (def.solid) {
      const pLeft = this.player.x - this.player.w / 2 + 2;
      const pRight = this.player.x + this.player.w / 2 - 2;
      const pTop = this.player.y - this.player.h / 2 + 2;
      const pBot = this.player.y + this.player.h / 2 - 2;
      const bLeft = col * VC_TILE_SIZE;
      const bRight = bLeft + VC_TILE_SIZE;
      const bTop = row * VC_TILE_SIZE;
      const bBot = bTop + VC_TILE_SIZE;
      if (pRight > bLeft && pLeft < bRight && pBot > bTop && pTop < bBot) {
        return false;
      }
    }

    this.grid[row][col] = blockToPlace;
    if (this.mode === 'survival') {
      this.inventory[blockToPlace] -= 1;
    }
    this.blocksPlaced += 1;
    this.score += 12;
    this.player.swingTimer = 0.16;

    SoundSystem.getInstance().playCoreBuild(false);
    this.spawnVoxelParticles(tileCenterX, tileCenterY, def.accentColor, 6);
    AchievementManager.recordStat('voxel_craft', 'vc_placed', 1);

    this.refreshHUDCounters();
    this.persistProgress();
    return true;
  }

  private updateMobs(dt: number): void {
    if (this.mode === 'creative') return;

    const nightFactor = this.getNightFactor();
    this.mobSpawnTimer -= dt;
    const maxMobs = nightFactor > 0.35 ? 3 : 1;

    if (this.mobSpawnTimer <= 0 && this.mobs.length < maxMobs) {
      this.mobSpawnTimer = nightFactor > 0.35 ? 8 / this.biome.mobAggression : 16;
      const side = Math.random() < 0.5 ? -1 : 1;
      const spawnCol = Phaser.Math.Clamp(
        Math.floor(this.player.x / VC_TILE_SIZE) + side * Phaser.Math.Between(12, 19),
        3,
        VC_WORLD_COLS - 4
      );
      const surf = this.surfaceHeights[spawnCol];
      const mx = (spawnCol + 0.5) * VC_TILE_SIZE;
      const my = (surf - 1) * VC_TILE_SIZE;

      if (!this.isNearLightSource(mx, my, 185)) {
        const kind: 'slime' | 'creeper' =
          nightFactor > 0.35 && Math.random() < 0.4 ? 'creeper' : 'slime';
        this.mobs.push({
          id: this.mobIdSeq++,
          kind,
          x: mx,
          y: my,
          vx: 0,
          vy: 0,
          hp: kind === 'creeper' ? 72 : 46,
          maxHp: kind === 'creeper' ? 72 : 46,
          grounded: false,
          hitFlash: 0,
          jumpCd: 0.9,
          fuseTimer: 0,
        });
      }
    }

    for (let i = this.mobs.length - 1; i >= 0; i--) {
      const m = this.mobs[i];
      if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
      if (m.jumpCd > 0) m.jumpCd = Math.max(0, m.jumpCd - dt);

      const dx = this.player.x - m.x;
      const dist = Math.hypot(dx, this.player.y - m.y);
      if (dist > 960) {
        this.mobs.splice(i, 1);
        continue;
      }

      const dir = dx >= 0 ? 1 : -1;
      const moveSpeed = m.kind === 'creeper' ? 88 : 74;
      if (dist > 28 && dist < 440) {
        m.vx = Phaser.Math.Linear(m.vx, dir * moveSpeed * this.biome.mobAggression, dt * 4);
      } else {
        m.vx *= Math.pow(0.85, dt * 60);
      }

      if (m.kind === 'slime' && m.grounded && m.jumpCd <= 0 && dist < 380) {
        m.vy = -340;
        m.grounded = false;
        m.jumpCd = 1.5 + Math.random() * 0.8;
      }

      m.vy = Math.min(580, m.vy + 1150 * dt);

      const nx = m.x + m.vx * dt;
      if (!this.collidesWorld(nx, m.y, 11, 14)) {
        m.x = nx;
      } else if (m.grounded && !this.collidesWorld(nx, m.y - VC_TILE_SIZE, 11, 14)) {
        m.vy = -340;
        m.grounded = false;
      } else {
        m.vx = 0;
      }

      const ny = m.y + m.vy * dt;
      if (!this.collidesWorld(m.x, ny, 11, 14)) {
        m.y = ny;
        m.grounded = false;
      } else {
        if (m.vy > 0) m.grounded = true;
        m.vy = 0;
      }

      if (m.kind === 'creeper') {
        if (dist < 64) {
          m.fuseTimer += dt;
          if (m.fuseTimer >= 1.2) {
            SoundSystem.getInstance().playGalagaExplosion(true);
            this.spawnVoxelParticles(m.x, m.y, 0x4ade80, 20);
            this.spawnVoxelParticles(m.x, m.y, 0xfbbf24, 16);
            this.carveExplosion(m.x, m.y, 1);
            if (dist < 86) {
              this.damagePlayer(25);
            }
            this.mobs.splice(i, 1);
            continue;
          }
        } else {
          m.fuseTimer = Math.max(0, m.fuseTimer - dt * 1.5);
        }
      } else if (dist < 28) {
        this.damagePlayer(14);
      }
    }
  }

  private carveExplosion(wx: number, wy: number, radiusTiles: number): void {
    const cc = Math.floor(wx / VC_TILE_SIZE);
    const cr = Math.floor(wy / VC_TILE_SIZE);
    for (let r = cr - radiusTiles; r <= cr + radiusTiles; r++) {
      for (let c = cc - radiusTiles; c <= cc + radiusTiles; c++) {
        if (c >= 1 && c < VC_WORLD_COLS - 1 && r >= 1 && r < VC_WORLD_ROWS - 2) {
          const b = this.grid[r][c];
          if (VOXEL_BLOCKS[b].breakable && b !== 'obsidian') {
            this.grid[r][c] = 'air';
          }
        }
      }
    }
  }

  private isNearLightSource(wx: number, wy: number, radiusPx: number): boolean {
    const rTiles = Math.ceil(radiusPx / VC_TILE_SIZE);
    const cc = Math.floor(wx / VC_TILE_SIZE);
    const cr = Math.floor(wy / VC_TILE_SIZE);
    for (let r = Math.max(0, cr - rTiles); r <= Math.min(VC_WORLD_ROWS - 1, cr + rTiles); r++) {
      for (let c = Math.max(0, cc - rTiles); c <= Math.min(VC_WORLD_COLS - 1, cc + rTiles); c++) {
        const b = this.grid[r][c];
        if (b === 'torch' || b === 'lantern') return true;
      }
    }
    return false;
  }

  private damagePlayer(amount: number): void {
    if (this.player.invuln > 0 || this.mode === 'creative') return;
    this.player.hp = Math.max(0, this.player.hp - amount);
    this.player.invuln = 1.0;
    this.player.vy = -260;
    SoundSystem.getInstance().playRoadCrash();
    AchievementManager.resetErrorFreeStreak('voxel_craft');
    this.spawnPopup(this.player.x, this.player.y - 38, `-${amount} HP`, '#fb7185');

    if (this.player.hp <= 0) {
      this.isGameOver = true;
      this.persistProgress();
      this.showGameOverModal();
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vy += 460 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      pop.y += pop.vy * dt;
      pop.text.setPosition(pop.x - this.camX, pop.y - this.camY);
      pop.text.setAlpha(Math.max(0, pop.life / pop.maxLife));
      if (pop.life <= 0) {
        pop.text.destroy();
        this.popups.splice(i, 1);
      }
    }
  }

  private spawnVoxelParticles(wx: number, wy: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 48 + Math.random() * 145;
      const life = 0.28 + Math.random() * 0.26;
      this.particles.push({
        x: wx + Phaser.Math.FloatBetween(-6, 6),
        y: wy + Phaser.Math.FloatBetween(-6, 6),
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 70,
        size: Phaser.Math.FloatBetween(3.5, 6.5),
        color,
        life,
        maxLife: life,
      });
    }
  }

  private spawnPopup(wx: number, wy: number, label: string, color: string): void {
    const t = this.add
      .text(wx - this.camX, wy - this.camY, label, {
        fontSize: '12px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color,
        stroke: '#020617',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(14);
    this.popups.push({ x: wx, y: wy, vy: -38, life: 1.05, maxLife: 1.05, text: t });
  }

  private updateCamera(dt: number): void {
    const { width, height } = this.scale;
    const worldW = VC_WORLD_COLS * VC_TILE_SIZE;
    const worldH = VC_WORLD_ROWS * VC_TILE_SIZE;
    const targetX = Phaser.Math.Clamp(this.player.x - width * 0.54, 0, Math.max(0, worldW - width));
    const targetY = Phaser.Math.Clamp(this.player.y - height * 0.62, 0, Math.max(0, worldH - height));
    this.camX = Phaser.Math.Linear(this.camX, targetX, Math.min(1, dt * 7.5));
    this.camY = Phaser.Math.Linear(this.camY, targetY, Math.min(1, dt * 7.5));
  }

  // =========================================================================
  // RENDERING: ATMOSPHERIC CAVERN BACKDROP + DETAILED BLOCKS + VOLUMETRIC LIGHTING
  // =========================================================================

  private renderAll(): void {
    const { width, height } = this.scale;
    const { tunicColor, ambColor, fellowAlpha } = this.getDichopticStyle();
    const night = this.getNightFactor();

    // 1. Sky above surface + Deep Navy Cavern Silhouettes & Stalactites underground
    this.skyG.clear();
    const avgSurfaceScreenY = 7 * VC_TILE_SIZE - this.camY;

    // Deep atmospheric cavern backdrop
    this.skyG.fillGradientStyle(0x060e21, 0x060e21, 0x0b1733, 0x0b1733, 1);
    this.skyG.fillRect(0, 0, width, height);

    // Above-ground sky slice when camera sees the surface
    if (avgSurfaceScreenY > 40) {
      const skyH = Math.min(height, avgSurfaceScreenY + 32);
      const skyTopColor = Phaser.Display.Color.Interpolate.ColorWithColor(
        Phaser.Display.Color.IntegerToColor(this.biome.skyDayTop),
        Phaser.Display.Color.IntegerToColor(0x040b1a),
        100,
        Math.round(night * 100)
      );
      const skyBotColor = Phaser.Display.Color.Interpolate.ColorWithColor(
        Phaser.Display.Color.IntegerToColor(this.biome.skyDayBottom),
        Phaser.Display.Color.IntegerToColor(0x0f1d3a),
        100,
        Math.round(night * 100)
      );
      const topHex = Phaser.Display.Color.GetColor(skyTopColor.r, skyTopColor.g, skyTopColor.b);
      const botHex = Phaser.Display.Color.GetColor(skyBotColor.r, skyBotColor.g, skyBotColor.b);
      this.skyG.fillGradientStyle(topHex, topHex, botHex, botHex, 1);
      this.skyG.fillRect(0, 0, width, skyH);

      if (night > 0.15) {
        for (const st of this.stars) {
          if (st.y < skyH - 12) {
            const tw = 0.4 + Math.sin(this.elapsed * 2.5 + st.phase) * 0.4;
            this.skyG.fillStyle(0xf8fafc, night * tw);
            this.skyG.fillRect(st.x, st.y, st.s, st.s);
          }
        }
      }

      // Soft blocky clouds
      this.skyG.fillStyle(0xffffff, Math.max(0.08, 0.28 * (1 - night * 0.7)) * fellowAlpha);
      for (let i = 0; i < 5; i++) {
        const cx = ((i * 250 + this.elapsed * 10 - this.camX * 0.14) % (width + 180)) - 90;
        const cy = Math.min(skyH - 42, 74 + (i % 2) * 34);
        if (cy > 56) {
          this.skyG.fillRect(cx, cy, 82, 16);
          this.skyG.fillRect(cx + 16, cy - 10, 48, 10);
        }
      }
    }

    // Parallax Underground Cavern Walls & Hanging Stalactites
    const caveTopY = Math.max(52, avgSurfaceScreenY + 12);
    for (const st of this.stalactites) {
      const parallax = st.layer === 0 ? 0.35 : 0.55;
      const sx = ((st.x - this.camX * parallax) % (width + 160) + (width + 160)) % (width + 160) - 80;
      const baseY = caveTopY + (st.layer === 0 ? 0 : 75);
      const col = st.layer === 0 ? 0x102042 : 0x162b54;
      this.skyG.fillStyle(col, 0.72);
      this.skyG.fillTriangle(sx - st.w / 2, baseY, sx + st.w / 2, baseY, sx, baseY + st.h);
      // Distant stepped rock pillar silhouettes in deep cave background
      const pillarY = baseY + 170;
      this.skyG.fillStyle(0x0e1d3d, 0.65);
      this.skyG.fillRect(sx - st.w * 0.7, pillarY, st.w * 1.4, height - pillarY);
    }

    // 2. Detailed Voxel World Tiles
    this.worldG.clear();
    const startCol = Math.max(0, Math.floor(this.camX / VC_TILE_SIZE) - 1);
    const endCol = Math.min(VC_WORLD_COLS - 1, Math.ceil((this.camX + width) / VC_TILE_SIZE) + 1);
    const startRow = Math.max(0, Math.floor(this.camY / VC_TILE_SIZE) - 1);
    const endRow = Math.min(VC_WORLD_ROWS - 1, Math.ceil((this.camY + height) / VC_TILE_SIZE) + 1);

    const lightSources: { sx: number; sy: number; color: number; radius: number; pulse: number }[] = [];

    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const id = this.grid[r][c];
        if (id === 'air') continue;

        const sx = c * VC_TILE_SIZE - this.camX;
        const sy = r * VC_TILE_SIZE - this.camY;
        const def = VOXEL_BLOCKS[id];
        const tileAlpha = def.isRareOre || def.emitsLight || def.climbable ? 1 : fellowAlpha;
        const hasAirAbove = r > 0 && this.grid[r - 1][c] === 'air';
        const hasFlower = id === 'grass' && this.flowers.has(`${c},${r}`);

        drawDetailedVoxelTile(
          this.worldG,
          id,
          sx,
          sy,
          tileAlpha,
          this.elapsed,
          c,
          r,
          hasAirAbove,
          hasFlower
        );

        if (def.emitsLight && def.lightColor && def.lightRadius) {
          lightSources.push({
            sx: sx + VC_TILE_SIZE / 2,
            sy: sy + VC_TILE_SIZE / 2,
            color: def.lightColor,
            radius: def.lightRadius,
            pulse: 0.86 + Math.sin(this.elapsed * 5.2 + c * 1.7 + r) * 0.14,
          });
        }
      }
    }

    // Hover cursor & mining progress cracks
    if (!this.isBlocked()) {
      const ptr = this.input.activePointer;
      if (ptr.y >= 58 && ptr.y <= height - 86) {
        const hCol = Math.floor((ptr.x + this.camX) / VC_TILE_SIZE);
        const hRow = Math.floor((ptr.y + this.camY) / VC_TILE_SIZE);
        if (hCol >= 0 && hCol < VC_WORLD_COLS && hRow >= 0 && hRow < VC_WORLD_ROWS) {
          const cx = (hCol + 0.5) * VC_TILE_SIZE;
          const cy = (hRow + 0.5) * VC_TILE_SIZE;
          const inReach = Math.hypot(cx - this.player.x, cy - this.player.y) <= this.getReachPx();
          if (inReach) {
            const hx = hCol * VC_TILE_SIZE - this.camX;
            const hy = hRow * VC_TILE_SIZE - this.camY;
            const b = this.grid[hRow][hCol];
            this.worldG.lineStyle(2.4, b === 'air' ? 0x38bdf8 : 0xfde047, 0.92);
            this.worldG.strokeRect(hx + 1, hy + 1, VC_TILE_SIZE - 2, VC_TILE_SIZE - 2);
          }
        }
      }
    }

    if (this.miningTarget && this.miningTarget.progress > 0) {
      const mx = this.miningTarget.col * VC_TILE_SIZE - this.camX;
      const my = this.miningTarget.row * VC_TILE_SIZE - this.camY;
      const prog = Math.min(1, this.miningTarget.progress);
      this.worldG.fillStyle(0x020617, prog * 0.52);
      this.worldG.fillRect(mx + 2, my + 2, VC_TILE_SIZE - 4, VC_TILE_SIZE - 4);
      // Pixel crack lines
      this.worldG.lineStyle(2.2, 0xf8fafc, 0.9);
      this.worldG.lineBetween(mx + 6, my + 6, mx + 6 + prog * 24, my + 6 + prog * 22);
      if (prog > 0.35) {
        this.worldG.lineBetween(mx + VC_TILE_SIZE - 6, my + 8, mx + 8, my + VC_TILE_SIZE - 8);
      }
      // Sleek progress bar underneath
      this.worldG.fillStyle(0x0f172a, 0.92);
      this.worldG.fillRect(mx + 2, my + VC_TILE_SIZE - 7, VC_TILE_SIZE - 4, 5);
      this.worldG.fillStyle(0x38bdf8, 1);
      this.worldG.fillRect(mx + 3, my + VC_TILE_SIZE - 6, (VC_TILE_SIZE - 6) * prog, 3);
    }

    // 3. Entities (Mobs, Miner Hero with Volumetric Headlamp, Debris Particles)
    this.entityG.clear();

    for (const m of this.mobs) {
      const mx = m.x - this.camX;
      const my = m.y - this.camY;
      if (mx < -50 || mx > width + 50 || my < -50 || my > height + 50) continue;

      if (m.kind === 'slime') {
        const bounce = m.grounded ? Math.sin(this.elapsed * 8 + m.id) * 2 : -3;
        this.entityG.fillStyle(m.hitFlash > 0 ? 0xffffff : 0x22c55e, 0.92);
        this.entityG.fillRoundedRect(mx - 14, my - 12 + bounce, 28, 24 - bounce, 6);
        this.entityG.fillStyle(0x86efac, 0.65);
        this.entityG.fillRect(mx - 9, my - 8 + bounce, 8, 6);
        this.entityG.fillStyle(0x020617, 1);
        this.entityG.fillRect(mx - 7, my - 2, 4, 4);
        this.entityG.fillRect(mx + 3, my - 2, 4, 4);
      } else {
        const flashFuse = m.fuseTimer > 0 && Math.floor(this.elapsed * 16) % 2 === 0;
        this.entityG.fillStyle(m.hitFlash > 0 || flashFuse ? 0xffffff : 0x16a34a, 1);
        this.entityG.fillRect(mx - 11, my - 20, 22, 34);
        this.entityG.fillStyle(0x020617, 1);
        this.entityG.fillRect(mx - 7, my - 14, 4, 4);
        this.entityG.fillRect(mx + 3, my - 14, 4, 4);
        this.entityG.fillRect(mx - 4, my - 8, 8, 4);
        this.entityG.fillRect(mx - 6, my - 4, 3, 5);
        this.entityG.fillRect(mx + 3, my - 4, 3, 5);
      }

      if (m.hp < m.maxHp) {
        this.entityG.fillStyle(0x020617, 0.85);
        this.entityG.fillRect(mx - 14, my - 26, 28, 4);
        this.entityG.fillStyle(ambColor, 1);
        this.entityG.fillRect(mx - 13, my - 25, 26 * (m.hp / m.maxHp), 2);
      }
    }

    // Miner Hero (yellow hardhat + volumetric headlamp cone + swinging pickaxe!)
    const px = this.player.x - this.camX;
    const py = this.player.y - this.camY;
    const blink = this.player.invuln > 0 && Math.floor(this.elapsed * 18) % 2 === 0;
    drawMinerHero(
      this.entityG,
      px,
      py,
      this.player.facing,
      this.player.walkPhase,
      this.player.swingTimer,
      this.toolTier,
      tunicColor,
      blink
    );

    // Debris particles
    for (const pt of this.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      this.entityG.fillStyle(pt.color, alpha);
      this.entityG.fillRect(pt.x - this.camX - pt.size / 2, pt.y - this.camY - pt.size / 2, pt.size, pt.size);
    }

    // 4. Dynamic Cave & Crystal Volumetric Lighting Halos
    this.lightingG.clear();
    if (night > 0.08 && avgSurfaceScreenY > 40) {
      this.lightingG.fillStyle(0x020617, night * 0.32);
      this.lightingG.fillRect(0, 54, width, Math.min(height - 54, avgSurfaceScreenY));
    }

    for (const ls of lightSources) {
      const r = ls.radius * ls.pulse;
      this.lightingG.fillStyle(ls.color, 0.075);
      this.lightingG.fillCircle(ls.sx, ls.sy, r);
      this.lightingG.fillStyle(ls.color, 0.11);
      this.lightingG.fillCircle(ls.sx, ls.sy, r * 0.56);
      this.lightingG.fillStyle(0xffffff, 0.08);
      this.lightingG.fillCircle(ls.sx, ls.sy, r * 0.24);
    }
  }

  // =========================================================================
  // REFERENCE-MATCHED PIXEL-ART HUD CHROME (TOP BAR + BOTTOM CONTROLS)
  // =========================================================================

  private renderHUDChrome(): void {
    const g = this.hudG;
    g.clear();
    const { width, height } = this.scale;
    const { tunicColor } = this.getDichopticStyle();

    // --- TOP HEADER BAR ---
    g.fillStyle(0x071022, 0.92);
    g.fillRect(0, 0, width, 56);
    g.lineStyle(1.6, 0x243456, 0.95);
    g.lineBetween(0, 56, width, 56);

    // 1. Miner Avatar Portrait (Top-Left)
    drawMinerAvatarPortrait(g, 34, 28, tunicColor);

    // 2. 3 Pixel Hearts Capsule
    g.fillStyle(0x0b1730, 0.95);
    g.fillRoundedRect(66, 9, 112, 38, 10);
    g.lineStyle(1.8, 0x334b74, 0.95);
    g.strokeRoundedRect(66, 9, 112, 38, 10);
    const hpRatio = this.mode === 'creative' ? 1 : this.player.hp / this.player.maxHp;
    for (let i = 0; i < 3; i++) {
      const seg = Phaser.Math.Clamp(hpRatio * 3 - i, 0, 1);
      drawPixelHeart(g, 88 + i * 33, 29, seg);
    }

    // 3. Pickaxe Icon + Level & XP Progress Bar
    const pxIconX = 212;
    const pxIconY = 28;
    const bladeCol = TOOL_STATS[this.toolTier].color;
    g.lineStyle(3.5, 0x92400e, 1);
    g.lineBetween(pxIconX - 11, pxIconY + 11, pxIconX + 8, pxIconY - 8);
    g.lineStyle(4.5, bladeCol, 1);
    g.lineBetween(pxIconX - 3, pxIconY - 12, pxIconX + 13, pxIconY + 3);
    g.fillStyle(0xffffff, 0.85);
    g.fillRect(pxIconX + 8, pxIconY - 2, 3, 3);

    // XP Bar Track & Golden Fill
    const xpBarX = 254;
    const xpBarY = 33;
    const xpBarW = 112;
    const xpBarH = 11;
    const prevReq = XP_THRESHOLDS[this.pickaxeLevel - 1] ?? 0;
    const nextReq = XP_THRESHOLDS[this.pickaxeLevel] ?? prevReq + 100;
    const xpFill =
      this.pickaxeLevel >= 5
        ? 1
        : Phaser.Math.Clamp((this.xp - prevReq) / Math.max(1, nextReq - prevReq), 0.06, 1);

    g.fillStyle(0x132242, 1);
    g.fillRoundedRect(xpBarX, xpBarY, xpBarW, xpBarH, 5);
    g.fillStyle(0xfacc15, 1);
    g.fillRoundedRect(xpBarX + 1.5, xpBarY + 1.5, (xpBarW - 3) * xpFill, xpBarH - 3, 4);
    g.fillStyle(0xfef9c3, 0.65);
    g.fillRect(xpBarX + 4, xpBarY + 2.5, Math.max(4, (xpBarW - 8) * xpFill), 2.5);
    g.lineStyle(1.4, 0x3b5380, 1);
    g.strokeRoundedRect(xpBarX, xpBarY, xpBarW, xpBarH, 5);

    // 4. Center Top Ore Capsule (Coal, Iron, Gold, Diamond)
    const topCenterX = width * 0.535;
    g.fillStyle(0x0b1730, 0.96);
    g.fillRoundedRect(topCenterX - 172, 10, 340, 36, 14);
    g.lineStyle(1.6, 0x334b74, 0.95);
    g.strokeRoundedRect(topCenterX - 172, 10, 340, 36, 14);

    drawOreHudIcon(g, 'coal', topCenterX - 150, 28);
    drawOreHudIcon(g, 'iron', topCenterX - 66, 28);
    drawOreHudIcon(g, 'gold', topCenterX + 18, 28);
    drawOreHudIcon(g, 'diamond', topCenterX + 102, 28);

    // 5. Top-Right 4 Square Icon Buttons (Chest, Map, Gear, Pause)
    const rightBtnY = 28;
    const rightBtnGap = 50;
    const rightBaseX = width - 32;

    const drawSquareIconFrame = (cx: number, active = false) => {
      g.fillStyle(active ? 0x163158 : 0x11203d, 0.96);
      g.fillRoundedRect(cx - 20, rightBtnY - 20, 40, 40, 9);
      g.lineStyle(2, active ? 0x38bdf8 : 0x4b628c, 1);
      g.strokeRoundedRect(cx - 20, rightBtnY - 20, 40, 40, 9);
    };

    // Chest [C]
    const chestX = rightBaseX - rightBtnGap * 3;
    drawSquareIconFrame(chestX, this.craftModalOpen);
    g.fillStyle(0x9a5526, 1);
    g.fillRoundedRect(chestX - 12, rightBtnY - 10, 24, 20, 3);
    g.fillStyle(0x6b3818, 1);
    g.fillRect(chestX - 12, rightBtnY - 2, 24, 3);
    g.lineStyle(1.5, 0x3f1d0b, 1);
    g.strokeRoundedRect(chestX - 12, rightBtnY - 10, 24, 20, 3);
    g.fillStyle(0xfacc15, 1);
    g.fillRect(chestX - 3, rightBtnY - 3, 6, 7);

    // Map [M]
    const mapX = rightBaseX - rightBtnGap * 2;
    drawSquareIconFrame(mapX, this.minimapOpen);
    g.fillStyle(0xfde68a, 1);
    g.fillRect(mapX - 12, rightBtnY - 10, 8, 20);
    g.fillStyle(0xfef3c7, 1);
    g.fillRect(mapX - 4, rightBtnY - 8, 8, 20);
    g.fillStyle(0xfde68a, 1);
    g.fillRect(mapX + 4, rightBtnY - 10, 8, 20);
    g.fillStyle(0x22c55e, 0.85);
    g.fillRect(mapX - 10, rightBtnY - 6, 5, 7);
    g.fillStyle(0x38bdf8, 0.85);
    g.fillRect(mapX - 2, rightBtnY - 3, 5, 8);
    g.fillStyle(0xef4444, 1);
    g.fillCircle(mapX + 7, rightBtnY + 2, 2.5);

    // Settings Gear ⚙
    const gearX = rightBaseX - rightBtnGap;
    drawSquareIconFrame(gearX, false);
    g.fillStyle(0x94a3b8, 1);
    for (let a = 0; a < 8; a++) {
      const ang = (a * Math.PI) / 4;
      g.fillCircle(gearX + Math.cos(ang) * 9, rightBtnY + Math.sin(ang) * 9, 3);
    }
    g.fillCircle(gearX, rightBtnY, 7.5);
    g.fillStyle(0x11203d, 1);
    g.fillCircle(gearX, rightBtnY, 3.6);

    // Pause ⏸
    drawSquareIconFrame(rightBaseX, this.isPaused);
    g.fillStyle(0xf8fafc, 1);
    g.fillRoundedRect(rightBaseX - 8, rightBtnY - 9, 5.5, 18, 2);
    g.fillRoundedRect(rightBaseX + 2.5, rightBtnY - 9, 5.5, 18, 2);

    // --- BOTTOM LEFT MOVEMENT BUTTONS (◄ and ►) ---
    const moveY = height - 46;
    const leftActive = this.keys.a.isDown || this.keys.left.isDown || this.holdMoveLeft;
    const rightActive = this.keys.d.isDown || this.keys.right.isDown || this.holdMoveRight;

    const drawMoveBtn = (cx: number, dir: -1 | 1, active: boolean) => {
      g.fillStyle(active ? 0x1b3358 : 0x101c34, 0.9);
      g.fillRoundedRect(cx - 28, moveY - 28, 56, 56, 11);
      g.lineStyle(2.2, active ? 0x38bdf8 : 0x4b628c, 0.95);
      g.strokeRoundedRect(cx - 28, moveY - 28, 56, 56, 11);
      g.fillStyle(active ? 0xe0f2fe : 0x94a3b8, 1);
      if (dir < 0) {
        g.fillTriangle(cx - 11, moveY, cx + 9, moveY - 12, cx + 9, moveY + 12);
      } else {
        g.fillTriangle(cx + 11, moveY, cx - 9, moveY - 12, cx - 9, moveY + 12);
      }
    };
    drawMoveBtn(50, -1, leftActive);
    drawMoveBtn(122, 1, rightActive);

    // --- BOTTOM CENTER ORE SUMMARY PILL ---
    const botPillY = height - 34;
    const botCenterX = width * 0.5;
    g.fillStyle(0x091326, 0.92);
    g.fillRoundedRect(botCenterX - 270, botPillY - 20, 540, 40, 12);
    g.lineStyle(1.8, 0x3b4e74, 0.95);
    g.strokeRoundedRect(botCenterX - 270, botPillY - 20, 540, 40, 12);

    drawOreHudIcon(g, 'coal', botCenterX - 242, botPillY);
    drawOreHudIcon(g, 'iron', botCenterX - 110, botPillY);
    drawOreHudIcon(g, 'gold', botCenterX + 20, botPillY);
    drawOreHudIcon(g, 'diamond', botCenterX + 126, botPillY);

    // --- BOTTOM RIGHT ACTION BUTTONS: PICKAXE [E] & TORCH [F] ---
    const actY = height - 58;
    const pickX = width - 126;
    const torchX = width - 52;

    const pickActive = this.activeAction === 'pickaxe';
    const torchActive = this.activeAction === 'torch';

    // Pickaxe Card [E]
    if (pickActive) {
      g.fillStyle(0x38bdf8, 0.22);
      g.fillRoundedRect(pickX - 35, actY - 35, 70, 70, 14);
    }
    g.fillStyle(pickActive ? 0x10274a : 0x0f1c36, 0.95);
    g.fillRoundedRect(pickX - 31, actY - 31, 62, 62, 12);
    g.lineStyle(pickActive ? 3 : 2, pickActive ? 0x38f2ff : 0x4b628c, 1);
    g.strokeRoundedRect(pickX - 31, actY - 31, 62, 62, 12);
    // Detailed Pickaxe Icon inside button
    g.lineStyle(5, 0x92400e, 1);
    g.lineBetween(pickX - 15, actY + 15, pickX + 11, actY - 11);
    g.lineStyle(6.5, bladeCol, 1);
    g.lineBetween(pickX - 5, actY - 17, pickX + 17, actY + 4);
    g.fillStyle(0xffffff, 0.85);
    g.fillRect(pickX + 9, actY - 4, 4, 4);

    // Torch Card [F]
    if (torchActive) {
      g.fillStyle(0xf97316, 0.22);
      g.fillRoundedRect(torchX - 35, actY - 35, 70, 70, 14);
    }
    g.fillStyle(torchActive ? 0x2c1b12 : 0x0f1c36, 0.95);
    g.fillRoundedRect(torchX - 31, actY - 31, 62, 62, 12);
    g.lineStyle(torchActive ? 3 : 2, torchActive ? 0xfbbf24 : 0x4b628c, 1);
    g.strokeRoundedRect(torchX - 31, actY - 31, 62, 62, 12);
    // Glowing Torch Icon inside button
    const fl = Math.sin(this.elapsed * 12) * 1.4;
    g.fillStyle(0xf97316, 0.28);
    g.fillCircle(torchX + 5, actY - 10, 18);
    g.lineStyle(6, 0x854d0e, 1);
    g.lineBetween(torchX - 12, actY + 16, torchX + 4, actY - 4);
    g.fillStyle(0xf97316, 1);
    g.fillCircle(torchX + 5, actY - 10 + fl, 9);
    g.fillStyle(0xfacc15, 1);
    g.fillCircle(torchX + 5, actY - 11 + fl, 6);
    g.fillStyle(0xfef9c3, 1);
    g.fillCircle(torchX + 5, actY - 10 + fl, 3);

    // Dark Keycap Badges [E] and [F]
    for (const kx of [pickX, torchX]) {
      g.fillStyle(0x0b1528, 0.95);
      g.fillRoundedRect(kx - 13, height - 25, 26, 20, 5);
      g.lineStyle(1.4, 0x4b628c, 0.95);
      g.strokeRoundedRect(kx - 13, height - 25, 26, 20, 5);
    }
  }

  private renderMinimap(): void {
    const g = this.minimapG;
    g.clear();
    if (!this.minimapOpen) return;

    const { width } = this.scale;
    const panelW = 216;
    const panelH = 122;
    const px = width - panelW - 14;
    const py = 64;

    g.fillStyle(0x050c1d, 0.92);
    g.fillRoundedRect(px, py, panelW, panelH, 10);
    g.lineStyle(1.8, 0x38bdf8, 0.9);
    g.strokeRoundedRect(px, py, panelW, panelH, 10);

    const cellW = (panelW - 16) / VC_WORLD_COLS;
    const cellH = (panelH - 30) / VC_WORLD_ROWS;
    const ox = px + 8;
    const oy = py + 22;

    for (let r = 0; r < VC_WORLD_ROWS; r++) {
      for (let c = 0; c < VC_WORLD_COLS; c++) {
        const b = this.grid[r][c];
        if (b === 'air') continue;
        let col = 0x334155;
        if (b === 'grass') col = 0x22c55e;
        else if (b === 'dirt') col = 0x854d0e;
        else if (b === 'diamond_ore' || b === 'crystal_cyan') col = 0x22d3ee;
        else if (b === 'gold_ore') col = 0xfacc15;
        else if (b === 'crystal_amethyst') col = 0xd946ef;
        else if (b === 'torch' || b === 'lantern') col = 0xfb923c;
        else if (b === 'ladder') col = 0xd97706;
        g.fillStyle(col, 0.92);
        g.fillRect(ox + c * cellW, oy + r * cellH, Math.ceil(cellW), Math.ceil(cellH));
      }
    }

    // Pulsing Player Dot on Minimap
    const plX = ox + (this.player.x / VC_TILE_SIZE) * cellW;
    const plY = oy + (this.player.y / VC_TILE_SIZE) * cellH;
    g.fillStyle(0xffffff, 1);
    g.fillCircle(plX, plY, 3.2);
    g.lineStyle(1.5, 0xf43f5e, 1);
    g.strokeCircle(plX, plY, 5 + Math.sin(this.elapsed * 7) * 1.5);
  }

  // =========================================================================
  // MODALS: CRAFTING CHEST [C], PAUSE [P], GAME OVER
  // =========================================================================

  private destroyModal(): void {
    if (this.modalLayer) {
      this.modalLayer.destroy(true);
      this.modalLayer = undefined;
    }
  }

  private toggleCraftModal(): void {
    if (this.isPaused || this.isGameOver) return;
    this.craftModalOpen = !this.craftModalOpen;
    this.destroyModal();
    if (this.craftModalOpen) {
      this.renderCraftModal();
    }
  }

  private canCraft(recipe: VoxelCraftRecipe): boolean {
    if (this.mode === 'creative') return true;
    for (const [k, needed] of Object.entries(recipe.cost)) {
      if ((this.inventory[k as VoxelBlockId] ?? 0) < (needed ?? 0)) {
        return false;
      }
    }
    return true;
  }

  private executeCraft(recipe: VoxelCraftRecipe): void {
    if (!this.canCraft(recipe)) {
      SoundSystem.getInstance().playIncorrectClick();
      return;
    }

    if (this.mode === 'survival') {
      for (const [k, needed] of Object.entries(recipe.cost)) {
        this.inventory[k as VoxelBlockId] -= needed ?? 0;
      }
    }

    if (recipe.outputBlock) {
      this.inventory[recipe.outputBlock.id] =
        (this.inventory[recipe.outputBlock.id] ?? 0) + recipe.outputBlock.count;
      this.spawnPopup(
        this.player.x,
        this.player.y - 38,
        `+${recipe.outputBlock.count} ${VOXEL_BLOCKS[recipe.outputBlock.id].shortName}`,
        recipe.accentHex
      );
    }

    if (recipe.outputTool) {
      this.toolTier = recipe.outputTool;
      this.spawnPopup(
        this.player.x,
        this.player.y - 42,
        `⛏️ ¡${TOOL_STATS[recipe.outputTool].name.toUpperCase()}!`,
        '#67e8f9'
      );
    }

    if (recipe.healHp) {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + recipe.healHp);
      this.spawnPopup(this.player.x, this.player.y - 38, `❤️ +${recipe.healHp} HP`, '#4ade80');
    }

    this.score += 50;
    SoundSystem.getInstance().playTargetFound();
    this.refreshHUDCounters();
    this.destroyModal();
    this.renderCraftModal();
  }

  private renderCraftModal(): void {
    const { width, height } = this.scale;
    const c = this.add.container(0, 0).setDepth(30);
    this.modalLayer = c;

    const backdrop = this.add
      .rectangle(width / 2, height / 2, width, height, 0x020617, 0.78)
      .setInteractive();
    const panel = this.add
      .rectangle(width / 2, height / 2, 820, 512, 0x091326, 0.98)
      .setStrokeStyle(2.2, 0xfbbf24);

    const title = this.add
      .text(width / 2, height / 2 - 226, '🧰 COFRE DE CRAFTEO Y EQUIPO MINERO', {
        fontSize: '18px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#fde047',
      })
      .setOrigin(0.5);

    const sub = this.add
      .text(
        width / 2,
        height / 2 - 200,
        `Pico: ${TOOL_STATS[this.toolTier].name} (NV.${this.pickaxeLevel})  •  Carbón: ${this.inventory.coal_ore}  •  Hierro: ${this.inventory.iron_ore}  •  Oro: ${this.inventory.gold_ore}  •  Diamante: ${this.inventory.diamond_ore}`,
        {
          fontSize: '11px',
          fontFamily: 'monospace',
          color: '#cbd5e1',
        }
      )
      .setOrigin(0.5);

    c.add([backdrop, panel, title, sub]);

    VOXEL_CRAFT_RECIPES.forEach((recipe, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const rx = width / 2 - 196 + col * 392;
      const ry = height / 2 - 134 + row * 82;
      const craftable = this.canCraft(recipe);

      const card = this.add
        .rectangle(rx, ry, 372, 70, craftable ? 0x102342 : 0x0b1528, 0.96)
        .setStrokeStyle(1.6, craftable ? recipe.accentColor : 0x334155);

      const nameT = this.add
        .text(rx - 172, ry - 19, recipe.name, {
          fontSize: '12px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: craftable ? recipe.accentHex : '#64748b',
        })
        .setOrigin(0, 0.5);

      const costStr = Object.entries(recipe.cost)
        .map(([k, v]) => `${v} ${VOXEL_BLOCKS[k as VoxelBlockId].shortName}`)
        .join(' + ');

      const costT = this.add
        .text(rx - 172, ry + 1, `Coste: ${costStr}`, {
          fontSize: '10px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: craftable ? '#fde047' : '#94a3b8',
        })
        .setOrigin(0, 0.5);

      const descT = this.add
        .text(rx - 172, ry + 19, recipe.description, {
          fontSize: '9.5px',
          color: '#94a3b8',
        })
        .setOrigin(0, 0.5);

      const btn = this.add
        .rectangle(rx + 128, ry, 92, 34, craftable ? 0x16a34a : 0x1e293b)
        .setStrokeStyle(1.4, craftable ? 0x86efac : 0x475569)
        .setInteractive({ useHandCursor: craftable });

      const btnT = this.add
        .text(rx + 128, ry, craftable ? 'FABRICAR' : 'FALTA', {
          fontSize: '10.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: craftable ? '#ffffff' : '#64748b',
        })
        .setOrigin(0.5);

      btn.on('pointerdown', () => this.executeCraft(recipe));

      c.add([card, nameT, costT, descT, btn, btnT]);
    });

    const closeBtn = this.add
      .rectangle(width / 2, height / 2 + 220, 210, 38, 0x1e293b)
      .setStrokeStyle(1.6, 0x64748b)
      .setInteractive({ useHandCursor: true });
    const closeT = this.add
      .text(width / 2, height / 2 + 220, 'CERRAR COFRE [C]', {
        fontSize: '12px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      })
      .setOrigin(0.5);
    closeBtn.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.toggleCraftModal();
    });
    c.add([closeBtn, closeT]);
  }

  private togglePauseModal(): void {
    if (this.isGameOver) return;
    this.isPaused = !this.isPaused;
    this.destroyModal();
    if (!this.isPaused) return;

    const { width, height } = this.scale;
    const c = this.add.container(0, 0).setDepth(30);
    this.modalLayer = c;

    const bg = this.add
      .rectangle(width / 2, height / 2, width, height, 0x020617, 0.78)
      .setInteractive();
    const card = this.add
      .rectangle(width / 2, height / 2, 430, 316, 0x091326, 0.98)
      .setStrokeStyle(2.2, 0x38bdf8);

    const title = this.add
      .text(width / 2, height / 2 - 110, '⏸ EXPEDICIÓN EN PAUSA', {
        fontSize: '20px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#67e8f9',
      })
      .setOrigin(0.5);

    const stats = this.add
      .text(
        width / 2,
        height / 2 - 66,
        `Nivel Pico: NV.${this.pickaxeLevel}  •  Bloques: ${this.blocksMined}  •  💎 ${this.diamondsFound}`,
        {
          fontSize: '11.5px',
          fontFamily: 'monospace',
          color: '#cbd5e1',
        }
      )
      .setOrigin(0.5);

    c.add([bg, card, title, stats]);

    const addBtn = (y: number, label: string, fill: number, stroke: number, cb: () => void) => {
      const b = this.add
        .rectangle(width / 2, y, 276, 42, fill)
        .setStrokeStyle(1.6, stroke)
        .setInteractive({ useHandCursor: true });
      const t = this.add
        .text(width / 2, y, label, {
          fontSize: '13px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#ffffff',
        })
        .setOrigin(0.5);
      b.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        cb();
      });
      c.add([b, t]);
    };

    addBtn(height / 2 - 8, '▶ REANUDAR EXPEDICIÓN', 0x16a34a, 0x86efac, () => this.togglePauseModal());
    addBtn(height / 2 + 48, '↻ GENERAR NUEVA MINA', 0x0369a1, 0x38bdf8, () => {
      this.persistProgress();
      this.scene.restart();
    });
    addBtn(height / 2 + 104, '← VOLVER AL MENÚ VOXEL', 0x7f1d1d, 0xf87171, () => {
      this.persistProgress();
      this.scene.start('VoxelCraftWelcomeScene');
    });
  }

  private showGameOverModal(): void {
    this.destroyModal();
    const { width, height } = this.scale;
    const c = this.add.container(0, 0).setDepth(32);
    this.modalLayer = c;

    const bg = this.add
      .rectangle(width / 2, height / 2, width, height, 0x020617, 0.82)
      .setInteractive();
    const card = this.add
      .rectangle(width / 2, height / 2, 460, 324, 0x091326, 0.98)
      .setStrokeStyle(2.4, 0xf43f5e);

    const title = this.add
      .text(width / 2, height / 2 - 112, '💥 EXPEDICIÓN FINALIZADA', {
        fontSize: '20px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#fb7185',
      })
      .setOrigin(0.5);

    const rec = loadVoxelCraftRecord();
    const body = this.add
      .text(
        width / 2,
        height / 2 - 42,
        `Puntuación: ${this.score.toLocaleString()} PTS   •   Récord: ${rec.bestScore.toLocaleString()}\nBloques Minados: ${this.blocksMined}   •   Diamantes: ${this.diamondsFound}\nNivel de Pico Alcanzado: NV. ${this.pickaxeLevel}`,
        {
          fontSize: '12px',
          fontFamily: 'monospace',
          color: '#e2e8f0',
          align: 'center',
          lineSpacing: 7,
        }
      )
      .setOrigin(0.5);

    c.add([bg, card, title, body]);

    const retryBtn = this.add
      .rectangle(width / 2, height / 2 + 44, 286, 44, 0x16a34a)
      .setStrokeStyle(1.8, 0x86efac)
      .setInteractive({ useHandCursor: true });
    const retryT = this.add
      .text(width / 2, height / 2 + 44, '⛏️ NUEVA EXPEDICIÓN', {
        fontSize: '13.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    retryBtn.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.scene.restart();
    });

    const menuBtn = this.add
      .rectangle(width / 2, height / 2 + 102, 286, 40, 0x1e293b)
      .setStrokeStyle(1.6, 0x64748b)
      .setInteractive({ useHandCursor: true });
    const menuT = this.add
      .text(width / 2, height / 2 + 102, '← MENÚ VOXEL CRAFT', {
        fontSize: '12.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#e2e8f0',
      })
      .setOrigin(0.5);
    menuBtn.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.scene.start('VoxelCraftWelcomeScene');
    });

    c.add([retryBtn, retryT, menuBtn, menuT]);
  }

  private persistProgress(): void {
    const rec = loadVoxelCraftRecord();
    saveVoxelCraftRecord({
      bestScore: Math.max(rec.bestScore, this.score),
      totalBlocksMined: rec.totalBlocksMined + this.blocksMined,
      totalBlocksPlaced: rec.totalBlocksPlaced + this.blocksPlaced,
      diamondsFound: Math.max(rec.diamondsFound, this.diamondsFound),
      nightsSurvived: Math.max(rec.nightsSurvived, this.dayCount - 1),
    });
  }
}
