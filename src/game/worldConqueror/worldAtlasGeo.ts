import { feature, mesh } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import world50mRaw from 'world-atlas/countries-50m.json';
import { hexKey } from './worldConquerorData';

// High-granularity real-world hex grid (~15,456 hexes — 2.65x finer than 104x56!)
// Aspect ratio of hex grid: (167.5 * sqrt(3)) / (91 * 1.5) = 2.125:1,
// matching Miller Cylindrical projection [-179..180 lon, -56.5..81.5 lat] to within 1%!
export const WORLD_COLS = 168;
export const WORLD_ROWS = 92;

const SQRT3 = Math.sqrt(3);
const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

// Miller Cylindrical bounds covering all inhabited Earth (excluding Antarctica)
const LON_MIN = -179.0;
const LON_MAX = 180.0;
const LAT_MIN = -56.5;
const LAT_MAX = 81.5;

const PAD_X_COLS = 1.5;
const PAD_Y_ROWS = 1.5;
const SPAN_COLS = WORLD_COLS - 1 - PAD_X_COLS * 2;
const SPAN_ROWS = WORLD_ROWS - 1 - PAD_Y_ROWS * 2;

function millerY(latDeg: number): number {
  const clamped = Math.max(-84, Math.min(84, latDeg));
  const rad = clamped * DEG2RAD;
  return 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * rad));
}

function invMillerY(y: number): number {
  return (2.5 * Math.atan(Math.exp(0.8 * y)) - 0.625 * Math.PI) * RAD2DEG;
}

const MILLER_Y_MIN = millerY(LAT_MIN);
const MILLER_Y_MAX = millerY(LAT_MAX);
const MILLER_Y_SPAN = MILLER_Y_MAX - MILLER_Y_MIN;
const LON_SPAN = LON_MAX - LON_MIN;

/**
 * Projects real-world (lon, lat) into continuous hex-grid coordinates (mx, my),
 * where hex (col, row) center sits at (col + 0.5 * (row & 1), row).
 */
export function lonLatToMapCoords(lon: number, lat: number): [number, number] {
  const clampedLon = Math.max(LON_MIN, Math.min(LON_MAX, lon));
  const clampedLat = Math.max(LAT_MIN, Math.min(LAT_MAX, lat));
  const u = (clampedLon - LON_MIN) / LON_SPAN;
  const v = (MILLER_Y_MAX - millerY(clampedLat)) / MILLER_Y_SPAN;
  return [PAD_X_COLS + u * SPAN_COLS, PAD_Y_ROWS + v * SPAN_ROWS];
}

/**
 * Projects real-world (lon, lat) into isotropic unit-hexSize world pixels (wx, wy),
 * where screen pixel = (wx * hexSize + panX, wy * hexSize + panY).
 */
export function lonLatToWorldUnit(lon: number, lat: number): [number, number] {
  const [mx, my] = lonLatToMapCoords(lon, lat);
  return [mx * SQRT3, my * 1.5];
}

/**
 * Inverse projection: hex grid (col, row) center -> real-world (lon, lat).
 */
export function gridToLonLat(col: number, row: number): [number, number] {
  const mx = col + 0.5 * (row & 1);
  const my = row;
  const u = (mx - PAD_X_COLS) / SPAN_COLS;
  const v = (my - PAD_Y_ROWS) / SPAN_ROWS;
  const lon = LON_MIN + u * LON_SPAN;
  const lat = invMillerY(MILLER_Y_MAX - v * MILLER_Y_SPAN);
  return [lon, lat];
}

/**
 * Projects real-world (lon, lat) to nearest valid hex coordinate (col, row).
 */
export function lonLatToGrid(lon: number, lat: number): { col: number; row: number } {
  const [mx, my] = lonLatToMapCoords(lon, lat);
  const row = Math.max(1, Math.min(WORLD_ROWS - 2, Math.round(my)));
  const col = Math.max(1, Math.min(WORLD_COLS - 2, Math.round(mx - 0.5 * (row & 1))));
  return { col, row };
}

/**
 * Complete mapping of all Natural Earth 1:50m ISO-3166 numeric codes to our playable
 * sovereign nations (90 distinct nations across every continent, with microstates and
 * overseas dependencies mapped cleanly to their geographic/sovereign nation while still
 * keeping their authentic 1:50m real-world vector borders on the map!).
 */
