import express from 'express';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';
import {
  GAME_MULTIPLAYER_SPECS,
  getGameMultiplayerSpec,
  getModeRuleSpec,
} from './src/game/multiplayer/gameRules.ts';
import type { MpRoomMode, MpWinCondition } from './src/game/multiplayer/gameRules.ts';

export type RoomMode = MpRoomMode;
export type RoomStatus = 'lobby' | 'playing' | 'finished';
export type RoomTeam = 'A' | 'B';

export interface RoomPlayerState {
  id: string;
  name: string;
  color: string;
  team: RoomTeam;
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

export interface RoomChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderColor: string;
  text: string;
  timestamp: number;
  isSystem?: boolean;
}

export interface RoomGameEvent {
  id: string;
  playerId: string;
  playerName: string;
  kind: string;
  label: string;
  timestamp: number;
}

export interface RoomSharedWorldState {
  bricksBroken: string[];
  pelletsEaten: string[];
  cellsCollected: string[];
  gatesUnlocked: string[];
  turretedPads: Record<string, { type: string; level: number }>;
}

export interface MatchStandingEntry {
  playerId: string;
  name: string;
  color: string;
  team: RoomTeam;
  rank: number;
  score: number;
  goals: number;
  kills: number;
  progressPct: number;
  finishTimeMs: number | null;
  eliminated: boolean;
  statusLabel: string;
}

export interface MatchResultsPayload {
  gameId: string;
  gameTitle: string;
  mode: RoomMode;
  winCondition: MpWinCondition;
  winnerId: string | null;
  winnerName: string | null;
  coopSuccess: boolean | null;
  reason: string;
  durationMs: number;
  finishedAt: number;
  standings: MatchStandingEntry[];
}

export interface ServerRoom {
  code: string;
  name: string;
  gameId: string;
  sceneKey: string;
  playSceneKey: string;
  gameTitle: string;
  mode: RoomMode;
  winCondition: MpWinCondition;
  minPlayers: number;
  maxPlayers: number;
  isPublic: boolean;
  status: RoomStatus;
  createdAt: number;
  startedAt: number | null;
  endsAt: number | null;
  matchSeed: number;
  turnCount: number;
  players: RoomPlayerState[];
  chat: RoomChatMessage[];
  events: RoomGameEvent[];
  voxelDeltas: Array<{ x: number; y: number; z: number; blockId: string; playerId: string }>;
  sharedState: RoomSharedWorldState;
  results?: MatchResultsPayload | null;
}

interface InternalRoomMeta {
  playerTokens: Map<string, string>;
  seenEvents: Set<string>;
  seenEventQueue: string[];
}

interface ConnectedClient {
  id: string;
  sessionToken: string;
  ws: WebSocket;
  roomCode: string | null;
  playerName: string;
  isAlive: boolean;
  lastPingSent: number;
}

interface MatchmakingTicket {
  clientId: string;
  gameId: string;
  mode: RoomMode | 'any';
  enqueuedAt: number;
}

const PORT = Number(process.env.PORT) || 3000;
const RECONNECT_GRACE_MS = 45000;
const PLAYER_COLORS = [
  '#38bdf8',
  '#34d399',
  '#fbbf24',
  '#fb7185',
  '#c084fc',
  '#f97316',
  '#22d3ee',
  '#a3e635',
];

