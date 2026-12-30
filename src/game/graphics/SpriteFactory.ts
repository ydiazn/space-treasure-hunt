import Phaser from 'phaser';
import { isMobilePerfDevice } from '../config/mobilePerf';

/**
 * Procedural Sprite & Texture Generator for Cyber Retro Dichoptic Games.
 * Generates pixel art & neon textured sprites directly into Phaser's Texture Manager.
 */
export class SpriteFactory {
  private static generatedManagers = new WeakSet<Phaser.Textures.TextureManager>();

  public static generateAllTextures(scene: Phaser.Scene): void {
    const manager = scene.textures;
    if (
      this.generatedManagers.has(manager) &&
      manager.exists('road_player_car') &&
      manager.exists('road_car_purple') &&
      manager.exists('road_fuel_can') &&
      manager.exists('road_nitro_tank') &&
      manager.exists('cuban_palm_tree') &&
      manager.exists('galaga_player_v2') &&
      manager.exists('galaga_commander_v2')
    ) {
      return;
    }

    // Ensure ctx.roundRect exists on older canvas implementations
    const proto = CanvasRenderingContext2D.prototype as CanvasRenderingContext2D & {
      roundRect?: (x: number, y: number, w: number, h: number, r?: number | number[]) => void;
    };
    if (typeof proto.roundRect !== 'function') {
      proto.roundRect = function (
        x: number,
        y: number,
        w: number,
        h: number,
        r: number | number[] = 0
      ) {
        const radius = Array.isArray(r) ? (r[0] ?? 0) : r;
        const clamped = Math.max(0, Math.min(radius, Math.min(w, h) / 2));
        this.moveTo(x + clamped, y);
        this.arcTo(x + w, y, x + w, y + h, clamped);
        this.arcTo(x + w, y + h, x, y + h, clamped);
        this.arcTo(x, y + h, x, y, clamped);
        this.arcTo(x, y, x + w, y, clamped);
        this.closePath();
      };
    }

    // 1. Arkanoid Sprites
    this.createArkanoidTextures(scene);

    // 2. X-Galaga Sprites
    this.createGalagaTextures(scene);

    // 3. CyberPac Sprites
    this.createCyberPacTextures(scene);

    // 4. Road Fighter Sprites
    this.createRoadFighterTextures(scene);

    // 5. Neon Dash Sprites
    this.createNeonDashTextures(scene);

    this.generatedManagers.add(manager);
  }

  // Helper to create a canvas texture with glow (shadowBlur) support
  private static createCanvasTexture(
    scene: Phaser.Scene,
    key: string,
    width: number,
    height: number,
    renderFn: (ctx: CanvasRenderingContext2D) => void
  ): void {
    if (scene.textures.exists(key)) {
      scene.textures.remove(key);
    }

    const texture = scene.textures.createCanvas(key, width, height);
    if (!texture) return;

    const ctx = texture.getContext();
    ctx.save();
    ctx.clearRect(0, 0, width, height);
    const suppressShadow = isMobilePerfDevice();
    if (suppressShadow) {
      try {
        Object.defineProperty(ctx, 'shadowBlur', {
          get: () => 0,
          set: () => {},
          configurable: true,
        });
      } catch {
        // Fallback if host browser disallows redefining context property
      }
    }
    try {
      renderFn(ctx);
    } catch (err) {
      console.error(`SpriteFactory error generating ${key}:`, err);
    } finally {
      if (suppressShadow) {
        try {
          delete (ctx as unknown as Record<string, unknown>).shadowBlur;
        } catch {
          // ignore
        }
      }
    }
    ctx.restore();
    texture.refresh();
  }

