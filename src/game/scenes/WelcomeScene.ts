import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SoundSystem } from '../systems/SoundSystem';
import { TutorialModeManager } from '../systems/TutorialModeManager';

export class WelcomeScene extends Phaser.Scene {
  constructor() {
    super({ key: 'WelcomeScene' });
  }

  create(): void {
    const { width, height } = this.scale;

    // Deep space background
    this.add.rectangle(width / 2, height / 2, width, height, 0x090d16);

    // Animated Twinkling Starfield
    const starGraphics = this.add.graphics();
    starGraphics.fillStyle(0xffffff, 0.8);
    const stars: { x: number; y: number; r: number; speed: number }[] = [];
    for (let i = 0; i < 60; i++) {
      stars.push({
        x: Phaser.Math.Between(10, width - 10),
        y: Phaser.Math.Between(10, height - 10),
        r: Phaser.Math.FloatBetween(1, 3),
        speed: Phaser.Math.FloatBetween(0.002, 0.008),
      });
    }

    this.events.on('update', () => {
      starGraphics.clear();
      const time = this.time.now;
      stars.forEach((s) => {
        const alpha = 0.3 + Math.sin(time * s.speed + s.x) * 0.4;
        starGraphics.fillStyle(0xffffff, alpha);
        starGraphics.fillCircle(s.x, s.y, s.r);
      });
    });

    // Decorative glowing nebulae
    const g = this.add.graphics();
    g.fillStyle(0x0284c7, 0.15);
    g.fillCircle(width * 0.15, height * 0.2, 120);
    g.fillStyle(0x7e22ce, 0.15);
    g.fillCircle(width * 0.85, height * 0.8, 140);

    // Title Card
    const titleText = this.add.text(width / 2, height * 0.1, '🚀 SPACE TREASURE HUNT', {
      fontSize: '38px',
      fontStyle: 'bold',
      color: '#f8fafc',
    }).setOrigin(0.5);
    titleText.setStroke('#0f172a', 6);

    // Subtitle / Explorer Badge
    const badgeText = this.add.text(width / 2, height * 0.185, '✨ ¡10 NIVELES, ENEMIGOS, PODERES Y JEFE FINAL! ✨', {
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#fde047',
      backgroundColor: '#0f172a',
      padding: { x: 18, y: 7 },
    }).setOrigin(0.5);
    badgeText.setStroke('#78350f', 2);

    // V2.0 Feature Highlights Container
    const boxWidth = Math.min(width * 0.85, 760);
    const boxHeight = 160;
    const boxBg = this.add.rectangle(width / 2, height * 0.39, boxWidth, boxHeight, 0x1e293b, 0.95);
    boxBg.setStrokeStyle(2.5, 0x38bdf8);

    const featureTitle = '🌟 NOVEDADES Y MISIONES ESPACIALES 🌟';
    this.add.text(width / 2, height * 0.30, featureTitle, {
      fontSize: '16px',
      fontStyle: 'bold',
      color: '#fbbf24',
    }).setOrigin(0.5);

    const featuresLeft =
      '🪐 10 Niveles Llenos de Aventura\n' +
      '👾 5 Tipos de Enemigos y Desafíos\n' +
      '⚡ Powers: Escudo, Impulso, Imán, Disparo';

    const featuresRight =
      '👑 Jefe Final: El Señor de Cristal\n' +
      '🎨 Colores Vibrantes y Misiones Únicas\n' +
      '🕶️ Entrenamiento Dichoptico para la Vista';

    this.add.text(width / 2 - boxWidth / 4, height * 0.41, featuresLeft, {
      fontSize: '14px',
      color: '#f1f5f9',
      lineSpacing: 8,
    }).setOrigin(0.5);

    this.add.text(width / 2 + boxWidth / 4, height * 0.41, featuresRight, {
      fontSize: '14px',
      color: '#f1f5f9',
      lineSpacing: 8,
    }).setOrigin(0.5);

    // Action Buttons Container (10 Games in a balanced 4+4+2 grid)
    const btnConfigs = [
      { x: width / 2 - 345, y: height * 0.585, w: 214, h: 36, color: 0xd97706, stroke: 0xfde047, label: '▶ AVENTURA ESPACIAL', scene: 'PlanetSelectScene' },
      { x: width / 2 - 115, y: height * 0.585, w: 214, h: 36, color: 0x0284c7, stroke: 0x38bdf8, label: '👾 X-GALAGA 90s', scene: 'XGalagaWelcomeScene' },
      { x: width / 2 + 115, y: height * 0.585, w: 214, h: 36, color: 0xbe123c, stroke: 0xfb7185, label: '🧱 ARKANOID 90s', scene: 'ArkanoidWelcomeScene' },
      { x: width / 2 + 345, y: height * 0.585, w: 214, h: 36, color: 0xb45309, stroke: 0xfbbf24, label: '🟡 CYBER PAC 90s', scene: 'CyberPacWelcomeScene' },

      { x: width / 2 - 345, y: height * 0.668, w: 214, h: 36, color: 0x0284c7, stroke: 0x38bdf8, label: '🔷 NEON DASH 90s', scene: 'NeonDashWelcomeScene' },
      { x: width / 2 - 115, y: height * 0.668, w: 214, h: 36, color: 0x059669, stroke: 0x34d399, label: '🏎️ ROAD FIGHTER', scene: 'RoadFighterWelcomeScene' },
      { x: width / 2 + 115, y: height * 0.668, w: 214, h: 36, color: 0xea580c, stroke: 0xfde047, label: '⚔️ STICKMAN DUELIST', scene: 'StickmanDuelistWelcomeScene' },
      { x: width / 2 + 345, y: height * 0.668, w: 214, h: 36, color: 0x7c3aed, stroke: 0xc084fc, label: '🏃 NEON PARKOUR', scene: 'ParkourWelcomeScene' },

      { x: width / 2 - 260, y: height * 0.752, w: 236, h: 38, color: 0x0891b2, stroke: 0x22d3ee, label: '🛡️ CORE DEFENSE', scene: 'CoreDefenseWelcomeScene' },
      { x: width / 2, y: height * 0.752, w: 236, h: 38, color: 0xdb2777, stroke: 0xf9a8d4, label: '🫧 BUBBLE SHOOTER', scene: 'BubbleShooterWelcomeScene' },
      { x: width / 2 + 260, y: height * 0.752, w: 236, h: 38, color: 0x16a34a, stroke: 0x86efac, label: '⛏️ VOXEL CRAFT', scene: 'VoxelCraftWelcomeScene' },
    ];

    const allBtnContainers: Phaser.GameObjects.Container[] = [];

    btnConfigs.forEach((btnDef) => {
      const container = this.add.container(btnDef.x, btnDef.y);
      const bg = this.add.rectangle(0, 0, btnDef.w, btnDef.h, btnDef.color, 1);
      bg.setStrokeStyle(2, btnDef.stroke);
      bg.setInteractive({ useHandCursor: true });

      const text = this.add.text(0, 0, btnDef.label, {
        fontSize: '13px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#ffffff',
      }).setOrigin(0.5);

      container.add([bg, text]);
      allBtnContainers.push(container);

      bg.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        this.scene.start(btnDef.scene);
      });
    });

    // Button pulse tween
    this.tweens.add({
      targets: allBtnContainers,
      scaleX: 1.02,
      scaleY: 1.02,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Tutorial Mode Toggle for Space Treasure Hunt on Main Menu
    TutorialModeManager.createMenuToggle(this, {
      x: width / 2,
      y: height * 0.88,
      gameId: 'space_treasure',
      width: 286,
      height: 34,
    });
  }
}
