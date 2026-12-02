import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { SoundSystem } from '../systems/SoundSystem';
import { ShopManager } from '../systems/ShopManager';
import { TutorialModeManager } from '../systems/TutorialModeManager';
import { PlanetConfig } from '../../types';

export class PlanetSelectScene extends Phaser.Scene {
  private unlockedPlanets: number = 1; // Default planet 1 unlocked
  private shopBtnText?: Phaser.GameObjects.Text;
  private shopModalContainer?: Phaser.GameObjects.Container;

  constructor() {
    super({ key: 'PlanetSelectScene' });
  }

  init(data?: { unlockedPlanets?: number; forceReset?: boolean }): void {
    if (data && data.forceReset) {
      this.unlockedPlanets = data.unlockedPlanets ?? 1;
      ShopManager.getInstance().resetProgress();
    } else if (data && typeof data.unlockedPlanets === 'number') {
      this.unlockedPlanets = Math.max(this.unlockedPlanets, data.unlockedPlanets);
    }
  }

  create(): void {
    const { width, height } = this.scale;

    // Deep space background
    this.add.rectangle(width / 2, height / 2, width, height, 0x090d16);

    // Decorative stars
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 0.4);
    for (let i = 0; i < 40; i++) {
      const rx = Phaser.Math.Between(20, width - 20);
      const ry = Phaser.Math.Between(20, height - 20);
      g.fillCircle(rx, ry, Phaser.Math.Between(1, 2.5));
    }

    // Top-Left Shop Button & Top-Right Tutorial Mode Toggle
    this.createShopButton();
    TutorialModeManager.createMenuToggle(this, {
      x: width - 155,
      y: 32,
      gameId: 'space_treasure',
      width: 270,
      height: 36,
    });

    // Title
    this.add.text(width / 2, height * 0.08, '🚀 SPACE TREASURE HUNT v2.0 - MAPA DE NIVELES', {
      fontSize: '24px',
      fontStyle: 'bold',
      color: '#f8fafc',
    }).setOrigin(0.5);

    this.add.text(width / 2, height * 0.13, 'Selecciona una misión para explorar, recolectar cristales y enfrentar desafíos', {
      fontSize: '13px',
      color: '#38bdf8',
    }).setOrigin(0.5);

    // Planet Grid (5 columns x 2 rows)
    const planets = GameConfig.gameplay.planets;
    const cardWidth = 210;
    const cardHeight = 125;
    const gapX = 16;
    const gapY = 16;

    const gridTotalW = 5 * cardWidth + 4 * gapX;
    const startX = (width - gridTotalW) / 2 + cardWidth / 2;
    const startY = height * 0.22 + cardHeight / 2;

    planets.forEach((planet: PlanetConfig, index: number) => {
      const row = Math.floor(index / 5);
      const col = index % 5;
      const x = startX + col * (cardWidth + gapX);
      const y = startY + row * (cardHeight + gapY);

      const isUnlocked = index + 1 <= this.unlockedPlanets;
      this.createPlanetCard(x, y, cardWidth, cardHeight, planet, index + 1, isUnlocked);
    });

    // Bottom Action Button (Return to Main Menu)
    const btnContainer = this.add.container(width / 2, height * 0.90);
    const btnBg = this.add.rectangle(0, 0, 200, 42, 0x1e293b, 1);
    btnBg.setStrokeStyle(1.5, 0x475569);
    btnBg.setInteractive({ useHandCursor: true });

    const btnText = this.add.text(0, 0, '◀ MENÚ PRINCIPAL', {
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#cbd5e1',
    }).setOrigin(0.5);

    btnContainer.add([btnBg, btnText]);

