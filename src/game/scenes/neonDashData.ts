export type DashGameMode = 'CUBE' | 'SHIP' | 'UFO' | 'WAVE';

export type DashBgStyle =
  | 'city'
  | 'highway'
  | 'glacier'
  | 'reactor'
  | 'void'
  | 'hex'
  | 'armada'
  | 'omega';

export type DashObstacleType =
  | 'spike'
  | 'spike_tall'
  | 'spike_mini'
  | 'spike_ceiling'
  | 'block'
  | 'bounce_block'
  | 'pillar'
  | 'saw'
  | 'laser_beam'
  | 'crystal_wall'
  | 'pad'
  | 'pad_mini'
  | 'pad_ceiling'
  | 'orb'
  | 'orb_high'
  | 'orb_gravity'
  | 'orb_dash'
  | 'portal_ship'
  | 'portal_cube'
  | 'portal_ufo'
  | 'portal_wave'
  | 'portal_speed'
  | 'portal_slow'
  | 'portal_gravity_up'
  | 'portal_gravity_down'
  | 'star';

export interface DashObstacle {
  x: number;
  y: number;
  w: number;
  h: number;
  type: DashObstacleType;
  active: boolean;
  triggered?: boolean;
  baseY?: number;
  oscAmp?: number;
  oscSpeed?: number;
  oscPhase?: number;
  speedValue?: number;
}

export interface DashLevelTheme {
  level: number;
  name: string;
  shortName: string;
  subtitle: string;
  difficulty: string;
  features: string;
  bgStyle: DashBgStyle;
  skyTop: number;
  skyBottom: number;
  mountainColor: number;
  gridColor: number;
  accentColor: number;
  accentHex: string;
  railColor: number;
  groundFill: number;
  baseSpeed: number;
}

export const DASH_GROUND_Y = 505;
export const DASH_CEILING_Y = 68;

