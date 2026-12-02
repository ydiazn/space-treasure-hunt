import Phaser from 'phaser';
import { VisualChannel } from '../../types';
import { DichopticObject } from './DichopticObject';

export type PowerupType = 'shield' | 'dash' | 'magnet' | 'double_jump' | 'light_shot' | 'blaster_cannon' | 'akm' | 'mp40' | 'plasma_rifle';

export class PowerupEntity extends DichopticObject {
  public powerupType: PowerupType;
  public label: string;
  public isCollected: boolean = false;

  private graphics: Phaser.GameObjects.Graphics;
  private labelText: Phaser.GameObjects.Text;
  private animTimer: number = 0;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    type: PowerupType,
    channel: VisualChannel = 'BOTH'
  ) {
    super(scene, x, y, channel);
    this.powerupType = type;

    const names: Record<PowerupType, string> = {
      akm: '🔫 AKM Táctica',
      mp40: '🔫 MP40 Espacial',
      plasma_rifle: '⚡ Rifle de Plasma',
      blaster_cannon: '💥 Cañón Láser',
      shield: '🛡️ Escudo Defensivo',
      dash: '⚡ Impulso Espacial',
      magnet: '🧲 Imán de Cristales',
      double_jump: '⏫ Salto Doble',
      light_shot: '🏹 Ráfaga de Luz',
    };
    this.label = names[type] || '⚡ Arma Espacial';

    this.graphics = scene.add.graphics();
    this.container.add(this.graphics);

    this.labelText = scene.add.text(0, -36, this.label, {
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#fde047',
      backgroundColor: '#0f172a',
      padding: { x: 7, y: 3 },
    }).setOrigin(0.5);
    this.labelText.setStroke('#78350f', 2);
    this.container.add(this.labelText);

    this.drawPowerup();
  }

  private drawPowerup(): void {
    this.graphics.clear();
    const time = this.animTimer;
    const hoverY = Math.sin(time * 0.005) * 4;

    // Ground contact shadow
    this.graphics.fillStyle(0x000000, 0.4);
    this.graphics.fillEllipse(0, 18, 34, 8);

    // Glowing Pedestal Energy Platform
    this.graphics.fillStyle(0x1e293b, 1);
    this.graphics.fillRoundedRect(-14, 8, 28, 10, 3);
    this.graphics.lineStyle(2, 0x38bdf8, 1);
    this.graphics.strokeRoundedRect(-14, 8, 28, 10, 3);

    const colors: Record<PowerupType, number> = {
      akm: 0xf59e0b,
      mp40: 0x10b981,
      plasma_rifle: 0x38bdf8,
      blaster_cannon: 0xef4444,
      shield: 0x3b82f6,
      dash: 0x06b6d4,
      magnet: 0xec4899,
      double_jump: 0x8b5cf6,
      light_shot: 0xeab308,
    };

    const color = colors[this.powerupType] || 0x38bdf8;

    // Outer Pulsing Energy Halo
    const pulseRadius = 22 + Math.sin(time * 0.008) * 4;
    const pulseAlpha = 0.25 + Math.sin(time * 0.008) * 0.15;
    this.graphics.fillStyle(color, pulseAlpha);
    this.graphics.fillCircle(0, -6 + hoverY, pulseRadius);
    this.graphics.lineStyle(2, color, 0.8);
    this.graphics.strokeCircle(0, -6 + hoverY, pulseRadius);

    // Orbiting Magic Sparkles (3 stars)
    for (let i = 0; i < 3; i++) {
      const angle = time * 0.004 + (i * Math.PI * 2) / 3;
      const sx = Math.cos(angle) * 25;
      const sy = -6 + hoverY + Math.sin(angle) * 12;

      this.graphics.fillStyle(0xffff00, 0.9);
      this.graphics.fillCircle(sx, sy, 3);
      this.graphics.fillStyle(0xffffff, 1);
      this.graphics.fillCircle(sx, sy, 1.5);
    }

    // Core Orb
    this.graphics.fillStyle(color, 0.95);
    this.graphics.fillCircle(0, -6 + hoverY, 15);
    this.graphics.lineStyle(2.5, 0xffffff, 1);
    this.graphics.strokeCircle(0, -6 + hoverY, 15);

    // Specular Shine
    this.graphics.fillStyle(0xffffff, 0.8);
    this.graphics.fillCircle(-4, -11 + hoverY, 4);

    // Inner symbol artwork
    this.graphics.fillStyle(0xffffff, 1);
    this.graphics.lineStyle(2, 0xffffff, 1);

    switch (this.powerupType) {
      case 'akm': {
        // Rifle shape
        this.graphics.lineStyle(2.5, 0xffffff, 1);
        this.graphics.lineBetween(-8, -5 + hoverY, 8, -5 + hoverY);
        this.graphics.lineBetween(0, -5 + hoverY, -3, 2 + hoverY); // Magazine
        this.graphics.lineBetween(-8, -5 + hoverY, -8, -1 + hoverY); // Stock
        break;
      }
      case 'mp40': {
        // SMG shape
        this.graphics.lineStyle(2, 0xffffff, 1);
        this.graphics.lineBetween(-6, -6 + hoverY, 6, -6 + hoverY);
        this.graphics.lineBetween(2, -6 + hoverY, 2, 3 + hoverY); // Vertical clip
        break;
      }
      case 'plasma_rifle': {
        // Energy rifle shape
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillRect(-7, -8 + hoverY, 14, 4);
        this.graphics.fillCircle(0, -6 + hoverY, 3);
        break;
      }
      case 'shield': {
        this.graphics.strokeCircle(0, -6 + hoverY, 6);
        this.graphics.fillCircle(0, -6 + hoverY, 3);
        break;
      }
      case 'dash': {
        this.graphics.beginPath();
        this.graphics.moveTo(2, -14 + hoverY);
        this.graphics.lineTo(-6, -5 + hoverY);
        this.graphics.lineTo(0, -5 + hoverY);
        this.graphics.lineTo(-2, 2 + hoverY);
        this.graphics.lineTo(6, -7 + hoverY);
        this.graphics.lineTo(0, -7 + hoverY);
        this.graphics.closePath();
        this.graphics.fillPath();
        break;
      }
      case 'magnet': {
        this.graphics.lineStyle(2.5, 0xffffff, 1);
        this.graphics.beginPath();
        this.graphics.arc(0, -8 + hoverY, 6, Math.PI, 0, false);
        this.graphics.lineTo(6, hoverY);
        this.graphics.moveTo(-6, -8 + hoverY);
        this.graphics.lineTo(-6, hoverY);
        this.graphics.strokePath();
        break;
      }
      case 'double_jump': {
        this.graphics.lineStyle(2.5, 0xffffff, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(-5, -6 + hoverY);
        this.graphics.lineTo(0, -11 + hoverY);
        this.graphics.lineTo(5, -6 + hoverY);
        this.graphics.moveTo(-5, -1 + hoverY);
        this.graphics.lineTo(0, -6 + hoverY);
        this.graphics.lineTo(5, -1 + hoverY);
        this.graphics.strokePath();
        break;
      }
      case 'light_shot': {
        this.graphics.lineStyle(2.5, 0xffffff, 1);
        this.graphics.lineBetween(-6, -6 + hoverY, 6, -6 + hoverY);
        this.graphics.fillTriangle(2, -10 + hoverY, 2, -2 + hoverY, 8, -6 + hoverY);
        break;
      }
      case 'blaster_cannon': {
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(-4, -6 + hoverY, 3);
        this.graphics.fillCircle(4, -6 + hoverY, 3);
        this.graphics.lineStyle(2.5, 0xffffff, 1);
        this.graphics.lineBetween(-8, -6 + hoverY, 8, -6 + hoverY);
        break;
      }
    }
  }

  public update(dt: number): void {
    if (this.isCollected) return;
    this.animTimer += dt;
    this.drawPowerup();
  }

  public collect(): void {
    this.isCollected = true;
    this.destroy();
  }
}
