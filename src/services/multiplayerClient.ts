import { getGameMultiplayerSpec } from '../game/multiplayer/gameRules';
import type { MpRoomMode, MpWinCondition } from '../game/multiplayer/gameRules';
import { buildApiUrl, buildWsUrl, getPublicWebOrigin } from './backendConfig';

export type { MpRoomMode, MpWinCondition };
export type MpRoomStatus = 'lobby' | 'playing' | 'finished';
export type MpTeam = 'A' | 'B';
export type MpConnectionStatus = 'disconnected' | 'connecting' | 'connected';

export interface MpPlayerState {
  id: string;
  name: string;
  color: string;
  team: MpTeam;
  isHost: boolean;
  ready: boolean;
  connected: boolean;
  disconnectedAt?: number | null;
  pingMs: number;
  score: number;
  kills: number;
  goals: number;
  level: number;
  hpPct: number;
  progressPct: number;
  finishTimeMs: number | null;
  eliminated: boolean;
  coopSuccess?: boolean;
  statusLabel: string;
  finished: boolean;
  lastUpdatedAt: number;
  voxelPos?: { x: number; y: number; z: number; yaw: number };
}

export interface MpChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderColor: string;
  text: string;
  timestamp: number;
  isSystem?: boolean;
}

export interface MpGameEvent {
  id: string;
  playerId: string;
  playerName: string;
  kind: string;
  label: string;
  timestamp: number;
}

export interface MpSharedWorldState {
  bricksBroken: string[];
  pelletsEaten: string[];
  cellsCollected: string[];
  gatesUnlocked: string[];
  turretedPads: Record<string, { type: string; level: number }>;
}

export interface MpMatchStandingEntry {
  playerId: string;
  name: string;
  color: string;
  team: MpTeam;
  rank: number;
  score: number;
  goals: number;
  kills: number;
  progressPct: number;
  finishTimeMs: number | null;
  eliminated: boolean;
  statusLabel: string;
}

export interface MpMatchResults {
  gameId: string;
  gameTitle: string;
  mode: MpRoomMode;
  winCondition: MpWinCondition;
  winnerId: string | null;
  winnerName: string | null;
  coopSuccess: boolean | null;
  reason: string;
  durationMs: number;
  finishedAt: number;
  standings: MpMatchStandingEntry[];
}

export interface MpRoomState {
  code: string;
  name: string;
  gameId: string;
  sceneKey: string;
  playSceneKey: string;
  gameTitle: string;
  mode: MpRoomMode;
  winCondition: MpWinCondition;
  minPlayers: number;
  maxPlayers: number;
  isPublic: boolean;
  status: MpRoomStatus;
  createdAt: number;
  startedAt: number | null;
  endsAt: number | null;
  matchSeed: number;
  turnCount: number;
  players: MpPlayerState[];
  chat: MpChatMessage[];
  events: MpGameEvent[];
  voxelDeltas: Array<{ x: number; y: number; z: number; blockId: string; playerId: string }>;
  sharedState?: MpSharedWorldState;
  results?: MpMatchResults | null;
}

export interface MpPublicRoomSummary {
  code: string;
  name: string;
  gameId: string;
  sceneKey: string;
  playSceneKey: string;
  gameTitle: string;
  mode: MpRoomMode;
  winCondition: MpWinCondition;
  status: MpRoomStatus;
  minPlayers: number;
  maxPlayers: number;
  playerCount: number;
  hostName: string;
  createdAt: number;
}

export interface MpNetworkInfo {
  originUrl: string;
  port: number;
  lanAddresses: Array<{ iface: string; ip: string; url: string }>;
  activeRooms: number;
  connectedPlayers: number;
}

export interface MpActionRelay {
  playerId: string;
  playerName: string;
  playerColor: string;
  kind: string;
  label?: string;
  payload: Record<string, unknown>;
}

export interface MpSnapshot {
  connectionStatus: MpConnectionStatus;
  clientId: string | null;
  sessionToken: string;
  pingMs: number;
  room: MpRoomState | null;
  matchmakingActive: boolean;
  lastError: string | null;
}

type SnapshotListener = (snap: MpSnapshot) => void;
type MatchStartListener = (room: MpRoomState) => void;
type ActionRelayListener = (relay: MpActionRelay) => void;
type MatchResultsListener = (results: MpMatchResults, room: MpRoomState) => void;

