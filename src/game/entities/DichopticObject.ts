import Phaser from 'phaser';
import { VisualChannel } from '../../types';
import { RenderableObject } from '../rendering/LeftEyeRenderer';

export abstract class DichopticObject implements RenderableObject {
  public channel: VisualChannel;
  protected container: Phaser.GameObjects.Container;
  protected scene: Phaser.Scene;

  constructor(scene: Phaser.Scene, x: number, y: number, channel: VisualChannel) {
    this.scene = scene;
    this.channel = channel;
    this.container = scene.add.container(x, y);
    // Hide container from direct main camera rendering so ONLY the AnaglyphCompositor renders it
    this.container.setVisible(false);
  }

  public getPhaserGameObject(): Phaser.GameObjects.GameObject {
    return this.container;
  }

  public getPosition(): { x: number; y: number } {
    return { x: this.container.x, y: this.container.y };
  }

  public setPosition(x: number, y: number): void {
    this.container.setPosition(x, y);
  }

  public destroy(): void {
    this.container.destroy();
  }
}
