import { Club } from './futbolData';
import { MatchRuntimeState, PitchActor } from './futbolEngine';
import { CameraView, FutbolCameraSystem } from './FutbolProScene';
import {
  SolvedLegOffsets,
  createActorAnimState,
  solvePlayerPose,
  solveRefereePose,
} from './futbolAnimation';

const projectPoint = FutbolCameraSystem.projectPoint;

const SKIN_TONES = ['#f2c8a4', '#e4b186', '#cf9265', '#a66d46', '#7a4a2c', '#54321c'];
const HAIR_TONES = ['#141210', '#241c17', '#3d2c1e', '#614328', '#9c7849', '#b8945e', '#1c2430'];
const BOOT_PALETTES: Array<{ main: string; accent: string; sole: string }> = [
  { main: '#f8fafc', accent: '#f97316', sole: '#0f172a' },
  { main: '#0f172a', accent: '#38bdf8', sole: '#1e293b' },
  { main: '#e11d48', accent: '#fde047', sole: '#18181b' },
  { main: '#0284c7', accent: '#ffffff', sole: '#0f172a' },
  { main: '#84cc16', accent: '#0f172a', sole: '#14532d' },
  { main: '#7c3aed', accent: '#f472b6', sole: '#1e1b4b' },
  { main: '#facc15', accent: '#0f172a', sole: '#1c1917' },
  { main: '#14b8a6', accent: '#fef08a', sole: '#0f172a' },
];
const FALLBACK_HAIRSTYLES = [
  'fade',
  'short',
  'parted',
  'curly',
  'buzz',
  'afro',
  'braids',
  'mohawk',
] as const;

type HairStyleKey =
  | 'fade'
  | 'buzz'
  | 'short'
  | 'curly'
  | 'afro'
  | 'braids'
  | 'parted'
  | 'ponytail'
  | 'headband'
  | 'mohawk'
  | 'bald';

interface ColorRgb {
  r: number;
  g: number;
  b: number;
}

const parsedHexCache = new Map<string, ColorRgb>();

