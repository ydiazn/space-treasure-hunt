import React, { useState } from 'react';
import {
  ArrowLeft,
  CloudRain,
  MapPin,
  Moon,
  Palette,
  RotateCcw,
  Save,
  Shirt,
  Sun,
  Sunset,
  UserCog,
  Users,
} from 'lucide-react';
import {
  cloneTeam,
  Club,
  computeOvr,
  FootballPlayer,
  getClubAverageOvr,
  KitPattern,
  PlayerAttributes,
  STADIUMS,
  StadiumId,
} from '../../game/futbol/futbolData';
import { MatchWeather } from '../../game/futbol/futbolEngine';

interface FutbolCustomizationScreenProps {
  allTeams: Record<string, Club>;
  selectedStadiumId: StadiumId;
  preferredWeather: MatchWeather;
  onSaveCustomTeam: (team: Club) => void;
  onResetCustomTeam: (teamId: string) => void;
  onChangeStadiumAndWeather: (stadiumId: StadiumId, weather: MatchWeather) => void;
  onBack: () => void;
}

const SWATCH_COLORS = [
  '#dc2626',
  '#1d4ed8',
  '#0284c7',
  '#38bdf8',
  '#16a34a',
  '#facc15',
  '#f97316',
  '#7c3aed',
  '#ffffff',
  '#0f172a',
  '#b91c1c',
  '#0d9488',
];

const KIT_PATTERNS: Array<{ id: KitPattern; label: string }> = [
  { id: 'stripes', label: 'Rayas Verticales' },
  { id: 'solid', label: 'Clásica Lisa' },
  { id: 'sash', label: 'Banda Diagonal' },
  { id: 'halves', label: 'Mitades' },
  { id: 'hoops', label: 'Franjas' },
  { id: 'diamond', label: 'Diamante' },
];

const CREST_STYLES: Array<{ id: Club['crestStyle']; label: string }> = [
  { id: 'shield', label: 'Escudo' },
  { id: 'crown', label: 'Corona' },
  { id: 'circle', label: 'Circular' },
  { id: 'diamond', label: 'Rombo' },
];

