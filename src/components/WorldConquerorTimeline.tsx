import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Flag,
  Globe,
  Layers,
  Pause,
  Play,
  Shield,
  Sparkles,
  Swords,
  Users,
} from 'lucide-react';
import {
  WC_HISTORICAL_ERA_INFO,
  WC_HISTORICAL_YEARS,
  WcCountryDef,
  WcHistoricalYear,
  WcPoliticalBloc,
  getCountryBloc,
  getEraBlocInfo,
  getEraCountries,
  getEraCountryMap,
  getEraRawToSovereignMap,
  getEraTerritoryLabel,
  getInitialCountryFaction,
  resolveEraSovereign,
} from '../game/worldConqueror/worldMapData';
import {
  WORLD_COLS,
  WORLD_ROWS,
  getEraBorderPath,
  getNaturalEarthRaster,
  getWorldAtlasVectorData,
} from '../game/worldConqueror/worldAtlasGeo';
import {
  getHistoricalFlagDataUri,
  getHistoricalFlagImage,
  prewarmEraFlagImages,
} from '../game/worldConqueror/worldFlags';
import { hexKey } from '../game/worldConqueror/worldConquerorData';

export type WcTimelineMapMode = 'sovereign' | 'blocs' | 'diplomacy';

interface EraHistoricalHighlight {
  countryId: string;
  label: string;
  detail: string;
}

const ERA_KEY_HIGHLIGHTS: Record<WcHistoricalYear, EraHistoricalHighlight[]> = {
  1939: [
    {
      countryId: 'germany',
      label: 'Tercer Reich (1939)',
      detail: 'Anexión de Austria (Ostmark) y Protectorado de Bohemia y Moravia; invasión de Polonia.',
    },
    {
      countryId: 'russia',
      label: 'Unión Soviética (URSS)',
      detail: 'Integra Ucrania, Bielorrusia, Kazajistán y Asia Central bajo la bandera roja de la hoz y el martillo.',
    },
    {
      countryId: 'india',
      label: 'Raj Británico e Imperios',
      detail: 'India, Pakistán, Bangladés y Birmania bajo el Pabellón Rojo del Raj; África bajo dominio colonial.',
    },
    {
      countryId: 'japan',
      label: 'Imperio del Japón',
      detail: 'Controla Corea y Formosa (Taiwán) bajo la bandera imperial del Sol Naciente de 16 rayos.',
    },
  ],
  1942: [
    {
      countryId: 'germany',
      label: 'Apogeo Territorial del Eje',
      detail: 'Ocupación alemana desde Francia, Bélgica, Países Bajos y Noruega hasta Polonia, Ucrania, Bielorrusia y Grecia.',
    },
    {
      countryId: 'japan',
      label: 'Esfera de Coprosperidad',
      detail: 'Japón ocupa Filipinas, Indias Orientales (Indonesia), Malaya, Birmania, Indochina y Nueva Guinea.',
    },
    {
      countryId: 'algeria',
      label: 'Francia Libre (De Gaulle)',
      detail: 'Resistencia desde Argel y África Ecuatorial Francesa con la bandera tricolor y la Cruz de Lorena.',
    },
    {
      countryId: 'china',
      label: 'República de China (Chongqing)',
      detail: 'Resiste en el interior con la bandera del Cielo Azul, Sol Blanco y Tierra Roja junto a los Aliados.',
    },
  ],
  1950: [
    {
      countryId: 'china',
      label: 'Nacen RP China y Taiwán (ROC)',
      detail: 'Pekín adopta la bandera roja de 5 estrellas (1949), mientras el Kuomintang mantiene la ROC en Taipéi.',
    },
    {
      countryId: 'south_korea',
      label: 'Guerra de Corea (1950)',
      detail: 'Choque directo entre Corea del Norte (apoyada por URSS y China) y Corea del Sur (Comando ONU / OTAN).',
    },
    {
      countryId: 'india',
      label: 'Descolonización de Asia',
      detail: 'Independencia de la República de la India (Ashoka Chakra), Pakistán (con Pakistán Oriental), Indonesia e Israel.',
    },
    {
      countryId: 'germany',
      label: 'Telón de Acero en Europa',
      detail: 'Alemania Occidental (RFA, capital Bonn) recupera la tricolor negro-rojo-oro frente al Bloque Soviético.',
    },
  ],
  1960: [
    {
      countryId: 'egypt',
      label: 'República Árabe Unida (R.A.U.)',
      detail: 'Unión política de Egipto y Siria bajo una sola soberanía y la bandera panárabe de dos estrellas verdes.',
    },
    {
      countryId: 'congo',
      label: '1960: El Año de África',
      detail: 'Independencia de Congo-Léopoldville (bandera azul de 7 estrellas doradas), Nigeria, Malí, Chad, Camerún y Somalia.',
    },
    {
      countryId: 'usa',
      label: 'EE. UU. (50 Estrellas) vs. URSS',
      detail: 'Estados Unidos estrena su bandera actual de 50 estrellas en plena carrera espacial y Guerra Fría.',
    },
    {
      countryId: 'cuba',
      label: 'Revolución Cubana en el Caribe',
      detail: 'Cuba se alinea con el Pacto de Varsovia, llevando la Guerra Fría al hemisferio occidental.',
    },
  ],
  1990: [
    {
      countryId: 'germany',
      label: 'Reunificación Alemana (1990)',
      detail: 'Caída del Muro de Berlín: Alemania vuelve a unificarse con capital en Berlín dentro de la OTAN.',
    },
    {
      countryId: 'russia',
      label: 'Último Año de la URSS (1990)',
      detail: 'La Unión Soviética conserva aún sus 15 repúblicas mientras Polonia, Hungría, Checoslovaquia y Rumanía se democratizan.',
    },
    {
      countryId: 'congo',
      label: 'Zaire, Yugoslavia y Libia Verde',
      detail: 'Existen la República del Zaire (antorcha), la RFS de Yugoslavia (estrella roja) y la Gran Yamahiriya Libia (bandera verde).',
    },
    {
      countryId: 'iraq',
      label: 'Crisis del Golfo (1990)',
      detail: 'El Irak Baazista (bandera de 3 estrellas verdes) desafía a la Coalición Internacional.',
    },
  ],
  2026: [
    {
      countryId: 'ukraine',
      label: '95 Naciones Soberanas Modernas',
      detail: 'Mapa contemporáneo tras la disolución de la URSS, Yugoslavia y Checoslovaquia con fronteras 1:50m actuales.',
    },
    {
      countryId: 'south_africa',
      label: 'Banderas Contemporáneas',
      detail: 'Sudáfrica post-Apartheid, R. D. del Congo, Federación de Rusia, Serbia, Kazajistán, Uzbekistán y Myanmar actual.',
    },
    {
      countryId: 'usa',
      label: 'Alianza Occidental (OTAN + Indo-Pacífico)',
      detail: 'EE. UU., Unión Europea, Reino Unido, Japón, Corea del Sur, Australia y aliados hemisféricos.',
    },
    {
      countryId: 'china',
      label: 'Pacto Euroasiático y Mundo Multipolar',
      detail: 'China, Rusia, Irán y sus aliados frente a las grandes potencias emergentes No Alineadas.',
    },
  ],
};

