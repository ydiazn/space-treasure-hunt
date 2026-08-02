import Phaser from 'phaser';
import { VisualChannel } from '../../types';
import { DichopticObject } from './DichopticObject';

export class EnvironmentObject extends DichopticObject {
  private graphics: Phaser.GameObjects.Graphics;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    drawCallback: (g: Phaser.GameObjects.Graphics) => void,
    channel: VisualChannel = 'BOTH'
  ) {
    super(scene, x, y, channel);
    this.graphics = scene.add.graphics();
    this.container.add(this.graphics);
    drawCallback(this.graphics);
  }
}
