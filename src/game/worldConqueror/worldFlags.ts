import { WcHistoricalYear, getActiveWorldEra, resolveEraSovereign } from './worldMapData';

/**
 * High-precision Historical & Modern Vector Flag Engine (1939, 1942, 1950, 1960, 1990, 2026).
 * Generates authentic 36x24 SVG national flags for all 95 countries across all 6 historical eras,
 * and caches both Data-URIs (for React `<img />` badges) and pre-decoded `HTMLImageElement`
 * instances (for 60fps 2.5D Canvas waving flags above cities).
 */

const flagSvgCache = new Map<string, string>();
const flagDataUriCache = new Map<string, string>();
const flagImageCache = new Map<string, HTMLImageElement>();

function starPath(cx: number, cy: number, outerR: number, innerR = outerR * 0.382, points = 5, rotDeg = -90): string {
  const pts: string[] = [];
  const step = Math.PI / points;
  const start = (rotDeg * Math.PI) / 180;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = start + i * step;
    const x = (cx + Math.cos(a) * r).toFixed(2);
    const y = (cy + Math.sin(a) * r).toFixed(2);
    pts.push(`${i === 0 ? 'M' : 'L'}${x},${y}`);
  }
  pts.push('Z');
  return pts.join('');
}

function sunRaysSvg(cx: number, cy: number, rInner: number, rOuter: number, count: number, color: string, sw = 0.85): string {
  let out = '';
  for (let i = 0; i < count; i++) {
    const a = (i * Math.PI * 2) / count;
    const x1 = (cx + Math.cos(a) * rInner).toFixed(2);
    const y1 = (cy + Math.sin(a) * rInner).toFixed(2);
    const x2 = (cx + Math.cos(a) * rOuter).toFixed(2);
    const y2 = (cy + Math.sin(a) * rOuter).toFixed(2);
    out += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"/>`;
  }
  return out;
}

/** Reusable full British Union Jack markup scaled to box (0,0,w,h) */
function unionJackMarkup(w: number, h: number, clipId: string): string {
  return `
    <g clip-path="url(#${clipId})">
      <rect width="${w}" height="${h}" fill="#012169"/>
      <line x1="0" y1="0" x2="${w}" y2="${h}" stroke="#ffffff" stroke-width="${(h * 0.22).toFixed(2)}"/>
      <line x1="${w}" y1="0" x2="0" y2="${h}" stroke="#ffffff" stroke-width="${(h * 0.22).toFixed(2)}"/>
      <line x1="0" y1="0" x2="${w}" y2="${h}" stroke="#C8102E" stroke-width="${(h * 0.11).toFixed(2)}"/>
      <line x1="${w}" y1="0" x2="0" y2="${h}" stroke="#C8102E" stroke-width="${(h * 0.11).toFixed(2)}"/>
      <rect x="0" y="${(h * 0.35).toFixed(2)}" width="${w}" height="${(h * 0.3).toFixed(2)}" fill="#ffffff"/>
      <rect x="${(w * 0.38).toFixed(2)}" y="0" width="${(w * 0.24).toFixed(2)}" height="${h}" fill="#ffffff"/>
      <rect x="0" y="${(h * 0.41).toFixed(2)}" width="${w}" height="${(h * 0.18).toFixed(2)}" fill="#C8102E"/>
      <rect x="${(w * 0.425).toFixed(2)}" y="0" width="${(w * 0.15).toFixed(2)}" height="${h}" fill="#C8102E"/>
    </g>
  `;
}

