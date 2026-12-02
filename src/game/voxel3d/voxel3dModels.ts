import * as THREE from 'three';
import { TOOL_STATS, VoxelToolTier } from '../scenes/voxelCraftData';
import { CharacterPixelTextures } from './voxel3dTextures';

export interface Miner3DRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  firstPersonArm: THREE.Group;
  pickaxeBladeMat: THREE.MeshStandardMaterial;
  tunicMat: THREE.MeshStandardMaterial;
  headlampLight: THREE.SpotLight;
  headlampTarget: THREE.Object3D;
  updateToolTier: (tier: VoxelToolTier) => void;
  updateTunicColor: (hex: number) => void;
}

/**
 * Builds a blocky Minecraft-proportioned Voxel Miner Hero with yellow safety helmet,
 * headlamp lens, pixel eyes, dichoptic miner tunic with belt, stepped voxel pickaxe,
 * and a first-person held arm/pickaxe rig. Grounded at bottom-center (y = 0 at boots sole).
 */
export function createMiner3DModel(
  tunicHex: number,
  initialTier: VoxelToolTier,
  castShadows: boolean,
  charTextures?: CharacterPixelTextures
): Miner3DRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const bootMat = new THREE.MeshStandardMaterial({ color: 0x3a2e28, roughness: 0.92, metalness: 0.04 });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: charTextures ? 0xffffff : 0x2548ad,
    map: charTextures?.pants ?? null,
    roughness: 0.88,
    metalness: 0.02,
  });
  const tunicMat = new THREE.MeshStandardMaterial({
    color: tunicHex,
    map: charTextures?.tunic ?? null,
    roughness: 0.82,
    metalness: 0.04,
    emissive: new THREE.Color(tunicHex),
    emissiveIntensity: 0.08,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: charTextures ? 0xffffff : 0xe6a87c,
    map: charTextures?.skin ?? null,
    roughness: 0.84,
    metalness: 0.02,
  });
  const helmetMat = new THREE.MeshStandardMaterial({
    color: charTextures ? 0xffffff : 0xfacc15,
    map: charTextures?.helmet ?? null,
    roughness: 0.42,
    metalness: 0.14,
  });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x4a2d1b, roughness: 0.85, metalness: 0.08 });
  const buckleMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.7 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3 });
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.65 });
  const lampLensMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xfff2a6),
    emissiveIntensity: 1.8,
    roughness: 0.12,
  });
  const handleMat = new THREE.MeshStandardMaterial({ color: 0x7c532c, roughness: 0.88, metalness: 0.04 });
  const pickaxeBladeMat = new THREE.MeshStandardMaterial({
    color: TOOL_STATS[initialTier].color,
    emissive: new THREE.Color(TOOL_STATS[initialTier].color),
    emissiveIntensity: initialTier === 'diamond' ? 0.38 : 0.08,
    roughness: 0.32,
    metalness: 0.68,
  });

  // Helper to build a classic Minecraft stepped voxel pickaxe
  const buildVoxelPickaxe = (): THREE.Group => {
    const pickGroup = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.72, 0.065), handleMat);
    handle.position.y = 0.22;
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), handleMat);
    collar.position.y = 0.54;
    const bladeCenter = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.095, 0.4), pickaxeBladeMat);
    bladeCenter.position.set(0, 0.56, 0.0);
    const bladeStepF = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.16), pickaxeBladeMat);
    bladeStepF.position.set(0, 0.49, 0.22);
    const bladeStepB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.16), pickaxeBladeMat);
    bladeStepB.position.set(0, 0.49, -0.22);
    const bladeTipF = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.085, 0.1), pickaxeBladeMat);
    bladeTipF.position.set(0, 0.42, 0.3);
    const bladeTipB = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.085, 0.1), pickaxeBladeMat);
    bladeTipB.position.set(0, 0.42, -0.3);
    pickGroup.add(handle, collar, bladeCenter, bladeStepF, bladeStepB, bladeTipF, bladeTipB);
    return pickGroup;
  };

  // Left & Right Legs (pivoted at hip y = 0.58)
  const makeLeg = (xOffset: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(xOffset, 0.58, 0);
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.44, 0.24), pantsMat);
    thigh.position.y = -0.22;
    thigh.castShadow = castShadows;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.25), bootMat);
    boot.position.set(0, -0.51, 0.0);
    boot.castShadow = castShadows;
    leg.add(thigh, boot);
    return leg;
  };
  const leftLeg = makeLeg(-0.125);
  const rightLeg = makeLeg(0.125);
  bodyPivot.add(leftLeg, rightLeg);

  // Torso (Dichoptic Miner Tunic + Leather Miner Belt & Buckle)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.56, 0.28), tunicMat);
  torso.position.set(0, 0.86, 0);
  torso.castShadow = castShadows;
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.515, 0.09, 0.295), beltMat);
  belt.position.set(0, 0.64, 0);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.305), buckleMat);
  buckle.position.set(0, 0.64, 0);
  bodyPivot.add(torso, belt, buckle);

  // Blocky Miner Head + Yellow Mining Helmet + Front Headlamp
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.37, 0);
  const face = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.42, 0.44), skinMat);
  face.castShadow = castShadows;

  const lEye = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 0.03), eyeMat);
  lEye.position.set(-0.1, 0.01, 0.215);
  const rEye = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 0.03), eyeMat);
  rEye.position.set(0.1, 0.01, 0.215);

  const helmetCrown = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.5), helmetMat);
  helmetCrown.position.set(0, 0.18, 0);
  helmetCrown.castShadow = castShadows;
  const helmetRidge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.46), helmetMat);
  helmetRidge.position.set(0, 0.29, 0);
  const helmetBrim = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.055, 0.56), helmetMat);
  helmetBrim.position.set(0, 0.1, 0.04);
  helmetBrim.castShadow = castShadows;

  const lampBezel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.08), bezelMat);
  lampBezel.position.set(0, 0.2, 0.25);
  const lampLens = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.04), lampLensMat);
  lampLens.position.set(0, 0.2, 0.285);

  const headlampLight = new THREE.SpotLight(0xffefc2, 9, 14, Math.PI / 3.8, 0.72, 1.4);
  headlampLight.position.set(0, 0.2, 0.32);
  const headlampTarget = new THREE.Object3D();
  headlampTarget.position.set(0, -0.25, 6.0);

  headGroup.add(
    face,
    lEye,
    rEye,
    helmetCrown,
    helmetRidge,
    helmetBrim,
    lampBezel,
    lampLens,
    headlampLight,
    headlampTarget
  );
  headlampLight.target = headlampTarget;
  bodyPivot.add(headGroup);

  // Left Arm
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.35, 1.04, 0);
  const lSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.22), tunicMat);
  lSleeve.position.y = -0.11;
  lSleeve.castShadow = castShadows;
  const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.32, 0.2), skinMat);
  lHand.position.y = -0.37;
  lHand.castShadow = castShadows;
  leftArm.add(lSleeve, lHand);
  bodyPivot.add(leftArm);

  // Right Arm + Stepped Voxel Pickaxe
  const rightArm = new THREE.Group();
  rightArm.position.set(0.35, 1.04, 0);
  const rSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.22), tunicMat);
  rSleeve.position.y = -0.11;
  rSleeve.castShadow = castShadows;
  const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.32, 0.2), skinMat);
  rHand.position.y = -0.37;
  rHand.castShadow = castShadows;

  const pickGroup = buildVoxelPickaxe();
  pickGroup.position.set(0.02, -0.45, 0.15);
  pickGroup.rotation.x = Math.PI * 0.26;
  rightArm.add(rSleeve, rHand, pickGroup);
  bodyPivot.add(rightArm);

  // First-Person Held Arm + Pickaxe (attached to camera when in 1P mode)
  const firstPersonArm = new THREE.Group();
  const fpForearm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.14), skinMat);
  fpForearm.position.set(0.06, -0.14, 0.08);
  fpForearm.rotation.set(0.55, 0.1, 0.35);
  const fpPick = buildVoxelPickaxe();
  fpPick.scale.setScalar(0.72);
  fpPick.position.set(-0.02, -0.02, -0.05);
  fpPick.rotation.set(-0.38, 0.28, 0.2);
  firstPersonArm.add(fpForearm, fpPick);
  firstPersonArm.position.set(0.42, -0.34, -0.62);
  firstPersonArm.visible = false;

  // Contact shadow disc grounded just above floor
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 16),
    new THREE.MeshBasicMaterial({
      color: 0x020617,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  root.add(shadowDisc);

  return {
    root,
    bodyPivot,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    firstPersonArm,
    pickaxeBladeMat,
    tunicMat,
    headlampLight,
    headlampTarget,
    updateToolTier(tier: VoxelToolTier) {
      const col = TOOL_STATS[tier].color;
      pickaxeBladeMat.color.setHex(col);
      pickaxeBladeMat.emissive.setHex(col);
      pickaxeBladeMat.emissiveIntensity = tier === 'diamond' ? 0.45 : tier === 'iron' ? 0.15 : 0.06;
    },
    updateTunicColor(hex: number) {
      tunicMat.color.setHex(hex);
      tunicMat.emissive.setHex(hex);
    },
  };
}

/**
 * 5-Shard Faceted Glowing Crystal Cluster (Cyan or Amethyst) seated at bottom-center (y = 0).
 */
export function createCrystalCluster3D(kind: 'crystal_cyan' | 'crystal_amethyst'): THREE.Group {
  const group = new THREE.Group();
  const isCyan = kind === 'crystal_cyan';
  const color = isCyan ? 0x22d3ee : 0xd946ef;
  const emissive = isCyan ? 0x06b6d4 : 0xa21caf;

  const crystalMat = new THREE.MeshPhysicalMaterial({
    color,
    emissive: new THREE.Color(emissive),
    emissiveIntensity: 1.2,
    roughness: 0.12,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const shards: Array<[number, number, number, number, number, number]> = [
    [0, 0.46, 0, 0.19, 0.94, 0],
    [-0.22, 0.3, 0.08, 0.13, 0.62, 0.28],
    [0.22, 0.28, -0.06, 0.12, 0.58, -0.32],
    [0.06, 0.24, 0.22, 0.11, 0.48, 0.22],
    [-0.1, 0.22, -0.2, 0.11, 0.44, -0.24],
  ];

  shards.forEach(([x, y, z, r, h, tilt], idx) => {
    const geo = new THREE.CylinderGeometry(0.02, r, h, 6);
    const mesh = new THREE.Mesh(geo, crystalMat);
    mesh.position.set(x, y, z);
    mesh.rotation.z = tilt;
    mesh.rotation.x = idx % 2 === 0 ? tilt * 0.5 : -tilt * 0.5;
    group.add(mesh);
  });

  // Ground glow disc
  const glowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.68, 16),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  glowDisc.rotation.x = -Math.PI / 2;
  glowDisc.position.y = 0.03;
  group.add(glowDisc);

  return group;
}

/**
 * Composite 6-part Hanging Mine Lantern on timber support beam.
 */
export function createLantern3D(): THREE.Group {
  const group = new THREE.Group();
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x7c431b, roughness: 0.88, metalness: 0.04 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.38, metalness: 0.8 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xffc83d,
    emissive: new THREE.Color(0xff9f1c),
    emissiveIntensity: 2.1,
    roughness: 0.15,
  });

  // Top horizontal beam + left post + diagonal brace
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.18), timberMat);
  beam.position.set(0, 0.9, 0);
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.92, 0.18), timberMat);
  post.position.set(-0.38, 0.46, 0);
  const brace = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.12), timberMat);
  brace.position.set(-0.22, 0.72, 0);
  brace.rotation.z = Math.PI / 4;

  // Hanging lantern pivot
  const lanternPivot = new THREE.Group();
  lanternPivot.position.set(0.16, 0.82, 0);
  lanternPivot.name = 'lanternPivot';

  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 6), ironMat);
  chain.position.y = -0.11;
  const capTop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.28), ironMat);
  capTop.position.y = -0.24;
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.22), glassMat);
  body.position.y = -0.41;
  const capBot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.28), ironMat);
  capBot.position.y = -0.57;

  lanternPivot.add(chain, capTop, body, capBot);
  group.add(beam, post, brace, lanternPivot);
  return group;
}

