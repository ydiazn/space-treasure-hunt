import Phaser from 'phaser';
import {
  ARENA_CX,
  ARENA_CY,
  CORE_LEVELS,
  CoreLevelDef,
  OUTER_TRACK_RX,
  OUTER_TRACK_RY,
  TURRET_DEFS,
  TurretTypeId,
} from './coreDefenseData';

/**
 * Draws the cyberpunk dark cityscape backdrop, glowing radial orbital arena,
 * segmented track rings, and breach lane(s) toward the Central Energy Core.
 */
export function drawCoreArenaBackdrop(
  g: Phaser.GameObjects.Graphics,
  width: number,
  height: number,
  timeSec: number,
  fellowAlpha: number,
  level: CoreLevelDef = CORE_LEVELS[0]
): void {
  // Deep themed void
  g.fillStyle(level.bgTint, 1);
  g.fillRect(0, 0, width, height);

  // Subtle ambient radial glow under the arena
  g.fillStyle(0x0b1636, 0.72);
  g.fillEllipse(ARENA_CX, ARENA_CY, 760, 580);
  g.fillStyle(level.spokeColor, 0.28);
  g.fillEllipse(ARENA_CX, ARENA_CY, 540, 415);

  // Cyber-city isometric buildings in the four outer arena corners (fellow-eye contrast)
  const bAlpha = Math.max(0.28, fellowAlpha);
  const drawCityBlock = (
    bx: number,
    by: number,
    bw: number,
    bh: number,
    roofHeight: number,
    accent: number
  ) => {
    // Base facade
    g.fillStyle(0x0a132c, bAlpha);
    g.fillRect(bx, by, bw, bh);
    g.lineStyle(1.4, 0x1e3a8a, bAlpha * 0.85);
    g.strokeRect(bx, by, bw, bh);

    // Angled upper roof deck
    g.fillStyle(0x111e42, bAlpha);
    g.fillRect(bx + 6, by - roofHeight, bw - 12, roofHeight + 2);
    g.lineStyle(1.2, accent, bAlpha * 0.55);
    g.strokeRect(bx + 6, by - roofHeight, bw - 12, roofHeight + 2);

    // Glowing cyber windows
    const cols = Math.max(2, Math.floor((bw - 16) / 18));
    const rows = Math.max(2, Math.floor((bh - 18) / 20));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if ((r + c) % 2 === 0) {
          g.fillStyle(accent, bAlpha * 0.65);
          g.fillRect(bx + 10 + c * 18, by + 10 + r * 18, 9, 7);
        }
      }
    }
  };

  // Top-left & top-right skyline structures
  drawCityBlock(208, 76, 84, 72, 16, level.trackColor);
  drawCityBlock(248, 122, 58, 56, 12, 0x6366f1);
  drawCityBlock(878, 76, 94, 78, 18, level.trackColor);
  drawCityBlock(978, 108, 96, 118, 22, 0x818cf8);

  // Bottom-left & bottom-right skyline structures
  drawCityBlock(198, 540, 108, 104, 18, 0xec4899);
  drawCityBlock(286, 584, 78, 68, 12, level.trackColor);
  drawCityBlock(940, 260, 134, 146, 24, level.trackColor);
  drawCityBlock(962, 422, 112, 102, 16, 0x818cf8);

  // Outer perimeter ring base & inner structural rings
  g.lineStyle(22, 0x091632, Math.min(0.95, bAlpha + 0.2));
  g.strokeEllipse(ARENA_CX, ARENA_CY, OUTER_TRACK_RX * 2, OUTER_TRACK_RY * 2);

  g.lineStyle(2.5, level.trackGlow, bAlpha * 0.72);
  g.strokeEllipse(ARENA_CX, ARENA_CY, OUTER_TRACK_RX * 2 + 28, OUTER_TRACK_RY * 2 + 22);

  // Mid turret rings
  g.lineStyle(2, level.spokeColor, bAlpha * 0.65);
  g.strokeEllipse(ARENA_CX, ARENA_CY, 468, 364);
  g.lineStyle(2, level.spokeColor, bAlpha * 0.8);
  g.strokeEllipse(ARENA_CX, ARENA_CY, 288, 224);

  // Radial cyber spokes
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    g.lineStyle(1.4, level.spokeColor, bAlpha * 0.45);
    g.beginPath();
    g.moveTo(ARENA_CX + Math.cos(a) * 68, ARENA_CY + Math.sin(a) * 54);
    g.lineTo(ARENA_CX + Math.cos(a) * OUTER_TRACK_RX, ARENA_CY + Math.sin(a) * OUTER_TRACK_RY);
    g.strokePath();
  }

  // Render all enemy paths for the selected level (1 or 2 tracks)
  const portalPulse = 0.75 + Math.sin(timeSec * 5) * 0.25;
  const pulseOffset = (timeSec * 38) % 24;

  level.paths.forEach((track) => {
    const samples = track.samples;
    g.lineStyle(8, level.trackGlow, 0.28);
    g.beginPath();
    samples.forEach((p, idx) => {
      if (idx === 0) g.moveTo(p.x, p.y);
      else g.lineTo(p.x, p.y);
    });
    g.strokePath();

    g.lineStyle(3, level.trackColor, 0.92);
    g.beginPath();
    samples.forEach((p, idx) => {
      if (idx === 0) g.moveTo(p.x, p.y);
      else g.lineTo(p.x, p.y);
    });
    g.strokePath();

    // Animated traveling pulse dashes along orbital ring
    for (let i = Math.floor(pulseOffset); i < samples.length - 2; i += 10) {
      const p1 = samples[i];
      const p2 = samples[i + 2];
      g.lineStyle(2.4, 0xf8fafc, 0.72);
      g.beginPath();
      g.moveTo(p1.x, p1.y);
      g.lineTo(p2.x, p2.y);
      g.strokePath();
    }

    // Spawn portal marker
    const spawnPt = samples[0];
    g.fillStyle(0xf43f5e, 0.26 * portalPulse);
    g.fillCircle(spawnPt.x, spawnPt.y, 20);
    g.lineStyle(2.4, 0xfb7185, 0.95);
    g.strokeCircle(spawnPt.x, spawnPt.y, 14);
  });
}

