import Phaser from 'phaser';
import { SessionData } from '../../types';
import { SoundSystem } from '../systems/SoundSystem';

export class SessionCompleteScene extends Phaser.Scene {
  private sessionData: SessionData | null = null;

  constructor() {
    super({ key: 'SessionCompleteScene' });
  }

  init(data: { sessionData: SessionData }): void {
    this.sessionData = data.sessionData;
  }

  create(): void {
    const { width, height } = this.scale;

    // Dark canvas background
    this.add.rectangle(width / 2, height / 2, width, height, 0x0f172a);

    // Title
    this.add.text(width / 2, height * 0.15, '🏆 MISSION ACCOMPLISHED!', {
      fontSize: '32px',
      fontStyle: 'bold',
      color: '#10b981',
    }).setOrigin(0.5);

    // Subtitle
    this.add.text(width / 2, height * 0.22, 'Space Explorer Planet Mission Summary', {
      fontSize: '16px',
      color: '#38bdf8',
    }).setOrigin(0.5);

    // Calculate metrics
    const totalCorrect = this.sessionData?.totalCorrect || 0;
    const totalIncorrect = this.sessionData?.totalIncorrect || 0;
    const totalAttempts = totalCorrect + totalIncorrect;
    const accuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 100;

    // Calculate average reaction time from targets
    let totalReactionMs = 0;
    let targetCount = 0;

    if (this.sessionData?.trials) {
      for (const trial of this.sessionData.trials) {
        for (const target of trial.targets) {
          if (target.reactionTimeMs) {
            totalReactionMs += target.reactionTimeMs;
            targetCount++;
          }
        }
      }
    }

    const avgReactionMs = targetCount > 0 ? Math.round(totalReactionMs / targetCount) : 0;
    const sessionDurationSec = this.sessionData?.startedAt && this.sessionData.completedAt
      ? Math.round((this.sessionData.completedAt - this.sessionData.startedAt) / 1000)
      : 0;

    // Stats Card
    const cardWidth = Math.min(width * 0.8, 520);
    const cardHeight = 220;
    const cardBg = this.add.rectangle(width / 2, height * 0.52, cardWidth, cardHeight, 0x1e293b, 0.95);
    cardBg.setStrokeStyle(2, 0x10b981);

    const statsText =
      `💎 Total Crystals Found: ${totalCorrect}\n\n` +
      `🎯 Search Accuracy: ${accuracy}%\n\n` +
      `⚡ Avg Discovery Speed: ${avgReactionMs} ms\n\n` +
      `⏱️ Total Exploration Time: ${sessionDurationSec} seconds`;

    this.add.text(width / 2, height * 0.52, statsText, {
      fontSize: '17px',
      color: '#f1f5f9',
      align: 'center',
      lineSpacing: 10,
    }).setOrigin(0.5);

    // Action Buttons
    const btnWidth = 220;
    const btnHeight = 48;
    const btnContainer = this.add.container(width / 2 - 120, height * 0.82);

    const btnBg = this.add.rectangle(0, 0, btnWidth, btnHeight, 0x2563eb, 1);
    btnBg.setStrokeStyle(2, 0x60a5fa);
    btnBg.setInteractive({ useHandCursor: true });

    const btnText = this.add.text(0, 0, 'OTRO PLANETA ▶', {
      fontSize: '16px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);

    btnContainer.add([btnBg, btnText]);

    const catalogBtnContainer = this.add.container(width / 2 + 120, height * 0.82);
    const catalogBtnBg = this.add.rectangle(0, 0, btnWidth, btnHeight, 0x0f172a, 1);
    catalogBtnBg.setStrokeStyle(2, 0x334155);
    catalogBtnBg.setInteractive({ useHandCursor: true });

    const catalogBtnText = this.add.text(0, 0, '◂ MENÚ PRINCIPAL', {
      fontSize: '16px',
      fontStyle: 'bold',
      color: '#94a3b8',
    }).setOrigin(0.5);

    catalogBtnContainer.add([catalogBtnBg, catalogBtnText]);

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
      this.scene.start('PlanetSelectScene');
    });

    catalogBtnBg.on('pointerover', () => {
      catalogBtnBg.setFillStyle(0x1e293b);
      catalogBtnContainer.setScale(1.03);
    });
    catalogBtnBg.on('pointerout', () => {
      catalogBtnBg.setFillStyle(0x0f172a);
      catalogBtnContainer.setScale(1);
    });
    catalogBtnBg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.scene.start('WelcomeScene');
    });
  }
}