export const ISO_TO_PLAYABLE_COUNTRY: Record<string, string> = {
  // ===== AMÉRICA =====
  '124': 'canada',
  '304': 'greenland',
  '666': 'canada', // St. Pierre & Miquelon
  '840': 'usa',
  '060': 'usa', // Bermuda
  '630': 'usa', // Puerto Rico
  '850': 'usa', // US Virgin Is.
  '484': 'mexico',
  '192': 'cuba',
  '044': 'cuba', // Bahamas
  '136': 'cuba', // Cayman Is.
  '388': 'cuba', // Jamaica
  '796': 'cuba', // Turks & Caicos
  '214': 'dominican_rep',
  '332': 'dominican_rep', // Haiti
  '028': 'dominican_rep',
  '052': 'dominican_rep',
  '212': 'dominican_rep',
  '308': 'dominican_rep',
  '659': 'dominican_rep',
  '662': 'dominican_rep',
  '670': 'dominican_rep',
  '780': 'venezuela', // Trinidad & Tobago
  '533': 'venezuela',
  '531': 'venezuela',
  '660': 'dominican_rep',
  '092': 'dominican_rep',
  '500': 'dominican_rep',
  '534': 'dominican_rep',
  '652': 'dominican_rep',
  '663': 'dominican_rep',
  '320': 'guatemala',
  '084': 'guatemala', // Belize
  '222': 'guatemala', // El Salvador
  '340': 'guatemala', // Honduras
  '558': 'panama', // Nicaragua
  '188': 'panama', // Costa Rica
  '591': 'panama',
  '170': 'colombia',
  '862': 'venezuela',
  '328': 'guyana',
  '740': 'guyana', // Suriname
  '218': 'ecuador',
  '604': 'peru',
  '076': 'brazil',
  '068': 'bolivia',
  '600': 'paraguay',
  '858': 'uruguay',
  '152': 'chile',
  '032': 'argentina',
  '238': 'argentina', // Falkland Is.
  '239': 'argentina', // South Georgia

  // ===== EUROPA =====
  '352': 'iceland',
  '234': 'denmark', // Faroe Is.
  '372': 'ireland',
  '826': 'uk',
  '831': 'uk',
  '832': 'uk',
  '833': 'uk',
  '620': 'portugal',
  '724': 'spain',
  '020': 'spain', // Andorra
  '250': 'france',
  '492': 'france', // Monaco
  '056': 'belgium',
  '442': 'belgium', // Luxembourg
  '528': 'netherlands',
  '756': 'switzerland',
  '438': 'switzerland', // Liechtenstein
  '276': 'germany',
  '208': 'denmark',
  '578': 'norway',
  '752': 'sweden',
  '246': 'finland',
  '248': 'finland', // Aland
  '380': 'italy',
  '336': 'italy', // Vatican
  '674': 'italy', // San Marino
  '470': 'italy', // Malta
  '040': 'austria',
  '203': 'czechia',
  '703': 'czechia', // Slovakia
  '616': 'poland',
  '348': 'hungary',
  '705': 'austria', // Slovenia
  '191': 'serbia', // Croatia
  '070': 'serbia', // Bosnia & Herz.
  '688': 'serbia',
  '499': 'serbia', // Montenegro
  '008': 'greece', // Albania
  '807': 'greece', // North Macedonia
  '642': 'romania',
  '498': 'romania', // Moldova
  '100': 'bulgaria',
  '300': 'greece',
  '196': 'greece', // Cyprus
  '233': 'poland', // Estonia
  '428': 'poland', // Latvia
  '440': 'poland', // Lithuania
  '112': 'belarus',
  '804': 'ukraine',
  '643': 'russia',

  // ===== ÁFRICA =====
  '504': 'morocco',
  '732': 'morocco', // Western Sahara
  '012': 'algeria',
  '788': 'tunisia',
  '434': 'libya',
  '818': 'egypt',
  '478': 'mali', // Mauritania
  '466': 'mali',
  '686': 'mali', // Senegal
  '270': 'mali', // Gambia
  '624': 'mali', // Guinea-Bissau
  '324': 'mali', // Guinea
  '694': 'mali', // Sierra Leone
  '430': 'mali', // Liberia
  '384': 'nigeria', // Côte d'Ivoire
  '854': 'mali', // Burkina Faso
  '288': 'nigeria', // Ghana
  '768': 'nigeria', // Togo
  '204': 'nigeria', // Benin
  '562': 'chad', // Niger
  '566': 'nigeria',
  '132': 'mali', // Cabo Verde
  '120': 'cameroon',
  '226': 'cameroon', // Eq. Guinea
  '266': 'cameroon', // Gabon
  '678': 'cameroon', // Sao Tome
  '148': 'chad',
  '140': 'chad', // Central African Rep.
  '729': 'sudan',
  '728': 'sudan', // South Sudan
  '232': 'ethiopia', // Eritrea
  '262': 'ethiopia', // Djibouti
  '231': 'ethiopia',
  '706': 'somalia',
  '180': 'congo', // Dem. Rep. Congo
  '178': 'congo', // Rep. Congo
  '800': 'kenya', // Uganda
  '646': 'congo', // Rwanda
  '108': 'congo', // Burundi
  '404': 'kenya',
  '834': 'tanzania',
  '024': 'angola',
  '894': 'angola', // Zambia
  '454': 'mozambique', // Malawi
  '508': 'mozambique',
  '716': 'mozambique', // Zimbabwe
  '516': 'namibia',
  '072': 'namibia', // Botswana
  '710': 'south_africa',
  '426': 'south_africa', // Lesotho
  '748': 'south_africa', // Eswatini
  '450': 'madagascar',
  '174': 'madagascar', // Comoros
  '480': 'madagascar', // Mauritius
  '690': 'madagascar', // Seychelles
  '654': 'angola', // Saint Helena

  // ===== ASIA =====
  '792': 'turkey',
  '268': 'turkey', // Georgia
  '051': 'turkey', // Armenia
  '031': 'iran', // Azerbaijan
  '760': 'syria',
  '422': 'syria', // Lebanon
  '376': 'israel',
  '275': 'israel', // Palestine
  '400': 'israel', // Jordan
  '368': 'iraq',
  '414': 'iraq', // Kuwait
  '682': 'saudi_arabia',
  '048': 'saudi_arabia', // Bahrain
  '634': 'saudi_arabia', // Qatar
  '784': 'oman', // UAE
  '512': 'oman',
  '887': 'yemen',
  '364': 'iran',
  '004': 'afghanistan',
  '398': 'kazakhstan',
  '860': 'uzbekistan',
  '795': 'uzbekistan', // Turkmenistan
  '417': 'kazakhstan', // Kyrgyzstan
  '762': 'afghanistan', // Tajikistan
  '586': 'pakistan',
  '356': 'india',
  '144': 'india', // Sri Lanka
  '462': 'india', // Maldives
  '524': 'nepal',
  '064': 'nepal', // Bhutan
  '050': 'bangladesh',
  '104': 'myanmar',
  '496': 'mongolia',
  '156': 'china',
  '344': 'china', // Hong Kong
  '446': 'china', // Macao
  '158': 'taiwan',
  '408': 'north_korea',
  '410': 'south_korea',
  '392': 'japan',
  '764': 'thailand',
  '418': 'vietnam', // Laos
  '116': 'thailand', // Cambodia
  '704': 'vietnam',
  '458': 'malaysia',
  '096': 'malaysia', // Brunei
  '702': 'malaysia', // Singapore
  '608': 'philippines',
  '360': 'indonesia',
  '626': 'indonesia', // Timor-Leste

  // ===== OCEANÍA =====
  '598': 'papua',
  '090': 'papua', // Solomon Is.
  '548': 'papua', // Vanuatu
  '540': 'australia', // New Caledonia
  '242': 'new_zealand', // Fiji
  '036': 'australia',
  '554': 'new_zealand',
  '574': 'australia',
  '583': 'philippines',
  '585': 'philippines',
  '316': 'japan',
  '580': 'japan',
  '584': 'usa',
  '296': 'australia',
  '520': 'papua',
  '882': 'new_zealand',
  '016': 'new_zealand',
  '776': 'new_zealand',
  '570': 'new_zealand',
  '184': 'new_zealand',
  '258': 'new_zealand',
  '612': 'chile',
  '876': 'new_zealand',
};

