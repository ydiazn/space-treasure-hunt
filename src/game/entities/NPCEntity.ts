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

  private graphics: Phaser.GameObjects.Graphics;
  private promptBg: Phaser.GameObjects.Rectangle;
  private promptText: Phaser.GameObjects.Text;
  private animTimer: number = 0;

  constructor(
    scene: Phaser.Scene,
    id: string,
    x: number,
    y: number,
    name: string,
    dialogue: NPCDialogue
  ) {
    // NPC is visible to BOTH eyes (binocular context)
    super(scene, x, y, 'BOTH');
    this.npcId = id;
    this.npcName = name;
    this.dialogue = dialogue;

    // Graphics
    this.graphics = scene.add.graphics();
    this.container.add(this.graphics);

    // Interaction Prompt (e.g., "[ E ] Talk to Zog")
    this.promptBg = scene.add.rectangle(0, -48, 110, 22, 0x0f172a, 0.9);
    this.promptBg.setStrokeStyle(1.5, 0x38bdf8);
    this.promptText = scene.add.text(0, -48, `💬 Talk to ${name}`, {
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#38bdf8',
    }).setOrigin(0.5);

    this.promptBg.setVisible(false);
    this.promptText.setVisible(false);

    this.container.add([this.promptBg, this.promptText]);

    this.drawNPC(0);
  }

  public setPromptVisible(visible: boolean): void {
    this.promptBg.setVisible(visible);
    this.promptText.setVisible(visible);
  }

  public update(delta: number): void {
    this.animTimer += delta * 0.003;
    const bob = Math.sin(this.animTimer) * 4;
    this.drawNPC(bob);
  }

  private drawNPC(bob: number): void {
    this.graphics.clear();

    // Shadow
    this.graphics.fillStyle(0x000000, 0.3);
    this.graphics.fillEllipse(0, 16, 28, 8);

    // Cute Alien Body (Captain Zog / Alien Botanist)
    this.graphics.fillStyle(0x10b981, 1); // Emerald green body
    this.graphics.fillCircle(0, -10 + bob, 18);

    // Alien Eyes (Big & Friendly)
    this.graphics.fillStyle(0xffffff, 1);
    this.graphics.fillCircle(-6, -16 + bob, 6);
    this.graphics.fillCircle(6, -16 + bob, 6);

    // Pupils
    this.graphics.fillStyle(0x0f172a, 1);
    this.graphics.fillCircle(-5, -16 + bob, 3);
    this.graphics.fillCircle(7, -16 + bob, 3);

    // Eye sparkles
    this.graphics.fillStyle(0xffffff, 1);
    this.graphics.fillCircle(-6, -18 + bob, 1.5);
    this.graphics.fillCircle(6, -18 + bob, 1.5);

    // Antenna
    this.graphics.lineStyle(2, 0x34d399, 1);
    this.graphics.lineBetween(0, -28 + bob, 0, -38 + bob);
    this.graphics.fillStyle(0x38bdf8, 1);
    this.graphics.fillCircle(0, -40 + bob, 5);

    // Cute Smile
    this.graphics.lineStyle(2, 0x064e3b, 1);
    this.graphics.beginPath();
    this.graphics.arc(0, -8 + bob, 5, 0.2, Math.PI - 0.2, false);
    this.graphics.strokePath();

    // Uniform / Badge
    this.graphics.fillStyle(0x0284c7, 1);
    this.graphics.fillRect(-8, 2 + bob, 16, 10);
    this.graphics.fillStyle(0xf59e0b, 1);
    this.graphics.fillCircle(0, 7 + bob, 3);
  }
}