function buildCountryFlagSvgBody(rawCountryId: string, eraYear: WcHistoricalYear): string {
  const id = resolveEraSovereign(rawCountryId, eraYear);

  switch (id) {
    // =========================================================================
    // AMÉRICA (19 países)
    // =========================================================================
    case 'usa': {
      // 13 red & white stripes + navy blue canton with 48 stars (1939, 1942, 1950) or 50 stars (1960, 1990, 2026)
      let stripes = `<rect width="36" height="24" fill="#ffffff"/>`;
      const sh = 24 / 13;
      for (let i = 0; i < 13; i += 2) {
        stripes += `<rect y="${(i * sh).toFixed(2)}" width="36" height="${sh.toFixed(2)}" fill="#B22234"/>`;
      }
      const cw = 15.2;
      const ch = sh * 7;
      let stars = '';
      if (eraYear <= 1950) {
        // 48-star grid (6x8)
        for (let r = 0; r < 6; r++) {
          for (let c = 0; c < 8; c++) {
            const sx = (1.3 + c * 1.8).toFixed(2);
            const sy = (1.3 + r * 2.05).toFixed(2);
            stars += `<circle cx="${sx}" cy="${sy}" r="0.48" fill="#ffffff"/>`;
          }
        }
      } else {
        // 50-star staggered pattern
        for (let r = 0; r < 9; r++) {
          const cols = r % 2 === 0 ? 6 : 5;
          const x0 = r % 2 === 0 ? 1.45 : 2.65;
          for (let c = 0; c < cols; c++) {
            const sx = (x0 + c * 2.45).toFixed(2);
            const sy = (1.2 + r * 1.32).toFixed(2);
            stars += `<circle cx="${sx}" cy="${sy}" r="0.45" fill="#ffffff"/>`;
          }
        }
      }
      return `${stripes}<rect width="${cw}" height="${ch.toFixed(2)}" fill="#3C3B6E"/>${stars}`;
    }

    case 'canada': {
      if (eraYear <= 1960) {
        // Canadian Red Ensign (1939, 1942, 1950, 1960)
        return `
          <defs><clipPath id="uj_can"><rect width="17" height="12"/></clipPath></defs>
          <rect width="36" height="24" fill="#D80621"/>
          ${unionJackMarkup(17, 12, 'uj_can')}
          <path d="M23.5,8.5 H30.5 V14.2 C30.5,17.2 27,18.8 27,18.8 C27,18.8 23.5,17.2 23.5,14.2 Z" fill="#ffffff" stroke="#fbbf24" stroke-width="0.7"/>
          <rect x="23.8" y="8.8" width="3.2" height="3.2" fill="#C8102E"/>
          <rect x="27" y="8.8" width="3.2" height="3.2" fill="#1d4ed8"/>
          <rect x="23.8" y="12" width="3.2" height="2.4" fill="#1d4ed8"/>
          <rect x="27" y="12" width="3.2" height="2.4" fill="#facc15"/>
          <path d="${starPath(27, 16.2, 1.4, 0.65, 3, -90)}" fill="#15803d"/>
        `;
      }
      // Modern Canadian Maple Leaf Flag (1990, 2026)
      return `
        <rect width="36" height="24" fill="#ffffff"/>
        <rect width="9" height="24" fill="#FF0000"/>
        <rect x="27" width="9" height="24" fill="#FF0000"/>
        <path d="M18,4.2 L19.4,7.4 L21.2,6.8 L20.4,10.2 L23.2,9.3 L24,10.8 L25.6,10.5 L24.2,13.6 L25,14.5 L20.2,15.4 L20.6,16.8 L18.5,16.5 L18.5,20.2 L17.5,20.2 L17.5,16.5 L15.4,16.8 L15.8,15.4 L11,14.5 L11.8,13.6 L10.4,10.5 L12,10.8 L12.8,9.3 L15.6,10.2 L14.8,6.8 L16.6,7.4 Z" fill="#FF0000"/>
      `;
    }

    case 'greenland':
      return `
        <rect width="36" height="12" fill="#ffffff"/>
        <rect y="12" width="36" height="12" fill="#D00C33"/>
        <path d="M8,12 A6.2,6.2 0 0,1 20.4,12 Z" fill="#D00C33"/>
        <path d="M8,12 A6.2,6.2 0 0,0 20.4,12 Z" fill="#ffffff"/>
      `;

    case 'mexico':
      return `
        <rect width="12" height="24" fill="#006847"/>
        <rect x="12" width="12" height="24" fill="#ffffff"/>
        <rect x="24" width="12" height="24" fill="#CE1126"/>
        <circle cx="18" cy="12" r="3.4" fill="none" stroke="#15803d" stroke-width="0.9" stroke-dasharray="5 3"/>
        <ellipse cx="18" cy="11.6" rx="2.3" ry="2.6" fill="#78350f"/>
        <circle cx="18.6" cy="10.8" r="1.1" fill="#b45309"/>
        <path d="M16,14 Q18,15.2 20,14" stroke="#16a34a" stroke-width="1" fill="none"/>
      `;

    case 'cuba':
      return `
        <rect width="36" height="24" fill="#002A8F"/>
        <rect y="4.8" width="36" height="4.8" fill="#ffffff"/>
        <rect y="14.4" width="36" height="4.8" fill="#ffffff"/>
        <polygon points="0,0 19,12 0,24" fill="#CF142B"/>
        <path d="${starPath(6.3, 12, 3.4)}" fill="#ffffff"/>
      `;

    case 'dominican_rep':
      return `
        <rect width="36" height="24" fill="#002D62"/>
        <rect x="18" y="0" width="18" height="12" fill="#CE1126"/>
        <rect x="0" y="12" width="18" height="12" fill="#CE1126"/>
        <rect x="0" y="9.6" width="36" height="4.8" fill="#ffffff"/>
        <rect x="15.6" y="0" width="4.8" height="24" fill="#ffffff"/>
        <circle cx="18" cy="12" r="2.2" fill="#15803d"/>
        <rect x="16.8" y="10.8" width="2.4" height="2.4" fill="#002D62" stroke="#facc15" stroke-width="0.5"/>
      `;

    case 'guatemala':
      return `
        <rect width="12" height="24" fill="#4997D0"/>
        <rect x="12" width="12" height="24" fill="#ffffff"/>
        <rect x="24" width="12" height="24" fill="#4997D0"/>
        <circle cx="18" cy="12" r="3.2" fill="none" stroke="#16a34a" stroke-width="1.1"/>
        <rect x="16.7" y="10.6" width="2.6" height="2.8" fill="#facc15"/>
        <circle cx="18" cy="10.4" r="1.1" fill="#15803d"/>
      `;

    case 'panama':
      return `
        <rect width="18" height="12" fill="#ffffff"/>
        <rect x="18" width="18" height="12" fill="#DA121A"/>
        <rect y="12" width="18" height="12" fill="#072357"/>
        <rect x="18" y="12" width="18" height="12" fill="#ffffff"/>
        <path d="${starPath(9, 6, 3.1)}" fill="#072357"/>
        <path d="${starPath(27, 18, 3.1)}" fill="#DA121A"/>
      `;

    case 'colombia':
      return `
        <rect width="36" height="12" fill="#FCD116"/>
        <rect y="12" width="36" height="6" fill="#003893"/>
        <rect y="18" width="36" height="6" fill="#CE1126"/>
      `;

    case 'venezuela': {
      let stars = '';
      const count = eraYear === 2026 ? 8 : 7;
      for (let i = 0; i < count; i++) {
        const ang = Math.PI + ((i + 0.5) / count) * Math.PI;
        const sx = (18 + Math.cos(ang) * 5.8).toFixed(2);
        const sy = (14.4 + Math.sin(ang) * 3.1).toFixed(2);
        stars += `<circle cx="${sx}" cy="${sy}" r="0.72" fill="#ffffff"/>`;
      }
      return `
        <rect width="36" height="8" fill="#FCD116"/>
        <rect y="8" width="36" height="8" fill="#003893"/>
        <rect y="16" width="36" height="8" fill="#CF142B"/>
        ${stars}
      `;
    }

    case 'guyana':
      return `
        <rect width="36" height="24" fill="#009E49"/>
        <polygon points="0,0 36,12 0,24" fill="#ffffff"/>
        <polygon points="0,1.4 33,12 0,22.6" fill="#FCD116"/>
        <polygon points="0,0 18,12 0,24" fill="#000000"/>
        <polygon points="0,1.6 15.6,12 0,22.4" fill="#CE1126"/>
      `;

    case 'ecuador':
      return `
        <rect width="36" height="12" fill="#FFD100"/>
        <rect y="12" width="36" height="6" fill="#0072CE"/>
        <rect y="18" width="36" height="6" fill="#EF3340"/>
        <ellipse cx="18" cy="12" rx="2.7" ry="3.4" fill="#0ea5e9" stroke="#facc15" stroke-width="0.9"/>
        <path d="M15,8.2 Q18,6.8 21,8.2" stroke="#451a03" stroke-width="1.2" fill="none"/>
      `;

    case 'peru':
      return `
        <rect width="12" height="24" fill="#D91023"/>
        <rect x="12" width="12" height="24" fill="#ffffff"/>
        <rect x="24" width="12" height="24" fill="#D91023"/>
        <ellipse cx="18" cy="12" rx="2.6" ry="3.1" fill="#ffffff" stroke="#15803d" stroke-width="1"/>
        <rect x="16.5" y="10.2" width="3" height="1.8" fill="#38bdf8"/>
        <rect x="16.5" y="12" width="3" height="2" fill="#dc2626"/>
      `;

    case 'brazil':
      return `
        <rect width="36" height="24" fill="#009C3B"/>
        <polygon points="18,2.6 33,12 18,21.4 3,12" fill="#FFDF00"/>
        <circle cx="18" cy="12" r="5.4" fill="#002776"/>
        <path d="M12.7,11.2 Q18,9.4 23.3,12.5" stroke="#ffffff" stroke-width="1.35" fill="none"/>
        <circle cx="16.2" cy="13.8" r="0.45" fill="#ffffff"/>
        <circle cx="18.2" cy="14.6" r="0.5" fill="#ffffff"/>
        <circle cx="20.1" cy="13.9" r="0.45" fill="#ffffff"/>
        <circle cx="17.4" cy="15.8" r="0.4" fill="#ffffff"/>
        <circle cx="19.5" cy="9.6" r="0.45" fill="#ffffff"/>
      `;

    case 'bolivia':
      return `
        <rect width="36" height="8" fill="#D52B1E"/>
        <rect y="8" width="36" height="8" fill="#F9E300"/>
        <rect y="16" width="36" height="8" fill="#007934"/>
        <ellipse cx="18" cy="12" rx="2.4" ry="2.6" fill="#38bdf8" stroke="#b91c1c" stroke-width="0.9"/>
      `;

    case 'paraguay':
      return `
        <rect width="36" height="8" fill="#D52B1E"/>
        <rect y="8" width="36" height="8" fill="#ffffff"/>
        <rect y="16" width="36" height="8" fill="#0038A8"/>
        <circle cx="18" cy="12" r="2.7" fill="#ffffff" stroke="#15803d" stroke-width="0.8"/>
        <path d="${starPath(18, 12, 1.7)}" fill="#facc15"/>
      `;

    case 'uruguay': {
      let stripes = `<rect width="36" height="24" fill="#ffffff"/>`;
      const sh = 24 / 9;
      for (let i = 1; i < 9; i += 2) {
        stripes += `<rect y="${(i * sh).toFixed(2)}" width="36" height="${sh.toFixed(2)}" fill="#0038A8"/>`;
      }
      return `
        ${stripes}
        <rect width="13.5" height="${(sh * 5).toFixed(2)}" fill="#ffffff"/>
        ${sunRaysSvg(6.75, 6.7, 1.8, 4.1, 16, '#FCD116', 0.8)}
        <circle cx="6.75" cy="6.7" r="2.2" fill="#FCD116" stroke="#b45309" stroke-width="0.4"/>
      `;
    }

    case 'chile':
      return `
        <rect width="36" height="12" fill="#ffffff"/>
        <rect y="12" width="36" height="12" fill="#D52B1E"/>
        <rect width="12" height="12" fill="#0039A6"/>
        <path d="${starPath(6, 6, 3.3)}" fill="#ffffff"/>
      `;

    case 'argentina':
      return `
        <rect width="36" height="8" fill="#74ACDF"/>
        <rect y="8" width="36" height="8" fill="#ffffff"/>
        <rect y="16" width="36" height="8" fill="#74ACDF"/>
        ${sunRaysSvg(18, 12, 1.8, 3.6, 16, '#F6B40E', 0.75)}
        <circle cx="18" cy="12" r="2.1" fill="#F6B40E" stroke="#b45309" stroke-width="0.45"/>
      `;

    // =========================================================================
    // EUROPA (26 países)
    // =========================================================================
    case 'uk':
      return `
        <defs><clipPath id="uj_uk"><rect width="36" height="24"/></clipPath></defs>
        ${unionJackMarkup(36, 24, 'uj_uk')}
      `;

    case 'ireland':
      return `
        <rect width="12" height="24" fill="#169B62"/>
        <rect x="12" width="12" height="24" fill="#ffffff"/>
        <rect x="24" width="12" height="24" fill="#FF883E"/>
      `;

    case 'iceland':
      return `
        <rect width="36" height="24" fill="#02529C"/>
        <rect x="10" width="6" height="24" fill="#ffffff"/>
        <rect y="9" width="36" height="6" fill="#ffffff"/>
        <rect x="11.5" width="3" height="24" fill="#DC1E35"/>
        <rect y="10.5" width="36" height="3" fill="#DC1E35"/>
      `;

    case 'portugal':
      return `
        <rect width="14.4" height="24" fill="#006600"/>
        <rect x="14.4" width="21.6" height="24" fill="#FF0000"/>
        <circle cx="14.4" cy="12" r="4.5" fill="none" stroke="#FFCC00" stroke-width="1.1"/>
        <line x1="9.9" y1="12" x2="18.9" y2="12" stroke="#FFCC00" stroke-width="0.8"/>
        <path d="M12.1,9.3 H16.7 V13.6 C16.7,15.4 14.4,16.4 14.4,16.4 C14.4,16.4 12.1,15.4 12.1,13.6 Z" fill="#FF0000" stroke="#FFCC00" stroke-width="0.5"/>
        <rect x="13.1" y="10.3" width="2.6" height="3.2" fill="#ffffff"/>
        <circle cx="14.4" cy="11.9" r="0.65" fill="#003399"/>
      `;

    case 'spain': {
      if (eraYear <= 1960) {
        // Estado Español (1939–1960): Red-Yellow-Red with black Eagle of St. John
        return `
          <rect width="36" height="6" fill="#AA151B"/>
          <rect y="6" width="36" height="12" fill="#F1BF00"/>
          <rect y="18" width="36" height="6" fill="#AA151B"/>
          <circle cx="13.5" cy="9.2" r="1.5" fill="none" stroke="#d97706" stroke-width="0.55"/>
          <path d="M8.5,11.2 L11.5,9.5 L13.5,7.8 L15.5,9.5 L18.5,11.2 L17.2,15.2 L13.5,16.6 L9.8,15.2 Z" fill="#111827"/>
          <rect x="11.9" y="10.3" width="3.2" height="3.8" fill="#dc2626" stroke="#facc15" stroke-width="0.5"/>
          <line x1="13.5" y1="10.3" x2="13.5" y2="14.1" stroke="#facc15" stroke-width="0.5"/>
          <line x1="11.9" y1="12.2" x2="15.1" y2="12.2" stroke="#facc15" stroke-width="0.5"/>
          <rect x="7.8" y="10.2" width="0.8" height="4.8" fill="#cbd5e1"/>
          <rect x="18.4" y="10.2" width="0.8" height="4.8" fill="#cbd5e1"/>
        `;
      }
      // España Constitucional (1990, 2026)
      return `
        <rect width="36" height="6" fill="#AA151B"/>
        <rect y="6" width="36" height="12" fill="#F1BF00"/>
        <rect y="18" width="36" height="6" fill="#AA151B"/>
        <rect x="8.8" y="9.5" width="0.9" height="5.4" fill="#e2e8f0"/>
        <rect x="15.3" y="9.5" width="0.9" height="5.4" fill="#e2e8f0"/>
        <path d="M10.4,9.8 H14.6 V13.8 C14.6,15.3 12.5,16 12.5,16 C12.5,16 10.4,15.3 10.4,13.8 Z" fill="#dc2626" stroke="#b45309" stroke-width="0.5"/>
        <rect x="12.5" y="9.8" width="2.1" height="2" fill="#facc15"/>
        <rect x="10.4" y="11.8" width="2.1" height="2" fill="#f8fafc"/>
        <circle cx="12.5" cy="12" r="0.8" fill="#1d4ed8"/>
        <path d="M10.8,9.4 L12.5,8 L14.2,9.4 Z" fill="#dc2626" stroke="#facc15" stroke-width="0.5"/>
      `;
    }

    case 'france':
      return `
        <rect width="12" height="24" fill="#002654"/>
        <rect x="12" width="12" height="24" fill="#ffffff"/>
        <rect x="24" width="12" height="24" fill="#ED2939"/>
      `;

    case 'algeria': {
      if (eraYear === 1942) {
        // Francia Libre (De Gaulle 1942): French Tricolore with red Cross of Lorraine
        return `
          <rect width="12" height="24" fill="#002654"/>
          <rect x="12" width="12" height="24" fill="#ffffff"/>
          <rect x="24" width="12" height="24" fill="#ED2939"/>
          <path d="M18,4.5 V19.5 M14.8,8.2 H21.2 M13.4,12.4 H22.6" stroke="#ED2939" stroke-width="1.9" stroke-linecap="square"/>
        `;
      }
      // República Argelina (1990, 2026)
      return `
        <rect width="18" height="24" fill="#006233"/>
        <rect x="18" width="18" height="24" fill="#ffffff"/>
        <circle cx="18" cy="12" r="5.6" fill="#D21034"/>
        <circle cx="19.5" cy="12" r="4.4" fill="#ffffff"/>
        <path d="M18,7.7 A4.4,4.4 0 0,0 18,16.3 Z" fill="#006233"/>
        <circle cx="18" cy="12" r="5.6" fill="none"/>
        <path d="M20.8,8.5 A5.6,5.6 0 1,0 20.8,15.5 A4.4,4.4 0 1,1 20.8,8.5 Z" fill="#D21034"/>
        <path d="${starPath(20.6, 12, 2.5, 0.95, 5, -18)}" fill="#D21034"/>
      `;
    }

    case 'belgium':
      return `
        <rect width="12" height="24" fill="#000000"/>
        <rect x="12" width="12" height="24" fill="#FAE042"/>
        <rect x="24" width="12" height="24" fill="#ED2939"/>
      `;

    case 'netherlands':
      return `
        <rect width="36" height="8" fill="#AE1C28"/>
        <rect y="8" width="36" height="8" fill="#ffffff"/>
        <rect y="16" width="36" height="8" fill="#21468B"/>
      `;

    case 'switzerland':
      return `
        <rect width="36" height="24" fill="#DA291C"/>
        <rect x="15.2" y="5" width="5.6" height="14" fill="#ffffff"/>
        <rect x="11" y="9.2" width="14" height="5.6" fill="#ffffff"/>
      `;

    case 'germany': {
      if (eraYear === 1939 || eraYear === 1942) {
        // 1939–1942 Third Reich / Wehrmacht War Ensign (Reichskriegsflagge)
        return `
          <rect width="36" height="24" fill="#CC1119"/>
          <rect x="0" y="9.2" width="36" height="5.6" fill="#ffffff"/>
          <rect x="11.2" y="0" width="5.6" height="24" fill="#ffffff"/>
          <rect x="0" y="10.3" width="36" height="3.4" fill="#111827"/>
          <rect x="12.3" y="0" width="3.4" height="24" fill="#111827"/>
          <circle cx="14" cy="12" r="5.6" fill="#ffffff" stroke="#111827" stroke-width="1"/>
          <g transform="translate(14,12) rotate(45)">
            <path d="M-2.8,0 H2.8 M0,-2.8 V2.8 M0,-2.8 H2.8 M2.8,0 V2.8 M0,2.8 H-2.8 M-2.8,0 V-2.8" stroke="#111827" stroke-width="1.35" stroke-linecap="square" fill="none"/>
          </g>
          <path d="M3.2,4.6 H7.6 M5.4,2.4 V6.8" stroke="#ffffff" stroke-width="2.3"/>
          <path d="M3.5,4.6 H7.3 M5.4,2.7 V6.5" stroke="#111827" stroke-width="1.5"/>
        `;
      }
      // Alemania Occidental (RFA 1950, 1960) & Alemania Reunificada (1990, 2026)
      return `
        <rect width="36" height="8" fill="#000000"/>
        <rect y="8" width="36" height="8" fill="#DD0000"/>
        <rect y="16" width="36" height="8" fill="#FFCE00"/>
      `;
    }

    case 'denmark':
      return `
        <rect width="36" height="24" fill="#C8102E"/>
        <rect x="10.5" width="4" height="24" fill="#ffffff"/>
        <rect y="10" width="36" height="4" fill="#ffffff"/>
      `;

    case 'norway':
      return `
        <rect width="36" height="24" fill="#BA0C2F"/>
        <rect x="10" width="6" height="24" fill="#ffffff"/>
        <rect y="9" width="36" height="6" fill="#ffffff"/>
        <rect x="11.5" width="3" height="24" fill="#00205B"/>
        <rect y="10.5" width="36" height="3" fill="#00205B"/>
      `;

    case 'sweden':
      return `
        <rect width="36" height="24" fill="#006AA7"/>
        <rect x="10.5" width="4.4" height="24" fill="#FECC02"/>
        <rect y="9.8" width="36" height="4.4" fill="#FECC02"/>
      `;

    case 'finland':
      return `
        <rect width="36" height="24" fill="#ffffff"/>
        <rect x="10" width="5.5" height="24" fill="#002F6C"/>
        <rect y="9.25" width="36" height="5.5" fill="#002F6C"/>
        ${
          eraYear <= 1942
            ? `<rect x="11.2" y="10.4" width="3.1" height="3.1" fill="#dc2626" stroke="#facc15" stroke-width="0.45"/>`
            : ''
        }
      `;

    case 'italy': {
      if (eraYear === 1939 || eraYear === 1942) {
        // Reino de Italia (1861–1946): Italian tricolor with crowned House of Savoy shield
        return `
          <rect width="12" height="24" fill="#008C45"/>
          <rect x="12" width="12" height="24" fill="#F4F5F0"/>
          <rect x="24" width="12" height="24" fill="#CD212A"/>
          <path d="M15.6,7.2 L18,5.4 L20.4,7.2 Z" fill="#facc15" stroke="#1d4ed8" stroke-width="0.45"/>
          <path d="M14.7,8.4 H21.3 V14.2 C21.3,16.5 18,17.8 18,17.8 C18,17.8 14.7,16.5 14.7,14.2 Z" fill="#CD212A" stroke="#0055A4" stroke-width="1"/>
          <rect x="17.2" y="8.8" width="1.6" height="8.2" fill="#ffffff"/>
          <rect x="15.1" y="12.1" width="5.8" height="1.6" fill="#ffffff"/>
        `;
      }
      // República Italiana (1950–2026)
      return `
        <rect width="12" height="24" fill="#008C45"/>
        <rect x="12" width="12" height="24" fill="#F4F5F0"/>
        <rect x="24" width="12" height="24" fill="#CD212A"/>
      `;
    }

    case 'austria':
      return `
        <rect width="36" height="8" fill="#ED2939"/>
        <rect y="8" width="36" height="8" fill="#ffffff"/>
        <rect y="16" width="36" height="8" fill="#ED2939"/>
      `;

    case 'czechia':
      return `
        <rect width="36" height="12" fill="#ffffff"/>
        <rect y="12" width="36" height="12" fill="#D7141A"/>
        <polygon points="0,0 18,12 0,24" fill="#11457E"/>
      `;

    case 'poland':
      return `
        <rect width="36" height="12" fill="#ffffff"/>
        <rect y="12" width="36" height="12" fill="#DC143C"/>
      `;

    case 'hungary': {
      let emblem = '';
      if (eraYear <= 1942) {
        // Kingdom of Hungary Holy Crown shield
        emblem = `
          <path d="M15.8,8.8 H20.2 V13.6 C20.2,15.3 18,16.2 18,16.2 C18,16.2 15.8,15.3 15.8,13.6 Z" fill="#CE2939" stroke="#facc15" stroke-width="0.7"/>
          <path d="M16.5,8.4 L18,6.9 L19.5,8.4 Z" fill="#facc15"/>
          <line x1="18" y1="9.4" x2="18" y2="14.8" stroke="#ffffff" stroke-width="0.9"/>
        `;
      } else if (eraYear === 1950) {
        // People's Republic of Hungary socialist emblem
        emblem = `
          <circle cx="18" cy="12" r="2.9" fill="#38bdf8" stroke="#facc15" stroke-width="0.9"/>
          <path d="${starPath(18, 10.6, 1.5)}" fill="#dc2626"/>
        `;
      }
      return `
        <rect width="36" height="8" fill="#CE2939"/>
        <rect y="8" width="36" height="8" fill="#ffffff"/>
        <rect y="16" width="36" height="8" fill="#477050"/>
        ${emblem}
      `;
    }

    case 'romania': {
      let emblem = '';
      if (eraYear <= 1942) {
        // Kingdom of Romania royal coat of arms
        emblem = `<rect x="15.5" y="9" width="5" height="6" rx="1" fill="#b91c1c" stroke="#facc15" stroke-width="0.8"/><circle cx="18" cy="12" r="1.4" fill="#1d4ed8"/>`;
      } else if (eraYear === 1950 || eraYear === 1960) {
        // Socialist Romania emblem
        emblem = `<circle cx="18" cy="12" r="3.1" fill="#38bdf8" stroke="#facc15" stroke-width="1"/><path d="${starPath(18, 9.7, 1.1)}" fill="#dc2626"/>`;
      }
      return `
        <rect width="12" height="24" fill="#002B7F"/>
        <rect x="12" width="12" height="24" fill="#FCD116"/>
        <rect x="24" width="12" height="24" fill="#CE1126"/>
        ${emblem}
      `;
    }

    case 'bulgaria': {
      let canton = '';
      if (eraYear <= 1942) {
        canton = `<rect x="2.2" y="1.8" width="5.2" height="5.8" rx="1" fill="#CE1126" stroke="#facc15" stroke-width="0.7"/><circle cx="4.8" cy="4.7" r="1.3" fill="#facc15"/>`;
      } else if (eraYear === 1950 || eraYear === 1960) {
        canton = `<circle cx="5.2" cy="4.8" r="2.7" fill="#38bdf8" stroke="#facc15" stroke-width="0.8"/><path d="${starPath(5.2, 2.6, 1)}" fill="#dc2626"/>`;
      }
      return `
        <rect width="36" height="8" fill="#ffffff"/>
        <rect y="8" width="36" height="8" fill="#00966E"/>
        <rect y="16" width="36" height="8" fill="#D62612"/>
        ${canton}
      `;
    }

    case 'serbia': {
      if (eraYear === 1939) {
        // Kingdom of Yugoslavia (Blue-White-Red)
        return `
          <rect width="36" height="8" fill="#003893"/>
          <rect y="8" width="36" height="8" fill="#ffffff"/>
          <rect y="16" width="36" height="8" fill="#DD0000"/>
        `;
      }
      if (eraYear <= 1990) {
        // RFS de Yugoslavia (1950, 1960, 1990): Blue-White-Red with large gold-bordered Red Star
        return `
          <rect width="36" height="8" fill="#003893"/>
          <rect y="8" width="36" height="8" fill="#ffffff"/>
          <rect y="16" width="36" height="8" fill="#DD0000"/>
          <path d="${starPath(18, 12, 6.2)}" fill="#DD0000" stroke="#FCD116" stroke-width="0.9"/>
        `;
      }
      // República de Serbia (2026): Red-Blue-White with crowned double-headed white eagle
      return `
        <rect width="36" height="8" fill="#C6363C"/>
        <rect y="8" width="36" height="8" fill="#0C4076"/>
        <rect y="16" width="36" height="8" fill="#ffffff"/>
        <path d="M9.8,8.5 H14.6 V14.6 C14.6,16.6 12.2,17.6 12.2,17.6 C12.2,17.6 9.8,16.6 9.8,14.6 Z" fill="#C6363C" stroke="#facc15" stroke-width="0.6"/>
        <ellipse cx="12.2" cy="12.8" rx="1.5" ry="2.2" fill="#ffffff"/>
        <path d="M10.4,8.2 L12.2,6.4 L14,8.2 Z" fill="#facc15"/>
      `;
    }

    case 'greece': {
      if (eraYear <= 1960) {
        // Kingdom of Greece (1939–1960): Royal blue with white cross and crown
        return `
          <rect width="36" height="24" fill="#0D5EAF"/>
          <rect x="15.2" width="5.6" height="24" fill="#ffffff"/>
          <rect y="9.2" width="36" height="5.6" fill="#ffffff"/>
          <circle cx="18" cy="12" r="2.2" fill="#facc15" stroke="#b45309" stroke-width="0.5"/>
        `;
      }
      // Modern Greek 9-stripe flag (1990, 2026)
      let stripes = `<rect width="36" height="24" fill="#0D5EAF"/>`;
      const sh = 24 / 9;
      for (let i = 1; i < 9; i += 2) {
        stripes += `<rect y="${(i * sh).toFixed(2)}" width="36" height="${sh.toFixed(2)}" fill="#ffffff"/>`;
      }
      const cSize = sh * 5;
      return `
        ${stripes}
        <rect width="${cSize.toFixed(2)}" height="${cSize.toFixed(2)}" fill="#0D5EAF"/>
        <rect x="${(sh * 2).toFixed(2)}" width="${sh.toFixed(2)}" height="${cSize.toFixed(2)}" fill="#ffffff"/>
        <rect y="${(sh * 2).toFixed(2)}" width="${cSize.toFixed(2)}" height="${sh.toFixed(2)}" fill="#ffffff"/>
      `;
    }

    case 'ukraine':
      return `
        <rect width="36" height="12" fill="#0057B7"/>
        <rect y="12" width="36" height="12" fill="#FFD700"/>
      `;

    case 'belarus':
      return `
        <rect width="36" height="16" fill="#C8313E"/>
        <rect y="16" width="36" height="8" fill="#4AA657"/>
        <rect width="4.2" height="24" fill="#ffffff"/>
        <path d="M2.1,1 L3.5,3 L2.1,5 L0.7,3 Z M2.1,7 L3.5,9 L2.1,11 L0.7,9 Z M2.1,13 L3.5,15 L2.1,17 L0.7,15 Z M2.1,19 L3.5,21 L2.1,23 L0.7,21 Z" fill="#C8313E"/>
      `;

    case 'russia': {
      if (eraYear <= 1990) {
        // Unión Soviética (URSS 1939, 1942, 1950, 1960, 1990): Red Banner with gold star, hammer & sickle
        return `
          <rect width="36" height="24" fill="#CC0000"/>
          <path d="${starPath(7.5, 4.2, 1.9)}" fill="#CC0000" stroke="#FFD700" stroke-width="0.65"/>
          <path d="M5.6,7.4 A3.2,3.2 0 1,1 9.6,11.6" stroke="#FFD700" stroke-width="1.35" fill="none" stroke-linecap="round"/>
          <line x1="5.2" y1="11.8" x2="9.4" y2="7.6" stroke="#FFD700" stroke-width="1.2" stroke-linecap="round"/>
          <line x1="5.6" y1="7.8" x2="9.8" y2="12" stroke="#FFD700" stroke-width="1.2" stroke-linecap="round"/>
          <rect x="4.5" y="7" width="2.2" height="1.2" transform="rotate(-45 5.6 7.6)" fill="#FFD700"/>
        `;
      }
      // Federación de Rusia (2026)
      return `
        <rect width="36" height="8" fill="#ffffff"/>
        <rect y="8" width="36" height="8" fill="#0039A6"/>
        <rect y="16" width="36" height="8" fill="#D52B1E"/>
      `;
    }

    // =========================================================================
    // ÁFRICA (20 países)
    // =========================================================================
    case 'morocco':
      return `
        <rect width="36" height="24" fill="#C1272D"/>
        <path d="${starPath(18, 12, 5.2, 2.0, 5, -90)}" fill="none" stroke="#006233" stroke-width="1.2"/>
      `;

    case 'tunisia':
      return `
        <rect width="36" height="24" fill="#E70013"/>
        <circle cx="18" cy="12" r="6" fill="#ffffff"/>
        <circle cx="17.6" cy="12" r="4.3" fill="#E70013"/>
        <circle cx="18.9" cy="12" r="3.4" fill="#ffffff"/>
        <path d="${starPath(19.6, 12, 2.2, 0.85, 5, -18)}" fill="#E70013"/>
      `;

    case 'libya': {
      if (eraYear === 1990) {
        // Gran Yamahiriya Árabe Libia (1977–2011): All-green flag
        return `<rect width="36" height="24" fill="#009A44"/>`;
      }
      // Reino de Libia (1950, 1960) & Libia Contemporánea (2026)
      return `
        <rect width="36" height="6" fill="#E70013"/>
        <rect y="6" width="36" height="12" fill="#000000"/>
        <rect y="18" width="36" height="6" fill="#239E46"/>
        <circle cx="17.2" cy="12" r="3.2" fill="#ffffff"/>
        <circle cx="18.3" cy="12" r="2.6" fill="#000000"/>
        <path d="${starPath(20.6, 12, 1.8, 0.7, 5, -18)}" fill="#ffffff"/>
      `;
    }

    case 'egypt': {
      if (eraYear <= 1950) {
        // Reino de Egipto (1922–1953): Emerald green with white crescent & 3 white stars
        return `
          <rect width="36" height="24" fill="#007A3D"/>
          <circle cx="16.5" cy="12" r="5.8" fill="#ffffff"/>
          <circle cx="18.4" cy="12" r="4.7" fill="#007A3D"/>
          <path d="${starPath(18.2, 9.6, 1.5)}" fill="#ffffff"/>
          <path d="${starPath(21.2, 12, 1.5)}" fill="#ffffff"/>
          <path d="${starPath(18.2, 14.4, 1.5)}" fill="#ffffff"/>
        `;
      }
      if (eraYear === 1960) {
        // República Árabe Unida (Egipto-Siria 1958–1971): Red-White-Black with 2 green stars
        return `
          <rect width="36" height="8" fill="#CE1126"/>
          <rect y="8" width="36" height="8" fill="#ffffff"/>
          <rect y="16" width="36" height="8" fill="#000000"/>
          <path d="${starPath(13.5, 12, 2.4)}" fill="#007A3D"/>
          <path d="${starPath(22.5, 12, 2.4)}" fill="#007A3D"/>
        `;
      }
      // República Árabe de Egipto (1990, 2026): Golden Eagle of Saladin
      return `
        <rect width="36" height="8" fill="#CE1126"/>
        <rect y="8" width="36" height="8" fill="#ffffff"/>
        <rect y="16" width="36" height="8" fill="#000000"/>
        <path d="M16.2,9.2 L18,8.3 L19.8,9.2 L19.4,14.5 L18,15.2 L16.6,14.5 Z" fill="#C09300"/>
        <rect x="17.1" y="10.6" width="1.8" height="2.4" fill="#ffffff" stroke="#C09300" stroke-width="0.4"/>
      `;
    }

    case 'mali':
      return `
        <rect width="12" height="24" fill="#14B53A"/>
        <rect x="12" width="12" height="24" fill="#FCD116"/>
        <rect x="24" width="12" height="24" fill="#CE1126"/>
        ${
          eraYear === 1960
            ? `<path d="M18,8 V16 M15.5,10 H20.5 M15.5,8 V11 M20.5,8 V11 M16,16 L18,13.5 L20,16" stroke="#000000" stroke-width="1.1" fill="none"/>`
            : ''
        }
      `;

    case 'nigeria':
      return `
        <rect width="12" height="24" fill="#008751"/>
        <rect x="12" width="12" height="24" fill="#ffffff"/>
        <rect x="24" width="12" height="24" fill="#008751"/>
      `;

    case 'cameroon':
      return `
        <rect width="12" height="24" fill="#007A5E"/>
        <rect x="12" width="12" height="24" fill="#CE1126"/>
        <rect x="24" width="12" height="24" fill="#FCD116"/>
        ${
          eraYear === 1960
            ? `<path d="${starPath(6, 5.5, 2)}" fill="#FCD116"/><path d="${starPath(6, 11.5, 2)}" fill="#FCD116"/>`
            : `<path d="${starPath(18, 12, 3.1)}" fill="#FCD116"/>`
        }
      `;

    case 'chad':
      return `
        <rect width="12" height="24" fill="#002664"/>
        <rect x="12" width="12" height="24" fill="#FECB00"/>
        <rect x="24" width="12" height="24" fill="#C60C30"/>
      `;

    case 'sudan': {
      if (eraYear === 1960) {
        // Sudán 1956–1970: Blue-Yellow-Green horizontal tricolor
        return `
          <rect width="36" height="8" fill="#0072C6"/>
          <rect y="8" width="36" height="8" fill="#FCD116"/>
          <rect y="16" width="36" height="8" fill="#009A44"/>
        `;
      }
      return `
        <rect width="36" height="8" fill="#D21034"/>
        <rect y="8" width="36" height="8" fill="#ffffff"/>
        <rect y="16" width="36" height="8" fill="#000000"/>
        <polygon points="0,0 14,12 0,24" fill="#007229"/>
      `;
    }

    case 'ethiopia': {
      if (eraYear <= 1960) {
        // Imperio de Etiopía (Lion of Judah)
        return `
          <rect width="36" height="8" fill="#078930"/>
          <rect y="8" width="36" height="8" fill="#FCDD09"/>
          <rect y="16" width="36" height="8" fill="#DA121A"/>
          <ellipse cx="18" cy="12.2" rx="3.4" ry="2.2" fill="#b45309"/>
          <circle cx="15.5" cy="10.8" r="1.5" fill="#92400e"/>
          <line x1="14.5" y1="7.5" x2="14.5" y2="15.5" stroke="#78350f" stroke-width="0.8"/>
        `;
      }
      return `
        <rect width="36" height="8" fill="#078930"/>
        <rect y="8" width="36" height="8" fill="#FCDD09"/>
        <rect y="16" width="36" height="8" fill="#DA121A"/>
        <circle cx="18" cy="12" r="4.8" fill="#0F47AF"/>
        <path d="${starPath(18, 12, 3.6, 1.4)}" fill="none" stroke="#FCDD09" stroke-width="0.9"/>
      `;
    }

    case 'somalia':
      return `
        <rect width="36" height="24" fill="#4189DD"/>
        <path d="${starPath(18, 12, 5.2)}" fill="#ffffff"/>
      `;

    case 'congo': {
      if (eraYear === 1942) {
        // Congo Belga (1942): Royal blue with large golden star
        return `
          <rect width="36" height="24" fill="#003399"/>
          <path d="${starPath(18, 12, 5.5)}" fill="#FFD700"/>
        `;
      }
      if (eraYear === 1960) {
        // Rep. del Congo (Léopoldville 1960): Blue with central star + 6 stars on hoist
        let hoistStars = '';
        for (let i = 0; i < 6; i++) {
          hoistStars += `<circle cx="4.2" cy="${(3 + i * 3.6).toFixed(2)}" r="1" fill="#FFD700"/>`;
        }
        return `
          <rect width="36" height="24" fill="#0055A4"/>
          ${hoistStars}
          <path d="${starPath(20, 12, 5.2)}" fill="#FFD700"/>
        `;
      }
      if (eraYear === 1990) {
        // República del Zaire (1971–1997): Green field, yellow disc, torch with red flame
        return `
          <rect width="36" height="24" fill="#009543"/>
          <circle cx="18" cy="12" r="6.2" fill="#FCD116"/>
          <path d="M16.2,16.5 L18.5,11.5" stroke="#78350f" stroke-width="1.8" stroke-linecap="round"/>
          <path d="M18.2,11.2 C17.5,8.5 19.5,7 21.2,7.8 C20.5,9.5 20.8,11 18.2,11.2 Z" fill="#DC2626"/>
        `;
      }
      // R. D. del Congo (2026)
      return `
        <rect width="36" height="24" fill="#007FFF"/>
        <polygon points="0,19 31,0 36,0 36,5 5,24 0,24" fill="#F7D618"/>
        <polygon points="0,20.5 33,0 36,0 36,3.5 3,24 0,24" fill="#CE1021"/>
        <path d="${starPath(6.8, 6.2, 3.6)}" fill="#F7D618"/>
      `;
    }

    case 'kenya':
      return `
        <rect width="36" height="7" fill="#000000"/>
        <rect y="7" width="36" height="1.5" fill="#ffffff"/>
        <rect y="8.5" width="36" height="7" fill="#BB0000"/>
        <rect y="15.5" width="36" height="1.5" fill="#ffffff"/>
        <rect y="17" width="36" height="7" fill="#006600"/>
        <line x1="15" y1="5" x2="21" y2="19" stroke="#ffffff" stroke-width="0.9"/>
        <line x1="21" y1="5" x2="15" y2="19" stroke="#ffffff" stroke-width="0.9"/>
        <ellipse cx="18" cy="12" rx="2.6" ry="4.6" fill="#BB0000" stroke="#ffffff" stroke-width="0.7"/>
        <ellipse cx="18" cy="12" rx="1" ry="4.4" fill="#000000"/>
      `;

    case 'tanzania':
      return `
        <polygon points="0,0 36,0 0,24" fill="#1EB53A"/>
        <polygon points="36,0 36,24 0,24" fill="#00A3DD"/>
        <line x1="-2" y1="25" x2="38" y2="-1" stroke="#FCD116" stroke-width="6.6"/>
        <line x1="-2" y1="25" x2="38" y2="-1" stroke="#000000" stroke-width="4.4"/>
      `;

    case 'angola':
      return `
        <rect width="36" height="12" fill="#CC092F"/>
        <rect y="12" width="36" height="12" fill="#000000"/>
        <path d="M18,7.4 A4.6,4.6 0 1,1 15.2,15.6" stroke="#FFCC00" stroke-width="1.4" fill="none" stroke-dasharray="2 1"/>
        <line x1="15" y1="10" x2="21.5" y2="15" stroke="#FFCC00" stroke-width="1.3" stroke-linecap="round"/>
        <path d="${starPath(17.2, 11.4, 1.5)}" fill="#FFCC00"/>
      `;

    case 'namibia':
      return `
        <polygon points="0,0 36,0 0,24" fill="#003580"/>
        <polygon points="36,0 36,24 0,24" fill="#009543"/>
        <line x1="-2" y1="25" x2="38" y2="-1" stroke="#ffffff" stroke-width="6.8"/>
        <line x1="-2" y1="25" x2="38" y2="-1" stroke="#D21034" stroke-width="4.6"/>
        ${sunRaysSvg(7.2, 6.2, 1.6, 3.2, 12, '#FFCE00', 0.7)}
        <circle cx="7.2" cy="6.2" r="1.9" fill="#FFCE00" stroke="#003580" stroke-width="0.4"/>
      `;

    case 'mozambique':
      return `
        <rect width="36" height="7" fill="#007168"/>
        <rect y="7" width="36" height="1.5" fill="#ffffff"/>
        <rect y="8.5" width="36" height="7" fill="#000000"/>
        <rect y="15.5" width="36" height="1.5" fill="#ffffff"/>
        <rect y="17" width="36" height="7" fill="#FCE100"/>
        <polygon points="0,0 16,12 0,24" fill="#D21034"/>
        <path d="${starPath(5.5, 12, 3.4)}" fill="#FCE100"/>
        <line x1="3.8" y1="10.3" x2="7.2" y2="13.7" stroke="#000000" stroke-width="0.9"/>
        <line x1="7.2" y1="10.3" x2="3.8" y2="13.7" stroke="#000000" stroke-width="0.9"/>
      `;

    case 'south_africa': {
      if (eraYear <= 1990) {
        // Unión Sudafricana / Sudáfrica (1928–1994): Orange-White-Blue with triple center emblems
        return `
          <rect width="36" height="8" fill="#FF6600"/>
          <rect y="8" width="36" height="8" fill="#ffffff"/>
          <rect y="16" width="36" height="8" fill="#002395"/>
          <rect x="12.5" y="10.5" width="3.2" height="2.4" fill="#012169" stroke="#C8102E" stroke-width="0.4"/>
          <rect x="16.8" y="9.8" width="2.4" height="4.2" fill="#ffffff" stroke="#FF6600" stroke-width="0.6"/>
          <rect x="20.3" y="10.5" width="3.2" height="2.4" fill="#007749" stroke="#C8102E" stroke-width="0.4"/>
        `;
      }
      // Sudáfrica Contemporánea (2026): Iconic Y-pall flag
      return `
        <rect width="36" height="12" fill="#E03C31"/>
        <rect y="12" width="36" height="12" fill="#001489"/>
        <path d="M0,0 L14,12 L36,12" stroke="#ffffff" stroke-width="7.6" fill="none"/>
        <path d="M0,24 L14,12 L36,12" stroke="#ffffff" stroke-width="7.6" fill="none"/>
        <polygon points="0,2 11.5,12 0,22" fill="#FFB81C"/>
        <polygon points="0,4.2 9,12 0,19.8" fill="#000000"/>
        <path d="M0,0 L14,12 L36,12" stroke="#007749" stroke-width="4.8" fill="none"/>
        <path d="M0,24 L14,12 L36,12" stroke="#007749" stroke-width="4.8" fill="none"/>
      `;
    }

    case 'madagascar':
      return `
        <rect width="12" height="24" fill="#ffffff"/>
        <rect x="12" width="24" height="12" fill="#FC3D32"/>
        <rect x="12" y="12" width="24" height="12" fill="#007E3A"/>
      `;

    // =========================================================================
    // ASIA Y OCEANÍA (30 países)
    // =========================================================================
    case 'turkey':
      return `
        <rect width="36" height="24" fill="#E30A17"/>
        <circle cx="14.2" cy="12" r="5.6" fill="#ffffff"/>
        <circle cx="15.8" cy="12" r="4.5" fill="#E30A17"/>
        <path d="${starPath(21.4, 12, 2.7, 1.05, 5, -18)}" fill="#ffffff"/>
      `;

    case 'syria': {
      if (eraYear === 1950) {
        // República Siria (1932–1958): Green-White-Black with 3 red stars
        return `
          <rect width="36" height="8" fill="#007A3D"/>
          <rect y="8" width="36" height="8" fill="#ffffff"/>
          <rect y="16" width="36" height="8" fill="#000000"/>
          <path d="${starPath(11, 12, 2.1)}" fill="#CE1126"/>
          <path d="${starPath(18, 12, 2.1)}" fill="#CE1126"/>
          <path d="${starPath(25, 12, 2.1)}" fill="#CE1126"/>
        `;
      }
      // Siria (1990, 2026): Red-White-Black with 2 green stars
      return `
        <rect width="36" height="8" fill="#CE1126"/>
        <rect y="8" width="36" height="8" fill="#ffffff"/>
        <rect y="16" width="36" height="8" fill="#000000"/>
        <path d="${starPath(13.5, 12, 2.3)}" fill="#007A3D"/>
        <path d="${starPath(22.5, 12, 2.3)}" fill="#007A3D"/>
      `;
    }

    case 'israel':
      return `
        <rect width="36" height="24" fill="#ffffff"/>
        <rect y="2.4" width="36" height="3.2" fill="#0038B8"/>
        <rect y="18.4" width="36" height="3.2" fill="#0038B8"/>
        <polygon points="18,7.3 22.1,14.4 13.9,14.4" fill="none" stroke="#0038B8" stroke-width="1.15"/>
        <polygon points="18,16.7 22.1,9.6 13.9,9.6" fill="none" stroke="#0038B8" stroke-width="1.15"/>
      `;

    case 'iraq': {
      if (eraYear <= 1950) {
        // Reino Hachemita de Irak (1921–1958): Black-White-Green with red trapezoid & 2 white stars
        return `
          <rect width="36" height="8" fill="#000000"/>
          <rect y="8" width="36" height="8" fill="#ffffff"/>
          <rect y="16" width="36" height="8" fill="#007A3D"/>
          <polygon points="0,0 12,6 12,18 0,24" fill="#CE1126"/>
          <circle cx="5.2" cy="9" r="1.35" fill="#ffffff"/>
          <circle cx="5.2" cy="15" r="1.35" fill="#ffffff"/>
        `;
      }
      if (eraYear === 1960) {
        // República de Irak (1959–1963): Vertical Black-White-Green with red star & yellow sun
        return `
          <rect width="12" height="24" fill="#000000"/>
          <rect x="12" width="12" height="24" fill="#ffffff"/>
          <rect x="24" width="12" height="24" fill="#007A3D"/>
          <path d="${starPath(18, 12, 4.4, 2.2, 8, 0)}" fill="#CE1126"/>
          <circle cx="18" cy="12" r="1.8" fill="#FCD116" stroke="#ffffff" stroke-width="0.4"/>
        `;
      }
      if (eraYear === 1990) {
        // Irak Baazista (1963–2004): Red-White-Black with 3 green stars
        return `
          <rect width="36" height="8" fill="#CE1126"/>
          <rect y="8" width="36" height="8" fill="#ffffff"/>
          <rect y="16" width="36" height="8" fill="#000000"/>
          <path d="${starPath(11, 12, 2.1)}" fill="#007A3D"/>
          <path d="${starPath(18, 12, 2.1)}" fill="#007A3D"/>
          <path d="${starPath(25, 12, 2.1)}" fill="#007A3D"/>
        `;
      }
      // Irak Contemporáneo (2026): Red-White-Black with green Kufic Takbir
      return `
        <rect width="36" height="8" fill="#CE1126"/>
        <rect y="8" width="36" height="8" fill="#ffffff"/>
        <rect y="16" width="36" height="8" fill="#000000"/>
        <path d="M12,13.5 H24 M13.5,10.5 V13.5 M16.5,10.2 V13.5 M19.5,10.2 V13.5 M22.5,10.5 V13.5" stroke="#007A3D" stroke-width="1.4" stroke-linecap="square"/>
      `;
    }

    case 'saudi_arabia':
      return `
        <rect width="36" height="24" fill="#006C35"/>
        <path d="M10,9.5 H26 M12,7.5 V11 M16,7 V11 M20,7.2 V11 M24,7.5 V11" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M11,15.5 H24.5" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round"/>
        <rect x="23.5" y="14.2" width="1.6" height="2.6" rx="0.5" fill="#ffffff"/>
      `;

    case 'yemen':
      return `
        <rect width="36" height="8" fill="#CE1126"/>
        <rect y="8" width="36" height="8" fill="#ffffff"/>
        <rect y="16" width="36" height="8" fill="#000000"/>
      `;

    case 'oman':
      return `
        <rect width="36" height="8" fill="#ffffff"/>
        <rect y="8" width="36" height="8" fill="#DB161B"/>
        <rect y="16" width="36" height="8" fill="#008000"/>
        <rect width="10" height="24" fill="#DB161B"/>
        <path d="M3,3.5 L7,7.5 M7,3.5 L3,7.5" stroke="#ffffff" stroke-width="1.1"/>
        <circle cx="5" cy="5.5" r="1" fill="#ffffff"/>
      `;

    case 'iran': {
      if (eraYear <= 1960) {
        // Irán Imperial / Persia (Dinastía Pahlaví): Green-White-Red with golden Lion and Sun
        return `
          <rect width="36" height="8" fill="#239F40"/>
          <rect y="8" width="36" height="8" fill="#ffffff"/>
          <rect y="16" width="36" height="8" fill="#DA0000"/>
          <circle cx="19" cy="11" r="2.2" fill="#FCD116"/>
          <ellipse cx="17.5" cy="12.6" rx="3.2" ry="1.8" fill="#D97706"/>
          <circle cx="15.2" cy="11.2" r="1.3" fill="#D97706"/>
          <line x1="14.2" y1="10" x2="17" y2="8.6" stroke="#FCD116" stroke-width="0.8"/>
        `;
      }
      // República Islámica de Irán (1990, 2026)
      return `
        <rect width="36" height="8" fill="#239F40"/>
        <rect y="8" width="36" height="8" fill="#ffffff"/>
        <rect y="16" width="36" height="8" fill="#DA0000"/>
        <line x1="0" y1="7.6" x2="36" y2="7.6" stroke="#ffffff" stroke-width="0.7" stroke-dasharray="1.5 1"/>
        <line x1="0" y1="16.4" x2="36" y2="16.4" stroke="#ffffff" stroke-width="0.7" stroke-dasharray="1.5 1"/>
        <circle cx="18" cy="12" r="2.7" fill="none" stroke="#DA0000" stroke-width="1.1"/>
        <line x1="18" y1="9" x2="18" y2="15" stroke="#DA0000" stroke-width="1.1"/>
      `;
    }

    case 'afghanistan':
      return `
        <rect width="12" height="24" fill="#000000"/>
        <rect x="12" width="12" height="24" fill="#D32011"/>
        <rect x="24" width="12" height="24" fill="#007A36"/>
        <circle cx="18" cy="12" r="3.4" fill="none" stroke="#ffffff" stroke-width="1"/>
        <path d="M16.4,13.5 V10.8 L18,9.6 L19.6,10.8 V13.5 Z" fill="#ffffff"/>
      `;

    case 'kazakhstan':
      return `
        <rect width="36" height="24" fill="#00AFCA"/>
        <rect x="1.5" y="1.5" width="2" height="21" fill="none" stroke="#FEC50C" stroke-width="1.1" stroke-dasharray="2 1.2"/>
        ${sunRaysSvg(19, 10.5, 2.4, 4.2, 16, '#FEC50C', 0.65)}
        <circle cx="19" cy="10.5" r="2.8" fill="#FEC50C"/>
        <path d="M13.5,14.5 Q19,17.2 24.5,14.5 Q19,15.6 13.5,14.5 Z" fill="#FEC50C"/>
      `;

    case 'uzbekistan':
      return `
        <rect width="36" height="7.5" fill="#0099B5"/>
        <rect y="7.5" width="36" height="0.8" fill="#CE1126"/>
        <rect y="8.3" width="36" height="7.4" fill="#ffffff"/>
        <rect y="15.7" width="36" height="0.8" fill="#CE1126"/>
        <rect y="16.5" width="36" height="7.5" fill="#1EB53A"/>
        <circle cx="6.2" cy="3.8" r="2.2" fill="#ffffff"/>
        <circle cx="7.1" cy="3.8" r="1.8" fill="#0099B5"/>
        <circle cx="10.5" cy="2.5" r="0.55" fill="#ffffff"/>
        <circle cx="12.2" cy="2.5" r="0.55" fill="#ffffff"/>
        <circle cx="10.5" cy="4.8" r="0.55" fill="#ffffff"/>
        <circle cx="12.2" cy="4.8" r="0.55" fill="#ffffff"/>
      `;

    case 'pakistan':
      return `
        <rect width="9" height="24" fill="#ffffff"/>
        <rect x="9" width="27" height="24" fill="#01411C"/>
        <circle cx="21.5" cy="12" r="5.5" fill="#ffffff"/>
        <circle cx="23.2" cy="10.6" r="4.6" fill="#01411C"/>
        <path d="${starPath(25.2, 8.8, 2.3, 0.9, 5, -35)}" fill="#ffffff"/>
      `;

    case 'india': {
      if (eraYear === 1939 || eraYear === 1942) {
        // Raj Británico (Imperio de la India 1939–1942): Red Ensign with Union Jack + Star of India
        return `
          <defs><clipPath id="uj_ind"><rect width="17" height="12"/></clipPath></defs>
          <rect width="36" height="24" fill="#CC1122"/>
          ${unionJackMarkup(17, 12, 'uj_ind')}
          ${sunRaysSvg(27, 13.5, 2.2, 4.6, 16, '#FCD116', 0.75)}
          <circle cx="27" cy="13.5" r="2.8" fill="#38bdf8" stroke="#FCD116" stroke-width="0.8"/>
          <path d="${starPath(27, 13.5, 1.8)}" fill="#ffffff"/>
        `;
      }
      // República de la India (1950, 1960, 1990, 2026): Saffron-White-Green with Ashoka Chakra
      return `
        <rect width="36" height="8" fill="#FF9933"/>
        <rect y="8" width="36" height="8" fill="#ffffff"/>
        <rect y="16" width="36" height="8" fill="#138808"/>
        <circle cx="18" cy="12" r="3.1" fill="none" stroke="#000080" stroke-width="0.85"/>
        ${sunRaysSvg(18, 12, 0.4, 3.0, 12, '#000080', 0.45)}
        <circle cx="18" cy="12" r="0.8" fill="#000080"/>
      `;
    }

    case 'nepal':
      return `
        <rect width="36" height="24" fill="#0f172a"/>
        <polygon points="4,1.5 26,11.5 11,11.5 27,22.5 4,22.5" fill="#DC143C" stroke="#003893" stroke-width="1.5" stroke-linejoin="round"/>
        <circle cx="10.5" cy="8.2" r="2.1" fill="#ffffff"/>
        <circle cx="11.2" cy="17.2" r="2.6" fill="#ffffff"/>
      `;

    case 'bangladesh':
      return `
        <rect width="36" height="24" fill="#006A4E"/>
        <circle cx="16.2" cy="12" r="6" fill="#F42A41"/>
      `;

    case 'myanmar': {
      if (eraYear <= 1990) {
        // Unión de Birmania (1948–2010): Red field with navy blue canton & white star/cog emblem
        return `
          <rect width="36" height="24" fill="#DA291C"/>
          <rect width="16" height="12" fill="#00205B"/>
          <circle cx="8" cy="6" r="3.4" fill="none" stroke="#ffffff" stroke-width="0.9" stroke-dasharray="1.4 0.8"/>
          <path d="${starPath(8, 6, 2.2)}" fill="#ffffff"/>
        `;
      }
      // Myanmar Contemporáneo (2026)
      return `
        <rect width="36" height="8" fill="#FECB00"/>
        <rect y="8" width="36" height="8" fill="#34B233"/>
        <rect y="16" width="36" height="8" fill="#EA2839"/>
        <path d="${starPath(18, 12, 6.2)}" fill="#ffffff"/>
      `;
    }

    case 'mongolia':
      return `
        <rect width="12" height="24" fill="#C4272F"/>
        <rect x="12" width="12" height="24" fill="#015197"/>
        <rect x="24" width="12" height="24" fill="#C4272F"/>
        <rect x="3.2" y="7.5" width="1.1" height="10.5" fill="#FFD900"/>
        <rect x="7.7" y="7.5" width="1.1" height="10.5" fill="#FFD900"/>
        <circle cx="6" cy="12.5" r="1.7" fill="#FFD900"/>
        <circle cx="6" cy="7.2" r="1.3" fill="#FFD900"/>
        <path d="M5,4.5 L6,2.8 L7,4.5 Z" fill="#FFD900"/>
      `;

    case 'china': {
      if (eraYear === 1939 || eraYear === 1942) {
        // República de China (1939, 1942): Blue Sky, White Sun, Whole Ground Red
        return `
          <rect width="36" height="24" fill="#FE0000"/>
          <rect width="18" height="12" fill="#000095"/>
          ${sunRaysSvg(9, 6, 2.1, 4.3, 12, '#ffffff', 0.9)}
          <circle cx="9" cy="6" r="2.5" fill="#ffffff" stroke="#000095" stroke-width="0.5"/>
        `;
      }
      // República Popular China (1950, 1960, 1990, 2026): 5 golden stars in upper-left canton
      return `
        <rect width="36" height="24" fill="#DE2910"/>
        <path d="${starPath(6, 6, 3.2)}" fill="#FFDE00"/>
        <path d="${starPath(11.2, 2.4, 1.15)}" fill="#FFDE00"/>
        <path d="${starPath(13, 4.6, 1.15)}" fill="#FFDE00"/>
        <path d="${starPath(13, 7.6, 1.15)}" fill="#FFDE00"/>
        <path d="${starPath(11.2, 9.8, 1.15)}" fill="#FFDE00"/>
      `;
    }

    case 'taiwan':
      return `
        <rect width="36" height="24" fill="#FE0000"/>
        <rect width="18" height="12" fill="#000095"/>
        ${sunRaysSvg(9, 6, 2.1, 4.3, 12, '#ffffff', 0.9)}
        <circle cx="9" cy="6" r="2.5" fill="#ffffff" stroke="#000095" stroke-width="0.5"/>
      `;

    case 'north_korea':
      return `
        <rect width="36" height="24" fill="#024FA2"/>
        <rect y="4" width="36" height="16" fill="#ffffff"/>
        <rect y="5.2" width="36" height="13.6" fill="#ED1C27"/>
        <circle cx="12.5" cy="12" r="4.6" fill="#ffffff"/>
        <path d="${starPath(12.5, 12, 4.1)}" fill="#ED1C27"/>
      `;

    case 'south_korea':
      return `
        <rect width="36" height="24" fill="#ffffff"/>
        <circle cx="18" cy="12" r="5.2" fill="#CD2E3A"/>
        <path d="M12.8,12 A5.2,5.2 0 0,0 23.2,12 A2.6,2.6 0 0,1 18,12 A2.6,2.6 0 0,0 12.8,12 Z" fill="#0047A0"/>
        <g stroke="#000000" stroke-width="1.15" stroke-linecap="round">
          <line x1="7.5" y1="6.5" x2="10.5" y2="3.5"/>
          <line x1="8.7" y1="7.7" x2="11.7" y2="4.7"/>
          <line x1="25.5" y1="3.5" x2="28.5" y2="6.5"/>
          <line x1="24.3" y1="4.7" x2="27.3" y2="7.7"/>
          <line x1="7.5" y1="17.5" x2="10.5" y2="20.5"/>
          <line x1="8.7" y1="16.3" x2="11.7" y2="19.3"/>
          <line x1="25.5" y1="20.5" x2="28.5" y2="17.5"/>
          <line x1="24.3" y1="19.3" x2="27.3" y2="16.3"/>
        </g>
      `;

    case 'japan': {
      if (eraYear === 1939 || eraYear === 1942) {
        // Imperio del Japón (1939, 1942): 16-Ray Rising Sun Flag (Kyokujitsuki)
        return `
          <defs><clipPath id="jp_clip"><rect width="36" height="24"/></clipPath></defs>
          <g clip-path="url(#jp_clip)">
            <rect width="36" height="24" fill="#ffffff"/>
            ${sunRaysSvg(14.5, 12, 1, 28, 16, '#BC002D', 1.65)}
            <circle cx="14.5" cy="12" r="5.4" fill="#BC002D"/>
          </g>
        `;
      }
      // Japón Contemporáneo (Hinomaru 1950, 1960, 1990, 2026)
      return `
        <rect width="36" height="24" fill="#ffffff"/>
        <circle cx="18" cy="12" r="6.4" fill="#BC002D"/>
      `;
    }

    case 'thailand':
      return `
        <rect width="36" height="24" fill="#A51931"/>
        <rect y="4" width="36" height="16" fill="#F4F5F8"/>
        <rect y="8" width="36" height="8" fill="#2D2A4A"/>
      `;

    case 'vietnam':
      return `
        <rect width="36" height="24" fill="#DA251D"/>
        <path d="${starPath(18, 12, 6.2)}" fill="#FFFF00"/>
      `;

    case 'malaysia': {
      let stripes = `<rect width="36" height="24" fill="#ffffff"/>`;
      const sh = 24 / 14;
      for (let i = 0; i < 14; i += 2) {
        stripes += `<rect y="${(i * sh).toFixed(2)}" width="36" height="${sh.toFixed(2)}" fill="#CC0001"/>`;
      }
      return `
        ${stripes}
        <rect width="18" height="${(sh * 8).toFixed(2)}" fill="#010066"/>
        <circle cx="7.4" cy="6.8" r="3.6" fill="#FFCC00"/>
        <circle cx="8.6" cy="6.8" r="2.9" fill="#010066"/>
        ${sunRaysSvg(12.2, 6.8, 0.8, 2.7, 14, '#FFCC00', 0.6)}
        <circle cx="12.2" cy="6.8" r="1.3" fill="#FFCC00"/>
      `;
    }

    case 'philippines':
      return `
        <rect width="36" height="12" fill="#0038A8"/>
        <rect y="12" width="36" height="12" fill="#CE1126"/>
        <polygon points="0,0 18,12 0,24" fill="#ffffff"/>
        ${sunRaysSvg(6.2, 12, 1.5, 3.2, 8, '#FCD116', 0.75)}
        <circle cx="6.2" cy="12" r="1.8" fill="#FCD116"/>
        <circle cx="2.2" cy="3.5" r="0.9" fill="#FCD116"/>
        <circle cx="2.2" cy="20.5" r="0.9" fill="#FCD116"/>
        <circle cx="14.2" cy="12" r="0.9" fill="#FCD116"/>
      `;

    case 'indonesia':
      return `
        <rect width="36" height="12" fill="#FF0000"/>
        <rect y="12" width="36" height="12" fill="#ffffff"/>
      `;

    case 'papua':
      return `
        <polygon points="0,0 36,0 36,24" fill="#CE1126"/>
        <polygon points="0,0 36,24 0,24" fill="#000000"/>
        <path d="M23,6 C25,5 28,7 27,10 C25,9 23,11 21,9 Z" fill="#FCD116"/>
        <circle cx="9" cy="12.5" r="1" fill="#ffffff"/>
        <circle cx="6.5" cy="15.5" r="1" fill="#ffffff"/>
        <circle cx="11.5" cy="15.5" r="1" fill="#ffffff"/>
        <circle cx="9" cy="19.5" r="1" fill="#ffffff"/>
      `;

    case 'australia':
      return `
        <defs><clipPath id="uj_aus"><rect width="18" height="12"/></clipPath></defs>
        <rect width="36" height="24" fill="#00008B"/>
        ${unionJackMarkup(18, 12, 'uj_aus')}
        <path d="${starPath(9, 18, 2.9, 1.2, 7)}" fill="#ffffff"/>
        <path d="${starPath(27, 5, 1.6)}" fill="#ffffff"/>
        <path d="${starPath(23.5, 10.5, 1.6)}" fill="#ffffff"/>
        <path d="${starPath(30.5, 9.5, 1.6)}" fill="#ffffff"/>
        <path d="${starPath(27, 18.5, 1.6)}" fill="#ffffff"/>
        <circle cx="28.8" cy="13.5" r="0.8" fill="#ffffff"/>
      `;

    case 'new_zealand':
      return `
        <defs><clipPath id="uj_nzl"><rect width="18" height="12"/></clipPath></defs>
        <rect width="36" height="24" fill="#00247D"/>
        ${unionJackMarkup(18, 12, 'uj_nzl')}
        <path d="${starPath(27, 5.2, 1.8)}" fill="#CC142B" stroke="#ffffff" stroke-width="0.45"/>
        <path d="${starPath(23.5, 11, 1.8)}" fill="#CC142B" stroke="#ffffff" stroke-width="0.45"/>
        <path d="${starPath(30.5, 10.2, 1.7)}" fill="#CC142B" stroke="#ffffff" stroke-width="0.45"/>
        <path d="${starPath(27, 18.5, 2.0)}" fill="#CC142B" stroke="#ffffff" stroke-width="0.45"/>
      `;

    default:
      return `
        <rect width="36" height="8" fill="#1d4ed8"/>
        <rect y="8" width="36" height="8" fill="#f8fafc"/>
        <rect y="16" width="36" height="8" fill="#dc2626"/>
      `;
  }
}