export const DASH_LEVEL_THEMES: DashLevelTheme[] = [
  {
    level: 1,
    name: 'Nivel 1: Stereo Cyber',
    shortName: 'Stereo Cyber',
    subtitle: 'Metrópoli Neón & Pads',
    difficulty: 'INICIACIÓN',
    features: 'Pinchos • Bloque Rebote • Láser • Nave',
    bgStyle: 'city',
    skyTop: 0x091636,
    skyBottom: 0x040916,
    mountainColor: 0x0e244c,
    gridColor: 0x0ea5e9,
    accentColor: 0x38bdf8,
    accentHex: '#38bdf8',
    railColor: 0x06b6d4,
    groundFill: 0x051124,
    baseSpeed: 355,
  },
  {
    level: 2,
    name: 'Nivel 2: Back on Track',
    shortName: 'Back on Track',
    subtitle: 'Autopista Orbital',
    difficulty: 'VELOCIDAD',
    features: 'Súper Orbes • Bloques Rebote • Nave',
    bgStyle: 'highway',
    skyTop: 0x220c3c,
    skyBottom: 0x080514,
    mountainColor: 0x311152,
    gridColor: 0xc026d3,
    accentColor: 0xe879f9,
    accentHex: '#e879f9',
    railColor: 0xd946ef,
    groundFill: 0x130722,
    baseSpeed: 390,
  },
  {
    level: 3,
    name: 'Nivel 3: Polargeist Neon',
    shortName: 'Polargeist Neon',
    subtitle: 'Glaciar Aurora',
    difficulty: 'AVANZADO',
    features: 'Sierras • Aurora Láser • Portal Turbo',
    bgStyle: 'glacier',
    skyTop: 0x062620,
    skyBottom: 0x030b0d,
    mountainColor: 0x0b3b31,
    gridColor: 0x10b981,
    accentColor: 0x34d399,
    accentHex: '#34d399',
    railColor: 0x10b981,
    groundFill: 0x041915,
    baseSpeed: 420,
  },
  {
    level: 4,
    name: 'Nivel 4: Electroman Master',
    shortName: 'Electroman Master',
    subtitle: 'Reactor Volcánico',
    difficulty: 'INSANE',
    features: 'Muros Cristal • Dash Orbs • Sierras',
    bgStyle: 'reactor',
    skyTop: 0x2e0b16,
    skyBottom: 0x0a0409,
    mountainColor: 0x451221,
    gridColor: 0xf43f5e,
    accentColor: 0xfb923c,
    accentHex: '#fb923c',
    railColor: 0xf97316,
    groundFill: 0x19060c,
    baseSpeed: 450,
  },
  {
    level: 5,
    name: 'Nivel 5: Gravity Flux',
    shortName: 'Gravity Flux',
    subtitle: 'Vacío Gravitacional',
    difficulty: 'ÉPICO',
    features: 'Gravedad Invertida • Mini Pads • Techo',
    bgStyle: 'void',
    skyTop: 0x161242,
    skyBottom: 0x060417,
    mountainColor: 0x231b63,
    gridColor: 0x818cf8,
    accentColor: 0xa78bfa,
    accentHex: '#a78bfa',
    railColor: 0x6366f1,
    groundFill: 0x0c0926,
    baseSpeed: 430,
  },
  {
    level: 6,
    name: 'Nivel 6: Laser Wave',
    shortName: 'Laser Wave',
    subtitle: 'Matriz Hexagonal',
    difficulty: 'DIFÍCIL+',
    features: 'Wave • Chrono Slow • Muros Rompibles',
    bgStyle: 'hex',
    skyTop: 0x06291e,
    skyBottom: 0x020c0a,
    mountainColor: 0x0c4230,
    gridColor: 0x22d3ee,
    accentColor: 0x4ade80,
    accentHex: '#4ade80',
    railColor: 0x2dd4bf,
    groundFill: 0x041a14,
    baseSpeed: 435,
  },
  {
    level: 7,
    name: 'Nivel 7: Cyber UFO',
    shortName: 'Cyber UFO',
    subtitle: 'Flota Orbital Alien',
    difficulty: 'DEMON LITE',
    features: 'UFO • Láseres • Dash Cristal',
    bgStyle: 'armada',
    skyTop: 0x2c1406,
    skyBottom: 0x0b0503,
    mountainColor: 0x47210a,
    gridColor: 0xf59e0b,
    accentColor: 0xfacc15,
    accentHex: '#facc15',
    railColor: 0xeab308,
    groundFill: 0x1a0c04,
    baseSpeed: 445,
  },
  {
    level: 8,
    name: 'Nivel 8: Omega Geometry',
    shortName: 'Omega Geometry',
    subtitle: 'Núcleo Omega',
    difficulty: 'DEMON',
    features: '4 Modos • Muros Cristal • Súper Orbes',
    bgStyle: 'omega',
    skyTop: 0x2d0724,
    skyBottom: 0x09020a,
    mountainColor: 0x4a0c3b,
    gridColor: 0xf43f5e,
    accentColor: 0xf472b6,
    accentHex: '#f472b6',
    railColor: 0xec4899,
    groundFill: 0x1a0415,
    baseSpeed: 460,
  },
];