const HIGH_FREQ_RELAY_KINDS = new Set([
  'voxel_pos',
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

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const rooms = new Map<string, ServerRoom>();
const roomMetaMap = new Map<string, InternalRoomMeta>();
const clients = new Map<string, ConnectedClient>();
const sessionIndex = new Map<string, { roomCode: string; playerId: string }>();
const matchmakingQueue: MatchmakingTicket[] = [];

function createId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
}

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 25; attempt += 1) {
    let code = '';
    for (let i = 0; i < 6; i += 1) {
      code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return `NV${Date.now().toString(36).slice(-4).toUpperCase()}`;
}

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

function emptySharedState(): RoomSharedWorldState {
  return {
    bricksBroken: [],
    pelletsEaten: [],
    cellsCollected: [],
    gatesUnlocked: [],
    turretedPads: {},
  };
}

function getRoomMeta(code: string): InternalRoomMeta {
  let meta = roomMetaMap.get(code);
  if (!meta) {
    meta = {
      playerTokens: new Map<string, string>(),
      seenEvents: new Set<string>(),
      seenEventQueue: [],
    };
    roomMetaMap.set(code, meta);
  }
  return meta;
}

function markEventSeen(roomCode: string, eventId: string): boolean {
  if (!eventId) return true;
  const meta = getRoomMeta(roomCode);
  if (meta.seenEvents.has(eventId)) return false;
  meta.seenEvents.add(eventId);
  meta.seenEventQueue.push(eventId);
  if (meta.seenEventQueue.length > 500) {
    const oldest = meta.seenEventQueue.shift();
    if (oldest) meta.seenEvents.delete(oldest);
  }
  return true;
}

function getLanAddresses(port: number): Array<{ iface: string; ip: string; url: string }> {
  const result: Array<{ iface: string; ip: string; url: string }> = [];
  const nets = os.networkInterfaces();
  for (const [iface, infos] of Object.entries(nets)) {
    if (!infos) continue;
    for (const info of infos) {
      if (info.family === 'IPv4' && !info.internal) {
        result.push({
          iface,
          ip: info.address,
          url: `http://${info.address}:${port}`,
        });
      }
    }
  }
  return result;
}

function serializePublicRoom(room: ServerRoom) {
  const host = room.players.find((p) => p.isHost) ?? room.players[0];
  return {
    code: room.code,
    name: room.name,
    gameId: room.gameId,
    sceneKey: room.sceneKey,
    playSceneKey: room.playSceneKey,
    gameTitle: room.gameTitle,
    mode: room.mode,
    winCondition: room.winCondition,
    status: room.status,
    minPlayers: room.minPlayers,
    maxPlayers: room.maxPlayers,
    playerCount: room.players.filter((p) => p.connected).length,
    hostName: host?.name ?? 'Anfitrión',
    createdAt: room.createdAt,
  };
}

function sendJson(ws: WebSocket, payload: Record<string, unknown>): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastToRoom(
  room: ServerRoom,
  payload: Record<string, unknown>,
  excludeClientId?: string
): void {
  const msg = JSON.stringify(payload);
  for (const player of room.players) {
    if (!player.connected) continue;
    if (excludeClientId && player.id === excludeClientId) continue;
    const client = clients.get(player.id);
    if (client && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(msg);
    }
  }
}

function broadcastRoomSnapshot(room: ServerRoom): void {
  broadcastToRoom(room, {
    type: 'room:state',
    room,
  });
}

function pushSystemChat(room: ServerRoom, text: string): void {
  const msg: RoomChatMessage = {
    id: createId('sys'),
    senderId: 'system',
    senderName: 'Sala',
    senderColor: '#94a3b8',
    text,
    timestamp: Date.now(),
    isSystem: true,
  };
  room.chat.push(msg);
  if (room.chat.length > 40) {
    room.chat.splice(0, room.chat.length - 40);
  }
  broadcastToRoom(room, { type: 'chat:message', message: msg });
}

function pushRoomEvent(
  room: ServerRoom,
  playerId: string,
  playerName: string,
  kind: string,
  label: string
): void {
  const ev: RoomGameEvent = {
    id: createId('ev'),
    playerId,
    playerName,
    kind,
    label,
    timestamp: Date.now(),
  };
  room.events.push(ev);
  if (room.events.length > 30) {
    room.events.splice(0, room.events.length - 30);
  }
  broadcastToRoom(room, { type: 'match:event', event: ev });
}

function removeTicket(clientId: string): void {
  for (let i = matchmakingQueue.length - 1; i >= 0; i -= 1) {
    if (matchmakingQueue[i].clientId === clientId) {
      matchmakingQueue.splice(i, 1);
    }
  }
}

function finalizeMatchResults(room: ServerRoom, reason: string): void {
  if (room.status === 'finished' && room.results) return;
  const now = Date.now();
  const durationMs = room.startedAt ? Math.max(1000, now - room.startedAt) : 0;

  const sorted = [...room.players].sort((a, b) => {
    if (room.winCondition === 'most_goals') {
      if (b.goals !== a.goals) return b.goals - a.goals;
      return b.score - a.score;
    }
    if (room.winCondition === 'fastest_finish') {
      const aFin = a.finishTimeMs !== null ? 1 : 0;
      const bFin = b.finishTimeMs !== null ? 1 : 0;
      if (bFin !== aFin) return bFin - aFin;
      if (a.finishTimeMs !== null && b.finishTimeMs !== null && a.finishTimeMs !== b.finishTimeMs) {
        return a.finishTimeMs - b.finishTimeMs;
      }
      if (b.progressPct !== a.progressPct) return b.progressPct - a.progressPct;
      return b.score - a.score;
    }
    if (room.winCondition === 'knockout') {
      if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
      if (b.kills !== a.kills) return b.kills - a.kills;
      return b.score - a.score;
    }
    if (room.winCondition === 'coop_objective') {
      return b.score - a.score;
    }
    if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
    if (b.score !== a.score) return b.score - a.score;
    return b.progressPct - a.progressPct;
  });

  const standings: MatchStandingEntry[] = sorted.map((p, idx) => ({
    playerId: p.id,
    name: p.name,
    color: p.color,
    team: p.team,
    rank: idx + 1,
    score: p.score,
    goals: p.goals,
    kills: p.kills,
    progressPct: p.progressPct,
    finishTimeMs: p.finishTimeMs,
    eliminated: p.eliminated,
    statusLabel: p.statusLabel,
  }));

  let coopSuccess: boolean | null = null;
  let winnerId: string | null = standings[0]?.playerId ?? null;
  let winnerName: string | null = standings[0]?.name ?? null;

  if (room.winCondition === 'coop_objective') {
    coopSuccess = room.players.some((p) => p.coopSuccess === true);
    if (!coopSuccess) {
      winnerId = null;
      winnerName = null;
    }
  } else if (room.winCondition === 'most_goals' && standings.length >= 2) {
    if (standings[0].goals === standings[1].goals && standings[0].score === standings[1].score) {
      winnerId = null;
      winnerName = 'Empate';
    }
  }

  const results: MatchResultsPayload = {
    gameId: room.gameId,
    gameTitle: room.gameTitle,
    mode: room.mode,
    winCondition: room.winCondition,
    winnerId,
    winnerName,
    coopSuccess,
    reason,
    durationMs,
    finishedAt: now,
    standings,
  };

  room.status = 'finished';
  room.endsAt = null;
  room.results = results;

  const summary =
    room.winCondition === 'coop_objective'
      ? coopSuccess
        ? `¡Misión cooperativa completada en ${room.gameTitle}!`
        : `Misión cooperativa finalizada (${reason}).`
      : winnerName && winnerName !== 'Empate'
      ? `🏆 Ganador oficial: ${winnerName} (${reason})`
      : `🤝 Partida finalizada (${reason})`;

  pushSystemChat(room, summary);
  broadcastToRoom(room, {
    type: 'match:results',
    results,
    room,
  });
}

function purgeOrphanedPlayers(room: ServerRoom): void {
  const now = Date.now();
  const meta = getRoomMeta(room.code);
  const before = room.players.length;
  const expired = room.players.filter(
    (p) => !p.connected && p.disconnectedAt && now - p.disconnectedAt > RECONNECT_GRACE_MS
  );
  if (expired.length === 0) return;

  for (const exp of expired) {
    const tok = meta.playerTokens.get(exp.id);
    if (tok) sessionIndex.delete(tok);
    meta.playerTokens.delete(exp.id);
  }
  room.players = room.players.filter((p) => !expired.some((e) => e.id === p.id));

  if (room.players.length === 0) {
    rooms.delete(room.code);
    roomMetaMap.delete(room.code);
    return;
  }

  if (before !== room.players.length) {
    if (!room.players.some((p) => p.isHost)) {
      const nextHost = room.players.find((p) => p.connected) ?? room.players[0];
      if (nextHost) {
        nextHost.isHost = true;
        nextHost.ready = true;
        pushSystemChat(room, `${nextHost.name} es ahora el anfitrión.`);
      }
    }
    broadcastRoomSnapshot(room);
  }
}

function removeClientFromRoom(client: ConnectedClient, explicitLeave = true): void {
  removeTicket(client.id);
  if (!client.roomCode) return;
  const room = rooms.get(client.roomCode);
  const oldCode = client.roomCode;
  client.roomCode = null;
  if (!room) return;

  const leaving = room.players.find((p) => p.id === client.id);
  if (!leaving) return;

  const meta = getRoomMeta(oldCode);

  // Grace period during active match so transient WiFi/4G drops can reconnect!
  if (!explicitLeave && room.status === 'playing') {
    leaving.connected = false;
    leaving.disconnectedAt = Date.now();
    leaving.statusLabel = 'Reconectando...';
    pushSystemChat(
      room,
      `📡 ${leaving.name} perdió conexión temporalmente (tiene 45s para reconectar).`
    );
    broadcastRoomSnapshot(room);
    return;
  }

  const wasHost = Boolean(leaving.isHost);
  const tok = meta.playerTokens.get(leaving.id);
  if (tok) sessionIndex.delete(tok);
  meta.playerTokens.delete(leaving.id);
  room.players = room.players.filter((p) => p.id !== client.id);

  if (room.players.length === 0) {
    rooms.delete(oldCode);
    roomMetaMap.delete(oldCode);
    return;
  }

  if (wasHost) {
    const nextHost = room.players.find((p) => p.connected) ?? room.players[0];
    if (nextHost) {
      nextHost.isHost = true;
      nextHost.ready = true;
      pushSystemChat(room, `${nextHost.name} es ahora el nuevo anfitrión de la sala.`);
    }
  }

  pushSystemChat(room, `${leaving.name} salió de la sala.`);

  if (room.status === 'playing') {
    const aliveConnected = room.players.filter((p) => p.connected && !p.eliminated);
    if (room.winCondition !== 'coop_objective' && aliveConnected.length <= 1) {
      finalizeMatchResults(room, 'Oponente desconectado');
      return;
    }
  }

  broadcastRoomSnapshot(room);
}

function createServerRoomForHost(opts: {
  client: ConnectedClient;
  playerName: string;
  rawGameId: string;
  roomName?: string;
  rawMode?: unknown;
  rawMaxPlayers?: unknown;
  isPublic: boolean;
}): ServerRoom {
  const spec = getGameMultiplayerSpec(opts.rawGameId);
  const requestedMode =
    opts.rawMode === 'coop' || opts.rawMode === 'versus' || opts.rawMode === 'score_race'
      ? opts.rawMode
      : spec.defaultMode;
  const mode: RoomMode = spec.supportedModes.includes(requestedMode)
    ? requestedMode
    : spec.defaultMode;
  const ruleSpec = getModeRuleSpec(spec, mode);

  const rawMax = Number(opts.rawMaxPlayers);
  const maxPlayers = Number.isFinite(rawMax)
    ? Math.max(spec.minPlayers, Math.min(spec.maxPlayers, Math.round(rawMax)))
    : spec.defaultMaxPlayers;

  const code = generateRoomCode();
  const hostPlayer: RoomPlayerState = {
    id: opts.client.id,
    name: opts.playerName,
    color: PLAYER_COLORS[0],
    team: 'A',
    isHost: true,
    ready: true,
    connected: true,
    disconnectedAt: null,
    pingMs: 12,
    score: 0,
    kills: 0,
    goals: 0,
    level: 1,
    hpPct: 100,
    progressPct: 0,
    finishTimeMs: null,
    eliminated: false,
    statusLabel: 'Anfitrión listo',
    finished: false,
    lastUpdatedAt: Date.now(),
  };

  const room: ServerRoom = {
    code,
    name: opts.roomName || `Sala ${spec.title.split(':')[0]}`,
    gameId: spec.gameId,
    sceneKey: spec.sceneKey,
    playSceneKey: spec.playSceneKey,
    gameTitle: spec.title,
    mode,
    winCondition: ruleSpec.winCondition,
    minPlayers: spec.minPlayers,
    maxPlayers,
    isPublic: opts.isPublic,
    status: 'lobby',
    createdAt: Date.now(),
    startedAt: null,
    endsAt: null,
    matchSeed: Math.floor(100000 + Math.random() * 899999),
    turnCount: 1,
    players: [hostPlayer],
    chat: [
      {
        id: createId('sys'),
        senderId: 'system',
        senderName: 'Sala',
        senderColor: '#38bdf8',
        text: `Sala ${code} creada para ${spec.title} (${ruleSpec.label}). Comparte el código o enlace por WiFi o Datos Móviles.`,
        timestamp: Date.now(),
        isSystem: true,
      },
    ],
    events: [],
    voxelDeltas: [],
    sharedState: emptySharedState(),
    results: null,
  };

  rooms.set(code, room);
  const meta = getRoomMeta(code);
  meta.playerTokens.set(opts.client.id, opts.client.sessionToken);
  sessionIndex.set(opts.client.sessionToken, { roomCode: code, playerId: opts.client.id });
  opts.client.roomCode = code;
  return room;
}

function addPlayerToRoom(room: ServerRoom, client: ConnectedClient, playerName: string): void {
  const meta = getRoomMeta(room.code);
  const teamACount = room.players.filter((p) => p.team === 'A').length;
  const teamBCount = room.players.filter((p) => p.team === 'B').length;
  const newPlayer: RoomPlayerState = {
    id: client.id,
    name: playerName,
    color: PLAYER_COLORS[room.players.length % PLAYER_COLORS.length],
    team: teamBCount < teamACount ? 'B' : 'A',
    isHost: false,
    ready: false,
    connected: true,
    disconnectedAt: null,
    pingMs: 18,
    score: 0,
    kills: 0,
    goals: 0,
    level: 1,
    hpPct: 100,
    progressPct: 0,
    finishTimeMs: null,
    eliminated: false,
    statusLabel: room.status === 'playing' ? 'En partida' : 'En sala',
    finished: false,
    lastUpdatedAt: Date.now(),
  };

  room.players.push(newPlayer);
  meta.playerTokens.set(client.id, client.sessionToken);
  sessionIndex.set(client.sessionToken, { roomCode: room.code, playerId: client.id });
  client.roomCode = room.code;
  pushSystemChat(room, `${playerName} se unió a la sala.`);
}

function reattachPlayerSession(
  room: ServerRoom,
  oldPlayerId: string,
  newClient: ConnectedClient,
  playerName: string
): boolean {
  const player = room.players.find((p) => p.id === oldPlayerId);
  if (!player) return false;

  const meta = getRoomMeta(room.code);
  meta.playerTokens.delete(oldPlayerId);
  player.id = newClient.id;
  player.name = playerName || player.name;
  player.connected = true;
  player.disconnectedAt = null;
  player.statusLabel = room.status === 'playing' ? 'Reconectado' : 'En sala';
  player.lastUpdatedAt = Date.now();

  meta.playerTokens.set(newClient.id, newClient.sessionToken);
  sessionIndex.set(newClient.sessionToken, { roomCode: room.code, playerId: newClient.id });
  newClient.roomCode = room.code;

  pushSystemChat(room, `✅ ${player.name} se reconectó a la partida.`);
  return true;
}

function handleClientMessage(client: ConnectedClient, rawData: string): void {
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(rawData) as Record<string, unknown>;
  } catch {
    return;
  }
  const type = typeof parsed.type === 'string' ? parsed.type : '';

  if (type === 'session:hello') {
    const incomingToken = sanitizeText(parsed.sessionToken, 64);
    const incomingName = sanitizeText(parsed.playerName, 20);
    if (incomingName) client.playerName = incomingName;
    if (incomingToken) {
      const prevTok = client.sessionToken;
      if (prevTok !== incomingToken) {
        sessionIndex.delete(prevTok);
        client.sessionToken = incomingToken;
      }
      const existingLoc = sessionIndex.get(incomingToken);
      if (existingLoc) {
        const room = rooms.get(existingLoc.roomCode);
        if (room) {
          reattachPlayerSession(room, existingLoc.playerId, client, client.playerName);
          sendJson(client.ws, { type: 'room:joined', room, playerId: client.id });
          broadcastRoomSnapshot(room);
          return;
        } else {
          sessionIndex.delete(incomingToken);
        }
      }
    }
    sendJson(client.ws, {
      type: 'session:welcome',
      clientId: client.id,
      sessionToken: client.sessionToken,
      serverTime: Date.now(),
    });
    return;
  }

  if (type === 'ping') {
    const clientTs = typeof parsed.ts === 'number' ? parsed.ts : Date.now();
    sendJson(client.ws, { type: 'pong', ts: clientTs, serverTime: Date.now() });
    if (typeof parsed.pingMs === 'number' && client.roomCode) {
      const room = rooms.get(client.roomCode);
      const me = room?.players.find((p) => p.id === client.id);
      if (me) {
        me.pingMs = Math.max(1, Math.min(999, Math.round(parsed.pingMs)));
      }
    }
    return;
  }

  if (type === 'matchmaking:cancel') {
    removeTicket(client.id);
    sendJson(client.ws, { type: 'matchmaking:cancelled' });
    return;
  }

  if (type === 'matchmaking:find') {
    removeTicket(client.id);
    removeClientFromRoom(client, true);

    const playerName = sanitizeText(parsed.playerName, 20) || client.playerName;
    client.playerName = playerName;
    const reqToken = sanitizeText(parsed.sessionToken, 64);
    if (reqToken) client.sessionToken = reqToken;

    const rawGame = sanitizeText(parsed.gameId, 48) || 'futbol-pro';
    const spec = getGameMultiplayerSpec(rawGame);
    const reqMode =
      parsed.mode === 'coop' || parsed.mode === 'versus' || parsed.mode === 'score_race'
        ? (parsed.mode as RoomMode)
        : 'any';
    const targetMode: RoomMode =
      reqMode !== 'any' && spec.supportedModes.includes(reqMode) ? reqMode : spec.defaultMode;

    // 1. Try joining an open public lobby waiting for players in this game & mode
    const openLobby = Array.from(rooms.values()).find(
      (r) =>
        r.isPublic &&
        r.status === 'lobby' &&
        r.gameId === spec.gameId &&
        (reqMode === 'any' || r.mode === targetMode) &&
        r.players.length < r.maxPlayers
    );
    if (openLobby) {
      addPlayerToRoom(openLobby, client, playerName);
      sendJson(client.ws, { type: 'room:joined', room: openLobby, playerId: client.id });
      broadcastRoomSnapshot(openLobby);
      return;
    }

    // 2. Pair two real queued players looking for the same game
    const peerIdx = matchmakingQueue.findIndex(
      (t) =>
        t.clientId !== client.id &&
        t.gameId === spec.gameId &&
        (t.mode === 'any' || reqMode === 'any' || t.mode === targetMode)
    );

    if (peerIdx >= 0) {
      const peerTicket = matchmakingQueue.splice(peerIdx, 1)[0];
      const peerClient = clients.get(peerTicket.clientId);
      if (peerClient && peerClient.ws.readyState === WebSocket.OPEN) {
        const room = createServerRoomForHost({
          client: peerClient,
          playerName: peerClient.playerName,
          rawGameId: spec.gameId,
          roomName: `Match ${spec.title.split(':')[0]}`,
          rawMode: peerTicket.mode === 'any' ? targetMode : peerTicket.mode,
          rawMaxPlayers: spec.defaultMaxPlayers,
          isPublic: true,
        });
        addPlayerToRoom(room, client, playerName);
        pushSystemChat(
          room,
          `⚡ Emparejamiento automático listo (${room.players.length} jugadores). Marquen Listo para iniciar.`
        );
        sendJson(peerClient.ws, { type: 'room:joined', room, playerId: peerClient.id });
        sendJson(client.ws, { type: 'room:joined', room, playerId: client.id });
        broadcastRoomSnapshot(room);
        return;
      }
    }

    // 3. Enqueue waiting for another real online user (never fake bots!)
    matchmakingQueue.push({
      clientId: client.id,
      gameId: spec.gameId,
      mode: reqMode,
      enqueuedAt: Date.now(),
    });
    sendJson(client.ws, {
      type: 'matchmaking:queued',
      gameId: spec.gameId,
      gameTitle: spec.title,
      mode: targetMode,
      queueSize: matchmakingQueue.filter((t) => t.gameId === spec.gameId).length,
    });
    return;
  }

  if (type === 'room:create') {
    removeTicket(client.id);
    removeClientFromRoom(client, true);

    const playerName = sanitizeText(parsed.playerName, 20) || client.playerName;
    client.playerName = playerName;
    const reqToken = sanitizeText(parsed.sessionToken, 64);
    if (reqToken) client.sessionToken = reqToken;

    const rawGameId = sanitizeText(parsed.gameId, 48) || sanitizeText(parsed.sceneKey, 64) || 'futbol-pro';
    const roomName = sanitizeText(parsed.roomName, 36);
    const isPublic = parsed.isPublic !== false;

    const room = createServerRoomForHost({
      client,
      playerName,
      rawGameId,
      roomName,
      rawMode: parsed.mode,
      rawMaxPlayers: parsed.maxPlayers,
      isPublic,
    });

    sendJson(client.ws, { type: 'room:joined', room, playerId: client.id });
    return;
  }

  if (type === 'room:join') {
    removeTicket(client.id);
    const code = sanitizeText(parsed.code, 10).toUpperCase();
    const playerName = sanitizeText(parsed.playerName, 20) || client.playerName;
    client.playerName = playerName;
    const reqToken = sanitizeText(parsed.sessionToken, 64);
    if (reqToken) client.sessionToken = reqToken;

    const room = rooms.get(code);
    if (!room) {
      sendJson(client.ws, {
        type: 'room:error',
        message: `No existe ninguna sala activa con el código "${code}".`,
      });
      return;
    }

    const meta = getRoomMeta(code);
    const tokenMatchId = Array.from(meta.playerTokens.entries()).find(
      ([, tok]) => tok === client.sessionToken
    )?.[0];

    if (tokenMatchId) {
      if (client.roomCode && client.roomCode !== code) {
        removeClientFromRoom(client, true);
      }
      reattachPlayerSession(room, tokenMatchId, client, playerName);
      sendJson(client.ws, { type: 'room:joined', room, playerId: client.id });
      broadcastRoomSnapshot(room);
      return;
    }

    const alreadyIn = room.players.find((p) => p.id === client.id);
    if (!alreadyIn && room.players.length >= room.maxPlayers) {
      sendJson(client.ws, {
        type: 'room:error',
        message: `La sala ${code} está llena (${room.maxPlayers}/${room.maxPlayers} jugadores).`,
      });
      return;
    }

    if (!alreadyIn && room.status === 'playing') {
      sendJson(client.ws, {
        type: 'room:error',
        message: `La partida en la sala ${code} ya comenzó. Espera al siguiente lobby.`,
      });
      return;
    }

    if (client.roomCode && client.roomCode !== code) {
      removeClientFromRoom(client, true);
    }

    if (!alreadyIn) {
      addPlayerToRoom(room, client, playerName);
    } else {
      alreadyIn.connected = true;
      alreadyIn.disconnectedAt = null;
      alreadyIn.name = playerName;
    }

    sendJson(client.ws, { type: 'room:joined', room, playerId: client.id });
    broadcastRoomSnapshot(room);
    return;
  }

  if (type === 'room:leave') {
    removeClientFromRoom(client, true);
    sendJson(client.ws, { type: 'room:left' });
    return;
  }

  if (!client.roomCode) return;
  const room = rooms.get(client.roomCode);
  if (!room) {
    client.roomCode = null;
    return;
  }
  const me = room.players.find((p) => p.id === client.id);
  if (!me) return;

  if (type === 'room:switch_game') {
    if (!me.isHost) return;
    const rawId = sanitizeText(parsed.gameId, 48) || sanitizeText(parsed.sceneKey, 64);
    if (!rawId) return;
    const spec = getGameMultiplayerSpec(rawId);
    const nextMode = spec.supportedModes.includes(room.mode) ? room.mode : spec.defaultMode;
    const ruleSpec = getModeRuleSpec(spec, nextMode);

    room.gameId = spec.gameId;
    room.sceneKey = spec.sceneKey;
    room.playSceneKey = spec.playSceneKey;
    room.gameTitle = spec.title;
    room.mode = nextMode;
    room.winCondition = ruleSpec.winCondition;
    room.minPlayers = spec.minPlayers;
    room.maxPlayers = Math.max(spec.minPlayers, Math.min(spec.maxPlayers, room.maxPlayers));
    room.voxelDeltas = [];
    room.sharedState = emptySharedState();
    room.results = null;
    room.endsAt = null;
    room.startedAt = null;

    for (const p of room.players) {
      p.score = 0;
      p.kills = 0;
      p.goals = 0;
      p.level = 1;
      p.hpPct = 100;
      p.progressPct = 0;
      p.finishTimeMs = null;
      p.eliminated = false;
      p.coopSuccess = undefined;
      p.finished = false;
      p.ready = p.isHost;
      p.statusLabel = p.isHost ? 'Anfitrión listo' : 'En sala';
    }
    room.status = 'lobby';
    pushSystemChat(room, `El anfitrión cambió el juego a: ${spec.title} (${ruleSpec.label}).`);
    broadcastRoomSnapshot(room);
    return;
  }

  if (type === 'room:set_mode') {
    if (!me.isHost) return;
    const rawMode = parsed.mode;
    if (rawMode === 'coop' || rawMode === 'versus' || rawMode === 'score_race') {
      const spec = getGameMultiplayerSpec(room.gameId);
      if (!spec.supportedModes.includes(rawMode)) {
        sendJson(client.ws, {
          type: 'room:error',
          message: `${spec.title} no soporta el modo ${rawMode}.`,
        });
        return;
      }
      const ruleSpec = getModeRuleSpec(spec, rawMode);
      room.mode = rawMode;
      room.winCondition = ruleSpec.winCondition;
      pushSystemChat(room, `Modo de sala cambiado a: ${ruleSpec.label}.`);
      broadcastRoomSnapshot(room);
    }
    return;
  }

  if (type === 'player:ready') {
    me.ready = typeof parsed.ready === 'boolean' ? parsed.ready : !me.ready;
    me.statusLabel = me.ready ? 'Listo' : 'Esperando';
    broadcastRoomSnapshot(room);
    return;
  }

  if (type === 'player:team') {
    if (parsed.team === 'A' || parsed.team === 'B') {
      me.team = parsed.team;
      broadcastRoomSnapshot(room);
    }
    return;
  }

  if (type === 'chat:send') {
    const text = sanitizeText(parsed.text, 240);
    if (!text) return;
    const msg: RoomChatMessage = {
      id: createId('msg'),
      senderId: me.id,
      senderName: me.name,
      senderColor: me.color,
      text,
      timestamp: Date.now(),
    };
    room.chat.push(msg);
    if (room.chat.length > 40) {
      room.chat.splice(0, room.chat.length - 40);
    }
    broadcastToRoom(room, { type: 'chat:message', message: msg });
    return;
  }

  if (type === 'match:start') {
    if (!me.isHost) return;
    purgeOrphanedPlayers(room);
    const connectedPlayers = room.players.filter((p) => p.connected);
    if (connectedPlayers.length < room.minPlayers) {
      sendJson(client.ws, {
        type: 'room:error',
        message: `Se requieren al menos ${room.minPlayers} jugadores reales conectados para iniciar ${room.gameTitle}. Comparte el código "${room.code}".`,
      });
      return;
    }

    const unreadyPeers = connectedPlayers.filter((p) => !p.isHost && !p.ready);
    if (unreadyPeers.length > 0) {
      sendJson(client.ws, {
        type: 'room:error',
        message: `Esperando confirmación de Listo de: ${unreadyPeers.map((p) => p.name).join(', ')}.`,
      });
      return;
    }

    const spec = getGameMultiplayerSpec(room.gameId);
    const ruleSpec = getModeRuleSpec(spec, room.mode);
    const now = Date.now();
    const meta = getRoomMeta(room.code);
    meta.seenEvents.clear();
    meta.seenEventQueue = [];

    room.status = 'playing';
    room.startedAt = now;
    room.endsAt = ruleSpec.durationSec ? now + ruleSpec.durationSec * 1000 : null;
    room.matchSeed = Math.floor(100000 + Math.random() * 899999);
    room.turnCount = 1;
    room.events = [];
    room.voxelDeltas = [];
    room.sharedState = emptySharedState();
    room.results = null;

    for (const p of room.players) {
      p.score = 0;
      p.kills = 0;
      p.goals = 0;
      p.level = 1;
      p.hpPct = 100;
      p.progressPct = 0;
      p.finishTimeMs = null;
      p.eliminated = false;
      p.coopSuccess = undefined;
      p.finished = false;
      p.statusLabel = 'En partida';
      p.lastUpdatedAt = now;
    }

    pushSystemChat(room, `¡Partida oficial iniciada en ${room.gameTitle} (${ruleSpec.label})!`);
    broadcastToRoom(room, {
      type: 'match:started',
      room,
    });
    return;
  }

  if (type === 'match:reset_lobby') {
    if (!me.isHost) return;
    room.status = 'lobby';
    room.startedAt = null;
    room.endsAt = null;
    room.results = null;
    for (const p of room.players) {
      p.ready = p.isHost;
      p.statusLabel = p.isHost ? 'Anfitrión listo' : 'En sala';
      p.finished = false;
      p.eliminated = false;
      p.coopSuccess = undefined;
      p.finishTimeMs = null;
      p.progressPct = 0;
    }
    pushSystemChat(room, 'La sala regresó al lobby para elegir siguiente partida.');
    broadcastRoomSnapshot(room);
    return;
  }

  if (type === 'match:telemetry') {
    if (room.status !== 'playing') return;

    if (typeof parsed.score === 'number' && Number.isFinite(parsed.score)) {
      me.score = Math.max(0, Math.round(parsed.score));
    }
    if (typeof parsed.kills === 'number' && Number.isFinite(parsed.kills)) {
      me.kills = Math.max(me.kills, Math.round(parsed.kills));
    }
    if (typeof parsed.goals === 'number' && Number.isFinite(parsed.goals)) {
      me.goals = Math.max(me.goals, Math.round(parsed.goals));
    }
    if (typeof parsed.level === 'number' && Number.isFinite(parsed.level)) {
      me.level = Math.max(1, Math.round(parsed.level));
    }
    if (typeof parsed.hpPct === 'number' && Number.isFinite(parsed.hpPct)) {
      me.hpPct = Math.max(0, Math.min(100, Math.round(parsed.hpPct)));
    }
    if (typeof parsed.progressPct === 'number' && Number.isFinite(parsed.progressPct)) {
      const clampedProg = Math.max(0, Math.min(100, Math.round(parsed.progressPct)));
      me.progressPct =
        room.gameId === 'neon-dash-90s' ? clampedProg : Math.max(me.progressPct, clampedProg);
    }
    if (typeof parsed.finishTimeMs === 'number' && Number.isFinite(parsed.finishTimeMs) && parsed.finishTimeMs > 0) {
      const elapsedServerMs = room.startedAt ? Math.max(1000, Date.now() - room.startedAt) : parsed.finishTimeMs;
      // Sanity check against implausible negative/zero client finish times
      me.finishTimeMs = Math.round(Math.max(1000, Math.min(elapsedServerMs + 5000, parsed.finishTimeMs)));
    }
    if (typeof parsed.eliminated === 'boolean' && parsed.eliminated) {
      me.eliminated = true;
    }
    if (typeof parsed.coopSuccess === 'boolean') {
      me.coopSuccess = parsed.coopSuccess;
    }
    if (typeof parsed.statusLabel === 'string') {
      me.statusLabel = sanitizeText(parsed.statusLabel, 40) || me.statusLabel;
    }
    if (parsed.finished === true) {
      me.finished = true;
      if (me.progressPct >= 100 && me.finishTimeMs === null && room.startedAt) {
        me.finishTimeMs = Math.max(1000, Date.now() - room.startedAt);
      }
    }
    me.lastUpdatedAt = Date.now();

    const connected = room.players.filter((p) => p.connected);
    const coopCleared =
      room.winCondition === 'coop_objective' &&
      room.players.some((p) => p.finished && p.coopSuccess === true);
    const allFinished = connected.length > 0 && connected.every((p) => p.finished);
    const knockoutDone =
      room.players.length >= 2 &&
      room.players.some((p) => p.eliminated) &&
      connected.filter((p) => !p.eliminated).length <= 1;

    if (coopCleared || allFinished || knockoutDone) {
      const reason = coopCleared
        ? 'Objetivo completado'
        : knockoutDone
        ? 'Último en pie'
        : 'Todos finalizaron';
      finalizeMatchResults(room, reason);
      return;
    }

    broadcastRoomSnapshot(room);
    return;
  }

  if (type === 'match:action') {
    if (room.status !== 'playing') return;
    const kind = sanitizeText(parsed.kind, 40);
    if (!kind) return;
    const label = sanitizeText(parsed.label, 80);
    const eventId = sanitizeText(parsed.eventId, 64);
    const payload =
      parsed.payload && typeof parsed.payload === 'object'
        ? (parsed.payload as Record<string, unknown>)
        : {};

    if (!HIGH_FREQ_RELAY_KINDS.has(kind) && eventId) {
      const isFresh = markEventSeen(room.code, eventId);
      if (!isFresh) return;
    }

    if (kind === 'voxel_pos') {
      const x = Number(payload.x);
      const y = Number(payload.y);
      const z = Number(payload.z);
      const yaw = Number(payload.yaw) || 0;
      if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) {
        me.voxelPos = { x, y, z, yaw };
        broadcastToRoom(
          room,
          {
            type: 'match:action_relay',
            playerId: me.id,
            playerName: me.name,
            playerColor: me.color,
            kind,
            payload: me.voxelPos,
          },
          me.id
        );
      }
      return;
    }

    if (kind === 'voxel_block') {
      const x = Math.round(Number(payload.x));
      const y = Math.round(Number(payload.y));
      const z = Math.round(Number(payload.z));
      const blockId = sanitizeText(payload.blockId, 32);
      if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z) && blockId) {
        const idx = room.voxelDeltas.findIndex((d) => d.x === x && d.y === y && d.z === z);
        const entry = { x, y, z, blockId, playerId: me.id };
        if (idx >= 0) room.voxelDeltas[idx] = entry;
        else {
          room.voxelDeltas.push(entry);
          if (room.voxelDeltas.length > 1200) room.voxelDeltas.shift();
        }
        broadcastToRoom(
          room,
          {
            type: 'match:action_relay',
            playerId: me.id,
            playerName: me.name,
            playerColor: me.color,
            kind,
            payload: entry,
          },
          me.id
        );
      }
      return;
    }

    // Server-authoritative game events
    if (kind === 'futbol_score') {
      const scoringTeam = payload.team === 'away' ? 'away' : 'home';
      const targetPlayer =
        scoringTeam === 'home'
          ? room.players.find((p) => p.isHost) ?? room.players[0]
          : room.players.find((p) => !p.isHost) ?? room.players[1] ?? room.players[0];
      if (targetPlayer) {
        targetPlayer.goals += 1;
        targetPlayer.score = Math.max(targetPlayer.score, targetPlayer.goals * 500);
        targetPlayer.statusLabel = `${targetPlayer.goals} Gol(es)`;
      }
      broadcastRoomSnapshot(room);
    } else if (kind === 'sd_round_win') {
      const winnerRole = payload.winnerRole === 'P2' ? 'P2' : 'P1';
      const roundWinner =
        winnerRole === 'P1'
          ? room.players.find((p) => p.isHost) ?? room.players[0]
          : room.players.find((p) => !p.isHost) ?? room.players[1];
      if (roundWinner) {
        roundWinner.kills += 1;
        roundWinner.score += 300;
        roundWinner.statusLabel = `${roundWinner.kills} Ronda(s)`;
      }
      broadcastRoomSnapshot(room);
    } else if (kind === 'ark_brick' && room.mode === 'coop') {
      const brickKey = sanitizeText(payload.brickKey, 32);
      if (brickKey && !room.sharedState.bricksBroken.includes(brickKey)) {
        room.sharedState.bricksBroken.push(brickKey);
        if (room.sharedState.bricksBroken.length > 600) room.sharedState.bricksBroken.shift();
      }
    } else if (kind === 'pac_pellet' && room.mode === 'coop') {
      const pelletKey = sanitizeText(payload.pelletKey, 32);
      if (pelletKey && !room.sharedState.pelletsEaten.includes(pelletKey)) {
        room.sharedState.pelletsEaten.push(pelletKey);
        if (room.sharedState.pelletsEaten.length > 900) room.sharedState.pelletsEaten.shift();
      }
    } else if (kind === 'st_cell' && room.mode === 'coop') {
      const cellId = sanitizeText(payload.cellId, 40);
      if (cellId && !room.sharedState.cellsCollected.includes(cellId)) {
        room.sharedState.cellsCollected.push(cellId);
        broadcastRoomSnapshot(room);
      }
    } else if (kind === 'st_gate' && room.mode === 'coop') {
      const gateId = sanitizeText(payload.gateId, 40);
      if (gateId && !room.sharedState.gatesUnlocked.includes(gateId)) {
        room.sharedState.gatesUnlocked.push(gateId);
        broadcastRoomSnapshot(room);
      }
    } else if (kind === 'cd_turret' && room.mode === 'coop') {
      const padId = sanitizeText(payload.padId, 24);
      const tType = sanitizeText(payload.turretType, 24);
      const op = sanitizeText(payload.op, 16);
      if (padId) {
        if (op === 'sell') {
          delete room.sharedState.turretedPads[padId];
        } else if (tType) {
          room.sharedState.turretedPads[padId] = {
            type: tType,
            level: Math.max(1, Math.min(3, Math.round(Number(payload.level) || 1))),
          };
        }
      }
    } else if (kind === 'world_turn') {
      room.turnCount = Math.max(room.turnCount + 1, Number(payload.turn) || room.turnCount + 1);
    }

    if (label && !HIGH_FREQ_RELAY_KINDS.has(kind)) {
      pushRoomEvent(room, me.id, me.name, kind || 'action', label);
    }

    broadcastToRoom(
      room,
      {
        type: 'match:action_relay',
        playerId: me.id,
        playerName: me.name,
        playerColor: me.color,
        kind,
        label,
        payload,
      },
      me.id
    );
  }
}

