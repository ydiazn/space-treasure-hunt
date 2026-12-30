import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SoundSystem } from '../systems/SoundSystem';
import { TutorialModeManager } from '../systems/TutorialModeManager';
import { AchievementManager } from '../systems/AchievementManager';
import { TelemetryService } from '../telemetry/TelemetryService';
import { ParticleFX, triggerImpactJuice } from '../graphics/ParticleFX';
import { SpriteFactory } from '../graphics/SpriteFactory';
import { multiplayerClient } from '../../services/multiplayerClient';
import { deriveSubSeed, mulberry32 } from '../multiplayer/gameRules';
import { clampDeltaSec, DirtyHudTracker, swapRemove } from '../performance/GamePerfUtils';
import { PerformanceManager } from '../performance/PerformanceManager';

interface TrafficCar {
  x: number;
  y: number;
  speed: number;
  textureKey: string;
  type: 'sedan' | 'truck' | 'fuel' | 'nitro' | 'oil';
  active: boolean;
  sprite?: Phaser.GameObjects.Sprite;
  glowGraphic?: Phaser.GameObjects.Graphics;
}

interface RoadsidePillar {
  y: number;
  side: 'left' | 'right';
}

export class RoadFighterScene extends Phaser.Scene {
  private soundSystem!: SoundSystem;
  private telemetry!: TelemetryService;
  private particleFX!: ParticleFX;

  // Level & Game State
  private currentSector = 1;
  private totalSectors = 5;
  private sectorNames = [
    'Sector 1: Malecón de La Habana de Noche',
    'Sector 2: Circuito Costero de Santiago',
    'Sector 3: Valle de Viñales - Los Mogotes',
    'Sector 4: Autopista Costera de Varadero',
    'Sector 5: Calles Coloniales de Trinidad',
  ];

  private sectorShortNames = [
    'S1: Malecón Habana',
    'S2: Costa Santiago',
    'S3: Valle Viñales',
    'S4: Playa Varadero',
    'S5: Trinidad Colonial',
  ];

  private roadX = 300;
  private roadWidth = 500;
  private laneCount = 4;
  private laneWidth = 125;

  private playerCarX = 550;
  private playerCarY = 520;
  private playerVelocityX = 0;
  private playerSpeed = 380;
  private maxSpeed = 560;
  private baseScrollSpeed = 400;
  private scrollSpeed = 400;

  private fuel = 100; // Max 100%
  private nitro = 60; // Max 100%
  private emptyNitroFlashCooldown = 0;
  private distanceTraveled = 0;
  private sectorGoalDistance = 6000;
  private score = 0;
  private crashes = 0;
  private isPaused = false;
  private isGameOver = false;
  private isVictory = false;
  private nitroBoostTracked = false;

  // Traffic / Obstacles
  private traffic: TrafficCar[] = [];
  private spawnTimer = 0;

  // Roadside Pillars & Scenery Objects
  private roadsidePillars: RoadsidePillar[] = [];

  // Visual & Graphics Layers
  private bgGraphics!: Phaser.GameObjects.Graphics;
  private roadGraphics!: Phaser.GameObjects.Graphics;
  private skidGraphics!: Phaser.GameObjects.Graphics;
  private carGlowGraphics!: Phaser.GameObjects.Graphics;
  private headlightGraphics!: Phaser.GameObjects.Graphics;
  
  // Game Objects
  private playerSprite!: Phaser.GameObjects.Sprite;
  private playerOutlineGlow!: Phaser.GameObjects.Graphics;
  private arrowFlame!: Phaser.GameObjects.Graphics;

  // UI Elements (1:1 with Reto Vial Cuba reference image + Nitro section)
  private sectorText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private fuelBarBg!: Phaser.GameObjects.Rectangle;
  private fuelBarFill!: Phaser.GameObjects.Rectangle;
  private fuelText!: Phaser.GameObjects.Text;
  private nitroBoxBg!: Phaser.GameObjects.Rectangle;
  private nitroBarBg!: Phaser.GameObjects.Rectangle;
  private nitroBarFill!: Phaser.GameObjects.Rectangle;
  private nitroText!: Phaser.GameObjects.Text;
  private nitroStatusText!: Phaser.GameObjects.Text;
  private bannerText!: Phaser.GameObjects.Text;

  // Inputs
  private leftKey!: Phaser.Input.Keyboard.Key;
  private rightKey!: Phaser.Input.Keyboard.Key;
  private upKey!: Phaser.Input.Keyboard.Key;
  private spaceKey!: Phaser.Input.Keyboard.Key;
  private keyA?: Phaser.Input.Keyboard.Key;
  private keyD?: Phaser.Input.Keyboard.Key;
  private keyW?: Phaser.Input.Keyboard.Key;
  private currentCarTexture = 'road_player_car';
  private hudDirty = new DirtyHudTracker();

  private isOnlineMatch = false;
  private mpRng: (() => number) | null = null;
  private runStartMs = 0;
  private mpPosAccum = 0;
  private mpTelAccum = 0;
  private mpRelayUnsub?: () => void;
  private remoteCars = new Map<
    string,
    {
      name: string;
      colorHex: string;
      x: number;
      targetX: number;
      totalDist: number;
      targetDist: number;
      labelObj?: Phaser.GameObjects.Text;
    }
  >();

  constructor() {
    super({ key: 'RoadFighterScene' });
  }