    btnBg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.scene.start('WelcomeScene');
    });
  }

  private createShopButton(): void {
    const shop = ShopManager.getInstance();
    const btnContainer = this.add.container(140, 32);

    const bg = this.add.rectangle(0, 0, 220, 38, 0x1e1b4b, 0.95);
    bg.setStrokeStyle(2, 0xf59e0b);
    bg.setInteractive({ useHandCursor: true });

    const txt = this.add.text(0, 0, `🛒 TIENDA | 💎 ${shop.crystals}`, {
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#fef08a',
    }).setOrigin(0.5);

    btnContainer.add([bg, txt]);
    this.shopBtnText = txt;

    bg.on('pointerover', () => {
      bg.setFillStyle(0x312e81, 1);
      btnContainer.setScale(1.04);
    });
    bg.on('pointerout', () => {
      bg.setFillStyle(0x1e1b4b, 0.95);
      btnContainer.setScale(1.0);
    });
    bg.on('pointerdown', () => {
      SoundSystem.getInstance().playButtonClick();
      this.openShopModal();
    });
  }

  private updateShopButtonUI(): void {
    if (this.shopBtnText) {
      const shop = ShopManager.getInstance();
      this.shopBtnText.setText(`🛒 TIENDA | 💎 ${shop.crystals}`);
    }
  }

  private openShopModal(): void {
    if (this.shopModalContainer) {
      this.shopModalContainer.destroy();
    }

    const { width, height } = this.scale;
    const shop = ShopManager.getInstance();

    const container = this.add.container(width / 2, height / 2);
    container.setDepth(900);
    this.shopModalContainer = container;

    // Full Screen Background covering the whole screen
    const backdrop = this.add.rectangle(0, 0, width, height, 0x090d16, 0.98);
    backdrop.setInteractive(); // Intercept clicks

    // Border around screen
    const screenFrame = this.add.rectangle(0, 0, width - 20, height - 20, 0x0f172a, 0);
    screenFrame.setStrokeStyle(3, 0xf59e0b);

    const cardW = width - 60;
    const cardH = height;

    // Header Title
    const title = this.add.text(0, -height / 2 + 35, '🛍️ TIENDA GALÁCTICA DE MEJORAS', {
      fontSize: '26px',
      fontStyle: 'bold',
      color: '#fde047',
    }).setOrigin(0.5);

    const subtitle = this.add.text(0, -height / 2 + 66, 'Mejora la tecnología de tu explorador para dominar los planetas', {
      fontSize: '13px',
      color: '#94a3b8',
    }).setOrigin(0.5);

    // Crystals Balance Badge
    const crystalText = this.add.text(0, -height / 2 + 98, `💎 Cristales Disponibles: ${shop.crystals}`, {
      fontSize: '16px',
      fontStyle: 'bold',
      color: '#38bdf8',
      backgroundColor: '#1e293b',
      padding: { x: 18, y: 7 },
    }).setOrigin(0.5);

    // Content Items Container inside Modal Container
    const itemsContainer = this.add.container(0, 0);

    const renderItems = () => {
      itemsContainer.removeAll(true);
      crystalText.setText(`💎 Cristales Disponibles: ${shop.crystals}`);
      this.updateShopButtonUI();

      const items = [
        {
          id: 'health',
          icon: '❤️',
          title: `SALUD MÁXIMA (${shop.healthLevel === 0 ? 'NIVEL BASE' : `NIVEL ${shop.healthLevel + 1}`})`,
          desc: shop.healthLevel >= 4
            ? `Vida Máxima alcanzada: ${shop.getMaxHp()} HP`
            : `Vida actual: ${shop.getMaxHp()} HP ➔ Siguiente Nivel: ${shop.getMaxHp() + 20} HP`,
          isMax: shop.healthLevel >= 4,
          cost: shop.getHealthUpgradeCost(),
          nextLabel: `MEJORAR A NV. ${shop.healthLevel + 2}`,
          onBuy: () => {
            if (shop.spendCrystals(shop.getHealthUpgradeCost())) {
              shop.healthLevel++;
              SoundSystem.getInstance().playTrialComplete();
              renderItems();
            } else {
              SoundSystem.getInstance().playIncorrectClick();
            }
          },
        },
        {
          id: 'laser',
          icon: '🔫',
          title: `POTENCIA DE LÁSER (${shop.laserLevel === 0 ? 'NIVEL BASE 1' : `NIVEL ${shop.laserLevel + 1}`})`,
          desc: shop.laserLevel >= 5
            ? `Daño Máximo alcanzado: ${shop.getLaserDamage()} HP/disparo`
            : `Daño actual: ${shop.getLaserDamage()} HP ➔ Siguiente Nivel: ${shop.getLaserDamage() + 1} HP/disparo`,
          isMax: shop.laserLevel >= 5,
          cost: shop.getLaserUpgradeCost(),
          nextLabel: `MEJORAR A NV. ${shop.laserLevel + 2}`,
          onBuy: () => {
            if (shop.spendCrystals(shop.getLaserUpgradeCost())) {
              shop.laserLevel++;
              SoundSystem.getInstance().playTrialComplete();
              renderItems();
            } else {
              SoundSystem.getInstance().playIncorrectClick();
            }
          },
        },
        {
          id: 'shield',
          icon: '🛡️',
          title: 'ESCUDO DE ENERGÍA INICIAL',
          desc: shop.shieldStart ? 'Escudo activo al iniciar cada nivel (Capacidad: 1)' : 'Inicia cada nivel con 1 escudo protector contra daños',
          isMax: shop.shieldStart,
          cost: shop.getShieldCost(),
          nextLabel: 'COMPRAR ESCUDO',
          onBuy: () => {
            if (shop.spendCrystals(shop.getShieldCost())) {
              shop.shieldStart = true;
              SoundSystem.getInstance().playTrialComplete();
              renderItems();
            } else {
              SoundSystem.getInstance().playIncorrectClick();
            }
          },
        },
        {
          id: 'speed',
          icon: '⚡',
          title: `BOTAS PROPULSORAS (${shop.speedLevel === 0 ? 'VELOCIDAD NORMAL' : `NIVEL ${shop.speedLevel + 1}`})`,
          desc: shop.speedLevel >= 3
            ? `Velocidad Máxima alcanzada: +${Math.round((shop.getSpeedMultiplier() - 1) * 100)}%`
            : `Velocidad actual: +${Math.round((shop.getSpeedMultiplier() - 1) * 100)}% ➔ Siguiente Nivel: +${Math.round((shop.getSpeedMultiplier() - 1 + 0.15) * 100)}%`,
          isMax: shop.speedLevel >= 3,
          cost: shop.getSpeedCost(),
          nextLabel: `MEJORAR A NV. ${shop.speedLevel + 2}`,
          onBuy: () => {
            if (shop.spendCrystals(shop.getSpeedCost())) {
              shop.speedLevel++;
              SoundSystem.getInstance().playTrialComplete();
              renderItems();
            } else {
              SoundSystem.getInstance().playIncorrectClick();
            }
          },
        },
        {
          id: 'cooling',
          icon: '🔥',
          title: `REFRIGERANTE DE LÁSER (${shop.coolingLevel === 0 ? 'ESTÁNDAR' : `NIVEL ${shop.coolingLevel + 1}`})`,
          desc: shop.coolingLevel >= 2
            ? `Límite continuo máximo: ${shop.getMaxShotsBeforeOverheat()} disparos`
            : `Límite actual: ${shop.getMaxShotsBeforeOverheat()} disparos ➔ Siguiente Nivel: ${shop.getMaxShotsBeforeOverheat() + 5} disparos`,
          isMax: shop.coolingLevel >= 2,
          cost: shop.getCoolingCost(),
          nextLabel: `MEJORAR A NV. ${shop.coolingLevel + 2}`,
          onBuy: () => {
            if (shop.spendCrystals(shop.getCoolingCost())) {
              shop.coolingLevel++;
              SoundSystem.getInstance().playTrialComplete();
              renderItems();
            } else {
              SoundSystem.getInstance().playIncorrectClick();
            }
          },
        },
      ];

      const startY = -height / 2 + 155;
      const rowHeight = 68;

      items.forEach((item, idx) => {
        const iy = startY + idx * rowHeight;

        // Row background
        const rowBg = this.add.rectangle(0, iy, cardW - 40, 58, 0x1e293b, 0.95);
        rowBg.setStrokeStyle(1.5, item.isMax ? 0x10b981 : 0x334155);

        // Icon & Title
        const itemTitle = this.add.text(-cardW / 2 + 35, iy - 14, `${item.icon} ${item.title}`, {
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#f8fafc',
        });

        const itemDesc = this.add.text(-cardW / 2 + 35, iy + 7, item.desc, {
          fontSize: '11px',
          color: '#94a3b8',
        });

        // Buy Button or MAX badge
        let buyBtnBg: Phaser.GameObjects.Rectangle;
        let buyBtnTxt: Phaser.GameObjects.Text;

        if (item.isMax) {
          buyBtnBg = this.add.rectangle(cardW / 2 - 110, iy, 150, 42, 0x064e3b, 1);
          buyBtnBg.setStrokeStyle(1.5, 0x10b981);
          buyBtnTxt = this.add.text(cardW / 2 - 110, iy, '✅ COMPRADO', {
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#34d399',
          }).setOrigin(0.5);
        } else {
          const canAfford = shop.crystals >= item.cost;
          const btnColor = canAfford ? 0xd97706 : 0x334155;
          const strokeColor = canAfford ? 0xfde047 : 0x475569;

          buyBtnBg = this.add.rectangle(cardW / 2 - 110, iy, 150, 42, btnColor, 1);
          buyBtnBg.setStrokeStyle(1.5, strokeColor);

          if (canAfford) {
            buyBtnBg.setInteractive({ useHandCursor: true });
            buyBtnBg.on('pointerover', () => buyBtnBg.setFillStyle(0xb45309, 1));
            buyBtnBg.on('pointerout', () => buyBtnBg.setFillStyle(0xd97706, 1));
            buyBtnBg.on('pointerdown', item.onBuy);
          }

          const btnLabelText = item.nextLabel ? `${item.nextLabel}\n(${item.cost} 💎)` : `MEJORAR (${item.cost} 💎)`;
          buyBtnTxt = this.add.text(cardW / 2 - 110, iy, btnLabelText, {
            fontSize: '10px',
            fontStyle: 'bold',
            color: canAfford ? '#ffffff' : '#94a3b8',
            align: 'center',
          }).setOrigin(0.5);
        }

        itemsContainer.add([rowBg, itemTitle, itemDesc, buyBtnBg, buyBtnTxt]);
      });
    };

    renderItems();

    // Bottom Close Button
    const closeBtn = this.add.container(0, height / 2 - 45);
    const closeBg = this.add.rectangle(0, 0, 240, 46, 0xd97706, 1);
    closeBg.setStrokeStyle(2, 0xfde047);
    closeBg.setInteractive({ useHandCursor: true });

    const closeTxt = this.add.text(0, 0, '❌ CERRAR TIENDA Y JUGAR', {
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);

    closeBtn.add([closeBg, closeTxt]);

    const closeShopAction = () => {
      SoundSystem.getInstance().playButtonClick();
      container.destroy();
      this.shopModalContainer = undefined;
    };

    closeBg.on('pointerover', () => closeBg.setFillStyle(0xb45309, 1));
    closeBg.on('pointerout', () => closeBg.setFillStyle(0xd97706, 1));
    closeBg.on('pointerdown', closeShopAction);

    // Top-Right X Close Button
    const xBtnBg = this.add.circle(width / 2 - 35, -height / 2 + 35, 20, 0x334155, 0.9);
    xBtnBg.setStrokeStyle(1.5, 0x94a3b8);
    xBtnBg.setInteractive({ useHandCursor: true });
    const xBtnTxt = this.add.text(width / 2 - 35, -height / 2 + 35, '✖', {
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#f8fafc',
    }).setOrigin(0.5);

    xBtnBg.on('pointerover', () => xBtnBg.setFillStyle(0xef4444, 1));
    xBtnBg.on('pointerout', () => xBtnBg.setFillStyle(0x334155, 0.9));
    xBtnBg.on('pointerdown', closeShopAction);

    container.add([backdrop, screenFrame, title, subtitle, crystalText, itemsContainer, closeBtn, xBtnBg, xBtnTxt]);
  }

  private createPlanetCard(
    x: number,
    y: number,
    w: number,
    h: number,
    planet: PlanetConfig,
    planetNum: number,
    isUnlocked: boolean
  ): void {
    const cardBg = this.add.rectangle(x, y, w, h, isUnlocked ? (planet.hasBoss ? 0x2e1065 : 0x1e293b) : 0x0f172a, 0.95);
    const borderColor = isUnlocked ? Phaser.Display.Color.HexStringToColor(planet.accentColor).color : 0x334155;
    cardBg.setStrokeStyle(planet.hasBoss ? 2.5 : 2, borderColor);

    if (isUnlocked) {
      cardBg.setInteractive({ useHandCursor: true });
      cardBg.on('pointerover', () => {
        cardBg.setFillStyle(planet.hasBoss ? 0x3b0764 : 0x334155);
      });
      cardBg.on('pointerout', () => {
        cardBg.setFillStyle(planet.hasBoss ? 0x2e1065 : 0x1e293b);
      });
      cardBg.on('pointerdown', () => {
        SoundSystem.getInstance().playButtonClick();
        TutorialModeManager.startGameOrTutorial(this, {
          gameId: 'space_treasure',
          targetScene: 'GameplayScene',
          targetData: { planetIndex: planetNum - 1, unlockedPlanets: this.unlockedPlanets },
          backScene: 'PlanetSelectScene',
          backData: { unlockedPlanets: this.unlockedPlanets },
        });
      });
    }

    // Mini Planet Sphere Graphics on right side
    const planetG = this.add.graphics();
    const planetX = x + w / 2 - 32;
    const planetY = y;
    const planetRadius = 18;

    if (isUnlocked) {
      // Glowing Atmosphere Ring
      planetG.fillStyle(borderColor, 0.25);
      planetG.fillCircle(planetX, planetY, planetRadius + 6);

      // Planet Main Body
      planetG.fillStyle(borderColor, 1);
      planetG.fillCircle(planetX, planetY, planetRadius);
      planetG.lineStyle(1.5, 0xffffff, 0.9);
      planetG.strokeCircle(planetX, planetY, planetRadius);

      // Specular highlight
      planetG.fillStyle(0xffffff, 0.6);
      planetG.fillCircle(planetX - 5, planetY - 6, 5);

      // Planetary Ring if Boss or specific planets
      if (planet.hasBoss || planetNum % 2 === 0) {
        planetG.lineStyle(2, 0xfde047, 0.85);
        planetG.strokeEllipse(planetX, planetY, planetRadius * 2.2, planetRadius * 0.7);
      }
    } else {
      // Dark Locked Sphere
      planetG.fillStyle(0x334155, 1);
      planetG.fillCircle(planetX, planetY, planetRadius);
      planetG.lineStyle(1.5, 0x475569, 1);
      planetG.strokeCircle(planetX, planetY, planetRadius);
    }

    // Number / Level Header
    this.add.text(x - w / 2 + 12, y - h / 2 + 10, `NIVEL ${planetNum}`, {
      fontSize: '10px',
      fontStyle: 'bold',
      color: planet.accentColor,
    });

    if (planet.hasBoss) {
      this.add.text(x + w / 2 - 12, y - h / 2 + 10, '👑 JEFE', {
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#f43f5e',
        backgroundColor: '#4c0519',
        padding: { x: 4, y: 2 },
      }).setOrigin(1, 0);
    }

    // Level Title
    this.add.text(x - w / 2 + 12, y - h / 2 + 25, planet.name, {
      fontSize: '12px',
      fontStyle: 'bold',
      color: isUnlocked ? '#f8fafc' : '#64748b',
    });

    // Subtitle
    this.add.text(x - w / 2 + 12, y - h / 2 + 42, `• ${planet.subtitle}`, {
      fontSize: '10px',
      fontStyle: 'italic',
      color: isUnlocked ? '#38bdf8' : '#475569',
    });

    // Short Description
    this.add.text(x - w / 2 + 12, y - h / 2 + 58, planet.description, {
      fontSize: '9.5px',
      color: isUnlocked ? '#94a3b8' : '#334155',
      wordWrap: { width: w - 68 },
    });

    // Status Badge at bottom
    let statusText = '🔒 BLOQUEADO';
    let statusColor = '#64748b';

    if (isUnlocked) {
      if (planetNum < this.unlockedPlanets) {
        statusText = 'COMPLETADO ⭐⭐⭐';
        statusColor = '#10b981';
      } else {
        statusText = planet.hasBoss ? '⚔️ ENFRENTAR JEFE' : '▶ EXPLORAR';
        statusColor = planet.hasBoss ? '#f43f5e' : '#38bdf8';
      }
    }

    this.add.text(x - w / 2 + 12, y + h / 2 - 18, statusText, {
      fontSize: '10px',
      fontStyle: 'bold',
      color: statusColor,
    });
  }
}

