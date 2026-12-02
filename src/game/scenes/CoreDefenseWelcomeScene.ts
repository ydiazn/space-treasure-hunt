import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SoundSystem } from '../systems/SoundSystem';
import { TutorialModeManager } from '../systems/TutorialModeManager';
import {
  ARENA_CX,
  ARENA_CY,
  CORE_DEFENSE_SESSION,
  CORE_DIFFICULTIES,
  CORE_LEVELS,
  CoreDifficultyDef,
  CoreLevelDef,
  loadCoreDefenseRecord,
  sampleLevelTrack,
} from './coreDefenseData';
import {
  drawCentralCore,
  drawCoreArenaBackdrop,
  drawCyberDroneEnemy,
} from './coreDefenseRenderer';

export class CoreDefenseWelcomeScene extends Phaser.Scene {
  private animTime = 0;
  private bgGraphics!: Phaser.GameObjects.Graphics;
  private previewGraphics!: Phaser.GameObjects.Graphics;
  private levelCards: Array<{
    level: CoreLevelDef;
    bg: Phaser.GameObjects.Rectangle;
    container: Phaser.GameObjects.Container;
  }> = [];
  private diffCards: Array<{
    diff: CoreDifficultyDef;
    bg: Phaser.GameObjects.Rectangle;
    container: Phaser.GameObjects.Container;
  }> = [];
  private startBtnBg!: Phaser.GameObjects.Rectangle;
  private startBtnText!: Phaser.GameObjects.Text;
  private contrastBadge!: Phaser.GameObjects.Text;
  private contrastHandler?: () => void;

  constructor() {
    super({ key: 'CoreDefenseWelcomeScene' });
  }

