import Phaser from 'phaser';
import { LeftEyeRenderer, RenderableObject } from './LeftEyeRenderer';
import { RightEyeRenderer } from './RightEyeRenderer';
import { AnaglyphCompositor, CompositorViewMode } from './AnaglyphCompositor';

export class DichopticRenderer {
  private leftEyeRenderer: LeftEyeRenderer;
  private rightEyeRenderer: RightEyeRenderer;
  private compositor: AnaglyphCompositor;

  constructor(scene: Phaser.Scene, width: number, height: number) {
    this.leftEyeRenderer = new LeftEyeRenderer(scene, width, height);
    this.rightEyeRenderer = new RightEyeRenderer(scene, width, height);

    this.compositor = new AnaglyphCompositor(
      scene,
      this.leftEyeRenderer.getTexture(),
      this.rightEyeRenderer.getTexture(),
      width,
      height
    );
  }

  public render(
    objects: RenderableObject[],
    backgroundFill: number = 0x0a0f1d,
    cameraScrollX: number = 0,
    cameraScrollY: number = 0
  ): void {
    // 1. Render Left Eye source image (RED channel)
    this.leftEyeRenderer.render(objects, backgroundFill, cameraScrollX, cameraScrollY);

    // 2. Render Right Eye source image (CYAN channel)
    this.rightEyeRenderer.render(objects, backgroundFill, cameraScrollX, cameraScrollY);
  }

  public setViewMode(mode: CompositorViewMode): void {
    this.compositor.setViewMode(mode);
  }

  public getViewMode(): CompositorViewMode {
    return this.compositor.getViewMode();
  }

  public resize(width: number, height: number): void {
    this.leftEyeRenderer.resize(width, height);
    this.rightEyeRenderer.resize(width, height);
    this.compositor.resize(width, height);
  }

  public getLeftEyeTexture(): Phaser.GameObjects.RenderTexture {
    return this.leftEyeRenderer.getTexture();
  }

  public getRightEyeTexture(): Phaser.GameObjects.RenderTexture {
    return this.rightEyeRenderer.getTexture();
  }

  public destroy(): void {
    this.leftEyeRenderer.destroy();
    this.rightEyeRenderer.destroy();
    this.compositor.destroy();
  }
}