/**
 * Draws the glowing Central Energy Core with segmented armored plates and optional Shield dome.
 */
export function drawCentralCore(
  g: Phaser.GameObjects.Graphics,
  timeSec: number,
  hpRatio: number,
  shieldTimerMs: number
): void {
  const cx = ARENA_CX;
  const cy = ARENA_CY;

  // Pedestal shadow & outer chassis
  g.fillStyle(0x060c1f, 0.96);
  g.fillEllipse(cx, cy + 5, 134, 104);
  g.fillStyle(0x1e293b, 1);
  g.fillEllipse(cx, cy, 126, 98);
  g.lineStyle(2.5, 0x38bdf8, 0.75);
  g.strokeEllipse(cx, cy, 126, 98);

  // Segmented glowing reactor armor plates around core
  const segCount = 10;
  for (let i = 0; i < segCount; i++) {
    const a = (i / segCount) * Math.PI * 2 + timeSec * 0.25;
    const px = cx + Math.cos(a) * 47;
    const py = cy + Math.sin(a) * 36;
    const isLit = i / segCount <= hpRatio;
    const plateColor = isLit ? (hpRatio > 0.35 ? 0x22d3ee : 0xf43f5e) : 0x334155;
    g.fillStyle(0x312e81, 0.95);
    g.fillCircle(px, py, 9.5);
    g.fillStyle(plateColor, isLit ? 0.92 : 0.45);
    g.fillCircle(px, py, 5.5);
  }

  // Inner reactor ring
  const coreColor = hpRatio > 0.35 ? 0x22d3ee : 0xf43f5e;
  const pulse = 1 + Math.sin(timeSec * 4.5) * 0.08;
  g.fillStyle(0x0e7490, 0.45);
  g.fillEllipse(cx, cy, 74 * pulse, 58 * pulse);

  g.fillStyle(coreColor, 0.85);
  g.fillEllipse(cx, cy, 50 * pulse, 38 * pulse);
  g.fillStyle(0xe0f2fe, 0.96);
  g.fillEllipse(cx, cy - 2, 26 * pulse, 18 * pulse);

  // Active Shield Dome [E]
  if (shieldTimerMs > 0) {
    const shimmer = 0.65 + Math.sin(timeSec * 12) * 0.25;
    g.fillStyle(0x38bdf8, 0.22 * shimmer);
    g.fillEllipse(cx, cy, 152, 120);
    g.lineStyle(3.2, 0x7dd3fc, 0.95 * shimmer);
    g.strokeEllipse(cx, cy, 152, 120);
    g.lineStyle(1.6, 0xffffff, 0.7 * shimmer);
    g.strokeEllipse(cx, cy, 140, 110);
  }
}