/**
 * 3D Flickering Mine Torch (wood handle + 2-layer glowing ember flame).
 */
export function createTorch3D(): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
  const outerFlameMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.88,
  });
  const innerFlameMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  const stick = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.62, 0.13), woodMat);
  stick.position.y = 0.31;
  const outerFlame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.22), outerFlameMat);
  outerFlame.position.y = 0.7;
  outerFlame.name = 'torchFlame';
  const innerFlame = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.15, 0.13), innerFlameMat);
  innerFlame.position.y = 0.72;

  group.add(stick, outerFlame, innerFlame);
  return group;
}

/**
 * 3D Wooden Mine Ladder (2 side rails + 4 rungs).
 */
export function createLadder3D(): THREE.Group {
  const group = new THREE.Group();
  const railMat = new THREE.MeshStandardMaterial({ color: 0xb96f32, roughness: 0.84, metalness: 0.04 });
  const rungMat = new THREE.MeshStandardMaterial({ color: 0xde9852, roughness: 0.78, metalness: 0.04 });

  const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.0, 0.12), railMat);
  leftRail.position.set(-0.34, 0.5, -0.34);
  const rightRail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.0, 0.12), railMat);
  rightRail.position.set(0.34, 0.5, -0.34);
  group.add(leftRail, rightRail);

  for (const ry of [0.14, 0.38, 0.62, 0.86]) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.09, 0.09), rungMat);
    rung.position.set(0, ry, -0.34);
    group.add(rung);
  }
  return group;
}

