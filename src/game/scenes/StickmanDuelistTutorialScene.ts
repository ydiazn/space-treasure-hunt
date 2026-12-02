import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SoundSystem } from '../systems/SoundSystem';
import {
  STICKMAN_SESSION_SETTINGS,
  STICKMAN_WEAPON_LIST,
  STICKMAN_WEAPONS,
  StickmanWeaponDef,
  StickmanWeaponId,
} from './stickmanDuelistData';
import {
  ImpactStarburst,
  RenderFighter,
  drawArenaAnimatedDetails,
  drawArenaStaticBackdrop,
  drawImpactStarbursts,
  drawIndustrialPlatform,
  drawNeonWeaponCardFrame,
  drawNinjaHeadMask,
  drawStylizedStickman,
  drawWeaponCardThumbnail,
} from './stickmanDuelistRenderer';

type TutorialStep = 1 | 2 | 3;

interface TutorialSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
  size: number;
  life: number;
  maxLife: number;
}

export class StickmanDuelistTutorialScene extends Phaser.Scene {
  private step: TutorialStep = 1;
  private elapsed: number = 0;

  private bgGraphics!: Phaser.GameObjects.Graphics;
  private animBgGraphics!: Phaser.GameObjects.Graphics;
  private arenaGraphics!: Phaser.GameObjects.Graphics;
  private fighterGraphics!: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private guideGraphics!: Phaser.GameObjects.Graphics;

  private stepLayer!: Phaser.GameObjects.Container;
  private armoryModal?: Phaser.GameObjects.Container;

  // Simulated Player Fighter + Dummy Target
  private player!: RenderFighter & {
    vy: number;
    specialCooldown: number;
    swingCd: number;
  };
  private dummy!: {
    x: number;
    y: number;
    hp: number;
    maxHp: number;
    hitFlash: number;
    vx: number;
    tilt: number;
  };

  private sparks: TutorialSpark[] = [];
  private starbursts: ImpactStarburst[] = [];
  private testedAttack: boolean = false;
  private selectedWeaponId: StickmanWeaponId = 'katana';
  private draftWeaponId: StickmanWeaponId = 'hammer';
  private hasPickedNewDraft: boolean = false;

  private bannerText!: Phaser.GameObjects.Text;
  private hudWeaponText!: Phaser.GameObjects.Text;
  private armasBtnBg!: Phaser.GameObjects.Rectangle;
  private pauseBtnBg!: Phaser.GameObjects.Rectangle;

  private keys!: {
    a: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    w: Phaser.Input.Keyboard.Key;
    f: Phaser.Input.Keyboard.Key;
    e: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    p: Phaser.Input.Keyboard.Key;
  };

  constructor() {
    super({ key: 'StickmanDuelistTutorialScene' });
  }

  init(): void {
    this.step = 1;
    this.elapsed = 0;
    this.sparks = [];
    this.starbursts = [];
    this.testedAttack = false;
    this.selectedWeaponId = STICKMAN_SESSION_SETTINGS.p1Weapon;
    this.draftWeaponId =
      STICKMAN_WEAPON_LIST.find((w) => w.id !== this.selectedWeaponId)?.id ?? 'hammer';
    this.hasPickedNewDraft = false;
  }

  create(): void {
    const { width, height } = this.scale;

    this.bgGraphics = this.add.graphics().setDepth(0);
    drawArenaStaticBackdrop(this.bgGraphics, 'floating_island', width, height);

    this.animBgGraphics = this.add.graphics().setDepth(0.5);
    this.arenaGraphics = this.add.graphics().setDepth(1.5);
    this.fighterGraphics = this.add.graphics().setDepth(3);
    this.fxGraphics = this.add.graphics().setDepth(4);
    this.guideGraphics = this.add.graphics().setDepth(25);

    this.initSimulationActors();
    this.buildStaticUI();
    this.setupInputs();

    this.stepLayer = this.add.container(0, 0).setDepth(16);
    this.renderStepGuide();
  }

  private getColors() {
    const isLeft = GameConfig.clinical.amblyopicEye === 'LEFT';
    const p1Color = isLeft ? 0xf43f5e : 0x06b6d4;
    const p2Color = isLeft ? 0x06b6d4 : 0xf43f5e;
    const fellowAlpha = Math.max(0.3, GameConfig.clinical.fellowEyeContrast / 100);
    return {
      p1Color,
      p2Color,
      p1Hex: isLeft ? '#fb7185' : '#22d3ee',
      fellowAlpha,
    };
  }

