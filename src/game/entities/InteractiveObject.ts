import Phaser from 'phaser';
import { VisualChannel } from '../../types';
import { DichopticObject } from './DichopticObject';
import { GameConfig } from '../config/GameConfig';

export type InteractiveObjectType =
  | 'power_cell'
  | 'power_socket'
  | 'energy_gate'
  | 'spaceship_beacon'
  | 'teleport_pad';

export class InteractiveObject extends DichopticObject {
  public objectId: string;
  public objectType: InteractiveObjectType;
  public label: string;
  public isActivated: boolean = false;
  public shipOffsetY: number = 0;

  private graphics: Phaser.GameObjects.Graphics;
  private promptBg: Phaser.GameObjects.Rectangle;
  private promptText: Phaser.GameObjects.Text;
  private animTimer: number = 0;

  constructor(
    scene: Phaser.Scene,
    id: string,
    x: number,
    y: number,
    type: InteractiveObjectType,
    label: string,
    channel?: VisualChannel
  ) {
    // All objects are visible by BOTH eyes
    const targetChannel: VisualChannel = channel || 'BOTH';

    super(scene, x, y, targetChannel);
    this.objectId = id;
    this.objectType = type;
    this.label = label;

    this.graphics = scene.add.graphics();
    this.container.add(this.graphics);

    // Prompt badge above object - High Luminance White Badge for Dichoptic Eye Clarity
    this.promptBg = scene.add.rectangle(0, -85, 210, 30, 0xffffff, 0.98);
    this.promptBg.setStrokeStyle(2.5, 0x000000);
    this.promptText = scene.add.text(0, -85, label, {
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#0284c7',
    }).setOrigin(0.5);

    // Make deposit station prompt visible by default
    if (type === 'power_socket') {
      this.promptBg.setVisible(true);
      this.promptText.setVisible(true);
    } else {
      this.promptBg.setVisible(false);
      this.promptText.setVisible(false);
    }

    this.container.add([this.promptBg, this.promptText]);

    this.drawObject(0);
  }

  public setPromptVisible(visible: boolean): void {
    if (this.objectType === 'power_socket') {
      this.promptBg.setVisible(true);
      this.promptText.setVisible(true);
    } else {
      this.promptBg.setVisible(visible);
      this.promptText.setVisible(visible);
    }
  }

  public update(delta: number): void {
    this.animTimer += delta * 0.004;
    this.drawObject(this.animTimer);
  }

  public setActivated(activated: boolean): void {
    this.isActivated = activated;
    this.drawObject(this.animTimer);
  }

