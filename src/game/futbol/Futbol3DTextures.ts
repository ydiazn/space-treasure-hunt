import * as THREE from 'three';
import { Club, StadiumConfig } from './futbolData';
import {
  CIRCLE_RADIUS,
  GOAL_BOX_DEPTH,
  GOAL_BOX_Y_MAX,
  GOAL_BOX_Y_MIN,
  PENALTY_BOX_DEPTH,
  PENALTY_BOX_Y_MAX,
  PENALTY_BOX_Y_MIN,
  PENALTY_SPOT_DIST,
  PITCH_H,
  PITCH_W,
} from './futbolEngine';

/**
 * High-resolution procedural turf texture (mowed grass stripes, cross-mow sheen,
 * organic grass blade grain, worn goalmouths, and razor-sharp white chalk pitch lines).
 */
export function createPitchTexture(
  stadium: StadiumConfig,
  weather: 'soleado' | 'atardecer' | 'noche' | 'lluvia',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const width = 2048;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // World pitch (0..PITCH_W, 0..PITCH_H) sits inside a grass apron margin
  const padX = 110;
  const padY = 80;
  const fieldW = width - padX * 2;
  const fieldH = height - padY * 2;
  const wx = (x: number) => padX + (x / PITCH_W) * fieldW;
  const wy = (y: number) => padY + (y / PITCH_H) * fieldH;

  // Base outer mowed apron
  const apronColor =
    weather === 'noche'
      ? '#1b4b1a'
      : weather === 'lluvia'
      ? '#1d511c'
      : weather === 'atardecer'
      ? '#2b611e'
      : '#26681e';
  ctx.fillStyle = apronColor;
  ctx.fillRect(0, 0, width, height);

  // Subtle mowed apron border bands
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 28;
  ctx.strokeRect(padX - 32, padY - 32, fieldW + 64, fieldH + 64);

  // Alternating vertical mowed stripes
  const stripeCount = stadium.grassPattern === 'bold_stripes' ? 14 : 18;
  const stripeW = fieldW / stripeCount;

  const palette =
    weather === 'noche'
      ? ['#246223', '#2e762a']
      : weather === 'atardecer'
      ? ['#367422', '#44892a']
      : weather === 'lluvia'
      ? ['#235c24', '#2c6f2b']
      : stadium.turfTint === 'emerald'
      ? ['#236f30', '#2e883c']
      : stadium.turfTint === 'deep'
      ? ['#286824', '#337c2d']
      : ['#2f7a26', '#3d9230'];

  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = palette[i % 2];
    ctx.fillRect(padX + i * stripeW, padY, stripeW + 1, fieldH);
  }

  // Subtle horizontal cross-mow bands for rich stadium turf sheen
  const bandCount = stadium.grassPattern === 'checkerboard' ? 12 : 10;
  const bandH = fieldH / bandCount;
  for (let j = 0; j < bandCount; j += 2) {
    ctx.fillStyle =
      stadium.grassPattern === 'checkerboard'
        ? 'rgba(255, 255, 255, 0.085)'
        : 'rgba(255, 255, 255, 0.042)';
    ctx.fillRect(padX, padY + j * bandH, fieldW, bandH);
  }

  // Deterministic organic grass blade micro-texture across full surface
  for (let i = 0; i < 18000; i++) {
    const gx = (i * 97 + ((i * 13) % 41)) % width;
    const gy = (i * 59 + Math.floor(i / 29) * 19) % height;
    const bright = i % 2 === 0;
    ctx.fillStyle = bright
      ? 'rgba(220, 255, 190, 0.048)'
      : 'rgba(10, 35, 10, 0.065)';
    ctx.fillRect(gx, gy, 3, 2);
  }

  // Subtle worn turf patches at goalmouths, penalty spots & center circle
  const wearSpots: Array<[number, number, number, number]> = [
    [2.8, PITCH_H * 0.5, 80, 56],
    [PITCH_W - 2.8, PITCH_H * 0.5, 80, 56],
    [PENALTY_SPOT_DIST, PITCH_H * 0.5, 28, 22],
    [PITCH_W - PENALTY_SPOT_DIST, PITCH_H * 0.5, 28, 22],
    [PITCH_W * 0.5, PITCH_H * 0.5, 42, 34],
  ];
  wearSpots.forEach(([x, y, rx, ry]) => {
    const cx = wx(x);
    const cy = wy(y);
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    grad.addColorStop(0, 'rgba(92, 78, 36, 0.24)');
    grad.addColorStop(1, 'rgba(92, 78, 36, 0)');
    ctx.save();
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Crisp chalk pitch markings (dual pass for subtle soft chalk edge)
  const drawLines = (color: string, lineWidth: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'square';
    ctx.lineJoin = 'miter';

    // Outer pitch boundary
    ctx.strokeRect(wx(0), wy(0), fieldW, fieldH);

    // Halfway line
    ctx.beginPath();
    ctx.moveTo(wx(PITCH_W * 0.5), wy(0));
    ctx.lineTo(wx(PITCH_W * 0.5), wy(PITCH_H));
    ctx.stroke();

    // Center circle
    const radX = (CIRCLE_RADIUS / PITCH_W) * fieldW;
    const radY = (CIRCLE_RADIUS / PITCH_H) * fieldH;
    ctx.beginPath();
    ctx.ellipse(wx(PITCH_W * 0.5), wy(PITCH_H * 0.5), radX, radY, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Left & Right penalty boxes, 6-yard boxes & D-arcs
    const drawBox = (isRight: boolean) => {
      const gx = isRight ? PITCH_W : 0;
      const dir = isRight ? -1 : 1;
      const pEnd = gx + dir * PENALTY_BOX_DEPTH;
      const gEnd = gx + dir * GOAL_BOX_DEPTH;

      ctx.beginPath();
      ctx.moveTo(wx(gx), wy(PENALTY_BOX_Y_MIN));
      ctx.lineTo(wx(pEnd), wy(PENALTY_BOX_Y_MIN));
      ctx.lineTo(wx(pEnd), wy(PENALTY_BOX_Y_MAX));
      ctx.lineTo(wx(gx), wy(PENALTY_BOX_Y_MAX));
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(wx(gx), wy(GOAL_BOX_Y_MIN));
      ctx.lineTo(wx(gEnd), wy(GOAL_BOX_Y_MIN));
      ctx.lineTo(wx(gEnd), wy(GOAL_BOX_Y_MAX));
      ctx.lineTo(wx(gx), wy(GOAL_BOX_Y_MAX));
      ctx.stroke();

      const spotX = gx + dir * PENALTY_SPOT_DIST;
      const startAng = isRight ? Math.PI - 0.92 : -0.92;
      const endAng = isRight ? Math.PI + 0.92 : 0.92;
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const ang = startAng + (i / 24) * (endAng - startAng);
        const ax = wx(spotX + Math.cos(ang) * CIRCLE_RADIUS);
        const ay = wy(PITCH_H * 0.5 + Math.sin(ang) * CIRCLE_RADIUS);
        if (i === 0) ctx.moveTo(ax, ay);
        else ctx.lineTo(ax, ay);
      }
      ctx.stroke();
    };
    drawBox(false);
    drawBox(true);

    // Corner quadrants
    const cr = 1.0;
    const corners: Array<[number, number, number, number]> = [
      [0, 0, 0, Math.PI * 0.5],
      [PITCH_W, 0, Math.PI * 0.5, Math.PI],
      [PITCH_W, PITCH_H, Math.PI, Math.PI * 1.5],
      [0, PITCH_H, Math.PI * 1.5, Math.PI * 2],
    ];
    corners.forEach(([cx, cy, s, e]) => {
      ctx.beginPath();
      for (let i = 0; i <= 10; i++) {
        const ang = s + (i / 10) * (e - s);
        const ax = wx(cx + Math.cos(ang) * cr);
        const ay = wy(cy + Math.sin(ang) * cr);
        if (i === 0) ctx.moveTo(ax, ay);
        else ctx.lineTo(ax, ay);
      }
      ctx.stroke();
    });
  };

  drawLines('rgba(255, 255, 255, 0.25)', 10);
  drawLines('rgba(255, 255, 255, 0.96)', 5);

  // Center spot & penalty spots
  ctx.fillStyle = '#ffffff';
  [
    [PITCH_W * 0.5, PITCH_H * 0.5, 6.5],
    [PENALTY_SPOT_DIST, PITCH_H * 0.5, 5.5],
    [PITCH_W - PENALTY_SPOT_DIST, PITCH_H * 0.5, 5.5],
  ].forEach(([x, y, r]) => {
    ctx.beginPath();
    ctx.arc(wx(x), wy(y), r, 0, Math.PI * 2);
    ctx.fill();
  });

  // Painted technical areas along north touchline
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  [PITCH_W * 0.36, PITCH_W * 0.64].forEach((tx) => {
    ctx.strokeRect(wx(tx - 5.2), wy(-3.0), (10.4 / PITCH_W) * fieldW, (2.1 / PITCH_H) * fieldH);
  });
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(16, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural soccer ball texture with classic black/white pentagonal panels & subtle seam shading.
 */
export function createSoccerBallTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size / 2;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, size, size / 2);

  // Subtle hex stitch lines
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.32)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= size; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 32, size / 2);
    ctx.stroke();
  }

  // Classic dark pentagon patches + modern gold/sky trim accents
  const drawPentagon = (cx: number, cy: number, r: number) => {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const ang = (i * Math.PI * 2) / 5 - Math.PI / 2;
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();
  };

  for (let col = 0; col < 5; col++) {
    drawPentagon((col + 0.5) * (size / 5), size * 0.14, 24);
    drawPentagon(col * (size / 5) + 18, size * 0.36, 24);
  }
  drawPentagon(size * 0.5, 6, 20);
  drawPentagon(size * 0.5, size / 2 - 6, 20);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Semi-transparent diamond-mesh 3D goal net texture.
 */
