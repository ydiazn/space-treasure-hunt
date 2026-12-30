import Phaser from 'phaser';
import { ObjectPool } from '../performance/ObjectPool';
import { PerformanceManager, QualityProfile } from '../performance/PerformanceManager';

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

function createBlankParticle(): Particle {
  return {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 0,
    color: 0xffffff,
    alpha: 0,
    decay: 0.02,
    rotation: 0,
    vRot: 0,
    shape: 'square',
  };
}

function resetParticle(p: Particle): void {
  p.alpha = 0;
  p.size = 0;
}

export class ParticleFX {
  private particles: Particle[] = [];
  private pool: ObjectPool<Particle>;
  private graphics: Phaser.GameObjects.Graphics;
  private scene: Phaser.Scene;
  private profile: QualityProfile;
  private unsubQuality: () => void;
  private hadParticles: boolean = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.graphics = scene.add.graphics();
    this.graphics.setDepth(100);
    this.profile = PerformanceManager.getProfile();
    this.pool = new ObjectPool<Particle>(createBlankParticle, resetParticle, 32, 200);
    this.unsubQuality = PerformanceManager.subscribe((next) => {
      this.profile = next;
    });
  }

  public emitBurst(
    x: number,
    y: number,
    color: number = 0x38bdf8,
    count: number = 16,
    speed: number = 180,
    shape: 'square' | 'circle' | 'star' | 'spark' = 'square'
  ): void {
    const scaled = Math.max(2, Math.ceil(count * this.profile.particleScale));
    const available = this.profile.maxParticles - this.particles.length;
    if (available <= 0) return;
    const toSpawn = Math.min(scaled, available);
    const decayBoost = this.profile.tier === 'LOW' ? 1.35 : this.profile.tier === 'MEDIUM' ? 1.15 : 1;

    for (let i = 0; i < toSpawn; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * speed;
      const p = this.pool.acquire();
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * spd;
      p.vy = Math.sin(angle) * spd;
      p.size = Math.random() * 5.5 + 3;
      p.color = color;
      p.alpha = 1.0;
      p.decay = (Math.random() * 0.025 + 0.015) * decayBoost;
      p.rotation = Math.random() * Math.PI * 2;
      p.vRot = (Math.random() - 0.5) * 0.2;
      p.shape = shape;
      this.particles.push(p);
    }
  }

  public emitTrail(
    x: number,
    y: number,
    color: number = 0xef4444,
    size: number = 4
  ): void {
    if (this.particles.length >= this.profile.maxParticles) return;
    if (this.profile.tier === 'LOW' && Math.random() < 0.65) return;
    if (this.profile.tier === 'MEDIUM' && Math.random() < 0.3) return;
    const p = this.pool.acquire();
    p.x = x + (Math.random() - 0.5) * 4;
    p.y = y + (Math.random() - 0.5) * 4;
    p.vx = (Math.random() - 0.5) * 20;
    p.vy = Math.random() * 40 + 20;
    p.size = size;
    p.color = color;
    p.alpha = 0.8;
    p.decay = this.profile.tier === 'LOW' ? 0.06 : 0.04;
    p.rotation = 0;
    p.vRot = 0;
    p.shape = 'circle';
    this.particles.push(p);
  }

  public emitWaterSpray(x: number, y: number): void {
    const count = this.profile.tier === 'LOW' ? 1 : this.profile.tier === 'MEDIUM' ? 2 : 3;
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.profile.maxParticles) break;
      const p = this.pool.acquire();
      p.x = x + (Math.random() - 0.5) * 20;
      p.y = y + (Math.random() - 0.5) * 10;
      p.vx = (Math.random() - 0.8) * 60;
      p.vy = (Math.random() - 0.5) * 40 - 20;
      p.size = Math.random() * 4 + 2;
      p.color = 0x7dd3fc;
      p.alpha = 0.7;
      p.decay = this.profile.tier === 'LOW' ? 0.05 : 0.035;
      p.rotation = 0;
      p.vRot = 0;
      p.shape = 'circle';
      this.particles.push(p);
    }
  }

  public emitNitroSparks(x: number, y: number): void {
    const count = this.profile.tier === 'LOW' ? 1 : this.profile.tier === 'MEDIUM' ? 2 : 4;
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.profile.maxParticles) break;
      const p = this.pool.acquire();
      p.x = x + (Math.random() - 0.5) * 12;
      p.y = y + 10;
      p.vx = (Math.random() - 0.5) * 80;
      p.vy = Math.random() * 120 + 80;
      p.size = Math.random() * 3.5 + 2;
      p.color = Math.random() < 0.5 ? 0xf97316 : 0xfde047;
      p.alpha = 1.0;
      p.decay = this.profile.tier === 'LOW' ? 0.07 : 0.05;
      p.rotation = Math.random() * Math.PI;
      p.vRot = 0.1;
      p.shape = 'spark';
      this.particles.push(p);
    }
  }

  public get activeCount(): number {
    return this.particles.length;
  }

  public update(deltaSeconds: number = 0.016): void {
    if (this.particles.length === 0) {
      if (this.hadParticles) {
        this.graphics.clear();
        this.hadParticles = false;
      }
      return;
    }

    this.hadParticles = true;
    this.graphics.clear();
    const fastFill = this.profile.tier === 'LOW';

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * deltaSeconds;
      p.y += p.vy * deltaSeconds;
      p.rotation += p.vRot;
      p.alpha -= p.decay;
      p.size = Math.max(0, p.size - deltaSeconds * 2);

      if (p.alpha <= 0 || p.size <= 0) {
        // Swap-remove O(1) and return to ObjectPool (zero GC churn)
        const last = this.particles.length - 1;
        if (i !== last) {
          this.particles[i] = this.particles[last];
        }
        this.particles.pop();
        this.pool.release(p);
        continue;
      }

      this.graphics.fillStyle(p.color, p.alpha);

      if (fastFill) {
        this.graphics.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
        continue;
      }

      if (p.shape === 'circle') {
        this.graphics.fillCircle(p.x, p.y, p.size);
      } else if (p.shape === 'star') {
        this.graphics.fillCircle(p.x, p.y, p.size * 1.2);
        if (this.profile.tier === 'HIGH') {
          this.graphics.lineStyle(1.5, 0xffffff, p.alpha);
          this.graphics.lineBetween(p.x - p.size, p.y, p.x + p.size, p.y);
          this.graphics.lineBetween(p.x, p.y - p.size, p.x, p.y + p.size);
        }
      } else if (p.shape === 'spark') {
        this.graphics.lineStyle(2, p.color, p.alpha);
        this.graphics.lineBetween(
          p.x,
          p.y,
          p.x - p.vx * 0.05,
          p.y - p.vy * 0.05
        );
      } else {
        this.graphics.fillRect(
          p.x - p.size / 2,
          p.y - p.size / 2,
          p.size,
          p.size
        );
        if (this.profile.tier === 'HIGH') {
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
  }

  public clear(): void {
    for (let i = 0; i < this.particles.length; i++) {
      this.pool.release(this.particles[i]);
    }
    this.particles.length = 0;
    this.hadParticles = false;
    this.graphics.clear();
  }

  public destroy(): void {
    this.unsubQuality();
    this.clear();
    this.pool.clear();
    this.graphics.destroy();
  }
}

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
