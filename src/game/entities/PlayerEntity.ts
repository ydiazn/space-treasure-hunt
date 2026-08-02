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
  private facingRight: boolean = true;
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

    // Name / Explorer Tag
    this.promptText = scene.add.text(0, -36, 'EXPLORER', {
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#38bdf8',
      backgroundColor: '#0f172a',
      padding: { x: 4, y: 2 },
    }).setOrigin(0.5);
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

    // 1. Keyboard Input
    if (this.cursors || this.keys) {
      if (this.cursors?.left.isDown || this.keys?.A.isDown) dx -= 1;
      if (this.cursors?.right.isDown || this.keys?.D.isDown) dx += 1;
      if (this.cursors?.up.isDown || this.keys?.W.isDown) dy -= 1;
      if (this.cursors?.down.isDown || this.keys?.S.isDown) dy += 1;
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

  public triggerShootPose(duration: number = 0.45): void {
    this.shootPoseTimer = duration;
  }

  private drawAvatar(animTime: number): void {
    this.graphics.clear();

    const dir = this.facingRight ? 1 : -1;
    const legOffset = Math.sin(animTime * 10) * 4;
    const bodyBob = Math.abs(Math.sin(animTime * 10)) * 3;

    // Shadow on ground
    this.graphics.fillStyle(0x000000, 0.35);
    this.graphics.fillEllipse(0, 18, 22, 6);

    // Jetpack / Rocket Backpack
    this.graphics.fillStyle(0x334155, 1);
    this.graphics.fillRoundedRect(-dir * 16 - 8, -20 - bodyBob, 14, 20, 4);
    this.graphics.lineStyle(1.5, 0x38bdf8, 0.8);
    this.graphics.strokeRoundedRect(-dir * 16 - 8, -20 - bodyBob, 14, 20, 4);

    // Jetpack Nozzle Flame
    if (this.isMoving) {
      this.graphics.fillStyle(0xf59e0b, 0.95);
      this.graphics.fillTriangle(
        -dir * 16 - 6, -0 - bodyBob,
        -dir * 16 + 2, -0 - bodyBob,
        -dir * 16 - 2, 12 - bodyBob
      );
      this.graphics.fillStyle(0x38bdf8, 0.9);
      this.graphics.fillTriangle(
        -dir * 16 - 4, -0 - bodyBob,
        -dir * 16 + 0, -0 - bodyBob,
        -dir * 16 - 2, 7 - bodyBob
      );
    }

    // Legs
    this.graphics.fillStyle(0x0284c7, 1); // Dark blue suit legs
    this.graphics.fillRoundedRect(-10, 6 + legOffset - bodyBob, 8, 12, 3);
    this.graphics.fillRoundedRect(2, 6 - legOffset - bodyBob, 8, 12, 3);

    // Boots (White with Gold Soles)
    this.graphics.fillStyle(0xf8fafc, 1);
    this.graphics.fillRoundedRect(-11, 14 + legOffset - bodyBob, 10, 6, 2);
    this.graphics.fillRoundedRect(1, 14 - legOffset - bodyBob, 10, 6, 2);
    this.graphics.fillStyle(0xf59e0b, 1);
    this.graphics.fillRect(-11, 18 + legOffset - bodyBob, 10, 2);
    this.graphics.fillRect(1, 18 - legOffset - bodyBob, 10, 2);

    // Space Suit Body
    this.graphics.fillStyle(0xf8fafc, 1); // Bright White Suit
    this.graphics.fillRoundedRect(-14, -14 - bodyBob, 28, 22, 7);
    this.graphics.lineStyle(2, 0xcbd5e1, 1);
    this.graphics.strokeRoundedRect(-14, -14 - bodyBob, 28, 22, 7);

    // Suit Blue/Gold Trim Lines & Chest Badge
    this.graphics.fillStyle(0x0284c7, 1);
    this.graphics.fillRect(-12, 0 - bodyBob, 24, 3);
    this.graphics.fillStyle(0xf59e0b, 1);
    this.graphics.fillCircle(-2 * dir, -6 - bodyBob, 4);

    // Shoulder Pads & Arms
    this.graphics.fillStyle(0x0284c7, 1);
    this.graphics.fillCircle(-13, -10 - bodyBob, 5);
    this.graphics.fillCircle(13, -10 - bodyBob, 5);

    if (this.shootPoseTimer > 0) {
      // CUPHEAD FINGER-GUN SHOOTING POSE (👉 / 👈)
      // Back arm
      const backArmX = dir === 1 ? -12 : 6;
      this.graphics.fillStyle(0xf8fafc, 1);
      this.graphics.fillRoundedRect(backArmX, -8 - bodyBob, 6, 10, 3);

      // Outstretched Shooting Arm Sleeve
      const armX = dir === 1 ? 2 : -24;
      const armW = 22;
      this.graphics.fillStyle(0xf8fafc, 1);
      this.graphics.fillRoundedRect(armX, -12 - bodyBob, armW, 8, 3);
      this.graphics.lineStyle(1.5, 0x0284c7, 1);
      this.graphics.strokeRoundedRect(armX, -12 - bodyBob, armW, 8, 3);

      // Cuphead White Glove / Palm
      const palmX = dir * 24;
      const palmY = -8 - bodyBob;
      this.graphics.fillStyle(0xffffff, 1);
      this.graphics.fillCircle(palmX, palmY, 6);
      this.graphics.lineStyle(1.5, 0x0f172a, 1);
      this.graphics.strokeCircle(palmX, palmY, 6);

      // Extended Pointing Index Finger (Gun Barrel)
      const fingerX = dir === 1 ? palmX : palmX - 14;
      const fingerW = 14;
      this.graphics.fillStyle(0xffffff, 1);
      this.graphics.fillRoundedRect(fingerX, -10 - bodyBob, fingerW, 4, 2);
      this.graphics.lineStyle(1.5, 0x0f172a, 1);
      this.graphics.strokeRoundedRect(fingerX, -10 - bodyBob, fingerW, 4, 2);

      // Raised Thumb (Gun Hammer)
      const thumbX = dir === 1 ? palmX - 2 : palmX - 2;
      this.graphics.fillStyle(0xffffff, 1);
      this.graphics.fillRoundedRect(thumbX, -17 - bodyBob, 4, 9, 2);
      this.graphics.lineStyle(1.5, 0x0f172a, 1);
      this.graphics.strokeRoundedRect(thumbX, -17 - bodyBob, 4, 9, 2);

      // Muzzle Energy Spark / Plasma Flash at Fingertip
      const tipX = palmX + dir * 14;
      const tipY = -8 - bodyBob;

      this.graphics.fillStyle(0x38bdf8, 0.85);
      this.graphics.fillCircle(tipX, tipY, 8);
      this.graphics.fillStyle(0xfbbf24, 0.95);
      this.graphics.fillCircle(tipX, tipY, 5);
      this.graphics.fillStyle(0xffffff, 1);
      this.graphics.fillCircle(tipX, tipY, 2.5);

      this.graphics.lineStyle(2, 0x38bdf8, 0.9);
      this.graphics.lineBetween(tipX, tipY, tipX + dir * 10, tipY - 5);
      this.graphics.lineBetween(tipX, tipY, tipX + dir * 12, tipY);
      this.graphics.lineBetween(tipX, tipY, tipX + dir * 10, tipY + 5);
    } else {
      // Normal Resting Arms
      this.graphics.fillStyle(0xf8fafc, 1);
      this.graphics.fillRoundedRect(-14, -8 - bodyBob, 6, 12, 3);
      this.graphics.fillRoundedRect(8, -8 - bodyBob, 6, 12, 3);
      this.graphics.lineStyle(1.5, 0x0284c7, 1);
      this.graphics.strokeRoundedRect(-14, -8 - bodyBob, 6, 12, 3);
      this.graphics.strokeRoundedRect(8, -8 - bodyBob, 6, 12, 3);
    }

    // Cute Astronaut Helmet
    this.graphics.fillStyle(0xf8fafc, 1);
    this.graphics.fillCircle(0, -22 - bodyBob, 17);
    this.graphics.lineStyle(2, 0x38bdf8, 1);
    this.graphics.strokeCircle(0, -22 - bodyBob, 17);

    // Helmet Ear Pads / Antenna Base
    this.graphics.fillStyle(0x0284c7, 1);
    this.graphics.fillCircle(-16, -22 - bodyBob, 5);
    this.graphics.fillCircle(16, -22 - bodyBob, 5);

    // Antenna Light at Top of Helmet
    this.graphics.lineStyle(2, 0x38bdf8, 1);
    this.graphics.lineBetween(0, -39 - bodyBob, 0, -44 - bodyBob);
    this.graphics.fillStyle(0x38bdf8, 1);
    this.graphics.fillCircle(0, -45 - bodyBob, 3);

    // Glowing Curved Visor (Dark Cyan/Blue with glowing eyes)
    this.graphics.fillStyle(0x0f172a, 0.95); // Visor Dark Glass
    const visorX = dir * 3;
    this.graphics.fillEllipse(visorX, -22 - bodyBob, 22, 14);
    this.graphics.lineStyle(1.5, 0x38bdf8, 0.9);
    this.graphics.strokeEllipse(visorX, -22 - bodyBob, 22, 14);

    // Expressive Cyan Eyes on Visor
    this.graphics.fillStyle(0x38bdf8, 1);
    this.graphics.fillCircle(visorX - 5, -23 - bodyBob, 3);
    this.graphics.fillCircle(visorX + 5, -23 - bodyBob, 3);
    // Eye shine highlights
    this.graphics.fillStyle(0xffffff, 1);
    this.graphics.fillCircle(visorX - 6, -24 - bodyBob, 1);
    this.graphics.fillCircle(visorX + 4, -24 - bodyBob, 1);

    // Visor Glass Reflection Highlight
    this.graphics.fillStyle(0xffffff, 0.4);
    this.graphics.fillEllipse(visorX - 4, -26 - bodyBob, 6, 2);
  }

  public isFacingRight(): boolean {
    return this.facingRight;
  }

  public setFacingRight(facing: boolean): void {
    this.facingRight = facing;
    this.drawAvatar(0);
  }
}