/**
 * Returns the complete `<svg>` markup string for a given country in a specific historical year.
 */
export function getHistoricalFlagSvg(
  countryId: string,
  eraYear: WcHistoricalYear = getActiveWorldEra()
): string {
  const sovId = resolveEraSovereign(countryId, eraYear);
  const key = `${eraYear}:${sovId}`;
  const cached = flagSvgCache.get(key);
  if (cached) return cached;

  const body = buildCountryFlagSvgBody(sovId, eraYear).trim();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 24" width="72" height="48">${body}</svg>`;
  flagSvgCache.set(key, svg);
  return svg;
}

/**
 * Returns an encoded `data:image/svg+xml;utf8,...` URI for rendering inside React `<img />` elements.
 */
export function getHistoricalFlagDataUri(
  countryId: string,
  eraYear: WcHistoricalYear = getActiveWorldEra()
): string {
  const sovId = resolveEraSovereign(countryId, eraYear);
  const key = `${eraYear}:${sovId}`;
  const cached = flagDataUriCache.get(key);
  if (cached) return cached;

  const svg = getHistoricalFlagSvg(sovId, eraYear);
  const uri = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  flagDataUriCache.set(key, uri);
  return uri;
}

/**
 * Returns a cached `HTMLImageElement` decoded from the authentic historical SVG flag,
 * ready for immediate 60fps `ctx.drawImage(...)` calls on the 2.5D Wargame Canvas.
 */
export function getHistoricalFlagImage(
  countryId: string,
  eraYear: WcHistoricalYear = getActiveWorldEra()
): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  const sovId = resolveEraSovereign(countryId, eraYear);
  const key = `${eraYear}:${sovId}`;
  let img = flagImageCache.get(key);
  if (!img) {
    img = new Image();
    img.src = getHistoricalFlagDataUri(sovId, eraYear);
    flagImageCache.set(key, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

/**
 * Prewarms all flag `HTMLImageElement` objects for a given historical year so canvas flags
 * appear instantaneously on the very first frame.
 */
export function prewarmEraFlagImages(
  countryIds: string[],
  eraYear: WcHistoricalYear = getActiveWorldEra()
): void {
  if (typeof Image === 'undefined') return;
  for (const cid of countryIds) {
    const sovId = resolveEraSovereign(cid, eraYear);
    const key = `${eraYear}:${sovId}`;
    if (!flagImageCache.has(key)) {
      const img = new Image();
      img.src = getHistoricalFlagDataUri(sovId, eraYear);
      flagImageCache.set(key, img);
    }
  }
}
