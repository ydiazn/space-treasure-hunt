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
import { TutorialModeManager } from '../systems/TutorialModeManager';
import {
  TreasureAchievementManager,
  TreasureAchievement,
} from '../systems/TreasureAchievementManager';
import { AchievementManager } from '../systems/AchievementManager';
import { PlanetConfig } from '../../types';
import { TelemetryService } from '../telemetry/TelemetryService';
import { multiplayerClient } from '../../services/multiplayerClient';
import { deriveSubSeed, mulberry32 } from '../multiplayer/gameRules';

import { isMobilePerfDevice } from '../config/mobilePerf';
import { ParticleFX } from '../graphics/ParticleFX';

export interface MissionObjective {
  id: string;
  text: string;
  completed: boolean;
}

/**
 * Lightweight, forgiving, allocation-free box check replacing exact
 * Liang-Barsky segment-vs-AABB intersection.
 */
function simpleProjectileHitsBox(
  prevX: number,
  prevY: number,
  x: number,
  y: number,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
  pad: number
): boolean {
  const bMinX = minX - pad;
  const bMaxX = maxX + pad;
  const bMinY = minY - pad;
  const bMaxY = maxY + pad;
  const segMinX = prevX < x ? prevX : x;
  const segMaxX = prevX > x ? prevX : x;
  if (segMaxX < bMinX || segMinX > bMaxX) return false;
  const segMinY = prevY < y ? prevY : y;
  const segMaxY = prevY > y ? prevY : y;
  return segMaxY >= bMinY && segMinY <= bMaxY;
}

export class GameplayScene extends Phaser.Scene {
  private dichopticRenderer?: DichopticRenderer;
  private isDiagnosticMode: boolean = false;
  private sessionManager: SessionManager = new SessionManager();
  private dichopticObjects: DichopticObject[] = [];

  // Entities
  private player!: PlayerEntity;
  private npcs: NPCEntity[] = [];
  private interactiveObjects: InteractiveObject[] = [];
  private targetCrystals: TargetEntity[] = [];
  private enemies: EnemyEntity[] = [];
  private powerups: PowerupEntity[] = [];
  private sceneryObjects: ContextObject[] = [];
  private particleFX?: ParticleFX;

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
  private hudHeartGraphics: Phaser.GameObjects.Graphics[] = [];
  private hudHealthText?: Phaser.GameObjects.Text;
  private hudCrystalText?: Phaser.GameObjects.Text;

  private powerCellsCollected: number = 0;
  private totalPowerCellsNeeded: number = 2;
  private gateUnlocked: boolean = false;
  private currentZoneName: string = 'Valle Estelar';
  private isVictoryActive: boolean = false;
  private isLandingSequenceActive: boolean = false;
  private isPaused: boolean = false;
  private pauseModalContainer?: Phaser.GameObjects.Container;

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
  private hudEnergySegmentsGraphics?: Phaser.GameObjects.Graphics;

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

  // Treasure Achievements Visual System
  private achievementQueue: TreasureAchievement[] = [];
  private isShowingAchievement: boolean = false;
  private hudAchievementContainer?: Phaser.GameObjects.Container;
  private hudAchievementText?: Phaser.GameObjects.Text;
  private achievementPanelContainer?: Phaser.GameObjects.Container;

  // Online Co-op Multiplayer State
  private isOnlineMatch: boolean = false;
  private mpPosAccum: number = 0;
  private mpTelAccum: number = 0;
  private lastPlayerX: number = 300;
  private localFacingRight: boolean = true;
  private mpRelayUnsub?: () => void;
  private localScore: number = 0;
  private localCrystalsCollected: number = 0;
  private localEnemiesKilled: number = 0;
  private allyGraphics?: Phaser.GameObjects.Graphics;
  private remoteAstronauts: Map<
    string,
    {
      name: string;
      color: string;
      x: number;
      y: number;
      targetX: number;
      targetY: number;
      facingRight: boolean;
      planetIndex: number;
      labelObj?: Phaser.GameObjects.Text;
    }
  > = new Map();

  constructor() {
    super({ key: 'GameplayScene' });
  }

  init(data?: { planetIndex?: number; unlockedPlanets?: number }): void {
    this.isOnlineMatch = multiplayerClient.isInActiveMatch('space_treasure');
    if (data) {
      if (typeof data.planetIndex === 'number') this.planetIndex = data.planetIndex;
      if (typeof data.unlockedPlanets === 'number') this.unlockedPlanets = data.unlockedPlanets;
    } else if (this.isOnlineMatch) {
      this.planetIndex =
        Math.abs(multiplayerClient.getRoomSeed()) %
        Math.min(4, GameConfig.gameplay.planets.length);
    }
  }

  create(): void {
    this.isOnlineMatch = multiplayerClient.isInActiveMatch('space_treasure');
    const { width, height } = this.scale;
    const planets = GameConfig.gameplay.planets;
    this.currentPlanet = planets[this.planetIndex % planets.length];
    this.planetStartTime = Date.now();
    this.powerCellsCollected = 0;
    this.gateUnlocked = false;
    this.isVictoryActive = false;
    this.isPaused = false;
    this.localScore = 0;
    this.localCrystalsCollected = 0;
    this.localEnemiesKilled = 0;
    this.mpPosAccum = 0;
    this.mpTelAccum = 0;
    this.lastPlayerX = 300;
    this.localFacingRight = true;
    this.remoteAstronauts.forEach((a) => a.labelObj?.destroy());
    this.remoteAstronauts.clear();
    this.consecutiveShots = 0;
    this.isOverheated = false;
    this.overheatEndTime = 0;
    this.playerMaxHp = ShopManager.getInstance().getMaxHp();
    this.playerHp = this.playerMaxHp;
    this.hasShield = ShopManager.getInstance().shieldStart;
    this.isPlayerInvulnerable = false;
    this.isPlayerDying = false;
    this.enemyProjectiles = [];
    this.laserProjectiles = [];
    this.hudHeartGraphics = [];
    this.achievementQueue = [];
    this.isShowingAchievement = false;

    // Full-Color Direct Rendering Mode by default (Anaglyph compositor activated only via [D])
    DichopticObject.directRenderMode = true;
    this.isDiagnosticMode = false;
    this.dichopticRenderer = undefined;
    this.cameras.main.setBackgroundColor(0x06091b);

    this.particleFX = new ParticleFX(this);

    this.events.once('shutdown', () => {
      DichopticObject.directRenderMode = true;
      if (this.dichopticRenderer) {
        this.dichopticRenderer.destroy();
        this.dichopticRenderer = undefined;
      }
      if (this.particleFX) {
        this.particleFX.destroy();
        this.particleFX = undefined;
      }
      if (this.mpRelayUnsub) {
        this.mpRelayUnsub();
        this.mpRelayUnsub = undefined;
      }
      this.remoteAstronauts.forEach((a) => a.labelObj?.destroy());
      this.remoteAstronauts.clear();
      this.allyGraphics?.destroy();
      this.allyGraphics = undefined;
    });

    // 1. Expanded World Bounds & Camera Setup
    this.worldWidth = 3200;
    this.worldHeight = 800;
    this.cameras.main.setBounds(0, 0, this.worldWidth, this.worldHeight);

    // 2. Start Session if needed
    if (!this.sessionManager.getCurrentSession()) {
      this.sessionManager.startNewSession();
    }

    // Start Jumper Music BGM (Waterflame / Geometry Dash)
    if (!SoundSystem.getInstance().isBGMPlaying()) {
      SoundSystem.getInstance().startJumperBGM();
    }

    // 3. Build HUD Overlay
    this.createHUDOverlay(width, height);

    // 4. Build Planet Mission Level
    this.buildPlanetLevel();

    // 5. Camera follows Player smoothly
    if (this.player) {
      const pGo = this.player.getPhaserGameObject() as Phaser.GameObjects.Container;
      this.cameras.main.startFollow(pGo, true, 0.08, 0.08);
    }

    // 6. Input Handling (Convert Screen Pointer to World Coordinates)
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      // Ignore clicks if paused, victory overlay, dying animation, landing sequence, or clicking HUD bar
      if (
        this.isPaused ||
        this.isVictoryActive ||
        this.isPlayerDying ||
        this.isLandingSequenceActive ||
        pointer.y < 60
      ) {
        return;
      }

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

    // Keyboard controls (E for Interact, Space or F for Laser Weapon, W/Up for Jump, P for Pause, D for Diagnostics)
    if (this.input.keyboard) {
      this.input.keyboard.on('keydown-W', () => {
        if (!this.isPaused && this.player) {
          this.player.jump();
        }
      });
      this.input.keyboard.on('keydown-UP', () => {
        if (!this.isPaused && this.player) {
          this.player.jump();
        }
      });
      this.input.keyboard.on('keydown-E', () => {
        if (!this.isPaused) this.handleInteractKey();
      });
      this.input.keyboard.on('keydown-SPACE', () => {
        if (!this.isPaused) this.fireLaserWeapon();
      });
      this.input.keyboard.on('keydown-F', () => {
        if (!this.isPaused) this.fireLaserWeapon();
      });
      this.input.keyboard.on('keydown-P', () => this.togglePause());
      this.input.keyboard.on('keydown-D', () => this.toggleDiagnosticMode());
    }

    // Telemetry RECORD PLANET_STARTED
    TelemetryService.getInstance().record('PLANET_STARTED', {
      planetId: this.currentPlanet.id,
      planetName: this.currentPlanet.name,
      timestamp: Date.now(),
    });

    this.showToast(`🚀 Explorando ${this.currentPlanet.name}`);

    if (this.isOnlineMatch) {
      this.allyGraphics = this.add.graphics().setDepth(215);
      this.setupOnlineCoopRelay();
    } else {
      TutorialModeManager.attachFirstLevelOverlay(this, {
        gameId: 'space_treasure',
        isFirstLevel: this.planetIndex === 0,
        onPauseChange: (paused) => {
          this.isPaused = paused;
        },
      });
    }
  }