  private drawObject(time: number): void {
    this.graphics.clear();

    switch (this.objectType) {
      case 'power_cell': {
        const pulse = 0.7 + Math.sin(time * 3) * 0.3;

        // Ground Shadow & High-Contrast Base Ring
        this.graphics.fillStyle(0x000000, 0.5);
        this.graphics.fillEllipse(0, 18, 34, 10);
        this.graphics.lineStyle(2, 0xffffff, 1);
        this.graphics.strokeEllipse(0, 18, 34, 10);

        // Ground Pedestal Stand (Pure White + Black Outline for Dichoptic Eye High Luminance)
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillRect(-12, 6, 24, 10);
        this.graphics.lineStyle(2, 0x000000, 1);
        this.graphics.strokeRect(-12, 6, 24, 10);

        // Pulsating Outer Aura Ring
        this.graphics.lineStyle(2.5, 0xfde047, pulse);
        this.graphics.strokeCircle(0, -6, 22 + pulse * 6);

        // Glass Capsule Outer (Pure White Body)
        this.graphics.fillStyle(0xffffff, 0.98);
        this.graphics.fillRoundedRect(-14, -22, 28, 30, 8);
        this.graphics.lineStyle(2.5, 0x000000, 1);
        this.graphics.strokeRoundedRect(-14, -22, 28, 30, 8);

        // Glowing Yellow Plasma Fluid Inside
        this.graphics.fillStyle(0xfde047, 1);
        this.graphics.fillRect(-10, -18, 20, 22);

        // Core White Spark Line
        this.graphics.lineStyle(2.5, 0xffffff, 1);
        this.graphics.lineBetween(-5, -12, 5, -8);
        this.graphics.lineBetween(5, -8, -2, -2);

        // Gold Terminals Top & Bottom
        this.graphics.fillStyle(0xf59e0b, 1);
        this.graphics.fillRect(-8, -26, 16, 5);
        this.graphics.fillRect(-8, 8, 16, 5);
        this.graphics.lineStyle(1.5, 0x000000, 1);
        this.graphics.strokeRect(-8, -26, 16, 5);
        this.graphics.strokeRect(-8, 8, 16, 5);
        break;
      }

      case 'power_socket': {
        const pulse = Math.sin(time * 4) * 0.5 + 0.5;

        // 1. Sky Launch Energy Beacon Beam (Shoots 280px up into the sky so the deposit station is visible from afar!)
        this.graphics.fillStyle(0xffffff, 0.18 + pulse * 0.08);
        this.graphics.fillRect(-24, -320, 48, 300);
        this.graphics.lineStyle(2, 0xfde047, 0.6 + pulse * 0.4);
        this.graphics.lineBetween(-24, -320, -24, -20);
        this.graphics.lineBetween(24, -320, 24, -20);

        // Rising Energy Rings along vertical beacon column
        for (let ring = 0; ring < 4; ring++) {
          const ringY = -20 - ((time * 90 + ring * 75) % 280);
          const ringAlpha = Math.max(0, 1 + ringY / 300);
          this.graphics.lineStyle(2.5, 0xffffff, ringAlpha);
          this.graphics.strokeEllipse(0, ringY, 44, 11);
        }

        // 2. Ground Shadow & Concentric Dichoptic Pulse Rings
        this.graphics.fillStyle(0x000000, 0.55);
        this.graphics.fillEllipse(0, 28, 104, 30);

        // Ground Pulse Rings Expanding Outwards
        this.graphics.lineStyle(2, 0xfde047, 0.8 - pulse * 0.5);
        this.graphics.strokeEllipse(0, 28, 80 + pulse * 30, 24 + pulse * 10);

        // 3. High-Luminance Sci-Fi Altar Base Platform (Pure White + Heavy Black Contour)
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillEllipse(0, 20, 88, 24);
        this.graphics.lineStyle(3, 0x000000, 1);
        this.graphics.strokeEllipse(0, 20, 88, 24);

        // Inner Tech Runes & Gold Ring
        this.graphics.lineStyle(2, 0xf59e0b, 1);
        this.graphics.strokeEllipse(0, 20, 64, 16);

        // 4. Twin Energy Pylons (Left & Right Power Towers)
        // Left Pylon
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillRoundedRect(-38, -36, 18, 52, 5);
        this.graphics.lineStyle(2.5, 0x000000, 1);
        this.graphics.strokeRoundedRect(-38, -36, 18, 52, 5);
        this.graphics.fillStyle(0xfde047, 1);
        this.graphics.fillRect(-34, -26, 10, 8);

        // Right Pylon
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillRoundedRect(20, -36, 18, 52, 5);
        this.graphics.lineStyle(2.5, 0x000000, 1);
        this.graphics.strokeRoundedRect(20, -36, 18, 52, 5);
        this.graphics.fillStyle(0xfde047, 1);
        this.graphics.fillRect(24, -26, 10, 8);

        // Electric Plasma Arc between twin pylons
        this.graphics.lineStyle(2.5, 0xffffff, 0.9);
        this.graphics.beginPath();
        this.graphics.moveTo(-29, -32);
        this.graphics.lineTo(-15, -38 + Math.sin(time * 12) * 5);
        this.graphics.lineTo(0, -32);
        this.graphics.lineTo(15, -38 - Math.sin(time * 12) * 5);
        this.graphics.lineTo(29, -32);
        this.graphics.strokePath();

        // 5. Central Receptacle Core & Floating Crystal Matrix
        if (this.isActivated) {
          // Powered Up State: Green & White Plasma Matrix
          this.graphics.fillStyle(0x10b981, 1);
          this.graphics.fillCircle(0, 0, 20);
          this.graphics.fillStyle(0xffffff, 1);
          this.graphics.fillCircle(0, 0, 12);
          this.graphics.lineStyle(3, 0x000000, 1);
          this.graphics.strokeCircle(0, 0, 20);

          // Energy Lightning Bolt
          this.graphics.fillStyle(0xfde047, 1);
          this.graphics.beginPath();
          this.graphics.moveTo(3, -12);
          this.graphics.lineTo(-7, 2);
          this.graphics.lineTo(1, 2);
          this.graphics.lineTo(-2, 12);
          this.graphics.lineTo(7, -2);
          this.graphics.lineTo(-1, -2);
          this.graphics.closePath();
          this.graphics.fillPath();
        } else {
          // Waiting for Energy State: High-Contrast Receptacle Slot
          this.graphics.fillStyle(0x000000, 1);
          this.graphics.fillCircle(0, 0, 22);
          this.graphics.fillStyle(0xffffff, 1);
          this.graphics.fillCircle(0, 0, 16);
          this.graphics.lineStyle(2.5, 0x000000, 1);
          this.graphics.strokeCircle(0, 0, 22);

          // Hovering Floating Energy Crystal Matrix Diamond above slot
          const cryY = -12 + Math.sin(time * 5) * 6;
          this.graphics.fillStyle(0xfde047, 1);
          this.graphics.beginPath();
          this.graphics.moveTo(0, cryY - 14);
          this.graphics.lineTo(11, cryY);
          this.graphics.lineTo(0, cryY + 14);
          this.graphics.lineTo(-11, cryY);
          this.graphics.closePath();
          this.graphics.fillPath();
          this.graphics.lineStyle(2, 0x000000, 1);
          this.graphics.strokePath();

          // High Luminance Inner Facet Highlight
          this.graphics.fillStyle(0xffffff, 1);
          this.graphics.fillTriangle(0, cryY - 14, 6, cryY, 0, cryY);

          // 6. Floating Downward Deposit Arrow ("DEPOSITAR AQUÍ")
          const arrowY = -58 + Math.sin(time * 7) * 7;
          this.graphics.fillStyle(0xffffff, 1);
          this.graphics.fillTriangle(-14, arrowY - 10, 14, arrowY - 10, 0, arrowY + 8);
          this.graphics.lineStyle(2, 0x000000, 1);
          this.graphics.strokeTriangle(-14, arrowY - 10, 14, arrowY - 10, 0, arrowY + 8);
          this.graphics.fillStyle(0xfde047, 1);
          this.graphics.fillTriangle(-8, arrowY - 8, 8, arrowY - 8, 0, arrowY + 4);
        }
        break;
      }

      case 'energy_gate': {
        // Gate Heavy Posts
        this.graphics.fillStyle(0x0f172a, 1);
        this.graphics.fillRect(-45, -45, 18, 90);
        this.graphics.fillRect(27, -45, 18, 90);
        this.graphics.lineStyle(2, 0x38bdf8, 1);
        this.graphics.strokeRect(-45, -45, 18, 90);
        this.graphics.strokeRect(27, -45, 18, 90);

        // Post Status Lenses
        this.graphics.fillStyle(this.isActivated ? 0x10b981 : 0xef4444, 1);
        this.graphics.fillCircle(-36, -35, 5);
        this.graphics.fillCircle(36, -35, 5);

        if (!this.isActivated) {
          // Energetic Laser Barrier
          const alpha = 0.6 + Math.sin(time * 4) * 0.35;
          this.graphics.fillStyle(0x38bdf8, alpha * 0.35);
          this.graphics.fillRect(-27, -40, 54, 80);

          this.graphics.lineStyle(2.5, 0x38bdf8, alpha);
          for (let y = -35; y <= 35; y += 12) {
            this.graphics.lineBetween(-27, y, 27, y);
          }
          // Center Energy Core Lock
          this.graphics.fillStyle(0xef4444, 1);
          this.graphics.fillCircle(0, 0, 10);
          this.graphics.lineStyle(2, 0xffffff, 1);
          this.graphics.strokeCircle(0, 0, 10);
        } else {
          // Open Gate Particles / Glow Top
          this.graphics.fillStyle(0x10b981, 0.9);
          this.graphics.fillCircle(-36, -35, 6);
          this.graphics.fillCircle(36, -35, 6);
        }
        break;
      }

      case 'spaceship_beacon': {
        const pulse = Math.sin(time * 3.5) * 0.5 + 0.5;
        const sy = this.shipOffsetY;
        const isFlying = Math.abs(sy) > 2;

        // 1. Soft Ambient Ground Pad Glow (no tall box obscuring Base Camp sign)
        this.graphics.fillStyle(0x0284c7, 0.16 + pulse * 0.08);
        this.graphics.fillEllipse(0, 16, 152, 40);
        this.graphics.fillStyle(0x38bdf8, 0.12 + pulse * 0.06);
        this.graphics.fillEllipse(0, 16, 128, 32);

        // 2. Electric-Cyan Circular Holo-Landing Pad
        this.graphics.fillStyle(0x0b1528, 0.96);
        this.graphics.fillEllipse(0, 15, 118, 28);
        this.graphics.lineStyle(3.5, 0x38bdf8, 1);
        this.graphics.strokeEllipse(0, 15, 118, 28);

        // Inner Concentric Holo Rings & Pad Rim Nodes
        this.graphics.lineStyle(2, 0x7dd3fc, 0.75 + pulse * 0.25);
        this.graphics.strokeEllipse(0, 15, 92, 20);
        this.graphics.lineStyle(1.5, 0x0284c7, 0.9);
        this.graphics.strokeEllipse(0, 15, 62, 13);

        // Holo Pad Rim Glow Nodes
        this.graphics.fillStyle(0x38bdf8, 1);
        this.graphics.fillCircle(-54, 15, 3.5);
        this.graphics.fillCircle(54, 15, 3.5);
        this.graphics.fillCircle(-28, 26, 2.8);
        this.graphics.fillCircle(28, 26, 2.8);
        this.graphics.fillStyle(0x10b981, 1);
        this.graphics.fillCircle(0, 28, 3.5);

        // 3. Thruster Exhaust Flames (subtle idle glow on pad, huge flame during takeoff/landing)
        if (isFlying) {
          const flameLen = 36 + Math.sin(time * 22) * 10;
          this.graphics.fillStyle(0xef4444, 0.92);
          this.graphics.fillTriangle(-14, 10 + sy, 0, 10 + sy + flameLen * 1.35, 14, 10 + sy);
          this.graphics.fillStyle(0xf59e0b, 0.96);
          this.graphics.fillTriangle(-10, 10 + sy, 0, 10 + sy + flameLen, 10, 10 + sy);
          this.graphics.fillStyle(0xfde047, 1);
          this.graphics.fillTriangle(-5, 10 + sy, 0, 10 + sy + flameLen * 0.6, 5, 10 + sy);
        }

        // 4. Swept Cobalt-Blue Stabilizer Fins with Crisp Dark Outline
        // Left Fin
        this.graphics.fillStyle(0x2563eb, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(-20, -24 + sy);
        this.graphics.lineTo(-42, 6 + sy);
        this.graphics.lineTo(-34, 12 + sy);
        this.graphics.lineTo(-18, 6 + sy);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.lineStyle(2.5, 0x090d16, 1);
        this.graphics.strokePath();

        // Right Fin
        this.graphics.fillStyle(0x1d4ed8, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(20, -24 + sy);
        this.graphics.lineTo(42, 6 + sy);
        this.graphics.lineTo(34, 12 + sy);
        this.graphics.lineTo(18, 6 + sy);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.lineStyle(2.5, 0x090d16, 1);
        this.graphics.strokePath();

        // Fin Tip Accents (Red Tips)
        this.graphics.fillStyle(0xef4444, 1);
        this.graphics.fillTriangle(-36, 0 + sy, -42, 6 + sy, -34, 12 + sy);
        this.graphics.fillTriangle(36, 0 + sy, 42, 6 + sy, 34, 12 + sy);

        // Landing Foot Clamps resting cleanly on Holo Pad
        const gearLift = isFlying ? Math.max(-10, sy * 0.15) : 0;
        this.graphics.fillStyle(0x334155, 1);
        this.graphics.fillRoundedRect(-30, 8 + sy - gearLift, 11, 8, 2);
        this.graphics.fillRoundedRect(19, 8 + sy - gearLift, 11, 8, 2);
        this.graphics.lineStyle(2, 0x090d16, 1);
        this.graphics.strokeRoundedRect(-30, 8 + sy - gearLift, 11, 8, 2);
        this.graphics.strokeRoundedRect(19, 8 + sy - gearLift, 11, 8, 2);

        // Exhaust Nozzle Bell
        this.graphics.fillStyle(0x1e293b, 1);
        this.graphics.fillRoundedRect(-12, 6 + sy, 24, 9, 2);
        this.graphics.lineStyle(2, 0x090d16, 1);
        this.graphics.strokeRoundedRect(-12, 6 + sy, 24, 9, 2);

        // 5. Main Retro-Modern Rocket Fuselage (White Body + Right Shadow + Crisp Outline)
        this.graphics.fillStyle(0xf8fafc, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(0, -82 + sy);
        this.graphics.lineTo(-14, -56 + sy);
        this.graphics.lineTo(-24, -18 + sy);
        this.graphics.lineTo(-19, 7 + sy);
        this.graphics.lineTo(19, 7 + sy);
        this.graphics.lineTo(24, -18 + sy);
        this.graphics.lineTo(14, -56 + sy);
        this.graphics.closePath();
        this.graphics.fillPath();

        // Subtle Cool Slate Shading on Right Half for 3D Depth
        this.graphics.fillStyle(0xcbd5e1, 0.75);
        this.graphics.beginPath();
        this.graphics.moveTo(0, -64 + sy);
        this.graphics.lineTo(14, -56 + sy);
        this.graphics.lineTo(24, -18 + sy);
        this.graphics.lineTo(19, 7 + sy);
        this.graphics.lineTo(0, 7 + sy);
        this.graphics.closePath();
        this.graphics.fillPath();

        // Outer Hull Crisp Dark Outline
        this.graphics.lineStyle(2.8, 0x090d16, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(0, -82 + sy);
        this.graphics.lineTo(-14, -56 + sy);
        this.graphics.lineTo(-24, -18 + sy);
        this.graphics.lineTo(-19, 7 + sy);
        this.graphics.lineTo(19, 7 + sy);
        this.graphics.lineTo(24, -18 + sy);
        this.graphics.lineTo(14, -56 + sy);
        this.graphics.closePath();
        this.graphics.strokePath();

        // 6. Vibrant Red Nose Cone Cap
        this.graphics.fillStyle(0xef4444, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(0, -82 + sy);
        this.graphics.lineTo(-11, -61 + sy);
        this.graphics.lineTo(11, -61 + sy);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.fillStyle(0xdc2626, 0.85);
        this.graphics.beginPath();
        this.graphics.moveTo(0, -82 + sy);
        this.graphics.lineTo(0, -61 + sy);
        this.graphics.lineTo(11, -61 + sy);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.lineStyle(2.2, 0x090d16, 1);
        this.graphics.strokeTriangle(0, -82 + sy, -11, -61 + sy, 11, -61 + sy);

        // Nose Blue Accent Collar Band
        this.graphics.fillStyle(0x0284c7, 1);
        this.graphics.fillRect(-11, -61 + sy, 22, 5);
        this.graphics.lineStyle(1.8, 0x090d16, 1);
        this.graphics.strokeRect(-11, -61 + sy, 22, 5);

        // Vertical Hull Seam & Rivet Details
        this.graphics.lineStyle(1.5, 0x64748b, 0.8);
        this.graphics.lineBetween(0, -56 + sy, 0, -45 + sy);
        this.graphics.lineBetween(0, -16 + sy, 0, 7 + sy);
        this.graphics.fillStyle(0x2563eb, 1);
        this.graphics.fillRect(-18, 0 + sy, 36, 6);
        this.graphics.lineStyle(1.5, 0x090d16, 1);
        this.graphics.strokeRect(-18, 0 + sy, 36, 6);

        // 7. Round Illuminated Cockpit Porthole Window
        this.graphics.fillStyle(0x334155, 1);
        this.graphics.fillCircle(0, -30 + sy, 14);
        this.graphics.lineStyle(2.4, 0x090d16, 1);
        this.graphics.strokeCircle(0, -30 + sy, 14);

        this.graphics.fillStyle(0x0ea5e9, 1);
        this.graphics.fillCircle(0, -30 + sy, 10.5);
        this.graphics.fillStyle(0x7dd3fc, 0.8);
        this.graphics.fillCircle(-2, -32 + sy, 7);

        if (isFlying) {
          this.graphics.fillStyle(0xf8fafc, 1);
          this.graphics.fillCircle(0, -29 + sy, 5.5);
          this.graphics.fillStyle(0x090d16, 1);
          this.graphics.fillCircle(1, -29 + sy, 3);
        }

        // Specular Window Highlight
        this.graphics.fillStyle(0xffffff, 0.95);
        this.graphics.fillEllipse(-4, -34 + sy, 4, 2.5);
        break;
      }

      case 'teleport_pad': {
        // Ground Shadow
        this.graphics.fillStyle(0x000000, 0.4);
        this.graphics.fillEllipse(0, 10, 68, 18);

        // Portal Rim
        this.graphics.fillStyle(0x1e1b4b, 0.95);
        this.graphics.lineStyle(3, 0xa855f7, 1);
        this.graphics.fillEllipse(0, 0, 64, 20);
        this.graphics.strokeEllipse(0, 0, 64, 20);

        // Swirling Inner Vortex
        const rot = time * 3;
        this.graphics.lineStyle(2, 0xd8b4fe, 0.85);
        this.graphics.strokeEllipse(0, 0, 44, 14);

        for (let i = 0; i < 4; i++) {
          const a = rot + (i * Math.PI) / 2;
          const px = Math.cos(a) * 22;
          const py = Math.sin(a) * 7;
          this.graphics.fillStyle(0xc084fc, 0.9);
          this.graphics.fillCircle(px, py, 3);
        }
        break;
      }
    }
  }
}
