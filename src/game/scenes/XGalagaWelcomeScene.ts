import Phaser from 'phaser';
import { SoundSystem } from '../systems/SoundSystem';
import { TutorialModeManager } from '../systems/TutorialModeManager';
import { SpriteFactory } from '../graphics/SpriteFactory';

export class XGalagaWelcomeScene extends Phaser.Scene {
  constructor() {
    super({ key: 'XGalagaWelcomeScene' });
  }

  create(): void {
    const { width, height } = this.scale;

    SpriteFactory.generateAllTextures(this);

    // Pitch-black deep space background matching reference aesthetic
    this.add.rectangle(width / 2, height / 2, width, height, 0x020309);

    // Animated Multi-Colored Bokeh Starfield
    const bokehKeys = [
      'galaga_bokeh_gold',
      'galaga_bokeh_cyan',
      'galaga_bokeh_red',
      'galaga_bokeh_white',
    ];
    const stars: { sprite: Phaser.GameObjects.Image; speed: number }[] = [];

    for (let i = 0; i < 65; i++) {
      const key = Phaser.Utils.Array.GetRandom(bokehKeys);
      const scale = key === 'galaga_bokeh_white' ? Phaser.Math.FloatBetween(0.2, 0.45) : Phaser.Math.FloatBetween(0.4, 0.95);
      const sprite = this.add.image(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height),
        key
      );
      sprite.setScale(scale);
      sprite.setBlendMode(Phaser.BlendModes.ADD);
      sprite.setAlpha(Phaser.Math.FloatBetween(0.4, 0.88));
      stars.push({
        sprite,
        speed: Phaser.Math.FloatBetween(0.4, 1.8),
      });
    }

    this.events.on('update', () => {
      stars.forEach((s) => {
        s.sprite.y += s.speed;
        if (s.sprite.y > height + 20) {
          s.sprite.y = -20;
          s.sprite.x = Phaser.Math.Between(0, width);
        }
      });
    });

    // Showcase Formation Preview (Top Right & Top Left Accent Ships)
    const demoCommander = this.add.image(width / 2, 188, 'galaga_commander_v2').setScale(0.95);
    const demoHornetL = this.add.image(width / 2 - 90, 192, 'galaga_hornet_v2').setScale(0.95);
    const demoHornetR = this.add.image(width / 2 + 90, 192, 'galaga_hornet_v2').setScale(0.95);
    const demoScoutL = this.add.image(width / 2 - 165, 194, 'galaga_scout_v2').setScale(0.9);
    const demoScoutR = this.add.image(width / 2 + 165, 194, 'galaga_scout_v2').setScale(0.9);

