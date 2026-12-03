import * as THREE from 'three';
import {
  VOXEL_BLOCKS,
  VoxelBiomeConfig,
  VoxelBlockId,
} from '../scenes/voxelCraftData';
import {
  createCrystalCluster3D,
  createFlower3D,
  createLadder3D,
  createLantern3D,
  createTorch3D,
} from './voxel3dModels';
import { VoxelMaterialSet } from './voxel3dTextures';

export const V3D_CHUNK_SIZE = 12;
export const V3D_WORLD_HEIGHT = 24;
export const V3D_RENDER_RADIUS = 2; // 5x5 active chunks (60x60 blocks) streaming around player

const PROP_BLOCK_IDS = new Set<VoxelBlockId>([
  'torch',
  'ladder',
  'lantern',
  'crystal_cyan',
  'crystal_amethyst',
]);

export function isPropBlock(id: VoxelBlockId): boolean {
  return PROP_BLOCK_IDS.has(id);
}

export interface LightSource3D {
  x: number;
  y: number;
  z: number;
  color: number;
  intensity: number;
  distance: number;
}

interface LoadedChunk {
  cx: number;
  cz: number;
  key: string;
  blocks: VoxelBlockId[];
  group: THREE.Group;
  solidMeshes: THREE.InstancedMesh[];
  propInteractables: THREE.Object3D[];
  lightSources: LightSource3D[];
  animatedLanterns: THREE.Object3D[];
  animatedTorches: THREE.Object3D[];
}

// =========================================================================
// FAST DETERMINISTIC 2D & 3D PROCEDURAL NOISE (Zero-Allocation)
// =========================================================================

