import Phaser from 'phaser';
import { VisualChannel } from '../../types';

export interface RenderableObject {
  channel: VisualChannel;
  getPhaserGameObject(): Phaser.GameObjects.GameObject;
}

export class LeftEyeRenderer {
  private renderTexture: Phaser.GameObjects.RenderTexture;

  constructor(scene: Phaser.Scene, width: number, height: number) {
    this.renderTexture = scene.add.renderTexture(0, 0, width, height);
    this.renderTexture.setVisible(false); // Render texture itself is hidden from direct scene display
  }

  public getTexture(): Phaser.GameObjects.RenderTexture {
    return this.renderTexture;
  }

  public render(
    objects: RenderableObject[],
    backgroundFill: number = 0x0a0f1d,
    cameraScrollX: number = 0,
    cameraScrollY: number = 0
  ): void {
    this.renderTexture.clear();
    this.renderTexture.fill(backgroundFill, 1);

    for (const obj of objects) {
      if (obj.channel === 'LEFT' || obj.channel === 'BOTH') {
        const go = obj.getPhaserGameObject();
        if (go && go.active) {
          const container = go as Phaser.GameObjects.Container;
          const wasVisible = container.visible;
          container.setVisible(true);

          const isUI = container.scrollFactorX === 0 || (go as any).isUI === true;
          if (isUI) {
            this.renderTexture.draw(go);
          } else {
            const screenX = container.x - cameraScrollX;
            const screenY = container.y - cameraScrollY;
            this.renderTexture.draw(go, screenX, screenY);
          }

          container.setVisible(wasVisible);
        }
      }
    }
  }

  public resize(width: number, height: number): void {
    this.renderTexture.setSize(width, height);
  }

  public destroy(): void {
    this.renderTexture.destroy();
  }
}
