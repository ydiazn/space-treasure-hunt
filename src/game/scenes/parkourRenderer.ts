import Phaser from 'phaser';
import { ParkourCourseDef, ParkourHazard, ParkourPlatform } from './parkourData';

export interface RunnerRenderParams {
  x: number;
  y: number;
  vx: number;
  facing: 1 | -1;
  grounded: boolean;
  isCrouching: boolean;
  wallSliding: -1 | 0 | 1;
  spinAngle: number;
  runPhase: number;
  scarf: { x: number; y: number }[];
  runnerColor: number;
  scarfColor: number;
  alpha: number;
  dashActive: boolean;
  turboActive: boolean;
  worldTime: number;
}

const FAR_TOWERS = Array.from({ length: 24 }, (_, i) => ({
  x: i * 115,
  w: 68 + ((i * 37) % 48),
  h: 150 + ((i * 89) % 195),
  neonTop: i % 3 === 0 ? 0xe879f9 : 0x38bdf8,
  hasAntenna: i % 3 === 1,
  litWindows: i % 2 === 0,
  hasPalm: i % 5 === 2,
}));

export function drawParkourBackdrop(
  g: Phaser.GameObjects.Graphics,
  width: number,
  height: number,
  scrollX: number,
  worldTime: number,
  course: ParkourCourseDef,
  fellowAlpha: number
): void {
  // Deep twilight sky gradient (midnight navy -> indigo -> subtle violet horizon)
  g.fillGradientStyle(course.skyTop, course.skyTop, course.skyBottom, 0x26164a, 1);
  g.fillRect(0, 0, width, height);

  // Subtle twinkling starfield in upper sky
  for (let i = 0; i < 34; i++) {
    const sx = ((i * 173 + 40) % (width - 20)) + 10;
    const sy = ((i * 97 + 28) % Math.floor(height * 0.45)) + 18;
    const tw = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(worldTime * 2.4 + i * 1.7));
    g.fillStyle(0xe2e8f0, tw);
    g.fillCircle(sx, sy, i % 4 === 0 ? 1.8 : 1.1);
  }

  // Radiant Full Moon (upper-right parallax anchor)
  const moonX = width * 0.74 - (scrollX * 0.025) % 140;
  const moonY = 148;
  g.fillStyle(0x38bdf8, 0.08 * fellowAlpha + 0.04);
  g.fillCircle(moonX, moonY, 82);
  g.fillStyle(0x60a5fa, 0.14 * fellowAlpha + 0.06);
  g.fillCircle(moonX, moonY, 60);
  g.fillStyle(0x93c5fd, 0.85);
  g.fillCircle(moonX, moonY, 44);
  // Subtle moon craters
  g.fillStyle(0x60a5fa, 0.55);
  g.fillCircle(moonX - 13, moonY - 10, 9);
  g.fillCircle(moonX + 14, moonY + 11, 7);
  g.fillCircle(moonX + 6, moonY - 16, 5);

  // Distant Mountain Range Silhouette
  const mtShift = (scrollX * 0.08) % 600;
  g.fillStyle(0x13193b, Math.min(0.92, fellowAlpha + 0.1));
  g.beginPath();
  g.moveTo(0, height);
  for (let mx = -600; mx <= width + 600; mx += 150) {
    const px = mx - mtShift;
    const peakH = 210 + Math.abs(Math.sin(mx * 0.008)) * 125;
    g.lineTo(px, height - peakH);
    g.lineTo(px + 75, height - peakH + 46);
  }
  g.lineTo(width, height);
  g.closePath();
  g.fillPath();

  // Parallax Cyber-City Skyline
  const parallaxX = scrollX * 0.22;
  const cycleW = FAR_TOWERS.length * 115;
  for (let i = 0; i < FAR_TOWERS.length; i++) {
    const t = FAR_TOWERS[i];
    const sx = (((t.x - parallaxX) % cycleW) + cycleW) % cycleW - 140;
    if (sx > width + 50 || sx + t.w < -50) continue;
    const topY = height - t.h;

    // Building body
    g.fillStyle(0x0c1330, Math.min(0.95, fellowAlpha + 0.14));
    g.fillRect(sx, topY, t.w, t.h);

    // Glowing roof neon edge
    g.fillStyle(t.neonTop, fellowAlpha * 0.65);
    g.fillRect(sx, topY, t.w, 3);
    // Vertical neon accent strip
    g.fillStyle(t.neonTop, fellowAlpha * 0.42);
    g.fillRect(sx + t.w - 6, topY + 6, 3, t.h * 0.55);

    // Antenna + blinking beacon
    if (t.hasAntenna) {
      const ax = sx + t.w * 0.35;
      g.lineStyle(2, 0x475569, fellowAlpha * 0.8);
      g.lineBetween(ax, topY, ax, topY - 28);
      const blink = Math.sin(worldTime * 4 + i) > 0 ? 0.95 : 0.25;
      g.fillStyle(0xf43f5e, blink * fellowAlpha);
      g.fillCircle(ax, topY - 30, 3.2);
    }

    // Lit cyber windows
    if (t.litWindows) {
      g.fillStyle(t.neonTop === 0xe879f9 ? 0xc084fc : 0x38bdf8, fellowAlpha * 0.35);
      for (let wy = topY + 16; wy < height - 40; wy += 18) {
        for (let wx = sx + 10; wx < sx + t.w - 16; wx += 14) {
          if ((wx + wy + i) % 3 !== 0) {
            g.fillRect(wx, wy, 7, 9);
          }
        }
      }
    }

    // Distant tropical palm silhouette near lower skyline
    if (t.hasPalm) {
      const px = sx + t.w + 14;
      const py = height - 92;
      g.lineStyle(3, 0x090f24, fellowAlpha * 0.85);
      g.lineBetween(px, height, px + 4, py);
      g.lineStyle(2.2, 0x090f24, fellowAlpha * 0.85);
      for (let a = -2.4; a <= 0.6; a += 0.6) {
        g.lineBetween(px + 4, py, px + 4 + Math.cos(a) * 22, py + Math.sin(a) * 14);
      }
    }
  }
}

