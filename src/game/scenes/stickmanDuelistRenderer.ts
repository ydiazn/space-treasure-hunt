import Phaser from 'phaser';
import {
  StickmanAchievementIconId,
  StickmanArenaId,
  StickmanWeaponDef,
  StickmanWeaponId,
} from './stickmanDuelistData';

export interface RenderPlatform {
  x: number;
  y: number;
  w: number;
  h: number;
  currX: number;
  currY: number;
}

export interface RenderFighter {
  id: 'P1' | 'P2';
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  weapon: StickmanWeaponDef;
  armAngle: number;
  armAngVel: number;
  swingTimer: number;
  whirlTimer: number;
  hitFlashTimer: number;
  walkPhase: number;
  tilt: number;
  headRecoilX: number;
  headRecoilY: number;
  handX: number;
  handY: number;
  tipX: number;
  tipY: number;
  scarf: { x: number; y: number }[];
  arcHistory: { handX: number; handY: number; tipX: number; tipY: number; age: number }[];
}

export interface ImpactStarburst {
  x: number;
  y: number;
  radius: number;
  color: number;
  angle: number;
  life: number;
  maxLife: number;
}

/**
 * Draws the rich illustrated night/neon backdrop matching Neon Island Hammer Showdown.
 */
export function drawArenaStaticBackdrop(
  g: Phaser.GameObjects.Graphics,
  arenaId: StickmanArenaId,
  width: number,
  height: number
): void {
  g.clear();

  if (arenaId === 'floating_island') {
    // 1. Deep Midnight Navy -> Royal Indigo -> Violet Horizon Night Sky
    g.fillGradientStyle(0x050b2c, 0x050b2c, 0x17215e, 0x17215e, 1);
    g.fillRect(0, 0, width, 260);
    g.fillGradientStyle(0x17215e, 0x17215e, 0x3b2178, 0x3b2178, 1);
    g.fillRect(0, 260, width, 180);

    // Subtle night stars
    g.fillStyle(0xbae6fd, 0.45);
    const stars = [
      [180, 95], [290, 68], [410, 112], [530, 82], [650, 98],
      [790, 74], [910, 108], [1030, 86], [240, 165], [760, 152],
    ];
    for (const [sx, sy] of stars) {
      g.fillCircle(sx, sy, 1.4);
    }

    // 2. Glowing Cyan-Blue Full Moon (upper-left)
    const moonX = 82;
    const moonY = 172;
    g.fillStyle(0x38bdf8, 0.14);
    g.fillCircle(moonX, moonY, 64);
    g.fillStyle(0x60a5fa, 0.28);
    g.fillCircle(moonX, moonY, 40);
    g.fillStyle(0x7dd3fc, 0.92);
    g.fillCircle(moonX, moonY, 28);
    g.fillStyle(0xbae6fd, 0.65);
    g.fillCircle(moonX - 7, moonY - 6, 16);

    // Dark Night Clouds drifting softly
    const drawNightCloud = (cx: number, cy: number, s: number) => {
      g.fillStyle(0x132056, 0.85);
      g.fillEllipse(cx, cy, 130 * s, 26 * s);
      g.fillCircle(cx - 26 * s, cy - 8 * s, 18 * s);
      g.fillCircle(cx + 12 * s, cy - 11 * s, 21 * s);
    };
    drawNightCloud(92, 202, 1.05);
    drawNightCloud(695, 132, 0.95);
    drawNightCloud(245, 255, 0.85);

    // 3. Dark Moonlit Ocean & Horizon Glow
    g.fillGradientStyle(0x0c1946, 0x0c1946, 0x050922, 0x050922, 1);
    g.fillRect(0, 428, width, height - 428);

    // Subtle ocean cyan moon sheen
    g.fillStyle(0x38bdf8, 0.12);
    g.fillRect(0, 428, width, 4);

    // 4. Center Distant Illuminated City Skyline
    const buildings = [
      [398, 38, 22], [422, 56, 28], [452, 44, 24], [478, 72, 30],
      [510, 52, 26], [538, 86, 30], [570, 64, 28], [600, 78, 26],
      [628, 48, 28], [658, 34, 24],
    ];
    for (const [bx, bh, bw] of buildings) {
      g.fillStyle(0x0a1136, 0.96);
      g.fillRect(bx, 430 - bh, bw, bh);
      // Warm amber/gold city windows
      for (let wy = 430 - bh + 6; wy < 424; wy += 8) {
        for (let wx = bx + 4; wx < bx + bw - 5; wx += 7) {
          if ((wx + wy) % 3 !== 0) {
            g.fillStyle((wx + wy) % 2 === 0 ? 0xfbbf24 : 0xfef08a, 0.72);
            g.fillRect(wx, wy, 3, 4);
          }
        }
      }
    }

    // Golden Skyline Reflection Shimmer on Ocean Water
    for (let r = 0; r < 15; r++) {
      const ry = 436 + r * 11;
      const rw = 82 - r * 2.5;
      g.fillStyle(0xfbbf24, 0.42 - r * 0.022);
      g.fillRoundedRect(548 - rw * 0.5 + Math.sin(r * 1.9) * 8, ry, Math.max(16, rw), 3.5, 1.5);
    }

    // 5. Right Cliffside, Warm-Lit Castillo del Morro & Lighthouse
    g.fillStyle(0x090f2b, 1);
    g.fillPoints(
      [
        { x: 765, y: 432 },
        { x: 840, y: 374 },
        { x: 965, y: 344 },
        { x: 1100, y: 335 },
        { x: 1100, y: 446 },
        { x: 765, y: 446 },
      ],
      true
    );

    // Fortress walls illuminated in warm golden-orange glow
    g.fillStyle(0xb45309, 0.92);
    g.fillRect(885, 324, 215, 34);
    g.fillRect(932, 298, 168, 28);
    g.fillStyle(0xf59e0b, 0.85);
    g.fillRect(885, 322, 215, 5);
    // Warm fortress arches/windows
    g.fillStyle(0xfef08a, 0.9);
    for (let wx = 900; wx < 1085; wx += 24) {
      g.fillRoundedRect(wx, 336, 7, 11, 3);
    }
    // Morro Lighthouse
    g.fillStyle(0xd97706, 1);
    g.fillPoints(
      [
        { x: 980, y: 300 },
        { x: 985, y: 230 },
        { x: 997, y: 230 },
        { x: 1002, y: 300 },
      ],
      true
    );
    g.fillStyle(0xfef08a, 1);
    g.fillCircle(991, 225, 6);
    g.fillStyle(0xfde047, 0.14);
    g.fillTriangle(991, 225, 810, 175, 810, 260);

    // Flagpole on Fortress
    g.lineStyle(2.5, 0xe2e8f0, 0.95);
    g.beginPath();
    g.moveTo(1022, 298);
    g.lineTo(1022, 206);
    g.strokePath();

    // Small palm silhouettes near right shore
    drawPalmTree(g, 922, 434, 0.72, 0x050920);
    drawPalmTree(g, 1058, 436, 0.85, 0x050920);

    // 6. Left Foreground Tropical Palm Silhouettes (clean, no blocking crates)
    drawPalmTree(g, 74, 434, 1.15, 0x060b24);
    drawPalmTree(g, 16, 444, 0.82, 0x05091e);
  } else if (arenaId === 'saw_bridge') {
    g.fillGradientStyle(0x060b28, 0x060b28, 0x1e1b4b, 0x3b175e, 1);
    g.fillRect(0, 0, width, height);
    g.lineStyle(4, 0x1e293b, 0.95);
    g.strokeRect(140, 120, 32, 430);
    g.strokeRect(928, 120, 32, 430);
    g.lineStyle(2, 0xa855f7, 0.35);
    for (let cx = 40; cx < 1060; cx += 65) {
      g.beginPath();
      g.moveTo(156, 130);
      g.lineTo(cx, 495);
      g.moveTo(944, 130);
      g.lineTo(cx, 495);
      g.strokePath();
    }
    g.fillStyle(0x38bdf8, 0.14);
    g.fillCircle(550, 190, 58);
  } else if (arenaId === 'lava_pit') {
    g.fillGradientStyle(0x14050c, 0x14050c, 0x450a0a, 0x7c2d12, 1);
    g.fillRect(0, 0, width, height);
    g.fillStyle(0x271014, 0.95);
    g.fillRect(0, 0, 56, height);
    g.fillRect(width - 56, 0, 56, height);
    g.fillStyle(0xf97316, 0.38);
    g.fillRect(18, 80, 12, 520);
    g.fillRect(width - 30, 80, 12, 520);
    g.fillStyle(0xef4444, 0.16);
    g.fillCircle(550, 560, 260);
  } else {
    g.fillGradientStyle(0x041024, 0x041024, 0x0f172a, 0x064e3b, 1);
    g.fillRect(0, 0, width, height);
    g.fillStyle(0x0f2936, 0.88);
    g.fillRect(360, 210, 26, 360);
    g.fillRect(714, 210, 26, 360);
    g.fillRect(310, 200, 480, 24);
    g.fillRect(340, 250, 420, 16);
    g.lineStyle(2, 0x10b981, 0.45);
    g.strokeRect(310, 200, 480, 24);
  }
}

function drawPalmTree(
  g: Phaser.GameObjects.Graphics,
  baseX: number,
  baseY: number,
  scale: number,
  color: number
): void {
  const topX = baseX - 10 * scale;
  const topY = baseY - 115 * scale;
  g.fillStyle(color, 0.96);
  g.fillPoints(
    [
      { x: baseX - 7 * scale, y: baseY },
      { x: topX - 3 * scale, y: topY },
      { x: topX + 3 * scale, y: topY },
      { x: baseX + 7 * scale, y: baseY },
    ],
    true
  );
  const fronds = [-2.7, -2.0, -1.25, -0.45, 0.25, 0.95];
  for (const fa of fronds) {
    const fx = topX + Math.cos(fa) * 68 * scale;
    const fy = topY + Math.sin(fa) * 44 * scale;
    g.fillTriangle(
      topX,
      topY,
      fx,
      fy,
      topX + Math.cos(fa + 0.34) * 38 * scale,
      topY + Math.sin(fa + 0.34) * 34 * scale
    );
  }
}

/**
 * Animated moonlit ocean ripples and fluttering Cuban flag on El Morro.
 */
export function drawArenaAnimatedDetails(
  g: Phaser.GameObjects.Graphics,
  arenaId: StickmanArenaId,
  t: number,
  envAlpha: number
): void {
  if (arenaId === 'floating_island') {
    // Soft moonlit ocean horizon ripples
    g.lineStyle(2, 0x38bdf8, 0.26 * envAlpha);
    for (let row = 0; row < 4; row++) {
      const wy = 448 + row * 24;
      g.beginPath();
      for (let wx = 40; wx <= 1060; wx += 55) {
        const yOff = Math.sin(t * 2.0 + wx * 0.025 + row) * 2.5;
        if (wx === 40) g.moveTo(wx, wy + yOff);
        else g.lineTo(wx, wy + yOff);
      }
      g.strokePath();
    }

    // Waving Cuban Flag on El Morro (1022, 206)
    const fx = 1023;
    const fy = 208;
    const fw = 54;
    const fh = 32;
    const wave = Math.sin(t * 5.2) * 3;
    for (let s = 0; s < 5; s++) {
      const sy = fy + s * (fh / 5);
      const isBlue = s % 2 === 0;
      g.fillStyle(isBlue ? 0x1d4ed8 : 0xf8fafc, 0.96);
      g.fillRect(fx, sy + wave * 0.22, fw, fh / 5 + 0.6);
    }
    g.fillStyle(0xdc2626, 0.96);
    g.fillTriangle(
      fx,
      fy + wave * 0.22,
      fx,
      fy + fh + wave * 0.22,
      fx + 22,
      fy + fh * 0.5 + wave * 0.22
    );
    g.fillStyle(0xffffff, 1);
    g.fillCircle(fx + 8, fy + fh * 0.5 + wave * 0.22, 3);
  }
}

/**
 * Draws Neon Purple-Topped Cyber Platforms with slanted hazard stripes,
 * centered bright cyan LED strips, and steel lattice trusses / V-braces.
 */
