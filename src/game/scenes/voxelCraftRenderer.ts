import Phaser from 'phaser';
import {
  TOOL_STATS,
  VC_TILE_SIZE,
  VOXEL_BLOCKS,
  VoxelBlockId,
  VoxelToolTier,
} from './voxelCraftData';

/**
 * Draws richly beveled pixel-art voxel blocks, glowing ores, ladders,
 * hanging mine lanterns, giant crystal clusters, volumetric headlamp miner,
 * and pixel-art HUD icons matching the cave-mining visual style.
 */

export function drawDetailedVoxelTile(
  g: Phaser.GameObjects.Graphics,
  id: VoxelBlockId,
  sx: number,
  sy: number,
  tileAlpha: number,
  elapsed: number,
  col: number,
  row: number,
  hasAirAbove: boolean,
  hasFlower: boolean
): void {
  const s = VC_TILE_SIZE;

  if (id === 'ladder') {
    // Wooden vertical mine ladder with side rails, highlight bevel & rungs
    g.fillStyle(0x4a250d, 1);
    g.fillRect(sx + 5, sy, 6, s);
    g.fillRect(sx + s - 11, sy, 6, s);
    g.fillStyle(0xb96f32, 1);
    g.fillRect(sx + 6, sy, 4, s);
    g.fillRect(sx + s - 10, sy, 4, s);
    g.fillStyle(0xe5a260, 0.85);
    g.fillRect(sx + 6, sy, 1.5, s);
    g.fillRect(sx + s - 10, sy, 1.5, s);

    // 3 Rungs per tile
    for (const ry of [5, 16, 27]) {
      g.fillStyle(0x4a250d, 1);
      g.fillRect(sx + 8, sy + ry + 3, s - 16, 2);
      g.fillStyle(0xd28542, 1);
      g.fillRect(sx + 8, sy + ry, s - 16, 4);
      g.fillStyle(0xf2b979, 0.85);
      g.fillRect(sx + 8, sy + ry, s - 16, 1.5);
    }
    return;
  }

  if (id === 'lantern') {
    // Mine timber support beam + diagonal brace + warm swinging golden lantern
    g.fillStyle(0x4d270f, 1);
    g.fillRect(sx + 2, sy + 2, s - 4, 8);
    g.fillStyle(0x9a5526, 1);
    g.fillRect(sx + 2, sy + 3, s - 4, 5);
    g.fillStyle(0xc87a3d, 0.85);
    g.fillRect(sx + 2, sy + 3, s - 4, 2);

    // Vertical post on left + brace
    g.fillStyle(0x6b3818, 1);
    g.fillRect(sx + 2, sy + 8, 6, s - 8);
    g.fillStyle(0x9a5526, 1);
    g.fillRect(sx + 3, sy + 8, 3, s - 8);
    g.lineStyle(3, 0x7c431b, 1);
    g.lineBetween(sx + 6, sy + 18, sx + 15, sy + 9);

    // Hanging chain + Lantern housing
    const sway = Math.sin(elapsed * 2.4 + col) * 1.4;
    const lx = sx + s * 0.62 + sway;
    const ly = sy + 16;
    g.fillStyle(0x334155, 1);
    g.fillRect(lx - 1, sy + 9, 2, 6);
    g.fillRect(lx - 6, ly - 1, 12, 3);
    g.fillRect(lx - 6, ly + 12, 12, 3);
    g.fillStyle(0xffa724, 1);
    g.fillRect(lx - 5, ly + 2, 10, 10);
    g.fillStyle(0xfff5b0, 1);
    g.fillRect(lx - 3, ly + 4, 6, 6);
    g.lineStyle(1.5, 0x1e293b, 0.9);
    g.strokeRect(lx - 5, ly + 2, 10, 10);
    return;
  }

  if (id === 'torch') {
    const fl = Math.sin(elapsed * 16 + col * 3 + row) * 1.5;
    // Wooden handle
    g.fillStyle(0x522a10, 1);
    g.fillRect(sx + 15, sy + 15, 6, 18);
    g.fillStyle(0x9a5425, 1);
    g.fillRect(sx + 16, sy + 15, 4, 17);
    // Flame
    g.fillStyle(0xf97316, 1);
    g.fillRect(sx + 13, sy + 6 + fl, 10, 10);
    g.fillStyle(0xfacc15, 1);
    g.fillRect(sx + 14, sy + 4 + fl, 8, 9);
    g.fillStyle(0xfef9c3, 1);
    g.fillRect(sx + 16, sy + 7 + fl, 4, 5);
    return;
  }

  if (id === 'crystal_cyan' || id === 'crystal_amethyst') {
    const isCyan = id === 'crystal_cyan';
    const baseCol = isCyan ? 0x0284c7 : 0x7e22ce;
    const midCol = isCyan ? 0x22d3ee : 0xc026d3;
    const hiCol = isCyan ? 0xcffafe : 0xf5d0fe;
    const glow = 0.75 + Math.sin(elapsed * 4 + col) * 0.25;

    // Ground glow pool
    g.fillStyle(midCol, 0.35 * glow);
    g.fillEllipse(sx + s / 2, sy + s - 3, s * 1.25, 12);

    // 3 Faceted Crystal Shards
    // Left shard
    g.fillStyle(baseCol, 1);
    g.fillTriangle(sx + 5, sy + s, sx + 14, sy + s, sx + 7, sy + 12);
    g.fillStyle(midCol, 1);
    g.fillTriangle(sx + 7, sy + s, sx + 13, sy + s, sx + 8, sy + 14);

    // Right shard
    g.fillStyle(baseCol, 1);
    g.fillTriangle(sx + 21, sy + s, sx + 31, sy + s, sx + 29, sy + 14);
    g.fillStyle(midCol, 1);
    g.fillTriangle(sx + 22, sy + s, sx + 29, sy + s, sx + 28, sy + 16);

    // Tall central crystal spire
    g.fillStyle(baseCol, 1);
    g.fillTriangle(sx + 11, sy + s, sx + 25, sy + s, sx + 18, sy + 2);
    g.fillStyle(midCol, 1);
    g.fillTriangle(sx + 13, sy + s, sx + 23, sy + s, sx + 18, sy + 4);
    g.fillStyle(hiCol, 0.92);
    g.fillTriangle(sx + 16, sy + s - 4, sx + 20, sy + s - 4, sx + 18, sy + 6);
    return;
  }

  // --- Solid Terrain & Stone Masonry Blocks ---
  const def = VOXEL_BLOCKS[id];
  const isStoneBased =
    id === 'stone' ||
    id === 'cobble' ||
    id === 'coal_ore' ||
    id === 'iron_ore' ||
    id === 'gold_ore' ||
    id === 'diamond_ore';

  if (isStoneBased) {
    // Rich beveled slate-blue masonry stone matching the reference image
    const baseA = def.isRareOre ? Math.max(0.82, tileAlpha) : tileAlpha;
    g.fillStyle(0x283047, baseA);
    g.fillRect(sx, sy, s, s);

    // Inner beveled stone block face
    g.fillStyle(0x475270, baseA);
    g.fillRect(sx + 2, sy + 2, s - 4, s - 4);

    // Crisp top-left stone specular highlight
    g.fillStyle(0x6d7ba3, baseA * (hasAirAbove ? 0.95 : 0.65));
    g.fillRect(sx + 2, sy + 2, s - 4, hasAirAbove ? 4 : 2.5);
    g.fillRect(sx + 2, sy + 2, 2.5, s - 5);

    // Bottom-right stone bevel shadow
    g.fillStyle(0x2b334a, baseA * 0.9);
    g.fillRect(sx + 2, sy + s - 4, s - 4, 2.5);
    g.fillRect(sx + s - 4, sy + 2, 2.5, s - 4);

    // Subtle stone masonry quadrant texture lines
    const variant = (col * 7 + row * 13) % 3;
    g.fillStyle(0x37415c, baseA * 0.72);
    if (variant === 0) {
      g.fillRect(sx + 4, sy + 17, s - 8, 2);
      g.fillRect(sx + 18, sy + 4, 2, 13);
    } else if (variant === 1) {
      g.fillRect(sx + 4, sy + 13, s - 8, 2);
      g.fillRect(sx + 12, sy + 15, 2, s - 19);
    } else {
      g.fillRect(sx + 5, sy + 21, 10, 6);
      g.fillRect(sx + 20, sy + 7, 9, 7);
    }

    // Embedded Glowing Mineral Ore Clusters (100% Amblyopic Visibility!)
    if (id === 'coal_ore') {
      const pts = [
        [9, 10],
        [21, 9],
        [15, 17],
        [10, 24],
        [23, 23],
      ];
      for (const [ox, oy] of pts) {
        g.fillStyle(0x0b0f1a, 1);
        g.fillRect(sx + ox - 2, sy + oy - 2, 6, 6);
        g.fillStyle(0x334155, 0.85);
        g.fillRect(sx + ox - 1, sy + oy - 1, 2, 2);
      }
    } else if (id === 'iron_ore' || id === 'gold_ore' || id === 'diamond_ore') {
      const pulse = 0.78 + Math.sin(elapsed * 5 + col * 1.3 + row) * 0.22;
      const halo =
        id === 'diamond_ore' ? 0x22d3ee : id === 'gold_ore' ? 0xfacc15 : 0xf97316;
      const core =
        id === 'diamond_ore' ? 0xe0ffff : id === 'gold_ore' ? 0xfef9c3 : 0xffedd5;
      const pts = [
        [10, 10],
        [22, 11],
        [16, 18],
        [9, 24],
        [23, 25],
      ];
      g.fillStyle(halo, 0.24 * pulse);
      g.fillCircle(sx + s / 2, sy + s / 2, 16);
      for (const [ox, oy] of pts) {
        g.fillStyle(halo, 1);
        g.fillRect(sx + ox - 3, sy + oy - 3, 6, 6);
        g.fillStyle(core, pulse);
        g.fillRect(sx + ox - 1, sy + oy - 1, 3, 3);
      }
    }
    return;
  }

  if (id === 'dirt' || id === 'grass') {
    // Rich rounded terracotta-brown clods matching the reference image
    g.fillStyle(0x4f2612, tileAlpha);
    g.fillRect(sx, sy, s, s);
    g.fillStyle(0x8a4826, tileAlpha);
    g.fillRect(sx + 2, sy + 2, s - 4, s - 4);
    // Clod pebbles highlight & shadow
    g.fillStyle(0xac5f34, tileAlpha * 0.9);
    g.fillRect(sx + 4, sy + 5, 11, 8);
    g.fillRect(sx + 19, sy + 14, 12, 9);
    g.fillRect(sx + 6, sy + 23, 10, 8);
    g.fillStyle(0x633118, tileAlpha * 0.85);
    g.fillRect(sx + 16, sy + 5, 14, 7);
    g.fillRect(sx + 4, sy + 15, 13, 6);
    g.fillRect(sx + 19, sy + 25, 12, 7);

    if (id === 'grass') {
      // Vibrant stepped lush green turf overhang
      g.fillStyle(0x1f8f1c, tileAlpha);
      g.fillRect(sx, sy, s, 10);
      g.fillStyle(0x3ad12a, tileAlpha);
      g.fillRect(sx, sy, s, 7);
      g.fillStyle(0x86f25c, tileAlpha);
      g.fillRect(sx + 2, sy, s - 4, 3);
      // Hanging pixel turf teeth
      g.fillStyle(0x27ad22, tileAlpha);
      g.fillRect(sx + 4, sy + 7, 6, 5);
      g.fillRect(sx + 15, sy + 7, 8, 6);
      g.fillRect(sx + 27, sy + 7, 5, 4);

      // Cute surface grass tufts & optional white daisy flower
      if (hasAirAbove) {
        g.fillStyle(0x3ad12a, tileAlpha);
        g.fillRect(sx + 5, sy - 4, 2, 4);
        g.fillRect(sx + 9, sy - 6, 2, 6);
        g.fillRect(sx + 26, sy - 5, 2, 5);

        if (hasFlower) {
          g.fillStyle(0x22c55e, 1);
          g.fillRect(sx + 17, sy - 10, 2, 10);
          g.fillStyle(0xffffff, 1);
          g.fillRect(sx + 14, sy - 14, 8, 6);
          g.fillRect(sx + 16, sy - 16, 4, 10);
          g.fillStyle(0xfacc15, 1);
          g.fillRect(sx + 16, sy - 12, 4, 4);
        }
      }
    }
    return;
  }

  // Other blocks (snow, wood, leaves, planks, brick, glass, obsidian, bedrock)
  g.fillStyle(def.primaryColor, id === 'glass' ? 0.5 : tileAlpha);
  g.fillRect(sx, sy, s, s);

  if (id === 'snow') {
    g.fillStyle(0xffffff, tileAlpha);
    g.fillRect(sx, sy, s, 10);
    g.fillStyle(0xcbd5e1, tileAlpha * 0.7);
    g.fillRect(sx + 4, sy + 16, 12, 6);
  } else if (id === 'wood') {
    g.fillStyle(def.secondaryColor, tileAlpha);
    g.fillRect(sx + 6, sy, 5, s);
    g.fillRect(sx + 22, sy, 5, s);
    g.fillStyle(def.accentColor, tileAlpha * 0.6);
    g.fillRect(sx + 13, sy, 4, s);
  } else if (id === 'leaves') {
    g.fillStyle(def.secondaryColor, tileAlpha * 0.8);
    g.fillRect(sx + 4, sy + 4, 10, 10);
    g.fillRect(sx + 20, sy + 18, 10, 10);
    g.fillStyle(def.accentColor, tileAlpha * 0.75);
    g.fillRect(sx + 18, sy + 5, 8, 8);
    g.fillRect(sx + 6, sy + 20, 8, 8);
  } else if (id === 'planks') {
    g.fillStyle(def.accentColor, tileAlpha * 0.5);
    g.fillRect(sx, sy + 1, s, 2);
    g.lineStyle(2, def.secondaryColor, tileAlpha);
    g.lineBetween(sx, sy + 12, sx + s, sy + 12);
    g.lineBetween(sx, sy + 24, sx + s, sy + 24);
  } else if (id === 'brick') {
    g.lineStyle(2, 0xe2e8f0, tileAlpha * 0.75);
    g.lineBetween(sx, sy + 18, sx + s, sy + 18);
    g.lineBetween(sx + 18, sy, sx + 18, sy + 18);
    g.lineBetween(sx + 9, sy + 18, sx + 9, sy + s);
  } else if (id === 'glass') {
    g.lineStyle(2.5, 0xe0f2fe, 0.95);
    g.strokeRect(sx + 1, sy + 1, s - 2, s - 2);
    g.lineBetween(sx + 7, sy + 15, sx + 15, sy + 7);
    g.lineBetween(sx + 18, sy + 27, sx + 27, sy + 18);
  } else if (id === 'obsidian') {
    g.fillStyle(def.secondaryColor, tileAlpha);
    g.fillRect(sx + 5, sy + 6, 10, 9);
    g.fillRect(sx + 19, sy + 20, 11, 9);
    g.fillStyle(def.accentColor, 0.75);
    g.fillRect(sx + 7, sy + 8, 4, 4);
  }

  g.lineStyle(1, 0x020617, 0.42);
  g.strokeRect(sx, sy, s, s);
}

