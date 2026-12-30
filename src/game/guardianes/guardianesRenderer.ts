// =========================================================================
// GUARDIANES DEL REINO: LA ÚLTIMA FORTALEZA — PAINTERLY 2D FANTASY RENDERER
// Hand-inked Kingdom Rush storybook style · Pre-baked terrain for 60 FPS
// =========================================================================

import { getRiverCenterX } from './guardianesEngine';
import {
  AllyUnit,
  EnemyCamp,
  EnemyEntity,
  HeroClassId,
  HeroEntity,
  LootDrop,
  MissionRuntimeState,
  Projectile,
  SceneryProp,
  TreasureChest,
  VillagerCage,
} from './guardianesTypes';

interface BakedTerrainCache {
  key: string;
  canvas: HTMLCanvasElement;
}

let terrainCache: BakedTerrainCache | null = null;

type GuardianDrawKind =
  | 'banner'
  | 'fortress'
  | 'camp'
  | 'cage'
  | 'chest'
  | 'prop'
  | 'loot'
  | 'ally'
  | 'hero'
  | 'remoteHero'
  | 'enemy';

interface GuardianDrawSlot {
  y: number;
  kind: GuardianDrawKind;
  idx: number;
  x: number;
  by: number;
  s: number;
  seed: number;
}

const GUARDIAN_DRAW_POOL: GuardianDrawSlot[] = [];
const GUARDIAN_DRAW_ACTIVE: GuardianDrawSlot[] = [];

function pushDrawSlot(
  count: number,
  y: number,
  kind: GuardianDrawKind,
  idx: number,
  x = 0,
  by = 0,
  s = 1,
  seed = 0
): number {
  let slot = GUARDIAN_DRAW_POOL[count];
  if (!slot) {
    slot = { y, kind, idx, x, by, s, seed };
    GUARDIAN_DRAW_POOL.push(slot);
  } else {
    slot.y = y;
    slot.kind = kind;
    slot.idx = idx;
    slot.x = x;
    slot.by = by;
    slot.s = s;
    slot.seed = seed;
  }
  GUARDIAN_DRAW_ACTIVE[count] = slot;
  return count + 1;
}

export function clearGuardianesRenderCache(): void {
  if (terrainCache) {
    terrainCache.canvas.width = 0;
    terrainCache.canvas.height = 0;
    terrainCache = null;
  }
  GUARDIAN_DRAW_ACTIVE.length = 0;
}

const INK = '#1c120a';

