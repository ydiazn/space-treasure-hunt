import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SoundSystem } from '../systems/SoundSystem';
import { TutorialModeManager } from '../systems/TutorialModeManager';
import {
  BUBBLE_COLOR_ORDER,
  BUBBLE_COLORS,
  BUBBLE_LEVELS,
  BUBBLE_SHOOTER_SESSION,
  BubbleGameMode,
  BubbleLevelDef,
  loadBubbleShooterRecord,
} from './bubbleShooterData';

interface FloatingBackdropOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  colorIdx: number;
  phase: number;
}

export class BubbleShooterWelcomeScene extends Phaser.Scene {
  private animTime = 0;
  private bgGraphics!: Phaser.GameObjects.Graphics;
  private orbGraphics!: Phaser.GameObjects.Graphics;
  private bgOrbs: FloatingBackdropOrb[] = [];

  private levelCards: Array<{
    level: BubbleLevelDef;
    bg: Phaser.GameObjects.Rectangle;
    container: Phaser.GameObjects.Container;
  }> = [];
  private modeCards: Array<{
    mode: BubbleGameMode;
    bg: Phaser.GameObjects.Rectangle;
    container: Phaser.GameObjects.Container;
  }> = [];

  private startBtnBg!: Phaser.GameObjects.Rectangle;
  private startBtnText!: Phaser.GameObjects.Text;
  private contrastBadge!: Phaser.GameObjects.Text;
  private contrastHandler?: () => void;

  constructor() {
    super({ key: 'BubbleShooterWelcomeScene' });
  }

