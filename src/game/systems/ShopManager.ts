import { TreasureAchievementManager } from './TreasureAchievementManager';

export class ShopManager {
  private static instance: ShopManager;

  public crystals: number = 300; // Base starting crystals for shop
  public healthLevel: number = 0; // Max 4 (+20 HP each)
  public laserLevel: number = 0; // Max 5 (+1 damage each)
  public shieldStart: boolean = false; // Buyable initial shield
  public speedLevel: number = 0; // Max 3 (+15% speed each)
  public coolingLevel: number = 0; // Max 2 (+5 max continuous laser shots)

  private constructor() {}

  public static getInstance(): ShopManager {
    if (!ShopManager.instance) {
      ShopManager.instance = new ShopManager();
    }
    return ShopManager.instance;
  }

  public resetProgress(): void {
    this.crystals = 300;
    this.healthLevel = 0;
    this.laserLevel = 0;
    this.shieldStart = false;
    this.speedLevel = 0;
    this.coolingLevel = 0;
    TreasureAchievementManager.getInstance().reset();
  }

  public addCrystals(amount: number): void {
    this.crystals += Math.max(0, amount);
  }

  public spendCrystals(amount: number): boolean {
    if (this.crystals >= amount) {
      this.crystals -= amount;
      return true;
    }
    return false;
  }

  public getMaxHp(): number {
    return 100 + this.healthLevel * 20;
  }

  public getLaserDamage(): number {
    return 1 + this.laserLevel;
  }

  public getSpeedMultiplier(): number {
    return 1.0 + this.speedLevel * 0.15;
  }

  public getMaxShotsBeforeOverheat(): number {
    return 10 + this.coolingLevel * 5;
  }

  // Cost getters
  public getHealthUpgradeCost(): number {
    const costs = [120, 250, 400, 600];
    return costs[this.healthLevel] ?? 9999;
  }

  public getLaserUpgradeCost(): number {
    const costs = [150, 300, 500, 800, 1200];
    return costs[this.laserLevel] ?? 9999;
  }

  public getShieldCost(): number {
    return 200;
  }

  public getSpeedCost(): number {
    const costs = [100, 200, 350];
    return costs[this.speedLevel] ?? 9999;
  }

  public getCoolingCost(): number {
    const costs = [180, 320];
    return costs[this.coolingLevel] ?? 9999;
  }
}
