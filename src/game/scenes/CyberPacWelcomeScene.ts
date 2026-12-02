import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SoundSystem } from '../systems/SoundSystem';
import { TutorialModeManager } from '../systems/TutorialModeManager';

export class CyberPacWelcomeScene extends Phaser.Scene {
  constructor() {
    super({ key: 'CyberPacWelcomeScene' });
  }

  create(): void {
    const { width, height } = this.scale;

    // Retro 90s Cyber Arcade Gradient Background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x020617, 0x050a19, 0x0b1329, 0x030712, 1);
    bg.fillRect(0, 0, width, height);

    // Neon Maze Grid Lines in Background
    const grid = this.add.graphics();
    grid.lineStyle(1, 0x1e293b, 0.35);
    for (let x = 0; x <= width; x += 28) {
      grid.moveTo(x, 0);
      grid.lineTo(x, height);
    }
    for (let y = 0; y <= height; y += 28) {
      grid.moveTo(0, y);
      grid.lineTo(width, y);
    }
    grid.strokePath();

    // Decorative animated Pac-Hero and Ghost Chase header
    const demoY = 65;
    const pacDemo = this.add.graphics();
    const isAmblyopicLeft = GameConfig.clinical.amblyopicEye === 'LEFT';
    const amblyopicColor = isAmblyopicLeft ? 0xf43f5e : 0x06b6d4;

    pacDemo.fillStyle(amblyopicColor, 1);
    pacDemo.slice(140, demoY, 18, Phaser.Math.DegToRad(35), Phaser.Math.DegToRad(325), false);
    pacDemo.fillPath();

    // Ghost Demos
    const ghostColors = [0xef4444, 0xec4899, 0x06b6d4, 0xf97316];
    ghostColors.forEach((color, idx) => {
      const gx = 220 + idx * 45;
      const ghost = this.add.graphics();
      ghost.fillStyle(color, 0.9);
      ghost.fillCircle(gx, demoY, 12);
      ghost.fillRect(gx - 12, demoY, 24, 12);
      // Ghost eyes
      ghost.fillStyle(0xffffff, 1);
      ghost.fillCircle(gx - 4, demoY - 2, 4);
      ghost.fillCircle(gx + 4, demoY - 2, 4);
      ghost.fillStyle(0x000000, 1);
      ghost.fillCircle(gx - 2, demoY - 2, 2);
      ghost.fillCircle(gx + 6, demoY - 2, 2);

      this.tweens.add({
        targets: ghost,
        y: demoY + (idx % 2 === 0 ? 4 : -4),
        yoyo: true,
        repeat: -1,
        duration: 400 + idx * 80,
      });
    });

    // Header Title
    this.add.text(width / 2, 130, 'CYBER PAC 90s: NEON MAZE', {
      fontSize: '34px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#eab308',
      stroke: '#854d0e',
      strokeThickness: 5,
    }).setOrigin(0.5);

    this.add.text(width / 2, 168, 'Terapia Dicóptica de Búsqueda Foveal y Exploración Periférica', {
      fontSize: '13px',
      color: '#94a3b8',
    }).setOrigin(0.5);

    // 3 Informational Bento Cards
    const cardY = 285;
    const cardW = 310;
    const cardH = 185;

    // Card 1: Mecánica Clínica
    const c1 = this.add.container(210, cardY);
    const bg1 = this.add.rectangle(0, 0, cardW, cardH, 0x0f172a, 0.85);
    bg1.setStrokeStyle(1.5, 0xeab308, 0.4);
    const t1_title = this.add.text(0, -65, '🟡 ENTRENAMIENTO PERIFÉRICO', {
      fontSize: '13px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#eab308',
    }).setOrigin(0.5);
    const t1_desc = this.add.text(
      0,
      10,
      'Obliga a ambos ojos a colaborar activamente:\n\n• Ojo Ambliope: Pac-Hero y Super-Energizadores.\n• Ojo Sano: Laberinto de datos y muros de neón.\n• Ambos Ojos: 4 Ciber-Fantasmas con IA reactiva.',
      {
        fontSize: '11.5px',
        color: '#cbd5e1',
        align: 'left',
        wordWrap: { width: cardW - 36 },
        lineSpacing: 4,
      }
    ).setOrigin(0.5);
    c1.add([bg1, t1_title, t1_desc]);

    // Card 2: 4 Ciber Fantasmas y Poderes
    const c2 = this.add.container(550, cardY);
    const bg2 = this.add.rectangle(0, 0, cardW, cardH, 0x0f172a, 0.85);
    bg2.setStrokeStyle(1.5, 0x06b6d4, 0.4);
    const t2_title = this.add.text(0, -65, '👻 FANTASMAS & ENERGIZADORES', {
      fontSize: '13px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#06b6d4',
    }).setOrigin(0.5);
    const t2_desc = this.add.text(
      0,
      10,
      '4 Fantasmas con patrones clásicos 90s:\n\n• Blinky (Rojo): Cazador directo agresivo.\n• Pinky (Rosa): Emboscador en cruces.\n• Inky (Cyan): Patrullero impredecible.\n• Clyde (Naranja): Guardián de cuadrante.',
      {
        fontSize: '11.5px',
        color: '#cbd5e1',
        align: 'left',
        wordWrap: { width: cardW - 36 },
        lineSpacing: 4,
      }
    ).setOrigin(0.5);
    c2.add([bg2, t2_title, t2_desc]);

    // Card 3: Calibración y Controles
    const c3 = this.add.container(890, cardY);
    const bg3 = this.add.rectangle(0, 0, cardW, cardH, 0x0f172a, 0.85);
    bg3.setStrokeStyle(1.5, 0xec4899, 0.4);
    const t3_title = this.add.text(0, -65, '🎮 CONTROLES & SECTORES', {
      fontSize: '13px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#ec4899',
    }).setOrigin(0.5);
    const t3_desc = this.add.text(
      0,
      10,
      '• Teclado: Flechas de dirección o [W][A][S][D].\n• Giros suaves con buffer de intersección.\n• Túneles de teletransporte cuántico laterales.\n• 4 Sectores de laberinto con velocidad creciente.',
      {
        fontSize: '11.5px',
        color: '#cbd5e1',
        align: 'left',
        wordWrap: { width: cardW - 36 },
        lineSpacing: 4,
      }
    ).setOrigin(0.5);
    c3.add([bg3, t3_title, t3_desc]);

    // Clinical Filter Status Indicator
    const isLeft = GameConfig.clinical.amblyopicEye === 'LEFT';
    const filterInfo = this.add.text(
      width / 2,
      415,
      `FILTROS ACTIVOS: Ojo Ambliope (${isLeft ? 'IZQUIERDO - Rojo' : 'DERECHO - Azul'}) al 100% | Ojo Sano atenuado al ${GameConfig.clinical.fellowEyeContrast}%`,
      {
        fontSize: '12px',
        fontFamily: 'monospace',
        color: '#38bdf8',
        backgroundColor: '#0c4a6e44',
        padding: { x: 16, y: 6 },
      }
    ).setOrigin(0.5);

    // Primary Action Buttons
    const btnY = 480;

    // Start Game Button
    const playBtn = this.add.container(width / 2, btnY);
    const playBg = this.add.rectangle(0, 0, 320, 50, 0xeab308, 1);
    playBg.setInteractive({ useHandCursor: true });
    const playText = this.add.text(0, 0, 'INICIAR CYBER PAC 90s ▶', {
      fontSize: '16px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#0f172a',
    }).setOrigin(0.5);
    playBtn.add([playBg, playText]);

    playBg.on('pointerover', () => {
      playBg.setFillStyle(0xfacc15);
      playBtn.setScale(1.03);
    });

    playBg.on('pointerout', () => {
      playBg.setFillStyle(0xeab308);
      playBtn.setScale(1.0);
    });

    playBg.on('pointerdown', () => {
      const sound = SoundSystem.getInstance();
      sound.playPacIntro();
      TutorialModeManager.startGameOrTutorial(this, {
        gameId: 'cyber_pac',
        targetScene: 'CyberPacScene',
        backScene: 'CyberPacWelcomeScene',
      });
    });

    // Tutorial Mode Toggle
    TutorialModeManager.createMenuToggle(this, {
      x: width / 2,
      y: 540,
      gameId: 'cyber_pac',
      width: 286,
      height: 34,
    });

    // Secondary Return to Hub Button
    const hubBtn = this.add.text(width / 2, 592, '◀ Volver al Menú Principal', {
      fontSize: '13px',
      color: '#94a3b8',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    hubBtn.on('pointerover', () => hubBtn.setColor('#f8fafc'));
    hubBtn.on('pointerout', () => hubBtn.setColor('#94a3b8'));
    hubBtn.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.scene.start('WelcomeScene');
    });
  }
}
