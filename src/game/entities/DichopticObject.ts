import Phaser from 'phaser';
import { VisualChannel } from '../../types';
import { RenderableObject } from '../rendering/LeftEyeRenderer';

export abstract class DichopticObject implements RenderableObject {
  public static directRenderMode: boolean = true;

  public channel: VisualChannel;
  public visible: boolean = true;
  protected container: Phaser.GameObjects.Container;
  protected scene: Phaser.Scene;

  constructor(scene: Phaser.Scene, x: number, y: number, channel: VisualChannel) {
    this.scene = scene;
    this.channel = channel;
    this.container = scene.add.container(x, y);
    // In full-color direct render mode, display containers natively on the Phaser canvas.
    // In diagnostic anaglyph mode, hide containers so only AnaglyphCompositor renders them.
    this.container.setVisible(DichopticObject.directRenderMode);
  }

  public setVisible(visible: boolean): void {
    this.visible = visible;
    if (DichopticObject.directRenderMode) {
      this.container.setVisible(visible);
    }
  }

  public syncDirectRenderVisibility(directMode: boolean): void {
    this.container.setVisible(directMode ? this.visible : false);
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