export function drawIndustrialPlatform(
  g: Phaser.GameObjects.Graphics,
  p: RenderPlatform,
  _accentColor: number,
  envAlpha: number
): void {
  const left = p.currX - p.w * 0.5;
  const top = p.currY - p.h * 0.5;
  const right = left + p.w;
  const bottom = top + p.h;

  // 1. Vertical support trusses under elevated side platforms
  if (p.y >= 340 && p.y <= 420 && p.w >= 160 && p.w <= 300) {
    const trussW = 34;
    const trussTop = bottom;
    const trussBottom = 516;
    if (trussBottom > trussTop + 16) {
      g.fillStyle(0x0b122b, envAlpha * 0.92);
      g.fillRect(p.currX - trussW * 0.5, trussTop, trussW, trussBottom - trussTop);
      g.lineStyle(2.5, 0x334155, envAlpha);
      g.strokeRect(p.currX - trussW * 0.5, trussTop, trussW, trussBottom - trussTop);
      g.beginPath();
      for (let ty = trussTop; ty < trussBottom - 20; ty += 26) {
        g.moveTo(p.currX - trussW * 0.5, ty);
        g.lineTo(p.currX + trussW * 0.5, ty + 26);
        g.moveTo(p.currX + trussW * 0.5, ty);
        g.lineTo(p.currX - trussW * 0.5, ty + 26);
      }
      g.strokePath();
    }
  }

  // Under-deck diagonal steel V-braces for the wide bottom stage platform
  if (p.w >= 650 && p.y >= 500) {
    const legTop = bottom;
    const legBot = bottom + 48;
    g.fillStyle(0x091128, envAlpha * 0.92);
    g.fillRect(left + 16, legTop, p.w - 32, 48);
    g.lineStyle(4, 0x1e293b, envAlpha);
    const cols = 6;
    const step = (p.w - 40) / cols;
    g.beginPath();
    for (let i = 0; i < cols; i++) {
      const x1 = left + 20 + i * step;
      const x2 = x1 + step;
      g.moveTo(x1, legTop);
      g.lineTo(x1, legBot);
      g.moveTo(x1, legBot);
      g.lineTo((x1 + x2) * 0.5, legTop + 6);
      g.lineTo(x2, legBot);
    }
    g.strokePath();
  }

  // 2. Dark metallic lower chassis
  g.fillStyle(0x0f172a, envAlpha * 0.96);
  g.fillRoundedRect(left + 4, top + p.h * 0.45, p.w - 8, p.h * 0.58, 4);

  // Slanted Amber/Yellow Hazard Stripes on left & right lower corners
  g.fillStyle(0xd97706, envAlpha * 0.95);
  for (let i = 0; i < 4; i++) {
    const sxL = left + 10 + i * 11;
    g.fillPoints(
      [
        { x: sxL, y: top + p.h * 0.52 },
        { x: sxL + 6, y: top + p.h * 0.52 },
        { x: sxL + 2, y: bottom - 2 },
        { x: sxL - 4, y: bottom - 2 },
      ],
      true
    );
    const sxR = right - 16 - i * 11;
    g.fillPoints(
      [
        { x: sxR, y: top + p.h * 0.52 },
        { x: sxR + 6, y: top + p.h * 0.52 },
        { x: sxR + 10, y: bottom - 2 },
        { x: sxR + 4, y: bottom - 2 },
      ],
      true
    );
  }

  // 3. Vibrant Purple-Neon Top Deck + White Specular Rim
  g.fillStyle(0x7e22ce, envAlpha * 0.98);
  g.fillRoundedRect(left, top, p.w, p.h * 0.54, { tl: 6, tr: 6, bl: 2, br: 2 });
  g.fillStyle(0xc084fc, Math.min(1, envAlpha + 0.15));
  g.fillRoundedRect(left + 3, top + 1, p.w - 6, 4.5, 2);
  g.fillStyle(0xf5d0fe, Math.min(1, envAlpha + 0.2));
  g.fillRect(left + 8, top + 1.5, p.w - 16, 1.5);

  // 4. Centered Glowing Electric-Cyan LED Bars in Dark Belly
  const drawLedBar = (lx: number, ly: number, lw: number) => {
    g.fillStyle(0x06b6d4, Math.min(1, envAlpha * 0.45));
    g.fillRoundedRect(lx - lw * 0.5 - 4, ly - 5, lw + 8, 10, 4);
    g.fillStyle(0x22d3ee, Math.min(1, envAlpha + 0.15));
    g.fillRoundedRect(lx - lw * 0.5, ly - 2.5, lw, 5, 2.5);
    g.fillStyle(0xe0f2fe, Math.min(1, envAlpha + 0.25));
    g.fillRoundedRect(lx - lw * 0.5 + 4, ly - 1, lw - 8, 2, 1);
  };

  if (p.w >= 650) {
    drawLedBar(p.currX - p.w * 0.28, bottom - 5, 70);
    drawLedBar(p.currX, bottom - 5, 76);
    drawLedBar(p.currX + p.w * 0.28, bottom - 5, 70);
  } else {
    drawLedBar(p.currX, bottom - 4, Math.min(68, p.w * 0.34));
  }
}

function drawSplitHeadbandRibbons(
  g: Phaser.GameObjects.Graphics,
  pts: { x: number; y: number }[],
  fillCol: number,
  alpha: number,
  scale: number = 1
): void {
  if (pts.length < 2) return;

  // Upper & lower split ninja ribbons fanning smoothly toward the tail
  for (const spreadDir of [-1, 1]) {
    const offPts = pts.map((p, idx) => {
      const t = idx / Math.max(1, pts.length - 1);
      return {
        x: p.x,
        y: p.y + spreadDir * t * 7.5 * scale + (spreadDir === -1 ? -1.2 : 1.8) * scale,
      };
    });

    // Subtle white rim outline
    g.lineStyle((spreadDir === -1 ? 6 : 5) * scale, 0xffffff, alpha * 0.72);
    g.beginPath();
    g.moveTo(offPts[0].x, offPts[0].y);
    for (let i = 1; i < offPts.length; i++) g.lineTo(offPts[i].x, offPts[i].y);
    g.strokePath();

    // Solid ninja ribbon fill
    g.lineStyle((spreadDir === -1 ? 4.2 : 3.4) * scale, fillCol, alpha * 0.96);
    g.beginPath();
    g.moveTo(offPts[0].x, offPts[0].y);
    for (let i = 1; i < offPts.length; i++) g.lineTo(offPts[i].x, offPts[i].y);
    g.strokePath();
  }
}

export function drawNinjaHeadMask(
  g: Phaser.GameObjects.Graphics,
  headX: number,
  headY: number,
  radius: number,
  fillCol: number,
  facing: 1 | -1,
  alpha: number
): void {
  // Outer neon aura + crisp white-rimmed head sphere
  g.fillStyle(fillCol, alpha * 0.28);
  g.fillCircle(headX, headY, radius * 1.28);
  g.fillStyle(fillCol, alpha);
  g.fillCircle(headX, headY, radius);
  g.lineStyle(Math.max(1.8, radius * 0.16), 0xffffff, alpha * 0.95);
  g.strokeCircle(headX, headY, radius);

  // Glossy crown highlight
  g.fillStyle(0xffffff, alpha * 0.34);
  g.fillEllipse(headX - facing * radius * 0.12, headY - radius * 0.56, radius * 0.9, radius * 0.32);

  // Dark stealth ninja mask band across eyes
  const maskY = headY - radius * 0.06;
  const maskW = radius * 1.66;
  const maskH = radius * 0.56;
  const maskX = headX + facing * radius * 0.14 - maskW * 0.5;
  g.fillStyle(0x090f1f, alpha * 0.97);
  g.fillRoundedRect(maskX, maskY - maskH * 0.5, maskW, maskH, radius * 0.24);
  g.lineStyle(1.1, 0x334155, alpha * 0.9);
  g.strokeRoundedRect(maskX, maskY - maskH * 0.5, maskW, maskH, radius * 0.24);

  // Sharp slanted white ninja eyes inside the mask
  const eyeCenterX = headX + facing * radius * 0.26;
  const eyeOffset = radius * 0.34;
  const eyeW = radius * 0.24;
  const eyeH = radius * 0.16;

  g.fillStyle(0xffffff, alpha);
  // Rear eye
  const rx = eyeCenterX - facing * eyeOffset;
  g.fillPoints(
    [
      { x: rx - facing * eyeW * 0.7, y: maskY - eyeH * 0.85 },
      { x: rx + facing * eyeW * 0.85, y: maskY + eyeH * 0.2 },
      { x: rx - facing * eyeW * 0.35, y: maskY + eyeH * 0.75 },
    ],
    true
  );
  // Front eye
  const fx = eyeCenterX + facing * eyeOffset * 0.88;
  g.fillPoints(
    [
      { x: fx + facing * eyeW * 0.85, y: maskY - eyeH * 0.9 },
      { x: fx - facing * eyeW * 0.75, y: maskY + eyeH * 0.25 },
      { x: fx + facing * eyeW * 0.45, y: maskY + eyeH * 0.75 },
    ],
    true
  );
}

function drawNinjaLimbGear(
  g: Phaser.GameObjects.Graphics,
  opts: {
    hipX: number;
    hipY: number;
    shoulderX: number;
    shoulderY: number;
    lKneeX: number;
    lKneeY: number;
    lFootX: number;
    lFootY: number;
    rKneeX: number;
    rKneeY: number;
    rFootX: number;
    rFootY: number;
    handX: number;
    handY: number;
    assistGripX: number;
    assistGripY: number;
    facing: 1 | -1;
    fillCol: number;
    alpha: number;
    scale: number;
  }
): void {
  const {
    hipX,
    hipY,
    shoulderX,
    shoulderY,
    lKneeX,
    lKneeY,
    lFootX,
    lFootY,
    rKneeX,
    rKneeY,
    rFootX,
    rFootY,
    handX,
    handY,
    assistGripX,
    assistGripY,
    facing,
    fillCol,
    alpha,
    scale,
  } = opts;

  // Tactical Waist Belt
  g.fillStyle(0x0b1222, alpha * 0.98);
  g.fillRoundedRect(hipX - 6.5 * scale, hipY - 5 * scale, 13 * scale, 5.2 * scale, 2 * scale);
  g.lineStyle(1.1 * scale, 0x94a3b8, alpha * 0.85);
  g.strokeRoundedRect(hipX - 6.5 * scale, hipY - 5 * scale, 13 * scale, 5.2 * scale, 2 * scale);
  g.fillStyle(0xe2e8f0, alpha * 0.9);
  g.fillRect(hipX + facing * 1.2 * scale - 1.5 * scale, hipY - 3.8 * scale, 3 * scale, 2.8 * scale);

  // Subtle Cyber Shoulder Guard
  g.fillStyle(fillCol, alpha);
  g.fillCircle(shoulderX, shoulderY, 5.2 * scale);
  g.lineStyle(1.4 * scale, 0xffffff, alpha * 0.88);
  g.strokeCircle(shoulderX, shoulderY, 5.2 * scale);

  // Combat Ninja Shin Boots
  const drawBoot = (kx: number, ky: number, fx: number, fy: number) => {
    const bx = kx + (fx - kx) * 0.45;
    const by = ky + (fy - ky) * 0.45;
    g.lineStyle(9.4 * scale, 0xffffff, alpha * 0.85);
    g.beginPath();
    g.moveTo(bx, by);
    g.lineTo(fx, fy);
    g.strokePath();

    g.lineStyle(7.2 * scale, 0x0b1224, alpha);
    g.beginPath();
    g.moveTo(bx, by);
    g.lineTo(fx, fy);
    g.strokePath();

    // Boot toe sole
    g.fillStyle(0x1e293b, alpha);
    g.fillRoundedRect(
      fx + (facing === 1 ? -3 : -7) * scale,
      fy - 2.2 * scale,
      10.5 * scale,
      4.5 * scale,
      2 * scale
    );
    g.lineStyle(1.1 * scale, 0xe2e8f0, alpha * 0.9);
    g.strokeRoundedRect(
      fx + (facing === 1 ? -3 : -7) * scale,
      fy - 2.2 * scale,
      10.5 * scale,
      4.5 * scale,
      2 * scale
    );
  };
  drawBoot(lKneeX, lKneeY, lFootX, lFootY);
  drawBoot(rKneeX, rKneeY, rFootX, rFootY);

  // Armored Knee Pads
  for (const [kx, ky] of [
    [lKneeX, lKneeY],
    [rKneeX, rKneeY],
  ]) {
    g.fillStyle(0x0b1224, alpha);
    g.fillCircle(kx, ky, 4.4 * scale);
    g.lineStyle(1.5 * scale, 0xffffff, alpha * 0.92);
    g.strokeCircle(kx, ky, 4.4 * scale);
    g.fillStyle(0xbae6fd, alpha * 0.85);
    g.fillCircle(kx + facing * 0.8 * scale, ky, 1.6 * scale);
  }

  // Tactical Gloves / Gauntlets gripping weapon
  for (const [gx, gy] of [
    [assistGripX, assistGripY],
    [handX, handY],
  ]) {
    g.fillStyle(0x0b1224, alpha);
    g.fillCircle(gx, gy, 4.3 * scale);
    g.lineStyle(1.4 * scale, 0xe2e8f0, alpha * 0.9);
    g.strokeCircle(gx, gy, 4.3 * scale);
  }
}

