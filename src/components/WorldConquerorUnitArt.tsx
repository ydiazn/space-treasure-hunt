import React from 'react';
import type {
  WcAirOpType,
  WcFortificationType,
  WcGeneralId,
  WcTacticalRole,
  WcUnitType,
} from '../game/worldConqueror/worldConquerorData';
import pattonWw2Img from '../assets/images/commander_patton_ww2_1795836541752.jpg';
import zhukovWw2Img from '../assets/images/commander_zhukov_ww2_1795836540981.jpg';
import macarthurWw2Img from '../assets/images/commander_macarthur_ww2_1795836541560.jpg';
import konevWw2Img from '../assets/images/commander_konev_ww2_1795836540910.jpg';
import rommelWw2Img from '../assets/images/commander_rommel_ww2_1795836540123.jpg';
import montgomeryWw2Img from '../assets/images/commander_montgomery_ww2_1795836542400.jpg';
import guderianWw2Img from '../assets/images/commander_guderian_ww2_1795836540002.jpg';
import nimitzWw2Img from '../assets/images/commander_nimitz_ww2_1795836540828.jpg';

function makeCommanderSvgPortrait(opts: {
  bgTop: string;
  bgBottom: string;
  uniform: string;
  uniformDark: string;
  lapel: string;
  capColor: string;
  capBand: string;
  badgeColor: string;
  skin: string;
  skinShadow: string;
  hair: string;
  headgear: 'peaked' | 'beret' | 'helmet' | 'admiral' | 'fur' | 'kepi' | 'field_cap' | 'bare';
  mustache?: 'none' | 'thin' | 'full' | 'chevron' | 'handlebar' | 'goatee';
  glasses?: boolean;
  pipe?: boolean;
  medalColor: string;
}): string {
  const headgearSvg =
    opts.headgear === 'beret'
      ? `<path d="M18 26 C18 13 46 11 54 20 C56 23 52 28 48 28 L20 28 Z" fill="${opts.capColor}" stroke="#0f172a" stroke-width="1.2"/>
         <rect x="20" y="26" width="28" height="3.5" rx="1" fill="${opts.capBand}"/>
         <circle cx="28" cy="21" r="2.6" fill="${opts.badgeColor}"/>`
      : opts.headgear === 'helmet'
      ? `<path d="M17 29 C17 13 55 13 55 29 L57 31 L15 31 Z" fill="${opts.capColor}" stroke="#0f172a" stroke-width="1.3"/>
         <path d="M19 28 Q36 25 53 28" stroke="${opts.capBand}" stroke-width="2" fill="none"/>
         <circle cx="36" cy="21" r="2.5" fill="${opts.badgeColor}"/>`
      : opts.headgear === 'fur'
      ? `<path d="M18 29 C18 14 54 14 54 29 Z" fill="${opts.capColor}" stroke="#0f172a" stroke-width="1.2"/>
         <rect x="20" y="21" width="32" height="8" rx="3" fill="${opts.capBand}"/>
         <circle cx="36" cy="19" r="2.4" fill="${opts.badgeColor}"/>`
      : opts.headgear === 'kepi'
      ? `<path d="M21 25 L23 13 L49 13 L51 25 Z" fill="${opts.capColor}" stroke="#0f172a" stroke-width="1.1"/>
         <rect x="21" y="22.5" width="30" height="3.5" fill="${opts.capBand}"/>
         <path d="M21 26 Q36 30.5 51 26" stroke="#020617" stroke-width="2.8" fill="none"/>
         <circle cx="36" cy="18.5" r="2.2" fill="${opts.badgeColor}"/>`
      : opts.headgear === 'field_cap'
      ? `<path d="M19 26 Q36 14 53 26 L51 29 L21 29 Z" fill="${opts.capColor}" stroke="#0f172a" stroke-width="1.1"/>
         <path d="M22 27.5 Q36 31 50 27.5" stroke="#0f172a" stroke-width="2.2" fill="none"/>
         <circle cx="36" cy="21.5" r="2.2" fill="${opts.badgeColor}"/>`
      : opts.headgear === 'bare'
      ? `<path d="M22 27 C23 17 49 17 50 27 Q43 22 36 23 Q29 22 22 27 Z" fill="${opts.hair}"/>`
      : `<path d="M15 21 Q36 7 57 21 L53 28 L19 28 Z" fill="${opts.capColor}" stroke="#0f172a" stroke-width="1.1"/>
         <rect x="20" y="23.5" width="32" height="4.5" fill="${opts.capBand}"/>
         <path d="M19 27.5 Q36 32.5 53 27.5" stroke="#020617" stroke-width="3.2" fill="none"/>
         <circle cx="36" cy="18.5" r="3" fill="${opts.badgeColor}"/>
         <path d="M31 18.5 L41 18.5" stroke="${opts.badgeColor}" stroke-width="1.3"/>`;

  const mustacheSvg =
    opts.mustache === 'full'
      ? `<path d="M29 44 Q36 41.5 43 44 Q36 45.8 29 44 Z" fill="${opts.hair}"/>`
      : opts.mustache === 'handlebar'
      ? `<path d="M27.5 44.5 Q32 41.5 36 43.2 Q40 41.5 44.5 44.5" stroke="${opts.hair}" stroke-width="2.1" fill="none" stroke-linecap="round"/>`
      : opts.mustache === 'chevron'
      ? `<path d="M30 43.5 L36 42 L42 43.5 L41 44.8 L36 43.6 L31 44.8 Z" fill="${opts.hair}"/>`
      : opts.mustache === 'goatee'
      ? `<path d="M29.5 43.8 Q36 42 42.5 43.8" stroke="${opts.hair}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
         <path d="M32 47.2 Q36 51.5 40 47.2 Z" fill="${opts.hair}"/>`
      : opts.mustache === 'thin'
      ? `<path d="M30.5 43.8 Q36 42.5 41.5 43.8" stroke="${opts.hair}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`
      : '';

  const glassesSvg = opts.glasses
    ? `<circle cx="30" cy="35.5" r="4.2" fill="none" stroke="#e2e8f0" stroke-width="1.1"/>
       <circle cx="42" cy="35.5" r="4.2" fill="none" stroke="#e2e8f0" stroke-width="1.1"/>
       <line x1="34.2" y1="35.5" x2="37.8" y2="35.5" stroke="#e2e8f0" stroke-width="1.1"/>`
    : '';

  const pipeSvg = opts.pipe
    ? `<path d="M39 46 L49 51.5" stroke="#78350f" stroke-width="1.6" stroke-linecap="round"/>
       <rect x="47.5" y="49" width="3.6" height="4.2" rx="1" fill="#451a03"/>`
    : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${opts.bgTop}"/>
        <stop offset="100%" stop-color="${opts.bgBottom}"/>
      </linearGradient>
      <linearGradient id="uni" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${opts.uniform}"/>
        <stop offset="100%" stop-color="${opts.uniformDark}"/>
      </linearGradient>
      <radialGradient id="glow" cx="50%" cy="38%" r="60%">
        <stop offset="0%" stop-color="#fff7ed" stop-opacity="0.18"/>
        <stop offset="100%" stop-color="#020617" stop-opacity="0.55"/>
      </radialGradient>
    </defs>
    <rect width="72" height="72" fill="url(#bg)"/>
    <circle cx="36" cy="32" r="30" fill="url(#glow)"/>
    <path d="M6 72 C9 55 20 50 36 50 C52 50 63 55 66 72 Z" fill="url(#uni)" stroke="#020617" stroke-width="1.2"/>
    <path d="M28 50 L36 66 L44 50 Z" fill="#e2e8f0"/>
    <path d="M34 52 L36 67 L38 52 Z" fill="#0f172a"/>
    <path d="M24 50 L33 65 L28 50 Z" fill="${opts.lapel}"/>
    <path d="M48 50 L39 65 L44 50 Z" fill="${opts.lapel}"/>
    <rect x="11" y="53.5" width="11" height="4" rx="2" fill="${opts.badgeColor}" stroke="#0f172a" stroke-width="0.8"/>
    <rect x="50" y="53.5" width="11" height="4" rx="2" fill="${opts.badgeColor}" stroke="#0f172a" stroke-width="0.8"/>
    <rect x="43" y="59" width="10" height="3.2" rx="0.8" fill="${opts.medalColor}"/>
    <circle cx="36" cy="55" r="2.2" fill="${opts.badgeColor}"/>
    <rect x="30.5" y="44" width="11" height="9" rx="3" fill="${opts.skinShadow}"/>
    <ellipse cx="22.5" cy="36.5" rx="2.2" ry="3.8" fill="${opts.skinShadow}"/>
    <ellipse cx="49.5" cy="36.5" rx="2.2" ry="3.8" fill="${opts.skinShadow}"/>
    <ellipse cx="36" cy="36" rx="12.5" ry="14" fill="${opts.skin}"/>
    <path d="M24.5 37 C24.5 46 30 50 36 50 C42 50 47.5 46 47.5 37 C43.5 43.5 28.5 43.5 24.5 37 Z" fill="${opts.skinShadow}" opacity="0.65"/>
    <path d="M27 33 L33 33.8 M39 33.8 L45 33" stroke="${opts.hair}" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="30" cy="35.8" r="1.5" fill="#0f172a"/>
    <circle cx="42" cy="35.8" r="1.5" fill="#0f172a"/>
    <circle cx="29.5" cy="35.3" r="0.5" fill="#ffffff"/>
    <circle cx="41.5" cy="35.3" r="0.5" fill="#ffffff"/>
    <path d="M36 35.5 L34.8 40.8 L37.4 41.2" stroke="${opts.skinShadow}" stroke-width="1.4" fill="none" stroke-linecap="round"/>
    ${mustacheSvg}
    <path d="M31.5 45.8 Q36 47 40.5 45.8" stroke="#7c2d12" stroke-width="1.4" fill="none" stroke-linecap="round"/>
    ${glassesSvg}
    ${pipeSvg}
    ${headgearSvg}
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// Helper presets by national uniform theme for quick consistent authentic portraits
const P = {
  usaArmy: { bgTop: '#1e3a5f', bgBottom: '#081224', uniform: '#4d5d3b', uniformDark: '#262f1c', lapel: '#fbbf24', capColor: '#4d5d3b', capBand: '#262f1c', badgeColor: '#fbbf24', skin: '#ecb994', skinShadow: '#c88f67', medalColor: '#fbbf24' },
  usaNavy: { bgTop: '#0e4a6f', bgBottom: '#051828', uniform: '#1e3a5f', uniformDark: '#0d1b2f', lapel: '#38bdf8', capColor: '#f8fafc', capBand: '#0f172a', badgeColor: '#fbbf24', skin: '#eab896', skinShadow: '#c6906a', medalColor: '#38bdf8' },
  gerArmy: { bgTop: '#334155', bgBottom: '#0f172a', uniform: '#525b66', uniformDark: '#292e36', lapel: '#ef4444', capColor: '#47505a', capBand: '#1e293b', badgeColor: '#e2e8f0', skin: '#ecc0a0', skinShadow: '#c69270', medalColor: '#e2e8f0' },
  gerNavy: { bgTop: '#0c4a6e', bgBottom: '#061a29', uniform: '#172554', uniformDark: '#0b132b', lapel: '#38bdf8', capColor: '#f8fafc', capBand: '#0f172a', badgeColor: '#fbbf24', skin: '#e9bc99', skinShadow: '#c6926c', medalColor: '#38bdf8' },
  ussrArmy: { bgTop: '#581c2c', bgBottom: '#1a0910', uniform: '#4b5320', uniformDark: '#252a10', lapel: '#ef4444', capColor: '#4b5320', capBand: '#991b1b', badgeColor: '#fbbf24', skin: '#e8b795', skinShadow: '#c28c66', medalColor: '#ef4444' },
  ussrNavy: { bgTop: '#3b1c32', bgBottom: '#130816', uniform: '#1e293b', uniformDark: '#0f172a', lapel: '#ef4444', capColor: '#f8fafc', capBand: '#991b1b', badgeColor: '#fbbf24', skin: '#e4b491', skinShadow: '#bc8863', medalColor: '#ef4444' },
  ukArmy: { bgTop: '#2c3e2d', bgBottom: '#0e1710', uniform: '#6b6347', uniformDark: '#383322', lapel: '#38bdf8', capColor: '#5c543a', capBand: '#7f1d1d', badgeColor: '#fbbf24', skin: '#e7b591', skinShadow: '#c48b63', medalColor: '#38bdf8' },
  ukNavy: { bgTop: '#155e75', bgBottom: '#07222c', uniform: '#1e3a5f', uniformDark: '#0f1e33', lapel: '#22d3ee', capColor: '#f8fafc', capBand: '#0f172a', badgeColor: '#fbbf24', skin: '#e8b691', skinShadow: '#c48c64', medalColor: '#22d3ee' },
  fraArmy: { bgTop: '#1d3b6c', bgBottom: '#09152b', uniform: '#4f5a3f', uniformDark: '#282f20', lapel: '#3b82f6', capColor: '#1e3a8a', capBand: '#dc2626', badgeColor: '#fbbf24', skin: '#eab896', skinShadow: '#c28c68', medalColor: '#3b82f6' },
  itaArmy: { bgTop: '#14532d', bgBottom: '#071f12', uniform: '#626856', uniformDark: '#31352b', lapel: '#22c55e', capColor: '#4f5544', capBand: '#15803d', badgeColor: '#facc15', skin: '#dfad86', skinShadow: '#b47f59', medalColor: '#22c55e' },
  jpnArmy: { bgTop: '#5b1d28', bgBottom: '#1c080e', uniform: '#685f3c', uniformDark: '#36311d', lapel: '#f43f5e', capColor: '#685f3c', capBand: '#991b1b', badgeColor: '#facc15', skin: '#e7be93', skinShadow: '#be9165', medalColor: '#f43f5e' },
  jpnNavy: { bgTop: '#1e3a5f', bgBottom: '#0a1426', uniform: '#1e293b', uniformDark: '#0f172a', lapel: '#fb7185', capColor: '#f1f5f9', capBand: '#1e293b', badgeColor: '#fbbf24', skin: '#e5bc92', skinShadow: '#bc8f65', medalColor: '#fb7185' },
  chnArmy: { bgTop: '#5c241b', bgBottom: '#1d0b07', uniform: '#4f5e42', uniformDark: '#262f20', lapel: '#f97316', capColor: '#4f5e42', capBand: '#991b1b', badgeColor: '#fbbf24', skin: '#e6be94', skinShadow: '#be9166', medalColor: '#ef4444' },
  global: { bgTop: '#1f2937', bgBottom: '#090d14', uniform: '#4b5563', uniformDark: '#1f2937', lapel: '#22c55e', capColor: '#374151', capBand: '#111827', badgeColor: '#fbbf24', skin: '#dfb18c', skinShadow: '#b5845f', medalColor: '#f59e0b' },
};

const COMMANDER_FALLBACK_SVG = makeCommanderSvgPortrait({
  ...P.global,
  hair: '#475569',
  headgear: 'peaked',
  mustache: 'none',
});

export const COMMANDER_PORTRAIT_URLS: Record<WcGeneralId, string> = {
  patton: pattonWw2Img,
  zhukov: zhukovWw2Img,
  nimitz: nimitzWw2Img,
  manstein: '/generals/manstein.jpg',
  yamamoto: '/generals/yamamoto.jpg',
  marshall: '/generals/marshall.jpg',
  rommel: rommelWw2Img,
  macarthur: macarthurWw2Img,
  konev: konevWw2Img,
  eisenhower: '/generals/eisenhower.jpg',
  bradley: '/generals/bradley.jpg',
  de_gaulle: '/generals/de_gaulle.jpg',
  vasilevsky: '/generals/vasilevsky.jpg',
  yamashita: '/generals/yamashita.jpg',
  model: '/generals/model.jpg',
  rundstedt: '/generals/rundstedt.jpg',
  halsey: '/generals/halsey.jpg',
  spruance: '/generals/spruance.jpg',
  alexander: '/generals/alexander.jpg',
  vatutin: '/generals/vatutin.jpg',
  peng_dehuai: '/generals/peng_dehuai.jpg',
  montgomery: montgomeryWw2Img,
  guderian: guderianWw2Img,
  chuikov: '/generals/chuikov.jpg',
  leclerc: '/generals/leclerc.jpg',
  mannerheim: '/generals/mannerheim.jpg',
  govorov: '/generals/govorov.jpg',
  kesselring: '/generals/kesselring.jpg',
  voronov: '/generals/voronov.jpg',
  kuznetsov: '/generals/kuznetsov.jpg',
  clark: '/generals/clark.jpg',
  ridgway: '/generals/ridgway.jpg',
  king: '/generals/king.jpg',
  auckinleck: '/generals/auckinleck.jpg',
  mountbatten: '/generals/mountbatten.jpg',
  juin: '/generals/juin.jpg',
  de_lattre: '/generals/de_lattre.jpg',
  kuribayashi: '/generals/kuribayashi.jpg',
  nagumo: '/generals/nagumo.jpg',
  lin_biao: '/generals/lin_biao.jpg',
  rokossovsky: '/generals/rokossovsky.jpg',
  brooke: '/generals/brooke.jpg',
  cunningham: '/generals/cunningham.jpg',
  badoglio: '/generals/badoglio.jpg',
  messe: '/generals/messe.jpg',
  raeder: '/generals/raeder.jpg',
  paulus: '/generals/paulus.jpg',
  student: '/generals/student.jpg',
  timoshenko: '/generals/timoshenko.jpg',
  chernyakhovsky: '/generals/chernyakhovsky.jpg',
  stilwell: '/generals/stilwell.jpg',
  wainwright: '/generals/wainwright.jpg',
  wavell: '/generals/wavell.jpg',
  koenig: '/generals/koenig.jpg',
  tito: '/generals/tito.jpg',
  anders: '/generals/anders.jpg',
  giap: '/generals/giap.jpg',
  sun_liren: '/generals/sun_liren.jpg',
  slim: '/generals/slim.jpg',
  donitz: '/generals/donitz.jpg',
  graziani: '/generals/graziani.jpg',
  imamura: '/generals/imamura.jpg',
  koga: '/generals/koga.jpg',
  xue_yue: '/generals/xue_yue.jpg',
  crerar: '/generals/crerar.jpg',
  blamey: '/generals/blamey.jpg',
  mascarenhas: '/generals/mascarenhas.jpg',
  antonescu: '/generals/antonescu.jpg',
  cariappa: '/generals/cariappa.jpg',
  nasser: '/generals/nasser.jpg',
};

export const COMMANDER_ERA_YEARS: Record<WcGeneralId, string> = {
  patton: '1944',
  zhukov: '1945',
  nimitz: '1944',
  manstein: '1943',
  yamamoto: '1942',
  marshall: '1945',
  rommel: '1942',
  macarthur: '1944',
  konev: '1944',
  eisenhower: '1944',
  bradley: '1944',
  de_gaulle: '1944',
  vasilevsky: '1945',
  yamashita: '1942',
  model: '1944',
  rundstedt: '1944',
  halsey: '1944',
  spruance: '1942',
  alexander: '1944',
  vatutin: '1943',
  peng_dehuai: '1950',
  montgomery: '1943',
  guderian: '1941',
  chuikov: '1943',
  leclerc: '1944',
  mannerheim: '1941',
  govorov: '1944',
  kesselring: '1944',
  voronov: '1943',
  kuznetsov: '1942',
  clark: '1944',
  ridgway: '1951',
  king: '1943',
  auckinleck: '1942',
  mountbatten: '1944',
  juin: '1944',
  de_lattre: '1945',
  kuribayashi: '1945',
  nagumo: '1942',
  lin_biao: '1948',
  rokossovsky: '1944',
  brooke: '1943',
  cunningham: '1941',
  badoglio: '1940',
  messe: '1943',
  raeder: '1941',
  paulus: '1942',
  student: '1941',
  timoshenko: '1941',
  chernyakhovsky: '1944',
  stilwell: '1943',
  wainwright: '1942',
  wavell: '1941',
  koenig: '1942',
  tito: '1944',
  anders: '1944',
  giap: '1954',
  sun_liren: '1944',
  slim: '1944',
  donitz: '1943',
  graziani: '1940',
  imamura: '1942',
  koga: '1943',
  xue_yue: '1941',
  crerar: '1944',
  blamey: '1942',
  mascarenhas: '1945',
  antonescu: '1941',
  cariappa: '1945',
  nasser: '1956',
};

export type WcCatalogGroupId =
  | 'infantry'
  | 'armor'
  | 'artillery'
  | 'aviation'
  | 'ordnance'
  | 'naval'
  | 'fortifications';

export const WC_TACTICAL_ROLES: Array<{
  id: WcTacticalRole;
  label: string;
  sublabel?: string;
  accent: string;
  description: string;
}> = [
  {
    id: 'areaDamage',
    label: 'Alto Daño en Área',
    accent: '#ef4444',
    description: 'Explosión expansiva que daña enemigos en hexágonos adyacentes.',
  },
  {
    id: 'longRange',
    label: 'Largo Alcance',
    accent: '#f87171',
    description: 'Ataca a distancia (2–8 hex) sin recibir contraataque enemigo.',
  },
  {
    id: 'airStrike',
    label: 'Ataque Aéreo',
    accent: '#38bdf8',
    description: 'Despega desde ciudades con Aeródromo (✈) sobre cualquier frente.',
  },
  {
    id: 'antiArmor',
    label: 'Antiblindaje',
    sublabel: '(Tanques)',
    accent: '#f59e0b',
    description: 'Bonificación de daño penetrante contra tanques y blindados.',
  },
  {
    id: 'antiInfantry',
    label: 'Antipersonal',
    sublabel: '(Infantería)',
    accent: '#facc15',
    description: 'Bonificación de supresión contra escuadrones de infantería.',
  },
  {
    id: 'support',
    label: 'Apoyo Estratégico',
    accent: '#4ade80',
    description: 'Refuerzos aéreos, curación en campaña o despliegue táctico.',
  },
];

/** Golden star rating row matching the military unit card aesthetic */
export const StarRatingRow: React.FC<{ stars: 2 | 3 | 4; className?: string }> = ({
  stars,
  className = '',
}) => (
  <span
    className={`inline-flex items-center justify-center gap-0.5 ${className}`}
    aria-label={`${stars} estrellas`}
  >
    {Array.from({ length: stars }).map((_, i) => (
      <svg key={i} viewBox="0 0 16 16" className="w-3 h-3 shrink-0 drop-shadow-sm" aria-hidden="true">
        <path
          d="M8 1.2 L10.1 5.5 L14.8 6.1 L11.4 9.4 L12.2 14.1 L8 11.9 L3.8 14.1 L4.6 9.4 L1.2 6.1 L5.9 5.5 Z"
          fill="#facc15"
          stroke="#92400e"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
      </svg>
    ))}
  </span>
);

/** Crisp golden military emblem for category headers */
export const UnitCategoryIconSvg: React.FC<{ group: WcCatalogGroupId; className?: string }> = ({
  group,
  className = 'w-5 h-5',
}) => (
  <svg viewBox="0 0 28 28" className={`${className} shrink-0`} aria-hidden="true">
    {group === 'infantry' && (
      <g fill="#facc15" stroke="#92400e" strokeWidth="0.8">
        <circle cx="9.5" cy="8.5" r="2.7" />
        <path d="M5.5 21 L6.6 12.5 L12.4 12.5 L13.5 21 Z" />
        <circle cx="18.8" cy="9.2" r="2.5" />
        <path d="M15.2 21 L16.2 13.2 L21.4 13.2 L22.4 21 Z" />
        <line x1="11" y1="16" x2="22" y2="6.5" stroke="#fef08a" strokeWidth="1.9" strokeLinecap="round" />
      </g>
    )}
    {group === 'armor' && (
      <g fill="#facc15" stroke="#92400e" strokeWidth="0.8">
        <rect x="3" y="16.5" width="21" height="5.5" rx="2.7" />
        <polygon points="5,16.5 22.5,16.5 20.5,12 7,12" />
        <rect x="9" y="8" width="9.5" height="4.5" rx="1.6" />
        <line x1="18" y1="10" x2="26" y2="8.8" stroke="#facc15" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    )}
    {group === 'artillery' && (
      <g fill="#facc15" stroke="#92400e" strokeWidth="0.8">
        <line x1="12" y1="17" x2="3.5" y2="21.5" stroke="#facc15" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="10.5" y1="14.5" x2="24.5" y2="6" stroke="#facc15" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="13.5" cy="18" r="4.6" fill="#facc15" stroke="#92400e" strokeWidth="1.2" />
        <circle cx="13.5" cy="18" r="1.8" fill="#1e293b" stroke="none" />
      </g>
    )}
    {group === 'aviation' && (
      <g fill="#facc15" stroke="#92400e" strokeWidth="0.8" strokeLinejoin="round">
        <path d="M24.5 7 L16 12.5 L6 8.5 L4 10.5 L11.8 15.2 L9.5 19.5 L6 19 L4.8 20.6 L9.8 21.8 L11.5 25 L13.1 23.8 L12.5 20.5 L16.8 18 L21.2 24.2 L23.2 22.2 L19.4 13.5 Z" />
      </g>
    )}
    {group === 'ordnance' && (
      <g fill="#facc15" stroke="#92400e" strokeWidth="0.9">
        <g transform="rotate(-40 14 14)">
          <rect x="7" y="10" width="13" height="8" rx="4" />
          <polygon points="4,9 8,11.5 8,16.5 4,19" />
          <line x1="15.5" y1="10.3" x2="15.5" y2="17.7" stroke="#92400e" strokeWidth="1.5" />
        </g>
      </g>
    )}
    {group === 'naval' && (
      <g fill="none" stroke="#38bdf8" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="14" cy="6.5" r="2.3" />
        <line x1="14" y1="9" x2="14" y2="22" />
        <line x1="9" y1="12.5" x2="19" y2="12.5" />
        <path d="M6.5 17.5 C7.5 22 11 23.5 14 23.5 C17 23.5 20.5 22 21.5 17.5" />
      </g>
    )}
    {group === 'fortifications' && (
      <g fill="#facc15" stroke="#92400e" strokeWidth="0.9" strokeLinejoin="round">
        <path d="M4 21 L6 12 L9 12 L9 9.5 L12 9.5 L12 12 L16 12 L16 9.5 L19 9.5 L19 12 L22 12 L24 21 Z" />
        <rect x="8.5" y="14.5" width="11" height="2.4" rx="1" fill="#0f172a" stroke="none" />
        <line x1="16" y1="15.7" x2="25.5" y2="11" stroke="#fef08a" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    )}
  </svg>
);

/** Crisp tactical role icon for the "Roles y Ventajas" legend bar */
export const TacticalRoleIconSvg: React.FC<{ role: WcTacticalRole; className?: string }> = ({
  role,
  className = 'w-6 h-6',
}) => (
  <svg viewBox="0 0 28 28" className={`${className} shrink-0`} aria-hidden="true">
    {role === 'areaDamage' && (
      <g>
        <path
          d="M14 2.5 L16.6 9.5 L23.8 6.5 L19.4 13 L25.5 17.2 L18.2 18.2 L19.5 25 L14 20 L8.5 25 L9.8 18.2 L2.5 17.2 L8.6 13 L4.2 6.5 L11.4 9.5 Z"
          fill="#ef4444"
          stroke="#fca5a5"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        <path
          d="M14 8.5 L15.8 13 L20.2 12.2 L16.8 15.8 L18.2 20 L14 17.5 L9.8 20 L11.2 15.8 L7.8 12.2 L12.2 13 Z"
          fill="#fde047"
        />
      </g>
    )}
    {role === 'longRange' && (
      <g fill="none" stroke="#f87171" strokeWidth="2.1" strokeLinecap="round">
        <circle cx="14" cy="14" r="7.5" />
        <circle cx="14" cy="14" r="2.2" fill="#f87171" stroke="none" />
        <line x1="14" y1="3" x2="14" y2="8.2" />
        <line x1="14" y1="19.8" x2="14" y2="25" />
        <line x1="3" y1="14" x2="8.2" y2="14" />
        <line x1="19.8" y1="14" x2="25" y2="14" />
      </g>
    )}
    {role === 'airStrike' && (
      <g fill="#e0f2fe" stroke="#38bdf8" strokeWidth="0.9" strokeLinejoin="round">
        <path d="M2.5 9.5 L12.2 11.5 L14 15.2 L15.8 11.5 L25.5 9.5 L23 14.5 L16.2 16 L14 22.5 L11.8 16 L5 14.5 Z" />
      </g>
    )}
    {role === 'antiArmor' && (
      <g>
        <path
          d="M14 3.2 L22.5 6.8 V14.2 C22.5 19.6 18.8 23.3 14 25 C9.2 23.3 5.5 19.6 5.5 14.2 V6.8 Z"
          fill="#f59e0b"
          stroke="#fef08a"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M14 6.5 L19.4 8.9 V13.8 C19.4 17.6 17 20.3 14 21.6 Z"
          fill="#d97706"
        />
      </g>
    )}
    {role === 'antiInfantry' && (
      <g fill="#facc15" stroke="#92400e" strokeWidth="0.7">
        <circle cx="8" cy="10.2" r="2.6" />
        <path d="M3.8 21 C4.2 16.5 6 14.5 8 14.5 C10 14.5 11.8 16.5 12.2 21 Z" />
        <circle cx="20" cy="10.2" r="2.6" />
        <path d="M15.8 21 C16.2 16.5 18 14.5 20 14.5 C22 14.5 23.8 16.5 24.2 21 Z" />
        <circle cx="14" cy="8.5" r="3.1" fill="#fde047" />
        <path d="M9 22 C9.5 16.2 11.5 13.8 14 13.8 C16.5 13.8 18.5 16.2 19 22 Z" fill="#fde047" />
      </g>
    )}
    {role === 'support' && (
      <g>
        <path
          d="M5 12.5 C5 6.8 9.2 3.8 14 3.8 C18.8 3.8 23 6.8 23 12.5 Z"
          fill="#22c55e"
          stroke="#bbf7d0"
          strokeWidth="1"
        />
        <line x1="7" y1="12.5" x2="12.2" y2="18.5" stroke="#bbf7d0" strokeWidth="1" />
        <line x1="14" y1="12.5" x2="14" y2="18.5" stroke="#bbf7d0" strokeWidth="1" />
        <line x1="21" y1="12.5" x2="15.8" y2="18.5" stroke="#bbf7d0" strokeWidth="1" />
        <rect x="10.2" y="18.2" width="7.6" height="6.2" rx="1.2" fill="#4ade80" stroke="#14532d" strokeWidth="1" />
        <path d="M14 19.6 V23 M12.3 21.3 H15.7" stroke="#052e16" strokeWidth="1.4" strokeLinecap="round" />
      </g>
    )}
  </svg>
);

/** High-detail illustrated military unit showcase card graphic (116x64) for all 20 units (Levels 1–5) */
export const UnitShowcaseSvg: React.FC<{ type: WcUnitType; className?: string }> = ({
  type,
  className = 'w-24 h-14',
}) => (
  <svg viewBox="0 0 116 64" className={`${className} shrink-0 drop-shadow-md`} aria-hidden="true">
    {/* Soft elliptical ground shadow */}
    <ellipse cx="58" cy="54.5" rx="38" ry="6" fill="rgba(2, 6, 23, 0.55)" />

    {/* ===== INFANTERÍA NV.1: MILICIA / NV.2: INF. LIGERA / NV.3: INF. ASALTO ===== */}
    {(type === 'militia' || type === 'infantry' || type === 'assault_infantry') && (
      <g>
        {(type === 'militia'
          ? [
              { x: 40, y: 14, sc: 0.92 },
              { x: 75, y: 14, sc: 0.96 },
            ]
          : [
              { x: 30, y: 12, sc: 0.92 },
              { x: 84, y: 12, sc: 0.92 },
              { x: 57, y: 15, sc: 1.05 },
            ]
        ).map((s, idx) => (
          <g key={idx} transform={`translate(${s.x}, ${s.y}) scale(${s.sc})`}>
            {/* Boots & legs */}
            <rect x="-5.5" y="25" width="4.4" height="12" rx="1.5" fill="#334155" stroke="#0f172a" strokeWidth="1" />
            <rect x="1.2" y="25" width="4.4" height="12" rx="1.5" fill="#334155" stroke="#0f172a" strokeWidth="1" />
            {/* Combat tunic */}
            <rect
              x="-7"
              y="12"
              width="14"
              height="15"
              rx="3"
              fill={type === 'militia' ? '#6b7280' : type === 'assault_infantry' ? '#3f6212' : '#4d7c4a'}
              stroke="#0f172a"
              strokeWidth="1.2"
            />
            <rect x="-7" y="21" width="14" height="2.4" fill="#78350f" />
            <rect x="-4.5" y="13.5" width="9" height="4" rx="1" fill="#84cc16" opacity="0.45" />
            {/* Face & steel helmet / garrison cap */}
            <circle cx="0" cy="7.5" r="4.8" fill="#e6b89c" stroke="#0f172a" strokeWidth="1" />
            <path
              d="M-6.2 6.8 C-6.2 1.2 6.2 1.2 6.2 6.8 Z"
              fill={type === 'militia' ? '#475569' : type === 'assault_infantry' ? '#365314' : '#5e8c56'}
              stroke="#0f172a"
              strokeWidth="1.1"
            />
            {type === 'assault_infantry' && (
              <rect x="-4" y="4.2" width="8" height="2" rx="0.7" fill="#38bdf8" stroke="#0f172a" strokeWidth="0.6" />
            )}
            {/* Weapon (Rifle or SMG with drum mag) */}
            <line x1="-2" y1="20" x2="13.5" y2="7" stroke="#1e293b" strokeWidth="3.2" strokeLinecap="round" />
            <line x1="-1" y1="19.2" x2="12.5" y2="7.8" stroke="#cbd5e1" strokeWidth="1.4" strokeLinecap="round" />
            {type === 'assault_infantry' && (
              <circle cx="4.5" cy="14.5" r="2.6" fill="#0f172a" stroke="#facc15" strokeWidth="0.8" />
            )}
          </g>
        ))}
      </g>
    )}

    {/* ===== INFANTERÍA NV.4: MECANIZADA ===== */}
    {type === 'mech_infantry' && (
      <g>
        {/* Armored APC */}
        <polygon
          points="18,44 23,24 76,23 96,33 93,45"
          fill="#557a52"
          stroke="#0f172a"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <polygon
          points="25,26 74,25 87,32 24,32"
          fill="#769e6e"
        />
        <polygon points="73,27 86,33 73,33" fill="#0f172a" />
        <rect x="31" y="31" width="7" height="3" rx="0.8" fill="#0f172a" />
        <rect x="44" y="31" width="7" height="3" rx="0.8" fill="#0f172a" />
        <rect x="57" y="31" width="7" height="3" rx="0.8" fill="#0f172a" />
        {/* Roof turret + autocannon */}
        <rect
          x="41"
          y="14.5"
          width="22"
          height="9.5"
          rx="2.2"
          fill="#648c5d"
          stroke="#0f172a"
          strokeWidth="1.4"
        />
        <line x1="63" y1="19" x2="94" y2="14.5" stroke="#0f172a" strokeWidth="4.2" strokeLinecap="round" />
        <line x1="63" y1="19" x2="94" y2="14.5" stroke="#cbd5e1" strokeWidth="2.1" strokeLinecap="round" />
        {/* Wheels */}
        {[30, 48, 66, 83].map((wx) => (
          <g key={wx}>
            <circle cx={wx} cy="46.5" r="7" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
            <circle cx={wx} cy="46.5" r="3.8" fill="#64748b" />
            <circle cx={wx} cy="46.5" r="1.5" fill="#e2e8f0" />
          </g>
        ))}
        <circle cx="52" cy="38.5" r="3.2" fill="#f8fafc" />
        <circle cx="52" cy="38.5" r="1.5" fill="#2563eb" />
      </g>
    )}

    {/* ===== INFANTERÍA NV.5: COMANDOS DE ÉLITE ===== */}
    {type === 'commando' && (
      <g>
        {[
          { x: 31, y: 12, sc: 0.94 },
          { x: 85, y: 12, sc: 0.94 },
          { x: 58, y: 14, sc: 1.08 },
        ].map((s, idx) => (
          <g key={idx} transform={`translate(${s.x}, ${s.y}) scale(${s.sc})`}>
            <rect x="-5.5" y="25" width="4.4" height="12" rx="1.5" fill="#1e293b" stroke="#020617" strokeWidth="1" />
            <rect x="1.2" y="25" width="4.4" height="12" rx="1.5" fill="#1e293b" stroke="#020617" strokeWidth="1" />
            {/* Tactical armor vest */}
            <rect
              x="-7.5"
              y="11.5"
              width="15"
              height="15.5"
              rx="3"
              fill="#273549"
              stroke="#020617"
              strokeWidth="1.2"
            />
            <rect
              x="-5"
              y="13.5"
              width="10"
              height="9"
              rx="1.5"
              fill="#3b4d63"
            />
            <rect x="-7" y="21" width="14" height="2.4" fill="#d97706" />
            {/* Face, tactical visor & beret */}
            <circle cx="0" cy="7.5" r="4.8" fill="#e6b89c" stroke="#020617" strokeWidth="1" />
            <rect
              x="-4.4"
              y="5.6"
              width="8.8"
              height="2.6"
              rx="1"
              fill="#38bdf8"
              stroke="#0f172a"
              strokeWidth="0.7"
            />
            <ellipse
              cx="0.6"
              cy="3.5"
              rx="6.5"
              ry="2.8"
              fill="#dc2626"
              stroke="#020617"
              strokeWidth="1"
            />
            <circle cx="-1.5" cy="3.2" r="1.2" fill="#facc15" />
            {/* Tactical rifle */}
            <line x1="-2.5" y1="20" x2="15.5" y2="7" stroke="#020617" strokeWidth="3.8" strokeLinecap="round" />
            <line
              x1="-1.5"
              y1="19.3"
              x2="15"
              y2="7.5"
              stroke="#94a3b8"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <rect x="3" y="11" width="4.5" height="2" rx="0.5" fill="#facc15" transform="rotate(-37 5 12)" />
          </g>
        ))}
      </g>
    )}

    {/* ===== TANQUES NV.1: AUTO BLINDADO 8x8 ===== */}
    {type === 'armored_car' && (
      <g>
        {/* Wheeled 8x8 recon hull */}
        <polygon
          points="20,42 26,28 84,27 94,35 90,42"
          fill="#6b8e3f"
          stroke="#0f172a"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <polygon points="27,29 82,28 89,33 24,33" fill="#95b85d" />
        {/* Recon turret + 20mm autocannon + antenna */}
        <line x1="34" y1="28" x2="31" y2="9" stroke="#cbd5e1" strokeWidth="1.2" />
        <rect x="42" y="17" width="24" height="11" rx="4.5" fill="#7da34a" stroke="#0f172a" strokeWidth="1.5" />
        <line x1="66" y1="22" x2="98" y2="18" stroke="#0f172a" strokeWidth="4.4" strokeLinecap="round" />
        <line x1="66" y1="22" x2="98" y2="18" stroke="#cbd5e1" strokeWidth="2.1" strokeLinecap="round" />
        {[28, 46, 64, 82].map((wx) => (
          <g key={wx}>
            <circle cx={wx} cy="45.5" r="6.8" fill="#0f172a" stroke="#334155" strokeWidth="1.4" />
            <circle cx={wx} cy="45.5" r="3.4" fill="#84a955" />
            <circle cx={wx} cy="45.5" r="1.4" fill="#ecfccb" />
          </g>
        ))}
      </g>
    )}

    {/* ===== TANQUES NV.2: TANQUE LIGERO ===== */}
    {type === 'light_tank' && (
      <g>
        <rect x="20" y="38" width="70" height="14" rx="7" fill="#1e293b" stroke="#020617" strokeWidth="1.8" />
        {[29, 41, 53, 65, 77].map((wx) => (
          <g key={wx}>
            <circle cx={wx} cy="45" r="4.6" fill="#6d8f4e" stroke="#0f172a" strokeWidth="1.1" />
            <circle cx={wx} cy="45" r="1.8" fill="#d9f99d" />
          </g>
        ))}
        <polygon
          points="18,40 92,40 85,29 27,29"
          fill="#6b8e3f"
          stroke="#0f172a"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <polygon points="27,29 85,29 80,33 24,33" fill="#8fb359" />
        <rect x="37" y="16" width="32" height="14" rx="6.5" fill="#7da34a" stroke="#0f172a" strokeWidth="1.5" />
        <rect x="42" y="17.5" width="20" height="4" rx="2" fill="#a3c967" />
        <ellipse cx="47" cy="15.5" rx="5.5" ry="2.3" fill="#5b7a34" stroke="#0f172a" strokeWidth="1" />
        <line x1="68" y1="22.5" x2="103" y2="17.5" stroke="#0f172a" strokeWidth="5.2" strokeLinecap="round" />
        <line x1="68" y1="22.5" x2="103" y2="17.5" stroke="#9ec464" strokeWidth="2.8" strokeLinecap="round" />
        <rect x="100" y="15" width="6" height="5" rx="1" fill="#475569" stroke="#0f172a" strokeWidth="1" transform="rotate(-8 103 17.5)" />
      </g>
    )}

    {/* ===== TANQUES NV.3: TANQUE MEDIO / NV.4: CAZACARROS PESADO ===== */}
    {(type === 'tank' || type === 'tank_destroyer') && (
      <g>
        <rect x="16" y="38.5" width="76" height="15" rx="7.2" fill="#1e293b" stroke="#020617" strokeWidth="1.8" />
        {[25, 36, 47, 58, 69, 80].map((wx) => (
          <g key={wx}>
            <circle cx={wx} cy="46" r="4.8" fill="#64748b" stroke="#0f172a" strokeWidth="1.1" />
            <circle cx={wx} cy="46" r="1.9" fill="#e2e8f0" />
          </g>
        ))}
        <polygon
          points="14,40 94,40 87,27.5 23,27.5"
          fill={type === 'tank_destroyer' ? '#4b5563' : '#64748b'}
          stroke="#0f172a"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <polygon points="23,27.5 87,27.5 82,32 20,32" fill="#94a3b8" />
        <polygon
          points={
            type === 'tank_destroyer'
              ? '26,28 78,28 70,15 32,15'
              : '34,28 71,28 67,14.5 39,14.5'
          }
          fill={type === 'tank_destroyer' ? '#6b7280' : '#7c8ea3'}
          stroke="#0f172a"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <rect x="41" y="15.8" width="23" height="3.5" rx="1.4" fill="#cbd5e1" />
        <rect x="46" y="20" width="7" height="4.5" rx="0.8" fill="#0f172a" />
        <line x1="49.5" y1="20.7" x2="49.5" y2="23.8" stroke="#f8fafc" strokeWidth="1.3" />
        <line x1="47.2" y1="22.2" x2="51.8" y2="22.2" stroke="#f8fafc" strokeWidth="1.3" />
        <line
          x1={type === 'tank_destroyer' ? '74' : '69'}
          y1="21"
          x2="110"
          y2="14.5"
          stroke="#0f172a"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <line
          x1={type === 'tank_destroyer' ? '74' : '69'}
          y1="21"
          x2="110"
          y2="14.5"
          stroke="#cbd5e1"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <rect x="104" y="12" width="7" height="5.5" rx="1" fill="#334155" stroke="#0f172a" strokeWidth="1" transform="rotate(-8 107 15.5)" />
      </g>
    )}

    {/* ===== TANQUES NV.5: TANQUE PESADO ===== */}
    {type === 'heavy_tank' && (
      <g>
        {/* Wide armored tracks */}
        <rect x="10" y="38" width="88" height="16.5" rx="7.5" fill="#1e293b" stroke="#020617" strokeWidth="2" />
        {[19, 30, 41, 52, 63, 74, 85].map((wx) => (
          <g key={wx}>
            <circle
              cx={wx}
              cy="46.5"
              r="5.1"
              fill="#786842"
              stroke="#0f172a"
              strokeWidth="1.1"
            />
            <circle cx={wx} cy="46.5" r="2" fill="#fde047" />
          </g>
        ))}
        {/* Wide heavy hull + side skirts */}
        <polygon
          points="8,40.5 100,40.5 92,25.5 17,25.5"
          fill="#c49a45"
          stroke="#0f172a"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <polygon points="24,26 35,26 28,40 17,40" fill="#3f6212" opacity="0.75" />
        <polygon points="50,26 63,26 57,40 44,40" fill="#1e293b" opacity="0.55" />
        <line x1="14" y1="36.5" x2="94" y2="36.5" stroke="#fde047" strokeWidth="1.8" opacity="0.85" />
        {/* Massive turret */}
        <polygon
          points="28,27 77,27 73,11.5 33,11.5"
          fill="#d4ab53"
          stroke="#0f172a"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        {/* Main heavy cannon barrel */}
        <line x1="73" y1="18" x2="112" y2="11" stroke="#0f172a" strokeWidth="6.8" strokeLinecap="round" />
        <line x1="73" y1="18" x2="112" y2="11" stroke="#fde047" strokeWidth="3.2" strokeLinecap="round" />
        <rect x="106" y="7.8" width="8.2" height="6.8" rx="1.2" fill="#334155" stroke="#0f172a" strokeWidth="1.1" transform="rotate(-10 109.5 12.2)" />
      </g>
    )}

    {/* ===== ARTILLERÍA NV.1: MORTERO PESADO DE TRINCHERA ===== */}
    {type === 'mortar_team' && (
      <g>
        {/* Sandbag emplacement */}
        <ellipse cx="76" cy="48" rx="14" ry="6" fill="#b69f74" stroke="#3f3422" strokeWidth="1.3" />
        <ellipse cx="90" cy="44" rx="11" ry="5.5" fill="#c7b289" stroke="#3f3422" strokeWidth="1.3" />
        <ellipse cx="62" cy="51" rx="12" ry="5" fill="#a89066" stroke="#3f3422" strokeWidth="1.3" />
        {/* Steel baseplate & bipod */}
        <ellipse cx="44" cy="49" rx="13" ry="5" fill="#334155" stroke="#0f172a" strokeWidth="1.4" />
        <line x1="62" y1="27" x2="54" y2="50" stroke="#475569" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="62" y1="27" x2="72" y2="48" stroke="#64748b" strokeWidth="3.5" strokeLinecap="round" />
        {/* Heavy 120mm mortar tube */}
        <line x1="44" y1="48" x2="74" y2="11" stroke="#0f172a" strokeWidth="9.5" strokeLinecap="round" />
        <line x1="44" y1="48" x2="74" y2="11" stroke="#cbd5e1" strokeWidth="5.2" strokeLinecap="round" />
        {/* Wooden mortar ammo crate */}
        <rect x="18" y="39" width="16" height="11" rx="1.5" fill="#78350f" stroke="#0f172a" strokeWidth="1.2" />
        <circle cx="23" cy="38" r="2.2" fill="#facc15" />
        <circle cx="29" cy="38" r="2.2" fill="#facc15" />
      </g>
    )}

    {/* ===== ARTILLERÍA NV.2: ART. LIGERA / NV.3: OBÚS 155MM ===== */}
    {(type === 'artillery' || type === 'howitzer_155') && (
      <g>
        <line x1="58" y1="41" x2="16" y2="52" stroke="#3f5a38" strokeWidth="5.2" strokeLinecap="round" />
        <line x1="58" y1="41" x2="24" y2="55" stroke="#5b7a4f" strokeWidth="3.6" strokeLinecap="round" />
        <rect x="12" y="49" width="7" height="5" rx="1" fill="#1e293b" />
        <line
          x1="42"
          y1="36"
          x2={type === 'howitzer_155' ? '109' : '103'}
          y2="10"
          stroke="#0f172a"
          strokeWidth={type === 'howitzer_155' ? '9' : '7.6'}
          strokeLinecap="round"
        />
        <line
          x1="42"
          y1="36"
          x2={type === 'howitzer_155' ? '109' : '103'}
          y2="10"
          stroke={type === 'howitzer_155' ? '#a3e635' : '#7aa058'}
          strokeWidth={type === 'howitzer_155' ? '5' : '4.4'}
          strokeLinecap="round"
        />
        <polygon points="53,22 68,26 65,45 50,43" fill="#5e8248" stroke="#0f172a" strokeWidth="1.6" />
        <circle cx="58" cy="43" r="12.5" fill="#1e293b" stroke="#020617" strokeWidth="2" />
        <circle cx="58" cy="43" r="9.2" fill="#4f6e3c" stroke="#0f172a" strokeWidth="1.4" />
        <circle cx="58" cy="43" r="3.4" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.1" />
      </g>
    )}

    {/* ===== ARTILLERÍA NV.4: ART. MÓVIL ===== */}
    {type === 'mobile_artillery' && (
      <g>
        <rect x="16" y="39" width="78" height="14.5" rx="7" fill="#1e293b" stroke="#020617" strokeWidth="1.8" />
        {[25, 36, 47, 58, 69, 80].map((wx) => (
          <g key={wx}>
            <circle cx={wx} cy="46.2" r="4.6" fill="#5b7a4a" stroke="#0f172a" strokeWidth="1.1" />
            <circle cx={wx} cy="46.2" r="1.8" fill="#cbd5e1" />
          </g>
        ))}
        <polygon
          points="14,40 94,40 88,30 20,30"
          fill="#5c7f48"
          stroke="#0f172a"
          strokeWidth="1.6"
        />
        <rect
          x="22"
          y="12"
          width="40"
          height="19"
          rx="3"
          fill="#6b9154"
          stroke="#0f172a"
          strokeWidth="1.6"
        />
        <rect x="26" y="14" width="32" height="4" rx="1.4" fill="#fde047" opacity="0.65" />
        <line
          x1="60"
          y1="20"
          x2="111"
          y2="6"
          stroke="#0f172a"
          strokeWidth="6.8"
          strokeLinecap="round"
        />
        <line
          x1="60"
          y1="20"
          x2="111"
          y2="6"
          stroke="#9ec47c"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <rect x="104" y="3.5" width="9" height="7" rx="1.2" fill="#334155" stroke="#0f172a" strokeWidth="1.1" transform="rotate(-14 107 8.2)" />
      </g>
    )}

    {/* ===== ARTILLERÍA NV.5: LANZACOHETES (MLRS) ===== */}
    {type === 'rocket_artillery' && (
      <g>
        <rect x="14" y="38.5" width="86" height="7.5" rx="2" fill="#1e293b" stroke="#020617" strokeWidth="1.4" />
        <polygon
          points="68,39 68,20 90,20 98,30 98,39"
          fill="#5c7847"
          stroke="#0f172a"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <polygon points="81,22.5 88.5,22.5 93.5,29.5 81,29.5" fill="#0f172a" />
        {[25, 43, 61, 85].map((wx) => (
          <g key={wx}>
            <circle cx={wx} cy="46.5" r="7.5" fill="#0f172a" stroke="#334155" strokeWidth="1.6" />
            <circle cx={wx} cy="46.5" r="3.9" fill="#64748b" />
            <circle cx={wx} cy="46.5" r="1.6" fill="#e2e8f0" />
          </g>
        ))}
        <g transform="translate(46, 26) rotate(-25)">
          <rect
            x="-28"
            y="-14"
            width="54"
            height="21"
            rx="2.5"
            fill="#4b663a"
            stroke="#0f172a"
            strokeWidth="1.6"
          />
          {[-10.5, -5.5, -0.5, 4.5].map((ry) =>
            [21, 25].map((rx) => (
              <circle
                key={`${rx}_${ry}`}
                cx={rx}
                cy={ry}
                r="2.3"
                fill="#fb923c"
                stroke="#fef08a"
                strokeWidth="0.7"
              />
            ))
          )}
        </g>
      </g>
    )}

    {/* ===== NAVAL NV.3: SUBMARINO U-BOOT ===== */}
    {type === 'submarine' && (
      <g>
        <ellipse cx="58" cy="50" rx="46" ry="5.5" fill="rgba(56, 189, 248, 0.28)" />
        {/* Cigar-shaped dark steel submarine hull */}
        <ellipse cx="58" cy="40" rx="46" ry="7.5" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.4" />
        <ellipse cx="58" cy="38" rx="40" ry="3.2" fill="#475569" />
        {/* Conning tower & periscope */}
        <polygon points="48,34 66,34 63,21 51,21" fill="#334155" stroke="#0f172a" strokeWidth="1.4" />
        <line x1="57" y1="21" x2="57" y2="11" stroke="#cbd5e1" strokeWidth="2" />
        <line x1="57" y1="11" x2="62" y2="11" stroke="#38bdf8" strokeWidth="2" />
        {/* Bow torpedo tubes glow */}
        <circle cx="96" cy="40" r="2.2" fill="#facc15" />
      </g>
    )}

    {/* ===== NAVAL NV.1: CAÑONERA / TORPEDERA PT ===== */}
    {type === 'gunboat' && (
      <g>
        <ellipse cx="58" cy="51" rx="44" ry="5" fill="rgba(56, 189, 248, 0.28)" />
        <polygon
          points="14,43 104,35 90,49 20,49"
          fill="#47607e"
          stroke="#93c5fd"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {/* Wheelhouse cabin + windows */}
        <rect x="44" y="25" width="24" height="14" rx="2" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.3" />
        <rect x="52" y="27.5" width="12" height="3.2" fill="#0f172a" />
        {/* Deck torpedo tube */}
        <line x1="20" y1="39" x2="39" y2="34" stroke="#334155" strokeWidth="4.5" strokeLinecap="round" />
        {/* Rapid 40mm bow autocannon */}
        <line x1="76" y1="36" x2="98" y2="27" stroke="#f8fafc" strokeWidth="2.8" strokeLinecap="round" />
      </g>
    )}

    {/* ===== NAVAL NV.2 DESTRUCTOR / NV.4 CRUCERO / NV.5 ACORAZADO ===== */}
    {(type === 'destroyer' || type === 'cruiser' || type === 'battleship') && (
      <g>
        <ellipse cx="58" cy="51.5" rx="46" ry="5.5" fill="rgba(56, 189, 248, 0.25)" />
        <polygon
          points="10,41 106,37 94,50 18,50"
          fill="#3b5675"
          stroke="#93c5fd"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <polygon points="17,46.5 96,46.5 94,50 18,50" fill="#991b1b" />
        <rect x="30" y="29" width="44" height="11" rx="1.5" fill="#64748b" stroke="#0f172a" strokeWidth="1.3" />
        <rect x="36" y="18" width="7" height="12" rx="1" fill="#475569" stroke="#0f172a" strokeWidth="1.2" />
        <rect x="36" y="17" width="7" height="3" fill="#0f172a" />
        {type !== 'destroyer' && (
          <>
            <rect x="46" y="19" width="6.5" height="11" rx="1" fill="#475569" stroke="#0f172a" strokeWidth="1.2" />
            <rect x="46" y="18" width="6.5" height="2.8" fill="#0f172a" />
          </>
        )}
        <rect x="55" y="19" width="16" height="11" rx="1.2" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.2" />
        <rect x="58" y="21.5" width="10" height="2.5" fill="#0f172a" />
        {type === 'battleship' && (
          <rect x="59" y="10.5" width="9" height="9" rx="1" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.2" />
        )}
        <line
          x1="63.5"
          y1={type === 'battleship' ? '10.5' : '19'}
          x2="63.5"
          y2="5"
          stroke="#e2e8f0"
          strokeWidth="1.6"
        />
        <rect x="76" y="32" width="11" height="6.5" rx="1.5" fill="#475569" stroke="#0f172a" strokeWidth="1.2" />
        <line x1="86" y1="34.5" x2="104" y2="29.5" stroke="#f8fafc" strokeWidth="2.5" strokeLinecap="round" />
        {type === 'battleship' && (
          <line x1="86" y1="36.5" x2="103" y2="32.5" stroke="#fde047" strokeWidth="2.2" strokeLinecap="round" />
        )}
        {type !== 'destroyer' && (
          <>
            <rect x="20" y="33" width="10" height="6" rx="1.5" fill="#475569" stroke="#0f172a" strokeWidth="1.2" />
            <line x1="21" y1="35.5" x2="8" y2="31.5" stroke="#f8fafc" strokeWidth="2.2" strokeLinecap="round" />
          </>
        )}
      </g>
    )}
  </svg>
);

/** High-detail illustrated aviation, bombs & strategic support graphic (116x64) */
export const AirOpShowcaseSvg: React.FC<{ type: WcAirOpType; className?: string }> = ({
  type,
  className = 'w-24 h-14',
}) => (
  <svg viewBox="0 0 116 64" className={`${className} shrink-0 drop-shadow-md`} aria-hidden="true">
    {/* ===== CAZA (WW2 Propeller Fighter) ===== */}
    {type === 'fighter' && (
      <g>
        {/* Main swept propeller wings */}
        <polygon points="18,41 64,29 98,38 52,48" fill="#5e8747" stroke="#0f172a" strokeWidth="1.5" strokeLinejoin="round" />
        {/* Wing roundels */}
        <circle cx="38" cy="40" r="4" fill="#dc2626" stroke="#f8fafc" strokeWidth="1" />
        <circle cx="78" cy="37" r="3.6" fill="#dc2626" stroke="#f8fafc" strokeWidth="1" />
        {/* Fuselage */}
        <path d="M24,25 Q56,22 86,38 Q62,43 22,31 Z" fill="#6f9c54" stroke="#0f172a" strokeWidth="1.5" />
        {/* Tail fin */}
        <polygon points="24,26 16,13 28,15 34,26" fill="#52783c" stroke="#0f172a" strokeWidth="1.4" />
        <polygon points="16,28 30,27 28,31 14,31" fill="#476933" stroke="#0f172a" strokeWidth="1.1" />
        {/* Canopy glass */}
        <ellipse cx="52" cy="27.5" rx="9" ry="4" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.2" />
        <ellipse cx="53.5" cy="26.5" rx="5" ry="1.6" fill="#e0f2fe" opacity="0.7" />
        {/* Nose spinner & spinning propeller disc */}
        <ellipse cx="86" cy="38.5" rx="3.2" ry="4.2" fill="#dc2626" stroke="#0f172a" strokeWidth="1" />
        <ellipse cx="90" cy="39" rx="2.5" ry="11.5" fill="rgba(226, 232, 240, 0.45)" stroke="#cbd5e1" strokeWidth="1" />
      </g>
    )}

    {/* ===== BOMBARDERO (Heavy Silver 4-Engine Bomber) ===== */}
    {type === 'bomber' && (
      <g>
        {/* Long metallic wings */}
        <polygon points="14,39 58,25 104,36 62,46" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.5" strokeLinejoin="round" />
        <polygon points="18,38 58,26 100,35.5 60,36" fill="#cbd5e1" opacity="0.75" />
        {/* 4 Wing Engines */}
        {[34, 46, 72, 84].map((ex, i) => (
          <g key={ex}>
            <ellipse cx={ex} cy={i < 2 ? 36 - i * 2 : 34 + (i - 2) * 2} rx="4" ry="2.8" fill="#475569" stroke="#0f172a" strokeWidth="1" />
            <ellipse cx={ex + 3} cy={i < 2 ? 36.5 - i * 2 : 34.5 + (i - 2) * 2} rx="1.6" ry="5.5" fill="rgba(241,245,249,0.5)" />
          </g>
        ))}
        {/* Sleek silver heavy fuselage */}
        <path d="M18,22 Q54,18 93,38 Q66,45 18,29 Z" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.6" />
        {/* Twin tail fins */}
        <polygon points="20,23 13,11 24,13 30,23" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.3" />
        {/* Nose & cockpit glass */}
        <ellipse cx="75" cy="31" rx="8" ry="3.2" fill="#0f172a" />
        <ellipse cx="90" cy="38" rx="4.5" ry="2.8" fill="#38bdf8" stroke="#0f172a" strokeWidth="1" />
      </g>
    )}

    {/* ===== ATAQUE DE PRECISIÓN (Supersonic Strike Jet) ===== */}
    {type === 'precision_strike' && (
      <g>
        {/* Afterburner jet plume */}
        <polygon points="12,35 28,31 28,39" fill="#38bdf8" opacity="0.75" />
        <polygon points="18,35 28,33 28,37" fill="#fef08a" />
        {/* Delta swept wings */}
        <polygon points="26,37 64,26 92,43 44,47" fill="#64748b" stroke="#0f172a" strokeWidth="1.5" strokeLinejoin="round" />
        <polygon points="32,33 56,19 72,28 45,35" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.4" />
        {/* Sharp supersonic needle fuselage */}
        <polygon
          points="24,33 52,27 104,36 74,41 25,38"
          fill="#cbd5e1"
          stroke="#0f172a"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Twin angled vertical stabilizers */}
        <polygon points="28,32 20,15 31,17 40,30" fill="#64748b" stroke="#0f172a" strokeWidth="1.4" />
        <polygon points="36,31 32,17 41,19 46,30" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.2" />
        {/* Sleek tinted jet canopy */}
        <ellipse cx="72" cy="31.5" rx="10" ry="3.4" fill="#0284c7" stroke="#0f172a" strokeWidth="1.2" />
        <ellipse cx="74" cy="30.6" rx="5.5" ry="1.3" fill="#bae6fd" opacity="0.8" />
        {/* Wing markings */}
        <line x1="60" y1="38" x2="72" y2="41" stroke="#ef4444" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    )}

    {/* ===== BOMBA AÉREA ===== */}
    {type === 'air_bomb' && (
      <g transform="translate(58, 33) rotate(-28)">
        {/* Tail stabilizer box */}
        <polygon points="-34,-12 -20,-8 -20,8 -34,12" fill="#4d6b38" stroke="#0f172a" strokeWidth="1.6" />
        <line x1="-34" y1="0" x2="-18" y2="0" stroke="#0f172a" strokeWidth="1.8" />
        {/* Olive bomb body */}
        <path
          d="M-21,-10 L10,-11 C25,-11 33,-5 33,0 C33,5 25,11 10,11 L-21,10 Z"
          fill="#5e7f42"
          stroke="#0f172a"
          strokeWidth="1.7"
        />
        {/* Highlight */}
        <path d="M-16,-6 L12,-6.5" stroke="#a3c967" strokeWidth="2.6" strokeLinecap="round" opacity="0.65" />
        {/* Yellow band & red explosive nose cone */}
        <rect x="8" y="-10.8" width="4.5" height="21.6" fill="#facc15" stroke="#0f172a" strokeWidth="0.9" />
        <path d="M18,-9.2 C27,-7.5 33,-3.5 33,0 C33,3.5 27,7.5 18,9.2 Z" fill="#dc2626" stroke="#0f172a" strokeWidth="1.2" />
      </g>
    )}

    {/* ===== BOMBA DE RACIMO (Cluster Bomb) ===== */}
    {type === 'cluster_bomb' && (
      <g transform="translate(58, 33) rotate(-28)">
        {/* Tail fins */}
        <polygon points="-35,-12 -22,-8 -22,8 -35,12" fill="#475569" stroke="#0f172a" strokeWidth="1.6" />
        {/* Dark tactical canister */}
        <rect x="-23" y="-11" width="52" height="22" rx="10" fill="#334155" stroke="#0f172a" strokeWidth="1.7" />
        {/* High-visibility yellow hazard collar */}
        <rect x="11" y="-10.8" width="8" height="21.6" fill="#facc15" stroke="#0f172a" strokeWidth="1" />
        {/* Submunition bomblet studs */}
        {[-14, -6, 2].map((bx) =>
          [-5.5, 0, 5.5].map((by) => (
            <circle key={`${bx}_${by}`} cx={bx} cy={by} r="2.2" fill="#94a3b8" stroke="#0f172a" strokeWidth="0.9" />
          ))
        )}
        {/* Nose fuse */}
        <path d="M23,-8.5 C29,-6.5 32,-3 32,0 C32,3 29,6.5 23,8.5 Z" fill="#64748b" stroke="#0f172a" strokeWidth="1.2" />
      </g>
    )}

    {/* ===== MISIL DE CRUCERO ===== */}
    {type === 'cruise_missile' && (
      <g transform="translate(58, 33) rotate(-22)">
        {/* Blue-cyan exhaust thrust */}
        <polygon points="-44,0 -30,-5 -30,5" fill="#38bdf8" opacity="0.85" />
        <polygon points="-38,0 -30,-2.6 -30,2.6" fill="#fef08a" />
        {/* Red swept tail & cruise wings */}
        <polygon points="-30,-11 -18,-5 -18,5 -30,11" fill="#dc2626" stroke="#0f172a" strokeWidth="1.4" />
        <polygon points="-6,-15 8,-5 8,5 -6,15" fill="#ef4444" stroke="#0f172a" strokeWidth="1.4" />
        {/* Sleek white fuselage */}
        <path
          d="M-30,-6.5 L20,-6.5 C31,-6.5 39,-2.5 41,0 C39,2.5 31,6.5 20,6.5 L-30,6.5 Z"
          fill="#f1f5f9"
          stroke="#0f172a"
          strokeWidth="1.6"
        />
        {/* Red warhead cone & telemetry stripe */}
        <path d="M24,-6 C32,-5 39,-2 41,0 C39,2 32,5 24,6 Z" fill="#dc2626" stroke="#0f172a" strokeWidth="1.2" />
        <rect x="-12" y="-6.2" width="4" height="12.4" fill="#1e293b" />
      </g>
    )}

    {/* ===== BOMBA ATÓMICA (Strategic Fission Bomb) ===== */}
    {type === 'atomic_bomb' && (
      <g transform="translate(58, 33) rotate(-20)">
        {/* Subtle radioactive halo */}
        <ellipse cx="4" cy="0" rx="34" ry="18" fill="#a3e635" opacity="0.16" />
        {/* Box stabilizer tail fin */}
        <polygon points="-36,-13 -22,-11 -22,11 -36,13" fill="#475569" stroke="#0f172a" strokeWidth="1.5" />
        <line x1="-36" y1="-6" x2="-22" y2="-6" stroke="#0f172a" strokeWidth="1.2" />
        <line x1="-36" y1="6" x2="-22" y2="6" stroke="#0f172a" strokeWidth="1.2" />
        {/* Heavy Fat-Man / fission bomb hull */}
        <path
          d="M-23,-10 C-15,-14 6,-15 21,-10 C31,-6.5 36,-3 36,0 C36,3 31,6.5 21,10 C6,15 -15,14 -23,10 Z"
          fill="#1e293b"
          stroke="#0f172a"
          strokeWidth="1.7"
        />
        {/* Top metallic sheen */}
        <path d="M-18,-9 C-6,-12 10,-12 22,-8" fill="none" stroke="#94a3b8" strokeWidth="1.4" opacity="0.65" />
        {/* High-visibility yellow hazard band */}
        <path d="M-9,-13.2 L12,-12.5 L12,12.5 L-9,13.2 Z" fill="#facc15" stroke="#0f172a" strokeWidth="1.1" />
        {/* Nose detonation cap */}
        <path d="M25,-8.5 C32,-5.5 36,-2.5 36,0 C36,2.5 32,5.5 25,8.5 Z" fill="#ef4444" stroke="#0f172a" strokeWidth="1.2" />
        {/* Radioactive trefoil symbol */}
        <circle cx="1.5" cy="0" r="2.2" fill="#0f172a" />
        <path d="M1.5,-3 L-2.5,-9 A8,8 0 0,1 5.5,-9 Z" fill="#0f172a" />
        <path d="M4.2,1.5 L10,1 A8,8 0 0,1 6,8 Z" fill="#0f172a" />
        <path d="M-1.2,1.5 L-3,8 A8,8 0 0,1 -7,1 Z" fill="#0f172a" />
      </g>
    )}

    {/* ===== SUMINISTROS AÉREOS (Parachute Supply Crate) ===== */}
    {type === 'air_supply' && (
      <g>
        {/* Billowing white canopy */}
        <path
          d="M28,27 C28,9 42,4 58,4 C74,4 88,9 88,27 Z"
          fill="#f1f5f9"
          stroke="#475569"
          strokeWidth="1.5"
        />
        <path d="M40,27 C41,11 49,5 58,4 C67,5 75,11 76,27" fill="none" stroke="#94a3b8" strokeWidth="1.2" />
        <path d="M58,4 V27" stroke="#94a3b8" strokeWidth="1.1" />
        {/* Suspension cords */}
        <line x1="33" y1="27" x2="49" y2="41" stroke="#cbd5e1" strokeWidth="1.2" />
        <line x1="46" y1="27" x2="54" y2="41" stroke="#cbd5e1" strokeWidth="1.2" />
        <line x1="70" y1="27" x2="62" y2="41" stroke="#cbd5e1" strokeWidth="1.2" />
        <line x1="83" y1="27" x2="67" y2="41" stroke="#cbd5e1" strokeWidth="1.2" />
        {/* Olive military supply crate */}
        <rect x="44" y="40" width="28" height="20" rx="2.5" fill="#5e8248" stroke="#0f172a" strokeWidth="1.6" />
        <rect x="44" y="40" width="28" height="4.5" fill="#7aa35f" stroke="#0f172a" strokeWidth="1.1" />
        {/* Cross / Med-Ammo emblem */}
        <rect x="55.5" y="47" width="5" height="10" rx="0.8" fill="#fef08a" />
        <rect x="53" y="49.5" width="10" height="5" rx="0.8" fill="#fef08a" />
      </g>
    )}

    {/* ===== PARACAIDISTAS (Airborne Drop) ===== */}
    {type === 'paratrooper' && (
      <g>
        {/* Sky-blue airborne canopy */}
        <path
          d="M28,27 C28,9 42,4 58,4 C74,4 88,9 88,27 Z"
          fill="#38bdf8"
          stroke="#0369a1"
          strokeWidth="1.5"
        />
        <path d="M41,27 C43,11 50,5 58,4 C66,5 73,11 75,27" fill="#7dd3fc" opacity="0.6" />
        {/* Cords */}
        <line x1="34" y1="27" x2="53" y2="42" stroke="#e2e8f0" strokeWidth="1.2" />
        <line x1="58" y1="27" x2="58" y2="41" stroke="#e2e8f0" strokeWidth="1.2" />
        <line x1="82" y1="27" x2="63" y2="42" stroke="#e2e8f0" strokeWidth="1.2" />
        {/* Descending airborne soldier */}
        <circle cx="58" cy="41.5" r="4" fill="#5e8c56" stroke="#0f172a" strokeWidth="1.2" />
        <rect x="53" y="45" width="10" height="11" rx="2" fill="#4d7c4a" stroke="#0f172a" strokeWidth="1.2" />
        <line x1="55" y1="56" x2="53" y2="61" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" />
        <line x1="61" y1="56" x2="63" y2="61" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" />
      </g>
    )}
  </svg>
);