/**
 * Draws the cute pixel-art Miner wearing a yellow hard hat with white headlamp
 * casting a volumetric golden light cone ahead, holding the current-tier pickaxe.
 */
export function drawMinerHero(
  g: Phaser.GameObjects.Graphics,
  px: number,
  py: number,
  facing: number,
  walkPhase: number,
  swingTimer: number,
  toolTier: VoxelToolTier,
  tunicColor: number,
  blink: boolean
): void {
  const legSwing = Math.sin(walkPhase) * 3.5;
  const f = facing >= 0 ? 1 : -1;

  // Volumetric golden headlamp cone shining forward!
  const lampX = px + f * 9;
  const lampY = py - 21;
  g.fillStyle(0xfef08a, 0.14);
  g.fillTriangle(
    lampX,
    lampY,
    lampX + f * 145,
    lampY - 52,
    lampX + f * 145,
    lampY + 34
  );
  g.fillStyle(0xfde047, 0.16);
  g.fillTriangle(
    lampX,
    lampY,
    lampX + f * 86,
    lampY - 26,
    lampX + f * 86,
    lampY + 18
  );

  // Dark pixel outline shadow behind body
  g.fillStyle(0x090d1a, 0.95);
  g.fillRect(px - 10, py - 26, 20, 48);

  // Boots & Blue Overalls Legs
  g.fillStyle(blink ? 0xffffff : 0x1e40af, 1);
  g.fillRect(px - 8, py + 7 + legSwing, 7, 12);
  g.fillRect(px + 1, py + 7 - legSwing, 7, 12);
  g.fillStyle(0x451a03, 1);
  g.fillRect(px - 8, py + 17 + legSwing, 7, 4);
  g.fillRect(px + 1, py + 17 - legSwing, 7, 4);

  // High-contrast Red/Amblyopic Miner Tunic
  g.fillStyle(blink ? 0xffffff : tunicColor, 1);
  g.fillRect(px - 9, py - 7, 18, 15);
  g.fillStyle(0xffffff, 0.18);
  g.fillRect(px - 9, py - 7, 18, 3);

  // Face
  g.fillStyle(blink ? 0xffffff : 0xfbbf88, 1);
  g.fillRect(px - 8, py - 18, 16, 11);
  // Brown sideburn/hair
  g.fillStyle(0x5c2e14, 1);
  g.fillRect(px - f * 8 + (f > 0 ? 0 : -4), py - 17, 4, 7);
  // Crisp Pixel Eyes
  g.fillStyle(0x0f172a, 1);
  g.fillRect(px + f * 1, py - 14, 2.5, 4);
  g.fillRect(px + f * 5, py - 14, 2.5, 4);

  // Iconic Yellow Safety Hardhat + Glowing Headlamp
  g.fillStyle(0xeab308, 1);
  g.fillRect(px - 11, py - 21, 22, 4); // brim
  g.fillStyle(0xfacc15, 1);
  g.fillRect(px - 9, py - 27, 18, 7); // dome
  g.fillStyle(0xfef08a, 1);
  g.fillRect(px - 6, py - 26, 9, 3); // top shine
  // White glowing headlamp lens
  g.fillStyle(0x1e293b, 1);
  g.fillRect(px + f * 5 - 1, py - 25, 6, 5);
  g.fillStyle(0xffffff, 1);
  g.fillRect(px + f * 6, py - 24, 4, 3);

  // Detailed Pixel Pickaxe in hand (swings smoothly when mining!)
  const swing = swingTimer > 0 ? Math.sin(swingTimer * 28) * 14 : 0;
  const handX = px + f * 8;
  const handY = py + 1;
  const tipX = handX + f * 15;
  const tipY = handY - 12 + swing;
  const bladeColor = TOOL_STATS[toolTier].color;

  // Handle
  g.lineStyle(3.5, 0x92400e, 1);
  g.lineBetween(handX - f * 2, handY + 2, tipX, tipY);
  // Curved pixel pickaxe head
  g.lineStyle(4.5, bladeColor, 1);
  g.lineBetween(tipX - f * 8, tipY - 5, tipX + f * 5, tipY + 6);
  g.fillStyle(0xffffff, 0.85);
  g.fillRect(tipX + f * 2, tipY + 2, 3, 3);
}