export function drawParkourRooftop(
  g: Phaser.GameObjects.Graphics,
  p: ParkourPlatform & { currX: number; currY: number },
  worldTime: number,
  accentColor: number,
  fellowAlpha: number
): void {
  const x = p.currX;
  const y = p.currY;
  const w = p.w;
  const h = p.h;
  const isWall = p.kind === 'wall';
  const isMoving = p.kind === 'moving';

  const bodyColor = isWall ? 0x152344 : isMoving ? 0x1a2c4e : 0x0e1a36;
  const trimColor = isMoving ? 0x38bdf8 : accentColor;

  // Main building / structure volume
  g.fillStyle(bodyColor, Math.min(1, fellowAlpha + 0.22));
  g.fillRect(x, y, w, h);

  // Subtle architectural panel seams
  g.lineStyle(1, 0x334155, fellowAlpha * 0.45);
  for (let px = x + 64; px < x + w - 24; px += 64) {
    g.lineBetween(px, y + 14, px, y + h);
  }
  g.lineBetween(x, y + 18, x + w, y + 18);

  // Neon cyan rooftop rim + segmented LED dash bars
  g.fillStyle(trimColor, Math.min(1, fellowAlpha + 0.35));
  g.fillRect(x, y, w, 5);
  g.fillStyle(0xe0f2fe, Math.min(0.95, fellowAlpha + 0.35));
  for (let lx = x + 16; lx < x + w - 28; lx += 44) {
    g.fillRoundedRect(lx, y + 8, 22, 4, 2);
  }

  // Yellow & black hazard corner caps on rooftops
  if (!isWall && w >= 120) {
    const capW = 28;
    const drawCornerStripes = (cx: number) => {
      g.fillStyle(0xfbbf24, Math.min(0.95, fellowAlpha + 0.25));
      g.fillRect(cx, y, capW, 11);
      g.fillStyle(0x0f172a, 0.92);
      for (let s = 2; s < capW - 4; s += 8) {
        g.fillTriangle(cx + s, y + 11, cx + s + 5, y, cx + s + 9, y);
        g.fillTriangle(cx + s, y + 11, cx + s + 9, y, cx + s + 4, y + 11);
      }
    };
    drawCornerStripes(x);
    drawCornerStripes(x + w - capW);
  }

  // Outer crisp edge
  g.lineStyle(1.6, trimColor, Math.min(0.95, fellowAlpha + 0.15));
  g.strokeRect(x, y, w, h);

  // Wall-Jump vertical grip chevrons
  if (isWall) {
    g.lineStyle(2.2, 0x38bdf8, Math.min(0.9, fellowAlpha + 0.25));
    for (let wy = y + 22; wy < y + h - 18; wy += 26) {
      g.lineBetween(x + 4, wy + 7, x + 13, wy);
      g.lineBetween(x + w - 4, wy + 7, x + w - 13, wy);
    }
    return;
  }

  // Moving platform hover thrusters
  if (isMoving) {
    const pulse = 0.55 + 0.35 * Math.sin(worldTime * 12);
    g.fillStyle(0x38bdf8, pulse * fellowAlpha);
    g.fillTriangle(x + 18, y + h, x + 30, y + h, x + 24, y + h + 11);
    g.fillTriangle(x + w - 30, y + h, x + w - 18, y + h, x + w - 24, y + h + 11);
    return;
  }

  // Rooftop & facade architectural details for wide buildings
  if (w >= 260 && h >= 130) {
    // Small rooftop vent boxes (visual texture only, non-blocking)
    g.fillStyle(0x1e293b, fellowAlpha * 0.9);
    g.fillRect(x + 68, y - 10, 38, 10);
    g.lineStyle(1.2, 0x38bdf8, fellowAlpha * 0.5);
    g.strokeRect(x + 68, y - 10, 38, 10);

    // AC Fan Box + Amber Light Strip on upper facade
    if (h >= 165) {
      g.fillStyle(0xf59e0b, Math.min(0.9, fellowAlpha + 0.2));
      g.fillRoundedRect(x + 28, y + 36, 56, 5, 2);

      const fx = x + 30;
      const fy = y + 54;
      g.fillStyle(0x334155, fellowAlpha * 0.95);
      g.fillRoundedRect(fx, fy, 46, 38, 4);
      g.lineStyle(1.4, 0x64748b, fellowAlpha * 0.9);
      g.strokeRoundedRect(fx, fy, 46, 38, 4);
      g.fillStyle(0x0f172a, fellowAlpha);
      g.fillCircle(fx + 19, fy + 19, 13);
      g.lineStyle(1.5, 0x94a3b8, fellowAlpha * 0.8);
      g.strokeCircle(fx + 19, fy + 19, 13);
      g.lineBetween(fx + 9, fy + 19, fx + 29, fy + 19);
      g.lineBetween(fx + 19, fy + 9, fx + 19, fy + 29);

      // Glowing directional chevron neon sign (>>>)
      const chX = x + w * 0.56;
      const chY = y + 72;
      g.fillStyle(0x09132a, fellowAlpha * 0.95);
      g.fillRoundedRect(chX - 28, chY - 18, 56, 36, 6);
      g.lineStyle(1.5, 0x38bdf8, fellowAlpha * 0.65);
      g.strokeRoundedRect(chX - 28, chY - 18, 56, 36, 6);
      g.lineStyle(2.8, 0x38bdf8, Math.min(0.95, fellowAlpha + 0.2));
      for (let c = -12; c <= 12; c += 12) {
        g.lineBetween(chX + c - 5, chY - 7, chX + c + 3, chY);
        g.lineBetween(chX + c + 3, chY, chX + c - 5, chY + 7);
      }
    }

    // Warm golden apartment windows on tall buildings
    if (w >= 380 && h >= 210) {
      const wx = x + w - 135;
      const wy = y + 96;
      g.fillStyle(0x0b1224, fellowAlpha);
      g.fillRect(wx - 4, wy - 4, 108, 72);
      g.fillStyle(0xf59e0b, Math.min(0.85, fellowAlpha + 0.15));
      g.fillRect(wx, wy, 44, 62);
      g.fillRect(wx + 56, wy, 44, 62);
      g.fillStyle(0xfef08a, Math.min(0.65, fellowAlpha + 0.1));
      g.fillRect(wx + 4, wy + 6, 36, 26);
      g.fillRect(wx + 60, wy + 6, 36, 26);
      g.lineStyle(2, 0x1e293b, fellowAlpha);
      g.lineBetween(wx + 22, wy, wx + 22, wy + 62);
      g.lineBetween(wx + 78, wy, wx + 78, wy + 62);
    }

    // Glowing Neon Runner Billboard above select wide rooftops
    if (w >= 500) {
      const bx = x + 52;
      const by = y - 108;
      g.lineStyle(3, 0x334155, fellowAlpha * 0.9);
      g.lineBetween(bx + 24, by + 68, bx + 24, y);
      g.lineBetween(bx + 114, by + 68, bx + 114, y);

      g.fillStyle(0x0b1636, Math.min(0.92, fellowAlpha + 0.1));
      g.fillRoundedRect(bx, by, 140, 68, 8);
      g.lineStyle(2.5, 0x38bdf8, Math.min(0.95, fellowAlpha + 0.25));
      g.strokeRoundedRect(bx, by, 140, 68, 8);

      // Tiny cyan runner silhouette inside billboard
      const rx = bx + 38;
      const ry = by + 44;
      g.fillStyle(0x38bdf8, Math.min(0.95, fellowAlpha + 0.2));
      g.fillCircle(rx + 6, ry - 20, 5.5);
      g.lineStyle(3, 0x38bdf8, Math.min(0.95, fellowAlpha + 0.2));
      g.beginPath();
      g.moveTo(rx + 3, ry - 15);
      g.lineTo(rx - 3, ry - 3);
      g.lineTo(rx - 14, ry + 6);
      g.moveTo(rx - 3, ry - 3);
      g.lineTo(rx + 9, ry + 8);
      g.moveTo(rx + 2, ry - 12);
      g.lineTo(rx + 14, ry - 8);
      g.strokePath();

      // Magenta arrows >>> inside billboard
      g.lineStyle(3, 0xe879f9, Math.min(0.95, fellowAlpha + 0.2));
      for (let a = 0; a < 3; a++) {
        const ax = bx + 78 + a * 16;
        const ay = by + 34;
        g.lineBetween(ax - 5, ay - 9, ax + 4, ay);
        g.lineBetween(ax + 4, ay, ax - 5, ay + 9);
      }
    }
  }
}