/** Authentic WW2-prime framed portrait photograph for each of the 8 commanders */
export const WcCurrencyMedalIcon: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
    <path d="M7 2 H17 L15 9 H9 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1" />
    <path d="M10.5 2 H13.5 V9 H10.5 Z" fill="#fef08a" opacity="0.85" />
    <circle cx="12" cy="15" r="7" fill="url(#wcMedalGrad)" stroke="#92400e" strokeWidth="1.2" />
    <defs>
      <linearGradient id="wcMedalGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fde047" />
        <stop offset="55%" stopColor="#f59e0b" />
        <stop offset="100%" stopColor="#b45309" />
      </linearGradient>
    </defs>
    <path
      d="M12 10.6 L13.3 13.4 L16.3 13.8 L14.1 15.9 L14.6 18.9 L12 17.5 L9.4 18.9 L9.9 15.9 L7.7 13.8 L10.7 13.4 Z"
      fill="#fef9c3"
      stroke="#92400e"
      strokeWidth="0.6"
      strokeLinejoin="round"
    />
  </svg>
);

export const CommanderPortraitSvg: React.FC<{
  generalId: WcGeneralId;
  className?: string;
  accentHex?: string;
  showYear?: boolean;
  roundedFull?: boolean;
}> = ({
  generalId,
  className = 'w-12 h-12',
  accentHex = '#f59e0b',
  showYear = false,
  roundedFull = false,
}) => {
  const [failed, setFailed] = React.useState(false);
  const src = failed ? COMMANDER_FALLBACK_SVG : COMMANDER_PORTRAIT_URLS[generalId];
  const year = COMMANDER_ERA_YEARS[generalId];
  const radiusClass = roundedFull ? 'rounded-full' : 'rounded-lg';

  React.useEffect(() => {
    setFailed(false);
  }, [generalId]);

  return (
    <div
      className={`relative overflow-hidden shrink-0 bg-[#0b1526] shadow-md ${radiusClass} ${className}`}
      style={{
        border: `1.5px solid ${accentHex}`,
        boxShadow: `0 0 10px ${accentHex}33, inset 0 0 8px rgba(2,6,23,0.65)`,
      }}
    >
      <img
        src={src}
        alt={generalId}
        loading="lazy"
        draggable={false}
        onError={() => setFailed(true)}
        className="w-full h-full object-cover object-top select-none brightness-[0.98] contrast-[1.06] saturate-[0.92]"
      />
      {/* Subtle vintage 1940s vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 35%, rgba(255,244,214,0.06) 45%, rgba(2,6,23,0.48) 100%)',
        }}
      />
      {showYear && !roundedFull && (
        <span className="pointer-events-none absolute bottom-0.5 right-0.5 px-1 py-[0.5px] rounded bg-slate-950/85 border border-amber-300/35 text-[8px] font-black tracking-tight text-amber-200 tabular-nums leading-none">
          {year}
        </span>
      )}
    </div>
  );
};

/**
 * Exact crop coordinates inside /assets/aistudio/image_77654a90.png (1536x1024)
 * for the 6 panoramic isometric fortification dioramas.
 */
const FORT_DIORAMA_CROPS: Record<
  WcFortificationType,
  { x: number; y: number; w: number; h: number }
> = {
  landmine: { x: 24, y: 162, w: 472, h: 228 },
  bunker: { x: 533, y: 162, w: 472, h: 228 },
  coastal_gun: { x: 1042, y: 162, w: 472, h: 228 },
  aa_gun: { x: 24, y: 590, w: 472, h: 228 },
  land_fort: { x: 533, y: 590, w: 472, h: 228 },
  radar_station: { x: 1042, y: 590, w: 472, h: 228 },
};

/**
 * Panoramic Isometric Diorama Scene for the 6 Defensive Fortification Cards
 * matching the reference image (/assets/aistudio/image_77654a90.png).
 */
export const FortificationDioramaScene: React.FC<{
  type: WcFortificationType;
  className?: string;
}> = ({ type, className = 'w-full h-[142px]' }) => {
  const crop = FORT_DIORAMA_CROPS[type];
  return (
    <div className={`relative overflow-hidden select-none bg-[#07162c] ${className}`}>
      <svg
        viewBox={`${crop.x} ${crop.y} ${crop.w} ${crop.h}`}
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block"
        aria-hidden="true"
      >
        <image
          href="/assets/aistudio/image_77654a90.png"
          x="0"
          y="0"
          width="1536"
          height="1024"
        />
      </svg>
      {/* Subtle top and bottom vignette blend into the metallic card frame */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(6,19,38,0.35) 0%, rgba(6,19,38,0) 18%, rgba(6,19,38,0) 80%, rgba(6,19,38,0.65) 100%)',
        }}
      />
    </div>
  );
};

/**
 * Miniature Metallic Emblem Icon for the top-left header tab of each Fortification Card
 * (Matches the exact top-left icon of each card in the reference image).
 */
export const FortificationHeaderIconSvg: React.FC<{
  type: WcFortificationType;
  className?: string;
}> = ({ type, className = 'w-9 h-7' }) => (
  <svg viewBox="0 0 44 32" className={`${className} select-none shrink-0`} aria-hidden="true">
    {type === 'landmine' && (
      <g>
        {/* Olive-green cylindrical anti-tank mine with red pressure cap */}
        <ellipse cx="22" cy="23" rx="16" ry="6" fill="#1e293b" opacity="0.6" />
        <ellipse cx="22" cy="21" rx="15" ry="5.5" fill="#3f6212" stroke="#ecfccb" strokeWidth="1.2" />
        <rect x="7" y="16" width="30" height="5" rx="2" fill="#4d7c0f" stroke="#d9f99d" strokeWidth="1" />
        <ellipse cx="22" cy="16" rx="15" ry="5" fill="#65a30d" stroke="#ecfccb" strokeWidth="1.2" />
        <ellipse cx="22" cy="14.5" rx="6.5" ry="2.6" fill="#dc2626" stroke="#fef08a" strokeWidth="1" />
        <ellipse cx="20" cy="14" rx="2.2" ry="0.9" fill="#fca5a5" />
      </g>
    )}
    {type === 'bunker' && (
      <g>
        {/* Beveled steel-grey concrete pillbox icon */}
        <polygon
          points="5,26 9,14 35,14 39,26"
          fill="#64748b"
          stroke="#e2e8f0"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <polygon
          points="9,14 14,8 30,8 35,14"
          fill="#94a3b8"
          stroke="#e2e8f0"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <rect x="13" y="17.5" width="18" height="3.8" rx="1" fill="#0f172a" stroke="#cbd5e1" strokeWidth="0.9" />
        <line x1="7" y1="22.5" x2="37" y2="22.5" stroke="#334155" strokeWidth="1.2" />
      </g>
    )}
    {type === 'coastal_gun' && (
      <g>
        {/* Coastal turret on concrete bastion */}
        <polygon
          points="4,27 8,18 32,18 35,27"
          fill="#64748b"
          stroke="#e2e8f0"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <line x1="22" y1="13" x2="41" y2="5" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="24" y1="15.5" x2="42" y2="8" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />
        <polygon
          points="11,18 15,10 26,10 29,18"
          fill="#94a3b8"
          stroke="#f8fafc"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </g>
    )}
    {type === 'aa_gun' && (
      <g>
        {/* Flak 88 pedestal & twin high-elevation barrels */}
        <polygon
          points="7,27 11,22 29,22 33,27"
          fill="#64748b"
          stroke="#e2e8f0"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <line x1="20" y1="16" x2="37" y2="4" stroke="#e2e8f0" strokeWidth="2.3" strokeLinecap="round" />
        <line x1="23" y1="18" x2="39" y2="6.5" stroke="#94a3b8" strokeWidth="2.3" strokeLinecap="round" />
        <polygon
          points="13,22 15,12 24,12 26,22"
          fill="#94a3b8"
          stroke="#f8fafc"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </g>
    )}
    {type === 'land_fort' && (
      <g>
        {/* Multi-tower concrete fortress citadel */}
        <polygon
          points="4,27 7,14 15,14 15,27"
          fill="#64748b"
          stroke="#e2e8f0"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <polygon
          points="29,27 29,14 37,14 40,27"
          fill="#64748b"
          stroke="#e2e8f0"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <polygon
          points="13,27 15,11 29,11 31,27"
          fill="#94a3b8"
          stroke="#f8fafc"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path d="M17,11 C17,6 27,6 27,11 Z" fill="#cbd5e1" stroke="#f8fafc" strokeWidth="1.1" />
        <rect x="19.5" y="18" width="5" height="6" rx="2" fill="#0f172a" />
      </g>
    )}
    {type === 'radar_station' && (
      <g>
        {/* Parabolic radar dish on lattice tripod */}
        <polygon
          points="13,28 20,17 24,17 31,28"
          fill="none"
          stroke="#cbd5e1"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <line x1="15" y1="24" x2="29" y2="24" stroke="#94a3b8" strokeWidth="1.4" />
        <g transform="translate(22, 13) rotate(-25)">
          <ellipse
            cx="0"
            cy="0"
            rx="11"
            ry="6.5"
            fill="rgba(148, 163, 184, 0.35)"
            stroke="#f8fafc"
            strokeWidth="1.5"
          />
          <line x1="-11" y1="0" x2="11" y2="0" stroke="#cbd5e1" strokeWidth="0.9" />
          <line x1="0" y1="-6.5" x2="0" y2="6.5" stroke="#cbd5e1" strokeWidth="0.9" />
          <line x1="0" y1="0" x2="4" y2="-8" stroke="#f8fafc" strokeWidth="1.4" />
          <circle cx="4" cy="-8" r="1.7" fill="#38bdf8" />
        </g>
      </g>
    )}
  </svg>
);

/** 3D Stacked Gold Coins Resource Icon (Matches Reference Image) */
export const FortGoldCoinsIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-4' }) => (
  <svg viewBox="0 0 24 20" className={`${className} select-none shrink-0`} aria-hidden="true">
    <ellipse cx="10" cy="15.5" rx="7" ry="3" fill="#b45309" stroke="#fef08a" strokeWidth="0.8" />
    <ellipse cx="10" cy="13" rx="7" ry="3" fill="#d97706" stroke="#fef08a" strokeWidth="0.8" />
    <ellipse cx="10" cy="10.5" rx="7" ry="3" fill="#f59e0b" stroke="#fef08a" strokeWidth="0.8" />
    <ellipse cx="10" cy="8" rx="7" ry="3" fill="#facc15" stroke="#fef9c3" strokeWidth="0.9" />
    <ellipse cx="16.5" cy="14.5" rx="5.5" ry="2.6" fill="#d97706" stroke="#fef08a" strokeWidth="0.8" />
    <ellipse cx="16.5" cy="12" rx="5.5" ry="2.6" fill="#facc15" stroke="#fef9c3" strokeWidth="0.9" />
  </svg>
);