// Natural Earth features without numeric ISO IDs (mapped by name)
const NAME_TO_PLAYABLE_COUNTRY: Record<string, string> = {
  Kosovo: 'serbia',
  'N. Cyprus': 'turkey',
  Somaliland: 'somalia',
  'Siachen Glacier': 'india',
  'Indian Ocean Ter.': 'australia',
};

const EXCLUDED_ISO_IDS = new Set(['010', '260', '334']); // Antarctica & sub-antarctic ice

type LonLatRing = Array<[number, number]>;
type LonLatPoly = LonLatRing[];

export interface IndexedPoly {
  rings: LonLatPoly;
  bbox: [number, number, number, number]; // [minLon, minLat, maxLon, maxLat]
}

export interface AtlasCountryFeature {
  isoId: string;
  name: string;
  countryId: string;
  polys: LonLatPoly[]; // Lon/lat polygons (for vector Path2D)
  indexedPolys: IndexedPoly[]; // Per-polygon bboxes for fast rasterization
  bboxLonLat: [number, number, number, number]; // [minLon, minLat, maxLon, maxLat]
  labelWx: number;
  labelWy: number;
  areaScore: number;
}

export interface WorldAtlasVectorData {
  features: AtlasCountryFeature[];
  landPath: Path2D;
  coastPath: Path2D;
  borderPath: Path2D;
  /** Per playable countryId combined Path2D in unit-hexSize world space */
  countryPaths: Map<string, Path2D>;
  /** Best interior label position (wx, wy) and visual area score per playable countryId */
  countryLabelAnchors: Map<string, { wx: number; wy: number; area: number }>;
  /** Pre-sorted largest-first label anchors so renderer never allocates/sorts per frame */
  countryLabelAnchorsSorted: Array<[string, { wx: number; wy: number; area: number }]>;
  worldUnitWidth: number;
  worldUnitHeight: number;
}