const PLAYER_NAME_STORAGE_KEY = 'nv_mp_player_name_v1';
const SESSION_TOKEN_STORAGE_KEY = 'nv_mp_session_token_v1';

class MultiplayerClient {
  private ws: WebSocket | null = null;
  private connectionStatus: MpConnectionStatus = 'disconnected';
  private clientId: string | null = null;
  private sessionToken = this.loadOrCreateSessionToken();
  private pingMs = 15;
  private room: MpRoomState | null = null;
  private matchmakingActive = false;
  private lastError: string | null = null;

  private playerName = this.loadSavedPlayerName();
  private reconnectRoomCode: string | null = null;
  private reconnectTimer: number | null = null;
  private pingTimer: number | null = null;
  private reconnectAttempts = 0;
  private lastTelemetrySentAt = 0;
  private lastTelemetrySignature = '';
  private eventSeq = 0;

  private snapshotListeners = new Set<SnapshotListener>();
  private matchStartListeners = new Set<MatchStartListener>();
  private actionRelayListeners = new Set<ActionRelayListener>();
  private matchResultsListeners = new Set<MatchResultsListener>();
  private networkListenersBound = false;

  private bindNetworkListeners(): void {
    if (this.networkListenersBound || typeof window === 'undefined') return;
    this.networkListenersBound = true;

    window.addEventListener('offline', () => {
      if (this.reconnectTimer !== null) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
      this.stopHeartbeat();
      if (this.ws) {
        try {
          this.ws.close();
        } catch {
          // ignore
        }
        this.ws = null;
      }
      this.connectionStatus = 'disconnected';
      this.matchmakingActive = false;
      this.emitSnapshot();
    });

    window.addEventListener('online', () => {
      this.reconnectAttempts = 0;
      this.lastError = null;
      if (this.snapshotListeners.size > 0 || this.reconnectRoomCode) {
        this.connect();
      }
    });
  }

  private loadOrCreateSessionToken(): string {
    try {
      const existing = sessionStorage.getItem(SESSION_TOKEN_STORAGE_KEY);
      if (existing && existing.trim()) return existing.trim();
      const created = `tok_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
      sessionStorage.setItem(SESSION_TOKEN_STORAGE_KEY, created);
      return created;
    } catch {
      return `tok_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
    }
  }

  private loadSavedPlayerName(): string {
    try {
      const saved = localStorage.getItem(PLAYER_NAME_STORAGE_KEY);
      if (saved && saved.trim()) return saved.trim().slice(0, 20);
    } catch {
      // Ignore storage error
    }
    return `Jugador ${Math.floor(100 + Math.random() * 900)}`;
  }

  public getPlayerName(): string {
    return this.playerName;
  }

  public setPlayerName(name: string): void {
    const clean = name.trim().slice(0, 20);
    if (!clean) return;
    this.playerName = clean;
    try {
      localStorage.setItem(PLAYER_NAME_STORAGE_KEY, clean);
    } catch {
      // Ignore storage error
    }
  }

  public getSnapshot(): MpSnapshot {
    return {
      connectionStatus: this.connectionStatus,
      clientId: this.clientId,
      sessionToken: this.sessionToken,
      pingMs: this.pingMs,
      room: this.room,
      matchmakingActive: this.matchmakingActive,
      lastError: this.lastError,
    };
  }

  public getMe(): MpPlayerState | null {
    if (!this.room || !this.clientId) return null;
    return this.room.players.find((p) => p.id === this.clientId) ?? null;
  }

  public isHost(): boolean {
    return Boolean(this.getMe()?.isHost);
  }

  public getRoomSeed(): number {
    return this.room?.matchSeed ?? 123456;
  }

  public getActiveMode(): MpRoomMode | null {
    return this.room?.mode ?? null;
  }

  public isInActiveMatch(idOrScene?: string): boolean {
    if (!this.room || this.room.status !== 'playing') return false;
    if (!idOrScene) return true;
    const spec = getGameMultiplayerSpec(idOrScene);
    return (
      this.room.gameId === spec.gameId ||
      this.room.sceneKey === idOrScene ||
      this.room.playSceneKey === idOrScene
    );
  }

  private emitSnapshot(): void {
    const snap = this.getSnapshot();
    this.snapshotListeners.forEach((cb) => {
      try {
        cb(snap);
      } catch (e) {
        console.error('[MP] snapshot listener error:', e);
      }
    });
  }

