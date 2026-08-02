import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    // Show simple loading text
    const { width, height } = this.scale;
    this.add.text(width / 2, height / 2, 'Initializing Dichoptic Pipeline...', {
      fontSize: '20px',
      color: '#38bdf8',
    }).setOrigin(0.5);
  }

  create(): void {
    // Transition to WelcomeScene
    this.scene.start('WelcomeScene');
  }
}