interface DecodedGeoCache {
  features: AtlasCountryFeature[];
  borderLines: Array<Array<[number, number]>>;
  coastLines: Array<Array<[number, number]>>;
}

let decodedGeoCache: DecodedGeoCache | null = null;
let vectorDataCache: WorldAtlasVectorData | null = null;

function computeRingSignedArea(ring: LonLatRing): number {
  let area = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    area += (ring[j][0] + ring[i][0]) * (ring[j][1] - ring[i][1]);
  }
  return Math.abs(area) * 0.5;
}

function computeRingCentroid(ring: LonLatRing): [number, number] {
  let sx = 0;
  let sy = 0;
  let count = 0;
  for (const [lon, lat] of ring) {
    if (lat < LAT_MIN || lat > LAT_MAX) continue;
    sx += lon;
    sy += lat;
    count++;
  }
  if (count === 0) return [ring[0][0], ring[0][1]];
  return [sx / count, sy / count];
}

function simplifyRingForRaster(ring: LonLatRing): LonLatRing {
  if (ring.length <= 16) return ring;
  const out: LonLatRing = [ring[0]];
  let lastLon = ring[0][0];
  let lastLat = ring[0][1];
  for (let i = 1; i < ring.length - 1; i++) {
    const [lon, lat] = ring[i];
    if (Math.abs(lon - lastLon) >= 0.35 || Math.abs(lat - lastLat) >= 0.35) {
      out.push(ring[i]);
      lastLon = lon;
      lastLat = lat;
    }
  }
  out.push(ring[ring.length - 1]);
  return out.length >= 4 ? out : ring;
}