  public subscribe(listener: SnapshotListener): () => void {
    this.snapshotListeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.snapshotListeners.delete(listener);
    };
  }

  public onMatchStart(listener: MatchStartListener): () => void {
    this.matchStartListeners.add(listener);
    return () => {
      this.matchStartListeners.delete(listener);
    };
  }

  public onActionRelay(listener: ActionRelayListener): () => void {
    this.actionRelayListeners.add(listener);
    return () => {
      this.actionRelayListeners.delete(listener);
    };
  }

  public onMatchResults(listener: MatchResultsListener): () => void {
    this.matchResultsListeners.add(listener);
    return () => {
      this.matchResultsListeners.delete(listener);
    };
  }

  public clearError(): void {
    this.lastError = null;
    this.emitSnapshot();
  }

  public connect(): void {
    if (typeof window === 'undefined') return;
    this.bindNetworkListeners();
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.connectionStatus = 'disconnected';
      this.emitSnapshot();
      return;
    }
    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    const wsUrl = buildWsUrl('/ws');
    this.connectionStatus = 'connecting';
    this.emitSnapshot();

    const ws = new WebSocket(wsUrl);
    this.ws = ws;

    ws.onopen = () => {
      this.connectionStatus = 'connected';
      this.reconnectAttempts = 0;
      this.lastError = null;
      this.startHeartbeat();
      this.sendRaw({
        type: 'session:hello',
        sessionToken: this.sessionToken,
        playerName: this.playerName,
      });
      if (this.reconnectRoomCode) {
        this.sendRaw({
          type: 'room:join',
          code: this.reconnectRoomCode,
          playerName: this.playerName,
          sessionToken: this.sessionToken,
        });
      }
      this.emitSnapshot();
    };

    ws.onmessage = (event) => {
      this.handleMessage(event.data);
    };

    ws.onclose = () => {
      this.stopHeartbeat();
      this.ws = null;
      this.connectionStatus = 'disconnected';
      this.emitSnapshot();

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        return;
      }

      const delay = Math.min(8000, 1200 + this.reconnectAttempts * 1200);
      this.reconnectAttempts += 1;
      if (this.reconnectTimer !== null) clearTimeout(this.reconnectTimer);
      this.reconnectTimer = window.setTimeout(() => {
        this.connect();
      }, delay);
    };

    ws.onerror = () => {
      // onclose handles retry automatically
    };
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.pingTimer = window.setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.sendRaw({ type: 'ping', ts: Date.now(), pingMs: this.pingMs });
      }
    }, 5000);
  }

  private stopHeartbeat(): void {
    if (this.pingTimer !== null) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private sendRaw(payload: Record<string, unknown>): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  private handleMessage(raw: unknown): void {
    let data: Record<string, unknown>;
    try {
      data = JSON.parse(String(raw)) as Record<string, unknown>;
    } catch {
      return;
    }
    const type = typeof data.type === 'string' ? data.type : '';

    if (type === 'session:welcome') {
      this.clientId = typeof data.clientId === 'string' ? data.clientId : null;
      this.emitSnapshot();
      return;
    }

    if (type === 'pong') {
      const sentTs = typeof data.ts === 'number' ? data.ts : Date.now();
      this.pingMs = Math.max(2, Math.min(999, Math.round((Date.now() - sentTs) / 2)));
      this.emitSnapshot();
      return;
    }

    if (type === 'matchmaking:queued') {
      this.matchmakingActive = true;
      this.emitSnapshot();
      return;
    }

    if (type === 'matchmaking:cancelled') {
      this.matchmakingActive = false;
      this.emitSnapshot();
      return;
    }

    if (type === 'room:error') {
      this.lastError = typeof data.message === 'string' ? data.message : 'Error de sala';
      this.matchmakingActive = false;
      this.emitSnapshot();
      return;
    }

    if (type === 'room:joined') {
      const joinedRoom = data.room as MpRoomState;
      this.room = joinedRoom;
      this.clientId = typeof data.playerId === 'string' ? data.playerId : this.clientId;
      this.reconnectRoomCode = joinedRoom.code;
      this.matchmakingActive = false;
      this.lastError = null;
      this.emitSnapshot();
      if (joinedRoom.status === 'playing') {
        this.matchStartListeners.forEach((cb) => {
          try {
            cb(joinedRoom);
          } catch (e) {
            console.error('[MP] matchStart listener error:', e);
          }
        });
      }
      return;
    }

    if (type === 'room:left') {
      this.room = null;
      this.reconnectRoomCode = null;
      this.matchmakingActive = false;
      this.emitSnapshot();
      return;
    }

    if (type === 'room:state') {
      this.room = data.room as MpRoomState;
      this.emitSnapshot();
      return;
    }

    if (type === 'chat:message') {
      const msg = data.message as MpChatMessage;
      if (this.room && msg) {
        const exists = this.room.chat.some((c) => c.id === msg.id);
        if (!exists) {
          this.room = {
            ...this.room,
            chat: [...this.room.chat, msg].slice(-40),
          };
          this.emitSnapshot();
        }
      }
      return;
    }

    if (type === 'match:started') {
      const startedRoom = data.room as MpRoomState;
      this.room = startedRoom;
      this.lastTelemetrySignature = '';
      this.emitSnapshot();
      this.matchStartListeners.forEach((cb) => {
        try {
          cb(startedRoom);
        } catch (e) {
          console.error('[MP] matchStart listener error:', e);
        }
      });
      return;
    }

    if (type === 'match:results') {
      const results = data.results as MpMatchResults;
      const updatedRoom = data.room as MpRoomState;
      if (updatedRoom) this.room = updatedRoom;
      this.emitSnapshot();
      if (results && updatedRoom) {
        this.matchResultsListeners.forEach((cb) => {
          try {
            cb(results, updatedRoom);
          } catch (e) {
            console.error('[MP] matchResults listener error:', e);
          }
        });
      }
      return;
    }

    if (type === 'match:event') {
      const ev = data.event as MpGameEvent;
      if (this.room && ev) {
        const exists = this.room.events.some((e) => e.id === ev.id);
        if (!exists) {
          this.room = {
            ...this.room,
            events: [...this.room.events, ev].slice(-30),
          };
          this.emitSnapshot();
        }
      }
      return;
    }

    if (type === 'match:action_relay') {
      const relay: MpActionRelay = {
        playerId: String(data.playerId ?? ''),
        playerName: String(data.playerName ?? ''),
        playerColor: String(data.playerColor ?? '#38bdf8'),
        kind: String(data.kind ?? ''),
        label: typeof data.label === 'string' ? data.label : undefined,
        payload: (data.payload as Record<string, unknown>) ?? {},
      };
      this.actionRelayListeners.forEach((cb) => {
        try {
          cb(relay);
        } catch (e) {
          console.error('[MP] actionRelay listener error:', e);
        }
      });
    }
  }

  public createRoom(opts: {
    playerName: string;
    gameId: string;
    sceneKey: string;
    gameTitle: string;
    roomName?: string;
    mode?: MpRoomMode;
    maxPlayers?: number;
    isPublic?: boolean;
  }): void {
    this.setPlayerName(opts.playerName);
    this.connect();
    const trySend = () => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.sendRaw({
          type: 'room:create',
          ...opts,
          playerName: this.playerName,
          sessionToken: this.sessionToken,
        });
      } else {
        window.setTimeout(trySend, 120);
      }
    };
    trySend();
  }

  public joinRoom(code: string, playerName?: string): void {
    if (playerName) this.setPlayerName(playerName);
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) return;
    this.connect();
    const trySend = () => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.sendRaw({
          type: 'room:join',
          code: cleanCode,
          playerName: this.playerName,
          sessionToken: this.sessionToken,
        });
      } else {
        window.setTimeout(trySend, 120);
      }
    };
    trySend();
  }

  public findMatch(opts: { gameId?: string; mode?: MpRoomMode | 'any'; playerName?: string } = {}): void {
    if (opts.playerName) this.setPlayerName(opts.playerName);
    this.connect();
    const trySend = () => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.sendRaw({
          type: 'matchmaking:find',
          gameId: opts.gameId || 'futbol-pro',
          mode: opts.mode || 'any',
          playerName: this.playerName,
          sessionToken: this.sessionToken,
        });
      } else {
        window.setTimeout(trySend, 120);
      }
    };
    trySend();
  }

  public cancelMatchmaking(): void {
    this.matchmakingActive = false;
    this.sendRaw({ type: 'matchmaking:cancel' });
    this.emitSnapshot();
  }

  public leaveRoom(): void {
    this.reconnectRoomCode = null;
    this.sendRaw({ type: 'room:leave' });
    this.room = null;
    this.emitSnapshot();
  }

  public switchRoomGame(gameId: string, sceneKey: string, gameTitle: string): void {
    this.sendRaw({ type: 'room:switch_game', gameId, sceneKey, gameTitle });
  }

  public setRoomMode(mode: MpRoomMode): void {
    this.sendRaw({ type: 'room:set_mode', mode });
  }

  public toggleReady(ready?: boolean): void {
    this.sendRaw({ type: 'player:ready', ready });
  }

  public switchTeam(team: MpTeam): void {
    this.sendRaw({ type: 'player:team', team });
  }

  public sendChat(text: string): void {
    if (!text.trim()) return;
    this.sendRaw({ type: 'chat:send', text: text.trim().slice(0, 240) });
  }

  public startMatch(): void {
    this.sendRaw({ type: 'match:start' });
  }

  public resetToLobby(): void {
    this.sendRaw({ type: 'match:reset_lobby' });
  }

  public sendTelemetry(
    stats: {
      score?: number;
      kills?: number;
      goals?: number;
      level?: number;
      hpPct?: number;
      progressPct?: number;
      finishTimeMs?: number;
      eliminated?: boolean;
      coopSuccess?: boolean;
      statusLabel?: string;
      finished?: boolean;
    },
    force = false
  ): void {
    if (!this.room || this.room.status !== 'playing') return;
    const sig = JSON.stringify(stats);
    const now = Date.now();
    if (!force && sig === this.lastTelemetrySignature) return;
    if (!force && now - this.lastTelemetrySentAt < 280) return;

    this.lastTelemetrySignature = sig;
    this.lastTelemetrySentAt = now;
    this.sendRaw({
      type: 'match:telemetry',
      ...stats,
    });
  }

  public finishRun(opts: {
    score: number;
    kills?: number;
    goals?: number;
    level?: number;
    hpPct?: number;
    progressPct?: number;
    finishTimeMs?: number;
    eliminated?: boolean;
    coopSuccess?: boolean;
    statusLabel?: string;
  }): void {
    this.sendTelemetry(
      {
        ...opts,
        finished: true,
      },
      true
    );
  }

  public sendAction(
    kind: string,
    payload: Record<string, unknown> = {},
    label?: string,
    dedupId?: string
  ): void {
    if (!this.room) return;
    this.eventSeq += 1;
    const eventId =
      dedupId ||
      (kind === 'voxel_pos' ||
      kind === 'futbol_state' ||
      kind === 'futbol_input' ||
      kind === 'sd_state' ||
      kind === 'sd_input' ||
      kind === 'nd_pos' ||
      kind === 'rf_pos' ||
      kind === 'np_pos' ||
      kind === 'xg_pos' ||
      kind === 'ark_paddle' ||
      kind === 'pac_pos' ||
      kind === 'st_pos' ||
      kind === 'gr_pos'
        ? ''
        : `${this.clientId ?? 'c'}_${this.eventSeq}`);
    this.sendRaw({
      type: 'match:action',
      kind,
      label,
      eventId: eventId || undefined,
      payload,
    });
  }

  public buildInviteUrl(code: string, baseOrigin?: string): string {
    const origin = baseOrigin || getPublicWebOrigin();
    return `${origin.replace(/\/$/, '')}/?sala=${encodeURIComponent(code.toUpperCase())}`;
  }

  public async fetchNetworkInfo(): Promise<MpNetworkInfo | null> {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
    try {
      const res = await fetch(buildApiUrl('/api/multiplayer/network-info'));
      if (!res.ok) return null;
      return (await res.json()) as MpNetworkInfo;
    } catch {
      return null;
    }
  }

  public async fetchPublicRooms(): Promise<MpPublicRoomSummary[]> {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return [];
    try {
      const res = await fetch(buildApiUrl('/api/multiplayer/rooms'));
      if (!res.ok) return [];
      const data = (await res.json()) as { rooms?: MpPublicRoomSummary[] };
      return Array.isArray(data.rooms) ? data.rooms : [];
    } catch {
      return [];
    }
  }
}

export const multiplayerClient = new MultiplayerClient();
