import Phaser from 'phaser';
import { VisualChannel } from '../../types';
import { DichopticObject } from './DichopticObject';

export type EnemyType =
  | 'dron_explorador'
  | 'cristalino_corrupto'
  | 'torreta_laser'
  | 'saltarin_astral'
  | 'robotico_guardian'
  | 'boss_crystal_lord';

export interface EnemyAttackData {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  weaponName: string;
  projectileType: 'laser' | 'crystal_spike' | 'photon_beam' | 'star_blade' | 'shock_orb' | 'boss_orb';
  color: number;
  speed: number;
  damage: number;
}

export class EnemyEntity extends DichopticObject {
  public enemyType: EnemyType;
  public enemyName: string;
  public hp: number = 1;
  public maxHp: number = 1;
  public isDefeated: boolean = false;
  
  private graphics: Phaser.GameObjects.Graphics;
  private labelText: Phaser.GameObjects.Text;
  private patrolMinX: number;
  private patrolMaxX: number;
  private moveSpeed: number = 60;
  private direction: number = 1;
  private animTimer: number = 0;
  private attackCooldownTimer: number = 0;

  private bossAttackCounter: number = 0;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    type: EnemyType,
    name: string,
    channel: VisualChannel = 'BOTH'
  ) {
    super(scene, x, y, channel);
    this.enemyType = type;
    this.enemyName = name;
    this.patrolMinX = x - 120;
    this.patrolMaxX = x + 120;
    this.attackCooldownTimer = Phaser.Math.Between(1000, 2500); // Stagger initial attacks

    if (type === 'boss_crystal_lord') {
      this.hp = 500;
      this.maxHp = 500;
    } else if (type === 'robotico_guardian') {
      this.hp = 12;
      this.maxHp = 12;
    } else if (type === 'torreta_laser') {
      this.hp = 8;
      this.maxHp = 8;
    } else if (type === 'cristalino_corrupto') {
      this.hp = 5;
      this.maxHp = 5;
    } else if (type === 'saltarin_astral') {
      this.hp = 5;
      this.maxHp = 5;
    } else {
      this.hp = 3;
      this.maxHp = 3;
    }

    this.graphics = scene.add.graphics();
    this.container.add(this.graphics);

    this.labelText = scene.add.text(0, -68, name, {
      fontSize: '11px',
      fontStyle: 'bold',
      color: type === 'boss_crystal_lord' ? '#fde047' : '#f43f5e',
      backgroundColor: '#1e293b',
      padding: { x: 6, y: 3 },
    }).setOrigin(0.5);
    this.container.add(this.labelText);

    this.drawEnemy();
  }

  private drawEnemy(): void {
    this.graphics.clear();

    switch (this.enemyType) {
      case 'dron_explorador': {
        // Metallic circular drone with glowing red eye & side rotors
        this.graphics.fillStyle(0x0f172a, 0.3);
        this.graphics.fillEllipse(0, 18, 26, 6);

        this.graphics.fillStyle(0x334155, 0.95);
        this.graphics.fillCircle(0, 0, 20);
        this.graphics.lineStyle(2, 0x38bdf8, 1);
        this.graphics.strokeCircle(0, 0, 20);

        // Chrome rim
        this.graphics.lineStyle(1.5, 0x94a3b8, 0.9);
        this.graphics.strokeCircle(0, 0, 16);

        // Top Antenna
        this.graphics.lineStyle(2, 0x38bdf8, 1);
        this.graphics.lineBetween(0, -20, 0, -28);
        this.graphics.fillStyle(0xef4444, 1);
        this.graphics.fillCircle(0, -29, 3.5);

        // Glowing scanning lens
        this.graphics.fillStyle(0xef4444, 1);
        this.graphics.fillCircle(0, -1, 7);
        this.graphics.fillStyle(0xfbbf24, 1);
        this.graphics.fillCircle(-2, -3, 2.5);

        // Side rotors
        this.graphics.fillStyle(0x475569, 1);
        this.graphics.fillRect(-30, -5, 10, 6);
        this.graphics.fillRect(20, -5, 10, 6);
        this.graphics.fillStyle(0x38bdf8, 0.8);
        this.graphics.fillRect(-28, -2, 6, 2);
        this.graphics.fillRect(22, -2, 6, 2);

        // 🔫 WEAPON: Doble Pistola Láser de Plasma (Twin Side Plasma Cannons)
        this.graphics.fillStyle(0x0284c7, 1);
        this.graphics.fillRect(-26, 4, 12, 5);
        this.graphics.fillRect(14, 4, 12, 5);
        this.graphics.fillStyle(0x38bdf8, 1);
        this.graphics.fillCircle(-26, 6.5, 3);
        this.graphics.fillCircle(26, 6.5, 3);
        break;
      }

      case 'cristalino_corrupto': {
        // Dark corrupted crimson faceted crystal monster
        this.graphics.fillStyle(0x000000, 0.35);
        this.graphics.fillEllipse(0, 20, 24, 6);

        this.graphics.fillStyle(0x881337, 0.95);
        this.graphics.lineStyle(2.5, 0xf43f5e, 1);

        this.graphics.beginPath();
        this.graphics.moveTo(0, -28);
        this.graphics.lineTo(18, -10);
        this.graphics.lineTo(14, 18);
        this.graphics.lineTo(-14, 18);
        this.graphics.lineTo(-18, -10);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // Inner Facets
        this.graphics.lineStyle(1.5, 0xfb7185, 0.8);
        this.graphics.lineBetween(0, -28, 0, 18);
        this.graphics.lineBetween(-18, -10, 0, 0);
        this.graphics.lineBetween(18, -10, 0, 0);

        // Evil glowing core
        this.graphics.fillStyle(0xfbbf24, 1);
        this.graphics.fillCircle(0, -2, 6);
        this.graphics.fillStyle(0xffffff, 0.9);
        this.graphics.fillCircle(-2, -4, 2);

        // 🗡️ WEAPON: Guadaña de Cristal Carmesí (Crimson Crystal Scythe)
        this.graphics.lineStyle(2.5, 0x1e293b, 1);
        this.graphics.lineBetween(12, 10, 24, -22); // Shaft
        this.graphics.fillStyle(0xf43f5e, 1);
        this.graphics.lineStyle(1.5, 0xfecdd3, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(24, -22);
        this.graphics.lineTo(40, -18);
        this.graphics.lineTo(30, -32);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();
        break;
      }

      case 'torreta_laser': {
        // Mechanical laser turret with glowing blue lens
        this.graphics.fillStyle(0x1e293b, 1);
        this.graphics.fillRect(-18, 2, 36, 16);
        this.graphics.lineStyle(2, 0x06b6d4, 1);
        this.graphics.strokeRect(-18, 2, 36, 16);

        // Turret dome
        this.graphics.fillStyle(0x0f766e, 1);
        this.graphics.fillCircle(0, -2, 14);
        this.graphics.lineStyle(2, 0x22d3ee, 1);
        this.graphics.strokeCircle(0, -2, 14);

        // 🔫 WEAPON: Cañón Blaster Pesado de Fotones (Heavy Double Barrel Cannon)
        this.graphics.fillStyle(0x334155, 1);
        this.graphics.fillRect(-7, -22, 5, 18);
        this.graphics.fillRect(2, -22, 5, 18);
        this.graphics.fillStyle(0x06b6d4, 1);
        this.graphics.fillCircle(-4.5, -22, 4);
        this.graphics.fillCircle(4.5, -22, 4);
        this.graphics.fillStyle(0xffffff, 0.9);
        this.graphics.fillCircle(-4.5, -22, 1.5);
        this.graphics.fillCircle(4.5, -22, 1.5);
        break;
      }

      case 'saltarin_astral': {
        // Spiky bouncy purple alien ball
        this.graphics.fillStyle(0x000000, 0.3);
        this.graphics.fillEllipse(0, 18, 22, 5);

        this.graphics.fillStyle(0x6b21a8, 0.95);
        this.graphics.fillCircle(0, 0, 18);
        this.graphics.lineStyle(2, 0xc084fc, 1);
        this.graphics.strokeCircle(0, 0, 18);

        // Spikes
        for (let i = 0; i < 7; i++) {
          const angle = (i * Math.PI * 2) / 7;
          const sx = Math.cos(angle) * 22;
          const sy = Math.sin(angle) * 22;
          this.graphics.fillStyle(0xa855f7, 1);
          this.graphics.fillCircle(sx, sy, 4.5);
          this.graphics.fillStyle(0xf0abfc, 0.9);
          this.graphics.fillCircle(sx, sy, 2);
        }

        // Mischievous eyes
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(-6, -3, 4);
        this.graphics.fillCircle(6, -3, 4);
        this.graphics.fillStyle(0x000000, 1);
        this.graphics.fillCircle(-5, -3, 2);
        this.graphics.fillCircle(5, -3, 2);
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(-6, -4, 1);
        this.graphics.fillCircle(4, -4, 1);

        // ⚔️ WEAPON: Espada Estelar de Plasma Violeta (Violet Star Blade)
        this.graphics.lineStyle(2, 0xfde047, 1);
        this.graphics.lineBetween(14, 0, 28, -20); // Blade spine
        this.graphics.fillStyle(0xc084fc, 1);
        this.graphics.lineStyle(1.5, 0xf0abfc, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(14, 0);
        this.graphics.lineTo(28, -20);
        this.graphics.lineTo(22, -24);
        this.graphics.lineTo(10, -4);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();
        break;
      }

      case 'robotico_guardian': {
        // Heavy metallic robot guardian with visor & shoulder pads
        this.graphics.fillStyle(0x1e293b, 1);
        this.graphics.fillRoundedRect(-20, -22, 40, 36, 6);
        this.graphics.lineStyle(2, 0xf97316, 1);
        this.graphics.strokeRoundedRect(-20, -22, 40, 36, 6);

        // Visor Bar
        this.graphics.fillStyle(0xf97316, 1);
        this.graphics.fillRoundedRect(-14, -14, 28, 8, 2);
        this.graphics.fillStyle(0xffedd5, 0.9);
        this.graphics.fillRect(-10, -12, 8, 4);

        // Chest Reactor Core
        this.graphics.fillStyle(0x0284c7, 1);
        this.graphics.fillCircle(0, 2, 6);
        this.graphics.lineStyle(1.5, 0x38bdf8, 1);
        this.graphics.strokeCircle(0, 2, 6);

        // Shoulder Armor
        this.graphics.fillStyle(0x475569, 1);
        this.graphics.fillRoundedRect(-28, -24, 10, 14, 3);
        this.graphics.fillRoundedRect(18, -24, 10, 14, 3);

        // 🪓 WEAPON: Hacha de Batalla Electromagnética (Power Energy Axe)
        this.graphics.lineStyle(3, 0x334155, 1);
        this.graphics.lineBetween(22, 8, 30, -32); // Shaft
        this.graphics.fillStyle(0xf97316, 1);
        this.graphics.lineStyle(1.5, 0xfde047, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(30, -32);
        this.graphics.lineTo(44, -26);
        this.graphics.lineTo(38, -14);
        this.graphics.lineTo(26, -20);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();
        break;
      }

      case 'boss_crystal_lord': {
        // EL SEÑOR DE CRISTAL - Impressive Hooded Sorcerer Boss
        this.graphics.fillStyle(0x000000, 0.4);
        this.graphics.fillEllipse(0, 32, 70, 14);

        // Crystalline Altar Base
        this.graphics.fillStyle(0x2e1065, 0.95);
        this.graphics.lineStyle(2, 0xa855f7, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(-35, 20);
        this.graphics.lineTo(35, 20);
        this.graphics.lineTo(25, 32);
        this.graphics.lineTo(-25, 32);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // Dark Violet Robe & Hood
        this.graphics.fillStyle(0x3b0764, 0.98);
        this.graphics.lineStyle(3, 0xc084fc, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(0, -48);
        this.graphics.lineTo(28, -18);
        this.graphics.lineTo(34, 20);
        this.graphics.lineTo(-34, 20);
        this.graphics.lineTo(-28, -18);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // Hood Shadow Face Void
        this.graphics.fillStyle(0x0f0b21, 1);
        this.graphics.fillCircle(0, -20, 14);

        // Glowing Golden Eyes inside Hood
        this.graphics.fillStyle(0xfbbf24, 1);
        this.graphics.fillCircle(-6, -22, 3.5);
        this.graphics.fillCircle(6, -22, 3.5);

        // Crystal Crown on Top of Hood
        this.graphics.fillStyle(0xf43f5e, 1);
        this.graphics.fillTriangle(-12, -45, -4, -45, -8, -58);
        this.graphics.fillTriangle(-4, -45, 4, -45, 0, -64);
        this.graphics.fillTriangle(4, -45, 12, -45, 8, -58);

        // Left Staff
        this.graphics.lineStyle(3, 0x475569, 1);
        this.graphics.lineBetween(-42, 25, -42, -35);
        this.graphics.fillStyle(0xec4899, 1);
        this.graphics.fillCircle(-42, -38, 8);
        this.graphics.lineStyle(2, 0xf472b6, 1);
        this.graphics.strokeCircle(-42, -38, 8);

        // 🗡️ WEAPON: Espada Mandoble Ancestral de Cristal (Giant Floating Greatsword)
        this.graphics.lineStyle(3, 0x38bdf8, 1);
        this.graphics.lineBetween(42, 25, 42, -45); // Blade center
        this.graphics.fillStyle(0x06b6d4, 0.9);
        this.graphics.lineStyle(1.5, 0x67e8f9, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(42, -58); // Tip
        this.graphics.lineTo(50, -35);
        this.graphics.lineTo(46, 5);
        this.graphics.lineTo(38, 5);
        this.graphics.lineTo(34, -35);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // Crossguard & Hilt
        this.graphics.fillStyle(0xfbbf24, 1);
        this.graphics.fillRect(32, 5, 20, 6);
        break;
      }
    }

    // Overhead Health Bar for ALL Enemies
    const isBoss = this.enemyType === 'boss_crystal_lord';
    const barWidth = isBoss ? 110 : 54;
    const barHeight = isBoss ? 10 : 6;
    const barY = isBoss ? -82 : -54;

    const hpRatio = Phaser.Math.Clamp(this.hp / this.maxHp, 0, 1);
    const fillColor = isBoss ? 0xef4444 : (hpRatio > 0.5 ? 0x22c55e : (hpRatio > 0.25 ? 0xeab308 : 0xef4444));

    // Bar background
    this.graphics.fillStyle(0x0f172a, 0.95);
    this.graphics.fillRect(-barWidth / 2, barY, barWidth, barHeight);

    // Bar fill
    this.graphics.fillStyle(fillColor, 1);
    this.graphics.fillRect(-barWidth / 2, barY, barWidth * hpRatio, barHeight);

    // Bar border
    this.graphics.lineStyle(1.5, isBoss ? 0xfbbf24 : 0xffffff, 0.9);
    this.graphics.strokeRect(-barWidth / 2, barY, barWidth, barHeight);
  }

  public update(dt: number, playerX: number, playerY: number): EnemyAttackData[] | null {
    if (this.isDefeated) return null;

    this.animTimer += dt;
    this.attackCooldownTimer -= dt * 1000;

    const eX = this.container.x;
    const eY = this.container.y;
    const dist = Phaser.Math.Distance.Between(eX, eY, playerX, playerY);

    if (this.enemyType === 'dron_explorador') {
      // Horizontal patrol on space grass
      let newX = eX + this.direction * this.moveSpeed * dt;
      if (newX <= this.patrolMinX || newX >= this.patrolMaxX) {
        this.direction *= -1;
        newX = Phaser.Math.Clamp(newX, this.patrolMinX, this.patrolMaxX);
      }
      this.container.x = newX;
    } else if (this.enemyType === 'saltarin_astral') {
      // Bouncy jump when player comes close
      if (dist < 220) {
        const bounce = Math.abs(Math.sin(this.animTimer * 6)) * 10;
        this.graphics.y = -bounce;
      } else {
        this.graphics.y = 0;
      }
    } else if (this.enemyType === 'boss_crystal_lord') {
      this.drawEnemy();
    }

    // Shooting / Attacking logic
    let attackRange = 380;
    let cooldownInterval = 2800;

    if (this.enemyType === 'boss_crystal_lord') {
      attackRange = 650;
      cooldownInterval = 1700;
    } else if (this.enemyType === 'torreta_laser') {
      attackRange = 450;
      cooldownInterval = 2200;
    } else if (this.enemyType === 'robotico_guardian') {
      attackRange = 360;
      cooldownInterval = 2500;
    }

    if (dist <= attackRange && this.attackCooldownTimer <= 0) {
      this.attackCooldownTimer = cooldownInterval;

      switch (this.enemyType) {
        case 'dron_explorador':
          return [{
            x: eX,
            y: eY,
            targetX: playerX,
            targetY: playerY,
            weaponName: 'Doble Pistola Láser',
            projectileType: 'laser',
            color: 0x38bdf8,
            speed: 260,
            damage: 8,
          }];

        case 'cristalino_corrupto':
          return [{
            x: eX,
            y: eY,
            targetX: playerX,
            targetY: playerY,
            weaponName: 'Guadaña de Cristal Carmesí',
            projectileType: 'crystal_spike',
            color: 0xf43f5e,
            speed: 240,
            damage: 12,
          }];

        case 'torreta_laser':
          return [{
            x: eX,
            y: eY - 18,
            targetX: playerX,
            targetY: playerY,
            weaponName: 'Cañón Blaster Pesado',
            projectileType: 'photon_beam',
            color: 0x06b6d4,
            speed: 340,
            damage: 15,
          }];

        case 'saltarin_astral':
          return [{
            x: eX,
            y: eY,
            targetX: playerX,
            targetY: playerY,
            weaponName: 'Espada Estelar de Plasma',
            projectileType: 'star_blade',
            color: 0xc084fc,
            speed: 280,
            damage: 10,
          }];

        case 'robotico_guardian':
          return [{
            x: eX,
            y: eY - 10,
            targetX: playerX,
            targetY: playerY,
            weaponName: 'Hacha Electromagnética',
            projectileType: 'shock_orb',
            color: 0xf97316,
            speed: 300,
            damage: 18,
          }];

        case 'boss_crystal_lord': {
          // 👑 BOSS HAS 5 DIFFERENT ATTACKS IN SEQUENCE!
          const attackIndex = this.bossAttackCounter % 5;
          this.bossAttackCounter++;

          const attacks: EnemyAttackData[] = [];

          if (attackIndex === 0) {
            // ⚔️ ATTACK 1: Triple Mandoble Ancestral de Cristal (3 Spreading Blades)
            const angle = Math.atan2(playerY - eY, playerX - eX);
            const spread = 0.35; // ~20 degrees spread
            [-spread, 0, spread].forEach((offset) => {
              const a = angle + offset;
              attacks.push({
                x: eX,
                y: eY - 30,
                targetX: eX + Math.cos(a) * 400,
                targetY: eY + Math.sin(a) * 400,
                weaponName: '1. Mandoble Ancestral (Triple Filo)',
                projectileType: 'star_blade',
                color: 0x38bdf8,
                speed: 320,
                damage: 20,
              });
            });
          } else if (attackIndex === 1) {
            // 💥 ATTACK 2: Ráfaga Infierno de Cristal (Anillo de 8 Púas Carmesí)
            for (let i = 0; i < 8; i++) {
              const a = (i * Math.PI) / 4;
              attacks.push({
                x: eX,
                y: eY - 20,
                targetX: eX + Math.cos(a) * 400,
                targetY: eY + Math.sin(a) * 400,
                weaponName: '2. Ráfaga Infierno de Cristal (8 Púas)',
                projectileType: 'crystal_spike',
                color: 0xf43f5e,
                speed: 260,
                damage: 18,
              });
            }
          } else if (attackIndex === 2) {
            // 🌋 ATTACK 3: Lluvia de Meteoros de Lava (3 Explosive Volcanic Fireballs)
            [-60, 0, 60].forEach((xOff) => {
              attacks.push({
                x: eX + xOff,
                y: eY - 40,
                targetX: playerX + xOff,
                targetY: playerY,
                weaponName: '3. Lluvia de Meteoros Volcánicos',
                projectileType: 'boss_orb',
                color: 0xff4500,
                speed: 350,
                damage: 25,
              });
            });
          } else if (attackIndex === 3) {
            // ⚡ ATTACK 4: Onda Choque de Magma (Heavy Orange Power Wave)
            const angle = Math.atan2(playerY - eY, playerX - eX);
            [-0.15, 0.15].forEach((offset) => {
              const a = angle + offset;
              attacks.push({
                x: eX,
                y: eY - 10,
                targetX: eX + Math.cos(a) * 500,
                targetY: eY + Math.sin(a) * 500,
                weaponName: '4. Onda Choque de Magma',
                projectileType: 'shock_orb',
                color: 0xf97316,
                speed: 380,
                damage: 28,
              });
            });
          } else {
            // 🌀 ATTACK 5: Caos de Rayos Láser de Plasma (Dual Cyan High-Speed Beams)
            attacks.push({
              x: eX - 25,
              y: eY - 25,
              targetX: playerX,
              targetY: playerY - 10,
              weaponName: '5. Rayo Caos de Plasma Dual',
              projectileType: 'photon_beam',
              color: 0x06b6d4,
              speed: 420,
              damage: 30,
            });
            attacks.push({
              x: eX + 25,
              y: eY - 25,
              targetX: playerX,
              targetY: playerY + 10,
              weaponName: '5. Rayo Caos de Plasma Dual',
              projectileType: 'photon_beam',
              color: 0x06b6d4,
              speed: 420,
              damage: 30,
            });
          }

          return attacks;
        }
      }
    }

    return null;
  }

  public takeDamage(damage: number = 1): boolean {
    this.hp -= damage;
    if (this.hp <= 0) {
      this.isDefeated = true;
      return true;
    }
    this.drawEnemy();
    return false;
  }
}