/**
 * Draws an empty or hovered turret pad node.
 */
export function drawEmptyTurretPad(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  isHovered: boolean,
  canAfford: boolean,
  selectedColor: number,
  timeSec: number
): void {
  const pulse = 0.65 + Math.sin(timeSec * 4) * 0.2;
  g.fillStyle(0x09132b, 0.92);
  g.fillEllipse(x, y + 3, 52, 38);
  g.fillStyle(0x111c3b, 0.96);
  g.fillEllipse(x, y, 48, 34);

  const ringColor = isHovered ? (canAfford ? selectedColor : 0xf43f5e) : 0x38bdf8;
  g.lineStyle(isHovered ? 2.6 : 1.6, ringColor, isHovered ? 1 : 0.45 * pulse);
  g.strokeEllipse(x, y, 48, 34);

  // Subtle '+' slot indicator
  const plusAlpha = isHovered ? 0.95 : 0.45;
  g.lineStyle(2, isHovered ? selectedColor : 0x7dd3fc, plusAlpha);
  g.beginPath();
  g.moveTo(x - 6, y);
  g.lineTo(x + 6, y);
  g.moveTo(x, y - 5);
  g.lineTo(x, y + 5);
  g.strokePath();
}

/**
 * Draws a built 3D-styled Cyber Turret rotating toward its target angle.
 */