/** 3D Silver / Steel Industry Ingot Bar Icon (Matches Reference Image) */
export const FortSilverIngotIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-4' }) => (
  <svg viewBox="0 0 24 18" className={`${className} select-none shrink-0`} aria-hidden="true">
    <polygon points="3,13 9,5 21,7 16,15" fill="#94a3b8" stroke="#f8fafc" strokeWidth="0.9" />
    <polygon points="5,10 10,3 20,5 15,12" fill="#e2e8f0" stroke="#ffffff" strokeWidth="0.9" />
    <polygon points="3,13 5,10 15,12 16,15" fill="#64748b" stroke="#cbd5e1" strokeWidth="0.8" />
  </svg>
);

/** 3D Golden Gear / Oil Resource Icon (Matches Reference Image) */
export const FortOilGearIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" className={`${className} select-none shrink-0`} aria-hidden="true">
    <circle cx="10" cy="10" r="6.2" fill="#f59e0b" stroke="#fef08a" strokeWidth="1.2" />
    <circle cx="10" cy="10" r="2.6" fill="#091526" stroke="#fde047" strokeWidth="1" />
    {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
      <rect
        key={deg}
        x="8.8"
        y="1"
        width="2.4"
        height="3"
        rx="0.6"
        fill="#facc15"
        transform={`rotate(${deg} 10 10)`}
      />
    ))}
  </svg>
);