/**
 * Draws custom pixel-art HUD icons (Coal, Iron Ingot, Gold Bar, Diamond,
 * Hearts, Miner Avatar, Chest, Map, Gear, Pause, Pickaxe, Torch) so the HUD
 * matches the crisp arcade pixel-art aesthetic of the reference image.
 */
export function drawPixelHeart(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  fillRatio: number // 0 = empty, 0.5 = half, 1 = full
): void {
  const color = fillRatio > 0 ? 0xef4444 : 0x334155;
  const hi = fillRatio > 0 ? 0xfca5a5 : 0x475569;
  g.fillStyle(0x450a0a, 0.9);
  g.fillCircle(cx - 5, cy - 3, 6.5);
  g.fillCircle(cx + 5, cy - 3, 6.5);
  g.fillTriangle(cx - 11, cy - 1, cx + 11, cy - 1, cx, cy + 11);

  g.fillStyle(color, fillRatio >= 1 ? 1 : fillRatio > 0 ? 0.55 : 0.45);
  g.fillCircle(cx - 4.5, cy - 3, 5);
  g.fillCircle(cx + 4.5, cy - 3, 5);
  g.fillTriangle(cx - 9, cy - 1, cx + 9, cy - 1, cx, cy + 9);

  if (fillRatio > 0) {
    g.fillStyle(hi, 0.85);
    g.fillRect(cx - 6, cy - 5, 3, 3);
  }
}

