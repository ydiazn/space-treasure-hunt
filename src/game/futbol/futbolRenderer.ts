import { GameConfig } from '../config/GameConfig';
import { Club, getStadiumById } from './futbolData';
import {
  CIRCLE_RADIUS,
  GOAL_BOX_DEPTH,
  GOAL_BOX_Y_MAX,
  GOAL_BOX_Y_MIN,
  GOAL_HEIGHT,
  GOAL_Y_MAX,
  GOAL_Y_MIN,
  MatchRuntimeState,
  PENALTY_BOX_DEPTH,
  PENALTY_BOX_Y_MAX,
  PENALTY_BOX_Y_MIN,
  PENALTY_SPOT_DIST,
  PITCH_H,
  PITCH_W,
  PitchActor,
} from './futbolEngine';
import {
  CameraView,
  FutbolCameraSystem,
  futbolCameraSystem,
} from './FutbolProScene';
import { TextureCache } from '../performance/TextureCache';
import { PerformanceManager } from '../performance/PerformanceManager';
import { CanvasGradientCache } from '../performance/GamePerfUtils';
import { createActorAnimState } from './futbolAnimation';
import {
  drawProAssistantReferee,
  drawProFootballPlayer,
  drawProFourthOfficial,
  drawProMedicalStaff,
  drawProReferee,
} from './futbolPlayerRenderer';
import type { MatchCinematicState } from './futbolCinematics';

let cachedTurfPattern: CanvasPattern | null = null;
let cachedFgTurfPattern: CanvasPattern | null = null;
let cachedLedMatrixPattern: CanvasPattern | null = null;
let shotRadarKmh = 0;
let shotRadarDistM = 0;
let shotRadarUntil = 0;
let shotRadarColor = '#38bdf8';
const futbolGradCache = new CanvasGradientCache(160);

export function clearFutbolRenderCache(): void {
  cachedTurfPattern = null;
  cachedFgTurfPattern = null;
  cachedLedMatrixPattern = null;
  shotRadarKmh = 0;
  shotRadarDistM = 0;
  shotRadarUntil = 0;
  futbolGradCache.clear();
  TextureCache.clearByPrefix('futbol_');
}

function getLedMatrixPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (cachedLedMatrixPattern) return cachedLedMatrixPattern;
  if (typeof document === 'undefined') return null;

  const off = document.createElement('canvas');
  off.width = 4;
  off.height = 4;
  const octx = off.getContext('2d');
  if (!octx) return null;

  // Fine horizontal LED scanlines + vertical pixel-pitch diodes
  octx.fillStyle = 'rgba(2, 6, 23, 0.24)';
  octx.fillRect(0, 0, 4, 1);
  octx.fillStyle = 'rgba(2, 6, 23, 0.14)';
  octx.fillRect(0, 0, 1, 4);
  octx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  octx.fillRect(1, 1, 2, 1);

  cachedLedMatrixPattern = ctx.createPattern(off, 'repeat');
  return cachedLedMatrixPattern;
}

function getTurfGrainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (cachedTurfPattern) return cachedTurfPattern;
  if (typeof document === 'undefined') return null;

  const size = 320;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return null;

  // 1. Subtle organic soil & turf-density patchiness (eliminates flat digital look)
  let s = 1337;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  for (let i = 0; i < 84; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rad = 12 + rand() * 32;
    const dark = rand() > 0.46;
    const g = octx.createRadialGradient(cx, cy, 1, cx, cy, rad);
    g.addColorStop(0, dark ? 'rgba(10, 28, 6, 0.14)' : 'rgba(198, 244, 126, 0.085)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    octx.fillStyle = g;
    octx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }

  // 2. Micro-soil & root depth pores beneath the turf canopy
  for (let i = 0; i < 1400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    octx.fillStyle = rand() > 0.32 ? 'rgba(8, 22, 6, 0.18)' : 'rgba(66, 54, 24, 0.13)';
    octx.fillRect(x, y, 1.0 + rand() * 1.1, 0.8 + rand() * 0.9);
  }

  // 3. Dense fine-grain directional curved grass micro-blades (7,200 varied tufts with floodlit tips)
  octx.lineCap = 'round';
  for (let i = 0; i < 7200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const lean = (rand() - 0.5) * 2.4;
    const bend = (rand() - 0.5) * 1.2;
    const h = 1.5 + rand() * 3.1;
    const tone = rand();
    if (tone < 0.34) {
      octx.strokeStyle = 'rgba(10, 30, 7, 0.19)';
    } else if (tone < 0.66) {
      octx.strokeStyle = 'rgba(184, 234, 114, 0.125)';
    } else if (tone < 0.86) {
      octx.strokeStyle = 'rgba(240, 255, 206, 0.088)';
    } else if (tone < 0.95) {
      octx.strokeStyle = 'rgba(78, 112, 34, 0.13)';
    } else {
      // Subtle dry straw/mineral grain speckle for natural stadium realism
      octx.strokeStyle = 'rgba(188, 174, 92, 0.11)';
    }
    octx.lineWidth = 0.55 + rand() * 0.6;
    octx.beginPath();
    octx.moveTo(x, y);
    octx.quadraticCurveTo(x + lean * 0.45 + bend, y - h * 0.55, x + lean, y - h);
    octx.stroke();
  }

  // 4. Subtle anisotropic mower-roller fiber sheen
  octx.fillStyle = 'rgba(255, 255, 255, 0.022)';
  for (let y = 0; y < size; y += 3) {
    octx.fillRect(0, y, size, 1);
  }

  cachedTurfPattern = ctx.createPattern(off, 'repeat');
  return cachedTurfPattern;
}

function getForegroundTurfPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (cachedFgTurfPattern) return cachedFgTurfPattern;
  if (typeof document === 'undefined') return null;

  const size = 256;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return null;

  let s = 9001;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  // Multi-layered 3D close-up foreground grass carpet (cast shadow root + curved stem + floodlit dew tip)
  octx.lineCap = 'round';
  for (let i = 0; i < 3200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const lean = (rand() - 0.5) * 4.2;
    const h = 3.2 + rand() * 5.2;
    const tone = rand();

    if (i % 2 === 0) {
      octx.strokeStyle = 'rgba(6, 20, 4, 0.17)';
      octx.lineWidth = 1.15;
      octx.beginPath();
      octx.moveTo(x + 1.0, y + 0.45);
      octx.lineTo(x + 1.0 + lean * 0.65, y - h * 0.45);
      octx.stroke();
    }

    octx.lineWidth = 0.78 + rand() * 0.78;
    octx.strokeStyle =
      tone < 0.36
        ? 'rgba(10, 32, 7, 0.22)'
        : tone < 0.72
        ? 'rgba(172, 224, 98, 0.15)'
        : tone < 0.92
        ? 'rgba(234, 252, 196, 0.12)'
        : 'rgba(158, 148, 72, 0.12)';
    octx.beginPath();
    octx.moveTo(x, y);
    octx.quadraticCurveTo(x + lean * 0.35, y - h * 0.55, x + lean, y - h);
    octx.stroke();

    // Bright floodlight specular dew glint on upper third of tallest blades
    if (tone > 0.82) {
      octx.strokeStyle = 'rgba(255, 255, 240, 0.17)';
      octx.lineWidth = 0.58;
      octx.beginPath();
      octx.moveTo(x + lean * 0.6, y - h * 0.62);
      octx.lineTo(x + lean, y - h);
      octx.stroke();
    }
  }

  cachedFgTurfPattern = ctx.createPattern(off, 'repeat');
  return cachedFgTurfPattern;
}

const getPointDepth = FutbolCameraSystem.getPointDepth;
const projectPoint = FutbolCameraSystem.projectPoint;
const getEffectivePerspectiveWeight = FutbolCameraSystem.getEffectivePerspectiveWeight;
const clipSegmentNearPlane = FutbolCameraSystem.clipSegmentNearPlane;
const clipPolygonNearPlane = FutbolCameraSystem.clipPolygonNearPlane;

function traceShieldPath(
  ctx: CanvasRenderingContext2D,
  crestStyle: Club['crestStyle'],
  r: number
): void {
  ctx.beginPath();
  if (crestStyle === 'circle') {
    ctx.arc(0, 0, r, 0, Math.PI * 2);
  } else if (crestStyle === 'diamond') {
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.9, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.9, 0);
    ctx.closePath();
  } else {
    ctx.moveTo(-r * 0.86, -r * 0.92);
    ctx.lineTo(r * 0.86, -r * 0.92);
    ctx.lineTo(r * 0.86, r * 0.06);
    ctx.quadraticCurveTo(r * 0.86, r * 0.74, 0, r);
    ctx.quadraticCurveTo(-r * 0.86, r * 0.74, -r * 0.86, r * 0.06);
    ctx.closePath();
  }
}

export function drawClubCrestCanvas(
  ctx: CanvasRenderingContext2D,
  club: Club,
  cx: number,
  cy: number,
  r: number
): void {
  ctx.save();
  ctx.translate(cx, cy);

  traceShieldPath(ctx, club.crestStyle, r);
  ctx.fillStyle = club.primaryColor;
  ctx.fill();

  ctx.save();
  ctx.clip();

  if (club.kitPattern === 'stripes') {
    ctx.fillStyle = club.secondaryColor;
    for (let x = -r; x <= r; x += r * 0.44) {
      ctx.fillRect(x, -r, r * 0.22, r * 2);
    }
  } else if (club.kitPattern === 'sash') {
    ctx.fillStyle = club.secondaryColor;
    ctx.beginPath();
    ctx.moveTo(-r, -r * 0.3);
    ctx.lineTo(r, r * 0.6);
    ctx.lineTo(r, r * 0.2);
    ctx.lineTo(-r, -r * 0.7);
    ctx.closePath();
    ctx.fill();
  } else if (club.kitPattern === 'diamond') {
    ctx.fillStyle = club.secondaryColor;
    ctx.fillRect(-r, -r * 0.35, r * 2, r * 0.7);
  }

  // Glossy diagonal sheen
  const sheen = ctx.createLinearGradient(-r, -r, r * 0.5, r * 0.5);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
  sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.04)');
  sheen.addColorStop(1, 'rgba(0, 0, 0, 0.22)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-r, -r, r * 2, r * 2);

  // Banner strip
  ctx.fillStyle = 'rgba(2, 6, 23, 0.84)';
  ctx.fillRect(-r, -r * 0.25, r * 2, r * 0.5);
  ctx.restore();

  traceShieldPath(ctx, club.crestStyle, r);
  ctx.lineWidth = Math.max(1.5, r * 0.14);
  ctx.strokeStyle = club.accentColor;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${Math.max(7, Math.round(r * 0.46))}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(club.shortName, 0, 0.6);

  ctx.restore();
}

