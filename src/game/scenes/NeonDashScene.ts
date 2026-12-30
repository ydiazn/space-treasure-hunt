import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SoundSystem } from '../systems/SoundSystem';
import { TutorialModeManager } from '../systems/TutorialModeManager';
import { AchievementManager } from '../systems/AchievementManager';
import { TelemetryService } from '../telemetry/TelemetryService';
import { ParticleFX, triggerImpactJuice } from '../graphics/ParticleFX';
import { multiplayerClient } from '../../services/multiplayerClient';
import { aabbOverlap, isMobilePerfDevice } from '../config/mobilePerf';
import { DirtyHudTracker } from '../performance/GamePerfUtils';
import {
  DASH_CEILING_Y,
  DASH_GROUND_Y,
  DASH_LEVEL_THEMES,
  DashGameMode,
  DashLevelTheme,
  DashObstacle,
  buildDashLevel,
} from './neonDashData';

interface TrailPoint {
  x: number;
  y: number;
  rot: number;
  mode: DashGameMode;
  scaleX: number;
  scaleY: number;
  alpha: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: number;
  alpha: number;
}

interface AmbientEmber {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
}

export class NeonDashScene extends Phaser.Scene {
  private soundSystem!: SoundSystem;
  private telemetry!: TelemetryService;
  private particleFX!: ParticleFX;

  private readonly groundY = DASH_GROUND_Y;
  private readonly ceilingY = DASH_CEILING_Y;
  private readonly playerHalf = 17;

  private initialStartLevel = 1;
  private currentLevel = 1;
  private readonly totalLevels = DASH_LEVEL_THEMES.length;
  private theme: DashLevelTheme = DASH_LEVEL_THEMES[0];

  private scrollSpeed = 355;
  private speedMultiplier = 1.0;
  private gravityDir: 1 | -1 = 1;
  private playerX = 210;
  private playerY = DASH_GROUND_Y - 17;
  private playerVy = 0;
  private playerRotation = 0;
  private playerScaleX = 1;
  private playerScaleY = 1;
  private isGrounded = false;
  private gameMode: DashGameMode = 'CUBE';

  private readonly gravity = 2900;
  private readonly jumpForce = -655;
  private readonly padForce = -1040;
  private readonly padMiniForce = -780;
  private readonly bounceForce = -820;
  private readonly orbForce = -680;
  private readonly orbHighForce = -900;
  private jumpBufferTimer = 0;
  private dashTimer = 0;
  private postDashGraceTimer = 0;
  private ufoFlapTimer = 0;
  private modeMorphFlash = 0;
  private milestone50Hit = false;
  private milestone90Hit = false;

  private obstacles: DashObstacle[] = [];
  private levelLength = 6650;
  private distanceTraveled = 0;

  private animTime = 0;
  private trailTimer = 0;
  private dustTimer = 0;
  private playerTrail: TrailPoint[] = [];
  private wavePoints: Array<{ x: number; y: number }> = [];
  private shockwaves: Shockwave[] = [];
  private bgStars: Array<{ x: number; y: number; r: number; speed: number; phase: number }> = [];
  private ambientEmbers: AmbientEmber[] = [];
  private hudDirty = new DirtyHudTracker();

  private score = 0;
  private starsCollected = 0;
  private readonly totalStarsInLevel = 3;
  private attempts = 1;
  private isPaused = false;
  private isRespawning = false;
  private respawnTimer = 0;
  private isVictory = false;

  private bgGraphics!: Phaser.GameObjects.Graphics;
  private worldGraphics!: Phaser.GameObjects.Graphics;
  private trailGraphics!: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private playerGraphics!: Phaser.GameObjects.Graphics;

  private progressText!: Phaser.GameObjects.Text;
  private attemptsText!: Phaser.GameObjects.Text;
  private starsHudText!: Phaser.GameObjects.Text;
  private modeBadgeText!: Phaser.GameObjects.Text;
  private levelTitleText!: Phaser.GameObjects.Text;
  private bannerText!: Phaser.GameObjects.Text;
  private progressBarBg!: Phaser.GameObjects.Rectangle;
  private progressBarFill!: Phaser.GameObjects.Rectangle;
  private pauseOverlay?: Phaser.GameObjects.Container;

  private isOnlineMatch = false;
  private runStartMs = 0;
  private mpPosAccum = 0;
  private mpTelAccum = 0;
  private mpRelayUnsub?: () => void;
  private remoteRacers = new Map<
    string,
    {
      name: string;
      colorHex: string;
      dist: number;
      targetDist: number;
      y: number;
      targetY: number;
      rot: number;
      mode: DashGameMode;
      pct: number;
      labelObj?: Phaser.GameObjects.Text;
    }
  >();

  private spaceKey!: Phaser.Input.Keyboard.Key;
  private upKey!: Phaser.Input.Keyboard.Key;
  private wKey!: Phaser.Input.Keyboard.Key;
  private pauseKey!: Phaser.Input.Keyboard.Key;
  private escKey!: Phaser.Input.Keyboard.Key;

  constructor() {
    super({ key: 'NeonDashScene' });
  }

  init(data?: { startLevel?: number }): void {
    this.initialStartLevel = Phaser.Math.Clamp(data?.startLevel ?? 1, 1, this.totalLevels);
  }

  create(): void {
    const { width, height } = this.scale;
    this.soundSystem = SoundSystem.getInstance();
    this.telemetry = TelemetryService.getInstance();

    this.currentLevel = this.initialStartLevel;
    this.attempts = 1;
    this.score = 0;
    this.starsCollected = 0;
    this.isVictory = false;
    this.isPaused = false;
    this.isRespawning = false;
    this.respawnTimer = 0;
    this.distanceTraveled = 0;
    this.animTime = 0;
    this.playerTrail = [];
    this.wavePoints = [];
    this.shockwaves = [];

    this.bgStars = Array.from({ length: 68 }, () => ({
      x: Math.random() * width,
      y: this.ceilingY + 12 + Math.random() * (this.groundY - this.ceilingY - 80),
      r: 0.9 + Math.random() * 1.6,
      speed: 20 + Math.random() * 48,
      phase: Math.random() * Math.PI * 2,
    }));

    this.ambientEmbers = Array.from({ length: 28 }, () => ({
      x: Math.random() * width,
      y: this.ceilingY + 18 + Math.random() * (this.groundY - this.ceilingY - 36),
      vx: -(55 + Math.random() * 110),
      vy: (Math.random() - 0.5) * 26,
      r: 1.5 + Math.random() * 2.2,
      alpha: 0.25 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
    }));

    if (this.input.keyboard) {
      this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      this.upKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
      this.wKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
      this.pauseKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.P);
      this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    }

    this.bgGraphics = this.add.graphics().setDepth(0);
    this.worldGraphics = this.add.graphics().setDepth(1);
    this.trailGraphics = this.add.graphics().setDepth(2);
    this.fxGraphics = this.add.graphics().setDepth(3);
    this.playerGraphics = this.add.graphics().setDepth(4);

    this.particleFX = new ParticleFX(this);

    this.isOnlineMatch = multiplayerClient.isInActiveMatch('neon_dash');
    this.runStartMs = Date.now();
    this.mpPosAccum = 0;
    this.mpTelAccum = 0;
    this.remoteRacers.clear();
    if (this.isOnlineMatch) {
      this.currentLevel = (Math.abs(multiplayerClient.getRoomSeed()) % 3) + 1;
    }