function getDecodedGeo(): DecodedGeoCache {
  if (decodedGeoCache) return decodedGeoCache;

  const topo = world50mRaw as unknown as Topology<{
    countries: GeometryCollection<{ name?: string }>;
  }>;
  const countriesObj = topo.objects.countries;
  const fc = feature(topo, countriesObj);

  const features: AtlasCountryFeature[] = [];

  for (const feat of fc.features) {
    const isoId = feat.id !== undefined && feat.id !== null ? String(feat.id).padStart(3, '0') : '';
    const name = feat.properties?.name ?? '';
    if (EXCLUDED_ISO_IDS.has(isoId)) continue;

    let countryId = ISO_TO_PLAYABLE_COUNTRY[isoId] ?? NAME_TO_PLAYABLE_COUNTRY[name];
    if (!countryId) continue;

    // Special case: France includes French Guiana in South America (lon < -30) — split overseas territory cleanly!
    const geom = feat.geometry;
    if (!geom) continue;
    const rawPolys: LonLatPoly[] =
      geom.type === 'Polygon'
        ? [geom.coordinates as LonLatPoly]
        : geom.type === 'MultiPolygon'
        ? (geom.coordinates as LonLatPoly[])
        : [];

    const mainPolys: LonLatPoly[] = [];
    const guianaPolys: LonLatPoly[] = [];

    for (const poly of rawPolys) {
      if (!poly.length || poly[0].length < 3) continue;
      let maxLat = -90;
      let maxLon = -180;
      for (const [lon, lat] of poly[0]) {
        if (lat > maxLat) maxLat = lat;
        if (lon > maxLon) maxLon = lon;
      }
      if (maxLat < LAT_MIN) continue;

      if (isoId === '250' && maxLon < -30) {
        guianaPolys.push(poly);
      } else {
        mainPolys.push(poly);
      }
    }

    const pushFeature = (cid: string, fName: string, polys: LonLatPoly[]) => {
      if (polys.length === 0) return;
      let minLon = 180;
      let minLat = 90;
      let maxLon = -180;
      let maxLat = -90;
      let bestArea = -1;
      let bestCentroid: [number, number] = [0, 0];
      let totalArea = 0;
      const indexedPolys: IndexedPoly[] = [];

      for (const poly of polys) {
        const outer = poly[0];
        let pMinLon = 180;
        let pMinLat = 90;
        let pMaxLon = -180;
        let pMaxLat = -90;
        for (const [lon, lat] of outer) {
          if (lon < pMinLon) pMinLon = lon;
          if (lon > pMaxLon) pMaxLon = lon;
          if (lat < pMinLat) pMinLat = lat;
          if (lat > pMaxLat) pMaxLat = lat;
        }
        if (pMinLon < minLon) minLon = pMinLon;
        if (pMaxLon > maxLon) maxLon = pMaxLon;
        if (pMinLat < minLat) minLat = pMinLat;
        if (pMaxLat > maxLat) maxLat = pMaxLat;

        indexedPolys.push({
          rings: poly.map(simplifyRingForRaster),
          bbox: [pMinLon, pMinLat, pMaxLon, pMaxLat],
        });

        const area = computeRingSignedArea(outer);
        const [clon, clat] = computeRingCentroid(outer);
        const mainlandBonus =
          cid === 'usa' && clat > 52
            ? 0.2
            : cid === 'russia' && clon > 150
            ? 0.2
            : 1.0;
        totalArea += area;
        if (area * mainlandBonus > bestArea) {
          bestArea = area * mainlandBonus;
          bestCentroid = [clon, clat];
        }
      }

      const [labelWx, labelWy] = lonLatToWorldUnit(bestCentroid[0], bestCentroid[1]);
      features.push({
        isoId,
        name: fName,
        countryId: cid,
        polys,
        indexedPolys,
        bboxLonLat: [minLon, minLat, maxLon, maxLat],
        labelWx,
        labelWy,
        areaScore: totalArea,
      });
    };

    pushFeature(countryId, name, mainPolys);
    if (guianaPolys.length > 0) {
      pushFeature('guyana', 'French Guiana', guianaPolys);
    }
  }

  // Exact shared international borders & exact coastlines from TopoJSON topology!
  const borderMesh = mesh(topo, countriesObj, (a, b) => {
    const idA = a?.id !== undefined ? String(a.id).padStart(3, '0') : '';
    const idB = b?.id !== undefined ? String(b.id).padStart(3, '0') : '';
    if (EXCLUDED_ISO_IDS.has(idA) || EXCLUDED_ISO_IDS.has(idB)) return false;
    return a !== b;
  });

  const coastMesh = mesh(topo, countriesObj, (a, b) => {
    const idA = a?.id !== undefined ? String(a.id).padStart(3, '0') : '';
    if (EXCLUDED_ISO_IDS.has(idA)) return false;
    return a === b;
  });

  decodedGeoCache = {
    features,
    borderLines: borderMesh.coordinates as Array<Array<[number, number]>>,
    coastLines: coastMesh.coordinates as Array<Array<[number, number]>>,
  };
  return decodedGeoCache;
}

// 0.08 deg tolerance removes invisible sub-pixel micro-jitter (~80% fewer vertices, identical visual precision)
const VECTOR_MIN_STEP_DEG = 0.08;

function appendRingToPath(path: Path2D, ring: LonLatRing): void {
  if (ring.length < 3) return;
  let started = false;
  let prevLon = ring[0][0];
  let lastDrawnLon = -999;
  let lastDrawnLat = -999;
  const lastIdx = ring.length - 1;

  for (let i = 0; i < ring.length; i++) {
    const [lon, lat] = ring[i];
    if (lat < LAT_MIN - 2) {
      started = false;
      prevLon = lon;
      continue;
    }
    const isAntimeridianJump = Math.abs(lon - prevLon) > 170;
    if (
      started &&
      !isAntimeridianJump &&
      i !== lastIdx &&
      Math.abs(lon - lastDrawnLon) < VECTOR_MIN_STEP_DEG &&
      Math.abs(lat - lastDrawnLat) < VECTOR_MIN_STEP_DEG
    ) {
      prevLon = lon;
      continue;
    }
    const [wx, wy] = lonLatToWorldUnit(lon, lat);
    if (!started || isAntimeridianJump) {
      path.moveTo(wx, wy);
      started = true;
    } else {
      path.lineTo(wx, wy);
    }
    prevLon = lon;
    lastDrawnLon = lon;
    lastDrawnLat = lat;
  }
  if (started) {
    path.closePath();
  }
}

function appendLineToPath(path: Path2D, line: Array<[number, number]>): void {
  if (line.length < 2) return;
  let started = false;
  let prevLon = line[0][0];
  let lastDrawnLon = -999;
  let lastDrawnLat = -999;
  const lastIdx = line.length - 1;

  for (let i = 0; i < line.length; i++) {
    const [lon, lat] = line[i];
    if (lat < LAT_MIN) {
      started = false;
      prevLon = lon;
      continue;
    }
    const isAntimeridianJump = Math.abs(lon - prevLon) > 170;
    if (
      started &&
      !isAntimeridianJump &&
      i !== lastIdx &&
      Math.abs(lon - lastDrawnLon) < VECTOR_MIN_STEP_DEG &&
      Math.abs(lat - lastDrawnLat) < VECTOR_MIN_STEP_DEG
    ) {
      prevLon = lon;
      continue;
    }
    const [wx, wy] = lonLatToWorldUnit(lon, lat);
    if (!started || isAntimeridianJump) {
      path.moveTo(wx, wy);
      started = true;
    } else {
      path.lineTo(wx, wy);
    }
    prevLon = lon;
    lastDrawnLon = lon;
    lastDrawnLat = lat;
  }
}

