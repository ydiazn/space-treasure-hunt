import React, { useEffect, useRef } from 'react';
import { Award, Sparkles } from 'lucide-react';
import { WC_GENERALS, type WcGeneralId } from '../game/worldConqueror/worldConquerorData';
import { CommanderPortraitSvg } from './WorldConquerorUnitArt';

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  tilt: number;
  vTilt: number;
  shape: 'ribbon' | 'star' | 'circle';
  alpha: number;
  life: number;
  maxLife: number;
}

const CONFETTI_COLORS = [
  '#fbbf24', // Gold
  '#f59e0b', // Amber
  '#fde047', // Warm champagne gold
  '#38bdf8', // Sky blue
  '#34d399', // Emerald
  '#fb7185', // Crimson
  '#f8fafc', // Crisp white
];

function drawStarShape(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const outerAngle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    const innerAngle = outerAngle + Math.PI / 5;
    const ox = Math.cos(outerAngle) * r;
    const oy = Math.sin(outerAngle) * r;
    const ix = Math.cos(innerAngle) * (r * 0.45);
    const iy = Math.sin(innerAngle) * (r * 0.45);
    if (i === 0) ctx.moveTo(ox, oy);
    else ctx.lineTo(ox, oy);
    ctx.lineTo(ix, iy);
  }
  ctx.closePath();
  ctx.fill();
}

interface ConfettiBurstCanvasProps {
  active: boolean;
  burstKey?: number;
  intensity?: 'standard' | 'epic';
}

export const ConfettiBurstCanvas: React.FC<ConfettiBurstCanvasProps> = ({
  active,
  burstKey = 0,
  intensity = 'standard',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isMobile =
      window.innerWidth <= 920 ||
      (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches);
    const dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.75);
    const resize = () => {
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles: ConfettiParticle[] = [];
    const spawnBurst = (
      originX: number,
      originY: number,
      count: number,
      angleMin: number,
      angleMax: number,
      speedMin: number,
      speedMax: number
    ) => {
      const actualCount = isMobile ? Math.max(8, Math.ceil(count * 0.45)) : count;
      for (let i = 0; i < actualCount; i++) {
        const angle = angleMin + Math.random() * (angleMax - angleMin);
        const speed = speedMin + Math.random() * (speedMax - speedMin);
        const roll = Math.random();
        const shape: ConfettiParticle['shape'] =
          roll < 0.22 ? 'star' : roll < 0.38 ? 'circle' : 'ribbon';
        particles.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: shape === 'star' ? 6 + Math.random() * 4 : 5 + Math.random() * 5,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.22,
          tilt: Math.random() * Math.PI * 2,
          vTilt: 0.08 + Math.random() * 0.14,
          shape,
          alpha: 1,
          life: 0,
          maxLife: 135 + Math.random() * 75,
        });
      }
    };

    const w = window.innerWidth;
    const h = window.innerHeight;
    const baseCount = intensity === 'epic' ? 52 : 36;

    // Dual side cannons + center crest burst
    spawnBurst(w * 0.12, h * 0.72, baseCount, -Math.PI * 0.44, -Math.PI * 0.14, 7, 15);
    spawnBurst(w * 0.88, h * 0.72, baseCount, -Math.PI * 0.86, -Math.PI * 0.56, 7, 15);
    spawnBurst(w * 0.5, h * 0.36, Math.round(baseCount * 0.9), -Math.PI, 0, 3.5, 10);

    // Optional second golden wave for 5★ elite general unlocks
    let secondWaveTimer: number | null = null;
    if (intensity === 'epic') {
      secondWaveTimer = window.setTimeout(() => {
        spawnBurst(w * 0.3, h * 0.25, 28, -Math.PI, Math.PI, 2.5, 8.5);
        spawnBurst(w * 0.7, h * 0.25, 28, -Math.PI, Math.PI, 2.5, 8.5);
      }, 420);
    }

    let rafId = 0;
    const tick = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 1;
        p.vx *= 0.985;
        p.vy = p.vy * 0.988 + 0.21; // gentle gravity
        p.x += p.vx + Math.sin(p.tilt) * 0.45;
        p.y += p.vy;
        p.rotation += p.vRot;
        p.tilt += p.vTilt;

        const fadeStart = p.maxLife * 0.65;
        if (p.life > fadeStart) {
          p.alpha = Math.max(0, 1 - (p.life - fadeStart) / (p.maxLife - fadeStart));
        }

        if (p.life >= p.maxLife || p.y > window.innerHeight + 40) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;

        if (p.shape === 'ribbon') {
          const scaleY = Math.max(0.2, Math.abs(Math.cos(p.tilt)));
          ctx.scale(1, scaleY);
          ctx.fillRect(-p.size * 0.6, -p.size * 0.35, p.size * 1.2, p.size * 0.7);
        } else if (p.shape === 'star') {
          drawStarShape(ctx, p.size * 0.75);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (particles.length > 0) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', resize);
      if (secondWaveTimer !== null) window.clearTimeout(secondWaveTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [active, burstKey, intensity]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-50 pointer-events-none w-full h-full"
    />
  );
};

