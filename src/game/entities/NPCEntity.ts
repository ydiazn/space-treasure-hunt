import Phaser from 'phaser';
import { DichopticObject } from './DichopticObject';

export interface NPCDialogue {
  name: string;
  avatarIcon: string;
  lines: string[];
}

export class NPCEntity extends DichopticObject {
  public npcId: string;
  public npcName: string;
  public dialogue: NPCDialogue;
  public planetIndex: number;

  private graphics: Phaser.GameObjects.Graphics;
  private promptBg: Phaser.GameObjects.Rectangle;
  private promptText: Phaser.GameObjects.Text;
  private idleBadgeContainer: Phaser.GameObjects.Container;
  private animTimer: number = 0;

  constructor(
    scene: Phaser.Scene,
    id: string,
    x: number,
    y: number,
    name: string,
    dialogue: NPCDialogue,
    planetIndex: number = 0
  ) {
    // NPC is visible to BOTH eyes (binocular context)
    super(scene, x, y, 'BOTH');
    this.npcId = id;
    this.npcName = name;
    this.dialogue = dialogue;
    this.planetIndex = planetIndex;

    // Graphics
    this.graphics = scene.add.graphics();
    this.container.add(this.graphics);

    // Idle Cyan-Rimmed [ ! ] Speech Icon Badge above NPC (shown when player is not adjacent)
    this.idleBadgeContainer = scene.add.container(14, -54);
    const badgeG = scene.add.graphics();
    badgeG.fillStyle(0x1e293b, 0.96);
    badgeG.fillRoundedRect(-17, -14, 34, 24, 7);
    badgeG.fillTriangle(-6, 9, 2, 9, -8, 16);
    badgeG.lineStyle(2.2, 0x38bdf8, 1);
    badgeG.strokeRoundedRect(-17, -14, 34, 24, 7);
    const badgeBang = scene.add.text(0, -2, '!', {
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);
    this.idleBadgeContainer.add([badgeG, badgeBang]);

    // Interaction Prompt badge elevated above character headgear/horns/halo (-68px)
    this.promptBg = scene.add.rectangle(0, -70, 160, 26, 0x090d16, 0.95);
    this.promptBg.setStrokeStyle(1.8, 0x38bdf8);
    this.promptText = scene.add.text(0, -70, `💬 Hablar con ${name}`, {
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#38bdf8',
    }).setOrigin(0.5);

    this.promptBg.setVisible(false);
    this.promptText.setVisible(false);
    this.idleBadgeContainer.setVisible(true);

    this.container.add([this.idleBadgeContainer, this.promptBg, this.promptText]);

    this.drawNPC(0);
  }

  public setPromptVisible(visible: boolean): void {
    this.promptBg.setVisible(visible);
    this.promptText.setVisible(visible);
    this.idleBadgeContainer.setVisible(!visible);
  }

  public update(delta: number): void {
    this.animTimer += delta * 0.003;
    const bob = Math.sin(this.animTimer) * 3.5;
    this.idleBadgeContainer.setY(-54 + bob * 0.8);
    this.drawNPC(bob);
  }

  private drawNPC(bob: number): void {
    this.graphics.clear();

    // Ground Shadow with smooth ambient pool
    this.graphics.fillStyle(0x000000, 0.45);
    this.graphics.fillEllipse(0, 19, 34, 10);
    this.graphics.fillStyle(0x0284c7, 0.14);
    this.graphics.fillEllipse(0, 19, 24, 6);

    const skinIndex = Math.abs(this.planetIndex) % 10;

    switch (skinIndex) {
      case 0:
        this.drawCaptainZog(bob);
        break;
      case 1:
        this.drawPipBotanist(bob);
        break;
      case 2:
        this.drawLunaAstronomer(bob);
        break;
      case 3:
        this.drawKaelSpark(bob);
        break;
      case 4:
        this.drawOrionExplorer(bob);
        break;
      case 5:
        this.drawNovaGuardian(bob);
        break;
      case 6:
        this.drawCyraTech(bob);
        break;
      case 7:
        this.drawTitusCore(bob);
        break;
      case 8:
        this.drawAriaTraveler(bob);
        break;
      case 9:
      default:
        this.drawCommanderRex(bob);
        break;
    }
  }

  // 0. CAPTAIN ZOG (Planet 1: Emerald Green Classic Alien Captain)
  private drawCaptainZog(bob: number): void {
    const pulse = Math.sin(this.animTimer * 5);

    // Subtle Bio-Emerald Aura
    this.graphics.fillStyle(0x22c55e, 0.1 + pulse * 0.04);
    this.graphics.fillCircle(0, -10 + bob, 29);

    // Dual Antennae
    this.graphics.lineStyle(2.5, 0x052e16, 1);
    this.graphics.lineBetween(-6, -26 + bob, -10, -40 + bob);
    this.graphics.lineBetween(6, -26 + bob, 10, -40 + bob);

    // Glowing Antenna Orbs
    this.graphics.fillStyle(0x38bdf8, 0.4 + pulse * 0.2);
    this.graphics.fillCircle(-10, -42 + bob, 6.5);
    this.graphics.fillCircle(10, -42 + bob, 6.5);
    this.graphics.fillStyle(0x22c55e, 1);
    this.graphics.fillCircle(-10, -42 + bob, 4);
    this.graphics.fillCircle(10, -42 + bob, 4);
    this.graphics.lineStyle(1.5, 0x052e16, 1);
    this.graphics.strokeCircle(-10, -42 + bob, 4);
    this.graphics.strokeCircle(10, -42 + bob, 4);

    // Grounded Boots & Arms
    this.graphics.fillStyle(0x1e293b, 1);
    this.graphics.fillRoundedRect(-9, 13 + bob * 0.4, 7, 6, 2);
    this.graphics.fillRoundedRect(2, 13 + bob * 0.4, 7, 6, 2);
    this.graphics.lineStyle(1.5, 0x052e16, 1);
    this.graphics.strokeRoundedRect(-9, 13 + bob * 0.4, 7, 6, 2);
    this.graphics.strokeRoundedRect(2, 13 + bob * 0.4, 7, 6, 2);

    this.graphics.fillStyle(0x22c55e, 1);
    this.graphics.fillCircle(-14, 7 + bob, 3.5);
    this.graphics.fillCircle(14, 7 + bob, 3.5);
    this.graphics.lineStyle(1.5, 0x052e16, 1);
    this.graphics.strokeCircle(-14, 7 + bob, 3.5);
    this.graphics.strokeCircle(14, 7 + bob, 3.5);

    // Captain Officer Uniform Body
    this.graphics.fillStyle(0x0284c7, 1);
    this.graphics.fillRoundedRect(-11, 1 + bob, 22, 13, 4);
    this.graphics.lineStyle(2, 0x090d16, 1);
    this.graphics.strokeRoundedRect(-11, 1 + bob, 22, 13, 4);

    // Gold Commander Shoulder Epaulets & Badge
    this.graphics.fillStyle(0xfbbf24, 1);
    this.graphics.fillCircle(-10, 2 + bob, 3);
    this.graphics.fillCircle(10, 2 + bob, 3);
    this.graphics.fillCircle(0, 7 + bob, 3.5);
    this.graphics.fillStyle(0xffffff, 1);
    this.graphics.fillCircle(0, 7 + bob, 1.5);

    // Emerald Head with Crisp Dark Comic Outline
    this.graphics.fillStyle(0x22c55e, 1);
    this.graphics.fillCircle(0, -13 + bob, 18.5);
    this.graphics.lineStyle(2.4, 0x052e16, 1);
    this.graphics.strokeCircle(0, -13 + bob, 18.5);

    // Forehead Highlight & Alien Crest
    this.graphics.fillStyle(0x16a34a, 0.75);
    this.graphics.fillCircle(0, -25 + bob, 2.8);
    this.graphics.fillCircle(-6, -23 + bob, 2);
    this.graphics.fillCircle(6, -23 + bob, 2);

    // Expressive Big Eyes
    this.graphics.fillStyle(0xffffff, 1);
    this.graphics.fillCircle(-6.5, -15 + bob, 6.8);
    this.graphics.fillCircle(6.5, -15 + bob, 6.8);
    this.graphics.lineStyle(1.8, 0x052e16, 1);
    this.graphics.strokeCircle(-6.5, -15 + bob, 6.8);
    this.graphics.strokeCircle(6.5, -15 + bob, 6.8);

    this.graphics.fillStyle(0x090d16, 1);
    this.graphics.fillCircle(-6, -15 + bob, 3.4);
    this.graphics.fillCircle(7, -15 + bob, 3.4);

    // Pupil Shine Highlights
    this.graphics.fillStyle(0xffffff, 1);
    this.graphics.fillCircle(-7, -17 + bob, 1.6);
    this.graphics.fillCircle(6, -17 + bob, 1.6);

    // Friendly Smile
    this.graphics.lineStyle(2.2, 0x052e16, 1);
    this.graphics.beginPath();
    this.graphics.arc(0, -7 + bob, 5.5, 0.25, Math.PI - 0.25, false);
    this.graphics.strokePath();
  }

  // 1. PIP BOTANIST (Planet 2: Flora Leaf & Blossom Sprout Alien)
  private drawPipBotanist(bob: number): void {
    const pulse = Math.sin(this.animTimer * 4);

    // Glowing Floral Bio-Aura
    this.graphics.fillStyle(0x84cc16, 0.15 + pulse * 0.05);
    this.graphics.fillCircle(0, -12 + bob, 30);

    // Sprouted Bio-Leaves & Blossom Crown
    this.graphics.fillStyle(0x22c55e, 1);
    this.graphics.fillEllipse(-9, -33 + bob, 14, 7);
    this.graphics.fillEllipse(9, -33 + bob, 14, 7);
    this.graphics.lineStyle(1, 0x15803d, 1);
    this.graphics.strokeEllipse(-9, -33 + bob, 14, 7);
    this.graphics.strokeEllipse(9, -33 + bob, 14, 7);

    // Pink Lotus Petals
    this.graphics.fillStyle(0xec4899, 1);
    this.graphics.fillCircle(0, -38 + bob, 7);
    this.graphics.fillCircle(-4, -40 + bob, 4);
    this.graphics.fillCircle(4, -40 + bob, 4);
    this.graphics.fillStyle(0xfde047, 1); // Pollen Center
    this.graphics.fillCircle(0, -38 + bob, 3);

    // Lime Green Head
    this.graphics.fillStyle(0x84cc16, 1);
    this.graphics.fillCircle(0, -12 + bob, 18);
    this.graphics.lineStyle(2, 0x4d7c0f, 1);
    this.graphics.strokeCircle(0, -12 + bob, 18);

    // Golden Amber Eyes
    this.graphics.fillStyle(0xffffff, 1);
    this.graphics.fillCircle(-6, -16 + bob, 7);
    this.graphics.fillCircle(6, -16 + bob, 7);
    this.graphics.fillStyle(0xd97706, 1);
    this.graphics.fillCircle(-5, -16 + bob, 4);
    this.graphics.fillCircle(7, -16 + bob, 4);
    this.graphics.fillStyle(0xffffff, 1);
    this.graphics.fillCircle(-6, -18 + bob, 1.8);
    this.graphics.fillCircle(6, -18 + bob, 1.8);

    // Cute Smile
    this.graphics.lineStyle(2, 0x365314, 1);
    this.graphics.beginPath();
    this.graphics.arc(0, -7 + bob, 5, 0.1, Math.PI - 0.1, false);
    this.graphics.strokePath();

    // Forest Botanist Vest & Vine Strap
    this.graphics.fillStyle(0x15803d, 1);
    this.graphics.fillRoundedRect(-11, 2 + bob, 22, 13, 4);
    this.graphics.lineStyle(1.5, 0x22c55e, 0.9);
    this.graphics.strokeRoundedRect(-11, 2 + bob, 22, 13, 4);

    // Wooden Vine Collar
    this.graphics.fillStyle(0x78350f, 1);
    this.graphics.fillRect(-9, 2 + bob, 18, 3.5);

    // Herb Sample Pouch & Strap
    this.graphics.lineStyle(2, 0x78350f, 1);
    this.graphics.lineBetween(-10, 3 + bob, 8, 12 + bob);
    this.graphics.fillStyle(0xa3e635, 1);
    this.graphics.fillCircle(7, 11 + bob, 4.5);
    this.graphics.fillStyle(0xffffff, 1);
    this.graphics.fillCircle(7, 11 + bob, 1.5);
  }

  // 2. LUNA ASTRONOMER (Planet 3: Celestial Starlight & Crescent Moon Owl)
  private drawLunaAstronomer(bob: number): void {
    const floatRot = this.animTimer * 2;

    // Celestial Starlight Aura
    this.graphics.fillStyle(0x8b5cf6, 0.15);
    this.graphics.fillCircle(0, -12 + bob, 32);

    // Crescent Moon Crest on Forehead
    this.graphics.fillStyle(0xfde047, 1);
    this.graphics.beginPath();
    this.graphics.arc(0, -34 + bob, 7, -1.2, 1.2, false);
    this.graphics.arc(2.5, -34 + bob, 6, 1.2, -1.2, true);
    this.graphics.closePath();
    this.graphics.fillPath();

    // Feathered Ear Tufts
    this.graphics.fillStyle(0xa855f7, 1);
    this.graphics.fillTriangle(-12, -22 + bob, -20, -36 + bob, -6, -28 + bob);
    this.graphics.fillTriangle(12, -22 + bob, 20, -36 + bob, 6, -28 + bob);
    this.graphics.lineStyle(1, 0xc084fc, 1);
    this.graphics.strokeTriangle(-12, -22 + bob, -20, -36 + bob, -6, -28 + bob);
    this.graphics.strokeTriangle(12, -22 + bob, 20, -36 + bob, 6, -28 + bob);

    // Deep Violet Head
    this.graphics.fillStyle(0x8b5cf6, 1);
    this.graphics.fillCircle(0, -12 + bob, 19);
    this.graphics.lineStyle(2, 0x6d28d9, 1);
    this.graphics.strokeCircle(0, -12 + bob, 19);

    // Starry Cyan Big Owl Eyes
    this.graphics.fillStyle(0xffffff, 1);
    this.graphics.fillCircle(-7, -15 + bob, 7.5);
    this.graphics.fillCircle(7, -15 + bob, 7.5);
    this.graphics.fillStyle(0x0284c7, 1);
    this.graphics.fillCircle(-6, -15 + bob, 4.5);
    this.graphics.fillCircle(8, -15 + bob, 4.5);
    this.graphics.fillStyle(0xffffff, 1);
    this.graphics.fillCircle(-7, -17 + bob, 2);
    this.graphics.fillCircle(7, -17 + bob, 2);

    // Starlight Robe
    this.graphics.fillStyle(0x1e1b4b, 1);
    this.graphics.fillRoundedRect(-12, 2 + bob, 24, 13, 4);
    this.graphics.lineStyle(1.5, 0xc084fc, 0.9);
    this.graphics.strokeRoundedRect(-12, 2 + bob, 24, 13, 4);

    // Golden Star Brooch
    this.graphics.fillStyle(0xf59e0b, 1);
    this.graphics.fillCircle(0, 5 + bob, 4);
    this.graphics.fillStyle(0xffffff, 1);
    this.graphics.fillCircle(0, 5 + bob, 1.8);

    // Slung Brass Stargazer Telescope
    this.graphics.lineStyle(4, 0xd97706, 1);
    this.graphics.lineBetween(9, -8 + bob, 17, 14 + bob);
    this.graphics.fillStyle(0xfde047, 1);
    this.graphics.fillCircle(8, -9 + bob, 3);
  }

  // 3. KAEL SPARK (Planet 4: Electric Yellow Cyber Spark)
  private drawKaelSpark(bob: number): void {
    const sparkPulse = Math.sin(this.animTimer * 12);

    // Lightning Energy Shield Aura
    this.graphics.fillStyle(0xfde047, 0.12 + sparkPulse * 0.05);
    this.graphics.fillCircle(0, -12 + bob, 32);

    // Lightning Bolt Horns
    this.graphics.fillStyle(0xfde047, 1);
    this.graphics.lineStyle(1.5, 0x854d0e, 1);

    // Left Bolt
    this.graphics.beginPath();
    this.graphics.moveTo(-8, -26 + bob);
    this.graphics.lineTo(-17, -40 + bob);
    this.graphics.lineTo(-11, -40 + bob);
    this.graphics.lineTo(-19, -50 + bob);
    this.graphics.lineTo(-6, -35 + bob);
    this.graphics.lineTo(-10, -35 + bob);
    this.graphics.closePath();
    this.graphics.fillPath();
    this.graphics.strokePath();

    // Right Bolt
    this.graphics.beginPath();
    this.graphics.moveTo(8, -26 + bob);
    this.graphics.lineTo(17, -40 + bob);
    this.graphics.lineTo(11, -40 + bob);
    this.graphics.lineTo(19, -50 + bob);
    this.graphics.lineTo(6, -35 + bob);
    this.graphics.lineTo(10, -35 + bob);
    this.graphics.closePath();
    this.graphics.fillPath();
    this.graphics.strokePath();

    // Electric Yellow Head
    this.graphics.fillStyle(0xfacc15, 1);
    this.graphics.fillCircle(0, -12 + bob, 18);
    this.graphics.lineStyle(2, 0xca8a04, 1);
    this.graphics.strokeCircle(0, -12 + bob, 18);

    // Cyber Cyan Visor Goggles
    this.graphics.fillStyle(0x0f172a, 1);
    this.graphics.fillRoundedRect(-14, -19 + bob, 28, 10, 4);
    this.graphics.fillStyle(0x06b6d4, 1);
    this.graphics.fillRoundedRect(-12, -18 + bob, 24, 8, 3);
    this.graphics.lineStyle(1.5, 0x38bdf8, 1);
    this.graphics.strokeRoundedRect(-12, -18 + bob, 24, 8, 3);

    // Visor HUD Reflection
    this.graphics.fillStyle(0xffffff, 0.9);
    this.graphics.fillRect(-8, -16 + bob, 7, 2);

    // Cyber Suit & Chest Power Bar
    this.graphics.fillStyle(0x18181b, 1);
    this.graphics.fillRoundedRect(-11, 2 + bob, 22, 13, 4);
    this.graphics.lineStyle(1.5, 0xfde047, 0.9);
    this.graphics.strokeRoundedRect(-11, 2 + bob, 22, 13, 4);

    this.graphics.fillStyle(0xfde047, 1);
    this.graphics.fillRect(-3, 4 + bob, 6, 8);

    // Floating Orbiting Plasma Spark
    const sparkX = 22 + Math.sin(this.animTimer * 4) * 5;
    const sparkY = -12 + bob + Math.cos(this.animTimer * 4) * 5;
    this.graphics.fillStyle(0x38bdf8, 0.4);
    this.graphics.fillCircle(sparkX, sparkY, 7);
    this.graphics.fillStyle(0x38bdf8, 1);
    this.graphics.fillCircle(sparkX, sparkY, 4);
    this.graphics.fillStyle(0xffffff, 1);
    this.graphics.fillCircle(sparkX, sparkY, 1.8);
  }

  // 4. ORION EXPLORER (Planet 5: Translucent Cosmic Ghost & Bubble Visor)
  private drawOrionExplorer(bob: number): void {
    const pulse = Math.sin(this.animTimer * 3);

    // Dual Life-Support Oxygen Tanks on Back
    this.graphics.fillStyle(0x475569, 1);
    this.graphics.fillRoundedRect(-15, -20 + bob, 7, 26, 3);
    this.graphics.fillRoundedRect(8, -20 + bob, 7, 26, 3);
    this.graphics.lineStyle(1, 0x38bdf8, 0.8);
    this.graphics.strokeRoundedRect(-15, -20 + bob, 7, 26, 3);
    this.graphics.strokeRoundedRect(8, -20 + bob, 7, 26, 3);

    // Translucent Ghostly Cyan Plasma Body
    this.graphics.fillStyle(0x06b6d4, 0.85);
    this.graphics.fillCircle(0, -14 + bob, 19);

    // Spherical Glass Bubble Helmet
    this.graphics.fillStyle(0xe0f2fe, 0.2);
    this.graphics.fillCircle(0, -14 + bob, 22);
    this.graphics.lineStyle(2, 0x38bdf8, 0.9);
    this.graphics.strokeCircle(0, -14 + bob, 22);

    // Visor Glass Reflection Highlight
    this.graphics.fillStyle(0xffffff, 0.45);
    this.graphics.fillEllipse(-7, -22 + bob, 8, 3);

    // Trilocular 3 Glowing Eyes!
    this.graphics.fillStyle(0xffffff, 1);
    this.graphics.fillCircle(-7, -16 + bob, 5);
    this.graphics.fillCircle(7, -16 + bob, 5);
    this.graphics.fillCircle(0, -24 + bob, 4.5); // Top 3rd Eye

    this.graphics.fillStyle(0x0284c7, 1);
    this.graphics.fillCircle(-7, -16 + bob, 3);
    this.graphics.fillCircle(7, -16 + bob, 3);
    this.graphics.fillCircle(0, -24 + bob, 2.5);

    this.graphics.fillStyle(0xffffff, 1);
    this.graphics.fillCircle(-8, -17 + bob, 1.2);
    this.graphics.fillCircle(6, -17 + bob, 1.2);
    this.graphics.fillCircle(-1, -25 + bob, 1);

    // High-Tech Space Suit
    this.graphics.fillStyle(0x0f172a, 1);
    this.graphics.fillRoundedRect(-11, 2 + bob, 22, 13, 4);
    this.graphics.lineStyle(1.5, 0x0284c7, 1);
    this.graphics.strokeRoundedRect(-11, 2 + bob, 22, 13, 4);

    this.graphics.fillStyle(0x38bdf8, 1);
    this.graphics.fillCircle(0, 8 + bob, 3.5);
    this.graphics.fillStyle(0xffffff, 0.9 + pulse * 0.1);
    this.graphics.fillCircle(0, 8 + bob, 1.5);
  }

  // 5. NOVA GUARDIAN (Planet 6: High-Tech Cyber Android Bot Ally)
  private drawNovaGuardian(bob: number): void {
    const pulse = Math.sin(this.animTimer * 6);

    // Dual Radar Sensor Antennae
    this.graphics.fillStyle(0x475569, 1);
    this.graphics.fillRect(-18, -24 + bob, 4, 14);
    this.graphics.fillRect(14, -24 + bob, 4, 14);
    this.graphics.fillStyle(0x38bdf8, 1);
    this.graphics.fillCircle(-16, -26 + bob, 3);
    this.graphics.fillCircle(16, -26 + bob, 3);

    // Metallic Chiseled Head
    this.graphics.fillStyle(0xe2e8f0, 1);
    this.graphics.fillRoundedRect(-15, -28 + bob, 30, 26, 6);
    this.graphics.lineStyle(2, 0x334155, 1);
    this.graphics.strokeRoundedRect(-15, -28 + bob, 30, 26, 6);

    // Horizontal LED Visor Bar
    this.graphics.fillStyle(0x0f172a, 1);
    this.graphics.fillRect(-12, -22 + bob, 24, 9);
    this.graphics.fillStyle(0x38bdf8, 1);
    this.graphics.fillRect(-9, -20 + bob, 18, 5); // Glowing Blue Visor Line
    this.graphics.fillStyle(0xffffff, 0.9 + pulse * 0.1);
    this.graphics.fillRect(-4, -19 + bob, 8, 3);

    // Armored Mech Chest
    this.graphics.fillStyle(0x334155, 1);
    this.graphics.fillRoundedRect(-12, 1 + bob, 24, 14, 4);
    this.graphics.lineStyle(1.5, 0x94a3b8, 1);
    this.graphics.strokeRoundedRect(-12, 1 + bob, 24, 14, 4);

    // Purple Core Reactor
    this.graphics.fillStyle(0xa855f7, 1);
    this.graphics.fillCircle(0, 8 + bob, 4.5);
    this.graphics.fillStyle(0xffffff, 1);
    this.graphics.fillCircle(0, 8 + bob, 2);

    // Orbiting Satellite Drone
    const satX = Math.cos(this.animTimer * 3) * 22;
    const satY = -40 + bob + Math.sin(this.animTimer * 3) * 5;
    this.graphics.fillStyle(0x38bdf8, 1);
    this.graphics.fillCircle(satX, satY, 4.5);
    this.graphics.lineStyle(1, 0xffffff, 0.8);
    this.graphics.strokeCircle(satX, satY, 4.5);
  }

  // 6. CYRA TECH (Planet 7: Coral Orange Hacker Feline / Fox Alien)
  private drawCyraTech(bob: number): void {
    // Pointed Feline Ears with Chrome Tips
    this.graphics.fillStyle(0xf97316, 1);
    this.graphics.fillTriangle(-13, -20 + bob, -21, -36 + bob, -4, -26 + bob);
    this.graphics.fillTriangle(13, -20 + bob, 21, -36 + bob, 4, -26 + bob);

    this.graphics.fillStyle(0x64748b, 1); // Metal Tips
    this.graphics.fillTriangle(-18, -31 + bob, -21, -36 + bob, -14, -33 + bob);
    this.graphics.fillTriangle(18, -31 + bob, 21, -36 + bob, 14, -33 + bob);

    // Coral Orange Feline Head
    this.graphics.fillStyle(0xf97316, 1);
    this.graphics.fillCircle(0, -12 + bob, 18);
    this.graphics.lineStyle(2, 0xc2410c, 1);
    this.graphics.strokeCircle(0, -12 + bob, 18);

    // Emerald Green Cat Eyes
    this.graphics.fillStyle(0xffffff, 1);
    this.graphics.fillCircle(-6, -15 + bob, 6.5);
    this.graphics.fillCircle(6, -15 + bob, 6.5);
    this.graphics.fillStyle(0x10b981, 1); // Emerald Slit pupil
    this.graphics.fillRect(-6, -18 + bob, 2.5, 6);
    this.graphics.fillRect(5, -18 + bob, 2.5, 6);

    // Headset with Microphone Boom
    this.graphics.lineStyle(2.5, 0x0f172a, 1);
    this.graphics.beginPath();
    this.graphics.arc(0, -14 + bob, 19, 3.2, 0, false);
    this.graphics.strokePath();

    this.graphics.lineBetween(15, -12 + bob, 5, -5 + bob); // Mic boom
    this.graphics.fillStyle(0x38bdf8, 1);
    this.graphics.fillCircle(4, -5 + bob, 3); // Mic head

    // Hacker Overalls & Utility Belt
    this.graphics.fillStyle(0x0369a1, 1);
    this.graphics.fillRoundedRect(-11, 2 + bob, 22, 13, 4);
    this.graphics.lineStyle(1.5, 0x38bdf8, 0.9);
    this.graphics.strokeRoundedRect(-11, 2 + bob, 22, 13, 4);

    this.graphics.fillStyle(0x78350f, 1);
    this.graphics.fillRect(-11, 8 + bob, 22, 3.5); // Belt
    this.graphics.fillStyle(0xfde047, 1);
    this.graphics.fillRect(-3, 8 + bob, 6, 3.5); // Buckle
  }

  // 7. TITUS CORE (Planet 8: Dark Volcanic Rock & Lava Golem Ally)
  private drawTitusCore(bob: number): void {
    const pulse = Math.sin(this.animTimer * 4);

    // Jagged Magma Horns
    this.graphics.fillStyle(0xef4444, 1);
    this.graphics.fillTriangle(-11, -22 + bob, -20, -40 + bob, -4, -28 + bob);
    this.graphics.fillTriangle(11, -22 + bob, 20, -40 + bob, 4, -28 + bob);

    // Obsidian Rock Head
    this.graphics.fillStyle(0x262626, 1);
    this.graphics.fillCircle(0, -12 + bob, 19);
    this.graphics.lineStyle(2, 0xef4444, 0.9);
    this.graphics.strokeCircle(0, -12 + bob, 19);

    // Burning Magma Eyes
    this.graphics.fillStyle(0xfde047, 1);
    this.graphics.fillCircle(-6, -15 + bob, 5.5);
    this.graphics.fillCircle(6, -15 + bob, 5.5);
    this.graphics.fillStyle(0xd97706, 1);
    this.graphics.fillCircle(-6, -15 + bob, 3);
    this.graphics.fillCircle(6, -15 + bob, 3);

    // Rock Body & Lava Veins
    this.graphics.fillStyle(0x171717, 1);
    this.graphics.fillRoundedRect(-12, 2 + bob, 24, 13, 4);
    this.graphics.lineStyle(2, 0xf97316, 1);
    this.graphics.lineBetween(-7, 4 + bob, 7, 11 + bob);
    this.graphics.lineBetween(7, 4 + bob, -7, 11 + bob);

    // Floating Magma Core Crystal
    const magY = -14 + bob + Math.sin(this.animTimer * 3) * 4;
    this.graphics.fillStyle(0xef4444, 0.4);
    this.graphics.fillCircle(21, magY, 8);
    this.graphics.fillStyle(0xef4444, 1);
    this.graphics.fillCircle(21, magY, 5);
    this.graphics.fillStyle(0xfde047, 0.9 + pulse * 0.1);
    this.graphics.fillCircle(21, magY, 2.5);
  }

  // 8. ARIA TRAVELER (Planet 9: Magenta Void Nomad with Golden Halo)
  private drawAriaTraveler(bob: number): void {
    const pulse = Math.sin(this.animTimer * 4);

    // Floating Golden Celestial Halo
    this.graphics.lineStyle(3, 0xfde047, 1);
    this.graphics.strokeEllipse(0, -38 + bob, 26, 8);
    this.graphics.fillStyle(0xfde047, 0.3);
    this.graphics.fillEllipse(0, -38 + bob, 26, 8);

    // Magenta Head
    this.graphics.fillStyle(0xec4899, 1);
    this.graphics.fillCircle(0, -12 + bob, 18);
    this.graphics.lineStyle(2, 0xbe185d, 1);
    this.graphics.strokeCircle(0, -12 + bob, 18);

    // Forehead Crystalline Third Eye
    this.graphics.fillStyle(0x38bdf8, 1);
    this.graphics.fillTriangle(0, -26 + bob, -4, -20 + bob, 4, -20 + bob);
    this.graphics.fillStyle(0xffffff, 1);
    this.graphics.fillCircle(0, -22 + bob, 1.5);

    // Luminous Void Eyes
    this.graphics.fillStyle(0xffffff, 1);
    this.graphics.fillCircle(-6, -15 + bob, 6.5);
    this.graphics.fillCircle(6, -15 + bob, 6.5);
    this.graphics.fillStyle(0xa855f7, 1);
    this.graphics.fillCircle(-6, -15 + bob, 4);
    this.graphics.fillCircle(6, -15 + bob, 4);

    // Drifting Void Cloak & Scarf
    this.graphics.fillStyle(0x581c87, 1);
    this.graphics.fillRoundedRect(-12, 2 + bob, 24, 13, 4);
    this.graphics.lineStyle(1.5, 0xc084fc, 0.9);
    this.graphics.strokeRoundedRect(-12, 2 + bob, 24, 13, 4);

    this.graphics.fillStyle(0xa855f7, 1);
    this.graphics.fillRect(-11, 2 + bob, 22, 4.5); // Scarf Collar
  }

  // 9. COMMANDER REX (Planet 10: Royal Commander with Imperial Crown & Cape)
  private drawCommanderRex(bob: number): void {
    // Royal Imperial Crown
    this.graphics.fillStyle(0xf59e0b, 1);
    this.graphics.beginPath();
    this.graphics.moveTo(-13, -28 + bob);
    this.graphics.lineTo(-15, -42 + bob);
    this.graphics.lineTo(-8, -34 + bob);
    this.graphics.lineTo(0, -46 + bob);
    this.graphics.lineTo(8, -34 + bob);
    this.graphics.lineTo(15, -42 + bob);
    this.graphics.lineTo(13, -28 + bob);
    this.graphics.closePath();
    this.graphics.fillPath();

    this.graphics.lineStyle(1.5, 0x78350f, 1);
    this.graphics.strokePath();

    // Crown Jewels
    this.graphics.fillStyle(0xef4444, 1);
    this.graphics.fillCircle(0, -39 + bob, 3);
    this.graphics.fillCircle(-11, -36 + bob, 2.5);
    this.graphics.fillCircle(11, -36 + bob, 2.5);

    // Golden Commander Head
    this.graphics.fillStyle(0xeab308, 1);
    this.graphics.fillCircle(0, -12 + bob, 18);
    this.graphics.lineStyle(2, 0xa16207, 1);
    this.graphics.strokeCircle(0, -12 + bob, 18);

    // Proud Commander Eyes
    this.graphics.fillStyle(0xffffff, 1);
    this.graphics.fillCircle(-6, -16 + bob, 6.5);
    this.graphics.fillCircle(6, -16 + bob, 6.5);
    this.graphics.fillStyle(0x0284c7, 1);
    this.graphics.fillCircle(-5, -16 + bob, 3.5);
    this.graphics.fillCircle(7, -16 + bob, 3.5);

    // Royal Crimson Cape Draped Behind
    this.graphics.fillStyle(0x991b1b, 1);
    this.graphics.fillTriangle(-16, 2 + bob, 16, 2 + bob, 0, 20 + bob);

    // Imperial Officer Coat
    this.graphics.fillStyle(0x581c87, 1);
    this.graphics.fillRoundedRect(-11, 2 + bob, 22, 13, 4);
    this.graphics.lineStyle(1.5, 0xfde047, 0.9);
    this.graphics.strokeRoundedRect(-11, 2 + bob, 22, 13, 4);

    // Gold Epaulets & Medal
    this.graphics.fillStyle(0xfde047, 1);
    this.graphics.fillCircle(-11, 3 + bob, 4);
    this.graphics.fillCircle(11, 3 + bob, 4);
    this.graphics.fillStyle(0xf59e0b, 1);
    this.graphics.fillCircle(0, 8 + bob, 4); // Medal
    this.graphics.fillStyle(0xffffff, 1);
    this.graphics.fillCircle(0, 8 + bob, 1.8);
  }
}

