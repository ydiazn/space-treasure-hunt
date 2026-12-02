import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SoundSystem } from '../systems/SoundSystem';
import { TutorialModeManager } from '../systems/TutorialModeManager';
import {
  VOXEL_BIOMES,
  VOXEL_CRAFT_SESSION,
  VoxelBiomeId,
  VoxelGameMode,
  loadVoxelCraftRecord,
} from './voxelCraftData';
import { drawDetailedVoxelTile, drawMinerHero } from './voxelCraftRenderer';

export class VoxelCraftWelcomeScene extends Phaser.Scene {
  private bgG!: Phaser.GameObjects.Graphics;
  private elapsed = 0;
  private biomeCards: {
    id: VoxelBiomeId;
    bg: Phaser.GameObjects.Rectangle;
    container: Phaser.GameObjects.Container;
  }[] = [];
  private modeCards: {
    mode: VoxelGameMode;
    bg: Phaser.GameObjects.Rectangle;
    container: Phaser.GameObjects.Container;
  }[] = [];
  private startBtnBg!: Phaser.GameObjects.Rectangle;
  private startBtnText!: Phaser.GameObjects.Text;
  private contrastBadge!: Phaser.GameObjects.Text;
  private contrastHandler?: () => void;

  constructor() {
    super({ key: 'VoxelCraftWelcomeScene' });
  }