export function drawParkourHazard(
  g: Phaser.GameObjects.Graphics,
  h: ParkourHazard,
  worldTime: number,
  fellowAlpha: number
): void {
  if (h.kind === 'ceiling_duct') {
    // Holographic glowing red warning barrier (matches reference image!)
    const pulse = 0.8 + 0.2 * Math.sin(worldTime * 7);
    g.fillStyle(0xef4444, Math.min(0.32, (0.22 + 0.1 * pulse) * fellowAlpha + 0.08));
    g.fillRoundedRect(h.x, h.y, h.w, h.h, 6);

    // Subtle diagonal laser scanlines
    g.lineStyle(1.5, 0xf43f5e, fellowAlpha * 0.28);
    for (let sx = h.x + 12; sx < h.x + h.w - 10; sx += 22) {
      g.lineBetween(sx, h.y + h.h - 4, sx + 14, h.y + 4);
    }

    // Bright red neon border & bottom laser bar
    g.lineStyle(2.4, 0xfb7185, Math.min(0.95, fellowAlpha + 0.25));
    g.strokeRoundedRect(h.x, h.y, h.w, h.h, 6);
    g.fillStyle(0xf43f5e, 0.95);
    g.fillRect(h.x + 3, h.y + h.h - 6, h.w - 6, 5);

    // Centered Warning Triangle (!)
    const cx = h.x + h.w / 2;
    const cy = h.y + h.h / 2 - 2;
    g.lineStyle(2.8, 0xfda4af, 0.95);
    g.strokeTriangle(cx, cy - 18, cx - 20, cy + 16, cx + 20, cy + 16);
    g.fillStyle(0xfecdd3, 0.95);
    g.fillRect(cx - 2, cy - 8, 4, 14);
    g.fillCircle(cx, cy + 11, 2.2);
  } else if (h.kind === 'floor_spikes') {
    g.fillStyle(0x1e293b, fellowAlpha);
    g.fillRect(h.x, h.y + h.h - 4, h.w, 4);
    g.fillStyle(0xf43f5e, Math.min(1, fellowAlpha + 0.35));
    for (let sx = h.x; sx < h.x + h.w - 8; sx += 14) {
      g.fillTriangle(sx, h.y + h.h, sx + 7, h.y, sx + 14, h.y + h.h);
      g.lineStyle(1.2, 0xfecdd3, 0.85);
      g.lineBetween(sx + 7, h.y + 1, sx + 3, h.y + h.h - 2);
    }
  } else if (h.kind === 'laser_gate') {
    const isOn = !h.pulsePeriod || (worldTime % h.pulsePeriod) / h.pulsePeriod <= 0.56;
    g.fillStyle(0x334155, 1);
    g.fillRoundedRect(h.x - 2, h.y - 8, h.w + 4, 10, 3);
    g.fillRoundedRect(h.x - 2, h.y + h.h - 2, h.w + 4, 10, 3);
    if (isOn) {
      g.fillStyle(0xf43f5e, 0.38);
      g.fillRect(h.x, h.y, h.w, h.h);
      g.fillStyle(0xffffff, 0.95);
      g.fillRect(h.x + h.w / 2 - 2, h.y, 4, h.h);
    } else {
      g.lineStyle(1.5, 0x64748b, 0.5);
      g.lineBetween(h.x + h.w / 2, h.y, h.x + h.w / 2, h.y + h.h);
    }
  }
}