  private initSimulationActors(): void {
    const weapon: StickmanWeaponDef = STICKMAN_WEAPONS[this.selectedWeaponId];
    const px = 340;
    const py = 502;
    this.player = {
      id: 'P1',
      x: px,
      y: py,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: true,
      weapon,
      armAngle: -0.35,
      armAngVel: 0,
      swingTimer: 0,
      whirlTimer: 0,
      hitFlashTimer: 0,
      walkPhase: 0,
      tilt: 0,
      headRecoilX: 0,
      headRecoilY: 0,
      handX: px + 26,
      handY: py - 36,
      tipX: px + 26 + weapon.reach,
      tipY: py - 36,
      scarf: Array.from({ length: 6 }, (_, i) => ({ x: px - i * 6, y: py - 48 })),
      arcHistory: [],
      specialCooldown: 0,
      swingCd: 0,
    };

    this.dummy = {
      x: 740,
      y: 502,
      hp: 100,
      maxHp: 100,
      hitFlash: 0,
      vx: 0,
      tilt: 0,
    };
  }

  private buildStaticUI(): void {
    const { width } = this.scale;
    const colors = this.getColors();

    // Top Tutorial Header Bar
    this.add
      .rectangle(width / 2, 34, width - 56, 54, 0x050918, 0.9)
      .setStrokeStyle(2, 0x3b82f6, 0.85)
      .setDepth(10);

    this.add
      .text(48, 22, '📖 TUTORIAL DE ARMAS • STICKMAN DUELIST', {
        fontSize: '15px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#fde047',
      })
      .setDepth(12);

    this.hudWeaponText = this.add
      .text(48, 43, `ARMA EQUIPADA: ${this.player.weapon.name.toUpperCase()}`, {
        fontSize: '11.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: colors.p1Hex,
      })
      .setDepth(12);

    // Top-right Navigation Buttons
    const mkTopBtn = (bx: number, label: string, fill: number, border: number, cb: () => void) => {
      const b = this.add
        .rectangle(bx, 34, 152, 32, fill, 0.96)
        .setStrokeStyle(1.5, border)
        .setInteractive({ useHandCursor: true })
        .setDepth(11);
      this.add
        .text(bx, 34, label, {
          fontSize: '11px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#ffffff',
        })
        .setOrigin(0.5)
        .setDepth(12);
      b.on('pointerdown', cb);
    };

    mkTopBtn(width - 280, '◀ VOLVER AL LOBBY', 0x1e293b, 0x64748b, () => {
      SoundSystem.getInstance().playButtonClick();
      this.scene.start('StickmanDuelistWelcomeScene');
    });
    mkTopBtn(width - 114, 'IR AL DUELO ▶', 0xea580c, 0xfdba74, () => {
      SoundSystem.getInstance().playStickSpecial();
      this.scene.start('StickmanDuelistScene');
    });

    // Simulated Bottom In-Game HUD Bar (identical layout to StickmanDuelistScene)
    const footerBg = this.add.graphics().setDepth(10);
    footerBg.fillStyle(0x060b1e, 0.9);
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

    addKeycap(68, 'A');
    addKeycap(97, 'D');
    this.add.text(118, 636, 'Mover', { fontSize: '11.5px', fontStyle: 'bold', color: '#f1f5f9' }).setOrigin(0, 0.5).setDepth(12);

    addKeycap(194, 'W');
    this.add.text(215, 636, 'Saltar', { fontSize: '11.5px', fontStyle: 'bold', color: '#f1f5f9' }).setOrigin(0, 0.5).setDepth(12);

    addKeycap(310, 'CLIC / F', 68, 0xef233c, '#ffffff', 0x450a0a);
    this.add.text(352, 636, 'Atacar', { fontSize: '11.5px', fontStyle: 'bold', color: '#f1f5f9' }).setOrigin(0, 0.5).setDepth(12);

    addKeycap(468, 'ESPACIO', 76, 0xfbbf24, '#fde047', 0x422006);
    this.add.text(516, 636, 'Especial', { fontSize: '11.5px', fontStyle: 'bold', color: '#fde68a' }).setOrigin(0, 0.5).setDepth(12);

    const makeFooterBtn = (
      x: number,
      label: string,
      fill: number,
      onClick: () => void
    ): Phaser.GameObjects.Rectangle => {
      const btn = this.add
        .rectangle(x, 636, 78, 24, fill, 0.96)
        .setStrokeStyle(1.5, 0x94a3b8)
        .setInteractive({ useHandCursor: true })
        .setDepth(11);
      this.add
        .text(x, 636, label, { fontSize: '9.5px', fontStyle: 'bold', color: '#ffffff' })
        .setOrigin(0.5)
        .setDepth(12);
      btn.on('pointerdown', onClick);
      return btn;
    };

    this.armasBtnBg = makeFooterBtn(width - 362, '⚔ Armas', 0x9a3412, () => {
      this.openSimulatedArmoryModal();
    });
    makeFooterBtn(width - 276, '⚙ Contraste', 0x065f46, () => {
      SoundSystem.getInstance().playButtonClick();
      window.dispatchEvent(new CustomEvent('open-clinical-settings'));
    });
    this.pauseBtnBg = makeFooterBtn(width - 190, '⏸ Pausa', 0x1e293b, () => {
      this.openSimulatedArmoryModal();
    });
    makeFooterBtn(width - 104, '◀ Salir', 0x7f1d1d, () => {
      SoundSystem.getInstance().playButtonClick();
      this.scene.start('StickmanDuelistWelcomeScene');
    });

    this.bannerText = this.add
      .text(width / 2, 238, '', {
        fontSize: '26px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#fde047',
        stroke: '#020617',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(35)
      .setAlpha(0);
  }

  private setupInputs(): void {
    this.input.mouse?.disableContextMenu();
    const kb = this.input.keyboard!;
    kb.addCapture([Phaser.Input.Keyboard.KeyCodes.SPACE]);
    this.keys = {
      a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      f: kb.addKey(Phaser.Input.Keyboard.KeyCodes.F),
      e: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E),
      space: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      p: kb.addKey(Phaser.Input.Keyboard.KeyCodes.P),
    };

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.armoryModal) return;
      if (pointer.y < 72 || pointer.y > 605) return;
      if (this.step === 3) {
        if (pointer.rightButtonDown()) {
          this.performPracticeSpecial();
        } else {
          this.performPracticeSwing();
        }
      }
    });
  }

  private showFloatingBanner(msg: string, color: string = '#fde047'): void {
    this.bannerText.setText(msg).setColor(color).setAlpha(1).setScale(0.85);
    this.tweens.killTweensOf(this.bannerText);
    this.tweens.add({
      targets: this.bannerText,
      scale: 1.05,
      duration: 200,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: this.bannerText,
          alpha: 0,
          delay: 700,
          duration: 320,
        });
      },
    });
  }

  private renderStepGuide(): void {
    this.stepLayer.removeAll(true);
    const { width } = this.scale;

    // Step Pills Row (y = 84)
    const steps: { id: TutorialStep; label: string }[] = [
      { id: 1, label: '1. ABRIR MENÚ DE ARMAS' },
      { id: 2, label: '2. ELEGIR Y EQUIPAR' },
      { id: 3, label: '3. PROBAR EN COMBATE' },
    ];
    steps.forEach((st, idx) => {
      const sx = width / 2 - 260 + idx * 260;
      const active = this.step === st.id;
      const done = this.step > st.id || (st.id === 3 && this.testedAttack);
      const pill = this.add
        .rectangle(sx, 86, 240, 28, active ? 0xea580c : done ? 0x065f46 : 0x0f172a, 0.96)
        .setStrokeStyle(1.5, active ? 0xfdba74 : done ? 0x34d399 : 0x334155)
        .setInteractive({ useHandCursor: true });
      const txt = this.add
        .text(sx, 86, `${done && !active ? '✓ ' : ''}${st.label}`, {
          fontSize: '10.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#ffffff',
        })
        .setOrigin(0.5);
      pill.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        if (st.id === 2) {
          this.openSimulatedArmoryModal();
        } else {
          this.closeArmoryModal();
          this.step = st.id;
          this.renderStepGuide();
        }
      });
      this.stepLayer.add([pill, txt]);
    });

    // Instruction Card per Step
    const cardBg = this.add
      .rectangle(width / 2, 166, 930, 114, 0x070d20, 0.93)
      .setStrokeStyle(2, this.step === 3 && this.testedAttack ? 0x22c55e : 0x38bdf8, 0.92);
    this.stepLayer.add(cardBg);

    if (this.step === 1) {
      const t1 = this.add
        .text(width / 2, 130, 'PASO 1: CÓMO ABRIR EL MENÚ DE ARMAS DURANTE EL COMBATE', {
          fontSize: '14.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#fde047',
        })
        .setOrigin(0.5);
      const t2 = this.add
        .text(
          width / 2,
          164,
          'En pleno duelo tienes 2 formas rápidas de abrir la Sección de Armas sin perder tu progreso:\n• Haz clic en el botón naranja [⚔ Armas] en la barra inferior de controles.\n• O pulsa [P] (Pausa) y selecciona [⚔ SECCIÓN DE ARMAS] (también disponible antes de iniciar en la pestaña superior).',
          {
            fontSize: '11.5px',
            color: '#e2e8f0',
            align: 'center',
            lineSpacing: 5,
          }
        )
        .setOrigin(0.5);
      const prompt = this.add
        .text(width / 2, 206, '👉 PRUÉBALO AHORA: Haz clic en el botón [⚔ Armas] de abajo (o pulsa [P])', {
          fontSize: '11.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#fb923c',
        })
        .setOrigin(0.5);
      this.stepLayer.add([t1, t2, prompt]);
    } else if (this.step === 2) {
      const t1 = this.add
        .text(width / 2, 146, 'PASO 2: ELIGE UN ARMA Y PULSA "APLICAR EN VIVO ▶"', {
          fontSize: '14.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#fde047',
        })
        .setOrigin(0.5);
      const t2 = this.add
        .text(
          width / 2,
          178,
          'Selecciona cualquier arma para el Jugador 1 (o usa 🎲 Aleatoria) y haz clic en [APLICAR EN VIVO ▶].',
          { fontSize: '11.5px', color: '#e2e8f0', align: 'center' }
        )
        .setOrigin(0.5);
      this.stepLayer.add([t1, t2]);
    } else {
      const ready = this.testedAttack;
      const t1 = this.add
        .text(
          width / 2,
          128,
          ready
            ? '¡EXCELENTE! YA DOMINAS EL CAMBIO DE ARMAS EN COMBATE'
            : 'PASO 3: PRUEBA TU ARMA RECIÉN EQUIPADA CONTRA EL MUÑECO',
          {
            fontSize: '14.5px',
            fontStyle: 'bold',
            fontFamily: 'monospace',
            color: ready ? '#4ade80' : '#fde047',
          }
        )
        .setOrigin(0.5);
      const t2 = this.add
        .text(
          width / 2,
          160,
          `Arma actual: ${this.player.weapon.name} • Ataque Especial: ${this.player.weapon.specialName}\nMuévete con [A / D] y [W] • Ataca con [CLIC IZQ / F] • Lanza el Especial con [ESPACIO / E] • Cambia otra vez con [⚔ Armas]`,
          { fontSize: '11.5px', color: '#e2e8f0', align: 'center', lineSpacing: 5 }
        )
        .setOrigin(0.5);

      this.stepLayer.add([t1, t2]);

      if (ready) {
        const goArmory = this.add
          .rectangle(width / 2 - 145, 200, 230, 30, 0x0284c7)
          .setStrokeStyle(1.5, 0x38bdf8)
          .setInteractive({ useHandCursor: true });
        const goArmoryTxt = this.add
          .text(width / 2 - 145, 200, '⚔ IR A ARMERÍA COMPLETA', {
            fontSize: '11px',
            fontStyle: 'bold',
            fontFamily: 'monospace',
            color: '#ffffff',
          })
          .setOrigin(0.5);
        goArmory.on('pointerdown', () => {
          SoundSystem.getInstance().playButtonClick();
          this.scene.start('StickmanDuelistWelcomeScene', { tab: 'ARMORY' });
        });

        const goFight = this.add
          .rectangle(width / 2 + 145, 200, 230, 30, 0x16a34a)
          .setStrokeStyle(1.5, 0x86efac)
          .setInteractive({ useHandCursor: true });
        const goFightTxt = this.add
          .text(width / 2 + 145, 200, '¡ENTENDIDO! IR AL DUELO ▶', {
            fontSize: '11px',
            fontStyle: 'bold',
            fontFamily: 'monospace',
            color: '#ffffff',
          })
          .setOrigin(0.5);
        goFight.on('pointerdown', () => {
          SoundSystem.getInstance().playStickSpecial();
          this.scene.start('StickmanDuelistScene');
        });

        this.stepLayer.add([goArmory, goArmoryTxt, goFight, goFightTxt]);
      } else {
        const hint = this.add
          .text(width / 2, 200, '👉 Acércate al muñeco y pulsa [CLIC IZQ / F] o [ESPACIO] para probar tu arma', {
            fontSize: '11.5px',
            fontStyle: 'bold',
            fontFamily: 'monospace',
            color: '#fb923c',
          })
          .setOrigin(0.5);
        this.stepLayer.add(hint);
      }
    }
  }

  private openSimulatedArmoryModal(): void {
    SoundSystem.getInstance().playButtonClick();
    if (this.step === 1) {
      this.step = 2;
      this.renderStepGuide();
    }

    const rebuild = () => {
      if (this.armoryModal) {
        this.armoryModal.destroy();
        this.armoryModal = undefined;
      }

      const { width, height } = this.scale;
      const colors = this.getColors();
      const modal = this.add.container(0, 0).setDepth(30);
      this.armoryModal = modal;

      const dim = this.add.rectangle(width / 2, height / 2, width, height, 0x020617, 0.78);
      const box = this.add
        .rectangle(width / 2, height / 2 + 6, 650, 464, 0x070d20, 0.98)
        .setStrokeStyle(2.5, 0xf97316);

      const title = this.add
        .text(width / 2, height / 2 - 198, '⚔ SECCIÓN DE ARMAS — ELIGE Y EQUIPA EN VIVO', {
          fontSize: '16.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#fb923c',
        })
        .setOrigin(0.5);

      const guideText = !this.hasPickedNewDraft
        ? '1) Haz clic en cualquier arma de la lista para seleccionarla'
        : '2) ¡Bien! Ahora haz clic en [APLICAR EN VIVO ▶] para equiparla en tu Stickman';
      const guideBanner = this.add
        .text(width / 2, height / 2 - 172, guideText, {
          fontSize: '11.5px',
          fontStyle: 'bold',
          color: this.hasPickedNewDraft ? '#4ade80' : '#fde047',
        })
        .setOrigin(0.5);

      modal.add([dim, box, title, guideBanner]);

      // 9 Weapon Cards (3x3 grid) for P1
      STICKMAN_WEAPON_LIST.forEach((w, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const cx = width / 2 - 196 + col * 196;
        const cy = height / 2 - 114 + row * 64;
        const isSel = this.draftWeaponId === w.id;

        const cardG = this.add.graphics();
        drawNeonWeaponCardFrame(cardG, cx, cy, 184, 56, isSel, colors.p1Color, 9);
        const cardHit = this.add
          .rectangle(cx, cy, 184, 56, 0x000000, 0.001)
          .setInteractive({ useHandCursor: true });

        const iconG = this.add.graphics();
        drawWeaponCardThumbnail(iconG, w.id, cx - 60, cy, w.accentColor, 0.44);

        const cName = this.add.text(cx - 34, cy - 18, w.shortName.toUpperCase(), {
          fontSize: '11px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: isSel ? '#ffffff' : '#e2e8f0',
        });
        const cDmg = this.add.text(cx - 34, cy - 2, `DMG ${w.damage} • EMP ${Math.round(w.knockback / 10)}`, {
          fontSize: '8.5px',
          fontFamily: 'monospace',
          color: isSel ? '#fde047' : '#cbd5e1',
        });
        const cSpec = this.add.text(cx - 34, cy + 11, w.specialName, {
          fontSize: '8px',
          color: colors.p1Hex,
        });

        cardHit.on('pointerdown', () => {
          SoundSystem.getInstance().playButtonClick();
          this.draftWeaponId = w.id;
          this.hasPickedNewDraft = true;
          rebuild();
        });

        modal.add([cardG, cardHit, iconG, cName, cDmg, cSpec]);
      });

      // Selected Weapon Detail Box
      const selDef = STICKMAN_WEAPONS[this.draftWeaponId];
      const detailBg = this.add
        .rectangle(width / 2, height / 2 + 94, 578, 52, 0x0f172a, 0.96)
        .setStrokeStyle(1, selDef.accentColor, 0.8);
      const detailTxt = this.add
        .text(
          width / 2,
          height / 2 + 94,
          `${selDef.name} — ${selDef.description}\nEspecial: ${selDef.specialName} (${selDef.specialDesc})`,
          {
            fontSize: '10.5px',
            color: '#fde68a',
            align: 'center',
            wordWrap: { width: 556 },
          }
        )
        .setOrigin(0.5);
      modal.add([detailBg, detailTxt]);

      // Randomize & Apply Buttons
      const randBtn = this.add
        .rectangle(width / 2 - 165, height / 2 + 168, 170, 38, 0x1e293b)
        .setStrokeStyle(1.5, 0x64748b)
        .setInteractive({ useHandCursor: true });
      const randTxt = this.add
        .text(width / 2 - 165, height / 2 + 168, '🎲 ALEATORIA', {
          fontSize: '11.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#ffffff',
        })
        .setOrigin(0.5);
      randBtn.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        const pool = STICKMAN_WEAPON_LIST.filter((w) => w.id !== this.draftWeaponId);
        this.draftWeaponId = pool[Math.floor(Math.random() * pool.length)].id;
        this.hasPickedNewDraft = true;
        rebuild();
      });

      const applyBtn = this.add
        .rectangle(
          width / 2 + 90,
          height / 2 + 168,
          290,
          42,
          this.hasPickedNewDraft ? 0x16a34a : 0xea580c
        )
        .setStrokeStyle(2, this.hasPickedNewDraft ? 0x86efac : 0xfdba74)
        .setInteractive({ useHandCursor: true });
      const applyTxt = this.add
        .text(width / 2 + 90, height / 2 + 168, 'APLICAR EN VIVO ▶', {
          fontSize: '13.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#ffffff',
        })
        .setOrigin(0.5);
      applyBtn.on('pointerdown', () => {
        this.equipWeaponLive(this.draftWeaponId);
      });

      modal.add([randBtn, randTxt, applyBtn, applyTxt]);
    };

    rebuild();
  }

  private equipWeaponLive(weaponId: StickmanWeaponId): void {
    this.closeArmoryModal();
    this.selectedWeaponId = weaponId;
    STICKMAN_SESSION_SETTINGS.p1Weapon = weaponId;
    this.player.weapon = STICKMAN_WEAPONS[weaponId];
    this.player.specialCooldown = 0;
    this.hudWeaponText.setText(`ARMA EQUIPADA: ${this.player.weapon.name.toUpperCase()}`);

    const colors = this.getColors();
    this.spawnSparks(this.player.x, this.player.y - 36, colors.p1Color, 20, 260);
    SoundSystem.getInstance().playStickSpecial();
    this.showFloatingBanner(`¡${this.player.weapon.name.toUpperCase()} EQUIPADA!`);

    this.step = 3;
    this.renderStepGuide();
  }

  private closeArmoryModal(): void {
    if (this.armoryModal) {
      this.armoryModal.destroy();
      this.armoryModal = undefined;
    }
  }

  private performPracticeSwing(): void {
    if (this.player.swingCd > 0) return;
    this.player.swingCd = 0.28;
    this.player.swingTimer = 0.24;
    this.player.armAngVel = this.player.facing * 20 * this.player.weapon.swingSpeed;
    SoundSystem.getInstance().playStickSwing(this.player.weapon.heavy);
    this.checkDummyHit(this.player.weapon.damage, false);
  }

  private performPracticeSpecial(): void {
    if (this.player.specialCooldown > 0) return;
    this.player.specialCooldown = 1.2;
    this.player.whirlTimer = 0.4;
    this.player.armAngVel = this.player.facing * 32;
    SoundSystem.getInstance().playStickSpecial();
    this.spawnSparks(this.player.x, this.player.y - 30, this.player.weapon.accentColor, 20, 320);
    this.checkDummyHit(Math.round(this.player.weapon.damage * 1.35), true);
  }

  private checkDummyHit(dmg: number, isSpecial: boolean): void {
    const dist = Math.hypot(this.player.x - this.dummy.x, this.player.y - this.dummy.y);
    if (dist < this.player.weapon.reach + 65 || isSpecial) {
      this.dummy.hp = Math.max(0, this.dummy.hp - dmg);
      if (this.dummy.hp === 0) this.dummy.hp = this.dummy.maxHp;
      this.dummy.hitFlash = 0.16;
      const dir = this.dummy.x >= this.player.x ? 1 : -1;
      this.dummy.vx = dir * (isSpecial ? 340 : 210);
      this.dummy.tilt = dir * 0.35;
      this.spawnSparks(this.dummy.x, this.dummy.y - 34, 0xfbbf24, 16, 280);
      this.starbursts.push({
        x: this.dummy.x,
        y: this.dummy.y - 34,
        radius: isSpecial ? 46 : 32,
        color: 0xfbbf24,
        angle: Math.random() * Math.PI,
        life: 0.16,
        maxLife: 0.16,
      });
      SoundSystem.getInstance().playStickHit(isSpecial || this.player.weapon.heavy);
      if (!this.testedAttack) {
        this.testedAttack = true;
        this.renderStepGuide();
      }
    }
  }

  private spawnSparks(x: number, y: number, color: number, count: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.75);
      const life = 0.25 + Math.random() * 0.25;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        color,
        size: 2 + Math.random() * 3.5,
        life,
        maxLife: life,
      });
    }
  }

  update(_time: number, rawDelta: number): void {
    const dt = Math.min(rawDelta, 34) * 0.001;
    this.elapsed += dt;

    if (Phaser.Input.Keyboard.JustDown(this.keys.p)) {
      if (this.armoryModal) {
        this.closeArmoryModal();
      } else {
        this.openSimulatedArmoryModal();
      }
    }

    if (!this.armoryModal) {
      this.updateSimulation(dt);
    }

    this.renderScene();
  }

  private updateSimulation(dt: number): void {
    const p = this.player;
    if (p.swingCd > 0) p.swingCd = Math.max(0, p.swingCd - dt);
    if (p.swingTimer > 0) p.swingTimer = Math.max(0, p.swingTimer - dt);
    if (p.whirlTimer > 0) p.whirlTimer = Math.max(0, p.whirlTimer - dt);
    if (p.specialCooldown > 0) p.specialCooldown = Math.max(0, p.specialCooldown - dt);

    const moveLeft = this.keys.a.isDown;
    const moveRight = this.keys.d.isDown;
    if (moveLeft && !moveRight) {
      p.vx = -290;
      p.facing = -1;
    } else if (moveRight && !moveLeft) {
      p.vx = 290;
      p.facing = 1;
    } else {
      p.vx *= Math.pow(0.84, dt * 60);
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.w) && p.grounded) {
      p.vy = -560;
      p.grounded = false;
    }

    if (this.step === 3) {
      if (Phaser.Input.Keyboard.JustDown(this.keys.f)) {
        this.performPracticeSwing();
      }
      if (
        Phaser.Input.Keyboard.JustDown(this.keys.space) ||
        Phaser.Input.Keyboard.JustDown(this.keys.e)
      ) {
        this.performPracticeSpecial();
      }
    }

    p.vy += 1380 * dt;
    p.x = Phaser.Math.Clamp(p.x + p.vx * dt, 130, 970);
    p.y += p.vy * dt;
    if (p.y >= 502) {
      p.y = 502;
      p.vy = 0;
      p.grounded = true;
    }

    if (Math.abs(p.vx) > 25 && p.grounded) {
      p.walkPhase += Math.abs(p.vx) * dt * 0.045;
    }
    p.tilt = Phaser.Math.Linear(p.tilt, p.vx * 0.0008, dt * 10);

    // Arm kinematics
    const restAngle = p.facing === 1 ? -0.32 : Math.PI + 0.32;
    const diff = Phaser.Math.Angle.Wrap(restAngle - p.armAngle);
    p.armAngVel += diff * 34 * dt;
    p.armAngVel *= Math.pow(0.84, dt * 60);
    p.armAngle += p.armAngVel * dt;

    const shoulderX = p.x + Math.sin(p.tilt) * 10;
    const shoulderY = p.y - 36;
    p.handX = shoulderX + Math.cos(p.armAngle) * 28;
    p.handY = shoulderY + Math.sin(p.armAngle) * 28;
    p.tipX = p.handX + Math.cos(p.armAngle) * p.weapon.reach;
    p.tipY = p.handY + Math.sin(p.armAngle) * p.weapon.reach;

    if (p.swingTimer > 0 || p.whirlTimer > 0) {
      p.arcHistory.push({
        handX: p.handX,
        handY: p.handY,
        tipX: p.tipX,
        tipY: p.tipY,
        age: 0,
      });
    }
    for (let i = p.arcHistory.length - 1; i >= 0; i--) {
      p.arcHistory[i].age += dt;
      if (p.arcHistory[i].age > 0.16) p.arcHistory.splice(i, 1);
    }

    // Scarf follow
    p.scarf[0].x = p.x - p.facing * 4;
    p.scarf[0].y = p.y - 46;
    for (let i = 1; i < p.scarf.length; i++) {
      const prev = p.scarf[i - 1];
      const curr = p.scarf[i];
      curr.x = Phaser.Math.Linear(curr.x, prev.x - p.facing * 5, dt * 16);
      curr.y = Phaser.Math.Linear(curr.y, prev.y + 1.5, dt * 16);
    }

    // Dummy spring-back
    if (this.dummy.hitFlash > 0) this.dummy.hitFlash = Math.max(0, this.dummy.hitFlash - dt);
    this.dummy.x += this.dummy.vx * dt;
    this.dummy.vx *= Math.pow(0.86, dt * 60);
    this.dummy.x = Phaser.Math.Linear(this.dummy.x, 740, dt * 2.2);
    this.dummy.tilt = Phaser.Math.Linear(this.dummy.tilt, 0, dt * 6);

    // Sparks & starbursts
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life -= dt;
      sp.vy += 420 * dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      if (sp.life <= 0) this.sparks.splice(i, 1);
    }
    for (let i = this.starbursts.length - 1; i >= 0; i--) {
      this.starbursts[i].life -= dt;
      if (this.starbursts[i].life <= 0) this.starbursts.splice(i, 1);
    }
  }

  private renderScene(): void {
    const colors = this.getColors();

    this.animBgGraphics.clear();
    drawArenaAnimatedDetails(this.animBgGraphics, 'floating_island', this.elapsed, 0.8);

    this.arenaGraphics.clear();
    drawIndustrialPlatform(
      this.arenaGraphics,
      { x: 550, y: 530, w: 920, h: 30, currX: 550, currY: 530 },
      0xa855f7,
      0.95
    );

    // Render Player & Practice Dummy
    this.fighterGraphics.clear();
    drawStylizedStickman(this.fighterGraphics, this.player, colors.p1Color, 1);

    // Training Dummy
    const d = this.dummy;
    const dCol = d.hitFlash > 0 ? 0xffffff : colors.p2Color;
    const dAlpha = colors.fellowAlpha;
    this.fighterGraphics.lineStyle(10, 0xffffff, dAlpha * 0.9);
    this.fighterGraphics.beginPath();
    this.fighterGraphics.moveTo(d.x, d.y + 22);
    this.fighterGraphics.lineTo(d.x + Math.sin(d.tilt) * 14, d.y - 44);
    this.fighterGraphics.moveTo(d.x - 16, d.y - 24);
    this.fighterGraphics.lineTo(d.x + 16, d.y - 24);
    this.fighterGraphics.strokePath();

    this.fighterGraphics.lineStyle(6, dCol, dAlpha);
    this.fighterGraphics.beginPath();
    this.fighterGraphics.moveTo(d.x, d.y + 22);
    this.fighterGraphics.lineTo(d.x + Math.sin(d.tilt) * 14, d.y - 44);
    this.fighterGraphics.moveTo(d.x - 16, d.y - 24);
    this.fighterGraphics.lineTo(d.x + 16, d.y - 24);
    this.fighterGraphics.strokePath();

    drawNinjaHeadMask(
      this.fighterGraphics,
      d.x + Math.sin(d.tilt) * 18,
      d.y - 59,
      13.5,
      dCol,
      -1,
      dAlpha
    );

    // Effects
    this.fxGraphics.clear();
    drawImpactStarbursts(this.fxGraphics, this.starbursts);
    for (const sp of this.sparks) {
      this.fxGraphics.fillStyle(sp.color, sp.life / sp.maxLife);
      this.fxGraphics.fillCircle(sp.x, sp.y, sp.size);
    }

    // Animated pulsing guide ring & arrow for Step 1 pointing at [⚔ Armas]
    this.guideGraphics.clear();
    if (this.step === 1 && !this.armoryModal) {
      const pulse = 0.55 + Math.sin(this.elapsed * 6.5) * 0.45;
      const bounce = Math.sin(this.elapsed * 6.5) * 7;
      const tx = this.armasBtnBg.x;
      const ty = this.armasBtnBg.y;

      this.guideGraphics.lineStyle(3, 0xfbbf24, pulse);
      this.guideGraphics.strokeRoundedRect(tx - 44, ty - 16, 88, 32, 6);

      // Downward pointer arrow above [⚔ Armas]
      this.guideGraphics.fillStyle(0xfbbf24, 0.95);
      this.guideGraphics.fillTriangle(
        tx - 10,
        ty - 42 + bounce,
        tx + 10,
        ty - 42 + bounce,
        tx,
        ty - 24 + bounce
      );
      this.guideGraphics.fillRect(tx - 3, ty - 62 + bounce, 6, 22);

      // Secondary subtle pulse on [⏸ Pausa]
      this.guideGraphics.lineStyle(1.8, 0x38bdf8, pulse * 0.55);
      this.guideGraphics.strokeRoundedRect(this.pauseBtnBg.x - 42, this.pauseBtnBg.y - 15, 84, 30, 5);
    }
  }
}