  create(): void {
    const { width, height } = this.scale;
    this.biomeCards = [];
    this.modeCards = [];

    this.add.rectangle(width / 2, height / 2, width, height, 0x06101f);
    this.bgG = this.add.graphics().setDepth(1);
    this.drawBackdrop(0);

    // Top Header Bar
    this.add
      .rectangle(width / 2, 34, width - 56, 48, 0x071428, 0.94)
      .setStrokeStyle(1.6, 0x22c55e, 0.8)
      .setDepth(8);

    const eyeLabel = GameConfig.clinical.amblyopicEye === 'LEFT' ? 'OJO IZQ' : 'OJO DER';
    this.contrastBadge = this.add
      .text(
        48,
        34,
        `👁 ${eyeLabel} 100%  •  SANO ${GameConfig.clinical.fellowEyeContrast}%`,
        {
          fontSize: '11.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#34d399',
        }
      )
      .setOrigin(0, 0.5)
      .setDepth(9);

    const rec = loadVoxelCraftRecord();
    this.add
      .text(
        width / 2 - 4,
        34,
        `⛏️ RÉCORD: ${rec.bestScore.toLocaleString()} PTS  •  💎 ${rec.diamondsFound} DIAMANTES`,
        {
          fontSize: '11.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#67e8f9',
        }
      )
      .setOrigin(0.5)
      .setDepth(9);

    TutorialModeManager.createMenuToggle(this, {
      x: width - 178,
      y: 34,
      gameId: 'voxel_craft',
      width: 268,
      height: 30,
      depth: 12,
    });

    // Main Title
    this.add
      .text(width / 2, 92, 'VOXEL CRAFT 3D: BLOCK WORLD', {
        fontSize: '34px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#4ade80',
        stroke: '#052e16',
        strokeThickness: 7,
      })
      .setOrigin(0.5)
      .setDepth(9);

    this.add
      .text(
        width / 2,
        125,
        'Mundo 3D infinito • Muévete con Flechas (↑↓←→), controla la cámara con WASD, alterna 3ª/1ª persona [F5 / V] y craftea tu equipo.',
        {
          fontSize: '12.5px',
          color: '#cbd5e1',
        }
      )
      .setOrigin(0.5)
      .setDepth(9);

    // 3 Feature Bento Cards
    this.createBentoCard(
      204,
      194,
      306,
      86,
      0x22c55e,
      '⛏️ EXCAVACIÓN Y MENAS',
      '#4ade80',
      'Mina tierra, madera, piedra, carbón, hierro, oro y diamantes con progresión de picos.'
    );
    this.createBentoCard(
      550,
      194,
      306,
      86,
      0xf59e0b,
      '🛠️ CRAFTEO Y CONSTRUCCIÓN',
      '#fde047',
      'Pulsa [C] para fabricar tablones, antorchas, ladrillos, cristal y picos más rápidos.'
    );
    this.createBentoCard(
      896,
      194,
      306,
      86,
      0x38bdf8,
      '🌙 CICLO DÍA/NOCHE DICÓPTICO',
      '#38bdf8',
      'Coloca antorchas al anochecer para iluminar cuevas y defenderte de Slimes y Creepers.'
    );

    // Biome Selector Title
    this.add
      .text(width / 2, 260, 'ELIGE TU BIOMA DE EXPLORACIÓN', {
        fontSize: '12px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#e2e8f0',
      })
      .setOrigin(0.5)
      .setDepth(9);

    // 3 Biome Cards
    VOXEL_BIOMES.forEach((biome, idx) => {
      const cx = 204 + idx * 346;
      const cy = 326;
      const container = this.add.container(cx, cy).setDepth(10);

      const bg = this.add
        .rectangle(0, 0, 314, 96, 0x0b162d, 0.94)
        .setStrokeStyle(2, biome.accentColor, 0.7)
        .setInteractive({ useHandCursor: true });

      // Mini Voxel Preview Icon
      const iconG = this.add.graphics();
      iconG.fillStyle(biome.accentColor, 0.25);
      iconG.fillRoundedRect(-142, -30, 52, 52, 8);
      iconG.fillStyle(biome.skyDayTop, 1);
      iconG.fillRect(-134, -22, 36, 16);
      iconG.fillStyle(biome.accentColor, 1);
      iconG.fillRect(-134, -6, 36, 10);
      iconG.fillStyle(0x475569, 1);
      iconG.fillRect(-134, 4, 36, 14);
      iconG.lineStyle(1.5, 0xffffff, 0.5);
      iconG.strokeRect(-134, -22, 36, 40);

      const titleTxt = this.add
        .text(-76, -24, biome.name.toUpperCase(), {
          fontSize: '13px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: biome.accentHex,
        })
        .setOrigin(0, 0.5);

      const diffTxt = this.add
        .text(-76, -6, `Nivel: ${biome.difficultyLabel}`, {
          fontSize: '10px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#fde047',
        })
        .setOrigin(0, 0.5);

      const descTxt = this.add
        .text(-76, 18, biome.subtitle, {
          fontSize: '10.5px',
          color: '#cbd5e1',
          wordWrap: { width: 222 },
          lineSpacing: 2,
        })
        .setOrigin(0, 0.5);

      container.add([bg, iconG, titleTxt, diffTxt, descTxt]);
      this.biomeCards.push({ id: biome.id, bg, container });

      bg.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        VOXEL_CRAFT_SESSION.biomeId = biome.id;
        this.refreshSelection();
      });
    });

    // Mode Selector (Survival vs Creative)
    const modes: { mode: VoxelGameMode; title: string; desc: string; accent: number; hex: string }[] = [
      {
        mode: 'survival',
        title: '⚔️ MODO SUPERVIVENCIA',
        desc: 'Recolecta recursos, mejora tu pico, sobrevive a la noche y derrota mobs.',
        accent: 0x22c55e,
        hex: '#4ade80',
      },
      {
        mode: 'creative',
        title: '🧱 MODO CREATIVO (CONSTRUCCIÓN LIBRE)',
        desc: 'Bloques infinitos, minado instantáneo y vuelo libre para diseñar sin enemigos.',
        accent: 0x38bdf8,
        hex: '#38bdf8',
      },
    ];

    modes.forEach((m, idx) => {
      const cx = idx === 0 ? width / 2 - 224 : width / 2 + 224;
      const cy = 434;
      const container = this.add.container(cx, cy).setDepth(10);
      const bg = this.add
        .rectangle(0, 0, 424, 72, 0x0b162d, 0.94)
        .setStrokeStyle(2, m.accent, 0.72)
        .setInteractive({ useHandCursor: true });

      const t = this.add
        .text(0, -15, m.title, {
          fontSize: '13px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: m.hex,
        })
        .setOrigin(0.5);

      const d = this.add
        .text(0, 12, m.desc, {
          fontSize: '10.5px',
          color: '#cbd5e1',
          align: 'center',
          wordWrap: { width: 392 },
        })
        .setOrigin(0.5);

      container.add([bg, t, d]);
      this.modeCards.push({ mode: m.mode, bg, container });

      bg.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        VOXEL_CRAFT_SESSION.mode = m.mode;
        this.refreshSelection();
      });
    });

    // Primary Start Button
    this.startBtnBg = this.add
      .rectangle(width / 2, 526, 440, 50, 0x16a34a)
      .setStrokeStyle(2.5, 0x86efac)
      .setInteractive({ useHandCursor: true })
      .setDepth(11);

    this.startBtnText = this.add
      .text(width / 2, 526, '⛏️ ENTRAR AL MUNDO VOXEL ▶', {
        fontSize: '15.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(12);

    this.startBtnBg.on('pointerover', () => this.startBtnBg.setFillStyle(0x22c55e));
    this.startBtnBg.on('pointerout', () => this.startBtnBg.setFillStyle(0x16a34a));
    this.startBtnBg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      TutorialModeManager.startGameOrTutorial(this, {
        gameId: 'voxel_craft',
        targetScene: 'VoxelCraftScene',
        backScene: 'VoxelCraftWelcomeScene',
      });
    });

    // Back Button
    const backBg = this.add
      .rectangle(width / 2, 594, 224, 34, 0x1e293b, 0.94)
      .setStrokeStyle(1.5, 0x475569)
      .setInteractive({ useHandCursor: true })
      .setDepth(11);
    this.add
      .text(width / 2, 594, '← VOLVER AL MENÚ', {
        fontSize: '12px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#e2e8f0',
      })
      .setOrigin(0.5)
      .setDepth(12);
    backBg.on('pointerover', () => backBg.setFillStyle(0x334155));
    backBg.on('pointerout', () => backBg.setFillStyle(0x1e293b));
    backBg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.scene.start('WelcomeScene');
    });

    this.refreshSelection();

    this.contrastHandler = () => {
      if (this.scene.isActive() && this.contrastBadge?.active) {
        const eye = GameConfig.clinical.amblyopicEye === 'LEFT' ? 'OJO IZQ' : 'OJO DER';
        this.contrastBadge.setText(
          `👁 ${eye} 100%  •  SANO ${GameConfig.clinical.fellowEyeContrast}%`
        );
      }
    };
    window.addEventListener('clinical-settings-changed', this.contrastHandler);
    this.events.once('shutdown', () => {
      if (this.contrastHandler) {
        window.removeEventListener('clinical-settings-changed', this.contrastHandler);
      }
    });
  }

  update(_time: number, delta: number): void {
    this.elapsed += Math.min(delta, 40) * 0.001;
    this.drawBackdrop(this.elapsed);
  }

  private drawBackdrop(t: number): void {
    const g = this.bgG;
    g.clear();
    const { width, height } = this.scale;

    // Deep cavern vertical gradient
    g.fillGradientStyle(0x050c1d, 0x050c1d, 0x0c1936, 0x0c1936, 1);
    g.fillRect(0, 0, width, height);

    // Subtle cavern stalactites along top ceiling
    g.fillStyle(0x132448, 0.55);
    for (let i = 0; i < 16; i++) {
      const sx = 35 + i * 72;
      const sh = 46 + ((i * 29) % 58);
      g.fillTriangle(sx - 20, 56, sx + 20, 56, sx, 56 + sh);
    }

    // Bottom beveled stone masonry & glowing ore shelf
    const tile = 36;
    const baseY = height - tile;
    const cols = Math.ceil(width / tile);
    for (let c = 0; c < cols; c++) {
      const x = c * tile;
      const isOre = c === 2 ? 'gold_ore' : c === 4 ? 'diamond_ore' : c === cols - 4 ? 'iron_ore' : c === cols - 2 ? 'diamond_ore' : 'stone';
      drawDetailedVoxelTile(g, isOre, x, baseY, 0.52, t, c, 10, true, false);
      if (c <= 4 || c >= cols - 5) {
        drawDetailedVoxelTile(g, c === 1 ? 'coal_ore' : 'stone', x, baseY - tile, 0.45, t, c, 9, true, false);
      }
    }

    // Glowing Cyan Crystal (bottom-left) & Amethyst Crystal (bottom-right)
    drawDetailedVoxelTile(g, 'crystal_cyan', 64, baseY - tile * 2, 1, t, 2, 8, true, false);
    g.fillStyle(0x22d3ee, 0.14 + Math.sin(t * 3) * 0.04);
    g.fillCircle(82, baseY - tile * 1.5, 68);

    drawDetailedVoxelTile(g, 'crystal_amethyst', width - 108, baseY - tile * 2, 1, t, 26, 8, true, false);
    g.fillStyle(0xc026d3, 0.14 + Math.sin(t * 3.4) * 0.04);
    g.fillCircle(width - 90, baseY - tile * 1.5, 68);

    // Hanging mine lantern on left framing the menu
    drawDetailedVoxelTile(g, 'lantern', 14, baseY - tile * 4, 1, t, 1, 6, true, false);
    g.fillStyle(0xffb732, 0.11);
    g.fillCircle(36, baseY - tile * 3.4, 72);

    // Mini Miner Hero with volumetric headlamp beam standing on bottom-left ledge
    const isLeft = GameConfig.clinical.amblyopicEye === 'LEFT';
    drawMinerHero(
      g,
      150,
      baseY - tile - 19,
      1,
      t * 1.8,
      Math.sin(t * 2) > 0.7 ? 0.2 : 0,
      'diamond',
      isLeft ? 0xef4444 : 0x06b6d4,
      false
    );
  }

  private createBentoCard(
    cx: number,
    cy: number,
    w: number,
    h: number,
    accent: number,
    title: string,
    titleColor: string,
    body: string
  ): void {
    this.add
      .rectangle(cx, cy, w, h, 0x0b162d, 0.9)
      .setStrokeStyle(1.5, accent, 0.72)
      .setDepth(8);
    this.add
      .text(cx - w / 2 + 12, cy - h / 2 + 16, title, {
        fontSize: '11.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: titleColor,
      })
      .setOrigin(0, 0.5)
      .setDepth(9);
    this.add
      .text(cx - w / 2 + 12, cy + 10, body, {
        fontSize: '10.5px',
        color: '#cbd5e1',
        wordWrap: { width: w - 24 },
        lineSpacing: 3,
      })
      .setOrigin(0, 0.5)
      .setDepth(9);
  }

  private refreshSelection(): void {
    const activeBiome = VOXEL_BIOMES.find((b) => b.id === VOXEL_CRAFT_SESSION.biomeId) ?? VOXEL_BIOMES[0];

    this.biomeCards.forEach((c) => {
      const selected = c.id === VOXEL_CRAFT_SESSION.biomeId;
      const b = VOXEL_BIOMES.find((x) => x.id === c.id)!;
      c.bg.setFillStyle(selected ? 0x102840 : 0x0b162d, selected ? 0.98 : 0.9);
      c.bg.setStrokeStyle(selected ? 3 : 1.5, selected ? 0xfde047 : b.accentColor, selected ? 1 : 0.65);
      c.container.setScale(selected ? 1.03 : 1.0);
    });

    this.modeCards.forEach((m) => {
      const selected = m.mode === VOXEL_CRAFT_SESSION.mode;
      m.bg.setFillStyle(selected ? 0x102840 : 0x0b162d, selected ? 0.98 : 0.9);
      m.bg.setStrokeStyle(selected ? 3 : 1.5, selected ? 0xfde047 : 0x475569, selected ? 1 : 0.75);
      m.container.setScale(selected ? 1.02 : 1.0);
    });

    const modeTag = VOXEL_CRAFT_SESSION.mode === 'survival' ? 'SUPERVIVENCIA' : 'CREATIVO';
    this.startBtnText.setText(`⛏️ JUGAR ${activeBiome.name.toUpperCase()} (${modeTag}) ▶`);
  }
}