export const FutbolCustomizationScreen: React.FC<FutbolCustomizationScreenProps> = ({
  allTeams,
  selectedStadiumId,
  preferredWeather,
  onSaveCustomTeam,
  onResetCustomTeam,
  onChangeStadiumAndWeather,
  onBack,
}) => {
  const [tab, setTab] = useState<'teams' | 'kits' | 'players' | 'stadiums'>('kits');
  const [teamFilter, setTeamFilter] = useState<'all' | 'club' | 'national'>('all');
  const teamList = Object.values<Club>(allTeams).filter((t) =>
    teamFilter === 'all'
      ? true
      : teamFilter === 'national'
      ? t.teamType === 'national'
      : t.teamType !== 'national'
  );

  const [selectedTeamId, setSelectedTeamId] = useState<string>('bar');
  const activeTeam = allTeams[selectedTeamId] ?? Object.values<Club>(allTeams)[0];
  const [selectedPlayerIdx, setSelectedPlayerIdx] = useState<number>(9);
  const [savedToast, setSavedToast] = useState<string>('');

  const flashSaved = (msg: string) => {
    setSavedToast(msg);
    setTimeout(() => setSavedToast(''), 1800);
  };

  const updateTeamField = (patch: Partial<Club>) => {
    const updated = { ...cloneTeam(activeTeam), ...patch };
    onSaveCustomTeam(updated);
    flashSaved('Cambios guardados');
  };

  const activePlayer: FootballPlayer | undefined =
    activeTeam.roster[selectedPlayerIdx] ?? activeTeam.roster[0];

  const updatePlayer = (patch: Partial<FootballPlayer>, statPatch?: Partial<PlayerAttributes>) => {
    if (!activePlayer) return;
    const copy = cloneTeam(activeTeam);
    const idx = copy.roster.findIndex((p) => p.id === activePlayer.id);
    if (idx < 0) return;
    const mergedStats: PlayerAttributes = {
      ...copy.roster[idx].stats,
      ...(statPatch ?? {}),
    };
    copy.roster[idx] = {
      ...copy.roster[idx],
      ...patch,
      stats: mergedStats,
      ovr: computeOvr(copy.roster[idx].pos, mergedStats),
    };
    onSaveCustomTeam(copy);
    flashSaved('Jugador actualizado');
  };

  return (
    <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 max-w-6xl mx-auto w-full space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-white/15 text-xs font-bold text-white"
          >
            <ArrowLeft className="w-4 h-4" /> Menú
          </button>
          <div>
            <h2 className="text-lg sm:text-2xl font-black text-white flex items-center gap-2">
              <Palette className="w-6 h-6 text-amber-400" /> Centro de Personalización
            </h2>
            <p className="text-xs text-slate-300">
              Edita Clubes y Selecciones, Uniformes, Escudos, Jugadores, Estadios y Clima.
            </p>
          </div>
        </div>
        {savedToast && (
          <div className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-xs font-black text-emerald-300 flex items-center gap-1.5">
            <Save className="w-3.5 h-3.5" /> {savedToast}
          </div>
        )}
      </div>

      {/* Sub-navigation tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { id: 'teams' as const, label: 'Equipos y Selecciones', icon: Users },
          { id: 'kits' as const, label: 'Uniformes y Escudos', icon: Shirt },
          { id: 'players' as const, label: 'Editor de Jugadores', icon: UserCog },
          { id: 'stadiums' as const, label: 'Estadios y Clima', icon: MapPin },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-black transition-all ${
                active
                  ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                  : 'border-white/10 bg-slate-900/80 text-slate-300 hover:border-white/25'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Team Selector Bar (for teams / kits / players tabs) */}
      {tab !== 'stadiums' && (
        <div className="rounded-2xl border border-white/10 bg-slate-900/85 p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {(['all', 'club', 'national'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setTeamFilter(f)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black ${
                    teamFilter === f
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {f === 'all' ? 'Todos' : f === 'club' ? 'Clubes' : 'Selecciones'}
                </button>
              ))}
            </div>
            <button
              onClick={() => {
                onResetCustomTeam(activeTeam.id);
                flashSaved('Equipo restaurado');
              }}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-300"
            >
              <RotateCcw className="w-3 h-3" /> Restaurar {activeTeam.shortName}
            </button>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {teamList.map((t) => {
              const active = t.id === activeTeam.id;
              return (
                <button
                  key={t.id}
                  onClick={() => {
                    setSelectedTeamId(t.id);
                    setSelectedPlayerIdx(0);
                  }}
                  className={`shrink-0 flex items-center gap-2 px-3 py-2 rounded-xl border text-left transition-all ${
                    active
                      ? 'border-amber-400 bg-amber-500/15 text-white'
                      : 'border-white/10 bg-slate-950/60 text-slate-300'
                  }`}
                >
                  <div
                    className="w-6 h-6 rounded-md border border-white/25 flex items-center justify-center text-[9px] font-black text-white"
                    style={{
                      background: `linear-gradient(135deg, ${t.primaryColor} 55%, ${t.secondaryColor} 55%)`,
                    }}
                  >
                    {t.shortName}
                  </div>
                  <span className="text-xs font-bold whitespace-nowrap">{t.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 1: TEAMS OVERVIEW */}
      {tab === 'teams' && (
        <div className="rounded-2xl border border-white/15 bg-slate-900/85 p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <div className="text-xs font-black uppercase text-sky-300">Identidad del Equipo</div>
            <div>
              <label className="text-[11px] font-bold text-slate-400 block mb-1">Nombre del Equipo</label>
              <input
                type="text"
                value={activeTeam.name}
                maxLength={24}
                onChange={(e) => updateTeamField({ name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/15 text-sm font-bold text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-slate-400 block mb-1">Siglas (3 letras)</label>
                <input
                  type="text"
                  value={activeTeam.shortName}
                  maxLength={3}
                  onChange={(e) =>
                    updateTeamField({ shortName: e.target.value.toUpperCase().slice(0, 3) })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/15 text-sm font-black text-white uppercase"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-400 block mb-1">Ciudad / País</label>
                <input
                  type="text"
                  value={activeTeam.city}
                  maxLength={22}
                  onChange={(e) => updateTeamField({ city: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/15 text-sm font-bold text-white"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-slate-950/75 border border-white/10 p-4 flex flex-col justify-center items-center gap-2 text-center">
            <div
              className="w-20 h-20 flex items-center justify-center font-black text-xl text-white border-2 border-white/30 shadow-xl"
              style={{
                borderRadius:
                  activeTeam.crestStyle === 'circle'
                    ? '9999px'
                    : activeTeam.crestStyle === 'diamond'
                    ? '12px'
                    : '18px',
                background: `linear-gradient(135deg, ${activeTeam.primaryColor} 52%, ${activeTeam.secondaryColor} 52%)`,
              }}
            >
              <span className="drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">{activeTeam.shortName}</span>
            </div>
            <div className="text-base font-black text-white">{activeTeam.name}</div>
            <div className="text-xs text-slate-400">
              {activeTeam.teamType === 'national' ? 'Selección Nacional' : 'Club Profesional'} • OVR{' '}
              <span className="text-emerald-400 font-black">{getClubAverageOvr(activeTeam)}</span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: KITS & CRESTS */}
      {tab === 'kits' && (
        <div className="rounded-2xl border border-white/15 bg-slate-900/85 p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Live Kit Preview */}
          <div className="lg:col-span-4 rounded-2xl bg-gradient-to-b from-slate-950 to-blue-950/60 border border-white/10 p-5 flex flex-col items-center justify-center gap-3">
            <div className="text-xs font-black uppercase tracking-wider text-sky-300">
              Vista Previa del Uniforme
            </div>
            <svg viewBox="0 0 160 180" className="w-40 h-44 drop-shadow-2xl">
              {/* Shirt body */}
              <path
                d="M45 24 L65 18 Q80 28 95 18 L115 24 L144 50 L128 74 L112 62 L112 128 L48 128 L48 62 L32 74 L16 50 Z"
                fill={activeTeam.primaryColor}
                stroke="#ffffff55"
                strokeWidth="2"
              />
              {activeTeam.kitPattern === 'stripes' && (
                <>
                  <rect x="58" y="23" width="11" height="104" fill={activeTeam.secondaryColor} opacity="0.92" />
                  <rect x="75" y="25" width="11" height="102" fill={activeTeam.secondaryColor} opacity="0.92" />
                  <rect x="92" y="23" width="11" height="104" fill={activeTeam.secondaryColor} opacity="0.92" />
                </>
              )}
              {activeTeam.kitPattern === 'sash' && (
                <polygon points="52,22 72,22 110,127 90,127" fill={activeTeam.secondaryColor} opacity="0.92" />
              )}
              {activeTeam.kitPattern === 'halves' && (
                <rect x="80" y="22" width="32" height="106" fill={activeTeam.secondaryColor} opacity="0.92" />
              )}
              {activeTeam.kitPattern === 'hoops' && (
                <>
                  <rect x="49" y="48" width="62" height="14" fill={activeTeam.secondaryColor} opacity="0.92" />
                  <rect x="49" y="82" width="62" height="14" fill={activeTeam.secondaryColor} opacity="0.92" />
                </>
              )}
              {activeTeam.kitPattern === 'diamond' && (
                <polygon points="80,42 104,76 80,110 56,76" fill={activeTeam.secondaryColor} opacity="0.9" />
              )}
              {/* Crest badge */}
              <circle cx="96" cy="54" r="8" fill={activeTeam.accentColor} stroke="#fff" strokeWidth="1.5" />
              {/* Shirt Number */}
              <text
                x="80"
                y="96"
                textAnchor="middle"
                fill={activeTeam.accentColor}
                fontSize="26"
                fontWeight="900"
                stroke="#00000088"
                strokeWidth="2"
              >
                10
              </text>
              {/* Shorts */}
              <path
                d="M52 132 L108 132 L114 170 L84 170 L80 152 L76 170 L46 170 Z"
                fill={activeTeam.shortsColor}
                stroke="#ffffff44"
                strokeWidth="1.5"
              />
            </svg>
            <div className="text-xs font-black text-white">{activeTeam.name}</div>
          </div>

          {/* Kit Controls */}
          <div className="lg:col-span-8 space-y-4">
            {[
              { key: 'primaryColor' as const, label: 'Color Principal Camiseta' },
              { key: 'secondaryColor' as const, label: 'Color Secundario / Patrón' },
              { key: 'shortsColor' as const, label: 'Color Pantaloneta' },
              { key: 'accentColor' as const, label: 'Color Dorsal y Detalles' },
            ].map((row) => (
              <div key={row.key}>
                <div className="text-[11px] font-black text-slate-300 mb-1.5">{row.label}</div>
                <div className="flex flex-wrap gap-2">
                  {SWATCH_COLORS.map((hex) => (
                    <button
                      key={hex}
                      onClick={() => updateTeamField({ [row.key]: hex })}
                      className={`w-7 h-7 rounded-lg border-2 transition-transform ${
                        activeTeam[row.key].toLowerCase() === hex.toLowerCase()
                          ? 'border-amber-400 scale-110'
                          : 'border-white/25'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            ))}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="text-[11px] font-black text-slate-300 mb-1.5">Diseño de Camiseta</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {KIT_PATTERNS.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => updateTeamField({ kitPattern: p.id })}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border ${
                        activeTeam.kitPattern === p.id
                          ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                          : 'border-white/10 bg-slate-950/60 text-slate-300'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-black text-slate-300 mb-1.5">Forma del Escudo</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {CREST_STYLES.map((cs) => (
                    <button
                      key={cs.id}
                      onClick={() => updateTeamField({ crestStyle: cs.id })}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border ${
                        activeTeam.crestStyle === cs.id
                          ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                          : 'border-white/10 bg-slate-950/60 text-slate-300'
                      }`}
                    >
                      {cs.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PLAYER EDITOR */}
      {tab === 'players' && activePlayer && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 rounded-2xl border border-white/15 bg-slate-900/85 p-3 max-h-[380px] overflow-y-auto space-y-1.5">
            {activeTeam.roster.map((p, idx) => (
              <button
                key={p.id}
                onClick={() => setSelectedPlayerIdx(idx)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-left ${
                  p.id === activePlayer.id
                    ? 'border-amber-400 bg-amber-500/15 text-white'
                    : 'border-white/10 bg-slate-950/50 text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-6 text-center text-xs font-black text-amber-300">#{p.number}</span>
                  <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-slate-800 text-sky-300">
                    {p.pos}
                  </span>
                  <span className="text-xs font-bold truncate">{p.name}</span>
                </div>
                <span className="text-xs font-black text-emerald-400">{p.ovr}</span>
              </button>
            ))}
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-white/15 bg-slate-900/85 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-black text-white">
                Editando: {activePlayer.name} ({activePlayer.pos})
              </div>
              <div className="px-3 py-1 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-xs font-black text-emerald-300">
                OVR Global: {activePlayer.ovr}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold text-slate-400 block mb-1">Nombre</label>
                <input
                  type="text"
                  value={activePlayer.name}
                  maxLength={22}
                  onChange={(e) => updatePlayer({ name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/15 text-sm font-bold text-white"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-400 block mb-1">Dorsal (1–99)</label>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={activePlayer.number}
                  onChange={(e) =>
                    updatePlayer({
                      number: Math.max(1, Math.min(99, Number(e.target.value) || 1)),
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/15 text-sm font-black text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  { k: 'pac', label: 'Ritmo (PAC)' },
                  { k: 'sho', label: 'Tiro (SHO)' },
                  { k: 'pas', label: 'Pase (PAS)' },
                  { k: 'dri', label: 'Regate (DRI)' },
                  { k: 'def', label: 'Defensa (DEF)' },
                  { k: 'phy', label: 'Físico (PHY)' },
                ] as const
              ).map((attr) => (
                <div key={attr.k} className="bg-slate-950/60 border border-white/10 rounded-xl p-2.5">
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span className="text-slate-300">{attr.label}</span>
                    <span className="text-amber-300 font-black">{activePlayer.stats[attr.k]}</span>
                  </div>
                  <input
                    type="range"
                    min={45}
                    max={99}
                    value={activePlayer.stats[attr.k]}
                    onChange={(e) =>
                      updatePlayer({}, { [attr.k]: Number(e.target.value) })
                    }
                    className="w-full accent-amber-400"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: STADIUMS & WEATHER / TIME */}
      {tab === 'stadiums' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-white/15 bg-slate-900/85 p-4 space-y-3">
            <div className="text-xs font-black uppercase tracking-wider text-sky-300">
              Estadios y Ambiente (Se aplica en partidos rápidos y torneos)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {STADIUMS.map((st) => {
                const active = st.id === selectedStadiumId;
                return (
                  <button
                    key={st.id}
                    onClick={() => {
                      onChangeStadiumAndWeather(st.id, preferredWeather);
                      flashSaved(`Estadio: ${st.name}`);
                    }}
                    className={`rounded-2xl border p-4 text-left transition-all ${
                      active
                        ? 'border-amber-400 bg-amber-500/15 shadow-lg'
                        : 'border-white/10 bg-slate-950/60 hover:border-white/25'
                    }`}
                  >
                    <div
                      className="h-3 rounded-full mb-3"
                      style={{
                        background: `linear-gradient(90deg, ${st.ledPrimary}, ${st.ledSecondary}, ${st.ledAccent})`,
                      }}
                    />
                    <div className="text-sm font-black text-white">{st.name}</div>
                    <div className="text-xs text-slate-300">
                      {st.city} • {st.capacity} espectadores
                    </div>
                    <div className="text-[11px] text-sky-300 mt-1">{st.atmosphere}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-white/15 bg-slate-900/85 p-4 space-y-3">
            <div className="text-xs font-black uppercase tracking-wider text-amber-300">
              Condiciones de Clima y Hora Predeterminadas
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(
                [
                  { id: 'soleado' as const, label: 'Día Soleado', icon: Sun, desc: 'Césped brillante' },
                  { id: 'atardecer' as const, label: 'Atardecer', icon: Sunset, desc: 'Luz dorada épica' },
                  { id: 'noche' as const, label: 'Noche Focos', icon: Moon, desc: 'Ambiente Champions' },
                  { id: 'lluvia' as const, label: 'Lluvia Intensa', icon: CloudRain, desc: 'Balón rápido' },
                ]
              ).map((w) => {
                const Icon = w.icon;
                const active = preferredWeather === w.id;
                return (
                  <button
                    key={w.id}
                    onClick={() => {
                      onChangeStadiumAndWeather(selectedStadiumId, w.id);
                      flashSaved(`Clima: ${w.label}`);
                    }}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      active
                        ? 'border-sky-400 bg-sky-500/20 text-white'
                        : 'border-white/10 bg-slate-950/60 text-slate-300'
                    }`}
                  >
                    <Icon className="w-5 h-5 text-amber-300 mb-1.5" />
                    <div className="text-xs font-black">{w.label}</div>
                    <div className="text-[11px] text-slate-400">{w.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