/**
 * Draws cyber-ninja stickman fighters with stealth masks, sharp white eyes,
 * split flowing headband ribbons, tactical belt/knee pads/boots/gloves,
 * and glowing neon rim outlines.
 */
export function drawStylizedStickman(
  g: Phaser.GameObjects.Graphics,
  f: RenderFighter,
  baseColor: number,
  alpha: number
): void {
  const fillCol = f.hitFlashTimer > 0 ? 0xffffff : baseColor;
  const rimCol = 0xffffff;

  // 1. Curved Motion-Blur Slash Trail behind fast weapon swings
  if (f.arcHistory.length >= 2) {
    for (let i = 1; i < f.arcHistory.length; i++) {
      const prev = f.arcHistory[i - 1];
      const curr = f.arcHistory[i];
      const fade = Math.max(0, 1 - curr.age / 0.18) * alpha;
      if (fade <= 0.05) continue;
      g.lineStyle(12 * fade, 0x38bdf8, 0.35 * fade);
      g.beginPath();
      g.moveTo(prev.tipX, prev.tipY);
      g.lineTo(curr.tipX, curr.tipY);
      g.strokePath();

      g.lineStyle(4 * fade, 0xffffff, 0.45 * fade);
      g.beginPath();
      g.moveTo((prev.handX + prev.tipX) * 0.5, (prev.handY + prev.tipY) * 0.5);
      g.lineTo((curr.handX + curr.tipX) * 0.5, (curr.handY + curr.tipY) * 0.5);
      g.strokePath();
    }
  }

  // 2. Flowing Split Ninja Headband Ribbons
  drawSplitHeadbandRibbons(g, f.scarf, fillCol, alpha, 1);

  const hipX = f.x;
  const hipY = f.y - 8;
  const neckX = f.x + Math.sin(f.tilt) * 14 + f.headRecoilX;
  const neckY = f.y - 44 + f.headRecoilY;
  const headX = neckX + Math.sin(f.tilt) * 4;
  const headY = neckY - 15;

  const stride = f.grounded ? Math.sin(f.walkPhase) * 16 : 8;
  const kneeLift1 = f.grounded ? Math.max(0, Math.cos(f.walkPhase) * 7) : 10;
  const kneeLift2 = f.grounded ? Math.max(0, -Math.cos(f.walkPhase) * 7) : 5;

  const lKneeX = hipX - 6 - stride * 0.45;
  const lKneeY = hipY + 14 - kneeLift1;
  const lFootX = hipX - 10 - stride;
  const lFootY = f.y + 22 - kneeLift1 * 0.5;

  const rKneeX = hipX + 6 + stride * 0.45;
  const rKneeY = hipY + 14 - kneeLift2;
  const rFootX = hipX + 10 + stride;
  const rFootY = f.y + 22 - kneeLift2 * 0.5;

  const shoulderX = f.x + Math.sin(f.tilt) * 10;
  const shoulderY = f.y - 36;
  const assistGripX = f.handX - Math.cos(f.armAngle) * 7;
  const assistGripY = f.handY - Math.sin(f.armAngle) * 7;

  const strokeBody = (lineW: number, col: number, colAlpha: number) => {
    g.lineStyle(lineW, col, colAlpha);
    g.beginPath();
    g.moveTo(hipX, hipY);
    g.lineTo(neckX, neckY);
    g.moveTo(hipX, hipY);
    g.lineTo(lKneeX, lKneeY);
    g.lineTo(lFootX, lFootY);
    g.moveTo(hipX, hipY);
    g.lineTo(rKneeX, rKneeY);
    g.lineTo(rFootX, rFootY);
    g.moveTo(shoulderX, shoulderY);
    g.lineTo(assistGripX, assistGripY);
    g.moveTo(shoulderX, shoulderY);
    g.lineTo(f.handX, f.handY);
    g.strokePath();
  };

  // Pass 1: Soft Colored Neon Aura
  strokeBody(15, fillCol, alpha * 0.25);
  // Pass 2: Crisp White Outer Rim Outline
  strokeBody(11, rimCol, alpha * 0.94);
  // Pass 3: Solid Vibrant Ninja Suit Core Fill
  strokeBody(7.4, fillCol, alpha);
  // Pass 4: Subtle Inner Specular Sheen
  strokeBody(2.4, 0xffffff, alpha * 0.22);

  // Tactical Belt, Knee Pads, Boots & Gloves
  drawNinjaLimbGear(g, {
    hipX,
    hipY,
    shoulderX,
    shoulderY,
    lKneeX,
    lKneeY,
    lFootX,
    lFootY,
    rKneeX,
    rKneeY,
    rFootX,
    rFootY,
    handX: f.handX,
    handY: f.handY,
    assistGripX,
    assistGripY,
    facing: f.facing,
    fillCol,
    alpha,
    scale: 1,
  });

  // Masked Ninja Head with Sharp White Eyes
  drawNinjaHeadMask(g, headX, headY, 14.5, fillCol, f.facing, alpha);

  // Weapon Rendering
  drawStylizedWeapon(g, f, fillCol, alpha);

  // Special Whirlwind Ring
  if (f.whirlTimer > 0) {
    g.lineStyle(4, f.weapon.accentColor, alpha * 0.85);
    g.strokeCircle(f.x, f.y - 28, f.weapon.reach * 0.9);
  }
}

/**
 * Draws an athletic cyber-ninja preview duelist for the Lobby & Armory pedestals,
 * complete with split flowing headband, stealth mask, armor gear, and optional
 * glowing holographic floor ring.
 */
export function drawNinjaPreviewFighter(
  g: Phaser.GameObjects.Graphics,
  opts: {
    x: number;
    y: number;
    armAngle: number;
    color: number;
    alpha: number;
    weaponId: StickmanWeaponId;
    weaponReach: number;
    weaponAccent: number;
    facing: 1 | -1;
    time: number;
    weaponScale?: number;
    showPedestalRing?: boolean;
  }
): void {
  const {
    x,
    y,
    armAngle,
    color,
    alpha,
    weaponId,
    weaponReach,
    weaponAccent,
    facing,
    time,
    weaponScale = 0.85,
    showPedestalRing = false,
  } = opts;

  if (showPedestalRing) {
    g.fillStyle(color, alpha * 0.14);
    g.fillEllipse(x, y + 25, 112, 22);
    g.lineStyle(4, color, alpha * 0.35);
    g.strokeEllipse(x, y + 25, 104, 18);
    g.lineStyle(2.2, color, alpha * 0.95);
    g.strokeEllipse(x, y + 25, 86, 14);
    g.lineStyle(1.4, 0xffffff, alpha * 0.78);
    g.strokeEllipse(x, y + 25, 62, 9);
  }

  const hipX = x;
  const hipY = y - 9;
  const lean = facing * 0.14;
  const neckX = x + Math.sin(lean) * 14;
  const neckY = y - 43;
  const headX = neckX + facing * 3;
  const headY = neckY - 14;
  const shoulderX = x + Math.sin(lean) * 10;
  const shoulderY = y - 35;

  // Dynamic Split Ninja Headband Ribbons fluttering behind head
  const scarfPts: { x: number; y: number }[] = [];
  for (let i = 0; i < 6; i++) {
    scarfPts.push({
      x: headX - facing * (10 + i * 7.5),
      y: headY - 2 + Math.sin(time * 6.2 - i * 0.8) * (1.8 + i * 0.7) + i * 1.1,
    });
  }
  drawSplitHeadbandRibbons(g, scarfPts, color, alpha, 0.92);

  // Athletic wide ninja combat stance
  const lKneeX = hipX - facing * 11;
  const lKneeY = hipY + 15;
  const lFootX = hipX - facing * 18;
  const lFootY = y + 23;

  const rKneeX = hipX + facing * 12;
  const rKneeY = hipY + 14;
  const rFootX = hipX + facing * 17;
  const rFootY = y + 23;

  const hx = shoulderX + Math.cos(armAngle) * 26;
  const hy = shoulderY + Math.sin(armAngle) * 26;
  const assistGripX = hx - Math.cos(armAngle) * 7;
  const assistGripY = hy - Math.sin(armAngle) * 7;

  const reach = weaponReach * weaponScale;
  const tipX = hx + Math.cos(armAngle) * reach;
  const tipY = hy + Math.sin(armAngle) * reach;

  const strokeBody = (lineW: number, col: number, colAlpha: number) => {
    g.lineStyle(lineW, col, colAlpha);
    g.beginPath();
    g.moveTo(hipX, hipY);
    g.lineTo(neckX, neckY);
    g.moveTo(hipX, hipY);
    g.lineTo(lKneeX, lKneeY);
    g.lineTo(lFootX, lFootY);
    g.moveTo(hipX, hipY);
    g.lineTo(rKneeX, rKneeY);
    g.lineTo(rFootX, rFootY);
    g.moveTo(shoulderX, shoulderY);
    g.lineTo(assistGripX, assistGripY);
    g.moveTo(shoulderX, shoulderY);
    g.lineTo(hx, hy);
    g.strokePath();
  };

  strokeBody(14.5, color, alpha * 0.25);
  strokeBody(10.8, 0xffffff, alpha * 0.94);
  strokeBody(7.2, color, alpha);
  strokeBody(2.2, 0xffffff, alpha * 0.22);

  drawNinjaLimbGear(g, {
    hipX,
    hipY,
    shoulderX,
    shoulderY,
    lKneeX,
    lKneeY,
    lFootX,
    lFootY,
    rKneeX,
    rKneeY,
    rFootX,
    rFootY,
    handX: hx,
    handY: hy,
    assistGripX,
    assistGripY,
    facing,
    fillCol: color,
    alpha,
    scale: 0.95,
  });

  drawNinjaHeadMask(g, headX, headY, 13.8, color, facing, alpha);
  drawWeaponShape(g, weaponId, hx, hy, tipX, tipY, weaponAccent, alpha, weaponScale * 0.95);
}

function drawStylizedWeapon(
  g: Phaser.GameObjects.Graphics,
  f: RenderFighter,
  _fighterColor: number,
  alpha: number
): void {
  drawWeaponShape(
    g,
    f.weapon.id,
    f.handX,
    f.handY,
    f.tipX,
    f.tipY,
    f.weapon.accentColor,
    alpha,
    1
  );
}

/**
 * Draws a sleek dark-navy rounded weapon card frame with optional multi-layer
 * neon selection glow matching the reference armory UI.
 */
export function drawNeonWeaponCardFrame(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  w: number,
  h: number,
  selected: boolean,
  borderColor: number,
  radius: number = 10
): void {
  const x = cx - w * 0.5;
  const y = cy - h * 0.5;

  if (selected) {
    g.lineStyle(8, borderColor, 0.22);
    g.strokeRoundedRect(x - 1.5, y - 1.5, w + 3, h + 3, radius + 1.5);
    g.lineStyle(4.5, borderColor, 0.42);
    g.strokeRoundedRect(x - 0.5, y - 0.5, w + 1, h + 1, radius + 0.5);
  }

  g.fillStyle(selected ? 0x0f1a33 : 0x0a1326, 0.96);
  g.fillRoundedRect(x, y, w, h, radius);

  // Subtle top glossy rim inside card
  g.fillStyle(selected ? 0x1e293b : 0x16223d, 0.5);
  g.fillRoundedRect(x + 4, y + 2, w - 8, 5, 2.5);

  g.lineStyle(selected ? 2.4 : 1.3, selected ? borderColor : 0x263859, selected ? 1 : 0.92);
  g.strokeRoundedRect(x, y, w, h, radius);
}