interface StoredAccountRecord {
  username: string;
  passwordSalt: string;
  passwordHash: string;
  playerName: string;
  avatarEmoji: string;
  profile: Record<string, unknown>;
  saves: Record<string, string>;
  createdAt: number;
  updatedAt: number;
  lastSyncedFrom?: string;
}

interface ReleaseConfigFile {
  appName?: string;
  packageId?: string;
  version?: string;
  versionCode?: number;
  minAndroid?: string;
  minWindows?: string;
  minMacos?: string;
  minLinux?: string;
  updatedAt?: string;
  androidApkFileName?: string;
  androidApkUrl?: string;
  windowsExeUrl?: string;
  windowsPortableUrl?: string;
  macosDmgUrl?: string;
  linuxAppImageUrl?: string;
  linuxDebUrl?: string;
  linuxRpmUrl?: string;
  releaseNotes?: string[];
}

const ACCOUNTS_DATA_DIR = path.join(process.cwd(), 'data');
const ACCOUNTS_DATA_FILE = path.join(ACCOUNTS_DATA_DIR, 'accounts.json');
const AUTH_SECRET_FILE = path.join(ACCOUNTS_DATA_DIR, '.auth-secret');
const PUBLIC_DOWNLOADS_DIR = path.join(process.cwd(), 'public', 'downloads');
const RELEASE_CONFIG_PATH = path.join(process.cwd(), 'release-config.json');

