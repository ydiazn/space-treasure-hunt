import React, { useEffect, useState } from 'react';
import {
  Anchor,
  CloudLightning,
  Crosshair,
  Footprints,
  Move,
  Plane,
  Shield,
  Snowflake,
  Sun,
  Swords,
  Wind,
  X,
} from 'lucide-react';
import {
  WC_WEATHER,
  WcUnitCategory,
  WcWeatherType,
} from '../game/worldConqueror/worldConquerorData';

interface WorldConquerorWeatherTutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialWeather?: WcWeatherType;
}

const WEATHER_ORDER: WcWeatherType[] = ['blizzard', 'storm', 'drought', 'clear'];

const BRANCH_META: Array<{
  id: WcUnitCategory;
  label: string;
  subLabel: string;
}> = [
  { id: 'infantry', label: 'Infantería', subLabel: 'Tropas a pie y comandos' },
  { id: 'armor', label: 'Blindados', subLabel: 'Tanques y cazacarros' },
  { id: 'artillery', label: 'Artillería', subLabel: 'Cañones y lanzacohetes' },
  { id: 'naval', label: 'Flota Naval', subLabel: 'Destructores y acorazados' },
];

function WeatherIcon({
  weather,
  className = 'w-4 h-4',
}: {
  weather: WcWeatherType;
  className?: string;
}) {
  switch (weather) {
    case 'blizzard':
      return <Snowflake className={className} />;
    case 'storm':
      return <CloudLightning className={className} />;
    case 'drought':
      return <Sun className={className} />;
    default:
      return <Wind className={className} />;
  }
}

function formatMoveBadge(delta: number): { text: string; tone: string } {
  if (delta < 0) {
    return {
      text: `${delta} MOV`,
      tone: 'bg-rose-500/20 text-rose-300 border-rose-400/45',
    };
  }
  if (delta > 0) {
    return {
      text: `+${delta} MOV`,
      tone: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/45',
    };
  }
  return {
    text: 'MOV Normal',
    tone: 'bg-slate-700/45 text-slate-300 border-slate-500/35',
  };
}

function formatAtkBadge(mult: number): { text: string; tone: string } {
  const pct = Math.round((mult - 1) * 100);
  if (pct < 0) {
    return {
      text: `${pct}% ATQ`,
      tone: 'bg-rose-500/20 text-rose-300 border-rose-400/45',
    };
  }
  if (pct > 0) {
    return {
      text: `+${pct}% ATQ`,
      tone: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/45',
    };
  }
  return {
    text: '100% ATQ',
    tone: 'bg-slate-700/45 text-slate-300 border-slate-500/35',
  };
}

export const WorldConquerorWeatherTutorialModal: React.FC<
  WorldConquerorWeatherTutorialModalProps