export function drawParkourGem(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  worldTime: number,
  gemColor: number
): void {
  const bob = Math.sin(worldTime * 4 + x * 0.02) * 5;
  const cy = y + bob;

  // Radial glow aura
  g.fillStyle(gemColor, 0.22);
  g.fillCircle(x, cy, 20);
  g.fillStyle(gemColor, 0.38);
  g.fillCircle(x, cy, 14);

  // Outer diamond
  g.fillStyle(gemColor, 0.98);
  g.fillTriangle(x, cy - 14, x + 12, cy, x - 12, cy);
  g.fillTriangle(x, cy + 14, x + 12, cy, x - 12, cy);

  // Bright top-left facet & deep bottom-right facet
  g.fillStyle(0xe0f2fe, 0.92);
  g.fillTriangle(x, cy - 13, x, cy, x - 11, cy);
  g.fillStyle(0x0284c7, 0.85);
  g.fillTriangle(x, cy + 13, x + 11, cy, x, cy);

  // Crisp white outline
  g.lineStyle(1.8, 0xffffff, 0.95);
  g.beginPath();
  g.moveTo(x, cy - 14);
  g.lineTo(x + 12, cy);
  g.lineTo(x, cy + 14);
  g.lineTo(x - 12, cy);
  g.closePath();
  g.strokePath();
}