export function drawBuiltTurret(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  type: TurretTypeId,
  level: number,
  aimAngle: number,
  recoil: number,
  isSelected: boolean,
  timeSec: number
): void {
  const def = TURRET_DEFS[type];
  const color = def.color;
  const accent = def.accentColor;

  // Glowing circular pedestal base matching screenshot
  g.fillStyle(0x060b1c, 0.95);
  g.fillEllipse(x, y + 6, 60, 44);
  g.lineStyle(3, isSelected ? 0xffffff : color, isSelected ? 1 : 0.85);
  g.strokeEllipse(x, y + 4, 56, 40);

  g.fillStyle(0x1e293b, 1);
  g.fillEllipse(x, y + 2, 44, 31);
  g.lineStyle(1.6, accent, 0.8);
  g.strokeEllipse(x, y + 2, 44, 31);

  // Turret head pedestal
  g.fillStyle(color, 0.95);
  g.fillCircle(x, y - 8, 16);
  g.lineStyle(2, 0x0f172a, 0.85);
  g.strokeCircle(x, y - 8, 16);

  // Distinct turret weapon silhouette per type
  const cos = Math.cos(aimAngle);
  const sin = Math.sin(aimAngle);
  const perpX = -sin;
  const perpY = cos;
  const barrelLen = (type === 'cannon' || type === 'missile' ? 23 : 19) - recoil * 4;

  if (type === 'laser') {
    // Focused dual-emitter prism barrel + glowing magenta orb
    g.lineStyle(5, 0xa21caf, 1);
    g.beginPath();
    g.moveTo(x + cos * 6, y - 8 + sin * 6);
    g.lineTo(x + cos * barrelLen, y - 8 + sin * barrelLen);
    g.strokePath();

    g.fillStyle(0xfdf4ff, 0.95);
    g.fillCircle(x + cos * (barrelLen + 1), y - 8 + sin * (barrelLen + 1), 4);
    g.fillStyle(0xf0abfc, 0.9);
    g.fillCircle(x, y - 10, 6);
  } else if (type === 'cannon') {
    // Heavy cyan plasma barrel with muzzle collar
    g.lineStyle(7, 0x0891b2, 1);
    g.beginPath();
    g.moveTo(x + cos * 4, y - 8 + sin * 4);
    g.lineTo(x + cos * barrelLen, y - 8 + sin * barrelLen);
    g.strokePath();

    g.lineStyle(3.2, 0x67e8f9, 1);
    g.beginPath();
    g.moveTo(x + cos * 8, y - 8 + sin * 8);
    g.lineTo(x + cos * (barrelLen - 2), y - 8 + sin * (barrelLen - 2));
    g.strokePath();
  } else if (type === 'electric') {
    // Tesla spire with rotating arc rings
    const spin = timeSec * 5;
    g.lineStyle(2.4, 0x93c5fd, 0.95);
    g.strokeCircle(x, y - 11, 10 + Math.sin(spin) * 1.8);
    g.fillStyle(0xe0f2fe, 1);
    g.fillCircle(x, y - 14, 5.5);
  } else if (type === 'missile') {
    // Twin golden rocket pods
    const off = 5.5;
    [-off, off].forEach((side) => {
      const sx = x + perpX * side;
      const sy = y - 8 + perpY * side;
      g.lineStyle(5.5, 0xd97706, 1);
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx + cos * barrelLen, sy + sin * barrelLen);
      g.strokePath();

      g.fillStyle(0xfef08a, 1);
      g.fillCircle(sx + cos * barrelLen, sy + sin * barrelLen, 3);
    });
  } else {
    // Ice cryo emitter crystal crown
    g.fillStyle(0xbae6fd, 0.95);
    g.fillCircle(x, y - 11, 8.5);
    for (let k = 0; k < 4; k++) {
      const a = timeSec * 2 + (k * Math.PI) / 2;
      g.fillStyle(0xe0f2fe, 0.95);
      g.fillCircle(x + Math.cos(a) * 11, y - 10 + Math.sin(a) * 7, 2.6);
    }
  }

  // Upgrade level pips (1..3) along front edge of pedestal
  for (let lv = 0; lv < level; lv++) {
    const px = x - (level - 1) * 5 + lv * 10;
    g.fillStyle(0xfde047, 1);
    g.fillCircle(px, y + 18, 2.8);
  }
}

/**
 * Draws a bright crimson cyber-drone enemy with slow/EMP status aura & HP bar.
 */