/**
 * Draws a centered, diagonal high-detail weapon thumbnail inside a weapon card.
 */
export function drawWeaponCardThumbnail(
  g: Phaser.GameObjects.Graphics,
  weaponId: StickmanWeaponId,
  cx: number,
  cy: number,
  accentColor: number,
  scale: number = 0.5
): void {
  const glowColor =
    weaponId === 'katana' || weaponId === 'hammer' || weaponId === 'spear' || weaponId === 'plasma_bow'
      ? 0x38bdf8
      : weaponId === 'axe'
      ? 0xf43f5e
      : weaponId === 'scythe'
      ? 0xc084fc
      : weaponId === 'twin_blades'
      ? 0xec4899
      : weaponId === 'energy_shield'
      ? 0x10b981
      : 0xf97316;

  // Soft neon radial backdrop behind icon
  g.fillStyle(glowColor, 0.14);
  g.fillCircle(cx, cy, 24 * (scale / 0.5));

  // Custom iconic thumbnail silhouettes for twin_blades, plasma_bow, and energy_shield
  if (weaponId === 'twin_blades') {
    const drawCrossBlade = (ang: number, col: number) => {
      const ux = Math.cos(ang);
      const uy = Math.sin(ang);
      const px = -uy;
      const py = ux;
      const hx = cx - ux * 20 * scale;
      const hy = cy - uy * 20 * scale;
      const tx = cx + ux * 24 * scale;
      const ty = cy + uy * 24 * scale;
      const guardX = hx + ux * 12 * scale;
      const guardY = hy + uy * 12 * scale;

      const pts = [
        { x: guardX + px * 3.2 * scale, y: guardY + py * 3.2 * scale },
        { x: tx - ux * 8 * scale + px * 2.8 * scale, y: ty - uy * 8 * scale + py * 2.8 * scale },
        { x: tx + ux * 3 * scale, y: ty + uy * 3 * scale },
        { x: tx - ux * 8 * scale - px * 2 * scale, y: ty - uy * 8 * scale - py * 2 * scale },
        { x: guardX - px * 3.2 * scale, y: guardY - py * 3.2 * scale },
      ];
      g.lineStyle(7 * scale, col, 0.36);
      g.strokePoints(pts, true);
      g.fillStyle(0x831843, 1);
      g.fillPoints(pts, true);
      g.lineStyle(2 * scale, col, 1);
      g.strokePoints(pts, true);
      g.lineStyle(1.5 * scale, 0xffffff, 0.96);
      g.beginPath();
      g.moveTo(guardX + px * 1.5 * scale, guardY + py * 1.5 * scale);
      g.lineTo(tx + ux * 3 * scale, ty + uy * 3 * scale);
      g.strokePath();

      // Hilt & crossguard
      g.lineStyle(4.2 * scale, 0x0f172a, 1);
      g.beginPath();
      g.moveTo(hx - ux * 5 * scale, hy - uy * 5 * scale);
      g.lineTo(guardX, guardY);
      g.strokePath();
      g.lineStyle(2.6 * scale, col, 1);
      g.beginPath();
      g.moveTo(guardX - px * 6.5 * scale, guardY - py * 6.5 * scale);
      g.lineTo(guardX + px * 6.5 * scale, guardY + py * 6.5 * scale);
      g.strokePath();
    };

    drawCrossBlade(-2.36, 0xec4899);
    drawCrossBlade(-0.78, 0xf472b6);
    return;
  }

  if (weaponId === 'plasma_bow') {
    const ang = -0.62;
    const ux = Math.cos(ang);
    const uy = Math.sin(ang);
    const px = -uy;
    const py = ux;
    const gripX = cx + ux * 4 * scale;
    const gripY = cy + uy * 4 * scale;
    const topTipX = cx - ux * 16 * scale + px * 28 * scale;
    const topTipY = cy - uy * 16 * scale + py * 28 * scale;
    const botTipX = cx - ux * 16 * scale - px * 28 * scale;
    const botTipY = cy - uy * 16 * scale - py * 28 * scale;
    const nockX = cx - ux * 15 * scale;
    const nockY = cy - uy * 15 * scale;
    const arrowTipX = cx + ux * 26 * scale;
    const arrowTipY = cy + uy * 26 * scale;

    // Glowing string
    g.lineStyle(2.8 * scale, 0x22d3ee, 0.45);
    g.beginPath();
    g.moveTo(topTipX, topTipY);
    g.lineTo(nockX, nockY);
    g.lineTo(botTipX, botTipY);
    g.strokePath();
    g.lineStyle(1.2 * scale, 0xffffff, 0.95);
    g.beginPath();
    g.moveTo(topTipX, topTipY);
    g.lineTo(nockX, nockY);
    g.lineTo(botTipX, botTipY);
    g.strokePath();

    // Curved Bow Limbs
    const arcs = [
      [
        { x: gripX + px * 3 * scale, y: gripY + py * 3 * scale },
        { x: gripX - ux * 2 * scale + px * 19 * scale, y: gripY - uy * 2 * scale + py * 19 * scale },
        { x: topTipX, y: topTipY },
      ],
      [
        { x: gripX - px * 3 * scale, y: gripY - py * 3 * scale },
        { x: gripX - ux * 2 * scale - px * 19 * scale, y: gripY - uy * 2 * scale - py * 19 * scale },
        { x: botTipX, y: botTipY },
      ],
    ];
    for (const limb of arcs) {
      g.lineStyle(7.5 * scale, 0x22d3ee, 0.35);
      g.beginPath();
      g.moveTo(limb[0].x, limb[0].y);
      g.lineTo(limb[1].x, limb[1].y);
      g.lineTo(limb[2].x, limb[2].y);
      g.strokePath();
      g.lineStyle(4 * scale, 0x1e293b, 1);
      g.beginPath();
      g.moveTo(limb[0].x, limb[0].y);
      g.lineTo(limb[1].x, limb[1].y);
      g.lineTo(limb[2].x, limb[2].y);
      g.strokePath();
      g.lineStyle(1.8 * scale, 0x38bdf8, 1);
      g.beginPath();
      g.moveTo(limb[0].x, limb[0].y);
      g.lineTo(limb[1].x, limb[1].y);
      g.lineTo(limb[2].x, limb[2].y);
      g.strokePath();
    }

    // Plasma Arrow
    g.lineStyle(5 * scale, 0x22d3ee, 0.45);
    g.beginPath();
    g.moveTo(nockX, nockY);
    g.lineTo(arrowTipX, arrowTipY);
    g.strokePath();
    g.lineStyle(2 * scale, 0xffffff, 1);
    g.beginPath();
    g.moveTo(nockX, nockY);
    g.lineTo(arrowTipX, arrowTipY);
    g.strokePath();
    g.fillStyle(0x38bdf8, 1);
    g.fillTriangle(
      arrowTipX + ux * 5 * scale,
      arrowTipY + uy * 5 * scale,
      arrowTipX - ux * 9 * scale + px * 5.5 * scale,
      arrowTipY - uy * 9 * scale + py * 5.5 * scale,
      arrowTipX - ux * 9 * scale - px * 5.5 * scale,
      arrowTipY - uy * 9 * scale - py * 5.5 * scale
    );
    return;
  }

  if (weaponId === 'energy_shield') {
    // Upright slightly angled hexagonal cyber energy shield icon
    const rx = 20 * scale;
    const ry = 25 * scale;
    const tilt = -0.14;
    const cos = Math.cos(tilt);
    const sin = Math.sin(tilt);
    const pt = (lx: number, ly: number) => ({
      x: cx + lx * cos - ly * sin,
      y: cy + lx * sin + ly * cos,
    });
    const hex = [
      pt(0, -ry),
      pt(rx, -ry * 0.48),
      pt(rx, ry * 0.48),
      pt(0, ry),
      pt(-rx, ry * 0.48),
      pt(-rx, -ry * 0.48),
    ];
    const inner = [
      pt(0, -ry * 0.64),
      pt(rx * 0.64, -ry * 0.31),
      pt(rx * 0.64, ry * 0.31),
      pt(0, ry * 0.64),
      pt(-rx * 0.64, ry * 0.31),
      pt(-rx * 0.64, -ry * 0.31),
    ];

    g.lineStyle(8 * scale, 0x10b981, 0.36);
    g.strokePoints(hex, true);
    g.fillStyle(0x065f46, 0.85);
    g.fillPoints(hex, true);
    g.fillStyle(0x34d399, 0.35);
    g.fillPoints(inner, true);

    g.lineStyle(1.5 * scale, 0x6ee7b7, 0.85);
    for (const p of hex) {
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(p.x, p.y);
      g.strokePath();
    }
    g.lineStyle(2.6 * scale, 0x34d399, 1);
    g.strokePoints(hex, true);
    g.lineStyle(1.4 * scale, 0xecfdf5, 0.92);
    g.strokePoints(inner, true);

    g.fillStyle(0x0f172a, 1);
    g.fillCircle(cx, cy, 5.5 * scale);
    g.lineStyle(1.6 * scale, 0x38bdf8, 1);
    g.strokeCircle(cx, cy, 5.5 * scale);
    g.fillStyle(0x34d399, 1);
    g.fillCircle(cx, cy, 2.8 * scale);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(cx, cy, 1.3 * scale);
    return;
  }

  if (weaponId === 'plasma_pistol') {
    const ang = -0.18;
    const ux = Math.cos(ang);
    const uy = Math.sin(ang);
    const px = -uy;
    const py = ux;
    const gripX = cx - ux * 12 * scale - px * 6 * scale;
    const gripY = cy - uy * 12 * scale - py * 6 * scale;
    const muzzleX = cx + ux * 24 * scale + px * 2 * scale;
    const muzzleY = cy + uy * 24 * scale + py * 2 * scale;
    drawWeaponShape(g, 'plasma_pistol', gripX, gripY, muzzleX, muzzleY, 0xf97316, 1, scale * 1.12);
    return;
  }

  const ang = -0.72;
  const ux = Math.cos(ang);
  const uy = Math.sin(ang);

  let handOff = 22 * scale;
  let tipOff = 30 * scale;
  let drawCx = cx;
  let drawCy = cy;

  if (weaponId === 'katana') {
    handOff = 24 * scale;
    tipOff = 31 * scale;
  } else if (weaponId === 'scythe') {
    drawCx = cx - (-uy) * 5 * scale;
    drawCy = cy - ux * 5 * scale;
    handOff = 24 * scale;
    tipOff = 26 * scale;
  } else if (weaponId === 'hammer' || weaponId === 'axe') {
    handOff = 24 * scale;
    tipOff = 28 * scale;
  }

  const hx = drawCx - ux * handOff;
  const hy = drawCy - uy * handOff;
  const tx = drawCx + ux * tipOff;
  const ty = drawCy + uy * tipOff;

  drawWeaponShape(g, weaponId, hx, hy, tx, ty, accentColor, 1, scale);
}

/**
 * High-detail procedural weapon renderer with layered metallic bevels,
 * glowing neon cores, and crisp white specular highlights.
 */
