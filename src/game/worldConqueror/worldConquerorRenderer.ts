import {
  WC_FORTIFICATIONS,
  WC_GENERALS,
  WC_UNITS,
  WcAirOpType,
  WcCampaignDef,
  WcCity,
  WcFaction,
  WcFortification,
  WcFortificationType,
  WcOilBase,
  WcPort,
  WcTile,
  WcUnit,
  WcWeatherType,
  getUnitEffectiveRange,
  hexDistance,
  hexKey,
  isArmorUnit,
  isArtilleryUnit,
  isInfantryUnit,
} from './worldConquerorData';
import {
  WORLD_COUNTRY_MAP,
  WcCountryDef,
  WcHistoricalYear,
  getActiveWorldCountryMap,
  getActiveWorldEra,
  getEraCountryMap,
  getEraRawToSovereignMap,
  getEraTerritoryLabel,
} from './worldMapData';
import {
  getEraBorderPath,
  getWorldAtlasVectorData,
  lonLatToWorldUnit,
} from './worldAtlasGeo';
import { getHistoricalFlagImage } from './worldFlags';
import { getCityMonument, type WcMonumentDef } from './worldMonuments';
import type { WcGeneralId } from './worldConquerorData';
import { COMMANDER_PORTRAIT_URLS } from '../../components/WorldConquerorUnitArt';

const COMMANDER_IMG_SRCS: Record<WcGeneralId, string> = COMMANDER_PORTRAIT_URLS;

const commanderImgCache = new Map<WcGeneralId, HTMLImageElement>();

