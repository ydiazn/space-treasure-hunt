import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SoundSystem } from '../systems/SoundSystem';
import { TutorialModeManager } from '../systems/TutorialModeManager';
import {
  PARKOUR_COURSES,
  PARKOUR_RECORDS,
  PARKOUR_SESSION,
  ParkourCourseDef,
  ParkourMedal,
  formatParkourTime,
} from './parkourData';
import {
  drawCyberParkourRunner,
  drawParkourBackdrop,
  drawParkourGem,
  drawParkourRooftop,
} from './parkourRenderer';

export class ParkourWelcomeScene extends Phaser.Scene {
  private animTime = 0;
  private skylineGraphics!: Phaser.GameObjects.Graphics;
  private runnerGraphics!: Phaser.GameObjects.Graphics;
  private courseCards: Array<{
    course: ParkourCourseDef;
    bg: Phaser.GameObjects.Rectangle;
    container: Phaser.GameObjects.Container;
  }> = [];
  private startBtnBg!: Phaser.GameObjects.Rectangle;
  private startBtnText!: Phaser.GameObjects.Text;
  private contrastBadge!: Phaser.GameObjects.Text;
  private contrastHandler?: () => void;
  private previewScarf: { x: number; y: number }[] = Array.from({ length: 6 }, () => ({
    x: 0,
    y: 0,
  }));

  constructor() {
    super({ key: 'ParkourWelcomeScene' });
  }