function parseHexColor(hex: string): ColorRgb {
  if (!hex || typeof hex !== 'string') return { r: 120, g: 130, b: 145 };
  const cached = parsedHexCache.get(hex);
  if (cached) return cached;
  const trimmed = hex.trim();
  if (trimmed.startsWith('rgb')) {
    const m = trimmed.match(/\d+/g);
    if (m && m.length >= 3) {
      const rgb = {
        r: Math.max(0, Math.min(255, Number(m[0]))),
        g: Math.max(0, Math.min(255, Number(m[1]))),
        b: Math.max(0, Math.min(255, Number(m[2]))),
      };
      parsedHexCache.set(hex, rgb);
      return rgb;
    }
  }
  let clean = trimmed.replace('#', '');
  if (clean.length === 3) {
    clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
  }
  const num = Number.parseInt(clean, 16);
  const rgb: ColorRgb = Number.isNaN(num)
    ? { r: 120, g: 130, b: 145 }
    : { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
  parsedHexCache.set(hex, rgb);
  return rgb;
}

function shadeHex(hex: string, factor: number): string {
  const { r, g, b } = parseHexColor(hex);
  const nr = Math.max(0, Math.min(255, Math.round(r * factor)));
  const ng = Math.max(0, Math.min(255, Math.round(g * factor)));
  const nb = Math.max(0, Math.min(255, Math.round(b * factor)));
  return `rgb(${nr},${ng},${nb})`;
}

function tintHex(hex: string, mixWhite: number): string {
  const { r, g, b } = parseHexColor(hex);
  const nr = Math.max(0, Math.min(255, Math.round(r + (255 - r) * mixWhite)));
  const ng = Math.max(0, Math.min(255, Math.round(g + (255 - g) * mixWhite)));
  const nb = Math.max(0, Math.min(255, Math.round(b + (255 - b) * mixWhite)));
  return `rgb(${nr},${ng},${nb})`;
}

function colorLuminance(hex: string): number {
  const { r, g, b } = parseHexColor(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function hashPlayerSeed(id: string, num: number): number {
  let h = num * 31 + 17;
  for (let i = 0; i < id.length; i++) {
    h = (h * 33 + id.charCodeAt(i)) >>> 0;
  }
  return h >>> 0;
}

/**
 * Draws an anatomically sculpted athletic limb segment using smooth cubic/quadratic
 * muscle curves (quadriceps, gastrocnemius calf belly, bicep, forearm), cylindrical
 * 3D floodlight shading, specular muscle ridge, and optional joint ambient occlusion.
 */
function drawAnatomicalLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  w1: number,
  x2: number,
  y2: number,
  w2: number,
  baseColor: string,
  options?: {
    isBack?: boolean;
    bulgePos?: number;
    bulgeLeft?: number;
    bulgeRight?: number;
    taperPinch?: number;
    capStart?: boolean;
    capEnd?: boolean;
    topAo?: number;
    bottomAo?: number;
    isSkin?: boolean;
    specularRidge?: boolean;
  }
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const hw1 = w1 * 0.5;
  const hw2 = w2 * 0.5;

  const isBack = options?.isBack ?? false;
  const bulgePos = options?.bulgePos ?? 0.4;
  const bulgeL = options?.bulgeLeft ?? 0;
  const bulgeR = options?.bulgeRight ?? 0;
  const pinch = options?.taperPinch ?? 0;

  const mx = x1 + dx * bulgePos;
  const my = y1 + dy * bulgePos;
  const midHw = hw1 * (1 - bulgePos) + hw2 * bulgePos;

  // Second control point near 76% of segment for smooth S-curve taper (e.g. calf -> Achilles)
  const p2Ratio = Math.min(0.88, bulgePos + 0.36);
  const p2x = x1 + dx * p2Ratio;
  const p2y = y1 + dy * p2Ratio;
  const p2Hw = hw1 * (1 - p2Ratio) + hw2 * p2Ratio;

  ctx.beginPath();
  ctx.moveTo(x1 + nx * hw1, y1 + ny * hw1);
  if (pinch !== 0) {
    ctx.bezierCurveTo(
      mx + nx * (midHw + bulgeL),
      my + ny * (midHw + bulgeL),
      p2x + nx * Math.max(hw2 * 0.65, p2Hw - pinch),
      p2y + ny * Math.max(hw2 * 0.65, p2Hw - pinch),
      x2 + nx * hw2,
      y2 + ny * hw2
    );
  } else if (bulgeL !== 0) {
    ctx.quadraticCurveTo(
      mx + nx * (midHw + bulgeL),
      my + ny * (midHw + bulgeL),
      x2 + nx * hw2,
      y2 + ny * hw2
    );
  } else {
    ctx.lineTo(x2 + nx * hw2, y2 + ny * hw2);
  }

  if (options?.capEnd) {
    ctx.quadraticCurveTo(
      x2 + ux * hw2 * 0.68,
      y2 + uy * hw2 * 0.68,
      x2 - nx * hw2,
      y2 - ny * hw2
    );
  } else {
    ctx.lineTo(x2 - nx * hw2, y2 - ny * hw2);
  }

  if (pinch !== 0) {
    ctx.bezierCurveTo(
      p2x - nx * Math.max(hw2 * 0.65, p2Hw - pinch * 1.15),
      p2y - ny * Math.max(hw2 * 0.65, p2Hw - pinch * 1.15),
      mx - nx * (midHw + bulgeR),
      my - ny * (midHw + bulgeR),
      x1 - nx * hw1,
      y1 - ny * hw1
    );
  } else if (bulgeR !== 0) {
    ctx.quadraticCurveTo(
      mx - nx * (midHw + bulgeR),
      my - ny * (midHw + bulgeR),
      x1 - nx * hw1,
      y1 - ny * hw1
    );
  } else {
    ctx.lineTo(x1 - nx * hw1, y1 - ny * hw1);
  }

  if (options?.capStart) {
    ctx.quadraticCurveTo(
      x1 - ux * hw1 * 0.62,
      y1 - uy * hw1 * 0.62,
      x1 + nx * hw1,
      y1 + ny * hw1
    );
  }
  ctx.closePath();

  // 3D cylindrical cross-gradient aligned to top-left stadium key light
  const cmx = (x1 + x2) * 0.5;
  const cmy = (y1 + y2) * 0.5;
  const span = Math.max(1.2, (hw1 + hw2) * 0.58 + Math.max(bulgeL, bulgeR) * 0.45);
  const g = ctx.createLinearGradient(
    cmx - nx * span,
    cmy - ny * span,
    cmx + nx * span,
    cmy + ny * span
  );

  if (isBack) {
    g.addColorStop(0, shadeHex(baseColor, 0.9));
    g.addColorStop(0.42, shadeHex(baseColor, 0.74));
    g.addColorStop(1, shadeHex(baseColor, 0.52));
  } else if (options?.isSkin) {
    g.addColorStop(0, tintHex(baseColor, 0.28));
    g.addColorStop(0.28, tintHex(baseColor, 0.08));
    g.addColorStop(0.62, baseColor);
    g.addColorStop(0.86, shadeHex(baseColor, 0.78));
    g.addColorStop(1, shadeHex(baseColor, 0.58));
  } else {
    g.addColorStop(0, tintHex(baseColor, 0.24));
    g.addColorStop(0.32, baseColor);
    g.addColorStop(0.76, shadeHex(baseColor, 0.78));
    g.addColorStop(1, shadeHex(baseColor, 0.56));
  }

  ctx.fillStyle = g;
  ctx.fill();

  // Subtle top ambient occlusion near shorts hem, sock fold, or sleeve opening
  if (options?.topAo && options.topAo > 0) {
    const aoLen = Math.min(len * 0.52, options.topAo);
    const aoG = ctx.createLinearGradient(x1, y1, x1 + ux * aoLen, y1 + uy * aoLen);
    aoG.addColorStop(0, 'rgba(6, 10, 18, 0.42)');
    aoG.addColorStop(0.65, 'rgba(6, 10, 18, 0.12)');
    aoG.addColorStop(1, 'rgba(6, 10, 18, 0)');
    ctx.fillStyle = aoG;
    ctx.fill();
  }

  if (options?.bottomAo && options.bottomAo > 0) {
    const aoLen = Math.min(len * 0.45, options.bottomAo);
    const aoG = ctx.createLinearGradient(x2, y2, x2 - ux * aoLen, y2 - uy * aoLen);
    aoG.addColorStop(0, 'rgba(6, 10, 18, 0.3)');
    aoG.addColorStop(1, 'rgba(6, 10, 18, 0)');
    ctx.fillStyle = aoG;
    ctx.fill();
  }

  // Soft stadium specular highlight ridge along lit muscle/shin contour
  if (options?.specularRidge && !isBack && len > 2.5) {
    ctx.strokeStyle = options.isSkin
      ? 'rgba(255, 248, 238, 0.24)'
      : 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = Math.max(0.55, (hw1 + hw2) * 0.16);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1 - nx * hw1 * 0.44 + ux * len * 0.14, y1 - ny * hw1 * 0.44 + uy * len * 0.14);
    ctx.quadraticCurveTo(
      mx - nx * (midHw * 0.42 + bulgeR * 0.25),
      my - ny * (midHw * 0.42 + bulgeR * 0.25),
      x2 - nx * hw2 * 0.42 - ux * len * 0.14,
      y2 - ny * hw2 * 0.42 - uy * len * 0.14
    );
    ctx.stroke();
  }
}

/**
 * Draws a curved elliptical ring band wrapping naturally around a cylindrical limb
 * (used for foldover sock stripes, sleeve cuffs, captain's armband, and ankle tape).
 */
function drawCurvedLimbBand(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  tStart: number,
  tEnd: number,
  widthAtBand: number,
  color: string,
  isBack: boolean
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const hw = widthAtBand * 0.5;
  const bow = hw * 0.28;

  const ax = x1 + dx * tStart;
  const ay = y1 + dy * tStart;
  const bx = x1 + dx * tEnd;
  const by = y1 + dy * tEnd;

  ctx.beginPath();
  ctx.moveTo(ax + nx * hw, ay + ny * hw);
  ctx.quadraticCurveTo(ax + ux * bow, ay + uy * bow, ax - nx * hw, ay - ny * hw);
  ctx.lineTo(bx - nx * hw, by - ny * hw);
  ctx.quadraticCurveTo(bx + ux * bow, by + uy * bow, bx + nx * hw, by + ny * hw);
  ctx.closePath();

  const cmx = (ax + bx) * 0.5;
  const cmy = (ay + by) * 0.5;
  const g = ctx.createLinearGradient(cmx - nx * hw, cmy - ny * hw, cmx + nx * hw, cmy + ny * hw);
  if (isBack) {
    g.addColorStop(0, shadeHex(color, 0.85));
    g.addColorStop(0.55, shadeHex(color, 0.68));
    g.addColorStop(1, shadeHex(color, 0.48));
  } else {
    g.addColorStop(0, tintHex(color, 0.22));
    g.addColorStop(0.4, color);
    g.addColorStop(1, shadeHex(color, 0.62));
  }
  ctx.fillStyle = g;
  ctx.fill();
}

/**
 * Draws a dynamic, draped tubular short-leg tracking the athlete's actual thigh angle,
 * with curved hem opening, dark interior shadow, compression under-short, side club panel,
 * diagonal cloth wrinkles, and optional thigh number. Eliminates boxy trapezoid shorts!
 */
function drawDrapedShortLeg(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  kneeX: number,
  kneeY: number,
  topW: number,
  hemW: number,
  s: number,
  shortsColor: string,
  accentColor: string,
  isBackLeg: boolean,
  isOuterRight: boolean,
  detailed: boolean,
  thighNumber?: string
): void {
  const dx = kneeX - hipX;
  const dy = kneeY - hipY;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  // Shorts hem ends ~48% down the thigh
  const legLen = Math.max(4.4 * s, len * 0.5);
  const hx = hipX + ux * legLen;
  const hy = hipY + uy * legLen;

  const hw1 = topW * 0.5;
  const hw2 = hemW * 0.5;
  const hemBow = hw2 * 0.34;

  // 1. Subtle compression base-layer under-short hugging thigh just below hem
  if (detailed) {
    const compX = hx + ux * 1.15 * s;
    const compY = hy + uy * 1.15 * s;
    drawAnatomicalLimb(
      ctx,
      hx - ux * 0.5 * s,
      hy - uy * 0.5 * s,
      hemW * 0.8,
      compX,
      compY,
      hemW * 0.72,
      shadeHex(shortsColor, 0.48),
      { isBack: isBackLeg, capEnd: true }
    );
  }

  // 2. Dark curved hollow interior shadow of shorts opening (depth around thigh!)
  ctx.fillStyle = 'rgba(4, 8, 16, 0.56)';
  ctx.beginPath();
  ctx.ellipse(
    hx + ux * 0.15 * s,
    hy + uy * 0.15 * s,
    hw2 * 0.96,
    hw2 * 0.3,
    Math.atan2(ny, nx),
    0,
    Math.PI * 2
  );
  ctx.fill();

  // 3. Sculpted draped tubular short-leg path with gentle organic fabric flare
  const midX = hipX + ux * legLen * 0.52;
  const midY = hipY + uy * legLen * 0.52;
  const midHw = (hw1 + hw2) * 0.52;

  const traceShortLeg = () => {
    ctx.beginPath();
    ctx.moveTo(hipX + nx * hw1, hipY + ny * hw1);
    ctx.quadraticCurveTo(
      midX + nx * (midHw + 0.38 * s),
      midY + ny * (midHw + 0.38 * s),
      hx + nx * hw2,
      hy + ny * hw2
    );
    // Curved elliptical bottom hem wrapping around thigh cylinder
    ctx.quadraticCurveTo(
      hx + ux * hemBow,
      hy + uy * hemBow,
      hx - nx * hw2,
      hy - ny * hw2
    );
    ctx.quadraticCurveTo(
      midX - nx * (midHw + 0.32 * s),
      midY - ny * (midHw + 0.32 * s),
      hipX - nx * hw1,
      hipY - ny * hw1
    );
    ctx.closePath();
  };

  traceShortLeg();
  const cmx = (hipX + hx) * 0.5;
  const cmy = (hipY + hy) * 0.5;
  const span = Math.max(1.5, hw2 * 1.15);
  const g = ctx.createLinearGradient(
    cmx - nx * span,
    cmy - ny * span,
    cmx + nx * span,
    cmy + ny * span
  );
  if (isBackLeg) {
    g.addColorStop(0, shadeHex(shortsColor, 0.86));
    g.addColorStop(0.5, shadeHex(shortsColor, 0.68));
    g.addColorStop(1, shadeHex(shortsColor, 0.48));
  } else {
    g.addColorStop(0, tintHex(shortsColor, 0.22));
    g.addColorStop(0.35, shortsColor);
    g.addColorStop(0.8, shadeHex(shortsColor, 0.74));
    g.addColorStop(1, shadeHex(shortsColor, 0.52));
  }
  ctx.fillStyle = g;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // Curved authentic club accent trim along outer edge of short-leg
  const outerSign = isOuterRight ? -1 : 1;
  ctx.fillStyle = isBackLeg ? shadeHex(accentColor, 0.75) : accentColor;
  ctx.beginPath();
  ctx.moveTo(hipX + nx * outerSign * hw1 * 1.04, hipY + ny * outerSign * hw1 * 1.04);
  ctx.quadraticCurveTo(
    midX + nx * outerSign * (midHw + 0.4 * s),
    midY + ny * outerSign * (midHw + 0.4 * s),
    hx + nx * outerSign * hw2 * 1.04,
    hy + ny * outerSign * hw2 * 1.04
  );
  ctx.lineTo(
    hx + nx * outerSign * (hw2 * 0.62) + ux * 0.4 * s,
    hy + ny * outerSign * (hw2 * 0.62) + uy * 0.4 * s
  );
  ctx.quadraticCurveTo(
    midX + nx * outerSign * (midHw * 0.78),
    midY + ny * outerSign * (midHw * 0.78),
    hipX + nx * outerSign * (hw1 * 0.72),
    hipY + ny * outerSign * (hw1 * 0.72)
  );
  ctx.closePath();
  ctx.fill();

  // Realistic diagonal cloth tension folds (shadow crease + adjacent soft lit ridge)
  if (detailed) {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.lineWidth = Math.max(0.55, 0.42 * s);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hipX - nx * outerSign * hw1 * 0.45 + ux * 1.0 * s, hipY - ny * outerSign * hw1 * 0.45 + uy * 1.0 * s);
    ctx.quadraticCurveTo(
      midX + ux * 0.3 * s,
      midY + uy * 0.3 * s,
      hx + nx * outerSign * hw2 * 0.42 - ux * 0.5 * s,
      hy + ny * outerSign * hw2 * 0.42 - uy * 0.5 * s
    );
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = Math.max(0.45, 0.32 * s);
    ctx.beginPath();
    ctx.moveTo(hipX - nx * outerSign * hw1 * 0.3 + ux * 0.7 * s, hipY - ny * outerSign * hw1 * 0.3 + uy * 0.7 * s);
    ctx.quadraticCurveTo(
      midX + nx * outerSign * 0.15 * s,
      midY + ny * outerSign * 0.15 * s,
      hx + nx * outerSign * hw2 * 0.52 - ux * 0.8 * s,
      hy + ny * outerSign * hw2 * 0.52 - uy * 0.8 * s
    );
    ctx.stroke();
  }

  // Subtle thigh kit number angled naturally along the front thigh
  if (detailed && thighNumber) {
    ctx.save();
    const numX = hipX + ux * legLen * 0.64 + nx * outerSign * hw2 * 0.12;
    const numY = hipY + uy * legLen * 0.64 + ny * outerSign * hw2 * 0.12;
    ctx.translate(numX, numY);
    ctx.rotate(Math.atan2(dy, dx) - Math.PI * 0.5);
    ctx.fillStyle = colorLuminance(shortsColor) > 165 ? '#0f172a' : accentColor;
    ctx.font = `900 ${Math.max(5.2, Math.round(2.35 * s))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(thighNumber, 0, 0);
    ctx.restore();
  }

  ctx.restore();

  // Crisp subtle stitched hem highlight along lower edge
  if (detailed) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = Math.max(0.45, 0.32 * s);
    ctx.beginPath();
    ctx.moveTo(hx + nx * hw2 * 0.96, hy + ny * hw2 * 0.96);
    ctx.quadraticCurveTo(
      hx + ux * hemBow * 0.96,
      hy + uy * hemBow * 0.96,
      hx - nx * hw2 * 0.96,
      hy - ny * hw2 * 0.96
    );
    ctx.stroke();
  }
}

/**
 * Draws a sculpted EA FC-style pro football cleat with anatomical toe box, arch contour,
 * knit ankle collar, contrast heel counter, dynamic speed wave, laces, soleplate & metallic studs.
 */
function drawProFootballBoot(
  ctx: CanvasRenderingContext2D,
  fx: number,
  fy: number,
  s: number,
  dirSign: number,
  bootPitch: number,
  facingBack: boolean,
  isBackLeg: boolean,
  palette: { main: string; accent: string; sole: string },
  detailed: boolean
): void {
  const safePalette = palette ?? BOOT_PALETTES[0];
  ctx.save();
  ctx.translate(fx, fy);
  ctx.rotate(bootPitch * 0.55);

  const fScaleX = facingBack ? 0.84 : 1.0;
  const dir = dirSign * fScaleX;

  // Soft feathered ground contact ambient occlusion directly under each cleat (plants feet firmly on grass)
  const aoRad = 3.15 * s;
  if (aoRad > 0.8) {
    ctx.save();
    ctx.translate(dir * 0.55 * s, 1.38 * s);
    ctx.scale(1, 0.3);
    const bootAo = ctx.createRadialGradient(0, 0, aoRad * 0.1, 0, 0, aoRad);
    bootAo.addColorStop(0, 'rgba(1, 9, 3, 0.62)');
    bootAo.addColorStop(0.55, 'rgba(2, 11, 4, 0.34)');
    bootAo.addColorStop(1, 'rgba(2, 11, 4, 0)');
    ctx.fillStyle = bootAo;
    ctx.beginPath();
    ctx.arc(0, 0, aoRad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Anatomical sculpted boot upper silhouette
  ctx.beginPath();
  if (facingBack) {
    // Rear heel-view sculpted cleat with rounded Achilles counter
    ctx.moveTo(-1.32 * s, -0.82 * s);
    ctx.bezierCurveTo(-0.7 * s, -1.2 * s, 0.7 * s, -1.2 * s, 1.32 * s, -0.82 * s);
    ctx.quadraticCurveTo(1.75 * s, 0.05 * s, 1.62 * s, 0.8 * s);
    ctx.quadraticCurveTo(0, 1.36 * s, -1.62 * s, 0.8 * s);
    ctx.quadraticCurveTo(-1.75 * s, 0.05 * s, -1.32 * s, -0.82 * s);
    ctx.closePath();
  } else {
    // Side / 3/4 view sculpted speed cleat with curved instep & aerodynamic toe
    ctx.moveTo(-dir * 1.48 * s, -0.85 * s);
    ctx.bezierCurveTo(-dir * 0.4 * s, -1.12 * s, dir * 0.65 * s, -0.82 * s, dir * 1.45 * s, -0.32 * s);
    ctx.bezierCurveTo(dir * 2.55 * s, -0.05 * s, dir * 3.32 * s, 0.35 * s, dir * 3.22 * s, 0.84 * s);
    ctx.quadraticCurveTo(dir * 2.75 * s, 1.24 * s, dir * 1.25 * s, 1.18 * s);
    ctx.quadraticCurveTo(dir * 0.1 * s, 1.02 * s, -dir * 1.38 * s, 1.08 * s);
    ctx.quadraticCurveTo(-dir * 1.85 * s, 0.35 * s, -dir * 1.48 * s, -0.85 * s);
    ctx.closePath();
  }

  const mainCol = isBackLeg ? shadeHex(safePalette.main, 0.76) : safePalette.main;
  const bootGrad = ctx.createLinearGradient(0, -1.05 * s, 0, 1.24 * s);
  bootGrad.addColorStop(0, tintHex(mainCol, 0.28));
  bootGrad.addColorStop(0.45, mainCol);
  bootGrad.addColorStop(1, shadeHex(mainCol, 0.6));
  ctx.fillStyle = bootGrad;
  ctx.fill();

  // Sculpted split soleplate rim
  ctx.fillStyle = safePalette.sole;
  ctx.beginPath();
  if (facingBack) {
    ctx.roundRect(-1.58 * s, 0.72 * s, 3.16 * s, 0.46 * s, 0.25 * s);
  } else {
    const sx = dir > 0 ? -1.48 * s : -3.12 * s;
    ctx.roundRect(sx, 0.8 * s, 4.6 * s, 0.42 * s, 0.22 * s);
  }
  ctx.fill();

  if (detailed) {
    const accCol = isBackLeg ? shadeHex(safePalette.accent, 0.75) : safePalette.accent;
    ctx.fillStyle = accCol;
    if (facingBack) {
      // Sculpted Achilles heel stabilizer cup
      ctx.beginPath();
      ctx.moveTo(-0.92 * s, -0.58 * s);
      ctx.quadraticCurveTo(0, -0.92 * s, 0.92 * s, -0.58 * s);
      ctx.lineTo(1.08 * s, 0.56 * s);
      ctx.quadraticCurveTo(0, 0.82 * s, -1.08 * s, 0.56 * s);
      ctx.closePath();
      ctx.fill();
    } else {
      // Curved speed swoosh + heel counter highlight
      ctx.beginPath();
      ctx.moveTo(-dir * 1.05 * s, 0.44 * s);
      ctx.quadraticCurveTo(dir * 0.55 * s, -0.18 * s, dir * 2.25 * s, 0.46 * s);
      ctx.lineTo(dir * 1.65 * s, 0.7 * s);
      ctx.quadraticCurveTo(dir * 0.45 * s, 0.24 * s, -dir * 0.82 * s, 0.7 * s);
      ctx.closePath();
      ctx.fill();

      // Subtle curved laces & tongue specular glint
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.lineWidth = Math.max(0.4, 0.26 * s);
      ctx.beginPath();
      ctx.moveTo(dir * 0.55 * s, -0.42 * s);
      ctx.lineTo(dir * 1.38 * s, -0.12 * s);
      ctx.stroke();

      // Glossy toe-box specular highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.beginPath();
      ctx.ellipse(dir * 2.22 * s, 0.32 * s, 0.65 * s, 0.18 * s, dir * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }

    // Metallic conical FG studs beneath soleplate
    ctx.fillStyle = '#e2e8f0';
    const studPositions = facingBack ? [-1.02, 0, 1.02] : [-1.08, 0.35, 1.75, 2.65];
    for (let i = 0; i < studPositions.length; i++) {
      const stX = (facingBack ? studPositions[i] : dir * studPositions[i]) * s;
      ctx.beginPath();
      ctx.moveTo(stX - 0.18 * s, 1.16 * s);
      ctx.lineTo(stX + 0.18 * s, 1.16 * s);
      ctx.lineTo(stX + 0.1 * s, 1.54 * s);
      ctx.lineTo(stX - 0.1 * s, 1.54 * s);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * Draws a natural articulated human hand (with curved fingers, thumb & wrist tape)
 * or a multi-panel padded pro goalkeeper latex glove.
 */
function drawHandOrGlove(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  ex: number,
  ey: number,
  s: number,
  isGk: boolean,
  skinColor: string,
  gloveColor: string,
  gloveAccent: string,
  isBackArm: boolean,
  hasWristTape: boolean,
  detailed: boolean
): void {
  const dx = hx - ex;
  const dy = hy - ey;
  const ang = Math.atan2(dy, dx);

  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(ang);

  if (isGk) {
    // Elasticated curved pro wrist strap
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(-1.1 * s, -0.96 * s, 1.2 * s, 1.92 * s, 0.32 * s);
    ctx.fill();
    ctx.fillStyle = gloveAccent;
    ctx.beginPath();
    ctx.roundRect(-0.78 * s, -0.84 * s, 0.48 * s, 1.68 * s, 0.18 * s);
    ctx.fill();

    // Sculpted padded goalkeeper latex glove with anatomical thumb & finger crown
    const gCol = isBackArm ? shadeHex(gloveColor, 0.8) : gloveColor;
    const gGrad = ctx.createLinearGradient(0, -1.55 * s, 0, 1.55 * s);
    gGrad.addColorStop(0, tintHex(gCol, 0.28));
    gGrad.addColorStop(0.5, gCol);
    gGrad.addColorStop(1, shadeHex(gCol, 0.68));
    ctx.fillStyle = gGrad;
    ctx.beginPath();
    ctx.moveTo(-0.12 * s, -1.08 * s);
    ctx.bezierCurveTo(0.85 * s, -1.52 * s, 1.85 * s, -1.32 * s, 2.45 * s, -0.78 * s);
    ctx.bezierCurveTo(2.85 * s, -0.15 * s, 2.82 * s, 0.35 * s, 2.38 * s, 0.92 * s);
    ctx.bezierCurveTo(1.7 * s, 1.44 * s, 0.72 * s, 1.38 * s, -0.12 * s, 1.05 * s);
    ctx.closePath();
    ctx.fill();

    // Articulated wrapped thumb
    ctx.beginPath();
    ctx.ellipse(0.72 * s, -1.34 * s, 0.88 * s, 0.44 * s, -0.45, 0, Math.PI * 2);
    ctx.fill();

    // Embossed grip palm / backhand punch zone
    ctx.fillStyle = isBackArm ? shadeHex(gloveAccent, 0.76) : gloveAccent;
    ctx.beginPath();
    ctx.ellipse(1.18 * s, 0.02 * s, 0.96 * s, 0.56 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    if (detailed) {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.38)';
      ctx.lineWidth = Math.max(0.45, 0.32 * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(1.68 * s, -0.56 * s);
      ctx.lineTo(2.38 * s, -0.46 * s);
      ctx.moveTo(1.74 * s, 0.04 * s);
      ctx.lineTo(2.52 * s, 0.04 * s);
      ctx.moveTo(1.68 * s, 0.6 * s);
      ctx.lineTo(2.34 * s, 0.54 * s);
      ctx.stroke();
    }
  } else {
    // Curved athletic wrist tape
    if (hasWristTape) {
      ctx.fillStyle = isBackArm ? '#cbd5e1' : '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(-1.38 * s, -0.8 * s, 1.15 * s, 1.6 * s, 0.28 * s);
      ctx.fill();
    }

    // Sculpted athletic human hand with curved palm & tapered relaxed fingers
    const handCol = isBackArm ? shadeHex(skinColor, 0.76) : skinColor;
    const hGrad = ctx.createLinearGradient(0, -0.95 * s, 0, 0.95 * s);
    hGrad.addColorStop(0, tintHex(handCol, 0.2));
    hGrad.addColorStop(0.55, handCol);
    hGrad.addColorStop(1, shadeHex(handCol, 0.72));
    ctx.fillStyle = hGrad;

    ctx.beginPath();
    ctx.moveTo(-0.38 * s, -0.68 * s);
    ctx.bezierCurveTo(0.42 * s, -0.92 * s, 1.32 * s, -0.82 * s, 1.92 * s, -0.38 * s);
    ctx.bezierCurveTo(2.22 * s, 0.02 * s, 2.08 * s, 0.44 * s, 1.66 * s, 0.72 * s);
    ctx.bezierCurveTo(0.95 * s, 0.92 * s, 0.2 * s, 0.85 * s, -0.38 * s, 0.66 * s);
    ctx.closePath();
    ctx.fill();

    // Articulated opposable thumb
    ctx.beginPath();
    ctx.ellipse(0.46 * s, -0.84 * s, 0.62 * s, 0.28 * s, -0.48, 0, Math.PI * 2);
    ctx.fill();

    // Subtle finger separation creases on close-ups
    if (detailed) {
      ctx.strokeStyle = shadeHex(handCol, 0.65);
      ctx.lineWidth = Math.max(0.35, 0.22 * s);
      ctx.beginPath();
      ctx.moveTo(1.22 * s, -0.32 * s);
      ctx.lineTo(1.85 * s, -0.22 * s);
      ctx.moveTo(1.26 * s, 0.14 * s);
      ctx.lineTo(1.92 * s, 0.18 * s);
      ctx.moveTo(1.15 * s, 0.48 * s);
      ctx.lineTo(1.66 * s, 0.52 * s);
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Draws a sculpted 3D-shaded human head with cheekbones, temple contours, detailed ears,
 * expressive eyes with specular catchlight, nose, lips, jawline beard & layered multi-tuft hair.
 */
function drawSculptedHeadAndHair(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  s: number,
  skinColor: string,
  hairColor: string,
  hairStyle: HairStyleKey,
  beardStyle: string | undefined,
  dirSign: number,
  facingBack: boolean,
  camRightDot: number,
  headYaw: number,
  headPitch: number,
  isExerting: boolean,
  isCelebrating: boolean,
  clubAccent: string,
  detailed: boolean
): void {
  const rx = 2.38 * s;
  const ry = 2.98 * s;
  const faceShift = facingBack
    ? 0
    : Math.max(-1.05, Math.min(1.05, camRightDot * 0.85 + headYaw * 0.45)) * s;

  ctx.save();
  ctx.translate(cx, cy + headPitch * 0.45 * s);

  // Sculpted ears with outer helix rim highlight & inner concha shadow
  const earCol = shadeHex(skinColor, 0.86);
  const drawEar = (ex: number, sideSign: number) => {
    ctx.fillStyle = earCol;
    ctx.beginPath();
    ctx.ellipse(ex, 0.18 * s, 0.5 * s, 0.86 * s, sideSign * 0.12, 0, Math.PI * 2);
    ctx.fill();
    if (detailed) {
      ctx.fillStyle = shadeHex(skinColor, 0.62);
      ctx.beginPath();
      ctx.ellipse(ex - sideSign * 0.05 * s, 0.22 * s, 0.24 * s, 0.48 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = tintHex(skinColor, 0.22);
      ctx.lineWidth = Math.max(0.35, 0.22 * s);
      ctx.beginPath();
      ctx.arc(ex, 0.14 * s, 0.42 * s, sideSign > 0 ? -1.1 : 2.1, sideSign > 0 ? 1.1 : 4.2);
      ctx.stroke();
    }
  };
  if (facingBack) {
    drawEar(-rx * 0.96, -1);
    drawEar(rx * 0.96, 1);
  } else {
    if (faceShift <= 0.45 * s) drawEar(-rx * 0.96, -1);
    if (faceShift >= -0.45 * s) drawEar(rx * 0.96, 1);
  }

  // Organic anatomical cranium + cheekbone sweep + tapered athletic jawline
  ctx.beginPath();
  ctx.moveTo(0, -ry);
  ctx.bezierCurveTo(rx * 1.05, -ry * 0.98, rx * 1.1, -ry * 0.2, rx * 0.98, ry * 0.26);
  ctx.bezierCurveTo(rx * 0.84, ry * 0.78, rx * 0.36, ry * 1.05, 0, ry * 1.06);
  ctx.bezierCurveTo(-rx * 0.36, ry * 1.05, -rx * 0.84, ry * 0.78, -rx * 0.98, ry * 0.26);
  ctx.bezierCurveTo(-rx * 1.1, -ry * 0.2, -rx * 1.05, -ry * 0.98, 0, -ry);
  ctx.closePath();

  const skinGrad = ctx.createRadialGradient(-rx * 0.36, -ry * 0.4, rx * 0.1, 0, 0.1 * s, ry * 1.18);
  skinGrad.addColorStop(0, tintHex(skinColor, 0.28));
  skinGrad.addColorStop(0.42, skinColor);
  skinGrad.addColorStop(0.78, shadeHex(skinColor, 0.82));
  skinGrad.addColorStop(1, shadeHex(skinColor, 0.58));
  ctx.fillStyle = skinGrad;
  ctx.fill();

  if (facingBack) {
    // Authentic EA FC rear-of-head & skin-fade nape contour
    ctx.save();
    ctx.clip();

    // Occipital shadow & nape muscular grooves
    const napeGrad = ctx.createLinearGradient(0, 0.35 * s, 0, ry * 1.1);
    napeGrad.addColorStop(0, 'rgba(0,0,0,0)');
    napeGrad.addColorStop(1, 'rgba(15, 10, 6, 0.3)');
    ctx.fillStyle = napeGrad;
    ctx.fillRect(-rx, 0, rx * 2, ry * 1.2);

    if (hairStyle !== 'bald') {
      const isFaded = hairStyle === 'fade' || hairStyle === 'buzz' || hairStyle === 'short';
      const fadeGrad = ctx.createLinearGradient(0, -ry, 0, ry * 0.96);
      fadeGrad.addColorStop(0, hairColor);
      fadeGrad.addColorStop(0.54, hairColor);
      fadeGrad.addColorStop(0.74, isFaded ? 'rgba(20,16,14,0.5)' : hairColor);
      fadeGrad.addColorStop(0.92, isFaded ? 'rgba(20,16,14,0.08)' : shadeHex(hairColor, 0.75));
      ctx.fillStyle = fadeGrad;
      ctx.beginPath();
      ctx.moveTo(-rx * 1.08, -ry * 1.05);
      ctx.lineTo(rx * 1.08, -ry * 1.05);
      ctx.lineTo(rx * 0.98, ry * 0.54);
      ctx.quadraticCurveTo(0, ry * 0.86, -rx * 0.98, ry * 0.54);
      ctx.closePath();
      ctx.fill();

      // Subtle nape hairline taper shadow
      if (detailed && isFaded) {
        ctx.fillStyle = 'rgba(15, 12, 10, 0.16)';
        ctx.beginPath();
        ctx.moveTo(-rx * 0.62, ry * 0.5);
        ctx.quadraticCurveTo(0, ry * 0.82, rx * 0.62, ry * 0.5);
        ctx.lineTo(rx * 0.45, ry * 0.98);
        ctx.lineTo(-rx * 0.45, ry * 0.98);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  } else {
    // FRONT / 3/4 VIEW FACIAL ANATOMY
    ctx.save();
    ctx.clip();

    // Subtle warm cheek subsurface blush & jaw ambient occlusion
    if (detailed) {
      ctx.fillStyle = 'rgba(220, 96, 78, 0.11)';
      ctx.beginPath();
      ctx.ellipse(faceShift - 0.92 * s, 0.58 * s, 0.58 * s, 0.36 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(faceShift + 0.92 * s, 0.58 * s, 0.58 * s, 0.36 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const jawShade = ctx.createLinearGradient(0, ry * 0.15, 0, ry * 1.1);
    jawShade.addColorStop(0, 'rgba(0,0,0,0)');
    jawShade.addColorStop(1, 'rgba(26, 12, 6, 0.24)');
    ctx.fillStyle = jawShade;
    ctx.fillRect(-rx, 0, rx * 2, ry * 1.15);

    // Sculpted Jawline Beard / Designer Stubble
    if (beardStyle && beardStyle !== 'none') {
      ctx.fillStyle =
        beardStyle === 'stubble' ? 'rgba(22, 16, 12, 0.32)' : shadeHex(hairColor, 0.88);
      if (beardStyle === 'goatee') {
        ctx.beginPath();
        ctx.ellipse(faceShift * 0.88, ry * 0.66, rx * 0.38, ry * 0.32, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const beardH = beardStyle === 'full' ? 0.3 : 0.44;
        ctx.beginPath();
        ctx.moveTo(-rx * 0.94, ry * beardH);
        ctx.quadraticCurveTo(faceShift * 0.4, ry * 0.58, rx * 0.94, ry * beardH);
        ctx.lineTo(rx * 0.88, ry * 1.14);
        ctx.lineTo(-rx * 0.88, ry * 1.14);
        ctx.closePath();
        ctx.fill();
      }
    }

    if (detailed) {
      const eyeY = -0.18 * s;
      const eyeSep = 0.82 * s;
      const leftEyeX = faceShift - eyeSep;
      const rightEyeX = faceShift + eyeSep;

      // Subtle eye-socket ambient shadow for 3D brow depth
      ctx.fillStyle = 'rgba(35, 18, 10, 0.14)';
      ctx.beginPath();
      ctx.ellipse(leftEyeX, eyeY - 0.08 * s, 0.48 * s, 0.3 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(rightEyeX, eyeY - 0.08 * s, 0.48 * s, 0.3 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // Expressive arched eyebrows
      ctx.strokeStyle = shadeHex(hairColor, 0.86);
      ctx.lineWidth = Math.max(0.52, 0.3 * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(leftEyeX - 0.4 * s, eyeY - 0.44 * s);
      ctx.quadraticCurveTo(leftEyeX, eyeY - 0.58 * s, leftEyeX + 0.34 * s, eyeY - 0.48 * s);
      ctx.moveTo(rightEyeX - 0.34 * s, eyeY - 0.48 * s);
      ctx.quadraticCurveTo(rightEyeX, eyeY - 0.58 * s, rightEyeX + 0.4 * s, eyeY - 0.44 * s);
      ctx.stroke();

      // Eyes (sclera + upper lash crease + iris + bright floodlight catchlight)
      [leftEyeX, rightEyeX].forEach((ex) => {
        if (Math.abs(ex) > rx * 0.88) return;
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, 0.35 * s, 0.21 * s, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.arc(ex + camRightDot * 0.08 * s, eyeY, 0.17 * s, 0, Math.PI * 2);
        ctx.fill();

        // Tiny bright catchlight dot brings the face alive!
        ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
        ctx.beginPath();
        ctx.arc(ex + camRightDot * 0.06 * s - 0.06 * s, eyeY - 0.06 * s, 0.065 * s, 0, Math.PI * 2);
        ctx.fill();
      });

      // Sculpted nose bridge highlight & underside tip shadow
      ctx.strokeStyle = tintHex(skinColor, 0.25);
      ctx.lineWidth = Math.max(0.35, 0.2 * s);
      ctx.beginPath();
      ctx.moveTo(faceShift - 0.04 * s, eyeY + 0.02 * s);
      ctx.lineTo(faceShift + camRightDot * 0.12 * s, 0.52 * s);
      ctx.stroke();

      ctx.strokeStyle = shadeHex(skinColor, 0.68);
      ctx.lineWidth = Math.max(0.42, 0.24 * s);
      ctx.beginPath();
      ctx.moveTo(faceShift + camRightDot * 0.15 * s, 0.52 * s);
      ctx.quadraticCurveTo(faceShift, 0.78 * s, faceShift - camRightDot * 0.12 * s, 0.66 * s);
      ctx.stroke();

      // Athletic mouth / expressive shout
      const mouthY = 1.38 * s;
      if (isCelebrating || isExerting) {
        ctx.fillStyle = '#450a0a';
        ctx.beginPath();
        ctx.ellipse(faceShift * 0.9, mouthY, 0.48 * s, 0.34 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.roundRect(faceShift * 0.9 - 0.32 * s, mouthY - 0.24 * s, 0.64 * s, 0.15 * s, 0.06 * s);
        ctx.fill();
      } else {
        ctx.strokeStyle = shadeHex(skinColor, 0.54);
        ctx.lineWidth = Math.max(0.48, 0.26 * s);
        ctx.beginPath();
        ctx.moveTo(faceShift * 0.9 - 0.44 * s, mouthY);
        ctx.quadraticCurveTo(faceShift * 0.9, mouthY + 0.14 * s, faceShift * 0.9 + 0.44 * s, mouthY);
        ctx.stroke();
        // Subtle lower-lip light accent
        ctx.strokeStyle = tintHex(skinColor, 0.18);
        ctx.lineWidth = Math.max(0.3, 0.18 * s);
        ctx.beginPath();
        ctx.moveTo(faceShift * 0.9 - 0.25 * s, mouthY + 0.22 * s);
        ctx.lineTo(faceShift * 0.9 + 0.25 * s, mouthY + 0.22 * s);
        ctx.stroke();
      }
    } else {
      // Compact LOD clean brow/eye expression
      ctx.fillStyle = 'rgba(20, 18, 16, 0.52)';
      ctx.beginPath();
      ctx.ellipse(faceShift - 0.72 * s, -0.22 * s, 0.28 * s, 0.16 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(faceShift + 0.72 * s, -0.22 * s, 0.28 * s, 0.16 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // LAYERED VOLUMETRIC HAIRSTYLES WITH ORGANIC TUFTS & STRANDS
  if (hairStyle === 'bald') {
    ctx.fillStyle = 'rgba(255, 252, 240, 0.34)';
    ctx.beginPath();
    ctx.ellipse(-rx * 0.3, -ry * 0.58, rx * 0.45, ry * 0.22, -0.35, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const hairGrad = ctx.createLinearGradient(-rx, -ry * 1.18, rx, 0.2 * s);
    hairGrad.addColorStop(0, tintHex(hairColor, 0.26));
    hairGrad.addColorStop(0.4, hairColor);
    hairGrad.addColorStop(1, shadeHex(hairColor, 0.58));
    ctx.fillStyle = hairGrad;

    if (hairStyle === 'afro') {
      ctx.beginPath();
      ctx.arc(0, -1.55 * s, 3.38 * s, Math.PI * 0.82, Math.PI * 2.18);
      ctx.fill();
      if (detailed) {
        const tufts = [-2.2, -1.25, -0.2, 0.85, 1.85, 2.4];
        for (let k = 0; k < tufts.length; k++) {
          ctx.fillStyle = k % 2 === 0 ? shadeHex(hairColor, 0.82) : tintHex(hairColor, 0.12);
          ctx.beginPath();
          ctx.arc(tufts[k] * s, (-2.68 + Math.abs(tufts[k]) * 0.28) * s, 0.96 * s, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (hairStyle === 'curly') {
      ctx.beginPath();
      ctx.ellipse(0, -1.65 * s, rx * 1.18, ry * 0.8, 0, Math.PI * 0.86, Math.PI * 2.14);
      ctx.fill();
      const curls = [-1.85, -1.0, -0.1, 0.85, 1.75];
      for (let i = 0; i < curls.length; i++) {
        ctx.fillStyle = i % 2 === 0 ? hairColor : tintHex(hairColor, 0.16);
        ctx.beginPath();
        ctx.arc(
          curls[i] * s,
          (-2.62 + Math.abs(curls[i]) * 0.34) * s,
          0.98 * s,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    } else if (hairStyle === 'braids') {
      ctx.beginPath();
      ctx.ellipse(0, -1.52 * s, rx * 1.12, ry * 0.74, 0, Math.PI * 0.85, Math.PI * 2.15);
      ctx.fill();
      ctx.strokeStyle = hairColor;
      ctx.lineWidth = 0.74 * s;
      ctx.lineCap = 'round';
      const braidXs = facingBack ? [-1.8, -0.9, 0, 0.9, 1.8] : [-2.25, -1.52, 1.52, 2.25];
      for (let i = 0; i < braidXs.length; i++) {
        const bx = braidXs[i] * s;
        ctx.beginPath();
        ctx.moveTo(bx, -1.1 * s);
        ctx.quadraticCurveTo(bx * 1.18, 0.98 * s, bx * 1.12 - dirSign * 0.38 * s, 2.55 * s);
        ctx.stroke();
      }
    } else if (hairStyle === 'mohawk') {
      ctx.beginPath();
      ctx.moveTo(-0.98 * s, -1.2 * s);
      ctx.quadraticCurveTo(-0.25 * s, -4.55 * s, 0.25 * s, -4.35 * s);
      ctx.quadraticCurveTo(0.85 * s, -2.95 * s, 0.98 * s, -1.2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(20,16,14,0.22)';
      ctx.beginPath();
      ctx.ellipse(0, -1.35 * s, rx * 1.0, ry * 0.56, 0, Math.PI * 0.95, Math.PI * 2.05);
      ctx.fill();
    } else if (hairStyle === 'ponytail') {
      ctx.beginPath();
      ctx.ellipse(0, -1.48 * s, rx * 1.06, ry * 0.7, 0, Math.PI * 0.88, Math.PI * 2.12);
      ctx.fill();
      const tailX = facingBack ? 0 : -dirSign * 2.4 * s;
      ctx.fillStyle = shadeHex(hairColor, 0.82);
      ctx.beginPath();
      ctx.ellipse(tailX, -0.25 * s, 0.88 * s, 1.95 * s, facingBack ? 0 : dirSign * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = clubAccent;
      ctx.beginPath();
      ctx.roundRect(tailX - 0.48 * s, -1.45 * s, 0.96 * s, 0.42 * s, 0.16 * s);
      ctx.fill();
    } else if (hairStyle === 'buzz') {
      ctx.fillStyle = 'rgba(20, 16, 14, 0.68)';
      ctx.beginPath();
      ctx.ellipse(0, -1.25 * s, rx * 0.99, ry * 0.65, 0, Math.PI * 0.94, Math.PI * 2.06);
      ctx.fill();
    } else if (hairStyle === 'parted' || hairStyle === 'headband') {
      // Sculpted voluminous swept crown with organic front lock
      ctx.beginPath();
      ctx.moveTo(-rx * 1.06, -0.55 * s);
      ctx.bezierCurveTo(-rx * 1.18, -ry * 1.18, rx * 0.28, -ry * 1.3, rx * 1.1, -ry * 0.62);
      ctx.quadraticCurveTo(rx * 1.05, -0.45 * s, rx * 0.82, -0.98 * s);
      ctx.quadraticCurveTo(0.2 * s, -1.92 * s, -rx * 0.92, -0.92 * s);
      ctx.closePath();
      ctx.fill();

      if (hairStyle === 'headband') {
        ctx.strokeStyle = clubAccent;
        ctx.lineWidth = 0.68 * s;
        ctx.beginPath();
        ctx.moveTo(-rx * 0.98, -1.28 * s);
        ctx.quadraticCurveTo(0, -1.68 * s, rx * 0.98, -1.28 * s);
        ctx.stroke();
      }
    } else {
      // Modern pro textured crop + skin-fade temples with layered sculpted tufts
      ctx.beginPath();
      ctx.moveTo(-rx * 1.04, -0.82 * s);
      ctx.bezierCurveTo(-rx * 1.1, -ry * 1.18, rx * 1.1, -ry * 1.18, rx * 1.04, -0.82 * s);
      ctx.quadraticCurveTo(rx * 0.54, -1.52 * s, 0, -1.44 * s);
      ctx.quadraticCurveTo(-rx * 0.54, -1.52 * s, -rx * 1.04, -0.82 * s);
      ctx.closePath();
      ctx.fill();

      // Organic textured crown tufts so the hair silhouette isn't a flat dome
      if (detailed) {
        ctx.beginPath();
        ctx.ellipse(-0.85 * s, -ry * 0.94, 0.95 * s, 0.55 * s, -0.25, 0, Math.PI * 2);
        ctx.ellipse(0.35 * s, -ry * 0.98, 1.05 * s, 0.58 * s, 0.15, 0, Math.PI * 2);
        ctx.ellipse(1.25 * s, -ry * 0.84, 0.78 * s, 0.48 * s, 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Floodlight rim sheen & hair strand highlight arcs
    if (detailed) {
      ctx.strokeStyle = 'rgba(255, 252, 240, 0.28)';
      ctx.lineWidth = Math.max(0.48, 0.32 * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-0.22 * s, -1.62 * s, rx * 0.78, Math.PI * 1.08, Math.PI * 1.64);
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Draws a sleek translucent EA Sports FC-style turf ring with directional arrow & stamina arc.
 */
function drawProPlayerTurfRing(
  ctx: CanvasRenderingContext2D,
  s: number,
  facingAngle: number,
  isControlled: boolean,
  isPassTarget: boolean,
  isInjured: boolean,
  stamina: number,
  timeSec: number,
  viewMode: CameraView['mode'],
  camFwdX: number,
  camFwdY: number,
  camRightX: number,
  camRightY: number
): void {
  const isPerspective = viewMode !== 'broadcast';
  const rx = (isControlled ? 11.4 : 8.8) * s;
  const ry = rx * (isPerspective ? 0.38 : 0.44);

  const fx = Math.cos(facingAngle);
  const fy = Math.sin(facingAngle);
  let screenDirX = fx;
  let screenDirY = fy;
  if (isPerspective) {
    screenDirX = fx * camRightX + fy * camRightY;
    screenDirY = -(fx * camFwdX + fy * camFwdY);
  }
  const screenAng = Math.atan2(screenDirY, screenDirX);

  ctx.save();
  ctx.translate(0, 1.3 * s);

  if (isControlled) {
    const pulse = 0.88 + Math.sin(timeSec * 4.8) * 0.12;
    const outerGlowCol = isInjured
      ? 'rgba(244, 63, 94, 0.32)'
      : `rgba(16, 185, 129, ${0.34 * pulse})`;
    const ringCol = isInjured
      ? 'rgba(251, 113, 133, 0.94)'
      : `rgba(74, 222, 128, ${0.94 * pulse})`;

    // Soft multi-layered emerald glow cast onto the surrounding grass blades
    ctx.save();
    ctx.scale(1, ry / Math.max(0.1, rx));
    const turfBloom = ctx.createRadialGradient(0, 0, rx * 0.55, 0, 0, rx * 1.48);
    turfBloom.addColorStop(0, isInjured ? 'rgba(244, 63, 94, 0.06)' : 'rgba(52, 211, 153, 0.08)');
    turfBloom.addColorStop(0.62, outerGlowCol);
    turfBloom.addColorStop(0.84, isInjured ? 'rgba(244, 63, 94, 0.14)' : 'rgba(16, 185, 129, 0.14)');
    turfBloom.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = turfBloom;
    ctx.beginPath();
    ctx.arc(0, 0, rx * 1.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Soft outer luminous glow stroke under the main ring
    ctx.strokeStyle = isInjured ? 'rgba(244, 63, 94, 0.36)' : 'rgba(52, 211, 153, 0.42)';
    ctx.lineWidth = Math.max(4.2, 4.0 * s);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp luminous emerald active-player ring
    ctx.strokeStyle = ringCol;
    ctx.lineWidth = Math.max(1.75, 1.65 * s);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Delicate specular inner highlight ring
    ctx.strokeStyle = isInjured ? 'rgba(255, 228, 230, 0.55)' : 'rgba(209, 250, 229, 0.65)';
    ctx.lineWidth = Math.max(0.85, 0.72 * s);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.76, ry * 0.76, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (!isInjured && stamina < 96) {
      const stamFrac = Math.max(0.05, Math.min(1, stamina / 100));
      ctx.strokeStyle = stamina < 28 ? '#fb7185' : stamina < 55 ? '#fbbf24' : '#bbf7d0';
      ctx.lineWidth = Math.max(1.8, 1.45 * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(
        0,
        0,
        rx * 1.1,
        ry * 1.1,
        0,
        -Math.PI * 0.5,
        -Math.PI * 0.5 + Math.PI * 2 * stamFrac
      );
      ctx.stroke();
    }

    const ax = Math.cos(screenAng) * (rx * 1.1);
    const ay = Math.sin(screenAng) * (ry * 1.1);
    const tipX = Math.cos(screenAng) * (rx * 1.6);
    const tipY = Math.sin(screenAng) * (ry * 1.6);
    const perpX = -Math.sin(screenAng) * (2.7 * s);
    const perpY = Math.cos(screenAng) * (2.7 * s * (ry / rx));

    // Luminous directional facing chevron
    ctx.fillStyle = isInjured ? '#fda4af' : '#86efac';
    ctx.strokeStyle = 'rgba(2, 44, 34, 0.75)';
    ctx.lineWidth = Math.max(0.75, 0.55 * s);
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(ax + perpX, ay + perpY);
    ctx.lineTo(ax * 0.94, ay * 0.94);
    ctx.lineTo(ax - perpX, ay - perpY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (isPassTarget) {
    const dashPulse = 0.76 + Math.sin(timeSec * 8) * 0.22;
    ctx.strokeStyle = `rgba(250, 204, 21, ${0.28 * dashPulse})`;
    ctx.lineWidth = Math.max(4.0, 3.6 * s);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(254, 240, 138, ${dashPulse})`;
    ctx.lineWidth = Math.max(1.5, 1.35 * s);
    ctx.setLineDash([4.5 * s, 3 * s]);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

/**
 * Draws a modern EA Sports FC-grade organically sculpted footballer or goalkeeper.
 */
export function drawProFootballPlayer(
  ctx: CanvasRenderingContext2D,
  actor: PitchActor,
  club: Club,
  isControlled: boolean,
  isPassTarget: boolean,
  shootCharge: number,
  timeSec: number,
  weather: MatchRuntimeState['weather'],
  view: CameraView,
  isCelebrating = false,
  isCallingForPass = false,
  compactPerf = false
): void {
  const pos = projectPoint(actor.x, actor.y, 0, view);
  const realHeight = actor.player.heightCm ?? 180;
  const heightScale = 0.93 + ((realHeight - 168) / 32) * 0.18;
  const realBuild = actor.player.bodyBuild;
  const buildScale =
    realBuild === 'broad'
      ? 1.08
      : realBuild === 'muscular'
      ? 1.04
      : realBuild === 'lean'
      ? 0.92
      : realBuild === 'athletic'
      ? 0.99
      : actor.isGk || actor.player.pos === 'DEF'
      ? 1.05
      : actor.player.pos === 'DEL'
      ? 0.97
      : 1.0;

  const s = (view.scaleXBase / 9.2) * pos.scale * heightScale;
  // Lowered thresholds so broadcast-camera players show full sculpted curves, folds & micro-details
  const detailed = !compactPerf && s >= 0.4;
  const ultraDetail = !compactPerf && s >= 0.78;

  const isSliding = actor.slideTimer > 0;
  const isDiving = actor.diveTimer > 0;
  const speed = Math.hypot(actor.vx, actor.vy);
  const idleBreath =
    speed < 0.6 ? Math.sin(timeSec * 3.0 + actor.slotIndex * 0.9) * 0.36 * s : 0;
  const isExerting = speed > 8.6 || shootCharge > 0.32 || actor.kickTimer > 0.08;

  // Continuous 3/4 view angle relative to active camera
  const isPerspectiveCam = view.mode !== 'broadcast';
  let camFwdX = 0;
  let camFwdY = -1;
  let camRightX = 1;
  let camRightY = 0;
  let camRightDot = Math.cos(actor.facing);
  let camAwayDot = -Math.sin(actor.facing);

  if (isPerspectiveCam) {
    camFwdX = view.fwdX;
    camFwdY = view.fwdY;
    camRightX = view.rightX;
    camRightY = view.rightY;
    const faceX = Math.cos(actor.facing);
    const faceY = Math.sin(actor.facing);
    camRightDot = faceX * camRightX + faceY * camRightY;
    camAwayDot = faceX * camFwdX + faceY * camFwdY;
  }

  const facingBack = isPerspectiveCam ? camAwayDot > 0.14 : camAwayDot > 0.58;
  const dirSign =
    Math.abs(camRightDot) < 0.14 ? (actor.team === 'home' ? 1 : -1) : camRightDot >= 0 ? 1 : -1;

  // Screen-aligned goalkeeper dive direction
  let screenDiveTilt = 0;
  if (isDiving && actor.diveDir !== 0) {
    if (isPerspectiveCam) {
      const diveRight = actor.diveDir * camRightY;
      screenDiveTilt = diveRight >= 0 ? 1 : -1;
    } else {
      screenDiveTilt = actor.diveDir;
    }
  }

  if (!actor.anim) {
    actor.anim = createActorAnimState(actor.slotIndex);
  }
  const pose = solvePlayerPose(
    actor,
    dirSign,
    screenDiveTilt,
    timeSec,
    isCelebrating,
    isCallingForPass,
    isControlled ? shootCharge : 0
  );

  // Safe identity traits & kit palette (unsigned >>> prevents negative indices)
  const seed = hashPlayerSeed(actor.player.id, actor.player.number) >>> 0;
  const skinColor = actor.player.skinColor || SKIN_TONES[seed % SKIN_TONES.length] || SKIN_TONES[0];
  const hairColor =
    actor.player.hairColor || HAIR_TONES[(seed >>> 3) % HAIR_TONES.length] || HAIR_TONES[0];
  const hairStyle = (actor.player.hairStyle ||
    FALLBACK_HAIRSTYLES[(seed >>> 6) % FALLBACK_HAIRSTYLES.length] ||
    'fade') as HairStyleKey;
  const beardStyle = actor.player.beardStyle;
  const bootPalette =
    BOOT_PALETTES[(seed >>> 9) % BOOT_PALETTES.length] ?? BOOT_PALETTES[0];
  const hasLongSleeves = actor.player.longSleeves ?? (actor.isGk ? true : seed % 7 === 0);
  const hasBaseLayer = !hasLongSleeves && !actor.isGk && seed % 4 === 1;
  const hasLowSocks = actor.player.lowSocks ?? false;
  const hasWristTape = actor.player.wristTape ?? seed % 5 === 0;
  const hasKneeTape = detailed && seed % 6 === 2;
  const isCaptain = actor.slotIndex === 4 || actor.slotIndex === 8;
  const kitWear = Math.min(
    1,
    Math.max(0, (76 - actor.stamina) / 48) + (isSliding ? 0.55 : 0) + (actor.injured ? 0.45 : 0)
  );

  const shirtPrimary = actor.isGk
    ? club.gkColor || (actor.team === 'home' ? '#10b981' : '#f97316')
    : club.primaryColor;
  const shirtSecondary = actor.isGk ? shadeHex(shirtPrimary, 0.62) : club.secondaryColor;
  const shirtAccent = actor.isGk ? '#f8fafc' : club.accentColor;
  const shortsColor = actor.isGk
    ? '#0f172a'
    : club.shortsColor ||
      (colorLuminance(shirtPrimary) > 195 ? '#0f172a' : shadeHex(shirtPrimary, 0.55));
  const socksColor = actor.isGk ? '#0f172a' : club.socksColor || shirtPrimary;
  const gloveColor = actor.team === 'home' ? '#f8fafc' : '#fde047';
  const gloveAccent = actor.team === 'home' ? '#059669' : '#0f172a';

  const shirtLum = colorLuminance(shirtPrimary);
  const numberFill = shirtLum > 168 ? '#0f172a' : '#ffffff';
  const numberOutline = shirtLum > 168 ? 'rgba(255, 255, 255, 0.82)' : 'rgba(2, 6, 23, 0.88)';

  ctx.save();
  ctx.translate(pos.sx, pos.sy);

  // 1. SLEEK EA FC TURF INDICATOR RING
  if (isControlled || isPassTarget) {
    drawProPlayerTurfRing(
      ctx,
      s,
      actor.facing,
      isControlled,
      isPassTarget,
      actor.injured,
      actor.stamina,
      timeSec,
      view.mode,
      camFwdX,
      camFwdY,
      camRightX,
      camRightY
    );
  }

  // 2. SOFT FEATHERED MULTI-FLOODLIGHT CAST SHADOW + GROUNDED FOOT AMBIENT OCCLUSION
  const airLift = Math.max(0, pose.rootLift);
  const shadowFade = Math.max(0.24, 1 - airLift * 0.055);
  const shadowAngle = weather === 'atardecer' ? 0.24 : 0.14;
  const shadowLen =
    (weather === 'atardecer' ? 22.5 : weather === 'noche' ? 17.5 : 19.0) *
    s *
    (isSliding || isDiving ? 1.44 : 1.0);
  const shadowOffX = (weather === 'atardecer' ? 8.5 : 5.2) * s + airLift * 0.45 * s;
  const shadowOffY = 2.0 * s + airLift * 0.14 * s;
  const shadowRy = 4.6 * s * shadowFade;

  // Primary soft radial cast shadow (feathered penumbra so shadows blend organically into turf)
  if (shadowLen > 1.5) {
    ctx.save();
    ctx.translate(shadowOffX, shadowOffY);
    ctx.rotate(shadowAngle);
    ctx.scale(1, shadowRy / Math.max(0.1, shadowLen));
    const primGrad = ctx.createRadialGradient(0, 0, shadowLen * 0.1, 0, 0, shadowLen);
    const primA = (weather === 'noche' ? 0.34 : 0.36) * shadowFade;
    primGrad.addColorStop(0, `rgba(2, 12, 4, ${primA})`);
    primGrad.addColorStop(0.55, `rgba(3, 14, 5, ${primA * 0.56})`);
    primGrad.addColorStop(1, 'rgba(3, 14, 5, 0)');
    ctx.fillStyle = primGrad;
    ctx.beginPath();
    ctx.arc(0, 0, shadowLen, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Secondary cross-floodlight night shadow penumbra
  if (weather === 'noche' && !compactPerf && shadowLen > 2.2) {
    const secLen = 14.5 * s;
    const secRy = 3.8 * s * shadowFade;
    ctx.save();
    ctx.translate(-4.8 * s, 1.85 * s);
    ctx.rotate(-0.14);
    ctx.scale(1, secRy / Math.max(0.1, secLen));
    const secGrad = ctx.createRadialGradient(0, 0, secLen * 0.1, 0, 0, secLen);
    const secA = 0.22 * shadowFade;
    secGrad.addColorStop(0, `rgba(2, 12, 4, ${secA})`);
    secGrad.addColorStop(0.58, `rgba(3, 14, 5, ${secA * 0.5})`);
    secGrad.addColorStop(1, 'rgba(3, 14, 5, 0)');
    ctx.fillStyle = secGrad;
    ctx.beginPath();
    ctx.arc(0, 0, secLen, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Grounded contact ambient occlusion pool right beneath the player's stance
  const aoRx = 7.6 * s * shadowFade;
  const aoRy = 2.75 * s * shadowFade;
  if (aoRx > 1.2) {
    ctx.save();
    ctx.translate(0.35 * s, 1.15 * s);
    ctx.scale(1, aoRy / Math.max(0.1, aoRx));
    const aoGrad = ctx.createRadialGradient(0, 0, aoRx * 0.08, 0, 0, aoRx);
    aoGrad.addColorStop(0, `rgba(1, 8, 3, ${0.62 * shadowFade})`);
    aoGrad.addColorStop(0.55, `rgba(2, 11, 4, ${0.34 * shadowFade})`);
    aoGrad.addColorStop(1, 'rgba(2, 11, 4, 0)');
    ctx.fillStyle = aoGrad;
    ctx.beginPath();
    ctx.arc(0, 0, aoRx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if ((isDiving || isSliding) && !compactPerf) {
    ctx.strokeStyle = 'rgba(220, 252, 231, 0.34)';
    ctx.lineWidth = Math.max(1.2, 1.1 * s);
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const ly = (-2 - i * 3.8) * s;
      ctx.beginPath();
      ctx.moveTo(-dirSign * (5 + i * 2) * s, ly);
      ctx.lineTo(-dirSign * (13 + i * 3) * s, ly + 0.8 * s);
      ctx.stroke();
    }
  }

  // 3. APPLY SKELETAL ROOT LIFT & BODY TILT
  const rootLiftPx = pose.rootLift * s;
  const crouchPx = pose.crouchDrop * s;
  ctx.save();
  ctx.translate(0, -rootLiftPx);
  ctx.rotate(pose.bodyTilt);

  // ── ORGANIC ATHLETIC 1:7.7 BODY LANDMARKS (tapered waist, curved shoulders, natural hip socket) ──
  const wScale = buildScale;
  const sideProfileSquash = 0.85 + Math.abs(camAwayDot) * 0.15;
  const twistShift = (pose.torsoTwist * 1.65 + (facingBack ? -camRightDot : camRightDot) * 0.72) * s;

  const hipY = -17.2 * s + crouchPx * 0.62;
  const waistY = -20.8 * s + crouchPx * 0.72;
  const chestY = -26.8 * s + crouchPx * 0.8 + idleBreath * 0.45;
  const shoulderY = -31.8 * s + crouchPx * 0.85 + idleBreath * 0.65;
  const neckTopY = -34.2 * s + crouchPx * 0.86 + idleBreath * 0.72;
  const headCenterY = -37.2 * s + crouchPx * 0.88 + idleBreath * 0.8;

  const hipHalfW = 2.35 * s * wScale * pose.hipSpread * sideProfileSquash;
  // Slimmed athletic V-taper waist (eliminates boxy rectangular midsection!)
  const waistHalfW = 3.74 * s * wScale * sideProfileSquash;
  const chestHalfW = (actor.isGk ? 5.65 : 5.25) * s * wScale * sideProfileSquash;
  const shoulderHalfW = (actor.isGk ? 6.15 : 5.75) * s * wScale * sideProfileSquash;

  const backHipX = -dirSign * hipHalfW;
  const frontHipX = dirSign * hipHalfW;
  const backShX = -dirSign * shoulderHalfW + twistShift * 0.45;
  const frontShX = dirSign * shoulderHalfW + twistShift * 0.45;

  // Precompute leg joint landmarks so draped tubular shorts follow each thigh dynamically!
  const getLegJoints = (hipX: number, legPose: SolvedLegOffsets) => {
    const kx = hipX + legPose.kneeOffX * s * 0.96;
    const ky = hipY + 7.8 * s - crouchPx * 0.25 + legPose.kneeOffY * s * 0.92;
    const ax = hipX + legPose.footOffX * s * 1.02;
    const ay = -1.45 * s + legPose.footOffY * s * 0.95;
    return { kx, ky, ax, ay };
  };

  const backJoints = getLegJoints(backHipX, pose.backLeg);
  const frontJoints = getLegJoints(frontHipX, pose.frontLeg);

  // Sculpted anatomical leg (quadriceps + patella knee + gastrocnemius calf -> Achilles + ribbed sock + cleat)
  const drawAthleteLeg = (
    hipX: number,
    joints: { kx: number; ky: number; ax: number; ay: number },
    legPose: SolvedLegOffsets,
    isBackLeg: boolean
  ) => {
    const { kx, ky, ax, ay } = joints;

    // 1. Muscular Sculpted Thigh (strong curved quadriceps front + hamstring curve)
    drawAnatomicalLimb(
      ctx,
      hipX,
      hipY + 0.8 * s,
      3.55 * s * wScale,
      kx,
      ky,
      2.38 * s * wScale,
      skinColor,
      {
        isBack: isBackLeg,
        isSkin: true,
        bulgePos: 0.44,
        bulgeLeft: 0.72 * s * wScale,
        bulgeRight: 0.44 * s * wScale,
        taperPinch: 0.16 * s,
        topAo: 4.2 * s,
        capEnd: true,
        specularRidge: detailed,
      }
    );

    // Anatomical Knee Joint (rounded patella specular + subtle vastus medialis + popliteal shadow)
    if (detailed) {
      // Soft popliteal hollow behind knee
      ctx.fillStyle = 'rgba(18, 10, 6, 0.22)';
      ctx.beginPath();
      ctx.ellipse(kx - dirSign * 0.42 * s, ky + 0.15 * s, 0.75 * s, 0.82 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sculpted rounded kneecap highlight
      ctx.fillStyle = isBackLeg ? shadeHex(skinColor, 0.78) : tintHex(skinColor, 0.18);
      ctx.beginPath();
      ctx.ellipse(kx + dirSign * 0.28 * s, ky - 0.18 * s, 0.88 * s, 0.96 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // Athletic kinesiology patella support tape (authentic modern pro detail)
      if (hasKneeTape && !isBackLeg) {
        ctx.strokeStyle = seed % 2 === 0 ? 'rgba(15, 23, 42, 0.82)' : 'rgba(241, 245, 249, 0.85)';
        ctx.lineWidth = Math.max(0.75, 0.62 * s);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(kx - 0.72 * s, ky + 0.55 * s);
        ctx.quadraticCurveTo(kx + dirSign * 0.15 * s, ky + 1.02 * s, kx + 0.88 * s, ky + 0.48 * s);
        ctx.stroke();
      }

      // Dynamic match-wear turf & soil smudge on knees after slides/exertion
      if (kitWear > 0.16) {
        ctx.fillStyle = `rgba(42, 74, 24, ${Math.min(0.42, kitWear * 0.36)})`;
        ctx.beginPath();
        ctx.ellipse(kx + dirSign * 0.18 * s, ky + 0.1 * s, 1.05 * s, 0.85 * s, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Exposed Bare Upper Calf (smooth taper below knee)
    const sockTopRatio = hasLowSocks ? 0.44 : 0.2;
    const stX = kx + (ax - kx) * sockTopRatio;
    const stY = ky + (ay - ky) * sockTopRatio;

    drawAnatomicalLimb(
      ctx,
      kx,
      ky,
      2.34 * s * wScale,
      stX,
      stY,
      2.28 * s * wScale,
      skinColor,
      {
        isBack: isBackLeg,
        isSkin: true,
        bulgePos: 0.56,
        bulgeLeft: 0.24 * s,
        bulgeRight: 0.46 * s,
        bottomAo: 0.8 * s,
      }
    );

    // 3. Sculpted Ribbed Football Sock (pronounced gastrocnemius calf belly tapering to slender Achilles!)
    drawAnatomicalLimb(
      ctx,
      stX,
      stY,
      2.38 * s * wScale,
      ax,
      ay,
      1.38 * s * wScale,
      socksColor,
      {
        isBack: isBackLeg,
        bulgePos: 0.28,
        bulgeLeft: 0.36 * s * wScale,
        bulgeRight: 0.74 * s * wScale,
        taperPinch: 0.36 * s * wScale,
        capStart: true,
        specularRidge: detailed,
      }
    );

    // Curved elliptical foldover sock top trim bands wrapping naturally around calf volume
    drawCurvedLimbBand(
      ctx,
      kx,
      ky,
      ax,
      ay,
      sockTopRatio,
      Math.min(0.92, sockTopRatio + 0.15),
      2.56 * s * wScale,
      shirtSecondary,
      isBackLeg
    );
    if (detailed) {
      drawCurvedLimbBand(
        ctx,
        kx,
        ky,
        ax,
        ay,
        sockTopRatio + 0.02,
        Math.min(0.92, sockTopRatio + 0.085),
        2.58 * s * wScale,
        shirtAccent,
        isBackLeg
      );

      // Subtle contoured shin-guard ridge highlight along front shin
      const sgStart = sockTopRatio + 0.18;
      const sgEnd = 0.74;
      const sdx = ax - kx;
      const sdy = ay - ky;
      const slen = Math.hypot(sdx, sdy) || 1;
      const snx = (-sdy / slen) * dirSign;
      const sny = (sdx / slen) * dirSign;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = Math.max(0.5, 0.42 * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(kx + sdx * sgStart + snx * 0.52 * s, ky + sdy * sgStart + sny * 0.52 * s);
      ctx.lineTo(kx + sdx * sgEnd + snx * 0.32 * s, ky + sdy * sgEnd + sny * 0.32 * s);
      ctx.stroke();
    }

    // Curved white athletic ankle tape
    if (hasLowSocks || (detailed && seed % 4 === 0)) {
      drawCurvedLimbBand(
        ctx,
        kx,
        ky,
        ax,
        ay,
        0.79,
        0.95,
        1.64 * s * wScale,
        '#f1f5f9',
        isBackLeg
      );
    }

    // 4. Sculpted Pro Football Cleat
    drawProFootballBoot(
      ctx,
      ax,
      ay + 0.65 * s,
      s,
      dirSign,
      legPose.bootPitch,
      facingBack,
      isBackLeg,
      bootPalette,
      detailed
    );
  };

  // Sculpted athletic arm with seamless rounded deltoid shoulder cap, curved sleeve rim,
  // muscular bicep/tricep, rounded elbow, tapered forearm & articulated hand/glove
  const drawAthleteArm = (
    shX: number,
    armPose: { elbOffX: number; elbOffY: number; handOffX: number; handOffY: number },
    isBackArm: boolean,
    isLeftArmSide: boolean
  ) => {
    const shAnchorY = shoulderY + 1.05 * s;
    const elbX = shX + armPose.elbOffX * s * 0.94;
    const elbY = shoulderY + 4.4 * s + armPose.elbOffY * s * 0.78;
    const handX = shX + armPose.handOffX * s * 0.96;
    const handY = shoulderY + 7.2 * s + armPose.handOffY * s * 0.84;

    if (hasLongSleeves) {
      // Seamless rounded deltoid shoulder dome
      const deltoidGrad = ctx.createRadialGradient(
        shX - 0.5 * s,
        shAnchorY - 0.6 * s,
        0.2 * s,
        shX,
        shAnchorY,
        2.15 * s * wScale
      );
      deltoidGrad.addColorStop(0, isBackArm ? shadeHex(shirtPrimary, 0.88) : tintHex(shirtPrimary, 0.24));
      deltoidGrad.addColorStop(0.55, isBackArm ? shadeHex(shirtPrimary, 0.72) : shirtPrimary);
      deltoidGrad.addColorStop(1, shadeHex(shirtPrimary, 0.54));
      ctx.fillStyle = deltoidGrad;
      ctx.beginPath();
      ctx.arc(shX, shAnchorY, 1.72 * s * wScale, 0, Math.PI * 2);
      ctx.fill();

      drawAnatomicalLimb(
        ctx,
        shX,
        shAnchorY,
        2.95 * s * wScale,
        elbX,
        elbY,
        2.18 * s * wScale,
        shirtPrimary,
        {
          isBack: isBackArm,
          capStart: true,
          capEnd: true,
          bulgePos: 0.45,
          bulgeLeft: 0.35 * s,
          bulgeRight: 0.22 * s,
        }
      );
      drawAnatomicalLimb(
        ctx,
        elbX,
        elbY,
        2.15 * s * wScale,
        handX,
        handY,
        1.52 * s * wScale,
        shirtPrimary,
        {
          isBack: isBackArm,
          capEnd: true,
          bulgePos: 0.34,
          bulgeLeft: 0.25 * s,
          taperPinch: 0.14 * s,
        }
      );

      // Contrast sleeve cuff ring
      drawCurvedLimbBand(
        ctx,
        elbX,
        elbY,
        handX,
        handY,
        0.84,
        0.98,
        1.64 * s * wScale,
        shirtSecondary,
        isBackArm
      );

      // Goalkeeper padded elbow guard detail
      if (actor.isGk && detailed) {
        ctx.fillStyle = shadeHex(shirtSecondary, 0.72);
        ctx.beginPath();
        ctx.ellipse(elbX, elbY, 1.12 * s, 0.92 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Captain's Armband on long-sleeve captains
      if (isCaptain && isLeftArmSide && !actor.isGk) {
        drawCurvedLimbBand(
          ctx,
          shX,
          shAnchorY,
          elbX,
          elbY,
          0.48,
          0.66,
          2.65 * s * wScale,
          '#facc15',
          isBackArm
        );
        if (detailed) {
          drawCurvedLimbBand(
            ctx,
            shX,
            shAnchorY,
            elbX,
            elbY,
            0.54,
            0.6,
            2.68 * s * wScale,
            '#0f172a',
            isBackArm
          );
        }
      }
    } else {
      const slvEndX = shX + (elbX - shX) * 0.66;
      const slvEndY = shAnchorY + (elbY - shAnchorY) * 0.66;
      const armBaseColor = hasBaseLayer
        ? shirtLum > 175
          ? '#e2e8f0'
          : shadeHex(shirtPrimary, 0.82)
        : skinColor;

      // Muscular bare bicep/tricep (or compression thermal base-layer under-sleeve)
      drawAnatomicalLimb(
        ctx,
        slvEndX,
        slvEndY,
        2.12 * s * wScale,
        elbX,
        elbY,
        1.82 * s * wScale,
        armBaseColor,
        {
          isBack: isBackArm,
          isSkin: !hasBaseLayer,
          bulgePos: 0.45,
          bulgeLeft: 0.34 * s,
          bulgeRight: 0.2 * s,
          topAo: 2.1 * s,
          capEnd: true,
          specularRidge: detailed,
        }
      );

      // Rounded anatomical elbow joint
      if (detailed) {
        ctx.fillStyle = isBackArm ? shadeHex(armBaseColor, 0.72) : tintHex(armBaseColor, 0.1);
        ctx.beginPath();
        ctx.arc(elbX, elbY, 0.82 * s * wScale, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sculpted brachioradialis tapered forearm (skin or sleek compression under-sleeve)
      drawAnatomicalLimb(
        ctx,
        elbX,
        elbY,
        1.85 * s * wScale,
        handX,
        handY,
        1.22 * s * wScale,
        armBaseColor,
        {
          isBack: isBackArm,
          isSkin: !hasBaseLayer,
          bulgePos: 0.32,
          bulgeLeft: 0.34 * s,
          bulgeRight: 0.24 * s,
          taperPinch: 0.16 * s,
          specularRidge: detailed,
        }
      );

      // Matte elastic wrist hem on compression base-layer under-sleeve
      if (hasBaseLayer && detailed) {
        drawCurvedLimbBand(
          ctx,
          elbX,
          elbY,
          handX,
          handY,
          0.84,
          0.95,
          1.34 * s * wScale,
          shadeHex(armBaseColor, 0.68),
          isBackArm
        );
      }

      // Dark curved shadow opening inside short sleeve cuff (huge 3D depth cue!)
      const slvAng = Math.atan2(slvEndY - shAnchorY, slvEndX - shX);
      ctx.fillStyle = 'rgba(6, 10, 18, 0.55)';
      ctx.beginPath();
      ctx.ellipse(
        slvEndX,
        slvEndY,
        0.52 * s * wScale,
        1.25 * s * wScale,
        slvAng,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Seamless rounded deltoid shoulder dome (eliminates boxy corner between chest & sleeve!)
      const deltoidGrad = ctx.createRadialGradient(
        shX - 0.55 * s,
        shAnchorY - 0.65 * s,
        0.2 * s,
        shX,
        shAnchorY,
        2.25 * s * wScale
      );
      deltoidGrad.addColorStop(0, isBackArm ? shadeHex(shirtPrimary, 0.88) : tintHex(shirtPrimary, 0.26));
      deltoidGrad.addColorStop(0.55, isBackArm ? shadeHex(shirtPrimary, 0.72) : shirtPrimary);
      deltoidGrad.addColorStop(1, shadeHex(shirtPrimary, 0.55));
      ctx.fillStyle = deltoidGrad;
      ctx.beginPath();
      ctx.arc(shX, shAnchorY, 1.85 * s * wScale, 0, Math.PI * 2);
      ctx.fill();

      // Draped short jersey sleeve with subtle deltoid curve
      drawAnatomicalLimb(
        ctx,
        shX,
        shAnchorY,
        3.15 * s * wScale,
        slvEndX,
        slvEndY,
        2.5 * s * wScale,
        shirtPrimary,
        {
          isBack: isBackArm,
          capStart: true,
          bulgePos: 0.42,
          bulgeLeft: 0.28 * s,
          bulgeRight: 0.22 * s,
        }
      );

      // Curved sleeve cuff trim band
      drawCurvedLimbBand(
        ctx,
        shX,
        shAnchorY,
        slvEndX,
        slvEndY,
        0.8,
        0.99,
        2.56 * s * wScale,
        shirtSecondary,
        isBackArm
      );

      // Captain's Armband wrapping around left bicep with crisp center stripe & "C" accent
      if (isCaptain && isLeftArmSide && !actor.isGk) {
        drawCurvedLimbBand(
          ctx,
          shX,
          shAnchorY,
          elbX,
          elbY,
          0.56,
          0.74,
          2.68 * s * wScale,
          '#facc15',
          isBackArm
        );
        if (detailed) {
          drawCurvedLimbBand(
            ctx,
            shX,
            shAnchorY,
            elbX,
            elbY,
            0.62,
            0.68,
            2.72 * s * wScale,
            '#0f172a',
            isBackArm
          );
        }
      }
    }

    drawHandOrGlove(
      ctx,
      handX,
      handY,
      elbX,
      elbY,
      s,
      actor.isGk,
      skinColor,
      gloveColor,
      gloveAccent,
      isBackArm,
      hasWristTape,
      detailed
    );
  };

  // 4. BACK ARM & BOTH SCULPTED LEGS
  drawAthleteArm(backShX, pose.backArm, true, dirSign > 0);
  drawAthleteLeg(backHipX, backJoints, pose.backLeg, true);
  drawAthleteLeg(frontHipX, frontJoints, pose.frontLeg, false);

  // 5. DYNAMIC DRAPED TWO-LEG FOOTBALL SHORTS (replaces static boxy trapezoid!)
  ctx.save();
  // Back short-leg tracking back thigh
  drawDrapedShortLeg(
    ctx,
    backHipX,
    hipY - 0.6 * s,
    backJoints.kx,
    backJoints.ky,
    4.65 * s * wScale,
    4.95 * s * wScale,
    s,
    shortsColor,
    shirtAccent,
    true,
    backHipX > 0,
    detailed
  );

  // Curved anatomical pelvis / waistband wrap bridging waist & hips smoothly
  const pelvisW = waistHalfW * 1.07;
  ctx.beginPath();
  ctx.moveTo(-pelvisW, waistY + 0.2 * s);
  ctx.quadraticCurveTo(0, waistY - 0.35 * s, pelvisW, waistY + 0.2 * s);
  ctx.bezierCurveTo(pelvisW * 1.12, hipY - 1.1 * s, pelvisW * 1.06, hipY + 1.3 * s, 0, hipY + 1.85 * s);
  ctx.bezierCurveTo(-pelvisW * 1.06, hipY + 1.3 * s, -pelvisW * 1.12, hipY - 1.1 * s, -pelvisW, waistY + 0.2 * s);
  ctx.closePath();

  const pelvisGrad = ctx.createLinearGradient(-pelvisW, waistY, pelvisW, hipY + 1.5 * s);
  pelvisGrad.addColorStop(0, tintHex(shortsColor, 0.18));
  pelvisGrad.addColorStop(0.42, shortsColor);
  pelvisGrad.addColorStop(1, shadeHex(shortsColor, 0.58));
  ctx.fillStyle = pelvisGrad;
  ctx.fill();

  // Soft elastic waistband gather shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, waistY + 0.55 * s, pelvisW * 0.98, 0.65 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Front short-leg tracking front thigh (drawn cleanly on top of pelvis for authentic overlap!)
  drawDrapedShortLeg(
    ctx,
    frontHipX,
    hipY - 0.6 * s,
    frontJoints.kx,
    frontJoints.ky,
    4.75 * s * wScale,
    5.05 * s * wScale,
    s,
    shortsColor,
    shirtAccent,
    false,
    frontHipX > 0,
    detailed,
    !actor.isGk ? String(actor.player.number) : undefined
  );

  // Subtle center inseam / hip contour crease
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.lineWidth = Math.max(0.55, 0.42 * s);
  ctx.beginPath();
  ctx.moveTo(0, waistY + 1.8 * s);
  ctx.quadraticCurveTo(dirSign * 0.25 * s, hipY + 0.5 * s, 0, hipY + 1.75 * s);
  ctx.stroke();

  // Dynamic match-wear grass & mud smudges along outer hip of shorts
  if (detailed && kitWear > 0.2) {
    ctx.fillStyle = `rgba(44, 78, 22, ${Math.min(0.36, kitWear * 0.3)})`;
    ctx.beginPath();
    ctx.ellipse(
      frontHipX * 1.15,
      hipY + 1.1 * s,
      1.7 * s,
      1.15 * s,
      dirSign * 0.35,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.fillStyle = `rgba(68, 44, 24, ${Math.min(0.28, kitWear * 0.24)})`;
    ctx.beginPath();
    ctx.ellipse(
      frontHipX * 0.9,
      hipY + 1.55 * s,
      1.1 * s,
      0.72 * s,
      -dirSign * 0.25,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.restore();

  // 6. ORGANIC SCULPTED ATHLETIC JERSEY TORSO (sloped trapezius, rounded deltoids, V-taper waist, draped hem)
  ctx.save();
  const shW = shoulderHalfW;
  const chW = chestHalfW;
  const wW = waistHalfW;

  const traceJerseySilhouette = () => {
    ctx.beginPath();
    // Sloped organic trapezius neck opening -> smoothly curved shoulder slope into deltoids
    ctx.moveTo(-2.0 * s + twistShift * 0.22, shoulderY - 0.85 * s);
    ctx.quadraticCurveTo(
      twistShift * 0.22,
      shoulderY + (facingBack ? 0.25 : 1.15) * s,
      2.0 * s + twistShift * 0.22,
      shoulderY - 0.85 * s
    );
    ctx.bezierCurveTo(
      shW * 0.56 + twistShift * 0.34,
      shoulderY - 0.65 * s,
      shW * 0.96 + twistShift * 0.44,
      shoulderY + 0.25 * s,
      shW * 0.98 + twistShift * 0.45,
      shoulderY + 2.15 * s
    );
    // Athletic curved ribcage / latissimus V-taper into sculpted waist
    ctx.bezierCurveTo(
      chW * 0.98 + twistShift * 0.32,
      chestY + 0.8 * s,
      wW * 1.06,
      waistY - 2.3 * s,
      wW * 1.04,
      waistY + 0.85 * s
    );
    // Naturally undulating draped jersey bottom hem (curved organic fold wave, never a flat bar!)
    ctx.bezierCurveTo(
      wW * 0.48,
      waistY + 1.62 * s,
      -wW * 0.48,
      waistY + 1.38 * s,
      -wW * 1.04,
      waistY + 0.85 * s
    );
    ctx.bezierCurveTo(
      -wW * 1.06,
      waistY - 2.3 * s,
      -chW * 0.98 + twistShift * 0.32,
      chestY + 0.8 * s,
      -shW * 0.98 + twistShift * 0.45,
      shoulderY + 2.15 * s
    );
    ctx.bezierCurveTo(
      -shW * 0.96 + twistShift * 0.44,
      shoulderY + 0.25 * s,
      -shW * 0.56 + twistShift * 0.34,
      shoulderY - 0.65 * s,
      -2.0 * s + twistShift * 0.22,
      shoulderY - 0.85 * s
    );
    ctx.closePath();
  };

  traceJerseySilhouette();
  ctx.fillStyle = shirtPrimary;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // Authentic Kit Patterns
  if (actor.isGk) {
    ctx.fillStyle = shirtSecondary;
    ctx.beginPath();
    ctx.moveTo(-shW, shoulderY + 2.2 * s);
    ctx.lineTo(0, chestY + 2.2 * s);
    ctx.lineTo(shW, shoulderY + 2.2 * s);
    ctx.lineTo(shW, shoulderY + 5.8 * s);
    ctx.lineTo(0, chestY + 5.8 * s);
    ctx.lineTo(-shW, shoulderY + 5.8 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(-shW, waistY - 2.4 * s, shW * 2, 1.2 * s);
  } else if (club.kitPattern === 'stripes') {
    ctx.fillStyle = shirtSecondary;
    const stripeW = 1.9 * s;
    for (let sx = -shW - stripeW; sx <= shW + stripeW; sx += stripeW * 2) {
      ctx.fillRect(sx + twistShift * 0.3, shoulderY - 2 * s, stripeW, 16 * s);
    }
  } else if (club.kitPattern === 'hoops') {
    ctx.fillStyle = shirtSecondary;
    const hoopH = 2.35 * s;
    for (let hy = shoulderY + 1.2 * s; hy < waistY + 2 * s; hy += hoopH * 2) {
      ctx.fillRect(-shW * 1.2, hy, shW * 2.4, hoopH);
    }
  } else if (club.kitPattern === 'halves') {
    ctx.fillStyle = shirtSecondary;
    ctx.fillRect(twistShift * 0.25, shoulderY - 2 * s, shW * 1.3, 16 * s);
  } else if (club.kitPattern === 'sash') {
    ctx.fillStyle = shirtSecondary;
    ctx.beginPath();
    ctx.moveTo(-shW * 1.1, shoulderY - 1 * s);
    ctx.lineTo(-shW * 0.25, shoulderY - 1 * s);
    ctx.lineTo(wW * 1.15, waistY + 2 * s);
    ctx.lineTo(wW * 0.2, waistY + 2 * s);
    ctx.closePath();
    ctx.fill();
  } else if (club.kitPattern === 'diamond') {
    ctx.fillStyle = shirtSecondary;
    ctx.fillRect(-shW * 1.1, chestY - 1.2 * s, shW * 2.2, 4.1 * s);
  } else {
    // Breathable curved athletic side mesh panels wrapping along ribcage contour
    ctx.fillStyle = 'rgba(0, 0, 0, 0.13)';
    ctx.beginPath();
    ctx.moveTo(-shW, shoulderY + 2.4 * s);
    ctx.quadraticCurveTo(-chW * 0.72, chestY + 1.5 * s, -wW * 0.82, waistY + 1.5 * s);
    ctx.lineTo(-wW * 1.15, waistY + 1.5 * s);
    ctx.lineTo(-shW * 1.1, shoulderY + 2.4 * s);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(shW, shoulderY + 2.4 * s);
    ctx.quadraticCurveTo(chW * 0.72, chestY + 1.5 * s, wW * 0.82, waistY + 1.5 * s);
    ctx.lineTo(wW * 1.15, waistY + 1.5 * s);
    ctx.lineTo(shW * 1.1, shoulderY + 2.4 * s);
    ctx.closePath();
    ctx.fill();

    if (detailed) {
      ctx.strokeStyle = shirtAccent;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = Math.max(0.6, 0.52 * s);
      ctx.beginPath();
      ctx.moveTo(-shW * 0.86, shoulderY + 3.0 * s);
      ctx.quadraticCurveTo(-chW * 0.74, chestY + 1.5 * s, -wW * 0.88, waistY + 1.1 * s);
      ctx.moveTo(shW * 0.86, shoulderY + 3.0 * s);
      ctx.quadraticCurveTo(chW * 0.74, chestY + 1.5 * s, wW * 0.88, waistY + 1.1 * s);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  // Subtle curved shoulder seam trim / athletic shoulder stripes
  if (detailed && !actor.isGk) {
    ctx.strokeStyle = shirtAccent;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = Math.max(0.55, 0.42 * s);
    ctx.beginPath();
    ctx.moveTo(-2.15 * s + twistShift * 0.24, shoulderY - 0.6 * s);
    ctx.quadraticCurveTo(-shW * 0.6 + twistShift * 0.35, shoulderY - 0.15 * s, -shW * 0.94 + twistShift * 0.44, shoulderY + 1.45 * s);
    ctx.moveTo(2.15 * s + twistShift * 0.24, shoulderY - 0.6 * s);
    ctx.quadraticCurveTo(shW * 0.6 + twistShift * 0.35, shoulderY - 0.15 * s, shW * 0.94 + twistShift * 0.44, shoulderY + 1.45 * s);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // 3D Volumetric Torso Lighting (cylindrical cross-light + cool stadium rim sheen + top floodlight dome)
  const torsoLight = ctx.createLinearGradient(-shW, shoulderY, shW, waistY);
  torsoLight.addColorStop(0, 'rgba(255, 253, 244, 0.34)');
  torsoLight.addColorStop(0.26, 'rgba(255, 255, 255, 0.08)');
  torsoLight.addColorStop(0.64, 'rgba(0, 0, 0, 0.18)');
  torsoLight.addColorStop(0.92, 'rgba(0, 0, 0, 0.42)');
  torsoLight.addColorStop(1, weather === 'noche' ? 'rgba(186, 230, 253, 0.14)' : 'rgba(0, 0, 0, 0.36)');
  ctx.fillStyle = torsoLight;
  ctx.fillRect(-shW * 1.3, shoulderY - 2 * s, shW * 2.6, 16 * s);

  // Soft radial upper-chest/shoulder floodlight highlight dome
  const chestDome = ctx.createRadialGradient(
    -shW * 0.35 + twistShift * 0.25,
    shoulderY + 2.2 * s,
    0.4 * s,
    -shW * 0.2,
    chestY,
    shW * 1.18
  );
  chestDome.addColorStop(0, 'rgba(255, 253, 244, 0.26)');
  chestDome.addColorStop(1, 'rgba(255, 252, 240, 0)');
  ctx.fillStyle = chestDome;
  ctx.fillRect(-shW * 1.3, shoulderY - 2 * s, shW * 2.6, 16 * s);

  // Soft under-armpit occlusion shadows (sculpts rounded deltoid/lat separation!)
  ctx.fillStyle = 'rgba(6, 10, 18, 0.24)';
  ctx.beginPath();
  ctx.ellipse(-chW * 0.86 + twistShift * 0.3, shoulderY + 4.4 * s, 1.4 * s, 2.3 * s, 0.25, 0, Math.PI * 2);
  ctx.ellipse(chW * 0.86 + twistShift * 0.3, shoulderY + 4.4 * s, 1.4 * s, 2.3 * s, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Multi-layered realistic cloth wrinkles & athletic muscle contour shadows
  if (detailed) {
    // Soft draped waist fabric gather shadow & lit fold crest
    const hemShadow = ctx.createLinearGradient(0, waistY - 3.8 * s, 0, waistY + 1.5 * s);
    hemShadow.addColorStop(0, 'rgba(0,0,0,0)');
    hemShadow.addColorStop(0.46, 'rgba(0,0,0,0.18)');
    hemShadow.addColorStop(0.7, 'rgba(255,255,255,0.14)');
    hemShadow.addColorStop(1, 'rgba(0,0,0,0.34)');
    ctx.fillStyle = hemShadow;
    ctx.fillRect(-shW, waistY - 3.8 * s, shW * 2, 5.6 * s);

    // Paired dark crease + adjacent lit highlight ridge for true 3D folded jersey cloth
    ctx.lineCap = 'round';
    if (facingBack) {
      // Spine groove + shoulder blade drape + lower-back diagonal jersey pull folds
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.lineWidth = Math.max(0.65, 0.54 * s);
      ctx.beginPath();
      ctx.moveTo(twistShift * 0.22, shoulderY + 1.5 * s);
      ctx.quadraticCurveTo(twistShift * 0.12, chestY + 1.4 * s, twistShift * 0.08, waistY - 0.3 * s);
      ctx.moveTo(-shW * 0.72, shoulderY + 3.2 * s);
      ctx.quadraticCurveTo(-shW * 0.32, chestY - 0.2 * s, -wW * 0.45, waistY - 2.6 * s);
      ctx.moveTo(-wW * 0.74, waistY - 0.9 * s);
      ctx.quadraticCurveTo(-wW * 0.1, waistY - 2.4 * s, wW * 0.64, waistY - 0.7 * s);
      ctx.moveTo(-wW * 0.52, waistY + 0.25 * s);
      ctx.quadraticCurveTo(wW * 0.15, waistY - 0.9 * s, wW * 0.78, waistY + 0.1 * s);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = Math.max(0.48, 0.36 * s);
      ctx.beginPath();
      ctx.moveTo(-wW * 0.66, waistY - 1.32 * s);
      ctx.quadraticCurveTo(-wW * 0.08, waistY - 2.78 * s, wW * 0.56, waistY - 1.12 * s);
      ctx.moveTo(shW * 0.25, shoulderY + 2.4 * s);
      ctx.quadraticCurveTo(shW * 0.58, chestY - 0.6 * s, wW * 0.65, waistY - 2.8 * s);
      ctx.stroke();
    } else {
      // Athletic pectoral contour + diagonal ribcage/waist fabric tension folds
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.lineWidth = Math.max(0.6, 0.5 * s);
      ctx.beginPath();
      ctx.moveTo(-shW * 0.48 + twistShift * 0.2, chestY + 0.95 * s);
      ctx.quadraticCurveTo(twistShift * 0.2, chestY + 1.9 * s, shW * 0.48 + twistShift * 0.2, chestY + 0.95 * s);
      ctx.moveTo(-wW * 0.7, waistY - 1.3 * s);
      ctx.quadraticCurveTo(0, waistY - 2.4 * s, wW * 0.66, waistY - 0.9 * s);
      ctx.moveTo(-wW * 0.5, waistY + 0.15 * s);
      ctx.quadraticCurveTo(wW * 0.12, waistY - 0.8 * s, wW * 0.74, waistY + 0.1 * s);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = Math.max(0.48, 0.36 * s);
      ctx.beginPath();
      ctx.moveTo(-wW * 0.62, waistY - 1.7 * s);
      ctx.quadraticCurveTo(0, waistY - 2.78 * s, wW * 0.58, waistY - 1.28 * s);
      ctx.stroke();
    }

    // Dynamic match-wear grass & mud scuffs on lower jersey hem after tackles/high exertion
    if (kitWear > 0.24) {
      const stainSide = seed % 2 === 0 ? 1 : -1;
      ctx.fillStyle = `rgba(48, 86, 26, ${Math.min(0.32, (kitWear - 0.18) * 0.34)})`;
      ctx.beginPath();
      ctx.ellipse(
        stainSide * wW * 0.48,
        waistY - 1.45 * s,
        1.75 * s,
        1.1 * s,
        stainSide * 0.3,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.fillStyle = `rgba(68, 46, 26, ${Math.min(0.24, (kitWear - 0.18) * 0.26)})`;
      ctx.beginPath();
      ctx.ellipse(
        stainSide * wW * 0.34,
        waistY - 0.85 * s,
        1.1 * s,
        0.68 * s,
        -stainSide * 0.2,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  // Ribbed Pro Collar with dark inner neckline shadow & dual trim
  ctx.fillStyle = 'rgba(8, 12, 22, 0.32)';
  ctx.beginPath();
  ctx.ellipse(twistShift * 0.22, shoulderY - 0.25 * s, 2.05 * s, (facingBack ? 0.65 : 1.05) * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = shirtSecondary;
  ctx.lineWidth = Math.max(1.1, 0.95 * s);
  ctx.beginPath();
  ctx.moveTo(-2.12 * s + twistShift * 0.22, shoulderY - 0.68 * s);
  ctx.quadraticCurveTo(
    twistShift * 0.22,
    shoulderY + (facingBack ? 0.55 : 1.78) * s,
    2.12 * s + twistShift * 0.22,
    shoulderY - 0.68 * s
  );
  ctx.stroke();

  if (detailed) {
    ctx.strokeStyle = shirtAccent;
    ctx.lineWidth = Math.max(0.45, 0.32 * s);
    ctx.beginPath();
    ctx.moveTo(-1.95 * s + twistShift * 0.22, shoulderY - 0.65 * s);
    ctx.quadraticCurveTo(
      twistShift * 0.22,
      shoulderY + (facingBack ? 0.38 : 1.52) * s,
      1.95 * s + twistShift * 0.22,
      shoulderY - 0.65 * s
    );
    ctx.stroke();

    // Back-collar championship metallic neck-tape insignia
    if (facingBack) {
      ctx.fillStyle = isCaptain ? '#facc15' : shirtAccent;
      ctx.fillRect(twistShift * 0.22 - 0.72 * s, shoulderY + 0.52 * s, 1.44 * s, 0.36 * s);
    }
  }

  // FRONT VS BACK JERSEY GRAPHICS (razor-sharp legible printed numbers & surnames)
  const textCenterX = twistShift * 0.35;
  if (facingBack) {
    const surname = (actor.player.name.trim().split(/\s+/).slice(-1)[0] ?? actor.player.name)
      .toUpperCase()
      .slice(0, 10);

    if (detailed) {
      const nameSize = Math.max(5.0, Math.round(2.22 * s));
      ctx.font = `900 ${nameSize}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = numberOutline;
      ctx.lineWidth = Math.max(1.1, 0.72 * s);
      ctx.strokeText(surname, textCenterX, shoulderY + 2.7 * s);
      ctx.fillStyle = numberFill;
      ctx.fillText(surname, textCenterX, shoulderY + 2.7 * s);
    }

    const numSize = Math.max(7.8, Math.round(5.75 * s));
    ctx.font = `900 ${numSize}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = numberOutline;
    ctx.lineWidth = Math.max(1.45, 0.96 * s);
    ctx.strokeText(String(actor.player.number), textCenterX, chestY + 1.15 * s);
    ctx.fillStyle = numberFill;
    ctx.fillText(String(actor.player.number), textCenterX, chestY + 1.15 * s);
  } else {
    const crestX = textCenterX + 2.2 * s;
    const crestY = shoulderY + 3.2 * s;
    if (detailed) {
      // Multi-layered shield club crest on left chest
      ctx.fillStyle = shirtAccent;
      ctx.beginPath();
      ctx.moveTo(crestX - 0.85 * s, crestY - 0.88 * s);
      ctx.lineTo(crestX + 0.85 * s, crestY - 0.88 * s);
      ctx.lineTo(crestX + 0.74 * s, crestY + 0.24 * s);
      ctx.quadraticCurveTo(crestX, crestY + 1.08 * s, crestX - 0.74 * s, crestY + 0.24 * s);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = shirtPrimary;
      ctx.beginPath();
      ctx.moveTo(crestX - 0.58 * s, crestY - 0.62 * s);
      ctx.lineTo(crestX + 0.58 * s, crestY - 0.62 * s);
      ctx.lineTo(crestX + 0.5 * s, crestY + 0.16 * s);
      ctx.quadraticCurveTo(crestX, crestY + 0.76 * s, crestX - 0.5 * s, crestY + 0.16 * s);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = shirtSecondary;
      ctx.beginPath();
      ctx.arc(crestX, crestY - 0.05 * s, 0.34 * s, 0, Math.PI * 2);
      ctx.fill();

      // Opposite chest kit brand mark (sleek curved swoosh)
      ctx.strokeStyle = numberFill;
      ctx.lineWidth = Math.max(0.65, 0.42 * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(textCenterX - 2.65 * s, crestY - 0.12 * s);
      ctx.quadraticCurveTo(textCenterX - 2.15 * s, crestY + 0.25 * s, textCenterX - 1.48 * s, crestY - 0.24 * s);
      ctx.stroke();

      // Crisp center sponsor/club mark
      ctx.fillStyle = shirtLum > 170 ? 'rgba(15, 23, 42, 0.74)' : 'rgba(255, 255, 255, 0.86)';
      ctx.font = `800 ${Math.max(4.5, Math.round(1.92 * s))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(club.shortName, textCenterX, chestY + 1.25 * s);
    }

    if (ultraDetail) {
      ctx.fillStyle = numberFill;
      ctx.font = `900 ${Math.max(5.5, Math.round(2.4 * s))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(actor.player.number), textCenterX, chestY - 1.35 * s);
    }
  }

  ctx.restore();

  // Soft floodlight rim sheen along top curved trapezius & shoulders
  traceJerseySilhouette();
  ctx.strokeStyle = 'rgba(255, 252, 240, 0.2)';
  ctx.lineWidth = Math.max(0.5, 0.38 * s);
  ctx.stroke();
  ctx.restore();

  // 7. SCULPTED NECK & TRAPEZIUS MUSCLES + HEAD + VOLUMETRIC HAIRSTYLE
  const neckCenterX = twistShift * 0.26;
  drawAnatomicalLimb(
    ctx,
    neckCenterX,
    shoulderY + 0.15 * s,
    2.55 * s * wScale,
    neckCenterX + pose.headYaw * 0.35 * s,
    neckTopY - 0.42 * s,
    1.84 * s,
    skinColor,
    { isSkin: true, topAo: 0.7 * s, bulgePos: 0.35, bulgeLeft: 0.18 * s, bulgeRight: 0.18 * s }
  );

  // Subtle sternocleidomastoid / nape muscle shading
  if (detailed) {
    ctx.strokeStyle = 'rgba(18, 10, 6, 0.18)';
    ctx.lineWidth = Math.max(0.4, 0.26 * s);
    ctx.beginPath();
    ctx.moveTo(neckCenterX - 0.65 * s, neckTopY + 0.25 * s);
    ctx.lineTo(neckCenterX - 0.35 * s, shoulderY - 0.15 * s);
    ctx.moveTo(neckCenterX + 0.65 * s, neckTopY + 0.25 * s);
    ctx.lineTo(neckCenterX + 0.35 * s, shoulderY - 0.15 * s);
    ctx.stroke();
  }

  // Soft chin/occiput cast shadow onto upper neck
  ctx.fillStyle = 'rgba(18, 10, 6, 0.28)';
  ctx.beginPath();
  ctx.ellipse(
    neckCenterX + pose.headYaw * 0.32 * s,
    neckTopY - 0.08 * s,
    1.18 * s,
    0.58 * s,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  drawSculptedHeadAndHair(
    ctx,
    neckCenterX + pose.headYaw * 0.55 * s,
    headCenterY,
    s,
    skinColor,
    hairColor,
    hairStyle,
    beardStyle,
    dirSign,
    facingBack,
    camRightDot,
    pose.headYaw,
    pose.headPitch,
    isExerting,
    isCelebrating,
    shirtAccent,
    detailed
  );

  // Subtle floodlight sweat specular sheen on brow/temple during intense sprints or fatigue
  if (detailed && !facingBack && (isExerting || actor.stamina < 65)) {
    const sweatAlpha = Math.min(0.42, (isExerting ? 0.26 : 0.12) + Math.max(0, (68 - actor.stamina) / 140));
    const headX = neckCenterX + pose.headYaw * 0.55 * s;
    ctx.fillStyle = `rgba(255, 252, 245, ${sweatAlpha})`;
    ctx.beginPath();
    ctx.ellipse(headX + dirSign * 0.9 * s, headCenterY - 1.05 * s, 0.82 * s, 0.42 * s, -0.25 * dirSign, 0, Math.PI * 2);
    ctx.fill();
    if (ultraDetail && isExerting) {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
      ctx.beginPath();
      ctx.arc(headX + dirSign * 1.45 * s, headCenterY - 0.35 * s, 0.22 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 8. FRONT ARM (layered properly in front of sculpted torso)
  drawAthleteArm(frontShX, pose.frontArm, false, dirSign < 0);

  ctx.restore(); // End rootLift + bodyTilt transform

  // 9. REFINED EA FC OVERHEAD INDICATOR, SHOT POWER BAR & BOOKING BADGES
  const indicatorY = -44.2 * s - rootLiftPx;

  if (isControlled) {
    const triPulse = Math.sin(timeSec * 6.5) * 1.1 * s;
    const ty = indicatorY - 2.5 * s + triPulse;
    const tw = Math.max(4.6, 3.8 * s);
    const th = Math.max(5.2, 4.4 * s);

    ctx.save();
    ctx.fillStyle = actor.injured ? '#f43f5e' : '#34d399';
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
    ctx.lineWidth = Math.max(1.2, 0.85 * s);
    ctx.beginPath();
    ctx.moveTo(0, ty + th);
    ctx.lineTo(-tw, ty);
    ctx.lineTo(tw, ty);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(236, 253, 245, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, ty + th * 0.65);
    ctx.lineTo(-tw * 0.52, ty + th * 0.18);
    ctx.lineTo(tw * 0.52, ty + th * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    if (shootCharge > 0.03) {
      const barW = Math.max(28, 22 * s);
      const barH = Math.max(4.5, 3.4 * s);
      const bx = -barW * 0.5;
      const by = ty - barH - 4.5;

      ctx.save();
      ctx.fillStyle = 'rgba(2, 6, 23, 0.84)';
      ctx.beginPath();
      ctx.roundRect(bx - 1.5, by - 1.5, barW + 3, barH + 3, 3);
      ctx.fill();

      const pGrad = ctx.createLinearGradient(bx, by, bx + barW, by);
      pGrad.addColorStop(0, '#22c55e');
      pGrad.addColorStop(0.58, '#facc15');
      pGrad.addColorStop(0.88, '#f97316');
      pGrad.addColorStop(1, '#ef4444');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.roundRect(bx, by, barW * Math.min(1, shootCharge), barH, 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(bx + barW * 0.72, by, 1.2, barH);
      ctx.restore();
    }
  } else if (actor.yellowCards > 0) {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.roundRect(-2.1 * s, indicatorY + 0.5 * s, 3.2 * s, 4.4 * s, 0.45 * s);
    ctx.fill();
    ctx.stroke();
  }

  if (isControlled && (view.mode === 'free_kick' || view.mode === 'penalty') && s >= 1.15) {
    const firstName = actor.player.name.trim().split(/\s+/)[0] ?? actor.player.name;
    const fontSize = Math.max(12, Math.min(22, Math.round(7.4 * s)));
    ctx.save();
    ctx.font = `900 ${fontSize}px sans-serif`;
    const tw = ctx.measureText(firstName).width;
    const padX = Math.max(12, 5.2 * s);
    const boxW = tw + padX * 2;
    const boxH = fontSize + 11;
    const boxY = 8.4 * s;

    // Frosted dark glass kicker nameplate with luminous top bevel & emerald hairline
    const npGrad = ctx.createLinearGradient(0, boxY, 0, boxY + boxH);
    npGrad.addColorStop(0, 'rgba(15, 23, 42, 0.76)');
    npGrad.addColorStop(1, 'rgba(2, 6, 23, 0.88)');
    ctx.fillStyle = npGrad;
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.5)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(-boxW * 0.5, boxY, boxW, boxH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.fillRect(-boxW * 0.5 + 8, boxY + 1, boxW - 16, 1);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(firstName, 0, boxY + boxH * 0.53);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Draws the organically sculpted Match Referee with curved shoulders, draped two-leg shorts,
 * muscular limbs, official jersey with curved collar/pockets/FIFA badge, whistle & card gestures.
 */
export function drawProReferee(
  ctx: CanvasRenderingContext2D,
  state: MatchRuntimeState,
  view: CameraView,
  timeSec: number,
  compactPerf = false
): void {
  const ref = state.referee;
  const pos = projectPoint(ref.x, ref.y, 0, view);
  const s = (view.scaleXBase / 9.4) * pos.scale;
  const detailed = !compactPerf && s >= 0.42;
  const dirSign = Math.cos(ref.facing) >= 0 ? 1 : -1;
  const rPose = solveRefereePose(ref, timeSec);
  const stride = rPose.stride;
  const skinCol = '#dfa87e';
  const refYellow = '#eab308';
  const refDark = '#0f172a';

  ctx.save();
  ctx.translate(pos.sx, pos.sy);

  // Cast shadow + contact AO
  ctx.fillStyle = 'rgba(4, 16, 6, 0.24)';
  ctx.beginPath();
  ctx.ellipse(5.2 * s, 2.0 * s, 13.5 * s, 3.6 * s, 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(2, 10, 4, 0.44)';
  ctx.beginPath();
  ctx.ellipse(0.4 * s, 1.0 * s, 6.2 * s, 2.1 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(dirSign * rPose.lean);

  const hipY = -17.0 * s;
  const waistY = -20.5 * s;
  const shoulderY = -31.5 * s;

  const legData = ([-1, 1] as const).map((side) => {
    const swing = side * stride * 4.8 * s;
    const kneeLift = Math.max(0, side * stride) * 1.6 * s;
    const isBackLeg = side === -dirSign;
    const hx = side * 2.15 * s;
    const kx = hx + swing * 0.55;
    const ky = -9.2 * s - kneeLift * 0.5;
    const ax = hx + swing;
    const ay = -1.2 * s - kneeLift;
    return { side, isBackLeg, hx, kx, ky, ax, ay };
  });

  // Sort back leg first
  legData.sort((a, b) => Number(b.isBackLeg) - Number(a.isBackLeg));

  // 1. Sculpted Referee Legs
  for (const leg of legData) {
    drawAnatomicalLimb(ctx, leg.hx, hipY + 0.5 * s, 3.35 * s, leg.kx, leg.ky, 2.32 * s, skinCol, {
      isBack: leg.isBackLeg,
      isSkin: true,
      bulgePos: 0.44,
      bulgeLeft: 0.58 * s,
      bulgeRight: 0.36 * s,
      topAo: 3.4 * s,
      capEnd: true,
    });
    drawAnatomicalLimb(ctx, leg.kx, leg.ky, 2.3 * s, leg.ax, leg.ay, 1.38 * s, refDark, {
      isBack: leg.isBackLeg,
      bulgePos: 0.28,
      bulgeLeft: 0.3 * s,
      bulgeRight: 0.65 * s,
      taperPinch: 0.3 * s,
      capStart: true,
    });
    drawCurvedLimbBand(ctx, leg.kx, leg.ky, leg.ax, leg.ay, 0.04, 0.2, 2.45 * s, '#facc15', leg.isBackLeg);
    drawProFootballBoot(
      ctx,
      leg.ax,
      leg.ay + 0.6 * s,
      s,
      dirSign,
      0,
      false,
      leg.isBackLeg,
      { main: '#0f172a', accent: '#facc15', sole: '#020617' },
      detailed
    );
  }

  // 2. Back Sculpted Arm
  const bShX = -dirSign * 5.2 * s;
  let bElbX =
    rPose.advantageArms > 0.5 ? dirSign * 2.4 * s : -dirSign * (6.2 - stride * 2.1) * s;
  let bElbY = rPose.advantageArms > 0.5 ? -30.2 * s : -24.5 * s;
  let bHandX =
    rPose.advantageArms > 0.5 ? dirSign * 8.6 * s : -dirSign * (5.6 - stride * 2.9) * s;
  let bHandY = rPose.advantageArms > 0.5 ? -31.5 * s : -19.8 * s;
  if (rPose.addedTimeBoard > 0.5) {
    bElbX = -5.6 * s;
    bElbY = -36.0 * s;
    bHandX = -4.2 * s;
    bHandY = -43.2 * s;
  } else if (rPose.penaltyPointArm > 0.5) {
    // Left/back hand brings whistle to mouth while front arm points sharply to penalty spot
    bElbX = -dirSign * 6.2 * s;
    bElbY = -31.2 * s;
    bHandX = -dirSign * 1.8 * s;
    bHandY = -35.0 * s;
  }
  const bSlvX = bShX + (bElbX - bShX) * 0.68;
  const bSlvY = shoulderY + 1.0 * s + (bElbY - (shoulderY + 1.0 * s)) * 0.68;

  drawAnatomicalLimb(ctx, bSlvX, bSlvY, 1.95 * s, bElbX, bElbY, 1.72 * s, skinCol, { isBack: true, isSkin: true, topAo: 1.5 * s, capEnd: true });
  drawAnatomicalLimb(ctx, bElbX, bElbY, 1.72 * s, bHandX, bHandY, 1.18 * s, skinCol, { isBack: true, isSkin: true, bulgePos: 0.32, bulgeLeft: 0.26 * s });
  drawAnatomicalLimb(ctx, bShX, shoulderY + 1.0 * s, 2.9 * s, bSlvX, bSlvY, 2.35 * s, refYellow, { isBack: true, capStart: true });
  drawCurvedLimbBand(ctx, bShX, shoulderY + 1.0 * s, bSlvX, bSlvY, 0.8, 0.98, 2.42 * s, refDark, true);
  drawHandOrGlove(ctx, bHandX, bHandY, bElbX, bElbY, s, false, skinCol, '#fff', '#000', true, false, detailed);

  // 3. Draped Two-Leg Referee Shorts (no boxy polygon!)
  const backLeg = legData[0];
  const frontLeg = legData[1];
  drawDrapedShortLeg(ctx, backLeg.hx, hipY - 0.5 * s, backLeg.kx, backLeg.ky, 4.4 * s, 4.7 * s, s, refDark, '#334155', true, backLeg.hx > 0, detailed);
  ctx.fillStyle = refDark;
  ctx.beginPath();
  ctx.ellipse(0, waistY + 1.5 * s, 4.1 * s, 2.3 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  drawDrapedShortLeg(ctx, frontLeg.hx, hipY - 0.5 * s, frontLeg.kx, frontLeg.ky, 4.5 * s, 4.8 * s, s, refDark, '#334155', false, frontLeg.hx > 0, detailed);

  // 4. Sculpted Official Referee Jersey (organic curved shoulders & V-taper)
  const shW = 5.55 * s;
  const wW = 3.7 * s;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-1.95 * s, shoulderY - 0.7 * s);
  ctx.quadraticCurveTo(0, shoulderY + 1.15 * s, 1.95 * s, shoulderY - 0.7 * s);
  ctx.bezierCurveTo(shW * 0.62, shoulderY - 0.45 * s, shW * 0.98, shoulderY + 0.35 * s, shW, shoulderY + 2.0 * s);
  ctx.bezierCurveTo(shW * 0.9, -26.2 * s, wW * 1.06, waistY - 2.0 * s, wW * 1.02, waistY + 0.7 * s);
  ctx.quadraticCurveTo(0, waistY + 1.35 * s, -wW * 1.02, waistY + 0.7 * s);
  ctx.bezierCurveTo(-wW * 1.06, waistY - 2.0 * s, -shW * 0.9, -26.2 * s, -shW, shoulderY + 2.0 * s);
  ctx.bezierCurveTo(-shW * 0.98, shoulderY + 0.35 * s, -shW * 0.62, shoulderY - 0.45 * s, -1.95 * s, shoulderY - 0.7 * s);
  ctx.closePath();

  const refGrad = ctx.createLinearGradient(-shW, shoulderY, shW, waistY);
  refGrad.addColorStop(0, '#fef08a');
  refGrad.addColorStop(0.38, refYellow);
  refGrad.addColorStop(1, '#a16207');
  ctx.fillStyle = refGrad;
  ctx.fill();

  ctx.save();
  ctx.clip();
  // Curved black V-collar, rounded chest pockets & official FIFA shield badge
  ctx.strokeStyle = refDark;
  ctx.lineWidth = Math.max(1.1, 0.95 * s);
  ctx.beginPath();
  ctx.moveTo(-2.1 * s, shoulderY - 0.6 * s);
  ctx.quadraticCurveTo(0, shoulderY + 1.9 * s, 2.1 * s, shoulderY - 0.6 * s);
  ctx.stroke();

  if (detailed) {
    ctx.fillStyle = refDark;
    ctx.beginPath();
    ctx.roundRect(-3.45 * s, -27.5 * s, 2.15 * s, 2.1 * s, 0.4 * s);
    ctx.roundRect(1.3 * s, -27.5 * s, 2.15 * s, 2.1 * s, 0.4 * s);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(2.38 * s, -26.45 * s, 0.68 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();

  // 5. Neck + Sculpted Head
  const headX = rPose.headYaw * 0.75 * s;
  drawAnatomicalLimb(ctx, 0, -31.4 * s, 2.25 * s, headX * 0.4, -34.2 * s, 1.75 * s, skinCol, { isSkin: true });
  drawSculptedHeadAndHair(
    ctx,
    headX,
    -37.0 * s,
    s,
    skinCol,
    '#1f2937',
    'fade',
    'stubble',
    dirSign,
    false,
    dirSign * 0.35,
    rPose.headYaw,
    0,
    false,
    false,
    refDark,
    detailed
  );

  // 6. Front Arm (or Raised Card / Added-Time Board / Penalty Point Gesture)
  const fShX = dirSign * 5.2 * s;
  if (rPose.addedTimeBoard > 0.5) {
    const fElbX = 5.6 * s;
    const fElbY = -36.0 * s;
    const fHandX = 4.2 * s;
    const fHandY = -43.2 * s;
    drawAnatomicalLimb(ctx, fShX, shoulderY + 1.0 * s, 2.3 * s, fElbX, fElbY, 1.8 * s, refYellow, { capStart: true });
    drawAnatomicalLimb(ctx, fElbX, fElbY, 1.75 * s, fHandX, fHandY, 1.2 * s, skinCol, { isSkin: true });

    // Glowing Electronic Stoppage-Time LED Board (+1, +2, +3...)
    const boardW = 10.6 * s;
    const boardH = 6.2 * s;
    const bx = -boardW * 0.5;
    const by = -49.2 * s;
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = Math.max(0.8, 0.55 * s);
    ctx.beginPath();
    ctx.roundRect(bx, by, boardW, boardH, 0.8 * s);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#22c55e';
    ctx.font = `900 ${Math.max(6, Math.round(4.1 * s))}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`+${Math.max(1, Math.round(state.addedTimeMin))}`, 0, by + boardH * 0.54);
  } else if (rPose.cardRaise < 0.5) {
    let fElbX = dirSign * (6.0 + stride * 2.1) * s;
    let fElbY = -24.5 * s;
    let fHandX = dirSign * (6.6 + stride * 2.9) * s;
    let fHandY = -20.0 * s;
    if (rPose.whistleArm > 0.5) {
      fElbX = dirSign * 6.8 * s;
      fElbY = -31.0 * s;
      fHandX = dirSign * 2.0 * s;
      fHandY = -34.8 * s;
    } else if (rPose.penaltyPointArm > 0.5) {
      // Decisive authoritative point straight down toward the penalty spot!
      fElbX = dirSign * 9.2 * s;
      fElbY = -27.2 * s;
      fHandX = dirSign * 14.2 * s;
      fHandY = -21.8 * s;
    } else if (rPose.pointArm > 0.5 || rPose.advantageArms > 0.5) {
      fElbX = dirSign * 9.0 * s;
      fElbY = -31.4 * s;
      fHandX = dirSign * 14.4 * s;
      fHandY = -32.8 * s;
    }
    const fSlvX = fShX + (fElbX - fShX) * 0.68;
    const fSlvY = shoulderY + 1.0 * s + (fElbY - (shoulderY + 1.0 * s)) * 0.68;

    drawAnatomicalLimb(ctx, fSlvX, fSlvY, 1.95 * s, fElbX, fElbY, 1.72 * s, skinCol, { isSkin: true, topAo: 1.5 * s, capEnd: true });
    drawAnatomicalLimb(ctx, fElbX, fElbY, 1.72 * s, fHandX, fHandY, 1.18 * s, skinCol, { isSkin: true, bulgePos: 0.32, bulgeLeft: 0.26 * s });
    ctx.fillStyle = refYellow;
    ctx.beginPath();
    ctx.arc(fShX, shoulderY + 1.0 * s, 1.65 * s, 0, Math.PI * 2);
    ctx.fill();
    drawAnatomicalLimb(ctx, fShX, shoulderY + 1.0 * s, 2.9 * s, fSlvX, fSlvY, 2.35 * s, refYellow, { capStart: true });
    drawCurvedLimbBand(ctx, fShX, shoulderY + 1.0 * s, fSlvX, fSlvY, 0.8, 0.98, 2.42 * s, refDark, false);
    drawHandOrGlove(ctx, fHandX, fHandY, fElbX, fElbY, s, false, skinCol, '#fff', '#000', false, false, detailed);

    // Whistle / Stopwatch accent
    ctx.fillStyle = rPose.whistleArm > 0.5 ? '#e2e8f0' : '#0f172a';
    ctx.beginPath();
    ctx.roundRect(fHandX - 0.75 * s, fHandY - 0.55 * s, 1.5 * s, 0.85 * s, 0.25 * s);
    ctx.fill();
  } else {
    drawAnatomicalLimb(ctx, fShX, shoulderY + 1.0 * s, 2.4 * s, dirSign * 7.6 * s, -41.5 * s, 1.55 * s, skinCol, { isSkin: true, capStart: true });
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1;
    if (ref.cardColor === 'double_yellow') {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.roundRect(dirSign * 7.6 * s - 3.6 * s, -48.0 * s, 4.4 * s, 6.2 * s, 0.4 * s);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.roundRect(dirSign * 7.6 * s - 1.2 * s, -49.5 * s, 4.4 * s, 6.2 * s, 0.4 * s);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = ref.cardColor === 'red' ? '#ef4444' : '#facc15';
      ctx.beginPath();
      ctx.roundRect(dirSign * 7.6 * s - 2.4 * s, -48.5 * s, 4.8 * s, 6.8 * s, 0.45 * s);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Draws the organically sculpted Assistant Referee (Linesman) with curved shoulders,
 * draped shorts, muscular calves & checkered flag.
 */
export function drawProAssistantReferee(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  flagRaised: boolean,
  view: CameraView,
  timeSec: number,
  ballVx = 0
): void {
  const pos = projectPoint(x, y, 0, view);
  const s = (view.scaleXBase / 9.8) * pos.scale;
  const jogStride = Math.abs(ballVx) > 2.2 ? Math.sin(timeSec * 10 + x * 0.5) * 3.1 * s : 0;
  const flagWave = flagRaised ? Math.sin(timeSec * 16) * 2.2 * s : 0;
  const skinCol = '#dfa87e';

  ctx.save();
  ctx.translate(pos.sx, pos.sy);

  ctx.fillStyle = 'rgba(2, 10, 4, 0.36)';
  ctx.beginPath();
  ctx.ellipse(1.5 * s, 1.1 * s, 7.2 * s, 2.4 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  const lx1 = -1.7 * s;
  const lx2 = 1.7 * s;
  const lkx1 = lx1 - jogStride * 0.55;
  const lkx2 = lx2 + jogStride * 0.55;

  // Sculpted legs & socks
  drawAnatomicalLimb(ctx, lx1, -15.5 * s, 2.8 * s, lkx1, -8.5 * s, 2.0 * s, skinCol, { isBack: true, isSkin: true, bulgeLeft: 0.35 * s });
  drawAnatomicalLimb(ctx, lkx1, -8.5 * s, 2.0 * s, lx1 - jogStride, -0.5 * s, 1.25 * s, '#0f172a', { isBack: true, bulgeRight: 0.45 * s, taperPinch: 0.22 * s });
  drawAnatomicalLimb(ctx, lx2, -15.5 * s, 2.8 * s, lkx2, -8.5 * s, 2.0 * s, skinCol, { isSkin: true, bulgeLeft: 0.35 * s });
  drawAnatomicalLimb(ctx, lkx2, -8.5 * s, 2.0 * s, lx2 + jogStride, -0.5 * s, 1.25 * s, '#0f172a', { bulgeRight: 0.45 * s, taperPinch: 0.22 * s });

  // Draped two-leg shorts (eliminates boxy fillRect!)
  drawDrapedShortLeg(ctx, lx1, -16.8 * s, lkx1, -8.5 * s, 3.8 * s, 4.1 * s, s, '#0f172a', '#334155', true, false, false);
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.ellipse(0, -18.0 * s, 3.7 * s, 1.9 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  drawDrapedShortLeg(ctx, lx2, -16.8 * s, lkx2, -8.5 * s, 3.8 * s, 4.1 * s, s, '#0f172a', '#334155', false, true, false);

  // Curved organic linesman jersey
  const lGrad = ctx.createLinearGradient(-4.8 * s, -30.0 * s, 4.8 * s, -18.5 * s);
  lGrad.addColorStop(0, '#fef08a');
  lGrad.addColorStop(0.45, '#eab308');
  lGrad.addColorStop(1, '#a16207');
  ctx.fillStyle = lGrad;
  ctx.beginPath();
  ctx.moveTo(-1.7 * s, -30.4 * s);
  ctx.quadraticCurveTo(0, -29.1 * s, 1.7 * s, -30.4 * s);
  ctx.bezierCurveTo(3.6 * s, -30.1 * s, 4.9 * s, -29.2 * s, 4.8 * s, -27.8 * s);
  ctx.bezierCurveTo(4.4 * s, -24.2 * s, 3.8 * s, -20.5 * s, 3.5 * s, -18.3 * s);
  ctx.quadraticCurveTo(0, -17.6 * s, -3.5 * s, -18.3 * s);
  ctx.bezierCurveTo(-3.8 * s, -20.5 * s, -4.4 * s, -24.2 * s, -4.8 * s, -27.8 * s);
  ctx.bezierCurveTo(-4.9 * s, -29.2 * s, -3.6 * s, -30.1 * s, -1.7 * s, -30.4 * s);
  ctx.closePath();
  ctx.fill();

  // Sculpted arms
  drawAnatomicalLimb(ctx, -4.4 * s, -28.6 * s, 2.2 * s, -5.0 * s, -20.5 * s, 1.2 * s, skinCol, { isBack: true, isSkin: true });
  drawAnatomicalLimb(ctx, -4.4 * s, -28.6 * s, 2.4 * s, -4.7 * s, -25.2 * s, 2.0 * s, '#eab308', { isBack: true, capStart: true });

  const armEndX = flagRaised ? 5.6 * s : 4.8 * s;
  const armEndY = flagRaised ? -33.2 * s : -23.6 * s;
  drawAnatomicalLimb(ctx, 4.4 * s, -28.6 * s, 2.2 * s, armEndX, armEndY, 1.2 * s, skinCol, { isSkin: true });
  drawAnatomicalLimb(ctx, 4.4 * s, -28.6 * s, 2.4 * s, 4.4 * s + (armEndX - 4.4 * s) * 0.45, -28.6 * s + (armEndY + 28.6 * s) * 0.45, 2.0 * s, '#eab308', { capStart: true });

  // Neck + sculpted head
  drawAnatomicalLimb(ctx, 0, -29.8 * s, 2.0 * s, 0, -32.2 * s, 1.6 * s, skinCol, { isSkin: true });
  drawSculptedHeadAndHair(
    ctx,
    0,
    -34.6 * s,
    s * 0.92,
    skinCol,
    '#1f2937',
    'short',
    'none',
    1,
    false,
    0,
    0,
    0,
    false,
    false,
    '#0f172a',
    false
  );

  // Checkered Assistant Referee Flag
  const fx = (flagRaised ? 6.6 * s : 5.6 * s) + flagWave;
  const fy = flagRaised ? -43 * s : -15.5 * s;
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = Math.max(1.1, 1.3 * s);
  ctx.beginPath();
  ctx.moveTo(armEndX, armEndY);
  ctx.lineTo(fx, fy);
  ctx.stroke();

  ctx.fillStyle = '#f97316';
  ctx.fillRect(fx, fy, 4.8 * s, 3.4 * s);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(fx, fy, 2.4 * s, 1.7 * s);
  ctx.fillRect(fx + 2.4 * s, fy + 1.7 * s, 2.4 * s, 1.7 * s);

  ctx.restore();
}

/**
 * Draws an animated Medical Staff / Physio actor (sprinting onto pitch or kneeling beside
 * an injured player) in medical jacket with red-cross emblem, first-aid bag, or folding stretcher.
 */
export function drawProMedicalStaff(
  ctx: CanvasRenderingContext2D,
  extra: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    facing: number;
    animPhase: number;
    kneeling?: boolean;
    carryingBag?: boolean;
    carryingStretcher?: boolean;
  },
  view: CameraView,
  timeSec: number,
  compactPerf = false
): void {
  const pos = projectPoint(extra.x, extra.y, 0, view);
  const s = (view.scaleXBase / 9.5) * pos.scale;
  const detailed = !compactPerf && s >= 0.4;
  const dirSign = Math.cos(extra.facing) >= 0 ? 1 : -1;
  const spd = Math.hypot(extra.vx, extra.vy);
  const stride = !extra.kneeling && spd > 0.3 ? Math.sin(extra.animPhase) : 0;
  const kneelOffset = extra.kneeling ? 8.2 * s : 0;
  const lean = extra.kneeling ? 0.24 : spd > 0.3 ? 0.14 : 0.02;
  const skinCol = '#e2ad84';
  const jacketCol = '#0ea5e9';
  const pantsCol = '#0f172a';

  ctx.save();
  ctx.translate(pos.sx, pos.sy);

  // Ground shadow
  ctx.fillStyle = 'rgba(2, 10, 4, 0.38)';
  ctx.beginPath();
  ctx.ellipse(1.8 * s, 1.2 * s, (extra.kneeling ? 9.5 : 7.5) * s, 2.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(dirSign * lean);

  const hipY = -16.5 * s + kneelOffset;
  const shoulderY = -30.8 * s + kneelOffset;

  // Legs (running stride or kneeling crouch)
  const legData = ([-1, 1] as const).map((side) => {
    const isBack = side === -dirSign;
    const hx = side * 2.0 * s;
    if (extra.kneeling) {
      const kx = hx + (side === dirSign ? 4.2 : -2.6) * s;
      const ky = -4.2 * s;
      const ax = hx + (side === dirSign ? 4.5 : -6.2) * s;
      const ay = -1.0 * s;
      return { side, isBack, hx, kx, ky, ax, ay };
    }
    const swing = side * stride * 5.2 * s;
    const lift = Math.max(0, side * stride) * 1.8 * s;
    return {
      side,
      isBack,
      hx,
      kx: hx + swing * 0.55,
      ky: -9.0 * s - lift * 0.5,
      ax: hx + swing,
      ay: -1.1 * s - lift,
    };
  });
  legData.sort((a, b) => Number(b.isBack) - Number(a.isBack));

  for (const leg of legData) {
    drawAnatomicalLimb(ctx, leg.hx, hipY, 3.1 * s, leg.kx, leg.ky, 2.2 * s, pantsCol, {
      isBack: leg.isBack,
      capEnd: true,
    });
    drawAnatomicalLimb(ctx, leg.kx, leg.ky, 2.1 * s, leg.ax, leg.ay, 1.45 * s, pantsCol, {
      isBack: leg.isBack,
      capStart: true,
    });
    drawProFootballBoot(
      ctx,
      leg.ax,
      leg.ay + 0.5 * s,
      s,
      dirSign,
      0,
      false,
      leg.isBack,
      { main: '#f8fafc', accent: '#0ea5e9', sole: '#0f172a' },
      detailed
    );
  }

  // Back arm
  const bHandX = extra.kneeling ? dirSign * 6.5 * s : -dirSign * (5.2 - stride * 2.6) * s;
  const bHandY = extra.kneeling ? -10.5 * s + kneelOffset * 0.35 : -19.5 * s + kneelOffset;
  drawAnatomicalLimb(ctx, -dirSign * 4.8 * s, shoulderY + 1.0 * s, 2.4 * s, bHandX, bHandY, 1.3 * s, jacketCol, {
    isBack: true,
    capStart: true,
  });

  // Sculpted Medical Jacket (white + cyan visibility panels + Red Cross badge)
  const shW = 5.3 * s;
  const wW = 3.7 * s;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-1.8 * s, shoulderY - 0.6 * s);
  ctx.quadraticCurveTo(0, shoulderY + 1.1 * s, 1.8 * s, shoulderY - 0.6 * s);
  ctx.bezierCurveTo(shW * 0.65, shoulderY - 0.3 * s, shW, shoulderY + 0.5 * s, shW, shoulderY + 2.0 * s);
  ctx.bezierCurveTo(shW * 0.88, shoulderY + 6.5 * s, wW * 1.04, hipY - 1.5 * s, wW, hipY + 0.5 * s);
  ctx.quadraticCurveTo(0, hipY + 1.2 * s, -wW, hipY + 0.5 * s);
  ctx.bezierCurveTo(-wW * 1.04, hipY - 1.5 * s, -shW * 0.88, shoulderY + 6.5 * s, -shW, shoulderY + 2.0 * s);
  ctx.bezierCurveTo(-shW, shoulderY + 0.5 * s, -shW * 0.65, shoulderY - 0.3 * s, -1.8 * s, shoulderY - 0.6 * s);
  ctx.closePath();

  const medGrad = ctx.createLinearGradient(-shW, shoulderY, shW, hipY);
  medGrad.addColorStop(0, '#f8fafc');
  medGrad.addColorStop(0.55, '#e2e8f0');
  medGrad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = medGrad;
  ctx.fill();

  // High-vis medical cross emblem on chest
  const crossY = (shoulderY + hipY) * 0.5;
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(-0.85 * s, crossY - 2.4 * s, 1.7 * s, 4.8 * s);
  ctx.fillRect(-2.4 * s, crossY - 0.85 * s, 4.8 * s, 1.7 * s);
  ctx.restore();

  // Neck + Sculpted Head
  drawAnatomicalLimb(ctx, 0, shoulderY, 2.0 * s, 0, shoulderY - 2.8 * s, 1.55 * s, skinCol, { isSkin: true });
  drawSculptedHeadAndHair(
    ctx,
    0,
    shoulderY - 5.4 * s,
    s * 0.96,
    skinCol,
    '#334155',
    'short',
    'none',
    dirSign,
    false,
    dirSign * 0.3,
    0,
    0,
    false,
    false,
    jacketCol,
    detailed
  );

  // Front arm + Medical Kit Bag or Stretcher
  const treatPulse = extra.kneeling ? Math.sin(timeSec * 6.5) * 1.1 * s : 0;
  const fHandX = extra.kneeling ? dirSign * (8.0 * s + treatPulse) : dirSign * (5.8 + stride * 2.5) * s;
  const fHandY = extra.kneeling ? -7.8 * s + kneelOffset * 0.25 : -19.2 * s + kneelOffset;
  drawAnatomicalLimb(ctx, dirSign * 4.8 * s, shoulderY + 1.0 * s, 2.4 * s, fHandX, fHandY, 1.3 * s, jacketCol, {
    capStart: true,
  });

  if (extra.carryingBag) {
    const bx = extra.kneeling ? dirSign * 4.0 * s : fHandX - 2.5 * s;
    const by = extra.kneeling ? -4.2 * s : fHandY + 0.5 * s;
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = Math.max(0.8, 0.7 * s);
    ctx.beginPath();
    ctx.roundRect(bx, by, 6.2 * s, 4.4 * s, 0.8 * s);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx + 2.55 * s, by + 0.9 * s, 1.1 * s, 2.6 * s);
    ctx.fillRect(bx + 1.8 * s, by + 1.65 * s, 2.6 * s, 1.1 * s);
  } else if (extra.carryingStretcher && !extra.kneeling) {
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = Math.max(1.2, 1.2 * s);
    ctx.beginPath();
    ctx.moveTo(fHandX - 5.5 * s, fHandY + 1.2 * s);
    ctx.lineTo(fHandX + 7.5 * s, fHandY - 1.5 * s);
    ctx.stroke();
    ctx.fillStyle = '#f97316';
    ctx.fillRect(fHandX - 3.5 * s, fHandY - 0.8 * s, 9.0 * s, 2.2 * s);
  }

  ctx.restore();
}

/**
 * Draws the Fourth Official at the midfield touchline holding up the illuminated
 * dual-color electronic LED Substitution Board (Red OUT #, Green IN #).
 */
export function drawProFourthOfficial(
  ctx: CanvasRenderingContext2D,
  extra: {
    x: number;
    y: number;
    facing: number;
    boardOutNum?: number;
    boardInNum?: number;
  },
  view: CameraView,
  timeSec: number,
  compactPerf = false
): void {
  const pos = projectPoint(extra.x, extra.y, 0, view);
  const s = (view.scaleXBase / 9.4) * pos.scale;
  const detailed = !compactPerf && s >= 0.4;
  const skinCol = '#dfa87e';
  const refDark = '#0f172a';
  const boardPulse = Math.sin(timeSec * 5.0) * 0.45 * s;

  ctx.save();
  ctx.translate(pos.sx, pos.sy);

  // Ground shadow
  ctx.fillStyle = 'rgba(2, 10, 4, 0.4)';
  ctx.beginPath();
  ctx.ellipse(0.6 * s, 1.1 * s, 7.2 * s, 2.3 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  const hipY = -17.0 * s;
  const shoulderY = -31.2 * s;

  // Standing legs
  for (const side of [-1, 1] as const) {
    const hx = side * 2.1 * s;
    drawAnatomicalLimb(ctx, hx, hipY, 3.2 * s, hx, -9.0 * s, 2.2 * s, skinCol, { isSkin: true });
    drawAnatomicalLimb(ctx, hx, -9.0 * s, 2.2 * s, hx, -1.0 * s, 1.35 * s, refDark, { capStart: true });
    drawProFootballBoot(
      ctx,
      hx,
      -0.4 * s,
      s,
      1,
      0,
      false,
      false,
      { main: '#0f172a', accent: '#38bdf8', sole: '#020617' },
      detailed
    );
  }

  // Draped dark official shorts
  drawDrapedShortLeg(ctx, -2.1 * s, hipY - 0.4 * s, -2.1 * s, -9.0 * s, 4.3 * s, 4.6 * s, s, refDark, '#334155', false, false, detailed);
  drawDrapedShortLeg(ctx, 2.1 * s, hipY - 0.4 * s, 2.1 * s, -9.0 * s, 4.3 * s, 4.6 * s, s, refDark, '#334155', false, true, detailed);

  // Official fourth-referee shirt (charcoal/slate with neon trim)
  const shW = 5.4 * s;
  const wW = 3.7 * s;
  const shirtGrad = ctx.createLinearGradient(-shW, shoulderY, shW, hipY);
  shirtGrad.addColorStop(0, '#334155');
  shirtGrad.addColorStop(0.5, '#1e293b');
  shirtGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = shirtGrad;
  ctx.beginPath();
  ctx.moveTo(-1.9 * s, shoulderY - 0.6 * s);
  ctx.quadraticCurveTo(0, shoulderY + 1.1 * s, 1.9 * s, shoulderY - 0.6 * s);
  ctx.bezierCurveTo(shW * 0.65, shoulderY - 0.3 * s, shW, shoulderY + 0.5 * s, shW, shoulderY + 2.0 * s);
  ctx.bezierCurveTo(shW * 0.9, -26.0 * s, wW * 1.05, hipY - 1.5 * s, wW, hipY + 0.5 * s);
  ctx.quadraticCurveTo(0, hipY + 1.2 * s, -wW, hipY + 0.5 * s);
  ctx.bezierCurveTo(-wW * 1.05, hipY - 1.5 * s, -shW * 0.9, -26.0 * s, -shW, shoulderY + 2.0 * s);
  ctx.bezierCurveTo(-shW, shoulderY + 0.5 * s, -shW * 0.65, shoulderY - 0.3 * s, -1.9 * s, shoulderY - 0.6 * s);
  ctx.closePath();
  ctx.fill();

  // Head & Neck
  drawAnatomicalLimb(ctx, 0, shoulderY, 2.1 * s, 0, -34.0 * s, 1.65 * s, skinCol, { isSkin: true });
  drawSculptedHeadAndHair(
    ctx,
    0,
    -36.8 * s,
    s * 0.96,
    skinCol,
    '#1f2937',
    'fade',
    'none',
    1,
    false,
    0,
    0,
    0,
    false,
    false,
    '#38bdf8',
    detailed
  );

  // Both arms raised holding the glowing electronic substitution LED board!
  for (const side of [-1, 1] as const) {
    const shX = side * 5.0 * s;
    const elbX = side * 6.4 * s;
    const elbY = -36.5 * s + boardPulse;
    const handX = side * 5.6 * s;
    const handY = -44.2 * s + boardPulse;
    drawAnatomicalLimb(ctx, shX, shoulderY + 1.0 * s, 2.3 * s, elbX, elbY, 1.75 * s, '#1e293b', { capStart: true });
    drawAnatomicalLimb(ctx, elbX, elbY, 1.7 * s, handX, handY, 1.2 * s, skinCol, { isSkin: true });
  }

  // Dual-Number Electronic Substitution LED Board (Red OUT | Green IN)
  const boardW = 16.5 * s;
  const boardH = 7.4 * s;
  const bx = -boardW * 0.5;
  const by = -51.4 * s + boardPulse;

  ctx.fillStyle = '#020617';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = Math.max(1.0, 0.7 * s);
  ctx.beginPath();
  ctx.roundRect(bx, by, boardW, boardH, 1.1 * s);
  ctx.fill();
  ctx.stroke();

  // Subtle LED glow backdrop
  ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
  ctx.fillRect(bx + 1.0 * s, by + 1.0 * s, boardW * 0.45, boardH - 2.0 * s);
  ctx.fillStyle = 'rgba(34, 197, 94, 0.18)';
  ctx.fillRect(bx + boardW * 0.5, by + 1.0 * s, boardW * 0.45, boardH - 2.0 * s);

  const fontSize = Math.max(7, Math.round(4.6 * s));
  ctx.font = `900 ${fontSize}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#ef4444';
  ctx.fillText(
    `${extra.boardOutNum ?? ''}`,
    bx + boardW * 0.27,
    by + boardH * 0.54
  );

  ctx.fillStyle = '#4ade80';
  ctx.fillText(
    `${extra.boardInNum ?? ''}`,
    bx + boardW * 0.73,
    by + boardH * 0.54
  );

  ctx.restore();
}

