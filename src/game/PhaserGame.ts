import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { WelcomeScene } from './scenes/WelcomeScene';
import { AnaglyphCheckScene } from './scenes/AnaglyphCheckScene';
import { TutorialScene } from './scenes/TutorialScene';
import { PlanetSelectScene } from './scenes/PlanetSelectScene';
import { GameplayScene } from './scenes/GameplayScene';
import { SessionCompleteScene } from './scenes/SessionCompleteScene';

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
      AnaglyphCheckScene,
      TutorialScene,
      PlanetSelectScene,
      GameplayScene,
      SessionCompleteScene,
    ],
    render: {
      antialias: true,
      pixelArt: false,
    },
  };

  return new Phaser.Game(config);
}
