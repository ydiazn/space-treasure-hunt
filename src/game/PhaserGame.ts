import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { WelcomeScene } from './scenes/WelcomeScene';
import { AnaglyphCheckScene } from './scenes/AnaglyphCheckScene';
import { TutorialScene } from './scenes/TutorialScene';
import { ControlsTutorialScene } from './scenes/ControlsTutorialScene';
import { PlanetSelectScene } from './scenes/PlanetSelectScene';
import { GameplayScene } from './scenes/GameplayScene';
import { SessionCompleteScene } from './scenes/SessionCompleteScene';
import { EndingCinematicScene } from './scenes/EndingCinematicScene';
import { XGalagaWelcomeScene } from './scenes/XGalagaWelcomeScene';
import { XGalagaScene } from './scenes/XGalagaScene';
import { ArkanoidWelcomeScene } from './scenes/ArkanoidWelcomeScene';
import { ArkanoidScene } from './scenes/ArkanoidScene';
import { CyberPacWelcomeScene } from './scenes/CyberPacWelcomeScene';
import { CyberPacScene } from './scenes/CyberPacScene';
import { NeonDashWelcomeScene } from './scenes/NeonDashWelcomeScene';
import { NeonDashScene } from './scenes/NeonDashScene';
import { RoadFighterWelcomeScene } from './scenes/RoadFighterWelcomeScene';
import { RoadFighterScene } from './scenes/RoadFighterScene';
import { StickmanDuelistWelcomeScene } from './scenes/StickmanDuelistWelcomeScene';
import { StickmanDuelistTutorialScene } from './scenes/StickmanDuelistTutorialScene';
import { StickmanDuelistScene } from './scenes/StickmanDuelistScene';
import { ParkourWelcomeScene } from './scenes/ParkourWelcomeScene';
import { ParkourScene } from './scenes/ParkourScene';
import { CoreDefenseWelcomeScene } from './scenes/CoreDefenseWelcomeScene';
import { CoreDefenseScene } from './scenes/CoreDefenseScene';
import { CoreDefenseBossScene } from './scenes/CoreDefenseBossScene';
import { BubbleShooterWelcomeScene } from './scenes/BubbleShooterWelcomeScene';
import { BubbleShooterScene } from './scenes/BubbleShooterScene';
import { VoxelCraftWelcomeScene } from './scenes/VoxelCraftWelcomeScene';
import { VoxelCraftScene } from './scenes/VoxelCraftScene';
import { AchievementManager } from './systems/AchievementManager';

export function createPhaserGame(containerId: string): Phaser.Game {
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: containerId,
    width: 1100,
    height: 660,
    backgroundColor: '#0f172a',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [
      BootScene,
      WelcomeScene,
      PlanetSelectScene,
      GameplayScene,
      SessionCompleteScene,
      EndingCinematicScene,
      AnaglyphCheckScene,
      TutorialScene,
      ControlsTutorialScene,
      XGalagaWelcomeScene,
      XGalagaScene,
      ArkanoidWelcomeScene,
      ArkanoidScene,
      CyberPacWelcomeScene,
      CyberPacScene,
      NeonDashWelcomeScene,
      NeonDashScene,
      RoadFighterWelcomeScene,
      RoadFighterScene,
      StickmanDuelistWelcomeScene,
      StickmanDuelistTutorialScene,
      StickmanDuelistScene,
      ParkourWelcomeScene,
      ParkourScene,
      CoreDefenseWelcomeScene,
      CoreDefenseScene,
      CoreDefenseBossScene,
      BubbleShooterWelcomeScene,
      BubbleShooterScene,
      VoxelCraftWelcomeScene,
      VoxelCraftScene,
    ],
    render: {
      antialias: true,
      pixelArt: false,
    },
  };

  const game = new Phaser.Game(config);
  AchievementManager.registerPhaserGame(game);
  return game;
}
