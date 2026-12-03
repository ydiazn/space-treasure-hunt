import { GameConfig } from '../config/GameConfig';
import { Club } from './futbolData';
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

let cachedTurfPattern: CanvasPattern | null = null;

function getTurfGrainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (cachedTurfPattern) return cachedTurfPattern;
  if (typeof document === 'undefined') return null;

  const off = document.createElement('canvas');
  off.width = 96;
  off.height = 96;
  const octx = off.getContext('2d');
  if (!octx) return null;

  // Deterministic grass blade micro-texture
  for (let i = 0; i < 320; i++) {
    const x = (i * 37) % 96;
    const y = (i * 53 + Math.floor(i / 7) * 11) % 96;
    const light = i % 2 === 0;
    octx.fillStyle = light ? 'rgba(255, 255, 255, 0.032)' : 'rgba(0, 0, 0, 0.045)';
    octx.fillRect(x, y, 2, 1.2);
    if (i % 5 === 0) {
      octx.fillRect((x + 3) % 96, (y + 1) % 96, 1.2, 2.2);
    }
  }

  cachedTurfPattern = ctx.createPattern(off, 'repeat');
  return cachedTurfPattern;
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
  fellowOpacity: number
): void {
  const w = view.width;
  const standsH = view.pitchTopY - 30;

  ctx.save();
  ctx.globalAlpha = fellowOpacity;

  // Stadium sky / roof darkness gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, view.pitchTopY);
  if (state.weather === 'noche') {
    skyGrad.addColorStop(0, '#020617');
    skyGrad.addColorStop(1, '#0c162b');
  } else if (state.weather === 'lluvia') {
    skyGrad.addColorStop(0, '#09111f');
    skyGrad.addColorStop(1, '#1a2639');
  } else {
    skyGrad.addColorStop(0, '#060c18');
    skyGrad.addColorStop(1, '#162135');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, view.pitchTopY);

  const baseParallax =
    view.mode === 'broadcast'
      ? (state.cameraX - PITCH_W * 0.5) * 3.2
      : Math.atan2(view.fwdY, view.fwdX) * 240;
  const prevParallax = view.blendFrom
    ? view.blendFrom.mode === 'broadcast'
      ? (state.prevCameraX - PITCH_W * 0.5) * 3.2
      : Math.atan2(view.blendFrom.fwdY, view.blendFrom.fwdX) * 240
    : baseParallax;
  const camParallax =
    view.blendFrom && view.blendT !== undefined
      ? prevParallax + (baseParallax - prevParallax) * view.blendT
      : baseParallax;

  // Upper Stadium Roof Girder, Cross-Truss & Floodlight Banks
  const roofH = Math.max(9, standsH * 0.13);
  const roofGrad = ctx.createLinearGradient(0, 0, 0, roofH + 5);
  roofGrad.addColorStop(0, '#020617');
  roofGrad.addColorStop(0.7, '#0f172a');
  roofGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = roofGrad;
  ctx.fillRect(0, 0, w, roofH);

  // Architectural roof truss cross-bracing & roof fascia accent
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
  ctx.lineWidth = 1;
  for (let gx = (-camParallax * 0.15) % 42; gx < w + 42; gx += 42) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx + 21, roofH);
    ctx.moveTo(gx + 21, 0);
    ctx.lineTo(gx, roofH);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.fillRect(0, roofH - 1, w, 1.5);

  // Subtle distant stadium skyline towers & arena lights above roof
  if (standsH > 46) {
    ctx.save();
    for (let sx = (-camParallax * 0.08) % 85; sx < w + 85; sx += 85) {
      const th = 10 + (Math.abs(Math.floor(sx)) % 14);
      ctx.fillStyle = state.weather === 'soleado' ? 'rgba(15, 23, 42, 0.35)' : 'rgba(2, 6, 23, 0.72)';
      ctx.fillRect(sx, Math.max(0, roofH - th * 0.4), 16, th);
      if (state.weather !== 'soleado') {
        ctx.fillStyle = 'rgba(253, 224, 71, 0.32)';
        ctx.fillRect(sx + 4, Math.max(1, roofH - th * 0.25), 2, 2);
        ctx.fillRect(sx + 10, Math.max(2, roofH - th * 0.15), 2, 2);
      }
    }
    ctx.restore();
  }

  // 4 Floodlight Towers with bloom, volumetric light cones & catwalk LED accents
  [0.14, 0.38, 0.62, 0.86].forEach((tx, idx) => {
    const fx = w * tx - (state.cameraX - PITCH_W * 0.5) * 0.65;
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1;
    ctx.fillRect(fx - 24, 2, 48, roofH + 6);
    ctx.strokeRect(fx - 24, 2, 48, roofH + 6);

    const bright = state.weather !== 'soleado';
    if (bright) {
      // Soft volumetric spotlight cone descending toward the pitch
      const coneSpread = 78 + Math.sin(timeSec * 0.8 + idx) * 6;
      const coneGrad = ctx.createLinearGradient(fx, roofH + 4, fx, standsH + 40);
      coneGrad.addColorStop(0, 'rgba(254, 249, 195, 0.14)');
      coneGrad.addColorStop(0.6, 'rgba(186, 230, 253, 0.04)');
      coneGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(fx - 18, roofH + 4);
      ctx.lineTo(fx + 18, roofH + 4);
      ctx.lineTo(fx + coneSpread, standsH + 42);
      ctx.lineTo(fx - coneSpread, standsH + 42);
      ctx.closePath();
      ctx.fill();

      const glow = ctx.createRadialGradient(fx, roofH + 3, 2, fx, roofH + 3, 48);
      glow.addColorStop(0, 'rgba(254, 249, 195, 0.68)');
      glow.addColorStop(0.45, 'rgba(186, 230, 253, 0.24)');
      glow.addColorStop(1, 'rgba(254, 249, 195, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(fx - 48, 0, 96, roofH + 50);
    }

    ctx.fillStyle = bright ? '#fef9c3' : '#e2e8f0';
    for (let row = 0; row < 2; row++) {
      for (let b = -16; b <= 16; b += 8) {
        ctx.beginPath();
        ctx.arc(fx + b, roofH + (row === 0 ? 1 : 4.5), bright ? 2.1 : 1.45, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  // Layered Concrete Stadium Tiers, VIP Skybox Strip & Animated Crowd
  const tierColors = ['#182032', '#202b42', '#283550', '#2f3e5c'];
  const rows = 5;
  const rowH = Math.max(9, (standsH - roofH) / rows);
  const excitementBoost = 1 + state.crowdExcitement * 3.3;

  for (let r = 0; r < rows; r++) {
    const ry = roofH + r * rowH;

    // Row 1 doubles as illuminated Glass VIP Skyboxes & Press Gallery strip
    if (r === 1 && standsH > 58) {
      ctx.fillStyle = '#0b1324';
      ctx.fillRect(0, ry, w, rowH);
      const boxSpacing = 62;
      const boxOff = (-camParallax * 0.28) % boxSpacing;
      for (let bx = boxOff - boxSpacing; bx < w + boxSpacing; bx += boxSpacing) {
        const warm = Math.abs(Math.floor(bx / boxSpacing)) % 2 === 0;
        const vipGrad = ctx.createLinearGradient(bx, ry + 1, bx, ry + rowH - 1);
        vipGrad.addColorStop(
          0,
          warm ? 'rgba(251, 191, 36, 0.28)' : 'rgba(56, 189, 248, 0.22)'
        );
        vipGrad.addColorStop(1, 'rgba(15, 23, 42, 0.88)');
        ctx.fillStyle = vipGrad;
        ctx.fillRect(bx + 3, ry + 1.5, boxSpacing - 6, rowH - 3);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 0.9;
        ctx.strokeRect(bx + 3, ry + 1.5, boxSpacing - 6, rowH - 3);
        // Silhouetted VIP spectators / commentators inside glass box
        ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
        ctx.beginPath();
        ctx.arc(bx + 18, ry + rowH * 0.55, 2.2, 0, Math.PI * 2);
        ctx.arc(bx + 34, ry + rowH * 0.58, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, ry + rowH - 1.5, w, 1.5);
      continue;
    }

    ctx.fillStyle = tierColors[r % tierColors.length];
    ctx.fillRect(0, ry, w, rowH);

    // Subtle club-colored tifo mosaic blocks across middle tier
    if (r === 2) {
      ctx.save();
      ctx.globalAlpha *= 0.24;
      const tifoSpan = 160;
      const tifoOff = (-camParallax * 0.34) % tifoSpan;
      for (let tx = tifoOff - tifoSpan; tx < w + tifoSpan; tx += tifoSpan) {
        ctx.fillStyle = state.homeClub.primaryColor;
        ctx.fillRect(tx + 12, ry + 2, 48, rowH - 3);
        ctx.fillStyle = state.homeClub.accentColor;
        ctx.fillRect(tx + 60, ry + 2, 16, rowH - 3);
      }
      ctx.restore();
    }

    // Concrete tier step shadow
    ctx.fillStyle = 'rgba(2, 6, 23, 0.38)';
    ctx.fillRect(0, ry, w, 1.5);

    // Detailed crowd spectators with shoulders, scarves, Mexican wave & heads
    const spacing = 10 + r * 1.15;
    const offset = (-camParallax * (0.4 + r * 0.12)) % spacing;
    for (let x = offset - spacing; x < w + spacing; x += spacing) {
      const seed = Math.abs(Math.floor(x * 0.39 + r * 23));
      const mexicanWave =
        state.crowdExcitement > 0.35
          ? Math.max(0, Math.sin(x * 0.014 - timeSec * 5.2)) *
            (state.crowdExcitement * 3.6)
          : 0;
      const jump =
        Math.sin(timeSec * (3.2 * excitementBoost) + seed) *
          (0.9 + state.crowdExcitement * 2.4) -
        mexicanWave;

      const isAwayFan = x > w * 0.76 ? seed % 3 !== 0 : seed % 6 === 0;
      const fanShirt = isAwayFan
        ? state.awayClub.primaryColor
        : seed % 3 === 0
        ? state.homeClub.secondaryColor
        : state.homeClub.primaryColor;

      // Shoulders / torso
      ctx.fillStyle = fanShirt;
      ctx.beginPath();
      ctx.roundRect(x - 3.6, ry + 3.2 + jump, 7.2, rowH * 0.56, 2);
      ctx.fill();

      // Fan scarf accent
      if (seed % 4 === 0) {
        ctx.fillStyle = isAwayFan ? state.awayClub.accentColor : state.homeClub.accentColor;
        ctx.fillRect(x - 2.6, ry + 3.8 + jump, 5.2, 1.6);
      }

      // Head + hair dot
      ctx.fillStyle = seed % 3 === 0 ? '#f0c4a0' : seed % 2 === 0 ? '#dba87d' : '#a86b43';
      ctx.beginPath();
      ctx.arc(x, ry + 2.4 + jump, 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = seed % 7 === 0 ? '#92400e' : '#0f172a';
      ctx.beginPath();
      ctx.arc(x, ry + 1.6 + jump, 1.8, Math.PI, Math.PI * 2);
      ctx.fill();

      // Waving supporter flags rising from the stands
      if (r >= 2 && seed % 29 === 0) {
        const sway = Math.sin(timeSec * (4.4 + state.crowdExcitement * 3) + seed) * 4.5;
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(x + 2, ry + 5 + jump);
        ctx.lineTo(x + 2 + sway * 0.35, ry - 9 + jump);
        ctx.stroke();

        ctx.fillStyle = isAwayFan ? state.awayClub.primaryColor : state.homeClub.primaryColor;
        ctx.beginPath();
        ctx.moveTo(x + 2 + sway * 0.35, ry - 9 + jump);
        ctx.quadraticCurveTo(
          x + 9 + sway,
          ry - 8 + jump,
          x + 15 + sway,
          ry - 5 + jump
        );
        ctx.lineTo(x + 2 + sway * 0.25, ry - 2 + jump);
        ctx.closePath();
        ctx.fill();
      }

      // Stadium camera flashes in the crowd during exciting moments
      if (state.crowdExcitement > 0.5 && (seed + Math.floor(timeSec * 12)) % 43 === 0) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.beginPath();
        ctx.arc(x, ry + 2.3 + jump, 3.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Stair aisles across stands (matching concrete stadium walkways)
  const aisleOffset = (-camParallax * 0.35) % 210;
  for (let ax = aisleOffset - 210; ax < w + 210; ax += 210) {
    const aisleGrad = ctx.createLinearGradient(0, roofH, 0, standsH);
    aisleGrad.addColorStop(0, '#475569');
    aisleGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = aisleGrad;
    ctx.beginPath();
    ctx.moveTo(ax - 7, roofH);
    ctx.lineTo(ax + 7, roofH);
    ctx.lineTo(ax + 12, standsH);
    ctx.lineTo(ax - 12, standsH);
    ctx.closePath();
    ctx.fill();

    // Stair step lines
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 1;
    for (let sy = roofH + 4; sy < standsH; sy += 6) {
      ctx.beginPath();
      ctx.moveTo(ax - 9, sy);
      ctx.lineTo(ax + 9, sy);
      ctx.stroke();
    }
  }

  // Dual Stadium Jumbotrons (Left: Live Scoreboard, Right: Live Event / Atmosphere Board)
  const drawJumbotron = (
    jx: number,
    topText: string,
    bottomText: string,
    accent: string
  ) => {
    const jy = Math.max(roofH + 3, standsH * 0.16);
    const jw = 104;
    const jh = Math.min(34, Math.max(24, standsH * 0.44));
    ctx.save();
    const jumboGrad = ctx.createLinearGradient(0, jy, 0, jy + jh);
    jumboGrad.addColorStop(0, '#020617');
    jumboGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = jumboGrad;
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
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
      : 'ESTADIO PRO';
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
  const bw = Math.min(270, w * 0.28);
  const bh = Math.min(38, standsH * 0.54);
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

  // Diagonal banner stripe & fabric wave folds
  ctx.fillStyle = state.homeClub.secondaryColor;
  ctx.beginPath();
  ctx.moveTo(-bw * 0.2, -4);
  ctx.lineTo(bw * 0.25, -4);
  ctx.lineTo(bw * 0.1, bh + 6);
  ctx.lineTo(-bw * 0.35, bh + 6);
  ctx.closePath();
  ctx.fill();

  const bFold = ctx.createLinearGradient(-bw / 2, 0, bw / 2, 0);
  bFold.addColorStop(0, 'rgba(0,0,0,0.22)');
  bFold.addColorStop(0.28, 'rgba(255,255,255,0.12)');
  bFold.addColorStop(0.6, 'rgba(0,0,0,0.16)');
  bFold.addColorStop(0.85, 'rgba(255,255,255,0.1)');
  bFold.addColorStop(1, 'rgba(0,0,0,0.2)');
  ctx.fillStyle = bFold;
  ctx.fillRect(-bw / 2, -4, bw, bh + 10);

  drawClubCrestCanvas(ctx, state.homeClub, -bw * 0.34, bh * 0.5, Math.min(14, bh * 0.38));

  ctx.font = `900 ${Math.max(11, Math.round(bh * 0.45))}px sans-serif`;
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

  // Silver Metallic Guardrail & Pitch Walkway
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, standsH - 3, w, 6);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, standsH - 4.5, w, 1.8);
  for (let rx = (-camParallax * 0.38) % 26; rx < w + 26; rx += 26) {
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(rx, standsH - 4.5, 1.5, 4.5);
  }

  // Glossy 3D Reactive LED Perimeter Boards
  const boardY = standsH + 2;
  const boardH = 26;
  const isGoalFlash = state.phase === 'goal_celebration';
  const isSetPieceFlash =
    state.setPiece?.kind === 'penalty' ||
    state.setPiece?.kind === 'free_kick_direct' ||
    state.setPiece?.kind === 'free_kick_indirect';
  const ledGrad = ctx.createLinearGradient(0, boardY, w, boardY);
  if (isGoalFlash) {
    const pulse = Math.sin(timeSec * 12) > 0;
    ledGrad.addColorStop(0, pulse ? '#b45309' : '#0f172a');
    ledGrad.addColorStop(0.5, pulse ? '#facc15' : '#ca8a04');
    ledGrad.addColorStop(1, pulse ? '#b45309' : '#0f172a');
  } else if (isSetPieceFlash) {
    ledGrad.addColorStop(0, '#091534');
    ledGrad.addColorStop(0.3, '#0e7490');
    ledGrad.addColorStop(0.7, '#1d4ed8');
    ledGrad.addColorStop(1, '#091534');
  } else {
    ledGrad.addColorStop(0, '#071c4a');
    ledGrad.addColorStop(0.25, '#1d4ed8');
    ledGrad.addColorStop(0.5, '#0a2666');
    ledGrad.addColorStop(0.75, '#1d4ed8');
    ledGrad.addColorStop(1, '#061942');
  }
  ctx.fillStyle = ledGrad;
  ctx.fillRect(0, boardY, w, boardH);

  // Repeating animated LED panels
  const panelSpan = 320;
  const boardMidY = boardY + boardH / 2 + 1;
  const animScroll = isGoalFlash ? timeSec * 120 : timeSec * 24;
  const scrollOffset = ((-camParallax * 0.52 - animScroll) % panelSpan + panelSpan) % panelSpan;

  for (let px = scrollOffset - panelSpan; px < w + panelSpan; px += panelSpan) {
    // Diagonal light streaks between panels
    ctx.fillStyle = isGoalFlash
      ? 'rgba(255, 255, 255, 0.35)'
      : 'rgba(56, 189, 248, 0.34)';
    [182, 202, 236].forEach((dx, idx) => {
      const sw = idx === 1 ? 16 : 10;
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
      ctx.fillStyle = '#020617';
      ctx.fillText('★ ¡GOOOOOL! ★', px + 24, boardMidY + 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('★ ¡GOOOOOL! ★', px + 23, boardMidY);
    } else if (state.setPiece?.kind === 'penalty') {
      ctx.font = '900 13.5px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#facc15';
      ctx.fillText('¡PENALTI DECISIVO!', px + 24, boardMidY);
    } else if (
      state.setPiece?.kind === 'free_kick_direct' ||
      state.setPiece?.kind === 'free_kick_indirect'
    ) {
      ctx.font = '900 13.5px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('TIRO LIBRE', px + 24, boardMidY);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`• ${state.homeClub.shortName} vs ${state.awayClub.shortName}`, px + 108, boardMidY);
    } else {
      // Classic Soccer Ball Icon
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
      ctx.fillStyle = '#facc15';
      ctx.fillText('PRO', px + 97, boardMidY);
      ctx.font = '800 10px sans-serif';
      ctx.fillStyle = 'rgba(224, 242, 254, 0.9)';
      ctx.fillText(`${state.homeClub.shortName} vs ${state.awayClub.shortName}`, px + 132, boardMidY);
    }
  }

  // Gloss top rim + ground shadow
  ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.fillRect(0, boardY, w, 1.5);
  ctx.fillStyle = '#020617';
  ctx.fillRect(0, boardY + boardH - 2, w, 3);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.fillRect(0, boardY + boardH + 1, w, 4);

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
      { x: -7.5, y: -6.5 },
      { x: PITCH_W + 7.5, y: -6.5 },
      { x: PITCH_W + 7.5, y: PITCH_H + 6.5 },
      { x: -7.5, y: PITCH_H + 6.5 },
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

  // Alternating mowed grass stripes in perspective (28-stripe grand stadium layout)
  const stripeCount = 28;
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

    ctx.fillStyle =
      state.weather === 'noche'
        ? i % 2 === 0
          ? '#226314'
          : '#2c7a1c'
        : state.weather === 'lluvia'
        ? i % 2 === 0
          ? '#287019'
          : '#328520'
        : i % 2 === 0
        ? '#2d8619'
        : '#42a825';
    ctx.beginPath();
    clippedQuad.forEach((pt, idx) => {
      const proj = projectPoint(pt.x, pt.y, 0, view);
      if (idx === 0) ctx.moveTo(proj.sx, proj.sy);
      else ctx.lineTo(proj.sx, proj.sy);
    });
    ctx.closePath();
    ctx.fill();
  }

  // Subtle horizontal cross-mow bands for European stadium checkerboard grass sheen
  const crossBandCount = 14;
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
      state.weather === 'noche'
        ? 'rgba(255, 255, 255, 0.032)'
        : 'rgba(255, 255, 255, 0.045)';
    ctx.beginPath();
    bandQuad.forEach((pt, idx) => {
      const proj = projectPoint(pt.x, pt.y, 0, view);
      if (idx === 0) ctx.moveTo(proj.sx, proj.sy);
      else ctx.lineTo(proj.sx, proj.sy);
    });
    ctx.closePath();
    ctx.fill();
  }

  // Procedural grass blade micro-texture overlay
  const grain = getTurfGrainPattern(ctx);
  if (grain) {
    ctx.fillStyle = grain;
    ctx.fillRect(0, view.pitchTopY, w, h - view.pitchTopY);
  }

  // Subtle painted center-circle turf crest watermark
  if (getPointDepth(PITCH_W * 0.5, PITCH_H * 0.5, view) > 2.5) {
    const midP = projectPoint(PITCH_W * 0.5, PITCH_H * 0.5, 0, view);
    ctx.save();
    ctx.globalAlpha *= 0.14;
    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = Math.max(1.2, 2.2 * midP.scale);
    ctx.beginPath();
    ctx.ellipse(
      midP.sx,
      midP.sy,
      26 * midP.scale,
      15 * midP.scale,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.restore();
  }

  // Subtle worn turf patches inside 6-yard goalmouths, penalty spots & center circle
  [
    [3.8, PITCH_H * 0.5, 36, 20],
    [PITCH_W - 3.8, PITCH_H * 0.5, 36, 20],
    [PENALTY_SPOT_DIST, PITCH_H * 0.5, 12, 6.5],
    [PITCH_W - PENALTY_SPOT_DIST, PITCH_H * 0.5, 12, 6.5],
    [PITCH_W * 0.5, PITCH_H * 0.5, 18, 10],
  ].forEach(([gx, gy, rx, ry]) => {
    if (getPointDepth(gx, gy, view) < 2.2) return;
    const gp = projectPoint(gx, gy, 0, view);
    const wearGrad = ctx.createRadialGradient(
      gp.sx,
      gp.sy,
      2,
      gp.sx,
      gp.sy,
      rx * gp.scale
    );
    wearGrad.addColorStop(0, 'rgba(72, 62, 28, 0.22)');
    wearGrad.addColorStop(1, 'rgba(72, 62, 28, 0)');
    ctx.fillStyle = wearGrad;
    ctx.beginPath();
    ctx.ellipse(gp.sx, gp.sy, rx * gp.scale, ry * gp.scale, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Painted Technical Areas, Glass Team Dugouts, Pacing Head Coaches & Warming-Up Subs
  [
    { x: PITCH_W * 0.36, club: state.homeClub, dir: 1 },
    { x: PITCH_W * 0.64, club: state.awayClub, dir: -1 },
  ].forEach(({ x, club, dir }, tIdx) => {
    // White painted technical area box in front of dugout
    const taEdges: Array<[number, number, number, number]> = [
      [x - 7.5, -3.1, x + 7.5, -3.1],
      [x + 7.5, -3.1, x + 7.5, -0.9],
      [x + 7.5, -0.9, x - 7.5, -0.9],
      [x - 7.5, -0.9, x - 7.5, -3.1],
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
    const p1 = projectPoint(x - 7.4, -4.4, 0, view);
    const p2 = projectPoint(x + 7.4, -4.4, 0, view);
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
    const coolerX = x + dir * 8.4;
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

  // Pitch-side Broadcast TV Cameras & Photographers behind both goal lines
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

  // Spare match balls resting neatly along the touchline
  [PITCH_W * 0.28, PITCH_W * 0.72].forEach((bx) => {
    if (getPointDepth(bx, -1.6, view) < 2.4) return;
    const bp = projectPoint(bx, -1.6, 0, view);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(bp.sx + 1, bp.sy + 1, 2.3 * bp.scale, 1.2 * bp.scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(bp.sx, bp.sy - 1.2 * bp.scale, 2.1 * bp.scale, 0, Math.PI * 2);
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

  // Slide Tackle Turf Skid Marks
  state.skidMarks.forEach((sk) => {
    const clipped = clipSegmentNearPlane(sk.x1, sk.y1, sk.x2, sk.y2, view);
    if (!clipped) return;
    const a = projectPoint(clipped[0], clipped[1], 0, view);
    const b = projectPoint(clipped[2], clipped[3], 0, view);
    ctx.strokeStyle = `rgba(38, 28, 16, ${Math.min(0.46, sk.life * 0.12)})`;
    ctx.lineWidth = Math.max(1.2, 3 * a.scale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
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
          x: ca.cx + Math.cos(ang) * 1.8,
          y: ca.cy + Math.sin(ang) * 1.8,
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

  drawMarkings('rgba(0, 0, 0, 0.24)', 4);
  drawMarkings('rgba(255, 255, 255, 0.9)', 2.2);

  // Center & Penalty Spots
  [
    [PITCH_W * 0.5, PITCH_H * 0.5, 3.4],
    [PENALTY_SPOT_DIST, PITCH_H * 0.5, 2.8],
    [PITCH_W - PENALTY_SPOT_DIST, PITCH_H * 0.5, 2.8],
  ].forEach(([sx, sy, rad]) => {
    if (getPointDepth(sx, sy, view) < 1.6) return;
    const sp = projectPoint(sx, sy, 0, view);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.ellipse(sp.sx, sp.sy, (rad + 1.1) * sp.scale, (rad + 1.1) * 0.65 * sp.scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(sp.sx, sp.sy, rad * sp.scale, rad * 0.65 * sp.scale, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // 4 Corner Flags with shadow & wind flutter
  [
    [0, 0],
    [PITCH_W, 0],
    [0, PITCH_H],
    [PITCH_W, PITCH_H],
  ].forEach(([cx, cy], idx) => {
    if (getPointDepth(cx, cy, view) < 2.0) return;
    const base = projectPoint(cx, cy, 0, view);
    const top = projectPoint(cx, cy, 1.45, view);
    const flutter = Math.sin(timeSec * 5.2 + idx * 1.4) * 2.2 * base.scale;
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(base.sx, base.sy);
    ctx.lineTo(base.sx + 7 * base.scale, base.sy + 3 * base.scale);
    ctx.stroke();

    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(base.sx, base.sy);
    ctx.lineTo(top.sx, top.sy);
    ctx.stroke();

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(top.sx, top.sy);
    ctx.quadraticCurveTo(
      top.sx + 4.8 * base.scale,
      top.sy + 1.2 * base.scale + flutter * 0.5,
      top.sx + 9.2 * base.scale,
      top.sy + 2.4 * base.scale + flutter
    );
    ctx.lineTo(top.sx, top.sy + 6 * base.scale);
    ctx.closePath();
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
  const backX = isRight ? PITCH_W + 2.7 + ripple * 0.6 : -2.7 - ripple * 0.6;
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

  // Ground shadow cast inside goalmouth
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.beginPath();
  ctx.moveTo(frontTopBase.sx, frontTopBase.sy);
  ctx.lineTo(backTopBase.sx + 4, backTopBase.sy + 2);
  ctx.lineTo(backBotBase.sx + 4, backBotBase.sy + 2);
  ctx.lineTo(frontBotBase.sx, frontBotBase.sy);
  ctx.closePath();
  ctx.fill();

  // Translucent net backdrop
  ctx.fillStyle = 'rgba(226, 232, 240, 0.16)';
  ctx.beginPath();
  ctx.moveTo(frontTop.sx, frontTop.sy);
  ctx.lineTo(backTop.sx, backTop.sy);
  ctx.lineTo(backBot.sx, backBot.sy);
  ctx.lineTo(backBotBase.sx, backBotBase.sy);
  ctx.lineTo(backTopBase.sx, backTopBase.sy);
  ctx.lineTo(frontTopBase.sx, frontTopBase.sy);
  ctx.closePath();
  ctx.fill();

  // Side net triangles
  ctx.strokeStyle =
    ripple > 0.1 ? 'rgba(250, 204, 21, 0.72)' : 'rgba(241, 245, 249, 0.45)';
  ctx.lineWidth = 1;

  for (let i = 1; i <= 10; i++) {
    const t = i / 11;
    const ny = GOAL_Y_MIN + (GOAL_Y_MAX - GOAL_Y_MIN) * t;
    const p1 = projectPoint(gx, ny, gh, view);
    const p2 = projectPoint(backX, ny, gh * 0.92, view);
    const p3 = projectPoint(backX, ny, 0, view);
    ctx.beginPath();
    ctx.moveTo(p1.sx, p1.sy);
    ctx.lineTo(p2.sx, p2.sy);
    ctx.lineTo(p3.sx, p3.sy);
    ctx.stroke();
  }
  for (let hIdx = 1; hIdx <= 5; hIdx++) {
    const hz = (gh * hIdx) / 6;
    const p1 = projectPoint(backX, GOAL_Y_MIN, hz, view);
    const p2 = projectPoint(backX, GOAL_Y_MAX, hz, view);
    ctx.beginPath();
    ctx.moveTo(p1.sx, p1.sy);
    ctx.lineTo(p2.sx, p2.sy);
    ctx.stroke();
  }

  // Side net horizontal lines
  [GOAL_Y_MIN, GOAL_Y_MAX].forEach((sideY) => {
    for (let hIdx = 1; hIdx <= 4; hIdx++) {
      const hz = (gh * hIdx) / 5;
      const s1 = projectPoint(gx, sideY, hz, view);
      const s2 = projectPoint(backX, sideY, hz * 0.92, view);
      ctx.beginPath();
      ctx.moveTo(s1.sx, s1.sy);
      ctx.lineTo(s2.sx, s2.sy);
      ctx.stroke();
    }
  });

  // Steel back support stanchions + diagonal tension guy-ropes & net ground anchors
  const guyX = isRight ? backX + 1.6 : backX - 1.6;
  const guyTopBase = projectPoint(guyX, GOAL_Y_MIN - 0.5, 0, view);
  const guyBotBase = projectPoint(guyX, GOAL_Y_MAX + 0.5, 0, view);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.65)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(backTop.sx, backTop.sy);
  ctx.lineTo(guyTopBase.sx, guyTopBase.sy);
  ctx.moveTo(backBot.sx, backBot.sy);
  ctx.lineTo(guyBotBase.sx, guyBotBase.sy);
  ctx.stroke();

  // Rear support stanchion frame
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(frontTop.sx, frontTop.sy);
  ctx.lineTo(backTop.sx, backTop.sy);
  ctx.lineTo(backTopBase.sx, backTopBase.sy);
  ctx.lineTo(backBotBase.sx, backBotBase.sy);
  ctx.lineTo(backBot.sx, backBot.sy);
  ctx.lineTo(frontBot.sx, frontBot.sy);
  ctx.stroke();

  // In-goal camera pod mounted inside back stanchion
  const camPod = projectPoint(backX, GOAL_Y_MIN + 1.2, 0.45, view);
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(camPod.sx, camPod.sy, Math.max(1.5, 2.2 * camPod.scale), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(camPod.sx, camPod.sy, Math.max(0.7, 0.9 * camPod.scale), 0, Math.PI * 2);
  ctx.fill();

  // Main 3D-shaded white goal frame (dark edge + white core + specular glint)
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const tracePosts = () => {
    ctx.beginPath();
    ctx.moveTo(frontTopBase.sx, frontTopBase.sy);
    ctx.lineTo(frontTop.sx, frontTop.sy);
    ctx.lineTo(frontBot.sx, frontBot.sy);
    ctx.lineTo(frontBotBase.sx, frontBotBase.sy);
  };

  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 6.2;
  tracePosts();
  ctx.stroke();

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 4.2;
  tracePosts();
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.6;
  tracePosts();
  ctx.stroke();

  ctx.restore();
}

function drawTaperedSegment(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  w1: number,
  x2: number,
  y2: number,
  w2: number,
  fillStyle: string | CanvasGradient
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  ctx.fillStyle = fillStyle;
  ctx.beginPath();
  ctx.moveTo(x1 + nx * w1 * 0.5, y1 + ny * w1 * 0.5);
  ctx.lineTo(x2 + nx * w2 * 0.5, y2 + ny * w2 * 0.5);
  ctx.lineTo(x2 - nx * w2 * 0.5, y2 - ny * w2 * 0.5);
  ctx.lineTo(x1 - nx * w1 * 0.5, y1 - ny * w1 * 0.5);
  ctx.closePath();
  ctx.fill();
}

function hashPlayerSeed(id: string, num: number): number {
  let h = num * 31 + 17;
  for (let i = 0; i < id.length; i++) {
    h = (h * 33 + id.charCodeAt(i)) >>> 0;
  }
  return h;
}

function drawFootballPlayer(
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
  isCallingForPass = false
): void {
  const pos = projectPoint(actor.x, actor.y, 0, view);
  const realHeight = actor.player.heightCm ?? 180;
  // Expressive authentic stature scaling (168cm ~ 0.91x -> 200cm ~ 1.13x)
  const heightScale = 0.91 + ((realHeight - 168) / 32) * 0.22;
  const realBuild = actor.player.bodyBuild;
  const buildScale =
    realBuild === 'broad'
      ? 1.11
      : realBuild === 'muscular'
      ? 1.05
      : realBuild === 'lean'
      ? 0.91
      : realBuild === 'athletic'
      ? 0.99
      : actor.isGk || actor.player.pos === 'DEF'
      ? 1.05
      : actor.player.pos === 'DEL'
      ? 0.97
      : 1.0;
  const s = (view.scaleXBase / 9.0) * pos.scale * heightScale;
  const isSliding = actor.slideTimer > 0;
  const isDiving = actor.diveTimer > 0;
  const speed = Math.hypot(actor.vx, actor.vy);
  const idleBreath =
    speed < 0.6
      ? Math.sin(timeSec * 3.1 + actor.slotIndex * 0.9) * 0.45 * s
      : 0;
  const celebHop = isCelebrating
    ? Math.abs(Math.sin(timeSec * 7.5 + actor.slotIndex * 1.1)) * 3.8 * s
    : 0;
  const strideSin = speed > 0.6 ? Math.sin(actor.animPhase) : 0;
  const strideCos = speed > 0.6 ? Math.cos(actor.animPhase) : 0;
  const cosF = Math.cos(actor.facing);
  const sinF = Math.sin(actor.facing);
  const dirSign = cosF >= 0 ? 1 : -1;
  const facingBack = sinF < -0.25;
  const facingFront = sinF > 0.32;
  const gkReady = actor.isGk && !isDiving && !isCelebrating && speed < 1.3;

  // Real physical traits from player profile (graceful fallback for custom career players)
  const seed = hashPlayerSeed(actor.player.id, actor.player.number);
  const fallbackHairStyles = ['fade', 'curly', 'parted', 'mohawk', 'ponytail', 'headband'] as const;
  const fallbackBeards = ['none', 'stubble', 'beard', 'goatee'] as const;
  const hairStyle = actor.player.hairStyle ?? fallbackHairStyles[seed % fallbackHairStyles.length];
  const beardStyle = actor.player.beardStyle ?? fallbackBeards[(seed >> 3) % fallbackBeards.length];
  const hasWristTape =
    !actor.isGk &&
    (actor.player.wristTape !== undefined ? actor.player.wristTape : (seed >> 5) % 4 === 0);
  const hasAnkleTape = (seed >> 6) % 2 === 0;
  const hasLowSocks = !actor.isGk && Boolean(actor.player.lowSocks);
  const hasLongJerseySleeve = actor.isGk || Boolean(actor.player.longSleeves);
  const hasLongUndersleeve =
    !hasLongJerseySleeve &&
    !actor.isGk &&
    weather !== 'soleado' &&
    (seed >> 7) % 3 === 0;
  const cleatPalette = ['#f97316', '#38bdf8', '#f8fafc', '#facc15', '#f43f5e', '#a3e635'];
  const cleatMain = isControlled
    ? '#f97316'
    : actor.isGk
    ? '#84cc16'
    : cleatPalette[seed % cleatPalette.length];
  const cleatAccent = cleatMain === '#f8fafc' ? '#0f172a' : '#f8fafc';
  const lowStam = actor.stamina < 30;
  const hasMudSmudge = actor.stamina < 62 || isSliding;

  ctx.save();
  ctx.translate(pos.sx, pos.sy - celebHop);

  // Sprint aerodynamic motion streaks behind high-speed runners
  if (speed > 9.4 && !isSliding && !isDiving) {
    ctx.save();
    ctx.globalAlpha *= Math.min(0.42, (speed - 9.2) * 0.08);
    ctx.strokeStyle = isControlled ? '#86efac' : '#e2e8f0';
    ctx.lineWidth = Math.max(1, 1.3 * s);
    ctx.lineCap = 'round';
    [-16 * s, -22 * s, -27 * s].forEach((syOff, lIdx) => {
      const len = (8 + lIdx * 3) * s;
      ctx.beginPath();
      ctx.moveTo(-dirSign * 6 * s, syOff);
      ctx.lineTo(-dirSign * (6 * s + len), syOff + 1.5 * s);
      ctx.stroke();
    });
    ctx.restore();
  }

  // Active Controlled Luminous Emerald Floor Halo (turns amber-orange when stamina < 30%)
  if (isControlled) {
    ctx.save();
    ctx.translate(0, celebHop);
    const haloGrad = ctx.createRadialGradient(0, 1 * s, 2 * s, 0, 1 * s, 22 * s);
    haloGrad.addColorStop(0, lowStam ? 'rgba(251, 146, 60, 0.42)' : 'rgba(74, 222, 128, 0.42)');
    haloGrad.addColorStop(0.7, lowStam ? 'rgba(249, 115, 22, 0.16)' : 'rgba(34, 197, 94, 0.16)');
    haloGrad.addColorStop(1, 'rgba(34, 197, 94, 0)');
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.ellipse(0, 1 * s, 22 * s, 9.8 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(0, 1 * s, 17.5 * s, 7.6 * s, 0, 0, Math.PI * 2);
    ctx.strokeStyle = lowStam ? '#fb923c' : '#4ade80';
    ctx.lineWidth = 2.3 * s;
    ctx.shadowColor = lowStam ? '#f97316' : '#22c55e';
    ctx.shadowBlur = 9;
    ctx.stroke();

    const ax = cosF * 21 * s;
    const ay = sinF * 9 * s + 1 * s;
    ctx.translate(ax, ay);
    ctx.rotate(actor.facing);
    ctx.fillStyle = lowStam ? '#fed7aa' : '#86efac';
    ctx.beginPath();
    ctx.moveTo(5.2 * s, 0);
    ctx.lineTo(-1.8 * s, -3.4 * s);
    ctx.lineTo(-1.8 * s, 3.4 * s);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (isPassTarget) {
    ctx.save();
    ctx.translate(0, celebHop);
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.ellipse(0, 1 * s, 14 * s, 6.2 * s, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.9)';
    ctx.lineWidth = 1.8 * s;
    ctx.stroke();
    ctx.restore();
  }

  // Realistic Angled Stadium Cast Shadow + Multi-Floodlight Secondary Fill Shadow + Contact AO
  ctx.save();
  ctx.translate(0, celebHop);
  const hopShadowShrink = Math.max(0.75, 1 - celebHop * 0.04);
  if (weather !== 'soleado') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
    ctx.beginPath();
    ctx.ellipse(
      -3.4 * s,
      1.4 * s,
      (isSliding ? 15 : 10) * s * hopShadowShrink,
      3.8 * s * hopShadowShrink,
      0.14,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.beginPath();
  ctx.ellipse(
    3.2 * s,
    1.5 * s,
    (isSliding ? 18 : 11.5) * s * hopShadowShrink,
    4.2 * s * hopShadowShrink,
    -0.14,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.beginPath();
  ctx.ellipse(
    0,
    1.1 * s,
    (isSliding ? 13 : 7.5) * s * hopShadowShrink,
    2.8 * s * hopShadowShrink,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();

  // Body tilt / athletic lean / injured fallen pose
  if (actor.injured || actor.injuryDownTimer > 0) {
    ctx.translate(0, -3.5 * s);
    ctx.rotate(dirSign * -1.18);
  } else if (isSliding) {
    ctx.rotate(dirSign * -1.02);
  } else if (isDiving) {
    const screenDiveTilt =
      view.mode === 'broadcast'
        ? actor.diveDir
        : actor.diveDir * (view.rightY >= 0 ? 1 : -1);
    ctx.rotate(screenDiveTilt * 0.98);
  } else if (speed > 1.5) {
    ctx.rotate(dirSign * Math.min(0.17, speed * 0.016));
  }

  const shirtPrimary = actor.isGk ? club.gkColor : club.primaryColor;
  const shirtSecondary = actor.isGk ? '#047857' : club.secondaryColor;
  const shortsCol = actor.isGk ? '#0f172a' : club.shortsColor;
  const socksCol = actor.isGk ? club.gkColor : club.socksColor;
  const undersleeveCol = club.secondaryColor === shirtPrimary ? '#0f172a' : club.secondaryColor;

  const kickExt = actor.kickTimer > 0 ? Math.sin(actor.kickTimer * Math.PI * 3) * 8.5 : 0;

  // 2-Segment Articulated Leg Helper (Thigh -> Knee -> Contoured Calf + Shin Guard -> Ankle Tape -> Studded Cleat)
  const drawRealisticLeg = (
    hipX: number,
    phase: number,
    kickShift: number,
    isBack: boolean
  ) => {
    const swing = speed > 0.6 ? Math.sin(phase) : 0;
    const kneeBend =
      speed > 0.6 ? Math.max(0, -Math.cos(phase)) * 2.6 * s : gkReady ? 1.4 * s : 0;
    const lift = speed > 0.6 ? Math.max(0, Math.sin(phase + 0.5)) * 2.6 * s : 0;

    const hipY = -14.8 * s;
    const kneeX =
      hipX +
      (swing * 4.5 * dirSign + kickShift * 0.55) * s +
      (gkReady ? (hipX > 0 ? 1.6 : -1.6) * s : 0);
    const kneeY = -8.2 * s - lift * 0.45 + (gkReady ? 0.8 * s : 0);
    const footX =
      hipX +
      (swing * 6.8 * dirSign - kneeBend * 0.65 * dirSign + kickShift) * s +
      (gkReady ? (hipX > 0 ? 2.4 : -2.4) * s : 0);
    const footY = -0.5 * s - lift;

    ctx.save();

    // Muscular Thigh (skin with subtle quad highlight & depth shading)
    drawTaperedSegment(
      ctx,
      hipX,
      hipY,
      3.75 * s * buildScale,
      kneeX,
      kneeY,
      2.55 * s,
      actor.player.skinColor
    );
    // Subtle front quad highlight
    if (!isBack) {
      drawTaperedSegment(
        ctx,
        hipX + dirSign * 0.45 * s,
        hipY,
        1.1 * s,
        kneeX + dirSign * 0.35 * s,
        kneeY,
        0.7 * s,
        'rgba(255, 255, 255, 0.14)'
      );
    } else {
      drawTaperedSegment(
        ctx,
        hipX,
        hipY,
        3.75 * s * buildScale,
        kneeX,
        kneeY,
        2.55 * s,
        'rgba(0,0,0,0.24)'
      );
    }

    // Knee joint cap + subtle grass/mud smudge late in match
    ctx.fillStyle = actor.player.skinColor;
    ctx.beginPath();
    ctx.arc(kneeX, kneeY, 1.3 * s, 0, Math.PI * 2);
    ctx.fill();
    if (hasMudSmudge && !isBack) {
      ctx.fillStyle = 'rgba(66, 52, 24, 0.32)';
      ctx.beginPath();
      ctx.ellipse(kneeX + dirSign * 0.3 * s, kneeY + 0.2 * s, 1.15 * s, 0.8 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // High Sock OR Low-Slung Sock (e.g. Grealish / Pedri / Kvaratskhelia)
    const sockTopRatio = hasLowSocks ? 0.38 : 0.0;
    const sockStartX = kneeX + (footX - kneeX) * sockTopRatio;
    const sockStartY = kneeY + (footY - kneeY) * sockTopRatio;
    const midX = (kneeX + footX) * 0.5 - dirSign * 0.4 * s;
    const midY = (kneeY + footY) * 0.5 - 0.5 * s;

    if (hasLowSocks) {
      // Exposed muscular upper calf skin above low sock
      drawTaperedSegment(ctx, kneeX, kneeY, 2.45 * s, sockStartX, sockStartY, 2.65 * s, actor.player.skinColor);
      if (isBack) {
        drawTaperedSegment(ctx, kneeX, kneeY, 2.45 * s, sockStartX, sockStartY, 2.65 * s, 'rgba(0,0,0,0.24)');
      }
      drawTaperedSegment(ctx, sockStartX, sockStartY, 2.7 * s, footX, footY, 1.6 * s, socksCol);
    } else {
      drawTaperedSegment(ctx, kneeX, kneeY, 2.45 * s, midX, midY, 2.8 * s, socksCol);
      drawTaperedSegment(ctx, midX, midY, 2.8 * s, footX, footY, 1.6 * s, socksCol);
    }

    // Subtle shin-guard contour highlight along front of sock
    if (!isBack) {
      drawTaperedSegment(
        ctx,
        sockStartX + dirSign * 0.55 * s,
        sockStartY + 0.9 * s,
        0.85 * s,
        midX + dirSign * 0.85 * s,
        midY + 0.9 * s,
        0.65 * s,
        'rgba(255, 255, 255, 0.18)'
      );
    } else {
      drawTaperedSegment(ctx, sockStartX, sockStartY, 2.45 * s, footX, footY, 1.6 * s, 'rgba(0,0,0,0.24)');
    }

    // Dual-stripe pro sock top cuff trim
    drawTaperedSegment(
      ctx,
      sockStartX,
      sockStartY,
      2.6 * s,
      sockStartX + (footX - sockStartX) * 0.15,
      sockStartY + (footY - sockStartY) * 0.15,
      2.65 * s,
      club.accentColor
    );
    drawTaperedSegment(
      ctx,
      sockStartX + (footX - sockStartX) * 0.19,
      sockStartY + (footY - sockStartY) * 0.19,
      2.65 * s,
      sockStartX + (footX - sockStartX) * 0.26,
      sockStartY + (footY - sockStartY) * 0.26,
      2.68 * s,
      '#ffffff'
    );

    // White athletic ankle tape band above cleat
    if (hasAnkleTape) {
      drawTaperedSegment(
        ctx,
        kneeX + (footX - kneeX) * 0.8,
        kneeY + (footY - kneeY) * 0.8,
        1.9 * s,
        kneeX + (footX - kneeX) * 0.95,
        kneeY + (footY - kneeY) * 0.95,
        1.75 * s,
        '#f1f5f9'
      );
    }

    // Sculpted Football Boot (Heel Counter -> Laces -> Toebox -> Studded Soleplate)
    const bootDir = gkReady ? (hipX >= 0 ? 1 : -1) : dirSign;
    ctx.save();
    ctx.translate(footX, footY);

    // Visible metallic cleats / studs under soleplate
    ctx.fillStyle = '#e2e8f0';
    [-0.9, 0.8, 2.5, 3.6].forEach((studX) => {
      ctx.beginPath();
      ctx.arc(bootDir * studX * s, 1.45 * s, 0.42 * s, 0, Math.PI * 2);
      ctx.fill();
    });

    // Dark soleplate
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.ellipse(bootDir * 1.45 * s, 0.95 * s, 3.5 * s, 1.1 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted Boot Upper
    ctx.fillStyle = isBack ? '#cbd5e1' : cleatMain;
    ctx.beginPath();
    ctx.moveTo(-bootDir * 1.5 * s, 0.6 * s);
    ctx.lineTo(-bootDir * 1.6 * s, -1.15 * s);
    ctx.quadraticCurveTo(bootDir * 0.8 * s, -1.65 * s, bootDir * 4.5 * s, 0.15 * s);
    ctx.quadraticCurveTo(bootDir * 4.6 * s, 1.0 * s, bootDir * 2.2 * s, 1.0 * s);
    ctx.closePath();
    ctx.fill();

    // Contrast heel counter + lacing & speed swoosh stripe
    ctx.fillStyle = isBack ? '#475569' : '#0f172a';
    ctx.fillRect(-bootDir * 1.6 * s, -0.95 * s, bootDir * 1.2 * s, 1.5 * s);

    ctx.strokeStyle = isBack ? 'rgba(15, 23, 42, 0.45)' : cleatAccent;
    ctx.lineWidth = 0.85 * s;
    ctx.beginPath();
    ctx.moveTo(0, -0.7 * s);
    ctx.lineTo(bootDir * 2.4 * s, 0.32 * s);
    ctx.stroke();

    ctx.restore();
    ctx.restore();
  };

  // Draw Back Leg then Front Leg
  const hipSpacing = gkReady ? 3.5 * s : 2.35 * s;
  drawRealisticLeg(-dirSign * hipSpacing, actor.animPhase + Math.PI, 0, true);
  drawRealisticLeg(dirSign * hipSpacing, actor.animPhase, kickExt * dirSign, false);

  // Tailored Athletic Shorts with waistband, side-stripe accent, crease fold & printed thigh number
  const shortsTopY = -19.2 * s + (gkReady ? 1.5 * s : 0);
  const shortsBotY = -12.5 * s + (gkReady ? 1.5 * s : 0);
  const shW = 5.3 * s * buildScale;
  ctx.save();
  ctx.fillStyle = shortsCol;
  ctx.beginPath();
  ctx.moveTo(-shW, shortsTopY);
  ctx.lineTo(shW, shortsTopY);
  ctx.lineTo(shW + 1.2 * s, shortsBotY);
  ctx.lineTo(0.8 * s, shortsBotY + 0.45 * s);
  ctx.lineTo(0, shortsBotY - 1.45 * s);
  ctx.lineTo(-0.8 * s, shortsBotY + 0.45 * s);
  ctx.lineTo(-(shW + 1.2 * s), shortsBotY);
  ctx.closePath();
  ctx.fill();
  ctx.clip();

  // Side accent stripes along shorts outer seams
  ctx.strokeStyle = actor.isGk ? club.gkColor : club.accentColor;
  ctx.lineWidth = 1.25 * s;
  ctx.beginPath();
  ctx.moveTo(-shW + 0.4 * s, shortsTopY);
  ctx.lineTo(-(shW + 0.7 * s), shortsBotY);
  ctx.moveTo(shW - 0.4 * s, shortsTopY);
  ctx.lineTo(shW + 0.7 * s, shortsBotY);
  ctx.stroke();

  // Waistband elastic trim
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.fillRect(-shW - 1 * s, shortsTopY, (shW + 1 * s) * 2, 1.2 * s);

  // Subtle mud smudge on shorts if sliding / late game
  if (hasMudSmudge) {
    ctx.fillStyle = 'rgba(66, 52, 24, 0.25)';
    ctx.beginPath();
    ctx.ellipse(-dirSign * 2.8 * s, shortsBotY - 1.8 * s, 2.2 * s, 1.3 * s, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shorts sunlight + crease shadow
  const shShade = ctx.createLinearGradient(-6 * s, shortsTopY, 6 * s, shortsBotY);
  shShade.addColorStop(0, 'rgba(255,255,255,0.14)');
  shShade.addColorStop(1, 'rgba(0,0,0,0.3)');
  ctx.fillStyle = shShade;
  ctx.fillRect(-shW - 2 * s, shortsTopY, (shW + 2 * s) * 2, shortsBotY - shortsTopY + 2 * s);

  // Small printed player number on shorts thigh when scale is readable
  if (s > 0.75) {
    ctx.font = `900 ${Math.max(4.5, Math.round(4.1 * s))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = shortsCol === '#f8fafc' || shortsCol === '#ffffff' ? '#0f172a' : '#facc15';
    ctx.fillText(String(actor.player.number), dirSign * 3.1 * s, shortsBotY - 2.2 * s);
  }
  ctx.restore();

  // Shorts subtle outline
  ctx.strokeStyle = 'rgba(2, 6, 23, 0.36)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(-shW, shortsTopY);
  ctx.lineTo(shW, shortsTopY);
  ctx.lineTo(shW + 1.2 * s, shortsBotY);
  ctx.lineTo(0.8 * s, shortsBotY + 0.45 * s);
  ctx.lineTo(0, shortsBotY - 1.45 * s);
  ctx.lineTo(-0.8 * s, shortsBotY + 0.45 * s);
  ctx.lineTo(-(shW + 1.2 * s), shortsBotY);
  ctx.closePath();
  ctx.stroke();

  // Helper to render detailed GK glove or athletic hand + wrist tape
  const drawHandOrGlove = (hx: number, hy: number, isBackArm: boolean) => {
    if (actor.isGk) {
      // Two-tone Pro Goalkeeper Glove (wrist strap + palm + thumb)
      ctx.save();
      ctx.translate(hx, hy);
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, 0.8 * s, 1.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isBackArm ? '#eab308' : '#fef08a';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.ellipse(0, -0.3 * s, 2.35 * s, 2.65 * s, dirSign * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Latex palm highlight & thumb
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-dirSign * 1.3 * s, -0.4 * s, 0.85 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = actor.player.skinColor;
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.arc(hx, hy, 1.38 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  };

  // Back Arm (Shoulder -> Elbow -> Hand; raises in celebration or extends when GK diving)
  const torsoTopY = -31.8 * s + (gkReady ? 2.2 * s : 0) + idleBreath;
  const torsoBotY = -18.5 * s + (gkReady ? 1.6 * s : 0) + idleBreath * 0.4;
  const shHalfW = 6.45 * s * buildScale;
  const backShX = -dirSign * (shHalfW - 0.7 * s);
  const backShY = torsoTopY + 2.2 * s;
  const backElbX = isCelebrating
    ? backShX - dirSign * 3.8 * s
    : isDiving
    ? backShX - dirSign * 3.8 * s
    : backShX - dirSign * (1.8 - strideSin * 2.3) * s - (gkReady ? dirSign * 2.6 * s : 0);
  const backElbY = isCelebrating
    ? backShY - 4.4 * s
    : isDiving
    ? backShY - 4.5 * s
    : backShY + 5.2 * s - (gkReady ? 1.8 * s : 0);
  const backHandX = isCelebrating
    ? backElbX - dirSign * 1.4 * s
    : isDiving
    ? backElbX - dirSign * 2.5 * s
    : backElbX + dirSign * (1.2 + strideCos * 1.5) * s;
  const backHandY = isCelebrating
    ? backElbY - 5.2 * s
    : isDiving
    ? backElbY - 5.2 * s
    : backElbY + 4.8 * s;

  drawTaperedSegment(ctx, backShX, backShY, 3.65 * s, backElbX, backElbY, 2.85 * s, shirtPrimary);
  drawTaperedSegment(ctx, backShX, backShY, 3.65 * s, backElbX, backElbY, 2.85 * s, 'rgba(0,0,0,0.24)');
  const backForearmCol = hasLongJerseySleeve
    ? shirtPrimary
    : hasLongUndersleeve
    ? undersleeveCol
    : actor.player.skinColor;
  drawTaperedSegment(ctx, backElbX, backElbY, 2.45 * s, backHandX, backHandY, 1.7 * s, backForearmCol);
  drawTaperedSegment(ctx, backElbX, backElbY, 2.45 * s, backHandX, backHandY, 1.7 * s, 'rgba(0,0,0,0.22)');
  drawHandOrGlove(backHandX, backHandY, true);

  // V-Tapered Athletic Torso (Curved Shoulders -> Chest -> Tailored Waist)
  const waistHalfW = 5.1 * s * buildScale;
  const hemFlutter = speed > 4.5 ? Math.sin(timeSec * 14 + actor.slotIndex) * 0.45 * s : 0;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-shHalfW, torsoTopY + 1.2 * s);
  ctx.quadraticCurveTo(-shHalfW * 0.5, torsoTopY - 0.65 * s, 0, torsoTopY);
  ctx.quadraticCurveTo(shHalfW * 0.5, torsoTopY - 0.65 * s, shHalfW, torsoTopY + 1.2 * s);
  ctx.lineTo(waistHalfW + hemFlutter, torsoBotY);
  ctx.quadraticCurveTo(0, torsoBotY + 0.85 * s, -waistHalfW + hemFlutter, torsoBotY);
  ctx.closePath();
  ctx.fillStyle = shirtPrimary;
  ctx.fill();
  ctx.clip();

  // Kit Pattern + Breathable Side Mesh Panels
  if (!actor.isGk && club.kitPattern === 'stripes') {
    ctx.fillStyle = shirtSecondary;
    ctx.fillRect(-5.0 * s, torsoTopY - 1 * s, 2.3 * s, 15.5 * s);
    ctx.fillRect(-1.1 * s, torsoTopY - 1 * s, 2.2 * s, 15.5 * s);
    ctx.fillRect(2.7 * s, torsoTopY - 1 * s, 2.3 * s, 15.5 * s);
  } else if (!actor.isGk && club.kitPattern === 'sash') {
    ctx.fillStyle = shirtSecondary;
    ctx.beginPath();
    ctx.moveTo(-6.8 * s, torsoTopY);
    ctx.lineTo(-2.5 * s, torsoTopY);
    ctx.lineTo(6.8 * s, torsoBotY + 1 * s);
    ctx.lineTo(2.5 * s, torsoBotY + 1 * s);
    ctx.closePath();
    ctx.fill();
  } else if (!actor.isGk && club.kitPattern === 'diamond') {
    ctx.fillStyle = shirtSecondary;
    ctx.fillRect(-6.8 * s, (torsoTopY + torsoBotY) * 0.5 - 1.5 * s, 13.6 * s, 3.2 * s);
  } else if (actor.isGk) {
    // Goalkeeper geometric chest chevron pattern
    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    ctx.beginPath();
    ctx.moveTo(-shHalfW, torsoTopY + 4.5 * s);
    ctx.lineTo(0, torsoTopY + 8.5 * s);
    ctx.lineTo(shHalfW, torsoTopY + 4.5 * s);
    ctx.lineTo(shHalfW, torsoTopY + 6.8 * s);
    ctx.lineTo(0, torsoTopY + 10.8 * s);
    ctx.lineTo(-shHalfW, torsoTopY + 6.8 * s);
    ctx.closePath();
    ctx.fill();
  }

  // Side ventilation mesh trim
  ctx.fillStyle = club.accentColor;
  ctx.globalAlpha = 0.42;
  ctx.fillRect(-shHalfW, torsoTopY + 4 * s, 1.3 * s, 10 * s);
  ctx.fillRect(shHalfW - 1.3 * s, torsoTopY + 4 * s, 1.3 * s, 10 * s);
  ctx.globalAlpha = 1;

  // Shoulder seam piping
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
  ctx.lineWidth = 0.9 * s;
  ctx.beginPath();
  ctx.moveTo(-shHalfW + 0.4 * s, torsoTopY + 1.5 * s);
  ctx.lineTo(-2.3 * s, torsoTopY + 0.4 * s);
  ctx.moveTo(shHalfW - 0.4 * s, torsoTopY + 1.5 * s);
  ctx.lineTo(2.3 * s, torsoTopY + 0.4 * s);
  ctx.stroke();

  // Directional Sunlight, Rain Wet Specular & Realistic Cloth Crease Shadows
  const torsoLight = ctx.createLinearGradient(-shHalfW, torsoTopY, shHalfW, torsoBotY);
  torsoLight.addColorStop(0, weather === 'lluvia' ? 'rgba(224, 242, 254, 0.3)' : 'rgba(255, 255, 255, 0.24)');
  torsoLight.addColorStop(0.5, 'rgba(255, 255, 255, 0.02)');
  torsoLight.addColorStop(1, 'rgba(0, 0, 0, 0.35)');
  ctx.fillStyle = torsoLight;
  ctx.fillRect(-shHalfW - 1 * s, torsoTopY - 2 * s, (shHalfW + 1 * s) * 2, 18 * s);

  // Subtle fabric fold wrinkles near chest & waist
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.lineWidth = 0.8 * s;
  ctx.beginPath();
  ctx.moveTo(-3.8 * s, torsoBotY - 2.6 * s);
  ctx.quadraticCurveTo(0, torsoBotY - 1.7 * s, 3.5 * s, torsoBotY - 3.1 * s);
  ctx.moveTo(-2.4 * s, torsoBotY - 5.4 * s);
  ctx.quadraticCurveTo(0.8 * s, torsoBotY - 4.7 * s, 3.2 * s, torsoBotY - 5.9 * s);
  ctx.stroke();

  ctx.restore();

  // Torso subtle silhouette outline
  ctx.beginPath();
  ctx.moveTo(-shHalfW, torsoTopY + 1.2 * s);
  ctx.quadraticCurveTo(-shHalfW * 0.5, torsoTopY - 0.65 * s, 0, torsoTopY);
  ctx.quadraticCurveTo(shHalfW * 0.5, torsoTopY - 0.65 * s, shHalfW, torsoTopY + 1.2 * s);
  ctx.lineTo(waistHalfW + hemFlutter, torsoBotY);
  ctx.quadraticCurveTo(0, torsoBotY + 0.85 * s, -waistHalfW + hemFlutter, torsoBotY);
  ctx.closePath();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.44)';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // Tailored Dual-Tone V-Neck Collar
  ctx.fillStyle = actor.isGk ? '#0f172a' : club.accentColor;
  ctx.beginPath();
  ctx.moveTo(-2.45 * s, torsoTopY + 0.15 * s);
  ctx.lineTo(2.45 * s, torsoTopY + 0.15 * s);
  ctx.lineTo(0, torsoTopY + 2.65 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = actor.player.skinColor;
  ctx.beginPath();
  ctx.moveTo(-1.45 * s, torsoTopY + 0.15 * s);
  ctx.lineTo(1.45 * s, torsoTopY + 0.15 * s);
  ctx.lineTo(0, torsoTopY + 1.65 * s);
  ctx.closePath();
  ctx.fill();

  // Dorsal Surname + Bold Outlined Jersey Number OR Front Club Crest + Sponsor + Chest Number
  const numText = String(actor.player.number);
  const darkShirt = club.id === 'rma' && !actor.isGk ? '#0f172a' : '#facc15';
  if (!facingFront) {
    // Readable dorsal surname when camera is close, crisp nameplate bar at broadcast distance
    const lastName = (actor.player.name.split(' ').slice(-1)[0] || '').toUpperCase().slice(0, 9);
    if (s >= 1.15 && lastName) {
      ctx.font = `900 ${Math.max(4, Math.round(3.1 * s))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = club.id === 'rma' && !actor.isGk ? '#0f172a' : '#ffffff';
      ctx.fillText(lastName, 0, torsoTopY + 3.1 * s);
    } else {
      ctx.fillStyle =
        club.id === 'rma' && !actor.isGk
          ? 'rgba(15, 23, 42, 0.55)'
          : 'rgba(255, 255, 255, 0.62)';
      ctx.fillRect(-3.2 * s, torsoTopY + 3.0 * s, 6.4 * s, 0.85 * s);
    }
    ctx.font = `900 ${Math.max(7, Math.round(7.6 * s))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle =
      club.id === 'rma' && !actor.isGk ? '#ffffff' : 'rgba(2, 6, 23, 0.84)';
    ctx.lineWidth = 2;
    ctx.strokeText(numText, 0, torsoTopY + 7.7 * s);
    ctx.fillStyle = actor.isGk ? '#0f172a' : darkShirt;
    ctx.fillText(numText, 0, torsoTopY + 7.7 * s);
  } else {
    // Front view: Detailed miniature club crest shield + kit manufacturer mark + sponsor stripe + front number
    // Left chest shield crest
    ctx.fillStyle = club.accentColor;
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.65)';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(1.7 * s, torsoTopY + 3.1 * s);
    ctx.lineTo(3.5 * s, torsoTopY + 3.1 * s);
    ctx.lineTo(3.5 * s, torsoTopY + 4.4 * s);
    ctx.lineTo(2.6 * s, torsoTopY + 5.4 * s);
    ctx.lineTo(1.7 * s, torsoTopY + 4.4 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Right chest brand swoosh dot
    ctx.fillStyle = club.id === 'rma' && !actor.isGk ? '#0f172a' : '#f8fafc';
    ctx.fillRect(-3.3 * s, torsoTopY + 3.5 * s, 1.8 * s, 0.65 * s);

    // Subtle sponsor chest wordmark bar
    ctx.fillStyle =
      club.id === 'rma' && !actor.isGk
        ? 'rgba(15, 23, 42, 0.68)'
        : 'rgba(255, 255, 255, 0.78)';
    ctx.fillRect(-3.5 * s, torsoTopY + 6.9 * s, 7.0 * s, 1.25 * s);

    // Small front jersey number
    ctx.font = `900 ${Math.max(5.5, Math.round(4.9 * s))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = actor.isGk ? '#0f172a' : darkShirt;
    ctx.fillText(numText, 0, torsoTopY + 9.8 * s);
  }

  // Front Arm (Short/Long Sleeve -> Captain Armband -> Forearm -> Wrist Tape -> Hand / GK Glove)
  const frontShX = dirSign * (shHalfW - 0.6 * s);
  const frontShY = torsoTopY + 2.3 * s;
  const raisingCallArm = isCallingForPass && !isDiving && !isSliding;
  const frontElbX = isCelebrating
    ? frontShX + dirSign * 3.9 * s
    : isDiving
    ? frontShX + dirSign * 4.2 * s
    : raisingCallArm
    ? frontShX + dirSign * 3.1 * s
    : frontShX + dirSign * (2.2 + strideSin * 2.5) * s + (gkReady ? dirSign * 2.7 * s : 0);
  const frontElbY = isCelebrating
    ? frontShY - 4.6 * s
    : isDiving
    ? frontShY - 4.8 * s
    : raisingCallArm
    ? frontShY - 2.6 * s
    : frontShY + 5.2 * s - (gkReady ? 1.8 * s : 0);
  const frontHandX = isCelebrating
    ? frontElbX + dirSign * 1.4 * s
    : isDiving
    ? frontElbX + dirSign * 3.2 * s
    : raisingCallArm
    ? frontElbX + dirSign * 1.6 * s + Math.sin(timeSec * 8) * 0.9 * s
    : frontElbX + dirSign * (1.8 + strideCos * 1.5) * s;
  const frontHandY = isCelebrating
    ? frontElbY - 5.4 * s
    : isDiving
    ? frontElbY - 5.5 * s
    : raisingCallArm
    ? frontElbY - 4.8 * s
    : frontElbY + 4.4 * s - (gkReady ? 1.2 * s : 0);

  // Upper arm sleeve
  drawTaperedSegment(ctx, frontShX, frontShY, 3.85 * s, frontElbX, frontElbY, 2.95 * s, shirtPrimary);
  // Distinct Captain's Armband wrapped mid-bicep
  if (actor.isCaptain) {
    drawTaperedSegment(
      ctx,
      frontShX + (frontElbX - frontShX) * 0.42,
      frontShY + (frontElbY - frontShY) * 0.42,
      3.45 * s,
      frontShX + (frontElbX - frontShX) * 0.68,
      frontShY + (frontElbY - frontShY) * 0.68,
      3.25 * s,
      '#facc15'
    );
    drawTaperedSegment(
      ctx,
      frontShX + (frontElbX - frontShX) * 0.51,
      frontShY + (frontElbY - frontShY) * 0.51,
      3.4 * s,
      frontShX + (frontElbX - frontShX) * 0.58,
      frontShY + (frontElbY - frontShY) * 0.58,
      3.35 * s,
      '#0f172a'
    );
  }
  // Sleeve cuff trim
  drawTaperedSegment(
    ctx,
    frontShX + (frontElbX - frontShX) * 0.76,
    frontShY + (frontElbY - frontShY) * 0.76,
    3.1 * s,
    frontElbX,
    frontElbY,
    2.95 * s,
    club.accentColor
  );

  // Forearm (bare skin, thermal compression undersleeve, or GK long padded sleeve)
  const frontForearmCol = hasLongJerseySleeve
    ? shirtPrimary
    : hasLongUndersleeve
    ? undersleeveCol
    : actor.player.skinColor;
  drawTaperedSegment(ctx, frontElbX, frontElbY, 2.45 * s, frontHandX, frontHandY, 1.68 * s, frontForearmCol);
  if (actor.isGk) {
    // Goalkeeper padded elbow guard
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.beginPath();
    ctx.arc(frontElbX, frontElbY, 1.35 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // Athletic white wrist tape / sweatband
  if (hasWristTape) {
    drawTaperedSegment(
      ctx,
      frontElbX + (frontHandX - frontElbX) * 0.72,
      frontElbY + (frontHandY - frontElbY) * 0.72,
      2.0 * s,
      frontElbX + (frontHandX - frontElbX) * 0.92,
      frontElbY + (frontHandY - frontElbY) * 0.92,
      1.85 * s,
      '#f8fafc'
    );
  }
  drawHandOrGlove(frontHandX, frontHandY, false);

  // Muscular Neck with chin shadow
  const headCenterY = torsoTopY - 4.75 * s;
  drawTaperedSegment(
    ctx,
    0,
    torsoTopY + 0.6 * s,
    2.65 * s,
    0,
    headCenterY + 2.4 * s,
    2.1 * s,
    actor.player.skinColor
  );
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.fillRect(-1.15 * s, headCenterY + 2.2 * s, 2.3 * s, 1.3 * s);

  // Realistic Oval Head (~1:6.2 head-to-body athletic ratio)
  const headRx = 3.18 * s;
  const headRy = 3.88 * s;

  // Back ponytail / flowing braids sway (behind head when facing front/side)
  if ((hairStyle === 'ponytail' || hairStyle === 'braids') && !facingBack) {
    const tailSway = Math.sin(timeSec * 8 + actor.animPhase) * (speed > 1 ? 1.5 : 0.4) * s;
    ctx.fillStyle = actor.player.hairColor;
    if (hairStyle === 'ponytail') {
      ctx.beginPath();
      ctx.ellipse(
        -dirSign * 3.15 * s + tailSway * 0.3,
        headCenterY - 0.7 * s + Math.abs(tailSway) * 0.2,
        1.4 * s,
        2.3 * s,
        dirSign * 0.45,
        0,
        Math.PI * 2
      );
      ctx.fill();
    } else {
      // Swept hanging braids behind head (Camavinga, Koundé, Sané, Leão, Aké, Simons)
      for (let b = 0; b < 3; b++) {
        ctx.strokeStyle = actor.player.hairColor;
        ctx.lineWidth = 1.05 * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-dirSign * (1.8 + b * 0.55) * s, headCenterY - 1.8 * s);
        ctx.quadraticCurveTo(
          -dirSign * (3.2 + b * 0.45) * s + tailSway * 0.35,
          headCenterY + 0.1 * s,
          -dirSign * (2.6 + b * 0.65) * s + tailSway * 0.55,
          headCenterY + (1.7 + b * 0.35) * s
        );
        ctx.stroke();
      }
    }
  }

  // Side Ear(s)
  ctx.fillStyle = actor.player.skinColor;
  if (facingFront || facingBack) {
    ctx.beginPath();
    ctx.ellipse(-headRx * 0.96, headCenterY + 0.15 * s, 0.72 * s, 1.1 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(headRx * 0.96, headCenterY + 0.15 * s, 0.72 * s, 1.1 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.ellipse(-dirSign * 2.85 * s, headCenterY + 0.2 * s, 0.85 * s, 1.2 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head oval with directional skin lighting
  const faceGrad = ctx.createRadialGradient(
    dirSign * 0.9 * s,
    headCenterY - 0.9 * s,
    0.4 * s,
    0,
    headCenterY,
    headRy * 1.1
  );
  faceGrad.addColorStop(0, actor.player.skinColor);
  faceGrad.addColorStop(1, actor.player.skinColor);
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(0, headCenterY, headRx, headRy, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle jaw shadow & cheek contour
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, headCenterY + 0.22 * s, headRx, headRy, 0, 0.25, Math.PI - 0.25);
  ctx.fill();

  // Real Facial Hair Variety (none / stubble / full beard / goatee)
  if (!facingBack && beardStyle !== 'none') {
    ctx.fillStyle =
      beardStyle === 'stubble' ? 'rgba(15, 23, 42, 0.23)' : 'rgba(15, 23, 42, 0.56)';
    if (beardStyle === 'stubble' || beardStyle === 'beard') {
      ctx.beginPath();
      ctx.ellipse(
        facingFront ? 0 : dirSign * 0.45 * s,
        headCenterY + 1.35 * s,
        headRx * (beardStyle === 'beard' ? 0.94 : 0.84),
        headRy * (beardStyle === 'beard' ? 0.72 : 0.58),
        0,
        0.08,
        Math.PI - 0.08
      );
      ctx.fill();
    } else if (beardStyle === 'goatee') {
      ctx.beginPath();
      ctx.ellipse(
        facingFront ? 0 : dirSign * 1.0 * s,
        headCenterY + 2.35 * s,
        headRx * 0.42,
        headRy * 0.34,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  // 10 Authentic Sculpted Hairstyles
  ctx.fillStyle = actor.player.hairColor;
  if (hairStyle === 'bald') {
    // Clean shaven crown highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.ellipse(dirSign * 0.5 * s, headCenterY - 2.3 * s, headRx * 0.45, headRy * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (facingBack) {
    if (hairStyle === 'afro') {
      // Big voluminous curly afro (Cucurella, Witsel, Adeyemi)
      ctx.beginPath();
      ctx.arc(0, headCenterY - 1.1 * s, headRx * 1.48, 0, Math.PI * 2);
      ctx.fill();
      [-2.8, 0, 2.8].forEach((ox) => {
        ctx.beginPath();
        ctx.arc(ox * s, headCenterY - 2.2 * s, 1.9 * s, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (hairStyle === 'curly') {
      ctx.beginPath();
      ctx.arc(0, headCenterY - 0.95 * s, headRx * 1.18, 0, Math.PI * 2);
      ctx.fill();
    } else if (hairStyle === 'braids') {
      // Full hanging braids from behind
      ctx.beginPath();
      ctx.ellipse(0, headCenterY - 1.1 * s, headRx * 1.05, headRy * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();
      const sway = Math.sin(timeSec * 8 + actor.animPhase) * (speed > 1 ? 1.0 : 0.2) * s;
      ctx.strokeStyle = actor.player.hairColor;
      ctx.lineWidth = 1.05 * s;
      ctx.lineCap = 'round';
      [-2.1, -1.0, 0, 1.0, 2.1].forEach((bx) => {
        ctx.beginPath();
        ctx.moveTo(bx * s, headCenterY - 1.5 * s);
        ctx.lineTo(bx * s + sway * 0.4, headCenterY + 2.6 * s);
        ctx.stroke();
      });
    } else if (hairStyle === 'mohawk') {
      ctx.beginPath();
      ctx.ellipse(0, headCenterY - 1.3 * s, headRx * 0.52, headRy * 0.95, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (hairStyle === 'buzz') {
      ctx.globalAlpha = 0.82;
      ctx.beginPath();
      ctx.ellipse(0, headCenterY - 0.8 * s, headRx * 1.01, headRy * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else {
      ctx.beginPath();
      ctx.ellipse(0, headCenterY - 0.55 * s, headRx * 1.05, headRy * 0.92, 0, 0, Math.PI * 2);
      ctx.fill();
      if (hairStyle === 'ponytail') {
        // Prominent bun / ponytail knot at back (Haaland, van Dijk, Núñez)
        ctx.beginPath();
        ctx.arc(0, headCenterY - 0.8 * s, 1.75 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    if (hairStyle === 'afro') {
      // Iconic voluminous curly afro silhouette (Cucurella, Witsel, Adeyemi)
      [-2.7, -1.4, 0, 1.4, 2.7].forEach((ox, idx) => {
        ctx.beginPath();
        ctx.arc(
          (ox - dirSign * 0.25) * s,
          headCenterY - (2.6 + (idx % 2) * 0.65) * s,
          1.85 * s,
          0,
          Math.PI * 2
        );
        ctx.fill();
      });
      ctx.beginPath();
      ctx.arc(-dirSign * 2.5 * s, headCenterY - 0.4 * s, 1.75 * s, 0, Math.PI * 2);
      ctx.arc(dirSign * 2.1 * s, headCenterY - 1.2 * s, 1.55 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-dirSign * 0.35 * s, headCenterY - 1.7 * s, headRx * 1.28, headRy * 0.86, 0, Math.PI * 0.8, Math.PI * 2.2);
      ctx.fill();
    } else if (hairStyle === 'curly') {
      // Textured curly crown (Lamine Yamal, Salah, Rodrygo, Musiala)
      [-1.8, -0.7, 0.5, 1.7].forEach((ox, idx) => {
        ctx.beginPath();
        ctx.arc(
          (ox - dirSign * 0.3) * s,
          headCenterY - (2.85 + (idx % 2) * 0.45) * s,
          1.45 * s,
          0,
          Math.PI * 2
        );
        ctx.fill();
      });
      ctx.beginPath();
      ctx.ellipse(-dirSign * 0.45 * s, headCenterY - 1.5 * s, headRx * 1.08, headRy * 0.78, 0, Math.PI * 0.85, Math.PI * 2.15);
      ctx.fill();
    } else if (hairStyle === 'braids') {
      // Textured braided crown with side locks
      [-1.6, -0.5, 0.6, 1.6].forEach((ox) => {
        ctx.beginPath();
        ctx.arc((ox - dirSign * 0.2) * s, headCenterY - 2.9 * s, 1.15 * s, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.beginPath();
      ctx.ellipse(-dirSign * 0.45 * s, headCenterY - 1.55 * s, headRx * 1.06, headRy * 0.72, 0, Math.PI * 0.85, Math.PI * 2.15);
      ctx.fill();
    } else if (hairStyle === 'mohawk') {
      ctx.beginPath();
      ctx.moveTo(-dirSign * 1.8 * s, headCenterY - 2.4 * s);
      ctx.quadraticCurveTo(0, headCenterY - 5.3 * s, dirSign * 2.1 * s, headCenterY - 2.4 * s);
      ctx.lineTo(dirSign * 1.2 * s, headCenterY - 1.7 * s);
      ctx.lineTo(-dirSign * 1.6 * s, headCenterY - 1.5 * s);
      ctx.closePath();
      ctx.fill();
    } else if (hairStyle === 'buzz') {
      // Ultra-tight cropped buzzcut (Mbappé, Rüdiger, Walker, Konaté, Tchouaméni)
      ctx.globalAlpha = 0.86;
      ctx.beginPath();
      ctx.ellipse(-dirSign * 0.25 * s, headCenterY - 1.35 * s, headRx * 0.99, headRy * 0.68, 0, Math.PI * 0.92, Math.PI * 2.08);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (hairStyle === 'parted' || hairStyle === 'headband') {
      // Sleek parted or flowing hair (Modrić, Griezmann, Grealish, Kane, De Bruyne, Calafiori)
      ctx.beginPath();
      ctx.ellipse(
        -dirSign * 0.35 * s,
        headCenterY - 1.45 * s,
        headRx * (hairStyle === 'headband' ? 1.14 : 1.08),
        headRy * (hairStyle === 'headband' ? 0.88 : 0.82),
        -dirSign * 0.12,
        Math.PI * 0.8,
        Math.PI * 2.2
      );
      ctx.fill();
    } else {
      // Clean high-fade / ponytail top
      ctx.beginPath();
      ctx.ellipse(-dirSign * 0.45 * s, headCenterY - 1.25 * s, headRx * 1.03, headRy * 0.78, 0, Math.PI * 0.85, Math.PI * 2.15);
      ctx.fill();
    }
  }

  // Athletic Headband accessory (Modrić, Griezmann, Grealish, Szoboszlai, Calafiori)
  if (hairStyle === 'headband') {
    ctx.strokeStyle = club.accentColor === '#0f172a' ? '#f8fafc' : club.accentColor;
    ctx.lineWidth = 1.25 * s;
    ctx.beginPath();
    ctx.moveTo(-headRx * 0.98, headCenterY - 1.65 * s);
    ctx.quadraticCurveTo(0, headCenterY - 2.25 * s, headRx * 0.98, headCenterY - 1.65 * s);
    ctx.stroke();
  }

  // Subtle hair highlight sheen
  if (hairStyle !== 'bald') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.beginPath();
    ctx.ellipse(-dirSign * 0.4 * s, headCenterY - 2.75 * s, headRx * 0.52, headRy * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle realistic brows, eyes, nose bridge & low-stamina forehead sweat sheen
  if (!facingBack) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 0.55 * s;
    if (facingFront) {
      // Brows
      ctx.beginPath();
      ctx.moveTo(-1.7 * s, headCenterY - 0.95 * s);
      ctx.lineTo(-0.55 * s, headCenterY - 0.9 * s);
      ctx.moveTo(0.55 * s, headCenterY - 0.9 * s);
      ctx.lineTo(1.7 * s, headCenterY - 0.95 * s);
      ctx.stroke();
      // Eyes
      ctx.beginPath();
      ctx.arc(-1.12 * s, headCenterY - 0.28 * s, 0.44 * s, 0, Math.PI * 2);
      ctx.arc(1.12 * s, headCenterY - 0.28 * s, 0.44 * s, 0, Math.PI * 2);
      ctx.fill();
      // Subtle nose shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
      ctx.fillRect(-0.22 * s, headCenterY - 0.15 * s, 0.44 * s, 1.05 * s);
    } else {
      // Profile brow & eye
      ctx.beginPath();
      ctx.moveTo(dirSign * 0.95 * s, headCenterY - 0.95 * s);
      ctx.lineTo(dirSign * 2.05 * s, headCenterY - 0.9 * s);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(dirSign * 1.52 * s, headCenterY - 0.28 * s, 0.45 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle perspiration glistening on forehead when stamina is low
    if (lowStam) {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.62)';
      ctx.beginPath();
      ctx.arc(dirSign * 0.65 * s, headCenterY - 1.45 * s, 0.4 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Booked Yellow Card Badge
  if (actor.yellowCards > 0) {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1;
    ctx.fillRect(5.5 * s, headCenterY - 4.5 * s, 3.6 * s, 5 * s);
    ctx.strokeRect(5.5 * s, headCenterY - 4.5 * s, 3.6 * s, 5 * s);
  }

  // Controlled Player Beveled Emerald Overhead Triangle + Nameplate + Power Bar
  if (isControlled) {
    ctx.save();
    if (isSliding) ctx.rotate(-dirSign * -1.02);
    else if (speed > 1.5) ctx.rotate(-dirSign * Math.min(0.17, speed * 0.016));

    const triTipY = headCenterY - 7.5 * s;
    const triGrad = ctx.createLinearGradient(0, triTipY - 9 * s, 0, triTipY);
    triGrad.addColorStop(0, '#86efac');
    triGrad.addColorStop(0.45, '#22c55e');
    triGrad.addColorStop(1, '#15803d');
    ctx.fillStyle = triGrad;
    ctx.strokeStyle = '#052e16';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, triTipY);
    ctx.lineTo(-5.5 * s, triTipY - 8.2 * s);
    ctx.lineTo(5.5 * s, triTipY - 8.2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, triTipY - 11.4 * s, 1.5 * s, 0, Math.PI * 2);
    ctx.fill();

    const shortName = actor.player.name.split(' ')[0];
    ctx.font = `800 ${Math.max(9, Math.round(9.2 * s))}px sans-serif`;
    const nw = ctx.measureText(shortName).width + 12;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.84)';
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(-nw / 2, 11.5 * s, nw, 13 * s, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(shortName, 0, 18 * s);

    if (shootCharge > 0.04) {
      const barW = 30 * s;
      const barH = 5 * s;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
      ctx.beginPath();
      ctx.roundRect(-barW / 2, triTipY - 17 * s, barW, barH, 2.5);
      ctx.fill();
      ctx.fillStyle =
        shootCharge > 0.8 ? '#ef4444' : shootCharge > 0.45 ? '#facc15' : '#22c55e';
      ctx.fillRect(-barW / 2 + 1, triTipY - 17 * s + 1, (barW - 2) * shootCharge, barH - 2);
    }
    ctx.restore();
  }

  // Medical Cross Indicator for Injured Player
  if (actor.injured || actor.injuryDownTimer > 0) {
    ctx.save();
    ctx.rotate(-dirSign * -1.18);
    ctx.translate(0, 3.5 * s);
    const badgeY = -34 * s;
    const r = 6.2 * s;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 1.8 * s;
    ctx.beginPath();
    ctx.arc(0, badgeY, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-r * 0.52, badgeY - r * 0.18, r * 1.04, r * 0.36);
    ctx.fillRect(-r * 0.18, badgeY - r * 0.52, r * 0.36, r * 1.04);
    ctx.restore();
  }

  ctx.restore();
}

function drawReferee(
  ctx: CanvasRenderingContext2D,
  state: MatchRuntimeState,
  view: CameraView
): void {
  const ref = state.referee;
  const pos = projectPoint(ref.x, ref.y, 0, view);
  const s = (view.scaleXBase / 9.2) * pos.scale;
  const speed = Math.hypot(ref.vx, ref.vy);
  const stride = speed > 0.4 ? Math.sin(ref.animPhase) : 0;
  const dirSign = Math.cos(ref.facing) >= 0 ? 1 : -1;

  ctx.save();
  ctx.translate(pos.sx, pos.sy);

  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(2 * s, 1.4 * s, 9.5 * s, 3.6 * s, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // Tapered Referee Legs, Socks with Yellow Trim & Black Boots
  [-1, 1].forEach((side) => {
    const swing = side * stride * 4.4 * s;
    drawTaperedSegment(ctx, side * 2 * s, -14 * s, 3.1 * s, side * 2 * s + swing * 0.6, -7 * s, 2.2 * s, '#e0a980');
    drawTaperedSegment(ctx, side * 2 * s + swing * 0.6, -7 * s, 2.2 * s, side * 2 * s + swing, -0.4 * s, 1.5 * s, '#0f172a');
    drawTaperedSegment(
      ctx,
      side * 2 * s + swing * 0.6,
      -7 * s,
      2.35 * s,
      side * 2 * s + swing * 0.68,
      -5.7 * s,
      2.2 * s,
      '#eab308'
    );
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.ellipse(side * 2 * s + swing + dirSign * 1.4 * s, 0.3 * s, 3.2 * s, 1.3 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Back Swinging Arm
  drawTaperedSegment(
    ctx,
    -dirSign * 5.2 * s,
    -28.5 * s,
    2.9 * s,
    -dirSign * (6.2 - stride * 2) * s,
    -23.2 * s,
    2.2 * s,
    '#eab308'
  );
  drawTaperedSegment(
    ctx,
    -dirSign * (6.2 - stride * 2) * s,
    -23.2 * s,
    1.9 * s,
    -dirSign * (5.6 - stride * 2.8) * s,
    -18.8 * s,
    1.4 * s,
    '#e0a980'
  );

  // Shorts
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(-4.8 * s, -18.5 * s);
  ctx.lineTo(4.8 * s, -18.5 * s);
  ctx.lineTo(5.6 * s, -12.8 * s);
  ctx.lineTo(-5.6 * s, -12.8 * s);
  ctx.closePath();
  ctx.fill();

  // Tapered Referee Kit with Collar, Breast Pocket & FIFA Badge
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.moveTo(-5.8 * s, -30.5 * s);
  ctx.lineTo(5.8 * s, -30.5 * s);
  ctx.lineTo(4.6 * s, -18.2 * s);
  ctx.lineTo(-4.6 * s, -18.2 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.38)';
  ctx.lineWidth = 0.85;
  ctx.stroke();

  // Black collar & chest pockets + official referee crest
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-2.1 * s, -30.2 * s, 4.2 * s, 2.2 * s);
  ctx.fillRect(-3.8 * s, -26.2 * s, 2.6 * s, 2.4 * s);
  ctx.fillRect(1.2 * s, -26.2 * s, 2.6 * s, 2.4 * s);
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(2.5 * s, -25 * s, 0.8 * s, 0, Math.PI * 2);
  ctx.fill();

  // Front Arm (holds watch / whistle when not showing card)
  if (ref.cardTimer <= 0) {
    const fElbX = dirSign * (6.2 + stride * 2) * s;
    const fHandX = dirSign * (6.8 + stride * 2.8) * s;
    drawTaperedSegment(ctx, dirSign * 5.2 * s, -28.5 * s, 2.9 * s, fElbX, -23.2 * s, 2.2 * s, '#eab308');
    drawTaperedSegment(ctx, fElbX, -23.2 * s, 1.9 * s, fHandX, -19.2 * s, 1.4 * s, '#e0a980');
    // Black stopwatch on wrist
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(fHandX - 0.9 * s, -20.5 * s, 1.8 * s, 1.1 * s);
  }

  // Neck, Ear & Oval Head with Side-Fade Hair
  drawTaperedSegment(ctx, 0, -30.2 * s, 2.2 * s, 0, -33.2 * s, 1.9 * s, '#e0a980');
  ctx.fillStyle = '#e0a980';
  ctx.beginPath();
  ctx.ellipse(0, -35.5 * s, 2.9 * s, 3.6 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.ellipse(-dirSign * 0.3 * s, -36.8 * s, 2.95 * s, 2.6 * s, 0, Math.PI * 0.88, Math.PI * 2.15);
  ctx.fill();

  // Raised Yellow / Red / Double-Yellow Card
  if (ref.cardTimer > 0) {
    drawTaperedSegment(ctx, dirSign * 5 * s, -29 * s, 2.4 * s, dirSign * 7.5 * s, -40 * s, 1.8 * s, '#e0a980');
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1;
    if (ref.cardColor === 'double_yellow') {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(dirSign * 7.5 * s - 3.6 * s, -46.5 * s, 4.4 * s, 6.2 * s);
      ctx.strokeRect(dirSign * 7.5 * s - 3.6 * s, -46.5 * s, 4.4 * s, 6.2 * s);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(dirSign * 7.5 * s - 1.2 * s, -48 * s, 4.4 * s, 6.2 * s);
      ctx.strokeRect(dirSign * 7.5 * s - 1.2 * s, -48 * s, 4.4 * s, 6.2 * s);
    } else {
      ctx.fillStyle = ref.cardColor === 'red' ? '#ef4444' : '#facc15';
      ctx.fillRect(dirSign * 7.5 * s - 2.4 * s, -47 * s, 4.8 * s, 6.8 * s);
      ctx.strokeRect(dirSign * 7.5 * s - 2.4 * s, -47 * s, 4.8 * s, 6.8 * s);
    }
  }

  ctx.restore();
}

function drawAssistantReferee(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  flagRaised: boolean,
  view: CameraView
): void {
  const pos = projectPoint(x, y, 0, view);
  const s = (view.scaleXBase / 9.7) * pos.scale;
  ctx.save();
  ctx.translate(pos.sx, pos.sy);

  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(1.5 * s, 1.2 * s, 7.5 * s, 2.8 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  drawTaperedSegment(ctx, -1.6 * s, -12 * s, 2.5 * s, -1.6 * s, 0, 1.4 * s, '#0f172a');
  drawTaperedSegment(ctx, 1.6 * s, -12 * s, 2.5 * s, 1.6 * s, 0, 1.4 * s, '#0f172a');

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-4.2 * s, -16 * s, 8.4 * s, 4.8 * s);
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(-4.8 * s, -27 * s);
  ctx.lineTo(4.8 * s, -27 * s);
  ctx.lineTo(3.8 * s, -16 * s);
  ctx.lineTo(-3.8 * s, -16 * s);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#e0a980';
  ctx.beginPath();
  ctx.ellipse(0, -31.5 * s, 2.4 * s, 3 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.ellipse(0, -32.7 * s, 2.4 * s, 2 * s, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Assistant Referee Flag (raised when offside flagged)
  const fx = flagRaised ? 6.5 * s : 5.5 * s;
  const fy = flagRaised ? -41 * s : -14 * s;
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.4 * s;
  ctx.beginPath();
  ctx.moveTo(4.2 * s, -24 * s);
  ctx.lineTo(fx, fy);
  ctx.stroke();

  ctx.fillStyle = '#f97316';
  ctx.fillRect(fx, fy, 4.5 * s, 3.2 * s);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(fx, fy, 2.2 * s, 1.6 * s);

  ctx.restore();
}

function drawSoccerBall(
  ctx: CanvasRenderingContext2D,
  state: MatchRuntimeState,
  view: CameraView
): void {
  const b = state.ball;

  // Smooth tapered motion trail
  b.trail.forEach((pt, idx) => {
    const p = projectPoint(pt.x, pt.y, pt.z, view);
    const ratio = (idx + 1) / b.trail.length;
    ctx.fillStyle = `rgba(255, 255, 255, ${ratio * 0.24})`;
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, (2.2 + ratio * 2) * p.scale, 0, Math.PI * 2);
    ctx.fill();
  });

  // Ground shadow scaled with ball height
  const ground = projectPoint(b.x, b.y, 0, view);
  const shadowScale = Math.max(0.45, 1 - b.z * 0.14);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.beginPath();
  ctx.ellipse(
    ground.sx,
    ground.sy + 1,
    5.6 * ground.scale * shadowScale,
    2.7 * ground.scale * shadowScale,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // Ball speed dribble arcs (matching crisp curved speed lines in image_c5385bc4)
  const bSpeed = Math.hypot(b.vx, b.vy);
  const air = projectPoint(b.x, b.y, b.z, view);
  const r =
    6.0 *
    (view.scaleXBase / 10.2) *
    air.scale *
    (view.mode === 'broadcast' ? 1 : 0.64);

  if (bSpeed > 1.8) {
    const moveAng = Math.atan2(b.vy, b.vx);
    const hasCurve = Math.abs(b.spin) > 2.4 && bSpeed > 18;
    ctx.save();
    ctx.translate(air.sx, air.sy - r * 0.5);
    ctx.rotate(moveAng);
    ctx.strokeStyle = hasCurve ? 'rgba(56, 189, 248, 0.85)' : 'rgba(187, 247, 208, 0.72)';
    ctx.lineWidth = hasCurve ? 2.1 : 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 1.6, -r * 0.55);
    ctx.quadraticCurveTo(-r * 2.5, -r * 0.85, -r * 3.1, -r * 0.35);
    ctx.moveTo(-r * 1.4, r * 0.45);
    ctx.quadraticCurveTo(-r * 2.3, r * 0.75, -r * 2.9, r * 0.25);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(air.sx, air.sy - r * 0.6);

  const grad = ctx.createRadialGradient(-r * 0.32, -r * 0.32, r * 0.08, 0, 0, r);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.65, '#e2e8f0');
  grad.addColorStop(1, '#64748b');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.clip();
  const rot = (b.x + b.y) * 0.95 + b.spin * 0.55;
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.55)';
  ctx.lineWidth = Math.max(0.75, r * 0.14);
  ctx.fillStyle = '#0f172a';
  const drawPentagon = (cx: number, cy: number, pr: number, angOff: number) => {
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const pa = angOff + (k * Math.PI * 2) / 5;
      const px = cx + Math.cos(pa) * pr;
      const py = cy + Math.sin(pa) * pr;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  };
  const centerShiftX = Math.sin(rot * 0.7) * r * 0.22;
  const centerShiftY = Math.cos(rot * 0.7) * r * 0.22;
  drawPentagon(centerShiftX, centerShiftY, r * 0.26, rot);
  for (let i = 0; i < 5; i++) {
    const a = rot + (i * Math.PI * 2) / 5;
    const px = Math.cos(a) * r * 0.74;
    const py = Math.sin(a) * r * 0.74;
    drawPentagon(px, py, r * 0.23, a);
    ctx.beginPath();
    ctx.moveTo(centerShiftX, centerShiftY);
    ctx.lineTo(px, py);
    ctx.stroke();
  }
  ctx.restore();

  // Specular glint
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.arc(-r * 0.3, -r * 0.32, r * 0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1;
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
  timeSec: number
): void {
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
  drawStadiumAndBoards(ctx, state, view, timeSec, fellowOpacity);

  // 2. Perspective grass stripes, turf grain, dugouts, skid marks, chalk lines
  drawPitchGrassAndLines(ctx, state, view, timeSec, fellowOpacity);

  // 2.2 Wet Turf Raindrop Splash Rings when raining
  if (state.weather === 'lluvia') {
    ctx.save();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.35)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 22; i++) {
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

    // Active pass target dashed preview arc & receiver callout badge
    if (state.passTargetId) {
      const receiver = state.actors.find(
        (a) => a.id === state.passTargetId && !a.sentOff
      );
      if (receiver && getPointDepth(receiver.x, receiver.y, view) >= 1.8) {
        const passDist = Math.hypot(receiver.x - state.ball.x, receiver.y - state.ball.y);
        const loftZ = passDist > 21 ? 2.4 : 0.45;
        ctx.save();
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        const segs = 16;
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
        ctx.stroke();
        ctx.setLineDash([]);

        // Floating golden receiver badge above the selected teammate's head
        const headPt = projectPoint(receiver.x, receiver.y, 2.35, view);
        const lastWord = receiver.player.name.trim().split(/\s+/).slice(-1)[0] ?? '';
        const label = `PASE · #${receiver.player.number} ${lastWord}`;
        ctx.font = '800 10px sans-serif';
        const textW = ctx.measureText(label).width;
        const padX = 7;
        const bw = textW + padX * 2;
        const bh = 18;
        const bx = headPt.sx - bw * 0.5;
        const by = headPt.sy - bh - 4;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.9)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, headPt.sx, by + bh * 0.52);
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
      const clipped = clipSegmentNearPlane(carrier.x, carrier.y, receiver.x, receiver.y, view);
      if (clipped) {
        const p1 = projectPoint(clipped[0], clipped[1], 0, view);
        const p2 = projectPoint(clipped[2], clipped[3], 0, view);
        ctx.save();
        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.42)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.stroke();
        ctx.restore();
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
    if (state.showTrajectory) {
      ctx.setLineDash([7, 6]);
      ctx.strokeStyle =
        state.shootCharge > 0.75
          ? 'rgba(248, 113, 113, 0.94)'
          : state.shootCharge > 0.35
          ? 'rgba(250, 204, 21, 0.94)'
          : 'rgba(74, 222, 128, 0.9)';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      const steps = 20;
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
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Subtle Target Reticle inside the goal mouth (minimal when trajectory is toggled off)
    const ret = projectPoint(targetX, targetY, targetZ, view);
    const pulse = 1 + Math.sin(timeSec * 8) * 0.08 + state.shootCharge * 0.32;
    const rr = (state.showTrajectory ? 13.5 : 8.5) * pulse;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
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
      ctx.moveTo(ret.sx - rr * 1.25, ret.sy);
      ctx.lineTo(ret.sx + rr * 1.25, ret.sy);
      ctx.moveTo(ret.sx, ret.sy - rr * 1.25);
      ctx.lineTo(ret.sx, ret.sy + rr * 1.25);
      ctx.stroke();
    }
    ctx.restore();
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
        drawFootballPlayer(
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
          isCallingForPass
        ),
    });
  });

  const refDepth = getPointDepth(state.referee.x, state.referee.y, view);
  if (!cullBehindCamera || refDepth >= 1.55) {
    drawList.push({
      sortKey: isPerspectiveView ? -refDepth : state.referee.y,
      draw: () => drawReferee(ctx, state, view),
    });
  }

  // Two Assistant Referees (Linesmen) tracking offside line on touchlines
  const topLinesmanX = Math.max(8, Math.min(PITCH_W * 0.5, state.ball.x * 0.85));
  const botLinesmanX = Math.min(PITCH_W - 8, Math.max(PITCH_W * 0.5, state.ball.x * 0.85 + 8));
  const topLineDepth = getPointDepth(topLinesmanX, -1.4, view);
  const botLineDepth = getPointDepth(botLinesmanX, PITCH_H + 1.4, view);
  if (!cullBehindCamera || topLineDepth >= 1.8) {
    drawList.push({
      sortKey: isPerspectiveView ? -topLineDepth : -1.4,
      draw: () =>
        drawAssistantReferee(
          ctx,
          topLinesmanX,
          -1.4,
          state.assistantFlagTimer > 0 && state.assistantFlagSide === 'top',
          view
        ),
    });
  }
  if (!cullBehindCamera || botLineDepth >= 1.8) {
    drawList.push({
      sortKey: isPerspectiveView ? -botLineDepth : PITCH_H + 1.4,
      draw: () =>
        drawAssistantReferee(
          ctx,
          botLinesmanX,
          PITCH_H + 1.4,
          state.assistantFlagTimer > 0 && state.assistantFlagSide === 'bottom',
          view
        ),
    });
  }

  const ballDepth = getPointDepth(state.ball.x, state.ball.y, view);
  if (!cullBehindCamera || ballDepth >= 1.2) {
    drawList.push({
      sortKey: isPerspectiveView ? -ballDepth + 0.15 : state.ball.y + 0.15,
      draw: () => drawSoccerBall(ctx, state, view),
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
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(pt.sx, pt.sy, p.size * pt.scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 5.5 Weather atmosphere & stadium lighting beams
  ctx.save();
  if (state.weather === 'soleado') {
    const warmSun = ctx.createRadialGradient(
      width * 0.45,
      height * 0.12,
      20,
      width * 0.5,
      height * 0.48,
      width * 0.72
    );
    warmSun.addColorStop(0, 'rgba(254, 240, 138, 0.08)');
    warmSun.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = warmSun;
    ctx.fillRect(0, 0, width, height);
  } else {
    const beamLeft = ctx.createRadialGradient(
      0,
      0,
      10,
      width * 0.25,
      height * 0.35,
      width * 0.55
    );
    beamLeft.addColorStop(0, 'rgba(226, 240, 255, 0.18)');
    beamLeft.addColorStop(1, 'rgba(226, 240, 255, 0)');
    ctx.fillStyle = beamLeft;
    ctx.fillRect(0, 0, width, height);

    const beamRight = ctx.createRadialGradient(
      width,
      0,
      10,
      width * 0.75,
      height * 0.35,
      width * 0.55
    );
    beamRight.addColorStop(0, 'rgba(226, 240, 255, 0.18)');
    beamRight.addColorStop(1, 'rgba(226, 240, 255, 0)');
    ctx.fillStyle = beamRight;
    ctx.fillRect(0, 0, width, height);

    if (state.weather === 'lluvia') {
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.36)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let i = 0; i < 88; i++) {
        const rx = ((i * 97 + timeSec * 310) % (width + 80)) - 40;
        const ry = ((i * 73 + timeSec * 540) % (height + 60)) - 30;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 8, ry + 19);
      }
      ctx.stroke();

      // Tiny turf raindrop splash ripples across the wet grass
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.25)';
      ctx.lineWidth = 0.9;
      for (let s = 0; s < 14; s++) {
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

  // Subtle cinematic edge vignette
  const vig = ctx.createRadialGradient(
    width * 0.5,
    height * 0.55,
    width * 0.35,
    width * 0.5,
    height * 0.5,
    width * 0.75
  );
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(2, 6, 23, 0.28)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);

  // 6. Live Event Callout Banner
  if (
    state.eventCalloutText &&
    state.eventCalloutTimer > 0 &&
    state.phase !== 'goal_celebration'
  ) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.eventCalloutTimer * 2);
    const label = state.eventCalloutText;
    ctx.font = '900 13px sans-serif';
    const tw = Math.max(158, ctx.measureText(label).width + 38);
    const bx = width * 0.5 - tw * 0.5;
    const by = view.pitchTopY + 12;

    const pillGrad = ctx.createLinearGradient(0, by, 0, by + 30);
    pillGrad.addColorStop(0, 'rgba(15, 23, 42, 0.94)');
    pillGrad.addColorStop(1, 'rgba(2, 6, 23, 0.96)');
    ctx.fillStyle = pillGrad;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(bx, by, tw, 30, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, width * 0.5, by + 15.5);
    ctx.restore();
  }

  // 7. Goal celebration broadcast banner (kept compact near upper stands during replay so goal stays visible)
  if (state.phase === 'goal_celebration' && state.goalBannerText) {
    ctx.save();
    const isReplayNow = state.cameraMode === 'replay' && state.replayActive;
    const bw = Math.min(isReplayNow ? 360 : 480, width * 0.72);
    const bh = isReplayNow ? 54 : 78;
    const bx = width * 0.5 - bw * 0.5;
    const by = isReplayNow ? view.pitchTopY + 12 : height * 0.28 - bh * 0.5;

    const bannerGrad = ctx.createLinearGradient(0, by, 0, by + bh);
    bannerGrad.addColorStop(0, 'rgba(15, 23, 42, 0.94)');
    bannerGrad.addColorStop(1, 'rgba(2, 6, 23, 0.96)');
    ctx.fillStyle = bannerGrad;
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = isReplayNow ? 2 : 3;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, isReplayNow ? 10 : 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.font = `900 ${isReplayNow ? 19 : 28}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.goalBannerText, width * 0.5, by + (isReplayNow ? 20 : 28));

    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 ${isReplayNow ? 11.5 : 14}px sans-serif`;
    ctx.fillText(state.goalSubText, width * 0.5, by + (isReplayNow ? 40 : 56));
    ctx.restore();
  }
}

export function renderFootballMinimap(
  ctx: CanvasRenderingContext2D,
  state: MatchRuntimeState,
  w: number,
  h: number
): void {
  ctx.clearRect(0, 0, w, h);

  // Translucent dark-glass radar matching image_c5385bc4 bottom-center minimap
  ctx.fillStyle = 'rgba(6, 22, 12, 0.46)';
  ctx.fillRect(0, 0, w, h);

  const pad = 4;
  const pw = w - pad * 2;
  const ph = h - pad * 2;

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

  // Actors
  state.actors.forEach((a) => {
    if (a.sentOff) return;
    const mx = pad + (a.x / PITCH_W) * pw;
    const my = pad + (a.y / PITCH_H) * ph;
    const isCtrl = !state.coachAutoMode && a.id === state.controlledId;

    if (isCtrl) {
      ctx.fillStyle = 'rgba(74, 222, 128, 0.4)';
      ctx.beginPath();
      ctx.arc(mx, my, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle =
      a.team === 'home'
        ? isCtrl
          ? '#4ade80'
          : '#38bdf8'
        : '#ef4444';
    ctx.beginPath();
    ctx.arc(mx, my, isCtrl ? 3.4 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Glowing Golden-Yellow Ball Dot (matching image_c5385bc4)
  const bx = pad + (state.ball.x / PITCH_W) * pw;
  const by = pad + (state.ball.y / PITCH_H) * ph;
  ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
  ctx.beginPath();
  ctx.arc(bx, by, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(bx, by, 2.7, 0, Math.PI * 2);
  ctx.fill();
}