  create(): void {
    const { width, height } = this.scale;
    this.animTime = 0;
    this.levelCards = [];
    this.diffCards = [];

    this.bgGraphics = this.add.graphics().setDepth(1);
    this.previewGraphics = this.add.graphics().setDepth(2);

    // Subtle dark scrim so menu cards remain razor-sharp over live orbital preview
    this.add
      .rectangle(width / 2, height / 2, width, height, 0x040714, 0.56)
      .setDepth(3);

    // Top-left Tutorial Mode toggle
    TutorialModeManager.createMenuToggle(this, {
      x: 160,
      y: 24,
      gameId: 'core_defense',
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

    // Title & Subtitle
    this.add
      .text(width / 2, 54, 'CORE DEFENSE: NEON BASTION', {
        fontSize: '30px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#22d3ee',
        stroke: '#082f49',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(10);

    this.add
      .text(
        width / 2,
        82,
        '5 NIVELES ORBITALES  •  4 MODOS DE DIFICULTAD  •  5 TORRETAS  •  PODERES [Q/W/E]',
        {
          fontSize: '11px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#cbd5e1',
        }
      )
      .setOrigin(0.5)
      .setDepth(10);

    // 3 Compact Bento Info Cards
    const cardY = 142;
    const cardW = 330;
    const cardH = 92;

    this.createBentoCard(
      195,
      cardY,
      cardW,
      cardH,
      0xec4899,
      '🔫 5 TORRETAS & MEJORAS',
      '#f472b6',
      '• Láser, Cañón, Eléctrica, Misil y Hielo.\n• Mejora torretas hasta Nv.3 [U] o vende [X].\n• Enemigos Fásicos y Bio-Regeneradores.'
    );
    this.createBentoCard(
      550,
      cardY,
      cardW,
      cardH,
      0xfbbf24,
      '⚡ HABILIDADES TÁCTICAS',
      '#fde047',
      '• [Q] BOMBA ORBITAL • [W] PULSO EMP\n• [E] ESCUDO DEL NÚCLEO (+10 ❤️)\n• [ESPACIO]: Adelantar oleada (+25⚡ extra).'
    );
    this.createBentoCard(
      905,
      cardY,
      cardW,
      cardH,
      0x22d3ee,
      '🕶️ ENFOQUE DICÓPTICO',
      '#22d3ee',
      '• Drones y proyectiles al 100% contraste.\n• Ciudadela y anillos al nivel clínico sano.\n• 10 oleadas crecientes por cada sector.'
    );

    // Record Banner
    const rec = loadCoreDefenseRecord();
    this.add
      .rectangle(width / 2, 206, 780, 26, 0x091326, 0.92)
      .setStrokeStyle(1.4, 0x38bdf8, 0.55)
      .setDepth(9);

    this.add
      .text(
        width / 2,
        206,
        `🏆 RÉCORD: ${rec.bestScore.toLocaleString()} PTS   •   SECTORES COMPLETADOS: ${rec.completedLevels.length}/5   •   VICTORIAS: ${rec.victories}`,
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
      .text(width / 2, 236, '1. ELIGE EL NIVEL DE CAMPAÑA (5 SECTORES)', {
        fontSize: '11.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      })
      .setOrigin(0.5)
      .setDepth(10);

    const lvlW = 196;
    const lvlH = 104;
    const lvlGap = 12;
    const lvlStartX = width / 2 - ((lvlW * 5 + lvlGap * 4) / 2) + lvlW / 2;
    const lvlY = 300;

    CORE_LEVELS.forEach((level, idx) => {
      const cx = lvlStartX + idx * (lvlW + lvlGap);
      const isSelected = CORE_DEFENSE_SESSION.levelId === level.id;
      const isCompleted = rec.completedLevels.includes(level.id);

      const container = this.add.container(cx, lvlY).setDepth(10);
      const bg = this.add
        .rectangle(0, 0, lvlW, lvlH, 0x0b152b, 0.95)
        .setStrokeStyle(isSelected ? 2.6 : 1.4, level.trackColor, isSelected ? 1 : 0.42)
        .setInteractive({ useHandCursor: true });

      const header = this.add
        .text(0, -34, `${level.shortName}${isCompleted ? ' ✓' : ''}`, {
          fontSize: '12px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: level.accentHex,
        })
        .setOrigin(0.5);

      const sub = this.add
        .text(0, -14, `${level.subtitle} • ${level.threatLabel}`, {
          fontSize: '9.5px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: '#fde047',
        })
        .setOrigin(0.5);

      const desc = this.add
        .text(0, 20, level.description, {
          fontSize: '9.5px',
          color: '#cbd5e1',
          align: 'center',
          wordWrap: { width: lvlW - 18 },
          lineSpacing: 2.5,
        })
        .setOrigin(0.5);

      container.add([bg, header, sub, desc]);
      this.levelCards.push({ level, bg, container });

      bg.on('pointerover', () => {
        if (CORE_DEFENSE_SESSION.levelId !== level.id) {
          bg.setFillStyle(0x132242, 0.97);
        }
      });
      bg.on('pointerout', () => {
        bg.setFillStyle(0x0b152b, 0.95);
      });
      bg.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        CORE_DEFENSE_SESSION.levelId = level.id;
        this.refreshSelection();
      });
    });

    // 4 Difficulty Cards Row
    this.add
      .text(width / 2, 372, '2. ELIGE EL NIVEL DE DIFICULTAD', {
        fontSize: '11.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#f8fafc',
      })
      .setOrigin(0.5)
      .setDepth(10);

    const diffW = 246;
    const diffH = 104;
    const diffGap = 14;
    const diffStartX = width / 2 - ((diffW * 4 + diffGap * 3) / 2) + diffW / 2;
    const diffY = 436;

    CORE_DIFFICULTIES.forEach((diff, idx) => {
      const cx = diffStartX + idx * (diffW + diffGap);
      const isSelected = CORE_DEFENSE_SESSION.difficultyId === diff.id;

      const container = this.add.container(cx, diffY).setDepth(10);
      const bg = this.add
        .rectangle(0, 0, diffW, diffH, 0x0b152b, 0.95)
        .setStrokeStyle(isSelected ? 2.6 : 1.4, diff.accentColor, isSelected ? 1 : 0.42)
        .setInteractive({ useHandCursor: true });

      const titleTxt = this.add
        .text(0, -34, `${diff.shortName} (x${diff.scoreMult} PTS)`, {
          fontSize: '13px',
          fontStyle: 'bold',
          fontFamily: 'monospace',
          color: diff.accentHex,
        })
        .setOrigin(0.5);

      const statsPill = this.add
        .text(
          0,
          -14,
          `❤️${diff.startingCoreHp} • ⚡${diff.startingEnergy} • HP×${diff.enemyHpMult}`,
          {
            fontSize: '10px',
            fontStyle: 'bold',
            fontFamily: 'monospace',
            color: '#e2e8f0',
          }
        )
        .setOrigin(0.5);

      const descTxt = this.add
        .text(0, 20, diff.description, {
          fontSize: '9.8px',
          color: '#cbd5e1',
          align: 'center',
          wordWrap: { width: diffW - 22 },
          lineSpacing: 2.5,
        })
        .setOrigin(0.5);

      container.add([bg, titleTxt, statsPill, descTxt]);
      this.diffCards.push({ diff, bg, container });

      bg.on('pointerover', () => {
        if (CORE_DEFENSE_SESSION.difficultyId !== diff.id) {
          bg.setFillStyle(0x132242, 0.97);
        }
      });
      bg.on('pointerout', () => {
        bg.setFillStyle(0x0b152b, 0.95);
      });
      bg.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        CORE_DEFENSE_SESSION.difficultyId = diff.id;
        this.refreshSelection();
      });
    });

    // Primary Launch Button + Final Boss Challenge Button
    this.startBtnBg = this.add
      .rectangle(width / 2 - 148, 532, 354, 46, 0x0891b2)
      .setStrokeStyle(2.5, 0x22d3ee)
      .setInteractive({ useHandCursor: true })
      .setDepth(11);

    this.startBtnText = this.add
      .text(width / 2 - 148, 532, '¡DEFENDER EL NÚCLEO! ▶', {
        fontSize: '13.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(12);

    this.startBtnBg.on('pointerover', () => this.startBtnBg.setFillStyle(0x06b6d4));
    this.startBtnBg.on('pointerout', () => this.startBtnBg.setFillStyle(0x0891b2));
    this.startBtnBg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      CORE_DEFENSE_SESSION.carryScore = 0;
      TutorialModeManager.startGameOrTutorial(this, {
        gameId: 'core_defense',
        targetScene: 'CoreDefenseScene',
        backScene: 'CoreDefenseWelcomeScene',
      });
    });

    const bossUnlocked = Boolean(rec.bossUnlocked);
    const bossBgColor = bossUnlocked ? 0x9f1239 : 0x1e293b;
    const bossStroke = bossUnlocked ? 0xfb7185 : 0x475569;
    const bossLabel = rec.bossDefeated
      ? '👑 REVANCHA JEFE OMEGA'
      : bossUnlocked
      ? '👁️ JEFE FINAL OMEGA ▶'
      : '🔒 JEFE FINAL (SUPERA NV.5)';

    const bossBtnBg = this.add
      .rectangle(width / 2 + 196, 532, 294, 46, bossBgColor, bossUnlocked ? 0.98 : 0.72)
      .setStrokeStyle(2, bossStroke)
      .setInteractive({ useHandCursor: bossUnlocked })
      .setDepth(11);

    this.add
      .text(width / 2 + 196, 532, bossLabel, {
        fontSize: '12.5px',
        fontStyle: 'bold',
        fontFamily: 'monospace',
        color: bossUnlocked ? '#ffffff' : '#94a3b8',
      })
      .setOrigin(0.5)
      .setDepth(12);

    if (bossUnlocked) {
      bossBtnBg.on('pointerover', () => bossBtnBg.setFillStyle(0xbe123c, 1));
      bossBtnBg.on('pointerout', () => bossBtnBg.setFillStyle(0x9f1239, 0.98));
      bossBtnBg.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        CORE_DEFENSE_SESSION.carryScore = 0;
        this.scene.start('CoreDefenseBossScene');
      });
    } else {
      bossBtnBg.on('pointerdown', () => {
        SoundSystem.getInstance().playIncorrectClick();
      });
    }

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

  private getSelectedLevel(): CoreLevelDef {
    return (
      CORE_LEVELS.find((l) => l.id === CORE_DEFENSE_SESSION.levelId) ??
      CORE_LEVELS[0]
    );
  }

  private getSelectedDifficulty(): CoreDifficultyDef {
    return (
      CORE_DIFFICULTIES.find((d) => d.id === CORE_DEFENSE_SESSION.difficultyId) ??
      CORE_DIFFICULTIES[1]
    );
  }

  private refreshSelection(): void {
    const selectedLevel = this.getSelectedLevel();
    const selectedDiff = this.getSelectedDifficulty();

    this.levelCards.forEach(({ level, bg, container }) => {
      const active = level.id === selectedLevel.id;
      bg.setStrokeStyle(active ? 2.6 : 1.4, level.trackColor, active ? 1 : 0.38);
      container.setScale(active ? 1.03 : 1.0);
    });

    this.diffCards.forEach(({ diff, bg, container }) => {
      const active = diff.id === selectedDiff.id;
      bg.setStrokeStyle(active ? 2.6 : 1.4, diff.accentColor, active ? 1 : 0.38);
      container.setScale(active ? 1.03 : 1.0);
    });

    this.startBtnText.setText(
      `JUGAR ${selectedLevel.shortName} • ${selectedDiff.shortName} ▶`
    );
    this.startBtnBg.setStrokeStyle(2.5, selectedDiff.accentColor);
  }

  update(_time: number, delta: number): void {
    this.animTime += delta * 0.001;
    const { width, height } = this.scale;
    const fellowAlpha = Math.max(0.28, (GameConfig.clinical.fellowEyeContrast / 100) * 0.85);
    const level = this.getSelectedLevel();

    this.bgGraphics.clear();
    drawCoreArenaBackdrop(this.bgGraphics, width, height, this.animTime, fellowAlpha, level);

    this.previewGraphics.clear();
    drawCentralCore(this.previewGraphics, this.animTime, 1, 0);

    // Live orbiting preview drones following the selected level's path(s)
    const count = 6;
    for (let i = 0; i < count; i++) {
      const pathIdx = i % level.paths.length;
      const trackLen = level.paths[pathIdx].totalLength;
      const dist = ((this.animTime * 110 + (i / count) * trackLen) % trackLen);
      const sample = sampleLevelTrack(level, pathIdx, dist);
      drawCyberDroneEnemy(
        this.previewGraphics,
        sample.x,
        sample.y,
        sample.heading,
        13,
        0xef4444,
        0xfca5a5,
        1,
        false,
        false,
        this.animTime
      );
    }

    // Also faint core distance reference on first pad
    void ARENA_CX;
    void ARENA_CY;
  }
}