function seeded(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawRoyalBannerPost(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  seedOffset: number,
  scale = 1
): void {
  const wave = Math.sin(time * 4.2 + seedOffset) * 2.5;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(2, 2, 11, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wooden base stones
  ctx.fillStyle = '#8b95a0';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-5, 0, 4.5, 0, Math.PI * 2);
  ctx.arc(5, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pole & crossbar
  ctx.fillStyle = '#78441e';
  ctx.beginPath();
  ctx.roundRect(-2.5, -48, 5, 50, 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(-14, -43, 28, 4.5, 2);
  ctx.fill();
  ctx.stroke();

  // Spear finial
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.moveTo(0, -56);
  ctx.lineTo(4.5, -47);
  ctx.lineTo(-4.5, -47);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Waving Royal Blue Banner with Gold Trim & Lion Crest
  ctx.fillStyle = '#1d4ed8';
  ctx.beginPath();
  ctx.moveTo(-11, -39);
  ctx.lineTo(11, -39);
  ctx.quadraticCurveTo(12 + wave * 0.6, -24, 10 + wave, -13);
  ctx.lineTo(wave, -6);
  ctx.lineTo(-10 + wave, -13);
  ctx.quadraticCurveTo(-12 + wave * 0.6, -24, -11, -39);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner gold trim
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-8, -36);
  ctx.lineTo(8, -36);
  ctx.lineTo(7 + wave * 0.85, -15);
  ctx.lineTo(wave * 0.9, -10);
  ctx.lineTo(-7 + wave * 0.85, -15);
  ctx.closePath();
  ctx.stroke();

  // Golden Lion Crest emblem
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(wave * 0.45, -24, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.arc(wave * 0.45, -24, 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawSkullSignpost(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number
): void {
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(2, 2, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;

  // Wooden post
  ctx.fillStyle = '#6b3b19';
  ctx.beginPath();
  ctx.roundRect(-3, -38, 6, 40, 2);
  ctx.fill();
  ctx.stroke();

  // Crossed hanging sign board
  ctx.fillStyle = '#8b5225';
  ctx.beginPath();
  ctx.roundRect(-16, -34, 32, 20, 3);
  ctx.fill();
  ctx.stroke();

  // Wood planks detail
  ctx.strokeStyle = '#522c10';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-14, -24);
  ctx.lineTo(14, -24);
  ctx.stroke();

  // Painted white skull + crossbones
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-9, -18);
  ctx.lineTo(9, -29);
  ctx.moveTo(9, -18);
  ctx.lineTo(-9, -29);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -25, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-2, -25.5, 1.3, 0, Math.PI * 2);
  ctx.arc(2, -25.5, 1.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawWoodenCrates(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(6, 8, 22, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Back crate
  ctx.fillStyle = '#a16228';
  ctx.beginPath();
  ctx.roundRect(-14, -14, 20, 20, 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#c47e39';
  ctx.fillRect(-12, -12, 16, 4);
  ctx.beginPath();
  ctx.moveTo(-14, -14);
  ctx.lineTo(6, 6);
  ctx.stroke();

  // Front crate
  ctx.fillStyle = '#b46f2e';
  ctx.beginPath();
  ctx.roundRect(0, -6, 18, 17, 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(18, 11);
  ctx.moveTo(18, -6);
  ctx.lineTo(0, 11);
  ctx.stroke();

  // Barrel
  ctx.fillStyle = '#854d1e';
  ctx.beginPath();
  ctx.ellipse(22, 4, 7.5, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(15, 1);
  ctx.lineTo(29, 1);
  ctx.moveTo(15, 7);
  ctx.lineTo(29, 7);
  ctx.stroke();

  ctx.restore();
}

function ensureBakedTerrain(state: MissionRuntimeState): HTMLCanvasElement {
  const key = `${state.mission.id}|${state.worldW}x${state.worldH}|v3`;
  if (terrainCache && terrainCache.key === key) {
    return terrainCache.canvas;
  }

  const canvas = document.createElement('canvas');
  canvas.width = state.worldW;
  canvas.height = state.worldH;
  const ctx = canvas.getContext('2d')!;
  const pal = state.region.palette;
  const rng = seeded(state.mission.seed * 31 + 19);

  // 1. Rich Sunlit Base Meadow Gradient
  const bgGrad = ctx.createLinearGradient(0, 0, state.worldW, state.worldH);
  bgGrad.addColorStop(0, pal.grassLight);
  bgGrad.addColorStop(0.45, pal.grassBase);
  bgGrad.addColorStop(1, pal.grassDark);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, state.worldW, state.worldH);

  // 2. Painterly Sunlit & Shaded Ground Patches
  for (let i = 0; i < 165; i++) {
    const x = rng() * state.worldW;
    const y = rng() * state.worldH;
    const rx = 45 + rng() * 115;
    const ry = 28 + rng() * 68;
    ctx.fillStyle = rng() > 0.45 ? pal.grassLight : pal.grassDark;
    ctx.globalAlpha = rng() > 0.45 ? 0.34 : 0.28;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 3. Rugged Layered Cliff Terraces along North & South Map Rim
  const drawCliffRim = (yBase: number, dir: 1 | -1) => {
    for (let x = 20; x < state.worldW - 20; x += 95 + rng() * 55) {
      const distToRiver = Math.abs(x - getRiverCenterX(state.riverX, yBase));
      if (distToRiver < state.riverWidth + 50) continue;
      const w = 78 + rng() * 48;
      const h = 38 + rng() * 26;
      const cy = yBase + dir * (6 + rng() * 12);

      // Cliff rock face
      ctx.fillStyle = '#6c5a4c';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.5, cy);
      ctx.lineTo(x - w * 0.38, cy + dir * h);
      ctx.lineTo(x + w * 0.38, cy + dir * h);
      ctx.lineTo(x + w * 0.5, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sunlit rock facet striations
      ctx.fillStyle = '#927c69';
      ctx.beginPath();
      ctx.moveTo(x - w * 0.35, cy + dir * 4);
      ctx.lineTo(x - w * 0.15, cy + dir * (h - 5));
      ctx.lineTo(x + w * 0.08, cy + dir * (h - 5));
      ctx.lineTo(x + w * 0.12, cy + dir * 4);
      ctx.closePath();
      ctx.fill();

      // Grass overhang cap
      ctx.fillStyle = pal.grassLight;
      ctx.beginPath();
      ctx.ellipse(x, cy, w * 0.52, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  };
  drawCliffRim(18, 1);
  drawCliffRim(state.worldH - 18, -1);

  // 4. Hundreds of Crisp Hand-Inked Grass Tufts & Wildflowers
  const flowerColors = ['#fef08a', '#ffffff', '#fb7185', '#7dd3fc'];
  for (let i = 0; i < 420; i++) {
    const gx = rng() * state.worldW;
    const gy = 36 + rng() * (state.worldH - 72);
    const rx = getRiverCenterX(state.riverX, gy);
    if (Math.abs(gx - rx) < state.riverWidth * 0.65) continue;

    ctx.strokeStyle = pal.grassDark;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx - 4, gy - 7);
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + 1, gy - 9);
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + 5, gy - 6);
    ctx.stroke();

    if (rng() > 0.7) {
      ctx.fillStyle = flowerColors[Math.floor(rng() * flowerColors.length)];
      ctx.beginPath();
      ctx.arc(gx + (rng() - 0.5) * 10, gy - 6, 2.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (rng() > 0.94 && (state.region.id === 'emerald_kingdom' || state.region.id === 'dark_forest')) {
      // Storybook red-and-white spotted toadstool mushrooms
      const mx = gx + (rng() - 0.5) * 8;
      const my = gy;
      ctx.fillStyle = '#fef3c7';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.fillRect(mx - 2, my - 5, 4, 6);
      ctx.strokeRect(mx - 2, my - 5, 4, 6);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(mx, my - 6, 5.5, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(mx - 2, my - 8, 1.2, 0, Math.PI * 2);
      ctx.arc(mx + 2, my - 7.5, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 5. Hand-Inked Winding Golden-Ochre Fantasy Roads
  const traceRoadPath = (road: { x: number; y: number }[]) => {
    ctx.beginPath();
    ctx.moveTo(road[0].x, road[0].y);
    for (let i = 1; i < road.length - 1; i++) {
      const mx = (road[i].x + road[i + 1].x) * 0.5;
      const my = (road[i].y + road[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(road[i].x, road[i].y, mx, my);
    }
    const last = road[road.length - 1];
    ctx.lineTo(last.x, last.y);
  };

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Pass A: Soft recessed grass border shadow
  for (const road of state.roads) {
    if (road.length < 2) continue;
    traceRoadPath(road);
    ctx.strokeStyle = 'rgba(30, 48, 12, 0.32)';
    ctx.lineWidth = 84;
    ctx.stroke();
  }
  // Pass B: Crisp dark-brown comic ink outline
  for (const road of state.roads) {
    if (road.length < 2) continue;
    traceRoadPath(road);
    ctx.strokeStyle = '#3f2610';
    ctx.lineWidth = 74;
    ctx.stroke();
  }
  // Pass C: Warm ochre beveled road edge
  for (const road of state.roads) {
    if (road.length < 2) continue;
    traceRoadPath(road);
    ctx.strokeStyle = pal.roadEdge;
    ctx.lineWidth = 68;
    ctx.stroke();
  }
  // Pass D: Bright golden-tan road body
  for (const road of state.roads) {
    if (road.length < 2) continue;
    traceRoadPath(road);
    ctx.strokeStyle = pal.roadBase;
    ctx.lineWidth = 56;
    ctx.stroke();
  }
  // Pass E: Sunlit sandy center highlight
  for (const road of state.roads) {
    if (road.length < 2) continue;
    traceRoadPath(road);
    ctx.strokeStyle = 'rgba(255, 245, 205, 0.35)';
    ctx.lineWidth = 26;
    ctx.stroke();
  }

  // Pebbles & stepping stones along roads
  for (const road of state.roads) {
    for (let i = 0; i < road.length - 1; i++) {
      const a = road[i];
      const b = road[i + 1];
      for (let t = 0; t < 1; t += 0.1) {
        const px = a.x + (b.x - a.x) * t + (rng() - 0.5) * 44;
        const py = a.y + (b.y - a.y) * t + (rng() - 0.5) * 44;
        ctx.fillStyle = rng() > 0.45 ? '#c79248' : '#fae0a5';
        ctx.strokeStyle = 'rgba(63,38,16,0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(px, py, 2.5 + rng() * 3.8, 1.8 + rng() * 2.5, rng() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  // 6. Fortress Cobblestone Plaza & Flagstones Leading Out
  ctx.save();
  ctx.fillStyle = '#a89f92';
  ctx.strokeStyle = '#3f2610';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(state.fortress.x + 16, state.fortress.y + 18, 134, 96, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Individual flagstones around fortress entrance (matching reference image!)
  for (let i = 0; i < 38; i++) {
    const ang = rng() * Math.PI * 2;
    const dist = 25 + rng() * 102;
    const fx = state.fortress.x + 16 + Math.cos(ang) * dist;
    const fy = state.fortress.y + 18 + Math.sin(ang) * dist * 0.72;
    ctx.fillStyle = rng() > 0.5 ? '#c8c0b4' : '#948b7e';
    ctx.strokeStyle = '#473c32';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(fx - 10, fy - 6, 16 + rng() * 8, 10 + rng() * 4, 3);
    ctx.fill();
    ctx.stroke();
  }
  // Stepping stones leading east from castle plaza
  for (let i = 0; i < 7; i++) {
    const sx = state.fortress.x + 140 + i * 24 + (rng() - 0.5) * 8;
    const sy = state.fortress.y + 20 + (rng() - 0.5) * 28;
    ctx.fillStyle = '#cfc7ba';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(sx - 9, sy - 6, 18, 12, 3);
    ctx.fill();
    ctx.stroke();
  }
  // Wooden supply crates & Royal Blue-and-White Striped Pavilion War Tent near Fortress
  drawWoodenCrates(ctx, state.fortress.x + 104, state.fortress.y - 36);
  ctx.save();
  ctx.translate(state.fortress.x - 108, state.fortress.y + 92);
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(2, 18, 46, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  // Tent walls (royal blue & cream vertical stripes)
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(-36, 16);
  ctx.lineTo(-32, -16);
  ctx.lineTo(32, -16);
  ctx.lineTo(36, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  for (const sx of [-24, -6, 12]) {
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(sx, -15, 10, 30);
  }
  // Conical striped pavilion roof
  ctx.fillStyle = '#2563eb';
  ctx.beginPath();
  ctx.moveTo(-40, -14);
  ctx.lineTo(0, -48);
  ctx.lineTo(40, -14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(-16, -14);
  ctx.lineTo(0, -48);
  ctx.lineTo(14, -14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Dark doorway & golden pennant finial
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(-8, 16);
  ctx.lineTo(0, -6);
  ctx.lineTo(8, 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(0, -51, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  drawWoodenCrates(ctx, -38, 16);
  ctx.restore();
  ctx.restore();

  // 7. Boss Arena: Dramatic Rocky Cliff Skull-Cave Tunnel Entrance (matching image_f06d9715.png!)
  ctx.save();
  const bax = state.bossArena.x;
  const bay = state.bossArena.y;
  // Ground combat stone circle
  ctx.fillStyle = 'rgba(28, 16, 14, 0.32)';
  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(bax - 12, bay, 118, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Layered Granite Cliff Mound Behind Cave
  ctx.translate(bax + 48, bay - 28);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';

  // Flanking sharpened timber spike palisades
  for (const side of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const px = side * (70 + k * 10);
      const py = 24 + k * 4;
      ctx.fillStyle = k % 2 === 0 ? '#6b3b19' : '#854d1e';
      ctx.beginPath();
      ctx.moveTo(px - 4.5, py + 12);
      ctx.lineTo(px - 3.5, py - 22);
      ctx.lineTo(px, py - 32);
      ctx.lineTo(px + 3.5, py - 22);
      ctx.lineTo(px + 4.5, py + 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Rocky cliff boulders & turf cap
  ctx.fillStyle = '#6f7782';
  ctx.beginPath();
  ctx.moveTo(-88, 36);
  ctx.lineTo(-78, -42);
  ctx.lineTo(-34, -76);
  ctx.lineTo(36, -78);
  ctx.lineTo(80, -40);
  ctx.lineTo(90, 36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#9aa3ae';
  ctx.beginPath();
  ctx.moveTo(-64, -36);
  ctx.lineTo(-32, -68);
  ctx.lineTo(14, -68);
  ctx.lineTo(28, -32);
  ctx.lineTo(-42, -18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pal.grassLight;
  ctx.beginPath();
  ctx.ellipse(-28, -68, 30, 12, -0.15, 0, Math.PI * 2);
  ctx.ellipse(26, -66, 26, 11, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Carved Stone Cave Archway + Looming Dark Cavern Mouth
  ctx.fillStyle = '#b4aba0';
  ctx.beginPath();
  ctx.arc(0, 10, 48, Math.PI, 0);
  ctx.lineTo(48, 36);
  ctx.lineTo(-48, 36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#120b09';
  ctx.beginPath();
  ctx.arc(0, 12, 34, Math.PI, 0);
  ctx.lineTo(34, 36);
  ctx.lineTo(-34, 36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crimson Skull Banner Hanging over Cave Mouth
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(-16, -34);
  ctx.lineTo(16, -34);
  ctx.lineTo(16, -2);
  ctx.lineTo(0, 8);
  ctx.lineTo(-16, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fef2f2';
  ctx.beginPath();
  ctx.arc(0, -16, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-2.5, -17, 1.7, 0, Math.PI * 2);
  ctx.arc(2.5, -17, 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 8. Winding Sparkling Riverbed with Hand-Inked Mossy Banks & Boulders
  const traceRiver = () => {
    ctx.beginPath();
    for (let y = -30; y <= state.worldH + 30; y += 22) {
      const rx = getRiverCenterX(state.riverX, y);
      if (y === -30) ctx.moveTo(rx, y);
      else ctx.lineTo(rx, y);
    }
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Dark shoreline ink rim
  traceRiver();
  ctx.strokeStyle = '#2c2214';
  ctx.lineWidth = state.riverWidth + 32;
  ctx.stroke();

  // Earthy mossy bank
  traceRiver();
  ctx.strokeStyle = pal.roadEdge;
  ctx.lineWidth = state.riverWidth + 24;
  ctx.stroke();

  // Shallow bright turquoise rim
  traceRiver();
  ctx.strokeStyle = pal.waterShallow;
  ctx.lineWidth = state.riverWidth + 6;
  ctx.stroke();

  // Deep azure center channel
  traceRiver();
  ctx.strokeStyle = pal.waterDeep;
  ctx.lineWidth = state.riverWidth - 22;
  ctx.stroke();

  // Riverbank pebbles, moss rocks & lily pads
  for (let y = 30; y < state.worldH - 30; y += 44) {
    const rx = getRiverCenterX(state.riverX, y);
    const nearBridge = state.bridges.some((b) => Math.abs(y - (b.y + b.h * 0.5)) < b.h * 0.72);
    if (nearBridge) continue;

    // Shore boulders on left & right banks
    for (const side of [-1, 1]) {
      const bx = rx + side * (state.riverWidth * 0.52 + 8 + rng() * 10);
      const by = y + (rng() - 0.5) * 20;
      ctx.fillStyle = rng() > 0.5 ? pal.rockBase : pal.rockHighlight;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(bx, by, 7 + rng() * 7, 5 + rng() * 5, rng() * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Occasional emerald lily pad in emerald/forest biomes
    if (
      (state.region.id === 'emerald_kingdom' || state.region.id === 'dark_forest') &&
      rng() > 0.65
    ) {
      const lx = rx + (rng() - 0.5) * (state.riverWidth * 0.45);
      ctx.fillStyle = '#4ade80';
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(lx, y, 7, 0.25, Math.PI * 1.9);
      ctx.lineTo(lx, y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // 9. Arched Carved Stone Medieval Bridges (matching the reference image!)
  for (const b of state.bridges) {
    ctx.save();
    // Cool reflection shadow on water underneath
    ctx.fillStyle = 'rgba(10, 28, 48, 0.42)';
    ctx.beginPath();
    ctx.roundRect(b.x + 2, b.y + 10, b.w, b.h + 4, 8);
    ctx.fill();

    // Lower stone arch flank visible on south side of bridge
    ctx.fillStyle = '#7e786f';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y + b.h - 14, b.w, 20, 6);
    ctx.fill();
    ctx.stroke();

    // Dark arch opening under bridge
    ctx.fillStyle = '#183752';
    ctx.beginPath();
    ctx.ellipse(b.x + b.w * 0.5, b.y + b.h + 5, b.w * 0.28, 12, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Main arched cobblestone bridge deck
    const deckGrad = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y);
    deckGrad.addColorStop(0, '#b3aba0');
    deckGrad.addColorStop(0.5, '#dcd5c9');
    deckGrad.addColorStop(1, '#b3aba0');
    ctx.fillStyle = deckGrad;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h - 6, 6);
    ctx.fill();
    ctx.stroke();

    // Individual carved stone blocks across the deck
    const stoneCols = 6;
    const colW = (b.w - 16) / stoneCols;
    ctx.strokeStyle = '#6b6358';
    ctx.lineWidth = 1.5;
    for (let c = 0; c < stoneCols; c++) {
      const sx = b.x + 8 + c * colW;
      ctx.beginPath();
      ctx.moveTo(sx, b.y + 12);
      ctx.lineTo(sx, b.y + b.h - 18);
      ctx.stroke();
      // Horizontal brick joints
      const midY = b.y + (c % 2 === 0 ? 32 : 46);
      ctx.beginPath();
      ctx.moveTo(sx, midY);
      ctx.lineTo(sx + colW, midY);
      ctx.stroke();
    }

    // Carved stone parapet railings (top & bottom)
    for (const py of [b.y - 3, b.y + b.h - 16]) {
      ctx.fillStyle = '#c8c1b6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(b.x - 4, py, b.w + 8, 12, 4);
      ctx.fill();
      ctx.stroke();

      // Stone coping joints along parapet
      ctx.strokeStyle = '#61594e';
      ctx.lineWidth = 1.4;
      for (let px = b.x + 18; px < b.x + b.w - 12; px += 22) {
        ctx.beginPath();
        ctx.moveTo(px, py + 1);
        ctx.lineTo(px, py + 11);
        ctx.stroke();
      }
    }

    // 4 Corner carved stone bollards
    const bollards = [
      [b.x - 6, b.y - 6],
      [b.x + b.w - 8, b.y - 6],
      [b.x - 6, b.y + b.h - 18],
      [b.x + b.w - 8, b.y + b.h - 18],
    ];
    for (const [px, py] of bollards) {
      ctx.fillStyle = '#e2dcd2';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(px, py, 14, 15, 3);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  // 10. Skull Danger Signposts near Enemy Territory
  for (const camp of state.camps) {
    drawSkullSignpost(ctx, camp.x - 74, camp.y + 44);
  }

  terrainCache = { key, canvas };
  return canvas;
}

// =========================================================================
// MAIN WORLD RENDERER
// =========================================================================

export interface RemoteGuardianHero {
  id: string;
  name: string;
  color: string;
  classId: HeroClassId;
  x: number;
  y: number;
  facingX: number;
  hp: number;
  maxHp: number;
  level: number;
}

export function renderGuardianesWorld(
  ctx: CanvasRenderingContext2D,
  state: MissionRuntimeState,
  viewW: number,
  viewH: number,
  remoteHeroes?: RemoteGuardianHero[]
): void {
  const terrain = ensureBakedTerrain(state);
  const pal = state.region.palette;

  const shakeX =
    state.screenShake > 0 ? (Math.random() - 0.5) * 11 * state.screenShake : 0;
  const shakeY =
    state.screenShake > 0 ? (Math.random() - 0.5) * 11 * state.screenShake : 0;

  ctx.save();
  ctx.clearRect(0, 0, viewW, viewH);

  // Camera Transform
  ctx.translate(-Math.round(state.camera.x + shakeX), -Math.round(state.camera.y + shakeY));

  // 1. Blit pre-baked painterly terrain (visible slice only!)
  const sx = Math.max(0, Math.floor(state.camera.x - 24));
  const sy = Math.max(0, Math.floor(state.camera.y - 24));
  const sw = Math.min(state.worldW - sx, Math.ceil(viewW + 48));
  const sh = Math.min(state.worldH - sy, Math.ceil(viewH + 48));
  if (sw > 0 && sh > 0) {
    ctx.drawImage(terrain, sx, sy, sw, sh, sx, sy, sw, sh);
  }

  // 2. Animated River Rapids, Shimmer & Cascading Waterfalls
  drawAnimatedRiverAndWaterfalls(ctx, state, sy, sy + sh);

  // 3. Squad Rally Point Marker
  if (state.squadStance === 'defend') {
    const pulse = 0.65 + Math.sin(state.timeSec * 5) * 0.25;
    ctx.save();
    ctx.strokeStyle = `rgba(56, 189, 248, ${pulse})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(state.rallyPoint.x, state.rallyPoint.y, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    drawRoyalBannerPost(ctx, state.rallyPoint.x, state.rallyPoint.y, state.timeSec, 99, 0.72);
    ctx.restore();
  }

  // 4. Ground Spell Effects & Boss Telegraphs
  for (const fx of state.effects) {
    drawGroundSpellEffect(ctx, fx, state.timeSec);
  }
  for (const e of state.enemies) {
    if (e.telegraphTimer > 0 && e.hp > 0) {
      const pulse = 0.4 + Math.sin(state.timeSec * 16) * 0.25;
      ctx.save();
      ctx.fillStyle = `rgba(239, 68, 68, ${pulse * 0.4})`;
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(e.telegraphX, e.telegraphY, e.telegraphRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // 5. Depth-Sorted Renderables (zero-closure reusable slot pool for crisp 2.5D overlap)
  let drawCount = 0;

  const camL = state.camera.x - 160;
  const camR = state.camera.x + viewW + 160;
  const camT = state.camera.y - 160;
  const camB = state.camera.y + viewH + 160;

  // Royal Banner Posts flanking the castle entrance & bridges
  const fb1x = state.fortress.x - 86;
  const fb1y = state.fortress.y + 42;
  if (fb1x > camL && fb1x < camR && fb1y > camT && fb1y < camB) {
    drawCount = pushDrawSlot(drawCount, fb1y, 'banner', 0, fb1x, fb1y, 1.05, 1);
  }
  const fb2x = state.fortress.x + 124;
  const fb2y = state.fortress.y + 72;
  if (fb2x > camL && fb2x < camR && fb2y > camT && fb2y < camB) {
    drawCount = pushDrawSlot(drawCount, fb2y, 'banner', 0, fb2x, fb2y, 0.95, 2);
  }
  for (let i = 0; i < state.bridges.length; i++) {
    const b = state.bridges[i];
    const bx = b.x - 24;
    const by = b.y - 12;
    if (bx > camL && bx < camR && by > camT && by < camB) {
      drawCount = pushDrawSlot(drawCount, by, 'banner', i, bx, by, 0.9, 10 + i);
    }
  }

  // Fortress
  drawCount = pushDrawSlot(drawCount, state.fortress.y + 45, 'fortress', 0);

  // Enemy Camps / Captured Kingdom Outposts
  for (let i = 0; i < state.camps.length; i++) {
    const camp = state.camps[i];
    if (camp.x > camL && camp.x < camR && camp.y > camT && camp.y < camB) {
      drawCount = pushDrawSlot(drawCount, camp.y + 24, 'camp', i);
    }
  }

  // Villager Cages
  for (let i = 0; i < state.villagers.length; i++) {
    const cage = state.villagers[i];
    if (cage.x > camL && cage.x < camR && cage.y > camT && cage.y < camB) {
      drawCount = pushDrawSlot(drawCount, cage.y + 18, 'cage', i);
    }
  }

  // Treasure Chests
  for (let i = 0; i < state.chests.length; i++) {
    const chest = state.chests[i];
    if (chest.x > camL && chest.x < camR && chest.y > camT && chest.y < camB) {
      drawCount = pushDrawSlot(drawCount, chest.y + 14, 'chest', i);
    }
  }

  // Scenery Props
  for (let i = 0; i < state.props.length; i++) {
    const prop = state.props[i];
    if (prop.x > camL && prop.x < camR && prop.y > camT && prop.y < camB) {
      drawCount = pushDrawSlot(drawCount, prop.y, 'prop', i);
    }
  }

  // Loot Drops
  for (let i = 0; i < state.loots.length; i++) {
    const loot = state.loots[i];
    if (loot.x > camL && loot.x < camR && loot.y > camT && loot.y < camB) {
      drawCount = pushDrawSlot(drawCount, loot.y, 'loot', i);
    }
  }

  // Allies
  for (let i = 0; i < state.allies.length; i++) {
    const ally = state.allies[i];
    if (ally.x > camL && ally.x < camR && ally.y > camT && ally.y < camB) {
      drawCount = pushDrawSlot(drawCount, ally.y, 'ally', i);
    }
  }

  // Hero
  if (state.hero.respawnTimer <= 0) {
    drawCount = pushDrawSlot(drawCount, state.hero.y, 'hero', 0);
  }

  // Remote Online Multiplayer Heroes
  if (remoteHeroes && remoteHeroes.length > 0) {
    for (let i = 0; i < remoteHeroes.length; i++) {
      const rh = remoteHeroes[i];
      if (rh.x > camL && rh.x < camR && rh.y > camT && rh.y < camB) {
        drawCount = pushDrawSlot(drawCount, rh.y, 'remoteHero', i);
      }
    }
  }

  // Enemies (non-flying sorted normally; flying elevated slightly)
  for (let i = 0; i < state.enemies.length; i++) {
    const enemy = state.enemies[i];
    if (enemy.hp <= 0) continue;
    if (enemy.x > camL && enemy.x < camR && enemy.y > camT && enemy.y < camB) {
      drawCount = pushDrawSlot(drawCount, enemy.flying ? enemy.y + 65 : enemy.y, 'enemy', i);
    }
  }

  GUARDIAN_DRAW_ACTIVE.length = drawCount;
  GUARDIAN_DRAW_ACTIVE.sort((a, b) => a.y - b.y);
  for (let i = 0; i < drawCount; i++) {
    const slot = GUARDIAN_DRAW_ACTIVE[i];
    switch (slot.kind) {
      case 'banner':
        drawRoyalBannerPost(ctx, slot.x, slot.by, state.timeSec, slot.seed, slot.s);
        break;
      case 'fortress':
        drawFortress(ctx, state);
        break;
      case 'camp':
        drawCamp(ctx, state.camps[slot.idx], slot.idx, state.timeSec);
        break;
      case 'cage':
        drawVillagerCage(ctx, state.villagers[slot.idx], state.timeSec);
        break;
      case 'chest':
        drawTreasureChest(ctx, state.chests[slot.idx], state.timeSec);
        break;
      case 'prop':
        drawSceneryProp(ctx, state.props[slot.idx], pal, state.timeSec);
        break;
      case 'loot':
        drawLootDrop(ctx, state.loots[slot.idx], state.timeSec);
        break;
      case 'ally':
        drawAllySprite(ctx, state.allies[slot.idx], state.timeSec);
        break;
      case 'hero':
        drawHeroSprite(ctx, state.hero, state.timeSec);
        break;
      case 'remoteHero':
        if (remoteHeroes && remoteHeroes[slot.idx]) {
          drawRemoteHeroSprite(ctx, remoteHeroes[slot.idx], state.timeSec);
        }
        break;
      case 'enemy':
        drawEnemySprite(ctx, state.enemies[slot.idx], state.timeSec);
        break;
    }
  }

  // 6. Projectiles
  for (const p of state.projectiles) {
    drawProjectile(ctx, p);
  }

  // 7. Foreground Slash / Burst Spell FX
  for (const fx of state.effects) {
    if (
      fx.kind === 'slash_arc' ||
      fx.kind === 'whirlwind' ||
      fx.kind === 'level_up' ||
      fx.kind === 'capture_burst' ||
      fx.kind === 'divine_shield'
    ) {
      drawForegroundSpellEffect(ctx, fx);
    }
  }

  // 8. Combat Particles
  for (const pt of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.alpha * (pt.life / pt.maxLife));
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 9. Bold Comic-Outlined Floating Damage & Reward Popups
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const ft of state.floatingTexts) {
    const progress = 1 - ft.life / ft.maxLife;
    const popScale = progress < 0.16 ? 0.72 + (progress / 0.16) * 0.44 : 1.06 - progress * 0.14;
    const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.65);
    const fontSize = Math.round(16 * ft.scale * popScale);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `900 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = ft.isCrit ? 5 : 4;
    ctx.strokeStyle = '#140c06';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  ctx.restore();

  // 10. Subtle Biome Sunlight / Atmosphere Overlay + Soft Edge Vignette
  if (pal.ambientTint) {
    ctx.fillStyle = pal.ambientTint;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  // Animated Ambient Drifting Motes (leaves / snow / embers / fireflies)
  drawAmbientWeather(ctx, state, viewW, viewH);
}

function drawRemoteHeroSprite(
  ctx: CanvasRenderingContext2D,
  rh: RemoteGuardianHero,
  time: number
): void {
  const bob = Math.abs(Math.sin(time * 5.2)) * 2.2;
  const dir = rh.facingX >= 0 ? 1 : -1;
  ctx.save();
  ctx.translate(rh.x, rh.y);

  // Colored online player ring
  ctx.strokeStyle = rh.color || '#38bdf8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 14, 24, 10, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.scale(dir, 1);
  ctx.translate(0, -bob);
  ctx.strokeStyle = '#140c06';
  ctx.lineWidth = 2;

  // Flowing cloak in player color
  ctx.fillStyle = rh.color || '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(-6, -22);
  ctx.quadraticCurveTo(-20, -8, -17, 7);
  ctx.lineTo(-4, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Armored torso
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.roundRect(-8, -23, 16, 20, 4);
  ctx.fill();
  ctx.stroke();

  // Allegiance chest trim
  ctx.fillStyle = rh.color || '#38bdf8';
  ctx.fillRect(-5, -18, 10, 5);

  // Helm & visor
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.arc(0, -29, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#140c06';
  ctx.fillRect(2, -31, 4, 2.5);

  // Weapon silhouette
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(8, -12);
  ctx.lineTo(22, -26);
  ctx.lineTo(19, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // HP Bar & Player Nameplate above remote hero
  const hpPct = Math.max(0, Math.min(1, rh.hp / Math.max(1, rh.maxHp)));
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.beginPath();
  ctx.roundRect(-22, -49, 44, 6, 3);
  ctx.fill();
  ctx.fillStyle = rh.color || '#38bdf8';
  ctx.fillRect(-20.5, -47.5, 41 * hpPct, 3);

  ctx.font = '800 11px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#090d16';
  const label = `${rh.name} · Nv.${rh.level}`;
  ctx.strokeText(label, 0, -52);
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(label, 0, -52);
  ctx.restore();
}

// =========================================================================
// ANIMATED RIVER RAPIDS & WATERFALLS
// =========================================================================

function drawAnimatedRiverAndWaterfalls(
  ctx: CanvasRenderingContext2D,
  state: MissionRuntimeState,
  minY: number,
  maxY: number
): void {
  const pal = state.region.palette;
  const t = state.timeSec;
  const startY = Math.max(0, Math.floor(minY / 32) * 32);
  const endY = Math.min(state.worldH, maxY + 32);

  ctx.save();
  ctx.lineCap = 'round';

  // Flowing turquoise ripples & white foam currents
  for (let y = startY; y <= endY; y += 34) {
    const flowY = y + ((t * 48) % 34);
    const rx = getRiverCenterX(state.riverX, flowY);
    const underBridge = state.bridges.some(
      (b) => flowY > b.y - 10 && flowY < b.y + b.h + 8
    );
    if (underBridge) continue;

    const offset = Math.sin(flowY * 0.04 + t * 2.5) * (state.riverWidth * 0.24);
    ctx.strokeStyle = pal.waterFoam;
    ctx.globalAlpha = 0.62;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(rx + offset - 5, flowY - 9);
    ctx.quadraticCurveTo(rx + offset + 3, flowY, rx + offset - 2, flowY + 11);
    ctx.stroke();

    // Secondary bright crest sparkle
    ctx.globalAlpha = 0.38;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(rx - offset * 0.7, flowY - 4);
    ctx.lineTo(rx - offset * 0.7 + 3, flowY + 8);
    ctx.stroke();
  }

  // Two scenic cliffside cascading waterfalls along the river!
  const waterfallYs = [state.worldH * 0.24, state.worldH * 0.76];
  for (const wy of waterfallYs) {
    if (wy < minY - 100 || wy > maxY + 100) continue;
    const nearBridge = state.bridges.some((b) => Math.abs(wy - (b.y + b.h * 0.5)) < b.h + 40);
    if (nearBridge) continue;

    const wx = getRiverCenterX(state.riverX, wy);
    const rw = state.riverWidth * 0.48;

    // Granite cliff boulders flanking the waterfall cascade
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#7b828c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(wx + side * (rw + 12), wy - 8, 17, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Rushing bright turquoise waterfall curtain
    ctx.fillStyle = pal.waterShallow;
    ctx.beginPath();
    ctx.roundRect(wx - rw * 0.85, wy - 20, rw * 1.7, 36, 6);
    ctx.fill();

    // Animated vertical foam ribbons
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = pal.waterFoam;
    for (let s = -3; s <= 3; s++) {
      const sx = wx + s * (rw * 0.26);
      const offset = (t * 58 + Math.abs(s) * 11) % 16;
      ctx.fillRect(sx - 2.5, wy - 18 + offset * 0.4, 5, 22);
    }

    // Bubbling white foam crest & splash pool
    ctx.fillStyle = pal.waterFoam;
    ctx.globalAlpha = 0.9;
    for (let i = -3; i <= 3; i++) {
      const bx = wx + i * (rw * 0.28);
      const rad = 6 + Math.sin(t * 7.5 + i * 1.4) * 2.3;
      ctx.beginPath();
      ctx.arc(bx, wy + 15, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawAmbientWeather(
  ctx: CanvasRenderingContext2D,
  state: MissionRuntimeState,
  viewW: number,
  viewH: number
): void {
  const mode = state.region.palette.ambientParticle;
  const t = state.timeSec;
  ctx.save();
  for (let i = 0; i < 16; i++) {
    const seed = i * 97.3;
    const x = ((seed * 37 + t * (mode === 'snow' ? 28 : 20)) % (viewW + 40)) - 20;
    const y =
      mode === 'embers' || mode === 'void_sparks'
        ? viewH - (((seed * 19 + t * 34) % (viewH + 40)) - 20)
        : ((seed * 23 + t * (mode === 'snow' ? 42 : 16)) % (viewH + 40)) - 20;

    if (mode === 'leaves') {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(190, 242, 100, 0.55)' : 'rgba(253, 224, 71, 0.5)';
      ctx.beginPath();
      ctx.ellipse(x, y, 4.5, 2.3, t * 2 + i, 0, Math.PI * 2);
      ctx.fill();
    } else if (mode === 'fireflies') {
      const glow = 0.35 + Math.sin(t * 4.5 + i) * 0.35;
      ctx.fillStyle = `rgba(167, 243, 208, ${glow})`;
      ctx.beginPath();
      ctx.arc(x, y, 2.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (mode === 'snow') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.beginPath();
      ctx.arc(x + Math.sin(t * 2 + i) * 12, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (mode === 'embers') {
      ctx.fillStyle = 'rgba(251, 146, 60, 0.78)';
      ctx.beginPath();
      ctx.arc(x + Math.sin(t * 3 + i) * 8, y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (mode === 'ash') {
      ctx.fillStyle = 'rgba(214, 211, 209, 0.55)';
      ctx.fillRect(x, y, 3, 2);
    } else {
      ctx.fillStyle = 'rgba(216, 180, 254, 0.72)';
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// =========================================================================
// FLAMING TORCH BRAZIER HELPER
// =========================================================================

function drawFlameBrazier(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  scale = 1
): void {
  const flicker = Math.sin(time * 14 + x) * 2.4;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Warm radial glow
  ctx.fillStyle = 'rgba(251, 146, 60, 0.28)';
  ctx.beginPath();
  ctx.arc(0, -10, 20 + flicker * 0.5, 0, Math.PI * 2);
  ctx.fill();

  // Iron brazier bowl
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-11, -3);
  ctx.lineTo(11, -3);
  ctx.lineTo(8, 5);
  ctx.lineTo(-8, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Outer orange flame
  ctx.fillStyle = '#f97316';
  ctx.strokeStyle = '#9a3412';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-9, -3);
  ctx.quadraticCurveTo(-11, -14, -4, -18 + flicker * 0.5);
  ctx.quadraticCurveTo(0, -28 - flicker, 4, -18 - flicker * 0.4);
  ctx.quadraticCurveTo(11, -14, 9, -3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner bright golden core
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.moveTo(-5, -3);
  ctx.quadraticCurveTo(0, -18 - flicker * 0.7, 5, -3);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

// =========================================================================
// ALLIED STONE CASTLE FORTRESS (Kingdom Rush storybook citadel)
// =========================================================================

function drawFortress(ctx: CanvasRenderingContext2D, state: MissionRuntimeState): void {
  const { x, y, hp, maxHp } = state.fortress;
  const t = state.timeSec;
  const wave = Math.sin(t * 4.5) * 3.5;

  ctx.save();
  ctx.translate(x, y);

  // Broad Ground Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(6, 44, 108, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';

  // Flanking outer rampart wing walls
  ctx.fillStyle = '#a3a8ae';
  ctx.beginPath();
  ctx.roundRect(-96, -12, 34, 48, 3);
  ctx.roundRect(62, -12, 34, 48, 3);
  ctx.fill();
  ctx.stroke();

  // Wing crenellations
  for (const wx of [-96, -83, -70, 62, 75, 88]) {
    ctx.fillStyle = '#cbd2d9';
    ctx.fillRect(wx, -21, 10, 10);
    ctx.strokeRect(wx, -21, 10, 10);
  }

  // Main Central Keep Warm Sandstone-Cream Masonry Facade (matching image_f06d9715.png!)
  const wallGrad = ctx.createLinearGradient(0, -68, 0, 40);
  wallGrad.addColorStop(0, '#efe7d6');
  wallGrad.addColorStop(0.55, '#d2c6b0');
  wallGrad.addColorStop(1, '#a69882');
  ctx.fillStyle = wallGrad;
  ctx.beginPath();
  ctx.roundRect(-64, -56, 128, 96, 5);
  ctx.fill();
  ctx.stroke();

  // Hand-inked masonry brick lines on keep
  ctx.strokeStyle = 'rgba(66, 54, 40, 0.32)';
  ctx.lineWidth = 1.4;
  for (let row = -42; row <= 24; row += 16) {
    ctx.beginPath();
    ctx.moveTo(-62, row);
    ctx.lineTo(62, row);
    ctx.stroke();
    const shift = (row / 16) % 2 === 0 ? 0 : 12;
    for (let col = -50 + shift; col < 56; col += 24) {
      ctx.beginPath();
      ctx.moveTo(col, row);
      ctx.lineTo(col, row + 16);
      ctx.stroke();
    }
  }

  // Upper Keep Battlements / Crenellations
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  for (let bx = -64; bx <= 50; bx += 22) {
    ctx.fillStyle = '#f2ebdc';
    ctx.fillRect(bx, -70, 14, 15);
    ctx.strokeRect(bx, -70, 14, 15);
  }

  // Twin Flanking Front Stone Bastion Towers
  for (const tx of [-68, 42]) {
    ctx.fillStyle = '#ddd2be';
    ctx.beginPath();
    ctx.roundRect(tx, -38, 28, 78, 4);
    ctx.fill();
    ctx.stroke();

    // Tower top lip
    ctx.fillStyle = '#f2ebdc';
    ctx.beginPath();
    ctx.roundRect(tx - 4, -44, 36, 11, 3);
    ctx.fill();
    ctx.stroke();

    // Narrow arrow slit
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(tx + 11, -18, 6, 18);
  }

  // Grand Stone Staircase Terrace at Castle Gate
  for (let st = 0; st < 3; st++) {
    ctx.fillStyle = st % 2 === 0 ? '#d8cfc0' : '#bfb5a4';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-28 - st * 4, 36 + st * 5, 56 + st * 8, 7, 2);
    ctx.fill();
    ctx.stroke();
  }

  // Glowing Arched Wooden Castle Gate (warm sunlit interior glow like reference image!)
  ctx.fillStyle = '#78350f';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 12, 24, Math.PI, 0);
  ctx.lineTo(24, 38);
  ctx.lineTo(-24, 38);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Golden inner archway glow
  const gateGrad = ctx.createRadialGradient(0, 24, 4, 0, 24, 24);
  gateGrad.addColorStop(0, '#fef08a');
  gateGrad.addColorStop(0.65, '#f59e0b');
  gateGrad.addColorStop(1, '#92400e');
  ctx.fillStyle = gateGrad;
  ctx.beginPath();
  ctx.arc(0, 15, 17, Math.PI, 0);
  ctx.lineTo(17, 38);
  ctx.lineTo(-17, 38);
  ctx.closePath();
  ctx.fill();

  // Stone Arch Keystones above gate
  ctx.strokeStyle = '#e5dccb';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 12, 26, Math.PI * 1.05, -0.05);
  ctx.stroke();

  // Royal Blue Wall Tapestries Flanking the Gate
  for (const bx of [-34, 22]) {
    ctx.fillStyle = '#1d4ed8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx, -26);
    ctx.lineTo(bx + 12, -26);
    ctx.lineTo(bx + 12, -4);
    ctx.lineTo(bx + 6, 2);
    ctx.lineTo(bx, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(bx + 6, -15, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crimson Keystone Crest above Gate
  ctx.fillStyle = '#dc2626';
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(8, -10);
  ctx.lineTo(0, -1);
  ctx.lineTo(-8, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Twin Blazing Torch Braziers on Flanking Towers!
  drawFlameBrazier(ctx, -54, -46, t, 1.05);
  drawFlameBrazier(ctx, 56, -46, t + 0.7, 1.05);

  // Waving Royal Blue Lion-Crest Castle Flags on Roof
  const flags = [
    { fx: -42, fy: -70, h: 36, seed: 0 },
    { fx: 0, fy: -70, h: 46, seed: 1.5 },
    { fx: 42, fy: -70, h: 36, seed: 3.1 },
  ];
  for (const fl of flags) {
    const fw = Math.sin(t * 5 + fl.seed) * 3;
    ctx.strokeStyle = '#5c3416';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(fl.fx, fl.fy);
    ctx.lineTo(fl.fx, fl.fy - fl.h);
    ctx.stroke();

    ctx.fillStyle = '#2563eb';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fl.fx, fl.fy - fl.h + 2);
    ctx.quadraticCurveTo(fl.fx + 14, fl.fy - fl.h + 1 + fw, fl.fx + 28, fl.fy - fl.h + 5 + fw);
    ctx.lineTo(fl.fx + 23, fl.fy - fl.h + 12 + fw * 0.6);
    ctx.lineTo(fl.fx + 28, fl.fy - fl.h + 18 + fw);
    ctx.quadraticCurveTo(fl.fx + 14, fl.fy - fl.h + 16 + fw * 0.5, fl.fx, fl.fy - fl.h + 17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(fl.fx + 12, fl.fy - fl.h + 10 + fw * 0.4, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fortress Health Bar (only shown if damaged)
  if (hp < maxHp) {
    drawUnitBar(ctx, 0, -124, 114, 10, hp / maxHp, '#22c55e', true);
  } else {
    // Subtle shimmer on banner tip
    void wave;
  }

  ctx.restore();
}

// =========================================================================
// ENEMY WAR CAMPS → CAPTURED KINGDOM OUTPOSTS (Arcane / Brazier / Watchtower)
// =========================================================================

function drawCamp(
  ctx: CanvasRenderingContext2D,
  camp: EnemyCamp,
  index: number,
  time: number
): void {
  const wave = Math.sin(time * 4.5 + camp.bannerWave) * 3.5;
  ctx.save();
  ctx.translate(camp.x, camp.y);

  // Capture Tactical Perimeter Ring
  ctx.beginPath();
  ctx.arc(0, 8, camp.radius * 0.72, 0, Math.PI * 2);
  ctx.fillStyle = camp.captured
    ? 'rgba(56, 189, 248, 0.14)'
    : 'rgba(220, 38, 38, 0.14)';
  ctx.fill();
  ctx.strokeStyle = camp.captured ? '#38bdf8' : '#ef4444';
  ctx.lineWidth = 2.6;
  ctx.setLineDash([8, 6]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(3, 24, 52, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  if (camp.captured) {
    // CAPTURED: Fortified Hand-Inked Kingdom Outpost Landmark!
    const variant = index % 3; // 0 = Arcane Crystal Obelisk, 1 = Flaming Brazier Bastion, 2 = Royal Watchtower

    // Stepped Octagonal Carved Stone Tower Base
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.fillStyle = '#9aa3ae';
    ctx.beginPath();
    ctx.moveTo(-36, 22);
    ctx.lineTo(-28, -22);
    ctx.lineTo(28, -22);
    ctx.lineTo(36, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sunlit stone highlight face
    ctx.fillStyle = '#cdd4dc';
    ctx.beginPath();
    ctx.moveTo(-24, 20);
    ctx.lineTo(-18, -20);
    ctx.lineTo(6, -20);
    ctx.lineTo(8, 20);
    ctx.closePath();
    ctx.fill();

    // Stone masonry joints
    ctx.strokeStyle = 'rgba(30,36,44,0.4)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-32, 6);
    ctx.lineTo(32, 6);
    ctx.moveTo(-30, -8);
    ctx.lineTo(30, -8);
    ctx.stroke();

    // Crenelated top stone rim
    ctx.fillStyle = '#dde3ea';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-33, -30, 66, 12, 4);
    ctx.fill();
    ctx.stroke();

    // Front Royal Banner Shield
    ctx.fillStyle = variant === 1 ? '#dc2626' : '#2563eb';
    ctx.beginPath();
    ctx.moveTo(-10, -10);
    ctx.lineTo(10, -10);
    ctx.lineTo(10, 12);
    ctx.lineTo(0, 19);
    ctx.lineTo(-10, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, 2, 4.2, 0, Math.PI * 2);
    ctx.fill();

    if (variant === 0) {
      // ARCANE MAGE TOWER WITH BLUE WIZARD, FLOATING CYAN CRYSTAL & STARBURST (matching image_f06d9715.png!)
      const bob = Math.sin(time * 4.2) * 3.5;
      // Glowing cyan arcane halo
      ctx.fillStyle = 'rgba(56, 189, 248, 0.36)';
      ctx.beginPath();
      ctx.arc(4, -58 + bob, 26, 0, Math.PI * 2);
      ctx.fill();

      // Hooded Blue Arcane Mage on Tower Platform
      ctx.fillStyle = '#1d4ed8';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-14, -44, 18, 16, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde0b8';
      ctx.beginPath();
      ctx.arc(-5, -49, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.arc(-6, -50, 7.5, Math.PI * 0.75, Math.PI * 2.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Floating Cyan Crystal Spire
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(4, -78 + bob);
      ctx.lineTo(17, -56 + bob);
      ctx.lineTo(11, -37 + bob);
      ctx.lineTo(-2, -37 + bob);
      ctx.lineTo(-8, -56 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.moveTo(4, -74 + bob);
      ctx.lineTo(-4, -56 + bob);
      ctx.lineTo(5, -41 + bob);
      ctx.closePath();
      ctx.fill();

      // Radiant Starburst Sparks
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(22, -62 + bob);
      ctx.lineTo(22, -46 + bob);
      ctx.moveTo(14, -54 + bob);
      ctx.lineTo(30, -54 + bob);
      ctx.stroke();
    } else if (variant === 1) {
      // ROYAL ARCHER WATCHTOWER WITH BLUE HOODED ARCHER & RECURVE BOW (matching image_f06d9715.png!)
      ctx.fillStyle = '#1d4ed8';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-10, -45, 20, 17, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde0b8';
      ctx.beginPath();
      ctx.arc(0, -51, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.arc(-1, -52, 8, Math.PI * 0.75, Math.PI * 2.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Aiming Bow
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(10, -43, 12, -Math.PI * 0.46, Math.PI * 0.46);
      ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(4, -43);
      ctx.lineTo(25, -43);
      ctx.stroke();
    } else {
      // HEAVY GOLDEN-TRIMMED ROYAL CANNON BASTION (matching image_f06d9715.png!)
      // Golden riveted rim ring
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-28, -36, 56, 10, 3);
      ctx.fill();
      ctx.stroke();
      // Heavy Iron Cannon Barrel angled forward
      ctx.save();
      ctx.translate(0, -44);
      ctx.rotate(-0.35);
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.roundRect(-16, -9, 42, 18, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-10, -6, 28, 4);
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(26, 0, 4, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      void wave;
    }
  } else {
    // ENEMY-CONTROLLED: Spiked Orc Timber War-Camp
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;

    // Jagged sharpened log palisades
    for (let i = -3; i <= 3; i++) {
      const px = i * 14;
      const py = 12 - Math.abs(i) * 4;
      ctx.fillStyle = i % 2 === 0 ? '#5c3317' : '#73411e';
      ctx.beginPath();
      ctx.moveTo(px - 5, py + 12);
      ctx.lineTo(px - 4, py - 24);
      ctx.lineTo(px, py - 34);
      ctx.lineTo(px + 4, py - 24);
      ctx.lineTo(px + 5, py + 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Main Orc War Tent
    ctx.fillStyle = '#881337';
    ctx.beginPath();
    ctx.moveTo(-36, 18);
    ctx.quadraticCurveTo(-18, -22, 0, -42);
    ctx.quadraticCurveTo(18, -22, 36, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tent bone stripes
    ctx.fillStyle = '#be123c';
    ctx.beginPath();
    ctx.moveTo(-16, 18);
    ctx.lineTo(0, -38);
    ctx.lineTo(16, 18);
    ctx.closePath();
    ctx.fill();

    // Dark tent doorway
    ctx.fillStyle = '#1c0f0a';
    ctx.beginPath();
    ctx.moveTo(-11, 18);
    ctx.lineTo(0, -6);
    ctx.lineTo(11, 18);
    ctx.closePath();
    ctx.fill();

    // Glowing Campfire / War Brazier in front
    drawFlameBrazier(ctx, -26, 18, time, 0.72);

    // Tall Crimson Horde War Standard
    ctx.strokeStyle = '#3b200e';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(28, 16);
    ctx.lineTo(28, -56);
    ctx.stroke();

    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(28, -54);
    ctx.quadraticCurveTo(44, -52 + wave, 58, -46 + wave);
    ctx.lineTo(52, -38 + wave * 0.7);
    ctx.lineTo(58, -32 + wave);
    ctx.lineTo(28, -33);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Skull emblem on horde flag
    ctx.fillStyle = '#fef2f2';
    ctx.beginPath();
    ctx.arc(41, -43 + wave * 0.4, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Capture Progress Bar when actively capturing
  if (!camp.captured && camp.captureProgress > 0) {
    drawUnitBar(ctx, 0, -76, 68, 9, camp.captureProgress / 100, '#38bdf8', true);
  }

  // Camp Nameplate
  ctx.font = '800 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#120b07';
  const label = camp.captured ? `✓ ${camp.name}` : camp.name;
  ctx.strokeText(label, 0, 40);
  ctx.fillStyle = camp.captured ? '#7dd3fc' : '#fecaca';
  ctx.fillText(label, 0, 40);

  ctx.restore();
}

// =========================================================================
// VILLAGER CAGES & TREASURE CHESTS
// =========================================================================

function drawVillagerCage(
  ctx: CanvasRenderingContext2D,
  cage: VillagerCage,
  time: number
): void {
  ctx.save();
  ctx.translate(cage.x, cage.y);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 18, 28, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  const bounce = cage.rescued ? Math.abs(Math.sin(time * 9)) * 7 : Math.sin(time * 3.5) * 1.5;

  // Expressive Villager Character
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.fillStyle = '#16a34a';
  ctx.beginPath();
  ctx.roundRect(-9, -4 - bounce, 18, 19, 5);
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.fillStyle = '#fde0b8';
  ctx.beginPath();
  ctx.arc(0, -11 - bounce, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair cap
  ctx.fillStyle = '#92400e';
  ctx.beginPath();
  ctx.arc(0, -13 - bounce, 7.2, Math.PI, Math.PI * 2);
  ctx.fill();

  // Eyes
  ctx.fillStyle = INK;
  ctx.fillRect(-3.5, -12 - bounce, 2, 2.2);
  ctx.fillRect(1.5, -12 - bounce, 2, 2.2);

  if (!cage.rescued) {
    // Iron-barred wooden prison cage
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.strokeRect(-22, -26, 44, 42);
    for (let bx = -13; bx <= 13; bx += 8.6) {
      ctx.beginPath();
      ctx.moveTo(bx, -26);
      ctx.lineTo(bx, 16);
      ctx.stroke();
    }
    // Roof beam
    ctx.fillStyle = '#6b3b19';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-26, -32, 52, 8, 3);
    ctx.fill();
    ctx.stroke();

    // Animated golden exclamation / rescue beacon
    const pulse = 1 + Math.sin(time * 6) * 0.12;
    ctx.save();
    ctx.translate(0, -47);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, 1);
    ctx.restore();

    if (cage.rescueProgress > 0) {
      drawUnitBar(ctx, 0, -64, 48, 7, cage.rescueProgress / 100, '#4ade80', true);
    }
  } else if (cage.cheerTimer > 0) {
    ctx.font = '900 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = INK;
    ctx.strokeText('¡Gracias!', 0, -34);
    ctx.fillStyle = '#86efac';
    ctx.fillText('¡Gracias!', 0, -34);
  }

  ctx.restore();
}

function drawTreasureChest(
  ctx: CanvasRenderingContext2D,
  chest: TreasureChest,
  time: number
): void {
  ctx.save();
  ctx.translate(chest.x, chest.y);

  // Shimmering Golden Aura if Unopened
  if (!chest.opened) {
    const r = 24 + Math.sin(time * 5) * 4;
    ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 20, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;

  // Lower Chest Box
  ctx.fillStyle = '#8a4c1d';
  ctx.beginPath();
  ctx.roundRect(-17, -4, 34, 17, 4);
  ctx.fill();
  ctx.stroke();

  // Lid (open or closed)
  if (chest.opened) {
    ctx.fillStyle = '#5c3111';
    ctx.beginPath();
    ctx.roundRect(-18, -20, 36, 12, 4);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#a85f26';
    ctx.beginPath();
    ctx.roundRect(-18, -14, 36, 12, 5);
    ctx.fill();
    ctx.stroke();
  }

  // Gold Straps & Ornate Clasp
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(-12, -13, 4.5, 25);
  ctx.fillRect(7.5, -13, 4.5, 25);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-4.5, -6, 9, 9, 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

// =========================================================================
// STORYBOOK SCENERY PROPS (Layered 3-Tone Cel-Shaded Trees, Rocks, Cottages)
// =========================================================================

function drawSceneryProp(
  ctx: CanvasRenderingContext2D,
  prop: SceneryProp,
  pal: MissionRuntimeState['region']['palette'],
  time: number
): void {
  ctx.save();
  ctx.translate(prop.x, prop.y);
  ctx.scale(prop.scale, prop.scale);

  if (prop.kind === 'tree') {
    const sway = Math.sin(time * 2.1 + prop.seed) * 2.2;

    // Ground canopy shadow
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.beginPath();
    ctx.ellipse(4, 5, 28, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Gnarled root-flared oak trunk
    ctx.fillStyle = pal.treeTrunk;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-10, 6);
    ctx.quadraticCurveTo(-7, -8, -6, -24);
    ctx.lineTo(6, -24);
    ctx.quadraticCurveTo(7, -8, 10, 6);
    ctx.quadraticCurveTo(0, 3, -10, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bark highlight streak
    ctx.strokeStyle = 'rgba(255,215,170,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-2, -20);
    ctx.lineTo(-3, 1);
    ctx.stroke();

    // Multi-Cluster Storybook Foliage Canopy (deep shadow -> mid -> sunlit yellow-green puffs!)
    const puffs = [
      { x: -17, y: -28, r: 17 },
      { x: 17, y: -28, r: 17 },
      { x: -12, y: -44, r: 16 },
      { x: 12, y: -44, r: 16 },
      { x: 0, y: -50, r: 19 },
      { x: 0, y: -33, r: 19 },
    ];

    // Pass 1: Thick comic ink silhouette behind all puffs
    ctx.fillStyle = INK;
    for (const pf of puffs) {
      ctx.beginPath();
      ctx.arc(pf.x + sway, pf.y, pf.r + 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pass 2: Deep shaded canopy base
    ctx.fillStyle = pal.grassDark;
    for (const pf of puffs) {
      ctx.beginPath();
      ctx.arc(pf.x + sway, pf.y + 1, pf.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pass 3: Vivid emerald midtone body
    ctx.fillStyle = pal.treePrimary;
    for (const pf of puffs) {
      ctx.beginPath();
      ctx.arc(pf.x + sway - 1, pf.y - 2.5, pf.r * 0.88, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pass 4: Bright sunlit yellow-green top crown highlights
    ctx.fillStyle = pal.treeHighlight;
    const sunlit = [
      { x: -11, y: -47, r: 10 },
      { x: 9, y: -47, r: 9.5 },
      { x: -1, y: -55, r: 12.5 },
      { x: -16, y: -34, r: 8.5 },
      { x: 15, y: -34, r: 8 },
    ];
    for (const sf of sunlit) {
      ctx.beginPath();
      ctx.arc(sf.x + sway, sf.y, sf.r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (prop.kind === 'pine') {
    const sway = Math.sin(time * 2 + prop.seed) * 1.8;
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.beginPath();
    ctx.ellipse(2, 4, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal.treeTrunk;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.fillRect(-5, -18, 10, 22);
    ctx.strokeRect(-5, -18, 10, 22);

    const tiers = [
      { y: -12, w: 26, h: 24 },
      { y: -28, w: 21, h: 22 },
      { y: -44, w: 15, h: 20 },
    ];
    for (const tr of tiers) {
      ctx.fillStyle = pal.treePrimary;
      ctx.beginPath();
      ctx.moveTo(sway, tr.y - tr.h);
      ctx.lineTo(-tr.w + sway * 0.4, tr.y);
      ctx.quadraticCurveTo(sway * 0.4, tr.y + 5, tr.w + sway * 0.4, tr.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sunlit left facet
      ctx.fillStyle = pal.treeHighlight;
      ctx.beginPath();
      ctx.moveTo(sway, tr.y - tr.h + 2);
      ctx.lineTo(-tr.w * 0.72 + sway * 0.4, tr.y - 2);
      ctx.lineTo(-2 + sway * 0.4, tr.y - 1);
      ctx.closePath();
      ctx.fill();
    }
  } else if (prop.kind === 'rock') {
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.beginPath();
    ctx.ellipse(3, 5, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Faceted comic boulder
    ctx.fillStyle = pal.rockBase;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-20, 4);
    ctx.lineTo(-15, -14);
    ctx.lineTo(1, -21);
    ctx.lineTo(17, -12);
    ctx.lineTo(20, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bright sunlit upper-left rock plane
    ctx.fillStyle = pal.rockHighlight;
    ctx.beginPath();
    ctx.moveTo(-13, -12);
    ctx.lineTo(1, -19);
    ctx.lineTo(7, -8);
    ctx.lineTo(-8, -3);
    ctx.closePath();
    ctx.fill();

    // Little grass/moss tuft at rock base
    ctx.fillStyle = pal.grassLight;
    ctx.beginPath();
    ctx.arc(-15, 3, 5, 0, Math.PI * 2);
    ctx.arc(14, 4, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.kind === 'bush') {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(1, 3, 15, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal.treePrimary;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(-8, -2, 8.5, 0, Math.PI * 2);
    ctx.arc(8, -2, 8.5, 0, Math.PI * 2);
    ctx.arc(0, -7, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.treeHighlight;
    ctx.beginPath();
    ctx.arc(-3, -9, 5.5, 0, Math.PI * 2);
    ctx.arc(6, -5, 4, 0, Math.PI * 2);
    ctx.fill();

    // Little berries/blossoms
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(-5, -3, 1.8, 0, Math.PI * 2);
    ctx.arc(4, -7, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.kind === 'house') {
    // Storybook Medieval Village Cottage
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(4, 10, 34, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;

    // Cream plaster walls + dark oak timber beams
    ctx.fillStyle = '#f5e6c8';
    ctx.beginPath();
    ctx.roundRect(-24, -18, 48, 28, 3);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#6b3b19';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-24, -4);
    ctx.lineTo(24, -4);
    ctx.moveTo(-12, -18);
    ctx.lineTo(-12, 10);
    ctx.moveTo(12, -18);
    ctx.lineTo(12, 10);
    ctx.stroke();

    // Chimney
    ctx.fillStyle = '#9ca3af';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.fillRect(10, -40, 9, 16);
    ctx.strokeRect(10, -40, 9, 16);

    // Pitched Terracotta Tile Roof
    ctx.fillStyle = '#c2410c';
    ctx.beginPath();
    ctx.moveTo(-31, -16);
    ctx.lineTo(0, -42);
    ctx.lineTo(31, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sunlit roof highlight slope
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.moveTo(-26, -18);
    ctx.lineTo(0, -39);
    ctx.lineTo(0, -18);
    ctx.closePath();
    ctx.fill();

    // Warm Glowing Window & Oak Door
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-5, -4, 10, 14, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-19, -13, 8, 8);
    ctx.strokeRect(-19, -13, 8, 8);
    ctx.fillRect(11, -13, 8, 8);
    ctx.strokeRect(11, -13, 8, 8);
  } else if (prop.kind === 'crystal') {
    const glow = 0.55 + Math.sin(time * 4 + prop.seed) * 0.25;
    ctx.fillStyle = `rgba(192, 132, 252, ${glow * 0.45})`;
    ctx.beginPath();
    ctx.arc(0, -14, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#a855f7';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(12, -12);
    ctx.lineTo(7, 4);
    ctx.lineTo(-7, 4);
    ctx.lineTo(-12, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f0abfc';
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(-8, -12);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
  } else if (prop.kind === 'cactus') {
    ctx.fillStyle = '#15803d';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-6, -28, 12, 32, 6);
    ctx.roundRect(-16, -20, 10, 7, 3);
    ctx.roundRect(6, -16, 10, 7, 3);
    ctx.fill();
    ctx.stroke();
  } else {
    // Wildflower cluster
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
    ctx.arc(5, -3, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

// =========================================================================
// LOOT DROPS
// =========================================================================

function drawLootDrop(
  ctx: CanvasRenderingContext2D,
  loot: LootDrop,
  time: number
): void {
  const bob = Math.sin(time * 6 + loot.bobPhase) * 3.5;
  ctx.save();
  ctx.translate(loot.x, loot.y + bob);

  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 9 - bob, 8, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;

  if (loot.kind === 'gold') {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(-2, -2, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (loot.kind === 'potion_hp') {
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, 1, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-3, -9, 6, 4);
    ctx.strokeRect(-3, -9, 6, 4);
  } else if (loot.kind === 'potion_mana') {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, 1, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-3, -9, 6, 4);
    ctx.strokeRect(-3, -9, 6, 4);
  } else {
    // Glowing Epic Equipment Drop
    ctx.fillStyle = '#c084fc';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(9, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-9, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

// =========================================================================
// CRISP KINGDOM RUSH BORDERED UNIT HEALTH BAR
// =========================================================================

function drawUnitBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  pct: number,
  color: string,
  alwaysShow = false
): void {
  const clamped = Math.max(0, Math.min(1, pct));
  if (!alwaysShow && clamped >= 0.999) return;
  const bx = x - w * 0.5;
  ctx.fillStyle = '#18100c';
  ctx.fillRect(bx - 1.5, y - 1.5, w + 3, h + 3);
  ctx.fillStyle = '#3f1d1d';
  ctx.fillRect(bx, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(bx, y, w * clamped, h);
  // Crisp top highlight sheen
  ctx.fillStyle = 'rgba(255,255,255,0.32)';
  ctx.fillRect(bx, y, w * clamped, Math.max(1.5, h * 0.35));
}

// =========================================================================
// ANATOMICAL WARRIOR SKELETAL HELPERS (Eliminates oval/pill silhouettes)
// =========================================================================

function drawArticulatedLeg(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  strideX: number,
  liftY: number,
  thighLen: number,
  shinLen: number,
  thighW: number,
  shinW: number,
  thighColor: string,
  shinColor: string,
  bootColor: string,
  footFacing = 1
): void {
  const ankleX = hipX + strideX;
  const ankleY = hipY + thighLen + shinLen - liftY;
  const kneeX = hipX + strideX * 0.55 + footFacing * 2.8;
  const kneeY = hipY + thighLen - liftY * 0.55;

  // Thigh segment
  ctx.fillStyle = thighColor;
  ctx.beginPath();
  ctx.moveTo(hipX - thighW * 0.52, hipY);
  ctx.lineTo(hipX + thighW * 0.52, hipY);
  ctx.lineTo(kneeX + shinW * 0.55, kneeY);
  ctx.lineTo(kneeX - shinW * 0.55, kneeY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Shin / Greave segment
  ctx.fillStyle = shinColor;
  ctx.beginPath();
  ctx.moveTo(kneeX - shinW * 0.54, kneeY - 1);
  ctx.lineTo(kneeX + shinW * 0.54, kneeY - 1);
  ctx.lineTo(ankleX + shinW * 0.42, ankleY);
  ctx.lineTo(ankleX - shinW * 0.42, ankleY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Knee armor cap
  ctx.fillStyle = shinColor;
  ctx.beginPath();
  ctx.ellipse(kneeX + footFacing * 0.6, kneeY, shinW * 0.58, shinW * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Heeled Warrior Boot / Armored Foot pointing forward
  ctx.fillStyle = bootColor;
  ctx.beginPath();
  ctx.moveTo(ankleX - shinW * 0.45, ankleY - 1.5);
  ctx.lineTo(ankleX + shinW * 0.45, ankleY - 1.5);
  ctx.lineTo(ankleX + footFacing * (shinW * 1.55), ankleY + 2.2);
  ctx.lineTo(ankleX + footFacing * (shinW * 1.45), ankleY + 4.4);
  ctx.lineTo(ankleX - footFacing * (shinW * 0.65), ankleY + 4.4);
  ctx.lineTo(ankleX - footFacing * (shinW * 0.65), ankleY + 1.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawArticulatedArm(
  ctx: CanvasRenderingContext2D,
  shX: number,
  shY: number,
  elX: number,
  elY: number,
  handX: number,
  handY: number,
  upperW: number,
  foreW: number,
  sleeveColor: string,
  bracerColor: string,
  handColor: string,
  pauldronColor?: string
): void {
  const dx1 = elX - shX;
  const dy1 = elY - shY;
  const len1 = Math.max(1, Math.hypot(dx1, dy1));
  const nx1 = (-dy1 / len1) * upperW * 0.5;
  const ny1 = (dx1 / len1) * upperW * 0.5;

  const dx2 = handX - elX;
  const dy2 = handY - elY;
  const len2 = Math.max(1, Math.hypot(dx2, dy2));
  const nx2 = (-dy2 / len2) * foreW * 0.5;
  const ny2 = (dx2 / len2) * foreW * 0.5;

  // Upper arm
  ctx.fillStyle = sleeveColor;
  ctx.beginPath();
  ctx.moveTo(shX - nx1, shY - ny1);
  ctx.lineTo(shX + nx1, shY + ny1);
  ctx.lineTo(elX + nx1 * 0.85, elY + ny1 * 0.85);
  ctx.lineTo(elX - nx1 * 0.85, elY - ny1 * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Forearm / Bracer
  ctx.fillStyle = bracerColor;
  ctx.beginPath();
  ctx.moveTo(elX - nx2, elY - ny2);
  ctx.lineTo(elX + nx2, elY + ny2);
  ctx.lineTo(handX + nx2 * 0.82, handY + ny2 * 0.82);
  ctx.lineTo(handX - nx2 * 0.82, handY - ny2 * 0.82);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Clenched Gauntlet / Hand
  ctx.fillStyle = handColor;
  ctx.beginPath();
  ctx.arc(handX, handY, foreW * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Optional Sculpted Shoulder Pauldron
  if (pauldronColor) {
    ctx.fillStyle = pauldronColor;
    ctx.beginPath();
    ctx.ellipse(shX, shY - 0.5, upperW * 1.12, upperW * 0.88, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(shX - upperW * 0.25, shY - upperW * 0.35, upperW * 0.55, upperW * 0.26, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHeroicTorso(
  ctx: CanvasRenderingContext2D,
  shoulderW: number,
  waistW: number,
  hipW: number,
  topY: number,
  waistY: number,
  hipY: number,
  chestColor: string,
  highlightColor: string,
  skirtColor: string,
  beltColor: string,
  buckleColor: string
): void {
  // Flared hip tassets / split tunic skirt over thighs
  ctx.fillStyle = skirtColor;
  ctx.beginPath();
  ctx.moveTo(-waistW, waistY);
  ctx.lineTo(waistW, waistY);
  ctx.lineTo(hipW, hipY);
  ctx.lineTo(1.5, hipY - 1.5);
  ctx.lineTo(0, waistY + 3);
  ctx.lineTo(-1.5, hipY - 1.5);
  ctx.lineTo(-hipW, hipY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // V-tapered broad-shouldered athletic chest
  ctx.fillStyle = chestColor;
  ctx.beginPath();
  ctx.moveTo(-shoulderW, topY + 2.5);
  ctx.quadraticCurveTo(0, topY - 2, shoulderW, topY + 2.5);
  ctx.lineTo(waistW, waistY);
  ctx.lineTo(-waistW, waistY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Chest cel-shaded upper highlight plane
  ctx.fillStyle = highlightColor;
  ctx.beginPath();
  ctx.moveTo(-shoulderW * 0.72, topY + 3.5);
  ctx.lineTo(shoulderW * 0.72, topY + 3.5);
  ctx.lineTo(waistW * 0.65, (topY + waistY) * 0.55);
  ctx.lineTo(-waistW * 0.65, (topY + waistY) * 0.55);
  ctx.closePath();
  ctx.fill();

  // Cinched War Belt & Buckle
  ctx.fillStyle = beltColor;
  ctx.beginPath();
  ctx.moveTo(-waistW - 0.8, waistY - 2.2);
  ctx.lineTo(waistW + 0.8, waistY - 2.2);
  ctx.lineTo(waistW + 1.2, waistY + 1.8);
  ctx.lineTo(-waistW - 1.2, waistY + 1.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = buckleColor;
  ctx.fillRect(-2.4, waistY - 2, 4.8, 3.8);
  ctx.strokeRect(-2.4, waistY - 2, 4.8, 3.8);
}

function drawSculptedHead(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  hw: number,
  hh: number,
  skinColor: string,
  neckColor: string
): void {
  // Muscular Neck / Gorget
  ctx.fillStyle = neckColor;
  ctx.fillRect(cx - hw * 0.36, cy + hh * 0.45, hw * 0.72, hh * 0.65);
  ctx.strokeRect(cx - hw * 0.36, cy + hh * 0.45, hw * 0.72, hh * 0.65);

  // Angular Jawed Cranium (chin & cheekbone silhouette, not a circle!)
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.moveTo(cx - hw * 0.9, cy - hh * 0.15);
  ctx.quadraticCurveTo(cx - hw * 0.85, cy - hh, cx, cy - hh);
  ctx.quadraticCurveTo(cx + hw * 0.95, cy - hh, cx + hw * 0.95, cy - hh * 0.05);
  ctx.lineTo(cx + hw * 0.82, cy + hh * 0.48);
  ctx.lineTo(cx + hw * 0.2, cy + hh * 0.88); // Strong chin
  ctx.lineTo(cx - hw * 0.55, cy + hh * 0.65); // Jawline back
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

// =========================================================================
// BOLD-INKED HERO SPRITE (6 PLAYABLE ANATOMICAL CLASSES)
// =========================================================================

function drawHeroSprite(
  ctx: CanvasRenderingContext2D,
  hero: HeroEntity,
  time: number
): void {
  const dir = hero.facingX >= 0 ? 1 : -1;
  const moving = Math.hypot(hero.vx, hero.vy) > 12;
  const step = moving ? Math.sin(hero.walkCycle * 11) : 0;
  const bob = moving ? Math.abs(step) * 2.4 : Math.sin(time * 3.4) * 0.9;
  const swing = hero.attackAnim > 0 ? Math.sin((hero.attackAnim / 0.28) * Math.PI) : 0;
  const flash = hero.hitFlash > 0;
  const S = 1.18;

  ctx.save();
  ctx.translate(hero.x, hero.y);

  // Luminous Lime-Green Hero Selection Ring
  ctx.fillStyle = 'rgba(74, 222, 128, 0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 24, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = hero.frenzyTimer > 0 ? '#f43f5e' : '#4ade80';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 14, 23, 9.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = hero.frenzyTimer > 0 ? '#fda4af' : '#d9f99d';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(0, 14, 20.8, 8.3, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Protective Shield / Divine Aura
  if (hero.shieldTimer > 0 || hero.invulnTimer > 0) {
    ctx.strokeStyle = hero.invulnTimer > 0 ? '#fef08a' : '#38bdf8';
    ctx.fillStyle =
      hero.invulnTimer > 0 ? 'rgba(254, 240, 138, 0.2)' : 'rgba(56, 189, 248, 0.2)';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, -14, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 16, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.scale(dir * S, S);
  ctx.translate(0, -bob);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const backStride = moving ? -step * 7.5 : -4.2;
  const frontStride = moving ? step * 7.5 : 4.5;
  const backLift = moving ? Math.max(0, -step) * 3.5 : 0;
  const frontLift = moving ? Math.max(0, step) * 3.5 : 0;

  // Flowing Dynamic Cape Behind Warrior
  const capeColors: Record<HeroEntity['classId'], string> = {
    knight: '#1d4ed8',
    archer: '#15803d',
    mage: '#5b21b6',
    paladin: '#b91c1c',
    assassin: '#9f1239',
    druid: '#047857',
  };
  const capeFlap = Math.sin(time * 6.5) * 2.2 + Math.abs(step) * 3.8;
  ctx.fillStyle = flash ? '#ffffff' : capeColors[hero.classId];
  ctx.beginPath();
  ctx.moveTo(-6, -21);
  ctx.quadraticCurveTo(-20 - capeFlap, -8, -19 - capeFlap * 0.6, 8);
  ctx.lineTo(-10, 5);
  ctx.lineTo(-12, 9);
  ctx.lineTo(-3, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Class Palettes for Legs & Torso
  if (hero.classId === 'knight') {
    drawArticulatedLeg(ctx, -3.5, -5, backStride, backLift, 6.8, 6.8, 4.4, 3.8, '#1e3a8a', '#94a3b8', '#475569');
    drawArticulatedLeg(ctx, 3.2, -5, frontStride, frontLift, 6.8, 6.8, 4.5, 3.9, '#1d4ed8', '#cbd5e1', '#64748b');

    // Back Arm Holding Royal Kite Shield
    drawArticulatedArm(ctx, -8.5, -20, -13.5, -14, -12, -8, 4.2, 3.6, '#1d4ed8', '#cbd5e1', '#94a3b8', '#e2e8f0');
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.moveTo(-18, -17);
    ctx.lineTo(-7, -17);
    ctx.lineTo(-7, -3);
    ctx.lineTo(-12.5, 3);
    ctx.lineTo(-18, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-13.6, -14, 2.2, 11);
    ctx.fillRect(-16, -10.5, 7, 2.2);

    drawHeroicTorso(
      ctx,
      10,
      6.8,
      9,
      -23,
      -8,
      -2,
      flash ? '#ffffff' : '#cbd5e1',
      '#f8fafc',
      '#1d4ed8',
      '#451a03',
      '#fde047'
    );
    // Gold breastplate trim cross
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-1.4, -20, 2.8, 9.5);
    ctx.fillRect(-5, -17, 10, 2.4);

    drawSculptedHead(ctx, 0.5, -29.5, 7.2, 7.2, '#f8c89c', '#94a3b8');
    // Determined Beard & Fierce Eye
    ctx.fillStyle = '#6b3410';
    ctx.beginPath();
    ctx.moveTo(-4, -26.5);
    ctx.lineTo(6.5, -26.5);
    ctx.lineTo(2.5, -21.8);
    ctx.lineTo(-3.5, -23.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.fillRect(3.2, -30.5, 2.4, 2);

    // Crown-Rimmed Knight Steel Helmet with Nasal/Cheek Guards
    ctx.fillStyle = flash ? '#ffffff' : '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(-7.5, -29);
    ctx.quadraticCurveTo(-7.5, -39, 0.5, -39.5);
    ctx.quadraticCurveTo(8, -39, 8.2, -31);
    ctx.lineTo(1.5, -31);
    ctx.lineTo(-3.5, -26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(-7, -32);
    ctx.lineTo(-4.5, -37.5);
    ctx.lineTo(-1, -34);
    ctx.lineTo(1.5, -39);
    ctx.lineTo(4.5, -34);
    ctx.lineTo(7.5, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Front Weapon Arm + Glowing Cyan-Edged Enchanted Broadsword
    const shX = 8.5;
    const shY = -20;
    const handX = 11.5 + swing * 4;
    const handY = -10.5 - swing * 4.5;
    drawArticulatedArm(ctx, shX, shY, 11.5, -14.5, handX, handY, 4.4, 3.8, '#2563eb', '#e2e8f0', '#cbd5e1', '#f59e0b');
    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(-0.42 + swing * 1.9);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, -16, 6, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.moveTo(-2.5, 0);
    ctx.lineTo(-3, -24);
    ctx.lineTo(0, -30);
    ctx.lineTo(3, -24);
    ctx.lineTo(2.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-0.8, -25, 1.6, 21);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-5.8, -2.5, 11.6, 4);
    ctx.strokeRect(-5.8, -2.5, 11.6, 4);
    ctx.restore();
  } else if (hero.classId === 'archer') {
    drawArticulatedLeg(ctx, -3.2, -5, backStride, backLift, 7, 7, 4, 3.4, '#365314', '#5c2d16', '#3b1d0a');
    drawArticulatedLeg(ctx, 3.2, -5, frontStride, frontLift, 7, 7, 4.1, 3.5, '#3f6212', '#78350f', '#451a03');

    // Back Quiver with Feathered Arrows
    ctx.save();
    ctx.translate(-8, -19);
    ctx.rotate(-0.35);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-2.8, -9, 5.6, 14);
    ctx.strokeRect(-2.8, -9, 5.6, 14);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-2.2, -13, 2, 4);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(0.6, -12, 2, 3.5);
    ctx.restore();

    drawHeroicTorso(
      ctx,
      8.8,
      5.8,
      8.2,
      -22,
      -8,
      -1.5,
      flash ? '#ffffff' : '#16a34a',
      '#4ade80',
      '#15803d',
      '#78350f',
      '#fbbf24'
    );
    // Leather chest strap
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-6, -21);
    ctx.lineTo(5, -9);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;

    drawSculptedHead(ctx, 0.5, -29, 6.8, 7, '#fde0b8', '#15803d');
    ctx.fillStyle = INK;
    ctx.fillRect(3.4, -30, 2.2, 2);
    // Peaked Emerald Ranger Hood
    ctx.fillStyle = flash ? '#ffffff' : '#15803d';
    ctx.beginPath();
    ctx.moveTo(-8.5, -26);
    ctx.quadraticCurveTo(-9, -38, 0.5, -38.5);
    ctx.quadraticCurveTo(9, -36, 7.8, -30);
    ctx.quadraticCurveTo(1, -33, -4.5, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Extended Bow Arm + Recurve Bow + Drawing Arm
    drawArticulatedArm(ctx, 7, -19, 11, -16, 15, -15, 3.6, 3.2, '#16a34a', '#78350f', '#fde0b8', '#15803d');
    drawArticulatedArm(ctx, -6, -19, -2, -14, 7 - swing * 4, -15, 3.4, 3, '#15803d', '#78350f', '#fde0b8');
    ctx.save();
    ctx.translate(15, -15);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 12.5, -Math.PI * 0.48, Math.PI * 0.48);
    ctx.stroke();
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(1, -12);
    ctx.lineTo(-8 - swing * 4, 0);
    ctx.lineTo(1, 12);
    ctx.stroke();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-7 - swing * 3, 0);
    ctx.lineTo(13, 0);
    ctx.stroke();
    ctx.restore();
  } else if (hero.classId === 'mage') {
    drawArticulatedLeg(ctx, -3.2, -5, backStride * 0.7, backLift, 6.8, 6.8, 3.8, 3.4, '#3b0764', '#4c1d95', '#1e1b4b');
    drawArticulatedLeg(ctx, 3.2, -5, frontStride * 0.7, frontLift, 6.8, 6.8, 3.8, 3.4, '#4c1d95', '#5b21b6', '#312e81');

    // Back Casting Arm with Arcane Spark
    drawArticulatedArm(ctx, -8, -19, -12, -14, -14, -18, 3.8, 3.4, '#6d28d9', '#7c3aed', '#f8c89c', '#581c87');
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(-14, -20, 3.5, 0, Math.PI * 2);
    ctx.fill();

    drawHeroicTorso(
      ctx,
      9.4,
      6.4,
      10,
      -23,
      -8,
      2,
      flash ? '#ffffff' : '#6d28d9',
      '#a855f7',
      '#581c87',
      '#d97706',
      '#38bdf8'
    );
    drawSculptedHead(ctx, 0.5, -29.5, 6.8, 7, '#fbd1a2', '#581c87');
    // Long Flowing Silver Beard
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(-4, -26);
    ctx.lineTo(6.5, -26);
    ctx.lineTo(1.5, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(3.2, -30.5, 2.3, 1.9);

    // Wide-Brimmed Pointed Wizard Hat
    ctx.fillStyle = '#4c1d95';
    ctx.beginPath();
    ctx.ellipse(0.5, -34.5, 14.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = flash ? '#ffffff' : '#6d28d9';
    ctx.beginPath();
    ctx.moveTo(-9.5, -35.5);
    ctx.lineTo(-1, -53);
    ctx.lineTo(9.5, -35.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-8, -36);
    ctx.lineTo(8, -36);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;

    // Staff Arm + Glowing Crystal Staff
    const hX = 12 + swing * 3;
    const hY = -12 - swing * 2;
    drawArticulatedArm(ctx, 8, -20, 11, -15, hX, hY, 3.8, 3.4, '#6d28d9', '#7c3aed', '#fbd1a2', '#581c87');
    ctx.save();
    ctx.translate(hX, hY);
    ctx.rotate(0.1 + swing * 0.55);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, 16);
    ctx.lineTo(0, -22);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.lineTo(5.5, -24);
    ctx.lineTo(0, -17);
    ctx.lineTo(-5.5, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (hero.classId === 'paladin') {
    drawArticulatedLeg(ctx, -3.6, -5, backStride, backLift, 7, 7, 4.5, 4, '#92400e', '#f59e0b', '#78350f');
    drawArticulatedLeg(ctx, 3.4, -5, frontStride, frontLift, 7, 7, 4.6, 4.1, '#b45309', '#fbbf24', '#92400e');

    // Back Arm + Sun Tower Shield
    drawArticulatedArm(ctx, -9, -20, -13.5, -14, -12, -8, 4.4, 3.8, '#f59e0b', '#fde047', '#fef08a', '#fbbf24');
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-18, -17);
    ctx.lineTo(-6.5, -17);
    ctx.lineTo(-6.5, -2);
    ctx.lineTo(-12, 4);
    ctx.lineTo(-18, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(-12.2, -9, 3.2, 0, Math.PI * 2);
    ctx.fill();

    drawHeroicTorso(
      ctx,
      10.4,
      7,
      9.4,
      -23,
      -8,
      -1.5,
      flash ? '#ffffff' : '#f59e0b',
      '#fef08a',
      '#f8fafc',
      '#78350f',
      '#fde047'
    );
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-1.5, -20, 3, 10);
    ctx.fillRect(-4.5, -17, 9, 2.5);

    drawSculptedHead(ctx, 0.5, -29.5, 7.2, 7.2, '#f7c89c', '#f59e0b');
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.moveTo(-4, -26.5);
    ctx.lineTo(6.5, -26.5);
    ctx.lineTo(2, -21.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.fillRect(3.2, -30.5, 2.3, 2);

    // Winged Golden Paladin Crown-Helm
    ctx.fillStyle = flash ? '#ffffff' : '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(-7.5, -30);
    ctx.quadraticCurveTo(-7.5, -39, 0.5, -39.5);
    ctx.quadraticCurveTo(8, -39, 8.2, -31);
    ctx.lineTo(1, -31.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.moveTo(-6, -34);
    ctx.lineTo(-14, -44);
    ctx.lineTo(-2, -37);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Front Arm + Radiant Warhammer
    const hX = 11.5 + swing * 4;
    const hY = -11 - swing * 4;
    drawArticulatedArm(ctx, 9, -20, 12, -14, hX, hY, 4.5, 3.8, '#f59e0b', '#fef08a', '#fbbf24', '#fde047');
    ctx.save();
    ctx.translate(hX, hY);
    ctx.rotate(-0.45 + swing * 1.9);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-1.8, -22, 3.6, 24);
    ctx.strokeRect(-1.8, -22, 3.6, 24);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(-8, -29);
    ctx.lineTo(8, -29);
    ctx.lineTo(7, -19);
    ctx.lineTo(-7, -19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (hero.classId === 'assassin') {
    // KAEL SOMBRA: Agile crouched assassin anatomy (NO black oval!)
    drawArticulatedLeg(ctx, -3.5, -4, backStride * 1.1, backLift, 7.2, 6.8, 4.1, 3.3, '#0f172a', '#1e293b', '#09090b');
    drawArticulatedLeg(ctx, 3.8, -4, frontStride * 1.1, frontLift, 7.2, 6.8, 4.2, 3.4, '#1e293b', '#334155', '#18181b');

    // Back Arm Gripping Reversed Shadow Dagger
    drawArticulatedArm(ctx, -7.5, -19, -12, -14, -14, -9, 3.8, 3.2, '#1e293b', '#be123c', '#334155', '#334155');
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-14, -9);
    ctx.lineTo(-22, -2);
    ctx.lineTo(-16, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Twin Flowing Crimson Assassin Scarf Tails
    ctx.fillStyle = '#be123c';
    ctx.beginPath();
    ctx.moveTo(-4, -22);
    ctx.quadraticCurveTo(-18 - capeFlap, -25, -24 - capeFlap, -16);
    ctx.lineTo(-16 - capeFlap * 0.5, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tapered Athletic Dark Assassin Jerkin + Crimson Waist Sash
    drawHeroicTorso(
      ctx,
      9,
      5.8,
      8.2,
      -22,
      -7.5,
      -1,
      flash ? '#ffffff' : '#1e293b',
      '#475569',
      '#0f172a',
      '#be123c',
      '#e2e8f0'
    );
    // Crossed leather harness straps
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6, -20);
    ctx.lineTo(5, -9);
    ctx.moveTo(6, -20);
    ctx.lineTo(-5, -9);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;

    // Sculpted Jawed Head + Shadow Hood + Crimson Ninja Face-Mask
    drawSculptedHead(ctx, 0.8, -28.5, 6.8, 7, '#f3c6a0', '#0f172a');
    ctx.fillStyle = '#be123c';
    ctx.beginPath();
    ctx.moveTo(-5.5, -28.5);
    ctx.lineTo(7, -28.5);
    ctx.lineTo(5.5, -24.5);
    ctx.lineTo(1.5, -22.2);
    ctx.lineTo(-4.5, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Glowing Rose-Crimson Assassin Eye
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(2.8, -30.5, 3, 2);

    // Pointed Assassin Hood
    ctx.fillStyle = flash ? '#ffffff' : '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-8, -26);
    ctx.quadraticCurveTo(-8.5, -38, 1, -38.5);
    ctx.quadraticCurveTo(8.5, -37, 7.5, -31.5);
    ctx.lineTo(-2, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Front Strike Arm + Curved Assassin Dagger
    const hX = 11 + swing * 5;
    const hY = -11 - swing * 3;
    drawArticulatedArm(ctx, 8, -19, 10.5, -14, hX, hY, 3.8, 3.2, '#1e293b', '#be123c', '#334155', '#334155');
    ctx.save();
    ctx.translate(hX, hY);
    ctx.rotate(-0.2 + swing * 2.1);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(10, -4, 17, -9);
    ctx.quadraticCurveTo(10, 1, 2, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#be123c';
    ctx.fillRect(-1.5, -3, 3, 6);
    ctx.restore();
  } else {
    // DRUID
    drawArticulatedLeg(ctx, -3.4, -5, backStride, backLift, 7, 7, 4.2, 3.6, '#064e3b', '#78350f', '#451a03');
    drawArticulatedLeg(ctx, 3.4, -5, frontStride, frontLift, 7, 7, 4.3, 3.7, '#047857', '#92400e', '#5c2d16');

    drawArticulatedArm(ctx, -8, -19, -12, -14, -13, -17, 3.8, 3.4, '#065f46', '#78350f', '#f5c69d', '#16a34a');
    drawHeroicTorso(
      ctx,
      9.4,
      6.4,
      9,
      -22.5,
      -8,
      0.5,
      flash ? '#ffffff' : '#065f46',
      '#10b981',
      '#047857',
      '#78350f',
      '#4ade80'
    );
    drawSculptedHead(ctx, 0.5, -29.5, 7, 7, '#f5c69d', '#065f46');
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath();
    ctx.moveTo(-4, -26.5);
    ctx.lineTo(6.5, -26.5);
    ctx.lineTo(1.5, -18.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#34d399';
    ctx.fillRect(3.2, -30.5, 2.3, 2);

    // Stag Antlers & Leaf Crown
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-4, -35);
    ctx.lineTo(-12, -45);
    ctx.moveTo(-8, -40);
    ctx.lineTo(-14, -40);
    ctx.moveTo(4, -35);
    ctx.lineTo(12, -45);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.ellipse(0.5, -35, 9, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const hX = 11.5 + swing * 3;
    const hY = -11 - swing * 2;
    drawArticulatedArm(ctx, 8, -19.5, 11, -14.5, hX, hY, 3.8, 3.4, '#065f46', '#78350f', '#f5c69d', '#16a34a');
    ctx.save();
    ctx.translate(hX, hY);
    ctx.rotate(0.1 + swing * 0.55);
    ctx.strokeStyle = '#6b3b19';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(0, 15);
    ctx.lineTo(0, -23);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(0, -26, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  // Crisp Green Hero HP Bar overhead
  drawUnitBar(ctx, 0, -64, 44, 6, hero.hp / hero.maxHp, '#22c55e', true);

  ctx.restore();
}

// =========================================================================
// ALLIED SQUAD UNITS & SUMMONS (Realistic Proportioned Minions — NO ovals!)
// =========================================================================

function drawAllySprite(
  ctx: CanvasRenderingContext2D,
  ally: AllyUnit,
  time: number
): void {
  const dir = ally.facingX >= 0 ? 1 : -1;
  const moving = Math.hypot(ally.vx, ally.vy) > 10;
  const step = moving ? Math.sin(ally.walkCycle * 11) : 0;
  const bob = moving ? Math.abs(step) * 2.1 : Math.sin(time * 4 + ally.x * 0.13) * 0.8;
  const swing = ally.attackAnim > 0 ? Math.sin((ally.attackAnim / 0.25) * Math.PI) : 0;
  const flash = ally.hitFlash > 0;
  const S = 1.12;

  ctx.save();
  ctx.translate(ally.x, ally.y);

  // Ground Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 12, ally.radius * 0.96, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (ally.shieldTimer > 0) {
    const pulse = 0.72 + Math.sin(time * 8) * 0.22;
    ctx.strokeStyle = `rgba(56, 189, 248, ${pulse})`;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -10, ally.radius + 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.save();
  ctx.scale(dir * S, S);
  ctx.translate(0, -bob);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.95;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const backStride = moving ? -step * 6.5 : -3.6;
  const frontStride = moving ? step * 6.5 : 3.8;
  const backLift = moving ? Math.max(0, -step) * 3 : 0;
  const frontLift = moving ? Math.max(0, step) * 3 : 0;

  if (ally.type === 'spirit_wolf') {
    const gallop = moving ? step * 6.5 : Math.sin(time * 5) * 1.4;
    ctx.fillStyle = 'rgba(52, 211, 153, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, -6, 21, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Multi-strand spectral wolf tail
    ctx.fillStyle = flash ? '#ffffff' : '#34d399';
    ctx.beginPath();
    ctx.moveTo(-12, -8);
    ctx.quadraticCurveTo(-24, -16 - gallop * 0.4, -27, -6);
    ctx.lineTo(-20, -4);
    ctx.lineTo(-24, 0);
    ctx.lineTo(-11, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 4 Jointed Running Wolf Legs (hind + forelimbs)
    ctx.fillStyle = flash ? '#ffffff' : '#059669';
    // Far legs
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.lineTo(-13 + gallop * 0.7, 3);
    ctx.lineTo(-9 + gallop * 0.9, 10);
    ctx.lineTo(-6 + gallop * 0.9, 10);
    ctx.lineTo(-8 + gallop * 0.7, 3);
    ctx.lineTo(-6, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(7, -4);
    ctx.lineTo(10 - gallop * 0.7, 3);
    ctx.lineTo(8 - gallop * 0.9, 10);
    ctx.lineTo(11 - gallop * 0.9, 10);
    ctx.lineTo(13 - gallop * 0.7, 3);
    ctx.lineTo(10, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tapered Muscular Wolf Chest + Narrow Waist + Haunches (NOT an oval!)
    ctx.fillStyle = flash ? '#ffffff' : '#6ee7b7';
    ctx.beginPath();
    ctx.moveTo(-13, -7); // haunch top
    ctx.quadraticCurveTo(-4, -9, 6, -12); // arched spine to shoulder
    ctx.lineTo(12, -7); // broad wolf chest
    ctx.lineTo(7, -1); // chest bottom
    ctx.quadraticCurveTo(-2, -3, -11, -1); // narrow tucked wolf belly!
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Near legs
    ctx.fillStyle = flash ? '#ffffff' : '#34d399';
    ctx.beginPath();
    ctx.moveTo(-11, -3);
    ctx.lineTo(-14 - gallop * 0.8, 4);
    ctx.lineTo(-10 - gallop, 10.5);
    ctx.lineTo(-6.5 - gallop, 10.5);
    ctx.lineTo(-9 - gallop * 0.8, 4);
    ctx.lineTo(-7, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(6, -3);
    ctx.lineTo(9 + gallop * 0.8, 4);
    ctx.lineTo(11 + gallop, 10.5);
    ctx.lineTo(14.5 + gallop, 10.5);
    ctx.lineTo(12 + gallop * 0.8, 4);
    ctx.lineTo(10, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Spiked Neck Ruff & Angular Wolf Head + Muzzle
    ctx.fillStyle = flash ? '#ffffff' : '#a7f3d0';
    ctx.beginPath();
    ctx.moveTo(5, -13);
    ctx.lineTo(9, -24); // sharp ear
    ctx.lineTo(13, -15);
    ctx.lineTo(23, -12); // snout top
    ctx.lineTo(22, -7.5); // jaw tip
    ctx.lineTo(13, -6.5);
    ctx.lineTo(7, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(14, -13, 2.8, 2);
  } else if (ally.type === 'treant_golem') {
    // Thick Gnarled Root Legs
    drawArticulatedLeg(ctx, -6, -6, backStride * 0.7, backLift, 7.5, 7.5, 6, 5.2, '#5c2d16', '#451a03', '#3b1d0a');
    drawArticulatedLeg(ctx, 6, -6, frontStride * 0.7, frontLift, 7.5, 7.5, 6, 5.2, '#78350f', '#5c2d16', '#451a03');

    drawArticulatedArm(ctx, -12, -22, -17, -13, -18, -3, 5.6, 5, '#5c2d16', '#451a03', '#22c55e', '#15803d');

    // Broad V-Tapered Wooden Bark Torso with Heart Rune
    drawHeroicTorso(ctx, 13, 8.5, 11, -26, -9, -2, flash ? '#ffffff' : '#7c3f1c', '#9a5828', '#5c2d16', '#15803d', '#4ade80');
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.moveTo(0, -21);
    ctx.lineTo(4.5, -15);
    ctx.lineTo(0, -9);
    ctx.lineTo(-4.5, -15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Angular Horned Bark Head & Leafy Oak Crown
    drawSculptedHead(ctx, 0, -32, 8.5, 7.5, '#7c3f1c', '#5c2d16');
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.arc(-8, -37, 7, 0, Math.PI * 2);
    ctx.arc(8, -37, 7, 0, Math.PI * 2);
    ctx.arc(0, -40, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-5, -33, 3, 2.4);
    ctx.fillRect(3, -33, 3, 2.4);

    // Crushing Bark Right Arm
    drawArticulatedArm(ctx, 12, -22, 16, -13 - swing * 4, 18 + swing * 4, -4 - swing * 12, 5.8, 5.4, '#854d1e', '#5c2d16', '#22c55e', '#16a34a');
  } else if (ally.type === 'royal_archer') {
    drawArticulatedLeg(ctx, -3, -4, backStride, backLift, 6, 6, 3.6, 3.1, '#365314', '#5c2d16', '#3b1d0a');
    drawArticulatedLeg(ctx, 3, -4, frontStride, frontLift, 6, 6, 3.7, 3.2, '#3f6212', '#78350f', '#451a03');

    // Back Quiver
    ctx.save();
    ctx.translate(-7.5, -17);
    ctx.rotate(-0.35);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-2.4, -8, 4.8, 12);
    ctx.strokeRect(-2.4, -8, 4.8, 12);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-2, -11.5, 1.8, 3.5);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(0.4, -10.5, 1.8, 3);
    ctx.restore();

    drawHeroicTorso(ctx, 8, 5.2, 7.2, -20, -7, -1, flash ? '#ffffff' : '#16a34a', '#4ade80', '#15803d', '#78350f', '#fbbf24');
    drawSculptedHead(ctx, 0.5, -26, 6.2, 6.2, '#fde0b8', '#15803d');
    ctx.fillStyle = INK;
    ctx.fillRect(3, -27, 2, 1.8);

    // Peaked Emerald Hood
    ctx.fillStyle = flash ? '#ffffff' : '#15803d';
    ctx.beginPath();
    ctx.moveTo(-7.5, -23.5);
    ctx.quadraticCurveTo(-8, -34, 0.5, -34.5);
    ctx.quadraticCurveTo(8, -32, 6.8, -27);
    ctx.quadraticCurveTo(1, -29, -4, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bow Arm & Draw Arm
    drawArticulatedArm(ctx, 6.5, -17.5, 10, -14.5, 13.5, -13.5, 3.3, 2.9, '#16a34a', '#78350f', '#fde0b8', '#15803d');
    drawArticulatedArm(ctx, -5.5, -17.5, -2, -13, 6.5 - swing * 3.5, -13.5, 3.1, 2.7, '#15803d', '#78350f', '#fde0b8');
    ctx.save();
    ctx.translate(13.5, -13.5);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 10.5, -Math.PI * 0.48, Math.PI * 0.48);
    ctx.stroke();
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(1, -10);
    ctx.lineTo(-6.5 - swing * 3.5, 0);
    ctx.lineTo(1, 10);
    ctx.stroke();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6 - swing * 3, 0);
    ctx.lineTo(12, 0);
    ctx.stroke();
    ctx.restore();
  } else if (ally.type === 'templar') {
    drawArticulatedLeg(ctx, -3.2, -4, backStride, backLift, 6.5, 6.5, 4.1, 3.5, '#92400e', '#f59e0b', '#78350f');
    drawArticulatedLeg(ctx, 3.2, -4, frontStride, frontLift, 6.5, 6.5, 4.2, 3.6, '#b45309', '#fbbf24', '#92400e');

    // Crimson Mantle
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.moveTo(-5.5, -19);
    ctx.quadraticCurveTo(-16, -8, -14, 6);
    ctx.lineTo(-3, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Off-arm + Tower Sun Shield
    drawArticulatedArm(ctx, -8, -18, -12, -13, -10.5, -8, 3.8, 3.3, '#f59e0b', '#fde047', '#fef08a', '#fbbf24');
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-16, -15);
    ctx.lineTo(-5.5, -15);
    ctx.lineTo(-5.5, -2);
    ctx.lineTo(-10.8, 3);
    ctx.lineTo(-16, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(-10.8, -8, 2.8, 0, Math.PI * 2);
    ctx.fill();

    drawHeroicTorso(ctx, 9.2, 6.2, 8.4, -21, -7, -1, flash ? '#ffffff' : '#f59e0b', '#fef08a', '#f8fafc', '#78350f', '#fde047');
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-1.2, -18.5, 2.4, 9);
    ctx.fillRect(-4, -15.5, 8, 2.2);

    // Sculpted Neck & Full Golden Crusader Helm + Crimson Plume
    drawSculptedHead(ctx, 0.4, -27, 6.6, 6.6, '#fbbf24', '#b45309');
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(-1, -33.5);
    ctx.quadraticCurveTo(-11, -42, -12, -30);
    ctx.quadraticCurveTo(-5, -29, 0, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-2, -27.5);
    ctx.lineTo(6.5, -27.5);
    ctx.moveTo(3, -32);
    ctx.lineTo(3, -22);
    ctx.stroke();

    // Weapon Arm + Golden Halberd
    const hX = 10 + swing * 3.5;
    const hY = -10 - swing * 3.5;
    drawArticulatedArm(ctx, 8, -18, 10.5, -13, hX, hY, 3.9, 3.4, '#f59e0b', '#fde047', '#fef08a', '#fbbf24');
    ctx.save();
    ctx.translate(hX, hY);
    ctx.rotate(-0.42 + swing * 1.85);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-1.5, -16, 3, 20);
    ctx.strokeRect(-1.5, -16, 3, 20);
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(-2, -14);
    ctx.lineTo(-4.2, -24);
    ctx.lineTo(0, -30);
    ctx.lineTo(4.2, -24);
    ctx.lineTo(2, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else {
    // ROYAL FOOTMAN: True mini-knight warrior silhouette (NO oval!)
    drawArticulatedLeg(ctx, -3, -4, backStride, backLift, 6.2, 6.2, 3.8, 3.3, '#1e3a8a', '#94a3b8', '#3b2416');
    drawArticulatedLeg(ctx, 3, -4, frontStride, frontLift, 6.2, 6.2, 3.9, 3.4, '#1d4ed8', '#cbd5e1', '#451a03');

    // Flowing Royal Blue Short Cape
    ctx.fillStyle = flash ? '#ffffff' : '#1d4ed8';
    ctx.beginPath();
    ctx.moveTo(-5, -19);
    ctx.quadraticCurveTo(-15 - Math.abs(step) * 2.5, -8, -13, 5);
    ctx.lineTo(-2.5, 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Off-Arm Holding Royal Blue & Gold Kite Shield
    drawArticulatedArm(ctx, -7.5, -17.5, -11.5, -12.5, -10, -7.5, 3.6, 3.1, '#2563eb', '#cbd5e1', '#94a3b8', '#e2e8f0');
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.moveTo(-15, -14.5);
    ctx.lineTo(-5, -14.5);
    ctx.lineTo(-5, -2.5);
    ctx.lineTo(-10, 2.5);
    ctx.lineTo(-15, -2.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-11, -11.5, 2, 9);
    ctx.fillRect(-13, -8.5, 6, 2);

    // Tapered Silver Steel Breastplate + Gold-Buckled Belt + Blue Tunic Skirt
    drawHeroicTorso(ctx, 8.6, 5.8, 8, -20.5, -7, -1, flash ? '#ffffff' : '#cbd5e1', '#f8fafc', '#2563eb', '#451a03', '#fde047');

    // Sculpted Jawed Face & Visored Infantry Helmet
    drawSculptedHead(ctx, 0.4, -26.5, 6.3, 6.3, '#fde0b8', '#94a3b8');
    ctx.fillStyle = INK;
    ctx.fillRect(2.9, -27.2, 2, 1.9);

    ctx.fillStyle = flash ? '#ffffff' : '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(-6.8, -26);
    ctx.quadraticCurveTo(-6.8, -35, 0.5, -35.5);
    ctx.quadraticCurveTo(7.2, -34.5, 7.2, -28.5);
    ctx.lineTo(1, -28.5);
    ctx.lineTo(-3, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-1.5, -37.5, 3.2, 5.5);
    ctx.strokeRect(-1.5, -37.5, 3.2, 5.5);

    // Front Sword Arm + Steel Broadsword
    const hX = 9.5 + swing * 3.5;
    const hY = -9.5 - swing * 3.5;
    drawArticulatedArm(ctx, 7.5, -17.5, 9.8, -12.5, hX, hY, 3.6, 3.2, '#2563eb', '#e2e8f0', '#cbd5e1', '#e2e8f0');
    ctx.save();
    ctx.translate(hX, hY);
    ctx.rotate(-0.4 + swing * 1.8);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.lineTo(-2.4, -17);
    ctx.lineTo(0, -22.5);
    ctx.lineTo(2.4, -17);
    ctx.lineTo(2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-4.5, -2.2, 9, 3.2);
    ctx.strokeRect(-4.5, -2.2, 9, 3.2);
    ctx.restore();
  }

  ctx.restore();

  drawUnitBar(ctx, 0, -48, 30, 4.8, ally.hp / ally.maxHp, '#22c55e', false);

  ctx.restore();
}

// =========================================================================
// BOLD-INKED ANATOMICAL ENEMY SPRITES (8 DETAILED TYPES + 6 REGIONAL BOSSES)
// =========================================================================

function drawEnemySprite(
  ctx: CanvasRenderingContext2D,
  enemy: EnemyEntity,
  time: number
): void {
  const dir = enemy.facingX >= 0 ? 1 : -1;
  const moving = Math.hypot(enemy.vx, enemy.vy) > 8;
  const step = moving ? Math.sin(enemy.walkCycle * 10) : 0;
  const bob = enemy.flying
    ? Math.sin(time * 6 + enemy.x * 0.05) * 7 - 20
    : moving
    ? Math.abs(step) * 2.2
    : Math.sin(time * 3.5 + enemy.x * 0.11) * 0.8;
  const swing = enemy.attackAnim > 0 ? Math.sin((enemy.attackAnim / 0.3) * Math.PI) : 0;

  ctx.save();
  ctx.translate(enemy.x, enemy.y);

  // Ground Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 12.5, enemy.radius * 0.94, enemy.radius * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();

  if (enemy.rootTimer > 0) {
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(0, 10, enemy.radius + 5, 7.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (enemy.slowTimer > 0) {
    ctx.strokeStyle = '#38bdf8';
    ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 11, enemy.radius + 4, 6.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  const S =
    enemy.type === 'boss'
      ? 1.22
      : enemy.type === 'troll'
      ? 1.18
      : enemy.type === 'dragon'
      ? 1.15
      : 1.12;

  ctx.save();
  ctx.scale(dir * S, S);
  ctx.translate(0, -bob);
  ctx.strokeStyle = INK;
  ctx.lineWidth = enemy.type === 'boss' ? 2.4 : 1.95;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const flash = enemy.hitFlash > 0;
  const slowed = enemy.slowTimer > 0;
  const backStride = moving ? -step * 6.5 : -3.6;
  const frontStride = moving ? step * 6.5 : 3.8;
  const backLift = moving ? Math.max(0, -step) * 3 : 0;
  const frontLift = moving ? Math.max(0, step) * 3 : 0;

  if (enemy.type === 'goblin') {
    const skin = flash ? '#ffffff' : slowed ? '#38bdf8' : '#7cb518';
    const skinDark = flash ? '#ffffff' : slowed ? '#0284c7' : '#5f8b13';

    // Hunched Goblin Crooked Legs
    drawArticulatedLeg(ctx, -3, -4, backStride, backLift, 5.8, 5.8, 3.6, 2.9, skinDark, '#451a03', '#3f2e1e');
    drawArticulatedLeg(ctx, 3, -4, frontStride, frontLift, 5.8, 5.8, 3.7, 3, skin, '#5c2d16', '#3f2e1e');

    // Back Arm Holding Spiked Wooden Buckler
    drawArticulatedArm(ctx, -7, -17, -11, -12, -10, -7, 3.2, 2.8, skinDark, '#574637', skinDark, '#b91c1c');
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.arc(-12, -8, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(-12, -8, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Hunched Leather Jerkin Torso + Waist Belt + Tattered Loincloth
    drawHeroicTorso(ctx, 8, 5.2, 7.2, -19, -7, -1, flash ? '#ffffff' : '#574637', '#78614c', '#3f2e1e', '#292524', '#d97706');

    // Sculpted Angular Goblin Head + Long Ears + Crooked Nose + Fangs
    drawSculptedHead(ctx, 1, -24.5, 6.5, 6.2, skin, skinDark);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(-4, -26);
    ctx.lineTo(-15, -31);
    ctx.lineTo(-5, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(5.5, -26);
    ctx.lineTo(14, -30);
    ctx.lineTo(6.5, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Crooked nose & red eyes & fangs
    ctx.fillStyle = skinDark;
    ctx.beginPath();
    ctx.moveTo(6, -24.5);
    ctx.lineTo(10.5, -23);
    ctx.lineTo(6.5, -21.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(2.8, -26.8, 2.8, 2.2);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(2.5, -21.5, 1.5, 1.8);
    ctx.fillRect(4.8, -21.5, 1.5, 1.8);

    // Front Arm + Notched Iron Hand-Axe
    const hX = 9 + swing * 3.5;
    const hY = -9 - swing * 3.5;
    drawArticulatedArm(ctx, 7, -17, 9.5, -12, hX, hY, 3.2, 2.8, skin, '#574637', skin);
    ctx.save();
    ctx.translate(hX, hY);
    ctx.rotate(-0.35 + swing * 1.8);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-1.4, -14, 2.8, 16);
    ctx.strokeRect(-1.4, -14, 2.8, 16);
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(1.2, -13);
    ctx.lineTo(10, -17);
    ctx.lineTo(9, -5);
    ctx.lineTo(1.2, -7.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (enemy.type === 'orc') {
    const skin = flash ? '#ffffff' : slowed ? '#38bdf8' : '#5b8c18';
    const skinDark = flash ? '#ffffff' : slowed ? '#0284c7' : '#436910';

    drawArticulatedLeg(ctx, -4, -4, backStride, backLift, 6.8, 6.8, 4.8, 4.2, '#292524', '#44403c', '#1c1917');
    drawArticulatedLeg(ctx, 4, -4, frontStride, frontLift, 6.8, 6.8, 4.9, 4.3, '#44403c', '#57534e', '#292524');

    // Back Arm + Spiked Iron Shield
    drawArticulatedArm(ctx, -9.5, -20, -14, -14, -12, -8, 4.6, 4, skinDark, '#475569', skinDark, '#64748b');
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(-14, -9, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.arc(-14, -9, 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Broad Iron-Plated Orc Chest + Crimson War Sash + Skull Buckle
    drawHeroicTorso(ctx, 11.2, 7.6, 9.8, -23.5, -7.5, -0.5, flash ? '#ffffff' : '#44403c', '#64748b', '#292524', '#b91c1c', '#e2e8f0');

    // Sculpted Heavy-Jawed Orc Head + Ivory Tusks + Horned Iron Brow
    drawSculptedHead(ctx, 1, -29.5, 7.8, 7.4, skin, skinDark);
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(-7, -30.5);
    ctx.quadraticCurveTo(-7, -38.5, 1, -39);
    ctx.quadraticCurveTo(9, -38.5, 9, -31.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(-5, -35);
    ctx.lineTo(-10, -42);
    ctx.lineTo(-2, -37);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Tusks & eye
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(1.5, -23.5);
    ctx.lineTo(3.5, -28.5);
    ctx.lineTo(5.5, -23.5);
    ctx.moveTo(6.5, -23.5);
    ctx.lineTo(8.5, -28.5);
    ctx.lineTo(10, -23.5);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(3.5, -31, 3.4, 2.4);

    // Weapon Arm + Massive Battle-Cleaver
    const hX = 11 + swing * 4;
    const hY = -10 - swing * 4;
    drawArticulatedArm(ctx, 9.5, -20, 12, -14, hX, hY, 4.6, 4, skin, '#475569', skin);
    ctx.save();
    ctx.translate(hX, hY);
    ctx.rotate(-0.4 + swing * 1.85);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-1.8, -19, 3.6, 23);
    ctx.strokeRect(-1.8, -19, 3.6, 23);
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(1.8, -19);
    ctx.lineTo(15, -23);
    ctx.lineTo(12, -5.5);
    ctx.lineTo(1.8, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (enemy.type === 'skeleton') {
    const bone = flash ? '#ffffff' : '#e5e7eb';
    // Bony Femur & Tibia Legs
    drawArticulatedLeg(ctx, -3, -4, backStride, backLift, 6.4, 6.4, 2.5, 2.1, bone, bone, '#cbd5e1');
    drawArticulatedLeg(ctx, 3, -4, frontStride, frontLift, 6.4, 6.4, 2.5, 2.1, bone, bone, '#f3f4f6');

    // Tattered Dark Necrotic Cloak
    ctx.fillStyle = '#312e81';
    ctx.beginPath();
    ctx.moveTo(-5, -19);
    ctx.lineTo(-14, 5);
    ctx.lineTo(-3, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bony Back Arm + Buckler
    drawArticulatedArm(ctx, -7, -18, -10.5, -13, -9.5, -8, 2.3, 2, bone, bone, bone, '#64748b');
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.arc(-11, -8.5, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tapered Ribcage & Pelvis
    drawHeroicTorso(ctx, 7.6, 4.4, 6.4, -20, -7, -2, bone, '#ffffff', '#9ca3af', '#4b5563', '#94a3b8');
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 1.6;
    for (const ry of [-16, -13, -10]) {
      ctx.beginPath();
      ctx.moveTo(-5, ry);
      ctx.lineTo(5, ry);
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.95;

    // Sculpted Skull + Cracked Helm Cap + Glowing Eye Sockets
    drawSculptedHead(ctx, 0.5, -26.5, 6.2, 6.4, '#f3f4f6', bone);
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(0.5, -28.5, 6.5, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(3.2, -26.5, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.arc(3.5, -26.5, 0.9, 0, Math.PI * 2);
    ctx.fill();

    // Bony Weapon Arm + Curved Rusty Scimitar
    const hX = 9 + swing * 3.5;
    const hY = -10 - swing * 3;
    drawArticulatedArm(ctx, 7, -18, 9, -13, hX, hY, 2.3, 2, bone, bone, bone);
    ctx.save();
    ctx.translate(hX, hY);
    ctx.rotate(-0.35 + swing * 1.7);
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(-1.8, 0);
    ctx.quadraticCurveTo(-2.5, -13, 4, -21);
    ctx.quadraticCurveTo(5.5, -11, 2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (enemy.type === 'troll') {
    const skin = flash ? '#ffffff' : slowed ? '#38bdf8' : '#b89474';
    const skinDark = flash ? '#ffffff' : slowed ? '#0284c7' : '#947254';

    // Thick Stomping Ogre Pillar Legs
    drawArticulatedLeg(ctx, -6, -4, backStride * 0.85, backLift, 8.5, 8.5, 6.5, 5.8, skinDark, '#5c3416', '#3f2e22');
    drawArticulatedLeg(ctx, 6, -4, frontStride * 0.85, frontLift, 8.5, 8.5, 6.6, 5.9, skin, '#78350f', '#3f2e22');

    // Muscular Back Arm + Crimson Spiked Pauldron
    drawArticulatedArm(ctx, -14.5, -24, -19.5, -15, -17, -6, 6.4, 5.6, skinDark, '#475569', skinDark, '#b91c1c');
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(-17, -28);
    ctx.lineTo(-15, -36);
    ctx.lineTo(-12, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Massive Broad V-Tapered Ogre Torso + Skull War Belt + Loincloth
    drawHeroicTorso(ctx, 15.5, 10.5, 13, -27.5, -8.5, 0.5, skin, '#d2ae8d', '#5c3416', '#292524', '#f8fafc');
    ctx.strokeStyle = '#5c3416';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-12, -25);
    ctx.lineTo(10, -9);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;

    // Jutting Jawed Ogre Head + Underbite Tusks + Pointed Ears
    drawSculptedHead(ctx, 1, -34, 8.8, 8.2, skin, skinDark);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(-7, -36);
    ctx.lineTo(-13, -38);
    ctx.lineTo(-7, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-2, -27.5);
    ctx.lineTo(0, -33.5);
    ctx.lineTo(2, -27.5);
    ctx.moveTo(5, -27.5);
    ctx.lineTo(7, -33.5);
    ctx.lineTo(9, -27.5);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(3.5, -36.5, 3.6, 2.8);

    // Front Muscular Arm + Crimson Spiked Pauldron + Giant Spiked War Club
    const hX = 16 + swing * 4.5;
    const hY = -10 - swing * 4.5;
    drawArticulatedArm(ctx, 14.5, -24, 18.5, -15, hX, hY, 6.6, 5.8, skin, '#475569', skin, '#b91c1c');
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(12, -28);
    ctx.lineTo(14.5, -36);
    ctx.lineTo(17, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.translate(hX, hY);
    ctx.rotate(-0.4 + swing * 1.9);
    ctx.fillStyle = '#5c3416';
    ctx.beginPath();
    ctx.moveTo(-2.5, 2);
    ctx.lineTo(-4.8, -30);
    ctx.lineTo(4.8, -30);
    ctx.lineTo(2.5, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#64748b';
    ctx.fillRect(-5, -26, 10, 4);
    ctx.strokeRect(-5, -26, 10, 4);
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(4.5, -27);
    ctx.lineTo(10.5, -29);
    ctx.lineTo(4.5, -23);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (enemy.type === 'dark_archer') {
    drawArticulatedLeg(ctx, -3, -4, backStride, backLift, 6.4, 6.4, 3.6, 3, '#1e1b4b', '#312e81', '#09090b');
    drawArticulatedLeg(ctx, 3, -4, frontStride, frontLift, 6.4, 6.4, 3.7, 3.1, '#312e81', '#4338ca', '#1e1b4b');

    drawHeroicTorso(ctx, 8.2, 5.4, 7.6, -20.5, -7, -0.5, flash ? '#ffffff' : '#312e81', '#4f46e5', '#1e1b4b', '#be123c', '#f0abfc');
    drawSculptedHead(ctx, 0.5, -26.5, 6.2, 6.2, '#09090b', '#1e1b4b');
    ctx.fillStyle = flash ? '#ffffff' : '#1e1b4b';
    ctx.beginPath();
    ctx.moveTo(-7.5, -24);
    ctx.quadraticCurveTo(-8, -35, 0.5, -35.5);
    ctx.quadraticCurveTo(8, -33, 7, -27);
    ctx.lineTo(-2, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(2.8, -27.5, 3, 2);

    drawArticulatedArm(ctx, 6.8, -18, 10, -14.5, 13.5, -13.5, 3.3, 2.9, '#312e81', '#1e1b4b', '#312e81', '#4338ca');
    drawArticulatedArm(ctx, -5.5, -18, -2, -13, 6.5 - swing * 3.5, -13.5, 3.1, 2.7, '#1e1b4b', '#312e81', '#1e1b4b');
    ctx.save();
    ctx.translate(13.5, -13.5);
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 10.5, -Math.PI * 0.48, Math.PI * 0.48);
    ctx.stroke();
    ctx.strokeStyle = '#f0abfc';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(1, -10);
    ctx.lineTo(-6.5 - swing * 3.5, 0);
    ctx.lineTo(1, 10);
    ctx.stroke();
    ctx.restore();
  } else if (enemy.type === 'wizard') {
    drawArticulatedLeg(ctx, -3, -4, backStride * 0.6, backLift, 6.4, 6.4, 3.4, 3, '#3b0764', '#4c1d95', '#1e1b4b');
    drawArticulatedLeg(ctx, 3, -4, frontStride * 0.6, frontLift, 6.4, 6.4, 3.4, 3, '#4c1d95', '#581c87', '#312e81');

    drawArticulatedArm(ctx, -7.5, -19, -11, -14, -13, -17, 3.5, 3, '#581c87', '#3b0764', '#09090b', '#3b0764');
    drawHeroicTorso(ctx, 8.8, 5.8, 9.6, -21, -7.5, 2.5, flash ? '#ffffff' : '#581c87', '#7e22ce', '#3b0764', '#fbbf24', '#e879f9');

    drawSculptedHead(ctx, 0.5, -27.5, 6.2, 6.4, '#09090b', '#3b0764');
    ctx.fillStyle = flash ? '#ffffff' : '#3b0764';
    ctx.beginPath();
    ctx.moveTo(-8.5, -24);
    ctx.lineTo(0.5, -40);
    ctx.lineTo(8.5, -24);
    ctx.lineTo(2, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f0abfc';
    ctx.fillRect(2.8, -28.5, 2.8, 2);

    const hX = 11 + swing * 3;
    const hY = -11 - swing * 2;
    drawArticulatedArm(ctx, 7.5, -19, 10, -14, hX, hY, 3.5, 3, '#581c87', '#3b0764', '#09090b', '#3b0764');
    ctx.save();
    ctx.translate(hX, hY);
    ctx.rotate(0.1 + swing * 0.45);
    ctx.strokeStyle = '#4c1d95';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(0, -21);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.fillStyle = '#e879f9';
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(4.8, -23.5);
    ctx.lineTo(0, -17);
    ctx.lineTo(-4.8, -23.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (enemy.type === 'dragon') {
    const flap = Math.sin(time * 11 + enemy.x * 0.1) * 14;
    // Far Ribbed Bat Wing
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.moveTo(2, -11);
    ctx.lineTo(-14, -29 - flap * 0.8);
    ctx.lineTo(-27, -15 - flap * 0.5);
    ctx.lineTo(-8, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Whipping Spiked Tail
    ctx.fillStyle = flash ? '#ffffff' : '#b91c1c';
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.quadraticCurveTo(-29, 4 + Math.sin(time * 7) * 5, -39, -6);
    ctx.lineTo(-32, 3);
    ctx.quadraticCurveTo(-21, 9, -11, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tucked Clawed Hind & Fore Legs
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.moveTo(-7, 2);
    ctx.lineTo(-12, 10);
    ctx.lineTo(-6, 12);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Serpentine Dragon Torso & Armored Golden Keel Belly (NOT an oval!)
    ctx.fillStyle = flash ? '#ffffff' : '#dc2626';
    ctx.beginPath();
    ctx.moveTo(-15, -4); // tail base
    ctx.quadraticCurveTo(-4, -14, 9, -13); // muscular back & shoulders
    ctx.lineTo(15, -18); // neck base
    ctx.lineTo(17, -11); // neck front
    ctx.quadraticCurveTo(10, 4, -3, 5); // deep chest keel
    ctx.lineTo(-14, 1); // narrow waist
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(12, -8);
    ctx.quadraticCurveTo(6, 3, -3, 4);
    ctx.lineTo(-8, 1);
    ctx.quadraticCurveTo(3, 0, 9, -9);
    ctx.closePath();
    ctx.fill();

    // Near Multi-Jointed Wing
    ctx.fillStyle = flash ? '#ffffff' : '#991b1b';
    ctx.beginPath();
    ctx.moveTo(-2, -10);
    ctx.lineTo(-34, -27 - flap);
    ctx.lineTo(-27, -10 - flap * 0.6);
    ctx.lineTo(-18, 2 - flap * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Angular Horned Dragon Jaw & Fire Glow
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(12, -21);
    ctx.lineTo(3, -31);
    ctx.lineTo(15, -23);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = flash ? '#ffffff' : '#dc2626';
    ctx.beginPath();
    ctx.moveTo(11, -18);
    ctx.lineTo(18, -22);
    ctx.lineTo(29, -17);
    ctx.lineTo(27, -12.5);
    ctx.lineTo(19, -13);
    ctx.lineTo(26, -10.5);
    ctx.lineTo(14, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(19, -19, 2.8, 2.2);
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(30, -13, 3 + swing * 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.type === 'boss') {
    const bColor = enemy.bossDef?.primaryColor ?? '#7f1d1d';
    const bAccent = enemy.bossDef?.accentColor ?? '#f97316';
    const bType = enemy.bossDef?.specialType ?? 'orc_slam';

    // Pulsing Menacing Boss Ground Sigil
    const auraPulse = 1 + Math.sin(time * 5) * 0.06;
    ctx.fillStyle = `${bAccent}30`;
    ctx.strokeStyle = bAccent;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 12, (enemy.radius + 10) * auraPulse, 11 * auraPulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.3;

    // Dragon Wings on Dragon/Void Bosses
    if (enemy.flying || bType === 'dragon_inferno' || bType === 'void_cataclysm') {
      const bFlap = Math.sin(time * 9) * 10;
      ctx.fillStyle = bColor;
      ctx.beginPath();
      ctx.moveTo(-12, -26);
      ctx.lineTo(-46, -54 - bFlap);
      ctx.lineTo(-34, -12 - bFlap * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Heavy Spiked Warlord Legs
    drawArticulatedLeg(ctx, -7, -5, backStride * 0.85, backLift, 9.5, 9.5, 7.2, 6.2, '#1f2937', bColor, '#111827');
    drawArticulatedLeg(ctx, 7, -5, frontStride * 0.85, frontLift, 9.5, 9.5, 7.4, 6.4, '#334155', bAccent, '#1f2937');

    // Huge Tattered Warlord Cape
    ctx.fillStyle = '#24080c';
    ctx.beginPath();
    ctx.moveTo(-14, -30);
    ctx.lineTo(-34, 12);
    ctx.lineTo(-14, 7);
    ctx.lineTo(-2, 13);
    ctx.lineTo(14, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Off-Arm + Spiked Pauldron
    drawArticulatedArm(ctx, -16.5, -28, -22, -17, -19, -7, 7, 6, bColor, '#1e293b', '#334155', bAccent);

    // Broad Layered Boss Breastplate + Glowing Core Emblem + War Belt
    drawHeroicTorso(ctx, 17.5, 11.5, 14.5, -31.5, -9.5, 1.5, flash ? '#ffffff' : bColor, bAccent, '#1e293b', '#111827', bAccent);
    ctx.fillStyle = bAccent;
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.lineTo(7.5, -18);
    ctx.lineTo(0, -11);
    ctx.lineTo(-7.5, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sculpted Boss Crown-Head + Curved War Horns + Glowing Eyes
    drawSculptedHead(ctx, 0.5, -39, 10, 9.5, flash ? '#ffffff' : bColor, '#1e293b');
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(-8, -45);
    ctx.lineTo(-24, -63);
    ctx.lineTo(-3, -49);
    ctx.closePath();
    ctx.moveTo(9, -45);
    ctx.lineTo(25, -63);
    ctx.lineTo(4, -49);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-4, -41, 3.4, 2.6);
    ctx.fillRect(3.5, -41, 3.4, 2.6);

    // Front Gauntleted Arm + Colossal Boss Weapon
    const hX = 18 + swing * 5;
    const hY = -12 - swing * 5;
    drawArticulatedArm(ctx, 16.5, -28, 21, -18, hX, hY, 7, 6.2, bColor, '#1e293b', '#475569', bAccent);
    ctx.save();
    ctx.translate(hX, hY);
    ctx.rotate(-0.45 + swing * 1.9);
    ctx.fillStyle = '#5c3416';
    ctx.fillRect(-2.6, -38, 5.2, 42);
    ctx.strokeRect(-2.6, -38, 5.2, 42);
    if (bType === 'necro_nova') {
      ctx.fillStyle = '#c084fc';
      ctx.beginPath();
      ctx.moveTo(-2, -38);
      ctx.quadraticCurveTo(21, -44, 24, -22);
      ctx.quadraticCurveTo(13, -32, -2, -30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(-5, -44);
      ctx.lineTo(14, -50);
      ctx.lineTo(12, -24);
      ctx.lineTo(-5, -28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = bAccent;
      ctx.fillRect(-7, -14, 14, 4.5);
    }
    ctx.restore();
  }

  // Burning Fire Particles Overlay on Enemy Body
  if (enemy.burnTimer > 0) {
    const fl = Math.sin(time * 22 + enemy.x) * 3;
    ctx.fillStyle = 'rgba(249, 115, 22, 0.85)';
    ctx.beginPath();
    ctx.moveTo(-7, -8);
    ctx.quadraticCurveTo(0, -26 - fl, 7, -8);
    ctx.closePath();
    ctx.fill();
  }

  // Stunned Orbiting Stars Overhead
  if (enemy.stunTimer > 0) {
    ctx.fillStyle = '#fde047';
    for (let s = 0; s < 3; s++) {
      const ang = time * 8 + (s * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * 12, -40 + Math.sin(ang) * 4, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();

  // Crisp Crimson Bordered Enemy HP Bar
  const barW = enemy.type === 'boss' ? 80 : enemy.type === 'troll' ? 48 : 32;
  const barY = enemy.type === 'boss' ? -88 : enemy.type === 'troll' ? -60 : -46;
  drawUnitBar(
    ctx,
    0,
    enemy.flying ? barY - 22 : barY,
    barW,
    enemy.type === 'boss' ? 8 : 5,
    enemy.hp / enemy.maxHp,
    '#ef4444',
    true
  );

  ctx.restore();
}

// =========================================================================
// PROJECTILES & VIVID SPELL EFFECTS
// =========================================================================

function drawProjectile(ctx: CanvasRenderingContext2D, p: Projectile): void {
  const angle = Math.atan2(p.vy, p.vx);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(angle);

  if (p.kind === 'arrow' || p.kind === 'pierce_arrow' || p.kind === 'dark_arrow') {
    // Luminous motion streak
    ctx.strokeStyle = p.trailColor;
    ctx.lineWidth = p.kind === 'pierce_arrow' ? 5 : 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-24, 0);
    ctx.lineTo(8, 0);
    ctx.stroke();

    // Arrow shaft + bright tip + fletching
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(10, 0);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(7, -4);
    ctx.lineTo(7, 4);
    ctx.closePath();
    ctx.fill();
  } else if (p.kind === 'dagger') {
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-7, -4);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-7, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Glowing Magic Orb / Fireball / Dragon Flame
    ctx.fillStyle = p.trailColor;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(-8, 0, p.radius * 1.9, p.radius * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;
    ctx.fillStyle = p.color;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawGroundSpellEffect(
  ctx: CanvasRenderingContext2D,
  fx: MissionRuntimeState['effects'][number],
  time: number
): void {
  const prog = 1 - Math.max(0, fx.life / fx.maxLife);
  ctx.save();

  if (fx.kind === 'trap') {
    ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(fx.x, fx.y, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (fx.kind === 'frost_nova') {
    const r = fx.radius * (0.35 + prog * 0.65);
    ctx.globalAlpha = Math.max(0, 1 - prog);
    ctx.fillStyle = 'rgba(125, 211, 252, 0.34)';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (fx.kind === 'roots') {
    ctx.globalAlpha = Math.min(1, fx.life);
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(fx.x, fx.y, fx.radius, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.sin(time * 2) * 0.2;
      ctx.beginPath();
      ctx.moveTo(fx.x, fx.y);
      ctx.lineTo(fx.x + Math.cos(a) * fx.radius * 0.9, fx.y + Math.sin(a) * fx.radius * 0.9);
      ctx.stroke();
    }
  } else if (
    fx.kind === 'meteor' ||
    fx.kind === 'fire_ring' ||
    fx.kind === 'boss_slam' ||
    fx.kind === 'holy_light' ||
    fx.kind === 'arrow_rain' ||
    fx.kind === 'shield_bash'
  ) {
    const r = fx.radius * (0.4 + prog * 0.65);
    ctx.globalAlpha = Math.max(0, (1 - prog) * 0.45);
    ctx.fillStyle = fx.color;
    ctx.beginPath();
    ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = Math.max(0, 1 - prog);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4.5 * (1 - prog * 0.4);
    ctx.beginPath();
    ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawForegroundSpellEffect(
  ctx: CanvasRenderingContext2D,
  fx: MissionRuntimeState['effects'][number]
): void {
  const prog = 1 - Math.max(0, fx.life / fx.maxLife);
  ctx.save();
  ctx.globalAlpha = Math.max(0, 1 - prog);

  if (fx.kind === 'slash_arc') {
    const a = fx.angle ?? 0;
    ctx.lineCap = 'round';
    // Bright outer crescent glow
    ctx.strokeStyle = fx.color;
    ctx.lineWidth = 11 * (1 - prog * 0.5);
    ctx.beginPath();
    ctx.arc(fx.x, fx.y, fx.radius * 0.72, a - 1.1, a + 1.1);
    ctx.stroke();
    // Crisp white core edge
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4 * (1 - prog * 0.5);
    ctx.beginPath();
    ctx.arc(fx.x, fx.y, fx.radius * 0.72, a - 0.95, a + 0.95);
    ctx.stroke();
  } else {
    const r = fx.radius * (0.35 + prog * 0.75);
    ctx.fillStyle = fx.color;
    ctx.globalAlpha = Math.max(0, (1 - prog) * 0.36);
    ctx.beginPath();
    ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = Math.max(0, 1 - prog);
    ctx.strokeStyle = fx.color;
    ctx.lineWidth = 5 * (1 - prog * 0.4);
    ctx.beginPath();
    ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

// =========================================================================
// TACTICAL MINIMAP RENDERER
// =========================================================================

export function renderGuardianesMinimap(
  ctx: CanvasRenderingContext2D,
  state: MissionRuntimeState,
  w: number,
  h: number,
  viewW: number,
  viewH: number
): void {
  const sx = w / state.worldW;
  const sy = h / state.worldH;
  const pal = state.region.palette;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = pal.grassDark;
  ctx.fillRect(0, 0, w, h);

  // Roads preview on minimap
  ctx.strokeStyle = pal.roadBase;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const road of state.roads) {
    if (road.length < 2) continue;
    ctx.beginPath();
    ctx.moveTo(road[0].x * sx, road[0].y * sy);
    for (let i = 1; i < road.length; i++) {
      ctx.lineTo(road[i].x * sx, road[i].y * sy);
    }
    ctx.stroke();
  }

  // River stripe
  ctx.strokeStyle = pal.waterShallow;
  ctx.lineWidth = Math.max(4.5, state.riverWidth * sx);
  ctx.beginPath();
  for (let y = 0; y <= state.worldH; y += 80) {
    const rx = getRiverCenterX(state.riverX, y) * sx;
    if (y === 0) ctx.moveTo(rx, y * sy);
    else ctx.lineTo(rx, y * sy);
  }
  ctx.stroke();

  // Fortress
  ctx.fillStyle = '#38bdf8';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.4;
  ctx.fillRect(state.fortress.x * sx - 4.5, state.fortress.y * sy - 4.5, 9, 9);
  ctx.strokeRect(state.fortress.x * sx - 4.5, state.fortress.y * sy - 4.5, 9, 9);

  // Camps
  for (const c of state.camps) {
    ctx.fillStyle = c.captured ? '#38bdf8' : '#ef4444';
    ctx.beginPath();
    ctx.arc(c.x * sx, c.y * sy, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Unrescued villagers
  ctx.fillStyle = '#4ade80';
  for (const v of state.villagers) {
    if (v.rescued) continue;
    ctx.fillRect(v.x * sx - 2, v.y * sy - 2, 4, 4);
  }

  // Unopened chests
  ctx.fillStyle = '#facc15';
  for (const ch of state.chests) {
    if (ch.opened) continue;
    ctx.fillRect(ch.x * sx - 2, ch.y * sy - 2, 4, 4);
  }

  // Enemies
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    ctx.fillStyle = e.type === 'boss' ? '#f43f5e' : '#fb923c';
    ctx.beginPath();
    ctx.arc(e.x * sx, e.y * sy, e.type === 'boss' ? 4.5 : 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Allies
  ctx.fillStyle = '#7dd3fc';
  for (const a of state.allies) {
    ctx.fillRect(a.x * sx - 1.5, a.y * sy - 1.5, 3, 3);
  }

  // Hero
  if (state.hero.respawnTimer <= 0) {
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(state.hero.x * sx, state.hero.y * sy, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Camera Viewport Frame
  ctx.strokeStyle = 'rgba(255,255,255,0.88)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(state.camera.x * sx, state.camera.y * sy, viewW * sx, viewH * sy);
}