  private createHUDOverlay(width: number, height: number): void {
    // Sleek Cosmic Top Arcade HUD Bar
    this.hudHeaderBg = this.add.rectangle(width / 2, 28, width, 56, 0x060b19, 0.9);
    this.hudHeaderBg.setStrokeStyle(1.5, 0x0ea5e9);
    this.hudHeaderBg.setDepth(300);
    this.hudHeaderBg.setScrollFactor(0);

    // Explorer Portrait Frame (Top-Left)
    const portraitG = this.add.graphics();
    portraitG.setDepth(302);
    portraitG.setScrollFactor(0);
    portraitG.fillStyle(0x0f172a, 1);
    portraitG.fillCircle(30, 28, 20);
    portraitG.lineStyle(2, 0x38bdf8, 1);
    portraitG.strokeCircle(30, 28, 20);
    // Mini astronaut face
    portraitG.fillStyle(0xf8fafc, 1);
    portraitG.fillCircle(30, 29, 12);
    portraitG.fillStyle(0x090d16, 1);
    portraitG.fillEllipse(30, 28, 14, 9);
    portraitG.fillStyle(0x38bdf8, 1);
    portraitG.fillCircle(27, 28, 2);
    portraitG.fillCircle(33, 28, 2);
    portraitG.fillStyle(0x0284c7, 1);
    portraitG.fillCircle(19, 29, 3);
    portraitG.fillCircle(41, 29, 3);

    // Title & Current Zone Subtitle
    const headerName = this.planetIndex === 0 ? 'Base Camp Explorer' : this.currentPlanet.name;
    this.hudPlanetTitle = this.add.text(58, 12, headerName, {
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#f8fafc',
    });
    this.hudPlanetTitle.setDepth(302);
    this.hudPlanetTitle.setScrollFactor(0);

    this.currentZoneName = this.currentPlanet.hasBoss
      ? 'Trono del Jefe'
      : this.planetIndex === 0
      ? 'Valle Estelar'
      : this.currentPlanet.subtitle;

    this.hudZoneText = this.add.text(58, 32, `• ${this.currentZoneName}`, {
      fontSize: '11px',
      fontStyle: 'bold',
      color: this.currentPlanet.hasBoss ? '#f97316' : '#38bdf8',
    });
    this.hudZoneText.setDepth(302);
    this.hudZoneText.setScrollFactor(0);

    // Level Pill Badge (⭐ Nivel X)
    const lvlBadge = this.add.graphics();
    lvlBadge.setDepth(302);
    lvlBadge.setScrollFactor(0);
    lvlBadge.fillStyle(0x0b152a, 0.95);
    lvlBadge.fillRoundedRect(240, 14, 90, 28, 14);
    lvlBadge.lineStyle(1.5, 0x38bdf8, 0.9);
    lvlBadge.strokeRoundedRect(240, 14, 90, 28, 14);

    const lvlText = this.add.text(285, 28, `⭐ Nivel ${this.planetIndex + 1}`, {
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#fef08a',
    }).setOrigin(0.5);
    lvlText.setDepth(303);
    lvlText.setScrollFactor(0);

    // 3 Vector Hearts Health Display + Numeric Indicator
    this.hudHeartGraphics = [];
    for (let i = 0; i < 3; i++) {
      const hg = this.add.graphics();
      hg.setPosition(360 + i * 32, 26);
      hg.setDepth(302);
      hg.setScrollFactor(0);
      this.hudHeartGraphics.push(hg);
    }

    this.hudHealthText = this.add.text(448, 28, `${this.playerHp}`, {
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#fda4af',
    }).setOrigin(0, 0.5);
    this.hudHealthText.setDepth(302);
    this.hudHealthText.setScrollFactor(0);
    this.updateHealthBarUI();

    // Center Segmented Green Energy / Laser Charge Bar (⚡ [■ ■ ■ ■ ■])
    const energyX = width / 2 + 52;
    const boltText = this.add.text(energyX - 74, 28, '⚡', {
      fontSize: '18px',
      color: '#4ade80',
    }).setOrigin(0.5);
    boltText.setDepth(302);
    boltText.setScrollFactor(0);

    const energyShell = this.add.graphics();
    energyShell.setDepth(302);
    energyShell.setScrollFactor(0);
    energyShell.fillStyle(0x091122, 0.95);
    energyShell.fillRoundedRect(energyX - 56, 15, 118, 26, 8);
    energyShell.lineStyle(1.8, 0x38bdf8, 0.9);
    energyShell.strokeRoundedRect(energyX - 56, 15, 118, 26, 8);

    this.hudEnergySegmentsGraphics = this.add.graphics();
    this.hudEnergySegmentsGraphics.setPosition(energyX - 51, 20);
    this.hudEnergySegmentsGraphics.setDepth(303);
    this.hudEnergySegmentsGraphics.setScrollFactor(0);

    // Top-Right Achievements Counter Pill (🏆 X/7)
    const achMgr = TreasureAchievementManager.getInstance();
    const totalAchs = achMgr.getAllAchievements().length;
    this.hudAchievementContainer = this.add.container(width - 306, 28);
    this.hudAchievementContainer.setDepth(303);
    this.hudAchievementContainer.setScrollFactor(0);

    const achPillBg = this.add.graphics();
    achPillBg.fillStyle(0x0b152a, 0.96);
    achPillBg.fillRoundedRect(-44, -15, 88, 30, 15);
    achPillBg.lineStyle(1.6, 0xfacc15, 0.95);
    achPillBg.strokeRoundedRect(-44, -15, 88, 30, 15);

    const achHit = this.add
      .rectangle(0, 0, 88, 30, 0x000000, 0)
      .setInteractive({ useHandCursor: true });

    this.hudAchievementText = this.add
      .text(0, 0, `🏆 ${achMgr.getUnlockedCount()}/${totalAchs}`, {
        fontSize: '12.5px',
        fontStyle: 'bold',
        color: '#fde047',
      })
      .setOrigin(0.5);

    this.hudAchievementContainer.add([achPillBg, this.hudAchievementText, achHit]);

    achHit.on('pointerover', () => {
      this.hudAchievementContainer?.setScale(1.06);
    });
    achHit.on('pointerout', () => {
      this.hudAchievementContainer?.setScale(1);
    });
    achHit.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event.stopPropagation();
      SoundSystem.getInstance().playButtonClick();
      if (this.missionPanelContainer.visible) {
        this.missionPanelContainer.setVisible(false);
      }
      if (this.achievementPanelContainer) {
        const nextVis = !this.achievementPanelContainer.visible;
        if (nextVis) this.rebuildAchievementPanel();
        this.achievementPanelContainer.setVisible(nextVis);
      }
    });

    // Top-Right Crystal Counter Pill (💎 Crystals)
    const crystalPill = this.add.graphics();
    crystalPill.setDepth(302);
    crystalPill.setScrollFactor(0);
    crystalPill.fillStyle(0x0b152a, 0.96);
    crystalPill.fillRoundedRect(width - 252, 13, 98, 30, 15);
    crystalPill.lineStyle(1.6, 0x38bdf8, 0.95);
    crystalPill.strokeRoundedRect(width - 252, 13, 98, 30, 15);

    this.hudCrystalText = this.add.text(width - 203, 28, `💎 ${ShopManager.getInstance().crystals}`, {
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#e0f2fe',
    }).setOrigin(0.5);
    this.hudCrystalText.setDepth(303);
    this.hudCrystalText.setScrollFactor(0);

    // Top-Right Icon Buttons: Mission 📋, Contrast ⚙️, Pause ⏸️
    const missionBtn = this.add.container(width - 126, 28);
    missionBtn.setDepth(303);
    missionBtn.setScrollFactor(0);
    const missionCircle = this.add.circle(0, 0, 16, 0x0f1f3d, 0.96);
    missionCircle.setStrokeStyle(1.6, 0x38bdf8);
    missionCircle.setInteractive({ useHandCursor: true });
    const missionIcon = this.add.text(0, 0, '📋', { fontSize: '14px' }).setOrigin(0.5);
    missionBtn.add([missionCircle, missionIcon]);

    const settingsBtn = this.add.container(width - 84, 28);
    settingsBtn.setDepth(303);
    settingsBtn.setScrollFactor(0);
    const settingsCircle = this.add.circle(0, 0, 16, 0x0f1f3d, 0.96);
    settingsCircle.setStrokeStyle(1.6, 0x34d399);
    settingsCircle.setInteractive({ useHandCursor: true });
    const settingsIcon = this.add.text(0, 0, '⚙️', { fontSize: '14px' }).setOrigin(0.5);
    settingsBtn.add([settingsCircle, settingsIcon]);

    settingsCircle.on('pointerover', () => settingsCircle.setFillStyle(0x065f46));
    settingsCircle.on('pointerout', () => settingsCircle.setFillStyle(0x0f1f3d));
    settingsCircle.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event.stopPropagation();
      SoundSystem.getInstance().playButtonClick();
      window.dispatchEvent(new CustomEvent('open-clinical-settings'));
    });

    const pauseBtn = this.add.container(width - 42, 28);
    pauseBtn.setDepth(303);
    pauseBtn.setScrollFactor(0);
    const pauseCircle = this.add.circle(0, 0, 16, 0x0f1f3d, 0.96);
    pauseCircle.setStrokeStyle(1.6, 0x38bdf8);
    pauseCircle.setInteractive({ useHandCursor: true });
    const pauseIcon = this.add.text(0, 0, '⏸️', { fontSize: '13px' }).setOrigin(0.5);
    pauseBtn.add([pauseCircle, pauseIcon]);

    pauseCircle.on('pointerover', () => pauseCircle.setFillStyle(0x1e3a8a));
    pauseCircle.on('pointerout', () => pauseCircle.setFillStyle(0x0f1f3d));
    pauseCircle.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event.stopPropagation();
      this.togglePause();
    });

    // Collapsible Mission Panel Box (Top Right under Mission toggle)
    this.missionPanelContainer = this.add.container(width - 145, 118);
    this.missionPanelContainer.setDepth(350);
    this.missionPanelContainer.setScrollFactor(0);

    const panelBg = this.add.rectangle(0, 0, 260, 112, 0x081022, 0.95);
    panelBg.setStrokeStyle(1.8, 0x38bdf8);

    const panelHeader = this.add.text(-118, -46, '📋 OBJETIVOS DE LA MISIÓN', {
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#38bdf8',
    });

    this.missionPanelContainer.add([panelBg, panelHeader]);
    this.missionPanelContainer.setVisible(false);

    this.achievementPanelContainer = this.add.container(width - 200, 198);
    this.achievementPanelContainer.setDepth(355);
    this.achievementPanelContainer.setScrollFactor(0);
    this.achievementPanelContainer.setVisible(false);
    this.rebuildAchievementPanel();

    missionCircle.on('pointerover', () => missionCircle.setFillStyle(0x1e3a8a));
    missionCircle.on('pointerout', () => missionCircle.setFillStyle(0x0f1f3d));
    missionCircle.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event.stopPropagation();
      if (this.achievementPanelContainer?.visible) {
        this.achievementPanelContainer.setVisible(false);
      }
      const isVis = !this.missionPanelContainer.visible;
      this.missionPanelContainer.setVisible(isVis);
      SoundSystem.getInstance().playButtonClick();
    });

    // Bottom-Center Compact Active Objective Pill
    this.hudObjectiveText = this.add.text(width / 2, height - 24, '🎯 Explorar el planeta', {
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#fde047',
      backgroundColor: '#071022',
      padding: { x: 14, y: 6 },
    }).setOrigin(0.5);
    this.hudObjectiveText.setStroke('#0ea5e9', 2);
    this.hudObjectiveText.setDepth(305);
    this.hudObjectiveText.setScrollFactor(0);

    // Toast Banner (Above Bottom Objective Pill)
    this.statusToastText = this.add.text(width / 2, height - 62, '', {
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#f8fafc',
      backgroundColor: '#091326',
      padding: { x: 16, y: 7 },
    }).setOrigin(0.5);
    this.statusToastText.setStroke('#38bdf8', 1.5);
    this.statusToastText.setDepth(310);
    this.statusToastText.setScrollFactor(0);
    this.statusToastText.setVisible(false);

    // Bottom-Left Quick Return to Planet Map Button (◀ Mapa)
    const backMapBtn = this.add.container(76, height - 28);
    backMapBtn.setDepth(350);
    backMapBtn.setScrollFactor(0);
    const backBg = this.add.rectangle(0, 0, 120, 34, 0x091326, 0.92);
    backBg.setStrokeStyle(1.6, 0x38bdf8);
    backBg.setInteractive({ useHandCursor: true });
    const backTxt = this.add.text(0, 0, '◀ Mapa', {
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#38bdf8',
    }).setOrigin(0.5);
    backMapBtn.add([backBg, backTxt]);

    backBg.on('pointerover', () => backBg.setFillStyle(0x1e293b));
    backBg.on('pointerout', () => backBg.setFillStyle(0x091326));
    backBg.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event.stopPropagation();
      SoundSystem.getInstance().playButtonClick();
      this.scene.start('PlanetSelectScene', { unlockedPlanets: this.unlockedPlanets });
    });

    // Bottom-Right Sleek Arcade Weapon Button (🔫 DISPARAR [ESPACIO])
    this.hudWeaponBtnContainer = this.add.container(width - 108, height - 32);
    this.hudWeaponBtnContainer.setDepth(350);
    this.hudWeaponBtnContainer.setScrollFactor(0);

    const weaponBg = this.add.rectangle(0, 0, 184, 42, 0xd97706, 0.95);
    weaponBg.setStrokeStyle(2, 0xfbbf24);
    weaponBg.setInteractive({ useHandCursor: true });

    const weaponText = this.add.text(0, 0, '💥 DISPARAR [ESPACIO]', {
      fontSize: '12px',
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
    this.sceneryObjects = [];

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
    const socket = new InteractiveObject(this, 'socket', 2050, groundY, 'power_socket', '⚡ ALTAR DE ENERGÍA (DEPOSITAR AQUÍ)');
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

    const npc = new NPCEntity(this, 'ally_npc', 550, groundY, npcDialogue.name, npcDialogue, this.planetIndex);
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
      const target = new TargetEntity(this, `c_${i + 1}`, cx, cy, shape, 'BOTH');
      this.targetCrystals.push(target);
      this.dichopticObjects.push(target);
    }

    const levelRng = this.isOnlineMatch
      ? mulberry32(deriveSubSeed(multiplayerClient.getRoomSeed(), this.planetIndex + 101))
      : null;

    // Spawn Enemies according to planet config (All on space grass)
    if (this.currentPlanet.enemyTypes && this.currentPlanet.enemyTypes.length > 0) {
      this.currentPlanet.enemyTypes.forEach((eType, idx) => {
        if (eType === 'boss_crystal_lord') {
          const boss = new EnemyEntity(this, 2850, groundY, 'boss_crystal_lord', 'EL SEÑOR DE CRISTAL', 'BOTH');
          this.enemies.push(boss);
          this.dichopticObjects.push(boss);
        } else {
          const jitter = levelRng
            ? Math.round((levelRng() - 0.5) * 60)
            : Phaser.Math.Between(-30, 30);
          const ex = 900 + idx * 450 + jitter;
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
    const uType = levelRng
      ? utilityTypes[Math.floor(levelRng() * utilityTypes.length)]
      : Phaser.Utils.Array.GetRandom(utilityTypes);
    const px = levelRng ? 1200 + Math.round(levelRng() * 600) : Phaser.Math.Between(1200, 1800);
    const py = groundY;
    const pup = new PowerupEntity(this, px, py, uType, 'BOTH');
    this.powerups.push(pup);
    this.dichopticObjects.push(pup);

    // Reconnect Sync: apply shared cells & gates already unlocked in room
    if (this.isOnlineMatch) {
      const shared = multiplayerClient.getSnapshot().room?.sharedState;
      if (shared) {
        for (const cellKey of shared.cellsCollected) {
          const cellObj = this.interactiveObjects.find(
            (o) => o.objectType === 'power_cell' && o.objectId === cellKey
          );
          if (cellObj && !cellObj.isActivated) {
            cellObj.setActivated(true);
            cellObj.getPhaserGameObject().setActive(false);
            (cellObj.getPhaserGameObject() as Phaser.GameObjects.Container).setVisible(false);
            this.powerCellsCollected += 1;
          }
        }
        if (shared.gatesUnlocked) {
          const socketObj = this.interactiveObjects.find((o) => o.objectType === 'power_socket');
          const gateObj = this.interactiveObjects.find((o) => o.objectType === 'energy_gate');
          socketObj?.setActivated(true);
          gateObj?.setActivated(true);
          this.gateUnlocked = true;
          this.completeObjective('collect_cells');
        }
      }
    }

    // Spawn Tutorial Signboards on Level 1
    this.buildTutorialSigns();

    // Initialize Session Trial Data with Crystals
    const crystalTargetsData = this.targetCrystals.map((tc) => tc.getDataModel());
    this.sessionManager.startNextTrial(crystalTargetsData);

    this.updateMissionHUD();

    // Trigger spaceship landing sequence with explorer inside
    this.triggerRocketLandingSequence();
  }

  private buildTerrainDecoration(): void {
    const planetNum = this.planetIndex % 8;

    let tallScenery: ContextObjectType[] = [];
    let lowScenery: ContextObjectType[] = [];

    switch (planetNum) {
      case 0: // Earth-like Lush Green Fields
        tallScenery = ['alien_spore_tree', 'tree', 'nebula_willow'];
        lowScenery = ['glowing_flower', 'cosmic_fern', 'bioluminescent_plant', 'stardust_mushroom', 'space_bush', 'bioluminescent_bush', 'crystal_shrub'];
        break;
      case 1: // Golden Desert Dunes
        tallScenery = ['space_pillar', 'candy_spire'];
        lowScenery = ['fire_cactus', 'glowing_flower', 'lunar_boulder', 'crater', 'crystal_shrub', 'space_bush'];
        break;
      case 2: // Purple Crystal Caverns
        tallScenery = ['crystal_tree', 'nebula_willow'];
        lowScenery = ['glowing_flower', 'crystal_rock', 'stardust_mushroom', 'bioluminescent_bush', 'crystal_shrub', 'cosmic_fern'];
        break;
      case 3: // Electrified Cyber Grid
        tallScenery = ['space_pillar', 'satellite_dish'];
        lowScenery = ['cosmic_fern', 'crystal_shrub', 'geometric_decor', 'crater', 'glowing_flower'];
        break;
      case 4: // Cosmic Asteroid & Ice
        tallScenery = ['crystal_tree', 'space_pillar'];
        lowScenery = ['ice_bloom', 'crater', 'lunar_boulder', 'crystal_rock', 'bioluminescent_bush', 'glowing_flower'];
        break;
      case 5: // Abyssal Void & Dark Matter
        tallScenery = ['nebula_willow', 'space_pillar'];
        lowScenery = ['glowing_flower', 'bioluminescent_bush', 'crystal_rock', 'jelly_mound', 'cosmic_fern'];
        break;
      case 6: // Robotic Industrial Factory
        tallScenery = ['satellite_dish', 'space_pillar'];
        lowScenery = ['cosmic_fern', 'crystal_shrub', 'geometric_decor', 'crater', 'glowing_flower'];
        break;
      case 7: // Magma & Plasma Core
      default:
        tallScenery = ['space_pillar', 'candy_spire'];
        lowScenery = ['fire_cactus', 'crater', 'lunar_boulder', 'crystal_rock', 'crystal_shrub', 'glowing_flower'];
        break;
    }

    // Key interaction and structure X locations to keep clear
    const keyLocations = [100, 180, 280, 550, 700, 750, 1200, 1250, 1800, 1950, 2050, 2200, 2220, 2350, 2450, 2800];

    const isNearKeyLocation = (x: number, radius: number = 75): boolean => {
      return keyLocations.some((loc) => Math.abs(x - loc) < radius);
    };

    // 1. BACKGROUND RIDGE TREES / SPIRES (Y: 410 to 424, depth: 60 - behind player)
    let tallIdx = 0;
    for (let x = 90; x < 3120; x += 135) {
      const actualX = x + Phaser.Math.Between(-12, 12);
      if (isNearKeyLocation(actualX, 95)) continue;

      const type = tallScenery[tallIdx % tallScenery.length];
      tallIdx++;

      const y = Phaser.Math.Between(410, 424);
      const decor = new ContextObject(this, actualX, y, type, 'BOTH');
      const go = decor.getPhaserGameObject() as Phaser.GameObjects.Container;
      if (go) go.setDepth(60);

      this.dichopticObjects.push(decor);
      this.sceneryObjects.push(decor);
    }

    // 2. PATH-SIDE UPPER FLORA & CRYSTALS (Y: 462 to 476, depth: 110)
    let lowIdx = 0;
    for (let x = 110; x < 3100; x += 115) {
      const actualX = x + Phaser.Math.Between(-10, 10);
      if (isNearKeyLocation(actualX, 75)) continue;

      const type = lowScenery[lowIdx % lowScenery.length];
      lowIdx++;

      const y = Phaser.Math.Between(462, 476);
      const decor = new ContextObject(this, actualX, y, type, 'BOTH');
      const go = decor.getPhaserGameObject() as Phaser.GameObjects.Container;
      if (go) go.setDepth(110);

      this.dichopticObjects.push(decor);
      this.sceneryObjects.push(decor);
    }

    // 3. PATH-SIDE FOREGROUND FLORA & ROCKS (Y: 568 to 582, depth: 245)
    for (let x = 160; x < 3050; x += 135) {
      const actualX = x + Phaser.Math.Between(-12, 12);
      if (isNearKeyLocation(actualX, 70)) continue;

      const type = lowScenery[lowIdx % lowScenery.length];
      lowIdx++;

      const y = Phaser.Math.Between(568, 582);
      const decor = new ContextObject(this, actualX, y, type, 'BOTH');
      const go = decor.getPhaserGameObject() as Phaser.GameObjects.Container;
      if (go) go.setDepth(245);

      this.dichopticObjects.push(decor);
      this.sceneryObjects.push(decor);
    }

    // 4. FOREGROUND BASALT CLIFF RIM CLUSTERS (Purple Crystals & Spotted Mushrooms along Y: 616..636)
    const rimTypes: ContextObjectType[] =
      planetNum === 0 || planetNum === 2
        ? ['crystal_rock', 'stardust_mushroom', 'crystal_shrub']
        : ['crystal_rock', 'crystal_shrub', 'stardust_mushroom'];
    for (let x = 140; x < 3080; x += 210) {
      const rx = x + Phaser.Math.Between(-20, 20);
      const ry = Phaser.Math.Between(618, 636);
      const rType = rimTypes[Math.floor(x / 210) % rimTypes.length];
      const rimDecor = new ContextObject(this, rx, ry, rType, 'BOTH');
      const go = rimDecor.getPhaserGameObject() as Phaser.GameObjects.Container;
      if (go) go.setDepth(260);
      this.dichopticObjects.push(rimDecor);
      this.sceneryObjects.push(rimDecor);
    }
  }

  private buildTutorialSigns(): void {
    if (this.planetIndex !== 0) return;

    // Place sleek floating glass holographic tutorial cards below the top HUD bar (camera scrollY ~ 140 -> screen Y ~ 71..197)
    const signCenterY = 274;

    const signs = [
      {
        x: 345,
        icon: '🎮',
        title: 'Controles de Movimiento',
        lines: [
          '• Toca / Clic en el suelo para moverte',
          '• Teclas [A] [D] / [◄] [►] para desplazarte',
          '• Pulsa [SALTO] o [W] / [▲] para saltar',
        ],
      },
      {
        x: 825,
        icon: '🔫',
        title: 'Disparo Dedo-Pistola',
        lines: [
          '• Pulsa [DISPARAR] o tecla [ESPACIO]',
          '• Apunta con los dedos estilo Cuphead (👉/👈)',
          '• El láser dispara a donde estés mirando',
        ],
      },
      {
        x: 1310,
        icon: '🔥',
        title: 'Sobrecalentamiento',
        lines: [
          '• ¡Cuidado! Tras disparos continuos...',
          '• El arma se enfría por 3 segundos (⚡)',
          '• Vigila tu barra de energía superior',
        ],
      },
      {
        x: 1810,
        icon: '⚡',
        title: 'Misiones y Energía',
        lines: [
          '• Habla con el Capitán Zog (!) en la base',
          '• Encuentra las 2 Células de Energía (⚡)',
          '• Conéctalas al Altar del Portal',
        ],
      },
      {
        x: 2330,
        icon: '💎',
        title: 'Enemigos y Cristales',
        lines: [
          '• Elimina enemigos con tu láser frontal',
          '• Recoge Cristales para ganar mejoras',
          '• ¡Regresa a tu Nave al completar todo!',
        ],
      },
    ];

    signs.forEach((s) => {
      this.createSpaceSign(s.x, signCenterY, s.icon, s.title, s.lines);
    });
  }

  private createSpaceSign(x: number, centerY: number, icon: string, title: string, lines: string[]): void {
    const container = this.add.container(x, centerY);
    container.setDepth(170);

    const panelWidth = 372;
    const panelHeight = 126;

    const graphics = this.add.graphics();
    // Soft ambient outer cyan glow
    graphics.lineStyle(5, 0x0ea5e9, 0.18);
    graphics.strokeRoundedRect(-panelWidth / 2 - 2, -panelHeight / 2 - 2, panelWidth + 4, panelHeight + 4, 14);

    // Translucent Midnight Glass Card
    graphics.fillStyle(0x071024, 0.84);
    graphics.fillRoundedRect(-panelWidth / 2, -panelHeight / 2, panelWidth, panelHeight, 12);
    graphics.lineStyle(2, 0x38bdf8, 0.92);
    graphics.strokeRoundedRect(-panelWidth / 2, -panelHeight / 2, panelWidth, panelHeight, 12);

    // Subtle top cyan accent bar
    graphics.fillStyle(0x38bdf8, 0.95);
    graphics.fillRect(-panelWidth / 2 + 24, -panelHeight / 2, panelWidth - 48, 2.5);

    container.add(graphics);

    // Header Icon + Bold Title
    const headerContainer = this.add.container(0, -panelHeight / 2 + 24);
    const iconBadge = this.add.text(-132, 0, icon, { fontSize: '20px' }).setOrigin(0.5);
    const titleText = this.add.text(10, 0, title, {
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);
    headerContainer.add([iconBadge, titleText]);
    container.add(headerContainer);

    // Crisp Readable Bullet Lines
    lines.forEach((line, idx) => {
      const lineText = this.add.text(-panelWidth / 2 + 28, -12 + idx * 24, line, {
        fontSize: '12px',
        color: '#e2e8f0',
      }).setOrigin(0, 0.5);
      container.add(lineText);
    });
  }

  private buildWorldEnvironmentGraphics(): void {
    const worldW = this.worldWidth; // 3200
    const planetNum = this.planetIndex % 8;

    // Color themes tailored per planet, led by Twilight Cosmic Violet-Blue on Planet 1
    let skyTop = 0x06091b;
    let skyMid = 0x131138;
    let skyHorizon = 0x2b1d52;
    let nebGlowA = 0x3b82f6;
    let nebGlowB = 0xa855f7;
    let horizonWarmGlow = 0xf59e0b;
    let planetDiscColor = 0x2563eb;
    let planetLightColor = 0x60a5fa;
    let mtnFarColor = 0x1e1842;
    let mtnNearColor = 0x2c2052;
    let mtnRimColor = 0xf59e0b;
    let groundBaseColor = 0x1e243e;
    let groundHillColor = 0x283254;
    let groundPatchColor = 0x2c4b4e;
    let roadBaseColor = 0x334155;
    let roadTileColor = 0x475569;
    let cliffFaceColor = 0x0f172a;
    let cliffRimColor = 0x38bdf8;
    let terraceColor = 0x38bdf8;

    if (planetNum === 1) {
      skyTop = 0x140b1c; skyMid = 0x36172c; skyHorizon = 0x6b2c2a;
      nebGlowA = 0xf59e0b; nebGlowB = 0xf97316; horizonWarmGlow = 0xfde047;
      planetDiscColor = 0xd97706; planetLightColor = 0xfbbf24;
      mtnFarColor = 0x3f1f21; mtnNearColor = 0x5c2b21; mtnRimColor = 0xfbbf24;
      groundBaseColor = 0x4b2a19; groundHillColor = 0x6b3a1f; groundPatchColor = 0x854d27;
      roadBaseColor = 0x78350f; roadTileColor = 0x92400e; cliffRimColor = 0xf59e0b; terraceColor = 0xf59e0b;
    } else if (planetNum === 2) {
      skyTop = 0x09061a; skyMid = 0x1f1142; skyHorizon = 0x421b63;
      nebGlowA = 0xc084fc; nebGlowB = 0xe879f9; horizonWarmGlow = 0xf472b6;
      planetDiscColor = 0x7e22ce; planetLightColor = 0xc084fc;
      mtnFarColor = 0x261242; mtnNearColor = 0x3c1c61; mtnRimColor = 0xe879f9;
      groundBaseColor = 0x28183b; groundHillColor = 0x382252; groundPatchColor = 0x4c2b6e;
      roadBaseColor = 0x3b2854; roadTileColor = 0x583c7a; cliffRimColor = 0xc084fc; terraceColor = 0xc084fc;
    } else if (planetNum === 3) {
      skyTop = 0x040914; skyMid = 0x0c1b36; skyHorizon = 0x142c54;
      nebGlowA = 0x38bdf8; nebGlowB = 0x6366f1; horizonWarmGlow = 0x38bdf8;
      planetDiscColor = 0x0284c7; planetLightColor = 0x38bdf8;
      mtnFarColor = 0x101d38; mtnNearColor = 0x1a2d52; mtnRimColor = 0x38bdf8;
      groundBaseColor = 0x152238; groundHillColor = 0x1e2f4d; groundPatchColor = 0x243b61;
      roadBaseColor = 0x1e293b; roadTileColor = 0x334155; cliffRimColor = 0x38bdf8; terraceColor = 0x818cf8;
    } else if (planetNum === 4) {
      skyTop = 0x061024; skyMid = 0x102247; skyHorizon = 0x1e3b6e;
      nebGlowA = 0x7dd3fc; nebGlowB = 0xa78bfa; horizonWarmGlow = 0x7dd3fc;
      planetDiscColor = 0x38bdf8; planetLightColor = 0xbae6fd;
      mtnFarColor = 0x16294d; mtnNearColor = 0x223c69; mtnRimColor = 0x93c5fd;
      groundBaseColor = 0x1c2c4a; groundHillColor = 0x253b61; groundPatchColor = 0x2f4d7a;
      roadBaseColor = 0x334155; roadTileColor = 0x475569; cliffRimColor = 0x7dd3fc; terraceColor = 0x93c5fd;
    } else if (planetNum === 5) {
      skyTop = 0x080412; skyMid = 0x1c0d30; skyHorizon = 0x36144a;
      nebGlowA = 0xa855f7; nebGlowB = 0xf43f5e; horizonWarmGlow = 0xf43f5e;
      planetDiscColor = 0x9333ea; planetLightColor = 0xe879f9;
      mtnFarColor = 0x220f38; mtnNearColor = 0x361754; mtnRimColor = 0xf43f5e;
      groundBaseColor = 0x231536; groundHillColor = 0x311d4a; groundPatchColor = 0x422461;
      roadBaseColor = 0x2e2142; roadTileColor = 0x473266; cliffRimColor = 0xf43f5e; terraceColor = 0xe879f9;
    } else if (planetNum === 6) {
      skyTop = 0x0b0b0e; skyMid = 0x1f1916; skyHorizon = 0x3b2619;
      nebGlowA = 0xf97316; nebGlowB = 0xfacc15; horizonWarmGlow = 0xf97316;
      planetDiscColor = 0xea580c; planetLightColor = 0xfbbf24;
      mtnFarColor = 0x241d1a; mtnNearColor = 0x382c26; mtnRimColor = 0xf97316;
      groundBaseColor = 0x292524; groundHillColor = 0x383230; groundPatchColor = 0x44403c;
      roadBaseColor = 0x3f3f46; roadTileColor = 0x52525b; cliffRimColor = 0xf97316; terraceColor = 0xf97316;
    } else if (planetNum === 7) {
      skyTop = 0x120404; skyMid = 0x2e0b0b; skyHorizon = 0x591510;
      nebGlowA = 0xef4444; nebGlowB = 0xf97316; horizonWarmGlow = 0xfbbf24;
      planetDiscColor = 0xdc2626; planetLightColor = 0xf97316;
      mtnFarColor = 0x290d0d; mtnNearColor = 0x451515; mtnRimColor = 0xf97316;
      groundBaseColor = 0x2b1414; groundHillColor = 0x3d1c1c; groundPatchColor = 0x52211d;
      roadBaseColor = 0x3b2222; roadTileColor = 0x542e2e; cliffRimColor = 0xf97316; terraceColor = 0xfbbf24;
    }

    // 0. Fixed Screen-Space Cosmic Twilight Sky Gradient & Giant Upper-Right Blue Planet Moon
    const fixedSkyG = this.add.graphics();
    fixedSkyG.setDepth(0);
    fixedSkyG.setScrollFactor(0);
    const screenW = this.scale.width;

    // Multi-band twilight gradient
    fixedSkyG.fillStyle(skyTop, 1);
    fixedSkyG.fillRect(0, 0, screenW, 180);
    fixedSkyG.fillStyle(skyMid, 0.95);
    fixedSkyG.fillRect(0, 140, screenW, 180);
    fixedSkyG.fillStyle(skyHorizon, 0.9);
    fixedSkyG.fillRect(0, 260, screenW, 180);

    // Subtle Nebula Glow Clouds & Horizon Sunset Warm Haze
    fixedSkyG.fillStyle(nebGlowA, 0.14);
    fixedSkyG.fillEllipse(screenW * 0.25, 130, 460, 200);
    fixedSkyG.fillStyle(nebGlowB, 0.14);
    fixedSkyG.fillEllipse(screenW * 0.65, 190, 520, 220);
    fixedSkyG.fillStyle(horizonWarmGlow, 0.22);
    fixedSkyG.fillEllipse(screenW * 0.5, 405, screenW * 1.1, 130);

    // Giant Glowing Cratered Blue Planet-Moon in Upper Right Sky (matching reference)
    const moonX = screenW * 0.77;
    const moonY = 90;
    fixedSkyG.fillStyle(planetLightColor, 0.12);
    fixedSkyG.fillCircle(moonX, moonY, 128);
    fixedSkyG.fillStyle(planetLightColor, 0.18);
    fixedSkyG.fillCircle(moonX, moonY, 108);
    fixedSkyG.fillStyle(planetDiscColor, 0.96);
    fixedSkyG.fillCircle(moonX, moonY, 92);
    // Crescent Shadow Shading on Lower-Left of Planet
    fixedSkyG.fillStyle(0x0b1026, 0.45);
    fixedSkyG.fillCircle(moonX - 18, moonY + 14, 78);
    // Bright Crescent Highlight on Upper-Left
    fixedSkyG.fillStyle(planetLightColor, 0.8);
    fixedSkyG.fillCircle(moonX - 10, moonY - 12, 74);
    // Craters
    fixedSkyG.fillStyle(0x1e3a8a, 0.45);
    fixedSkyG.fillCircle(moonX - 32, moonY - 18, 16);
    fixedSkyG.fillCircle(moonX + 18, moonY - 26, 22);
    fixedSkyG.fillCircle(moonX - 8, moonY + 24, 14);
    fixedSkyG.fillCircle(moonX + 34, moonY + 18, 11);

    // 1. Parallax Starfield & 4-Point Sparkle Cross Stars (Depth 2, Scroll 0.08)
    const skyEnv = new EnvironmentObject(this, 0, 0, (g) => {
      for (let i = 0; i < 160; i++) {
        const sx = (i * 41 + (i * 19) % 59) % worldW;
        const sy = (i * 23 + (i * 11) % 37) % 345 + 16;
        const starSize = i % 4 === 0 ? 2.2 : 1.3;
        g.fillStyle(0xffffff, i % 3 === 0 ? 0.95 : 0.65);
        g.fillCircle(sx, sy, starSize);

        // Iconic 4-Point Cross Sparkle Stars
        if (i % 13 === 0) {
          g.lineStyle(1.6, 0xbae6fd, 0.9);
          g.lineBetween(sx - 10, sy, sx + 10, sy);
          g.lineBetween(sx, sy - 10, sx, sy + 10);
          g.fillStyle(0xffffff, 1);
          g.fillCircle(sx, sy, 2.5);
        }
      }

      // Smaller distant twin moons
      g.fillStyle(0x93c5fd, 0.85);
      g.fillCircle(420, 96, 18);
      g.fillStyle(0xfde047, 0.8);
      g.fillCircle(2450, 88, 15);
    }, 'BOTH');
    const skyGo = skyEnv.getPhaserGameObject() as Phaser.GameObjects.Container;
    skyGo.scrollFactorX = 0.08;
    skyGo.setDepth(2);
    this.dichopticObjects.push(skyEnv);

    // 1b. Layered Twilight Mountain Ridges with Warm Amber-Gold Rim Highlights & Distant Watchtower
    const mountainEnv = new EnvironmentObject(this, 0, 0, (g) => {
      // Far Ridge Silhouettes
      g.fillStyle(mtnFarColor, 0.92);
      for (let mx = -120; mx < worldW + 240; mx += 260) {
        const peakY = 230 + (Math.abs(mx) % 5) * 20;
        g.beginPath();
        g.moveTo(mx, 425);
        g.lineTo(mx + 125, peakY);
        g.lineTo(mx + 260, 425);
        g.closePath();
        g.fillPath();
      }

      // Near Mountain Ridges with Warm Sunset Amber Rim Light
      for (let mx = -80; mx < worldW + 240; mx += 280) {
        const peakY = 260 + (Math.abs(mx) % 7) * 16;
        g.fillStyle(mtnNearColor, 0.96);
        g.beginPath();
        g.moveTo(mx, 425);
        g.lineTo(mx + 135, peakY);
        g.lineTo(mx + 280, 425);
        g.closePath();
        g.fillPath();

        // Warm Sunset Highlight Face on Sun-Facing Slope
        g.fillStyle(mtnRimColor, 0.28);
        g.beginPath();
        g.moveTo(mx + 135, peakY);
        g.lineTo(mx + 195, peakY + 75);
        g.lineTo(mx + 150, 425);
        g.lineTo(mx + 125, 425);
        g.closePath();
        g.fillPath();

        g.lineStyle(2, mtnRimColor, 0.72);
        g.lineBetween(mx + 135, peakY, mx + 255, 405);
      }

      // Distant Sci-Fi Watchtower Silhouette with Glowing Red Beacon on Ridges (at x=760 and x=1960)
      [760, 1960].forEach((tx) => {
        const ty = 320;
        g.fillStyle(0x1e293b, 0.95);
        g.fillRect(tx - 14, ty, 28, 105);
        g.fillRect(tx - 22, ty - 16, 44, 18);
        g.lineStyle(1.5, 0x38bdf8, 0.7);
        g.strokeRect(tx - 22, ty - 16, 44, 18);
        // Observation windows
        g.fillStyle(0xfbbf24, 0.85);
        g.fillRect(tx - 14, ty - 10, 8, 6);
        g.fillRect(tx + 6, ty - 10, 8, 6);
        // Spire & Red Beacon
        g.lineStyle(2, 0x94a3b8, 1);
        g.lineBetween(tx, ty - 16, tx, ty - 42);
        g.fillStyle(0xef4444, 0.4);
        g.fillCircle(tx, ty - 44, 9);
        g.fillStyle(0xef4444, 1);
        g.fillCircle(tx, ty - 44, 4);
        g.fillStyle(0xffffff, 1);
        g.fillCircle(tx, ty - 44, 1.5);
      });
    }, 'BOTH');
    const mtnGo = mountainEnv.getPhaserGameObject() as Phaser.GameObjects.Container;
    mtnGo.scrollFactorX = 0.28;
    mtnGo.setDepth(4);
    this.dichopticObjects.push(mountainEnv);

    // 2. Twilight Terrain Surface, Cobblestone Road + Amber Floor Lights & Basalt Foreground Cliff (Depth 10)
    const groundEnv = new EnvironmentObject(this, 0, 0, (g) => {
      const meadowTopY = 408;
      const cliffTopY = 604;

      // Ground Horizon Glow Strip
      g.fillStyle(horizonWarmGlow, 0.25);
      g.fillRect(0, meadowTopY - 8, worldW, 14);

      // Base Twilight Soil / Meadow
      g.fillStyle(groundBaseColor, 1);
      g.fillRect(0, meadowTopY, worldW, cliffTopY - meadowTopY);

      // Undulating Rolling Hills & Mossy Twilight Patches
      for (let x = -40; x < worldW + 120; x += 170) {
        g.fillStyle(groundHillColor, 0.85);
        g.fillEllipse(x + 60, 440, 190, 56);
        g.fillStyle(groundPatchColor, 0.55);
        g.fillEllipse(x + 120, 490, 150, 44);
        g.fillEllipse(x + 30, 575, 160, 40);
      }

      // Crisp Horizon Rim Accent Line
      g.lineStyle(2, mtnRimColor, 0.45);
      g.lineBetween(0, meadowTopY, worldW, meadowTopY);

      // Paved Stone Cobblestone Pathway (Y = 516..552)
      g.fillStyle(roadBaseColor, 0.96);
      g.fillRoundedRect(40, 516, worldW - 80, 36, 12);
      g.lineStyle(2, 0x64748b, 0.85);
      g.strokeRoundedRect(40, 516, worldW - 80, 36, 12);

      // Cobblestone Tile Seams
      for (let px = 65; px < worldW - 75; px += 46) {
        g.fillStyle(roadTileColor, 0.65);
        g.fillRoundedRect(px, 522, 34, 10, 3);
        g.fillRoundedRect(px + 18, 536, 30, 10, 3);
      }

      // Warm Golden-Amber Glowing Road Floor Light Pads (matching reference!)
      for (let lx = 180; lx < worldW - 140; lx += 185) {
        g.fillStyle(0xf59e0b, 0.22);
        g.fillEllipse(lx, 534, 58, 22);
        g.fillStyle(0xfbbf24, 0.55);
        g.fillEllipse(lx, 534, 34, 12);
        g.fillStyle(0xfef08a, 0.95);
        g.fillRoundedRect(lx - 10, 531, 20, 6, 3);
      }

      // Subtle Grass Blades & Bioluminescent Specks
      for (let x = 14; x < worldW; x += 26) {
        const gy = 424 + (x * 7) % 165;
        if (gy > 508 && gy < 562) continue; // Keep road clear
        const tuftColor = planetNum === 0 ? 0x34d399 : cliffRimColor;
        g.lineStyle(1.8, tuftColor, 0.72);
        g.lineBetween(x, gy, x - 3, gy - 8);
        g.lineBetween(x + 3, gy, x + 5, gy - 7);
      }

      // Foreground Dark Basalt Rocky Cliff Ledge (Y = 604..800)
      g.fillStyle(cliffFaceColor, 1);
      g.fillRect(0, cliffTopY, worldW, 800 - cliffTopY);

      // Jagged Basalt Cliff Edge Top Facets
      g.fillStyle(0x1e293b, 1);
      for (let rx = 0; rx < worldW; rx += 90) {
        g.fillTriangle(rx, cliffTopY + 18, rx + 45, cliffTopY - 8, rx + 90, cliffTopY + 18);
      }
      g.lineStyle(2.5, cliffRimColor, 0.85);
      g.lineBetween(0, cliffTopY, worldW, cliffTopY);

      // Cliff Strata & Cyan/Purple Crystal Veins
      g.lineStyle(2, 0x334155, 0.7);
      g.lineBetween(0, cliffTopY + 34, worldW, cliffTopY + 34);
      g.lineBetween(0, cliffTopY + 76, worldW, cliffTopY + 76);
      for (let cx = 50; cx < worldW; cx += 190) {
        g.fillStyle(cliffRimColor, 0.7);
        g.fillCircle(cx, cliffTopY + 48, 3.5);
      }
    }, 'BOTH');
    (groundEnv.getPhaserGameObject() as Phaser.GameObjects.Container).setDepth(10);
    this.dichopticObjects.push(groundEnv);

    // 2b. BASE CAMP EXPLORADOR OUTPOST BUILDING (Behind Rocket Pad at x = 185, depth 40)
    const baseCampBuilding = new EnvironmentObject(this, 185, 514, (g) => {
      // Soft ground foundation shadow
      g.fillStyle(0x000000, 0.45);
      g.fillEllipse(0, 8, 285, 24);

      // Left Storage Crates & Equipment Containers
      g.fillStyle(0x334155, 1);
      g.fillRoundedRect(-142, -32, 26, 26, 3);
      g.lineStyle(2, 0x090d16, 1);
      g.strokeRoundedRect(-142, -32, 26, 26, 3);
      g.fillStyle(0xf59e0b, 0.85);
      g.fillRect(-138, -24, 18, 4);

      // Main Slanted Metallic Outpost Hull
      g.fillStyle(0x334155, 1);
      g.beginPath();
      g.moveTo(-132, 2);
      g.lineTo(-116, -126);
      g.lineTo(106, -126);
      g.lineTo(126, 2);
      g.closePath();
      g.fillPath();

      // Lighter Slate Architectural Front Wall
      g.fillStyle(0x475569, 0.95);
      g.beginPath();
      g.moveTo(-110, 2);
      g.lineTo(-98, -110);
      g.lineTo(94, -110);
      g.lineTo(108, 2);
      g.closePath();
      g.fillPath();

      // Crisp Building Dark Outline
      g.lineStyle(2.8, 0x090d16, 1);
      g.beginPath();
      g.moveTo(-132, 2);
      g.lineTo(-116, -126);
      g.lineTo(106, -126);
      g.lineTo(126, 2);
      g.closePath();
      g.strokePath();

      // Rooftop Satellite Dish + Blinking Antennae
      g.fillStyle(0x1e293b, 1);
      g.fillRect(-78, -148, 12, 22);
      g.fillStyle(0xe2e8f0, 1);
      g.fillEllipse(-74, -162, 42, 26);
      g.lineStyle(2.2, 0x090d16, 1);
      g.strokeEllipse(-74, -162, 42, 26);
      g.lineStyle(2, 0x38bdf8, 1);
      g.lineBetween(-74, -162, -62, -176);
      g.fillStyle(0x38bdf8, 1);
      g.fillCircle(-62, -176, 3.5);

      // Rooftop Communications Spire
      g.lineStyle(2.5, 0x94a3b8, 1);
      g.lineBetween(48, -126, 48, -158);
      g.fillStyle(0xef4444, 1);
      g.fillCircle(48, -160, 4);

      // Warm Amber Roof Accent Lights
      g.fillStyle(0xf59e0b, 1);
      g.fillRoundedRect(-102, -118, 28, 7, 3);
      g.fillRoundedRect(64, -118, 28, 7, 3);

      // Cyan Tech Lab Window on Left Wing
      g.fillStyle(0x0b1528, 1);
      g.fillRoundedRect(-96, -70, 34, 24, 4);
      g.lineStyle(2, 0x38bdf8, 0.95);
      g.strokeRoundedRect(-96, -70, 34, 24, 4);
      g.fillStyle(0x0ea5e9, 0.65);
      g.fillRect(-91, -65, 24, 6);
      g.fillRect(-91, -55, 24, 5);

      // Warm Golden-Amber Lit Sliding Double Hangar Doors
      g.fillStyle(0xf59e0b, 0.25);
      g.fillEllipse(-12, 4, 118, 26);
      g.fillStyle(0x1e293b, 1);
      g.fillRoundedRect(-52, -82, 82, 84, 5);
      g.fillStyle(0xfbbf24, 0.92);
      g.fillRoundedRect(-46, -76, 33, 76, 3);
      g.fillRoundedRect(-9, -76, 33, 76, 3);
      g.fillStyle(0xfef08a, 0.85);
      g.fillRect(-40, -70, 20, 62);
      g.fillRect(-3, -70, 20, 62);
      g.lineStyle(2, 0x090d16, 1);
      g.strokeRoundedRect(-52, -82, 82, 84, 5);

      // Glowing Cyan Marquee Box on Facade: "BASE CAMP EXPLORADOR"
      g.fillStyle(0x091326, 0.98);
      g.fillRoundedRect(-106, -138, 204, 26, 6);
      g.lineStyle(2.2, 0x38bdf8, 1);
      g.strokeRoundedRect(-106, -138, 204, 26, 6);
    }, 'BOTH');
    (baseCampBuilding.getPhaserGameObject() as Phaser.GameObjects.Container).setDepth(40);
    this.dichopticObjects.push(baseCampBuilding);

    const baseCampSignText = this.add.text(182, 514 - 125, 'BASE CAMP EXPLORADOR', {
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);
    baseCampSignText.setDepth(45);

    // 3. Grounded Terraced Overlooks custom styled for each world (Depth 35)
    const terraceCoords = [
      { x: 1050, y: 530, w: 170 },
      { x: 1580, y: 528, w: 180 },
      { x: 2220, y: 530, w: 170 },
      { x: 2780, y: 526, w: 210 },
    ];

    terraceCoords.forEach((p) => {
      const platObj = new EnvironmentObject(this, p.x, p.y, (g) => {
        const halfW = p.w / 2;
        g.fillStyle(0x000000, 0.35);
        g.fillEllipse(0, 16, p.w + 18, 12);

        g.fillStyle(0x1e293b, 0.95);
        g.lineStyle(2, 0x475569, 1);
        g.beginPath();
        g.moveTo(-halfW + 10, -8);
        g.lineTo(-halfW, 14);
        g.lineTo(halfW, 14);
        g.lineTo(halfW - 10, -8);
        g.closePath();
        g.fillPath();
        g.strokePath();

        g.fillStyle(terraceColor, 0.85);
        g.fillRect(-halfW + 10, -11, p.w - 20, 4);
      }, 'BOTH');
      (platObj.getPhaserGameObject() as Phaser.GameObjects.Container).setDepth(35);
      this.dichopticObjects.push(platObj);
    });

    // 4. Upgraded Valle Estelar & Sector Gateway Arches (Depth 50)
    const zoneArches = [
      { x: 700, title: '⭐ VALLE ESTELAR', color: 0x38bdf8 },
      { x: 1950, title: '⚡ PUESTO DE ENERGÍA', color: terraceColor },
      { x: 2450, title: '💎 CAVERNA CRISTAL', color: 0xc084fc },
    ];

    zoneArches.forEach((arch) => {
      const archObj = new EnvironmentObject(this, arch.x, 530, (g) => {
        // Warm Golden-Amber Ground Light Spill Underneath Arch
        g.fillStyle(0xf59e0b, 0.22);
        g.fillEllipse(0, 12, 175, 32);
        g.fillStyle(0xfbbf24, 0.14);
        g.fillTriangle(-70, -108, 70, -108, 95, 14);
        g.fillTriangle(-70, -108, 70, -108, -95, 14);

        // Twin Chamfered Dark Metallic Pillars with Vertical Glowing Cyan Strips
        g.fillStyle(0x0f172a, 1);
        g.fillRoundedRect(-76, -124, 24, 134, 4);
        g.fillRoundedRect(52, -124, 24, 134, 4);
        g.lineStyle(2.4, 0x020617, 1);
        g.strokeRoundedRect(-76, -124, 24, 134, 4);
        g.strokeRoundedRect(52, -124, 24, 134, 4);

        // Pillar Bases
        g.fillStyle(0x334155, 1);
        g.fillRoundedRect(-82, 0, 36, 12, 3);
        g.fillRoundedRect(46, 0, 36, 12, 3);

        // Vertical Glowing Cyan Energy Strips
        g.fillStyle(arch.color, 1);
        g.fillRoundedRect(-67, -110, 6, 96, 3);
        g.fillRoundedRect(61, -110, 6, 96, 3);

        // Sleek Wide Overhead Canopy Roof
        g.fillStyle(0x1e293b, 1);
        g.fillRoundedRect(-114, -150, 228, 34, 10);
        g.lineStyle(2.5, arch.color, 0.95);
        g.strokeRoundedRect(-114, -150, 228, 34, 10);

        // Inner Dark Marquee Display Panel
        g.fillStyle(0x091122, 0.98);
        g.fillRoundedRect(-102, -144, 204, 22, 6);

        // Warm Amber Ceiling Lights on Arch Underside
        g.fillStyle(0xfde047, 1);
        g.fillRoundedRect(-44, -118, 28, 5, 2);
        g.fillRoundedRect(16, -118, 28, 5, 2);
      }, 'BOTH');
      (archObj.getPhaserGameObject() as Phaser.GameObjects.Container).setDepth(50);

      // Arch Sign Label
      const archText = this.add.text(arch.x, 530 - 133, arch.title, {
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffffff',
      }).setOrigin(0.5);
      archText.setDepth(60);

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

    let yOffset = 0;
    let currentActiveText = 'Mission: Explore Planet';

    this.objectives.forEach((obj) => {
      const check = obj.completed ? '☑' : '☐';
      const color = obj.completed ? '#10b981' : '#cbd5e1';

      const lineText = this.add.text(-105, -20 + yOffset, `${check} ${obj.text}`, {
        fontSize: '10px',
        color,
      });
      this.missionPanelContainer.add(lineText);
      yOffset += 18;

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
          this.localScore += 100;
          SoundSystem.getInstance().playTargetFound();
          this.spawnParticleBurst(x, y, 0x38bdf8);

          this.showToast(`⚡ Power Cell Collected! (${this.powerCellsCollected}/${this.totalPowerCellsNeeded})`);

          if (this.powerCellsCollected >= this.totalPowerCellsNeeded) {
            this.showToast('🔌 Power Cells Ready! Insert into Power Socket!');
          }
          if (this.isOnlineMatch) {
            multiplayerClient.sendAction(
              'st_cell',
              { planet: this.planetIndex, key: io.objectId },
              'Recogió célula de energía ⚡'
            );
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
          this.localScore += 150;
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
          if (this.isOnlineMatch) {
            multiplayerClient.sendAction(
              'st_gate',
              { planet: this.planetIndex },
              'Activó el portal espacial 🔓'
            );
          }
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

    this.localCrystalsCollected += 1;
    this.localScore += 120;
    ShopManager.getInstance().addCrystals(50);
    this.updateCrystalsUI();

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

    if (this.isOnlineMatch) {
      multiplayerClient.sendAction(
        'st_crystal',
        { planet: this.planetIndex, id: crystal.targetId },
        'Recogió cristal estelar 💎'
      );
    }

    // Track cumulative treasures & trigger discreet platform achievements
    const newlyUnlocked = TreasureAchievementManager.getInstance().recordTreasureCollected();
    AchievementManager.recordStat('space_treasure', 'sth_treasures', 1);
    this.refreshAchievementBadge(newlyUnlocked.length > 0);
    if (this.achievementPanelContainer?.visible) {
      this.rebuildAchievementPanel();
    }
    if (newlyUnlocked.length > 0) {
      this.spawnParticleBurst(x, y, 0xfacc15);
    }

    if (remaining === 0) {
      this.completeObjective('find_crystals');
      this.showToast('🎉 All Crystals Found! Return to Spaceship Beacon!');
    }
  }

  private refreshAchievementBadge(pulse: boolean = false): void {
    const achMgr = TreasureAchievementManager.getInstance();
    const total = achMgr.getAllAchievements().length;
    this.hudAchievementText?.setText(`🏆 ${achMgr.getUnlockedCount()}/${total}`);

    if (pulse && this.hudAchievementContainer) {
      this.tweens.killTweensOf(this.hudAchievementContainer);
      this.hudAchievementContainer.setScale(1);
      this.tweens.add({
        targets: this.hudAchievementContainer,
        scale: 1.24,
        duration: 180,
        yoyo: true,
        repeat: 1,
        ease: 'Back.easeOut',
      });
    }
  }

  private rebuildAchievementPanel(): void {
    if (!this.achievementPanelContainer) return;
    this.achievementPanelContainer.removeAll(true);

    const achMgr = TreasureAchievementManager.getInstance();
    const allAchs = achMgr.getAllAchievements();
    const collected = achMgr.getCollectedCount();
    const panelW = 310;
    const panelH = 68 + allAchs.length * 32;

    const bg = this.add.rectangle(0, 0, panelW, panelH, 0x071024, 0.96);
    bg.setStrokeStyle(2, 0xfacc15);

    const header = this.add
      .text(0, -panelH / 2 + 22, `🏆 LOGROS DE TESOROS (${collected} 💎)`, {
        fontSize: '12.5px',
        fontStyle: 'bold',
        color: '#fde047',
      })
      .setOrigin(0.5);

    const divider = this.add.rectangle(0, -panelH / 2 + 40, panelW - 28, 1.5, 0x334155, 0.9);
    this.achievementPanelContainer.add([bg, header, divider]);

    allAchs.forEach((ach, idx) => {
      const unlocked = achMgr.isUnlocked(ach.id);
      const rowY = -panelH / 2 + 62 + idx * 32;

      const rowBg = this.add.rectangle(
        0,
        rowY,
        panelW - 24,
        26,
        unlocked ? 0x172554 : 0x0f172a,
        unlocked ? 0.92 : 0.65
      );
      rowBg.setStrokeStyle(1, unlocked ? ach.accentColor : 0x1e293b, unlocked ? 0.85 : 0.7);

      const iconTxt = this.add
        .text(-panelW / 2 + 26, rowY, unlocked ? ach.icon : '🔒', {
          fontSize: '14px',
        })
        .setOrigin(0.5);

      const titleTxt = this.add
        .text(-panelW / 2 + 44, rowY, ach.title, {
          fontSize: '11px',
          fontStyle: 'bold',
          color: unlocked ? ach.accentHex : '#64748b',
        })
        .setOrigin(0, 0.5);

      const progTxt = this.add
        .text(
          panelW / 2 - 20,
          rowY,
          unlocked ? '✓ LISTO' : `${Math.min(collected, ach.threshold)}/${ach.threshold} 💎`,
          {
            fontSize: '10.5px',
            fontStyle: 'bold',
            color: unlocked ? '#4ade80' : '#94a3b8',
          }
        )
        .setOrigin(1, 0.5);

      this.achievementPanelContainer?.add([rowBg, iconTxt, titleTxt, progTxt]);
    });
  }

  private processAchievementQueue(): void {
    if (this.isShowingAchievement || this.achievementQueue.length === 0) return;
    const next = this.achievementQueue.shift();
    if (!next) return;

    this.isShowingAchievement = true;
    this.showAchievementCelebration(next);
  }

  private showAchievementCelebration(ach: TreasureAchievement): void {
    const { width } = this.scale;
    const targetY = 104;
    const collected = TreasureAchievementManager.getInstance().getCollectedCount();

    SoundSystem.getInstance().playAchievementUnlock();

    const card = this.add.container(width / 2, -65);
    card.setDepth(760);
    card.setScrollFactor(0);

    // Card shell with glowing double border
    const outerGlow = this.add.rectangle(0, 0, 466, 86, ach.accentColor, 0.16);
    const cardBg = this.add.rectangle(0, 0, 454, 76, 0x071226, 0.96);
    cardBg.setStrokeStyle(2.4, 0xfacc15);

    const topRibbon = this.add.rectangle(0, -37, 250, 20, 0xfacc15, 1);
    const topRibbonText = this.add
      .text(0, -37, '🎉 ¡LOGRO DESBLOQUEADO! 🎉', {
        fontSize: '10.5px',
        fontStyle: 'bold',
        color: '#090d16',
      })
      .setOrigin(0.5);

    // Festive Vector Medallion + Rotating Sunburst Rays on the left
    const emblemX = -172;
    const sunburst = this.add.graphics();
    sunburst.setPosition(emblemX, 2);
    const rays = 12;
    for (let i = 0; i < rays; i++) {
      const a0 = (i / rays) * Math.PI * 2;
      const a1 = a0 + Math.PI / rays;
      sunburst.fillStyle(i % 2 === 0 ? 0xfacc15 : ach.accentColor, 0.34);
      sunburst.fillTriangle(
        0,
        0,
        Math.cos(a0) * 34,
        Math.sin(a0) * 34,
        Math.cos(a1) * 34,
        Math.sin(a1) * 34
      );
    }

    const medallion = this.add.graphics();
    medallion.setPosition(emblemX, 2);
    // Festive trailing ribbons
    medallion.fillStyle(0xe11d48, 1);
    medallion.fillTriangle(-12, 16, -2, 16, -16, 33);
    medallion.fillTriangle(12, 16, 2, 16, 16, 33);
    medallion.fillStyle(0xfacc15, 1);
    medallion.fillTriangle(-8, 16, -4, 16, -11, 29);
    medallion.fillTriangle(8, 16, 4, 16, 11, 29);

    // Gold circular badge + inner cosmic core
    medallion.fillStyle(0xfacc15, 1);
    medallion.fillCircle(0, 0, 24);
    medallion.fillStyle(0x0f172a, 1);
    medallion.fillCircle(0, 0, 20);
    medallion.lineStyle(2, ach.accentColor, 0.95);
    medallion.strokeCircle(0, 0, 17);

    // Festive top sparkle star on badge rim
    medallion.fillStyle(0xfef08a, 1);
    medallion.fillCircle(0, -23, 3.5);

    const festiveIcon = this.add
      .text(emblemX, 2, ach.icon, {
        fontSize: '24px',
      })
      .setOrigin(0.5);

    // Achievement title, description, and treasure count pill
    const titleText = this.add
      .text(-124, -9, ach.title, {
        fontSize: '17px',
        fontStyle: 'bold',
        color: ach.accentHex,
      })
      .setOrigin(0, 0.5);

    const descText = this.add
      .text(-124, 15, ach.description, {
        fontSize: '12px',
        color: '#e2e8f0',
      })
      .setOrigin(0, 0.5);

    const countPillBg = this.add.rectangle(168, 2, 86, 28, 0x0f1f3d, 0.95);
    countPillBg.setStrokeStyle(1.4, ach.accentColor, 0.9);
    const countPillText = this.add
      .text(168, 2, `💎 ${collected}`, {
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setOrigin(0.5);

    card.add([
      outerGlow,
      cardBg,
      sunburst,
      medallion,
      festiveIcon,
      topRibbon,
      topRibbonText,
      titleText,
      descText,
      countPillBg,
      countPillText,
    ]);

    // Slide-in entrance animation
    this.tweens.add({
      targets: card,
      y: targetY,
      duration: 420,
      ease: 'Back.easeOut',
    });

    // Continuous sunburst spin & festive icon bounce
    this.tweens.add({
      targets: sunburst,
      angle: 360,
      duration: 4200,
      repeat: -1,
    });
    this.tweens.add({
      targets: festiveIcon,
      scale: 1.18,
      duration: 360,
      yoyo: true,
      repeat: 4,
      ease: 'Sine.easeInOut',
    });

    // Screen-space festive confetti burst around the emblem & banner
    const confettiColors = [0xfacc15, 0x38bdf8, 0xf472b6, 0x4ade80, 0xffffff, ach.accentColor];
    for (let i = 0; i < 24; i++) {
      const c = this.add.graphics();
      const col = Phaser.Utils.Array.GetRandom(confettiColors);
      c.fillStyle(col, 1);
      if (i % 3 === 0) {
        c.fillCircle(0, 0, Phaser.Math.Between(3, 5));
      } else {
        c.fillRect(-4, -2.5, 8, 5);
      }
      c.setPosition(width / 2 + Phaser.Math.Between(-195, 195), targetY + Phaser.Math.Between(-14, 14));
      c.setDepth(765);
      c.setScrollFactor(0);

      this.tweens.add({
        targets: c,
        x: c.x + Phaser.Math.Between(-95, 95),
        y: c.y + Phaser.Math.Between(-55, 85),
        angle: Phaser.Math.Between(-360, 360),
        alpha: 0,
        scale: 0.3,
        duration: Phaser.Math.Between(850, 1450),
        delay: Phaser.Math.Between(0, 260),
        ease: 'Cubic.easeOut',
        onComplete: () => c.destroy(),
      });
    }

    // Dismiss smoothly after celebration
    this.time.delayedCall(3300, () => {
      if (!this.scene || !this.scene.isActive()) return;
      this.tweens.add({
        targets: card,
        y: -75,
        alpha: 0,
        duration: 380,
        ease: 'Quad.easeIn',
        onComplete: () => {
          card.destroy();
          this.isShowingAchievement = false;
          this.processAchievementQueue();
        },
      });
    });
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
    AchievementManager.recordStat('space_treasure', 'sth_planets_cleared', 1);

    this.localScore += 500;
    ShopManager.getInstance().addCrystals(150);
    this.updateCrystalsUI();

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

    if (this.isOnlineMatch) {
      multiplayerClient.finishRun({
        score: this.localScore,
        kills: this.localEnemiesKilled,
        level: this.planetIndex + 1,
        hpPct: Math.round((this.playerHp / Math.max(1, this.playerMaxHp)) * 100),
        progressPct: 100,
        coopSuccess: true,
        statusLabel: 'Planeta completado',
      });
    }

    const nextPlanetIndex = this.planetIndex + 1;
    this.unlockedPlanets = Math.max(this.unlockedPlanets, nextPlanetIndex + 1);

    if (nextPlanetIndex >= GameConfig.gameplay.planets.length) {
      // Completed final planet! Launch Ending Cinematic
      this.triggerRocketTakeoffSequence('EndingCinematicScene', nextPlanetIndex);
    } else {
      // Transition to next level select screen
      this.triggerRocketTakeoffSequence('PlanetSelectScene', nextPlanetIndex);
    }
  }

  private triggerRocketTakeoffSequence(targetScene: string, targetPlanetIndex: number): void {
    SoundSystem.getInstance().playRocketLaunch();
    this.isVictoryActive = true;

    const beaconX = 180;
    const launchPadY = 530;
    const nextPlanetName = GameConfig.gameplay.planets[targetPlanetIndex]?.name || 'Próximo Sector Espacial';

    // 1. Completely destroy ground beacon spaceship & remove from dichopticObjects and interactiveObjects
    const beaconObjs = this.interactiveObjects.filter((o) => o.objectType === 'spaceship_beacon');
    beaconObjs.forEach((b) => b.destroy());
    this.interactiveObjects = this.interactiveObjects.filter((o) => o.objectType !== 'spaceship_beacon');
    this.dichopticObjects = this.dichopticObjects.filter((o) => !beaconObjs.includes(o as any));

    // Boarded state flag for drawing player head in cockpit window
    let isBoarded = false;

    // 2. Create Flying Rocket Container at launchpad
    const rocketContainer = this.add.container(beaconX, launchPadY);
    rocketContainer.setDepth(480);

    const rocketG = this.add.graphics();
    rocketContainer.add(rocketG);

    // Draw Animated Rocket with Flame Thrusters & Explorer Head in Cockpit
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

      // Cockpit Window (Dark Glass Frame)
      rocketG.fillStyle(0x0f172a, 0.95);
      rocketG.fillCircle(0, -26, 10);
      rocketG.lineStyle(2, 0x38bdf8, 1);
      rocketG.strokeCircle(0, -26, 10);

      if (isBoarded) {
        // 👨‍🚀 EXPLORER HEAD INSIDE COCKPIT WINDOW!
        const headBob = Math.sin(this.time.now * 0.015) * 1.5;

        // Astronaut Helmet
        rocketG.fillStyle(0xf8fafc, 1);
        rocketG.fillCircle(0, -26 + headBob, 7.5);
        rocketG.lineStyle(1.5, 0x38bdf8, 1);
        rocketG.strokeCircle(0, -26 + headBob, 7.5);

        // Helmet Ear Pads
        rocketG.fillStyle(0x0284c7, 1);
        rocketG.fillCircle(-7, -26 + headBob, 2);
        rocketG.fillCircle(7, -26 + headBob, 2);

        // Antenna on Helmet Top
        rocketG.lineStyle(1.5, 0x38bdf8, 1);
        rocketG.lineBetween(0, -33.5 + headBob, 0, -36.5 + headBob);
        rocketG.fillStyle(0x38bdf8, 1);
        rocketG.fillCircle(0, -37 + headBob, 1.8);

        // Visor Glass
        rocketG.fillStyle(0x0284c7, 0.95);
        rocketG.fillEllipse(0, -26 + headBob, 10, 6);
        rocketG.lineStyle(1, 0x38bdf8, 1);
        rocketG.strokeEllipse(0, -26 + headBob, 10, 6);

        // Expressive Glowing Cyan Eyes
        rocketG.fillStyle(0x38bdf8, 1);
        rocketG.fillCircle(-2.5, -26.5 + headBob, 1.5);
        rocketG.fillCircle(2.5, -26.5 + headBob, 1.5);
        // Eye Shine Highlights
        rocketG.fillStyle(0xffffff, 1);
        rocketG.fillCircle(-3, -27 + headBob, 0.6);
        rocketG.fillCircle(2, -27 + headBob, 0.6);

        // 🖐️ Waving Glove outside the side window edge
        const waveAngle = Math.sin(this.time.now * 0.02) * 3;
        rocketG.fillStyle(0xffffff, 1);
        rocketG.fillCircle(11, -22 + waveAngle, 2.5);
        rocketG.lineStyle(1, 0x0284c7, 1);
        rocketG.strokeCircle(11, -22 + waveAngle, 2.5);
      } else {
        // Empty Window Glow Reflection
        rocketG.fillStyle(0x38bdf8, 0.6);
        rocketG.fillCircle(0, -26, 7);
        rocketG.fillStyle(0xffffff, 0.5);
        rocketG.fillEllipse(-2, -28, 4, 2);
      }
    };

    drawRocket(0.1);

    // 3. Smoothly pan camera to launchpad
    this.cameras.main.pan(beaconX, 360, 700, 'Power2');

    // Speech bubble over player: "🚀 ¡A LA NAVE!"
    let boardBubbleText: Phaser.GameObjects.Text | null = null;
    if (this.player) {
      const pPos = this.player.getPosition();
      boardBubbleText = this.add.text(pPos.x, pPos.y - 42, '🚀 ¡A LA NAVE!', {
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#38bdf8',
        backgroundColor: '#0f172a',
        padding: { x: 6, y: 3 },
      }).setOrigin(0.5).setDepth(490);
    }

    // 4. Animate Player Running to Spaceship and Boarding Hatch
    const startBoardingProcess = () => {
      if (!this.player) {
        isBoarded = true;
        drawRocket(0.1);
        this.startRocketLaunchPhases(rocketContainer, beaconX, launchPadY, nextPlanetName, targetScene, targetPlanetIndex, () => drawRocket(0.1));
        return;
      }

      const playerContainer = this.player.getPhaserGameObject() as Phaser.GameObjects.Container;

      // Tween player running to the launchpad entrance
      this.tweens.add({
        targets: playerContainer,
        x: beaconX,
        y: launchPadY + 10,
        duration: 700,
        ease: 'Linear',
        onUpdate: () => {
          if (boardBubbleText) {
            boardBubbleText.setPosition(playerContainer.x, playerContainer.y - 42);
          }
        },
        onComplete: () => {
          if (boardBubbleText) {
            boardBubbleText.destroy();
          }

          // Beam / Tractor Lift up into the rocket hatch
          const tractorBeam = this.add.graphics();
          tractorBeam.setDepth(470);
          tractorBeam.fillStyle(0x38bdf8, 0.65);
          tractorBeam.fillRect(beaconX - 16, launchPadY - 45, 32, 55);
          tractorBeam.lineStyle(2, 0x67e8f9, 1);
          tractorBeam.strokeRect(beaconX - 16, launchPadY - 45, 32, 55);

          SoundSystem.getInstance().playTargetFound();

          // Player gets lifted up into the ship hatch
          this.tweens.add({
            targets: playerContainer,
            y: launchPadY - 30,
            scaleX: 0.2,
            scaleY: 0.2,
            alpha: 0,
            duration: 500,
            ease: 'Quad.easeIn',
            onComplete: () => {
              tractorBeam.destroy();
              playerContainer.setVisible(false);

              // Explorer is now officially inside the spaceship!
              isBoarded = true;
              drawRocket(0.1);

              // Spawn boarding celebration sparks
              this.spawnParticleBurst(beaconX, launchPadY - 20, 0x38bdf8);
              this.showToast('👨‍🚀 ¡EXPLORADOR A BORDADO DE LA NAVE!');

              // Proceed to Rocket Launch Sequence
              this.startRocketLaunchPhases(
                rocketContainer,
                beaconX,
                launchPadY,
                nextPlanetName,
                targetScene,
                targetPlanetIndex,
                (power) => drawRocket(power)
              );
            },
          });
        },
      });
    };

    // Delay start boarding slightly so camera pan completes
    this.time.delayedCall(200, startBoardingProcess);
  }

  private startRocketLaunchPhases(
    rocketContainer: Phaser.GameObjects.Container,
    beaconX: number,
    launchPadY: number,
    nextPlanetName: string,
    targetScene: string,
    targetPlanetIndex: number,
    drawRocketFn: (power: number) => void
  ): void {
    const { width, height } = this.scale;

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
        drawRocketFn(currentPower);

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
              if (this.isOnlineMatch) {
                this.cameras.main.fadeIn(300, 9, 13, 22);
                this.showToast('🚀 ¡Misión completada! Esperando resultados del equipo...');
                return;
              }
              if (targetScene === 'EndingCinematicScene') {
                this.scene.start('EndingCinematicScene');
              } else if (targetScene === 'GameplayScene') {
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

  private triggerRocketLandingSequence(): void {
    this.isLandingSequenceActive = true;

    const launchPadX = 180;
    const launchPadY = 530;
    const targetX = 300;

    // Hide real player initially
    if (this.player) {
      this.player.setPosition(launchPadX, launchPadY);
      this.player.setVisible(false);
    }

    const beaconObj = this.interactiveObjects.find((o) => o.objectType === 'spaceship_beacon');
    if (!beaconObj) {
      if (this.player) {
        this.player.setPosition(targetX, launchPadY);
        this.player.setVisible(true);
      }
      this.isLandingSequenceActive = false;
      return;
    }

    // Set initial ship offset high up in the sky
    beaconObj.shipOffsetY = -450;

    // Make camera follow the spaceship
    const beaconGo = beaconObj.getPhaserGameObject() as Phaser.GameObjects.Container;
    if (beaconGo) {
      this.cameras.main.startFollow(beaconGo, true, 0.08, 0.08);
    }

    // Thruster sound
    SoundSystem.getInstance().playRocketLaunch();

    // Descent tween for the ship shuttle
    this.tweens.add({
      targets: beaconObj,
      shipOffsetY: 0,
      duration: 2200,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        // Dust cloud as ship approaches landing pad
        if (beaconObj.shipOffsetY > -120 && Math.random() < 0.4) {
          this.spawnParticleBurst(launchPadX + Phaser.Math.Between(-35, 35), launchPadY + 12, 0x94a3b8);
        }
      },
      onComplete: () => {
        // Ensure ship sits cleanly on pad
        beaconObj.shipOffsetY = 0;

        // Touchdown FX
        SoundSystem.getInstance().playTargetFound();
        this.cameras.main.shake(300, 0.008);

        this.spawnParticleBurst(launchPadX - 25, launchPadY + 10, 0xe2e8f0);
        this.spawnParticleBurst(launchPadX + 25, launchPadY + 10, 0xe2e8f0);
        this.spawnParticleBurst(launchPadX, launchPadY + 10, 0x38bdf8);

        // Delayed player exit using the real PlayerEntity
        this.time.delayedCall(350, () => {
          if (this.player) {
            this.player.setPosition(launchPadX, launchPadY);
            this.player.setVisible(true);
            const pGo = this.player.getPhaserGameObject() as Phaser.GameObjects.Container;
            if (pGo) {
              this.cameras.main.startFollow(pGo, true, 0.08, 0.08);
            }

            // Smooth walk from ship hatch to level start position (x=300)
            this.tweens.add({
              targets: pGo,
              x: targetX,
              duration: 900,
              ease: 'Power1.easeOut',
              onUpdate: () => {
                if (this.player) {
                  this.player.facingRight = true;
                  // Trigger walking animation frames on real player avatar
                  this.player.update(16, 2000, 2000);
                }
              },
              onComplete: () => {
                if (this.player) {
                  this.player.clearDestination();
                  this.player.update(0, 2000, 2000); // Stand idle
                }
                this.isLandingSequenceActive = false;
                this.showToast(`🚀 ¡Aterrizaje Exitoso en ${this.currentPlanet.name}! Explorador listo.`);
              },
            });
          } else {
            this.isLandingSequenceActive = false;
          }
        });
      },
    });
  }

  private spawnParticleBurst(x: number, y: number, color: number): void {
    if (this.particleFX) {
      this.particleFX.emitBurst(x, y, color, 14, 150, 'circle');
      return;
    }
    this.particleFX = new ParticleFX(this);
    this.particleFX.emitBurst(x, y, color, 14, 150, 'circle');
  }

  private spawnFloatingText(x: number, y: number, msg: string): void {
    const text = this.add.text(x, y - 10, msg, {
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#38bdf8',
    }).setOrigin(0.5);
    text.setStroke('#090d16', 3);
    text.setDepth(285);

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
    if (!this.isDiagnosticMode) {
      this.isDiagnosticMode = true;
      DichopticObject.directRenderMode = false;
      this.dichopticObjects.forEach((obj) => obj.syncDirectRenderVisibility(false));
      if (!this.dichopticRenderer) {
        const { width, height } = this.scale;
        this.dichopticRenderer = new DichopticRenderer(this, width, height);
      }
      this.dichopticRenderer.setViewMode('ANAGLYPH');
      this.showToast('[DIAGNÓSTICO] Modo Anaglifo Activado (Pulsa [D] para Volver)');
    } else {
      this.isDiagnosticMode = false;
      DichopticObject.directRenderMode = true;
      this.dichopticObjects.forEach((obj) => obj.syncDirectRenderVisibility(true));
      if (this.dichopticRenderer) {
        this.dichopticRenderer.destroy();
        this.dichopticRenderer = undefined;
      }
      this.showToast('🎨 Modo Color Completo Activado');
    }
  }

  private updateCrystalsUI(): void {
    if (this.hudCrystalText) {
      this.hudCrystalText.setText(`💎 ${ShopManager.getInstance().crystals}`);
    }
  }

  private togglePause(): void {
    if (this.isVictoryActive || this.isPlayerDying) return;
    this.isPaused = !this.isPaused;
    SoundSystem.getInstance().playButtonClick();

    if (this.isPaused) {
      if (this.player) this.player.clearDestination();
      const { width, height } = this.scale;
      const modal = this.add.container(width / 2, height / 2);
      modal.setDepth(820);
      modal.setScrollFactor(0);
      this.pauseModalContainer = modal;

      const backdrop = this.add.rectangle(0, 0, width, height, 0x050918, 0.78);
      backdrop.setInteractive();
      const card = this.add.rectangle(0, 0, 380, 260, 0x0b152a, 0.98);
      card.setStrokeStyle(2.5, 0x38bdf8);

      const title = this.add.text(0, -86, '⏸️ JUEGO EN PAUSA', {
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#f8fafc',
      }).setOrigin(0.5);

      const createBtn = (y: number, label: string, fill: number, border: number, onClick: () => void) => {
        const btn = this.add.container(0, y);
        const bg = this.add.rectangle(0, 0, 260, 40, fill, 1);
        bg.setStrokeStyle(2, border);
        bg.setInteractive({ useHandCursor: true });
        const txt = this.add.text(0, 0, label, {
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#ffffff',
        }).setOrigin(0.5);
        btn.add([bg, txt]);
        bg.on('pointerdown', (p: Phaser.Input.Pointer) => {
          p.event.stopPropagation();
          onClick();
        });
        return btn;
      };

      const resumeBtn = createBtn(-22, '▶ CONTINUAR MISIÓN', 0x0284c7, 0x38bdf8, () => this.togglePause());
      const contrastBtn = createBtn(32, '⚙️ AJUSTE DE CONTRASTE', 0x065f46, 0x34d399, () => {
        window.dispatchEvent(new CustomEvent('open-clinical-settings'));
      });
      const mapBtn = createBtn(86, '◀ VOLVER AL MAPA', 0x1e293b, 0x64748b, () => {
        this.isPaused = false;
        this.scene.start('PlanetSelectScene', { unlockedPlanets: this.unlockedPlanets });
      });

      modal.add([backdrop, card, title, resumeBtn, contrastBtn, mapBtn]);
    } else if (this.pauseModalContainer) {
      this.pauseModalContainer.destroy();
      this.pauseModalContainer = undefined;
    }
  }

  public fireLaserWeapon(): void {
    if (this.isVictoryActive || this.isPlayerDying || this.isLandingSequenceActive || !this.player) return;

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
    const maxShots = ShopManager.getInstance().getMaxShotsBeforeOverheat();

    // Update Center Top Segmented Energy Bar (5 glowing blocks)
    if (this.hudEnergySegmentsGraphics) {
      const eg = this.hudEnergySegmentsGraphics;
      eg.clear();
      const totalSegments = 5;
      const segW = 19;
      const segH = 16;
      const gap = 3;

      let activeSegments = totalSegments;
      let fillColor = 0x22c55e;
      let highlightColor = 0x86efac;

      if (this.isOverheated) {
        activeSegments = 0;
        fillColor = 0xef4444;
      } else if (this.consecutiveShots > 0) {
        const ratioRemaining = Math.max(0, (maxShots - this.consecutiveShots) / maxShots);
        activeSegments = Math.max(1, Math.ceil(ratioRemaining * totalSegments));
        if (activeSegments <= 2) {
          fillColor = 0xf59e0b;
          highlightColor = 0xfde047;
        }
      }

      for (let i = 0; i < totalSegments; i++) {
        const sx = i * (segW + gap);
        if (i < activeSegments) {
          eg.fillStyle(fillColor, 1);
          eg.fillRoundedRect(sx, 0, segW, segH, 3);
          eg.fillStyle(highlightColor, 0.55);
          eg.fillRoundedRect(sx + 2, 2, segW - 4, 5, 2);
        } else {
          eg.fillStyle(0x1e293b, 0.65);
          eg.fillRoundedRect(sx, 0, segW, segH, 3);
          eg.lineStyle(1, 0x334155, 0.8);
          eg.strokeRoundedRect(sx, 0, segW, segH, 3);
        }
      }
    }

    if (!this.hudWeaponText || !this.hudWeaponBg) return;

    if (this.isOverheated) {
      const rem = Math.max(0, Math.ceil((this.overheatEndTime - this.time.now) / 1000));
      this.hudWeaponText.setText(`🔥 CALIENTE (${rem}s)`);
      this.hudWeaponBg.setFillStyle(0xef4444, 0.95);
      this.hudWeaponBg.setStrokeStyle(2, 0xfca5a5);
    } else if (this.consecutiveShots > 0) {
      this.hudWeaponText.setText(`💥 DISPARAR (${this.consecutiveShots}/${maxShots})`);
      if (this.consecutiveShots >= Math.floor(maxShots * 0.7)) {
        this.hudWeaponBg.setFillStyle(0xeab308, 0.95);
        this.hudWeaponBg.setStrokeStyle(2, 0xfde047);
      } else {
        this.hudWeaponBg.setFillStyle(0xd97706, 0.95);
        this.hudWeaponBg.setStrokeStyle(2, 0xfbbf24);
      }
    } else {
      this.hudWeaponText.setText('💥 DISPARAR [ESPACIO]');
      this.hudWeaponBg.setFillStyle(0xd97706, 0.95);
      this.hudWeaponBg.setStrokeStyle(2, 0xfbbf24);
    }
  }

  private disintegrateEnemy(enemy: EnemyEntity): void {
    this.localEnemiesKilled += 1;
    this.localScore += enemy.enemyType === 'boss_crystal_lord' ? 400 : 80;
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
      particle.setDepth(280);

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
    this.updateCrystalsUI();
    this.spawnFloatingText(enemyX, enemyY - 20, '✨ DESVANECIDO EN POLVO');
    this.spawnFloatingText(enemyX, enemyY - 45, `+${earnedCrystals} 💎 CRISTALES`);

    if (enemy.enemyType === 'boss_crystal_lord') {
      this.completeObjective('defeat_boss');
      AchievementManager.recordStat('space_treasure', 'sth_boss_defeated', 1);
      this.showToast('👑 ¡EL SEÑOR DE CRISTAL SE HA DESVANECIDO EN POLVO!');
    } else {
      this.showToast(`✨ ¡${enemy.enemyName} se desvaneció en polvo!`);
    }
  }

  private updateHealthBarUI(): void {
    const ratio = Phaser.Math.Clamp(this.playerHp / this.playerMaxHp, 0, 1);

    this.hudHeartGraphics.forEach((hg, index) => {
      hg.clear();
      const heartThresholdLow = index / 3;
      const heartThresholdMid = (index + 0.5) / 3;
      const isFull = ratio > heartThresholdMid;
      const isHalf = !isFull && ratio > heartThresholdLow;

      const fillCol = isFull ? 0xef4444 : isHalf ? 0xf97316 : 0x1e293b;
      const strokeCol = isFull || isHalf ? 0x090d16 : 0x475569;

      // Crisp Vector Heart Shape
      hg.fillStyle(fillCol, 1);
      hg.fillCircle(-5, -2, 6.2);
      hg.fillCircle(5, -2, 6.2);
      hg.fillTriangle(-11, 0, 11, 0, 0, 12);

      hg.lineStyle(2, strokeCol, 1);
      hg.strokeCircle(-5, -2, 6.2);
      hg.strokeCircle(5, -2, 6.2);

      if (isFull || isHalf) {
        hg.fillStyle(0xffffff, 0.6);
        hg.fillCircle(-6.5, -4, 2);
      }
    });

    if (this.hudHealthText) {
      this.hudHealthText.setText(`${Math.max(0, Math.ceil(this.playerHp))}`);
    }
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
    AchievementManager.resetErrorFreeStreak('space_treasure');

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

    // Reset all store upgrades and crystals back to base starting values on death
    ShopManager.getInstance().resetProgress();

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
    if (this.isOnlineMatch) {
      multiplayerClient.finishRun({
        score: this.localScore,
        kills: this.localEnemiesKilled,
        level: this.planetIndex + 1,
        hpPct: 0,
        eliminated: true,
        coopSuccess: false,
        statusLabel: 'Eliminado',
      });
    }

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
      this.isOnlineMatch
        ? `Tu explorador fue eliminado por ${killerName.toUpperCase()} en ${currentPlanet.name}.\nTu equipo continúa la expedición online.`
        : `Tu explorador fue eliminado por ${killerName.toUpperCase()} en ${currentPlanet.name}.\n¡Misión fallida! Tu progreso se reiniciará al Nivel 1.`,
      {
        fontSize: '14px',
        color: '#e2e8f0',
        align: 'center',
        wordWrap: { width: cardW - 60 },
      }
    ).setOrigin(0.5);

    // Countdown Text
    let secondsLeft = 5;
    const timerText = this.add.text(
      0,
      32,
      this.isOnlineMatch
        ? '🛰️ Esperando resultado del escuadrón...'
        : `⏱️ Volviendo a selección de niveles en: ${secondsLeft}s`,
      {
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fde047',
      }
    ).setOrigin(0.5);

    // Glowing Button to Go to Level Select Immediately
    const btnContainer = this.add.container(0, 100);
    const btnBg = this.add.rectangle(0, 0, 340, 48, 0xd97706, 1);
    btnBg.setStrokeStyle(2, 0xfde047);
    btnBg.setInteractive({ useHandCursor: true });

    const btnText = this.add.text(
      0,
      0,
      this.isOnlineMatch ? '✖ OCULTAR AVISO Y VER EQUIPO' : '🚀 IR A NIVELES AHORA (NIVEL 1)',
      {
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ffffff',
      }
    ).setOrigin(0.5);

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
      if (this.isOnlineMatch) {
        container.destroy();
        return;
      }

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

    if (!this.isOnlineMatch) {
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
    }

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
    g.setDepth(480); // Set high depth so bullet is visible above terrain and characters

    // Muzzle flash particle burst at enemy position
    this.spawnParticleBurst(attack.x, attack.y, attack.color);

    if (attack.projectileType === 'crystal_spike') {
      // Sharp Crimson Spike
      g.fillStyle(attack.color, 1);
      g.fillTriangle(-12, -6, 16, 0, -12, 6);
      g.lineStyle(2, 0xffffff, 1);
      g.strokeTriangle(-12, -6, 16, 0, -12, 6);
    } else if (attack.projectileType === 'star_blade') {
      // Purple Crescent Blade Wave
      g.fillStyle(attack.color, 1);
      g.fillCircle(0, 0, 9);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(-2, -2, 4);
      g.lineStyle(2, 0xf0abfc, 1);
      g.strokeCircle(0, 0, 11);
    } else if (attack.projectileType === 'shock_orb') {
      // Heavy Orange Energy Sphere
      g.fillStyle(attack.color, 1);
      g.fillCircle(0, 0, 11);
      g.fillStyle(0xfde047, 1);
      g.fillCircle(-3, -3, 5);
      g.lineStyle(2, 0xffffff, 1);
      g.strokeCircle(0, 0, 11);
    } else if (attack.projectileType === 'boss_orb') {
      // Giant Dark Crystal Boss Orb
      g.fillStyle(attack.color, 1);
      g.fillCircle(0, 0, 16);
      g.fillStyle(0xf472b6, 1);
      g.fillCircle(-4, -4, 7);
      g.lineStyle(2.5, 0xfbbf24, 1);
      g.strokeCircle(0, 0, 16);
    } else if (attack.projectileType === 'photon_beam') {
      // Cyan Photon Laser Beam
      g.fillStyle(attack.color, 1);
      g.fillRoundedRect(-16, -5, 32, 10, 5);
      g.fillStyle(0xffffff, 1);
      g.fillRoundedRect(-12, -2.5, 24, 5, 2.5);
    } else {
      // Default Plasma Laser Bullet
      g.fillStyle(attack.color, 1);
      g.fillCircle(0, 0, 8);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(-2, -2, 3.5);
      g.lineStyle(2, 0xffffff, 0.9);
      g.strokeCircle(0, 0, 8);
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

    if (!this.player || Math.abs(attack.x - this.player.getPosition().x) < 750) {
      SoundSystem.getInstance().playLaserShot();
    }
  }

  update(time: number, rawDelta: number): void {
    if (this.isPaused) return;
    const delta = Math.min(rawDelta, 50);
    this.particleFX?.update(delta);
    if (!this.isVictoryActive && !this.isPlayerDying && !this.isLandingSequenceActive) {
      AchievementManager.tickErrorFree('space_treasure', delta);
    }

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

      const camView = this.cameras.main.worldView;
      const cullMinX = camView.x - 220;
      const cullMaxX = camView.right + 220;

      // Check Zone name based on player coordinates
      const pPos = this.player.getPosition();
      let newZone = 'Valle Estelar';
      if (pPos.x <= 700) newZone = 'Base Camp';
      if (pPos.x > 700 && pPos.x <= 1950) newZone = 'Valle Estelar';
      if (pPos.x > 1950 && pPos.x <= 2450) newZone = 'Puesto de Energía';
      if (pPos.x > 2450) newZone = 'Caverna Cristal';

      if (newZone !== this.currentZoneName) {
        this.currentZoneName = newZone;
        this.hudZoneText.setText(`• ${newZone}`);
        this.showToast(`📍 Entrando en ${newZone}`);

        // Telemetry RECORD AREA_ENTERED
        TelemetryService.getInstance().record('AREA_ENTERED', {
          planetId: this.currentPlanet.id,
          areaName: newZone,
          timestamp: Date.now(),
        });
      }

      // Check proximity prompts and auto-interact (culled to camera viewport + margin)
      for (let i = 0; i < this.npcs.length; i++) {
        const npc = this.npcs[i];
        const nPos = npc.getPosition();
        if (nPos.x < cullMinX || nPos.x > cullMaxX) continue;
        const dx = pPos.x - nPos.x;
        const dy = pPos.y - nPos.y;
        npc.setPromptVisible(dx * dx + dy * dy <= 5625);
        npc.update(delta);
      }

      // Interactive map flora sway & proximity squishy bounce (frustum-culled)
      for (let i = 0; i < this.sceneryObjects.length; i++) {
        const decor = this.sceneryObjects[i];
        const dPos = decor.getPosition();
        if (dPos.x < cullMinX || dPos.x > cullMaxX) continue;
        decor.update(time, delta);
        const dx = pPos.x - dPos.x;
        const dy = pPos.y - dPos.y;
        if (dx * dx + dy * dy <= 3025) {
          decor.triggerBounce(time);
        }
      }

      for (let i = 0; i < this.interactiveObjects.length; i++) {
        const io = this.interactiveObjects[i];
        const ioPos = io.getPosition();
        if (ioPos.x < cullMinX || ioPos.x > cullMaxX) continue;
        const dx = pPos.x - ioPos.x;
        const dy = pPos.y - ioPos.y;
        const dSq = dx * dx + dy * dy;
        if (dSq <= 2025 && io.objectType === 'power_cell' && !io.isActivated) {
          this.handleObjectInteraction(io);
        }
        io.setPromptVisible(dSq <= 5625);
        io.update(delta);
      }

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
        const prevX = proj.x;
        const prevY = proj.y;

        const step = proj.vx * (delta / 1000);
        proj.x += step;
        proj.distance += Math.abs(step);
        proj.graphics.setPosition(proj.x, proj.y);

        let hit = false;
        for (const enemy of this.enemies) {
          if (!enemy.isDefeated) {
            const bounds = enemy.getHitBounds();
            // Generous simple box hitbox on enemies so player shots register cleanly without pixel hunting
            if (simpleProjectileHitsBox(prevX, prevY, proj.x, proj.y, bounds.minX, bounds.minY, bounds.maxX, bounds.maxY, 8)) {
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
          if (
            attacks &&
            Array.isArray(attacks) &&
            !this.isLandingSequenceActive &&
            !this.isVictoryActive &&
            !this.isPlayerDying
          ) {
            attacks.forEach((atk) => this.spawnEnemyProjectile(atk));
          }

          const ePos = enemy.getPosition();
          const dx = pPos.x - ePos.x;
          const dy = pPos.y - ePos.y;

          // Simple forgiving contact box (no Math.hypot)
          if (dx * dx + dy * dy <= 324 && !this.isPlayerDying && !this.isPlayerInvulnerable) {
            const dmg = enemy.enemyType === 'boss_crystal_lord' ? 20 : 12;
            this.damagePlayer(dmg, enemy.enemyName);
          }
        }
      });

      const isMobile = isMobilePerfDevice();

      // Update Enemy Projectiles
      for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
        const proj = this.enemyProjectiles[i];
        const prevX = proj.x;
        const prevY = proj.y;
        const dtSec = delta / 1000;
        const stepX = proj.vx * dtSec;
        const stepY = proj.vy * dtSec;
        proj.x += stepX;
        proj.y += stepY;
        proj.distance += Math.abs(stepX) + Math.abs(stepY);
        proj.graphics.setPosition(proj.x, proj.y);

        // Lighter particle trail on mobile
        if (Math.random() < (isMobile ? 0.08 : 0.25)) {
          this.spawnParticleBurst(proj.x - proj.vx * 0.02, proj.y - proj.vy * 0.02, 0xef4444);
        }

        // Simple forgiving inner player core box (no exact hitbox)
        const playerMinX = pPos.x - 19;
        const playerMaxX = pPos.x + 19;
        const playerMinY = pPos.y - 44;
        const playerMaxY = pPos.y + 14;

        if (
          !this.isPlayerDying &&
          !this.isPlayerInvulnerable &&
          simpleProjectileHitsBox(
            prevX,
            prevY,
            proj.x,
            proj.y,
            playerMinX,
            playerMinY,
            playerMaxX,
            playerMaxY,
            0
          )
        ) {
          this.spawnParticleBurst(proj.x, proj.y, 0xef4444);
          this.damagePlayer(proj.damage, proj.weaponName);
          this.showToast(`💥 ¡IMPACTO DE ${proj.weaponName.toUpperCase()}! (-${proj.damage} HP)`);
          proj.graphics.destroy();
          this.enemyProjectiles.splice(i, 1);
          continue;
        }

        if (
          proj.x < -120 ||
          proj.x > this.worldWidth + 120 ||
          proj.y < -120 ||
          proj.y > this.worldHeight + 120 ||
          proj.distance > 4200
        ) {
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


    // Dynamic Y-sorted depth for gameplay entities (190..235) in direct render mode
    const ySortDepth = (entity: DichopticObject) => {
      const go = entity.getPhaserGameObject() as Phaser.GameObjects.Container;
      if (go) {
        go.setDepth(190 + (entity.getPosition().y - 400) * 0.15);
      }
    };

    if (this.player) ySortDepth(this.player);
    this.npcs.forEach(ySortDepth);
    this.interactiveObjects.forEach(ySortDepth);
    this.targetCrystals.forEach(ySortDepth);
    this.enemies.forEach(ySortDepth);
    this.powerups.forEach(ySortDepth);

    // 2. Render Dichoptic Anaglyph Pipeline ONLY when diagnostic mode [D] is active
    if (this.isDiagnosticMode && this.dichopticRenderer) {
      this.dichopticRenderer.render(
        this.dichopticObjects,
        this.currentPlanet.bgColor,
        this.cameras.main.scrollX,
        this.cameras.main.scrollY
      );
    }

    // 3. Online Co-op Teammate Synchronization & Rendering
    if (this.isOnlineMatch) {
      this.updateOnlineCoop(delta);
    }
  }

  private setupOnlineCoopRelay(): void {
    if (this.mpRelayUnsub) {
      this.mpRelayUnsub();
    }
    this.mpRelayUnsub = multiplayerClient.onActionRelay((relay) => {
      if (relay.kind === 'st_pos') {
        const rx = Number(relay.payload?.x ?? 300);
        const ry = Number(relay.payload?.y ?? 530);
        const planet = Number(relay.payload?.planet ?? this.planetIndex);
        const facingRight = relay.payload?.facingRight !== false;
        let entry = this.remoteAstronauts.get(relay.playerId);
        if (!entry) {
          const labelObj = this.add
            .text(rx, ry - 52, relay.playerName, {
              fontSize: '11px',
              fontStyle: 'bold',
              color: relay.playerColor || '#38bdf8',
              backgroundColor: '#020617cc',
              padding: { x: 4, y: 1 },
            })
            .setOrigin(0.5)
            .setDepth(216);
          entry = {
            name: relay.playerName,
            color: relay.playerColor || '#38bdf8',
            x: rx,
            y: ry,
            targetX: rx,
            targetY: ry,
            facingRight,
            planetIndex: planet,
            labelObj,
          };
          this.remoteAstronauts.set(relay.playerId, entry);
        } else {
          entry.targetX = rx;
          entry.targetY = ry;
          entry.facingRight = facingRight;
          entry.planetIndex = planet;
        }
      } else if (relay.kind === 'st_cell') {
        if (Number(relay.payload?.planet) !== this.planetIndex) return;
        const key = typeof relay.payload?.key === 'string' ? relay.payload.key : '';
        const io = this.interactiveObjects.find(
          (o) => o.objectType === 'power_cell' && o.objectId === key
        );
        if (io && !io.isActivated) {
          io.setActivated(true);
          io.getPhaserGameObject().setActive(false);
          (io.getPhaserGameObject() as Phaser.GameObjects.Container).setVisible(false);
          this.powerCellsCollected += 1;
          const pos = io.getPosition();
          this.spawnParticleBurst(pos.x, pos.y, 0x38bdf8);
          this.showToast(
            `⚡ ${relay.playerName} recogió célula (${this.powerCellsCollected}/${this.totalPowerCellsNeeded})`
          );
        }
      } else if (relay.kind === 'st_gate') {
        if (Number(relay.payload?.planet) !== this.planetIndex) return;
        if (!this.gateUnlocked) {
          const socketObj = this.interactiveObjects.find((o) => o.objectType === 'power_socket');
          const gateObj = this.interactiveObjects.find((o) => o.objectType === 'energy_gate');
          socketObj?.setActivated(true);
          gateObj?.setActivated(true);
          this.gateUnlocked = true;
          this.completeObjective('collect_cells');
          this.showToast(`🔓 ${relay.playerName} desbloqueó el Portal de Energía!`);
        }
      } else if (relay.kind === 'st_crystal') {
        if (Number(relay.payload?.planet) !== this.planetIndex) return;
        const cid = typeof relay.payload?.id === 'string' ? relay.payload.id : '';
        const crystal = this.targetCrystals.find((c) => c.targetId === cid);
        if (crystal && !crystal.isSelected) {
          crystal.markSelected();
          const cPos = crystal.getPosition();
          this.spawnParticleBurst(cPos.x, cPos.y, 0x38bdf8);
          const remaining = this.targetCrystals.filter((c) => !c.isSelected).length;
          this.showToast(
            `💎 ${relay.playerName} recogió un cristal (${this.targetCrystals.length - remaining}/${this.targetCrystals.length})`
          );
          if (remaining === 0) {
            this.completeObjective('find_crystals');
          }
        }
      }
    });
  }

  private updateOnlineCoop(delta: number): void {
    if (this.player) {
      const pPos = this.player.getPosition();
      if (Math.abs(pPos.x - this.lastPlayerX) > 0.3) {
        this.localFacingRight = pPos.x >= this.lastPlayerX;
        this.lastPlayerX = pPos.x;
      }

      this.mpPosAccum += delta;
      if (this.mpPosAccum >= 66) {
        this.mpPosAccum = 0;
        multiplayerClient.sendAction('st_pos', {
          x: Math.round(pPos.x),
          y: Math.round(pPos.y),
          planet: this.planetIndex,
          facingRight: this.localFacingRight,
        });
      }

      this.mpTelAccum += delta;
      if (this.mpTelAccum >= 320) {
        this.mpTelAccum = 0;
        const completedCount = this.objectives.filter((o) => o.completed).length;
        const pct = Math.min(
          99,
          Math.round((completedCount / Math.max(1, this.objectives.length)) * 100)
        );
        multiplayerClient.sendTelemetry({
          score: this.localScore,
          kills: this.localEnemiesKilled,
          level: this.planetIndex + 1,
          hpPct: Math.round((this.playerHp / Math.max(1, this.playerMaxHp)) * 100),
          progressPct: pct,
          statusLabel: this.currentZoneName,
        });
      }
    }

    if (!this.allyGraphics) return;
    this.allyGraphics.clear();

    const lerp = Math.min(1, delta / 110);
    this.remoteAstronauts.forEach((ally) => {
      ally.x += (ally.targetX - ally.x) * lerp;
      ally.y += (ally.targetY - ally.y) * lerp;

      if (ally.planetIndex !== this.planetIndex) {
        ally.labelObj?.setVisible(false);
        return;
      }
      ally.labelObj?.setVisible(true);
      ally.labelObj?.setPosition(ally.x, ally.y - 54);

      const suitCol = parseInt((ally.color || '#38bdf8').replace('#', ''), 16) || 0x38bdf8;
      // Jetpack
      const packX = ally.facingRight ? ally.x - 14 : ally.x + 8;
      this.allyGraphics!.fillStyle(0x334155, 0.9);
      this.allyGraphics!.fillRoundedRect(packX, ally.y - 22, 7, 18, 2);
      // Suit body
      this.allyGraphics!.fillStyle(0xe2e8f0, 0.88);
      this.allyGraphics!.fillRoundedRect(ally.x - 11, ally.y - 24, 22, 22, 6);
      this.allyGraphics!.lineStyle(2, suitCol, 0.95);
      this.allyGraphics!.strokeRoundedRect(ally.x - 11, ally.y - 24, 22, 22, 6);
      // Helmet + visor
      this.allyGraphics!.fillStyle(0xf8fafc, 0.94);
      this.allyGraphics!.fillCircle(ally.x, ally.y - 32, 13);
      this.allyGraphics!.lineStyle(2, suitCol, 1);
      this.allyGraphics!.strokeCircle(ally.x, ally.y - 32, 13);
      const visorOffset = ally.facingRight ? 3 : -3;
      this.allyGraphics!.fillStyle(suitCol, 0.9);
      this.allyGraphics!.fillEllipse(ally.x + visorOffset, ally.y - 32, 14, 9);
      // Feet
      this.allyGraphics!.fillStyle(suitCol, 0.9);
      this.allyGraphics!.fillRoundedRect(ally.x - 10, ally.y - 2, 7, 7, 2);
      this.allyGraphics!.fillRoundedRect(ally.x + 3, ally.y - 2, 7, 7, 2);
    });
  }
}