export function buildDashLevel(levelNum: number): { obstacles: DashObstacle[]; levelLength: number } {
  const obstacles: DashObstacle[] = [];
  const gY = DASH_GROUND_Y;
  const cY = DASH_CEILING_Y;

  const addSpike = (x: number, yBase = gY) =>
    obstacles.push({ x, y: yBase - 34, w: 32, h: 34, type: 'spike', active: true });
  const addDoubleSpike = (x: number, yBase = gY) => {
    addSpike(x, yBase);
    addSpike(x + 31, yBase);
  };
  const addTripleSpike = (x: number, yBase = gY) => {
    obstacles.push({ x, y: yBase - 34, w: 28, h: 34, type: 'spike', active: true });
    obstacles.push({ x: x + 28, y: yBase - 34, w: 28, h: 34, type: 'spike', active: true });
    obstacles.push({ x: x + 56, y: yBase - 34, w: 28, h: 34, type: 'spike', active: true });
  };
  const addMiniSpikeCluster = (x: number, count = 3, yBase = gY) => {
    for (let i = 0; i < count; i++) {
      obstacles.push({
        x: x + i * 22,
        y: yBase - 20,
        w: 22,
        h: 20,
        type: 'spike_mini',
        active: true,
      });
    }
  };
  const addTallSpike = (x: number, yBase = gY) =>
    obstacles.push({ x, y: yBase - 50, w: 32, h: 50, type: 'spike_tall', active: true });
  const addCeilingSpike = (x: number, yTop = cY) =>
    obstacles.push({ x, y: yTop, w: 32, h: 34, type: 'spike_ceiling', active: true });
  const addCeilingDoubleSpike = (x: number, yTop = cY) => {
    addCeilingSpike(x, yTop);
    addCeilingSpike(x + 31, yTop);
  };
  const addCeilingTripleSpike = (x: number, yTop = cY) => {
    obstacles.push({ x, y: yTop, w: 28, h: 34, type: 'spike_ceiling', active: true });
    obstacles.push({ x: x + 28, y: yTop, w: 28, h: 34, type: 'spike_ceiling', active: true });
    obstacles.push({ x: x + 56, y: yTop, w: 28, h: 34, type: 'spike_ceiling', active: true });
  };
  const addBlock = (x: number, y: number, w: number, h = 24) =>
    obstacles.push({ x, y, w, h, type: 'block', active: true });
  const addBounceBlock = (x: number, y: number, w = 86, h = 24) =>
    obstacles.push({ x, y, w, h, type: 'bounce_block', active: true });
  const addPillar = (x: number, h: number, w = 54) =>
    obstacles.push({ x, y: gY - h, w, h, type: 'pillar', active: true });
  const addCeilingPillar = (x: number, h: number, w = 54) =>
    obstacles.push({ x, y: cY, w, h, type: 'pillar', active: true });
  const addLaserBeam = (x: number, y: number, h = 110, w = 22) =>
    obstacles.push({ x: x - w / 2, y, w, h, type: 'laser_beam', active: true });
  const addCrystalWall = (x: number, y: number, h = 130, w = 28) =>
    obstacles.push({ x, y, w, h, type: 'crystal_wall', active: true });
  const addPad = (x: number, yBase = gY) =>
    obstacles.push({ x, y: yBase - 14, w: 42, h: 14, type: 'pad', active: true, triggered: false });
  const addPadMini = (x: number, yBase = gY) =>
    obstacles.push({ x, y: yBase - 12, w: 38, h: 12, type: 'pad_mini', active: true, triggered: false });
  const addCeilingPad = (x: number, yTop = cY) =>
    obstacles.push({ x, y: yTop, w: 42, h: 14, type: 'pad_ceiling', active: true, triggered: false });
  const addOrb = (x: number, centerY: number) =>
    obstacles.push({ x: x - 19, y: centerY - 19, w: 38, h: 38, type: 'orb', active: true, triggered: false });
  const addOrbHigh = (x: number, centerY: number) =>
    obstacles.push({ x: x - 20, y: centerY - 20, w: 40, h: 40, type: 'orb_high', active: true, triggered: false });
  const addOrbGravity = (x: number, centerY: number) =>
    obstacles.push({ x: x - 19, y: centerY - 19, w: 38, h: 38, type: 'orb_gravity', active: true, triggered: false });
  const addOrbDash = (x: number, centerY: number) =>
    obstacles.push({ x: x - 20, y: centerY - 20, w: 40, h: 40, type: 'orb_dash', active: true, triggered: false });
  const addSaw = (x: number, centerY: number, size = 46, oscAmp = 0, oscSpeed = 0, oscPhase = 0) =>
    obstacles.push({
      x: x - size / 2,
      y: centerY - size / 2,
      w: size,
      h: size,
      type: 'saw',
      active: true,
      baseY: centerY - size / 2,
      oscAmp,
      oscSpeed,
      oscPhase,
    });
  const addPortal = (
    x: number,
    centerY: number,
    type:
      | 'portal_ship'
      | 'portal_cube'
      | 'portal_ufo'
      | 'portal_wave'
      | 'portal_speed'
      | 'portal_slow'
      | 'portal_gravity_up'
      | 'portal_gravity_down',
    speedValue = 1.24
  ) =>
    obstacles.push({
      x: x - 23,
      y: centerY - 56,
      w: 46,
      h: 112,
      type,
      active: true,
      triggered: false,
      speedValue,
    });
  const addStar = (x: number, centerY: number) =>
    obstacles.push({ x: x - 17, y: centerY - 17, w: 34, h: 34, type: 'star', active: true });

  if (levelNum === 1) {
    // NIVEL 1: STEREO CYBER (Metrópoli Neón - Onboarding fluido con Bloque Rebote y Láser)
    addSpike(680);
    addMiniSpikeCluster(1020, 3);
    addDoubleSpike(1380);

    addPillar(1750, 46, 62);
    addBounceBlock(1960, gY - 62, 94, 24);
    addBlock(2140, gY - 135, 165);
    addStar(2220, gY - 175);

    addPad(2540);
    addTripleSpike(2600);
    addBlock(2680, gY - 115, 175);
    addSpike(2810, gY - 115);

    addDoubleSpike(3260);
    addPortal(3640, gY - 110, 'portal_ship');

    addPillar(3980, 105, 58);
    addLaserBeam(4260, cY, 120);
    addStar(4440, gY - 220);
    addPillar(4600, 118, 58);
    addCeilingPillar(4880, 100, 58);

    addPortal(5140, gY - 85, 'portal_cube');
    addMiniSpikeCluster(5500, 3);
    addOrbHigh(5810, gY - 76);
    addTallSpike(5870);
    addStar(5925, gY - 210);
    addDoubleSpike(6280);

    return { obstacles, levelLength: 6680 };
  }

  if (levelNum === 2) {
    // NIVEL 2: BACK ON TRACK (Autopista Orbital - Bloques Escalados & Súper Orbes)
    addDoubleSpike(660);
    addTallSpike(1020);

    addPad(1340);
    addTripleSpike(1430);
    addBlock(1580, gY - 125, 110, 22);
    addOrb(1745, gY - 170);
    addBlock(1835, gY - 165, 175);
    addStar(1920, gY - 210);

    addBounceBlock(2260, gY - 64, 90, 22);
    addSpike(2385);
    addPillar(2470, 68, 64);

    addPortal(2820, gY - 115, 'portal_ship');
    addSaw(3160, gY - 195, 48);
    addLaserBeam(3430, cY, 130);
    addPillar(3430, 105, 56);
    addSaw(3740, gY - 255, 46);
    addStar(3960, gY - 170);
    addPillar(4160, 130, 56);
    addCeilingPillar(4440, 125, 56);

    addPortal(4740, gY - 85, 'portal_cube');
    addPortal(5100, gY - 75, 'portal_speed', 1.18);
    addMiniSpikeCluster(5460, 4);
    addDoubleSpike(5820);
    addOrbHigh(6120, gY - 76);
    addTripleSpike(6160);
    addStar(6260, gY - 188);
    addTallSpike(6640);

    return { obstacles, levelLength: 7050 };
  }

  if (levelNum === 3) {
    // NIVEL 3: POLARGEIST NEON (Glaciar Aurora - Sierras Oscilantes & Láseres)
    addTallSpike(640);
    addOrb(960, gY - 76);
    addTripleSpike(980);

    addPillar(1360, 48, 60);
    addBlock(1535, gY - 102, 92, 22);
    addPillar(1740, 134, 68);
    addStar(1774, gY - 178);
    addBounceBlock(2060, gY - 62, 92, 24);
    addTallSpike(2210);

    addSaw(2560, gY - 95, 46, 48, 3.2, 0);
    addMiniSpikeCluster(2900, 4);
    addSaw(3220, gY - 110, 48, 55, 3.6, Math.PI * 0.8);

    addPortal(3580, gY - 120, 'portal_ship');
    addPortal(3780, gY - 160, 'portal_speed', 1.22);
    addSaw(4120, gY - 210, 48, 65, 3.5, 0);
    addPillar(4460, 145, 54);
    addLaserBeam(4487, cY, 118);
    addStar(4760, gY - 265);
    addSaw(5040, gY - 175, 50, 70, 3.8, 1.4);

    addPortal(5380, gY - 90, 'portal_cube');
    addPortal(5560, gY - 75, 'portal_speed', 1.0);
    addDoubleSpike(5940);
    addPad(6280);
    addOrbHigh(6510, gY - 145);
    addStar(6620, gY - 230);
    addTripleSpike(6510);
    addDoubleSpike(7020);

    return { obstacles, levelLength: 7480 };
  }

  if (levelNum === 4) {
    // NIVEL 4: ELECTROMAN MASTER (Reactor Volcánico - Muros de Cristal Rompibles & Turbo)
    addOrb(650, gY - 76);
    addTripleSpike(670);
    addPad(1010);
    addBlock(1155, gY - 125, 185);
    addSpike(1300, gY - 125);
    addStar(1195, gY - 195);

    // Dash Orb shattering a Crystal Wall!
    addOrbDash(1540, gY - 76);
    addCrystalWall(1640, gY - 140, 140, 28);
    addDoubleSpike(1590);

    addPortal(1940, gY - 75, 'portal_speed', 1.22);
    addTallSpike(2260);
    addBlock(2540, gY - 78, 110, 24);
    addSaw(2820, gY - 135, 46, 52, 4.0, 0);
    addMiniSpikeCluster(3120, 4);
    addTallSpike(3440);

    addPortal(3760, gY - 125, 'portal_ship');
    addLaserBeam(4080, cY, 150);
    addPillar(4340, 150, 56);
    addSaw(4640, gY - 210, 48, 72, 4.2, 0.5);
    addCeilingPillar(4960, 125, 56);
    addPillar(4960, 130, 56);
    addStar(5220, gY - 215);
    addSaw(5480, gY - 190, 50, 70, 4.4, 2.2);

    addPortal(5840, gY - 90, 'portal_cube');
    addDoubleSpike(6260);
    addOrb(6580, gY - 76);
    addTripleSpike(6610);
    addOrbHigh(6800, gY - 115);
    addTripleSpike(6865);
    addStar(6930, gY - 208);
    addBounceBlock(7340, gY - 62, 92, 24);
    addTallSpike(7500);
    addDoubleSpike(7820);

    return { obstacles, levelLength: 8240 };
  }

  if (levelNum === 5) {
    // NIVEL 5: GRAVITY FLUX (Vacío Gravitacional - Techos, Mini Pads & Láser)
    addSpike(640);
    addOrbGravity(950, gY - 76);
    addTripleSpike(965);

    // Inverted Ceiling Run
    addCeilingSpike(1480);
    addCeilingDoubleSpike(1820);
    addCeilingPad(2140);
    addCeilingTripleSpike(2210);
    addStar(2285, cY + 185);
    addPortal(2620, gY - 210, 'portal_gravity_down');

    // Pink Mini Pads & Elevated Block + Inverted Ship with Laser
    addPadMini(3040);
    addDoubleSpike(3120);
    addBlock(3350, gY - 88, 110, 22);
    addTallSpike(3555);
    addPortal(3880, gY - 120, 'portal_ship');
    addPortal(4160, gY - 220, 'portal_gravity_up');
    addLaserBeam(4485, cY, 124);
    addPillar(4460, 110, 56);
    addStar(4760, gY - 215);
    addPortal(5040, gY - 220, 'portal_gravity_down');
    addPortal(5220, gY - 90, 'portal_cube');

    // Finale Dual Gravity Orb Swap
    addOrbGravity(5640, gY - 76);
    addTripleSpike(5660);
    addCeilingSpike(6080);
    addOrbGravity(6420, cY + 76);
    addCeilingTripleSpike(6440);
    addStar(6580, gY - 210);
    addDoubleSpike(6960);

    return { obstacles, levelLength: 7420 };
  }

  if (levelNum === 6) {
    // NIVEL 6: LASER WAVE (Matriz Hexagonal - Wave, Chrono Slow & Muros Rompibles)
    addTallSpike(650);
    addOrbDash(980, gY - 76);
    addCrystalWall(1075, gY - 135, 135, 28);
    addSpike(1015);
    addSpike(1047);
    addSpike(1110);
    addStar(1175, gY - 84);

    // Wave Mode Zig-Zag + Chrono Slow + Laser Gates
    addPortal(1560, gY - 120, 'portal_wave');
    addPillar(1880, 165, 52);
    addLaserBeam(2186, cY, 175);
    addSaw(2440, gY - 220, 48);
    addPortal(2680, gY - 220, 'portal_slow', 0.78);
    addCeilingPillar(2960, 145, 52);
    addPillar(2960, 130, 52);
    addStar(3220, gY - 220);
    addLaserBeam(3486, cY, 165);
    addPillar(3720, 165, 52);
    addPortal(4020, gY - 90, 'portal_cube');
    addPortal(4160, gY - 90, 'portal_speed', 1.0);

    // Pad + High Dash Orb smashing floating Crystal Wall
    addPad(4560);
    addOrbDash(4715, gY - 185);
    addCrystalWall(4805, gY - 255, 120, 26);
    addBlock(4850, gY - 135, 160);
    addStar(4930, gY - 190);
    addDoubleSpike(5320);

    // Wave Finale
    addPortal(5660, gY - 130, 'portal_wave');
    addSaw(5980, gY - 160, 48, 55, 3.4, 0);
    addCeilingPillar(6280, 140, 54);
    addPillar(6280, 125, 54);
    addStar(6540, gY - 290);
    addPortal(6840, gY - 90, 'portal_cube');
    addTallSpike(7220);

    return { obstacles, levelLength: 7650 };
  }

  if (levelNum === 7) {
    // NIVEL 7: CYBER UFO (Flota Orbital - UFO, Láseres & Súper Orbes)
    addDoubleSpike(660);
    addPadMini(1000);
    addBlock(1140, gY - 96, 140, 22);
    addTallSpike(1520);

    // UFO Mode Gauntlet
    addPortal(1860, gY - 120, 'portal_ufo');
    addPillar(2220, 130, 56);
    addStar(2248, gY - 210);
    addLaserBeam(2568, cY, 140);
    addPillar(2540, 95, 56);
    addSaw(2880, gY - 210, 48, 55, 3.2, 0);
    addCeilingPillar(3220, 130, 56);
    addPillar(3220, 130, 56);

    // Gravity Flip inside UFO!
    addPortal(3540, gY - 210, 'portal_gravity_up');
    addSaw(3880, gY - 190, 46);
    addStar(4160, gY - 165);
    addPortal(4420, gY - 210, 'portal_gravity_down');

    // Turbo Cube + Crystal Smash + High Orb Climax
    addPortal(4760, gY - 90, 'portal_cube');
    addPortal(5120, gY - 75, 'portal_speed', 1.2);
    addOrbDash(5480, gY - 76);
    addCrystalWall(5575, gY - 135, 135, 28);
    addSpike(5515);
    addSpike(5547);
    addSpike(5610);
    addPad(5960);
    addOrbHigh(6180, gY - 150);
    addStar(6300, gY - 240);
    addTripleSpike(6190);
    addDoubleSpike(6640);
    addTallSpike(7000);

    return { obstacles, levelLength: 7460 };
  }

  // NIVEL 8: OMEGA GEOMETRY (Núcleo Omega - 4 Modos, Chrono Slow, Muros Cristal, Láser)
  addTallSpike(640);
  addOrbHigh(960, gY - 76);
  addTripleSpike(985);
  addOrbGravity(1230, gY - 135);
  addCeilingPad(1660);
  addCeilingTripleSpike(1730);
  addPortal(2140, gY - 220, 'portal_gravity_down');

  // UFO -> Wave Chrono Slow
  addPortal(2460, gY - 120, 'portal_ufo');
  addLaserBeam(2827, cY, 140);
  addPillar(2800, 120, 54);
  addSaw(3120, gY - 210, 48, 65, 3.8, 0);
  addStar(3380, gY - 260);
  addPortal(3640, gY - 130, 'portal_wave');
  addPortal(3820, gY - 130, 'portal_slow', 0.8);
  addPillar(4120, 175, 52);
  addLaserBeam(4426, cY, 175);
  addPillar(4680, 165, 52);
  addStar(4940, gY - 290);

  // Turbo Ship Weave
  addPortal(5220, gY - 130, 'portal_ship');
  addPortal(5400, gY - 130, 'portal_speed', 1.24);
  addSaw(5760, gY - 205, 50, 72, 4.3, 0);
  addCeilingPillar(6120, 135, 56);
  addPillar(6120, 125, 56);
  addSaw(6460, gY - 200, 48, 68, 4.4, 1.5);

  // Cube Dash Climax + Crystal Shatter + Bounce Finale
  addPortal(6840, gY - 90, 'portal_cube');
  addPortal(7020, gY - 90, 'portal_speed', 1.05);
  addPadMini(7420);
  addOrbDash(7570, gY - 108);
  addCrystalWall(7670, gY - 170, 155, 28);
  addSpike(7605);
  addSpike(7637);
  addSpike(7705);
  addStar(7850, gY - 118);
  addBounceBlock(8160, gY - 64, 90, 22);
  addTallSpike(8340);
  addDoubleSpike(8640);

  return { obstacles, levelLength: 9080 };
}