> = ({ isOpen, onClose, initialWeather = 'blizzard' }) => {
  const [selected, setSelected] = useState<WcWeatherType>(initialWeather);

  useEffect(() => {
    if (isOpen) {
      setSelected(initialWeather === 'clear' ? 'blizzard' : initialWeather);
    }
  }, [isOpen, initialWeather]);

  if (!isOpen) return null;

  const wDef = WC_WEATHER[selected];
  const airPct = Math.round((wDef.airStrikeMult - 1) * 100);

  const themeBorder =
    selected === 'blizzard'
      ? 'border-sky-300/50'
      : selected === 'storm'
      ? 'border-indigo-400/50'
      : selected === 'drought'
      ? 'border-amber-400/50'
      : 'border-emerald-400/45';

  // Visual target positions for animated movement comparison (0..100% of track)
  const topTrackUnitLabel =
    selected === 'storm'
      ? 'Tanque / Buque'
      : 'Infantería';
  const slowedMoveUnit =
    selected === 'blizzard'
      ? 'Infantería (-1 MOV)'
      : selected === 'storm'
      ? 'Tanques y Flotas (-1 MOV)'
      : selected === 'drought'
      ? 'Infantería (-1 MOV)'
      : 'Todas las Unidades (100%)';

  const combatFocusBadge =
    selected === 'blizzard'
      ? 'Blindados / Artillería -15% ATQ'
      : selected === 'storm'
      ? 'Artillería / Naval -20% ATQ'
      : selected === 'drought'
      ? 'Artillería +15% ATQ • Inf. -15%'
      : 'Daño Estándar 100%';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div
        className={`w-full max-w-4xl rounded-2xl bg-gradient-to-b from-[#0d1f3a] via-[#091529] to-[#050c18] border-2 ${themeBorder} shadow-2xl overflow-hidden my-auto`}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-sky-300/20 bg-[#071122]/85">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center border shadow-inner shrink-0"
              style={{
                backgroundColor: `${wDef.badgeColorHex}22`,
                borderColor: `${wDef.badgeColorHex}77`,
                color: wDef.badgeColorHex,
              }}
            >
              <WeatherIcon weather={selected} className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-sky-300 block">
                Academia Táctica • Clima Dinámico
              </span>
              <h2 className="text-lg sm:text-xl font-black text-slate-50 leading-tight">
                Efectos del Clima en Movimiento y Combate
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-slate-200 transition"
            title="Cerrar tutorial de clima"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Climate Selector Tabs */}
        <div className="px-5 pt-4 flex flex-wrap gap-2">
          {WEATHER_ORDER.map((wId) => {
            const item = WC_WEATHER[wId];
            const active = selected === wId;
            return (
              <button
                key={wId}
                type="button"
                onClick={() => setSelected(wId)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-black border transition ${
                  active
                    ? 'bg-slate-900 text-white shadow-lg scale-[1.02]'
                    : 'bg-[#071324]/80 text-slate-300 border-sky-300/20 hover:border-sky-300/50'
                }`}
                style={
                  active
                    ? {
                        borderColor: item.badgeColorHex,
                        boxShadow: `0 0 18px ${item.badgeColorHex}33`,
                      }
                    : undefined
                }
              >
                <span style={{ color: item.badgeColorHex }}>
                  <WeatherIcon weather={wId} className="w-4 h-4" />
                </span>
                <span>{item.name}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Brief climate description */}
          <div
            className="rounded-xl px-4 py-3 border flex flex-wrap items-center justify-between gap-3"
            style={{
              backgroundColor: `${wDef.badgeColorHex}14`,
              borderColor: `${wDef.badgeColorHex}44`,
            }}
          >
            <div className="flex items-start gap-2.5 max-w-2xl">
              <span style={{ color: wDef.badgeColorHex }} className="mt-0.5 shrink-0">
                <WeatherIcon weather={selected} className="w-5 h-5" />
              </span>
              <p className="text-xs sm:text-sm text-slate-100 font-medium leading-relaxed">
                {wDef.summary}
              </p>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/75 border border-sky-300/25 text-[11px] font-black shrink-0">
              <Plane className="w-3.5 h-3.5 text-amber-300" />
              <span className="text-slate-300">Aviación:</span>
              <span
                className={
                  airPct < 0
                    ? 'text-rose-300'
                    : airPct > 0
                    ? 'text-emerald-300'
                    : 'text-sky-300'
                }
              >
                {airPct === 0 ? '100%' : `${airPct > 0 ? '+' : ''}${airPct}% Daño`}
              </span>
            </div>
          </div>

          {/* TWO ANIMATED GRAPHICAL SCENES: MOVEMENT + COMBAT */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* SCENE 1: MOVEMENT ANIMATION */}
            <div className="rounded-xl bg-[#050d1a] border border-sky-300/25 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Move className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-100">
                    Impacto en Movimiento
                  </h3>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-900 border border-sky-300/25 text-sky-200">
                  {slowedMoveUnit}
                </span>
              </div>

              <div className="rounded-lg overflow-hidden border border-slate-800 bg-[#071221]">
                <svg viewBox="0 0 360 156" className="w-full h-36 block">
                  <defs>
                    <linearGradient id={`sky-mov-${selected}`} x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="0%"
                        stopColor={
                          selected === 'blizzard'
                            ? '#0f2942'
                            : selected === 'storm'
                            ? '#0b1024'
                            : selected === 'drought'
                            ? '#3b1d06'
                            : '#0b2239'
                        }
                      />
                      <stop
                        offset="100%"
                        stopColor={
                          selected === 'blizzard'
                            ? '#132f48'
                            : selected === 'storm'
                            ? '#111827'
                            : selected === 'drought'
                            ? '#291505'
                            : '#09182b'
                        }
                      />
                    </linearGradient>
                  </defs>
                  <rect width="360" height="156" fill={`url(#sky-mov-${selected})`} />

                  {/* Reference Lane (Normal Speed) */}
                  <text x="14" y="20" fill="#94a3b8" fontSize="9.5" fontWeight="700">
                    CLIMA NORMAL ({topTrackUnitLabel}: 3 hexágonos)
                  </text>
                  {[0, 1, 2, 3].map((step) => (
                    <g key={`top-hex-${step}`} transform={`translate(${44 + step * 82}, 44)`}>
                      <polygon
                        points="0,-16 14,-8 14,8 0,16 -14,8 -14,-8"
                        fill="#0f2940"
                        stroke="#38bdf8"
                        strokeOpacity="0.45"
                        strokeWidth="1.2"
                      />
                    </g>
                  ))}
                  <line
                    x1="44"
                    y1="44"
                    x2="290"
                    y2="44"
                    stroke="#34d399"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                    strokeOpacity="0.6"
                  />
                  {/* Moving unit marker along full 3-hex path */}
                  <g>
                    <circle r="11" fill="#10b981" stroke="#ecfdf5" strokeWidth="1.8" cy="44">
                      <animate
                        attributeName="cx"
                        values="44;290;290;44"
                        keyTimes="0;0.55;0.82;1"
                        dur="3.4s"
                        repeatCount="indefinite"
                      />
                    </circle>
                    <text
                      y="47"
                      textAnchor="middle"
                      fill="#022c22"
                      fontSize="9"
                      fontWeight="900"
                    >
                      3x
                      <animate
                        attributeName="x"
                        values="44;290;290;44"
                        keyTimes="0;0.55;0.82;1"
                        dur="3.4s"
                        repeatCount="indefinite"
                      />
                    </text>
                  </g>

                  {/* Divider */}
                  <line x1="12" y1="76" x2="348" y2="76" stroke="#334155" strokeWidth="1" />

                  {/* Weather Affected Lane */}
                  <text
                    x="14"
                    y="94"
                    fill={wDef.badgeColorHex}
                    fontSize="9.5"
                    fontWeight="800"
                  >
                    BAJO {wDef.shortName.toUpperCase()} (
                    {selected === 'clear' ? '3 hexágonos' : '2 hexágonos • -1 MOV'})
                  </text>
                  {[0, 1, 2, 3].map((step) => {
                    const blocked = selected !== 'clear' && step === 3;
                    return (
                      <g key={`bot-hex-${step}`} transform={`translate(${44 + step * 82}, 122)`}>
                        <polygon
                          points="0,-16 14,-8 14,8 0,16 -14,8 -14,-8"
                          fill={
                            blocked
                              ? '#1e1b24'
                              : selected === 'blizzard'
                              ? '#16354d'
                              : selected === 'storm'
                              ? '#172554'
                              : selected === 'drought'
                              ? '#451a03'
                              : '#0f2940'
                          }
                          stroke={blocked ? '#f43f5e' : wDef.badgeColorHex}
                          strokeOpacity={blocked ? '0.6' : '0.75'}
                          strokeDasharray={blocked ? '3 2' : undefined}
                          strokeWidth="1.4"
                        />
                        {blocked && (
                          <text
                            y="4"
                            textAnchor="middle"
                            fill="#fb7185"
                            fontSize="11"
                            fontWeight="900"
                          >
                            ✕
                          </text>
                        )}
                      </g>
                    );
                  })}

                  <line
                    x1="44"
                    y1="122"
                    x2={selected === 'clear' ? 290 : 208}
                    y2="122"
                    stroke={selected === 'clear' ? '#34d399' : '#fb7185'}
                    strokeWidth="2.2"
                    strokeDasharray="4 3"
                  />

                  {/* Animated Weather Unit */}
                  <g>
                    <circle
                      r="11"
                      fill={selected === 'clear' ? '#10b981' : wDef.badgeColorHex}
                      stroke="#ffffff"
                      strokeWidth="1.8"
                      cy="122"
                    >
                      <animate
                        attributeName="cx"
                        values={selected === 'clear' ? '44;290;290;44' : '44;208;208;44'}
                        keyTimes="0;0.62;0.84;1"
                        dur="3.4s"
                        repeatCount="indefinite"
                      />
                    </circle>
                    <text
                      y="125"
                      textAnchor="middle"
                      fill="#020617"
                      fontSize="9"
                      fontWeight="900"
                    >
                      {selected === 'clear' ? '3x' : '2x'}
                      <animate
                        attributeName="x"
                        values={selected === 'clear' ? '44;290;290;44' : '44;208;208;44'}
                        keyTimes="0;0.62;0.84;1"
                        dur="3.4s"
                        repeatCount="indefinite"
                      />
                    </text>
                  </g>

                  {/* Weather particle overlay inside Movement SVG */}
                  {selected === 'blizzard' &&
                    [28, 75, 130, 185, 240, 295, 335].map((sx, idx) => (
                      <circle key={`snow-m-${idx}`} cx={sx} r="2.2" fill="#e0f2fe" opacity="0.85">
                        <animate
                          attributeName="cy"
                          values="78;154"
                          dur={`${1.5 + (idx % 3) * 0.45}s`}
                          repeatCount="indefinite"
                        />
                        <animate
                          attributeName="cx"
                          values={`${sx};${sx + 16}`}
                          dur={`${1.5 + (idx % 3) * 0.45}s`}
                          repeatCount="indefinite"
                        />
                      </circle>
                    ))}
                  {selected === 'storm' &&
                    [35, 80, 125, 170, 215, 260, 305, 340].map((rx, idx) => (
                      <line
                        key={`rain-m-${idx}`}
                        x1={rx}
                        x2={rx - 6}
                        y1="82"
                        y2="96"
                        stroke="#93c5fd"
                        strokeWidth="1.5"
                        opacity="0.7"
                      >
                        <animate
                          attributeName="y1"
                          values="76;148"
                          dur={`${0.65 + (idx % 3) * 0.15}s`}
                          repeatCount="indefinite"
                        />
                        <animate
                          attributeName="y2"
                          values="90;162"
                          dur={`${0.65 + (idx % 3) * 0.15}s`}
                          repeatCount="indefinite"
                        />
                      </line>
                    ))}
                  {selected === 'drought' && (
                    <g>
                      <circle cx="332" cy="92" r="10" fill="#fbbf24" opacity="0.9">
                        <animate
                          attributeName="r"
                          values="9;12;9"
                          dur="2s"
                          repeatCount="indefinite"
                        />
                      </circle>
                      {[60, 150, 240].map((hx, idx) => (
                        <path
                          key={`heat-${idx}`}
                          d={`M ${hx} 145 Q ${hx + 8} 134 ${hx} 124 T ${hx} 102`}
                          fill="none"
                          stroke="#fbbf24"
                          strokeWidth="1.5"
                          opacity="0.55"
                        >
                          <animate
                            attributeName="opacity"
                            values="0.15;0.75;0.15"
                            dur={`${1.4 + idx * 0.3}s`}
                            repeatCount="indefinite"
                          />
                        </path>
                      ))}
                    </g>
                  )}
                </svg>
              </div>

              <p className="text-[11px] text-slate-300 leading-snug">
                {selected === 'blizzard'
                  ? 'La nieve acumulada reduce en -1 MOV el alcance de la infantería y la artillería remolcada.'
                  : selected === 'storm'
                  ? 'El barro frena los blindados (-1 MOV) y el oleaje reduce la velocidad naval (-1 MOV). La infantería avanza sin penalización.'
                  : selected === 'drought'
                  ? 'Las marchas forzadas bajo calor extremo reducen la movilidad de la infantería en -1 MOV.'
                  : 'Sin lluvia ni nieve, todas las tropas aprovechan el 100% de sus puntos de movimiento.'}
              </p>
            </div>

            {/* SCENE 2: COMBAT ANIMATION */}
            <div className="rounded-xl bg-[#050d1a] border border-sky-300/25 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Swords className="w-4 h-4 text-amber-400" />
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-100">
                    Impacto en Combate
                  </h3>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-900 border border-amber-400/35 text-amber-200">
                  {combatFocusBadge}
                </span>
              </div>

              <div className="rounded-lg overflow-hidden border border-slate-800 bg-[#071221]">
                <svg viewBox="0 0 360 156" className="w-full h-36 block">
                  <rect
                    width="360"
                    height="156"
                    fill={
                      selected === 'blizzard'
                        ? '#0d233a'
                        : selected === 'storm'
                        ? '#0b1126'
                        : selected === 'drought'
                        ? '#2b1404'
                        : '#081b2e'
                    }
                  />

                  {/* Ground horizon */}
                  <path
                    d="M 0 124 Q 90 116 180 124 T 360 124 L 360 156 L 0 156 Z"
                    fill={
                      selected === 'blizzard'
                        ? '#1e3a5f'
                        : selected === 'storm'
                        ? '#172554'
                        : selected === 'drought'
                        ? '#78350f'
                        : '#134e4a'
                    }
                    opacity="0.7"
                  />

                  {/* Attacker Silhouette (Artillery / Tank) */}
                  <g transform="translate(56, 112)">
                    <rect x="-24" y="-14" width="44" height="16" rx="5" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1.5" />
                    <rect x="-12" y="-24" width="22" height="12" rx="3" fill="#0284c7" stroke="#bae6fd" strokeWidth="1.2" />
                    <line x1="8" y1="-19" x2="36" y2="-28" stroke="#e0f2fe" strokeWidth="4" strokeLinecap="round" />
                    <text x="0" y="18" textAnchor="middle" fill="#bae6fd" fontSize="9.5" fontWeight="800">
                      {selected === 'drought'
                        ? 'ARTILLERÍA (+15%)'
                        : selected === 'storm'
                        ? 'ARTILLERÍA (-20%)'
                        : selected === 'blizzard'
                        ? 'BLINDADO (-15%)'
                        : 'ATACANTE (100%)'}
                    </text>
                  </g>

                  {/* Target / Enemy Hex */}
                  <g transform="translate(292, 112)">
                    <polygon
                      points="0,-24 22,-12 22,12 0,24 -22,12 -22,-12"
                      fill="#450a0a"
                      stroke="#fb7185"
                      strokeWidth="1.8"
                    />
                    <rect x="-12" y="-10" width="24" height="18" rx="3" fill="#e11d48" stroke="#fecdd3" strokeWidth="1.2" />
                    <text x="0" y="34" textAnchor="middle" fill="#fda4af" fontSize="9.5" fontWeight="800">
                      OBJETIVO
                    </text>
                  </g>

                  {/* Animated Ballistic Arc */}
                  <path
                    id={`arc-${selected}`}
                    d="M 92 84 Q 190 22 278 96"
                    fill="none"
                    stroke={
                      selected === 'drought'
                        ? '#34d399'
                        : selected === 'clear'
                        ? '#fbbf24'
                        : '#94a3b8'
                    }
                    strokeWidth="2"
                    strokeDasharray="5 4"
                    opacity="0.7"
                  />

                  {/* Flying Shell */}
                  <circle
                    r={selected === 'drought' ? 6 : 4.8}
                    fill={
                      selected === 'drought'
                        ? '#fde047'
                        : selected === 'blizzard'
                        ? '#7dd3fc'
                        : selected === 'storm'
                        ? '#a5b4fc'
                        : '#fb923c'
                    }
                  >
                    <animateMotion dur="1.7s" repeatCount="indefinite">
                      <mpath href={`#arc-${selected}`} />
                    </animateMotion>
                  </circle>

                  {/* Impact Flash */}
                  <circle cx="282" cy="98" r="14" fill="none" stroke={wDef.badgeColorHex} strokeWidth="2.5">
                    <animate
                      attributeName="r"
                      values="4;22"
                      begin="1.3s"
                      dur="1.7s"
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="opacity"
                      values="0.9;0"
                      begin="1.3s"
                      dur="1.7s"
                      repeatCount="indefinite"
                    />
                  </circle>

                  {/* Weather Combat Modifier Callout Pill */}
                  <g transform="translate(180, 26)">
                    <rect
                      x="-88"
                      y="-14"
                      width="176"
                      height="24"
                      rx="7"
                      fill="#020617"
                      fillOpacity="0.88"
                      stroke={wDef.badgeColorHex}
                      strokeWidth="1.3"
                    />
                    <text
                      y="2"
                      textAnchor="middle"
                      fill={
                        selected === 'drought'
                          ? '#4ade80'
                          : selected === 'clear'
                          ? '#38bdf8'
                          : '#fda4af'
                      }
                      fontSize="10"
                      fontWeight="900"
                    >
                      {selected === 'blizzard'
                        ? '❄ Ventisca: -15% ATQ Blindados'
                        : selected === 'storm'
                        ? '⛈ Tormenta: -20% ATQ Art./Naval'
                        : selected === 'drought'
                        ? '☀ Sequía: +15% ATQ Artillería'
                        : '✦ Despejado: 100% Precisión'}
                    </text>
                  </g>

                  {/* Storm lightning bolt effect */}
                  {selected === 'storm' && (
                    <polyline
                      points="210,40 198,64 212,66 196,92"
                      fill="none"
                      stroke="#fef08a"
                      strokeWidth="2.5"
                    >
                      <animate
                        attributeName="opacity"
                        values="0;0;1;0;0.8;0;0"
                        dur="2.8s"
                        repeatCount="indefinite"
                      />
                    </polyline>
                  )}
                </svg>
              </div>

              <p className="text-[11px] text-slate-300 leading-snug">
                {selected === 'blizzard'
                  ? 'El frío extremo reduce la cadencia de blindados y artillería (-15% ATQ) y limita los ataques aéreos (-25%).'
                  : selected === 'storm'
                  ? 'Los relámpagos y vientos cruzados restan -20% de ataque a artillería y barcos, y -30% a la aviación.'
                  : selected === 'drought'
                  ? 'La atmósfera despejada eleva la precisión de artillería y aviación (+15%), aunque la infantería pierde -15% ATQ por calor.'
                  : 'Los cañones, blindados, buques y escuadrones aéreos disparan con su daño base completo.'}
              </p>
            </div>
          </div>

          {/* 4-BRANCH SUMMARY CARDS */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {BRANCH_META.map((b) => {
              const movBadge = formatMoveBadge(wDef.moveDelta[b.id]);
              const atkBadge = formatAtkBadge(wDef.atkMult[b.id]);
              return (
                <div
                  key={b.id}
                  className="rounded-xl bg-[#060f1e] border border-sky-300/20 p-3 flex flex-col justify-between gap-2"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-slate-900 border border-sky-300/25 flex items-center justify-center text-sky-300 shrink-0">
                      {b.id === 'infantry' && <Footprints className="w-4 h-4" />}
                      {b.id === 'armor' && <Shield className="w-4 h-4" />}
                      {b.id === 'artillery' && <Crosshair className="w-4 h-4" />}
                      {b.id === 'naval' && <Anchor className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-slate-100 truncate">
                        {b.label}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {b.subLabel}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded border tabular-nums ${movBadge.tone}`}
                    >
                      {movBadge.text}
                    </span>
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded border tabular-nums ${atkBadge.tone}`}
                    >
                      {atkBadge.text}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer Tactical Tip & Action */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-sky-300/20">
            <div className="text-xs text-amber-200/95">
              <strong className="text-amber-400">Consejo táctico:</strong> {wDef.tacticalTip}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-gradient-to-b from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider shadow-lg transition"
            >
              Entendido
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
