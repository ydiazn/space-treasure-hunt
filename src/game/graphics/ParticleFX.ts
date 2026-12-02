import Phaser from 'phaser';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: number;
  alpha: number;
  decay: number;
  rotation: number;
  vRot: number;
  shape: 'square' | 'circle' | 'star' | 'spark';
}

export class ParticleFX {
  private particles: Particle[] = [];
  private graphics: Phaser.GameObjects.Graphics;
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.graphics = scene.add.graphics();
    this.graphics.setDepth(100);
  }

  public emitBurst(
    x: number,
    y: number,
    color: number = 0x38bdf8,
    count: number = 16,
    speed: number = 180,
    shape: 'square' | 'circle' | 'star' | 'spark' = 'square'
  ): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * speed;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        size: Math.random() * 6 + 3,
        color,
        alpha: 1.0,
        decay: Math.random() * 0.025 + 0.015,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.2,
        shape,
      });
    }
  }

  public emitTrail(
    x: number,
    y: number,
    color: number = 0xef4444,
    size: number = 4
  ): void {
    this.particles.push({
      x: x + (Math.random() - 0.5) * 4,
      y: y + (Math.random() - 0.5) * 4,
      vx: (Math.random() - 0.5) * 20,
      vy: Math.random() * 40 + 20,
      size,
      color,
      alpha: 0.8,
      decay: 0.04,
      rotation: 0,
      vRot: 0,
      shape: 'circle',
    });
  }

  public emitWaterSpray(x: number, y: number): void {
    for (let i = 0; i < 3; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.8) * 60,
        vy: (Math.random() - 0.5) * 40 - 20,
        size: Math.random() * 4 + 2,
        color: 0x7dd3fc,
        alpha: 0.7,
        decay: 0.035,
        rotation: 0,
        vRot: 0,
        shape: 'circle',
      });
    }
  }

  public emitNitroSparks(x: number, y: number): void {
    for (let i = 0; i < 4; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 12,
        y: y + 10,
        vx: (Math.random() - 0.5) * 80,
        vy: Math.random() * 120 + 80,
        size: Math.random() * 3.5 + 2,
        color: Math.random() < 0.5 ? 0xf97316 : 0xfde047,
        alpha: 1.0,
        decay: 0.05,
        rotation: Math.random() * Math.PI,
        vRot: 0.1,
        shape: 'spark',
      });
    }
  }

  public update(deltaSeconds: number = 0.016): void {
    this.graphics.clear();

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * deltaSeconds;
      p.y += p.vy * deltaSeconds;
      p.rotation += p.vRot;
      p.alpha -= p.decay;
      p.size = Math.max(0, p.size - deltaSeconds * 2);

      if (p.alpha <= 0 || p.size <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      // Draw particle with glowing style
      this.graphics.fillStyle(p.color, p.alpha);

      if (p.shape === 'circle') {
        this.graphics.fillCircle(p.x, p.y, p.size);
      } else if (p.shape === 'star') {
        this.graphics.fillCircle(p.x, p.y, p.size * 1.2);
        this.graphics.lineStyle(1.5, 0xffffff, p.alpha);
        this.graphics.lineBetween(p.x - p.size, p.y, p.x + p.size, p.y);
        this.graphics.lineBetween(p.x, p.y - p.size, p.x, p.y + p.size);
      } else if (p.shape === 'spark') {
        this.graphics.lineStyle(2, p.color, p.alpha);
        this.graphics.lineBetween(
          p.x,
          p.y,
          p.x - p.vx * 0.05,
          p.y - p.vy * 0.05
        );
      } else {
        // Square / Debris
        this.graphics.fillRect(
          p.x - p.size / 2,
          p.y - p.size / 2,
          p.size,
          p.size
        );
        this.graphics.lineStyle(1, 0xffffff, p.alpha * 0.8);
        this.graphics.strokeRect(
          p.x - p.size / 2,
          p.y - p.size / 2,
          p.size,
          p.size
        );
      }
    }
  }

  public clear(): void {
    this.particles = [];
    this.graphics.clear();
  }

  public destroy(): void {
    this.particles = [];
    this.graphics.destroy();
  }
}

// Camera shake & juice helpers
export function triggerImpactJuice(
  scene: Phaser.Scene,
  intensity: number = 0.015,
  duration: number = 200,
  flashColor?: { r: number; g: number; b: number }
): void {
  scene.cameras.main.shake(duration, intensity);
  if (flashColor) {
    scene.cameras.main.flash(100, flashColor.r, flashColor.g, flashColor.b);
  }
}
