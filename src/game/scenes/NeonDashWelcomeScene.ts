import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SoundSystem } from '../systems/SoundSystem';
import { TutorialModeManager } from '../systems/TutorialModeManager';
import { DASH_LEVEL_THEMES, DashLevelTheme } from './neonDashData';

export class NeonDashWelcomeScene extends Phaser.Scene {
  private selectedLevel = 1;
  private animTime = 0;
  private previewGraphics!: Phaser.GameObjects.Graphics;
  private starfield: Array<{ x: number; y: number; r: number; speed: number; phase: number }> = [];
  private levelBoxes: Array<{
    meta: DashLevelTheme;
    bg: Phaser.GameObjects.Rectangle;
    container: Phaser.GameObjects.Container;
  }> = [];
  private startBtnText!: Phaser.GameObjects.Text;
  private startBtnBg!: Phaser.GameObjects.Rectangle;
  private filterText!: Phaser.GameObjects.Text;
  private contrastHandler?: () => void;

  constructor() {
    super({ key: 'NeonDashWelcomeScene' });
  }

  create(): void {
    const { width, height } = this.scale;
    this.selectedLevel = 1;
    this.animTime = 0;
    this.levelBoxes = [];

    this.starfield = Array.from({ length: 55 }, () => ({
      x: Math.random() * width,
      y: Math.random() * (height * 0.65),
      r: 0.9 + Math.random() * 1.6,
      speed: 14 + Math.random() * 24,
      phase: Math.random() * Math.PI * 2,
    }));

    const bg = this.add.graphics();
    bg.fillGradientStyle(0x130f3d, 0x0b1533, 0x050918, 0x020617, 1);
    bg.fillRect(0, 0, width, height);

    const mountains = this.add.graphics();
    mountains.fillStyle(0x0f172a, 0.85);
    mountains.beginPath();
    mountains.moveTo(0, height);
    const peaks = [
      [0, 500],
      [110, 415],
      [220, 468],
      [350, 388],
      [485, 455],
      [620, 376],
      [760, 448],
      [890, 392],
      [1010, 452],
      [1100, 420],
    ];
    peaks.forEach(([px, py]) => mountains.lineTo(px, py));
    mountains.lineTo(width, height);
    mountains.closePath();
    mountains.fill();

    const grid = this.add.graphics();
    grid.lineStyle(1, 0x38bdf8, 0.16);
    for (let x = 0; x <= width; x += 36) {
      grid.lineBetween(x, 0, x, height);
    }
    for (let y = 0; y <= height; y += 36) {
      grid.lineBetween(0, y, width, y);
    }

    this.previewGraphics = this.add.graphics().setDepth(2);

    // Header Title
    this.add.text(width / 2, 102, 'NEON DASH 90s', {
      fontSize: '36px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#38bdf8',
      stroke: '#0c4a6e',
      strokeThickness: 6,
    }).setOrigin(0.5).setDepth(5);

    this.add.text(
      width / 2,
      138,
      '8 BIOMAS ÚNICOS • CUBO, NAVE, UFO & WAVE • LÁSERES, CRISTALES Y DASH ORBS',
      {
        fontSize: '12px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#94a3b8',
      }
    ).setOrigin(0.5).setDepth(5);

    // 3 Compact Bento Cards
    const cardY = 208;
    const cardW = 330;
    const cardH = 104;

    this.createBentoCard(
      195,
      cardY,
      cardW,
      cardH,
      0x38bdf8,
      '🚀 4 VEHÍCULOS CLÁSICOS',
      '#38bdf8',
      '• Cubo: Salto Geometry Dash y giro 180°.\n• Nave & UFO: Vuelo gravitacional y saltos aéreos.\n• Wave: Trayectoria láser en zig-zag a 45°.'
    );

    this.createBentoCard(
      550,
      cardY,
      cardW,
      cardH,
      0xe879f9,
      '⚡ OBSTÁCULOS Y MECÁNICAS',
      '#e879f9',
      '• Muros Cristal (rómpelos con Dash), Láseres y Pinchos.\n• Bloques de Rebote, Sierras y Súper Orbes.\n• Portales de Gravedad, Chrono Slow y Turbo.'
    );

    this.createBentoCard(
      905,
      cardY,
      cardW,
      cardH,
      0x34d399,
      '🎮 CONTROLES & RUTAS ⭐',
      '#34d399',
      '• [ESPACIO] / [▲] / [W] / [CLIC] para saltar o volar.\n• Mantén en Cubo/Wave; toca en Orbes y UFO.\n• [P] o [ESC] para pausar y reiniciar rápido.'
    );

    // Level Selector Header
    this.add.text(width / 2, 280, 'SELECCIONA UNO DE LOS 8 NIVELES', {
      fontSize: '12.5px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#e2e8f0',
    }).setOrigin(0.5).setDepth(5);

    // 8 Interactive Level Cards (4 columns x 2 rows)
    const startX = 162;
    const stepX = 258;
    const rowY = [334, 412];
    const cardWidth = 242;
    const cardHeight = 68;

    DASH_LEVEL_THEMES.forEach((meta, idx) => {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      const cx = startX + col * stepX;
      const cy = rowY[row];

      const container = this.add.container(cx, cy).setDepth(6);
      const isSelected = meta.level === this.selectedLevel;

      const bgCard = this.add.rectangle(0, 0, cardWidth, cardHeight, 0x0f172a, 0.94);
      bgCard.setStrokeStyle(isSelected ? 2.5 : 1.5, meta.accentColor, isSelected ? 1 : 0.4);
      bgCard.setInteractive({ useHandCursor: true });

      const badge = this.add.text(-110, -20, `N${meta.level} • ${meta.difficulty}`, {
        fontSize: '9.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: meta.accentHex,
        backgroundColor: '#020617',
        padding: { x: 5, y: 1.5 },
      }).setOrigin(0, 0.5);

      const title = this.add.text(-110, 1, meta.shortName, {
        fontSize: '14px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      }).setOrigin(0, 0.5);

      const feat = this.add.text(-110, 20, meta.features, {
        fontSize: '9.5px',
        color: '#94a3b8',
      }).setOrigin(0, 0.5);

      container.add([bgCard, badge, title, feat]);
      this.levelBoxes.push({ meta, bg: bgCard, container });

      bgCard.on('pointerover', () => {
        container.setScale(1.03);
      });
      bgCard.on('pointerout', () => {
        container.setScale(meta.level === this.selectedLevel ? 1.03 : 1.0);
      });
      bgCard.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        this.selectLevel(meta.level);
      });
    });

    // Clinical Filter Status Pill + Contrast Settings Button
    const pillY = 478;
    const pillBg = this.add.rectangle(width / 2 - 68, pillY, 614, 30, 0x0c4a6e, 0.38).setDepth(5);
    pillBg.setStrokeStyle(1, 0x38bdf8, 0.4);

    this.filterText = this.add.text(width / 2 - 68, pillY, '', {
      fontSize: '11.5px',
      fontFamily: 'monospace',
      color: '#bae6fd',
    }).setOrigin(0.5).setDepth(6);
    this.refreshFilterText();

    const cfgBtn = this.add.rectangle(width / 2 + 322, pillY, 138, 30, 0x1e293b, 0.95)
      .setStrokeStyle(1.5, 0x38bdf8, 0.7)
      .setInteractive({ useHandCursor: true })
      .setDepth(5);
    this.add.text(width / 2 + 322, pillY, '⚙️ Contraste', {
      fontSize: '11.5px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#38bdf8',
    }).setOrigin(0.5).setDepth(6);

    cfgBtn.on('pointerover', () => cfgBtn.setFillStyle(0x334155));
    cfgBtn.on('pointerout', () => cfgBtn.setFillStyle(0x1e293b));
    cfgBtn.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      window.dispatchEvent(new CustomEvent('open-clinical-settings'));
    });

    this.contrastHandler = () => this.refreshFilterText();
    window.addEventListener('clinical-settings-updated', this.contrastHandler);
    this.events.once('shutdown', () => {
      if (this.contrastHandler) {
        window.removeEventListener('clinical-settings-updated', this.contrastHandler);
      }
    });

    // Primary Start Action Button + Tutorial Mode Toggle
    const btnY = 542;
    const playBtn = this.add.container(width / 2 - 148, btnY).setDepth(6);
    this.startBtnBg = this.add.rectangle(0, 0, 368, 48, 0x0284c7, 1);
    this.startBtnBg.setStrokeStyle(2, 0xffffff, 0.95);
    this.startBtnBg.setInteractive({ useHandCursor: true });

    this.startBtnText = this.add.text(0, 0, 'INICIAR NIVEL 1: STEREO CYBER ▶', {
      fontSize: '14px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#ffffff',
    }).setOrigin(0.5);
    playBtn.add([this.startBtnBg, this.startBtnText]);

    this.startBtnBg.on('pointerover', () => playBtn.setScale(1.04));
    this.startBtnBg.on('pointerout', () => playBtn.setScale(1.0));
    this.startBtnBg.on('pointerdown', () => {
      SoundSystem.getInstance().playDashPortal();
      TutorialModeManager.startGameOrTutorial(this, {
        gameId: 'neon_dash',
        targetScene: 'NeonDashScene',
        targetData: { startLevel: this.selectedLevel },
        backScene: 'NeonDashWelcomeScene',
      });
    });

    TutorialModeManager.createMenuToggle(this, {
      x: width / 2 + 198,
      y: btnY,
      gameId: 'neon_dash',
      width: 280,
      height: 44,
    });

    // Return to Hub Button
    const hubBtn = this.add.text(width / 2, 608, '◀ Volver al Menú Principal', {
      fontSize: '13px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#94a3b8',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(6);

    hubBtn.on('pointerover', () => hubBtn.setColor('#f8fafc'));
    hubBtn.on('pointerout', () => hubBtn.setColor('#94a3b8'));
    hubBtn.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.scene.start('WelcomeScene');
    });

    this.selectLevel(1);
  }

  private createBentoCard(
    x: number,
    y: number,
    w: number,
    h: number,
    strokeColor: number,
    titleText: string,
    titleColor: string,
    descText: string
  ): void {
    const c = this.add.container(x, y).setDepth(5);
    const cardBg = this.add.rectangle(0, 0, w, h, 0x0f172a, 0.9);
    cardBg.setStrokeStyle(1.5, strokeColor, 0.45);
    const headerBar = this.add.rectangle(0, -h / 2 + 2, w - 4, 3, strokeColor, 0.85);
    const title = this.add.text(0, -32, titleText, {
      fontSize: '12px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: titleColor,
    }).setOrigin(0.5);
    const desc = this.add.text(0, 12, descText, {
      fontSize: '10.5px',
      color: '#cbd5e1',
      align: 'left',
      wordWrap: { width: w - 26 },
      lineSpacing: 3.5,
    }).setOrigin(0.5);
    c.add([cardBg, headerBar, title, desc]);
  }

  private selectLevel(levelNum: number): void {
    this.selectedLevel = levelNum;
    const chosen = DASH_LEVEL_THEMES.find((c) => c.level === levelNum) ?? DASH_LEVEL_THEMES[0];

    this.levelBoxes.forEach((box) => {
      const active = box.meta.level === levelNum;
      box.bg.setStrokeStyle(active ? 2.8 : 1.5, box.meta.accentColor, active ? 1 : 0.35);
      box.bg.setFillStyle(active ? 0x172554 : 0x0f172a, active ? 0.98 : 0.88);
      box.container.setScale(active ? 1.03 : 1.0);
    });

    this.startBtnBg.setFillStyle(chosen.accentColor, 0.92);
    this.startBtnText.setText(`INICIAR NIVEL ${chosen.level}: ${chosen.shortName.toUpperCase()} ▶`);
  }

  private refreshFilterText(): void {
    const isLeft = GameConfig.clinical.amblyopicEye === 'LEFT';
    this.filterText.setText(
      `FILTROS: Ojo Ambliope (${isLeft ? 'IZQ - Rojo' : 'DER - Cian'}) 100% | Ojo Sano ${GameConfig.clinical.fellowEyeContrast}%`
    );
  }

  override update(_time: number, delta: number): void {
    const dt = delta / 1000;
    this.animTime += dt;
    const g = this.previewGraphics;
    g.clear();

    const { width } = this.scale;
    const isLeft = GameConfig.clinical.amblyopicEye === 'LEFT';
    const playerColor = isLeft ? 0xf43f5e : 0x06b6d4;
    const accentColor = isLeft ? 0xfda4af : 0x67e8f9;

    this.starfield.forEach((s) => {
      s.x -= s.speed * dt;
      if (s.x < -5) s.x = width + 5;
      const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(this.animTime * 2.4 + s.phase));
      g.fillStyle(0xe2e8f0, alpha);
      g.fillCircle(s.x, s.y, s.r);
    });

    // Left Showcase: Beveled Cube & Gravity Orb
    const leftDemoY = 58;
    const jumpPhase = (this.animTime * 1.5) % 1;
    const jumpArc = Math.sin(jumpPhase * Math.PI);
    const cubeY = leftDemoY - jumpArc * 24;

    g.lineStyle(2, 0x38bdf8, 0.7);
    g.lineBetween(70, leftDemoY + 16, 265, leftDemoY + 16);

    [168, 198].forEach((sx) => {
      g.fillStyle(0xef4444, 0.95);
      g.fillTriangle(sx, leftDemoY + 16, sx + 12, leftDemoY - 10, sx + 24, leftDemoY + 16);
      g.lineStyle(1.5, 0xfda4af, 0.95);
      g.strokeTriangle(sx, leftDemoY + 16, sx + 12, leftDemoY - 10, sx + 24, leftDemoY + 16);
    });

    // Gravity Orb preview
    g.lineStyle(2, 0x818cf8, 0.95);
    g.strokeCircle(244, leftDemoY - 4, 10 + Math.sin(this.animTime * 5) * 1.5);
    g.fillStyle(0x38bdf8, 1);
    g.fillCircle(244, leftDemoY - 4, 4.5);

    g.save();
    g.translateCanvas(115, cubeY);
    g.rotateCanvas(jumpArc * Math.PI);
    g.fillStyle(0x090d16, 1);
    g.fillRoundedRect(-15, -15, 30, 30, 5);
    g.fillStyle(playerColor, 1);
    g.fillRoundedRect(-13, -13, 26, 26, 4);
    g.lineStyle(1.8, accentColor, 0.95);
    g.strokeRoundedRect(-13, -13, 26, 26, 4);
    g.fillStyle(0x090d16, 1);
    g.fillRoundedRect(-8, -8, 16, 9, 2.5);
    g.fillStyle(0xfef08a, 1);
    g.fillCircle(-3.5, -3.5, 2);
    g.fillCircle(4, -3.5, 2);
    g.restore();

    // Right Showcase: UFO Saucer + Wave Dart
    const ufoX = 885;
    const ufoY = 52 + Math.sin(this.animTime * 3.4) * 8;
    g.lineStyle(2, 0xe879f9, 0.7);
    g.lineBetween(825, 76, 1025, 76);

    // UFO Saucer
    g.fillStyle(0x7dd3fc, 0.9);
    g.fillCircle(ufoX, ufoY - 4, 9);
    g.fillStyle(0x090d16, 1);
    g.fillEllipse(ufoX, ufoY + 2, 32, 13);
    g.fillStyle(playerColor, 1);
    g.fillEllipse(ufoX, ufoY + 1, 28, 10);
    g.lineStyle(1.8, accentColor, 0.95);
    g.strokeEllipse(ufoX, ufoY + 1, 28, 10);

    // Wave Dart + Zig-Zag trail
    const waveX = 975;
    const waveY = 52 + Math.cos(this.animTime * 4) * 10;
    g.lineStyle(2.5, 0x4ade80, 0.85);
    g.lineBetween(waveX - 24, 62, waveX - 12, 42);
    g.lineBetween(waveX - 12, 42, waveX, waveY);
    g.fillStyle(0x4ade80, 1);
    g.fillTriangle(waveX - 8, waveY - 7, waveX + 10, waveY, waveX - 8, waveY + 7);
  }
}