  create(): void {
    const { width, height } = this.scale;

    // Ensure all procedural textures exist
    SpriteFactory.generateAllTextures(this);

    this.soundSystem = SoundSystem.getInstance();
    this.telemetry = TelemetryService.getInstance();

    // Reset state
    this.currentSector = 1;
    this.fuel = 100;
    this.nitro = 60;
    this.emptyNitroFlashCooldown = 0;
    this.score = 0;
    this.crashes = 0;
    this.distanceTraveled = 0;
    this.isGameOver = false;
    this.isVictory = false;
    this.isPaused = false;
    this.nitroBoostTracked = false;
    this.playerCarX = width / 2;
    this.playerCarY = 520;
    this.playerVelocityX = 0;

    // Keyboard inputs (cached once to avoid per-frame addKey allocations)
    this.hudDirty.reset();
    this.currentCarTexture = 'road_player_car';
    if (this.input.keyboard) {
      this.leftKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
      this.rightKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
      this.upKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
      this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
      this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
      this.keyW = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    }

    // Graphics layers
    this.bgGraphics = this.add.graphics().setDepth(0);
    this.roadGraphics = this.add.graphics().setDepth(1);
    this.skidGraphics = this.add.graphics().setDepth(2);
    this.carGlowGraphics = this.add.graphics().setDepth(3);
    this.headlightGraphics = this.add.graphics().setDepth(4);

    // Setup Roadside Pillars
    this.roadsidePillars = [];
    for (let y = -50; y < height + 100; y += 90) {
      this.roadsidePillars.push({ y, side: 'left' });
      this.roadsidePillars.push({ y, side: 'right' });
    }

    // Player Glow & Arrow Flame (Matching exact orange arrow exhaust flame in image)
    this.playerOutlineGlow = this.add.graphics().setDepth(5);
    this.arrowFlame = this.add.graphics().setDepth(5);

    this.playerSprite = this.add.sprite(this.playerCarX, this.playerCarY, 'road_player_car');
    this.playerSprite.setDepth(6);
    this.playerSprite.setScale(1.05);

    // Floating Sector Title on road (matching image)
    this.bannerText = this.add.text(width / 2 - 40, 110, this.sectorNames[0], {
      fontSize: '18px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#38bdf8',
    }).setOrigin(0.5).setDepth(20);

    // Particle FX
    this.particleFX = new ParticleFX(this);

    this.isOnlineMatch = multiplayerClient.isInActiveMatch('road_fighter');
    this.runStartMs = Date.now();
    this.mpPosAccum = 0;
    this.mpTelAccum = 0;
    this.remoteCars.clear();

    // UI Layer
    this.createUI(width, height);
    this.loadSector(this.currentSector);

    this.telemetry.logEvent('PLANET_STARTED', {
      game: 'RoadFighter90s',
      contrast: GameConfig.clinical.fellowEyeContrast,
      sector: this.currentSector,
    });

    if (this.isOnlineMatch) {
      this.mpRelayUnsub = multiplayerClient.onActionRelay((relay) => {
        const myId = multiplayerClient.getSnapshot().clientId;
        if (!myId || relay.playerId === myId) return;
        if (relay.kind === 'rf_pos') {
          const p = relay.payload;
          const x = Number(p.x ?? 550);
          const totalDist = Number(p.td ?? 0);
          let r = this.remoteCars.get(relay.playerId);
          if (!r) {
            const labelObj = this.add
              .text(-100, -100, relay.playerName.slice(0, 11), {
                fontSize: '10px',
                fontStyle: 'bold',
                fontFamily: 'monospace',
                color: relay.playerColor || '#fbbf24',
                backgroundColor: '#020617cc',
                padding: { x: 4, y: 2 },
              })
              .setOrigin(0.5)
              .setDepth(14);
            r = {
              name: relay.playerName,
              colorHex: relay.playerColor || '#fbbf24',
              x,
              targetX: x,
              totalDist,
              targetDist: totalDist,
              labelObj,
            };
            this.remoteCars.set(relay.playerId, r);
          } else {
            r.targetX = x;
            r.targetDist = totalDist;
          }
        }
      });
    } else {
      TutorialModeManager.attachFirstLevelOverlay(this, {
        gameId: 'road_fighter',
        isFirstLevel: this.currentSector === 1,
        onPauseChange: (paused) => {
          this.isPaused = paused;
        },
      });
    }

    this.events.once('shutdown', () => {
      this.mpRelayUnsub?.();
      this.mpRelayUnsub = undefined;
      this.remoteCars.forEach((r) => r.labelObj?.destroy());
      this.remoteCars.clear();
    });
  }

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
      return Math.max(0.25, Math.min(1.0, GameConfig.clinical.fellowEyeContrast / 100));
    }
    return 1.0;
  }

  private createUI(width: number, _height: number): void {
    const uiDepth = 50;

    // Top HUD Bar Background (Dark blue glass matching proposal image)
    const topBar = this.add.rectangle(width / 2, 26, width, 52, 0x030712, 0.96).setDepth(uiDepth);
    topBar.setStrokeStyle(1.5, 0x1e293b);

    // Reto Vial Cuba Logo Lockup on Top Left
    const logoGroup = this.add.container(16, 26).setDepth(uiDepth + 1);
    const logoIcon = this.add.text(0, 0, '🎮', { fontSize: '17px' }).setOrigin(0, 0.5);
    const logoText = this.add.text(22, 0, 'Reto Vial Cuba', {
      fontSize: '14px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#ffffff',
    }).setOrigin(0, 0.5);
    const starIcon = this.add.text(136, 0, '⭐', { fontSize: '12px' }).setOrigin(0, 0.5);
    logoGroup.add([logoIcon, logoText, starIcon]);

    // Sector Title Pill Badge
    const sectorBox = this.add.container(278, 26).setDepth(uiDepth + 1);
    const sectorBg = this.add.rectangle(0, 0, 212, 34, 0x0c4a6e, 0.85);
    sectorBg.setStrokeStyle(1.5, 0x38bdf8);
    const locIcon = this.add.text(-94, 0, '📍', { fontSize: '13px' }).setOrigin(0.5);
    this.sectorText = this.add.text(-78, 0, this.sectorShortNames[0], {
      fontSize: '12px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#e0f2fe',
    }).setOrigin(0, 0.5);
    sectorBox.add([sectorBg, locIcon, this.sectorText]);

    // Fuel Gauge Section (Top Center-Left)
    const fuelContainer = this.add.container(width / 2 - 58, 26).setDepth(uiDepth + 1);
    const fuelBoxBg = this.add.rectangle(0, 0, 186, 36, 0x052e16, 0.72);
    fuelBoxBg.setStrokeStyle(1.5, 0x15803d);

    const gasIconBox = this.add.rectangle(-76, 0, 24, 24, 0xd97706, 1);
    gasIconBox.setStrokeStyle(1.5, 0xb45309);
    const gasIconText = this.add.text(-76, 0, '⛽', { fontSize: '13px' }).setOrigin(0.5);

    const gasLabel = this.add.text(-58, -8, 'GASOLINA', {
      fontSize: '9.5px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#86efac',
    }).setOrigin(0, 0.5);

    this.fuelBarBg = this.add.rectangle(-4, 7, 102, 12, 0x064e3b, 1);
    this.fuelBarBg.setStrokeStyle(1.5, 0x047857);

    this.fuelBarFill = this.add.rectangle(-53, 7, 98, 8, 0x22c55e, 1);
    this.fuelBarFill.setOrigin(0, 0.5);

    this.fuelText = this.add.text(53, 7, '100%', {
      fontSize: '12px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#4ade80',
    }).setOrigin(0, 0.5);

    fuelContainer.add([
      fuelBoxBg,
      gasIconBox,
      gasIconText,
      gasLabel,
      this.fuelBarBg,
      this.fuelBarFill,
      this.fuelText,
    ]);

    // Dedicated Nitro Section ("Apartado de Nitro" - Top Center-Right)
    const nitroContainer = this.add.container(width / 2 + 146, 26).setDepth(uiDepth + 1);
    this.nitroBoxBg = this.add.rectangle(0, 0, 208, 36, 0x082f49, 0.85);
    this.nitroBoxBg.setStrokeStyle(1.5, 0x06b6d4);

    const nitroIconBox = this.add.rectangle(-87, 0, 24, 24, 0x0284c7, 1);
    nitroIconBox.setStrokeStyle(1.5, 0x38bdf8);
    const nitroIconText = this.add.text(-87, 0, '⚡', { fontSize: '13px' }).setOrigin(0.5);

    const nitroLabel = this.add.text(-69, -8, 'NITRO', {
      fontSize: '10px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#7dd3fc',
    }).setOrigin(0, 0.5);

    this.nitroStatusText = this.add.text(96, -8, '[ESPACIO]', {
      fontSize: '9.5px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#bae6fd',
    }).setOrigin(1, 0.5);

    this.nitroBarBg = this.add.rectangle(-14, 7, 108, 12, 0x0c4a6e, 1);
    this.nitroBarBg.setStrokeStyle(1.5, 0x0369a1);

    this.nitroBarFill = this.add.rectangle(-66, 7, 104 * (this.nitro / 100), 8, 0x06b6d4, 1);
    this.nitroBarFill.setOrigin(0, 0.5);

    this.nitroText = this.add.text(46, 7, `${Math.floor(this.nitro)}%`, {
      fontSize: '12px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#38bdf8',
    }).setOrigin(0, 0.5);

    nitroContainer.add([
      this.nitroBoxBg,
      nitroIconBox,
      nitroIconText,
      nitroLabel,
      this.nitroStatusText,
      this.nitroBarBg,
      this.nitroBarFill,
      this.nitroText,
    ]);

    // Score Counter Top Right
    const scoreContainer = this.add.container(width - 190, 26).setDepth(uiDepth + 1);
    const scoreStar = this.add.text(-82, 0, '⭐', { fontSize: '14px' }).setOrigin(0, 0.5);
    this.scoreText = this.add.text(-62, 0, 'Puntaje: 0', {
      fontSize: '14px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#facc15',
    }).setOrigin(0, 0.5);
    scoreContainer.add([scoreStar, this.scoreText]);

    // Action Buttons Top-Right (Pause || in dark blue box, Exit X in red box)
    const pauseBg = this.add.rectangle(width - 68, 26, 32, 30, 0x1e3a8a, 1).setDepth(uiDepth + 1).setInteractive({ useHandCursor: true });
    pauseBg.setStrokeStyle(1.5, 0x3b82f6);
    this.add.text(width - 68, 26, '❚❚', { fontSize: '13px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5).setDepth(uiDepth + 2);
    
    pauseBg.on('pointerdown', () => {
      this.isPaused = !this.isPaused;
      this.soundSystem.playButtonClick();
    });

    const exitBg = this.add.rectangle(width - 30, 26, 32, 30, 0xb91c1c, 1).setDepth(uiDepth + 1).setInteractive({ useHandCursor: true });
    exitBg.setStrokeStyle(1.5, 0xef4444);
    this.add.text(width - 30, 26, '✖', { fontSize: '14px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5).setDepth(uiDepth + 2);

    exitBg.on('pointerdown', () => {
      this.soundSystem.playButtonClick();
      this.scene.start('RoadFighterWelcomeScene');
    });

    // Control hints footer bar
    const footerBg = this.add.rectangle(width / 2, 576, width, 32, 0x030712, 0.96).setDepth(uiDepth);
    footerBg.setStrokeStyle(1, 0x1e293b);

    const footerContainer = this.add.container(width / 2, 576).setDepth(uiDepth + 1);

    const textPart1 = this.add.text(-425, 0, '[A][D]', { fontSize: '12px', fontStyle: 'bold', fontFamily: 'monospace', color: '#facc15' }).setOrigin(0, 0.5);
    const textPart2 = this.add.text(-377, 0, 'o', { fontSize: '12px', fontStyle: 'bold', fontFamily: 'monospace', color: '#ffffff' }).setOrigin(0, 0.5);
    const textPart3 = this.add.text(-365, 0, '[←][→]', { fontSize: '12px', fontStyle: 'bold', fontFamily: 'monospace', color: '#facc15' }).setOrigin(0, 0.5);
    const textPart4 = this.add.text(-310, 0, 'Carriles •', { fontSize: '12px', fontStyle: 'bold', fontFamily: 'monospace', color: '#ffffff' }).setOrigin(0, 0.5);
    const textPart5 = this.add.text(-230, 0, '[W]', { fontSize: '12px', fontStyle: 'bold', fontFamily: 'monospace', color: '#facc15' }).setOrigin(0, 0.5);
    const textPart6 = this.add.text(-202, 0, 'Acelerar •', { fontSize: '12px', fontStyle: 'bold', fontFamily: 'monospace', color: '#ffffff' }).setOrigin(0, 0.5);
    const textPart7 = this.add.text(-122, 0, '[ESPACIO]', { fontSize: '12px', fontStyle: 'bold', fontFamily: 'monospace', color: '#38bdf8' }).setOrigin(0, 0.5);
    const textPart8 = this.add.text(-46, 0, '⚡ Activar Nitro • Recoge ⛽ Gas y ⚡ Botella N2O', { fontSize: '12px', fontStyle: 'bold', fontFamily: 'monospace', color: '#ffffff' }).setOrigin(0, 0.5);

    footerContainer.add([textPart1, textPart2, textPart3, textPart4, textPart5, textPart6, textPart7, textPart8]);
  }

  private loadSector(sectorNum: number): void {
    this.currentSector = sectorNum;
    if (this.isOnlineMatch) {
      this.mpRng = mulberry32(deriveSubSeed(multiplayerClient.getRoomSeed(), sectorNum));
    } else {
      this.mpRng = null;
    }
    this.sectorText.setText(this.sectorShortNames[sectorNum - 1].toUpperCase());
    this.bannerText.setText(this.sectorNames[sectorNum - 1]);
    this.distanceTraveled = 0;
    this.fuel = Math.min(100, this.fuel + 35);
    if (sectorNum > 1) {
      this.nitro = Math.min(100, this.nitro + 25);
    }
    this.baseScrollSpeed = 380 + sectorNum * 50;
    this.scrollSpeed = this.baseScrollSpeed;
    
    // Clear existing traffic
    this.traffic.forEach(c => {
      c.sprite?.destroy();
      c.glowGraphic?.destroy();
    });
    this.traffic = [];
  }

  override update(_time: number, delta: number): void {
    if (this.isPaused || this.isGameOver || this.isVictory) return;

    AchievementManager.tickErrorFree('road_fighter', delta);

    const deltaSec = clampDeltaSec(delta, 0.05);

    // Fuel depletion
    const fuelDrainRate = 2.8 + (this.scrollSpeed / 220);
    this.fuel -= fuelDrainRate * deltaSec;
    if (this.fuel <= 0) {
      this.fuel = 0;
      AchievementManager.resetErrorFreeStreak('road_fighter');
      this.handleGameOver('¡TE QUEDASTE SIN COMBUSTIBLE!');
      return;
    }

    // Update Fuel UI Progress Bar (dirty-checked to avoid per-frame WebGL text re-uploads)
    const fuelPct = Math.max(0, Math.floor(this.fuel));
    this.hudDirty.setText('fuel', this.fuelText, `${fuelPct}%`);
    this.fuelBarFill.width = (fuelPct / 100) * 98;
    
    if (fuelPct > 40) {
      this.fuelBarFill.fillColor = 0x22c55e;
      this.hudDirty.setColor('fuel', this.fuelText, '#4ade80');
    } else if (fuelPct > 18) {
      this.fuelBarFill.fillColor = 0xeab308;
      this.hudDirty.setColor('fuel', this.fuelText, '#facc15');
    } else {
      this.fuelBarFill.fillColor = 0xef4444;
      this.hudDirty.setColor('fuel', this.fuelText, '#f87171');
    }

    // Steering Physics & Tilting
    const steerSpeed = 440;
    const minX = this.roadX + 35;
    const maxX = this.roadX + this.roadWidth - 35;

    let targetVelX = 0;
    let desiredTexture = 'road_player_car';

    if (this.leftKey.isDown || this.keyA?.isDown) {
      targetVelX = -steerSpeed;
      desiredTexture = 'road_player_car_left';
    } else if (this.rightKey.isDown || this.keyD?.isDown) {
      targetVelX = steerSpeed;
      desiredTexture = 'road_player_car_right';
    }

    if (desiredTexture !== this.currentCarTexture) {
      this.currentCarTexture = desiredTexture;
      this.playerSprite.setTexture(desiredTexture);
    }

    this.playerVelocityX = Phaser.Math.Linear(this.playerVelocityX, targetVelX, 0.2);
    this.playerCarX += this.playerVelocityX * deltaSec;
    this.playerCarX = Phaser.Math.Clamp(this.playerCarX, minX, maxX);
    this.playerSprite.setPosition(this.playerCarX, this.playerCarY);

    // Speed & Dedicated Nitro Tank Logic
    if (this.emptyNitroFlashCooldown > 0) {
      this.emptyNitroFlashCooldown = Math.max(0, this.emptyNitroFlashCooldown - deltaSec);
    }

    let isNitroActive = false;
    if (this.spaceKey.isDown && this.nitro > 0) {
      isNitroActive = true;
      if (!this.nitroBoostTracked) {
        this.nitroBoostTracked = true;
        AchievementManager.recordStat('road_fighter', 'rf_nitros', 1);
      }
      this.scrollSpeed = this.maxSpeed * 1.4;
      this.nitro = Math.max(0, this.nitro - 22 * deltaSec);
      this.particleFX.emitTrail(this.playerCarX, this.playerCarY + 28, 0x06b6d4, 7);
      this.particleFX.emitNitroSparks(this.playerCarX, this.playerCarY + 30);
      if (Math.random() < 0.25) this.soundSystem.playRoadBoost();
    } else {
      this.nitroBoostTracked = false;
      if (this.spaceKey.isDown && this.nitro <= 0 && this.emptyNitroFlashCooldown <= 0) {
        this.emptyNitroFlashCooldown = 1.2;
        this.showFloatScore(this.playerCarX, this.playerCarY - 36, '¡SIN NITRO! RECOGE ⚡', '#f87171');
      }
      if (this.upKey.isDown || this.keyW?.isDown) {
        this.scrollSpeed = this.maxSpeed;
        this.particleFX.emitTrail(this.playerCarX, this.playerCarY + 26, 0xef4444, 4);
        if (Math.random() < 0.3) this.soundSystem.playRoadEngine();
      } else {
        this.scrollSpeed = Phaser.Math.Linear(this.scrollSpeed, this.baseScrollSpeed, 0.1);
      }
    }

    // Update Nitro UI Compartment (dirty-checked)
    const nitroPct = Math.max(0, Math.floor(this.nitro));
    this.hudDirty.setText('nitro', this.nitroText, `${nitroPct}%`);
    this.nitroBarFill.width = (nitroPct / 100) * 104;

    const nitroBand = isNitroActive ? 3 : nitroPct >= 25 ? 2 : nitroPct > 0 ? 1 : 0;
    this.hudDirty.setNumber('nitroBand', nitroBand, (band) => {
      if (band === 3) {
        this.nitroBarFill.fillColor = 0x7dd3fc;
        this.nitroText.setColor('#fde047');
        this.nitroStatusText.setText('⚡ ¡TURBO!').setColor('#fde047');
        this.nitroBoxBg.setStrokeStyle(2, 0x7dd3fc);
      } else if (band === 2) {
        this.nitroBarFill.fillColor = 0x06b6d4;
        this.nitroText.setColor('#38bdf8');
        this.nitroStatusText.setText('[ESPACIO]').setColor('#bae6fd');
        this.nitroBoxBg.setStrokeStyle(1.5, 0x06b6d4);
      } else if (band === 1) {
        this.nitroBarFill.fillColor = 0x38bdf8;
        this.nitroText.setColor('#93c5fd');
        this.nitroStatusText.setText('BAJO').setColor('#facc15');
        this.nitroBoxBg.setStrokeStyle(1.5, 0x0284c7);
      } else {
        this.nitroBarFill.fillColor = 0x475569;
        this.nitroText.setColor('#94a3b8');
        this.nitroStatusText.setText('VACÍO').setColor('#f87171');
        this.nitroBoxBg.setStrokeStyle(1.5, 0xef4444);
      }
    });

    // Ambient Ocean Spray FX for Malecón & Varadero (scaled by quality profile)
    const sprayChance = 0.35 * PerformanceManager.getProfile().particleScale;
    if ((this.currentSector === 1 || this.currentSector === 4) && Math.random() < sprayChance) {
      this.particleFX.emitWaterSpray(this.roadX - 40, Math.random() * 600);
    }

    // Update Distance & Score (dirty-checked)
    this.distanceTraveled += this.scrollSpeed * deltaSec;
    this.score += Math.floor(this.scrollSpeed * deltaSec * 0.5);
    this.hudDirty.setText('score', this.scoreText, `Puntaje: ${this.score}`);

    if (this.isOnlineMatch) {
      const totalGoal = this.sectorGoalDistance * this.totalSectors;
      const localTotalDist = (this.currentSector - 1) * this.sectorGoalDistance + this.distanceTraveled;
      const pct = Math.min(99, Math.round((localTotalDist / totalGoal) * 100));
      this.mpPosAccum += deltaSec;
      this.mpTelAccum += deltaSec;
      if (this.mpPosAccum >= 0.065) {
        this.mpPosAccum = 0;
        multiplayerClient.sendAction('rf_pos', {
          x: Math.round(this.playerCarX),
          td: Math.round(localTotalDist),
          sp: Math.round(this.scrollSpeed),
          sc: this.currentSector,
        });
      }
      if (this.mpTelAccum >= 0.35) {
        this.mpTelAccum = 0;
        multiplayerClient.sendTelemetry({
          score: this.score,
          progressPct: pct,
          level: this.currentSector,
          hpPct: Math.round(this.fuel),
          statusLabel: `Sector ${this.currentSector}/${this.totalSectors} (${pct}%)`,
        });
      }
      this.remoteCars.forEach((r) => {
        r.x += (r.targetX - r.x) * Math.min(1, deltaSec * 12);
        r.totalDist += (r.targetDist - r.totalDist) * Math.min(1, deltaSec * 12);
      });
    }

    // Sector Goal Check
    if (this.distanceTraveled >= this.sectorGoalDistance) {
      AchievementManager.recordStat('road_fighter', 'rf_sectors', 1);
      if (this.currentSector < this.totalSectors) {
        this.loadSector(this.currentSector + 1);
      } else {
        this.handleSectorVictory();
        return;
      }
    }

    // Roadside Pillars Scrolling
    this.roadsidePillars.forEach(p => {
      p.y += this.scrollSpeed * deltaSec;
      if (p.y > 650) p.y -= 720;
    });

    // Traffic Spawning
    this.spawnTimer += deltaSec * (this.scrollSpeed / 300);
    if (this.spawnTimer > 1.3) {
      this.spawnTimer = 0;
      this.spawnTrafficCar();
    }

    // Update Traffic Cars (zero-allocation forgiving simple box collisions + swapRemove compaction)
    for (let ti = this.traffic.length - 1; ti >= 0; ti--) {
      const car = this.traffic[ti];
      if (!car.active) {
        swapRemove(this.traffic, ti);
        continue;
      }

      car.y += (this.scrollSpeed - car.speed) * deltaSec;

      if (!car.sprite) {
        car.sprite = this.add.sprite(car.x, car.y, car.textureKey).setDepth(10);
        car.glowGraphic = this.add.graphics().setDepth(9);
      } else {
        car.sprite.setPosition(car.x, car.y);
      }

      if (car.y > 720) {
        car.active = false;
        car.sprite?.destroy();
        car.glowGraphic?.destroy();
        swapRemove(this.traffic, ti);
        continue;
      }

      if (car.active) {
        const hitDx = car.type === 'fuel' ? 40 : 28;
        const hitDy = car.type === 'fuel' ? 60 : 48;

        if (Math.abs(this.playerCarX - car.x) < hitDx && Math.abs(this.playerCarY - car.y) < hitDy) {
          car.active = false;
          car.sprite?.destroy();
          car.glowGraphic?.destroy();

          if (car.type === 'fuel') {
            this.fuel = Math.min(100, this.fuel + 30);
            this.score += 500;
            AchievementManager.recordStat('road_fighter', 'rf_fuels', 1);
            this.particleFX.emitBurst(car.x, car.y, 0x22c55e, 18, 280, 'star');
            this.soundSystem.playRoadFuel();
            this.showFloatScore(car.x, car.y, '⛽ +30% COMBUSTIBLE', '#4ade80');

            // Fly fuel droplet particles to top Fuel UI gauge
            for (let i = 0; i < 3; i++) {
              const drop = this.add.sprite(car.x + (Math.random() - 0.5) * 26, car.y, 'road_fuel_drop').setDepth(70);
              this.tweens.add({
                targets: drop,
                x: this.scale.width / 2 - 58,
                y: 26,
                scale: { from: 1.3, to: 0.4 },
                alpha: { from: 1, to: 0.1 },
                duration: 550 + i * 70,
                ease: 'Cubic.easeOut',
                onComplete: () => drop.destroy(),
              });
            }

            // Pulse HUD Fuel Bar on collection
            this.tweens.add({
              targets: [this.fuelBarFill, this.fuelText],
              scaleX: 1.25,
              scaleY: 1.25,
              duration: 150,
              yoyo: true,
            });
          } else if (car.type === 'nitro') {
            this.nitro = Math.min(100, this.nitro + 35);
            this.score += 600;
            this.particleFX.emitBurst(car.x, car.y, 0x06b6d4, 34, 340, 'spark');
            this.soundSystem.playRoadBoost();
            this.showFloatScore(car.x, car.y, '⚡ +35% NITRO', '#38bdf8');

            // Fly nitro energy orbs to top Nitro UI compartment
            for (let i = 0; i < 5; i++) {
              const orb = this.add.sprite(car.x + (Math.random() - 0.5) * 26, car.y, 'road_nitro_orb').setDepth(70);
              this.tweens.add({
                targets: orb,
                x: this.scale.width / 2 + 146,
                y: 26,
                scale: { from: 1.3, to: 0.4 },
                alpha: { from: 1, to: 0.1 },
                duration: 580 + i * 70,
                ease: 'Cubic.easeOut',
                onComplete: () => orb.destroy(),
              });
            }

            // Pulse HUD Nitro Bar on collection
            this.tweens.add({
              targets: [this.nitroBarFill, this.nitroText],
              scaleX: 1.25,
              scaleY: 1.25,
              duration: 150,
              yoyo: true,
            });
          } else if (car.type === 'oil') {
            this.playerCarX += (Math.random() - 0.5) * 140;
            this.particleFX.emitBurst(car.x, car.y, 0x38bdf8, 20, 200, 'spark');
            triggerImpactJuice(this, 0.015, 180);
            this.soundSystem.playRoadCrash();
            this.showFloatScore(car.x, car.y, '¡RESBALÓN! ⚠️');
          } else {
            // Collision
            this.crashes++;
            AchievementManager.resetErrorFreeStreak('road_fighter');
            this.fuel = Math.max(0, this.fuel - 20);
            this.scrollSpeed = 160;
            this.particleFX.emitBurst(car.x, car.y, 0xef4444, 30, 280, 'square');
            triggerImpactJuice(this, 0.028, 260, { r: 239, g: 68, b: 68 });
            this.soundSystem.playRoadCrash();
            this.showFloatScore(car.x, car.y, '💥 -20% GAS');
            if (this.fuel <= 0) {
              this.handleGameOver('¡COLISIÓN FATAL - SIN COMBUSTIBLE!');
            }
          }
        }
      }
    }

    // ParticleFX Update
    this.particleFX.update(deltaSec);

    // Render 1:1 Image Graphics
    this.renderBackdrop();
    this.renderRoad();
    this.renderHeadlightBeams();
    this.renderCarOutlineGlows(isNitroActive);
    this.renderTrafficGlows();
  }

  private renderHeadlightBeams(): void {
    this.headlightGraphics.clear();

    const drawVolumetricHeadlight = (carX: number, carY: number, alphaMultiplier: number) => {
      const hl1X = carX - 12;
      const hl2X = carX + 12;
      const startY = carY - 26;
      const beamLength = 170;
      const beamSpread = 24;

      // Ground Light Pool (Hotspot where light illuminates asphalt)
      this.headlightGraphics.fillStyle(0xfde047, 0.08 * alphaMultiplier);
      this.headlightGraphics.fillEllipse(carX, startY - beamLength * 0.7, 90, 140);
      this.headlightGraphics.fillStyle(0xfffde7, 0.12 * alphaMultiplier);
      this.headlightGraphics.fillEllipse(carX, startY - beamLength * 0.85, 50, 80);

      // Volumetric Cone 1 (Left Headlight)
      this.headlightGraphics.fillStyle(0xfde047, 0.18 * alphaMultiplier);
      this.headlightGraphics.beginPath();
      this.headlightGraphics.moveTo(hl1X, startY);
      this.headlightGraphics.lineTo(hl1X - beamSpread, startY - beamLength);
      this.headlightGraphics.lineTo(hl1X + beamSpread / 2, startY - beamLength);
      this.headlightGraphics.closePath();
      this.headlightGraphics.fill();

      // Volumetric Cone 2 (Right Headlight)
      this.headlightGraphics.fillStyle(0xfde047, 0.18 * alphaMultiplier);
      this.headlightGraphics.beginPath();
      this.headlightGraphics.moveTo(hl2X, startY);
      this.headlightGraphics.lineTo(hl2X - beamSpread / 2, startY - beamLength);
      this.headlightGraphics.lineTo(hl2X + beamSpread, startY - beamLength);
      this.headlightGraphics.closePath();
      this.headlightGraphics.fill();

      // Specular Core Headlight Dots
      this.headlightGraphics.fillStyle(0xffffff, 0.55 * alphaMultiplier);
      this.headlightGraphics.fillCircle(hl1X, startY, 3.5);
      this.headlightGraphics.fillCircle(hl2X, startY, 3.5);
    };

    // Player Car Headlights
    drawVolumetricHeadlight(this.playerCarX, this.playerCarY, this.getChannelAlpha('amblyopic'));

    // Traffic Cars Headlights
    const binocularAlpha = this.getChannelAlpha('binocular');
    this.traffic.forEach((car) => {
      if (!car.active || car.type === 'oil' || car.type === 'fuel' || car.type === 'nitro') return;
      if (car.y > -50 && car.y < 650) {
        drawVolumetricHeadlight(car.x, car.y, binocularAlpha * 0.85);
      }
    });
  }

  private nextRand(): number {
    return this.mpRng ? this.mpRng() : Math.random();
  }

  private spawnTrafficCar(): void {
    const laneIndex = Math.floor(this.nextRand() * this.laneCount);
    const laneCenterX = this.roadX + laneIndex * this.laneWidth + this.laneWidth / 2;

    // Avoid overlapping newly spawned entities in the same lane
    const laneBlockedTop = this.traffic.some(
      (c) => c.active && Math.abs(c.x - laneCenterX) < 30 && c.y < 20
    );
    if (laneBlockedTop) return;

    const typeRand = this.nextRand();

    let type: 'sedan' | 'truck' | 'fuel' | 'nitro' | 'oil' = 'sedan';
    let textureKey = 'road_car_purple';
    let speed = 120 + this.nextRand() * 80;

    if (typeRand < 0.21) {
      type = 'fuel';
      textureKey = 'road_fuel_can';
      speed = 90;
    } else if (typeRand < 0.36) {
      type = 'nitro';
      textureKey = 'road_nitro_tank';
      speed = 95;
    } else if (typeRand < 0.47) {
      type = 'oil';
      textureKey = 'road_oil_slick';
      speed = 0;
    } else if (typeRand < 0.66) {
      type = 'truck';
      textureKey = 'road_truck';
      speed = 170;
    } else if (typeRand < 0.77) {
      type = 'sedan';
      textureKey = 'road_car_purple'; // Featured upper-left purple car from image
      speed = 130;
    } else if (typeRand < 0.88) {
      type = 'sedan';
      textureKey = 'road_car_blue';
      speed = 145;
    } else {
      type = 'sedan';
      const variants = ['road_car_cyan', 'road_car_orange', 'road_car_yellow'];
      textureKey = variants[Math.floor(this.nextRand() * variants.length)];
      speed = 150;
    }

    this.traffic.push({
      x: laneCenterX,
      y: -80,
      speed,
      textureKey,
      type,
      active: true,
    });
  }

  private renderBackdrop(): void {
    this.bgGraphics.clear();
    const { width, height } = this.scale;
    const sideAlpha = this.getChannelAlpha('fellow');
    const timeSec = this.time.now / 1000;

    // Render Sector-Specific Cuban Environments
    if (this.currentSector === 1) {
      // --- SECTOR 1: MALECÓN DE LA HABANA DE NOCHE (EL MAR Y LA HABANA) ---
      // Deep ocean water base on left (0 to roadX - 45)
      this.bgGraphics.fillStyle(0x03045e, sideAlpha);
      this.bgGraphics.fillRect(0, 0, this.roadX - 45, height);

      // Mid-depth ocean turquoise swell
      this.bgGraphics.fillStyle(0x0077b6, sideAlpha * 0.85);
      this.bgGraphics.fillRect(40, 0, this.roadX - 85, height);

      // Multi-Layered Animated Ocean Waves (El Mar) with Specular City Light Reflections
      const waveScroll = (this.distanceTraveled * 1.6) % 80;
      for (let y = -80 + waveScroll; y < height + 80; y += 32) {
        const waveSway = Math.sin(timeSec * 3 + y * 0.05) * 12;
        // Deep Wave Arc
        this.bgGraphics.fillStyle(0x0096c7, sideAlpha * 0.7);
        this.bgGraphics.fillEllipse(80 + waveSway, y, 110, 22);

        // Specular Light Sheen on Wave Crest (Reflecting Malecón Streetlamps)
        this.bgGraphics.fillStyle(0x90e0ef, sideAlpha * 0.6);
        this.bgGraphics.fillEllipse(120 + waveSway, y + 6, 75, 12);

        // White-Water Foam Breakers crashing against Seawall
        this.bgGraphics.fillStyle(0xe0f2fe, sideAlpha * 0.85);
        this.bgGraphics.fillEllipse(this.roadX - 58, y + 10, 26, 14);
      }

      // Rocky Granite Seawall Promenade (Muro del Malecón)
      this.bgGraphics.fillStyle(0x1e293b, sideAlpha);
      this.bgGraphics.fillRect(this.roadX - 45, 0, 20, height);

      this.bgGraphics.lineStyle(2, 0x475569, sideAlpha);
      for (let y = 0; y < height; y += 36) {
        this.bgGraphics.lineBetween(this.roadX - 45, y, this.roadX - 25, y);
        // Wet Splash Highlight on Seawall Top
        this.bgGraphics.fillStyle(0x38bdf8, sideAlpha * 0.5);
        this.bgGraphics.fillRect(this.roadX - 45, y + 2, 4, 16);
      }

      // Right Side: Colonial Havana Facades & Royal Palms on Sidewalk
      this.bgGraphics.fillStyle(0x0f172a, sideAlpha);
      this.bgGraphics.fillRect(this.roadX + this.roadWidth + 25, 0, width - (this.roadX + this.roadWidth + 25), height);

      // Colonial Facades & Flags
      const facadeYOffset = (this.distanceTraveled * 1.2) % 180;
      for (let y = -180 + facadeYOffset; y < height + 180; y += 180) {
        const rx = this.roadX + this.roadWidth + 35;
        this.bgGraphics.fillStyle(0x1e293b, sideAlpha);
        this.bgGraphics.fillRect(rx, y, 220, 140);
        this.bgGraphics.lineStyle(2, 0x38bdf8, sideAlpha * 0.7);
        this.bgGraphics.strokeRect(rx, y, 220, 140);

        // Arched Windows with warm light
        this.bgGraphics.fillStyle(0xfde047, sideAlpha * 0.85);
        this.bgGraphics.fillRect(rx + 20, y + 25, 30, 45);
        this.bgGraphics.fillRect(rx + 75, y + 25, 30, 45);

        // Cuban Flag Banner
        this.bgGraphics.fillStyle(0x0284c7, sideAlpha);
        this.bgGraphics.fillRect(rx + 130, y + 20, 50, 6);
        this.bgGraphics.fillRect(rx + 130, y + 32, 50, 6);
        this.bgGraphics.fillRect(rx + 130, y + 44, 50, 6);
        this.bgGraphics.fillStyle(0xffffff, sideAlpha);
        this.bgGraphics.fillRect(rx + 130, y + 26, 50, 6);
        this.bgGraphics.fillRect(rx + 130, y + 38, 50, 6);
        this.bgGraphics.fillStyle(0xef4444, sideAlpha);
        this.bgGraphics.beginPath();
        this.bgGraphics.moveTo(rx + 130, y + 20);
        this.bgGraphics.lineTo(rx + 152, y + 35);
        this.bgGraphics.lineTo(rx + 130, y + 50);
        this.bgGraphics.closePath();
        this.bgGraphics.fill();
      }

    } else if (this.currentSector === 2) {
      // --- SECTOR 2: SANTIAGO DE CUBA (URBAN NIGHT) ---
      this.bgGraphics.fillStyle(0x090d16, sideAlpha);
      this.bgGraphics.fillRect(0, 0, width, height);

      // Urban Grid Lines & Santiago Colonial Balconies on both sides
      const bldgYOffset = (this.distanceTraveled * 1.5) % 150;
      for (let y = -150 + bldgYOffset; y < height + 150; y += 150) {
        // Left Urban Buildings
        this.bgGraphics.fillStyle(0x1e1b4b, sideAlpha);
        this.bgGraphics.fillRect(20, y, 230, 110);
        this.bgGraphics.lineStyle(1.5, 0x818cf8, sideAlpha * 0.6);
        this.bgGraphics.strokeRect(20, y, 230, 110);

        // Right Urban Buildings
        this.bgGraphics.fillStyle(0x311b92, sideAlpha);
        this.bgGraphics.fillRect(this.roadX + this.roadWidth + 30, y + 40, 230, 110);
        this.bgGraphics.lineStyle(1.5, 0xc084fc, sideAlpha * 0.6);
        this.bgGraphics.strokeRect(this.roadX + this.roadWidth + 30, y + 40, 230, 110);
      }

    } else if (this.currentSector === 3) {
      // --- SECTOR 3: VALLE DE VIÑALES (MOGOTES Y PALMAS REALES DETALLADAS) ---
      this.bgGraphics.fillStyle(0x052e16, sideAlpha); // Deep lush green countryside base
      this.bgGraphics.fillRect(0, 0, width, height);

      // Mogote Limestone Hills Silhouette in Background
      const mogoteOffset = (this.distanceTraveled * 0.8) % 300;
      this.bgGraphics.fillStyle(0x14532d, sideAlpha * 0.85);
      for (let y = -300 + mogoteOffset; y < height + 300; y += 260) {
        this.bgGraphics.fillEllipse(80, y, 170, 190);
        this.bgGraphics.fillEllipse(width - 80, y + 100, 180, 200);
      }

      // Multi-Layered Royal Palm Groves (Palmas Reales Cubanas con frondas y frutos)
      const palmScroll = (this.distanceTraveled * 2.0) % 110;
      for (let y = -110 + palmScroll; y < height + 110; y += 110) {
        const leftX = this.roadX - 60;
        const rightX = this.roadX + this.roadWidth + 60;

        // Shadow under Palm Canopy
        this.bgGraphics.fillStyle(0x022c22, sideAlpha * 0.6);
        this.bgGraphics.fillEllipse(leftX, y + 10, 52, 28);
        this.bgGraphics.fillEllipse(rightX, y + 50, 52, 28);

        // Palm Crown Canopy Layer 1 (Dark Jungle Green)
        this.bgGraphics.fillStyle(0x14532d, sideAlpha);
        this.bgGraphics.fillCircle(leftX, y, 32);
        this.bgGraphics.fillCircle(rightX, y + 40, 32);

        // Palm Crown Canopy Layer 2 (Vivid Emerald)
        this.bgGraphics.fillStyle(0x16a34a, sideAlpha);
        this.bgGraphics.fillCircle(leftX, y, 22);
        this.bgGraphics.fillCircle(rightX, y + 40, 22);

        // Bright Palm Heart Core
        this.bgGraphics.fillStyle(0x86efac, sideAlpha);
        this.bgGraphics.fillCircle(leftX, y, 8);
        this.bgGraphics.fillCircle(rightX, y + 40, 8);
      }

    } else if (this.currentSector === 4) {
      // --- SECTOR 4: COSTA DE VARADERO (EL MAR TURQUESA Y PLAYA DE PALMERAS) ---
      // Shallow Crystal Turquoise Ocean Water (El Mar de Varadero)
      this.bgGraphics.fillStyle(0x0891b2, sideAlpha);
      this.bgGraphics.fillRect(0, 0, this.roadX - 45, height);

      // Deep Water Gradient Zone
      this.bgGraphics.fillStyle(0x0284c7, sideAlpha * 0.8);
      this.bgGraphics.fillRect(0, 0, 80, height);

      // Varadero Animated Shore Waves & White Foam Tide Lines
      const oceanScroll = (this.distanceTraveled * 1.8) % 70;
      for (let y = -70 + oceanScroll; y < height + 70; y += 35) {
        const tideSway = Math.sin(timeSec * 2.5 + y * 0.08) * 8;

        // Turquoise Wave Swell
        this.bgGraphics.fillStyle(0x22d3ee, sideAlpha * 0.65);
        this.bgGraphics.fillEllipse(110 + tideSway, y, 90, 18);

        // Shoreline Tide Foam Line
        this.bgGraphics.fillStyle(0xffffff, sideAlpha * 0.75);
        this.bgGraphics.fillEllipse(this.roadX - 52 + tideSway * 0.4, y + 8, 38, 8);
      }

      // Soft Golden Sand Beach Strip
      this.bgGraphics.fillStyle(0xfef08a, sideAlpha * 0.85);
      this.bgGraphics.fillRect(this.roadX - 45, 0, 20, height);

      // Right Side: Beach Palm Groves (Árboles y Palmeras de la Costa)
      this.bgGraphics.fillStyle(0x0f172a, sideAlpha);
      this.bgGraphics.fillRect(this.roadX + this.roadWidth + 25, 0, width - (this.roadX + this.roadWidth + 25), height);

      const varaderoOffset = (this.distanceTraveled * 2.2) % 100;
      for (let y = -100 + varaderoOffset; y < height + 100; y += 100) {
        const rx = this.roadX + this.roadWidth + 60;
        this.bgGraphics.fillStyle(0x15803d, sideAlpha);
        this.bgGraphics.fillCircle(rx, y, 34);
        this.bgGraphics.fillStyle(0x4ade80, sideAlpha);
        this.bgGraphics.fillCircle(rx, y, 20);
        this.bgGraphics.fillStyle(0xfef08a, sideAlpha * 0.9);
        this.bgGraphics.fillCircle(rx, y, 6);
      }

    } else {
      // --- SECTOR 5: TRINIDAD COLONIAL (COBBLESTONE HISTORIC) ---
      this.bgGraphics.fillStyle(0x292524, sideAlpha); // Warm terracotta base
      this.bgGraphics.fillRect(0, 0, width, height);

      // Cobblestone shoulder tiles
      const cobbleOffset = (this.distanceTraveled * 1.8) % 40;
      this.bgGraphics.lineStyle(1, 0x78716c, sideAlpha * 0.5);
      for (let y = -40 + cobbleOffset; y < height; y += 20) {
        this.bgGraphics.lineBetween(0, y, this.roadX - 25, y);
        this.bgGraphics.lineBetween(this.roadX + this.roadWidth + 25, y, width, y);
      }
    }
  }

  private renderRoad(): void {
    this.roadGraphics.clear();
    const { height } = this.scale;
    const roadAlpha = this.getChannelAlpha('fellow');

    // Main Asphalt Road Surface (Dark Blue Asphalt - matching reference image)
    this.roadGraphics.fillStyle(0x040914, roadAlpha);
    this.roadGraphics.fillRect(this.roadX, 0, this.roadWidth, height);

    // Wet Asphalt Specular Reflections (Purple & Cyan Ambient Light Pools matching reference image!)
    const neonReflectOffset = (this.distanceTraveled * 1.5) % 240;
    this.roadGraphics.fillStyle(0xa855f7, roadAlpha * 0.18); // Soft Purple Sheen
    this.roadGraphics.fillEllipse(this.roadX + 160, -240 + neonReflectOffset, 220, 140);
    this.roadGraphics.fillEllipse(this.roadX + 160, 240 + neonReflectOffset, 220, 140);

    this.roadGraphics.fillStyle(0x06b6d4, roadAlpha * 0.18); // Soft Cyan Sheen
    this.roadGraphics.fillEllipse(this.roadX + 340, -100 + neonReflectOffset, 200, 160);
    this.roadGraphics.fillEllipse(this.roadX + 340, 380 + neonReflectOffset, 200, 160);

    // Ambient Asphalt Speed Lines & Micro Texture Grid
    const speedLineOffset = (this.distanceTraveled * 3.5) % 120;
    this.roadGraphics.lineStyle(1, 0x0f172a, roadAlpha * 0.6);
    for (let y = -120 + speedLineOffset; y < height; y += 60) {
      this.roadGraphics.lineBetween(this.roadX, y, this.roadX + this.roadWidth, y);
    }

    // Illuminated Neon Barrier Segments (Left Curb - Magenta / Red - 1:1 match to reference image!)
    const leftCurbColor = this.getChannelColor('amblyopic', 0xf43f5e);
    this.roadGraphics.fillStyle(leftCurbColor, 0.95);
    this.roadGraphics.fillRect(this.roadX - 18, 0, 18, height);
    this.roadGraphics.lineStyle(2, 0xffffff, 0.9);
    this.roadGraphics.strokeRect(this.roadX - 18, 0, 18, height);

    // Illuminated Cyan Light Bars on Left Barrier (Matching neon segment capsules in image)
    const barrierOffset = (this.distanceTraveled * 2.5) % 70;
    this.roadGraphics.fillStyle(0x38bdf8, 1);
    for (let y = -70 + barrierOffset; y < height; y += 70) {
      this.roadGraphics.fillRoundedRect(this.roadX - 15, y, 12, 38, 4);
    }

    // Roadside Cyber Streetlamps / Pillars (Left & Right)
    this.roadsidePillars.forEach(p => {
      const px = p.side === 'left' ? this.roadX - 32 : this.roadX + this.roadWidth + 14;
      // Streetlamp Post
      this.roadGraphics.fillStyle(0x0284c7, roadAlpha * 0.85);
      this.roadGraphics.fillRect(px, p.y, 14, 42);
      this.roadGraphics.lineStyle(1.5, 0x38bdf8, roadAlpha);
      this.roadGraphics.strokeRect(px, p.y, 14, 42);
      // Warm Yellow Glowing Lamp Bulb
      this.roadGraphics.fillStyle(0xfde047, roadAlpha * 0.95);
      this.roadGraphics.fillCircle(px + 7, p.y + 10, 6);
    });

    // Illuminated Neon Barrier Segments (Right Curb - Cyan / Blue - 1:1 match to reference image!)
    const rightCurbColor = this.getChannelColor('fellow', 0x06b6d4);
    this.roadGraphics.fillStyle(rightCurbColor, roadAlpha);
    this.roadGraphics.fillRect(this.roadX + this.roadWidth, 0, 18, height);
    this.roadGraphics.lineStyle(2, 0xffffff, roadAlpha * 0.9);
    this.roadGraphics.strokeRect(this.roadX + this.roadWidth, 0, 18, height);

    // Illuminated Cyan Light Bars on Right Barrier (Matching reference image!)
    this.roadGraphics.fillStyle(0x38bdf8, roadAlpha);
    for (let y = -70 + barrierOffset; y < height; y += 70) {
      this.roadGraphics.fillRoundedRect(this.roadX + this.roadWidth + 3, y, 12, 38, 4);
    }

    // Bold White Dashed Lane Dividers (exact match to 4-lane layout in image)
    this.roadGraphics.lineStyle(4, 0xffffff, roadAlpha * 0.95);
    const dashLength = 45;
    const gapLength = 35;
    const totalCycle = dashLength + gapLength;
    const dashOffset = (this.distanceTraveled * 2.0) % totalCycle;

    for (let lane = 1; lane < this.laneCount; lane++) {
      const lx = this.roadX + lane * this.laneWidth;
      for (let y = -totalCycle + dashOffset; y < height; y += totalCycle) {
        this.roadGraphics.lineBetween(lx, y, lx, y + dashLength);
      }
    }
  }

  private renderCarOutlineGlows(isNitroActive: boolean): void {
    this.playerOutlineGlow.clear();
    this.arrowFlame.clear();
    this.skidGraphics.clear();

    const isAmblyopicLeft = GameConfig.clinical.amblyopicEye === 'LEFT';
    const playerColor = isAmblyopicLeft ? 0xf43f5e : 0x06b6d4;
    const playerAlpha = this.getChannelAlpha('amblyopic');

    // Car Asphalt Ground Shadow
    this.playerOutlineGlow.fillStyle(0x000000, 0.45);
    this.playerOutlineGlow.fillEllipse(this.playerCarX + 4, this.playerCarY + 22, 44, 22);

    // Dynamic Tire Steering Skid Marks when changing lanes
    if (Math.abs(this.playerVelocityX) > 100) {
      this.skidGraphics.fillStyle(0x38bdf8, 0.4);
      this.skidGraphics.fillRect(this.playerCarX - 18, this.playerCarY + 24, 6, 20);
      this.skidGraphics.fillRect(this.playerCarX + 12, this.playerCarY + 24, 6, 20);
    }

    // Player Car Glowing Border Outline (Cyan boost aura when Nitro is active)
    const outlineColor = isNitroActive ? 0x06b6d4 : 0xef4444;
    this.playerOutlineGlow.fillStyle(outlineColor, playerAlpha * (isNitroActive ? 0.28 : 0.2));
    this.playerOutlineGlow.fillRoundedRect(this.playerCarX - 27, this.playerCarY - 39, 54, 78, 14);

    this.playerOutlineGlow.lineStyle(2.5, outlineColor, 0.88);
    this.playerOutlineGlow.strokeRoundedRect(this.playerCarX - 27, this.playerCarY - 39, 54, 78, 14);

    // Exhaust Flame (Electric Cyan Supersonic Jet on Nitro, Orange/Yellow on normal)
    const flameSize = isNitroActive ? 38 : 22;
    const outerFlameColor = isNitroActive ? 0x06b6d4 : 0xf97316;
    const innerFlameColor = isNitroActive ? 0xe0f2fe : 0xfde047;

    this.arrowFlame.fillStyle(outerFlameColor, 0.95);
    this.arrowFlame.beginPath();
    this.arrowFlame.moveTo(this.playerCarX, this.playerCarY + 32 + flameSize);
    this.arrowFlame.lineTo(this.playerCarX - 14, this.playerCarY + 34);
    this.arrowFlame.lineTo(this.playerCarX - 6, this.playerCarY + 34);
    this.arrowFlame.lineTo(this.playerCarX - 6, this.playerCarY + 30);
    this.arrowFlame.lineTo(this.playerCarX + 6, this.playerCarY + 30);
    this.arrowFlame.lineTo(this.playerCarX + 6, this.playerCarY + 34);
    this.arrowFlame.lineTo(this.playerCarX + 14, this.playerCarY + 34);
    this.arrowFlame.closePath();
    this.arrowFlame.fill();

    // Inner core flame
    this.arrowFlame.fillStyle(innerFlameColor, 1);
    this.arrowFlame.beginPath();
    this.arrowFlame.moveTo(this.playerCarX, this.playerCarY + 32 + flameSize * 0.72);
    this.arrowFlame.lineTo(this.playerCarX - 8, this.playerCarY + 34);
    this.arrowFlame.lineTo(this.playerCarX + 8, this.playerCarY + 34);
    this.arrowFlame.closePath();
    this.arrowFlame.fill();
  }

  private renderTrafficGlows(): void {
    const trafficAlpha = this.getChannelAlpha('binocular');
    const timeSec = this.time.now / 1000;

    this.traffic.forEach(car => {
      if (!car.active || !car.glowGraphic) return;

      car.glowGraphic.clear();

      // Traffic Ground Shadow
      car.glowGraphic.fillStyle(0x000000, 0.45);
      car.glowGraphic.fillEllipse(car.x + 3, car.y + 22, 44, 20);

      if (car.type === 'fuel') {
        // Animated Pulsing Emerald Fuel Aura Ring
        const pulse = 26 + Math.sin(timeSec * 8 + car.x) * 4;
        car.glowGraphic.fillStyle(0x22c55e, 0.4);
        car.glowGraphic.fillCircle(car.x, car.y, pulse);
        car.glowGraphic.lineStyle(2.5, 0x86efac, 0.95);
        car.glowGraphic.strokeCircle(car.x, car.y, pulse);

        // Inner glowing core
        car.glowGraphic.fillStyle(0xfef08a, 0.7);
        car.glowGraphic.fillCircle(car.x, car.y, 6);
      } else if (car.type === 'nitro') {
        // Animated Pulsing Electric-Cyan Nitro Plasma Ring
        const pulse = 27 + Math.sin(timeSec * 10 + car.x) * 4.5;
        car.glowGraphic.fillStyle(0x06b6d4, 0.38);
        car.glowGraphic.fillCircle(car.x, car.y, pulse);
        car.glowGraphic.lineStyle(2.5, 0x7dd3fc, 0.95);
        car.glowGraphic.strokeCircle(car.x, car.y, pulse);

        // Electric outer orbit dot
        const orbitAngle = timeSec * 6;
        car.glowGraphic.fillStyle(0xffffff, 0.9);
        car.glowGraphic.fillCircle(
          car.x + Math.cos(orbitAngle) * (pulse - 3),
          car.y + Math.sin(orbitAngle) * (pulse - 3),
          3.5
        );
      } else if (car.type === 'oil') {
        car.glowGraphic.fillStyle(0x38bdf8, 0.35);
        car.glowGraphic.fillEllipse(car.x, car.y, 50, 30);
      } else {
        // Vehicle-specific glowing neon halo
        let glowColor = 0x38bdf8;
        if (car.textureKey === 'road_car_purple') glowColor = 0xc084fc;
        else if (car.textureKey === 'road_car_cyan') glowColor = 0x22d3ee;
        else if (car.textureKey === 'road_car_orange') glowColor = 0xfb923c;
        else if (car.textureKey === 'road_car_yellow') glowColor = 0xfacc15;
        else if (car.textureKey === 'road_truck') glowColor = 0x818cf8;

        const bw = car.textureKey === 'road_truck' ? 28 : 25;
        const bh = car.textureKey === 'road_truck' ? 48 : 36;

        car.glowGraphic.fillStyle(glowColor, trafficAlpha * 0.18);
        car.glowGraphic.fillRoundedRect(car.x - bw, car.y - bh, bw * 2, bh * 2, 12);
        car.glowGraphic.lineStyle(2, glowColor, trafficAlpha * 0.8);
        car.glowGraphic.strokeRoundedRect(car.x - bw, car.y - bh, bw * 2, bh * 2, 12);
      }
    });

    if (this.isOnlineMatch && this.remoteCars.size > 0) {
      const localTotalDist = (this.currentSector - 1) * this.sectorGoalDistance + this.distanceTraveled;
      this.remoteCars.forEach((r) => {
        const sy = this.playerCarY - (r.totalDist - localTotalDist) * 0.45;
        if (sy < -80 || sy > 700) {
          r.labelObj?.setVisible(false);
          return;
        }
        const col = Number.parseInt(r.colorHex.replace('#', ''), 16) || 0xfbbf24;
        this.headlightGraphics.fillStyle(col, 0.35);
        this.headlightGraphics.fillRoundedRect(r.x - 19, sy - 31, 38, 62, 10);
        this.headlightGraphics.fillStyle(col, 0.9);
        this.headlightGraphics.fillRoundedRect(r.x - 15, sy - 27, 30, 54, 7);
        this.headlightGraphics.lineStyle(2, 0xffffff, 0.92);
        this.headlightGraphics.strokeRoundedRect(r.x - 15, sy - 27, 30, 54, 7);
        this.headlightGraphics.fillStyle(0x0f172a, 0.9);
        this.headlightGraphics.fillRoundedRect(r.x - 10, sy - 14, 20, 14, 3);
        r.labelObj?.setVisible(true).setPosition(r.x, sy - 39);
      });
    }
  }

  private showFloatScore(x: number, y: number, text: string, color = '#facc15'): void {
    const floatText = this.add.text(x, y, text, {
      fontSize: '15px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color,
      stroke: '#030712',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(60);

    this.tweens.add({
      targets: floatText,
      y: y - 40,
      scale: { from: 1.3, to: 1.0 },
      alpha: { from: 1, to: 0 },
      duration: 900,
      onComplete: () => floatText.destroy(),
    });
  }

  private handleGameOver(reason: string): void {
    this.isGameOver = true;
    this.soundSystem.playRoadCrash();

    this.telemetry.logEvent('PLANET_COMPLETED', {
      game: 'RoadFighter90s',
      sector: this.currentSector,
      score: this.score,
      status: 'game_over',
    });

    if (this.isOnlineMatch) {
      const totalGoal = this.sectorGoalDistance * this.totalSectors;
      const localTotalDist = (this.currentSector - 1) * this.sectorGoalDistance + this.distanceTraveled;
      const pct = Math.min(99, Math.round((localTotalDist / totalGoal) * 100));
      multiplayerClient.finishRun({
        score: this.score,
        progressPct: pct,
        level: this.currentSector,
        hpPct: 0,
        eliminated: true,
        statusLabel: reason,
      });
    }

    const { width, height } = this.scale;
    this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.85).setDepth(100);

    const dialog = this.add.container(width / 2, height / 2).setDepth(101);
    const box = this.add.rectangle(0, 0, 440, 240, 0x0f172a, 1);
    box.setStrokeStyle(2, 0xef4444);

    const title = this.add.text(0, -75, 'FIN DE LA CARRERA', {
      fontSize: '20px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#ef4444',
    }).setOrigin(0.5);

    const desc = this.add.text(
      0,
      -15,
      `${reason}\n\nPuntaje Final: ${this.score}\nSectores Superados: ${this.currentSector - 1} / ${this.totalSectors}`,
      {
        fontSize: '13px',
        color: '#cbd5e1',
        align: 'center',
        lineSpacing: 6,
      }
    ).setOrigin(0.5);

    const retryBtn = this.add.rectangle(0, 65, 220, 42, 0x0284c7, 1);
    retryBtn.setInteractive({ useHandCursor: true });
    const retryText = this.add.text(0, 65, 'REINTENTAR CARRERA 🔄', {
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);

    dialog.add([box, title, desc, retryBtn, retryText]);

    retryBtn.on('pointerdown', () => {
      this.soundSystem.playButtonClick();
      this.scene.restart();
    });
  }

  private handleSectorVictory(): void {
    this.isVictory = true;
    this.soundSystem.playRoadWin();

    this.telemetry.logEvent('PLANET_COMPLETED', {
      game: 'RoadFighter90s',
      sector: this.currentSector,
      score: this.score,
      status: 'victory',
    });

    if (this.isOnlineMatch) {
      const finishTimeMs = Date.now() - this.runStartMs;
      multiplayerClient.finishRun({
        score: this.score + 1000,
        progressPct: 100,
        finishTimeMs,
        level: this.totalSectors,
        hpPct: Math.round(this.fuel),
        statusLabel: `¡Meta! (${(finishTimeMs / 1000).toFixed(2)}s)`,
      });
    }

    const { width, height } = this.scale;
    this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.85).setDepth(100);

    const dialog = this.add.container(width / 2, height / 2).setDepth(101);
    const box = this.add.rectangle(0, 0, 460, 250, 0x0f172a, 1);
    box.setStrokeStyle(2, 0x38bdf8);

    const title = this.add.text(0, -75, '¡CAMPEÓN DE LA CIBER-AUTOPISTA!', {
      fontSize: '19px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#38bdf8',
    }).setOrigin(0.5);

    const desc = this.add.text(
      0,
      -15,
      `¡Has completado todos los sectores de Road Fighter 90s!\n\nPuntaje Total: ${this.score}\nCombustible: ${Math.floor(this.fuel)}%  •  Nitro: ${Math.floor(this.nitro)}%`,
      {
        fontSize: '13px',
        color: '#cbd5e1',
        align: 'center',
        lineSpacing: 6,
      }
    ).setOrigin(0.5);

    const finishBtn = this.add.rectangle(0, 70, 240, 42, 0x0284c7, 1);
    finishBtn.setInteractive({ useHandCursor: true });
    const finishText = this.add.text(0, 70, 'VER RESUMEN CLÍNICO 🏆', {
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);

    dialog.add([box, title, desc, finishBtn, finishText]);

    finishBtn.on('pointerdown', () => {
      this.soundSystem.playButtonClick();
      this.scene.start('SessionCompleteScene');
    });
  }
}