function getCommanderPortraitImage(id: WcGeneralId): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = commanderImgCache.get(id);
  if (!img) {
    img = new Image();
    img.src = COMMANDER_IMG_SRCS[id];
    commanderImgCache.set(id, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export type WcProjectileKind =
  | 'infantry_burst'
  | 'tank_ap'
  | 'artillery_arc'
  | 'rocket_salvo'
  | 'naval_salvo'
  | 'torpedo'
  | 'fort_fire'
  | 'shell'
  | 'airstrike'
  | 'cruise_missile'
  | 'atomic_bomb'
  | 'naval';

export interface WcProjectileFx {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  progress: number;
  kind: WcProjectileKind;
  delay?: number;
  speed?: number;
  arcHeight?: number;
  lateralOffset?: number;
}

export type WcExplosionKind = 'standard' | 'spark' | 'water' | 'crater' | 'nuke';

export interface WcExplosionFx {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  radius: number;
  color: string;
  kind?: WcExplosionKind;
  delay?: number;
}

export type WcDamagePopupVariant = 'normal' | 'crit' | 'kill' | 'splash' | 'air' | 'nuke';

export interface WcFloatingTextFx {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  /** Optional delay (seconds) so popup pops cleanly on projectile impact */
  delay?: number;
  /** Dedicated numeric Damage Popup callout over attacked enemy units */
  isDamagePopup?: boolean;
  damageValue?: number;
  subLabel?: string;
  variant?: WcDamagePopupVariant;
  driftX?: number;
}

export interface WcRenderParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  campaign: WcCampaignDef;
  tiles: WcTile[][];
  cities: WcCity[];
  oilBases?: WcOilBase[];
  ports?: WcPort[];
  fortifications?: WcFortification[];
  units: WcUnit[];
  hexSize: number;
  panX: number;
  panY: number;
  timeSec: number;
  selectedUnitId: string | null;
  selectedCityId: string | null;
  selectedOilBaseId?: string | null;
  selectedPortId?: string | null;
  selectedFortId?: string | null;
  hoveredHex: { col: number; row: number } | null;
  reachableHexes: Set<string>;
  attackableHexes: Set<string>;
  airTargetHexes: Set<string>;
  fortBuildHexes?: Set<string>;
  activeAirOp: WcAirOpType | null;
  activeFortBuild?: WcFortificationType | null;
  projectiles: WcProjectileFx[];
  explosions: WcExplosionFx[];
  floatingTexts: WcFloatingTextFx[];
  fellowOpacity: number;
  amblyopicLeft: boolean;
  weather?: WcWeatherType;
  terrainVersion?: number;
  lowPowerMode?: boolean;
}

const SQRT3 = Math.sqrt(3);

// Exact pointy-top odd-r neighbor offsets matching edges 0..5 (from angle -30 deg clockwise)
const EDGE_DIRS_EVEN: ReadonlyArray<readonly [number, number]> = [
  [1, 0],   // Edge 0: E
  [0, 1],   // Edge 1: SE
  [-1, 1],  // Edge 2: SW
  [-1, 0],  // Edge 3: W
  [-1, -1], // Edge 4: NW
  [0, -1],  // Edge 5: NE
];

const EDGE_DIRS_ODD: ReadonlyArray<readonly [number, number]> = [
  [1, 0],   // Edge 0: E
  [1, 1],   // Edge 1: SE
  [0, 1],   // Edge 2: SW
  [-1, 0],  // Edge 3: W
  [0, -1],  // Edge 4: NW
  [1, -1],  // Edge 5: NE
];

function hash2(c: number, r: number, salt = 0): number {
  let n = Math.imul(c + 37, 374761393) + Math.imul(r + 17, 668265263) + Math.imul(salt + 11, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function hexToPixel(
  col: number,
  row: number,
  hexSize: number,
  panX: number,
  panY: number
): { x: number; y: number } {
  const x = hexSize * SQRT3 * (col + 0.5 * (row & 1)) + panX;
  const y = hexSize * 1.5 * row + panY;
  return { x, y };
}

export function pixelToHex(
  px: number,
  py: number,
  hexSize: number,
  panX: number,
  panY: number,
  cols: number,
  rows: number
): { col: number; row: number } | null {
  const estRow = Math.round((py - panY) / (hexSize * 1.5));
  const estCol = Math.round((px - panX) / (hexSize * SQRT3) - 0.5 * (estRow & 1));

  const rMin = Math.max(0, estRow - 2);
  const rMax = Math.min(rows - 1, estRow + 2);
  const cMin = Math.max(0, estCol - 2);
  const cMax = Math.min(cols - 1, estCol + 2);

  let best: { col: number; row: number } | null = null;
  let bestD2 = (hexSize * 0.96) ** 2;
  for (let r = rMin; r <= rMax; r++) {
    for (let c = cMin; c <= cMax; c++) {
      const p = hexToPixel(c, r, hexSize, panX, panY);
      const d2 = (px - p.x) ** 2 + (py - p.y) ** 2;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = { col: c, row: r };
      }
    }
  }
  return best;
}

const HEX_COS = new Float64Array(6);
const HEX_SIN = new Float64Array(6);
for (let i = 0; i < 6; i++) {
  const angle = (Math.PI / 180) * (60 * i - 30);
  HEX_COS[i] = Math.cos(angle);
  HEX_SIN[i] = Math.sin(angle);
}

function getHexCorner(cx: number, cy: number, size: number, i: number): { x: number; y: number } {
  return { x: cx + size * HEX_COS[i], y: cy + size * HEX_SIN[i] };
}

function appendHexSubpath(ctx: CanvasRenderingContext2D | Path2D, cx: number, cy: number, size: number): void {
  ctx.moveTo(cx + size * HEX_COS[0], cy + size * HEX_SIN[0]);
  ctx.lineTo(cx + size * HEX_COS[1], cy + size * HEX_SIN[1]);
  ctx.lineTo(cx + size * HEX_COS[2], cy + size * HEX_SIN[2]);
  ctx.lineTo(cx + size * HEX_COS[3], cy + size * HEX_SIN[3]);
  ctx.lineTo(cx + size * HEX_COS[4], cy + size * HEX_SIN[4]);
  ctx.lineTo(cx + size * HEX_COS[5], cy + size * HEX_SIN[5]);
  ctx.closePath();
}

function traceHexPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number): void {
  ctx.beginPath();
  appendHexSubpath(ctx, cx, cy, size);
}

function getNeighborTile(
  tiles: WcTile[][],
  col: number,
  row: number,
  edgeIdx: number
): WcTile | null {
  const dirs = (row & 1) === 1 ? EDGE_DIRS_ODD : EDGE_DIRS_EVEN;
  const [dc, dr] = dirs[edgeIdx];
  const nr = row + dr;
  const nc = col + dc;
  return tiles[nr]?.[nc] ?? null;
}

// =========================================================================
// 2.5D TERRAIN PAINTERS (Alpine Snow Peaks, Pine Forests, Desert Mesas, Water)
// =========================================================================

function drawPineTree(ctx: CanvasRenderingContext2D, tx: number, ty: number, scale: number): void {
  // Ground shadow
  ctx.fillStyle = 'rgba(7, 17, 10, 0.36)';
  ctx.beginPath();
  ctx.ellipse(tx + 2.5 * scale, ty + 2 * scale, 5.5 * scale, 2.4 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Trunk
  ctx.fillStyle = '#4a311f';
  ctx.fillRect(tx - 1 * scale, ty - 2 * scale, 2 * scale, 4 * scale);

  // Layered 3D evergreen foliage (left sunlit, right shaded)
  const tiers = [
    { yOff: -1, w: 6.2, h: 6.5 },
    { yOff: -5.2, w: 4.9, h: 5.8 },
    { yOff: -9.0, w: 3.4, h: 4.8 },
  ];
  for (const tier of tiers) {
    const baseY = ty + tier.yOff * scale;
    const tipY = baseY - tier.h * scale;
    // Left sunlit half
    ctx.fillStyle = '#2f6a2e';
    ctx.beginPath();
    ctx.moveTo(tx, tipY);
    ctx.lineTo(tx - tier.w * scale, baseY);
    ctx.lineTo(tx, baseY + 1 * scale);
    ctx.closePath();
    ctx.fill();

    // Right shaded half
    ctx.fillStyle = '#16381b';
    ctx.beginPath();
    ctx.moveTo(tx, tipY);
    ctx.lineTo(tx + tier.w * scale, baseY);
    ctx.lineTo(tx, baseY + 1 * scale);
    ctx.closePath();
    ctx.fill();
  }
}

function drawAlpinePeak(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  w: number,
  h: number,
  snowy: boolean
): void {
  // Ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
  ctx.beginPath();
  ctx.ellipse(px + w * 0.16, py + h * 0.08, w * 0.65, h * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sunlit left slope (warm granite / sandstone)
  ctx.fillStyle = snowy ? '#8a8279' : '#a47551';
  ctx.beginPath();
  ctx.moveTo(px, py - h);
  ctx.lineTo(px - w * 0.56, py + h * 0.1);
  ctx.lineTo(px + w * 0.04, py + h * 0.16);
  ctx.closePath();
  ctx.fill();

  // Shaded right slope (deep slate/umber)
  ctx.fillStyle = snowy ? '#3b4559' : '#583b2b';
  ctx.beginPath();
  ctx.moveTo(px, py - h);
  ctx.lineTo(px + w * 0.04, py + h * 0.16);
  ctx.lineTo(px + w * 0.58, py + h * 0.08);
  ctx.closePath();
  ctx.fill();

  // Ridge highlight facet
  ctx.fillStyle = snowy ? '#c5ccd6' : '#c79369';
  ctx.beginPath();
  ctx.moveTo(px, py - h);
  ctx.lineTo(px - w * 0.24, py - h * 0.15);
  ctx.lineTo(px - w * 0.02, py - h * 0.08);
  ctx.closePath();
  ctx.fill();

  // Crisp jagged snow cap (signature Alpine look)
  if (snowy) {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(px, py - h);
    ctx.lineTo(px - w * 0.29, py - h * 0.38);
    ctx.lineTo(px - w * 0.14, py - h * 0.48);
    ctx.lineTo(px - w * 0.05, py - h * 0.33);
    ctx.lineTo(px + w * 0.06, py - h * 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(px, py - h);
    ctx.lineTo(px + w * 0.06, py - h * 0.45);
    ctx.lineTo(px + w * 0.22, py - h * 0.42);
    ctx.closePath();
    ctx.fill();
  }
}

function drawTerrainDetail(
  ctx: CanvasRenderingContext2D,
  tile: WcTile,
  cx: number,
  cy: number,
  size: number,
  t: number
): void {
  const s = size / 42;
  if (tile.terrain === 'ocean') {
    // Subtle ocean glints & animated swells
    const phase = hash2(tile.col, tile.row, 3) * Math.PI * 2;
    const shift = Math.sin(t * 1.15 + phase) * 2.8 * s;
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.14)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.38 + shift, cy - size * 0.14);
    ctx.quadraticCurveTo(cx + shift, cy - size * 0.24, cx + size * 0.34 + shift, cy - size * 0.14);
    ctx.moveTo(cx - size * 0.26 - shift, cy + size * 0.2);
    ctx.quadraticCurveTo(cx - shift, cy + size * 0.1, cx + size * 0.3 - shift, cy + size * 0.2);
    ctx.stroke();
    return;
  }

  if (tile.terrain === 'forest') {
    const spots = [
      [-0.32, -0.18, 0.85],
      [0.24, -0.22, 0.92],
      [-0.06, -0.02, 1.05],
      [-0.34, 0.22, 0.88],
      [0.26, 0.16, 0.95],
      [0.02, 0.3, 0.82],
    ];
    for (let i = 0; i < spots.length; i++) {
      const [ox, oy, ts] = spots[i];
      const jitterX = (hash2(tile.col, tile.row, 10 + i) - 0.5) * 0.1;
      const jitterY = (hash2(tile.col, tile.row, 20 + i) - 0.5) * 0.08;
      drawPineTree(ctx, cx + (ox + jitterX) * size, cy + (oy + jitterY) * size, s * ts);
    }
    return;
  }

  if (tile.terrain === 'mountain') {
    const isArid = tile.owner === 'enemy' || hash2(tile.col, tile.row, 41) > 0.72;
    const snowy = !isArid || tile.row >= 5;
    drawAlpinePeak(ctx, cx - size * 0.22, cy + size * 0.08, size * 0.68, size * 0.56, snowy);
    drawAlpinePeak(ctx, cx + size * 0.22, cy + size * 0.14, size * 0.66, size * 0.52, snowy);
    drawAlpinePeak(ctx, cx + size * 0.01, cy + size * 0.26, size * 0.76, size * 0.64, snowy);
    return;
  }

  if (tile.terrain === 'desert') {
    // Wind-carved sand ridges + rocky dune outcrop
    ctx.strokeStyle = 'rgba(255, 224, 178, 0.24)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.45, cy - size * 0.06);
    ctx.quadraticCurveTo(cx - size * 0.06, cy - size * 0.22, cx + size * 0.38, cy - size * 0.04);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(92, 49, 24, 0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.38, cy + size * 0.2);
    ctx.quadraticCurveTo(cx + size * 0.04, cy + size * 0.04, cx + size * 0.44, cy + size * 0.22);
    ctx.stroke();

    if (hash2(tile.col, tile.row, 55) > 0.52) {
      drawAlpinePeak(ctx, cx + size * 0.12, cy + size * 0.1, size * 0.48, size * 0.3, false);
    }
    return;
  }

  if (tile.terrain === 'plain') {
    // Soft painted topographical hill contours & tiny scrub clumps
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.beginPath();
    ctx.ellipse(cx - size * 0.18, cy - size * 0.16, size * 0.34, size * 0.18, -0.3, 0, Math.PI * 2);
    ctx.fill();

    if (hash2(tile.col, tile.row, 77) > 0.58) {
      const tx = cx + (hash2(tile.col, tile.row, 78) - 0.5) * size * 0.55;
      const ty = cy + (hash2(tile.col, tile.row, 79) - 0.5) * size * 0.45;
      drawPineTree(ctx, tx, ty, s * 0.65);
    }
  }
}

// =========================================================================
// WAVING FACTION FLAG HELPER (Clean Geometric Military Banners)
// =========================================================================

function drawWavingFlag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  owner: WcFaction,
  scale: number,
  t: number,
  isNaval = false,
  countryId?: string
): void {
  const poleH = 22 * scale;
  const fw = 15 * scale;
  const fh = 10 * scale;
  const wave = Math.sin(t * 5.2 + x * 0.05) * 1.4 * scale;

  // Pole
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = Math.max(1.1, 1.5 * scale);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - poleH);
  ctx.stroke();

  // Golden finial ball
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(x, y - poleH, 1.4 * scale, 0, Math.PI * 2);
  ctx.fill();

  const fx = x + 0.5;
  const fy = y - poleH + 1;

  // Banner body path with smooth sinusoidal wave
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(fx, fy);
  ctx.quadraticCurveTo(fx + fw * 0.5, fy - wave, fx + fw, fy + wave * 0.6);
  ctx.lineTo(fx + fw, fy + fh + wave * 0.6);
  ctx.quadraticCurveTo(fx + fw * 0.5, fy + fh - wave, fx, fy + fh);
  ctx.closePath();

  const activeMap = getActiveWorldCountryMap();
  const country = countryId ? activeMap[countryId] ?? WORLD_COUNTRY_MAP[countryId] : undefined;
  if (country) {
    ctx.save();
    ctx.clip();
    const flagImg = getHistoricalFlagImage(country.id, getActiveWorldEra());
    if (flagImg) {
      // Draw the authentic historical vector flag in 5 vertical wave-displaced slices for a 3D cloth wave
      const slices = 5;
      const srcW = (flagImg.naturalWidth || 72) / slices;
      const srcH = flagImg.naturalHeight || 48;
      const dstW = fw / slices;
      for (let i = 0; i < slices; i++) {
        const u = (i + 0.5) / slices;
        const dy = (-wave * 4 * u * (1 - u)) + wave * 0.6 * u * u;
        ctx.drawImage(
          flagImg,
          i * srcW,
          0,
          srcW,
          srcH,
          fx + i * dstW - 0.3,
          fy + dy - 0.6,
          dstW + 0.6,
          fh + 1.2
        );
      }
      ctx.restore();
      ctx.strokeStyle = owner === 'player' ? '#93c5fd' : 'rgba(255,255,255,0.68)';
      ctx.lineWidth = 0.85;
      ctx.stroke();
      ctx.restore();
      return;
    }
    const [c1, c2, c3] = country.flagColors;
    const layout = country.flagLayout;
    if (layout === 'vertical' || layout === 'italy_kingdom') {
      ctx.fillStyle = c1;
      ctx.fillRect(fx - 1, fy - 3, fw / 3 + 1.5, fh + 6);
      ctx.fillStyle = c2;
      ctx.fillRect(fx + fw / 3, fy - 3, fw / 3 + 0.5, fh + 6);
      ctx.fillStyle = c3;
      ctx.fillRect(fx + (2 * fw) / 3, fy - 3, fw / 3 + 2, fh + 6);
      if (layout === 'italy_kingdom') {
        // Royal House of Savoy blue shield with white cross
        const sx = fx + fw * 0.5;
        const sy = fy + fh * 0.5;
        const sr = fh * 0.24;
        ctx.fillStyle = '#1d4ed8';
        ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx - sr * 0.85, sy - sr * 0.25, sr * 1.7, sr * 0.5);
        ctx.fillRect(sx - sr * 0.25, sy - sr * 0.85, sr * 0.5, sr * 1.7);
      }
    } else if (layout === 'sun') {
      ctx.fillStyle = c1;
      ctx.fillRect(fx - 1, fy - 3, fw + 3, fh + 6);
      ctx.fillStyle = c2;
      ctx.beginPath();
      ctx.arc(fx + fw * 0.5, fy + fh * 0.5, fh * 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (layout === 'rising_sun') {
      // Imperial Japanese Rising Sun flag with radiating red rays
      ctx.fillStyle = c1;
      ctx.fillRect(fx - 1, fy - 3, fw + 3, fh + 6);
      const sx = fx + fw * 0.44;
      const sy = fy + fh * 0.5;
      ctx.strokeStyle = c2;
      ctx.lineWidth = Math.max(0.9, fh * 0.12);
      for (let a = 0; a < 8; a++) {
        const ang = (a * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.cos(ang) * fw * 0.75, sy + Math.sin(ang) * fw * 0.75);
        ctx.stroke();
      }
      ctx.fillStyle = c2;
      ctx.beginPath();
      ctx.arc(sx, sy, fh * 0.27, 0, Math.PI * 2);
      ctx.fill();
    } else if (layout === 'reich_cross') {
      // 1939-1942 German Reich War Ensign (red field, white disc, black Iron Cross)
      ctx.fillStyle = c1;
      ctx.fillRect(fx - 1, fy - 3, fw + 3, fh + 6);
      const sx = fx + fw * 0.46;
      const sy = fy + fh * 0.5;
      ctx.strokeStyle = c3;
      ctx.lineWidth = Math.max(1.1, fh * 0.16);
      ctx.beginPath();
      ctx.moveTo(fx - 1, sy);
      ctx.lineTo(fx + fw + 2, sy);
      ctx.moveTo(sx, fy - 3);
      ctx.lineTo(sx, fy + fh + 3);
      ctx.stroke();
      ctx.fillStyle = c2;
      ctx.beginPath();
      ctx.arc(sx, sy, fh * 0.31, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c3;
      ctx.fillRect(sx - fh * 0.22, sy - fh * 0.08, fh * 0.44, fh * 0.16);
      ctx.fillRect(sx - fh * 0.08, sy - fh * 0.22, fh * 0.16, fh * 0.44);
    } else if (layout === 'soviet' || layout === 'china_stars') {
      // USSR Red Banner (gold hammer/sickle & star in canton) or PRC 5-star Red Flag
      ctx.fillStyle = c1;
      ctx.fillRect(fx - 1, fy - 3, fw + 3, fh + 6);
      ctx.fillStyle = c2;
      ctx.beginPath();
      ctx.arc(fx + fw * 0.26, fy + fh * 0.34, fh * 0.18, 0, Math.PI * 2);
      ctx.fill();
      if (layout === 'china_stars') {
        ctx.beginPath();
        ctx.arc(fx + fw * 0.44, fy + fh * 0.22, fh * 0.08, 0, Math.PI * 2);
        ctx.arc(fx + fw * 0.48, fy + fh * 0.36, fh * 0.08, 0, Math.PI * 2);
        ctx.arc(fx + fw * 0.44, fy + fh * 0.5, fh * 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (layout === 'canton' || layout === 'british_ensign') {
      // Field c1 with upper-left canton c2 and emblem c3
      ctx.fillStyle = c1;
      ctx.fillRect(fx - 1, fy - 3, fw + 3, fh + 6);
      ctx.fillStyle = c2;
      ctx.fillRect(fx - 1, fy - 2, fw * 0.48, fh * 0.54);
      ctx.fillStyle = c3;
      if (layout === 'british_ensign') {
        ctx.fillRect(fx - 1, fy + fh * 0.18, fw * 0.48, fh * 0.12);
        ctx.fillRect(fx + fw * 0.18, fy - 2, fw * 0.12, fh * 0.54);
        ctx.beginPath();
        ctx.arc(fx + fw * 0.72, fy + fh * 0.55, fh * 0.18, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(fx + fw * 0.23, fy + fh * 0.26, fh * 0.15, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (layout === 'crescent') {
      ctx.fillStyle = c1;
      ctx.fillRect(fx - 1, fy - 3, fw + 3, fh + 6);
      ctx.fillStyle = c2;
      ctx.beginPath();
      ctx.arc(fx + fw * 0.46, fy + fh * 0.5, fh * 0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.arc(fx + fw * 0.53, fy + fh * 0.5, fh * 0.21, 0, Math.PI * 2);
      ctx.fill();
    } else if (layout === 'cross') {
      ctx.fillStyle = c1;
      ctx.fillRect(fx - 1, fy - 3, fw + 3, fh + 6);
      ctx.fillStyle = c3;
      ctx.fillRect(fx - 1, fy + fh * 0.35, fw + 3, fh * 0.3);
      ctx.fillRect(fx + fw * 0.3, fy - 3, fw * 0.22, fh + 6);
      ctx.fillStyle = c2;
      ctx.fillRect(fx - 1, fy + fh * 0.42, fw + 3, fh * 0.16);
      ctx.fillRect(fx + fw * 0.35, fy - 3, fw * 0.12, fh + 6);
    } else {
      // horizontal tricolor (plus spain_eagle, iran_lion, yugoslav_star center emblems)
      ctx.fillStyle = c1;
      ctx.fillRect(fx - 1, fy - 3, fw + 3, fh / 3 + 3.2);
      ctx.fillStyle = c2;
      ctx.fillRect(fx - 1, fy + fh / 3, fw + 3, fh / 3 + 0.5);
      ctx.fillStyle = c3;
      ctx.fillRect(fx - 1, fy + (2 * fh) / 3, fw + 3, fh / 3 + 3.5);
      if (layout === 'spain_eagle') {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(fx + fw * 0.42, fy + fh * 0.5, fh * 0.22, 0, Math.PI * 2);
        ctx.fill();
      } else if (layout === 'iran_lion') {
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.arc(fx + fw * 0.5, fy + fh * 0.5, fh * 0.19, 0, Math.PI * 2);
        ctx.fill();
      } else if (layout === 'yugoslav_star') {
        ctx.fillStyle = '#dc2626';
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(fx + fw * 0.5, fy + fh * 0.5, fh * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.strokeStyle = owner === 'player' ? '#93c5fd' : 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 0.85;
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (owner === 'player') {
    ctx.fillStyle = isNaval ? '#0f2c59' : '#1d4ed8';
    ctx.fill();
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    const sx = fx + fw * 0.48;
    const sy = fy + fh * 0.52;
    ctx.fillStyle = isNaval ? '#fde047' : '#ffffff';
    ctx.beginPath();
    ctx.arc(sx, sy, 2.7 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isNaval ? '#0f2c59' : '#1d4ed8';
    ctx.beginPath();
    ctx.arc(sx, sy, 1.3 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isNaval ? '#fde047' : '#ffffff';
    ctx.beginPath();
    ctx.arc(sx, sy, 0.8 * scale, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#dc2626';
    ctx.fill();
    ctx.strokeStyle = '#fca5a5';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    const cx = fx + fw * 0.48;
    const cy = fy + fh * 0.5;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.2, 2.1 * scale);
    ctx.beginPath();
    ctx.moveTo(cx - 3.6 * scale, cy);
    ctx.lineTo(cx + 3.6 * scale, cy);
    ctx.moveTo(cx, cy - 3.2 * scale);
    ctx.lineTo(cx, cy + 3.2 * scale);
    ctx.stroke();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(0.8, 1.1 * scale);
    ctx.beginPath();
    ctx.moveTo(cx - 3 * scale, cy);
    ctx.lineTo(cx + 3 * scale, cy);
    ctx.moveTo(cx, cy - 2.6 * scale);
    ctx.lineTo(cx, cy + 2.6 * scale);
    ctx.stroke();
  }
  ctx.restore();
}

// =========================================================================
// 2.5D ARCHITECTURAL CITY RENDERER (Reference-Faithful European/Med Blocks)
// =========================================================================

function drawIsometricBuilding(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  w: number,
  d: number,
  h: number,
  wallLeft: string,
  wallRight: string,
  roofColor: string,
  lowPowerMode = false
): void {
  // Left sunlit wall
  ctx.fillStyle = wallLeft;
  ctx.beginPath();
  ctx.moveTo(bx - w, by - d * 0.4);
  ctx.lineTo(bx, by + d * 0.2);
  ctx.lineTo(bx, by + d * 0.2 - h);
  ctx.lineTo(bx - w, by - d * 0.4 - h);
  ctx.closePath();
  ctx.fill();

  // Right shaded wall
  ctx.fillStyle = wallRight;
  ctx.beginPath();
  ctx.moveTo(bx, by + d * 0.2);
  ctx.lineTo(bx + w, by - d * 0.4);
  ctx.lineTo(bx + w, by - d * 0.4 - h);
  ctx.lineTo(bx, by + d * 0.2 - h);
  ctx.closePath();
  ctx.fill();

  // Roof top / pitched cap
  ctx.fillStyle = roofColor;
  ctx.beginPath();
  ctx.moveTo(bx, by - d * 0.9 - h);
  ctx.lineTo(bx + w, by - d * 0.4 - h);
  ctx.lineTo(bx, by + d * 0.2 - h);
  ctx.lineTo(bx - w, by - d * 0.4 - h);
  ctx.closePath();
  ctx.fill();

  // Crisp lit architectural windows on sunlit and shaded facades
  if (!lowPowerMode || h >= 11) {
    ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
    const rows = Math.max(1, Math.floor(h / 5));
    for (let r = 0; r < rows; r++) {
      const wy = by - h + 2 + r * 4.5;
      ctx.fillRect(bx - w * 0.65, wy, 2.2, 2.2);
      ctx.fillRect(bx - w * 0.3, wy + 1.2, 2.2, 2.2);
    }
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    for (let r = 0; r < rows; r++) {
      const wy = by - h + 2.5 + r * 4.5;
      ctx.fillRect(bx + w * 0.25, wy + 1, 2.2, 2.2);
      ctx.fillRect(bx + w * 0.58, wy - 0.5, 2.2, 2.2);
    }
  }
}

function drawCityMonument25D(
  ctx: CanvasRenderingContext2D,
  monument: WcMonumentDef,
  cx: number,
  cy: number,
  s: number,
  t: number,
  lowPowerMode = false
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);

  // Stone plaza plinth under landmark
  ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 1.5, 11.5, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.ellipse(0, 0.5, 9.5, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  const arch = monument.archetype;

  if (arch === 'eiffel') {
    // Torre Eiffel — wrought-iron lattice tower with curved arches & spire
    ctx.strokeStyle = '#3b2b20';
    ctx.fillStyle = '#785a42';
    ctx.lineWidth = 1.3;
    // Four spread legs & main arch
    ctx.beginPath();
    ctx.moveTo(-8.5, 0);
    ctx.quadraticCurveTo(-4, -10, -1.6, -24);
    ctx.lineTo(1.6, -24);
    ctx.quadraticCurveTo(4, -10, 8.5, 0);
    ctx.lineTo(5.2, 0);
    ctx.quadraticCurveTo(2.4, -7, 0, -7);
    ctx.quadraticCurveTo(-2.4, -7, -5.2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cross bracing + 1st & 2nd observation decks
    ctx.fillStyle = '#9a7859';
    ctx.fillRect(-5.6, -9.5, 11.2, 2);
    ctx.fillRect(-3.6, -17.5, 7.2, 1.8);
    ctx.strokeStyle = '#c4a484';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-4.8, -1.5);
    ctx.lineTo(4.2, -9);
    ctx.moveTo(4.8, -1.5);
    ctx.lineTo(-4.2, -9);
    ctx.moveTo(-3.2, -10);
    ctx.lineTo(2.8, -17);
    ctx.moveTo(3.2, -10);
    ctx.lineTo(-2.8, -17);
    ctx.stroke();

    // Top deck + antenna spire + beacon
    ctx.fillStyle = '#d6b793';
    ctx.fillRect(-2.1, -25.2, 4.2, 1.8);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -25.2);
    ctx.lineTo(0, -32.5);
    ctx.stroke();
    if (!lowPowerMode) {
      ctx.fillStyle = `rgba(254, 240, 138, ${0.6 + 0.4 * Math.sin(t * 4)})`;
      ctx.beginPath();
      ctx.arc(0, -32.8, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (arch === 'big_ben') {
    // Big Ben / Elizabeth Tower
    ctx.fillStyle = '#d6c39a';
    ctx.fillRect(-4.2, -21, 5.2, 21);
    ctx.fillStyle = '#9f8b66';
    ctx.fillRect(1, -21, 3.2, 21);
    // Glowing clock dial box
    ctx.fillStyle = '#b99f6b';
    ctx.fillRect(-4.8, -26.5, 9.6, 5.8);
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(-1.2, -23.6, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-1.2, -23.6);
    ctx.lineTo(-1.2, -25.1);
    ctx.moveTo(-1.2, -23.6);
    ctx.lineTo(-0.1, -23.1);
    ctx.stroke();
    // Steep copper spire
    ctx.fillStyle = '#1e3a3a';
    ctx.beginPath();
    ctx.moveTo(-5, -26.5);
    ctx.lineTo(0, -34.5);
    ctx.lineTo(5, -26.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-0.5, -36.5, 1, 2.2);
  } else if (arch === 'brandenburg') {
    // Puerta de Brandeburgo
    ctx.fillStyle = '#b4a488';
    ctx.fillRect(-10.5, -2.2, 21, 2.5);
    // Six Doric columns
    ctx.fillStyle = '#ede3cf';
    for (let i = -8.5; i <= 8.5; i += 3.4) {
      ctx.fillRect(i - 0.9, -14.5, 1.8, 12.5);
    }
    // Dark arched passages between columns
    ctx.fillStyle = '#332920';
    for (let i = -6.8; i <= 6.8; i += 3.4) {
      ctx.fillRect(i - 0.7, -11.5, 1.4, 9.5);
    }
    // Entablature & attic
    ctx.fillStyle = '#dfd1b6';
    ctx.fillRect(-11, -17.8, 22, 3.6);
    ctx.fillStyle = '#c8b698';
    ctx.fillRect(-5.5, -20.2, 11, 2.4);
    // Quadriga bronze chariot & horses silhouette
    ctx.fillStyle = '#1f4d3f';
    ctx.fillRect(-4.2, -23.2, 8.4, 3);
    ctx.fillStyle = '#ca8a04';
    ctx.beginPath();
    ctx.arc(0, -24.5, 1.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (arch === 'colosseum') {
    // Coliseo Romano
    ctx.fillStyle = '#cbb999';
    ctx.beginPath();
    ctx.ellipse(0, -3, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Outer wall tiers (broken higher left side, lower right side)
    ctx.fillStyle = '#e7d9bf';
    ctx.beginPath();
    ctx.moveTo(-10.8, -3);
    ctx.lineTo(-10.8, -14.5);
    ctx.quadraticCurveTo(-3, -17.5, 3, -15.5);
    ctx.lineTo(3, -12.5);
    ctx.lineTo(10.8, -10.5);
    ctx.lineTo(10.8, -3);
    ctx.quadraticCurveTo(0, 2.5, -10.8, -3);
    ctx.closePath();
    ctx.fill();
    // Interior shaded bowl
    ctx.fillStyle = '#6d5c46';
    ctx.beginPath();
    ctx.ellipse(0, -9.8, 7.6, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Signature dark Roman arches
    ctx.fillStyle = '#292018';
    for (const ax of [-8, -4.5, -1, 2.5, 6, 8.8]) {
      ctx.fillRect(ax - 0.9, -7.2, 1.8, 3.2);
      if (ax <= 3) ctx.fillRect(ax - 0.9, -12.2, 1.8, 3.0);
    }
  } else if (arch === 'basil') {
    // Catedral de San Basilio
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(-8, -11, 16, 11);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-3.2, -21, 6.4, 11);
    // Central gold tent spire
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.moveTo(-3.4, -21);
    ctx.lineTo(0, -30.5);
    ctx.lineTo(3.4, -21);
    ctx.closePath();
    ctx.fill();
    // Colorful onion domes
    const domes: Array<[number, number, number, string, string]> = [
      [-6.8, -13.5, 3.1, '#0ea5e9', '#bae6fd'],
      [6.8, -13.5, 3.1, '#16a34a', '#fde047'],
      [-3.4, -15.5, 2.7, '#dc2626', '#fef08a'],
      [3.4, -15.5, 2.7, '#7c3aed', '#f9a8d4'],
    ];
    for (const [dx, dy, r, c1, c2] of domes) {
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(dx - r * 0.65, dy + r * 0.4, r * 1.3, 4);
      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c2;
      ctx.beginPath();
      ctx.moveTo(dx - r * 0.6, dy - r * 0.4);
      ctx.lineTo(dx, dy - r * 2.0);
      ctx.lineTo(dx + r * 0.6, dy - r * 0.4);
      ctx.closePath();
      ctx.fill();
    }
  } else if (arch === 'liberty') {
    // Estatua de la Libertad
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-6, -9, 12, 9);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-4.2, -13, 8.4, 4.2);
    // Verdigris copper robed figure
    ctx.fillStyle = '#2dd4bf';
    ctx.beginPath();
    ctx.moveTo(-3.6, -13);
    ctx.lineTo(-2.1, -24.5);
    ctx.lineTo(2.1, -24.5);
    ctx.lineTo(3.4, -13);
    ctx.closePath();
    ctx.fill();
    // Raised torch arm + golden flame
    ctx.strokeStyle = '#14b8a6';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(1.4, -22);
    ctx.lineTo(4.2, -29.5);
    ctx.stroke();
    ctx.fillStyle = '#5eead4';
    ctx.beginPath();
    ctx.arc(0, -25.8, 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(4.3, -30.5, 2.0, 0, Math.PI * 2);
    ctx.fill();
  } else if (arch === 'capitol') {
    // Capitolio / Palacio neoclásico con cúpula
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-11, -9, 22, 9);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-5.5, -14.5, 11, 14.5);
    // Colonnade stripes
    ctx.fillStyle = '#64748b';
    for (let x = -9; x <= 9; x += 2.6) {
      ctx.fillRect(x, -7.2, 1, 5.2);
    }
    // Rotunda drum + white dome
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(-4.2, -18.5, 8.4, 4.2);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -18.5, 4.3, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-0.8, -26.5, 1.6, 3.8);
  } else if (arch === 'pyramids') {
    // Pirámides de Guiza
    ctx.fillStyle = '#e5b869';
    ctx.beginPath();
    ctx.moveTo(-11.5, 0);
    ctx.lineTo(-2.5, -18);
    ctx.lineTo(1.5, 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#9e7634';
    ctx.beginPath();
    ctx.moveTo(-2.5, -18);
    ctx.lineTo(7.5, 0);
    ctx.lineTo(1.5, 1.5);
    ctx.closePath();
    ctx.fill();
    // Companion pyramid
    ctx.fillStyle = '#ecc57a';
    ctx.beginPath();
    ctx.moveTo(2, 0.5);
    ctx.lineTo(7.8, -11.5);
    ctx.lineTo(9.8, 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8b662b';
    ctx.beginPath();
    ctx.moveTo(7.8, -11.5);
    ctx.lineTo(13, 0);
    ctx.lineTo(9.8, 1);
    ctx.closePath();
    ctx.fill();
  } else if (arch === 'taj_mahal') {
    // Taj Mahal
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-10.5, -3, 21, 3);
    // 4 slender minarets
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-9.8, -16, 1.7, 13);
    ctx.fillRect(8.1, -16, 1.7, 13);
    // Main white marble facade + dark iwan arch
    ctx.fillRect(-6.5, -13, 13, 10);
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.roundRect(-2.4, -10.5, 4.8, 7.5, [2.4, 2.4, 0, 0]);
    ctx.fill();
    // Onion central dome + side chhatris
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -15.5, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-4.8, -14.2, 1.8, Math.PI, 0);
    ctx.arc(4.8, -14.2, 1.8, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-0.5, -23.5, 1, 3.8);
  } else if (arch === 'forbidden_city') {
    // Ciudad Prohibida / Puerta Imperial
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(-10.5, -8.5, 21, 8.5);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-2, -5.5, 4, 5.5);
    // Sweeping golden eaves
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.moveTo(-12.5, -8.5);
    ctx.quadraticCurveTo(0, -10.5, 12.5, -8.5);
    ctx.lineTo(9, -13);
    ctx.lineTo(-9, -13);
    ctx.closePath();
    ctx.fill();
    // Upper pavilion + top gold roof
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(-6.8, -18, 13.6, 5.2);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-9.5, -17.5);
    ctx.quadraticCurveTo(0, -20, 9.5, -17.5);
    ctx.lineTo(5.5, -22.5);
    ctx.lineTo(-5.5, -22.5);
    ctx.closePath();
    ctx.fill();
  } else if (arch === 'pagoda') {
    // Pagoda multinivel japonesa / asiática
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(-5.5, -21, 11, 21);
    for (let tier = 0; tier < 4; tier++) {
      const w = 10.5 - tier * 1.8;
      const ty = -5 - tier * 5.2;
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(-w, ty);
      ctx.quadraticCurveTo(0, ty - 1.5, w, ty);
      ctx.lineTo(w * 0.62, ty - 3.2);
      ctx.lineTo(-w * 0.62, ty - 3.2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-0.7, -30.5, 1.4, 7.5);
  } else if (arch === 'redeemer') {
    // Cristo Redentor sobre el Corcovado
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-4, -10.5);
    ctx.lineTo(4, -10.5);
    ctx.lineTo(10, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.fillRect(-3.4, -14.5, 6.8, 4.2);
    // White Art Deco figure with outstretched arms
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-1.7, -25.5, 3.4, 11);
    ctx.fillRect(-8.8, -24.2, 17.6, 2.2);
    ctx.beginPath();
    ctx.arc(0, -27.2, 1.7, 0, Math.PI * 2);
    ctx.fill();
  } else if (arch === 'parthenon') {
    // Partenón de la Acrópolis
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-11, -3, 22, 3);
    ctx.fillStyle = '#f8fafc';
    for (let x = -9; x <= 9; x += 3) {
      ctx.fillRect(x - 0.8, -12.5, 1.6, 9.5);
    }
    // Triangular sculpted pediment
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(-11.5, -12.5);
    ctx.lineTo(0, -18.5);
    ctx.lineTo(11.5, -12.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  } else if (arch === 'opera_house') {
    // Ópera de Sídney (velas blancas)
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-11.5, -2.5, 23, 2.8);
    const drawSail = (sx: number, sw: number, sh: number, c: string) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(sx - sw, -2.5);
      ctx.quadraticCurveTo(sx - sw * 0.3, -sh, sx + sw * 0.45, -sh * 0.96);
      ctx.quadraticCurveTo(sx + sw * 0.25, -sh * 0.35, sx + sw, -2.5);
      ctx.closePath();
      ctx.fill();
    };
    drawSail(-4.5, 5.2, 14, '#e2e8f0');
    drawSail(0.5, 6.0, 18.5, '#ffffff');
    drawSail(6.0, 4.6, 12.5, '#f1f5f9');
  } else if (arch === 'mayan_pyramid') {
    // Pirámide Mesoamericana escalonada
    const steps = 4;
    for (let i = 0; i < steps; i++) {
      const hw = 10.5 - i * 2.1;
      const sy = -i * 4.0;
      ctx.fillStyle = i % 2 === 0 ? '#a8a29e' : '#c7c2bd';
      ctx.fillRect(-hw, sy - 4.0, hw * 2, 4.0);
    }
    // Central staircase + summit temple
    ctx.fillStyle = '#d6d3d1';
    ctx.fillRect(-2.4, -16, 4.8, 16);
    ctx.fillStyle = '#78716c';
    ctx.fillRect(-3.6, -20.5, 7.2, 4.5);
  } else if (arch === 'machu_picchu') {
    // Ciudadela Inca con andenes verdes
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(-4, -12);
    ctx.lineTo(4, -15);
    ctx.lineTo(12, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a8a29e';
    ctx.fillRect(-7.5, -5.5, 15, 3);
    ctx.fillRect(-5.2, -9.5, 10.4, 3);
    ctx.fillStyle = '#e7e5e4';
    ctx.fillRect(-2.8, -14.2, 5.6, 4.7);
  } else if (arch === 'sagrada_familia') {
    // Sagrada Familia
    ctx.fillStyle = '#d6bfa0';
    ctx.fillRect(-8, -11, 16, 11);
    for (const [tx, th] of [
      [-6.5, 22],
      [-2.2, 27],
      [2.2, 27],
      [6.5, 22],
    ]) {
      ctx.fillStyle = '#e3cfb2';
      ctx.beginPath();
      ctx.moveTo(tx - 1.8, -10);
      ctx.lineTo(tx, -th);
      ctx.lineTo(tx + 1.8, -10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(tx, -th - 1.1, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (arch === 'hagia_sophia') {
    // Gran Mezquita / Santa Sofía con cúpula y minaretes
    ctx.fillStyle = '#e7d7be';
    ctx.fillRect(-8, -11, 16, 11);
    // Central grand dome
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(0, -11, 6.2, Math.PI, 0);
    ctx.fill();
    // Flanking minarets
    for (const mx of [-9.5, 9.5]) {
      ctx.fillStyle = '#f5ebd8';
      ctx.fillRect(mx - 1.2, -23, 2.4, 23);
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(mx - 1.5, -23);
      ctx.lineTo(mx, -28);
      ctx.lineTo(mx + 1.5, -23);
      ctx.closePath();
      ctx.fill();
    }
  } else if (arch === 'triumph_arch') {
    // Arco del Triunfo / Puerta Azadi
    ctx.fillStyle = '#e7decb';
    ctx.fillRect(-8.5, -16, 17, 16);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-9.6, -18.8, 19.2, 3);
    // Grand central vault cutout
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(-3.5, -11.5, 7, 11.5, [3.5, 3.5, 0, 0]);
    ctx.fill();
  } else if (arch === 'obelisk') {
    // Obelisco monumental
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-4.5, -4, 9, 4);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-3.2, -4);
    ctx.lineTo(-1.8, -26);
    ctx.lineTo(0, -31);
    ctx.lineTo(0, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(0, -31);
    ctx.lineTo(1.8, -26);
    ctx.lineTo(3.2, -4);
    ctx.closePath();
    ctx.fill();
  } else if (arch === 'clock_tower') {
    // Torre del Reloj / Ayuntamiento Europeo
    ctx.fillStyle = '#d6c3a5';
    ctx.fillRect(-5, -19, 10, 19);
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, -14.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, -14.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.moveTo(-6, -19);
    ctx.lineTo(0, -29);
    ctx.lineTo(6, -19);
    ctx.closePath();
    ctx.fill();
  } else if (arch === 'cathedral_spire') {
    // Catedral Gótica de doble aguja
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-7.5, -12, 15, 12);
    for (const sx of [-4.6, 4.6]) {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(sx - 2, -18, 4, 6);
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(sx - 2.3, -18);
      ctx.lineTo(sx, -29);
      ctx.lineTo(sx + 2.3, -18);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, -8.5, 2.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (arch === 'citadel_keep') {
    // Alcázar / Torre Fortaleza Medieval
    ctx.fillStyle = '#c2b29b';
    ctx.fillRect(-7.5, -14, 15, 14);
    ctx.fillStyle = '#8b7b65';
    ctx.fillRect(0, -14, 7.5, 14);
    // Crenellations
    ctx.fillStyle = '#d6c8b4';
    for (let bx = -7.5; bx <= 5; bx += 4) {
      ctx.fillRect(bx, -17, 2.4, 3);
    }
    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.roundRect(-2.4, -7.5, 4.8, 7.5, [2.4, 2.4, 0, 0]);
    ctx.fill();
  } else if (arch === 'stupa') {
    // Estupa Dorada Asiática
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-8.5, -4, 17, 4);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, -7, 6.2, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-3.2, -12);
    ctx.lineTo(0, -28.5);
    ctx.lineTo(3.2, -12);
    ctx.closePath();
    ctx.fill();
  } else if (arch === 'modern_tower') {
    // Torre / Rascacielos Emblemático
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(-5.2, -16, 4.2, 16);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(1.0, -16, 4.2, 16);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(-5.2, -23, 3.2, 7);
    ctx.fillRect(2.0, -23, 3.2, 7);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-2, -18, 4, 1.5);
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-3.6, -23);
    ctx.lineTo(-3.6, -29.5);
    ctx.moveTo(3.6, -23);
    ctx.lineTo(3.6, -29.5);
    ctx.stroke();
  } else if (arch === 'windmill') {
    // Molino Histórico Holandés
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.moveTo(-5.5, 0);
    ctx.lineTo(-3.4, -15.5);
    ctx.lineTo(3.4, -15.5);
    ctx.lineTo(5.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(0, -15.5, 3.6, Math.PI, 0);
    ctx.fill();
    // Rotating sails
    const ang = (t * 0.65) % (Math.PI * 2);
    ctx.save();
    ctx.translate(0, -13);
    ctx.rotate(ang);
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(10, 0);
    ctx.moveTo(0, -10);
    ctx.lineTo(0, 10);
    ctx.stroke();
    ctx.restore();
  } else if (arch === 'lighthouse') {
    // Faro Marítimo
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-4.8, 0);
    ctx.lineTo(-2.6, -21);
    ctx.lineTo(2.6, -21);
    ctx.lineTo(4.8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-3.8, -8, 7.6, 4);
    ctx.fillRect(-3.0, -16, 6.0, 3.5);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-2.4, -24.5, 4.8, 3.5);
    if (!lowPowerMode) {
      ctx.fillStyle = `rgba(254, 240, 138, ${0.28 + 0.16 * Math.sin(t * 3)})`;
      ctx.beginPath();
      ctx.moveTo(2.4, -22.5);
      ctx.lineTo(15, -26);
      ctx.lineTo(15, -19);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // 'atomium' — Esferas metálicas y estructura vanguardista
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -24);
    ctx.moveTo(-6, -11);
    ctx.lineTo(6, -19);
    ctx.moveTo(6, -11);
    ctx.lineTo(-6, -19);
    ctx.stroke();
    for (const [ax, ay, r, col] of [
      [0, -25, 3.2, '#facc15'],
      [-6.5, -11, 2.3, '#e2e8f0'],
      [6.5, -11, 2.3, '#e2e8f0'],
      [-6.5, -19, 2.3, '#e2e8f0'],
      [6.5, -19, 2.3, '#e2e8f0'],
      [0, -15, 2.6, '#f8fafc'],
    ] as const) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(ax, ay, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawCity25D(
  ctx: CanvasRenderingContext2D,
  city: WcCity,
  cx: number,
  cy: number,
  size: number,
  isSelected: boolean,
  hasOccupyingUnit: boolean,
  t: number,
  lowPowerMode = false
): void {
  const s = size / 42;
  const isPlayer = city.owner === 'player';
  const isAlly = city.owner === 'ally';
  const isNeutral = city.owner === 'neutral';
  const activeMap = getActiveWorldCountryMap();
  const country = city.countryId
    ? activeMap[city.countryId] ?? WORLD_COUNTRY_MAP[city.countryId]
    : undefined;
  const roofMain = isPlayer
    ? '#3b6ea5'
    : isAlly
    ? '#10b981'
    : isNeutral
    ? '#64748b'
    : country
    ? country.colorHex
    : '#9f3b31';
  const roofAlt = isPlayer ? '#c27a3e' : isAlly ? '#2e8b57' : isNeutral ? '#8b7e6d' : '#b85337';
  const compact = size < 24;
  const monument = getCityMonument(city);

  // Ultra-clean strategic globe marker when zoomed all the way out to view entire world
  if (size < 14) {
    ctx.save();
    const baseR = city.level >= 3 ? 0.36 : city.level === 2 ? 0.28 : 0.21;
    const r = Math.max(city.level >= 3 ? 2.8 : city.level === 2 ? 2.1 : 1.5, size * baseR);
    ctx.fillStyle = isPlayer
      ? '#38bdf8'
      : isAlly
      ? '#34d399'
      : isNeutral
      ? '#94a3b8'
      : '#ef4444';
    ctx.strokeStyle = isSelected ? '#fde047' : city.isObjective ? '#fef08a' : '#ffffff';
    ctx.lineWidth = isSelected ? 1.8 : city.level >= 2 ? 0.9 : 0.6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (monument && (city.level >= 3 || city.id.startsWith('cap_'))) {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(cx, cy - r - 3.6);
      ctx.lineTo(cx + 2.1, cy - r - 1.5);
      ctx.lineTo(cx, cy - r + 0.5);
      ctx.lineTo(cx - 2.1, cy - r - 1.5);
      ctx.closePath();
      ctx.fill();
    }

    if (isSelected || (isPlayer && city.level >= 2) || (city.level >= 3 && city.id.startsWith('cap_'))) {
      const label = city.name;
      ctx.font = 'bold 8.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const nw = label.length * 5.2 + 6;
      ctx.fillStyle = 'rgba(4, 10, 20, 0.84)';
      ctx.fillRect(cx - nw / 2, cy + r + 2, nw, 10);
      ctx.fillStyle = isPlayer
        ? '#7dd3fc'
        : isAlly
        ? '#6ee7b7'
        : isNeutral
        ? '#cbd5e1'
        : '#fca5a5';
      ctx.fillText(label, cx, cy + r + 7);
    }
    ctx.restore();
    return;
  }

  ctx.save();
  // Soft city ground aura / foundation shadow
  ctx.fillStyle = isPlayer
    ? 'rgba(56, 189, 248, 0.24)'
    : isAlly
    ? 'rgba(16, 185, 129, 0.24)'
    : isNeutral
    ? 'rgba(148, 163, 184, 0.16)'
    : 'rgba(244, 63, 94, 0.22)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4 * s, 26 * s, 14 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Golden corner L-brackets for Objective or Selected cities
  if (city.isObjective || isSelected) {
    const bw = 24 * s;
    const bh = 14 * s;
    const arm = 7 * s;
    const pulse = city.isObjective && city.owner === 'enemy' ? 0.8 + Math.sin(t * 4.5) * 0.2 : 1;
    ctx.strokeStyle = isSelected ? '#fef08a' : `rgba(250, 204, 21, ${pulse})`;
    ctx.lineWidth = Math.max(1.5, 2.4 * s);
    ctx.beginPath();
    ctx.moveTo(cx - bw, cy + bh - arm);
    ctx.lineTo(cx - bw, cy + bh);
    ctx.lineTo(cx - bw + arm, cy + bh);
    ctx.moveTo(cx + bw - arm, cy + bh);
    ctx.lineTo(cx + bw, cy + bh);
    ctx.lineTo(cx + bw, cy + bh - arm);
    ctx.stroke();
  }

  // Cluster of 2.5D isometric architectural buildings scaled by city level (1..3)
  drawIsometricBuilding(ctx, cx - 13 * s, cy + 2 * s, 7.5 * s, 6.5 * s, 10 * s, '#e2d5be', '#9c8f7a', roofAlt, lowPowerMode);
  drawIsometricBuilding(ctx, cx + 12.5 * s, cy + 3 * s, 7.5 * s, 6.5 * s, 11 * s, '#d8cbb4', '#8e816e', roofMain, lowPowerMode);
  if (monument) {
    drawCityMonument25D(ctx, monument, cx, cy - 1.5 * s, s, t, lowPowerMode);
  } else {
    if (city.level >= 2) {
      drawIsometricBuilding(ctx, cx - 3 * s, cy - 5 * s, 10 * s, 8 * s, 16 * s, '#efe5d1', '#a69882', roofMain, lowPowerMode);
    }
    if (city.level >= 3) {
      drawIsometricBuilding(ctx, cx + 4 * s, cy - 7 * s, 7 * s, 6 * s, 21 * s, '#f3ebd8', '#b0a28c', '#c89b3c', lowPowerMode);
    }
  }
  drawIsometricBuilding(ctx, cx + 1 * s, cy + 7.5 * s, 8 * s, 6 * s, 8.5 * s, '#e5d8c0', '#9a8c76', roofAlt, lowPowerMode);

  // Waving faction or national flag mounted atop citadel (shifted cleanly left when landmark stands center)
  drawWavingFlag(
    ctx,
    monument ? cx - 15 * s : cx - 2 * s,
    monument ? cy - 11 * s : cy - (city.level >= 3 ? 22 : 16) * s,
    city.owner,
    Math.max(0.55, s * 1.15),
    t,
    false,
    city.countryId
  );

  // Facility tiny roof tag (Airfield only — ships are built in standalone Naval Ports)
  if (!compact && city.hasAirfield) {
    ctx.font = `bold ${Math.max(9, Math.round(10 * s))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#020617';
    ctx.fillText('✈', cx + 19 * s + 1, cy - 11 * s + 1);
    ctx.fillStyle = '#bae6fd';
    ctx.fillText('✈', cx + 19 * s, cy - 11 * s);
  }

  // City Plaque & HP Pill
  const plaqueY = cy + (hasOccupyingUnit ? 26 : 16) * s;

  if (!compact) {
    const pillW = Math.max(44, 52 * s);
    const pillH = Math.max(14, 16 * s);
    ctx.fillStyle = 'rgba(6, 13, 25, 0.92)';
    ctx.strokeStyle = isSelected
      ? '#fde047'
      : isPlayer
      ? 'rgba(56, 189, 248, 0.9)'
      : isAlly
      ? 'rgba(52, 211, 153, 0.9)'
      : isNeutral
      ? 'rgba(148, 163, 184, 0.72)'
      : 'rgba(248, 113, 113, 0.88)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(cx - pillW / 2, plaqueY - pillH / 2, pillW, pillH, pillH / 2);
    ctx.fill();
    ctx.stroke();

    const embR = pillH * 0.42;
    ctx.fillStyle = isPlayer
      ? '#0284c7'
      : isAlly
      ? '#059669'
      : isNeutral
      ? '#475569'
      : '#b91c1c';
    ctx.beginPath();
    ctx.arc(cx - pillW / 2 + embR + 2, plaqueY, embR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.max(8, Math.round(9 * s))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(city.isObjective ? '★' : isAlly ? '✚' : isNeutral ? '•' : '■', cx - pillW / 2 + embR + 2, plaqueY + 0.5);

    ctx.fillStyle = '#f8fafc';
    ctx.font = `bold ${Math.max(9.5, Math.round(11 * s))}px monospace`;
    ctx.fillText(`${city.hp}`, cx + 6 * s, plaqueY + 0.5);
  }

  // City / Country Name dark glass caption
  const labelText =
    city.countryName && !compact
      ? `${city.name} (${city.countryName})`
      : city.countryName && compact
      ? city.countryName
      : city.name;
  const nameY = compact ? cy + 12 : plaqueY + Math.max(14, 16 * s) * 0.85 + 3 * s;
  const labelFontSize = compact ? 8.5 : Math.max(9.5, Math.round(10.5 * s));
  ctx.font = `bold ${labelFontSize}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const nw =
    (lowPowerMode ? labelText.length * labelFontSize * 0.58 : ctx.measureText(labelText).width) +
    (compact ? 8 : 12);
  ctx.fillStyle = 'rgba(5, 11, 22, 0.88)';
  ctx.beginPath();
  ctx.roundRect(cx - nw / 2, nameY - 6.5, nw, compact ? 12 : 14, 4);
  ctx.fill();
  ctx.fillStyle = isPlayer
    ? '#7dd3fc'
    : isAlly
    ? '#6ee7b7'
    : isNeutral
    ? '#cbd5e1'
    : city.isObjective
    ? '#fde047'
    : '#fca5a5';
  ctx.fillText(labelText, cx, nameY + 0.5);

  if (!compact && !hasOccupyingUnit) {
    const starsStr = '★'.repeat(city.level);
    ctx.font = `bold ${Math.max(8, Math.round(8.5 * s))}px sans-serif`;
    ctx.fillStyle = '#facc15';
    ctx.fillText(starsStr, cx, nameY + 11);
  }

  if (!compact && monument && (size >= 29 || isSelected)) {
    const monY = nameY + (!hasOccupyingUnit ? 22 : 12);
    const monText = `🏛 ${monument.name}`;
    const monFont = Math.max(8, Math.round(8.8 * s));
    ctx.font = `bold ${monFont}px sans-serif`;
    const mw =
      (lowPowerMode ? monText.length * monFont * 0.56 : ctx.measureText(monText).width) + 10;
    ctx.fillStyle = 'rgba(20, 14, 4, 0.85)';
    ctx.beginPath();
    ctx.roundRect(cx - mw / 2, monY - 5.5, mw, 11.5, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.fillText(monText, cx, monY + 0.5);
  }

  ctx.textBaseline = 'alphabetic';
  ctx.restore();
}

// =========================================================================
// 2.5D OIL BASES & REFINERIES (BASES PETROLERAS — DERRICK, PUMPJACK & TANKS)
// =========================================================================

function drawOilBase25D(
  ctx: CanvasRenderingContext2D,
  oilBase: WcOilBase,
  cx: number,
  cy: number,
  size: number,
  isSelected: boolean,
  hasOccupyingUnit: boolean,
  t: number,
  lowPowerMode = false
): void {
  const s = size / 42;
  const isPlayer = oilBase.owner === 'player';
  const isAlly = oilBase.owner === 'ally';
  const isNeutral = oilBase.owner === 'neutral';
  const compact = size < 24;

  // Globe strategic diamond marker when zoomed all the way out
  if (size < 14) {
    ctx.save();
    const r = Math.max(2.6, size * (oilBase.level >= 3 ? 0.34 : 0.27));
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = isPlayer
      ? '#0ea5e9'
      : isAlly
      ? '#10b981'
      : isNeutral
      ? '#f59e0b'
      : '#e11d48';
    ctx.strokeStyle = isSelected ? '#fef08a' : '#fef3c7';
    ctx.lineWidth = isSelected ? 1.8 : 1;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.strokeRect(-r, -r, r * 2, r * 2);
    ctx.restore();
    return;
  }

  ctx.save();

  // Industrial concrete tarmac pad & subtle faction rim
  ctx.fillStyle = isPlayer
    ? 'rgba(56, 189, 248, 0.24)'
    : isAlly
    ? 'rgba(16, 185, 129, 0.24)'
    : isNeutral
    ? 'rgba(245, 158, 11, 0.22)'
    : 'rgba(244, 63, 94, 0.24)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 5 * s, 23 * s, 12.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = Math.max(0.8, 1.1 * s);
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4 * s, 18 * s, 9.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Selected golden corner brackets
  if (isSelected) {
    const bw = 22 * s;
    const bh = 13 * s;
    const arm = 7 * s;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = Math.max(1.5, 2.3 * s);
    ctx.beginPath();
    ctx.moveTo(cx - bw, cy + bh - arm);
    ctx.lineTo(cx - bw, cy + bh);
    ctx.lineTo(cx - bw + arm, cy + bh);
    ctx.moveTo(cx + bw - arm, cy + bh);
    ctx.lineTo(cx + bw, cy + bh);
    ctx.lineTo(cx + bw, cy + bh - arm);
    ctx.stroke();
  }

  // Left: Cylindrical White/Steel Crude Storage Tank(s) with red hazard band
  const drawCrudeTank = (tx: number, ty: number, tr: number, th: number) => {
    const bodyGrad = ctx.createLinearGradient(tx - tr, ty, tx + tr, ty);
    bodyGrad.addColorStop(0, '#94a3b8');
    bodyGrad.addColorStop(0.45, '#f1f5f9');
    bodyGrad.addColorStop(1, '#475569');
    ctx.fillStyle = bodyGrad;
    ctx.fillRect(tx - tr, ty - th, tr * 2, th);
    // Red oil stripe
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(tx - tr, ty - th * 0.58, tr * 2, Math.max(1.4, th * 0.22));
    // Bottom & top elliptical lids
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.ellipse(tx, ty, tr, tr * 0.45, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = Math.max(0.7, 0.9 * s);
    ctx.beginPath();
    ctx.ellipse(tx, ty - th, tr, tr * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };

  drawCrudeTank(cx - 10 * s, cy + 4 * s, 5.2 * s, 8.5 * s);
  if (oilBase.level >= 2) {
    drawCrudeTank(cx - 3.5 * s, cy + 6.5 * s, 4.4 * s, 6.8 * s);
  }

  // Center-Right: Tall Steel Lattice Oil Derrick Tower (Torre Petrolera)
  const dx = cx + 3.5 * s;
  const baseY = cy + 4 * s;
  const topY = cy - (oilBase.level >= 3 ? 21 : 17) * s;
  const baseHalfW = 5.4 * s;
  const topHalfW = 1.6 * s;

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(1.2, 2 * s);
  ctx.beginPath();
  ctx.moveTo(dx - baseHalfW, baseY);
  ctx.lineTo(dx - topHalfW, topY);
  ctx.lineTo(dx + topHalfW, topY);
  ctx.lineTo(dx + baseHalfW, baseY);
  ctx.stroke();

  // Steel metallic cross-bracing
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = Math.max(0.8, 1.15 * s);
  ctx.beginPath();
  ctx.moveTo(dx - baseHalfW, baseY);
  ctx.lineTo(dx - topHalfW, topY);
  ctx.moveTo(dx + baseHalfW, baseY);
  ctx.lineTo(dx + topHalfW, topY);
  const steps = 3;
  for (let i = 0; i < steps; i++) {
    const f0 = i / steps;
    const f1 = (i + 1) / steps;
    const y0 = baseY + (topY - baseY) * f0;
    const y1 = baseY + (topY - baseY) * f1;
    const w0 = baseHalfW + (topHalfW - baseHalfW) * f0;
    const w1 = baseHalfW + (topHalfW - baseHalfW) * f1;
    ctx.moveTo(dx - w0, y0);
    ctx.lineTo(dx + w1, y1);
    ctx.moveTo(dx + w0, y0);
    ctx.lineTo(dx - w1, y1);
  }
  ctx.stroke();

  // Crown pulley block atop derrick
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(dx - 2.3 * s, topY - 1.5 * s, 4.6 * s, 2.2 * s);

  // Far-Right: Animated Rocking Pumpjack ("Caballito Petrolero")
  const px = cx + 13 * s;
  const py = cy + 4.5 * s;
  const rock = Math.sin(t * 2.8 + oilBase.col * 0.7) * 0.28;
  // A-frame fulcrum
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = Math.max(1.2, 1.7 * s);
  ctx.beginPath();
  ctx.moveTo(px - 2.8 * s, py);
  ctx.lineTo(px, py - 7.5 * s);
  ctx.lineTo(px + 2.8 * s, py);
  ctx.stroke();

  // Rocking beam & horsehead
  ctx.save();
  ctx.translate(px, py - 7.5 * s);
  ctx.rotate(rock);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = Math.max(1.4, 2.1 * s);
  ctx.beginPath();
  ctx.moveTo(-6 * s, 0);
  ctx.lineTo(5 * s, 0);
  ctx.stroke();
  // Curved horsehead
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(-5.8 * s, 0.6 * s, 2.4 * s, -Math.PI * 0.5, Math.PI * 0.55, true);
  ctx.fill();
  ctx.restore();

  // Level 3 Refinery Flare Stack with flickering orange flame
  if (oilBase.level >= 3) {
    const fx = cx - 15 * s;
    const fy = cy + 1 * s;
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = Math.max(1.1, 1.6 * s);
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx, fy - 14 * s);
    ctx.stroke();
    const flicker = 0.8 + Math.sin(t * 14 + oilBase.row) * 0.25;
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.ellipse(fx, fy - 15.5 * s, 2.2 * s * flicker, 3.6 * s * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(fx, fy - 14.8 * s, 1.2 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Faction flag mounted near derrick
  drawWavingFlag(
    ctx,
    cx - 9.5 * s,
    cy - 10 * s,
    oilBase.owner,
    Math.max(0.45, s * 0.85),
    t,
    false,
    oilBase.countryId
  );

  // Oil Yield Pill (+XX Petróleo/t)
  if (!hasOccupyingUnit) {
    const pillY = cy + 13 * s;
    const pillW = compact ? 30 : Math.max(38, 44 * s);
    const pillH = compact ? 12 : Math.max(13, 15 * s);

    ctx.fillStyle = 'rgba(28, 7, 12, 0.92)';
    ctx.strokeStyle = isPlayer
      ? '#38bdf8'
      : isAlly
      ? '#34d399'
      : isNeutral
      ? '#f59e0b'
      : '#fb7185';
    ctx.lineWidth = Math.max(1, 1.3 * s);
    ctx.beginPath();
    ctx.roundRect(cx - pillW / 2, pillY - pillH / 2, pillW, pillH, pillH / 2);
    ctx.fill();
    ctx.stroke();

    // Mini red oil barrel icon inside pill
    const bx = cx - pillW / 2 + 6.5;
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(bx - 2.5, pillY - 3.5, 5, 7);
    ctx.fillStyle = '#fca5a5';
    ctx.fillRect(bx - 2.5, pillY - 1.2, 5, 1.2);
    ctx.fillRect(bx - 2.5, pillY + 1.2, 5, 1.2);

    ctx.fillStyle = '#fef3c7';
    ctx.font = `bold ${compact ? 8.5 : Math.max(9.5, Math.round(10.5 * s))}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`+${oilBase.oilPerTurn}`, cx + 4.5, pillY + 0.5);

    if (!compact) {
      const nameY = pillY + pillH * 0.9 + 2 * s;
      ctx.font = `bold ${Math.max(8.5, Math.round(9.5 * s))}px sans-serif`;
      const nw = oilBase.name.length * 5.4 + 10;
      ctx.fillStyle = 'rgba(15, 7, 10, 0.86)';
      ctx.beginPath();
      ctx.roundRect(cx - nw / 2, nameY - 6, nw, 12, 4);
      ctx.fill();
      ctx.fillStyle = '#fdba74';
      ctx.fillText(oilBase.name, cx, nameY + 0.5);
    }
  }

  ctx.textBaseline = 'alphabetic';
  ctx.restore();
}

// =========================================================================
// 2.5D NAVAL PORTS & SHIPYARDS (PUERTOS NAVALES — PIERS, CRANE & LIGHTHOUSE)
// =========================================================================

function drawPort25D(
  ctx: CanvasRenderingContext2D,
  port: WcPort,
  cx: number,
  cy: number,
  size: number,
  isSelected: boolean,
  hasOccupyingUnit: boolean,
  t: number
): void {
  const s = size / 42;
  const isPlayer = port.owner === 'player';
  const isAlly = port.owner === 'ally';
  const isNeutral = port.owner === 'neutral';
  const compact = size < 24;

  // Strategic zoomed-out circular naval beacon
  if (size < 14) {
    ctx.save();
    const r = Math.max(2.7, size * (port.level >= 2 ? 0.34 : 0.28));
    ctx.fillStyle = isPlayer
      ? '#0284c7'
      : isAlly
      ? '#059669'
      : isNeutral
      ? '#64748b'
      : '#dc2626';
    ctx.strokeStyle = isSelected ? '#fef08a' : '#7dd3fc';
    ctx.lineWidth = isSelected ? 2 : 1.15;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.save();

  // Animated gentle harbor water ripples around the docks
  const rippleR = (19 + Math.sin(t * 2.2 + port.col) * 1.4) * s;
  ctx.strokeStyle = isPlayer
    ? 'rgba(56, 189, 248, 0.45)'
    : isAlly
    ? 'rgba(52, 211, 153, 0.42)'
    : isNeutral
    ? 'rgba(148, 163, 184, 0.36)'
    : 'rgba(248, 113, 113, 0.42)';
  ctx.lineWidth = Math.max(1, 1.4 * s);
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4 * s, rippleR * 1.15, rippleR * 0.62, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Selected golden brackets
  if (isSelected) {
    const bw = 22 * s;
    const bh = 13 * s;
    const arm = 7 * s;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = Math.max(1.5, 2.3 * s);
    ctx.beginPath();
    ctx.moveTo(cx - bw, cy + bh - arm);
    ctx.lineTo(cx - bw, cy + bh);
    ctx.lineTo(cx - bw + arm, cy + bh);
    ctx.moveTo(cx + bw - arm, cy + bh);
    ctx.lineTo(cx + bw, cy + bh);
    ctx.lineTo(cx + bw, cy + bh - arm);
    ctx.stroke();
  }

  // Concrete Breakwater & Main Dock Quay (U-shaped shipyard basin)
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(cx - 17 * s, cy + 2 * s, 34 * s, 6 * s);
  ctx.fillStyle = '#94a3b8';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(0.8, 1.1 * s);
  ctx.beginPath();
  ctx.roundRect(cx - 17 * s, cy - 1 * s, 34 * s, 6.2 * s, 2 * s);
  ctx.fill();
  ctx.stroke();

  // Twin jutting wooden/steel drydock piers
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(cx - 13 * s, cy + 4.5 * s, 5.5 * s, 6.5 * s);
  ctx.fillRect(cx + 7.5 * s, cy + 4.5 * s, 5.5 * s, 6.5 * s);
  ctx.strokeStyle = '#334155';
  ctx.strokeRect(cx - 13 * s, cy + 4.5 * s, 5.5 * s, 6.5 * s);
  ctx.strokeRect(cx + 7.5 * s, cy + 4.5 * s, 5.5 * s, 6.5 * s);

  // Left: Shipyard Warehouse / Naval Drydock Hangar
  const hx = cx - 14 * s;
  const hy = cy - 9.5 * s;
  ctx.fillStyle = '#475569';
  ctx.fillRect(hx, hy + 2.5 * s, 12 * s, 7.5 * s);
  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.moveTo(hx - 1 * s, hy + 2.5 * s);
  ctx.lineTo(hx + 6 * s, hy - 1.5 * s);
  ctx.lineTo(hx + 13 * s, hy + 2.5 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.stroke();
  // Hangar doors
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(hx + 2 * s, hy + 5 * s, 3.2 * s, 5 * s);
  ctx.fillRect(hx + 6.8 * s, hy + 5 * s, 3.2 * s, 5 * s);

  // Center-Right: Yellow Industrial Shipyard Gantry Crane
  const gx = cx + 3.5 * s;
  const gy = cy + 0.5 * s;
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = Math.max(1.3, 2 * s);
  ctx.beginPath();
  ctx.moveTo(gx - 3 * s, gy);
  ctx.lineTo(gx - 1 * s, gy - 14 * s);
  ctx.lineTo(gx + 1.5 * s, gy - 14 * s);
  ctx.lineTo(gx + 3 * s, gy);
  // Diagonal crane jib boom
  ctx.moveTo(gx + 0.5 * s, gy - 12 * s);
  ctx.lineTo(gx + 11 * s, gy - 18.5 * s);
  ctx.moveTo(gx + 0.5 * s, gy - 14 * s);
  ctx.lineTo(gx - 5 * s, gy - 14.5 * s);
  ctx.stroke();
  // Hanging crane hook cable
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = Math.max(0.7, 1 * s);
  ctx.beginPath();
  ctx.moveTo(gx + 10.5 * s, gy - 18 * s);
  ctx.lineTo(gx + 10.5 * s, gy - 8 * s);
  ctx.stroke();

  // Level 2 Heavy Naval Base: Coastal Striped Lighthouse with pulsing beacon
  if (port.level >= 2) {
    const lx = cx + 13.5 * s;
    const ly = cy + 0.5 * s;
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(0.7, 0.9 * s);
    ctx.beginPath();
    ctx.moveTo(lx - 2.6 * s, ly);
    ctx.lineTo(lx - 1.5 * s, ly - 13 * s);
    ctx.lineTo(lx + 1.5 * s, ly - 13 * s);
    ctx.lineTo(lx + 2.6 * s, ly);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Red stripes
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(lx - 2.1 * s, ly - 5 * s, 4.2 * s, 2.4 * s);
    ctx.fillRect(lx - 1.7 * s, ly - 10 * s, 3.4 * s, 2.2 * s);
    // Glowing beacon lamp
    const pulse = 0.6 + 0.4 * Math.sin(t * 4.5 + port.row);
    ctx.fillStyle = `rgba(254, 240, 138, ${0.45 * pulse})`;
    ctx.beginPath();
    ctx.arc(lx, ly - 14 * s, 4.8 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(lx, ly - 14 * s, 1.8 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Waving faction flag on the pier
  drawWavingFlag(
    ctx,
    cx - 8 * s,
    cy - 11.5 * s,
    port.owner,
    Math.max(0.45, s * 0.88),
    t,
    false,
    port.countryId
  );

  // Naval Port Pill Badge & Caption
  if (!hasOccupyingUnit) {
    const pillY = cy + 14.5 * s;
    const pillW = compact ? 28 : Math.max(40, 46 * s);
    const pillH = compact ? 12 : Math.max(13, 15 * s);

    ctx.fillStyle = 'rgba(6, 20, 38, 0.92)';
    ctx.strokeStyle = isSelected
      ? '#fef08a'
      : isPlayer
      ? '#38bdf8'
      : isAlly
      ? '#34d399'
      : isNeutral
      ? '#94a3b8'
      : '#fb7185';
    ctx.lineWidth = Math.max(1, 1.35 * s);
    ctx.beginPath();
    ctx.roundRect(cx - pillW / 2, pillY - pillH / 2, pillW, pillH, pillH / 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#7dd3fc';
    ctx.font = `bold ${compact ? 8.5 : Math.max(9.5, Math.round(10.5 * s))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(compact ? '⚓' : `⚓ Nv.${port.level}`, cx, pillY + 0.5);

    if (!compact) {
      const nameY = pillY + pillH * 0.9 + 2 * s;
      ctx.font = `bold ${Math.max(8.5, Math.round(9.5 * s))}px sans-serif`;
      const nw = port.name.length * 5.4 + 10;
      ctx.fillStyle = 'rgba(4, 15, 30, 0.88)';
      ctx.beginPath();
      ctx.roundRect(cx - nw / 2, nameY - 6, nw, 12, 4);
      ctx.fill();
      ctx.fillStyle = isPlayer
        ? '#7dd3fc'
        : isAlly
        ? '#6ee7b7'
        : isNeutral
        ? '#cbd5e1'
        : '#fca5a5';
      ctx.fillText(port.name, cx, nameY + 0.5);
    }
  }

  ctx.textBaseline = 'alphabetic';
  ctx.restore();
}

// =========================================================================
// 2.5D TACTICAL FORTIFICATIONS (BÚNKERES, MINAS, CAÑONES COSTEROS, ANTIAÉREOS, FORTALEZAS Y RADAR)
// =========================================================================

function drawFortification25D(
  ctx: CanvasRenderingContext2D,
  fort: WcFortification,
  cx: number,
  cy: number,
  size: number,
  isSelected: boolean,
  hasOccupyingUnit: boolean,
  isOcean: boolean,
  t: number
): void {
  if (fort.hp <= 0) return;
  const s = size / 42;
  const isPlayer = fort.owner === 'player';
  const isAlly = fort.owner === 'ally';
  const isNeutral = fort.owner === 'neutral';
  const compact = size < 24;
  const def = WC_FORTIFICATIONS[fort.type];

  // Strategic zoomed-out octagonal bastion / mine marker
  if (size < 13) {
    ctx.save();
    const r = Math.max(2.3, size * (fort.type === 'land_fort' ? 0.32 : 0.25));
    ctx.fillStyle = isPlayer
      ? '#38bdf8'
      : isAlly
      ? '#34d399'
      : isNeutral
      ? '#94a3b8'
      : '#f43f5e';
    ctx.strokeStyle = isSelected ? '#fef08a' : '#0f172a';
    ctx.lineWidth = isSelected ? 1.8 : 1;
    ctx.beginPath();
    if (fort.type === 'landmine') {
      ctx.arc(cx, cy, r * 0.85, 0, Math.PI * 2);
    } else {
      ctx.rect(cx - r, cy - r, r * 2, r * 2);
    }
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.save();
  // Shift slightly when a garrisoned unit occupies the same hex so both the fortification and the unit remain clearly visible
  const ox = hasOccupyingUnit ? cx - 6 * s : cx;
  const oy = hasOccupyingUnit ? cy + 4 * s : cy;

  // Faction tactical perimeter glow
  ctx.fillStyle = isPlayer
    ? 'rgba(56, 189, 248, 0.24)'
    : isAlly
    ? 'rgba(16, 185, 129, 0.24)'
    : 'rgba(244, 63, 94, 0.24)';
  ctx.beginPath();
  ctx.ellipse(ox, oy + 4.5 * s, 22 * s, 11.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Isometric Hexagonal Diorama Plinth Base (on land hexes — matches reference image plinth)
  if (!isOcean) {
    const pw = 19.5 * s;
    const ph = 9.5 * s;
    const pd = 2.6 * s;
    const py0 = oy + 3.5 * s;

    // 3D beveled front-left and front-right plinth edges
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(ox - pw, py0);
    ctx.lineTo(ox - pw * 0.48, py0 + ph);
    ctx.lineTo(ox - pw * 0.48, py0 + ph + pd);
    ctx.lineTo(ox - pw, py0 + pd);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(ox - pw * 0.48, py0 + ph);
    ctx.lineTo(ox + pw * 0.48, py0 + ph);
    ctx.lineTo(ox + pw * 0.48, py0 + ph + pd);
    ctx.lineTo(ox - pw * 0.48, py0 + ph + pd);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(ox + pw * 0.48, py0 + ph);
    ctx.lineTo(ox + pw, py0);
    ctx.lineTo(ox + pw, py0 + pd);
    ctx.lineTo(ox + pw * 0.48, py0 + ph + pd);
    ctx.closePath();
    ctx.fill();

    // Top turf / concrete surface of hexagonal plinth
    ctx.fillStyle = fort.type === 'coastal_gun' ? '#475569' : '#4d5e34';
    ctx.strokeStyle = isPlayer
      ? 'rgba(125, 211, 252, 0.65)'
      : isAlly
      ? 'rgba(110, 231, 183, 0.65)'
      : 'rgba(252, 165, 165, 0.65)';
    ctx.lineWidth = Math.max(0.8, 1.05 * s);
    ctx.beginPath();
    ctx.moveTo(ox - pw, py0);
    ctx.lineTo(ox - pw * 0.48, py0 - ph * 0.82);
    ctx.lineTo(ox + pw * 0.48, py0 - ph * 0.82);
    ctx.lineTo(ox + pw, py0);
    ctx.lineTo(ox + pw * 0.48, py0 + ph);
    ctx.lineTo(ox - pw * 0.48, py0 + ph);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Golden selection corner brackets
  if (isSelected) {
    const bw = 21.5 * s;
    const bh = 13 * s;
    const arm = 7 * s;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = Math.max(1.5, 2.3 * s);
    ctx.beginPath();
    ctx.moveTo(ox - bw, oy + bh - arm);
    ctx.lineTo(ox - bw, oy + bh);
    ctx.lineTo(ox - bw + arm, oy + bh);
    ctx.moveTo(ox + bw - arm, oy + bh);
    ctx.lineTo(ox + bw, oy + bh);
    ctx.lineTo(ox + bw, oy + bh - arm);
    ctx.stroke();
  }

  const dir = isPlayer || isAlly ? 1 : -1;

  if (fort.type === 'landmine') {
    // 1. CAMPO DE MINAS (Sandbag Wall + Barbed Wire + Skull Danger Sign + 4 Olive Mines with Red Caps)
    if (isOcean) {
      const mines: Array<[number, number, number]> = [
        [-9, 1, 1],
        [8, 2.5, 0.9],
        [0, -4.5, 0.95],
      ];
      for (const [mx, my, mk] of mines) {
        const bob = Math.sin(t * 2.6 + mx) * 1.1 * s;
        const px = ox + mx * s;
        const py = oy + my * s + bob;
        const mr = 4.8 * s * mk;
        ctx.fillStyle = '#3f6212';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = Math.max(0.8, 1 * s);
        ctx.beginPath();
        ctx.arc(px, py, mr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Glowing red pressure cap & contact horns
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(px, py - 0.8 * s, mr * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = Math.max(1, 1.35 * s);
        for (const ang of [-2.4, -1.57, -0.7, 0.15, 3.0]) {
          ctx.beginPath();
          ctx.moveTo(px + Math.cos(ang) * mr * 0.85, py + Math.sin(ang) * mr * 0.85);
          ctx.lineTo(px + Math.cos(ang) * mr * 1.42, py + Math.sin(ang) * mr * 1.42);
          ctx.stroke();
        }
      }
    } else {
      // Sandbag parapet on left
      ctx.fillStyle = '#c2a675';
      ctx.strokeStyle = '#3e2f1c';
      ctx.lineWidth = Math.max(0.7, 0.9 * s);
      ctx.beginPath();
      ctx.roundRect(ox - 14.5 * s, oy - 1 * s, 6.5 * s, 2.8 * s, 1.2 * s);
      ctx.roundRect(ox - 9 * s, oy - 2.4 * s, 6.5 * s, 2.8 * s, 1.2 * s);
      ctx.roundRect(ox - 12.5 * s, oy - 3.6 * s, 6.5 * s, 2.6 * s, 1.2 * s);
      ctx.fill();
      ctx.stroke();

      // Barbed wire wooden X-stakes & wire coil
      ctx.strokeStyle = '#5c4028';
      ctx.lineWidth = Math.max(1, 1.4 * s);
      ctx.beginPath();
      ctx.moveTo(ox - 11 * s, oy - 2.5 * s);
      ctx.lineTo(ox - 8 * s, oy - 8.5 * s);
      ctx.moveTo(ox - 8 * s, oy - 2.5 * s);
      ctx.lineTo(ox - 11 * s, oy - 8.5 * s);
      ctx.moveTo(ox + 9.5 * s, oy + 0.5 * s);
      ctx.lineTo(ox + 12.5 * s, oy - 5.5 * s);
      ctx.moveTo(ox + 12.5 * s, oy + 0.5 * s);
      ctx.lineTo(ox + 9.5 * s, oy - 5.5 * s);
      ctx.stroke();

      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = Math.max(0.7, 0.95 * s);
      ctx.beginPath();
      ctx.moveTo(ox - 9.5 * s, oy - 6.2 * s);
      ctx.lineTo(ox + 11 * s, oy - 3.2 * s);
      ctx.stroke();

      // 4 Olive-Green Cylindrical Anti-Tank Mines with Glowing Red Pressure Caps
      const discs: Array<[number, number, number]> = [
        [-4.5, 4.5, 1],
        [1.5, 1.5, 0.92],
        [1.2, 6.8, 0.96],
        [7.5, 4.0, 0.94],
      ];
      for (const [dx, dy, dk] of discs) {
        const px = ox + dx * s;
        const py = oy + dy * s;
        ctx.fillStyle = '#4d7c0f';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = Math.max(0.75, 0.95 * s);
        ctx.beginPath();
        ctx.ellipse(px, py, 3.8 * s * dk, 1.9 * s * dk, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Pulsing red pressure button
        const pulse = 0.72 + 0.28 * Math.sin(t * 4.5 + dx);
        ctx.fillStyle = `rgba(239, 68, 68, ${pulse})`;
        ctx.beginPath();
        ctx.ellipse(px, py - 0.4 * s, 1.65 * s * dk, 0.85 * s * dk, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // White & Red Triangular Skull Warning Sign on Post
      ctx.strokeStyle = '#78553a';
      ctx.lineWidth = Math.max(1, 1.4 * s);
      ctx.beginPath();
      ctx.moveTo(ox + 4.5 * s, oy - 4 * s);
      ctx.lineTo(ox + 4.5 * s, oy + 1.5 * s);
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = Math.max(1, 1.35 * s);
      ctx.beginPath();
      ctx.moveTo(ox + 4.5 * s, oy - 12.5 * s);
      ctx.lineTo(ox - 0.8 * s, oy - 4 * s);
      ctx.lineTo(ox + 9.8 * s, oy - 4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Skull dot inside triangle
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(ox + 4.5 * s, oy - 6.8 * s, 1.25 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (fort.type === 'bunker') {
    // 2. BÚNKER DE HORMIGÓN ARMADO (Faceted Concrete Pillbox + Glowing Warm Amber Slit + Czech Hedgehogs + Sandbags)
    // Two-tier faceted concrete wall
    const wallGrad = ctx.createLinearGradient(ox - 14 * s, oy, ox + 14 * s, oy);
    wallGrad.addColorStop(0, '#94a3b8');
    wallGrad.addColorStop(0.55, '#64748b');
    wallGrad.addColorStop(1, '#334155');
    ctx.fillStyle = wallGrad;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(0.9, 1.2 * s);
    ctx.beginPath();
    ctx.moveTo(ox - 13.5 * s, oy + 4 * s);
    ctx.lineTo(ox - 11.5 * s, oy - 5.5 * s);
    ctx.lineTo(ox - 4 * s, oy - 7.2 * s);
    ctx.lineTo(ox + 5 * s, oy - 7.2 * s);
    ctx.lineTo(ox + 12 * s, oy - 5.5 * s);
    ctx.lineTo(ox + 13.5 * s, oy + 4 * s);
    ctx.lineTo(ox + 6 * s, oy + 6 * s);
    ctx.lineTo(ox - 6 * s, oy + 6 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Beveled concrete dome cap
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(ox - 11 * s, oy - 5.5 * s);
    ctx.lineTo(ox - 6.5 * s, oy - 11 * s);
    ctx.lineTo(ox + 6.5 * s, oy - 11 * s);
    ctx.lineTo(ox + 11 * s, oy - 5.5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dark recessed firing slits + warm glowing amber-orange interior light (exact match to reference image!)
    ctx.fillStyle = '#090d16';
    ctx.fillRect(ox - 9.5 * s, oy - 2.8 * s, 7.5 * s, 2.8 * s);
    ctx.fillRect(ox - 0.5 * s, oy - 2.8 * s, 10.5 * s, 3 * s);
    const glow = 0.8 + 0.2 * Math.sin(t * 3.8 + fort.col);
    ctx.fillStyle = `rgba(245, 158, 11, ${glow})`;
    ctx.fillRect(ox + 1.2 * s, oy - 2.1 * s, 7 * s, 1.6 * s);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(ox + 2.5 * s, oy - 1.8 * s, 4.2 * s, 1 * s);

    // Front sandbags & wooden ammo crate
    ctx.fillStyle = '#c2a675';
    ctx.strokeStyle = '#3e2f1c';
    ctx.lineWidth = Math.max(0.7, 0.9 * s);
    ctx.beginPath();
    ctx.roundRect(ox - 15 * s, oy + 3.2 * s, 6.5 * s, 2.5 * s, 1 * s);
    ctx.roundRect(ox - 13.5 * s, oy + 1.2 * s, 6 * s, 2.3 * s, 1 * s);
    ctx.fill();
    ctx.stroke();

    // Dark steel Czech Hedgehogs (X anti-tank beams) in foreground
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = Math.max(1.3, 1.8 * s);
    ctx.beginPath();
    ctx.moveTo(ox - 2 * s, oy + 8.5 * s);
    ctx.lineTo(ox + 3 * s, oy + 2 * s);
    ctx.moveTo(ox + 3 * s, oy + 8.5 * s);
    ctx.lineTo(ox - 2 * s, oy + 2 * s);
    ctx.moveTo(ox - 14.5 * s, oy + 1 * s);
    ctx.lineTo(ox - 10 * s, oy - 5 * s);
    ctx.moveTo(ox - 10 * s, oy + 1 * s);
    ctx.lineTo(ox - 14.5 * s, oy - 5 * s);
    ctx.stroke();
  } else if (fort.type === 'coastal_gun') {
    // 3. CAÑÓN COSTERO NAVAL 280MM (Concrete Bastion + Guardrails + Rocky Shore + Armored Dual-Barrel Naval Turret)
    ctx.fillStyle = '#64748b';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(0.9, 1.2 * s);
    ctx.beginPath();
    ctx.moveTo(ox - 16 * s, oy + 5 * s);
    ctx.lineTo(ox - 12.5 * s, oy - 3.2 * s);
    ctx.lineTo(ox + 12.5 * s, oy - 3.2 * s);
    ctx.lineTo(ox + 16 * s, oy + 5 * s);
    ctx.lineTo(ox + 8 * s, oy + 7.2 * s);
    ctx.lineTo(ox - 8 * s, oy + 7.2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Safety guardrails along bastion top deck
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = Math.max(0.65, 0.85 * s);
    ctx.beginPath();
    ctx.moveTo(ox - 12.5 * s, oy - 3.2 * s);
    ctx.lineTo(ox - 12.5 * s, oy - 5.5 * s);
    ctx.lineTo(ox + 12.5 * s, oy - 5.5 * s);
    ctx.lineTo(ox + 12.5 * s, oy - 3.2 * s);
    ctx.stroke();

    // Twin Heavy 280mm Naval Gun Barrels
    ctx.save();
    ctx.translate(ox + dir * 2 * s, oy - 7.5 * s);
    ctx.scale(dir, 1);
    ctx.rotate(-0.3);
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(0.8, 1 * s);
    ctx.fillRect(1 * s, -3.5 * s, 19.5 * s, 2.3 * s);
    ctx.strokeRect(1 * s, -3.5 * s, 19.5 * s, 2.3 * s);
    ctx.fillStyle = '#475569';
    ctx.fillRect(3 * s, -0.5 * s, 19.5 * s, 2.3 * s);
    ctx.strokeRect(3 * s, -0.5 * s, 19.5 * s, 2.3 * s);
    ctx.restore();

    // Faceted Armored Naval Turret House
    const cupGrad = ctx.createLinearGradient(ox - 9 * s, oy - 13 * s, ox + 9 * s, oy - 3 * s);
    cupGrad.addColorStop(0, '#cbd5e1');
    cupGrad.addColorStop(0.55, '#64748b');
    cupGrad.addColorStop(1, '#334155');
    ctx.fillStyle = cupGrad;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(0.9, 1.2 * s);
    ctx.beginPath();
    ctx.moveTo(ox - 9.5 * s, oy - 3.2 * s);
    ctx.lineTo(ox - 6.5 * s, oy - 11.5 * s);
    ctx.lineTo(ox + 6.5 * s, oy - 11.5 * s);
    ctx.lineTo(ox + 9.5 * s, oy - 3.2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Foreground coastal boulders & wooden crate
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.ellipse(ox - 8 * s, oy + 5.8 * s, 4.2 * s, 2.2 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#855832';
    ctx.fillRect(ox + 6 * s, oy + 3.2 * s, 4.5 * s, 3.4 * s);
  } else if (fort.type === 'aa_gun') {
    // 4. BATERÍA ANTIAÉREA FLAK 88MM (Curved Sandbag Ring + Cruciform Outriggers + Twin 88mm Skyward Barrels)
    if (!compact) {
      const pulse = 0.22 + 0.12 * Math.sin(t * 3.2 + fort.col);
      ctx.strokeStyle = isPlayer
        ? `rgba(56, 189, 248, ${pulse})`
        : isAlly
        ? `rgba(52, 211, 153, ${pulse})`
        : `rgba(248, 113, 113, ${pulse})`;
      ctx.lineWidth = Math.max(1, 1.3 * s);
      ctx.setLineDash([4 * s, 3 * s]);
      ctx.beginPath();
      ctx.ellipse(ox, oy + 2 * s, 24 * s, 13 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Curved Sandbag Emplacement Ring
    ctx.strokeStyle = '#b59867';
    ctx.lineWidth = Math.max(2.2, 3.2 * s);
    ctx.beginPath();
    ctx.ellipse(ox, oy + 3.2 * s, 15.5 * s, 6.5 * s, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Steel cruciform pedestal mount
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(0.8, 1 * s);
    ctx.beginPath();
    ctx.roundRect(ox - 8.5 * s, oy + 1.8 * s, 17 * s, 3.2 * s, 1 * s);
    ctx.fill();
    ctx.stroke();

    // High-angle skyward twin 88mm Flak barrels
    const sweep = Math.sin(t * 1.8 + fort.row) * 0.1;
    ctx.save();
    ctx.translate(ox, oy - 3 * s);
    ctx.scale(dir, 1);
    ctx.rotate(-0.68 + sweep);
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(0.75, 0.95 * s);
    ctx.fillRect(0, -3.4 * s, 19 * s, 2.0 * s);
    ctx.strokeRect(0, -3.4 * s, 19 * s, 2.0 * s);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(1.5 * s, -0.6 * s, 19 * s, 2.0 * s);
    ctx.strokeRect(1.5 * s, -0.6 * s, 19 * s, 2.0 * s);
    ctx.restore();

    // Armored Flak Gunner Shield
    ctx.fillStyle = '#64748b';
    ctx.strokeStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(ox - 5.5 * s, oy + 3 * s);
    ctx.lineTo(ox - 4 * s, oy - 7 * s);
    ctx.lineTo(ox + 4 * s, oy - 7 * s);
    ctx.lineTo(ox + 5.5 * s, oy + 3 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (fort.type === 'land_fort') {
    // 5. FORTALEZA PESADA DE ARTILLERÍA (Sloped Concrete Citadel + Flanking Bastion Towers with Red/Gold Pennants + Twin Turret)
    ctx.fillStyle = '#64748b';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(1, 1.3 * s);
    ctx.beginPath();
    ctx.moveTo(ox - 17.5 * s, oy + 5 * s);
    ctx.lineTo(ox - 13 * s, oy - 3 * s);
    ctx.lineTo(ox + 13 * s, oy - 3 * s);
    ctx.lineTo(ox + 17.5 * s, oy + 5 * s);
    ctx.lineTo(ox + 10.5 * s, oy + 7.8 * s);
    ctx.lineTo(ox - 10.5 * s, oy + 7.8 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Left & right flanking square concrete bastion towers
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(ox - 15.5 * s, oy - 8.5 * s, 6.8 * s, 10.5 * s);
    ctx.strokeRect(ox - 15.5 * s, oy - 8.5 * s, 6.8 * s, 10.5 * s);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(ox + 8.7 * s, oy - 8.5 * s, 6.8 * s, 10.5 * s);
    ctx.strokeRect(ox + 8.7 * s, oy - 8.5 * s, 6.8 * s, 10.5 * s);

    // Red Pennant Flag on Left Tower & Gold Pennant Flag on Right Tower (matches reference image!)
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = Math.max(0.7, 0.9 * s);
    ctx.beginPath();
    ctx.moveTo(ox - 12 * s, oy - 8.5 * s);
    ctx.lineTo(ox - 12 * s, oy - 13.5 * s);
    ctx.moveTo(ox + 12 * s, oy - 8.5 * s);
    ctx.lineTo(ox + 12 * s, oy - 13 * s);
    ctx.stroke();

    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(ox - 12 * s, oy - 13.5 * s);
    ctx.lineTo(ox - 7.5 * s, oy - 12 * s);
    ctx.lineTo(ox - 12 * s, oy - 10.5 * s);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.moveTo(ox + 12 * s, oy - 13 * s);
    ctx.lineTo(ox + 16 * s, oy - 11.7 * s);
    ctx.lineTo(ox + 12 * s, oy - 10.4 * s);
    ctx.closePath();
    ctx.fill();

    // Central upper tier drum
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(ox - 8.5 * s, oy - 3 * s);
    ctx.lineTo(ox - 6.8 * s, oy - 10.5 * s);
    ctx.lineTo(ox + 6.8 * s, oy - 10.5 * s);
    ctx.lineTo(ox + 8.5 * s, oy - 3 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Heavy twin artillery barrels at summit
    ctx.save();
    ctx.translate(ox + dir * 1.5 * s, oy - 12 * s);
    ctx.scale(dir, 1);
    ctx.rotate(-0.24);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(1 * s, -3 * s, 16 * s, 2.1 * s);
    ctx.fillRect(3 * s, -0.3 * s, 16 * s, 2.1 * s);
    ctx.restore();

    // Top armored turret housing
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(ox - 5.2 * s, oy - 10.5 * s);
    ctx.lineTo(ox - 3.6 * s, oy - 14.5 * s);
    ctx.lineTo(ox + 3.6 * s, oy - 14.5 * s);
    ctx.lineTo(ox + 5.2 * s, oy - 10.5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (fort.type === 'radar_station') {
    // 6. ESTACIÓN DE RADAR Y MANDO (Olive Command Tent + Lattice Beacon Mast + 2-Story Lit Command Bunker + Parabolic Radar Dish)
    // Olive military command tent on left
    ctx.fillStyle = '#4d5e34';
    ctx.strokeStyle = '#1a2410';
    ctx.lineWidth = Math.max(0.8, 1 * s);
    ctx.beginPath();
    ctx.moveTo(ox - 15 * s, oy + 4.5 * s);
    ctx.lineTo(ox - 13.5 * s, oy - 0.5 * s);
    ctx.lineTo(ox - 9.5 * s, oy - 3.5 * s);
    ctx.lineTo(ox - 5.5 * s, oy - 0.5 * s);
    ctx.lineTo(ox - 4.5 * s, oy + 4.5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Steel lattice radio mast with blinking red beacon
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = Math.max(0.8, 1.1 * s);
    ctx.beginPath();
    ctx.moveTo(ox - 8.5 * s, oy - 1 * s);
    ctx.lineTo(ox - 7.3 * s, oy - 12.5 * s);
    ctx.lineTo(ox - 6.1 * s, oy - 1 * s);
    ctx.stroke();
    const blink = 0.65 + 0.35 * Math.sin(t * 5 + fort.row);
    ctx.fillStyle = `rgba(239, 68, 68, ${blink})`;
    ctx.beginPath();
    ctx.arc(ox - 7.3 * s, oy - 13.5 * s, 1.4 * s, 0, Math.PI * 2);
    ctx.fill();

    // Two-story reinforced concrete command bunker on right
    ctx.fillStyle = '#64748b';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(0.9, 1.2 * s);
    ctx.beginPath();
    ctx.roundRect(ox - 4 * s, oy - 2.5 * s, 18.5 * s, 7.5 * s, 1 * s);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#4d5e34';
    ctx.beginPath();
    ctx.roundRect(ox + 4 * s, oy - 7.2 * s, 8.5 * s, 4.7 * s, 0.8 * s);
    ctx.fill();
    ctx.stroke();

    // Glowing warm amber command windows
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(ox - 2 * s, oy - 0.5 * s, 4.2 * s, 2.2 * s);
    ctx.fillRect(ox + 3.5 * s, oy - 0.5 * s, 3.8 * s, 2.2 * s);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(ox + 5.8 * s, oy - 5.6 * s, 3.5 * s, 1.8 * s);

    // Rotating parabolic mesh radar dish on truss pedestal
    const dishTurn = Math.sin(t * 2.1 + fort.col) * 0.32;
    ctx.save();
    ctx.translate(ox + 0.5 * s, oy - 9.5 * s);
    ctx.rotate(-0.35 + dishTurn);
    ctx.strokeStyle = '#f8fafc';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.38)';
    ctx.lineWidth = Math.max(1.1, 1.5 * s);
    ctx.beginPath();
    ctx.ellipse(0, 0, 6.2 * s, 3.6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Feed horn
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = Math.max(0.8, 1.1 * s);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(2 * s, -4.5 * s);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(2 * s, -4.5 * s, 1.3 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Waving faction/national flag on non-mine fortifications (except land_fort which already has twin tower pennants)
  if (fort.type !== 'landmine' && fort.type !== 'land_fort') {
    drawWavingFlag(
      ctx,
      ox - 12 * s,
      oy - 10.5 * s,
      fort.owner,
      Math.max(0.42, s * 0.82),
      t,
      false,
      fort.countryId
    );
  }

  // Fortification HP & Ready-to-Fire Pill Badge (shown when no unit overlaps or when selected)
  if (!hasOccupyingUnit || isSelected) {
    const pillY = oy + 12.5 * s;
    const pillW = compact ? 30 : Math.max(40, 46 * s);
    const pillH = compact ? 11.5 : Math.max(13, 14.5 * s);

    ctx.fillStyle = 'rgba(6, 13, 25, 0.92)';
    ctx.strokeStyle = isSelected
      ? '#fef08a'
      : isPlayer
      ? '#38bdf8'
      : isAlly
      ? '#34d399'
      : '#fb7185';
    ctx.lineWidth = Math.max(1, 1.3 * s);
    ctx.beginPath();
    ctx.roundRect(ox - pillW / 2, pillY - pillH / 2, pillW, pillH, pillH / 2);
    ctx.fill();
    ctx.stroke();

    // Ready-to-fire green/amber indicator dot for player armed fortifications
    if (isPlayer && def.attack > 0 && !def.isMine) {
      ctx.fillStyle = fort.hasAttacked ? '#64748b' : '#4ade80';
      ctx.beginPath();
      ctx.arc(ox - pillW / 2 + 5.5, pillY, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#f8fafc';
    ctx.font = `bold ${compact ? 8 : Math.max(9, Math.round(10 * s))}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const labelStr = def.isMine ? '💣 MINA' : `🛡 ${fort.hp}`;
    ctx.fillText(labelStr, ox + (isPlayer && def.attack > 0 && !def.isMine ? 2.5 : 0), pillY + 0.5);
  }

  ctx.textBaseline = 'alphabetic';
  ctx.restore();
}

// =========================================================================
// 2.5D HIGH-DETAIL MINIATURE UNIT MODELS (Soldiers, Tanks, Artillery, Fleet)
// =========================================================================

function drawSmokeWisp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  t: number,
  seed: number,
  dark = false
): void {
  for (let i = 0; i < 3; i++) {
    const phase = (t * 0.85 + seed + i * 0.33) % 1;
    const px = x - phase * 9 * s + Math.sin(phase * 5 + i) * 1.6 * s;
    const py = y - phase * 11 * s;
    const r = (1.6 + phase * 3.1) * s;
    const alpha = (1 - phase) * (dark ? 0.42 : 0.28);
    ctx.fillStyle = dark ? `rgba(24, 30, 42, ${alpha})` : `rgba(203, 213, 225, ${alpha})`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFortificationSandbags(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  s: number
): void {
  ctx.save();
  // Defensive sandbag arc tucked around lower front perimeter of the unit
  const bags = [
    [-16, 4, -0.25],
    [-11, 7.5, -0.14],
    [-5.5, 9.5, -0.05],
    [0, 10, 0],
    [5.5, 9.5, 0.05],
    [11, 7.5, 0.14],
    [16, 4, 0.25],
  ];
  for (const [bx, by, rot] of bags) {
    ctx.save();
    ctx.translate(cx + bx * s, cy + by * s);
    ctx.rotate(rot);
    // Lower shaded bag
    ctx.fillStyle = '#8b7355';
    ctx.strokeStyle = '#3e2f1c';
    ctx.lineWidth = Math.max(0.7, 0.9 * s);
    ctx.beginPath();
    ctx.roundRect(-3.6 * s, -1.6 * s, 7.2 * s, 3.4 * s, 1.5 * s);
    ctx.fill();
    ctx.stroke();
    // Upper sunlit sandbag ridge
    ctx.fillStyle = '#cbb389';
    ctx.beginPath();
    ctx.roundRect(-3.1 * s, -3.1 * s, 6.2 * s, 2.5 * s, 1.2 * s);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawUnitBadgeGlyph(
  ctx: CanvasRenderingContext2D,
  type: WcUnit['type'],
  cx: number,
  cy: number,
  r: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (isInfantryUnit(type)) {
    // Crossed rifles / tactical chevron
    ctx.lineWidth = Math.max(1.1, r * 0.25);
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, r * 0.36);
    ctx.lineTo(r * 0.45, -r * 0.4);
    ctx.moveTo(r * 0.45, r * 0.36);
    ctx.lineTo(-r * 0.45, -r * 0.4);
    ctx.stroke();
    if (type === 'commando') {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, -r * 0.46, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'mech_infantry') {
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(-r * 0.4, r * 0.34, r * 0.8, r * 0.16);
    }
  } else if (isArmorUnit(type)) {
    // Mini tank hull + turret + cannon
    ctx.fillRect(-r * 0.56, r * 0.04, r * 1.12, r * 0.34);
    ctx.fillRect(-r * 0.32, -r * 0.3, r * 0.58, r * 0.34);
    ctx.lineWidth = Math.max(1.1, r * 0.22);
    ctx.beginPath();
    ctx.moveTo(r * 0.18, -r * 0.14);
    ctx.lineTo(r * 0.62, -r * 0.24);
    ctx.stroke();
    if (type === 'heavy_tank') {
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-r * 0.48, r * 0.42, r * 0.96, r * 0.14);
    }
  } else if (type === 'rocket_artillery') {
    // Triple diagonal MLRS rocket rails
    ctx.lineWidth = Math.max(1.1, r * 0.2);
    ctx.beginPath();
    for (const dy of [-0.26, 0.02, 0.3]) {
      ctx.moveTo(-r * 0.44, r * (dy + 0.18));
      ctx.lineTo(r * 0.46, r * (dy - 0.3));
    }
    ctx.stroke();
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.arc(r * 0.44, -r * 0.34, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (isArtilleryUnit(type)) {
    // Mini wheel + elevated gun tube
    ctx.lineWidth = Math.max(1.2, r * 0.26);
    ctx.beginPath();
    ctx.moveTo(-r * 0.35, r * 0.2);
    ctx.lineTo(r * 0.52, -r * 0.44);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-r * 0.05, r * 0.22, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    if (type === 'mobile_artillery') {
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-r * 0.46, r * 0.42, r * 0.92, r * 0.14);
    }
  } else {
    // Naval anchor / warship star emblem
    ctx.lineWidth = Math.max(1.1, r * 0.22);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.48);
    ctx.lineTo(0, r * 0.42);
    ctx.moveTo(-r * 0.34, -r * 0.16);
    ctx.lineTo(r * 0.34, -r * 0.16);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, r * 0.06, r * 0.42, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
}

function drawInfantrySquad(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  owner: WcFaction,
  s: number,
  t: number,
  countryId?: string,
  highDetail = true,
  variant: 'militia' | 'infantry' | 'assault_infantry' = 'infantry'
): void {
  const isPlayer = owner === 'player' || owner === 'ally';
  const activeMap = getActiveWorldCountryMap();
  const country = countryId ? activeMap[countryId] ?? WORLD_COUNTRY_MAP[countryId] : undefined;
  const isMilitia = variant === 'militia';
  const isAssault = variant === 'assault_infantry';

  const tunicMain = isMilitia
    ? isPlayer
      ? '#6b7280'
      : '#64748b'
    : isAssault
    ? isPlayer
      ? '#3f6212'
      : '#3b483f'
    : isPlayer
    ? '#4c6d45'
    : '#58606b';
  const tunicShade = isMilitia
    ? '#374151'
    : isAssault
    ? isPlayer
      ? '#1a2e05'
      : '#1f2924'
    : isPlayer
    ? '#2d4429'
    : '#323842';
  const trousers = isMilitia ? '#3f3f46' : isPlayer ? '#3b4e38' : '#3a404a';
  const helmetLight = isAssault ? (isPlayer ? '#4d7c0f' : '#3f4d43') : isPlayer ? '#638957' : '#4a535f';
  const helmetDark = isAssault ? '#1e293b' : isPlayer ? '#2f492b' : '#232931';
  const accentStripe = isPlayer ? '#93c5fd' : country ? country.colorHex : '#f87171';

  // Faction/Nation standard behind squad leader
  drawWavingFlag(ctx, cx + 1.5 * s, cy - 9.5 * s, owner, s * 0.92, t, false, countryId);

  // Militia deploys 2 reserve riflemen; Regular/Assault deploys 3-soldier tactical wedge
  const soldiers: Array<[number, number, number, number]> = isMilitia
    ? [
        [-7.5, 0.4, 0.94, 0.4],
        [7.5, 2.2, 1.0, 1.8],
      ]
    : [
        [-11.5, -0.5, 0.94, 0.4],
        [11.5, -0.2, 0.94, 1.9],
        [0, 3.8, 1.04, 0],
      ];

  for (const [ox, oy, k, phase] of soldiers) {
    const bob = Math.sin(t * 2.6 + phase + cx * 0.05) * 0.45 * s;
    const sx = cx + ox * s;
    const sy = cy + oy * s + bob;
    const sk = s * k;

    // Soft grounded shadow
    ctx.fillStyle = 'rgba(2, 6, 23, 0.48)';
    ctx.beginPath();
    ctx.ellipse(sx + 0.8 * sk, sy + 6.4 * sk, 5.4 * sk, 2.2 * sk, 0, 0, Math.PI * 2);
    ctx.fill();

    // Field backpack slung behind back (skipped on light Militia reserve troops)
    if (highDetail && !isMilitia) {
      ctx.fillStyle = isPlayer ? '#715b3e' : '#4b443b';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = Math.max(0.7, 0.85 * sk);
      ctx.beginPath();
      ctx.roundRect(sx - 5.2 * sk, sy - 9.2 * sk, 3.4 * sk, 6.2 * sk, 1.2 * sk);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isAssault ? '#4d7c0f' : '#9ca3af';
      ctx.beginPath();
      ctx.roundRect(sx - 5.4 * sk, sy - 10.2 * sk, 3.6 * sk, 1.5 * sk, 0.7 * sk);
      ctx.fill();
    }

    // Articulated trousers + combat boots
    ctx.strokeStyle = '#0f172a';
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(2.1, 2.9 * sk);
    ctx.beginPath();
    ctx.moveTo(sx - 1.6 * sk, sy - 1.2 * sk);
    ctx.lineTo(sx - 2.6 * sk, sy + 4.8 * sk);
    ctx.moveTo(sx + 1.6 * sk, sy - 1.2 * sk);
    ctx.lineTo(sx + 2.8 * sk, sy + 4.8 * sk);
    ctx.stroke();

    ctx.strokeStyle = trousers;
    ctx.lineWidth = Math.max(1.4, 2.0 * sk);
    ctx.beginPath();
    ctx.moveTo(sx - 1.6 * sk, sy - 1.2 * sk);
    ctx.lineTo(sx - 2.2 * sk, sy + 2.5 * sk);
    ctx.moveTo(sx + 1.6 * sk, sy - 1.2 * sk);
    ctx.lineTo(sx + 2.3 * sk, sy + 2.5 * sk);
    ctx.stroke();

    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.ellipse(sx - 2.4 * sk, sy + 5.2 * sk, 1.9 * sk, 1.1 * sk, 0, 0, Math.PI * 2);
    ctx.ellipse(sx + 3.0 * sk, sy + 5.2 * sk, 1.9 * sk, 1.1 * sk, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tunic / Combat Jacket
    const torsoGrad = ctx.createLinearGradient(sx - 4 * sk, sy - 9 * sk, sx + 4 * sk, sy);
    torsoGrad.addColorStop(0, tunicMain);
    torsoGrad.addColorStop(1, tunicShade);
    ctx.fillStyle = torsoGrad;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(0.8, 1.0 * sk);
    ctx.beginPath();
    ctx.moveTo(sx - 3.6 * sk, sy - 9.4 * sk);
    ctx.lineTo(sx + 3.6 * sk, sy - 9.4 * sk);
    ctx.lineTo(sx + 4.1 * sk, sy - 0.5 * sk);
    ctx.lineTo(sx - 4.1 * sk, sy - 0.5 * sk);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (highDetail) {
      ctx.fillStyle = '#3b2416';
      ctx.fillRect(sx - 3.8 * sk, sy - 3.6 * sk, 7.6 * sk, 1.4 * sk);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(sx - 0.7 * sk, sy - 3.6 * sk, 1.5 * sk, 1.3 * sk);
      if (isAssault) {
        // Assault ammo chest rig + stick grenades
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(sx - 3.2 * sk, sy - 7.8 * sk, 2.2 * sk, 2.8 * sk);
        ctx.fillRect(sx + 1.0 * sk, sy - 7.8 * sk, 2.2 * sk, 2.8 * sk);
        ctx.fillStyle = '#84cc16';
        ctx.fillRect(sx - 3.0 * sk, sy - 6.0 * sk, 1.2 * sk, 1.8 * sk);
      } else {
        ctx.strokeStyle = '#5c3c24';
        ctx.lineWidth = Math.max(0.7, 0.95 * sk);
        ctx.beginPath();
        ctx.moveTo(sx - 2.2 * sk, sy - 9.2 * sk);
        ctx.lineTo(sx - 1.2 * sk, sy - 3.6 * sk);
        ctx.moveTo(sx + 2.2 * sk, sy - 9.2 * sk);
        ctx.lineTo(sx + 1.2 * sk, sy - 3.6 * sk);
        ctx.stroke();
      }
      ctx.fillStyle = accentStripe;
      ctx.fillRect(sx - 3.4 * sk, sy - 9.1 * sk, 1.4 * sk, 1.1 * sk);
      ctx.fillRect(sx + 2.0 * sk, sy - 9.1 * sk, 1.4 * sk, 1.1 * sk);
    }

    // Face & Chin shadow
    ctx.fillStyle = '#e7bd9d';
    ctx.beginPath();
    ctx.arc(sx + 0.2 * sk, sy - 11.7 * sk, 2.35 * sk, 0, Math.PI * 2);
    ctx.fill();

    // Headgear: Garrison side-cap for Militia, M1/Stahlhelm for Regular & Camo Helmet+Goggles for Assault
    if (isMilitia) {
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(0.7, 0.85 * sk);
      ctx.beginPath();
      ctx.ellipse(sx + 0.2 * sk, sy - 13.7 * sk, 3.4 * sk, 1.55 * sk, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      const helmGrad = ctx.createLinearGradient(sx - 3 * sk, sy - 15 * sk, sx + 3 * sk, sy - 11 * sk);
      helmGrad.addColorStop(0, helmetLight);
      helmGrad.addColorStop(1, helmetDark);
      ctx.fillStyle = helmGrad;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(0.75, 0.9 * sk);
      ctx.beginPath();
      if (isPlayer) {
        ctx.arc(sx, sy - 12.2 * sk, 3.2 * sk, Math.PI * 1.04, -0.04 * Math.PI);
        ctx.lineTo(sx + 3.6 * sk, sy - 11.8 * sk);
        ctx.lineTo(sx - 3.6 * sk, sy - 11.8 * sk);
      } else {
        ctx.arc(sx, sy - 12.6 * sk, 3.0 * sk, Math.PI, 0);
        ctx.lineTo(sx + 3.8 * sk, sy - 11.2 * sk);
        ctx.lineTo(sx - 3.8 * sk, sy - 11.2 * sk);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (isAssault && highDetail) {
        // Tactical dust goggles strapped across helmet brow
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(sx - 2.1 * sk, sy - 13.2 * sk, 4.2 * sk, 1.15 * sk);
      }
    }

    // Weapon: Carbine (Militia), Bayonet Rifle (Infantry), Drum-Mag SMG (Assault)
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = Math.max(1.3, 1.8 * sk);
    ctx.beginPath();
    ctx.moveTo(sx - 3.6 * sk, sy - 3.5 * sk);
    ctx.lineTo(sx + (isAssault ? 6.2 : 7.2) * sk, sy - (isAssault ? 11.8 : 13.4) * sk);
    ctx.stroke();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = Math.max(0.6, 0.8 * sk);
    ctx.beginPath();
    ctx.moveTo(sx + 1.8 * sk, sy - 8.4 * sk);
    ctx.lineTo(sx + (isAssault ? 6.4 : 7.5) * sk, sy - (isAssault ? 12.0 : 13.8) * sk);
    ctx.stroke();
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = Math.max(1.3, 1.9 * sk);
    ctx.beginPath();
    ctx.moveTo(sx - 3.8 * sk, sy - 3.3 * sk);
    ctx.lineTo(sx + 2.4 * sk, sy - 9.0 * sk);
    ctx.stroke();

    if (isAssault) {
      // Distinctive PPSh/Tommy drum magazine under SMG
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 0.65 * sk;
      ctx.beginPath();
      ctx.arc(sx + 2.6 * sk, sy - 6.6 * sk, 1.75 * sk, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (!isMilitia && highDetail) {
      // Bayonet glint
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = Math.max(0.65, 0.85 * sk);
      ctx.beginPath();
      ctx.moveTo(sx + 6.8 * sk, sy - 13.0 * sk);
      ctx.lineTo(sx + 9.2 * sk, sy - 15.2 * sk);
      ctx.stroke();
    }

    ctx.fillStyle = '#e7bd9d';
    ctx.beginPath();
    ctx.arc(sx - 0.8 * sk, sy - 6.0 * sk, 1.15 * sk, 0, Math.PI * 2);
    ctx.arc(sx + 2.4 * sk, sy - 8.6 * sk, 1.1 * sk, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawArmoredCar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  owner: WcFaction,
  s: number,
  t: number,
  countryId?: string,
  highDetail = true,
  hpRatio = 1
): void {
  const isPlayer = owner === 'player' || owner === 'ally';
  const dir = isPlayer ? -1 : 1;
  const u = s * 0.98;
  drawWavingFlag(ctx, cx - dir * 7 * u, cy - 11 * u, owner, s * 0.84, t, false, countryId);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(dir, 1);

  ctx.fillStyle = 'rgba(2, 6, 23, 0.48)';
  ctx.beginPath();
  ctx.ellipse(0, 7.2 * u, 19.5 * u, 6.2 * u, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sloped 8x8 recon scout armored hull (Greyhound / Sd.Kfz.234 Puma)
  const hullGrad = ctx.createLinearGradient(0, -8 * u, 0, 4 * u);
  hullGrad.addColorStop(0, isPlayer ? '#7a9e52' : '#85909d');
  hullGrad.addColorStop(1, isPlayer ? '#3d5428' : '#434b57');
  ctx.fillStyle = hullGrad;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(0.9, 1.1 * u);
  ctx.beginPath();
  ctx.moveTo(-16.5 * u, 2.2 * u);
  ctx.lineTo(-14.2 * u, -5.8 * u);
  ctx.lineTo(10.8 * u, -6.2 * u);
  ctx.lineTo(17.8 * u, -1.2 * u);
  ctx.lineTo(16.2 * u, 3.0 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Four large rugged off-road rubber tires
  for (const wx of [-11.5, -3.8, 4.2, 11.8]) {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(wx * u, 4.8 * u, 3.45 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isPlayer ? '#6f9249' : '#717d8a';
    ctx.beginPath();
    ctx.arc(wx * u, 4.8 * u, 1.75 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(wx * u, 4.8 * u, 0.7 * u, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sleek recon turret + 20mm/50mm autocannon + whip antenna
  ctx.fillStyle = isPlayer ? '#8bb061' : '#96a1ae';
  ctx.beginPath();
  ctx.roundRect(-6.5 * u, -12.6 * u, 12.2 * u, 6.6 * u, 2.6 * u);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(2.2, 3.0 * u);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(5.2 * u, -9.6 * u);
  ctx.lineTo(18.5 * u, -11.4 * u);
  ctx.stroke();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = Math.max(1.0, 1.4 * u);
  ctx.beginPath();
  ctx.moveTo(5.4 * u, -9.8 * u);
  ctx.lineTo(18.2 * u, -11.6 * u);
  ctx.stroke();

  if (highDetail) {
    const whip = Math.sin(t * 4.8 + cx * 0.04) * 1.4 * u;
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 0.8 * u;
    ctx.beginPath();
    ctx.moveTo(-4.8 * u, -12.5 * u);
    ctx.quadraticCurveTo(-7 * u, -19 * u, -8.5 * u + whip, -25.5 * u);
    ctx.stroke();
  }

  ctx.restore();
  if (highDetail && hpRatio < 0.5) {
    drawSmokeWisp(ctx, cx, cy - 8 * s, s, t, cx * 0.11, true);
  }
}

function drawArmoredTank(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  owner: WcFaction,
  armorKind: 'light_tank' | 'tank' | 'tank_destroyer' | 'heavy_tank',
  s: number,
  t: number,
  countryId?: string,
  highDetail = true,
  hpRatio = 1
): void {
  const heavy = armorKind === 'heavy_tank';
  const isTd = armorKind === 'tank_destroyer';
  const isLight = armorKind === 'light_tank';
  const isPlayer = owner === 'player' || owner === 'ally';
  const activeMap = getActiveWorldCountryMap();
  const country = countryId ? activeMap[countryId] ?? WORLD_COUNTRY_MAP[countryId] : undefined;
  const k = heavy ? 1.16 : isTd ? 1.08 : isLight ? 0.90 : 1.0;
  const dir = isPlayer ? -1 : 1;

  // Engine subtle idle vibration
  const idleVib = Math.sin(t * 22 + cx) * 0.16 * s;

  // Waving tactical banner / whip antenna
  drawWavingFlag(ctx, cx - dir * 5.5 * s * k, cy - 11.5 * s * k, owner, s * 0.88, t, false, countryId);

  ctx.save();
  ctx.translate(cx, cy + idleVib);
  ctx.scale(dir, 1);

  const u = s * k;

  // Ground ambient shadow + track tread impression
  ctx.fillStyle = 'rgba(2, 6, 23, 0.54)';
  ctx.beginPath();
  ctx.ellipse(0.5 * u, 6.8 * u, 21.5 * u, 7.6 * u, 0, 0, Math.PI * 2);
  ctx.fill();

  // Far-side track peek (gives true 2.5D thickness)
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.roundRect(-16.5 * u, -3.5 * u, 33 * u, 6 * u, 2.5 * u);
  ctx.fill();

  // Near-side heavy armored caterpillar track housing
  ctx.fillStyle = '#191f28';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = Math.max(1, 1.3 * u);
  ctx.beginPath();
  ctx.moveTo(-18.2 * u, 0.5 * u);
  ctx.lineTo(18.5 * u, 0.5 * u);
  ctx.lineTo(15.5 * u, 8.6 * u);
  ctx.lineTo(-15.2 * u, 8.6 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Track cleat notches along bottom tread
  if (highDetail) {
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = Math.max(0.7, 0.9 * u);
    for (let tx = -13; tx <= 13; tx += 3.2) {
      ctx.beginPath();
      ctx.moveTo(tx * u, 7.2 * u);
      ctx.lineTo(tx * u, 8.7 * u);
      ctx.stroke();
    }
  }

  // Drive Sprocket (front), Idler (rear) & Detailed Road Wheels with Rubber Rims & Hubs
  const wheelCount = heavy ? 6 : 5;
  const wheelSpan = heavy ? 26 : 24;
  for (let i = 0; i < wheelCount; i++) {
    const wx = (-wheelSpan / 2 + (wheelSpan / (wheelCount - 1)) * i) * u;
    const wy = 4.6 * u;
    const wr = (heavy ? 2.65 : 2.35) * u;
    // Rubber rim
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(wx, wy, wr, 0, Math.PI * 2);
    ctx.fill();
    // Steel wheel disc
    ctx.fillStyle = isPlayer ? '#647964' : '#717b87';
    ctx.beginPath();
    ctx.arc(wx, wy, wr * 0.72, 0, Math.PI * 2);
    ctx.fill();
    // Metallic hub bolt
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(wx, wy, wr * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
  // Elevated front drive sprocket & rear idler
  for (const [sx, sy] of [
    [15.8 * u, 2.2 * u],
    [-15.6 * u, 2.2 * u],
  ]) {
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(sx, sy, 2.1 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(sx, sy, 0.8 * u, 0, Math.PI * 2);
    ctx.fill();
  }

  // Armor Palette (Olive Drab Allies vs Panzer Steel Grey Axis / Nation tint)
  const hullBright = isPlayer ? (heavy ? '#73916e' : '#7c9a74') : heavy ? '#86919e' : '#94a0ad';
  const hullMid = isPlayer ? (heavy ? '#4d674d' : '#557253') : heavy ? '#5c6673' : '#697380';
  const hullDark = isPlayer ? (heavy ? '#2a3b2c' : '#314433') : heavy ? '#353d47' : '#3e4652';

  // Lower & Upper Sloped Armor Hull
  const sideGrad = ctx.createLinearGradient(0, -7 * u, 0, 2 * u);
  sideGrad.addColorStop(0, hullMid);
  sideGrad.addColorStop(1, hullDark);
  ctx.fillStyle = sideGrad;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(0.9, 1.15 * u);
  ctx.beginPath();
  ctx.moveTo(-17.5 * u, 1.4 * u);
  ctx.lineTo(18.2 * u, 1.4 * u);
  ctx.lineTo(15.2 * u, -6.4 * u);
  ctx.lineTo(-15.6 * u, -6.4 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Heavy Tank Armored Side-Skirts (Schürzen) & Track Fenders
  if (heavy && highDetail) {
    ctx.fillStyle = hullDark;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(0.75, 0.9 * u);
    ctx.beginPath();
    ctx.rect(-15.5 * u, -0.5 * u, 31 * u, 3.3 * u);
    ctx.fill();
    ctx.stroke();
    // Vertical skirt plate seams + gold veteran stripe
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.75)';
    for (let px = -9; px <= 9; px += 6) {
      ctx.beginPath();
      ctx.moveTo(px * u, -0.5 * u);
      ctx.lineTo(px * u, 2.8 * u);
      ctx.stroke();
    }
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = Math.max(0.9, 1.1 * u);
    ctx.beginPath();
    ctx.moveTo(-14.5 * u, -2.6 * u);
    ctx.lineTo(13.5 * u, -2.6 * u);
    ctx.stroke();
  } else {
    // Mudguard fender highlight lip
    ctx.strokeStyle = hullBright;
    ctx.lineWidth = Math.max(0.9, 1.2 * u);
    ctx.beginPath();
    ctx.moveTo(-16.5 * u, 0.6 * u);
    ctx.lineTo(17.5 * u, 0.6 * u);
    ctx.stroke();
  }

  // Sunlit Upper Glacis Deck Plate
  const deckGrad = ctx.createLinearGradient(-14 * u, -10.5 * u, 14 * u, -6 * u);
  deckGrad.addColorStop(0, hullBright);
  deckGrad.addColorStop(1, hullMid);
  ctx.fillStyle = deckGrad;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(0.8, 1.0 * u);
  ctx.beginPath();
  ctx.moveTo(-15.6 * u, -6.4 * u);
  ctx.lineTo(15.2 * u, -6.4 * u);
  ctx.lineTo(11.4 * u, -10.4 * u);
  ctx.lineTo(-13.4 * u, -10.4 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hull Details: Engine Cooling Grille, Rear Exhausts, Front Driver Slit & Glowing Headlight
  if (highDetail) {
    // Engine louver grille at rear deck
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-13.2 * u, -9.2 * u, 5.2 * u, 2.2 * u);
    ctx.strokeStyle = hullBright;
    ctx.lineWidth = 0.65 * u;
    for (let gx = -12.4; gx <= -8.8; gx += 1.2) {
      ctx.beginPath();
      ctx.moveTo(gx * u, -9.2 * u);
      ctx.lineTo(gx * u, -7.0 * u);
      ctx.stroke();
    }
    // Rear twin exhaust pipes
    ctx.fillStyle = '#334155';
    ctx.fillRect(-17.8 * u, -5.2 * u, 2.2 * u, 2.6 * u);
    // Front driver viewport + hull MG barrel
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(11.5 * u, -5.6 * u, 3.0 * u, 1.3 * u);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 0.85 * u;
    ctx.beginPath();
    ctx.moveTo(14.6 * u, -3.5 * u);
    ctx.lineTo(18.0 * u, -3.8 * u);
    ctx.stroke();
    // Warm glowing headlight on front fender
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(16.6 * u, -5.2 * u, 1.35 * u, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3D Sculpted Turret Body + Commander Cupola + Storage Bustle
  const turretGrad = ctx.createLinearGradient(-10 * u, -18 * u, 8 * u, -9 * u);
  turretGrad.addColorStop(0, hullBright);
  turretGrad.addColorStop(0.5, hullMid);
  turretGrad.addColorStop(1, hullDark);

  // Turret rear stowage box
  if (highDetail) {
    ctx.fillStyle = hullDark;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(0.75, 0.9 * u);
    ctx.beginPath();
    ctx.roundRect(-12.2 * u, -15.4 * u, 4.2 * u, 5.2 * u, 1.1 * u);
    ctx.fill();
    ctx.stroke();
  }

  // Main armored turret vs low-profile Tank Destroyer casemate superstructure
  ctx.fillStyle = turretGrad;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(0.9, 1.15 * u);
  ctx.beginPath();
  if (isTd) {
    // Low-profile sloped fixed casemate superstructure (Jagdpanther / StuG III / SU-100)
    ctx.moveTo(-12.5 * u, -6.5 * u);
    ctx.lineTo(13.2 * u, -6.5 * u);
    ctx.lineTo(8.5 * u, -14.8 * u);
    ctx.lineTo(-9.5 * u, -14.8 * u);
  } else if (heavy) {
    // Angular Tiger/IS-2 heavy turret profile
    ctx.moveTo(-9.8 * u, -9.2 * u);
    ctx.lineTo(9.8 * u, -9.2 * u);
    ctx.lineTo(10.8 * u, -14.8 * u);
    ctx.lineTo(7.4 * u, -18.2 * u);
    ctx.lineTo(-8.2 * u, -18.2 * u);
    ctx.lineTo(-10.2 * u, -14.2 * u);
  } else if (isLight) {
    // Agile compact Stuart/T-70 light turret
    ctx.roundRect(-7.4 * u, -16.4 * u, 14.5 * u, 7.6 * u, 3.4 * u);
  } else {
    // Rounded Sherman / T-34 cast turret
    ctx.roundRect(-9.2 * u, -17.4 * u, 18.2 * u, 8.6 * u, 4.0 * u);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Turret sunlit roof bevel
  ctx.fillStyle = hullBright;
  ctx.beginPath();
  ctx.roundRect((isTd ? -7.8 : -7.4) * u, (isTd ? -14.6 : -17.9) * u, (isTd ? 14.2 : 13.6) * u, 3.0 * u, 1.5 * u);
  ctx.fill();

  // Commander cupola hatch + radio whip antenna
  if (highDetail) {
    ctx.fillStyle = hullMid;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(0.7, 0.85 * u);
    ctx.beginPath();
    ctx.ellipse(-3.6 * u, (isTd ? -15.0 : -18.4) * u, 3.0 * u, 1.5 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Thin swaying whip antenna
    const whip = Math.sin(t * 4.5 + cx * 0.04) * 1.6 * u;
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = Math.max(0.65, 0.8 * u);
    ctx.beginPath();
    ctx.moveTo(-6.8 * u, (isTd ? -14.4 : -17.4) * u);
    ctx.quadraticCurveTo(-8.2 * u + whip * 0.5, -24 * u, -9.5 * u + whip, -29.5 * u);
    ctx.stroke();
  }

  // Crisp Tactical Turret Insignia (Allied Star vs Axis Cross / Nation Emblem)
  if (isPlayer) {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(-1.5 * u, (isTd ? -10.5 : -12.8) * u, 2.3 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.arc(-1.5 * u, (isTd ? -10.5 : -12.8) * u, 1.15 * u, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const cxI = -1.5 * u;
    const cyI = (isTd ? -10.5 : -12.8) * u;
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = Math.max(1.4, 2.1 * u);
    ctx.beginPath();
    ctx.moveTo(cxI - 2.6 * u, cyI);
    ctx.lineTo(cxI + 2.6 * u, cyI);
    ctx.moveTo(cxI, cyI - 2.6 * u);
    ctx.lineTo(cxI, cyI + 2.6 * u);
    ctx.stroke();
    ctx.strokeStyle = country ? country.colorHex : '#111827';
    ctx.lineWidth = Math.max(0.8, 1.1 * u);
    ctx.beginPath();
    ctx.moveTo(cxI - 2.1 * u, cyI);
    ctx.lineTo(cxI + 2.1 * u, cyI);
    ctx.moveTo(cxI, cyI - 2.1 * u);
    ctx.lineTo(cxI, cyI + 2.1 * u);
    ctx.stroke();
  }

  // Armored Gun Mantlet Collar (Saukopf pig-head mantlet on Tank Destroyer!)
  ctx.fillStyle = hullDark;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(0.8, 1.0 * u);
  ctx.beginPath();
  ctx.roundRect((isTd ? 8.8 : 7.4) * u, (isTd ? -12.8 : -15.6) * u, 3.8 * u, 4.6 * u, 1.2 * u);
  ctx.fill();
  ctx.stroke();

  // Main High-Velocity Cannon Barrel (Extra-long HV 88mm on Tank Destroyer, shorter on Light Tank)
  const barrelStartX = (isTd ? 11.4 : 9.8) * u;
  const barrelStartY = (isTd ? -10.6 : -13.5) * u;
  const barrelEndX = (isTd ? 28.5 : heavy ? 26.5 : isLight ? 19.8 : 23.8) * u;
  const barrelEndY = (isTd ? -12.4 : heavy ? -16.8 : isLight ? -15.4 : -16.2) * u;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(3.0, (heavy || isTd ? 4.8 : isLight ? 3.2 : 3.8) * u);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(barrelStartX, barrelStartY);
  ctx.lineTo(barrelEndX, barrelEndY);
  ctx.stroke();

  // Cylindrical barrel upper metallic highlight
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = Math.max(1.3, (heavy || isTd ? 2.1 : 1.5) * u);
  ctx.beginPath();
  ctx.moveTo(barrelStartX + 0.2 * u, barrelStartY - 0.6 * u);
  ctx.lineTo(barrelEndX - 0.8 * u, barrelEndY - 0.5 * u);
  ctx.stroke();

  // Slotted Heavy Muzzle Brake (Heavy Tank & Tank Destroyer)
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(0.7, 0.9 * u);
  ctx.beginPath();
  ctx.roundRect(barrelEndX - 1.5 * u, barrelEndY - 2.2 * u, (heavy || isTd ? 4.2 : 2.8) * u, (heavy || isTd ? 4.4 : 3.4) * u, 0.9 * u);
  ctx.fill();
  ctx.stroke();
  if ((heavy || isTd) && highDetail) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(barrelEndX - 0.2 * u, barrelEndY - 1.2 * u, 1.4 * u, 2.2 * u);
  }

  ctx.restore();

  // Subtle exhaust diesel wisp (or dark battle damage smoke when wounded < 50% HP)
  if (highDetail && hpRatio < 0.5) {
    drawSmokeWisp(ctx, cx - dir * 10 * s, cy - 10 * s, s * 1.1, t, cx * 0.13, true);
  } else if (highDetail) {
    drawSmokeWisp(ctx, cx - dir * 16 * s * k, cy - 5 * s * k, s * 0.55, t, cx * 0.09, false);
  }
}

function drawMortarTeam(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  owner: WcFaction,
  s: number,
  t: number,
  countryId?: string,
  highDetail = true
): void {
  const isPlayer = owner === 'player' || owner === 'ally';
  const dir = isPlayer ? -1 : 1;
  drawWavingFlag(ctx, cx - dir * 10 * s, cy - 8 * s, owner, s * 0.82, t, false, countryId);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(dir, 1);

  // Ground shadow + sandbag parapet ring
  ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 6.2 * s, 18 * s, 6.4 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  for (const [bx, by] of [
    [6, 4.5],
    [11, 2.8],
    [13.5, 0.4],
    [10, 5.8],
    [2, 5.8],
  ]) {
    ctx.fillStyle = '#b69f74';
    ctx.strokeStyle = '#3f3422';
    ctx.lineWidth = 0.75 * s;
    ctx.beginPath();
    ctx.ellipse(bx * s, by * s, 3.6 * s, 1.9 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Heavy circular steel mortar baseplate + angled bipod
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 0.9 * s;
  ctx.beginPath();
  ctx.ellipse(-2 * s, 3.6 * s, 5.2 * s, 2.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#475569';
  ctx.lineWidth = Math.max(1.4, 2.0 * s);
  ctx.beginPath();
  ctx.moveTo(4.5 * s, -4.5 * s);
  ctx.lineTo(1.5 * s, 3.8 * s);
  ctx.moveTo(4.5 * s, -4.5 * s);
  ctx.lineTo(7.5 * s, 2.8 * s);
  ctx.stroke();

  // Steep 65-deg 120mm mortar tube
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(3.6, 4.8 * s);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2.2 * s, 3.2 * s);
  ctx.lineTo(8.2 * s, -12.6 * s);
  ctx.stroke();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = Math.max(1.8, 2.5 * s);
  ctx.beginPath();
  ctx.moveTo(-1.8 * s, 2.8 * s);
  ctx.lineTo(8.0 * s, -12.3 * s);
  ctx.stroke();

  // 2-man mortar crewman + shell crate
  const crewX = -7.5 * s;
  ctx.fillStyle = isPlayer ? '#4c6d45' : '#58606b';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 0.8 * s;
  ctx.beginPath();
  ctx.roundRect(crewX - 2.6 * s, -6.5 * s, 5.2 * s, 7.6 * s, 1.5 * s);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e7bd9d';
  ctx.beginPath();
  ctx.arc(crewX + 0.2 * s, -8.5 * s, 2.0 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = isPlayer ? '#5d8252' : '#333b45';
  ctx.beginPath();
  ctx.arc(crewX, -9.2 * s, 2.5 * s, Math.PI, 0);
  ctx.fill();

  if (highDetail) {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-15 * s, 0, 5.5 * s, 4.2 * s);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(-12.2 * s, -0.4 * s, 1.1 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawFieldArtillery(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  owner: WcFaction,
  s: number,
  t: number,
  countryId?: string,
  highDetail = true,
  hpRatio = 1,
  heavyHowitzer = false
): void {
  const isPlayer = owner === 'player' || owner === 'ally';
  const dir = isPlayer ? -1 : 1;
  const k = heavyHowitzer ? 1.12 : 1.0;
  const gunBright = isPlayer ? '#6f8e68' : '#7b8694';
  const gunMid = isPlayer ? '#496647' : '#525d69';
  const gunDark = isPlayer ? '#2a3d2b' : '#313842';

  drawWavingFlag(ctx, cx - dir * 11 * s * k, cy - 6.5 * s * k, owner, s * 0.85, t, false, countryId);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(dir * k, k);

  // Ground shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.48)';
  ctx.beginPath();
  ctx.ellipse(-1 * s, 6.8 * s, 20.5 * s, 6.6 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Far-side Artillery Wheel (adds 2.5D depth)
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(3.8 * s, -0.5 * s, 6.2 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.arc(3.8 * s, -0.5 * s, 3.6 * s, 0, Math.PI * 2);
  ctx.fill();

  // Split-Trail Heavy Carriage Legs + Dig-In Recoil Spades
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(3.2, 4.4 * s);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-1 * s, 0.5 * s);
  ctx.lineTo(-18 * s, 6.2 * s);
  ctx.moveTo(-1 * s, -2.0 * s);
  ctx.lineTo(-15.5 * s, 1.2 * s);
  ctx.stroke();

  ctx.strokeStyle = gunMid;
  ctx.lineWidth = Math.max(1.8, 2.6 * s);
  ctx.beginPath();
  ctx.moveTo(-1 * s, 0.3 * s);
  ctx.lineTo(-17.6 * s, 6.0 * s);
  ctx.moveTo(-1 * s, -2.1 * s);
  ctx.lineTo(-15.2 * s, 1.1 * s);
  ctx.stroke();

  // Steel ground recoil spades at trail tips
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 0.9 * s;
  ctx.beginPath();
  ctx.moveTo(-19.5 * s, 5.2 * s);
  ctx.lineTo(-16.2 * s, 4.6 * s);
  ctx.lineTo(-17.4 * s, 8.2 * s);
  ctx.lineTo(-20.2 * s, 7.6 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Stacked Brass Artillery Shells & Wooden Ammo Crate behind carriage
  if (highDetail) {
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 0.8 * s;
    ctx.fillRect(-13.5 * s, -6.5 * s, 6.8 * s, 4.6 * s);
    ctx.strokeRect(-13.5 * s, -6.5 * s, 6.8 * s, 4.6 * s);
    // Brass shell tips peeking out
    ctx.fillStyle = '#facc15';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc((-12.2 + i * 2.1) * s, -6.7 * s, 0.95 * s, Math.PI, 0);
      ctx.fill();
    }
  }

  // Miniature Artillery Crewman operating the breech
  if (highDetail) {
    const gx = -7.8 * s;
    const gy = -0.5 * s;
    ctx.fillStyle = isPlayer ? '#3d5a3b' : '#4a4f57';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 0.75 * s;
    ctx.beginPath();
    ctx.roundRect(gx - 2.4 * s, gy - 7.5 * s, 4.8 * s, 6.8 * s, 1.4 * s);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e7bd9d';
    ctx.beginPath();
    ctx.arc(gx + 0.4 * s, gy - 9.2 * s, 1.8 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isPlayer ? '#4d6f49' : '#2e343d';
    ctx.beginPath();
    ctx.arc(gx + 0.2 * s, gy - 9.8 * s, 2.3 * s, Math.PI, 0);
    ctx.fill();
  }

  // Breech Block + Hydraulic Recoil Recuperator Cylinder under main barrel
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = Math.max(2.4, 3.2 * s);
  ctx.beginPath();
  ctx.moveTo(-4.5 * s, -2.5 * s);
  ctx.lineTo(11.5 * s, -9.8 * s);
  ctx.stroke();

  // Long Elevated Rifled Howitzer Barrel
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(3.6, 5.0 * s);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4.2 * s, -4.6 * s);
  ctx.lineTo(23.2 * s, -17.4 * s);
  ctx.stroke();

  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = Math.max(1.9, 2.7 * s);
  ctx.beginPath();
  ctx.moveTo(-3.8 * s, -5.0 * s);
  ctx.lineTo(22.6 * s, -17.5 * s);
  ctx.stroke();

  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = Math.max(0.9, 1.2 * s);
  ctx.beginPath();
  ctx.moveTo(-3.2 * s, -5.5 * s);
  ctx.lineTo(22.0 * s, -18.0 * s);
  ctx.stroke();

  // Slotted Heavy Artillery Muzzle Brake
  ctx.save();
  ctx.translate(22.8 * s, -17.3 * s);
  ctx.rotate(-0.44);
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 0.85 * s;
  ctx.beginPath();
  ctx.roundRect(-1.2 * s, -2.4 * s, 4.4 * s, 4.8 * s, 0.9 * s);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0.4 * s, -1.4 * s, 1.3 * s, 2.8 * s);
  ctx.restore();

  // Angled Riveted Steel Gun Shield (2.5D beveled plates)
  const shieldGrad = ctx.createLinearGradient(-1 * s, -12 * s, 8 * s, 2 * s);
  shieldGrad.addColorStop(0, gunBright);
  shieldGrad.addColorStop(0.5, gunMid);
  shieldGrad.addColorStop(1, gunDark);
  ctx.fillStyle = shieldGrad;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(0.9, 1.15 * s);
  ctx.beginPath();
  ctx.moveTo(0.2 * s, -11.8 * s);
  ctx.lineTo(7.4 * s, -9.2 * s);
  ctx.lineTo(6.2 * s, 2.2 * s);
  ctx.lineTo(-1.2 * s, 1.6 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rivets + sighting slit on gun shield
  if (highDetail) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(2.6 * s, -8.5 * s, 2.2 * s, 1.1 * s);
    ctx.fillStyle = '#cbd5e1';
    for (const [rx, ry] of [
      [1.2, -9.8],
      [5.6, -7.8],
      [0.6, -1.2],
      [4.8, -0.4],
    ]) {
      ctx.beginPath();
      ctx.arc(rx * s, ry * s, 0.55 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Near-Side Heavy Spoked Artillery Wheel (Tire + Steel Rim + 8 Spokes + Hubcap)
  const wx = 0.6 * s;
  const wy = 2.6 * s;
  const wr = 7.4 * s;
  // Thick rubber tire
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(wx, wy, wr, 0, Math.PI * 2);
  ctx.fill();
  // Tire sidewall highlight
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = Math.max(0.8, 1.1 * s);
  ctx.beginPath();
  ctx.arc(wx, wy, wr * 0.84, 0, Math.PI * 2);
  ctx.stroke();
  // Inner steel rim
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.arc(wx, wy, wr * 0.66, 0, Math.PI * 2);
  ctx.fill();
  // Wheel spokes
  if (highDetail) {
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = Math.max(0.75, 1.0 * s);
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      ctx.beginPath();
      ctx.moveTo(wx + Math.cos(a) * wr * 0.22, wy + Math.sin(a) * wr * 0.22);
      ctx.lineTo(wx + Math.cos(a) * wr * 0.64, wy + Math.sin(a) * wr * 0.64);
      ctx.stroke();
    }
  }
  // Center metallic hubcap
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 0.8 * s;
  ctx.beginPath();
  ctx.arc(wx, wy, wr * 0.26, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();

  if (highDetail && hpRatio < 0.5) {
    drawSmokeWisp(ctx, cx, cy - 8 * s, s, t, cx * 0.17, true);
  }
}

function drawSubmarine25D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  owner: WcFaction,
  s: number,
  t: number,
  countryId?: string,
  highDetail = true,
  hpRatio = 1
): void {
  const isPlayer = owner === 'player' || owner === 'ally';
  const u = s * 1.04;
  const bob = Math.sin(t * 2.1 + cx * 0.04) * 0.65 * s;
  const glowColor =
    owner === 'player'
      ? 'rgba(56, 189, 248, 0.58)'
      : owner === 'ally'
      ? 'rgba(52, 211, 153, 0.58)'
      : 'rgba(244, 63, 94, 0.62)';

  ctx.save();
  ctx.translate(cx, cy + bob);

  // Subtle stealth waterline ripple
  ctx.strokeStyle = glowColor;
  ctx.lineWidth = 2.6 * s;
  ctx.beginPath();
  ctx.ellipse(0, 5.2 * u, 25.5 * u, 6.0 * u, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(224, 242, 254, 0.25)';
  ctx.beginPath();
  ctx.ellipse(1.0 * u, 5.4 * u, 23.8 * u, 4.0 * u, 0, 0, Math.PI * 2);
  ctx.fill();

  // Long dark steel cigar pressure hull (surfaced U-Boot / Gato class)
  const subGrad = ctx.createLinearGradient(0, -1 * u, 0, 6 * u);
  subGrad.addColorStop(0, isPlayer ? '#475569' : '#3f3f46');
  subGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = subGrad;
  ctx.strokeStyle = isPlayer ? '#7dd3fc' : '#fda4af';
  ctx.lineWidth = Math.max(0.85, 1.05 * u);
  ctx.beginPath();
  ctx.moveTo(-23.5 * u, 4.8 * u);
  ctx.quadraticCurveTo(-21 * u, 0.4 * u, -10 * u, 0.2 * u);
  ctx.lineTo(14 * u, 0.2 * u);
  ctx.quadraticCurveTo(23 * u, 1.0 * u, 25.2 * u, 4.8 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Fore casing deck & deck gun
  ctx.fillStyle = '#64748b';
  ctx.fillRect(-15 * u, 0.2 * u, 28 * u, 1.4 * u);
  if (highDetail) {
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.1 * u;
    ctx.beginPath();
    ctx.moveTo(8.5 * u, -0.2 * u);
    ctx.lineTo(14.5 * u, -1.8 * u);
    ctx.stroke();
  }

  // Prominent Conning Tower / Sail + Periscopes + Schnorchel
  ctx.fillStyle = isPlayer ? '#334155' : '#27272a';
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 0.9 * u;
  ctx.beginPath();
  ctx.moveTo(-5.5 * u, 0.3 * u);
  ctx.lineTo(-4.0 * u, -8.5 * u);
  ctx.lineTo(5.2 * u, -8.5 * u);
  ctx.lineTo(6.4 * u, 0.3 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Twin telescoping periscopes + radar mast
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = Math.max(1.0, 1.3 * u);
  ctx.beginPath();
  ctx.moveTo(-0.8 * u, -8.5 * u);
  ctx.lineTo(-0.8 * u, -15.5 * u);
  ctx.lineTo(2.4 * u, -15.5 * u);
  ctx.moveTo(2.2 * u, -8.5 * u);
  ctx.lineTo(2.2 * u, -13.2 * u);
  ctx.stroke();

  ctx.restore();
  if (highDetail && hpRatio < 0.5) {
    drawSmokeWisp(ctx, cx, cy + bob - 8 * s, s, t, cx * 0.12, true);
  }
  drawWavingFlag(ctx, cx - 3 * u, cy + bob - 8.5 * u, owner, s * 0.78, t, true, countryId);
}

function drawGunboat25D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  owner: WcFaction,
  s: number,
  t: number,
  countryId?: string,
  highDetail = true,
  hpRatio = 1
): void {
  const isPlayer = owner === 'player' || owner === 'ally';
  const u = s * 0.94;
  const bob = Math.sin(t * 3.0 + cx * 0.05) * 0.9 * s;
  ctx.save();
  ctx.translate(cx, cy + bob);

  // Fast PT-boat frothy V-wake
  ctx.strokeStyle = isPlayer ? 'rgba(56, 189, 248, 0.65)' : 'rgba(244, 63, 94, 0.62)';
  ctx.lineWidth = 2.4 * s;
  ctx.beginPath();
  ctx.ellipse(0, 4.8 * u, 21 * u, 6.2 * u, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Planing fast wooden/steel hull
  ctx.fillStyle = isPlayer ? '#4b6584' : '#5e434d';
  ctx.strokeStyle = isPlayer ? '#93c5fd' : '#fda4af';
  ctx.lineWidth = 1.0 * u;
  ctx.beginPath();
  ctx.moveTo(-18 * u, 1.5 * u);
  ctx.lineTo(21 * u, -1.8 * u);
  ctx.lineTo(15.5 * u, 5.5 * u);
  ctx.lineTo(-15.5 * u, 5.5 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Compact wheelhouse cabin + twin deck torpedo tubes + 40mm bow gun
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 0.85 * u;
  ctx.fillRect(-5.5 * u, -6.5 * u, 9.5 * u, 7.2 * u);
  ctx.strokeRect(-5.5 * u, -6.5 * u, 9.5 * u, 7.2 * u);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-2 * u, -5.2 * u, 5.2 * u, 1.5 * u);

  if (highDetail) {
    // Torpedo tubes angled at stern
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.2 * u;
    ctx.beginPath();
    ctx.moveTo(-14 * u, -0.5 * u);
    ctx.lineTo(-7 * u, -2.5 * u);
    ctx.stroke();
  }

  // Bow Bofors autocannon
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 1.5 * u;
  ctx.beginPath();
  ctx.moveTo(9 * u, 0);
  ctx.lineTo(17.5 * u, -4.5 * u);
  ctx.stroke();

  ctx.restore();
  if (highDetail && hpRatio < 0.5) {
    drawSmokeWisp(ctx, cx - 2 * u, cy + bob - 6 * u, s, t, cx * 0.14, true);
  }
  drawWavingFlag(ctx, cx - 2 * u, cy + bob - 6.5 * u, owner, s * 0.8, t, true, countryId);
}

function drawNavalWarship(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  owner: WcFaction,
  shipClass: 'destroyer' | 'cruiser' | 'battleship',
  s: number,
  t: number,
  countryId?: string,
  highDetail = true,
  hpRatio = 1
): void {
  const battleship = shipClass === 'battleship';
  const cruiser = shipClass === 'cruiser';
  const isPlayer = owner === 'player' || owner === 'ally';
  const k = battleship ? 1.2 : cruiser ? 1.08 : 0.96;
  const u = s * k;
  const glowColor =
    owner === 'player'
      ? 'rgba(56, 189, 248, 0.58)'
      : owner === 'ally'
      ? 'rgba(52, 211, 153, 0.58)'
      : owner === 'neutral'
      ? 'rgba(148, 163, 184, 0.45)'
      : 'rgba(244, 63, 94, 0.62)';
  const bob = Math.sin(t * 2.4 + cx * 0.04) * 0.8 * s;

  ctx.save();
  ctx.translate(cx, cy + bob);

  // Luminous ocean tactical aura + frothy bow wake ripples (Reference Screenshot Naval Look)
  const wakePulse = 1 + Math.sin(t * 3.1 + cx * 0.05) * 0.055;
  ctx.strokeStyle = glowColor;
  ctx.lineWidth = 3.2 * s;
  ctx.beginPath();
  ctx.ellipse(0, 4.8 * u, 26.5 * u * wakePulse, 7.8 * u, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Inner ocean foam wash
  ctx.fillStyle = 'rgba(224, 242, 254, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0.5 * u, 5.4 * u, 24.5 * u, 5.4 * u, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sharp V-shaped white bow wave foam
  if (highDetail) {
    ctx.strokeStyle = 'rgba(240, 249, 255, 0.72)';
    ctx.lineWidth = Math.max(0.9, 1.3 * u);
    ctx.beginPath();
    ctx.moveTo(26.5 * u, 3.0 * u);
    ctx.quadraticCurveTo(21 * u, 6.8 * u, 10 * u, 8.2 * u);
    ctx.moveTo(26.5 * u, 3.0 * u);
    ctx.quadraticCurveTo(21 * u, 1.0 * u, 13 * u, 0.2 * u);
    ctx.stroke();
  }

  // Armored Clipper-Bow Steel Hull with gradient shading
  const hullGrad = ctx.createLinearGradient(0, -1 * u, 0, 7.5 * u);
  hullGrad.addColorStop(0, isPlayer ? '#607a94' : '#6c515c');
  hullGrad.addColorStop(0.55, isPlayer ? '#33485e' : '#3e2934');
  hullGrad.addColorStop(1, isPlayer ? '#1b2838' : '#24161e');

  ctx.fillStyle = hullGrad;
  ctx.strokeStyle = isPlayer ? '#93c5fd' : '#fda4af';
  ctx.lineWidth = Math.max(0.9, 1.15 * u);
  ctx.beginPath();
  ctx.moveTo(-25.0 * u, 0.6 * u);
  ctx.lineTo(27.2 * u, -1.6 * u); // flared clipper bow
  ctx.lineTo(21.4 * u, 6.8 * u);
  ctx.lineTo(-20.4 * u, 6.8 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Anti-fouling crimson waterline boot-top stripe
  ctx.fillStyle = isPlayer ? '#7f1d1d' : '#450a0a';
  ctx.beginPath();
  ctx.moveTo(-20.6 * u, 5.3 * u);
  ctx.lineTo(22.2 * u, 5.3 * u);
  ctx.lineTo(21.2 * u, 6.8 * u);
  ctx.lineTo(-20.2 * u, 6.8 * u);
  ctx.closePath();
  ctx.fill();

  // Hull portholes + bow anchor hawsepipe
  if (highDetail) {
    ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
    for (let px = -15; px <= 14; px += 4.2) {
      ctx.beginPath();
      ctx.arc(px * u, 3.1 * u, 0.65 * u, 0, Math.PI * 2);
      ctx.fill();
    }
    // Bow anchor
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(21.5 * u, 1.5 * u, 1.1 * u, 0, Math.PI * 2);
    ctx.fill();
  }

  // Planked Teak / Steel Upper Weather Deck
  const deckGrad = ctx.createLinearGradient(-22 * u, 0, 24 * u, 0);
  deckGrad.addColorStop(0, '#94a3b8');
  deckGrad.addColorStop(0.5, '#cbd5e1');
  deckGrad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = deckGrad;
  ctx.beginPath();
  ctx.moveTo(-23.5 * u, 0.4 * u);
  ctx.lineTo(25.2 * u, -1.4 * u);
  ctx.lineTo(19.5 * u, 1.8 * u);
  ctx.lineTo(-19.5 * u, 1.8 * u);
  ctx.closePath();
  ctx.fill();

  // Multi-Tiered Armored Superstructure, Bridge Windows & Smokestacks
  // Lower deckhouse
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(0.75, 0.9 * u);
  ctx.beginPath();
  ctx.rect(-10.5 * u, -5.6 * u, 19.5 * u, 5.8 * u);
  ctx.fill();
  ctx.stroke();

  // Angled Twin Smokestacks / Funnels (2 on Battleship & Cruiser, 1 on Destroyer)
  const funnels = battleship || cruiser ? [-6.5, -1.2] : [-5.0];
  for (const fx of funnels) {
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(fx * u, -5.6 * u);
    ctx.lineTo((fx + 3.2) * u, -5.6 * u);
    ctx.lineTo((fx + 2.4) * u, -12.6 * u);
    ctx.lineTo((fx - 0.8) * u, -12.6 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Black funnel exhaust cap
    ctx.fillStyle = '#0f172a';
    ctx.fillRect((fx - 0.9) * u, -13.1 * u, 3.4 * u, 1.6 * u);
  }

  // Armored Conning Tower / Pagoda Bridge
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.rect(0.5 * u, -12.2 * u, 7.6 * u, 7.2 * u);
  ctx.fill();
  ctx.stroke();

  // Bridge observation glass windows (glowing navy/amber slit)
  if (highDetail) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(2.0 * u, -10.8 * u, 5.4 * u, 1.5 * u);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(2.4 * u, -10.4 * u, 1.4 * u, 0.7 * u);
    ctx.fillRect(4.5 * u, -10.4 * u, 1.4 * u, 0.7 * u);
  }

  // Battleship upper fire-control tower & radar mast with cross-yardarms
  if (battleship) {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(2.0 * u, -17.2 * u, 4.6 * u, 5.2 * u);
    ctx.strokeRect(2.0 * u, -17.2 * u, 4.6 * u, 5.2 * u);
  } else if (cruiser) {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(2.4 * u, -14.8 * u, 3.8 * u, 2.8 * u);
    ctx.strokeRect(2.4 * u, -14.8 * u, 3.8 * u, 2.8 * u);
  }
  if (highDetail) {
    const mastBaseY = (battleship ? -17.2 : cruiser ? -14.8 : -12.2) * u;
    const mastTopY = (battleship ? -24.5 : cruiser ? -21.5 : -19.0) * u;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = Math.max(0.85, 1.05 * u);
    ctx.beginPath();
    ctx.moveTo(4.2 * u, mastBaseY);
    ctx.lineTo(4.2 * u, mastTopY);
    // Radar cross-yardarm
    ctx.moveTo(0.8 * u, mastTopY + 2.4 * u);
    ctx.lineTo(7.6 * u, mastTopY + 2.4 * u);
    ctx.stroke();
    // Rigging cables to bow & stern
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
    ctx.lineWidth = 0.65 * u;
    ctx.beginPath();
    ctx.moveTo(4.2 * u, mastTopY + 1.5 * u);
    ctx.lineTo(-14 * u, -4.5 * u);
    ctx.moveTo(4.2 * u, mastTopY + 1.5 * u);
    ctx.lineTo(17 * u, -1.8 * u);
    ctx.stroke();
  }

  // Heavy Naval Gun Turrets (Paired/Triple parallel gun barrels!)
  const drawNavalTurret = (tx: number, ty: number, facing: 1 | -1, triple: boolean) => {
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(0.75, 0.9 * u);
    ctx.beginPath();
    ctx.roundRect(tx - 3.0 * u, ty - 2.6 * u, 6.0 * u, 3.6 * u, 1.0 * u);
    ctx.fill();
    ctx.stroke();
    // Turret sunlit roof
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(tx - 2.4 * u, ty - 2.4 * u, 4.8 * u, 1.1 * u);

    // Parallel gun barrels
    const offsets = triple ? [-1.1, 0, 1.1] : [-0.65, 0.65];
    for (const bo of offsets) {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(1.2, 1.65 * u);
      ctx.beginPath();
      ctx.moveTo(tx + facing * 2.4 * u, ty - 0.8 * u + bo * 0.7 * u);
      ctx.lineTo(tx + facing * 9.8 * u, ty - 2.9 * u + bo * 0.7 * u);
      ctx.stroke();

      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = Math.max(0.65, 0.85 * u);
      ctx.beginPath();
      ctx.moveTo(tx + facing * 2.6 * u, ty - 1.0 * u + bo * 0.7 * u);
      ctx.lineTo(tx + facing * 9.5 * u, ty - 3.0 * u + bo * 0.7 * u);
      ctx.stroke();
    }
  };

  // Forward A-Turret (all warships)
  drawNavalTurret(13.8 * u, -1.2 * u, 1, battleship);
  if (battleship) {
    // Superfiring B-Turret & Aft X-Turret on Battleships
    drawNavalTurret(9.6 * u, -4.4 * u, 1, true);
    drawNavalTurret(-14.6 * u, -1.2 * u, -1, true);
  } else if (cruiser) {
    // Cruiser superfiring B-Turret + Aft twin turret
    drawNavalTurret(9.6 * u, -3.8 * u, 1, false);
    drawNavalTurret(-14.2 * u, -1.2 * u, -1, false);
  } else {
    // Aft destroyer turret
    drawNavalTurret(-13.5 * u, -1.0 * u, -1, false);
  }

  ctx.restore();

  // Animated funnel smoke wisps (darker & thicker if battle-damaged)
  if (highDetail) {
    drawSmokeWisp(
      ctx,
      cx - (battleship || cruiser ? 5.8 : 4.6) * u,
      cy + bob - 13 * u,
      s * (hpRatio < 0.5 ? 1.15 : 0.7),
      t,
      cx * 0.07,
      hpRatio < 0.5
    );
  }

  // Naval Ensign Flag flying from bridge mast
  drawWavingFlag(
    ctx,
    cx + 2.5 * u,
    cy + bob - (battleship ? 15.5 : 10.5) * u,
    owner,
    s * 0.9,
    t,
    true,
    countryId
  );
}

function drawTroopTransport(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  owner: WcFaction,
  s: number,
  t: number,
  countryId?: string,
  highDetail = true
): void {
  const isPlayer = owner === 'player';
  const wakePulse = 1 + Math.sin(t * 3.4 + cx * 0.04) * 0.065;
  const bob = Math.sin(t * 2.6 + cx * 0.05) * 0.7 * s;

  ctx.save();
  ctx.translate(cx, cy + bob);

  // Water wake halo + frothy splash
  ctx.strokeStyle = isPlayer ? 'rgba(56, 189, 248, 0.65)' : 'rgba(248, 113, 113, 0.62)';
  ctx.lineWidth = 2.4 * s;
  ctx.beginPath();
  ctx.ellipse(0, 4.4 * s, 21.5 * s * wakePulse, 6.8 * s, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(224, 242, 254, 0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 4.8 * s, 19.5 * s, 4.8 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Amphibious Landing Ship (LST) Steel Hull
  const hullGrad = ctx.createLinearGradient(0, -1 * s, 0, 7 * s);
  hullGrad.addColorStop(0, isPlayer ? '#536f8a' : '#65454e');
  hullGrad.addColorStop(1, isPlayer ? '#233548' : '#311d24');
  ctx.fillStyle = hullGrad;
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = Math.max(0.85, 1.05 * s);
  ctx.beginPath();
  ctx.moveTo(-20 * s, -0.2 * s);
  ctx.lineTo(21 * s, -1.4 * s);
  ctx.lineTo(17 * s, 6.8 * s);
  ctx.lineTo(-16.5 * s, 6.8 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Armored Bow Landing Ramp Doors (front right)
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 0.8 * s;
  ctx.beginPath();
  ctx.moveTo(17.5 * s, -1.2 * s);
  ctx.lineTo(21.4 * s, -2.0 * s);
  ctx.lineTo(19.2 * s, 5.2 * s);
  ctx.lineTo(16.2 * s, 5.2 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Well Cargo Deck + Canvas-Covered Military Supply Crates / Vehicles
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(-14 * s, -4.6 * s, 26 * s, 4.6 * s);
  if (highDetail) {
    // Canvas-tarped military trucks/crates on deck
    ctx.fillStyle = isPlayer ? '#4d6a49' : '#646d78';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 0.75 * s;
    ctx.beginPath();
    ctx.roundRect(-1.5 * s, -7.2 * s, 7.5 * s, 3.8 * s, 1.2 * s);
    ctx.roundRect(7.2 * s, -6.8 * s, 6.4 * s, 3.4 * s, 1.1 * s);
    ctx.fill();
    ctx.stroke();
  }

  // Aft Bridge Cabin + Windows + Radar Mast
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 0.85 * s;
  ctx.fillRect(-13.2 * s, -9.6 * s, 8.2 * s, 5.4 * s);
  ctx.strokeRect(-13.2 * s, -9.6 * s, 8.2 * s, 5.4 * s);
  if (highDetail) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-11.8 * s, -8.3 * s, 5.4 * s, 1.4 * s);
    // Tiny lifeboat mounted on side
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(-7.5 * s, -3.2 * s, 3.2 * s, 1.2 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  drawWavingFlag(ctx, cx - 8.5 * s, cy + bob - 9.2 * s, owner, Math.max(0.55, s * 0.85), t, true, countryId);
}

function drawMechanizedInfantry(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  owner: WcFaction,
  s: number,
  t: number,
  countryId?: string,
  highDetail = true,
  hpRatio = 1
): void {
  const isPlayer = owner === 'player' || owner === 'ally';
  const u = s * 0.96;
  ctx.save();
  ctx.translate(cx, cy);

  // Ground shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.44)';
  ctx.beginPath();
  ctx.ellipse(0, 7.5 * u, 18.5 * u, 6.2 * u, 0, 0, Math.PI * 2);
  ctx.fill();

  // Armored 6x6 APC chassis
  const hullGrad = ctx.createLinearGradient(0, -10 * u, 0, 6 * u);
  hullGrad.addColorStop(0, isPlayer ? '#6f9168' : '#7c8794');
  hullGrad.addColorStop(1, isPlayer ? '#384f37' : '#3d4550');
  ctx.fillStyle = hullGrad;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(0.85, 1.05 * u);
  ctx.beginPath();
  ctx.moveTo(-15.5 * u, 2.5 * u);
  ctx.lineTo(-14.0 * u, -6.5 * u);
  ctx.lineTo(8.5 * u, -6.8 * u);
  ctx.lineTo(15.5 * u, -1.2 * u);
  ctx.lineTo(14.8 * u, 3.2 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sloped windshield visor + roof MG cupola
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(6.5 * u, -4.8 * u, 5.2 * u, 2.2 * u);
  ctx.fillStyle = isPlayer ? '#4d6b4a' : '#586270';
  ctx.beginPath();
  ctx.roundRect(-4.5 * u, -10.8 * u, 7.8 * u, 4.4 * u, 1.4 * u);
  ctx.fill();
  ctx.stroke();
  // Autocannon barrel
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = Math.max(1.1, 1.5 * u);
  ctx.beginPath();
  ctx.moveTo(3.2 * u, -8.8 * u);
  ctx.lineTo(14.2 * u, -10.4 * u);
  ctx.stroke();

  // Three armored wheels
  for (const wx of [-9.5, 0.5, 10.0]) {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(wx * u, 4.4 * u, 3.2 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(wx * u, 4.4 * u, 1.45 * u, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Escort soldier standing forward-left
  drawInfantrySquad(ctx, cx - 10 * s, cy + 3 * s, owner, s * 0.56, t, countryId, highDetail);
  if (highDetail && hpRatio < 0.5) {
    drawSmokeWisp(ctx, cx + 2 * s, cy - 8 * s, s, t, cx * 0.14, true);
  }
}

function drawCommandoSquad(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  owner: WcFaction,
  s: number,
  t: number,
  countryId?: string,
  highDetail = true
): void {
  drawInfantrySquad(ctx, cx, cy, owner, s * 1.06, t, countryId, highDetail, 'assault_infantry');
  // Elite crimson/gold tactical beret & shoulder flash on squad leader
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = owner === 'player' ? '#f59e0b' : owner === 'ally' ? '#34d399' : '#f43f5e';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(0.7, 0.9 * s);
  ctx.beginPath();
  ctx.ellipse(0.5 * s, -15.5 * s, 5.2 * s, 2.3 * s, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawMobileArtillery(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  owner: WcFaction,
  s: number,
  t: number,
  _countryId?: string,
  highDetail = true,
  hpRatio = 1
): void {
  const isPlayer = owner === 'player' || owner === 'ally';
  const u = s * 1.02;
  ctx.save();
  ctx.translate(cx, cy);

  // Ground shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 7.6 * u, 19.5 * u, 6.8 * u, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tracked SPG treads
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = Math.max(0.9, 1.1 * u);
  ctx.beginPath();
  ctx.roundRect(-16.5 * u, 1.4 * u, 33 * u, 7.0 * u, 3.2 * u);
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const wx = (-12.5 + i * 5) * u;
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(wx, 4.9 * u, 2.0 * u, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sloped SPG hull
  ctx.fillStyle = isPlayer ? '#5c7e54' : '#6b7582';
  ctx.strokeStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(-16.2 * u, 2.0 * u);
  ctx.lineTo(-14.5 * u, -4.4 * u);
  ctx.lineTo(13.5 * u, -4.4 * u);
  ctx.lineTo(16.8 * u, 1.8 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rear boxy self-propelled howitzer casemate turret
  ctx.fillStyle = isPlayer ? '#6f9466' : '#7f8b99';
  ctx.beginPath();
  ctx.roundRect(-13.8 * u, -15.0 * u, 16.5 * u, 10.8 * u, 1.6 * u);
  ctx.fill();
  ctx.stroke();
  // Sunlit turret roof
  ctx.fillStyle = isPlayer ? '#88ad7d' : '#9ca7b5';
  ctx.fillRect(-12.6 * u, -14.4 * u, 13.8 * u, 2.6 * u);

  // Elevated long 155mm self-propelled howitzer barrel + muzzle brake
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(2.6, 4.0 * u);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(1.8 * u, -10.8 * u);
  ctx.lineTo(22.5 * u, -20.5 * u);
  ctx.stroke();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = Math.max(1.5, 2.4 * u);
  ctx.beginPath();
  ctx.moveTo(1.8 * u, -10.8 * u);
  ctx.lineTo(22.5 * u, -20.5 * u);
  ctx.stroke();

  // Muzzle brake block
  ctx.fillStyle = '#334155';
  ctx.save();
  ctx.translate(22.5 * u, -20.5 * u);
  ctx.rotate(-0.44);
  ctx.fillRect(-1.5 * u, -2.0 * u, 3.8 * u, 4.0 * u);
  ctx.restore();

  ctx.restore();
  if (highDetail && hpRatio < 0.5) {
    drawSmokeWisp(ctx, cx - 2 * s, cy - 11 * s, s, t, cx * 0.19, true);
  }
}

function drawRocketArtillery(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  owner: WcFaction,
  s: number,
  t: number,
  _countryId?: string,
  highDetail = true,
  hpRatio = 1
): void {
  const isPlayer = owner === 'player' || owner === 'ally';
  const u = s * 1.04;
  ctx.save();
  ctx.translate(cx, cy);

  // Ground shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.48)';
  ctx.beginPath();
  ctx.ellipse(0, 7.6 * u, 20 * u, 6.8 * u, 0, 0, Math.PI * 2);
  ctx.fill();

  // 6x6 Heavy Military Truck Flatbed + Forward Cab
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-16.5 * u, 0.8 * u, 33 * u, 3.6 * u);

  // Truck forward armored cab (right side)
  ctx.fillStyle = isPlayer ? '#5b784e' : '#656e7a';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(0.85, 1.05 * u);
  ctx.beginPath();
  ctx.moveTo(4.2 * u, 1.4 * u);
  ctx.lineTo(4.2 * u, -8.5 * u);
  ctx.lineTo(13.2 * u, -8.5 * u);
  ctx.lineTo(16.2 * u, -3.5 * u);
  ctx.lineTo(16.2 * u, 1.4 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cab armored windshield
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(9.2 * u, -7.2 * u, 4.2 * u, 3.2 * u);

  // Three heavy truck tires
  for (const wx of [-12.0, -4.5, 11.2]) {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(wx * u, 4.6 * u, 3.6 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.arc(wx * u, 4.6 * u, 1.65 * u, 0, Math.PI * 2);
    ctx.fill();
  }

  // Elevated MLRS Multiple Rocket Launcher Pod (angled upwards!)
  ctx.save();
  ctx.translate(-5.5 * u, -5.2 * u);
  ctx.rotate(-0.48);

  // Launcher box housing
  ctx.fillStyle = isPlayer ? '#49633f' : '#535b66';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(0.9, 1.1 * u);
  ctx.beginPath();
  ctx.roundRect(-13.5 * u, -9.2 * u, 25.5 * u, 10.6 * u, 1.4 * u);
  ctx.fill();
  ctx.stroke();

  // Parallel rocket tube ribs
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = Math.max(0.8, 1.0 * u);
  for (const ry of [-6.4, -3.6, -0.8]) {
    ctx.beginPath();
    ctx.moveTo(-12.5 * u, ry * u);
    ctx.lineTo(11.2 * u, ry * u);
    ctx.stroke();
  }

  // Glowing orange/amber armed MLRS warhead tips at front face (exact reference image detail!)
  const glowPulse = 0.78 + Math.sin(t * 5.2 + cx * 0.08) * 0.22;
  ctx.fillStyle = `rgba(251, 146, 60, ${glowPulse})`;
  for (const ry of [-7.3, -4.5, -1.7]) {
    for (const rx of [10.4, 12.1]) {
      ctx.beginPath();
      ctx.arc(rx * u, ry * u, 1.35 * u, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  ctx.restore();
  if (highDetail && hpRatio < 0.5) {
    drawSmokeWisp(ctx, cx, cy - 11 * s, s, t, cx * 0.21, true);
  }
}

// =========================================================================
// 2.5D HIGH-DETAIL SUPERSAMPLED UNIT SPRITE CACHE (2x crisp detail + ultra-fast blit!)
// =========================================================================
const UNIT_SPRITE_W = 88;
const UNIT_SPRITE_H = 74;
const UNIT_SPRITE_OX = 44;
const UNIT_SPRITE_OY = 44;
const UNIT_SPRITE_DPR = 2;
const unitSpriteCache = new Map<string, HTMLCanvasElement>();

function renderUnitModelToCanvas(
  ctx: CanvasRenderingContext2D,
  unit: WcUnit,
  cx: number,
  cy: number,
  s: number,
  t: number,
  isEmbarked: boolean,
  highDetail: boolean,
  hpRatio: number
): void {
  const def = WC_UNITS[unit.type];
  const lvlScale = 0.88 + def.level * 0.032;

  if (isEmbarked) {
    drawTroopTransport(ctx, cx, cy, unit.owner, s, t, unit.countryId, highDetail);
  } else if (
    unit.type === 'militia' ||
    unit.type === 'infantry' ||
    unit.type === 'assault_infantry'
  ) {
    drawInfantrySquad(ctx, cx, cy, unit.owner, s * lvlScale, t, unit.countryId, highDetail, unit.type);
  } else if (unit.type === 'mech_infantry') {
    drawMechanizedInfantry(ctx, cx, cy, unit.owner, s * lvlScale, t, unit.countryId, highDetail, hpRatio);
  } else if (unit.type === 'commando') {
    drawCommandoSquad(ctx, cx, cy, unit.owner, s * lvlScale, t, unit.countryId, highDetail);
  } else if (unit.type === 'armored_car') {
    drawArmoredCar(ctx, cx, cy, unit.owner, s * 0.96, t, unit.countryId, highDetail, hpRatio);
  } else if (
    unit.type === 'light_tank' ||
    unit.type === 'tank' ||
    unit.type === 'tank_destroyer' ||
    unit.type === 'heavy_tank'
  ) {
    drawArmoredTank(
      ctx,
      cx,
      cy,
      unit.owner,
      unit.type,
      s * (0.8 + def.level * 0.045),
      t,
      unit.countryId,
      highDetail,
      hpRatio
    );
  } else if (unit.type === 'mortar_team') {
    drawMortarTeam(ctx, cx, cy, unit.owner, s * 0.95, t, unit.countryId, highDetail);
  } else if (unit.type === 'artillery' || unit.type === 'howitzer_155') {
    drawFieldArtillery(
      ctx,
      cx,
      cy,
      unit.owner,
      s * lvlScale,
      t,
      unit.countryId,
      highDetail,
      hpRatio,
      unit.type === 'howitzer_155'
    );
  } else if (unit.type === 'mobile_artillery') {
    drawMobileArtillery(ctx, cx, cy, unit.owner, s * lvlScale, t, unit.countryId, highDetail, hpRatio);
  } else if (unit.type === 'rocket_artillery') {
    drawRocketArtillery(ctx, cx, cy, unit.owner, s * lvlScale, t, unit.countryId, highDetail, hpRatio);
  } else if (unit.type === 'gunboat') {
    drawGunboat25D(ctx, cx, cy, unit.owner, s * 0.96, t, unit.countryId, highDetail, hpRatio);
  } else if (unit.type === 'submarine') {
    drawSubmarine25D(ctx, cx, cy, unit.owner, s * 1.0, t, unit.countryId, highDetail, hpRatio);
  } else {
    const shipClass: 'destroyer' | 'cruiser' | 'battleship' =
      unit.type === 'battleship' ? 'battleship' : unit.type === 'cruiser' ? 'cruiser' : 'destroyer';
    drawNavalWarship(
      ctx,
      cx,
      cy,
      unit.owner,
      shipClass,
      s * (0.85 + def.level * 0.042),
      t,
      unit.countryId,
      highDetail,
      hpRatio
    );
  }
}

function getCachedUnitSprite(
  unit: WcUnit,
  isEmbarked: boolean
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const key = `hd3|${unit.type}|${unit.owner}|${unit.countryId ?? ''}|${isEmbarked ? 1 : 0}`;
  const hit = unitSpriteCache.get(key);
  if (hit) return hit;

  if (unitSpriteCache.size >= 260) {
    unitSpriteCache.clear();
  }

  const sp = document.createElement('canvas');
  sp.width = UNIT_SPRITE_W * UNIT_SPRITE_DPR;
  sp.height = UNIT_SPRITE_H * UNIT_SPRITE_DPR;
  const sctx = sp.getContext('2d');
  if (!sctx) return null;
  sctx.scale(UNIT_SPRITE_DPR, UNIT_SPRITE_DPR);

  renderUnitModelToCanvas(sctx, unit, UNIT_SPRITE_OX, UNIT_SPRITE_OY, 1, 0, isEmbarked, true, 1);

  unitSpriteCache.set(key, sp);
  return sp;
}

function drawUnit25D(
  ctx: CanvasRenderingContext2D,
  unit: WcUnit,
  cx: number,
  cy: number,
  size: number,
  isSelected: boolean,
  t: number,
  isEmbarked = false,
  lowPowerMode = false
): void {
  const s = size / 42;
  const isPlayer = unit.owner === 'player';
  const isAlly = unit.owner === 'ally';
  const isNeutral = unit.owner === 'neutral';
  const def = WC_UNITS[unit.type];
  const exhausted = isPlayer && unit.hasMoved && unit.hasAttacked;
  const compact = size < 22;
  const highDetail = size >= (lowPowerMode ? 28 : 20);
  const hpRatio = Math.max(0, Math.min(1, unit.hp / Math.max(1, unit.maxHp)));

  // Fast strategic globe counter when zoomed far out
  if (size < 14) {
    ctx.save();
    if (exhausted) ctx.globalAlpha = 0.72;
    ctx.fillStyle = isPlayer
      ? '#38bdf8'
      : isAlly
      ? '#34d399'
      : isNeutral
      ? '#94a3b8'
      : '#ef4444';
    ctx.strokeStyle = isSelected ? '#fde047' : '#020617';
    ctx.lineWidth = isSelected ? 1.8 : 1;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(2.4, size * 0.28), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (unit.generalId) {
      drawCommanderOverheadPortrait(ctx, unit, cx, cy, Math.max(0.45, s), isSelected, lowPowerMode);
    }
    ctx.restore();
    return;
  }

  ctx.save();
  if (exhausted) {
    ctx.globalAlpha = 0.78;
  }

  // Selection pulsing golden tactical ring on terrain
  if (isSelected) {
    const pulse = 1 + Math.sin(t * 6) * 0.05;
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.34)';
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4 * s, 23.5 * s * pulse, 11.2 * s * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4 * s, 23.5 * s * pulse, 11.2 * s * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 2.5D Miniature Model: apply dynamic attack recoil / lunge + hit-impact shake!
  let animDx = 0;
  let animDy = 0;
  let muzzleAlpha = 0;
  const atkTimer = unit.attackAnimTimer ?? 0;
  const atkAngle = unit.attackAnimAngle ?? 0;
  if (atkTimer > 0) {
    const phase = Math.min(1, atkTimer / 0.30);
    const kick = Math.sin(phase * Math.PI);
    const isLunge = unit.attackAnimKind === 'lunge';
    const mag = (isLunge ? 6.5 : -5.5) * s * kick;
    animDx = Math.cos(atkAngle) * mag;
    animDy = Math.sin(atkAngle) * mag;
    if (phase > 0.42) {
      muzzleAlpha = (phase - 0.42) / 0.58;
    }
  }

  const hitActive = (unit.hitFlashTimer ?? 0) > 0 && !(unit.hitFlashDelay && unit.hitFlashDelay > 0);
  const hitPhase = hitActive ? Math.min(1, (unit.hitFlashTimer ?? 0) / 0.28) : 0;
  if (hitActive) {
    animDx += Math.sin(hitPhase * Math.PI * 5) * 2.6 * s * hitPhase;
  }

  const drawCx = cx + animDx;
  const modelY = cy - 2 * s + animDy;
  const useSpriteCache = lowPowerMode || (!isSelected && size < 38);
  const sprite = useSpriteCache ? getCachedUnitSprite(unit, isEmbarked) : null;
  if (sprite) {
    ctx.drawImage(
      sprite,
      drawCx - UNIT_SPRITE_OX * s,
      modelY - UNIT_SPRITE_OY * s,
      UNIT_SPRITE_W * s,
      UNIT_SPRITE_H * s
    );
    if (highDetail && hpRatio < 0.5 && !isInfantryUnit(unit.type)) {
      drawSmokeWisp(ctx, drawCx, modelY - 10 * s, s, t, drawCx * 0.21, true);
    }
  } else {
    renderUnitModelToCanvas(ctx, unit, drawCx, modelY, s, t, isEmbarked, highDetail, hpRatio);
  }

  // Crisp directional muzzle flash burst on unit firing!
  if (muzzleAlpha > 0.05) {
    const mfDist = (isArmorUnit(unit.type) || isArtilleryUnit(unit.type) ? 16 : 12) * s;
    const mfx = drawCx + Math.cos(atkAngle) * mfDist;
    const mfy = modelY - 3 * s + Math.sin(atkAngle) * mfDist;
    const mfR = (isInfantryUnit(unit.type) ? 5.5 : 8.5) * s * (0.7 + muzzleAlpha * 0.5);
    ctx.save();
    ctx.translate(mfx, mfy);
    ctx.rotate(atkAngle);
    ctx.globalAlpha = Math.min(1, muzzleAlpha);
    ctx.fillStyle = def.domain === 'sea' ? '#7dd3fc' : '#fb923c';
    ctx.beginPath();
    ctx.moveTo(mfR * 1.9, 0);
    ctx.lineTo(-mfR * 0.3, -mfR * 0.65);
    ctx.lineTo(mfR * 0.35, 0);
    ctx.lineTo(-mfR * 0.3, mfR * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(mfR * 0.3, 0, mfR * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Brief crimson-amber impact pulse when an enemy unit absorbs player damage
  if (hitActive && hitPhase > 0.04) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.88, hitPhase * 0.95);
    ctx.strokeStyle = '#ff4d6d';
    ctx.lineWidth = 2.6 * s;
    const hitR = (15 + (1 - hitPhase) * 9) * s;
    ctx.beginPath();
    ctx.ellipse(drawCx, cy + 3 * s, hitR * 1.18, hitR * 0.58, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 90, 110, 0.28)';
    ctx.beginPath();
    ctx.arc(drawCx, modelY - 2 * s, 11 * s * hitPhase, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Dug-in sandbag bunker perimeter around fortified land units
  if (unit.fortified && !isEmbarked && def.domain === 'land' && highDetail) {
    drawFortificationSandbags(ctx, cx, modelY + 1 * s, s);
  }

  if (compact) {
    // Compact high-contrast unit badge when zoomed out to continental scale
    ctx.fillStyle = isPlayer
      ? '#0284c7'
      : isAlly
      ? '#059669'
      : isNeutral
      ? '#64748b'
      : '#dc2626';
    ctx.strokeStyle = isSelected ? '#fde047' : '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy + 6, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (unit.generalId) {
      drawCommanderOverheadPortrait(ctx, unit, cx, cy, Math.max(0.6, s), isSelected, lowPowerMode);
    }
    ctx.restore();
    return;
  }

  // Sleek Beveled Metallic HP Pill Badge
  const pillY = cy + 16.5 * s;
  const pillW = Math.max(48, 52 * s);
  const pillH = Math.max(15, 16.5 * s);

  const pillGrad = ctx.createLinearGradient(cx, pillY - pillH / 2, cx, pillY + pillH / 2);
  pillGrad.addColorStop(0, 'rgba(18, 34, 60, 0.96)');
  pillGrad.addColorStop(1, 'rgba(4, 10, 20, 0.96)');
  ctx.fillStyle = pillGrad;
  ctx.strokeStyle = isSelected
    ? '#fde047'
    : isPlayer
    ? def.domain === 'sea'
      ? '#38bdf8'
      : '#38bdf8'
    : isAlly
    ? '#34d399'
    : isNeutral
    ? '#94a3b8'
    : '#ef4444';
  ctx.lineWidth = 1.45;
  ctx.beginPath();
  ctx.roundRect(cx - pillW / 2, pillY - pillH / 2, pillW, pillH, pillH / 2);
  ctx.fill();
  ctx.stroke();

  // Left circular faction emblem with crisp custom unit-class vector glyph
  const embR = pillH * 0.43;
  const embX = cx - pillW / 2 + embR + 1.5;
  ctx.fillStyle = isPlayer
    ? '#0284c7'
    : isAlly
    ? '#059669'
    : isNeutral
    ? '#475569'
    : '#b91c1c';
  ctx.beginPath();
  ctx.arc(embX, pillY, embR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 0.85;
  ctx.stroke();

  drawUnitBadgeGlyph(ctx, unit.type, embX, pillY, embR * 0.82);

  // Crisp White HP Number
  ctx.fillStyle = '#f8fafc';
  ctx.font = `bold ${Math.max(10, Math.round(11 * s))}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${unit.hp}`, cx + 6.5 * s, pillY + 0.5);

  // Sleek HP Bar tucked cleanly beneath pill
  const bw = pillW - 10;
  const bh = 3.2;
  const bx = cx - bw / 2;
  const by = pillY + pillH / 2 + 1.5;
  ctx.fillStyle = '#020617';
  ctx.fillRect(bx - 0.5, by - 0.5, bw + 1, bh + 1);
  ctx.fillStyle = hpRatio > 0.5 ? '#4ade80' : hpRatio > 0.25 ? '#facc15' : '#ef4444';
  ctx.fillRect(bx, by, bw * hpRatio, bh);

  // Ready-to-Act Lime Indicator Dot (top-left of pill)
  if (isPlayer && (!unit.hasMoved || !unit.hasAttacked)) {
    ctx.fillStyle = '#4ade80';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx - pillW / 2 + 2, pillY - pillH / 2, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Unit Tier Level Tag (Nv.1 .. Nv.5) on top-right of pill
  {
    const lvX = cx + pillW / 2 - 1;
    const lvY = pillY - pillH / 2 - 2.5;
    const isHighTier = def.level >= 5;
    const isMidTier = def.level >= 3;
    ctx.fillStyle = isHighTier
      ? 'rgba(88, 28, 135, 0.96)'
      : isMidTier
      ? 'rgba(120, 53, 15, 0.96)'
      : 'rgba(15, 23, 42, 0.96)';
    ctx.strokeStyle = isHighTier ? '#e879f9' : isMidTier ? '#fbbf24' : '#38bdf8';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(lvX - 11.5, lvY - 5.5, 23, 11, 3.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isHighTier ? '#fae8ff' : isMidTier ? '#fef08a' : '#e0f2fe';
    ctx.font = 'bold 7.5px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Nv.${def.level}`, lvX, lvY + 0.3);
  }

  // Fortified Metallic Shield Badge
  if (unit.fortified) {
    ctx.fillStyle = '#0ea5e9';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx - pillW / 2 + 2, pillY + pillH / 2 + 1, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 7.5px sans-serif';
    ctx.fillText('🛡', cx - pillW / 2 + 2, pillY + pillH / 2 + 1.5);
  }

  // Large WW2 Commander Portrait Medallion Floating Directly ABOVE the Vehicle
  if (unit.generalId) {
    drawCommanderOverheadPortrait(ctx, unit, cx, cy, s, isSelected, lowPowerMode);
  }

  ctx.textBaseline = 'alphabetic';
  ctx.restore();
}

/**
 * Draws a large, high-visibility WW2 commander photograph medallion floating directly
 * ABOVE the vehicle/unit (`cy - ...`) with a golden pointer chevron and star badge.
 */
function drawCommanderOverheadPortrait(
  ctx: CanvasRenderingContext2D,
  unit: WcUnit,
  cx: number,
  cy: number,
  s: number,
  isSelected: boolean,
  lowPowerMode = false
): void {
  if (!unit.generalId) return;
  const gen = WC_GENERALS[unit.generalId];
  const rad = Math.max(19, 24 * s);
  const gx = cx;
  const gy = cy - 22 * s - rad - 6;
  const skillReady = unit.owner === 'player' && (unit.commanderCooldown ?? 0) === 0;

  ctx.save();

  // Golden active buff aura around the vehicle
  if (unit.commanderBuffActive) {
    ctx.save();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy - 2 * s, 21 * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Soft drop shadow behind overhead portrait medallion
  ctx.save();
  ctx.fillStyle = 'rgba(2, 6, 23, 0.65)';
  ctx.beginPath();
  ctx.arc(gx, gy + 2, rad + 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Outer skill-ready / selected glowing ring
  if (skillReady || isSelected) {
    ctx.save();
    ctx.strokeStyle = isSelected ? '#fde047' : gen.accentHex;
    ctx.globalAlpha = isSelected ? 0.9 : 0.72;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(gx, gy, rad + 3.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Downward pointer triangle connecting the portrait directly to the top of the vehicle
  ctx.fillStyle = gen.accentHex;
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(gx - 5.5, gy + rad - 1);
  ctx.lineTo(gx + 5.5, gy + rad - 1);
  ctx.lineTo(gx, gy + rad + 6.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Clipped circular WW2 photograph of the commander
  const portraitImg = getCommanderPortraitImage(unit.generalId);
  ctx.save();
  ctx.beginPath();
  ctx.arc(gx, gy, rad, 0, Math.PI * 2);
  ctx.fillStyle = '#0f172a';
  ctx.fill();
  if (portraitImg) {
    ctx.clip();
    ctx.drawImage(portraitImg, gx - rad, gy - rad, rad * 2, rad * 2);
  } else {
    ctx.fillStyle = '#fde047';
    ctx.font = `bold ${Math.round(rad * 0.95)}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', gx, gy + 0.5);
  }
  ctx.restore();

  // Metallic double bezel around portrait
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(gx, gy, rad, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = isSelected ? '#fde047' : gen.accentHex;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(gx, gy, rad, 0, Math.PI * 2);
  ctx.stroke();

  // Golden Commander Star Crest on top-right rim of the portrait
  const badgeR = Math.max(5.5, rad * 0.34);
  const bx = gx + rad * 0.72;
  const by = gy - rad * 0.72;
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fde047';
  ctx.font = `bold ${Math.max(8, Math.round(badgeR * 1.35))}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', bx, by + 0.5);

  // Compact commander surname pill right above/below portrait when zoomed in
  if (s >= 0.72) {
    const shortLabel = gen.name.replace(/^(Gral\.|Mcal\.|Alm\.)\s*/, '');
    const tagFontSize = Math.max(8, Math.round(9.2 * s));
    ctx.font = `bold ${tagFontSize}px sans-serif`;
    const textW = lowPowerMode
      ? shortLabel.length * tagFontSize * 0.6
      : ctx.measureText(shortLabel).width;
    const tagW = textW + 10;
    const tagH = Math.max(11, Math.round(12 * s));
    const tagY = gy - rad - tagH * 0.55;
    ctx.fillStyle = 'rgba(9, 21, 41, 0.92)';
    ctx.strokeStyle = gen.accentHex;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(gx - tagW / 2, tagY - tagH / 2, tagW, tagH, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(shortLabel, gx, tagY + 0.5);
  }

  ctx.restore();
}

// =========================================================================
// HIGH-RESOLUTION OFFSCREEN BAKED 1:50m WORLD ATLAS CACHE (60 FPS!)
// =========================================================================

interface ConqueredTileEntry {
  col: number;
  row: number;
  owner: WcFaction;
  countryId?: string;
}

interface ConqueredFrontlinePath {
  colorHex: string;
  owner: WcFaction;
  path: Path2D;
}

interface BakedWorldAtlasCache {
  canvas: HTMLCanvasElement;
  key: string;
  campaignId: string;
  terrainVersion: number;
  amblyopicLeft: boolean;
  lowPowerMode: boolean;
  worldUnitWidth: number;
  worldUnitHeight: number;
  countryDomOwner: Map<string, WcFaction>;
  countryDomSovereign: Map<string, string>;
  conqueredTiles: ConqueredTileEntry[];
  conqueredFrontlinePaths: ConqueredFrontlinePath[];
}

interface BakedWorldBaseLayerCache {
  baseKey: string;
  landCanvas: HTMLCanvasElement;
  bordersKey: string;
  bordersCanvas: HTMLCanvasElement;
  width: number;
  height: number;
  scale: number;
}

let bakedWorldBaseLayer: BakedWorldBaseLayerCache | null = null;

interface BakedCampaignTerrainCache {
  canvas: HTMLCanvasElement;
  campaignId: string;
  terrainVersion: number;
  amblyopicLeft: boolean;
  lowPowerMode: boolean;
  bakedHexSize: number;
  padX: number;
  padY: number;
}

interface CachedRoadSegment {
  aCol: number;
  aRow: number;
  bCol: number;
  bRow: number;
  curveFactor: number;
}

let bakedAtlasCache: BakedWorldAtlasCache | null = null;
let bakedCampaignCache: BakedCampaignTerrainCache | null = null;
const cachedRoadSegmentsByCampaign = new Map<string, CachedRoadSegment[]>();

// Cached ocean backdrop gradients (avoid allocating 2 gradients every frame)
let cachedOceanGradKey = '';
let cachedOceanGrad: CanvasGradient | null = null;
let cachedOceanSheen: CanvasGradient | null = null;
let cachedOceanCtx: CanvasRenderingContext2D | null = null;

function getCountryTerritoryColor(
  countryId: string | undefined,
  owner: WcFaction,
  eraCountryMap: Record<string, WcCountryDef>,
  amblyopicLeft: boolean
): string {
  if (countryId) {
    const cDef = eraCountryMap[countryId] ?? WORLD_COUNTRY_MAP[countryId];
    if (cDef?.colorHex) return cDef.colorHex;
  }
  if (owner === 'player') return amblyopicLeft ? '#38bdf8' : '#29b6f6';
  if (owner === 'ally') return '#34d399';
  if (owner === 'enemy') return '#ef4444';
  return '#94a3b8';
}

function hashString32(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  }
  return h >>> 0;
}

function computeWorldAtlasStateSignature(
  campaign: WcCampaignDef,
  tiles: WcTile[][],
  cities: WcCity[],
  amblyopicLeft: boolean
): {
  key: string;
  countryDomOwner: Map<string, WcFaction>;
  countryDomSovereign: Map<string, string>;
  conqueredTiles: ConqueredTileEntry[];
} {
  const eraYear = (campaign.worldEraYear as WcHistoricalYear | undefined) ?? getActiveWorldEra();
  const rawToSov = getEraRawToSovereignMap(eraYear);

  // Track city control per original sovereign country
  const countryDomOwner = new Map<string, WcFaction>();
  const countryDomSovereign = new Map<string, string>();
  const votes = new Map<string, Record<WcFaction, number>>();
  let citySig = '';
  for (let i = 0; i < cities.length; i++) {
    const ct = cities[i];
    const code =
      ct.owner === 'player' ? 'p' : ct.owner === 'ally' ? 'a' : ct.owner === 'enemy' ? 'e' : 'n';
    citySig += `${code}${ct.countryId ?? ''},`;
    const rawOrigCityCid = campaign.tileCountryMap?.[hexKey(ct.col, ct.row)] ?? ct.countryId;
    const origCityCid = rawOrigCityCid ? (rawToSov[rawOrigCityCid] ?? rawOrigCityCid) : undefined;
    if (!origCityCid) continue;
    let v = votes.get(origCityCid);
    if (!v) {
      v = { player: 0, ally: 0, enemy: 0, neutral: 0 };
      votes.set(origCityCid, v);
    }
    v[ct.owner] += ct.level;
  }
  for (const [cid, v] of votes.entries()) {
    let best: WcFaction = 'neutral';
    let bestScore = -1;
    for (const f of ['player', 'ally', 'enemy', 'neutral'] as const) {
      if (v[f] > bestScore) {
        bestScore = v[f];
        best = f;
      }
    }
    countryDomOwner.set(cid, best);
  }

  // Detect every land tile whose controlling country or faction differs from its initial sovereign country
  let conquestHash = 2166136261;
  const conqueredTiles: ConqueredTileEntry[] = [];
  const origTotalTiles = new Map<string, number>();
  const origConquerorCounts = new Map<string, Map<string, { count: number; owner: WcFaction }>>();

  for (let r = 0; r < campaign.rows; r++) {
    const row = tiles[r];
    for (let c = 0; c < campaign.cols; c++) {
      const tile = row[c];
      if (tile.terrain === 'ocean') continue;
      const rawOrigCid = campaign.tileCountryMap?.[hexKey(c, r)];
      const origCid = rawOrigCid ? (rawToSov[rawOrigCid] ?? rawOrigCid) : undefined;
      const origOwner =
        (origCid && campaign.countryInitialOwner?.[origCid]) ??
        (rawOrigCid && campaign.countryInitialOwner?.[rawOrigCid]) ??
        'neutral';

      const rawCurCid =
        tile.countryId ??
        (tile.owner === 'player' ? campaign.playerCountryId : rawOrigCid);
      const curCid = rawCurCid ? (rawToSov[rawCurCid] ?? rawCurCid) : origCid;
      const curOwner = tile.owner;

      if (origCid) {
        origTotalTiles.set(origCid, (origTotalTiles.get(origCid) ?? 0) + 1);
        if (curCid) {
          let cmap = origConquerorCounts.get(origCid);
          if (!cmap) {
            cmap = new Map();
            origConquerorCounts.set(origCid, cmap);
          }
          const prev = cmap.get(curCid);
          cmap.set(curCid, { count: (prev?.count ?? 0) + 1, owner: curOwner });
        }
      }

      if (curCid !== origCid || curOwner !== origOwner) {
        conqueredTiles.push({
          col: c,
          row: r,
          owner: curOwner,
          countryId: curCid,
        });
        const oCode =
          curOwner === 'player' ? 1 : curOwner === 'ally' ? 2 : curOwner === 'enemy' ? 3 : 4;
        const cidHash = curCid ? hashString32(curCid) : 0;
        conquestHash = Math.imul(
          conquestHash ^ ((r << 10) ^ (c << 2) ^ oCode ^ cidHash),
          16777619
        );
      }
    }
  }

  // If 100% of an original country's tiles now belong to a single conquering country (capitulation),
  // update countryDomSovereign and countryDomOwner so its full 1:50m vector polygon also takes the conqueror's color
  for (const [origCid, total] of origTotalTiles.entries()) {
    const cmap = origConquerorCounts.get(origCid);
    if (!cmap || total <= 0) continue;
    for (const [conqCid, info] of cmap.entries()) {
      if (info.count === total) {
        countryDomSovereign.set(origCid, conqCid);
        countryDomOwner.set(origCid, info.owner);
      }
    }
  }

  const key = `${eraYear}|${campaign.playerCountryId ?? ''}|${amblyopicLeft ? 1 : 0}|${citySig}|${conqueredTiles.length}|${conquestHash >>> 0}`;
  return { key, countryDomOwner, countryDomSovereign, conqueredTiles };
}

function getOrBakeWorldAtlas(
  campaign: WcCampaignDef,
  tiles: WcTile[][],
  cities: WcCity[],
  amblyopicLeft: boolean,
  terrainVersion = -1,
  lowPowerMode = false
): BakedWorldAtlasCache {
  // O(1) fast path: when terrainVersion is tracked and unchanged, skip the 15,456-tile scan completely!
  if (
    terrainVersion >= 0 &&
    bakedAtlasCache &&
    bakedAtlasCache.campaignId === campaign.id &&
    bakedAtlasCache.terrainVersion === terrainVersion &&
    bakedAtlasCache.amblyopicLeft === amblyopicLeft &&
    bakedAtlasCache.lowPowerMode === lowPowerMode
  ) {
    return bakedAtlasCache;
  }

  const { key, countryDomOwner, countryDomSovereign, conqueredTiles } =
    computeWorldAtlasStateSignature(campaign, tiles, cities, amblyopicLeft);
  if (
    bakedAtlasCache &&
    bakedAtlasCache.key === key &&
    bakedAtlasCache.lowPowerMode === lowPowerMode
  ) {
    bakedAtlasCache.campaignId = campaign.id;
    bakedAtlasCache.terrainVersion = terrainVersion;
    bakedAtlasCache.amblyopicLeft = amblyopicLeft;
    return bakedAtlasCache;
  }

  const eraYear = (campaign.worldEraYear as WcHistoricalYear | undefined) ?? getActiveWorldEra();
  const rawToSov = getEraRawToSovereignMap(eraYear);
  const eraCountryMap = getEraCountryMap(eraYear);
  const eraBorderPath = getEraBorderPath(String(eraYear), rawToSov);

  const atlas = getWorldAtlasVectorData();
  // Crisp baked offscreen atlas resolution (baked ONCE per conquest/era — 0 per-frame cost!)
  const ATLAS_W = lowPowerMode ? 1800 : 2800;
  const scale = ATLAS_W / atlas.worldUnitWidth;
  const ATLAS_H = Math.ceil(atlas.worldUnitHeight * scale);

  // Build sovereign + owner signature for base political & borders layers (only changes on city/country capitulation!)
  let sovSig = '';
  for (const [k, v] of countryDomSovereign.entries()) sovSig += `${k}=${v};`;
  let domSig = '';
  for (const [k, v] of countryDomOwner.entries()) domSig += `${k}=${v[0]};`;

  const baseKey = `${campaign.id}|${eraYear}|${ATLAS_W}|${amblyopicLeft ? 1 : 0}|${sovSig}|${domSig}`;
  const bordersKey = `${eraYear}|${ATLAS_W}|${domSig}`;

  // Layer 1: Cached Base Land Canvas (strictly clipped to 1:50m landPath — ocean alpha === 0!)
  // Baked ONCE per match (or on full country capitulation), using 5 batched biome fills instead of 6,000+ individual fills!
  if (!bakedWorldBaseLayer || bakedWorldBaseLayer.baseKey !== baseKey) {
    const landCanvas = bakedWorldBaseLayer?.landCanvas ?? document.createElement('canvas');
    if (landCanvas.width !== ATLAS_W || landCanvas.height !== ATLAS_H) {
      landCanvas.width = ATLAS_W;
      landCanvas.height = ATLAS_H;
    }
    const lctx = landCanvas.getContext('2d');
    if (lctx) {
      lctx.clearRect(0, 0, ATLAS_W, ATLAS_H);
      lctx.save();
      lctx.scale(scale, scale);
      lctx.fillStyle = '#688d42';
      lctx.fill(atlas.landPath);

      lctx.save();
      lctx.clip(atlas.landPath);

      // Batch all physical biome hexes into 5 single fill() passes!
      lctx.save();
      lctx.scale(1 / scale, 1 / scale);
      const biomePaths: Record<'desert' | 'forest' | 'mountain' | 'city' | 'plain', Path2D> = {
        desert: new Path2D(),
        forest: new Path2D(),
        mountain: new Path2D(),
        city: new Path2D(),
        plain: new Path2D(),
      };
      const hexRad = scale * 1.12;
      for (let r = 0; r < campaign.rows; r++) {
        const row = tiles[r];
        for (let c = 0; c < campaign.cols; c++) {
          const tile = row[c];
          if (tile.terrain === 'ocean') continue;
          const { x, y } = hexToPixel(c, r, scale, 0, 0);
          const bucket =
            tile.terrain === 'desert'
              ? biomePaths.desert
              : tile.terrain === 'forest'
              ? biomePaths.forest
              : tile.terrain === 'mountain'
              ? biomePaths.mountain
              : tile.terrain === 'city'
              ? biomePaths.city
              : biomePaths.plain;
          appendHexSubpath(bucket, x, y, hexRad);
        }
      }
      lctx.fillStyle = '#739a44';
      lctx.fill(biomePaths.plain);
      lctx.fillStyle = '#c8925c';
      lctx.fill(biomePaths.desert);
      lctx.fillStyle = '#3d6b32';
      lctx.fill(biomePaths.forest);
      lctx.fillStyle = '#63685d';
      lctx.fill(biomePaths.mountain);
      lctx.fillStyle = '#5d7c4c';
      lctx.fill(biomePaths.city);
      lctx.restore();

      // Distinct 1:50m political fill for all sovereign nations & their historical territories
      for (const [cid, cPath] of atlas.countryPaths.entries()) {
        const effCid = rawToSov[cid] ?? cid;
        const controllingCid = countryDomSovereign.get(effCid) ?? effCid;
        const domOwner =
          countryDomOwner.get(effCid) ?? campaign.countryInitialOwner?.[effCid] ?? 'neutral';
        lctx.globalAlpha = domOwner === 'player' ? 0.58 : 0.50;
        lctx.fillStyle = getCountryTerritoryColor(
          controllingCid,
          domOwner,
          eraCountryMap,
          amblyopicLeft
        );
        lctx.fill(cPath);
      }
      lctx.restore(); // end clip
      lctx.restore();
    }

    const bordersCanvas = bakedWorldBaseLayer?.bordersCanvas ?? document.createElement('canvas');
    bakedWorldBaseLayer = {
      baseKey,
      landCanvas,
      bordersKey: bakedWorldBaseLayer?.bordersKey === bordersKey ? bordersKey : '',
      bordersCanvas,
      width: ATLAS_W,
      height: ATLAS_H,
      scale,
    };
  }

  // Layer 2: Cached Borders + Coastlines + Diplomatic Outlines Canvas (baked ONCE unless city/country control changes!)
  if (bakedWorldBaseLayer.bordersKey !== bordersKey) {
    const bordersCanvas = bakedWorldBaseLayer.bordersCanvas;
    if (bordersCanvas.width !== ATLAS_W || bordersCanvas.height !== ATLAS_H) {
      bordersCanvas.width = ATLAS_W;
      bordersCanvas.height = ATLAS_H;
    }
    const octx = bordersCanvas.getContext('2d');
    if (octx) {
      octx.clearRect(0, 0, ATLAS_W, ATLAS_H);
      octx.save();
      octx.scale(scale, scale);
      octx.lineJoin = 'round';
      octx.lineCap = 'round';

      // Diplomatic vector outlines
      for (const [cid, cPath] of atlas.countryPaths.entries()) {
        const effCid = rawToSov[cid] ?? cid;
        const f =
          countryDomOwner.get(effCid) ?? campaign.countryInitialOwner?.[effCid] ?? 'neutral';
        if (f === 'neutral') continue;
        octx.strokeStyle =
          f === 'player'
            ? 'rgba(56, 189, 248, 0.82)'
            : f === 'ally'
            ? 'rgba(52, 211, 153, 0.52)'
            : 'rgba(248, 70, 96, 0.50)';
        octx.lineWidth = (f === 'player' ? 2.8 : 1.8) / scale;
        octx.stroke(cPath);
      }

      // Crisp dark 1:50m maritime coastlines
      octx.strokeStyle = 'rgba(3, 12, 26, 0.94)';
      octx.lineWidth = 1.8 / scale;
      octx.stroke(atlas.coastPath);

      // Era-accurate international political borders
      octx.strokeStyle = 'rgba(4, 9, 20, 0.95)';
      octx.lineWidth = 2.8 / scale;
      octx.stroke(eraBorderPath);

      octx.strokeStyle = 'rgba(255, 251, 235, 0.92)';
      octx.lineWidth = 1.05 / scale;
      octx.stroke(eraBorderPath);

      // Subtle outer shelf glow placed strictly BEHIND coastlines & land
      octx.globalCompositeOperation = 'destination-over';
      octx.strokeStyle = 'rgba(186, 242, 255, 0.44)';
      octx.lineWidth = 2.2 / scale;
      octx.stroke(atlas.coastPath);

      octx.strokeStyle = 'rgba(34, 184, 214, 0.28)';
      octx.lineWidth = 5.2 / scale;
      octx.stroke(atlas.coastPath);
      octx.restore();
    }
    bakedWorldBaseLayer.bordersKey = bordersKey;
  }

  // Layer 3: ULTRA-FAST Composite (~1ms instead of 250ms!) using GPU source-atop masking!
  const canvas = bakedAtlasCache?.canvas ?? document.createElement('canvas');
  if (canvas.width !== ATLAS_W || canvas.height !== ATLAS_H) {
    canvas.width = ATLAS_W;
    canvas.height = ATLAS_H;
  }

  const bctx = canvas.getContext('2d');
  if (bctx) {
    bctx.clearRect(0, 0, ATLAS_W, ATLAS_H);
    bctx.globalCompositeOperation = 'source-over';
    bctx.globalAlpha = 1;
    bctx.drawImage(bakedWorldBaseLayer.landCanvas, 0, 0);

    // Stamp conquered hexes batched by biome + color, hardware-masked to exact 1:50m coastlines via source-atop!
    if (conqueredTiles.length > 0) {
      bctx.save();
      bctx.globalCompositeOperation = 'source-atop';
      const hexRad = scale * 1.12;

      // Pass 1: Batched biome reset underneath conquered hexes
      const eraseByBiome = new Map<string, Path2D>();
      const paintByStyle = new Map<string, { color: string; alpha: number; path: Path2D }>();
      for (let i = 0; i < conqueredTiles.length; i++) {
        const ct = conqueredTiles[i];
        const tile = tiles[ct.row]?.[ct.col];
        if (!tile) continue;
        const { x, y } = hexToPixel(ct.col, ct.row, scale, 0, 0);

        const biomeColor =
          tile.terrain === 'desert'
            ? '#c8925c'
            : tile.terrain === 'forest'
            ? '#3d6b32'
            : tile.terrain === 'mountain'
            ? '#63685d'
            : tile.terrain === 'city'
            ? '#5d7c4c'
            : '#739a44';
        let ep = eraseByBiome.get(biomeColor);
        if (!ep) {
          ep = new Path2D();
          eraseByBiome.set(biomeColor, ep);
        }
        appendHexSubpath(ep, x, y, hexRad);

        const cHex = getCountryTerritoryColor(ct.countryId, ct.owner, eraCountryMap, amblyopicLeft);
        const alpha = ct.owner === 'player' ? 0.78 : 0.74;
        const pKey = `${cHex}|${alpha}`;
        let group = paintByStyle.get(pKey);
        if (!group) {
          group = { color: cHex, alpha, path: new Path2D() };
          paintByStyle.set(pKey, group);
        }
        appendHexSubpath(group.path, x, y, hexRad);
      }

      bctx.globalAlpha = 0.96;
      for (const [color, path] of eraseByBiome.entries()) {
        bctx.fillStyle = color;
        bctx.fill(path);
      }
      for (const group of paintByStyle.values()) {
        bctx.globalAlpha = group.alpha;
        bctx.fillStyle = group.color;
        bctx.fill(group.path);
      }
      bctx.restore();
    }

    // Stamp crisp cached borders, diplomatic outlines, and coastlines in 1 single drawImage!
    bctx.globalCompositeOperation = 'source-over';
    bctx.globalAlpha = 1;
    bctx.drawImage(bakedWorldBaseLayer.bordersCanvas, 0, 0);
  }

  // Precompute conquered frontline perimeter Path2Ds in world-unit coordinates ONCE (eliminates per-frame neighbor scans!)
  const conqueredFrontlinePaths: ConqueredFrontlinePath[] = [];
  if (conqueredTiles.length > 0) {
    const pathMap = new Map<string, ConqueredFrontlinePath>();
    for (let i = 0; i < conqueredTiles.length; i++) {
      const ct = conqueredTiles[i];
      const wx = SQRT3 * (ct.col + 0.5 * (ct.row & 1));
      const wy = 1.5 * ct.row;
      const ctColor = getCountryTerritoryColor(
        ct.countryId,
        ct.owner,
        eraCountryMap,
        amblyopicLeft
      );

      for (let e = 0; e < 6; e++) {
        const nb = getNeighborTile(tiles, ct.col, ct.row, e);
        if (!nb || nb.terrain === 'ocean') continue;
        const rawNbCid =
          nb.countryId ??
          (nb.owner === 'player'
            ? campaign.playerCountryId
            : campaign.tileCountryMap?.[hexKey(nb.col, nb.row)]);
        const nbCid = rawNbCid ? (rawToSov[rawNbCid] ?? rawNbCid) : undefined;
        if (nbCid !== ct.countryId || nb.owner !== ct.owner) {
          const eNext = (e + 1) % 6;
          let entry = pathMap.get(ctColor);
          if (!entry) {
            entry = { colorHex: ctColor, owner: ct.owner, path: new Path2D() };
            pathMap.set(ctColor, entry);
          }
          entry.path.moveTo(wx + 0.93 * HEX_COS[e], wy + 0.93 * HEX_SIN[e]);
          entry.path.lineTo(wx + 0.93 * HEX_COS[eNext], wy + 0.93 * HEX_SIN[eNext]);
        }
      }
    }
    for (const entry of pathMap.values()) {
      conqueredFrontlinePaths.push(entry);
    }
  }

  bakedAtlasCache = {
    canvas,
    key,
    campaignId: campaign.id,
    terrainVersion,
    amblyopicLeft,
    lowPowerMode,
    worldUnitWidth: atlas.worldUnitWidth,
    worldUnitHeight: atlas.worldUnitHeight,
    countryDomOwner,
    countryDomSovereign,
    conqueredTiles,
    conqueredFrontlinePaths,
  };
  return bakedAtlasCache;
}

function getOrBakeCampaignTerrain(
  campaign: WcCampaignDef,
  tiles: WcTile[][],
  amblyopicLeft: boolean,
  terrainVersion: number,
  lowPowerMode: boolean
): BakedCampaignTerrainCache {
  if (
    terrainVersion >= 0 &&
    bakedCampaignCache &&
    bakedCampaignCache.campaignId === campaign.id &&
    bakedCampaignCache.terrainVersion === terrainVersion &&
    bakedCampaignCache.amblyopicLeft === amblyopicLeft &&
    bakedCampaignCache.lowPowerMode === lowPowerMode
  ) {
    return bakedCampaignCache;
  }

  // Crisp offscreen terrain bake resolution (baked ONCE per territory capture — 0 per-frame cost!)
  const bakedHexSize = lowPowerMode ? 38 : 48;
  const padX = Math.ceil(bakedHexSize * 1.8);
  const padY = Math.ceil(bakedHexSize * 1.8);
  const canvasW = Math.ceil((campaign.cols + 1) * bakedHexSize * SQRT3 + padX * 2);
  const canvasH = Math.ceil((campaign.rows + 1) * bakedHexSize * 1.5 + padY * 2);

  const canvas = bakedCampaignCache?.canvas ?? document.createElement('canvas');
  if (canvas.width !== canvasW || canvas.height !== canvasH) {
    canvas.width = canvasW;
    canvas.height = canvasH;
  }

  const bctx = canvas.getContext('2d');
  if (bctx) {
    bctx.clearRect(0, 0, canvasW, canvasH);

    // 1. Coastline turquoise shelf & shallow surf halos
    for (let r = 0; r < campaign.rows; r++) {
      for (let c = 0; c < campaign.cols; c++) {
        const tile = tiles[r][c];
        if (tile.terrain === 'ocean') continue;
        let bordersOcean = false;
        for (let e = 0; e < 6; e++) {
          const nb = getNeighborTile(tiles, c, r, e);
          if (!nb || nb.terrain === 'ocean') {
            bordersOcean = true;
            break;
          }
        }
        if (bordersOcean) {
          const { x, y } = hexToPixel(c, r, bakedHexSize, padX, padY);
          traceHexPath(bctx, x, y, bakedHexSize + 6.5);
          bctx.fillStyle = 'rgba(34, 184, 214, 0.28)';
          bctx.fill();

          traceHexPath(bctx, x, y, bakedHexSize + 2.4);
          bctx.fillStyle = 'rgba(186, 242, 255, 0.45)';
          bctx.fill();
        }
      }
    }

    // 2. Rich biome land hex gradients + faction ownership wash + crisp batched hex borders
    for (let r = 0; r < campaign.rows; r++) {
      for (let c = 0; c < campaign.cols; c++) {
        const tile = tiles[r][c];
        if (tile.terrain === 'ocean') continue;
        const { x, y } = hexToPixel(c, r, bakedHexSize, padX, padY);
        traceHexPath(bctx, x, y, bakedHexSize);
        const grad = bctx.createLinearGradient(
          x - bakedHexSize * 0.7,
          y - bakedHexSize * 0.7,
          x + bakedHexSize * 0.7,
          y + bakedHexSize * 0.7
        );
        if (tile.terrain === 'desert') {
          grad.addColorStop(0, '#c98e59');
          grad.addColorStop(1, '#945b35');
        } else if (tile.terrain === 'forest') {
          grad.addColorStop(0, tile.owner === 'enemy' ? '#5e6535' : '#4a7a33');
          grad.addColorStop(1, tile.owner === 'enemy' ? '#3d4123' : '#2c4d21');
        } else if (tile.terrain === 'mountain') {
          grad.addColorStop(0, tile.owner === 'enemy' ? '#7b604b' : '#5f7356');
          grad.addColorStop(1, tile.owner === 'enemy' ? '#4a3a30' : '#3a4a3f');
        } else if (tile.terrain === 'city') {
          grad.addColorStop(0, tile.owner === 'enemy' ? '#8c644d' : '#5b8248');
          grad.addColorStop(1, tile.owner === 'enemy' ? '#5c4135' : '#3d5a35');
        } else if (tile.owner === 'enemy') {
          grad.addColorStop(0, '#a97a4f');
          grad.addColorStop(1, '#7c5335');
        } else {
          grad.addColorStop(0, '#7ba842');
          grad.addColorStop(1, '#4c742b');
        }
        bctx.fillStyle = grad;
        bctx.fill();

        if (tile.owner === 'player') {
          bctx.save();
          bctx.globalAlpha = amblyopicLeft ? 0.42 : 0.36;
          bctx.fillStyle = campaign.playerFlagHex || '#38bdf8';
          bctx.fill();
          bctx.restore();
        } else if (tile.owner === 'ally') {
          bctx.fillStyle = 'rgba(16, 185, 129, 0.30)';
          bctx.fill();
        } else if (tile.owner === 'enemy') {
          bctx.save();
          bctx.globalAlpha = 0.34;
          bctx.fillStyle = campaign.enemyFlagHex || '#ef4444';
          bctx.fill();
          bctx.restore();
        }
      }
    }

    // Batched subtle hex grid mesh (1 stroke call for all tiles!)
    bctx.strokeStyle = 'rgba(226, 232, 240, 0.16)';
    bctx.lineWidth = 0.9;
    bctx.beginPath();
    for (let r = 0; r < campaign.rows; r++) {
      for (let c = 0; c < campaign.cols; c++) {
        const tile = tiles[r][c];
        const { x, y } = hexToPixel(c, r, bakedHexSize, padX, padY);
        const rad = tile.terrain === 'ocean' ? bakedHexSize : bakedHexSize - 0.4;
        for (let i = 0; i < 6; i++) {
          const ang = (Math.PI / 180) * (60 * i - 30);
          const hx = x + rad * Math.cos(ang);
          const hy = y + rad * Math.sin(ang);
          if (i === 0) bctx.moveTo(hx, hy);
          else bctx.lineTo(hx, hy);
        }
        bctx.closePath();
      }
    }
    bctx.stroke();

    // 3. Static interior rivers (baked once!)
    for (let r = 1; r < campaign.rows - 1; r++) {
      for (let c = 1; c < campaign.cols - 1; c++) {
        const tile = tiles[r][c];
        if (tile.terrain === 'ocean' || tile.terrain === 'mountain') continue;
        if (hash2(c, r, 108) > 0.86) {
          const { x, y } = hexToPixel(c, r, bakedHexSize, padX, padY);
          const edgeIdx = Math.floor(hash2(c, r, 109) * 3);
          const nb = getNeighborTile(tiles, c, r, edgeIdx);
          if (nb && nb.terrain !== 'ocean') {
            const p1 = getHexCorner(x, y, bakedHexSize, edgeIdx);
            const p2 = getHexCorner(x, y, bakedHexSize, (edgeIdx + 1) % 6);
            bctx.lineCap = 'round';
            bctx.strokeStyle = 'rgba(226, 209, 168, 0.68)';
            bctx.lineWidth = 5.2;
            bctx.beginPath();
            bctx.moveTo(p1.x, p1.y);
            bctx.lineTo(p2.x, p2.y);
            bctx.stroke();

            bctx.strokeStyle = '#1e88e5';
            bctx.lineWidth = 3.0;
            bctx.beginPath();
            bctx.moveTo(p1.x, p1.y);
            bctx.lineTo(p2.x, p2.y);
            bctx.stroke();
          }
        }
      }
    }

    // 4. Static 2.5D terrain details (Mountains, Forests, Dunes) baked once!
    for (let r = 0; r < campaign.rows; r++) {
      for (let c = 0; c < campaign.cols; c++) {
        const tile = tiles[r][c];
        if (tile.terrain === 'ocean' || tile.terrain === 'city' || tile.terrain === 'plain') continue;
        const { x, y } = hexToPixel(c, r, bakedHexSize, padX, padY);
        drawTerrainDetail(bctx, tile, x, y, bakedHexSize, 0);
      }
    }

    // 5. Faction Frontline Glow Borders baked once per territory change!
    const enemyEdges: Array<[number, number, number, number]> = [];
    const allyEdges: Array<[number, number, number, number]> = [];
    const playerEdges: Array<[number, number, number, number]> = [];
    for (let r = 0; r < campaign.rows; r++) {
      for (let c = 0; c < campaign.cols; c++) {
        const tile = tiles[r][c];
        if (tile.terrain === 'ocean' || tile.owner === 'neutral') continue;
        const { x, y } = hexToPixel(c, r, bakedHexSize, padX, padY);
        for (let e = 0; e < 6; e++) {
          const nb = getNeighborTile(tiles, c, r, e);
          if (!nb || nb.terrain === 'ocean' || nb.owner !== tile.owner) {
            const p1 = getHexCorner(x, y, bakedHexSize * 0.96, e);
            const p2 = getHexCorner(x, y, bakedHexSize * 0.96, (e + 1) % 6);
            if (tile.owner === 'player') playerEdges.push([p1.x, p1.y, p2.x, p2.y]);
            else if (tile.owner === 'ally') allyEdges.push([p1.x, p1.y, p2.x, p2.y]);
            else enemyEdges.push([p1.x, p1.y, p2.x, p2.y]);
          }
        }
      }
    }

    const strokeBakedEdges = (
      edges: Array<[number, number, number, number]>,
      outer: string,
      mid: string,
      core: string
    ) => {
      if (edges.length === 0) return;
      bctx.save();
      bctx.lineCap = 'round';
      bctx.beginPath();
      for (const [x1, y1, x2, y2] of edges) {
        bctx.moveTo(x1, y1);
        bctx.lineTo(x2, y2);
      }
      const sc = bakedHexSize / 42;
      bctx.strokeStyle = outer;
      bctx.lineWidth = 6.0 * sc;
      bctx.stroke();
      bctx.strokeStyle = mid;
      bctx.lineWidth = 2.8 * sc;
      bctx.stroke();
      bctx.strokeStyle = core;
      bctx.lineWidth = 1.1 * sc;
      bctx.stroke();
      bctx.restore();
    };
    strokeBakedEdges(enemyEdges, 'rgba(239, 68, 68, 0.26)', 'rgba(248, 70, 96, 0.85)', '#fecdd3');
    strokeBakedEdges(allyEdges, 'rgba(16, 185, 129, 0.26)', 'rgba(52, 211, 153, 0.85)', '#d1fae5');
    strokeBakedEdges(playerEdges, 'rgba(30, 144, 255, 0.36)', 'rgba(56, 189, 248, 0.94)', '#e0f2fe');
  }

  bakedCampaignCache = {
    canvas,
    campaignId: campaign.id,
    terrainVersion,
    amblyopicLeft,
    lowPowerMode,
    bakedHexSize,
    padX,
    padY,
  };
  return bakedCampaignCache;
}

function getCachedRoadSegments(
  campaign: WcCampaignDef,
  cities: WcCity[],
  tiles: WcTile[][],
  isWorldConquest: boolean
): CachedRoadSegment[] {
  const existing = cachedRoadSegmentsByCampaign.get(campaign.id);
  if (existing) return existing;

  const maxRoadDist = isWorldConquest ? 6 : 4;
  const segs: CachedRoadSegment[] = [];
  for (let i = 0; i < cities.length; i++) {
    const a = cities[i];
    let linksForA = 0;
    for (let j = i + 1; j < cities.length; j++) {
      const b = cities[j];
      if (Math.abs(a.col - b.col) > maxRoadDist || Math.abs(a.row - b.row) > maxRoadDist) {
        continue;
      }
      const d = hexDistance(a.col, a.row, b.col, b.row);
      if (d <= maxRoadDist) {
        const midC = Math.round((a.col + b.col) * 0.5);
        const midR = Math.round((a.row + b.row) * 0.5);
        if (tiles[midR]?.[midC]?.terrain === 'ocean') continue;
        segs.push({
          aCol: a.col,
          aRow: a.row,
          bCol: b.col,
          bRow: b.row,
          curveFactor: (hash2(i, j, 91) - 0.5) * 0.7,
        });
        linksForA++;
        if (linksForA >= 3) break;
      }
    }
  }
  cachedRoadSegmentsByCampaign.set(campaign.id, segs);
  return segs;
}

const SHORT_COUNTRY_LABELS: Record<string, string> = {
  usa: 'EE. UU.',
  uk: 'R. UNIDO',
  saudi_arabia: 'ARABIA S.',
  south_africa: 'SUDÁFRICA',
  new_zealand: 'N. ZELANDA',
  dominican_rep: 'R. DOM.',
  north_korea: 'C. NORTE',
  south_korea: 'C. SUR',
  netherlands: 'P. BAJOS',
  papua: 'PAPÚA',
  congo: 'R. D. CONGO',
  kazakhstan: 'KAZAJISTÁN',
  afghanistan: 'AFGANISTÁN',
  uzbekistan: 'UZBEKISTÁN',
  bangladesh: 'BANGLADÉS',
  mozambique: 'MOZAMBIQUE',
  madagascar: 'MADAGASCAR',
};

// =========================================================================
// MAIN 60 FPS TABLETOP WARGAME RENDERER
// =========================================================================

export function getLatestBakedWorldAtlas(): { canvas: HTMLCanvasElement; key: string } | null {
  if (!bakedAtlasCache) return null;
  return { canvas: bakedAtlasCache.canvas, key: bakedAtlasCache.key };
}

export function renderWorldConquerorMap(p: WcRenderParams): void {
  const {
    ctx,
    width,
    height,
    campaign,
    tiles,
    cities,
    oilBases,
    ports,
    fortifications,
    units,
    hexSize,
    panX,
    panY,
    timeSec,
    selectedUnitId,
    selectedCityId,
    selectedOilBaseId,
    selectedPortId,
    selectedFortId,
    hoveredHex,
    reachableHexes,
    attackableHexes,
    airTargetHexes,
    fortBuildHexes,
    activeAirOp,
    projectiles,
    explosions,
    floatingTexts,
    weather = 'clear',
    fellowOpacity,
    amblyopicLeft,
    terrainVersion = -1,
    lowPowerMode = false,
  } = p;

  // 1. Deep Painted Ocean Backdrop (cached gradient + sunlit sheen — ultra-fast in both modes!)
  const gradKey = `${Math.round(width)}x${Math.round(height)}`;
  if (cachedOceanGradKey !== gradKey || cachedOceanCtx !== ctx || !cachedOceanGrad || !cachedOceanSheen) {
    cachedOceanGradKey = gradKey;
    cachedOceanCtx = ctx;
    const og = ctx.createLinearGradient(0, 0, width * 0.7, height);
    og.addColorStop(0, '#072b4a');
    og.addColorStop(0.5, '#0b3e66');
    og.addColorStop(1, '#062139');
    cachedOceanGrad = og;

    const sh = ctx.createRadialGradient(
      width * 0.3,
      height * 0.2,
      20,
      width * 0.3,
      height * 0.2,
      width * 0.75
    );
    sh.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
    sh.addColorStop(1, 'rgba(7, 25, 45, 0)');
    cachedOceanSheen = sh;
  }
  ctx.fillStyle = cachedOceanGrad;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = cachedOceanSheen;
  ctx.fillRect(0, 0, width, height);

  // Compute exact visible viewport hex bounds once
  const rMin = Math.max(0, Math.floor((-panY - hexSize * 2) / (hexSize * 1.5)) - 1);
  const rMax = Math.min(
    campaign.rows - 1,
    Math.ceil((height - panY + hexSize * 2) / (hexSize * 1.5)) + 1
  );
  const cMin = Math.max(0, Math.floor((-panX - hexSize * 2) / (hexSize * SQRT3)) - 2);
  const cMax = Math.min(
    campaign.cols - 1,
    Math.ceil((width - panX + hexSize * 2) / (hexSize * SQRT3)) + 2
  );
  const strategicZoomOut = hexSize < 14;
  const isWorldConquest = Boolean(campaign.isWorldConquest);

  let worldBaked: BakedWorldAtlasCache | null = null;

  if (isWorldConquest) {
    const atlas = getWorldAtlasVectorData();

    // 1.5. Subtle Cartographic Latitude / Longitude Graticule Lines across the Oceans (1 batched stroke!)
    ctx.save();
    ctx.lineWidth = 0.85;
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.09)';
    ctx.beginPath();
    for (let lon = -150; lon <= 150; lon += 30) {
      const [wxTop, wyTop] = lonLatToWorldUnit(lon, 81);
      const [wxBot, wyBot] = lonLatToWorldUnit(lon, -56);
      const px = wxTop * hexSize + panX;
      if (px < -20 || px > width + 20) continue;
      ctx.moveTo(px, wyTop * hexSize + panY);
      ctx.lineTo(wxBot * hexSize + panX, wyBot * hexSize + panY);
    }
    for (let lat = -40; lat <= 60; lat += 20) {
      const [wxL, wyL] = lonLatToWorldUnit(-179, lat);
      const [wxR, wyR] = lonLatToWorldUnit(180, lat);
      const py = wyL * hexSize + panY;
      if (py < -20 || py > height + 20) continue;
      ctx.moveTo(wxL * hexSize + panX, py);
      ctx.lineTo(wxR * hexSize + panX, wyR * hexSize + panY);
    }
    ctx.stroke();

    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.14)';
    ctx.beginPath();
    for (const specialLat of [-23.5, 0, 23.5]) {
      const [wxL, wyL] = lonLatToWorldUnit(-179, specialLat);
      const [wxR] = lonLatToWorldUnit(180, specialLat);
      const py = wyL * hexSize + panY;
      if (py < -20 || py > height + 20) continue;
      ctx.moveTo(wxL * hexSize + panX, py);
      ctx.lineTo(wxR * hexSize + panX, py);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Faint tactical ocean hex mesh when zoomed in closely (BATCHED into 1 stroke call + precomputed trig!)
    if (hexSize >= (lowPowerMode ? 26 : 20)) {
      ctx.save();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.11)';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      for (let r = rMin; r <= rMax; r++) {
        for (let c = cMin; c <= cMax; c++) {
          const tile = tiles[r][c];
          if (tile.terrain !== 'ocean') continue;
          const { x, y } = hexToPixel(c, r, hexSize, panX, panY);
          if (x < -hexSize * 2 || x > width + hexSize * 2 || y < -hexSize * 2 || y > height + hexSize * 2) continue;
          appendHexSubpath(ctx, x, y, hexSize);
        }
      }
      ctx.stroke();

      if (hexSize >= (lowPowerMode ? 34 : 26)) {
        for (let r = rMin; r <= rMax; r++) {
          for (let c = cMin; c <= cMax; c++) {
            const tile = tiles[r][c];
            if (tile.terrain !== 'ocean') continue;
            const { x, y } = hexToPixel(c, r, hexSize, panX, panY);
            if (x < -hexSize * 2 || x > width + hexSize * 2 || y < -hexSize * 2 || y > height + hexSize * 2) continue;
            drawTerrainDetail(ctx, tile, x, y, hexSize, timeSec);
          }
        }
      }
      ctx.restore();
    }

    // 2 & 3. ULTRA-FAST SINGLE-BLIT OFFSCREEN BAKED 1:50m WORLD ATLAS (O(1) dirty-version lookup!)
    worldBaked = getOrBakeWorldAtlas(
      campaign,
      tiles,
      cities,
      amblyopicLeft,
      terrainVersion,
      lowPowerMode
    );
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if (!lowPowerMode) ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = 0.68 + fellowOpacity * 0.32;
    ctx.drawImage(
      worldBaked.canvas,
      panX,
      panY,
      worldBaked.worldUnitWidth * hexSize,
      worldBaked.worldUnitHeight * hexSize
    );
    ctx.restore();

    // Subtle tactical hex mesh overlay on visible land tiles (BATCHED into 1 single stroke call + trig LUT!)
    if (hexSize >= (lowPowerMode ? 22 : 17)) {
      ctx.save();
      ctx.strokeStyle = hexSize < 24 ? 'rgba(241, 245, 249, 0.11)' : 'rgba(241, 245, 249, 0.17)';
      ctx.lineWidth = hexSize < 24 ? 0.6 : 0.85;
      const rad = hexSize - 0.3;
      ctx.beginPath();
      for (let r = rMin; r <= rMax; r++) {
        for (let c = cMin; c <= cMax; c++) {
          const tile = tiles[r][c];
          if (tile.terrain === 'ocean') continue;
          const { x, y } = hexToPixel(c, r, hexSize, panX, panY);
          if (x < -hexSize * 2 || x > width + hexSize * 2 || y < -hexSize * 2 || y > height + hexSize * 2) continue;
          appendHexSubpath(ctx, x, y, rad);
        }
      }
      ctx.stroke();
      ctx.restore();
    }

    // Crisp vector border re-stroke at tactical zoom
    if (hexSize >= (lowPowerMode ? 36 : 28)) {
      ctx.save();
      ctx.translate(panX, panY);
      ctx.scale(hexSize, hexSize);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      ctx.strokeStyle = 'rgba(3, 12, 26, 0.88)';
      ctx.lineWidth = 2.0 / hexSize;
      ctx.stroke(atlas.coastPath);

      ctx.strokeStyle = 'rgba(4, 9, 20, 0.92)';
      ctx.lineWidth = 3.2 / hexSize;
      ctx.stroke(atlas.borderPath);

      ctx.setLineDash([Math.max(4, hexSize * 0.24) / hexSize, Math.max(2, hexSize * 0.11) / hexSize]);
      ctx.strokeStyle = 'rgba(255, 251, 235, 0.90)';
      ctx.lineWidth = 1.25 / hexSize;
      ctx.stroke(atlas.borderPath);
      ctx.setLineDash([]);
      ctx.restore();
    }
  } else {
    // =========================================================================
    // HISTORICAL CAMPAIGNS: Single-Blit Offscreen Baked Terrain + Coastlines + Borders (~0.2ms!)
    // =========================================================================
    const bakedCamp = getOrBakeCampaignTerrain(
      campaign,
      tiles,
      amblyopicLeft,
      terrainVersion,
      lowPowerMode
    );
    const scaleRatio = hexSize / bakedCamp.bakedHexSize;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if (!lowPowerMode) ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = 0.62 + fellowOpacity * 0.38;
    ctx.drawImage(
      bakedCamp.canvas,
      panX - bakedCamp.padX * scaleRatio,
      panY - bakedCamp.padY * scaleRatio,
      bakedCamp.canvas.width * scaleRatio,
      bakedCamp.canvas.height * scaleRatio
    );
    ctx.restore();
  }

  // 4. Precomputed Supply Roads (O(R) cached once per campaign — zero O(C^2) scans!)
  if (hexSize >= (lowPowerMode ? 28 : 22)) {
    const roadSegs = getCachedRoadSegments(campaign, cities, tiles, isWorldConquest);
    if (roadSegs.length > 0) {
      ctx.save();
      ctx.globalAlpha = 0.65 + fellowOpacity * 0.35;
      ctx.beginPath();
      for (let i = 0; i < roadSegs.length; i++) {
        const seg = roadSegs[i];
        const pa = hexToPixel(seg.aCol, seg.aRow, hexSize, panX, panY);
        const pb = hexToPixel(seg.bCol, seg.bRow, hexSize, panX, panY);
        if (
          Math.max(pa.x, pb.x) < -hexSize * 2 ||
          Math.min(pa.x, pb.x) > width + hexSize * 2 ||
          Math.max(pa.y, pb.y) < -hexSize * 2 ||
          Math.min(pa.y, pb.y) > height + hexSize * 2
        ) {
          continue;
        }
        const midX = (pa.x + pb.x) * 0.5;
        const midY = (pa.y + pb.y) * 0.5 + seg.curveFactor * hexSize;
        ctx.moveTo(pa.x, pa.y);
        ctx.quadraticCurveTo(midX, midY, pb.x, pb.y);
      }
      ctx.strokeStyle = 'rgba(59, 44, 30, 0.52)';
      ctx.lineWidth = 3.4;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(202, 183, 152, 0.64)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }
  }

  // 5. Draw 2.5D Terrain Features (Mountains, Forests, Dunes) for World Conquest at tactical zoom
  if (isWorldConquest && !strategicZoomOut && hexSize >= (lowPowerMode ? 26 : 19)) {
    ctx.save();
    ctx.globalAlpha = 0.72 + fellowOpacity * 0.28;
    for (let r = rMin; r <= rMax; r++) {
      for (let c = cMin; c <= cMax; c++) {
        const tile = tiles[r][c];
        if (tile.terrain === 'ocean' || tile.terrain === 'city' || tile.terrain === 'plain') continue;
        const { x, y } = hexToPixel(c, r, hexSize, panX, panY);
        if (x < -hexSize * 2 || x > width + hexSize * 2 || y < -hexSize * 2 || y > height + hexSize * 2) continue;
        drawTerrainDetail(ctx, tile, x, y, hexSize, timeSec);
      }
    }
    ctx.restore();
  }

  // 6. LIVE TACTICAL WAR FRONTLINES & COUNTRY LABELS
  const borderScale = hexSize < 10 ? 0.36 : hexSize < 18 ? 0.56 : hexSize < 28 ? 0.76 : 1;

  if (isWorldConquest && worldBaked) {
    const atlas = getWorldAtlasVectorData();

    // 6A. Precomputed Frontline Perimeter Paths (O(colors) single-stroke blits — ZERO per-frame neighbor scans!)
    if (worldBaked.conqueredFrontlinePaths.length > 0) {
      ctx.save();
      ctx.translate(panX, panY);
      ctx.scale(hexSize, hexSize);
      ctx.lineCap = 'round';
      for (let i = 0; i < worldBaked.conqueredFrontlinePaths.length; i++) {
        const entry = worldBaked.conqueredFrontlinePaths[i];
        const bScale = borderScale * (entry.owner === 'player' ? 0.96 : 0.9);
        const coreColor =
          entry.owner === 'player'
            ? '#e0f2fe'
            : entry.owner === 'ally'
            ? '#d1fae5'
            : '#fef2f2';
        ctx.strokeStyle = entry.colorHex;
        ctx.lineWidth = (5.4 * bScale) / hexSize;
        ctx.stroke(entry.path);
        ctx.strokeStyle = entry.colorHex;
        ctx.lineWidth = (2.6 * bScale) / hexSize;
        ctx.stroke(entry.path);

        ctx.strokeStyle = coreColor;
        ctx.lineWidth = (1.1 * bScale) / hexSize;
        ctx.stroke(entry.path);
      }
      ctx.restore();
    }

    // 6.5. Cartographic Country Name Labels (pre-sorted, collision-culled, zero sort allocation!)
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = hexSize < 14 ? 0.94 : hexSize < 26 ? 0.78 : 0.36;

    const placedBoxes: Array<[number, number, number, number]> = [];
    const anchorsSorted = atlas.countryLabelAnchorsSorted;
    const eraYear = (campaign.worldEraYear as WcHistoricalYear | undefined) ?? getActiveWorldEra();
    const rawToSov = getEraRawToSovereignMap(eraYear);
    const eraCountryMap = getEraCountryMap(eraYear);

    for (let i = 0; i < anchorsSorted.length; i++) {
      const [cid, anchor] = anchorsSorted[i];
      const effCid = rawToSov[cid] ?? cid;
      const isAnnexedTerritory = effCid !== cid;
      if (isAnnexedTerritory && hexSize < 15) continue;
      if (hexSize < 7.5 && anchor.area < 45) break; // Pre-sorted descending by area!
      if (hexSize < 12 && anchor.area < 12) break;
      if (hexSize < 18 && anchor.area < 4) break;

      const cx = anchor.wx * hexSize + panX;
      const cy = anchor.wy * hexSize + panY;
      if (cx < 14 || cx > width - 14 || cy < 14 || cy > height - 14) continue;

      const cDef = eraCountryMap[effCid] ?? WORLD_COUNTRY_MAP[effCid];
      if (!cDef) continue;

      const domOwner =
        worldBaked.countryDomOwner.get(effCid) ??
        campaign.countryInitialOwner?.[effCid] ??
        'neutral';
      const territorySubLabel = isAnnexedTerritory
        ? getEraTerritoryLabel(cid, eraYear)?.toUpperCase()
        : undefined;
      const label =
        territorySubLabel ??
        cDef.shortLabel ??
        SHORT_COUNTRY_LABELS[effCid] ??
        cDef.name.toUpperCase();
      const areaTier = isAnnexedTerritory
        ? 0.54
        : anchor.area >= 220
        ? 1.0
        : anchor.area >= 70
        ? 0.82
        : anchor.area >= 20
        ? 0.68
        : 0.56;
      const fontSize = Math.round(
        Math.max(7.5, Math.min(18, (hexSize * 0.55 + 3.8) * areaTier))
      );

      // Fast width estimate (avoids expensive ctx.measureText calls on 95 labels every frame!)
      const estTextW = label.length * fontSize * 0.62;
      const halfW = estTextW * 0.54 + 4;
      const halfH = fontSize * 0.62 + 2;

      let collides = false;
      for (let j = 0; j < placedBoxes.length; j++) {
        const [bx1, by1, bx2, by2] = placedBoxes[j];
        if (cx - halfW < bx2 && cx + halfW > bx1 && cy - halfH < by2 && cy + halfH > by1) {
          collides = true;
          break;
        }
      }
      if (collides) continue;
      placedBoxes.push([cx - halfW, cy - halfH, cx + halfW, cy + halfH]);

      ctx.font = `900 ${fontSize}px system-ui, -apple-system, sans-serif`;
      if (!lowPowerMode || fontSize >= 12) {
        ctx.lineWidth = Math.max(2.3, fontSize * 0.24);
        ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(2, 6, 23, 0.94)';
        ctx.strokeText(label, cx, cy);
      } else {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.92)';
        ctx.fillText(label, cx + 1, cy + 1);
      }

      ctx.fillStyle =
        domOwner === 'player'
          ? '#e0f2fe'
          : domOwner === 'ally'
          ? '#d1fae5'
          : domOwner === 'enemy'
          ? '#fee2e2'
          : '#f8fafc';
      ctx.fillText(label, cx, cy);

      if (hexSize < 26) {
        const dotX = cx - estTextW * 0.5 - 5;
        ctx.fillStyle =
          domOwner === 'player'
            ? '#38bdf8'
            : domOwner === 'ally'
            ? '#34d399'
            : domOwner === 'enemy'
            ? '#f87171'
            : '#cbd5e1';
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(dotX, cy, Math.max(2.1, fontSize * 0.2), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  // Note: Historical campaign faction borders are already baked into BakedCampaignTerrainCache!

  // 7. Tactical Hex Highlights — O(|highlights|) instead of scanning 15,456 hexes!
  const parseAndDrawHighlight = (keyStr: string, kind: 'air' | 'atk' | 'reach' | 'fort') => {
    const comma = keyStr.indexOf(',');
    if (comma === -1) return;
    const c = Number(keyStr.slice(0, comma));
    const r = Number(keyStr.slice(comma + 1));
    if (r < rMin || r > rMax || c < cMin || c > cMax) return;
    const { x, y } = hexToPixel(c, r, hexSize, panX, panY);
    if (kind === 'fort') {
      traceHexPath(ctx, x, y, hexSize - 2);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.28)';
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    } else if (kind === 'air') {
      traceHexPath(ctx, x, y, hexSize - 2);
      ctx.fillStyle =
        activeAirOp === 'atomic_bomb'
          ? 'rgba(163, 230, 53, 0.34)'
          : activeAirOp === 'air_supply'
          ? 'rgba(16, 185, 129, 0.34)'
          : activeAirOp === 'paratrooper'
          ? 'rgba(56, 189, 248, 0.32)'
          : 'rgba(245, 158, 11, 0.34)';
      ctx.fill();
      ctx.strokeStyle =
        activeAirOp === 'atomic_bomb'
          ? '#bef264'
          : activeAirOp === 'air_supply'
          ? '#6ee7b7'
          : activeAirOp === 'paratrooper'
          ? '#7dd3fc'
          : '#fde047';
      ctx.lineWidth = activeAirOp === 'atomic_bomb' ? 3 : 2.6;
      ctx.stroke();

      if (activeAirOp === 'atomic_bomb' && hexSize >= 16) {
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, hexSize * 0.36, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (kind === 'atk') {
      traceHexPath(ctx, x, y, hexSize - 2);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.34)';
      ctx.fill();
      ctx.strokeStyle = '#ff6b7a';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x, y, hexSize * 0.34, 0, Math.PI * 2);
      ctx.moveTo(x - hexSize * 0.45, y);
      ctx.lineTo(x + hexSize * 0.45, y);
      ctx.moveTo(x, y - hexSize * 0.45);
      ctx.lineTo(x, y + hexSize * 0.45);
      ctx.stroke();
    } else {
      traceHexPath(ctx, x, y, hexSize - 2);
      ctx.fillStyle = 'rgba(132, 204, 22, 0.24)';
      ctx.fill();
      ctx.strokeStyle = '#bef264';
      ctx.lineWidth = 2.3;
      ctx.stroke();
    }
  };

  if (fortBuildHexes && fortBuildHexes.size > 0) {
    for (const k of fortBuildHexes) {
      parseAndDrawHighlight(k, 'fort');
    }
  }
  if (reachableHexes.size > 0) {
    for (const k of reachableHexes) {
      if (!attackableHexes.has(k) && !airTargetHexes.has(k)) {
        parseAndDrawHighlight(k, 'reach');
      }
    }
  }
  if (attackableHexes.size > 0) {
    for (const k of attackableHexes) {
      if (!airTargetHexes.has(k)) {
        parseAndDrawHighlight(k, 'atk');
      }
    }
  }
  if (airTargetHexes.size > 0) {
    for (const k of airTargetHexes) {
      parseAndDrawHighlight(k, 'air');
    }
  }
  if (hoveredHex) {
    const { x, y } = hexToPixel(hoveredHex.col, hoveredHex.row, hexSize, panX, panY);
    if (x >= -hexSize * 2 && x <= width + hexSize * 2 && y >= -hexSize * 2 && y <= height + hexSize * 2) {
      ctx.save();
      traceHexPath(ctx, x, y, hexSize - 1.5);
      ctx.fillStyle = 'rgba(254, 249, 195, 0.14)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.45)';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = '#fefce8';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  // Precompute alive unit positions once in O(U) using numeric keys (zero hexKey string allocations!)
  const occupiedByUnit = new Set<number>();
  const visibleUnits: Array<{ unit: WcUnit; ux: number; uy: number }> = [];
  for (let i = 0; i < units.length; i++) {
    const unit = units[i];
    if (unit.hp <= 0) continue;
    occupiedByUnit.add((unit.row << 10) | unit.col);
    const target = hexToPixel(unit.col, unit.row, hexSize, panX, panY);
    const ux = unit.renderX ?? target.x;
    const uy = unit.renderY ?? target.y;
    if (ux < -hexSize * 2.5 || ux > width + hexSize * 2.5 || uy < -hexSize * 2.5 || uy > height + hexSize * 2.5) {
      continue;
    }
    visibleUnits.push({ unit, ux, uy });
  }

  // 8. Render ONLY Visible 2.5D Architectural Cities (depth-sorted top-to-bottom)
  const visibleCities: Array<{ city: WcCity; x: number; y: number }> = [];
  for (let i = 0; i < cities.length; i++) {
    const city = cities[i];
    const { x, y } = hexToPixel(city.col, city.row, hexSize, panX, panY);
    if (x < -hexSize * 3 || x > width + hexSize * 3 || y < -hexSize * 3 || y > height + hexSize * 3) {
      continue;
    }
    visibleCities.push({ city, x, y });
  }
  visibleCities.sort((a, b) => a.city.row - b.city.row);
  for (let i = 0; i < visibleCities.length; i++) {
    const { city, x, y } = visibleCities[i];
    const occupied = occupiedByUnit.has((city.row << 10) | city.col);
    drawCity25D(ctx, city, x, y, hexSize, city.id === selectedCityId, occupied, timeSec, lowPowerMode);
  }

  // 8B. Render ONLY Visible 2.5D Oil Bases (Bases Petroleras — depth-sorted top-to-bottom)
  if (oilBases && oilBases.length > 0) {
    const visibleOilBases: Array<{ ob: WcOilBase; x: number; y: number }> = [];
    for (let i = 0; i < oilBases.length; i++) {
      const ob = oilBases[i];
      const { x, y } = hexToPixel(ob.col, ob.row, hexSize, panX, panY);
      if (x < -hexSize * 3 || x > width + hexSize * 3 || y < -hexSize * 3 || y > height + hexSize * 3) {
        continue;
      }
      visibleOilBases.push({ ob, x, y });
    }
    visibleOilBases.sort((a, b) => a.ob.row - b.ob.row);
    for (let i = 0; i < visibleOilBases.length; i++) {
      const { ob, x, y } = visibleOilBases[i];
      const occupied = occupiedByUnit.has((ob.row << 10) | ob.col);
      drawOilBase25D(ctx, ob, x, y, hexSize, ob.id === selectedOilBaseId, occupied, timeSec, lowPowerMode);
    }
  }

  // 8C. Render ONLY Visible 2.5D Naval Ports (Puertos Navales — depth-sorted top-to-bottom)
  if (ports && ports.length > 0) {
    const visiblePorts: Array<{ port: WcPort; x: number; y: number }> = [];
    for (let i = 0; i < ports.length; i++) {
      const port = ports[i];
      const { x, y } = hexToPixel(port.col, port.row, hexSize, panX, panY);
      if (x < -hexSize * 3 || x > width + hexSize * 3 || y < -hexSize * 3 || y > height + hexSize * 3) {
        continue;
      }
      visiblePorts.push({ port, x, y });
    }
    visiblePorts.sort((a, b) => a.port.row - b.port.row);
    for (let i = 0; i < visiblePorts.length; i++) {
      const { port, x, y } = visiblePorts[i];
      const occupied = occupiedByUnit.has((port.row << 10) | port.col);
      drawPort25D(ctx, port, x, y, hexSize, port.id === selectedPortId, occupied, timeSec);
    }
  }

  // 8D. Render ONLY Visible 2.5D Tactical Fortifications (Búnkeres, Minas, Cañones Costeros, Antiaéreos, Fortalezas y Radares)
  if (fortifications && fortifications.length > 0) {
    const visibleForts: Array<{ fort: WcFortification; x: number; y: number }> = [];
    for (let i = 0; i < fortifications.length; i++) {
      const fort = fortifications[i];
      if (fort.hp <= 0) continue;
      const { x, y } = hexToPixel(fort.col, fort.row, hexSize, panX, panY);
      if (x < -hexSize * 3 || x > width + hexSize * 3 || y < -hexSize * 3 || y > height + hexSize * 3) {
        continue;
      }
      visibleForts.push({ fort, x, y });
    }
    visibleForts.sort((a, b) => a.fort.row - b.fort.row);
    for (let i = 0; i < visibleForts.length; i++) {
      const { fort, x, y } = visibleForts[i];
      const occupied = occupiedByUnit.has((fort.row << 10) | fort.col);
      const isOcean = tiles[fort.row]?.[fort.col]?.terrain === 'ocean';
      drawFortification25D(
        ctx,
        fort,
        x,
        y,
        hexSize,
        fort.id === selectedFortId,
        occupied,
        isOcean,
        timeSec
      );
    }
  }

  // 9. Render ONLY Visible 2.5D Miniature Units (depth-sorted by row/y)
  visibleUnits.sort((a, b) => a.unit.row - b.unit.row);
  for (let i = 0; i < visibleUnits.length; i++) {
    const { unit, ux, uy } = visibleUnits[i];
    const isEmbarked =
      WC_UNITS[unit.type].domain === 'land' && tiles[unit.row]?.[unit.col]?.terrain === 'ocean';
    drawUnit25D(
      ctx,
      unit,
      ux,
      uy,
      hexSize,
      unit.id === selectedUnitId,
      timeSec,
      isEmbarked,
      lowPowerMode
    );
  }

  // 10. Render Active Projectiles, Unit Attack Volleys, Cruise Missiles & Nuclear Bombers
  for (const proj of projectiles) {
    if ((proj.delay ?? 0) > 0) continue;
    const t = Math.max(0, Math.min(1, proj.progress));
    const dx = proj.toX - proj.fromX;
    const dy = proj.toY - proj.fromY;
    const baseAng = Math.atan2(dy, dx);
    const perpX = -Math.sin(baseAng) * (proj.lateralOffset ?? 0);
    const perpY = Math.cos(baseAng) * (proj.lateralOffset ?? 0);

    const defaultArc =
      proj.kind === 'infantry_burst' || proj.kind === 'torpedo' || proj.kind === 'tank_ap'
        ? 4
        : proj.kind === 'artillery_arc'
        ? 68
        : proj.kind === 'rocket_salvo'
        ? 44
        : proj.kind === 'naval_salvo' || proj.kind === 'naval'
        ? 38
        : proj.kind === 'atomic_bomb'
        ? 58
        : proj.kind === 'cruise_missile'
        ? 26
        : 30;
    const arcH = proj.arcHeight ?? defaultArc;
    const x = proj.fromX + dx * t + perpX;
    const y = proj.fromY + dy * t + perpY - Math.sin(t * Math.PI) * arcH;
    // Tangent angle along parabolic curve for artillery/rockets
    const slopeY = dy - Math.cos(t * Math.PI) * Math.PI * arcH;
    const ang =
      proj.kind === 'airstrike' || proj.kind === 'atomic_bomb' || proj.kind === 'torpedo'
        ? baseAng
        : Math.atan2(slopeY, dx);

    ctx.save();
    if (proj.kind === 'infantry_burst') {
      // Rapid 3-round rifle/SMG tracer burst with muzzle sparks
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.88)';
      ctx.lineWidth = 1.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let b = 0; b < 3; b++) {
        const bt = Math.max(0, Math.min(1, t - b * 0.14));
        const bPrev = Math.max(0, bt - 0.13);
        const spread = (b - 1) * 3.2;
        const sx = -Math.sin(baseAng) * spread;
        const sy = Math.cos(baseAng) * spread;
        ctx.moveTo(proj.fromX + dx * bPrev + sx, proj.fromY + dy * bPrev + sy);
        ctx.lineTo(proj.fromX + dx * bt + sx, proj.fromY + dy * bt + sy);
      }
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (proj.kind === 'tank_ap') {
      // High-velocity Armor-Piercing Tank Tracer Shell + blazing tail
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.82)';
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-26, 0);
      ctx.lineTo(0, 0);
      ctx.stroke();

      ctx.strokeStyle = '#fef9c3';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(2, 0);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(3, 0, 5.5, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (proj.kind === 'artillery_arc') {
      // High-arc parabolic howitzer/mortar shell with dark smoke puffs
      ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
      for (let sIdx = 1; sIdx <= 3; sIdx++) {
        const st = Math.max(0, t - sIdx * 0.08);
        const sx = proj.fromX + dx * st + perpX;
        const sy = proj.fromY + dy * st + perpY - Math.sin(st * Math.PI) * arcH;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.6 + sIdx * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.72)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(0, 0);
      ctx.stroke();

      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (proj.kind === 'rocket_salvo') {
      // Katyusha MLRS Rocket with fiery plume & dense white exhaust trail
      const trailT = Math.max(0, t - 0.24);
      const tx = proj.fromX + dx * trailT + perpX;
      const ty = proj.fromY + dy * trailT + perpY - Math.sin(trailT * Math.PI) * arcH;
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.56)';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(x, y);
      ctx.stroke();

      ctx.translate(x, y);
      ctx.rotate(ang);
      // Flame exhaust cone
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(-4, -2.6);
      ctx.lineTo(-16, 0);
      ctx.lineTo(-4, 2.6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(-4, -1.4);
      ctx.lineTo(-10, 0);
      ctx.lineTo(-4, 1.4);
      ctx.closePath();
      ctx.fill();
      // Rocket body & red warhead
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-5, -2, 10, 4);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(5, -2.2);
      ctx.lineTo(10, 0);
      ctx.lineTo(5, 2.2);
      ctx.closePath();
      ctx.fill();
    } else if (proj.kind === 'torpedo') {
      // Submarine underwater torpedo with bubbling white foam wake
      const wakeT = Math.max(0, t - 0.35);
      const wx = proj.fromX + dx * wakeT + perpX;
      const wy = proj.fromY + dy * wakeT + perpY;
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
      ctx.lineWidth = 3;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7.5, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(6, 0, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (proj.kind === 'naval_salvo' || proj.kind === 'naval') {
      // Heavy Naval Broadside Shells (twin cyan-gold salvo)
      ctx.translate(x, y);
      ctx.rotate(ang);
      for (const off of [-3.5, 3.5]) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.68)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-17, off);
        ctx.lineTo(0, off);
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.ellipse(1, off, 6.2, 2.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (proj.kind === 'fort_fire') {
      // Fortification / Flak tracer cannon salvo
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(2, 0);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(2, 0, 2.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (proj.kind === 'cruise_missile') {
      // Supersonic Cruise Missile with jet exhaust & white contrail
      const tailT = Math.max(0, t - 0.30);
      const tx = proj.fromX + dx * tailT;
      const ty = proj.fromY + dy * tailT - Math.sin(tailT * Math.PI) * arcH;
      ctx.strokeStyle = 'rgba(241, 245, 249, 0.65)';
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(x, y);
      ctx.stroke();

      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(-10, -3.5);
      ctx.lineTo(-24, 0);
      ctx.lineTo(-10, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(6, -3.2);
      ctx.lineTo(-11, -3.2);
      ctx.lineTo(-11, 3.2);
      ctx.lineTo(6, 3.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Swept red wings & warhead
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(2, -3);
      ctx.lineTo(-4, -10);
      ctx.lineTo(-7, -9);
      ctx.lineTo(-3, -3);
      ctx.moveTo(2, 3);
      ctx.lineTo(-4, 10);
      ctx.lineTo(-7, 9);
      ctx.lineTo(-3, 3);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(8, -2.6);
      ctx.lineTo(8, 2.6);
      ctx.closePath();
      ctx.fill();
    } else if (proj.kind === 'atomic_bomb') {
      // Heavy Strategic B-29 Nuclear Bomber + falling Atomic Bomb silhouette
      ctx.translate(x, y);
      ctx.rotate(ang);

      // Ground shadow far below bomber
      ctx.fillStyle = 'rgba(2, 6, 23, 0.36)';
      ctx.beginPath();
      ctx.moveTo(28, 26);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-10, 1);
      ctx.lineTo(-4, 21);
      ctx.lineTo(-20, 16);
      ctx.lineTo(-20, 36);
      ctx.lineTo(-4, 31);
      ctx.lineTo(-10, 51);
      ctx.lineTo(-4, 52);
      ctx.closePath();
      ctx.fill();

      // Quad-engine heavy contrails
      ctx.strokeStyle = 'rgba(241, 245, 249, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (const ey of [-20, -10, 10, 20]) {
        ctx.moveTo(-6, ey);
        ctx.lineTo(-56, ey);
      }
      ctx.stroke();

      // Silver-chrome B-29 superfortress airframe
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(29, 0);
      ctx.lineTo(18, -4.2);
      ctx.lineTo(5, -4.5);
      ctx.lineTo(-3, -29);
      ctx.lineTo(-10, -28);
      ctx.lineTo(-7, -4.2);
      ctx.lineTo(-22, -11);
      ctx.lineTo(-26, -10);
      ctx.lineTo(-23, 0);
      ctx.lineTo(-26, 10);
      ctx.lineTo(-22, 11);
      ctx.lineTo(-7, 4.2);
      ctx.lineTo(-10, 28);
      ctx.lineTo(-3, 29);
      ctx.lineTo(5, 4.5);
      ctx.lineTo(18, 4.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Yellow-black nuclear mission wing stripes
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-6, -24, 4, 8);
      ctx.fillRect(-6, 16, 4, 8);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.ellipse(16, 0, 5.5, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // In final 30% of flight, show the silver-yellow fission bomb detaching and plunging onto ground zero!
      if (t > 0.68) {
        const dropP = (t - 0.68) / 0.32;
        ctx.restore();
        ctx.save();
        const bombX = x + (proj.toX - x) * dropP * 0.45;
        const bombY = y + (proj.toY - y) * dropP;
        ctx.translate(bombX, bombY);
        ctx.rotate(Math.PI * 0.45);
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, 9.5, 4.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-3, -4.2, 5, 8.4);
      }
    } else if (proj.kind === 'airstrike') {
      // Ground shadow offset below aircraft
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillStyle = 'rgba(2, 6, 23, 0.34)';
      ctx.beginPath();
      ctx.moveTo(19, 18);
      ctx.lineTo(-2, 1);
      ctx.lineTo(-7, 2);
      ctx.lineTo(-3, 14);
      ctx.lineTo(-14, 11);
      ctx.lineTo(-14, 25);
      ctx.lineTo(-3, 22);
      ctx.lineTo(-7, 34);
      ctx.lineTo(-2, 35);
      ctx.closePath();
      ctx.fill();

      // Wingtip contrails
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.52)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-6, -18);
      ctx.lineTo(-36, -18);
      ctx.moveTo(-6, 18);
      ctx.lineTo(-36, 18);
      ctx.stroke();

      // Metallic fuselage & swept wings
      const planeGrad = ctx.createLinearGradient(-15, -18, 18, 18);
      planeGrad.addColorStop(0, '#f8fafc');
      planeGrad.addColorStop(0.5, '#cbd5e1');
      planeGrad.addColorStop(1, '#64748b');
      ctx.fillStyle = planeGrad;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(21, 0);
      ctx.lineTo(13, -3.2);
      ctx.lineTo(4, -3.4);
      ctx.lineTo(-2, -19);
      ctx.lineTo(-7.5, -18.5);
      ctx.lineTo(-5.5, -3.2);
      ctx.lineTo(-15, -7.5);
      ctx.lineTo(-17.5, -7);
      ctx.lineTo(-15.5, 0);
      ctx.lineTo(-17.5, 7);
      ctx.lineTo(-15, 7.5);
      ctx.lineTo(-5.5, 3.2);
      ctx.lineTo(-7.5, 18.5);
      ctx.lineTo(-2, 19);
      ctx.lineTo(4, 3.4);
      ctx.lineTo(13, 3.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Twin wing engine nacelles + spinning propeller blurs
      ctx.fillStyle = '#334155';
      ctx.fillRect(1, -10.5, 7.5, 3.2);
      ctx.fillRect(1, 7.3, 7.5, 3.2);
      ctx.strokeStyle = 'rgba(241, 245, 249, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(9.5, -12.2);
      ctx.lineTo(9.5, -5.8);
      ctx.moveTo(9.5, 5.8);
      ctx.lineTo(9.5, 12.2);
      ctx.moveTo(21.8, -3.2);
      ctx.lineTo(21.8, 3.2);
      ctx.stroke();

      // Wing roundels & glazed cockpit canopy
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.arc(-3.5, -13.5, 2.3, 0, Math.PI * 2);
      ctx.arc(-3.5, 13.5, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(-3.5, -13.5, 1.1, 0, Math.PI * 2);
      ctx.arc(-3.5, 13.5, 1.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.ellipse(7.5, 0, 4.5, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Standard glowing ballistic shell + flame trail
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(0, 0);
      ctx.stroke();

      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.ellipse(0, 0, 7.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 11. Render Volumetric Impact Explosions & Atomic Mushroom Cloud
  for (const exp of explosions) {
    if ((exp.delay ?? 0) > 0) continue;
    const pRatio = Math.max(0, Math.min(1, 1 - exp.life / exp.maxLife));
    const kind = exp.kind ?? 'standard';
    ctx.save();

    if (kind === 'nuke') {
      // === CINEMATIC ATOMIC BOMB DETONATION & RISING MUSHROOM CLOUD ===
      const fadeOut = pRatio > 0.72 ? Math.max(0, 1 - (pRatio - 0.72) / 0.28) : 1;
      const baseR = exp.radius;

      // 1) Blinding white-yellow thermal flash over viewport during first 24% of blast
      if (pRatio < 0.24) {
        const flashAlpha = (1 - pRatio / 0.24) * 0.78;
        ctx.fillStyle = `rgba(254, 252, 232, ${flashAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, width, height);
      }

      // 2) Expanding concentric nuclear shockwaves (golden + radioactive lime)
      const waveR = baseR * (0.4 + pRatio * 2.45);
      ctx.globalAlpha = Math.max(0, (1 - pRatio) * 0.9);
      ctx.strokeStyle = '#bef264';
      ctx.lineWidth = Math.max(2, (1 - pRatio) * 10);
      ctx.beginPath();
      ctx.arc(exp.x, exp.y, waveR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = Math.max(1.5, (1 - pRatio) * 6);
      ctx.beginPath();
      ctx.arc(exp.x, exp.y, waveR * 0.74, 0, Math.PI * 2);
      ctx.stroke();

      // 3) Ground zero scorched thermal ring
      ctx.globalAlpha = fadeOut * 0.82;
      ctx.fillStyle = 'rgba(249, 115, 22, 0.34)';
      ctx.beginPath();
      ctx.ellipse(exp.x, exp.y + 4, baseR * (0.7 + pRatio * 0.65), baseR * (0.36 + pRatio * 0.28), 0, 0, Math.PI * 2);
      ctx.fill();

      // 4) Rising 2.5D Atomic Mushroom Stem & Condensation Collar
      const stemH = baseR * (0.4 + Math.min(1, pRatio * 1.45) * 1.65);
      const stemW = baseR * (0.24 + pRatio * 0.14);
      const capY = exp.y - stemH;

      ctx.globalAlpha = fadeOut * 0.94;
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(exp.x - stemW * 1.35, exp.y + 4);
      ctx.quadraticCurveTo(exp.x - stemW * 0.65, exp.y - stemH * 0.45, exp.x - stemW * 0.85, capY + 8);
      ctx.lineTo(exp.x + stemW * 0.85, capY + 8);
      ctx.quadraticCurveTo(exp.x + stemW * 0.65, exp.y - stemH * 0.45, exp.x + stemW * 1.35, exp.y + 4);
      ctx.closePath();
      ctx.fill();

      // Glowing fission core rising inside the stem
      ctx.fillStyle = 'rgba(251, 146, 60, 0.75)';
      ctx.beginPath();
      ctx.moveTo(exp.x - stemW * 0.55, exp.y);
      ctx.lineTo(exp.x - stemW * 0.35, capY + 6);
      ctx.lineTo(exp.x + stemW * 0.35, capY + 6);
      ctx.lineTo(exp.x + stemW * 0.55, exp.y);
      ctx.closePath();
      ctx.fill();

      // White Wilson condensation ring halfway up the stem
      ctx.strokeStyle = 'rgba(241, 245, 249, 0.82)';
      ctx.lineWidth = Math.max(2, baseR * 0.08);
      ctx.beginPath();
      ctx.ellipse(exp.x, exp.y - stemH * 0.52, stemW * 1.75, stemW * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();

      // 5) Towering Mushroom Cap (Billowing smoke cloud + fiery incandescent dome)
      const capRx = baseR * (0.55 + Math.min(1, pRatio * 1.3) * 0.88);
      const capRy = capRx * 0.54;

      // Dark outer billowing rim
      ctx.fillStyle = 'rgba(51, 65, 85, 0.92)';
      ctx.beginPath();
      ctx.ellipse(exp.x, capY + 4, capRx * 1.06, capRy * 1.04, 0, 0, Math.PI * 2);
      ctx.fill();

      // Fiery amber-orange mushroom head
      const capGrad = ctx.createRadialGradient(
        exp.x,
        capY - capRy * 0.25,
        capRx * 0.1,
        exp.x,
        capY,
        capRx
      );
      capGrad.addColorStop(0, '#fefce8');
      capGrad.addColorStop(0.32, '#fde047');
      capGrad.addColorStop(0.68, '#f97316');
      capGrad.addColorStop(1, 'rgba(153, 27, 27, 0.85)');
      ctx.fillStyle = capGrad;
      ctx.beginPath();
      ctx.ellipse(exp.x, capY, capRx, capRy, 0, 0, Math.PI * 2);
      ctx.fill();

      // Bright incandescent thermal crown
      ctx.fillStyle = 'rgba(254, 249, 195, 0.82)';
      ctx.beginPath();
      ctx.ellipse(exp.x, capY - capRy * 0.24, capRx * 0.56, capRy * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'water') {
      // Naval / Torpedo towering water geyser + spray plume
      const r = exp.radius * (0.35 + pRatio * 0.95);
      ctx.globalAlpha = Math.max(0, 1 - pRatio);
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(exp.x, exp.y + 2, r * 1.3, r * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Vertical water splash column
      const colH = r * (1.25 - pRatio * 0.35);
      ctx.fillStyle = 'rgba(224, 242, 254, 0.88)';
      ctx.beginPath();
      ctx.moveTo(exp.x - r * 0.38, exp.y + 2);
      ctx.quadraticCurveTo(exp.x, exp.y - colH * 1.4, exp.x + r * 0.38, exp.y + 2);
      ctx.closePath();
      ctx.fill();

      // Orange blast core inside geyser
      ctx.fillStyle = exp.color;
      ctx.beginPath();
      ctx.arc(exp.x, exp.y - r * 0.18, r * 0.48, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'spark') {
      // Infantry rapid-fire spark burst & small dust puffs
      const r = exp.radius * (0.35 + pRatio * 0.85);
      ctx.globalAlpha = Math.max(0, 1 - pRatio);
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI * 2 * k) / 6 + 0.35;
        ctx.moveTo(exp.x + Math.cos(a) * r * 0.25, exp.y + Math.sin(a) * r * 0.25);
        ctx.lineTo(exp.x + Math.cos(a) * r * 1.15, exp.y + Math.sin(a) * r * 1.15);
      }
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(exp.x, exp.y, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Standard / Heavy Crater Explosion (Tanks, Artillery, Air Strikes)
      const r = exp.radius * (0.35 + pRatio * 0.95);
      ctx.globalAlpha = Math.max(0, 1 - pRatio);

      // Outer dark smoke ring
      ctx.fillStyle = kind === 'crater' ? 'rgba(24, 24, 27, 0.72)' : 'rgba(30, 41, 59, 0.65)';
      ctx.beginPath();
      ctx.arc(exp.x, exp.y, r * 1.2, 0, Math.PI * 2);
      ctx.fill();

      // Volumetric fiery core radial gradient
      const fire = ctx.createRadialGradient(exp.x, exp.y, 1, exp.x, exp.y, r);
      fire.addColorStop(0, '#ffffff');
      fire.addColorStop(0.35, '#fde047');
      fire.addColorStop(0.7, exp.color);
      fire.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = fire;
      ctx.beginPath();
      ctx.arc(exp.x, exp.y, r, 0, Math.PI * 2);
      ctx.fill();

      // Crisp shockwave ring
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = kind === 'crater' ? 2.5 : 2;
      ctx.beginPath();
      ctx.arc(exp.x, exp.y, r * 1.28, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 12. Render Floating Combat Damage Popups & Capture Callouts
  for (const ft of floatingTexts) {
    if (ft.delay && ft.delay > 0) continue;
    const pRatio = Math.min(1, Math.max(0, 1 - ft.life / ft.maxLife));
    ctx.save();
    if (ft.isDamagePopup) {
      // Tactical Damage Popup with spring pop-in, upward ease-out arc, and high-contrast numeric plate
      const popScale =
        pRatio < 0.14
          ? 0.58 + (pRatio / 0.14) * 0.68
          : pRatio < 0.28
          ? 1.26 - ((pRatio - 0.14) / 0.14) * 0.26
          : 1;
      const easeOut = 1 - (1 - pRatio) * (1 - pRatio);
      const fadeAlpha = pRatio > 0.72 ? Math.max(0, 1 - (pRatio - 0.72) / 0.28) : 1;
      const px = ft.x + (ft.driftX ?? 0) * easeOut;
      const py = ft.y - easeOut * 44;

      const variant = ft.variant ?? 'normal';
      let borderCol = '#fb7185';
      let numCol = '#ffffff';
      let tagBg = '#be123c';
      let tagTextCol = '#fff1f2';
      let fontSize = 16;

      if (variant === 'kill') {
        borderCol = '#ef4444';
        numCol = '#fef08a';
        tagBg = '#dc2626';
        tagTextCol = '#ffffff';
        fontSize = 18;
      } else if (variant === 'crit') {
        borderCol = '#facc15';
        numCol = '#fde047';
        tagBg = '#ea580c';
        tagTextCol = '#fffbeb';
        fontSize = 18;
      } else if (variant === 'nuke') {
        borderCol = '#a3e635';
        numCol = '#ecfccb';
        tagBg = '#4d7c0f';
        tagTextCol = '#f7fee7';
        fontSize = 20;
      } else if (variant === 'air') {
        borderCol = '#38bdf8';
        numCol = '#fde047';
        tagBg = '#0369a1';
        tagTextCol = '#e0f2fe';
        fontSize = 17;
      } else if (variant === 'splash') {
        borderCol = '#fb923c';
        numCol = '#fed7aa';
        tagBg = '#c2410c';
        tagTextCol = '#fff7ed';
        fontSize = 15;
      }

      ctx.globalAlpha = fadeAlpha;
      ctx.translate(px, py);
      ctx.scale(popScale, popScale);

      const mainLabel =
        ft.damageValue !== undefined ? `-${Math.round(ft.damageValue)}` : ft.text;
      ctx.font = `900 ${fontSize}px system-ui, -apple-system, sans-serif`;
      const mainW = ctx.measureText(mainLabel).width;

      const subLabel = ft.subLabel;
      let subW = 0;
      if (subLabel) {
        ctx.font = '800 9px system-ui, -apple-system, sans-serif';
        subW = ctx.measureText(subLabel).width + 10;
      }

      const boxW = Math.max(42, mainW + 18, subW + 8);
      const boxH = subLabel ? 31 : 24;
      const rx = -boxW / 2;
      const ry = -boxH / 2;

      // Dark military backing pill with crisp variant border
      ctx.fillStyle = 'rgba(7, 12, 24, 0.90)';
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = variant === 'kill' || variant === 'nuke' ? 2.1 : 1.6;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(rx, ry, boxW, boxH, 7);
      } else {
        ctx.rect(rx, ry, boxW, boxH);
      }
      ctx.fill();
      ctx.stroke();

      // Pointer notch below the popup anchored toward the attacked enemy unit
      ctx.fillStyle = borderCol;
      ctx.beginPath();
      ctx.moveTo(-4, ry + boxH);
      ctx.lineTo(4, ry + boxH);
      ctx.lineTo(0, ry + boxH + 4.5);
      ctx.closePath();
      ctx.fill();

      // Numeric damage value
      ctx.font = `900 ${fontSize}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = '#020617';
      const numY = subLabel ? ry + 11.5 : 0.5;
      ctx.strokeText(mainLabel, 0, numY);
      ctx.fillStyle = numCol;
      ctx.fillText(mainLabel, 0, numY);

      // Optional compact tactical tag strip (¡BAJA!, CRÍTICO, ÁREA, AÉREO, ATÓMICO)
      if (subLabel) {
        const pillW = Math.min(boxW - 4, subW);
        const pillH = 11;
        const pillY = ry + boxH - pillH - 1.5;
        ctx.fillStyle = tagBg;
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(-pillW / 2, pillY, pillW, pillH, 3.5);
        } else {
          ctx.rect(-pillW / 2, pillY, pillW, pillH);
        }
        ctx.fill();

        ctx.font = '800 8.5px system-ui, -apple-system, sans-serif';
        ctx.fillStyle = tagTextCol;
        ctx.fillText(subLabel, 0, pillY + pillH / 2 + 0.4);
      }
    } else {
      ctx.globalAlpha = Math.max(0, 1 - pRatio * 0.82);
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#020617';
      ctx.strokeText(ft.text, ft.x, ft.y - pRatio * 30);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y - pRatio * 30);
    }
    ctx.restore();
  }

  // 13. Render Dynamic Atmospheric Weather Overlay
  if (weather && weather !== 'clear') {
    drawDynamicWeatherOverlay(ctx, width, height, weather, timeSec, lowPowerMode);
  }
}

function drawDynamicWeatherOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  weather: WcWeatherType,
  timeSec: number,
  lowPowerMode = false
): void {
  ctx.save();
  if (weather === 'blizzard') {
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.25,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    grad.addColorStop(0, 'rgba(186, 230, 253, 0.04)');
    grad.addColorStop(1, 'rgba(186, 230, 253, 0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Batched drifting snow particles (1 draw pass!)
    const count = lowPowerMode ? 48 : 88;
    ctx.fillStyle = 'rgba(235, 246, 255, 0.74)';
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const seedA = (i * 197.37) % 1;
      const seedB = (i * 419.13) % 1;
      const speed = 48 + (i % 5) * 16;
      const drift = 24 + (i % 4) * 11;
      const x = (((seedA * width + timeSec * drift + Math.sin(timeSec * 1.4 + i) * 14) % (width + 40)) + width + 40) % (width + 40) - 20;
      const y = (((seedB * height + timeSec * speed) % (height + 30)) + height + 30) % (height + 30) - 15;
      const radius = 1.4 + (i % 3) * 0.95;
      ctx.moveTo(x + radius, y);
      ctx.arc(x, y, radius, 0, Math.PI * 2);
    }
    ctx.fill();
  } else if (weather === 'storm') {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.fillRect(0, 0, width, height);

    const flashCycle = timeSec % 6.8;
    if (flashCycle < 0.14 || (flashCycle > 0.22 && flashCycle < 0.31)) {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.18)';
      ctx.fillRect(0, 0, width, height);
    }

    ctx.strokeStyle = 'rgba(147, 197, 253, 0.42)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    const drops = lowPowerMode ? 52 : 96;
    for (let i = 0; i < drops; i++) {
      const seedA = (i * 131.7) % 1;
      const seedB = (i * 313.9) % 1;
      const speed = 340 + (i % 4) * 55;
      const x = (((seedA * width - timeSec * 110) % (width + 60)) + width + 60) % (width + 60) - 30;
      const y = (((seedB * height + timeSec * speed) % (height + 50)) + height + 50) % (height + 50) - 25;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 16);
    }
    ctx.stroke();
  } else if (weather === 'drought') {
    const sunGrad = ctx.createRadialGradient(
      width * 0.85,
      height * 0.12,
      20,
      width * 0.65,
      height * 0.45,
      Math.max(width, height) * 0.85
    );
    sunGrad.addColorStop(0, 'rgba(251, 191, 36, 0.22)');
    sunGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.09)');
    sunGrad.addColorStop(1, 'rgba(180, 83, 9, 0.04)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, width, height);

    const dustCount = lowPowerMode ? 32 : 56;
    ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
    ctx.beginPath();
    for (let i = 0; i < dustCount; i++) {
      const seedA = (i * 223.1) % 1;
      const seedB = (i * 389.7) % 1;
      const x = (((seedA * width + timeSec * (26 + (i % 4) * 9)) % (width + 40)) + width + 40) % (width + 40) - 20;
      const y = (((seedB * height + Math.sin(timeSec * 1.1 + i) * 10) % height) + height) % height;
      const r = 1.2 + (i % 3) * 0.7;
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  ctx.restore();
}

export function getUnitRangeCountLabel(unit: WcUnit): string {
  const baseRange = WC_UNITS[unit.type].range;
  const effRange = getUnitEffectiveRange(unit);
  if (effRange > baseRange) {
    return `Alcance ${effRange} (+${effRange - baseRange} ★)`;
  }
  return effRange > 1 ? `Alcance ${effRange}` : 'Cuerpo a cuerpo';
}
