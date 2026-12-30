import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Crown,
  Gamepad2,
  Globe,
  LogOut,
  MessageSquare,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  Shield,
  Signal,
  Smartphone,
  Swords,
  Trophy,
  Users,
  Wifi,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import { CATALOG_GAMES, GameCatalogItem } from './GamesCatalog';
import {
  MpNetworkInfo,
  MpPublicRoomSummary,
  MpRoomMode,
  MpSnapshot,
  multiplayerClient,
} from '../services/multiplayerClient';
import { getGameMultiplayerSpec, getModeRuleSpec } from '../game/multiplayer/gameRules';
import { useOnlineStatus } from '../hooks/usePWA';

interface MultiplayerLobbyProps {
  initialSceneKey?: string;
  initialRoomCode?: string | null;
  onEnterActiveGame: (sceneKey: string) => void;
}

const MODE_LABELS: Record<MpRoomMode, { label: string; desc: string }> = {
  versus: { label: 'Duelo / Versus', desc: 'Competencia directa o por equipos' },
  coop: { label: 'Cooperativo', desc: 'Equipo aliado con objetivos compartidos' },
  score_race: { label: 'Carrera / Puntos', desc: 'Velocidad o máxima puntuación en vivo' },
};

export const MultiplayerLobby: React.FC<MultiplayerLobbyProps> = ({
  initialSceneKey,
  initialRoomCode,
  onEnterActiveGame,
}) => {
  const isOnline = useOnlineStatus();
  const [snap, setSnap] = useState<MpSnapshot>(() => multiplayerClient.getSnapshot());
  const [playerName, setPlayerName] = useState<string>(() => multiplayerClient.getPlayerName());

  const defaultGame = useMemo<GameCatalogItem>(() => {
    if (initialSceneKey) {
      const match = CATALOG_GAMES.find((g) => g.sceneKey === initialSceneKey);
      if (match) return match;
    }
    return CATALOG_GAMES[0];
  }, [initialSceneKey]);

  const [selectedGameId, setSelectedGameId] = useState<string>(defaultGame.id);
  const selectedGameSpec = useMemo(
    () => getGameMultiplayerSpec(selectedGameId),
    [selectedGameId]
  );

  const [roomName, setRoomName] = useState<string>('');
  const [roomMode, setRoomMode] = useState<MpRoomMode>(selectedGameSpec.defaultMode);
  const [maxPlayers, setMaxPlayers] = useState<number>(selectedGameSpec.defaultMaxPlayers);
  const [isPublic, setIsPublic] = useState<boolean>(true);
  const [joinCode, setJoinCode] = useState<string>(() => (initialRoomCode || '').toUpperCase());
  const [chatInput, setChatInput] = useState<string>('');
  const [networkInfo, setNetworkInfo] = useState<MpNetworkInfo | null>(null);
  const [publicRooms, setPublicRooms] = useState<MpPublicRoomSummary[]>([]);
  const [loadingRooms, setLoadingRooms] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [autoJoinedInitial, setAutoJoinedInitial] = useState<boolean>(false);

  useEffect(() => {
    if (initialSceneKey) {
      const found = CATALOG_GAMES.find((g) => g.sceneKey === initialSceneKey);
      if (found) setSelectedGameId(found.id);
    }
  }, [initialSceneKey]);

  // Keep roomMode & maxPlayers aligned with the chosen game's official rules
  useEffect(() => {
    setRoomMode((prev) =>
      selectedGameSpec.supportedModes.includes(prev) ? prev : selectedGameSpec.defaultMode
    );
    setMaxPlayers((prev) =>
      Math.max(
        selectedGameSpec.minPlayers,
        Math.min(selectedGameSpec.maxPlayers, prev || selectedGameSpec.defaultMaxPlayers)
      )
    );
  }, [selectedGameSpec]);

  useEffect(() => {
    if (initialRoomCode) {
      setJoinCode(initialRoomCode.toUpperCase());
    }
  }, [initialRoomCode]);

  useEffect(() => {
    if (
      initialRoomCode &&
      !autoJoinedInitial &&
      snap.connectionStatus === 'connected' &&
      !snap.room
    ) {
      setAutoJoinedInitial(true);
      const cleanName = playerName.trim() || multiplayerClient.getPlayerName();
      multiplayerClient.setPlayerName(cleanName);
      multiplayerClient.joinRoom(initialRoomCode.toUpperCase(), cleanName);
    }
  }, [initialRoomCode, autoJoinedInitial, snap.connectionStatus, snap.room, playerName]);

  const refreshNetworkAndRooms = useCallback(async () => {
    if (!isOnline) {
      setLoadingRooms(false);
      return;
    }
    setLoadingRooms(true);
    const [net, rooms] = await Promise.all([
      multiplayerClient.fetchNetworkInfo(),
      multiplayerClient.fetchPublicRooms(),
    ]);
    if (net) setNetworkInfo(net);
    setPublicRooms(rooms);
    setLoadingRooms(false);
  }, [isOnline]);

  useEffect(() => {
    if (isOnline) {
      multiplayerClient.connect();
    }
    const unsub = multiplayerClient.subscribe(setSnap);
    refreshNetworkAndRooms();
    const timer = window.setInterval(refreshNetworkAndRooms, 6000);
    return () => {
      unsub();
      clearInterval(timer);
    };
  }, [refreshNetworkAndRooms, isOnline]);

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2000);
  };

  const selectedGame = useMemo(
    () => CATALOG_GAMES.find((g) => g.id === selectedGameId) ?? CATALOG_GAMES[0],
    [selectedGameId]
  );

  const selectedModeRules = useMemo(
    () => getModeRuleSpec(selectedGameSpec, roomMode),
    [selectedGameSpec, roomMode]
  );

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOnline) return;
    const cleanName = playerName.trim() || multiplayerClient.getPlayerName();
    multiplayerClient.setPlayerName(cleanName);
    multiplayerClient.createRoom({
      playerName: cleanName,
      gameId: selectedGameSpec.gameId,
      sceneKey: selectedGameSpec.sceneKey,
      gameTitle: selectedGameSpec.title,
      roomName: roomName.trim() || `Sala ${selectedGame.title.split(':')[0]}`,
      mode: roomMode,
      maxPlayers,
      isPublic,
    });
  };

  const handleJoinRoom = (codeToJoin: string) => {
    if (!isOnline) return;
    const cleanCode = codeToJoin.trim().toUpperCase();
    if (!cleanCode) return;
    const cleanName = playerName.trim() || multiplayerClient.getPlayerName();
    multiplayerClient.setPlayerName(cleanName);
    multiplayerClient.joinRoom(cleanCode, cleanName);
  };

  const handleFindMatch = () => {
    if (!isOnline) return;
    const cleanName = playerName.trim() || multiplayerClient.getPlayerName();
    multiplayerClient.setPlayerName(cleanName);
    multiplayerClient.findMatch({
      gameId: selectedGameSpec.gameId,
      mode: roomMode,
      playerName: cleanName,
    });
  };

  const room = snap.room;
  const me = room?.players.find((p) => p.id === snap.clientId) ?? null;
  const isHost = Boolean(me?.isHost);

  const activeRoomSpec = useMemo(
    () => (room ? getGameMultiplayerSpec(room.gameId || room.sceneKey) : null),
    [room]
  );
  const activeRoomRules = useMemo(
    () => (room && activeRoomSpec ? getModeRuleSpec(activeRoomSpec, room.mode) : null),
    [room, activeRoomSpec]
  );

  const mobileInviteUrl = room ? multiplayerClient.buildInviteUrl(room.code) : '';
  const wifiLanUrl =
    room && networkInfo?.lanAddresses?.[0]
      ? multiplayerClient.buildInviteUrl(room.code, networkInfo.lanAddresses[0].url)
      : '';

  const connectedPlayers = room ? room.players.filter((p) => p.connected) : [];
  const hasMinPlayers = room ? connectedPlayers.length >= room.minPlayers : false;
  const unreadyPeers = room ? connectedPlayers.filter((p) => !p.isHost && !p.ready) : [];
  const canStartMatch = Boolean(room && isHost && hasMinPlayers && unreadyPeers.length === 0);

  return (
    <div className="space-y-5">
      {/* Top Connectivity Banner: WiFi Local & Datos Móviles */}
      <div className="rounded-2xl bg-gradient-to-r from-cyan-950/60 via-slate-900 to-indigo-950/60 border border-cyan-500/35 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
            <Wifi className="w-4 h-4" />
            <span>Multijugador Autoritativo · WiFi y Datos Móviles</span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-slate-50">
            Salas Online con Reglas Propias para los {CATALOG_GAMES.length} Juegos
          </h2>
          <p className="text-xs text-slate-300 max-w-2xl">
            Crea salas privadas o públicas, busca rivales en matchmaking real o comparte tu código de invitación. Cada juego aplica su propio modo, límite de jugadores y marcador oficial.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0 tabular-nums">
          <div
            className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 ${
              snap.connectionStatus === 'connected'
                ? 'bg-emerald-950/70 border-emerald-400/50 text-emerald-300'
                : snap.connectionStatus === 'connecting'
                ? 'bg-amber-950/70 border-amber-400/50 text-amber-300'
                : 'bg-rose-950/70 border-rose-400/50 text-rose-300'
            }`}
          >
            <Signal className="w-4 h-4" />
            <span>
              {!isOnline
                ? 'Sin conexión a Internet'
                : snap.connectionStatus === 'connected'
                ? `Conectado (${snap.pingMs} ms)`
                : snap.connectionStatus === 'connecting'
                ? 'Conectando...'
                : 'Reconectando...'}
            </span>
          </div>

          <div className="px-3 py-1.5 rounded-xl bg-slate-950/90 border border-slate-800 flex items-center gap-2">
            <Users className="w-4 h-4 text-cyan-400 shrink-0" />
            <input
              type="text"
              value={playerName}
              maxLength={20}
              onChange={(e) => {
                setPlayerName(e.target.value);
                multiplayerClient.setPlayerName(e.target.value);
              }}
              placeholder="Tu Apodo"
              aria-label="Nombre del jugador"
              className="w-32 bg-transparent text-xs font-bold text-slate-100 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {!isOnline && (
        <div className="rounded-xl bg-amber-950/75 border border-amber-400/55 px-4 py-3 flex items-start gap-3 text-xs text-amber-100 shadow-lg">
          <WifiOff className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-extrabold text-amber-200">
              Multijugador online no disponible sin conexión
            </div>
            <p className="text-amber-100/85 leading-relaxed">
              Las salas WiFi/online y el emparejamiento requieren conexión activa con el servidor. Mientras tanto, puedes regresar al <strong>Catálogo</strong> y seguir jugando sin conexión a los juegos locales ya cargados.
            </p>
          </div>
        </div>
      )}

      {snap.lastError && (
        <div className="rounded-xl bg-rose-950/70 border border-rose-500/60 px-4 py-3 flex items-center justify-between gap-3 text-xs text-rose-200">
          <span className="font-semibold">{snap.lastError}</span>
          <button
            type="button"
            onClick={() => multiplayerClient.clearError()}
            className="px-2.5 py-1 rounded-lg bg-rose-900/70 hover:bg-rose-800 text-rose-100 font-bold cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      )}

      {snap.matchmakingActive && !room && (
        <div className="rounded-xl bg-cyan-950/70 border border-cyan-400/60 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-cyan-100">
          <div className="flex items-center gap-2.5">
            <Search className="w-4 h-4 text-cyan-300 animate-pulse" />
            <span>
              Buscando oponentes reales en línea para <strong>{selectedGameSpec.title}</strong> ({MODE_LABELS[roomMode].label})...
            </span>
          </div>
          <button
            type="button"
            onClick={() => multiplayerClient.cancelMatchmaking()}
            className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/50 text-rose-200 font-bold flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Cancelar Búsqueda</span>
          </button>
        </div>
      )}

      {room ? (
        /* ==================== ACTIVE ROOM VIEW ==================== */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left 2 Columns: Room Info, Rules, Invite, Switcher, Players */}
          <div className="lg:col-span-2 space-y-4">
            <div className="rounded-2xl bg-slate-900/95 border border-cyan-500/40 p-4 sm:p-5 space-y-4 shadow-xl">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black uppercase tracking-widest px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/50 text-cyan-300 tabular-nums">
                      SALA: {room.code}
                    </span>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-200">
                      {activeRoomRules?.label ?? MODE_LABELS[room.mode].label}
                    </span>
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${
                        room.status === 'playing'
                          ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                          : room.status === 'finished'
                          ? 'bg-purple-500/20 border-purple-400/50 text-purple-200'
                          : 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                      }`}
                    >
                      {room.status === 'playing'
                        ? 'En Curso'
                        : room.status === 'finished'
                        ? 'Finalizada'
                        : 'En Espera'}
                    </span>
                  </div>
                  <h3 className="text-lg font-black text-slate-50 mt-2">{room.name}</h3>
                  <p className="text-xs text-slate-400">
                    Juego: <strong className="text-amber-300">{room.gameTitle}</strong> · Mínimo{' '}
                    {room.minPlayers} jugadores (Máx. {room.maxPlayers})
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => multiplayerClient.leaveRoom()}
                  className="px-3 py-2 rounded-xl bg-rose-950/70 hover:bg-rose-900/80 border border-rose-500/45 text-rose-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Salir de Sala</span>
                </button>
              </div>

              {/* Game-Specific Rules Summary Card */}
              {activeRoomRules && (
                <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px]">
                  <div>
                    <div className="font-bold text-cyan-300 uppercase tracking-wider text-[10px]">
                      Objetivo
                    </div>
                    <div className="text-slate-200 mt-0.5 leading-snug">
                      {activeRoomRules.objective}
                    </div>
                  </div>
                  <div>
                    <div className="font-bold text-amber-300 uppercase tracking-wider text-[10px]">
                      Roles & Puntuación
                    </div>
                    <div className="text-slate-300 mt-0.5 leading-snug">
                      {activeRoomRules.scoringSummary}
                    </div>
                  </div>
                  <div>
                    <div className="font-bold text-emerald-300 uppercase tracking-wider text-[10px]">
                      Duración & Sincro
                    </div>
                    <div className="text-slate-300 mt-0.5 leading-snug flex items-center gap-1">
                      <Clock className="w-3 h-3 shrink-0 text-slate-400" />
                      <span>
                        {activeRoomRules.durationSec
                          ? `${Math.round(activeRoomRules.durationSec / 60)} min límite`
                          : 'Hasta completar objetivo'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Match Results Summary if room finished */}
              {room.status === 'finished' && room.results && (
                <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-400/50 space-y-2">
                  <div className="flex items-center justify-between text-xs font-black text-amber-200">
                    <span className="flex items-center gap-1.5">
                      <Trophy className="w-4 h-4 text-amber-400" />
                      <span>
                        {room.results.winCondition === 'coop_objective'
                          ? room.results.coopSuccess
                            ? '¡Misión Cooperativa Completada!'
                            : 'Misión Cooperativa Finalizada'
                          : `Ganador: ${room.results.winnerName ?? 'Empate'}`}
                      </span>
                    </span>
                    <span className="text-[11px] font-normal text-amber-300">
                      {room.results.reason}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2 text-[11px]">
                    {room.results.standings.map((s) => (
                      <span
                        key={s.playerId}
                        className="px-2 py-1 rounded-lg bg-slate-950/90 border border-slate-800 text-slate-200"
                      >
                        #{s.rank} {s.name}:{' '}
                        <strong className="text-amber-300">
                          {room.results?.winCondition === 'most_goals'
                            ? `${s.goals}G`
                            : `${s.score.toLocaleString()} pts`}
                        </strong>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Invite & WiFi / Mobile Data Links */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-800">
                <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
                      <Smartphone className="w-3.5 h-3.5 shrink-0" />
                      <span>Datos Móviles / Internet</span>
                    </div>
                    <div className="text-[11px] text-slate-400 truncate font-mono mt-0.5">
                      {mobileInviteUrl}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy('mobile', mobileInviteUrl)}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    {copiedKey === 'mobile' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'mobile' ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-cyan-300">
                      <Wifi className="w-3.5 h-3.5 shrink-0" />
                      <span>{wifiLanUrl ? 'Red WiFi Local (LAN)' : 'Código Rápido de Sala'}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 truncate font-mono mt-0.5">
                      {wifiLanUrl || `Código: ${room.code}`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy('wifi', wifiLanUrl || room.code)}
                    className="px-2.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/50 text-cyan-200 text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    {copiedKey === 'wifi' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'wifi' ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>
              </div>

              {/* Host Game Switcher & Supported Mode Picker */}
              {isHost && activeRoomSpec && (
                <div className="pt-2 border-t border-slate-800 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                      <Gamepad2 className="w-4 h-4 text-amber-400" />
                      <span>Cambiar Juego ({CATALOG_GAMES.length} disponibles):</span>
                    </span>
                    <div className="flex items-center gap-1">
                      {activeRoomSpec.supportedModes.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => multiplayerClient.setRoomMode(m)}
                          className={`px-2 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                            room.mode === m
                              ? 'bg-cyan-500 text-slate-950'
                              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          {m === 'versus' ? 'Versus' : m === 'coop' ? 'Co-op' : 'Carrera'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-1.5 max-h-36 overflow-y-auto pr-1">
                    {CATALOG_GAMES.map((g) => {
                      const active = g.id === room.gameId || g.sceneKey === room.sceneKey;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => multiplayerClient.switchRoomGame(g.id, g.sceneKey, g.title)}
                          className={`px-2 py-1.5 rounded-lg border text-left text-[11px] font-bold truncate transition cursor-pointer ${
                            active
                              ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                              : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:border-cyan-500/40'
                          }`}
                        >
                          {g.title.split(':')[0]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Players List */}
              <div className="pt-2 border-t border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-200">
                    Jugadores en Sala ({connectedPlayers.length}/{room.maxPlayers} conectados)
                  </span>
                  {room.mode === 'versus' && me && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-400">Tu equipo:</span>
                      {(['A', 'B'] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => multiplayerClient.switchTeam(t)}
                          className={`px-2 py-0.5 rounded text-[11px] font-black transition cursor-pointer ${
                            me.team === t
                              ? t === 'A'
                                ? 'bg-sky-500 text-slate-950'
                                : 'bg-rose-500 text-white'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          Equipo {t}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 tabular-nums">
                  {room.players.map((p) => {
                    const isMe = p.id === snap.clientId;
                    return (
                      <div
                        key={p.id}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                          isMe
                            ? 'bg-cyan-950/40 border-cyan-400/60'
                            : 'bg-slate-950/90 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black text-slate-950 shrink-0 ${
                              !p.connected ? 'opacity-40' : ''
                            }`}
                            style={{ backgroundColor: p.color }}
                          >
                            {p.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-100 truncate">
                              <span>{p.name}</span>
                              {p.isHost && <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                              {isMe && <span className="text-[10px] text-cyan-300">(Tú)</span>}
                              {!p.connected && <WifiOff className="w-3 h-3 text-rose-400 shrink-0" />}
                            </div>
                            <div className="text-[11px] text-slate-400 flex items-center gap-2">
                              {activeRoomRules?.roles[p.isHost ? 0 : 1] ? (
                                <span className="text-sky-300 font-semibold truncate">
                                  {activeRoomRules.roles[p.isHost ? 0 : 1]}
                                </span>
                              ) : room.mode === 'versus' ? (
                                <span className={p.team === 'A' ? 'text-sky-300 font-semibold' : 'text-rose-300 font-semibold'}>
                                  Equipo {p.team}
                                </span>
                              ) : null}
                              <span>{p.pingMs} ms</span>
                              {p.score > 0 && <span className="text-amber-300 font-bold">{p.score} pts</span>}
                            </div>
                          </div>
                        </div>

                        <span
                          className={`px-2 py-1 rounded-lg text-[10.5px] font-bold shrink-0 ${
                            !p.connected
                              ? 'bg-rose-950/60 text-rose-300 border border-rose-500/40'
                              : p.ready
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                              : 'bg-slate-800 text-slate-400 border border-slate-700'
                          }`}
                        >
                          {!p.connected
                            ? 'Reconectando'
                            : p.isHost
                            ? 'Anfitrión'
                            : p.ready
                            ? 'Listo'
                            : 'Esperando'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Start / Ready Footer Controls */}
              <div className="pt-3 border-t border-slate-800 space-y-2">
                {!canStartMatch && isHost && room.status !== 'playing' && (
                  <div className="text-[11px] text-amber-300 font-semibold">
                    {!hasMinPlayers
                      ? `Esperando al menos ${room.minPlayers} jugadores conectados para iniciar (comparte el código ${room.code}).`
                      : `Esperando que ${unreadyPeers.map((u) => u.name).join(', ')} presione "Marcar Listo".`}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  {!isHost && me && (
                    <button
                      type="button"
                      onClick={() => multiplayerClient.toggleReady(!me.ready)}
                      className={`px-4 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 transition cursor-pointer ${
                        me.ready
                          ? 'bg-emerald-500/25 border border-emerald-400 text-emerald-200'
                          : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                      }`}
                    >
                      <Check className="w-4 h-4" />
                      <span>{me.ready ? 'Listo (Click para cancelar)' : 'Marcar Listo'}</span>
                    </button>
                  )}

                  {room.status === 'playing' && (
                    <button
                      type="button"
                      onClick={() => onEnterActiveGame(room.playSceneKey || room.sceneKey)}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-400 hover:to-green-400 text-slate-950 text-xs font-black flex items-center gap-2 shadow-lg cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>Volver al Juego en Curso</span>
                    </button>
                  )}

                  {isHost && (
                    <div className="flex flex-wrap items-center gap-2 ml-auto">
                      {room.status !== 'lobby' && (
                        <button
                          type="button"
                          onClick={() => multiplayerClient.resetToLobby()}
                          className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                        >
                          Volver al Lobby
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={!canStartMatch && room.status !== 'playing'}
                        onClick={() => multiplayerClient.startMatch()}
                        className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-lg transition ${
                          canStartMatch || room.status === 'playing'
                            ? 'bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-slate-950 cursor-pointer'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <Play className="w-4 h-4 fill-current" />
                        <span>
                          {room.status === 'playing'
                            ? 'Reiniciar Partida'
                            : room.status === 'finished'
                            ? 'Revancha para Todos'
                            : 'Iniciar Partida para Todos'}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Live Room Chat & Quick Phrases */}
          <div className="rounded-2xl bg-slate-900/95 border border-slate-800 p-4 flex flex-col h-[520px] shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2 text-xs font-black text-slate-100 uppercase tracking-wider">
                <MessageSquare className="w-4 h-4 text-cyan-400" />
                <span>Chat de Sala en Vivo</span>
              </div>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {room.chat.length} msgs
              </span>
            </div>

            <div className="flex-1 overflow-y-auto py-3 space-y-2 pr-1 text-xs">
              {room.chat.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-xl px-3 py-2 ${
                    msg.isSystem
                      ? 'bg-slate-950/90 border border-slate-800 text-slate-400 italic'
                      : 'bg-slate-800/70 text-slate-200'
                  }`}
                >
                  {!msg.isSystem && (
                    <span className="font-black mr-1.5" style={{ color: msg.senderColor }}>
                      {msg.senderName}:
                    </span>
                  )}
                  <span>{msg.text}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5 pb-2">
              {['¡Listo!', '¡Vamos!', 'Cambia de juego', 'Buena partida'].map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  onClick={() => multiplayerClient.sendChat(phrase)}
                  className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10.5px] font-semibold text-slate-300 transition cursor-pointer"
                >
                  {phrase}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!chatInput.trim()) return;
                multiplayerClient.sendChat(chatInput);
                setChatInput('');
              }}
              className="flex items-center gap-2 pt-2 border-t border-slate-800"
            >
              <input
                type="text"
                value={chatInput}
                maxLength={240}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Escribe un mensaje..."
                className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                className="p-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition shrink-0 cursor-pointer"
                aria-label="Enviar mensaje"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      ) : (
        /* ==================== CREATE / MATCHMAKING / JOIN HUB ==================== */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left 7 Cols: Create Room for Any of the 14 Games */}
          <form
            onSubmit={handleCreateRoom}
            className="lg:col-span-7 rounded-2xl bg-slate-900/95 border border-slate-800 p-4 sm:p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Plus className="w-5 h-5 text-cyan-400" />
                <h3 className="text-base font-black text-slate-50">
                  Crear Sala o Buscar Partida
                </h3>
              </div>
              <span className="text-[11px] font-semibold text-slate-400">
                {CATALOG_GAMES.length} títulos habilitados
              </span>
            </div>

            {/* Game Selector Grid (All 14 games) */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 block">
                1. Elige el Juego
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-1">
                {CATALOG_GAMES.map((g) => {
                  const selected = g.id === selectedGame.id;
                  const gSpec = getGameMultiplayerSpec(g.id);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setSelectedGameId(g.id)}
                      className={`p-2.5 rounded-xl border text-left transition flex items-center gap-2 cursor-pointer ${
                        selected
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100 shadow'
                          : 'bg-slate-950/90 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="shrink-0 scale-75 origin-left">{g.icon}</div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">
                          {g.title.split(':')[0]}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {gSpec.minPlayers === gSpec.maxPlayers
                            ? `${gSpec.maxPlayers} Jug.`
                            : `${gSpec.minPlayers}-${gSpec.maxPlayers} Jug.`} · {gSpec.modeRules[gSpec.defaultMode]?.label}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mode Selection constrained to what the game supports */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 block">
                2. Modo Oficial para {selectedGame.title.split(':')[0]}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {selectedGameSpec.supportedModes.map((m) => {
                  const rule = getModeRuleSpec(selectedGameSpec, m);
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setRoomMode(m)}
                      className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                        roomMode === m
                          ? 'bg-amber-500/15 border-amber-400 text-amber-100'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-xs font-bold flex items-center gap-1.5">
                        {m === 'versus' ? (
                          <Swords className="w-3.5 h-3.5 text-rose-400" />
                        ) : m === 'coop' ? (
                          <Shield className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Zap className="w-3.5 h-3.5 text-amber-400" />
                        )}
                        <span>{rule.label}</span>
                      </div>
                      <div className="text-[10.5px] text-slate-400 mt-0.5 leading-snug">
                        {rule.shortDesc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mode Rule Breakdown Box */}
            <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 text-[11px] text-slate-300 space-y-1">
              <div>
                <strong className="text-cyan-300">Objetivo:</strong> {selectedModeRules.objective}
              </div>
              <div>
                <strong className="text-amber-300">Puntuación:</strong> {selectedModeRules.scoringSummary}
              </div>
              <div>
                <strong className="text-emerald-300">Sincronización:</strong> {selectedModeRules.syncStrategy}
              </div>
            </div>

            {/* Room Name & Max Players */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300 block">
                  Nombre de la Sala (opcional)
                </label>
                <input
                  type="text"
                  value={roomName}
                  maxLength={36}
                  onChange={(e) => setRoomName(e.target.value)}
                  placeholder={`Sala ${selectedGame.title.split(':')[0]}`}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300 block">
                  Jugadores ({selectedGameSpec.minPlayers}–{selectedGameSpec.maxPlayers})
                </label>
                <div className="flex items-center gap-1.5">
                  {[2, 4, 6]
                    .filter((n) => n >= selectedGameSpec.minPlayers && n <= selectedGameSpec.maxPlayers)
                    .map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setMaxPlayers(n)}
                        className={`flex-1 py-2 rounded-xl border text-xs font-black transition tabular-nums cursor-pointer ${
                          maxPlayers === n
                            ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                            : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        {n}P
                      </button>
                    ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-950 text-cyan-500"
                />
                <span>Sala Pública (visible en buscador)</span>
              </label>

              <div className="flex flex-wrap items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={handleFindMatch}
                  className="px-4 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 text-xs font-black flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Matchmaking</span>
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-slate-950 text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-lg transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Crear Sala</span>
                </button>
              </div>
            </div>
          </form>

          {/* Right 5 Cols: Join by Code + Active Public Rooms + Network Diagnostics */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl bg-slate-900/95 border border-slate-800 p-4 sm:p-5 space-y-3 shadow-xl">
              <h3 className="text-base font-black text-slate-50 flex items-center gap-2">
                <Globe className="w-4 h-4 text-emerald-400" />
                <span>Unirse con Código de Sala</span>
              </h3>
              <p className="text-xs text-slate-400">
                Ingresa el código de 6 caracteres compartido por el anfitrión desde su WiFi o Datos Móviles.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleJoinRoom(joinCode);
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={joinCode}
                  maxLength={10}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="EJ: NV48K2"
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-black tracking-widest uppercase text-cyan-300 placeholder:text-slate-600 focus:outline-none focus:border-cyan-400"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black uppercase tracking-wider transition shrink-0 cursor-pointer"
                >
                  Unirse
                </button>
              </form>
            </div>

            {/* Active Public Rooms */}
            <div className="rounded-2xl bg-slate-900/95 border border-slate-800 p-4 sm:p-5 space-y-3 shadow-xl">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-black text-slate-50">
                  Salas Públicas Activas ({publicRooms.length})
                </h3>
                <button
                  type="button"
                  onClick={refreshNetworkAndRooms}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingRooms ? 'animate-spin' : ''}`} />
                  <span>Actualizar</span>
                </button>
              </div>

              {publicRooms.length === 0 ? (
                <div className="py-6 text-center rounded-xl bg-slate-950/70 border border-slate-800/80 text-xs text-slate-400">
                  No hay salas públicas abiertas ahora mismo. Crea una sala o usa Matchmaking.
                </div>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1 tabular-nums">
                  {publicRooms.map((r) => (
                    <div
                      key={r.code}
                      className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-black text-cyan-300 font-mono">
                            {r.code}
                          </span>
                          <span className="text-xs font-bold text-slate-100 truncate">
                            {r.name}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">
                          {r.gameTitle.split(':')[0]} · {r.hostName} · {r.playerCount}/{r.maxPlayers} jug.
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={r.playerCount >= r.maxPlayers || r.status === 'playing'}
                        onClick={() => handleJoinRoom(r.code)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-black shrink-0 transition ${
                          r.playerCount >= r.maxPlayers || r.status === 'playing'
                            ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 cursor-pointer'
                        }`}
                      >
                        {r.playerCount >= r.maxPlayers
                          ? 'Llena'
                          : r.status === 'playing'
                          ? 'En curso'
                          : 'Unirse'}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Network Connection Hints (WiFi LAN & Mobile Data) */}
              <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 space-y-1">
                <div className="flex items-center gap-1.5 text-slate-300 font-semibold">
                  <Wifi className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Conexión WiFi Local / Datos Móviles:</span>
                </div>
                {networkInfo?.lanAddresses && networkInfo.lanAddresses.length > 0 && (
                  <div className="font-mono text-[10.5px] text-cyan-300/90">
                    IP WiFi LAN: {networkInfo.lanAddresses[0].url}
                  </div>
                )}
                <p>
                  Desde Datos Móviles o Internet comparte el enlace web de la sala; en la misma red WiFi también funciona por IP local o código.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
