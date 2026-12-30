import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Crown,
  Flame,
  MessageSquare,
  RotateCcw,
  Send,
  Signal,
  Trophy,
  Users,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';
import {
  MpActionRelay,
  MpMatchResults,
  MpSnapshot,
  multiplayerClient,
} from '../services/multiplayerClient';
import { getGameMultiplayerSpec, getModeRuleSpec } from '../game/multiplayer/gameRules';
import { SoundSystem } from '../game/systems/SoundSystem';
import { useResponsiveDevice } from '../hooks/useResponsiveDevice';
import { ExpandableSheet } from './ui/ResponsiveGameUI';

interface MultiplayerInGameHudProps {
  activeSceneKey: string;
  onOpenMultiplayerLobby: () => void;
}

const HIGH_FREQ_SILENT_KINDS = new Set([
  'voxel_pos',
  'voxel_block',
  'futbol_state',
  'futbol_input',
  'sd_state',
  'sd_input',
  'nd_pos',
  'rf_pos',
  'np_pos',
  'xg_pos',
  'ark_paddle',
  'pac_pos',
  'st_pos',
  'gr_pos',
]);

function formatDurationMs(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms)) return '--';
  const totalSec = ms / 1000;
  if (totalSec < 60) return `${totalSec.toFixed(1)}s`;
  const m = Math.floor(totalSec / 60);
  const s = (totalSec % 60).toFixed(1).padStart(4, '0');
  return `${m}:${s}`;
}