/**
 * Lazily builds & caches high-precision Path2D objects in isotropic unit-hexSize world space
 * for 60 FPS GPU-accelerated vector rendering of real-world coastlines and borders.
 */
export function getWorldAtlasVectorData(): WorldAtlasVectorData {
  if (vectorDataCache) return vectorDataCache;

  const { features, borderLines, coastLines } = getDecodedGeo();
  const landPath = new Path2D();
  const coastPath = new Path2D();
  const borderPath = new Path2D();
  const countryPaths = new Map<string, Path2D>();
  const countryLabelAnchors = new Map<string, { wx: number; wy: number; area: number }>();

  for (const feat of features) {
    let cPath = countryPaths.get(feat.countryId);
    if (!cPath) {
      cPath = new Path2D();
      countryPaths.set(feat.countryId, cPath);
    }

    for (const poly of feat.polys) {
      for (const ring of poly) {
        appendRingToPath(landPath, ring);
        appendRingToPath(cPath, ring);
      }
    }

    const prevAnchor = countryLabelAnchors.get(feat.countryId);
    if (!prevAnchor || feat.areaScore > prevAnchor.area) {
      countryLabelAnchors.set(feat.countryId, {
        wx: feat.labelWx,
        wy: feat.labelWy,
        area: feat.areaScore,
      });
    }
  }

  for (const line of coastLines) {
    appendLineToPath(coastPath, line);
  }
  for (const line of borderLines) {
    appendLineToPath(borderPath, line);
  }

  const countryLabelAnchorsSorted = [...countryLabelAnchors.entries()].sort(
    (a, b) => b[1].area - a[1].area
  );

  vectorDataCache = {
    features,
    landPath,
    coastPath,
    borderPath,
    countryPaths,
    countryLabelAnchors,
    countryLabelAnchorsSorted,
    worldUnitWidth: WORLD_COLS * SQRT3,
    worldUnitHeight: WORLD_ROWS * 1.5,
  };
  return vectorDataCache;
}

const eraBorderPathCache = new Map<string, Path2D>();

/**
 * Generates an era-accurate 1:50m international border Path2D where internal borders
 * between territories belonging to the same historical empire/union (e.g., USSR republics
 * in 1939-1990, British Raj in 1939-1942, Axis-occupied Europe in 1942, French Africa)
 * are cleanly dissolved into unified sovereign borders.
 */
export function getEraBorderPath(
  eraKey: string,
  rawToSovereign?: Record<string, string>
): Path2D {
  if (!rawToSovereign || Object.keys(rawToSovereign).length === 0) {
    return getWorldAtlasVectorData().borderPath;
  }
  const cached = eraBorderPathCache.get(eraKey);
  if (cached) return cached;

  const topo = world50mRaw as unknown as Topology<{
    countries: GeometryCollection<{ name?: string }>;
  }>;
  const countriesObj = topo.objects.countries;
  const resolveGeomCountry = (g?: {
    id?: string | number;
    properties?: { name?: string };
  }): string => {
    const isoId = g?.id !== undefined && g?.id !== null ? String(g.id).padStart(3, '0') : '';
    const name = g?.properties?.name ?? '';
    const baseId = ISO_TO_PLAYABLE_COUNTRY[isoId] ?? NAME_TO_PLAYABLE_COUNTRY[name] ?? isoId;
    return rawToSovereign[baseId] ?? baseId;
  };

  const borderMesh = mesh(topo, countriesObj, (a, b) => {
    if (a === b) return false;
    const idA = a?.id !== undefined ? String(a.id).padStart(3, '0') : '';
    const idB = b?.id !== undefined ? String(b.id).padStart(3, '0') : '';
    if (EXCLUDED_ISO_IDS.has(idA) || EXCLUDED_ISO_IDS.has(idB)) return false;
    return resolveGeomCountry(a) !== resolveGeomCountry(b);
  });

  const path = new Path2D();
  const lines = borderMesh.coordinates as Array<Array<[number, number]>>;
  for (const line of lines) {
    appendLineToPath(path, line);
  }
  eraBorderPathCache.set(eraKey, path);
  return path;
}

