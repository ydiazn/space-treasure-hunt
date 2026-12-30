import Phaser from 'phaser';
import { SpriteFactory } from '../graphics/SpriteFactory';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    // Show simple loading text
    const { width, height } = this.scale;
    this.add.text(width / 2, height / 2, 'Initializing Cyber Dichoptic Pipeline...', {
      fontSize: '20px',
      color: '#38bdf8',
    }).setOrigin(0.5);
  }

  create(): void {
    // Generate all procedural sprite textures with neon canvas bloom glow
    SpriteFactory.generateAllTextures(this);

    const targetScene = (this.registry.get('initialSceneKey') as string | undefined) || 'WelcomeScene';
    this.registry.set('bootReady', true);
    this.scene.start(targetScene);
  }
}