export function drawOreHudIcon(
  g: Phaser.GameObjects.Graphics,
  kind: 'coal' | 'iron' | 'gold' | 'diamond',
  cx: number,
  cy: number
): void {
  if (kind === 'coal') {
    g.fillStyle(0x1e293b, 1);
    g.fillRoundedRect(cx - 9, cy - 6, 18, 13, 4);
    g.fillStyle(0x334155, 1);
    g.fillRect(cx - 6, cy - 4, 8, 5);
    g.fillStyle(0x64748b, 0.8);
    g.fillRect(cx - 5, cy - 3, 4, 2);
  } else if (kind === 'iron') {
    // Silver angled ingot bar
    g.fillStyle(0x64748b, 1);
    g.fillPoints(
      [
        { x: cx - 10, y: cy + 2 },
        { x: cx + 2, y: cy - 7 },
        { x: cx + 11, y: cy - 1 },
        { x: cx - 1, y: cy + 8 },
      ],
      true
    );
    g.fillStyle(0xe2e8f0, 1);
    g.fillPoints(
      [
        { x: cx - 9, y: cy + 1 },
        { x: cx + 2, y: cy - 6 },
        { x: cx + 9, y: cy - 2 },
        { x: cx - 2, y: cy + 5 },
      ],
      true
    );
  } else if (kind === 'gold') {
    // Golden angled ingot bar
    g.fillStyle(0xb45309, 1);
    g.fillPoints(
      [
        { x: cx - 10, y: cy + 2 },
        { x: cx + 2, y: cy - 7 },
        { x: cx + 11, y: cy - 1 },
        { x: cx - 1, y: cy + 8 },
      ],
      true
    );
    g.fillStyle(0xfacc15, 1);
    g.fillPoints(
      [
        { x: cx - 9, y: cy + 1 },
        { x: cx + 2, y: cy - 6 },
        { x: cx + 9, y: cy - 2 },
        { x: cx - 2, y: cy + 5 },
      ],
      true
    );
    g.fillStyle(0xfef9c3, 0.9);
    g.fillRect(cx - 2, cy - 4, 5, 2);
  } else {
    // Faceted Cyan Diamond
    g.fillStyle(0x0284c7, 1);
    g.fillTriangle(cx - 10, cy - 2, cx + 10, cy - 2, cx, cy + 9);
    g.fillStyle(0x22d3ee, 1);
    g.fillPoints(
      [
        { x: cx - 6, y: cy - 8 },
        { x: cx + 6, y: cy - 8 },
        { x: cx + 10, y: cy - 2 },
        { x: cx - 10, y: cy - 2 },
      ],
      true
    );
    g.fillStyle(0xe0ffff, 0.95);
    g.fillTriangle(cx - 4, cy - 7, cx + 4, cy - 7, cx, cy - 2);
  }
}

