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
    // All game objects are visible by BOTH eyes (channel = 'BOTH')
    const targetChannel = channel || 'BOTH';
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

    const size = 22; // Sleek, refined compact size for therapeutic crystals

    // Ground Shadow & Glowing Energy Aura Pedestal under floating crystal
    this.graphics.fillStyle(0x000000, 0.45);
    this.graphics.fillEllipse(0, size + 4, 34, 9);
    this.graphics.fillStyle(0x38bdf8, 0.25);
    this.graphics.fillEllipse(0, size + 4, 26, 7);
    this.graphics.lineStyle(1.5, 0x38bdf8, 0.6);
    this.graphics.strokeEllipse(0, size + 4, 26, 7);

    switch (this.shapeType) {
      case 'star': {
        // --- 3D PRISMATIC CRYSTAL STAR ---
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

        // 1. Heavy Dark Backing Silhouette (High-Contrast Separation for Amblyopic Eye)
        this.graphics.lineStyle(9, 0x000000, 1);
        this.graphics.fillStyle(0x000000, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(polyPoints[0].x, polyPoints[0].y);
        for (let i = 1; i < polyPoints.length; i++) {
          this.graphics.lineTo(polyPoints[i].x, polyPoints[i].y);
        }
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // 2. Faceted 3D Crystal Triangles radiating from center (0,0)
        const facetFills = [0xffffff, 0xe0f2fe, 0xffffff, 0xbae6fd, 0xffffff, 0x7dd3fc, 0xffffff, 0xe0f2fe, 0xffffff, 0x38bdf8];

        for (let i = 0; i < polyPoints.length; i++) {
          const p1 = polyPoints[i];
          const p2 = polyPoints[(i + 1) % polyPoints.length];
          const fill = facetFills[i % facetFills.length];

          this.graphics.fillStyle(fill, 1);
          this.graphics.beginPath();
          this.graphics.moveTo(0, 0);
          this.graphics.lineTo(p1.x, p1.y);
          this.graphics.lineTo(p2.x, p2.y);
          this.graphics.closePath();
          this.graphics.fillPath();

          // Black facet seam lines
          this.graphics.lineStyle(2, 0x000000, 0.9);
          this.graphics.strokePath();
        }

        // Outer Bright White Border Pass
        this.graphics.lineStyle(3, 0xffffff, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(polyPoints[0].x, polyPoints[0].y);
        for (let i = 1; i < polyPoints.length; i++) {
          this.graphics.lineTo(polyPoints[i].x, polyPoints[i].y);
        }
        this.graphics.closePath();
        this.graphics.strokePath();

        // Glowing Central Power Gem Core
        this.graphics.fillStyle(0x000000, 1);
        this.graphics.fillCircle(0, 0, 11);
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(0, 0, 8);
        this.graphics.lineStyle(2, 0x000000, 1);
        this.graphics.strokeCircle(0, 0, 8);
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(-2, -2, 3);

        // Tip Sparkles
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(0, -outerRadius - 4, 3);
        this.graphics.fillCircle(outerRadius + 4, 0, 2.5);
        this.graphics.fillCircle(-outerRadius - 4, 0, 2.5);
        break;
      }

      case 'gem': {
        // --- IMPERIAL CUT BRILLIANT DIAMOND ---
        const w = size * 1.1;
        const topW = size * 0.7;
        const topY = -size * 0.65;
        const midY = -size * 0.1;
        const botY = size * 1.15;

        // 1. Dark Backing Silhouette
        this.graphics.lineStyle(9, 0x000000, 1);
        this.graphics.fillStyle(0x000000, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(-topW, topY);
        this.graphics.lineTo(topW, topY);
        this.graphics.lineTo(w, midY);
        this.graphics.lineTo(0, botY);
        this.graphics.lineTo(-w, midY);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // 2. Crown Table Facet (Top Flat Center)
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(-topW * 0.6, topY);
        this.graphics.lineTo(topW * 0.6, topY);
        this.graphics.lineTo(topW * 0.45, midY);
        this.graphics.lineTo(-topW * 0.45, midY);
        this.graphics.closePath();
        this.graphics.fillPath();

        // Left Crown Facet
        this.graphics.fillStyle(0xe0f2fe, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(-topW, topY);
        this.graphics.lineTo(-topW * 0.6, topY);
        this.graphics.lineTo(-topW * 0.45, midY);
        this.graphics.lineTo(-w, midY);
        this.graphics.closePath();
        this.graphics.fillPath();

        // Right Crown Facet
        this.graphics.fillStyle(0xbae6fd, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(topW * 0.6, topY);
        this.graphics.lineTo(topW, topY);
        this.graphics.lineTo(w, midY);
        this.graphics.lineTo(topW * 0.45, midY);
        this.graphics.closePath();
        this.graphics.fillPath();

        // Lower Pavilion Center Facet
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(-topW * 0.45, midY);
        this.graphics.lineTo(topW * 0.45, midY);
        this.graphics.lineTo(0, botY);
        this.graphics.closePath();
        this.graphics.fillPath();

        // Lower Pavilion Left Facet
        this.graphics.fillStyle(0x7dd3fc, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(-w, midY);
        this.graphics.lineTo(-topW * 0.45, midY);
        this.graphics.lineTo(0, botY);
        this.graphics.closePath();
        this.graphics.fillPath();

        // Lower Pavilion Right Facet
        this.graphics.fillStyle(0x38bdf8, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(topW * 0.45, midY);
        this.graphics.lineTo(w, midY);
        this.graphics.lineTo(0, botY);
        this.graphics.closePath();
        this.graphics.fillPath();

        // Crisp Black Seam Lines
        this.graphics.lineStyle(2, 0x000000, 0.95);
        this.graphics.lineBetween(-topW, topY, topW, topY);
        this.graphics.lineBetween(-topW, topY, -w, midY);
        this.graphics.lineBetween(topW, topY, w, midY);
        this.graphics.lineBetween(-w, midY, w, midY);
        this.graphics.lineBetween(-w, midY, 0, botY);
        this.graphics.lineBetween(w, midY, 0, botY);
        this.graphics.lineBetween(-topW * 0.6, topY, -topW * 0.45, midY);
        this.graphics.lineBetween(topW * 0.6, topY, topW * 0.45, midY);
        this.graphics.lineBetween(-topW * 0.45, midY, 0, botY);
        this.graphics.lineBetween(topW * 0.45, midY, 0, botY);

        // Specular Glare Reflection Streak
        this.graphics.fillStyle(0xffffff, 0.95);
        this.graphics.beginPath();
        this.graphics.moveTo(-topW * 0.4, topY + 3);
        this.graphics.lineTo(0, topY + 3);
        this.graphics.lineTo(-topW * 0.2, midY - 3);
        this.graphics.closePath();
        this.graphics.fillPath();

        // Glowing Core Ring
        this.graphics.fillStyle(0x000000, 1);
        this.graphics.fillCircle(0, midY, 7);
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(0, midY, 4.5);
        break;
      }

      case 'diamond': {
        // --- CRYSTAL SPIRE CLUSTER (BIPYRAMIDAL) ---
        // 1. Dark Backing Cluster
        this.graphics.lineStyle(9, 0x000000, 1);
        this.graphics.fillStyle(0x000000, 1);

        // Main Center Spire Base
        this.graphics.beginPath();
        this.graphics.moveTo(0, -size * 1.35);
        this.graphics.lineTo(size * 0.8, -size * 0.1);
        this.graphics.lineTo(0, size * 1.3);
        this.graphics.lineTo(-size * 0.8, -size * 0.1);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // Left Flanking Shard
        this.graphics.beginPath();
        this.graphics.moveTo(-size * 1.1, -size * 0.5);
        this.graphics.lineTo(-size * 0.4, -size * 0.8);
        this.graphics.lineTo(-size * 0.5, size * 0.6);
        this.graphics.lineTo(-size * 1.2, size * 0.4);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // Right Flanking Shard
        this.graphics.beginPath();
        this.graphics.moveTo(size * 1.1, -size * 0.5);
        this.graphics.lineTo(size * 0.4, -size * 0.8);
        this.graphics.lineTo(size * 0.5, size * 0.6);
        this.graphics.lineTo(size * 1.2, size * 0.4);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // 2. Fills for Flanking Shards
        this.graphics.fillStyle(0x7dd3fc, 1); // Left Shard
        this.graphics.beginPath();
        this.graphics.moveTo(-size * 1.1, -size * 0.5);
        this.graphics.lineTo(-size * 0.4, -size * 0.8);
        this.graphics.lineTo(-size * 0.5, size * 0.6);
        this.graphics.lineTo(-size * 1.2, size * 0.4);
        this.graphics.closePath();
        this.graphics.fillPath();

        this.graphics.fillStyle(0x38bdf8, 1); // Right Shard
        this.graphics.beginPath();
        this.graphics.moveTo(size * 1.1, -size * 0.5);
        this.graphics.lineTo(size * 0.4, -size * 0.8);
        this.graphics.lineTo(size * 0.5, size * 0.6);
        this.graphics.lineTo(size * 1.2, size * 0.4);
        this.graphics.closePath();
        this.graphics.fillPath();

        // Main Spire Left Facet (Light Pure White)
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(0, -size * 1.3);
        this.graphics.lineTo(0, size * 1.25);
        this.graphics.lineTo(-size * 0.75, -size * 0.1);
        this.graphics.closePath();
        this.graphics.fillPath();

        // Main Spire Right Facet (Icy Cyan)
        this.graphics.fillStyle(0xe0f2fe, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(0, -size * 1.3);
        this.graphics.lineTo(0, size * 1.25);
        this.graphics.lineTo(size * 0.75, -size * 0.1);
        this.graphics.closePath();
        this.graphics.fillPath();

        // Crisp Black Seams
        this.graphics.lineStyle(2, 0x000000, 0.95);
        this.graphics.lineBetween(0, -size * 1.3, 0, size * 1.25);
        this.graphics.lineBetween(0, -size * 1.3, -size * 0.75, -size * 0.1);
        this.graphics.lineBetween(0, -size * 1.3, size * 0.75, -size * 0.1);
        this.graphics.lineBetween(-size * 0.75, -size * 0.1, 0, size * 1.25);
        this.graphics.lineBetween(size * 0.75, -size * 0.1, 0, size * 1.25);

        // Core Focal Ring & Glint Sparkles
        this.graphics.lineStyle(3, 0x000000, 1);
        this.graphics.strokeCircle(0, -size * 0.1, 9);
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(0, -size * 0.1, 5.5);

        this.graphics.fillCircle(0, -size * 1.35, 3.5);
        this.graphics.fillCircle(-size * 1.1, -size * 0.5, 2.5);
        this.graphics.fillCircle(size * 1.1, -size * 0.5, 2.5);
        break;
      }

      case 'triangle': {
        // --- SACRED PRISM TETRAHEDRON ---
        // 1. Dark Backing
        this.graphics.lineStyle(9, 0x000000, 1);
        this.graphics.fillStyle(0x000000, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(0, -size * 1.2);
        this.graphics.lineTo(size * 1.1, size * 0.9);
        this.graphics.lineTo(-size * 1.1, size * 0.9);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // 3 Facet Faces meeting at central Apex (0, -size*0.1)
        const apexX = 0;
        const apexY = -size * 0.1;

        // Top Face (Pure White)
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(0, -size * 1.15);
        this.graphics.lineTo(size * 1.05, size * 0.85);
        this.graphics.lineTo(apexX, apexY);
        this.graphics.closePath();
        this.graphics.fillPath();

        // Left Face (Icy Sky Blue)
        this.graphics.fillStyle(0xe0f2fe, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(0, -size * 1.15);
        this.graphics.lineTo(-size * 1.05, size * 0.85);
        this.graphics.lineTo(apexX, apexY);
        this.graphics.closePath();
        this.graphics.fillPath();

        // Bottom Face (Cyan Prism)
        this.graphics.fillStyle(0x38bdf8, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(-size * 1.05, size * 0.85);
        this.graphics.lineTo(size * 1.05, size * 0.85);
        this.graphics.lineTo(apexX, apexY);
        this.graphics.closePath();
        this.graphics.fillPath();

        // Black Facet Ribs
        this.graphics.lineStyle(2, 0x000000, 0.95);
        this.graphics.lineBetween(0, -size * 1.15, apexX, apexY);
        this.graphics.lineBetween(-size * 1.05, size * 0.85, apexX, apexY);
        this.graphics.lineBetween(size * 1.05, size * 0.85, apexX, apexY);

        // Glowing Eye Rune in Center
        this.graphics.fillStyle(0x000000, 1);
        this.graphics.fillCircle(apexX, apexY, 8);
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(apexX, apexY, 5);
        break;
      }

      default: {
        // --- CELESTIAL CRYSTAL ORB & ARMILLARY RINGS ---
        // 1. Dark Backing Circle & Ring
        this.graphics.fillStyle(0x000000, 1);
        this.graphics.fillCircle(0, 0, size * 1.1);
        this.graphics.lineStyle(9, 0x000000, 1);
        this.graphics.strokeEllipse(0, 0, size * 1.4, size * 0.6);

        // 2. Outer Orbital Ring
        this.graphics.lineStyle(3, 0x38bdf8, 1);
        this.graphics.strokeEllipse(0, 0, size * 1.4, size * 0.6);

        // 3. Central Sphere Body
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(0, 0, size * 0.85);
        this.graphics.lineStyle(2.5, 0x000000, 1);
        this.graphics.strokeCircle(0, 0, size * 0.85);

        // Inner Power Core
        this.graphics.fillStyle(0x000000, 1);
        this.graphics.fillCircle(0, 0, size * 0.45);
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(-2, -2, size * 0.25);

        // Specular Curve Arc Highlight
        this.graphics.lineStyle(2, 0xffffff, 1);
        this.graphics.beginPath();
        this.graphics.arc(0, 0, size * 0.68, Math.PI * 1.1, Math.PI * 1.6);
        this.graphics.strokePath();

        // Cardinal Crystal Satellites
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(-size * 0.7, 0, 3.5);
        this.graphics.fillCircle(size * 0.7, 0, 3.5);
        this.graphics.fillCircle(0, -size * 0.7, 3.5);
        this.graphics.fillCircle(0, size * 0.7, 3.5);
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
