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
  | 'crystal_tree'
  | 'nebula_willow'
  | 'space_bush'
  | 'bioluminescent_bush'
  | 'crystal_shrub'
  | 'bioluminescent_plant'
  | 'lunar_boulder'
  | 'satellite_dish'
  | 'candy_spire'
  | 'jelly_mound'
  | 'glowing_flower'
  | 'cosmic_fern'
  | 'fire_cactus'
  | 'ice_bloom';

export class ContextObject extends DichopticObject {
  public objectType: ContextObjectType;
  private graphics: Phaser.GameObjects.Graphics;
  private swayPhase: number = Math.random() * Math.PI * 2;
  private lastBounceTime: number = 0;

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

  public update(time: number, _delta: number): void {
    // Gentle sway in the space breeze for living flora & plants
    const livingFlora = [
      'glowing_flower',
      'cosmic_fern',
      'fire_cactus',
      'ice_bloom',
      'stardust_mushroom',
      'alien_spore_tree',
      'crystal_tree',
      'nebula_willow',
      'bioluminescent_plant',
      'bioluminescent_bush',
      'space_bush',
      'crystal_shrub',
      'tree',
    ];

    if (livingFlora.includes(this.objectType)) {
      const swayAngle = Math.sin(time * 0.003 + this.swayPhase) * 0.06;
      this.graphics.setRotation(swayAngle);
    }
  }

  public triggerBounce(time: number): void {
    if (time - this.lastBounceTime < 800) return;
    this.lastBounceTime = time;

    // Squishy spring bounce animation for 8-year-olds
    this.scene.tweens.add({
      targets: this.graphics,
      scaleY: 1.35,
      scaleX: 0.8,
      duration: 110,
      yoyo: true,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.graphics.setScale(1, 1);
      },
    });

    // Spawn floating magical sparkles/stars over plant
    const pos = this.getPosition();
    const icons = ['⭐', '🌸', '✨', '💫', '🍃', '💖'];
    const count = 3;

