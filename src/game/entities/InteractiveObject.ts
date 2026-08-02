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
    // Critical targets (power_cell, power_socket) default to amblyopic eye (LEFT / RED channel)
    const targetChannel: VisualChannel =
      channel ||
      (type === 'power_cell' || type === 'power_socket'
        ? (GameConfig.clinical.amblyopicEye as VisualChannel)
        : 'BOTH');

    super(scene, x, y, targetChannel);
    this.objectId = id;
    this.objectType = type;
    this.label = label;

    this.graphics = scene.add.graphics();
    this.container.add(this.graphics);

    // Prompt badge above object
    this.promptBg = scene.add.rectangle(0, -42, 120, 22, 0x0f172a, 0.9);
    this.promptBg.setStrokeStyle(1.5, 0x38bdf8);
    this.promptText = scene.add.text(0, -42, label, {
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#38bdf8',
    }).setOrigin(0.5);

    this.promptBg.setVisible(false);
    this.promptText.setVisible(false);

    this.container.add([this.promptBg, this.promptText]);

    this.drawObject(0);
  }

  public setPromptVisible(visible: boolean): void {
    this.promptBg.setVisible(visible);
    this.promptText.setVisible(visible);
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
        // Ground Shadow
        this.graphics.fillStyle(0x000000, 0.35);
        this.graphics.fillEllipse(0, 16, 26, 7);

        // Ground Pedestal Stand
        this.graphics.fillStyle(0x1e293b, 1);
        this.graphics.fillRect(-10, 8, 20, 8);
        this.graphics.lineStyle(1.5, 0x38bdf8, 1);
        this.graphics.strokeRect(-10, 8, 20, 8);

        // Glowing outer aura
        const pulse = 0.7 + Math.sin(time * 3) * 0.3;
        this.graphics.fillStyle(0x38bdf8, pulse * 0.3);
        this.graphics.fillCircle(0, -4, 18);

        // Glass Capsule Outer (resting on pedestal)
        this.graphics.fillStyle(0x0f172a, 0.9);
        this.graphics.fillRoundedRect(-12, -18, 24, 26, 6);
        this.graphics.lineStyle(2, 0x38bdf8, 1);
        this.graphics.strokeRoundedRect(-12, -18, 24, 26, 6);

        // Glowing Plasma Fluid Inside
        this.graphics.fillStyle(0x0284c7, 0.95);
        this.graphics.fillRect(-8, -14, 16, 18);

        // Core Spark Line
        this.graphics.lineStyle(2, 0xffffff, 1);
        this.graphics.lineBetween(-4, -10, 4, -6);
        this.graphics.lineBetween(4, -6, -2, 0);

        // Gold Terminals Top & Bottom
        this.graphics.fillStyle(0xf59e0b, 1);
        this.graphics.fillRect(-6, -22, 12, 4);
        this.graphics.fillRect(-6, 8, 12, 4);
        break;
      }

      case 'power_socket': {
        // Shadow
        this.graphics.fillStyle(0x000000, 0.4);
        this.graphics.fillEllipse(0, 24, 46, 10);

        // Heavy Industrial Base Frame
        this.graphics.fillStyle(0x1e293b, 1);
        this.graphics.lineStyle(2.5, 0x475569, 1);
        this.graphics.fillRoundedRect(-24, -24, 48, 48, 8);
        this.graphics.strokeRoundedRect(-24, -24, 48, 48, 8);

        // Corner Bolts
        this.graphics.fillStyle(0x94a3b8, 1);
        this.graphics.fillCircle(-18, -18, 2.5);
        this.graphics.fillCircle(18, -18, 2.5);
        this.graphics.fillCircle(-18, 18, 2.5);
        this.graphics.fillCircle(18, 18, 2.5);

        // Socket Core
        if (this.isActivated) {
          this.graphics.fillStyle(0x10b981, 1); // Powered Green
          this.graphics.fillCircle(0, 0, 16);
          this.graphics.lineStyle(3, 0x34d399, 1);
          this.graphics.strokeCircle(0, 0, 16);

          // Energy Bolt
          this.graphics.fillStyle(0xffffff, 1);
          this.graphics.beginPath();
          this.graphics.moveTo(2, -10);
          this.graphics.lineTo(-6, 1);
          this.graphics.lineTo(0, 1);
          this.graphics.lineTo(-2, 10);
          this.graphics.lineTo(6, -1);
          this.graphics.lineTo(0, -1);
          this.graphics.closePath();
          this.graphics.fillPath();
        } else {
          this.graphics.fillStyle(0x0f172a, 1); // Dark Slot
          this.graphics.fillCircle(0, 0, 16);
          this.graphics.lineStyle(2, 0x38bdf8, 0.9);
          this.graphics.strokeCircle(0, 0, 16);
          this.graphics.fillStyle(0x38bdf8, 0.6);
          this.graphics.fillCircle(0, 0, 6);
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
        // Vertical Sky Launch Beacon Beam
        this.graphics.fillStyle(0x38bdf8, 0.15);
        this.graphics.fillRect(-15, -300, 30, 280);
        this.graphics.lineStyle(2, 0x38bdf8, 0.4);
        this.graphics.lineBetween(-15, -300, -15, -20);
        this.graphics.lineBetween(15, -300, 15, -20);

        // Ground Contact Shadow
        this.graphics.fillStyle(0x000000, 0.45);
        this.graphics.fillEllipse(0, 18, 90, 20);

        // Landing Pad Base (firmly on grass)
        this.graphics.fillStyle(0x1e293b, 1);
        this.graphics.fillEllipse(0, 12, 80, 20);
        this.graphics.lineStyle(2.5, 0x38bdf8, 0.9);
        this.graphics.strokeEllipse(0, 12, 80, 20);

        // Landing Gear Feet Clamps on Pad
        this.graphics.fillStyle(0x475569, 1);
        this.graphics.fillRect(-32, 2, 8, 12);
        this.graphics.fillRect(24, 2, 8, 12);

        // Rocket Shuttle Body (sitting solidly on the pad)
        this.graphics.fillStyle(0xf8fafc, 1); // Sleek White Rocket
        this.graphics.fillTriangle(0, -52, -20, 8, 20, 8);
        this.graphics.lineStyle(2, 0xcbd5e1, 1);
        this.graphics.strokeTriangle(0, -52, -20, 8, 20, 8);

        // Side Wings resting on Pad
        this.graphics.fillStyle(0x0284c7, 1);
        this.graphics.fillTriangle(-20, -10, -32, 10, -16, 10);
        this.graphics.fillTriangle(20, -10, 32, 10, 16, 10);

        // Cockpit Glass Window
        this.graphics.fillStyle(0x38bdf8, 0.95);
        this.graphics.fillCircle(0, -26, 8);
        this.graphics.lineStyle(1.5, 0xffffff, 1);
        this.graphics.strokeCircle(0, -26, 8);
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