export function createGoalNetTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.85)';
  ctx.lineWidth = 5;

  const step = 32;
  for (let i = -size; i <= size * 2; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i, size);
    ctx.lineTo(i + size, 0);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 4);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Glossy animated stadium LED perimeter ad board texture ("FÚTBOL PRO 2026" + club names).
 */
export function createLedBoardTexture(
  stadium: StadiumConfig,
  homeClub: Club,
  awayClub: Club,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 1024;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, stadium.ledPrimary || '#0b2a78');
  grad.addColorStop(0.25, stadium.ledSecondary || '#1d4ed8');
  grad.addColorStop(0.5, stadium.ledPrimary || '#0b2a78');
  grad.addColorStop(0.75, stadium.ledSecondary || '#1d4ed8');
  grad.addColorStop(1, stadium.ledPrimary || '#0b2a78');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Diagonal futuristic light streaks
  ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
  for (let x = 0; x < w; x += 256) {
    [168, 192, 214].forEach((dx, i) => {
      const sw = i === 1 ? 18 : 10;
      ctx.beginPath();
      ctx.moveTo(x + dx, h);
      ctx.lineTo(x + dx + 26, 0);
      ctx.lineTo(x + dx + 26 + sw, 0);
      ctx.lineTo(x + dx + sw, h);
      ctx.closePath();
      ctx.fill();
    });
  }

  // Glossy top LED rim
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.fillRect(0, 0, w, 6);
  ctx.fillStyle = '#020617';
  ctx.fillRect(0, h - 8, w, 8);

  // Bold stadium signage text repeated across panels
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  for (let i = 0; i < 2; i++) {
    const ox = i * 512;
    ctx.font = '900 46px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('FÚTBOL', ox + 26, h * 0.52);
    ctx.fillStyle = stadium.ledAccent || '#facc15';
    ctx.fillText('PRO', ox + 216, h * 0.52);

    ctx.font = '800 28px sans-serif';
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText(`${homeClub.shortName} vs ${awayClub.shortName}`, ox + 332, h * 0.52);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(5, 1);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural per-player torso kit texture wrapped cleanly around the 3D cylinder/box torso:
 * - Front half: Club kit pattern (stripes/sash/diamond/solid), crest shield, sponsor bar, small chest number
 * - Back half: Crisp dorsal SURNAME + bold outlined jersey number!
 */
export function createJerseyTexture(
  club: Club,
  isGk: boolean,
  playerNumber: number,
  playerName: string
): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const primary = isGk ? club.gkColor : club.primaryColor;
  const secondary = isGk ? '#047857' : club.secondaryColor;
  const isLightKit =
    !isGk &&
    (primary.toLowerCase() === '#ffffff' ||
      primary.toLowerCase() === '#f8fafc' ||
      primary.toLowerCase() === '#f1f5f9' ||
      club.id === 'rma');
  const numColor = isGk ? '#0f172a' : isLightKit ? '#0f172a' : '#facc15';
  const nameColor = isLightKit ? '#0f172a' : '#ffffff';

  // Base shirt fabric color
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, w, h);

  // Kit pattern across wrap
  if (!isGk && club.kitPattern === 'stripes') {
    ctx.fillStyle = secondary;
    const stripeW = w / 12;
    for (let i = 0; i < 12; i += 2) {
      ctx.fillRect(i * stripeW, 0, stripeW, h);
    }
  } else if (!isGk && club.kitPattern === 'sash') {
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.moveTo(w * 0.05, 0);
    ctx.lineTo(w * 0.22, 0);
    ctx.lineTo(w * 0.52, h);
    ctx.lineTo(w * 0.35, h);
    ctx.closePath();
    ctx.fill();
  } else if (!isGk && club.kitPattern === 'diamond') {
    ctx.fillStyle = secondary;
    ctx.fillRect(0, h * 0.36, w, h * 0.24);
  } else if (isGk) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.35);
    ctx.lineTo(w * 0.25, h * 0.58);
    ctx.lineTo(w * 0.5, h * 0.35);
    ctx.lineTo(w * 0.75, h * 0.58);
    ctx.lineTo(w, h * 0.35);
    ctx.lineTo(w, h * 0.52);
    ctx.lineTo(w * 0.75, h * 0.75);
    ctx.lineTo(w * 0.5, h * 0.52);
    ctx.lineTo(w * 0.25, h * 0.75);
    ctx.lineTo(0, h * 0.52);
    ctx.closePath();
    ctx.fill();
  }

  // Collar trim along top edge + hem trim along bottom
  ctx.fillStyle = isGk ? '#0f172a' : club.accentColor;
  ctx.fillRect(0, 0, w, 16);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  ctx.fillRect(0, h - 14, w, 14);

  // Subtle vertical cloth shading folds
  for (let i = 0; i < 8; i++) {
    const gx = (i + 0.5) * (w / 8);
    const fold = ctx.createLinearGradient(gx - 22, 0, gx + 22, 0);
    fold.addColorStop(0, 'rgba(0,0,0,0)');
    fold.addColorStop(0.5, i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)');
    fold.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fold;
    ctx.fillRect(gx - 22, 16, 44, h - 30);
  }

  // Cylinder UV mapping:
  // u = 0.25 (+X side or +Z front depending on rotation) -> We align Cylinder so:
  // u = 0.50 is FRONT (+Z local), u = 0.0 / 1.0 is BACK (-Z local).
  // Wait: Three.js CylinderGeometry puts u=0.5 at +Z (front) and u=0.0/1.0 at -Z (back)!
  // Let's double check: in Three.js CylinderGeometry, theta=0 is +Z, u = theta / (2*PI).
  // So u=0.0 / 1.0 is +Z (FRONT) and u=0.5 is -Z (BACK)!
  // To avoid seam splitting the front crest, we rotate the torso mesh Y by Math.PI so:
  // u = 0.50 (x = 256) is FRONT (+Z), and we put BACK at u = 0.50? No, if we rotate mesh by Math.PI/2 or use a clean Box/Lathe:
  // Even cleaner: On CylinderGeometry rotated by rotation.y = Math.PI/2:
  // u = 0.25 (x = 128) is FRONT (+Z) and u = 0.75 (x = 384) is BACK (-Z)! ZERO UV SEAM ON EITHER FRONT OR BACK!
  const frontCx = w * 0.25;
  const backCx = w * 0.75;

  // --- FRONT CHEST (x = 128) ---
  // Club Crest Shield
  ctx.fillStyle = club.accentColor;
  ctx.strokeStyle = 'rgba(2, 6, 23, 0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(frontCx + 28, 52);
  ctx.lineTo(frontCx + 58, 52);
  ctx.lineTo(frontCx + 58, 76);
  ctx.lineTo(frontCx + 43, 92);
  ctx.lineTo(frontCx + 28, 76);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sponsor wordmark bar
  ctx.fillStyle = isLightKit ? 'rgba(15, 23, 42, 0.8)' : 'rgba(255, 255, 255, 0.88)';
  ctx.font = '900 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(club.shortName, frontCx, 134);

  // Front small number
  ctx.font = '900 32px sans-serif';
  ctx.fillStyle = numColor;
  ctx.fillText(String(playerNumber), frontCx, 182);

  // --- BACK DORSAL (x = 384) ---
  // Clean solid backing plate behind stripes if striped kit so number & surname pop crisply
  if (!isGk && club.kitPattern === 'stripes') {
    ctx.fillStyle = primary;
    ctx.globalAlpha = 0.82;
    ctx.fillRect(backCx - 74, 34, 148, 178);
    ctx.globalAlpha = 1;
  }

  const surname = (playerName.trim().split(/\s+/).slice(-1)[0] || '').toUpperCase().slice(0, 10);
  if (surname) {
    ctx.font = '900 25px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = isLightKit ? 'rgba(255,255,255,0.8)' : 'rgba(2,6,23,0.9)';
    ctx.lineWidth = 4;
    ctx.strokeText(surname, backCx, 62);
    ctx.fillStyle = nameColor;
    ctx.fillText(surname, backCx, 62);
  }

  // Bold Dorsal Number
  ctx.font = '900 108px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = isLightKit ? '#ffffff' : 'rgba(2, 6, 23, 0.92)';
  ctx.lineWidth = 9;
  ctx.strokeText(String(playerNumber), backCx, 152);
  ctx.fillStyle = numColor;
  ctx.fillText(String(playerNumber), backCx, 152);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft radial contact shadow disc texture to ground every 3D player and the ball cleanly on turf.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Fluttering home club stadium banner texture.
 */
export function createClubBannerTexture(club: Club): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = club.primaryColor;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = club.secondaryColor;
  ctx.beginPath();
  ctx.moveTo(w * 0.28, 0);
  ctx.lineTo(w * 0.48, 0);
  ctx.lineTo(w * 0.36, h);
  ctx.lineTo(w * 0.16, h);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = club.accentColor;
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  ctx.font = '900 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
  ctx.lineWidth = 7;
  ctx.strokeText(club.name.toUpperCase(), w * 0.52, h * 0.52);
  ctx.fillStyle = '#facc15';
  ctx.fillText(club.name.toUpperCase(), w * 0.52, h * 0.52);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
