import React from 'react';
import { AbilityDef, HeroClassId } from '../game/guardianes/guardianesTypes';

interface HeroPortraitProps {
  heroId: HeroClassId;
  className?: string;
  frame?: 'circle' | 'square';
}

/**
 * Illustrated Kingdom Rush-style cel-shaded fantasy hero portraits
 * with bold dark ink outlines, specular highlights, and expressive faces.
 */
export const GuardianesHeroPortrait: React.FC<HeroPortraitProps> = ({
  heroId,
  className = 'w-12 h-12',
  frame = 'circle',
}) => {
  const clipId = `g-clip-${heroId}-${frame}`;
  const isSquare = frame === 'square';

  return (
    <svg
      viewBox="0 0 96 96"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {isSquare ? (
          <clipPath id={clipId}>
            <rect x="6" y="6" width="84" height="84" rx="12" />
          </clipPath>
        ) : (
          <clipPath id={clipId}>
            <circle cx="48" cy="48" r="42" />
          </clipPath>
        )}
        <linearGradient id={`bg-${heroId}`} x1="0" y1="0" x2="0" y2="1">
          {heroId === 'knight' && (
            <>
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="65%" stopColor="#1d4ed8" />
              <stop offset="100%" stopColor="#172554" />
            </>
          )}
          {heroId === 'archer' && (
            <>
              <stop offset="0%" stopColor="#86efac" />
              <stop offset="65%" stopColor="#15803d" />
              <stop offset="100%" stopColor="#052e16" />
            </>
          )}
          {heroId === 'mage' && (
            <>
              <stop offset="0%" stopColor="#c084fc" />
              <stop offset="65%" stopColor="#6b21a8" />
              <stop offset="100%" stopColor="#1e1b4b" />
            </>
          )}
          {heroId === 'paladin' && (
            <>
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="65%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#451a03" />
            </>
          )}
          {heroId === 'assassin' && (
            <>
              <stop offset="0%" stopColor="#fb7185" />
              <stop offset="65%" stopColor="#881337" />
              <stop offset="100%" stopColor="#18181b" />
            </>
          )}
          {heroId === 'druid' && (
            <>
              <stop offset="0%" stopColor="#6ee7b7" />
              <stop offset="65%" stopColor="#0f766e" />
              <stop offset="100%" stopColor="#042f2e" />
            </>
          )}
        </linearGradient>
        <linearGradient id={`steel-${heroId}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="45%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
        <linearGradient id={`gold-${heroId}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
      </defs>

      {/* Outer Beveled Metallic Frame */}
      {isSquare ? (
        <>
          <rect x="2" y="2" width="92" height="92" rx="15" fill="#1b120a" />
          <rect
            x="4"
            y="4"
            width="88"
            height="88"
            rx="13"
            fill={`url(#steel-${heroId})`}
            stroke="#1b120a"
            strokeWidth="2.5"
          />
          <rect x="7" y="7" width="82" height="82" rx="10" fill={`url(#bg-${heroId})`} />
        </>
      ) : (
        <>
          <circle cx="48" cy="48" r="46" fill="#1b120a" />
          <circle
            cx="48"
            cy="48"
            r="44"
            fill={`url(#gold-${heroId})`}
            stroke="#1b120a"
            strokeWidth="2.2"
          />
          <circle cx="48" cy="48" r="40" fill={`url(#bg-${heroId})`} />
        </>
      )}

      <g clipPath={`url(#${clipId})`}>
        {/* Subtle sunlit radial burst */}
        <circle cx="48" cy="36" r="34" fill="#ffffff" opacity="0.14" />

        {heroId === 'knight' && (
          <>
            {/* Flowing Royal Blue Mantle & Cape */}
            <path
              d="M6 94 C8 64 26 56 48 56 C70 56 88 64 90 94 Z"
              fill="#1d4ed8"
              stroke="#1b120a"
              strokeWidth="3.5"
            />
            <path d="M12 92 C14 70 28 63 40 62 L32 92 Z" fill="#3b82f6" opacity="0.65" />
            {/* Gold-Trimmed Steel Pauldrons & Chestplate */}
            <ellipse
              cx="23"
              cy="77"
              rx="16"
              ry="13"
              fill={`url(#steel-${heroId})`}
              stroke="#f59e0b"
              strokeWidth="3"
            />
            <ellipse
              cx="73"
              cy="77"
              rx="16"
              ry="13"
              fill={`url(#steel-${heroId})`}
              stroke="#f59e0b"
              strokeWidth="3"
            />
            <path
              d="M27 72 L69 72 L73 95 L23 95 Z"
              fill="#1e3a8a"
              stroke="#1b120a"
              strokeWidth="3"
            />
            <path
              d="M36 74 L60 74 L58 95 L38 95 Z"
              fill="#f59e0b"
              stroke="#1b120a"
              strokeWidth="2.5"
            />
            {/* Expressive Face */}
            <path
              d="M29 44 C29 31 67 31 67 44 L65 65 C65 73 31 73 31 65 Z"
              fill="#f6bd8e"
              stroke="#1b120a"
              strokeWidth="3"
            />
            {/* Thick Brown Hero Beard & Mustache */}
            <path
              d="M27 54 C27 72 37 80 48 80 C59 80 69 72 69 54 C63 59 56 60 48 60 C40 60 33 59 27 54 Z"
              fill="#6b3410"
              stroke="#1b120a"
              strokeWidth="3"
            />
            <path
              d="M33 61 C38 56 44 56 48 59 C52 56 58 56 63 61 C59 66 52 65 48 63 C44 65 37 66 33 61 Z"
              fill="#854216"
              stroke="#1b120a"
              strokeWidth="2.4"
            />
            {/* Determined Mouth */}
            <path d="M42 66 Q48 64 54 66" stroke="#1b120a" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            <rect x="43" y="65" width="10" height="3.2" rx="1.2" fill="#ffffff" />
            {/* Eyes & Fierce Brows */}
            <circle cx="39" cy="49" r="3.4" fill="#1b120a" />
            <circle cx="57" cy="49" r="3.4" fill="#1b120a" />
            <circle cx="38" cy="48" r="1.2" fill="#ffffff" />
            <circle cx="56" cy="48" r="1.2" fill="#ffffff" />
            <path d="M32 43 L44 46" stroke="#451a03" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M64 43 L52 46" stroke="#451a03" strokeWidth="3.2" strokeLinecap="round" />
            {/* Iconic Steel Knight Helmet with Royal Gold Crown Trim */}
            <path
              d="M24 44 C24 19 36 12 48 12 C60 12 72 19 72 44 L66 47 C61 36 55 34 48 34 C41 34 35 36 30 47 Z"
              fill={`url(#steel-${heroId})`}
              stroke="#1b120a"
              strokeWidth="3.2"
            />
            {/* Golden Crown Peaks & Brow Trim */}
            <path
              d="M25 41 L32 25 L41 34 L48 19 L55 34 L64 25 L71 41 Q48 33 25 41 Z"
              fill={`url(#gold-${heroId})`}
              stroke="#1b120a"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <circle cx="48" cy="30" r="3.2" fill="#38bdf8" stroke="#1b120a" strokeWidth="1.5" />
            <path d="M32 20 Q39 14 46 15" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" opacity="0.8" />
          </>
        )}

        {heroId === 'archer' && (
          <>
            {/* Quiver & Feathered Arrows Behind Shoulder */}
            <path d="M62 24 L76 14 L80 18 L66 30 Z" fill="#fef3c7" stroke="#1b120a" strokeWidth="2.4" />
            <path d="M68 31 L82 22 L85 26 L71 36 Z" fill="#f87171" stroke="#1b120a" strokeWidth="2.4" />
            {/* Emerald Ranger Cloak */}
            <path
              d="M10 95 C14 66 28 57 48 57 C68 57 82 66 86 95 Z"
              fill="#15803d"
              stroke="#1b120a"
              strokeWidth="3.4"
            />
            <path d="M36 62 L60 62 L54 95 L42 95 Z" fill="#78350f" stroke="#1b120a" strokeWidth="2.6" />
            <circle cx="48" cy="67" r="5" fill="#fbbf24" stroke="#1b120a" strokeWidth="2.2" />
            {/* Face & Golden Hair */}
            <path
              d="M31 44 C31 32 65 32 65 44 L63 62 C63 70 33 70 33 62 Z"
              fill="#fde0b8"
              stroke="#1b120a"
              strokeWidth="3"
            />
            {/* Ranger Hood */}
            <path
              d="M20 55 C20 22 33 11 48 11 C63 11 76 22 76 55 C69 44 63 32 48 31 C33 32 27 44 20 55 Z"
              fill="#16a34a"
              stroke="#1b120a"
              strokeWidth="3.2"
            />
            <path d="M30 22 Q48 13 65 23" fill="none" stroke="#86efac" strokeWidth="3" strokeLinecap="round" opacity="0.65" />
            {/* Hair bangs */}
            <path d="M32 37 Q41 31 50 38 Q57 32 64 38" fill="#eab308" stroke="#1b120a" strokeWidth="2.2" />
            {/* Sharp Emerald Eyes & Confident Smirk */}
            <circle cx="40" cy="49" r="3.2" fill="#1b120a" />
            <circle cx="56" cy="49" r="3.2" fill="#1b120a" />
            <circle cx="39" cy="48" r="1.2" fill="#ffffff" />
            <circle cx="55" cy="48" r="1.2" fill="#ffffff" />
            <path d="M34 43 L44 45" stroke="#713f12" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M62 43 L52 45" stroke="#713f12" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M43 59 Q49 62 55 58" stroke="#7c2d12" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          </>
        )}

        {heroId === 'mage' && (
          <>
            {/* Royal Arcane Robe & High Collar */}
            <path
              d="M10 95 C14 66 28 58 48 58 C68 58 82 66 86 95 Z"
              fill="#581c87"
              stroke="#1b120a"
              strokeWidth="3.4"
            />
            <path d="M24 62 L36 74 L48 64 L60 74 L72 62 L66 95 L30 95 Z" fill="#7e22ce" stroke="#1b120a" strokeWidth="2.4" />
            <circle cx="48" cy="76" r="7" fill="#38bdf8" stroke="#fbbf24" strokeWidth="2.6" />
            {/* Wizard Face & Long Silver Beard */}
            <ellipse cx="48" cy="50" rx="16" ry="15" fill="#fbd1a2" stroke="#1b120a" strokeWidth="2.8" />
            <path
              d="M32 54 C31 73 41 84 48 87 C55 84 65 73 64 54 C57 59 39 59 32 54 Z"
              fill="#e2e8f0"
              stroke="#1b120a"
              strokeWidth="2.8"
            />
            {/* Glowing Arcane Eyes */}
            <ellipse cx="41" cy="49" rx="3.4" ry="2.6" fill="#38bdf8" stroke="#1b120a" strokeWidth="1.6" />
            <ellipse cx="55" cy="49" rx="3.4" ry="2.6" fill="#38bdf8" stroke="#1b120a" strokeWidth="1.6" />
            <path d="M35 44 L45 45" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
            <path d="M61 44 L51 45" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
            {/* Pointed Wizard Hat with Golden Band & Star */}
            <ellipse cx="48" cy="36" rx="31" ry="8" fill="#4c1d95" stroke="#1b120a" strokeWidth="3" />
            <path
              d="M24 35 L46 7 L68 35 Z"
              fill="#6d28d9"
              stroke="#1b120a"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <path d="M29 33 Q48 28 65 33" stroke="#fbbf24" strokeWidth="4" fill="none" />
            <circle cx="47" cy="22" r="3.5" fill="#fde047" />
          </>
        )}

        {heroId === 'paladin' && (
          <>
            {/* Radiant White & Gold Mantle */}
            <path
              d="M8 95 C12 65 26 56 48 56 C70 56 84 65 88 95 Z"
              fill="#f8fafc"
              stroke="#1b120a"
              strokeWidth="3.4"
            />
            <ellipse cx="22" cy="76" rx="15" ry="12" fill={`url(#gold-${heroId})`} stroke="#1b120a" strokeWidth="3" />
            <ellipse cx="74" cy="76" rx="15" ry="12" fill={`url(#gold-${heroId})`} stroke="#1b120a" strokeWidth="3" />
            <path d="M44 68 L52 68 L52 88 L44 88 Z" fill="#f59e0b" stroke="#1b120a" strokeWidth="2" />
            <path d="M37 74 L59 74 L59 81 L37 81 Z" fill="#f59e0b" stroke="#1b120a" strokeWidth="2" />
            {/* Face & Golden Beard */}
            <path
              d="M31 44 C31 32 65 32 65 44 L63 63 C63 72 33 72 33 63 Z"
              fill="#f7c89c"
              stroke="#1b120a"
              strokeWidth="3"
            />
            <path
              d="M31 55 C32 70 40 76 48 76 C56 76 64 70 65 55 C59 60 37 60 31 55 Z"
              fill="#d97706"
              stroke="#1b120a"
              strokeWidth="2.8"
            />
            {/* Noble Eyes */}
            <circle cx="40" cy="49" r="3.2" fill="#1b120a" />
            <circle cx="56" cy="49" r="3.2" fill="#1b120a" />
            <circle cx="39" cy="48" r="1.2" fill="#ffffff" />
            <circle cx="55" cy="48" r="1.2" fill="#ffffff" />
            <path d="M33 43 L44 45" stroke="#92400e" strokeWidth="3" strokeLinecap="round" />
            <path d="M63 43 L52 45" stroke="#92400e" strokeWidth="3" strokeLinecap="round" />
            {/* Winged Golden Paladin Crown-Helm */}
            <path d="M22 36 L11 19 L27 26 Z" fill="#fef08a" stroke="#1b120a" strokeWidth="2.6" />
            <path d="M74 36 L85 19 L69 26 Z" fill="#fef08a" stroke="#1b120a" strokeWidth="2.6" />
            <path
              d="M25 43 C25 20 35 13 48 13 C61 13 71 20 71 43 L65 45 C60 35 36 35 31 45 Z"
              fill={`url(#gold-${heroId})`}
              stroke="#1b120a"
              strokeWidth="3.2"
            />
            <circle cx="48" cy="26" r="4.5" fill="#fef9c3" stroke="#1b120a" strokeWidth="2" />
          </>
        )}

        {heroId === 'assassin' && (
          <>
            {/* Crossed Daggers Behind */}
            <path d="M18 18 L34 40 L28 44 L14 22 Z" fill="#e2e8f0" stroke="#1b120a" strokeWidth="2.4" />
            <path d="M78 18 L62 40 L68 44 L82 22 Z" fill="#e2e8f0" stroke="#1b120a" strokeWidth="2.4" />
            {/* Shadow Armor & Crimson Scarf */}
            <path
              d="M10 95 C14 65 28 56 48 56 C68 56 82 65 86 95 Z"
              fill="#1e293b"
              stroke="#1b120a"
              strokeWidth="3.4"
            />
            {/* Hood */}
            <path
              d="M21 57 C21 21 34 11 48 11 C62 11 75 21 75 57 Z"
              fill="#0f172a"
              stroke="#1b120a"
              strokeWidth="3.2"
            />
            {/* Shadowed Face Slit */}
            <rect x="31" y="38" width="34" height="17" rx="6" fill="#f3c6a0" stroke="#1b120a" strokeWidth="2.6" />
            {/* Piercing Crimson Eyes */}
            <path d="M35 45 L44 47 L40 50 Z" fill="#fb7185" stroke="#1b120a" strokeWidth="1.4" />
            <path d="M61 45 L52 47 L56 50 Z" fill="#fb7185" stroke="#1b120a" strokeWidth="1.4" />
            {/* Crimson Face Mask & Flowing Scarf */}
            <path
              d="M25 54 Q48 50 71 54 L76 74 Q48 82 20 74 Z"
              fill="#be123c"
              stroke="#1b120a"
              strokeWidth="3"
            />
            <path d="M30 62 Q48 67 66 62" stroke="#fda4af" strokeWidth="2.4" fill="none" opacity="0.65" />
          </>
        )}

        {heroId === 'druid' && (
          <>
            {/* Forest Bark & Leaf Mantle */}
            <path
              d="M10 95 C14 65 28 57 48 57 C68 57 82 65 86 95 Z"
              fill="#065f46"
              stroke="#1b120a"
              strokeWidth="3.4"
            />
            <path d="M22 66 Q35 79 48 70 Q61 79 74 66 L70 94 L26 94 Z" fill="#10b981" stroke="#1b120a" strokeWidth="2.6" />
            {/* Stag Antlers */}
            <path
              d="M32 32 C22 25 18 14 24 8 M24 21 L14 19"
              stroke="#78350f"
              strokeWidth="5"
              fill="none"
              strokeLinecap="round"
            />
            <path
              d="M64 32 C74 25 78 14 72 8 M72 21 L82 19"
              stroke="#78350f"
              strokeWidth="5"
              fill="none"
              strokeLinecap="round"
            />
            {/* Face & Leafy Beard */}
            <ellipse cx="48" cy="50" rx="17" ry="17" fill="#f5c69d" stroke="#1b120a" strokeWidth="3" />
            <path
              d="M31 54 C31 73 40 82 48 84 C56 82 65 73 65 54 C58 60 38 60 31 54 Z"
              fill="#7c2d12"
              stroke="#1b120a"
              strokeWidth="2.8"
            />
            {/* Glowing Emerald Nature Eyes */}
            <circle cx="41" cy="48" r="3.4" fill="#34d399" stroke="#1b120a" strokeWidth="1.8" />
            <circle cx="55" cy="48" r="3.4" fill="#34d399" stroke="#1b120a" strokeWidth="1.8" />
            {/* Vine & Leaf Crown */}
            <path
              d="M27 38 Q48 25 69 38 Q48 33 27 38 Z"
              fill="#22c55e"
              stroke="#1b120a"
              strokeWidth="2.6"
            />
            <circle cx="48" cy="32" r="4.5" fill="#fde047" stroke="#1b120a" strokeWidth="2" />
          </>
        )}
      </g>

      {/* Glossy Top Bevel Shine */}
      {isSquare ? (
        <path
          d="M11 11 H85"
          stroke="#ffffff"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.45"
        />
      ) : (
        <path
          d="M20 26 A36 36 0 0 1 76 26"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.35"
        />
      )}
    </svg>
  );
};

/**
 * Full-bleed glossy elemental spell icons matching the Kingdom Rush-style
 * bottom-left ability deck in the reference image.
 */
export const GuardianesAbilityIcon: React.FC<{
  icon: AbilityDef['icon'];
  className?: string;
}> = ({ icon, className = 'w-full h-full' }) => {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`ab-fire-${icon}`} cx="40%" cy="60%" r="70%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="45%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#7c1d0a" />
        </radialGradient>
        <radialGradient id={`ab-ice-${icon}`} cx="50%" cy="55%" r="70%">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="45%" stopColor="#0ea5e9" />
          <stop offset="100%" stopColor="#1e3a8a" />
        </radialGradient>
        <radialGradient id={`ab-bolt-${icon}`} cx="50%" cy="50%" r="70%">
          <stop offset="0%" stopColor="#f0f9ff" />
          <stop offset="45%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#172554" />
        </radialGradient>
        <radialGradient id={`ab-nature-${icon}`} cx="50%" cy="50%" r="70%">
          <stop offset="0%" stopColor="#bef264" />
          <stop offset="50%" stopColor="#16a34a" />
          <stop offset="100%" stopColor="#064e3b" />
        </radialGradient>
        <radialGradient id={`ab-shadow-${icon}`} cx="50%" cy="50%" r="70%">
          <stop offset="0%" stopColor="#fda4af" />
          <stop offset="45%" stopColor="#be123c" />
          <stop offset="100%" stopColor="#1f1024" />
        </radialGradient>
        <radialGradient id={`ab-holy-${icon}`} cx="50%" cy="50%" r="70%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="45%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#78350f" />
        </radialGradient>
      </defs>

      {/* FIRE / SLASH / WHIRLWIND / METEOR / HAMMER */}
      {(icon === 'whirlwind' || icon === 'fireball' || icon === 'meteor' || icon === 'hammer') && (
        <>
          <rect width="64" height="64" fill={`url(#ab-fire-${icon})`} />
          <path d="M6 56 L58 8 L46 34 L60 28 L20 58 Z" fill="#fde047" opacity="0.85" />
          <path
            d="M12 52 C18 32 34 18 54 12 C42 28 32 42 18 54 Z"
            fill="#ffffff"
            stroke="#9a3412"
            strokeWidth="2"
          />
          {icon === 'meteor' && (
            <circle cx="38" cy="26" r="13" fill="#dc2626" stroke="#fef08a" strokeWidth="3" />
          )}
          {icon === 'fireball' && (
            <circle cx="34" cy="32" r="14" fill="#fb923c" stroke="#fef9c3" strokeWidth="3" />
          )}
          {icon === 'hammer' && (
            <g stroke="#1b120a" strokeWidth="2.4">
              <rect x="29" y="24" width="7" height="28" rx="2" fill="#92400e" />
              <rect x="16" y="12" width="32" height="16" rx="4" fill="#fde047" />
            </g>
          )}
          {icon === 'whirlwind' && (
            <path
              d="M14 44 C10 24 28 12 46 18 C54 22 52 36 42 42"
              fill="none"
              stroke="#ffffff"
              strokeWidth="5"
              strokeLinecap="round"
            />
          )}
        </>
      )}

      {/* ICE / SHIELD / FROST / PIERCE */}
      {(icon === 'frost' || icon === 'shield' || icon === 'pierce') && (
        <>
          <rect width="64" height="64" fill={`url(#ab-ice-${icon})`} />
          {icon === 'frost' && (
            <g stroke="#1e3a8a" strokeWidth="2.2" strokeLinejoin="round">
              <polygon points="32,8 42,46 22,46" fill="#bae6fd" />
              <polygon points="18,22 28,52 10,52" fill="#7dd3fc" />
              <polygon points="46,20 56,52 38,52" fill="#e0f2fe" />
              <ellipse cx="32" cy="52" rx="22" ry="6" fill="#ffffff" opacity="0.7" stroke="none" />
            </g>
          )}
          {icon === 'shield' && (
            <g stroke="#1b120a" strokeWidth="2.6">
              <path
                d="M32 9 L52 17 V34 C52 46 43 54 32 58 C21 54 12 46 12 34 V17 Z"
                fill="#38bdf8"
              />
              <path d="M32 14 L46 20 V33 C46 42 40 48 32 52 Z" fill="#e0f2fe" opacity="0.6" stroke="none" />
              <path d="M32 20 V45 M22 31 H42" stroke="#fef08a" strokeWidth="4" strokeLinecap="round" />
            </g>
          )}
          {icon === 'pierce' && (
            <g>
              <line x1="8" y1="54" x2="54" y2="10" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" />
              <polygon points="56,8 40,12 52,24" fill="#fef08a" stroke="#1e3a8a" strokeWidth="2" />
              <circle cx="32" cy="32" r="16" fill="none" stroke="#bae6fd" strokeWidth="2.5" strokeDasharray="5 4" />
            </g>
          )}
        </>
      )}

      {/* LIGHTNING / BASTION / DIVINE / BLINK */}
      {(icon === 'bastion' || icon === 'divine' || icon === 'blink') && (
        <>
          <rect
            width="64"
            height="64"
            fill={icon === 'blink' ? `url(#ab-shadow-${icon})` : `url(#ab-bolt-${icon})`}
          />
          <polygon
            points="38,6 16,35 31,35 23,58 49,27 34,27"
            fill="#ffffff"
            stroke={icon === 'blink' ? '#881337' : '#38bdf8'}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="18" r="3" fill="#fef08a" />
          <circle cx="48" cy="46" r="3" fill="#fef08a" />
        </>
      )}

      {/* EMERALD HEAL / ARROWS / WOLVES / ROOTS / GOLEM / TRAP */}
      {(icon === 'heal' ||
        icon === 'arrows' ||
        icon === 'wolves' ||
        icon === 'roots' ||
        icon === 'golem' ||
        icon === 'trap') && (
        <>
          <rect width="64" height="64" fill={`url(#ab-nature-${icon})`} />
          {icon === 'heal' && (
            <g>
              <ellipse cx="32" cy="48" rx="20" ry="7" fill="#bef264" opacity="0.65" />
              <path
                d="M25 12 H39 V25 H52 V39 H39 V52 H25 V39 H12 V25 H25 Z"
                fill="#ffffff"
                stroke="#14532d"
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
            </g>
          )}
          {icon === 'arrows' && (
            <g stroke="#1b120a" strokeWidth="2">
              <line x1="12" y1="48" x2="36" y2="14" stroke="#fef08a" strokeWidth="4" strokeLinecap="round" />
              <line x1="24" y1="54" x2="48" y2="20" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
              <line x1="36" y1="56" x2="56" y2="28" stroke="#fef08a" strokeWidth="4" strokeLinecap="round" />
              <polygon points="38,11 28,16 37,22" fill="#ffffff" />
              <polygon points="50,17 40,22 49,28" fill="#fef08a" />
            </g>
          )}
          {icon === 'wolves' && (
            <g stroke="#064e3b" strokeWidth="2.4" strokeLinejoin="round">
              <path d="M16 46 L18 18 L28 28 L36 28 L46 18 L48 46 L32 54 Z" fill="#a7f3d0" />
              <circle cx="26" cy="36" r="3" fill="#fef08a" />
              <circle cx="38" cy="36" r="3" fill="#fef08a" />
              <polygon points="29,43 35,43 32,48" fill="#064e3b" />
            </g>
          )}
          {icon === 'roots' && (
            <g fill="none" strokeLinecap="round">
              <path d="M12 54 C14 32 24 22 32 10" stroke="#78350f" strokeWidth="6" />
              <path d="M52 54 C50 32 40 22 32 10" stroke="#78350f" strokeWidth="6" />
              <path d="M16 46 C26 36 38 36 48 46" stroke="#bef264" strokeWidth="4" />
              <circle cx="20" cy="28" r="5" fill="#4ade80" stroke="#14532d" strokeWidth="2" />
              <circle cx="44" cy="28" r="5" fill="#4ade80" stroke="#14532d" strokeWidth="2" />
            </g>
          )}
          {icon === 'golem' && (
            <g stroke="#1b120a" strokeWidth="2.4">
              <rect x="16" y="18" width="32" height="34" rx="8" fill="#78350f" />
              <path d="M14 22 Q32 8 50 22 Z" fill="#4ade80" />
              <circle cx="26" cy="32" r="3.5" fill="#fef08a" />
              <circle cx="38" cy="32" r="3.5" fill="#fef08a" />
            </g>
          )}
          {icon === 'trap' && (
            <g stroke="#1b120a" strokeWidth="2.4">
              <circle cx="32" cy="34" r="19" fill="#94a3b8" />
              <circle cx="32" cy="34" r="10" fill="#ef4444" />
              <path d="M16 26 L24 34 L16 42 M48 26 L40 34 L48 42" stroke="#f8fafc" strokeWidth="3" fill="none" />
            </g>
          )}
        </>
      )}

      {/* SHADOW DAGGERS / FRENZY */}
      {(icon === 'daggers' || icon === 'frenzy') && (
        <>
          <rect width="64" height="64" fill={`url(#ab-shadow-${icon})`} />
          <g stroke="#1b120a" strokeWidth="2.4" strokeLinejoin="round">
            <polygon points="12,50 48,12 52,18 20,54" fill="#f8fafc" />
            <polygon points="52,50 16,12 12,18 44,54" fill="#fecdd3" />
            <circle cx="32" cy="32" r="7" fill="#fef08a" />
          </g>
        </>
      )}

      {/* Glossy Top Specular Sheen */}
      <path d="M4 4 H60 V22 Q32 30 4 22 Z" fill="#ffffff" opacity="0.16" />
    </svg>
  );
};

