import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SoundSystem } from '../systems/SoundSystem';

export class WelcomeScene extends Phaser.Scene {
  constructor() {
    super({ key: 'WelcomeScene' });
  }

  create(): void {
    const { width, height } = this.scale;

    // Background
    this.add.rectangle(width / 2, height / 2, width, height, 0x0f172a);

    // Decorative floating shapes
    const g = this.add.graphics();
    g.lineStyle(2, 0x38bdf8, 0.3);
    g.strokeCircle(width * 0.15, height * 0.2, 60);
    g.lineStyle(2, 0xf43f5e, 0.3);
    g.strokeCircle(width * 0.85, height * 0.8, 80);

    // Title Card
    this.add.text(width / 2, height * 0.14, '🚀 SPACE TREASURE HUNT v2.0', {
      fontSize: '38px',
      fontStyle: 'bold',
      color: '#f8fafc',
    }).setOrigin(0.5);

    // Subtitle / Explorer Badge
    this.add.text(width / 2, height * 0.22, '✨ ¡10 NIVELES, ENEMIGOS, PODERES Y JEFE FINAL! ✨', {
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#38bdf8',
      backgroundColor: '#1e293b',
      padding: { x: 16, y: 6 },
    }).setOrigin(0.5);

    // V2.0 Feature Highlights Container
    const boxWidth = Math.min(width * 0.85, 680);
    const boxHeight = 220;
    const boxBg = this.add.rectangle(width / 2, height * 0.52, boxWidth, boxHeight, 0x1e293b, 0.95);
    boxBg.setStrokeStyle(2, 0x3b82f6);

    const featureTitle = '🌟 NOVEDADES EN LA VERSIÓN 2.0 🌟';
    this.add.text(width / 2, height * 0.38, featureTitle, {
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

    this.add.text(width / 2 - boxWidth / 4, height * 0.53, featuresLeft, {
      fontSize: '14px',
      color: '#f1f5f9',
      lineSpacing: 10,
    }).setOrigin(0.5);

    this.add.text(width / 2 + boxWidth / 4, height * 0.53, featuresRight, {
      fontSize: '14px',
      color: '#f1f5f9',
      lineSpacing: 10,
    }).setOrigin(0.5);

    // Optical & Research Disclaimer
    const disclaimerText =
      'Research Prototype Notice: This application is an experimental research tool for dichoptic visual training.\n' +
      'It does not constitute a clinically validated treatment or medical device.';

    this.add.text(width / 2, height * 0.72, disclaimerText, {
      fontSize: '12px',
      color: '#94a3b8',
      align: 'center',
      wordWrap: { width: boxWidth },
    }).setOrigin(0.5);

    // Start Button (Anaglyph Check first)
    const btnWidth = 240;
    const btnHeight = 52;
    const btnContainer = this.add.container(width / 2, height * 0.85);

    const btnBg = this.add.rectangle(0, 0, btnWidth, btnHeight, 0x2563eb, 1);
    btnBg.setStrokeStyle(2, 0x60a5fa);
    btnBg.setInteractive({ useHandCursor: true });

    const btnText = this.add.text(0, 0, 'BEGIN ANAGLYPH CHECK ▶', {
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);

    btnContainer.add([btnBg, btnText]);

    btnBg.on('pointerover', () => {
      btnBg.setFillStyle(0x1d4ed8);
      btnContainer.setScale(1.03);
    });

    btnBg.on('pointerout', () => {
      btnBg.setFillStyle(0x2563eb);
      btnContainer.setScale(1);
    });

    btnBg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.scene.start('AnaglyphCheckScene');
    });
  }
}