export function drawMinerAvatarPortrait(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  tunicColor: number
): void {
  // Backdrop & Cyan Avatar Frame
  g.fillStyle(0x0b1730, 1);
  g.fillRoundedRect(cx - 22, cy - 21, 44, 42, 9);
  g.lineStyle(2.4, 0x38bdf8, 1);
  g.strokeRoundedRect(cx - 22, cy - 21, 44, 42, 9);

  // Shoulders
  g.fillStyle(tunicColor, 1);
  g.fillRect(cx - 11, cy + 8, 22, 11);
  // Face
  g.fillStyle(0xfbbf88, 1);
  g.fillRect(cx - 10, cy - 4, 20, 13);
  g.fillStyle(0x5c2e14, 1);
  g.fillRect(cx - 10, cy - 4, 4, 7);
  // Eyes
  g.fillStyle(0x0f172a, 1);
  g.fillRect(cx - 2, cy, 3, 4);
  g.fillRect(cx + 5, cy, 3, 4);
  // Yellow Helmet & Headlamp
  g.fillStyle(0xeab308, 1);
  g.fillRect(cx - 13, cy - 8, 26, 4);
  g.fillStyle(0xfacc15, 1);
  g.fillRect(cx - 11, cy - 16, 22, 9);
  g.fillStyle(0x1e293b, 1);
  g.fillRect(cx + 3, cy - 14, 7, 6);
  g.fillStyle(0xffffff, 1);
  g.fillRect(cx + 5, cy - 13, 4, 4);
}