    this.tweens.add({
      targets: [demoCommander, demoHornetL, demoHornetR, demoScoutL, demoScoutR],
      y: '+=6',
      duration: 1400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Retro Arcade Header Badge
    this.add
      .text(width / 2, 40, '★ ARCADE ESPACIAL NEÓN • TERAPIA VISUAL 90s ★', {
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#facc15',
        backgroundColor: '#090d16',
        padding: { x: 14, y: 5 },
      })
      .setOrigin(0.5)
      .setStroke('#b45309', 2);

    // X-Galaga Main Logo
    const titleText = this.add
      .text(width / 2, 95, 'X-GALAGA 90s', {
        fontSize: '46px',
        fontStyle: 'bold',
        color: '#38bdf8',
        stroke: '#0369a1',
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    const subTitle = this.add
      .text(width / 2, 138, 'ESCUADRÓN CARMESÍ VS FLOTA NEÓN', {
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#4ade80',
        stroke: '#14532d',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: [titleText, subTitle],
      scaleX: 1.03,
      scaleY: 1.03,
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Clinical & Gameplay Breakdown Box
    const boxWidth = Math.min(width * 0.86, 760);
    const boxHeight = 225;
    const boxY = height * 0.56;
    const boxBg = this.add.rectangle(width / 2, boxY, boxWidth, boxHeight, 0x060b18, 0.9);
    boxBg.setStrokeStyle(2, 0x22c55e, 0.75);

    this.add
      .text(width / 2, boxY - 84, '🎯 OBJETIVO TERAPÉUTICO Y FLOTA ENEMIGA', {
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#38bdf8',
      })
      .setOrigin(0.5);

    // Preview of Player Fighter inside left panel
    this.add.image(width / 2 - boxWidth / 2 + 52, boxY - 12, 'galaga_player_v2').setScale(0.75);

    const leftColText =
      '🚀 CAZA ESTELAR CARMESÍ:\n' +
      '• Láseres dorados de alta energía\n' +
      '• Cápsulas 2X, Escudo y Hiper-Ráfaga\n' +
      '• Bomba EMP [B] limpia la pantalla';

    const rightColText =
      '👾 FORMACIÓN ALIENÍGENA NEÓN:\n' +
      '• Formaciones y blindaje creciente por fase\n' +
      '• Cruceros y Comandantes con disparo doble\n' +
      '• Desafíos Sacádicos y Nodrizas cada 4 fases';

    this.add
      .text(width / 2 - boxWidth / 4 + 34, boxY - 12, leftColText, {
        fontSize: '13px',
        color: '#f8fafc',
        lineSpacing: 7,
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2 + boxWidth / 4 + 8, boxY - 12, rightColText, {
        fontSize: '13px',
        color: '#f8fafc',
        lineSpacing: 7,
      })
      .setOrigin(0.5);

    // Controls Legend
    const controlsText =
      'Controles: Flechas / A-D / Ratón para Mover  |  Espacio / Clic para Disparar  |  [B] Bomba EMP';
    this.add
      .text(width / 2, boxY + 78, controlsText, {
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fde047',
        backgroundColor: '#0f172a',
        padding: { x: 14, y: 6 },
      })
      .setOrigin(0.5);

    // Start Button (Orange-Amber Neon Pill matching reference aesthetic)
    const btnContainer = this.add.container(width / 2, height * 0.84);
    const btnG = this.add.graphics();
    btnG.fillStyle(0xf97316, 0.25);
    btnG.fillRoundedRect(-176, -32, 352, 64, 14);
    btnG.fillStyle(0xea580c, 1);
    btnG.fillRoundedRect(-170, -27, 340, 54, 10);
    btnG.fillStyle(0xfb923c, 0.55);
    btnG.fillRoundedRect(-167, -25, 334, 24, 8);
    btnG.lineStyle(2.5, 0xfdba74, 1);
    btnG.strokeRoundedRect(-170, -27, 340, 54, 10);

    const btnHit = this.add.rectangle(0, 0, 340, 54, 0x000000, 0).setInteractive({ useHandCursor: true });
    const btnText = this.add
      .text(0, 0, '▶ INICIAR MISIÓN ESPACIAL', {
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    btnContainer.add([btnG, btnText, btnHit]);

    this.tweens.add({
      targets: btnContainer,
      scaleX: 1.04,
      scaleY: 1.04,
      duration: 750,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    btnHit.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      SoundSystem.getInstance().playGalagaPowerup();
      TutorialModeManager.startGameOrTutorial(this, {
        gameId: 'x_galaga',
        targetScene: 'XGalagaScene',
        backScene: 'XGalagaWelcomeScene',
      });
    });

    // Bottom-Left Glowing Cyan Back Link matching Reference Image
    const returnBtn = this.add
      .text(26, height - 28, '◀ Catálogo de Juegos', {
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#38bdf8',
      })
      .setOrigin(0, 0.5)
      .setInteractive({ useHandCursor: true });

    returnBtn.on('pointerover', () => returnBtn.setColor('#bae6fd'));
    returnBtn.on('pointerout', () => returnBtn.setColor('#38bdf8'));
    returnBtn.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.scene.start('WelcomeScene');
    });

    // Bottom-Right Tutorial Mode Toggle
    TutorialModeManager.createMenuToggle(this, {
      x: width - 160,
      y: height - 28,
      gameId: 'x_galaga',
      width: 274,
      height: 34,
    });
  }
}
