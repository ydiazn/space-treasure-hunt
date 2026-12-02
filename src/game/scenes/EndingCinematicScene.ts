import Phaser from 'phaser';
import { SoundSystem } from '../systems/SoundSystem';
import { ShopManager } from '../systems/ShopManager';

export class EndingCinematicScene extends Phaser.Scene {
  private phase: number = 1;
  private timer: number = 0;
  
  // Graphics & Containers
  private starfieldGraphics!: Phaser.GameObjects.Graphics;
  private explosionGraphics!: Phaser.GameObjects.Graphics;
  private earthGraphics!: Phaser.GameObjects.Graphics;
  private shipContainer!: Phaser.GameObjects.Container;
  private shipG!: Phaser.GameObjects.Graphics;
  private fireworksContainer!: Phaser.GameObjects.Container;
  private narrativeText!: Phaser.GameObjects.Text;
  private narrativeBg!: Phaser.GameObjects.Rectangle;
  private victoryOverlayContainer?: Phaser.GameObjects.Container;

  // Starfield particles for warp effect
  private warpStars: { x: number; y: number; z: number; speed: number; size: number; color: number }[] = [];
  private fireworks: { x: number; y: number; particles: { x: number; y: number; vx: number; vy: number; color: number; alpha: number; size: number }[] }[] = [];

  constructor() {
    super({ key: 'EndingCinematicScene' });
  }

