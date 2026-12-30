import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CloudLightning,
  CloudRain,
  Compass,
  Eye,
  Flame,
  Map as MapIcon,
  Maximize,
  Minimize,
  Package,
  Pause,
  Pickaxe,
  RotateCcw,
  RotateCw,
  Settings,
  Snowflake,
  Sparkles,
  Sun,
} from 'lucide-react';
import { HOTBAR_SLOTS, VoxelHotbar } from './VoxelHotbar';
import { GameConfig } from '../game/config/GameConfig';
import { SoundSystem } from '../game/systems/SoundSystem';
import { TelemetryService } from '../game/telemetry/TelemetryService';
import { AchievementManager } from '../game/systems/AchievementManager';
import { PerformanceManager } from '../game/performance/PerformanceManager';
import { MpActionRelay, multiplayerClient } from '../services/multiplayerClient';
import { useResponsiveDevice } from '../hooks/useResponsiveDevice';
import {
  TOOL_STATS,
  VOXEL_BLOCKS,
  VOXEL_CRAFT_RECIPES,
  VoxelBiomeId,
  VoxelBlockId,
  VoxelCraftRecipe,
  VoxelGameMode,
  VoxelToolTier,
  getBiomeConfig,
  loadVoxelCraftRecord,
  saveVoxelCraftRecord,
} from '../game/scenes/voxelCraftData';
import {
  createCharacterPixelTextures,
  createMiningCrackTexture,
  createVoxelMaterialSet,
} from '../game/voxel3d/voxel3dTextures';
import {
  Miner3DRig,
  createMiner3DModel,
  createMob3DModel,
} from '../game/voxel3d/voxel3dModels';
import {
  V3D_WORLD_HEIGHT,
  VoxelWorld3D,
} from '../game/voxel3d/voxel3dWorld';

interface VoxelCraft3DGameProps {
  biomeId: VoxelBiomeId;
  mode: VoxelGameMode;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onExitToMenu: () => void;
}

interface HudSnapshot {
  hp: number;
  maxHp: number;
  pickaxeLevel: number;
  xpProgress: number;
  toolTier: VoxelToolTier;
  coal: number;
  iron: number;
  gold: number;
  diamond: number;
  torches: number;
  activeBuild: VoxelBlockId;
  activeBuildQty: number;
  activeAction: 'pickaxe' | 'torch';
  score: number;
  blocksMined: number;
  diamondsFound: number;
  cameraMode: 'third' | 'first';
  dayCount: number;
  isNight: boolean;
  weather: VoxelWeatherKind;
  pixelMode: boolean;
  posX: number;
  posY: number;
  posZ: number;
  inventory: Record<VoxelBlockId, number>;
}

type VoxelWeatherKind = 'clear' | 'rain' | 'storm' | 'snow' | 'ash';

const WEATHER_ORDER: VoxelWeatherKind[] = ['clear', 'rain', 'storm', 'snow', 'ash'];

const WEATHER_META: Record<VoxelWeatherKind, { label: string; colorClass: string }> = {
  clear: { label: 'Despejado', colorClass: 'text-amber-300 border-amber-500/40' },
  rain: { label: 'Lluvia', colorClass: 'text-sky-300 border-sky-400/50' },
  storm: { label: 'Tormenta', colorClass: 'text-indigo-300 border-indigo-400/60' },
  snow: { label: 'Nevada', colorClass: 'text-cyan-100 border-cyan-300/50' },
  ash: { label: 'Cenizas', colorClass: 'text-orange-300 border-orange-500/50' },
};

interface Debris3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  life: number;
}

interface Mob3D {
  id: number;
  kind: 'slime' | 'creeper';
  group: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  hp: number;
  maxHp: number;
  grounded: boolean;
  jumpCd: number;
  fuseTimer: number;
}

const BUILD_PALETTE: VoxelBlockId[] = HOTBAR_SLOTS.map((s) => s.id);

const XP_THRESHOLDS = [0, 80, 175, 300, 460, 9999];