export function drawWeaponShape(
  g: Phaser.GameObjects.Graphics,
  weaponId: StickmanWeaponId,
  handX: number,
  handY: number,
  tipX: number,
  tipY: number,
  wColor: number,
  alpha: number = 1,
  scale: number = 1
): void {
  const dx = tipX - handX;
  const dy = tipY - handY;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;

  switch (weaponId) {
    case 'katana': {
      // Curved Japanese Katana: wrapped tsuka, gold circular tsuba, forged steel blade with hamon glow
      const hiltStartX = handX - ux * 11 * scale;
      const hiltStartY = handY - uy * 11 * scale;
      const tsubaX = handX + ux * 13 * scale;
      const tsubaY = handY + uy * 13 * scale;
      const bladeLen = Math.max(24 * scale, Math.hypot(tipX - tsubaX, tipY - tsubaY));
      const midX = tsubaX + ux * (bladeLen * 0.52) + px * 4.5 * scale;
      const midY = tsubaY + uy * (bladeLen * 0.52) + py * 4.5 * scale;
      const kissakiBaseX = tsubaX + ux * (bladeLen * 0.86) + px * 2.2 * scale;
      const kissakiBaseY = tsubaY + uy * (bladeLen * 0.86) + py * 2.2 * scale;
      const curvedTipX = tipX + px * 1.2 * scale;
      const curvedTipY = tipY + py * 1.2 * scale;
      const glowCol = wColor || 0x38bdf8;

      const bladePoly = [
        { x: tsubaX + px * 3 * scale, y: tsubaY + py * 3 * scale },
        { x: midX + px * 2.7 * scale, y: midY + py * 2.7 * scale },
        { x: kissakiBaseX + px * 2.2 * scale, y: kissakiBaseY + py * 2.2 * scale },
        { x: curvedTipX, y: curvedTipY },
        { x: kissakiBaseX - px * 2.4 * scale, y: kissakiBaseY - py * 2.4 * scale },
        { x: midX - px * 2.9 * scale, y: midY - py * 2.9 * scale },
        { x: tsubaX - px * 3 * scale, y: tsubaY - py * 3 * scale },
      ];

      // 1. Subtle Cyan Hamon Aura
      g.lineStyle(8.5 * scale, glowCol, alpha * 0.28);
      g.strokePoints(bladePoly, true);

      // 2. Dark Tempered Spine + Bright Silver Steel Face
      g.fillStyle(0x475569, alpha);
      g.fillPoints(bladePoly, true);

      const steelEdge = [
        { x: tsubaX, y: tsubaY },
        { x: midX, y: midY },
        { x: kissakiBaseX, y: kissakiBaseY },
        { x: curvedTipX, y: curvedTipY },
        { x: kissakiBaseX - px * 2.3 * scale, y: kissakiBaseY - py * 2.3 * scale },
        { x: midX - px * 2.8 * scale, y: midY - py * 2.8 * scale },
        { x: tsubaX - px * 2.9 * scale, y: tsubaY - py * 2.9 * scale },
      ];
      g.fillStyle(0xcbd5e1, alpha * 0.94);
      g.fillPoints(steelEdge, true);

      // 3. Razor Cutting Edge (Pure White + Neon Rim)
      g.lineStyle(1.8 * scale, glowCol, alpha * 0.9);
      g.strokePoints(bladePoly, true);

      g.lineStyle(2 * scale, 0xffffff, alpha);
      g.beginPath();
      g.moveTo(tsubaX - px * 2.8 * scale, tsubaY - py * 2.8 * scale);
      g.lineTo(midX - px * 2.8 * scale, midY - py * 2.8 * scale);
      g.lineTo(kissakiBaseX - px * 2.2 * scale, kissakiBaseY - py * 2.2 * scale);
      g.lineTo(curvedTipX, curvedTipY);
      g.strokePath();

      // 4. Wrapped Tsuka Hilt (Dark Crimson/Obsidian Diamond Wrap + Brass Pommel)
      g.lineStyle(6.8 * scale, 0x0f172a, alpha);
      g.beginPath();
      g.moveTo(hiltStartX, hiltStartY);
      g.lineTo(tsubaX, tsubaY);
      g.strokePath();

      g.lineStyle(4 * scale, 0x7f1d1d, alpha);
      g.beginPath();
      g.moveTo(hiltStartX, hiltStartY);
      g.lineTo(tsubaX, tsubaY);
      g.strokePath();

      // Tsuka-ito diamond wrap bands
      g.lineStyle(1.8 * scale, 0x020617, alpha * 0.95);
      for (const dist of [-7, -2, 3, 8]) {
        const rx = handX + ux * dist * scale;
        const ry = handY + uy * dist * scale;
        g.beginPath();
        g.moveTo(rx - px * 3.4 * scale, ry - py * 3.4 * scale);
        g.lineTo(rx + px * 3.4 * scale, ry + py * 3.4 * scale);
        g.strokePath();
      }

      // Kashira pommel cap
      g.fillStyle(0xfbbf24, alpha);
      g.fillCircle(hiltStartX, hiltStartY, 3.6 * scale);
      g.lineStyle(1.2 * scale, 0x0f172a, alpha);
      g.strokeCircle(hiltStartX, hiltStartY, 3.6 * scale);

      // 5. Classic Golden Tsuba Handguard
      g.lineStyle(5 * scale, 0x0f172a, alpha);
      g.beginPath();
      g.moveTo(tsubaX - px * 7.5 * scale, tsubaY - py * 7.5 * scale);
      g.lineTo(tsubaX + px * 7.5 * scale, tsubaY + py * 7.5 * scale);
      g.strokePath();
      g.lineStyle(3 * scale, 0xfbbf24, alpha);
      g.beginPath();
      g.moveTo(tsubaX - px * 7 * scale, tsubaY - py * 7 * scale);
      g.lineTo(tsubaX + px * 7 * scale, tsubaY + py * 7 * scale);
      g.strokePath();
      g.fillStyle(0xfef08a, alpha);
      g.fillCircle(tsubaX, tsubaY, 2.2 * scale);
      break;
    }

    case 'hammer': {
      const handleStartX = handX - ux * 11 * scale;
      const handleStartY = handY - uy * 11 * scale;
      const hx = tipX - ux * 13 * scale;
      const hy = tipY - uy * 13 * scale;
      const neonCol = 0x38bdf8;

      // 1. Metallic Ribbed Handle & Pommel
      g.lineStyle(7.2 * scale, 0x090f20, alpha);
      g.beginPath();
      g.moveTo(handleStartX, handleStartY);
      g.lineTo(hx, hy);
      g.strokePath();

      g.lineStyle(3.8 * scale, 0x475569, alpha);
      g.beginPath();
      g.moveTo(handleStartX, handleStartY);
      g.lineTo(hx, hy);
      g.strokePath();

      g.lineStyle(1.4 * scale, 0xbae6fd, alpha * 0.75);
      g.beginPath();
      g.moveTo(handleStartX + px * 1.1 * scale, handleStartY + py * 1.1 * scale);
      g.lineTo(hx + px * 1.1 * scale, hy + py * 1.1 * scale);
      g.strokePath();

      // Grip ribs & cyan collar
      g.lineStyle(2.2 * scale, 0x1e293b, alpha);
      for (let d = -5; d <= 10; d += 5) {
        const gx = handX + ux * d * scale;
        const gy = handY + uy * d * scale;
        g.beginPath();
        g.moveTo(gx - px * 3.8 * scale, gy - py * 3.8 * scale);
        g.lineTo(gx + px * 3.8 * scale, gy + py * 3.8 * scale);
        g.strokePath();
      }
      g.fillStyle(0x334155, alpha);
      g.fillCircle(handleStartX, handleStartY, 4.4 * scale);
      g.lineStyle(1.6 * scale, neonCol, alpha);
      g.strokeCircle(handleStartX, handleStartY, 4.4 * scale);

      // 2. Chamfered Octagonal Titanium Hammer Head
      const hw = 15.5 * scale;
      const hh = 25 * scale;
      const ch = 4.2 * scale;
      const pt = (uOff: number, pOff: number) => ({
        x: hx + ux * uOff + px * pOff,
        y: hy + uy * uOff + py * pOff,
      });

      const outerOct = [
        pt(-hw + ch, hh),
        pt(hw - ch, hh),
        pt(hw, hh - ch),
        pt(hw, -hh + ch),
        pt(hw - ch, -hh),
        pt(-hw + ch, -hh),
        pt(-hw, -hh + ch),
        pt(-hw, hh - ch),
      ];

      // Outer Cyan Bloom
      g.lineStyle(9 * scale, 0x0284c7, alpha * 0.36);
      g.strokePoints(outerOct, true);

      // Main Dark Titanium Body
      g.fillStyle(0x162238, alpha);
      g.fillPoints(outerOct, true);

      // Inner Steel Bevel Panel
      const ihw = 9.5 * scale;
      const ihh = 16.5 * scale;
      const innerPanel = [
        pt(-ihw, ihh),
        pt(ihw, ihh),
        pt(ihw, -ihh),
        pt(-ihw, -ihh),
      ];
      g.fillStyle(0x334155, alpha);
      g.fillPoints(innerPanel, true);

      // Bright Steel Striking Face Caps (top & bottom faces)
      g.fillStyle(0x64748b, alpha * 0.92);
      g.fillPoints([pt(-hw + ch, hh), pt(hw - ch, hh), pt(hw - 2 * scale, hh - 4.5 * scale), pt(-hw + 2 * scale, hh - 4.5 * scale)], true);
      g.fillPoints([pt(-hw + ch, -hh), pt(hw - ch, -hh), pt(hw - 2 * scale, -hh + 4.5 * scale), pt(-hw + 2 * scale, -hh + 4.5 * scale)], true);

      // Glowing Cyan Power Vents on Face
      g.lineStyle(2.6 * scale, 0x22d3ee, alpha);
      g.beginPath();
      g.moveTo(hx + px * (hh - 7.5 * scale) - ux * 7 * scale, hy + py * (hh - 7.5 * scale) - uy * 7 * scale);
      g.lineTo(hx + px * (hh - 7.5 * scale) + ux * 7 * scale, hy + py * (hh - 7.5 * scale) + uy * 7 * scale);
      g.moveTo(hx - px * (hh - 7.5 * scale) - ux * 7 * scale, hy - py * (hh - 7.5 * scale) - uy * 7 * scale);
      g.lineTo(hx - px * (hh - 7.5 * scale) + ux * 7 * scale, hy - py * (hh - 7.5 * scale) + uy * 7 * scale);
      g.strokePath();

      // Central Energy Core Strip
      g.lineStyle(3 * scale, neonCol, alpha * 0.9);
      g.beginPath();
      g.moveTo(hx - px * 6 * scale, hy - py * 6 * scale);
      g.lineTo(hx + px * 6 * scale, hy + py * 6 * scale);
      g.strokePath();

      // Crisp Neon Cyan Rim + Pure White Specular Edge
      g.lineStyle(2.8 * scale, neonCol, alpha);
      g.strokePoints(outerOct, true);
      g.lineStyle(1.1 * scale, 0xe0f2fe, alpha * 0.9);
      g.strokePoints(outerOct, true);
      break;
    }

    case 'axe': {
      const handleStartX = handX - ux * 10 * scale;
      const handleStartY = handY - uy * 10 * scale;
      const finialX = tipX + ux * 5 * scale;
      const finialY = tipY + uy * 5 * scale;
      const hx = tipX - ux * 15 * scale;
      const hy = tipY - uy * 15 * scale;
      const crimCol = 0xf43f5e;
      const pt = (uOff: number, pOff: number) => ({
        x: hx + ux * uOff + px * pOff,
        y: hy + uy * uOff + py * pOff,
      });

      // 1. Sleek Polearm Handle + Finial Tip
      g.lineStyle(6.4 * scale, 0x0f172a, alpha);
      g.beginPath();
      g.moveTo(handleStartX, handleStartY);
      g.lineTo(finialX, finialY);
      g.strokePath();

      g.lineStyle(3.2 * scale, 0x64748b, alpha);
      g.beginPath();
      g.moveTo(handleStartX, handleStartY);
      g.lineTo(finialX, finialY);
      g.strokePath();

      g.lineStyle(1.3 * scale, 0xe2e8f0, alpha * 0.75);
      g.beginPath();
      g.moveTo(handleStartX + px * 1 * scale, handleStartY + py * 1 * scale);
      g.lineTo(finialX + px * 1 * scale, finialY + py * 1 * scale);
      g.strokePath();

      // Pommel cap & collar
      g.fillStyle(0x475569, alpha);
      g.fillCircle(handleStartX, handleStartY, 3.8 * scale);
      g.lineStyle(1.5 * scale, crimCol, alpha * 0.9);
      g.strokeCircle(handleStartX, handleStartY, 3.8 * scale);

      // 2. Twin Swept Crescent Blades
      for (const s of [1, -1]) {
        const bladePts = [
          pt(6 * scale, 3 * s * scale),
          pt(13 * scale, 13 * s * scale),
          pt(22 * scale, 23 * s * scale),
          pt(10 * scale, 28 * s * scale),
          pt(0, 29 * s * scale),
          pt(-11 * scale, 26 * s * scale),
          pt(-19 * scale, 20 * s * scale),
          pt(-10 * scale, 11 * s * scale),
          pt(-6 * scale, 3 * s * scale),
        ];

        const outerEdge = [
          pt(22 * scale, 23 * s * scale),
          pt(10 * scale, 28 * s * scale),
          pt(0, 29 * s * scale),
          pt(-11 * scale, 26 * s * scale),
          pt(-19 * scale, 20 * s * scale),
        ];

        // Outer Crimson Bloom
        g.lineStyle(8.5 * scale, 0xef4444, alpha * 0.34);
        g.strokePoints(bladePts, true);

        // Dark Steel-Crimson Inner Body
        g.fillStyle(0x3b0a16, alpha);
        g.fillPoints(bladePts, true);

        // Inner Bevel Highlight
        const innerBlade = [
          pt(7 * scale, 7 * s * scale),
          pt(16 * scale, 20 * s * scale),
          pt(0, 24 * s * scale),
          pt(-13 * scale, 18 * s * scale),
          pt(-6 * scale, 7 * s * scale),
        ];
        g.fillStyle(0x991b1b, alpha * 0.85);
        g.fillPoints(innerBlade, true);

        // Bright Crimson Neon Outline
        g.lineStyle(2.6 * scale, crimCol, alpha);
        g.strokePoints(bladePts, true);

        // Crisp Pure-White Razor Cutting Arc
        g.lineStyle(1.7 * scale, 0xffffff, alpha * 0.96);
        g.beginPath();
        g.moveTo(outerEdge[0].x, outerEdge[0].y);
        for (let k = 1; k < outerEdge.length; k++) {
          g.lineTo(outerEdge[k].x, outerEdge[k].y);
        }
        g.strokePath();
      }

      // Center Clamp Hub & Glowing Crimson Core Gem
      const hubPts = [pt(8 * scale, 0), pt(0, 6 * scale), pt(-8 * scale, 0), pt(0, -6 * scale)];
      g.fillStyle(0x0f172a, alpha);
      g.fillPoints(hubPts, true);
      g.lineStyle(1.8 * scale, 0x94a3b8, alpha);
      g.strokePoints(hubPts, true);
      g.fillStyle(crimCol, alpha);
      g.fillCircle(hx, hy, 3.2 * scale);
      g.fillStyle(0xffffff, alpha);
      g.fillCircle(hx, hy, 1.3 * scale);
      break;
    }

    case 'spear': {
      const shaftStartX = handX - ux * 18 * scale;
      const shaftStartY = handY - uy * 18 * scale;
      const guardX = tipX - ux * 29 * scale;
      const guardY = tipY - uy * 29 * scale;
      const neonCol = 0x38bdf8;
      const pt = (uOff: number, pOff: number) => ({
        x: tipX + ux * uOff + px * pOff,
        y: tipY + uy * uOff + py * pOff,
      });

      // 1. Long Dark Metallic Spear Shaft
      g.lineStyle(5.2 * scale, 0x0f172a, alpha);
      g.beginPath();
      g.moveTo(shaftStartX, shaftStartY);
      g.lineTo(guardX, guardY);
      g.strokePath();

      g.lineStyle(2.6 * scale, 0x94a3b8, alpha);
      g.beginPath();
      g.moveTo(shaftStartX, shaftStartY);
      g.lineTo(guardX, guardY);
      g.strokePath();

      // Tail energy collar & Spear cross-collar
      g.fillStyle(0x334155, alpha);
      g.fillCircle(shaftStartX, shaftStartY, 3.2 * scale);
      g.lineStyle(1.4 * scale, neonCol, alpha);
      g.strokeCircle(shaftStartX, shaftStartY, 3.2 * scale);

      g.lineStyle(3.2 * scale, 0x475569, alpha);
      g.beginPath();
      g.moveTo(guardX - px * 7.5 * scale, guardY - py * 7.5 * scale);
      g.lineTo(guardX + px * 7.5 * scale, guardY + py * 7.5 * scale);
      g.strokePath();
      g.fillStyle(0x22d3ee, alpha);
      g.fillCircle(guardX, guardY, 2.8 * scale);

      // 2. Faceted 3D Barbed Cyber Diamond Spearhead
      const headPts = [
        pt(2 * scale, 0),
        pt(-22 * scale, 10.5 * scale),
        pt(-29 * scale, 4.5 * scale),
        pt(-26 * scale, 0),
        pt(-29 * scale, -4.5 * scale),
        pt(-22 * scale, -10.5 * scale),
      ];

      // Outer Cyan Aura
      g.lineStyle(8 * scale, 0x06b6d4, alpha * 0.36);
      g.strokePoints(headPts, true);

      // Top/Left Facet (bright ice cyan)
      g.fillStyle(0x38bdf8, alpha);
      g.fillPoints(
        [pt(2 * scale, 0), pt(-22 * scale, 10.5 * scale), pt(-29 * scale, 4.5 * scale), pt(-26 * scale, 0)],
        true
      );
      // Bottom/Right Facet (deep cyber teal)
      g.fillStyle(0x0284c7, alpha);
      g.fillPoints(
        [pt(2 * scale, 0), pt(-26 * scale, 0), pt(-29 * scale, -4.5 * scale), pt(-22 * scale, -10.5 * scale)],
        true
      );

      // Glowing Cyan Border + Crisp Pure-White Center Ridge
      g.lineStyle(2.3 * scale, 0x7dd3fc, alpha);
      g.strokePoints(headPts, true);
      g.lineStyle(1.7 * scale, 0xffffff, alpha * 0.96);
      g.beginPath();
      g.moveTo(tipX + ux * 2 * scale, tipY + uy * 2 * scale);
      g.lineTo(tipX - ux * 26 * scale, tipY - uy * 26 * scale);
      g.moveTo(tipX + ux * 2 * scale, tipY + uy * 2 * scale);
      g.lineTo(tipX - ux * 22 * scale + px * 10.5 * scale, tipY - uy * 22 * scale + py * 10.5 * scale);
      g.strokePath();
      break;
    }

    case 'scythe': {
      const handleStartX = handX - ux * 11 * scale;
      const handleStartY = handY - uy * 11 * scale;
      const mx = tipX - ux * 7 * scale;
      const my = tipY - uy * 7 * scale;
      const pt = (uOff: number, pOff: number) => ({
        x: mx + ux * uOff + px * pOff,
        y: my + uy * uOff + py * pOff,
      });

      // 1. Sleek Obsidian-Steel Scythe Shaft
      g.lineStyle(6 * scale, 0x090d1a, alpha);
      g.beginPath();
      g.moveTo(handleStartX, handleStartY);
      g.lineTo(mx, my);
      g.strokePath();

      g.lineStyle(2.8 * scale, 0x64748b, alpha);
      g.beginPath();
      g.moveTo(handleStartX, handleStartY);
      g.lineTo(mx, my);
      g.strokePath();

      g.lineStyle(1.2 * scale, 0xe9d5ff, alpha * 0.7);
      g.beginPath();
      g.moveTo(handleStartX + px * 1 * scale, handleStartY + py * 1 * scale);
      g.lineTo(mx + px * 1 * scale, my + py * 1 * scale);
      g.strokePath();

      g.fillStyle(0x334155, alpha);
      g.fillCircle(handleStartX, handleStartY, 3.6 * scale);
      g.lineStyle(1.4 * scale, 0xc084fc, alpha);
      g.strokeCircle(handleStartX, handleStartY, 3.6 * scale);

      // 2. Sweeping Curved Neon Purple-Magenta Crescent Blade
      const outerArc = [
        pt(5 * scale, 2 * scale),
        pt(4 * scale, 18 * scale),
        pt(-5 * scale, 32 * scale),
        pt(-19 * scale, 39 * scale),
        pt(-38 * scale, 31 * scale),
      ];
      const innerArc = [
        pt(-22 * scale, 29 * scale),
        pt(-12 * scale, 22 * scale),
        pt(-6 * scale, 10 * scale),
        pt(-7 * scale, -1 * scale),
      ];
      const scythePoly = [...outerArc, ...innerArc];

      // Outer Purple Plasma Bloom
      g.lineStyle(9 * scale, 0xa855f7, alpha * 0.36);
      g.strokePoints(scythePoly, true);

      // Rich Neon Purple Body + Brighter Magenta Spine Fill
      g.fillStyle(0x7e22ce, alpha);
      g.fillPoints(scythePoly, true);
      g.fillStyle(0xc026d3, alpha * 0.72);
      g.fillPoints(
        [
          pt(3 * scale, 5 * scale),
          pt(2 * scale, 17 * scale),
          pt(-6 * scale, 29 * scale),
          pt(-19 * scale, 35 * scale),
          pt(-34 * scale, 29 * scale),
          pt(-18 * scale, 29 * scale),
          pt(-8 * scale, 19 * scale),
          pt(-3 * scale, 6 * scale),
        ],
        true
      );

      // Magenta Neon Outline + Razor Pure-White Spine & Edge
      g.lineStyle(2.6 * scale, 0xe879f9, alpha);
      g.strokePoints(scythePoly, true);

      g.lineStyle(1.8 * scale, 0xffffff, alpha * 0.96);
      g.beginPath();
      g.moveTo(outerArc[0].x, outerArc[0].y);
      for (let i = 1; i < outerArc.length; i++) {
        g.lineTo(outerArc[i].x, outerArc[i].y);
      }
      g.strokePath();

      // Cyber Collar Joint & Glowing Core
      g.fillStyle(0x1e293b, alpha);
      g.fillCircle(mx, my, 5 * scale);
      g.lineStyle(1.8 * scale, 0xe879f9, alpha);
      g.strokeCircle(mx, my, 5 * scale);
      g.fillStyle(0x38bdf8, alpha);
      g.fillCircle(mx, my, 2.3 * scale);
      break;
    }

    case 'plasma_pistol': {
      // Sci-Fi Plasma Pistol: ergonomic angled grip, trigger guard, metallic slide & glowing plasma barrel
      const downSign = py >= 0 ? 1 : -1;
      const gPx = px * downSign;
      const gPy = py * downSign;
      const pt = (uOff: number, pOff: number) => ({
        x: handX + ux * uOff * scale + gPx * pOff * scale,
        y: handY + uy * uOff * scale + gPy * pOff * scale,
      });

      const gunGlow = wColor || 0xf97316;
      const plasmaCore = 0x38bdf8;

      // 1. Ergonomic Grip & Trigger Guard
      const gripPoly = [
        pt(-5, 2),
        pt(5, 2),
        pt(2, 16),
        pt(-8, 16),
      ];
      g.fillStyle(0x1e293b, alpha);
      g.fillPoints(gripPoly, true);
      g.lineStyle(1.6 * scale, 0x475569, alpha);
      g.strokePoints(gripPoly, true);

      // Grip neon accent strip
      g.lineStyle(1.8 * scale, gunGlow, alpha * 0.85);
      g.beginPath();
      g.moveTo(pt(-4, 5).x, pt(-4, 5).y);
      g.lineTo(pt(-6, 14).x, pt(-6, 14).y);
      g.strokePath();

      // Trigger guard loop
      g.lineStyle(1.8 * scale, 0x64748b, alpha);
      g.beginPath();
      g.moveTo(pt(4, 3).x, pt(4, 3).y);
      g.lineTo(pt(12, 6).x, pt(12, 6).y);
      g.lineTo(pt(10, 10).x, pt(10, 10).y);
      g.lineTo(pt(4, 9).x, pt(4, 9).y);
      g.strokePath();

      // 2. Heavy Futuristic Upper Barrel & Receiver Slide
      const barrelPoly = [
        pt(-8, -8),
        pt(28, -8),
        pt(32, -5),
        pt(32, 2),
        pt(22, 4),
        pt(-6, 4),
        pt(-9, -1),
      ];

      // Outer Plasma Bloom
      g.lineStyle(6.5 * scale, gunGlow, alpha * 0.32);
      g.strokePoints(barrelPoly, true);

      g.fillStyle(0x0f172a, alpha);
      g.fillPoints(barrelPoly, true);

      // Top Metallic Slide Bevel
      const topSlide = [
        pt(-6, -7),
        pt(26, -7),
        pt(29, -4),
        pt(-5, -4),
      ];
      g.fillStyle(0x475569, alpha * 0.95);
      g.fillPoints(topSlide, true);

      // Outline
      g.lineStyle(2 * scale, gunGlow, alpha);
      g.strokePoints(barrelPoly, true);

      // 3. Glowing Plasma Energy Chamber & Barrel Coils
      const chamber = [
        pt(4, -3.5),
        pt(22, -3.5),
        pt(22, 1),
        pt(4, 1),
      ];
      g.fillStyle(plasmaCore, alpha * 0.92);
      g.fillPoints(chamber, true);
      g.lineStyle(1.4 * scale, 0xffffff, alpha * 0.96);
      g.beginPath();
      g.moveTo(pt(6, -1.2).x, pt(6, -1.2).y);
      g.lineTo(pt(20, -1.2).x, pt(20, -1.2).y);
      g.strokePath();

      // Coil Ribs
      g.lineStyle(1.6 * scale, 0x0f172a, alpha);
      for (const u of [9, 13.5, 18]) {
        g.beginPath();
        g.moveTo(pt(u, -4).x, pt(u, -4).y);
        g.lineTo(pt(u, 1.5).x, pt(u, 1.5).y);
        g.strokePath();
      }

      // 4. Iron Sight & Glowing Plasma Muzzle Tip
      g.fillStyle(0xfbbf24, alpha);
      g.fillRect(pt(24, -10).x - 1.5 * scale, pt(24, -10).y - 1.5 * scale, 3 * scale, 3 * scale);

      const muzzlePos = pt(33, -1.5);
      g.fillStyle(gunGlow, alpha * 0.55);
      g.fillCircle(muzzlePos.x, muzzlePos.y, 4.8 * scale);
      g.fillStyle(plasmaCore, alpha);
      g.fillCircle(muzzlePos.x, muzzlePos.y, 3 * scale);
      g.fillStyle(0xffffff, alpha);
      g.fillCircle(muzzlePos.x, muzzlePos.y, 1.4 * scale);
      break;
    }

    case 'twin_blades': {
      const neonCol = wColor || 0xec4899;
      const drawKatana = (
        hX: number,
        hY: number,
        tX: number,
        tY: number,
        bladeW: number
      ) => {
        const kdx = tX - hX;
        const kdy = tY - hY;
        const klen = Math.hypot(kdx, kdy) || 1;
        const kux = kdx / klen;
        const kuy = kdy / klen;
        const kpx = -kuy;
        const kpy = kux;

        const hiltBackX = hX - kux * 9 * scale;
        const hiltBackY = hY - kuy * 9 * scale;
        const guardX = hX + kux * 11 * scale;
        const guardY = hY + kuy * 11 * scale;

        // Tapered cyber katana blade polygon
        const bPts = [
          { x: guardX + kpx * bladeW, y: guardY + kpy * bladeW },
          { x: tX - kux * 9 * scale + kpx * (bladeW * 0.85), y: tY - kuy * 9 * scale + kpy * (bladeW * 0.85) },
          { x: tX + kux * 2 * scale, y: tY + kuy * 2 * scale },
          { x: tX - kux * 8 * scale - kpx * (bladeW * 0.55), y: tY - kuy * 8 * scale - kpy * (bladeW * 0.55) },
          { x: guardX - kpx * bladeW, y: guardY - kpy * bladeW },
        ];

        // Outer Neon Bloom + Blade Fill + Razor White Edge
        g.lineStyle(7.5 * scale, neonCol, alpha * 0.34);
        g.strokePoints(bPts, true);
        g.fillStyle(0x831843, alpha);
        g.fillPoints(bPts, true);
        g.lineStyle(2.2 * scale, neonCol, alpha);
        g.strokePoints(bPts, true);
        g.lineStyle(1.6 * scale, 0xffffff, alpha * 0.96);
        g.beginPath();
        g.moveTo(guardX + kpx * (bladeW * 0.6), guardY + kpy * (bladeW * 0.6));
        g.lineTo(tX + kux * 2 * scale, tY + kuy * 2 * scale);
        g.strokePath();

        // Hilt + Tsuba Crossguard
        g.lineStyle(4.5 * scale, 0x0f172a, alpha);
        g.beginPath();
        g.moveTo(hiltBackX, hiltBackY);
        g.lineTo(guardX, guardY);
        g.strokePath();
        g.lineStyle(2.8 * scale, neonCol, alpha);
        g.beginPath();
        g.moveTo(guardX - kpx * 6 * scale, guardY - kpy * 6 * scale);
        g.lineTo(guardX + kpx * 6 * scale, guardY + kpy * 6 * scale);
        g.strokePath();
      };

      // Dual Splayed Twin Cyber Blades
      drawKatana(
        handX - ux * 4 * scale - px * 5 * scale,
        handY - uy * 4 * scale - py * 5 * scale,
        tipX - ux * 6 * scale - px * 14 * scale,
        tipY - uy * 6 * scale - py * 14 * scale,
        3.1 * scale
      );
      drawKatana(
        handX + px * 4 * scale,
        handY + py * 4 * scale,
        tipX + px * 11 * scale,
        tipY + py * 11 * scale,
        3.5 * scale
      );
      break;
    }

    case 'plasma_bow': {
      const neonCol = wColor || 0x22d3ee;
      const bowNoseX = handX + ux * 16 * scale;
      const bowNoseY = handY + uy * 16 * scale;
      const topTipX = handX - ux * 10 * scale + px * 28 * scale;
      const topTipY = handY - uy * 10 * scale + py * 28 * scale;
      const botTipX = handX - ux * 10 * scale - px * 28 * scale;
      const botTipY = handY - uy * 10 * scale - py * 28 * scale;

      const upperArc = [
        { x: bowNoseX + px * 4 * scale, y: bowNoseY + py * 4 * scale },
        { x: handX + ux * 12 * scale + px * 17 * scale, y: handY + uy * 12 * scale + py * 17 * scale },
        { x: topTipX, y: topTipY },
      ];
      const lowerArc = [
        { x: bowNoseX - px * 4 * scale, y: bowNoseY - py * 4 * scale },
        { x: handX + ux * 12 * scale - px * 17 * scale, y: handY + uy * 12 * scale - py * 17 * scale },
        { x: botTipX, y: botTipY },
      ];

      // 1. Glowing Plasma Bowstring
      const pullX = handX - ux * 6 * scale;
      const pullY = handY - uy * 6 * scale;
      g.lineStyle(3.2 * scale, neonCol, alpha * 0.45);
      g.beginPath();
      g.moveTo(topTipX, topTipY);
      g.lineTo(pullX, pullY);
      g.lineTo(botTipX, botTipY);
      g.strokePath();
      g.lineStyle(1.3 * scale, 0xffffff, alpha * 0.94);
      g.beginPath();
      g.moveTo(topTipX, topTipY);
      g.lineTo(pullX, pullY);
      g.lineTo(botTipX, botTipY);
      g.strokePath();

      // 2. Recurve Metallic & Cyan Neon Limbs
      for (const limb of [upperArc, lowerArc]) {
        g.lineStyle(8.5 * scale, neonCol, alpha * 0.34);
        g.beginPath();
        g.moveTo(limb[0].x, limb[0].y);
        g.lineTo(limb[1].x, limb[1].y);
        g.lineTo(limb[2].x, limb[2].y);
        g.strokePath();

        g.lineStyle(4.8 * scale, 0x1e293b, alpha);
        g.beginPath();
        g.moveTo(limb[0].x, limb[0].y);
        g.lineTo(limb[1].x, limb[1].y);
        g.lineTo(limb[2].x, limb[2].y);
        g.strokePath();

        g.lineStyle(2.1 * scale, neonCol, alpha);
        g.beginPath();
        g.moveTo(limb[0].x, limb[0].y);
        g.lineTo(limb[1].x, limb[1].y);
        g.lineTo(limb[2].x, limb[2].y);
        g.strokePath();
      }

      // Central Riser Grip
      g.lineStyle(6 * scale, 0x334155, alpha);
      g.beginPath();
      g.moveTo(bowNoseX - px * 6 * scale, bowNoseY - py * 6 * scale);
      g.lineTo(bowNoseX + px * 6 * scale, bowNoseY + py * 6 * scale);
      g.strokePath();

      // 3. Nocked Glowing Plasma Arrow
      const arrowTipX = tipX + ux * 6 * scale;
      const arrowTipY = tipY + uy * 6 * scale;
      g.lineStyle(6.5 * scale, neonCol, alpha * 0.45);
      g.beginPath();
      g.moveTo(pullX, pullY);
      g.lineTo(arrowTipX, arrowTipY);
      g.strokePath();
      g.lineStyle(2.4 * scale, 0xffffff, alpha);
      g.beginPath();
      g.moveTo(pullX, pullY);
      g.lineTo(arrowTipX, arrowTipY);
      g.strokePath();

      // Glowing Arrowhead
      g.fillStyle(neonCol, alpha);
      g.fillTriangle(
        arrowTipX + ux * 4 * scale,
        arrowTipY + uy * 4 * scale,
        arrowTipX - ux * 11 * scale + px * 5.5 * scale,
        arrowTipY - uy * 11 * scale + py * 5.5 * scale,
        arrowTipX - ux * 11 * scale - px * 5.5 * scale,
        arrowTipY - uy * 11 * scale - py * 5.5 * scale
      );
      g.fillStyle(0xffffff, alpha);
      g.fillTriangle(
        arrowTipX + ux * 3 * scale,
        arrowTipY + uy * 3 * scale,
        arrowTipX - ux * 8 * scale + px * 2.5 * scale,
        arrowTipY - uy * 8 * scale + py * 2.5 * scale,
        arrowTipX - ux * 8 * scale - px * 2.5 * scale,
        arrowTipY - uy * 8 * scale - py * 2.5 * scale
      );
      break;
    }

    case 'energy_shield': {
      const neonCol = wColor || 0x10b981;
      const sx = (handX + tipX) * 0.5 + ux * 4 * scale;
      const sy = (handY + tipY) * 0.5 + uy * 4 * scale;
      const rx = 14 * scale;
      const ry = 27 * scale;
      const pt = (uOff: number, pOff: number) => ({
        x: sx + ux * uOff + px * pOff,
        y: sy + uy * uOff + py * pOff,
      });

      const hexPts = [
        pt(0, ry),
        pt(rx, ry * 0.52),
        pt(rx, -ry * 0.52),
        pt(0, -ry),
        pt(-rx, -ry * 0.52),
        pt(-rx, ry * 0.52),
      ];
      const innerHex = [
        pt(0, ry * 0.65),
        pt(rx * 0.62, ry * 0.34),
        pt(rx * 0.62, -ry * 0.34),
        pt(0, -ry * 0.65),
        pt(-rx * 0.62, -ry * 0.34),
        pt(-rx * 0.62, ry * 0.34),
      ];

      // 1. Outer Emerald Energy Halo
      g.lineStyle(9 * scale, neonCol, alpha * 0.34);
      g.strokePoints(hexPts, true);

      // 2. Translucent Forcefield Face + Inner Grid
      g.fillStyle(0x047857, alpha * 0.68);
      g.fillPoints(hexPts, true);
      g.fillStyle(0x34d399, alpha * 0.35);
      g.fillPoints(innerHex, true);

      // Energy struts radiating from central emitter
      g.lineStyle(1.6 * scale, 0x6ee7b7, alpha * 0.82);
      for (const p of hexPts) {
        g.beginPath();
        g.moveTo(sx, sy);
        g.lineTo(p.x, p.y);
        g.strokePath();
      }

      // 3. Crisp Neon Frame + Specular Rim
      g.lineStyle(3 * scale, neonCol, alpha);
      g.strokePoints(hexPts, true);
      g.lineStyle(1.5 * scale, 0xecfdf5, alpha * 0.92);
      g.strokePoints(innerHex, true);

      // 4. Metallic Emitter Core Hub
      g.fillStyle(0x0f172a, alpha);
      g.fillCircle(sx, sy, 6.2 * scale);
      g.lineStyle(1.8 * scale, 0x38bdf8, alpha);
      g.strokeCircle(sx, sy, 6.2 * scale);
      g.fillStyle(0x34d399, alpha);
      g.fillCircle(sx, sy, 3.1 * scale);
      g.fillStyle(0xffffff, alpha);
      g.fillCircle(sx, sy, 1.4 * scale);
      break;
    }
  }
}

