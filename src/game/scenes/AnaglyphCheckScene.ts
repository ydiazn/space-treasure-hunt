import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SoundSystem } from '../systems/SoundSystem';
import { TelemetryService } from '../telemetry/TelemetryService';

export class AnaglyphCheckScene extends Phaser.Scene {
  private telemetry = TelemetryService.getInstance();

  constructor() {
    super({ key: 'AnaglyphCheckScene' });
  }

  create(): void {
    const { width, height } = this.scale;
    this.telemetry.record('ANAGLYPH_CHECK_STARTED');

    // Dark canvas background
    this.add.rectangle(width / 2, height / 2, width, height, 0x0f172a);

    // Title
    this.add.text(width / 2, height * 0.12, '🕶️ Verificación de Lentes Especiales', {
      fontSize: '26px',
      fontStyle: 'bold',
      color: '#f8fafc',
    }).setOrigin(0.5);

    this.add.text(
      width / 2,
      height * 0.18,
      'Verify that your Red/Cyan glasses cleanly separate the left and right visual channels.',
      {
        fontSize: '15px',
        color: '#94a3b8',
        align: 'center',
      }
    ).setOrigin(0.5);

    // Two Eye Channel Check Panels
    const panelWidth = Math.min(width * 0.42, 320);
    const panelHeight = 240;
    const yPos = height * 0.48;

    // --- LEFT EYE PANEL (RED CHANNEL) ---
    const leftX = width * 0.28;
    const leftPanelBg = this.add.rectangle(leftX, yPos, panelWidth, panelHeight, 0x1e293b, 0.9);
    leftPanelBg.setStrokeStyle(2, 0xef4444);

    this.add.text(leftX, yPos - panelHeight * 0.38, `LEFT EYE TEST (${GameConfig.clinical.amblyopicEye} - RED)`, {
      fontSize: '16px',
      fontStyle: 'bold',
      color: '#ef4444',
    }).setOrigin(0.5);

    // Pure Red Graphic Target
    const leftGraphic = this.add.graphics();
    leftGraphic.fillStyle(0xff0000, 1);
    leftGraphic.fillRect(leftX - 35, yPos - 30, 70, 60);

    this.add.text(
      leftX,
      yPos + panelHeight * 0.28,
      'Look through LEFT eye (Red lens):\nShould see a RED RECTANGLE.\n\nLook through RIGHT eye (Cyan lens):\nRectangle should appear DARK / muted.',
      {
        fontSize: '12px',
        color: '#cbd5e1',
        align: 'center',
        lineSpacing: 4,
        wordWrap: { width: panelWidth - 20 },
      }
    ).setOrigin(0.5);

    // --- RIGHT EYE PANEL (CYAN CHANNEL) ---
    const rightX = width * 0.72;
    const rightPanelBg = this.add.rectangle(rightX, yPos, panelWidth, panelHeight, 0x1e293b, 0.9);
    rightPanelBg.setStrokeStyle(2, 0x06b6d4);

    this.add.text(rightX, yPos - panelHeight * 0.38, `RIGHT EYE TEST (${GameConfig.clinical.fellowEye} - CYAN)`, {
      fontSize: '16px',
      fontStyle: 'bold',
      color: '#06b6d4',
    }).setOrigin(0.5);

    // Pure Cyan Graphic Target
    const rightGraphic = this.add.graphics();
    rightGraphic.fillStyle(0x00ffff, 1);
    rightGraphic.fillCircle(rightX, yPos - 5, 35);

    this.add.text(
      rightX,
      yPos + panelHeight * 0.28,
      'Look through RIGHT eye (Cyan lens):\nShould see a CYAN CIRCLE.\n\nLook through LEFT eye (Red lens):\nCircle should appear DARK / muted.',
      {
        fontSize: '12px',
        color: '#cbd5e1',
        align: 'center',
        lineSpacing: 4,
        wordWrap: { width: panelWidth - 20 },
      }
    ).setOrigin(0.5);

    // Confirmation & Proceed Button
    const btnWidth = 260;
    const btnHeight = 52;
    const btnContainer = this.add.container(width / 2, height * 0.85);

    const btnBg = this.add.rectangle(0, 0, btnWidth, btnHeight, 0x10b981, 1);
    btnBg.setStrokeStyle(2, 0x34d399);
    btnBg.setInteractive({ useHandCursor: true });

    const btnText = this.add.text(0, 0, 'CONFIRM & CONTINUE ▶', {
      fontSize: '17px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);

    btnContainer.add([btnBg, btnText]);

    btnBg.on('pointerover', () => {
      btnBg.setFillStyle(0x059669);
      btnContainer.setScale(1.03);
    });

    btnBg.on('pointerout', () => {
      btnBg.setFillStyle(0x10b981);
      btnContainer.setScale(1);
    });

    btnBg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.telemetry.record('ANAGLYPH_CHECK_COMPLETED', {
        passedCheck: true,
      });
      this.scene.start('TutorialScene');
    });
  }
}
