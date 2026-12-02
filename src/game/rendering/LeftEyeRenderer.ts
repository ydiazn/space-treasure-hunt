import Phaser from 'phaser';
import { VisualChannel } from '../../types';
import { GameConfig } from '../config/GameConfig';

export interface RenderableObject {
  channel: VisualChannel;
  visible?: boolean;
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

    const is3D = GameConfig.dichoptic.stereoDisparityEnabled;

    for (const obj of objects) {
      if ((obj as any).visible === false) {
        continue;
      }
      if (obj.channel === 'LEFT' || obj.channel === 'BOTH') {
        const go = obj.getPhaserGameObject();
        if (go && go.active) {
          const container = go as Phaser.GameObjects.Container;
          const wasVisible = container.visible;
          container.setVisible(true);

          const isUI = container.scrollFactorX === 0 || (go as any).isUI === true;
          const sfX = container.scrollFactorX !== undefined ? container.scrollFactorX : 1;
          const sfY = container.scrollFactorY !== undefined ? container.scrollFactorY : 1;

          // Compute horizontal 3D stereoscopic offset
          let stereoOffset = 0;
          if (is3D) {
            if (isUI) {
              stereoOffset = -3;
            } else if (sfX < 0.5) {
              stereoOffset = 4; // Far background recessed
            } else if ((obj as any).isTarget || (obj as any).isPlayer) {
              stereoOffset = -12; // Pop-out priority targets & player
            } else {
              stereoOffset = -8; // Standard game elements
            }
          }

          if (isUI) {
            this.renderTexture.draw(go, stereoOffset, 0);
          } else {
            const screenX = container.x - cameraScrollX * sfX + stereoOffset;
            const screenY = container.y - cameraScrollY * sfY;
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
