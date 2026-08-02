import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SessionManager } from '../models/DataModel';
import { DichopticRenderer } from '../rendering/DichopticRenderer';
import { CompositorViewMode } from '../rendering/AnaglyphCompositor';
import { PlayerEntity } from '../entities/PlayerEntity';
import { NPCEntity, NPCDialogue } from '../entities/NPCEntity';
import { InteractiveObject, InteractiveObjectType } from '../entities/InteractiveObject';
import { TargetEntity } from '../entities/TargetEntity';
import { ContextObject, ContextObjectType } from '../entities/ContextObject';
import { EnemyEntity, EnemyType, EnemyAttackData } from '../entities/EnemyEntity';
import { PowerupEntity, PowerupType } from '../entities/PowerupEntity';
import { EnvironmentObject } from '../entities/EnvironmentObject';
import { DichopticObject } from '../entities/DichopticObject';
import { SoundSystem } from '../systems/SoundSystem';
import { ShopManager } from '../systems/ShopManager';
import { PlanetConfig } from '../../types';
import { TelemetryService } from '../telemetry/TelemetryService';

export interface MissionObjective {
  id: string;
  text: string;
  completed: boolean;
}

export class GameplayScene extends Phaser.Scene {
  private dichopticRenderer!: DichopticRenderer;
  private sessionManager: SessionManager = new SessionManager();
  private dichopticObjects: DichopticObject[] = [];

  // Entities
  private player!: PlayerEntity;
  private npcs: NPCEntity[] = [];
  private interactiveObjects: InteractiveObject[] = [];
  private targetCrystals: TargetEntity[] = [];
  private enemies: EnemyEntity[] = [];
  private powerups: PowerupEntity[] = [];

  // Player Active Abilities & Powerups
  private hasShield: boolean = false;
  private hasMagnet: boolean = false;
  private hasLightShot: boolean = false;

  // Mission & World State
  private planetIndex: number = 0;
  private unlockedPlanets: number = 1;
  private currentPlanet!: PlanetConfig;
  private planetStartTime: number = 0;

  private worldWidth: number = 1800;
  private worldHeight: number = 1200;

  // Player Health, Damage & Invulnerability System
  private playerHp: number = 100;
  private playerMaxHp: number = 100;
  private isPlayerInvulnerable: boolean = false;
  private isPlayerDying: boolean = false;
  private hudHealthBarFill?: Phaser.GameObjects.Graphics;
  private hudHealthText?: Phaser.GameObjects.Text;

  private powerCellsCollected: number = 0;
  private totalPowerCellsNeeded: number = 2;
  private gateUnlocked: boolean = false;
  private currentZoneName: string = 'Landing Zone';
  private isVictoryActive: boolean = false;

  // Mission Objectives
  private objectives: MissionObjective[] = [];

  // Weapon, Laser & Overheat System
  private enemyProjectiles: Array<{
    graphics: Phaser.GameObjects.Graphics;
    x: number;
    y: number;
    vx: number;
    vy: number;
    weaponName: string;
    damage: number;
    distance: number;
  }> = [];
  private laserProjectiles: Array<{
    graphics: Phaser.GameObjects.Graphics;
    x: number;
    y: number;
    vx: number;
    distance: number;
  }> = [];
  private lastLaserFireTime: number = 0;
  private consecutiveShots: number = 0;
  private lastShotTimestamp: number = 0;
  private isOverheated: boolean = false;
  private overheatEndTime: number = 0;
  private hudWeaponBtnContainer?: Phaser.GameObjects.Container;
  private hudWeaponBg?: Phaser.GameObjects.Rectangle;
  private hudWeaponText?: Phaser.GameObjects.Text;

  // Active Dialogue Box (UI)
  private activeDialogue: {
    npcName: string;
    lines: string[];
    lineIndex: number;
    container: Phaser.GameObjects.Container;
  } | null = null;

  // HUD Elements
  private hudHeaderBg!: Phaser.GameObjects.Rectangle;
  private hudPlanetTitle!: Phaser.GameObjects.Text;
  private hudZoneText!: Phaser.GameObjects.Text;
  private hudObjectiveText!: Phaser.GameObjects.Text;

