import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SoundSystem } from '../systems/SoundSystem';
import { TutorialModeManager } from '../systems/TutorialModeManager';
import {
  STICKMAN_ACHIEVEMENTS,
  STICKMAN_ARENA_LIST,
  STICKMAN_ARENAS,
  STICKMAN_MAX_WEAPON_LEVEL,
  STICKMAN_PROGRESSION,
  STICKMAN_SESSION_SETTINGS,
  STICKMAN_WEAPON_LIST,
  STICKMAN_WEAPONS,
  StickmanDifficulty,
  StickmanMode,
  StickmanWeaponDef,
  StickmanWeaponId,
  equipArmoryIcon,
  getAchievementProgress,
  getEquippedArmoryIconDef,
  getUpgradedWeaponDef,
  getWeaponLevel,
  getWeaponUpgradeCost,
  isAchievementUnlocked,
  upgradeStickmanWeapon,
} from './stickmanDuelistData';
import {
  drawAchievementUniqueIcon,
  drawArenaStaticBackdrop,
  drawNeonWeaponCardFrame,
  drawNinjaPreviewFighter,
  drawWeaponCardThumbnail,
  drawWeaponShape,
} from './stickmanDuelistRenderer';

type LobbyTab = 'SETUP' | 'ARMORY' | 'ACHIEVEMENTS';

interface ArmorySpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
  size: number;
  life: number;
  maxLife: number;
}

export class StickmanDuelistWelcomeScene extends Phaser.Scene {
  private activeTab: LobbyTab = 'SETUP';
  private uiLayer!: Phaser.GameObjects.Container;
  private backdropGraphics!: Phaser.GameObjects.Graphics;
  private bgPreviewGraphics!: Phaser.GameObjects.Graphics;
  private armoryFxGraphics!: Phaser.GameObjects.Graphics;
  private previewTime: number = 0;
  private p1TestSwingTimer: number = 0;
  private p2TestSwingTimer: number = 0;
  private sparks: ArmorySpark[] = [];
  private clinicalHandler?: () => void;
  private navKeys?: {
    a: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    f: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    enter: Phaser.Input.Keyboard.Key;
  };

  constructor() {
    super({ key: 'StickmanDuelistWelcomeScene' });
  }

  init(data?: { tab?: LobbyTab }): void {
    this.activeTab = data?.tab ?? 'SETUP';
    this.p1TestSwingTimer = 0;
    this.p2TestSwingTimer = 0;
    this.sparks = [];
  }

  create(): void {
    const { width, height } = this.scale;
    this.previewTime = 0;

    // Illustrated Arena Backdrop + Soft Readability Scrim
    this.backdropGraphics = this.add.graphics().setDepth(0);
    drawArenaStaticBackdrop(this.backdropGraphics, STICKMAN_SESSION_SETTINGS.arenaId, width, height);
    this.add.rectangle(width / 2, height / 2, width, height, 0x050918, 0.64).setDepth(1);

    // Animated Sparring Stickman Background Preview
    this.bgPreviewGraphics = this.add.graphics().setDepth(2);

    // Header Title
    this.add
      .text(width / 2, 26, 'STICKMAN DUELIST: RAGDOLL ARENA', {
        fontSize: '26px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f97316',
        stroke: '#431407',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(5);

    this.uiLayer = this.add.container(0, 0).setDepth(6);
    this.armoryFxGraphics = this.add.graphics().setDepth(12);

    if (this.input.keyboard) {
      this.navKeys = {
        a: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        d: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        f: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F),
        left: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
        right: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
        enter: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER),
      };
    }

    this.rebuildSelectorUI();

    this.clinicalHandler = () => {
      if (this.scene.isActive()) {
        this.rebuildSelectorUI();
      }
    };
    window.addEventListener('clinical-settings-updated', this.clinicalHandler);
    this.events.once('shutdown', () => {
      if (this.clinicalHandler) {
        window.removeEventListener('clinical-settings-updated', this.clinicalHandler);
      }
    });
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta, 40) * 0.001;
    this.previewTime += dt;

    if (this.p1TestSwingTimer > 0) this.p1TestSwingTimer = Math.max(0, this.p1TestSwingTimer - dt);
    if (this.p2TestSwingTimer > 0) this.p2TestSwingTimer = Math.max(0, this.p2TestSwingTimer - dt);

    if (this.activeTab === 'ARMORY' && this.navKeys) {
      if (Phaser.Input.Keyboard.JustDown(this.navKeys.a)) this.cyclePlayerWeapon('P1', -1);
      if (Phaser.Input.Keyboard.JustDown(this.navKeys.d)) this.cyclePlayerWeapon('P1', 1);
      if (Phaser.Input.Keyboard.JustDown(this.navKeys.f)) this.triggerArmoryTest('P1');

      if (Phaser.Input.Keyboard.JustDown(this.navKeys.left)) this.cyclePlayerWeapon('P2', -1);
      if (Phaser.Input.Keyboard.JustDown(this.navKeys.right)) this.cyclePlayerWeapon('P2', 1);
      if (Phaser.Input.Keyboard.JustDown(this.navKeys.enter)) this.triggerArmoryTest('P2');
    }

