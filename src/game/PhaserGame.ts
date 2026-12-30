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
import { PerformanceManager } from './performance/PerformanceManager';
import { PerformanceMonitor } from './performance/PerformanceMonitor';

export function createPhaserGame(
  containerId: string,
  initialSceneKey = 'WelcomeScene'
): Phaser.Game {
  const caps = PerformanceManager.getCapabilities();
  const profile = PerformanceManager.getProfile();
  const isMobile = caps.isMobile;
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
    fps: {
      target: profile.targetFps,
      smoothStep: false,
    },
    audio: {
      noAudio: true,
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
      antialias: profile.tier === 'HIGH' && !isMobile,
      pixelArt: false,
      roundPixels: isMobile || profile.tier === 'LOW',
      desynchronized: true,
      powerPreference: isMobile || profile.tier === 'LOW' ? 'low-power' : 'high-performance',
      batchSize: isMobile ? 2048 : 4096,
    },
  };

  const game = new Phaser.Game(config);
  game.registry.set('initialSceneKey', initialSceneKey);
  game.registry.set('bootReady', false);
  AchievementManager.registerPhaserGame(game);

  let activeProfile = profile;
  const unsubQuality = PerformanceManager.subscribe((nextProfile) => {
    activeProfile = nextProfile;
    if (game.loop) {
      game.loop.targetFps = nextProfile.targetFps;
    }
  });

  let stepStart = 0;
  let renderStart = 0;
  let lastRenderStamp = 0;
  game.events.on(Phaser.Core.Events.PRE_STEP, () => {
    if (!game.scene) return;
    const active = game.scene.getScenes(true);
    if (active.length === 0) return;
    stepStart = performance.now();
    PerformanceMonitor.beginFrame(stepStart);
  });
  game.events.on(Phaser.Core.Events.POST_STEP, () => {
    if (stepStart > 0) {
      PerformanceMonitor.recordSimTime(performance.now() - stepStart);
    }
  });
  game.events.on(Phaser.Core.Events.PRE_RENDER, () => {
    renderStart = performance.now();
  });
  game.events.on(Phaser.Core.Events.POST_RENDER, () => {
    if (renderStart > 0) {
      const now = performance.now();
      PerformanceMonitor.recordRenderTime(now - renderStart);
      const active = game.scene ? game.scene.getScenes(true) : [];
      let objCount = 0;
      for (let i = 0; i < active.length; i++) {
        objCount += active[i].children?.length ?? 0;
      }
      PerformanceMonitor.endFrame(objCount);
      lastRenderStamp = now;
      stepStart = 0;
      renderStart = 0;
    }
    void activeProfile;
    void lastRenderStamp;
  });
  game.events.once(Phaser.Core.Events.DESTROY, () => {
    unsubQuality();
    AchievementManager.unregisterPhaserGame(game);
  });

  return game;
}