  private missionPanelContainer!: Phaser.GameObjects.Container;
  private statusToastText!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'GameplayScene' });
  }

  init(data?: { planetIndex?: number; unlockedPlanets?: number }): void {
    if (data) {
      if (typeof data.planetIndex === 'number') this.planetIndex = data.planetIndex;
      if (typeof data.unlockedPlanets === 'number') this.unlockedPlanets = data.unlockedPlanets;
    }
  }

  create(): void {
    const { width, height } = this.scale;
    const planets = GameConfig.gameplay.planets;
    this.currentPlanet = planets[this.planetIndex % planets.length];
    this.planetStartTime = Date.now();
    this.powerCellsCollected = 0;
    this.gateUnlocked = false;
    this.isVictoryActive = false;
    this.consecutiveShots = 0;
    this.isOverheated = false;
    this.overheatEndTime = 0;
    this.playerMaxHp = ShopManager.getInstance().getMaxHp();
    this.playerHp = this.playerMaxHp;
    this.hasShield = ShopManager.getInstance().shieldStart;
    this.isPlayerInvulnerable = false;
    this.isPlayerDying = false;
    this.enemyProjectiles = [];

    // 1. Expanded World Bounds & Camera Setup
    this.worldWidth = 3200;
    this.worldHeight = 800;
    this.cameras.main.setBounds(0, 0, this.worldWidth, this.worldHeight);

    // 2. Initialize Dichoptic Pipeline
    this.dichopticRenderer = new DichopticRenderer(this, width, height);

    // 3. Start Session if needed
    if (!this.sessionManager.getCurrentSession()) {
      this.sessionManager.startNewSession();
    }

    // 4. Build HUD Overlay
    this.createHUDOverlay(width, height);

    // 5. Build Planet Mission Level
    this.buildPlanetLevel();

    // 6. Camera follows Player smoothly
    if (this.player) {
      const pGo = this.player.getPhaserGameObject() as Phaser.GameObjects.Container;
      this.cameras.main.startFollow(pGo, true, 0.08, 0.08);
    }

    // 7. Input Handling (Convert Screen Pointer to World Coordinates)
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      // Ignore clicks if victory overlay or dying animation is active or clicking top HUD bar
      if (this.isVictoryActive || this.isPlayerDying || pointer.y < 60) return;

      // Close dialogue if active
      if (this.activeDialogue) {
        this.advanceDialogue();
        return;
      }

      // Convert screen pointer position to world position using camera scroll
      const worldX = pointer.x + this.cameras.main.scrollX;
      const worldY = pointer.y + this.cameras.main.scrollY;

      // Check if clicking near NPC / Interactive object / Crystal
      const interacted = this.checkInteractionAt(worldX, worldY, false);
      if (!interacted) {
        // Move player to tapped location
        this.player.setDestination(worldX, worldY);
      }
    });

    // Keyboard interact key (E for Interact, Space or F for Laser Weapon)
    if (this.input.keyboard) {
      this.input.keyboard.on('keydown-E', () => this.handleInteractKey());
      this.input.keyboard.on('keydown-SPACE', () => this.fireLaserWeapon());
      this.input.keyboard.on('keydown-F', () => this.fireLaserWeapon());
      this.input.keyboard.on('keydown-D', () => this.toggleDiagnosticMode());
    }

    // Telemetry RECORD PLANET_STARTED
    TelemetryService.getInstance().record('PLANET_STARTED', {
      planetId: this.currentPlanet.id,
      planetName: this.currentPlanet.name,
      timestamp: Date.now(),
    });

    this.showToast('🚀 Planet Exploration Mission Initiated!');
  }

  private createHUDOverlay(width: number, height: number): void {
    // Top Bar Background
    this.hudHeaderBg = this.add.rectangle(width / 2, 28, width, 56, 0x090d16, 0.94);
    this.hudHeaderBg.setStrokeStyle(1, 0x1e293b);
    this.hudHeaderBg.setDepth(300);
    this.hudHeaderBg.setScrollFactor(0);

    // Title / Zone
    this.hudPlanetTitle = this.add.text(20, 14, `🪐 ${this.currentPlanet.name.toUpperCase()}`, {
      fontSize: '16px',
      fontStyle: 'bold',
      color: '#f8fafc',
    });
    this.hudPlanetTitle.setDepth(301);
    this.hudPlanetTitle.setScrollFactor(0);

    this.currentZoneName = this.currentPlanet.hasBoss
      ? '🌋 Zona de Lava Volcánica (Trono del Jefe)'
      : `Sector ${this.planetIndex + 1} - ${this.currentPlanet.subtitle}`;

    this.hudZoneText = this.add.text(20, 34, `📍 Zone: ${this.currentZoneName}`, {
      fontSize: '11px',
      color: this.currentPlanet.hasBoss ? '#f97316' : '#38bdf8',
    });
    this.hudZoneText.setDepth(301);
    this.hudZoneText.setScrollFactor(0);

    // Explorer Health Bar UI on Top Header Bar
    const hpContainer = this.add.container(200, 28);
    hpContainer.setDepth(301);
    hpContainer.setScrollFactor(0);

    const hpBg = this.add.rectangle(0, 0, 150, 26, 0x0f172a, 0.95);
    hpBg.setStrokeStyle(2, 0xef4444);

    const hpFillGraphics = this.add.graphics();
    const hpText = this.add.text(0, 0, '❤️ 100 / 100', {
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);

    hpContainer.add([hpBg, hpFillGraphics, hpText]);

    this.hudHealthBarFill = hpFillGraphics;
    this.hudHealthText = hpText;
    this.updateHealthBarUI();

    // Active Mission Line
    this.hudObjectiveText = this.add.text(width / 2, 28, 'Mission: Explore Planet', {
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#f59e0b',
    }).setOrigin(0.5);
    this.hudObjectiveText.setDepth(301);
    this.hudObjectiveText.setScrollFactor(0);

    // Diagnostic hint on top right
    const diagHint = this.add.text(width - 20, 28, 'Press [D] for Diagnostics', {
      fontSize: '11px',
      color: '#64748b',
    }).setOrigin(1, 0.5);
    diagHint.setDepth(301);
    diagHint.setScrollFactor(0);

    // Mission Panel Box (Top Left under bar)
    this.missionPanelContainer = this.add.container(20, 70);
    this.missionPanelContainer.setDepth(300);
    this.missionPanelContainer.setScrollFactor(0);

    const panelBg = this.add.rectangle(120, 50, 240, 90, 0x0f172a, 0.92);
    panelBg.setStrokeStyle(1, 0x334155);

    const panelHeader = this.add.text(12, 12, '📋 MISSION OBJECTIVES', {
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#38bdf8',
    });

    this.missionPanelContainer.add([panelBg, panelHeader]);

    // Toast Banner (Bottom Center)
    this.statusToastText = this.add.text(width / 2, height - 32, '', {
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#f8fafc',
      backgroundColor: '#0f172a',
      padding: { x: 16, y: 8 },
    }).setOrigin(0.5);
    this.statusToastText.setDepth(300);
    this.statusToastText.setScrollFactor(0);
    this.statusToastText.setVisible(false);

    // Weapon / Attack Button on HUD (Bottom Right)
    this.hudWeaponBtnContainer = this.add.container(width - 110, height - 48);
    this.hudWeaponBtnContainer.setDepth(350);
    this.hudWeaponBtnContainer.setScrollFactor(0);

    const weaponBg = this.add.rectangle(0, 0, 170, 48, 0xd97706, 0.95);
    weaponBg.setStrokeStyle(2.5, 0xfbbf24);
    weaponBg.setInteractive({ useHandCursor: true });

    const weaponText = this.add.text(0, 0, '💥 DISPARAR 👉', {
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);

    this.hudWeaponBg = weaponBg;
    this.hudWeaponText = weaponText;
    this.hudWeaponBtnContainer.add([weaponBg, weaponText]);

    weaponBg.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event.stopPropagation();
      this.fireLaserWeapon();
    });
    this.updateWeaponButtonUI();
  }

  private buildPlanetLevel(): void {
    // Clear old objects
    this.dichopticObjects.forEach((obj) => obj.destroy());
    this.dichopticObjects = [];
    this.npcs = [];
    this.interactiveObjects = [];
    this.targetCrystals = [];
    this.enemies = [];
    this.powerups = [];

    // Ground Y baseline and vertical walking corridor on Space Grass Meadow
    const groundY = 530;
    const minWalkY = 460;
    const maxWalkY = 590;

    // 1. Create World Environment Graphics (Sky, Nebulae, Stars, Space Grass Meadow, Front Cliff, Platforms)
    this.buildWorldEnvironmentGraphics();

    // 2. Create Scenery Objects across 3200px (All placed on top of Space Grass)
    this.buildTerrainDecoration();

    // 2. Spawn Player at Base Camp
    this.player = new PlayerEntity(this, 300, groundY);
    this.player.setSpeed(220 * ShopManager.getInstance().getSpeedMultiplier());
    this.player.setBounds(30, this.worldWidth - 30, minWalkY, maxWalkY);
    this.dichopticObjects.push(this.player);

    // Common Base Camp Elements (All grounded firmly on Space Grass)
    const beacon = new InteractiveObject(this, 'beacon', 180, groundY, 'spaceship_beacon', '🚀 Spaceship');
    const cell1 = new InteractiveObject(this, 'cell_1', 1100, groundY, 'power_cell', '⚡ Power Cell #1');
    const cell2 = new InteractiveObject(this, 'cell_2', 1650, groundY, 'power_cell', '⚡ Power Cell #2');
    const socket = new InteractiveObject(this, 'socket', 2050, groundY, 'power_socket', '🔌 Power Socket');
    const gate = new InteractiveObject(this, 'gate', 2220, groundY, 'energy_gate', '🔒 Energy Gate');
    const telepad = new InteractiveObject(this, 'telepad', 2380, groundY, 'teleport_pad', '🌀 Enter Sector');

    this.interactiveObjects.push(beacon, cell1, cell2, socket, gate, telepad);
    this.dichopticObjects.push(beacon, cell1, cell2, socket, gate, telepad);

    // Planet-specific NPCs, Objectives, Enemies & Powerups
    const planetNum = this.planetIndex + 1;

    // Objectives
    if (this.currentPlanet.hasBoss) {
      this.objectives = [
        { id: 'talk_npc', text: '1. Talk to Commander Rex at Sanctuary', completed: false },
        { id: 'collect_cells', text: '2. Search Sector for 2 Crystal Cells', completed: false },
        { id: 'defeat_boss', text: '3. Defeat EL SEÑOR DE CRISTAL in Throne', completed: false },
        { id: 'return_ship', text: '4. Return to Spaceship to Save Universe', completed: false },
      ];
    } else {
      this.objectives = [
        { id: 'talk_npc', text: `1. Talk to Explorer Ally at Zone 1`, completed: false },
        { id: 'collect_cells', text: `2. Explore ${this.currentPlanet.subtitle} for 2 Power Cells`, completed: false },
        { id: 'find_crystals', text: `3. Collect ${this.currentPlanet.targetsCount} Energy Crystals`, completed: false },
        { id: 'return_ship', text: `4. Return to Spaceship Beacon`, completed: false },
      ];
    }

    // NPC Spawn
    const npcNames = ['Captain Zog', 'Pip Botanist', 'Luna Astronomer', 'Kael Spark', 'Orion Explorer', 'Nova Guardian', 'Cyra Tech', 'Titus Core', 'Aria Traveler', 'Commander Rex'];
    const npcIcons = ['👽', '🌿', '🌙', '⚡', '🌌', '🤖', '🛰️', '🔥', '🌀', '👑'];

    const npcDialogue: NPCDialogue = {
      name: npcNames[this.planetIndex] || 'Space Ally',
      avatarIcon: npcIcons[this.planetIndex] || '🧑‍🚀',
      lines: [
        `Welcome Explorer to Level ${planetNum}: ${this.currentPlanet.name}!`,
        `Mission: ${this.currentPlanet.description}`,
        this.currentPlanet.hasBoss
          ? 'BEWARE! El Señor de Cristal guards the ancient throne ahead!'
          : `Collect the 2 Power Cells, insert them in the Socket, and gather all ${this.currentPlanet.targetsCount} Crystals!`,
      ],
    };

    const npc = new NPCEntity(this, 'ally_npc', 550, groundY, npcDialogue.name, npcDialogue);
    this.npcs.push(npc);
    this.dichopticObjects.push(npc);

    // Target Crystals (All placed on the Space Grass Meadow)
    const crystalCount = this.currentPlanet.targetsCount || 3;
    const crystalShapes = ['gem', 'star', 'diamond', 'triangle', 'circle'];
    const crystalXStart = 2550;
    const crystalSpacing = (3100 - crystalXStart) / crystalCount;

    for (let i = 0; i < crystalCount; i++) {
      const shape = crystalShapes[i % crystalShapes.length];
      const cx = crystalXStart + i * crystalSpacing;
      const cy = groundY + (i % 2 === 0 ? -15 : 15);
      const target = new TargetEntity(this, `c_${i + 1}`, cx, cy, shape, GameConfig.clinical.amblyopicEye);
      this.targetCrystals.push(target);
      this.dichopticObjects.push(target);
    }

    // Spawn Enemies according to planet config (All on space grass)
    if (this.currentPlanet.enemyTypes && this.currentPlanet.enemyTypes.length > 0) {
      this.currentPlanet.enemyTypes.forEach((eType, idx) => {
        if (eType === 'boss_crystal_lord') {
          const boss = new EnemyEntity(this, 2850, groundY, 'boss_crystal_lord', 'EL SEÑOR DE CRISTAL', 'BOTH');
          this.enemies.push(boss);
          this.dichopticObjects.push(boss);
        } else {
          const ex = 900 + idx * 450 + Phaser.Math.Between(-30, 30);
          const ey = groundY;
          const enemyName = eType.toUpperCase().replace('_', ' ');
          const enemy = new EnemyEntity(this, ex, ey, eType as EnemyType, enemyName, 'BOTH');
          this.enemies.push(enemy);
          this.dichopticObjects.push(enemy);
        }
      });
    }

    // Spawn 1 Single Utility Powerup further down the level (x = 1200..1800)
    const utilityTypes: PowerupType[] = ['shield', 'dash', 'magnet', 'double_jump'];
    const uType = Phaser.Utils.Array.GetRandom(utilityTypes);
    const px = Phaser.Math.Between(1200, 1800);
    const py = groundY;
    const pup = new PowerupEntity(this, px, py, uType, 'BOTH');
    this.powerups.push(pup);
    this.dichopticObjects.push(pup);

    // Spawn Tutorial Signboards on Level 1
    this.buildTutorialSigns();

    // Initialize Session Trial Data with Crystals
    const crystalTargetsData = this.targetCrystals.map((tc) => tc.getDataModel());
    this.sessionManager.startNextTrial(crystalTargetsData);

    this.updateMissionHUD();
  }

  private buildTerrainDecoration(): void {
    const planetNum = this.planetIndex % 8;

    // Custom scenery sets per planet
    let sceneryTypes: ContextObjectType[] = [];

    switch (planetNum) {
      case 0: // Earth-like Lush Green Fields
        sceneryTypes = ['alien_spore_tree', 'bioluminescent_plant', 'stardust_mushroom', 'crystal_rock'];
        break;
      case 1: // Golden Desert Dunes & Cacti
        sceneryTypes = ['lunar_boulder', 'crater', 'space_pillar', 'candy_spire'];
        break;
      case 2: // Purple Crystal Caverns
        sceneryTypes = ['crystal_rock', 'stardust_mushroom', 'bioluminescent_plant', 'space_pillar'];
        break;
      case 3: // Electrified Cyber Grid
        sceneryTypes = ['space_pillar', 'satellite_dish', 'geometric_decor', 'crater'];
        break;
      case 4: // Cosmic Asteroid & Ice
        sceneryTypes = ['crater', 'lunar_boulder', 'crystal_rock', 'space_pillar'];
        break;
      case 5: // Abyssal Void & Dark Matter
        sceneryTypes = ['space_pillar', 'crystal_rock', 'jelly_mound', 'candy_spire'];
        break;
      case 6: // Robotic Industrial Factory
        sceneryTypes = ['satellite_dish', 'space_pillar', 'geometric_decor', 'crater'];
        break;
      case 7: // Magma & Plasma Core
      default:
        sceneryTypes = ['crater', 'space_pillar', 'lunar_boulder', 'crystal_rock'];
        break;
    }

    // Place 50 scenery items distributed along the 3200px level ON TOP of Space Grass (Y: 460 to 580)
    for (let i = 0; i < 50; i++) {
      const type = sceneryTypes[i % sceneryTypes.length];
      const x = 120 + i * 60 + Phaser.Math.Between(-20, 20);
      const y = Phaser.Math.Between(460, 580);

      // Leave clear walking spaces near key interaction points and tutorial signs
      if (
        Math.abs(x - 180) < 60 ||
        Math.abs(x - 550) < 60 ||
        Math.abs(x - 2050) < 80 ||
        Math.abs(x - 2220) < 80 ||
        (this.planetIndex === 0 && (
          Math.abs(x - 280) < 80 ||
          Math.abs(x - 750) < 80 ||
          Math.abs(x - 1250) < 80 ||
          Math.abs(x - 1800) < 80 ||
          Math.abs(x - 2350) < 80
        ))
      ) {
        continue;
      }

      const decor = new ContextObject(this, x, y, type, 'BOTH');
      this.dichopticObjects.push(decor);
    }
  }

  private buildTutorialSigns(): void {
    if (this.planetIndex !== 0) return;

    const groundY = 530;

    const signs = [
      {
        x: 280,
        title: '🛰️ CONTROLES DE MOVIMIENTO',
        lines: [
          '• Toca / Clic en el suelo para moverte',
          '• Teclas [A] [D] / [◄] [►] en el teclado',
          '• Pulsa [SALTO] o [W] / [▲] para saltar',
        ],
      },
      {
        x: 750,
        title: '👉 DISPARO DEDO-PISTOLA',
        lines: [
          '• Pulsa [DISPARAR 👉] o Tecla [ESPACIO]',
          '• Apunta con los dedos estilo Cuphead (👉/👈)',
          '• El láser dispara a donde estés mirando',
        ],
      },
      {
        x: 1250,
        title: '🔥 SOBRECALENTAMIENTO',
        lines: [
          '• ¡Cuidado! Tras 10 disparos continuos...',
          '• El arma se calienta por 3 segundos (🔥)',
          '• ¡Controla el ritmo para evitar bloqueos!',
        ],
      },
      {
        x: 1800,
        title: '⚡ MISIONES Y ENERGÍA',
        lines: [
          '• Habla con el Aliado (💬) en la base',
          '• Encuentra las Células de Energía (⚡)',
          '• Conéctalas al Enchufe del Portal',
        ],
      },
      {
        x: 2350,
        title: '👾 ENEMIGOS Y CRISTALES',
        lines: [
          '• Elimina monstruos con tu láser frontal',
          '• Recoge Cristales para recuperar salud',
          '• ¡Entra al Portal para completar la prueba!',
        ],
      },
    ];

    signs.forEach((s) => {
      this.createSpaceSign(s.x, groundY, s.title, s.lines);
    });
  }

  private createSpaceSign(x: number, groundY: number, title: string, lines: string[]): void {
    const container = this.add.container(x, groundY);
    container.setDepth(200);

    const panelWidth = 285;
    const panelHeight = 135;
    const poleHeight = 75;
    const panelTopY = -poleHeight - panelHeight;

    const graphics = this.add.graphics();

    // 1. Metallic Pole Ground Stand
    graphics.fillStyle(0x475569, 1);
    graphics.fillRect(-20, -4, 40, 7); // Base plate
    graphics.fillStyle(0x94a3b8, 1);
    graphics.fillRect(-5, -poleHeight - 12, 10, poleHeight + 12); // Vertical post
    graphics.fillStyle(0x64748b, 1);
    graphics.fillRect(-2, -poleHeight - 12, 4, poleHeight + 12); // Metallic shine

    // 2. White Sci-Fi Space Panel (Cartel Espacial Blanco)
    // Cyan High-Tech Outer Glow
    graphics.fillStyle(0x38bdf8, 0.45);
    graphics.fillRoundedRect(-panelWidth / 2 - 4, panelTopY - 4, panelWidth + 8, panelHeight + 8, 14);

    // Pure White Main Panel
    graphics.fillStyle(0xffffff, 0.98);
    graphics.fillRoundedRect(-panelWidth / 2, panelTopY, panelWidth, panelHeight, 12);

    // Top Blue Header Stripe
    graphics.fillStyle(0x0284c7, 1);
    graphics.fillRoundedRect(-panelWidth / 2, panelTopY, panelWidth, 30, { tl: 12, tr: 12, bl: 0, br: 0 });

    // Panel Outer Outline
    graphics.lineStyle(2.5, 0x0284c7, 1);
    graphics.strokeRoundedRect(-panelWidth / 2, panelTopY, panelWidth, panelHeight, 12);

    // Flashing Top Beacon Light
    graphics.fillStyle(0x38bdf8, 1);
    graphics.fillCircle(0, panelTopY - 7, 6);
    graphics.fillStyle(0xffffff, 1);
    graphics.fillCircle(0, panelTopY - 7, 3);

    container.add(graphics);

    // 3. Header Title (White on Deep Blue Bar)
    const titleText = this.add.text(0, panelTopY + 15, title, {
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#ffffff',
      align: 'center',
    }).setOrigin(0.5);
    container.add(titleText);

    // 4. Body Content (Deep Navy Text on White Background)
    lines.forEach((line, idx) => {
      const lineText = this.add.text(-panelWidth / 2 + 12, panelTopY + 42 + idx * 28, line, {
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#0f172a',
        wordWrap: { width: panelWidth - 24 },
      });
      container.add(lineText);
    });
  }

  private buildWorldEnvironmentGraphics(): void {
    const worldW = this.worldWidth; // 3200
    const worldH = this.worldHeight; // 800
    const planetNum = this.planetIndex % 8;

    // 1. Cosmic Sky, Nebulae, Distant Planets & Twinkling Starfield Layer
    const skyEnv = new EnvironmentObject(this, 0, 0, (g) => {
      // Theme Sky Colors
      let nebColor1 = 0x3b0764;
      let nebColor2 = 0x0284c7;
      let nebColor3 = 0x831843;
      let planetColor = 0x0e7490;
      let ringColor = 0x67e8f9;

      if (planetNum === 1) { // Desert
        nebColor1 = 0x7c2d12; nebColor2 = 0xb45309; nebColor3 = 0x78350f;
        planetColor = 0xd97706; ringColor = 0xfde047;
      } else if (planetNum === 2) { // Crystal
        nebColor1 = 0x4c1d95; nebColor2 = 0x581c87; nebColor3 = 0x701a75;
        planetColor = 0x9333ea; ringColor = 0xe879f9;
      } else if (planetNum === 3) { // Cyber Grid
        nebColor1 = 0x0e7490; nebColor2 = 0x155e75; nebColor3 = 0x0369a1;
        planetColor = 0x0284c7; ringColor = 0x38bdf8;
      } else if (planetNum === 4) { // Ice Asteroid
        nebColor1 = 0x1e3a8a; nebColor2 = 0x1e40af; nebColor3 = 0x0369a1;
        planetColor = 0x0284c7; ringColor = 0xbae6fd;
      } else if (planetNum === 5) { // Void
        nebColor1 = 0x311b92; nebColor2 = 0x4a148c; nebColor3 = 0x881337;
        planetColor = 0x7e22ce; ringColor = 0xf43f5e;
      } else if (planetNum === 6) { // Robot Factory
        nebColor1 = 0x451a03; nebColor2 = 0x292524; nebColor3 = 0x78350f;
        planetColor = 0xeab308; ringColor = 0xf97316;
      } else if (planetNum === 7) { // Lava Core
        nebColor1 = 0x7f1d1d; nebColor2 = 0x991b1b; nebColor3 = 0x450a0a;
        planetColor = 0xef4444; ringColor = 0xfbbf24;
      }

      // Cosmic Nebulae
      g.fillStyle(nebColor1, 0.3);
      g.fillEllipse(600, 150, 450, 220);
      g.fillStyle(nebColor2, 0.25);
      g.fillEllipse(1600, 120, 520, 240);
      g.fillStyle(nebColor3, 0.28);
      g.fillEllipse(2600, 160, 480, 230);

      // Distant Gas Giant / Sun with Rings
      g.fillStyle(planetColor, 0.85);
      g.fillCircle(1400, 140, 58);
      g.fillStyle(ringColor, 0.95);
      g.fillCircle(1385, 125, 22);
      g.lineStyle(6, ringColor, 0.75);
      g.strokeEllipse(1400, 140, 155, 32);

      // Distant Glowing Moons
      g.fillStyle(0xe2e8f0, 0.85);
      g.fillCircle(500, 100, 22);
      g.fillStyle(ringColor, 0.9);
      g.fillCircle(2800, 90, 18);

      // Starfield (120 Stars across 3200px)
      for (let i = 0; i < 120; i++) {
        const sx = (i * 27 + (i * 13) % 43) % worldW;
        const sy = (i * 19 + (i * 7) % 31) % 350 + 20;
        const starSize = (i % 3 === 0) ? 2.5 : 1.5;

        g.fillStyle(0xffffff, 0.85);
        g.fillCircle(sx, sy, starSize);

        if (i % 7 === 0) {
          g.lineStyle(1, ringColor, 0.8);
          g.lineBetween(sx - 6, sy, sx + 6, sy);
          g.lineBetween(sx, sy - 6, sx, sy + 6);
        }
      }
    }, 'BOTH');
    this.dichopticObjects.push(skyEnv);

    // 2. Planet Specific Terrain Ground & Front Bedrock Cliff (Y=390 to Y=800)
    const groundEnv = new EnvironmentObject(this, 0, 0, (g) => {
      const meadowTopY = 390;
      const cliffTopY = 615;

      if (planetNum === 0) {
        // --- PLANET 1: Earth-like Lush Green Emerald Fields ---
        g.fillStyle(0x15803d, 0.95); // Deep emerald grass base
        g.fillRect(0, meadowTopY, worldW, cliffTopY - meadowTopY);

        for (let x = 0; x < worldW; x += 160) {
          g.fillStyle(0x047857, 0.4);
          g.fillEllipse(x + 40, 480, 140, 50);
          g.fillStyle(0x0e7490, 0.35);
          g.fillEllipse(x + 120, 540, 120, 40);
        }

        // Cobblestone Stardust Pathway
        g.fillStyle(0x0284c7, 0.25);
        g.fillRoundedRect(100, 520, worldW - 200, 24, 12);
        g.lineStyle(1.5, 0x38bdf8, 0.4);
        g.strokeRoundedRect(100, 520, worldW - 200, 24, 12);

        for (let px = 120; px < worldW - 150; px += 45) {
          g.fillStyle(0x38bdf8, 0.35);
          g.fillEllipse(px, 532, 18, 8);
        }

        // Fresh Green Grass Blades
        for (let x = 10; x < worldW; x += 18) {
          const gy = 420 + (x * 7) % 190;
          const color = (x % 3 === 0) ? 0x22c55e : (x % 3 === 1) ? 0x10b981 : 0x34d399;
          g.lineStyle(1.5, color, 0.85);
          g.lineBetween(x, gy, x - 3, gy - 9);
          g.lineBetween(x + 2, gy, x + 5, gy - 8);
        }

        // Front Cliff
        g.fillStyle(0x0f172a, 0.98);
        g.fillRect(0, cliffTopY, worldW, 800 - cliffTopY);
        g.fillStyle(0x15803d, 1);
        g.fillRect(0, cliffTopY - 4, worldW, 8);
        g.lineStyle(2, 0x22c55e, 1);
        g.lineBetween(0, cliffTopY - 4, worldW, cliffTopY - 4);

        g.lineStyle(2, 0x38bdf8, 0.8);
        for (let x = 15; x < worldW; x += 22) {
          g.lineBetween(x, cliffTopY - 4, x - 2, cliffTopY - 12);
          g.lineBetween(x + 3, cliffTopY - 4, x + 6, cliffTopY - 10);
        }

      } else if (planetNum === 1) {
        // --- PLANET 2: Golden Desert Dunes & Sandstone Canyons ---
        g.fillStyle(0xd97706, 0.95); // Warm golden desert sand base
        g.fillRect(0, meadowTopY, worldW, cliffTopY - meadowTopY);

        for (let x = 0; x < worldW; x += 160) {
          g.fillStyle(0xb45309, 0.45);
          g.fillEllipse(x + 40, 470, 160, 60);
          g.fillStyle(0x92400e, 0.35);
          g.fillEllipse(x + 110, 530, 130, 45);
        }

        // Sandstone Trail
        g.fillStyle(0xf59e0b, 0.35);
        g.fillRoundedRect(100, 520, worldW - 200, 24, 12);
        g.lineStyle(1.5, 0xfde047, 0.5);
        g.strokeRoundedRect(100, 520, worldW - 200, 24, 12);

        for (let px = 120; px < worldW - 150; px += 45) {
          g.fillStyle(0xfde047, 0.4);
          g.fillEllipse(px, 532, 18, 8);
        }

        // Desert Reeds & Dry Golden Shrubs
        for (let x = 12; x < worldW; x += 22) {
          const gy = 430 + (x * 7) % 180;
          const color = (x % 3 === 0) ? 0xf59e0b : (x % 3 === 1) ? 0xeab308 : 0xd97706;
          g.lineStyle(1.5, color, 0.8);
          g.lineBetween(x, gy, x - 2, gy - 8);
          g.lineBetween(x + 3, gy, x + 4, gy - 7);
        }

        // Sandstone Cliff
        g.fillStyle(0x78350f, 0.98);
        g.fillRect(0, cliffTopY, worldW, 800 - cliffTopY);
        g.fillStyle(0xf59e0b, 1);
        g.fillRect(0, cliffTopY - 4, worldW, 8);
        g.lineStyle(2, 0xfde047, 1);
        g.lineBetween(0, cliffTopY - 4, worldW, cliffTopY - 4);

      } else if (planetNum === 2) {
        // --- PLANET 3: Glowing Purple Crystal Caverns ---
        g.fillStyle(0x3b0764, 0.95); // Deep amethyst crystal soil base
        g.fillRect(0, meadowTopY, worldW, cliffTopY - meadowTopY);

        for (let x = 0; x < worldW; x += 160) {
          g.fillStyle(0x581c87, 0.5);
          g.fillEllipse(x + 40, 480, 150, 50);
          g.fillStyle(0x7e22ce, 0.4);
          g.fillEllipse(x + 120, 540, 130, 45);
        }

        // Amethyst Gemstone Trail
        g.fillStyle(0xa855f7, 0.3);
        g.fillRoundedRect(100, 520, worldW - 200, 24, 12);
        g.lineStyle(1.5, 0xc084fc, 0.5);
        g.strokeRoundedRect(100, 520, worldW - 200, 24, 12);

        for (let px = 120; px < worldW - 150; px += 45) {
          g.fillStyle(0xe879f9, 0.4);
          g.fillEllipse(px, 532, 18, 8);
        }

        // Glowing Purple Crystal Shards
        for (let x = 10; x < worldW; x += 20) {
          const gy = 420 + (x * 7) % 190;
          const color = (x % 3 === 0) ? 0xa855f7 : (x % 3 === 1) ? 0xc084fc : 0xe879f9;
          g.lineStyle(2, color, 0.85);
          g.lineBetween(x, gy, x - 3, gy - 10);
          g.lineBetween(x + 2, gy, x + 5, gy - 9);
        }

        // Obsidian Cliff
        g.fillStyle(0x0f0b21, 0.98);
        g.fillRect(0, cliffTopY, worldW, 800 - cliffTopY);
        g.fillStyle(0xa855f7, 1);
        g.fillRect(0, cliffTopY - 4, worldW, 8);
        g.lineStyle(2, 0xc084fc, 1);
        g.lineBetween(0, cliffTopY - 4, worldW, cliffTopY - 4);

      } else if (planetNum === 3) {
        // --- PLANET 4: Electrified Cyber Grid & Steel Fields ---
        g.fillStyle(0x1e293b, 0.95); // Steel grey floor base
        g.fillRect(0, meadowTopY, worldW, cliffTopY - meadowTopY);

        for (let x = 0; x < worldW; x += 160) {
          g.fillStyle(0x0e7490, 0.4);
          g.fillEllipse(x + 50, 480, 150, 50);
          g.fillStyle(0x0284c7, 0.35);
          g.fillEllipse(x + 130, 540, 130, 45);
        }

        // Steel Grate Pathway
        g.fillStyle(0x06b6d4, 0.3);
        g.fillRoundedRect(100, 520, worldW - 200, 24, 12);
        g.lineStyle(1.5, 0x22d3ee, 0.6);
        g.strokeRoundedRect(100, 520, worldW - 200, 24, 12);

        // Cyber Grid Lines
        g.lineStyle(1, 0x06b6d4, 0.4);
        for (let gx = 0; gx < worldW; gx += 40) {
          g.lineBetween(gx, meadowTopY, gx, cliffTopY);
        }

        // Cyber Cliff
        g.fillStyle(0x0f172a, 0.98);
        g.fillRect(0, cliffTopY, worldW, 800 - cliffTopY);
        g.fillStyle(0x06b6d4, 1);
        g.fillRect(0, cliffTopY - 4, worldW, 8);
        g.lineStyle(2, 0x22d3ee, 1);
        g.lineBetween(0, cliffTopY - 4, worldW, cliffTopY - 4);

      } else if (planetNum === 4) {
        // --- PLANET 5: Cosmic Asteroid & Glacial Ice ---
        g.fillStyle(0x1e3a8a, 0.95); // Dark glacial ice rock base
        g.fillRect(0, meadowTopY, worldW, cliffTopY - meadowTopY);

        for (let x = 0; x < worldW; x += 160) {
          g.fillStyle(0x172554, 0.5);
          g.fillEllipse(x + 40, 480, 150, 50);
          g.fillStyle(0x0284c7, 0.4);
          g.fillEllipse(x + 120, 540, 130, 45);
        }

        // Frosty Ice Path
        g.fillStyle(0x38bdf8, 0.3);
        g.fillRoundedRect(100, 520, worldW - 200, 24, 12);
        g.lineStyle(1.5, 0x7dd3fc, 0.6);
        g.strokeRoundedRect(100, 520, worldW - 200, 24, 12);

        // Ice Spikes
        for (let x = 10; x < worldW; x += 22) {
          const gy = 430 + (x * 7) % 180;
          g.lineStyle(1.5, 0x7dd3fc, 0.8);
          g.lineBetween(x, gy, x - 2, gy - 8);
          g.lineBetween(x + 3, gy, x + 4, gy - 7);
        }

        // Glacial Ice Cliff
        g.fillStyle(0x0f172a, 0.98);
        g.fillRect(0, cliffTopY, worldW, 800 - cliffTopY);
        g.fillStyle(0x38bdf8, 1);
        g.fillRect(0, cliffTopY - 4, worldW, 8);
        g.lineStyle(2, 0x7dd3fc, 1);
        g.lineBetween(0, cliffTopY - 4, worldW, cliffTopY - 4);

      } else if (planetNum === 5) {
        // --- PLANET 6: Abyssal Void & Dark Matter ---
        g.fillStyle(0x180033, 0.95); // Deep dark matter soil base
        g.fillRect(0, meadowTopY, worldW, cliffTopY - meadowTopY);

        for (let x = 0; x < worldW; x += 160) {
          g.fillStyle(0x311b92, 0.5);
          g.fillEllipse(x + 40, 480, 150, 50);
          g.fillStyle(0x4a148c, 0.4);
          g.fillEllipse(x + 120, 540, 130, 45);
        }

        // Dark Quartz Pathway
        g.fillStyle(0x8b5cf6, 0.3);
        g.fillRoundedRect(100, 520, worldW - 200, 24, 12);
        g.lineStyle(1.5, 0xc084fc, 0.6);
        g.strokeRoundedRect(100, 520, worldW - 200, 24, 12);

        // Void Spikes
        for (let x = 12; x < worldW; x += 22) {
          const gy = 430 + (x * 7) % 180;
          g.lineStyle(1.5, 0xf43f5e, 0.85);
          g.lineBetween(x, gy, x - 3, gy - 9);
          g.lineBetween(x + 2, gy, x + 5, gy - 8);
        }

        // Void Cliff
        g.fillStyle(0x0a0014, 0.98);
        g.fillRect(0, cliffTopY, worldW, 800 - cliffTopY);
        g.fillStyle(0xf43f5e, 1);
        g.fillRect(0, cliffTopY - 4, worldW, 8);
        g.lineStyle(2, 0xf43f5e, 1);
        g.lineBetween(0, cliffTopY - 4, worldW, cliffTopY - 4);

      } else if (planetNum === 6) {
        // --- PLANET 7: Industrial Robot Factory & Steel Plates ---
        g.fillStyle(0x292524, 0.95); // Dark steel diamond plate floor
        g.fillRect(0, meadowTopY, worldW, cliffTopY - meadowTopY);

        for (let x = 0; x < worldW; x += 180) {
          // Yellow & Black Hazard Stripes
          g.fillStyle(0xeab308, 0.4);
          g.fillRect(x, 500, 30, 60);
          g.fillStyle(0x1c1917, 0.5);
          g.fillRect(x + 15, 500, 15, 60);
        }

        // Steam Pipe Pathway
        g.fillStyle(0xf97316, 0.35);
        g.fillRoundedRect(100, 520, worldW - 200, 24, 12);
        g.lineStyle(1.5, 0xfde047, 0.6);
        g.strokeRoundedRect(100, 520, worldW - 200, 24, 12);

        // Industrial Cliff
        g.fillStyle(0x0c0a09, 0.98);
        g.fillRect(0, cliffTopY, worldW, 800 - cliffTopY);
        g.fillStyle(0xf97316, 1);
        g.fillRect(0, cliffTopY - 4, worldW, 8);
        g.lineStyle(2, 0xfde047, 1);
        g.lineBetween(0, cliffTopY - 4, worldW, cliffTopY - 4);

      } else {
        // --- PLANET 8: Red-Hot Magma & Lava Core ---
        g.fillStyle(0x450a0a, 0.95); // Red-hot basalt rock base
        g.fillRect(0, meadowTopY, worldW, cliffTopY - meadowTopY);

        for (let x = 0; x < worldW; x += 160) {
          // Rivers of Bubbling Molten Lava
          g.fillStyle(0xef4444, 0.55);
          g.fillEllipse(x + 40, 480, 160, 50);
          g.fillStyle(0xd97706, 0.45);
          g.fillEllipse(x + 120, 540, 120, 40);
        }

        // Hot Obsidian Pathway
        g.fillStyle(0xf97316, 0.35);
        g.fillRoundedRect(100, 520, worldW - 200, 24, 12);
        g.lineStyle(1.5, 0xfbbf24, 0.6);
        g.strokeRoundedRect(100, 520, worldW - 200, 24, 12);

        // Glowing Magma Sparks
        for (let x = 10; x < worldW; x += 20) {
          const gy = 430 + (x * 7) % 180;
          g.lineStyle(1.5, 0xfbbf24, 0.9);
          g.lineBetween(x, gy, x - 2, gy - 8);
          g.lineBetween(x + 3, gy, x + 4, gy - 7);
        }

        // Magma Cliff
        g.fillStyle(0x111827, 0.98);
        g.fillRect(0, cliffTopY, worldW, 800 - cliffTopY);
        g.fillStyle(0xef4444, 1);
        g.fillRect(0, cliffTopY - 4, worldW, 8);
        g.lineStyle(2, 0xfbbf24, 1);
        g.lineBetween(0, cliffTopY - 4, worldW, cliffTopY - 4);
      }

      // Underground Fracture Lines & Crystal Roots across all worlds
      g.lineStyle(2, 0x1e293b, 0.8);
      for (let x = 0; x < worldW; x += 140) {
        g.lineBetween(x, cliffTopY, x + 35, 800);
      }
    }, 'BOTH');
    this.dichopticObjects.push(groundEnv);

    // 3. Grounded Terraced Overlooks custom styled for each world
    const terraceCoords = [
      { x: 750, y: 530, w: 180, label: 'Stardust Terrace' },
      { x: 1250, y: 520, w: 200, label: 'Cosmic Overlook' },
      { x: 1750, y: 530, w: 180, label: 'Power Terrace' },
      { x: 2300, y: 520, w: 170, label: 'Gate Overlook' },
      { x: 2750, y: 520, w: 220, label: 'Throne Mound' },
    ];

    let terraceColor = 0x38bdf8;
    if (planetNum === 1) terraceColor = 0xf59e0b; // Sandstone
    else if (planetNum === 2) terraceColor = 0xa855f7; // Amethyst
    else if (planetNum === 3) terraceColor = 0x06b6d4; // Cyber Cyan
    else if (planetNum === 4) terraceColor = 0x38bdf8; // Glacial
    else if (planetNum === 5) terraceColor = 0xf43f5e; // Void Crimson
    else if (planetNum === 6) terraceColor = 0xf97316; // Industrial Orange
    else if (planetNum === 7) terraceColor = 0xef4444; // Lava Red

    terraceCoords.forEach((p) => {
      const platObj = new EnvironmentObject(this, p.x, p.y, (g) => {
        const halfW = p.w / 2;

        g.fillStyle(0x000000, 0.4);
        g.fillEllipse(0, 18, p.w + 20, 14);

        g.fillStyle(0x1e293b, 0.98);
        g.lineStyle(2, 0x334155, 1);
        g.beginPath();
        g.moveTo(-halfW + 10, -10);
        g.lineTo(-halfW, 16);
        g.lineTo(halfW, 16);
        g.lineTo(halfW - 10, -10);
        g.closePath();
        g.fillPath();
        g.strokePath();

        g.fillStyle(terraceColor, 0.9);
        g.fillRect(-halfW + 10, -14, p.w - 20, 5);
        g.lineStyle(2, terraceColor, 1);
        g.lineBetween(-halfW + 10, -14, halfW - 10, -14);

        g.fillStyle(terraceColor, 0.85);
        g.fillEllipse(0, -14, 30, 8);
        g.lineStyle(1.5, 0xffffff, 0.9);
        g.strokeEllipse(0, -14, 30, 8);
      }, 'BOTH');
      this.dichopticObjects.push(platObj);
    });

    // 4. Zone Entry Gates & Milestone Arches
    const zoneArches = [
      { x: 700, title: 'STARDUST VALLEY', color: terraceColor },
      { x: 1950, title: 'ENERGY OUTPOST', color: terraceColor },
      { x: 2450, title: 'CRYSTAL CAVERN', color: terraceColor },
    ];

    zoneArches.forEach((arch) => {
      const archObj = new EnvironmentObject(this, arch.x, 530, (g) => {
        g.fillStyle(0x0f172a, 1);
        g.fillRect(-55, -120, 20, 120);
        g.fillRect(35, -120, 20, 120);
        g.lineStyle(2, arch.color, 1);
        g.strokeRect(-55, -120, 20, 120);
        g.strokeRect(35, -120, 20, 120);

        g.fillStyle(0x1e293b, 1);
        g.fillRect(-65, -135, 130, 24);
        g.lineStyle(2, arch.color, 1);
        g.strokeRect(-65, -135, 130, 24);

        g.fillStyle(arch.color, 1);
        g.fillCircle(-45, -120, 7);
        g.fillCircle(45, -120, 7);
      }, 'BOTH');
      this.dichopticObjects.push(archObj);
    });
  }

  private updateMissionHUD(): void {
    // Rebuild Mission List UI
    const children = this.missionPanelContainer.list;
    // Remove old lines except background (0) and title (1)
    for (let i = children.length - 1; i >= 2; i--) {
      children[i].destroy();
    }

    let yOffset = 30;
    let currentActiveText = 'Mission: Explore Planet';

    this.objectives.forEach((obj) => {
      const check = obj.completed ? '☑' : '☐';
      const color = obj.completed ? '#10b981' : '#cbd5e1';

      const lineText = this.add.text(12, yOffset, `${check} ${obj.text}`, {
        fontSize: '10px',
        color,
      });
      this.missionPanelContainer.add(lineText);
      yOffset += 16;

      if (!obj.completed && currentActiveText === 'Mission: Explore Planet') {
        currentActiveText = `🎯 NEXT: ${obj.text}`;
      }
    });

    if (this.objectives.every((o) => o.completed)) {
      currentActiveText = '🎉 MISSION ALL OBJECTIVES COMPLETED!';
    }

    this.hudObjectiveText.setText(currentActiveText);
  }

  private handleInteractKey(): void {
    if (this.isVictoryActive || this.isPlayerDying) return;

    if (this.activeDialogue) {
      this.advanceDialogue();
      return;
    }

    const pPos = this.player.getPosition();
    this.checkInteractionAt(pPos.x, pPos.y, true);
  }

  private checkInteractionAt(worldX: number, worldY: number, isKeyboardInteract: boolean = false): boolean {
    const pPos = this.player.getPosition();
    const maxInteractDist = 85;

    if (isKeyboardInteract) {
      // Keyboard key (Space / E): trigger interaction with whatever entity is within range
      for (const npc of this.npcs) {
        const nPos = npc.getPosition();
        if (Phaser.Math.Distance.Between(pPos.x, pPos.y, nPos.x, nPos.y) <= maxInteractDist) {
          this.startNPCDialogue(npc);
          return true;
        }
      }

      for (const io of this.interactiveObjects) {
        const iPos = io.getPosition();
        if (Phaser.Math.Distance.Between(pPos.x, pPos.y, iPos.x, iPos.y) <= maxInteractDist) {
          this.handleObjectInteraction(io);
          return true;
        }
      }

      for (const crystal of this.targetCrystals) {
        if (!crystal.isSelected) {
          const cPos = crystal.getPosition();
          if (Phaser.Math.Distance.Between(pPos.x, pPos.y, cPos.x, cPos.y) <= maxInteractDist + 20) {
            this.collectCrystal(crystal);
            return true;
          }
        }
      }
      return false;
    }

    // Pointer Click / Touch Tap: check if the user clicked directly on or near an entity
    const tapRadius = 55;

    // 1. Check NPCs
    for (const npc of this.npcs) {
      const nPos = npc.getPosition();
      const tapDist = Phaser.Math.Distance.Between(worldX, worldY, nPos.x, nPos.y);
      if (tapDist <= tapRadius) {
        const distToPlayer = Phaser.Math.Distance.Between(pPos.x, pPos.y, nPos.x, nPos.y);
        if (distToPlayer <= maxInteractDist) {
          this.startNPCDialogue(npc);
        } else {
          this.player.setDestination(nPos.x, nPos.y);
          this.showToast(`🚶 Walking to ${npc.npcName}...`);
        }
        return true;
      }
    }

    // 2. Check Interactive Objects
    for (const io of this.interactiveObjects) {
      const iPos = io.getPosition();
      const tapDist = Phaser.Math.Distance.Between(worldX, worldY, iPos.x, iPos.y);
      if (tapDist <= tapRadius) {
        const distToPlayer = Phaser.Math.Distance.Between(pPos.x, pPos.y, iPos.x, iPos.y);
        if (distToPlayer <= maxInteractDist) {
          this.handleObjectInteraction(io);
        } else {
          this.player.setDestination(iPos.x, iPos.y);
          this.showToast(`🚶 Walking to ${io.label}...`);
        }
        return true;
      }
    }

    // 3. Check Therapeutic Target Crystals
    for (const crystal of this.targetCrystals) {
      if (!crystal.isSelected) {
        const cPos = crystal.getPosition();
        const tapDist = Phaser.Math.Distance.Between(worldX, worldY, cPos.x, cPos.y);
        if (tapDist <= tapRadius) {
          const distToPlayer = Phaser.Math.Distance.Between(pPos.x, pPos.y, cPos.x, cPos.y);
          if (distToPlayer <= maxInteractDist + 20) {
            this.collectCrystal(crystal);
          } else {
            this.player.setDestination(cPos.x, cPos.y);
            this.showToast('🚶 Walking to Crystal...');
          }
          return true;
        }
      }
    }

    return false;
  }

  private startNPCDialogue(npc: NPCEntity): void {
    SoundSystem.getInstance().playButtonClick();

    // Mark objective 1 complete
    this.completeObjective('talk_npc');

    // Telemetry RECORD NPC_INTERACTED
    TelemetryService.getInstance().record('NPC_INTERACTED', {
      npcId: npc.npcId,
      npcName: npc.npcName,
      timestamp: Date.now(),
    });

    const { width, height } = this.scale;
    const container = this.add.container(0, 0);
    container.setDepth(500);
    container.setScrollFactor(0);

    // Dialogue Box
    const boxBg = this.add.rectangle(width / 2, height - 80, width - 60, 110, 0x0f172a, 0.96);
    boxBg.setStrokeStyle(2, 0x38bdf8);

    const nameTag = this.add.text(50, height - 125, `${npc.dialogue.avatarIcon} ${npc.dialogue.name}`, {
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#38bdf8',
      backgroundColor: '#1e293b',
      padding: { x: 10, y: 4 },
    });

    const bodyText = this.add.text(50, height - 90, npc.dialogue.lines[0], {
      fontSize: '14px',
      color: '#f8fafc',
      wordWrap: { width: width - 140 },
    });

    const nextPrompt = this.add.text(width - 80, height - 40, 'TAP TO CONTINUE ▶', {
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#38bdf8',
    }).setOrigin(1, 0.5);

    container.add([boxBg, nameTag, bodyText, nextPrompt]);

    this.activeDialogue = {
      npcName: npc.npcName,
      lines: npc.dialogue.lines,
      lineIndex: 0,
      container,
    };
  }

  private advanceDialogue(): void {
    if (!this.activeDialogue) return;

    SoundSystem.getInstance().playButtonClick();
    this.activeDialogue.lineIndex++;

    if (this.activeDialogue.lineIndex < this.activeDialogue.lines.length) {
      // Show next line
      const bodyText = this.activeDialogue.container.list[2] as Phaser.GameObjects.Text;
      bodyText.setText(this.activeDialogue.lines[this.activeDialogue.lineIndex]);
    } else {
      // Close dialogue
      this.activeDialogue.container.destroy();
      this.activeDialogue = null;
    }
  }

  private handleObjectInteraction(io: InteractiveObject): void {
    const { x, y } = io.getPosition();

    // Telemetry OBJECT_INTERACTED
    TelemetryService.getInstance().record('OBJECT_INTERACTED', {
      objectId: io.objectId,
      objectType: io.objectType,
      timestamp: Date.now(),
    });

    switch (io.objectType) {
      case 'power_cell': {
        if (!io.isActivated) {
          io.setActivated(true);
          io.getPhaserGameObject().setActive(false); // Hide cell
          (io.getPhaserGameObject() as Phaser.GameObjects.Container).setVisible(false);

          this.powerCellsCollected++;
          SoundSystem.getInstance().playTargetFound();
          this.spawnParticleBurst(x, y, 0x38bdf8);

          this.showToast(`⚡ Power Cell Collected! (${this.powerCellsCollected}/${this.totalPowerCellsNeeded})`);

          if (this.powerCellsCollected >= this.totalPowerCellsNeeded) {
            this.showToast('🔌 Power Cells Ready! Insert into Power Socket!');
          }
        }
        break;
      }

      case 'power_socket': {
        if (this.powerCellsCollected < this.totalPowerCellsNeeded) {
          this.showToast(`🔒 Socket needs ${this.totalPowerCellsNeeded} Power Cells! Find them in the Valley!`);
          SoundSystem.getInstance().playIncorrectClick();
        } else if (!io.isActivated) {
          io.setActivated(true);
          SoundSystem.getInstance().playTargetFound();

          // Unlock Gate
          const gate = this.interactiveObjects.find((o) => o.objectType === 'energy_gate');
          if (gate) {
            gate.setActivated(true);
            this.gateUnlocked = true;
          }

          this.completeObjective('collect_cells');
          this.showToast('🔓 ENERGY GATE UNLOCKED! Proceed to Cavern!');
          this.spawnParticleBurst(x, y, 0x10b981);
        }
        break;
      }

      case 'energy_gate': {
        if (!io.isActivated) {
          this.showToast('🔒 Gate is locked! Insert 2 Power Cells into the Socket.');
          SoundSystem.getInstance().playIncorrectClick();
        } else {
          this.showToast('✨ Gate is Open! Head into the Cavern!');
        }
        break;
      }

      case 'teleport_pad': {
        if (this.gateUnlocked) {
          SoundSystem.getInstance().playButtonClick();
          // Teleport player into crystal cavern
          const targetX = 2520;
          const targetY = 560;
          this.player.setPosition(targetX, targetY);
          this.player.clearDestination();
          this.showToast('🌀 Teleported into Crystal Cavern!');
          this.spawnParticleBurst(targetX, targetY, 0xa855f7);
        } else {
          this.showToast('🔒 Teleporter disabled until Energy Gate is unlocked!');
          SoundSystem.getInstance().playIncorrectClick();
        }
        break;
      }

      case 'spaceship_beacon': {
        if (this.objectives.every((o) => o.completed || o.id === 'return_ship')) {
          this.completeObjective('return_ship');
          this.handlePlanetVictory();
        } else {
          this.showToast('🚀 Complete all mission objectives before launching!');
          SoundSystem.getInstance().playIncorrectClick();
        }
        break;
      }
    }
  }

  private collectCrystal(crystal: TargetEntity): void {
    crystal.markSelected();
    SoundSystem.getInstance().playTargetFound();

    ShopManager.getInstance().addCrystals(50);

    const { x, y } = crystal.getPosition();
    this.spawnParticleBurst(x, y, 0x38bdf8);
    this.spawnFloatingText(x, y, '💎 +1 CRYSTAL!');
    this.spawnFloatingText(x, y - 25, '+50 💎 CRISTALES');

    // Restore slight HP on crystal collection
    this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 10);
    this.updateHealthBarUI();

    const res = this.sessionManager.recordTargetSelection(crystal.targetId, true);

    // Telemetry TREASURE_FOUND
    TelemetryService.getInstance().record('TREASURE_FOUND', {
      planetId: this.currentPlanet.id,
      treasureId: crystal.targetId,
      reactionTimeMs: res.reactionTimeMs,
      timestamp: Date.now(),
    });

    const remaining = this.targetCrystals.filter((c) => !c.isSelected).length;
    const found = this.targetCrystals.length - remaining;

    this.showToast(`💎 Crystal Collected! (${found}/${this.targetCrystals.length})`);

    if (remaining === 0) {
      this.completeObjective('find_crystals');
      this.showToast('🎉 All Crystals Found! Return to Spaceship Beacon!');
    }
  }

  private completeObjective(id: string): void {
    const obj = this.objectives.find((o) => o.id === id);
    if (obj && !obj.completed) {
      obj.completed = true;
      this.updateMissionHUD();

      // Telemetry RECORD OBJECTIVE_COMPLETED
      TelemetryService.getInstance().record('OBJECTIVE_COMPLETED', {
        planetId: this.currentPlanet.id,
        objectiveId: id,
        timestamp: Date.now(),
      });
    }
  }

  private showToast(msg: string): void {
    this.statusToastText.setText(msg);
    this.statusToastText.setVisible(true);

    this.tweens.killTweensOf(this.statusToastText);
    this.statusToastText.setAlpha(1);

    this.tweens.add({
      targets: this.statusToastText,
      alpha: 0,
      duration: 1000,
      delay: 2200,
      onComplete: () => this.statusToastText.setVisible(false),
    });
  }

  private handlePlanetVictory(): void {
    const durationMs = Date.now() - this.planetStartTime;
    SoundSystem.getInstance().playTrialComplete();

    ShopManager.getInstance().addCrystals(150);

    this.isVictoryActive = true;
    if (this.player) {
      this.player.clearDestination();
    }

    // Telemetry PLANET_COMPLETED
    TelemetryService.getInstance().record('PLANET_COMPLETED', {
      planetId: this.currentPlanet.id,
      planetName: this.currentPlanet.name,
      durationMs,
      timestamp: Date.now(),
    });

    const nextPlanetIndex = this.planetIndex + 1;
    this.unlockedPlanets = Math.max(this.unlockedPlanets, nextPlanetIndex + 1);

    // Directly start rocket takeoff sequence and transition to level select screen
    this.triggerRocketTakeoffSequence('PlanetSelectScene', nextPlanetIndex);
  }

  private triggerRocketTakeoffSequence(targetScene: string, targetPlanetIndex: number): void {
    SoundSystem.getInstance().playRocketLaunch();
    this.isVictoryActive = true;

    const beaconX = 180;
    const launchPadY = 530;
    const nextPlanetName = GameConfig.gameplay.planets[targetPlanetIndex]?.name || 'Próximo Sector Espacial';

    // 1. Hide default beacon interactive object graphics
    const beaconObj = this.interactiveObjects.find((o) => o.objectType === 'spaceship_beacon');
    if (beaconObj) {
      (beaconObj.getPhaserGameObject() as Phaser.GameObjects.Container).setVisible(false);
    }

    // 2. Hide player character (beamed into rocket)
    if (this.player) {
      this.player.clearDestination();
      const playerPos = this.player.getPosition();

      // Energy beam up visual effect
      const beamG = this.add.graphics();
      beamG.setDepth(100);
      beamG.fillStyle(0x38bdf8, 0.7);
      beamG.fillRect(playerPos.x - 12, playerPos.y - 100, 24, 100);
      beamG.lineStyle(2, 0x67e8f9, 1);
      beamG.strokeRect(playerPos.x - 12, playerPos.y - 100, 24, 100);

      this.tweens.add({
        targets: beamG,
        alpha: 0,
        scaleY: 0,
        duration: 450,
        onComplete: () => beamG.destroy(),
      });

      (this.player.getPhaserGameObject() as Phaser.GameObjects.Container).setVisible(false);
    }

    // 3. Smoothly pan camera to launchpad
    this.cameras.main.pan(beaconX, 360, 700, 'Power2');

    // 4. Create Flying Rocket Container at launchpad
    const rocketContainer = this.add.container(beaconX, launchPadY);
    rocketContainer.setDepth(480);

    const rocketG = this.add.graphics();
    rocketContainer.add(rocketG);

    // Draw Animated Rocket with Flame Thrusters
    const drawRocket = (thrusterPower: number = 0) => {
      rocketG.clear();

      // Fire & Thruster Flame Plume (blasting downwards)
      if (thrusterPower > 0) {
        const flameHeight = 30 + thrusterPower * 55 + Math.random() * 18;
        const flameWidth = 20 + Math.random() * 8;

        // Outer Red/Orange Flame Plume
        rocketG.fillStyle(0xef4444, 0.95);
        rocketG.fillTriangle(-flameWidth / 2, 8, flameWidth / 2, 8, 0, 8 + flameHeight);

        // Core Bright Yellow Flame
        rocketG.fillStyle(0xf59e0b, 1);
        rocketG.fillTriangle(-flameWidth * 0.35, 8, flameWidth * 0.35, 8, 0, 8 + flameHeight * 0.72);

        // White Hot Thruster Core
        rocketG.fillStyle(0xffffff, 1);
        rocketG.fillTriangle(-flameWidth * 0.2, 8, flameWidth * 0.2, 8, 0, 8 + flameHeight * 0.45);

        // Glowing Cyan Plasma Discharge Ring
        rocketG.fillStyle(0x38bdf8, 0.85);
        rocketG.fillCircle(0, 8 + flameHeight * 0.85, 7 + Math.random() * 6);
      }

      // Retracting Landing Feet Clamps
      const gearOffset = Math.max(0, 10 - thrusterPower * 10);
      rocketG.fillStyle(0x475569, 1);
      rocketG.fillRect(-30, 2 + gearOffset, 6, 10);
      rocketG.fillRect(24, 2 + gearOffset, 6, 10);

      // Main Rocket Fuselage
      rocketG.fillStyle(0xf8fafc, 1);
      rocketG.fillTriangle(0, -55, -20, 8, 20, 8);
      rocketG.lineStyle(2, 0xcbd5e1, 1);
      rocketG.strokeTriangle(0, -55, -20, 8, 20, 8);

      // Blue Stabilizer Wings
      rocketG.fillStyle(0x0284c7, 1);
      rocketG.fillTriangle(-20, -10, -32, 10, -16, 10);
      rocketG.fillTriangle(20, -10, 32, 10, 16, 10);

      // Cockpit Window
      rocketG.fillStyle(0x38bdf8, 1);
      rocketG.fillCircle(0, -26, 8);
      rocketG.lineStyle(1.5, 0xffffff, 1);
      rocketG.strokeCircle(0, -26, 8);
    };

    drawRocket(0.1);

    // 5. Smoke Clouds on Launchpad
    for (let i = 0; i < 14; i++) {
      const smoke = this.add.graphics();
      smoke.fillStyle(0xe2e8f0, 0.75);
      smoke.fillCircle(0, 0, Phaser.Math.Between(15, 32));
      smoke.setPosition(beaconX + Phaser.Math.Between(-45, 45), launchPadY + 12);
      smoke.setDepth(470);

      this.tweens.add({
        targets: smoke,
        x: smoke.x + Phaser.Math.Between(-70, 70),
        y: smoke.y - Phaser.Math.Between(10, 35),
        scale: 2.8,
        alpha: 0,
        duration: 1900,
        delay: i * 70,
        ease: 'Quad.easeOut',
        onComplete: () => smoke.destroy(),
      });
    }

    // 6. Cinematic Header Banner
    const { width, height } = this.scale;
    const bannerContainer = this.add.container(width / 2, 75);
    bannerContainer.setDepth(700);
    bannerContainer.setScrollFactor(0);

    const bannerBg = this.add.rectangle(0, 0, 520, 68, 0x0f172a, 0.94);
    bannerBg.setStrokeStyle(2, 0x38bdf8);

    const bannerText1 = this.add.text(0, -12, '🚀 ¡DESPEGANDO DE LA SUPERFICIE!', {
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#f59e0b',
    }).setOrigin(0.5);

    const bannerText2 = this.add.text(0, 12, `✨ RUMBO A: ${nextPlanetName.toUpperCase()}`, {
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#38bdf8',
    }).setOrigin(0.5);

    bannerContainer.add([bannerBg, bannerText1, bannerText2]);
    bannerContainer.setScale(0.85);

    this.tweens.add({
      targets: bannerContainer,
      scale: 1,
      duration: 300,
      ease: 'Back.easeOut',
    });

    // 7. Continuous Thruster Flame Loop
    let currentPower = 0.2;
    const fireInterval = this.time.addEvent({
      delay: 45,
      loop: true,
      callback: () => {
        drawRocket(currentPower);

        // Trailing sparks & flame drops behind rocket
        if (currentPower > 0.25) {
          const p = this.add.graphics();
          const pColor = Phaser.Utils.Array.GetRandom([0xef4444, 0xf59e0b, 0xffffff, 0x38bdf8]);
          p.fillStyle(pColor, 1);
          p.fillCircle(0, 0, Phaser.Math.Between(4, 9));
          p.setPosition(rocketContainer.x + Phaser.Math.Between(-8, 8), rocketContainer.y + 15);
          p.setDepth(475);

          this.tweens.add({
            targets: p,
            y: p.y + Phaser.Math.Between(40, 100),
            x: p.x + Phaser.Math.Between(-25, 25),
            alpha: 0,
            scale: 0.1,
            duration: 450,
            ease: 'Quad.easeOut',
            onComplete: () => p.destroy(),
          });
        }
      },
    });

    // 8. Phase 1: Camera Rumble & Pre-Ignition (0.6s)
    this.cameras.main.shake(2200, 0.015);

    this.tweens.add({
      targets: { p: 0.2 },
      p: 1.0,
      duration: 600,
      onUpdate: (tween) => {
        currentPower = tween.getValue();
        rocketContainer.x = beaconX + Math.sin(this.time.now * 0.09) * 3.5;
      },
      onComplete: () => {
        // Phase 2: Vertical Rocket Acceleration into Deep Space
        this.tweens.add({
          targets: rocketContainer,
          y: -480,
          duration: 1900,
          ease: 'Cubic.easeIn',
          onUpdate: () => {
            if (rocketContainer.y > 100) {
              this.cameras.main.scrollY = Math.max(-200, rocketContainer.y - height / 2);
            }
          },
          onComplete: () => {
            fireInterval.destroy();

            // Phase 3: Smooth Screen Fade Out
            this.cameras.main.fadeOut(800, 9, 13, 22);
            this.cameras.main.once('camerafadeoutcomplete', () => {
              if (targetScene === 'GameplayScene') {
                this.scene.start('GameplayScene', {
                  planetIndex: targetPlanetIndex,
                  unlockedPlanets: this.unlockedPlanets,
                });
              } else {
                this.scene.start('PlanetSelectScene', {
                  unlockedPlanets: this.unlockedPlanets,
                });
              }
            });
          },
        });
      },
    });
  }

  private spawnParticleBurst(x: number, y: number, color: number): void {
    for (let i = 0; i < 14; i++) {
      const angle = (i * Math.PI * 2) / 14;
      const speed = Phaser.Math.Between(60, 150);
      const dot = this.add.graphics();
      dot.fillStyle(color, 1);
      dot.fillCircle(0, 0, 4);
      dot.setPosition(x, y);

      this.tweens.add({
        targets: dot,
        x: x + Math.cos(angle) * speed,
        y: y + Math.sin(angle) * speed,
        alpha: 0,
        scale: 0.1,
        duration: 500,
        ease: 'Quad.easeOut',
        onComplete: () => dot.destroy(),
      });
    }
  }

  private spawnFloatingText(x: number, y: number, msg: string): void {
    const text = this.add.text(x, y - 10, msg, {
      fontSize: '16px',
      fontStyle: 'bold',
      color: '#38bdf8',
    }).setOrigin(0.5);

    this.tweens.add({
      targets: text,
      y: y - 50,
      alpha: 0,
      duration: 800,
      ease: 'Cubic.easeOut',
      onComplete: () => text.destroy(),
    });
  }

  public setViewMode(mode: CompositorViewMode): void {
    if (this.dichopticRenderer) {
      this.dichopticRenderer.setViewMode(mode);
    }
  }

  public toggleDiagnosticMode(): void {
    if (!this.dichopticRenderer) return;
    const current = this.dichopticRenderer.getViewMode();
    const nextMode: CompositorViewMode = current === 'ANAGLYPH' ? 'DIAGNOSTIC_SPLIT' : 'ANAGLYPH';
    this.dichopticRenderer.setViewMode(nextMode);
    this.showToast(`[DIAGNOSTICS] View Mode: ${nextMode}`);
  }

  public fireLaserWeapon(): void {
    if (this.isVictoryActive || this.isPlayerDying || !this.player) return;

    const now = this.time.now;

    // Check if currently overheated
    if (this.isOverheated) {
      if (now >= this.overheatEndTime) {
        this.isOverheated = false;
        this.consecutiveShots = 0;
        this.updateWeaponButtonUI();
      } else {
        const remainingSec = Math.ceil((this.overheatEndTime - now) / 1000);
        this.showToast(`🔥 ¡ARMA SOBRECALENTADA! Espera ${Math.max(1, remainingSec)}s...`);
        return;
      }
    }

    // Normal fire rate delay (180ms minimum)
    if (now - this.lastLaserFireTime < 180) return;
    this.lastLaserFireTime = now;

    // Track continuous rapid shots (reset count if pause > 1200ms)
    if (now - this.lastShotTimestamp < 1200) {
      this.consecutiveShots += 1;
    } else {
      this.consecutiveShots = 1;
    }
    this.lastShotTimestamp = now;

    // Trigger Cuphead Finger Gun pose on player character
    this.player.triggerShootPose(0.45);

    SoundSystem.getInstance().playLaserShot();

    const pPos = this.player.getPosition();
    const isRight = this.player.isFacingRight();
    const dir = isRight ? 1 : -1;

    const laserG = this.add.graphics();
    laserG.setDepth(480);

    // Cyan Outer Beam
    laserG.fillStyle(0x38bdf8, 0.95);
    laserG.fillRoundedRect(-16, -4, 32, 8, 3);

    // Gold Inner Plasma
    laserG.fillStyle(0xfbbf24, 1);
    laserG.fillRoundedRect(-12, -2, 24, 4, 2);

    // White Hot Spark Tip
    laserG.fillStyle(0xffffff, 1);
    laserG.fillCircle(dir * 14, 0, 4);

    const startX = pPos.x + dir * 38; // Originates from fingertip on facing side
    const startY = pPos.y - 18;
    laserG.setPosition(startX, startY);

    this.laserProjectiles.push({
      graphics: laserG,
      x: startX,
      y: startY,
      vx: dir * 980,
      distance: 0,
    });

    this.spawnParticleBurst(startX, startY, 0x38bdf8);

    // Check continuous shots limit before Overheat (3s lockout)
    const maxShots = ShopManager.getInstance().getMaxShotsBeforeOverheat();
    if (this.consecutiveShots >= maxShots) {
      this.isOverheated = true;
      this.overheatEndTime = now + 3000;
      this.showToast(`🔥 ¡${maxShots} DISPAROS CONTINUOS! ¡ARMA SOBRECALENTADA (3s)!`);
      this.spawnParticleBurst(startX, startY, 0xef4444);
    }

    this.updateWeaponButtonUI();
  }

  private updateWeaponButtonUI(): void {
    if (!this.hudWeaponText || !this.hudWeaponBg) return;

    const maxShots = ShopManager.getInstance().getMaxShotsBeforeOverheat();

    if (this.isOverheated) {
      const rem = Math.max(0, Math.ceil((this.overheatEndTime - this.time.now) / 1000));
      this.hudWeaponText.setText(`🔥 CALIENTE (${rem}s)`);
      this.hudWeaponBg.setFillStyle(0xef4444, 0.95);
      this.hudWeaponBg.setStrokeStyle(2.5, 0xfca5a5);
    } else if (this.consecutiveShots > 0) {
      this.hudWeaponText.setText(`🔥 DISPARAR (${this.consecutiveShots}/${maxShots})`);
      if (this.consecutiveShots >= Math.floor(maxShots * 0.7)) {
        this.hudWeaponBg.setFillStyle(0xeab308, 0.95);
        this.hudWeaponBg.setStrokeStyle(2.5, 0xfde047);
      } else {
        this.hudWeaponBg.setFillStyle(0xd97706, 0.95);
        this.hudWeaponBg.setStrokeStyle(2.5, 0xfbbf24);
      }
    } else {
      this.hudWeaponText.setText('💥 DISPARAR 👉');
      this.hudWeaponBg.setFillStyle(0xd97706, 0.95);
      this.hudWeaponBg.setStrokeStyle(2.5, 0xfbbf24);
    }
  }

  private disintegrateEnemy(enemy: EnemyEntity): void {
    const ePos = enemy.getPosition();
    const enemyX = ePos.x;
    const enemyY = ePos.y;

    SoundSystem.getInstance().playDisintegrateSound();

    // Fade and stretch enemy container
    const enemyGo = enemy.getPhaserGameObject() as Phaser.GameObjects.Container;
    if (enemyGo) {
      this.tweens.add({
        targets: enemyGo,
        alpha: 0,
        scaleY: 1.35,
        scaleX: 0.65,
        duration: 500,
        ease: 'Quad.easeOut',
        onComplete: () => {
          enemyGo.destroy();
        },
      });
    }

    // Thanos Snap Ash Dust Particles (NO BLOOD)
    const ashColors = [0x334155, 0x475569, 0x94a3b8, 0xf59e0b, 0x64748b, 0xc084fc];
    for (let i = 0; i < 48; i++) {
      const offsetX = Phaser.Math.Between(-28, 28);
      const offsetY = Phaser.Math.Between(-35, 15);
      const particle = this.add.graphics();
      const pColor = Phaser.Utils.Array.GetRandom(ashColors);

      particle.fillStyle(pColor, Phaser.Math.FloatBetween(0.8, 1.0));
      particle.fillCircle(0, 0, Phaser.Math.Between(2, 5));
      particle.setPosition(enemyX + offsetX, enemyY + offsetY);
      particle.setDepth(450);

      const floatY = Phaser.Math.Between(45, 125);
      const floatX = Phaser.Math.Between(-40, 40);
      const dur = Phaser.Math.Between(750, 1350);

      this.tweens.add({
        targets: particle,
        x: enemyX + offsetX + floatX,
        y: enemyY + offsetY - floatY,
        alpha: 0,
        scale: 0.1,
        duration: dur,
        delay: Phaser.Math.Between(0, 150),
        ease: 'Quad.easeOut',
        onComplete: () => particle.destroy(),
      });
    }

    const earnedCrystals = enemy.enemyType === 'boss_crystal_lord' ? 100 : 25;
    ShopManager.getInstance().addCrystals(earnedCrystals);
    this.spawnFloatingText(enemyX, enemyY - 20, '✨ DESVANECIDO EN POLVO');
    this.spawnFloatingText(enemyX, enemyY - 45, `+${earnedCrystals} 💎 CRISTALES`);

    if (enemy.enemyType === 'boss_crystal_lord') {
      this.completeObjective('defeat_boss');
      this.showToast('👑 ¡EL SEÑOR DE CRISTAL SE HA DESVANECIDO EN POLVO!');
    } else {
      this.showToast(`✨ ¡${enemy.enemyName} se desvaneció en polvo!`);
    }
  }

  private updateHealthBarUI(): void {
    if (!this.hudHealthBarFill || !this.hudHealthText) return;

    const maxW = 144;
    const barH = 20;
    const ratio = Phaser.Math.Clamp(this.playerHp / this.playerMaxHp, 0, 1);
    const currentW = Math.max(0, maxW * ratio);

    this.hudHealthBarFill.clear();

    let barColor = 0x22c55e;
    if (ratio <= 0.25) {
      barColor = 0xef4444;
    } else if (ratio <= 0.5) {
      barColor = 0xf59e0b;
    }

    if (currentW > 0) {
      this.hudHealthBarFill.fillStyle(barColor, 0.95);
      this.hudHealthBarFill.fillRoundedRect(-72, -10, currentW, barH, 4);

      this.hudHealthBarFill.fillStyle(0xffffff, 0.25);
      this.hudHealthBarFill.fillRoundedRect(-72, -10, currentW, barH / 2, 3);
    }

    this.hudHealthText.setText(`❤️ ${Math.max(0, Math.ceil(this.playerHp))} / ${this.playerMaxHp}`);
  }

  public damagePlayer(amount: number, enemyName: string): void {
    if (this.isPlayerDying || this.isPlayerInvulnerable || this.isVictoryActive) return;

    if (this.hasShield) {
      this.hasShield = false;
      this.showToast('🛡️ ¡EL ESCUDO ABSORBIÓ EL ATAQUE ENEMY!');
      SoundSystem.getInstance().playIncorrectClick();
      this.triggerPlayerIFrames(1000);
      return;
    }

    this.playerHp = Math.max(0, this.playerHp - amount);
    this.updateHealthBarUI();

    SoundSystem.getInstance().playIncorrectClick();
    this.cameras.main.shake(250, 0.015);

    const pPos = this.player.getPosition();
    this.spawnParticleBurst(pPos.x, pPos.y, 0xef4444);
    this.spawnFloatingText(pPos.x, pPos.y - 20, `💥 -${amount} HP!`);

    if (this.playerHp <= 0) {
      this.disintegratePlayer(enemyName);
    } else {
      this.showToast(`⚠️ ¡DAÑO POR ${enemyName.toUpperCase()}! (-${amount} HP)`);
      this.triggerPlayerIFrames(1200);
    }
  }

  private triggerPlayerIFrames(durationMs: number): void {
    this.isPlayerInvulnerable = true;
    const playerGo = this.player?.getPhaserGameObject() as Phaser.GameObjects.Container;

    if (playerGo) {
      this.tweens.add({
        targets: playerGo,
        alpha: 0.3,
        duration: 120,
        yoyo: true,
        repeat: Math.floor(durationMs / 240),
        onComplete: () => {
          playerGo.setAlpha(1);
          this.isPlayerInvulnerable = false;
        },
      });
    } else {
      this.time.delayedCall(durationMs, () => {
        this.isPlayerInvulnerable = false;
      });
    }
  }

  private disintegratePlayer(killerName: string): void {
    this.isPlayerDying = true;
    if (this.player) {
      this.player.clearDestination();
    }

    const pPos = this.player.getPosition();
    const px = pPos.x;
    const py = pPos.y;

    SoundSystem.getInstance().playDisintegrateSound();
    this.cameras.main.shake(600, 0.02);

    const playerGo = this.player.getPhaserGameObject() as Phaser.GameObjects.Container;
    if (playerGo) {
      this.tweens.add({
        targets: playerGo,
        alpha: 0,
        scaleY: 1.35,
        scaleX: 0.65,
        duration: 600,
        ease: 'Quad.easeOut',
      });
    }

    // Thanos Snap Ash Dust Particles for Explorer
    const ashColors = [0x38bdf8, 0x334155, 0x475569, 0xef4444, 0xf59e0b, 0xffffff];
    for (let i = 0; i < 54; i++) {
      const offsetX = Phaser.Math.Between(-28, 28);
      const offsetY = Phaser.Math.Between(-35, 15);
      const particle = this.add.graphics();
      const pColor = Phaser.Utils.Array.GetRandom(ashColors);

      particle.fillStyle(pColor, Phaser.Math.FloatBetween(0.8, 1.0));
      particle.fillCircle(0, 0, Phaser.Math.Between(2, 6));
      particle.setPosition(px + offsetX, py + offsetY);
      particle.setDepth(480);

      const floatY = Phaser.Math.Between(50, 140);
      const floatX = Phaser.Math.Between(-45, 45);
      const dur = Phaser.Math.Between(800, 1450);

      this.tweens.add({
        targets: particle,
        x: px + offsetX + floatX,
        y: py + offsetY - floatY,
        alpha: 0,
        scale: 0.1,
        duration: dur,
        delay: Phaser.Math.Between(0, 180),
        ease: 'Quad.easeOut',
        onComplete: () => particle.destroy(),
      });
    }

    this.spawnFloatingText(px, py - 30, '💀 EXPLORADOR DESVANECIDO EN POLVO');
    this.showToast(`💀 ¡EXPLORADOR ELIMINADO POR ${killerName.toUpperCase()}!`);

    // Show Game Over Overlay after disintegration animation finishes
    this.time.delayedCall(1200, () => {
      this.showGameOverOverlay(killerName);
    });
  }

  private showGameOverOverlay(killerName: string): void {
    const { width, height } = this.scale;

    // Overlay Container on HUD layer (depth 850)
    const container = this.add.container(width / 2, height / 2);
    container.setDepth(850);
    container.setScrollFactor(0);

    // Dark Translucent Glass Screen Cover
    const bg = this.add.rectangle(0, 0, width, height, 0x030712, 0.88);
    bg.setInteractive(); // Block clicks below

    // Central Card
    const cardW = 500;
    const cardH = 340;
    const cardBg = this.add.rectangle(0, 0, cardW, cardH, 0x0f172a, 0.98);
    cardBg.setStrokeStyle(3, 0xef4444);

    // Glowing Crimson Header Badge
    const skullIcon = this.add.text(0, -115, '💀', { fontSize: '42px' }).setOrigin(0.5);

    const titleText = this.add.text(0, -68, '¡HAS PERDIDO!', {
      fontSize: '28px',
      fontStyle: 'bold',
      color: '#ef4444',
    }).setOrigin(0.5);

    const planetsList = GameConfig.gameplay.planets;
    const currentPlanet = planetsList[this.planetIndex % planetsList.length];
    const descText = this.add.text(
      0,
      -20,
      `Tu explorador fue eliminado por ${killerName.toUpperCase()} en ${currentPlanet.name}.\n¡Misión fallida! Tu progreso se reiniciará al Nivel 1.`,
      {
        fontSize: '14px',
        color: '#e2e8f0',
        align: 'center',
        wordWrap: { width: cardW - 60 },
      }
    ).setOrigin(0.5);

    // Countdown Text
    let secondsLeft = 5;
    const timerText = this.add.text(0, 32, `⏱️ Volviendo a selección de niveles en: ${secondsLeft}s`, {
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#fde047',
    }).setOrigin(0.5);

    // Glowing Button to Go to Level Select Immediately
    const btnContainer = this.add.container(0, 100);
    const btnBg = this.add.rectangle(0, 0, 340, 48, 0xd97706, 1);
    btnBg.setStrokeStyle(2, 0xfde047);
    btnBg.setInteractive({ useHandCursor: true });

    const btnText = this.add.text(0, 0, '🚀 IR A NIVELES AHORA (NIVEL 1)', {
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);

    btnContainer.add([btnBg, btnText]);

    btnBg.on('pointerover', () => {
      btnBg.setFillStyle(0xb45309, 1);
      btnContainer.setScale(1.04);
    });
    btnBg.on('pointerout', () => {
      btnBg.setFillStyle(0xd97706, 1);
      btnContainer.setScale(1.0);
    });

    let hasRedirected = false;

    const goToLevelSelect = () => {
      if (hasRedirected) return;
      hasRedirected = true;

      SoundSystem.getInstance().playIncorrectClick();
      this.cameras.main.fadeOut(500, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('PlanetSelectScene', {
          unlockedPlanets: 1,
          forceReset: true,
        });
      });
    };

    btnBg.on('pointerdown', goToLevelSelect);

    // 5-Second Countdown Timer
    this.time.addEvent({
      delay: 1000,
      repeat: 4,
      callback: () => {
        if (hasRedirected) return;
        secondsLeft--;
        if (secondsLeft > 0) {
          timerText.setText(`⏱️ Volviendo a selección de niveles en: ${secondsLeft}s`);
        } else {
          timerText.setText('⏱️ Volviendo a selección de niveles...');
          goToLevelSelect();
        }
      },
    });

    container.add([bg, cardBg, skullIcon, titleText, descText, timerText, btnContainer]);
    container.setScale(0.8);
    container.setAlpha(0);

    this.tweens.add({
      targets: container,
      scale: 1,
      alpha: 1,
      duration: 350,
      ease: 'Back.easeOut',
    });
  }

  private spawnEnemyProjectile(attack: EnemyAttackData): void {
    const dx = attack.targetX - attack.x;
    const dy = attack.targetY - attack.y;
    const len = Math.hypot(dx, dy) || 1;
    const vx = (dx / len) * attack.speed;
    const vy = (dy / len) * attack.speed;

    const g = this.add.graphics();
    g.setPosition(attack.x, attack.y);

    if (attack.projectileType === 'crystal_spike') {
      // Sharp crimson spike
      g.fillStyle(attack.color, 1);
      g.fillTriangle(-8, -4, 12, 0, -8, 4);
      g.lineStyle(1.5, 0xffffff, 0.9);
      g.strokeTriangle(-8, -4, 12, 0, -8, 4);
    } else if (attack.projectileType === 'star_blade') {
      // Purple Crescent Blade Wave
      g.fillStyle(attack.color, 1);
      g.fillCircle(0, 0, 7);
      g.lineStyle(2, 0xf0abfc, 1);
      g.strokeCircle(0, 0, 9);
    } else if (attack.projectileType === 'shock_orb') {
      // Heavy Orange Energy Sphere
      g.fillStyle(attack.color, 1);
      g.fillCircle(0, 0, 9);
      g.fillStyle(0xfde047, 0.9);
      g.fillCircle(-2, -2, 4);
      g.lineStyle(2, 0xffffff, 0.9);
      g.strokeCircle(0, 0, 9);
    } else if (attack.projectileType === 'boss_orb') {
      // Giant Dark Crystal Boss Orb
      g.fillStyle(attack.color, 1);
      g.fillCircle(0, 0, 13);
      g.fillStyle(0xf472b6, 1);
      g.fillCircle(-3, -3, 5);
      g.lineStyle(2, 0xfbbf24, 1);
      g.strokeCircle(0, 0, 13);
    } else if (attack.projectileType === 'photon_beam') {
      // Cyan Photon Laser Beam
      g.fillStyle(attack.color, 1);
      g.fillRoundedRect(-12, -3, 24, 6, 3);
      g.fillStyle(0xffffff, 1);
      g.fillRoundedRect(-8, -1.5, 16, 3, 1.5);
    } else {
      // Default Plasma Laser Bullet
      g.fillStyle(attack.color, 1);
      g.fillCircle(0, 0, 6);
      g.fillStyle(0xffffff, 0.9);
      g.fillCircle(-2, -2, 2.5);
    }

    const angle = Math.atan2(vy, vx);
    g.setRotation(angle);

    this.enemyProjectiles.push({
      graphics: g,
      x: attack.x,
      y: attack.y,
      vx,
      vy,
      weaponName: attack.weaponName,
      damage: attack.damage,
      distance: 0,
    });

    SoundSystem.getInstance().playLaserShot();
  }

  update(time: number, delta: number): void {
    const { width } = this.scale;

    // Overheat countdown & streak cooling logic
    if (this.isOverheated) {
      if (time >= this.overheatEndTime) {
        this.isOverheated = false;
        this.consecutiveShots = 0;
        this.showToast('❄️ ¡Arma enfriada! Lista para disparar');
        this.updateWeaponButtonUI();
      } else {
        this.updateWeaponButtonUI();
      }
    } else if (this.consecutiveShots > 0 && time - this.lastShotTimestamp > 1200) {
      this.consecutiveShots = 0;
      this.updateWeaponButtonUI();
    }

    // 1. Update Player position & anim
    if (this.player) {
      this.player.update(delta, this.worldWidth, this.worldHeight);

      // Check Zone name based on player coordinates
      const pPos = this.player.getPosition();
      let newZone = 'Landing Zone';
      if (pPos.x > 700 && pPos.x <= 1950) newZone = 'Stardust Valley';
      if (pPos.x > 1950 && pPos.x <= 2450) newZone = 'Energy Outpost';
      if (pPos.x > 2450) newZone = 'Crystal Cavern';

      if (newZone !== this.currentZoneName) {
        this.currentZoneName = newZone;
        this.hudZoneText.setText(`📍 Zone: ${newZone}`);
        this.showToast(`📍 Entering ${newZone}`);

        // Telemetry RECORD AREA_ENTERED
        TelemetryService.getInstance().record('AREA_ENTERED', {
          planetId: this.currentPlanet.id,
          areaName: newZone,
          timestamp: Date.now(),
        });
      }

      // Check proximity prompts and auto-interact for power cells and crystals
      this.npcs.forEach((npc) => {
        const dist = Phaser.Math.Distance.Between(pPos.x, pPos.y, npc.getPosition().x, npc.getPosition().y);
        npc.setPromptVisible(dist <= 75);
        npc.update(delta);
      });

      this.interactiveObjects.forEach((io) => {
        const dist = Phaser.Math.Distance.Between(pPos.x, pPos.y, io.getPosition().x, io.getPosition().y);
        if (dist <= 45 && io.objectType === 'power_cell' && !io.isActivated) {
          this.handleObjectInteraction(io);
        }
        io.setPromptVisible(dist <= 75);
        io.update(delta);
      });

      // Check powerup collections
      this.powerups.forEach((pup) => {
        if (!pup.isCollected) {
          pup.update(delta / 1000);
          const dist = Phaser.Math.Distance.Between(pPos.x, pPos.y, pup.getPosition().x, pup.getPosition().y);
          if (dist <= 50) {
            pup.collect();
            SoundSystem.getInstance().playTrialComplete();

            if (pup.powerupType === 'shield') {
              this.hasShield = true;
              this.showToast('🛡️ ¡ESCUDO ACTIVADO! Protege contra 1 golpe');
            } else if (pup.powerupType === 'magnet') {
              this.hasMagnet = true;
              this.showToast('🧲 ¡IMÁN DE CRISTALES ACTIVADO!');
            } else if (
              pup.powerupType === 'akm' ||
              pup.powerupType === 'mp40' ||
              pup.powerupType === 'plasma_rifle' ||
              pup.powerupType === 'blaster_cannon' ||
              pup.powerupType === 'light_shot'
            ) {
              this.hasLightShot = true;
              this.showToast(`🔫 ¡EQUIPADO: ${pup.label.toUpperCase()}! Pulsa [DISPARAR ➔] para ráfaga frontal`);
            } else if (pup.powerupType === 'dash') {
              this.showToast('⚡ ¡IMPULSO RÁPIDO DESBLOQUEADO!');
            } else if (pup.powerupType === 'double_jump') {
              this.showToast('⏫ ¡SALTO DOBLE ACTIVADO!');
            }

            // Restore health on powerup pick up
            this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 20);
            this.updateHealthBarUI();
          }
        }
      });

      // Update Laser Projectiles & Check Collision against Enemies
      for (let i = this.laserProjectiles.length - 1; i >= 0; i--) {
        const proj = this.laserProjectiles[i];
        const step = proj.vx * (delta / 1000);
        proj.x += step;
        proj.distance += Math.abs(step);
        proj.graphics.setPosition(proj.x, proj.y);

        let hit = false;
        for (const enemy of this.enemies) {
          if (!enemy.isDefeated) {
            const ePos = enemy.getPosition();
            const dist = Phaser.Math.Distance.Between(proj.x, proj.y, ePos.x, ePos.y);
            if (dist < 42) {
              hit = true;
              this.spawnParticleBurst(proj.x, proj.y, 0x38bdf8);
              const dmg = ShopManager.getInstance().getLaserDamage();
              const killed = enemy.takeDamage(dmg);
              if (killed) {
                this.disintegrateEnemy(enemy);
              } else {
                this.showToast(`💥 ¡Impacto en ${enemy.enemyName}! (HP: ${enemy.hp}/${enemy.maxHp})`);
              }
              break;
            }
          }
        }

        if (hit || proj.distance > 850) {
          proj.graphics.destroy();
          this.laserProjectiles.splice(i, 1);
        }
      }

      // Enemy updates, attacks & contact check - cause damage to explorer
      this.enemies.forEach((enemy) => {
        if (!enemy.isDefeated) {
          const attacks = enemy.update(delta / 1000, pPos.x, pPos.y);
          if (attacks && Array.isArray(attacks)) {
            attacks.forEach((atk) => this.spawnEnemyProjectile(atk));
          }

          const ePos = enemy.getPosition();
          const dist = Phaser.Math.Distance.Between(pPos.x, pPos.y, ePos.x, ePos.y);

          // Contact check: damage the explorer if in range and not invulnerable/dying
          if (dist <= 42 && !this.isPlayerDying && !this.isPlayerInvulnerable) {
            const dmg = enemy.enemyType === 'boss_crystal_lord' ? 35 : 25;
            this.damagePlayer(dmg, enemy.enemyName);
          }
        }
      });

      // Update Enemy Projectiles
      for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
        const proj = this.enemyProjectiles[i];
        const dtSec = delta / 1000;
        proj.x += proj.vx * dtSec;
        proj.y += proj.vy * dtSec;
        proj.distance += Math.hypot(proj.vx * dtSec, proj.vy * dtSec);
        proj.graphics.setPosition(proj.x, proj.y);

        // Check collision with player
        const distToPlayer = Phaser.Math.Distance.Between(proj.x, proj.y, pPos.x, pPos.y);
        if (distToPlayer <= 36 && !this.isPlayerDying && !this.isPlayerInvulnerable) {
          this.spawnParticleBurst(proj.x, proj.y, 0xef4444);
          this.damagePlayer(proj.damage, proj.weaponName);
          this.showToast(`💥 ¡Ataque de ${proj.weaponName}! (-${proj.damage} HP)`);
          proj.graphics.destroy();
          this.enemyProjectiles.splice(i, 1);
          continue;
        }

        if (proj.distance > 750) {
          proj.graphics.destroy();
          this.enemyProjectiles.splice(i, 1);
        }
      }

      // Magnet pull for crystals
      this.targetCrystals.forEach((crystal) => {
        if (!crystal.isSelected) {
          const cPos = crystal.getPosition();
          const dist = Phaser.Math.Distance.Between(pPos.x, pPos.y, cPos.x, cPos.y);

          if (this.hasMagnet && dist < 280) {
            // Magnet pulls crystal toward player
            const dx = pPos.x - cPos.x;
            const dy = pPos.y - cPos.y;
            crystal.setPosition(cPos.x + dx * 0.08, cPos.y + dy * 0.08);
          }

          if (dist <= 45) {
            this.collectCrystal(crystal);
          }
        }
      });
    }


    // Sort dichoptic objects by Y coordinate for 2.5D visual depth (preserving background sky/ground at index 0 and 1)
    if (this.dichopticObjects.length > 2) {
      const bgObjects = this.dichopticObjects.slice(0, 2);
      const gameplayObjs = this.dichopticObjects.slice(2);
      gameplayObjs.sort((a, b) => a.getPosition().y - b.getPosition().y);
      this.dichopticObjects = [...bgObjects, ...gameplayObjs];
    }

    // 2. Render Dichoptic Anaglyph Pipeline with active camera scroll
    if (this.dichopticRenderer) {
      this.dichopticRenderer.render(
        this.dichopticObjects,
        this.currentPlanet.bgColor,
        this.cameras.main.scrollX,
        this.cameras.main.scrollY
      );
    }
  }
}