/**
 * 3D White Surface Daisy Flower seated on top of grass blocks.
 */
export function createFlower3D(): THREE.Group {
  const group = new THREE.Group();
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85 });
  const petalMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
  const coreMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });

  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.06), stemMat);
  stem.position.y = 0.16;
  const petalsA = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.12), petalMat);
  petalsA.position.y = 0.34;
  const petalsB = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.28), petalMat);
  petalsB.position.y = 0.34;
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.1), coreMat);
  core.position.y = 0.35;

  group.add(stem, petalsA, petalsB, core);
  return group;
}

/**
 * Multi-part 3D Cave Slime or 4-legged Creeper mob.
 */
export function createMob3DModel(
  kind: 'slime' | 'creeper',
  charTextures?: CharacterPixelTextures
): THREE.Group {
  const group = new THREE.Group();
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x050810, roughness: 0.2 });

  if (kind === 'slime') {
    const outerMat = new THREE.MeshPhysicalMaterial({
      color: charTextures ? 0xffffff : 0x4ade80,
      map: charTextures?.slime ?? null,
      roughness: 0.22,
      metalness: 0.04,
      transparent: true,
      opacity: 0.78,
      clearcoat: 0.7,
    });
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x16a34a,
      emissive: new THREE.Color(0x15803d),
      emissiveIntensity: 0.35,
      roughness: 0.5,
    });
    const outer = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.76), outerMat);
    outer.position.y = 0.36;
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.42, 0.44), coreMat);
    core.position.y = 0.36;
    const lEye = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.06), eyeMat);
    lEye.position.set(-0.16, 0.44, 0.38);
    const rEye = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.06), eyeMat);
    rEye.position.set(0.16, 0.44, 0.38);
    group.add(outer, core, lEye, rEye);
  } else {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: charTextures ? 0xffffff : 0x16a34a,
      map: charTextures?.creeper ?? null,
      roughness: 0.82,
    });
    const legGeo = new THREE.BoxGeometry(0.22, 0.38, 0.22);
    for (const [lx, lz] of [
      [-0.16, 0.18],
      [0.16, 0.18],
      [-0.16, -0.18],
      [0.16, -0.18],
    ]) {
      const leg = new THREE.Mesh(legGeo, bodyMat);
      leg.position.set(lx, 0.19, lz);
      group.add(leg);
    }
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.36), bodyMat);
    torso.position.y = 0.72;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), bodyMat);
    head.position.y = 1.32;
    const lEye = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.04), eyeMat);
    lEye.position.set(-0.12, 1.38, 0.25);
    const rEye = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.04), eyeMat);
    rEye.position.set(0.12, 1.38, 0.25);
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.04), eyeMat);
    mouth.position.set(0, 1.22, 0.25);
    group.add(torso, head, lEye, rEye, mouth);
  }

  return group;
}