  create(): void {
    const { width, height } = this.scale;
    this.phase = 1;
    this.timer = 0;
    this.fireworks = [];

    // Deep cosmic background
    this.add.rectangle(width / 2, height / 2, width, height, 0x070a14);

    // Starfield Graphics layer
    this.starfieldGraphics = this.add.graphics();
    this.starfieldGraphics.setDepth(10);

    // Init 120 3D warp stars
    this.warpStars = [];
    for (let i = 0; i < 140; i++) {
      this.warpStars.push({
        x: Phaser.Math.Between(-width, width),
        y: Phaser.Math.Between(-height, height),
        z: Phaser.Math.Between(10, 1000),
        speed: Phaser.Math.Between(15, 35),
        size: Phaser.Math.FloatBetween(1, 3),
        color: Phaser.Utils.Array.GetRandom([0x38bdf8, 0xf59e0b, 0xa855f7, 0xffffff, 0x67e8f9]),
      });
    }

    // Earth graphics (rendered behind ship and fireworks)
    this.earthGraphics = this.add.graphics();
    this.earthGraphics.setDepth(15);

    // Explosion graphics
    this.explosionGraphics = this.add.graphics();
    this.explosionGraphics.setDepth(20);

    // Fireworks container
    this.fireworksContainer = this.add.container(0, 0);
    this.fireworksContainer.setDepth(25);

    // Spaceship Container
    this.shipContainer = this.add.container(width / 2, height / 2 + 50);
    this.shipContainer.setDepth(30);

    this.shipG = this.add.graphics();
    this.shipContainer.add(this.shipG);

    // Narrative Text Glass Card (Bottom)
    const cardW = 750;
    const cardH = 80;
    this.narrativeBg = this.add.rectangle(width / 2, height - 70, cardW, cardH, 0x0f172a, 0.9);
    this.narrativeBg.setStrokeStyle(2, 0x38bdf8);
    this.narrativeBg.setDepth(40);

    this.narrativeText = this.add.text(width / 2, height - 70, '🔥 ¡EL NÚCLEO OSCURO DE CRISTAL SE DESINTEGRA!', {
      fontSize: '17px',
      fontStyle: 'bold',
      color: '#f8fafc',
      align: 'center',
      wordWrap: { width: cardW - 40 },
    }).setOrigin(0.5).setDepth(41);

    // Top Skip Button
    const skipBtnContainer = this.add.container(width - 100, 35);
    skipBtnContainer.setDepth(100);

    const skipBg = this.add.rectangle(0, 0, 150, 36, 0x1e293b, 0.9);
    skipBg.setStrokeStyle(1.5, 0x38bdf8);
    skipBg.setInteractive({ useHandCursor: true });

    const skipText = this.add.text(0, 0, '⏭️ SALTAR', {
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#38bdf8',
    }).setOrigin(0.5);

    skipBtnContainer.add([skipBg, skipText]);

    skipBg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.showFinalVictorySummary();
    });

    // Start Phase 1 Sound
    SoundSystem.getInstance().playDisintegrateSound();
    this.cameras.main.shake(1200, 0.02);

    // Create Initial Dark Core Shards
    this.createDarkCoreExplosion();
  }

  private createDarkCoreExplosion(): void {
    const { width, height } = this.scale;
    const cx = width / 2;
    const cy = height / 2;

    for (let i = 0; i < 90; i++) {
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const speed = Phaser.Math.Between(120, 500);
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const size = Phaser.Math.Between(4, 14);
      const color = Phaser.Utils.Array.GetRandom([0xef4444, 0xa855f7, 0x38bdf8, 0xf59e0b, 0xffffff]);

      const g = this.add.graphics();
      g.setPosition(cx, cy);
      g.setDepth(22);
      g.fillStyle(color, 1);
      g.fillTriangle(-size, -size, size, 0, -size, size);

      this.tweens.add({
        targets: g,
        x: cx + vx * 1.5,
        y: cy + vy * 1.5,
        alpha: 0,
        scale: 0.1,
        rotation: Phaser.Math.FloatBetween(-5, 5),
        duration: Phaser.Math.Between(1200, 2400),
        ease: 'Quad.easeOut',
        onComplete: () => g.destroy(),
      });
    }
  }

  private drawSpaceship(thrusterPower: number = 1, isWaving: boolean = true): void {
    this.shipG.clear();
    const time = this.time.now;

    // 1. Thruster Flames
    if (thrusterPower > 0) {
      const flameHeight = (30 + Math.sin(time * 0.02) * 10) * thrusterPower;
      const flameWidth = 22 * thrusterPower;

      // Red/Orange Outer
      this.shipG.fillStyle(0xef4444, 0.95);
      this.shipG.fillTriangle(-flameWidth / 2, 10, flameWidth / 2, 10, 0, 10 + flameHeight);

      // Core Yellow
      this.shipG.fillStyle(0xf59e0b, 1);
      this.shipG.fillTriangle(-flameWidth * 0.35, 10, flameWidth * 0.35, 10, 0, 10 + flameHeight * 0.7);

      // White Hot Center
      this.shipG.fillStyle(0xffffff, 1);
      this.shipG.fillTriangle(-flameWidth * 0.2, 10, flameWidth * 0.2, 10, 0, 10 + flameHeight * 0.4);

      // Cyan Plasma Discharge
      this.shipG.fillStyle(0x38bdf8, 0.85);
      this.shipG.fillCircle(0, 10 + flameHeight * 0.8, 8);
    }

    // 2. Main Hull Body
    this.shipG.fillStyle(0xf8fafc, 1);
    this.shipG.fillTriangle(0, -60, -22, 10, 22, 10);
    this.shipG.lineStyle(2, 0xcbd5e1, 1);
    this.shipG.strokeTriangle(0, -60, -22, 10, 22, 10);

    // Wings
    this.shipG.fillStyle(0x0284c7, 1);
    this.shipG.fillTriangle(-22, -12, -36, 12, -18, 12);
    this.shipG.fillTriangle(22, -12, 36, 12, 18, 12);

    // Wingtip LED Lights
    this.shipG.fillStyle(0xef4444, 1);
    this.shipG.fillCircle(-36, 12, 3);
    this.shipG.fillStyle(0x10b981, 1);
    this.shipG.fillCircle(36, 12, 3);

    // 3. Cockpit Window
    this.shipG.fillStyle(0x0f172a, 0.95);
    this.shipG.fillCircle(0, -28, 12);
    this.shipG.lineStyle(2, 0x38bdf8, 1);
    this.shipG.strokeCircle(0, -28, 12);

    // 👨‍🚀 Explorer Helmet inside Cockpit Window
    const headBob = Math.sin(time * 0.015) * 1.5;

    this.shipG.fillStyle(0xf8fafc, 1);
    this.shipG.fillCircle(0, -28 + headBob, 8.5);
    this.shipG.lineStyle(1.5, 0x38bdf8, 1);
    this.shipG.strokeCircle(0, -28 + headBob, 8.5);

    // Visor
    this.shipG.fillStyle(0x0284c7, 1);
    this.shipG.fillEllipse(0, -28 + headBob, 11, 7);
    this.shipG.fillStyle(0xffffff, 0.9);
    this.shipG.fillCircle(2, -29 + headBob, 2);

    // Expressive Waving Glove
    if (isWaving) {
      const waveAngle = Math.sin(time * 0.02) * 4;
      this.shipG.fillStyle(0xffffff, 1);
      this.shipG.fillCircle(13, -24 + waveAngle, 3);
      this.shipG.lineStyle(1, 0x0284c7, 1);
      this.shipG.strokeCircle(13, -24 + waveAngle, 3);
    }
  }

  private spawnFirework(): void {
    const { width, height } = this.scale;
    const fx = Phaser.Math.Between(150, width - 150);
    const fy = Phaser.Math.Between(80, height / 2 + 50);

    const colors = [0x38bdf8, 0xf59e0b, 0xa855f7, 0xef4444, 0x10b981, 0xfde047, 0xffffff];
    const burstColor = Phaser.Utils.Array.GetRandom(colors);

    SoundSystem.getInstance().playTargetFound();

    for (let i = 0; i < 35; i++) {
      const angle = (i / 35) * Math.PI * 2;
      const speed = Phaser.Math.FloatBetween(60, 220);
      const p = this.add.graphics();
      p.setPosition(fx, fy);
      p.setDepth(26);

      p.fillStyle(burstColor, 1);
      p.fillCircle(0, 0, Phaser.Math.Between(3, 7));

      this.tweens.add({
        targets: p,
        x: fx + Math.cos(angle) * speed,
        y: fy + Math.sin(angle) * speed + 30, // Slight gravity drop
        alpha: 0,
        scale: 0.1,
        duration: Phaser.Math.Between(900, 1600),
        ease: 'Quad.easeOut',
        onComplete: () => p.destroy(),
      });
    }
  }

  update(time: number, delta: number): void {
    const { width, height } = this.scale;
    this.timer += delta;

    // --- Phase 1: Escape from exploding Planet 10 (0ms - 3500ms) ---
    if (this.phase === 1) {
      this.drawSpaceship(1.2, true);

      // Rocket accelerates upwards through screen center
      this.shipContainer.y = Phaser.Math.Linear(height / 2 + 100, height / 2 - 80, this.timer / 3500);
      this.shipContainer.x = width / 2 + Math.sin(time * 0.008) * 8;

      if (this.timer >= 3500) {
        this.phase = 2;
        this.timer = 0;
        SoundSystem.getInstance().playRocketLaunch();
        this.narrativeText.setText('🌍 ¡HIPERVELOCIDAD ACTIVADA! REGRESANDO A LA TIERRA');
        this.narrativeBg.setStrokeStyle(2, 0xf59e0b);
      }
    }

    // --- Phase 2: Warp Tunnel Journey to Earth (0ms - 7000ms) ---
    else if (this.phase === 2) {
      this.drawSpaceship(2.0, true);

      // Smooth ship weaving motion
      this.shipContainer.x = width / 2 + Math.sin(time * 0.005) * 60;
      this.shipContainer.y = height / 2 + Math.cos(time * 0.007) * 25;

      // Update Narrative Subtitles
      if (this.timer > 2200 && this.timer < 4500) {
        this.narrativeText.setText('✨ "El Jefe Final ha caído y los 10 sectores estelares son libres."');
      } else if (this.timer >= 4500) {
        this.narrativeText.setText('🌍 "Entrando en la atmósfera de la Tierra... ¡Misión cumplida!"');
        this.narrativeBg.setStrokeStyle(2, 0x10b981);
      }

      if (this.timer >= 7000) {
        this.phase = 3;
        this.timer = 0;
        SoundSystem.getInstance().playTrialComplete();
        this.narrativeText.setText('🌍🎆 ¡BIENVENIDO DE VUELTA A LA TIERRA, EXPLORADOR HÉROE!');
        this.narrativeBg.setStrokeStyle(2, 0xa855f7);
      }
    }

    // --- Phase 3: Arrival at Planet Earth & Victory Parade (0ms - 6500ms) ---
    else if (this.phase === 3) {
      // Render Planet Earth in background
      this.drawEarthBackground(width / 2, height / 2 + 180, time);

      this.drawSpaceship(0.6, true);

      // Ship hovers smoothly over Earth
      this.shipContainer.x = width / 2 + Math.sin(time * 0.003) * 20;
      this.shipContainer.y = height / 2 - 60 + Math.sin(time * 0.004) * 10;

      // Periodically trigger fireworks
      if (Math.random() < 0.12) {
        this.spawnFirework();
      }

      if (this.timer >= 6500) {
        this.phase = 4;
        this.showFinalVictorySummary();
      }
    }

    // --- Render 3D Warp Starfield Lines ---
    this.starfieldGraphics.clear();
    const cx = width / 2;
    const cy = height / 2;
    const isWarping = this.phase === 2;
    const warpMult = isWarping ? 3.5 : 1.0;

    for (const star of this.warpStars) {
      star.z -= star.speed * (delta / 16) * warpMult;
      if (star.z <= 1) {
        star.z = 1000;
        star.x = Phaser.Math.Between(-width, width);
        star.y = Phaser.Math.Between(-height, height);
      }

      const k = 400 / star.z;
      const px = star.x * k + cx;
      const py = star.y * k + cy;

      if (px >= 0 && px <= width && py >= 0 && py <= height) {
        const size = star.size * k * 0.8;
        this.starfieldGraphics.fillStyle(star.color, Math.min(1, k * 1.5));

        if (isWarping) {
          // Draw streak lines toward screen edges in warp mode
          const prevK = 400 / (star.z + star.speed * 2.5);
          const ppx = star.x * prevK + cx;
          const ppy = star.y * prevK + cy;
          this.starfieldGraphics.lineStyle(Math.max(1, size), star.color, 0.8);
          this.starfieldGraphics.lineBetween(ppx, ppy, px, py);
        } else {
          this.starfieldGraphics.fillCircle(px, py, size);
        }
      }
    }
  }

  private drawEarthBackground(cx: number, cy: number, time: number): void {
    if (!this.earthGraphics) return;

    this.earthGraphics.clear();

    const R = 155; // Large, impressive Earth radius
    const pulse = Math.sin(time * 0.002) * 2.5;

    // 1. Multi-layered Glowing Atmosphere
    this.earthGraphics.fillStyle(0x0284c7, 0.08);
    this.earthGraphics.fillCircle(cx, cy, R + 45 + pulse);
    this.earthGraphics.fillStyle(0x38bdf8, 0.15);
    this.earthGraphics.fillCircle(cx, cy, R + 28 + pulse);
    this.earthGraphics.fillStyle(0x60a5fa, 0.28);
    this.earthGraphics.fillCircle(cx, cy, R + 14 + pulse);
    this.earthGraphics.fillStyle(0x7dd3fc, 0.45);
    this.earthGraphics.fillCircle(cx, cy, R + 5);

    // 2. Base Deep Ocean Sphere & Water Shading
    // Deep Abyss Base
    this.earthGraphics.fillStyle(0x0f172a, 1);
    this.earthGraphics.fillCircle(cx, cy, R);
    // Rich Azure Ocean Layer
    this.earthGraphics.fillStyle(0x0369a1, 1);
    this.earthGraphics.fillCircle(cx, cy, R - 1);
    // Vibrant Tropical Water Center
    this.earthGraphics.fillStyle(0x0284c7, 0.85);
    this.earthGraphics.fillCircle(cx - 15, cy - 15, R - 10);

    // Sun Specular Highlight on Ocean (Top-Left Glare)
    this.earthGraphics.fillStyle(0xffffff, 0.28);
    this.earthGraphics.fillEllipse(cx - R * 0.35, cy - R * 0.35, R * 0.7, R * 0.45);
    this.earthGraphics.fillStyle(0x7dd3fc, 0.35);
    this.earthGraphics.fillEllipse(cx - R * 0.32, cy - R * 0.32, R * 0.5, R * 0.3);

    // 3. Continents with Parallax Rotation and Geographical Features
    const rot = time * 0.0004;
    const landOffset = Math.sin(rot) * 55;
    const landOffset2 = Math.cos(rot * 0.9) * 50;

    // Shallow Coastal Waters (Aqua Blue outline around landmasses)
    this.earthGraphics.fillStyle(0x38bdf8, 0.6);
    
    // Coast 1: Americas
    this.earthGraphics.fillTriangle(
      cx - 65 + landOffset, cy - 85,
      cx - 10 + landOffset, cy + 30,
      cx - 105 + landOffset, cy + 15
    );
    this.earthGraphics.fillTriangle(
      cx - 30 + landOffset, cy + 10,
      cx + 10 + landOffset, cy + 110,
      cx - 65 + landOffset, cy + 85
    );

    // Coast 2: Eurasia & Africa
    this.earthGraphics.fillTriangle(
      cx + 10 + landOffset2, cy - 105,
      cx + 105 + landOffset2, cy - 20,
      cx + 5 + landOffset2, cy + 55
    );
    this.earthGraphics.fillTriangle(
      cx + 25 + landOffset2, cy + 5,
      cx + 85 + landOffset2, cy + 95,
      cx + 5 + landOffset2, cy + 65
    );

    // --- Main Landmasses (Green Forest, Desert Gold, Mountain Brown) ---
    // North America (Lush Forest Green)
    this.earthGraphics.fillStyle(0x15803d, 0.95);
    this.earthGraphics.fillTriangle(
      cx - 60 + landOffset, cy - 80,
      cx - 15 + landOffset, cy + 25,
      cx - 100 + landOffset, cy + 10
    );
    // Rocky Mountains (Brown Slate)
    this.earthGraphics.fillStyle(0x78350f, 0.85);
    this.earthGraphics.fillTriangle(
      cx - 55 + landOffset, cy - 65,
      cx - 40 + landOffset, cy - 10,
      cx - 75 + landOffset, cy - 30
    );

    // South America (Amazon Emerald Green)
    this.earthGraphics.fillStyle(0x16a34a, 0.95);
    this.earthGraphics.fillTriangle(
      cx - 25 + landOffset, cy + 15,
      cx + 5 + landOffset, cy + 105,
      cx - 60 + landOffset, cy + 80
    );
    // Andes Spine
    this.earthGraphics.fillStyle(0x92400e, 0.8);
    this.earthGraphics.fillTriangle(
      cx - 40 + landOffset, cy + 20,
      cx - 20 + landOffset, cy + 90,
      cx - 48 + landOffset, cy + 70
    );

    // Eurasia (Northern Forest & Tundra)
    this.earthGraphics.fillStyle(0x166534, 0.95);
    this.earthGraphics.fillTriangle(
      cx + 15 + landOffset2, cy - 100,
      cx + 100 + landOffset2, cy - 25,
      cx + 10 + landOffset2, cy - 5
    );

    // Africa & Arabia (Sahara Golden Desert & Savannah)
    this.earthGraphics.fillStyle(0xd97706, 0.95);
    this.earthGraphics.fillTriangle(
      cx + 10 + landOffset2, cy - 10,
      cx + 80 + landOffset2, cy + 20,
      cx + 15 + landOffset2, cy + 50
    );
    this.earthGraphics.fillStyle(0x15803d, 0.9);
    this.earthGraphics.fillTriangle(
      cx + 25 + landOffset2, cy + 20,
      cx + 75 + landOffset2, cy + 90,
      cx + 10 + landOffset2, cy + 60
    );

    // East Asian Archipelago / Pacific Islands
    this.earthGraphics.fillStyle(0x22c55e, 0.9);
    this.earthGraphics.fillCircle(cx + 90 + landOffset2 * 0.8, cy - 35, 8);
    this.earthGraphics.fillCircle(cx + 102 + landOffset2 * 0.8, cy - 15, 6);
    this.earthGraphics.fillCircle(cx + 80 + landOffset2 * 0.8, cy + 55, 10);
    this.earthGraphics.fillCircle(cx - 85 + landOffset * 0.8, cy + 35, 7);

    // 4. Night-side City Lights (Twilight Glow)
    const cityPulse = 0.7 + Math.sin(time * 0.005) * 0.3;
    this.earthGraphics.fillStyle(0xfde047, cityPulse);
    this.earthGraphics.fillCircle(cx - 30 + landOffset, cy - 40, 3);
    this.earthGraphics.fillCircle(cx - 20 + landOffset, cy - 25, 2.5);
    this.earthGraphics.fillCircle(cx - 15 + landOffset, cy + 30, 3);
    this.earthGraphics.fillCircle(cx + 40 + landOffset2, cy - 55, 3.5);
    this.earthGraphics.fillCircle(cx + 85 + landOffset2, cy - 30, 3);
    this.earthGraphics.fillCircle(cx + 55 + landOffset2, cy + 10, 2.5);

    this.earthGraphics.fillStyle(0xf59e0b, cityPulse * 0.8);
    this.earthGraphics.fillCircle(cx - 28 + landOffset, cy - 38, 5);
    this.earthGraphics.fillCircle(cx + 42 + landOffset2, cy - 53, 6);
    this.earthGraphics.fillCircle(cx + 87 + landOffset2, cy - 28, 5);

    // 5. Polar Ice Caps (North & South Poles)
    this.earthGraphics.fillStyle(0xf8fafc, 0.95);
    this.earthGraphics.fillEllipse(cx, cy - R + 18, R * 0.9, 32);
    this.earthGraphics.fillStyle(0xe2e8f0, 0.7);
    this.earthGraphics.fillEllipse(cx, cy - R + 26, R * 0.7, 16);

    this.earthGraphics.fillStyle(0xf8fafc, 0.95);
    this.earthGraphics.fillEllipse(cx, cy + R - 18, R * 0.85, 30);
    this.earthGraphics.fillStyle(0xe2e8f0, 0.7);
    this.earthGraphics.fillEllipse(cx, cy + R - 24, R * 0.65, 14);

    // 6. Dynamic Atmospheric Cloud Systems & Cyclones
    const cloudRot = time * 0.0006;
    const cloudX1 = Math.cos(cloudRot * 1.2) * 45;
    const cloudX2 = Math.sin(cloudRot) * 40;

    // Cloud Shadows
    this.earthGraphics.fillStyle(0x0f172a, 0.25);
    this.earthGraphics.fillEllipse(cx - 20 + cloudX1, cy - 45, 65, 18);
    this.earthGraphics.fillEllipse(cx + 25 + cloudX2, cy + 20, 80, 22);

    // White Volumetric Clouds
    this.earthGraphics.fillStyle(0xffffff, 0.8);
    this.earthGraphics.fillEllipse(cx - 23 + cloudX1, cy - 48, 62, 16);
    this.earthGraphics.fillCircle(cx - 45 + cloudX1, cy - 50, 12);
    this.earthGraphics.fillCircle(cx - 10 + cloudX1, cy - 44, 14);

    this.earthGraphics.fillStyle(0xffffff, 0.7);
    this.earthGraphics.fillEllipse(cx + 22 + cloudX2, cy + 17, 78, 18);
    this.earthGraphics.fillCircle(cx + 50 + cloudX2, cy + 15, 11);
    this.earthGraphics.fillCircle(cx - 10 + cloudX2, cy + 20, 10);

    this.earthGraphics.fillStyle(0xf1f5f9, 0.55);
    this.earthGraphics.fillEllipse(cx - 50 + cloudX1 * 0.8, cy + 60, 50, 10);
    this.earthGraphics.fillEllipse(cx + 40 + cloudX2 * 0.8, cy - 80, 55, 12);

    // 7. Futuristic Orbital Defense Ring & Space Station Satellite
    this.earthGraphics.lineStyle(2, 0x38bdf8, 0.5);
    this.earthGraphics.strokeEllipse(cx, cy, R * 2.3, R * 0.5);
    this.earthGraphics.lineStyle(1, 0x7dd3fc, 0.8);
    this.earthGraphics.strokeEllipse(cx, cy, R * 2.3, R * 0.5);

    const orbitAngle = time * 0.0015;
    const satX = cx + Math.cos(orbitAngle) * (R * 1.15);
    const satY = cy + Math.sin(orbitAngle) * (R * 0.25);

    this.earthGraphics.fillStyle(0xf8fafc, 1);
    this.earthGraphics.fillRect(satX - 4, satY - 3, 8, 6);
    this.earthGraphics.fillStyle(0x38bdf8, 1);
    this.earthGraphics.fillRect(satX - 12, satY - 2, 6, 4);
    this.earthGraphics.fillRect(satX + 6, satY - 2, 6, 4);
    this.earthGraphics.fillStyle(0x22c55e, 1);
    this.earthGraphics.fillCircle(satX, satY - 3, 2);

    // Atmospheric Edge Outline
    this.earthGraphics.lineStyle(3, 0x38bdf8, 0.6);
    this.earthGraphics.strokeCircle(cx, cy, R);
  }

  private showFinalVictorySummary(): void {
    if (this.victoryOverlayContainer) return;

    const { width, height } = this.scale;
    SoundSystem.getInstance().playTrialComplete();

    // Hide narrative bar
    this.narrativeBg.setVisible(false);
    this.narrativeText.setVisible(false);

    // Create Victory Card Modal
    this.victoryOverlayContainer = this.add.container(width / 2, height / 2);
    this.victoryOverlayContainer.setDepth(200);

    // Dark Translucent Background Cover
    const cover = this.add.rectangle(0, 0, width, height, 0x030712, 0.92);
    cover.setInteractive();

    // Main Card
    const cardW = 560;
    const cardH = 440;
    const cardBg = this.add.rectangle(0, 0, cardW, cardH, 0x0f172a, 0.98);
    cardBg.setStrokeStyle(3.5, 0xfde047);

    // Golden Trophy Header Icon
    const trophyText = this.add.text(0, -165, '🌍🏆', { fontSize: '52px' }).setOrigin(0.5);

    const titleText = this.add.text(0, -105, '¡VICTORIA EN LA TIERRA!', {
      fontSize: '28px',
      fontStyle: 'bold',
      color: '#fde047',
    }).setOrigin(0.5);

    const subtitleText = this.add.text(0, -68, '✨ ¡Has derrotado al Jefe Final, salvado la Galaxia y regresado a la Tierra!', {
      fontSize: '13px',
      color: '#38bdf8',
    }).setOrigin(0.5);

    // Stats Grid Container
    const statsContainer = this.add.container(0, 5);

    const stat1Bg = this.add.rectangle(-130, 0, 230, 60, 0x1e293b, 1);
    stat1Bg.setStrokeStyle(1.5, 0x38bdf8);
    const stat1Title = this.add.text(-130, -12, '🌌 SECTORES LIBERADOS', { fontSize: '11px', color: '#cbd5e1' }).setOrigin(0.5);
    const stat1Val = this.add.text(-130, 10, '10 / 10 COMPLETO', { fontSize: '16px', fontStyle: 'bold', color: '#10b981' }).setOrigin(0.5);

    const totalCrystals = ShopManager.getInstance().crystals;
    const stat2Bg = this.add.rectangle(130, 0, 230, 60, 0x1e293b, 1);
    stat2Bg.setStrokeStyle(1.5, 0xf59e0b);
    const stat2Title = this.add.text(130, -12, '💎 CRISTALES OBTENIDOS', { fontSize: '11px', color: '#cbd5e1' }).setOrigin(0.5);
    const stat2Val = this.add.text(130, 10, `${totalCrystals} CRISTALES`, { fontSize: '16px', fontStyle: 'bold', color: '#fde047' }).setOrigin(0.5);

    statsContainer.add([stat1Bg, stat1Title, stat1Val, stat2Bg, stat2Title, stat2Val]);

    // Recompensa Dicóptica Banner
    const rewardBg = this.add.rectangle(0, 80, cardW - 60, 48, 0x1e1b4b, 1);
    rewardBg.setStrokeStyle(1.5, 0xa855f7);
    const rewardText = this.add.text(0, 80, '👁️ Recompensa Clínica: ¡100% de Entrenamiento Dicóptico Completado!', {
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#c084fc',
    }).setOrigin(0.5);

    // Buttons Container
    const btnContainer = this.add.container(0, 160);

    // Button 1: Volver al Mapa de Niveles
    const btn1Bg = this.add.rectangle(-130, 0, 230, 46, 0x0284c7, 1);
    btn1Bg.setStrokeStyle(2, 0x38bdf8);
    btn1Bg.setInteractive({ useHandCursor: true });
    const btn1Text = this.add.text(-130, 0, '🚀 MAPA DE NIVELES', {
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);

    btn1Bg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.cameras.main.fadeOut(500, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('PlanetSelectScene', { unlockedPlanets: 10 });
      });
    });

    // Button 2: Repetir Cinemática
    const btn2Bg = this.add.rectangle(130, 0, 230, 46, 0xd97706, 1);
    btn2Bg.setStrokeStyle(2, 0xfde047);
    btn2Bg.setInteractive({ useHandCursor: true });
    const btn2Text = this.add.text(130, 0, '🔄 REPETIR CINEMÁTICA', {
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);

    btn2Bg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.scene.restart();
    });

    btnContainer.add([btn1Bg, btn1Text, btn2Bg, btn2Text]);

    this.victoryOverlayContainer.add([
      cover,
      cardBg,
      trophyText,
      titleText,
      subtitleText,
      statsContainer,
      rewardBg,
      rewardText,
      btnContainer,
    ]);

    this.victoryOverlayContainer.setScale(0.85);
    this.victoryOverlayContainer.setAlpha(0);

    this.tweens.add({
      targets: this.victoryOverlayContainer,
      scale: 1,
      alpha: 1,
      duration: 400,
      ease: 'Back.easeOut',
    });
  }
}
