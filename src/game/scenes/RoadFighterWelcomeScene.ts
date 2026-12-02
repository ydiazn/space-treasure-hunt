import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SoundSystem } from '../systems/SoundSystem';
import { TutorialModeManager } from '../systems/TutorialModeManager';

export class RoadFighterWelcomeScene extends Phaser.Scene {
  constructor() {
    super({ key: 'RoadFighterWelcomeScene' });
  }

  create(): void {
    const { width, height } = this.scale;

    // Retro 90s Highway Arcade Gradient Background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x0f172a, 0x030712, 0x0284c7, 0x030712, 1);
    bg.fillRect(0, 0, width, height);

    // Neon Highway Lanes Perspective lines
    const grid = this.add.graphics();
    grid.lineStyle(1.5, 0x0284c7, 0.25);
    for (let x = 300; x <= width - 300; x += 120) {
      grid.moveTo(x, 0);
      grid.lineTo(x + (x - width / 2) * 0.8, height);
    }
    grid.strokePath();

    // Header Logo & Cuban Flag Star Lockup
    const logoY = 55;
    const isAmblyopicLeft = GameConfig.clinical.amblyopicEye === 'LEFT';
    const amblyopicColor = isAmblyopicLeft ? 0xf43f5e : 0x06b6d4;

    const carDemo = this.add.graphics();
    carDemo.fillStyle(amblyopicColor, 1);
    carDemo.fillRoundedRect(width / 2 - 24, logoY - 16, 48, 32, 8);
    carDemo.lineStyle(2.5, 0xfde047, 0.95);
    carDemo.strokeRoundedRect(width / 2 - 24, logoY - 16, 48, 32, 8);

    // Header Title (Reto Vial Cuba - Road Fighter 90s)
    this.add.text(width / 2, 115, 'RETO VIAL CUBA: ROAD FIGHTER 90s', {
      fontSize: '28px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#38bdf8',
      stroke: '#0369a1',
      strokeThickness: 4,
    }).setOrigin(0.5);

    this.add.text(width / 2, 150, 'Circuito Costero Neón • Terapia Dicóptica con Identidad Cubana', {
      fontSize: '13px',
      color: '#cbd5e1',
    }).setOrigin(0.5);

    // 5 Cuban Sector Cards & Proposal Improvement Pillars
    const cardY = 275;
    const cardW = 340;
    const cardH = 190;

    // Card 1: Ambiente Cubano & 5 Sectores
    const c1 = this.add.container(210, cardY);
    const bg1 = this.add.rectangle(0, 0, cardW, cardH, 0x0f172a, 0.92);
    bg1.setStrokeStyle(1.5, 0x38bdf8, 0.6);
    const t1_title = this.add.text(0, -68, '🇨🇺 AMBIENTE CUBANO (5 SECTORES)', {
      fontSize: '12px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#38bdf8',
    }).setOrigin(0.5);
    const t1_desc = this.add.text(
      0,
      10,
      '1. Malecón de La Habana de noche (olas y faroles).\n2. Circuito Costero de Santiago de Cuba.\n3. Valle de Viñales y colinas de mogotes.\n4. Autopista costera de Varadero.\n5. Calles coloniales de Trinidad.',
      {
        fontSize: '11px',
        color: '#e2e8f0',
        align: 'left',
        wordWrap: { width: cardW - 32 },
        lineSpacing: 4,
      }
    ).setOrigin(0.5);
    c1.add([bg1, t1_title, t1_desc]);

    // Card 2: Vehículos & Faros Volumétricos
    const c2 = this.add.container(560, cardY);
    const bg2 = this.add.rectangle(0, 0, cardW, cardH, 0x0f172a, 0.92);
    bg2.setStrokeStyle(1.5, 0xeab308, 0.6);
    const t2_title = this.add.text(0, -68, '🚗 AUTOS REALISTAS Y FAROS NEÓN', {
      fontSize: '12px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#eab308',
    }).setOrigin(0.5);
    const t2_desc = this.add.text(
      0,
      10,
      '• Deportivo rojo ambliope y almendrones clásicos 50s.\n• Conos volumétricos de luz de faros en asfalto.\n• Bidones de gasolina ⛽, botellas N2O ⚡ y aceite.\n• Barreras laterales neón magenta/cian.',
      {
        fontSize: '11px',
        color: '#e2e8f0',
        align: 'left',
        wordWrap: { width: cardW - 32 },
        lineSpacing: 4,
      }
    ).setOrigin(0.5);
    c2.add([bg2, t2_title, t2_desc]);

    // Card 3: Mandos y Controles
    const c3 = this.add.container(910, cardY);
    const bg3 = this.add.rectangle(0, 0, cardW, cardH, 0x0f172a, 0.92);
    bg3.setStrokeStyle(1.5, 0xef4444, 0.6);
    const t3_title = this.add.text(0, -68, '🎮 MANDOS Y INTERFAZ HUD', {
      fontSize: '12px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#ef4444',
    }).setOrigin(0.5);
    const t3_desc = this.add.text(
      0,
      10,
      '• Carriles: [A] / [D] o [FLECHAS IZQ / DER].\n• Acelerador: [W] / [FLECHA ARRIBA].\n• ⚡ Turbo Nitro: [ESPACIO] (recarga con ⚡ N2O).\n• HUD en español con apartados de Gasolina y Nitro.',
      {
        fontSize: '11px',
        color: '#e2e8f0',
        align: 'left',
        wordWrap: { width: cardW - 32 },
        lineSpacing: 4,
      }
    ).setOrigin(0.5);
    c3.add([bg3, t3_title, t3_desc]);

    // Clinical Filter Status Indicator
    const isLeft = GameConfig.clinical.amblyopicEye === 'LEFT';
    this.add.text(
      width / 2,
      410,
      `FILTROS ACTIVOS: Ojo Ambliope (${isLeft ? 'IZQUIERDO - Rojo' : 'DERECHO - Azul'}) al 100% | Ojo Sano atenuado al ${GameConfig.clinical.fellowEyeContrast}%`,
      {
        fontSize: '11.5px',
        fontFamily: 'monospace',
        color: '#38bdf8',
        backgroundColor: '#0c4a6e55',
        padding: { x: 16, y: 6 },
      }
    ).setOrigin(0.5);

    // Primary Action Buttons
    const btnY = 476;

    // Start Game Button
    const playBtn = this.add.container(width / 2, btnY);
    const playBg = this.add.rectangle(0, 0, 340, 50, 0x0284c7, 1);
    playBg.setInteractive({ useHandCursor: true });
    const playText = this.add.text(0, 0, 'INICIAR RETO VIAL CUBA ▶', {
      fontSize: '15px',
      fontStyle: 'bold',
      fontFamily: 'monospace',
      color: '#ffffff',
    }).setOrigin(0.5);
    playBtn.add([playBg, playText]);

    playBg.on('pointerover', () => {
      playBg.setFillStyle(0x0ea5e9);
      playBtn.setScale(1.03);
    });

    playBg.on('pointerout', () => {
      playBg.setFillStyle(0x0284c7);
      playBtn.setScale(1.0);
    });

    playBg.on('pointerdown', () => {
      SoundSystem.getInstance().playRoadBoost();
      TutorialModeManager.startGameOrTutorial(this, {
        gameId: 'road_fighter',
        targetScene: 'RoadFighterScene',
        backScene: 'RoadFighterWelcomeScene',
      });
    });

    // Tutorial Mode Toggle
    TutorialModeManager.createMenuToggle(this, {
      x: width / 2,
      y: 536,
      gameId: 'road_fighter',
      width: 286,
      height: 34,
    });

    // Secondary Return to Hub Button
    const hubBtn = this.add.text(width / 2, 588, '◀ Volver al Menú Principal', {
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

