import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SoundSystem } from '../systems/SoundSystem';

export class TutorialScene extends Phaser.Scene {
  private targetClicked: boolean = false;

  constructor() {
    super({ key: 'TutorialScene' });
  }

  create(): void {
    const { width, height } = this.scale;
    this.targetClicked = false;

    // Dark background
    this.add.rectangle(width / 2, height / 2, width, height, 0x0f172a);

    // Title
    this.add.text(width / 2, height * 0.12, '🚀 Explorer Guide', {
      fontSize: '28px',
      fontStyle: 'bold',
      color: '#f8fafc',
    }).setOrigin(0.5);

    // Step Cards
    const cardWidth = Math.min(width * 0.82, 600);
    const cardY = height * 0.46;

    const cardBg = this.add.rectangle(width / 2, cardY, cardWidth, 280, 0x1e293b, 0.95);
    cardBg.setStrokeStyle(2, 0x3b82f6);

    // Explorer Instructions
    const step1Text =
      '1. You are a Space Explorer searching alien planets for hidden crystals.\n\n' +
      '2. Wear your Red/Cyan space glasses to spot hidden treasures.\n\n' +
      '3. Search terrain & rocks to find all the glowing crystals.\n\n' +
      '4. Try tapping the sample crystal below to test your scanner:';

    this.add.text(width / 2, cardY - 40, step1Text, {
      fontSize: '15px',
      color: '#cbd5e1',
      align: 'center',
      lineSpacing: 8,
      wordWrap: { width: cardWidth - 40 },
    }).setOrigin(0.5);

    // Practice Interactive Target (Star)
    const targetX = width / 2;
    const targetY = cardY + 80;

    const targetGraphics = this.add.graphics();
    targetGraphics.lineStyle(3, 0xffffff, 1);
    targetGraphics.fillStyle(0x38bdf8, 1); // Bright star

    // Draw practice star
    const points = 5;
    const outerR = 24;
    const innerR = 12;
    targetGraphics.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / points - Math.PI / 2;
      const px = targetX + Math.cos(a) * r;
      const py = targetY + Math.sin(a) * r;
      if (i === 0) targetGraphics.moveTo(px, py);
      else targetGraphics.lineTo(px, py);
    }
    targetGraphics.closePath();
    targetGraphics.fillPath();
    targetGraphics.strokePath();

    // Hit area for practice star
    const hitCircle = new Phaser.Geom.Circle(targetX, targetY, 32);
    const hitZone = this.add.zone(targetX, targetY, 64, 64);
    hitZone.setInteractive(hitCircle, Phaser.Geom.Circle.Contains);

    const feedbackText = this.add.text(width / 2, cardY + 125, '👇 Click the star above!', {
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#f59e0b',
    }).setOrigin(0.5);

    // Continue / Start Session Button
    const btnContainer = this.add.container(width / 2, height * 0.86);
    const btnBg = this.add.rectangle(0, 0, 240, 50, 0x3b82f6, 1);
    btnBg.setStrokeStyle(2, 0x60a5fa);
    btnBg.setInteractive({ useHandCursor: true });

    const btnText = this.add.text(0, 0, 'SELECT PLANET ▶', {
      fontSize: '17px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);

    btnContainer.add([btnBg, btnText]);

    hitZone.on('pointerdown', () => {
      if (this.targetClicked) return;
      this.targetClicked = true;
      SoundSystem.getInstance().playTargetFound();

      feedbackText.setText('✨ Great job! Scanner working!');
      feedbackText.setColor('#10b981');

      // Animate star
      this.tweens.add({
        targets: targetGraphics,
        scaleX: 1.4,
        scaleY: 1.4,
        alpha: 0.2,
        duration: 300,
        yoyo: true,
      });

      btnBg.setFillStyle(0x10b981);
      btnBg.setStrokeStyle(2, 0x34d399);
    });

    btnBg.on('pointerover', () => {
      btnContainer.setScale(1.03);
    });

    btnBg.on('pointerout', () => {
      btnContainer.setScale(1);
    });

    btnBg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.scene.start('PlanetSelectScene');
    });
  }
}