/**
 * Draws sharp comic/arcade impact starburst flashes on weapon hits & parries.
 */
export function drawImpactStarbursts(
  g: Phaser.GameObjects.Graphics,
  bursts: ImpactStarburst[]
): void {
  for (const b of bursts) {
    const t = Math.max(0, b.life / b.maxLife);
    const rOuter = b.radius * (1.2 - t * 0.2);
    const rInner = rOuter * 0.36;
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i < 14; i++) {
      const rad = i % 2 === 0 ? rOuter : rInner;
      const ang = b.angle + (i * Math.PI) / 7;
      pts.push({ x: b.x + Math.cos(ang) * rad, y: b.y + Math.sin(ang) * rad });
    }
    g.fillStyle(b.color, t * 0.92);
    g.fillPoints(pts, true);
    g.fillStyle(0xffffff, t * 0.88);
    g.fillCircle(b.x, b.y, rInner * 0.72);
  }
}

/**
 * Draws one of the 6 unique achievement emblem icons for the Weapon Panel & Achievements tab.
 */
export function drawAchievementUniqueIcon(
  g: Phaser.GameObjects.Graphics,
  iconId: StickmanAchievementIconId,
  cx: number,
  cy: number,
  scale: number = 1,
  locked: boolean = false
): void {
  const palette: Record<StickmanAchievementIconId, { primary: number; secondary: number; core: number }> = {
    lightning_crest: { primary: 0x38bdf8, secondary: 0x0284c7, core: 0xe0f2fe },
    crimson_phoenix: { primary: 0xf43f5e, secondary: 0xf97316, core: 0xfef08a },
    cyber_dragon: { primary: 0xc084fc, secondary: 0x22d3ee, core: 0xf5d0fe },
    champion_swords: { primary: 0xfbbf24, secondary: 0x38bdf8, core: 0xffffff },
    titan_star: { primary: 0x10b981, secondary: 0x38bdf8, core: 0xecfdf5 },
    supreme_crown: { primary: 0xf59e0b, secondary: 0xfde047, core: 0x38bdf8 },
  };
  const pal = palette[iconId];
  const pCol = locked ? 0x475569 : pal.primary;
  const sCol = locked ? 0x334155 : pal.secondary;
  const cCol = locked ? 0x64748b : pal.core;
  const alpha = locked ? 0.55 : 1;

  // Outer medallion halo & cyber diamond/hex base
  if (!locked) {
    g.fillStyle(pCol, 0.18);
    g.fillCircle(cx, cy, 24 * scale);
    g.lineStyle(2 * scale, pCol, 0.45);
    g.strokeCircle(cx, cy, 21 * scale);
  } else {
    g.fillStyle(0x0f172a, 0.7);
    g.fillCircle(cx, cy, 21 * scale);
    g.lineStyle(1.4 * scale, 0x334155, 0.8);
    g.strokeCircle(cx, cy, 20 * scale);
  }

  switch (iconId) {
    case 'lightning_crest': {
      // Diamond energy frame + sharp electric lightning bolt
      const frame = [
        { x: cx, y: cy - 19 * scale },
        { x: cx + 17 * scale, y: cy },
        { x: cx, y: cy + 19 * scale },
        { x: cx - 17 * scale, y: cy },
      ];
      g.fillStyle(locked ? 0x0f172a : 0x0c4a6e, alpha * 0.85);
      g.fillPoints(frame, true);
      g.lineStyle(2.2 * scale, pCol, alpha);
      g.strokePoints(frame, true);

      const bolt = [
        { x: cx + 3 * scale, y: cy - 14 * scale },
        { x: cx - 7 * scale, y: cy + 1 * scale },
        { x: cx - 1 * scale, y: cy + 1 * scale },
        { x: cx - 4 * scale, y: cy + 14 * scale },
        { x: cx + 8 * scale, y: cy - 2 * scale },
        { x: cx + 1.5 * scale, y: cy - 2 * scale },
      ];
      g.lineStyle(5 * scale, pCol, alpha * 0.35);
      g.strokePoints(bolt, true);
      g.fillStyle(cCol, alpha);
      g.fillPoints(bolt, true);
      g.lineStyle(1.4 * scale, pCol, alpha);
      g.strokePoints(bolt, true);
      break;
    }

    case 'crimson_phoenix': {
      // Twin blazing swept phoenix wings + central flame crest
      const leftWing = [
        { x: cx - 2 * scale, y: cy + 5 * scale },
        { x: cx - 19 * scale, y: cy - 11 * scale },
        { x: cx - 13 * scale, y: cy - 1 * scale },
        { x: cx - 17 * scale, y: cy + 3 * scale },
        { x: cx - 5 * scale, y: cy + 11 * scale },
      ];
      const rightWing = [
        { x: cx + 2 * scale, y: cy + 5 * scale },
        { x: cx + 19 * scale, y: cy - 11 * scale },
        { x: cx + 13 * scale, y: cy - 1 * scale },
        { x: cx + 17 * scale, y: cy + 3 * scale },
        { x: cx + 5 * scale, y: cy + 11 * scale },
      ];
      g.fillStyle(pCol, alpha);
      g.fillPoints(leftWing, true);
      g.fillPoints(rightWing, true);
      g.lineStyle(1.6 * scale, sCol, alpha);
      g.strokePoints(leftWing, true);
      g.strokePoints(rightWing, true);

      // Flame core & tail plume
      const flame = [
        { x: cx, y: cy - 17 * scale },
        { x: cx + 6 * scale, y: cy - 3 * scale },
        { x: cx + 3.5 * scale, y: cy + 15 * scale },
        { x: cx, y: cy + 10 * scale },
        { x: cx - 3.5 * scale, y: cy + 15 * scale },
        { x: cx - 6 * scale, y: cy - 3 * scale },
      ];
      g.fillStyle(sCol, alpha);
      g.fillPoints(flame, true);
      g.fillStyle(cCol, alpha);
      g.fillTriangle(cx, cy - 13 * scale, cx + 3.2 * scale, cy + 2 * scale, cx - 3.2 * scale, cy + 2 * scale);
      break;
    }

    case 'cyber_dragon': {
      // Angular horned cyber-dragon mask crest with glowing visor eyes
      const horns = [
        { x: cx - 6 * scale, y: cy - 5 * scale },
        { x: cx - 16 * scale, y: cy - 18 * scale },
        { x: cx - 12 * scale, y: cy - 4 * scale },
        { x: cx, y: cy - 11 * scale },
        { x: cx + 12 * scale, y: cy - 4 * scale },
        { x: cx + 16 * scale, y: cy - 18 * scale },
        { x: cx + 6 * scale, y: cy - 5 * scale },
        { x: cx + 11 * scale, y: cy + 5 * scale },
        { x: cx, y: cy + 16 * scale },
        { x: cx - 11 * scale, y: cy + 5 * scale },
      ];
      g.fillStyle(locked ? 0x0f172a : 0x3b0764, alpha * 0.95);
      g.fillPoints(horns, true);
      g.lineStyle(2.4 * scale, pCol, alpha);
      g.strokePoints(horns, true);

      // Slanted glowing cyber dragon eyes
      g.fillStyle(sCol, alpha);
      g.fillTriangle(
        cx - 8 * scale,
        cy - 2 * scale,
        cx - 2 * scale,
        cy + 1 * scale,
        cx - 7 * scale,
        cy + 3 * scale
      );
      g.fillTriangle(
        cx + 8 * scale,
        cy - 2 * scale,
        cx + 2 * scale,
        cy + 1 * scale,
        cx + 7 * scale,
        cy + 3 * scale
      );
      // Forehead crystal
      g.fillStyle(cCol, alpha);
      g.fillCircle(cx, cy - 5 * scale, 2.5 * scale);
      break;
    }

    case 'champion_swords': {
      // Twin crossed golden blades behind a royal crest shield
      const drawBlade = (dir: -1 | 1) => {
        const bx1 = cx - dir * 13 * scale;
        const by1 = cy + 13 * scale;
        const bx2 = cx + dir * 15 * scale;
        const by2 = cy - 15 * scale;
        g.lineStyle(4 * scale, pCol, alpha);
        g.beginPath();
        g.moveTo(bx1, by1);
        g.lineTo(bx2, by2);
        g.strokePath();
        g.lineStyle(1.6 * scale, cCol, alpha);
        g.beginPath();
        g.moveTo(bx1 + dir * 3 * scale, by1 - 3 * scale);
        g.lineTo(bx2, by2);
        g.strokePath();
        // Crossguard
        g.lineStyle(2.5 * scale, sCol, alpha);
        g.beginPath();
        g.moveTo(cx - dir * 11 * scale, cy + 4 * scale);
        g.lineTo(cx - dir * 4 * scale, cy + 11 * scale);
        g.strokePath();
      };
      drawBlade(-1);
      drawBlade(1);

      const shield = [
        { x: cx - 8 * scale, y: cy - 6 * scale },
        { x: cx + 8 * scale, y: cy - 6 * scale },
        { x: cx + 7 * scale, y: cy + 5 * scale },
        { x: cx, y: cy + 13 * scale },
        { x: cx - 7 * scale, y: cy + 5 * scale },
      ];
      g.fillStyle(locked ? 0x1e293b : 0x78350f, alpha);
      g.fillPoints(shield, true);
      g.lineStyle(2 * scale, pCol, alpha);
      g.strokePoints(shield, true);
      g.fillStyle(sCol, alpha);
      g.fillCircle(cx, cy + 2 * scale, 3 * scale);
      break;
    }

    case 'titan_star': {
      // Sharp 6-point emerald cyber star with orbital ring
      const pts: { x: number; y: number }[] = [];
      for (let i = 0; i < 12; i++) {
        const r = i % 2 === 0 ? 18 * scale : 7.5 * scale;
        const a = -Math.PI / 2 + (i * Math.PI) / 6;
        pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
      }
      g.lineStyle(4 * scale, pCol, alpha * 0.35);
      g.strokePoints(pts, true);
      g.fillStyle(pCol, alpha * 0.9);
      g.fillPoints(pts, true);
      g.lineStyle(1.8 * scale, cCol, alpha);
      g.strokePoints(pts, true);
      g.fillStyle(sCol, alpha);
      g.fillCircle(cx, cy, 4.5 * scale);
      g.fillStyle(cCol, alpha);
      g.fillCircle(cx, cy, 2 * scale);
      break;
    }

    case 'supreme_crown': {
      // Floating 5-spire golden neón crown with central cyan gem
      const crown = [
        { x: cx - 15 * scale, y: cy + 9 * scale },
        { x: cx - 17 * scale, y: cy - 6 * scale },
        { x: cx - 8 * scale, y: cy + 1 * scale },
        { x: cx, y: cy - 14 * scale },
        { x: cx + 8 * scale, y: cy + 1 * scale },
        { x: cx + 17 * scale, y: cy - 6 * scale },
        { x: cx + 15 * scale, y: cy + 9 * scale },
      ];
      g.lineStyle(5 * scale, pCol, alpha * 0.38);
      g.strokePoints(crown, true);
      g.fillStyle(pCol, alpha);
      g.fillPoints(crown, true);
      g.lineStyle(2 * scale, sCol, alpha);
      g.strokePoints(crown, true);

      // Crown base band
      g.fillStyle(sCol, alpha);
      g.fillRoundedRect(cx - 15 * scale, cy + 8 * scale, 30 * scale, 4.5 * scale, 2 * scale);

      // Center diamond gem & spire pearls
      const gem = [
        { x: cx, y: cy - 5 * scale },
        { x: cx + 4 * scale, y: cy + 1 * scale },
        { x: cx, y: cy + 6 * scale },
        { x: cx - 4 * scale, y: cy + 1 * scale },
      ];
      g.fillStyle(cCol, alpha);
      g.fillPoints(gem, true);
      g.fillStyle(0xffffff, alpha * 0.95);
      g.fillCircle(cx, cy - 14 * scale, 2.2 * scale);
      g.fillCircle(cx - 17 * scale, cy - 6 * scale, 1.8 * scale);
      g.fillCircle(cx + 17 * scale, cy - 6 * scale, 1.8 * scale);
      break;
    }
  }

  // Mini padlock badge when locked
  if (locked) {
    const lx = cx + 11 * scale;
    const ly = cy + 11 * scale;
    g.fillStyle(0x0f172a, 0.96);
    g.fillRoundedRect(lx - 6 * scale, ly - 5 * scale, 12 * scale, 10 * scale, 2.5 * scale);
    g.lineStyle(1.4 * scale, 0x94a3b8, 0.95);
    g.strokeRoundedRect(lx - 6 * scale, ly - 5 * scale, 12 * scale, 10 * scale, 2.5 * scale);
    g.strokeCircle(lx, ly - 6.5 * scale, 3.2 * scale);
  }
}