    this.createUI(width, height);
    this.loadLevel(this.currentLevel);

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.y < 56 || pointer.y > height - 34) return;
      this.triggerJumpInput();
    });

    this.telemetry.logEvent('PLANET_STARTED', {
      game: 'NeonDash90s',
      contrast: GameConfig.clinical.fellowEyeContrast,
      level: this.currentLevel,
    });

    if (this.isOnlineMatch) {
      this.mpRelayUnsub = multiplayerClient.onActionRelay((relay) => {
        const myId = multiplayerClient.getSnapshot().clientId;
        if (!myId || relay.playerId === myId) return;
        if (relay.kind === 'nd_pos') {
          const p = relay.payload;
          const dist = Number(p.d ?? 0);
          const y = Number(p.y ?? DASH_GROUND_Y - 17);
          const rot = Number(p.r ?? 0);
          const mode = (typeof p.m === 'string' ? p.m : 'CUBE') as DashGameMode;
          const pct = Number(p.p ?? 0);
          let r = this.remoteRacers.get(relay.playerId);
          if (!r) {
            const labelObj = this.add
              .text(-100, -100, relay.playerName.slice(0, 11), {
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
              dist,
              targetDist: dist,
              y,
              targetY: y,
              rot,
              mode,
              pct,
              labelObj,
            };
            this.remoteRacers.set(relay.playerId, r);
          } else {
            r.targetDist = dist;
            r.targetY = y;
            r.rot = rot;
            r.mode = mode;
            r.pct = pct;
          }
        }
      });
    } else {
      TutorialModeManager.attachFirstLevelOverlay(this, {
        gameId: 'neon_dash',
        isFirstLevel: this.currentLevel === 1,
        onPauseChange: (paused) => {
          this.isPaused = paused;
        },
      });
    }

    this.events.once('shutdown', () => {
      this.mpRelayUnsub?.();
      this.mpRelayUnsub = undefined;
      this.remoteRacers.forEach((r) => r.labelObj?.destroy());
      this.remoteRacers.clear();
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
      return Math.max(0.28, Math.min(1.0, GameConfig.clinical.fellowEyeContrast / 100));
    }
    return 1.0;
  }

  private createUI(width: number, height: number): void {
    const uiDepth = 50;

    const topBar = this.add.rectangle(width / 2, 27, width, 54, 0x030712, 0.96).setDepth(uiDepth);
    topBar.setStrokeStyle(1.5, 0x1e293b);

    this.levelTitleText = this.add.text(16, 17, '', {
      fontSize: '13.5px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#38bdf8',
    }).setOrigin(0, 0.5).setDepth(uiDepth + 1);

    this.modeBadgeText = this.add.text(16, 38, '🔷 CUBO • 1.0x', {
      fontSize: '11px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#cbd5e1',
    }).setOrigin(0, 0.5).setDepth(uiDepth + 1);

    const gaugeContainer = this.add.container(width / 2 - 20, 27).setDepth(uiDepth + 1);

    const boltBox = this.add.rectangle(-122, 0, 26, 26, 0x0f172a, 1);
    boltBox.setStrokeStyle(1.5, 0x38bdf8);
    const boltText = this.add.text(-122, 0, '⚡', { fontSize: '13px' }).setOrigin(0.5);

    this.progressBarBg = this.add.rectangle(0, 0, 190, 20, 0x090d16, 1);
    this.progressBarBg.setStrokeStyle(2, 0x334155);

    this.progressBarFill = this.add.rectangle(-93, 0, 0, 14, 0x38bdf8, 1);
    this.progressBarFill.setOrigin(0, 0.5);

    this.progressText = this.add.text(106, 0, '0%', {
      fontSize: '14px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#f8fafc',
    }).setOrigin(0, 0.5);

    gaugeContainer.add([boltBox, boltText, this.progressBarBg, this.progressBarFill, this.progressText]);

    this.starsHudText = this.add.text(width - 336, 27, '⭐ 0/3', {
      fontSize: '14px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#facc15',
    }).setOrigin(0, 0.5).setDepth(uiDepth + 1);

    this.attemptsText = this.add.text(width - 256, 27, 'INTENTO: 1', {
      fontSize: '14px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#e2e8f0',
    }).setOrigin(0, 0.5).setDepth(uiDepth + 1);

    const cfgBg = this.add.rectangle(width - 110, 27, 32, 30, 0x0f172a, 1)
      .setDepth(uiDepth + 1)
      .setInteractive({ useHandCursor: true })
      .setStrokeStyle(1.5, 0x38bdf8);
    this.add.text(width - 110, 27, '⚙️', { fontSize: '14px' }).setOrigin(0.5).setDepth(uiDepth + 2);
    cfgBg.on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation();
      this.soundSystem.playButtonClick();
      if (!this.isPaused && !this.isVictory) this.togglePause(true);
      window.dispatchEvent(new CustomEvent('open-clinical-settings'));
    });

    const pauseBg = this.add.rectangle(width - 70, 27, 32, 30, 0x1e3a8a, 1)
      .setDepth(uiDepth + 1)
      .setInteractive({ useHandCursor: true })
      .setStrokeStyle(1.5, 0x60a5fa);
    this.add.text(width - 70, 27, '❚❚', { fontSize: '12px', fontStyle: 'bold', color: '#ffffff' })
      .setOrigin(0.5)
      .setDepth(uiDepth + 2);
    pauseBg.on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation();
      this.soundSystem.playButtonClick();
      this.togglePause();
    });

    const exitBg = this.add.rectangle(width - 30, 27, 32, 30, 0x991b1b, 1)
      .setDepth(uiDepth + 1)
      .setInteractive({ useHandCursor: true })
      .setStrokeStyle(1.5, 0xf87171);
    this.add.text(width - 30, 27, '✖', { fontSize: '13px', fontStyle: 'bold', color: '#ffffff' })
      .setOrigin(0.5)
      .setDepth(uiDepth + 2);
    exitBg.on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation();
      this.soundSystem.playButtonClick();
      this.scene.start('NeonDashWelcomeScene');
    });

    this.bannerText = this.add.text(width / 2, 118, '', {
      fontSize: '20px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#38bdf8',
      stroke: '#020617',
      strokeThickness: 5,
    }).setOrigin(0.5).setDepth(20);

    const footerY = height - 17;
    const footerBg = this.add.rectangle(width / 2, footerY, width, 34, 0x030712, 0.96).setDepth(uiDepth);
    footerBg.setStrokeStyle(1, 0x1e293b);

    this.add.text(
      width / 2,
      footerY,
      '[ESPACIO] / [▲] / [W] / [CLIC] Saltar o Volar  •  Gravedad 🔄  •  Dash 💨  •  [P] Pausa',
      {
        fontSize: '12px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#fde047',
      }
    ).setOrigin(0.5).setDepth(uiDepth + 1);
  }

  private loadLevel(levelNum: number): void {
    this.currentLevel = Phaser.Math.Clamp(levelNum, 1, this.totalLevels);
    this.theme = DASH_LEVEL_THEMES[this.currentLevel - 1];

    this.levelTitleText.setText(`${this.theme.name.toUpperCase()} (${this.theme.difficulty})`);
    this.levelTitleText.setColor(this.theme.accentHex);
    this.progressBarFill.setFillStyle(this.theme.accentColor, 1);

    this.bannerText.setText(`${this.theme.name} — ${this.theme.difficulty}`);
    this.bannerText.setColor(this.theme.accentHex);
    this.bannerText.setAlpha(1);
    this.animTime = 0;

    this.resetRunState();
    const built = buildDashLevel(this.currentLevel);
    this.obstacles = built.obstacles;
    this.levelLength = built.levelLength;
  }

  private resetRunState(): void {
    this.distanceTraveled = 0;
    this.starsCollected = 0;
    this.gameMode = 'CUBE';
    this.gravityDir = 1;
    this.speedMultiplier = 1.0;
    this.scrollSpeed = this.theme.baseSpeed;
    this.playerX = 210;
    this.playerY = this.groundY - this.playerHalf;
    this.playerVy = 0;
    this.playerRotation = 0;
    this.playerScaleX = 1;
    this.playerScaleY = 1;
    this.isGrounded = true;
    this.jumpBufferTimer = 0;
    this.dashTimer = 0;
    this.postDashGraceTimer = 0;
    this.ufoFlapTimer = 0;
    this.modeMorphFlash = 0;
    this.milestone50Hit = false;
    this.milestone90Hit = false;
    this.playerTrail = [];
    this.wavePoints = [];
    this.shockwaves = [];
    this.starsHudText.setText(`⭐ 0/${this.totalStarsInLevel}`);
    this.updateModeBadge();
  }

  private updateModeBadge(): void {
    const modeLabel =
      this.gameMode === 'CUBE'
        ? '🔷 CUBO'
        : this.gameMode === 'SHIP'
          ? '🚀 NAVE'
          : this.gameMode === 'UFO'
            ? '🛸 UFO'
            : '⚡ WAVE';
    const speedLabel =
      this.speedMultiplier > 1.05
        ? `⚡ ${this.speedMultiplier.toFixed(2)}x`
        : this.speedMultiplier < 0.92
          ? `⏱️ ${this.speedMultiplier.toFixed(2)}x`
          : '1.0x';
    const gravLabel = this.gravityDir === -1 ? ' • ⬆️ INV' : '';
    this.modeBadgeText.setText(`${modeLabel} • ${speedLabel}${gravLabel}`);
    this.modeBadgeText.setColor(
      this.speedMultiplier > 1.05
        ? '#facc15'
        : this.speedMultiplier < 0.92
          ? '#34d399'
          : '#cbd5e1'
    );
  }

  override update(_time: number, delta: number): void {
    const deltaSec = Math.min(0.05, delta / 1000);

    if (
      Phaser.Input.Keyboard.JustDown(this.pauseKey) ||
      Phaser.Input.Keyboard.JustDown(this.escKey)
    ) {
      if (!this.isVictory && !this.isRespawning) {
        this.soundSystem.playButtonClick();
        this.togglePause();
      }
      return;
    }

    if (this.isPaused || this.isVictory) return;

    this.animTime += deltaSec;
    if (this.animTime > 2.4 && this.bannerText.alpha > 0) {
      this.bannerText.setAlpha(Math.max(0, this.bannerText.alpha - deltaSec * 1.4));
    }

    this.updateFX(deltaSec);

    if (this.isRespawning) {
      this.respawnTimer -= deltaSec;
      this.particleFX.update(deltaSec);
      this.renderBackdrop();
      this.renderWorld();
      this.renderFX();
      if (this.respawnTimer <= 0) {
        this.completeRespawn();
      }
      return;
    }

    AchievementManager.tickErrorFree('neon_dash', delta);

    if (
      Phaser.Input.Keyboard.JustDown(this.spaceKey) ||
      Phaser.Input.Keyboard.JustDown(this.upKey) ||
      Phaser.Input.Keyboard.JustDown(this.wKey)
    ) {
      this.triggerJumpInput();
    }
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - deltaSec);
    }

    const pointerHeld = this.input.activePointer.isDown && this.input.activePointer.y >= 56;
    const holdingThrust =
      this.spaceKey.isDown || this.upKey.isDown || this.wKey.isDown || pointerHeld;

    const visMinX = this.distanceTraveled - 220;
    const visMaxX = this.distanceTraveled + this.scale.width + 240;
    for (let i = 0; i < this.obstacles.length; i++) {
      const obs = this.obstacles[i];
      if (obs.x < visMinX || obs.x > visMaxX) continue;
      if (obs.type === 'saw' && obs.oscAmp && obs.oscSpeed && obs.baseY !== undefined) {
        obs.y = obs.baseY + Math.sin(this.animTime * obs.oscSpeed + (obs.oscPhase ?? 0)) * obs.oscAmp;
      }
    }

    if (this.ufoFlapTimer > 0) this.ufoFlapTimer = Math.max(0, this.ufoFlapTimer - deltaSec);
    if (this.modeMorphFlash > 0) this.modeMorphFlash = Math.max(0, this.modeMorphFlash - deltaSec * 3.5);

    const dashBoostMult = this.dashTimer > 0 ? 1.25 : 1.0;
    const effectiveSpeed = this.scrollSpeed * this.speedMultiplier * dashBoostMult;
    this.distanceTraveled += effectiveSpeed * deltaSec;
    const progress = Math.min(100, Math.floor((this.distanceTraveled / this.levelLength) * 100));
    this.hudDirty.setText('progress', this.progressText, `${progress}%`);
    this.progressBarFill.width = (progress / 100) * 186;

    if (this.isOnlineMatch) {
      this.mpPosAccum += deltaSec;
      this.mpTelAccum += deltaSec;
      if (this.mpPosAccum >= 0.065) {
        this.mpPosAccum = 0;
        multiplayerClient.sendAction('nd_pos', {
          d: Math.round(this.distanceTraveled),
          y: Math.round(this.playerY),
          r: Math.round(this.playerRotation),
          m: this.gameMode,
          p: progress,
        });
      }
      if (this.mpTelAccum >= 0.35) {
        this.mpTelAccum = 0;
        multiplayerClient.sendTelemetry({
          score: progress * 20 + this.starsCollected * 150,
          progressPct: progress,
          level: this.currentLevel,
          statusLabel: `Nv.${this.currentLevel} • ${progress}%`,
        });
      }
      this.remoteRacers.forEach((r) => {
        r.dist += (r.targetDist - r.dist) * Math.min(1, deltaSec * 12);
        r.y += (r.targetY - r.y) * Math.min(1, deltaSec * 12);
      });
    }

    if (progress >= 50 && !this.milestone50Hit) {
      this.milestone50Hit = true;
      AchievementManager.recordStat('neon_dash', 'nd_halfway', 1);
      this.soundSystem.playDashMilestone();
      this.spawnShockwave(this.playerX, this.playerY, 72, this.theme.accentColor);
      this.showFloatScore(this.playerX, this.playerY - 40, '🔥 50% SECTOR!', this.theme.accentHex);
    }
    if (progress >= 90 && !this.milestone90Hit) {
      this.milestone90Hit = true;
      this.soundSystem.playDashMilestone();
      this.spawnShockwave(this.playerX, this.playerY, 84, 0x4ade80);
      this.showFloatScore(this.playerX, this.playerY - 40, '🏁 ¡RECTA FINAL!', '#86efac');
    }

    if (progress >= 100) {
      this.handleLevelVictory();
      return;
    }

    const prevY = this.playerY;
    const prevVy = this.playerVy;
    const wasGrounded = this.isGrounded;

    // 1) DASH ORB SONIC LOCK OR VEHICLE PHYSICS
    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - deltaSec);
      if (this.dashTimer === 0) {
        this.postDashGraceTimer = 0.16;
      }
      this.playerVy = 0;
      this.playerRotation = 0;
      this.dustTimer += deltaSec;
      if (this.dustTimer >= 0.024) {
        this.dustTimer = 0;
        this.particleFX.emitBurst(this.playerX - 18, this.playerY, 0x4ade80, 4, 210, 'spark');
      }
    } else {
      if (this.postDashGraceTimer > 0) {
        this.postDashGraceTimer = Math.max(0, this.postDashGraceTimer - deltaSec);
      }
      if (this.gameMode === 'CUBE') {
      this.playerVy += this.gravity * this.gravityDir * deltaSec;
      this.playerVy =
        this.gravityDir === 1
          ? Math.min(1150, this.playerVy)
          : Math.max(-1150, this.playerVy);
      this.playerY += this.playerVy * deltaSec;

      this.isGrounded = false;
      const pLeft = this.playerX - 13;
      const pRight = this.playerX + 13;
      const pTop = this.playerY - this.playerHalf;
      const pBottom = this.playerY + this.playerHalf;

      for (const obs of this.obstacles) {
        if (
          !obs.active ||
          (obs.type !== 'block' && obs.type !== 'pillar' && obs.type !== 'bounce_block')
        ) {
          continue;
        }

        const rx = obs.x - this.distanceTraveled;
        if (rx > this.playerX + 70 || rx + obs.w < this.playerX - 70) continue;

        if (aabbOverlap(pLeft, pTop, pRight, pBottom, rx, obs.y, rx + obs.w, obs.y + obs.h)) {
          if (this.gravityDir === 1) {
            const prevFeet = prevY + this.playerHalf;
            const currFeet = this.playerY + this.playerHalf;
            if ((prevFeet <= obs.y + 20 || currFeet <= obs.y + 18) && this.playerVy >= -60) {
              if (obs.type === 'bounce_block') {
                this.playerY = obs.y - this.playerHalf;
                this.playerVy = this.bounceForce * this.gravityDir;
                this.isGrounded = false;
                this.playerScaleX = 0.72;
                this.playerScaleY = 1.36;
                this.soundSystem.playDashBounce();
                this.spawnShockwave(rx + obs.w / 2, obs.y, 62, 0x22d3ee);
                this.particleFX.emitBurst(rx + obs.w / 2, obs.y, 0x22d3ee, 14, 210, 'spark');
                this.showFloatScore(this.playerX, this.playerY - 24, '🔼 REBOTE!', '#67e8f9');
              } else {
                this.playerY = obs.y - this.playerHalf;
                this.playerVy = 0;
                this.isGrounded = true;
                this.playerRotation = Math.round(this.playerRotation / 90) * 90;
              }
            } else {
              this.handlePlayerDeath();
              return;
            }
          } else {
            const prevHead = prevY - this.playerHalf;
            const currHead = this.playerY - this.playerHalf;
            if (
              (prevHead >= obs.y + obs.h - 20 || currHead >= obs.y + obs.h - 18) &&
              this.playerVy <= 60
            ) {
              if (obs.type === 'bounce_block') {
                this.playerY = obs.y + obs.h + this.playerHalf;
                this.playerVy = this.bounceForce * this.gravityDir;
                this.isGrounded = false;
                this.playerScaleX = 0.72;
                this.playerScaleY = 1.36;
                this.soundSystem.playDashBounce();
                this.spawnShockwave(rx + obs.w / 2, obs.y + obs.h, 62, 0x22d3ee);
                this.particleFX.emitBurst(rx + obs.w / 2, obs.y + obs.h, 0x22d3ee, 14, 210, 'spark');
                this.showFloatScore(this.playerX, this.playerY + 24, '🔽 REBOTE!', '#67e8f9');
              } else {
                this.playerY = obs.y + obs.h + this.playerHalf;
                this.playerVy = 0;
                this.isGrounded = true;
                this.playerRotation = Math.round(this.playerRotation / 90) * 90;
              }
            } else {
              this.handlePlayerDeath();
              return;
            }
          }
        }
      }

      if (this.gravityDir === 1) {
        if (this.playerY >= this.groundY - this.playerHalf) {
          this.playerY = this.groundY - this.playerHalf;
          this.playerVy = 0;
          this.isGrounded = true;
          this.playerRotation = Math.round(this.playerRotation / 90) * 90;
        } else if (this.playerY < this.ceilingY + this.playerHalf) {
          this.playerY = this.ceilingY + this.playerHalf;
          this.playerVy = Math.max(0, this.playerVy);
        }
      } else {
        if (this.playerY <= this.ceilingY + this.playerHalf) {
          this.playerY = this.ceilingY + this.playerHalf;
          this.playerVy = 0;
          this.isGrounded = true;
          this.playerRotation = Math.round(this.playerRotation / 90) * 90;
        } else if (this.playerY > this.groundY - this.playerHalf) {
          this.playerY = this.groundY - this.playerHalf;
          this.playerVy = Math.min(0, this.playerVy);
        }
      }

      if (!this.isGrounded) {
        this.playerRotation += 400 * this.gravityDir * deltaSec;
      }

      if (!wasGrounded && this.isGrounded && prevVy * this.gravityDir > 130) {
        this.playerScaleX = 1.28;
        this.playerScaleY = 0.74;
        this.soundSystem.playDashLand();
        this.particleFX.emitBurst(
          this.playerX,
          this.playerY + this.playerHalf * this.gravityDir,
          this.theme.accentColor,
          6,
          120,
          'spark'
        );
      }

      if (this.isGrounded && (this.jumpBufferTimer > 0 || holdingThrust)) {
        this.performCubeJump();
      }

      if (this.isGrounded) {
        this.dustTimer += deltaSec;
        if (this.dustTimer >= 0.065) {
          this.dustTimer = 0;
          this.particleFX.emitBurst(
            this.playerX - 14,
            this.playerY + (this.playerHalf - 2) * this.gravityDir,
            this.theme.accentColor,
            1,
            85,
            'spark'
          );
        }
      }
    } else if (this.gameMode === 'SHIP' || this.gameMode === 'UFO') {
      const modeGrav = this.gameMode === 'SHIP' ? 1450 : 1750;
      this.playerVy += modeGrav * this.gravityDir * deltaSec;

      if (this.gameMode === 'SHIP' && holdingThrust) {
        this.playerVy -= 2400 * this.gravityDir * deltaSec;
        this.dustTimer += deltaSec;
        if (this.dustTimer >= 0.04) {
          this.dustTimer = 0;
          this.particleFX.emitBurst(this.playerX - 20, this.playerY + 4, 0xf97316, 2, 110, 'spark');
        }
      }

      const maxV = this.gameMode === 'SHIP' ? 560 : 660;
      this.playerVy = Phaser.Math.Clamp(this.playerVy, -maxV, maxV);
      this.playerY += this.playerVy * deltaSec;

      const half = 14;
      if (this.playerY < this.ceilingY + half) {
        this.playerY = this.ceilingY + half;
        this.playerVy = Math.max(0, this.playerVy);
      }
      if (this.playerY > this.groundY - half) {
        this.playerY = this.groundY - half;
        this.playerVy = Math.min(0, this.playerVy);
      }

      const cLeft = this.playerX - 14;
      const cRight = this.playerX + 14;
      const cTop = this.playerY - 10;
      const cBottom = this.playerY + 10;
      for (const obs of this.obstacles) {
        if (
          !obs.active ||
          (obs.type !== 'block' && obs.type !== 'pillar' && obs.type !== 'bounce_block')
        ) {
          continue;
        }
        const rx = obs.x - this.distanceTraveled;
        if (rx > this.playerX + 70 || rx + obs.w < this.playerX - 70) continue;

        if (aabbOverlap(cLeft, cTop, cRight, cBottom, rx, obs.y, rx + obs.w, obs.y + obs.h)) {
          const prevFeet = prevY + 12;
          const prevHead = prevY - 12;
          if (prevFeet <= obs.y + 16 && this.playerVy >= -40) {
            this.playerY = obs.y - 12;
            this.playerVy = obs.type === 'bounce_block' ? -460 * this.gravityDir : 0;
          } else if (prevHead >= obs.y + obs.h - 16 && this.playerVy <= 40) {
            this.playerY = obs.y + obs.h + 12;
            this.playerVy = obs.type === 'bounce_block' ? 460 * this.gravityDir : 0;
          } else {
            this.handlePlayerDeath();
            return;
          }
        }
      }

      const maxTilt = this.gameMode === 'SHIP' ? 28 : 20;
      const targetAngle = Phaser.Math.Clamp((this.playerVy / maxV) * maxTilt, -maxTilt, maxTilt);
      this.playerRotation = Phaser.Math.Linear(this.playerRotation, targetAngle, 0.2);
    } else {
      // WAVE MODE: crisp 45-degree zig-zag laser trajectory!
      const waveSlope = effectiveSpeed * 0.9;
      this.playerVy = holdingThrust ? -waveSlope * this.gravityDir : waveSlope * this.gravityDir;
      this.playerY = Phaser.Math.Clamp(
        this.playerY + this.playerVy * deltaSec,
        this.ceilingY + 11,
        this.groundY - 11
      );

      const maxWavePoints = isMobilePerfDevice() ? 24 : 56;
      this.wavePoints.unshift({ x: this.playerX, y: this.playerY });
      if (this.wavePoints.length > maxWavePoints) {
        this.wavePoints.pop();
      }
      for (let wi = 0; wi < this.wavePoints.length; wi++) {
        this.wavePoints[wi].x -= effectiveSpeed * deltaSec;
      }

      const wLeft = this.playerX - 9;
      const wRight = this.playerX + 9;
      const wTop = this.playerY - 7;
      const wBottom = this.playerY + 7;
      for (const obs of this.obstacles) {
        if (
          !obs.active ||
          (obs.type !== 'block' && obs.type !== 'pillar' && obs.type !== 'bounce_block')
        ) {
          continue;
        }
        const rx = obs.x - this.distanceTraveled;
        if (rx > this.playerX + 60 || rx + obs.w < this.playerX - 60) continue;

        if (aabbOverlap(wLeft, wTop, wRight, wBottom, rx + 2, obs.y + 2, rx + obs.w - 2, obs.y + obs.h - 2)) {
          this.handlePlayerDeath();
          return;
        }
      }

      this.playerRotation = Phaser.Math.RadToDeg(Math.atan2(this.playerVy, effectiveSpeed));
    }
    }

    this.playerScaleX = Phaser.Math.Linear(this.playerScaleX, 1, Math.min(1, 14 * deltaSec));
    this.playerScaleY = Phaser.Math.Linear(this.playerScaleY, 1, Math.min(1, 14 * deltaSec));

    const isMobile = isMobilePerfDevice();

    // Afterimage trail for non-Wave modes (lighter on mobile)
    if (this.gameMode !== 'WAVE') {
      this.trailTimer += deltaSec;
      const trailInterval = isMobile ? 0.055 : 0.025;
      const maxTrail = isMobile ? 4 : 9;
      if (this.trailTimer >= trailInterval) {
        this.trailTimer = 0;
        this.playerTrail.unshift({
          x: this.playerX,
          y: this.playerY,
          rot: this.playerRotation,
          mode: this.gameMode,
          scaleX: this.playerScaleX,
          scaleY: this.playerScaleY,
          alpha: 0.45,
        });
        if (this.playerTrail.length > maxTrail) {
          this.playerTrail.pop();
        }
      }
    } else {
      this.playerTrail = [];
    }

    for (let ti = 0; ti < this.playerTrail.length; ti++) {
      const pt = this.playerTrail[ti];
      pt.x -= effectiveSpeed * deltaSec * 0.9;
      pt.alpha = Math.max(0, pt.alpha - deltaSec * 1.9);
    }

    // Simple, forgiving, zero-allocation AABB collisions for hazards, orbs, pads & portals
    const phLeft = this.playerX - 9;
    const phRight = this.playerX + 9;
    const phTop = this.playerY - 9;
    const phBottom = this.playerY + 9;

    for (const obs of this.obstacles) {
      if (
        !obs.active ||
        obs.type === 'block' ||
        obs.type === 'pillar' ||
        obs.type === 'bounce_block'
      ) {
        continue;
      }

      const rx = obs.x - this.distanceTraveled;
      if (rx < -120 || rx > 1200) continue;

      if (obs.type === 'saw') {
        const sawCx = rx + obs.w * 0.5;
        const sawCy = obs.y + obs.h * 0.5;
        const dx = this.playerX - sawCx;
        const dy = this.playerY - sawCy;
        const hitR = obs.w * 0.34 + 6; // forgiving simple core radius
        if (dx * dx + dy * dy < hitR * hitR) {
          this.handlePlayerDeath();
          return;
        }
        continue;
      }

      let ox1: number;
      let oy1: number;
      let ox2: number;
      let oy2: number;
      if (obs.type === 'spike' || obs.type === 'spike_tall') {
        ox1 = rx + 9;
        oy1 = obs.y + 13;
        ox2 = rx + obs.w - 9;
        oy2 = obs.y + obs.h;
      } else if (obs.type === 'spike_mini') {
        ox1 = rx + 7;
        oy1 = obs.y + 9;
        ox2 = rx + obs.w - 7;
        oy2 = obs.y + obs.h;
      } else if (obs.type === 'spike_ceiling') {
        ox1 = rx + 9;
        oy1 = obs.y;
        ox2 = rx + obs.w - 9;
        oy2 = obs.y + obs.h - 13;
      } else if (obs.type === 'laser_beam') {
        ox1 = rx + 8;
        oy1 = obs.y + 9;
        ox2 = rx + obs.w - 8;
        oy2 = obs.y + obs.h - 9;
      } else if (obs.type === 'orb' || obs.type === 'orb_high') {
        ox1 = rx - 16;
        oy1 = obs.y - 16;
        ox2 = rx + obs.w + 16;
        oy2 = obs.y + obs.h + 16;
      } else if (
        obs.type === 'portal_ship' ||
        obs.type === 'portal_cube' ||
        obs.type === 'portal_ufo' ||
        obs.type === 'portal_wave' ||
        obs.type === 'portal_speed' ||
        obs.type === 'portal_slow' ||
        obs.type === 'portal_gravity_up' ||
        obs.type === 'portal_gravity_down' ||
        obs.type === 'orb_gravity' ||
        obs.type === 'orb_dash' ||
        obs.type === 'pad_mini' ||
        obs.type === 'pad_ceiling'
      ) {
        ox1 = rx - 4;
        oy1 = this.ceilingY;
        ox2 = rx + obs.w + 4;
        oy2 = this.groundY;
      } else {
        ox1 = rx;
        oy1 = obs.y;
        ox2 = rx + obs.w;
        oy2 = obs.y + obs.h;
      }

      if (!aabbOverlap(phLeft, phTop, phRight, phBottom, ox1, oy1, ox2, oy2)) continue;

      if (
        obs.type === 'spike' ||
        obs.type === 'spike_tall' ||
        obs.type === 'spike_mini' ||
        obs.type === 'spike_ceiling' ||
        obs.type === 'laser_beam'
      ) {
        this.handlePlayerDeath();
        return;
      } else if (obs.type === 'crystal_wall') {
        if (this.dashTimer > 0 || this.postDashGraceTimer > 0) {
          obs.active = false;
          this.score += 150;
          this.soundSystem.playDashShatter();
          this.spawnShockwave(rx + obs.w / 2, obs.y + obs.h / 2, 92, 0x22d3ee);
          this.spawnShockwave(rx + obs.w / 2, obs.y + obs.h / 2, 58, 0x4ade80);
          this.particleFX.emitBurst(rx + obs.w / 2, obs.y + obs.h / 2, 0x22d3ee, 28, 320, 'square');
          this.particleFX.emitBurst(rx + obs.w / 2, obs.y + obs.h / 2, 0xfef08a, 12, 260, 'spark');
          triggerImpactJuice(this, 0.014, 150);
          this.showFloatScore(rx + obs.w / 2, obs.y + obs.h / 2 - 20, '💎 +150 ¡ROTO!', '#67e8f9');
        } else {
          this.handlePlayerDeath();
          return;
        }
      } else if (obs.type === 'pad' && !obs.triggered) {
        obs.triggered = true;
        this.playerVy = this.padForce * this.gravityDir;
        this.isGrounded = false;
        this.playerScaleX = 0.7;
        this.playerScaleY = 1.36;
        this.soundSystem.playDashPad();
        this.spawnShockwave(rx + obs.w / 2, obs.y, 66, 0xfacc15);
        this.particleFX.emitBurst(rx + obs.w / 2, obs.y, 0xfacc15, 16, 220, 'spark');
        this.showFloatScore(this.playerX, this.playerY - 26, '⏫ PAD!', '#fde047');
      } else if (obs.type === 'pad_mini' && !obs.triggered) {
        obs.triggered = true;
        this.playerVy = this.padMiniForce * this.gravityDir;
        this.isGrounded = false;
        this.playerScaleX = 0.76;
        this.playerScaleY = 1.26;
        this.soundSystem.playDashJump();
        this.spawnShockwave(rx + obs.w / 2, obs.y, 50, 0xf472b6);
        this.particleFX.emitBurst(rx + obs.w / 2, obs.y, 0xf472b6, 12, 180, 'spark');
        this.showFloatScore(this.playerX, this.playerY - 24, '🔼 MINI PAD!', '#f9a8d4');
      } else if (obs.type === 'pad_ceiling' && !obs.triggered) {
        obs.triggered = true;
        this.playerVy = -this.padForce; // Always launches downward from ceiling!
        this.isGrounded = false;
        this.playerScaleX = 0.7;
        this.playerScaleY = 1.36;
        this.soundSystem.playDashPad();
        this.spawnShockwave(rx + obs.w / 2, obs.y + obs.h, 66, 0xfacc15);
        this.particleFX.emitBurst(rx + obs.w / 2, obs.y + obs.h, 0xfacc15, 16, 220, 'spark');
        this.showFloatScore(this.playerX, this.playerY + 26, '⏬ PAD!', '#fde047');
      } else if (obs.type === 'orb' && !obs.triggered) {
        const jumpActive =
          this.jumpBufferTimer > 0 ||
          Phaser.Input.Keyboard.JustDown(this.spaceKey) ||
          Phaser.Input.Keyboard.JustDown(this.upKey) ||
          Phaser.Input.Keyboard.JustDown(this.wKey);
        if (jumpActive) {
          obs.triggered = true;
          this.jumpBufferTimer = 0;
          this.playerVy = this.orbForce * this.gravityDir;
          this.isGrounded = false;
          this.playerScaleX = 0.72;
          this.playerScaleY = 1.32;
          this.soundSystem.playDashOrb(false);
          this.spawnShockwave(rx + obs.w / 2, obs.y + obs.h / 2, 74, 0x38bdf8);
          this.particleFX.emitBurst(rx + obs.w / 2, obs.y + obs.h / 2, 0x38bdf8, 16, 220, 'spark');
          this.showFloatScore(this.playerX, this.playerY - 26, '💫 ORB!', '#7dd3fc');
        }
      } else if (obs.type === 'orb_high' && !obs.triggered) {
        const jumpActive =
          this.jumpBufferTimer > 0 ||
          holdingThrust ||
          Phaser.Input.Keyboard.JustDown(this.spaceKey) ||
          Phaser.Input.Keyboard.JustDown(this.upKey) ||
          Phaser.Input.Keyboard.JustDown(this.wKey);
        if (jumpActive) {
          obs.triggered = true;
          this.jumpBufferTimer = 0;
          this.playerVy = this.orbHighForce * this.gravityDir;
          this.isGrounded = false;
          this.playerScaleX = 0.68;
          this.playerScaleY = 1.38;
          this.soundSystem.playDashOrb(true);
          this.spawnShockwave(rx + obs.w / 2, obs.y + obs.h / 2, 86, 0xf97316);
          this.particleFX.emitBurst(rx + obs.w / 2, obs.y + obs.h / 2, 0xf97316, 22, 260, 'spark');
          this.showFloatScore(this.playerX, this.playerY - 28, '🔥 ¡SÚPER ORB!', '#fdba74');
        }
      } else if (obs.type === 'orb_gravity' && !obs.triggered) {
        obs.triggered = true;
        this.jumpBufferTimer = 0;
        this.gravityDir = this.gravityDir === 1 ? -1 : 1;
        this.playerVy = 180 * this.gravityDir;
        this.isGrounded = false;
        this.playerScaleX = 0.72;
        this.playerScaleY = 1.32;
        this.updateModeBadge();
        this.soundSystem.playDashGravity();
        this.spawnShockwave(this.playerX, this.playerY, 76, 0x818cf8);
        this.particleFX.emitBurst(this.playerX, this.playerY, 0x818cf8, 18, 230, 'spark');
        this.showFloatScore(this.playerX, this.playerY - 26, '🔄 GRAVEDAD!', '#c4b5fd');
      } else if (obs.type === 'orb_dash' && !obs.triggered) {
        obs.triggered = true;
        this.jumpBufferTimer = 0;
        this.dashTimer = 0.4;
        this.playerY = obs.y + obs.h / 2;
        this.playerVy = 0;
        this.isGrounded = false;
        this.playerScaleX = 1.38;
        this.playerScaleY = 0.7;
        this.soundSystem.playDashSpeedBoost();
        this.spawnShockwave(this.playerX, this.playerY, 86, 0x4ade80);
        this.particleFX.emitBurst(this.playerX, this.playerY, 0x4ade80, 22, 270, 'spark');
        this.showFloatScore(this.playerX, this.playerY - 26, '💨 ¡DASH!', '#86efac');
      } else if (obs.type === 'star') {
        obs.active = false;
        this.starsCollected++;
        this.score += 200;
        AchievementManager.recordStat('neon_dash', 'nd_stars', 1);
        this.starsHudText.setText(`⭐ ${this.starsCollected}/${this.totalStarsInLevel}`);
        this.soundSystem.playDashStar();
        this.spawnShockwave(rx + 17, obs.y + 17, 72, 0xfacc15);
        this.particleFX.emitBurst(rx + 17, obs.y + 17, 0xfacc15, 26, 250, 'star');
        this.showFloatScore(rx + 17, obs.y - 10, '+200 ⭐', '#fde047');
      } else if (obs.type === 'portal_ship' && !obs.triggered) {
        obs.triggered = true;
        this.gameMode = 'SHIP';
        this.wavePoints = [];
        this.playerVy = Math.min(this.playerVy, 0);
        this.playerScaleX = 1.28;
        this.playerScaleY = 0.78;
        this.modeMorphFlash = 1.0;
        this.updateModeBadge();
        this.soundSystem.playDashPortal();
        this.spawnShockwave(this.playerX, this.playerY, 92, 0xe879f9);
        this.particleFX.emitBurst(this.playerX, this.playerY, 0xe879f9, 26, 270, 'spark');
        triggerImpactJuice(this, 0.01, 140);
        this.showFloatScore(this.playerX, this.playerY - 34, '🚀 MODO NAVE!', '#f0abfc');
      } else if (obs.type === 'portal_cube' && !obs.triggered) {
        obs.triggered = true;
        this.gameMode = 'CUBE';
        this.wavePoints = [];
        this.playerScaleX = 0.8;
        this.playerScaleY = 1.25;
        this.modeMorphFlash = 1.0;
        this.updateModeBadge();
        this.soundSystem.playDashPortal();
        this.spawnShockwave(this.playerX, this.playerY, 92, 0x38bdf8);
        this.particleFX.emitBurst(this.playerX, this.playerY, 0x38bdf8, 26, 270, 'spark');
        triggerImpactJuice(this, 0.01, 140);
        this.showFloatScore(this.playerX, this.playerY - 34, '🔷 MODO CUBO!', '#7dd3fc');
      } else if (obs.type === 'portal_ufo' && !obs.triggered) {
        obs.triggered = true;
        this.gameMode = 'UFO';
        this.wavePoints = [];
        this.playerVy = -260 * this.gravityDir;
        this.playerScaleX = 1.24;
        this.playerScaleY = 0.82;
        this.modeMorphFlash = 1.0;
        this.updateModeBadge();
        this.soundSystem.playDashPortal();
        this.spawnShockwave(this.playerX, this.playerY, 92, 0xfacc15);
        this.particleFX.emitBurst(this.playerX, this.playerY, 0xfacc15, 26, 270, 'spark');
        triggerImpactJuice(this, 0.01, 140);
        this.showFloatScore(this.playerX, this.playerY - 34, '🛸 ¡MODO UFO!', '#fde047');
      } else if (obs.type === 'portal_wave' && !obs.triggered) {
        obs.triggered = true;
        this.gameMode = 'WAVE';
        this.wavePoints = [{ x: this.playerX, y: this.playerY }];
        this.playerScaleX = 1.2;
        this.playerScaleY = 0.82;
        this.modeMorphFlash = 1.0;
        this.updateModeBadge();
        this.soundSystem.playDashPortal();
        this.spawnShockwave(this.playerX, this.playerY, 92, 0x4ade80);
        this.particleFX.emitBurst(this.playerX, this.playerY, 0x4ade80, 26, 270, 'spark');
        triggerImpactJuice(this, 0.01, 140);
        this.showFloatScore(this.playerX, this.playerY - 34, '⚡ ¡MODO WAVE!', '#86efac');
      } else if (obs.type === 'portal_speed' && !obs.triggered) {
        obs.triggered = true;
        this.speedMultiplier = obs.speedValue ?? 1.22;
        this.updateModeBadge();
        if (this.speedMultiplier > 1.05) {
          this.soundSystem.playDashSpeedBoost();
          this.spawnShockwave(this.playerX, this.playerY, 90, 0xf97316);
          this.particleFX.emitBurst(this.playerX, this.playerY, 0xf97316, 24, 280, 'spark');
          this.showFloatScore(this.playerX, this.playerY - 34, '⚡ ¡TURBO!', '#fdba74');
        } else {
          this.soundSystem.playDashPortal();
          this.spawnShockwave(this.playerX, this.playerY, 74, 0x34d399);
          this.showFloatScore(this.playerX, this.playerY - 34, '▶ RITMO 1.0x', '#6ee7b7');
        }
      } else if (obs.type === 'portal_slow' && !obs.triggered) {
        obs.triggered = true;
        this.speedMultiplier = obs.speedValue ?? 0.78;
        this.updateModeBadge();
        this.soundSystem.playDashSlow();
        this.spawnShockwave(this.playerX, this.playerY, 86, 0x2dd4bf);
        this.particleFX.emitBurst(this.playerX, this.playerY, 0x2dd4bf, 22, 220, 'spark');
        this.showFloatScore(this.playerX, this.playerY - 34, '⏱️ ¡CHRONO SLOW!', '#5eead4');
      } else if (obs.type === 'portal_gravity_up' && !obs.triggered) {
        obs.triggered = true;
        this.gravityDir = -1;
        this.playerVy = Math.min(this.playerVy, 0);
        this.updateModeBadge();
        this.soundSystem.playDashGravity();
        this.spawnShockwave(this.playerX, this.playerY, 86, 0x818cf8);
        this.particleFX.emitBurst(this.playerX, this.playerY, 0x818cf8, 22, 240, 'spark');
        this.showFloatScore(this.playerX, this.playerY + 30, '⬆️ GRAVEDAD INVERTIDA', '#c4b5fd');
      } else if (obs.type === 'portal_gravity_down' && !obs.triggered) {
        obs.triggered = true;
        this.gravityDir = 1;
        this.playerVy = Math.max(this.playerVy, 0);
        this.updateModeBadge();
        this.soundSystem.playDashGravity();
        this.spawnShockwave(this.playerX, this.playerY, 86, 0x38bdf8);
        this.particleFX.emitBurst(this.playerX, this.playerY, 0x38bdf8, 22, 240, 'spark');
        this.showFloatScore(this.playerX, this.playerY - 30, '⬇️ GRAVEDAD NORMAL', '#7dd3fc');
      }
    }

    this.particleFX.update(deltaSec);
    this.renderBackdrop();
    this.renderWorld();
    this.renderTrail();
    this.renderFX();
    this.renderPlayer();
  }

  private triggerJumpInput(): void {
    if (this.isPaused || this.isRespawning || this.isVictory) return;

    if (this.gameMode === 'CUBE') {
      if (this.isGrounded) {
        this.performCubeJump();
      } else {
        this.jumpBufferTimer = 0.14;
      }
    } else if (this.gameMode === 'UFO') {
      this.playerVy = -510 * this.gravityDir;
      this.playerScaleX = 1.26;
      this.playerScaleY = 0.76;
      this.ufoFlapTimer = 0.22;
      this.soundSystem.playDashUfo();
      this.spawnShockwave(this.playerX, this.playerY + 12 * this.gravityDir, 42, 0xfacc15);
      this.particleFX.emitBurst(
        this.playerX,
        this.playerY + 14 * this.gravityDir,
        0xfacc15,
        9,
        150,
        'spark'
      );
    } else if (this.gameMode === 'SHIP') {
      this.playerVy =
        this.gravityDir === 1 ? Math.min(this.playerVy, -260) : Math.max(this.playerVy, 260);
      this.soundSystem.playDashJump();
    }
  }

  private performCubeJump(): void {
    this.playerVy = this.jumpForce * this.gravityDir;
    this.isGrounded = false;
    this.jumpBufferTimer = 0;
    this.playerScaleX = 0.78;
    this.playerScaleY = 1.26;
    this.soundSystem.playDashJump();
    this.spawnShockwave(
      this.playerX,
      this.playerY + this.playerHalf * this.gravityDir,
      34,
      this.theme.accentColor
    );
    this.particleFX.emitBurst(
      this.playerX - 8,
      this.playerY + this.playerHalf * this.gravityDir,
      this.theme.accentColor,
      6,
      130,
      'spark'
    );
  }

  private spawnShockwave(x: number, y: number, maxRadius: number, color: number): void {
    this.shockwaves.push({ x, y, radius: 8, maxRadius, color, alpha: 0.9 });
  }

  private updateFX(deltaSec: number): void {
    const { width } = this.scale;
    this.bgStars.forEach((s) => {
      s.x -= s.speed * deltaSec;
      if (s.x < -6) s.x = width + 6;
    });

    this.ambientEmbers.forEach((e) => {
      e.x += e.vx * deltaSec * (this.speedMultiplier > 1.05 ? 1.35 : 1);
      e.y += e.vy * deltaSec + Math.sin(this.animTime * 3 + e.phase) * 14 * deltaSec;
      if (e.x < -10) {
        e.x = width + 10;
        e.y = this.ceilingY + 18 + Math.random() * (this.groundY - this.ceilingY - 36);
      }
      if (e.y < this.ceilingY + 10) e.y = this.groundY - 14;
      if (e.y > this.groundY - 10) e.y = this.ceilingY + 14;
    });

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, 9 * deltaSec) + 45 * deltaSec;
      sw.alpha -= deltaSec * 2.4;
      if (sw.alpha <= 0) {
        this.shockwaves.splice(i, 1);
      }
    }
  }

  private renderBackdrop(): void {
    this.bgGraphics.clear();
    const { width, height } = this.scale;
    const wallAlpha = this.getChannelAlpha('fellow');
    const style = this.theme.bgStyle;

    this.bgGraphics.fillGradientStyle(
      this.theme.skyTop,
      this.theme.skyTop,
      this.theme.skyBottom,
      this.theme.skyBottom,
      1
    );
    this.bgGraphics.fillRect(0, 0, width, height);

    // 1. Twinkling Starfield
    this.bgStars.forEach((s) => {
      const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(this.animTime * 2.6 + s.phase));
      this.bgGraphics.fillStyle(0xf8fafc, alpha);
      this.bgGraphics.fillCircle(s.x, s.y, s.r);
    });

    // 2. Biome-Specific Mid-Sky Feature Layer
    if (style === 'highway') {
      // Synthwave Striped Orbital Sun
      const sunX = width * 0.72;
      const sunY = this.groundY - 150;
      this.bgGraphics.fillStyle(0xe879f9, 0.16);
      this.bgGraphics.fillCircle(sunX, sunY, 96);
      this.bgGraphics.fillStyle(0xf43f5e, 0.28);
      this.bgGraphics.fillCircle(sunX, sunY, 72);
      this.bgGraphics.fillStyle(this.theme.skyTop, 0.9);
      for (let sy = sunY + 10; sy < sunY + 70; sy += 13) {
        this.bgGraphics.fillRect(sunX - 75, sy, 150, 5);
      }
    } else if (style === 'glacier') {
      // Shimmering Aurora Borealis Ribbons
      for (let r = 0; r < 2; r++) {
        this.bgGraphics.lineStyle(14, r === 0 ? 0x34d399 : 0x38bdf8, 0.12);
        this.bgGraphics.beginPath();
        for (let ax = 0; ax <= width; ax += 44) {
          const ay =
            this.ceilingY +
            75 +
            r * 34 +
            Math.sin(ax * 0.01 + this.animTime * 1.6 + r) * 26;
          if (ax === 0) this.bgGraphics.moveTo(ax, ay);
          else this.bgGraphics.lineTo(ax, ay);
        }
        this.bgGraphics.strokePath();
      }
    } else if (style === 'void') {
      // Floating Gravity Rings in Deep Space
      const ringOffset = -((this.distanceTraveled * 0.14) % 360);
      for (let rx = ringOffset - 360; rx < width + 360; rx += 360) {
        const ry = this.ceilingY + 135 + Math.sin(rx * 0.01 + this.animTime) * 18;
        this.bgGraphics.lineStyle(2, 0x818cf8, 0.25);
        this.bgGraphics.strokeEllipse(rx + 180, ry, 110, 42);
        this.bgGraphics.lineStyle(1.5, 0xc4b5fd, 0.2);
        this.bgGraphics.strokeCircle(rx + 180, ry, 24);
      }
    } else if (style === 'hex') {
      // Cyber Hex Matrix Rings
      const hexOffset = -((this.distanceTraveled * 0.2) % 140);
      this.bgGraphics.lineStyle(1.2, 0x2dd4bf, 0.16);
      for (let hx = hexOffset - 140; hx < width + 140; hx += 140) {
        for (let hy = this.ceilingY + 60; hy < this.groundY - 80; hy += 90) {
          const cx = hx + ((Math.floor(hy / 90) % 2) * 70);
          this.bgGraphics.beginPath();
          for (let v = 0; v < 6; v++) {
            const ang = (v * Math.PI) / 3 + this.animTime * 0.25;
            const px = cx + Math.cos(ang) * 28;
            const py = hy + Math.sin(ang) * 28;
            if (v === 0) this.bgGraphics.moveTo(px, py);
            else this.bgGraphics.lineTo(px, py);
          }
          this.bgGraphics.closePath();
          this.bgGraphics.strokePath();
        }
      }
    } else if (style === 'armada') {
      // Distant Ringed Planet + Mothership Silhouettes
      const px = width * 0.78;
      const py = this.ceilingY + 105;
      this.bgGraphics.fillStyle(0xf59e0b, 0.2);
      this.bgGraphics.fillCircle(px, py, 46);
      this.bgGraphics.lineStyle(3, 0xfacc15, 0.26);
      this.bgGraphics.strokeEllipse(px, py, 128, 30);

      const shipOffset = -((this.distanceTraveled * 0.22) % 440);
      for (let sx = shipOffset - 440; sx < width + 440; sx += 440) {
        const sy = this.ceilingY + 120 + (Math.abs(sx) % 3) * 18;
        this.bgGraphics.fillStyle(0x47210a, 0.65);
        this.bgGraphics.fillEllipse(sx + 200, sy, 92, 22);
        this.bgGraphics.fillStyle(0xfacc15, 0.4);
        this.bgGraphics.fillCircle(sx + 180, sy, 3);
        this.bgGraphics.fillCircle(sx + 200, sy + 2, 3);
        this.bgGraphics.fillCircle(sx + 220, sy, 3);
      }
    } else if (style === 'omega') {
      // Giant Rotating Omega Core Mandala
      const cx = width * 0.62;
      const cy = (this.ceilingY + this.groundY) * 0.48;
      const pulse = 1 + Math.sin(this.animTime * 4) * 0.08;
      this.bgGraphics.lineStyle(2, 0xf472b6, 0.2);
      this.bgGraphics.strokeCircle(cx, cy, 125 * pulse);
      this.bgGraphics.lineStyle(1.5, 0xf43f5e, 0.22);
      this.bgGraphics.strokeCircle(cx, cy, 86 / pulse);
      for (let k = 0; k < 6; k++) {
        const a = this.animTime * 0.7 + (k * Math.PI) / 3;
        this.bgGraphics.lineBetween(
          cx + Math.cos(a) * 40,
          cy + Math.sin(a) * 40,
          cx + Math.cos(a) * 125 * pulse,
          cy + Math.sin(a) * 125 * pulse
        );
      }
    }

    // 3. Biome-Specific Parallax Skyline / Terrain Silhouette
    if (style === 'city') {
      // Neon Metropolis Towers with Lit Windows
      const bCycle = 360;
      const bOffset = -((this.distanceTraveled * 0.18) % bCycle);
      const heights = [110, 165, 88, 145, 190, 122];
      for (let bx = bOffset - bCycle; bx < width + bCycle; bx += 60) {
        const idx = Math.abs(Math.round((bx - bOffset) / 60)) % heights.length;
        const bh = heights[idx];
        this.bgGraphics.fillStyle(this.theme.mountainColor, 0.78);
        this.bgGraphics.fillRect(bx + 4, this.groundY - bh, 52, bh);
        this.bgGraphics.lineStyle(1, this.theme.accentColor, 0.22);
        this.bgGraphics.strokeRect(bx + 4, this.groundY - bh, 52, bh);
        this.bgGraphics.fillStyle(0x7dd3fc, 0.22);
        for (let wy = this.groundY - bh + 12; wy < this.groundY - 26; wy += 18) {
          this.bgGraphics.fillRect(bx + 12, wy, 10, 8);
          this.bgGraphics.fillRect(bx + 32, wy, 10, 8);
        }
      }
    } else if (style === 'reactor') {
      // Industrial Reactor Silos + Glowing Plasma Conduits
      const rCycle = 280;
      const rOffset = -((this.distanceTraveled * 0.2) % rCycle);
      for (let rx = rOffset - rCycle; rx < width + rCycle; rx += rCycle) {
        this.bgGraphics.fillStyle(this.theme.mountainColor, 0.8);
        this.bgGraphics.fillRect(rx + 20, this.groundY - 145, 76, 145);
        this.bgGraphics.fillRect(rx + 130, this.groundY - 110, 110, 110);
        this.bgGraphics.fillStyle(0xf97316, 0.28);
        this.bgGraphics.fillRect(rx + 52, this.groundY - 140, 12, 140);
        this.bgGraphics.fillStyle(0xfacc15, 0.35);
        this.bgGraphics.fillRect(rx + 150, this.groundY - 92, 70, 14);
      }
    } else if (style === 'void') {
      // Floating Inverted & Upright Monoliths
      const vCycle = 300;
      const vOffset = -((this.distanceTraveled * 0.18) % vCycle);
      this.bgGraphics.fillStyle(this.theme.mountainColor, 0.72);
      for (let vx = vOffset - vCycle; vx < width + vCycle; vx += vCycle) {
        const hover = Math.sin(this.animTime * 2 + vx * 0.02) * 8;
        this.bgGraphics.fillRect(vx + 30, this.groundY - 125 + hover, 48, 95);
        this.bgGraphics.fillRect(vx + 170, this.ceilingY + 25 - hover, 54, 82);
        this.bgGraphics.lineStyle(1.5, 0xa78bfa, 0.3);
        this.bgGraphics.strokeRect(vx + 30, this.groundY - 125 + hover, 48, 95);
      }
    } else {
      // Jagged Crystalline / Synthwave Mountains
      const mCycle = 320;
      const mOffset = -((this.distanceTraveled * 0.18) % mCycle);
      this.bgGraphics.fillStyle(this.theme.mountainColor, 0.72);
      this.bgGraphics.beginPath();
      this.bgGraphics.moveTo(0, this.groundY);
      for (let mx = mOffset - mCycle; mx < width + mCycle; mx += mCycle) {
        this.bgGraphics.lineTo(mx, this.groundY - 52);
        this.bgGraphics.lineTo(mx + 95, this.groundY - (style === 'glacier' ? 168 : 145));
        this.bgGraphics.lineTo(mx + 185, this.groundY - 72);
        this.bgGraphics.lineTo(mx + 255, this.groundY - 126);
        this.bgGraphics.lineTo(mx + mCycle, this.groundY - 52);
      }
      this.bgGraphics.lineTo(width, this.groundY);
      this.bgGraphics.closePath();
      this.bgGraphics.fill();
    }

    // 4. Reactive Equalizer Spectrum Bars
    const barCount = 28;
    const barStep = width / barCount;
    for (let b = 0; b < barCount; b++) {
      const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 6.8 + b * 0.65);
      const bh = 12 + pulse * 36;
      this.bgGraphics.fillStyle(this.theme.accentColor, 0.12 + pulse * 0.1);
      this.bgGraphics.fillRect(b * barStep + 6, this.groundY - bh, barStep - 12, bh);
    }

    // 5. Parallax Cyber Grid
    this.bgGraphics.lineStyle(1, this.theme.gridColor, wallAlpha * 0.22);
    const gridOffsetX = -((this.distanceTraveled * 0.4) % 40);
    for (let x = gridOffsetX; x <= width; x += 40) {
      this.bgGraphics.lineBetween(x, this.ceilingY, x, this.groundY);
    }
    for (let y = this.ceilingY; y <= this.groundY; y += 40) {
      this.bgGraphics.lineBetween(0, y, width, y);
    }

    // 6. Floating Ambient Biome Embers / Dust
    this.ambientEmbers.forEach((e) => {
      this.bgGraphics.fillStyle(this.theme.accentColor, e.alpha);
      this.bgGraphics.fillCircle(e.x, e.y, e.r);
    });
  }

  private renderWorld(): void {
    this.worldGraphics.clear();
    const { width, height } = this.scale;
    const gY = this.groundY;
    const wallAlpha = this.getChannelAlpha('fellow');

    this.worldGraphics.fillStyle(this.theme.groundFill, 1);
    this.worldGraphics.fillRect(0, gY, width, height - gY);

    const tileSize = 68;
    const tileOffset = -(this.distanceTraveled % tileSize);
    this.worldGraphics.lineStyle(1.5, this.theme.gridColor, 0.35);
    for (let tx = tileOffset - tileSize; tx < width + tileSize; tx += tileSize) {
      this.worldGraphics.strokeRect(tx + 4, gY + 18, tileSize - 8, 44);
      this.worldGraphics.strokeRect(tx + 4, gY + 68, tileSize - 8, 44);
      this.worldGraphics.fillStyle(this.theme.accentColor, 0.14);
      this.worldGraphics.fillRect(tx + 10, gY + 24, tileSize - 20, 4);
    }

    const ceilingColor =
      this.gravityDir === -1 ? 0x818cf8 : this.getChannelColor('amblyopic', 0xf43f5e);
    this.worldGraphics.fillStyle(ceilingColor, 0.9);
    this.worldGraphics.fillRect(0, 54, width, this.ceilingY - 54);
    this.worldGraphics.lineStyle(2.5, 0xffffff, 0.88);
    this.worldGraphics.lineBetween(0, this.ceilingY, width, this.ceilingY);

    const railColor = this.getChannelColor('fellow', this.theme.railColor);
    this.worldGraphics.fillStyle(railColor, wallAlpha);
    this.worldGraphics.fillRect(0, gY, width, 11);
    this.worldGraphics.lineStyle(2.5, 0xffffff, wallAlpha * 0.95);
    this.worldGraphics.lineBetween(0, gY, width, gY);

    if (this.speedMultiplier > 1.05 || this.dashTimer > 0) {
      const streakColor = this.dashTimer > 0 ? 0x4ade80 : 0xfde047;
      this.worldGraphics.lineStyle(2.2, streakColor, 0.34);
      for (let s = 0; s < 6; s++) {
        const sy = this.ceilingY + 38 + s * 72;
        const sx = width - (((this.animTime * 960 + s * 210) % (width + 220)) - 110);
        this.worldGraphics.lineBetween(sx, sy, sx + 105, sy);
      }
    }

    const finishRx = this.levelLength - this.distanceTraveled;
    if (finishRx > -80 && finishRx < width + 120) {
      this.renderFinishGate(finishRx);
    }

    this.obstacles.forEach((obs) => {
      if (!obs.active) return;
      const rx = obs.x - this.distanceTraveled;
      if (rx < -140 || rx > width + 140) return;

      if (obs.type === 'spike' || obs.type === 'spike_tall') {
        this.renderSpikeSprite(rx, obs.y, obs.w, obs.h, wallAlpha, false);
      } else if (obs.type === 'spike_mini') {
        this.renderMiniSpikeSprite(rx, obs.y, obs.w, obs.h, wallAlpha);
      } else if (obs.type === 'spike_ceiling') {
        this.renderSpikeSprite(rx, obs.y, obs.w, obs.h, wallAlpha, true);
      } else if (obs.type === 'block') {
        this.renderBlockSprite(rx, obs.y, obs.w, obs.h, wallAlpha);
      } else if (obs.type === 'bounce_block') {
        this.renderBounceBlockSprite(rx, obs.y, obs.w, obs.h, wallAlpha);
      } else if (obs.type === 'pillar') {
        this.renderPillarSprite(rx, obs.y, obs.w, obs.h, wallAlpha);
      } else if (obs.type === 'saw') {
        this.renderSawSprite(rx + obs.w / 2, obs.y + obs.h / 2, obs.w / 2, wallAlpha);
      } else if (obs.type === 'laser_beam') {
        this.renderLaserBeamSprite(rx, obs.y, obs.w, obs.h, wallAlpha);
      } else if (obs.type === 'crystal_wall') {
        this.renderCrystalWallSprite(rx, obs.y, obs.w, obs.h);
      } else if (obs.type === 'pad' || obs.type === 'pad_mini' || obs.type === 'pad_ceiling') {
        this.renderPadSprite(rx, obs.y, obs.w, obs.h, obs.type);
      } else if (
        obs.type === 'orb' ||
        obs.type === 'orb_high' ||
        obs.type === 'orb_gravity' ||
        obs.type === 'orb_dash'
      ) {
        this.renderOrbSprite(rx + obs.w / 2, obs.y + obs.h / 2, !!obs.triggered, obs.type);
      } else if (
        obs.type === 'portal_ship' ||
        obs.type === 'portal_cube' ||
        obs.type === 'portal_ufo' ||
        obs.type === 'portal_wave' ||
        obs.type === 'portal_speed' ||
        obs.type === 'portal_slow' ||
        obs.type === 'portal_gravity_up' ||
        obs.type === 'portal_gravity_down'
      ) {
        this.renderPortalSprite(rx, obs.y, obs.w, obs.h, obs.type, obs.speedValue);
      } else if (obs.type === 'star') {
        this.renderStarSprite(rx + obs.w / 2, obs.y + obs.h / 2);
      }
    });
  }

  private renderSpikeSprite(
    rx: number,
    y: number,
    w: number,
    h: number,
    alpha: number,
    inverted: boolean
  ): void {
    const midX = rx + w / 2;
    const baseY = inverted ? y : y + h;
    const tipY = inverted ? y + h : y;
    const auraOffset = inverted ? 6 : -6;

    // Outer crimson hazard glow
    this.worldGraphics.fillStyle(0xf43f5e, alpha * 0.28);
    this.worldGraphics.fillTriangle(rx - 4, baseY, midX, tipY + auraOffset, rx + w + 4, baseY);

    // 3D Split Shaded Pyramid Faces (Dark obsidian left, Crimson right)
    this.worldGraphics.fillStyle(0x1e1b4b, Math.min(1, alpha + 0.15));
    this.worldGraphics.fillTriangle(rx, baseY, midX, tipY, midX, baseY);
    this.worldGraphics.fillStyle(0x9f1239, alpha);
    this.worldGraphics.fillTriangle(midX, baseY, midX, tipY, rx + w, baseY);

    // Inner glowing plasma vein
    this.worldGraphics.fillStyle(0xf43f5e, alpha * 0.55);
    this.worldGraphics.fillTriangle(
      rx + w * 0.28,
      baseY - (inverted ? -2 : 2),
      midX,
      tipY + (inverted ? -7 : 7),
      rx + w * 0.72,
      baseY - (inverted ? -2 : 2)
    );

    // Metallic bevel edge + center specular ridge
    this.worldGraphics.lineStyle(2, 0xfda4af, alpha * 0.96);
    this.worldGraphics.strokeTriangle(rx, baseY, midX, tipY, rx + w, baseY);
    this.worldGraphics.lineStyle(1.4, 0xffffff, alpha * 0.8);
    this.worldGraphics.lineBetween(midX, tipY + (inverted ? -3 : 3), midX, baseY);

    // Base anchor plate
    this.worldGraphics.fillStyle(0x090d16, alpha);
    this.worldGraphics.fillRect(rx + 2, inverted ? y : y + h - 3, w - 4, 3);
  }

  private renderMiniSpikeSprite(rx: number, y: number, w: number, h: number, alpha: number): void {
    const midX = rx + w / 2;
    this.worldGraphics.fillStyle(0xf43f5e, alpha * 0.32);
    this.worldGraphics.fillTriangle(rx - 2, y + h, midX, y - 4, rx + w + 2, y + h);
    this.worldGraphics.fillStyle(0x881337, alpha);
    this.worldGraphics.fillTriangle(rx, y + h, midX, y, rx + w, y + h);
    this.worldGraphics.lineStyle(1.6, 0xfecdd3, alpha * 0.95);
    this.worldGraphics.strokeTriangle(rx, y + h, midX, y, rx + w, y + h);
    this.worldGraphics.fillStyle(0xffffff, alpha * 0.85);
    this.worldGraphics.fillCircle(midX, y + 3, 1.5);
  }

  private renderBlockSprite(rx: number, y: number, w: number, h: number, alpha: number): void {
    this.worldGraphics.fillStyle(0x090d16, 0.98);
    this.worldGraphics.fillRoundedRect(rx, y, w, h, 4);
    this.worldGraphics.fillStyle(0x1e293b, alpha);
    this.worldGraphics.fillRoundedRect(rx + 2, y + 2, w - 4, h - 4, 3);

    // Inner beveled plate & circuit strips
    this.worldGraphics.lineStyle(1, 0x334155, alpha * 0.85);
    this.worldGraphics.strokeRoundedRect(rx + 5, y + 6, w - 10, h - 10, 2);

    this.worldGraphics.fillStyle(this.theme.accentColor, alpha);
    this.worldGraphics.fillRect(rx + 2, y, w - 4, 5);
    this.worldGraphics.lineStyle(2, this.theme.accentColor, alpha * 0.95);
    this.worldGraphics.strokeRoundedRect(rx, y, w, h, 4);

    // Corner chrome bolts
    this.worldGraphics.fillStyle(0xe2e8f0, alpha * 0.85);
    this.worldGraphics.fillCircle(rx + 9, y + h * 0.62, 2);
    this.worldGraphics.fillCircle(rx + w - 9, y + h * 0.62, 2);

    if (w >= 95) {
      this.worldGraphics.fillStyle(this.theme.accentColor, alpha * 0.42);
      this.worldGraphics.fillRect(rx + 22, y + h * 0.5, w - 44, 4);
    }
  }

  private renderBounceBlockSprite(
    rx: number,
    y: number,
    w: number,
    h: number,
    alpha: number
  ): void {
    const pulse = 0.65 + 0.35 * Math.sin(this.animTime * 10);
    // Glow top cushion
    this.worldGraphics.fillStyle(0x22d3ee, 0.26 * pulse);
    this.worldGraphics.fillEllipse(rx + w / 2, y, w + 8, 14);

    this.worldGraphics.fillStyle(0x090d16, 0.98);
    this.worldGraphics.fillRoundedRect(rx, y + 3, w, h - 3, 4);
    this.worldGraphics.fillStyle(0x164e63, alpha);
    this.worldGraphics.fillRoundedRect(rx + 2, y + 5, w - 4, h - 7, 3);

    // Spring zig-zag coils inside block
    this.worldGraphics.lineStyle(2, 0x67e8f9, 0.85);
    const coils = 4;
    const stepX = (w - 20) / coils;
    this.worldGraphics.beginPath();
    this.worldGraphics.moveTo(rx + 10, y + h - 4);
    for (let i = 0; i < coils; i++) {
      this.worldGraphics.lineTo(rx + 10 + (i + 0.5) * stepX, y + 8);
      this.worldGraphics.lineTo(rx + 10 + (i + 1) * stepX, y + h - 4);
    }
    this.worldGraphics.strokePath();

    // Glowing spring top plate
    this.worldGraphics.fillStyle(0x22d3ee, 1);
    this.worldGraphics.fillRoundedRect(rx + 2, y - 2, w - 4, 7, 3);
    this.worldGraphics.lineStyle(1.5, 0xffffff, 0.95);
    this.worldGraphics.strokeRoundedRect(rx + 2, y - 2, w - 4, 7, 3);
  }

  private renderPillarSprite(rx: number, y: number, w: number, h: number, alpha: number): void {
    this.worldGraphics.fillStyle(0x090d16, 0.98);
    this.worldGraphics.fillRect(rx, y, w, h);
    this.worldGraphics.fillStyle(0x111827, alpha);
    this.worldGraphics.fillRect(rx + 3, y + 3, w - 6, h - 6);

    this.worldGraphics.lineStyle(2, this.theme.gridColor, alpha * 0.42);
    for (let sy = y + 14; sy < y + h - 6; sy += 18) {
      this.worldGraphics.lineBetween(rx + 6, sy, rx + w - 6, sy + 8);
    }

    // Center neon conduit stripe
    this.worldGraphics.fillStyle(this.theme.accentColor, alpha * 0.35);
    this.worldGraphics.fillRect(rx + w / 2 - 2, y + 8, 4, h - 16);

    const isCeiling = y <= this.ceilingY + 4;
    this.worldGraphics.fillStyle(this.theme.accentColor, alpha);
    this.worldGraphics.fillRect(rx, isCeiling ? y + h - 5 : y, w, 5);
    this.worldGraphics.lineStyle(2, this.theme.accentColor, alpha * 0.95);
    this.worldGraphics.strokeRect(rx, y, w, h);
  }

  private renderLaserBeamSprite(
    rx: number,
    y: number,
    w: number,
    h: number,
    alpha: number
  ): void {
    const cx = rx + w / 2;
    const flicker = 0.72 + 0.28 * Math.sin(this.animTime * 28);

    // Outer plasma glow beam
    this.worldGraphics.fillStyle(0xf43f5e, 0.32 * flicker * alpha);
    this.worldGraphics.fillRect(cx - 8, y + 10, 16, h - 20);
    // Mid beam
    this.worldGraphics.fillStyle(0xfb7185, 0.75 * flicker * alpha);
    this.worldGraphics.fillRect(cx - 4, y + 10, 8, h - 20);
    // White hot core
    this.worldGraphics.fillStyle(0xffffff, 0.92 * alpha);
    this.worldGraphics.fillRect(cx - 1.5, y + 10, 3, h - 20);

    // Top & bottom armored emitter caps
    [y, y + h - 12].forEach((capY) => {
      this.worldGraphics.fillStyle(0x0f172a, 1);
      this.worldGraphics.fillRoundedRect(rx - 2, capY, w + 4, 12, 3);
      this.worldGraphics.lineStyle(1.8, 0xfda4af, 0.95);
      this.worldGraphics.strokeRoundedRect(rx - 2, capY, w + 4, 12, 3);
      this.worldGraphics.fillStyle(0xfde047, 1);
      this.worldGraphics.fillCircle(cx, capY + 6, 3);
    });
  }

  private renderCrystalWallSprite(rx: number, y: number, w: number, h: number): void {
    const pulse = 0.75 + 0.25 * Math.sin(this.animTime * 8);
    // Emerald-Cyan Translucent Crystal Barrier
    this.worldGraphics.fillStyle(0x06b6d4, 0.22 * pulse);
    this.worldGraphics.fillRect(rx - 4, y - 3, w + 8, h + 6);

    this.worldGraphics.fillStyle(0x0891b2, 0.78);
    this.worldGraphics.fillRoundedRect(rx, y, w, h, 4);

    // Internal crystal facets
    this.worldGraphics.fillStyle(0x67e8f9, 0.45);
    for (let fy = y + 6; fy < y + h - 18; fy += 28) {
      this.worldGraphics.fillTriangle(rx + 3, fy, rx + w - 3, fy + 10, rx + 5, fy + 22);
    }

    this.worldGraphics.lineStyle(2.2, 0xa5f3fc, 0.96);
    this.worldGraphics.strokeRoundedRect(rx, y, w, h, 4);
  }

  private renderSawSprite(cx: number, cy: number, radius: number, alpha: number): void {
    const rot = this.animTime * 6.8;
    this.worldGraphics.fillStyle(0xf43f5e, alpha * 0.28);
    this.worldGraphics.fillCircle(cx, cy, radius + 8);

    // 14-Tooth Outer Razor Ring
    this.worldGraphics.fillStyle(0xbe123c, alpha);
    this.worldGraphics.beginPath();
    const teeth = 14;
    for (let t = 0; t < teeth; t++) {
      const a1 = rot + (t * Math.PI * 2) / teeth;
      const a2 = a1 + Math.PI / teeth;
      const rOuter = radius + 6;
      const rInner = radius - 6;
      const tx1 = cx + Math.cos(a1) * rOuter;
      const ty1 = cy + Math.sin(a1) * rOuter;
      const tx2 = cx + Math.cos(a2) * rInner;
      const ty2 = cy + Math.sin(a2) * rInner;
      if (t === 0) this.worldGraphics.moveTo(tx1, ty1);
      else this.worldGraphics.lineTo(tx1, ty1);
      this.worldGraphics.lineTo(tx2, ty2);
    }
    this.worldGraphics.closePath();
    this.worldGraphics.fill();

    // Counter-rotating inner turbine spokes
    this.worldGraphics.lineStyle(2, 0xfda4af, alpha * 0.9);
    for (let k = 0; k < 4; k++) {
      const a = -rot * 1.4 + (k * Math.PI) / 2;
      this.worldGraphics.lineBetween(
        cx,
        cy,
        cx + Math.cos(a) * (radius - 6),
        cy + Math.sin(a) * (radius - 6)
      );
    }

    this.worldGraphics.lineStyle(2, 0xfda4af, alpha * 0.95);
    this.worldGraphics.strokeCircle(cx, cy, radius - 4);
    this.worldGraphics.fillStyle(0x090d16, 1);
    this.worldGraphics.fillCircle(cx, cy, 9);
    this.worldGraphics.fillStyle(0xfef08a, 1);
    this.worldGraphics.fillCircle(cx, cy, 3.5);
  }

  private renderPadSprite(
    rx: number,
    y: number,
    w: number,
    h: number,
    type: 'pad' | 'pad_mini' | 'pad_ceiling'
  ): void {
    const pulse = 0.6 + 0.4 * Math.sin(this.animTime * 9);
    const isMini = type === 'pad_mini';
    const isCeiling = type === 'pad_ceiling';
    const mainColor = isMini ? 0xf472b6 : 0xfacc15;
    const baseColor = isMini ? 0x831843 : 0x78350f;

    if (isMini || isCeiling) {
      const beamCx = rx + w / 2;
      this.worldGraphics.fillStyle(mainColor, 0.08);
      this.worldGraphics.fillRect(beamCx - 4, this.ceilingY, 8, this.groundY - this.ceilingY);
      this.worldGraphics.lineStyle(1, mainColor, 0.35);
      this.worldGraphics.lineBetween(beamCx, this.ceilingY, beamCx, this.groundY);
    }

    this.worldGraphics.fillStyle(mainColor, 0.3 * pulse);
    this.worldGraphics.fillEllipse(rx + w / 2, y + h / 2, w + 12, 20);

    if (isCeiling) {
      this.worldGraphics.fillStyle(baseColor, 1);
      this.worldGraphics.fillRoundedRect(rx, y, w, h - 5, 3);
      this.worldGraphics.fillStyle(mainColor, 1);
      this.worldGraphics.fillRoundedRect(rx + 2, y + h - 8, w - 4, 8, 4);
      const chevY = y + h + 6 + pulse * 5;
      this.worldGraphics.lineStyle(2, 0xfef08a, 0.9);
      this.worldGraphics.lineBetween(rx + w / 2 - 7, chevY - 4, rx + w / 2, chevY);
      this.worldGraphics.lineBetween(rx + w / 2, chevY, rx + w / 2 + 7, chevY - 4);
    } else {
      this.worldGraphics.fillStyle(baseColor, 1);
      this.worldGraphics.fillRoundedRect(rx, y + 5, w, h - 5, 3);
      this.worldGraphics.fillStyle(mainColor, 1);
      this.worldGraphics.fillRoundedRect(rx + 2, y, w - 4, 8, 4);
      this.worldGraphics.lineStyle(1.5, 0xffffff, 0.9);
      this.worldGraphics.strokeRoundedRect(rx + 2, y, w - 4, 8, 4);
      const chevY = y - 6 - pulse * 5;
      this.worldGraphics.lineStyle(2, isMini ? 0xfbcfe8 : 0xfef08a, 0.9);
      this.worldGraphics.lineBetween(rx + w / 2 - 7, chevY + 4, rx + w / 2, chevY);
      this.worldGraphics.lineBetween(rx + w / 2, chevY, rx + w / 2 + 7, chevY + 4);
    }
  }

  private renderOrbSprite(
    cx: number,
    cy: number,
    used: boolean,
    type: 'orb' | 'orb_high' | 'orb_gravity' | 'orb_dash'
  ): void {
    const pulse = 1 + Math.sin(this.animTime * 7) * 0.13;
    const orbColor = used
      ? 0x64748b
      : type === 'orb_high'
        ? 0xf97316
        : type === 'orb_gravity'
          ? 0x818cf8
          : type === 'orb_dash'
            ? 0x4ade80
            : 0x38bdf8;
    const coreColor = used
      ? 0x94a3b8
      : type === 'orb_high'
        ? 0xfef08a
        : type === 'orb_gravity'
          ? 0xc4b5fd
          : type === 'orb_dash'
            ? 0x86efac
            : 0xfde047;

    if (!used && (type === 'orb_gravity' || type === 'orb_dash')) {
      this.worldGraphics.fillStyle(orbColor, 0.09);
      this.worldGraphics.fillRect(cx - 4, this.ceilingY, 8, this.groundY - this.ceilingY);
      this.worldGraphics.lineStyle(1.2, orbColor, 0.4);
      this.worldGraphics.lineBetween(cx, this.ceilingY, cx, this.groundY);
    }

    this.worldGraphics.fillStyle(orbColor, used ? 0.15 : 0.28);
    this.worldGraphics.fillCircle(cx, cy, 23 * pulse);
    this.worldGraphics.lineStyle(2.5, orbColor, used ? 0.5 : 0.98);
    this.worldGraphics.strokeCircle(cx, cy, 16 * pulse);

    // Orbiting energy satellite dots
    if (!used) {
      for (let s = 0; s < 2; s++) {
        const ang = this.animTime * 5.2 + s * Math.PI;
        this.worldGraphics.fillStyle(0xffffff, 0.9);
        this.worldGraphics.fillCircle(
          cx + Math.cos(ang) * 18 * pulse,
          cy + Math.sin(ang) * 18 * pulse,
          2.2
        );
      }
    }

    if (type === 'orb_dash') {
      // Forward >> dash glyph
      this.worldGraphics.lineStyle(2.5, coreColor, 1);
      this.worldGraphics.lineBetween(cx - 6, cy - 6, cx + 1, cy);
      this.worldGraphics.lineBetween(cx + 1, cy, cx - 6, cy + 6);
      this.worldGraphics.lineBetween(cx + 1, cy - 6, cx + 8, cy);
      this.worldGraphics.lineBetween(cx + 8, cy, cx + 1, cy + 6);
    } else if (type === 'orb_high') {
      // Double upward ^^ super boost glyph
      this.worldGraphics.lineStyle(2.5, coreColor, 1);
      this.worldGraphics.lineBetween(cx - 6, cy - 1, cx, cy - 7);
      this.worldGraphics.lineBetween(cx, cy - 7, cx + 6, cy - 1);
      this.worldGraphics.lineBetween(cx - 6, cy + 6, cx, cy);
      this.worldGraphics.lineBetween(cx, cy, cx + 6, cy + 6);
    } else if (type === 'orb_gravity') {
      // Dual vertical gravity arrow glyph
      this.worldGraphics.lineStyle(2.5, coreColor, 1);
      this.worldGraphics.lineBetween(cx, cy - 8, cx, cy + 8);
      this.worldGraphics.lineBetween(cx - 5, cy - 3, cx, cy - 8);
      this.worldGraphics.lineBetween(cx + 5, cy - 3, cx, cy - 8);
      this.worldGraphics.lineBetween(cx - 5, cy + 3, cx, cy + 8);
      this.worldGraphics.lineBetween(cx + 5, cy + 3, cx, cy + 8);
    } else {
      this.worldGraphics.save();
      this.worldGraphics.translateCanvas(cx, cy);
      this.worldGraphics.rotateCanvas(this.animTime * 3.5);
      this.worldGraphics.fillStyle(coreColor, 1);
      this.worldGraphics.fillRect(-6, -6, 12, 12);
      this.worldGraphics.lineStyle(1.5, 0xffffff, 0.9);
      this.worldGraphics.strokeRect(-6, -6, 12, 12);
      this.worldGraphics.restore();
    }
  }

  private renderPortalSprite(
    rx: number,
    y: number,
    w: number,
    h: number,
    type:
      | 'portal_ship'
      | 'portal_cube'
      | 'portal_ufo'
      | 'portal_wave'
      | 'portal_speed'
      | 'portal_slow'
      | 'portal_gravity_up'
      | 'portal_gravity_down',
    speedValue?: number
  ): void {
    const cx = rx + w / 2;
    const cy = y + h / 2;
    const isBoost = type === 'portal_speed' && (speedValue ?? 1.2) > 1.05;
    const color =
      type === 'portal_ship'
        ? 0xe879f9
        : type === 'portal_cube'
          ? 0x38bdf8
          : type === 'portal_ufo'
            ? 0xfacc15
            : type === 'portal_wave'
              ? 0x4ade80
              : type === 'portal_slow'
                ? 0x2dd4bf
                : type === 'portal_gravity_up'
                  ? 0x818cf8
                  : type === 'portal_gravity_down'
                    ? 0x22d3ee
                    : isBoost
                      ? 0xf97316
                      : 0x34d399;

    // Vertical full-height warp gate beam
    this.worldGraphics.fillStyle(color, 0.14);
    this.worldGraphics.fillRect(cx - 5, this.ceilingY, 10, this.groundY - this.ceilingY);
    this.worldGraphics.lineStyle(1.5, color, 0.55);
    this.worldGraphics.lineBetween(cx, this.ceilingY, cx, this.groundY);

    const wobble = 1 + Math.sin(this.animTime * 8) * 0.08;
    this.worldGraphics.fillStyle(color, 0.24);
    this.worldGraphics.fillEllipse(cx, cy, (w + 18) * wobble, h + 12);
    this.worldGraphics.lineStyle(3.5, color, 0.98);
    this.worldGraphics.strokeEllipse(cx, cy, w * wobble, h);
    this.worldGraphics.lineStyle(2, 0xffffff, 0.9);
    this.worldGraphics.strokeEllipse(cx, cy, (w - 14) * wobble, h - 18);

    // Floating orbiting warp particles around portal rim
    for (let i = 0; i < 3; i++) {
      const a = this.animTime * 4 + (i * Math.PI * 2) / 3;
      this.worldGraphics.fillStyle(0xffffff, 0.9);
      this.worldGraphics.fillCircle(cx + Math.cos(a) * (w * 0.52), cy + Math.sin(a) * (h * 0.45), 2.2);
    }

    this.worldGraphics.fillStyle(color, 0.45);
    this.worldGraphics.fillRect(cx - 4, y + 10, 8, h - 20);

    // Crisp center emblem for each portal type
    if (type === 'portal_speed' || type === 'portal_slow') {
      const arrowOffset = (this.animTime * 28) % 14;
      this.worldGraphics.lineStyle(3, 0xfef08a, 0.95);
      for (let i = -1; i <= 1; i++) {
        const ax = cx - 6 + arrowOffset * 0.4;
        const ay = cy + i * 24;
        this.worldGraphics.lineBetween(ax - 7, ay - 7, ax + 5, ay);
        this.worldGraphics.lineBetween(ax + 5, ay, ax - 7, ay + 7);
      }
    } else if (type === 'portal_gravity_up' || type === 'portal_gravity_down') {
      const dir = type === 'portal_gravity_up' ? -1 : 1;
      this.worldGraphics.lineStyle(3, 0xffffff, 0.95);
      this.worldGraphics.lineBetween(cx, cy - 16, cx, cy + 16);
      this.worldGraphics.lineBetween(cx - 9, cy + 6 * dir, cx, cy + 16 * dir);
      this.worldGraphics.lineBetween(cx + 9, cy + 6 * dir, cx, cy + 16 * dir);
    } else if (type === 'portal_cube') {
      this.worldGraphics.fillStyle(0xffffff, 0.95);
      this.worldGraphics.fillRoundedRect(cx - 7, cy - 7, 14, 14, 3);
      this.worldGraphics.fillStyle(0x090d16, 1);
      this.worldGraphics.fillRect(cx - 4, cy - 3, 3, 3);
      this.worldGraphics.fillRect(cx + 1, cy - 3, 3, 3);
    } else if (type === 'portal_ship') {
      this.worldGraphics.fillStyle(0xffffff, 0.95);
      this.worldGraphics.fillTriangle(cx - 8, cy - 7, cx + 10, cy, cx - 8, cy + 7);
    } else if (type === 'portal_ufo') {
      this.worldGraphics.fillStyle(0xffffff, 0.95);
      this.worldGraphics.fillCircle(cx, cy - 3, 5);
      this.worldGraphics.fillEllipse(cx, cy + 2, 18, 6);
    } else if (type === 'portal_wave') {
      this.worldGraphics.lineStyle(2.5, 0xffffff, 0.95);
      this.worldGraphics.lineBetween(cx - 8, cy + 6, cx - 2, cy - 6);
      this.worldGraphics.lineBetween(cx - 2, cy - 6, cx + 4, cy + 6);
      this.worldGraphics.lineBetween(cx + 4, cy + 6, cx + 9, cy - 4);
    }
  }

  private renderStarSprite(cx: number, baseCy: number): void {
    const cy = baseCy + Math.sin(this.animTime * 5) * 4;
    const spin = Math.sin(this.animTime * 3) * 0.16;

    this.worldGraphics.fillStyle(0xfacc15, 0.32);
    this.worldGraphics.fillCircle(cx, cy, 21);
    this.worldGraphics.lineStyle(2, 0xfef08a, 0.95);
    this.worldGraphics.strokeCircle(cx, cy, 16);

    this.worldGraphics.save();
    this.worldGraphics.translateCanvas(cx, cy);
    this.worldGraphics.rotateCanvas(spin);

    this.worldGraphics.fillStyle(0xfacc15, 1);
    this.worldGraphics.beginPath();
    for (let s = 0; s < 5; s++) {
      const aOuter = (s * 2 * Math.PI) / 5 - Math.PI / 2;
      const aInner = aOuter + Math.PI / 5;
      const sx1 = Math.cos(aOuter) * 12;
      const sy1 = Math.sin(aOuter) * 12;
      const sx2 = Math.cos(aInner) * 5;
      const sy2 = Math.sin(aInner) * 5;
      if (s === 0) this.worldGraphics.moveTo(sx1, sy1);
      else this.worldGraphics.lineTo(sx1, sy1);
      this.worldGraphics.lineTo(sx2, sy2);
    }
    this.worldGraphics.closePath();
    this.worldGraphics.fill();

    // Inner white crystal highlight
    this.worldGraphics.fillStyle(0xffffff, 0.8);
    this.worldGraphics.fillCircle(0, -1, 3.2);
    this.worldGraphics.restore();
  }

  private renderFinishGate(rx: number): void {
    const topY = this.ceilingY + 20;
    const h = this.groundY - topY;
    const pulse = 0.75 + 0.25 * Math.sin(this.animTime * 7);

    this.worldGraphics.fillStyle(0x22c55e, 0.24 * pulse);
    this.worldGraphics.fillRect(rx - 18, topY, 36, h);
    this.worldGraphics.lineStyle(4, 0x4ade80, 0.95);
    this.worldGraphics.strokeRect(rx - 12, topY, 24, h);

    for (let cy = topY + 14; cy < this.groundY - 12; cy += 28) {
      this.worldGraphics.fillStyle(0xfef08a, 0.9);
      this.worldGraphics.fillRect(rx - 6, cy, 12, 12);
    }
  }

  private renderTrail(): void {
    this.trailGraphics.clear();
    const playerColor = this.getChannelColor('amblyopic', 0xf43f5e);

    if (this.gameMode === 'WAVE' && this.wavePoints.length >= 2) {
      this.trailGraphics.lineStyle(10, 0x4ade80, 0.24);
      this.trailGraphics.beginPath();
      this.wavePoints.forEach((wp, i) => {
        if (i === 0) this.trailGraphics.moveTo(wp.x, wp.y);
        else this.trailGraphics.lineTo(wp.x, wp.y);
      });
      this.trailGraphics.strokePath();

      this.trailGraphics.lineStyle(5, 0x4ade80, 0.55);
      this.trailGraphics.beginPath();
      this.wavePoints.forEach((wp, i) => {
        if (i === 0) this.trailGraphics.moveTo(wp.x, wp.y);
        else this.trailGraphics.lineTo(wp.x, wp.y);
      });
      this.trailGraphics.strokePath();

      this.trailGraphics.lineStyle(2.4, 0xffffff, 0.92);
      this.trailGraphics.beginPath();
      this.wavePoints.forEach((wp, i) => {
        if (i === 0) this.trailGraphics.moveTo(wp.x, wp.y);
        else this.trailGraphics.lineTo(wp.x, wp.y);
      });
      this.trailGraphics.strokePath();
      return;
    }

    this.playerTrail.forEach((pt) => {
      if (pt.alpha <= 0.02) return;
      this.trailGraphics.save();
      this.trailGraphics.translateCanvas(pt.x, pt.y);
      this.trailGraphics.rotateCanvas(Phaser.Math.DegToRad(pt.rot));
      this.trailGraphics.scaleCanvas(pt.scaleX, pt.scaleY);

      if (pt.mode === 'CUBE') {
        this.trailGraphics.fillStyle(playerColor, pt.alpha * 0.55);
        this.trailGraphics.fillRoundedRect(-14, -14, 28, 28, 5);
      } else if (pt.mode === 'SHIP') {
        this.trailGraphics.fillStyle(playerColor, pt.alpha * 0.55);
        this.trailGraphics.fillTriangle(-16, -10, 18, 0, -16, 10);
      } else {
        this.trailGraphics.fillStyle(playerColor, pt.alpha * 0.5);
        this.trailGraphics.fillEllipse(0, 0, 28, 12);
      }
      this.trailGraphics.restore();
    });
  }

  private renderFX(): void {
    this.fxGraphics.clear();
    this.shockwaves.forEach((sw) => {
      this.fxGraphics.lineStyle(2.5, sw.color, Math.max(0, sw.alpha));
      this.fxGraphics.strokeCircle(sw.x, sw.y, sw.radius);
      this.fxGraphics.lineStyle(1.2, 0xffffff, Math.max(0, sw.alpha * 0.65));
      this.fxGraphics.strokeCircle(sw.x, sw.y, sw.radius * 0.72);
    });
  }

  private renderPlayer(): void {
    this.playerGraphics.clear();

    // Render online rival racers in real time relative to our track distance
    if (this.isOnlineMatch && this.remoteRacers.size > 0) {
      this.remoteRacers.forEach((r) => {
        const rx = this.playerX + (r.dist - this.distanceTraveled);
        if (rx < -50 || rx > this.scale.width + 50) {
          r.labelObj?.setVisible(false);
          return;
        }
        const col = Number.parseInt(r.colorHex.replace('#', ''), 16) || 0x38bdf8;
        this.playerGraphics.save();
        this.playerGraphics.translateCanvas(rx, r.y);
        this.playerGraphics.rotateCanvas(Phaser.Math.DegToRad(r.rot));
        this.playerGraphics.fillStyle(col, 0.28);
        this.playerGraphics.fillRoundedRect(-20, -20, 40, 40, 8);
        this.playerGraphics.fillStyle(col, 0.72);
        this.playerGraphics.fillRoundedRect(-14, -14, 28, 28, 5);
        this.playerGraphics.lineStyle(2, 0xffffff, 0.85);
        this.playerGraphics.strokeRoundedRect(-14, -14, 28, 28, 5);
        this.playerGraphics.restore();
        r.labelObj?.setVisible(true).setPosition(rx, r.y - 28);
      });
    }

    if (this.isRespawning) return;

    const isAmblyopicLeft = GameConfig.clinical.amblyopicEye === 'LEFT';
    const playerColor = this.getChannelColor('amblyopic', 0xf43f5e);
    const rimColor = isAmblyopicLeft ? 0xfda4af : 0x67e8f9;
    const playerAlpha = this.getChannelAlpha('amblyopic');
    const flashFade = 1;
    const runBobY =
      this.gameMode === 'CUBE' && this.isGrounded ? Math.sin(this.animTime * 22) * 1.2 : 0;

    this.playerGraphics.save();
    this.playerGraphics.translateCanvas(this.playerX, this.playerY + runBobY);
    this.playerGraphics.rotateCanvas(Phaser.Math.DegToRad(this.playerRotation));
    this.playerGraphics.scaleCanvas(this.playerScaleX, this.playerScaleY * this.gravityDir);

    // Transformation morph flash aura when passing a mode portal
    if (this.modeMorphFlash > 0.05) {
      this.playerGraphics.lineStyle(3, 0xffffff, this.modeMorphFlash * 0.9);
      this.playerGraphics.strokeCircle(0, 0, 24 + (1 - this.modeMorphFlash) * 16);
    }

    if (this.gameMode === 'CUBE') {
      // Outer neon chassis aura
      this.playerGraphics.fillStyle(
        this.dashTimer > 0 ? 0x4ade80 : playerColor,
        playerAlpha * (this.dashTimer > 0 ? 0.36 : 0.24) * flashFade
      );
      this.playerGraphics.fillRoundedRect(-22, -22, 44, 44, 10);

      // Dark outer bevel frame
      this.playerGraphics.fillStyle(0x090d16, flashFade);
      this.playerGraphics.fillRoundedRect(-17, -17, 34, 34, 6);

      // Main armored cube body
      this.playerGraphics.fillStyle(playerColor, playerAlpha * flashFade);
      this.playerGraphics.fillRoundedRect(-15, -15, 30, 30, 5);

      // Specular metallic top highlight
      this.playerGraphics.fillStyle(0xffffff, 0.22);
      this.playerGraphics.fillRect(-13, -14, 26, 4);

      this.playerGraphics.lineStyle(2, rimColor, 0.95 * flashFade);
      this.playerGraphics.strokeRoundedRect(-15, -15, 30, 30, 5);

      // Corner neon rivets
      this.playerGraphics.fillStyle(0xffffff, 0.75);
      this.playerGraphics.fillCircle(-12, -12, 1.3);
      this.playerGraphics.fillCircle(12, -12, 1.3);
      this.playerGraphics.fillCircle(-12, 12, 1.3);
      this.playerGraphics.fillCircle(12, 12, 1.3);

      // Visor screen
      this.playerGraphics.fillStyle(0x090d16, flashFade);
      this.playerGraphics.fillRoundedRect(-10, -10, 20, 12, 3);

      // Animated Blinking & Expressive Eyes
      const blinkCycle = this.animTime % 3.2;
      const isBlinking = blinkCycle > 3.08;
      const eyeLookY = Phaser.Math.Clamp((this.playerVy * this.gravityDir) / 450, -1.6, 1.6);
      const eyeColor = this.dashTimer > 0 ? 0x4ade80 : 0xfef08a;

      if (isBlinking) {
        this.playerGraphics.fillStyle(eyeColor, flashFade);
        this.playerGraphics.fillRect(-8, -4 + eyeLookY, 6, 1.6);
        this.playerGraphics.fillRect(2, -4 + eyeLookY, 6, 1.6);
      } else {
        const eyeH = !this.isGrounded ? 7 : 6;
        this.playerGraphics.fillStyle(eyeColor, flashFade);
        this.playerGraphics.fillRoundedRect(-7.5, -7 + eyeLookY, 5.2, eyeH, 1.5);
        this.playerGraphics.fillRoundedRect(2.3, -7 + eyeLookY, 5.2, eyeH, 1.5);
        // Eye specular twinkle
        this.playerGraphics.fillStyle(0xffffff, 0.9);
        this.playerGraphics.fillRect(-6.5, -6.5 + eyeLookY, 1.8, 1.8);
        this.playerGraphics.fillRect(3.3, -6.5 + eyeLookY, 1.8, 1.8);
      }

      // Reactor core mouth / grille
      this.playerGraphics.fillStyle(0x090d16, 0.88 * flashFade);
      this.playerGraphics.fillRoundedRect(-9, 6, 18, 5, 2);
      const coreGlow = 0.7 + 0.3 * Math.sin(this.animTime * 12);
      this.playerGraphics.fillStyle(rimColor, coreGlow * flashFade);
      this.playerGraphics.fillRect(-6, 7.5, 12, 2);
    } else if (this.gameMode === 'SHIP') {
      const thrusting =
        this.spaceKey.isDown ||
        this.upKey.isDown ||
        this.wKey.isDown ||
        (this.input.activePointer.isDown && this.input.activePointer.y >= 56);
      const flameLen = (thrusting ? 26 : 13) + Math.sin(this.animTime * 38) * 4;
      const wingFlap = Math.sin(this.animTime * (thrusting ? 24 : 10)) * 2.5;

      // Dual-layer plasma afterburner
      this.playerGraphics.fillStyle(thrusting ? 0xf97316 : 0xfb923c, 0.95 * flashFade);
      this.playerGraphics.fillTriangle(-15, -7, -15, 7, -16 - flameLen, 0);
      this.playerGraphics.fillStyle(0xfef08a, flashFade);
      this.playerGraphics.fillTriangle(-15, -3.5, -15, 3.5, -15 - flameLen * 0.65, 0);

      // Animated Swept Stabilizer Wings
      this.playerGraphics.fillStyle(0x090d16, flashFade);
      this.playerGraphics.fillTriangle(-16, -9, -6, -4, -19, -18 + wingFlap);
      this.playerGraphics.fillTriangle(-16, 9, -6, 4, -19, 18 - wingFlap);
      this.playerGraphics.fillStyle(rimColor, 0.9 * flashFade);
      this.playerGraphics.fillTriangle(-14, -8, -7, -4, -17, -15 + wingFlap);
      this.playerGraphics.fillTriangle(-14, 8, -7, 4, -17, 15 - wingFlap);

      // Main Fighter Hull
      this.playerGraphics.fillStyle(0x090d16, flashFade);
      this.playerGraphics.fillTriangle(-18, -15, 25, 0, -18, 15);
      this.playerGraphics.fillStyle(playerColor, playerAlpha * flashFade);
      this.playerGraphics.fillTriangle(-15, -13, 22, 0, -15, 13);
      this.playerGraphics.lineStyle(2, rimColor, 0.95 * flashFade);
      this.playerGraphics.strokeTriangle(-15, -13, 22, 0, -15, 13);

      // Glass Canopy + Pilot Glow
      this.playerGraphics.fillStyle(0x090d16, flashFade);
      this.playerGraphics.fillEllipse(2, 0, 15, 10);
      this.playerGraphics.fillStyle(0x7dd3fc, 0.95 * flashFade);
      this.playerGraphics.fillEllipse(3, -1, 9, 5);
      this.playerGraphics.fillStyle(0xffffff, 0.75);
      this.playerGraphics.fillEllipse(4, -2, 4, 1.5);
    } else if (this.gameMode === 'UFO') {
      const domeBob = this.ufoFlapTimer > 0 ? -2.5 : Math.sin(this.animTime * 8) * 0.8;

      // Downward plasma pulse cone on flap
      if (this.ufoFlapTimer > 0) {
        const flapAlpha = this.ufoFlapTimer / 0.22;
        this.playerGraphics.fillStyle(0xfacc15, 0.32 * flapAlpha);
        this.playerGraphics.fillTriangle(-12, 7, 12, 7, 0, 24);
      }

      // Antigravity bottom glow
      this.playerGraphics.fillStyle(0xfacc15, 0.3 * flashFade);
      this.playerGraphics.fillEllipse(0, 9, 26, 9);

      // Glass Dome + Pilot Core
      this.playerGraphics.fillStyle(0x090d16, flashFade);
      this.playerGraphics.fillCircle(0, -5 + domeBob, 12.5);
      this.playerGraphics.fillStyle(0x38bdf8, 0.92 * flashFade);
      this.playerGraphics.fillCircle(0, -5 + domeBob, 10);
      this.playerGraphics.fillStyle(0xfef08a, 0.85);
      this.playerGraphics.fillCircle(0, -4 + domeBob, 4.5);
      this.playerGraphics.fillStyle(0xffffff, 0.8);
      this.playerGraphics.fillCircle(-3, -8 + domeBob, 2.2);

      // Saucer Armored Disc
      this.playerGraphics.fillStyle(0x090d16, flashFade);
      this.playerGraphics.fillEllipse(0, 3, 40, 17);
      this.playerGraphics.fillStyle(playerColor, playerAlpha * flashFade);
      this.playerGraphics.fillEllipse(0, 2, 36, 13);
      this.playerGraphics.lineStyle(2, rimColor, 0.95 * flashFade);
      this.playerGraphics.strokeEllipse(0, 2, 36, 13);

      // 5 Chasing Neon Rim Beacon Lights
      for (let i = 0; i < 5; i++) {
        const lx = -12 + i * 6;
        const ly = 2 + (i === 2 ? 1.5 : i === 1 || i === 3 ? 0.8 : 0);
        const activeLight = Math.floor(this.animTime * 12) % 5 === i;
        this.playerGraphics.fillStyle(activeLight ? 0xffffff : 0xfacc15, activeLight ? 1 : 0.65);
        this.playerGraphics.fillCircle(lx, ly, activeLight ? 2.4 : 1.7);
      }
    } else {
      // Faceted Wave Plasma Dart
      const wingPulse = 1 + Math.sin(this.animTime * 22) * 0.08;
      this.playerGraphics.fillStyle(0x4ade80, 0.28);
      this.playerGraphics.fillTriangle(-18, -14 * wingPulse, 24, 0, -18, 14 * wingPulse);

      this.playerGraphics.fillStyle(0x090d16, flashFade);
      this.playerGraphics.fillTriangle(-15, -12, 21, 0, -15, 12);
      this.playerGraphics.fillStyle(0x4ade80, flashFade);
      this.playerGraphics.fillTriangle(-12, -9, 18, 0, -12, 9);
      this.playerGraphics.lineStyle(2, 0xffffff, 0.95 * flashFade);
      this.playerGraphics.strokeTriangle(-12, -9, 18, 0, -12, 9);
      this.playerGraphics.fillStyle(0xffffff, flashFade);
      this.playerGraphics.fillTriangle(-6, -4, 10, 0, -6, 4);
    }

    this.playerGraphics.restore();
  }

  private showFloatScore(x: number, y: number, text: string, color = '#fde047'): void {
    const floatText = this.add.text(x, y, text, {
      fontSize: '14px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color,
      stroke: '#030712',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(60);

    this.tweens.add({
      targets: floatText,
      y: y - 34,
      alpha: 0,
      duration: 750,
      onComplete: () => floatText.destroy(),
    });
  }

  private handlePlayerDeath(): void {
    if (this.isRespawning) return;
    this.isRespawning = true;
    this.respawnTimer = 0.44;
    AchievementManager.resetErrorFreeStreak('neon_dash');
    this.soundSystem.playDashDeath();

    this.spawnShockwave(this.playerX, this.playerY, 86, 0xef4444);
    this.spawnShockwave(this.playerX, this.playerY, 54, 0xfde047);
    this.particleFX.emitBurst(this.playerX, this.playerY, 0xef4444, 30, 320, 'square');
    this.particleFX.emitBurst(this.playerX, this.playerY, 0xfde047, 14, 240, 'spark');
    triggerImpactJuice(this, 0.025, 250, { r: 239, g: 68, b: 68 });
  }

  private completeRespawn(): void {
    this.isRespawning = false;
    this.attempts++;
    this.attemptsText.setText(`INTENTO: ${this.attempts}`);
    this.resetRunState();
    this.obstacles.forEach((obs) => {
      obs.active = true;
      obs.triggered = false;
      if (obs.baseY !== undefined) obs.y = obs.baseY;
    });
  }

  private togglePause(forceState?: boolean): void {
    this.isPaused = forceState !== undefined ? forceState : !this.isPaused;
    if (this.pauseOverlay) {
      this.pauseOverlay.destroy();
      this.pauseOverlay = undefined;
    }
    if (!this.isPaused) return;

    const { width, height } = this.scale;
    const container = this.add.container(width / 2, height / 2).setDepth(110);
    const dimmer = this.add.rectangle(0, 0, width, height, 0x020617, 0.78).setInteractive();
    const box = this.add.rectangle(0, 0, 390, 290, 0x0f172a, 0.98);
    box.setStrokeStyle(2.5, this.theme.accentColor);

    const title = this.add.text(0, -104, 'JUEGO EN PAUSA', {
      fontSize: '21px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: this.theme.accentHex,
    }).setOrigin(0.5);

    const makeBtn = (yOffset: number, label: string, fill: number, onClick: () => void) => {
      const btnBg = this.add.rectangle(0, yOffset, 270, 40, fill, 1)
        .setStrokeStyle(1.5, 0xffffff, 0.5)
        .setInteractive({ useHandCursor: true });
      const btnTxt = this.add.text(0, yOffset, label, {
        fontSize: '13px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#ffffff',
      }).setOrigin(0.5);
      btnBg.on('pointerover', () => btnBg.setScale(1.03));
      btnBg.on('pointerout', () => btnBg.setScale(1));
      btnBg.on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
        event.stopPropagation();
        this.soundSystem.playButtonClick();
        onClick();
      });
      return [btnBg, btnTxt];
    };

    const children: Phaser.GameObjects.GameObject[] = [
      dimmer,
      box,
      title,
      ...makeBtn(-42, '▶ CONTINUAR', 0x0284c7, () => this.togglePause(false)),
      ...makeBtn(10, '🔄 REINICIAR NIVEL', 0x4f46e5, () => {
        this.togglePause(false);
        this.loadLevel(this.currentLevel);
      }),
      ...makeBtn(62, '🗺️ ELEGIR NIVEL', 0x0f766e, () => {
        this.scene.start('NeonDashWelcomeScene');
      }),
      ...makeBtn(114, '🏠 MENÚ PRINCIPAL', 0x991b1b, () => {
        this.scene.start('WelcomeScene');
      }),
    ];

    container.add(children);
    this.pauseOverlay = container;
  }

  private handleLevelVictory(): void {
    this.isVictory = true;
    AchievementManager.recordStat('neon_dash', 'nd_levels', 1);
    this.soundSystem.playDashWin();
    this.particleFX.emitBurst(this.playerX, this.playerY, 0x4ade80, 34, 300, 'star');

    this.telemetry.logEvent('PLANET_COMPLETED', {
      game: 'NeonDash90s',
      level: this.currentLevel,
      score: this.score,
    });

    if (this.isOnlineMatch) {
      const finishTimeMs = Date.now() - this.runStartMs;
      multiplayerClient.finishRun({
        score: 2000 + this.starsCollected * 250,
        progressPct: 100,
        finishTimeMs,
        level: this.currentLevel,
        statusLabel: `Meta (${(finishTimeMs / 1000).toFixed(2)}s)`,
      });
    }

    const { width, height } = this.scale;
    const dimmer = this.add.rectangle(width / 2, height / 2, width, height, 0x020617, 0.85)
      .setDepth(100)
      .setInteractive();

    const dialog = this.add.container(width / 2, height / 2).setDepth(101);
    const box = this.add.rectangle(0, 0, 480, 280, 0x0f172a, 1);
    box.setStrokeStyle(2.5, this.theme.accentColor);

    const title = this.add.text(0, -90, `¡NIVEL ${this.currentLevel} COMPLETADO!`, {
      fontSize: '21px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: this.theme.accentHex,
    }).setOrigin(0.5);

    const desc = this.add.text(
      0,
      -18,
      `${this.theme.name}\n\nEstrellas Recolectadas: ⭐ ${this.starsCollected} / ${this.totalStarsInLevel}\nIntentos Totales: ${this.attempts}`,
      {
        fontSize: '14px',
        fontFamily: 'monospace',
        color: '#e2e8f0',
        align: 'center',
        lineSpacing: 6,
      }
    ).setOrigin(0.5);

    const nextBtn = this.add.rectangle(0, 74, 270, 44, 0x0284c7, 1)
      .setStrokeStyle(1.5, 0x7dd3fc)
      .setInteractive({ useHandCursor: true });
    const nextText = this.add.text(
      0,
      74,
      this.currentLevel < this.totalLevels ? 'SIGUIENTE NIVEL ▶' : 'VER RESUMEN CLÍNICO 🏆',
      {
        fontSize: '13.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#ffffff',
      }
    ).setOrigin(0.5);

    dialog.add([box, title, desc, nextBtn, nextText]);

    nextBtn.on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation();
      this.soundSystem.playButtonClick();
      dimmer.destroy();
      dialog.destroy();
      if (this.currentLevel < this.totalLevels) {
        this.isVictory = false;
        this.loadLevel(this.currentLevel + 1);
      } else {
        this.scene.start('SessionCompleteScene');
      }
    });
  }
}