    for (let i = 0; i < count; i++) {
      const icon = Phaser.Utils.Array.GetRandom(icons);
      const offsetX = Phaser.Math.Between(-16, 16);
      const offsetY = Phaser.Math.Between(-25, -10);

      const sparkle = this.scene.add.text(pos.x + offsetX, pos.y + offsetY, icon, {
        fontSize: '14px',
      }).setOrigin(0.5).setDepth(280);

      this.scene.tweens.add({
        targets: sparkle,
        y: pos.y + offsetY - Phaser.Math.Between(30, 55),
        x: pos.x + offsetX + Phaser.Math.Between(-15, 15),
        alpha: 0,
        scale: 1.4,
        duration: Phaser.Math.Between(500, 800),
        ease: 'Cubic.easeOut',
        onComplete: () => sparkle.destroy(),
      });
    }
  }

  private drawObject(): void {
    this.graphics.clear();

    switch (this.objectType) {
      case 'crystal_rock': {
        // Ground shadow & vivid magenta-purple floor glow
        this.graphics.fillStyle(0x000000, 0.45);
        this.graphics.fillEllipse(0, 18, 42, 11);
        this.graphics.fillStyle(0xa855f7, 0.24);
        this.graphics.fillEllipse(0, 6, 52, 26);

        // Multi-spire glowing purple crystal cluster
        const shards = [
          { pts: [[-18, 14], [-22, -6], [-13, -14], [-8, 14]], fill: 0x7e22ce, hi: 0xd8b4fe },
          { pts: [[18, 14], [24, -4], [14, -12], [9, 14]], fill: 0x6b21a8, hi: 0xc084fc },
          { pts: [[-10, 16], [-12, -24], [-2, -28], [4, 16]], fill: 0x9333ea, hi: 0xf5d0fe },
          { pts: [[4, 16], [10, -22], [17, -15], [14, 16]], fill: 0xa855f7, hi: 0xe879f9 },
          { pts: [[-4, 17], [-3, -34], [5, -30], [7, 17]], fill: 0xc084fc, hi: 0xffffff },
        ];

        shards.forEach((s) => {
          this.graphics.fillStyle(s.fill, 0.96);
          this.graphics.beginPath();
          this.graphics.moveTo(s.pts[0][0], s.pts[0][1]);
          for (let i = 1; i < s.pts.length; i++) {
            this.graphics.lineTo(s.pts[i][0], s.pts[i][1]);
          }
          this.graphics.closePath();
          this.graphics.fillPath();

          this.graphics.lineStyle(1.6, s.hi, 0.92);
          this.graphics.strokePath();

          // Inner specular ridge line
          this.graphics.lineStyle(1.5, 0xffffff, 0.75);
          this.graphics.lineBetween(s.pts[1][0], s.pts[1][1], (s.pts[0][0] + s.pts[3][0]) * 0.5, s.pts[0][1] - 2);
        });

        // Crystal tip glints
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(-3, -33, 2.2);
        this.graphics.fillCircle(-12, -23, 1.8);
        this.graphics.fillCircle(10, -21, 1.8);
        break;
      }

      case 'stardust_mushroom': {
        // Soft purple/cyan bioluminescent ground aura
        this.graphics.fillStyle(0x000000, 0.42);
        this.graphics.fillEllipse(0, 16, 36, 9);
        this.graphics.fillStyle(0x6366f1, 0.24);
        this.graphics.fillEllipse(0, 4, 42, 22);

        const drawMush = (mx: number, my: number, capR: number, stemH: number, capColor: number) => {
          // Pale glowing stem
          this.graphics.fillStyle(0xc7d2fe, 0.95);
          this.graphics.fillRoundedRect(mx - capR * 0.24, my - stemH, capR * 0.48, stemH, 3);
          this.graphics.lineStyle(1.2, 0x4338ca, 0.85);
          this.graphics.strokeRoundedRect(mx - capR * 0.24, my - stemH, capR * 0.48, stemH, 3);

          // Glowing Dome Cap
          this.graphics.fillStyle(capColor, 0.96);
          this.graphics.beginPath();
          this.graphics.arc(mx, my - stemH, capR, Math.PI, 0, false);
          this.graphics.closePath();
          this.graphics.fillPath();
          this.graphics.lineStyle(1.8, 0xc4b5fd, 0.95);
          this.graphics.strokePath();

          // Luminous Cyan-White Spots
          this.graphics.fillStyle(0xe0f2fe, 0.95);
          this.graphics.fillCircle(mx - capR * 0.42, my - stemH - capR * 0.35, Math.max(1.8, capR * 0.16));
          this.graphics.fillCircle(mx + capR * 0.35, my - stemH - capR * 0.42, Math.max(1.5, capR * 0.14));
          this.graphics.fillCircle(mx, my - stemH - capR * 0.65, Math.max(1.8, capR * 0.15));
        };

        drawMush(-13, 14, 9, 14, 0x6366f1);
        drawMush(14, 15, 8, 12, 0x7c3aed);
        drawMush(0, 16, 14, 22, 0x8b5cf6);

        // Floating luminescent spores
        this.graphics.fillStyle(0x67e8f9, 0.85);
        this.graphics.fillCircle(-10, -24, 1.8);
        this.graphics.fillCircle(9, -28, 2);
        this.graphics.fillCircle(2, -32, 1.4);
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
        // Bioluminescent Electric-Blue Space Tree (Matching reference trees!)
        this.graphics.fillStyle(0x000000, 0.45);
        this.graphics.fillEllipse(0, 32, 48, 11);
        this.graphics.fillStyle(0x0284c7, 0.22);
        this.graphics.fillEllipse(0, 30, 56, 14);

        // Gnarled Dark Indigo/Slate Trunk & Root Flares
        this.graphics.fillStyle(0x1e293b, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(-13, 32);
        this.graphics.lineTo(-6, 12);
        this.graphics.lineTo(-7, -18);
        this.graphics.lineTo(7, -18);
        this.graphics.lineTo(6, 12);
        this.graphics.lineTo(13, 32);
        this.graphics.closePath();
        this.graphics.fillPath();

        // Branches reaching into canopy
        this.graphics.lineStyle(4, 0x1e293b, 1);
        this.graphics.lineBetween(0, -10, -18, -26);
        this.graphics.lineBetween(0, -12, 18, -26);

        // Subtle cyan sap highlights along trunk
        this.graphics.lineStyle(1.5, 0x38bdf8, 0.7);
        this.graphics.lineBetween(-3, -14, -5, 24);
        this.graphics.lineBetween(3, -10, 4, 22);

        // Ambient Electric-Blue Canopy Glow Halo
        this.graphics.fillStyle(0x0284c7, 0.24);
        this.graphics.fillCircle(0, -34, 42);

        // Deep Ocean Blue Back Foliage Cluster
        this.graphics.fillStyle(0x0369a1, 0.96);
        this.graphics.fillCircle(-18, -28, 20);
        this.graphics.fillCircle(18, -28, 20);
        this.graphics.fillCircle(0, -40, 26);

        // Mid Electric Cyan Canopy Cluster
        this.graphics.fillStyle(0x0ea5e9, 0.96);
        this.graphics.fillCircle(-14, -34, 16);
        this.graphics.fillCircle(14, -34, 16);
        this.graphics.fillCircle(0, -44, 22);

        // Bright Sky-Cyan Top Highlight Clusters
        this.graphics.fillStyle(0x38bdf8, 0.95);
        this.graphics.fillCircle(-8, -42, 12);
        this.graphics.fillCircle(10, -40, 11);
        this.graphics.fillCircle(0, -52, 14);

        // Crisp Bioluminescent Pixel Spark Dots in Foliage
        this.graphics.fillStyle(0xbae6fd, 0.95);
        this.graphics.fillCircle(-12, -46, 3.5);
        this.graphics.fillCircle(4, -54, 4);
        this.graphics.fillCircle(14, -42, 3);
        this.graphics.fillCircle(-20, -30, 3);

        // Floating Cyan Spore Droplets Beneath Canopy
        this.graphics.fillStyle(0x7dd3fc, 0.9);
        this.graphics.fillCircle(-16, -8, 2.2);
        this.graphics.fillCircle(17, -4, 2.2);
        this.graphics.fillCircle(-10, 6, 1.8);
        break;
      }

      case 'crystal_tree': {
        // Ground Shadow
        this.graphics.fillStyle(0x000000, 0.35);
        this.graphics.fillEllipse(0, 30, 36, 9);

        // Prism Crystal Trunk
        this.graphics.fillStyle(0x4c1d95, 0.95);
        this.graphics.lineStyle(2, 0x8b5cf6, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(-8, 30);
        this.graphics.lineTo(-4, -12);
        this.graphics.lineTo(4, -12);
        this.graphics.lineTo(8, 30);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // Faceted Crystal Leaves / Shards
        const shardColors = [0x06b6d4, 0x38bdf8, 0xa855f7, 0xf43f5e];
        const shards = [
          { x: 0, y: -45, r: 24, c: 0x38bdf8 },
          { x: -18, y: -28, r: 18, c: 0xa855f7 },
          { x: 18, y: -28, r: 18, c: 0x06b6d4 },
          { x: -10, y: -15, r: 14, c: 0xf43f5e },
          { x: 10, y: -15, r: 14, c: 0x38bdf8 },
        ];

        shards.forEach((s) => {
          this.graphics.fillStyle(s.c, 0.9);
          this.graphics.lineStyle(2, 0xffffff, 0.8);
          this.graphics.beginPath();
          this.graphics.moveTo(s.x, s.y - s.r);
          this.graphics.lineTo(s.x + s.r * 0.8, s.y);
          this.graphics.lineTo(s.x, s.y + s.r * 0.8);
          this.graphics.lineTo(s.x - s.r * 0.8, s.y);
          this.graphics.closePath();
          this.graphics.fillPath();
          this.graphics.strokePath();
        });

        // Sparkle points
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(0, -45, 3.5);
        this.graphics.fillCircle(-18, -28, 3);
        this.graphics.fillCircle(18, -28, 3);
        break;
      }

      case 'nebula_willow': {
        // Shadow
        this.graphics.fillStyle(0x000000, 0.35);
        this.graphics.fillEllipse(0, 32, 44, 10);

        // Twisted Dark Wood Trunk
        this.graphics.fillStyle(0x311b92, 1);
        this.graphics.fillRect(-7, -8, 14, 40);
        this.graphics.lineStyle(2, 0x673ab7, 1);
        this.graphics.strokeRect(-7, -8, 14, 40);

        // Nebula Cloud Canopy Base
        this.graphics.fillStyle(0x881337, 0.85);
        this.graphics.fillCircle(0, -32, 32);
        this.graphics.fillStyle(0xd946ef, 0.85);
        this.graphics.fillCircle(0, -35, 26);

        // Drooping Glowing Vine Strands
        this.graphics.lineStyle(2.5, 0xf472b6, 0.9);
        for (let vx = -22; vx <= 22; vx += 7) {
          const dropY = -15 + (Math.abs(vx) % 3) * 8;
          this.graphics.beginPath();
          this.graphics.moveTo(vx, -30);
          this.graphics.lineTo(vx + (vx > 0 ? 3 : -3), dropY);
          this.graphics.strokePath();

          this.graphics.fillStyle(0xffffff, 0.95);
          this.graphics.fillCircle(vx + (vx > 0 ? 3 : -3), dropY, 2.5);
        }
        break;
      }

      case 'space_bush': {
        // Ground Shadow
        this.graphics.fillStyle(0x000000, 0.35);
        this.graphics.fillEllipse(0, 12, 36, 9);

        // Outer Dark Foliage Base
        this.graphics.fillStyle(0x064e3b, 0.95);
        this.graphics.fillCircle(-12, 0, 15);
        this.graphics.fillCircle(12, 0, 15);
        this.graphics.fillCircle(0, -8, 18);

        // Inner Vibrant Teal/Emerald Bush Lobes
        this.graphics.fillStyle(0x059669, 0.95);
        this.graphics.fillCircle(-10, -2, 13);
        this.graphics.fillCircle(10, -2, 13);
        this.graphics.fillStyle(0x10b981, 0.98);
        this.graphics.fillCircle(0, -10, 15);
        this.graphics.lineStyle(2, 0x34d399, 1);
        this.graphics.strokeCircle(0, -10, 15);

        // Glowing Neon Berries / Buds
        this.graphics.fillStyle(0xf59e0b, 1);
        this.graphics.fillCircle(-10, -14, 4);
        this.graphics.fillCircle(8, -12, 4.5);
        this.graphics.fillStyle(0xec4899, 1);
        this.graphics.fillCircle(2, -18, 4);
        this.graphics.fillCircle(-5, -4, 3.5);

        // Highlight glints
        this.graphics.fillStyle(0xffffff, 0.95);
        this.graphics.fillCircle(-11, -15, 1.5);
        this.graphics.fillCircle(7, -13, 1.5);
        break;
      }

      case 'bioluminescent_bush': {
        // Ground Shadow
        this.graphics.fillStyle(0x000000, 0.35);
        this.graphics.fillEllipse(0, 12, 38, 9);

        // Deep Violet / Magenta Bush Body
        this.graphics.fillStyle(0x701a75, 0.95);
        this.graphics.fillCircle(-11, 2, 14);
        this.graphics.fillCircle(11, 2, 14);
        this.graphics.fillStyle(0xa21caf, 0.98);
        this.graphics.fillCircle(0, -8, 17);
        this.graphics.lineStyle(2, 0xe879f9, 1);
        this.graphics.strokeCircle(0, -8, 17);

        // Glowing Cyan Antenna Fronds
        this.graphics.lineStyle(2.5, 0x38bdf8, 0.95);
        this.graphics.lineBetween(-10, -12, -18, -26);
        this.graphics.lineBetween(0, -14, 0, -30);
        this.graphics.lineBetween(10, -12, 18, -26);

        // Antenna Light Bulbs
        this.graphics.fillStyle(0x38bdf8, 1);
        this.graphics.fillCircle(-18, -26, 4.5);
        this.graphics.fillCircle(0, -30, 5.5);
        this.graphics.fillCircle(18, -26, 4.5);
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(-18, -27, 2);
        this.graphics.fillCircle(0, -31, 2.5);
        this.graphics.fillCircle(18, -27, 2);
        break;
      }

      case 'crystal_shrub': {
        // Ground Shadow & Violet Aura
        this.graphics.fillStyle(0x000000, 0.4);
        this.graphics.fillEllipse(0, 10, 36, 8);
        this.graphics.fillStyle(0xa855f7, 0.2);
        this.graphics.fillEllipse(0, 0, 40, 18);

        // Dark Foliage Base
        this.graphics.fillStyle(0x312e81, 0.95);
        this.graphics.fillCircle(-10, 2, 11);
        this.graphics.fillCircle(10, 2, 11);
        this.graphics.fillStyle(0x4338ca, 0.95);
        this.graphics.fillCircle(0, -3, 13);

        // Sprouting Glowing Magenta & Cyan Crystal Blades
        const crystals = [
          { x: -12, y: -5, w: 7, h: 20, color: 0xa855f7 },
          { x: -4, y: -9, w: 9, h: 26, color: 0xc084fc },
          { x: 5, y: -7, w: 8, h: 22, color: 0x38bdf8 },
          { x: 13, y: -3, w: 6, h: 16, color: 0xe879f9 },
        ];

        crystals.forEach((c) => {
          this.graphics.fillStyle(c.color, 0.96);
          this.graphics.lineStyle(1.4, 0xf5d0fe, 0.95);
          this.graphics.beginPath();
          this.graphics.moveTo(c.x, c.y);
          this.graphics.lineTo(c.x + c.w / 2, c.y - c.h);
          this.graphics.lineTo(c.x + c.w, c.y);
          this.graphics.closePath();
          this.graphics.fillPath();
          this.graphics.strokePath();
        });
        break;
      }

      case 'tree': {
        // Bioluminescent Teal-Blue Space Pine / Willow Tree
        this.graphics.fillStyle(0x000000, 0.4);
        this.graphics.fillEllipse(0, 28, 36, 9);
        this.graphics.fillStyle(0x0284c7, 0.18);
        this.graphics.fillEllipse(0, 26, 44, 12);

        // Dark Slate Trunk
        this.graphics.fillStyle(0x1e293b, 1);
        this.graphics.fillRect(-5, 0, 10, 28);
        this.graphics.lineStyle(1.5, 0x38bdf8, 0.85);
        this.graphics.strokeRect(-5, 0, 10, 28);

        // 3 Stacked Layered Neon Blue/Teal Cones
        const tiers = [
          { y: 6, w: 48, h: 22, color: 0x0369a1 },
          { y: -10, w: 40, h: 22, color: 0x0284c7 },
          { y: -26, w: 30, h: 24, color: 0x38bdf8 },
        ];

        tiers.forEach((t) => {
          this.graphics.fillStyle(t.color, 0.96);
          this.graphics.lineStyle(1.8, 0xbae6fd, 0.92);
          this.graphics.beginPath();
          this.graphics.moveTo(0, t.y - t.h);
          this.graphics.lineTo(t.w / 2, t.y);
          this.graphics.lineTo(-t.w / 2, t.y);
          this.graphics.closePath();
          this.graphics.fillPath();
          this.graphics.strokePath();
        });

        // Glowing Star Tip
        this.graphics.fillStyle(0x7dd3fc, 0.5);
        this.graphics.fillCircle(0, -52, 8);
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(0, -52, 3.5);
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

      case 'glowing_flower': {
        // Shadow
        this.graphics.fillStyle(0x000000, 0.3);
        this.graphics.fillEllipse(0, 10, 24, 6);

        // Stem & leaves
        this.graphics.lineStyle(3, 0x10b981, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(0, 10);
        this.graphics.lineTo(0, -12);
        this.graphics.strokePath();

        this.graphics.fillStyle(0x34d399, 1);
        this.graphics.fillEllipse(-8, 2, 10, 5);
        this.graphics.fillEllipse(8, 0, 10, 5);

        // Petals
        const petalColors = [0xec4899, 0xf43f5e, 0x38bdf8, 0xa855f7, 0xfde047];
        for (let i = 0; i < 5; i++) {
          const angle = (i * Math.PI * 2) / 5;
          const px = Math.cos(angle) * 11;
          const py = -16 + Math.sin(angle) * 11;
          this.graphics.fillStyle(petalColors[i % petalColors.length], 0.95);
          this.graphics.fillCircle(px, py, 7);
          this.graphics.lineStyle(1.5, 0xffffff, 0.9);
          this.graphics.strokeCircle(px, py, 7);
        }

        // Center Core
        this.graphics.fillStyle(0xfde047, 1);
        this.graphics.fillCircle(0, -16, 6);
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(-2, -18, 2);
        break;
      }

      case 'cosmic_fern': {
        // Shadow
        this.graphics.fillStyle(0x000000, 0.3);
        this.graphics.fillEllipse(0, 8, 28, 6);

        // Curving fronds
        const frondAngles = [-0.6, -0.3, 0, 0.3, 0.6];
        frondAngles.forEach((ang) => {
          this.graphics.lineStyle(3, 0x06b6d4, 0.9);
          const endX = Math.sin(ang) * 26;
          const endY = -Math.cos(ang) * 22;
          this.graphics.lineBetween(0, 8, endX, endY);

          // Leaves on frond
          this.graphics.fillStyle(0x38bdf8, 0.95);
          this.graphics.fillCircle(endX, endY, 4);
          this.graphics.fillCircle(endX * 0.7, endY * 0.7 + 2, 3);
          this.graphics.fillCircle(endX * 0.4, endY * 0.4 + 4, 2.5);
        });
        break;
      }

      case 'fire_cactus': {
        // Shadow
        this.graphics.fillStyle(0x000000, 0.35);
        this.graphics.fillEllipse(0, 14, 26, 7);

        // Cactus Trunk
        this.graphics.fillStyle(0xef4444, 0.95);
        this.graphics.fillRoundedRect(-10, -26, 20, 38, 8);
        this.graphics.lineStyle(2, 0xf97316, 1);
        this.graphics.strokeRoundedRect(-10, -26, 20, 38, 8);

        // Side Arm
        this.graphics.fillStyle(0xf97316, 0.95);
        this.graphics.fillRoundedRect(-18, -16, 10, 16, 4);
        this.graphics.fillRoundedRect(8, -20, 10, 18, 4);

        // Flaming Flower Top
        this.graphics.fillStyle(0xfde047, 1);
        this.graphics.fillCircle(0, -30, 7);
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(0, -30, 3);
        break;
      }

      case 'ice_bloom': {
        // Shadow
        this.graphics.fillStyle(0x000000, 0.3);
        this.graphics.fillEllipse(0, 10, 26, 6);

        // Crystalline Petals
        for (let i = 0; i < 6; i++) {
          const angle = (i * Math.PI * 2) / 6;
          const px = Math.cos(angle) * 14;
          const py = -10 + Math.sin(angle) * 14;

          this.graphics.fillStyle(0x38bdf8, 0.9);
          this.graphics.lineStyle(1.5, 0xe0f2fe, 1);
          this.graphics.beginPath();
          this.graphics.moveTo(0, -10);
          this.graphics.lineTo(px, py);
          this.graphics.lineTo(px * 0.5 + 3, py * 0.5 - 3);
          this.graphics.closePath();
          this.graphics.fillPath();
          this.graphics.strokePath();
        }

        // Center Ice Orb
        this.graphics.fillStyle(0xe0f2fe, 1);
        this.graphics.fillCircle(0, -10, 6);
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(-2, -12, 2.5);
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