interface GeneralUnlockShowcaseProps {
  generalIds: WcGeneralId[];
  onReplayConfetti?: () => void;
}

export const GeneralUnlockShowcase: React.FC<GeneralUnlockShowcaseProps> = ({
  generalIds,
  onReplayConfetti,
}) => {
  if (generalIds.length === 0) return null;

  const hasFiveStar = generalIds.some((gid) => WC_GENERALS[gid].stars === 5);

  return (
    <div className="relative overflow-hidden p-3.5 rounded-xl bg-gradient-to-b from-amber-500/20 via-amber-900/25 to-[#060f1e]/95 border border-amber-400/65 text-left space-y-2.5 shadow-lg shadow-amber-950/50">
      {/* Sweeping metallic shimmer across the celebration banner */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-amber-200/20 to-transparent wc-general-shimmer"
      />

      <div className="relative flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-amber-300">
          <Award className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            {generalIds.length > 1
              ? '¡Logro de Teatro — Nuevos Generales!'
              : hasFiveStar
              ? '¡Maestría de Teatro — General 5★!'
              : '¡Logro de Teatro — Nuevo General!'}
          </span>
        </div>
        {onReplayConfetti && (
          <button
            type="button"
            onClick={onReplayConfetti}
            className="px-2 py-0.5 rounded-md bg-amber-400/20 hover:bg-amber-400/35 border border-amber-400/50 text-amber-200 text-[10px] font-bold flex items-center gap-1 transition shrink-0"
            title="Repetir animación de confeti"
          >
            <Sparkles className="w-3 h-3" />
            <span>Celebrar</span>
          </button>
        )}
      </div>

      <div className="relative space-y-2">
        {generalIds.map((gid, idx) => {
          const g = WC_GENERALS[gid];
          const isFiveStar = g.stars === 5;
          return (
            <div
              key={gid}
              style={{ animationDelay: `${idx * 140}ms` }}
              className={`wc-general-card-reveal relative overflow-hidden flex items-center gap-3 p-2.5 rounded-xl border ${
                isFiveStar
                  ? 'bg-gradient-to-r from-amber-950/70 via-[#081529]/95 to-[#060f1e]/95 border-amber-400/75 shadow-md shadow-amber-900/40'
                  : 'bg-[#060f1e]/90 border-amber-400/40'
              }`}
            >
              {/* Animated Portrait with pulsing golden ring */}
              <div className="relative shrink-0">
                <span
                  aria-hidden="true"
                  className="wc-aura-pulse absolute inset-0 rounded-xl border-2 border-amber-400/70 pointer-events-none"
                />
                <CommanderPortraitSvg
                  generalId={gid}
                  accentHex={g.accentHex}
                  showYear
                  className="w-12 h-12 relative z-10"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-black text-amber-200 truncate">{g.name}</span>
                  <span className="text-[11px] font-black text-amber-400 shrink-0 tracking-tight">
                    {Array.from({ length: g.stars }).map((_, sIdx) => (
                      <span
                        key={sIdx}
                        style={{ animationDelay: `${220 + idx * 140 + sIdx * 85}ms` }}
                        className="wc-star-pop"
                      >
                        ★
                      </span>
                    ))}
                  </span>
                </div>
                <div className="text-[10px] font-semibold text-sky-300 truncate">{g.rank}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[9.5px]">
                  <span className="text-emerald-300 font-bold truncate">{g.passiveTag}</span>
                  <span className="text-slate-500">·</span>
                  <span className="text-amber-200/90 truncate">⚡ {g.activeName}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <p className="relative text-[10px] text-amber-100/80 text-center">
        Disponible permanentemente en tu Alto Mando para cualquier batalla.
      </p>
    </div>
  );
};