// =========================================================================
// FAST NATURAL EARTH 1:50m POINT-IN-POLYGON RASTERIZER FOR 168x92 HEX GRID
// =========================================================================

function pointInRing(lon: number, lat: number, ring: LonLatRing): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    if (Math.abs(xi - xj) > 170) continue;
    const intersect =
      yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInLonLatPoly(lon: number, lat: number, poly: LonLatPoly): boolean {
  if (!pointInRing(lon, lat, poly[0])) return false;
  for (let h = 1; h < poly.length; h++) {
    if (pointInRing(lon, lat, poly[h])) return false;
  }
  return true;
}

function findNaturalEarthCountryAt(
  lon: number,
  lat: number,
  candidates: AtlasCountryFeature[]
): string | null {
  for (let i = 0; i < candidates.length; i++) {
    const f = candidates[i];
    const [minLon, minLat, maxLon, maxLat] = f.bboxLonLat;
    if (lon < minLon || lon > maxLon || lat < minLat || lat > maxLat) continue;
    const ipolys = f.indexedPolys;
    for (let p = 0; p < ipolys.length; p++) {
      const ip = ipolys[p];
      const [pMinLon, pMinLat, pMaxLon, pMaxLat] = ip.bbox;
      if (lon < pMinLon || lon > pMaxLon || lat < pMinLat || lat > pMaxLat) continue;
      if (pointInLonLatPoly(lon, lat, ip.rings)) {
        return f.countryId;
      }
    }
  }
  return null;
}

type SimplePoly = ReadonlyArray<readonly [number, number]>;

function pointInSimplePoly(lon: number, lat: number, poly: SimplePoly): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function inAnySimplePoly(lon: number, lat: number, polys: ReadonlyArray<SimplePoly>): boolean {
  for (const p of polys) {
    if (pointInSimplePoly(lon, lat, p)) return true;
  }
  return false;
}

// Authentic real-world physical biome polygons
const MOUNTAIN_ZONES: ReadonlyArray<SimplePoly> = [
  // Rocky Mountains & Sierra Madre
  [[-148, 63], [-126, 61], [-104, 38], [-101, 19], [-108, 20], [-116, 36], [-126, 51]],
  // Andes spine
  [[-79, 9], [-73, 7], [-65, -18], [-68, -53], [-73, -53], [-71, -18], [-80, -3]],
  // Pyrenees, Alps, Carpathians & Balkans
  [[-2, 43.2], [17, 47.8], [26, 46.5], [24, 41.5], [15, 44.8], [-2, 42.0]],
  // Scandinavian Mountains
  [[5, 60], [18, 69], [22, 68], [10, 59]],
  // Anatolian Plateau, Caucasus & Zagros
  [[29, 41], [49, 43.2], [58, 34], [56, 28], [45, 34], [30, 37]],
  // Ural Mountains
  [[58, 67], [62, 67], [61, 51], [57, 51]],
  // Himalayas, Hindu Kush, Pamirs & Tibetan Plateau
  [[66, 38], [102, 37], [102, 26], [78, 27], [66, 33]],
  // Ethiopian Highlands
  [[35, 14], [42, 12], [41, 5], [35, 6]],
  // Japanese Alps
  [[136, 37], [140, 38], [139, 35], [136, 35]],
];

const DESERT_ZONES: ReadonlyArray<SimplePoly> = [
  // Sahara Desert
  [[-17, 32], [35, 31], [37, 15], [-16, 15]],
  // Arabian Desert
  [[35, 33], [59, 24], [54, 13], [40, 14]],
  // Iranian, Karakum & Thar Deserts
  [[51, 42], [74, 31], [72, 24], [52, 26]],
  // Gobi & Taklamakan Deserts
  [[74, 45], [112, 45], [111, 37], [75, 37]],
  // Australian Outback
  [[114, -19], [142, -20], [140, -32], [118, -32]],
  // Sonoran, Mojave & Chihuahuan Deserts
  [[-118, 37], [-102, 36], [-101, 24], [-115, 26]],
  // Namib & Kalahari Deserts
  [[12, -17], [25, -19], [24, -31], [15, -31]],
  // Atacama & Patagonia Steppe
  [[-71, -18], [-68, -28], [-66, -48], [-71, -48]],
];