  // --- ARKANOID TEXTURES ---
  private static createArkanoidTextures(scene: Phaser.Scene): void {
    // Normal Vaus Paddle
    this.createCanvasTexture(scene, 'vaus_paddle_normal', 100, 20, (ctx) => {
      // Glow
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#0284c7';

      // Outer metallic capsule
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(2, 2, 96, 16, 8);
      ctx.fill();

      // Neon Cyan edge
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Inner dichoptic indicators (Amber / Cyan lights)
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(16, 6, 12, 8);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(72, 6, 12, 8);

      // Center thruster core
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(44, 4, 12, 12);
    });

    // Laser Vaus Paddle
    this.createCanvasTexture(scene, 'vaus_paddle_laser', 100, 24, (ctx) => {
      ctx.shadowBlur = 12;
      ctx.shadowColor = '#ef4444';

      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      ctx.roundRect(2, 4, 96, 16, 8);
      ctx.fill();

      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Side Cannon turrets
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(4, 0, 8, 12);
      ctx.fillRect(88, 0, 8, 12);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(6, 0, 4, 4);
      ctx.fillRect(90, 0, 4, 4);
    });

    // Ball Sprite
    this.createCanvasTexture(scene, 'arkanoid_ball', 24, 24, (ctx) => {
      ctx.shadowBlur = 12;
      ctx.shadowColor = '#e0f2fe';

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(12, 12, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.arc(10, 10, 3, 0, Math.PI * 2);
      ctx.fill();
    });

    // Brick Normal (Cyan / Red / Yellow)
    ['cyan', 'red', 'gold', 'silver', 'explosive'].forEach((btype) => {
      this.createCanvasTexture(scene, `brick_${btype}`, 52, 22, (ctx) => {
        let mainColor = '#0284c7';
        let strokeColor = '#38bdf8';
        let glow = '#0284c7';

        if (btype === 'red') {
          mainColor = '#be123c';
          strokeColor = '#fb7185';
          glow = '#ef4444';
        } else if (btype === 'gold') {
          mainColor = '#b45309';
          strokeColor = '#fde047';
          glow = '#eab308';
        } else if (btype === 'silver') {
          mainColor = '#334155';
          strokeColor = '#94a3b8';
          glow = '#cbd5e1';
        } else if (btype === 'explosive') {
          mainColor = '#c2410c';
          strokeColor = '#ffedd5';
          glow = '#f97316';
        }

        ctx.shadowBlur = 8;
        ctx.shadowColor = glow;

        ctx.fillStyle = mainColor;
        ctx.beginPath();
        ctx.roundRect(2, 2, 48, 18, 4);
        ctx.fill();

        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Inner bevel / shine
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.fillRect(4, 4, 44, 4);

        if (btype === 'explosive') {
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(26, 11, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    });
  }

  // --- X-GALAGA TEXTURES (NEON GALAXY EDITION) ---
  private static createGalagaTextures(scene: Phaser.Scene): void {
    // 1. Bokeh Star Orbs (Warm Gold, Electric Cyan, Crimson Red, Pure White)
    const bokehPalette: Record<string, { inner: string; mid: string; outer: string }> = {
      gold: { inner: '#ffffff', mid: '#fde047', outer: 'rgba(245, 158, 11, 0)' },
      cyan: { inner: '#ffffff', mid: '#38bdf8', outer: 'rgba(37, 99, 235, 0)' },
      red: { inner: '#ffe4e6', mid: '#ef4444', outer: 'rgba(220, 38, 38, 0)' },
      white: { inner: '#ffffff', mid: '#e2e8f0', outer: 'rgba(255, 255, 255, 0)' },
    };

    Object.entries(bokehPalette).forEach(([key, pal]) => {
      this.createCanvasTexture(scene, `galaga_bokeh_${key}`, 32, 32, (ctx) => {
        const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 14);
        grad.addColorStop(0, pal.inner);
        grad.addColorStop(0.28, pal.mid);
        grad.addColorStop(0.65, pal.mid + '44');
        grad.addColorStop(1, pal.outer);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(16, 16, 14, 0, Math.PI * 2);
        ctx.fill();
      });
    });

    // 2. Player Red Starfighter (Sleek crimson arcade jet with golden-orange neon aura)
    this.createCanvasTexture(scene, 'galaga_player_v2', 92, 96, (ctx) => {
      const cx = 46;

      // Helper path for the sleek winged fighter silhouette
      const traceHull = () => {
        ctx.beginPath();
        ctx.moveTo(cx, 10); // Nose tip
        ctx.quadraticCurveTo(cx + 6, 16, cx + 10, 32);
        ctx.lineTo(cx + 25, 48); // Swept wing leading edge
        ctx.lineTo(cx + 27, 41); // Wingtip pod top-inner
        ctx.lineTo(cx + 35, 41); // Wingtip pod top-outer
        ctx.quadraticCurveTo(cx + 37, 43, cx + 37, 48);
        ctx.lineTo(cx + 37, 68); // Wingtip pod right side
        ctx.quadraticCurveTo(cx + 37, 73, cx + 33, 73);
        ctx.lineTo(cx + 27, 73);
        ctx.lineTo(cx + 25, 68);
        ctx.lineTo(cx + 15, 70); // Rear inner wing
        ctx.lineTo(cx + 13, 77); // Right thruster nozzle
        ctx.lineTo(cx + 5, 77);
        ctx.lineTo(cx + 4, 73);
        ctx.lineTo(cx - 4, 73);
        ctx.lineTo(cx - 5, 77);
        ctx.lineTo(cx - 13, 77); // Left thruster nozzle
        ctx.lineTo(cx - 15, 70);
        ctx.lineTo(cx - 25, 68);
        ctx.lineTo(cx - 27, 73);
        ctx.lineTo(cx - 33, 73);
        ctx.quadraticCurveTo(cx - 37, 73, cx - 37, 68);
        ctx.lineTo(cx - 37, 48);
        ctx.quadraticCurveTo(cx - 37, 43, cx - 35, 41);
        ctx.lineTo(cx - 27, 41);
        ctx.lineTo(cx - 25, 48);
        ctx.lineTo(cx - 10, 32);
        ctx.quadraticCurveTo(cx - 6, 16, cx, 10);
        ctx.closePath();
      };

      // Outer Warm Golden-Orange Aura Glow
      ctx.save();
      ctx.shadowBlur = 18;
      ctx.shadowColor = '#f59e0b';
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.9)';
      ctx.lineWidth = 4;
      traceHull();
      ctx.stroke();
      ctx.restore();

      // Inner Twin Forward Cannon Pods (flanking central nose)
      const drawForwardPod = (px: number) => {
        ctx.save();
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#fb923c';
        const podGrad = ctx.createLinearGradient(px - 4, 0, px + 4, 0);
        podGrad.addColorStop(0, '#991b1b');
        podGrad.addColorStop(0.5, '#ef4444');
        podGrad.addColorStop(1, '#7f1d1d');
        ctx.fillStyle = podGrad;
        ctx.beginPath();
        ctx.roundRect(px - 4, 24, 8, 22, 4);
        ctx.fill();
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
      };
      drawForwardPod(cx - 14);
      drawForwardPod(cx + 14);

      // Main Hull Metallic Crimson Fill
      const hullGrad = ctx.createLinearGradient(cx - 36, 12, cx + 36, 78);
      hullGrad.addColorStop(0, '#991b1b');
      hullGrad.addColorStop(0.32, '#ef4444');
      hullGrad.addColorStop(0.5, '#dc2626');
      hullGrad.addColorStop(0.7, '#b91c1c');
      hullGrad.addColorStop(1, '#7f1d1d');
      ctx.fillStyle = hullGrad;
      traceHull();
      ctx.fill();

      // Specular Center Fuselage Spine Highlight
      const spineGrad = ctx.createLinearGradient(cx, 12, cx, 72);
      spineGrad.addColorStop(0, 'rgba(254, 202, 202, 0.7)');
      spineGrad.addColorStop(0.3, 'rgba(239, 68, 68, 0.25)');
      spineGrad.addColorStop(1, 'rgba(127, 29, 29, 0.5)');
      ctx.fillStyle = spineGrad;
      ctx.beginPath();
      ctx.moveTo(cx, 12);
      ctx.lineTo(cx + 8, 36);
      ctx.lineTo(cx + 10, 72);
      ctx.lineTo(cx - 10, 72);
      ctx.lineTo(cx - 8, 36);
      ctx.closePath();
      ctx.fill();

      // Wing Panel Seam Lines
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx - 10, 34);
      ctx.lineTo(cx - 12, 69);
      ctx.moveTo(cx + 10, 34);
      ctx.lineTo(cx + 12, 69);
      ctx.stroke();

      // Wingtip Booster Pods Detail
      [-32, 27].forEach((rx) => {
        const podX = cx + rx;
        const pGrad = ctx.createLinearGradient(podX, 42, podX + 8, 72);
        pGrad.addColorStop(0, '#ef4444');
        pGrad.addColorStop(1, '#7f1d1d');
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.roundRect(podX - 4, 42, 9, 30, 3);
        ctx.fill();
        ctx.strokeStyle = '#fca5a5';
        ctx.lineWidth = 1;
        ctx.strokeRect(podX - 2, 48, 5, 16);
      });

      // 3 Horizontal Cooling Vents on Each Delta Wing
      ctx.fillStyle = '#450a0a';
      ctx.strokeStyle = '#fca5a5';
      ctx.lineWidth = 0.7;
      for (let i = 0; i < 3; i++) {
        const vy = 56 + i * 4.5;
        ctx.fillRect(cx - 22, vy, 7, 2.2);
        ctx.fillRect(cx + 15, vy, 7, 2.2);
      }

      // Dark Arched Cockpit Canopy with Crisp Rim Highlight
      ctx.fillStyle = '#3b070c';
      ctx.beginPath();
      ctx.moveTo(cx, 30);
      ctx.quadraticCurveTo(cx + 6, 33, cx + 6, 42);
      ctx.lineTo(cx + 6, 54);
      ctx.lineTo(cx - 6, 54);
      ctx.lineTo(cx - 6, 42);
      ctx.quadraticCurveTo(cx - 6, 33, cx, 30);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#fecaca';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Subtle Cockpit Glass Reflection Bar
      ctx.fillStyle = 'rgba(254, 226, 226, 0.35)';
      ctx.fillRect(cx - 2, 34, 2, 14);

      // Rear Thruster Nozzle Rings
      ctx.fillStyle = '#450a0a';
      ctx.fillRect(cx - 12, 73, 7, 4);
      ctx.fillRect(cx + 5, 73, 7, 4);

      // Crisp Bright White-Gold Outer Contour Rim
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.8;
      traceHull();
      ctx.stroke();
    });

    // 3. Commander (Top Row - Large Glowing Neon Lime-Green Inverted Triangle with Blue Eyes)
    this.createCanvasTexture(scene, 'galaga_commander_v2', 68, 62, (ctx) => {
      const traceTri = () => {
        ctx.beginPath();
        ctx.moveTo(12, 10);
        ctx.lineTo(56, 10);
        ctx.quadraticCurveTo(60, 10, 58, 15);
        ctx.lineTo(36, 52);
        ctx.quadraticCurveTo(34, 56, 32, 52);
        ctx.lineTo(10, 15);
        ctx.quadraticCurveTo(8, 10, 12, 10);
        ctx.closePath();
      };

      // Strong Lime-Green Outer Neon Bloom
      ctx.save();
      ctx.shadowBlur = 16;
      ctx.shadowColor = '#22c55e';
      ctx.fillStyle = '#16a34a';
      traceTri();
      ctx.fill();
      ctx.restore();

      // Inner Neon Green-Lime Gradient Fill
      const grad = ctx.createLinearGradient(34, 10, 34, 54);
      grad.addColorStop(0, '#86efac');
      grad.addColorStop(0.35, '#22c55e');
      grad.addColorStop(1, '#15803d');
      ctx.fillStyle = grad;
      traceTri();
      ctx.fill();

      // Crisp White-Lime Glowing Rim
      ctx.strokeStyle = '#ecfccb';
      ctx.lineWidth = 2.4;
      traceTri();
      ctx.stroke();

      // Dark Bridge Visor Bar
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(19, 17, 30, 10, 2);
      ctx.fill();

      // Twin Glowing Electric-Blue Eyes
      ctx.save();
      ctx.shadowBlur = 8;
      ctx.shadowColor = '#38bdf8';
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(22, 19, 9, 6);
      ctx.fillRect(37, 19, 9, 6);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(24, 20, 5, 3);
      ctx.fillRect(39, 20, 5, 3);
      ctx.restore();
    });

    // 4. Hornet Cruiser (Rows 2-3 - Electric Cyan Winged Stealth Ship)
    this.createCanvasTexture(scene, 'galaga_hornet_v2', 62, 46, (ctx) => {
      const cx = 31;

      const traceStealth = () => {
        ctx.beginPath();
        ctx.moveTo(cx - 22, 14);
        ctx.lineTo(cx + 22, 14);
        ctx.lineTo(cx + 19, 21);
        ctx.lineTo(cx + 7, 21);
        ctx.lineTo(cx, 35);
        ctx.lineTo(cx - 7, 21);
        ctx.lineTo(cx - 19, 21);
        ctx.closePath();
      };

      // Electric Cyan Outer Bloom
      ctx.save();
      ctx.shadowBlur = 15;
      ctx.shadowColor = '#06b6d4';
      ctx.fillStyle = '#0ea5e9';
      traceStealth();
      ctx.fill();
      ctx.restore();

      // Vibrant Ice-Cyan Body Fill
      const grad = ctx.createLinearGradient(cx, 12, cx, 35);
      grad.addColorStop(0, '#cffafe');
      grad.addColorStop(0.4, '#22d3ee');
      grad.addColorStop(1, '#0284c7');
      ctx.fillStyle = grad;
      traceStealth();
      ctx.fill();

      // Bright Specular Cyan-White Edge
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.6;
      traceStealth();
      ctx.stroke();

      // Stealth Fuselage Seam Cuts & Core Dot
      ctx.fillStyle = '#082f49';
      ctx.fillRect(cx - 10, 15, 2, 5);
      ctx.fillRect(cx + 8, 15, 2, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 3, 16, 6, 3);
    });

    // 5. Scout (Rows 4-5 - Medium Neon Lime-Green Inverted Triangle)
    this.createCanvasTexture(scene, 'galaga_scout_v2', 48, 46, (ctx) => {
      const traceScout = () => {
        ctx.beginPath();
        ctx.moveTo(10, 9);
        ctx.lineTo(38, 9);
        ctx.quadraticCurveTo(41, 9, 39, 13);
        ctx.lineTo(25.5, 37);
        ctx.quadraticCurveTo(24, 40, 22.5, 37);
        ctx.lineTo(9, 13);
        ctx.quadraticCurveTo(7, 9, 10, 9);
        ctx.closePath();
      };

      ctx.save();
      ctx.shadowBlur = 14;
      ctx.shadowColor = '#22c55e';
      ctx.fillStyle = '#22c55e';
      traceScout();
      ctx.fill();
      ctx.restore();

      const grad = ctx.createLinearGradient(24, 9, 24, 38);
      grad.addColorStop(0, '#bef264');
      grad.addColorStop(0.5, '#22c55e');
      grad.addColorStop(1, '#15803d');
      ctx.fillStyle = grad;
      traceScout();
      ctx.fill();

      ctx.strokeStyle = '#f0fdf4';
      ctx.lineWidth = 2;
      traceScout();
      ctx.stroke();

      // Inner crisp visor accent
      ctx.fillStyle = '#dcfce7';
      ctx.fillRect(18, 14, 12, 3);
    });

    // 6. Mega Dreadnought Boss (Glowing Neon Emerald/Cyan Mothership)
    this.createCanvasTexture(scene, 'galaga_boss_v2', 176, 106, (ctx) => {
      const cx = 88;
      ctx.save();
      ctx.shadowBlur = 18;
      ctx.shadowColor = '#22c55e';

      // Angular Mothership Wings
      ctx.fillStyle = '#064e3b';
      ctx.beginPath();
      ctx.moveTo(12, 18);
      ctx.lineTo(164, 18);
      ctx.lineTo(150, 62);
      ctx.lineTo(116, 62);
      ctx.lineTo(cx, 92);
      ctx.lineTo(60, 62);
      ctx.lineTo(26, 62);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();

      // Cyan Stealth Wing Cannons
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(26, 58, 16, 22);
      ctx.fillRect(134, 58, 16, 22);
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 2;
      ctx.strokeRect(26, 58, 16, 22);
      ctx.strokeRect(134, 58, 16, 22);

      // Dark Command Bridge + Blue Eyes
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(54, 24, 68, 16, 4);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(62, 28, 18, 8);
      ctx.fillRect(96, 28, 18, 8);

      // Golden-Crimson Reactor Core
      ctx.save();
      ctx.shadowBlur = 14;
      ctx.shadowColor = '#f59e0b';
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(cx, 62, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(cx, 62, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 7. Player Golden-Yellow Comet Laser Bolt
    this.createCanvasTexture(scene, 'galaga_laser_player', 22, 54, (ctx) => {
      const cx = 11;
      // Outer Amber-Gold Bloom
      ctx.save();
      ctx.shadowBlur = 14;
      ctx.shadowColor = '#facc15';

      // Tapering Comet Tail
      const tailGrad = ctx.createLinearGradient(cx, 12, cx, 50);
      tailGrad.addColorStop(0, '#fef08a');
      tailGrad.addColorStop(0.45, '#eab308');
      tailGrad.addColorStop(1, 'rgba(234, 179, 8, 0)');
      ctx.fillStyle = tailGrad;
      ctx.beginPath();
      ctx.moveTo(cx - 4, 12);
      ctx.lineTo(cx + 4, 12);
      ctx.lineTo(cx, 51);
      ctx.closePath();
      ctx.fill();

      // Bright Glowing Orb Head
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(cx, 12, 5.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, 12, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 8. Enemy Neon-Green Plasma Comet Bolt (oriented downward by default, rotated along velocity)
    this.createCanvasTexture(scene, 'galaga_laser_enemy', 22, 54, (ctx) => {
      const cx = 11;
      ctx.save();
      ctx.shadowBlur = 14;
      ctx.shadowColor = '#22c55e';

      // Tapering Tail extending upward (behind downward-moving bolt)
      const tailGrad = ctx.createLinearGradient(cx, 42, cx, 4);
      tailGrad.addColorStop(0, '#86efac');
      tailGrad.addColorStop(0.5, '#22c55e');
      tailGrad.addColorStop(1, 'rgba(34, 197, 94, 0)');
      ctx.fillStyle = tailGrad;
      ctx.beginPath();
      ctx.moveTo(cx - 4.2, 42);
      ctx.lineTo(cx + 4.2, 42);
      ctx.lineTo(cx, 3);
      ctx.closePath();
      ctx.fill();

      // Glowing Neon Green Orb Head
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(cx, 42, 5.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f0fdf4';
      ctx.beginPath();
      ctx.arc(cx, 42, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  // --- CYBER PAC TEXTURES ---
  private static createCyberPacTextures(scene: Phaser.Scene): void {
    // Cyber Pac-Man Wide Mouth
    this.createCanvasTexture(scene, 'pacman_wide', 32, 32, (ctx) => {
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#fde047';

      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(16, 16, 13, 0.25 * Math.PI, 1.75 * Math.PI);
      ctx.lineTo(16, 16);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(16, 8, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Cyber Pac-Man Closed
    this.createCanvasTexture(scene, 'pacman_closed', 32, 32, (ctx) => {
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#fde047';

      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(16, 16, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // Ghost Red (Blinky)
    this.createCanvasTexture(scene, 'ghost_red', 32, 32, (ctx) => {
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#ef4444';

      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(16, 14, 12, Math.PI, 0, false);
      ctx.lineTo(28, 28);
      // Wavy bottom
      ctx.lineTo(24, 24);
      ctx.lineTo(20, 28);
      ctx.lineTo(16, 24);
      ctx.lineTo(12, 28);
      ctx.lineTo(8, 24);
      ctx.lineTo(4, 28);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#fca5a5';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Glowing Cyan Eyes
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(11, 12, 3.5, 0, Math.PI * 2);
      ctx.arc(21, 12, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.arc(12, 12, 2, 0, Math.PI * 2);
      ctx.arc(22, 12, 2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Scared Blue Ghost
    this.createCanvasTexture(scene, 'ghost_scared', 32, 32, (ctx) => {
      ctx.shadowBlur = 12;
      ctx.shadowColor = '#3b82f6';

      ctx.fillStyle = '#1d4ed8';
      ctx.beginPath();
      ctx.arc(16, 14, 12, Math.PI, 0, false);
      ctx.lineTo(28, 28);
      ctx.lineTo(20, 25);
      ctx.lineTo(12, 28);
      ctx.lineTo(4, 25);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#93c5fd';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Scared eyes
      ctx.fillStyle = '#fde047';
      ctx.fillRect(10, 11, 3, 3);
      ctx.fillRect(19, 11, 3, 3);
    });
  }

  // --- ROAD FIGHTER TEXTURES (AAA NEON ARCADE & CUBAN IDENTITY) ---
  private static createRoadFighterTextures(scene: Phaser.Scene): void {
    // Advanced procedural drawer for photorealistic top-down vehicles
    const drawAAACar = (
      ctx: CanvasRenderingContext2D,
      w: number,
      h: number,
      options: {
        bodyColor: string;
        bodyGradientEnd: string;
        accentColor: string;
        glowColor: string;
        isClassicAlmendron?: boolean;
        isTruck?: boolean;
        isTaxi?: boolean;
        stripes?: boolean;
        roofCarbon?: boolean;
      }
    ) => {
      ctx.clearRect(0, 0, w, h);
      const {
        bodyColor,
        bodyGradientEnd,
        accentColor,
        glowColor,
        isClassicAlmendron = false,
        isTruck = false,
        isTaxi = false,
        stripes = false,
        roofCarbon = false,
      } = options;

      // 1. Dual-Layer Occlusion Shadow beneath Chassis & Tires
      ctx.shadowBlur = 18;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
      ctx.beginPath();
      ctx.ellipse(w / 2, h / 2 + 5, w / 2 - 2, h / 2 - 2, 0, 0, Math.PI * 2);
      ctx.fill();

      // 2. Outer Glowing Neon Aura Ring
      ctx.shadowBlur = 16;
      ctx.shadowColor = glowColor;
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(2, 2, w - 4, h - 4, isClassicAlmendron ? 14 : isTruck ? 8 : 10);
      ctx.stroke();

      // Reset shadow for crisp inner detail
      ctx.shadowBlur = 0;

      // 3. Wheel Assemblies (4 corners)
      const wheelW = isTruck ? 6 : 5;
      const wheelH = isTruck ? 16 : 14;
      const wheelPositions = isTruck
        ? [
            { x: 1, y: 12 }, { x: w - 1 - wheelW, y: 12 },
            { x: 1, y: h - 34 }, { x: w - 1 - wheelW, y: h - 34 },
            { x: 1, y: h - 18 }, { x: w - 1 - wheelW, y: h - 18 },
          ]
        : [
            { x: 1, y: 12 }, { x: w - 1 - wheelW, y: 12 },
            { x: 1, y: h - 24 }, { x: w - 1 - wheelW, y: h - 24 },
          ];

      wheelPositions.forEach((pos) => {
        // Rubber Tire Tread
        ctx.fillStyle = '#090d16';
        ctx.fillRect(pos.x, pos.y, wheelW, wheelH);

        // White-wall tire ring for classic Almendrones
        if (isClassicAlmendron) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(pos.x + 1, pos.y + 3, wheelW - 2, wheelH - 6);
        }

        // Silver Alloy Rim & Center Cap
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(pos.x + 1.5, pos.y + 4, wheelW - 3, wheelH - 8);

        // Brake Caliper
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(pos.x + 2, pos.y + 6, wheelW - 4, 3);
      });

      // 4. Main Vehicle Body Chassis with Metallic Gradient Fills
      const bodyGrad = ctx.createLinearGradient(0, 0, w, 0);
      bodyGrad.addColorStop(0, bodyColor);
      bodyGrad.addColorStop(0.35, accentColor);
      bodyGrad.addColorStop(0.7, bodyColor);
      bodyGrad.addColorStop(1, bodyGradientEnd);

      ctx.fillStyle = bodyGrad;
      ctx.beginPath();

      if (isTruck) {
        // Cargo Semi Truck Silhouette
        ctx.roundRect(4, 4, w - 8, h - 8, 6);
      } else if (isClassicAlmendron) {
        // 1950s Cuban Classic Body Silhouette with Curved Fenders & Tailfins
        ctx.roundRect(4, 4, w - 8, h - 8, 14);
      } else {
        // Sleek Modern Sports Coupe Silhouette
        ctx.moveTo(w / 2, 4);
        ctx.lineTo(w - 5, 14);
        ctx.lineTo(w - 4, h - 14);
        ctx.lineTo(w - 8, h - 4);
        ctx.lineTo(8, h - 4);
        ctx.lineTo(4, h - 14);
        ctx.lineTo(5, 14);
        ctx.closePath();
      }
      ctx.fill();

      // Chassis Contour Stroke & Specular Chrome Edges
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // 5. Side-View Mirrors with Turn Signal LEDs
      ctx.fillStyle = bodyColor;
      ctx.fillRect(1, 18, 4, 6);
      ctx.fillRect(w - 5, 18, 4, 6);
      ctx.fillStyle = '#f59e0b'; // Amber LED
      ctx.fillRect(0, 19, 2, 4);
      ctx.fillRect(w - 2, 19, 2, 4);

      // 6. Hood Scoops & Chrome Grille
      if (isClassicAlmendron) {
        // Massive 50s Chrome Bumper & Grille
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(6, 4, w - 12, 5);
        ctx.fillStyle = '#475569';
        for (let gx = 10; gx < w - 10; gx += 4) {
          ctx.fillRect(gx, 5, 2, 3);
        }
        // Chrome Hood Spear / Ornament
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(w / 2 - 1.5, 4, 3, 16);
      } else if (!isTruck) {
        // Subtle Chrome Hood Accent Line (No black box!)
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(w / 2 - 4, 14); ctx.lineTo(w / 2 + 4, 14);
        ctx.moveTo(w / 2, 10); ctx.lineTo(w / 2, 18);
        ctx.stroke();
      }

      // 7. Racing Stripes (if enabled)
      if (stripes) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(w / 2 - 4, 4, 3, h - 8);
        ctx.fillRect(w / 2 + 1, 4, 3, h - 8);
      }

      // 8. Cabin & Glass Windshield Assembly
      ctx.fillStyle = '#0f172a'; // Glass border contour
      ctx.beginPath();
      if (isTruck) {
        ctx.roundRect(7, 10, w - 14, 24, 4);
      } else if (isClassicAlmendron) {
        // Split 50s Windshield & Curved Rear Window
        ctx.roundRect(7, 22, w - 14, h - 42, 7);
      } else {
        ctx.roundRect(7, 22, w - 14, h - 42, 6);
      }
      ctx.fill();

      // Roof Panel (Smooth Body Paint - No black square!)
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.roundRect(10, 32, w - 20, h - 60, 4);
      ctx.fill();
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Taxi Roof Sign
      if (isTaxi) {
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(w / 2 - 12, 36, 24, 8);
        ctx.strokeStyle = '#854d0e';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(w / 2 - 12, 36, 24, 8);
        ctx.fillStyle = '#854d0e';
        ctx.font = 'bold 6px sans-serif';
        ctx.fillText('TAXI', w / 2 - 8, 42);
      }

      // Windshield Glass Sheen (Specular Skylight Reflection)
      const glassGrad = ctx.createLinearGradient(0, 22, 0, 32);
      glassGrad.addColorStop(0, 'rgba(56, 189, 248, 0.65)');
      glassGrad.addColorStop(1, 'rgba(56, 189, 248, 0.05)');
      ctx.fillStyle = glassGrad;
      ctx.fillRect(8, 23, w - 16, 10);

      // Windshield Wiper Blades
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(10, 31);
      ctx.lineTo(w / 2 - 2, 25);
      ctx.moveTo(w / 2 + 2, 31);
      ctx.lineTo(w - 10, 25);
      ctx.stroke();

      // Rear Defroster Lines on Back Window
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(10, h - 25); ctx.lineTo(w - 10, h - 25);
      ctx.moveTo(10, h - 22); ctx.lineTo(w - 10, h - 22);
      ctx.stroke();

      // 9. Rear Wing Spoiler / Diffuser / Exhaust Pipes
      if (!isClassicAlmendron && !isTruck) {
        // High-Downforce Rear Wing Spoiler
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(4, h - 10, w - 8, 5);
        ctx.fillStyle = accentColor;
        ctx.fillRect(3, h - 9, w - 6, 3);
        ctx.fillRect(3, h - 11, 4, 6);
        ctx.fillRect(w - 7, h - 11, 4, 6);

        // Chrome Dual Exhaust Tips
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(10, h - 4, 4, 3);
        ctx.fillRect(w - 14, h - 4, 4, 3);
        ctx.fillStyle = '#000000';
        ctx.fillRect(11, h - 3, 2, 2);
        ctx.fillRect(w - 13, h - 3, 2, 2);
      }

      // 10. Front Projector Headlights (Specular Hotspots)
      ctx.shadowBlur = 14;
      ctx.shadowColor = '#fde047';
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      if (isClassicAlmendron) {
        // Dual Round Twin 50s Chrome Bullet Lights
        ctx.arc(9, 7, 4.5, 0, Math.PI * 2);
        ctx.arc(w - 9, 7, 4.5, 0, Math.PI * 2);
      } else {
        // Modern Slanted LED Projector Strips
        ctx.ellipse(8, 7, 4, 6, -0.2, 0, Math.PI * 2);
        ctx.ellipse(w - 8, 7, 4, 6, 0.2, 0, Math.PI * 2);
      }
      ctx.fill();

      // White Specular Bulb Center
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(8, 6.5, 2.5, 0, Math.PI * 2);
      ctx.arc(w - 8, 6.5, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // 11. Rear LED Taillight Bar / Tail Bullets
      ctx.shadowBlur = 12;
      ctx.shadowColor = '#ef4444';
      ctx.fillStyle = '#ef4444';
      if (isClassicAlmendron) {
        // Chrome Tail Fin Bullet Lights
        ctx.beginPath();
        ctx.arc(6, h - 6, 4, 0, Math.PI * 2);
        ctx.arc(w - 6, h - 6, 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Full Width Rear LED Light Bar
        ctx.fillRect(6, h - 6, w - 12, 4);
      }
      ctx.shadowBlur = 0;
    };

    // 1. Player Yellow GT Sports Car (1:1 match to bottom yellow car in Neon Malecón Racing Proposal.png)
    this.createCanvasTexture(scene, 'road_player_car', 48, 76, (ctx) => {
      drawAAACar(ctx, 48, 76, {
        bodyColor: '#ca8a04',
        bodyGradientEnd: '#eab308',
        accentColor: '#fef08a',
        glowColor: '#ef4444',
        stripes: true,
      });
    });

    this.createCanvasTexture(scene, 'road_player_car_left', 48, 76, (ctx) => {
      drawAAACar(ctx, 48, 76, {
        bodyColor: '#b45309',
        bodyGradientEnd: '#d97706',
        accentColor: '#fde047',
        glowColor: '#ef4444',
        stripes: true,
      });
      // Side thrust indicator flare
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(4, 28, 3, 24);
    });

    this.createCanvasTexture(scene, 'road_player_car_right', 48, 76, (ctx) => {
      drawAAACar(ctx, 48, 76, {
        bodyColor: '#b45309',
        bodyGradientEnd: '#d97706',
        accentColor: '#fde047',
        glowColor: '#ef4444',
        stripes: true,
      });
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(48 - 7, 28, 3, 24);
    });

    // 2. Traffic Vehicles (Purple Almendrón, Blue Sedan, Cyan Almendrón, Orange Almendrón, Yellow Taxi, Heavy Truck)
    this.createCanvasTexture(scene, 'road_car_purple', 46, 68, (ctx) => {
      drawAAACar(ctx, 46, 68, {
        bodyColor: '#6b21a8',
        bodyGradientEnd: '#9333ea',
        accentColor: '#f0abfc',
        glowColor: '#c084fc',
        isClassicAlmendron: true,
      });
    });

    this.createCanvasTexture(scene, 'road_car_blue', 46, 68, (ctx) => {
      drawAAACar(ctx, 46, 68, {
        bodyColor: '#0369a1',
        bodyGradientEnd: '#0284c7',
        accentColor: '#bae6fd',
        glowColor: '#38bdf8',
      });
    });

    this.createCanvasTexture(scene, 'road_car_cyan', 46, 68, (ctx) => {
      drawAAACar(ctx, 46, 68, {
        bodyColor: '#0e7490',
        bodyGradientEnd: '#06b6d4',
        accentColor: '#cffaff',
        glowColor: '#22d3ee',
        isClassicAlmendron: true,
      });
    });

    this.createCanvasTexture(scene, 'road_car_orange', 46, 68, (ctx) => {
      drawAAACar(ctx, 46, 68, {
        bodyColor: '#c2410c',
        bodyGradientEnd: '#ea580c',
        accentColor: '#ffedd5',
        glowColor: '#fb923c',
        isClassicAlmendron: true,
        stripes: true,
      });
    });

    this.createCanvasTexture(scene, 'road_car_yellow', 46, 68, (ctx) => {
      drawAAACar(ctx, 46, 68, {
        bodyColor: '#a16207',
        bodyGradientEnd: '#ca8a04',
        accentColor: '#fef9c3',
        glowColor: '#facc15',
        isTaxi: true,
      });
    });

    this.createCanvasTexture(scene, 'road_truck', 52, 92, (ctx) => {
      drawAAACar(ctx, 52, 92, {
        bodyColor: '#1e1b4b',
        bodyGradientEnd: '#3730a3',
        accentColor: '#e0e7ff',
        glowColor: '#818cf8',
        isTruck: true,
      });
    });

    // 3. Fuel Canister (Hyper-Detailed 3D Jerry Can Pickup)
    this.createCanvasTexture(scene, 'road_fuel_can', 46, 54, (ctx) => {
      ctx.clearRect(0, 0, 46, 54);

      // Outer Glowing Emerald Pulse Aura
      ctx.shadowBlur = 18;
      ctx.shadowColor = '#22c55e';
      ctx.fillStyle = 'rgba(34, 197, 94, 0.35)';
      ctx.beginPath();
      ctx.ellipse(23, 27, 21, 24, 0, 0, Math.PI * 2);
      ctx.fill();

      // Drop shadow on road
      ctx.shadowBlur = 8;
      ctx.shadowColor = '#000000';
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(6, 46, 34, 6);

      // Jerry Can Body (Vivid Red-Green Metallic Body)
      const canGrad = ctx.createLinearGradient(0, 0, 46, 0);
      canGrad.addColorStop(0, '#15803d');
      canGrad.addColorStop(0.4, '#22c55e');
      canGrad.addColorStop(0.8, '#16a34a');
      canGrad.addColorStop(1, '#14532d');

      ctx.fillStyle = canGrad;
      ctx.beginPath();
      ctx.roundRect(6, 8, 34, 38, 7);
      ctx.fill();

      // Outer Metallic Bevel Line
      ctx.strokeStyle = '#bbf7d0';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Triple Top Handle Bar
      ctx.fillStyle = '#166534';
      ctx.fillRect(10, 4, 26, 6);
      ctx.strokeStyle = '#86efac';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(10, 4, 26, 6);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(14, 5, 4, 4);
      ctx.fillRect(21, 5, 4, 4);
      ctx.fillRect(28, 5, 4, 4);

      // Brass Nozzle Cap on Top Right
      ctx.fillStyle = '#eab308';
      ctx.fillRect(30, 2, 7, 5);
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1;
      ctx.strokeRect(30, 2, 7, 5);

      // Stamped X-Rib Reinforcement Bars on Canister Face
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(11, 14); ctx.lineTo(35, 40);
      ctx.moveTo(35, 14); ctx.lineTo(11, 40);
      ctx.stroke();

      ctx.strokeStyle = '#86efac';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(11, 14); ctx.lineTo(35, 40);
      ctx.moveTo(35, 14); ctx.lineTo(11, 40);
      ctx.stroke();

      // Center High-Contrast Specular Gasoline Bolt Icon
      ctx.fillStyle = '#fef08a';
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#facc15';
      ctx.beginPath();
      ctx.moveTo(25, 12);
      ctx.lineTo(15, 27);
      ctx.lineTo(23, 27);
      ctx.lineTo(18, 41);
      ctx.lineTo(31, 23);
      ctx.lineTo(23, 23);
      ctx.closePath();
      ctx.fill();

      // White Specular Highlight Core
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(25, 14);
      ctx.lineTo(18, 25);
      ctx.lineTo(23, 25);
      ctx.lineTo(20, 36);
      ctx.lineTo(28, 23);
      ctx.lineTo(23, 23);
      ctx.closePath();
      ctx.fill();

      ctx.shadowBlur = 0;
    });

    // 4. Floating Fuel Liquid Droplet Sprite (For Fuel Particles & Animations)
    this.createCanvasTexture(scene, 'road_fuel_drop', 24, 32, (ctx) => {
      ctx.clearRect(0, 0, 24, 32);
      ctx.shadowBlur = 12;
      ctx.shadowColor = '#22c55e';

      // Liquid Droplet Teardrop Shape
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.moveTo(12, 2);
      ctx.bezierCurveTo(2, 16, 2, 28, 12, 28);
      ctx.bezierCurveTo(22, 28, 22, 16, 12, 2);
      ctx.closePath();
      ctx.fill();

      // Specular Glare Highlight
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(9, 14, 3, 0, Math.PI * 2);
      ctx.fill();
    });

    // 4b. Nitrous Oxide N2O Bottle Pickup (Cylindrical Electric-Cyan Nitro Tank)
    this.createCanvasTexture(scene, 'road_nitro_tank', 46, 54, (ctx) => {
      ctx.clearRect(0, 0, 46, 54);

      // Outer Electric-Cyan Pulse Aura
      ctx.shadowBlur = 18;
      ctx.shadowColor = '#06b6d4';
      ctx.fillStyle = 'rgba(6, 182, 212, 0.35)';
      ctx.beginPath();
      ctx.ellipse(23, 28, 20, 24, 0, 0, Math.PI * 2);
      ctx.fill();

      // Drop shadow on asphalt
      ctx.shadowBlur = 8;
      ctx.shadowColor = '#000000';
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.beginPath();
      ctx.ellipse(23, 49, 14, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Chrome Valve & Nozzle Assembly on Top
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(19, 3, 8, 6);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(16, 2, 14, 3);
      // Red pressure knob on right of valve
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(30, 5, 3, 0, Math.PI * 2);
      ctx.fill();

      // Cylindrical Bottle Shoulder & Metallic Cyan Body
      const nitroGrad = ctx.createLinearGradient(10, 0, 36, 0);
      nitroGrad.addColorStop(0, '#1e3a8a');
      nitroGrad.addColorStop(0.28, '#0284c7');
      nitroGrad.addColorStop(0.55, '#22d3ee');
      nitroGrad.addColorStop(0.82, '#0284c7');
      nitroGrad.addColorStop(1, '#0f172a');

      ctx.fillStyle = nitroGrad;
      ctx.beginPath();
      ctx.moveTo(18, 9);
      ctx.lineTo(28, 9);
      ctx.quadraticCurveTo(35, 11, 35, 19);
      ctx.lineTo(35, 43);
      ctx.quadraticCurveTo(35, 48, 23, 48);
      ctx.quadraticCurveTo(11, 48, 11, 43);
      ctx.lineTo(11, 19);
      ctx.quadraticCurveTo(11, 11, 18, 9);
      ctx.closePath();
      ctx.fill();

      // Neon Rim Outline
      ctx.strokeStyle = '#a5f3fc';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Metallic Collar Band
      ctx.fillStyle = '#0c4a6e';
      ctx.fillRect(12, 16, 22, 4);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(12, 17, 22, 1.5);

      // Specular vertical reflection bar on left-center
      ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.fillRect(15, 15, 3, 28);

      // Center High-Contrast Electric Lightning Core
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#38bdf8';
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(25, 21);
      ctx.lineTo(17, 32);
      ctx.lineTo(23, 32);
      ctx.lineTo(19, 43);
      ctx.lineTo(30, 30);
      ctx.lineTo(24, 30);
      ctx.closePath();
      ctx.fill();

      // White inner spark
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(25, 23);
      ctx.lineTo(19, 31);
      ctx.lineTo(23, 31);
      ctx.lineTo(21, 39);
      ctx.lineTo(28, 31);
      ctx.lineTo(24, 31);
      ctx.closePath();
      ctx.fill();

      ctx.shadowBlur = 0;
    });

    // 4c. Floating Nitro Energy Orb (For Nitro HUD Fly-To FX)
    this.createCanvasTexture(scene, 'road_nitro_orb', 24, 24, (ctx) => {
      ctx.clearRect(0, 0, 24, 24);
      ctx.shadowBlur = 12;
      ctx.shadowColor = '#22d3ee';
      ctx.fillStyle = '#06b6d4';
      ctx.beginPath();
      ctx.arc(12, 12, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(11, 11, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    });

    // 5. Iridescent Oil Slick Hazard
    this.createCanvasTexture(scene, 'road_oil_slick', 52, 34, (ctx) => {
      ctx.clearRect(0, 0, 52, 34);
      ctx.shadowBlur = 12;
      ctx.shadowColor = '#06b6d4';

      // Deep Black Oil Pool
      ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
      ctx.beginPath();
      ctx.ellipse(26, 17, 23, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Multi-Color Iridescent Sheen Rings
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(26, 17, 16, 8, 0.2, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(26, 17, 9, 4, -0.2, 0, Math.PI * 2);
      ctx.stroke();
    });

    // 6. Cuban Colonial Facade Texture
    this.createCanvasTexture(scene, 'cuban_colonial_facade', 140, 100, (ctx) => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 140, 100);

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(6, 6, 128, 88);

      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(16, 16, 26, 36);
      ctx.fillRect(57, 16, 26, 36);
      ctx.fillRect(98, 16, 26, 36);

      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(14, 42, 30, 12);
      ctx.strokeRect(55, 42, 30, 12);
      ctx.strokeRect(96, 42, 30, 12);
    });

    // 7. Cuban Flag Sprite
    this.createCanvasTexture(scene, 'cuban_flag', 40, 24, (ctx) => {
      const stripeH = 24 / 5;
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(0, 0, 40, stripeH);
      ctx.fillRect(0, stripeH * 2, 40, stripeH);
      ctx.fillRect(0, stripeH * 4, 40, stripeH);

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, stripeH, 40, stripeH);
      ctx.fillRect(0, stripeH * 3, 40, stripeH);

      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(18, 12);
      ctx.lineTo(0, 24);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(6, 12, 3, 0, Math.PI * 2);
      ctx.fill();
    });

    // 8. Royal Palm Tree Top-Down Sprite (Palma Real Cubana)
    this.createCanvasTexture(scene, 'cuban_palm_tree', 68, 68, (ctx) => {
      ctx.clearRect(0, 0, 68, 68);

      // Soft Ground Occlusion Shadow under Palm Canopy
      ctx.shadowBlur = 12;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(34, 38, 28, 22, 0, 0, Math.PI * 2);
      ctx.fill();

      // Reset shadow for crisp frond detail
      ctx.shadowBlur = 0;

      // 8 Radiating Layered Palm Fronds with Leaf Serrations
      const frondCount = 8;
      for (let i = 0; i < frondCount; i++) {
        const angle = (i * Math.PI * 2) / frondCount;

        // Base Frond Leaf Blade (Deep Emerald Green)
        ctx.fillStyle = '#14532d';
        ctx.beginPath();
        ctx.ellipse(
          34 + Math.cos(angle) * 20,
          34 + Math.sin(angle) * 20,
          22,
          7,
          angle,
          0,
          Math.PI * 2
        );
        ctx.fill();

        // Top Frond Leaf Blade (Vivid Jungle Green)
        ctx.fillStyle = '#16a34a';
        ctx.beginPath();
        ctx.ellipse(
          34 + Math.cos(angle) * 18,
          34 + Math.sin(angle) * 18,
          18,
          5,
          angle,
          0,
          Math.PI * 2
        );
        ctx.fill();

        // Center Leaf Rib (Bright Specular Lime)
        ctx.strokeStyle = '#86efac';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(34, 34);
        ctx.lineTo(34 + Math.cos(angle) * 30, 34 + Math.sin(angle) * 30);
        ctx.stroke();

        // Feathery Leaf Pinnae Serrations along Frond Rib
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 1;
        for (let p = 6; p <= 24; p += 6) {
          const px = 34 + Math.cos(angle) * p;
          const py = 34 + Math.sin(angle) * p;
          const perpAngle = angle + Math.PI / 2;
          ctx.beginPath();
          ctx.moveTo(px - Math.cos(perpAngle) * 4, py - Math.sin(perpAngle) * 4);
          ctx.lineTo(px + Math.cos(perpAngle) * 4, py + Math.sin(perpAngle) * 4);
          ctx.stroke();
        }
      }

      // Coconut Fruit Cluster (3 Golden Coconuts at Trunk Head)
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.arc(30, 31, 4, 0, Math.PI * 2);
      ctx.arc(37, 31, 4, 0, Math.PI * 2);
      ctx.arc(34, 37, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Fibrous Ringed Palm Trunk Core
      ctx.fillStyle = '#a16207';
      ctx.beginPath();
      ctx.arc(34, 34, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Bright Palm Heart Crown Center
      ctx.fillStyle = '#bbf7d0';
      ctx.beginPath();
      ctx.arc(34, 34, 3.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // 9. Cuban Tropical Bush / Shrub Sprite
    this.createCanvasTexture(scene, 'cuban_tropical_bush', 52, 52, (ctx) => {
      ctx.clearRect(0, 0, 52, 52);

      // Shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.beginPath();
      ctx.ellipse(26, 30, 20, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Multi-lobed Bush Foliage Base
      ctx.fillStyle = '#14532d';
      ctx.beginPath();
      ctx.arc(18, 22, 14, 0, Math.PI * 2);
      ctx.arc(34, 22, 14, 0, Math.PI * 2);
      ctx.arc(26, 30, 14, 0, Math.PI * 2);
      ctx.fill();

      // Vibrant Lime Top Lobes
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(20, 20, 10, 0, Math.PI * 2);
      ctx.arc(32, 20, 10, 0, Math.PI * 2);
      ctx.arc(26, 26, 10, 0, Math.PI * 2);
      ctx.fill();

      // Hibiscus Flower Blossoms (Red & Yellow Flowers)
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(16, 16, 3, 0, Math.PI * 2);
      ctx.arc(34, 28, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(30, 14, 3, 0, Math.PI * 2);
      ctx.arc(18, 30, 3, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // --- NEON DASH TEXTURES ---
  private static createNeonDashTextures(scene: Phaser.Scene): void {
    // Neon Cube Runner
    this.createCanvasTexture(scene, 'neon_cube_runner', 36, 36, (ctx) => {
      ctx.shadowBlur = 12;
      ctx.shadowColor = '#38bdf8';

      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.roundRect(3, 3, 30, 30, 6);
      ctx.fill();

      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Cyber Matrix Eyes
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(8, 10, 6, 6);
      ctx.fillRect(22, 10, 6, 6);

      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(12, 22, 12, 3);
    });
  }
}