    this.drawBackgroundSparring();
    this.drawArmoryOverlayFx(dt);
  }

  private getDichopticColors() {
    const isLeft = GameConfig.clinical.amblyopicEye === 'LEFT';
    const p1Color = isLeft ? 0xf43f5e : 0x06b6d4;
    const p2Color = isLeft ? 0x06b6d4 : 0xf43f5e;
    const fellowAlpha = Math.max(0.22, GameConfig.clinical.fellowEyeContrast / 100);
    return {
      isLeft,
      p1Color,
      p2Color,
      p1Hex: isLeft ? '#fb7185' : '#22d3ee',
      p2Hex: isLeft ? '#22d3ee' : '#fb7185',
      p1Tag: isLeft ? 'ROJO (Ojo Ambliope)' : 'CIAN (Ojo Ambliope)',
      p2Tag: isLeft ? 'CIAN (Rival)' : 'ROJO (Rival)',
      fellowAlpha,
    };
  }

  private cyclePlayerWeapon(player: 'P1' | 'P2', dir: -1 | 1): void {
    const list = STICKMAN_WEAPON_LIST;
    const curr = player === 'P1' ? STICKMAN_SESSION_SETTINGS.p1Weapon : STICKMAN_SESSION_SETTINGS.p2Weapon;
    const idx = list.findIndex((w) => w.id === curr);
    const nextIdx = (idx + dir + list.length) % list.length;
    const nextId = list[nextIdx].id;
    if (player === 'P1') {
      STICKMAN_SESSION_SETTINGS.p1Weapon = nextId;
      this.p1TestSwingTimer = 0.42;
    } else {
      STICKMAN_SESSION_SETTINGS.p2Weapon = nextId;
      this.p2TestSwingTimer = 0.42;
    }
    SoundSystem.getInstance().playButtonClick();
    this.spawnArmoryBurst(player === 'P1' ? 142 : 692, 232, STICKMAN_WEAPONS[nextId].accentColor, 12);
    this.rebuildSelectorUI();
  }

  private triggerArmoryTest(player: 'P1' | 'P2'): void {
    const wId = player === 'P1' ? STICKMAN_SESSION_SETTINGS.p1Weapon : STICKMAN_SESSION_SETTINGS.p2Weapon;
    const w = STICKMAN_WEAPONS[wId];
    if (player === 'P1') {
      this.p1TestSwingTimer = 0.5;
      this.spawnArmoryBurst(168, 224, w.accentColor, 18);
    } else {
      this.p2TestSwingTimer = 0.5;
      this.spawnArmoryBurst(718, 224, w.accentColor, 18);
    }
    SoundSystem.getInstance().playStickSwing(w.heavy);
  }

  private pickRandomWeapon(player: 'P1' | 'P2'): void {
    const curr = player === 'P1' ? STICKMAN_SESSION_SETTINGS.p1Weapon : STICKMAN_SESSION_SETTINGS.p2Weapon;
    const pool = STICKMAN_WEAPON_LIST.filter((w) => w.id !== curr);
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (player === 'P1') {
      STICKMAN_SESSION_SETTINGS.p1Weapon = pick.id;
    } else {
      STICKMAN_SESSION_SETTINGS.p2Weapon = pick.id;
    }
    this.triggerArmoryTest(player);
    this.rebuildSelectorUI();
  }

  private spawnArmoryBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 190;
      const life = 0.25 + Math.random() * 0.28;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        color,
        size: 2 + Math.random() * 3,
        life,
        maxLife: life,
      });
    }
  }

  private drawBackgroundSparring(): void {
    const g = this.bgPreviewGraphics;
    g.clear();
    if (this.activeTab !== 'SETUP') return;

    const colors = this.getDichopticColors();
    const t = this.previewTime;
    const sway = Math.sin(t * 2.4) * 18;
    const armAngle1 = Math.sin(t * 4.5) * 0.9 - 0.3;
    const armAngle2 = -Math.sin(t * 4.5) * 0.9 + Math.PI + 0.3;

    this.drawPreviewFighter(
      g,
      120 + sway,
      540,
      armAngle1,
      colors.p1Color,
      0.34,
      STICKMAN_SESSION_SETTINGS.p1Weapon,
      1
    );
    this.drawPreviewFighter(
      g,
      980 - sway,
      540,
      armAngle2,
      colors.p2Color,
      colors.fellowAlpha * 0.42,
      STICKMAN_SESSION_SETTINGS.p2Weapon,
      -1
    );
  }

  private drawArmoryOverlayFx(dt: number): void {
    const g = this.armoryFxGraphics;
    g.clear();

    // Update & render burst sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life -= dt;
      sp.vy += 380 * dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      if (sp.life <= 0) {
        this.sparks.splice(i, 1);
        continue;
      }
      g.fillStyle(sp.color, sp.life / sp.maxLife);
      g.fillCircle(sp.x, sp.y, sp.size);
    }

    if (this.activeTab !== 'ARMORY') return;

    const colors = this.getDichopticColors();
    const t = this.previewTime;

    const drawStationPreview = (
      cx: number,
      cy: number,
      facing: 1 | -1,
      swingTimer: number,
      weaponId: StickmanWeaponId,
      fighterColor: number,
      alpha: number
    ) => {
      const w = STICKMAN_WEAPONS[weaponId];
      const baseAngle = facing === 1 ? -0.45 : Math.PI + 0.45;
      let armAngle = baseAngle + Math.sin(t * 3.1) * 0.32;

      if (swingTimer > 0) {
        const progress = 1 - swingTimer / 0.5;
        const swingArc = Math.sin(progress * Math.PI * 2) * 1.45 * facing;
        armAngle = baseAngle + swingArc;

        // Neon motion slash ring during live weapon test
        const ringR = 54 + Math.sin(progress * Math.PI) * 14;
        g.lineStyle(6 * (1 - progress * 0.5), w.accentColor, 0.55);
        g.beginPath();
        g.arc(
          cx + facing * 14,
          cy - 34,
          ringR,
          facing === 1 ? -1.1 : Math.PI - 0.8,
          facing === 1 ? 0.8 : Math.PI + 1.1,
          false
        );
        g.strokePath();
      }

      this.drawPreviewFighter(g, cx, cy, armAngle, fighterColor, alpha, weaponId, facing, 0.72, true);
    };

    drawStationPreview(130, 248, 1, this.p1TestSwingTimer, STICKMAN_SESSION_SETTINGS.p1Weapon, colors.p1Color, 1);
    drawStationPreview(
      680,
      248,
      1,
      this.p2TestSwingTimer,
      STICKMAN_SESSION_SETTINGS.p2Weapon,
      colors.p2Color,
      Math.max(0.65, colors.fellowAlpha)
    );
  }

  private drawPreviewFighter(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    armAngle: number,
    color: number,
    alpha: number,
    weaponId: StickmanWeaponId,
    facing: 1 | -1,
    weaponScale: number = 0.85,
    showPedestalRing: boolean = false
  ): void {
    const w = STICKMAN_WEAPONS[weaponId];
    drawNinjaPreviewFighter(g, {
      x,
      y,
      armAngle,
      color,
      alpha,
      weaponId,
      weaponReach: w.reach,
      weaponAccent: w.accentColor,
      facing,
      time: this.previewTime,
      weaponScale,
      showPedestalRing,
    });
  }

  private drawWeaponCardIcon(
    g: Phaser.GameObjects.Graphics,
    weaponId: StickmanWeaponId,
    cx: number,
    cy: number,
    accentColor: number,
    scale: number = 0.52
  ): void {
    drawWeaponCardThumbnail(g, weaponId, cx, cy, accentColor, scale);
  }

  private rebuildSelectorUI(): void {
    const { width, height } = this.scale;
    if (this.backdropGraphics) {
      drawArenaStaticBackdrop(this.backdropGraphics, STICKMAN_SESSION_SETTINGS.arenaId, width, height);
    }
    this.uiLayer.removeAll(true);

    // Top Navigation Tabs + Achievements + Tutorial Entry
    const unlockedCount = STICKMAN_PROGRESSION.unlockedAchievements.length;
    const tabs: { id: LobbyTab; label: string; x: number; w: number }[] = [
      { id: 'SETUP', label: '⚙ CONFIGURAR DUELO', x: 204, w: 204 },
      { id: 'ARMORY', label: '⚔ SECCIÓN DE ARMAS', x: 422, w: 204 },
      {
        id: 'ACHIEVEMENTS',
        label: `🏆 LOGROS (${unlockedCount}/${STICKMAN_ACHIEVEMENTS.length})`,
        x: 640,
        w: 204,
      },
    ];
    tabs.forEach((t) => {
      const isAct = this.activeTab === t.id;
      const fill = isAct ? (t.id === 'ACHIEVEMENTS' ? 0xb45309 : 0xea580c) : 0x0f172a;
      const border = isAct ? (t.id === 'ACHIEVEMENTS' ? 0xfef08a : 0xfdba74) : 0x3b82f6;
      const tb = this.add
        .rectangle(t.x, 62, t.w, 32, fill, isAct ? 1 : 0.94)
        .setStrokeStyle(1.8, border)
        .setInteractive({ useHandCursor: true });
      const tt = this.add
        .text(t.x, 62, t.label, {
          fontSize: '11px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: isAct ? '#ffffff' : '#cbd5e1',
        })
        .setOrigin(0.5);
      tb.on('pointerdown', () => {
        if (this.activeTab === t.id) return;
        SoundSystem.getInstance().playButtonClick();
        this.activeTab = t.id;
        this.rebuildSelectorUI();
      });
      this.uiLayer.add([tb, tt]);
    });

    const tutBtn = this.add
      .rectangle(858, 62, 204, 32, 0x0c4a6e, 0.96)
      .setStrokeStyle(1.8, 0x38bdf8)
      .setInteractive({ useHandCursor: true });
    const tutTxt = this.add
      .text(858, 62, '📖 TUTORIAL DE ARMAS', {
        fontSize: '11px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#e0f2fe',
      })
      .setOrigin(0.5);
    tutBtn.on('pointerover', () => tutBtn.setFillStyle(0x0369a1));
    tutBtn.on('pointerout', () => tutBtn.setFillStyle(0x0c4a6e));
    tutBtn.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.scene.start('StickmanDuelistTutorialScene');
    });
    this.uiLayer.add([tutBtn, tutTxt]);

    // Top-right Gold Coin Wallet Pill
    const coinPill = this.add
      .rectangle(width - 116, 26, 174, 28, 0x422006, 0.94)
      .setStrokeStyle(1.5, 0xfbbf24);
    const coinTxt = this.add
      .text(width - 116, 26, `🪙 MONEDAS: ${STICKMAN_PROGRESSION.coins}`, {
        fontSize: '11.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#fde047',
      })
      .setOrigin(0.5);
    this.uiLayer.add([coinPill, coinTxt]);

    if (this.activeTab === 'ARMORY') {
      this.buildArmoryView();
    } else if (this.activeTab === 'ACHIEVEMENTS') {
      this.buildAchievementsView();
    } else {
      this.buildSetupView();
    }
  }

  private buildArmoryView(): void {
    const { width } = this.scale;
    const s = STICKMAN_SESSION_SETTINGS;
    const colors = this.getDichopticColors();

    const sub = this.add
      .text(
        width / 2,
        92,
        'Cada jugador puede elegir, comparar estadísticas y probar libremente su arma favorita antes del combate',
        { fontSize: '11.5px', color: '#cbd5e1' }
      )
      .setOrigin(0.5);
    this.uiLayer.add(sub);

    const buildPlayerStation = (
      player: 'P1' | 'P2',
      panelX: number,
      accent: number,
      accentHex: string,
      title: string,
      selectedId: StickmanWeaponId,
      keyHint: string
    ) => {
      const panelW = 478;
      const panelH = 468;
      const panelY = 342;

      // Main Station Capsule
      const bg = this.add
        .rectangle(panelX + panelW / 2, panelY, panelW, panelH, 0x070d20, 0.92)
        .setStrokeStyle(2, accent, 0.92);
      this.uiLayer.add(bg);

      // Station Header
      const hdrTxt = this.add.text(panelX + 16, 120, title, {
        fontSize: '12.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: accentHex,
      });
      this.uiLayer.add(hdrTxt);

      // Quick Randomize & Test Buttons
      const makeMiniBtn = (bx: number, label: string, fill: number, border: number, cb: () => void) => {
        const b = this.add
          .rectangle(bx, 127, 88, 24, fill, 0.95)
          .setStrokeStyle(1.2, border)
          .setInteractive({ useHandCursor: true });
        const t = this.add
          .text(bx, 127, label, { fontSize: '10px', fontStyle: 'bold', fontFamily: 'monospace', color: '#ffffff' })
          .setOrigin(0.5);
        b.on('pointerdown', cb);
        this.uiLayer.add([b, t]);
      };

      makeMiniBtn(panelX + panelW - 150, '🎲 Aleatoria', 0x1e293b, 0x64748b, () =>
        this.pickRandomWeapon(player)
      );
      makeMiniBtn(panelX + panelW - 54, '⚡ Probar', 0x7c2d12, 0xf97316, () =>
        this.triggerArmoryTest(player)
      );

      // Interactive Pedestal Box (Left upper quadrant)
      const pedX = panelX + 94;
      const pedY = 210;
      const pedBox = this.add
        .rectangle(pedX, pedY, 158, 138, 0x040814, 0.95)
        .setStrokeStyle(1.5, accent, 0.55)
        .setInteractive({ useHandCursor: true });
      const pedHint = this.add
        .text(pedX, pedY + 59, 'Clic para probar golpe', { fontSize: '9px', color: '#cbd5e1' })
        .setOrigin(0.5);
      pedBox.on('pointerdown', () => this.triggerArmoryTest(player));
      this.uiLayer.add([pedBox, pedHint]);

      // Unique Achievement Icon Crest mounted inside P1 Weapon Panel Pedestal
      const equippedEmblem = player === 'P1' ? getEquippedArmoryIconDef() : null;
      if (player === 'P1') {
        const embX = pedX - 50;
        const embY = 166;
        const embBg = this.add
          .rectangle(embX, embY, 44, 42, 0x0b1326, 0.94)
          .setStrokeStyle(1.3, equippedEmblem ? equippedEmblem.accentColor : 0x334155)
          .setInteractive({ useHandCursor: true });
        this.uiLayer.add(embBg);
        if (equippedEmblem) {
          const embG = this.add.graphics();
          drawAchievementUniqueIcon(embG, equippedEmblem.iconId, embX, embY - 4, 0.52, false);
          const embLbl = this.add
            .text(embX, embY + 15, 'EMBLEMA', {
              fontSize: '6.8px',
              fontStyle: 'bold',
              fontFamily: 'monospace',
              color: '#fde047',
            })
            .setOrigin(0.5);
          this.uiLayer.add([embG, embLbl]);
        } else {
          const embLockTxt = this.add
            .text(embX, embY, '🏆\nLOGROS', {
              fontSize: '7.5px',
              fontStyle: 'bold',
              fontFamily: 'monospace',
              color: '#94a3b8',
              align: 'center',
            })
            .setOrigin(0.5);
          this.uiLayer.add(embLockTxt);
        }
        embBg.on('pointerdown', () => {
          SoundSystem.getInstance().playButtonClick();
          this.activeTab = 'ACHIEVEMENTS';
          this.rebuildSelectorUI();
        });
      }

      // Selected Weapon Stats & Upgrade Progression (Right upper quadrant)
      const baseW: StickmanWeaponDef = STICKMAN_WEAPONS[selectedId];
      const wLv = getWeaponLevel(selectedId);
      const w: StickmanWeaponDef = getUpgradedWeaponDef(selectedId, wLv);
      const upgCost = getWeaponUpgradeCost(selectedId);
      const canAfford = upgCost !== null && STICKMAN_PROGRESSION.coins >= upgCost;
      const infoX = panelX + 184;

      const titleIconG = this.add.graphics();
      this.drawWeaponCardIcon(titleIconG, selectedId, infoX + 13, 155, w.accentColor, 0.34);

      const wTitle = this.add.text(infoX + 30, 145, `${w.name.toUpperCase()}`, {
        fontSize: '14px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#ffffff',
      });
      const wLvPill = this.add
        .text(infoX + 278, 143, `NV.${wLv}/${STICKMAN_MAX_WEAPON_LEVEL}`, {
          fontSize: '10.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: wLv >= STICKMAN_MAX_WEAPON_LEVEL ? '#4ade80' : '#fde047',
        })
        .setOrigin(1, 0);
      this.uiLayer.add([titleIconG, wTitle, wLvPill]);

      for (let p = 0; p < STICKMAN_MAX_WEAPON_LEVEL; p++) {
        const pip = this.add
          .rectangle(
            infoX + 238 + p * 9,
            160,
            6,
            5,
            p < wLv ? (wLv >= STICKMAN_MAX_WEAPON_LEVEL ? 0x4ade80 : 0xfbbf24) : 0x1e293b
          )
          .setStrokeStyle(0.8, p < wLv ? 0xfef08a : 0x475569);
        this.uiLayer.add(pip);
      }

      const wBadge = this.add
        .text(infoX, 166, `${w.badge} • ${w.heavy ? 'PESADA' : 'ÁGIL'}`, {
          fontSize: '9.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: accentHex,
        });
      const wDesc = this.add.text(infoX, 181, w.description, {
        fontSize: '9.5px',
        color: '#cbd5e1',
        wordWrap: { width: 276 },
      });
      this.uiLayer.add([wBadge, wDesc]);

      const statRows: {
        label: string;
        baseRatio: number;
        totalRatio: number;
        val: string;
        bonusStr: string;
        col: number;
      }[] = [
        {
          label: 'DAÑO',
          baseRatio: Math.min(1, baseW.damage / 42),
          totalRatio: Math.min(1, w.damage / 42),
          val: `${w.damage}`,
          bonusStr: w.damage > baseW.damage ? `+${w.damage - baseW.damage}` : '',
          col: 0xf43f5e,
        },
        {
          label: 'EMPUJE',
          baseRatio: Math.min(1, baseW.knockback / 920),
          totalRatio: Math.min(1, w.knockback / 920),
          val: `${Math.round(w.knockback / 10)}`,
          bonusStr: w.knockback > baseW.knockback ? `+${Math.round((w.knockback - baseW.knockback) / 10)}` : '',
          col: 0xf59e0b,
        },
        {
          label: 'ALCANCE',
          baseRatio: Math.min(1, baseW.reach / 145),
          totalRatio: Math.min(1, w.reach / 145),
          val: `${w.reach}`,
          bonusStr: w.reach > baseW.reach ? `+${w.reach - baseW.reach}` : '',
          col: 0x38bdf8,
        },
        {
          label: 'VELOCIDAD',
          baseRatio: Math.min(1, baseW.swingSpeed / 1.75),
          totalRatio: Math.min(1, w.swingSpeed / 1.75),
          val: `${w.swingSpeed.toFixed(2)}x`,
          bonusStr: w.swingSpeed > baseW.swingSpeed ? `+${(w.swingSpeed - baseW.swingSpeed).toFixed(2)}` : '',
          col: 0x22c55e,
        },
      ];

      statRows.forEach((st, i) => {
        const sy = 205 + i * 16;
        const lbl = this.add.text(infoX, sy, st.label, {
          fontSize: '9px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#94a3b8',
        });
        const barBg = this.add.rectangle(infoX + 70, sy + 5, 134, 6, 0x1e293b).setOrigin(0, 0.5);
        const barBase = this.add
          .rectangle(infoX + 70, sy + 5, Math.max(8, 134 * st.baseRatio), 6, st.col)
          .setOrigin(0, 0.5);
        if (st.totalRatio > st.baseRatio) {
          const barBoost = this.add
            .rectangle(
              infoX + 70 + 134 * st.baseRatio,
              sy + 5,
              Math.max(3, 134 * (st.totalRatio - st.baseRatio)),
              6,
              0x4ade80
            )
            .setOrigin(0, 0.5);
          this.uiLayer.add(barBoost);
        }
        const valStr = st.bonusStr ? `${st.val} (${st.bonusStr})` : st.val;
        const valTxt = this.add
          .text(infoX + 278, sy, valStr, {
            fontSize: '8.8px',
            fontStyle: 'bold',
            fontFamily: 'monospace',
            color: st.bonusStr ? '#4ade80' : '#f8fafc',
          })
          .setOrigin(1, 0);
        this.uiLayer.add([lbl, barBg, barBase, valTxt]);
      });

      const specBox = this.add
        .rectangle(infoX + 139, 281, 278, 25, 0x0f172a, 0.96)
        .setStrokeStyle(1, w.accentColor, 0.7);
      const specTxt = this.add
        .text(
          infoX + 7,
          273,
          `★ ${w.specialName} (${(w.specialCooldownMs / 1000).toFixed(1)}s): ${w.specialDesc}`,
          { fontSize: '8.3px', color: '#fde68a', wordWrap: { width: 266 } }
        );
      this.uiLayer.add([specBox, specTxt]);

      // Prominent Dedicated Upgrade Slot ("CASILLA DE MEJORA CON MONEDAS")
      const nextLv = Math.min(STICKMAN_MAX_WEAPON_LEVEL, wLv + 1);
      const nextW = getUpgradedWeaponDef(selectedId, nextLv);
      const dmgGain = nextW.damage - w.damage;
      const empGain = Math.round((nextW.knockback - w.knockback) / 10);

      const upgSlotBg = this.add
        .rectangle(
          panelX + panelW / 2,
          323,
          454,
          44,
          upgCost === null ? 0x052e23 : canAfford ? 0x261704 : 0x0f172a,
          0.98
        )
        .setStrokeStyle(1.8, upgCost === null ? 0x34d399 : canAfford ? 0xfbbf24 : 0x475569);

      const upgHeaderStr =
        upgCost === null
          ? `★ CASILLA DE MEJORA • NIVEL MÁXIMO (NV.${STICKMAN_MAX_WEAPON_LEVEL})`
          : `⚙ CASILLA DE MEJORA • NV.${wLv} → NV.${nextLv}`;
      const upgHeader = this.add.text(panelX + 24, 307, upgHeaderStr, {
        fontSize: '9.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: upgCost === null ? '#6ee7b7' : canAfford ? '#fde047' : '#cbd5e1',
      });

      const upgDetailStr =
        upgCost === null
          ? `Potencia desbloqueada al 100%  |  🪙 ${STICKMAN_PROGRESSION.coins}`
          : `Bono: +${dmgGain} Daño, +${empGain} Empuje  |  Saldo: 🪙 ${STICKMAN_PROGRESSION.coins}`;
      const upgDetail = this.add.text(panelX + 24, 323, upgDetailStr, {
        fontSize: '9px',
        fontFamily: 'monospace',
        color: upgCost === null ? '#a7f3d0' : canAfford ? '#fef3c7' : '#94a3b8',
      });

      const upgFill = upgCost === null ? 0x059669 : canAfford ? 0xd97706 : 0x1e293b;
      const upgBorder = upgCost === null ? 0x6ee7b7 : canAfford ? 0xfef08a : 0x475569;
      const upgLabel =
        upgCost === null
          ? '★ NV. MÁXIMO'
          : canAfford
          ? `⬆ MEJORAR (🪙 ${upgCost})`
          : `FALTAN 🪙 ${upgCost - STICKMAN_PROGRESSION.coins}`;
      const upgBtn = this.add
        .rectangle(panelX + 378, 323, 152, 30, upgFill, 0.98)
        .setStrokeStyle(1.5, upgBorder)
        .setInteractive({ useHandCursor: upgCost !== null });
      const upgTxt = this.add
        .text(panelX + 378, 323, upgLabel, {
          fontSize: '9.5px',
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
          this.spawnArmoryBurst(pedX, pedY, 0xfbbf24, 24);
          this.triggerArmoryTest(player);
          this.rebuildSelectorUI();
        } else {
          SoundSystem.getInstance().playIncorrectClick();
        }
      });
      this.uiLayer.add([upgSlotBg, upgHeader, upgDetail, upgBtn, upgTxt]);

      // 9 Interactive Weapon Cards (3x3 grid) with High-Detail Neon Icons & Level Tags
      STICKMAN_WEAPON_LIST.forEach((cardBase, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const cw = 146;
        const ch = 53;
        const cx = panelX + 88 + col * 151;
        const cy = 380 + row * 59;
        const isSel = selectedId === cardBase.id;
        const cardLv = getWeaponLevel(cardBase.id);
        const cardW = getUpgradedWeaponDef(cardBase.id, cardLv);
        const cardCost = getWeaponUpgradeCost(cardBase.id);
        const cardReady = cardCost !== null && STICKMAN_PROGRESSION.coins >= cardCost;

        const cardG = this.add.graphics();
        drawNeonWeaponCardFrame(cardG, cx, cy, cw, ch, isSel, accent, 9);

        const cHit = this.add
          .rectangle(cx, cy, cw, ch, 0x000000, 0.001)
          .setInteractive({ useHandCursor: true });

        const iconG = this.add.graphics();
        this.drawWeaponCardIcon(iconG, cardW.id, cx - 45, cy, cardW.accentColor, 0.43);

        const cName = this.add.text(cx - 18, cy - 19, cardW.shortName.toUpperCase(), {
          fontSize: '10px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: isSel ? '#ffffff' : '#e2e8f0',
        });
        const badgeColor =
          cardW.id === 'axe' || cardW.id === 'katana' || cardW.id === 'twin_blades'
            ? '#fb7185'
            : cardW.id === 'energy_shield'
            ? '#34d399'
            : cardLv >= STICKMAN_MAX_WEAPON_LEVEL
            ? '#fde047'
            : '#38bdf8';
        const cLv = this.add.text(
          cx - 18,
          cy - 5,
          cardLv >= STICKMAN_MAX_WEAPON_LEVEL
            ? '★ NV.MÁX'
            : `NV.${cardLv} • ${cardW.badge}`,
          {
            fontSize: '7.5px',
            fontStyle: 'bold',
            color: badgeColor,
          }
        );
        const cStats = this.add.text(cx - 18, cy + 8, `DMG ${cardW.damage} • EMP ${Math.round(cardW.knockback / 10)}`, {
          fontSize: '8px',
          fontFamily: 'monospace',
          color: isSel ? '#f8fafc' : '#cbd5e1',
        });

        if (cardReady) {
          const upgMarkBg = this.add
            .rectangle(cx + cw / 2 - 11, cy - ch / 2 + 10, 16, 13, 0xd97706, 0.96)
            .setStrokeStyle(1, 0xfef08a);
          const upgMarkTxt = this.add
            .text(cx + cw / 2 - 11, cy - ch / 2 + 10, '⬆', {
              fontSize: '8.5px',
              fontStyle: 'bold',
              color: '#ffffff',
            })
            .setOrigin(0.5);
          this.uiLayer.add([upgMarkBg, upgMarkTxt]);
        }

        if (isSel && equippedEmblem) {
          const cardEmbG = this.add.graphics();
          drawAchievementUniqueIcon(
            cardEmbG,
            equippedEmblem.iconId,
            cx + cw / 2 - 15,
            cy + ch / 2 - 14,
            0.32,
            false
          );
          this.uiLayer.add(cardEmbG);
        }

        cHit.on('pointerover', () => {
          if (!isSel) {
            cardG.clear();
            drawNeonWeaponCardFrame(cardG, cx, cy, cw, ch, false, cardW.accentColor, 9);
            cardG.lineStyle(2, cardW.accentColor, 0.85);
            cardG.strokeRoundedRect(cx - cw * 0.5, cy - ch * 0.5, cw, ch, 9);
          }
        });
        cHit.on('pointerout', () => {
          if (!isSel) {
            cardG.clear();
            drawNeonWeaponCardFrame(cardG, cx, cy, cw, ch, false, accent, 9);
          }
        });
        cHit.on('pointerdown', () => {
          if (player === 'P1') {
            STICKMAN_SESSION_SETTINGS.p1Weapon = cardW.id;
          } else {
            STICKMAN_SESSION_SETTINGS.p2Weapon = cardW.id;
          }
          this.triggerArmoryTest(player);
          this.rebuildSelectorUI();
        });

        this.uiLayer.add([cardG, cHit, iconG, cName, cLv, cStats]);
      });

      // Keyboard quick-cycle hint
      const hintTxt = this.add
        .text(panelX + panelW / 2, 558, keyHint, {
          fontSize: '10px',
          fontFamily: 'monospace',
          color: '#94a3b8',
        })
        .setOrigin(0.5);
      this.uiLayer.add(hintTxt);
    };

    buildPlayerStation(
      'P1',
      36,
      colors.p1Color,
      colors.p1Hex,
      `JUGADOR 1 • ${colors.p1Tag}`,
      s.p1Weapon,
      'Teclado P1: [A / D] Elegir arma  •  [F] Probar golpe'
    );

    const p2Label =
      s.mode === 'SURVIVAL'
        ? 'OLEADAS IA (Arma inicial)'
        : s.mode === 'VERSUS_2P'
        ? `JUGADOR 2 • ${colors.p2Tag}`
        : `RIVAL IA • ${colors.p2Tag}`;

    buildPlayerStation(
      'P2',
      586,
      colors.p2Color,
      colors.p2Hex,
      p2Label,
      s.p2Weapon,
      'Teclado P2: [← / →] Elegir arma  •  [ENTER] Probar golpe'
    );

    // Center Swap & Mirror Action Buttons (x = 550)
    const makeCenterAction = (y: number, label: string, subLabel: string, cb: () => void) => {
      const b = this.add
        .rectangle(width / 2, y, 56, 56, 0x0f172a, 0.96)
        .setStrokeStyle(1.5, 0x38bdf8)
        .setInteractive({ useHandCursor: true });
      const t = this.add
        .text(width / 2, y - 7, label, { fontSize: '18px', fontStyle: 'bold', color: '#38bdf8' })
        .setOrigin(0.5);
      const st = this.add
        .text(width / 2, y + 14, subLabel, { fontSize: '8.5px', fontStyle: 'bold', color: '#cbd5e1' })
        .setOrigin(0.5);
      b.on('pointerover', () => b.setFillStyle(0x1e293b));
      b.on('pointerout', () => b.setFillStyle(0x0f172a));
      b.on('pointerdown', cb);
      this.uiLayer.add([b, t, st]);
    };

    // Center Unique Achievements Emblem Shortcut Button (x = 550, y = 236)
    const equippedCenter = getEquippedArmoryIconDef();
    const achCenterBg = this.add
      .rectangle(width / 2, 236, 56, 56, 0x0f172a, 0.96)
      .setStrokeStyle(1.6, equippedCenter ? equippedCenter.accentColor : 0xfbbf24)
      .setInteractive({ useHandCursor: true });
    this.uiLayer.add(achCenterBg);
    if (equippedCenter) {
      const achCenterG = this.add.graphics();
      drawAchievementUniqueIcon(achCenterG, equippedCenter.iconId, width / 2, 229, 0.56, false);
      const achCenterLbl = this.add
        .text(width / 2, 254, 'ICONOS', { fontSize: '7.5px', fontStyle: 'bold', color: '#fde047' })
        .setOrigin(0.5);
      this.uiLayer.add([achCenterG, achCenterLbl]);
    } else {
      const achCenterTrophy = this.add
        .text(width / 2, 228, '🏆', { fontSize: '18px' })
        .setOrigin(0.5);
      const achCenterLbl = this.add
        .text(width / 2, 250, 'LOGROS', { fontSize: '8px', fontStyle: 'bold', color: '#fde047' })
        .setOrigin(0.5);
      this.uiLayer.add([achCenterTrophy, achCenterLbl]);
    }
    achCenterBg.on('pointerover', () => achCenterBg.setFillStyle(0x1e293b));
    achCenterBg.on('pointerout', () => achCenterBg.setFillStyle(0x0f172a));
    achCenterBg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.activeTab = 'ACHIEVEMENTS';
      this.rebuildSelectorUI();
    });

    makeCenterAction(310, '⇆', 'CAMBIAR', () => {
      SoundSystem.getInstance().playButtonClick();
      const tmp = s.p1Weapon;
      s.p1Weapon = s.p2Weapon;
      s.p2Weapon = tmp;
      this.p1TestSwingTimer = 0.42;
      this.p2TestSwingTimer = 0.42;
      this.rebuildSelectorUI();
    });

    // Center Neon Crossed-Katanas ESPEJO button matching reference UI
    const espG = this.add.graphics();
    drawNeonWeaponCardFrame(espG, width / 2, 382, 56, 56, true, 0x22d3ee, 8);
    drawWeaponShape(espG, 'katana', width / 2 - 12, 382 + 4, width / 2 + 12, 382 - 18, 0x38bdf8, 1, 0.42);
    drawWeaponShape(espG, 'katana', width / 2 + 12, 382 + 4, width / 2 - 12, 382 - 18, 0x38bdf8, 1, 0.42);
    const espHit = this.add
      .rectangle(width / 2, 382, 56, 56, 0x000000, 0.001)
      .setInteractive({ useHandCursor: true });
    const espLbl = this.add
      .text(width / 2, 398, 'ESPEJO', { fontSize: '8.5px', fontStyle: 'bold', color: '#e0f2fe' })
      .setOrigin(0.5);
    espHit.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      s.p2Weapon = s.p1Weapon;
      this.p2TestSwingTimer = 0.42;
      this.rebuildSelectorUI();
    });
    this.uiLayer.add([espG, espHit, espLbl]);

    // Bottom Action Bar
    const backSetup = this.add
      .rectangle(160, 616, 210, 40, 0x1e293b, 0.95)
      .setStrokeStyle(1.5, 0x475569)
      .setInteractive({ useHandCursor: true });
    const backSetupTxt = this.add
      .text(160, 616, '← CONFIGURAR DUELO', {
        fontSize: '11.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#e2e8f0',
      })
      .setOrigin(0.5);
    backSetup.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.activeTab = 'SETUP';
      this.rebuildSelectorUI();
    });

    const startBtn = this.add.container(width / 2, 616);
    const startBg = this.add
      .rectangle(0, 0, 360, 46, 0xea580c, 1)
      .setStrokeStyle(2, 0xfdba74)
      .setInteractive({ useHandCursor: true });
    const startTxt = this.add
      .text(0, 0, 'INICIAR DUELO CON ESTAS ARMAS ▶', {
        fontSize: '14.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    startBtn.add([startBg, startTxt]);
    startBg.on('pointerover', () => {
      startBg.setFillStyle(0xf97316);
      startBtn.setScale(1.03);
    });
    startBg.on('pointerout', () => {
      startBg.setFillStyle(0xea580c);
      startBtn.setScale(1);
    });
    startBg.on('pointerdown', () => {
      SoundSystem.getInstance().playStickSpecial();
      TutorialModeManager.startGameOrTutorial(this, {
        gameId: 'stickman_duelist',
        targetScene: 'StickmanDuelistScene',
        backScene: 'StickmanDuelistWelcomeScene',
      });
    });

    const contrastBtn = this.add
      .rectangle(width - 160, 616, 210, 40, 0x065f46, 0.95)
      .setStrokeStyle(1.5, 0x34d399)
      .setInteractive({ useHandCursor: true });
    const contrastTxt = this.add
      .text(width - 160, 616, '⚙ CONTRASTE DICÓPTICO', {
        fontSize: '11px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#ecfdf5',
      })
      .setOrigin(0.5);
    contrastBtn.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      window.dispatchEvent(new CustomEvent('open-clinical-settings'));
    });

    this.uiLayer.add([backSetup, backSetupTxt, startBtn, contrastBtn, contrastTxt]);
  }

  private buildAchievementsView(): void {
    const { width } = this.scale;
    const equippedIcon = getEquippedArmoryIconDef();
    const unlockedCount = STICKMAN_PROGRESSION.unlockedAchievements.length;

    // Top Summary Strip
    const sumBg = this.add
      .rectangle(width / 2, 114, 1028, 44, 0x070d20, 0.94)
      .setStrokeStyle(1.5, 0xfbbf24, 0.7);
    const sumStats = this.add
      .text(
        60,
        114,
        `🏆 LOGROS: ${unlockedCount}/${STICKMAN_ACHIEVEMENTS.length}   •   ⚡ MEJOR COMBO: x${STICKMAN_PROGRESSION.bestCombo}   •   ⚔ VICTORIAS: ${STICKMAN_PROGRESSION.totalWins}`,
        {
          fontSize: '12px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#fde047',
        }
      )
      .setOrigin(0, 0.5);

    const equipStatusStr = equippedIcon
      ? `EMBLEMA ACTIVO: ${equippedIcon.iconName.toUpperCase()}`
      : 'EMBLEMA ACTIVO: NINGUNO';
    const equipStatusTxt = this.add
      .text(1042, 114, equipStatusStr, {
        fontSize: '11px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: equippedIcon ? '#6ee7b7' : '#94a3b8',
      })
      .setOrigin(1, 0.5);
    this.uiLayer.add([sumBg, sumStats, equipStatusTxt]);

    // 3x2 Achievement Cards Grid
    STICKMAN_ACHIEVEMENTS.forEach((ach, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const cw = 326;
      const ch = 194;
      const cx = 196 + col * 354;
      const cy = 250 + row * 210;

      const unlocked = isAchievementUnlocked(ach.id);
      const progress = getAchievementProgress(ach);
      const ratio = Math.min(1, progress / ach.target);
      const isEquipped = equippedIcon?.id === ach.id;

      const cardFill = isEquipped ? 0x062c22 : unlocked ? 0x0b1630 : 0x070c1a;
      const cardStroke = isEquipped ? 0x34d399 : unlocked ? ach.accentColor : 0x334155;
      const cardBg = this.add
        .rectangle(cx, cy, cw, ch, cardFill, 0.96)
        .setStrokeStyle(isEquipped ? 2.4 : 1.5, cardStroke);

      // Medallion Frame + Unique Achievement Vector Icon
      const medX = cx - 108;
      const medY = cy - 22;
      const medBg = this.add
        .rectangle(medX, medY, 76, 76, 0x040814, 0.96)
        .setStrokeStyle(1.6, unlocked ? ach.accentColor : 0x334155);
      const iconG = this.add.graphics();
      drawAchievementUniqueIcon(iconG, ach.iconId, medX, medY, 1.15, !unlocked);

      const rx = cx - 58;
      const catTag = this.add.text(
        rx,
        cy - 80,
        ach.category === 'COMBO' ? '⚡ COMBO' : '👑 VICTORIA',
        {
          fontSize: '9px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: ach.category === 'COMBO' ? '#38bdf8' : '#fbbf24',
        }
      );
      const rewardTag = this.add
        .text(cx + cw / 2 - 14, cy - 80, `+${ach.rewardCoins} 🪙`, {
          fontSize: '9.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: unlocked ? '#4ade80' : '#fde047',
        })
        .setOrigin(1, 0);

      const titleTxt = this.add.text(rx, cy - 62, ach.title.toUpperCase(), {
        fontSize: '13px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: unlocked ? '#ffffff' : '#94a3b8',
      });
      const descTxt = this.add.text(rx, cy - 42, ach.description, {
        fontSize: '9.5px',
        color: unlocked ? '#cbd5e1' : '#64748b',
        wordWrap: { width: 204 },
      });
      const iconNameTxt = this.add.text(rx, cy + 4, `🎨 Icono: ${ach.iconName}`, {
        fontSize: '9.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: unlocked ? ach.accentHex : '#64748b',
      });

      // Progress Bar
      const barY = cy + 31;
      const barBg = this.add.rectangle(rx, barY, 152, 8, 0x1e293b).setOrigin(0, 0.5);
      const barFill = this.add
        .rectangle(
          rx,
          barY,
          Math.max(ratio > 0 ? 6 : 0, 152 * ratio),
          8,
          unlocked ? 0x22c55e : ach.accentColor
        )
        .setOrigin(0, 0.5);
      const progTxt = this.add
        .text(cx + cw / 2 - 14, barY, `${progress}/${ach.target}`, {
          fontSize: '9.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: unlocked ? '#4ade80' : '#cbd5e1',
        })
        .setOrigin(1, 0.5);

      // Action / Equip Bar at bottom of card
      const btnY = cy + 68;
      const btnFill = !unlocked ? 0x1e293b : isEquipped ? 0x059669 : 0xb45309;
      const btnBorder = !unlocked ? 0x334155 : isEquipped ? 0x6ee7b7 : 0xfef08a;
      const btnLabel = !unlocked
        ? `🔒 BLOQUEADO (${progress}/${ach.target})`
        : isEquipped
        ? '✓ EQUIPADO EN PANEL DE ARMAS'
        : '✨ EQUIPAR ICONO EN PANEL DE ARMAS';
      const actionBtn = this.add
        .rectangle(cx, btnY, 294, 30, btnFill, 0.98)
        .setStrokeStyle(1.4, btnBorder)
        .setInteractive({ useHandCursor: unlocked });
      const actionTxt = this.add
        .text(cx, btnY, btnLabel, {
          fontSize: '10px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: !unlocked ? '#64748b' : '#ffffff',
        })
        .setOrigin(0.5);

      if (unlocked) {
        actionBtn.on('pointerover', () => actionBtn.setFillStyle(isEquipped ? 0x047857 : 0xd97706));
        actionBtn.on('pointerout', () => actionBtn.setFillStyle(btnFill));
        actionBtn.on('pointerdown', () => {
          equipArmoryIcon(isEquipped ? null : ach.iconId);
          SoundSystem.getInstance().playStickUpgrade();
          this.spawnArmoryBurst(medX, medY, ach.accentColor, 20);
          this.rebuildSelectorUI();
        });
      }

      this.uiLayer.add([
        cardBg,
        medBg,
        iconG,
        catTag,
        rewardTag,
        titleTxt,
        descTxt,
        iconNameTxt,
        barBg,
        barFill,
        progTxt,
        actionBtn,
        actionTxt,
      ]);
    });

    // Bottom Navigation Bar
    const backBtn = this.add
      .rectangle(170, 616, 220, 40, 0x1e293b, 0.95)
      .setStrokeStyle(1.5, 0x475569)
      .setInteractive({ useHandCursor: true });
    const backTxt = this.add
      .text(170, 616, '← CONFIGURAR DUELO', {
        fontSize: '11.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#e2e8f0',
      })
      .setOrigin(0.5);
    backBtn.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.activeTab = 'SETUP';
      this.rebuildSelectorUI();
    });

    const armoryBtn = this.add
      .rectangle(width / 2, 616, 310, 44, 0xd97706, 1)
      .setStrokeStyle(2, 0xfef08a)
      .setInteractive({ useHandCursor: true });
    const armoryTxt = this.add
      .text(width / 2, 616, '⚔ VER EMBLEMA EN ARMAS ▶', {
        fontSize: '13px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    armoryBtn.on('pointerover', () => armoryBtn.setFillStyle(0xf59e0b));
    armoryBtn.on('pointerout', () => armoryBtn.setFillStyle(0xd97706));
    armoryBtn.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.activeTab = 'ARMORY';
      this.rebuildSelectorUI();
    });

    const playBtn = this.add
      .rectangle(width - 170, 616, 220, 40, 0xea580c, 0.96)
      .setStrokeStyle(1.5, 0xfdba74)
      .setInteractive({ useHandCursor: true });
    const playTxt = this.add
      .text(width - 170, 616, 'INICIAR DUELO ▶', {
        fontSize: '12px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    playBtn.on('pointerdown', () => {
      SoundSystem.getInstance().playStickSpecial();
      TutorialModeManager.startGameOrTutorial(this, {
        gameId: 'stickman_duelist',
        targetScene: 'StickmanDuelistScene',
        backScene: 'StickmanDuelistWelcomeScene',
      });
    });

    this.uiLayer.add([backBtn, backTxt, armoryBtn, armoryTxt, playBtn, playTxt]);
  }

  private buildSetupView(): void {
    const { width } = this.scale;
    const s = STICKMAN_SESSION_SETTINGS;
    const colors = this.getDichopticColors();

    // ==================== ROW 1: MODE & DIFFICULTY ====================
    const modeTitle = this.add.text(58, 94, '1. MODO DE JUEGO', {
      fontSize: '11.5px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#94a3b8',
    });
    this.uiLayer.add(modeTitle);

    const modes: { id: StickmanMode; label: string; sub: string }[] = [
      { id: 'VERSUS_AI', label: '1P vs IA', sub: 'Al mejor de 3' },
      { id: 'VERSUS_2P', label: '2P LOCAL', sub: 'Mismo teclado' },
      { id: 'SURVIVAL', label: 'SUPERVIVENCIA', sub: 'Oleadas infinitas' },
    ];

    modes.forEach((m, idx) => {
      const mx = 148 + idx * 172;
      const my = 132;
      const active = s.mode === m.id;
      const bg = this.add
        .rectangle(mx, my, 162, 46, active ? 0xea580c : 0x0f172a, active ? 1 : 0.92)
        .setStrokeStyle(1.5, active ? 0xfdba74 : 0x334155)
        .setInteractive({ useHandCursor: true });

      const lbl = this.add
        .text(mx, my - 7, m.label, {
          fontSize: '12px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#ffffff',
        })
        .setOrigin(0.5);

      const sub = this.add
        .text(mx, my + 10, m.sub, {
          fontSize: '10px',
          color: active ? '#ffedd5' : '#94a3b8',
        })
        .setOrigin(0.5);

      bg.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        s.mode = m.id;
        this.rebuildSelectorUI();
      });

      this.uiLayer.add([bg, lbl, sub]);
    });

    // Difficulty Selector (Right side of Row 1)
    const diffLabel = s.mode === 'VERSUS_2P' ? 'DIFICULTAD IA (N/A en 2P)' : '2. DIFICULTAD IA';
    const diffTitle = this.add.text(605, 94, diffLabel, {
      fontSize: '11.5px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#94a3b8',
    });
    this.uiLayer.add(diffTitle);

    const diffs: { id: StickmanDifficulty; label: string }[] = [
      { id: 'FACIL', label: 'FÁCIL' },
      { id: 'NORMAL', label: 'NORMAL' },
      { id: 'MAESTRO', label: 'MAESTRO' },
    ];

    diffs.forEach((d, idx) => {
      const dx = 678 + idx * 140;
      const dy = 132;
      const disabled = s.mode === 'VERSUS_2P';
      const active = !disabled && s.difficulty === d.id;
      const bg = this.add
        .rectangle(
          dx,
          dy,
          130,
          46,
          active ? 0x0284c7 : 0x0f172a,
          disabled ? 0.35 : active ? 1 : 0.92
        )
        .setStrokeStyle(1.5, active ? 0x7dd3fc : 0x334155);

      if (!disabled) {
        bg.setInteractive({ useHandCursor: true });
        bg.on('pointerdown', () => {
          SoundSystem.getInstance().playButtonClick();
          s.difficulty = d.id;
          this.rebuildSelectorUI();
        });
      }

      const txt = this.add
        .text(dx, dy, d.label, {
          fontSize: '12px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: disabled ? '#64748b' : '#ffffff',
        })
        .setOrigin(0.5);

      this.uiLayer.add([bg, txt]);
    });

    // ==================== ROW 2: WEAPON SELECTION ====================
    this.uiLayer.add(
      this.add.text(58, 174, `3. ARMA JUGADOR 1 • ${colors.p1Tag}`, {
        fontSize: '11.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: colors.p1Hex,
      })
    );

    const p2Header =
      s.mode === 'SURVIVAL'
        ? '4. ARMA INICIAL RIVALES (Varía por oleada)'
        : s.mode === 'VERSUS_2P'
        ? `4. ARMA JUGADOR 2 • ${colors.p2Tag}`
        : `4. ARMA DE LA IA • ${colors.p2Tag}`;

    this.uiLayer.add(
      this.add.text(578, 174, p2Header, {
        fontSize: '11.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: colors.p2Hex,
      })
    );

    // Quick Open Armory Button
    const openArmoryBtn = this.add
      .rectangle(512, 180, 126, 22, 0x7c2d12, 0.96)
      .setStrokeStyle(1, 0xfb923c)
      .setInteractive({ useHandCursor: true });
    const openArmoryTxt = this.add
      .text(512, 180, '⚔ PROBAR ARMAS', {
        fontSize: '9.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#ffedd5',
      })
      .setOrigin(0.5);
    openArmoryBtn.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.activeTab = 'ARMORY';
      this.rebuildSelectorUI();
    });
    this.uiLayer.add([openArmoryBtn, openArmoryTxt]);

    // 9 Weapon Cards (3x3 grid) with High-Detail Neon Weapon Icons & Upgrade Levels for P1 & P2
    STICKMAN_WEAPON_LIST.forEach((baseW, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const wLv = getWeaponLevel(baseW.id);
      const w = getUpgradedWeaponDef(baseW.id, wLv);

      // P1 Card
      const p1x = 136 + col * 160;
      const p1y = 208 + row * 47;
      const p1Active = s.p1Weapon === w.id;
      const p1CardG = this.add.graphics();
      drawNeonWeaponCardFrame(p1CardG, p1x, p1y, 152, 42, p1Active, colors.p1Color, 8);
      const p1Hit = this.add
        .rectangle(p1x, p1y, 152, 42, 0x000000, 0.001)
        .setInteractive({ useHandCursor: true });

      const p1Icon = this.add.graphics();
      this.drawWeaponCardIcon(p1Icon, w.id, p1x - 48, p1y, w.accentColor, 0.39);

      const p1Name = this.add.text(p1x - 22, p1y - 14, w.shortName.toUpperCase(), {
        fontSize: '10.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: p1Active ? '#ffffff' : '#e2e8f0',
      });

      const p1Badge = this.add.text(
        p1x - 22,
        p1y + 2,
        wLv >= STICKMAN_MAX_WEAPON_LEVEL ? `★MÁX • DMG ${w.damage}` : `NV.${wLv} • DMG ${w.damage}`,
        {
          fontSize: '8.5px',
          color: wLv > 1 ? '#fde047' : p1Active ? '#fed7aa' : '#94a3b8',
        }
      );

      p1Hit.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        s.p1Weapon = w.id;
        this.rebuildSelectorUI();
      });

      this.uiLayer.add([p1CardG, p1Hit, p1Icon, p1Name, p1Badge]);

      // P2 Card
      const p2x = 656 + col * 160;
      const p2y = 208 + row * 47;
      const p2Active = s.p2Weapon === w.id;
      const p2CardG = this.add.graphics();
      drawNeonWeaponCardFrame(p2CardG, p2x, p2y, 152, 42, p2Active, colors.p2Color, 8);
      const p2Hit = this.add
        .rectangle(p2x, p2y, 152, 42, 0x000000, 0.001)
        .setInteractive({ useHandCursor: true });

      const p2Icon = this.add.graphics();
      this.drawWeaponCardIcon(p2Icon, w.id, p2x - 48, p2y, w.accentColor, 0.39);

      const p2Name = this.add.text(p2x - 22, p2y - 14, w.shortName.toUpperCase(), {
        fontSize: '10.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: p2Active ? '#ffffff' : '#e2e8f0',
      });

      const p2Badge = this.add.text(
        p2x - 22,
        p2y + 2,
        s.mode === 'VERSUS_2P'
          ? wLv >= STICKMAN_MAX_WEAPON_LEVEL
            ? `★MÁX • EMP ${Math.round(w.knockback / 10)}`
            : `NV.${wLv} • EMP ${Math.round(w.knockback / 10)}`
          : `EMP ${Math.round(baseW.knockback / 10)}`,
        {
          fontSize: '8.5px',
          color: p2Active ? '#bae6fd' : '#94a3b8',
        }
      );

      p2Hit.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        s.p2Weapon = w.id;
        this.rebuildSelectorUI();
      });

      this.uiLayer.add([p2CardG, p2Hit, p2Icon, p2Name, p2Badge]);
    });

    // Selected P1 Weapon Special Box + Controls Summary
    const w1 = STICKMAN_WEAPONS[s.p1Weapon];
    const w2 = STICKMAN_WEAPONS[s.p2Weapon];
    const infoBar = this.add
      .rectangle(width / 2, 355, 986, 48, 0x0f172a, 0.92)
      .setStrokeStyle(1, 0x334155);
    const infoTxt = this.add
      .text(
        width / 2,
        355,
        `P1 [${w1.name}] → Especial [ESPACIO/E]: ${w1.specialName} (${w1.specialDesc})   |   Rival [${w2.name}] → ${w2.specialName}`,
        {
          fontSize: '11px',
          color: '#e2e8f0',
          wordWrap: { width: 960 },
          align: 'center',
        }
      )
      .setOrigin(0.5);
    this.uiLayer.add([infoBar, infoTxt]);

    // ==================== ROW 3: ARENA SELECTOR ====================
    this.uiLayer.add(
      this.add.text(58, 392, '5. ARENA DE COMBATE', {
        fontSize: '11.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#94a3b8',
      })
    );

    STICKMAN_ARENA_LIST.forEach((arena, idx) => {
      const ax = 177 + idx * 248;
      const ay = 442;
      const active = s.arenaId === arena.id;
      const bg = this.add
        .rectangle(ax, ay, 236, 62, active ? 0x1e293b : 0x0f172a, 0.95)
        .setStrokeStyle(active ? 2.5 : 1, active ? arena.accentColor : 0x334155)
        .setInteractive({ useHandCursor: true });

      const title = this.add
        .text(ax, ay - 12, arena.name.toUpperCase(), {
          fontSize: '12px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: active ? '#f8fafc' : '#cbd5e1',
        })
        .setOrigin(0.5);

      const sub = this.add
        .text(ax, ay + 10, arena.subtitle, {
          fontSize: '9.5px',
          color: '#94a3b8',
          wordWrap: { width: 218 },
          align: 'center',
        })
        .setOrigin(0.5);

      bg.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        s.arenaId = arena.id;
        this.rebuildSelectorUI();
      });

      this.uiLayer.add([bg, title, sub]);
    });

    // ==================== CONTROLS & CLINICAL ROW ====================
    const controlsText =
      s.mode === 'VERSUS_2P'
        ? 'CONTROLES  •  P1: [W/A/S/D] Mover/Saltar + [ESPACIO / F] Golpe + [E] Especial   |   P2: [FLECHAS] Mover/Saltar + [ENTER / K] Golpe + [SHIFT / L] Especial'
        : 'CONTROLES P1: [A/D] Mover • [W] Saltar • [CLIC IZQ / F] Atacar / Usar arma • [ESPACIO / E / CLIC DER] Ataque Especial • [P] Pausa';

    const ctrlBanner = this.add
      .text(width / 2, 492, controlsText, {
        fontSize: '10.6px',
        color: '#fde68a',
        backgroundColor: '#1e293bcc',
        padding: { x: 14, y: 5 },
      })
      .setOrigin(0.5);
    this.uiLayer.add(ctrlBanner);

    const arenaSelected = STICKMAN_ARENAS[s.arenaId];
    const clinicalStatus = this.add
      .text(
        width / 2 - 75,
        526,
        `CANAL DICÓPTICO: Ojo Ambliope (${colors.isLeft ? 'IZQ - Rojo' : 'DER - Cian'}) 100% | Ojo Sano ${GameConfig.clinical.fellowEyeContrast}% | Arena: ${arenaSelected.name}`,
        {
          fontSize: '11px',
          fontFamily: 'monospace',
          color: '#38bdf8',
          backgroundColor: '#0c4a6e66',
          padding: { x: 12, y: 5 },
        }
      )
      .setOrigin(0.5);

    const contrastBtn = this.add
      .rectangle(width / 2 + 375, 526, 130, 28, 0x065f46, 0.95)
      .setStrokeStyle(1, 0x34d399)
      .setInteractive({ useHandCursor: true });
    const contrastTxt = this.add
      .text(width / 2 + 375, 526, '⚙ Contraste', {
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ecfdf5',
      })
      .setOrigin(0.5);
    contrastBtn.on('pointerover', () => contrastBtn.setFillStyle(0x047857));
    contrastBtn.on('pointerout', () => contrastBtn.setFillStyle(0x065f46));
    contrastBtn.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      window.dispatchEvent(new CustomEvent('open-clinical-settings'));
    });

    this.uiLayer.add([clinicalStatus, contrastBtn, contrastTxt]);

    // ==================== START, TUTORIAL TOGGLE & RETURN BUTTONS ====================
    const startBtn = this.add.container(width / 2 - 152, 582);
    const startBg = this.add
      .rectangle(0, 0, 310, 48, 0xea580c, 1)
      .setStrokeStyle(2, 0xfdba74)
      .setInteractive({ useHandCursor: true });
    const startTxt = this.add
      .text(0, 0, 'INICIAR DUELO ▶', {
        fontSize: '17px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    startBtn.add([startBg, startTxt]);

    startBg.on('pointerover', () => {
      startBg.setFillStyle(0xf97316);
      startBtn.setScale(1.04);
    });
    startBg.on('pointerout', () => {
      startBg.setFillStyle(0xea580c);
      startBtn.setScale(1);
    });
    startBg.on('pointerdown', () => {
      SoundSystem.getInstance().playStickSpecial();
      TutorialModeManager.startGameOrTutorial(this, {
        gameId: 'stickman_duelist',
        targetScene: 'StickmanDuelistScene',
        backScene: 'StickmanDuelistWelcomeScene',
      });
    });

    TutorialModeManager.createMenuToggle(this, {
      x: width / 2 + 166,
      y: 582,
      gameId: 'stickman_duelist',
      width: 282,
      height: 44,
      container: this.uiLayer,
    });

    const backBtn = this.add
      .text(width / 2, 632, '◀ Volver al Menú Principal', {
        fontSize: '12.5px',
        color: '#94a3b8',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    backBtn.on('pointerover', () => backBtn.setColor('#f8fafc'));
    backBtn.on('pointerout', () => backBtn.setColor('#94a3b8'));
    backBtn.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.scene.start('WelcomeScene');
    });

    this.uiLayer.add([startBtn, backBtn]);
  }
}