function ensureDataDir(): void {
  if (!fs.existsSync(ACCOUNTS_DATA_DIR)) {
    fs.mkdirSync(ACCOUNTS_DATA_DIR, { recursive: true });
  }
}

function loadOrCreateAuthSecret(): string {
  const fromEnv = process.env.ARCADE_AUTH_SECRET?.trim();
  if (fromEnv && fromEnv.length >= 16) return fromEnv;
  try {
    ensureDataDir();
    if (fs.existsSync(AUTH_SECRET_FILE)) {
      const saved = fs.readFileSync(AUTH_SECRET_FILE, 'utf8').trim();
      if (saved.length >= 32) return saved;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(AUTH_SECRET_FILE, generated, { mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

const ACCOUNT_TOKEN_SECRET = loadOrCreateAuthSecret();

function loadAccountStore(): Record<string, StoredAccountRecord> {
  try {
    if (!fs.existsSync(ACCOUNTS_DATA_FILE)) return {};
    const raw = fs.readFileSync(ACCOUNTS_DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Record<string, StoredAccountRecord>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveAccountStore(store: Record<string, StoredAccountRecord>): void {
  ensureDataDir();
  const tmpPath = `${ACCOUNTS_DATA_FILE}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, ACCOUNTS_DATA_FILE);
}

const accountStore: Record<string, StoredAccountRecord> = loadAccountStore();

function normalizeUsername(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 24);
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, expectedHex: string): boolean {
  const actual = Buffer.from(hashPassword(password, salt), 'hex');
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function signAccountToken(username: string): string {
  const payload = Buffer.from(
    JSON.stringify({ u: username, iat: Date.now() }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', ACCOUNT_TOKEN_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAccountToken(rawHeader: string | undefined): string | null {
  if (!rawHeader) return null;
  const token = rawHeader.startsWith('Bearer ') ? rawHeader.slice(7).trim() : rawHeader.trim();
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac('sha256', ACCOUNT_TOKEN_SECRET)
    .update(payloadB64)
    .digest('base64url');
  const a = Buffer.from(sigB64);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      u?: string;
    };
    return typeof parsed.u === 'string' && parsed.u ? parsed.u : null;
  } catch {
    return null;
  }
}

function sanitizeSavesMap(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object') return {};
  const clean: Record<string, string> = {};
  let count = 0;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (count >= 40) break;
    if (typeof k !== 'string' || k.length > 64) continue;
    if (typeof v !== 'string' || v.length > 200_000) continue;
    clean[k] = v;
    count += 1;
  }
  return clean;
}

function serializeAccountSummary(rec: StoredAccountRecord) {
  return {
    username: rec.username,
    playerName: rec.playerName,
    avatarEmoji: rec.avatarEmoji,
    createdAt: rec.createdAt,
    updatedAt: rec.updatedAt,
    lastSyncedFrom: rec.lastSyncedFrom,
  };
}

interface ReleaseArtifactSpec {
  id:
    | 'androidApk'
    | 'windowsSetup'
    | 'windowsPortable'
    | 'macosDmg'
    | 'linuxAppImage'
    | 'linuxDeb'
    | 'linuxRpm';
  routeName: string;
  localFileName: string;
  downloadFileName: string;
  mimeType: string;
  envVar: string;
  configKey: keyof ReleaseConfigFile;
  magicPrefix?: number[];
}

const RELEASE_ARTIFACTS: readonly ReleaseArtifactSpec[] = [
  {
    id: 'androidApk',
    routeName: 'arcade-hub-android.apk',
    localFileName: 'arcade-hub-android.apk',
    downloadFileName: 'ArcadeHub-Android.apk',
    mimeType: 'application/vnd.android.package-archive',
    envVar: 'ANDROID_APK_URL',
    configKey: 'androidApkUrl',
    magicPrefix: [0x50, 0x4b, 0x03, 0x04], // ZIP/APK
  },
  {
    id: 'windowsSetup',
    routeName: 'arcade-hub-windows.exe',
    localFileName: 'arcade-hub-windows.exe',
    downloadFileName: 'ArcadeHub-Windows-Setup.exe',
    mimeType: 'application/vnd.microsoft.portable-executable',
    envVar: 'WINDOWS_EXE_URL',
    configKey: 'windowsExeUrl',
    magicPrefix: [0x4d, 0x5a], // PE MZ
  },
  {
    id: 'windowsPortable',
    routeName: 'arcade-hub-windows-portable.exe',
    localFileName: 'arcade-hub-windows-portable.exe',
    downloadFileName: 'ArcadeHub-Windows-Portable.exe',
    mimeType: 'application/vnd.microsoft.portable-executable',
    envVar: 'WINDOWS_PORTABLE_URL',
    configKey: 'windowsPortableUrl',
    magicPrefix: [0x4d, 0x5a], // PE MZ
  },
  {
    id: 'macosDmg',
    routeName: 'arcade-hub-macos.dmg',
    localFileName: 'arcade-hub-macos.dmg',
    downloadFileName: 'ArcadeHub-macOS.dmg',
    mimeType: 'application/x-apple-diskimage',
    envVar: 'MACOS_DMG_URL',
    configKey: 'macosDmgUrl',
  },
  {
    id: 'linuxAppImage',
    routeName: 'arcade-hub-linux.AppImage',
    localFileName: 'arcade-hub-linux.AppImage',
    downloadFileName: 'ArcadeHub-Linux.AppImage',
    mimeType: 'application/octet-stream',
    envVar: 'LINUX_APPIMAGE_URL',
    configKey: 'linuxAppImageUrl',
    magicPrefix: [0x7f, 0x45, 0x4c, 0x46], // ELF
  },
  {
    id: 'linuxDeb',
    routeName: 'arcade-hub-linux.deb',
    localFileName: 'arcade-hub-linux.deb',
    downloadFileName: 'ArcadeHub-Linux.deb',
    mimeType: 'application/vnd.debian.binary-package',
    envVar: 'LINUX_DEB_URL',
    configKey: 'linuxDebUrl',
    magicPrefix: [0x21, 0x3c, 0x61, 0x72, 0x63, 0x68, 0x3e], // !<arch>
  },
  {
    id: 'linuxRpm',
    routeName: 'arcade-hub-linux.rpm',
    localFileName: 'arcade-hub-linux.rpm',
    downloadFileName: 'ArcadeHub-Linux.rpm',
    mimeType: 'application/x-rpm',
    envVar: 'LINUX_RPM_URL',
    configKey: 'linuxRpmUrl',
    magicPrefix: [0xed, 0xab, 0xee, 0xdb], // RPM lead
  },
];

const cachedArtifactHashes = new Map<
  string,
  { mtimeMs: number; sizeBytes: number; sha256: string }
>();

function inspectLocalArtifactBinary(spec: ReleaseArtifactSpec): {
  valid: boolean;
  filePath: string;
  sizeBytes: number | null;
  sha256: string | null;
  updatedAt: string | null;
} {
  const filePath = path.join(PUBLIC_DOWNLOADS_DIR, spec.localFileName);
  try {
    if (!fs.existsSync(filePath)) {
      cachedArtifactHashes.delete(spec.id);
      return { valid: false, filePath, sizeBytes: null, sha256: null, updatedAt: null };
    }
    const stat = fs.statSync(filePath);
    if (!stat.isFile() || stat.size < 1024) {
      return { valid: false, filePath, sizeBytes: null, sha256: null, updatedAt: null };
    }
    if (spec.magicPrefix && spec.magicPrefix.length > 0) {
      const fd = fs.openSync(filePath, 'r');
      const header = Buffer.alloc(spec.magicPrefix.length);
      fs.readSync(fd, header, 0, spec.magicPrefix.length, 0);
      fs.closeSync(fd);
      const matches = spec.magicPrefix.every((byte, idx) => header[idx] === byte);
      if (!matches) {
        return { valid: false, filePath, sizeBytes: null, sha256: null, updatedAt: null };
      }
    }

    const cached = cachedArtifactHashes.get(spec.id);
    if (!cached || cached.mtimeMs !== stat.mtimeMs) {
      const fileBuf = fs.readFileSync(filePath);
      const sha256 = crypto.createHash('sha256').update(fileBuf).digest('hex');
      cachedArtifactHashes.set(spec.id, {
        mtimeMs: stat.mtimeMs,
        sizeBytes: stat.size,
        sha256,
      });
    }
    const info = cachedArtifactHashes.get(spec.id)!;

    return {
      valid: true,
      filePath,
      sizeBytes: info.sizeBytes,
      sha256: info.sha256,
      updatedAt: new Date(stat.mtimeMs).toISOString().slice(0, 10),
    };
  } catch {
    return { valid: false, filePath, sizeBytes: null, sha256: null, updatedAt: null };
  }
}

function resolveArtifactReleaseStatus(spec: ReleaseArtifactSpec, cfg: ReleaseConfigFile) {
  const local = inspectLocalArtifactBinary(spec);
  const rawCfgUrl = cfg[spec.configKey];
  const externalUrl = resolveSafeHttpUrl(
    process.env[spec.envVar] || (typeof rawCfgUrl === 'string' ? rawCfgUrl : undefined)
  );
  const available = local.valid || Boolean(externalUrl);
  const source: 'local_file' | 'external_url' | 'pending_build' = local.valid
    ? 'local_file'
    : externalUrl
    ? 'external_url'
    : 'pending_build';

  return {
    available,
    source,
    fileName:
      spec.id === 'androidApk' && cfg.androidApkFileName
        ? cfg.androidApkFileName
        : spec.downloadFileName,
    downloadUrl: available ? `/downloads/${spec.routeName}` : null,
    sizeBytes: local.sizeBytes,
    sha256: local.sha256,
    updatedAt: local.updatedAt,
    expectedLocalPath: `public/downloads/${spec.localFileName}`,
    envVar: spec.envVar,
  };
}

function readReleaseConfig(): ReleaseConfigFile {
  try {
    if (fs.existsSync(RELEASE_CONFIG_PATH)) {
      const raw = fs.readFileSync(RELEASE_CONFIG_PATH, 'utf8');
      return JSON.parse(raw) as ReleaseConfigFile;
    }
  } catch {
    // fallback to defaults
  }
  return {};
}

function resolveSafeHttpUrl(raw: string | undefined): string | null {
  if (!raw || !raw.trim()) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // invalid URL
  }
  return null;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Allow Capacitor Android/iOS WebView and Electron desktop app origins to share this exact backend
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    const isNativeOrigin =
      typeof origin === 'string' &&
      (origin === 'https://localhost' ||
        origin === 'http://localhost' ||
        origin === 'capacitor://localhost' ||
        origin === 'ionic://localhost' ||
        origin.startsWith('http://127.0.0.1:') ||
        origin.startsWith('http://localhost:'));
    if (isNativeOrigin && origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size, clients: clients.size });
  });

  // Shared Account & Cloud Progress Sync API (Web Browser <-> Android APK <-> Desktop App)
  app.post('/api/accounts/register', (req, res) => {
    const username = normalizeUsername(req.body?.username);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (username.length < 3) {
      res.status(400).json({ error: 'El usuario debe tener al menos 3 caracteres (letras o números).' });
      return;
    }
    if (password.length < 4 || password.length > 64) {
      res.status(400).json({ error: 'La contraseña debe tener entre 4 y 64 caracteres.' });
      return;
    }
    if (accountStore[username]) {
      res.status(409).json({ error: 'Ese nombre de usuario ya existe. Inicia sesión o elige otro.' });
      return;
    }

    const now = Date.now();
    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPassword(password, salt);
    const playerName = sanitizeText(req.body?.playerName, 20) || username;
    const avatarEmoji = sanitizeText(req.body?.avatarEmoji, 8) || '🎮';
    const profile =
      req.body?.profile && typeof req.body.profile === 'object'
        ? (req.body.profile as Record<string, unknown>)
        : { playerName, avatarEmoji, favorites: ['futbol-pro', 'guardianes-reino'], recent: [], totalSessions: 0 };
    const saves = sanitizeSavesMap(req.body?.saves);
    const clientPlatform = sanitizeText(req.body?.clientPlatform, 24) || 'web_browser';

    const record: StoredAccountRecord = {
      username,
      passwordSalt: salt,
      passwordHash,
      playerName,
      avatarEmoji,
      profile,
      saves,
      createdAt: now,
      updatedAt: now,
      lastSyncedFrom: clientPlatform,
    };

    accountStore[username] = record;
    saveAccountStore(accountStore);

    res.status(201).json({
      token: signAccountToken(username),
      account: serializeAccountSummary(record),
      profile: record.profile,
      saves: record.saves,
    });
  });

  app.post('/api/accounts/login', (req, res) => {
    const username = normalizeUsername(req.body?.username);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const record = accountStore[username];
    if (!record || !verifyPassword(password, record.passwordSalt, record.passwordHash)) {
      res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
      return;
    }
    res.json({
      token: signAccountToken(username),
      account: serializeAccountSummary(record),
      profile: record.profile,
      saves: record.saves,
    });
  });

  app.get('/api/accounts/me', (req, res) => {
    const username = verifyAccountToken(req.headers.authorization);
    if (!username || !accountStore[username]) {
      res.status(401).json({ error: 'Sesión no válida o expirada.' });
      return;
    }
    const record = accountStore[username];
    res.json({
      account: serializeAccountSummary(record),
      profile: record.profile,
      saves: record.saves,
    });
  });

  app.put('/api/accounts/sync', (req, res) => {
    const username = verifyAccountToken(req.headers.authorization);
    if (!username || !accountStore[username]) {
      res.status(401).json({ error: 'Sesión no válida o expirada.' });
      return;
    }
    const record = accountStore[username];
    const incomingProfile =
      req.body?.profile && typeof req.body.profile === 'object'
        ? (req.body.profile as Record<string, unknown>)
        : null;
    const incomingSaves = sanitizeSavesMap(req.body?.saves);
    const clientPlatform = sanitizeText(req.body?.clientPlatform, 24) || record.lastSyncedFrom;

    if (incomingProfile) {
      record.profile = incomingProfile;
      if (typeof incomingProfile.playerName === 'string' && incomingProfile.playerName.trim()) {
        record.playerName = sanitizeText(incomingProfile.playerName, 20);
      }
      if (typeof incomingProfile.avatarEmoji === 'string' && incomingProfile.avatarEmoji.trim()) {
        record.avatarEmoji = sanitizeText(incomingProfile.avatarEmoji, 8);
      }
    }
    record.saves = {
      ...record.saves,
      ...incomingSaves,
    };
    record.updatedAt = Date.now();
    record.lastSyncedFrom = clientPlatform;
    saveAccountStore(accountStore);

    res.json({
      ok: true,
      account: serializeAccountSummary(record),
    });
  });

  // Real Multi-Platform App Release Metadata Endpoint (Android, Windows, macOS, Linux)
  app.get('/api/app-release', (req, res) => {
    const cfg = readReleaseConfig();
    const statuses = Object.fromEntries(
      RELEASE_ARTIFACTS.map((spec) => [spec.id, resolveArtifactReleaseStatus(spec, cfg)])
    ) as Record<ReleaseArtifactSpec['id'], ReturnType<typeof resolveArtifactReleaseStatus>>;

    const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
    const host = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`;
    const webUrl = `${proto}://${host}`;

    const latestUpdated =
      statuses.androidApk.updatedAt ||
      statuses.linuxAppImage.updatedAt ||
      statuses.macosDmg.updatedAt ||
      statuses.windowsSetup.updatedAt ||
      cfg.updatedAt ||
      new Date().toISOString().slice(0, 10);

    res.setHeader('Cache-Control', 'no-cache');
    res.json({
      appName: cfg.appName || 'Arcade Hub',
      packageId: cfg.packageId || 'com.arcadehub.app',
      version: process.env.APP_RELEASE_VERSION || cfg.version || '1.0.0',
      versionCode: Number(process.env.APP_RELEASE_VERSION_CODE) || cfg.versionCode || 1,
      minAndroid: cfg.minAndroid || 'Android 8.0+ (API 26)',
      minWindows: cfg.minWindows || 'Windows 10 / 11 (64-bit)',
      minMacos: cfg.minMacos || 'macOS 11 Big Sur+ (Apple Silicon & Intel)',
      minLinux: cfg.minLinux || 'Ubuntu 20.04+ / Debian / Fedora / Arch (64-bit)',
      updatedAt: latestUpdated,
      webUrl,
      backendUrl: webUrl,
      releaseNotes: Array.isArray(cfg.releaseNotes) ? cfg.releaseNotes : [],
      android: statuses.androidApk,
      desktop: {
        windowsUrl: statuses.windowsSetup.downloadUrl,
        macosUrl: statuses.macosDmg.downloadUrl,
        linuxUrl: statuses.linuxAppImage.downloadUrl,
        windows: {
          setup: statuses.windowsSetup,
          portable: statuses.windowsPortable,
        },
        macos: {
          dmg: statuses.macosDmg,
        },
        linux: {
          appImage: statuses.linuxAppImage,
          deb: statuses.linuxDeb,
          rpm: statuses.linuxRpm,
        },
      },
    });
  });

  // Real Multi-OS Binary Download Endpoint (strict whitelist, never serves fake/placeholder files)
  app.get('/downloads/:artifactFile', (req, res) => {
    const requested = req.params.artifactFile;
    const spec = RELEASE_ARTIFACTS.find((a) => a.routeName === requested);
    if (!spec) {
      res.status(404).json({ error: 'UNKNOWN_DOWNLOAD_ARTIFACT' });
      return;
    }

    const cfg = readReleaseConfig();
    const local = inspectLocalArtifactBinary(spec);
    const fileName =
      spec.id === 'androidApk' && cfg.androidApkFileName
        ? cfg.androidApkFileName
        : spec.downloadFileName;

    if (local.valid) {
      res.setHeader('Content-Type', spec.mimeType);
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.sendFile(local.filePath);
      return;
    }

    const rawCfgUrl = cfg[spec.configKey];
    const externalUrl = resolveSafeHttpUrl(
      process.env[spec.envVar] || (typeof rawCfgUrl === 'string' ? rawCfgUrl : undefined)
    );
    if (externalUrl) {
      res.redirect(302, externalUrl);
      return;
    }

    res.status(404).json({
      error: 'BINARY_NOT_PUBLISHED_YET',
      message: `Aún no se ha publicado ${fileName}. Coloca el binario compilado en public/downloads/${spec.localFileName} o configura ${spec.envVar}.`,
      expectedLocalPath: `public/downloads/${spec.localFileName}`,
      envVar: spec.envVar,
    });
  });

  app.get('/api/multiplayer/network-info', (req, res) => {
    const lanAddresses = getLanAddresses(PORT);
    const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
    const host = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`;
    res.json({
      originUrl: `${proto}://${host}`,
      port: PORT,
      lanAddresses,
      activeRooms: rooms.size,
      connectedPlayers: clients.size,
      supportedGames: GAME_MULTIPLAYER_SPECS.length,
    });
  });

  app.get('/api/multiplayer/rooms', (_req, res) => {
    const publicRooms = Array.from(rooms.values())
      .filter((r) => r.isPublic)
      .sort((a, b) => b.createdAt - a.createdAt)
      .map(serializePublicRoom);
    res.json({ rooms: publicRooms });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    try {
      const reqUrl = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
      if (reqUrl.pathname === '/ws') {
        wss.handleUpgrade(request, socket, head, (ws) => {
          wss.emit('connection', ws, request);
        });
      }
    } catch {
      socket.destroy();
    }
  });

  wss.on('connection', (ws) => {
    const clientId = createId('cli');
    const sessionToken = createId('sess');
    const client: ConnectedClient = {
      id: clientId,
      sessionToken,
      ws,
      roomCode: null,
      playerName: `Jugador-${clientId.slice(-4)}`,
      isAlive: true,
      lastPingSent: Date.now(),
    };
    clients.set(clientId, client);

    sendJson(ws, {
      type: 'session:welcome',
      clientId,
      sessionToken,
      serverTime: Date.now(),
    });

    ws.on('pong', () => {
      client.isAlive = true;
    });

    ws.on('message', (data) => {
      handleClientMessage(client, data.toString());
    });

    ws.on('close', () => {
      removeClientFromRoom(client, false);
      clients.delete(clientId);
    });

    ws.on('error', () => {
      removeClientFromRoom(client, false);
      clients.delete(clientId);
    });
  });

  const heartbeatInterval = setInterval(() => {
    for (const [id, client] of clients.entries()) {
      if (!client.isAlive) {
        client.ws.terminate();
        removeClientFromRoom(client, false);
        clients.delete(id);
        continue;
      }
      client.isAlive = false;
      client.ws.ping();
    }
  }, 25000);

  const matchClockInterval = setInterval(() => {
    const now = Date.now();
    for (const room of rooms.values()) {
      purgeOrphanedPlayers(room);
      if (room.status === 'playing' && room.endsAt && now >= room.endsAt) {
        finalizeMatchResults(room, 'Tiempo límite completado');
      }
    }
  }, 1000);

  wss.on('close', () => {
    clearInterval(heartbeatInterval);
    clearInterval(matchClockInterval);
  });

  const distDir = path.join(process.cwd(), 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.join(distDir, 'index.html'));

  if (isProd) {
    app.use(
      express.static(distDir, {
        setHeaders(res, filePath) {
          const base = path.basename(filePath);
          if (base === 'sw.js' || base === 'registerSW.js') {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            res.setHeader('Service-Worker-Allowed', '/');
          } else if (base === 'manifest.webmanifest') {
            res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    // Serve Web App Manifest and a lightweight live Service Worker in dev mode
    // so Chrome/Edge/Android/Windows recognize Arcade Hub as a genuine installable App
    // even when Vite HMR (and VitePWA devOptions) is disabled.
    const publicDir = path.join(process.cwd(), 'public');
    app.get('/manifest.webmanifest', (_req, res) => {
      const manifestPath = path.join(publicDir, 'manifest.webmanifest');
      res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      if (fs.existsSync(manifestPath)) {
        res.sendFile(manifestPath);
      } else {
        res.status(404).end();
      }
    });

    app.get('/sw.js', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Service-Worker-Allowed', '/');
      const devSw = `
const CACHE_NAME = 'arcade-hub-live-v1';
const CORE_URLS = ['/', '/manifest.webmanifest', '/icon.svg', '/pwa-192x192.png', '/pwa-512x512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_URLS).catch(() => {})).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/ws') || url.pathname.startsWith('/downloads/') || url.pathname.startsWith('/@')) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('/')))
    );
    return;
  }

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
`.trim();
      res.send(devSw);
    });

    const { createServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: disableHmr ? false : { server },
      },
      plugins: disableHmr
        ? [
            {
              name: 'disable-hmr-client-ws',
              transform(code, id) {
                if (id.replace(/\\/g, '/').endsWith('/vite/dist/client/client.mjs')) {
                  return code
                    .replace(
                      'transport.connect(createHMRHandler(handleMessage));',
                      '/* HMR disabled: skip WebSocket connect */'
                    )
                    .replace(
                      'throw new Error("send was called before connect");',
                      'return; /* HMR disabled: ignore send before connect */'
                    );
                }
                return null;
              },
            },
          ]
        : [],
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`NeuroVision HTTP + WebSocket Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