  create(): void {
    const { width, height } = this.scale;
    this.animTime = 0;
    this.courseCards = [];

    this.skylineGraphics = this.add.graphics().setDepth(1);
    this.runnerGraphics = this.add.graphics().setDepth(2);
    this.drawSkylineBackdrop();

    // Top-Left Tutorial Mode Toggle & Top-Right Clinical Channel Info
    TutorialModeManager.createMenuToggle(this, {
      x: 160,
      y: 22,
      gameId: 'neon_parkour',
      width: 274,
      height: 30,
    });

    const ambEye = GameConfig.clinical.amblyopicEye === 'LEFT' ? 'OJO IZQ' : 'OJO DER';
    this.contrastBadge = this.add
      .text(
        width - 22,
        20,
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
      .setDepth(10);

    // Header
    this.add
      .text(width / 2, 56, 'NEON PARKOUR: ROOFTOP RUSH', {
        fontSize: '34px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#38bdf8',
        stroke: '#082f49',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(6);

    this.add
      .text(
        width / 2,
        92,
        'CARRERA URBANA • WALL-JUMP • DESLIZAMIENTO BAJO LÁSERES • DASH AÉREO • CONTRA-RELOJ',
        {
          fontSize: '11.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#cbd5e1',
        }
      )
      .setOrigin(0.5)
      .setDepth(6);

    // 3 Info Cards
    const cardY = 166;
    const cardW = 330;
    const cardH = 98;

    this.createBentoCard(
      195,
      cardY,
      cardW,
      cardH,
      0x38bdf8,
      '🏃 MOVIMIENTOS PARKOUR',
      '#38bdf8',
      '• Salto + Doble Salto acrobático con voltereta.\n• Wall-Slide y Wall-Jump rebotando entre muros.\n• Deslizamiento veloz bajo ductos y láseres.'
    );
    this.createBentoCard(
      550,
      cardY,
      cardW,
      cardH,
      0xa855f7,
      '⚡ RUTAS Y FLOW x3.0',
      '#c084fc',
      '• Trampolines, Franjas Turbo y Anillos de Dash.\n• Recolecta Gemas y encadena trucos sin caer.\n• Checkpoints automáticos y medallas Oro/Plata.'
    );
    this.createBentoCard(
      905,
      cardY,
      cardW,
      cardH,
      0x34d399,
      '🎮 CONTROLES RÁPIDOS',
      '#34d399',
      '• [A/D] o [◄/►]: Correr y escalar paredes.\n• [W/▲/ESPACIO]: Saltar / Doble Salto / Wall-Kick.\n• [S/▼]: Deslizar • [SHIFT/E]: Dash • [R]: Respawn.'
    );

    // Course Selector Title
    this.add
      .text(width / 2, 236, 'SELECCIONA UN CIRCUITO DE PARKOUR', {
        fontSize: '12.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      })
      .setOrigin(0.5)
      .setDepth(6);

    // 4 Course Cards (2x2 Grid)
    const colX = [302, 798];
    const rowY = [312, 424];
    const courseW = 472;
    const courseH = 96;

    PARKOUR_COURSES.forEach((course, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = colX[col];
      const cy = rowY[row];
      const rec = PARKOUR_RECORDS[course.id];
      const isSelected = PARKOUR_SESSION.courseId === course.id;

      const container = this.add.container(cx, cy).setDepth(8);
      const cardBg = this.add
        .rectangle(0, 0, courseW, courseH, 0x0b152b, 0.94)
        .setStrokeStyle(isSelected ? 2.5 : 1.5, course.accentColor, isSelected ? 1 : 0.45)
        .setInteractive({ useHandCursor: true });

      const header = this.add
        .text(-220, -30, `${course.name}  •  ${course.difficulty.toUpperCase()}`, {
          fontSize: '13px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: course.accentHex,
        })
        .setOrigin(0, 0.5);

      const medalText = this.getMedalBadge(rec.medal);
      const bestStr =
        rec.bestTimeMs !== null
          ? `${medalText} ${formatParkourTime(rec.bestTimeMs)}`
          : `ORO ≤ ${formatParkourTime(course.goldTimeMs)}`;
      const recordTag = this.add
        .text(220, -30, bestStr, {
          fontSize: '11px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: rec.bestTimeMs !== null ? '#fde047' : '#94a3b8',
        })
        .setOrigin(1, 0.5);

      const desc = this.add
        .text(-220, 0, course.description, {
          fontSize: '10.5px',
          color: '#cbd5e1',
          wordWrap: { width: 440 },
        })
        .setOrigin(0, 0.5);

      const totalGems = course.rings.filter((r) => r.kind === 'gem').length;
      const statsLine = this.add
        .text(
          -220,
          31,
          `💎 Mejor: ${rec.bestGems}/${totalGems}   •   Meta Oro: ${formatParkourTime(course.goldTimeMs)}   •   Completado: ${rec.completions}x`,
          {
            fontSize: '10px',
            fontFamily: 'monospace',
            color: '#94a3b8',
          }
        )
        .setOrigin(0, 0.5);

      container.add([cardBg, header, recordTag, desc, statsLine]);
      this.courseCards.push({ course, bg: cardBg, container });

      cardBg.on('pointerover', () => {
        if (PARKOUR_SESSION.courseId !== course.id) {
          cardBg.setFillStyle(0x132242, 0.96);
        }
      });
      cardBg.on('pointerout', () => {
        cardBg.setFillStyle(0x0b152b, 0.94);
      });
      cardBg.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        PARKOUR_SESSION.courseId = course.id;
        this.refreshCourseSelection();
      });
    });

    // Primary Start Button
    this.startBtnBg = this.add
      .rectangle(width / 2, 532, 340, 50, 0x0284c7)
      .setStrokeStyle(2.5, 0x38bdf8)
      .setInteractive({ useHandCursor: true })
      .setDepth(9);

    this.startBtnText = this.add
      .text(width / 2, 532, '¡CORRER AHORA! ▶', {
        fontSize: '17px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(10);

    this.startBtnBg.on('pointerover', () => this.startBtnBg.setFillStyle(0x0ea5e9));
    this.startBtnBg.on('pointerout', () => this.startBtnBg.setFillStyle(0x0284c7));
    this.startBtnBg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      TutorialModeManager.startGameOrTutorial(this, {
        gameId: 'neon_parkour',
        targetScene: 'ParkourScene',
        backScene: 'ParkourWelcomeScene',
      });
    });

    // Back Button
    const backBg = this.add
      .rectangle(width / 2, 598, 224, 36, 0x1e293b, 0.94)
      .setStrokeStyle(1.5, 0x475569)
      .setInteractive({ useHandCursor: true })
      .setDepth(9);
    this.add
      .text(width / 2, 598, '← VOLVER AL MENÚ', {
        fontSize: '12px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#e2e8f0',
      })
      .setOrigin(0.5)
      .setDepth(10);
    backBg.on('pointerover', () => backBg.setFillStyle(0x334155, 0.96));
    backBg.on('pointerout', () => backBg.setFillStyle(0x1e293b, 0.94));
    backBg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.scene.start('WelcomeScene');
    });

    this.refreshCourseSelection();

    this.contrastHandler = () => {
      if (this.scene.isActive()) {
        const eye = GameConfig.clinical.amblyopicEye === 'LEFT' ? 'OJO IZQ' : 'OJO DER';
        this.contrastBadge.setText(
          `👁 ${eye} 100%  •  SANO ${GameConfig.clinical.fellowEyeContrast}%`
        );
        this.drawSkylineBackdrop();
      }
    };
    window.addEventListener('clinical-settings-changed', this.contrastHandler);
    this.events.once('shutdown', () => {
      if (this.contrastHandler) {
        window.removeEventListener('clinical-settings-changed', this.contrastHandler);
      }
    });
  }

  private getMedalBadge(medal: ParkourMedal): string {
    if (medal === 'GOLD') return '🥇 ORO';
    if (medal === 'SILVER') return '🥈 PLATA';
    if (medal === 'BRONZE') return '🥉 BRONCE';
    return '';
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
      .rectangle(cx, cy, w, h, 0x0b152b, 0.88)
      .setStrokeStyle(1.5, accent, 0.72)
      .setDepth(5);
    this.add
      .text(cx - w / 2 + 14, cy - h / 2 + 15, title, {
        fontSize: '12px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: titleColor,
      })
      .setOrigin(0, 0.5)
      .setDepth(6);
    this.add
      .text(cx - w / 2 + 14, cy + 8, body, {
        fontSize: '10.5px',
        color: '#cbd5e1',
        lineSpacing: 5,
      })
      .setOrigin(0, 0.5)
      .setDepth(6);
  }

  private refreshCourseSelection(): void {
    const selected =
      PARKOUR_COURSES.find((c) => c.id === PARKOUR_SESSION.courseId) ?? PARKOUR_COURSES[0];

    this.courseCards.forEach(({ course, bg, container }) => {
      const active = course.id === selected.id;
      bg.setStrokeStyle(active ? 2.8 : 1.5, course.accentColor, active ? 1 : 0.42);
      container.setScale(active ? 1.02 : 1.0);
    });

    this.startBtnText.setText(`CORRER ${selected.shortName.toUpperCase()} ▶`);
    this.startBtnBg.setStrokeStyle(2.5, selected.accentColor);
    this.drawSkylineBackdrop();
  }

  private drawSkylineBackdrop(): void {
    const g = this.skylineGraphics;
    g.clear();
    const { width, height } = this.scale;
    const selected =
      PARKOUR_COURSES.find((c) => c.id === PARKOUR_SESSION.courseId) ?? PARKOUR_COURSES[0];
    const fellowAlpha = Math.max(0.28, (GameConfig.clinical.fellowEyeContrast / 100) * 0.85);

    drawParkourBackdrop(g, width, height, this.animTime * 42, this.animTime, selected, fellowAlpha);

    // Subtle foreground rooftop ledge across bottom
    drawParkourRooftop(
      g,
      { currX: 0, currY: height - 28, x: 0, y: height - 28, w: width, h: 32, kind: 'roof' },
      this.animTime,
      selected.accentColor,
      fellowAlpha
    );
  }

  update(_time: number, delta: number): void {
    this.animTime += delta * 0.001;
    this.drawSkylineBackdrop();

    const g = this.runnerGraphics;
    g.clear();

    const { width, height } = this.scale;
    const selected =
      PARKOUR_COURSES.find((c) => c.id === PARKOUR_SESSION.courseId) ?? PARKOUR_COURSES[0];
    const ambIsLeft = GameConfig.clinical.amblyopicEye === 'LEFT';
    const runnerColor = ambIsLeft ? 0x38bdf8 : 0xfb923c;
    const scarfColor = ambIsLeft ? 0xfbbf24 : 0x38bdf8;

    // Animated cyber-ninja sprinting across the rooftop foreground
    const rx = ((this.animTime * 210) % (width + 120)) - 60;
    const hop = Math.abs(Math.sin(this.animTime * 5.2)) > 0.92 ? 18 : 0;
    const ry = height - 28 - hop;

    this.previewScarf.forEach((node, idx) => {
      node.x = rx - idx * 8;
      node.y = ry - 38 + Math.sin(this.animTime * 10 + idx * 0.7) * 2.5;
    });

    drawParkourGem(g, width - 92, height - 66, this.animTime, 0x38bdf8);

    drawCyberParkourRunner(g, {
      x: rx,
      y: ry,
      vx: 330,
      facing: 1,
      grounded: hop === 0,
      isCrouching: false,
      wallSliding: 0,
      spinAngle: 0,
      runPhase: this.animTime * 16,
      scarf: this.previewScarf,
      runnerColor,
      scarfColor,
      alpha: 0.95,
      dashActive: false,
      turboActive: true,
      worldTime: this.animTime,
    });
  }
}