export function drawCyberDroneEnemy(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  heading: number,
  radius: number,
  bodyColor: number,
  glowColor: number,
  hpRatio: number,
  chilled: boolean,
  stunned: boolean,
  timeSec: number
): void {
  // Shadow underneath
  g.fillStyle(0x020617, 0.6);
  g.fillEllipse(x, y + radius * 0.72, radius * 1.8, radius * 0.9);

  // Outer wing fins oriented along heading
  const cos = Math.cos(heading);
  const sin = Math.sin(heading);
  const px = -sin;
  const py = cos;

  const wingColor = stunned ? 0x818cf8 : chilled ? 0x38bdf8 : bodyColor;

  g.fillStyle(wingColor, 0.98);
  g.beginPath();
  g.moveTo(x + cos * radius * 1.15, y + sin * radius * 1.15);
  g.lineTo(x - cos * radius * 0.7 + px * radius * 0.95, y - sin * radius * 0.7 + py * radius * 0.95);
  g.lineTo(x - cos * radius * 0.45, y - sin * radius * 0.45);
  g.lineTo(x - cos * radius * 0.7 - px * radius * 0.95, y - sin * radius * 0.7 - py * radius * 0.95);
  g.closePath();
  g.fillPath();

  g.lineStyle(1.8, glowColor, 0.95);
  g.strokePath();

  // Central dome canopy
  g.fillStyle(0xfee2e2, 0.92);
  g.fillCircle(x + cos * 2, y + sin * 2, radius * 0.42);
  g.fillStyle(chilled ? 0x7dd3fc : 0xfb7185, 1);
  g.fillCircle(x + cos * 3, y + sin * 3, radius * 0.24);

  // Status aura ring if chilled or stunned
  if (stunned) {
    g.lineStyle(2, 0xa5b4fc, 0.7 + Math.sin(timeSec * 18) * 0.3);
    g.strokeCircle(x, y, radius + 4);
  } else if (chilled) {
    g.lineStyle(1.8, 0x7dd3fc, 0.85);
    g.strokeCircle(x, y, radius + 3);
  }

  // Crisp HP bar above damaged enemy
  if (hpRatio < 0.999) {
    const bw = Math.max(24, radius * 2);
    const bx = x - bw / 2;
    const by = y - radius - 9;
    g.fillStyle(0x020617, 0.9);
    g.fillRect(bx, by, bw, 4);
    g.fillStyle(hpRatio > 0.45 ? 0x34d399 : 0xf43f5e, 1);
    g.fillRect(bx, by, bw * Math.max(0, hpRatio), 4);
  }
}

/**
 * Draws a compact turret icon inside the left "TORRETAS" UI button cards.
 */
export function drawTurretCardIcon(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  type: TurretTypeId
): void {
  const def = TURRET_DEFS[type];
  g.fillStyle(0x0f172a, 0.95);
  g.fillCircle(cx, cy, 18);
  g.lineStyle(1.8, def.color, 0.95);
  g.strokeCircle(cx, cy, 18);

  if (type === 'laser') {
    g.fillStyle(0xd946ef, 1);
    g.fillCircle(cx - 2, cy, 9);
    g.lineStyle(4, 0xf0abfc, 1);
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + 13, cy - 6);
    g.strokePath();
  } else if (type === 'cannon') {
    g.fillStyle(0x0891b2, 1);
    g.fillCircle(cx - 2, cy + 1, 9);
    g.lineStyle(5, 0x38bdf8, 1);
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + 13, cy - 4);
    g.strokePath();
  } else if (type === 'electric') {
    g.lineStyle(2.2, 0x93c5fd, 1);
    g.strokeCircle(cx, cy, 10);
    g.fillStyle(0xe0f2fe, 1);
    g.fillCircle(cx, cy, 4.5);
    g.lineStyle(1.8, 0x60a5fa, 1);
    g.beginPath();
    g.moveTo(cx - 12, cy - 4);
    g.lineTo(cx, cy);
    g.lineTo(cx + 12, cy + 4);
    g.strokePath();
  } else if (type === 'missile') {
    g.fillStyle(0xf59e0b, 1);
    g.fillTriangle(cx + 11, cy - 8, cx - 8, cy + 2, cx - 2, cy + 10);
    g.fillStyle(0xfef08a, 1);
    g.fillCircle(cx - 7, cy + 6, 4);
  } else {
    // Ice crystal star
    g.lineStyle(2.4, 0x7dd3fc, 1);
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI) / 3;
      g.beginPath();
      g.moveTo(cx - Math.cos(a) * 11, cy - Math.sin(a) * 11);
      g.lineTo(cx + Math.cos(a) * 11, cy + Math.sin(a) * 11);
      g.strokePath();
    }
    g.fillStyle(0xe0f2fe, 1);
    g.fillCircle(cx, cy, 4);
  }
}
