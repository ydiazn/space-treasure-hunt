import Phaser from 'phaser';
import { DichopticObject } from './DichopticObject';

export class PlayerEntity extends DichopticObject {
  private graphics: Phaser.GameObjects.Graphics;
  private shadowGraphics: Phaser.GameObjects.Graphics;
  private promptText: Phaser.GameObjects.Text;

  private speed: number = 220; // Movement speed
  public vx: number = 0;
  public vy: number = 0;
  public isMoving: boolean = false;
  public facingRight: boolean = true;
  private animTimer: number = 0;
  private shootPoseTimer: number = 0; // Cuphead finger-gun pose timer

  // Touch / Click destination
  private targetX: number | null = null;
  private targetY: number | null = null;

  // Controls
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys?: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  };

  // Moon Gravity & Jump State
  private jumpZ: number = 0;
  private vz: number = 0;
  private isGrounded: boolean = true;
  private particleTimer: number = 0;

  // Movement bounds constraints
  private minX: number = 30;
  private maxX: number = 3170;
  private minY: number = 440;
  private maxY: number = 680;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    // Player is visible to BOTH eyes (binocular context)
    super(scene, x, y, 'BOTH');

    // Shadow underneath player
    this.shadowGraphics = scene.add.graphics();
    this.shadowGraphics.fillStyle(0x000000, 0.35);
    this.shadowGraphics.fillEllipse(0, 18, 30, 10);
    this.container.add(this.shadowGraphics);

    // Player Avatar Graphics
    this.graphics = scene.add.graphics();
    this.container.add(this.graphics);

    // Name / Explorer Tag - Sleek Cyan-Bordered Pill Badge
    this.promptText = scene.add.text(0, -56, '⭐ CAPITÁN EXPLORADOR ⭐', {
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#fde047',
      backgroundColor: '#091122',
      padding: { x: 10, y: 4 },
    }).setOrigin(0.5);
    this.promptText.setStroke('#0f172a', 2.5);
    this.container.add(this.promptText);

    // Setup Keyboard Controls
    if (scene.input.keyboard) {
      this.cursors = scene.input.keyboard.createCursorKeys();
      this.keys = {
        W: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      };
    }

    this.drawAvatar(0);
  }

  public jump(): boolean {
    if (!this.isGrounded) return false;

    this.isGrounded = false;
    this.vz = -210; // Moderate, gentle Moon gravity jump height!
    this.graphics.setScale(1, 1);

    // Launch dust particles
    this.triggerJumpLaunchEffects();
    return true;
  }

  public getIsGrounded(): boolean {
    return this.isGrounded;
  }

  public getJumpZ(): number {
    return this.jumpZ;
  }

  public setSpeed(speed: number): void {
    this.speed = speed;
  }

  public setBounds(minX: number, maxX: number, minY: number, maxY: number): void {
    this.minX = minX;
    this.maxX = maxX;
    this.minY = minY;
    this.maxY = maxY;
  }

  public setDestination(x: number, y: number): void {
    this.targetX = Phaser.Math.Clamp(x, this.minX, this.maxX);
    this.targetY = Phaser.Math.Clamp(y, this.minY, this.maxY);
  }

  public clearDestination(): void {
    this.targetX = null;
    this.targetY = null;
  }

  public update(delta: number, worldWidth: number, worldHeight: number): void {
    let dx = 0;
    let dy = 0;

    // 1. Keyboard Input for horizontal/vertical walking and jump
    if (this.cursors || this.keys) {
      if (this.cursors?.left.isDown || this.keys?.A.isDown) dx -= 1;
      if (this.cursors?.right.isDown || this.keys?.D.isDown) dx += 1;
      if (this.cursors?.down.isDown || this.keys?.S.isDown) dy += 1;

      // W key or Up Arrow key triggers Jump
      if (
        (this.cursors?.up && Phaser.Input.Keyboard.JustDown(this.cursors.up)) ||
        (this.keys?.W && Phaser.Input.Keyboard.JustDown(this.keys.W))
      ) {
        this.jump();
      }
    }

    if (dx !== 0 || dy !== 0) {
      // Clear touch target if keyboard is used
      this.targetX = null;
      this.targetY = null;
    } else if (this.targetX !== null && this.targetY !== null) {
      // 2. Touch / Click destination movement
      const curX = this.container.x;
      const curY = this.container.y;
      const dist = Phaser.Math.Distance.Between(curX, curY, this.targetX, this.targetY);

      if (dist > 10) {
        const angle = Phaser.Math.Angle.Between(curX, curY, this.targetX, this.targetY);
        dx = Math.cos(angle);
        dy = Math.sin(angle);
      } else {
        this.targetX = null;
        this.targetY = null;
      }
    }

    // Normalize diagonal velocity
    if (dx !== 0 && dy !== 0) {
      const len = Math.sqrt(dx * dx + dy * dy);
      dx /= len;
      dy /= len;
    }

    this.vx = dx * this.speed;
    this.vy = dy * this.speed;
    this.isMoving = dx !== 0 || dy !== 0;

    // Facing direction
    if (dx > 0) this.facingRight = true;
    if (dx < 0) this.facingRight = false;

    // Apply movement & world bounds collision
    const dt = delta / 1000;
    let newX = this.container.x + this.vx * dt;
    let newY = this.container.y + this.vy * dt;

    newX = Phaser.Math.Clamp(newX, this.minX, this.maxX);
    newY = Phaser.Math.Clamp(newY, this.minY, this.maxY);

    this.container.setPosition(newX, newY);

    // 3. Low Moon Gravity Physics calculation
    if (!this.isGrounded || this.jumpZ > 0) {
      const MOON_GRAVITY = 280; // Slow, floaty Moon gravity!
      this.vz += MOON_GRAVITY * dt;
      this.jumpZ -= this.vz * dt;

      // Spawn floating stardust sparkles while floating in moon air
      this.particleTimer += delta;
      if (this.particleTimer > 80 && this.jumpZ > 15) {
        this.particleTimer = 0;
        this.spawnAirSparkle();
      }

      if (this.jumpZ <= 0) {
        this.jumpZ = 0;
        this.vz = 0;
        this.isGrounded = true;

        // Squishy Landing squash & Moon dust impact
        this.triggerLandingEffects();
      }
    }

    // Offset Avatar graphics and name prompt according to jump height (jumpZ)
    this.graphics.setY(-this.jumpZ);
    this.promptText.setY(-56 - this.jumpZ);

    // Scale shadow dynamically based on distance from ground
    const shadowScale = Math.max(0.3, 1 - this.jumpZ / 180);
    const shadowAlpha = Math.max(0.12, 0.35 - this.jumpZ / 300);
    this.shadowGraphics.setScale(shadowScale, shadowScale);
    this.shadowGraphics.setAlpha(shadowAlpha);

    // Animation bobbing
    if (this.isMoving) {
      this.animTimer += delta * 0.012;
    } else {
      this.animTimer = 0;
    }

    // Shoot Pose Timer countdown
    if (this.shootPoseTimer > 0) {
      this.shootPoseTimer -= dt;
      if (this.shootPoseTimer < 0) this.shootPoseTimer = 0;
    }

    this.drawAvatar(this.animTimer);
  }

  private triggerJumpLaunchEffects(): void {
    // Keep avatar at 100% normal scale
    this.graphics.setScale(1, 1);

    // Launch Moon Dust ring
    const pos = this.getPosition();
    const colors = [0x38bdf8, 0xfde047, 0x34d399, 0xffffff];

    for (let i = 0; i < 8; i++) {
      const pColor = Phaser.Utils.Array.GetRandom(colors);
      const angle = (i * Math.PI * 2) / 8;
      const speed = Phaser.Math.Between(30, 70);

      const particle = this.scene.add.graphics();
      particle.fillStyle(pColor, 0.9);
      particle.fillCircle(0, 0, Phaser.Math.Between(2, 5));
      particle.setPosition(pos.x, pos.y + 12);
      particle.setDepth(200);

      this.scene.tweens.add({
        targets: particle,
        x: pos.x + Math.cos(angle) * speed,
        y: pos.y + 12 + Math.sin(angle) * (speed * 0.4),
        alpha: 0,
        scale: 0.2,
        duration: 400,
        ease: 'Quad.easeOut',
        onComplete: () => particle.destroy(),
      });
    }
  }

  private triggerLandingEffects(): void {
    // Ensure avatar remains at 100% normal scale
    this.graphics.setScale(1, 1);

    // Landing Moon Dust impact
    const pos = this.getPosition();
    for (let i = 0; i < 10; i++) {
      const offsetX = Phaser.Math.Between(-18, 18);
      const dust = this.scene.add.graphics();
      dust.fillStyle(0xe2e8f0, 0.8);
      dust.fillCircle(0, 0, Phaser.Math.Between(3, 6));
      dust.setPosition(pos.x + offsetX, pos.y + 15);
      dust.setDepth(200);

      this.scene.tweens.add({
        targets: dust,
        x: pos.x + offsetX + Phaser.Math.Between(-25, 25),
        y: pos.y + 12 - Phaser.Math.Between(5, 20),
        alpha: 0,
        scale: 0.1,
        duration: 350,
        ease: 'Quad.easeOut',
        onComplete: () => dust.destroy(),
      });
    }
  }

  private spawnAirSparkle(): void {
    const pos = this.getPosition();
    const icons = ['✨', '⭐', '💫', '🚀'];
    const icon = Phaser.Utils.Array.GetRandom(icons);

    const sparkle = this.scene.add.text(
      pos.x + Phaser.Math.Between(-12, 12),
      pos.y - this.jumpZ + 10,
      icon,
      { fontSize: '11px' }
    ).setOrigin(0.5).setDepth(220);

    this.scene.tweens.add({
      targets: sparkle,
      y: pos.y - this.jumpZ + Phaser.Math.Between(20, 35),
      alpha: 0,
      scale: 1.3,
      duration: 450,
      ease: 'Quad.easeOut',
      onComplete: () => sparkle.destroy(),
    });
  }

  public triggerShootPose(duration: number = 0.45): void {
    this.shootPoseTimer = duration;
  }

  private drawAvatar(animTime: number): void {
    this.graphics.clear();

    const dir = this.facingRight ? 1 : -1;
    const legOffset = Math.sin(animTime * 10) * 5;
    const bodyBob = Math.abs(Math.sin(animTime * 10)) * 3;
    const pulseFactor = Math.sin(animTime * 6);

    // 1. Dynamic Energy Halo / Field Aura
    this.graphics.fillStyle(0x38bdf8, 0.12 + pulseFactor * 0.05);
    this.graphics.fillCircle(0, -12 - bodyBob, 32);
    this.graphics.lineStyle(1.5, 0x0284c7, 0.35);
    this.graphics.strokeCircle(0, -12 - bodyBob, 32);

    this.graphics.fillStyle(0xf59e0b, 0.08);
    this.graphics.fillCircle(0, -12 - bodyBob, 26);

    // 2. High-Tech Jetpack / Rocket Backpack (Back Layer)
    const jpX = -dir * 18 - 8;
    const jpY = -22 - bodyBob;

    // Jetpack Body Structure
    this.graphics.fillStyle(0x0f172a, 1);
    this.graphics.fillRoundedRect(jpX, jpY, 16, 22, 4);
    this.graphics.lineStyle(1.5, 0x38bdf8, 0.9);
    this.graphics.strokeRoundedRect(jpX, jpY, 16, 22, 4);

    // Metallic Heat Warning Stripes
    this.graphics.fillStyle(0xf59e0b, 1);
    this.graphics.fillRect(jpX + 3, jpY + 4, 10, 2);
    this.graphics.fillRect(jpX + 3, jpY + 8, 10, 2);

    // Twin Thruster Exhaust Nozzles
    this.graphics.fillStyle(0x334155, 1);
    this.graphics.fillRoundedRect(jpX + 2, jpY + 20, 5, 5, 1);
    this.graphics.fillRoundedRect(jpX + 9, jpY + 20, 5, 5, 1);
    this.graphics.lineStyle(1, 0x38bdf8, 0.8);
    this.graphics.strokeRoundedRect(jpX + 2, jpY + 20, 5, 5, 1);
    this.graphics.strokeRoundedRect(jpX + 9, jpY + 20, 5, 5, 1);

    // Multi-Stage Jetpack Rocket Flame
    if (this.isMoving) {
      const flameL = 14 + Math.sin(animTime * 22) * 5;

      // Primary Outer Flame Flare (Orange/Red)
      this.graphics.fillStyle(0xef4444, 0.95);
      this.graphics.fillTriangle(jpX + 1, jpY + 24, jpX + 15, jpY + 24, jpX + 8, jpY + 24 + flameL);

      // Mid Flame (Golden Amber)
      this.graphics.fillStyle(0xf59e0b, 0.95);
      this.graphics.fillTriangle(jpX + 3, jpY + 24, jpX + 13, jpY + 24, jpX + 8, jpY + 24 + flameL * 0.75);

      // Core Plasma Needle (Bright Cyan/White)
      this.graphics.fillStyle(0x38bdf8, 1);
      this.graphics.fillTriangle(jpX + 5, jpY + 24, jpX + 11, jpY + 24, jpX + 8, jpY + 24 + flameL * 0.5);

      this.graphics.fillStyle(0xffffff, 1);
      this.graphics.fillTriangle(jpX + 6, jpY + 24, jpX + 10, jpY + 24, jpX + 8, jpY + 24 + flameL * 0.3);
    }

    // 3. Legs & Magnetic Thruster Boots
    const leftLegY = 6 + legOffset - bodyBob;
    const rightLegY = 6 - legOffset - bodyBob;

    // Suit Thighs & Knees (Articulated Navy / Blue Plates)
    this.graphics.fillStyle(0x0284c7, 1);
    this.graphics.fillRoundedRect(-11, leftLegY, 9, 13, 3);
    this.graphics.fillRoundedRect(2, rightLegY, 9, 13, 3);

    // Knee Armor Guards
    this.graphics.fillStyle(0x0f172a, 1);
    this.graphics.fillRoundedRect(-10, leftLegY + 4, 7, 5, 2);
    this.graphics.fillRoundedRect(3, rightLegY + 4, 7, 5, 2);
    this.graphics.lineStyle(1, 0x38bdf8, 0.8);
    this.graphics.strokeRoundedRect(-10, leftLegY + 4, 7, 5, 2);
    this.graphics.strokeRoundedRect(3, rightLegY + 4, 7, 5, 2);

    // Space Boots (Pristine White with Gold Soles & Dark Outline)
    this.graphics.fillStyle(0xf8fafc, 1);
    this.graphics.fillRoundedRect(-12, leftLegY + 13, 11, 7, 2);
    this.graphics.fillRoundedRect(1, rightLegY + 13, 11, 7, 2);
    this.graphics.lineStyle(2, 0x090d16, 1);
    this.graphics.strokeRoundedRect(-12, leftLegY + 13, 11, 7, 2);
    this.graphics.strokeRoundedRect(1, rightLegY + 13, 11, 7, 2);

    // Boot Gold Tread Sole
    this.graphics.fillStyle(0xf59e0b, 1);
    this.graphics.fillRect(-12, leftLegY + 18, 11, 2.5);
    this.graphics.fillRect(1, rightLegY + 18, 11, 2.5);

    // Boot Heel Thruster LEDs
    this.graphics.fillStyle(0x38bdf8, 1);
    this.graphics.fillCircle(-10, leftLegY + 16, 1.5);
    this.graphics.fillCircle(3, rightLegY + 16, 1.5);

    // 4. Main Torso Armor & Arc Reactor Core
    const torsoY = -15 - bodyBob;

    // Composite White Armor Shell with Crisp Dark Outline
    this.graphics.fillStyle(0xf8fafc, 1);
    this.graphics.fillRoundedRect(-15, torsoY, 30, 23, 7);
    this.graphics.lineStyle(2.4, 0x090d16, 1);
    this.graphics.strokeRoundedRect(-15, torsoY, 30, 23, 7);

    // Gold Collar & Trim
    this.graphics.fillStyle(0xf59e0b, 1);
    this.graphics.fillRoundedRect(-13, torsoY + 2, 26, 3, 1);

    // Tactical Utility Belt
    this.graphics.fillStyle(0x0f172a, 1);
    this.graphics.fillRect(-14, torsoY + 16, 28, 5);
    this.graphics.fillStyle(0xf59e0b, 1); // Gold Buckle
    this.graphics.fillRect(-4, torsoY + 16, 8, 5);
    this.graphics.fillStyle(0x38bdf8, 1); // Cyan Ammo Pouch / Battery
    this.graphics.fillRect(dir * 8 - 3, torsoY + 17, 6, 3);

    // Arc-Reactor Life Support Core (Pulsing Energy Chestpiece)
    const reactorX = -2 * dir;
    const reactorY = torsoY + 9;

    this.graphics.fillStyle(0x0f172a, 1);
    this.graphics.fillCircle(reactorX, reactorY, 6);
    this.graphics.fillStyle(0x0284c7, 1);
    this.graphics.fillCircle(reactorX, reactorY, 4.5);
    this.graphics.fillStyle(0x38bdf8, 1);
    this.graphics.fillCircle(reactorX, reactorY, 3);
    this.graphics.fillStyle(0xffffff, 0.9 + pulseFactor * 0.1);
    this.graphics.fillCircle(reactorX, reactorY, 1.5);

    this.graphics.lineStyle(1.5, 0x38bdf8, 0.9);
    this.graphics.strokeCircle(reactorX, reactorY, 6);

    // 5. Shoulder Pauldrons & Arms
    this.graphics.fillStyle(0x0284c7, 1);
    this.graphics.fillCircle(-14, torsoY + 4, 5.5);
    this.graphics.fillCircle(14, torsoY + 4, 5.5);
    this.graphics.lineStyle(1, 0x38bdf8, 0.9);
    this.graphics.strokeCircle(-14, torsoY + 4, 5.5);
    this.graphics.strokeCircle(14, torsoY + 4, 5.5);

    if (this.shootPoseTimer > 0) {
      // CUPHEAD FINGER-GUN SHOOTING POSE (👉 / 👈) WITH LASER & PLASMA FLASH
      const backArmX = dir === 1 ? -13 : 7;
      this.graphics.fillStyle(0xf8fafc, 1);
      this.graphics.fillRoundedRect(backArmX, torsoY + 6, 6, 11, 3);

      // Outstretched Shooting Arm Sleeve
      const armX = dir === 1 ? 2 : -25;
      const armW = 23;
      this.graphics.fillStyle(0xf8fafc, 1);
      this.graphics.fillRoundedRect(armX, torsoY + 2, armW, 9, 4);
      this.graphics.lineStyle(1.5, 0x0284c7, 1);
      this.graphics.strokeRoundedRect(armX, torsoY + 2, armW, 9, 4);

      // Wrist Cuff Energy Ring
      this.graphics.fillStyle(0x38bdf8, 1);
      this.graphics.fillRect(dir === 1 ? armX + 16 : armX + 2, torsoY + 2, 4, 9);

      // White Astronaut Glove
      const palmX = dir * 25;
      const palmY = torsoY + 6;
      this.graphics.fillStyle(0xffffff, 1);
      this.graphics.fillCircle(palmX, palmY, 6.5);
      this.graphics.lineStyle(1.5, 0x0f172a, 1);
      this.graphics.strokeCircle(palmX, palmY, 6.5);

      // Extended Pointing Index Finger (Gun Barrel)
      const fingerX = dir === 1 ? palmX : palmX - 15;
      const fingerW = 15;
      this.graphics.fillStyle(0xffffff, 1);
      this.graphics.fillRoundedRect(fingerX, torsoY + 4, fingerW, 4.5, 2);
      this.graphics.lineStyle(1.5, 0x0f172a, 1);
      this.graphics.strokeRoundedRect(fingerX, torsoY + 4, fingerW, 4.5, 2);

      // Raised Thumb (Gun Hammer)
      const thumbX = palmX - 2;
      this.graphics.fillStyle(0xffffff, 1);
      this.graphics.fillRoundedRect(thumbX, torsoY - 4, 4.5, 9, 2);
      this.graphics.lineStyle(1.5, 0x0f172a, 1);
      this.graphics.strokeRoundedRect(thumbX, torsoY - 4, 4.5, 9, 2);

      // Laser Sight Targeting Line
      const tipX = palmX + dir * 15;
      const tipY = torsoY + 6;

      this.graphics.lineStyle(1, 0x38bdf8, 0.4);
      this.graphics.lineBetween(tipX, tipY, tipX + dir * 80, tipY);

      // Muzzle Plasma Flash Starburst
      this.graphics.fillStyle(0x38bdf8, 0.4);
      this.graphics.fillCircle(tipX, tipY, 12);
      this.graphics.fillStyle(0xfbbf24, 0.85);
      this.graphics.fillCircle(tipX, tipY, 7);
      this.graphics.fillStyle(0xffffff, 1);
      this.graphics.fillCircle(tipX, tipY, 3.5);

      this.graphics.lineStyle(2, 0x38bdf8, 0.9);
      this.graphics.lineBetween(tipX, tipY, tipX + dir * 14, tipY - 7);
      this.graphics.lineBetween(tipX, tipY, tipX + dir * 16, tipY);
      this.graphics.lineBetween(tipX, tipY, tipX + dir * 14, tipY + 7);
    } else {
      // Normal Resting Arms
      this.graphics.fillStyle(0xf8fafc, 1);
      this.graphics.fillRoundedRect(-15, torsoY + 6, 7, 13, 3);
      this.graphics.fillRoundedRect(8, torsoY + 6, 7, 13, 3);
      this.graphics.lineStyle(1.5, 0x0284c7, 1);
      this.graphics.strokeRoundedRect(-15, torsoY + 6, 7, 13, 3);
      this.graphics.strokeRoundedRect(8, torsoY + 6, 7, 13, 3);

      // Blue Wrist Cuffs
      this.graphics.fillStyle(0x0284c7, 1);
      this.graphics.fillRect(-15, torsoY + 16, 7, 3);
      this.graphics.fillRect(8, torsoY + 16, 7, 3);
    }

    // 6. High-Tech Astronaut Helmet & Visor
    const headY = -24 - bodyBob;

    // Glossy White Helmet Dome with Crisp Dark Comic Outline + Blue Accent Rim
    this.graphics.fillStyle(0xf8fafc, 1);
    this.graphics.fillCircle(0, headY, 18.5);
    this.graphics.lineStyle(2.6, 0x090d16, 1);
    this.graphics.strokeCircle(0, headY, 18.5);
    this.graphics.lineStyle(1.5, 0x38bdf8, 0.85);
    this.graphics.strokeCircle(0, headY, 16.5);

    // Helmet Side Searchlights / Ear Caps
    this.graphics.fillStyle(0x0284c7, 1);
    this.graphics.fillCircle(-17, headY, 5.5);
    this.graphics.fillCircle(17, headY, 5.5);
    this.graphics.lineStyle(1.8, 0x090d16, 1);
    this.graphics.strokeCircle(-17, headY, 5.5);
    this.graphics.strokeCircle(17, headY, 5.5);
    this.graphics.fillStyle(0xfbbf24, 0.95); // Gold Spotlight Lens
    this.graphics.fillCircle(-17 + dir * 1, headY, 2.5);
    this.graphics.fillCircle(17 + dir * 1, headY, 2.5);

    // Antenna Base & Pulsing Communication Beacon Light
    this.graphics.lineStyle(2, 0x38bdf8, 1);
    this.graphics.lineBetween(0, headY - 18, 0, headY - 24);

    this.graphics.fillStyle(0x38bdf8, 0.3 + pulseFactor * 0.2);
    this.graphics.fillCircle(0, headY - 25, 6);
    this.graphics.fillStyle(0x38bdf8, 1);
    this.graphics.fillCircle(0, headY - 25, 3.5);
    this.graphics.fillStyle(0xffffff, 1);
    this.graphics.fillCircle(0, headY - 25, 1.5);

    // Glowing Curved Gold/Cyan Visor
    const visorX = dir * 3;
    this.graphics.fillStyle(0x090d16, 0.96); // Visor Dark Glass Base
    this.graphics.fillEllipse(visorX, headY, 23, 15);

    this.graphics.lineStyle(2, 0x38bdf8, 0.95);
    this.graphics.strokeEllipse(visorX, headY, 23, 15);

    // Visor Iridescent Gradient Tint Rim
    this.graphics.fillStyle(0x0284c7, 0.3);
    this.graphics.fillEllipse(visorX + dir * 2, headY, 19, 12);

    // Expressive Cyan Digital Eyes on Visor
    this.graphics.fillStyle(0x38bdf8, 1);
    this.graphics.fillCircle(visorX - 5, headY - 1, 3.5);
    this.graphics.fillCircle(visorX + 5, headY - 1, 3.5);

    // Pupil Shine Highlights
    this.graphics.fillStyle(0xffffff, 1);
    this.graphics.fillCircle(visorX - 6, headY - 2, 1.2);
    this.graphics.fillCircle(visorX + 4, headY - 2, 1.2);

    // Metallic Visor Glass Specular Reflection Curves
    this.graphics.fillStyle(0xffffff, 0.45);
    this.graphics.fillEllipse(visorX - 5, headY - 5, 8, 2.5);
    this.graphics.fillStyle(0xffffff, 0.25);
    this.graphics.fillEllipse(visorX + 4, headY + 4, 6, 1.5);
  }

  public isFacingRight(): boolean {
    return this.facingRight;
  }

  public setFacingRight(facing: boolean): void {
    this.facingRight = facing;
    this.drawAvatar(0);
  }
}