const FOREST_ZONES: ReadonlyArray<SimplePoly> = [
  // Boreal Canada & Alaska
  [[-154, 65], [-56, 56], [-62, 45], [-128, 49]],
  // Eastern US Woodlands
  [[-93, 46], [-68, 45], [-77, 31], [-94, 32]],
  // Amazon & Orinoco Rainforest
  [[-77, 8], [-47, 2], [-49, -15], [-74, -13]],
  // European Temperate & Boreal Forests
  [[1, 56], [33, 66], [38, 50], [3, 46]],
  // Siberian Taiga
  [[36, 67], [160, 64], [140, 46], [38, 52]],
  // Congo & West African Rainforest
  [[-11, 9], [30, 5], [29, -9], [8, -7]],
  // Southeast Asia, South China & Maritime Jungle
  [[92, 26], [123, 29], [152, -9], [94, -8]],
];

function deterministicNoise(c: number, r: number): number {
  let n = Math.imul(c + 43, 374761393) + Math.imul(r + 29, 668265263);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function pickBiomeChar(c: number, r: number, lon: number, lat: number): string {
  const n = deterministicNoise(c, r);
  if (inAnySimplePoly(lon, lat, MOUNTAIN_ZONES)) {
    return n > 0.24 ? '^' : 'f';
  }
  if (inAnySimplePoly(lon, lat, DESERT_ZONES)) {
    return n > 0.14 ? 'd' : '.';
  }
  if (inAnySimplePoly(lon, lat, FOREST_ZONES)) {
    return n > 0.28 ? 'f' : '.';
  }
  return n > 0.87 ? 'f' : '.';
}

export interface NaturalEarthRaster {
  terrainRows: string[];
  tileCountryMap: Record<string, string>;
}

let cachedRaster: NaturalEarthRaster | null = null;

/**
 * Rasterizes the authentic Natural Earth 1:50m world polygons directly onto our
 * high-granularity 168x92 hex grid using a 10x10-degree spatial bucket index
 * (~20x faster than scanning all countries!).
 */
export function getNaturalEarthRaster(): NaturalEarthRaster {
  if (cachedRaster) return cachedRaster;

  const { features } = getDecodedGeo();
  const terrainGrid: string[][] = Array.from({ length: WORLD_ROWS }, () =>
    Array.from({ length: WORLD_COLS }, () => '~')
  );
  const tileCountryMap: Record<string, string> = {};

  // Build 10x10-degree spatial lookup buckets (36 cols x 18 rows)
  const BUCKET_COLS = 36;
  const BUCKET_ROWS = 18;
  const buckets: AtlasCountryFeature[][] = Array.from(
    { length: BUCKET_COLS * BUCKET_ROWS },
    () => []
  );

  for (const feat of features) {
    const [minLon, minLat, maxLon, maxLat] = feat.bboxLonLat;
    const x0 = Math.max(0, Math.min(BUCKET_COLS - 1, Math.floor((minLon + 180) / 10)));
    const x1 = Math.max(0, Math.min(BUCKET_COLS - 1, Math.floor((maxLon + 180) / 10)));
    const y0 = Math.max(0, Math.min(BUCKET_ROWS - 1, Math.floor((minLat + 90) / 10)));
    const y1 = Math.max(0, Math.min(BUCKET_ROWS - 1, Math.floor((maxLat + 90) / 10)));
    for (let by = y0; by <= y1; by++) {
      for (let bx = x0; bx <= x1; bx++) {
        buckets[by * BUCKET_COLS + bx].push(feat);
      }
    }
  }

  const subOffsets: ReadonlyArray<readonly [number, number]> = [
    [0, 0],
    [-0.24, 0],
    [0.24, 0],
    [0, -0.24],
    [0, 0.24],
  ];

  for (let r = 1; r < WORLD_ROWS - 1; r++) {
    for (let c = 1; c < WORLD_COLS - 1; c++) {
      let matchedCountry: string | null = null;
      let sampleLon = 0;
      let sampleLat = 0;

      for (let s = 0; s < subOffsets.length; s++) {
        const [dc, dr] = subOffsets[s];
        const [lon, lat] = gridToLonLat(c + dc, r + dr);
        if (s === 0) {
          sampleLon = lon;
          sampleLat = lat;
        }
        const bx = Math.max(0, Math.min(BUCKET_COLS - 1, Math.floor((lon + 180) / 10)));
        const by = Math.max(0, Math.min(BUCKET_ROWS - 1, Math.floor((lat + 90) / 10)));
        const candidates = buckets[by * BUCKET_COLS + bx];
        if (candidates.length === 0) continue;
        const hit = findNaturalEarthCountryAt(lon, lat, candidates);
        if (hit) {
          matchedCountry = hit;
          break;
        }
      }

      if (!matchedCountry) continue;
      tileCountryMap[hexKey(c, r)] = matchedCountry;
      terrainGrid[r][c] = pickBiomeChar(c, r, sampleLon, sampleLat);
    }
  }

  cachedRaster = {
    terrainRows: terrainGrid.map((row) => row.join('')),
    tileCountryMap,
  };
  return cachedRaster;
}