// Reusable module-scope math helpers (zero per-frame GC)
const _raycaster = new THREE.Raycaster();
const _pointerNDC = new THREE.Vector2();
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _skyDay = new THREE.Color();
const _skySunset = new THREE.Color(0xd97736);
const _skyNight = new THREE.Color(0x050b1a);
const _skyRain = new THREE.Color(0x4a5d75);
const _skyStorm = new THREE.Color(0x1b2438);
const _skySnow = new THREE.Color(0xa6bdd4);
const _skyAsh = new THREE.Color(0x3a2018);
const _skyLightning = new THREE.Color(0xdbeafe);
const _skyTarget = new THREE.Color();
const _skyCurrent = new THREE.Color();
const _weatherDummy = new THREE.Object3D();
const _cloudDummy = new THREE.Object3D();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const VoxelCraft3DGame: React.FC<VoxelCraft3DGameProps> = ({
  biomeId,
  mode,
  isFullscreen = false,
  onToggleFullscreen,
  onExitToMenu,
}) => {
  const { isPhone, isShortLandscape } = useResponsiveDevice();
  const isCompactVoxel = isPhone || isShortLandscape;

  const mountRef = useRef<HTMLDivElement>(null);
  const minimapCanvasRef = useRef<HTMLCanvasElement>(null);

  const [worldSeed, setWorldSeed] = useState(0);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [craftOpen, setCraftOpen] = useState(false);
  const [minimapOpen, setMinimapOpen] = useState(false);
  const [pauseOpen, setPauseOpen] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    const unsubStart = multiplayerClient.onMatchStart((room) => {
      if (room.gameId === 'voxel_craft') {
        setWorldSeed((s) => s + 1);
      }
    });
    return () => unsubStart();
  }, []);

  const [hud, setHud] = useState<HudSnapshot>(() => {
    const inv = {} as Record<VoxelBlockId, number>;
    (Object.keys(VOXEL_BLOCKS) as VoxelBlockId[]).forEach((k) => {
      inv[k] = mode === 'creative' ? 99 : 0;
    });
    if (mode === 'survival') {
      inv.dirt = 12;
      inv.cobble = 12;
      inv.wood = 10;
      inv.glass = 8;
      inv.planks = 8;
      inv.ladder = 6;
      inv.lantern = 2;
      inv.torch = 6;
      inv.coal_ore = 3;
      inv.iron_ore = 2;
    }
    return {
      hp: 100,
      maxHp: 100,
      pickaxeLevel: mode === 'creative' ? 5 : 1,
      xpProgress: mode === 'creative' ? 1 : 0.35,
      toolTier: mode === 'creative' ? 'diamond' : 'stone',
      coal: inv.coal_ore,
      iron: inv.iron_ore,
      gold: inv.gold_ore,
      diamond: inv.diamond_ore,
      torches: inv.torch,
      activeBuild: BUILD_PALETTE[0],
      activeBuildQty: inv[BUILD_PALETTE[0]],
      activeAction: 'pickaxe',
      score: 0,
      blocksMined: 0,
      diamondsFound: 0,
      cameraMode: 'third',
      dayCount: 1,
      isNight: false,
      weather:
        biomeId === 'arctic_peaks'
          ? 'snow'
          : biomeId === 'volcanic_crater'
          ? 'ash'
          : 'rain',
      pixelMode: false,
      posX: 1,
      posY: 13,
      posZ: -1,
      inventory: inv,
    };
  });

  // Mutable engine bridge ref so React HUD clicks never re-mount the Three.js WebGL context
  const apiRef = useRef<{
    setMoveForward: (v: boolean) => void;
    setMoveBackward: (v: boolean) => void;
    setMoveLeft: (v: boolean) => void;
    setMoveRight: (v: boolean) => void;
    nudgeOrbit: (delta: number) => void;
    toggleCameraMode: () => void;
    cycleWeather: () => void;
    togglePixelMode: () => void;
    selectHotbarSlot: (index: number) => void;
    cycleBuildBlock: () => void;
    triggerQuickPickaxe: () => void;
    triggerQuickTorch: () => void;
    executeCraft: (recipe: VoxelCraftRecipe) => void;
    setBlocked: (v: boolean) => void;
    setMinimapVisible: (v: boolean) => void;
  } | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2200);
  };

  // Sync modal pause state into the Three.js loop without re-creating WebGL
  useEffect(() => {
    apiRef.current?.setBlocked(craftOpen || pauseOpen || gameOver);
  }, [craftOpen, pauseOpen, gameOver]);

  useEffect(() => {
    apiRef.current?.setMinimapVisible(minimapOpen);
  }, [minimapOpen]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const biome = getBiomeConfig(biomeId);
    const isSoftwareGl = detectSoftwareWebGL();
    const hwCores = typeof navigator !== 'undefined' ? (navigator.hardwareConcurrency ?? 4) : 4;
    const hwMem = typeof navigator !== 'undefined' ? ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4) : 4;
    const isMobileLike =
      typeof window !== 'undefined' &&
      (window.innerWidth <= 820 || (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches));
    const isLowEndDevice = isSoftwareGl || hwCores <= 4 || hwMem <= 4 || isMobileLike;
    const castShadows = !isLowEndDevice;

    // 1. Renderer Setup (Crisp Minecraft Native Resolution + 16x16 Pixel Block Textures)
    const renderer = new THREE.WebGLRenderer({
      antialias: !isLowEndDevice,
      powerPreference: isLowEndDevice ? 'low-power' : 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    const qProfile = PerformanceManager.getProfile();
    const pixelRatioPx = qProfile.tier === 'LOW' ? 0.72 : isLowEndDevice ? 0.78 : 0.94;
    const pixelRatioHd = qProfile.webglPixelRatio;
    renderer.setPixelRatio(pixelRatioHd);
    renderer.shadowMap.enabled = castShadows && qProfile.enableShadows;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const unsubQuality = PerformanceManager.subscribe((next) => {
      renderer.setPixelRatio(next.webglPixelRatio);
      renderer.shadowMap.enabled = castShadows && next.enableShadows;
      sunLight.castShadow = castShadows && next.enableShadows;
    });

    const initW = Math.max(container.clientWidth, 640);
    const initH = Math.max(container.clientHeight, 480);
    renderer.setSize(initW, initH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.imageRendering = 'auto';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 2. Scene, Studio Environment Map (desktop only), Atmospheric Fog
    const scene = new THREE.Scene();
    _skyDay.setHex(biome.skyDayTop);
    _skyCurrent.copy(_skyDay);
    scene.background = new THREE.Color(biome.skyDayTop);
    scene.fog = new THREE.FogExp2(biome.skyDayTop, 0.018);

    let envTarget: THREE.WebGLRenderTarget | null = null;
    if (!isLowEndDevice) {
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envTarget.texture;
      pmremGenerator.dispose();
    }

    // 3. Camera (attached to scene so first-person held arm/pickaxe renders properly)
    const camera = new THREE.PerspectiveCamera(58, initW / initH, 0.1, 160);
    scene.add(camera);

    // 4. Balanced 3-Point + Cave PointLight Pool Rig
    const hemiLight = new THREE.HemisphereLight(0x88b4f8, 0x1e2942, 0.95);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff1d6, 1.55);
    sunLight.position.set(28, 34, 24);
    sunLight.castShadow = castShadows;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 75;
    sunLight.shadow.camera.left = -18;
    sunLight.shadow.camera.right = 18;
    sunLight.shadow.camera.top = 18;
    sunLight.shadow.camera.bottom = -18;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);
    scene.add(sunLight.target);

    // Reusable pool of 6 dynamic PointLights bound to nearest torches/lanterns/crystals
    const cavePointLights: THREE.PointLight[] = [];
    for (let i = 0; i < 6; i++) {
      const pl = new THREE.PointLight(0xffb732, 0, 11, 1.7);
      scene.add(pl);
      cavePointLights.push(pl);
    }

    // 5. Dichoptic Material Set + 3D World Generation
    const getClinicalMetrics = () => {
      const isLeft = GameConfig.clinical.amblyopicEye === 'LEFT';
      const tunicHex = isLeft ? 0xef4444 : 0x06b6d4;
      const fellowOpacity = Math.max(0.45, GameConfig.clinical.fellowEyeContrast / 100);
      return { tunicHex, fellowOpacity };
    };

    const initialClinical = getClinicalMetrics();
    let materialSet = createVoxelMaterialSet(renderer, initialClinical.fellowOpacity);
    const charTextures = createCharacterPixelTextures();
    const onlineRoomSeed = multiplayerClient.isInActiveMatch('voxel_craft')
      ? multiplayerClient.getRoomSeed()
      : undefined;
    const world = new VoxelWorld3D(biome, onlineRoomSeed);
    scene.add(world.worldGroup);
    world.updateStreaming(world.spawnPos.x, world.spawnPos.z, materialSet, castShadows, 25);

    const horizonSkirt = world.createHorizonSkirt();
    horizonSkirt.position.x = world.spawnPos.x;
    horizonSkirt.position.z = world.spawnPos.z;
    scene.add(horizonSkirt);

    // 6. Composite 11-Part 3D Pixel Miner Hero
    const initialTier: VoxelToolTier = mode === 'creative' ? 'diamond' : 'stone';
    const minerRig: Miner3DRig = createMiner3DModel(
      initialClinical.tunicHex,
      initialTier,
      castShadows,
      charTextures
    );
    minerRig.root.position.copy(world.spawnPos);
    scene.add(minerRig.root);
    camera.add(minerRig.firstPersonArm);

    // 6-MP. Remote Multiplayer 3D Miners + Shared Block Deltas
    const remoteMiners = new Map<
      string,
      {
        rig: Miner3DRig;
        targetX: number;
        targetY: number;
        targetZ: number;
        targetYaw: number;
        walkPhase: number;
        lastSeen: number;
      }
    >();

    const initialMpRoom = multiplayerClient.getSnapshot().room;
    if (initialMpRoom && initialMpRoom.voxelDeltas.length > 0) {
      for (const delta of initialMpRoom.voxelDeltas) {
        if (delta.y > 0 && delta.y < V3D_WORLD_HEIGHT) {
          world.setBlockAndRebuild(
            delta.x,
            delta.y,
            delta.z,
            delta.blockId as VoxelBlockId,
            materialSet,
            castShadows
          );
        }
      }
    }

    const unsubMpVoxel = multiplayerClient.onActionRelay((relay: MpActionRelay) => {
      if (disposed) return;
      if (relay.kind === 'voxel_block') {
        const bx = Number(relay.payload.x);
        const by = Number(relay.payload.y);
        const bz = Number(relay.payload.z);
        const blockId = String(relay.payload.blockId || 'air') as VoxelBlockId;
        if (
          Number.isFinite(bx) &&
          Number.isFinite(by) &&
          Number.isFinite(bz) &&
          by > 0 &&
          by < V3D_WORLD_HEIGHT &&
          VOXEL_BLOCKS[blockId]
        ) {
          world.setBlockAndRebuild(bx, by, bz, blockId, materialSet, castShadows);
        }
      } else if (relay.kind === 'voxel_pos') {
        const px = Number(relay.payload.x);
        const py = Number(relay.payload.y);
        const pz = Number(relay.payload.z);
        const yaw = Number(relay.payload.yaw || 0);
        if (!Number.isFinite(px) || !Number.isFinite(py) || !Number.isFinite(pz)) return;

        let entry = remoteMiners.get(relay.playerId);
        if (!entry) {
          const parsedColor = parseInt(relay.playerColor.replace('#', ''), 16);
          const rig = createMiner3DModel(
            Number.isFinite(parsedColor) ? parsedColor : 0x38bdf8,
            'diamond',
            castShadows,
            charTextures
          );
          rig.headlampLight.intensity = 0;
          rig.root.position.set(px, py, pz);
          scene.add(rig.root);
          entry = {
            rig,
            targetX: px,
            targetY: py,
            targetZ: pz,
            targetYaw: yaw,
            walkPhase: 0,
            lastSeen: performance.now(),
          };
          remoteMiners.set(relay.playerId, entry);
          showToast(`🌐 ${relay.playerName} entró al mundo 3D`);
        } else {
          entry.targetX = px;
          entry.targetY = py;
          entry.targetZ = pz;
          entry.targetYaw = yaw;
          entry.lastSeen = performance.now();
        }
      }
    });

    // 6a. Orbiting Minecraft Square Sun, Square Moon & Pixel Stars
    const sunGeo = new THREE.BoxGeometry(11, 11, 1.5);
    const sunMat = new THREE.MeshBasicMaterial({ color: 0xfff59d, fog: false });
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    scene.add(sunMesh);

    const moonGeo = new THREE.BoxGeometry(8.5, 8.5, 1.5);
    const moonMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, fog: false });
    const moonMesh = new THREE.Mesh(moonGeo, moonMat);
    scene.add(moonMesh);

    const STAR_COUNT = 160;
    const starPositions = new Float32Array(STAR_COUNT * 3);
    for (let i = 0; i < STAR_COUNT; i++) {
      const theta = ((i * 2.39996) % (Math.PI * 2));
      const phi = 0.15 + ((i * 0.61803) % 1) * 1.15;
      const r = 92;
      starPositions[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
      starPositions[i * 3 + 1] = Math.sin(phi) * r;
      starPositions[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 2.2,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0,
      fog: false,
    });
    const starPoints = new THREE.Points(starGeo, starMat);
    starPoints.frustumCulled = false;
    scene.add(starPoints);

    // 6b. 3D Voxel Clouds & Dynamic Precipitation Instanced Pool (zero GC)
    const CLOUD_COUNT = 24;
    const cloudGeo = new THREE.BoxGeometry(1, 1, 1);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.96,
      metalness: 0.0,
      transparent: true,
      opacity: 0.85,
    });
    const cloudMesh = new THREE.InstancedMesh(cloudGeo, cloudMat, CLOUD_COUNT);
    cloudMesh.frustumCulled = false;
    const cloudOffsetsX = new Float32Array(CLOUD_COUNT);
    const cloudOffsetsY = new Float32Array(CLOUD_COUNT);
    const cloudOffsetsZ = new Float32Array(CLOUD_COUNT);
    const cloudScaleX = new Float32Array(CLOUD_COUNT);
    const cloudScaleZ = new Float32Array(CLOUD_COUNT);
    for (let i = 0; i < CLOUD_COUNT; i++) {
      cloudOffsetsX[i] = ((i * 19.3) % 48) - 24;
      cloudOffsetsY[i] = 21.4 + (i % 3) * 0.55;
      cloudOffsetsZ[i] = ((i * 31.7) % 48) - 24;
      cloudScaleX[i] = 3.8 + (i % 4) * 1.1;
      cloudScaleZ[i] = 2.4 + (i % 3) * 0.85;
    }
    scene.add(cloudMesh);

    const WEATHER_COUNT = 220;
    const weatherGeo = new THREE.BoxGeometry(1, 1, 1);
    const weatherMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.82,
    });
    const weatherMesh = new THREE.InstancedMesh(weatherGeo, weatherMat, WEATHER_COUNT);
    weatherMesh.frustumCulled = false;
    const wPosX = new Float32Array(WEATHER_COUNT);
    const wPosY = new Float32Array(WEATHER_COUNT);
    const wPosZ = new Float32Array(WEATHER_COUNT);
    const wPhase = new Float32Array(WEATHER_COUNT);
    const wSpeed = new Float32Array(WEATHER_COUNT);
    for (let i = 0; i < WEATHER_COUNT; i++) {
      wPosX[i] = world.spawnPos.x + (Math.random() - 0.5) * 24;
      wPosY[i] = world.spawnPos.y + Math.random() * 17;
      wPosZ[i] = world.spawnPos.z + (Math.random() - 0.5) * 24;
      wPhase[i] = Math.random() * Math.PI * 2;
      wSpeed[i] = 0.82 + Math.random() * 0.36;
    }
    scene.add(weatherMesh);

    // 7. Classic Dark Block Selection Outline & Pixelated Mining Crack Overlay
    const cursorGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.008, 1.008, 1.008));
    const cursorMat = new THREE.LineBasicMaterial({ color: 0x111827 });
    const cursorWire = new THREE.LineSegments(cursorGeo, cursorMat);
    cursorWire.visible = false;
    scene.add(cursorWire);

    const crackTex = createMiningCrackTexture();
    const crackGeo = new THREE.BoxGeometry(1.01, 1.01, 1.01);
    const crackMat = new THREE.MeshBasicMaterial({
      map: crackTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const crackCube = new THREE.Mesh(crackGeo, crackMat);
    crackCube.visible = false;
    scene.add(crackCube);

    const debrisGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const debrisList: Debris3D[] = [];

    // Pre-warm shaders once on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // =========================================================================
    // RUNTIME GAME STATE (Stored in closure — zero React re-render per frame!)
    // =========================================================================
    const inv = {} as Record<VoxelBlockId, number>;
    (Object.keys(VOXEL_BLOCKS) as VoxelBlockId[]).forEach((k) => {
      inv[k] = mode === 'creative' ? 99 : 0;
    });
    if (mode === 'survival') {
      inv.dirt = 12;
      inv.cobble = 12;
      inv.wood = 10;
      inv.glass = 8;
      inv.planks = 8;
      inv.ladder = 6;
      inv.lantern = 2;
      inv.torch = 6;
      inv.coal_ore = 3;
      inv.iron_ore = 2;
    }

    const state = {
      px: world.spawnPos.x,
      py: world.spawnPos.y,
      pz: world.spawnPos.z,
      vx: 0,
      vy: 0,
      vz: 0,
      facingYaw: Math.PI * 0.88,
      grounded: false,
      onLadder: false,
      isFlying: false,
      lastSpaceTapAt: 0,
      coyote: 0,
      walkPhase: 0,
      swingTimer: 0,
      hp: 100,
      maxHp: 100,
      invuln: 0,
      pickaxeLevel: mode === 'creative' ? 5 : 1,
      xp: mode === 'creative' ? 460 : 28,
      toolTier: initialTier as VoxelToolTier,
      activeAction: 'pickaxe' as 'pickaxe' | 'torch',
      buildPaletteIdx: 0,
      cameraMode: 'third' as 'third' | 'first',
      camYaw: 0.35,
      camPitch: 0.28,
      targetCamYaw: 0.35,
      targetCamPitch: 0.28,
      camDist: 8.2,
      score: 0,
      blocksMined: 0,
      blocksPlaced: 0,
      diamondsFound: 0,
      dayTime: 0.32,
      dayCount: 1,
      weather: (biomeId === 'arctic_peaks'
        ? 'snow'
        : biomeId === 'volcanic_crater'
        ? 'ash'
        : 'rain') as VoxelWeatherKind,
      weatherTimer: 44,
      lightningTimer: 6,
      lightningFlash: 0,
      pixelMode: false,
      elapsed: 0,
      blocked: false,
      minimapVisible: false,
      isGameOver: false,
      moveForwardHold: false,
      moveBackwardHold: false,
      moveLeftHold: false,
      moveRightHold: false,
      sprintActive: false,
      lastForwardTapAt: 0,
      isSneaking: false,
      pointerLeftDown: false,
      rightDragging: false,
      rightDragMoved: false,
      lastPointerX: 0,
      lastPointerY: 0,
      hoverHit: null as {
        coord: [number, number, number];
        normal: [number, number, number];
        blockId: VoxelBlockId;
      } | null,
      miningTarget: null as { coord: [number, number, number]; progress: number } | null,
      keyMinePulse: 0,
      mobSpawnTimer: 10,
      mobIdSeq: 1,
      mobs: [] as Mob3D[],
      lastRaycastAt: 0,
      lastMinimapAt: 0,
      lastStreamAt: 0,
      lastCoordX: Math.floor(world.spawnPos.x),
      lastCoordY: Math.floor(world.spawnPos.y),
      lastCoordZ: Math.floor(world.spawnPos.z),
    };

    // Place camera immediately near scenic framing
    camera.position.set(
      state.px + Math.sin(state.camYaw) * state.camDist,
      state.py + 4.0,
      state.pz + Math.cos(state.camYaw) * state.camDist
    );
    camera.lookAt(state.px, state.py + 1.3, state.pz - 1.2);

    const keysDown = new Set<string>();

    const syncHudToReact = () => {
      const prevReq = XP_THRESHOLDS[state.pickaxeLevel - 1] ?? 0;
      const nextReq = XP_THRESHOLDS[state.pickaxeLevel] ?? prevReq + 100;
      const xpProgress =
        state.pickaxeLevel >= 5
          ? 1
          : THREE.MathUtils.clamp((state.xp - prevReq) / Math.max(1, nextReq - prevReq), 0.06, 1);
      const activeBuild = BUILD_PALETTE[state.buildPaletteIdx];
      setHud({
        hp: state.hp,
        maxHp: state.maxHp,
        pickaxeLevel: state.pickaxeLevel,
        xpProgress,
        toolTier: state.toolTier,
        coal: inv.coal_ore ?? 0,
        iron: inv.iron_ore ?? 0,
        gold: inv.gold_ore ?? 0,
        diamond: inv.diamond_ore ?? 0,
        torches: inv.torch ?? 0,
        activeBuild,
        activeBuildQty: inv[activeBuild] ?? 0,
        activeAction: state.activeAction,
        score: state.score,
        blocksMined: state.blocksMined,
        diamondsFound: state.diamondsFound,
        cameraMode: state.cameraMode,
        dayCount: state.dayCount,
        isNight: getNightFactor() > 0.45,
        weather: state.weather,
        pixelMode: state.pixelMode,
        posX: Math.floor(state.px),
        posY: Math.floor(state.py),
        posZ: Math.floor(state.pz),
        inventory: { ...inv },
      });
      multiplayerClient.sendTelemetry({
        score: state.score,
        level: state.pickaxeLevel,
        hpPct: mode === 'creative' ? 100 : Math.round((state.hp / Math.max(1, state.maxHp)) * 100),
        statusLabel: `${biome.name.split(' ')[0]} · ${state.blocksMined} bloq.`,
      });
    };

    const persistProgress = () => {
      const rec = loadVoxelCraftRecord();
      saveVoxelCraftRecord({
        bestScore: Math.max(rec.bestScore, state.score),
        totalBlocksMined: rec.totalBlocksMined + state.blocksMined,
        totalBlocksPlaced: rec.totalBlocksPlaced + state.blocksPlaced,
        diamondsFound: Math.max(rec.diamondsFound, state.diamondsFound),
        nightsSurvived: Math.max(rec.nightsSurvived, state.dayCount - 1),
      });
    };

    const getNightFactor = (): number => {
      if (state.dayTime >= 0.18 && state.dayTime <= 0.64) return 0;
      if (state.dayTime > 0.64 && state.dayTime < 0.76) return (state.dayTime - 0.64) / 0.12;
      if (state.dayTime >= 0.76 || state.dayTime <= 0.08) return 1;
      return 1 - (state.dayTime - 0.08) / 0.1;
    };

    const spawnDebris = (wx: number, wy: number, wz: number, colorHex: number, count: number) => {
      const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.75 });
      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(debrisGeo, mat);
        mesh.position.set(
          wx + (Math.random() - 0.5) * 0.5,
          wy + (Math.random() - 0.5) * 0.5,
          wz + (Math.random() - 0.5) * 0.5
        );
        scene.add(mesh);
        debrisList.push({
          mesh,
          vx: (Math.random() - 0.5) * 4.5,
          vy: 2.2 + Math.random() * 3.4,
          vz: (Math.random() - 0.5) * 4.5,
          rx: (Math.random() - 0.5) * 10,
          ry: (Math.random() - 0.5) * 10,
          life: 0.45 + Math.random() * 0.35,
        });
      }
    };

    const getPickaxeSpeed = () =>
      TOOL_STATS[state.toolTier].speedMult + (state.pickaxeLevel - 1) * 0.28;

    const grantXP = (amount: number) => {
      if (amount <= 0) return;
      state.xp += amount;
      while (state.pickaxeLevel < 5 && state.xp >= XP_THRESHOLDS[state.pickaxeLevel]) {
        state.pickaxeLevel += 1;
        const tiers: VoxelToolTier[] = ['wood', 'stone', 'iron', 'diamond'];
        const targetTier: VoxelToolTier =
          state.pickaxeLevel >= 4 ? 'diamond' : state.pickaxeLevel === 3 ? 'iron' : 'stone';
        if (tiers.indexOf(targetTier) > tiers.indexOf(state.toolTier)) {
          state.toolTier = targetTier;
          minerRig.updateToolTier(state.toolTier);
        }
        SoundSystem.getInstance().playTargetFound();
        showToast(`⬆ ¡Pico subió a NV. ${state.pickaxeLevel} (${TOOL_STATS[state.toolTier].name})!`);
        spawnDebris(state.px, state.py + 1.4, state.pz, 0xfacc15, 10);
      }
    };

    const completeBlockBreak = (x: number, y: number, z: number, blockId: VoxelBlockId) => {
      const def = VOXEL_BLOCKS[blockId];
      world.setBlockAndRebuild(x, y, z, 'air', materialSet, castShadows);
      multiplayerClient.sendAction('voxel_block', { x, y, z, blockId: 'air' });

      spawnDebris(x + 0.5, y + 0.5, z + 0.5, def.secondaryColor || def.primaryColor, 9);
      if (def.isRareOre) {
        SoundSystem.getInstance().playTargetFound();
      } else {
        SoundSystem.getInstance().playArkanoidBrickHit(0.85 + Math.random() * 0.25);
      }

      state.blocksMined += 1;
      state.score += def.points;
      grantXP(def.xp);

      if (mode === 'survival' && def.dropId !== 'air') {
        const bonus = blockId === 'crystal_cyan' || blockId === 'crystal_amethyst' ? 2 : 1;
        inv[def.dropId] = (inv[def.dropId] ?? 0) + bonus;
        if (def.isRareOre) {
          showToast(`+${bonus} ${VOXEL_BLOCKS[def.dropId].shortName} (+${def.xp} XP)`);
        }
      }

      AchievementManager.recordStat('voxel_craft', 'vc_mined', 1);
      if (blockId === 'diamond_ore' || blockId === 'crystal_cyan') {
        state.diamondsFound += 1;
        AchievementManager.recordStat('voxel_craft', 'vc_diamonds', 1);
        showToast('💎 ¡Diamante encontrado!');
      }

      syncHudToReact();
      persistProgress();
    };

    const tryPlaceBlockAt = (
      tx: number,
      ty: number,
      tz: number,
      blockId: VoxelBlockId,
      silent = false
    ): boolean => {
      if (ty <= 0 || ty >= V3D_WORLD_HEIGHT) return false;
      if (world.getBlock(tx, ty, tz) !== 'air') return false;

      const dist = Math.hypot(tx + 0.5 - state.px, ty + 0.5 - (state.py + 0.9), tz + 0.5 - state.pz);
      if (dist > (mode === 'creative' ? 9.5 : 6.4)) return false;

      if (mode === 'survival' && (inv[blockId] ?? 0) <= 0) {
        if (!silent) {
          SoundSystem.getInstance().playIncorrectClick();
          showToast(`Sin ${VOXEL_BLOCKS[blockId].shortName} — ¡Fabrica en el Cofre [C]!`);
        }
        return false;
      }

      const def = VOXEL_BLOCKS[blockId];
      // Prevent suffocating the player with a solid block
      if (def.solid) {
        const overlapX = state.px + 0.3 > tx && state.px - 0.3 < tx + 1;
        const overlapY = state.py + 1.65 > ty && state.py + 0.05 < ty + 1;
        const overlapZ = state.pz + 0.3 > tz && state.pz - 0.3 < tz + 1;
        if (overlapX && overlapY && overlapZ) return false;
      }

      world.setBlockAndRebuild(tx, ty, tz, blockId, materialSet, castShadows);
      multiplayerClient.sendAction('voxel_block', { x: tx, y: ty, z: tz, blockId });
      if (mode === 'survival') inv[blockId] -= 1;

      state.blocksPlaced += 1;
      state.score += 12;
      state.swingTimer = 0.2;
      SoundSystem.getInstance().playCoreBuild(false);
      spawnDebris(tx + 0.5, ty + 0.5, tz + 0.5, def.accentColor, 5);
      AchievementManager.recordStat('voxel_craft', 'vc_placed', 1);

      syncHudToReact();
      persistProgress();
      return true;
    };

    const tryAttackNearestMob = (originX: number, originY: number, originZ: number): boolean => {
      for (let i = state.mobs.length - 1; i >= 0; i--) {
        const m = state.mobs[i];
        const d = Math.hypot(m.x - originX, m.y - originY, m.z - originZ);
        if (d < 2.2) {
          m.hp -= TOOL_STATS[state.toolTier].damage;
          const dx = m.x - state.px;
          const dz = m.z - state.pz;
          const len = Math.max(0.01, Math.hypot(dx, dz));
          m.vx = (dx / len) * 5.2;
          m.vz = (dz / len) * 5.2;
          m.vy = 4.5;
          SoundSystem.getInstance().playStickHit(true);
          spawnDebris(m.x, m.y + 0.5, m.z, 0x4ade80, 7);
          if (m.hp <= 0) {
            scene.remove(m.group);
            state.mobs.splice(i, 1);
            state.score += m.kind === 'creeper' ? 120 : 75;
            grantXP(m.kind === 'creeper' ? 28 : 18);
            inv.coal_ore = (inv.coal_ore ?? 0) + 1;
            SoundSystem.getInstance().playGalagaExplosion();
            showToast(m.kind === 'creeper' ? '💥 ¡Creeper derrotado! +120' : '🟢 ¡Slime derrotado! +75');
            syncHudToReact();
          }
          return true;
        }
      }
      return false;
    };

    const triggerQuickPickaxe = () => {
      state.activeAction = 'pickaxe';
      state.swingTimer = 0.25;
      state.keyMinePulse = 0.35;

      const fx = state.px + Math.sin(state.facingYaw) * 1.15;
      const fy = state.py + 0.9;
      const fz = state.pz + Math.cos(state.facingYaw) * 1.15;
      if (tryAttackNearestMob(fx, fy, fz)) return;

      const hit = state.hoverHit;
      const coord: [number, number, number] = hit
        ? hit.coord
        : [Math.floor(fx), Math.floor(fy), Math.floor(fz)];
      const [bx, by, bz] = coord;
      if (by <= 0 || by >= V3D_WORLD_HEIGHT) return;
      const b = world.getBlock(bx, by, bz);
      if (!VOXEL_BLOCKS[b].breakable) return;

      if (
        !state.miningTarget ||
        state.miningTarget.coord[0] !== bx ||
        state.miningTarget.coord[1] !== by ||
        state.miningTarget.coord[2] !== bz
      ) {
        state.miningTarget = { coord: [bx, by, bz], progress: 0 };
      }
      const step = mode === 'creative' ? 1.1 : 0.45 * getPickaxeSpeed();
      state.miningTarget.progress += step / Math.max(0.25, VOXEL_BLOCKS[b].hardness);
      SoundSystem.getInstance().playArkanoidBrickHit(0.95);
      spawnDebris(bx + 0.5, by + 0.5, bz + 0.5, VOXEL_BLOCKS[b].primaryColor, 4);

      if (state.miningTarget.progress >= 1) {
        completeBlockBreak(bx, by, bz, b);
        state.miningTarget = null;
      }
      syncHudToReact();
    };

    const triggerQuickTorch = () => {
      state.activeAction = 'torch';
      if (state.hoverHit) {
        const [hx, hy, hz] = state.hoverHit.coord;
        const [nx, ny, nz] = state.hoverHit.normal;
        if (tryPlaceBlockAt(hx + nx, hy + ny, hz + nz, 'torch', true)) {
          syncHudToReact();
          return;
        }
      }
      // Fallback: place glowing 3D torch at miner's feet or right in front
      const px = Math.floor(state.px);
      const py = Math.floor(state.py + 0.2);
      const pz = Math.floor(state.pz);
      const fx = Math.floor(state.px + Math.sin(state.facingYaw) * 1.1);
      const fz = Math.floor(state.pz + Math.cos(state.facingYaw) * 1.1);
      const candidates: Array<[number, number, number]> = [
        [fx, py, fz],
        [px, py, pz],
        [px, py + 1, pz],
      ];
      for (const [cx, cy, cz] of candidates) {
        if (tryPlaceBlockAt(cx, cy, cz, 'torch', false)) {
          syncHudToReact();
          return;
        }
      }
      syncHudToReact();
    };

    const performRaycast = (force = false) => {
      const now = performance.now();
      if (!force && now - state.lastRaycastAt < 40) return;
      state.lastRaycastAt = now;

      if (state.cameraMode === 'first') {
        _pointerNDC.set(0, 0);
      }
      _raycaster.setFromCamera(_pointerNDC, camera);
      _raycaster.far = mode === 'creative' ? 11.5 : 8.5;

      const targets: THREE.Object3D[] = [...world.solidMeshes, ...world.propInteractables];
      const hits = _raycaster.intersectObjects(targets, true);

      let chosen: typeof state.hoverHit = null;
      for (const h of hits) {
        let coord: [number, number, number] | undefined;
        let blockId: VoxelBlockId | undefined;
        let normal: [number, number, number] = [0, 1, 0];

        if (h.object instanceof THREE.InstancedMesh && h.instanceId !== undefined) {
          const list = world.instanceLookup.get(h.object);
          coord = list?.[h.instanceId];
          blockId = h.object.userData.blockId as VoxelBlockId;
          if (h.face) {
            normal = [
              Math.round(h.face.normal.x),
              Math.round(h.face.normal.y),
              Math.round(h.face.normal.z),
            ];
          }
        } else if (h.object.userData?.voxelCoord) {
          coord = h.object.userData.voxelCoord as [number, number, number];
          blockId = h.object.userData.blockId as VoxelBlockId;
        }

        if (!coord || !blockId) continue;
        const distPlayer = Math.hypot(
          coord[0] + 0.5 - state.px,
          coord[1] + 0.5 - (state.py + 0.9),
          coord[2] + 0.5 - state.pz
        );
        if (distPlayer <= (mode === 'creative' ? 9.5 : 6.4)) {
          chosen = { coord, normal, blockId };
          break;
        }
      }

      state.hoverHit = chosen;
      if (chosen && !state.blocked) {
        cursorWire.visible = true;
        cursorWire.position.set(chosen.coord[0] + 0.5, chosen.coord[1] + 0.5, chosen.coord[2] + 0.5);
        cursorMat.color.setHex(VOXEL_BLOCKS[chosen.blockId].breakable ? 0x111827 : 0x475569);
      } else {
        cursorWire.visible = false;
      }
    };

    const collides3D = (cx: number, cy: number, cz: number): boolean => {
      const halfW = 0.27;
      const height = 1.68;
      const minX = Math.floor(cx - halfW);
      const maxX = Math.floor(cx + halfW);
      const minY = Math.floor(cy + 0.04);
      const maxY = Math.floor(cy + height);
      const minZ = Math.floor(cz - halfW);
      const maxZ = Math.floor(cz + halfW);

      for (let y = minY; y <= maxY; y++) {
        for (let z = minZ; z <= maxZ; z++) {
          for (let x = minX; x <= maxX; x++) {
            if (world.isSolid(x, y, z)) return true;
          }
        }
      }
      return false;
    };

    const isTouchingLadder = (cx: number, cy: number, cz: number): boolean => {
      const gx = Math.floor(cx);
      const gz = Math.floor(cz);
      return (
        world.isClimbable(gx, Math.floor(cy + 0.2), gz) ||
        world.isClimbable(gx, Math.floor(cy + 1.1), gz)
      );
    };

    const damagePlayer = (amount: number) => {
      if (state.invuln > 0 || mode === 'creative' || state.isGameOver) return;
      state.hp = Math.max(0, state.hp - amount);
      state.invuln = 1.1;
      state.vy = 5.5;
      SoundSystem.getInstance().playRoadCrash();
      AchievementManager.resetErrorFreeStreak('voxel_craft');
      showToast(`💔 -${amount} HP`);
      syncHudToReact();

      if (state.hp <= 0) {
        state.isGameOver = true;
        state.blocked = true;
        persistProgress();
        if (multiplayerClient.isInActiveMatch('voxel_craft')) {
          multiplayerClient.finishRun({
            score: state.score,
            level: state.pickaxeLevel,
            hpPct: 0,
            eliminated: true,
            statusLabel: 'Derrotado',
          });
        }
        setGameOver(true);
      }
    };

    const drawMinimap2D = () => {
      const canvas = minimapCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#050c1d';
      ctx.fillRect(0, 0, w, h);

      const radius = 16;
      const span = radius * 2 + 1;
      const cw = w / span;
      const ch = h / span;
      const centerX = Math.floor(state.px);
      const centerZ = Math.floor(state.pz);
      const sliceY = THREE.MathUtils.clamp(Math.floor(state.py + 0.5), 1, V3D_WORLD_HEIGHT - 2);

      for (let dz = -radius; dz <= radius; dz++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const wx = centerX + dx;
          const wz = centerZ + dz;
          const b = world.getBlock(wx, sliceY, wz);
          const below = world.getBlock(wx, sliceY - 1, wz);
          let fill = '#0b1630';
          if (b === 'diamond_ore' || b === 'crystal_cyan') fill = '#22d3ee';
          else if (b === 'gold_ore') fill = '#facc15';
          else if (b === 'crystal_amethyst') fill = '#d946ef';
          else if (b === 'torch' || b === 'lantern') fill = '#fb923c';
          else if (b === 'ladder') fill = '#d97706';
          else if (b === 'wood' || b === 'leaves') fill = '#16a34a';
          else if (b === 'grass') fill = '#22c55e';
          else if (b === 'dirt') fill = '#8a4826';
          else if (b !== 'air') fill = '#475270';
          else if (below === 'grass') fill = '#15803d';
          else if (below !== 'air') fill = '#1e2942';

          ctx.fillStyle = fill;
          ctx.fillRect((dx + radius) * cw, (dz + radius) * ch, Math.ceil(cw), Math.ceil(ch));
        }
      }

      // Subtle compass crosshairs
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      // Player indicator centered in the infinite radar + facing direction
      const px = (state.px - centerX + radius) * cw;
      const pz = (state.pz - centerZ + radius) * ch;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, pz);
      ctx.lineTo(px + Math.sin(state.facingYaw) * 11, pz + Math.cos(state.facingYaw) * 11);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px, pz, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    };

    // =========================================================================
    // INPUT LISTENERS (Keyboard + Mouse + Wheel + Clinical Settings Sync)
    // =========================================================================
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'F5'].includes(e.code)) {
        e.preventDefault();
      }
      keysDown.add(e.code);

      if (e.repeat) return;

      // Double-tap ArrowUp to sprint (Minecraft PC feel)
      if (e.code === 'ArrowUp') {
        const now = performance.now();
        if (now - state.lastForwardTapAt < 260) {
          state.sprintActive = true;
        }
        state.lastForwardTapAt = now;
      }

      // Double-tap Space to toggle Creative Flight (single tap always does a normal Minecraft jump)
      if (e.code === 'Space' && mode === 'creative' && !state.blocked && !state.onLadder) {
        const now = performance.now();
        if (now - state.lastSpaceTapAt < 280) {
          state.isFlying = !state.isFlying;
          state.lastSpaceTapAt = 0;
          if (state.isFlying) {
            state.vy = Math.max(state.vy, 2.2);
            state.grounded = false;
          }
        } else {
          state.lastSpaceTapAt = now;
        }
      }

      if (e.code === 'KeyC' && !state.isGameOver) {
        SoundSystem.getInstance().playButtonClick();
        setPauseOpen(false);
        setCraftOpen((v) => !v);
      } else if (e.code === 'KeyM' && !state.isGameOver) {
        SoundSystem.getInstance().playButtonClick();
        setMinimapOpen((v) => !v);
      } else if ((e.code === 'KeyP' || e.code === 'Escape') && !state.isGameOver) {
        SoundSystem.getInstance().playButtonClick();
        setCraftOpen((open) => {
          if (open) return false;
          setPauseOpen((p) => !p);
          return false;
        });
      } else if (e.code === 'KeyH') {
        setDockCollapsed((v) => !v);
      } else if ((e.code === 'KeyV' || e.code === 'F5') && !state.blocked) {
        SoundSystem.getInstance().playButtonClick();
        state.cameraMode = state.cameraMode === 'third' ? 'first' : 'third';
        showToast(state.cameraMode === 'first' ? '👁 Cámara: 1ª Persona 3D' : '🎥 Cámara: 3ª Persona 3D');
        syncHudToReact();
      } else if (e.code === 'KeyK' && !state.blocked) {
        apiRef.current?.cycleWeather();
      } else if (e.code === 'KeyX' && !state.blocked) {
        apiRef.current?.togglePixelMode();
      } else if (e.code === 'KeyE' && !state.blocked) {
        triggerQuickPickaxe();
      } else if (e.code === 'KeyF' && !state.blocked) {
        triggerQuickTorch();
      } else if (e.code.startsWith('Digit')) {
        const idx = Number(e.code.replace('Digit', '')) - 1;
        if (idx >= 0 && idx < BUILD_PALETTE.length) {
          state.buildPaletteIdx = idx;
          syncHudToReact();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysDown.delete(e.code);
      if (e.code === 'ArrowUp') {
        state.sprintActive = false;
      }
    };

    const updatePointerFromEvent = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNDC.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNDC.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (ev: PointerEvent) => {
      if (state.blocked) return;
      updatePointerFromEvent(ev);
      if (ev.button === 2) {
        state.rightDragging = true;
        state.rightDragMoved = false;
        state.lastPointerX = ev.clientX;
        state.lastPointerY = ev.clientY;
      } else if (ev.button === 0) {
        state.activeAction = 'pickaxe';
        state.pointerLeftDown = true;
        performRaycast(true);
        // Check if clicking near a mob
        if (!tryAttackNearestMob(state.px + Math.sin(state.facingYaw) * 1.4, state.py + 0.8, state.pz + Math.cos(state.facingYaw) * 1.4)) {
          syncHudToReact();
        }
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      updatePointerFromEvent(ev);
      if (state.rightDragging) {
        const dx = ev.clientX - state.lastPointerX;
        const dy = ev.clientY - state.lastPointerY;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
          state.rightDragMoved = true;
        }
        state.lastPointerX = ev.clientX;
        state.lastPointerY = ev.clientY;
        state.targetCamYaw -= dx * 0.008;
        state.targetCamPitch = THREE.MathUtils.clamp(
          state.targetCamPitch + dy * 0.006,
          state.cameraMode === 'first' ? -1.25 : -0.35,
          state.cameraMode === 'first' ? 1.25 : 1.2
        );
      } else if (!state.blocked) {
        performRaycast(false);
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      if (ev.button === 2) {
        if (!state.rightDragMoved && !state.blocked) {
          updatePointerFromEvent(ev);
          performRaycast(true);
          if (state.hoverHit) {
            const [hx, hy, hz] = state.hoverHit.coord;
            const [nx, ny, nz] = state.hoverHit.normal;
            tryPlaceBlockAt(hx + nx, hy + ny, hz + nz, BUILD_PALETTE[state.buildPaletteIdx]);
          }
        }
        state.rightDragging = false;
      } else if (ev.button === 0) {
        state.pointerLeftDown = false;
        state.miningTarget = null;
      }
    };

    const onContextMenu = (ev: MouseEvent) => ev.preventDefault();

    const onWheel = (ev: WheelEvent) => {
      if (state.blocked) return;
      ev.preventDefault();
      if (ev.shiftKey) {
        state.camDist = THREE.MathUtils.clamp(state.camDist + ev.deltaY * 0.004, 4.5, 14.5);
      } else {
        state.buildPaletteIdx =
          (state.buildPaletteIdx + (ev.deltaY > 0 ? 1 : BUILD_PALETTE.length - 1)) %
          BUILD_PALETTE.length;
        syncHudToReact();
      }
    };

    const onClinicalChanged = () => {
      const { tunicHex, fellowOpacity } = getClinicalMetrics();
      minerRig.updateTunicColor(tunicHex);
      const nextMats = createVoxelMaterialSet(renderer, fellowOpacity);
      world.rebuildAllLoadedChunks(nextMats, castShadows);
      materialSet.dispose();
      materialSet = nextMats;
    };

    const syncViewportSize = () => {
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(syncViewportSize);
    resizeObserver.observe(container);
    const onFullscreenResize = () => {
      syncViewportSize();
      window.setTimeout(syncViewportSize, 60);
    };
    window.addEventListener('resize', syncViewportSize);
    document.addEventListener('fullscreenchange', onFullscreenResize);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('clinical-settings-changed', onClinicalChanged);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

    // Expose imperative bridge for React HUD buttons
    apiRef.current = {
      setMoveForward: (v) => {
        state.moveForwardHold = v;
      },
      setMoveBackward: (v) => {
        state.moveBackwardHold = v;
      },
      setMoveLeft: (v) => {
        state.moveLeftHold = v;
      },
      setMoveRight: (v) => {
        state.moveRightHold = v;
      },
      nudgeOrbit: (delta) => {
        state.targetCamYaw += delta;
      },
      toggleCameraMode: () => {
        state.cameraMode = state.cameraMode === 'third' ? 'first' : 'third';
        showToast(state.cameraMode === 'first' ? '👁 Cámara: 1ª Persona 3D' : '🎥 Cámara: 3ª Persona 3D');
        syncHudToReact();
      },
      cycleWeather: () => {
        SoundSystem.getInstance().playButtonClick();
        const nextIdx = (WEATHER_ORDER.indexOf(state.weather) + 1) % WEATHER_ORDER.length;
        state.weather = WEATHER_ORDER[nextIdx];
        state.weatherTimer = 50;
        if (state.weather === 'storm') {
          state.lightningTimer = 1.6;
        }
        showToast(`Clima: ${WEATHER_META[state.weather].label}`);
        syncHudToReact();
      },
      togglePixelMode: () => {
        SoundSystem.getInstance().playButtonClick();
        state.pixelMode = !state.pixelMode;
        renderer.setPixelRatio(state.pixelMode ? pixelRatioPx : pixelRatioHd);
        const w = Math.max(container.clientWidth, 320);
        const h = Math.max(container.clientHeight, 320);
        renderer.setSize(w, h);
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        renderer.domElement.style.imageRendering = state.pixelMode ? 'pixelated' : 'auto';
        showToast(state.pixelMode ? 'Modo Píxeles: Activado' : 'Modo HD: Activado');
        syncHudToReact();
      },
      selectHotbarSlot: (index: number) => {
        if (index >= 0 && index < BUILD_PALETTE.length) {
          state.buildPaletteIdx = index;
          SoundSystem.getInstance().playButtonClick();
          syncHudToReact();
        }
      },
      cycleBuildBlock: () => {
        state.buildPaletteIdx = (state.buildPaletteIdx + 1) % BUILD_PALETTE.length;
        syncHudToReact();
      },
      triggerQuickPickaxe,
      triggerQuickTorch,
      executeCraft: (recipe) => {
        if (mode === 'survival') {
          for (const [k, needed] of Object.entries(recipe.cost)) {
            const req = Number(needed ?? 0);
            if ((inv[k as VoxelBlockId] ?? 0) < req) {
              SoundSystem.getInstance().playIncorrectClick();
              return;
            }
          }
          for (const [k, needed] of Object.entries(recipe.cost)) {
            const req = Number(needed ?? 0);
            inv[k as VoxelBlockId] = Math.max(0, (inv[k as VoxelBlockId] ?? 0) - req);
          }
        }
        if (recipe.outputBlock) {
          inv[recipe.outputBlock.id] =
            (inv[recipe.outputBlock.id] ?? 0) + recipe.outputBlock.count;
          showToast(`+${recipe.outputBlock.count} ${VOXEL_BLOCKS[recipe.outputBlock.id].shortName}`);
        }
        if (recipe.outputTool) {
          state.toolTier = recipe.outputTool;
          minerRig.updateToolTier(state.toolTier);
          showToast(`⛏️ ¡${TOOL_STATS[recipe.outputTool].name} equipado!`);
        }
        if (recipe.healHp) {
          state.hp = Math.min(state.maxHp, state.hp + recipe.healHp);
          showToast('❤️ ¡Salud restaurada al 100%!');
        }
        state.score += 50;
        SoundSystem.getInstance().playTargetFound();
        syncHudToReact();
      },
      setBlocked: (v) => {
        state.blocked = v;
      },
      setMinimapVisible: (v) => {
        state.minimapVisible = v;
        if (v) drawMinimap2D();
      },
    };

    TelemetryService.getInstance().logEvent('SESSION_STARTED', {
      game: 'voxel_craft',
      dimension: '3D',
      biome: biome.id,
      mode,
      clinicalConfig: GameConfig.clinical,
    });
    syncHudToReact();

    // =========================================================================
    // MAIN 3D GAME LOOP (with Three.js Skill Software-WebGL fenceSync Pacing)
    // =========================================================================
    let disposed = false;
    let frameId = 0;
    let lastPosSentMs = 0;
    const clock = new THREE.Clock();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const rawDt = clock.getDelta();
      const dt = Math.min(rawDt, 0.05);
      state.elapsed += dt;

      if (!state.blocked) {
        // Camera Look with WASD (W: mirar arriba, S: mirar abajo, A: girar izq, D: girar der) + Q/R opcional
        const camYawSpeed = 2.15;
        const camPitchSpeed = 1.65;
        let camMovingWithKeys = false;
        if (keysDown.has('KeyA') || keysDown.has('KeyQ')) {
          state.targetCamYaw += dt * camYawSpeed;
          camMovingWithKeys = true;
        }
        if (keysDown.has('KeyD') || keysDown.has('KeyR')) {
          state.targetCamYaw -= dt * camYawSpeed;
          camMovingWithKeys = true;
        }
        if (keysDown.has('KeyW')) {
          state.targetCamPitch -= dt * camPitchSpeed;
          camMovingWithKeys = true;
        }
        if (keysDown.has('KeyS')) {
          state.targetCamPitch += dt * camPitchSpeed;
          camMovingWithKeys = true;
        }
        state.targetCamPitch = THREE.MathUtils.clamp(
          state.targetCamPitch,
          state.cameraMode === 'first' ? -1.25 : -0.35,
          state.cameraMode === 'first' ? 1.25 : 1.2
        );

        // Smooth camera angular damping
        state.camYaw = THREE.MathUtils.damp(state.camYaw, state.targetCamYaw, 12, dt);
        state.camPitch = THREE.MathUtils.damp(state.camPitch, state.targetCamPitch, 12, dt);

        if (camMovingWithKeys || state.cameraMode === 'first') {
          performRaycast(false);
        }

        // Day/Night cycle
        state.dayTime += dt / 130;
        if (state.dayTime >= 1) {
          state.dayTime -= 1;
          state.dayCount += 1;
          if (mode === 'survival') {
            state.score += 250;
            showToast(`☀️ ¡Día ${state.dayCount} sobrevivido! +250`);
            syncHudToReact();
          }
        }

        // Player Movement with Arrow Keys (↑ ↓ ← →) relative to Camera Yaw (Minecraft PC physics)
        const fwdInput =
          (keysDown.has('ArrowUp') || state.moveForwardHold ? 1 : 0) -
          (keysDown.has('ArrowDown') || state.moveBackwardHold ? 1 : 0);
        const sideInput =
          (keysDown.has('ArrowRight') || state.moveRightHold ? 1 : 0) -
          (keysDown.has('ArrowLeft') || state.moveLeftHold ? 1 : 0);

        const isSneaking = keysDown.has('ShiftLeft') || keysDown.has('ShiftRight');
        state.isSneaking = isSneaking;
        const isSprinting =
          (keysDown.has('ControlLeft') || keysDown.has('ControlRight') || state.sprintActive) &&
          fwdInput > 0 &&
          !isSneaking;

        const sinY = Math.sin(state.camYaw);
        const cosY = Math.cos(state.camYaw);
        // Camera forward on XZ plane = (-sinY, -cosY), right = (cosY, -sinY)
        const moveX = -sinY * fwdInput + cosY * sideInput;
        const moveZ = -cosY * fwdInput - sinY * sideInput;
        const moveLen = Math.hypot(moveX, moveZ);
        const baseSpeed = mode === 'creative' ? 6.6 : 4.8;
        const moveSpeed = baseSpeed * (isSneaking ? 0.48 : isSprinting ? 1.42 : 1.0);

        if (moveLen > 0.01) {
          state.vx = (moveX / moveLen) * moveSpeed;
          state.vz = (moveZ / moveLen) * moveSpeed;
          const targetYaw = Math.atan2(state.vx, state.vz);
          let diff = targetYaw - state.facingYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          state.facingYaw += diff * Math.min(1, dt * 12);
        } else {
          state.vx *= Math.pow(0.72, dt * 60);
          state.vz *= Math.pow(0.72, dt * 60);
        }

        if (state.cameraMode === 'first') {
          state.facingYaw = state.camYaw + Math.PI;
        }

        // Ladder climbing, Creative flight (double-tap Space) & Minecraft Gravity (~1.25 block jump height)
        state.onLadder = isTouchingLadder(state.px, state.py, state.pz);
        const jumpPressed = keysDown.has('Space');
        let dy = 0;

        if (state.onLadder) {
          state.isFlying = false;
          state.coyote = 0.1;
          if (fwdInput > 0 || jumpPressed) state.vy = 3.8;
          else if (fwdInput < 0 || isSneaking) state.vy = -3.8;
          else state.vy = 0;
          dy = state.vy * dt;
        } else if (mode === 'creative' && state.isFlying) {
          if (jumpPressed) state.vy = 5.6;
          else if (isSneaking) state.vy = -5.6;
          else state.vy = THREE.MathUtils.damp(state.vy, 0, 14, dt);
          state.grounded = false;
          dy = state.vy * dt;
        } else {
          if (state.grounded) state.coyote = 0.1;
          else state.coyote = Math.max(0, state.coyote - dt);

          if (jumpPressed && state.coyote > 0) {
            // Exact Minecraft jump arc: ~1.25 blocks peak height in ~0.57s
            state.vy = 8.83;
            state.grounded = false;
            state.coyote = 0;
            SoundSystem.getInstance().playDashJump();
          }
          const prevVy = state.vy;
          state.vy = Math.max(-19, state.vy - 31.2 * dt);
          dy = ((prevVy + state.vy) * 0.5) * dt;
        }

        // X Axis collision + smooth 1-block auto step-up
        const nextX = state.px + state.vx * dt;
        if (!collides3D(nextX, state.py, state.pz)) {
          state.px = nextX;
        } else if ((state.grounded || state.onLadder) && !collides3D(nextX, state.py + 1.02, state.pz)) {
          state.px = nextX;
          state.py += 1.02;
        } else {
          state.vx = 0;
        }

        // Z Axis collision + smooth 1-block auto step-up
        const nextZ = state.pz + state.vz * dt;
        if (!collides3D(state.px, state.py, nextZ)) {
          state.pz = nextZ;
        } else if ((state.grounded || state.onLadder) && !collides3D(state.px, state.py + 1.02, nextZ)) {
          state.pz = nextZ;
          state.py += 1.02;
        } else {
          state.vz = 0;
        }

        // Y Axis collision
        const targetY = state.py + dy;
        if (!collides3D(state.px, targetY, state.pz)) {
          state.py = targetY;
          state.grounded = false;
        } else {
          if (state.vy < 0) {
            state.py = Math.floor(targetY) + 1.0;
            state.grounded = true;
            state.isFlying = false;
          }
          state.vy = 0;
        }

        // Infinite X/Z world — only rescue if falling below bedrock layer
        if (state.py < 1) {
          state.py = world.getSurfaceY(state.px, state.pz) + 0.2;
          state.vy = 0;
        }

        // Stream procedural infinite chunks smoothly around the player
        const nowMs = performance.now();
        if (nowMs - state.lastStreamAt > 85) {
          state.lastStreamAt = nowMs;
          world.updateStreaming(state.px, state.pz, materialSet, castShadows, 2);
        }
        horizonSkirt.position.x = state.px;
        horizonSkirt.position.z = state.pz;

        const cxInt = Math.floor(state.px);
        const cyInt = Math.floor(state.py);
        const czInt = Math.floor(state.pz);
        if (cxInt !== state.lastCoordX || cyInt !== state.lastCoordY || czInt !== state.lastCoordZ) {
          state.lastCoordX = cxInt;
          state.lastCoordY = cyInt;
          state.lastCoordZ = czInt;
          syncHudToReact();
        }

        if (state.invuln > 0) state.invuln = Math.max(0, state.invuln - dt);
        if (state.swingTimer > 0) state.swingTimer = Math.max(0, state.swingTimer - dt);
        if (state.keyMinePulse > 0) state.keyMinePulse = Math.max(0, state.keyMinePulse - dt);

        if (moveLen > 0.05 && (state.grounded || state.onLadder)) {
          state.walkPhase += dt * 11;
        }

        // Continuous Left-Click 3D Mining
        if (state.pointerLeftDown) {
          performRaycast(false);
          const hit = state.hoverHit;
          if (hit && VOXEL_BLOCKS[hit.blockId].breakable) {
            const [bx, by, bz] = hit.coord;
            state.swingTimer = 0.16;
            if (
              !state.miningTarget ||
              state.miningTarget.coord[0] !== bx ||
              state.miningTarget.coord[1] !== by ||
              state.miningTarget.coord[2] !== bz
            ) {
              state.miningTarget = { coord: [bx, by, bz], progress: 0 };
            }
            const spd = mode === 'creative' ? 14 : getPickaxeSpeed();
            state.miningTarget.progress += (dt * spd) / Math.max(0.12, VOXEL_BLOCKS[hit.blockId].hardness);

            if (Math.random() < 0.3) {
              spawnDebris(bx + 0.5, by + 0.5, bz + 0.5, VOXEL_BLOCKS[hit.blockId].primaryColor, 1);
            }
            if (state.miningTarget.progress >= 1) {
              completeBlockBreak(bx, by, bz, hit.blockId);
              state.miningTarget = null;
            }
          } else {
            state.miningTarget = null;
          }
        } else if (state.keyMinePulse <= 0) {
          state.miningTarget = null;
        }

        // Survival 3D Mobs
        if (mode === 'survival') {
          state.mobSpawnTimer -= dt;
          const maxMobs = getNightFactor() > 0.4 ? 3 : 1;
          if (state.mobSpawnTimer <= 0 && state.mobs.length < maxMobs) {
            state.mobSpawnTimer = 13;
            const ang = Math.random() * Math.PI * 2;
            const sx = state.px + Math.cos(ang) * 9;
            const sz = state.pz + Math.sin(ang) * 9;
            const sy = world.getSurfaceY(sx, sz) + 0.1;
            const kind: 'slime' | 'creeper' =
              getNightFactor() > 0.4 && Math.random() < 0.45 ? 'creeper' : 'slime';
            const mobGroup = createMob3DModel(kind, charTextures);
            mobGroup.position.set(sx, sy, sz);
            scene.add(mobGroup);
            state.mobs.push({
              id: state.mobIdSeq++,
              kind,
              group: mobGroup,
              x: sx,
              y: sy,
              z: sz,
              vx: 0,
              vy: 0,
              vz: 0,
              hp: kind === 'creeper' ? 70 : 45,
              maxHp: kind === 'creeper' ? 70 : 45,
              grounded: false,
              jumpCd: 1,
              fuseTimer: 0,
            });
          }

          for (let i = state.mobs.length - 1; i >= 0; i--) {
            const m = state.mobs[i];
            m.jumpCd = Math.max(0, m.jumpCd - dt);
            const dx = state.px - m.x;
            const dz = state.pz - m.z;
            const dist = Math.hypot(dx, state.py - m.y, dz);
            if (dist > 22) {
              scene.remove(m.group);
              state.mobs.splice(i, 1);
              continue;
            }
            const horiz = Math.max(0.01, Math.hypot(dx, dz));
            if (dist < 11 && dist > 0.9) {
              const spd = m.kind === 'creeper' ? 2.1 : 1.7;
              m.vx = THREE.MathUtils.damp(m.vx, (dx / horiz) * spd, 4, dt);
              m.vz = THREE.MathUtils.damp(m.vz, (dz / horiz) * spd, 4, dt);
              m.group.rotation.y = Math.atan2(dx, dz);
            }
            if (m.kind === 'slime' && m.grounded && m.jumpCd <= 0 && dist < 10) {
              m.vy = 6.2;
              m.grounded = false;
              m.jumpCd = 1.6;
            }
            m.vy = Math.max(-14, m.vy - 18 * dt);

            const mx = m.x + m.vx * dt;
            if (!world.isSolid(Math.floor(mx), Math.floor(m.y + 0.3), Math.floor(m.z))) {
              m.x = mx;
            } else if (m.grounded) {
              m.vy = 6.4;
              m.grounded = false;
            }
            const mz = m.z + m.vz * dt;
            if (!world.isSolid(Math.floor(m.x), Math.floor(m.y + 0.3), Math.floor(mz))) {
              m.z = mz;
            }
            const my = m.y + m.vy * dt;
            if (!world.isSolid(Math.floor(m.x), Math.floor(my), Math.floor(m.z))) {
              m.y = my;
              m.grounded = false;
            } else {
              if (m.vy < 0) {
                m.y = Math.floor(my) + 1.0;
                m.grounded = true;
              }
              m.vy = 0;
            }
            m.group.position.set(m.x, m.y, m.z);

            if (dist < 1.2) {
              damagePlayer(m.kind === 'creeper' ? 22 : 14);
            }
          }
        }

        AchievementManager.tickErrorFree('voxel_craft', rawDt * 1000);
      }

      // Update 3D Debris Cubes
      for (let i = debrisList.length - 1; i >= 0; i--) {
        const d = debrisList[i];
        d.life -= dt;
        d.vy -= 14 * dt;
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;
        d.mesh.rotation.x += d.rx * dt;
        d.mesh.rotation.y += d.ry * dt;
        d.mesh.scale.setScalar(Math.max(0.01, d.life * 1.5));
        if (d.life <= 0) {
          scene.remove(d.mesh);
          debrisList.splice(i, 1);
        }
      }

      // Animate 3D Miner Rig & First-Person Arm
      minerRig.root.position.set(state.px, state.py, state.pz);
      minerRig.bodyPivot.rotation.y = state.facingYaw;
      minerRig.bodyPivot.visible = state.cameraMode === 'third';

      const legSwing = Math.sin(state.walkPhase) * 0.52 * (Math.hypot(state.vx, state.vz) > 0.4 ? 1 : 0);
      minerRig.leftLeg.rotation.x = legSwing;
      minerRig.rightLeg.rotation.x = -legSwing;
      minerRig.leftArm.rotation.x = -legSwing * 0.7;
      minerRig.rightArm.rotation.x =
        state.swingTimer > 0
          ? -1.15 + Math.sin(state.swingTimer * 26) * 0.95
          : legSwing * 0.55;

      minerRig.firstPersonArm.visible = state.cameraMode === 'first';
      if (minerRig.firstPersonArm.visible) {
        const speedNorm = Math.min(1, Math.hypot(state.vx, state.vz) / 4.8);
        const bobX = Math.cos(state.walkPhase) * 0.024 * speedNorm;
        const bobY = Math.abs(Math.sin(state.walkPhase)) * 0.026 * speedNorm;
        const swingAmt =
          state.swingTimer > 0 ? Math.sin((0.25 - state.swingTimer) * 24) * 0.65 : 0;
        minerRig.firstPersonArm.position.set(
          0.42 + bobX,
          -0.34 - bobY,
          -0.62 - swingAmt * 0.14
        );
        minerRig.firstPersonArm.rotation.set(swingAmt * -0.95, 0, swingAmt * 0.35);
      }

      // Broadcast local player 3D position (~15 Hz) & interpolate remote multiplayer miners
      const nowMs = performance.now();
      const mpSnapNow = multiplayerClient.getSnapshot();
      if (mpSnapNow.room?.status === 'playing' && nowMs - lastPosSentMs >= 66) {
        lastPosSentMs = nowMs;
        multiplayerClient.sendAction('voxel_pos', {
          x: Number(state.px.toFixed(2)),
          y: Number(state.py.toFixed(2)),
          z: Number(state.pz.toFixed(2)),
          yaw: Number(state.facingYaw.toFixed(2)),
        });
      }
      for (const [remoteId, rm] of remoteMiners.entries()) {
        if (nowMs - rm.lastSeen > 12000) {
          scene.remove(rm.rig.root);
          remoteMiners.delete(remoteId);
          continue;
        }
        const dx = rm.targetX - rm.rig.root.position.x;
        const dy = rm.targetY - rm.rig.root.position.y;
        const dz = rm.targetZ - rm.rig.root.position.z;
        const moved = Math.hypot(dx, dz);
        rm.rig.root.position.x = THREE.MathUtils.damp(rm.rig.root.position.x, rm.targetX, 11, dt);
        rm.rig.root.position.y = THREE.MathUtils.damp(rm.rig.root.position.y, rm.targetY, 11, dt);
        rm.rig.root.position.z = THREE.MathUtils.damp(rm.rig.root.position.z, rm.targetZ, 11, dt);
        rm.rig.bodyPivot.rotation.y = rm.targetYaw;
        if (moved > 0.04) {
          rm.walkPhase += dt * 11;
          const rSwing = Math.sin(rm.walkPhase) * 0.5;
          rm.rig.leftLeg.rotation.x = rSwing;
          rm.rig.rightLeg.rotation.x = -rSwing;
          rm.rig.leftArm.rotation.x = -rSwing * 0.7;
          rm.rig.rightArm.rotation.x = rSwing * 0.6;
        } else {
          rm.rig.leftLeg.rotation.x = 0;
          rm.rig.rightLeg.rotation.x = 0;
          rm.rig.leftArm.rotation.x = 0;
          rm.rig.rightArm.rotation.x = 0;
        }
      }

      // Animate hanging lanterns & flickering torches
      for (let i = 0; i < world.animatedLanterns.length; i++) {
        world.animatedLanterns[i].rotation.z = Math.sin(state.elapsed * 2.2 + i) * 0.08;
      }
      for (let i = 0; i < world.animatedTorches.length; i++) {
        const fl = 0.92 + Math.sin(state.elapsed * 14 + i * 2) * 0.14;
        world.animatedTorches[i].scale.set(fl, fl, fl);
      }

      // Pixelated Mining Crack Overlay
      if (state.miningTarget && state.miningTarget.progress > 0) {
        crackCube.visible = true;
        crackCube.position.set(
          state.miningTarget.coord[0] + 0.5,
          state.miningTarget.coord[1] + 0.5,
          state.miningTarget.coord[2] + 0.5
        );
        crackMat.opacity = Math.min(0.92, 0.25 + state.miningTarget.progress * 0.7);
      } else {
        crackCube.visible = false;
      }

      // Dynamic Climate Cycle & Storm Lightning
      if (!state.blocked) {
        state.weatherTimer -= dt;
        if (state.weatherTimer <= 0) {
          state.weatherTimer = 42 + Math.random() * 16;
          if (biomeId === 'arctic_peaks') {
            state.weather = state.weather === 'snow' ? 'clear' : 'snow';
          } else if (biomeId === 'volcanic_crater') {
            state.weather =
              state.weather === 'ash' ? 'storm' : state.weather === 'storm' ? 'clear' : 'ash';
          } else {
            state.weather =
              state.weather === 'clear' ? 'rain' : state.weather === 'rain' ? 'storm' : 'clear';
          }
          if (state.weather === 'storm') state.lightningTimer = 2.4;
          syncHudToReact();
        }

        if (state.weather === 'storm') {
          state.lightningTimer -= dt;
          if (state.lightningTimer <= 0) {
            state.lightningTimer = 5.5 + Math.random() * 6.5;
            state.lightningFlash = 1.0;
            SoundSystem.getInstance().playWeatherThunder();
          }
        }
        if (state.lightningFlash > 0) {
          state.lightningFlash = Math.max(0, state.lightningFlash - dt * 3.8);
        }
      }

      // Animate Drifting 3D Voxel Clouds
      const cloudWind = state.weather === 'storm' ? 1.45 : state.weather === 'clear' ? 0.48 : 0.85;
      for (let i = 0; i < CLOUD_COUNT; i++) {
        cloudOffsetsX[i] += cloudWind * dt;
        if (cloudOffsetsX[i] > 24) cloudOffsetsX[i] -= 48;
        _cloudDummy.position.set(
          state.px + cloudOffsetsX[i],
          cloudOffsetsY[i],
          state.pz + cloudOffsetsZ[i]
        );
        _cloudDummy.scale.set(cloudScaleX[i], 0.72, cloudScaleZ[i]);
        _cloudDummy.updateMatrix();
        cloudMesh.setMatrixAt(i, _cloudDummy.matrix);
      }
      cloudMesh.instanceMatrix.needsUpdate = true;

      // Animate 3D Precipitation Pool (Rain / Storm / Snow / Volcanic Ash) with Cave-Roof Occlusion
      if (state.weather === 'clear') {
        weatherMesh.visible = false;
      } else {
        weatherMesh.visible = true;
        const isRain = state.weather === 'rain' || state.weather === 'storm';
        const isSnow = state.weather === 'snow';
        if (state.weather === 'storm') {
          weatherMat.color.setHex(0x93c5fd);
          weatherMat.opacity = 0.88;
        } else if (state.weather === 'rain') {
          weatherMat.color.setHex(0x7dd3fc);
          weatherMat.opacity = 0.78;
        } else if (isSnow) {
          weatherMat.color.setHex(0xf8fafc);
          weatherMat.opacity = 0.92;
        } else {
          weatherMat.color.setHex(0xfb923c);
          weatherMat.opacity = 0.86;
        }

        const fallVel = state.weather === 'storm' ? -19.5 : isRain ? -15.5 : isSnow ? -2.4 : -2.1;
        const windVel = state.weather === 'storm' ? 3.8 : isRain ? 1.4 : isSnow ? 0.75 : 1.1;

        for (let i = 0; i < WEATHER_COUNT; i++) {
          const sp = wSpeed[i];
          const sway =
            isSnow || !isRain
              ? Math.sin(state.elapsed * 2.4 + wPhase[i]) * (isSnow ? 0.9 : 1.35)
              : 0;
          wPosX[i] += (windVel * sp + sway) * dt;
          wPosY[i] += fallVel * sp * dt;
          if (!isRain) {
            wPosZ[i] += Math.cos(state.elapsed * 2.0 + wPhase[i]) * 0.65 * dt;
          }

          // Keep precipitation wrapped in a 24x17x24 box around the player
          if (wPosX[i] - state.px > 12) wPosX[i] -= 24;
          else if (wPosX[i] - state.px < -12) wPosX[i] += 24;
          if (wPosZ[i] - state.pz > 12) wPosZ[i] -= 24;
          else if (wPosZ[i] - state.pz < -12) wPosZ[i] += 24;

          const minY = Math.max(2, state.py - 3.5);
          const maxY = Math.min(22, state.py + 13.5);
          if (wPosY[i] < minY || wPosY[i] > maxY) {
            wPosY[i] = maxY - Math.random() * 2.5;
            wPosX[i] = state.px + (Math.random() - 0.5) * 24;
            wPosZ[i] = state.pz + (Math.random() - 0.5) * 24;
          }

          // Shelter check: hide particles under solid roofs or deep inside caves
          const gx = Math.floor(wPosX[i]);
          const gy = Math.floor(wPosY[i]);
          const gz = Math.floor(wPosZ[i]);
          let sheltered = world.isSolid(gx, gy, gz);
          if (!sheltered) {
            for (let cy = gy + 1; cy <= 20; cy += 2) {
              if (world.isSolid(gx, cy, gz)) {
                sheltered = true;
                break;
              }
            }
          }

          _weatherDummy.position.set(wPosX[i], wPosY[i], wPosZ[i]);
          if (sheltered) {
            _weatherDummy.scale.set(0, 0, 0);
          } else if (isRain) {
            _weatherDummy.rotation.set(0, 0, state.weather === 'storm' ? -0.18 : -0.07);
            _weatherDummy.scale.set(0.04, 0.52, 0.04);
          } else if (isSnow) {
            _weatherDummy.rotation.set(
              state.elapsed + wPhase[i],
              state.elapsed * 0.8 + wPhase[i],
              0
            );
            _weatherDummy.scale.set(0.13, 0.13, 0.13);
          } else {
            _weatherDummy.rotation.set(state.elapsed * 1.4, wPhase[i], 0);
            _weatherDummy.scale.set(0.11, 0.11, 0.11);
          }
          _weatherDummy.updateMatrix();
          weatherMesh.setMatrixAt(i, _weatherDummy.matrix);
        }
        weatherMesh.instanceMatrix.needsUpdate = true;
      }

      // Dynamic Lighting (Sun/Moon/Stars + Sunset + Weather + Lightning + Cave PointLights)
      const night = getNightFactor();
      const sunAngle = (state.dayTime - 0.14) * Math.PI * 2;
      const orbitR = 78;
      sunMesh.position.set(
        state.px + Math.cos(sunAngle) * orbitR,
        12 + Math.sin(sunAngle) * orbitR,
        state.pz - 18
      );
      sunMesh.lookAt(state.px, 12, state.pz);
      sunMesh.visible = state.weather !== 'storm' && sunMesh.position.y > 4;

      moonMesh.position.set(
        state.px - Math.cos(sunAngle) * orbitR,
        12 - Math.sin(sunAngle) * orbitR,
        state.pz - 18
      );
      moonMesh.lookAt(state.px, 12, state.pz);
      moonMesh.visible = state.weather !== 'storm' && moonMesh.position.y > 4;

      starPoints.position.set(state.px, 12, state.pz);
      starMat.opacity =
        state.weather === 'clear' ? THREE.MathUtils.clamp((night - 0.25) * 1.25, 0, 0.95) : 0;
      starPoints.visible = starMat.opacity > 0.02;

      _skyTarget.copy(_skyDay);
      if (state.weather === 'rain') _skyTarget.lerp(_skyRain, 0.72);
      else if (state.weather === 'storm') _skyTarget.lerp(_skyStorm, 0.88);
      else if (state.weather === 'snow') _skyTarget.lerp(_skySnow, 0.65);
      else if (state.weather === 'ash') _skyTarget.lerp(_skyAsh, 0.82);

      const dawnDist = Math.abs(state.dayTime - 0.14);
      const duskDist = Math.abs(state.dayTime - 0.70);
      const sunsetBlend =
        Math.max(Math.max(0, 1 - dawnDist / 0.08), Math.max(0, 1 - duskDist / 0.08)) * 0.68;
      if (sunsetBlend > 0.01 && state.weather === 'clear') {
        _skyTarget.lerp(_skySunset, sunsetBlend);
      }

      _skyTarget.lerp(_skyNight, night);
      // Darken subtly when deep inside caverns for rich cave & crystal contrast
      const undergroundBlend = THREE.MathUtils.clamp((11.5 - state.py) / 5.5, 0, 0.78);
      _skyTarget.lerp(_skyNight, undergroundBlend);
      if (state.lightningFlash > 0) {
        const flicker = state.lightningFlash * (0.65 + Math.sin(state.elapsed * 55) * 0.35);
        _skyTarget.lerp(_skyLightning, THREE.MathUtils.clamp(flicker, 0, 0.92));
      }
      _skyCurrent.lerp(_skyTarget, Math.min(1, dt * 4.2));

      (scene.background as THREE.Color).copy(_skyCurrent);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(_skyCurrent);
        const targetDensity =
          state.weather === 'storm'
            ? 0.036
            : state.weather === 'rain' || state.weather === 'ash'
            ? 0.028
            : state.weather === 'snow'
            ? 0.026
            : 0.017;
        scene.fog.density = THREE.MathUtils.damp(scene.fog.density, targetDensity, 3.5, dt);
      }

      const weatherCloudTint =
        state.weather === 'storm'
          ? 0x475569
          : state.weather === 'rain'
          ? 0x94a3b8
          : state.weather === 'ash'
          ? 0x78716c
          : 0xf8fafc;
      cloudMat.color.setHex(weatherCloudTint).lerp(_skyNight, night * 0.72);
      if (state.lightningFlash > 0) {
        cloudMat.color.lerp(_skyLightning, state.lightningFlash * 0.75);
      }

      const weatherSunMult =
        state.weather === 'storm'
          ? 0.38
          : state.weather === 'rain'
          ? 0.62
          : state.weather === 'snow'
          ? 0.74
          : state.weather === 'ash'
          ? 0.68
          : 1.0;
      const flashBoost = state.lightningFlash * 3.1;
      sunLight.intensity = Math.max(0.24, 1.55 * (1 - night * 0.78) * weatherSunMult + flashBoost);
      hemiLight.intensity = Math.max(0.42, 1.0 * (1 - night * 0.45) * (0.72 + weatherSunMult * 0.28) + flashBoost * 0.45);
      sunLight.position.set(state.px + 14, state.py + 22, state.pz + 14);
      sunLight.target.position.set(state.px, state.py, state.pz);

      // Dim miner lantern/light outdoors in bright daylight; boost underground or at night
      const caveFactor = THREE.MathUtils.clamp((11.8 - state.py) / 4.0, 0, 1);
      minerRig.headlampLight.intensity = Math.max(0, Math.max(caveFactor, night * 0.75) * 5.2);

      // Assign 6 closest glowing lanterns/torches/crystals to the reusable PointLight pool
      const sortedLights = world.lightSources
        .map((ls) => ({
          ls,
          d2: (ls.x - state.px) ** 2 + (ls.y - state.py) ** 2 + (ls.z - state.pz) ** 2,
        }))
        .sort((a, b) => a.d2 - b.d2);

      for (let i = 0; i < cavePointLights.length; i++) {
        const pl = cavePointLights[i];
        const entry = sortedLights[i];
        if (entry && entry.d2 < 240) {
          const pulse = 0.92 + Math.sin(state.elapsed * 5 + i * 1.8) * 0.08;
          pl.position.set(entry.ls.x, entry.ls.y, entry.ls.z);
          pl.color.setHex(entry.ls.color);
          pl.intensity = entry.ls.intensity * pulse;
          pl.distance = entry.ls.distance;
        } else {
          pl.intensity = 0;
        }
      }

      // Smooth Damped 3rd-Person or 1st-Person Camera
      if (state.cameraMode === 'third') {
        const horizDist = Math.cos(state.camPitch) * state.camDist;
        const vertDist = Math.sin(state.camPitch) * state.camDist;
        _vecA.set(
          state.px + Math.sin(state.camYaw) * horizDist,
          state.py + 1.55 + vertDist,
          state.pz + Math.cos(state.camYaw) * horizDist
        );
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _vecA.x, 8, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _vecA.y, 8, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _vecA.z, 8, dt);
        _vecB.set(state.px, state.py + 1.25, state.pz);
        camera.lookAt(_vecB);
      } else {
        const eyeY = state.py + (state.isSneaking ? 1.28 : 1.48);
        camera.position.set(state.px, eyeY, state.pz);
        _vecC.set(
          state.px - Math.sin(state.camYaw) * Math.cos(state.camPitch) * 6,
          eyeY - Math.sin(state.camPitch) * 6,
          state.pz - Math.cos(state.camYaw) * Math.cos(state.camPitch) * 6
        );
        camera.lookAt(_vecC);
      }

      // Periodic 2D Underground Radar Redraw when toggled open
      if (state.minimapVisible && performance.now() - state.lastMinimapAt > 180) {
        state.lastMinimapAt = performance.now();
        drawMinimap2D();
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      unsubMpVoxel();
      remoteMiners.forEach((rm) => scene.remove(rm.rig.root));
      remoteMiners.clear();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', syncViewportSize);
      document.removeEventListener('fullscreenchange', onFullscreenResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('clinical-settings-changed', onClinicalChanged);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.domElement.removeEventListener('wheel', onWheel);

      cursorGeo.dispose();
      cursorMat.dispose();
      crackTex.dispose();
      crackGeo.dispose();
      crackMat.dispose();
      debrisGeo.dispose();
      sunGeo.dispose();
      sunMat.dispose();
      moonGeo.dispose();
      moonMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      cloudGeo.dispose();
      cloudMat.dispose();
      weatherGeo.dispose();
      weatherMat.dispose();
      horizonSkirt.geometry.dispose();
      (horizonSkirt.material as THREE.Material).dispose();
      world.dispose();
      materialSet.dispose();
      charTextures.dispose();
      unsubQuality();
      envTarget?.dispose();
      renderer.dispose();
      apiRef.current = null;
    };
  }, [biomeId, mode, worldSeed]);

  const canCraftRecipe = (recipe: VoxelCraftRecipe): boolean => {
    if (mode === 'creative') return true;
    return Object.entries(recipe.cost).every(
      ([k, v]) => (hud.inventory[k as VoxelBlockId] ?? 0) >= (v ?? 0)
    );
  };

  const hpRatio = mode === 'creative' ? 1 : hud.hp / hud.maxHp;

  return (
    <div
      className={`relative w-full overflow-hidden bg-[#060d1f] select-none ${
        isFullscreen
          ? 'h-full min-h-screen rounded-none border-0'
          : 'h-[640px] rounded-xl border border-slate-800 shadow-2xl'
      }`}
    >
      {/* Isolated WebGL 3D Canvas Container */}
      <div ref={mountRef} className="w-full h-full cursor-crosshair" />

      {/* Classic Minecraft White '+' Crosshair */}
      {hud.cameraMode === 'first' && !craftOpen && !pauseOpen && !gameOver && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="relative w-4 h-4 flex items-center justify-center">
            <div className="w-4 h-0.5 bg-white/95 shadow-[0_0_2px_rgba(0,0,0,0.95)] absolute" />
            <div className="h-4 w-0.5 bg-white/95 shadow-[0_0_2px_rgba(0,0,0,0.95)] absolute" />
          </div>
        </div>
      )}

      {/* TOP BAR HUD — Minecraft Stone-Bevel Style (zero backdrop-filter over WebGL) */}
      {isCompactVoxel ? (
        <div className="absolute top-0 inset-x-0 min-h-[46px] px-2 pt-[max(0.25rem,env(safe-area-inset-top))] pb-1 bg-[#141416]/94 border-b-2 border-[#3f3f46] flex items-center justify-between gap-1.5 z-10">
          {/* Compact Left: Heart + HP + Level */}
          <div className="flex items-center gap-1.5 px-2 py-1 bg-[#1c1c20] border-2 border-[#3f3f46] font-mono text-[11px] font-bold tabular-nums shrink-0">
            <svg viewBox="0 0 9 9" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
              <path d="M1 1h2v1h1v1h1V2h1V1h2v1h1v3H8v1H7v1H6v1H5v1H4V8H3V7H2V6H1V5H0V2h1z" fill="#18181b" />
              <path d="M1 2h2v1h1v1h1V3h1V2h2v3H7v1H6v1H5v1H4V7H3V6H2V5H1z" fill="#dc2626" />
              <rect x="2" y="2" width="1" height="1" fill="#fca5a5" />
            </svg>
            <span className="text-rose-300">{Math.round(hpRatio * 100)}%</span>
            <span className="text-[#80ff20] border-l border-[#3f3f46] pl-1.5">N{hud.pickaxeLevel}</span>
          </div>

          {/* Compact Center: Ore Counter */}
          <div className="px-2 py-1 bg-[#1c1c20] border-2 border-[#3f3f46] flex items-center gap-2 font-mono text-[11px] font-bold text-zinc-100 tabular-nums overflow-x-auto no-scrollbar">
            <span className="flex items-center gap-1" title="Carbón">
              <span className="w-2.5 h-2.5 bg-zinc-600 border border-zinc-400 inline-block" />
              {hud.coal}
            </span>
            <span className="flex items-center gap-1" title="Hierro">
              <span className="w-2.5 h-2 bg-zinc-200 border border-zinc-400 inline-block" />
              {hud.iron}
            </span>
            <span className="flex items-center gap-1 text-yellow-300" title="Oro">
              <span className="w-2.5 h-2 bg-yellow-400 border border-amber-600 inline-block" />
              {hud.gold}
            </span>
            <span className="flex items-center gap-1 text-cyan-300" title="Diamante">
              <span className="w-2.5 h-2.5 rotate-45 bg-cyan-400 border border-cyan-100 inline-block" />
              {hud.diamond}
            </span>
          </div>

          {/* Compact Right: Craft, Map, Pause (Settings & Fullscreen inside Pause modal) */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => {
                SoundSystem.getInstance().playButtonClick();
                setPauseOpen(false);
                setCraftOpen((v) => !v);
              }}
              title="Cofre de Crafteo [C]"
              className={`touch-btn w-9 h-9 rounded-none border-2 flex items-center justify-center transition ${
                craftOpen
                  ? 'bg-amber-700/60 border-amber-300 text-amber-200'
                  : 'bg-[#27272a] border-[#52525b] text-amber-300'
              }`}
            >
              <Package className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                SoundSystem.getInstance().playButtonClick();
                setMinimapOpen((v) => !v);
              }}
              title="Radar Subterráneo [M]"
              className={`touch-btn w-9 h-9 rounded-none border-2 flex items-center justify-center transition ${
                minimapOpen
                  ? 'bg-emerald-800/60 border-emerald-400 text-emerald-200'
                  : 'bg-[#27272a] border-[#52525b] text-emerald-300'
              }`}
            >
              <MapIcon className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                SoundSystem.getInstance().playButtonClick();
                setCraftOpen(false);
                setPauseOpen((v) => !v);
              }}
              title="Pausa y Ajustes [P]"
              className={`touch-btn w-9 h-9 rounded-none border-2 flex items-center justify-center transition ${
                pauseOpen
                  ? 'bg-zinc-600 border-white text-white'
                  : 'bg-[#27272a] border-[#52525b] text-white'
              }`}
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="absolute top-0 inset-x-0 h-14 px-3 bg-[#141416]/94 border-b-2 border-[#3f3f46] flex items-center justify-between gap-2 z-10">
          {/* Left: Miner Portrait + 10 Minecraft Hearts + Lime-Green XP Bar */}
          <div className="flex items-center gap-2">
            {/* Miner Pixel Avatar */}
            <div className="w-10 h-10 rounded-none bg-[#27272a] border-2 border-[#71717a] flex items-center justify-center shrink-0">
              <div className="relative w-7 h-7 flex flex-col items-center justify-center">
                <div className="w-6 h-2.5 bg-yellow-400 border border-yellow-600 flex justify-end pr-0.5 pt-0.5">
                  <div className="w-1.5 h-1.5 bg-white" />
                </div>
                <div className="w-5 h-2.5 bg-[#e6a87c] flex items-center justify-center gap-1.5">
                  <span className="w-1 h-1 bg-zinc-900" />
                  <span className="w-1 h-1 bg-zinc-900" />
                </div>
                <div className="w-6 h-2 bg-red-500" />
              </div>
            </div>

            {/* 10 Minecraft Pixel Hearts */}
            <div className="px-2 py-1.5 rounded-none bg-[#1c1c20] border-2 border-t-[#0e0e11] border-l-[#0e0e11] border-b-[#52525b] border-r-[#52525b] flex items-center gap-0.5">
              {Array.from({ length: 10 }).map((_, i) => {
                const fill = Math.max(0, Math.min(1, hpRatio * 10 - i));
                return (
                  <svg
                    key={i}
                    viewBox="0 0 9 9"
                    className="w-3 h-3 sm:w-3.5 sm:h-3.5"
                    aria-hidden="true"
                  >
                    <path
                      d="M1 1h2v1h1v1h1V2h1V1h2v1h1v3H8v1H7v1H6v1H5v1H4V8H3V7H2V6H1V5H0V2h1z"
                      fill="#18181b"
                    />
                    {fill >= 0.75 ? (
                      <path
                        d="M1 2h2v1h1v1h1V3h1V2h2v3H7v1H6v1H5v1H4V7H3V6H2V5H1z"
                        fill="#dc2626"
                      />
                    ) : fill >= 0.25 ? (
                      <path d="M1 2h2v1h1v1h0.5v4H4V7H3V6H2V5H1z" fill="#dc2626" />
                    ) : (
                      <path
                        d="M1 2h2v1h1v1h1V3h1V2h2v3H7v1H6v1H5v1H4V7H3V6H2V5H1z"
                        fill="#3f3f46"
                      />
                    )}
                    {fill >= 0.25 && <rect x="2" y="2" width="1" height="1" fill="#fca5a5" />}
                  </svg>
                );
              })}
            </div>

            {/* Pickaxe Level + Segmented Minecraft Lime-Green XP Bar */}
            <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-none bg-[#1c1c20] border-2 border-t-[#0e0e11] border-l-[#0e0e11] border-b-[#52525b] border-r-[#52525b]">
              <Pickaxe className="w-4 h-4 text-[#80ff20]" />
              <div className="flex flex-col">
                <span className="text-[11px] font-bold font-mono text-[#80ff20] leading-none">
                  NV. {hud.pickaxeLevel} <span className="text-zinc-300">3D</span>
                </span>
                <div className="w-24 h-2 mt-1 rounded-none bg-[#18181b] border border-[#52525b] overflow-hidden">
                  <div
                    className="h-full bg-[#80ff20] transition-all duration-200"
                    style={{ width: `${Math.round(hud.xpProgress * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Live Infinite World Coordinates */}
            <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-none bg-[#1c1c20] border-2 border-[#3f3f46] font-mono text-[10px] font-bold text-zinc-200">
              <Compass className="w-3.5 h-3.5 text-amber-400" />
              <span>
                {hud.posX}, {hud.posY}, {hud.posZ}
              </span>
            </div>

            {/* Clickable Dynamic Weather Toggle [K] */}
            <button
              onClick={() => apiRef.current?.cycleWeather()}
              title="Cambiar Clima [K]"
              className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-none bg-[#27272a] border-2 font-mono text-[10px] font-bold hover:bg-[#3f3f46] transition ${
                WEATHER_META[hud.weather].colorClass
              }`}
            >
              {hud.weather === 'clear' && <Sun className="w-3.5 h-3.5" />}
              {hud.weather === 'rain' && <CloudRain className="w-3.5 h-3.5" />}
              {hud.weather === 'storm' && <CloudLightning className="w-3.5 h-3.5" />}
              {hud.weather === 'snow' && <Snowflake className="w-3.5 h-3.5" />}
              {hud.weather === 'ash' && <Flame className="w-3.5 h-3.5" />}
              <span>{WEATHER_META[hud.weather].label}</span>
            </button>
          </div>

          {/* Center: Ore Counter Stone Strip */}
          <div className="px-3 py-1.5 rounded-none bg-[#1c1c20] border-2 border-t-[#0e0e11] border-l-[#0e0e11] border-b-[#52525b] border-r-[#52525b] flex items-center gap-3.5 font-mono text-xs font-bold text-zinc-100">
            <span className="flex items-center gap-1.5" title="Carbón">
              <span className="w-3 h-3 rounded-none bg-zinc-600 border border-zinc-400 inline-block" />
              {hud.coal}
            </span>
            <span className="flex items-center gap-1.5" title="Hierro">
              <span className="w-3.5 h-2.5 rounded-none bg-zinc-200 border border-zinc-400 inline-block" />
              {hud.iron}
            </span>
            <span className="flex items-center gap-1.5 text-yellow-300" title="Oro">
              <span className="w-3.5 h-2.5 rounded-none bg-yellow-400 border border-amber-600 inline-block" />
              {hud.gold}
            </span>
            <span className="flex items-center gap-1.5 text-cyan-300" title="Diamante">
              <span className="w-3 h-3 rotate-45 bg-cyan-400 border border-cyan-100 inline-block" />
              {hud.diamond}
            </span>
          </div>

          {/* Right: Square Minecraft Action Buttons */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                SoundSystem.getInstance().playButtonClick();
                setPauseOpen(false);
                setCraftOpen((v) => !v);
              }}
              title="Cofre de Crafteo [C]"
              className={`w-9 h-9 rounded-none border-2 flex items-center justify-center transition ${
                craftOpen
                  ? 'bg-amber-700/60 border-amber-300 text-amber-200'
                  : 'bg-[#27272a] border-t-[#52525b] border-l-[#52525b] border-b-[#18181b] border-r-[#18181b] text-amber-300 hover:bg-[#3f3f46]'
              }`}
            >
              <Package className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                SoundSystem.getInstance().playButtonClick();
                setMinimapOpen((v) => !v);
              }}
              title="Radar Subterráneo [M]"
              className={`w-9 h-9 rounded-none border-2 flex items-center justify-center transition ${
                minimapOpen
                  ? 'bg-emerald-800/60 border-emerald-400 text-emerald-200'
                  : 'bg-[#27272a] border-t-[#52525b] border-l-[#52525b] border-b-[#18181b] border-r-[#18181b] text-emerald-300 hover:bg-[#3f3f46]'
              }`}
            >
              <MapIcon className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                SoundSystem.getInstance().playButtonClick();
                window.dispatchEvent(new CustomEvent('open-clinical-settings'));
              }}
              title="Ajustes Clínicos Dicópticos"
              className="w-9 h-9 rounded-none bg-[#27272a] border-2 border-t-[#52525b] border-l-[#52525b] border-b-[#18181b] border-r-[#18181b] text-zinc-200 hover:bg-[#3f3f46] flex items-center justify-center transition"
            >
              <Settings className="w-4 h-4" />
            </button>

            {onToggleFullscreen && (
              <button
                onClick={() => {
                  SoundSystem.getInstance().playButtonClick();
                  onToggleFullscreen();
                }}
                title={isFullscreen ? 'Salir de Pantalla Completa' : 'Pantalla Completa'}
                className={`w-9 h-9 rounded-none border-2 flex items-center justify-center transition ${
                  isFullscreen
                    ? 'bg-sky-800/60 border-sky-400 text-sky-200'
                    : 'bg-[#27272a] border-t-[#52525b] border-l-[#52525b] border-b-[#18181b] border-r-[#18181b] text-sky-300 hover:bg-[#3f3f46]'
                }`}
              >
                {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
              </button>
            )}

            <button
              onClick={() => {
                SoundSystem.getInstance().playButtonClick();
                setCraftOpen(false);
                setPauseOpen((v) => !v);
              }}
              title="Pausa [P]"
              className={`w-9 h-9 rounded-none border-2 flex items-center justify-center transition ${
                pauseOpen
                  ? 'bg-zinc-600 border-white text-white'
                  : 'bg-[#27272a] border-t-[#52525b] border-l-[#52525b] border-b-[#18181b] border-r-[#18181b] text-white hover:bg-[#3f3f46]'
              }`}
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Subtle Floating Toast Notification */}
      {toastMsg && (
        <div className="pointer-events-none absolute top-14 sm:top-16 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-none bg-[#18181b]/95 border-2 border-[#71717a] text-white font-mono text-xs font-bold z-20 shadow-lg max-w-[92vw] text-center">
          {toastMsg}
        </div>
      )}

      {/* Optional Floating Infinite Underground Minimap Radar [M] */}
      {minimapOpen && (
        <div className="absolute top-14 sm:top-16 right-2 sm:right-3 p-2 rounded-none bg-[#18181b]/95 border-2 border-[#71717a] shadow-xl z-20">
          <div className="flex items-center justify-between text-[10px] font-mono font-bold text-[#80ff20] mb-1 px-0.5">
            <span className="flex items-center gap-1">
              <Compass className="w-3 h-3" /> MAPA [M]
            </span>
            <span className="text-zinc-400">DÍA {hud.dayCount}</span>
          </div>
          <div className="text-[10px] font-mono text-amber-300/90 text-center mb-1.5 bg-[#27272a] px-1.5 py-0.5 border border-[#3f3f46]">
            X:{hud.posX} &nbsp; Y:{hud.posY} &nbsp; Z:{hud.posZ}
          </div>
          <canvas
            ref={minimapCanvasRef}
            width={168}
            height={168}
            className={`border-2 border-[#3f3f46] block ${isCompactVoxel ? 'w-32 h-32' : ''}`}
          />
        </div>
      )}

      {/* COLLAPSIBLE UNIFIED BOTTOM CONTROL DOCK + VISUAL HOTBAR */}
      <div
        className={`absolute left-1/2 -translate-x-1/2 z-10 flex flex-col items-center transition-transform duration-200 ${
          isCompactVoxel
            ? 'bottom-[max(0.35rem,env(safe-area-inset-bottom))] w-[calc(100%-0.75rem)] max-w-xl'
            : 'bottom-2.5 max-w-[98%]'
        } ${
          dockCollapsed
            ? isCompactVoxel
              ? 'translate-y-[118px]'
              : 'translate-y-[94px]'
            : 'translate-y-0'
        }`}
      >
        <button
          onClick={() => setDockCollapsed((v) => !v)}
          className="touch-btn mb-1 px-3 py-1 rounded-none bg-[#18181b]/95 border-2 border-b-0 border-[#52525b] text-[10px] font-mono font-bold text-zinc-300 hover:text-white flex items-center gap-1"
          title="Ocultar / Mostrar Controles [H]"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3 h-3" /> Controles 3D {isCompactVoxel ? '' : '[H]'}
            </>
          ) : (
            <>
              <ChevronDown className="w-3 h-3" /> Ocultar HUD {isCompactVoxel ? '' : '[H]'}
            </>
          )}
        </button>

        {isCompactVoxel ? (
          <div className="w-full px-2 py-1.5 rounded-none bg-[#18181b]/95 border-2 border-[#4a4a52] shadow-2xl flex flex-col gap-1.5">
            {/* Row 1: Scrollable Visual Hotbar */}
            <div className="w-full overflow-x-auto no-scrollbar flex justify-center">
              <VoxelHotbar
                activeBlockId={hud.activeBuild}
                inventory={hud.inventory}
                mode={mode}
                onSelectSlot={(idx) => apiRef.current?.selectHotbarSlot(idx)}
              />
            </div>

            {/* Row 2: Movement + Camera + Pickaxe/Torch */}
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1">
                <button
                  onPointerDown={() => apiRef.current?.setMoveLeft(true)}
                  onPointerUp={() => apiRef.current?.setMoveLeft(false)}
                  onPointerLeave={() => apiRef.current?.setMoveLeft(false)}
                  onPointerCancel={() => apiRef.current?.setMoveLeft(false)}
                  className="touch-btn w-10 h-10 rounded-none bg-[#27272a] border-2 border-[#52525b] text-zinc-100 flex items-center justify-center active:bg-zinc-600"
                  aria-label="Mover Izquierda"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onPointerDown={() => apiRef.current?.setMoveForward(true)}
                  onPointerUp={() => apiRef.current?.setMoveForward(false)}
                  onPointerLeave={() => apiRef.current?.setMoveForward(false)}
                  onPointerCancel={() => apiRef.current?.setMoveForward(false)}
                  className="touch-btn w-10 h-10 rounded-none bg-[#27272a] border-2 border-[#52525b] text-zinc-100 flex items-center justify-center active:bg-zinc-600"
                  aria-label="Avanzar"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <button
                  onPointerDown={() => apiRef.current?.setMoveBackward(true)}
                  onPointerUp={() => apiRef.current?.setMoveBackward(false)}
                  onPointerLeave={() => apiRef.current?.setMoveBackward(false)}
                  onPointerCancel={() => apiRef.current?.setMoveBackward(false)}
                  className="touch-btn w-10 h-10 rounded-none bg-[#27272a] border-2 border-[#52525b] text-zinc-100 flex items-center justify-center active:bg-zinc-600"
                  aria-label="Retroceder"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
                <button
                  onPointerDown={() => apiRef.current?.setMoveRight(true)}
                  onPointerUp={() => apiRef.current?.setMoveRight(false)}
                  onPointerLeave={() => apiRef.current?.setMoveRight(false)}
                  onPointerCancel={() => apiRef.current?.setMoveRight(false)}
                  className="touch-btn w-10 h-10 rounded-none bg-[#27272a] border-2 border-[#52525b] text-zinc-100 flex items-center justify-center active:bg-zinc-600"
                  aria-label="Mover Derecha"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => apiRef.current?.toggleCameraMode()}
                  className="touch-btn h-10 px-2 rounded-none bg-[#27272a] border-2 border-[#52525b] text-white font-mono text-[10px] font-bold flex items-center gap-1"
                  title="Cámara 3P/1P"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{hud.cameraMode === 'third' ? '3P' : '1P'}</span>
                </button>
                <button
                  onClick={() => apiRef.current?.triggerQuickPickaxe()}
                  className={`touch-btn relative w-11 h-10 rounded-none border-2 flex items-center justify-center transition ${
                    hud.activeAction === 'pickaxe'
                      ? 'bg-[#3f3f46] border-white text-cyan-300'
                      : 'bg-[#27272a] border-[#52525b] text-zinc-300'
                  }`}
                  title="Picar Bloque"
                >
                  <Pickaxe className="w-4 h-4" />
                </button>
                <button
                  onClick={() => apiRef.current?.triggerQuickTorch()}
                  className={`touch-btn relative w-11 h-10 rounded-none border-2 flex items-center justify-center transition ${
                    hud.activeAction === 'torch'
                      ? 'bg-[#3c2714] border-amber-400 text-amber-300'
                      : 'bg-[#27272a] border-[#52525b] text-amber-400'
                  }`}
                  title="Antorcha"
                >
                  <Flame className="w-4 h-4" />
                  <span className="absolute -top-1 -right-1 px-1 bg-amber-600 text-[9px] font-mono font-bold text-white">
                    {mode === 'creative' ? '∞' : hud.torches}
                  </span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="px-3 py-2 rounded-none bg-[#18181b]/94 border-2 border-[#4a4a52] shadow-2xl flex items-center gap-2.5 flex-wrap justify-center">
            {/* Tactile Arrow Movement (← ↑ ↓ →) + WASD Camera & Perspective Mode */}
            <div className="flex items-center gap-1">
              <button
                onPointerDown={() => apiRef.current?.setMoveLeft(true)}
                onPointerUp={() => apiRef.current?.setMoveLeft(false)}
                onPointerLeave={() => apiRef.current?.setMoveLeft(false)}
                className="w-8 h-10 rounded-none bg-[#27272a] border-2 border-t-[#52525b] border-l-[#52525b] border-b-[#18181b] border-r-[#18181b] hover:border-white text-zinc-200 flex items-center justify-center active:bg-zinc-700"
                title="Mover Izquierda [Flecha ←]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onPointerDown={() => apiRef.current?.setMoveForward(true)}
                onPointerUp={() => apiRef.current?.setMoveForward(false)}
                onPointerLeave={() => apiRef.current?.setMoveForward(false)}
                className="w-8 h-10 rounded-none bg-[#27272a] border-2 border-t-[#52525b] border-l-[#52525b] border-b-[#18181b] border-r-[#18181b] hover:border-white text-zinc-200 flex items-center justify-center active:bg-zinc-700"
                title="Avanzar [Flecha ↑]"
              >
                <ChevronUp className="w-4 h-4" />
              </button>
              <button
                onPointerDown={() => apiRef.current?.setMoveBackward(true)}
                onPointerUp={() => apiRef.current?.setMoveBackward(false)}
                onPointerLeave={() => apiRef.current?.setMoveBackward(false)}
                className="w-8 h-10 rounded-none bg-[#27272a] border-2 border-t-[#52525b] border-l-[#52525b] border-b-[#18181b] border-r-[#18181b] hover:border-white text-zinc-200 flex items-center justify-center active:bg-zinc-700"
                title="Retroceder [Flecha ↓]"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
              <button
                onPointerDown={() => apiRef.current?.setMoveRight(true)}
                onPointerUp={() => apiRef.current?.setMoveRight(false)}
                onPointerLeave={() => apiRef.current?.setMoveRight(false)}
                className="w-8 h-10 rounded-none bg-[#27272a] border-2 border-t-[#52525b] border-l-[#52525b] border-b-[#18181b] border-r-[#18181b] hover:border-white text-zinc-200 flex items-center justify-center active:bg-zinc-700"
                title="Mover Derecha [Flecha →]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => apiRef.current?.nudgeOrbit(0.45)}
                className="w-8 h-10 rounded-none bg-[#27272a] border-2 border-t-[#52525b] border-l-[#52525b] border-b-[#18181b] border-r-[#18181b] hover:border-white text-zinc-300 flex items-center justify-center"
                title="Girar Cámara Izquierda [A] (WASD mueve la cámara)"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => apiRef.current?.nudgeOrbit(-0.45)}
                className="w-8 h-10 rounded-none bg-[#27272a] border-2 border-t-[#52525b] border-l-[#52525b] border-b-[#18181b] border-r-[#18181b] hover:border-white text-zinc-300 flex items-center justify-center"
                title="Girar Cámara Derecha [D] (WASD mueve la cámara)"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => apiRef.current?.toggleCameraMode()}
                className="h-10 px-2.5 rounded-none bg-[#27272a] border-2 border-t-[#52525b] border-l-[#52525b] border-b-[#18181b] border-r-[#18181b] hover:bg-[#3f3f46] text-white font-mono text-[11px] font-bold flex items-center gap-1"
                title="Alternar Cámara 3ª / 1ª Persona [F5 o V]"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{hud.cameraMode === 'third' ? '3P' : '1P'}</span>
              </button>
              <button
                onClick={() => apiRef.current?.togglePixelMode()}
                className={`h-10 px-2 rounded-none border-2 font-mono text-[11px] font-bold flex items-center gap-1 ${
                  hud.pixelMode
                    ? 'bg-[#2a4a24] border-[#80ff20] text-[#80ff20] hover:bg-[#345c2c]'
                    : 'bg-[#27272a] border-[#52525b] text-zinc-300 hover:border-white'
                }`}
                title="Alternar Modo Píxeles / HD [X]"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{hud.pixelMode ? 'PX' : 'HD'}</span>
              </button>
            </div>

            {/* Center Visual Quick-Access Block Inventory Hotbar */}
            <VoxelHotbar
              activeBlockId={hud.activeBuild}
              inventory={hud.inventory}
              mode={mode}
              onSelectSlot={(idx) => apiRef.current?.selectHotbarSlot(idx)}
            />

            {/* Right Action Buttons: Pickaxe [E] & Torch [F] */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => apiRef.current?.triggerQuickPickaxe()}
                className={`relative w-12 h-11 rounded-none border-2 flex items-center justify-center transition ${
                  hud.activeAction === 'pickaxe'
                    ? 'bg-[#3f3f46] border-white text-cyan-300'
                    : 'bg-[#27272a] border-[#52525b] text-zinc-300 hover:border-white'
                }`}
                title="Picar Bloque / Atacar [Clic Izq o E]"
              >
                <Pickaxe className="w-5 h-5" />
                <span className="absolute -bottom-1.5 right-1 px-1 bg-[#18181b] border border-[#52525b] text-[9px] font-mono font-bold text-zinc-100">
                  E
                </span>
              </button>

              <button
                onClick={() => apiRef.current?.triggerQuickTorch()}
                className={`relative w-12 h-11 rounded-none border-2 flex items-center justify-center transition ${
                  hud.activeAction === 'torch'
                    ? 'bg-[#3c2714] border-amber-400 text-amber-300'
                    : 'bg-[#27272a] border-[#52525b] text-amber-400 hover:border-amber-400'
                }`}
                title="Colocar Antorcha 3D [F]"
              >
                <Flame className="w-5 h-5" />
                <span className="absolute -top-1.5 -right-1.5 px-1.5 bg-amber-600 text-[10px] font-mono font-bold text-white">
                  {mode === 'creative' ? '∞' : hud.torches}
                </span>
                <span className="absolute -bottom-1.5 right-1 px-1 bg-[#18181b] border border-[#52525b] text-[9px] font-mono font-bold text-zinc-100">
                  F
                </span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* CRAFTING CHEST MODAL [C] */}
      {craftOpen && (
        <div className="absolute inset-0 bg-[#09090b]/82 z-30 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-none bg-[#27272a] border-2 border-[#71717a] p-5 shadow-2xl max-h-[90%] overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-mono font-bold text-base text-amber-300">
                  🧰 MESA DE CRAFTEO 3D
                </h3>
                <p className="font-mono text-[11px] text-zinc-300">
                  {TOOL_STATS[hud.toolTier].name} (NV.{hud.pickaxeLevel}) • Carbón: {hud.coal} • Hierro: {hud.iron} • Oro: {hud.gold} • Diamante: {hud.diamond}
                </p>
              </div>
              <button
                onClick={() => setCraftOpen(false)}
                className="px-3 py-1 rounded-none bg-[#3f3f46] border-2 border-[#71717a] font-mono text-xs font-bold text-zinc-100 hover:bg-[#52525b]"
              >
                CERRAR [C]
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {VOXEL_CRAFT_RECIPES.map((recipe) => {
                const craftable = canCraftRecipe(recipe);
                const costStr = Object.entries(recipe.cost)
                  .map(([k, v]) => `${v} ${VOXEL_BLOCKS[k as VoxelBlockId].shortName}`)
                  .join(' + ');
                return (
                  <div
                    key={recipe.id}
                    className={`p-3 rounded-none border-2 flex items-center justify-between gap-2 ${
                      craftable
                        ? 'bg-[#323238] border-[#71717a]'
                        : 'bg-[#1c1c20] border-[#3f3f46]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div
                        className="font-mono text-xs font-bold truncate"
                        style={{ color: craftable ? recipe.accentHex : '#71717a' }}
                      >
                        {recipe.name}
                      </div>
                      <div className="font-mono text-[10px] text-amber-300/90 mt-0.5">
                        Coste: {costStr}
                      </div>
                      <div className="text-[10px] text-zinc-400 mt-0.5 leading-tight">
                        {recipe.description}
                      </div>
                    </div>
                    <button
                      onClick={() => apiRef.current?.executeCraft(recipe)}
                      disabled={!craftable}
                      className={`px-3 py-1.5 rounded-none font-mono text-[10px] font-bold shrink-0 border-2 ${
                        craftable
                          ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-400 text-white'
                          : 'bg-[#27272a] border-[#3f3f46] text-zinc-500 cursor-not-allowed'
                      }`}
                    >
                      {craftable ? 'FABRICAR' : 'FALTA'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* PAUSE MODAL [P] */}
      {pauseOpen && !gameOver && (
        <div className="absolute inset-0 bg-[#09090b]/82 z-30 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-none bg-[#27272a] border-2 border-[#71717a] p-6 text-center shadow-2xl space-y-4">
            <h3 className="font-mono font-bold text-xl text-white">
              ⏸ JUEGO EN PAUSA
            </h3>
            <p className="font-mono text-xs text-zinc-300">
              Flechas (↑↓←→) Mover • WASD Cámara • Espacio Saltar (x2 Volar en Creativo) • Shift Agacharse/Bajar • Ctrl Correr • K Clima • X Píxeles/HD • F5 / V Cámara 3P/1P
            </p>
            <div className="font-mono text-xs text-[#80ff20] bg-[#18181b] py-2 px-3 border-2 border-[#3f3f46]">
              Pico NV.{hud.pickaxeLevel} • Bloques: {hud.blocksMined} • 💎 {hud.diamondsFound} • {hud.score} PTS
            </div>
            {isCompactVoxel && (
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  onClick={() => apiRef.current?.cycleWeather()}
                  className="touch-btn py-2 px-2 rounded-none bg-[#1c1c20] border-2 border-[#52525b] font-mono text-[10px] font-bold text-sky-300"
                >
                  Clima: {WEATHER_META[hud.weather].label}
                </button>
                <button
                  onClick={() => apiRef.current?.togglePixelMode()}
                  className="touch-btn py-2 px-2 rounded-none bg-[#1c1c20] border-2 border-[#52525b] font-mono text-[10px] font-bold text-[#80ff20]"
                >
                  Estilo: {hud.pixelMode ? 'PX' : 'HD'}
                </button>
                <button
                  onClick={() => {
                    setPauseOpen(false);
                    window.dispatchEvent(new CustomEvent('open-clinical-settings'));
                  }}
                  className="touch-btn py-2 px-2 rounded-none bg-[#1c1c20] border-2 border-[#52525b] font-mono text-[10px] font-bold text-zinc-200"
                >
                  Contraste
                </button>
              </div>
            )}
            <div className="flex flex-col gap-2.5">
              <button
                onClick={() => {
                  SoundSystem.getInstance().playButtonClick();
                  setPauseOpen(false);
                }}
                className="w-full py-2.5 rounded-none bg-[#3a6b2c] hover:bg-[#498537] border-2 border-[#80ff20] font-mono text-xs font-bold text-white"
              >
                ▶ VOLVER AL JUEGO
              </button>
              <button
                onClick={() => {
                  SoundSystem.getInstance().playButtonClick();
                  setPauseOpen(false);
                  setWorldSeed((s) => s + 1);
                }}
                className="w-full py-2.5 rounded-none bg-[#3f3f46] hover:bg-[#52525b] border-2 border-[#a1a1aa] font-mono text-xs font-bold text-white"
              >
                ↻ GENERAR NUEVO MUNDO 3D
              </button>
              <button
                onClick={() => {
                  SoundSystem.getInstance().playButtonClick();
                  onExitToMenu();
                }}
                className="w-full py-2.5 rounded-none bg-rose-900 hover:bg-rose-800 border-2 border-rose-500 font-mono text-xs font-bold text-white"
              >
                ← SALIR AL MENÚ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER MODAL */}
      {gameOver && (
        <div className="absolute inset-0 bg-[#09090b]/86 z-30 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-none bg-[#27272a] border-2 border-rose-500 p-6 text-center shadow-2xl space-y-4">
            <h3 className="font-mono font-bold text-xl text-rose-400">
              💥 ¡HAS CAÍDO!
            </h3>
            <p className="font-mono text-xs text-zinc-200 leading-relaxed">
              Puntuación: {hud.score.toLocaleString()} PTS • Récord:{' '}
              {loadVoxelCraftRecord().bestScore.toLocaleString()}
              <br />
              Bloques Minados: {hud.blocksMined} • Diamantes: {hud.diamondsFound} • Nivel Pico: NV.
              {hud.pickaxeLevel}
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                onClick={() => {
                  SoundSystem.getInstance().playButtonClick();
                  setGameOver(false);
                  setWorldSeed((s) => s + 1);
                }}
                className="w-full py-2.5 rounded-none bg-[#3a6b2c] hover:bg-[#498537] border-2 border-[#80ff20] font-mono text-xs font-bold text-white"
              >
                ⛏️ REAPARECER EN NUEVO MUNDO
              </button>
              <button
                onClick={() => {
                  SoundSystem.getInstance().playButtonClick();
                  onExitToMenu();
                }}
                className="w-full py-2.5 rounded-none bg-[#3f3f46] hover:bg-[#52525b] border-2 border-[#71717a] font-mono text-xs font-bold text-zinc-200"
              >
                ← MENÚ VOXEL CRAFT
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
