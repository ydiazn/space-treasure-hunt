import * as THREE from 'three';
import { VoxelBlockId } from '../scenes/voxelCraftData';

export interface VoxelMaterialSet {
  materials: Partial<Record<VoxelBlockId, THREE.Material | THREE.Material[]>>;
  textures: THREE.Texture[];
  dispose: () => void;
}

export interface CharacterPixelTextures {
  tunic: THREE.CanvasTexture;
  pants: THREE.CanvasTexture;
  helmet: THREE.CanvasTexture;
  skin: THREE.CanvasTexture;
  creeper: THREE.CanvasTexture;
  slime: THREE.CanvasTexture;
  dispose: () => void;
}

function pixelHash(x: number, y: number, seed: number): number {
  let n = Math.imul(x + 17, 374761393) + Math.imul(y + 31, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function makePixelCanvas(
  drawFn: (ctx: CanvasRenderingContext2D, size: number) => void,
  size = 16
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx, size);
  return canvas;
}

function configurePixelTexture(canvas: HTMLCanvasElement, isColor: boolean): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.anisotropy = 1;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function drawStonePixels(ctx: CanvasRenderingContext2D, s: number, seed = 11): void {
  // Classic Minecraft neutral stone greys
  const palette = ['#7a7a7a', '#858585', '#6e6e6e', '#929292', '#616161'];
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const n = pixelHash(x, y, seed);
      const streak = pixelHash(Math.floor(x / 3), y, seed + 5);
      let idx = 0;
      if (n < 0.14 || (streak > 0.85 && x % 3 !== 0)) idx = 4;
      else if (n < 0.36) idx = 2;
      else if (n > 0.84) idx = 3;
      else if (n > 0.56) idx = 1;
      ctx.fillStyle = palette[idx];
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function drawCobblePixels(ctx: CanvasRenderingContext2D, s: number): void {
  // Classic Minecraft cobblestone grey pebbles + mortar seams
  const palette = ['#4d4d4d', '#757575', '#8a8a8a', '#a1a1a1', '#616161'];
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const row = Math.floor(y / 4);
      const offX = (x + (row % 2) * 3) % 6;
      const isMortar = y % 4 === 0 || offX === 0;
      if (isMortar) {
        ctx.fillStyle = palette[0];
      } else {
        const n = pixelHash(x, y, 47);
        const topEdge = y % 4 === 1 || offX === 1;
        if (topEdge && n > 0.25) ctx.fillStyle = palette[3];
        else if (n > 0.65) ctx.fillStyle = palette[2];
        else if (n < 0.28) ctx.fillStyle = palette[4];
        else ctx.fillStyle = palette[1];
      }
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function drawDirtPixels(ctx: CanvasRenderingContext2D, s: number, seed = 23): void {
  // Classic Minecraft earthy dirt browns
  const palette = ['#593d29', '#704d34', '#866043', '#966c4a', '#4f3523'];
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const n = pixelHash(x, y, seed);
      let idx = 2;
      if (n < 0.1) idx = 4;
      else if (n < 0.3) idx = 0;
      else if (n < 0.56) idx = 1;
      else if (n > 0.84) idx = 3;
      ctx.fillStyle = palette[idx];
      ctx.fillRect(x, y, 1, 1);
    }
  }
  ctx.fillStyle = '#7e7e7e';
  ctx.fillRect(3, 6, 1, 1);
  ctx.fillRect(11, 12, 1, 1);
  ctx.fillRect(7, 10, 1, 1);
}

function drawGrassSidePixels(ctx: CanvasRenderingContext2D, s: number): void {
  drawDirtPixels(ctx, s, 23);
  const greens = ['#498225', '#5d9c32', '#70b23d', '#86c64d'];
  for (let x = 0; x < s; x++) {
    const hang = 3 + Math.floor(pixelHash(x, 1, 91) * 3); // 3..5 px jagged grass overhang
    for (let y = 0; y < hang; y++) {
      const n = pixelHash(x, y, 103);
      let g = greens[1];
      if (y === 0 && n > 0.25) g = greens[3];
      else if (y === hang - 1) g = greens[0];
      else if (n > 0.65) g = greens[2];
      else if (n < 0.25) g = greens[0];
      ctx.fillStyle = g;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function drawGrassTopPixels(ctx: CanvasRenderingContext2D, s: number): void {
  const greens = ['#4c8728', '#5fa133', '#73b53e', '#89c94f'];
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const n = pixelHash(x, y, 131);
      let idx = 1;
      if (n < 0.2) idx = 0;
      else if (n > 0.84) idx = 3;
      else if (n > 0.52) idx = 2;
      ctx.fillStyle = greens[idx];
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function drawOreOverlayPixels(
  ctx: CanvasRenderingContext2D,
  s: number,
  darkRim: string,
  midColor: string,
  brightColor: string,
  emissiveOnly = false
): void {
  if (emissiveOnly) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, s, s);
  }
  const clusters: Array<[number, number]> = [
    [3, 3],
    [10, 3],
    [7, 7],
    [3, 11],
    [11, 11],
  ];
  for (const [cx, cy] of clusters) {
    if (!emissiveOnly) {
      ctx.fillStyle = darkRim;
      ctx.fillRect(cx - 1, cy, 3, 2);
      ctx.fillRect(cx, cy - 1, 2, 3);
    }
    ctx.fillStyle = midColor;
    ctx.fillRect(cx, cy, 2, 2);
    ctx.fillStyle = brightColor;
    ctx.fillRect(cx, cy, 1, 1);
    ctx.fillRect(cx + 1, cy + 1, 1, 1);
  }
}

/**
 * Generates zero-404 procedural 16x16 Minecraft-style pixel-art PBR materials & NearestFilter CanvasTextures.
 */
export function createVoxelMaterialSet(
  _renderer: THREE.WebGLRenderer,
  fellowOpacity: number
): VoxelMaterialSet {
  const textures: THREE.Texture[] = [];
  const materials: Partial<Record<VoxelBlockId, THREE.Material | THREE.Material[]>> = {};

  const trackTex = (canvas: HTMLCanvasElement, isColor = true): THREE.CanvasTexture => {
    const t = configurePixelTexture(canvas, isColor);
    textures.push(t);
    return t;
  };

  // Subtle 16x16 stone bump map for crisp voxel texel depth
  const stoneBump = trackTex(
    makePixelCanvas((ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const v = Math.floor(110 + pixelHash(x, y, 11) * 55);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }, 16),
    false
  );

  // 1. Stone & Cobble (16x16 Minecraft Grey)
  const stoneTex = trackTex(makePixelCanvas((ctx, s) => drawStonePixels(ctx, s, 11), 16));
  materials.stone = new THREE.MeshStandardMaterial({
    map: stoneTex,
    bumpMap: stoneBump,
    bumpScale: 0.024,
    roughness: 0.92,
    metalness: 0.04,
    color: new THREE.Color().setScalar(fellowOpacity),
  });

  const cobbleTex = trackTex(makePixelCanvas((ctx, s) => drawCobblePixels(ctx, s), 16));
  materials.cobble = new THREE.MeshStandardMaterial({
    map: cobbleTex,
    bumpMap: stoneBump,
    bumpScale: 0.036,
    roughness: 0.94,
    metalness: 0.05,
    color: new THREE.Color().setScalar(fellowOpacity),
  });

  // 2. Dirt & Grass (multi-face 16x16 pixel art)
  const dirtTex = trackTex(makePixelCanvas((ctx, s) => drawDirtPixels(ctx, s, 23), 16));
  const grassSideTex = trackTex(makePixelCanvas((ctx, s) => drawGrassSidePixels(ctx, s), 16));
  const grassTopTex = trackTex(makePixelCanvas((ctx, s) => drawGrassTopPixels(ctx, s), 16));

  const dirtMat = new THREE.MeshStandardMaterial({
    map: dirtTex,
    roughness: 0.95,
    metalness: 0.02,
    color: new THREE.Color().setScalar(fellowOpacity),
  });
  materials.dirt = dirtMat;

  const grassSideMat = new THREE.MeshStandardMaterial({
    map: grassSideTex,
    roughness: 0.92,
    metalness: 0.02,
    color: new THREE.Color().setScalar(fellowOpacity),
  });
  const grassTopMat = new THREE.MeshStandardMaterial({
    map: grassTopTex,
    roughness: 0.88,
    metalness: 0.02,
    color: new THREE.Color().setScalar(fellowOpacity),
  });
  materials.grass = [
    grassSideMat,
    grassSideMat,
    grassTopMat,
    dirtMat,
    grassSideMat,
    grassSideMat,
  ];

  // 3. Ores (16x16 pixel veins + crisp subtle emissive glint)
  const makeOreMat = (
    darkRim: string,
    midHex: string,
    brightHex: string,
    emissiveHex: number,
    emissiveIntensity: number,
    metalness: number
  ) => {
    const albedo = trackTex(
      makePixelCanvas((ctx, s) => {
        drawStonePixels(ctx, s, 11);
        drawOreOverlayPixels(ctx, s, darkRim, midHex, brightHex, false);
      }, 16)
    );
    const emissiveMap =
      emissiveIntensity > 0
        ? trackTex(
            makePixelCanvas((ctx, s) => {
              drawOreOverlayPixels(ctx, s, darkRim, midHex, brightHex, true);
            }, 16)
          )
        : null;

    return new THREE.MeshStandardMaterial({
      map: albedo,
      bumpMap: stoneBump,
      bumpScale: 0.028,
      emissive: new THREE.Color(emissiveHex),
      emissiveMap: emissiveMap ?? undefined,
      emissiveIntensity,
      roughness: 0.6,
      metalness,
    });
  };

  materials.coal_ore = makeOreMat('#141414', '#262626', '#404040', 0x000000, 0, 0.08);
  materials.iron_ore = makeOreMat('#8c5b3e', '#d8af93', '#f4d6be', 0xd8af93, 0.25, 0.45);
  materials.gold_ore = makeOreMat('#9a6b0e', '#fcee4b', '#fff9a8', 0xfacc15, 0.55, 0.68);
  materials.diamond_ore = makeOreMat('#117a8b', '#4aedf9', '#d6fcff', 0x22d3ee, 0.8, 0.6);

  // 4. Oak Wood Log (16x16 dark oak bark sides + concentric ring top/bottom)
  const woodBarkTex = trackTex(
    makePixelCanvas((ctx, s) => {
      const bark = ['#463520', '#5b452a', '#6e5332', '#7d603a'];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const ridge = pixelHash(x, Math.floor(y / 3), 211);
          const grain = pixelHash(x, y, 223);
          let idx = 1;
          if (ridge < 0.22 || grain < 0.12) idx = 0;
          else if (ridge > 0.72) idx = 2;
          if (grain > 0.88) idx = 3;
          ctx.fillStyle = bark[idx];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }, 16)
  );
  const woodEndTex = trackTex(
    makePixelCanvas((ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const ring = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
          if (ring > 6.6) ctx.fillStyle = '#4f3b23';
          else if (ring > 5.0 || (ring > 2.5 && ring < 3.6)) ctx.fillStyle = '#9c7d4d';
          else ctx.fillStyle = '#c4a16a';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }, 16)
  );
  const woodSideMat = new THREE.MeshStandardMaterial({
    map: woodBarkTex,
    roughness: 0.92,
    metalness: 0.02,
    color: new THREE.Color().setScalar(fellowOpacity),
  });
  const woodEndMat = new THREE.MeshStandardMaterial({
    map: woodEndTex,
    roughness: 0.88,
    metalness: 0.02,
    color: new THREE.Color().setScalar(fellowOpacity),
  });
  materials.wood = [
    woodSideMat,
    woodSideMat,
    woodEndMat,
    woodEndMat,
    woodSideMat,
    woodSideMat,
  ];

  // 5. Oak Planks (16x16 4-board warm golden-oak pixel planks)
  const planksTex = trackTex(
    makePixelCanvas((ctx, s) => {
      const shades = ['#9e7d4b', '#b58e57', '#c7a068', '#785c34'];
      for (let y = 0; y < s; y++) {
        const board = Math.floor(y / 4);
        for (let x = 0; x < s; x++) {
          const seamH = y % 4 === 0;
          const seamV = x === ((board * 7 + 5) % s);
          if (seamH || seamV) {
            ctx.fillStyle = shades[3];
          } else {
            const n = pixelHash(x, y, 307);
            if (y % 4 === 1 && n > 0.3) ctx.fillStyle = shades[2];
            else if (n < 0.25) ctx.fillStyle = shades[0];
            else ctx.fillStyle = shades[1];
          }
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }, 16)
  );
  materials.planks = new THREE.MeshStandardMaterial({
    map: planksTex,
    roughness: 0.84,
    metalness: 0.03,
  });

  // 6. Leaves (16x16 classic lush Minecraft oak leaves)
  const leavesTex = trackTex(
    makePixelCanvas((ctx, s) => {
      const cols = ['#284d19', '#3d7224', '#50942f', '#6eb841'];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const n = pixelHash(x, y, 401);
          let idx = 1;
          if (n < 0.24) idx = 0;
          else if (n > 0.85) idx = 3;
          else if (n > 0.56) idx = 2;
          ctx.fillStyle = cols[idx];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }, 16)
  );
  materials.leaves = new THREE.MeshStandardMaterial({
    map: leavesTex,
    roughness: 0.92,
    metalness: 0.0,
    color: new THREE.Color().setScalar(fellowOpacity),
  });

  // 7. Snow (16x16)
  const snowTex = trackTex(
    makePixelCanvas((ctx, s) => {
      const cols = ['#d9e4ee', '#e9f0f7', '#f4f8fc', '#ffffff'];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const n = pixelHash(x, y, 503);
          let idx = 2;
          if (n < 0.16) idx = 0;
          else if (n < 0.38) idx = 1;
          else if (n > 0.72) idx = 3;
          ctx.fillStyle = cols[idx];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }, 16)
  );
  materials.snow = new THREE.MeshStandardMaterial({
    map: snowTex,
    roughness: 0.72,
    metalness: 0.03,
    color: new THREE.Color().setScalar(fellowOpacity),
  });

  // 8. Brick (16x16 classic Minecraft brick)
  const brickTex = trackTex(
    makePixelCanvas((ctx, s) => {
      const cols = ['#8c3b30', '#a44b3e', '#b85a4c', '#c6c0b8'];
      for (let y = 0; y < s; y++) {
        const row = Math.floor(y / 4);
        for (let x = 0; x < s; x++) {
          const seamH = y % 4 === 0;
          const seamV = (x + (row % 2) * 4) % 8 === 0;
          if (seamH || seamV) {
            ctx.fillStyle = cols[3];
          } else {
            const n = pixelHash(x, y, 607);
            ctx.fillStyle = n > 0.72 ? cols[2] : n < 0.25 ? cols[0] : cols[1];
          }
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }, 16)
  );
  materials.brick = new THREE.MeshStandardMaterial({
    map: brickTex,
    roughness: 0.86,
    metalness: 0.03,
  });

  // 9. Glass (16x16 classic Minecraft framed glass with pixel glints)
  const glassTex = trackTex(
    makePixelCanvas((ctx, s) => {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.14)';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.9)';
      ctx.fillRect(0, 0, s, 1);
      ctx.fillRect(0, s - 1, s, 1);
      ctx.fillRect(0, 0, 1, s);
      ctx.fillRect(s - 1, 0, 1, s);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.fillRect(3, 3, 2, 1);
      ctx.fillRect(2, 4, 2, 1);
      ctx.fillRect(10, 11, 2, 1);
      ctx.fillRect(11, 10, 1, 1);
    }, 16)
  );
  materials.glass = new THREE.MeshPhysicalMaterial({
    map: glassTex,
    color: 0xffffff,
    roughness: 0.1,
    metalness: 0.02,
    transparent: true,
    opacity: 0.72,
    clearcoat: 0.7,
    depthWrite: false,
  });

  // 10. Obsidian (16x16)
  const obsidianTex = trackTex(
    makePixelCanvas((ctx, s) => {
      const cols = ['#100a21', '#1b1236', '#2e1b59', '#4a2985'];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const n = pixelHash(x, y, 709);
          let idx = 1;
          if (n < 0.28) idx = 0;
          else if (n > 0.9) idx = 3;
          else if (n > 0.65) idx = 2;
          ctx.fillStyle = cols[idx];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }, 16)
  );
  materials.obsidian = new THREE.MeshStandardMaterial({
    map: obsidianTex,
    roughness: 0.45,
    metalness: 0.22,
    emissive: new THREE.Color(0x3b0764),
    emissiveIntensity: 0.12,
  });

  // 11. Bedrock (16x16)
  const bedrockTex = trackTex(
    makePixelCanvas((ctx, s) => {
      const cols = ['#141414', '#2b2b2b', '#474747', '#616161'];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const n = pixelHash(x, y, 809);
          const idx = n < 0.28 ? 0 : n < 0.58 ? 1 : n < 0.85 ? 2 : 3;
          ctx.fillStyle = cols[idx];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }, 16)
  );
  materials.bedrock = new THREE.MeshStandardMaterial({
    map: bedrockTex,
    roughness: 0.96,
    metalness: 0.08,
  });

  const dispose = () => {
    const disposed = new Set<THREE.Material>();
    Object.values(materials).forEach((m) => {
      if (!m) return;
      if (Array.isArray(m)) {
        m.forEach((sub) => {
          if (!disposed.has(sub)) {
            sub.dispose();
            disposed.add(sub);
          }
        });
      } else if (!disposed.has(m)) {
        m.dispose();
        disposed.add(m);
      }
    });
    textures.forEach((t) => t.dispose());
  };

  return { materials, textures, dispose };
}

/**
 * Generates a classic 16x16 Minecraft block-breaking crack texture overlay.
 */
export function createMiningCrackTexture(): THREE.CanvasTexture {
  return configurePixelTexture(
    makePixelCanvas((ctx, s) => {
      ctx.clearRect(0, 0, s, s);
      ctx.fillStyle = '#09090b';
      const crackPixels: Array<[number, number]> = [
        [7, 7], [8, 7], [7, 8], [8, 8],
        [6, 6], [5, 5], [5, 4], [4, 3], [3, 3],
        [9, 6], [10, 5], [11, 5], [12, 4], [13, 3],
        [6, 9], [5, 10], [4, 11], [3, 12], [2, 13],
        [9, 9], [10, 10], [10, 11], [11, 12], [12, 13],
        [7, 4], [7, 3], [8, 2],
        [11, 8], [12, 8], [13, 9],
        [4, 8], [3, 7], [2, 7],
      ];
      for (const [cx, cy] of crackPixels) {
        ctx.fillRect(cx, cy, 1, 1);
      }
    }, 16),
    true
  );
}

/**
 * Generates crisp 16x16 pixel-art textures for the Voxel Miner & 3D Mobs.
 */
export function createCharacterPixelTextures(): CharacterPixelTextures {
  const mk = (seed: number, palette: string[]) =>
    configurePixelTexture(
      makePixelCanvas((ctx, s) => {
        for (let y = 0; y < s; y++) {
          for (let x = 0; x < s; x++) {
            const n = pixelHash(x, y, seed);
            const idx = Math.min(palette.length - 1, Math.floor(n * palette.length));
            ctx.fillStyle = palette[idx];
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }, 16),
      true
    );

  const tunic = mk(911, ['#d4d4d8', '#ececef', '#ffffff', '#b8bac4']);
  const pants = mk(929, ['#1e3a8a', '#2548ad', '#2e58c9', '#172e73']);
  const helmet = mk(947, ['#eab308', '#facc15', '#fde047', '#ca8a04']);
  const skin = mk(967, ['#e6a87c', '#f2bc91', '#dfa073', '#f7c9a3']);
  const creeper = mk(983, ['#2e8b2e', '#3da63d', '#4ec44e', '#246b24', '#6ee06e']);
  const slime = mk(997, ['#49b83b', '#62d152', '#7ee36f', '#38962c']);

  return {
    tunic,
    pants,
    helmet,
    skin,
    creeper,
    slime,
    dispose: () => {
      tunic.dispose();
      pants.dispose();
      helmet.dispose();
      skin.dispose();
      creeper.dispose();
      slime.dispose();
    },
  };
}
