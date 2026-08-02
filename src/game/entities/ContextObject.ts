import Phaser from 'phaser';
import { VisualChannel } from '../../types';
import { DichopticObject } from './DichopticObject';

export type ContextObjectType =
  | 'tree'
  | 'cloud'
  | 'rock'
  | 'mountain'
  | 'geometric_decor'
  | 'crystal_rock'
  | 'stardust_mushroom'
  | 'crater'
  | 'space_pillar'
  | 'alien_spore_tree'
  | 'bioluminescent_plant'
  | 'lunar_boulder'
  | 'satellite_dish'
  | 'candy_spire'
  | 'jelly_mound';

export class ContextObject extends DichopticObject {
  public objectType: ContextObjectType;
  private graphics: Phaser.GameObjects.Graphics;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    objectType: ContextObjectType,
    channel: VisualChannel = 'BOTH'
  ) {
    super(scene, x, y, channel);
    this.objectType = objectType;

    this.graphics = scene.add.graphics();
    this.container.add(this.graphics);

    this.drawObject();
  }

  private drawObject(): void {
    this.graphics.clear();

    switch (this.objectType) {
      case 'crystal_rock': {
        // Ground shadow
        this.graphics.fillStyle(0x000000, 0.3);
        this.graphics.fillEllipse(0, 18, 30, 8);

        // Glowing outer aura
        this.graphics.fillStyle(0x8b5cf6, 0.25);
        this.graphics.fillCircle(0, 0, 24);

        // Deep purple faceted crystal body
        this.graphics.fillStyle(0x5b21b6, 0.95);
        this.graphics.lineStyle(2, 0xa855f7, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(-22, 16);
        this.graphics.lineTo(-14, -22);
        this.graphics.lineTo(8, -26);
        this.graphics.lineTo(24, 14);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // Facet highlights and inner refraction lines
        this.graphics.lineStyle(1.5, 0xd8b4fe, 0.9);
        this.graphics.lineBetween(-14, -22, 0, 16);
        this.graphics.lineBetween(8, -26, 0, 16);
        this.graphics.lineBetween(24, 14, 0, 16);

        // Tip sparkles
        this.graphics.fillStyle(0xffffff, 0.95);
        this.graphics.fillCircle(-14, -22, 2.5);
        this.graphics.fillCircle(8, -26, 3);
        break;
      }

      case 'stardust_mushroom': {
        // Shadow
        this.graphics.fillStyle(0x000000, 0.3);
        this.graphics.fillEllipse(0, 16, 20, 6);

        // Stem with glowing veins
        this.graphics.fillStyle(0x0284c7, 0.9);
        this.graphics.fillRoundedRect(-5, -8, 10, 22, 3);
        this.graphics.lineStyle(1.5, 0x38bdf8, 1);
        this.graphics.strokeRoundedRect(-5, -8, 10, 22, 3);

        // Glowing Cap
        this.graphics.fillStyle(0xd946ef, 0.95);
        this.graphics.fillCircle(0, -12, 20);
        this.graphics.lineStyle(2, 0xf472b6, 1);
        this.graphics.strokeCircle(0, -12, 20);

        // Neon spots
        this.graphics.fillStyle(0xffffff, 0.95);
        this.graphics.fillCircle(-8, -16, 3.5);
        this.graphics.fillCircle(7, -14, 4);
        this.graphics.fillCircle(0, -22, 3);
        this.graphics.fillCircle(-10, -8, 2.5);

        // Spore dots floating
        this.graphics.fillStyle(0xe879f9, 0.8);
        this.graphics.fillCircle(-12, -28, 2);
        this.graphics.fillCircle(10, -26, 2.5);
        this.graphics.fillCircle(2, -32, 1.5);
        break;
      }

      case 'crater': {
        // Outer crater ridge
        this.graphics.fillStyle(0x334155, 0.9);
        this.graphics.lineStyle(2.5, 0x64748b, 0.9);
        this.graphics.fillEllipse(0, 0, 52, 28);
        this.graphics.strokeEllipse(0, 0, 52, 28);

        // Deep cavity
        this.graphics.fillStyle(0x0f172a, 0.95);
        this.graphics.fillEllipse(0, 2, 36, 18);

        // Glowing crystal/stardust deposit in center
        this.graphics.fillStyle(0x0284c7, 0.85);
        this.graphics.fillCircle(-4, 3, 4);
        this.graphics.fillCircle(5, 1, 5);
        this.graphics.fillStyle(0x38bdf8, 1);
        this.graphics.fillCircle(0, 2, 3);
        break;
      }

      case 'space_pillar': {
        // Shadow
        this.graphics.fillStyle(0x000000, 0.4);
        this.graphics.fillEllipse(0, 36, 24, 8);

        // Obelisk body
        this.graphics.fillStyle(0x1e293b, 0.95);
        this.graphics.lineStyle(2, 0x475569, 1);
        this.graphics.fillRect(-12, -40, 24, 76);
        this.graphics.strokeRect(-12, -40, 24, 76);

        // Glowing runic engravings
        this.graphics.lineStyle(2, 0x38bdf8, 0.9);
        this.graphics.lineBetween(0, -32, 0, 28);
        this.graphics.strokeCircle(0, -15, 7);
        this.graphics.strokeCircle(0, 10, 5);

        // Floating orb atop pillar
        this.graphics.fillStyle(0x38bdf8, 0.95);
        this.graphics.fillCircle(0, -48, 8);
        this.graphics.lineStyle(1.5, 0xffffff, 1);
        this.graphics.strokeCircle(0, -48, 8);
        break;
      }

      case 'alien_spore_tree': {
        // Trunk with texture
        this.graphics.fillStyle(0x064e3b, 1);
        this.graphics.fillRoundedRect(-6, -8, 12, 38, 4);
        this.graphics.lineStyle(1.5, 0x059669, 1);
        this.graphics.strokeRoundedRect(-6, -8, 12, 38, 4);

        // Bioluminescent Canopy
        this.graphics.fillStyle(0x10b981, 0.9);
        this.graphics.fillCircle(0, -28, 25);
        this.graphics.lineStyle(2.5, 0x34d399, 1);
        this.graphics.strokeCircle(0, -28, 25);

        // Inner glowing spots
        this.graphics.fillStyle(0xa7f3d0, 0.95);
        this.graphics.fillCircle(-10, -32, 5);
        this.graphics.fillCircle(8, -28, 6);
        this.graphics.fillCircle(-2, -18, 4);
        break;
      }

      case 'bioluminescent_plant': {
        // Ground bulb
        this.graphics.fillStyle(0x0e7490, 0.9);
        this.graphics.fillCircle(0, 12, 10);

        // Curved glowing stalks
        this.graphics.lineStyle(3.5, 0x06b6d4, 0.9);
        this.graphics.beginPath();
        this.graphics.moveTo(-12, 14);
        this.graphics.lineTo(-18, -10);
        this.graphics.lineTo(-8, -32);
        this.graphics.moveTo(0, 12);
        this.graphics.lineTo(0, -38);
        this.graphics.moveTo(12, 14);
        this.graphics.lineTo(18, -10);
        this.graphics.lineTo(8, -32);
        this.graphics.strokePath();

        // Glowing bulb tips
        this.graphics.fillStyle(0x67e8f9, 1);
        this.graphics.fillCircle(-8, -32, 5.5);
        this.graphics.fillCircle(0, -38, 6.5);
        this.graphics.fillCircle(8, -32, 5.5);

        this.graphics.fillStyle(0xffffff, 0.9);
        this.graphics.fillCircle(-9, -33, 2);
        this.graphics.fillCircle(-1, -39, 2);
        this.graphics.fillCircle(7, -33, 2);
        break;
      }

      case 'lunar_boulder': {
        this.graphics.fillStyle(0x000000, 0.35);
        this.graphics.fillEllipse(0, 14, 28, 7);

        this.graphics.fillStyle(0x334155, 0.95);
        this.graphics.lineStyle(2, 0x94a3b8, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(-20, 12);
        this.graphics.lineTo(-16, -14);
        this.graphics.lineTo(14, -18);
        this.graphics.lineTo(22, 10);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // Glowing mineral vein
        this.graphics.lineStyle(2, 0x38bdf8, 0.95);
        this.graphics.lineBetween(-16, -14, 0, 0);
        this.graphics.lineBetween(0, 0, 22, 10);
        break;
      }

      case 'satellite_dish': {
        // Base structure
        this.graphics.fillStyle(0x1e293b, 1);
        this.graphics.fillRect(-5, 0, 10, 24);
        this.graphics.lineStyle(1.5, 0x64748b, 1);
        this.graphics.strokeRect(-5, 0, 10, 24);

        // Parabolic dish
        this.graphics.fillStyle(0x475569, 1);
        this.graphics.lineStyle(3, 0x38bdf8, 1);
        this.graphics.beginPath();
        this.graphics.arc(0, -12, 22, Math.PI * 0.8, Math.PI * 2.2, false);
        this.graphics.strokePath();

        // Signal emitter light
        this.graphics.fillStyle(0xef4444, 1);
        this.graphics.fillCircle(0, -22, 4);
        this.graphics.lineStyle(1.5, 0x60a5fa, 0.8);
        this.graphics.strokeCircle(0, -22, 10);
        break;
      }

      case 'candy_spire': {
        this.graphics.fillStyle(0xf43f5e, 0.95);
        this.graphics.lineStyle(2, 0xfb7185, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(0, -40);
        this.graphics.lineTo(16, 24);
        this.graphics.lineTo(-16, 24);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // White spiral stripes
        this.graphics.lineStyle(3, 0xffffff, 0.95);
        this.graphics.lineBetween(-10, 10, 10, -2);
        this.graphics.lineBetween(-6, -10, 6, -22);
        break;
      }

      case 'jelly_mound': {
        this.graphics.fillStyle(0xec4899, 0.85);
        this.graphics.lineStyle(2.5, 0xf472b6, 1);
        this.graphics.fillCircle(0, 0, 22);
        this.graphics.strokeCircle(0, 0, 22);

        // Shine reflection
        this.graphics.fillStyle(0xffffff, 0.9);
        this.graphics.fillEllipse(-7, -8, 8, 4);
        break;
      }

      case 'tree': {
        this.graphics.fillStyle(0x8b5cf6, 0.9);
        this.graphics.fillRect(-6, 0, 12, 30);
        this.graphics.fillStyle(0x38bdf8, 0.9);
        this.graphics.beginPath();
        this.graphics.moveTo(0, -40);
        this.graphics.lineTo(25, 5);
        this.graphics.lineTo(-25, 5);
        this.graphics.closePath();
        this.graphics.fillPath();
        break;
      }

      case 'cloud': {
        this.graphics.fillStyle(0x94a3b8, 0.7);
        this.graphics.fillCircle(-20, 0, 18);
        this.graphics.fillCircle(0, -10, 24);
        this.graphics.fillCircle(20, 0, 18);
        this.graphics.fillRect(-20, 0, 40, 18);
        break;
      }

      case 'rock': {
        this.graphics.fillStyle(0x64748b, 0.85);
        this.graphics.beginPath();
        this.graphics.moveTo(-15, 10);
        this.graphics.lineTo(-10, -12);
        this.graphics.lineTo(12, -10);
        this.graphics.lineTo(18, 12);
        this.graphics.closePath();
        this.graphics.fillPath();
        break;
      }

      case 'mountain': {
        this.graphics.fillStyle(0x475569, 0.8);
        this.graphics.beginPath();
        this.graphics.moveTo(0, -60);
        this.graphics.lineTo(50, 20);
        this.graphics.lineTo(-50, 20);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.fillStyle(0xf1f5f9, 0.9);
        this.graphics.beginPath();
        this.graphics.moveTo(0, -60);
        this.graphics.lineTo(15, -36);
        this.graphics.lineTo(-15, -36);
        this.graphics.closePath();
        this.graphics.fillPath();
        break;
      }

      default: {
        this.graphics.lineStyle(2, 0xa855f7, 0.8);
        this.graphics.strokeCircle(0, 0, 16);
        this.graphics.fillStyle(0x6366f1, 0.5);
        this.graphics.fillCircle(0, 0, 8);
        break;
      }
    }
  }
}