function hash2D(x: number, z: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function hash3D(x: number, y: number, z: number, seed: number): number {
  let n =
    Math.imul(x, 374761393) +
    Math.imul(y, 1103515245) +
    Math.imul(z, 668265263) +
    Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function valueNoise2D(x: number, z: number, seed: number): number {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = smoothstep(x - xi);
  const zf = smoothstep(z - zi);

  const v00 = hash2D(xi, zi, seed);
  const v10 = hash2D(xi + 1, zi, seed);
  const v01 = hash2D(xi, zi + 1, seed);
  const v11 = hash2D(xi + 1, zi + 1, seed);

  const i1 = v00 + (v10 - v00) * xf;
  const i2 = v01 + (v11 - v01) * xf;
  return i1 + (i2 - i1) * zf;
}

function valueNoise3D(x: number, y: number, z: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const xf = smoothstep(x - xi);
  const yf = smoothstep(y - yi);
  const zf = smoothstep(z - zi);

  const c000 = hash3D(xi, yi, zi, seed);
  const c100 = hash3D(xi + 1, yi, zi, seed);
  const c010 = hash3D(xi, yi + 1, zi, seed);
  const c110 = hash3D(xi + 1, yi + 1, zi, seed);
  const c001 = hash3D(xi, yi, zi + 1, seed);
  const c101 = hash3D(xi + 1, yi, zi + 1, seed);
  const c011 = hash3D(xi, yi + 1, zi + 1, seed);
  const c111 = hash3D(xi + 1, yi + 1, zi + 1, seed);

  const x00 = c000 + (c100 - c000) * xf;
  const x10 = c010 + (c110 - c010) * xf;
  const x01 = c001 + (c101 - c001) * xf;
  const x11 = c011 + (c111 - c011) * xf;

  const y0 = x00 + (x10 - x00) * yf;
  const y1 = x01 + (x11 - x01) * yf;
  return y0 + (y1 - y0) * zf;
}

/**
 * Infinite procedural 3D chunk-streaming voxel world engine.
 * Supports unlimited exploration in all X/Z directions with deterministic
 * hills, forests, underground cave networks, glowing crystal grottoes,
 * rich ore veins, and permanent player block edits.
 */
export class VoxelWorld3D {
  public readonly seed: number;
  public readonly spawnPos = new THREE.Vector3(1.5, 13.02, -1.5);
  public readonly worldGroup = new THREE.Group();

  // Aggregated active references across all currently streamed chunks
  public solidMeshes: THREE.InstancedMesh[] = [];
  public propInteractables: THREE.Object3D[] = [];
  public instanceLookup = new Map<THREE.InstancedMesh, Array<[number, number, number]>>();
  public lightSources: LightSource3D[] = [];
  public animatedLanterns: THREE.Object3D[] = [];
  public animatedTorches: THREE.Object3D[] = [];

  private readonly chunks = new Map<string, LoadedChunk>();
  private readonly modifications = new Map<string, VoxelBlockId>();
  private readonly starterOverrides = new Map<string, VoxelBlockId>();
  private readonly starterFlowers = new Set<string>();
  private readonly unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  private readonly dummyObj = new THREE.Object3D();
  private readonly tempTint = new THREE.Color();
  private dirtyCache = true;

  constructor(private readonly biome: VoxelBiomeConfig, customSeed?: number) {
    this.seed =
      typeof customSeed === 'number' && Number.isFinite(customSeed)
        ? Math.abs(Math.round(customSeed)) || 10001
        : Math.floor(Math.random() * 900000) + 10000;
    this.buildStarterMineshaftOverrides();
  }

  private blockKey(x: number, y: number, z: number): string {
    return `${x},${y},${z}`;
  }

  private chunkKey(cx: number, cz: number): string {
    return `${cx},${cz}`;
  }

  private localIdx(lx: number, y: number, lz: number): number {
    return (y * V3D_CHUNK_SIZE + lz) * V3D_CHUNK_SIZE + lx;
  }

  public getLoadedChunkCount(): number {
    return this.chunks.size;
  }

  /**
   * Pre-builds the iconic handcrafted scenic starter mineshaft & crystal grotto
   * right around world origin (0, y, 0) seamlessly integrated into the infinite terrain.
   */
  private buildStarterMineshaftOverrides(): void {
    const put = (x: number, y: number, z: number, id: VoxelBlockId) => {
      this.starterOverrides.set(this.blockKey(x, y, z), id);
    };

    // Open-front terraced cavern gallery around origin (-5..+5)
    for (let z = -5; z <= 5; z++) {
      for (let x = -5; x <= 5; x++) {
        const dist = Math.hypot(x * 0.9, z * 0.95);
        if (dist <= 5.4) {
          const floorY = z > 2 ? 7 : x < -2 ? 7 : 6;
          const ceilY = z >= 1 ? 18 : 11;
          for (let y = floorY; y <= ceilY; y++) {
            put(x, y, z, 'air');
          }
          put(x, floorY - 1, z, 'stone');
        }
      }
    }

    // Lush grassy flower terrace overhanging the back-right rim of the mineshaft
    for (let z = -5; z <= 0; z++) {
      for (let x = 0; x <= 6; x++) {
        put(x, 12, z, this.biome.surfaceBlock);
        put(x, 11, z, this.biome.subSurfaceBlock);
        for (let y = 13; y <= 18; y++) put(x, y, z, 'air');
      }
    }
    if (this.biome.surfaceBlock === 'grass') {
      this.starterFlowers.add('1,13,-2');
      this.starterFlowers.add('3,13,-3');
    }

    // Climbable 3D Wooden Ladder Shaft descending from surface rim (y=12) to cavern floor (y=6)
    for (let y = 6; y <= 12; y++) {
      put(3, y, 0, 'ladder');
      put(3, y, -1, 'stone');
    }
    put(4, 13, 0, 'torch');

    // Left Glowing Cyan Crystal Chamber + Hanging Mine Lantern
    for (let y = 7; y <= 10; y++) {
      for (let x = -7; x <= -4; x++) {
        for (let z = -3; z <= 0; z++) {
          put(x, y, z, 'air');
        }
      }
    }
    put(-6, 6, -2, 'stone');
    put(-6, 7, -2, 'crystal_cyan');
    put(-5, 10, -2, 'lantern');

    // Right Amethyst Crystal Chamber + Hanging Mine Lantern
    for (let y = 7; y <= 10; y++) {
      for (let x = 4; x <= 7; x++) {
        for (let z = -3; z <= 0; z++) {
          put(x, y, z, 'air');
        }
      }
    }
    put(6, 6, -2, 'stone');
    put(6, 7, -2, 'crystal_amethyst');
    put(5, 10, -1, 'lantern');

    // Central cavern lantern & warm torch
    put(-2, 10, -3, 'lantern');
    put(1, 6, -2, 'torch');

    // Scenic glowing ore veins framing the starter cavern walls
    const scenicOres: Array<[number, number, number, VoxelBlockId]> = [
      [-3, 7, -4, 'gold_ore'],
      [-2, 8, -4, 'gold_ore'],
      [-1, 7, -5, 'diamond_ore'],
      [0, 8, -5, 'diamond_ore'],
      [1, 7, -5, 'iron_ore'],
      [2, 8, -4, 'gold_ore'],
      [-4, 7, -1, 'diamond_ore'],
      [-4, 8, 0, 'iron_ore'],
      [-3, 6, 1, 'gold_ore'],
      [-2, 5, 0, 'diamond_ore'],
      [1, 5, 0, 'gold_ore'],
      [2, 6, 1, 'iron_ore'],
      [-5, 8, -3, 'coal_ore'],
      [4, 7, -3, 'coal_ore'],
      [5, 8, -3, 'gold_ore'],
      [6, 7, 0, 'diamond_ore'],
    ];
    for (const [ox, oy, oz, id] of scenicOres) {
      put(ox, oy, oz, id);
    }

    // Starter deep mine tunnel branching toward -Z into the infinite cave network
    for (let z = -11; z <= -5; z++) {
      for (let x = -2; x <= 2; x++) {
        for (let y = 4; y <= 7; y++) {
          put(x, y, z, 'air');
        }
        put(x, 3, z, 'stone');
      }
    }
    put(0, 4, -9, 'crystal_cyan');
    put(-1, 4, -8, 'diamond_ore');
    put(1, 5, -9, 'gold_ore');
    put(0, 7, -7, 'lantern');

    this.spawnPos.set(1.5, 13.02, -1.5);
  }

  /**
   * Computes deterministic natural surface elevation for any infinite (x, z).
   */
  public getProceduralSurfaceY(x: number, z: number): number {
    const n1 = valueNoise2D(x * 0.045, z * 0.045, this.seed);
    const n2 = valueNoise2D(x * 0.11 + 31.7, z * 0.11 - 19.3, this.seed + 101);
    const ridge = valueNoise2D(x * 0.018 - 14, z * 0.018 + 27, this.seed + 211);
    const base = 10.5 + n1 * 5.0 + n2 * 2.1 + (ridge > 0.62 ? (ridge - 0.62) * 8.5 : 0);

    // Smoothly blend toward elevation ~12 near starter hub
    const distHub = Math.hypot(x, z);
    const hubBlend = THREE.MathUtils.clamp((distHub - 6) / 8, 0, 1);
    const y = 12 * (1 - hubBlend) + base * hubBlend;
    return Math.round(THREE.MathUtils.clamp(y, 8, 17));
  }

  private hasTreeAnchorAt(tx: number, tz: number): boolean {
    if (Math.hypot(tx, tz) < 8.5) return false;
    // Grid-jittered forest spacing so trees never crowd or overlap awkwardly
    if (hash2D(tx, tz, this.seed + 503) > this.biome.treeDensity * 0.24) return false;
    // Ensure local maximum so two adjacent tiles don't both spawn trunks
    const v = hash2D(tx, tz, this.seed + 509);
    for (let dz = -2; dz <= 2; dz++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (dx === 0 && dz === 0) continue;
        if (hash2D(tx + dx, tz + dz, this.seed + 509) > v) return false;
      }
    }
    return true;
  }

  private isCaveAir(x: number, y: number, z: number, surfY: number): boolean {
    if (y <= 1 || y >= surfY - 2) return false;
    const c1 = valueNoise3D(x * 0.11, y * 0.16, z * 0.11, this.seed + 701);
    const c2 = valueNoise3D(x * 0.21 + 19, y * 0.24, z * 0.21 - 13, this.seed + 733);
    // Winding tubular cavern networks
    return c1 > 0.69 && c2 > 0.44;
  }

  /**
   * Pure deterministic block sampler for ANY infinite coordinate (x, y, z).
   */
  public sampleBaseBlock(x: number, y: number, z: number): VoxelBlockId {
    if (y < 0) return 'bedrock';
    if (y >= V3D_WORLD_HEIGHT) return 'air';

    // 1. Check handcrafted starter mineshaft overrides near origin
    if (x >= -8 && x <= 8 && z >= -12 && z <= 6) {
      const ov = this.starterOverrides.get(this.blockKey(x, y, z));
      if (ov !== undefined) return ov;
    }

    if (y === 0) return 'bedrock';

    const surfY = this.getProceduralSurfaceY(x, z);

    // 2. Above surface: check procedural voxel trees crossing chunk boundaries
    if (y > surfY) {
      for (let dz = -2; dz <= 2; dz++) {
        for (let dx = -2; dx <= 2; dx++) {
          const tx = x + dx;
          const tz = z + dz;
          if (!this.hasTreeAnchorAt(tx, tz)) continue;
          const tSurf = this.getProceduralSurfaceY(tx, tz);
          const trunkH = 3 + (hash2D(tx, tz, this.seed + 521) > 0.5 ? 1 : 0);
          const crownY = tSurf + trunkH;

          // Trunk
          if (dx === 0 && dz === 0 && y > tSurf && y <= crownY) {
            return 'wood';
          }
          // Leafy crown
          const dy = y - crownY;
          if (dy >= 0 && dy <= 2) {
            const rad = dy === 2 ? 1 : 2;
            if (Math.abs(dx) <= rad && Math.abs(dz) <= rad) {
              if (!(Math.abs(dx) === rad && Math.abs(dz) === rad && dy > 0)) {
                return 'leaves';
              }
            }
          }
        }
      }
      return 'air';
    }

    // 3. Underground carved infinite caverns + rare luminous crystal clusters & lanterns
    if (this.isCaveAir(x, y, z, surfY)) {
      // Crystal cluster sitting on cave floor
      if (y >= 2 && y <= 8 && !this.isCaveAir(x, y - 1, z, surfY)) {
        const cr = hash3D(x, y, z, this.seed + 911);
        if (cr < 0.022) return 'crystal_cyan';
        if (cr < 0.04) return 'crystal_amethyst';
      }
      // Rare abandoned mine lantern hanging from cave ceiling
      if (y >= 5 && y <= surfY - 3 && !this.isCaveAir(x, y + 1, z, surfY)) {
        if (hash3D(x, y, z, this.seed + 977) < 0.008) return 'lantern';
      }
      return 'air';
    }

    // 4. Surface & Sub-surface strata
    if (y === surfY) return this.biome.surfaceBlock;
    if (y >= surfY - 2) return this.biome.subSurfaceBlock;

    // 5. Deep stone & rich tiered glowing ore veins
    const depth = surfY - y;
    const rich = this.biome.oreRichness;
    const oreRoll = hash3D(x, y, z, this.seed + 313);
    const veinBoost = valueNoise3D(x * 0.25, y * 0.25, z * 0.25, this.seed + 419) > 0.62 ? 1.7 : 1.0;

    if (depth >= 7 && oreRoll < 0.036 * rich * veinBoost) return 'diamond_ore';
    if (depth >= 5 && oreRoll < 0.075 * rich * veinBoost) return 'gold_ore';
    if (depth >= 3 && oreRoll < 0.14 * rich * veinBoost) return 'iron_ore';
    if (depth >= 2 && oreRoll < 0.21 * rich) return 'coal_ore';

    return depth > 9 ? this.biome.deepBlock : 'stone';
  }

  /**
   * Reads live block at any infinite world coordinate (checking player edits first,
   * then loaded chunk cache, then deterministic procedural sampler).
   */
  public getBlock(x: number, y: number, z: number): VoxelBlockId {
    if (y < 0) return 'bedrock';
    if (y >= V3D_WORLD_HEIGHT) return 'air';

    const mod = this.modifications.get(this.blockKey(x, y, z));
    if (mod !== undefined) return mod;

    const cx = Math.floor(x / V3D_CHUNK_SIZE);
    const cz = Math.floor(z / V3D_CHUNK_SIZE);
    const chunk = this.chunks.get(this.chunkKey(cx, cz));
    if (chunk) {
      const lx = x - cx * V3D_CHUNK_SIZE;
      const lz = z - cz * V3D_CHUNK_SIZE;
      return chunk.blocks[this.localIdx(lx, y, lz)];
    }

    return this.sampleBaseBlock(x, y, z);
  }

  public isSolid(x: number, y: number, z: number): boolean {
    if (y < 0) return true;
    if (y >= V3D_WORLD_HEIGHT) return false;
    return VOXEL_BLOCKS[this.getBlock(x, y, z)].solid;
  }

  public isClimbable(x: number, y: number, z: number): boolean {
    if (y < 0 || y >= V3D_WORLD_HEIGHT) return false;
    return !!VOXEL_BLOCKS[this.getBlock(x, y, z)].climbable;
  }

  public getSurfaceY(x: number, z: number): number {
    const gx = Math.floor(x);
    const gz = Math.floor(z);
    for (let y = V3D_WORLD_HEIGHT - 1; y >= 1; y--) {
      if (VOXEL_BLOCKS[this.getBlock(gx, y, gz)].solid) return y + 1;
    }
    return 12;
  }

  /**
   * Modifies a block permanently at any infinite (x, y, z) coordinate and
   * incrementally rebuilds only the affected chunk (and border neighbor if needed).
   */
  public setBlockAndRebuild(
    x: number,
    y: number,
    z: number,
    id: VoxelBlockId,
    materialSet: VoxelMaterialSet,
    castShadows: boolean
  ): void {
    if (y <= 0 || y >= V3D_WORLD_HEIGHT) return;
    this.modifications.set(this.blockKey(x, y, z), id);

    const cx = Math.floor(x / V3D_CHUNK_SIZE);
    const cz = Math.floor(z / V3D_CHUNK_SIZE);
    const lx = x - cx * V3D_CHUNK_SIZE;
    const lz = z - cz * V3D_CHUNK_SIZE;

    const toRebuild: Array<[number, number]> = [[cx, cz]];
    if (lx === 0) toRebuild.push([cx - 1, cz]);
    else if (lx === V3D_CHUNK_SIZE - 1) toRebuild.push([cx + 1, cz]);
    if (lz === 0) toRebuild.push([cx, cz - 1]);
    else if (lz === V3D_CHUNK_SIZE - 1) toRebuild.push([cx, cz + 1]);

    for (const [rcx, rcz] of toRebuild) {
      const ch = this.chunks.get(this.chunkKey(rcx, rcz));
      if (!ch) continue;
      if (rcx === cx && rcz === cz) {
        ch.blocks[this.localIdx(lx, y, lz)] = id;
      }
      this.buildChunkVisuals(ch, materialSet, castShadows);
    }

    this.dirtyCache = true;
    this.refreshAggregates();
  }

  private isOpaque(x: number, y: number, z: number): boolean {
    if (y < 0 || y >= V3D_WORLD_HEIGHT) return false;
    const b = this.getBlock(x, y, z);
    return b !== 'air' && b !== 'glass' && !isPropBlock(b);
  }

  private hasExposedFace(x: number, y: number, z: number): boolean {
    return (
      !this.isOpaque(x + 1, y, z) ||
      !this.isOpaque(x - 1, y, z) ||
      !this.isOpaque(x, y + 1, z) ||
      !this.isOpaque(x, y - 1, z) ||
      !this.isOpaque(x, y, z + 1) ||
      !this.isOpaque(x, y, z - 1)
    );
  }

  /**
   * Streams infinite chunks smoothly around the player's live position:
   * - Unloads & disposes distant chunks (> RENDER_RADIUS + 1) to guarantee zero leaks.
   * - Loads missing chunks within RENDER_RADIUS (closest first), capped at maxNewPerFrame.
   */
  public updateStreaming(
    playerX: number,
    playerZ: number,
    materialSet: VoxelMaterialSet,
    castShadows: boolean,
    maxNewPerFrame = 2
  ): void {
    const pcx = Math.floor(playerX / V3D_CHUNK_SIZE);
    const pcz = Math.floor(playerZ / V3D_CHUNK_SIZE);

    // 1. Unload distant chunks cleanly
    let changed = false;
    for (const [key, ch] of this.chunks.entries()) {
      if (
        Math.abs(ch.cx - pcx) > V3D_RENDER_RADIUS + 1 ||
        Math.abs(ch.cz - pcz) > V3D_RENDER_RADIUS + 1
      ) {
        this.disposeChunkVisuals(ch);
        this.worldGroup.remove(ch.group);
        this.chunks.delete(key);
        changed = true;
      }
    }

    // 2. Find missing chunks within active radius, prioritized closest-first
    const missing: Array<{ cx: number; cz: number; dist2: number }> = [];
    for (let dz = -V3D_RENDER_RADIUS; dz <= V3D_RENDER_RADIUS; dz++) {
      for (let dx = -V3D_RENDER_RADIUS; dx <= V3D_RENDER_RADIUS; dx++) {
        const cx = pcx + dx;
        const cz = pcz + dz;
        if (!this.chunks.has(this.chunkKey(cx, cz))) {
          missing.push({ cx, cz, dist2: dx * dx + dz * dz });
        }
      }
    }

    if (missing.length > 0) {
      missing.sort((a, b) => a.dist2 - b.dist2);
      const count = Math.min(maxNewPerFrame, missing.length);
      for (let i = 0; i < count; i++) {
        const { cx, cz } = missing[i];
        this.loadChunk(cx, cz, materialSet, castShadows);
        changed = true;
      }
    }

    if (changed || this.dirtyCache) {
      this.refreshAggregates();
    }
  }

  /**
   * Rebuilds all currently loaded chunk meshes (e.g. when clinical contrast changes live).
   */
  public rebuildAllLoadedChunks(materialSet: VoxelMaterialSet, castShadows: boolean): void {
    for (const ch of this.chunks.values()) {
      this.buildChunkVisuals(ch, materialSet, castShadows);
    }
    this.dirtyCache = true;
    this.refreshAggregates();
  }

  private loadChunk(
    cx: number,
    cz: number,
    materialSet: VoxelMaterialSet,
    castShadows: boolean
  ): void {
    const key = this.chunkKey(cx, cz);
    const blocks = new Array<VoxelBlockId>(V3D_CHUNK_SIZE * V3D_WORLD_HEIGHT * V3D_CHUNK_SIZE);
    const baseX = cx * V3D_CHUNK_SIZE;
    const baseZ = cz * V3D_CHUNK_SIZE;

    for (let y = 0; y < V3D_WORLD_HEIGHT; y++) {
      for (let lz = 0; lz < V3D_CHUNK_SIZE; lz++) {
        const wz = baseZ + lz;
        for (let lx = 0; lx < V3D_CHUNK_SIZE; lx++) {
          const wx = baseX + lx;
          const mod = this.modifications.get(this.blockKey(wx, y, wz));
          blocks[this.localIdx(lx, y, lz)] =
            mod !== undefined ? mod : this.sampleBaseBlock(wx, y, wz);
        }
      }
    }

    const group = new THREE.Group();
    const chunk: LoadedChunk = {
      cx,
      cz,
      key,
      blocks,
      group,
      solidMeshes: [],
      propInteractables: [],
      lightSources: [],
      animatedLanterns: [],
      animatedTorches: [],
    };

    this.chunks.set(key, chunk);
    this.worldGroup.add(group);
    this.buildChunkVisuals(chunk, materialSet, castShadows);
  }

  private disposeChunkVisuals(ch: LoadedChunk): void {
    for (const m of ch.solidMeshes) {
      ch.group.remove(m);
      this.instanceLookup.delete(m);
      m.dispose();
    }
    ch.solidMeshes.length = 0;

    while (ch.group.children.length > 0) {
      ch.group.remove(ch.group.children[0]);
    }
    ch.propInteractables.length = 0;
    ch.lightSources.length = 0;
    ch.animatedLanterns.length = 0;
    ch.animatedTorches.length = 0;
  }

  private buildChunkVisuals(
    ch: LoadedChunk,
    materialSet: VoxelMaterialSet,
    castShadows: boolean
  ): void {
    this.disposeChunkVisuals(ch);

    const baseX = ch.cx * V3D_CHUNK_SIZE;
    const baseZ = ch.cz * V3D_CHUNK_SIZE;
    const buckets = new Map<VoxelBlockId, Array<[number, number, number]>>();

    for (let y = 0; y < V3D_WORLD_HEIGHT; y++) {
      for (let lz = 0; lz < V3D_CHUNK_SIZE; lz++) {
        const wz = baseZ + lz;
        for (let lx = 0; lx < V3D_CHUNK_SIZE; lx++) {
          const wx = baseX + lx;
          const id = ch.blocks[this.localIdx(lx, y, lz)];
          if (id === 'air') continue;

          if (isPropBlock(id)) {
            this.spawnPropIntoChunk(ch, id, wx, y, wz);
            continue;
          }

          if (!this.hasExposedFace(wx, y, wz)) continue;

          let list = buckets.get(id);
          if (!list) {
            list = [];
            buckets.set(id, list);
          }
          list.push([wx, y, wz]);

          // Surface daisy flower on top of exposed grass blocks
          if (
            id === 'grass' &&
            y + 1 < V3D_WORLD_HEIGHT &&
            ch.blocks[this.localIdx(lx, y + 1, lz)] === 'air'
          ) {
            const isStarterFlower = this.starterFlowers.has(this.blockKey(wx, y + 1, wz));
            const isNaturalFlower =
              Math.hypot(wx, wz) > 6 && hash2D(wx, wz, this.seed + 811) < 0.085;
            if (isStarterFlower || isNaturalFlower) {
              const flower = createFlower3D();
              flower.position.set(wx + 0.5, y + 1, wz + 0.5);
              ch.group.add(flower);
            }
          }
        }
      }
    }

    buckets.forEach((coords, id) => {
      const mat = materialSet.materials[id];
      if (!mat || coords.length === 0) return;

      const mesh = new THREE.InstancedMesh(this.unitBoxGeo, mat, coords.length);
      mesh.castShadow = castShadows && id !== 'glass';
      mesh.receiveShadow = true;
      mesh.userData.blockId = id;

      for (let i = 0; i < coords.length; i++) {
        const [x, y, z] = coords[i];
        this.dummyObj.position.set(x + 0.5, y + 0.5, z + 0.5);
        this.dummyObj.rotation.set(0, 0, 0);
        this.dummyObj.scale.set(1, 1, 1);
        this.dummyObj.updateMatrix();
        mesh.setMatrixAt(i, this.dummyObj.matrix);

        const hash = ((Math.imul(x, 73) + Math.imul(y, 137) + Math.imul(z, 29)) & 15) / 15;
        const shade = VOXEL_BLOCKS[id].isRareOre ? 1.0 : 0.92 + hash * 0.14;
        this.tempTint.setRGB(shade, shade, shade);
        mesh.setColorAt(i, this.tempTint);
      }

      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();

      ch.group.add(mesh);
      ch.solidMeshes.push(mesh);
      this.instanceLookup.set(mesh, coords);
    });
  }

  private spawnPropIntoChunk(
    ch: LoadedChunk,
    id: VoxelBlockId,
    x: number,
    y: number,
    z: number
  ): void {
    let model: THREE.Group;
    if (id === 'crystal_cyan' || id === 'crystal_amethyst') {
      model = createCrystalCluster3D(id);
      ch.lightSources.push({
        x: x + 0.5,
        y: y + 0.7,
        z: z + 0.5,
        color: id === 'crystal_cyan' ? 0x22d3ee : 0xd946ef,
        intensity: 8.5,
        distance: 9.5,
      });
    } else if (id === 'lantern') {
      model = createLantern3D();
      const pivot = model.getObjectByName('lanternPivot');
      if (pivot) ch.animatedLanterns.push(pivot);
      ch.lightSources.push({
        x: x + 0.6,
        y: y + 0.45,
        z: z + 0.5,
        color: 0xffb338,
        intensity: 11.0,
        distance: 11.5,
      });
    } else if (id === 'torch') {
      model = createTorch3D();
      const flame = model.getObjectByName('torchFlame');
      if (flame) ch.animatedTorches.push(flame);
      ch.lightSources.push({
        x: x + 0.5,
        y: y + 0.85,
        z: z + 0.5,
        color: 0xff9424,
        intensity: 9.0,
        distance: 9.5,
      });
    } else {
      model = createLadder3D();
    }

    model.position.set(x + 0.5, y, z + 0.5);
    model.traverse((child) => {
      child.userData.voxelCoord = [x, y, z];
      child.userData.blockId = id;
    });
    ch.group.add(model);
    ch.propInteractables.push(model);
  }

  private refreshAggregates(): void {
    this.solidMeshes = [];
    this.propInteractables = [];
    this.lightSources = [];
    this.animatedLanterns = [];
    this.animatedTorches = [];

    for (const ch of this.chunks.values()) {
      for (const m of ch.solidMeshes) this.solidMeshes.push(m);
      for (const p of ch.propInteractables) this.propInteractables.push(p);
      for (const l of ch.lightSources) this.lightSources.push(l);
      for (const lan of ch.animatedLanterns) this.animatedLanterns.push(lan);
      for (const tor of ch.animatedTorches) this.animatedTorches.push(tor);
    }
    this.dirtyCache = false;
  }

  /**
   * Builds a wide atmospheric horizon skirt mesh that tracks the player so distant
   * fog transitions smoothly in every direction across the infinite world.
   */
  public createHorizonSkirt(): THREE.Mesh {
    const outerGeo = new THREE.RingGeometry(24, 150, 32, 4);
    outerGeo.rotateX(-Math.PI / 2);
    const pos = outerGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const dist = Math.hypot(vx, vz);
      const hill =
        Math.sin(vx * 0.08) * 3.2 +
        Math.cos(vz * 0.08) * 3.0 +
        Math.min(12, (dist - 24) * 0.09);
      pos.setY(i, hill);
    }
    outerGeo.computeVertexNormals();
    const skirtMat = new THREE.MeshStandardMaterial({
      color:
        this.biome.id === 'arctic_peaks'
          ? 0x94a3b8
          : this.biome.id === 'volcanic_crater'
          ? 0x291a16
          : 0x4c7a42,
      roughness: 0.96,
      metalness: 0.04,
      flatShading: true,
    });
    const mesh = new THREE.Mesh(outerGeo, skirtMat);
    mesh.position.set(0, 9.5, 0);
    return mesh;
  }

  public dispose(): void {
    for (const ch of this.chunks.values()) {
      this.disposeChunkVisuals(ch);
      this.worldGroup.remove(ch.group);
    }
    this.chunks.clear();
    this.unitBoxGeo.dispose();
  }
}