/** Half-Shaded Metallic Defense Shield Icon (Matches Reference Image stat line) */
export const FortStatShieldIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 18 20" className={`${className} select-none shrink-0`} aria-hidden="true">
    <path
      d="M9,1.5 L16,4.5 L16,10.5 C16,14.8 12.8,17.8 9,19 C5.2,17.8 2,14.8 2,10.5 L2,4.5 Z"
      fill="#e2e8f0"
      stroke="#f8fafc"
      strokeWidth="1.2"
    />
    <path
      d="M9,1.5 L16,4.5 L16,10.5 C16,14.8 12.8,17.8 9,19 Z"
      fill="#64748b"
    />
  </svg>
);

/** High-Detail 2.5D Isometric Vector Showcase for Tactical Fortifications (HUD & Compact Previews) */
export const FortificationShowcaseSvg: React.FC<{
  type: WcFortificationType;
  className?: string;
}> = ({ type, className = 'w-full h-16' }) => (
  <svg viewBox="0 0 128 74" className={`${className} select-none`} aria-hidden="true">
    {/* Isometric Hexagonal Terrain Plinth Base (Matches Reference Image) */}
    <polygon
      points="12,53 38,40 90,40 116,53 90,67 38,67"
      fill={type === 'coastal_gun' ? '#475569' : '#4d5e34'}
      stroke="#94a3b8"
      strokeWidth="1.2"
    />
    <polygon
      points="12,53 38,67 38,71 12,57"
      fill="#334155"
    />
    <polygon
      points="38,67 90,67 90,71 38,71"
      fill="#1e293b"
    />
    <polygon
      points="90,67 116,53 116,57 90,71"
      fill="#0f172a"
    />

    {/* ===== 1. CAMPO DE MINAS (TERRESTRE Y NAVAL) ===== */}
    {type === 'landmine' && (
      <g>
        {/* Stacked sandbag revetment on left */}
        <rect x="20" y="42" width="13" height="5" rx="2.2" fill="#c2a675" stroke="#42321b" strokeWidth="1" />
        <rect x="32" y="40" width="13" height="5" rx="2.2" fill="#b59867" stroke="#42321b" strokeWidth="1" />
        <rect x="24" y="37.5" width="13" height="4.8" rx="2.2" fill="#d4ba8a" stroke="#42321b" strokeWidth="1" />
        {/* Wooden X-posts & coiled barbed wire */}
        <g stroke="#5c4028" strokeWidth="2.2" strokeLinecap="round">
          <line x1="25" y1="38" x2="31" y2="27" />
          <line x1="31" y1="38" x2="25" y2="27" />
          <line x1="55" y1="36" x2="61" y2="25" />
          <line x1="61" y1="36" x2="55" y2="25" />
          <line x1="88" y1="43" x2="95" y2="31" />
          <line x1="95" y1="43" x2="88" y2="31" />
        </g>
        <path
          d="M27,31 Q35,27 42,31 T57,30 T73,33 T91,36"
          fill="none"
          stroke="#cbd5e1"
          strokeWidth="1.1"
          strokeDasharray="2 1.5"
        />
        {/* Triangular Skull Warning Sign on Wooden Post */}
        <g transform="translate(74, 24)">
          <line x1="0" y1="6" x2="0" y2="20" stroke="#78553a" strokeWidth="2.4" />
          <polygon
            points="0,-12 -12,8 12,8"
            fill="#f8fafc"
            stroke="#dc2626"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="0" cy="-1.5" r="2.6" fill="#0f172a" />
          <line x1="-3.5" y1="3" x2="3.5" y2="5.5" stroke="#0f172a" strokeWidth="1.4" />
          <line x1="3.5" y1="3" x2="-3.5" y2="5.5" stroke="#0f172a" strokeWidth="1.4" />
        </g>
        {/* 4 Olive-Green Cylindrical Anti-Tank Mines with Red Pressure Caps */}
        {[
          [42, 54],
          [58, 49],
          [56, 58],
          [75, 53],
        ].map(([mx, my], idx) => (
          <g key={idx} transform={`translate(${mx}, ${my})`}>
            <ellipse cx="0" cy="1.8" rx="8.5" ry="3.6" fill="#2e4812" stroke="#0f172a" strokeWidth="1" />
            <ellipse cx="0" cy="0" rx="8" ry="3.1" fill="#4d7c0f" stroke="#1e293b" strokeWidth="0.9" />
            <ellipse cx="0" cy="-0.8" rx="3.4" ry="1.4" fill="#ef4444" stroke="#7f1d1d" strokeWidth="0.7" />
          </g>
        ))}
        {/* Naval Anchor Hex Badge Inset on Top-Right */}
        <g transform="translate(103, 25)">
          <polygon
            points="0,-10 9,-5 9,5 0,10 -9,5 -9,-5"
            fill="#0c2444"
            stroke="#7dd3fc"
            strokeWidth="1.3"
          />
          <path
            d="M0,-5 L0,4 M-3,-2 L3,-2 M-4,2 C-2,6 2,6 4,2"
            fill="none"
            stroke="#e0f2fe"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </g>
      </g>
    )}

    {/* ===== 2. BÚNKER DE HORMIGÓN ARMADO ===== */}
    {type === 'bunker' && (
      <g>
        {/* Two-tier faceted reinforced concrete pillbox */}
        <polygon
          points="26,51 31,29 52,25 78,25 99,29 103,51 80,56 46,56"
          fill="#64748b"
          stroke="#0f172a"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Shaded right facet */}
        <polygon points="78,25 99,29 103,51 80,56" fill="#475569" />
        {/* Upper beveled concrete roof tier */}
        <polygon
          points="33,29 44,18 84,18 96,29 78,31 48,31"
          fill="#94a3b8"
          stroke="#0f172a"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <polygon points="46,18 53,13 75,13 82,18" fill="#cbd5e1" stroke="#1e293b" strokeWidth="1.1" />
        {/* Recessed firing embrasure with glowing warm amber interior light */}
        <rect x="37" y="34" width="22" height="5.5" rx="1.2" fill="#090d16" stroke="#334155" strokeWidth="1" />
        <rect x="65" y="34" width="26" height="6" rx="1.2" fill="#090d16" stroke="#334155" strokeWidth="1" />
        <rect x="70" y="35.5" width="16" height="3" rx="0.8" fill="#f59e0b" />
        <rect x="73" y="36" width="10" height="2" rx="0.6" fill="#fef08a" />
        {/* Sandbag walls & wooden ammo crates */}
        <rect x="20" y="49" width="15" height="5" rx="2" fill="#c2a675" stroke="#3e2f1c" strokeWidth="1" />
        <rect x="23" y="45" width="14" height="4.8" rx="2" fill="#d4ba8a" stroke="#3e2f1c" strokeWidth="1" />
        <rect x="86" y="46" width="11" height="7" rx="1" fill="#855832" stroke="#29180b" strokeWidth="1" />
        {/* Front steel Czech Hedgehogs (X anti-tank obstacles) */}
        <g stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round">
          <line x1="25" y1="45" x2="36" y2="31" />
          <line x1="36" y1="45" x2="25" y2="31" />
          <line x1="55" y1="60" x2="67" y2="45" />
          <line x1="67" y1="60" x2="55" y2="45" />
          <line x1="53" y1="53" x2="69" y2="52" />
        </g>
      </g>
    )}

    {/* ===== 3. CAÑÓN COSTERO NAVAL 280MM ===== */}
    {type === 'coastal_gun' && (
      <g>
        {/* Heavy concrete coastal bastion platform */}
        <polygon
          points="18,54 24,35 96,35 104,54 84,60 36,60"
          fill="#64748b"
          stroke="#0f172a"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <polygon points="74,35 96,35 104,54 84,60" fill="#475569" />
        {/* Perimeter steel guardrail around upper deck */}
        <polyline
          points="24,35 24,30 96,30 96,35"
          fill="none"
          stroke="#cbd5e1"
          strokeWidth="1"
        />
        {/* Twin Elevated 280mm Naval Barrels */}
        <g transform="translate(64, 24) rotate(-18)">
          <rect x="8" y="-6.5" width="46" height="4" rx="1.4" fill="#334155" stroke="#0f172a" strokeWidth="1.2" />
          <rect x="12" y="-1.2" width="46" height="4" rx="1.4" fill="#475569" stroke="#0f172a" strokeWidth="1.2" />
          <rect x="51" y="-7" width="4.5" height="5" rx="0.8" fill="#1e293b" />
          <rect x="55" y="-1.7" width="4.5" height="5" rx="0.8" fill="#1e293b" />
        </g>
        {/* Faceted Armored Naval Turret House */}
        <polygon
          points="38,35 45,18 76,18 83,35"
          fill="#64748b"
          stroke="#0f172a"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <polygon points="45,18 54,14 68,14 76,18" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.2" />
        {/* Coastal boulders & wooden crates in foreground */}
        <ellipse cx="35" cy="54" rx="9" ry="5" fill="#475569" stroke="#1e293b" strokeWidth="1" />
        <ellipse cx="45" cy="56" rx="7" ry="4" fill="#64748b" stroke="#1e293b" strokeWidth="1" />
        <rect x="78" y="48" width="11" height="8" rx="1" fill="#855832" stroke="#29180b" strokeWidth="1" />
      </g>
    )}

    {/* ===== 4. BATERÍA ANTIAÉREA FLAK 88MM ===== */}
    {type === 'aa_gun' && (
      <g>
        {/* Curved sandbag emplacement walls */}
        <path
          d="M18,52 C18,41 38,38 56,38 C74,38 104,41 106,52"
          fill="none"
          stroke="#b59867"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M20,55 C22,45 40,42 58,42 C76,42 100,45 104,55"
          fill="none"
          stroke="#9c7e50"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        {/* Cruciform steel outrigger base */}
        <polygon
          points="34,55 44,48 78,48 88,55"
          fill="#475569"
          stroke="#0f172a"
          strokeWidth="1.4"
        />
        {/* Twin High-Elevation 88mm Flak Barrels pointed skyward */}
        <g transform="translate(58, 34) rotate(-38)">
          <rect x="2" y="-6.5" width="44" height="3.5" rx="1.2" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.2" />
          <rect x="5" y="-1.4" width="44" height="3.5" rx="1.2" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.2" />
          <rect x="0" y="-7.8" width="18" height="11" rx="1.8" fill="#334155" stroke="#0f172a" strokeWidth="1.2" />
        </g>
        {/* Armored Flak Gunner Shield */}
        <polygon
          points="42,49 46,25 65,25 70,49"
          fill="#64748b"
          stroke="#0f172a"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Olive ammo crate */}
        <rect x="74" y="51" width="13" height="7" rx="1" fill="#3f6212" stroke="#142406" strokeWidth="1" />
      </g>
    )}

    {/* ===== 5. FORTALEZA PESADA DE ARTILLERÍA ===== */}
    {type === 'land_fort' && (
      <g>
        {/* Sloped monumental concrete citadel glacis */}
        <polygon
          points="16,55 24,38 104,38 112,55 88,62 40,62"
          fill="#64748b"
          stroke="#0f172a"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Left & Right Flanking Square Bastion Towers */}
        <polygon
          points="20,48 23,25 40,25 42,48"
          fill="#94a3b8"
          stroke="#0f172a"
          strokeWidth="1.5"
        />
        <polygon
          points="86,48 88,25 105,25 108,48"
          fill="#64748b"
          stroke="#0f172a"
          strokeWidth="1.5"
        />
        {/* Red Pennant Flag on Left Tower & Gold Flag on Right Tower */}
        <line x1="31" y1="25" x2="31" y2="14" stroke="#cbd5e1" strokeWidth="1.3" />
        <polygon points="31,14 41,17 31,20" fill="#dc2626" />
        <line x1="96" y1="25" x2="96" y2="16" stroke="#cbd5e1" strokeWidth="1.2" />
        <polygon points="96,16 103,18.5 96,21" fill="#eab308" />
        {/* Central Upper Tier Drum & Twin-Barrel Heavy Turret */}
        <polygon
          points="42,38 47,21 81,21 86,38"
          fill="#94a3b8"
          stroke="#0f172a"
          strokeWidth="1.5"
        />
        <g transform="translate(64, 15) rotate(-16)">
          <rect x="6" y="-5.2" width="32" height="3.4" rx="1.2" fill="#334155" stroke="#0f172a" strokeWidth="1.1" />
          <rect x="9" y="-0.8" width="32" height="3.4" rx="1.2" fill="#475569" stroke="#0f172a" strokeWidth="1.1" />
        </g>
        <polygon
          points="51,21 55,12 73,12 77,21"
          fill="#cbd5e1"
          stroke="#0f172a"
          strokeWidth="1.4"
        />
      </g>
    )}

    {/* ===== 6. ESTACIÓN DE RADAR Y MANDO ===== */}
    {type === 'radar_station' && (
      <g>
        {/* Olive Military Command Tent on Left */}
        <polygon
          points="20,54 24,43 33,37 42,43 45,54"
          fill="#4d5e34"
          stroke="#1a2410"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        {/* Red-beacon Steel Lattice Radio Mast */}
        <polygon
          points="36,43 39,17 42,17 45,43"
          fill="none"
          stroke="#94a3b8"
          strokeWidth="1.4"
        />
        <circle cx="40.5" cy="15" r="2.2" fill="#ef4444" />
        {/* Two-Story Concrete Command Bunker Building with Warm Lit Windows */}
        <rect x="48" y="38" width="56" height="17" rx="1.5" fill="#64748b" stroke="#0f172a" strokeWidth="1.5" />
        <rect x="74" y="27" width="24" height="11" rx="1.2" fill="#4d5e34" stroke="#0f172a" strokeWidth="1.3" />
        {/* Glowing Warm Amber Windows */}
        <rect x="53" y="43" width="12" height="5" rx="0.8" fill="#f59e0b" stroke="#0f172a" strokeWidth="0.9" />
        <rect x="69" y="43" width="10" height="5" rx="0.8" fill="#f59e0b" stroke="#0f172a" strokeWidth="0.9" />
        <rect x="79" y="31" width="8" height="4" rx="0.8" fill="#fef08a" stroke="#0f172a" strokeWidth="0.8" />
        {/* Large Parabolic Mesh Radar Dish on Truss Pedestal */}
        <polygon points="56,38 60,28 66,28 70,38" fill="none" stroke="#cbd5e1" strokeWidth="1.6" />
        <g transform="translate(63, 21) rotate(-24)">
          <ellipse
            cx="0"
            cy="0"
            rx="15"
            ry="9"
            fill="rgba(148, 163, 184, 0.35)"
            stroke="#f8fafc"
            strokeWidth="1.8"
          />
          <ellipse cx="0" cy="0" rx="9" ry="5.2" fill="none" stroke="#cbd5e1" strokeWidth="0.9" />
          <line x1="-15" y1="0" x2="15" y2="0" stroke="#cbd5e1" strokeWidth="0.9" />
          <line x1="0" y1="-9" x2="0" y2="9" stroke="#cbd5e1" strokeWidth="0.9" />
          <line x1="0" y1="0" x2="5" y2="-11" stroke="#f8fafc" strokeWidth="1.6" />
          <circle cx="5" cy="-11" r="2.2" fill="#38bdf8" stroke="#0f172a" strokeWidth="0.8" />
        </g>
      </g>
    )}
  </svg>
);


