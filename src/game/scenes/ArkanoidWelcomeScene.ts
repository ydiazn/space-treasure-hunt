import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SoundSystem } from '../systems/SoundSystem';
import { TutorialModeManager } from '../systems/TutorialModeManager';

export class ArkanoidWelcomeScene extends Phaser.Scene {
  constructor() {
    super({ key: 'ArkanoidWelcomeScene' });
  }

  create(): void {
    const { width, height } = this.scale;

    // Deep retro 90s arcade gradient background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x020617, 0x090d16, 0x111827, 0x050510, 1);
    bg.fillRect(0, 0, width, height);

    // Neon Grid Backdrop
    const grid = this.add.graphics();
    grid.lineStyle(1, 0x1e293b, 0.4);
    for (let x = 0; x <= width; x += 32) {
      grid.moveTo(x, 0);
      grid.lineTo(x, height);
    }
    for (let y = 0; y <= height; y += 32) {
      grid.moveTo(0, y);
      grid.lineTo(width, y);
    }
    grid.strokePath();

    // Decorative 90s Arcade Bricks Header
    const brickColors = [0xef4444, 0xf97316, 0xeab308, 0x22c55e, 0x06b6d4, 0x8b5cf6, 0xec4899];
    const brickW = 44;
    const brickH = 16;
    const cols = 14;
    const startX = (width - (cols * (brickW + 4))) / 2;

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < cols; c++) {
        const color = brickColors[(r + c) % brickColors.length];
        const brick = this.add.rectangle(
          startX + c * (brickW + 4) + brickW / 2,
          45 + r * (brickH + 4),
          brickW,
          brickH,
          color,
          0.85
        );
        brick.setStrokeStyle(1.5, 0xffffff, 0.6);

        // Subtle wave animation
        this.tweens.add({
          targets: brick,
          alpha: 0.4,
          yoyo: true,
          repeat: -1,
          duration: 1200 + (r * 150) + (c * 50),
          ease: 'Sine.easeInOut'
        });
      }
    }

    // Header Title
    this.add.text(width / 2, 135, 'NEON ARKANOID 90s', {
      fontSize: '36px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#38bdf8',
      stroke: '#0369a1',
      strokeThickness: 6,
    }).setOrigin(0.5);

    this.add.text(width / 2, 175, 'Terapia Dicóptica de Coordinación Visuomotora & Estimulación Foveal', {
      fontSize: '14px',
      color: '#94a3b8',
    }).setOrigin(0.5);

    // Clinical Protocol Card
    const cardW = Math.min(width - 80, 720);
    const cardH = 240;
    const cardX = width / 2;
    const cardY = 320;

    const cardBg = this.add.rectangle(cardX, cardY, cardW, cardH, 0x0f172a, 0.95);
    cardBg.setStrokeStyle(2, 0x38bdf8, 0.5);

    // Channel visual separation explanation
    this.add.text(cardX, cardY - 95, '✦ CONFIGURACIÓN DE CANALES VISUALES ✦', {
      fontSize: '14px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#38bdf8',
    }).setOrigin(0.5);

    const leftColX = cardX - cardW / 3.3;
    const midColX = cardX;
    const rightColX = cardX + cardW / 3.3;

    // Eye 1: Amblyopic
    this.add.rectangle(leftColX, cardY - 15, 200, 115, 0x1e293b, 0.8)
      .setStrokeStyle(1.5, 0xf43f5e, 0.7);
    this.add.text(leftColX, cardY - 60, '🔴 OJO AMBLIOPE (100%)', {
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#f43f5e',
    }).setOrigin(0.5);
    this.add.text(leftColX, cardY - 15, '• Nave Paddle (Vaus)\n• Disparos Láser\n• Cápsulas Power-Up\n• Barrera de Seguridad', {
      fontSize: '11px',
      color: '#cbd5e1',
      lineSpacing: 4,
    }).setOrigin(0.5);

    // Eye 2: Fellow (Dominant)
    this.add.rectangle(midColX, cardY - 15, 200, 115, 0x1e293b, 0.8)
      .setStrokeStyle(1.5, 0x06b6d4, 0.7);
    this.add.text(midColX, cardY - 60, `🔵 OJO DOMINANTE (${GameConfig.clinical.fellowEyeContrast}%)`, {
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#06b6d4',
    }).setOrigin(0.5);
    this.add.text(midColX, cardY - 15, '• Matriz de Ladrillos\n• Reflectores Laterales\n• Marcador de Puntos\n• Bloques de Titanio', {
      fontSize: '11px',
      color: '#cbd5e1',
      lineSpacing: 4,
    }).setOrigin(0.5);

    // Fusion: Both eyes
    this.add.rectangle(rightColX, cardY - 15, 200, 115, 0x1e293b, 0.8)
      .setStrokeStyle(1.5, 0xa855f7, 0.7);
    this.add.text(rightColX, cardY - 60, '🟣 FUSIÓN (AMBOS OJOS)', {
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#c084fc',
    }).setOrigin(0.5);
    this.add.text(rightColX, cardY - 15, '• Bola de Plasma Rápida\n• Efectos de Partículas\n• Núcleo Jefe DOH\n• Portal Dimensional', {
      fontSize: '11px',
      color: '#cbd5e1',
      lineSpacing: 4,
    }).setOrigin(0.5);

    // Therapy benefits footer in card
    this.add.text(cardX, cardY + 75, '🎯 Mecánica Clínica: Requiere fijación binocular activa para anticipar la trayectoria de la bola y alinear el paddle con los ladrillos.', {
      fontSize: '11px',
      color: '#94a3b8',
      align: 'center',
    }).setOrigin(0.5);

    // Tutorial Mode Toggle Pill
    TutorialModeManager.createMenuToggle(this, {
      x: cardX,
      y: height - 128,
      gameId: 'arkanoid',
      width: 286,
      height: 34,
    });

    // Action Buttons
    const btnW = 250;
    const btnH = 50;

    // Start Button
    const startBtn = this.add.container(cardX - 140, height - 64);
    const startBg = this.add.rectangle(0, 0, btnW, btnH, 0x0284c7, 1);
    startBg.setStrokeStyle(2.5, 0x38bdf8);
    startBg.setInteractive({ useHandCursor: true });

    const startText = this.add.text(0, 0, '▶ JUGAR ARKANOID 90s 🕹️', {
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);

    startBtn.add([startBg, startText]);

    this.tweens.add({
      targets: startBtn,
      scaleX: 1.04,
      scaleY: 1.04,
      duration: 800,
      yoyo: true,
      repeat: -1,
    });

    startBg.on('pointerover', () => startBg.setFillStyle(0x0369a1));
    startBg.on('pointerout', () => startBg.setFillStyle(0x0284c7));
    startBg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      TutorialModeManager.startGameOrTutorial(this, {
        gameId: 'arkanoid',
        targetScene: 'ArkanoidScene',
        backScene: 'ArkanoidWelcomeScene',
      });
    });

    // Return to main Welcome scene
    const returnBtn = this.add.container(cardX + 140, height - 64);
    const returnBg = this.add.rectangle(0, 0, btnW, btnH, 0x0f172a, 1);
    returnBg.setStrokeStyle(2, 0x475569);
    returnBg.setInteractive({ useHandCursor: true });

    const returnText = this.add.text(0, 0, '◂ VOLVER AL CATÁLOGO', {
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#94a3b8',
    }).setOrigin(0.5);

    returnBtn.add([returnBg, returnText]);

    returnBg.on('pointerover', () => {
      returnBg.setFillStyle(0x1e293b);
      returnText.setColor('#ffffff');
    });
    returnBg.on('pointerout', () => {
      returnBg.setFillStyle(0x0f172a);
      returnText.setColor('#94a3b8');
    });
    returnBg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.scene.start('WelcomeScene');
    });
  }
}