export const MultiplayerInGameHud: React.FC<MultiplayerInGameHudProps> = ({
  activeSceneKey,
  onOpenMultiplayerLobby,
}) => {
  const { isCompactLayout } = useResponsiveDevice();
  const [snap, setSnap] = useState<MpSnapshot>(() => multiplayerClient.getSnapshot());
  const [expanded, setExpanded] = useState<boolean>(false);
  const [chatText, setChatText] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [liveFeedBanner, setLiveFeedBanner] = useState<string | null>(null);
  const [matchResults, setMatchResults] = useState<MpMatchResults | null>(null);
  const [remainingSec, setRemainingSec] = useState<number | null>(null);

  useEffect(() => {
    return multiplayerClient.subscribe(setSnap);
  }, []);

  useEffect(() => {
    const unsubResults = multiplayerClient.onMatchResults((res) => {
      setMatchResults(res);
      SoundSystem.getInstance().playTrialComplete();
    });
    const unsubStart = multiplayerClient.onMatchStart(() => {
      setMatchResults(null);
    });
    return () => {
      unsubResults();
      unsubStart();
    };
  }, []);

  // Countdown clock when room has endsAt
  useEffect(() => {
    if (!snap.room || snap.room.status !== 'playing' || !snap.room.endsAt) {
      setRemainingSec(null);
      return;
    }
    const updateClock = () => {
      const endsAt = snap.room?.endsAt;
      if (!endsAt) {
        setRemainingSec(null);
        return;
      }
      setRemainingSec(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)));
    };
    updateClock();
    const timer = window.setInterval(updateClock, 500);
    return () => clearInterval(timer);
  }, [snap.room?.code, snap.room?.status, snap.room?.endsAt]);

  // Listen to meaningful incoming real-time actions/emotes from peers (ignore high-freq pos telemetry)
  useEffect(() => {
    let hideTimer: number | null = null;
    const unsub = multiplayerClient.onActionRelay((relay: MpActionRelay) => {
      if (HIGH_FREQ_SILENT_KINDS.has(relay.kind)) return;
      const msg = relay.label || `${relay.playerName}: ${relay.kind}`;
      setLiveFeedBanner(msg);
      if (relay.kind === 'boost' || relay.kind === 'futbol_score') {
        SoundSystem.getInstance().playTrialComplete();
      } else if (relay.kind === 'pressure' || relay.kind === 'bs_attack' || relay.kind === 'ark_attack' || relay.kind === 'cd_surge') {
        SoundSystem.getInstance().playGalagaBossAlarm();
      }
      if (hideTimer !== null) clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => {
        setLiveFeedBanner(null);
      }, 3200);
    });
    return () => {
      unsub();
      if (hideTimer !== null) clearTimeout(hideTimer);
    };
  }, []);

  const room = snap.room;

  const sortedPlayers = useMemo(() => {
    if (!room) return [];
    return [...room.players].sort((a, b) => {
      if (room.winCondition === 'most_goals') {
        if (b.goals !== a.goals) return b.goals - a.goals;
      }
      if (room.winCondition === 'fastest_finish') {
        const aFin = a.finishTimeMs !== null ? 1 : 0;
        const bFin = b.finishTimeMs !== null ? 1 : 0;
        if (bFin !== aFin) return bFin - aFin;
        if (a.finishTimeMs !== null && b.finishTimeMs !== null && a.finishTimeMs !== b.finishTimeMs) {
          return a.finishTimeMs - b.finishTimeMs;
        }
        if (b.progressPct !== a.progressPct) return b.progressPct - a.progressPct;
      }
      return b.score - a.score;
    });
  }, [room]);

  if (!room) return null;

  const spec = getGameMultiplayerSpec(room.gameId || activeSceneKey);
  const ruleSpec = getModeRuleSpec(spec, room.mode);
  const me = room.players.find((p) => p.id === snap.clientId) ?? null;
  const isHost = Boolean(me?.isHost);
  const activeResults = room.status === 'finished' ? matchResults ?? room.results ?? null : null;
  const connectedCount = room.players.filter((p) => p.connected).length;
  const disconnectedCount = room.players.length - connectedCount;

  return (
    <>
      {/* Official Authoritative Match Results Overlay */}
      {activeResults && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-cyan-400/50 p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <span>Resultado Oficial · {activeResults.gameTitle}</span>
                </div>
                <h3 className="text-xl font-black text-slate-50 mt-1">
                  {activeResults.winCondition === 'coop_objective'
                    ? activeResults.coopSuccess
                      ? '¡Misión Cooperativa Completada!'
                      : 'Misión Cooperativa Finalizada'
                    : activeResults.winnerName === 'Empate'
                    ? 'Empate Oficial'
                    : `🏆 Victoria: ${activeResults.winnerName ?? 'Finalizado'}`}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {ruleSpec.label} · {activeResults.reason} ({formatDurationMs(activeResults.durationMs)})
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 font-mono text-xs font-black text-cyan-300">
                {room.code}
              </span>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto tabular-nums">
              {activeResults.standings.map((s) => (
                <div
                  key={s.playerId}
                  className={`px-3 py-2.5 rounded-xl border flex items-center justify-between gap-3 ${
                    s.playerId === snap.clientId
                      ? 'bg-cyan-950/60 border-cyan-400/50'
                      : s.rank === 1
                      ? 'bg-amber-500/10 border-amber-400/40'
                      : 'bg-slate-950/80 border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-sm font-black text-amber-300 w-6">#{s.rank}</span>
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: s.color }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-black text-slate-100 truncate">{s.name}</div>
                      <div className="text-[10.5px] text-slate-400 truncate">{s.statusLabel}</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    {activeResults.winCondition === 'most_goals' ? (
                      <div className="text-sm font-black text-emerald-300">{s.goals} Goles</div>
                    ) : activeResults.winCondition === 'fastest_finish' ? (
                      <div className="text-sm font-black text-sky-300">
                        {s.finishTimeMs !== null ? formatDurationMs(s.finishTimeMs) : `${s.progressPct}%`}
                      </div>
                    ) : (
                      <div className="text-sm font-black text-amber-300">{s.score.toLocaleString()} pts</div>
                    )}
                    <div className="text-[10px] text-slate-400">
                      {s.score.toLocaleString()} pts{s.kills > 0 ? ` · ${s.kills} KO` : ''}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={onOpenMultiplayerLobby}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
              >
                Ir a Sala
              </button>
              {isHost && (
                <>
                  <button
                    type="button"
                    onClick={() => multiplayerClient.resetToLobby()}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                  >
                    Cambiar Modo / Juego
                  </button>
                  <button
                    type="button"
                    onClick={() => multiplayerClient.startMatch()}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Revancha Online</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Floating Live HUD Pill + Expandable Match Panel (Top-right non-blocking on mobile, bottom-right on desktop) */}
      <div
        className={`pointer-events-none fixed z-40 flex flex-col items-end gap-2 ${
          isCompactLayout
            ? 'top-[max(3.25rem,calc(env(safe-area-inset-top)+2.85rem))] right-2 max-w-[calc(100vw-1rem)]'
            : 'bottom-3 right-3 max-w-[350px] w-full sm:w-auto'
        }`}
      >
        {liveFeedBanner && (
          <div className="pointer-events-auto px-3 py-1.5 rounded-xl bg-slate-950/95 border border-cyan-400/60 text-xs font-bold text-cyan-200 shadow-xl max-w-[90vw] truncate">
            {liveFeedBanner}
          </div>
        )}

        {expanded && !isCompactLayout && (
          <div className="pointer-events-auto w-full sm:w-84 rounded-2xl bg-slate-950/95 border border-cyan-500/45 p-3 shadow-2xl backdrop-blur-md space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-black text-cyan-300 font-mono">{room.code}</span>
                  <span className="text-[10.5px] font-bold text-amber-300 truncate">· {ruleSpec.label}</span>
                </div>
                <div className="text-[10px] text-slate-400 truncate mt-0.5">{ruleSpec.objective}</div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard
                      ?.writeText(multiplayerClient.buildInviteUrl(room.code))
                      .catch(() => {});
                    setCopiedCode(true);
                    window.setTimeout(() => setCopiedCode(false), 1800);
                  }}
                  className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10.5px] font-bold text-cyan-200 flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>{copiedCode ? 'Listo' : 'Invitar'}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenMultiplayerLobby}
                  className="px-2 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/40 text-[10.5px] font-bold text-cyan-200 cursor-pointer"
                >
                  Sala
                </button>
              </div>
            </div>

            {disconnectedCount > 0 && (
              <div className="px-2.5 py-1.5 rounded-lg bg-amber-950/70 border border-amber-500/40 text-[10.5px] text-amber-200 flex items-center gap-1.5">
                <WifiOff className="w-3.5 h-3.5 shrink-0" />
                <span>{disconnectedCount} jugador(es) reconectando...</span>
              </div>
            )}

            {/* Live Leaderboard */}
            <div className="space-y-1 max-h-40 overflow-y-auto tabular-nums">
              {sortedPlayers.map((p, idx) => (
                <div
                  key={p.id}
                  className={`px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 ${
                    p.id === snap.clientId
                      ? 'bg-cyan-950/60 border border-cyan-400/40'
                      : 'bg-slate-900/80'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-black text-slate-400 w-4">#{idx + 1}</span>
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${!p.connected ? 'opacity-40' : ''}`}
                      style={{ backgroundColor: p.color }}
                    />
                    <span className="font-bold text-slate-100 truncate flex items-center gap-1">
                      {p.name}
                      {p.isHost && <Crown className="w-3 h-3 text-amber-400 shrink-0" />}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] text-slate-400 truncate max-w-[70px]">
                      {p.connected ? p.statusLabel : 'Offline'}
                    </span>
                    <span className="font-black text-amber-300">
                      {room.winCondition === 'most_goals'
                        ? `${p.goals}G`
                        : room.winCondition === 'fastest_finish' && p.finishTimeMs !== null
                        ? formatDurationMs(p.finishTimeMs)
                        : room.winCondition === 'fastest_finish'
                        ? `${p.progressPct}%`
                        : p.score.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Chat / Emotes */}
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  multiplayerClient.sendAction(
                    'boost',
                    { value: 1 },
                    `${multiplayerClient.getPlayerName()} envió ⚡ ¡Impulso!`
                  )
                }
                className="py-1.5 px-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-[10.5px] font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Zap className="w-3 h-3" />
                <span>¡Ánimo!</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  multiplayerClient.sendAction(
                    'pressure',
                    { value: 1 },
                    `${multiplayerClient.getPlayerName()} lanzó 🔥 ¡A por todas!`
                  )
                }
                className="py-1.5 px-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 border border-rose-400/40 text-rose-200 text-[10.5px] font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Flame className="w-3 h-3" />
                <span>Reto</span>
              </button>
              <button
                type="button"
                onClick={() => multiplayerClient.sendChat('¡Buena jugada!')}
                className="py-1.5 px-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 text-[10.5px] font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <MessageSquare className="w-3 h-3" />
                <span>¡Bien!</span>
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!chatText.trim()) return;
                multiplayerClient.sendChat(chatText);
                setChatText('');
              }}
              className="flex items-center gap-1.5"
            >
              <input
                type="text"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Chat rápido..."
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                className="p-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 cursor-pointer"
                aria-label="Enviar"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}

        {/* Compact Status Pill */}
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className={`pointer-events-auto rounded-xl bg-slate-950/92 hover:bg-slate-900 border border-cyan-400/60 font-bold text-slate-100 shadow-xl flex items-center backdrop-blur-md tabular-nums cursor-pointer active:scale-95 transition-transform ${
            isCompactLayout
              ? 'min-h-[36px] px-2.5 py-1 text-[11px] gap-1.5'
              : 'px-3 py-2 text-xs gap-2'
          }`}
        >
          {snap.connectionStatus === 'connected' ? (
            <Wifi className="w-3.5 h-3.5 text-cyan-400" />
          ) : (
            <WifiOff className="w-3.5 h-3.5 text-rose-400" />
          )}
          <span className="text-cyan-300 font-mono font-black">{room.code}</span>
          {!isCompactLayout && <span className="text-slate-400">·</span>}
          <span className="flex items-center gap-1">
            <Users className="w-3 h-3 text-slate-400" />
            {connectedCount}/{room.players.length}
          </span>
          {remainingSec !== null && (
            <span className="text-amber-300 flex items-center gap-0.5">
              <Clock className="w-3 h-3" />
              {Math.floor(remainingSec / 60)}:{String(remainingSec % 60).padStart(2, '0')}
            </span>
          )}
          {!isCompactLayout && (
            <span className="text-emerald-300 flex items-center gap-0.5">
              <Signal className="w-3 h-3" />
              {snap.pingMs}ms
            </span>
          )}
          {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Mobile Multiplayer Sheet (Clean, non-blocking, touch-friendly) */}
      <ExpandableSheet
        open={expanded && isCompactLayout}
        onClose={() => setExpanded(false)}
        title={`Sala ${room.code} · ${ruleSpec.label}`}
        subtitle={`${ruleSpec.objective} · ${snap.pingMs}ms`}
      >
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard
                  ?.writeText(multiplayerClient.buildInviteUrl(room.code))
                  .catch(() => {});
                setCopiedCode(true);
                window.setTimeout(() => setCopiedCode(false), 1800);
              }}
              className="flex-1 min-h-[42px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-cyan-200 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copiedCode ? 'Enlace copiado' : 'Copiar Invitación'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setExpanded(false);
                onOpenMultiplayerLobby();
              }}
              className="min-h-[42px] px-4 rounded-xl bg-cyan-500/20 border border-cyan-400/50 text-xs font-bold text-cyan-200 cursor-pointer"
            >
              Ir a Sala
            </button>
          </div>

          <div className="space-y-1.5 tabular-nums">
            {sortedPlayers.map((p, idx) => (
              <div
                key={p.id}
                className={`px-3 py-2 rounded-xl flex items-center justify-between gap-2 ${
                  p.id === snap.clientId
                    ? 'bg-cyan-950/60 border border-cyan-400/40'
                    : 'bg-slate-900/90 border border-slate-800'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-black text-slate-400 w-5">#{idx + 1}</span>
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${!p.connected ? 'opacity-40' : ''}`}
                    style={{ backgroundColor: p.color }}
                  />
                  <span className="font-bold text-slate-100 truncate flex items-center gap-1">
                    {p.name}
                    {p.isHost && <Crown className="w-3 h-3 text-amber-400 shrink-0" />}
                  </span>
                </div>
                <span className="font-black text-amber-300 shrink-0">
                  {room.winCondition === 'most_goals'
                    ? `${p.goals}G`
                    : room.winCondition === 'fastest_finish' && p.finishTimeMs !== null
                    ? formatDurationMs(p.finishTimeMs)
                    : room.winCondition === 'fastest_finish'
                    ? `${p.progressPct}%`
                    : p.score.toLocaleString()}
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() =>
                multiplayerClient.sendAction(
                  'boost',
                  { value: 1 },
                  `${multiplayerClient.getPlayerName()} envió ⚡ ¡Impulso!`
                )
              }
              className="min-h-[42px] px-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>¡Ánimo!</span>
            </button>
            <button
              type="button"
              onClick={() =>
                multiplayerClient.sendAction(
                  'pressure',
                  { value: 1 },
                  `${multiplayerClient.getPlayerName()} lanzó 🔥 ¡A por todas!`
                )
              }
              className="min-h-[42px] px-2 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Reto</span>
            </button>
            <button
              type="button"
              onClick={() => multiplayerClient.sendChat('¡Buena jugada!')}
              className="min-h-[42px] px-2 rounded-xl bg-sky-500/15 border border-sky-400/40 text-sky-200 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>¡Bien!</span>
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!chatText.trim()) return;
              multiplayerClient.sendChat(chatText);
              setChatText('');
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder="Enviar mensaje rápido..."
              className="flex-1 min-w-0 min-h-[42px] px-3 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
            <button
              type="submit"
              className="min-w-[44px] min-h-[42px] rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 flex items-center justify-center cursor-pointer"
              aria-label="Enviar"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </ExpandableSheet>
    </>
  );
};