/**
 * Miniature hand-inked unit icons for the bottom-right recruitment cards,
 * styled like the bottom-right illustrated card dock in the reference image.
 */
export const GuardianesUnitIcon: React.FC<{
  unitType: 'footman' | 'royal_archer' | 'templar';
  className?: string;
}> = ({ unitType, className = 'w-11 h-11' }) => {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`u-bg-${unitType}`} x1="0" y1="0" x2="0" y2="1">
          {unitType === 'footman' && (
            <>
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </>
          )}
          {unitType === 'royal_archer' && (
            <>
              <stop offset="0%" stopColor="#4ade80" />
              <stop offset="100%" stopColor="#14532d" />
            </>
          )}
          {unitType === 'templar' && (
            <>
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#92400e" />
            </>
          )}
        </linearGradient>
      </defs>

      <rect x="2" y="2" width="60" height="60" rx="10" fill={`url(#u-bg-${unitType})`} />
      {/* Carved Stone Pedestal Base */}
      <path
        d="M12 56 L17 44 H47 L52 56 Z"
        fill="#cbd5e1"
        stroke="#1b120a"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <rect x="27" y="45" width="10" height="10" rx="2" fill="#2563eb" stroke="#1b120a" strokeWidth="1.8" />
      <circle cx="32" cy="50" r="2.2" fill="#fde047" />

      {unitType === 'footman' && (
        <g stroke="#1b120a" strokeWidth="2.4" strokeLinejoin="round">
          {/* Royal Blue Cape */}
          <path d="M16 44 L22 28 H42 L48 44 Z" fill="#1d4ed8" />
          {/* Raised Broadsword */}
          <path d="M46 36 L55 11 L49 9 L41 34 Z" fill="#f8fafc" />
          <rect x="40" y="33" width="10" height="3.2" rx="1" fill="#f59e0b" />
          {/* Steel Breastplate & Pauldrons */}
          <rect x="22" y="28" width="20" height="17" rx="5" fill="#cbd5e1" />
          <circle cx="21" cy="31" r="4.5" fill="#e2e8f0" />
          <circle cx="43" cy="31" r="4.5" fill="#e2e8f0" />
          {/* Visored Helmet */}
          <circle cx="32" cy="21" r="10.5" fill="#f8fafc" />
          <path d="M23 22 H41" stroke="#1b120a" strokeWidth="3.2" />
          <path d="M29 10 L35 10 L34 19 L30 19 Z" fill="#f59e0b" />
          {/* Royal Kite Shield */}
          <path d="M11 27 H25 V39 C25 44 18 48 18 48 C18 48 11 44 11 39 Z" fill="#1d4ed8" />
          <path d="M18 31 V43 M14 36 H22" stroke="#fde047" strokeWidth="2.4" />
        </g>
      )}

      {unitType === 'royal_archer' && (
        <g stroke="#1b120a" strokeWidth="2.4" strokeLinejoin="round">
          {/* Quiver & Arrows */}
          <path d="M14 14 L22 30 L17 32 L10 16 Z" fill="#92400e" />
          <circle cx="12" cy="14" r="2.2" fill="#ef4444" />
          <circle cx="16" cy="13" r="2.2" fill="#fde047" />
          {/* Bow & Glowing Arrow */}
          <path d="M42 12 C54 20 54 36 42 44" fill="none" stroke="#92400e" strokeWidth="3.8" />
          <line x1="42" y1="14" x2="42" y2="42" stroke="#fef3c7" strokeWidth="1.6" />
          <line x1="30" y1="28" x2="55" y2="28" stroke="#fef08a" strokeWidth="3" />
          {/* Hooded Archer */}
          <rect x="21" y="28" width="18" height="17" rx="5" fill="#15803d" />
          <line x1="23" y1="29" x2="37" y2="43" stroke="#78350f" strokeWidth="2.8" />
          <circle cx="30" cy="21" r="9.5" fill="#fde0b8" />
          <path d="M19 24 C20 11 26 8 31 8 C37 8 42 13 41 24 C36 18 25 18 19 24 Z" fill="#16a34a" />
          <circle cx="33" cy="21" r="1.8" fill="#1b120a" stroke="none" />
        </g>
      )}

      {unitType === 'templar' && (
        <g stroke="#1b120a" strokeWidth="2.4" strokeLinejoin="round">
          {/* Crimson Mantle */}
          <path d="M15 44 L21 27 H43 L49 44 Z" fill="#b91c1c" />
          {/* Golden Halberd / Greatsword */}
          <path d="M47 42 L54 10 L46 13 L43 42 Z" fill="#fef08a" />
          {/* Plumed Winged Helmet & Gold Armor */}
          <path d="M25 8 Q32 2 40 10 L33 14 Z" fill="#ef4444" />
          <rect x="20" y="27" width="24" height="18" rx="6" fill="#f59e0b" />
          <rect x="26" y="29" width="12" height="14" rx="2" fill="#f8fafc" />
          <circle cx="32" cy="20" r="10.5" fill="#fde047" />
          <path d="M23 21 H41 M32 13 V27" stroke="#1b120a" strokeWidth="2.6" />
          {/* Sun Shield */}
          <path d="M10 26 H25 V39 C25 45 17.5 49 17.5 49 C17.5 49 10 45 10 39 Z" fill="#f8fafc" />
          <circle cx="17.5" cy="36" r="4.5" fill="#f59e0b" stroke="none" />
        </g>
      )}

      <path d="M6 6 H58 V18 Q32 24 6 18 Z" fill="#ffffff" opacity="0.16" />
    </svg>
  );
};