export function drawCyberParkourRunner(
  g: Phaser.GameObjects.Graphics,
  params: RunnerRenderParams
): void {
  const {
    x,
    y,
    vx,
    facing,
    grounded,
    isCrouching,
    wallSliding,
    spinAngle,
    runPhase,
    scarf,
    runnerColor,
    scarfColor,
    alpha,
    dashActive,
    turboActive,
  } = params;

  // Speed streaks when sprinting fast, sliding, or dashing
  if (dashActive || turboActive || Math.abs(vx) > 310) {
    g.lineStyle(2, runnerColor, 0.45 * alpha);
    for (let i = 0; i < 3; i++) {
      const sy = y - 14 - i * 13;
      const sx = x - facing * (18 + i * 8);
      g.lineBetween(sx, sy, sx - facing * (24 + i * 6), sy);
    }
  }

  // Flowing glowing scarf / headband tail
  if (scarf.length > 1) {
    g.lineStyle(7, scarfColor, 0.28 * alpha);
    g.beginPath();
    g.moveTo(scarf[0].x, scarf[0].y);
    for (let i = 1; i < scarf.length; i++) {
      g.lineTo(scarf[i].x, scarf[i].y);
    }
    g.strokePath();

    g.lineStyle(4, scarfColor, 0.95 * alpha);
    g.beginPath();
    g.moveTo(scarf[0].x, scarf[0].y);
    for (let i = 1; i < scarf.length; i++) {
      g.lineTo(scarf[i].x, scarf[i].y);
    }
    g.strokePath();
  }

  if (spinAngle > 0) {
    g.fillStyle(runnerColor, 0.35 * alpha);
    g.fillCircle(x, y - 22, 16);
    g.fillStyle(0x030917, alpha);
    g.fillCircle(x, y - 22, 12);
    g.lineStyle(3, runnerColor, alpha);
    g.strokeCircle(x, y - 22, 12);
    return;
  }

  if (isCrouching) {
    const dir = facing;
    // Neon outer glow + dark cyber core
    g.lineStyle(8.5, runnerColor, 0.45 * alpha);
    g.beginPath();
    g.moveTo(x - dir * 8, y - 9);
    g.lineTo(x + dir * 19, y - 4);
    g.moveTo(x - dir * 8, y - 9);
    g.lineTo(x - dir * 16, y - 19);
    g.strokePath();

    g.lineStyle(4.5, 0x030917, alpha);
    g.beginPath();
    g.moveTo(x - dir * 8, y - 9);
    g.lineTo(x + dir * 19, y - 4);
    g.moveTo(x - dir * 8, y - 9);
    g.lineTo(x - dir * 16, y - 19);
    g.strokePath();

    g.fillStyle(0x030917, alpha);
    g.fillCircle(x - dir * 15, y - 24, 8);
    g.lineStyle(2.4, runnerColor, alpha);
    g.strokeCircle(x - dir * 15, y - 24, 8);
    g.fillStyle(0xe0f2fe, alpha);
    g.fillRect(x - dir * 13, y - 26, 6 * dir, 3);
    return;
  }

  const lean = wallSliding !== 0 ? -wallSliding * 4 : Phaser.Math.Clamp(vx * 0.025, -10, 10);
  const hipX = x;
  const hipY = y - 21;
  const shoulderX = x + lean;
  const shoulderY = y - 39;
  const headX = shoulderX + lean * 0.35;
  const headY = shoulderY - 10;

  const stride = grounded
    ? Math.sin(runPhase) * Math.min(1, Math.abs(vx) / 210) * 15
    : wallSliding !== 0
    ? 6
    : 11;

  // 1) Outer Neon Cyan Rim Glow (matches reference character style)
  g.lineStyle(8.5, runnerColor, 0.42 * alpha);
  g.beginPath();
  g.moveTo(hipX, hipY);
  g.lineTo(hipX + stride, y - 2);
  g.moveTo(hipX, hipY);
  g.lineTo(hipX - stride, y - 2);
  g.moveTo(hipX, hipY);
  g.lineTo(shoulderX, shoulderY);
  g.moveTo(shoulderX, shoulderY);
  g.lineTo(shoulderX - stride * 0.9, shoulderY + 11);
  g.moveTo(shoulderX, shoulderY);
  g.lineTo(shoulderX + stride * 0.9, shoulderY + 9);
  g.strokePath();

  // 2) Crisp White-Cyan Inner Edge + Dark Cyber Core
  g.lineStyle(5, runnerColor, 0.95 * alpha);
  g.beginPath();
  g.moveTo(hipX, hipY);
  g.lineTo(hipX + stride, y - 2);
  g.moveTo(hipX, hipY);
  g.lineTo(hipX - stride, y - 2);
  g.moveTo(hipX, hipY);
  g.lineTo(shoulderX, shoulderY);
  g.moveTo(shoulderX, shoulderY);
  g.lineTo(shoulderX - stride * 0.9, shoulderY + 11);
  g.moveTo(shoulderX, shoulderY);
  g.lineTo(shoulderX + stride * 0.9, shoulderY + 9);
  g.strokePath();

  g.lineStyle(2.6, 0x030917, alpha);
  g.beginPath();
  g.moveTo(hipX, hipY);
  g.lineTo(hipX + stride, y - 2);
  g.moveTo(hipX, hipY);
  g.lineTo(hipX - stride, y - 2);
  g.moveTo(hipX, hipY);
  g.lineTo(shoulderX, shoulderY);
  g.strokePath();

  // Head + Glowing Cyber Bandana/Visor
  g.fillStyle(runnerColor, 0.35 * alpha);
  g.fillCircle(headX, headY, 12);
  g.fillStyle(0x030917, alpha);
  g.fillCircle(headX, headY, 8.5);
  g.lineStyle(2.4, runnerColor, alpha);
  g.strokeCircle(headX, headY, 8.5);

  // Glowing headband strip + eyes
  g.fillStyle(runnerColor, alpha);
  g.fillRect(headX - 8, headY - 4, 16, 4);
  g.fillStyle(0xffffff, alpha);
  g.fillRect(headX + facing * 2, headY - 3, 5 * facing, 2.5);
}