  create(): void {
    const { width, height } = this.scale;
    this.animTime = 0;
    this.levelCards = [];
    this.modeCards = [];

    this.bgGraphics = this.add.graphics().setDepth(1);
    this.orbGraphics = this.add.graphics().setDepth(2);

    this.bgOrbs = Array.from({ length: 22 }, (_, i) => ({
      x: Phaser.Math.Between(60, width - 60),
      y: Phaser.Math.Between(60, height - 60),
      vx: Phaser.Math.FloatBetween(-26, 26) || 16,
      vy: Phaser.Math.FloatBetween(-22, 22) || -14,
      r: Phaser.Math.Between(16, 30),
      colorIdx: i % BUBBLE_COLOR_ORDER.length,
      phase: i * 0.7,
    }));

    // Subtle dark scrim for card crispness
    this.add
      .rectangle(width / 2, height / 2, width, height, 0x030714, 0.52)
      .setDepth(3);

    // Top-left Tutorial Mode toggle
    TutorialModeManager.createMenuToggle(this, {
      x: 160,
      y: 24,
      gameId: 'bubble_shooter',
      width: 274,
      height: 30,
      depth: 20,
    });

    // Top-right Clinical Eye Channel Indicator
    const ambEye = GameConfig.clinical.amblyopicEye === 'LEFT' ? 'OJO IZQ' : 'OJO DER';
    this.contrastBadge = this.add
      .text(
        width - 22,
        24,
        `👁 ${ambEye} 100%  •  SANO ${GameConfig.clinical.fellowEyeContrast}%`,
        {
          fontSize: '11px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#34d399',
          backgroundColor: '#050b18',
          padding: { x: 10, y: 5 },
        }
      )
      .setOrigin(1, 0.5)
      .setDepth(20);

    // Title
    this.add
      .text(width / 2, 54, 'PRISM POP: BUBBLE SHOOTER', {
        fontSize: '30px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f472b6',
        stroke: '#3b0764',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(10);

    this.add
      .text(
        width / 2,
        82,
        '5 SECTORES DE PUZZLE HEXAGONAL  •  REBOTES DE PRECISIÓN  •  AVALANCHAS & PODERES',
        {
          fontSize: '11px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#e2e8f0',
        }
      )
      .setOrigin(0.5)
      .setDepth(10);

    // 3 Compact Info Cards
    this.createBentoCard(
      195,
      142,
      330,
      90,
      0x38bdf8,
      '🎯 DISPARO Y REBOTES',
      '#38bdf8',
      '• Apunta con el ratón o [A/D] con guía láser.\n• Usa rebotes laterales para alcanzar huecos.\n• [Q] o Clic Derecho intercambia color.'
    );
    this.createBentoCard(
      550,
      142,
      330,
      90,
      0xf472b6,
      '🌈 PODERES Y AVALANCHAS',
      '#f472b6',
      '• Corta la base superior para tirar cascadas.\n• Carga combos para desbloquear [1] Arcoíris\n  y [2] Bomba expansiva de área.'
    );
    this.createBentoCard(
      905,
      142,
      330,
      90,
      0x34d399,
      '🕶️ TERAPIA DICÓPTICA',
      '#34d399',
      '• Orbes activos y guía al 100% de luminancia.\n• Rejilla hexagonal y rieles al contraste sano.\n• Entrena sacádicos, vergencia y puntería.'
    );

    // Records Strip
    const rec = loadBubbleShooterRecord();
    this.add
      .rectangle(width / 2, 206, 780, 26, 0x091326, 0.92)
      .setStrokeStyle(1.4, 0xf472b6, 0.55)
      .setDepth(9);

    this.add
      .text(
        width / 2,
        206,
        `🏆 RÉCORD: ${rec.bestScore.toLocaleString()} PTS   •   SECTORES SUPERADOS: ${rec.completedLevels.length}/5   •   BURBUJAS EXPLOTADAS: ${rec.totalPopped.toLocaleString()}`,
        {
          fontSize: '11px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#fde047',
        }
      )
      .setOrigin(0.5)
      .setDepth(10);

    // 5 Level Cards Row
    this.add
      .text(width / 2, 236, '1. ELIGE EL SECTOR INICIAL', {
        fontSize: '11.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      })
      .setOrigin(0.5)
      .setDepth(10);

    const lvlW = 196;
    const lvlH = 98;
    const lvlGap = 12;
    const lvlStartX = width / 2 - ((lvlW * 5 + lvlGap * 4) / 2) + lvlW / 2;
    const lvlY = 298;

    BUBBLE_LEVELS.forEach((level, idx) => {
      const cx = lvlStartX + idx * (lvlW + lvlGap);
      const isDone = rec.completedLevels.includes(level.index);

      const container = this.add.container(cx, lvlY).setDepth(10);
      const bg = this.add
        .rectangle(0, 0, lvlW, lvlH, 0x0b152b, 0.95)
        .setStrokeStyle(1.6, level.accentColor, 0.5)
        .setInteractive({ useHandCursor: true });

      const title = this.add
        .text(0, -28, `${level.shortName}${isDone ? ' ✓' : ''}`, {
          fontSize: '13px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: level.accentHex,
        })
        .setOrigin(0.5);

      const sub = this.add
        .text(0, -4, level.subtitle, {
          fontSize: '10px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#e2e8f0',
          wordWrap: { width: lvlW - 18 },
          align: 'center',
        })
        .setOrigin(0.5);

      const detail = this.add
        .text(0, 24, `Descenso: cada ${level.shotsPerDrop} fallos`, {
          fontSize: '9.5px',
          color: '#94a3b8',
        })
        .setOrigin(0.5);

      container.add([bg, title, sub, detail]);
      this.levelCards.push({ level, bg, container });

      bg.on('pointerover', () => {
        if (BUBBLE_SHOOTER_SESSION.levelIndex !== level.index) {
          bg.setFillStyle(0x132242, 0.97);
        }
      });
      bg.on('pointerout', () => bg.setFillStyle(0x0b152b, 0.95));
      bg.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        BUBBLE_SHOOTER_SESSION.levelIndex = level.index;
        this.refreshSelection();
      });
    });

    // Mode Selection Row
    this.add
      .text(width / 2, 368, '2. ELIGE EL MODO DE JUEGO', {
        fontSize: '11.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      })
      .setOrigin(0.5)
      .setDepth(10);

    const modes: Array<{
      mode: BubbleGameMode;
      title: string;
      desc: string;
      accent: number;
      hex: string;
    }> = [
      {
        mode: 'campaign',
        title: '🏆 MODO CAMPAÑA (5 SECTORES)',
        desc: 'Despeja todo el mosaico hexagonal del sector para desbloquear el siguiente nivel.',
        accent: 0x38bdf8,
        hex: '#38bdf8',
      },
      {
        mode: 'endless',
        title: '♾️ MODO ARCADE INFINITO',
        desc: 'Nuevas filas descienden periódicamente sin fin. ¡Sobrevive y bate tu récord!',
        accent: 0xf472b6,
        hex: '#f472b6',
      },
    ];

    modes.forEach((m, idx) => {
      const cx = width / 2 + (idx === 0 ? -210 : 210);
      const cy = 430;
      const container = this.add.container(cx, cy).setDepth(10);
      const bg = this.add
        .rectangle(0, 0, 390, 92, 0x0b152b, 0.95)
        .setStrokeStyle(1.6, m.accent, 0.5)
        .setInteractive({ useHandCursor: true });

      const t = this.add
        .text(0, -24, m.title, {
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
          wordWrap: { width: 356 },
          lineSpacing: 3,
        })
        .setOrigin(0.5);

      container.add([bg, t, d]);
      this.modeCards.push({ mode: m.mode, bg, container });

      bg.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        BUBBLE_SHOOTER_SESSION.mode = m.mode;
        this.refreshSelection();
      });
    });

    // Primary Start Button
    this.startBtnBg = this.add
      .rectangle(width / 2, 530, 420, 48, 0xdb2777)
      .setStrokeStyle(2.5, 0xf9a8d4)
      .setInteractive({ useHandCursor: true })
      .setDepth(11);

    this.startBtnText = this.add
      .text(width / 2, 530, '¡LANZAR BURBUJAS! ▶', {
        fontSize: '15px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(12);

    this.startBtnBg.on('pointerover', () => this.startBtnBg.setFillStyle(0xec4899));
    this.startBtnBg.on('pointerout', () => this.startBtnBg.setFillStyle(0xdb2777));
    this.startBtnBg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      TutorialModeManager.startGameOrTutorial(this, {
        gameId: 'bubble_shooter',
        targetScene: 'BubbleShooterScene',
        backScene: 'BubbleShooterWelcomeScene',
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
    backBg.on('pointerover', () => backBg.setFillStyle(0x334155, 0.96));
    backBg.on('pointerout', () => backBg.setFillStyle(0x1e293b, 0.94));
    backBg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.scene.start('WelcomeScene');
    });

    this.refreshSelection();

    this.contrastHandler = () => {
      if (this.scene.isActive()) {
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
      .rectangle(cx, cy, w, h, 0x0b152b, 0.9)
      .setStrokeStyle(1.5, accent, 0.78)
      .setDepth(8);
    this.add
      .text(cx - w / 2 + 12, cy - h / 2 + 15, title, {
        fontSize: '11.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: titleColor,
      })
      .setOrigin(0, 0.5)
      .setDepth(9);
    this.add
      .text(cx - w / 2 + 12, cy + 10, body, {
        fontSize: '10px',
        color: '#cbd5e1',
        lineSpacing: 3.5,
      })
      .setOrigin(0, 0.5)
      .setDepth(9);
  }

  private refreshSelection(): void {
    const selectedLevel =
      BUBBLE_LEVELS.find((l) => l.index === BUBBLE_SHOOTER_SESSION.levelIndex) ?? BUBBLE_LEVELS[0];

    this.levelCards.forEach(({ level, bg, container }) => {
      const active = level.index === selectedLevel.index;
      bg.setStrokeStyle(active ? 2.6 : 1.4, level.accentColor, active ? 1 : 0.36);
      container.setScale(active ? 1.03 : 1.0);
    });

    this.modeCards.forEach(({ mode, bg, container }) => {
      const active = mode === BUBBLE_SHOOTER_SESSION.mode;
      const color = mode === 'campaign' ? 0x38bdf8 : 0xf472b6;
      bg.setStrokeStyle(active ? 2.6 : 1.4, color, active ? 1 : 0.36);
      container.setScale(active ? 1.02 : 1.0);
    });

    const modeTag = BUBBLE_SHOOTER_SESSION.mode === 'campaign' ? 'CAMPAÑA' : 'INFINITO';
    this.startBtnText.setText(`JUGAR ${selectedLevel.shortName} • ${modeTag} ▶`);
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta * 0.001);
    this.animTime += dt;
    const { width, height } = this.scale;
    const fellowAlpha = Math.max(0.28, (GameConfig.clinical.fellowEyeContrast / 100) * 0.85);
    const level =
      BUBBLE_LEVELS.find((l) => l.index === BUBBLE_SHOOTER_SESSION.levelIndex) ?? BUBBLE_LEVELS[0];

    this.bgGraphics.clear();
    this.bgGraphics.fillStyle(level.bgTint, 1);
    this.bgGraphics.fillRect(0, 0, width, height);

    // Subtle hexagonal background rings calibrated to fellow-eye contrast
    this.bgGraphics.lineStyle(1.4, level.accentColor, fellowAlpha * 0.22);
    for (let i = 1; i <= 4; i++) {
      this.bgGraphics.strokeCircle(width / 2, height / 2, i * 145);
    }

    this.orbGraphics.clear();
    for (const orb of this.bgOrbs) {
      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;
      if (orb.x < orb.r + 12 || orb.x > width - orb.r - 12) orb.vx *= -1;
      if (orb.y < orb.r + 12 || orb.y > height - orb.r - 12) orb.vy *= -1;

      const cDef = BUBBLE_COLORS[BUBBLE_COLOR_ORDER[orb.colorIdx]];
      const bob = Math.sin(this.animTime * 2 + orb.phase) * 2;
      this.orbGraphics.fillStyle(cDef.fill, 0.72);
      this.orbGraphics.fillCircle(orb.x, orb.y + bob, orb.r);
      this.orbGraphics.lineStyle(2, cDef.highlight, 0.85);
      this.orbGraphics.strokeCircle(orb.x, orb.y + bob, orb.r);
      this.orbGraphics.fillStyle(0xffffff, 0.45);
      this.orbGraphics.fillCircle(orb.x - orb.r * 0.32, orb.y + bob - orb.r * 0.32, orb.r * 0.24);
    }
  }
}