function drawStadiumAndBoards(
  ctx: CanvasRenderingContext2D,
  state: MatchRuntimeState,
  view: CameraView,
  timeSec: number,
  fellowOpacity: number,
  compactPerf = false
): void {
  const w = view.width;
  const standsH = view.pitchTopY - 30;

  ctx.save();
  ctx.globalAlpha = fellowOpacity;

  const stadium = getStadiumById(state.stadiumId);
  const roofH = Math.max(9, standsH * 0.13);
  const skyCacheKey = `futbol_sky_v2_${Math.round(w)}x${Math.round(view.pitchTopY)}_${state.weather}_${Math.round(roofH)}`;
  const cachedSky = TextureCache.getOrBake(skyCacheKey, w, Math.max(12, view.pitchTopY), (sctx, sw, sh) => {
    const skyGrad = sctx.createLinearGradient(0, 0, 0, sh);
    if (state.weather === 'noche') {
      skyGrad.addColorStop(0, '#020612');
      skyGrad.addColorStop(0.55, '#071124');
      skyGrad.addColorStop(1, '#11223d');
    } else if (state.weather === 'atardecer') {
      skyGrad.addColorStop(0, '#271052');
      skyGrad.addColorStop(0.52, '#9a3412');
      skyGrad.addColorStop(1, '#f59e0b');
    } else if (state.weather === 'lluvia') {
      skyGrad.addColorStop(0, '#060c18');
      skyGrad.addColorStop(1, '#172336');
    } else {
      skyGrad.addColorStop(0, '#040a16');
      skyGrad.addColorStop(0.55, '#0d1a30');
      skyGrad.addColorStop(1, '#1a2c47');
    }
    sctx.fillStyle = skyGrad;
    sctx.fillRect(0, 0, sw, sh);

    const roofGrad = sctx.createLinearGradient(0, 0, 0, roofH + 7);
    roofGrad.addColorStop(0, '#02050e');
    roofGrad.addColorStop(0.65, '#0c1527');
    roofGrad.addColorStop(1, '#1e2c42');
    sctx.fillStyle = roofGrad;
    sctx.fillRect(0, 0, sw, roofH);
  });

  if (cachedSky) {
    ctx.drawImage(cachedSky as CanvasImageSource, 0, 0);
  }

  const baseParallax =
    view.mode === 'broadcast'
      ? (view.camX - PITCH_W * 0.5) * 3.2
      : view.mode === 'pro_3d'
      ? Math.atan2(view.fwdY, view.fwdX) * 240 + (view.spotY - PITCH_H * 0.5) * 2.4
      : Math.atan2(view.fwdY, view.fwdX) * 240;
  const prevParallax = view.blendFrom
    ? view.blendFrom.mode === 'broadcast'
      ? (view.blendFrom.camX - PITCH_W * 0.5) * 3.2
      : view.blendFrom.mode === 'pro_3d'
      ? Math.atan2(view.blendFrom.fwdY, view.blendFrom.fwdX) * 240 +
        (view.blendFrom.spotY - PITCH_H * 0.5) * 2.4
      : Math.atan2(view.blendFrom.fwdY, view.blendFrom.fwdX) * 240
    : baseParallax;
  const camParallax =
    view.blendFrom && view.blendT !== undefined
      ? prevParallax + (baseParallax - prevParallax) * view.blendT
      : baseParallax;

  // Architectural cantilevered roof truss cross-bracing & luminous fascia rim
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 1;
  for (let gx = (-camParallax * 0.15) % 42; gx < w + 42; gx += 42) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx + 21, roofH);
    ctx.moveTo(gx + 21, 0);
    ctx.lineTo(gx, roofH);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(125, 211, 252, 0.34)';
  ctx.fillRect(0, roofH - 1.2, w, 1.8);

  // Subtle distant stadium skyline towers & arena roof lights
  if (!compactPerf && standsH > 46) {
    ctx.save();
    for (let sx = (-camParallax * 0.08) % 85; sx < w + 85; sx += 85) {
      const th = 10 + (Math.abs(Math.floor(sx)) % 14);
      ctx.fillStyle = state.weather === 'soleado' ? 'rgba(15, 23, 42, 0.38)' : 'rgba(2, 6, 23, 0.78)';
      ctx.fillRect(sx, Math.max(0, roofH - th * 0.4), 16, th);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.36)';
      ctx.fillRect(sx + 4, Math.max(1, roofH - th * 0.25), 2, 2);
      ctx.fillRect(sx + 10, Math.max(2, roofH - th * 0.15), 2, 2);
    }
    ctx.restore();
  }

  // Multi-Tier European Stadium Bowl with Upper Deck, Skyboxes, Terraced Stands, Diverse Crowd & Baked Depth Blur
  const bowlH = Math.max(24, Math.ceil(standsH - roofH));
  const tileW = Math.max(960, Math.ceil(w + 180));
  const crowdKey = `futbol_crowd_v3_${tileW}x${bowlH}_${state.homeClub.id}_${state.awayClub.id}_${state.weather}`;
  const cachedBowl = TextureCache.getOrBake(crowdKey, tileW, bowlH, (cctx, cw, ch) => {
    // Deep terraced stadium architectural concrete gradient
    const bowlGrad = cctx.createLinearGradient(0, 0, 0, ch);
    bowlGrad.addColorStop(0, '#070c18');
    bowlGrad.addColorStop(0.22, '#0f182a');
    bowlGrad.addColorStop(0.62, '#182438');
    bowlGrad.addColorStop(1, '#0e1726');
    cctx.fillStyle = bowlGrad;
    cctx.fillRect(0, 0, cw, ch);

    let s = 48271;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };

    const casualColors = [
      '#1e293b',
      '#334155',
      '#475569',
      '#e2e8f0',
      '#cbd5e1',
      '#0f172a',
      '#1e3a8a',
      '#f8fafc',
      '#64748b',
    ];
    const skinTones = ['#f3c9a6', '#e5b28a', '#cf956b', '#a86b43', '#7d4a2b'];

    // Full supporter color palettes (captures red/yellow/blue for ESP, yellow/green/blue for BRA, etc.)
    const homeColors = [
      state.homeClub.primaryColor,
      state.homeClub.primaryColor,
      state.homeClub.secondaryColor,
      state.homeClub.accentColor,
      state.homeClub.shortsColor || state.homeClub.secondaryColor,
    ];
    const awayColors = [
      state.awayClub.primaryColor,
      state.awayClub.primaryColor,
      state.awayClub.secondaryColor,
      state.awayClub.accentColor,
      state.awayClub.shortsColor || state.awayClub.secondaryColor,
    ];

    const pickFanShirt = (isAwaySec: boolean): string => {
      const r = rand();
      if (r < 0.72) {
        const pal = isAwaySec ? awayColors : homeColors;
        return pal[Math.floor(rand() * pal.length)];
      }
      if (r < 0.82) {
        // Visiting/scattered opposite fans for realistic stadium atmosphere
        const pal = isAwaySec ? homeColors : awayColors;
        return pal[Math.floor(rand() * pal.length)];
      }
      return casualColors[Math.floor(rand() * casualColors.length)];
    };

    // Proportionate stadium tiers: Upper Balcony -> Executive Glass Skyboxes -> Illuminated Fascia -> Lower Bowl
    const upperTierH = ch > 62 ? Math.max(10, ch * 0.2) : 0;
    const skyboxH = Math.max(4, ch * 0.12);
    const fasciaH = Math.max(5.5, ch * 0.11);
    const skyboxY = upperTierH;
    const fasciaY = skyboxY + skyboxH;

    // 1. Distant Upper Seating Tier (baked with subtle optical depth-of-field blur!)
    if (upperTierH > 0) {
      cctx.save();
      if ('filter' in cctx) {
        cctx.filter = 'blur(0.75px)';
      }
      const upperRows = Math.max(3, Math.floor(upperTierH / 4.2));
      for (let ur = 0; ur < upperRows; ur++) {
        const uy = 1.5 + (ur / upperRows) * (upperTierH - 2);
        cctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
        cctx.fillRect(0, uy, cw, 1.1);
        for (let x = (ur % 2) * 2; x < cw; x += 4.0) {
          const aisleMod = ((x % 186) + 186) % 186;
          if (aisleMod < 8 || aisleMod > 178) continue;
          const isAwaySec = x > cw * 0.56;
          cctx.fillStyle = pickFanShirt(isAwaySec);
          cctx.fillRect(x, uy + 0.8, 2.7, 3.0);
          cctx.fillStyle = skinTones[Math.floor(rand() * skinTones.length)];
          cctx.beginPath();
          cctx.arc(x + 1.35, uy + 0.6, 0.9, 0, Math.PI * 2);
          cctx.fill();
        }
      }
      cctx.restore();

      // Atmospheric shadow separating upper tier overhang from skyboxes
      const upperFade = cctx.createLinearGradient(0, 0, 0, upperTierH);
      upperFade.addColorStop(0, 'rgba(3, 8, 20, 0.52)');
      upperFade.addColorStop(0.65, 'rgba(14, 24, 44, 0.22)');
      upperFade.addColorStop(1, 'rgba(2, 6, 23, 0.62)');
      cctx.fillStyle = upperFade;
      cctx.fillRect(0, 0, cw, upperTierH);
    }

    // 2. Executive Hospitality Glass Skyboxes
    for (let bx = 6; bx < cw; bx += 46) {
      const lit = rand() > 0.2;
      const boxGrad = cctx.createLinearGradient(0, skyboxY, 0, skyboxY + skyboxH);
      if (lit) {
        boxGrad.addColorStop(0, 'rgba(254, 240, 138, 0.36)');
        boxGrad.addColorStop(0.6, 'rgba(148, 163, 184, 0.22)');
        boxGrad.addColorStop(1, 'rgba(15, 23, 42, 0.88)');
      } else {
        boxGrad.addColorStop(0, 'rgba(15, 23, 42, 0.92)');
        boxGrad.addColorStop(1, 'rgba(2, 6, 23, 0.96)');
      }
      cctx.fillStyle = boxGrad;
      cctx.fillRect(bx, skyboxY + 0.5, 41, skyboxH - 1.2);
      cctx.strokeStyle = 'rgba(148, 163, 184, 0.26)';
      cctx.lineWidth = 0.75;
      cctx.strokeRect(bx, skyboxY + 0.5, 41, skyboxH - 1.2);
      cctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      cctx.fillRect(bx + 13, skyboxY + 0.5, 1, skyboxH - 1.2);
      cctx.fillRect(bx + 27, skyboxY + 0.5, 1, skyboxH - 1.2);
    }

    // 3. Mid-tier concrete gallery fascia + glowing dual-club LED ribbon + draped flags
    cctx.fillStyle = '#070c17';
    cctx.fillRect(0, fasciaY, cw, fasciaH);
    const ribbonGrad = cctx.createLinearGradient(0, fasciaY, cw, fasciaY);
    ribbonGrad.addColorStop(0, state.homeClub.primaryColor);
    ribbonGrad.addColorStop(0.32, state.homeClub.secondaryColor);
    ribbonGrad.addColorStop(0.55, state.homeClub.primaryColor);
    ribbonGrad.addColorStop(0.58, state.awayClub.primaryColor);
    ribbonGrad.addColorStop(0.8, state.awayClub.secondaryColor);
    ribbonGrad.addColorStop(1, state.awayClub.accentColor);
    cctx.fillStyle = ribbonGrad;
    cctx.fillRect(0, fasciaY, cw, 2.0);
    cctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    cctx.fillRect(0, fasciaY, cw, 0.8);
    cctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
    cctx.fillRect(0, fasciaY + fasciaH - 1.0, cw, 1.0);

    // Draped supporter banners & national/club flags along the mid-tier fascia
    for (let fx = 10; fx < cw; fx += 30) {
      const flagW = 19 + (fx % 9);
      const isAway = fx > cw * 0.56 ? rand() > 0.18 : rand() < 0.18;
      const pCol = isAway ? state.awayClub.primaryColor : state.homeClub.primaryColor;
      const sCol = isAway ? state.awayClub.secondaryColor : state.homeClub.secondaryColor;
      const aCol = isAway ? state.awayClub.accentColor : state.homeClub.accentColor;
      cctx.fillStyle = pCol;
      cctx.fillRect(fx, fasciaY + 2.2, flagW, fasciaH - 3.4);
      cctx.fillStyle = sCol;
      cctx.fillRect(fx, fasciaY + fasciaH * 0.42, flagW, Math.max(1.5, fasciaH * 0.26));
      cctx.fillStyle = aCol;
      cctx.fillRect(fx + flagW * 0.4, fasciaY + 2.2, Math.max(2, flagW * 0.18), fasciaH - 3.4);
    }

    // Cantilevered overhang shadow onto top rows of lower bowl
    const overhangShadow = cctx.createLinearGradient(0, fasciaY + fasciaH, 0, fasciaY + fasciaH + 11);
    overhangShadow.addColorStop(0, 'rgba(2, 6, 23, 0.66)');
    overhangShadow.addColorStop(1, 'rgba(2, 6, 23, 0)');
    cctx.fillStyle = overhangShadow;
    cctx.fillRect(0, fasciaY + fasciaH, cw, 11);

    // 4. Dense Terraced Lower-Bowl Seating with Authentic Perspective Scaling & Subtle Background Depth Softening
    const seatRows = ch > 76 ? 13 : ch > 54 ? 10 : ch > 38 ? 8 : 6;
    const startY = fasciaY + fasciaH + 1;
    const wallH = Math.max(4, Math.min(7, ch * 0.08));
    const crowdZoneH = Math.max(10, ch - startY - wallH);

    cctx.save();
    // Subtle photographic bokeh softening on the packed stands (baked once, zero FPS cost!)
    if ('filter' in cctx) {
      cctx.filter = 'blur(0.45px)';
    }

    for (let r = 0; r < seatRows; r++) {
      const depthRatio = r / Math.max(1, seatRows - 1);
      const ry = startY + depthRatio * (crowdZoneH - 3);
      const rowHeight = Math.max(4.2, (crowdZoneH / seatRows) * (0.9 + depthRatio * 0.42));

      // Concrete terrace step shadow
      cctx.fillStyle = 'rgba(2, 6, 23, 0.5)';
      cctx.fillRect(0, ry, cw, 1.3);

      const spacing = 4.1 + depthRatio * 3.0;
      for (let x = (r % 2) * 2.0; x < cw; x += spacing) {
        const aisleMod = ((x % 186) + 186) % 186;
        if (aisleMod < 11.5 || aisleMod > 174.5) continue;

        const jitterX = (rand() - 0.5) * 1.4;
        const jitterY = (rand() - 0.5) * 1.3;
        const px = x + jitterX;
        const py = ry + jitterY;
        const isAwaySection = x > cw * 0.56;
        const roll = rand();
        const shirtColor = pickFanShirt(isAwaySection);

        const sw = (3.3 + depthRatio * 2.4) * (0.88 + rand() * 0.24);
        const sh = rowHeight * (0.74 + rand() * 0.28);

        // Fan torso / shoulders
        cctx.fillStyle = shirtColor;
        cctx.beginPath();
        cctx.roundRect(px - sw * 0.5, py + 1.5, sw, sh, 1.4);
        cctx.fill();

        // Secondary jersey sash/stripe detail
        if (roll < 0.22 && depthRatio > 0.3) {
          cctx.fillStyle = isAwaySection ? state.awayClub.secondaryColor : state.homeClub.secondaryColor;
          cctx.fillRect(px - sw * 0.14, py + 1.5, sw * 0.28, sh);
        }

        // 3D stadium floodlight shoulder shading
        cctx.fillStyle = 'rgba(255, 255, 255, 0.13)';
        cctx.fillRect(px - sw * 0.5, py + 1.5, sw * 0.34, sh * 0.55);
        cctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        cctx.fillRect(px + sw * 0.04, py + 1.5, sw * 0.46, sh);

        // Raised club/national scarf
        if (roll < 0.075 && r > 1) {
          cctx.fillStyle = isAwaySection ? state.awayClub.secondaryColor : state.homeClub.secondaryColor;
          cctx.fillRect(px - sw * 0.78, py - 1.7, sw * 1.56, 1.35);
        }

        // Fan head + hair cap
        const headR = 1.2 + depthRatio * 0.95;
        cctx.fillStyle = skinTones[Math.floor(rand() * skinTones.length)];
        cctx.beginPath();
        cctx.arc(px, py + 0.85, headR, 0, Math.PI * 2);
        cctx.fill();

        const hairRoll = rand();
        cctx.fillStyle =
          hairRoll > 0.28 ? '#0f172a' : hairRoll > 0.1 ? '#713f12' : '#d6d3d1';
        cctx.beginPath();
        cctx.arc(px, py + 0.3, headR * 0.94, Math.PI, Math.PI * 2);
        cctx.fill();
      }
    }

    // Vibrant draped supporter flags resting across crowd blocks (Home & Away colors)
    for (let fx = 34; fx < cw; fx += 96) {
      const fy = startY + crowdZoneH * (0.2 + rand() * 0.52);
      const fw = 24 + rand() * 14;
      const fh = 8.5 + rand() * 5;
      const isAway = fx > cw * 0.56;
      cctx.save();
      cctx.translate(fx, fy);
      cctx.rotate((rand() - 0.5) * 0.24);
      cctx.fillStyle = isAway ? state.awayClub.primaryColor : state.homeClub.primaryColor;
      cctx.fillRect(-fw * 0.5, -fh * 0.5, fw, fh);
      cctx.fillStyle = isAway ? state.awayClub.secondaryColor : state.homeClub.secondaryColor;
      cctx.fillRect(-fw * 0.5, -fh * 0.18, fw, fh * 0.38);
      cctx.fillStyle = isAway ? state.awayClub.accentColor : state.homeClub.accentColor;
      cctx.beginPath();
      cctx.arc(0, 0, Math.min(fw, fh) * 0.26, 0, Math.PI * 2);
      cctx.fill();
      cctx.fillStyle = 'rgba(0,0,0,0.22)';
      cctx.fillRect(-fw * 0.5, -fh * 0.5, fw, fh * 0.22);
      cctx.restore();
    }

    cctx.restore(); // End subtle bokeh blur filter

    // 5. Stepped Concrete Stair Aisles, Illuminated Vomitory Tunnels & Handrails
    for (let ax = 0; ax <= cw; ax += 186) {
      const stairGrad = cctx.createLinearGradient(0, fasciaY, 0, ch);
      stairGrad.addColorStop(0, '#273449');
      stairGrad.addColorStop(0.5, '#3b4a62');
      stairGrad.addColorStop(1, '#52637b');
      cctx.fillStyle = stairGrad;
      cctx.beginPath();
      cctx.moveTo(ax - 6.8, fasciaY + fasciaH);
      cctx.lineTo(ax + 6.8, fasciaY + fasciaH);
      cctx.lineTo(ax + 11.8, ch - wallH);
      cctx.lineTo(ax - 11.8, ch - wallH);
      cctx.closePath();
      cctx.fill();

      const vomH = Math.min(13.5, crowdZoneH * 0.25);
      cctx.fillStyle = '#060a14';
      cctx.fillRect(ax - 6.2, fasciaY + fasciaH, 12.4, vomH);
      const concourseGlow = cctx.createRadialGradient(
        ax,
        fasciaY + fasciaH + vomH * 0.55,
        1,
        ax,
        fasciaY + fasciaH + vomH * 0.55,
        7.5
      );
      concourseGlow.addColorStop(0, 'rgba(253, 224, 71, 0.42)');
      concourseGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
      cctx.fillStyle = concourseGlow;
      cctx.fillRect(ax - 6, fasciaY + fasciaH, 12, vomH);
      cctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
      cctx.lineWidth = 1;
      cctx.strokeRect(ax - 6.2, fasciaY + fasciaH, 12.4, vomH);

      cctx.strokeStyle = 'rgba(15, 23, 42, 0.46)';
      cctx.lineWidth = 1;
      for (let sy = fasciaY + fasciaH + vomH + 2; sy < ch - wallH; sy += 4.2) {
        cctx.beginPath();
        cctx.moveTo(ax - 9.4, sy);
        cctx.lineTo(ax + 9.4, sy);
        cctx.stroke();
      }
      cctx.fillStyle = 'rgba(250, 204, 21, 0.5)';
      cctx.fillRect(ax - 1.1, fasciaY + fasciaH + vomH + 1, 2.2, Math.max(4, crowdZoneH - vomH - 1));
      cctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
      cctx.fillRect(ax - 0.35, fasciaY + fasciaH + vomH + 1, 0.7, Math.max(4, crowdZoneH - vomH - 1));
    }

    // Pitch-side Front Retaining Wall & Stewards in Hi-Vis Vests
    cctx.fillStyle = '#141e30';
    cctx.fillRect(0, ch - wallH, cw, wallH);
    cctx.fillStyle = 'rgba(226, 232, 240, 0.24)';
    cctx.fillRect(0, ch - wallH, cw, 1);
    for (let sx = 44; sx < cw; sx += 93) {
      cctx.fillStyle = sx % 186 === 44 ? '#bef264' : '#fb923c';
      cctx.fillRect(sx - 2.2, ch - wallH - 3.6, 4.4, 4.8);
      cctx.fillStyle = '#e5b28a';
      cctx.beginPath();
      cctx.arc(sx, ch - wallH - 4.7, 1.35, 0, Math.PI * 2);
      cctx.fill();
    }

    // Soft atmospheric night-stadium floodlight haze over the tiers for natural depth separation
    const hazeGrad = cctx.createLinearGradient(0, 0, 0, ch);
    hazeGrad.addColorStop(0, state.weather === 'noche' ? 'rgba(125, 175, 226, 0.32)' : 'rgba(186, 214, 240, 0.24)');
    hazeGrad.addColorStop(0.38, 'rgba(15, 28, 52, 0.18)');
    hazeGrad.addColorStop(0.84, 'rgba(10, 18, 34, 0.12)');
    hazeGrad.addColorStop(1, 'rgba(2, 6, 23, 0.42)');
    cctx.fillStyle = hazeGrad;
    cctx.fillRect(0, 0, cw, ch);
  });

  if (cachedBowl) {
    const isGoalNow = state.phase === 'goal_celebration';
    const crowdPulse = isGoalNow
      ? Math.abs(Math.sin(timeSec * 13.5)) * 2.8
      : state.crowdExcitement > 0.25
      ? Math.sin(timeSec * (8 + state.crowdExcitement * 6)) * (state.crowdExcitement * 1.8)
      : 0;
    const parallaxShift = ((-camParallax * 0.38) % tileW + tileW) % tileW;
    ctx.drawImage(cachedBowl as CanvasImageSource, parallaxShift - tileW, roofH - crowdPulse);
    ctx.drawImage(cachedBowl as CanvasImageSource, parallaxShift, roofH - crowdPulse);

    // Goal celebration stadium flash & celebratory golden flares across upper concourse
    if (isGoalNow && !compactPerf) {
      ctx.save();
      const strobe = 0.08 + Math.abs(Math.sin(timeSec * 10)) * 0.14;
      ctx.fillStyle = `rgba(250, 204, 21, ${strobe})`;
      ctx.fillRect(0, roofH, w, bowlH);
      for (let f = 0; f < 6; f++) {
        const fx = ((f * 197 + 60) % Math.max(120, w));
        const fy = roofH + bowlH * 0.24 + Math.sin(timeSec * 6 + f) * 4;
        const flareR = 16 + Math.sin(timeSec * 14 + f * 2) * 6;
        const fg = ctx.createRadialGradient(fx, fy, 1, fx, fy, flareR);
        fg.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
        fg.addColorStop(0.35, 'rgba(250, 204, 21, 0.45)');
        fg.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(fx, fy, flareR, 0, Math.PI * 2);
        ctx.fill();
      }
      // Rising colored stadium pyro smoke plumes behind the supporters
      const scoringSide = state.goals[state.goals.length - 1]?.team ?? 'home';
      const pyroClub = scoringSide === 'home' ? state.homeClub : state.awayClub;
      for (let p = 0; p < 5; p++) {
        const px = ((p * 230 + 90 + Math.sin(timeSec * 1.4 + p) * 18) % Math.max(160, w));
        const rise = ((timeSec * 14 + p * 17) % 28);
        const py = roofH + bowlH * 0.62 - rise;
        const pr = 14 + rise * 0.65;
        ctx.globalAlpha = Math.max(0.04, (1 - rise / 28) * 0.26);
        ctx.fillStyle = p % 2 === 0 ? pyroClub.primaryColor : pyroClub.secondaryColor;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Subtle high-altitude stadium birds gliding across upper sky in daytime/sunset
    if (!compactPerf && (state.weather === 'soleado' || state.weather === 'atardecer') && roofH > 8) {
      ctx.save();
      ctx.strokeStyle = state.weather === 'atardecer' ? 'rgba(30, 18, 42, 0.55)' : 'rgba(15, 23, 42, 0.45)';
      ctx.lineWidth = 1.1;
      for (let b = 0; b < 3; b++) {
        const bx = ((timeSec * (18 + b * 4.5) + b * 290) % (w + 120)) - 60;
        const by = roofH * 0.45 + 6 + Math.sin(timeSec * 1.8 + b * 2.1) * 4 + b * 3.5;
        const wing = Math.sin(timeSec * 8.5 + b * 2.3) * 2.4;
        ctx.beginPath();
        ctx.moveTo(bx - 4.5, by + wing);
        ctx.quadraticCurveTo(bx - 2, by - 2.2, bx, by);
        ctx.quadraticCurveTo(bx + 2, by - 2.2, bx + 4.5, by + wing);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Lightweight Live Overlay: Waving Dual-Color Supporter Flags & Stadium Camera Flashes
  if (!compactPerf) {
    const flagSpan = 108;
    const flagOff = ((-camParallax * 0.42) % flagSpan + flagSpan) % flagSpan;
    for (let fx = flagOff - flagSpan; fx < w + flagSpan; fx += flagSpan) {
      const idx = Math.abs(Math.floor(fx / flagSpan));
      const fy = roofH + bowlH * (0.44 + (idx % 3) * 0.15);
      const sway = Math.sin(timeSec * (3.8 + state.crowdExcitement * 3.5) + idx * 1.7) * 5;
      const isAway = fx > w * 0.55;
      const primary = isAway ? state.awayClub.primaryColor : state.homeClub.primaryColor;
      const secondary = isAway ? state.awayClub.secondaryColor : state.homeClub.secondaryColor;
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(fx, fy + 6);
      ctx.lineTo(fx + sway * 0.3, fy - 11);
      ctx.stroke();

      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(fx + sway * 0.3, fy - 11);
      ctx.quadraticCurveTo(fx + 8 + sway, fy - 10, fx + 16 + sway, fy - 6.5);
      ctx.lineTo(fx + sway * 0.2, fy - 2);
      ctx.closePath();
      ctx.fill();

      // Center national/club horizontal flag stripe
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.moveTo(fx + sway * 0.26, fy - 8.2);
      ctx.quadraticCurveTo(fx + 8 + sway, fy - 7.6, fx + 15.6 + sway, fy - 5.2);
      ctx.lineTo(fx + 15.2 + sway, fy - 3.6);
      ctx.quadraticCurveTo(fx + 7.5 + sway, fy - 5.2, fx + sway * 0.23, fy - 5.2);
      ctx.closePath();
      ctx.fill();
    }

    // Camera flashes sparking across the packed stands
    const flashCount = state.crowdExcitement > 0.45 ? 10 : 4;
    const flashTick = Math.floor(timeSec * 8);
    for (let f = 0; f < flashCount; f++) {
      const sx = ((f * 197 + flashTick * 89) % Math.max(100, Math.floor(w)));
      const sy = roofH + 8 + ((f * 61 + flashTick * 37) % Math.max(16, bowlH - 12));
      const fg = ctx.createRadialGradient(sx, sy, 0.5, sx, sy, 5.8);
      fg.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      fg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(sx, sy, 5.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4 Overhead Night-Stadium Floodlight Towers with Layered Volumetric Beams & Atmospheric Bloom
  [0.14, 0.38, 0.62, 0.86].forEach((tx, idx) => {
    const fx = w * tx - (state.cameraX - PITCH_W * 0.5) * 0.65;
    ctx.fillStyle = '#091122';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
    ctx.lineWidth = 1;
    ctx.fillRect(fx - 26, 2, 52, roofH + 6);
    ctx.strokeRect(fx - 26, 2, 52, roofH + 6);

    const nightLights = state.weather !== 'soleado' || true;
    const lightIntensity = state.weather === 'soleado' ? 0.48 : 1.0;
    if (nightLights && !compactPerf) {
      // Wide atmospheric stadium spotlight cone descending across stands toward pitch
      const coneSpread = 98 + Math.sin(timeSec * 0.7 + idx) * 6;
      const coneGrad = ctx.createLinearGradient(fx, roofH + 3, fx, standsH + 56);
      coneGrad.addColorStop(0, `rgba(241, 248, 255, ${0.19 * lightIntensity})`);
      coneGrad.addColorStop(0.45, `rgba(186, 230, 253, ${0.075 * lightIntensity})`);
      coneGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(fx - 20, roofH + 3);
      ctx.lineTo(fx + 20, roofH + 3);
      ctx.lineTo(fx + coneSpread, standsH + 56);
      ctx.lineTo(fx - coneSpread, standsH + 56);
      ctx.closePath();
      ctx.fill();

      // Bright floodlight bank bloom halo
      const glow = ctx.createRadialGradient(fx, roofH + 3, 2, fx, roofH + 3, 62);
      glow.addColorStop(0, `rgba(255, 253, 235, ${0.84 * lightIntensity})`);
      glow.addColorStop(0.32, `rgba(219, 234, 254, ${0.34 * lightIntensity})`);
      glow.addColorStop(0.68, `rgba(147, 197, 253, ${0.11 * lightIntensity})`);
      glow.addColorStop(1, 'rgba(147, 197, 253, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(fx - 62, 0, 124, roofH + 64);
    }

    ctx.fillStyle = state.weather === 'soleado' ? '#f1f5f9' : '#fffbeb';
    for (let row = 0; row < 2; row++) {
      for (let b = -18; b <= 18; b += 6) {
        ctx.beginPath();
        ctx.arc(fx + b, roofH + (row === 0 ? 1 : 4.5), state.weather === 'soleado' ? 1.4 : 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Crisp horizontal anamorphic broadcast lens streak + subtle vertical star-flare on floodlights
    if (!compactPerf && state.weather !== 'soleado') {
      ctx.save();
      const streakGrad = ctx.createLinearGradient(fx - 46, roofH + 2.5, fx + 46, roofH + 2.5);
      streakGrad.addColorStop(0, 'rgba(186, 230, 253, 0)');
      streakGrad.addColorStop(0.5, 'rgba(255, 255, 240, 0.65)');
      streakGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
      ctx.strokeStyle = streakGrad;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(fx - 46, roofH + 2.5);
      ctx.lineTo(fx + 46, roofH + 2.5);
      ctx.stroke();

      const vFlareGrad = ctx.createLinearGradient(fx, roofH - 14, fx, roofH + 20);
      vFlareGrad.addColorStop(0, 'rgba(224, 242, 254, 0)');
      vFlareGrad.addColorStop(0.5, 'rgba(255, 253, 235, 0.45)');
      vFlareGrad.addColorStop(1, 'rgba(224, 242, 254, 0)');
      ctx.strokeStyle = vFlareGrad;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(fx, roofH - 14);
      ctx.lineTo(fx, roofH + 20);
      ctx.stroke();
      ctx.restore();
    }
  });

  // Dual Stadium Jumbotrons (Left: Live Scoreboard, Right: Live Event / Atmosphere Board)
  const drawJumbotron = (
    jx: number,
    topText: string,
    bottomText: string,
    accent: string
  ) => {
    const jy = Math.max(roofH + 3, standsH * 0.16);
    const jw = 106;
    const jh = Math.min(34, Math.max(24, standsH * 0.44));
    ctx.save();
    // Subtle outer LED glow halo
    ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.beginPath();
    ctx.roundRect(jx - jw / 2 - 2, jy - 2, jw + 4, jh + 4, 7);
    ctx.fill();

    const jumboGrad = ctx.createLinearGradient(0, jy, 0, jy + jh);
    jumboGrad.addColorStop(0, '#020617');
    jumboGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = jumboGrad;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(jx - jw / 2, jy, jw, jh, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.font = '900 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(topText, jx, jy + jh * 0.35);

    ctx.fillStyle = '#facc15';
    ctx.font = '800 8px sans-serif';
    ctx.fillText(bottomText, jx, jy + jh * 0.72);
    ctx.restore();
  };

  drawJumbotron(
    w * 0.2 - camParallax * 0.22,
    `${state.homeClub.shortName} ${state.homeScore} - ${state.awayScore} ${state.awayClub.shortName}`,
    `${String(state.matchMinute).padStart(2, '0')}'  •  ${state.weather.toUpperCase()}`,
    '#38bdf8'
  );

  const rightJumboTop =
    state.phase === 'goal_celebration'
      ? '¡GOOOOOL!'
      : state.setPiece?.kind === 'penalty'
      ? '¡PENALTI!'
      : state.setPiece?.kind === 'free_kick_direct' ||
        state.setPiece?.kind === 'free_kick_indirect'
      ? 'TIRO LIBRE'
      : stadium.name.toUpperCase();
  const totalPoss = Math.max(
    1,
    state.stats.homePossessionFrames + state.stats.awayPossessionFrames
  );
  const homePossPct = Math.round(
    (state.stats.homePossessionFrames / totalPoss) * 100
  );
  drawJumbotron(
    w * 0.86 - camParallax * 0.22,
    rightJumboTop,
    `POS ${homePossPct}% - ${100 - homePossPct}%`,
    state.phase === 'goal_celebration' ? '#facc15' : '#4ade80'
  );

  // Wide Fluttering Horizontal Club Banner across the center-right stands
  const bw = Math.min(266, w * 0.27);
  const bh = Math.min(36, standsH * 0.5);
  const bx = w * 0.56 - camParallax * 0.24;
  const by = Math.max(roofH + 4, standsH * 0.18);
  const wave = Math.sin(timeSec * 2.6) * 2.2;

  ctx.save();
  ctx.translate(bx, by);
  ctx.beginPath();
  ctx.moveTo(-bw / 2, 0);
  ctx.quadraticCurveTo(0, wave, bw / 2, -wave * 0.5);
  ctx.lineTo(bw / 2, bh - wave * 0.5);
  ctx.quadraticCurveTo(0, bh + wave, -bw / 2, bh);
  ctx.closePath();

  ctx.fillStyle = state.homeClub.primaryColor;
  ctx.fill();
  ctx.save();
  ctx.clip();

  ctx.fillStyle = state.homeClub.secondaryColor;
  ctx.beginPath();
  ctx.moveTo(-bw * 0.2, -4);
  ctx.lineTo(bw * 0.25, -4);
  ctx.lineTo(bw * 0.1, bh + 6);
  ctx.lineTo(-bw * 0.35, bh + 6);
  ctx.closePath();
  ctx.fill();

  const bFold = ctx.createLinearGradient(-bw / 2, 0, bw / 2, 0);
  bFold.addColorStop(0, 'rgba(0,0,0,0.26)');
  bFold.addColorStop(0.28, 'rgba(255,255,255,0.14)');
  bFold.addColorStop(0.6, 'rgba(0,0,0,0.18)');
  bFold.addColorStop(0.85, 'rgba(255,255,255,0.12)');
  bFold.addColorStop(1, 'rgba(0,0,0,0.24)');
  ctx.fillStyle = bFold;
  ctx.fillRect(-bw / 2, -4, bw, bh + 10);

  drawClubCrestCanvas(ctx, state.homeClub, -bw * 0.34, bh * 0.5, Math.min(13.5, bh * 0.36));

  ctx.font = `900 ${Math.max(11, Math.round(bh * 0.44))}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
  ctx.lineWidth = 3;
  const clubLabel = state.homeClub.name.toUpperCase();
  ctx.strokeText(clubLabel, bw * 0.08, bh * 0.52);
  ctx.fillStyle = '#facc15';
  ctx.fillText(clubLabel, bw * 0.08, bh * 0.52);
  ctx.restore();

  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();

  // Metallic Stadium Guardrail & Track Wall
  ctx.fillStyle = '#111a2c';
  ctx.fillRect(0, standsH - 3, w, 6);
  ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
  ctx.fillRect(0, standsH - 4.5, w, 1.5);
  for (let rx = (-camParallax * 0.38) % 26; rx < w + 26; rx += 26) {
    ctx.fillStyle = '#64748b';
    ctx.fillRect(rx, standsH - 4.5, 1.4, 4.5);
  }

  // High-Luminance Illuminated Digital LED Perimeter Display Screens
  const boardY = standsH + 2;
  const boardH = 26;
  const isGoalFlash = state.phase === 'goal_celebration';
  const isSetPieceFlash =
    state.setPiece?.kind === 'penalty' ||
    state.setPiece?.kind === 'free_kick_direct' ||
    state.setPiece?.kind === 'free_kick_indirect';

  // Soft upward atmospheric LED bloom above the screen edge
  if (!compactPerf) {
    const upBloom = ctx.createLinearGradient(0, boardY - 12, 0, boardY);
    upBloom.addColorStop(0, 'rgba(56, 189, 248, 0)');
    upBloom.addColorStop(
      1,
      isGoalFlash
        ? 'rgba(250, 204, 21, 0.24)'
        : isSetPieceFlash
        ? 'rgba(56, 189, 248, 0.26)'
        : 'rgba(56, 189, 248, 0.16)'
    );
    ctx.fillStyle = upBloom;
    ctx.fillRect(0, boardY - 12, w, 12);
  }

  const ledGrad = ctx.createLinearGradient(0, boardY, w, boardY);
  if (isGoalFlash) {
    const pulse = Math.sin(timeSec * 12) > 0;
    ledGrad.addColorStop(0, pulse ? '#b45309' : '#0b1426');
    ledGrad.addColorStop(0.5, pulse ? '#facc15' : '#ca8a04');
    ledGrad.addColorStop(1, pulse ? '#b45309' : '#0b1426');
  } else if (isSetPieceFlash) {
    ledGrad.addColorStop(0, '#071636');
    ledGrad.addColorStop(0.22, '#0369a1');
    ledGrad.addColorStop(0.5, '#0284c7');
    ledGrad.addColorStop(0.78, '#1d4ed8');
    ledGrad.addColorStop(1, '#071636');
  } else {
    ledGrad.addColorStop(0, stadium.ledPrimary);
    ledGrad.addColorStop(0.25, stadium.ledSecondary);
    ledGrad.addColorStop(0.5, stadium.ledPrimary);
    ledGrad.addColorStop(0.75, stadium.ledSecondary);
    ledGrad.addColorStop(1, stadium.ledPrimary);
  }
  ctx.fillStyle = ledGrad;
  ctx.fillRect(0, boardY, w, boardH);

  // Subtle vertical screen luminance curve (brightest in middle of LED panel)
  const ledLumGrad = ctx.createLinearGradient(0, boardY, 0, boardY + boardH);
  ledLumGrad.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
  ledLumGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0.05)');
  ledLumGrad.addColorStop(1, 'rgba(2, 6, 23, 0.34)');
  ctx.fillStyle = ledLumGrad;
  ctx.fillRect(0, boardY, w, boardH);

  // Repeating illuminated LED panels with glowing typography
  const panelSpan = 320;
  const boardMidY = boardY + boardH / 2 + 0.5;
  const animScroll = isGoalFlash ? timeSec * 120 : timeSec * 22;
  const scrollOffset = ((-camParallax * 0.52 - animScroll) % panelSpan + panelSpan) % panelSpan;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, boardY, w, boardH);
  ctx.clip();

  for (let px = scrollOffset - panelSpan; px < w + panelSpan; px += panelSpan) {
    // Luminous diagonal energy light-bars separating LED segments
    ctx.fillStyle = isGoalFlash
      ? 'rgba(255, 255, 255, 0.42)'
      : 'rgba(125, 211, 252, 0.4)';
    [186, 206, 240].forEach((dx, idx) => {
      const sw = idx === 1 ? 15 : 9;
      ctx.beginPath();
      ctx.moveTo(px + dx, boardY + boardH);
      ctx.lineTo(px + dx + 14, boardY);
      ctx.lineTo(px + dx + 14 + sw, boardY);
      ctx.lineTo(px + dx + sw, boardY + boardH);
      ctx.closePath();
      ctx.fill();
    });

    if (isGoalFlash) {
      ctx.font = '900 15px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(2, 6, 23, 0.65)';
      ctx.fillText('★ ¡GOOOOOL! ★', px + 24, boardMidY + 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('★ ¡GOOOOOL! ★', px + 23, boardMidY);
    } else if (state.setPiece?.kind === 'penalty') {
      ctx.font = '900 13.5px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
      ctx.fillText('¡PENALTI DECISIVO!', px + 24, boardMidY + 0.8);
      ctx.fillStyle = '#fef08a';
      ctx.fillText('¡PENALTI DECISIVO!', px + 24, boardMidY);
    } else if (
      state.setPiece?.kind === 'free_kick_direct' ||
      state.setPiece?.kind === 'free_kick_indirect'
    ) {
      ctx.font = '900 13.5px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      // Illuminated LED text halo
      ctx.fillStyle = 'rgba(56, 189, 248, 0.42)';
      ctx.fillText('TIRO LIBRE', px + 24, boardMidY + 0.8);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillText('TIRO LIBRE', px + 24, boardMidY);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillText(`• ${state.homeClub.shortName} vs ${state.awayClub.shortName}`, px + 108, boardMidY + 0.8);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`• ${state.homeClub.shortName} vs ${state.awayClub.shortName}`, px + 108, boardMidY);
    } else {
      ctx.save();
      ctx.translate(px + 22, boardMidY - 0.5);
      const bGrad = ctx.createRadialGradient(-2, -2, 1, 0, 0, 7.5);
      bGrad.addColorStop(0, '#ffffff');
      bGrad.addColorStop(1, '#cbd5e1');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      for (let p = 0; p < 5; p++) {
        const ang = (p * Math.PI * 2) / 5 - Math.PI / 2;
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * 4.5, Math.sin(ang) * 4.5, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.font = '900 13.5px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('FÚTBOL', px + 36, boardMidY);
      ctx.fillStyle = stadium.ledAccent;
      ctx.fillText('PRO', px + 97, boardMidY);
      ctx.font = '800 9.5px sans-serif';
      ctx.fillStyle = 'rgba(224, 242, 254, 0.94)';
      ctx.fillText(stadium.name.toUpperCase(), px + 132, boardMidY);
    }
  }
  ctx.restore();

  // Fine LED diode pixel-matrix scanlines + modular LED cabinet joints
  const ledMatrix = getLedMatrixPattern(ctx);
  if (ledMatrix) {
    ctx.fillStyle = ledMatrix;
    ctx.fillRect(0, boardY, w, boardH);
  }
  const cabSpan = 64;
  const cabOff = ((-camParallax * 0.52) % cabSpan + cabSpan) % cabSpan;
  ctx.fillStyle = 'rgba(2, 6, 23, 0.48)';
  for (let cx = cabOff - cabSpan; cx < w + cabSpan; cx += cabSpan) {
    ctx.fillRect(cx, boardY, 1.25, boardH);
  }

  // Glossy LED glass top specular bevel, subtle floodlight sheen & bottom aluminum frame
  ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
  ctx.fillRect(0, boardY, w, 1.3);
  const ledGlassSheen = ctx.createLinearGradient(0, boardY + 1.3, 0, boardY + 9);
  ledGlassSheen.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
  ledGlassSheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = ledGlassSheen;
  ctx.fillRect(0, boardY + 1.3, w, 7.7);

  ctx.fillStyle = '#020617';
  ctx.fillRect(0, boardY + boardH - 2, w, 2.8);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.fillRect(0, boardY + boardH + 0.8, w, 4.5);

  ctx.restore();
}

function drawPitchGrassAndLines(
  ctx: CanvasRenderingContext2D,
  state: MatchRuntimeState,
  view: CameraView,
  timeSec: number,
  fellowOpacity: number
): void {
  const w = view.width;
  const h = view.height;

  ctx.save();
  ctx.globalAlpha = fellowOpacity;

  // Clip strictly to the pitch area below the LED boards so grass stripes never overlap stands/banners
  ctx.beginPath();
  ctx.rect(0, view.pitchTopY, w, h - view.pitchTopY);
  ctx.clip();

  // Dark stadium perimeter track / synthetic apron outside the pitch
  ctx.fillStyle =
    state.weather === 'noche'
      ? '#0d2611'
      : state.weather === 'lluvia'
      ? '#123316'
      : '#164215';
  ctx.fillRect(0, view.pitchTopY, w, h - view.pitchTopY);

  // Outer mowed green run-off apron around the touchlines
  const apronQuad = clipPolygonNearPlane(
    [
      { x: -10.5, y: -7.5 },
      { x: PITCH_W + 10.5, y: -7.5 },
      { x: PITCH_W + 10.5, y: PITCH_H + 7.5 },
      { x: -10.5, y: PITCH_H + 7.5 },
    ],
    view
  );
  if (apronQuad.length >= 3) {
    ctx.fillStyle =
      state.weather === 'noche'
        ? '#174210'
        : state.weather === 'lluvia'
        ? '#1d5314'
        : '#236916';
    ctx.beginPath();
    apronQuad.forEach((pt, idx) => {
      const proj = projectPoint(pt.x, pt.y, 0, view);
      if (idx === 0) ctx.moveTo(proj.sx, proj.sy);
      else ctx.lineTo(proj.sx, proj.sy);
    });
    ctx.closePath();
    ctx.fill();
  }

  // Alternating mowed grass stripes in perspective with distinct directional reflectance
  const stadiumCfg = getStadiumById(state.stadiumId);
  const stripeCount = stadiumCfg.grassPattern === 'bold_stripes' ? 14 : 18;
  const stripeW = PITCH_W / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    const x1 = i * stripeW;
    const x2 = (i + 1) * stripeW;
    const clippedQuad = clipPolygonNearPlane(
      [
        { x: x1, y: 0 },
        { x: x2, y: 0 },
        { x: x2, y: PITCH_H },
        { x: x1, y: PITCH_H },
      ],
      view
    );
    if (clippedQuad.length < 3) continue;

    const isLightStripe = i % 2 === 1;
    const baseHex =
      state.weather === 'noche'
        ? isLightStripe
          ? '#3b6d2c'
          : '#2d5721'
        : state.weather === 'atardecer'
        ? isLightStripe
          ? '#52852f'
          : '#406c23'
        : state.weather === 'lluvia'
        ? isLightStripe
          ? '#356d2c'
          : '#285622'
        : stadiumCfg.turfTint === 'emerald'
        ? isLightStripe
          ? '#387e35'
          : '#2a6629'
        : stadiumCfg.turfTint === 'deep'
        ? isLightStripe
          ? '#3e732c'
          : '#2f5c22'
        : isLightStripe
        ? '#467d31'
        : '#366626';

    ctx.beginPath();
    clippedQuad.forEach((pt, idx) => {
      const proj = projectPoint(pt.x, pt.y, 0, view);
      if (idx === 0) ctx.moveTo(proj.sx, proj.sy);
      else ctx.lineTo(proj.sx, proj.sy);
    });
    ctx.closePath();
    ctx.fillStyle = baseHex;
    ctx.fill();

    // Directional mowed-blade light reflectance (cached per frame geometry so 20 stripes share 2 gradients)
    const sheenTop = Math.round(view.pitchTopY);
    const sheenKey = `sheen:${isLightStripe ? 'L' : 'D'}:${sheenTop}:${h}`;
    const sheenGrad = futbolGradCache.get(ctx, sheenKey, (c) => {
      const g = c.createLinearGradient(0, sheenTop, 0, h);
      if (isLightStripe) {
        g.addColorStop(0, 'rgba(218, 252, 184, 0.14)');
        g.addColorStop(0.45, 'rgba(218, 252, 184, 0.06)');
        g.addColorStop(1, 'rgba(18, 46, 14, 0.05)');
      } else {
        g.addColorStop(0, 'rgba(10, 32, 10, 0.09)');
        g.addColorStop(0.5, 'rgba(12, 34, 12, 0.03)');
        g.addColorStop(1, 'rgba(180, 232, 148, 0.05)');
      }
      return g;
    });
    ctx.fillStyle = sheenGrad;
    ctx.fill();
  }

  // Subtle horizontal cross-mow bands for European stadium checkerboard grass sheen
  const crossBandCount = stadiumCfg.grassPattern === 'checkerboard' ? 12 : 10;
  const bandH = PITCH_H / crossBandCount;
  for (let j = 0; j < crossBandCount; j += 2) {
    const y1 = j * bandH;
    const y2 = (j + 1) * bandH;
    const bandQuad = clipPolygonNearPlane(
      [
        { x: 0, y: y1 },
        { x: PITCH_W, y: y1 },
        { x: PITCH_W, y: y2 },
        { x: 0, y: y2 },
      ],
      view
    );
    if (bandQuad.length < 3) continue;
    ctx.fillStyle =
      stadiumCfg.grassPattern === 'checkerboard'
        ? 'rgba(235, 250, 185, 0.075)'
        : state.weather === 'noche'
        ? 'rgba(235, 250, 185, 0.032)'
        : 'rgba(235, 250, 185, 0.045)';
    ctx.beginPath();
    bandQuad.forEach((pt, idx) => {
      const proj = projectPoint(pt.x, pt.y, 0, view);
      if (idx === 0) ctx.moveTo(proj.sx, proj.sy);
      else ctx.lineTo(proj.sx, proj.sy);
    });
    ctx.closePath();
    ctx.fill();
  }

  // Multi-scale procedural 3D grass blade texture (full pitch + dual-band close-up foreground depth)
  const grain = getTurfGrainPattern(ctx);
  if (grain) {
    ctx.fillStyle = grain;
    ctx.fillRect(0, view.pitchTopY, w, h - view.pitchTopY);
  }
  const fgGrain = getForegroundTurfPattern(ctx);
  if (fgGrain && view.mode !== 'broadcast') {
    const pitchHScreen = h - view.pitchTopY;
    const midTop = view.pitchTopY + pitchHScreen * 0.34;
    ctx.save();
    ctx.globalAlpha *= 0.58;
    ctx.fillStyle = fgGrain;
    ctx.fillRect(0, midTop, w, h - midTop);
    // Ultra-crisp lush close-up grass carpet in the lower foreground near the camera
    const nearTop = view.pitchTopY + pitchHScreen * 0.64;
    ctx.globalAlpha = fellowOpacity * 0.92;
    ctx.fillRect(0, nearTop, w, h - nearTop);
    ctx.restore();
  }

  // Rich colored LED board ambient light reflection onto the far perimeter apron & turf
  const ledBounceH = 38;
  const pitchTopInt = Math.round(view.pitchTopY);
  const bounceMode =
    state.phase === 'goal_celebration'
      ? 'g'
      : state.setPiece?.kind === 'free_kick_direct' ||
        state.setPiece?.kind === 'free_kick_indirect' ||
        state.setPiece?.kind === 'penalty'
      ? 's'
      : 'n';
  const ledBounce = futbolGradCache.get(ctx, `ledB:${pitchTopInt}:${bounceMode}`, (c) => {
    const g = c.createLinearGradient(0, pitchTopInt, 0, pitchTopInt + ledBounceH);
    const bounceCol =
      bounceMode === 'g'
        ? 'rgba(250, 204, 21, 0.28)'
        : bounceMode === 's'
        ? 'rgba(56, 189, 248, 0.24)'
        : 'rgba(56, 189, 248, 0.16)';
    g.addColorStop(0, bounceCol);
    g.addColorStop(0.45, 'rgba(56, 189, 248, 0.05)');
    g.addColorStop(1, 'rgba(56, 189, 248, 0)');
    return g;
  });
  ctx.fillStyle = ledBounce;
  ctx.fillRect(0, view.pitchTopY, w, ledBounceH);

  // Soft stadium atmospheric depth mist receding toward the far touchline & background stands
  const pitchScreenH = h - view.pitchTopY;
  const mistHInt = Math.round(pitchScreenH * 0.42);
  const mistGrad = futbolGradCache.get(ctx, `mist:${state.weather}:${pitchTopInt}:${mistHInt}`, (c) => {
    const g = c.createLinearGradient(0, pitchTopInt, 0, pitchTopInt + mistHInt);
    if (state.weather === 'noche') {
      g.addColorStop(0, 'rgba(186, 224, 255, 0.22)');
      g.addColorStop(0.35, 'rgba(148, 198, 242, 0.09)');
      g.addColorStop(1, 'rgba(148, 198, 242, 0)');
    } else if (state.weather === 'atardecer') {
      g.addColorStop(0, 'rgba(253, 186, 116, 0.18)');
      g.addColorStop(0.4, 'rgba(253, 186, 116, 0.06)');
      g.addColorStop(1, 'rgba(253, 186, 116, 0)');
    } else {
      g.addColorStop(0, 'rgba(224, 242, 254, 0.16)');
      g.addColorStop(0.38, 'rgba(224, 242, 254, 0.05)');
      g.addColorStop(1, 'rgba(224, 242, 254, 0)');
    }
    return g;
  });
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, view.pitchTopY, w, pitchScreenH * 0.42);

  // Depth perspective lighting gradient + subtle stadium roof shadow falloff in day/sunset
  const depthGrad = futbolGradCache.get(ctx, `depth:${state.weather === 'noche' ? 'n' : 'd'}:${pitchTopInt}:${h}`, (c) => {
    const g = c.createLinearGradient(0, pitchTopInt, 0, h);
    g.addColorStop(0, state.weather === 'noche' ? 'rgba(186, 214, 232, 0.12)' : 'rgba(232, 245, 215, 0.12)');
    g.addColorStop(0.18, 'rgba(255, 255, 255, 0.02)');
    g.addColorStop(0.6, 'rgba(0, 0, 0, 0)');
    g.addColorStop(1, 'rgba(6, 18, 6, 0.26)');
    return g;
  });
  ctx.fillStyle = depthGrad;
  ctx.fillRect(0, view.pitchTopY, w, h - view.pitchTopY);

  if (state.weather === 'soleado' || state.weather === 'atardecer') {
    const roofShadowH = (h - view.pitchTopY) * (state.weather === 'atardecer' ? 0.32 : 0.2);
    const roofHInt = Math.round(roofShadowH);
    const roofShade = futbolGradCache.get(ctx, `roof:${state.weather}:${pitchTopInt}:${roofHInt}`, (c) => {
      const g = c.createLinearGradient(0, pitchTopInt, 0, pitchTopInt + roofHInt);
      g.addColorStop(0, state.weather === 'atardecer' ? 'rgba(12, 18, 34, 0.24)' : 'rgba(10, 26, 12, 0.16)');
      g.addColorStop(0.72, state.weather === 'atardecer' ? 'rgba(12, 18, 34, 0.11)' : 'rgba(10, 26, 12, 0.06)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      return g;
    });
    ctx.fillStyle = roofShade;
    ctx.fillRect(0, view.pitchTopY, w, roofShadowH);
  }

  // Subtle mowed & stamped center-circle broadcast medallion
  if (getPointDepth(PITCH_W * 0.5, PITCH_H * 0.5, view) > 2.5) {
    const midP = projectPoint(PITCH_W * 0.5, PITCH_H * 0.5, 0, view);
    const ms = midP.scale;
    ctx.save();
    ctx.globalAlpha *= 0.16;
    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = Math.max(1.2, 2.2 * ms);
    ctx.beginPath();
    ctx.ellipse(midP.sx, midP.sy, 26 * ms, 15 * ms, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Inner compass ring & subtle 4-point star mowed sheen
    ctx.lineWidth = Math.max(0.8, 1.15 * ms);
    ctx.beginPath();
    ctx.ellipse(midP.sx, midP.sy, 17 * ms, 9.8 * ms, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(254, 249, 195, 0.45)';
    ctx.beginPath();
    ctx.moveTo(midP.sx, midP.sy - 13 * ms);
    ctx.lineTo(midP.sx + 4.5 * ms, midP.sy - 2.6 * ms);
    ctx.lineTo(midP.sx + 21 * ms, midP.sy);
    ctx.lineTo(midP.sx + 4.5 * ms, midP.sy + 2.6 * ms);
    ctx.lineTo(midP.sx, midP.sy + 13 * ms);
    ctx.lineTo(midP.sx - 4.5 * ms, midP.sy + 2.6 * ms);
    ctx.lineTo(midP.sx - 21 * ms, midP.sy);
    ctx.lineTo(midP.sx - 4.5 * ms, midP.sy - 2.6 * ms);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 3D Perspective Behind-Goal Broadcast Sponsor Carpets (authentic Champions League look)
  const carpetDefs = [
    { x1: -4.2, x2: -1.1, y1: GOAL_Y_MIN - 8.5, y2: GOAL_Y_MIN - 2.4, col: stadiumCfg.ledPrimary, acc: stadiumCfg.ledAccent },
    { x1: -4.2, x2: -1.1, y1: GOAL_Y_MAX + 2.4, y2: GOAL_Y_MAX + 8.5, col: stadiumCfg.ledSecondary, acc: '#facc15' },
    { x1: PITCH_W + 1.1, x2: PITCH_W + 4.2, y1: GOAL_Y_MIN - 8.5, y2: GOAL_Y_MIN - 2.4, col: stadiumCfg.ledSecondary, acc: '#facc15' },
    { x1: PITCH_W + 1.1, x2: PITCH_W + 4.2, y1: GOAL_Y_MAX + 2.4, y2: GOAL_Y_MAX + 8.5, col: stadiumCfg.ledPrimary, acc: stadiumCfg.ledAccent },
  ];
  for (let ci = 0; ci < carpetDefs.length; ci++) {
    const cd = carpetDefs[ci];
    const quad = clipPolygonNearPlane(
      [
        { x: cd.x1, y: cd.y1 },
        { x: cd.x2, y: cd.y1 },
        { x: cd.x2, y: cd.y2 },
        { x: cd.x1, y: cd.y2 },
      ],
      view
    );
    if (quad.length < 3) continue;
    ctx.save();
    ctx.globalAlpha *= 0.68;
    ctx.beginPath();
    quad.forEach((pt, idx) => {
      const pr = projectPoint(pt.x, pt.y, 0, view);
      if (idx === 0) ctx.moveTo(pr.sx, pr.sy);
      else ctx.lineTo(pr.sx, pr.sy);
    });
    ctx.closePath();
    ctx.fillStyle = cd.col;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Crisp inner accent stripe on carpet
    const midX = (cd.x1 + cd.x2) * 0.5;
    const midY = (cd.y1 + cd.y2) * 0.5;
    if (getPointDepth(midX, midY, view) > 2.4) {
      const mp = projectPoint(midX, midY, 0, view);
      ctx.fillStyle = cd.acc;
      ctx.beginPath();
      ctx.ellipse(mp.sx, mp.sy, Math.max(2, 4.2 * mp.scale), Math.max(1.2, 1.9 * mp.scale), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Authentic worn turf, sandy goalkeeper patches & cleat-scuff wear inside penalty boxes, 6-yard areas & center circle
  [
    [2.8, PITCH_H * 0.5, 31, 18, 0.3],
    [PITCH_W - 2.8, PITCH_H * 0.5, 31, 18, 0.3],
    [PENALTY_SPOT_DIST, PITCH_H * 0.5, 13, 7.5, 0.24],
    [PITCH_W - PENALTY_SPOT_DIST, PITCH_H * 0.5, 13, 7.5, 0.24],
    [PENALTY_BOX_DEPTH - 2.2, PITCH_H * 0.5, 22, 13, 0.16],
    [PITCH_W - PENALTY_BOX_DEPTH + 2.2, PITCH_H * 0.5, 22, 13, 0.16],
    [PITCH_W * 0.5, PITCH_H * 0.5, 18, 10.5, 0.2],
  ].forEach(([gx, gy, rx, ry, wearAlpha], wIdx) => {
    if (getPointDepth(gx, gy, view) < 2.2) return;
    const gp = projectPoint(gx, gy, 0, view);
    const wearGrad = ctx.createRadialGradient(
      gp.sx,
      gp.sy,
      1.5,
      gp.sx,
      gp.sy,
      rx * gp.scale
    );
    wearGrad.addColorStop(0, `rgba(92, 76, 36, ${wearAlpha})`);
    wearGrad.addColorStop(0.48, `rgba(74, 66, 28, ${wearAlpha * 0.52})`);
    wearGrad.addColorStop(1, 'rgba(72, 62, 28, 0)');
    ctx.fillStyle = wearGrad;
    ctx.beginPath();
    ctx.ellipse(gp.sx, gp.sy, rx * gp.scale, ry * gp.scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle organic cleat divot scuffs in high-traffic penalty & goalmouth zones
    if (wIdx < 4 && gp.scale > 0.34) {
      ctx.fillStyle = 'rgba(52, 41, 19, 0.24)';
      for (let d = 0; d < 10; d++) {
        const dx = (((d * 19 + wIdx * 13) % 28) - 14) * gp.scale;
        const dy = (((d * 11 + wIdx * 7) % 16) - 8) * gp.scale;
        ctx.fillRect(gp.sx + dx, gp.sy + dy, 2.0 * gp.scale, 0.9 * gp.scale);
      }
    }
  });

  // Painted Technical Areas, Glass Team Dugouts, Pacing Head Coaches & Warming-Up Subs
  [
    { x: PITCH_W * 0.36, club: state.homeClub, dir: 1 },
    { x: PITCH_W * 0.64, club: state.awayClub, dir: -1 },
  ].forEach(({ x, club, dir }, tIdx) => {
    // White painted technical area box in front of dugout
    const taEdges: Array<[number, number, number, number]> = [
      [x - 5.2, -3.1, x + 5.2, -3.1],
      [x + 5.2, -3.1, x + 5.2, -0.9],
      [x + 5.2, -0.9, x - 5.2, -0.9],
      [x - 5.2, -0.9, x - 5.2, -3.1],
    ];
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([4, 3]);
    taEdges.forEach(([ax1, ay1, ax2, ay2]) => {
      const cl = clipSegmentNearPlane(ax1, ay1, ax2, ay2, view);
      if (!cl) return;
      const a = projectPoint(cl[0], cl[1], 0, view);
      const b = projectPoint(cl[2], cl[3], 0, view);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    });
    ctx.restore();

    if (getPointDepth(x, -4.4, view) < 3.0) return;
    const p1 = projectPoint(x - 5.2, -4.4, 0, view);
    const p2 = projectPoint(x + 5.2, -4.4, 0, view);
    if (p2.sx <= p1.sx) return;
    const canopyH = 14 * p1.scale;

    // Dugout shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fillRect(p1.sx + 2, p1.sy - 1.5, p2.sx - p1.sx, 4 * p1.scale);

    // Smoked glass dugout canopy + metallic frame
    const dgGrad = ctx.createLinearGradient(0, p1.sy - canopyH, 0, p1.sy);
    dgGrad.addColorStop(0, 'rgba(15, 23, 42, 0.92)');
    dgGrad.addColorStop(1, 'rgba(30, 41, 59, 0.78)');
    ctx.fillStyle = dgGrad;
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(p1.sx, p1.sy - canopyH, p2.sx - p1.sx, canopyH, 2.5);
    ctx.fill();
    ctx.stroke();

    // Club color fascia stripe on canopy roof
    ctx.fillStyle = club.primaryColor;
    ctx.fillRect(p1.sx, p1.sy - canopyH, p2.sx - p1.sx, 3.2 * p1.scale);

    // Seated substitutes inside dugout
    for (let sIdx = 0; sIdx < 5; sIdx++) {
      const sx = p1.sx + ((p2.sx - p1.sx) * (sIdx + 1)) / 6;
      ctx.fillStyle = sIdx % 2 === 0 ? club.primaryColor : '#facc15'; // training bib
      ctx.fillRect(sx - 2.1 * p1.scale, p1.sy - 6.5 * p1.scale, 4.2 * p1.scale, 5.2 * p1.scale);
      ctx.fillStyle = '#e5b894';
      ctx.beginPath();
      ctx.arc(sx, p1.sy - 8 * p1.scale, 1.8 * p1.scale, 0, Math.PI * 2);
      ctx.fill();
    }

    // Animated Head Coach pacing in technical area
    const coachX = x + Math.sin(timeSec * 0.9 + tIdx * 2.4) * 3.1;
    const coachY = -2.0;
    if (getPointDepth(coachX, coachY, view) >= 2.6) {
      const cp = projectPoint(coachX, coachY, 0, view);
      const gesture = Math.sin(timeSec * 4.5 + tIdx) * 2.2 * cp.scale;
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(cp.sx, cp.sy, 3.4 * cp.scale, 1.5 * cp.scale, 0, 0, Math.PI * 2);
      ctx.fill();
      // Suit coat & trousers
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cp.sx - 2.3 * cp.scale, cp.sy - 9.5 * cp.scale, 4.6 * cp.scale, 8.8 * cp.scale);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(cp.sx - 0.8 * cp.scale, cp.sy - 9.2 * cp.scale, 1.6 * cp.scale, 3.2 * cp.scale);
      // Gesturing arm
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(1.2, 1.8 * cp.scale);
      ctx.beginPath();
      ctx.moveTo(cp.sx + dir * 2 * cp.scale, cp.sy - 8 * cp.scale);
      ctx.lineTo(cp.sx + dir * 5.2 * cp.scale, cp.sy - 8.5 * cp.scale + gesture);
      ctx.stroke();
      // Head
      ctx.fillStyle = '#e2b48d';
      ctx.beginPath();
      ctx.arc(cp.sx, cp.sy - 11.4 * cp.scale, 2.1 * cp.scale, 0, Math.PI * 2);
      ctx.fill();
    }

    // Warming-up substitute jogging along sideline beyond the dugout
    const warmBaseX = tIdx === 0 ? PITCH_W * 0.21 : PITCH_W * 0.79;
    const warmX = warmBaseX + Math.sin(timeSec * 1.3 + tIdx) * 5.2;
    const warmY = -3.0;
    if (getPointDepth(warmX, warmY, view) >= 2.6) {
      const wp = projectPoint(warmX, warmY, 0, view);
      const bob = Math.abs(Math.sin(timeSec * 7 + tIdx)) * 1.6 * wp.scale;
      ctx.fillStyle = 'rgba(0,0,0,0.24)';
      ctx.beginPath();
      ctx.ellipse(wp.sx, wp.sy, 3 * wp.scale, 1.3 * wp.scale, 0, 0, Math.PI * 2);
      ctx.fill();
      // Fluorescent training bib
      ctx.fillStyle = tIdx === 0 ? '#a3e635' : '#fb923c';
      ctx.fillRect(wp.sx - 2.1 * wp.scale, wp.sy - 8.5 * wp.scale - bob, 4.2 * wp.scale, 5.2 * wp.scale);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(wp.sx - 1.8 * wp.scale, wp.sy - 3.6 * wp.scale - bob, 3.6 * wp.scale, 3.4 * wp.scale);
      ctx.fillStyle = '#d9a47b';
      ctx.beginPath();
      ctx.arc(wp.sx, wp.sy - 10.3 * wp.scale - bob, 1.9 * wp.scale, 0, Math.PI * 2);
      ctx.fill();
    }
    // Drinks cooler crate beside team dugout
    const coolerX = x + dir * 6.0;
    if (getPointDepth(coolerX, -3.5, view) >= 2.6) {
      const clp = projectPoint(coolerX, -3.5, 0, view);
      const sc = clp.scale;
      ctx.fillStyle = club.primaryColor;
      ctx.fillRect(clp.sx - 2.4 * sc, clp.sy - 3.6 * sc, 4.8 * sc, 3.6 * sc);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(clp.sx - 2.6 * sc, clp.sy - 4.3 * sc, 5.2 * sc, 1.1 * sc);
      // Tiny water bottle tops
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(clp.sx - 1.6 * sc, clp.sy - 5.2 * sc, 1.1 * sc, 1.1 * sc);
      ctx.fillRect(clp.sx + 0.5 * sc, clp.sy - 5.2 * sc, 1.1 * sc, 1.1 * sc);
    }
  });

  // Center Players' Tunnel Entrance (retractable corrugated canopy + warm illuminated arch behind halfway line)
  if (getPointDepth(PITCH_W * 0.5, -5.2, view) >= 2.8) {
    const tL = projectPoint(PITCH_W * 0.5 - 3.1, -5.2, 0, view);
    const tR = projectPoint(PITCH_W * 0.5 + 3.1, -5.2, 0, view);
    if (tR.sx > tL.sx) {
      const tw = tR.sx - tL.sx;
      const th = 16.5 * tL.scale;
      const tx = tL.sx;
      const ty = tL.sy - th;
      ctx.save();
      // Tunnel floor carpet extending toward touchline
      const carpetFrontL = projectPoint(PITCH_W * 0.5 - 2.3, -3.5, 0, view);
      const carpetFrontR = projectPoint(PITCH_W * 0.5 + 2.3, -3.5, 0, view);
      ctx.fillStyle = state.homeClub.primaryColor;
      ctx.globalAlpha *= 0.65;
      ctx.beginPath();
      ctx.moveTo(tL.sx + tw * 0.12, tL.sy);
      ctx.lineTo(tR.sx - tw * 0.12, tR.sy);
      ctx.lineTo(carpetFrontR.sx, carpetFrontR.sy);
      ctx.lineTo(carpetFrontL.sx, carpetFrontL.sy);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = fellowOpacity;

      // Dark recessed tunnel interior + warm concourse depth glow
      const tunBg = ctx.createLinearGradient(0, ty, 0, tL.sy);
      tunBg.addColorStop(0, '#020617');
      tunBg.addColorStop(0.55, '#0f172a');
      tunBg.addColorStop(1, 'rgba(251, 191, 36, 0.32)');
      ctx.fillStyle = tunBg;
      ctx.beginPath();
      ctx.roundRect(tx, ty, tw, th, [6 * tL.scale, 6 * tL.scale, 0, 0]);
      ctx.fill();

      // Retractable accordion tunnel ribs
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.36)';
      ctx.lineWidth = Math.max(0.9, 1.15 * tL.scale);
      for (let rib = 1; rib <= 3; rib++) {
        const inset = rib * 1.4 * tL.scale;
        ctx.beginPath();
        ctx.roundRect(tx + inset, ty + inset * 0.7, Math.max(2, tw - inset * 2), Math.max(2, th - inset * 0.7), [4 * tL.scale, 4 * tL.scale, 0, 0]);
        ctx.stroke();
      }
      // Illuminated club fascia arch header
      ctx.strokeStyle = state.homeClub.accentColor || '#facc15';
      ctx.lineWidth = Math.max(1.2, 1.7 * tL.scale);
      ctx.beginPath();
      ctx.roundRect(tx, ty, tw, th, [6 * tL.scale, 6 * tL.scale, 0, 0]);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Pitch-Side VAR Review Monitor Booth beside Fourth Official
  if (getPointDepth(PITCH_W * 0.5 - 6.6, -3.2, view) >= 2.6) {
    const vp = projectPoint(PITCH_W * 0.5 - 6.6, -3.2, 0, view);
    const sc = vp.scale;
    const isVarActive =
      state.cinematic !== null &&
      (state.cinematic.type === 'penalty_prep' ||
        state.cinematic.type === 'red_card' ||
        state.cinematic.type === 'yellow_card' ||
        state.cinematic.type === 'double_yellow_card' ||
        state.cinematic.type === 'offside');
    ctx.save();
    // Pedestal shadow & stand
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(vp.sx, vp.sy, 3.2 * sc, 1.4 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillRect(vp.sx - 0.85 * sc, vp.sy - 7.4 * sc, 1.7 * sc, 7.4 * sc);
    // Weatherproof VAR hood housing
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = isVarActive ? '#facc15' : 'rgba(148, 163, 184, 0.65)';
    ctx.lineWidth = Math.max(0.9, 1.1 * sc);
    ctx.beginPath();
    ctx.roundRect(vp.sx - 3.3 * sc, vp.sy - 11.4 * sc, 6.6 * sc, 4.6 * sc, 1.2 * sc);
    ctx.fill();
    ctx.stroke();
    // Illuminated VAR monitor screen
    ctx.fillStyle = isVarActive
      ? Math.sin(timeSec * 10) > 0
        ? '#facc15'
        : '#38bdf8'
      : '#0284c7';
    ctx.fillRect(vp.sx - 2.4 * sc, vp.sy - 10.6 * sc, 4.8 * sc, 3.0 * sc);
    if (sc > 0.42) {
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.max(4, Math.round(2.4 * sc))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('VAR', vp.sx, vp.sy - 9.1 * sc);
    }
    ctx.restore();
  }

  // Broadcast Sideline Rail Tracking Camera (rolls smoothly along far touchline following ball X!)
  const railClip = clipSegmentNearPlane(14, -1.18, PITCH_W - 14, -1.18, view);
  if (railClip) {
    const rA = projectPoint(railClip[0], railClip[1], 0, view);
    const rB = projectPoint(railClip[2], railClip[3], 0, view);
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.38)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(rA.sx, rA.sy);
    ctx.lineTo(rB.sx, rB.sy);
    ctx.stroke();
    const dollyX = Math.max(15, Math.min(PITCH_W - 15, state.ball.x));
    if (getPointDepth(dollyX, -1.18, view) >= 2.2) {
      const dp = projectPoint(dollyX, -1.18, 0, view);
      const sc = dp.scale;
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath();
      ctx.ellipse(dp.sx, dp.sy + 0.6 * sc, 3.4 * sc, 1.2 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(dp.sx - 2.6 * sc, dp.sy - 2.6 * sc, 5.2 * sc, 2.2 * sc);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(dp.sx - 1.8 * sc, dp.sy - 4.8 * sc, 3.6 * sc, 2.4 * sc);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(dp.sx + 1.1 * sc, dp.sy - 4.2 * sc, Math.max(0.8, 0.85 * sc), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Fourth Official at halfway touchline with glowing electronic substitution board
  if (getPointDepth(PITCH_W * 0.5, -2.8, view) >= 2.6) {
    const fop = projectPoint(PITCH_W * 0.5, -2.8, 0, view);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(fop.sx, fop.sy, 3.1 * fop.scale, 1.4 * fop.scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(fop.sx - 2 * fop.scale, fop.sy - 8.6 * fop.scale, 4 * fop.scale, 8 * fop.scale);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(fop.sx - 2 * fop.scale, fop.sy - 8.6 * fop.scale, 4 * fop.scale, 4.4 * fop.scale);
    ctx.fillStyle = '#e5b894';
    ctx.beginPath();
    ctx.arc(fop.sx, fop.sy - 10.5 * fop.scale, 1.9 * fop.scale, 0, Math.PI * 2);
    ctx.fill();

    // Electronic LED substitution/added-time board
    const showingSub =
      state.eventCalloutTimer > 0 &&
      (state.eventCalloutText.startsWith('CAMBIO') || state.inAddedTime);
    if (showingSub) {
      const bx = fop.sx + 3.2 * fop.scale;
      const by = fop.sy - 13.5 * fop.scale;
      ctx.fillStyle = '#020617';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1;
      ctx.fillRect(bx, by, 6.2 * fop.scale, 4.2 * fop.scale);
      ctx.strokeRect(bx, by, 6.2 * fop.scale, 4.2 * fop.scale);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(bx + 1 * fop.scale, by + 1 * fop.scale, 1.8 * fop.scale, 2.2 * fop.scale);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(bx + 3.4 * fop.scale, by + 1 * fop.scale, 1.8 * fop.scale, 2.2 * fop.scale);
    }
  }

  // Pitch-side Broadcast TV Cameras & Seated Media Operators behind both goal lines
  [
    { x: -5.2, y: PITCH_H * 0.24 },
    { x: -5.2, y: PITCH_H * 0.76 },
    { x: PITCH_W + 5.2, y: PITCH_H * 0.24 },
    { x: PITCH_W + 5.2, y: PITCH_H * 0.76 },
  ].forEach(({ x, y }, idx) => {
    if (getPointDepth(x, y, view) < 2.8) return;
    const cp = projectPoint(x, y, 0, view);
    const sc = cp.scale;
    const aimSign = x < 0 ? 1 : -1;
    // Seated media camera operator behind tripod (wearing high-vis broadcast vest)
    const opX = cp.sx - aimSign * 4.2 * sc;
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath();
    ctx.ellipse(opX, cp.sy, 2.8 * sc, 1.2 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(opX - 1.8 * sc, cp.sy - 4.2 * sc, 3.6 * sc, 4.0 * sc);
    ctx.fillStyle = idx % 2 === 0 ? '#f97316' : '#84cc16';
    ctx.fillRect(opX - 2.1 * sc, cp.sy - 8.2 * sc, 4.2 * sc, 4.3 * sc);
    ctx.fillStyle = '#e2b48d';
    ctx.beginPath();
    ctx.arc(opX + aimSign * 0.4 * sc, cp.sy - 9.6 * sc, 1.75 * sc, 0, Math.PI * 2);
    ctx.fill();

    // Tripod legs
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = Math.max(1, 1.4 * sc);
    ctx.beginPath();
    ctx.moveTo(cp.sx, cp.sy - 6 * sc);
    ctx.lineTo(cp.sx - 3.5 * sc, cp.sy);
    ctx.moveTo(cp.sx, cp.sy - 6 * sc);
    ctx.lineTo(cp.sx + 3.5 * sc, cp.sy);
    ctx.stroke();
    // Broadcast camera housing + lens
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cp.sx - 3.5 * sc, cp.sy - 9.5 * sc, 7 * sc, 4 * sc);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(cp.sx + aimSign * 3.5 * sc, cp.sy - 8.7 * sc, aimSign * 2.8 * sc, 2.4 * sc);
    // Live red tally indicator light
    ctx.fillStyle = Math.sin(timeSec * 3 + idx) > -0.3 ? '#ef4444' : '#7f1d1d';
    ctx.beginPath();
    ctx.arc(cp.sx, cp.sy - 10 * sc, 1.1 * sc, 0, Math.PI * 2);
    ctx.fill();

    // Photographer camera flash burst behind goal on big chances & goal celebrations
    if (
      (state.crowdExcitement > 0.62 || state.phase === 'goal_celebration') &&
      Math.floor(timeSec * 9 + idx * 3) % 5 === 0
    ) {
      const fx = cp.sx + aimSign * 4.5 * sc;
      const fy = cp.sy - 7.5 * sc;
      const fGrad = ctx.createRadialGradient(fx, fy, 1, fx, fy, 16 * sc);
      fGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      fGrad.addColorStop(0.4, 'rgba(224, 242, 254, 0.45)');
      fGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = fGrad;
      ctx.beginPath();
      ctx.arc(fx, fy, 16 * sc, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Animated Seated Ball Boys holding spare match balls near corners & touchlines
  [
    { x: PITCH_W * 0.24, y: -2.0 },
    { x: PITCH_W * 0.76, y: -2.0 },
    { x: -3.5, y: GOAL_Y_MIN - 5.2 },
    { x: PITCH_W + 3.5, y: GOAL_Y_MIN - 5.2 },
  ].forEach(({ x, y }, bIdx) => {
    if (getPointDepth(x, y, view) < 2.5) return;
    const bp = projectPoint(x, y, 0, view);
    const sc = bp.scale;
    const lookX = Math.max(-0.7, Math.min(0.7, (state.ball.x - x) * 0.04)) * sc;
    const bob = Math.sin(timeSec * 2.4 + bIdx * 1.9) * 0.4 * sc;
    // Small folding stool + shadow
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.beginPath();
    ctx.ellipse(bp.sx, bp.sy + 0.6 * sc, 2.8 * sc, 1.2 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillRect(bp.sx - 1.8 * sc, bp.sy - 2.4 * sc, 3.6 * sc, 2.4 * sc);
    // Ball boy jersey/bib + head
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(bp.sx - 1.9 * sc, bp.sy - 6.4 * sc + bob, 3.8 * sc, 4.2 * sc);
    ctx.fillStyle = '#e5b894';
    ctx.beginPath();
    ctx.arc(bp.sx + lookX, bp.sy - 7.9 * sc + bob, 1.55 * sc, 0, Math.PI * 2);
    ctx.fill();
    // Spare match ball held in lap
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(bp.sx + lookX * 0.5, bp.sy - 3.4 * sc + bob, 1.7 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(bp.sx + lookX * 0.5, bp.sy - 3.4 * sc + bob, 0.55 * sc, 0, Math.PI * 2);
    ctx.fill();
  });

  // Spare match balls resting neatly on cone stands along the touchline
  [PITCH_W * 0.28, PITCH_W * 0.72].forEach((bx) => {
    if (getPointDepth(bx, -1.6, view) < 2.4) return;
    const bp = projectPoint(bx, -1.6, 0, view);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(bp.sx + 1, bp.sy + 1, 2.3 * bp.scale, 1.2 * bp.scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.ellipse(bp.sx, bp.sy, 1.8 * bp.scale, 0.9 * bp.scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(bp.sx, bp.sy - 1.3 * bp.scale, 2.1 * bp.scale, 0, Math.PI * 2);
    ctx.fill();
  });

  // Dynamic Sunlight, Cloud Shadows, Floodlight Pools & Rain Wet Sheen on pitch
  const sunGrad = ctx.createRadialGradient(
    w * 0.5,
    h * 0.52,
    40,
    w * 0.5,
    h * 0.52,
    w * 0.68
  );
  sunGrad.addColorStop(
    0,
    state.weather === 'lluvia'
      ? 'rgba(186, 230, 253, 0.18)'
      : state.weather === 'atardecer'
      ? 'rgba(251, 146, 60, 0.22)'
      : state.weather === 'noche'
      ? 'rgba(226, 232, 240, 0.1)'
      : 'rgba(254, 249, 195, 0.16)'
  );
  sunGrad.addColorStop(1, 'rgba(0, 0, 0, 0.24)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, view.pitchTopY, w, h - view.pitchTopY);

  if (state.weather === 'soleado') {
    // Gentle drifting stadium cloud shadow
    const cloudX = ((timeSec * 14) % (w + 360)) - 180;
    const cloudGrad = ctx.createRadialGradient(
      cloudX,
      view.pitchTopY + (h - view.pitchTopY) * 0.45,
      20,
      cloudX,
      view.pitchTopY + (h - view.pitchTopY) * 0.45,
      210
    );
    cloudGrad.addColorStop(0, 'rgba(15, 23, 42, 0.09)');
    cloudGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = cloudGrad;
    ctx.fillRect(0, view.pitchTopY, w, h - view.pitchTopY);
  } else if (state.weather === 'noche') {
    // Overhead stadium floodlight light-pools on the turf
    [0.24, 0.76].forEach((pxRatio) => {
      const poolGrad = ctx.createRadialGradient(
        w * pxRatio,
        view.pitchTopY + (h - view.pitchTopY) * 0.52,
        15,
        w * pxRatio,
        view.pitchTopY + (h - view.pitchTopY) * 0.52,
        w * 0.32
      );
      poolGrad.addColorStop(0, 'rgba(254, 249, 195, 0.08)');
      poolGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
      ctx.fillStyle = poolGrad;
      ctx.fillRect(0, view.pitchTopY, w, h - view.pitchTopY);
    });
  }

  // Slide Tackle Dual-Cleat Turf Skid Scars (torn grass highlight + dark soil twin stud grooves)
  state.skidMarks.forEach((sk) => {
    const clipped = clipSegmentNearPlane(sk.x1, sk.y1, sk.x2, sk.y2, view);
    if (!clipped) return;
    const a = projectPoint(clipped[0], clipped[1], 0, view);
    const b = projectPoint(clipped[2], clipped[3], 0, view);
    const alpha = Math.min(0.5, sk.life * 0.13);
    const dx = b.sx - a.sx;
    const dy = b.sy - a.sy;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * Math.max(0.8, 1.15 * a.scale);
    const ny = (dx / len) * Math.max(0.8, 1.15 * a.scale);

    ctx.lineCap = 'round';
    // Torn bright grass rim along outer edge
    ctx.strokeStyle = `rgba(134, 239, 172, ${alpha * 0.35})`;
    ctx.lineWidth = Math.max(2.0, 4.4 * a.scale);
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.stroke();

    // Twin parallel cleat soil tracks
    ctx.strokeStyle = `rgba(42, 29, 14, ${alpha})`;
    ctx.lineWidth = Math.max(0.95, 1.55 * a.scale);
    ctx.beginPath();
    ctx.moveTo(a.sx + nx, a.sy + ny);
    ctx.lineTo(b.sx + nx, b.sy + ny);
    ctx.moveTo(a.sx - nx, a.sy - ny);
    ctx.lineTo(b.sx - nx, b.sy - ny);
    ctx.stroke();
  });

  // Dual-pass Chalk Pitch Markings (near-plane safe for Free Kick & Penalty Cameras)
  const drawMarkings = (strokeStyle: string, width: number) => {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = width;

    const line = (x1: number, y1: number, x2: number, y2: number) => {
      const clipped = clipSegmentNearPlane(x1, y1, x2, y2, view);
      if (!clipped) return;
      const p1 = projectPoint(clipped[0], clipped[1], 0, view);
      const p2 = projectPoint(clipped[2], clipped[3], 0, view);
      ctx.beginPath();
      ctx.moveTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.stroke();
    };

    const drawPolyCurve = (pts: Array<{ x: number; y: number }>) => {
      for (let i = 0; i < pts.length - 1; i++) {
        line(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
      }
    };

    line(0, 0, PITCH_W, 0);
    line(PITCH_W, 0, PITCH_W, PITCH_H);
    line(PITCH_W, PITCH_H, 0, PITCH_H);
    line(0, PITCH_H, 0, 0);
    line(PITCH_W * 0.5, 0, PITCH_W * 0.5, PITCH_H);

    // Center circle (expanded radius)
    const circlePts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= 40; i++) {
      const ang = (i / 40) * Math.PI * 2;
      circlePts.push({
        x: PITCH_W * 0.5 + Math.cos(ang) * CIRCLE_RADIUS,
        y: PITCH_H * 0.5 + Math.sin(ang) * CIRCLE_RADIUS,
      });
    }
    drawPolyCurve(circlePts);

    const drawPenaltySide = (isRight: boolean) => {
      const gx = isRight ? PITCH_W : 0;
      const dir = isRight ? -1 : 1;

      const bx = gx + dir * PENALTY_BOX_DEPTH;
      line(gx, PENALTY_BOX_Y_MIN, bx, PENALTY_BOX_Y_MIN);
      line(bx, PENALTY_BOX_Y_MIN, bx, PENALTY_BOX_Y_MAX);
      line(bx, PENALTY_BOX_Y_MAX, gx, PENALTY_BOX_Y_MAX);

      const sx = gx + dir * GOAL_BOX_DEPTH;
      line(gx, GOAL_BOX_Y_MIN, sx, GOAL_BOX_Y_MIN);
      line(sx, GOAL_BOX_Y_MIN, sx, GOAL_BOX_Y_MAX);
      line(sx, GOAL_BOX_Y_MAX, gx, GOAL_BOX_Y_MAX);

      const arcPts: Array<{ x: number; y: number }> = [];
      const startAng = isRight ? Math.PI - 0.92 : -0.92;
      const endAng = isRight ? Math.PI + 0.92 : 0.92;
      for (let i = 0; i <= 18; i++) {
        const ang = startAng + (i / 18) * (endAng - startAng);
        arcPts.push({
          x: gx + dir * PENALTY_SPOT_DIST + Math.cos(ang) * CIRCLE_RADIUS,
          y: PITCH_H * 0.5 + Math.sin(ang) * CIRCLE_RADIUS,
        });
      }
      drawPolyCurve(arcPts);
    };

    drawPenaltySide(false);
    drawPenaltySide(true);

    const cornerArcDefs = [
      { cx: 0, cy: 0, s: 0, e: Math.PI / 2 },
      { cx: PITCH_W, cy: 0, s: Math.PI / 2, e: Math.PI },
      { cx: PITCH_W, cy: PITCH_H, s: Math.PI, e: Math.PI * 1.5 },
      { cx: 0, cy: PITCH_H, s: Math.PI * 1.5, e: Math.PI * 2 },
    ];
    cornerArcDefs.forEach((ca) => {
      const arcPts: Array<{ x: number; y: number }> = [];
      for (let i = 0; i <= 8; i++) {
        const ang = ca.s + (i / 8) * (ca.e - ca.s);
        arcPts.push({
          x: ca.cx + Math.cos(ang) * 1.0,
          y: ca.cy + Math.sin(ang) * 1.0,
        });
      }
      drawPolyCurve(arcPts);
    });

    // IFAB Law 17 corner-kick 9.15m hash marks outside touchlines & goal lines
    const hm = CIRCLE_RADIUS * 0.92;
    line(hm, -0.35, hm, -1.1);
    line(PITCH_W - hm, -0.35, PITCH_W - hm, -1.1);
    line(hm, PITCH_H + 0.35, hm, PITCH_H + 1.1);
    line(PITCH_W - hm, PITCH_H + 0.35, PITCH_W - hm, PITCH_H + 1.1);
    line(-0.35, hm, -1.1, hm);
    line(-0.35, PITCH_H - hm, -1.1, PITCH_H - hm);
    line(PITCH_W + 0.35, hm, PITCH_W + 1.1, hm);
    line(PITCH_W + 0.35, PITCH_H - hm, PITCH_W + 1.1, PITCH_H - hm);
  };

  // Crisp broadcast-grade white chalk lines naturally embedded into the grass blades
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Subtle grass-root occlusion under chalk paint
  drawMarkings('rgba(8, 28, 8, 0.28)', 5.2);
  // Soft chalk feathering into adjacent turf blades
  drawMarkings('rgba(241, 245, 249, 0.24)', 4.2);
  // Razor-sharp pure stadium chalk core
  drawMarkings('rgba(255, 255, 255, 0.95)', 2.45);
  // Delicate bright center highlight so lines remain crisp under night floodlights
  drawMarkings('rgba(255, 255, 255, 0.65)', 1.15);
  // Ultra-fine subtle grass-blade integration along the outer paint margin
  ctx.setLineDash([0.8, 4.4]);
  drawMarkings('rgba(56, 108, 38, 0.14)', 2.5);
  ctx.restore();

  // Center & Penalty Spots with feathered chalk halo
  [
    [PITCH_W * 0.5, PITCH_H * 0.5, 3.6],
    [PENALTY_SPOT_DIST, PITCH_H * 0.5, 3.0],
    [PITCH_W - PENALTY_SPOT_DIST, PITCH_H * 0.5, 3.0],
  ].forEach(([sx, sy, rad]) => {
    if (getPointDepth(sx, sy, view) < 1.6) return;
    const sp = projectPoint(sx, sy, 0, view);
    ctx.fillStyle = 'rgba(6, 20, 6, 0.28)';
    ctx.beginPath();
    ctx.ellipse(sp.sx, sp.sy, (rad + 1.5) * sp.scale, (rad + 1.5) * 0.62 * sp.scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(248, 250, 252, 0.4)';
    ctx.beginPath();
    ctx.ellipse(sp.sx, sp.sy, (rad + 0.8) * sp.scale, (rad + 0.8) * 0.62 * sp.scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(sp.sx, sp.sy, rad * sp.scale, rad * 0.62 * sp.scale, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // 4 Detailed 3D Corner Flags with base socket, shaded fiberglass pole, rippling dual-tone fabric & cast shadow
  [
    [0, 0],
    [PITCH_W, 0],
    [0, PITCH_H],
    [PITCH_W, PITCH_H],
  ].forEach(([cx, cy], idx) => {
    if (getPointDepth(cx, cy, view) < 2.0) return;
    const base = projectPoint(cx, cy, 0, view);
    const top = projectPoint(cx, cy, 1.5, view);
    const sc = base.scale;
    const flutter = Math.sin(timeSec * 5.6 + idx * 1.4) * 2.4 * sc;
    const flutter2 = Math.cos(timeSec * 8.2 + idx * 1.9) * 1.2 * sc;

    // Angled cast pole & flag shadow across turf
    ctx.strokeStyle = 'rgba(6, 18, 6, 0.34)';
    ctx.lineWidth = Math.max(1.2, 2.2 * sc);
    ctx.beginPath();
    ctx.moveTo(base.sx, base.sy);
    ctx.lineTo(base.sx + 9.5 * sc, base.sy + 3.6 * sc);
    ctx.stroke();

    // Ground socket collar
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(base.sx, base.sy, 1.8 * sc, 0.9 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    // Shaded fiberglass corner pole
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = Math.max(1.5, 2.2 * sc);
    ctx.beginPath();
    ctx.moveTo(base.sx, base.sy);
    ctx.lineTo(top.sx, top.sy);
    ctx.stroke();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = Math.max(0.8, 1.1 * sc);
    ctx.beginPath();
    ctx.moveTo(base.sx - 0.3 * sc, base.sy);
    ctx.lineTo(top.sx - 0.3 * sc, top.sy);
    ctx.stroke();

    // Rippling two-tone corner flag with cloth shade
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(top.sx, top.sy);
    ctx.quadraticCurveTo(
      top.sx + 5.2 * sc,
      top.sy + 0.8 * sc + flutter * 0.5,
      top.sx + 10.2 * sc,
      top.sy + 2.2 * sc + flutter
    );
    ctx.lineTo(top.sx + 9.4 * sc, top.sy + 5.6 * sc + flutter2);
    ctx.quadraticCurveTo(
      top.sx + 4.8 * sc,
      top.sy + 5.1 * sc + flutter * 0.35,
      top.sx,
      top.sy + 6.4 * sc
    );
    ctx.closePath();
    ctx.fill();

    // Diagonal club/gold stripe & fold highlight on flag
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(top.sx, top.sy + 2.1 * sc);
    ctx.lineTo(top.sx + 9.8 * sc, top.sy + 3.4 * sc + flutter * 0.7);
    ctx.lineTo(top.sx + 9.5 * sc, top.sy + 4.8 * sc + flutter2 * 0.7);
    ctx.lineTo(top.sx, top.sy + 4.0 * sc);
    ctx.closePath();
    ctx.fill();

    // Pole finial cap
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(top.sx, top.sy, Math.max(1, 1.2 * sc), 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

function draw3DGoal(
  ctx: CanvasRenderingContext2D,
  isRight: boolean,
  ripple: number,
  view: CameraView
): void {
  const gx = isRight ? PITCH_W : 0;
  // In Goalkeeper POV, skip rendering the rear net behind/around the camera so it never obstructs view
  if (view.mode === 'goalkeeper' && Math.abs(gx - view.spotX) < 5.5) return;
  if (getPointDepth(gx, PITCH_H * 0.5, view) < 2.2) return;
  const backX = isRight ? PITCH_W + 2.4 + ripple * 0.55 : -2.4 - ripple * 0.55;
  const gh = GOAL_HEIGHT;

  const frontTop = projectPoint(gx, GOAL_Y_MIN, gh, view);
  const frontTopBase = projectPoint(gx, GOAL_Y_MIN, 0, view);
  const frontBot = projectPoint(gx, GOAL_Y_MAX, gh, view);
  const frontBotBase = projectPoint(gx, GOAL_Y_MAX, 0, view);

  const backTop = projectPoint(backX, GOAL_Y_MIN, gh * 0.92, view);
  const backTopBase = projectPoint(backX, GOAL_Y_MIN, 0, view);
  const backBot = projectPoint(backX, GOAL_Y_MAX, gh * 0.92, view);
  const backBotBase = projectPoint(backX, GOAL_Y_MAX, 0, view);

  ctx.save();

  // Soft feathered ground shadow cast by goalposts & net across the goalmouth turf
  const goalShadowGrad = ctx.createLinearGradient(
    frontTopBase.sx,
    frontTopBase.sy,
    backTopBase.sx + 10,
    backTopBase.sy + 5
  );
  goalShadowGrad.addColorStop(0, 'rgba(2, 12, 4, 0.34)');
  goalShadowGrad.addColorStop(0.7, 'rgba(2, 12, 4, 0.18)');
  goalShadowGrad.addColorStop(1, 'rgba(2, 12, 4, 0)');
  ctx.fillStyle = goalShadowGrad;
  ctx.beginPath();
  ctx.moveTo(frontTopBase.sx, frontTopBase.sy);
  ctx.lineTo(backTopBase.sx + 9, backTopBase.sy + 4);
  ctx.lineTo(backBotBase.sx + 9, backBotBase.sy + 4);
  ctx.lineTo(frontBotBase.sx, frontBotBase.sy);
  ctx.closePath();
  ctx.fill();

  // Translucent stadium net backdrop volume with subtle floodlight sheen along the roof
  const netFillGrad = ctx.createLinearGradient(
    frontTop.sx,
    frontTop.sy,
    backBotBase.sx,
    backBotBase.sy
  );
  netFillGrad.addColorStop(0, 'rgba(241, 245, 249, 0.18)');
  netFillGrad.addColorStop(0.55, 'rgba(226, 232, 240, 0.1)');
  netFillGrad.addColorStop(1, 'rgba(148, 163, 184, 0.06)');
  ctx.fillStyle = netFillGrad;
  ctx.beginPath();
  ctx.moveTo(frontTop.sx, frontTop.sy);
  ctx.lineTo(backTop.sx, backTop.sy);
  ctx.lineTo(backBot.sx, backBot.sy);
  ctx.lineTo(backBotBase.sx, backBotBase.sy);
  ctx.lineTo(backTopBase.sx, backTopBase.sy);
  ctx.lineTo(frontTopBase.sx, frontTopBase.sy);
  ctx.closePath();
  ctx.fill();

  // Fine Pro-Stadium Semi-Transparent Mesh Net (roof + rear + side dual-weave panels)
  const netStroke =
    ripple > 0.1 ? 'rgba(254, 240, 138, 0.84)' : 'rgba(248, 250, 252, 0.52)';
  ctx.strokeStyle = netStroke;
  ctx.lineWidth = 0.85;

  const netCols = 16;
  for (let i = 1; i < netCols; i++) {
    const t = i / netCols;
    const ny = GOAL_Y_MIN + (GOAL_Y_MAX - GOAL_Y_MIN) * t;
    const rippleBulge = ripple > 0.05 ? Math.sin(t * Math.PI) * ripple * 0.58 * (isRight ? 1 : -1) : 0;
    const p1 = projectPoint(gx, ny, gh, view);
    const p2 = projectPoint(backX + rippleBulge, ny, gh * 0.92, view);
    const p3 = projectPoint(backX + rippleBulge * 0.5, ny, 0, view);
    ctx.beginPath();
    ctx.moveTo(p1.sx, p1.sy);
    ctx.lineTo(p2.sx, p2.sy);
    ctx.lineTo(p3.sx, p3.sy);
    ctx.stroke();
  }
  const netRows = 7;
  for (let hIdx = 1; hIdx < netRows; hIdx++) {
    const hz = (gh * hIdx) / netRows;
    const p1 = projectPoint(backX, GOAL_Y_MIN, hz, view);
    const p2 = projectPoint(backX, GOAL_Y_MAX, hz, view);
    ctx.beginPath();
    ctx.moveTo(p1.sx, p1.sy);
    ctx.lineTo(p2.sx, p2.sy);
    ctx.stroke();
  }

  // Fine roof cross-mesh lines for realistic tensioned box net
  ctx.strokeStyle =
    ripple > 0.1 ? 'rgba(254, 240, 138, 0.52)' : 'rgba(241, 245, 249, 0.34)';
  ctx.lineWidth = 0.72;
  for (let rIdx = 1; rIdx <= 3; rIdx++) {
    const rx = gx + ((backX - gx) * rIdx) / 4;
    const rz = gh * (1 - rIdx * 0.02);
    const r1 = projectPoint(rx, GOAL_Y_MIN, rz, view);
    const r2 = projectPoint(rx, GOAL_Y_MAX, rz, view);
    ctx.beginPath();
    ctx.moveTo(r1.sx, r1.sy);
    ctx.lineTo(r2.sx, r2.sy);
    ctx.stroke();
  }

  // Subtle diagonal diamond tension mesh across rear net
  ctx.strokeStyle =
    ripple > 0.1 ? 'rgba(254, 240, 138, 0.48)' : 'rgba(248, 250, 252, 0.26)';
  ctx.lineWidth = 0.68;
  for (let d = 0; d < 8; d++) {
    const yA = GOAL_Y_MIN + ((GOAL_Y_MAX - GOAL_Y_MIN) * d) / 8;
    const yB = GOAL_Y_MIN + ((GOAL_Y_MAX - GOAL_Y_MIN) * (d + 1)) / 8;
    const d1 = projectPoint(backX, yA, gh * 0.92, view);
    const d2 = projectPoint(backX, yB, 0, view);
    const d3 = projectPoint(backX, yB, gh * 0.92, view);
    const d4 = projectPoint(backX, yA, 0, view);
    ctx.beginPath();
    ctx.moveTo(d1.sx, d1.sy);
    ctx.lineTo(d2.sx, d2.sy);
    ctx.moveTo(d3.sx, d3.sy);
    ctx.lineTo(d4.sx, d4.sy);
    ctx.stroke();
  }

  // Side net horizontal & vertical weave
  ctx.strokeStyle = netStroke;
  ctx.lineWidth = 0.82;
  [GOAL_Y_MIN, GOAL_Y_MAX].forEach((sideY) => {
    for (let hIdx = 1; hIdx <= 6; hIdx++) {
      const hz = (gh * hIdx) / 7;
      const s1 = projectPoint(gx, sideY, hz, view);
      const s2 = projectPoint(backX, sideY, hz * 0.92, view);
      ctx.beginPath();
      ctx.moveTo(s1.sx, s1.sy);
      ctx.lineTo(s2.sx, s2.sy);
      ctx.stroke();
    }
    for (let vIdx = 1; vIdx <= 4; vIdx++) {
      const vx = gx + ((backX - gx) * vIdx) / 5;
      const sTop = projectPoint(vx, sideY, gh * (1 - vIdx * 0.018), view);
      const sBot = projectPoint(vx, sideY, 0, view);
      ctx.beginPath();
      ctx.moveTo(sTop.sx, sTop.sy);
      ctx.lineTo(sBot.sx, sBot.sy);
      ctx.stroke();
    }
  });

  // Steel back support stanchions + diagonal tension guy-ropes & ground anchor plates
  const guyX = isRight ? backX + 1.7 : backX - 1.7;
  const guyTopBase = projectPoint(guyX, GOAL_Y_MIN - 0.55, 0, view);
  const guyBotBase = projectPoint(guyX, GOAL_Y_MAX + 0.55, 0, view);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(backTop.sx, backTop.sy);
  ctx.lineTo(guyTopBase.sx, guyTopBase.sy);
  ctx.moveTo(backBot.sx, backBot.sy);
  ctx.lineTo(guyBotBase.sx, guyBotBase.sy);
  ctx.stroke();

  // Rear support stanchion frame + weighted ground bar (brushed steel)
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(frontTop.sx, frontTop.sy);
  ctx.lineTo(backTop.sx, backTop.sy);
  ctx.lineTo(backTopBase.sx, backTopBase.sy);
  ctx.lineTo(backBotBase.sx, backBotBase.sy);
  ctx.lineTo(backBot.sx, backBot.sy);
  ctx.lineTo(frontBot.sx, frontBot.sy);
  ctx.stroke();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // In-goal broadcast spider/mini camera pod + Goalkeeper Towel & Sports Water Bottle
  const camPod = projectPoint(backX, GOAL_Y_MIN + 1.2, 0.45, view);
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(camPod.sx, camPod.sy, Math.max(1.5, 2.3 * camPod.scale), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(camPod.sx, camPod.sy, Math.max(0.7, 0.95 * camPod.scale), 0, Math.PI * 2);
  ctx.fill();

  // Goalkeeper sports water bottle & draped towel inside rear corner of goal
  const bottlePt = projectPoint(backX, GOAL_Y_MAX - 0.65, 0, view);
  const bSc = bottlePt.scale;
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(bottlePt.sx + 0.6 * bSc, bottlePt.sy + 0.5 * bSc, 1.8 * bSc, 0.8 * bSc, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = isRight ? '#22d3ee' : '#a3e635';
  ctx.fillRect(bottlePt.sx - 1.0 * bSc, bottlePt.sy - 3.2 * bSc, 2.0 * bSc, 3.1 * bSc);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(bottlePt.sx - 0.8 * bSc, bottlePt.sy - 3.9 * bSc, 1.6 * bSc, 0.8 * bSc);

  // Draped goalkeeper towel hanging over lower rear stanchion
  const towelPt = projectPoint(backX, GOAL_Y_MAX - 1.35, 0.52, view);
  const tSc = towelPt.scale;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(towelPt.sx - 1.6 * tSc, towelPt.sy, 3.2 * tSc, 3.4 * tSc);
  ctx.fillStyle = isRight ? '#ef4444' : '#2563eb';
  ctx.fillRect(towelPt.sx - 1.6 * tSc, towelPt.sy + 2.3 * tSc, 3.2 * tSc, 0.7 * tSc);

  // Ground anchor sockets + contact AO at base of both goalposts
  [frontTopBase, frontBotBase].forEach((bp) => {
    ctx.fillStyle = 'rgba(2, 10, 4, 0.42)';
    ctx.beginPath();
    ctx.ellipse(bp.sx + 1, bp.sy + 0.8, Math.max(3.2, 4.6 * bp.scale), Math.max(1.5, 2.2 * bp.scale), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(bp.sx, bp.sy, Math.max(2.2, 3.2 * bp.scale), Math.max(1.1, 1.5 * bp.scale), 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Main 3D Cylindrical Metallic Aluminum Goalposts & Crossbar
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const tracePosts = (dx = 0, dy = 0) => {
    ctx.beginPath();
    ctx.moveTo(frontTopBase.sx + dx, frontTopBase.sy + dy);
    ctx.lineTo(frontTop.sx + dx, frontTop.sy + dy);
    ctx.lineTo(frontBot.sx + dx, frontBot.sy + dy);
    ctx.lineTo(frontBotBase.sx + dx, frontBotBase.sy + dy);
  };

  // Brushed metallic gradient across crossbar & uprights
  const postMetalGrad = ctx.createLinearGradient(
    frontTop.sx,
    frontTop.sy,
    frontBotBase.sx,
    frontBotBase.sy
  );
  postMetalGrad.addColorStop(0, '#f8fafc');
  postMetalGrad.addColorStop(0.28, '#e2e8f0');
  postMetalGrad.addColorStop(0.55, '#cbd5e1');
  postMetalGrad.addColorStop(0.82, '#f1f5f9');
  postMetalGrad.addColorStop(1, '#cbd5e1');

  // Deep cast rim + metallic core + chrome floodlight specular edge
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.lineWidth = 7.4;
  tracePosts(0.8, 0.7);
  ctx.stroke();

  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 6.2;
  tracePosts(0.45, 0.35);
  ctx.stroke();

  ctx.strokeStyle = postMetalGrad;
  ctx.lineWidth = 4.6;
  tracePosts();
  ctx.stroke();

  ctx.strokeStyle = ripple > 0.14 ? 'rgba(254, 240, 138, 0.96)' : 'rgba(255, 255, 255, 0.96)';
  ctx.lineWidth = ripple > 0.14 ? 2.4 : 1.9;
  tracePosts(-0.75, -0.65);
  ctx.stroke();

  // Subtle white net-attachment clips spaced evenly along crossbar
  ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
  for (let c = 1; c < 9; c++) {
    const t = c / 9;
    const cx = frontTop.sx + (frontBot.sx - frontTop.sx) * t;
    const cy = frontTop.sy + (frontBot.sy - frontTop.sy) * t;
    ctx.fillRect(cx - 0.7, cy - 0.7, 1.4, 1.4);
  }

  // Goal-Line Technology optical sensor pods + specular glints on upper crossbar corner welds
  [frontTop, frontBot].forEach((corner) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(corner.sx - 2.0, corner.sy - 2.6, 2.2, 1.5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.beginPath();
    ctx.arc(corner.sx - 0.5, corner.sy - 0.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

// Player, goalkeeper, referee, and assistant referee rendering moved to ./futbolPlayerRenderer.ts

// Precomputed 12 dodecahedron panel directions on unit sphere for realistic 3D football spin
const BALL_PANEL_VECTORS: ReadonlyArray<[number, number, number]> = (() => {
  const phi = (1 + Math.sqrt(5)) * 0.5;
  const raw: Array<[number, number, number]> = [
    [0, 1, phi],
    [0, -1, phi],
    [0, 1, -phi],
    [0, -1, -phi],
    [1, phi, 0],
    [-1, phi, 0],
    [1, -phi, 0],
    [-1, -phi, 0],
    [phi, 0, 1],
    [-phi, 0, 1],
    [phi, 0, -1],
    [-phi, 0, -1],
  ];
  return raw.map(([x, y, z]) => {
    const l = Math.hypot(x, y, z);
    return [x / l, y / l, z / l] as [number, number, number];
  });
})();

function drawSoccerBall(
  ctx: CanvasRenderingContext2D,
  state: MatchRuntimeState,
  view: CameraView,
  compactPerf = false
): void {
  const b = state.ball;
  const bSpeed = Math.hypot(b.vx, b.vy);
  const hasCurve = Math.abs(b.spin) > 2.2 && bSpeed > 15;
  const isPowerShot = bSpeed > 24;

  // Sleek aerodynamic luminous ribbon trail for passes, power strikes & curving shots
  if (b.trail.length > 1) {
    ctx.save();
    for (let idx = 1; idx < b.trail.length; idx++) {
      const p0 = projectPoint(b.trail[idx - 1].x, b.trail[idx - 1].y, b.trail[idx - 1].z, view);
      const p1 = projectPoint(b.trail[idx].x, b.trail[idx].y, b.trail[idx].z, view);
      const ratio = idx / b.trail.length;
      ctx.strokeStyle = hasCurve
        ? `rgba(56, 189, 248, ${ratio * 0.48})`
        : isPowerShot
        ? `rgba(250, 204, 21, ${ratio * 0.45})`
        : `rgba(255, 255, 255, ${ratio * 0.28})`;
      ctx.lineWidth = Math.max(1.2, (1.4 + ratio * 3.8) * p1.scale);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p0.sx, p0.sy);
      ctx.lineTo(p1.sx, p1.sy);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Elevate ball cleanly into GK gloved hands or throw-in taker's overhead hands
  const gkOwner = b.ownerId ? state.actors.find((a) => a.id === b.ownerId && a.isGk) : null;
  const isThrowInPrep = state.phase === 'set_piece' && state.setPiece?.kind === 'throw_in';
  const visualBallZ = isThrowInPrep
    ? Math.max(b.z, 1.92)
    : gkOwner && gkOwner.kickTimer <= 0 && b.gkHoldTimer >= 0 && gkOwner.anim?.action !== 'gk_goal_kick'
    ? Math.max(b.z, 1.12)
    : b.z;

  // Soft Feathered Projected Ball Shadow + Tight Ground Contact AO scaled with ball height
  const ground = projectPoint(b.x, b.y, 0, view);
  const shadowScale = Math.max(0.36, 1 - visualBallZ * 0.11);
  const castOffX = (1.6 + visualBallZ * 1.55) * ground.scale;
  const castOffY = (0.85 + visualBallZ * 0.45) * ground.scale;
  const castRx = 8.4 * ground.scale * shadowScale;
  const castRy = 3.8 * ground.scale * shadowScale;

  if (castRx > 1.2) {
    ctx.save();
    ctx.translate(ground.sx + castOffX, ground.sy + castOffY);
    ctx.scale(1, castRy / Math.max(0.1, castRx));
    const castGrad = ctx.createRadialGradient(0, 0, castRx * 0.12, 0, 0, castRx);
    const castAlpha = Math.max(0.1, 0.36 - visualBallZ * 0.05);
    castGrad.addColorStop(0, `rgba(2, 12, 4, ${castAlpha})`);
    castGrad.addColorStop(0.58, `rgba(3, 14, 5, ${castAlpha * 0.52})`);
    castGrad.addColorStop(1, 'rgba(3, 14, 5, 0)');
    ctx.fillStyle = castGrad;
    ctx.beginPath();
    ctx.arc(0, 0, castRx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Tight ambient occlusion directly underneath ball so it feels firmly grounded on the turf
  const aoRx = 5.4 * ground.scale * shadowScale;
  const aoRy = 2.45 * ground.scale * shadowScale;
  if (aoRx > 1.0 && visualBallZ < 2.2) {
    ctx.save();
    ctx.translate(ground.sx, ground.sy + 0.65 * ground.scale);
    ctx.scale(1, aoRy / Math.max(0.1, aoRx));
    const aoAlpha = Math.max(0.06, 0.64 - visualBallZ * 0.24);
    const aoGrad = ctx.createRadialGradient(0, 0, aoRx * 0.08, 0, 0, aoRx);
    aoGrad.addColorStop(0, `rgba(1, 8, 3, ${aoAlpha})`);
    aoGrad.addColorStop(0.62, `rgba(2, 10, 4, ${aoAlpha * 0.48})`);
    aoGrad.addColorStop(1, 'rgba(2, 10, 4, 0)');
    ctx.fillStyle = aoGrad;
    ctx.beginPath();
    ctx.arc(0, 0, aoRx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const air = projectPoint(b.x, b.y, visualBallZ, view);
  const r =
    6.15 *
    (view.scaleXBase / 10.2) *
    air.scale *
    (view.mode === 'broadcast' ? 1 : 0.66);

  // Subtle airflow wake streaks on curling or fierce strikes
  if (bSpeed > 14 && !compactPerf) {
    const moveAng = Math.atan2(b.vy, b.vx);
    ctx.save();
    ctx.translate(air.sx, air.sy - r * 0.5);
    ctx.rotate(moveAng);
    ctx.strokeStyle = hasCurve
      ? 'rgba(56, 189, 248, 0.78)'
      : isPowerShot
      ? 'rgba(253, 224, 71, 0.72)'
      : 'rgba(220, 252, 231, 0.56)';
    ctx.lineWidth = hasCurve ? 2.0 : 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 1.4, -r * 0.52);
    ctx.quadraticCurveTo(-r * 2.4, -r * 0.8, -r * 3.1, -r * 0.32);
    ctx.moveTo(-r * 1.3, r * 0.46);
    ctx.quadraticCurveTo(-r * 2.2, r * 0.74, -r * 2.9, r * 0.24);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(air.sx, air.sy - r * 0.62);

  // Subtle realistic aerodynamic / turf-bounce squash-and-stretch
  if (bSpeed > 24 && !gkOwner) {
    const stretch = Math.min(0.11, (bSpeed - 24) * 0.0042);
    const flightAng = Math.atan2(b.vy, b.vx);
    ctx.rotate(flightAng);
    ctx.scale(1 + stretch, 1 - stretch * 0.65);
    ctx.rotate(-flightAng);
  } else if (visualBallZ < 0.08 && Math.abs(b.vz) > 3.5) {
    ctx.scale(1.09, 0.91);
  }

  // Photorealistic 3D Spherical Base Illumination with crisp stadium floodlight key light
  const grad = ctx.createRadialGradient(-r * 0.36, -r * 0.38, r * 0.06, 0, 0, r * 1.08);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.36, '#f8fafc');
  grad.addColorStop(0.7, '#d5dde8');
  grad.addColorStop(0.92, '#64748b');
  grad.addColorStop(1, '#334155');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.clip();

  // True 3D Orthographic Spherical Rotation of Modern Thermo-Bonded Match Ball Panels
  const rotYaw = b.x * 0.94 + b.spin * 0.48;
  const rotPitch = b.y * 0.94;
  const cy = Math.cos(rotYaw);
  const sy = Math.sin(rotYaw);
  const cp = Math.cos(rotPitch);
  const sp = Math.sin(rotPitch);

  const visiblePanels: Array<{ px: number; py: number; pz: number; idx: number }> = [];
  for (let i = 0; i < BALL_PANEL_VECTORS.length; i++) {
    const [vx, vy, vz] = BALL_PANEL_VECTORS[i];
    const x1 = vx * cy + vz * sy;
    const z1 = -vx * sy + vz * cy;
    const y2 = vy * cp - z1 * sp;
    const z2 = vy * sp + z1 * cp;
    if (z2 > -0.08) {
      visiblePanels.push({ px: x1 * r, py: y2 * r, pz: z2, idx: i });
    }
  }

  // Thermo-bonded recessed seam grooves with subtle light-catching bevel edge
  if (!compactPerf && r >= 3.0) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = Math.max(0.75, r * 0.115);
    ctx.beginPath();
    for (let i = 0; i < visiblePanels.length; i++) {
      for (let j = i + 1; j < visiblePanels.length; j++) {
        const d = Math.hypot(
          visiblePanels[i].px - visiblePanels[j].px,
          visiblePanels[i].py - visiblePanels[j].py
        );
        if (d < r * 1.18) {
          ctx.moveTo(visiblePanels[i].px - 0.35, visiblePanels[i].py - 0.35);
          ctx.lineTo(visiblePanels[j].px - 0.35, visiblePanels[j].py - 0.35);
        }
      }
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.lineWidth = Math.max(0.55, r * 0.085);
    ctx.beginPath();
    for (let i = 0; i < visiblePanels.length; i++) {
      for (let j = i + 1; j < visiblePanels.length; j++) {
        const d = Math.hypot(
          visiblePanels[i].px - visiblePanels[j].px,
          visiblePanels[i].py - visiblePanels[j].py
        );
        if (d < r * 1.18) {
          ctx.moveTo(visiblePanels[i].px, visiblePanels[i].py);
          ctx.lineTo(visiblePanels[j].px, visiblePanels[j].py);
        }
      }
    }
    ctx.stroke();
  }

  // Draw foreshortened 3D curved pentagon/star panels wrapping naturally around the sphere
  for (let i = 0; i < visiblePanels.length; i++) {
    const { px, py, pz, idx } = visiblePanels[i];
    const foreshorten = Math.max(0.24, Math.sqrt(Math.max(0.05, pz)));
    const radAng = Math.atan2(py, px);
    const pr = r * 0.265;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(radAng);
    ctx.scale(foreshorten, 1);

    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const pa = (k * Math.PI * 2) / 5 + rotYaw * 0.25;
      const kx = Math.cos(pa) * pr;
      const ky = Math.sin(pa) * pr;
      if (k === 0) ctx.moveTo(kx, ky);
      else ctx.lineTo(kx, ky);
    }
    ctx.closePath();
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
    ctx.lineWidth = Math.max(0.4, r * 0.045);
    ctx.stroke();

    // Pro-league geometric speed print & subtle core chevron inside each thermo-bonded panel
    ctx.fillStyle = idx % 3 === 0 ? '#0ea5e9' : idx % 3 === 1 ? '#e11d48' : '#f59e0b';
    ctx.beginPath();
    ctx.arc(0, 0, pr * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.beginPath();
    ctx.arc(-pr * 0.12, -pr * 0.12, pr * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Spherical ambient core shading + authentic green turf bounce light on bottom hemisphere
  const bounceGrad = ctx.createLinearGradient(-r * 0.25, -r, r * 0.25, r);
  bounceGrad.addColorStop(0, 'rgba(255, 255, 255, 0.2)');
  bounceGrad.addColorStop(0.48, 'rgba(0, 0, 0, 0)');
  bounceGrad.addColorStop(0.82, 'rgba(15, 23, 42, 0.42)');
  bounceGrad.addColorStop(1, 'rgba(74, 158, 56, 0.42)');
  ctx.fillStyle = bounceGrad;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore();

  // Dual stadium floodlight specular glints + cool atmospheric upper rim
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.33, -r * 0.36, r * 0.24, r * 0.13, -0.52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(224, 242, 254, 0.5)';
  ctx.beginPath();
  ctx.ellipse(r * 0.44, -r * 0.24, r * 0.11, r * 0.06, 0.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.46)';
  ctx.lineWidth = 0.78;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

export function renderFootballMatch(
  ctx: CanvasRenderingContext2D,
  rawState: MatchRuntimeState,
  width: number,
  height: number,
  timeSec: number,
  compactPerf?: boolean
): void {
  const qProfile = PerformanceManager.getProfile();
  const isMobilePerf = compactPerf ?? (qProfile.tier === 'LOW' || (!qProfile.enableVolumetricLights && (width <= 860 || height <= 460)));
  // Non-destructive replay substitution when Replay Camera is active
  let state = rawState;
  if (
    rawState.cameraMode === 'replay' &&
    rawState.replayActive &&
    rawState.replayBuffer.length > 0
  ) {
    const idx = Math.max(
      0,
      Math.min(rawState.replayBuffer.length - 1, Math.floor(rawState.replayFrameIdx))
    );
    const frame = rawState.replayBuffer[idx];
    const snapMap = new Map(frame.actors.map((a) => [a.id, a]));
    state = {
      ...rawState,
      netRippleLeft: frame.netRippleLeft,
      netRippleRight: frame.netRippleRight,
      ball: {
        ...rawState.ball,
        x: frame.ballX,
        y: frame.ballY,
        z: frame.ballZ,
        vx: frame.ballVx,
        vy: frame.ballVy,
        spin: frame.ballSpin,
        trail: [],
      },
      actors: rawState.actors.map((actor) => {
        const snap = snapMap.get(actor.id);
        return snap
          ? {
              ...actor,
              x: snap.x,
              y: snap.y,
              vx: snap.vx,
              vy: snap.vy,
              facing: snap.facing,
              animPhase: snap.animPhase,
              kickTimer: snap.kickTimer,
              diveDir: snap.diveDir,
              diveTimer: snap.diveTimer,
              slideTimer: snap.slideTimer,
              anim: snap.animAction
                ? {
                    ...(actor.anim ?? createActorAnimState(actor.slotIndex)),
                    action: snap.animAction,
                    actionTime: snap.animProgress ?? 0.5,
                    actionDuration: 1,
                    blend: 1,
                    foot: snap.animFoot ?? actor.anim?.foot ?? 'right',
                  }
                : actor.anim,
            }
          : actor;
      }),
    };
  }

  const fellowOpacity = Math.max(
    0.25,
    Math.min(1, GameConfig.clinical.fellowEyeContrast / 100)
  );

  const shakeX =
    state.cameraShake > 0.02 ? (Math.random() - 0.5) * state.cameraShake * 0.9 : 0;
  const shakeY =
    state.cameraShake > 0.02 ? (Math.random() - 0.5) * state.cameraShake * 0.6 : 0;

  const view: CameraView = futbolCameraSystem.buildFrameView(
    state,
    width,
    height,
    shakeX,
    shakeY
  );

  const perspWeight = getEffectivePerspectiveWeight(view);
  const isPerspectiveView = perspWeight > 0.15;
  const { rightX, rightY } = view;

  ctx.clearRect(0, 0, width, height);

  // 1. Stadium stands, floodlights, jumbotrons, flags, guardrail, LED boards
  drawStadiumAndBoards(ctx, state, view, timeSec, fellowOpacity, isMobilePerf);

  // 2. Perspective grass stripes, turf grain, dugouts, skid marks, chalk lines
  drawPitchGrassAndLines(ctx, state, view, timeSec, fellowOpacity);

  // 2.2 Wet Turf Raindrop Splash Rings when raining
  if (state.weather === 'lluvia') {
    ctx.save();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.35)';
    ctx.lineWidth = 1;
    const splashCount = isMobilePerf ? 8 : 22;
    for (let i = 0; i < splashCount; i++) {
      const rx = ((i * 29.7 + Math.floor(timeSec * 3.2) * 13) % (PITCH_W - 8)) + 4;
      const ry = ((i * 19.3 + Math.floor(timeSec * 3.2) * 17) % (PITCH_H - 8)) + 4;
      if (getPointDepth(rx, ry, view) < 2.2) continue;
      const rp = projectPoint(rx, ry, 0, view);
      const phase = ((timeSec * 3.2 + i * 0.17) % 1);
      const rad = (1.5 + phase * 4.5) * rp.scale;
      ctx.globalAlpha = (1 - phase) * 0.45;
      ctx.beginPath();
      ctx.ellipse(rp.sx, rp.sy, rad, rad * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2.4 Offside Line Flash (Law 11 visual callout)
  if (state.offsideFlash && state.offsideFlash.timer > 0) {
    const clipped = clipSegmentNearPlane(state.offsideFlash.x, 0, state.offsideFlash.x, PITCH_H, view);
    if (clipped) {
      const pTop = projectPoint(clipped[0], clipped[1], 0, view);
      const pBot = projectPoint(clipped[2], clipped[3], 0, view);
      ctx.save();
      ctx.globalAlpha = Math.min(0.85, state.offsideFlash.timer * 0.8);
      ctx.setLineDash([7, 5]);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(pTop.sx, pTop.sy);
      ctx.lineTo(pBot.sx, pBot.sy);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 2.45 9.15m Set Piece Distance Arc (Law 13 & 17)
  if (
    state.phase === 'set_piece' &&
    state.setPiece &&
    (state.setPiece.kind === 'free_kick_direct' ||
      state.setPiece.kind === 'free_kick_indirect' ||
      state.setPiece.kind === 'corner')
  ) {
    const sp = state.setPiece;
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 32; i++) {
      const a1 = (i / 32) * Math.PI * 2;
      const a2 = ((i + 1) / 32) * Math.PI * 2;
      const x1 = Math.max(0, Math.min(PITCH_W, sp.x + Math.cos(a1) * CIRCLE_RADIUS));
      const y1 = Math.max(0, Math.min(PITCH_H, sp.y + Math.sin(a1) * CIRCLE_RADIUS));
      const x2 = Math.max(0, Math.min(PITCH_W, sp.x + Math.cos(a2) * CIRCLE_RADIUS));
      const y2 = Math.max(0, Math.min(PITCH_H, sp.y + Math.sin(a2) * CIRCLE_RADIUS));
      const clipped = clipSegmentNearPlane(x1, y1, x2, y2, view);
      if (!clipped) continue;
      const p1 = projectPoint(clipped[0], clipped[1], 0, view);
      const p2 = projectPoint(clipped[2], clipped[3], 0, view);
      ctx.beginPath();
      ctx.moveTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.stroke();
    }

    // Referee Vanishing Aerosol Spray Foam around ball & in front of defensive wall
    ctx.setLineDash([]);
    const ballSpotPt = projectPoint(sp.x, sp.y, 0, view);
    if (getPointDepth(sp.x, sp.y, view) > 1.3) {
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(ballSpotPt.sx, ballSpotPt.sy, 7.5 * ballSpotPt.scale, 3.4 * ballSpotPt.scale, 0, 0.15, Math.PI * 1.4);
      ctx.stroke();
    }
    if (sp.wallIds.length >= 2) {
      const wallFirst = state.actors.find((a) => a.id === sp.wallIds[0]);
      const wallLast = state.actors.find((a) => a.id === sp.wallIds[sp.wallIds.length - 1]);
      if (wallFirst && wallLast) {
        const clippedFoam = clipSegmentNearPlane(
          wallFirst.x,
          wallFirst.y - 0.5,
          wallLast.x,
          wallLast.y + 0.5,
          view
        );
        if (clippedFoam) {
          const fp1 = projectPoint(clippedFoam[0], clippedFoam[1], 0, view);
          const fp2 = projectPoint(clippedFoam[2], clippedFoam[3], 0, view);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
          ctx.lineWidth = 3.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(fp1.sx, fp1.sy);
          ctx.lineTo(fp2.sx, fp2.sy);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  // 2.5 Faint Tactical Pass-Target Line (Open Play + Free Kick Pass Options)
  const isHumanFreeKick =
    !state.coachAutoMode &&
    state.phase === 'set_piece' &&
    state.setPiece !== null &&
    state.setPiece.team === 'home' &&
    (state.setPiece.kind === 'free_kick_direct' ||
      state.setPiece.kind === 'free_kick_indirect');

  if (isHumanFreeKick && state.setPiece) {
    const sp = state.setPiece;
    const supportList = (sp.supportIds ?? []).slice(0, 5);
    // Subtle open-space pulse rings for teammates actively seeking a free-kick pass
    ctx.save();
    for (const mateId of supportList) {
      if (mateId === state.passTargetId) continue;
      const mate = state.actors.find((a) => a.id === mateId && !a.sentOff);
      if (!mate) continue;
      if (getPointDepth(mate.x, mate.y, view) < 2.2) continue;
      const mp = projectPoint(mate.x, mate.y, 0, view);
      const pulse = 0.78 + Math.sin(timeSec * 4.5 + mate.slotIndex) * 0.16;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.ellipse(
        mp.sx,
        mp.sy + 1 * mp.scale,
        11.5 * mp.scale * pulse,
        5.0 * mp.scale * pulse,
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }
    ctx.restore();

    // Active pass target luminous preview arc & modern frosted-glass receiver badge
    if (state.passTargetId) {
      const receiver = state.actors.find(
        (a) => a.id === state.passTargetId && !a.sentOff
      );
      if (receiver && getPointDepth(receiver.x, receiver.y, view) >= 1.8) {
        const passDist = Math.hypot(receiver.x - state.ball.x, receiver.y - state.ball.y);
        const loftZ = passDist > 21 ? 2.4 : 0.45;
        ctx.save();
        ctx.lineCap = 'round';
        const tracePassArc = () => {
          ctx.beginPath();
          const segs = 18;
          let started = false;
          for (let i = 0; i <= segs; i++) {
            const t = i / segs;
            const px = state.ball.x + (receiver.x - state.ball.x) * t;
            const py = state.ball.y + (receiver.y - state.ball.y) * t;
            const pz = 0.12 + Math.sin(t * Math.PI) * loftZ;
            if (getPointDepth(px, py, view) < 1.5) continue;
            const pt = projectPoint(px, py, pz, view);
            if (!started) {
              ctx.moveTo(pt.sx, pt.sy);
              started = true;
            } else {
              ctx.lineTo(pt.sx, pt.sy);
            }
          }
        };
        // Soft luminous outer glow + clean golden dashed inner trajectory
        ctx.setLineDash([7, 5]);
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.28)';
        ctx.lineWidth = 6.2;
        tracePassArc();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(254, 240, 138, 0.94)';
        ctx.lineWidth = 2.2;
        tracePassArc();
        ctx.stroke();
        ctx.setLineDash([]);

        // Floating modern dark-glass receiver badge above the selected teammate's head
        const headPt = projectPoint(receiver.x, receiver.y, 2.38, view);
        const lastWord = receiver.player.name.trim().split(/\s+/).slice(-1)[0] ?? '';
        const label = `PASE · #${receiver.player.number} ${lastWord}`;
        ctx.font = '800 10px sans-serif';
        const textW = ctx.measureText(label).width;
        const padX = 8;
        const bw = textW + padX * 2;
        const bh = 20;
        const bx = headPt.sx - bw * 0.5;
        const by = headPt.sy - bh - 5;
        const badgeGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
        badgeGrad.addColorStop(0, 'rgba(15, 23, 42, 0.86)');
        badgeGrad.addColorStop(1, 'rgba(2, 6, 23, 0.92)');
        ctx.fillStyle = badgeGrad;
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 6);
        ctx.fill();
        ctx.stroke();
        // Top glass specular hairline
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.fillRect(bx + 4, by + 1, bw - 8, 1);

        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, headPt.sx, by + bh * 0.53);
        ctx.restore();
      }
    }
  } else if (
    !state.coachAutoMode &&
    state.passTargetId &&
    state.ball.ownerId === state.controlledId
  ) {
    const carrier = state.actors.find((a) => a.id === state.controlledId);
    const receiver = state.actors.find((a) => a.id === state.passTargetId);
    if (carrier && receiver) {
      if (isPerspectiveView && getPointDepth(receiver.x, receiver.y, view) >= 1.8) {
        const passDist = Math.hypot(receiver.x - state.ball.x, receiver.y - state.ball.y);
        const loftZ = passDist > 24 ? 1.8 : 0.4;
        ctx.save();
        ctx.lineCap = 'round';
        const traceOpenArc = () => {
          ctx.beginPath();
          const segs = 16;
          let started = false;
          for (let i = 0; i <= segs; i++) {
            const t = i / segs;
            const px = state.ball.x + (receiver.x - state.ball.x) * t;
            const py = state.ball.y + (receiver.y - state.ball.y) * t;
            const pz = 0.1 + Math.sin(t * Math.PI) * loftZ;
            if (getPointDepth(px, py, view) < 1.5) continue;
            const pt = projectPoint(px, py, pz, view);
            if (!started) {
              ctx.moveTo(pt.sx, pt.sy);
              started = true;
            } else {
              ctx.lineTo(pt.sx, pt.sy);
            }
          }
        };
        ctx.setLineDash([7, 5]);
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.24)';
        ctx.lineWidth = 5.6;
        traceOpenArc();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(254, 240, 138, 0.88)';
        ctx.lineWidth = 2.0;
        traceOpenArc();
        ctx.stroke();
        ctx.setLineDash([]);

        // Floating modern dark-glass receiver badge
        const headPt = projectPoint(receiver.x, receiver.y, 2.38, view);
        const lastWord = receiver.player.name.trim().split(/\s+/).slice(-1)[0] ?? '';
        const label = `PASE · #${receiver.player.number} ${lastWord}`;
        ctx.font = '800 10px sans-serif';
        const textW = ctx.measureText(label).width;
        const padX = 8;
        const bw = textW + padX * 2;
        const bh = 20;
        const bx = headPt.sx - bw * 0.5;
        const by = headPt.sy - bh - 5;
        const badgeGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
        badgeGrad.addColorStop(0, 'rgba(15, 23, 42, 0.86)');
        badgeGrad.addColorStop(1, 'rgba(2, 6, 23, 0.92)');
        ctx.fillStyle = badgeGrad;
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.fillRect(bx + 4, by + 1, bw - 8, 1);

        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, headPt.sx, by + bh * 0.53);
        ctx.restore();
      } else {
        const clipped = clipSegmentNearPlane(carrier.x, carrier.y, receiver.x, receiver.y, view);
        if (clipped) {
          const p1 = projectPoint(clipped[0], clipped[1], 0, view);
          const p2 = projectPoint(clipped[2], clipped[3], 0, view);
          ctx.save();
          ctx.lineCap = 'round';
          ctx.setLineDash([6, 6]);
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.22)';
          ctx.lineWidth = 5.0;
          ctx.beginPath();
          ctx.moveTo(p1.sx, p1.sy);
          ctx.lineTo(p2.sx, p2.sy);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.65)';
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  }

  // 3. Goals (depth-aware; cull behind camera in Free Kick / Penalty Kick views)
  draw3DGoal(ctx, false, state.netRippleLeft, view);
  draw3DGoal(ctx, true, state.netRippleRight, view);

  // 3.5 Interactive 3D Curved Trajectory Arc & Target Reticle in Free Kick / Penalty Camera
  const humanFreeKickAim =
    state.phase === 'set_piece' &&
    state.setPiece &&
    state.setPiece.team === 'home' &&
    !state.coachAutoMode &&
    (state.setPiece.kind === 'free_kick_direct' || state.setPiece.kind === 'penalty');
  const humanShootoutAim =
    state.phase === 'penalty_shootout' &&
    state.shootout?.kickPhase === 'aim' &&
    state.shootout.turnTeam === 'home' &&
    !state.coachAutoMode;

  if (
    (state.cameraMode === 'free_kick' || state.cameraMode === 'penalty') &&
    (humanFreeKickAim || humanShootoutAim)
  ) {
    const aimSign = rightY >= 0 ? 1 : -1;
    const halfGoalW = (GOAL_Y_MAX - GOAL_Y_MIN) * 0.5;
    const targetX = state.cameraGoalX;
    const targetY = Math.max(
      GOAL_Y_MIN - 0.45,
      Math.min(GOAL_Y_MAX + 0.45, PITCH_H * 0.5 + state.cameraAimX * aimSign * halfGoalW)
    );
    const targetZ = Math.max(
      0.22,
      Math.min(GOAL_HEIGHT - 0.12, 0.45 + (state.cameraAimY + 0.75) * 1.35)
    );
    const peakArcZ =
      state.cameraMode === 'free_kick'
        ? Math.max(2.4, targetZ + 1.7)
        : targetZ * 0.35 + 0.45;
    const swerve =
      state.cameraCurve * (state.cameraMode === 'free_kick' ? 2.65 : 1.15);

    ctx.save();
    ctx.lineCap = 'round';
    const arcGlowCol =
      state.shootCharge > 0.75
        ? 'rgba(248, 113, 113, 0.32)'
        : state.shootCharge > 0.35
        ? 'rgba(250, 204, 21, 0.32)'
        : 'rgba(74, 222, 128, 0.32)';
    const arcCoreCol =
      state.shootCharge > 0.75
        ? 'rgba(252, 165, 165, 0.96)'
        : state.shootCharge > 0.35
        ? 'rgba(254, 240, 138, 0.96)'
        : 'rgba(134, 239, 172, 0.96)';

    if (state.showTrajectory) {
      const traceFreeKickArc = () => {
        ctx.beginPath();
        const steps = 24;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const bend = Math.sin(t * Math.PI) * swerve;
          const px = state.ball.x + (targetX - state.ball.x) * t + rightX * bend;
          const py = state.ball.y + (targetY - state.ball.y) * t + rightY * bend;
          const pz = (1 - t) * 0.14 + t * targetZ + Math.sin(t * Math.PI) * peakArcZ * 0.45;
          const pt = projectPoint(px, py, pz, view);
          if (i === 0) ctx.moveTo(pt.sx, pt.sy);
          else ctx.lineTo(pt.sx, pt.sy);
        }
      };

      // Clean luminous ribbon outer glow + razor-sharp dashed core trajectory
      ctx.strokeStyle = arcGlowCol;
      ctx.lineWidth = 7.4;
      traceFreeKickArc();
      ctx.stroke();

      ctx.setLineDash([9, 6]);
      ctx.strokeStyle = arcCoreCol;
      ctx.lineWidth = 2.6;
      traceFreeKickArc();
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Refined glowing Target Reticle inside the goal mouth
    const ret = projectPoint(targetX, targetY, targetZ, view);
    const pulse = 1 + Math.sin(timeSec * 8) * 0.08 + state.shootCharge * 0.32;
    const rr = (state.showTrajectory ? 14 : 8.5) * pulse;
    const retGlow = ctx.createRadialGradient(ret.sx, ret.sy, rr * 0.25, ret.sx, ret.sy, rr * 1.65);
    retGlow.addColorStop(0, arcGlowCol);
    retGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = retGlow;
    ctx.beginPath();
    ctx.arc(ret.sx, ret.sy, rr * 1.65, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
    ctx.beginPath();
    ctx.arc(ret.sx, ret.sy, rr, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle =
      state.shootCharge > 0.75
        ? '#f87171'
        : state.shootCharge > 0.35
        ? '#facc15'
        : '#4ade80';
    ctx.lineWidth = state.showTrajectory ? 2.4 : 1.8;
    ctx.beginPath();
    ctx.arc(ret.sx, ret.sy, rr, 0, Math.PI * 2);
    ctx.stroke();

    if (state.showTrajectory) {
      ctx.beginPath();
      ctx.moveTo(ret.sx - rr * 1.3, ret.sy);
      ctx.lineTo(ret.sx - rr * 0.45, ret.sy);
      ctx.moveTo(ret.sx + rr * 0.45, ret.sy);
      ctx.lineTo(ret.sx + rr * 1.3, ret.sy);
      ctx.moveTo(ret.sx, ret.sy - rr * 1.3);
      ctx.lineTo(ret.sx, ret.sy - rr * 0.45);
      ctx.moveTo(ret.sx, ret.sy + rr * 0.45);
      ctx.lineTo(ret.sx, ret.sy + rr * 1.3);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ret.sx, ret.sy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Live Open-Play 3D Shot Trajectory & Goal Reticle when charging a shot in Pro 3D camera
  if (
    state.cameraMode === 'pro_3d' &&
    state.phase === 'playing' &&
    !state.coachAutoMode &&
    state.ball.ownerId === state.controlledId &&
    state.shootCharge > 0.05 &&
    state.showTrajectory
  ) {
    const ctrl = state.actors.find((a) => a.id === state.controlledId);
    if (ctrl && getPointDepth(PITCH_W, PITCH_H * 0.5, view) > 2.2) {
      const targetX = PITCH_W;
      const aimOffsetY = Math.sin(ctrl.facing) * ((GOAL_Y_MAX - GOAL_Y_MIN) * 0.38);
      const targetY = Math.max(
        GOAL_Y_MIN + 0.35,
        Math.min(GOAL_Y_MAX - 0.35, PITCH_H * 0.5 + aimOffsetY)
      );
      const targetZ = Math.min(GOAL_HEIGHT - 0.2, 0.45 + state.shootCharge * 1.75);
      const peakZ = Math.max(1.2, targetZ + state.shootCharge * 1.35);

      ctx.save();
      ctx.setLineDash([7, 6]);
      ctx.strokeStyle =
        state.shootCharge > 0.78
          ? 'rgba(248, 113, 113, 0.92)'
          : state.shootCharge > 0.42
          ? 'rgba(250, 204, 21, 0.92)'
          : 'rgba(74, 222, 128, 0.88)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      const steps = 16;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const px = state.ball.x + (targetX - state.ball.x) * t;
        const py = state.ball.y + (targetY - state.ball.y) * t;
        const pz = (1 - t) * 0.14 + t * targetZ + Math.sin(t * Math.PI) * peakZ * 0.4;
        if (getPointDepth(px, py, view) < 1.4) continue;
        const pt = projectPoint(px, py, pz, view);
        if (i === 0) ctx.moveTo(pt.sx, pt.sy);
        else ctx.lineTo(pt.sx, pt.sy);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      const ret = projectPoint(targetX, targetY, targetZ, view);
      const rr = (10 + state.shootCharge * 5.5) * (1 + Math.sin(timeSec * 8) * 0.06);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
      ctx.beginPath();
      ctx.arc(ret.sx, ret.sy, rr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle =
        state.shootCharge > 0.78 ? '#f87171' : state.shootCharge > 0.42 ? '#facc15' : '#4ade80';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(ret.sx, ret.sy, rr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ret.sx - rr * 1.25, ret.sy);
      ctx.lineTo(ret.sx + rr * 1.25, ret.sy);
      ctx.moveTo(ret.sx, ret.sy - rr * 1.25);
      ctx.lineTo(ret.sx, ret.sy + rr * 1.25);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Goalkeeper POV Dive Indicator Arrows (kept beside goal posts so ball & kicker stay clear)
  const rivalPenSave =
    (state.phase === 'set_piece' &&
      state.setPiece?.kind === 'penalty' &&
      state.setPiece.team === 'away' &&
      !state.coachAutoMode) ||
    (state.phase === 'penalty_shootout' &&
      state.shootout?.kickPhase === 'aim' &&
      state.shootout.turnTeam === 'away' &&
      !state.coachAutoMode);
  if (state.cameraMode === 'goalkeeper' && rivalPenSave) {
    const homeGk = state.actors.find((a) => a.team === 'home' && a.isGk && !a.sentOff);
    const gkRef =
      state.phase === 'penalty_shootout' && state.shootout
        ? state.actors.find((a) => a.id === state.shootout!.gkId)
        : homeGk;
    if (gkRef) {
      const pGk = projectPoint(gkRef.x, gkRef.y, 0.2, view);
      const pulseX = Math.sin(timeSec * 6) * 4;
      const choice = state.gkDiveChoice;
      ctx.save();
      ctx.font = '900 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#020617';

      ctx.fillStyle = choice === -1 ? '#4ade80' : 'rgba(56, 189, 248, 0.9)';
      ctx.strokeText('◄', pGk.sx - 48 - pulseX, pGk.sy);
      ctx.fillText('◄', pGk.sx - 48 - pulseX, pGk.sy);

      if (choice === 0) {
        ctx.fillStyle = '#4ade80';
        ctx.strokeText('●', pGk.sx, pGk.sy + 14);
        ctx.fillText('●', pGk.sx, pGk.sy + 14);
      }

      ctx.fillStyle = choice === 1 ? '#4ade80' : 'rgba(56, 189, 248, 0.9)';
      ctx.strokeText('►', pGk.sx + 48 + pulseX, pGk.sy);
      ctx.fillText('►', pGk.sx + 48 + pulseX, pGk.sy);
      ctx.restore();
    }
  }

  // 4. Depth-sort all active players + referee + linesmen + ball
  const drawList: Array<{ sortKey: number; draw: () => void }> = [];
  const cullBehindCamera = perspWeight > 0.72;

  state.actors.forEach((actor) => {
    if (actor.sentOff) return;
    const depth = getPointDepth(actor.x, actor.y, view);
    if (cullBehindCamera && depth < 1.55) return;
    const club = actor.team === 'home' ? state.homeClub : state.awayClub;
    const isControlled = !state.coachAutoMode && actor.id === state.controlledId;
    const isPassTarget = actor.id === state.passTargetId;
    const lastGoalTeam = state.goals[state.goals.length - 1]?.team;
    const isCelebrating =
      state.phase === 'goal_celebration' &&
      !rawState.replayActive &&
      lastGoalTeam === actor.team;
    const isCallingForPass =
      isHumanFreeKick &&
      (isPassTarget || Boolean(state.setPiece?.supportIds?.includes(actor.id)));
    drawList.push({
      sortKey: isPerspectiveView ? -depth : actor.y,
      draw: () =>
        drawProFootballPlayer(
          ctx,
          actor,
          club,
          isControlled,
          isPassTarget,
          isControlled ? state.shootCharge : 0,
          timeSec,
          state.weather,
          view,
          isCelebrating,
          isCallingForPass,
          isMobilePerf
        ),
    });
  });

  const refDepth = getPointDepth(state.referee.x, state.referee.y, view);
  if (!cullBehindCamera || refDepth >= 1.55) {
    drawList.push({
      sortKey: isPerspectiveView ? -refDepth : state.referee.y,
      draw: () => drawProReferee(ctx, state, view, timeSec, isMobilePerf),
    });
  }

  // Two Assistant Referees (Linesmen) tracking offside line on touchlines
  const cinOffsideX =
    state.cinematic?.type === 'offside' && state.cinematic.offsideX !== undefined
      ? state.cinematic.offsideX
      : null;
  const cinOffsideSide = state.cinematic?.offsideSide;
  const topLinesmanX =
    cinOffsideX !== null && cinOffsideSide === 'top'
      ? cinOffsideX
      : Math.max(8, Math.min(PITCH_W * 0.5, state.ball.x * 0.85));
  const botLinesmanX =
    cinOffsideX !== null && cinOffsideSide === 'bottom'
      ? cinOffsideX
      : Math.min(PITCH_W - 8, Math.max(PITCH_W * 0.5, state.ball.x * 0.85 + 8));
  const topLineDepth = getPointDepth(topLinesmanX, -1.4, view);
  const botLineDepth = getPointDepth(botLinesmanX, PITCH_H + 1.4, view);
  if (!cullBehindCamera || topLineDepth >= 1.8) {
    drawList.push({
      sortKey: isPerspectiveView ? -topLineDepth : -1.4,
      draw: () =>
        drawProAssistantReferee(
          ctx,
          topLinesmanX,
          -1.4,
          state.assistantFlagTimer > 0 && state.assistantFlagSide === 'top',
          view,
          timeSec,
          state.ball.vx
        ),
    });
  }
  if (!cullBehindCamera || botLineDepth >= 1.8) {
    drawList.push({
      sortKey: isPerspectiveView ? -botLineDepth : PITCH_H + 1.4,
      draw: () =>
        drawProAssistantReferee(
          ctx,
          botLinesmanX,
          PITCH_H + 1.4,
          state.assistantFlagTimer > 0 && state.assistantFlagSide === 'bottom',
          view,
          timeSec,
          state.ball.vx
        ),
    });
  }

  // Cinematic Extra Actors (Medical Staff, Fourth Official + LED Sub Board, Sub/Expelled/Injured Players)
  if (state.cinematic && state.cinematic.extraActors.length > 0 && !rawState.replayActive) {
    for (const extra of state.cinematic.extraActors) {
      const exDepth = getPointDepth(extra.x, extra.y, view);
      if (cullBehindCamera && exDepth < 1.35) continue;
      if (extra.kind === 'medic') {
        drawList.push({
          sortKey: isPerspectiveView ? -exDepth : extra.y,
          draw: () => drawProMedicalStaff(ctx, extra, view, timeSec, isMobilePerf),
        });
      } else if (extra.kind === 'fourth_official') {
        drawList.push({
          sortKey: isPerspectiveView ? -exDepth : extra.y,
          draw: () => drawProFourthOfficial(ctx, extra, view, timeSec, isMobilePerf),
        });
      } else if (extra.player && extra.club) {
        const anim = createActorAnimState(extra.player.number % 11);
        const spd = Math.hypot(extra.vx, extra.vy);
        if (extra.kind === 'injured_player') {
          anim.action = 'foul_fall_backward';
          anim.actionTime = 0.65;
          anim.actionDuration = 1.0;
          anim.blend = 1;
        } else if (extra.kind === 'expelled_player') {
          anim.action = extra.headDown ? 'celeb_disappoint' : 'foul_complain';
          anim.actionTime = 0.5;
          anim.actionDuration = 1.0;
          anim.blend = 1;
        } else if ((extra.highFive ?? 0) > 0.5) {
          anim.action = 'celeb_embrace';
          anim.actionTime = 0.45;
          anim.actionDuration = 1.0;
          anim.blend = 1;
        } else {
          anim.action = spd > 4.2 ? 'move_run' : spd > 0.4 ? 'move_jog' : 'idle_stand';
          anim.locomotion = anim.action;
          anim.blend = 1;
        }
        const syntheticActor: PitchActor = {
          id: extra.id,
          team: extra.team ?? 'home',
          slotIndex: extra.player.number % 11,
          player: extra.player,
          isGk: extra.player.pos === 'POR',
          isCaptain: false,
          x: extra.x,
          y: extra.y,
          vx: extra.vx,
          vy: extra.vy,
          facing: extra.facing,
          homeAnchorX: extra.x,
          homeAnchorY: extra.y,
          stamina: 95,
          hasBall: false,
          kickTimer: 0,
          slideTimer: 0,
          slideCooldown: 0,
          stunTimer: 0,
          diveDir: 0,
          diveTimer: 0,
          animPhase: extra.animPhase,
          yellowCards: 0,
          redCard: extra.kind === 'expelled_player',
          sentOff: false,
          injured: extra.kind === 'injured_player',
          injuryDownTimer: extra.kind === 'injured_player' ? 2.0 : 0,
          anim,
        };
        const extraClub = extra.club;
        drawList.push({
          sortKey: isPerspectiveView ? -exDepth : extra.y,
          draw: () =>
            drawProFootballPlayer(
              ctx,
              syntheticActor,
              extraClub,
              false,
              false,
              0,
              timeSec,
              state.weather,
              view,
              false,
              false,
              isMobilePerf
            ),
        });
      }
    }
  }

  const ballDepth = getPointDepth(state.ball.x, state.ball.y, view);
  if (!cullBehindCamera || ballDepth >= 1.2) {
    drawList.push({
      sortKey: isPerspectiveView ? -ballDepth + 0.15 : state.ball.y + 0.15,
      draw: () => drawSoccerBall(ctx, state, view, isMobilePerf),
    });
  }

  drawList.sort((a, b) => a.sortKey - b.sortKey);
  drawList.forEach((item) => item.draw());

  // 5. Turf & celebration particles + shockwave impact ripples
  state.impactRipples.forEach((rip) => {
    if (cullBehindCamera && getPointDepth(rip.x, rip.y, view) < 1.3) return;
    const rp = projectPoint(rip.x, rip.y, rip.z * 0.5, view);
    const alpha = Math.max(0, rip.life / rip.maxLife) * 0.75;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = rip.color;
    ctx.lineWidth = Math.max(1.2, 2.4 * rp.scale);
    ctx.beginPath();
    ctx.ellipse(
      rp.sx,
      rp.sy,
      rip.radius * 7.5 * rp.scale,
      rip.radius * 3.5 * rp.scale,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.restore();
  });

  state.particles.forEach((p) => {
    if (cullBehindCamera && getPointDepth(p.x, p.y, view) < 1.3) return;
    const pt = projectPoint(p.x, p.y, p.z, view);
    const alpha = Math.max(0, Math.min(1, p.life / Math.max(0.01, p.maxLife)));
    const sz = Math.max(0.9, p.size * pt.scale);
    const colLower = p.color.toLowerCase();
    const isGrassOrTurf =
      colLower.includes('4ade80') ||
      colLower.includes('22c55e') ||
      colLower.includes('16a34a') ||
      colLower.includes('15803d') ||
      colLower.includes('65a30d') ||
      colLower.includes('84cc16') ||
      colLower.includes('854d0e') ||
      colLower.includes('78350f') ||
      colLower.includes('green') ||
      colLower.includes('rgb(34') ||
      colLower.includes('rgb(22');
    const isChalkOrSpray =
      colLower.includes('fff') ||
      colLower.includes('f8fafc') ||
      colLower.includes('e2e8f0') ||
      colLower.includes('bae6fd') ||
      colLower.includes('38bdf8') ||
      colLower.includes('rgba(255');

    ctx.save();
    // Subtle ground contact micro-shadow for flying turf/clumps on medium/high quality
    if (!isMobilePerf && p.z > 0.04 && p.z < 1.8 && sz > 1.3) {
      const shPt = projectPoint(p.x + p.z * 0.14, p.y + p.z * 0.08, 0, view);
      ctx.globalAlpha = alpha * Math.max(0.08, 0.26 - p.z * 0.12);
      ctx.fillStyle = 'rgba(4, 14, 8, 0.72)';
      ctx.beginPath();
      ctx.ellipse(shPt.sx, shPt.sy, sz * 1.15, sz * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = alpha;
    ctx.translate(pt.sx, pt.sy);
    const rot = Math.atan2(p.vy - p.vz * 1.15, p.vx || 0.01) + (p.life * 9.5 + p.x * 0.37);
    ctx.rotate(rot);

    if (isGrassOrTurf) {
      // Tapered 3D grass blade / turf divot fleck
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(-sz * 1.65, -sz * 0.28);
      ctx.quadraticCurveTo(0, -sz * 0.62, sz * 1.75, 0);
      ctx.quadraticCurveTo(0, sz * 0.42, -sz * 1.55, sz * 0.28);
      ctx.closePath();
      ctx.fill();

      if (!isMobilePerf && sz > 1.4) {
        // Sunlit blade highlight ridge
        ctx.fillStyle = 'rgba(220, 252, 231, 0.42)';
        ctx.fillRect(-sz * 0.9, -sz * 0.24, sz * 1.6, Math.max(0.55, sz * 0.18));
      }
    } else if (isChalkOrSpray) {
      // Soft chalk puff / water mist streak
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, sz * 1.35, sz * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Fluttering celebration confetti / spark ribbon
      const flutter = Math.max(0.28, Math.abs(Math.cos(p.life * 14 + p.y)));
      ctx.fillStyle = p.color;
      ctx.fillRect(-sz * 1.35, -sz * 0.55 * flutter, sz * 2.7, sz * 1.1 * flutter);
      if (!isMobilePerf && sz > 1.5) {
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(-sz * 0.8, -sz * 0.45 * flutter, sz * 1.2, Math.max(0.5, sz * 0.28 * flutter));
      }
    }
    ctx.restore();
  });

  // 5.5 Weather atmosphere & stadium lighting beams
  ctx.save();
  if (state.weather === 'soleado' || state.weather === 'atardecer') {
    if (state.weather === 'atardecer') {
      const sunsetGlow = futbolGradCache.get(ctx, `sunset:${width}:${height}`, (c) => {
        const g = c.createLinearGradient(0, 0, width, height);
        g.addColorStop(0, 'rgba(249, 115, 22, 0.16)');
        g.addColorStop(0.5, 'rgba(251, 191, 36, 0.07)');
        g.addColorStop(1, 'rgba(88, 28, 135, 0.12)');
        return g;
      });
      ctx.fillStyle = sunsetGlow;
      ctx.fillRect(0, 0, width, height);
    } else if (!isMobilePerf) {
      const warmSun = futbolGradCache.get(ctx, `sun:${width}:${height}`, (c) => {
        const g = c.createRadialGradient(
          width * 0.45,
          height * 0.12,
          20,
          width * 0.5,
          height * 0.48,
          width * 0.72
        );
        g.addColorStop(0, 'rgba(254, 240, 138, 0.08)');
        g.addColorStop(1, 'rgba(254, 240, 138, 0)');
        return g;
      });
      ctx.fillStyle = warmSun;
      ctx.fillRect(0, 0, width, height);
    }
  } else {
    if (isMobilePerf) {
      ctx.fillStyle =
        state.weather === 'lluvia'
          ? 'rgba(15, 23, 42, 0.12)'
          : 'rgba(186, 230, 253, 0.07)';
      ctx.fillRect(0, 0, width, height);
    } else {
      // Volumetric overhead night-stadium floodlight cones + soft atmospheric haze across upper frame
      const beamLeft = futbolGradCache.get(ctx, `beamL:${width}:${height}`, (c) => {
        const g = c.createRadialGradient(
          width * 0.04,
          -height * 0.02,
          12,
          width * 0.28,
          height * 0.36,
          width * 0.58
        );
        g.addColorStop(0, 'rgba(224, 242, 254, 0.22)');
        g.addColorStop(0.5, 'rgba(186, 230, 253, 0.07)');
        g.addColorStop(1, 'rgba(226, 240, 255, 0)');
        return g;
      });
      ctx.fillStyle = beamLeft;
      ctx.fillRect(0, 0, width, height);

      const beamRight = futbolGradCache.get(ctx, `beamR:${width}:${height}`, (c) => {
        const g = c.createRadialGradient(
          width * 0.96,
          -height * 0.02,
          12,
          width * 0.72,
          height * 0.36,
          width * 0.58
        );
        g.addColorStop(0, 'rgba(224, 242, 254, 0.22)');
        g.addColorStop(0.5, 'rgba(186, 230, 253, 0.07)');
        g.addColorStop(1, 'rgba(226, 240, 255, 0)');
        return g;
      });
      ctx.fillStyle = beamRight;
      ctx.fillRect(0, 0, width, height);

      // Soft night-stadium atmospheric depth haze glowing gently along the horizon/stands
      const hazeH = Math.round(Math.max(80, view.pitchTopY + 95));
      const horizonHaze = futbolGradCache.get(ctx, `haze:${hazeH}`, (c) => {
        const g = c.createLinearGradient(0, 0, 0, hazeH);
        g.addColorStop(0, 'rgba(148, 197, 255, 0.06)');
        g.addColorStop(0.62, 'rgba(186, 230, 253, 0.1)');
        g.addColorStop(1, 'rgba(186, 230, 253, 0)');
        return g;
      });
      ctx.fillStyle = horizonHaze;
      ctx.fillRect(0, 0, width, hazeH);
    }

    if (state.weather === 'lluvia') {
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.36)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      const rainCount = isMobilePerf ? 42 : 88;
      for (let i = 0; i < rainCount; i++) {
        const rx = ((i * 97 + timeSec * 310) % (width + 80)) - 40;
        const ry = ((i * 73 + timeSec * 540) % (height + 60)) - 30;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 8, ry + 19);
      }
      ctx.stroke();

      // Tiny turf raindrop splash ripples across the wet grass
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.25)';
      ctx.lineWidth = 0.9;
      const dropRings = isMobilePerf ? 5 : 14;
      for (let s = 0; s < dropRings; s++) {
        const phase = (timeSec * 2.4 + s * 0.37) % 1;
        const sx = ((s * 173 + Math.floor(timeSec * 2.4 + s * 0.37) * 91) % width);
        const sy =
          view.pitchTopY +
          24 +
          ((s * 127 + Math.floor(timeSec * 2.4 + s * 0.37) * 53) %
            Math.max(40, height - view.pitchTopY - 36));
        ctx.beginPath();
        ctx.ellipse(sx, sy, 2 + phase * 6, 1 + phase * 2.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  ctx.restore();

  // Subtle cinematic edge vignette (skipped on mobile phones to save GPU fill-rate)
  if (!isMobilePerf) {
    const vig = futbolGradCache.get(ctx, `vig:${width}:${height}`, (c) => {
      const g = c.createRadialGradient(
        width * 0.5,
        height * 0.55,
        width * 0.35,
        width * 0.5,
        height * 0.5,
        width * 0.75
      );
      g.addColorStop(0, 'rgba(0, 0, 0, 0)');
      g.addColorStop(1, 'rgba(2, 6, 23, 0.28)');
      return g;
    });
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
  }

  // 6. Live Event Callout Banner (suppressed when full broadcast cinematic card is active)
  if (
    state.eventCalloutText &&
    state.eventCalloutTimer > 0 &&
    state.phase !== 'goal_celebration' &&
    !state.cinematic
  ) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.eventCalloutTimer * 2);
    const label = state.eventCalloutText;
    const isNarrow = width < 460;
    ctx.font = isNarrow ? '900 11px sans-serif' : '900 13px sans-serif';
    const tw = Math.min(width - 20, Math.max(isNarrow ? 132 : 158, ctx.measureText(label).width + 32));
    const bx = width * 0.5 - tw * 0.5;
    const by = view.pitchTopY + (isNarrow ? 8 : 12);

    const bh = isNarrow ? 26 : 31;
    const pillGrad = ctx.createLinearGradient(0, by, 0, by + bh);
    pillGrad.addColorStop(0, 'rgba(15, 23, 42, 0.84)');
    pillGrad.addColorStop(1, 'rgba(2, 6, 23, 0.9)');
    ctx.fillStyle = pillGrad;
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(bx, by, tw, bh, 9);
    ctx.fill();
    ctx.stroke();

    // Subtle frosted top specular hairline
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(bx + 8, by + 1, tw - 16, 1);

    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, width * 0.5, by + bh * 0.53, tw - 14);
    ctx.restore();
  }

  // 7. EA Sports FC-style Goal Celebration Broadcast Banner (club color accent bars + crest)
  if (state.phase === 'goal_celebration' && state.goalBannerText) {
    ctx.save();
    const isReplayNow = state.cameraMode === 'replay' && state.replayActive;
    const isNarrow = width < 460;
    const scoringTeam = state.goals[state.goals.length - 1]?.team ?? 'home';
    const scoringClub = scoringTeam === 'home' ? state.homeClub : state.awayClub;
    const bw = Math.min(isReplayNow ? 340 : 470, width * (isNarrow ? 0.88 : 0.72));
    const bh = isReplayNow || isNarrow ? 54 : 78;
    const bx = width * 0.5 - bw * 0.5;
    const by = isReplayNow ? view.pitchTopY + 10 : height * 0.27 - bh * 0.5;

    const bannerGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    bannerGrad.addColorStop(0, 'rgba(6, 12, 24, 0.95)');
    bannerGrad.addColorStop(0.5, 'rgba(15, 23, 42, 0.96)');
    bannerGrad.addColorStop(1, 'rgba(6, 12, 24, 0.95)');
    ctx.fillStyle = bannerGrad;
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = isReplayNow || isNarrow ? 2 : 2.6;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, isReplayNow || isNarrow ? 10 : 12);
    ctx.fill();
    ctx.stroke();

    // Club color vertical accent strips framing the broadcast goal card
    ctx.fillStyle = scoringClub.primaryColor;
    ctx.fillRect(bx + 3, by + 6, 5, bh - 12);
    ctx.fillRect(bx + bw - 8, by + 6, 5, bh - 12);

    if (!isNarrow && !isReplayNow) {
      drawClubCrestCanvas(ctx, scoringClub, bx + 34, by + bh * 0.5, 20);
      drawClubCrestCanvas(ctx, scoringClub, bx + bw - 34, by + bh * 0.5, 20);
    }

    ctx.fillStyle = '#fde047';
    ctx.font = `900 ${isReplayNow || isNarrow ? 18 : 28}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.goalBannerText, width * 0.5, by + (isReplayNow || isNarrow ? 19 : 28), bw - 74);

    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 ${isReplayNow || isNarrow ? 11 : 14}px sans-serif`;
    ctx.fillText(state.goalSubText, width * 0.5, by + (isReplayNow || isNarrow ? 39 : 56), bw - 74);
    ctx.restore();
  }

  // 7.5 Live Broadcast Shot-Speed Radar Telemetry Bug (real ball physics velocity)
  const liveBallSpd = Math.hypot(state.ball.vx, state.ball.vy);
  const headingToGoal =
    (state.ball.vx > 16 && state.ball.x > PITCH_W * 0.56) ||
    (state.ball.vx < -16 && state.ball.x < PITCH_W * 0.44);
  if (!state.ball.ownerId && liveBallSpd > 22.5 && headingToGoal) {
    const kmh = Math.min(138, Math.round(liveBallSpd * 3.45));
    if (kmh >= shotRadarKmh || timeSec > shotRadarUntil) {
      shotRadarKmh = kmh;
      const targetGoalX = state.ball.vx > 0 ? PITCH_W : 0;
      shotRadarDistM = Math.max(4, Math.round(Math.hypot(targetGoalX - state.ball.x, PITCH_H * 0.5 - state.ball.y)));
      shotRadarUntil = timeSec + 2.4;
      shotRadarColor = kmh >= 105 ? '#facc15' : '#38bdf8';
    }
  }
  if (timeSec < shotRadarUntil && !state.cinematic && width >= 460) {
    const fade = Math.min(1, (shotRadarUntil - timeSec) * 2.2);
    ctx.save();
    ctx.globalAlpha = fade;
    const rw = 128;
    const rh = 34;
    const rx = width - rw - 14;
    const ry = view.pitchTopY + 10;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.84)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.36)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(rx, ry, rw, rh, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = shotRadarColor;
    ctx.fillRect(rx, ry + 5, 3, rh - 10);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '800 8px sans-serif';
    ctx.fillText('VELOCIDAD DISPARO', rx + 10, ry + 11);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 12px monospace';
    ctx.fillText(`${shotRadarKmh} KM/H`, rx + 10, ry + 24);

    ctx.fillStyle = shotRadarColor;
    ctx.textAlign = 'right';
    ctx.font = '800 10px monospace';
    ctx.fillText(`${shotRadarDistM}m`, rx + rw - 8, ry + 24);
    ctx.restore();
  }

  // 8. Match Event Cinematic Letterbox & TV Broadcast Lower-Third Overlay
  if (state.cinematic) {
    drawCinematicBroadcastOverlay(ctx, state, state.cinematic, width, height);
  }
}

function drawCinematicEventIcon(
  ctx: CanvasRenderingContext2D,
  icon: MatchCinematicState['card']['icon'],
  cx: number,
  cy: number,
  r: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  if (icon === 'yellow_card' || icon === 'red_card') {
    ctx.fillStyle = icon === 'red_card' ? '#ef4444' : '#facc15';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-r * 0.55, -r * 0.78, r * 1.1, r * 1.56, 2.5);
    ctx.fill();
    ctx.stroke();
  } else if (icon === 'double_yellow') {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-r * 0.78, -r * 0.65, r * 0.92, r * 1.32, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.roundRect(-r * 0.14, -r * 0.85, r * 0.92, r * 1.32, 2);
    ctx.fill();
    ctx.stroke();
  } else if (icon === 'injury') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(-r * 0.22, -r * 0.56, r * 0.44, r * 1.12);
    ctx.fillRect(-r * 0.56, -r * 0.22, r * 1.12, r * 0.44);
  } else if (icon === 'substitution') {
    // Up green arrow + down red arrow
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.moveTo(r * 0.35, -r * 0.72);
    ctx.lineTo(r * 0.82, -r * 0.15);
    ctx.lineTo(r * 0.52, -r * 0.15);
    ctx.lineTo(r * 0.52, r * 0.65);
    ctx.lineTo(r * 0.18, r * 0.65);
    ctx.lineTo(r * 0.18, -r * 0.15);
    ctx.lineTo(-r * 0.12, -r * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(-r * 0.38, r * 0.72);
    ctx.lineTo(-r * 0.84, r * 0.15);
    ctx.lineTo(-r * 0.54, r * 0.15);
    ctx.lineTo(-r * 0.54, -r * 0.65);
    ctx.lineTo(-r * 0.22, -r * 0.65);
    ctx.lineTo(-r * 0.22, r * 0.15);
    ctx.lineTo(r * 0.08, r * 0.15);
    ctx.closePath();
    ctx.fill();
  } else if (icon === 'offside') {
    // Checkered linesman flag
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, r * 0.78);
    ctx.lineTo(-r * 0.55, -r * 0.78);
    ctx.stroke();
    ctx.fillStyle = '#f97316';
    ctx.fillRect(-r * 0.52, -r * 0.76, r * 1.15, r * 0.8);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-r * 0.52, -r * 0.76, r * 0.57, r * 0.4);
    ctx.fillRect(r * 0.05, -r * 0.36, r * 0.57, r * 0.4);
  } else {
    // Classic football / whistle badge
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCinematicBroadcastOverlay(
  ctx: CanvasRenderingContext2D,
  state: MatchRuntimeState,
  cin: MatchCinematicState,
  width: number,
  height: number
): void {
  const w = cin.letterboxWeight;
  if (w <= 0.01) return;

  const isCompact = width < 540 || height < 430;
  const barH = Math.round(height * (isCompact ? 0.036 : 0.052) * w);

  ctx.save();
  // Top & bottom cinema letterbox bars
  ctx.fillStyle = 'rgba(2, 6, 23, 0.92)';
  ctx.fillRect(0, 0, width, barH);
  ctx.fillRect(0, height - barH, width, barH);

  // Thin broadcast accent hairline along bottom letterbox edge
  ctx.fillStyle = cin.card.accentColor;
  ctx.globalAlpha = 0.65 * w;
  ctx.fillRect(0, height - barH, width, 1.5);
  ctx.restore();

  // During goal celebration, the dedicated goal banner (section 7) already renders top-center;
  // avoid duplicating a second banner when it's a goal cinematic.
  if (cin.type === 'goal') return;

  const card = cin.card;
  const progress = Math.max(0, Math.min(1, cin.elapsed / Math.max(0.1, cin.duration)));
  const slideIn = Math.min(1, cin.elapsed / 0.24);
  const slideEase = 1 - Math.pow(1 - slideIn, 3);

  const cardW = Math.min(isCompact ? width - 24 : 430, width * (isCompact ? 0.92 : 0.62));
  const cardH = isCompact ? 58 : 72;
  const cx = isCompact ? (width - cardW) * 0.5 : Math.max(18, width * 0.045);
  const targetY = height - barH - cardH - (isCompact ? 10 : 18);
  const cy = targetY + (1 - slideEase) * 26;

  ctx.save();
  ctx.globalAlpha = Math.min(1, w * 1.1);

  // Modern dark frosted glass broadcast lower-third panel with luminous hairline bevel
  const glassGrad = ctx.createLinearGradient(cx, cy, cx, cy + cardH);
  glassGrad.addColorStop(0, 'rgba(15, 23, 42, 0.84)');
  glassGrad.addColorStop(1, 'rgba(2, 6, 23, 0.92)');
  ctx.fillStyle = glassGrad;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.roundRect(cx, cy, cardW, cardH, isCompact ? 10 : 12);
  ctx.fill();
  ctx.stroke();

  // Top frosted specular bevel
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fillRect(cx + 12, cy + 1, cardW - 24, 1);

  // Subtle ambient event glow wash inside card edge
  const edgeWash = ctx.createLinearGradient(cx, cy, cx + 64, cy);
  edgeWash.addColorStop(0, card.accentColor);
  edgeWash.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = edgeWash;
  ctx.beginPath();
  ctx.roundRect(cx, cy, 64, cardH, [isCompact ? 10 : 12, 0, 0, isCompact ? 10 : 12]);
  ctx.fill();
  ctx.restore();

  // Left club crest or event icon badge
  const iconX = cx + (isCompact ? 26 : 34);
  const iconY = cy + cardH * 0.5;
  const club =
    card.team === 'home'
      ? state.homeClub
      : card.team === 'away'
      ? state.awayClub
      : null;

  if (cin.type === 'fulltime') {
    drawClubCrestCanvas(ctx, state.homeClub, cx + (isCompact ? 24 : 32), iconY, isCompact ? 13 : 16);
    drawClubCrestCanvas(ctx, state.awayClub, cx + cardW - (isCompact ? 24 : 32), iconY, isCompact ? 13 : 16);
  } else {
    if (club) {
      drawClubCrestCanvas(ctx, club, iconX, iconY, isCompact ? 13 : 16);
    }
    drawCinematicEventIcon(
      ctx,
      card.icon,
      cx + cardW - (isCompact ? 24 : 30),
      iconY,
      isCompact ? 11 : 13.5
    );
  }

  // Top meta row: Event Tag + Match Minute
  const textLeft = cx + (isCompact ? 46 : 60);
  const textMaxW = cardW - (isCompact ? 92 : 118);

  ctx.textBaseline = 'middle';
  ctx.textAlign = cin.type === 'fulltime' ? 'center' : 'left';
  const anchorX = cin.type === 'fulltime' ? cx + cardW * 0.5 : textLeft;

  ctx.fillStyle = card.accentColor;
  ctx.font = `900 ${isCompact ? 9.5 : 11}px sans-serif`;
  const tagLine =
    cin.type === 'fulltime'
      ? `${card.tag} · ${card.minuteLabel}`
      : `${card.tag}  ·  ${card.minuteLabel}`;
  ctx.fillText(tagLine, anchorX, cy + (isCompact ? 13 : 16), textMaxW);

  // Main Title (Player Name & Number, or Final Score)
  ctx.fillStyle = '#f8fafc';
  ctx.font = `900 ${isCompact ? 13.5 : 17}px sans-serif`;
  const titleText =
    cin.type === 'substitution' && card.playerNumber !== undefined
      ? `▲ #${card.playerNumber} ${card.title.replace(/^Entra\s+/i, '')}`
      : card.playerNumber !== undefined && cin.type !== 'fulltime'
      ? `#${card.playerNumber}  ${card.title}`
      : card.title;
  ctx.fillText(titleText, anchorX, cy + (isCompact ? 31 : 38), textMaxW);

  // Subtitle (Club / Reason / Outgoing Player)
  ctx.fillStyle = cin.type === 'substitution' ? '#fca5a5' : '#cbd5e1';
  ctx.font = `700 ${isCompact ? 10 : 12}px sans-serif`;
  const subText =
    cin.type === 'substitution' ? `▼ ${card.subtitle}` : card.subtitle;
  ctx.fillText(subText, anchorX, cy + (isCompact ? 46 : 56), textMaxW);

  // Subtle duration progress rail along bottom edge of broadcast card
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(cx + 5, cy + cardH - 3, cardW - 5, 3);
  ctx.fillStyle = card.accentColor;
  ctx.fillRect(cx + 5, cy + cardH - 3, (cardW - 5) * progress, 3);

  ctx.restore();
}

export function renderFootballMinimap(
  ctx: CanvasRenderingContext2D,
  state: MatchRuntimeState,
  w: number,
  h: number
): void {
  ctx.clearRect(0, 0, w, h);

  // Translucent dark-glass EA FC radar with subtle mowed pitch stripes
  ctx.fillStyle = 'rgba(6, 22, 14, 0.62)';
  ctx.fillRect(0, 0, w, h);

  const pad = 4;
  const pw = w - pad * 2;
  const ph = h - pad * 2;

  const stripes = 8;
  const sw = pw / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(34, 197, 94, 0.1)' : 'rgba(16, 185, 129, 0.04)';
    ctx.fillRect(pad + i * sw, pad, sw, ph);
  }

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(pad, pad, pw, ph);

  ctx.beginPath();
  ctx.moveTo(w / 2, pad);
  ctx.lineTo(w / 2, h - pad);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(w / 2, h / 2, (CIRCLE_RADIUS / PITCH_H) * ph, 0, Math.PI * 2);
  ctx.stroke();

  const boxW = (PENALTY_BOX_DEPTH / PITCH_W) * pw;
  const boxH = ((PENALTY_BOX_Y_MAX - PENALTY_BOX_Y_MIN) / PITCH_H) * ph;
  ctx.strokeRect(pad, h / 2 - boxH / 2, boxW, boxH);
  ctx.strokeRect(w - pad - boxW, h / 2 - boxH / 2, boxW, boxH);

  // 6-yard goal boxes & penalty spots on radar
  const gBoxW = (GOAL_BOX_DEPTH / PITCH_W) * pw;
  const gBoxH = ((GOAL_BOX_Y_MAX - GOAL_BOX_Y_MIN) / PITCH_H) * ph;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 0.9;
  ctx.strokeRect(pad, h / 2 - gBoxH / 2, gBoxW, gBoxH);
  ctx.strokeRect(w - pad - gBoxW, h / 2 - gBoxH / 2, gBoxW, gBoxH);

  const penSpotOff = (PENALTY_SPOT_DIST / PITCH_W) * pw;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.fillRect(pad + penSpotOff - 0.7, h / 2 - 0.7, 1.4, 1.4);
  ctx.fillRect(w - pad - penSpotOff - 0.7, h / 2 - 0.7, 1.4, 1.4);

  // Subtle camera viewport indicator on the 2100 × 1360 pitch radar
  if (state.cameraMode === 'broadcast') {
    const camBoxW = pw * 0.54;
    const camBoxH = ph * 0.44;
    const cx = pad + (state.cameraX / PITCH_W) * pw;
    const cy = pad + (state.cameraY / PITCH_H) * ph;
    const vx = Math.max(pad, Math.min(pad + pw - camBoxW, cx - camBoxW * 0.5));
    const vy = Math.max(pad, Math.min(pad + ph - camBoxH, cy - camBoxH * 0.5));
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 0.85;
    ctx.strokeRect(vx, vy, camBoxW, camBoxH);
  }

  // Actors (using authentic club primary colors + directional cone on controlled player)
  state.actors.forEach((a) => {
    if (a.sentOff) return;
    const mx = pad + (a.x / PITCH_W) * pw;
    const my = pad + (a.y / PITCH_H) * ph;
    const isCtrl = !state.coachAutoMode && a.id === state.controlledId;

    if (isCtrl) {
      // Subtle facing cone & glow ring for active player
      ctx.fillStyle = 'rgba(74, 222, 128, 0.24)';
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.arc(mx, my, 9.5, a.facing - 0.42, a.facing + 0.42);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(134, 239, 172, 0.9)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(mx, my, 4.8, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = isCtrl
      ? '#4ade80'
      : a.isGk
      ? '#facc15'
      : a.team === 'home'
      ? '#38bdf8'
      : '#f87171';
    ctx.beginPath();
    ctx.arc(mx, my, isCtrl ? 3.2 : a.isGk ? 2.65 : 2.35, 0, Math.PI * 2);
    ctx.fill();
    if (a.isGk) {
      ctx.strokeStyle = a.team === 'home' ? '#38bdf8' : '#f87171';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  });

  // Subtle Ball Motion Trail Dots on Radar
  if (state.ball.trail.length > 1) {
    for (let ti = 0; ti < state.ball.trail.length; ti += 2) {
      const tr = state.ball.trail[ti];
      const tx = pad + (tr.x / PITCH_W) * pw;
      const ty = pad + (tr.y / PITCH_H) * ph;
      const alpha = ((ti + 1) / state.ball.trail.length) * 0.45;
      ctx.fillStyle = `rgba(254, 240, 138, ${alpha})`;
      ctx.beginPath();
      ctx.arc(tx, ty, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // High-visibility Glowing Ball Marker
  const bx = pad + (state.ball.x / PITCH_W) * pw;
  const by = pad + (state.ball.y / PITCH_H) * ph;
  ctx.fillStyle = 'rgba(250, 204, 21, 0.36)';
  ctx.beginPath();
  ctx.arc(bx, by, 5.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(bx, by, 2.7, 0, Math.PI * 2);
  ctx.fill();
}
