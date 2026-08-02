import Phaser from 'phaser';
import { TargetData, VisualChannel } from '../../types';
import { DichopticObject } from './DichopticObject';
import { GameConfig } from '../config/GameConfig';

export class TargetEntity extends DichopticObject {
  public readonly targetId: string;
  public isSelected: boolean = false;
  public shapeType: string;
  private graphics: Phaser.GameObjects.Graphics;
  private hitArea: Phaser.Geom.Circle;

  constructor(
    scene: Phaser.Scene,
    targetId: string,
    x: number,
    y: number,
    shapeType: string = 'star',
    channel?: VisualChannel
  ) {
    // CRITICAL: Critical targets MUST be encoded in the amblyopic eye channel (LEFT eye)
    const targetChannel = channel || (GameConfig.clinical.amblyopicEye as VisualChannel);
    super(scene, x, y, targetChannel);

    this.targetId = targetId;
    this.shapeType = shapeType;

    this.graphics = scene.add.graphics();
    this.container.add(this.graphics);

    this.drawTargetShape();

    // Set up interactive hit testing on logical game container
    const size = 40;
    this.hitArea = new Phaser.Geom.Circle(0, 0, size);
    this.container.setInteractive(this.hitArea, Phaser.Geom.Circle.Contains);

    // Floating tween for gentle space crystal floating
    scene.tweens.add({
      targets: this.container,
      y: y - 8,
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Gentle pulse animation to boost visual salience for the amblyopic eye
    scene.tweens.add({
      targets: this.container,
      scaleX: 1.08,
      scaleY: 1.08,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private drawTargetShape(): void {
    this.graphics.clear();

    const size = 32; // Increased size for enhanced visibility

    // Maximum contrast rendering pass for amblyopic eye target objects
    // In Red/Cyan anaglyph, pure 0xffffff white gives 100% (255) luminance in the target channel.
    // We render a dual-stroke high-contrast silhouette: dark outer stroke + pure white solid fill and stroke.

    switch (this.shapeType) {
      case 'star': {
        const points = 5;
        const outerRadius = size;
        const innerRadius = size * 0.52;
        const polyPoints: { x: number; y: number }[] = [];

        for (let i = 0; i < points * 2; i++) {
          const radius = i % 2 === 0 ? outerRadius : innerRadius;
          const angle = (i * Math.PI) / points - Math.PI / 2;
          polyPoints.push({
            x: Math.cos(angle) * radius,
            y: Math.sin(angle) * radius,
          });
        }

        // 1. Dark outer backing outline for maximum separation
        this.graphics.lineStyle(8, 0x000000, 1);
        this.graphics.fillStyle(0x000000, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(polyPoints[0].x, polyPoints[0].y);
        for (let i = 1; i < polyPoints.length; i++) {
          this.graphics.lineTo(polyPoints[i].x, polyPoints[i].y);
        }
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // 2. Pure bright white fill & stroke (max Red channel brightness)
        this.graphics.lineStyle(4, 0xffffff, 1);
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(polyPoints[0].x, polyPoints[0].y);
        for (let i = 1; i < polyPoints.length; i++) {
          this.graphics.lineTo(polyPoints[i].x, polyPoints[i].y);
        }
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // High-contrast inner focal core
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(0, 0, 9);
        this.graphics.lineStyle(2, 0x000000, 1);
        this.graphics.strokeCircle(0, 0, 9);
        break;
      }

      case 'diamond': {
        // 1. Dark backing shape
        this.graphics.lineStyle(8, 0x000000, 1);
        this.graphics.fillStyle(0x000000, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(0, -size * 1.3);
        this.graphics.lineTo(size * 1.0, 0);
        this.graphics.lineTo(0, size * 1.3);
        this.graphics.lineTo(-size * 1.0, 0);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // 2. Pure white foreground
        this.graphics.lineStyle(4, 0xffffff, 1);
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(0, -size * 1.25);
        this.graphics.lineTo(size * 0.95, 0);
        this.graphics.lineTo(0, size * 1.25);
        this.graphics.lineTo(-size * 0.95, 0);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // Inner focal ring
        this.graphics.lineStyle(3, 0x000000, 1);
        this.graphics.strokeCircle(0, 0, 10);
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(0, 0, 6);
        break;
      }

      case 'gem': {
        // 1. Backing
        this.graphics.lineStyle(8, 0x000000, 1);
        this.graphics.fillStyle(0x000000, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(-size * 0.75, -size * 0.55);
        this.graphics.lineTo(size * 0.75, -size * 0.55);
        this.graphics.lineTo(size * 1.05, 0);
        this.graphics.lineTo(0, size * 1.15);
        this.graphics.lineTo(-size * 1.05, 0);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // 2. Pure white
        this.graphics.lineStyle(4, 0xffffff, 1);
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(-size * 0.7, -size * 0.5);
        this.graphics.lineTo(size * 0.7, -size * 0.5);
        this.graphics.lineTo(size, 0);
        this.graphics.lineTo(0, size * 1.1);
        this.graphics.lineTo(-size, 0);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // Facet lines
        this.graphics.lineStyle(2, 0x000000, 0.8);
        this.graphics.lineBetween(-size * 0.7, -size * 0.5, 0, size * 1.1);
        this.graphics.lineBetween(size * 0.7, -size * 0.5, 0, size * 1.1);
        break;
      }

      default: {
        // Ring / Crest
        this.graphics.fillStyle(0x000000, 1);
        this.graphics.fillCircle(0, 0, size * 0.95);
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(0, 0, size * 0.88);
        this.graphics.lineStyle(4, 0xffffff, 1);
        this.graphics.strokeCircle(0, 0, size * 0.88);

        this.graphics.fillStyle(0x000000, 1);
        this.graphics.fillCircle(0, 0, size * 0.45);
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(0, 0, size * 0.25);
        break;
      }
    }
  }

  public markSelected(): void {
    this.isSelected = true;

    // Visual burst effect
    this.scene.tweens.add({
      targets: this.container,
      scaleX: 1.5,
      scaleY: 1.5,
      alpha: 0,
      duration: 350,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.container.setVisible(false);
      },
    });
  }

  public getDataModel(): TargetData {
    return {
      targetId: this.targetId,
      x: this.container.x,
      y: this.container.y,
      channel: this.channel,
      selected: this.isSelected,
      shapeType: this.shapeType,
    };
  }
}