const ERA_REPRESENTATIVE_FLAGS: Record<WcHistoricalYear, string[]> = {
  1939: ['germany', 'uk', 'russia', 'japan', 'usa', 'italy', 'india', 'china'],
  1942: ['germany', 'japan', 'usa', 'russia', 'algeria', 'uk', 'china', 'italy'],
  1950: ['usa', 'russia', 'china', 'south_korea', 'north_korea', 'india', 'germany', 'taiwan'],
  1960: ['usa', 'russia', 'egypt', 'congo', 'france', 'cuba', 'nigeria', 'canada'],
  1990: ['usa', 'russia', 'germany', 'serbia', 'congo', 'iraq', 'libya', 'south_africa'],
  2026: ['usa', 'china', 'russia', 'spain', 'ukraine', 'brazil', 'india', 'south_africa'],
};

interface WorldConquerorTimelineProps {
  selectedEraYear: WcHistoricalYear;
  selectedCountryId: string;
  onSelectEraYear: (year: WcHistoricalYear) => void;
  onSelectCountry: (countryId: string) => void;
  onStartWorldConquest?: (countryId: string, eraYear: WcHistoricalYear) => void;
}

export const WorldConquerorTimeline: React.FC<WorldConquerorTimelineProps> = ({
  selectedEraYear,
  selectedCountryId,
  onSelectEraYear,
  onSelectCountry,
  onStartWorldConquest,
}) => {
  const [mapMode, setMapMode] = useState<WcTimelineMapMode>('sovereign');
  const [showMapPreview, setShowMapPreview] = useState<boolean>(true);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
  const [hoveredCountryId, setHoveredCountryId] = useState<string | null>(null);
  const mapCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const eraIndex = WC_HISTORICAL_YEARS.indexOf(selectedEraYear);
  const eraInfo = WC_HISTORICAL_ERA_INFO[selectedEraYear];
  const eraCountries = useMemo(() => getEraCountries(selectedEraYear), [selectedEraYear]);
  const eraCountryMap = useMemo(() => getEraCountryMap(selectedEraYear), [selectedEraYear]);
  const eraBlocInfo = useMemo(() => getEraBlocInfo(selectedEraYear), [selectedEraYear]);
  const rawToSovereign = useMemo(() => getEraRawToSovereignMap(selectedEraYear), [selectedEraYear]);

  const resolvedSelectedId = resolveEraSovereign(selectedCountryId, selectedEraYear);
  const chosenCountry: WcCountryDef = eraCountryMap[resolvedSelectedId] ?? eraCountries[0];
  const inspectedCountry: WcCountryDef =
    (hoveredCountryId ? eraCountryMap[hoveredCountryId] : null) ?? chosenCountry;

  // Prewarm all era flag images for instant canvas rendering
  useEffect(() => {
    prewarmEraFlagImages(
      eraCountries.map((c) => c.id),
      selectedEraYear
    );
  }, [eraCountries, selectedEraYear]);

  // Optional auto-cycle historical timeline tour
  useEffect(() => {
    if (!isAutoPlaying) return;
    const timer = window.setInterval(() => {
      const idx = WC_HISTORICAL_YEARS.indexOf(selectedEraYear);
      const nextYear = WC_HISTORICAL_YEARS[(idx + 1) % WC_HISTORICAL_YEARS.length];
      onSelectEraYear(nextYear);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [isAutoPlaying, selectedEraYear, onSelectEraYear]);

  // Compute geopolitical bloc statistics & territory share for the active year
  const blocBreakdown = useMemo(() => {
    const raster = getNaturalEarthRaster();
    const tileCounts: Record<WcPoliticalBloc, number> = {
      allies: 0,
      pact: 0,
      non_aligned: 0,
    };
    let totalLandTiles = 0;
    for (const rawCid of Object.values(raster.tileCountryMap)) {
      if (!rawCid) continue;
      const sovId = rawToSovereign[rawCid] ?? rawCid;
      const bloc = getCountryBloc(sovId, selectedEraYear);
      tileCounts[bloc] += 1;
      totalLandTiles += 1;
    }

    const byBloc: Record<WcPoliticalBloc, WcCountryDef[]> = {
      allies: [],
      pact: [],
      non_aligned: [],
    };
    for (const c of eraCountries) {
      const b = getCountryBloc(c.id, selectedEraYear);
      byBloc[b].push(c);
    }
    for (const b of ['allies', 'pact', 'non_aligned'] as const) {
      byBloc[b].sort((a, c) => a.tier - c.tier);
    }

    const safeTotal = Math.max(1, totalLandTiles);
    return (['allies', 'pact', 'non_aligned'] as const).map((blocId) => ({
      blocId,
      info: eraBlocInfo[blocId],
      countries: byBloc[blocId],
      landPct: Math.round((tileCounts[blocId] / safeTotal) * 100),
    }));
  }, [eraBlocInfo, eraCountries, rawToSovereign, selectedEraYear]);

  const handleStepEra = useCallback(
    (delta: number) => {
      setIsAutoPlaying(false);
      const nextIdx =
        (WC_HISTORICAL_YEARS.indexOf(selectedEraYear) + delta + WC_HISTORICAL_YEARS.length) %
        WC_HISTORICAL_YEARS.length;
      onSelectEraYear(WC_HISTORICAL_YEARS[nextIdx]);
    },
    [onSelectEraYear, selectedEraYear]
  );

  // Render the 1:50m Interactive Historical Geopolitical World Map Preview
  useEffect(() => {
    if (!showMapPreview) return;
    const canvas = mapCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const lowDpr =
      (typeof navigator !== 'undefined' && (navigator.hardwareConcurrency ?? 4) <= 4) ||
      window.innerWidth <= 820;
    const dpr = lowDpr ? 1 : Math.min(1.5, window.devicePixelRatio || 1);
    const cssW = canvas.clientWidth || 560;
    const cssH = canvas.clientHeight || 255;
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }

    const vec = getWorldAtlasVectorData();
    const scaleX = (cssW * dpr) / vec.worldUnitWidth;
    const scaleY = (cssH * dpr) / vec.worldUnitHeight;

    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. Deep ocean cartographic background with subtle lat/lon grid
    const oceanGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    oceanGrad.addColorStop(0, '#041226');
    oceanGrad.addColorStop(0.5, '#071d38');
    oceanGrad.addColorStop(1, '#041020');
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 6; i++) {
      const y = (canvas.height * i) / 6;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
    for (let i = 1; i < 8; i++) {
      const x = (canvas.width * i) / 8;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }

    // 2. Transform into 1:50m world unit space
    ctx.save();
    ctx.scale(scaleX, scaleY);

    // Paint each country polygon according to the active Historical Year and Map Mode
    for (const [rawCid, path] of vec.countryPaths.entries()) {
      const sovId = rawToSovereign[rawCid] ?? rawCid;
      const sovCountry = eraCountryMap[sovId];
      const isSelectedSov = sovId === chosenCountry.id;
      const isHoveredSov = hoveredCountryId !== null && sovId === hoveredCountryId;

      let fillHex = '#334155';
      if (mapMode === 'sovereign') {
        fillHex = sovCountry?.colorHex ?? '#475569';
      } else if (mapMode === 'blocs') {
        const bloc = getCountryBloc(sovId, selectedEraYear);
        fillHex =
          bloc === 'allies'
            ? '#0284c7'
            : bloc === 'pact'
            ? '#dc2626'
            : '#d97706';
      } else {
        const rel = getInitialCountryFaction(sovId, chosenCountry.id, selectedEraYear);
        fillHex =
          rel === 'player'
            ? '#f59e0b'
            : rel === 'ally'
            ? '#10b981'
            : rel === 'enemy'
            ? '#e11d48'
            : '#475569';
      }

      ctx.fillStyle = fillHex;
      ctx.globalAlpha = isSelectedSov ? 0.96 : isHoveredSov ? 0.88 : 0.72;
      ctx.fill(path);

      if (isSelectedSov || isHoveredSov) {
        ctx.fillStyle = isSelectedSov ? 'rgba(250, 204, 21, 0.28)' : 'rgba(255, 255, 255, 0.18)';
        ctx.fill(path);
      }
    }

    // 3. Draw dissolved historical 1:50m international borders for this year
    ctx.globalAlpha = 1;
    const eraBorders = getEraBorderPath(String(selectedEraYear), rawToSovereign);
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.45)';
    ctx.lineWidth = 0.9 / Math.min(scaleX, scaleY);
    ctx.stroke(eraBorders);

    // 4. Crispcontinental coastlines
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
    ctx.lineWidth = 1.05 / Math.min(scaleX, scaleY);
    ctx.stroke(vec.coastPath);

    // 5. Highlight selected sovereign power's territories outline
    for (const [rawCid, path] of vec.countryPaths.entries()) {
      const sovId = rawToSovereign[rawCid] ?? rawCid;
      if (sovId === chosenCountry.id) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.85 / Math.min(scaleX, scaleY);
        ctx.stroke(path);
      }
    }
    ctx.restore();

    // 6. Draw capital markers & authentic miniature flags for major powers + selected country
    const majorSovereigns = eraCountries.filter(
      (c) => c.tier === 1 || c.id === chosenCountry.id || c.id === hoveredCountryId
    );
    for (const country of majorSovereigns) {
      const wx = (country.col + 0.5 * (country.row & 1)) * Math.sqrt(3);
      const wy = country.row * 1.5;
      const px = wx * scaleX;
      const py = wy * scaleY;
      const isChosen = country.id === chosenCountry.id;

      // Capital beacon ring
      ctx.beginPath();
      ctx.arc(px, py, isChosen ? 5.5 * dpr : 3.2 * dpr, 0, Math.PI * 2);
      ctx.fillStyle = isChosen ? '#fde047' : '#ffffff';
      ctx.fill();
      ctx.lineWidth = 1.2 * dpr;
      ctx.strokeStyle = '#020617';
      ctx.stroke();

      // Draw authentic historical flag badge above capital
      const flagImg = getHistoricalFlagImage(country.id, selectedEraYear);
      const fw = (isChosen ? 18 : 13) * dpr;
      const fh = (isChosen ? 12 : 8.5) * dpr;
      const fx = px - fw / 2;
      const fy = py - fh - (isChosen ? 7 : 4.5) * dpr;
      if (flagImg) {
        ctx.fillStyle = '#020617';
        ctx.fillRect(fx - 1, fy - 1, fw + 2, fh + 2);
        ctx.drawImage(flagImg, fx, fy, fw, fh);
        ctx.strokeStyle = isChosen ? '#fde047' : 'rgba(255,255,255,0.75)';
        ctx.lineWidth = isChosen ? 1.4 * dpr : 0.8 * dpr;
        ctx.strokeRect(fx, fy, fw, fh);
      }
    }

    ctx.restore();
  }, [
    chosenCountry,
    eraCountries,
    eraCountryMap,
    hoveredCountryId,
    mapMode,
    rawToSovereign,
    selectedEraYear,
    showMapPreview,
  ]);

  // Handle click/hover on the 1:50m world map preview canvas to pick a country directly
  const resolveCountryFromCanvasEvent = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>): string | null => {
      const canvas = mapCanvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const u = (e.clientX - rect.left) / rect.width;
      const v = (e.clientY - rect.top) / rect.height;
      const col = Math.max(1, Math.min(WORLD_COLS - 2, Math.round(u * WORLD_COLS)));
      const row = Math.max(1, Math.min(WORLD_ROWS - 2, Math.round(v * WORLD_ROWS)));
      const raster = getNaturalEarthRaster();
      const rawCid =
        raster.tileCountryMap[hexKey(col, row)] ??
        raster.tileCountryMap[hexKey(col + 1, row)] ??
        raster.tileCountryMap[hexKey(col - 1, row)] ??
        raster.tileCountryMap[hexKey(col, row + 1)] ??
        raster.tileCountryMap[hexKey(col, row - 1)];
      if (!rawCid) return null;
      return resolveEraSovereign(rawCid, selectedEraYear);
    },
    [selectedEraYear]
  );

  const progressPct = (eraIndex / Math.max(1, WC_HISTORICAL_YEARS.length - 1)) * 100;

  return (
    <div className="rounded-xl bg-[#050e1d]/95 border border-amber-400/35 p-3 sm:p-4 space-y-3 shadow-xl">
      {/* 1. TIMELINE HEADER + ERA STEP CONTROLS + AUTO-TOUR */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300">
            <Clock className="w-4 h-4" />
          </span>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-black uppercase tracking-wider text-amber-300">
                Línea del Tiempo Geopolítica Interactiva (1939 – 2026)
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-400/30">
                Año Activo: {selectedEraYear} • {eraCountries.length} Naciones Soberanas
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Selecciona cualquier año en la línea del tiempo o haz clic sobre el mapa mundial para explorar sus fronteras, bloques y banderas históricas
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => handleStepEra(-1)}
            className="px-2.5 py-1 rounded-lg bg-[#0b1b33] hover:bg-[#132c52] border border-sky-400/30 text-[11px] font-bold text-slate-200 flex items-center gap-1 transition"
            title="Ir a la época histórica anterior"
          >
            <ChevronLeft className="w-3.5 h-3.5 text-amber-300" />
            <span>Era Anterior</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAutoPlaying((prev) => !prev)}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 transition ${
              isAutoPlaying
                ? 'bg-amber-500 text-slate-950 border-amber-300 shadow'
                : 'bg-[#0b1b33] hover:bg-[#132c52] text-amber-300 border-amber-400/40'
            }`}
            title="Recorrer automáticamente los 6 años históricos (1939 → 2026)"
          >
            {isAutoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isAutoPlaying ? 'Pausar Línea' : 'Recorrido 1939→2026'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleStepEra(1)}
            className="px-2.5 py-1 rounded-lg bg-[#0b1b33] hover:bg-[#132c52] border border-sky-400/30 text-[11px] font-bold text-slate-200 flex items-center gap-1 transition"
            title="Ir a la siguiente época histórica"
          >
            <span>Siguiente Era</span>
            <ChevronRight className="w-3.5 h-3.5 text-amber-300" />
          </button>

          <button
            type="button"
            onClick={() => setShowMapPreview((prev) => !prev)}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 transition ${
              showMapPreview
                ? 'bg-sky-600/30 text-sky-200 border-sky-400/50'
                : 'bg-[#0b1b33] text-slate-300 border-sky-400/20'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{showMapPreview ? 'Ocultar Atlas' : 'Ver Atlas Histórico'}</span>
          </button>
        </div>
      </div>

      {/* 2. INTERACTIVE CHRONOLOGICAL TRACK WITH CONNECTED NODES (1939 ──●── 1942 ──●── 1950 ──●── 1960 ──●── 1990 ──●── 2026) */}
      <div className="relative pt-2 pb-1 px-2">
        {/* Horizontal Connecting Rail */}
        <div className="hidden lg:block absolute left-14 right-14 top-[24px] h-1.5 rounded-full bg-slate-800/90 border border-sky-400/20 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-amber-500 via-amber-400 to-sky-400 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* 6 Interactive Chronological Milestone Cards */}
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {WC_HISTORICAL_YEARS.map((yr, idx) => {
            const info = WC_HISTORICAL_ERA_INFO[yr];
            const isSelected = yr === selectedEraYear;
            const isPastOrCurrent = idx <= eraIndex;
            const yrCountriesCount = getEraCountries(yr).length;
            const flagIds = ERA_REPRESENTATIVE_FLAGS[yr] ?? [];

            return (
              <button
                key={yr}
                type="button"
                onClick={() => {
                  setIsAutoPlaying(false);
                  onSelectEraYear(yr);
                }}
                className={`group relative rounded-xl p-2.5 border text-left transition flex flex-col justify-between gap-1.5 ${
                  isSelected
                    ? 'bg-gradient-to-b from-amber-500/30 via-amber-500/15 to-[#09182e] border-amber-400 text-amber-100 shadow-lg shadow-amber-950/50 ring-1 ring-amber-300/60'
                    : 'bg-[#071326]/95 hover:bg-[#0d2140] border-sky-400/25 hover:border-amber-400/50 text-slate-200'
                }`}
              >
                {/* Top Row: Chronological Node Dot + Year + Sovereign Count */}
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-3 h-3 rounded-full border-2 flex items-center justify-center transition ${
                        isSelected
                          ? 'bg-amber-400 border-white shadow-[0_0_10px_#fbbf24] scale-110'
                          : isPastOrCurrent
                          ? 'bg-amber-500/60 border-amber-300/80'
                          : 'bg-slate-800 border-slate-500'
                      }`}
                    />
                    <span
                      className={`text-base font-black tabular-nums tracking-tight ${
                        isSelected ? 'text-amber-300' : 'text-sky-300 group-hover:text-amber-200'
                      }`}
                    >
                      {yr}
                    </span>
                  </div>
                  <span
                    className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded border tabular-nums ${
                      isSelected
                        ? 'bg-amber-500/25 text-amber-200 border-amber-400/45'
                        : 'bg-slate-900/85 text-slate-300 border-slate-700/60'
                    }`}
                  >
                    {yrCountriesCount} países
                  </span>
                </div>

                {/* Middle Row: Authentic Era Flags Showcase */}
                <div className="flex items-center gap-1 flex-wrap">
                  {flagIds.slice(0, 6).map((cid) => (
                    <span
                      key={`${yr}-flag-${cid}`}
                      className="inline-block w-4 h-2.5 rounded-[2px] overflow-hidden border border-white/35 shadow-xs shrink-0 bg-slate-900"
                    >
                      <img
                        src={getHistoricalFlagDataUri(cid, yr)}
                        alt=""
                        className="w-full h-full object-cover block"
                        draggable={false}
                      />
                    </span>
                  ))}
                </div>

                {/* Bottom Row: Era Short Title & Geopolitical Subtitle */}
                <div>
                  <div className="text-[10.5px] font-extrabold text-slate-100 truncate leading-tight">
                    {info.shortTitle}
                  </div>
                  <div className="text-[9px] text-slate-400 truncate leading-tight mt-0.5">
                    {info.badge}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. INTERACTIVE 1:50m HISTORICAL WORLD ATLAS PREVIEW + GEOPOLITICAL DOSSIER */}
      {showMapPreview && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-1">
          {/* Left 7 cols: Interactive 1:50m Geopolitical World Map Canvas */}
          <div className="lg:col-span-7 rounded-xl bg-[#040c18] border border-sky-400/30 p-2.5 flex flex-col justify-between gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-amber-300" />
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-100">
                  Atlas Geopolítico {selectedEraYear} (Clic en cualquier territorio para elegir país)
                </span>
              </div>

              {/* 3 Map Coloring Mode Toggles */}
              <div className="flex items-center gap-1 bg-[#081529] p-0.5 rounded-lg border border-sky-400/25 text-[10px] font-bold">
                {(
                  [
                    ['sovereign', 'Soberanía e Imperios'],
                    ['blocs', 'Bloques'],
                    ['diplomacy', 'Diplomacia'],
                  ] as const
                ).map(([modeKey, label]) => (
                  <button
                    key={modeKey}
                    type="button"
                    onClick={() => setMapMode(modeKey)}
                    className={`px-2 py-0.5 rounded-md transition ${
                      mapMode === modeKey
                        ? 'bg-amber-500 text-slate-950 font-black'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Canvas Container */}
            <div className="relative w-full h-48 sm:h-56 rounded-lg overflow-hidden border border-sky-400/25 bg-[#041226]">
              <canvas
                ref={mapCanvasRef}
                onClick={(e) => {
                  const cid = resolveCountryFromCanvasEvent(e);
                  if (cid) onSelectCountry(cid);
                }}
                onMouseMove={(e) => {
                  const cid = resolveCountryFromCanvasEvent(e);
                  setHoveredCountryId(cid);
                }}
                onMouseLeave={() => setHoveredCountryId(null)}
                className="w-full h-full block cursor-pointer"
              />

              {/* Floating Era & Selected/Hovered Country Overlay Badge */}
              <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#040b16]/95 border border-sky-300/30 text-[10.5px]">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-block w-6 h-4 rounded-[3px] overflow-hidden border border-white/40 shrink-0">
                    <img
                      src={getHistoricalFlagDataUri(inspectedCountry.id, selectedEraYear)}
                      alt=""
                      className="w-full h-full object-cover block"
                    />
                  </span>
                  <div className="min-w-0">
                    <div className="font-black text-slate-100 truncate">
                      {inspectedCountry.name}{' '}
                      <span className="text-amber-300 font-bold">({selectedEraYear})</span>
                    </div>
                    <div className="text-[9.5px] text-slate-400 truncate">
                      Capital: <strong className="text-slate-200">{inspectedCountry.capital}</strong>
                      {inspectedCountry.controlledTerritoryNames &&
                      inspectedCountry.controlledTerritoryNames.length > 0
                        ? ` • +${inspectedCountry.controlledTerritoryNames.length} territorios integrados`
                        : ''}
                    </div>
                  </div>
                </div>

                {onStartWorldConquest && (
                  <button
                    type="button"
                    onClick={() => onStartWorldConquest(chosenCountry.id, selectedEraYear)}
                    className="pointer-events-auto px-2.5 py-1 rounded-md bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] uppercase tracking-wider flex items-center gap-1 shadow"
                  >
                    <Flag className="w-3 h-3" />
                    <span>Desplegar en {selectedEraYear}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right 5 cols: Era Geopolitical Blocs Balance + Key Historical Milestones */}
          <div className="lg:col-span-5 rounded-xl bg-[#040c18] border border-sky-400/30 p-3 flex flex-col justify-between gap-2.5">
            {/* Geopolitical Bloc Balance in Selected Year */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="font-black uppercase tracking-wider text-sky-300 flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-amber-300" />
                  Bloques Geopolíticos en {selectedEraYear}
                </span>
                <span className="text-slate-400 font-bold tabular-nums">
                  % Superficie Mundial
                </span>
              </div>

              {/* Stacked Global Power Bar */}
              <div className="h-2.5 w-full rounded-full bg-slate-900 overflow-hidden flex border border-slate-700/80">
                {blocBreakdown.map((b) => (
                  <div
                    key={b.blocId}
                    style={{
                      width: `${Math.max(6, b.landPct)}%`,
                      backgroundColor: b.info.colorHex,
                    }}
                    className="h-full transition-all duration-300"
                    title={`${b.info.name}: ${b.landPct}% del territorio mundial`}
                  />
                ))}
              </div>

              {/* 3 Bloc Cards with Clickable Leading Nations & Historical Flags */}
              <div className="space-y-1.5 pt-0.5">
                {blocBreakdown.map((b) => (
                  <div
                    key={b.blocId}
                    className="px-2.5 py-1.5 rounded-lg bg-[#081529]/90 border border-sky-400/15 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: b.info.colorHex }}
                        />
                        <span className="text-[10.5px] font-black text-slate-100 truncate">
                          {b.info.name}
                        </span>
                        <span className="text-[9.5px] font-bold text-slate-400 tabular-nums shrink-0">
                          ({b.countries.length} países • {b.landPct}%)
                        </span>
                      </div>
                    </div>

                    {/* Top 5 Sovereign Flags in this Bloc (Clickable!) */}
                    <div className="flex items-center gap-1 shrink-0">
                      {b.countries.slice(0, 5).map((c) => (
                        <button
                          key={`${selectedEraYear}-${b.blocId}-${c.id}`}
                          type="button"
                          onClick={() => onSelectCountry(c.id)}
                          className={`w-5 h-3.5 rounded-[2px] overflow-hidden border transition ${
                            c.id === chosenCountry.id
                              ? 'border-amber-300 ring-1 ring-amber-400 scale-110'
                              : 'border-white/35 hover:scale-110'
                          }`}
                          title={`${c.name} (${c.capital})`}
                        >
                          <img
                            src={getHistoricalFlagDataUri(c.id, selectedEraYear)}
                            alt={c.name}
                            className="w-full h-full object-cover block"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Key Historical Territorial & Flag Changes of the Selected Year */}
            <div className="space-y-1.5 pt-1 border-t border-sky-400/15">
              <div className="text-[10px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                <span>Cambios Geopolíticos y Banderas Clave en {selectedEraYear}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {ERA_KEY_HIGHLIGHTS[selectedEraYear].map((hl, i) => {
                  const hlSovId = resolveEraSovereign(hl.countryId, selectedEraYear);
                  const isChosen = hlSovId === chosenCountry.id;
                  return (
                    <button
                      key={`${selectedEraYear}-hl-${i}`}
                      type="button"
                      onClick={() => onSelectCountry(hlSovId)}
                      className={`px-2 py-1.5 rounded-lg border text-left transition flex items-start gap-2 ${
                        isChosen
                          ? 'bg-amber-500/20 border-amber-400/70 text-amber-100'
                          : 'bg-[#081529]/80 hover:bg-[#0e2240] border-sky-400/20 text-slate-200'
                      }`}
                    >
                      <span className="inline-block w-5 h-3.5 rounded-[2px] overflow-hidden border border-white/40 shrink-0 mt-0.5">
                        <img
                          src={getHistoricalFlagDataUri(hlSovId, selectedEraYear)}
                          alt=""
                          className="w-full h-full object-cover block"
                        />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[10px] font-black text-slate-100 truncate leading-tight">
                          {hl.label}
                        </div>
                        <div className="text-[9px] text-slate-400 line-clamp-2 leading-snug mt-0.5">
                          {hl.detail}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface WorldConquerorHudTimelineBarProps {
  activeEraYear: WcHistoricalYear;
  playerCountryId: string;
  onSwitchEraInGame: (newYear: WcHistoricalYear) => void;
}

/**
 * Compact interactive timeline bar for the live 2.5D Global Map HUD & Diplomacy Drawer.
 * Allows switching between 1939, 1942, 1950, 1960, 1990, and 2026 directly on the global map!
 */
export const WorldConquerorHudTimelineBar: React.FC<WorldConquerorHudTimelineBarProps> = ({
  activeEraYear,
  playerCountryId,
  onSwitchEraInGame,
}) => {
  const eraInfo = WC_HISTORICAL_ERA_INFO[activeEraYear];
  const eraCountriesCount = getEraCountries(activeEraYear).length;
  const resolvedPlayerId = resolveEraSovereign(playerCountryId, activeEraYear);
  const playerCountry = getEraCountryMap(activeEraYear)[resolvedPlayerId];

  const handleStep = (delta: number) => {
    const idx = WC_HISTORICAL_YEARS.indexOf(activeEraYear);
    const nextIdx = (idx + delta + WC_HISTORICAL_YEARS.length) % WC_HISTORICAL_YEARS.length;
    onSwitchEraInGame(WC_HISTORICAL_YEARS[nextIdx]);
  };

  return (
    <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#081529]/98 via-[#0d2140]/98 to-[#081529]/98 border border-amber-400/45 shadow-xl text-xs">
      <div className="flex items-center gap-2">
        <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
        <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
          Línea del Tiempo:
        </span>
        {playerCountry && (
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#040b16]/90 border border-sky-400/25">
            <span className="inline-block w-4 h-3 rounded-[2px] overflow-hidden border border-white/40 shrink-0">
              <img
                src={getHistoricalFlagDataUri(playerCountry.id, activeEraYear)}
                alt=""
                className="w-full h-full object-cover block"
              />
            </span>
            <span className="text-[10.5px] font-black text-slate-100">{playerCountry.name}</span>
          </div>
        )}
      </div>

      {/* Year Pills along a connected timeline */}
      <div className="flex items-center gap-1 flex-wrap">
        <button
          type="button"
          onClick={() => handleStep(-1)}
          className="p-1 rounded-md bg-[#050d1a] hover:bg-[#13294b] border border-sky-400/30 text-amber-300"
          title="Año histórico anterior"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        {WC_HISTORICAL_YEARS.map((yr) => {
          const isCurrent = yr === activeEraYear;
          const sovForYr = resolveEraSovereign(playerCountryId, yr);
          return (
            <button
              key={yr}
              type="button"
              onClick={() => {
                if (yr !== activeEraYear) onSwitchEraInGame(yr);
              }}
              className={`px-2 py-0.5 rounded-lg border text-[10.5px] font-black tabular-nums flex items-center gap-1 transition ${
                isCurrent
                  ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-md scale-105'
                  : 'bg-[#050d1a]/90 hover:bg-[#102646] text-slate-200 border-sky-400/25 hover:border-amber-400/50'
              }`}
              title={`Cambiar mapa global al año ${yr} (${WC_HISTORICAL_ERA_INFO[yr].shortTitle})`}
            >
              <span className="inline-block w-3.5 h-2.5 rounded-[2px] overflow-hidden border border-black/30 shrink-0">
                <img
                  src={getHistoricalFlagDataUri(sovForYr, yr)}
                  alt=""
                  className="w-full h-full object-cover block"
                />
              </span>
              <span>{yr}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => handleStep(1)}
          className="p-1 rounded-md bg-[#050d1a] hover:bg-[#13294b] border border-sky-400/30 text-amber-300"
          title="Siguiente año histórico"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="hidden xl:flex items-center gap-1.5 text-[10px] text-sky-200/90 font-semibold">
        <span>{eraInfo.shortTitle}</span>
        <span className="text-slate-500">•</span>
        <span className="text-amber-300 font-bold tabular-nums">{eraCountriesCount} países</span>
      </div>
    </div>
  );
};
