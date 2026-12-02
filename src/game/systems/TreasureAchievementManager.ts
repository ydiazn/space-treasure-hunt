export interface TreasureAchievement {
  id: string;
  threshold: number;
  title: string;
  description: string;
  icon: string;
  accentHex: string;
  accentColor: number;
}

export const TREASURE_ACHIEVEMENTS: readonly TreasureAchievement[] = [
  {
    id: 'first_treasure',
    threshold: 1,
    title: 'PRIMER TESORO',
    description: '¡Recogiste tu primer cristal cósmico!',
    icon: '🌟',
    accentHex: '#fde047',
    accentColor: 0xfde047,
  },
  {
    id: 'planet_hunter',
    threshold: 3,
    title: 'EXPLORADOR ESTELAR',
    description: '3 tesoros cósmicos recolectados',
    icon: '🏅',
    accentHex: '#38bdf8',
    accentColor: 0x38bdf8,
  },
  {
    id: 'treasure_collector',
    threshold: 6,
    title: 'CAZATESOROS',
    description: '6 tesoros espaciales acumulados',
    icon: '🏆',
    accentHex: '#facc15',
    accentColor: 0xfacc15,
  },
  {
    id: 'cosmic_champion',
    threshold: 10,
    title: 'CAMPEÓN CÓSMICO',
    description: '10 tesoros brillantes en tu bóveda',
    icon: '👑',
    accentHex: '#f472b6',
    accentColor: 0xf472b6,
  },
  {
    id: 'diamond_guardian',
    threshold: 15,
    title: 'GUARDIÁN DE DIAMANTES',
    description: '15 tesoros cósmicos encontrados',
    icon: '💎',
    accentHex: '#22d3ee',
    accentColor: 0x22d3ee,
  },
  {
    id: 'galactic_ace',
    threshold: 25,
    title: 'AS GALÁCTICO',
    description: '25 tesoros espaciales descubiertos',
    icon: '🚀',
    accentHex: '#4ade80',
    accentColor: 0x4ade80,
  },
  {
    id: 'omega_legend',
    threshold: 40,
    title: 'LEYENDA OMEGA',
    description: '¡Todos los 40 tesoros de la expedición!',
    icon: '✨',
    accentHex: '#fb923c',
    accentColor: 0xfb923c,
  },
];

export class TreasureAchievementManager {
  private static instance: TreasureAchievementManager;

  private treasuresCollected = 0;
  private unlockedIds: Set<string> = new Set();

  private constructor() {}

  public static getInstance(): TreasureAchievementManager {
    if (!TreasureAchievementManager.instance) {
      TreasureAchievementManager.instance = new TreasureAchievementManager();
    }
    return TreasureAchievementManager.instance;
  }

  public reset(): void {
    this.treasuresCollected = 0;
    this.unlockedIds.clear();
  }

  public recordTreasureCollected(): TreasureAchievement[] {
    this.treasuresCollected += 1;
    const newlyUnlocked: TreasureAchievement[] = [];

    for (const ach of TREASURE_ACHIEVEMENTS) {
      if (this.treasuresCollected >= ach.threshold && !this.unlockedIds.has(ach.id)) {
        this.unlockedIds.add(ach.id);
        newlyUnlocked.push(ach);
      }
    }

    return newlyUnlocked;
  }

  public getCollectedCount(): number {
    return this.treasuresCollected;
  }

  public getUnlockedCount(): number {
    return this.unlockedIds.size;
  }

  public isUnlocked(id: string): boolean {
    return this.unlockedIds.has(id);
  }

  public getAllAchievements(): readonly TreasureAchievement[] {
    return TREASURE_ACHIEVEMENTS;
  }

  public getNextAchievement(): TreasureAchievement | undefined {
    return TREASURE_ACHIEVEMENTS.find((ach) => !this.unlockedIds.has(ach.id));
  }
}
