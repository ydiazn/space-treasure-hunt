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
  private centerY: number;
  private patrolMinY: number;
  private patrolMaxY: number;
  private directionY: number = 1; // 1 = moving down, -1 = moving up
  private moveSpeedY: number = 65;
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
    this.centerY = y;
    
    // Vertical looping bounds: Center -> Bottom (MaxY) -> Top (MinY) -> Loop
    const vAmplitude = type === 'boss_crystal_lord' ? 65 : 50;
    this.patrolMinY = y - vAmplitude;
    this.patrolMaxY = y + vAmplitude;

    if (type === 'boss_crystal_lord') {
      this.moveSpeedY = 45;
    } else if (type === 'saltarin_astral') {
      this.moveSpeedY = 80;
    } else if (type === 'dron_explorador') {
      this.moveSpeedY = 70;
    } else if (type === 'torreta_laser') {
      this.moveSpeedY = 55;
    } else {
      this.moveSpeedY = 60;
    }

    this.attackCooldownTimer = Phaser.Math.Between(1000, 2500); // Stagger initial attacks

    if (type === 'boss_crystal_lord') {
      this.hp = 150;
      this.maxHp = 150;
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

    const isBoss = type === 'boss_crystal_lord';
    this.graphics = scene.add.graphics();
    this.container.add(this.graphics);

    this.labelText = scene.add.text(0, isBoss ? -125 : -68, isBoss ? '👑 SEÑOR DE CRISTAL 👑' : name, {
      fontSize: isBoss ? '13px' : '11px',
      fontStyle: 'bold',
      color: isBoss ? '#fde047' : '#f43f5e',
      backgroundColor: '#0f172a',
      padding: { x: 8, y: 4 },
    }).setOrigin(0.5);

    if (isBoss) {
      this.labelText.setStroke('#78350f', 3);
    }

    this.container.add(this.labelText);

    this.drawEnemy();
  }

  private drawEnemy(): void {
    this.graphics.clear();
    const time = this.animTimer;

    switch (this.enemyType) {
      case 'dron_explorador': {
        // --- DRON EXPLORADOR: Sleek Sci-Fi Hunter Drone ---
        const hoverY = Math.sin(time * 0.006) * 4;

        // Ground Drop Shadow
        this.graphics.fillStyle(0x000000, 0.35);
        this.graphics.fillEllipse(0, 24, 28, 7);

        // Forcefield Shield Glow Ring
        const pulseAlpha = 0.25 + Math.sin(time * 0.008) * 0.15;
        this.graphics.fillStyle(0x0284c7, pulseAlpha);
        this.graphics.fillCircle(0, hoverY, 26);
        this.graphics.lineStyle(1.5, 0x38bdf8, 0.7);
        this.graphics.strokeCircle(0, hoverY, 26);

        // Metallic Main Hull
        this.graphics.fillStyle(0x0f172a, 1);
        this.graphics.fillCircle(0, hoverY, 20);
        this.graphics.fillStyle(0x334155, 1);
        this.graphics.fillCircle(0, hoverY, 18);
        this.graphics.lineStyle(2, 0x38bdf8, 1);
        this.graphics.strokeCircle(0, hoverY, 18);

        // Chrome Bevel Inner Ring
        this.graphics.lineStyle(1.5, 0x94a3b8, 0.9);
        this.graphics.strokeCircle(0, hoverY, 14);

        // Top Antenna with Blinking Red Beacon
        this.graphics.lineStyle(2, 0x38bdf8, 1);
        this.graphics.lineBetween(0, hoverY - 18, 0, hoverY - 28);
        this.graphics.fillStyle(0xef4444, 1);
        this.graphics.fillCircle(0, hoverY - 29, 4);
        this.graphics.fillStyle(0xffffff, 0.9);
        this.graphics.fillCircle(-1, hoverY - 30, 1.5);

        // Center Rotating Scanner Lens
        const lensOffset = Math.sin(time * 0.01) * 3;
        this.graphics.fillStyle(0x0f172a, 1);
        this.graphics.fillCircle(0, hoverY, 9);
        this.graphics.fillStyle(0xef4444, 1);
        this.graphics.fillCircle(lensOffset, hoverY, 6);
        this.graphics.fillStyle(0xf59e0b, 1);
        this.graphics.fillCircle(lensOffset - 1, hoverY - 1, 3);
        this.graphics.fillStyle(0xffffff, 0.9);
        this.graphics.fillCircle(lensOffset - 2, hoverY - 2, 1.5);

        // Left & Right Rotor Housings & Plasma Flames
        this.graphics.fillStyle(0x1e293b, 1);
        this.graphics.fillRect(-34, hoverY - 6, 12, 8);
        this.graphics.fillRect(22, hoverY - 6, 12, 8);
        this.graphics.lineStyle(1.5, 0x38bdf8, 1);
        this.graphics.strokeRect(-34, hoverY - 6, 12, 8);
        this.graphics.strokeRect(22, hoverY - 6, 12, 8);

        // Spinning Rotor Blades
        const bladeAngle = time * 0.02;
        const bladeW = Math.cos(bladeAngle) * 10;
        this.graphics.fillStyle(0x38bdf8, 0.9);
        this.graphics.fillRect(-28 - bladeW / 2, hoverY - 2, Math.max(2, Math.abs(bladeW)), 2);
        this.graphics.fillRect(28 - bladeW / 2, hoverY - 2, Math.max(2, Math.abs(bladeW)), 2);

        // Bottom Engine Exhaust Flames
        this.graphics.fillStyle(0x38bdf8, 0.9);
        this.graphics.fillTriangle(-6, hoverY + 18, 6, hoverY + 18, 0, hoverY + 28);
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillTriangle(-3, hoverY + 18, 3, hoverY + 18, 0, hoverY + 23);

        // Twin Side Plasma Cannons
        this.graphics.fillStyle(0x0284c7, 1);
        this.graphics.fillRect(-28, hoverY + 4, 10, 6);
        this.graphics.fillRect(18, hoverY + 4, 10, 6);
        this.graphics.fillStyle(0x38bdf8, 1);
        this.graphics.fillCircle(-28, hoverY + 7, 3);
        this.graphics.fillCircle(28, hoverY + 7, 3);
        break;
      }

      case 'cristalino_corrupto': {
        // --- CRISTALINO CORRUPTO: Corrupted Obsidian Crystal Fiend ---
        const hoverY = Math.sin(time * 0.005) * 5;

        // Ground Shadow
        this.graphics.fillStyle(0x000000, 0.4);
        this.graphics.fillEllipse(0, 26, 30, 8);

        // Outer Dark Energy Aura
        const auraPulse = 0.2 + Math.sin(time * 0.007) * 0.15;
        this.graphics.fillStyle(0xbe123c, auraPulse);
        this.graphics.fillCircle(0, hoverY, 30);

        // Floating Orbiting Corrupted Crystal Shards (3 fragments)
        for (let i = 0; i < 3; i++) {
          const shardA = time * 0.003 + (i * Math.PI * 2) / 3;
          const sx = Math.cos(shardA) * 32;
          const sy = hoverY + Math.sin(shardA) * 12;

          this.graphics.fillStyle(0xf43f5e, 0.9);
          this.graphics.fillTriangle(sx - 4, sy + 4, sx + 4, sy + 4, sx, sy - 8);
          this.graphics.fillStyle(0xffffff, 0.8);
          this.graphics.fillCircle(sx, sy - 2, 1.5);
        }

        // Main Faceted Obsidian Crystal Body
        this.graphics.fillStyle(0x4c0519, 0.95);
        this.graphics.lineStyle(2.5, 0xf43f5e, 1);

        this.graphics.beginPath();
        this.graphics.moveTo(0, hoverY - 32);
        this.graphics.lineTo(22, hoverY - 12);
        this.graphics.lineTo(16, hoverY + 20);
        this.graphics.lineTo(-16, hoverY + 20);
        this.graphics.lineTo(-22, hoverY - 12);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // Inner Facet Light Lines
        this.graphics.lineStyle(1.5, 0xfb7185, 0.85);
        this.graphics.lineBetween(0, hoverY - 32, 0, hoverY + 20);
        this.graphics.lineBetween(-22, hoverY - 12, 0, hoverY);
        this.graphics.lineBetween(22, hoverY - 12, 0, hoverY);
        this.graphics.lineBetween(-16, hoverY + 20, 0, hoverY);
        this.graphics.lineBetween(16, hoverY + 20, 0, hoverY);

        // Evil Pulsing Heart Core
        const coreScale = 1 + Math.sin(time * 0.008) * 0.2;
        this.graphics.fillStyle(0xfbbf24, 1);
        this.graphics.fillCircle(0, hoverY - 2, 7 * coreScale);
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(-2, hoverY - 4, 2.5);

        // Guadaña de Cristal Carmesí (Crimson Crystal Scythe)
        this.graphics.lineStyle(3, 0x1e293b, 1);
        this.graphics.lineBetween(14, hoverY + 12, 28, hoverY - 28); // Shaft
        this.graphics.fillStyle(0xef4444, 1);
        this.graphics.lineStyle(2, 0xfecdd3, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(28, hoverY - 28);
        this.graphics.lineTo(48, hoverY - 22);
        this.graphics.lineTo(36, hoverY - 40);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // Scythe Energy Edge Spark
        this.graphics.fillStyle(0xffffff, 0.9);
        this.graphics.fillCircle(40, hoverY - 30, 2.5);
        break;
      }

      case 'torreta_laser': {
        // --- TORRETA LÁSER: Heavy Mechanical Fortress ---
        // Hydraulic Ground Base with Anchor Pads
        this.graphics.fillStyle(0x0f172a, 1);
        this.graphics.fillRect(-22, 10, 44, 12);
        this.graphics.lineStyle(2, 0x06b6d4, 1);
        this.graphics.strokeRect(-22, 10, 44, 12);

        // Yellow/Black Hazard Stripes on Pedestal
        this.graphics.fillStyle(0xf59e0b, 1);
        this.graphics.fillRect(-18, 12, 8, 8);
        this.graphics.fillRect(-2, 12, 8, 8);
        this.graphics.fillRect(10, 12, 8, 8);

        // Armored Turret Dome
        this.graphics.fillStyle(0x0f766e, 1);
        this.graphics.fillCircle(0, 0, 16);
        this.graphics.lineStyle(2.5, 0x22d3ee, 1);
        this.graphics.strokeCircle(0, 0, 16);

        // Circuit Traces on Dome
        this.graphics.lineStyle(1.5, 0x38bdf8, 0.8);
        this.graphics.lineBetween(-10, -6, 10, -6);
        this.graphics.lineBetween(-12, 2, 12, 2);

        // Red Laser Sight Target Finder Line projecting forward
        const targetPulse = 0.5 + Math.sin(time * 0.01) * 0.3;
        this.graphics.lineStyle(1.5, 0xef4444, targetPulse);
        this.graphics.lineBetween(0, -22, 0, -60);
        this.graphics.fillStyle(0xef4444, targetPulse);
        this.graphics.fillCircle(0, -60, 3);

        // Heavy Twin Photon Cannon Barrels
        this.graphics.fillStyle(0x334155, 1);
        this.graphics.fillRect(-8, -26, 6, 22);
        this.graphics.fillRect(2, -26, 6, 22);
        this.graphics.lineStyle(1.5, 0x06b6d4, 1);
        this.graphics.strokeRect(-8, -26, 6, 22);
        this.graphics.strokeRect(2, -26, 6, 22);

        // Cyan Energy Coils on Barrels
        this.graphics.fillStyle(0x06b6d4, 1);
        this.graphics.fillRect(-8, -18, 6, 3);
        this.graphics.fillRect(2, -18, 6, 3);
        this.graphics.fillRect(-8, -10, 6, 3);
        this.graphics.fillRect(2, -10, 6, 3);

        // Muzzle Energy Orifices
        this.graphics.fillStyle(0x38bdf8, 1);
        this.graphics.fillCircle(-5, -26, 4);
        this.graphics.fillCircle(5, -26, 4);
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(-5, -26, 1.8);
        this.graphics.fillCircle(5, -26, 1.8);
        break;
      }

      case 'saltarin_astral': {
        // --- SALTARÍN ASTRAL: Cosmic Shadow Anomaly ---
        const bounceY = Math.abs(Math.sin(time * 0.008)) * 6;

        // Shadow
        this.graphics.fillStyle(0x000000, 0.35);
        this.graphics.fillEllipse(0, 22, 26, 6);

        // Swirling Purple Cosmic Dust Aura
        const auraAlpha = 0.25 + Math.sin(time * 0.009) * 0.15;
        this.graphics.fillStyle(0x581c87, auraAlpha);
        this.graphics.fillCircle(0, -bounceY, 28);

        // Main Dark Matter Sphere
        this.graphics.fillStyle(0x4c1d95, 1);
        this.graphics.fillCircle(0, -bounceY, 18);
        this.graphics.lineStyle(2, 0xc084fc, 1);
        this.graphics.strokeCircle(0, -bounceY, 18);

        // 8 Razor Spikes expanding & contracting
        const spikeLength = 22 + Math.sin(time * 0.01) * 3;
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI * 2) / 8 + time * 0.002;
          const sx = Math.cos(a) * spikeLength;
          const sy = -bounceY + Math.sin(a) * spikeLength;
          this.graphics.fillStyle(0xa855f7, 1);
          this.graphics.fillCircle(sx, sy, 4.5);
          this.graphics.fillStyle(0xf0abfc, 0.9);
          this.graphics.fillCircle(sx, sy, 2);
        }

        // Sinister Eyes with Slit Pupils
        this.graphics.fillStyle(0xfde047, 1);
        this.graphics.fillCircle(-6, -bounceY - 3, 4.5);
        this.graphics.fillCircle(6, -bounceY - 3, 4.5);
        this.graphics.fillStyle(0x000000, 1);
        this.graphics.fillRect(-7, -bounceY - 6, 2, 6);
        this.graphics.fillRect(5, -bounceY - 6, 2, 6);

        // Levitating Violet Starblade
        this.graphics.lineStyle(2.5, 0xfde047, 1);
        this.graphics.lineBetween(16, -bounceY, 30, -bounceY - 24);
        this.graphics.fillStyle(0xc084fc, 1);
        this.graphics.lineStyle(1.5, 0xf0abfc, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(16, -bounceY);
        this.graphics.lineTo(30, -bounceY - 24);
        this.graphics.lineTo(24, -bounceY - 28);
        this.graphics.lineTo(10, -bounceY - 4);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();
        break;
      }

      case 'robotico_guardian': {
        // --- ROBÓTICO GUARDIÁN: Heavy Titan Mech ---
        // Shadow
        this.graphics.fillStyle(0x000000, 0.45);
        this.graphics.fillEllipse(0, 24, 44, 10);

        // Main Heavy Armor Body
        this.graphics.fillStyle(0x1e293b, 1);
        this.graphics.fillRoundedRect(-22, -26, 44, 42, 6);
        this.graphics.lineStyle(2.5, 0xf97316, 1);
        this.graphics.strokeRoundedRect(-22, -26, 44, 42, 6);

        // Shoulder Rocket Pods / Pauldrons
        this.graphics.fillStyle(0x334155, 1);
        this.graphics.fillRoundedRect(-32, -28, 12, 18, 3);
        this.graphics.fillRoundedRect(20, -28, 12, 18, 3);
        this.graphics.lineStyle(1.5, 0xf97316, 1);
        this.graphics.strokeRoundedRect(-32, -28, 12, 18, 3);
        this.graphics.strokeRoundedRect(20, -28, 12, 18, 3);

        // Shoulder Warning LEDs
        this.graphics.fillStyle(0xef4444, 1);
        this.graphics.fillCircle(-26, -22, 2.5);
        this.graphics.fillCircle(26, -22, 2.5);

        // Visor Bar with Animated Left-Right Laser Scan Dot
        this.graphics.fillStyle(0x0f172a, 1);
        this.graphics.fillRoundedRect(-16, -18, 32, 10, 3);
        const scanX = Math.sin(time * 0.008) * 10;
        this.graphics.fillStyle(0xf97316, 1);
        this.graphics.fillRect(scanX - 3, -16, 6, 6);
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillRect(scanX - 1, -15, 2, 4);

        // Chest Arc Fusion Reactor Core
        this.graphics.fillStyle(0x0284c7, 1);
        this.graphics.fillCircle(0, 2, 8);
        this.graphics.lineStyle(2, 0x38bdf8, 1);
        this.graphics.strokeCircle(0, 2, 8);
        this.graphics.fillStyle(0xffffff, 0.9);
        this.graphics.fillCircle(0, 2, 3);

        // Giant Electromag Power Axe (Hacha Electromagnética)
        this.graphics.lineStyle(3.5, 0x334155, 1);
        this.graphics.lineBetween(24, 10, 34, -36); // Handle
        this.graphics.fillStyle(0xf97316, 1);
        this.graphics.lineStyle(2, 0xfde047, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(34, -36);
        this.graphics.lineTo(50, -28);
        this.graphics.lineTo(44, -12);
        this.graphics.lineTo(28, -20);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // Axe Electric Edge Sparks
        this.graphics.fillStyle(0xffffff, 0.9);
        this.graphics.fillCircle(46, -24, 2.5);
        break;
      }

      case 'boss_crystal_lord': {
        // =========================================================================
        // 👑 EL SEÑOR DE CRISTAL — IMPOSING COSMIC WARLORD BOSS
        // =========================================================================
        const floatY = Math.sin(time * 0.004) * 8; // Imposing floating motion

        // 1. Massive Levitating Void Vortex & Ground Shadow
        this.graphics.fillStyle(0x000000, 0.6);
        this.graphics.fillEllipse(0, 48, 120, 24);

        // Shockwave Pulse Rings under Altar
        const ringPulse = 0.3 + Math.sin(time * 0.006) * 0.2;
        this.graphics.lineStyle(2.5, 0x8b5cf6, ringPulse);
        this.graphics.strokeEllipse(0, 48, 130 + Math.sin(time * 0.005) * 15, 26 + Math.sin(time * 0.005) * 4);
        this.graphics.lineStyle(1.5, 0xec4899, ringPulse * 0.7);
        this.graphics.strokeEllipse(0, 48, 150 + Math.sin(time * 0.005) * 20, 30 + Math.sin(time * 0.005) * 5);

        // Levitating Void Altar & Crystal Spikes
        this.graphics.fillStyle(0x2e1065, 0.95);
        this.graphics.lineStyle(3, 0xa855f7, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(-50, floatY + 32);
        this.graphics.lineTo(50, floatY + 32);
        this.graphics.lineTo(38, floatY + 48);
        this.graphics.lineTo(-38, floatY + 48);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // Altar Glowing Fissures
        this.graphics.lineStyle(2, 0xc084fc, 0.9);
        this.graphics.lineBetween(-35, floatY + 36, 0, floatY + 44);
        this.graphics.lineBetween(35, floatY + 36, 0, floatY + 44);

        // 2. GIANT PLASMA WINGS OF DARK COSMIC ENERGY (4 Massive Wings)
        const wingSweep = Math.sin(time * 0.003) * 10;
        this.graphics.fillStyle(0x4c1d95, 0.75);
        this.graphics.lineStyle(2.5, 0xc084fc, 0.9);

        // Upper Left Wing
        this.graphics.beginPath();
        this.graphics.moveTo(-20, floatY - 20);
        this.graphics.lineTo(-85 - wingSweep, floatY - 75);
        this.graphics.lineTo(-65 - wingSweep, floatY - 10);
        this.graphics.lineTo(-25, floatY + 5);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // Upper Right Wing
        this.graphics.beginPath();
        this.graphics.moveTo(20, floatY - 20);
        this.graphics.lineTo(85 + wingSweep, floatY - 75);
        this.graphics.lineTo(65 + wingSweep, floatY - 10);
        this.graphics.lineTo(25, floatY + 5);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // Lower Left Wing
        this.graphics.beginPath();
        this.graphics.moveTo(-20, floatY + 5);
        this.graphics.lineTo(-75 - wingSweep * 0.7, floatY + 15);
        this.graphics.lineTo(-45, floatY + 35);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // Lower Right Wing
        this.graphics.beginPath();
        this.graphics.moveTo(20, floatY + 5);
        this.graphics.lineTo(75 + wingSweep * 0.7, floatY + 15);
        this.graphics.lineTo(45, floatY + 35);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // 3. 4 ORBITING CORRUPTED CRYSTAL SHARDS (In 3D Elliptical Orbit)
        for (let i = 0; i < 4; i++) {
          const orbitAngle = time * 0.002 + (i * Math.PI) / 2;
          const ox = Math.cos(orbitAngle) * 65;
          const oy = floatY - 10 + Math.sin(orbitAngle) * 22;

          this.graphics.fillStyle(0xbe123c, 0.95);
          this.graphics.lineStyle(1.5, 0xf43f5e, 1);
          this.graphics.beginPath();
          this.graphics.moveTo(ox, oy - 12);
          this.graphics.lineTo(ox + 7, oy);
          this.graphics.lineTo(ox, oy + 12);
          this.graphics.lineTo(ox - 7, oy);
          this.graphics.closePath();
          this.graphics.fillPath();
          this.graphics.strokePath();

          this.graphics.fillStyle(0xfde047, 0.9);
          this.graphics.fillCircle(ox, oy, 2.5);
        }

        // 4. MAIN HEAVY CORRUPTED ROBE & ARMOR
        this.graphics.fillStyle(0x3b0764, 0.98);
        this.graphics.lineStyle(3.5, 0xa855f7, 1);

        this.graphics.beginPath();
        this.graphics.moveTo(0, floatY - 65);
        this.graphics.lineTo(38, floatY - 25);
        this.graphics.lineTo(44, floatY + 32);
        this.graphics.lineTo(-44, floatY + 32);
        this.graphics.lineTo(-38, floatY - 25);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // Heavy Obsidian Shoulder Pauldrons
        this.graphics.fillStyle(0x1e1b4b, 1);
        this.graphics.fillRoundedRect(-52, floatY - 48, 22, 28, 5);
        this.graphics.fillRoundedRect(30, floatY - 48, 22, 28, 5);
        this.graphics.lineStyle(2, 0xf43f5e, 1);
        this.graphics.strokeRoundedRect(-52, floatY - 48, 22, 28, 5);
        this.graphics.strokeRoundedRect(30, floatY - 48, 22, 28, 5);

        // Pauldron Spikes
        this.graphics.fillStyle(0xf43f5e, 1);
        this.graphics.fillTriangle(-52, floatY - 48, -42, floatY - 48, -47, floatY - 62);
        this.graphics.fillTriangle(42, floatY - 48, 52, floatY - 48, 47, floatY - 62);

        // Chest Plate: Dark Crystal Core (Heart of Corruption)
        const coreGlow = 1 + Math.sin(time * 0.007) * 0.25;
        this.graphics.fillStyle(0x881337, 1);
        this.graphics.fillCircle(0, floatY - 15, 14 * coreGlow);
        this.graphics.lineStyle(2, 0xf43f5e, 1);
        this.graphics.strokeCircle(0, floatY - 15, 14 * coreGlow);

        this.graphics.fillStyle(0xfde047, 1);
        this.graphics.fillCircle(0, floatY - 15, 6 * coreGlow);
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(-2, floatY - 17, 2.5);

        // 5. ABYSSAL HOOD & FIERY EYES
        // Hood Outer Rim
        this.graphics.fillStyle(0x1e1b4b, 1);
        this.graphics.lineStyle(2.5, 0xfbbf24, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(0, floatY - 82);
        this.graphics.lineTo(24, floatY - 50);
        this.graphics.lineTo(-24, floatY - 50);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // Abyssal Shadow Void Face Inside Hood
        this.graphics.fillStyle(0x030712, 1);
        this.graphics.fillCircle(0, floatY - 48, 16);

        // Fiery Glowing Golden-Red Eyes with Sparks
        const eyeGlow = 0.8 + Math.sin(time * 0.01) * 0.2;
        this.graphics.fillStyle(0xef4444, eyeGlow);
        this.graphics.fillCircle(-7, floatY - 50, 4.5);
        this.graphics.fillCircle(7, floatY - 50, 4.5);

        this.graphics.fillStyle(0xfde047, 1);
        this.graphics.fillCircle(-7, floatY - 50, 2.5);
        this.graphics.fillCircle(7, floatY - 50, 2.5);
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(-8, floatY - 51, 1);
        this.graphics.fillCircle(6, floatY - 51, 1);

        // Imperial Crown of Dark Crystals (5 Spikes)
        this.graphics.fillStyle(0xef4444, 1);
        this.graphics.lineStyle(1.5, 0xfde047, 1);
        // Spike 1 (Far Left)
        this.graphics.fillTriangle(-18, floatY - 78, -10, floatY - 78, -16, floatY - 92);
        // Spike 2
        this.graphics.fillTriangle(-10, floatY - 80, -2, floatY - 80, -7, floatY - 100);
        // Center Crown Spike (Highest)
        this.graphics.fillTriangle(-5, floatY - 82, 5, floatY - 82, 0, floatY - 112);
        // Spike 4
        this.graphics.fillTriangle(2, floatY - 80, 10, floatY - 80, 7, floatY - 100);
        // Spike 5 (Far Right)
        this.graphics.fillTriangle(10, floatY - 78, 18, floatY - 78, 16, floatY - 92);

        // Crown Gem Highlights
        this.graphics.fillStyle(0xfde047, 1);
        this.graphics.fillCircle(0, floatY - 92, 3);

        // 6. SOVEREIGN WEAPON 1: Báculo del Dominio Oscuro (Left Hand Scepter)
        this.graphics.lineStyle(4, 0x334155, 1);
        this.graphics.lineBetween(-56, floatY + 40, -56, floatY - 55);

        // Scepter Head Orb
        const orbPulse = 10 + Math.sin(time * 0.008) * 3;
        this.graphics.fillStyle(0xd946ef, 0.95);
        this.graphics.fillCircle(-56, floatY - 60, orbPulse);
        this.graphics.lineStyle(2, 0xf472b6, 1);
        this.graphics.strokeCircle(-56, floatY - 60, orbPulse);
        this.graphics.fillStyle(0xffffff, 0.9);
        this.graphics.fillCircle(-58, floatY - 63, 3);

        // Lightning Arc from Scepter
        this.graphics.lineStyle(1.5, 0x38bdf8, 0.8);
        this.graphics.lineBetween(-56, floatY - 60, -42, floatY - 35);

        // 7. SOVEREIGN WEAPON 2: Mandoble de Cristal Oscuro (Giant Floating Greatsword)
        const bladeY = floatY - 20;
        this.graphics.lineStyle(4, 0x0284c7, 1);
        this.graphics.lineBetween(58, bladeY + 45, 58, bladeY - 65); // Core Spine

        // Wide Obsidian Blade
        this.graphics.fillStyle(0x06b6d4, 0.9);
        this.graphics.lineStyle(2, 0x67e8f9, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(58, bladeY - 85); // Sharp Tip
        this.graphics.lineTo(68, bladeY - 50);
        this.graphics.lineTo(64, bladeY + 15);
        this.graphics.lineTo(52, bladeY + 15);
        this.graphics.lineTo(48, bladeY - 50);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.strokePath();

        // Glowing Rune Line along Blade Fuller
        this.graphics.lineStyle(2, 0xfde047, 0.9);
        this.graphics.lineBetween(58, bladeY - 70, 58, bladeY + 10);

        // Flaming Crossguard & Golden Hilt
        this.graphics.fillStyle(0xfbbf24, 1);
        this.graphics.fillRect(44, bladeY + 15, 28, 8);
        this.graphics.fillStyle(0xef4444, 1);
        this.graphics.fillCircle(58, bladeY + 19, 4);

        break;
      }
    }

    // Overhead Health Bar for ALL Enemies
    const isBoss = this.enemyType === 'boss_crystal_lord';
    const barWidth = isBoss ? 160 : 54;
    const barHeight = isBoss ? 12 : 6;
    const barY = isBoss ? -98 : -54;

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

    if (isBoss) {
      // Golden Crown Frame Accents on Boss Bar
      this.graphics.fillStyle(0xfbbf24, 1);
      this.graphics.fillCircle(-barWidth / 2, barY + barHeight / 2, 4);
      this.graphics.fillCircle(barWidth / 2, barY + barHeight / 2, 4);
    }
  }

  public update(dt: number, playerX: number, playerY: number): EnemyAttackData[] | null {
    if (this.isDefeated) return null;

    this.animTimer += dt;
    this.attackCooldownTimer -= dt * 1000;

    // Continuously redraw enemy for smooth procedural animations
    this.drawEnemy();

    const eX = this.container.x;
    const eY = this.container.y;
    const dist = Phaser.Math.Distance.Between(eX, eY, playerX, playerY);

    // 🔄 ALL MONSTERS VERTICAL PATROL: Center -> Down (Bottom) -> Up (Top) -> Down... (Continuous Loop)
    let newY = eY + this.directionY * this.moveSpeedY * dt;
    if (this.directionY > 0 && newY >= this.patrolMaxY) {
      newY = this.patrolMaxY;
      this.directionY = -1; // Change direction to move UP
    } else if (this.directionY < 0 && newY <= this.patrolMinY) {
      newY = this.patrolMinY;
      this.directionY = 1; // Change direction to move DOWN
    }
    this.container.y = newY;

    // Type-specific secondary movements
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
    }

    // Shooting / Attacking logic — monsters and boss attack from anywhere on the map
    let cooldownInterval = 2800;

    if (this.enemyType === 'boss_crystal_lord') {
      cooldownInterval = 1700;
    } else if (this.enemyType === 'torreta_laser') {
      cooldownInterval = 2200;
    } else if (this.enemyType === 'robotico_guardian') {
      cooldownInterval = 2500;
    }

    if (this.attackCooldownTimer <= 0) {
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

  public getHitBounds(): { minX: number; maxX: number; minY: number; maxY: number } {
    const pos = this.getPosition();
    const isBoss = this.enemyType === 'boss_crystal_lord';
    if (isBoss) {
      return {
        minX: pos.x - 75,
        maxX: pos.x + 75,
        minY: pos.y - 120,
        maxY: pos.y + 40,
      };
    } else if (this.enemyType === 'robotico_guardian' || this.enemyType === 'torreta_laser') {
      return {
        minX: pos.x - 42,
        maxX: pos.x + 42,
        minY: pos.y - 65,
        maxY: pos.y + 35,
      };
    } else {
      return {
        minX: pos.x - 38,
        maxX: pos.x + 38,
        minY: pos.y - 55,
        maxY: pos.y + 35,
      };
    }
  }
}
